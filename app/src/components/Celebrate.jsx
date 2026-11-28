import { useState } from 'react'
import Scene3D from '../three-d/Scene3D.jsx'
import { coinRainScene } from '../three-d/scenes.js'
import { useApp } from '../AppState.jsx'

// A shower of 3D coins for a job well done. Hidden from screen readers, and
// switched off for people who prefer less motion. Phones that can't do 3D
// get paper confetti instead.
const COLOURS = ['#ffcc33', '#ff6b3d', '#0a5cff', '#3ccf8e', '#e9e9ef']
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function Confetti() {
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

export default function Celebrate() {
  const { settings } = useApp()
  const [finished, setFinished] = useState(false)
  if (settings.calm || reduceMotion() || finished) return null
  if (settings.theme === 'contrast') return <Confetti />
  return <Scene3D scene={coinRainScene} className="scene-rain" fallback={<Confetti />} onFinish={() => setFinished(true)} />
}
