// A tiny 3D engine, written straight on WebGL so the app needs no extra
// download (three.js is about 150 KB). It does just what Practice Street needs:
// simple solid shapes, soft lighting, soft shadows on the ground, and a camera.
//
// Shapes are lists of triangles. Each mesh has a colour and a "model matrix"
// (where it is, how it's turned, how big it is) that scenes update each frame.

/* ---------- Matrix maths (4x4, column-major, like WebGL expects) ---------- */

export const mat4 = {
  identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),

  multiply(a, b) {
    const o = new Float32Array(16)
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
      }
    }
    return o
  },

  perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2)
    const nf = 1 / (near - far)
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0])
  },

  lookAt(eye, target, up = [0, 1, 0]) {
    let [zx, zy, zz] = [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]
    let l = Math.hypot(zx, zy, zz)
    zx /= l; zy /= l; zz /= l
    let [xx, xy, xz] = [up[1] * zz - up[2] * zy, up[2] * zx - up[0] * zz, up[0] * zy - up[1] * zx]
    l = Math.hypot(xx, xy, xz)
    xx /= l; xy /= l; xz /= l
    const [yx, yy, yz] = [zy * xz - zz * xy, zz * xx - zx * xz, zx * xy - zy * xx]
    return new Float32Array([
      xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1,
    ])
  },

  // Position, rotation (radians around x, then y, then z) and one size
  compose([x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], s = 1) {
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]
    // R = Rz * Ry * Rx
    return new Float32Array([
      s * (cz * cy), s * (sz * cy), s * -sy, 0,
      s * (cz * sy * sx - sz * cx), s * (sz * sy * sx + cz * cx), s * (cy * sx), 0,
      s * (cz * sy * cx + sz * sx), s * (sz * sy * cx - cz * sx), s * (cy * cx), 0,
      x, y, z, 1,
    ])
  },
}

/* ---------- Shapes ----------
   Each returns { positions, normals } as flat arrays, three numbers per vertex. */

function builder() {
  const positions = []
  const normals = []
  const tri = (a, b, c, n) => {
    positions.push(...a, ...b, ...c)
    if (n) normals.push(...n, ...n, ...n)
    else {
      // flat normal from the triangle itself
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]
      const l = Math.hypot(nx, ny, nz) || 1
      normals.push(nx / l, ny / l, nz / l, nx / l, ny / l, nz / l, nx / l, ny / l, nz / l)
    }
  }
  const smoothTri = (a, b, c, na, nb, nc) => {
    positions.push(...a, ...b, ...c)
    normals.push(...na, ...nb, ...nc)
  }
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d) }
  return { positions, normals, tri, smoothTri, quad, done: () => ({ positions, normals }) }
}

export function box(w = 1, h = 1, d = 1, { bevel = 0 } = {}) {
  const g = builder()
  const [x, y, z] = [w / 2, h / 2, d / 2]
  if (!bevel) {
    const p = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]]
    g.quad(p[0], p[1], p[2], p[3]) // front
    g.quad(p[5], p[4], p[7], p[6]) // back
    g.quad(p[4], p[0], p[3], p[7]) // left
    g.quad(p[1], p[5], p[6], p[2]) // right
    g.quad(p[3], p[2], p[6], p[7]) // top
    g.quad(p[4], p[5], p[1], p[0]) // bottom
    return g.done()
  }
  // A rounded-edge box: a slightly smaller box on each axis, plus chamfers
  const b = Math.min(bevel, x, y, z)
  const parts = [box(w - 2 * b, h, d - 2 * b), box(w, h - 2 * b, d - 2 * b), box(w - 2 * b, h - 2 * b, d)]
  return merge(parts)
}

export function cylinder(r = 0.5, h = 1, segments = 32, { capTop = true, capBottom = true } = {}) {
  const g = builder()
  const y = h / 2
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2
    const [c0, s0, c1, s1] = [Math.cos(a0), Math.sin(a0), Math.cos(a1), Math.sin(a1)]
    const p0 = [r * c0, -y, r * s0], p1 = [r * c1, -y, r * s1], p2 = [r * c1, y, r * s1], p3 = [r * c0, y, r * s0]
    const n0 = [c0, 0, s0], n1 = [c1, 0, s1]
    g.smoothTri(p0, p2, p1, n0, n1, n1)
    g.smoothTri(p0, p3, p2, n0, n0, n1)
    if (capTop) g.tri([0, y, 0], p2, p3, [0, 1, 0])
    if (capBottom) g.tri([0, -y, 0], p0, p1, [0, -1, 0])
  }
  return g.done()
}

