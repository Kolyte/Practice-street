import Icon from './Icon.jsx'
import { LESSONS } from '../progress/lessons.js'
import { useApp } from '../AppState.jsx'
import Scene3D from '../three-d/Scene3D.jsx'
import { coinStackScene } from '../three-d/scenes.js'

// Your progress, like a bank balance: a gold coin and a stamp for every lesson finished.
export default function StampCard({ onClick }) {
  const { done } = useApp()
  const count = LESSONS.filter((l) => done.includes(l.id)).length
  return (
    <button type="button" className="stamp-card" onClick={onClick}>
      {count > 0 && <Scene3D scene={coinStackScene} options={{ done: count, total: LESSONS.length }} className="scene-stack" />}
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
