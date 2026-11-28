// A burst of stars for a job well done. Hidden from screen readers and
// switched off for people who prefer less motion (see app.css).
const BITS = ['⭐', '✨', '🌟', '🎉']

export default function Celebrate() {
  return (
    <div className="celebrate" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <span key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 6) * 0.12}s` }}>
          {BITS[i % BITS.length]}
        </span>
      ))}
    </div>
  )
}
