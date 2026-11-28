import Step from '../../components/Step.jsx'
import Decide from '../../components/Decide.jsx'
import Celebrate from '../../components/Celebrate.jsx'
import { homes } from '../../content/narration.js'
import { useApp } from '../../AppState.jsx'
import Icon from '../../components/Icon.jsx'
import LessonRetry from '../../components/LessonRetry.jsx'
import { useLessonState, useStep } from '../../router.jsx'

// Ivy Lane Lettings: four adverts and messages about renting a home.
// Which are real, and which are rental scams?
export default function IvyLaneLettings({ go }) {
  const { markDone } = useApp()
  const [index, setIndex] = useStep() // each question has its own address, so Back works
  // Right or wrong for each one, kept by id so answering again doesn't count twice
  const [answers, setAnswers] = useLessonState('answers', {})
  const score = Object.values(answers).filter(Boolean).length

  if (index < homes.length) {
    const home = homes[index]
    return (
      <Step id={index === 0 ? 'housingIntro' : `${home.id}Ask`} title="Real, or rental scam?" progress={[index + 1, homes.length]}>
        <div className="shop-sign sign-housing"><Icon name="home" /> Ivy Lane Lettings <span className="practice-chip">PRACTICE</span></div>
        <Decide
          key={home.id}
          item={home}
          labels={['Real', 'Rental scam']}
          askId="talkAskRent"
          hintId={`${home.id}Hint`}
          feedback={{ right: `${home.id}Right`, wrong: `${home.id}Wrong` }}
          onNext={(correct) => {
            const now = { ...answers, [home.id]: correct }
            setAnswers(now)
            // Only finished if every answer is right (then it's ticked, and on the certificate)
            if (index === homes.length - 1 && homes.every((x) => now[x.id])) markDone('housing')
            setIndex(index + 1)
          }}
        />
      </Step>
    )
  }

  // Some wrong: not finished yet. Offer another go.
  if (score < homes.length) {
    return (
      <LessonRetry
        items={homes}
        answers={answers}
        onRetry={() => { setAnswers({}); setIndex(0) }}
        onLater={() => go('street')}
      />
    )
  }

  return (
    <Step id="housingDone" title="Home hunting done!" mood="cheer">
      <Celebrate />
      <p className="big center">You spotted all {homes.length}!</p>
      <p className="rule-card">See the home <strong>before</strong> you pay anything.</p>
      <button className="btn btn-primary" onClick={() => go('progress')}>
        Get my progress code <Icon name="arrow" />
      </button>
      <button className="btn btn-secondary" onClick={() => go('practise')}>Practise with more examples</button>
      <button className="btn btn-secondary" onClick={() => go('street')}>Back to the street</button>
    </Step>
  )
}
