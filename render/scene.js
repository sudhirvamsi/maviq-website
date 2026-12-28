// The MAVIQ product pictures: a phone built from scratch, lit like in a studio.
import * as THREE from 'three'
import { WebGLPathTracer } from 'three-gpu-pathtracer'
import { buildPhone } from '../src/phoneModel.js'

/** A soft lamp: a glowing panel that faces the middle of the scene. */
function lamp(scene, [x, y, z], w, h, power, color = '#fff') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: power, side: THREE.DoubleSide }))
  m.position.set(x, y, z)
  m.lookAt(0, 0, 0)
  scene.add(m)
}

const deg = THREE.MathUtils.degToRad
async function place(scene, screen, pos, rot) {
  const p = buildPhone(THREE, await new THREE.TextureLoader().loadAsync(screen))
  p.position.set(...pos)
  p.rotation.set(...rot.map(deg))
  scene.add(p)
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
  // Stands in for the live phone where there is no 3D; same view as in src/phone3d.js.
  turn: { size: [1000, 1240], fov: 24, eye: [0, 0, 37], look: [0, 0, 0], sky: 0.05, black: true, async build(s) {
    lamp(s, [-30, 14, 12], 14, 44, 2.6)
    lamp(s, [30, 8, 20], 9, 44, 4.5, '#c4dbff')
    lamp(s, [0, 34, 0], 60, 12, 2.6)
    await place(s, 'expenses', [0, 0, 0], [0, 0, 0])
  } },
  daily: { size: [1200, 1300], fov: 22, eye: [0, 0, 43], look: [0, 0, 0], sky: 0.55, async build(s) { studio(s); await place(s, 'daily', [0, 0, 0], [-10, 28, 7]) } },
  health: { size: [1200, 1300], fov: 22, eye: [0, 0, 43], look: [0, 0, 0], sky: 0.55, async build(s) { studio(s); await place(s, 'health', [0, 0, 0], [-10, -28, -7]) } },
}

window.shoot = async (name, samples, scale) => {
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
  await shot.build(scene)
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
  scene.updateMatrixWorld(true)
  tracer.setScene(scene, camera)
  while (tracer.samples < samples) {
    tracer.renderSample()
    await new Promise(requestAnimationFrame)
  }
  return renderer.domElement.toDataURL('image/png')
}
