import { useEffect, useRef } from 'react'
import { narration } from '../content/narration.js'
import { Coach } from './Penny.jsx'
import ReadAloud from './ReadAloud.jsx'

// One step = one screen with one job. Penny says the instructions (from
// narration.js), and the step's own buttons or boxes go underneath.
export default function Step({ id, title, mood, children, progress }) {
  const heading = useRef(null)

  // New step: jump back to the top and move keyboard/screen-reader focus to the title
  useEffect(() => {
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [id])

  return (
    <section className="step" aria-labelledby={`h-${id}`}>
      {progress && (
        <div className="step-count">
          <span>Step {progress[0]} of {progress[1]}</span>
          <span className="progress-track" aria-hidden="true">
            <span style={{ width: `${(progress[0] / progress[1]) * 100}%` }} />
          </span>
        </div>
      )}
      <h2 id={`h-${id}`} tabIndex={-1} ref={heading}>{title}</h2>
      <Coach mood={mood}>
        <p>{narration[id]}</p>
        <ReadAloud id={id} />
      </Coach>
      <div className="step-body">{children}</div>
    </section>
  )
}
