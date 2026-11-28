// The app's shared memory: which lessons are done, the learner's settings,
// and the texts on the practice phone. Any screen can use it with useApp().
//
// Progress and settings are saved in localStorage, a small storage box inside
// this phone's browser. Nothing leaves the phone.

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const AppContext = createContext(null)
const SAVE_KEY = 'practice-street'

function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {}
  } catch {
    return {}
  }
}

export function AppProvider({ children }) {
  const saved = load()
  const [done, setDone] = useState(saved.done ?? [])
  const [settings, setSettings] = useState({ bigText: false, highContrast: false, autoRead: true, ...saved.settings })
  const [texts, setTexts] = useState([])
  const [phoneOpen, setPhoneOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ done, settings }))
    } catch {
      // Private browsing can block storage. The app still works, it just won't remember.
    }
  }, [done, settings])

  // Apply text size and contrast to the whole page
  useEffect(() => {
    document.documentElement.dataset.bigText = settings.bigText
    document.documentElement.dataset.contrast = settings.highContrast ? 'high' : 'normal'
  }, [settings])

  const markDone = useCallback((id) => {
    setDone((list) => (list.includes(id) ? list : [...list, id]))
  }, [])

  // Put a new message on the practice phone. kind: 'code' | 'scam' | 'real'
  const sendText = useCallback((text) => {
    setTexts((list) => [{ ...text, id: Date.now() + Math.random(), time: new Date(), unread: true }, ...list])
  }, [])

  const openPhone = useCallback((open = true) => {
    setPhoneOpen(open)
    if (open) setTexts((list) => list.map((t) => ({ ...t, unread: false })))
  }, [])

  const value = { done, setDone, markDone, settings, setSettings, texts, sendText, phoneOpen, openPhone }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
