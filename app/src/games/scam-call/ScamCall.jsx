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
import LessonRetry from '../../components/LessonRetry.jsx'
import { useLessonState, useStep } from '../../router.jsx'
import TalkToPenny from '../../components/TalkToPenny.jsx'
import { CALL_CHOICES } from '../../components/listen.js'

// "Spot the scam call": three pretend calls, each trickier than the last.
// The lesson only counts as finished when all three end safely.
//
// Every call has the same three kinds of answer, so learners (and Percy)
// always know the shape of it:
//   callHangUp    hang up                                   (safe)
//   callOfficial  hang up and check using a number you trust (safest)
//   callShare     do what the caller says                    (what the scammer wants)
const CALLS = [
  {
    id: 'scamCall', // easy: asks for a code, straight out
    level: 'Call 1 of 3 · Easy',
    caller: 'Penny Bank Security',
    number: 'No caller ID · PRACTICE',
    lines: ['callLine1', 'callLine2'],
    codeText: () => `Penny Bank PRACTICE: Your code is ${spaced(makeSixDigits())}. Never share this code with anyone, not even Penny Bank staff.`,
    prompt: 'Lily wants the code that just arrived. What will you do?',
    choices: {
      callHangUp: ['hangup', 'Hang up'],
      callOfficial: ['card', 'Hang up, then call the number on my bank card'],
      callShare: ['speech', 'Read the code out to Lily'],
    },
    results: { callHangUp: 'callHangUp', callOfficial: 'callOfficial', callShare: 'callShare' },
    rule: <>Your bank will <strong>never</strong> ask for your code.</>,
    askId: 'talkAskCall',
    hintId: 'scamCallHint',
    summary: 'Lily from "Penny Bank" asked for your security code',
  },
  {
    id: 'scamCallTech', // medium: wants to take control of your computer
    level: 'Call 2 of 3 · Trickier',
    caller: 'Broadband Support',
    number: '0306 999 0417 · PRACTICE',
    lines: ['callLineTech1', 'callLineTech2'],
    prompt: 'Sam wants you to download an app so he can get into your computer. What will you do?',
    choices: {
      callHangUp: ['hangup', 'Hang up'],
      callOfficial: ['receipt', 'Hang up, then call my broadband company on the number on my bill'],
      callShare: ['download', 'Download QuickHelp and read Sam the number'],
    },
    results: { callHangUp: 'callTechHangUp', callOfficial: 'callTechOfficial', callShare: 'callTechShare' },
    rule: <>Never let a caller you didn't expect <strong>take control</strong> of your computer or phone.</>,
    askId: 'talkAskCallTech',
    hintId: 'callTechHint',
    summary: 'Sam from "Broadband Support" wanted to get into your computer',
  },
  {
    id: 'scamCallSafe', // hard: the screen says "Penny Bank", they know your details
    level: 'Call 3 of 3 · Hardest',
    caller: 'Penny Bank',
    number: 'Mobile · 0306 999 0188 · PRACTICE',
    lines: ['callLineSafe1', 'callLineSafe2'],
    prompt: 'It says Penny Bank on your screen, and Claire knew about your shopping. She wants you to move your savings. What will you do?',
    choices: {
      callHangUp: ['hangup', 'Hang up'],
      callOfficial: ['card', 'Hang up, wait 5 minutes (or use another phone), then call the number on my card'],
      callShare: ['send', 'Move my savings: it says Penny Bank, so it must be them'],
    },
    results: { callHangUp: 'callSafeHangUp', callOfficial: 'callSafeOfficial', callShare: 'callSafeShare' },
    rule: <>Your bank will <strong>never</strong> ask you to move money to a "safe account". The name on your screen can be faked.</>,
    askId: 'talkAskCallSafe',
    hintId: 'callSafeHint',
    summary: 'Claire from "Penny Bank" (with a faked caller name) wanted you to move your savings',
  },
]

// Screens, each with its own address so Back works:
//   0 intro, then for each call: the call, then its result, and finally a summary
const INTRO = 0
const callStage = (i) => 1 + i * 2
const resultStage = (i) => 2 + i * 2
const SUMMARY = 1 + CALLS.length * 2

