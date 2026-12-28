// A present-day Android phone, measured in centimetres: 70.6 x 145.7 x 7.9 mm.
import * as THREE from 'three'

export const W = 7.06, H = 14.57, D = 0.79
const R = 1.02, SW = 6.74, SH = (SW * 1470) / 694

/** Points round a rounded rectangle, each with the direction it faces. */
function outline(w, h, r, seg = 28) {
  const pts = []
  const corners = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]
  for (const [sx, sy, q] of corners) for (let i = 0; i <= seg; i++) {
    const a = (q + i / seg) * Math.PI / 2, nx = Math.cos(a), ny = Math.sin(a)
    pts.push([sx * (w / 2 - r) + nx * r, sy * (h / 2 - r) + ny * r, nx, ny])
  }
  return pts
}
const slabs = new Map()
/** A plate with softly rounded edges and true normals, so that reflections run smoothly round the corners. */
export function slab(w, h, r, d, bevel, seg = 28) {
  const key = [w, h, r, d, bevel, seg].join()
  if (slabs.has(key)) return slabs.get(key)
  const ring = outline(w, h, r, seg), n = ring.length, pos = [], nor = [], idx = [], B = 6
  const profile = []
  for (let i = 0; i <= B; i++) { const a = (-1 + i / B) * Math.PI / 2; profile.push([a, -d / 2 + bevel]) }
  for (let i = 0; i <= B; i++) { const a = (i / B) * Math.PI / 2; profile.push([a, d / 2 - bevel]) }
  for (const [a, z] of profile) for (const [x, y, nx, ny] of ring) {
    const c = Math.cos(a), s = Math.sin(a)
    pos.push(x - nx * bevel * (1 - c), y - ny * bevel * (1 - c), z + s * bevel)
    nor.push(nx * c, ny * c, s)
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n)
    idx.push(a, b, b + n, a, b + n, a + n)
  }
  for (const side of [-1, 1]) {
    const from = pos.length / 3, row = side < 0 ? 0 : (profile.length - 1) * n
    pos.push(0, 0, side * d / 2)
    nor.push(0, 0, side)
    for (let i = 0; i < n; i++) {
      pos.push(...pos.slice((row + i) * 3, (row + i) * 3 + 3))
      nor.push(0, 0, side)
    }
    for (let i = 0; i < n; i++) {
      const a = from + 1 + i, b = from + 1 + ((i + 1) % n)
      idx.push(from, ...(side > 0 ? [a, b] : [b, a]))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setIndex(idx)
  slabs.set(key, g)
  return g
}

let screenShape
function screenGeometry() {
  if (screenShape) return screenShape
  const s = new THREE.Shape(outline(SW, SH, R - 0.17).map(([x, y]) => new THREE.Vector2(x, y)))
  screenShape = new THREE.ShapeGeometry(s)
  const p = screenShape.attributes.position, uv = screenShape.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SW + 0.5, p.getY(i) / SH + 0.5)
  return screenShape
}

