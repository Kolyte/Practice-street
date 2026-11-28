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
import { BankHome, BankScreen, BankWelcome } from './BankApp.jsx'
import LessonRetry from '../../components/LessonRetry.jsx'

// Penny Bank: Margaret's journey, one small step per screen.
// sign up -> password -> code -> scam texts -> forgot password -> new password
const TOTAL = 10

export default function PennyBank({ go }) {
  const { sendText, markDone, openPhone, done } = useApp()
  const [step, setStep] = useStep() // each step has its own address, so Back works
  const [username, setUsername] = useLessonState('username', '')
  const [oldPassword, setOldPassword] = useLessonState('oldPassword', '')
  const [hint, setHint] = useState(false)
  // Right or wrong for the two real-or-scam texts. That part is only ticked off when both are right.
  const [textAnswers, setTextAnswers] = useLessonState('textAnswers', {})
  const [textsReview, setTextsReview] = useLessonState('textsReview', false)
  const TEXTS = [texts.parcel, texts.bankAlert]
  // Retrying from the end of Penny Bank brings you back to the end afterwards
  const [backToEnd, setBackToEnd] = useLessonState('textsBackToEnd', false)
  const END = 10
  const retryTexts = (fromEnd = false) => { setTextAnswers({}); setTextsReview(false); setBackToEnd(fromEnd === true); setStep(5) }
  const afterTexts = () => (backToEnd ? setStep(END) : next())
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
          <BankWelcome onOpen={next} />
        </Step>
      )

    case 1:
      return (
        <Step id="bankUsername" title="Choose a username" progress={progress}>
          <BankScreen step="Open an account · Step 1 of 3">
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (username.trim()) next() }}>
            <label htmlFor="user">Practice username</label>
            <input id="user" className="input" autoComplete="off" value={username}
              onChange={(e) => setUsername(e.target.value)} placeholder="e.g. Sunny Gardener" />
            <button type="button" className="btn btn-secondary" onClick={() => setUsername(pickName())}>
              <Icon name="dice" /> Make one up for me
            </button>
            <button className="btn btn-primary" disabled={!username.trim()}>Next</button>
          </form>
          </BankScreen>
        </Step>
      )

    case 2:
      return (
        <Step id="bankPassword" title="Make a strong password" progress={progress}>
          <BankScreen step="Open an account · Step 2 of 3">
            <PasswordCoach username={username} onStrong={(pw) => { setOldPassword(pw); next() }} />
          </BankScreen>
        </Step>
      )

    case 3:
      return (
        <Step id="bankCodeSent" title="Enter your code" progress={progress}>
          <BankScreen step="Open an account · Step 3 of 3" title="Check it's really you">
            <CodeEntry expected={code.current} onRight={() => { markDone('signup'); markDone('code'); openPhone(false); next() }} />
          </BankScreen>
        </Step>
      )

    case 4:
      return (
        <Step id="bankCodeRight" title="You're in!" mood="cheer" progress={progress}>
          <Celebrate />
          <BankHome username={username} />
          <div className="tip-card">
            <h3>Handy tip: passkeys</h3>
            <p>{narration.bankTipPasskey}</p>
          </div>
          <button className="btn btn-primary" onClick={next}>Next: real or scam texts</button>
        </Step>
      )

    case 5:
      return (
        <Step id="scamIntro" title="Real or scam?" progress={progress}>
          <Decide key="parcel" item={texts.parcel} feedback={{ right: 'scamParcelRight', wrong: 'scamParcelWrong' }} hintId="parcelHint"
            onNext={(correct) => { setTextAnswers((a) => ({ ...a, parcel: correct })); next() }} />
        </Step>
      )

    case 6:
      // Missed one of the two texts: offer another go, or carry on and come back later
      if (textsReview) {
        return (
          <LessonRetry
            id="textsNotDone"
            title="Nearly there with the texts"
            items={TEXTS}
            answers={textAnswers}
            onRetry={() => retryTexts(backToEnd)}
            onLater={() => { setTextsReview(false); afterTexts() }}
            laterText="Carry on for now"
          />
        )
      }
      return (
        <Step id="scamIntro2" title="Here's another one" progress={progress}>
          <Decide key="bankAlert" item={texts.bankAlert} feedback={{ right: 'scamRealRight', wrong: 'scamRealWrong' }} hintId="bankAlertHint"
            onNext={(correct) => {
              const now = { ...textAnswers, bankAlert: correct }
              setTextAnswers(now)
              if (TEXTS.every((t) => now[t.id])) { markDone('scamText'); afterTexts() } else setTextsReview(true)
            }} />
        </Step>
      )

    case 7:
      return (
        <Step id="recoverIntro" title="Oops, forgotten password" progress={progress}>
          <BankScreen title="Sign in">
            <form className="form" onSubmit={(e) => { e.preventDefault(); setHint(true) }}>
              <label htmlFor="signin-user">Username</label>
              <input id="signin-user" className="input" value={username} readOnly />
              <label htmlFor="signin-pw">Password</label>
              <input id="signin-pw" className="input" type="password" placeholder="Can't remember it..." autoComplete="off" />
              <button className="btn btn-primary">Sign in</button>
              <button type="button" className="link-btn" onClick={next}>Forgot password?</button>
            </form>
          </BankScreen>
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
          <BankScreen step="Reset your password · Step 1 of 2" title="Check it's really you">
            <CodeEntry expected={code.current} onRight={() => { openPhone(false); next() }} />
          </BankScreen>
        </Step>
      )

    case 9:
      return (
        <Step id="recoverNew" title="Choose a new password" progress={progress}>
          <BankScreen step="Reset your password · Step 2 of 2">
            <PasswordCoach username={username} mustDifferFrom={oldPassword} buttonText="Save new password"
              onStrong={() => { markDone('recover'); next() }} />
          </BankScreen>
        </Step>
      )

    default:
      return (
        <Step id="recoverDone" title="Back in safely" mood="cheer">
          <Celebrate />
          <p className="big center">{done.includes('scamText') ? "You've finished Penny Bank." : 'Nearly finished with Penny Bank.'}</p>
          {!done.includes('scamText') && (
            <div className="lesson-todo">
              <p><Icon name="flag" /><span><strong>Still to do:</strong> the real-or-scam texts. Get both right to tick them off.</span></p>
              <button className="btn btn-secondary" onClick={() => retryTexts(true)}>Try the texts again</button>
            </div>
          )}
          <button className="btn btn-primary" onClick={() => go('call')}>
            Play: spot the scam call <Icon name="arrow" />
          </button>
          <button className="btn btn-secondary" onClick={() => go('practise')}>Practise with more examples</button>
          <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
        </Step>
      )
  }
}

const FIRST = ['Sunny', 'Happy', 'Clever', 'Jolly', 'Brave', 'Cosy', 'Merry']
const SECOND = ['Gardener', 'Baker', 'Walker', 'Painter', 'Reader', 'Knitter', 'Sailor']
const pickName = () =>
  `${FIRST[Math.floor(Math.random() * FIRST.length)]} ${SECOND[Math.floor(Math.random() * SECOND.length)]}`
