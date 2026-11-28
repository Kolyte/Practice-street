import { useState } from 'react'
import { Coach } from './Penny.jsx'
import { narration } from '../content/narration.js'
import { speak } from './speak.js'
import { useApp } from '../AppState.jsx'
import Icon from './Icon.jsx'

// A box for typing the code from the practice phone. Wrong codes get a kind nudge.
export default function CodeEntry({ expected, onRight }) {
  const { openPhone, settings } = useApp()
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)

  const check = (e) => {
    e.preventDefault()
    if (value.replace(/\D/g, '') === expected) {
      onRight()
    } else {
      setWrong(true)
      if (settings.autoRead) speak('bankCodeWrong')
    }
  }

  return (
    <form onSubmit={check} className="form">
      <button type="button" className="btn btn-secondary" onClick={() => openPhone(true)}>
        <Icon name="phone" /> Look at the practice phone
      </button>
      <label htmlFor="code">Code from the practice phone</label>
      <input
        id="code"
        className="input input-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        onChange={(e) => { setValue(e.target.value); setWrong(false) }}
        placeholder="6 numbers"
      />
      {wrong && <Coach mood="thinking"><p>{narration.bankCodeWrong}</p></Coach>}
      <button className="btn btn-primary" disabled={!value.trim()}>Check code</button>
    </form>
  )
}

export const makeSixDigits = () => String(Math.floor(100000 + Math.random() * 900000))
export const spaced = (code) => `${code.slice(0, 3)} ${code.slice(3)}`
