import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { LESSONS } from '../progress/lessons.js'
import { closeRoom, openRoom, roomSummary } from './api.js'

const KEY = 'practice-street-tutor'
const loadRoom = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
}
const saveRoom = (room) => {
  try { room ? localStorage.setItem(KEY, JSON.stringify(room)) : localStorage.removeItem(KEY) } catch { /* ignore */ }
}

// Tutor mode: open a room, show its code big enough to read across a room,
// and show anonymous totals that update by themselves every few seconds.
export default function TutorScreen({ go }) {
  const [room, setRoom] = useState(loadRoom) // { code, tutorKey }
  const [summary, setSummary] = useState(null)
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!room) return
    let stopped = false
    const refresh = () =>
      roomSummary(room)
        .then((s) => { if (!stopped) { setSummary(s); setProblem(null) } })
        .catch((err) => {
          if (stopped) return
          if (err.status === 404) { saveRoom(null); setRoom(null) } // room was closed or expired
          else setProblem("Can't reach the tutor server right now. Retrying...")
        })
    refresh()
    const timer = setInterval(refresh, 4000)
    return () => { stopped = true; clearInterval(timer) }
  }, [room])

  const start = async () => {
    setBusy(true)
    try {
      const r = await openRoom()
      saveRoom(r)
      setRoom(r)
      setProblem(null)
    } catch {
      setProblem("Couldn't start a workshop. Is the tutor server running? (In the server folder: npm start)")
    }
    setBusy(false)
  }

  const end = async () => {
    try { await closeRoom(room) } catch { /* it will expire on its own */ }
    saveRoom(null)
    setRoom(null)
    setSummary(null)
  }

  if (!room) {
    return (
      <section className="step">
        <p className="eyebrow">For tutors and volunteers</p>
        <h2>Run a workshop</h2>
        <p>
          Start a workshop to get a room code. Learners type it in on their own phones, and you'll see
          how the group is getting on, like <em>"3 of 8 have finished signing up"</em>.
        </p>
        <div className="note-card">
          <h3>What you will and won't see</h3>
          <ul className="plain-list">
            <li><Icon name="check" /> How many people joined, and how many finished each lesson</li>
            <li><Icon name="check" /> Totals only, never who did what</li>
            <li><Icon name="check" /> No names, numbers or personal details, ever</li>
            <li><Icon name="check" /> The room is deleted when you end it, or after 24 hours</li>
          </ul>
        </div>
        {problem && <p className="alert" role="alert">{problem}</p>}
        <button className="btn btn-primary" onClick={start} disabled={busy}>
          {busy ? 'Starting...' : 'Start a workshop'}
        </button>
        <button className="btn btn-secondary" onClick={() => go('welcome')}>Back</button>
      </section>
    )
  }

  const joined = summary?.learners ?? 0
  return (
    <section className="step tutor">
      <p className="eyebrow">Workshop running</p>
      <div className="room-code-card">
        <p>Ask learners to tap <strong>Join a workshop</strong> and type:</p>
        <p className="room-code">{room.code}</p>
      </div>

      <p className="joined"><Icon name="users" /> <strong>{joined}</strong> {joined === 1 ? 'learner has' : 'learners have'} joined</p>
      {problem && <p className="alert" role="status">{problem}</p>}

      <ul className="tally">
        {LESSONS.map((l) => {
          const n = summary?.finished?.[l.id] ?? 0
          const pct = joined ? Math.round((n / joined) * 100) : 0
          return (
            <li key={l.id}>
              <div className="tally-top">
                <span>{l.title}</span>
                <strong>{n} of {joined}</strong>
              </div>
              <div className="tally-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={l.title}>
                <span style={{ width: `${pct}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
      <p className="small">Updates every few seconds. Learners' progress also stays on their own phones.</p>
      <button className="btn btn-danger" onClick={end}>End workshop and delete room</button>
    </section>
  )
}
