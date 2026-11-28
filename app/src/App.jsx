import { useEffect, useState } from 'react'
import { RouterProvider, useRoute } from './router.jsx'
import PracticePhone from './components/PracticePhone.jsx'
import Settings from './components/Settings.jsx'
import Welcome from './components/Welcome.jsx'
import Street from './components/Street.jsx'
import Icon from './components/Icon.jsx'
import PennyBank from './services/penny-bank/PennyBank.jsx'
import CornerMarket from './services/corner-market/CornerMarket.jsx'
import IvyLaneLettings from './services/ivy-lane-lettings/IvyLaneLettings.jsx'
import OakfieldSurgery from './services/oakfield-surgery/OakfieldSurgery.jsx'
import ScamCall from './games/scam-call/ScamCall.jsx'
import Progress from './progress/Progress.jsx'
import PractiseMore from './practise/PractiseMore.jsx'
import TutorScreen from './tutor/TutorScreen.jsx'
import { stopSpeaking } from './components/speak.js'
import { useApp } from './AppState.jsx'

// Each "place" on Practice Street. go('bank') moves the learner to Penny Bank,
// and the address changes to /penny-bank (see router.jsx).
const PLACES = {
  welcome: Welcome,
  street: Street,
  bank: PennyBank,
  call: ScamCall,
  market: CornerMarket,
  housing: IvyLaneLettings,
  surgery: OakfieldSurgery,
  progress: Progress,
  practise: PractiseMore,
  tutor: TutorScreen,
}

export default function App() {
  const { openPhone } = useApp()
  // Leaving a screen (by tapping or with the Back button): stop talking, put the phone away
  const leave = () => {
    stopSpeaking()
    openPhone(false)
  }
  return (
    <RouterProvider onLeave={leave}>
      <Shell />
    </RouterProvider>
  )
}

function Shell() {
  const { place, go } = useRoute()
  const [showSettings, setShowSettings] = useState(false)
  const { openPhone } = useApp()
  const Place = PLACES[place]
  // The scam call game shows its own phone, and tutors don't need one
  const learnerPlace = !['tutor', 'call'].includes(place)

  // Close pop-ups with the Escape key
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setShowSettings(false)
      openPhone(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openPhone])

  return (
    <div className={`app ${learnerPlace ? 'with-phone' : ''}`}>
      <header className="masthead no-print">
        <div className="top-bar">
          <button className="brand" aria-label="Practice Street (practice only): go to the high street" onClick={() => go(place === 'tutor' ? 'welcome' : 'street')}>
            <span className="brand-mark" aria-hidden="true"><Icon name="shop" size="1.2em" /></span>
            <span className="brand-name">Practice Street</span>
            <span className="practice-chip practice-mode" title="Everything here is pretend. You can't lose money.">Practice mode</span>
          </button>
          <button className="btn btn-small btn-settings" onClick={() => setShowSettings(true)}>
            <Icon name="sliders" /> Make it easier
          </button>
        </div>
      </header>

      <main className="main">
        <Place key={place} go={go} />
      </main>

      {!['welcome', 'street', 'tutor'].includes(place) && (
        <nav className="bottom-nav no-print">
          <button className="btn btn-back" onClick={() => go('street')}>
            <Icon name="back" /> Back to the high street
          </button>
        </nav>
      )}

      {learnerPlace && <div className="no-print"><PracticePhone /></div>}
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
    </div>
  )
}
