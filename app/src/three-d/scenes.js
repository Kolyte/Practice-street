// The 3D scenes. Each one builds its meshes once, then update() moves them a
// little every frame. update() returns false when there's nothing left to
// animate (the celebration coins), so the loop can stop.
//
// The look is a product photo for a bank: real gold and silver, a premium
// card, a security shield, and the high street as a white architect's model
// with coloured details. css('--c-bank') reads a colour from app.css.

import {
  box, cylinder, disc, extrude, mat4, merge, prism, reededCylinder, rgb, shift, slab, sphere, torus, turnX, turnZ,
} from './gl.js'

/* ---------- Materials ---------- */

const GOLD = { color: rgb('#f3c24f'), metal: 1, rough: 0.26 }
const SILVER = { color: rgb('#dfe3ea'), metal: 1, rough: 0.24 }
const STONE = { color: rgb('#e2dccf'), metal: 0, rough: 0.8 }
const STONE_DARK = { color: rgb('#bdb6aa'), metal: 0, rough: 0.85 }
const GLASS = { color: rgb('#1f2b38'), metal: 0, rough: 0.07 }
const IRON = { color: rgb('#2b2f36'), metal: 0.8, rough: 0.4 }
const LEAF = { color: rgb('#6f9a6c'), metal: 0, rough: 0.85 }
const paint = (hex, rough = 0.35) => ({ color: rgb(hex), metal: 0, rough })

// The studio light for scenes that sit on the blue panels
const BLUE_STUDIO = { top: rgb('#e4eaff'), horizon: rgb('#6f8bff'), ground: rgb('#262b5e'), exposure: 1.0 }

/* ---------- Shapes ---------- */

// A coin lying flat (axis y): milled edge, raised rim, raised centre and a ring
function coinShape(r = 0.5, thick = 0.09) {
  return merge([
    reededCylinder(r, thick, 70),
    cylinder(r * 0.995, thick, 48),
    shift(torus(r * 0.86, thick * 0.28, 48, 8), [0, thick / 2, 0]),
    shift(torus(r * 0.86, thick * 0.28, 48, 8), [0, -thick / 2, 0]),
    cylinder(r * 0.52, thick * 1.35, 40),
    shift(torus(r * 0.52, thick * 0.12, 40, 6), [0, thick * 0.67, 0]),
    shift(torus(r * 0.52, thick * 0.12, 40, 6), [0, -thick * 0.67, 0]),
  ])
}

// A shield outline, pointed at the bottom (points go anticlockwise)
function shieldPoints(w = 1, h = 1.25) {
  const pts = []
  const top = h * 0.42, bottom = -h * 0.58, side = h * 0.02, r = 0.12
  const curve = (t) => { // from the right shoulder down to the point
    const p0 = [w / 2, side], c = [w / 2, bottom * 0.62], p1 = [0, bottom]
    const u = 1 - t
    return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]
  }
  for (let i = 16; i >= 0; i--) pts.push(curve(i / 16)) // point -> right shoulder
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push([w / 2 - r + r * Math.cos(a), top - r + r * Math.sin(a)]) }
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push([-w / 2 + r + r * Math.cos(a), top - r + r * Math.sin(a)]) }
  for (let i = 1; i < 16; i++) { const [x, y] = curve(i / 16); pts.push([-x, y]) }
  return pts
}

// A tick mark made of two rounded bars
function tickShape(size = 0.5, thick = 0.09, depth = 0.06) {
  return merge([
    shift(turnZ(slab(size * 0.42, thick, depth, thick / 2), -Math.PI / 4), [-size * 0.2, -size * 0.02, 0]),
    shift(turnZ(slab(size * 0.82, thick, depth, thick / 2), Math.PI / 4.2), [size * 0.1, size * 0.1, 0]),
  ])
}

/* ---------- Helpers ---------- */

