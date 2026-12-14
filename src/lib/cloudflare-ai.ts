/**
 * v10.39 — Secours Cloudflare Workers AI (offre gratuite : 10 000 « neurones » par jour, pas d'entraînement
 * sur les contenus selon Cloudflare). Utilisé SEULEMENT quand Groq est saturé (limite gratuite atteinte).
 * Clé : variable CLOUDFLARE_API_TOKEN (ajoutée par Raïssa dans Vercel). L'identifiant de compte n'est pas secret.
 */
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '0075a328e6399a4fe4419cc68cc997e5'
const BASE = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai`

export const cloudflareReady = () => !!process.env.CLOUDFLARE_API_TOKEN

export async function cfChat(messages: { role: string; content: string }[], opts: { maxTokens?: number; temperature?: number; fast?: boolean } = {}): Promise<string> {
  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!token) throw new Error('CLOUDFLARE_API_TOKEN non défini')
  const model = opts.fast ? '@cf/openai/gpt-oss-20b' : '@cf/openai/gpt-oss-120b'
  const res = await fetch(`${BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: Math.max(opts.maxTokens ?? 400, 1200), temperature: opts.temperature ?? 0.7, reasoning_effort: 'low' }),
  })
  if (!res.ok) throw new Error(`Cloudflare ${model} ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const data = await res.json()
  const content: string = data?.choices?.[0]?.message?.content || ''
  const u = data?.usage
  if (u) console.log(`[cf-usage] ${model} in=${u.prompt_tokens} out=${u.completion_tokens}`)
  if (!content.trim()) throw new Error(`Cloudflare ${model}: réponse vide`)
  return content
}

export async function cfTranscribe(audio: Blob, opts: { language?: string; prompt?: string } = {}): Promise<string> {
  const token = process.env.CLOUDFLARE_API_TOKEN
  if (!token) throw new Error('CLOUDFLARE_API_TOKEN non défini')
  const b64 = Buffer.from(await audio.arrayBuffer()).toString('base64')
  const res = await fetch(`${BASE}/run/@cf/openai/whisper-large-v3-turbo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ audio: b64, ...(opts.language ? { language: opts.language } : {}), ...(opts.prompt ? { initial_prompt: opts.prompt } : {}) }),
  })
  if (!res.ok) throw new Error(`Cloudflare whisper ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const data = await res.json()
  console.log('[cf-stt] ok')
  return String(data?.result?.text || '').trim()
}