export default function ScamCall({ go }) {
  const { markDone } = useApp()
  const [stage, setStage] = useStep()
  const [results, setResults] = useLessonState('callResults', {}) // { [call id]: 'callHangUp' | 'callOfficial' | 'callShare' }
  const [codeText, setCodeText] = useState(null) // the text that pops up during call 1
  const [declined, setDeclined] = useState(false)
  const [callPhase, setCallPhase] = useState('ringing') // ringing | talking | choose
  const [line, setLine] = useState(0) // which caller line is showing
  const sent = useRef(false)

  const index = stage >= 1 && stage < SUMMARY ? Math.floor((stage - 1) / 2) : 0
  const call = CALLS[index]
  const onResult = stage >= 1 && stage < SUMMARY && stage % 2 === 0
  const result = results[call.id]
  const phase = stage === INTRO ? 'intro' : stage >= SUMMARY ? 'summary' : onResult && result ? 'result' : callPhase
  const setPhase = setCallPhase

  // While talking, play the caller's two lines with a breath in between.
  // "run" lets us ignore lines that finish after the learner skipped ahead.
  const run = useRef(0)
  useEffect(() => {
    if (phase !== 'talking') return
    const me = ++run.current
    const still = () => run.current === me
    setLine(1)
    speak(call.lines[0], () => {
      if (!still()) return
      setLine(2)
      if (call.codeText && !sent.current) {
        sent.current = true
        setCodeText(call.codeText())
      }
      setTimeout(() => still() && speak(call.lines[1], () => still() && setPhase('choose')), 500)
    })
    return () => { run.current++; stopSpeaking() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index])

  // Each time a call screen opens (including with Back), the phone rings afresh
  useEffect(() => {
    if (stage < 1 || stage >= SUMMARY || stage % 2 === 0) return
    sent.current = false
    setLine(0)
    setCodeText(null)
    setDeclined(false)
    setCallPhase('ringing')
  }, [stage])

  const choose = (kind) => {
    const now = { ...results, [call.id]: kind }
    setResults(now)
    // Only finished when all three calls ended safely
    if (index === CALLS.length - 1 && CALLS.every((c) => now[c.id] && now[c.id] !== 'callShare')) markDone('scamCall')
    setStage(resultStage(index))
  }

  if (phase === 'intro') {
    return (
      <Step id="callIntro" title="Spot the scam call">
        <ol className="call-levels">
          {CALLS.map((c) => <li key={c.id}>{c.level.split(' · ')[1]}</li>)}
        </ol>
        <button className="btn btn-primary" onClick={() => { setResults({}); setStage(callStage(0)) }}>I'm ready</button>
      </Step>
    )
  }

  if (phase === 'summary') {
    const safe = CALLS.every((c) => results[c.id] && results[c.id] !== 'callShare')
    if (!safe) {
      return (
        <LessonRetry
          title="Almost there"
          items={CALLS.map((c) => ({ id: c.id, text: c.summary, isScam: true }))}
          answers={Object.fromEntries(CALLS.map((c) => [c.id, results[c.id] && results[c.id] !== 'callShare']))}
          onRetry={() => { setResults({}); setStage(callStage(0)) }}
          onLater={() => go('street')}
        />
      )
    }
    return (
      <Step id="callAllDone" title="You beat all three scammers!" mood="cheer">
        <Celebrate />
        <ul className="practise-review">
          {CALLS.map((c) => (
            <li key={c.id} className="got">
              <span className="practise-mark" aria-hidden="true"><Icon name="check" size="1em" /></span>
              <span><strong>{c.level.split(' · ')[1]}:</strong> {c.summary}</span>
            </li>
          ))}
        </ul>
        <button className="btn btn-primary" onClick={() => go('market')}>Next: Corner Market <Icon name="arrow" /></button>
        <button className="btn btn-secondary" onClick={() => go('progress')}>Get my progress code</button>
      </Step>
    )
  }

  if (phase === 'result') {
    const good = result !== 'callShare'
    const last = index === CALLS.length - 1
    return (
      <Step id={call.results[result]} title={good ? 'You beat the scammer!' : 'The scammer won this one'} mood={good ? 'cheer' : 'thinking'}
        progress={[index + 1, CALLS.length]}>
        {good && <Celebrate />}
        <p className="rule-card">{call.rule}</p>
        <button className="btn btn-primary" onClick={() => setStage(last ? SUMMARY : callStage(index + 1))}>
          {last ? 'See how I did' : `Next call: ${CALLS[index + 1].level.split(' · ')[1].toLowerCase()}`} <Icon name="arrow" />
        </button>
      </Step>
    )
  }

  // ringing, talking and choose all show the pretend call on a phone
  const skip = () => {
    run.current++
    stopSpeaking()
    setLine(2)
    if (call.codeText) setCodeText((t) => t ?? call.codeText())
    setPhase('choose')
  }

  return (
    <section className="step" aria-labelledby="call-h">
      <p className="step-count">{call.level}</p>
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
            <p className="call-name">{call.caller}</p>
            <p className="call-number">{call.number}</p>
            <div className="call-avatar" aria-hidden="true"><Icon name={call.caller.includes('Bank') ? 'coin' : 'users'} size="2.2em" /></div>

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
                {line >= 1 && <p className="caller-says">{narration[call.lines[0]]}</p>}
                {line >= 2 && <p className="caller-says">{narration[call.lines[1]]}</p>}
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
              <Coach mood="thinking"><p>{call.prompt}</p></Coach>
              <div className="choice-col">
                {/* All three look the same, so the colours don't give the answer away */}
                {Object.entries(call.choices).map(([kind, [icon, label]]) => (
                  <button key={kind} className="btn btn-secondary btn-choice" onClick={() => choose(kind)}>
                    <Icon name={icon} /> {label}
                  </button>
                ))}
                <TalkToPenny
                  key={call.id}
                  intents={CALL_CHOICES}
                  answers={['callHangUp', 'callOfficial', 'callShare']}
                  askId={call.askId}
                  hintId={call.hintId}
                  retryId="talkNotCaughtCall"
                  scenario={call.id}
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