// A triangular roof: ridge along x
export function prism(w = 1, h = 0.5, d = 1) {
  const g = builder()
  const [x, z] = [w / 2, d / 2]
  const a = [-x, 0, z], b = [x, 0, z], c = [x, h, 0], e = [-x, h, 0], f = [-x, 0, -z], k = [x, 0, -z]
  g.quad(a, b, c, e) // front slope
  g.quad(k, f, e, c) // back slope
  g.tri(f, a, e) // left end
  g.tri(b, k, c) // right end
  g.quad(f, k, b, a) // bottom
  return g.done()
}

export function torus(R = 0.5, r = 0.15, seg = 32, side = 12, arc = Math.PI * 2) {
  const g = builder()
  const pt = (u, v) => {
    const cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v)
    return [[(R + r * cv) * cu, r * sv, (R + r * cv) * su], [cv * cu, sv, cv * su]]
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < side; j++) {
      const u0 = (i / seg) * arc, u1 = ((i + 1) / seg) * arc
      const v0 = (j / side) * Math.PI * 2, v1 = ((j + 1) / side) * Math.PI * 2
      const [a, na] = pt(u0, v0), [b, nb] = pt(u1, v0), [c, nc] = pt(u1, v1), [d, nd] = pt(u0, v1)
      g.smoothTri(a, c, b, na, nc, nb)
      g.smoothTri(a, d, c, na, nd, nc)
    }
  }
  return g.done()
}

export function sphere(r = 0.5, seg = 20, rings = 14) {
  const g = builder()
  const pt = (i, j) => {
    const th = (i / seg) * Math.PI * 2, ph = (j / rings) * Math.PI
    const n = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]
    return [[n[0] * r, n[1] * r, n[2] * r], n]
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < rings; j++) {
      const [a, na] = pt(i, j), [b, nb] = pt(i + 1, j), [c, nc] = pt(i + 1, j + 1), [d, nd] = pt(i, j + 1)
      g.smoothTri(a, b, c, na, nb, nc)
      g.smoothTri(a, c, d, na, nc, nd)
    }
  }
  return g.done()
}

// A flat disc lying on the ground, used for soft shadows
export function disc(r = 1, segments = 32) {
  const g = builder()
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2
    g.tri([0, 0, 0], [r * Math.cos(a1), 0, r * Math.sin(a1)], [r * Math.cos(a0), 0, r * Math.sin(a0)], [0, 1, 0])
  }
  return g.done()
}

// A flat outline (list of [x, y] points going anticlockwise) pushed out into a
// slab, front face towards +z. Sides get smooth normals, so rounded corners look round.
export function extrude(points, depth = 0.1) {
  const g = builder()
  const z = depth / 2
  const n = points.length
  const [cx, cy] = points.reduce(([a, b], [x, y]) => [a + x / n, b + y / n], [0, 0])
  for (let i = 0; i < n; i++) {
    const [x0, y0] = points[i]
    const [x1, y1] = points[(i + 1) % n]
    g.tri([cx, cy, z], [x0, y0, z], [x1, y1, z], [0, 0, 1])
    g.tri([cx, cy, -z], [x1, y1, -z], [x0, y0, -z], [0, 0, -1])
  }
  // side normals: average of the two edges meeting at each point
  const edgeNormal = (i) => {
    const [x0, y0] = points[i]
    const [x1, y1] = points[(i + 1) % n]
    const l = Math.hypot(y1 - y0, x0 - x1) || 1
    return [(y1 - y0) / l, (x0 - x1) / l]
  }
  const pointNormal = (i) => {
    const a = edgeNormal((i - 1 + n) % n), b = edgeNormal(i)
    // keep sharp corners sharp, smooth gentle ones
    if (a[0] * b[0] + a[1] * b[1] < 0.7) return null
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l, 0]
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [x0, y0] = points[i]
    const [x1, y1] = points[j]
    const e = edgeNormal(i)
    const n0 = pointNormal(i) ?? [e[0], e[1], 0]
    const n1 = pointNormal(j) ?? [e[0], e[1], 0]
    g.smoothTri([x0, y0, -z], [x1, y1, -z], [x1, y1, z], n0, n1, n1)
    g.smoothTri([x0, y0, -z], [x1, y1, z], [x0, y0, z], n0, n1, n0)
  }
  return g.done()
}

