// The 3D scenes. Each one builds its meshes once, then update() moves them
// a little every frame. update() returns false when there's nothing left to
// animate (the celebration coins), so the loop can stop.
//
// css('--c-bank') reads a colour from app.css, so the scenes follow the
// Light and Dark themes.

import { box, cylinder, disc, mat4, merge, prism, rgb, shift, sphere, torus, turnX } from './gl.js'

const lighten = ([r, g, b], amount) => [r + (1 - r) * amount, g + (1 - g) * amount, b + (1 - b) * amount]
const darken = ([r, g, b], amount) => [r * (1 - amount), g * (1 - amount), b * (1 - amount)]

// A coin standing on its edge, facing the camera: a disc, a raised rim and a raised middle
function coinShape(r = 0.5, thick = 0.1) {
  return turnX(merge([
    cylinder(r * 0.9, thick, 40),
    torus(r * 0.9, thick * 0.6, 40, 8),
    cylinder(r * 0.55, thick * 1.5, 32),
  ]))
}

/* ---------- The high street ---------- */

export function streetScene(r, css) {
  const meshes = []
  const add = (shape, color, local, extra = {}) => {
    const mesh = { geometry: r.upload(shape), color, local, model: local, ...extra }
    meshes.push(mesh)
    return mesh
  }
  const at = (x, y, z, ry = 0, s = 1) => mat4.compose([x, y, z], [0, ry, 0], s)

  const ground = rgb(css('--surface'))
  const kerb = rgb(css('--surface-2'))
  const white = [0.97, 0.97, 0.98]
  const glass = [0.72, 0.84, 0.95]
  const gold = rgb('#ffcc33')
  const unit = { box: r.upload(box(1, 1, 1)) }
  const block = (x, y, z, w, h, d, color, extra) => {
    const mesh = { geometry: unit.box, color, local: null, model: null, size: [w, h, d], pos: [x, y, z], ...extra }
    meshes.push(mesh)
    return mesh
  }

  // The pavement and road
  add(box(8.4, 0.24, 3.6, { bevel: 0.08 }), ground, at(0, -0.12, 0))
  add(box(8.4, 0.02, 0.9), kerb, at(0, 0.01, 1.25))
  for (let i = -3; i <= 3; i++) block(i * 1.15, 0.025, 1.25, 0.5, 0.02, 0.08, white)

  // Shops: x, width, height, colour, style
  const shops = [
    { x: -2.85, w: 1.7, h: 1.7, c: rgb(css('--c-bank')), kind: 'bank' },
    { x: -1.05, w: 0.8, h: 1.75, c: rgb(css('--c-call')), kind: 'box' },
    { x: 0.75, w: 1.6, h: 1.4, c: rgb(css('--c-market')), kind: 'market' },
    { x: 2.75, w: 1.7, h: 1.85, c: rgb(css('--c-surgery')), kind: 'surgery' },
  ]

  for (const s of shops) {
    add(disc(1, 32), null, mat4.compose([s.x, 0.005, 0.05], [0, 0, 0], 1), { shadow: true, opacity: 0.16, size: [s.w * 0.75, 1, 1] })
    if (s.kind === 'box') {
      // A red British phone box: body, roof, glass panes and a little sign
      block(s.x, s.h / 2, -0.1, s.w, s.h, s.w, s.c)
      block(s.x, s.h + 0.06, -0.1, s.w + 0.1, 0.12, s.w + 0.1, darken(s.c, 0.1))
      add(shift(turnX(cylinder(0.42, 0.9, 24), 0), [0, 0, 0]), darken(s.c, 0.05), mat4.compose([s.x, s.h + 0.12, -0.1], [0, 0, Math.PI / 2], 1), { size: null })
      block(s.x, s.h - 0.14, s.w / 2 - 0.08, s.w - 0.16, 0.14, 0.03, white)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
          block(s.x - 0.16 + col * 0.32, 0.55 + row * 0.33, s.w / 2 - 0.08, 0.26, 0.26, 0.03, glass)
        }
      }
      continue
    }
    const body = lighten(s.c, 0.82)
    block(s.x, s.h / 2, -0.25, s.w, s.h, 1.2, body)
    // roof
    add(prism(s.w + 0.16, 0.42, 1.36), s.c, at(s.x, s.h, -0.25))
    // shop sign across the front
    block(s.x, s.h - 0.28, 0.37, s.w - 0.1, 0.3, 0.06, s.c)
    // door and windows
    block(s.x + s.w * 0.24, 0.42, 0.36, 0.36, 0.84, 0.04, darken(s.c, 0.25))
    block(s.x - s.w * 0.17, 0.62, 0.36, s.w * 0.42, 0.56, 0.04, glass)
    block(s.x - s.w * 0.17, 0.62, 0.38, 0.03, 0.56, 0.02, white)
    // upstairs windows
    if (s.h > 1.5) {
      block(s.x - s.w * 0.22, s.h - 0.66, 0.36, 0.34, 0.26, 0.04, glass)
      block(s.x + s.w * 0.22, s.h - 0.66, 0.36, 0.34, 0.26, 0.04, glass)
    }
    if (s.kind === 'market') {
      // striped awning
      for (let i = 0; i < 6; i++) {
        const w = (s.w - 0.1) / 6
        const m = block(s.x - (s.w - 0.1) / 2 + w * (i + 0.5), 1.06, 0.55, w, 0.05, 0.42, i % 2 ? white : s.c)
        m.tilt = 0.35
      }
    }
    if (s.kind === 'surgery') {
      // a white cross on a round sign
      add(coinShape(0.24, 0.06), white, mat4.compose([s.x + s.w * 0.24, 1.18, 0.42], [0, 0, 0], 1))
      block(s.x + s.w * 0.24, 1.18, 0.47, 0.22, 0.06, 0.02, s.c)
      block(s.x + s.w * 0.24, 1.18, 0.47, 0.06, 0.22, 0.02, s.c)
    }
  }

  // A lamppost and a round tree
  add(cylinder(0.04, 1.5, 12), rgb(css('--ink')), at(-1.95, 0.75, 0.9))
  add(sphere(0.12, 14, 10), gold, at(-1.95, 1.55, 0.9), { shine: 0.8 })
  add(cylinder(0.06, 0.6, 10), [0.45, 0.32, 0.22], at(1.85, 0.3, 0.95))
  add(sphere(0.38, 18, 12), [0.32, 0.66, 0.42], at(1.85, 0.85, 0.95))
  add(disc(1), null, at(1.85, 0.006, 0.95, 0, 0.45), { shadow: true, opacity: 0.18 })

  // Penny's coin, spinning above the bank
  const coin = add(coinShape(0.36, 0.08), gold, null, { shine: 0.9 })
  const coinShadow = add(disc(1), null, null, { shadow: true, opacity: 0.2 })

  // Bake the simple blocks' sizes into their model matrices
  for (const m of meshes) {
    if (m.pos) {
      const [w, h, d] = m.size
      const rot = mat4.compose(m.pos, [m.tilt ?? 0, 0, 0], 1)
      const scale = new Float32Array([w, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, 0, 0, 0, 1])
      m.local = mat4.multiply(rot, scale)
    } else if (m.shadow && m.size) {
      const scale = new Float32Array([m.size[0], 0, 0, 0, 0, 1, 0, 0, 0, 0, m.size[0] * 0.75, 0, 0, 0, 0, 1])
      m.local = mat4.multiply(m.local, scale)
    }
    m.model = m.local
  }

  const camera = { eye: [0, 5, 11], target: [0, 1, 0], fov: 0.5 }

  return {
    meshes,
    camera,
    light: [0.5, 1, 0.9],
    update(t, pointer, aspect) {
      const swing = Math.sin(t * 0.25) * 0.2 + pointer.x * 0.22
      // Stand just far enough back for the whole street (8.4 wide) to fit the picture
      const fit = (8.4 / (2 * Math.tan(camera.fov / 2) * aspect)) * 1.1
      const dist = Math.min(13, Math.max(8.5, fit))
      camera.eye = [Math.sin(swing) * dist, 4.6 - pointer.y * 0.8, Math.cos(swing) * dist]
      const bob = Math.sin(t * 1.6) * 0.08
      coin.model = mat4.compose([-2.85, 2.55 + bob, -0.25], [0, t * 1.4, 0], 1)
      coinShadow.model = mat4.compose([-2.85, 0.006, -0.25], [0, 0, 0], 0.35 - bob * 0.5)
      return true
    },
  }
}

