import { useState } from 'react'
import PracticeBanner from './components/PracticeBanner.jsx'
import PracticePhone from './components/PracticePhone.jsx'
import Settings from './components/Settings.jsx'
import Welcome from './components/Welcome.jsx'
import Street from './components/Street.jsx'
import PennyBank from './services/penny-bank/PennyBank.jsx'
import CornerMarket from './services/corner-market/CornerMarket.jsx'
import OakfieldSurgery from './services/oakfield-surgery/OakfieldSurgery.jsx'
import ScamCall from './games/scam-call/ScamCall.jsx'
import Progress from './progress/Progress.jsx'
import { stopSpeaking } from './components/speak.js'
import { useApp } from './AppState.jsx'

// Each "place" on Practice Street. go('bank') moves the learner to Penny Bank.
const PLACES = {
  welcome: Welcome,
  street: Street,
  bank: PennyBank,
  call: ScamCall,
  market: CornerMarket,
  surgery: OakfieldSurgery,
  progress: Progress,
}

export default function App() {
  const [place, setPlace] = useState('welcome')
  const [showSettings, setShowSettings] = useState(false)
  const { openPhone } = useApp()
  const Place = PLACES[place]

  const go = (next) => {
    stopSpeaking()
    openPhone(false)
    setPlace(next)
  }

  return (
    <div className="app">
      <PracticeBanner />
      <header className="top-bar no-print">
        <button className="brand" onClick={() => go('street')} aria-label="Practice Street: go to the high street">
          <span aria-hidden="true">🏘️</span> Practice Street
        </button>
        <button className="btn btn-small" onClick={() => setShowSettings(true)}>
          <span aria-hidden="true">Aa</span> Easier
        </button>
      </header>

      <main className="main">
        <Place key={place} go={go} />
      </main>

      {place !== 'welcome' && place !== 'street' && (
        <nav className="bottom-nav no-print">
          <button className="btn btn-secondary" onClick={() => go('street')}>
            <span aria-hidden="true">⬅️</span> Back to the street
          </button>
        </nav>
      )}

      <div className="no-print"><PracticePhone /></div>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
    </div>
  )
}
