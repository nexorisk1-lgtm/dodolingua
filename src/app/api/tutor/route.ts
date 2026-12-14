/**
 * v10.0 — API du tuteur vocal.
 *
 * POST { action: 'start'|'reply'|'help'|'feedback', sceneId, messages: [{role,text}], target?, context? }
 *  - start    → { replyEn, replyFr, intent }
 *  - reply    → { replyEn, replyFr, intent }
 *  - help     → { suggestions: [{en, fr}, {en, fr}] }
 *  - feedback → { ok, successFr, original, betterEn, betterFr, explanationFr, ruleFr }
 *
 * Groq (gpt-oss, JSON forcé) en premier, Gemini en secours. Clés côté serveur.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { askGroq, type GroqMessage } from '@/lib/groq'
import { askGemini } from '@/lib/gemini'
import { buildTutorPrompt, cleanLine, getScene, parseJsonLoose, type TutorAction } from '@/lib/tutor'
import { getPartner } from '@/lib/partners'
import { SCENE_CONTENT } from '@/lib/tutor-content'

const DAILY_LIMIT = 300
const ACTIONS: TutorAction[] = ['start', 'reply', 'help', 'feedback', 'phrases', 'review']

/** Récupère la réplique d'un JSON cassé ; '' si rien d'utilisable (on n'invente rien). */
function salvageReply(s: string): string {
  const m = s.match(/"replyEn"\s*:\s*"((?:[^"\\]|\\.)*)/)
  if (m) return m[1].replace(/\\"/g, '"')
  if (/[{}]|"\w+"\s*:/.test(s)) return ''
  return s.trim()
}