// The outline of a rectangle with rounded corners, centred on 0
export function roundRect(w, h, r, seg = 8) {
  const pts = []
  const rr = Math.min(r, w / 2, h / 2)
  const corners = [[w / 2 - rr, -h / 2 + rr, -Math.PI / 2], [w / 2 - rr, h / 2 - rr, 0], [-w / 2 + rr, h / 2 - rr, Math.PI / 2], [-w / 2 + rr, -h / 2 + rr, Math.PI]]
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2)
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
    }
  }
  return pts
}

// A rounded slab: extrude a rounded rectangle, with a soft bevel on the front and back edges
export function slab(w, h, depth, r = 0.1, bevel = 0) {
  if (!bevel) return extrude(roundRect(w, h, r), depth)
  return merge([
    extrude(roundRect(w, h, r), depth - bevel * 2),
    shift(extrude(roundRect(w - bevel * 2, h - bevel * 2, Math.max(r - bevel, 0.001)), bevel * 2), [0, 0, depth / 2 - bevel]),
    shift(extrude(roundRect(w - bevel * 2, h - bevel * 2, Math.max(r - bevel, 0.001)), bevel * 2), [0, 0, -(depth / 2 - bevel)]),
  ])
}

// A coin's milled edge: lots of tiny ridges, made by tilting the normals
export function reededCylinder(r = 0.5, h = 0.1, ridges = 90) {
  const g = builder()
  const y = h / 2
  const segs = ridges * 2
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2
    const tilt = (a) => {
      const k = Math.sin(a * ridges) * 0.45
      const c = Math.cos(a + k * 0.2), s = Math.sin(a + k * 0.2)
      return [c, 0, s]
    }
    const p0 = [r * Math.cos(a0), -y, r * Math.sin(a0)], p1 = [r * Math.cos(a1), -y, r * Math.sin(a1)]
    const p2 = [r * Math.cos(a1), y, r * Math.sin(a1)], p3 = [r * Math.cos(a0), y, r * Math.sin(a0)]
    const n0 = tilt(a0), n1 = tilt(a1)
    g.smoothTri(p0, p2, p1, n0, n1, n1)
    g.smoothTri(p0, p3, p2, n0, n0, n1)
  }
  return g.done()
}

// Turn a shape around y
export function turnY(shape, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const rot = (arr) => {
    const o = arr.slice()
    for (let i = 0; i < o.length; i += 3) {
      const x = arr[i], z = arr[i + 2]
      o[i] = x * c + z * s
      o[i + 2] = -x * s + z * c
    }
    return o
  }
  return { positions: rot(shape.positions), normals: rot(shape.normals) }
}

// Turn a shape around z
export function turnZ(shape, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const rot = (arr) => {
    const o = arr.slice()
    for (let i = 0; i < o.length; i += 3) {
      const x = arr[i], y = arr[i + 1]
      o[i] = x * c - y * s
      o[i + 1] = x * s + y * c
    }
    return o
  }
  return { positions: rot(shape.positions), normals: rot(shape.normals) }
}

// Move a shape before merging it with others
export function shift(shape, [dx, dy, dz]) {
  const positions = shape.positions.slice()
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] += dx; positions[i + 1] += dy; positions[i + 2] += dz
  }
  return { positions, normals: shape.normals }
}

// Turn a shape a quarter (or any angle) around x, so cylinders can face forward
export function turnX(shape, angle = Math.PI / 2) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const rot = (arr) => {
    const o = arr.slice()
    for (let i = 0; i < o.length; i += 3) {
      const y = arr[i + 1], z = arr[i + 2]
      o[i + 1] = y * c - z * s
      o[i + 2] = y * s + z * c
    }
    return o
  }
  return { positions: rot(shape.positions), normals: rot(shape.normals) }
}

