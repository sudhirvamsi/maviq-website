// One show for each feature. userData.play(time, here, dt) moves it; here runs from 0 (far away) to 1 (in the middle of the window).
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { slab } from './phoneModel.js'
import { loan } from './shared.js'

const { clamp, smoothstep, lerp } = THREE.MathUtils, TAU = Math.PI * 2
const paint = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.18, ...o })
const navy = paint('#3d55e0'), blue = paint('#38a3ff'), orange = paint('#f5832c'), green = paint('#17a86b'), white = paint('#ffffff'), red = paint('#d9543a'), rose = paint('#cb5a78')
const metal = (color, roughness) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.9, roughness })
const gold = new THREE.MeshPhysicalMaterial({ color: '#ffc648', metalness: 0.55, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }), steel = metal('#d5deec', 0.2)
const sunny = paint('#f3c04f', { emissive: '#f3a81f', emissiveIntensity: 0.25 })
const water = paint('#3b9df2', { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0 })

const group = (...items) => { const g = new THREE.Group(); if (items.length) g.add(...items); return g }
const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const show = (g, play) => { g.userData.play = play; return g }
/** 0 to 1 with a small overshoot at the end. */
const pop = (t) => { t = clamp(t, 0, 1); return t && 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 }
const fall = (t) => { t = clamp(t, 0, 1); return t < 0.6 ? (t / 0.6) ** 2 : 1 - 0.36 * Math.sin(((t - 0.6) / 0.4) * Math.PI) * (1 - t) * 1.6 }
const turned = (points, seg = 64) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg)
/** A round rod from one point to another. */
function rod([ax, ay], [bx, by], r, mat, z = 0) {
  const m = mesh(new THREE.CapsuleGeometry(r, Math.hypot(bx - ax, by - ay), 10, 24), mat, (ax + bx) / 2, (ay + by) / 2, z)
  m.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2
  return m
}
const flatten = (g) => {
  g.updateMatrixWorld(true)
  const list = []
  g.traverse((m) => { if (m.isMesh) { const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); list.push(geo.index ? geo.toNonIndexed() : geo) } })
  return mergeGeometries(list)
}
const crowd = (geo, mat, n) => {
  const m = new THREE.InstancedMesh(geo, mat, n)
  m.castShadow = m.receiveShadow = true
  m.frustumCulled = false
  return m
}
const o = new THREE.Object3D()
const set = (m, i, x, y, z, rx, ry, rz, s) => {
  o.position.set(x, y, z)
  o.rotation.set(rx, ry, rz)
  o.scale.setScalar(Math.max(s, 0.0001))
  o.updateMatrix()
  m.setMatrixAt(i, o.matrix)
}

const plain = turned([[0, -0.09], [0.8, -0.09], [0.84, -0.14], [0.95, -0.14], [1, -0.09], [1, 0.09], [0.95, 0.14], [0.84, 0.14], [0.8, 0.09], [0, 0.09]], 48)
let rupee
/** A coin with ₹ on both sides, as one piece. */
function coin() {
  if (rupee) return rupee
  const g = group(mesh(plain.clone().rotateX(Math.PI / 2), gold))
  for (const side of [1, -1]) {
    const face = new THREE.Group(), r = 0.056, bowl = []
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 - (i / 12) * Math.PI; bowl.push(new THREE.Vector3(-0.1 + Math.cos(a) * 0.29, 0.21 + Math.sin(a) * 0.24, 0)) }
    face.add(rod([-0.36, 0.45], [0.36, 0.45], r, gold), rod([-0.36, 0.21], [0.36, 0.21], r, gold), rod([-0.36, -0.03], [-0.1, -0.03], r, gold), rod([-0.34, -0.03], [0.2, -0.54], r, gold),
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bowl), 20, r, 10), gold))
    face.position.z = side * 0.1
    if (side < 0) face.rotation.y = Math.PI
    g.add(face)
  }
  return (rupee = flatten(g))
}

export function logo() {
  const g = new THREE.Group(), p = [[-0.98, -0.66], [-0.98, 0.52], [0, -0.38], [0.98, 0.52], [0.98, -0.66]]
  for (let i = 0; i < 4; i++) g.add(rod(p[i], p[i + 1], 0.145, white))
  return show(g, (t) => { g.rotation.y = Math.sin(t * 0.5) * 0.22 })
}

