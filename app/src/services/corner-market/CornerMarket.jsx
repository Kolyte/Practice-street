import Step from '../../components/Step.jsx'
import Decide from '../../components/Decide.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { offers } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'
import Icon from '../../components/Icon.jsx'
import LessonRetry from '../../components/LessonRetry.jsx'
import { useLessonState, useStep } from '../../router.jsx'

// Corner Market: four offers. Which are real deals and which are fake?
export default function CornerMarket({ go }) {
  const { markDone } = useApp()
  const [index, setIndex] = useStep() // each offer has its own address, so Back works
  // Right or wrong for each offer. Kept by offer, so going Back and answering
  // again doesn't count twice.
  const [answers, setAnswers] = useLessonState('answers', {})
  const score = Object.values(answers).filter(Boolean).length

  if (index < offers.length) {
    const offer = offers[index]
    return (
      <Step id={index === 0 ? 'marketIntro' : `${offer.id}Ask`} title="Real deal or fake offer?" progress={[index + 1, offers.length]}>
        <div className="shop-sign sign-market"><Icon name="basket" /> Corner Market <span className="practice-chip">PRACTICE</span></div>
        <Decide
          key={offer.id}
          item={offer}
          labels={['Real deal', 'Fake offer']}
          askId="talkAskOffer"
          hintId={`${offer.id}Hint`}
          feedback={{ right: `${offer.id}Right`, wrong: `${offer.id}Wrong` }}
          onNext={(correct) => {
            const now = { ...answers, [offer.id]: correct }
            setAnswers(now)
            // Only finished if every answer is right (then it's ticked, and on the certificate)
            if (index === offers.length - 1 && offers.every((x) => now[x.id])) markDone('market')
            setIndex(index + 1)
          }}
        />
      </Step>
    )
  }

  // Some wrong: not finished yet. Offer another go.
  if (score < offers.length) {
    return (
      <LessonRetry
        items={offers}
        answers={answers}
        onRetry={() => { setAnswers({}); setIndex(0) }}
        onLater={() => go('street')}
      />
    )
  }

  return (
    <Step id="marketDone" title="Shopping done!" mood="cheer">
      <Celebrate />
      <p className="big center">You spotted all {offers.length}!</p>
      <button className="btn btn-primary" onClick={() => go('progress')}>
        Get my progress code <Icon name="arrow" />
      </button>
      <button className="btn btn-secondary" onClick={() => go('practise')}>Practise with more examples</button>
      <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
    </Step>
  )
}
