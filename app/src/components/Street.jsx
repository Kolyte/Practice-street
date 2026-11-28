import Step from './Step.jsx'
import { LESSONS } from '../progress/lessons.js'
import { useApp } from '../AppState.jsx'

// The high street: tap a shop to practise.
const SHOPS = [
  { id: 'bank', name: 'Penny Bank', icon: '🪙', what: 'Open an account, passwords, codes, scam texts', lessons: ['signup', 'code', 'scamText', 'recover'], colour: 'bank' },
  { id: 'call', name: 'Phone Box', icon: '☎️', what: 'Game: spot the scam call', lessons: ['scamCall'], colour: 'phonebox' },
  { id: 'market', name: 'Corner Market', icon: '🛒', what: 'Shop safely and spot fake offers', lessons: ['market'], colour: 'market' },
  { id: 'surgery', name: 'Oakfield Surgery', icon: '🩺', what: 'Book a doctor’s appointment', lessons: [], colour: 'surgery', soon: true },
]

export default function Street({ go }) {
  const { done } = useApp()
  const stars = LESSONS.filter((l) => done.includes(l.id)).length

  return (
    <Step id="street" title="The high street">
      <p className="star-count">
        <span aria-hidden="true">⭐</span> You have {stars} of {LESSONS.length} stars
      </p>
      <div className="street">
        {SHOPS.map((shop) => {
          const got = shop.lessons.filter((l) => done.includes(l)).length
          const complete = shop.lessons.length > 0 && got === shop.lessons.length
          return (
            <button key={shop.id} className={`shop shop-${shop.colour}`} onClick={() => go(shop.id)}>
              <span className="awning" aria-hidden="true" />
              <span className="shop-icon" aria-hidden="true">{shop.icon}</span>
              <span className="shop-name">{shop.name}</span>
              <span className="shop-what">{shop.what}</span>
              {shop.soon && <span className="shop-status">Opening soon</span>}
              {complete && <span className="shop-status done">Finished <span aria-hidden="true">✅</span></span>}
              {!complete && got > 0 && <span className="shop-status">{got} of {shop.lessons.length} done</span>}
            </button>
          )
        })}
      </div>
      <button className="btn btn-secondary" onClick={() => go('progress')}>
        <span aria-hidden="true">🏅</span> My progress code and certificate
      </button>
    </Step>
  )
}
