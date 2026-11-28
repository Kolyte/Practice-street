import { useMemo, useState } from 'react'
import Step from '../components/Step.jsx'
import { LESSONS } from './lessons.js'
import { makeCode } from './wordCode.js'
import { useApp } from '../AppState.jsx'
import Icon from '../components/Icon.jsx'

// Shows stars earned, the progress word code, and a printable certificate.
export default function Progress({ go }) {
  const { done } = useApp()
  const code = useMemo(() => makeCode(done), [done])
  const [name, setName] = useState('') // only used for printing, never saved
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const finished = LESSONS.filter((l) => done.includes(l.id))

  return (
    <>
      <div className="no-print">
        <Step id="progress" title="Your progress" mood="cheer">
          <div className="code-card">
            <p>Your progress code</p>
            <p className="code-words">{code}</p>
            <p className="small">Write this down to carry on later.</p>
          </div>

          <ul className="star-list">
            {LESSONS.map((l) => (
              <li key={l.id} className={done.includes(l.id) ? 'got' : ''}>
                <span className="star-mark" aria-hidden="true">{done.includes(l.id) ? <Icon name={l.icon} /> : null}</span> {l.title}
                <span className="sr-only">{done.includes(l.id) ? ' (done)' : ' (not yet)'}</span>
              </li>
            ))}
          </ul>

          <div className="form">
            <label htmlFor="cert-name">Name for your certificate (optional)</label>
            <input id="cert-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            <p className="small">This is only printed. We don't save it anywhere.</p>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <Icon name="print" /> Print my certificate
            </button>
            <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
          </div>
        </Step>
      </div>

      <div className="certificate print-only" aria-hidden="true">
        <p className="cert-top">Practice Street</p>
        <h2>Certificate of Practice</h2>
        <p>This certifies that</p>
        <p className="cert-name">{name || 'a Practice Street learner'}</p>
        <p>practised staying safe online and can now:</p>
        <ul>
          {finished.length ? finished.map((l) => <li key={l.id}>{l.title}</li>) : <li>Take the first step</li>}
        </ul>
        <p className="cert-code">Progress code: <strong>{code}</strong></p>
        <p className="cert-date">{today}</p>
        <p className="cert-foot">Practice Street is a training space. All services are fictional.</p>
      </div>
    </>
  )
}
