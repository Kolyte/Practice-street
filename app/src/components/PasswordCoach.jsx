import { useState } from 'react'
import Icon from './Icon.jsx'

const COMMON = ['password', '123456', '12345678', 'qwerty', 'letmein', 'welcome', 'iloveyou',
  'monkey', 'football', 'abc123', 'admin', 'penny', 'pennybank', 'sunshine', 'princess']

// Checks a password and explains, in plain words, what would make it stronger.
export function checkPassword(password, username = '') {
  const lower = password.toLowerCase()
  const name = username.toLowerCase().replace(/\s+/g, '')
  return [
    { ok: password.length >= 12, text: 'At least 12 letters long (three words is an easy way)' },
    { ok: password.length > 0 && !COMMON.some((w) => lower.includes(w)), text: 'Not a common password like "password123"' },
    { ok: password.length > 0 && (!name || !lower.replace(/\s+/g, '').includes(name)), text: "Doesn't include your username" },
  ]
}

export default function PasswordCoach({ username, onStrong, mustDifferFrom, buttonText = 'Save password' }) {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const checks = checkPassword(password, username)
  const same = mustDifferFrom && password === mustDifferFrom
  const passed = checks.filter((c) => c.ok).length
  const strong = passed === checks.length && !same
  const level = password.length === 0 ? 0 : strong ? 3 : passed >= 2 ? 2 : 1
  const label = ['', 'Too easy to guess', 'Getting there', 'Strong!'][level]

  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (strong) onStrong(password) }}>
      <label htmlFor="pw">Practice password</label>
      <div className="pw-row">
        <input
          id="pw"
          className="input"
          type={show ? 'text' : 'password'}
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="e.g. TeapotRiverBalloon"
        />
        <button type="button" className="btn btn-small" onClick={() => setShow(!show)} aria-pressed={show}>
          {show ? 'Hide' : 'Show'}
        </button>
      </div>

      <div className={`meter meter-${level}`} aria-hidden="true"><span /></div>
      {label && <p className={`meter-label meter-label-${level}`} aria-live="polite">{label}</p>}

      <ul className="checks">
        {checks.map((c) => (
          <li key={c.text} className={c.ok ? 'ok' : ''}>
            <span className="tick" aria-hidden="true">{c.ok && <Icon name="check" size="0.9em" />}</span> {c.text}
            <span className="sr-only">{c.ok ? ' (done)' : ' (not yet)'}</span>
          </li>
        ))}
        {mustDifferFrom && (
          <li className={password && !same ? 'ok' : ''}>
            <span className="tick" aria-hidden="true">{password && !same && <Icon name="check" size="0.9em" />}</span> Different from your old password
          </li>
        )}
      </ul>

      <p className="tip">
        <strong>Tip:</strong> Use a different password for every account. A password manager can remember them all for you.
      </p>
      <button className="btn btn-primary" disabled={!strong}>{buttonText}</button>
    </form>
  )
}