const physical = (o) => new THREE.MeshPhysicalMaterial(o)
let kit
const materials = () => kit ??= {
  frame: physical({ color: '#8d9bb3', metalness: 1, roughness: 0.3 }),
  button: physical({ color: '#9aa7bd', metalness: 1, roughness: 0.24 }),
  band: physical({ color: '#5d6a80', roughness: 0.55 }),
  black: physical({ color: '#040506', roughness: 0.12 }),
  hole: new THREE.MeshBasicMaterial({ color: '#07080a' }),
  // Frosted glass
  back: physical({ color: '#23447f', metalness: 0.35, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
  island: physical({ color: '#1d3a70', metalness: 0.45, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  ring: physical({ color: '#b9c5d8', metalness: 1, roughness: 0.18 }),
  barrel: physical({ color: '#0b0d12', metalness: 0.6, roughness: 0.4 }),
  coating: physical({ color: '#0a1230', metalness: 0.9, roughness: 0.08, iridescence: 1, iridescenceIOR: 1.8 }),
  lens: physical({ color: '#000', roughness: 0.02, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  // Only the reflections of the cover glass; the picture beneath keeps the app's own colours.
  glass: physical({ color: '#000', roughness: 0.04, specularIntensity: 0.28, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  flash: physical({ color: '#fff3d6', roughness: 0.35, emissive: '#fff0c9', emissiveIntensity: 0.25 }),
}
const discs = new Map()
const disc = (r, h) => {
  const key = r + ',' + h
  if (!discs.has(key)) discs.set(key, new THREE.CylinderGeometry(r, r, h, 56).rotateX(Math.PI / 2))
  return discs.get(key)
}

/** Returns the phone; phone.userData.show(texture) puts a picture on its screen. */
export function buildPhone(picture) {
  const m = materials(), phone = new THREE.Group()
  const add = (geo, mat, x = 0, y = 0, z = 0, to = phone) => {
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = !mat.transparent
    to.add(mesh)
    return mesh
  }
  // Body: metal frame with glass let in on both sides
  add(slab(W, H, R, D, 0.13), m.frame).receiveShadow = true
  add(slab(W - 0.14, H - 0.14, R - 0.07, 0.06, 0.025), m.black, 0, 0, D / 2)
  add(slab(W - 0.14, H - 0.14, R - 0.07, 0.06, 0.03), m.back, 0, 0, -D / 2).receiveShadow = true

  // Front
  const front = D / 2 + 0.031
  const screen = new THREE.MeshBasicMaterial({ map: picture, toneMapped: false })
  add(screenGeometry(), screen, 0, 0, front).castShadow = false
  const eye = [0, SH / 2 - 0.5]
  add(disc(0.165, 0.004), m.hole, ...eye, front + 0.001)
  add(disc(0.085, 0.004), m.coating, ...eye, front + 0.002)
  add(slab(1.15, 0.045, 0.022, 0.02, 0.005, 8), m.hole, 0, H / 2 - 0.105, front - 0.008)
  add(screenGeometry(), m.glass, 0, 0, front + 0.008)

  // Sides: aerial gaps, buttons, charging port, speaker
  for (const y of [H / 2 - 1.5, -H / 2 + 1.5]) for (const x of [-1, 1]) add(new THREE.BoxGeometry(0.012, 0.055, D - 0.25), m.band, x * W / 2, y)
  for (const [x, y] of [[-1.9, 1], [1.9, -1]]) add(new THREE.BoxGeometry(0.055, 0.012, D - 0.25), m.band, x, y * H / 2)
  for (const [len, y] of [[1.95, 3.1], [1.05, 1.05]]) add(slab(len, 0.26, 0.129, 0.09, 0.035, 10), m.button, W / 2 + 0.018, y).rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ')
  const under = (w, h, x) => { add(slab(w, h, Math.min(w, h) / 2 - 0.001, 0.02, 0.004, 10), m.hole, x, -H / 2 - 0.0005).rotation.x = Math.PI / 2 }
  under(0.9, 0.3, 0)
  for (let i = 0; i < 6; i++) under(0.11, 0.11, 1.0 + i * 0.2)
  under(0.08, 0.08, -0.85)

  // Back: a raised island with three cameras
  const cam = new THREE.Group()
  cam.position.set(W / 2 - 1.42, H / 2 - 2.86, -D / 2 - 0.03)
  cam.rotation.y = Math.PI
  phone.add(cam)
  add(slab(1.9, 4.75, 0.95, 0.22, 0.08), m.island, 0, 0, 0.08, cam)
  for (const [y, r] of [[1.42, 0.66], [0, 0.66], [-1.42, 0.66]]) {
    add(new THREE.TorusGeometry(r, 0.05, 14, 64), m.ring, 0, y, 0.2, cam)
    add(disc(r, 0.1), m.barrel, 0, y, 0.18, cam)
    add(new THREE.TorusGeometry(r * 0.72, 0.022, 10, 56), m.black, 0, y, 0.235, cam)
    add(disc(r * 0.56, 0.02), m.hole, 0, y, 0.23, cam)
    add(new THREE.SphereGeometry(r * 0.42, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.22), m.coating, 0, y, 0.236, cam)
    add(disc(r, 0.01), m.lens, 0, y, 0.262, cam)
  }
  add(disc(0.2, 0.03), m.ring, 1.4, 1.42, 0.005, cam)
  add(disc(0.16, 0.04), m.flash, 1.4, 1.42, 0.008, cam)

  phone.userData.show = (map) => { if (screen.map !== map) screen.map = map }
  return phone
}

export async function loadPicture(url, renderer) {
  const map = await new THREE.TextureLoader().loadAsync(url)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  return map
}

/** What metal and glass reflect: a bright studio with long soft lamps and dark gaps between them. */
export function studio(renderer) {
  const room = new THREE.Scene()
  const lamp = ([x, y, z], w, h, power, color = '#fff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  lamp([-30, 12, 10], 12, 46, 5)
  lamp([30, 10, 16], 8, 46, 6, '#dbe8ff')
  lamp([0, 34, 4], 50, 16, 4.5)
  lamp([-14, 6, -32], 12, 40, 4)
  lamp([18, 8, -30], 6, 40, 5, '#ffe9cc')
  lamp([0, -34, 0], 60, 60, 0.5)
  room.background = new THREE.Color(0.34, 0.36, 0.4)
  const maker = new THREE.PMREMGenerator(renderer)
  const map = maker.fromScene(room, 0.012, 0.1, 200).texture
  maker.dispose()
  return map
}
