// The app's shared memory: which lessons are done, the learner's settings,
// the texts on the practice phone, and the workshop they joined (if any).
// Any screen can use it with useApp().
//
// Progress and settings are saved in localStorage, a small storage box inside
// this phone's browser. The only thing that ever leaves the phone is the list of
// finished lessons, and only if the learner joins a tutor's workshop.

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { sendProgress } from './tutor/api.js'
import { setVoiceSpeed } from './components/speak.js'

export const VOICE_SPEEDS = { slow: 0.75, relaxed: 0.85, normal: 1 }

const AppContext = createContext(null)
const SAVE_KEY = 'practice-street'

export const DEFAULT_SETTINGS = {
  textSize: 'm', // s | m | l | xl
  theme: 'paper', // paper | dark | contrast
  font: 'clear', // clear | classic | dyslexic
  spacing: 'normal', // normal | roomy
  autoRead: true,
  voiceSpeed: 'relaxed', // slow | relaxed | normal
  calm: false, // fewer animations
  voice: null, // talk to Penny: null = not asked yet, true = agreed, false = said no
}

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
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...saved.settings })
  const [workshop, setWorkshop] = useState(saved.workshop ?? null) // { code, learnerId }
  const [texts, setTexts] = useState([])
  const [phoneOpen, setPhoneOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ done, settings, workshop }))
    } catch {
      // Private browsing can block storage. The app still works, it just won't remember.
    }
  }, [done, settings, workshop])

  // Apply the "Make it easier" choices to the whole page
  useEffect(() => {
    const root = document.documentElement.dataset
    root.textSize = settings.textSize
    root.theme = settings.theme
    root.font = settings.font
    root.spacing = settings.spacing
    root.calm = settings.calm
    setVoiceSpeed(VOICE_SPEEDS[settings.voiceSpeed] ?? 0.85)
  }, [settings])

  // In a workshop: tell the tutor server which lessons are finished.
  // Sends the whole list each time, so it's fine if a message gets lost.
  useEffect(() => {
    if (!workshop) return
    const sync = () => sendProgress(workshop, done).catch(() => {})
    sync()
    window.addEventListener('online', sync) // try again when Wi-Fi comes back
    return () => window.removeEventListener('online', sync)
  }, [workshop, done])

  const markDone = useCallback((id) => {
    setDone((list) => (list.includes(id) ? list : [...list, id]))
  }, [])

  // Put a new message on the practice phone. kind: 'code' | 'scam' | 'real'
  const sendText = useCallback((text) => {
    setTexts((list) => [...list, { ...text, id: Date.now() + Math.random(), time: new Date(), unread: true }])
  }, [])

  const openPhone = useCallback((open = true) => {
    setPhoneOpen(open)
    if (open) setTexts((list) => list.map((t) => ({ ...t, unread: false })))
  }, [])

  const value = {
    done, setDone, markDone, settings, setSettings, texts, sendText,
    phoneOpen, openPhone, workshop, setWorkshop,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
