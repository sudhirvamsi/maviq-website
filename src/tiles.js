// The app's services as glass bubbles: its own icons, given depth, with the name underneath.
import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toolGroups } from './content.js'

const paint = (color, o) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.15, ...o })
const ball = new THREE.SphereGeometry(1.5, 48, 32)
/** Thin glass: clear in the middle, bright and many-coloured towards the rim. */
const glass = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 n, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 n, v;
    void main() {
      vec3 N = normalize(n);
      float f = pow(1.0 - max(dot(N, normalize(v)), 0.0), 2.2);
      vec3 film = 0.5 + 0.5 * cos(6.2832 * (f * 0.9 + N.y * 0.35 + vec3(0.0, 0.33, 0.62)));
      float shine = pow(max(dot(N, normalize(vec3(-0.5, 0.65, 0.6))), 0.0), 70.0) * 1.6 + pow(max(dot(N, normalize(vec3(0.55, -0.6, 0.55))), 0.0), 26.0) * 0.35;
      float a = clamp(f * 0.85 + shine + 0.1, 0.0, 1.0);
      gl_FragColor = vec4(mix(vec3(0.55, 0.72, 1.0), film * 1.25, 0.55) * (0.55 + f) + shine, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})
const inks = new Map()
/** The icons' navy would drown in the dark world; there it is white. */
const ink = (c) => {
  if (c.toLowerCase() === '#12306b') c = '#ffffff'
  if (!inks.has(c)) inks.set(c, paint(c)); return inks.get(c) }

/** One geometry for each colour of the icon. Later parts of the drawing stand higher. */
function solid(svg) {
  const parts = new Map()
  const put = (color, geo, z) => {
    geo.translate(0, 0, z)
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    if (!parts.has(color)) parts.set(color, [])
    parts.get(color).push(g)
  }
  new SVGLoader().parse(svg).paths.forEach((path, i) => {
    const { fill, stroke, strokeWidth } = path.userData.style, z = i * 1.1
    if (fill && fill !== 'none') for (const shape of path.toShapes()) put(fill, new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelSize: 0.5, bevelThickness: 0.5, bevelOffset: -0.5, bevelSegments: 3, curveSegments: 14 }), z)
    if (stroke && stroke !== 'none') for (const sub of path.subPaths) {
      const pts = sub.getPoints(10).filter((p, k, all) => !k || p.distanceTo(all[k - 1]) > 0.01), r = strokeWidth / 2
      for (let k = 0; k < pts.length; k++) {
        put(stroke, new THREE.SphereGeometry(r, 12, 8).translate(pts[k].x, pts[k].y, 0), z + 2.4)
        if (k) put(stroke, new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(pts[k - 1].x, pts[k - 1].y, 0), new THREE.Vector3(pts[k].x, pts[k].y, 0)), 1, r, 12), z + 2.4)
      }
    }
  })
  return [...parts].map(([color, list]) => {
    // SVG counts downwards: turned over about the x axis, with depth put right again.
    const g = mergeGeometries(list).translate(-32, -32, 0).scale(0.052, -0.052, 0.052)
    const p = g.attributes.position.array, n = g.attributes.normal.array
    for (const a of [p, n]) for (let t = 0; t < a.length; t += 9) for (let k = 0; k < 3; k++) [a[t + 3 + k], a[t + 6 + k]] = [a[t + 6 + k], a[t + 3 + k]]
    return [ink(color), g]
  })
}
function label(name) {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 120 }), x = c.getContext('2d')
  let size = 62
  do x.font = `600 ${--size}px 'Host Grotesk Variable', Arial, sans-serif`
  while (x.measureText(name).width > 430)
  const w = x.measureText(name).width + 64
  x.fillStyle = 'rgb(8 11 44 / 0.86)'
  x.beginPath()
  x.roundRect(256 - w / 2, 12, w, 96, 48)
  x.fill()
  x.fillStyle = '#fff'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(name, 256, 63)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.797), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }))
  m.position.set(0, -1.5, 0.9)
  m.renderOrder = 3
  m.layers.set(1) // not mirrored in the lake
  return m
}

export async function loadTiles() {
  await document.fonts.load("600 40px 'Host Grotesk Variable'").catch(() => {})
  const all = toolGroups.flatMap((g) => g.tools.map(([id, name]) => ({ id, name })))
  const made = await Promise.all(all.map(async ({ id, name }) => {
    const res = await fetch(`./icons/${id}.svg`)
    if (!res.ok) throw new Error(`Icon ${id}: ${res.status}`)
    const tile = new THREE.Group(), add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.castShadow = m.receiveShadow = true
      tile.add(m)
    }
    for (const [mat, geo] of solid(await res.text())) add(geo, mat, 0, 0.12, -0.1)
    const bubble = new THREE.Mesh(ball, glass)
    bubble.renderOrder = 2
    tile.add(bubble)
    tile.add(label(name))
    return [id, tile]
  }))
  return new Map(made)
}
