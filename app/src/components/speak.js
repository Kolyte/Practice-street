// Reads a line out loud.
// 1. First it tries the pre-made ElevenLabs recording: public/audio/en/<id>.mp3
// 2. If that file isn't there yet, it falls back to the phone's built-in voice.
// Nothing the learner types is ever sent anywhere.

import { narration } from '../content/narration.js'

let current = null

export function stopSpeaking() {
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
  const timer = setTimeout(finish, 2000 + text.length * 90)
  const say = new SpeechSynthesisUtterance(text)
  say.lang = 'en-GB'
  say.rate = 0.9
  const british = window.speechSynthesis.getVoices().find((v) => v.lang === 'en-GB')
  if (british) say.voice = british
  say.onend = finish
  say.onerror = finish
  window.speechSynthesis.speak(say)
}

export function speak(id, onEnd) {
  stopSpeaking()
  const text = narration[id] ?? id
  const audio = new Audio(`${import.meta.env.BASE_URL}audio/en/${id}.mp3`)
  current = audio
  let fellBack = false
  const fallBack = () => {
    if (fellBack || current !== audio) return
    fellBack = true
    current = null
    speakWithDevice(text, onEnd)
  }
  audio.onended = () => onEnd?.()
  audio.onerror = fallBack
  audio.play().catch(fallBack)
}
