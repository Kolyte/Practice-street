import { useEffect, useRef, useState } from 'react'
import Step from '../../components/Step.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { Coach } from '../../components/Penny.jsx'
import { makeSixDigits, spaced } from '../../components/CodeEntry.jsx'
import { speak, stopSpeaking } from '../../components/speak.js'
import { narration } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'

// "Spot the scam call": a pretend caller asks for your code. What do you do?
// phases: intro -> ringing -> talking -> choose -> result
export default function ScamCall({ go }) {
  const { sendText, markDone } = useApp()
  const [phase, setPhase] = useState('intro')
  const [line, setLine] = useState(0) // which caller line is showing
  const [result, setResult] = useState(null) // 'callHangUp' | 'callOfficial' | 'callShare'
  const sent = useRef(false)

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
        sendText({ from: 'Penny Bank', kind: 'code', text: `Penny Bank PRACTICE: Your code is ${spaced(makeSixDigits())}. Never share this code with anyone, not even Penny Bank staff.` })
      }
      speak('callLine2', () => still() && setPhase('choose'))
    })
    return () => { run.current++; stopSpeaking() }
  }, [phase, sendText])

  const choose = (id) => {
    setResult(id)
    setPhase('result')
    if (id !== 'callShare') markDone('scamCall')
  }

  const restart = () => {
    sent.current = false
    setResult(null)
    setLine(0)
    setPhase('intro')
  }

  if (phase === 'intro') {
    return (
      <Step id="callIntro" title="Spot the scam call">
        <button className="btn btn-primary" onClick={() => setPhase('ringing')}>I'm ready</button>
      </Step>
    )
  }

  if (phase === 'result') {
    const good = result !== 'callShare'
    return (
      <Step id={result} title={good ? 'You beat the scammer!' : 'Oops, the scammer won this time'} mood={good ? 'cheer' : 'thinking'}>
        {good && <Celebrate />}
        <p className="rule-card">
          <span aria-hidden="true">🛡️</span> Your bank will <strong>never</strong> ask for your code.
        </p>
        {good ? (
          <>
            <button className="btn btn-primary" onClick={() => go('market')}>
              <span aria-hidden="true">🛒</span> Next: Corner Market
            </button>
            <button className="btn btn-secondary" onClick={() => go('progress')}>Get my progress code</button>
          </>
        ) : (
          <button className="btn btn-primary" onClick={restart}>Try again</button>
        )}
      </Step>
    )
  }

  // ringing, talking and choose all show the pretend call screen
  return (
    <section className="step" aria-labelledby="call-h">
      <h2 id="call-h">{phase === 'ringing' ? 'Your practice phone is ringing' : 'On a call'}</h2>
      <div className={`call-screen ${phase === 'ringing' ? 'ringing' : ''}`}>
        <p className="call-label">PRACTICE CALL</p>
        <div className="call-avatar" aria-hidden="true">📞</div>
        <p className="call-name">"Penny Bank Security"</p>
        <p className="call-number">Unknown number</p>

        {phase === 'ringing' && (
          <button className="btn btn-answer" onClick={() => setPhase('talking')}>
            <span aria-hidden="true">📲</span> Answer
          </button>
        )}

        {phase !== 'ringing' && (
          <div className="caller-lines" aria-live="polite">
            {line >= 1 && <p className="caller-says">{narration.callLine1}</p>}
            {line >= 2 && <p className="caller-says">{narration.callLine2}</p>}
          </div>
        )}

        {phase === 'talking' && (
          <button className="link-btn on-dark" onClick={() => { run.current++; stopSpeaking(); setLine(2); setPhase('choose') }}>
            Skip to the choice
          </button>
        )}
      </div>

      {phase === 'choose' && (
        <>
          <Coach mood="thinking"><p>What will you do?</p></Coach>
          <div className="choice-col">
            <button className="btn btn-scam" onClick={() => choose('callHangUp')}>
              <span aria-hidden="true">📵</span> Hang up
            </button>
            <button className="btn btn-real" onClick={() => choose('callOfficial')}>
              <span aria-hidden="true">💳</span> Hang up and call the number on my bank card
            </button>
            <button className="btn btn-secondary" onClick={() => choose('callShare')}>
              <span aria-hidden="true">🗣️</span> Read the code out to Dave
            </button>
          </div>
        </>
      )}
    </section>
  )
}