/** The sun of the logo. It leads through the page and lights every scene. Radius 1. */
export function guide() {
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc24a').multiplyScalar(1.9), toneMapped: false }), rays = group(), g = group(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), fire), rays)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a), r = rod([c * 1.5, s * 1.5], [c * 1.95, s * 1.95], 0.12, fire)
    r.castShadow = false
    rays.add(r)
  }
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'), f = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [o, a] of [[0, 0.9], [0.15, 0.62], [0.3, 0.38], [0.5, 0.18], [0.75, 0.05], [1, 0]]) f.addColorStop(o, `rgb(${255 * a} ${255 * a} ${255 * a})`)
  x.fillStyle = f
  x.fillRect(0, 0, 128, 128)
  const glow = new THREE.CanvasTexture(c)
  glow.colorSpace = THREE.SRGBColorSpace
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffb04a', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  halo.scale.setScalar(9)
  halo.layers.set(1) // not mirrored in the lake
  // Brighter than white, so that it blooms; without bloom it keeps its plain colour.
  g.userData.blaze = (on) => fire.color.set('#ffc24a').multiplyScalar(on ? 1.9 : 1)
  g.add(halo, new THREE.PointLight('#ffc877', 1.15, 0, 0))
  return show(g, (t) => {
    rays.rotation.z = t * 0.25
    rays.scale.setScalar(1 + Math.sin(t * 2) * 0.05)
  })
}

/** Income and expenses: coins whirl down into a wallet. */
export function wallet() {
  const N = 34, coins = crowd(coin(), gold, N)
  const body = group(mesh(slab(6, 4.4, 0.8, 0.5, 0.2), navy, 0, 0, -0.75), mesh(slab(6, 3.7, 0.8, 0.5, 0.2), navy, 0, -0.35, 0.75),
    mesh(slab(0.4, 3.4, 0.19, 1.6, 0.1), navy, -2.8, -0.4), mesh(slab(0.4, 3.4, 0.19, 1.6, 0.1), navy, 2.8, -0.4),
    mesh(slab(2.3, 1.25, 0.6, 0.5, 0.18), blue, 2.1, -0.35, 1.05), mesh(new THREE.SphereGeometry(0.27, 32, 20), gold, 1.55, -0.35, 1.33))
  body.position.y = -2.4
  return show(group(body, coins), (t, here) => {
    for (let i = 0; i < N; i++) {
      const u = (i / N + t * 0.085) % 1, a = u * TAU * 2.2 + 1, r = 4.6 * (1 - u) ** 0.8
      set(coins, i, Math.cos(a) * r, lerp(5.6, -2.6, u ** 1.5), Math.sin(a) * r * 0.75 * (1 - u * 0.8), t * 1.3 + i, t * 1.7 + i * 2, i, 0.78 * smoothstep(u, 0, 0.08) * (1 - smoothstep(u, 0.95, 1)) * here)
    }
    coins.instanceMatrix.needsUpdate = true
    body.scale.setScalar(1 + Math.max(0, Math.sin(t * 6)) * 0.012)
  })
}

/** Due dates: the days drop into place, and the bell rings. */
export function reminder() {
  const page = group(mesh(slab(6, 6, 0.8, 0.7, 0.2), white), mesh(slab(6.06, 1.6, 0.7, 0.84, 0.2), blue, 0, 2.25))
  for (const x of [-1.6, 1.6]) page.add(rod([x, 2.7], [x, 3.6], 0.2, navy, 0.2))
  const days = [...Array(20)].map((_, i) => { const d = mesh(slab(0.8, 0.8, 0.22, 0.3, 0.1, 10), i === 13 ? orange : navy); page.add(d); return d })
  const bell = group(mesh(turned([[0, 1.05], [0.3, 1], [0.62, 0.75], [0.78, 0.3], [0.86, -0.4], [1.2, -0.85], [1.2, -0.98], [0, -0.98]]), gold), mesh(new THREE.SphereGeometry(0.28, 24, 16), gold, 0, -1.08), mesh(new THREE.TorusGeometry(0.22, 0.08, 12, 32), gold, 0, 1.2))
  bell.children.forEach((c) => { c.position.y -= 1.2 })
  bell.scale.setScalar(1.35)
  const waves = [0, 1, 2].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 64), new THREE.MeshBasicMaterial({ color: '#f0a72c', transparent: true })))
  const ring = group(bell, ...waves)
  ring.position.set(3.1, 4.6, 1.8)
  return show(group(page, ring), (t, here) => {
    days.forEach((d, i) => {
      const e = fall(here * 2.6 - 0.5 - i * 0.055)
      d.position.set(-2.1 + (i % 5) * 1.05, 0.85 - Math.floor(i / 5) * 1.03, 0.36 + (1 - e) * 9)
      d.scale.setScalar(e > 0.01 ? 1 : 0.001)
      if (i === 13) d.position.z += Math.max(0, Math.sin(t * 3)) * 0.35
    })
    const u = (t % 2.4) / 2.4
    bell.rotation.z = Math.sin(t * 22) * 0.42 * Math.exp(-u * 4) * here
    waves.forEach((w, i) => { const v = clamp(u * 1.5 - i * 0.16, 0, 1); w.position.y = -1.4; w.scale.setScalar(1.4 + v * 2.6); w.material.opacity = v ? (1 - v) * 0.8 * here : 0 })
  })
}

