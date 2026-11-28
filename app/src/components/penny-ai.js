// Asks our server's AI what the learner meant when they talked to Penny.
//
// Only the words the phone heard are sent (never a recording), along with the
// name of the question, like 'parcel'. The server knows the rest.
// If the server, the AI or the internet isn't there, these return null and
// TalkToPenny uses its own simple word matching instead.

const withTimeout = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined)

let status = null // a promise of { ai, voice }, asked once per visit

export function pennyStatus() {
  status ??= fetch('/api/penny/status', { signal: withTimeout(4000) })
    .then((res) => (res.ok ? res.json() : { ai: false, voice: false }))
    .catch(() => ({ ai: false, voice: false }))
    .then((s) => {
      // If it failed (for example the phone was offline), ask again next time
      if (!s.ai) setTimeout(() => { status = null }, 30_000)
      return s
    })
  return status
}

// Returns { kind, choice, reply, sayUrl } or null.
//   kind: 'answer' | 'question' | 'unclear' | 'unsafe'
export async function askPenny({ scenario, heard, history }) {
  try {
    const res = await fetch('/api/penny', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario, heard, history }),
      signal: withTimeout(15000),
    })
    if (!res.ok) return null
    const out = await res.json()
    return { ...out, sayUrl: out.sayId ? `/api/penny/say/${out.sayId}` : null }
  } catch {
    return null
  }
}
