import { useEffect, useRef, useState } from 'react'
import { canListen, listenOnce, stopListening, understand } from './listen.js'
import { speak, speakFrom, stopSpeaking } from './speak.js'
import { askPenny, pennyStatus } from './penny-ai.js'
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
//   scenario  which question this is (see content/scenarios.js), so the AI
//             knows what's on screen. Leave it out to use word matching only.
//
// With the AI on, Penny can also answer questions ("what's a link?") and asks
// again when she isn't sure what the learner meant. Without it (no internet, or
// no AI key on the server) she uses the simple word matching in listen.js.
//
// The first time, it explains that the phone sends the voice to Google or Apple
// to understand it, and only goes on if the learner says yes. That choice can be
// changed any time in "Make it easier".
// Penny answers at most this many questions in a row before suggesting a tap,
// so nobody gets stuck going round in circles
const MAX_REPLIES = 4

export default function TalkToPenny({ intents, answers, askId, hintId, retryId = 'talkNotCaught', onAnswer, example, scenario }) {
  const { settings, setSettings } = useApp()
  // idle | consent | asking | listening | thinking | reply | hint | missed | tired | error
  const [state, setState] = useState('idle')
  const [heard, setHeard] = useState('')
  const [reply, setReply] = useState('')
  const [problem, setProblem] = useState(null)
  const [ai, setAi] = useState(false)
  const history = useRef([]) // what was said so far on this question, for the AI
  const replies = useRef(0) // Penny's replies since the learner last tapped the button
  const live = useRef(true)
  // Goes up each time the learner starts or stops, so anything still running
  // from before (listening, the AI, Penny talking) is ignored
  const turn = useRef(0)

  useEffect(() => {
    live.current = true
    if (scenario) pennyStatus().then((s) => live.current && setAi(s.ai))
    return () => { live.current = false; stopListening(); stopSpeaking() }
  }, [scenario])

  if (!canListen() || settings.voice === false) return null

  const listen = async () => {
    const me = turn.current
    const still = () => live.current && turn.current === me
    // After Penny replies: listen again, or after a few goes, suggest tapping
    const again = () => {
      if (!still()) return
      if (++replies.current < MAX_REPLIES) listen()
      else setState('tired')
    }
    setHeard('')
    setProblem(null)
    setState('listening')
    try {
      const guesses = await listenOnce({ onHeard: (text) => still() && setHeard(text) })
      if (!still()) return
      setHeard(guesses[0] ?? '')

      // First, ask the AI what they meant
      if (scenario && ai) {
        setState('thinking')
        const out = await askPenny({ scenario, heard: guesses, history: history.current })
        if (!still()) return
        if (out?.kind === 'answer' && answers.includes(out.choice)) {
          setState('idle')
          return onAnswer(out.choice)
        }
        if (out?.reply) {
          history.current = [...history.current, { said: guesses[0], reply: out.reply }]
          history.current = history.current.slice(-6)
          setReply(out.reply)
          setState('reply')
          // Penny says her reply, then listens again (unless it's time for a tap)
          speakFrom(out.sayUrl, out.reply, again)
          return
        }
        // No useful answer from the AI, so carry on with word matching below
      }

      // Word matching. If it's not an answer, Penny gives a clue or asks
      // again, then listens again (a few times at most)
      const meant = understand(guesses, intents)
      if (answers.includes(meant)) {
        setState('idle')
        return onAnswer(meant)
      }
      const clue = meant === 'unsure' || meant === 'why'
      setReply(narration[clue ? hintId : retryId])
      setState(clue ? 'hint' : 'missed')
      speak(clue ? hintId : retryId, again)
    } catch (err) {
      if (!still() || err.message === 'aborted') return
      setProblem(err.message)
      setState('error')
    }
  }

  // Penny asks the question, then listens once she's finished speaking
  const begin = () => {
    stopSpeaking()
    const me = ++turn.current
    replies.current = 0
    setReply('')
    setState('asking')
    speak(askId, () => live.current && turn.current === me && listen())
  }
  const start = () => (settings.voice === true ? begin() : setState('consent'))

  const stop = () => {
    turn.current++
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
        {ai && (
          <p>
            Then Practice Street sends <strong>just the words</strong> to an AI helper (Claude, made by Anthropic) so
            Penny can understand you and answer your questions. Never say real passwords, codes or card numbers.
          </p>
        )}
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

  const busy = ['asking', 'listening', 'thinking', 'reply', 'hint', 'missed'].includes(state)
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
        {{
          asking: 'Penny is asking…',
          listening: "I'm listening… tap to stop",
          thinking: 'Penny is thinking…',
          reply: 'Penny is talking… tap to stop',
          hint: 'Penny is talking… tap to stop',
          missed: 'Penny is talking… tap to stop',
        }[state] ?? 'Answer by talking to Penny'}
      </button>
      <div className="talk-out" aria-live="polite">
        {state === 'idle' && example && <p className="small talk-example">{example}</p>}
        {heard && state !== 'idle' && <p className="talk-heard"><span>You said</span> “{heard}”</p>}
        {reply && !['idle', 'asking', 'error'].includes(state) && <p className="talk-reply">{reply}</p>}
        {state === 'tired' && <p className="small talk-example">You can tap your answer above, or talk to Penny again.</p>}
        {state === 'error' && <p className="talk-reply">{messages[problem] ?? messages.other}</p>}
      </div>
    </div>
  )
}
