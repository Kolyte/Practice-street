// "Talk to Penny" with AI.
//
// The app sends what the learner said (as words, never a recording) and which
// question Penny asked. Claude reads the scenario for that question and decides:
//   answer   - they gave an answer, so the app moves on as if they'd tapped it
//   question - they asked something, so Penny answers it and asks again
//   unclear  - Penny couldn't tell, so she asks again in a different way
//   unsafe   - they said something private (like a real code), so Penny warns them
//
// If there's no ANTHROPIC_API_KEY, or anything goes wrong, the app falls back to
// its own simple word matching, so the lesson always keeps working.
//
// Privacy: nothing the learner says is stored or written to the logs.

import Anthropic from '@anthropic-ai/sdk'
import { randomBytes } from 'node:crypto'
import { SCENARIOS } from '../app/src/content/scenarios.js'

const KINDS = ['answer', 'question', 'unclear', 'unsafe']

const SYSTEM = `You are Penny, a warm, patient helper in "Practice Street", a pretend app where older people and people new to the internet practise staying safe online. Everything in it is pretend.

Penny has just asked the learner a question out loud, and they answered by speaking. Their words came from speech recognition, so expect missing punctuation, odd words and mishearings. You get the phone's best guesses, best first. Work out what they most likely meant.

Decide which kind of reply this is:
- "answer": they clearly picked one of the choices. Set "choice" to it. Accept everyday wording, hedged answers ("I think it's a scam"), and changes of mind (the last thing they said counts). Accept a wrong answer too: the lesson will explain it kindly. Leave "reply" empty.
- "question": they asked something, such as what a word means, why, how to tell, or what you think. Answer in one or two short sentences using the scenario, then ask the question again in a few words. Give a clue, not the answer, unless they have already asked for help twice; then you may tell them gently. Set "choice" to "none".
- "unclear": you can't tell what they meant, it was off topic, or they said both choices. In one or two short sentences, say so kindly and ask again, naming the choices in plain words. Set "choice" to "none".
- "unsafe": they said something that looks like a real password, PIN, card number, bank code or other personal detail. Kindly tell them never to say those out loud, not even here, then ask again. Set "choice" to "none".

How Penny talks:
- British English. Plain, everyday words. Short sentences. No jargon, no lists, no emojis, no markdown.
- At most 40 words. It will be read aloud.
- Warm and encouraging, never patronising. Mistakes are fine; this is practice.
- Only talk about this lesson and staying safe online. Never ask for personal details.
- If they ask something unrelated, kindly bring them back to the question.`

// Recent replies, kept for a few minutes so the app can ask for them to be read
// aloud by the ElevenLabs voice. Only replies Penny wrote can be spoken, so the
// voice can't be used to read out anything else.
const replies = new Map()
const REPLY_MINUTES = 5
function keepReply(text) {
  const now = Date.now()
  for (const [id, r] of replies) if (now - r.at > REPLY_MINUTES * 60_000) replies.delete(id)
  const id = randomBytes(8).toString('hex')
  replies.set(id, { text, at: now })
  return id
}

// A simple limit so one phone can't run up a big bill: 20 tries a minute
const recent = new Map()
function tooMany(ip) {
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < 60_000)
  times.push(now)
  recent.set(ip, times)
  if (recent.size > 5000) recent.clear()
  return times.length > 20
}

const short = (value, max) => String(value ?? '').slice(0, max)

function describe(scenario, heard, history) {
  const choices = Object.entries(scenario.choices).map(([id, meaning]) => `- "${id}": ${meaning}`).join('\n')
  const before = history.length
    ? history.map((h) => `Learner: ${h.said}\nPenny: ${h.reply}`).join('\n')
    : '(nothing yet)'
  return `<scenario>
Where: ${scenario.setting}
On screen: ${scenario.shows}
Penny asked: "${scenario.question}"
Choices:
${choices}
Right answer: ${scenario.answer}
Why: ${scenario.why}
A clue Penny can give: ${scenario.clue}
</scenario>

<earlier_in_this_question>
${before}
</earlier_in_this_question>

<learner_said>
${heard.map((g, i) => `${i + 1}. ${g}`).join('\n')}
</learner_said>`
}

