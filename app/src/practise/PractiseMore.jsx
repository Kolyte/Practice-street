import { useEffect, useState } from 'react'
import Step from '../components/Step.jsx'
import Decide from '../components/Decide.jsx'
import Celebrate from '../components/Celebrate.jsx'
import Icon from '../components/Icon.jsx'
import { EXAMPLES } from '../content/examples.js'
import { useLessonState, useStep } from '../router.jsx'

// "Practise more": rounds of five extra examples (texts, emails, posts,
// voicemails and offers), picking ones you haven't seen yet first.
const ROUND = 5
const SEEN_KEY = 'practice-street-seen' // which examples this phone has shown (no personal data)

function readSeen() {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY)) ?? [] } catch { return [] }
}
function markSeen(id) {
  try {
    const seen = readSeen().filter((s) => s !== id)
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, id]))
  } catch { /* private browsing: fine, we just won't remember */ }
}

// Five examples: unseen ones first, then the ones seen longest ago; always a mix of scams and real ones
function pickRound() {
  const seen = readSeen()
  const order = (e) => (seen.includes(e.id) ? seen.indexOf(e.id) : -1 - Math.random())
  const fresh = [...EXAMPLES].sort((a, b) => order(a) - order(b))
  const round = fresh.slice(0, ROUND)
  if (round.every((e) => e.isScam) || round.every((e) => !e.isScam)) {
    const swap = fresh.slice(ROUND).find((e) => e.isScam !== round[0].isScam)
    if (swap) round[ROUND - 1] = swap
  }
  return round.sort(() => Math.random() - 0.5).map((e) => e.id)
}

export default function PractiseMore({ go }) {
  const [index, setIndex] = useStep()
  const [round, setRound] = useLessonState('round', null)
  const [answers, setAnswers] = useLessonState('answers', {})
  const [firstRound] = useState(pickRound)
  const ids = round ?? firstRound
  // remember this round, so Back and Forward show the same examples
  useEffect(() => { if (!round) setRound(firstRound) }, [round, firstRound, setRound])
  const items = ids.map((id) => EXAMPLES.find((e) => e.id === id)).filter(Boolean)

  if (index < items.length) {
    const item = items[index]
    const offer = item.kind === 'offer'
    return (
      <Step key={item.id} id={index === 0 ? 'practiseIntro' : offer ? 'talkAskOffer' : 'talkAsk'} title={offer ? 'Real deal or fake offer?' : 'Real or scam?'} progress={[index + 1, items.length]}>
        <p className="practise-kind">{{ text: 'A text message', email: 'An email', post: 'A social media post', voicemail: 'A voicemail', offer: 'An offer online' }[item.kind]}</p>
        <Decide
          key={item.id}
          item={item}
          labels={offer ? ['Real deal', 'Fake offer'] : ['Real', 'Scam']}
          askId={offer ? 'talkAskOffer' : 'talkAsk'}
          hintId={`${item.id}Hint`}
          feedback={{ right: `${item.id}Right`, wrong: `${item.id}Wrong` }}
          nextText={index === items.length - 1 ? 'See how I did' : 'Next one'}
          onNext={(correct) => {
            setAnswers((a) => ({ ...a, [item.id]: correct }))
            markSeen(item.id)
            setIndex(index + 1)
          }}
        />
      </Step>
    )
  }

  const score = items.filter((e) => answers[e.id]).length
  const again = () => {
    setRound(pickRound())
    setAnswers({})
    setIndex(0)
  }
  return (
    <Step id="practiseDone" title="Practice round done" mood="cheer">
      {score >= 4 && <Celebrate />}
      <div className="practise-score">
        <p className="practise-score-number">{score} <span>of {items.length}</span></p>
        <p>spotted correctly</p>
      </div>
      <ul className="practise-review">
        {items.map((e) => (
          <li key={e.id} className={answers[e.id] ? 'got' : ''}>
            <span className="practise-mark" aria-hidden="true"><Icon name={answers[e.id] ? 'check' : 'warning'} size="1em" /></span>
            <span><strong>{e.isScam ? 'Scam' : 'Real'}:</strong> {e.kind === 'email' ? e.subject : e.text.replace(/^"|"$/g, '').slice(0, 70)}{e.kind !== 'email' && e.text.length > 70 ? '…' : ''}</span>
            <span className="sr-only">{answers[e.id] ? ' (you got it right)' : ' (one to remember)'}</span>
          </li>
        ))}
      </ul>
      <button className="btn btn-primary" onClick={again}><Icon name="dice" /> Another 5 examples</button>
      <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
    </Step>
  )
}
