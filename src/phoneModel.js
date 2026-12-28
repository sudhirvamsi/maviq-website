// The phone itself, shared by the live 3D on the page and by the pictures in render/.
// THREE is handed in, as the two use different versions of it.
const W = 7.1, SCREEN = 6.78, H = (SCREEN * 1382) / 694 + (W - SCREEN), DEPTH = 0.78, R = 0.98

function rounded(THREE, w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0)
  s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI)
  s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return s
}
const solid = (THREE, shape, depth, bevel) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 10, curveSegments: 40 })
  return g.translate(0, 0, -(depth - bevel * 2) / 2)
}
/** [map] is the picture on the screen. */
export function buildPhone(THREE, map) {
  const physical = (o) => new THREE.MeshPhysicalMaterial(o)
  const g = new THREE.Group()
  const metal = physical({ color: '#8f949d', metalness: 1, roughness: 0.27 })
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  add(solid(THREE, rounded(THREE, W, H, R), DEPTH, 0.2), metal)
  // Front glass, then the picture just under its surface.
  add(solid(THREE, rounded(THREE, W - 0.12, H - 0.12, R - 0.06), 0.1, 0.04), physical({ color: '#050506', roughness: 0.06 }), 0, 0, DEPTH / 2)
  const geo = new THREE.ShapeGeometry(rounded(THREE, SCREEN, H - (W - SCREEN), R - 0.17), 40)
  const p = geo.attributes.position, uv = geo.attributes.uv, sh = H - (W - SCREEN)
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / SCREEN + 0.5, p.getY(i) / sh + 0.5)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  add(geo, physical({ color: '#000', emissive: '#fff', emissiveMap: map, roughness: 0.09, specularIntensity: 0.3 }), 0, 0, DEPTH / 2 + 0.053)
  add(solid(THREE, rounded(THREE, 0.1, 1.05, 0.05), 0.3, 0.04), metal, W / 2 + 0.02, 2.1, 0)
  add(solid(THREE, rounded(THREE, 0.1, 1.9, 0.05), 0.3, 0.04), metal, W / 2 + 0.02, 4, 0)
  return g
}
