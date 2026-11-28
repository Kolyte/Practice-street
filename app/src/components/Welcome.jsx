import { useState } from 'react'
import Step from './Step.jsx'
import { Coach } from './Penny.jsx'
import { readCode } from '../progress/wordCode.js'
import { useApp } from '../AppState.jsx'
import Scene3D from '../three-d/Scene3D.jsx'
import { heroScene } from '../three-d/scenes.js'

export default function Welcome({ go }) {
  const { setDone } = useApp()
  const [haveCode, setHaveCode] = useState(false)
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState(false)

  const load = (e) => {
    e.preventDefault()
    const lessons = readCode(code)
    if (!lessons) return setProblem(true)
    setDone(lessons)
    go('street')
  }

  return (
    <Step id="welcome" title="Welcome to Practice Street" mood="cheer">
      <div className="hero">
        <Scene3D scene={heroScene} className="scene-hero" />
        <p className="slogan">Make your mistakes on Practice Street, not on your real bank.</p>
        <p className="hero-sub">Every shop here is pretend. Nothing is real, and you can't lose any money.</p>
      </div>
      <button className="btn btn-primary btn-huge" onClick={() => go('street')}>Let's start</button>

      {!haveCode ? (
        <button className="btn btn-secondary" onClick={() => setHaveCode(true)}>I have a progress code</button>
      ) : (
        <form className="form" onSubmit={load}>
          <label htmlFor="resume">Your progress code</label>
          <input id="resume" className="input" value={code} autoComplete="off" autoCapitalize="none"
            onChange={(e) => { setCode(e.target.value); setProblem(false) }} placeholder="e.g. blue-otter-42" />
          {problem && <Coach mood="thinking"><p>Hmm, that code doesn't look quite right. Check the spelling and try again.</p></Coach>}
          <button className="btn btn-primary" disabled={!code.trim()}>Carry on</button>
        </form>
      )}

      <p className="tutor-link">
        <button className="link-btn" onClick={() => go('tutor')}>I'm a tutor or volunteer</button>
      </p>
    </Step>
  )
}
