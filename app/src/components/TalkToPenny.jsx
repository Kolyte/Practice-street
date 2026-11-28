import { useEffect, useRef, useState } from 'react'
import { canListen, listenOnce, stopListening, understand } from './listen.js'
import { speak, stopSpeaking } from './speak.js'
import { pennyStatus, startPenny } from './penny-ai.js'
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
//   scenario  which question this is (see content/scenarios.js), so Penny's
//             ElevenLabs agent knows what's on screen
//
// Two ways Penny can listen:
// 1. Penny's ElevenLabs agent (when the server has one set up). It's a real
//    conversation: she answers questions ("what's a link?"), asks again when
//    she isn't sure, and moves the lesson on when she hears an answer.
// 2. The backup: the browser's own speech recognition and the simple word
//    matching in listen.js. Used when the agent isn't set up or can't be reached.
//
// The first time, it explains where the voice goes, and only goes on if the
// learner says yes. That choice can be changed any time in "Make it easier".

// The backup gives a clue or asks again at most this many times before
// suggesting a tap, so nobody gets stuck going round in circles
const MAX_REPLIES = 4
// A chat with Penny's agent ends after this many things said without an answer,
// or after this long, so nobody uses up the minutes by accident
const MAX_AGENT_TURNS = 6
const MAX_AGENT_SECONDS = 150

const canUseMic = () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

export default function TalkToPenny({ intents, answers, askId, hintId, retryId = 'talkNotCaught', onAnswer, example, scenario }) {
  const { settings, setSettings } = useApp()
  // idle | consent | connecting | asking | listening | thinking | reply | hint | missed | tired | error
  const [state, setState] = useState('idle')
  const [heard, setHeard] = useState('')
  const [reply, setReply] = useState('')
  const [problem, setProblem] = useState(null)
  const [agent, setAgent] = useState(false)
  const replies = useRef(0) // clues or "say again"s since the learner last tapped the button
  const live = useRef(true)
  const chat = useRef(null) // the conversation with Penny's agent, while it's on
  // Goes up each time the learner starts or stops, so anything still running
  // from before (listening, Penny talking, a chat starting) is ignored
  const turn = useRef(0)

  useEffect(() => {
    live.current = true
    if (scenario && canUseMic()) pennyStatus().then((s) => live.current && setAgent(s.agent))
    return () => {
      live.current = false
      chat.current?.endSession()
      stopListening()
      stopSpeaking()
    }
  }, [scenario])

  if ((!canListen() && !agent) || settings.voice === false) return null

  /* ---------- 1. Penny's ElevenLabs agent ---------- */

  const talkToAgent = async () => {
    const me = turn.current
    const still = () => live.current && turn.current === me
    let said = 0
    let answered = false
    let tooLong = false
    let timer = null
    setState('connecting')
    const conversation = await startPenny({
      scenario,
      onAnswer: (choice) => {
        if (!still() || !answers.includes(choice)) return
        answered = true
        setState('idle')
        onAnswer(choice)
      },
      onHeard: (text) => {
        if (!still()) return
        setHeard(text)
        if (++said >= MAX_AGENT_TURNS) { tooLong = true; chat.current?.endSession() }
      },
      onSaid: (text) => still() && setReply(text),
      onMode: (mode) => still() && setState(mode === 'speaking' ? 'reply' : 'listening'),
      onEnd: () => {
        clearTimeout(timer)
        chat.current = null
        if (still() && !answered) setState(tooLong ? 'tired' : 'idle')
      },
    })
    timer = setTimeout(() => { tooLong = true; conversation?.endSession() }, MAX_AGENT_SECONDS * 1000)
    if (!conversation) {
      clearTimeout(timer)
      // Couldn't reach Penny's agent: use the backup instead, if the browser can listen
      if (!still()) return
      if (canListen()) return askAndListen()
      setProblem('offline')
      return setState('error')
    }
    if (!still()) return conversation.endSession()
    chat.current = conversation
  }

  /* ---------- 2. The backup: browser listening + word matching ---------- */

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
      const meant = understand(guesses, intents)
      if (answers.includes(meant)) {
        setState('idle')
        return onAnswer(meant)
      }
      // Not an answer: Penny gives a clue or asks again, then listens again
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
  const askAndListen = () => {
    const me = turn.current
    setState('asking')
    speak(askId, () => live.current && turn.current === me && listen())
  }

  /* ---------- Buttons ---------- */

  const begin = () => {
    stopSpeaking()
    turn.current++
    replies.current = 0
    setHeard('')
    setReply('')
    setProblem(null)
    if (agent) talkToAgent()
    else askAndListen()
  }
  const start = () => (settings.voice === true ? begin() : setState('consent'))

  const stop = () => {
    turn.current++
    chat.current?.endSession()
    chat.current = null
    stopListening()
    stopSpeaking()
    setState('idle')
  }

  if (state === 'consent') {
    return (
      <div className="talk talk-consent" role="dialog" aria-labelledby="talk-consent-h">
        <h3 id="talk-consent-h"><Icon name="mic" /> Talk to Penny?</h3>
        {agent ? (
          <p>
            To understand you and talk back, what you say goes to <strong>ElevenLabs</strong>, the company
            that makes Penny's voice. Practice Street doesn't keep it. Never say real passwords, codes or card
            numbers out loud.
          </p>
        ) : (
          <p>
            To understand you, your phone sends what you say to <strong>Google or Apple</strong> (whoever made
            your phone or web browser) to turn it into words. Practice Street doesn't keep it.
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

  const busy = ['connecting', 'asking', 'listening', 'thinking', 'reply', 'hint', 'missed'].includes(state)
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
          connecting: 'Calling Penny…',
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
        {reply && !['idle', 'asking', 'connecting', 'error'].includes(state) && <p className="talk-reply">{reply}</p>}
        {state === 'tired' && <p className="small talk-example">You can tap your answer above, or talk to Penny again.</p>}
        {state === 'error' && <p className="talk-reply">{messages[problem] ?? messages.other}</p>}
      </div>
    </div>
  )
}