export function merge(shapes) {
  return {
    positions: shapes.flatMap((s) => Array.from(s.positions)),
    normals: shapes.flatMap((s) => Array.from(s.normals)),
  }
}

/* ---------- Colours ---------- */

// '#0a5cff' -> [0.04, 0.36, 1]
export function rgb(hex) {
  const h = hex.trim().replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/* ---------- The renderer ---------- */

const VERTEX = `
attribute vec3 aPos;
attribute vec3 aNormal;
uniform mat4 uModel;
uniform mat4 uViewProj;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vWorld = world.xyz;
  vLocal = aPos;
  vNormal = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal;
  gl_Position = uViewProj * world;
}`

// Lighting like a product photo: a soft studio "environment" that shiny things
// reflect, a warm key light, metal and roughness, and camera-like tone mapping.
const FRAGMENT = `
precision mediump float;
uniform vec3 uColor;
uniform vec3 uLight;
uniform vec3 uEye;
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uGround;
uniform float uOpacity;
uniform float uShadow;
uniform float uMetal;
uniform float uRough;
uniform float uExposure;
uniform float uGroundShade;
uniform float uGlow;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// The studio around the objects: a sky gradient, a floor, and two soft lights
vec3 studio(vec3 d) {
  vec3 top = lin(uSkyTop), hor = lin(uSkyHorizon), gnd = lin(uGround);
  vec3 c = d.y > 0.0 ? mix(hor, top, pow(d.y, 0.6)) : mix(hor, gnd, pow(-d.y, 0.45));
  c += pow(max(dot(d, normalize(uLight)), 0.0), 16.0) * vec3(2.6, 2.45, 2.2);
  c += pow(max(dot(d, normalize(vec3(0.2, -0.3, 1.0))), 0.0), 6.0) * vec3(0.5, 0.42, 0.3);
  c += pow(max(dot(d, normalize(vec3(-0.9, 0.35, -0.4))), 0.0), 10.0) * 0.9;
  return c;
}

void main() {
  if (uShadow > 0.5) {
    float d = length(vLocal.xz);
    gl_FragColor = vec4(0.0, 0.0, 0.0, uOpacity * smoothstep(1.0, 0.0, d) * smoothstep(1.0, 0.2, d));
    return;
  }
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  if (dot(n, v) < 0.0) n = -n;
  vec3 l = normalize(uLight);
  vec3 h = normalize(l + v);
  vec3 base = lin(uColor);
  float rough = clamp(uRough, 0.04, 1.0);
  float NdotL = max(dot(n, l), 0.0);
  float NdotV = max(dot(n, v), 0.001);
  float NdotH = max(dot(n, h), 0.0);
  vec3 F0 = mix(vec3(0.04), base, uMetal);

  // GGX specular highlight
  float a = rough * rough;
  float a2 = a * a;
  float dd = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * dd * dd);
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float G = (NdotL / (NdotL * (1.0 - k) + k)) * (NdotV / (NdotV * (1.0 - k) + k));
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  vec3 spec = D * G * F / (4.0 * NdotL * NdotV + 0.001);
  vec3 kd = (1.0 - F) * (1.0 - uMetal);
  vec3 direct = (kd * base + spec) * NdotL * vec3(2.5, 2.4, 2.2);

  // Light from the studio all around
  vec3 irradiance = mix(lin(uGround), lin(uSkyTop), n.y * 0.5 + 0.5) * 0.62 + 0.04;
  // Things get a little darker where they meet the ground, so shapes read clearly
  float nearGround = mix(1.0 - uGroundShade, 1.0, smoothstep(0.0, 0.9, vWorld.y));
  irradiance *= nearGround;
  vec3 r = reflect(-v, n);
  vec3 Fr = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NdotV, 5.0);
  vec3 reflection = mix(studio(r), irradiance, rough * rough) * Fr;
  vec3 col = direct + kd * base * irradiance + reflection + base * uGlow; // glow: lit windows

  // Tone mapping (ACES), like a camera, then back to screen colours
  col *= uExposure;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), uOpacity);
}`

function compile(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
  return sh
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false })
  if (!gl) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)

  const loc = {
    pos: gl.getAttribLocation(prog, 'aPos'),
    normal: gl.getAttribLocation(prog, 'aNormal'),
    model: gl.getUniformLocation(prog, 'uModel'),
    viewProj: gl.getUniformLocation(prog, 'uViewProj'),
    color: gl.getUniformLocation(prog, 'uColor'),
    light: gl.getUniformLocation(prog, 'uLight'),
    eye: gl.getUniformLocation(prog, 'uEye'),
    opacity: gl.getUniformLocation(prog, 'uOpacity'),
    shadow: gl.getUniformLocation(prog, 'uShadow'),
    metal: gl.getUniformLocation(prog, 'uMetal'),
    rough: gl.getUniformLocation(prog, 'uRough'),
    exposure: gl.getUniformLocation(prog, 'uExposure'),
    groundShade: gl.getUniformLocation(prog, 'uGroundShade'),
    glow: gl.getUniformLocation(prog, 'uGlow'),
    skyTop: gl.getUniformLocation(prog, 'uSkyTop'),
    skyHorizon: gl.getUniformLocation(prog, 'uSkyHorizon'),
    ground: gl.getUniformLocation(prog, 'uGround'),
  }
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

  const buffers = []
  // Upload a shape once; meshes can share it
  const upload = (shape) => {
    const pos = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, pos)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.positions), gl.STATIC_DRAW)
    const nor = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, nor)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.normals), gl.STATIC_DRAW)
    buffers.push(pos, nor)
    return { pos, nor, count: shape.positions.length / 3 }
  }

  const draw = (mesh) => {
    const g = mesh.geometry
    gl.bindBuffer(gl.ARRAY_BUFFER, g.pos)
    gl.enableVertexAttribArray(loc.pos)
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, g.nor)
    gl.enableVertexAttribArray(loc.normal)
    gl.vertexAttribPointer(loc.normal, 3, gl.FLOAT, false, 0, 0)
    gl.uniformMatrix4fv(loc.model, false, mesh.model)
    gl.uniform3fv(loc.color, mesh.color ?? [1, 1, 1])
    gl.uniform1f(loc.opacity, mesh.opacity ?? 1)
    gl.uniform1f(loc.shadow, mesh.shadow ? 1 : 0)
    gl.uniform1f(loc.metal, mesh.metal ?? 0)
    gl.uniform1f(loc.rough, mesh.rough ?? 0.6)
    gl.uniform1f(loc.glow, mesh.glow ?? 0)
    gl.drawArrays(gl.TRIANGLES, 0, g.count)
  }

  // camera: { eye, target, fov }; studio: { top, horizon, ground } colours and exposure
  const render = (meshes, camera, light = [0.6, 1, 0.8], studio = {}) => {
    const w = canvas.width, h = canvas.height
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const proj = mat4.perspective(camera.fov ?? 0.6, w / Math.max(h, 1), 0.1, 100)
    const view = mat4.lookAt(camera.eye, camera.target)
    gl.uniformMatrix4fv(loc.viewProj, false, mat4.multiply(proj, view))
    gl.uniform3fv(loc.light, light)
    gl.uniform3fv(loc.eye, camera.eye)
    gl.uniform3fv(loc.skyTop, studio.top ?? [0.95, 0.96, 1])
    gl.uniform3fv(loc.skyHorizon, studio.horizon ?? [0.8, 0.82, 0.88])
    gl.uniform3fv(loc.ground, studio.ground ?? [0.42, 0.44, 0.5])
    gl.uniform1f(loc.exposure, studio.exposure ?? 1)
    gl.uniform1f(loc.groundShade, studio.groundShade ?? 0)
    // solid things first, then see-through shadows on top without writing depth
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    for (const m of meshes) if (!m.shadow && !m.hidden && (m.opacity ?? 1) >= 1) draw(m)
    gl.enable(gl.BLEND)
    gl.depthMask(false)
    for (const m of meshes) if ((m.shadow || (m.opacity ?? 1) < 1) && !m.hidden) draw(m)
    gl.depthMask(true)
  }

  const dispose = () => {
    buffers.forEach((b) => gl.deleteBuffer(b))
    gl.deleteProgram(prog)
    // The canvas itself is thrown away by React; the browser frees its context
  }

  return { gl, upload, render, dispose }
}