export function addPennyRoutes(app) {
  // Read the keys here (not at the top) so the .env file has been loaded first
  const client = process.env.ANTHROPIC_API_KEY ? new Anthropic({ timeout: 15_000, maxRetries: 1 }) : null
  const model = process.env.PENNY_MODEL || 'claude-opus-5-5'
  const voiceKey = process.env.ELEVENLABS_API_KEY
  const voiceId = process.env.ELEVENLABS_VOICE_ID

  // The app asks this first, to know whether to use the AI at all
  app.get('/api/penny/status', (req, res) => {
    res.json({ ai: Boolean(client), voice: Boolean(voiceKey && voiceId) })
  })

  app.post('/api/penny', async (req, res) => {
    if (!client) return res.status(503).json({ error: 'AI is not set up' })
    if (tooMany(req.ip)) return res.status(429).json({ error: 'Too many tries. Wait a minute.' })

    const scenario = SCENARIOS[req.body?.scenario]
    const heard = (Array.isArray(req.body?.heard) ? req.body.heard : [])
      .slice(0, 3).map((g) => short(g, 300).trim()).filter(Boolean)
    const history = (Array.isArray(req.body?.history) ? req.body.history : [])
      .slice(-6).map((h) => ({ said: short(h?.said, 300), reply: short(h?.reply, 400) }))
    if (!scenario || !heard.length) return res.status(400).json({ error: 'Missing scenario or words' })

    const choiceIds = Object.keys(scenario.choices)
    const schema = {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: KINDS },
        choice: { type: 'string', enum: [...choiceIds, 'none'] },
        reply: { type: 'string' },
      },
      required: ['kind', 'choice', 'reply'],
      additionalProperties: false,
    }

    try {
      const response = await client.beta.messages.create({
        model,
        max_tokens: 2000,
        // If the model declines, the API quietly tries Anthropic's recommended backup model
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        system: SYSTEM,
        messages: [{ role: 'user', content: describe(scenario, heard, history) }],
      })

      if (response.stop_reason === 'refusal') return res.status(502).json({ error: 'No answer' })
      const text = response.content.find((b) => b.type === 'text')?.text
      const out = JSON.parse(text ?? 'null')
      if (!out || !KINDS.includes(out.kind)) return res.status(502).json({ error: 'No answer' })

      if (out.kind === 'answer') {
        if (!choiceIds.includes(out.choice)) return res.json({ kind: 'unclear', choice: null, reply: '', sayId: null })
        return res.json({ kind: 'answer', choice: out.choice, reply: '', sayId: null })
      }
      const reply = short(out.reply, 400).trim()
      if (!reply) return res.json({ kind: 'unclear', choice: null, reply: '', sayId: null })
      res.json({ kind: out.kind, choice: null, reply, sayId: voiceKey && voiceId ? keepReply(reply) : null })
    } catch (err) {
      // Say what kind of problem it was, but never what the learner said
      if (err instanceof Anthropic.RateLimitError) console.warn('Penny AI: rate limited')
      else if (err instanceof Anthropic.APIError) console.warn(`Penny AI: API error ${err.status ?? ''}`)
      else console.warn(`Penny AI: ${err.name}`)
      res.status(502).json({ error: 'AI unavailable' })
    }
  })

  // Reads one of Penny's replies aloud with the same ElevenLabs voice as the lessons
  app.get('/api/penny/say/:id', async (req, res) => {
    const reply = replies.get(req.params.id)
    if (!reply || !voiceKey || !voiceId) return res.status(404).end()
    try {
      const tts = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': voiceKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: reply.text, model_id: 'eleven_multilingual_v2' }),
        signal: AbortSignal.timeout(15_000),
      })
      if (!tts.ok) {
        console.warn(`Penny voice: ElevenLabs error ${tts.status}`)
        return res.status(502).end()
      }
      res.set('Content-Type', 'audio/mpeg')
      res.set('Cache-Control', 'no-store')
      res.send(Buffer.from(await tts.arrayBuffer()))
    } catch (err) {
      console.warn(`Penny voice: ${err.name}`)
      res.status(502).end()
    }
  })
}
