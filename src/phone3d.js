// The live phone. Loaded only when the reader comes near it.
import * as THREE from 'three'
import { buildPhone } from './phoneModel.js'

const deg = THREE.MathUtils.degToRad
/** How much larger than the still picture the canvas is; see .film canvas. */
const ROOM = 1.4

/** Soft lamps on black, as the phone's metal and glass reflect them. */
function studio(renderer) {
  const room = new THREE.Scene()
  const lamp = ([x, y, z], w, h, power, color = '#fff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  lamp([-30, 14, 12], 14, 44, 2.6)
  lamp([30, 8, 20], 9, 44, 4.5, '#c4dbff')
  lamp([0, 34, 0], 60, 12, 2.6)
  room.background = new THREE.Color(0.05, 0.05, 0.055)
  const maker = new THREE.PMREMGenerator(renderer)
  const map = maker.fromScene(room, 0.01, 0.1, 200).texture
  maker.dispose()
  return map
}

export async function createPhone(canvas, screen) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const map = await new THREE.TextureLoader().loadAsync(screen)
  map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const phone = buildPhone(THREE, map)
  scene.add(phone)
  const camera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(deg(12)) * ROOM)), 1000 / 1240, 1, 100)
  camera.position.z = 37
  let sharpness = Math.min(devicePixelRatio, 2)

  const resize = () => {
    renderer.setPixelRatio(sharpness)
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  }
  resize()
  return {
    resize,
    /** For phones that cannot keep up: fewer pixels, same movement. */
    lighten() {
      if (sharpness <= 1) return
      sharpness = Math.max(1, sharpness - 0.5)
      resize()
    },
    /** 0 is the edge, close by; 1 is the front. */
    draw(t) {
      const left = (1 - t) ** 1.4
      phone.rotation.set(deg(-12 * left), deg(-86 * left), deg(16 * left))
      phone.scale.setScalar(1 + 0.32 * left)
      renderer.render(scene, camera)
    },
    dispose() {
      renderer.dispose()
    },
  }
}