/* ---------- Welcome: things that float ---------- */

export function heroScene(r) {
  const meshes = []
  const gold = rgb('#ffcc33')
  const white = [0.98, 0.98, 1]
  const add = (shape, color, extra = {}) => {
    const mesh = { geometry: r.upload(shape), color, model: mat4.identity(), ...extra }
    meshes.push(mesh)
    return mesh
  }

  // Each object: a list of meshes that move together
  const coin = [add(coinShape(0.62, 0.14), gold, { shine: 1 })]
  const lock = [
    add(box(0.95, 0.78, 0.42, { bevel: 0.08 }), white, { shine: 0.5 }),
    add(shift(torus(0.3, 0.075, 24, 10, Math.PI), [0, 0, 0]), [0.82, 0.85, 0.92], { shine: 0.9, turn: [Math.PI / 2, 0, Math.PI] , offset: [0, 0.38, 0] }),
    add(cylinder(0.08, 0.1, 16), [0.2, 0.25, 0.4], { turn: [Math.PI / 2, 0, 0], offset: [0, -0.02, 0.22] }),
  ]
  const phone = [
    add(box(0.7, 1.32, 0.12, { bevel: 0.05 }), [0.1, 0.1, 0.12], { shine: 0.8 }),
    add(box(0.6, 1.12, 0.02), [0.55, 0.75, 1], { offset: [0, 0.02, 0.065] }),
    add(box(0.42, 0.14, 0.02), white, { offset: [0, 0.3, 0.08] }),
    add(box(0.32, 0.14, 0.02), [0.35, 0.85, 0.6], { offset: [-0.05, 0.08, 0.08] }),
  ]
  const bits = [
    add(sphere(0.16), [1, 0.55, 0.45]),
    add(sphere(0.11), white),
    add(box(0.22, 0.22, 0.22, { bevel: 0.04 }), gold),
    add(sphere(0.09), [0.6, 0.9, 0.75]),
  ]

  const groups = [
    { parts: coin, pos: [-2.1, 0.15, 0], spin: 0.9, phase: 0 },
    { parts: lock, pos: [0, -0.05, 0.3], spin: 0.45, phase: 1.7, tilt: 0.25 },
    { parts: phone, pos: [2.05, 0.1, 0], spin: 0.5, phase: 3.1, tilt: -0.2 },
  ]
  const floaters = [
    { mesh: bits[0], pos: [-1, 0.95, -0.6], phase: 0.4 },
    { mesh: bits[1], pos: [1.05, -0.85, 0.2], phase: 2.2 },
    { mesh: bits[2], pos: [-1.15, -0.9, 0.4], phase: 1.1 },
    { mesh: bits[3], pos: [1.1, 1, -0.3], phase: 2.9 },
  ]

  const camera = { eye: [0, 0, 6.3], target: [0, 0, 0], fov: 0.55 }

  return {
    meshes,
    camera,
    light: [0.4, 1, 1],
    update(t, pointer) {
      camera.eye = [pointer.x * 1.1, -pointer.y * 0.7, 6.3]
      for (const g of groups) {
        const y = g.pos[1] + Math.sin(t * 1.3 + g.phase) * 0.14
        const base = mat4.compose([g.pos[0], y, g.pos[2]], [g.tilt ?? 0, Math.sin(t * g.spin + g.phase) * 0.7, 0], 1)
        for (const p of g.parts) {
          const local = mat4.compose(p.offset ?? [0, 0, 0], p.turn ?? [0, 0, 0], 1)
          p.model = mat4.multiply(base, local)
        }
      }
      for (const f of floaters) {
        const y = f.pos[1] + Math.sin(t * 1.7 + f.phase) * 0.12
        f.mesh.model = mat4.compose([f.pos[0], y, f.pos[2]], [t * 0.8 + f.phase, t * 0.6, 0], 1)
      }
      return true
    },
  }
}

