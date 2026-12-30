import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CALLBOX, BOOTH } from './data.js'
import { worldLabelTexture } from './textures.js'
import { mat, basic, glowSprite } from './models.js'
import { cloneMap } from './worldkit.js'

function roundBox(w, h, d, r = 0.06, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))
}

function texFromCanvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function makeLabel(title, sub, accent, scale = 4.1) {
  const m = new THREE.SpriteMaterial({ map: worldLabelTexture({ title, sub, accent }), transparent: true, depthWrite: false, toneMapped: false })
  const s = new THREE.Sprite(m)
  s.scale.set(scale, scale * 0.3125, 1)
  s.renderOrder = 8
  return s
}

export function buildProps(kit) {
  const { world, M, mesh, box, addBoxCollider, addCircleCollider, glowSprite, scene } = kit
  const props = new THREE.Group()
  props.name = 'props'
  scene.add(props)
  const labels = []
  const flickers = []
  const ground = 0.06

  // =========================================================================
  // Street lamps
  // =========================================================================
  const poleMat = mat(0x1a1f27, { metalness: 0.65, roughness: 0.48 })
  const lampBulbMat = basic(0xffe2ae, { toneMapped: false })
  function addLamp(x, z, dir, { flicker = false } = {}) {
    const g = new THREE.Group()
    g.position.set(x, 0.02, z)
    props.add(g)
    mesh(g, new THREE.CylinderGeometry(0.2, 0.28, 0.5, 10), poleMat, 0, 0.25, 0)
    mesh(g, new THREE.CylinderGeometry(0.085, 0.13, 5.2, 9), poleMat, 0, 2.8, 0)
    mesh(g, new THREE.CylinderGeometry(0.13, 0.09, 0.18, 9), poleMat, 0, 5.4, 0)
    box(g, 0.1, 0.1, 1.35, poleMat, 0, 5.25, dir * 0.58)
    mesh(g, roundBox(0.42, 0.16, 0.62, 0.06), poleMat, 0, 5.12, dir * 1.16)
    mesh(g, new THREE.CylinderGeometry(0.25, 0.42, 0.25, 14, 1, true), mat(0x1a1f27, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }), 0, 4.97, dir * 1.16)
    const bulbMat = flicker ? basic(0xffe2ae, { toneMapped: false }) : lampBulbMat
    mesh(g, new THREE.SphereGeometry(0.14, 10, 8), bulbMat, 0, 4.86, dir * 1.16, { cast: false })
    const gl = glowSprite('#ffc06d', 4.0, 0.55)
    gl.position.set(0, 4.84, dir * 1.16)
    g.add(gl)
    addCircleCollider(x, z, 0.3)
    if (flicker) flickers.push({ g, bulbMat, gl, phase: Math.random() * 10 })
    return g
  }
  for (const x of [-28, -16.5, -5, 6.5, 18, 29.5]) addLamp(x, 11.6, -1, { flicker: x === -16.5 || x === 29.5 })
  for (const x of [-23, -9, 5.5, 19.5, 32]) addLamp(x, 27.35, 1)

  // two real pools of street light + an alley wall lamp glow
  const streetL = new THREE.PointLight(0xffb35c, 46, 17, 2)
  streetL.position.set(-5, 4.5, 10.4)
  scene.add(streetL)
  const streetR = new THREE.PointLight(0xffb35c, 46, 17, 2)
  streetR.position.set(18, 4.5, 10.4)
  scene.add(streetR)
  world.lights.streetL = streetL
  world.lights.streetR = streetR
  world.updaters.push((dt, t) => {
    for (const f of flickers) {
      const n = Math.sin(t * 23 + f.phase) * Math.sin(t * 7.1 + f.phase * 2)
      const on = n > -0.72 ? 1 : 0.25 + Math.random() * 0.25
      f.bulbMat.color.setRGB(on, on * 0.88, on * 0.68)
      f.gl.material.opacity = 0.55 * on
    }
  })

  // alley wall lamp (cool green, flickering)
  {
    const g = new THREE.Group()
    g.position.set(16.62, 3.05, -5.4)
    props.add(g)
    box(g, 0.5, 0.07, 0.07, poleMat, 0.24, 0.25, 0, { rz: 0.55 })
    mesh(g, roundBox(0.3, 0.2, 0.34, 0.05), poleMat, 0.56, 0.08, 0)
    mesh(g, new THREE.SphereGeometry(0.115, 9, 7), basic(0x9df7e2, { toneMapped: false }), 0.56, -0.07, 0, { cast: false })
    const gl = glowSprite('#7ff7e0', 2.8, 0.5)
    gl.position.set(0.62, -0.05, 0)
    g.add(gl)
    world.alleyLamp = { gl, material: g.children[2].material }
  }

  // =========================================================================
  // Emergency call box
  // =========================================================================
  {
    const def = CALLBOX
    const g = new THREE.Group()
    g.position.set(def.x, ground, def.z)
    props.add(g)
    const red = mat(0xa51f2b, { roughness: 0.48, metalness: 0.25 })
    const redDark = mat(0x63121b, { roughness: 0.55, metalness: 0.2 })
    mesh(g, new THREE.CylinderGeometry(0.52, 0.6, 0.22, 8), M.stoneDark, 0, 0.11, 0)
    mesh(g, roundBox(0.74, 1.6, 0.52, 0.07, 4), red, 0, 1.02, 0)
    mesh(g, roundBox(0.84, 0.14, 0.62, 0.05), redDark, 0, 1.86, 0)
    mesh(g, roundBox(0.78, 0.12, 0.58, 0.05), redDark, 0, 0.26, 0)
    // sign
    const signTex = texFromCanvas(512, 300, (ctx, w, h) => {
      ctx.fillStyle = '#f0e8d8'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#a51f2b'; ctx.fillRect(0, 0, w, 86)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffe9c4'; ctx.font = '700 60px "Rye", Georgia, serif'
      ctx.fillText('CALL BOX', w / 2, 47)
      ctx.fillStyle = '#1b1414'; ctx.font = '800 120px "Barlow Condensed", sans-serif'
      ctx.fillText('911', w / 2, 196)
      ctx.font = '600 30px "Barlow Condensed", sans-serif'
      ctx.fillStyle = '#5a151a'
      ctx.fillText('LOWER GRIMSBY POLICE', w / 2, 274)
    })
    mesh(g, new THREE.PlaneGeometry(0.62, 0.37), basic(0xffffff, { map: signTex }), 0, 1.63, 0.266, { cast: false })
    // keypad handset panel
    mesh(g, roundBox(0.42, 0.52, 0.06, 0.03), mat(0xc9c3b5, { roughness: 0.6 }), 0, 1.14, 0.275)
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) box(g, 0.075, 0.065, 0.03, M.charcoal, -0.1 + c * 0.1, 1.28 - r * 0.095, 0.31)
    // handset on the side
    mesh(g, new THREE.CapsuleGeometry(0.055, 0.34, 4, 8), M.black, -0.42, 1.12, 0.08)
    mesh(g, new THREE.TorusGeometry(0.16, 0.018, 6, 14, Math.PI * 1.4), M.black, -0.43, 0.84, 0.1, { rz: 0.6 })
    // beacon
    mesh(g, new THREE.CylinderGeometry(0.16, 0.2, 0.1, 10), M.iron, 0, 1.97, 0)
    const beaconMat = basic(0xff3d4d, { toneMapped: false })
    mesh(g, new THREE.SphereGeometry(0.17, 12, 9), beaconMat, 0, 2.13, 0, { cast: false })
    mesh(g, new THREE.CylinderGeometry(0.19, 0.19, 0.035, 12), M.iron, 0, 2.31, 0)
    const beaconGlow = glowSprite('#ff4052', 2.6, 0.6)
    beaconGlow.position.set(0, 2.13, 0)
    g.add(beaconGlow)
    const label = makeLabel('CALL BOX', 'Stop witnesses before they dial', '#ff5f68', 4.2)
    label.position.set(def.x, 3.35, def.z)
    scene.add(label)
    labels.push({ sprite: label, baseY: 3.35, phase: 1.2 })
    // ground target ring for callers
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff4d5a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 56), ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(def.tx, world.surfaceY(def.tx, def.tz) + 0.035, def.tz)
    ring.scale.setScalar(def.radius * 0.82)
    scene.add(ring)
    world.callbox = { group: g, beaconMat, beaconGlow, ring, ringMat, label, ringTarget: 0.2, active: false, pulse: 0 }
    addCircleCollider(def.x, def.z, 0.55)
  }

  // =========================================================================
  // Night Owl Security booth
  // =========================================================================
  {
    const g = new THREE.Group()
    g.position.set(BOOTH.x, ground, BOOTH.z)
    props.add(g)
    mesh(g, roundBox(3.6, 0.26, 3.0, 0.08), M.stone, 0, 0.13, 0)
    // lower walls
    for (const sx of [-1.52, 1.52]) box(g, 0.14, 1.12, 2.55, M.greenPaint, sx, 0.82, 0)
    box(g, 3.0, 1.12, 0.14, M.greenPaint, 0, 0.82, -1.28)
    box(g, 3.0, 0.98, 0.14, M.greenPaint, 0, 0.75, 1.28)
    box(g, 3.1, 0.1, 0.24, M.woodMid, 0, 1.29, 1.28)
    // corner posts
    for (const sx of [-1.55, 1.55]) for (const sz of [-1.28, 1.28]) box(g, 0.13, 2.9, 0.13, M.iron, sx, 1.6, sz)
    // glass panels
    for (const [wx, wy, ww, wh, px, pz, ry] of [
      [0, 2.0, 0.7, 1.25, -1.05, 1.29, 0], [0, 2.0, 0.7, 1.25, -0.34, 1.29, 0], [0, 2.0, 0.7, 1.25, 0.34, 1.29, 0], [0, 2.0, 0.7, 1.25, 1.05, 1.29, 0],
      [0, 2.0, 2.3, 1.25, -1.55, 0, Math.PI / 2], [0, 2.0, 2.3, 1.25, 1.55, 0, Math.PI / 2],
    ]) {
      box(g, ww, wh, 0.045, M.glass, px, wy, pz, { ry })
    }
    // window mullions
    for (const px of [-0.7, 0, 0.7]) box(g, 0.07, 1.3, 0.09, M.iron, px, 2.0, 1.3)
    box(g, 3.15, 0.09, 0.12, M.iron, 0, 2.67, 1.3)
    // roof
    mesh(g, roundBox(3.85, 0.22, 3.25, 0.08), M.charcoal, 0, 3.06, 0)
    mesh(g, roundBox(4.05, 0.09, 3.45, 0.04), M.iron, 0, 3.2, 0.06)
    // interior desk, monitor, chair
    box(g, 2.5, 0.09, 0.55, M.woodMid, 0, 1.5, 0.72)
    box(g, 2.3, 0.62, 0.4, M.woodDark, 0, 1.15, 0.85)
    const monTex = texFromCanvas(256, 180, (ctx, w, h) => {
      ctx.fillStyle = '#061510'; ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(120,255,215,0.4)'; ctx.lineWidth = 2
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(0, 20 + i * 18); ctx.lineTo(w, 20 + i * 18); ctx.stroke() }
      ctx.fillStyle = '#8ff7df'; ctx.font = '700 28px "Barlow Condensed", sans-serif'; ctx.fillText('CAM 03 · ALLEY', 16, 36)
      ctx.fillStyle = '#ffcf6b'; ctx.font = '600 22px "Barlow Condensed", sans-serif'; ctx.fillText('MOTION: NONE (FOR NOW)', 16, 162)
    })
    const mon = new THREE.Group()
    mon.position.set(-0.6, 1.84, 0.52)
    g.add(mon)
    mesh(mon, roundBox(0.72, 0.5, 0.36, 0.05), mat(0x9c927e, { roughness: 0.8 }), 0, 0, 0)
    mesh(mon, new THREE.PlaneGeometry(0.6, 0.4), basic(0xffffff, { map: monTex }), 0, 0.01, 0.185, { cast: false })
    box(g, 0.5, 0.08, 0.4, mat(0x9c927e, { roughness: 0.8 }), -0.6, 1.58, 0.52)
    // chair
    box(g, 0.72, 0.1, 0.7, M.charcoal, 0.55, 1.36, -0.25)
    box(g, 0.72, 0.85, 0.1, M.charcoal, 0.55, 1.85, -0.62, { rx: -0.1 })
    mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.55, 7), M.iron, 0.55, 1.05, -0.25)
    // warm interior glow + little kettle
    const boothGlow = glowSprite('#ffc070', 2.2, 0.42)
    boothGlow.position.set(0.45, 2.15, 0.2)
    g.add(boothGlow)
    mesh(g, new THREE.CylinderGeometry(0.15, 0.17, 0.24, 10), M.steelDark, 0.92, 1.68, 0.6)
    // roof sign
    const signTex = texFromCanvas(768, 180, (ctx, w, h) => {
      ctx.fillStyle = '#0b1320'; ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#ffcf6b'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16)
      // owl eyes
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#ffcf6b'
        ctx.beginPath(); ctx.arc(92 + (sx > 0 ? 48 : 0), 82, 26, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#0b1320'
        ctx.beginPath(); ctx.arc(92 + (sx > 0 ? 48 : 0), 82, 11, 0, Math.PI * 2); ctx.fill()
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#ffcf6b'; ctx.font = '700 64px "Rye", Georgia, serif'
      ctx.fillText('NIGHT OWL', 430, 70, 540)
      ctx.fillStyle = '#f2e6cf'; ctx.font = '600 38px "Barlow Condensed", sans-serif'
      ctx.fillText('S E C U R I T Y  ·  N O  L O I T E R I N G', 430, 132, 620)
    })
    mesh(g, new THREE.PlaneGeometry(3.2, 0.75), basic(0xffffff, { map: signTex }), 0, 3.46, 1.58, { cast: false })
    box(g, 3.3, 0.82, 0.1, M.iron, 0, 3.46, 1.52)
    const label = makeLabel('NIGHT OWL', 'Security · do not get grabbed', '#ffcf6b', 4.3)
    label.position.set(BOOTH.x, 4.45, 7.0)
    scene.add(label)
    labels.push({ sprite: label, baseY: 4.45, phase: 2.4 })
    addBoxCollider(BOOTH.x - 1.95, BOOTH.x + 1.95, BOOTH.z - 1.55, BOOTH.z + 1.55, { sight: true })
  }

  // =========================================================================
  // Grim Bistro supply van (parked, camera-side signage)
  // =========================================================================
  {
    const g = new THREE.Group()
    g.position.set(-27.0, 0.02, 16.2)
    g.rotation.y = Math.PI / 2
    props.add(g)
    const cargoMat = mat(0xb3a88f, { roughness: 0.72, metalness: 0.12 })
    const cabMat = mat(0x1f4b55, { roughness: 0.45, metalness: 0.35 })
    mesh(g, roundBox(2.16, 2.36, 3.2, 0.1, 4), cargoMat, 0, 1.72, -0.45)
    mesh(g, roundBox(1.94, 1.62, 1.5, 0.16, 4), cabMat, 0, 1.34, 1.78)
    mesh(g, roundBox(1.9, 0.38, 0.82, 0.1, 4), cabMat, 0, 1.0, 2.86)
    mesh(g, roundBox(2.08, 0.22, 0.3, 0.08), M.iron, 0, 0.62, 3.27)
    mesh(g, roundBox(2.08, 0.22, 0.3, 0.08), M.iron, 0, 0.6, -2.1)
    box(g, 1.74, 0.62, 0.06, M.glass, 0, 1.86, 2.52, { rx: -0.25 })
    for (const sx of [-0.985, 0.985]) {
      box(g, 0.05, 0.55, 0.82, M.glass, sx, 1.84, 1.72)
      box(g, 0.2, 0.14, 0.26, M.iron, sx * 1.12, 1.62, 2.28)
    }
    // wheels
    for (const sx of [-1.02, 1.02]) for (const wz of [2.25, -1.15]) {
      mesh(g, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), M.black, sx, 0.42, wz, { rz: Math.PI / 2 })
      mesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.3, 10), M.steelDark, sx, 0.42, wz, { rz: Math.PI / 2 })
    }
    // headlights / taillights
    const hl = basic(0xffe9b5, { toneMapped: false })
    for (const sx of [-0.67, 0.67]) {
      mesh(g, roundBox(0.32, 0.16, 0.06, 0.03), hl, sx, 0.98, 3.3, { cast: false })
      const hg = glowSprite('#ffe2a8', 1.3, 0.4)
      hg.position.set(sx, 0.98, 3.36)
      g.add(hg)
      mesh(g, roundBox(0.28, 0.14, 0.05, 0.03), basic(0xa51f28, { toneMapped: false }), sx, 0.92, -2.2, { cast: false })
    }
    // side signage on the camera-facing side (local -x)
    const sideTex = texFromCanvas(1024, 512, (ctx, w, h) => {
      ctx.fillStyle = '#b3a88f'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#6f1d2a'; ctx.fillRect(0, 0, w, 124)
      ctx.fillStyle = '#f2e6cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = '76px "Rye", Georgia, serif'
      ctx.fillText('GRIM BISTRO', w / 2, 66)
      ctx.fillStyle = '#2a211b'; ctx.font = '800 112px "Barlow Condensed", sans-serif'
      ctx.fillText('SUPPLY CO.', w / 2, 226)
      ctx.font = '600 52px "Barlow Condensed", sans-serif'
      ctx.fillStyle = '#4a3a2e'
      ctx.fillText('FRESH DAILY  ·  NO QUESTIONS', w / 2, 318)
      ctx.strokeStyle = '#6f1d2a'; ctx.lineWidth = 12; ctx.strokeRect(22, 140, w - 44, 330)
      // crude cleaver logo
      ctx.save(); ctx.translate(868, 420); ctx.rotate(-0.35)
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(-64, -16, 70, 24)
      ctx.fillStyle = '#d8dde2'; ctx.fillRect(0, -44, 96, 86)
      ctx.restore()
      // rust/blood streaks
      ctx.fillStyle = 'rgba(92,20,20,0.35)'
      ctx.fillRect(80, 124, 22, 220); ctx.fillRect(140, 124, 10, 130)
    })
    mesh(g, new THREE.PlaneGeometry(2.85, 1.55), basic(0xffffff, { map: sideTex }), -1.09, 1.82, -0.45, { ry: -Math.PI / 2, cast: false })
    const grime = mesh(g, new THREE.PlaneGeometry(2.9, 0.12), basic(0x302821, { transparent: true, opacity: 0.5 }), -1.1, 0.65, -0.45, { ry: -Math.PI / 2, cast: false })
    grime.renderOrder = 1
    addBoxCollider(-29.72, -24.28, 15.05, 17.35, { sight: true })
  }

  // =========================================================================
  // Dumpsters, bins, bags, crates
  // =========================================================================
  function addDumpster(x, z, w, d, color, rot = 0) {
    const g = new THREE.Group()
    g.position.set(x, 0.02, z)
    g.rotation.y = rot
    props.add(g)
    const body = mat(color, { roughness: 0.62, metalness: 0.35 })
    const dark = mat(new THREE.Color(color).multiplyScalar(0.62), { roughness: 0.7, metalness: 0.3 })
    mesh(g, roundBox(w, 1.46, d, 0.07, 4), body, 0, 0.95, 0)
    mesh(g, roundBox(w + 0.08, 0.15, d + 0.1, 0.06, 4), dark, 0, 1.74, -0.03, { rx: 0.05 })
    mesh(g, roundBox(w * 0.86, 0.07, d * 0.8, 0.04), body, 0, 1.84, -0.12, { rx: 0.12 })
    for (const sx of [-w * 0.36, 0, w * 0.36]) {
      box(g, 0.11, 1.25, 0.06, dark, sx, 0.95, d / 2 + 0.01)
      box(g, 0.11, 1.25, 0.06, dark, sx, 0.95, -d / 2 - 0.01)
    }
    for (const sx of [-w * 0.36, w * 0.36]) for (const sz of [-d * 0.32, d * 0.32]) {
      mesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.12, 9), M.black, sx, 0.13, sz, { rz: Math.PI / 2 })
    }
    // grime + something leaking
    box(g, w * 0.5, 0.05, 0.05, mat(0x3a1115, { roughness: 0.4 }), -w * 0.1, 0.65, d / 2 + 0.04)
    // bag peeking from lid
    mesh(g, new THREE.SphereGeometry(0.35, 9, 7), mat(0x17191e, { roughness: 0.42 }), w * 0.28, 1.86, 0.15, { scale: [1.1, 0.7, 1] })
    if (rot === 0) addBoxCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, { sight: true })
    else addBoxCollider(x - d / 2, x + d / 2, z - w / 2, z + w / 2, { sight: true })
  }
  addDumpster(19.7, -15.15, 3.3, 1.75, 0x2c4a44)
  addDumpster(-26.3, -15.2, 3.1, 1.7, 0x3e3b4d)
  addDumpster(18.55, 3.25, 2.15, 1.45, 0x4c3a2e)

  const bagMats = [mat(0x111318, { roughness: 0.38, metalness: 0.1 }), mat(0x151a1b, { roughness: 0.45 }), mat(0x1b1a20, { roughness: 0.4 })]
  function addBags(x, z, count = 3, spread = 0.7) {
    for (let i = 0; i < count; i++) {
      const bx = x + (Math.random() - 0.5) * spread * 2
      const bz = z + (Math.random() - 0.5) * spread * 2
      const s = 0.28 + Math.random() * 0.16
      mesh(props, new THREE.SphereGeometry(s, 9, 7), bagMats[i % 3], bx, 0.02 + s * 0.72, bz, { scale: [1.1, 0.78, 1], rz: Math.random() })
      mesh(props, new THREE.ConeGeometry(s * 0.35, s * 0.5, 6), bagMats[(i + 1) % 3], bx, 0.02 + s * 1.45, bz)
    }
  }
  addBags(22.0, -13.8, 3, 0.55)
  addBags(-24.6, -13.6, 3, 0.6)
  addBags(20.6, 4.4, 2, 0.5)
  addBags(-23.6, 2.6, 2, 0.5)
  addBags(-21.6, 4.3, 2, 0.45)
  addBags(17.2, -1.4, 3, 0.55)

  const crateTex = mat(0xffffff, { map: cloneMap(M.woodLight.map, 1.4, 1.4), roughness: 0.85 })
  const crateDark = M.woodDark
  function crate(x, z, size = 0.85, y = 0.02, rot = 0, solid = true) {
    const c = mesh(props, roundBox(size, size, size, 0.045), crateTex, x, y + size / 2, z, { ry: rot })
    for (const sy of [-size / 2 + 0.06, size / 2 - 0.06]) {
      box(props, size + 0.03, 0.09, size + 0.03, crateDark, x, y + size / 2 + sy, z, { ry: rot })
    }
    const off = size * 0.36
    for (const s of [-1, 1]) {
      box(props, 0.085, size, 0.085, crateDark, x + s * off * Math.cos(rot), y + size / 2, z - s * off * Math.sin(rot), { ry: rot })
      box(props, 0.085, size, 0.085, crateDark, x - s * off * Math.sin(rot), y + size / 2, z + s * off * Math.cos(rot), { ry: rot })
    }
    if (solid) {
      const r = size * 0.52
      addBoxCollider(x - r, x + r, z - r, z + r)
    }
    return c
  }
  // stacks in the east alley
  crate(17.55, -8.15, 0.86, 0.02, 0.1); crate(18.42, -8.25, 0.74, 0.02, -0.12); crate(17.9, -8.2, 0.62, 0.86, 0.3, false)
  addBoxCollider(17.05, 18.85, -8.7, -7.65)
  crate(23.0, -10.2, 0.9, 0.02, 0.07); crate(23.88, -10.0, 0.82, 0.02, -0.06); crate(23.35, -10.15, 0.68, 0.9, 0.18, false); crate(22.25, -10.35, 0.72, 0.02, 0.25)
  addBoxCollider(21.82, 24.36, -10.72, -9.62)
  crate(22.7, -3.7, 0.7, 0.02, -0.2)
  // west alley
  crate(-25.3, -7.2, 0.84, 0.02, 0.12); crate(-24.45, -7.0, 0.76, 0.02, -0.1); crate(-24.9, -7.1, 0.64, 0.84, 0.22, false)
  addBoxCollider(-25.78, -24.02, -7.68, -6.6)
  crate(-25.8, 2.4, 0.8, 0.02, 0.2); crate(-26.65, 2.65, 0.62, 0.02, -0.2)
  addBoxCollider(-27.0, -25.35, 1.95, 3.0)
  crate(-28.9, -9.7, 0.7, 0.02, 0.3)
  // near supply van / sidewalk edge
  crate(-22.25, 9.55, 0.65, 0.16, 0.2)

  // =========================================================================
  // Street furniture
  // =========================================================================
  // bench
  {
    const g = new THREE.Group()
    g.position.set(-12.2, 0.07, 11.15)
    props.add(g)
    mesh(g, roundBox(2.45, 0.11, 0.56, 0.04), M.woodMid, 0, 0.55, 0.04)
    mesh(g, roundBox(2.45, 0.55, 0.09, 0.04), M.woodMid, 0, 0.95, -0.24, { rx: -0.14 })
    for (const sx of [-0.95, 0.95]) {
      box(g, 0.09, 0.6, 0.56, M.iron, sx, 0.3, 0)
      box(g, 0.09, 0.58, 0.09, M.iron, sx, 0.84, -0.21, { rx: -0.14 })
      box(g, 0.09, 0.08, 0.62, M.iron, sx, 0.85, 0.02)
    }
    addBoxCollider(-13.45, -10.95, 10.72, 11.6)
  }
  // fire hydrant
  {
    const g = new THREE.Group()
    g.position.set(9.15, 0.07, 11.55)
    props.add(g)
    const red = mat(0xb3242d, { roughness: 0.55, metalness: 0.25 })
    mesh(g, new THREE.CylinderGeometry(0.28, 0.32, 0.12, 10), red, 0, 0.06, 0)
    mesh(g, new THREE.CylinderGeometry(0.16, 0.19, 0.62, 10), red, 0, 0.43, 0)
    mesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.09, 10), mat(0x8d1c24, { roughness: 0.5 }), 0, 0.73, 0)
    mesh(g, new THREE.SphereGeometry(0.17, 10, 7), red, 0, 0.82, 0, { scale: [1, 0.8, 1] })
    mesh(g, new THREE.CylinderGeometry(0.065, 0.065, 0.08, 8), M.brass, 0, 0.95, 0)
    for (const sx of [-0.24, 0.24]) mesh(g, new THREE.CylinderGeometry(0.085, 0.085, 0.16, 9), red, sx, 0.48, 0, { rz: Math.PI / 2 })
    mesh(g, new THREE.CylinderGeometry(0.085, 0.085, 0.16, 9), red, 0, 0.44, 0.22, { rx: Math.PI / 2 })
    addCircleCollider(9.15, 11.55, 0.32)
  }
  // trash can near the door (out of the walking line)
  {
    const g = new THREE.Group()
    g.position.set(2.6, 0.07, 11.65)
    props.add(g)
    const green = mat(0x254139, { roughness: 0.7, metalness: 0.25 })
    mesh(g, new THREE.CylinderGeometry(0.33, 0.28, 0.9, 14), green, 0, 0.47, 0)
    mesh(g, new THREE.CylinderGeometry(0.37, 0.37, 0.07, 14), mat(0x1a2e29, { roughness: 0.6, metalness: 0.3 }), 0, 0.94, 0)
    mesh(g, new THREE.TorusGeometry(0.34, 0.03, 6, 16), M.iron, 0, 0.78, 0, { rx: Math.PI / 2 })
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.08, 0.08]) mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), M.black, sx, 0.14, sz, { rz: Math.PI / 2 })
    addCircleCollider(2.6, 11.65, 0.4)
  }
  // newspaper box
  {
    const g = new THREE.Group()
    g.position.set(-20.3, 0.07, 11.55)
    props.add(g)
    const blue = mat(0x1f3d66, { roughness: 0.5, metalness: 0.3 })
    mesh(g, roundBox(0.62, 0.95, 0.48, 0.05), blue, 0, 0.62, 0)
    box(g, 0.5, 0.3, 0.03, mat(0x101820, { roughness: 0.25, metalness: 0.3 }), 0, 0.8, 0.25)
    box(g, 0.54, 0.16, 0.04, M.cream, 0, 0.94, 0.27)
    for (const sx of [-0.24, 0.24]) box(g, 0.07, 0.18, 0.4, M.iron, sx, 0.09, 0)
    addBoxCollider(-20.66, -19.94, 11.26, 11.84)
  }
  // bus stop sign
  {
    const g = new THREE.Group()
    g.position.set(-24.3, 0.07, 11.65)
    props.add(g)
    mesh(g, new THREE.CylinderGeometry(0.045, 0.055, 2.9, 7), M.iron, 0, 1.45, 0)
    const busTex = texFromCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e1d8c4'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#1f3d66'; ctx.fillRect(0, 0, w, 76)
      ctx.fillStyle = '#f0e9db'; ctx.textAlign = 'center'; ctx.font = '700 48px "Barlow Condensed", sans-serif'; ctx.fillText('NIGHT BUS', w / 2, 54)
      ctx.fillStyle = '#1f3d66'; ctx.font = '800 92px "Barlow Condensed", sans-serif'; ctx.fillText('13', w / 2, 162)
      ctx.font = '600 26px "Barlow Condensed", sans-serif'; ctx.fillText('LAST ONE MISSED', w / 2, 214)
    })
    mesh(g, roundBox(0.62, 0.62, 0.06, 0.05), M.iron, 0, 2.62, 0)
    mesh(g, new THREE.PlaneGeometry(0.55, 0.55), basic(0xffffff, { map: busTex }), 0, 2.62, 0.036, { cast: false })
    mesh(g, new THREE.PlaneGeometry(0.55, 0.55), basic(0xffffff, { map: busTex }), 0, 2.62, -0.036, { ry: Math.PI, cast: false })
    addCircleCollider(-24.3, 11.65, 0.25)
  }
  // scattering of litter on sidewalk / gutter
  {
    const rnd = Math.random
    for (let i = 0; i < 16; i++) {
      const x = -26 + rnd() * 56
      const z = 9.0 + rnd() * 3.2
      const sheet = mesh(props, new THREE.PlaneGeometry(0.22 + rnd() * 0.2, 0.16 + rnd() * 0.12), mat(0xb7ad98, { roughness: 0.95, side: THREE.DoubleSide }), x, 0.078 + rnd() * 0.004, z, { rx: -Math.PI / 2, rz: rnd() * 3, cast: false })
    }
    // a lost shoe? sure.
    mesh(props, roundBox(0.24, 0.16, 0.42, 0.07), mat(0x2a231f, { roughness: 0.85 }), 4.9, 0.14, 9.9, { ry: 0.8 })
  }

  // =========================================================================
  // Pumpkins on the front wall, dead trees, chain-link fences
  // =========================================================================
  function addPumpkin(x, y, z, s = 1, rot = 0, glowEyes = true) {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = rot
    g.scale.setScalar(s)
    props.add(g)
    const orange = mat(0xd4691f, { roughness: 0.65 })
    const orangeDark = mat(0xa94816, { roughness: 0.7 })
    mesh(g, new THREE.SphereGeometry(0.32, 14, 10), orange, 0, 0.26, 0, { scale: [1.1, 0.86, 1.05] })
    for (const rz of [-0.5, 0, 0.5]) mesh(g, new THREE.TorusGeometry(0.3, 0.04, 6, 16), orangeDark, 0, 0.26, 0, { rx: Math.PI / 2, rz, scale: [1, 0.86, 1] })
    mesh(g, new THREE.CylinderGeometry(0.045, 0.06, 0.16, 7), mat(0x3f5a2a, { roughness: 0.9 }), 0, 0.59, 0, { rz: 0.25 })
    // carved face
    const dark = basic(0x1a0c06)
    for (const sx of [-1, 1]) mesh(g, new THREE.ConeGeometry(0.065, 0.1, 3), dark, sx * 0.12, 0.34, 0.31, { rx: Math.PI / 2, rz: sx * -0.15, cast: false })
    mesh(g, new THREE.ConeGeometry(0.045, 0.08, 3), dark, 0, 0.25, 0.33, { rx: Math.PI / 2, cast: false })
    for (let i = -2; i <= 2; i++) box(g, 0.07, 0.07, 0.03, dark, i * 0.075, 0.15 + (Math.abs(i) % 2 ? 0.035 : 0), 0.285 - Math.abs(i) * 0.012, { rz: Math.abs(i) % 2 ? 0.5 : -0.5, cast: false })
    if (glowEyes) {
      const gl = glowSprite('#ff9a3c', 0.8, 0.5)
      gl.position.set(0, 0.3, 0.25)
      g.add(gl)
    }
  }
  addPumpkin(-7.9, 1.16, 8.25, 0.9, 0.15)
  addPumpkin(-6.65, 1.16, 8.25, 0.62, -0.3)
  addPumpkin(2.25, 1.16, 8.25, 0.8, -0.15)
  addPumpkin(16.55, 0.06, 9.1, 0.72, 0.5) // stray pumpkin on the sidewalk

  function addDeadTree(x, z, scale = 1, seed = 1) {
    const g = new THREE.Group()
    g.position.set(x, 0.06, z)
    g.scale.setScalar(scale)
    props.add(g)
    const bark = mat(0x1d1a1c, { roughness: 0.98 })
    mesh(g, new THREE.CylinderGeometry(0.22, 0.42, 3.4, 8), bark, 0, 1.7, 0, { rz: 0.04 })
    mesh(g, new THREE.CylinderGeometry(0.11, 0.2, 2.2, 7), bark, 0.65, 3.9, 0.05, { rz: -0.62 })
    mesh(g, new THREE.CylinderGeometry(0.09, 0.16, 2.0, 7), bark, -0.62, 4.1, -0.05, { rz: 0.58 })
    mesh(g, new THREE.CylinderGeometry(0.06, 0.12, 1.6, 6), bark, 0.35, 5.0, 0.2, { rz: -0.3, rx: 0.4 })
    mesh(g, new THREE.CylinderGeometry(0.06, 0.12, 1.7, 6), bark, -1.25, 5.0, 0.1, { rz: 0.9 })
    mesh(g, new THREE.CylinderGeometry(0.04, 0.08, 1.3, 6), bark, 1.2, 4.9, -0.2, { rz: -1.0 })
    mesh(g, new THREE.CylinderGeometry(0.04, 0.08, 1.4, 6), bark, -0.2, 5.45, -0.2, { rz: 0.2, rx: -0.35 })
    addCircleCollider(x, z, 0.55 * scale)
  }
  addDeadTree(-30.2, 28.1, 1.0)
  addDeadTree(34.2, 28.2, 1.15)

  // chain-link fence at the back of both alleys
  const chainTex = texFromCanvas(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128)
    ctx.strokeStyle = 'rgba(130,145,160,0.8)'; ctx.lineWidth = 3
    for (let i = -128; i < 256; i += 22) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke()
    }
  })
  chainTex.wrapS = chainTex.wrapT = THREE.RepeatWrapping
  const chainMat = new THREE.MeshBasicMaterial({ map: chainTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, color: 0x7f8c99 })
  function fenceRun(x0, x1, z) {
    const w = x1 - x0
    const map = cloneMap(chainTex, w * 1.2, 2.1)
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, color: 0x7f8c99 })
    mesh(props, new THREE.PlaneGeometry(w, 2.7), m, (x0 + x1) / 2, 1.38, z, { cast: false })
    for (let x = x0; x <= x1 + 0.01; x += w / Math.max(1, Math.round(w / 3))) {
      mesh(props, new THREE.CylinderGeometry(0.055, 0.07, 2.8, 7), M.iron, x, 1.42, z, { cast: false })
    }
    box(props, w, 0.07, 0.07, M.iron, (x0 + x1) / 2, 2.74, z, { cast: false })
  }
  fenceRun(16.6, 37.0, -18.85)
  fenceRun(-30.7, -22.3, -18.85)
  addBoxCollider(16.5, 16.75, -18.9, -18.0, { nav: false })
  addBoxCollider(-22.4, -22.2, -18.9, -18.0, { nav: false })

  // small side gates / railings at the far ends of the street
  mesh(props, new THREE.PlaneGeometry(30, 2.4), basic(0x0a0d14), 2, 1.2, 30.95, { cast: false })

  world.propLabels = labels
  world.setCallActive = (active) => {
    world.callbox.active = active
    world.callbox.ringTarget = active ? 1 : 0.16
  }
  world.setCallRing = (v) => { world.callbox.ringTarget = v }
  world.updateProps = (dt, time) => {
    const cb = world.callbox
    cb.pulse += dt * (cb.active ? 7 : 1.6)
    const p = 0.5 + 0.5 * Math.sin(cb.pulse)
    cb.beaconMat.color.setRGB(0.55 + p * 0.45, 0.08 + p * 0.12, 0.1 + p * 0.14)
    cb.beaconGlow.material.opacity = 0.28 + p * (cb.active ? 0.62 : 0.34)
    cb.beaconGlow.scale.setScalar(2.2 + p * (cb.active ? 1.9 : 0.6))
    const target = cb.ringTarget
    const ringPulse = 0.7 + 0.3 * Math.sin(time * 6.5)
    cb.ringMat.opacity += ((target > 0.3 ? target * ringPulse : target) - cb.ringMat.opacity) * Math.min(1, dt * 9)
    cb.ring.scale.setScalar(CALLBOX.radius * (0.82 + 0.04 * Math.sin(time * 4)))
    for (const l of labels) l.sprite.position.y = l.baseY + Math.sin(time * 1.4 + l.phase) * 0.06
    if (world.alleyLamp) world.alleyLamp.gl.material.opacity = 0.38 + 0.14 * Math.sin(time * 17) * Math.sin(time * 3.1 + 1)
  }
}