function sceneKit(r) {
  const meshes = []
  const cache = new Map()
  const geometry = (key, make) => {
    if (!cache.has(key)) cache.set(key, r.upload(make()))
    return cache.get(key)
  }
  // add a mesh; `model` can be set now, or every frame in update()
  const add = (geo, material, model = null, extra = {}) => {
    const mesh = { geometry: geo.count ? geo : r.upload(geo), ...material, model, ...extra }
    meshes.push(mesh)
    return mesh
  }
  // a box of any size, sharing one unit box
  const block = (x, y, z, w, h, d, material, rot = [0, 0, 0]) => {
    const model = mat4.multiply(mat4.compose([x, y, z], rot, 1), new Float32Array([w, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, 0, 0, 0, 1]))
    return add(geometry('box', () => box(1, 1, 1)), material, model)
  }
  const shadow = (x, z, sx, sz, opacity = 0.38, y = 0.005) => add(
    geometry('disc', () => disc(1, 40)), {},
    mat4.multiply(mat4.compose([x, y, z]), new Float32Array([sx, 0, 0, 0, 0, 1, 0, 0, 0, 0, sz, 0, 0, 0, 0, 1])),
    { shadow: true, opacity },
  )
  return { meshes, geometry, add, block, shadow }
}

/* ---------- The high street: an architect's model ---------- */