/* ---------- Progress card: a stack of coins, one per lesson done ---------- */

export function coinStackScene(r, css, { done = 0, total = 6 } = {}) {
  const shape = r.upload(cylinder(0.5, 0.12, 36))
  const rim = r.upload(torus(0.5, 0.035, 36, 6))
  const gold = rgb('#ffcc33')
  const meshes = []
  const coins = []
  for (let i = 0; i < total; i++) {
    const got = i < done
    const body = { geometry: shape, color: got ? gold : [1, 1, 1], opacity: got ? 1 : 0.22, shine: got ? 0.9 : 0, model: null }
    const edge = { geometry: rim, color: got ? darken(gold, 0.12) : [1, 1, 1], opacity: got ? 1 : 0.22, model: null }
    meshes.push(body, edge)
    coins.push({ body, edge, i, wobble: ((i * 37) % 10) / 10 })
  }
  const camera = { eye: [0, 1.35, 3.1], target: [0, 0.5, 0], fov: 0.62 }
  return {
    meshes,
    camera,
    light: [0.6, 1, 0.8],
    update(t) {
      for (const c of coins) {
        const y = c.i * 0.15
        const x = Math.sin(c.i * 2.1) * 0.06
        const m = mat4.compose([x, y, 0], [0, t * 0.6 + c.wobble, 0], 1)
        c.body.model = m
        c.edge.model = m
      }
      return true
    },
  }
}

