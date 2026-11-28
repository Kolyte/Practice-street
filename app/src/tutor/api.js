// Talks to the tutor server (server/index.js). Every call can fail, for example
// with no internet, so screens always show a friendly message instead of crashing.

async function call(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong')
    err.status = res.status
    throw err
  }
  return data
}

// A random ID for this phone in this workshop. Not linked to the learner in any way.
export function makeLearnerId() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const tidyCode = (code) => code.trim().toUpperCase().replace(/\s+/g, '-')

export const checkRoom = (code) => call(`/rooms/${encodeURIComponent(tidyCode(code))}`)

export const sendProgress = ({ code, learnerId }, done) =>
  call(`/rooms/${encodeURIComponent(code)}/learners/${learnerId}`, { method: 'PUT', body: JSON.stringify({ done }) })

export const openRoom = () => call('/rooms', { method: 'POST' })

export const roomSummary = ({ code, tutorKey }) =>
  call(`/rooms/${encodeURIComponent(code)}/summary`, { headers: { 'x-tutor-key': tutorKey } })

export const closeRoom = ({ code, tutorKey }) =>
  call(`/rooms/${encodeURIComponent(code)}`, { method: 'DELETE', headers: { 'x-tutor-key': tutorKey } })
