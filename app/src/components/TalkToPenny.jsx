import { useEffect, useRef, useState } from 'react'
import { canListen, listenOnce, stopListening, understand } from './listen.js'
import { speak, stopSpeaking } from './speak.js'
import { narration } from '../content/narration.js'
import { useApp } from '../AppState.jsx'
import Icon from './Icon.jsx'

// "Talk to Penny": Penny asks the question out loud, and the learner answers
// by talking instead of tapping.
//
//   intents   which answers to listen for (see listen.js)
//   answers   the intents that count as an answer, e.g. ['real', 'scam']
//   askId     what Penny asks (a line in narration.js)
//   hintId    a clue, for "I'm not sure" or "why?"
//   onAnswer  called with the answer, just like tapping the button
//
// The first time, it explains that the phone sends the voice to Google or Apple
// to understand it, and only goes on if the learner says yes. That choice can be
// changed any time in "Make it easier".
export default function TalkToPenny({ intents, answers, askId, hintId, retryId = 'talkNotCaught', onAnswer, example }) {
  const { settings, setSettings } = useApp()
  const [state, setState] = useState('idle') // idle | consent | asking | listening | hint | missed | error
  const [heard, setHeard] = useState('')
  const [problem, setProblem] = useState(null)
  const live = useRef(true)

  useEffect(() => {
    live.current = true
    return () => { live.current = false; stopListening(); stopSpeaking() }
  }, [])

  if (!canListen() || settings.voice === false) return null

  const listen = async () => {
    setHeard('')
    setProblem(null)
    setState('listening')
    try {
      const guesses = await listenOnce({ onHeard: (text) => live.current && setHeard(text) })
      if (!live.current) return
      setHeard(guesses[0] ?? '')
      const meant = understand(guesses, intents)
      if (answers.includes(meant)) {
        setState('idle')
        onAnswer(meant)
      } else if (meant === 'unsure' || meant === 'why') {
        setState('hint')
        speak(hintId)
      } else {
        setState('missed')
        speak(retryId)
      }
    } catch (err) {
      if (!live.current || err.message === 'aborted') return
      setProblem(err.message)
      setState('error')
    }
  }

  // Penny asks the question, then listens once she's finished speaking
  const begin = () => {
    stopSpeaking()
    setState('asking')
    speak(askId, () => live.current && listen())
  }
  const start = () => (settings.voice === true ? begin() : setState('consent'))

  const stop = () => {
    stopListening()
    stopSpeaking()
    setState('idle')
  }

  if (state === 'consent') {
    return (
      <div className="talk talk-consent" role="dialog" aria-labelledby="talk-consent-h">
        <h3 id="talk-consent-h"><Icon name="mic" /> Talk to Penny?</h3>
        <p>
          To understand you, your phone sends what you say to <strong>Google or Apple</strong> (whoever made
          your phone or web browser) to turn it into words. Practice Street doesn't keep it.
        </p>
        <p className="small">You'll also be asked to let Practice Street use the microphone. You can turn this off any time in "Make it easier".</p>
        <button type="button" className="btn btn-primary" onClick={() => { setSettings((s) => ({ ...s, voice: true })); begin() }}>
          Yes, use my voice
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => { setSettings((s) => ({ ...s, voice: false })); setState('idle') }}>
          No thanks, I'll tap
        </button>
      </div>
    )
  }

  const busy = state === 'asking' || state === 'listening'
  const messages = {
    denied: "Your phone didn't let Practice Street use the microphone. You can tap your answer instead.",
    silence: "I didn't hear anything. Tap the button and try again.",
    offline: 'Talking to Penny needs the internet. You can tap your answer instead.',
    other: "Something went wrong with listening. You can tap your answer instead.",
  }

  return (
    <div className={`talk talk-${state}`}>
      <button
        type="button"
        className={`btn talk-btn ${busy ? 'is-on' : ''}`}
        onClick={busy ? stop : start}
        aria-pressed={busy}
      >
        <span className="talk-mic" aria-hidden="true"><Icon name={busy ? 'stop' : 'mic'} /></span>
        {state === 'asking' ? 'Penny is asking…' : state === 'listening' ? "I'm listening… tap to stop" : 'Answer by talking to Penny'}
      </button>
      <div className="talk-out" aria-live="polite">
        {state === 'idle' && example && <p className="small talk-example">{example}</p>}
        {heard && state !== 'idle' && <p className="talk-heard"><span>You said</span> “{heard}”</p>}
        {state === 'hint' && <p className="talk-reply">{narration[hintId]}</p>}
        {state === 'missed' && <p className="talk-reply">{narration[retryId]}</p>}
        {state === 'error' && <p className="talk-reply">{messages[problem] ?? messages.other}</p>}
      </div>
    </div>
  )
}
