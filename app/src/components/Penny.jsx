// The coach's badge: a plain circle with a speaker, so it's clear the words
// can be read out loud. mood: 'happy' | 'thinking' | 'cheer' changes the colour.
export function PennyFace({ mood = 'happy', size = 48 }) {
  const fill = { happy: '#e7b53f', thinking: '#e7b53f', cheer: '#8fd0ad' }[mood]
  return (
    <svg className={`penny penny-${mood}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill={fill} stroke="#1d211f" strokeWidth="2.5" />
      <path d="M14 20h5l7-6v20l-7-6h-5z" fill="#1d211f" />
      <path d="M30.5 19a6.5 6.5 0 0 1 0 10" fill="none" stroke="#1d211f" strokeWidth="2.5" strokeLinecap="round" />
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
