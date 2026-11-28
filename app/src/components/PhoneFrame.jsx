import { useEffect, useState } from 'react'

const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

// A drawing of a smartphone: body, side buttons, camera island, status bar
// and home bar. Whatever you put inside shows on its screen.
export default function PhoneFrame({ children, dark = false, className = '' }) {
  const [time, setTime] = useState(clock)
  useEffect(() => {
    const t = setInterval(() => setTime(clock()), 15000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className={`device ${className}`}>
      <span className="device-btn device-btn-power" aria-hidden="true" />
      <span className="device-btn device-btn-vol1" aria-hidden="true" />
      <span className="device-btn device-btn-vol2" aria-hidden="true" />
      <div className={`device-screen ${dark ? 'device-dark' : ''}`}>
        <div className="status-bar" aria-hidden="true">
          <span className="status-time">{time}</span>
          <span className="island" />
          <span className="status-icons">
            <svg viewBox="0 0 18 12" width="17"><rect x="0" y="8" width="3" height="4" rx=".5" /><rect x="5" y="5.5" width="3" height="6.5" rx=".5" /><rect x="10" y="3" width="3" height="9" rx=".5" /><rect x="15" y="0" width="3" height="12" rx=".5" /></svg>
            <svg viewBox="0 0 16 12" width="15"><path d="M8 11.5l2.4-2.8a3.6 3.6 0 0 0-4.8 0zM3.2 6.2a7.2 7.2 0 0 1 9.6 0l1.5-1.7a9.6 9.6 0 0 0-12.6 0z" /></svg>
            <span className="battery"><span /></span>
          </span>
        </div>
        <div className="device-content">{children}</div>
        <div className="home-bar" aria-hidden="true" />
      </div>
    </div>
  )
}
