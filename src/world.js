// The 3D layer: one canvas over the page. Everything in it hangs on the .slot boxes of the layout.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { buildPhone, loadPicture, studio } from './phoneModel.js'
import * as make from './props.js'
import { buildSky } from './sky.js'
import { loadTiles } from './tiles.js'
import { toolGroups } from './content.js'

const deg = THREE.MathUtils.degToRad, TAU = Math.PI * 2, { lerp, clamp, smoothstep } = THREE.MathUtils
const FOV = 22, VIEW = 20
const DISTANCE = VIEW / 2 / Math.tan(deg(FOV / 2))

// Over the lake only the main features float, the ones with a scene of their own.
const main = ['expenses', 'payments', 'reports', 'todo', 'birthdays', 'medicine', 'walking', 'water', 'emi']
const ids = (name) => toolGroups.find((g) => g.name === name).tools.map(([id]) => id)
/**
 * show: the feature itself, large, as [name in props.js, size, x, y].
 * hue: the light behind it. tiles: the services that float round it. screen: what the small phone behind shows; phone: where it stands, and its turn.
 */
const back = [3.6, 0.9, -5, 0.72], left = [-3.6, 0.9, -5, 0.72]
const scenes = {
  hero: { show: ['logo', 3.1, 0, -0.6], galaxy: true, tiles: main },
  expenses: { hue: '#c98a1c', show: ['wallet', 1.2, -0.8, -0.6], tiles: ['expenses', 'accounts', 'messages', 'tracker'], screen: 'expenses', phone: back, turn: [6, -24, 6] },
  payments: { hue: '#2f6bff', show: ['reminder', 1.05, -1.2, -1], tiles: ['payments', 'loans', 'tracker'], screen: 'payments', phone: back, turn: [5, -26, 6] },
  reports: { hue: '#7a4dff', show: ['report', 1.25, -0.8, -0.4], tiles: ['reports', 'budgets', 'savings'], screen: 'reports', phone: back, turn: [6, -24, 6] },
  todo: { hue: '#ff7a2f', show: ['todo', 1.15, 1, -0.4], tiles: ['todo', 'notes', 'shopping'], screen: 'daily', phone: left, turn: [5, 24, -6] },
  birthday: { hue: '#ff3f86', show: ['birthday', 1.15, 0, -1], tiles: ['birthdays'] },
  medicine: { hue: '#ff8a3c', show: ['medicine', 1.3, 0, 0], tiles: ['medicine'] },
  walk: { hue: '#14c481', show: ['walk', 1.2, 0.8, -0.4], tiles: ['walking', 'weight', 'bmi'], screen: 'health', phone: left, turn: [6, 24, -6] },
  water: { hue: '#1aa3ff', show: ['glass', 1.25, 0, -1.2], tiles: ['water', 'health_notes'] },
  loan: { hue: '#4d6bff', show: ['piles', 1.7, 0, -0.6], tiles: ids('Calculators'), fan: true },
  privacy: { hue: '#d9971f', show: ['padlock', 1.15, 0, 0.9], tiles: [] },
  end: { show: ['logo', 3.1, 0, -0.6], tiles: main, galaxy: true },
}

