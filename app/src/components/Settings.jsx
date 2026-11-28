import { useApp } from '../AppState.jsx'

// Make the app easier to see and hear. These choices are remembered on this phone.
export default function Settings({ onClose }) {
  const { settings, setSettings } = useApp()
  const toggle = (key) => setSettings((s) => ({ ...s, [key]: !s[key] }))
  const options = [
    ['bigText', 'Bigger text'],
    ['highContrast', 'High contrast colours'],
    ['autoRead', 'Read each step out loud'],
  ]
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-h" onClick={(e) => e.stopPropagation()}>
        <h2 id="settings-h">Make it easier</h2>
        {options.map(([key, label]) => (
          <button key={key} type="button" className="toggle" role="switch" aria-checked={settings[key]} onClick={() => toggle(key)}>
            <span>{label}</span>
            <span className="toggle-pill" aria-hidden="true"><span /></span>
          </button>
        ))}
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>Done</button>
      </div>
    </div>
  )
}
