// Talking to Penny's ElevenLabs agent.
//
// Our server gives us a one-time link to Penny and the scenario for the
// question on screen. Then the learner's voice goes straight to ElevenLabs,
// where Penny listens, works out what they meant and talks back. When she hears
// an answer she calls our "give_answer" tool, and the lesson moves on.
//
// If the server or the internet isn't there, these return null and
// TalkToPenny uses its own simple word matching instead.

const withTimeout = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined)

let status = null // a promise of { agent }, asked once per visit

export function pennyStatus() {
  status ??= fetch('/api/penny/status', { signal: withTimeout(4000) })
    .then((res) => (res.ok ? res.json() : { agent: false }))
    .catch(() => ({ agent: false }))
    .then((s) => {
      // If it failed (for example the phone was offline), ask again next time
      if (!s.agent) setTimeout(() => { status = null }, 30_000)
      return s
    })
  return status
}

// Starts a voice chat with Penny about one question. Returns the conversation
// (call .endSession() to hang up), or null if Penny can't be reached.
//   onAnswer(choice)  the learner picked an answer
//   onHeard(text)     what the learner said
//   onSaid(text)      what Penny said
//   onMode(mode)      'speaking' or 'listening'
//   onEnd()           the chat finished
export async function startPenny({ scenario, onAnswer, onHeard, onSaid, onMode, onEnd }) {
  try {
    const res = await fetch(`/api/penny/session?scenario=${encodeURIComponent(scenario)}`, { signal: withTimeout(10000) })
    if (!res.ok) return null
    const { signedUrl, dynamicVariables, choices } = await res.json()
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
      onMessage: ({ message, role, source }) => ((role ?? source) === 'user' ? onHeard(message) : onSaid(message)),
      onModeChange: ({ mode }) => onMode(mode),
      onDisconnect: () => onEnd(),
      onError: () => {},
    })
    return conversation
  } catch {
    return null
  }
}
