// Web addresses for each place, so the phone's back button works.
//
//   /                      Welcome
//   /street                The high street
//   /penny-bank/step-3     Penny Bank, step 3 (each step has its own address)
//
// It uses the browser's own history (pushState), so there's nothing extra to
// install. Lesson steps live in the address too: pressing Back goes back one
// step, not all the way out of the lesson.

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

// place name in the code -> the address learners see
export const PATHS = {
  welcome: '',
  street: 'street',
  bank: 'penny-bank',
  call: 'phone-box',
  market: 'corner-market',
  housing: 'ivy-lane-lettings',
  surgery: 'oakfield-surgery',
  progress: 'progress',
  practise: 'practise',
  tutor: 'tutor',
}

const TITLES = {
  welcome: 'Practice Street',
  street: 'The high street · Practice Street',
  bank: 'Penny Bank · Practice Street',
  call: 'Phone Box · Practice Street',
  market: 'Corner Market · Practice Street',
  housing: 'Ivy Lane Lettings · Practice Street',
  surgery: 'Oakfield Surgery · Practice Street',
  progress: 'Your progress · Practice Street',
  practise: 'Practise more · Practice Street',
  tutor: 'Tutor · Practice Street',
}

// The site may live in a sub-folder (Vite's "base"), e.g. /practice-street/
const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '')

export function pathFor(place, step = 0) {
  const slug = PATHS[place] ?? ''
  return `${BASE}/${slug}${slug && step > 0 ? `/step-${step + 1}` : ''}`
}

function readLocation() {
  const rest = window.location.pathname.slice(BASE.length).replace(/^\/+|\/+$/g, '')
  const [slug = '', stepPart] = rest.split('/')
  const place = Object.keys(PATHS).find((p) => PATHS[p] === slug)
  if (!place) return { place: 'welcome', step: 0, unknown: rest !== '' }
  const match = /^step-(\d+)$/.exec(stepPart ?? '')
  return { place, step: match ? Math.max(0, Number(match[1]) - 1) : 0 }
}

const RouteContext = createContext(null)

export function RouterProvider({ children, onLeave }) {
  const [route, setRoute] = useState(() => {
    const r = readLocation()
    // A lesson can't start half-way through after a refresh (the made-up
    // username and codes only live in memory), so begin it at step 1.
    if (r.step > 0 || r.unknown) {
      const fresh = { place: r.place, step: 0 }
      window.history.replaceState(fresh, '', pathFor(fresh.place))
      return fresh
    }
    return r
  })
  // The furthest step reached in each lesson during this visit
  const reached = useRef({ [route.place]: route.step })
  // What each lesson remembers (made-up username and so on), kept in memory
  // only, so going Back into a lesson finds it as you left it
  const memory = useRef({})
  const current = useRef(route)
  current.current = route
  const leave = useRef(onLeave)
  leave.current = onLeave

  useEffect(() => {
    const onPop = () => {
      const r = readLocation()
      const furthest = reached.current[r.place] ?? 0
      if (r.step > furthest) {
        // Forward into a step we never reached (e.g. after starting over): go to the furthest one
        r.step = furthest
        window.history.replaceState(r, '', pathFor(r.place, r.step))
      }
      leave.current?.()
      setRoute({ place: r.place, step: r.step })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    document.title = TITLES[route.place] ?? TITLES.welcome
  }, [route.place])

  // Go to another place on the street
  const go = useCallback((place) => {
    leave.current?.()
    reached.current[place] = 0
    memory.current[place] = {} // going in from the street starts the lesson fresh
    window.history.pushState({ place, step: 0 }, '', pathFor(place))
    setRoute({ place, step: 0 })
  }, [])

  // Move to another step inside the current lesson
  const setStep = useCallback((step) => {
    const r = current.current
    if (step === r.step) return
    reached.current[r.place] = step
    window.history.pushState({ place: r.place, step }, '', pathFor(r.place, step))
    setRoute({ ...r, step })
  }, [])

  return (
    <RouteContext.Provider value={{ ...route, go, setStep, memory: memory.current }}>
      {children}
    </RouteContext.Provider>
  )
}

export const useRoute = () => useContext(RouteContext)

// For lessons: const [step, setStep] = useStep()
// Works like useState(0), but each step gets its own address.
export function useStep() {
  const { step, setStep } = useRoute()
  return [step, setStep]
}

// For lessons: like useState, but the value is still there if the learner
// presses Back into the lesson later in the same visit.
export function useLessonState(name, initial) {
  const { place, memory } = useRoute()
  const box = (memory[place] ??= {})
  const [value, setValue] = useState(() => (name in box ? box[name] : initial))
  const set = useCallback((next) => {
    setValue((old) => {
      const value = typeof next === 'function' ? next(old) : next
      box[name] = value
      return value
    })
  }, [box, name])
  return [value, set]
}
