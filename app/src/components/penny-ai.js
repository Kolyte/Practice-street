// Talking to Percy, the ElevenLabs agent behind "Talk to Percy".
//
// Our server gives us a one-time link to Percy and the scenario for the
// question on screen. Then the learner's voice goes straight to ElevenLabs,
// where Percy listens, works out what they meant and talks back. When he hears
// an answer he calls our "give_answer" tool, and the lesson moves on.
//
// If the server or the internet isn't there, these return null and
// TalkToPercy uses its own simple word matching instead.

const withTimeout = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined)

let status = null // a promise of { agent }, asked once per visit

export function pennyStatus() {
  status ??= fetch('/api/penny/status', { signal: withTimeout(4000) })
    .then((res) => (res.ok ? res.json() : { agent: false, why: 'no-server' }))
    .catch(() => ({ agent: false, why: 'no-server' }))
    .then((s) => (s.agent || s.why ? s : { ...s, why: 'not-set-up' }))
    .then((s) => {
      // If it failed (for example the phone was offline), ask again next time
      if (!s.agent) setTimeout(() => { status = null }, 30_000)
      return s
    })
  return status
}

// Gets a chat ready before the learner taps, so it starts quickly: loads the
// ElevenLabs code and asks our server for a one-time link. Links are only good
// for a few minutes, so an old one is thrown away and a fresh one fetched.
let ready = null // { scenario, at, session: promise }
const FRESH_MS = 4 * 60_000

// Why the last chat couldn't start, for the note on screen and the console
export let percyProblem = null

const fetchSession = (scenario) =>
  fetch(`/api/penny/session?scenario=${encodeURIComponent(scenario)}`, { signal: withTimeout(10000) })
    .then(async (res) => {
      if (res.ok) return res.json()
      const body = await res.json().catch(() => ({}))
      percyProblem = `the server said: ${body.error ?? res.status}`
      return null
    })
    .catch(() => { percyProblem = "couldn't reach the server"; return null })

export function getPercyReady(scenario) {
  import('@elevenlabs/client').catch(() => {})
  if (ready?.scenario === scenario && Date.now() - ready.at < FRESH_MS) return
  ready = { scenario, at: Date.now(), session: fetchSession(scenario) }
}

function takeSession(scenario) {
  const fresh = ready?.scenario === scenario && Date.now() - ready.at < FRESH_MS
  const session = fresh ? ready.session : fetchSession(scenario)
  ready = null // each link works once
  return session
}

// Percy's voice uses tags like [warm] or [slow] to change how he sounds.
// They help the voice, but shouldn't be shown on screen.
export const withoutVoiceTags = (text) => String(text ?? '').replace(/\[[^\]]*\]\s*/g, '').replace(/\s{2,}/g, ' ').trim()

// Starts a voice chat with Percy about one question. Returns the conversation
// (call .endSession() to hang up), or null if Percy can't be reached.
//   onAnswer(choice)  the learner picked an answer
//   onHeard(text)     what the learner said
//   onSaid(text)      what Percy said
//   onMode(mode)      'speaking' or 'listening'
//   onEnd()           the chat finished
export async function startPercy({ scenario, onAnswer, onHeard, onSaid, onMode, onEnd }) {
  percyProblem = null
  try {
    const session = await takeSession(scenario)
    if (!session) return null
    const { signedUrl, dynamicVariables, choices } = session
    // Only load the ElevenLabs code when it's actually needed
    const { Conversation } = await import('@elevenlabs/client')
    let conversation = null
    let answered = false
    conversation = await Conversation.startSession({
      signedUrl,
      connectionType: 'websocket',
      dynamicVariables,
      clientTools: {
        give_answer: ({ choice }) => {
          if (answered || !choices.includes(choice)) return 'Not one of the choices. Ask again.'
          answered = true
          onAnswer(choice)
          // Hang up once the tool call is finished
          setTimeout(() => conversation?.endSession(), 0)
          return 'ok'
        },
      },
      onMessage: ({ message, role, source }) => ((role ?? source) === 'user' ? onHeard(message) : onSaid(withoutVoiceTags(message))),
      onModeChange: ({ mode }) => onMode(mode),
      onDisconnect: () => onEnd(),
      onError: (message) => console.warn('Percy:', message),
    })
    return conversation
  } catch (err) {
    percyProblem = err?.name === 'NotAllowedError' ? 'the microphone was blocked' : `ElevenLabs: ${err?.message ?? err}`
    console.warn('Percy could not start:', err)
    return null
  } finally {
    if (percyProblem) console.warn('Percy could not start:', percyProblem)
  }
}
