// The coach's badge: a round icon with a speaker, so it's clear the words
// can be read out loud. mood: 'happy' | 'thinking' | 'cheer' changes the colour.
export function PennyFace({ mood = 'happy', size = 44 }) {
  return (
    <span className={`penny penny-${mood}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg width="50%" height="50%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 9a4 4 0 0 1 0 6" />
      </svg>
    </span>
  )
}

// Penny with a speech bubble. aria-live makes screen readers announce new feedback.
export function Coach({ mood = 'happy', children }) {
  return (
    <div className={`coach coach-${mood}`}>
      <PennyFace mood={mood} />
      <div className="bubble" aria-live="polite">{children}</div>
    </div>
  )
}