async function ask(messagesIn: GroqMessage[], systemPrompt: string, temperature: number, action: TutorAction) {
  // Gemini exige que le premier message vienne de l'élève
  const messages = messagesIn[0]?.role === 'model'
    ? [{ role: 'user' as const, text: '(start)' }, ...messagesIn]
    : messagesIn
  try {
    // v10.38 — la vérification des phrases passe d'abord par le petit modèle (quota séparé) :
    // le grand modèle garde son quota pour les réponses des partenaires
    const fast = action === 'feedback'
    const raw = await askGroq(messages, { systemPrompt, temperature, maxOutputTokens: 400, json: true, fast })
    const parsed = parseJsonLoose(raw)
    if (parsed) return { parsed, provider: 'groq' }
    // 2e essai sans le mode JSON strict, avec un rappel du format
    const raw2 = await askGroq(messages, { systemPrompt: `${systemPrompt}\nReply with the JSON object ONLY.`, temperature: 0.3, maxOutputTokens: 400, fast })
    const parsed2 = parseJsonLoose(raw2)
    if (parsed2) return { parsed: parsed2, provider: 'groq' }
    // Dernier filet (conversation seulement) : on récupère la réplique plutôt qu'une panne
    if (action === 'start' || action === 'reply') {
      const plain = cleanLine(salvageReply(raw) || salvageReply(raw2 || ''), 300)
      if (plain) return { parsed: { replyEn: plain, replyFr: '', intent: 'continue' }, provider: 'groq-text' }
    }
    throw new Error('JSON invalide (groq)')
  } catch (eGroq: any) {
    console.error('[tutor] groq fail:', eGroq?.message?.slice(0, 300))
    // v10.38 — plus de secours Gemini : son offre gratuite peut réutiliser les échanges pour améliorer
    // ses produits et exclut les applis utilisées par des mineurs (décision de Raïssa : pas d'entraînement
    // sur nos données). Le secours prévu est Cloudflare Workers AI (à brancher).
    throw eGroq
  }
}

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Connexion requise' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const action = body.action as TutorAction
  if (!ACTIONS.includes(action)) return NextResponse.json({ error: 'action inconnue' }, { status: 400 })
  const baseScene = getScene(body.sceneId)
  // Partenaire seulement pour « Discuter librement » et « Surprends-moi »
  const partner = baseScene.drill === false && baseScene.id !== 'devoirs' ? getPartner(body.partnerId) : null
  // Avec un partenaire, « Surprends-moi » = un sujet surprise entre amis (pas un jeu de rôle)
  let scene = partner && baseScene.id === 'surprise'
    ? { ...baseScene, brief: 'SURPRISE TOPIC between friends: pick ONE light everyday topic adapted to the level (weekend, food, weather, a trip, music, animals, a film, the park...), NOT based on your own job or hobbies, different from the previous one if given. In your first line, greet the learner by name, announce the topic in a few words and ask ONE easy question about it.' }
    : partner && baseScene.id === 'libre'
      ? { ...baseScene, brief: 'FREE CONVERSATION: the LEARNER chooses the topic. You already asked what they want to talk about. Follow their topic and ask about it. Your own job and tastes are optional: mention them only if they fit the topic or if the learner asks. Never steer the conversation to your own hobbies. If the learner has no idea, suggest two easy topics and let them choose.' }
      : baseScene
  // Aide aux devoirs : on adapte le professeur au niveau scolaire
  const LEVEL_EN: Record<string, string> = {
    primaire: 'a primary school child in France (age 6 to 11, beginner English): tiny sentences, lots of encouragement, games',
    college: 'a French middle school student (collège, age 11 to 15, English level A1 to A2)',
    lycee: 'a French high school student (lycée, age 15 to 18, English level A2 to B1, may prepare the baccalauréat)',
    universite: 'a university student (English level B1 to B2, may need help with texts, essays or presentations)',
  }
  const lvl = typeof body.schoolLevel === 'string' && Object.prototype.hasOwnProperty.call(LEVEL_EN, body.schoolLevel) ? LEVEL_EN[body.schoolLevel] : null
  if (scene.id === 'devoirs' && lvl) scene = { ...scene, brief: `${scene.brief} The student is ${lvl}. Adapt your words and explanations to that age.` }
  // « Autre sujet » : on évite de reproposer le précédent
  const previous = cleanLine(body.previous, 200)
  if (previous && scene.id === 'surprise') scene = { ...scene, brief: `${scene.brief} The previous topic started with: "${previous}". Choose a DIFFERENT topic.` }

  // Historique : 20 derniers tours max, textes bornés
  const history: GroqMessage[] = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: any) => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
    .slice(-20)
    .map((m: any) => ({ role: m.role, text: m.text.slice(0, 600) }))

  // Ajout aux révisions (accepté par l'élève) : pas d'appel IA
  if (action === 'review') {
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 20)
      .map((it: any) => ({
        original: cleanLine(it?.original, 500),
        corrected: cleanLine(it?.corrected, 500),
        fr: cleanLine(it?.fr, 500),
        rule: cleanLine(it?.rule, 60),
        reason: cleanLine(it?.reason, 400),
        point: it?.point === true,
        example: cleanLine(it?.example, 300),
      }))
      .filter((it: any) => it.corrected)
    const seen = new Set<string>()
    const unique = items.filter((it: any) => {
      const k = (it.original || it.corrected).toLowerCase()
      if (seen.has(k)) return false
      seen.add(k); return true
    })
    if (!unique.length) return NextResponse.json({ saved: 0 })
    const rows = unique.map((it: any) => ({
      user_id: user.id, lang_code: 'en-GB', source_mode: 'tuteur',
      original_text: it.original || it.corrected, corrected_text: it.corrected,
      reason: it.reason || null, corrected_fr: it.fr || null, grammar_rule: it.rule || null,
      fsrs_state: {}, next_review: new Date().toISOString(),
      lapses: 0, consec_correct: 0, is_drill_variant: false,
    }))
    const { error } = await supabase.from('coach_corrections').upsert(rows, { onConflict: 'user_id,lang_code,original_text', ignoreDuplicates: true })
    if (error) return NextResponse.json({ error: 'Impossible d\'enregistrer pour le moment.' }, { status: 500 })
    const pts = unique.filter((x: any) => x.point).slice(0, 3)
    const { data: savedRows } = pts.length
      ? await supabase.from('coach_corrections').select('id, original_text').eq('user_id', user.id).eq('lang_code', 'en-GB')
          .in('original_text', pts.map((x: any) => x.original || x.corrected))
      : { data: [] as any[] }
    // Les phrases d'entraînement comptent dans le quota du jour (une fois par bilan)
    let canDrill = false
    if (pts.length) {
      const { data: ok } = await supabase.rpc('consume_quota', { p_action: 'tutor_call', p_limit: DAILY_LIMIT })
      canDrill = ok === true
    }
    // v10.31 — points de conversation libre : 3 NOUVELLES phrases d'entraînement sur la même règle
    // (on ne révise pas la phrase sortie de son contexte, on pratique le point)
    await Promise.all((canDrill ? pts : []).map(async (it: any) => {
      const parent = (savedRows || []).find((r: any) => r.original_text === (it.original || it.corrected))
      if (!parent) return
      try {
        const raw = await askGroq([{ role: 'user', text: 'Generate now.' }], {
          systemPrompt: `Generate exactly 3 short, natural British English sentences (5 to 10 words, everyday life, easy words) that practise this point: "${it.original} -> ${it.corrected}" (${it.rule || 'grammar'}). Example: "${it.example || it.corrected}". Use different situations. Output 3 lines only, no numbers, no quotes.`,
          temperature: 0.7, maxOutputTokens: 150,
        })
        const lines = raw.split('\n').map((l: string) => l.replace(/^\s*[-*\d.)]+\s*/, '').replace(/^"|"$/g, '').trim()).filter((l: string) => l.length > 4 && l.length < 120).slice(0, 3)
        if (lines.length) await supabase.from('coach_corrections').upsert(lines.map((v: string) => ({
          user_id: user.id, lang_code: 'en-GB', source_mode: 'tuteur', original_text: v, corrected_text: v,
          reason: it.reason || null, corrected_fr: null, grammar_rule: it.rule || null,
          fsrs_state: {}, next_review: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          lapses: 0, consec_correct: 0, parent_correction_id: parent.id, is_drill_variant: true,
        })), { onConflict: 'user_id,lang_code,original_text', ignoreDuplicates: true })
      } catch (e) { console.warn('[tutor] variantes du point non générées', e) }
    }))
    return NextResponse.json({ saved: rows.length })
  }

  // Quota journalier (atomique, côté base)
  const { data: allowed, error: quotaErr } = await supabase.rpc('consume_quota', { p_action: 'tutor_call', p_limit: DAILY_LIMIT })
  if (quotaErr) {
    console.error('[tutor] quota error:', quotaErr.message)
    return NextResponse.json({ error: 'Service momentanément indisponible.' }, { status: 503 })
  }
  if (allowed !== true) {
    return NextResponse.json({ error: 'Tu as beaucoup parlé aujourd\'hui ! Reviens demain.' }, { status: 429 })
  }

  // Contexte élève : prénom + niveau
  const [{ data: profile }, { data: lang }] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', user.id).maybeSingle(),
    supabase.from('user_languages').select('cefr_global').eq('user_id', user.id).eq('is_current', true).maybeSingle(),
  ])
  const name = (profile?.display_name || '').split(' ')[0] || 'friend'
  const cefr = (lang?.cefr_global as string) || 'A2'

  const learned: string[] = (Array.isArray(body.learned) ? body.learned : [])
    .map((x: unknown) => cleanLine(x, 120)).filter(Boolean).slice(0, 8)
  const systemPrompt = buildTutorPrompt({ action, scene, cefr, name, learned, partner,
    prepared: (SCENE_CONTENT[scene.id] || []).filter(x => x.kind === 'phrase').map(x => x.en.replace(/\bSam\b/g, name)) })

  // Messages envoyés au modèle selon l'action
  let messages: GroqMessage[]
  if (action === 'start') {
    messages = [{ role: 'user', text: 'Start the conversation now.' }]
  } else if (action === 'phrases') {
    messages = [{ role: 'user', text: 'Give the 6 phrases now.' }]
  } else if (action === 'reply') {
    if (!history.length || history[history.length - 1].role !== 'user') {
      return NextResponse.json({ error: 'message élève manquant' }, { status: 400 })
    }
    messages = history
  } else if (action === 'help') {
    messages = [...history, { role: 'user', text: '[HELP ME ANSWER the last tutor line — reply with the JSON suggestions only]' }]
  } else {
    const target = cleanLine(body.target, 500)
    if (!target) return NextResponse.json({ error: 'phrase à corriger manquante' }, { status: 400 })
    const context = cleanLine(body.context, 300)
    messages = [{ role: 'user', text: `Tutor line: "${context || '(none)'}"\nLearner sentence to correct: "${target}"` }]
  }

  let result: { parsed: any; provider: string }
  try {
    result = await ask(messages, systemPrompt, action === 'feedback' ? 0.2 : 0.7, action)
  } catch (e: any) {
    console.error('[tutor] all providers failed:', e?.message)
    return NextResponse.json({ error: 'Dodo n\'arrive pas à répondre. Réessaie dans un instant.' }, { status: 503 })
  }
  const p = result.parsed

  if (action === 'start' || action === 'reply') {
    const replyEn = cleanLine(p.replyEn) || 'Sorry, could you say that again?'
    const replyFr = cleanLine(p.replyFr) || ''
    const intent = ['continue', 'clarify', 'end'].includes(p.intent) ? p.intent : 'continue'
    // Quête « pratique » du jour
    if (action === 'reply') {
      await supabase.from('daily_quests').upsert({
        user_id: user.id, lang_code: 'en-GB', date: new Date().toISOString().slice(0, 10), quest_type: 'pratique', status: 'in_progress',
      }, { onConflict: 'user_id,lang_code,date,quest_type' })
    }
    const MOODS = ['cheerful', 'warm', 'friendly', 'excited', 'casual', 'giggling']
    const mood = partner && MOODS.includes(p.mood) ? p.mood : undefined
    const fix = partner && action === 'reply' && typeof p.fix === 'string' ? cleanLine(p.fix, 300) : ''
    return NextResponse.json({ replyEn, replyFr, intent, ...(mood ? { mood } : {}), ...(fix ? { fix } : {}) })
  }

  if (action === 'phrases') {
    const phrases = (Array.isArray(p.phrases) ? p.phrases : [])
      .map((s: any) => ({ en: cleanLine(s?.en, 200), fr: cleanLine(s?.fr, 200) }))
      .filter((s: any) => s.en)
      .slice(0, 6)
    if (phrases.length < 3) return NextResponse.json({ error: 'Pas de phrases pour l\'instant, réessaie.' }, { status: 503 })
    return NextResponse.json({ phrases })
  }

  if (action === 'help') {
    const suggestions = (Array.isArray(p.suggestions) ? p.suggestions : [])
      .map((s: any) => ({ en: cleanLine(s?.en, 200), fr: cleanLine(s?.fr, 200) }))
      .filter((s: any) => s.en)
      .slice(0, 2)
    if (!suggestions.length) return NextResponse.json({ error: 'Pas d\'idée pour l\'instant, réessaie.' }, { status: 503 })
    return NextResponse.json({ suggestions })
  }

  // feedback
  const fb = {
    ok: !!p.ok,
    tip: !p.ok && !!p.tip,
    successFr: cleanLine(p.successFr, 200),
    original: cleanLine(p.original, 500) || cleanLine(body.target, 500),
    betterEn: cleanLine(p.betterEn, 500) || cleanLine(body.target, 500),
    betterFr: cleanLine(p.betterFr, 500),
    explanationFr: cleanLine(p.explanationFr, 400),
    explanationEn: cleanLine(p.explanationEn, 300),
    ruleFr: cleanLine(p.ruleFr, 60),
  }
  // Filet de sécurité : si la « correction » ne change que la ponctuation ou les
  // majuscules (transcription vocale), ce n'est pas une erreur.
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!fb.ok && norm(fb.betterEn) === norm(fb.original)) {
    fb.ok = true
  }
  return NextResponse.json(fb)
}
