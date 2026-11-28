// Penny, the friendly coin who coaches learners along the street.
// mood: 'happy' | 'thinking' | 'cheer'
export function PennyFace({ mood = 'happy', size = 72 }) {
  const mouth = {
    happy: 'M22 42 Q32 50 42 42',
    cheer: 'M20 40 Q32 56 44 40 Z',
    thinking: 'M24 45 L40 43',
  }[mood]
  return (
    <svg className={`penny penny-${mood}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#f2b134" stroke="#c98a12" strokeWidth="3" />
      <circle cx="32" cy="32" r="23" fill="none" stroke="#e6a21f" strokeWidth="2" strokeDasharray="3 4" />
      <circle cx="23" cy="28" r="3.5" fill="#3b2a10" />
      <circle cx="41" cy="28" r="3.5" fill="#3b2a10" />
      <circle cx="17" cy="37" r="3" fill="#ef8a6b" opacity=".7" />
      <circle cx="47" cy="37" r="3" fill="#ef8a6b" opacity=".7" />
      <path d={mouth} stroke="#3b2a10" strokeWidth="3" fill={mood === 'cheer' ? '#3b2a10' : 'none'} strokeLinecap="round" />
    </svg>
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
