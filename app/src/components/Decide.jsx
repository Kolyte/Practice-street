import { useState } from 'react'
import { Coach } from './Penny.jsx'
import Celebrate from './Celebrate.jsx'
import { narration } from '../content/narration.js'
import { speak, speakInTurn } from './speak.js'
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

  // After a wrong answer: first why, then a word of encouragement
  // (one of several, so it isn't the same words every time)
  const [goodTryId] = useState(() => pickEncouragement(item.isScam ? 'goodTryScam' : 'goodTryReal'))

  // spoken: the learner said their answer out loud, so Penny always replies out loud
  const choose = (choice, spoken = false) => {
    setAnswer(choice)
    const right = (choice === 'scam') === item.isScam
    if (!(settings.autoRead || spoken)) return
    if (right) speak(feedback.right)
    else speakInTurn(feedback.wrong, goodTryId) // the reason, a pause, then the encouragement
  }

  return (
    <div className="decide">
      <Sample item={item} />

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
            {correct ? (
              <p><strong>Well done!</strong> {narration[feedbackId]}</p>
            ) : (
              <>
                <p>{narration[feedbackId]}</p>
                <p className="good-try"><strong>{narration[goodTryId].split('. ')[0]}.</strong> {narration[goodTryId].split('. ').slice(1).join('. ')}</p>
              </>
            )}
          </Coach>
          <button type="button" className="btn btn-primary" onClick={() => onNext(correct)}>
            {nextText}
          </button>
        </>
      )}
    </div>
  )
}

// The message to judge, drawn the way it would really arrive:
// a text, an email, a social media post, a voicemail, an offer, or a home-to-rent advert
function Sample({ item }) {
  if (item.kind === 'email') {
    return (
      <article className="sample-msg sample-email">
        <p className="email-from"><span>From</span> {item.from}</p>
        <p className="email-subject">{item.subject}</p>
        {item.text.split('\n').filter(Boolean).map((line, i) =>
          /^\[.*\]$/.test(line.trim())
            ? <p key={i} className="email-button"><span className="sr-only">A button that says: </span>{line.replace(/[[\]]/g, '').trim()}</p>
            : <p key={i} className="email-line">{line}</p>)}
      </article>
    )
  }
  if (item.kind === 'post') {
    return (
      <article className="sample-msg sample-post">
        <p className="post-head">
          <span className="post-avatar" aria-hidden="true">{item.from[0]}</span>
          <span className="post-who"><strong>{item.from}</strong><span className="post-meta">2 hours ago · Shared 4.1k times</span></span>
        </p>
        <p className="post-text">{item.text}</p>
        <p className="post-actions" aria-hidden="true"><span>👍 Like</span><span>💬 Comment</span><span>↗ Share</span></p>
      </article>
    )
  }
  if (item.kind === 'voicemail') {
    return (
      <article className="sample-msg sample-voicemail">
        <p className="msg-from">{item.from}</p>
        <p className="voicemail-wave" aria-hidden="true">▶︎ <span /></p>
        <p className="voicemail-text">{item.text}</p>
      </article>
    )
  }
  if (item.kind === 'listing') {
    return (
      <article className="sample-msg sample-listing">
        <p className="listing-photo" aria-hidden="true"><Icon name="home" size="2.6em" /></p>
        <div className="listing-body">
          <p className="listing-price">{item.price}</p>
          <p className="listing-title">{item.title}</p>
          <p className="listing-from">Advertised by {item.from}</p>
          <p className="listing-text">{item.text}</p>
        </div>
      </article>
    )
  }
  if (item.kind === 'offer') {
    return (
      <article className="sample-msg sample-offer">
        <p className="offer-from">{item.from}</p>
        <p className="offer-text">{item.text}</p>
      </article>
    )
  }
  return (
    <article className="sample-msg">
      {item.from && <p className="msg-from">{item.from}</p>}
      <p className="msg-bubble">{item.text}</p>
    </article>
  )
}

// Pick an encouragement line, never the same one twice in a row
const VARIANTS = 5
let lastPicked = 0
function pickEncouragement(prefix) {
  let n = 1 + Math.floor(Math.random() * VARIANTS)
  if (n === lastPicked) n = (n % VARIANTS) + 1
  lastPicked = n
  return `${prefix}${n}`
}
