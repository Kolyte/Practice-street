// A little burst of paper confetti for a job well done. Hidden from screen
// readers, and switched off for people who prefer less motion (see app.css).
const COLOURS = ['#e7b53f', '#c8553d', '#1e4d3a', '#7aa6c2', '#e9dfcc']

export default function Celebrate() {
  return (
    <div className="celebrate" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          style={{
            '--x': `${(i * 37) % 100}%`,
            '--d': `${(i % 7) * 0.08}s`,
            '--r': `${(i * 47) % 360}deg`,
            background: COLOURS[i % COLOURS.length],
          }}
        />
      ))}
    </div>
  )
}
