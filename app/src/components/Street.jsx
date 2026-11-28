import Step from './Step.jsx'
import Icon from './Icon.jsx'
import StampCard from './StampCard.jsx'
import JoinWorkshop from '../tutor/JoinWorkshop.jsx'
import { useApp } from '../AppState.jsx'
import { EXAMPLES } from '../content/examples.js'
import Scene3D from '../three-d/Scene3D.jsx'
import { streetScene } from '../three-d/scenes.js'

// The high street: tap a shop front to practise.
const SHOPS = [
  { id: 'bank', name: 'Penny Bank', icon: 'coin', what: 'Accounts, passwords, codes and scam texts', lessons: ['signup', 'code', 'scamText', 'recover'] },
  { id: 'call', name: 'Phone Box', icon: 'handset', what: 'Game: spot the scam call', lessons: ['scamCall'] },
  { id: 'market', name: 'Corner Market', icon: 'basket', what: 'Shop safely and spot fake offers', lessons: ['market'] },
  { id: 'housing', name: 'Ivy Lane Lettings', icon: 'home', what: 'Rent a home safely and spot rental scams', lessons: ['housing'] },
  { id: 'surgery', name: 'Oakfield Surgery', icon: 'cross', what: 'Book a doctor’s appointment', lessons: [], soon: true },
]

export default function Street({ go }) {
  const { done } = useApp()
  // How far along each shop is, so the 3D street can show it (lights on, gold plaque)
  const progress = Object.fromEntries(SHOPS.map((shop) => {
    const got = shop.lessons.filter((l) => done.includes(l)).length
    return [shop.id, shop.soon ? 'soon' : got === 0 ? 'none' : got === shop.lessons.length ? 'done' : 'started']
  }))

  return (
    <Step id="street" title="The high street">
      {/* The 3D street: tap a building to walk in. The list below does the same job for
          screen readers and anyone who prefers it. */}
      <div className="scene-panel" aria-hidden="true">
        <Scene3D scene={streetScene} options={{ progress }} className="scene-street" onPick={go} />
        <p className="scene-hint"><Icon name="arrow" size="1em" /> Tap a building to go in</p>
      </div>
      <StampCard onClick={() => go('progress')} />
      <h3 className="list-label" id="shops-label">Shops</h3>
      <ul className="street" aria-labelledby="shops-label">
        {SHOPS.map((shop) => {
          const got = shop.lessons.filter((l) => done.includes(l)).length
          const complete = shop.lessons.length > 0 && got === shop.lessons.length
          return (
            <li key={shop.id}>
              <button className={`shop shop-${shop.id}`} onClick={() => go(shop.id)}>
                <span className="shop-icon" aria-hidden="true"><Icon name={shop.icon} size="1.4em" /></span>
                <span className="shop-text">
                  <span className="shop-name">{shop.name}</span>
                  <span className="shop-what">{shop.what}</span>
                  {shop.soon && <span className="shop-status">Opening soon</span>}
                  {complete && <span className="shop-status done"><Icon name="check" size="1em" /> Finished</span>}
                  {!complete && got > 0 && <span className="shop-status">{got} of {shop.lessons.length} done</span>}
                </span>
                <span className="shop-go" aria-hidden="true"><Icon name="chevron" /></span>
              </button>
            </li>
          )
        })}
      </ul>
      <h3 className="list-label" id="practise-label">More practice</h3>
      <ul className="street" aria-labelledby="practise-label">
        <li>
          <button className="shop shop-practise" onClick={() => go('practise')}>
            <span className="shop-icon" aria-hidden="true"><Icon name="dice" size="1.4em" /></span>
            <span className="shop-text">
              <span className="shop-name">Practise more</span>
              <span className="shop-what">{EXAMPLES.length} extra texts, emails, posts and offers. Real or scam?</span>
            </span>
            <span className="shop-go" aria-hidden="true"><Icon name="chevron" /></span>
          </button>
        </li>
      </ul>
      <JoinWorkshop />
    </Step>
  )
}