// options.progress: { bank: 'done' | 'started' | 'none', ... } changes how each shop looks:
// windows light up once you've started there, and a gold plaque appears when you've finished.
export function streetScene(r, css, { progress = {} } = {}) {
  const { meshes, geometry, add, block, shadow } = sceneKit(r)
  const LIT = { color: rgb('#ffb84a'), metal: 0, rough: 0.4, glow: 0.42 } // warm lights on inside
  const windows = (id) => (progress[id] === 'started' || progress[id] === 'done' ? LIT : GLASS)
  const plaque = (id, x, y, z) => {
    if (progress[id] !== 'done') return
    add(turnX(coinShape(0.13, 0.04), Math.PI / 2), GOLD, at(x, y, z))
  }
  const at = (x, y, z, rot = [0, 0, 0], s = 1) => mat4.compose([x, y, z], rot, s)
  const accent = (name, rough = 0.32) => ({ ...paint(css(name), rough), color: rgb(css(name)).map((c) => c * 0.82) })
  const white = paint('#ffffff', 0.4)
  const WIDTH = 10.4 // the stone base, end to end
  const SHIFT = -0.8 // slides the street so it's centred

  // The base: a rounded stone slab, a road with white dashes, a kerb
  // (Built with Penny Bank's side at -4.4; everything slides left by SHIFT at the end
  // so the whole street is centred.)
  add(turnX(slab(WIDTH, 3.9, 0.26, 0.3, 0.03), -Math.PI / 2), STONE_DARK, at(-SHIFT, -0.13, 0.1))
  block(-SHIFT, 0.012, 1.32, WIDTH - 0.2, 0.02, 1.05, paint('#7d8592', 0.9))
  block(-SHIFT, 0.03, 0.78, WIDTH - 0.2, 0.04, 0.06, STONE)
  for (let i = -3; i <= 4; i++) block(i * 1.2 + 0.4, 0.025, 1.32, 0.5, 0.012, 0.05, white)

  // Penny Bank: a classical bank with steps, columns and a pediment
  {
    const x = -2.9, blue = accent('--c-bank')
    shadow(x, -0.2, 1.25, 0.95)
    block(x, 0.04, -0.2, 1.95, 0.08, 1.5, STONE)
    block(x, 0.12, -0.24, 1.82, 0.08, 1.38, STONE)
    block(x, 0.2, -0.28, 1.7, 0.08, 1.26, STONE)
    block(x, 0.86, -0.45, 1.5, 1.24, 0.92, STONE)
    for (let i = 0; i < 5; i++) {
      const cx = x - 0.62 + i * 0.31
      add(geometry('column', () => cylinder(0.062, 1.0, 20)), STONE, at(cx, 0.74, 0.17))
      block(cx, 1.27, 0.17, 0.17, 0.05, 0.17, STONE)
      block(cx, 0.255, 0.17, 0.16, 0.03, 0.16, STONE)
    }
    block(x, 1.4, -0.27, 1.78, 0.18, 1.18, STONE)
    block(x, 1.4, 0.33, 1.1, 0.07, 0.02, blue)
    add(prism(1.86, 0.36, 1.26), STONE, at(x, 1.49, -0.27))
    block(x, 0.6, 0.03, 0.32, 0.62, 0.02, windows('bank'))
    block(x, 0.93, 0.035, 0.38, 0.04, 0.02, blue)
    plaque('bank', x + 0.48, 0.62, 0.04)
  }

  // The phone box: the classic British red kiosk
  {
    const x = -1.22, red = paint('#b5121b', 0.28) // phone-box red, whatever the theme
    shadow(x, -0.05, 0.55, 0.45, 0.42)
    block(x, 0.05, -0.05, 0.7, 0.1, 0.7, red)
    block(x, 0.8, -0.05, 0.6, 1.42, 0.6, red)
    block(x, 1.55, -0.05, 0.68, 0.08, 0.68, red)
    add(turnZ(cylinder(0.3, 0.64, 28), Math.PI / 2), red, at(x, 1.59, -0.05))
    block(x, 1.38, 0.255, 0.44, 0.08, 0.02, white)
    plaque('call', x, 0.2, 0.27)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) block(x - 0.12 + col * 0.24, 0.52 + row * 0.27, 0.255, 0.2, 0.22, 0.02, progress.call === 'started' || progress.call === 'done' ? LIT : paint('#dde7ef', 0.12))
    }
  }

  // Corner Market: a modern shop with a big glass front and a canopy
  {
    const x = 0.55, green = accent('--c-market')
    shadow(x, -0.25, 1.05, 0.8)
    block(x, 0.7, -0.35, 1.6, 1.4, 1.1, STONE)
    block(x, 0.52, 0.215, 1.38, 0.82, 0.02, windows('market'))
    plaque('market', x + 0.62, 1.18, 0.26)
    for (const mx of [-0.34, 0.38]) block(x + mx, 0.52, 0.23, 0.03, 0.82, 0.02, STONE)
    block(x - 0.2, 0.34, 0.23, 1.0, 0.03, 0.02, STONE)
    block(x, 1.18, 0.22, 1.5, 0.16, 0.04, green)
    block(x, 1.0, 0.43, 1.56, 0.04, 0.42, green, [0.28, 0, 0])
    for (const dx of [-0.62, 0.62]) {
      block(x + dx, 0.09, 0.5, 0.26, 0.18, 0.26, STONE_DARK)
      add(geometry('bush', () => sphere(0.15, 18, 12)), LEAF, at(x + dx, 0.3, 0.5))
    }
  }

  // Oakfield Surgery: a two-storey building with a round sign and a cross
  {
    const x = 2.8, purple = accent('--c-surgery')
    shadow(x, -0.25, 1.25, 0.85)
    block(x, 0.95, -0.35, 1.85, 1.9, 1.1, STONE)
    block(x, 1.93, -0.35, 1.95, 0.08, 1.2, STONE_DARK)
    block(x, 1.72, 0.215, 1.85, 0.1, 0.02, purple)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        if (row === 0 && col === 1) continue
        block(x - 0.58 + col * 0.58, 0.55 + row * 0.72, 0.215, 0.36, 0.42, 0.02, windows('surgery'))
      }
    }
    block(x, 0.38, 0.215, 0.36, 0.72, 0.02, GLASS)
    block(x, 0.8, 0.34, 0.6, 0.04, 0.3, purple)
    add(turnX(cylinder(0.17, 0.05, 32), Math.PI / 2), purple, at(x + 0.62, 1.2, 0.26))
    add(slab(0.2, 0.06, 0.02, 0.01), white, at(x + 0.62, 1.2, 0.29))
    add(slab(0.06, 0.2, 0.02, 0.01), white, at(x + 0.62, 1.2, 0.29))
  }

  // Ivy Lane Lettings: a tall townhouse with a pitched roof, a bay window and a To Let board
  {
    const x = 4.95, rose = accent('--c-housing')
    shadow(x, -0.25, 0.95, 0.8)
    block(x, 0.82, -0.35, 1.3, 1.64, 1.0, STONE)
    add(prism(1.42, 0.46, 1.12), rose, at(x, 1.64, -0.35))
    block(x + 0.38, 2.0, -0.45, 0.16, 0.4, 0.16, STONE_DARK) // chimney
    block(x, 1.5, 0.155, 1.3, 0.1, 0.02, rose) // name band
    // the bay window downstairs, and two windows upstairs
    block(x - 0.25, 0.5, 0.24, 0.6, 0.62, 0.18, STONE)
    block(x - 0.25, 0.5, 0.335, 0.5, 0.5, 0.02, windows('housing'))
    block(x - 0.25, 0.84, 0.24, 0.66, 0.05, 0.22, rose)
    for (const wx of [-0.3, 0.3]) block(x + wx, 1.14, 0.155, 0.3, 0.36, 0.02, windows('housing'))
    // the front door, and a step
    block(x + 0.38, 0.4, 0.155, 0.3, 0.6, 0.02, rose)
    block(x + 0.38, 0.04, 0.24, 0.42, 0.08, 0.18, STONE)
    plaque('housing', x + 0.38, 0.86, 0.17)
    // the To Let board on a post
    add(geometry('signpost', () => cylinder(0.02, 1.0, 10)), white, at(x + 0.72, 0.5, 0.48))
    block(x + 0.72, 0.92, 0.5, 0.34, 0.22, 0.03, white)
    block(x + 0.72, 0.92, 0.52, 0.28, 0.06, 0.01, rose)
  }

  // Street furniture: lamps and trees, like a model railway
  for (const lx of [-1.85, 1.7]) {
    add(geometry('lamp', () => cylinder(0.025, 1.4, 12)), IRON, at(lx, 0.7, 0.62))
    block(lx, 1.42, 0.62, 0.12, 0.05, 0.12, IRON)
    add(geometry('lampglow', () => sphere(0.05, 12, 8)), paint('#fff6d8', 0.3), at(lx, 1.37, 0.62))
  }
  for (const [tx, tz] of [[-0.35, 0.55], [1.78, 0.45], [3.95, 0.4]]) {
    shadow(tx, tz, 0.32, 0.3, 0.34)
    add(geometry('trunk', () => cylinder(0.03, 0.5, 10)), IRON, at(tx, 0.25, tz))
    add(geometry('tree', () => sphere(0.26, 22, 14)), LEAF, at(tx, 0.68, tz))
  }

  // Slide everything left so the street is centred
  const slide = mat4.compose([SHIFT, 0, 0])
  for (const m of meshes) m.model = mat4.multiply(slide, m.model)
  const moved = ([x, ...rest]) => [x + SHIFT, ...rest]

  const camera = { eye: [0, 5, 11], target: [0, 0.95, 0], fov: 0.5 }
  const doors = Object.fromEntries(Object.entries({ bank: -2.9, call: -1.22, market: 0.55, surgery: 2.8, housing: 4.95 }).map(([id, x]) => [id, x + SHIFT]))
  let flight = null
  const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)
  const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p)
  return {
    meshes,
    camera,
    // Name tags shown above each building (drawn as text on top of the picture)
    labels: [
      { id: 'bank', text: 'Penny Bank', short: 'Bank', at: [-2.9, 1.98, -0.1], colour: css('--c-bank') },
      { id: 'call', text: 'Phone Box', short: 'Phone Box', at: [-1.22, 2.0, -0.05], colour: '#b5121b' },
      { id: 'market', text: 'Corner Market', short: 'Market', at: [0.55, 1.55, 0.1], colour: css('--c-market') },
      { id: 'surgery', text: 'Oakfield Surgery', short: 'Surgery', at: [2.8, 2.14, -0.2], colour: css('--c-surgery') },
      { id: 'housing', text: 'Ivy Lane Lettings', short: 'Lettings', at: [4.95, 2.32, -0.3], colour: css('--c-housing') },
    ].map((l) => ({ ...l, at: moved(l.at), done: progress[l.id] === 'done', soon: progress[l.id] === 'soon' })),
    // Boxes around each building, for working out which one was tapped
    hotspots: [
      { id: 'bank', box: [-3.85, 0, -0.95, -1.95, 1.9, 0.5] },
      { id: 'call', box: [-1.57, 0, -0.4, -0.87, 1.9, 0.3] },
      { id: 'market', box: [-0.25, 0, -0.9, 1.35, 1.45, 0.7] },
      { id: 'surgery', box: [1.85, 0, -0.95, 3.75, 2.0, 0.5] },
      { id: 'housing', box: [4.25, 0, -0.9, 5.7, 2.2, 0.65] },
    ].map((h) => ({ ...h, box: [h.box[0] + SHIFT, h.box[1], h.box[2], h.box[3] + SHIFT, h.box[4], h.box[5]] })),
    // Glide up to a building's door, as if walking in
    flyTo(id) { flight = { id, start: null } },
    light: [-0.75, 0.9, 0.55], // from the upper left, so the right-hand sides fall into shade
    studio: { top: rgb('#f3f5fa'), horizon: rgb('#b9c0cc'), ground: rgb('#5d6575'), exposure: 0.78, groundShade: 0.5 },
    update(t, pointer, aspect) {
      // No drifting on its own: buildings and name tags stay put, so they're easy to tap.
      // It only tilts a little as a mouse moves over the page.
      const swing = pointer.x * 0.12
      // stand just far enough back for the whole street to fit
      const fit = (WIDTH / (2 * Math.tan(camera.fov / 2) * aspect)) * 1.08
      const dist = Math.min(16, Math.max(11.3, fit))
      const eye = [Math.sin(swing) * dist, 4.4 - pointer.y * 0.4, Math.cos(swing) * dist]
      const look = [0, 0.95, 0]
      if (flight) {
        if (flight.start === null) flight.start = t
        const p = ease(Math.min(1, (t - flight.start) / 1.1))
        const x = doors[flight.id] ?? 0
        // end on a close-up of the whole shopfront, as if standing at the door
        camera.eye = mix(eye, [x, 1.05, 2.9], p)
        camera.target = mix(look, [x, 0.85, -0.2], p)
      } else {
        camera.eye = eye
        camera.target = look
      }
      return true
    },
  }
}

