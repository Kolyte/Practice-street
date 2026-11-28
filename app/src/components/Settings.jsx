import { DEFAULT_SETTINGS, useApp } from '../AppState.jsx'
import { canListen } from './listen.js'

// "Make it easier": text size, colours, font and spacing.
// Choices are remembered on this phone.
const GROUPS = [
  { key: 'textSize', label: 'Text size', options: [['s', 'Small'], ['m', 'Standard'], ['l', 'Large'], ['xl', 'Extra large']] },
  { key: 'theme', label: 'Colours', options: [['paper', 'Light'], ['dark', 'Dark'], ['contrast', 'High contrast']] },
  { key: 'font', label: 'Lettering', options: [['clear', 'Standard'], ['classic', 'Classic'], ['dyslexic', 'Dyslexia friendly']] },
  { key: 'spacing', label: 'Line spacing', options: [['normal', 'Normal'], ['roomy', 'Roomy']] },
  { key: 'voiceSpeed', label: 'Voice speed', options: [['slow', 'Slow'], ['relaxed', 'Relaxed'], ['normal', 'Normal']] },
]
const SWITCHES = [
  ['autoRead', 'Read each step out loud'],
  ['calm', 'Fewer animations'],
  // Only on phones and browsers that can listen. Percy's ElevenLabs agent, or the
  // phone's own Google or Apple speech recognition, understands what's said.
  ...(canListen() || navigator.mediaDevices?.getUserMedia ? [['voice', 'Answer Percy by talking (your voice goes to ElevenLabs, Google or Apple to understand you)']] : []),
]

export default function Settings({ onClose }) {
  const { settings, setSettings } = useApp()
  const set = (key, value) => setSettings((s) => ({ ...s, [key]: value }))

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-h" onClick={(e) => e.stopPropagation()}>
        <h2 id="settings-h">Make it easier</h2>
        <p className="small">Change how Practice Street looks and sounds. You can change these any time.</p>

        {GROUPS.map((g) => (
          <fieldset key={g.key} className="segmented">
            <legend>{g.label}</legend>
            <div className="segments">
              {g.options.map(([value, label]) => (
                <label key={value} className={`segment seg-${g.key}-${value}`}>
                  <input type="radio" name={g.key} value={value} checked={settings[g.key] === value} onChange={() => set(g.key, value)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {SWITCHES.map(([key, label]) => (
          <button key={key} type="button" className="toggle" role="switch" aria-checked={settings[key] === true} onClick={() => set(key, settings[key] !== true)}>
            <span>{label}</span>
            <span className="toggle-pill" aria-hidden="true"><span /></span>
          </button>
        ))}

        <div className="sheet-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setSettings(DEFAULT_SETTINGS)}>Reset</button>
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  )
}
