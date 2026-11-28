import { useState } from 'react'
import { Coach } from './Penny.jsx'
import Celebrate from './Celebrate.jsx'
import { narration } from '../content/narration.js'
import { speak } from './speak.js'
import { useApp } from '../AppState.jsx'
import Icon from './Icon.jsx'
import TalkToPenny from './TalkToPenny.jsx'
import { REAL_OR_SCAM } from './listen.js'

// Shows a message or offer and asks: real or scam? Then explains why.
// item: { from, text, isScam }   feedback: { right, wrong } = narration ids
// The learner can tap an answer, or say it to Penny (askId and hintId are what
// Penny says: the question, and a clue for "I'm not sure").
export default function Decide({ item, feedback, labels = ['Real', 'Scam'], onNext, nextText = 'Next', askId = 'talkAsk', hintId }) {
  const { settings } = useApp()
  const [answer, setAnswer] = useState(null) // 'real' | 'scam'
  const correct = answer && (answer === 'scam') === item.isScam
  const feedbackId = correct ? feedback.right : feedback.wrong

  // spoken: the learner said their answer out loud, so Penny always replies out loud
  const choose = (choice, spoken = false) => {
    setAnswer(choice)
    const right = (choice === 'scam') === item.isScam
    if (settings.autoRead || spoken) speak(right ? feedback.right : feedback.wrong)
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
          <TalkToPenny
            intents={REAL_OR_SCAM}
            answers={['real', 'scam']}
            askId={askId}
            hintId={hintId}
            scenario={item.id}
            onAnswer={(meant) => choose(meant, true)}
            example={`Try saying "${labels[1].toLowerCase().includes('offer') ? "it's a fake offer" : "that looks like a scam"}" or "I'm not sure".`}
          />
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