/* ---------- Welcome: a premium card, a security shield and gold coins ---------- */

export function heroScene(r) {
  const { meshes, add } = sceneKit(r)
  const parts = (list) => list.map(([shape, material, offset = [0, 0, 0], turn = [0, 0, 0]]) => ({ mesh: add(shape, material), offset, turn }))

  // The bank card: deep navy metal, gold chip, contactless waves, raised numbers
  const navy = { color: rgb('#16213e'), metal: 0.55, rough: 0.32 }
  const print = { color: rgb('#c9d3e6'), metal: 0.9, rough: 0.3 }
  const chipLine = { color: rgb('#a77f22'), metal: 1, rough: 0.4 }
  const card = parts([
    [slab(1.7, 1.07, 0.04, 0.09, 0.008), navy],
    [slab(0.26, 0.2, 0.012, 0.035), GOLD, [-0.52, 0.14, 0.024]],
    [box(0.26, 0.008, 0.004), chipLine, [-0.52, 0.14, 0.031]],
    [box(0.004, 0.2, 0.004), chipLine, [-0.52, 0.14, 0.031]],
    ...[0.07, 0.12, 0.17].map((rad) => [turnX(torus(rad, 0.012, 16, 6, Math.PI * 0.5), Math.PI / 2), print, [0.48, 0.14, 0.022], [0, 0, -Math.PI / 4]]),
    ...[0, 1, 2, 3].map((i) => [slab(0.27, 0.06, 0.012, 0.02), print, [-0.6 + i * 0.37, -0.15, 0.024]]),
    [slab(0.55, 0.05, 0.012, 0.02), print, [-0.46, -0.33, 0.024]],
    [cylinder(0.075, 0.012, 28), GOLD, [0.6, -0.33, 0.024], [Math.PI / 2, 0, 0]],
    [cylinder(0.075, 0.012, 28), SILVER, [0.69, -0.33, 0.022], [Math.PI / 2, 0, 0]],
  ])

  // The shield: glossy blue with a silver border and a white tick
  const shield = parts([
    [extrude(shieldPoints(1.08, 1.34), 0.12), SILVER, [0, 0, -0.02]],
    [extrude(shieldPoints(0.94, 1.18), 0.16), { color: rgb('#0a5cff'), metal: 0.15, rough: 0.22 }],
    [tickShape(0.6, 0.1, 0.07), paint('#ffffff', 0.3), [0, 0.04, 0.1]],
  ])

  // A short stack of gold coins, and one turning in the air
  const coinGeo = r.upload(coinShape(0.42, 0.085))
  const stack = [0, 1, 2, 3].map((i) => ({ mesh: add(coinGeo, GOLD), offset: [Math.sin(i * 2.3) * 0.03, i * 0.1, Math.cos(i * 1.7) * 0.03], turn: [0, i * 0.7, 0] }))
  const flying = add(coinGeo, GOLD)

  const groups = [
    { parts: card, pos: [0.15, 0.05, 0], base: [0.2, -0.42, 0.1], sway: 0.18, phase: 0, s: 1.3 },
    { parts: shield, pos: [-2.35, 0.05, -0.4], base: [0.05, 0.35, -0.05], sway: 0.22, phase: 1.6, s: 0.95 },
    { parts: stack, pos: [2.3, -0.75, 0.1], base: [0.35, 0.3, 0], sway: 0.1, phase: 2.7, s: 1 },
  ]

  const camera = { eye: [0, 0, 6.3], target: [0, 0, 0], fov: 0.55 }
  return {
    meshes,
    camera,
    light: [0.45, 1, 1],
    studio: BLUE_STUDIO,
    update(t, pointer) {
      camera.eye = [pointer.x * 0.9, -pointer.y * 0.6, 6.3]
      for (const g of groups) {
        const y = g.pos[1] + Math.sin(t * 1.1 + g.phase) * 0.08
        const base = mat4.compose([g.pos[0], y, g.pos[2]], [g.base[0], g.base[1] + Math.sin(t * 0.5 + g.phase) * g.sway, g.base[2]], g.s)
        for (const p of g.parts) p.mesh.model = mat4.multiply(base, mat4.compose(p.offset, p.turn, 1))
      }
      flying.model = mat4.compose([2.35, 0.75 + Math.sin(t * 1.3) * 0.1, 0.1], [Math.PI / 2 - 0.2, t * 1.2, 0], 1)
      return true
    },
  }
}

