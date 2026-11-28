import Step from '../../components/Step.jsx'
import Icon from '../../components/Icon.jsx'

// Oakfield Surgery: coming next. Booking a GP appointment and signing in with a code.
export default function OakfieldSurgery({ go }) {
  return (
    <Step id="surgeryIntro" title="Oakfield Surgery">
      <div className="shop-sign sign-surgery"><Icon name="cross" /> Oakfield Surgery <span className="practice-chip">PRACTICE</span></div>
      <p className="big center">Opening soon</p>
      <button className="btn btn-primary" onClick={() => go('street')}>Back to the street</button>
    </Step>
  )
}
