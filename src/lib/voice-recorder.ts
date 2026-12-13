/**
 * v10.3 — Enregistreur vocal fiable sur tous les appareils (iPhone, iPad, Android, ordinateur).
 *
 * Enregistre le micro (MediaRecorder), mesure le volume pour détecter la parole
 * et le silence, puis la transcription est faite côté serveur (/api/tutor/stt).
 *
 * Modes :
 *  - « maintenir » : on arrête quand l'élève lâche le bouton (stop()).
 *  - « toucher »   : arrêt automatique après `silenceMs` de silence une fois que l'élève a parlé.
 */

export interface RecordingResult {
  blob: Blob | null
  hadSpeech: boolean
  cancelled: boolean
}

export interface RecorderOptions {
  /** Arrêt auto après ce silence (ms) une fois la parole détectée. null = jamais (mode maintenir). */
  silenceMs: number | null
  /** Arrêt auto si aucune parole pendant ce délai (ms). */
  noSpeechMs: number
  /** Durée maximale (ms). */
  maxMs: number
  /** Niveau sonore 0..1 (pour l'animation). */
  onLevel?: (level: number) => void
}

export function recorderSupported(): boolean {
  return typeof window !== 'undefined'
    && !!navigator.mediaDevices?.getUserMedia
    && typeof (window as any).MediaRecorder !== 'undefined'
}

function pickMime(): string {
  const MR = (window as any).MediaRecorder
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus']
  for (const c of candidates) {
    try { if (MR.isTypeSupported?.(c)) return c } catch {}
  }
  return ''
}

export class VoiceRecorder {
  private stream: MediaStream | null = null
  private rec: MediaRecorder | null = null
  private ctx: AudioContext | null = null
  private chunks: Blob[] = []
  private timer: number | null = null
  private startedAt = 0
  private lastLoud = 0
  private hadSpeech = false
  private cancelled = false
  private stopRequested = false
  private resolveFn: ((r: RecordingResult) => void) | null = null
  readonly done: Promise<RecordingResult>

  constructor(private opts: RecorderOptions) {
    this.done = new Promise(res => { this.resolveFn = res })
  }

  /** À appeler depuis un geste de l'utilisateur (toucher/clic). */
  get recording(): boolean { return this.rec?.state === 'recording' }

  async start(): Promise<void> {
    // AudioContext créé tout de suite, dans le geste (sinon iPhone le laisse suspendu)
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext
      this.ctx = new AC()
      this.ctx.resume().catch(() => {})
    } catch { this.ctx = null }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    } catch (e) {
      this.finish(null)
      throw e
    }
    if (this.stopRequested) { this.finish(null); return }

    const mime = pickMime()
    this.rec = mime ? new MediaRecorder(this.stream, { mimeType: mime }) : new MediaRecorder(this.stream)
    this.rec.ondataavailable = e => { if (e.data && e.data.size) this.chunks.push(e.data) }
    this.rec.onstop = () => {
      const type = this.rec?.mimeType || mime || 'audio/webm'
      this.finish(this.chunks.length ? new Blob(this.chunks, { type }) : null)
    }
    this.rec.start(250)
    this.startedAt = Date.now()
    this.lastLoud = this.startedAt

    // Mesure du volume (détection parole / silence). Filet maxMs indépendant de l'analyseur.
    let analyser: AnalyserNode | null = null
    try {
      if (this.ctx) {
        const src = this.ctx.createMediaStreamSource(this.stream)
        analyser = this.ctx.createAnalyser()
        analyser.fftSize = 1024
        src.connect(analyser)
      }
    } catch { analyser = null }
    const buf = new Float32Array(1024)
    this.timer = window.setInterval(() => {
      const now = Date.now()
      const elapsed = now - this.startedAt
      if (elapsed > this.opts.maxMs) return this.stop()
      if (!analyser || this.ctx?.state !== 'running') {
        // Pas de mesure fiable : on considère qu'il y a de la parole ; arrêt manuel ou durée max
        this.hadSpeech = true
        if (this.opts.silenceMs !== null && elapsed > Math.max(this.opts.silenceMs * 2, 5000)) this.stop()
        return
      }
      analyser.getFloatTimeDomainData(buf)
      let sum = 0
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
      const rms = Math.sqrt(sum / buf.length)
      this.opts.onLevel?.(Math.min(1, rms * 12))
      if (rms > 0.02) { this.hadSpeech = true; this.lastLoud = now }
      if (!this.hadSpeech && elapsed > this.opts.noSpeechMs) return this.stop()
      if (this.hadSpeech && this.opts.silenceMs !== null && now - this.lastLoud > this.opts.silenceMs) return this.stop()
    }, 100)
    if (this.stopRequested) this.stop()
  }

  /** Mode « toucher » à partir de maintenant (l'élève a lâché tout de suite). */
  setSilenceMs(ms: number) { this.opts.silenceMs = ms }

  stop(cancel = false) {
    if (cancel) this.cancelled = true
    this.stopRequested = true
    if (this.timer) { window.clearInterval(this.timer); this.timer = null }
    if (this.rec && this.rec.state !== 'inactive') {
      try { this.rec.stop() } catch { this.finish(null) }
    } else if (!this.rec && this.stream) {
      this.finish(null)
    }
  }

  private finish(blob: Blob | null) {
    if (this.timer) { window.clearInterval(this.timer); this.timer = null }
    this.stream?.getTracks().forEach(t => t.stop())
    try { this.ctx?.close() } catch {}
    this.opts.onLevel?.(0)
    const r = this.resolveFn
    this.resolveFn = null
    r?.({ blob, hadSpeech: this.hadSpeech, cancelled: this.cancelled })
  }
}

/** Envoie l'audio au serveur et renvoie le texte transcrit ('' si rien).
 *  expected : phrase à répéter (atelier) ; context : dernière réplique de Dodo. */
export async function transcribe(blob: Blob, hint: { expected?: string; context?: string; anyLang?: boolean } = {}): Promise<{ text: string; unsure: boolean }> {
  const fd = new FormData()
  fd.append('audio', blob, 'speech')
  if (hint.expected) fd.append('expected', hint.expected)
  if (hint.context) fd.append('context', hint.context)
  if (hint.anyLang) fd.append('anyLang', '1')   // aide aux devoirs : l'élève peut parler français
  const res = await fetch('/api/tutor/stt', { method: 'POST', body: fd })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Je n\'ai pas pu comprendre. Réessaie.')
  return { text: (data.text || '').trim(), unsure: !!data.unsure }
}