export async function createWorld(canvas, page, { calm, loaded }) {
  const slots = [...page.querySelectorAll('[data-slot]')], lake = page.querySelectorAll('[data-lake]')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const names = [...new Set(Object.values(scenes).map((s) => s.screen).filter(Boolean))]
  const tiles = await loadTiles()
  loaded(0.7)
  const pictures = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadPicture(`./screens/${n}.webp`, renderer)])))

  const stage = new THREE.Scene()
  stage.environment = studio(renderer)
  stage.environmentIntensity = 0.62
  const sun = new THREE.DirectionalLight('#dfe6ff', 1.5)
  sun.position.set(-9, 15, 22)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05
  sun.shadow.radius = 5
  stage.add(sun)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 5, 140)
  camera.position.z = DISTANCE
  camera.layers.enable(1)

  const sky = buildSky(), air = sky.material.uniforms
  stage.add(sky)
  const guide = make.guide()
  stage.add(guide)
  // What floats over the lake, drawn once more for its reflection.
  const twin = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType })
  air.uTwin.value = twin.texture
  let composer, bloom

  const acts = slots.map((slot) => {
    const plan = scenes[slot.dataset.slot], root = new THREE.Group(), [name, size, x, y] = plan.show
    const star = make[name](), holder = new THREE.Group()
    holder.add(star)
    root.add(holder)
    const ring = plan.tiles.map((id) => { const t = tiles.get(id).clone(); root.add(t); return t })
    stage.add(root)
    return { slot, plan, root, star, holder, size, x0: x, y0: y, ring, spin: 0, speed: 0, hue: new THREE.Color(plan.hue ?? '#000') }
  })
  acts.forEach((a) => a.hue.convertLinearToSRGB())
  const phones = [0, 1].map(() => { const p = buildPhone(pictures.expenses); stage.add(p); return p })

  let stacked, wide, tall, sharpness = Math.min(devicePixelRatio, 2), top = 0
  const resize = () => {
    // Narrow pages: each scene keeps its own phone, which scrolls along with the text.
    stacked = calm || innerWidth < 800
    canvas.classList.toggle('stacked', stacked)
    wide = canvas.clientWidth
    tall = canvas.clientHeight
    renderer.setPixelRatio(sharpness)
    renderer.setSize(wide, tall, false)
    twin.setSize(Math.ceil(wide / 2), Math.ceil(tall / 2))
    if (!stacked && !composer) {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }))
      bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.75, 1.15)
      composer.addPass(new RenderPass(stage, camera))
      composer.addPass(bloom)
      composer.addPass(new OutputPass())
    }
    guide.userData.blaze(!stacked)
    composer?.setPixelRatio(sharpness)
    composer?.setSize(wide, tall)
    camera.aspect = wide / tall
    camera.updateProjectionMatrix()
    const x = (VIEW / 2) * camera.aspect + 2, s = sun.shadow.camera
    Object.assign(s, { left: -x, right: x, top: VIEW / 2 + 4, bottom: -VIEW / 2 - 4, near: 1, far: 60 })
    s.updateProjectionMatrix()
  }

  // Dragging turns a scene, and it runs on for a while.
  let grabbed = null
  const down = (e) => {
    const act = acts.find((a) => a.slot === e.currentTarget)
    grabbed = { act, x: e.clientX, from: act.spin }
    act.slot.setPointerCapture(e.pointerId)
  }
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  const move = (e) => {
    if (grabbed) {
      const spin = grabbed.from + (e.clientX - grabbed.x) * 0.008
      grabbed.act.speed = lerp(grabbed.act.speed, (spin - grabbed.act.spin) * 60, 0.3)
      grabbed.act.spin = spin
    }
    if (e.pointerType !== 'mouse') return
    pointer.x = (e.clientX / innerWidth) * 2 - 1
    pointer.y = (e.clientY / innerHeight) * 2 - 1
  }
  const up = () => { grabbed = null }
  slots.forEach((s) => s.addEventListener('pointerdown', down))
  addEventListener('pointermove', move)
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)

  const unit = () => VIEW / tall
  const measure = () => {
    for (const a of acts) {
      const b = a.slot.getBoundingClientRect(), offset = scrollY - top
      a.mid = b.top + b.height / 2
      a.near = clamp(Math.abs(a.mid - innerHeight / 2) / innerHeight, 0, 2)
      a.x = (b.left + b.width / 2 - wide / 2) * unit()
      a.y = (tall / 2 - a.mid - offset) * unit()
      // A scene is about 17 high and 13 wide.
      a.scale = Math.min((b.height * unit()) / 17, (b.width * unit()) / (a.plan.galaxy ? 13 : 13.5))
      a.half = (b.width * unit()) / a.scale / 2
    }
  }
  const pose = (phone, a, time) => {
    const [x, y, z] = a.plan.turn, [px, py, pz, size] = a.plan.phone, sway = calm ? 0 : Math.sin(time * 0.5) * 5
    phone.position.set(a.x + px * a.scale, a.y + (py + (calm ? 0 : Math.sin(time * 0.8) * 0.15)) * a.scale, pz * a.scale)
    phone.scale.setScalar(a.scale * size)
    phone.rotation.set(deg(x) + pointer.sy * 0.1, deg(y + sway) + pointer.sx * 0.2 + a.spin, deg(z))
    phone.userData.show(pictures[a.plan.screen])
  }

  let q = 0, last = 0, slow = 0, running = 0, born = null, landed = false
  const target = () => {
    const v = innerHeight / 2
    for (let i = 0; i < acts.length - 1; i++) if (v < acts[i + 1].mid) return i + clamp((v - acts[i].mid) / (acts[i + 1].mid - acts[i].mid), 0, 1)
    return acts.length - 1
  }

  const draw = (now) => {
    const time = now / 1000, dt = Math.min(0.05, last ? time - last : 1 / 60), soft = (k) => (calm ? 1 : 1 - Math.exp(-dt * k))
    // Many slow frames in a row: draw fewer pixels.
    slow = last && time - last > 0.024 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 24 && sharpness > 1) { sharpness = Math.max(1, sharpness - 0.5); slow = 0; resize() }
    last = time
    born ??= time
    top = scrollY
    if (stacked) {
      // The canvas is part of the page here, so that scrolling by touch never shakes the picture.
      top = clamp(scrollY - (tall - innerHeight) / 2, 0, Math.max(0, page.offsetHeight - tall))
      canvas.style.transform = `translateY(${top}px)`
    } else canvas.style.transform = ''
    measure()
    if (!calm) {
      pointer.sx += (pointer.x - pointer.sx) * soft(4)
      pointer.sy += (pointer.y - pointer.sy) * soft(4)
    }
    for (const a of acts) {
      if (grabbed?.act === a) continue
      a.spin += a.speed * dt
      a.speed *= Math.exp(-dt * 1.6)
      if (!a.plan.galaxy) a.spin += (Math.round(a.spin / TAU) * TAU - a.spin) * soft(1.4)
    }

    // The opening: out of the light, turning, until it faces you.
    const age = calm ? 99 : time - born, arrive = 1 - (1 - clamp(age / 3.4, 0, 1)) ** 4
    if (!landed && age > 0.1) { landed = true; document.documentElement.classList.add('awake', 'ready') }

    const to = target()
    q = landed ? q + (to - q) * soft(9) : to
    phones.forEach((p) => { p.visible = false })
    if (stacked) {
      // Two phones take turns; neighbours never share one.
      acts.filter((a) => a.plan.screen).forEach((a, i) => {
        const p = phones[i % 2]
        if (a.near > 1.15 || p.visible) return
        p.visible = true
        pose(p, a, time)
        if (!calm) p.rotation.y += clamp((a.mid - innerHeight / 2) / innerHeight, -1, 1) * 1.6
      })
    } else {
      const i = Math.min(acts.length - 2, Math.floor(q)), t = q - i, A = acts[i], B = acts[i + 1], e = smoothstep(t, 0.12, 0.88), phone = phones[0]
      if (A.plan.screen && B.plan.screen) {
        pose(phone, B, time)
        const p = phone.position.clone(), r = phone.rotation.clone(), size = phone.scale.x
        pose(phone, A, time)
        phone.position.set(lerp(phone.position.x, p.x, e), lerp(phone.position.y, p.y, t), phone.position.z)
        phone.scale.setScalar(lerp(phone.scale.x, size, e))
        // One full turn on the way; the next page is put on while its back is to you.
        phone.rotation.set(lerp(phone.rotation.x, r.x, e), lerp(phone.rotation.y, r.y + (i % 2 ? -TAU : TAU), e), lerp(phone.rotation.z, r.z, e))
        phone.userData.show(pictures[(e < 0.5 ? A : B).plan.screen])
        phone.visible = true
      } else for (const [k, s, away] of [[0, A, e], [1, B, 1 - e]]) {
        if (!s.plan.screen || away > 0.98) continue
        pose(phones[k], s, time)
        phones[k].position.z -= away * 14
        phones[k].rotation.y += away * Math.PI
        phones[k].scale.multiplyScalar(1 - away)
        phones[k].visible = true
      }
    }

    acts.forEach((a, k) => {
      const here = calm ? 1 : 1 - smoothstep(a.near, 0.3, 1)
      a.root.visible = here > 0.001 && a.near < 1.4
      if (!a.root.visible) return
      const beat = calm ? 3.6 : time, first = k === 0, born = first ? arrive : 1, n = a.ring.length, rise = calm ? 0 : clamp((a.mid - innerHeight / 2) / innerHeight, -1, 1)
      a.root.position.set(a.x, a.y, 0)
      a.root.scale.setScalar(a.scale)
      a.holder.position.set(a.x0, a.y0 + Math.sin(beat * 0.8) * 0.15, 0)
      a.holder.scale.setScalar(a.size * (0.25 + 0.75 * here) * born)
      a.holder.rotation.set(pointer.sy * 0.12, pointer.sx * 0.25 + (a.plan.galaxy ? (1 - born) * -5 : a.spin), 0)
      a.star.userData.play(beat, first ? here * born : here, dt)
      a.ring.forEach((tile, i) => {
        if (a.plan.galaxy) {
          // One wheel of features round the logo, so that none ever hides another.
          // At first they rise out of the lake, one after the other.
          const out = calm ? 1 : first ? 1 - (1 - clamp((age - 0.7 - i * 0.14) / 2.6, 0, 1)) ** 3 : here
          const angle = (0.5 - i / n) * TAU + 0.35 - beat * 0.07 - a.spin + (1 - out) * 1.6, narrow = a.half < 9
          const rx = Math.min(15, a.half - 1.7) * (0.35 + 0.65 * out), size = (narrow ? 0.86 : 1.2) + Math.sin(beat * 0.5 + i * 2.4) * 0.07
          tile.position.set(Math.cos(angle) * rx, lerp(-11, 0.4 + Math.sin(angle) * (narrow ? 6.9 : 5.7) + Math.sin(beat * 0.7 + i * 1.9) * 0.2, out), 2 + Math.sin(beat * 0.4 + i * 1.7))
          tile.rotation.set(pointer.sy * 0.2 + Math.sin(beat * 0.7 + i) * 0.08, Math.sin(beat * 0.45 + i * 1.3) * 0.35 + pointer.sx * 0.3, Math.sin(beat * 0.5 + i * 2) * 0.06)
          tile.scale.setScalar(Math.max(0.001, size * smoothstep(out, 0, 0.35) * here))
          return
        }
        // Beside the feature: a slow wheel that stands upright, tile faces to the front.
        const angle = (a.plan.fan ? Math.PI * (1.12 - (i / (n - 1)) * 1.24) : (i / n) * TAU + Math.PI * 0.75) + Math.sin(beat * 0.25) * 0.22 + (1 - here) * 2.5 + rise
        tile.position.set(Math.cos(angle) * Math.min(6.2, a.half - 1.1) * (2 - here), Math.sin(angle) * 6.3 * (2 - here), 2.9 + Math.sin(beat * 0.6 + i * 2) * 0.6)
        tile.rotation.set(Math.sin(beat * 0.7 + i) * 0.12, Math.sin(beat * 0.5 + i * 1.7) * 0.35 + pointer.sx * 0.3 + (1 - here) * 6, Math.sin(beat * 0.6 + i) * 0.08)
        tile.scale.setScalar(0.86 * Math.max(0.001, here))
      })
    })
    // The sun goes from scene to scene, in an arc; over the lake it sits in the logo.
    const spot = (a, i) => {
      if (a.plan.galaxy) return [a.x, a.y + (a.y0 + 1.75) * a.scale, 0.6, 1.0 * a.scale]
      const side = i % 2 ? 1 : -1
      return [a.x + side * Math.min(5.4, a.half - 1.7) * a.scale, a.y + 6.6 * a.scale, 3, 0.62 * a.scale]
    }
    const g = Math.min(acts.length - 2, Math.floor(q)), gt = q - g, ge = smoothstep(gt, 0.08, 0.92), from = spot(acts[g], g), goal = spot(acts[g + 1], g + 1), at = from.map((v, i) => lerp(v, goal[i], i === 0 ? ge : gt))
    guide.position.set(at[0] + (calm ? 0 : Math.sin(time * 0.9) * 0.12), at[1] + (calm ? 0 : Math.sin(time * 1.3) * 0.12) - (1 - arrive) * 6, at[2] + Math.sin(ge * Math.PI) * 5)
    // On narrow pages the words lie on its way: it goes out between two scenes.
    guide.scale.setScalar(Math.max(0.001, at[3] * (0.2 + 0.8 * arrive) * (stacked ? Math.max(0, Math.abs(1 - gt * 2) * 1.6 - 0.6) : 1)))
    guide.userData.play(calm ? 0 : time)

    air.uRes.value.set(wide, tall)
    air.uTop.value = top
    air.uTime.value = calm ? 0 : time
    air.uDawn.value = clamp(age / 3, 0, 1) ** 1.5
    air.uPointer.value.set(pointer.sx, pointer.sy)
    air.uHero.value.set(lake[0].offsetTop, lake[0].offsetHeight)
    air.uEnd.value.set(lake[1].offsetTop, lake[1].offsetHeight)
    const lit = acts.filter((a) => a.plan.hue && a.near < 1.6).slice(0, 3)
    for (let i = 0; i < 3; i++) {
      const a = lit[i]
      if (a) {
        air.uGlow.value[i].set(a.x / unit() + wide / 2, a.mid + scrollY, a.scale / unit() * 11, 0.62 * (1 - smoothstep(a.near, 0.3, 1.5)))
        air.uHue.value[i].copy(a.hue)
      } else air.uGlow.value[i].w = 0
    }
    const over = [acts[0], acts.at(-1)].find((a) => a.root.visible)
    air.uMirror.value = over ? 1 : 0
    if (over) {
      const hidden = stage.children.filter((c) => c.visible && c !== over.root && c !== guide && !c.isLight)
      hidden.forEach((c) => { c.visible = false })
      renderer.shadowMap.autoUpdate = false
      camera.layers.disable(1)
      renderer.setRenderTarget(twin)
      renderer.setClearColor('#000', 0)
      renderer.clear()
      renderer.render(stage, camera)
      renderer.setRenderTarget(null)
      renderer.shadowMap.autoUpdate = true
      camera.layers.enable(1)
      hidden.forEach((c) => { c.visible = true })
    }
    if (stacked || !composer) renderer.render(stage, camera)
    else composer.render()
  }
  const loop = (now) => { draw(now); running = requestAnimationFrame(loop) }

  resize()
  let width = innerWidth, height = innerHeight
  const onResize = () => {
    // The address bar of a phone browser comes and goes; that is no new size.
    if (innerWidth === width && Math.abs(innerHeight - height) < 130 && stacked) return
    width = innerWidth
    height = innerHeight
    resize()
  }
  addEventListener('resize', onResize)
  loaded(0.9)
  await renderer.compileAsync(stage, camera)
  loaded(1)
  running = requestAnimationFrame(loop)
  return () => {
    cancelAnimationFrame(running)
    removeEventListener('resize', onResize)
    removeEventListener('pointermove', move)
    removeEventListener('pointerup', up)
    removeEventListener('pointercancel', up)
    slots.forEach((s) => s.removeEventListener('pointerdown', down))
    renderer.dispose()
  }
}
