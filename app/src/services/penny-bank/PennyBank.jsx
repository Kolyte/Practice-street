import { useEffect, useRef, useState } from 'react'
import Step from '../../components/Step.jsx'
import CodeEntry, { makeSixDigits, spaced } from '../../components/CodeEntry.jsx'
import PasswordCoach from '../../components/PasswordCoach.jsx'
import Decide from '../../components/Decide.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { Coach } from '../../components/Penny.jsx'
import { narration, texts } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'
import { useLessonState, useStep } from '../../router.jsx'
import Icon from '../../components/Icon.jsx'

// Penny Bank: Margaret's journey, one small step per screen.
// sign up -> password -> code -> scam texts -> forgot password -> new password
const TOTAL = 10

function BankCard({ children }) {
  return (
    <div className="bank-card">
      <div className="bank-brand">
        <span className="bank-logo" aria-hidden="true">P</span> Penny Bank <span className="practice-chip">PRACTICE</span>
      </div>
      {children}
    </div>
  )
}

export default function PennyBank({ go }) {
  const { sendText, markDone, openPhone } = useApp()
  const [step, setStep] = useStep() // each step has its own address, so Back works
  const [username, setUsername] = useLessonState('username', '')
  const [oldPassword, setOldPassword] = useLessonState('oldPassword', '')
  const [hint, setHint] = useState(false)
  const code = useRef(makeSixDigits())
  const next = () => setStep(step + 1)

  // Some steps send a text to the practice phone when they appear
  const sentFor = useRef(-1)
  useEffect(() => {
    if (sentFor.current === step) return // only send once per step
    sentFor.current = step
    if (step === 3) {
      code.current = makeSixDigits()
      sendText({ from: 'Penny Bank', kind: 'code', text: `Penny Bank PRACTICE: Your code is ${spaced(code.current)}. Never share this code with anyone, not even Penny Bank staff.` })
    }
    if (step === 5) setTimeout(() => sendText({ ...texts.parcel, kind: 'scam' }), 800)
    if (step === 6) sendText({ ...texts.bankAlert, kind: 'real' })
    if (step === 8) {
      code.current = makeSixDigits()
      sendText({ from: 'Penny Bank', kind: 'code', text: `Penny Bank PRACTICE: Your password reset code is ${spaced(code.current)}. If you didn't ask for this, ignore this message.` })
    }
  }, [step, sendText])

  const progress = [step + 1, TOTAL]

  switch (step) {
    case 0:
      return (
        <Step id="bankIntro" title="Welcome to Penny Bank" progress={progress}>
          <BankCard>
            <p className="bank-tagline">Looking after your pretend pennies since today.</p>
          </BankCard>
          <button className="btn btn-primary" onClick={next}>Make a practice account</button>
        </Step>
      )

    case 1:
      return (
        <Step id="bankUsername" title="Choose a username" progress={progress}>
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (username.trim()) next() }}>
            <label htmlFor="user">Practice username</label>
            <input id="user" className="input" autoComplete="off" value={username}
              onChange={(e) => setUsername(e.target.value)} placeholder="e.g. Sunny Gardener" />
            <button type="button" className="btn btn-secondary" onClick={() => setUsername(pickName())}>
              <Icon name="dice" /> Make one up for me
            </button>
            <button className="btn btn-primary" disabled={!username.trim()}>Next</button>
          </form>
        </Step>
      )

    case 2:
      return (
        <Step id="bankPassword" title="Make a strong password" progress={progress}>
          <PasswordCoach username={username} onStrong={(pw) => { setOldPassword(pw); next() }} />
        </Step>
      )

    case 3:
      return (
        <Step id="bankCodeSent" title="Enter your code" progress={progress}>
          <CodeEntry expected={code.current} onRight={() => { markDone('signup'); markDone('code'); openPhone(false); next() }} />
        </Step>
      )

    case 4:
      return (
        <Step id="bankCodeRight" title="You're in!" mood="cheer" progress={progress}>
          <Celebrate />
          <BankCard>
            <p className="big">Hello, {username}</p>
            <p>Practice balance: <strong>£1,000.00</strong></p>
          </BankCard>
          <div className="tip-card">
            <h3>Handy tip: passkeys</h3>
            <p>{narration.bankTipPasskey}</p>
          </div>
          <button className="btn btn-primary" onClick={next}>Next</button>
        </Step>
      )

    case 5:
      return (
        <Step id="scamIntro" title="Real or scam?" progress={progress}>
          <Decide item={texts.parcel} feedback={{ right: 'scamParcelRight', wrong: 'scamParcelWrong' }} hintId="parcelHint" onNext={next} />
        </Step>
      )

    case 6:
      return (
        <Step id="scamIntro2" title="Here's another one" progress={progress}>
          <Decide key="bankAlert" item={texts.bankAlert} feedback={{ right: 'scamRealRight', wrong: 'scamRealWrong' }} hintId="bankAlertHint"
            onNext={() => { markDone('scamText'); next() }} />
        </Step>
      )

    case 7:
      return (
        <Step id="recoverIntro" title="Oops, forgotten password" progress={progress}>
          <BankCard>
            <form className="form" onSubmit={(e) => { e.preventDefault(); setHint(true) }}>
              <label htmlFor="signin-user">Username</label>
              <input id="signin-user" className="input" value={username} readOnly />
              <label htmlFor="signin-pw">Password</label>
              <input id="signin-pw" className="input" type="password" placeholder="Can't remember it..." autoComplete="off" />
              <button className="btn btn-primary">Sign in</button>
              <button type="button" className="link-btn" onClick={next}>Forgot password?</button>
            </form>
          </BankCard>
          {hint ? (
            <Coach mood="thinking"><p>{narration.recoverHint}</p></Coach>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => setHint(true)}>
              <Icon name="help" /> I need a hint
            </button>
          )}
        </Step>
      )

    case 8:
      return (
        <Step id="recoverCode" title="Check it's you" progress={progress}>
          <CodeEntry expected={code.current} onRight={() => { openPhone(false); next() }} />
        </Step>
      )

    case 9:
      return (
        <Step id="recoverNew" title="Choose a new password" progress={progress}>
          <PasswordCoach username={username} mustDifferFrom={oldPassword} buttonText="Save new password"
            onStrong={() => { markDone('recover'); next() }} />
        </Step>
      )

    default:
      return (
        <Step id="recoverDone" title="Back in safely" mood="cheer">
          <Celebrate />
          <p className="big center">You've finished Penny Bank.</p>
          <button className="btn btn-primary" onClick={() => go('call')}>
            Play: spot the scam call <Icon name="arrow" />
          </button>
          <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
        </Step>
      )
  }
}

const FIRST = ['Sunny', 'Happy', 'Clever', 'Jolly', 'Brave', 'Cosy', 'Merry']
const SECOND = ['Gardener', 'Baker', 'Walker', 'Painter', 'Reader', 'Knitter', 'Sailor']
const pickName = () =>
  `${FIRST[Math.floor(Math.random() * FIRST.length)]} ${SECOND[Math.floor(Math.random() * SECOND.length)]}`
