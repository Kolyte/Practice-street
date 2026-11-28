// Reads a line out loud.
// 1. First it tries the pre-made ElevenLabs recording: public/audio/en/<id>.mp3
// 2. If that file isn't there yet, it falls back to the phone's built-in voice.
// Nothing the learner types is ever sent anywhere.

import { narration, spoken } from '../content/narration.js'

let current = null
let currentId = null // which line is being read out right now
let turn = 0 // goes up every time speech starts or stops, so a waiting follow-up line knows it's been overtaken

// Which narration line is being read out right now (or null)
export const nowSpeaking = () => currentId

// How fast the voice talks: 1 is normal speed. Set from "Make it easier".
let speed = 0.85
export function setVoiceSpeed(value) {
  speed = value
}

export function stopSpeaking() {
  turn++
  currentId = null
  if (current) {
    current.pause()
    current = null
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

function speakWithDevice(text, onEnd) {
  if (!('speechSynthesis' in window)) return onEnd?.()
  // Some phones never say "finished", so we also finish after a sensible wait
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    clearTimeout(timer)
    onEnd?.()
  }
  const timer = setTimeout(finish, 2000 + (text.length * 90) / speed)
  const say = new SpeechSynthesisUtterance(text)
  say.lang = 'en-GB'
  say.rate = 0.9 * speed
  const british = window.speechSynthesis.getVoices().find((v) => v.lang === 'en-GB')
  if (british) say.voice = british
  say.onend = finish
  say.onerror = finish
  window.speechSynthesis.speak(say)
}

// onEnd({ recorded }) is told whether the real recording was used.
// options.recordingOnly: if this line has no recording, stay quiet rather than
// switching to the device's voice (used for a line that follows a recorded one).
export function speak(id, onEnd, { recordingOnly = false } = {}) {
  stopSpeaking()
  currentId = id
  let recorded = true
  const done = () => {
    if (currentId === id) currentId = null
    onEnd?.({ recorded })
  }
  const text = spoken(narration[id] ?? id)
  const audio = new Audio(`${import.meta.env.BASE_URL}audio/en/${id}.mp3`)
  current = audio
  audio.playbackRate = speed // slows down the recording without making it sound deeper
  let fellBack = false
  const fallBack = () => {
    if (fellBack || current !== audio) return
    fellBack = true
    current = null
    recorded = false
    if (recordingOnly) return done() // don't switch voices halfway through
    speakWithDevice(text, done)
  }
  audio.onended = done
  audio.onerror = fallBack // no recording for this line yet: use the device's voice
  audio.play().catch((err) => {
    // Browsers don't let a page play sound until you've tapped or clicked on it.
    // Don't switch to the robotic voice for that: play the real recording as
    // soon as they first tap or press a key (unless they've moved on by then).
    if (err?.name === 'NotAllowedError') return playAfterFirstTap(audio, fallBack)
    fallBack()
  })
}

function playAfterFirstTap(audio, fallBack) {
  const events = ['pointerdown', 'keydown', 'touchstart']
  const go = () => {
    events.forEach((e) => window.removeEventListener(e, go, true))
    if (current === audio) audio.play().catch(fallBack)
  }
  events.forEach((e) => window.addEventListener(e, go, { capture: true, once: true }))
}

// Say one line, pause like a person would, then say the next. The second line
// only uses the device's voice if the first one did too, so the voice never
// changes halfway through. Nothing is said if something else has started.
export function speakInTurn(first, second, onEnd, pause = 650) {
  speak(first, ({ recorded }) => {
    const mine = turn
    setTimeout(() => {
      if (turn !== mine || currentId !== null) return
      speak(second, onEnd, { recordingOnly: recorded })
    }, pause)
  })
}
