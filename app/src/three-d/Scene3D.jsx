import { useEffect, useRef, useState } from 'react'
import { createRenderer, mat4 } from './gl.js'
import { useApp } from '../AppState.jsx'

// Draws one of the 3D scenes (see scenes.js) on a <canvas>.
//
// Made to be kind to older phones and to people who find motion difficult:
// - it only draws while it's on screen and the tab is open
// - "Fewer animations" (or the phone's reduce-motion setting) shows a still picture
// - High contrast hides it: the shapes are decoration, not information
// - if the phone can't do 3D, it shows `fallback` (or nothing)

const reduceMotionQuery = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null

// onPick(id): the scene can be tapped. Tapping a building (or its name tag)
// glides the camera to it, then calls onPick with the building's id.
export default function Scene3D({ scene, options, className = '', fallback = null, still: alwaysStill = false, onFinish, onPick }) {
  const { settings } = useApp()
  const canvas = useRef(null)
  const [failed, setFailed] = useState(false)
  const [labels, setLabels] = useState([]) // name tags the scene wants on top
  const tags = useRef([])
  const replaceTags = useRef(null)
  const pickRef = useRef(null) // set inside the effect: pick(id)
  const [entering, setEntering] = useState(false)
  const [hover, setHover] = useState(null)
  const onPickRef = useRef(onPick)
  onPickRef.current = onPick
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
      setLabels(world.labels ?? [])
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

    // Put each name tag over the right spot in the picture
    const placeTags = () => {
      if (!world.labels?.length) return
      const w = el.clientWidth, h = el.clientHeight
      const cam = world.camera
      const vp = mat4.multiply(mat4.perspective(cam.fov ?? 0.6, w / Math.max(h, 1), 0.1, 100), mat4.lookAt(cam.eye, cam.target))
      // Work out where each tag wants to go
      const spots = world.labels.map((label, i) => {
        const tag = tags.current[i]
        if (!tag) return null
        tag.textContent = `${label.done ? '✓ ' : ''}${w < 520 ? label.short : label.text}${label.soon ? ' · soon' : ''}`
        const [x, y, z] = label.at
        const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12]
        const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13]
        const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]
        return { tag, x: ((cx / cw) * 0.5 + 0.5) * w, y: (0.5 - (cy / cw) * 0.5) * h, width: tag.offsetWidth, height: tag.offsetHeight, lift: 0 }
      })
      // If two tags would overlap, lift the later one above the other
      const placed = []
      for (const spot of spots.filter(Boolean).sort((a, b) => a.x - b.x)) {
        for (let tries = 0; tries < 4; tries++) {
          const top = spot.y - spot.lift - spot.height
          const clash = placed.find((o) => Math.abs(o.x - spot.x) < (o.width + spot.width) / 2 + 4
            && top < o.y - o.lift && top + spot.height > o.y - o.lift - o.height)
          if (!clash) break
          spot.lift = spot.y - (clash.y - clash.lift - clash.height) + 4
        }
        placed.push(spot)
        spot.tag.style.setProperty('--lift', `${spot.lift}px`)
        spot.tag.style.transform = `translate(${spot.x}px, ${spot.y - spot.lift}px) translate(-50%, -100%)`
      }
    }

    replaceTags.current = placeTags

    // Which building is under this point on the picture? (screen boxes around each hotspot)
    const hitTest = (clientX, clientY) => {
      if (!world.hotspots) return null
      const box = el.getBoundingClientRect()
      const px = clientX - box.left, py = clientY - box.top
      const w = el.clientWidth, h = el.clientHeight
      const cam = world.camera
      const vp = mat4.multiply(mat4.perspective(cam.fov ?? 0.6, w / Math.max(h, 1), 0.1, 100), mat4.lookAt(cam.eye, cam.target))
      let best = null
      for (const spot of world.hotspots) {
        const [x0, y0, z0, x1, y1, z1] = spot.box
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
          const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]
          const sx = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw * 0.5 + 0.5) * w
          const sy = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw * 0.5) * h
          minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy)
        }
        if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
          const area = (maxX - minX) * (maxY - minY)
          if (!best || area < best.area) best = { id: spot.id, area }
        }
      }
      return best?.id ?? null
    }

    // Walk in: glide to the door (unless pictures are still), then open the shop
    let leaving = false
    pickRef.current = (id) => {
      if (leaving || !id) return
      leaving = true
      if (still || !world.flyTo) return onPickRef.current?.(id)
      world.flyTo(id)
      setEntering(true)
      wake()
      setTimeout(() => onPickRef.current?.(id), 1150)
    }
    const onClick = (e) => pickRef.current(hitTest(e.clientX, e.clientY))
    const onMove = (e) => setHover(hitTest(e.clientX, e.clientY))
    const onOut = () => setHover(null)
    if (world.hotspots && onPickRef.current) {
      el.addEventListener('click', onClick)
      el.addEventListener('pointermove', onMove)
      el.addEventListener('pointerleave', onOut)
    }

    const draw = (t) => {
      pointer.x += (target.x - pointer.x) * 0.06
      pointer.y += (target.y - pointer.y) * 0.06
      const keepGoing = world.update(t, pointer, el.width / Math.max(el.height, 1))
      renderer.render(world.meshes, world.camera, world.light, world.studio)
      placeTags()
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
      el.removeEventListener('click', onClick)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onOut)
      renderer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, optionsKey, still, hidden, failed, settings.theme])

  // When the tags first appear, nudge the picture so they're placed straight away
  useEffect(() => { if (labels.length) replaceTags.current?.() }, [labels])

  if (hidden) return null
  if (failed) return fallback
  // The same structure every time, so the canvas the 3D draws on is never swapped out.
  // A new canvas (new key) only when the look changes, because a used one can't be reused.
  // The tags' words are set by placeTags(), not by React.
  return (
    <div className={`scene-wrap ${className} ${onPick ? 'is-pickable' : ''} ${hover ? 'is-hovering' : ''} ${entering ? 'is-entering' : ''}`}>
      <canvas key={`${settings.theme}-${still}-${optionsKey}`} ref={canvas} className="scene-3d" aria-hidden="true" />
      {labels.map((label, i) => (
        <span
          key={label.text}
          ref={(el) => { tags.current[i] = el }}
          className={`scene-tag ${label.done ? 'is-done' : ''} ${hover === label.id ? 'is-hover' : ''}`}
          style={{ '--dot': label.colour }}
          aria-hidden="true"
          onClick={onPick ? () => pickRef.current?.(label.id) : undefined}
          onPointerEnter={onPick ? () => setHover(label.id) : undefined}
          onPointerLeave={onPick ? () => setHover(null) : undefined}
        />
      ))}
    </div>
  )
}
