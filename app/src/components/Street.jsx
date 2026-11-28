import Step from './Step.jsx'
import Icon from './Icon.jsx'
import StampCard from './StampCard.jsx'
import JoinWorkshop from '../tutor/JoinWorkshop.jsx'
import { useApp } from '../AppState.jsx'

// The high street: tap a shop front to practise.
const SHOPS = [
  { id: 'bank', name: 'Penny Bank', icon: 'coin', what: 'Accounts, passwords, codes and scam texts', lessons: ['signup', 'code', 'scamText', 'recover'] },
  { id: 'call', name: 'Phone Box', icon: 'handset', what: 'Game: spot the scam call', lessons: ['scamCall'] },
  { id: 'market', name: 'Corner Market', icon: 'basket', what: 'Shop safely and spot fake offers', lessons: ['market'] },
  { id: 'surgery', name: 'Oakfield Surgery', icon: 'cross', what: 'Book a doctor’s appointment', lessons: [], soon: true },
]

export default function Street({ go }) {
  const { done } = useApp()

  return (
    <Step id="street" title="The high street">
      <StampCard onClick={() => go('progress')} />
      <div className="street">
        {SHOPS.map((shop) => {
          const got = shop.lessons.filter((l) => done.includes(l)).length
          const complete = shop.lessons.length > 0 && got === shop.lessons.length
          return (
            <button key={shop.id} className={`shop shop-${shop.id}`} onClick={() => go(shop.id)}>
              <span className="fascia">{shop.name}</span>
              <span className="frontage" aria-hidden="true">
                <span className="shop-window"><Icon name={shop.icon} size="2em" /></span>
                <span className="shop-door" />
              </span>
              <span className="shop-what">{shop.what}</span>
              {shop.soon && <span className="shop-status">Opening soon</span>}
              {complete && <span className="shop-status done"><Icon name="check" size="1em" /> Finished</span>}
              {!complete && got > 0 && <span className="shop-status">{got} of {shop.lessons.length} done</span>}
            </button>
          )
        })}
      </div>
      <div className="pavement" aria-hidden="true" />
      <JoinWorkshop />
    </Step>
  )
}
