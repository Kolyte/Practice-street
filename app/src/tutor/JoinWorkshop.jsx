import { useState } from 'react'
import { checkRoom, makeLearnerId, tidyCode } from './api.js'
import { useApp } from '../AppState.jsx'

// For learners in a group session: type the tutor's room code to join.
export default function JoinWorkshop() {
  const { workshop, setWorkshop } = useApp()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  if (workshop) {
    return (
      <div className="workshop-chip">
        <span>In workshop <strong>{workshop.code}</strong></span>
        <button className="link-btn" onClick={() => setWorkshop(null)}>Leave</button>
      </div>
    )
  }

  if (!open) {
    return (
      <button className="link-btn" onClick={() => setOpen(true)}>
        In a group session? Join a workshop
      </button>
    )
  }

  const join = async (e) => {
    e.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      const { code: real } = await checkRoom(code)
      setWorkshop({ code: real, learnerId: makeLearnerId() })
    } catch (err) {
      setProblem(err.status === 404
        ? "We couldn't find that room. Check the code with your tutor."
        : "Can't connect right now. You can still practise on your own.")
    }
    setBusy(false)
  }

  return (
    <form className="form join-form panel" onSubmit={join}>
      <label htmlFor="room">Room code from your tutor</label>
      <input id="room" className="input input-room" value={code} autoComplete="off" autoCapitalize="characters"
        onChange={(e) => setCode(e.target.value)} placeholder="e.g. PEAR-27" />
      <p className="small">Your tutor will only see totals. Not your name or anything you type.</p>
      {problem && <p className="alert" role="alert">{problem}</p>}
      <button className="btn btn-primary" disabled={!tidyCode(code) || busy}>{busy ? 'Joining...' : 'Join'}</button>
    </form>
  )
}
