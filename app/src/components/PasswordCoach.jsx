import { useState } from 'react'
import Icon from './Icon.jsx'
import { checkPassword } from './passwordCheck.js'

export { checkPassword }

// What each easy-to-guess part is, in plain words
const KINDS = {
  name: 'a name',
  username: 'your username',
  common: 'a well-known password',
  pattern: 'a keyboard pattern or sequence',
  repeat: 'a repeat',
  date: 'a year or date',
}

// Checks a password as the learner types, and explains in plain words what
// would make it stronger, and how long a computer would take to guess it.
export default function PasswordCoach({ username, onStrong, mustDifferFrom, buttonText = 'Save password' }) {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const result = checkPassword(password, username)
  const same = Boolean(mustDifferFrom) && password === mustDifferFrom
  const strong = result.strong && !same
  // "Getting there" only once a computer would need days, not minutes or hours
  const level = password.length === 0 ? 0 : strong ? 3 : result.log10 >= 10.5 ? 2 : 1
  const label = ['', 'Too easy to guess', 'Getting there', 'Strong!'][level]
  // The weak spots we found. The actual letters are only shown if the password is showing.
  const weakSpots = result.parts.filter((p) => KINDS[p.kind] && !(p.kind === 'common' && result.parts.length > 2 && p.text.length < password.length / 2))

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
      {label && (
        <div className="pw-verdict" aria-live="polite">
          <p className={`meter-label meter-label-${level}`}>{label}</p>
          <p className="pw-time">
            A computer could guess it {result.time === 'instantly' ? <strong>almost instantly</strong> : <>in <strong>{result.time}</strong></>}
          </p>
        </div>
      )}

      {weakSpots.length > 0 && (
        <div className="pw-found">
          <p><strong>Easy to guess:</strong></p>
          <ul>
            {weakSpots.map((p, i) => (
              <li key={i}>{show ? <><span className="pw-bit">{p.text.trim()}</span> is </> : 'It has '}{KINDS[p.kind]}</li>
            ))}
          </ul>
        </div>
      )}

      <ul className="checks">
        {result.checks.map((c) => (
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
        <strong>Tip:</strong> Don't use names (yours, your family's or your pet's), birthdays or places. Use a different
        password for every account. A password manager can remember them all for you.
      </p>
      <button className="btn btn-primary" disabled={!strong}>{buttonText}</button>
    </form>
  )
}
