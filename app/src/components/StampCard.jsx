import Icon from './Icon.jsx'
import { LESSONS } from '../progress/lessons.js'
import { useApp } from '../AppState.jsx'

// Like a coffee-shop loyalty card: one stamp for every lesson finished.
export default function StampCard({ onClick }) {
  const { done } = useApp()
  const count = LESSONS.filter((l) => done.includes(l.id)).length
  return (
    <button type="button" className="stamp-card" onClick={onClick}>
      <span className="stamp-label">Your progress</span>
      <span className="stamp-count"><strong>{count} of {LESSONS.length}</strong> lessons done</span>
      <span className="stamp-bar" aria-hidden="true"><span style={{ width: `${(count / LESSONS.length) * 100}%` }} /></span>
      <span className="stamps">
        {LESSONS.map((l) => (
          <span key={l.id} className={`stamp ${done.includes(l.id) ? 'got' : ''}`} title={l.title}>
            {done.includes(l.id) && <Icon name={l.icon} size="1em" />}
          </span>
        ))}
      </span>
      <span className="stamp-foot">See my progress code and certificate <Icon name="chevron" size="1em" /></span>
    </button>
  )
}
