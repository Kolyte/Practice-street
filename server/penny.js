// "Talk to Percy" with an ElevenLabs agent.
//
// Percy is an ElevenLabs agent (made once by scripts/create-penny-agent.mjs).
// It listens, works out what the learner meant, and talks back in the same
// ElevenLabs voice as the lessons. For each question, the app asks this server
// for two things:
//   - a one-time link to start a conversation with Percy. The ElevenLabs key
//     stays here on the server and never goes to the phone.
//   - the scenario for that question (what's on screen, the right answer, why,
//     and a clue), so Percy knows exactly what she's talking about.
//
// When Percy hears an answer, he calls the app's "give_answer" tool and the
// lesson moves on. Questions get answered, unclear answers get asked again.
// If there's no agent set up, or anything goes wrong, the app falls back to
// its own simple word matching, so the lesson always works.
//
// Privacy: this server never sees or stores what the learner says.

import { SCENARIOS } from '../app/src/content/scenarios.js'

function describe(scenario) {
  const choices = Object.entries(scenario.choices).map(([id, meaning]) => `- "${id}": ${meaning}`).join('\n')
  return `Where: ${scenario.setting}
On screen: ${scenario.shows}
The question on screen: "${scenario.question}"
Choices (give_answer takes the id in quotes):
${choices}
Right answer: ${scenario.answer}
Why: ${scenario.why}
A clue you can give: ${scenario.clue}`
}

// A simple limit so one phone can't use up all the agent minutes: 10 chats a minute
const recent = new Map()
function tooMany(ip) {
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < 60_000)
  times.push(now)
  recent.set(ip, times)
  if (recent.size > 5000) recent.clear()
  return times.length > 10
}

export function addPercyRoutes(app) {
  // Read the keys here (not at the top) so the .env file has been loaded first
  const key = process.env.ELEVENLABS_API_KEY
  const agentId = process.env.ELEVENLABS_AGENT_ID
  const ready = Boolean(key && agentId)

  // The app asks this first, to know whether Percy's agent is set up
  app.get('/api/penny/status', (req, res) => res.json({ agent: ready }))

  // Start a chat with Percy about one question, e.g. /api/penny/session?scenario=parcel
  app.get('/api/penny/session', async (req, res) => {
    if (!ready) return res.status(503).json({ error: 'Percy is not set up' })
    const scenario = SCENARIOS[req.query.scenario]
    if (!scenario) return res.status(400).json({ error: 'Unknown question' })
    if (tooMany(req.ip)) return res.status(429).json({ error: 'Too many tries. Wait a minute.' })
    try {
      const r = await fetch(
        `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`,
        { headers: { 'xi-api-key': key }, signal: AbortSignal.timeout(10_000) },
      )
      if (!r.ok) {
        // ElevenLabs' reason (about the key or agent, never about the learner)
        console.warn(`Percy: ElevenLabs error ${r.status}: ${(await r.text()).slice(0, 300)}`)
        return res.status(502).json({ error: 'Percy is unavailable' })
      }
      const { signed_url: signedUrl } = await r.json()
      res.set('Cache-Control', 'no-store')
      res.json({
        signedUrl,
        dynamicVariables: { scenario: describe(scenario), question: scenario.question },
        choices: Object.keys(scenario.choices),
      })
    } catch (err) {
      console.warn(`Percy: ${err.name}`)
      res.status(502).json({ error: 'Percy is unavailable' })
    }
  })
}