/** Monthly reports: December's spending, as in the app, flies together out of its parts. */
export function report() {
  const parts = [[48, blue], [17, paint('#d9a53a')], [12, paint('#5fd0f5')], [8, red], [7, paint('#8a5ba8')], [5, rose], [3, paint('#8fa3d8')]], pie = group()
  let from = Math.PI / 2
  const slices = parts.map(([share, mat]) => {
    const to = from - (share / 100) * TAU, s = new THREE.Shape()
    s.absarc(0, 0, 4, from - 0.018, to + 0.018, true)
    s.absarc(0, 0, 2.3, to + 0.03, from - 0.03, false)
    const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelSize: 0.1, bevelThickness: 0.1, bevelOffset: -0.1, bevelSegments: 4, curveSegments: 70 }).translate(0, 0, -0.45), mat)
    m.userData.way = (from + to) / 2
    from = to
    pie.add(m)
    return m
  })
  return show(group(pie), (t, here) => {
    const turn = (t * 0.7) % slices.length
    slices.forEach((s, i) => {
      const e = pop(here * 1.9 - 0.55 - i * 0.05), away = (1 - e) * 7 + Math.max(0, 1 - Math.abs(turn - i - 0.5) * 2) * 0.75, a = s.userData.way
      s.position.set(Math.cos(a) * away, Math.sin(a) * away, (1 - e) * (i % 2 ? 7 : -5) + Math.max(0, 1 - Math.abs(turn - i - 0.5) * 2) * 0.8)
      s.rotation.set((1 - e) * (i - 2), (1 - e) * 3, 0)
    })
    pie.rotation.set(-0.5, 0.35 + Math.sin(t * 0.5) * 0.15, (1 - here) * 2)
  })
}

/** To-do: one thing after the other gets its tick. */
export function todo() {
  const sheet = group(mesh(slab(5.8, 7.4, 0.8, 0.5, 0.2), navy), mesh(slab(5.1, 6.3, 0.5, 0.3, 0.1), white, 0, -0.25, 0.22), mesh(slab(2.6, 1, 0.45, 0.9, 0.2), orange, 0, 3.6, 0.1))
  const rows = [1.75, 0.35, -1.05, -2.45].map((y, i) => {
    const tick = group(rod([-0.32, 0.02], [-0.06, -0.26], 0.13, white), rod([-0.06, -0.26], [0.42, 0.34], 0.13, white)), box = group(mesh(slab(1.05, 1.05, 0.3, 0.3, 0.12), orange), tick)
    tick.position.z = 0.22
    box.position.set(-1.65, y, 0.5)
    const line = rod([-0.6, y], [[1.9, 1.3, 2, 0.8][i], y], 0.15, navy, 0.42)
    sheet.add(box, line)
    return { box, tick, line }
  })
  return show(sheet, (t, here) => {
    const c = t % 6
    rows.forEach(({ box, tick, line }, i) => {
      const e = pop((c - 0.4 - i * 0.8) * 2.6) * (1 - smoothstep(c, 5.4, 5.8))
      tick.scale.setScalar(Math.max(0.001, e))
      box.rotation.y = Math.PI * 2 * smoothstep(c - i * 0.8, 0.2, 0.8)
      box.position.z = 0.5 + Math.sin(clamp((c - 0.2 - i * 0.8) * 1.6, 0, 1) * Math.PI) * 1.2
      line.scale.y = 1 - 0.12 * e
    })
    sheet.rotation.y = -0.35 + Math.sin(t * 0.6) * 0.12 + (1 - here) * 2
  })
}

