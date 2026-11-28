// Penny, the friendly coin who coaches learners along the street.
// mood: 'happy' | 'thinking' | 'cheer'
export function PennyFace({ mood = 'happy', size = 56 }) {
  const mouth = {
    happy: 'M23 40 Q32 47 41 40',
    cheer: 'M21 38 Q32 52 43 38 Z',
    thinking: 'M25 43 Q32 40 39 43',
  }[mood]
  return (
    <svg className={`penny penny-${mood}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="33" r="28" fill="var(--ink)" />
      <circle cx="32" cy="31" r="28" fill="#e7b53f" stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx="32" cy="31" r="21" fill="none" stroke="#b98415" strokeWidth="1.5" />
      {mood === 'thinking' ? (
        <>
          <path d="M20 27h7M37 27h7" stroke="#2a1d06" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24" cy="27" r="3" fill="#2a1d06" />
          <circle cx="40" cy="27" r="3" fill="#2a1d06" />
        </>
      )}
      <path d={mouth} stroke="#2a1d06" strokeWidth="2.5" fill={mood === 'cheer' ? '#2a1d06' : 'none'} strokeLinecap="round" />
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
