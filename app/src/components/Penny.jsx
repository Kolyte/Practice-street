// Penny, the coach: a simple coin badge with a "P", like an old penny.
// mood: 'happy' | 'thinking' | 'cheer' changes the ring colour a little.
export function PennyFace({ mood = 'happy', size = 48 }) {
  const ring = { happy: '#b98415', thinking: '#b98415', cheer: '#23704a' }[mood]
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15)
  return (
    <svg className={`penny penny-${mood}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#e7b53f" stroke="#1d211f" strokeWidth="2.5" />
      {ticks.map((deg) => (
        <line key={deg} x1="32" y1="4.5" x2="32" y2="8" stroke="#b98415" strokeWidth="1.5" transform={`rotate(${deg} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="21" fill="none" stroke={ring} strokeWidth="2" />
      <text x="32" y="42" textAnchor="middle" fontFamily="Fraunces, Georgia, serif" fontWeight="600" fontSize="28" fill="#1d211f">P</text>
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