/** Birthdays: the cake builds itself up, then the confetti goes off. */
export function birthday() {
  const layer = (r, h, mat, drops) => {
    const g = group(mesh(turned([[0, -h / 2], [r - 0.2, -h / 2], [r, -h / 2 + 0.2], [r, h / 2 - 0.3], [r - 0.08, h / 2 - 0.08], [r - 0.3, h / 2], [0, h / 2]], 80), mat))
    for (let i = 0; i < drops; i++) { const a = (i / drops) * TAU; g.add(mesh(new THREE.SphereGeometry(0.33, 20, 14), white, Math.cos(a) * (r - 0.12), h / 2 - 0.05, Math.sin(a) * (r - 0.12))) }
    return g
  }
  const layers = [[layer(3.4, 1.9, navy, 28), -2.6], [layer(2.5, 1.7, orange, 21), -0.75], [layer(1.6, 1.4, rose, 14), 0.85]]
  const candle = group(mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.3, 24), white), mesh(new THREE.SphereGeometry(0.27, 24, 16).scale(1, 1.6, 1), sunny, 0, 1.1)), flame = candle.children[1]
  layers.push([candle, 2.3])
  const N = 150, bits = crowd(slab(0.42, 0.26, 0.05, 0.05, 0.015, 3), new THREE.MeshPhysicalMaterial({ roughness: 0.4 }), N)
  bits.castShadow = false
  const colors = ['#f5832c', '#1d78e6', '#f3c04f', '#cb5a78', '#17a86b', '#ffffff'].map((c) => new THREE.Color(c))
  for (let i = 0; i < N; i++) bits.setColorAt(i, colors[i % 6])
  const cake = group(...layers.map(([l]) => l))
  cake.rotation.x = 0.28
  return show(group(cake, bits), (t, here) => {
    layers.forEach(([l, y], i) => { l.position.y = y + (1 - fall(here * 2.4 - 0.6 - i * 0.22)) * 13 })
    flame.scale.set(1 + Math.sin(t * 13) * 0.08, 1 + Math.sin(t * 17) * 0.14, 1)
    cake.rotation.y = t * 0.35
    const u = (t % 4.2) / 4.2, s = u * 4.2
    for (let i = 0; i < N; i++) {
      const a = i * 2.4, v = 2.2 + ((i * 37) % 23) / 6, up = 8.5 + ((i * 53) % 29) / 5, drag = (1 - Math.exp(-s * 1.4)) / 1.4
      set(bits, i, Math.cos(a) * v * drag * 1.6, 2.4 + up * drag - 1.25 * s * s * 0.75, Math.sin(a) * v * drag, s * (3 + (i % 5)), i + s * 2, s * (i % 3), here * smoothstep(u, 0, 0.03) * (1 - smoothstep(u, 0.75, 0.98)))
    }
    bits.instanceMatrix.needsUpdate = true
  })
}

/** Medicine: a capsule opens and closes; the grains inside whirl out and go back. */
export function medicine() {
  const half = turned([[0.0, 0], [1.5, 0], ...[...Array(20)].map((_, i) => { const a = (i / 19) * Math.PI / 2; return [Math.cos(a) * 1.5, 1.7 + Math.sin(a) * 1.5] })], 72)
  const top = group(mesh(half, orange)), low = group(mesh(half.clone().rotateX(Math.PI), navy))
  const N = 70, grains = crowd(new THREE.SphereGeometry(0.24, 20, 14), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }), N)
  const colors = ['#ffffff', '#f5832c', '#3b9df2'].map((c) => new THREE.Color(c))
  for (let i = 0; i < N; i++) grains.setColorAt(i, colors[i % 3])
  const g = group(top, low, grains)
  return show(g, (t, here) => {
    const c = (t % 6) / 6, open = smoothstep(c, 0.08, 0.36) * (1 - smoothstep(c, 0.72, 0.94))
    top.position.y = open * 2.3
    low.position.y = -open * 2.3
    top.rotation.y = open * 4
    for (let i = 0; i < N; i++) {
      const a = i * 2.4 + t * 1.3, h = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - h * h)
      const out = clamp(open * 1.5 - (i % 7) * 0.07, 0, 1)
      set(grains, i, Math.cos(a) * r * lerp(0.7, 3.6, out), h * lerp(0.7, 1.8, out), Math.sin(a) * r * lerp(0.7, 3.6, out), 0, 0, 0, open > 0.01 ? here : 0)
    }
    grains.instanceMatrix.needsUpdate = true
    g.rotation.set(0.25, t * 0.15, 0.55 - (1 - here) * 3)
  })
}

