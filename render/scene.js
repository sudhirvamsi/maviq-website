// The MAVIQ product pictures: a phone built from scratch, lit like in a studio.
import * as THREE from 'three'
import { WebGLPathTracer } from 'three-gpu-pathtracer'

const W = 7.1, SCREEN = 6.78, H = (SCREEN * 1382) / 694 + (W - SCREEN), DEPTH = 0.78, R = 0.98

function rounded(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return s
}
const solid = (shape, depth, bevel) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 10, curveSegments: 40 })
  return g.translate(0, 0, -(depth - bevel * 2) / 2)
}
const physical = (o) => new THREE.MeshPhysicalMaterial(o)

async function phone(screen) {
  const g = new THREE.Group()
  const metal = physical({ color: '#8f949d', metalness: 1, roughness: 0.27 })
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  add(solid(rounded(W, H, R), DEPTH, 0.2), metal)
  // Front glass, then the picture just under its surface.
  add(solid(rounded(W - 0.12, H - 0.12, R - 0.06), 0.1, 0.04), physical({ color: '#050506', roughness: 0.06 }), 0, 0, DEPTH / 2)
  const geo = new THREE.ShapeGeometry(rounded(SCREEN, H - (W - SCREEN), R - 0.17), 40)
  const p = geo.attributes.position, uv = geo.attributes.uv, sh = H - (W - SCREEN)
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SCREEN + 0.5, p.getY(i) / sh + 0.5)
  const map = await new THREE.TextureLoader().loadAsync(screen)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  add(geo, physical({ color: '#000', emissive: '#fff', emissiveMap: map, roughness: 0.09, specularIntensity: 0.3 }), 0, 0, DEPTH / 2 + 0.053)
  add(solid(rounded(0.1, 1.05, 0.05), 0.3, 0.04), metal, W / 2 + 0.02, 2.1, 0)
  add(solid(rounded(0.1, 1.9, 0.05), 0.3, 0.04), metal, W / 2 + 0.02, 4, 0)
  return g
}

/** A soft lamp: a glowing panel that faces the middle of the scene. */
function lamp(scene, [x, y, z], w, h, power, color = '#fff') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: power, side: THREE.DoubleSide }))
  m.position.set(x, y, z)
  m.lookAt(0, 0, 0)
  scene.add(m)
}

const deg = THREE.MathUtils.degToRad
async function place(scene, screen, pos, rot) {
  const p = await phone(screen)
  p.position.set(...pos)
  p.rotation.set(...rot.map(deg))
  scene.add(p)
  return p
}

const studio = (scene) => {
  lamp(scene, [-26, 12, 10], 10, 34, 5)
  lamp(scene, [26, 12, 10], 10, 34, 5)
  lamp(scene, [0, 32, 4], 40, 12, 4)
}
const shots = {
  hero: { size: [2400, 1440], fov: 19, eye: [0, 0.3, 47], look: [0, 0, 0], sky: 0.55, async build(s) {
    studio(s)
    await place(s, 'daily', [-8.6, -0.5, -4], [0, 33, 0])
    await place(s, 'health', [8.6, -0.5, -4], [0, -33, 0])
    await place(s, 'home', [0, 0, 2.5], [0, 0, 0])
  } },
  money: { size: [2400, 1300], fov: 26, eye: [0, 0, 40], look: [0, 0, 0], sky: 0.07, black: true, async build(s) {
    lamp(s, [-30, 16, 14], 16, 40, 2.4)
    lamp(s, [30, 20, 6], 16, 40, 2.4, '#a9ccff')
    lamp(s, [0, 34, 2], 60, 14, 2.6)
    const flat = [-42, 14, 32]
    await place(s, 'expenses', [-9, -1.7, 0], flat)
    await place(s, 'reports', [-0.1, 0, 0], flat)
    await place(s, 'payments', [8.8, 1.7, 0], flat)
  } },
  // The phone turns from its edge to its front while the page is scrolled.
  turn: { size: [1000, 1240], fov: 24, eye: [0, 0, 37], look: [0, 0, 0], sky: 0.05, black: true, async build(s) {
    lamp(s, [-30, 14, 12], 14, 44, 2.6)
    lamp(s, [30, 8, 20], 9, 44, 4.5, '#c4dbff')
    lamp(s, [0, 34, 0], 60, 12, 2.6)
    const p = await place(s, 'expenses', [0, 0, 0], [0, 0, 0])
    return (t) => {
      const left = (1 - t) ** 1.6
      p.rotation.set(deg(-12 * left), deg(-86 * left), deg(16 * left))
    }
  } },
  daily: { size: [1200, 1300], fov: 22, eye: [0, 0, 43], look: [0, 0, 0], sky: 0.55, async build(s) { studio(s); await place(s, 'daily', [0, 0, 0], [-10, 28, 7]) } },
  health: { size: [1200, 1300], fov: 22, eye: [0, 0, 43], look: [0, 0, 0], sky: 0.55, async build(s) { studio(s); await place(s, 'health', [0, 0, 0], [-10, -28, -7]) } },
}

window.shoot = async (name, samples, scale, frames = 1) => {
  const shot = shots[name], [w, h] = shot.size.map((v) => v * scale)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(w, h)
  renderer.setClearColor('#000', shot.black ? 1 : 0)
  // Keeps the app's own colours exactly as they are on a phone.
  renderer.toneMapping = THREE.NoToneMapping
  document.body.replaceChildren(renderer.domElement)
  const load = THREE.TextureLoader.prototype.loadAsync
  THREE.TextureLoader.prototype.loadAsync = function (n) { return load.call(this, window.screens[n]) }
  const scene = new THREE.Scene()
  if (shot.black) scene.background = new THREE.Color('#000')
  const pose = await shot.build(scene)
  THREE.TextureLoader.prototype.loadAsync = load
  if (shot.sky) {
    const n = 64, d = new Float32Array(n * n * 4)
    for (let i = 0; i < n * n; i++) d.set([1, 1, 1.03, 1].map((v) => v * (0.35 + 0.65 * (Math.floor(i / n) / n))), i * 4)
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType)
    t.mapping = THREE.EquirectangularReflectionMapping
    t.minFilter = t.magFilter = THREE.LinearFilter
    t.needsUpdate = true
    scene.environment = t
    scene.environmentIntensity = shot.sky
  }
  const camera = new THREE.PerspectiveCamera(shot.fov, w / h, 0.1, 200)
  camera.position.set(...shot.eye)
  camera.lookAt(...shot.look)
  const tracer = new WebGLPathTracer(renderer)
  tracer.tiles.set(2, 2)
  tracer.bounces = 5
  tracer.filterGlossyFactor = 0.4
  tracer.renderToCanvas = true
  tracer.rasterizeScene = false
  tracer.minSamples = 1
  tracer.renderDelay = tracer.fadeDuration = 0
  // One picture per call, so that a long film does not pile up in memory.
  window.frame = async (i) => {
    const last = i === frames - 1
    if (typeof pose === 'function') pose(frames > 1 ? i / (frames - 1) : 1)
    scene.updateMatrixWorld(true)
    camera.updateMatrixWorld(true)
    tracer.setScene(scene, camera)
    tracer.reset()
    while (tracer.samples < (last && frames > 1 ? samples * 4 : samples)) {
      tracer.renderSample()
      await new Promise(requestAnimationFrame)
    }
    return renderer.domElement.toDataURL('image/png')
  }
}
