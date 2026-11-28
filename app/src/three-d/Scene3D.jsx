import { useEffect, useRef, useState } from 'react'
import { createRenderer } from './gl.js'
import { useApp } from '../AppState.jsx'

// Draws one of the 3D scenes (see scenes.js) on a <canvas>.
//
// Made to be kind to older phones and to people who find motion difficult:
// - it only draws while it's on screen and the tab is open
// - "Fewer animations" (or the phone's reduce-motion setting) shows a still picture
// - High contrast hides it: the shapes are decoration, not information
// - if the phone can't do 3D, it shows `fallback` (or nothing)

const reduceMotionQuery = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null

export default function Scene3D({ scene, options, className = '', fallback = null, still: alwaysStill = false, onFinish }) {
  const { settings } = useApp()
  const canvas = useRef(null)
  const [failed, setFailed] = useState(false)
  const still = alwaysStill || settings.calm || reduceMotionQuery?.matches
  const hidden = settings.theme === 'contrast'
  const optionsKey = JSON.stringify(options ?? null)

  useEffect(() => {
    if (hidden || failed || !canvas.current) return
    const el = canvas.current
    let renderer
    let world
    try {
      renderer = createRenderer(el)
      if (!renderer) throw new Error('No WebGL on this device')
      const styles = getComputedStyle(document.documentElement)
      const css = (name) => styles.getPropertyValue(name).trim() || '#888888'
      world = scene(renderer, css, options)
    } catch (err) {
      console.warn('Practice Street: 3D picture turned off.', err)
      setFailed(true)
      return
    }

    let frame = 0
    let visible = true
    let running = true
    const start = performance.now()
    const pointer = { x: 0, y: 0 }
    const target = { x: 0, y: 0 }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const { width, height } = el.getBoundingClientRect()
      el.width = Math.max(1, Math.round(width * dpr))
      el.height = Math.max(1, Math.round(height * dpr))
    }

    const draw = (t) => {
      pointer.x += (target.x - pointer.x) * 0.06
      pointer.y += (target.y - pointer.y) * 0.06
      const keepGoing = world.update(t, pointer, el.width / Math.max(el.height, 1))
      renderer.render(world.meshes, world.camera, world.light, world.studio)
      return keepGoing
    }

    const loop = () => {
      frame = 0
      if (!running || !visible || document.hidden) return
      const keepGoing = draw((performance.now() - start) / 1000)
      if (keepGoing === false) {
        running = false
        onFinish?.()
        return
      }
      frame = requestAnimationFrame(loop)
    }
    const wake = () => { if (!still && running && !frame) frame = requestAnimationFrame(loop) }

    resize()
    if (still) draw(2.2) // one calm picture
    else wake()

    const sizes = new ResizeObserver(() => { resize(); if (still) draw(2.2) })
    sizes.observe(el)
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake() })
    seen.observe(el)
    const onVisibility = () => wake()
    document.addEventListener('visibilitychange', onVisibility)
    const onPointer = (e) => {
      const box = el.getBoundingClientRect()
      target.x = Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width) * 2 - 1))
      target.y = Math.max(-1, Math.min(1, ((e.clientY - box.top) / box.height) * 2 - 1))
    }
    if (!still) window.addEventListener('pointermove', onPointer, { passive: true })
    const onLost = (e) => { e.preventDefault(); running = false; setFailed(true) }
    el.addEventListener('webglcontextlost', onLost)

    return () => {
      running = false
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
      el.removeEventListener('webglcontextlost', onLost)
      renderer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, optionsKey, still, hidden, failed, settings.theme])

  if (hidden) return null
  if (failed) return fallback
  // A new canvas each time the look changes, because a used one can't be reused
  return <canvas key={`${settings.theme}-${still}-${optionsKey}`} ref={canvas} className={`scene-3d ${className}`} aria-hidden="true" />
}
