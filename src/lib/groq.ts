/**
 * Client Groq — OpenAI GPT-OSS 20B (rapide, pas cher) avec fallback 120B (qualité).
 * Les modèles Llama ont été reclassés Enterprise par Groq en 2026 ; GPT-OSS
 * reste accessible aux comptes standards. Pricing extrêmement bas (<1 $/mois
 * pour usage perso raisonnable). Compte Groq avec crédit free initial ou
 * payment method.
 * API compatible OpenAI.
 */

import { cfChat, cloudflareReady } from './cloudflare-ai'

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
// v9.118 — Primaire = 120B (meilleur sur C1/C2/business), fallback = 20B (rapide, moins cher)
const PRIMARY_MODEL = 'openai/gpt-oss-120b'     // 500 t/s, intelligent (C1/C2/pro)
const FALLBACK_MODEL = 'openai/gpt-oss-20b'     // 1000 t/s, rapide (fallback)

export interface GroqMessage {
  role: 'user' | 'model'
  text: string
}

export interface GroqOptions {
  systemPrompt?: string
  temperature?: number
  maxOutputTokens?: number
  /** v10.0 — force une réponse JSON valide (response_format json_object) */
  json?: boolean
  /** v10.16 — conversation en direct : modèle rapide d'abord (réponse ~2× plus vite), le gros en secours */
  fast?: boolean
}

export async function askGroq(messages: GroqMessage[], opts: GroqOptions = {}): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('GROQ_API_KEY non défini')

  const oaiMessages: { role: string; content: string }[] = []
  if (opts.systemPrompt) {
    oaiMessages.push({ role: 'system', content: opts.systemPrompt })
  }
  for (const m of messages) {
    oaiMessages.push({
      role: m.role === 'model' ? 'assistant' : 'user',
      content: m.text,
    })
  }

  async function tryModel(model: string, json = !!opts.json): Promise<string> {
    const res = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      // v10.0 — FIX CRITIQUE : gpt-oss est un modèle « qui réfléchit ». Son
      // raisonnement interne est décompté de max_tokens. Avec 120-250 tokens, il
      // épuisait tout le budget à réfléchir et renvoyait une réponse VIDE
      // (d'où les « … » du coach). On réduit le raisonnement au minimum et on
      // garantit un budget plancher de 1 200 tokens.
      body: JSON.stringify({
        model,
        messages: oaiMessages,
        max_tokens: Math.max(opts.maxOutputTokens ?? 300, 1200),
        temperature: opts.temperature ?? 0.7,
        reasoning_effort: 'low',
        include_reasoning: false,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
    })
    if (!res.ok) {
      const txt = await res.text()
      // v10.11 — Le mode JSON strict refuse parfois une réponse presque juste (« json_validate_failed »).
      // On récupère ce que le modèle a écrit ; s'il n'y a rien d'utilisable, on réessaie sans le mode strict.
      if (json && res.status === 400 && txt.includes('json_validate_failed')) {
        let failed = ''
        try { failed = JSON.parse(txt)?.error?.failed_generation || '' } catch {}
        if (failed.includes('{') && failed.includes('}')) return failed
        return await tryModel(model, false)
      }
      throw new Error(`Groq ${model} ${res.status}: ${txt.slice(0, 200)}`)
    }
    const data = await res.json()
    const content: string = data?.choices?.[0]?.message?.content || ''
    // v10.38 — mesure de la consommation (le quota gratuit se compte en jetons par jour)
    const u = data?.usage
    if (u) console.log(`[groq-usage] ${model} in=${u.prompt_tokens} out=${u.completion_tokens} total=${u.total_tokens}`)
    // v10.0 — une réponse vide est une ERREUR (déclenche le modèle de secours)
    if (!content.trim()) throw new Error(`Groq ${model}: réponse vide`)
    return content
  }

  const [first, second] = opts.fast ? [FALLBACK_MODEL, PRIMARY_MODEL] : [PRIMARY_MODEL, FALLBACK_MODEL]
  try {
    return await tryModel(first)
  } catch (e1) {
    // Secours sur l'autre modèle si le premier est limité ou tombe
    try {
      return await tryModel(second)
    } catch (e2: any) {
      // v10.39 — Groq saturé (limite gratuite) : relais Cloudflare Workers AI si la clé est en place
      if (!cloudflareReady()) throw e2
      console.warn('[groq] saturé, relais Cloudflare :', String(e2?.message || '').slice(0, 120))
      return await cfChat(oaiMessages, { maxTokens: opts.maxOutputTokens, temperature: opts.temperature, fast: opts.fast })
    }
  }
}
