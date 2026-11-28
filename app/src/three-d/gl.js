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

const FRAGMENT = `
precision mediump float;
uniform vec3 uColor;
uniform vec3 uLight;
uniform vec3 uEye;
uniform float uOpacity;
uniform float uShadow;
uniform float uShine;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
void main() {
  if (uShadow > 0.5) {
    // soft round shadow: darkest in the middle, fading to nothing at the edge
    float d = length(vLocal.xz);
    gl_FragColor = vec4(0.0, 0.0, 0.0, uOpacity * smoothstep(1.0, 0.0, d));
    return;
  }
  vec3 n = normalize(vNormal);
  vec3 l = normalize(uLight);
  vec3 v = normalize(uEye - vWorld);
  float wrap = dot(n, l) * 0.5 + 0.5;          // soft, wrap-around light
  float sky = n.y * 0.5 + 0.5;                  // a little light from above
  vec3 h = normalize(l + v);
  float spec = pow(max(dot(n, h), 0.0), 40.0) * uShine;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.18;
  vec3 col = uColor * (0.42 + 0.5 * wrap * wrap + 0.12 * sky) + spec + rim;
  gl_FragColor = vec4(col, uOpacity);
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
    shine: gl.getUniformLocation(prog, 'uShine'),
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
    gl.uniform1f(loc.shine, mesh.shine ?? 0.25)
    gl.drawArrays(gl.TRIANGLES, 0, g.count)
  }

  // camera: { eye, target, fov }
  const render = (meshes, camera, light = [0.6, 1, 0.8]) => {
    const w = canvas.width, h = canvas.height
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const proj = mat4.perspective(camera.fov ?? 0.6, w / Math.max(h, 1), 0.1, 100)
    const view = mat4.lookAt(camera.eye, camera.target)
    gl.uniformMatrix4fv(loc.viewProj, false, mat4.multiply(proj, view))
    gl.uniform3fv(loc.light, light)
    gl.uniform3fv(loc.eye, camera.eye)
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