/** Walking: footsteps go round, and the ring of the day's goal closes behind them. */
export function walk() {
  const R = 3.7, track = mesh(new THREE.TorusGeometry(R, 0.42, 24, 120), white), ring = new THREE.TorusGeometry(R, 0.58, 24, 160), arc = mesh(ring, green), head = mesh(new THREE.SphereGeometry(0.58, 32, 20), green), tail = mesh(new THREE.SphereGeometry(0.58, 32, 20), green, 0, R)
  arc.rotation.set(0, Math.PI, Math.PI / 2)
  const foot = (mat, s) => { const f = group(mesh(new THREE.SphereGeometry(0.75, 32, 24).scale(0.8, 1.35, 0.45), mat, 0, 0.6), mesh(new THREE.SphereGeometry(0.52, 32, 24).scale(0.95, 0.95, 0.6), mat, 0, -1.05)); f.position.x = s * 0.95; f.rotation.z = -s * 0.12; return f }
  const feet = [foot(navy, -1), foot(green, 1)]
  const g = group(track, arc, head, tail, ...feet)
  // Ordered along the ring instead of round its tube, so that part of it can be drawn.
  const idx = []
  for (let i = 1; i <= 160; i++) for (let j = 1; j <= 24; j++) { const A = 161 * j + i - 1, B = A - 161; idx.push(A, B, A + 1, B, B + 1, A + 1) }
  ring.setIndex(idx)
  return show(g, (t, here) => {
    // Fills to the 3200 of 6000 steps on the app's screen.
    const u = (t % 8) / 8, p = 0.54 * smoothstep(u, 0.02, 0.75) * (1 - smoothstep(u, 0.95, 1)) * here + 0.004, a = Math.PI / 2 - p * TAU
    ring.setDrawRange(0, Math.floor(p * 160) * 24 * 6)
    head.position.set(Math.cos(a) * R, Math.sin(a) * R, 0)
    feet.forEach((f, i) => { const s = Math.sin(t * 5 + i * Math.PI); f.position.z = 0.3 + Math.max(0, s) * 1.7; f.position.y = Math.cos(t * 5 + i * Math.PI) * 0.55; f.rotation.x = -s * 0.35 })
    g.rotation.set(-0.12, 0.42 + Math.sin(t * 0.5) * 0.12 + (1 - here) * 4, 0)
  })
}

/** Water: drops fall, the glass fills, the surface swings. */
export function glass() {
  const wide = (y) => 2.05 + (y + 3.2) * 0.115, clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 })
  const cup = new THREE.Mesh(turned([[0, -3.5], [2, -3.5], [2.15, -3.35], [wide(3.4) + 0.12, 3.4], [wide(3.4), 3.46], [wide(3.4) - 0.1, 3.4], [1.95, -3.1], [0, -3.1]], 80), clear)
  cup.renderOrder = 2
  const base = new Float32Array(turned([[0, 0], [1, 0], [1, 1], [0.8, 1], [0.6, 1], [0.4, 1], [0.2, 1], [0, 1]], 56).attributes.position.array)
  const fill = mesh(turned([[0, 0], [1, 0], [1, 1], [0.8, 1], [0.6, 1], [0.4, 1], [0.2, 1], [0, 1]], 56), paint('#4aa8f5', { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0, side: THREE.DoubleSide }))
  const pts = [...Array(33)].map((_, i) => { const a = (i / 32) * Math.PI; return [Math.max(0, Math.sin(a) * Math.sin(a / 2) ** 1.5 * 0.92), Math.cos(a)] }).reverse()
  const drops = [0, 1, 2].map(() => mesh(turned(pts, 40), water))
  const g = group(fill, cup, ...drops)
  return show(g, (t, here) => {
    const u = (t % 9) / 9, level = -3.05 + 5.1 * (0.08 + 0.75 * smoothstep(u, 0, 0.72) * (1 - smoothstep(u, 0.88, 1))) * here, p = fill.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3], up = base[i * 3 + 1], bz = base[i * 3 + 2]
      const y = up ? level + (Math.sin(bx * 3 + t * 3.4) * 0.13 + Math.cos(bz * 4 - t * 2.6) * 0.09) : -3.08, r = wide(y) - 0.2
      p.setXYZ(i, bx * r, y, bz * r)
    }
    p.needsUpdate = true
    fill.geometry.computeVertexNormals()
    drops.forEach((d, i) => {
      const v = (t * 0.55 + i / 3) % 1
      d.position.set((i - 1) * 0.6, lerp(8, level, v * v), 0)
      d.scale.setScalar(u < 0.74 ? 0.62 * smoothstep(v, 0, 0.15) * (1 - smoothstep(v, 0.94, 1)) * here + 0.001 : 0.001)
    })
    g.rotation.set(0.22, 0, Math.sin(t * 0.8) * 0.05 + (1 - here) * 0.8)
  })
}

