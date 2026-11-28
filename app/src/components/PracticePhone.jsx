import { useEffect, useRef, useState } from 'react'
import PhoneFrame from './PhoneFrame.jsx'
import Icon from './Icon.jsx'
import { useApp } from '../AppState.jsx'

const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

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

// The pretend phone. Codes and scam texts arrive here instead of a real phone.
// Small screens: it pops up over the page. Big screens: it stands at the side.
export default function PracticePhone() {
  const { texts, phoneOpen, openPhone } = useApp()
  const unread = texts.filter((t) => t.unread).length
  const latest = texts[texts.length - 1]
  const wide = useWide()
  const thread = useRef(null)

  // The notification about a new text hides itself after a few seconds
  const [toastFor, setToastFor] = useState(null)
  useEffect(() => {
    if (!latest?.unread) return
    setToastFor(latest.id)
    const t = setTimeout(() => setToastFor(null), 6000)
    return () => clearTimeout(t)
  }, [latest?.id, latest?.unread])

  // Scroll to the newest message, like a real messages app
  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight })
  }, [texts.length, phoneOpen])

  const showing = phoneOpen || wide

  return (
    <>
      {!wide && !phoneOpen && (
        <button type="button" className={`phone-tab ${unread ? 'buzz' : ''}`} onClick={() => openPhone(true)}>
          <Icon name="phone" /> Practice phone
          {unread > 0 && <span className="badge">{unread}</span>}
        </button>
      )}

      {!wide && !phoneOpen && latest?.unread && toastFor === latest.id && (
        <button type="button" className="notification" onClick={() => openPhone(true)}>
          <span className="notif-app"><span className="notif-icon" aria-hidden="true"><Icon name="speech" size="14" /></span> MESSAGES <span>now</span></span>
          <strong>{latest.from}</strong>
          <span className="notif-text">{latest.text}</span>
          <span className="notif-hint">Tap to open your practice phone</span>
        </button>
      )}

      {!wide && phoneOpen && <div className="phone-backdrop" onClick={() => openPhone(false)} aria-hidden="true" />}

      <aside className={`phone-holder ${showing ? 'open' : ''}`} aria-label="Practice phone" aria-hidden={!showing}>
        <PhoneFrame>
          <div className="msg-app">
            <header className="msg-header">
              <span className="msg-back" aria-hidden="true"><Icon name="back" size="18" /></span>
              <span className="msg-title">Messages</span>
              <span className="msg-practice">PRACTICE</span>
            </header>
            <div className="msg-thread" ref={thread} aria-live="polite">
              {texts.length === 0 && <p className="msg-empty">No messages yet.<br />Practice texts will appear here.</p>}
              {texts.map((t) => (
                <article key={t.id} className="msg">
                  <p className="msg-from">{t.from} <span>{time(t.time)}</span></p>
                  <p className="msg-bubble">{t.text}</p>
                </article>
              ))}
            </div>
          </div>
        </PhoneFrame>
        {!wide && (
          <button type="button" className="btn btn-primary phone-close" onClick={() => openPhone(false)}>
            Put the phone down
          </button>
        )}
      </aside>
    </>
  )
}