/* ---------- Celebration: coins rain down ---------- */

export function coinRainScene(r) {
  const geometry = r.upload(coinShape(0.32, 0.07))
  const gold = rgb('#ffcc33')
  const colours = [gold, gold, lighten(gold, 0.25), rgb('#ff6b3d'), rgb('#0a5cff'), rgb('#3ccf8e')]
  const camera = { eye: [0, 0, 14], target: [0, 0, 0], fov: 0.7 }
  const coins = Array.from({ length: 26 }, (_, i) => ({
    mesh: { geometry, color: colours[i % colours.length], shine: 0.9, model: mat4.identity(), hidden: true },
    x: (((i * 53) % 100) / 100 - 0.5) * 2,
    delay: ((i * 37) % 10) * 0.06,
    speed: 0.8 + ((i * 29) % 10) / 20,
    spin: [((i * 13) % 7) - 3, ((i * 7) % 9) - 4],
  }))
  return {
    meshes: coins.map((c) => c.mesh),
    camera,
    light: [0.3, 1, 1],
    update(t, _pointer, aspect) {
      const halfH = Math.tan(camera.fov / 2) * 14
      const halfW = halfH * aspect
      let busy = false
      for (const c of coins) {
        const life = t - c.delay
        if (life < 0) { busy = true; continue }
        const y = halfH + 1 - (life * 5 + life * life * 6) * c.speed
        c.mesh.hidden = y < -halfH - 1
        if (!c.mesh.hidden) busy = true
        c.mesh.model = mat4.compose([c.x * halfW * 0.92, y, 0], [life * c.spin[0], life * c.spin[1], 0], 1)
      }
      return busy
    },
  }
}