const TALL = 24
/** EMI: two piles of coins, what is borrowed and the interest on it. They follow the sliders. */
export function piles() {
  const both = [crowd(plain, blue, TALL), crowd(plain, gold, TALL)], now = [0, 0], g = group(...both)
  both[0].position.x = -1.3
  both[1].position.x = 1.3
  return show(g, (t, here, dt) => {
    const want = [loan.amount, loan.interest], most = Math.max(...want)
    both.forEach((m, k) => {
      now[k] += ((want[k] / most) * TALL * here - now[k]) * Math.min(1, dt * 6)
      for (let i = 0; i < TALL; i++) {
        // A coin that is only partly there is still falling into place.
        const e = clamp(now[k] - i, 0, 1)
        set(m, i, Math.sin(i * 7.3 + k) * 0.07, i * 0.29 - 3.4 + (1 - e) * 3, Math.cos(i * 4.1 + k) * 0.07, 0, i * 1.7, 0, Math.min(1, e * 3))
      }
      m.instanceMatrix.needsUpdate = true
    })
    g.rotation.set(0.3, Math.sin(t * 0.4) * 0.3 - 0.3, 0)
  })
}

/** Privacy: the lock snaps shut, and a ring of light runs out from it. */
export function padlock() {
  const curve = new THREE.CurvePath(), v = (x, y) => new THREE.Vector3(x, y, 0)
  curve.add(new THREE.LineCurve3(v(-1.7, -1.6), v(-1.7, 0.9)))
  curve.add(new THREE.CatmullRomCurve3([...Array(17)].map((_, i) => { const a = Math.PI - (i / 16) * Math.PI; return v(Math.cos(a) * 1.7, 0.9 + Math.sin(a) * 1.7) })))
  curve.add(new THREE.LineCurve3(v(1.7, 0.9), v(1.7, -0.4)))
  const bow = mesh(new THREE.TubeGeometry(curve, 120, 0.42, 24), steel)
  const waves = [0, 1].map(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 10, 90), new THREE.MeshBasicMaterial({ color: '#ffd873', transparent: true })))
  const lock = group(bow, mesh(slab(5.8, 4.7, 1.1, 2.1, 0.45), gold, 0, -2.6), mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 40).rotateX(Math.PI / 2), navy, 0, -2.3, 1.05), rod([0, -2.5], [0, -3.5], 0.24, navy, 0.93))
  return show(group(lock, ...waves), (t, here) => {
    const c = t % 5, shut = here * smoothstep(c, 0.5, 0.72) * (1 - smoothstep(c, 4.3, 4.9)), hit = clamp((c - 0.7) / 1.5, 0, 1)
    bow.position.y = 1.5 * (1 - shut)
    lock.scale.setScalar(1 + (hit > 0 && hit < 1 ? Math.sin(hit * 22) * 0.05 * (1 - hit) ** 3 : 0))
    lock.rotation.set(0.05, 0.4 + Math.sin(t * 0.5) * 0.25 - (1 - here) * 3, 0)
    waves.forEach((w, i) => { const e = clamp(hit * 1.2 - i * 0.18, 0, 1); w.position.set(0, -1.6, 0); w.scale.setScalar(3 + e * 8); w.material.opacity = e ? (1 - e) * here : 0 })
  })
}
