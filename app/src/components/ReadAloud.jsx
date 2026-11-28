import { useEffect, useState } from 'react'
import { speak, stopSpeaking } from './speak.js'
import { useApp } from '../AppState.jsx'

// "Read to me" button. If auto-read is on, it also reads when the step appears.
export default function ReadAloud({ id, auto = true }) {
  const { settings } = useApp()
  const [playing, setPlaying] = useState(false)

  const play = () => {
    setPlaying(true)
    speak(id, () => setPlaying(false))
  }

  useEffect(() => {
    if (auto && settings.autoRead) play()
    return () => stopSpeaking()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return (
    <button
      type="button"
      className="btn btn-read"
      onClick={() => (playing ? (stopSpeaking(), setPlaying(false)) : play())}
    >
      <span aria-hidden="true">{playing ? '⏹️' : '🔊'}</span> {playing ? 'Stop' : 'Read to me'}
    </button>
  )
}
