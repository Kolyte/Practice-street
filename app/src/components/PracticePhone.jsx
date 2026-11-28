import { useEffect, useState } from 'react'
import { useApp } from '../AppState.jsx'

// True on big screens, where the phone always shows at the side (matches app.css)
function useWide() {
  const query = '(min-width: 1100px)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const update = () => setWide(m.matches)
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [])
  return wide
}

const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

// The pretend phone. Codes and scam texts arrive here instead of a real phone.
// On a small screen it slides up from the bottom; on a big screen it sits at the side.
export default function PracticePhone() {
  const { texts, phoneOpen, openPhone } = useApp()
  const unread = texts.filter((t) => t.unread).length
  const latest = texts[0]
  const wide = useWide()

  // The pop-up note about a new text hides itself after a few seconds
  const [toastFor, setToastFor] = useState(null)
  useEffect(() => {
    if (!latest?.unread) return
    setToastFor(latest.id)
    const t = setTimeout(() => setToastFor(null), 6000)
    return () => clearTimeout(t)
  }, [latest?.id, latest?.unread])

  return (
    <>
      {!phoneOpen && (
        <button type="button" className={`phone-tab ${unread ? 'buzz' : ''}`} onClick={() => openPhone(true)}>
          <span aria-hidden="true">📱</span> Practice phone
          {unread > 0 && <span className="badge">{unread} new</span>}
        </button>
      )}

      {!phoneOpen && latest?.unread && toastFor === latest.id && (
        <button type="button" className="phone-toast" onClick={() => openPhone(true)}>
          <strong>New practice text from {latest.from}</strong>
          <span>Tap to open your practice phone</span>
        </button>
      )}

      <aside className={`phone ${phoneOpen ? 'open' : ''}`} aria-label="Practice phone" aria-hidden={!phoneOpen && !wide}>
        <div className="phone-frame">
          <div className="phone-top">
            <span>Practice phone</span>
            <span className="phone-label">PRACTICE</span>
          </div>
          <div className="phone-screen" aria-live="polite">
            {texts.length === 0 && <p className="phone-empty">No messages yet. Practice texts will appear here.</p>}
            {texts.map((t) => (
              <article key={t.id} className="sms">
                <header>
                  <strong>{t.from}</strong> <span className="sms-time">{time(t.time)}</span>
                </header>
                <p>{t.text}</p>
              </article>
            ))}
          </div>
          <button type="button" className="btn btn-primary phone-close" onClick={() => openPhone(false)}>
            Close phone
          </button>
        </div>
      </aside>
    </>
  )
}
