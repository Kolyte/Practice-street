import { useState } from 'react'
import Step from '../../components/Step.jsx'
import Decide from '../../components/Decide.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { offers } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'
import Icon from '../../components/Icon.jsx'

// Corner Market: four offers. Which are real deals and which are fake?
export default function CornerMarket({ go }) {
  const { markDone } = useApp()
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)

  if (index < offers.length) {
    const offer = offers[index]
    return (
      <Step id={index === 0 ? 'marketIntro' : `${offer.id}Ask`} title="Real deal or fake offer?" progress={[index + 1, offers.length]}>
        <div className="shop-sign sign-market"><Icon name="basket" /> Corner Market <span className="practice-chip">PRACTICE</span></div>
        <Decide
          key={offer.id}
          item={offer}
          labels={['Real deal', 'Fake offer']}
          feedback={{ right: `${offer.id}Right`, wrong: `${offer.id}Wrong` }}
          onNext={(correct) => {
            if (correct) setScore((s) => s + 1)
            if (index === offers.length - 1) markDone('market')
            setIndex(index + 1)
          }}
        />
      </Step>
    )
  }

  return (
    <Step id="marketDone" title="Shopping done!" mood="cheer">
      <Celebrate />
      <p className="big center">You spotted {score} out of {offers.length}.</p>
      <button className="btn btn-primary" onClick={() => go('progress')}>
        Get my progress code <Icon name="arrow" />
      </button>
      <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
    </Step>
  )
}
