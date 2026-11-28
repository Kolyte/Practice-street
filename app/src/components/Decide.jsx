import { useState } from 'react'
import { Coach } from './Penny.jsx'
import Celebrate from './Celebrate.jsx'
import { narration } from '../content/narration.js'
import { speak } from './speak.js'
import { useApp } from '../AppState.jsx'
import Icon from './Icon.jsx'

// Shows a message or offer and asks: real or scam? Then explains why.
// item: { from, text, isScam }   feedback: { right, wrong } = narration ids
export default function Decide({ item, feedback, labels = ['Real', 'Scam'], onNext, nextText = 'Next' }) {
  const { settings } = useApp()
  const [answer, setAnswer] = useState(null) // 'real' | 'scam'
  const correct = answer && (answer === 'scam') === item.isScam
  const feedbackId = correct ? feedback.right : feedback.wrong

  const choose = (choice) => {
    setAnswer(choice)
    const right = (choice === 'scam') === item.isScam
    if (settings.autoRead) speak(right ? feedback.right : feedback.wrong)
  }

  return (
    <div className="decide">
      <article className="sample-msg">
        {item.from && <p className="msg-from">{item.from}</p>}
        <p className="msg-bubble">{item.text}</p>
      </article>

      {!answer ? (
        <div className="choice-row">
          <button type="button" className="btn btn-real" onClick={() => choose('real')}>
            <Icon name="check" /> {labels[0]}
          </button>
          <button type="button" className="btn btn-scam" onClick={() => choose('scam')}>
            <Icon name="flag" /> {labels[1]}
          </button>
        </div>
      ) : (
        <>
          {correct && <Celebrate />}
          <Coach mood={correct ? 'cheer' : 'thinking'}>
            <p><strong>{correct ? 'Well done!' : 'Good try!'}</strong> {narration[feedbackId]}</p>
          </Coach>
          <button type="button" className="btn btn-primary" onClick={() => onNext(correct)}>
            {nextText}
          </button>
        </>
      )}
    </div>
  )
}