/* ---------- Progress card: a stack of gold coins, one per lesson done ---------- */

export function coinStackScene(r, css, { done = 0, total = 6 } = {}) {
  const { meshes, add } = sceneKit(r)
  const geo = r.upload(coinShape(0.5, 0.11))
  // Only the coins earned so far (the stamps underneath show what's still to come)
  const coins = Array.from({ length: Math.max(done, 0) }, (_, i) => ({ mesh: add(geo, GOLD), i }))
  const camera = { eye: [0, 1.4, 3.1], target: [0, 0.38, 0], fov: 0.62 }
  return {
    meshes,
    camera,
    light: [0.6, 1, 0.8],
    studio: BLUE_STUDIO,
    update(t) {
      for (const c of coins) {
        c.mesh.model = mat4.compose([Math.sin(c.i * 2.1) * 0.05, c.i * 0.13, Math.cos(c.i * 1.3) * 0.03], [0, t * 0.5 + c.i * 0.6, 0], 1)
      }
      return true
    },
  }
}

/* ---------- Celebration: gold and silver coins rain down ---------- */

export function coinRainScene(r) {
  const { meshes, add } = sceneKit(r)
  const geo = r.upload(coinShape(0.32, 0.07))
  const camera = { eye: [0, 0, 14], target: [0, 0, 0], fov: 0.7 }
  const coins = Array.from({ length: 26 }, (_, i) => ({
    mesh: add(geo, i % 5 === 4 ? SILVER : GOLD, mat4.identity(), { hidden: true }),
    x: (((i * 53) % 100) / 100 - 0.5) * 2,
    delay: ((i * 37) % 10) * 0.06,
    speed: 0.8 + ((i * 29) % 10) / 20,
    spin: [((i * 13) % 7) - 3, ((i * 7) % 9) - 4],
  }))
  return {
    meshes,
    camera,
    light: [0.3, 1, 1],
    studio: { top: rgb('#ffffff'), horizon: rgb('#dfe5f0'), ground: rgb('#8a93a6'), exposure: 1.05 },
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
        c.mesh.model = mat4.compose([c.x * halfW * 0.92, y, 0], [life * c.spin[0] + 1.2, life * c.spin[1], 0], 1)
      }
      return busy
    },
  }
}
