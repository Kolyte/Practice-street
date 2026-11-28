import { useEffect, useRef, useState } from 'react'
import Step from '../../components/Step.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { Coach } from '../../components/Penny.jsx'
import { makeSixDigits, spaced } from '../../components/CodeEntry.jsx'
import { speak, stopSpeaking } from '../../components/speak.js'
import { narration } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'
import PhoneFrame from '../../components/PhoneFrame.jsx'
import Icon from '../../components/Icon.jsx'
import { useLessonState, useStep } from '../../router.jsx'
import TalkToPenny from '../../components/TalkToPenny.jsx'
import { CALL_CHOICES } from '../../components/listen.js'

// "Spot the scam call": Lily, a pretend caller, asks for your code. What do you do?
// The game has three screens, each with its own address so Back works:
//   step 1 intro  ->  step 2 the call (ringing -> talking -> choose)  ->  step 3 result
const INTRO = 0
const CALL = 1
const RESULT = 2

export default function ScamCall({ go }) {
  const { markDone } = useApp()
  const [stage, setStage] = useStep()
  const [codeText, setCodeText] = useState(null) // the text that pops up during the call
  const [declined, setDeclined] = useState(false)
  const [callPhase, setCallPhase] = useState('ringing') // ringing | talking | choose
  const [line, setLine] = useState(0) // which caller line is showing
  const [result, setResult] = useLessonState('result', null) // 'callHangUp' | 'callOfficial' | 'callShare'
  const sent = useRef(false)
  const phase = stage === INTRO ? 'intro' : stage === RESULT && result ? 'result' : callPhase
  const setPhase = setCallPhase

  // While talking, play the caller's two lines one after the other.
  // "run" lets us ignore lines that finish after the learner skipped ahead.
  const run = useRef(0)
  useEffect(() => {
    if (phase !== 'talking') return
    const me = ++run.current
    const still = () => run.current === me
    setLine(1)
    speak('callLine1', () => {
      if (!still()) return
      setLine(2)
      if (!sent.current) {
        sent.current = true
        setCodeText(`Penny Bank PRACTICE: Your code is ${spaced(makeSixDigits())}. Never share this code with anyone, not even Penny Bank staff.`)
      }
      // a natural breath between Lily's two lines
      setTimeout(() => still() && speak('callLine2', () => still() && setPhase('choose')), 500)
    })
    return () => { run.current++; stopSpeaking() }
  }, [phase])

  const choose = (id) => {
    setResult(id)
    setStage(RESULT)
    if (id !== 'callShare') markDone('scamCall')
  }

  // Each time the call screen opens (including with Back), the phone rings afresh
  useEffect(() => {
    if (stage !== CALL) return
    sent.current = false
    setLine(0)
    setCodeText(null)
    setDeclined(false)
    setCallPhase('ringing')
  }, [stage])

  const restart = () => setStage(INTRO)

  if (phase === 'intro') {
    return (
      <Step id="callIntro" title="Spot the scam call">
        <button className="btn btn-primary" onClick={() => setStage(CALL)}>I'm ready</button>
      </Step>
    )
  }

  if (phase === 'result') {
    const good = result !== 'callShare'
    return (
      <Step id={result} title={good ? 'You beat the scammer!' : 'Oops, the scammer won this time'} mood={good ? 'cheer' : 'thinking'}>
        {good && <Celebrate />}
        <p className="rule-card">
          Your bank will <strong>never</strong> ask for your code.
        </p>
        {good ? (
          <>
            <button className="btn btn-primary" onClick={() => go('market')}>
              Next: Corner Market <Icon name="arrow" />
            </button>
            <button className="btn btn-secondary" onClick={() => go('progress')}>Get my progress code</button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={restart}>Try again</button>
        )}
      </Step>
    )
  }

  // ringing, talking and choose all show the pretend call on a phone
  const skip = () => {
    run.current++
    stopSpeaking()
    setLine(2)
    setCodeText((t) => t ?? `Penny Bank PRACTICE: Your code is ${spaced(makeSixDigits())}. Never share this code with anyone, not even Penny Bank staff.`)
    setPhase('choose')
  }

  return (
    <section className="step" aria-labelledby="call-h">
      <h2 id="call-h">{phase === 'ringing' ? 'Your practice phone is ringing' : 'On a call'}</h2>
      <div className="call-layout">
        <PhoneFrame dark className={`call-phone ${phase === 'ringing' ? 'ringing' : ''}`}>
          <div className={`call-app ${phase === 'ringing' ? '' : 'on-call'}`}>
            {codeText && (
              <div className="call-notification" role="status">
                <span className="notif-app">MESSAGES · now</span>
                <strong>Penny Bank</strong>
                <span>{codeText}</span>
              </div>
            )}
            <p className="call-label">{phase === 'ringing' ? 'Incoming call' : 'On call · 0:' + String(12 + line * 9).padStart(2, '0')}</p>
            <p className="call-name">Penny Bank Security</p>
            <p className="call-number">No caller ID · PRACTICE</p>
            <div className="call-avatar" aria-hidden="true"><Icon name="users" size="2.2em" /></div>

            {phase === 'ringing' ? (
              <div className="call-actions">
                <button className="round-btn decline" onClick={() => setDeclined(true)}>
                  <span><Icon name="hangup" size="1.6em" /></span> Decline
                </button>
                <button className="round-btn answer" onClick={() => setPhase('talking')}>
                  <span><Icon name="handset" size="1.5em" /></span> Answer
                </button>
              </div>
            ) : (
              <div className="caller-lines" aria-live="polite">
                {line >= 1 && <p className="caller-says">{narration.callLine1}</p>}
                {line >= 2 && <p className="caller-says">{narration.callLine2}</p>}
              </div>
            )}
          </div>
        </PhoneFrame>

        <div className="call-side">
          {phase === 'ringing' && declined && (
            <Coach mood="cheer"><p>Good instinct. It's fine to ignore calls you don't expect. Let's answer this one, just to practise.</p></Coach>
          )}
          {phase === 'talking' && (
            <button className="btn btn-secondary" onClick={skip}>Skip to the choice</button>
          )}
          {phase === 'choose' && (
            <>
              <Coach mood="thinking"><p>Lily wants the code that just arrived. What will you do?</p></Coach>
              <div className="choice-col">
                <button className="btn btn-scam" onClick={() => choose('callHangUp')}>
                  <Icon name="hangup" /> Hang up
                </button>
                <button className="btn btn-real" onClick={() => choose('callOfficial')}>
                  <Icon name="card" /> Hang up, then call the number on my bank card
                </button>
                <button className="btn btn-secondary" onClick={() => choose('callShare')}>
                  <Icon name="speech" /> Read the code out to Lily
                </button>
                <TalkToPenny
                  intents={CALL_CHOICES}
                  answers={['callHangUp', 'callOfficial', 'callShare']}
                  askId="talkAskCall"
                  hintId="scamCallHint"
                  retryId="talkNotCaughtCall"
                  scenario="scamCall"
                  onAnswer={(meant) => choose(meant)}
                  example={'Try saying "I\'d hang up" or "I\'m not sure".'}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
