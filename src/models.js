import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { softCircleTexture, mulberry32 } from './textures.js'

// ---------------------------------------------------------------------------
// Tiny helpers
// ---------------------------------------------------------------------------
export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.03, ...opts })
}
export function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts })
}
export function addMesh(parent, geo, material, x = 0, y = 0, z = 0, opts = {}) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z)
  if (opts.rx) m.rotation.x = opts.rx
  if (opts.ry) m.rotation.y = opts.ry
  if (opts.rz) m.rotation.z = opts.rz
  if (opts.scale) {
    if (Array.isArray(opts.scale)) m.scale.set(...opts.scale)
    else m.scale.setScalar(opts.scale)
  }
  m.castShadow = opts.cast !== false
  m.receiveShadow = opts.receive === true
  parent.add(m)
  return m
}
export function roundBox(w, h, d, r = 0.08, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  if (parent) parent.add(g)
  return g
}

const glowTex = new Map()
export function glowSprite(colorCss = '#ffb35c', size = 3, opacity = 0.65) {
  let tex = glowTex.get(colorCss)
  if (!tex) {
    const c = new THREE.Color(colorCss)
    const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`
    tex = softCircleTexture(rgb)
    glowTex.set(colorCss, tex)
  }
  const matS = new THREE.SpriteMaterial({
    map: tex, color: 0xffffff, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false,
  })
  const s = new THREE.Sprite(matS)
  s.scale.setScalar(size)
  return s
}

// ===========================================================================
// PLAYER — The Chef
// ===========================================================================
export const WEAPON_HELD = {
  cleaver: { grip: [0, 0, 0], rot: [0, 0, 0], scale: 1.08 },
  bat: { grip: [0, 0, 0], rot: [-0.05, 0, 0], scale: 1.05 },
  prod: { grip: [0, 0, 0], rot: [0, 0, 0], scale: 1.05 },
  bonesaw: { grip: [0, 0, 0], rot: [0, 0, 0], scale: 1.08 },
  axe: { grip: [0, 0, 0], rot: [0, 0, 0], scale: 1.05 },
  chainsaw: { grip: [0, 0.02, -0.02], rot: [0, 0, 0], scale: 1.0 },
  golden: { grip: [0, 0, 0], rot: [0, 0, 0], scale: 1.12 },
}

export function createWeaponModel(id) {
  const g = new THREE.Group()
  const steel = mat(0xb8c0c8, { metalness: 0.85, roughness: 0.32 })
  const darkSteel = mat(0x5e6670, { metalness: 0.8, roughness: 0.48 })
  const rust = mat(0x8a4a2a, { metalness: 0.3, roughness: 0.9 })
  const wood = mat(0x6a4328, { roughness: 0.85 })
  const darkWood = mat(0x2a1a12, { roughness: 0.9 })
  const blood = mat(0x6e0f18, { roughness: 0.45, metalness: 0.1 })
  const gold = mat(0xffc24d, { metalness: 0.88, roughness: 0.22, emissive: 0x4a2a00, emissiveIntensity: 0.35 })
  const handle = (z0 = -0.12, z1 = 0.24, r = 0.045, m = wood) => {
    addMesh(g, new THREE.CylinderGeometry(r, r, z1 - z0, 8), m, 0, 0, (z0 + z1) / 2, { rx: Math.PI / 2 })
  }
  if (id === 'cleaver') {
    handle(-0.12, 0.24, 0.048, darkWood)
    addMesh(g, new THREE.BoxGeometry(0.055, 0.42, 0.68), steel, 0, 0.17, 0.58)
    addMesh(g, new THREE.BoxGeometry(0.058, 0.06, 0.68), mat(0xdde4ea, { metalness: 0.9, roughness: 0.2 }), 0, -0.055, 0.58)
    addMesh(g, new THREE.BoxGeometry(0.062, 0.09, 0.2), rust, 0.002, 0.26, 0.38)
    addMesh(g, new THREE.BoxGeometry(0.063, 0.1, 0.12), rust, 0.002, 0.2, 0.78)
    addMesh(g, new THREE.SphereGeometry(0.035, 8, 6), blood, 0.03, 0.06, 0.74)
    addMesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.06, 7), darkSteel, 0.065, 0.02, 0.34, { rz: Math.PI / 2 })
  } else if (id === 'bat') {
    addMesh(g, new THREE.CylinderGeometry(0.07, 0.035, 1.0, 10), wood, 0, 0, 0.42, { rx: Math.PI / 2 })
    addMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), darkWood, 0, 0, -0.1, { rx: Math.PI / 2 })
    for (const [z, w] of [[0.55, 0.14], [0.72, 0.17], [0.83, 0.12]]) {
      addMesh(g, new THREE.CylinderGeometry(0.064, 0.064, w, 10), blood, 0, 0, z, { rx: Math.PI / 2 })
      addMesh(g, new THREE.CylinderGeometry(0.071, 0.071, 0.022, 10), mat(0xcdbfa0, { roughness: 0.85 }), 0, 0, z + w / 2, { rx: Math.PI / 2 })
    }
  } else if (id === 'prod') {
    addMesh(g, new THREE.CylinderGeometry(0.036, 0.042, 0.8, 8), mat(0x262b32, { metalness: 0.6, roughness: 0.5 }), 0, 0, 0.3, { rx: Math.PI / 2 })
    addMesh(g, roundBox(0.13, 0.14, 0.22, 0.03), mat(0xd9a321, { metalness: 0.3, roughness: 0.5 }), 0, -0.04, 0.1)
    addMesh(g, new THREE.CylinderGeometry(0.055, 0.055, 0.09, 8), mat(0x11151a), 0, 0, 0.72, { rx: Math.PI / 2 })
    addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), darkSteel, -0.055, 0, 0.92, { rx: Math.PI / 2 })
    addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), darkSteel, 0.055, 0, 0.92, { rx: Math.PI / 2 })
    const spark = basic(0x74e9ff, { toneMapped: false })
    addMesh(g, new THREE.SphereGeometry(0.035, 8, 6), spark, -0.055, 0, 1.07, { cast: false })
    addMesh(g, new THREE.SphereGeometry(0.035, 8, 6), spark, 0.055, 0, 1.07, { cast: false })
    const gl = glowSprite('#6fe8ff', 0.55, 0.8)
    gl.position.set(0, 0, 1.08)
    g.add(gl)
    g.userData.sparkGlow = gl
  } else if (id === 'bonesaw') {
    handle(-0.12, 0.22, 0.042, darkWood)
    addMesh(g, new THREE.BoxGeometry(0.035, 0.17, 0.72), steel, 0, 0.06, 0.58)
    addMesh(g, new THREE.BoxGeometry(0.038, 0.045, 0.14), mat(0xd8e0e6, { metalness: 0.9, roughness: 0.2 }), 0, -0.025, 0.28)
    for (let i = 0; i < 9; i++) {
      addMesh(g, new THREE.BoxGeometry(0.03, 0.07, 0.05), darkSteel, 0, -0.055, 0.33 + i * 0.072, { rx: 0.35 })
    }
    addMesh(g, new THREE.BoxGeometry(0.04, 0.07, 0.25), rust, 0, 0.12, 0.68)
    addMesh(g, new THREE.SphereGeometry(0.03, 7, 6), blood, 0.022, 0.04, 0.5)
    addMesh(g, new THREE.SphereGeometry(0.025, 7, 6), blood, 0.022, 0.02, 0.78)
  } else if (id === 'axe') {
    addMesh(g, new THREE.CylinderGeometry(0.045, 0.055, 1.12, 8), mat(0x7a4f2b, { roughness: 0.8 }), 0, 0, 0.4, { rx: Math.PI / 2 })
    addMesh(g, roundBox(0.07, 0.5, 0.34, 0.02), mat(0x7a2226, { metalness: 0.45, roughness: 0.55 }), 0, 0.2, 0.82)
    addMesh(g, new THREE.BoxGeometry(0.085, 0.56, 0.07), mat(0xd6dde3, { metalness: 0.9, roughness: 0.24 }), 0, 0.2, 0.995)
    addMesh(g, new THREE.BoxGeometry(0.1, 0.17, 0.12), darkSteel, 0, -0.02, 0.76)
    addMesh(g, new THREE.BoxGeometry(0.075, 0.08, 0.16), darkSteel, 0, 0, 0.96)
    addMesh(g, new THREE.SphereGeometry(0.04, 8, 6), blood, 0.0, 0.08, 1.02)
  } else if (id === 'chainsaw') {
    const body = mat(0xd9912a, { metalness: 0.3, roughness: 0.5 })
    addMesh(g, roundBox(0.26, 0.34, 0.58, 0.08), body, 0, -0.02, 0.2)
    addMesh(g, new THREE.BoxGeometry(0.28, 0.08, 0.22), mat(0x202329, { metalness: 0.5, roughness: 0.5 }), 0, 0.15, 0.12)
    addMesh(g, new THREE.TorusGeometry(0.15, 0.032, 7, 12, Math.PI), mat(0x1c1f24, { roughness: 0.6 }), 0, 0.16, 0.2, { rz: 0 })
    addMesh(g, roundBox(0.07, 0.16, 1.02, 0.04), mat(0xb9c2ca, { metalness: 0.85, roughness: 0.3 }), 0, -0.02, 0.98)
    addMesh(g, roundBox(0.085, 0.2, 0.14, 0.04), mat(0x272b30, { metalness: 0.5 }), 0, -0.02, 1.46)
    const teeth = new THREE.Group()
    g.add(teeth)
    const toothMat = mat(0x6a727a, { metalness: 0.8, roughness: 0.35 })
    for (let i = 0; i < 15; i++) {
      const z = 0.55 + i * 0.062
      addMesh(teeth, new THREE.BoxGeometry(0.045, 0.045, 0.04), toothMat, 0.025, 0.085, z)
      addMesh(teeth, new THREE.BoxGeometry(0.045, 0.045, 0.04), toothMat, -0.025, -0.125, z + 0.03)
    }
    addMesh(g, roundBox(0.2, 0.1, 0.12, 0.03), blood, 0.02, 0.05, 1.12)
    g.userData.teeth = teeth
  } else if (id === 'golden') {
    handle(-0.14, 0.26, 0.052, mat(0x4a1b22, { roughness: 0.55 }))
    addMesh(g, new THREE.BoxGeometry(0.065, 0.5, 0.78), gold, 0, 0.2, 0.65)
    addMesh(g, new THREE.BoxGeometry(0.07, 0.07, 0.78), mat(0xffe49a, { metalness: 0.95, roughness: 0.15, emissive: 0x553300, emissiveIntensity: 0.5 }), 0, -0.06, 0.65)
    addMesh(g, new THREE.SphereGeometry(0.065, 12, 8), mat(0xff3d5e, { metalness: 0.4, roughness: 0.15, emissive: 0x6b0014, emissiveIntensity: 0.8 }), 0, 0.02, 0.3)
    addMesh(g, new THREE.TorusGeometry(0.075, 0.02, 7, 14), gold, 0, 0, 0.3)
    for (const [z, y] of [[0.55, 0.38], [0.85, 0.08]]) {
      addMesh(g, new THREE.OctahedronGeometry(0.055, 0), mat(0x9af7ff, { metalness: 0.4, roughness: 0.1, emissive: 0x1b6f7c, emissiveIntensity: 1 }), 0.04, y, z, { cast: false })
    }
    const gl = glowSprite('#ffd36a', 0.75, 0.55)
    gl.position.set(0, 0.15, 0.62)
    g.add(gl)
  }
  const u = WEAPON_HELD[id] || WEAPON_HELD.cleaver
  g.position.set(...u.grip)
  g.rotation.set(...u.rot)
  g.scale.setScalar(u.scale)
  return g
}

export function createPlayer() {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const skin = mat(0x9b7c68)
  const shirt = mat(0x252c36, { roughness: 0.9 })
  const sleeve = mat(0x353e4a, { roughness: 0.9 })
  const apron = mat(0x7c1d25, { roughness: 0.85 })
  const apronDark = mat(0x521218, { roughness: 0.9 })
  const pants = mat(0x1b1e26, { roughness: 0.95 })
  const boot = mat(0x0e0f13, { roughness: 0.7 })
  const burlap = mat(0xb59569, { roughness: 1.0 })
  const burlapDark = mat(0x7d6344, { roughness: 1.0 })
  const black = mat(0x0a0a0c, { roughness: 0.9 })
  const blood = mat(0x6e0f18, { roughness: 0.45 })

  // legs
  const legL = group(rig, -0.18, 0.9, 0)
  const legR = group(rig, 0.18, 0.9, 0)
  for (const leg of [legL, legR]) {
    addMesh(leg, new THREE.CapsuleGeometry(0.14, 0.52, 4, 10), pants, 0, -0.36, 0)
    addMesh(leg, roundBox(0.25, 0.2, 0.4, 0.07), boot, 0, -0.786, 0.07)
    addMesh(leg, roundBox(0.27, 0.06, 0.42, 0.04), mat(0x2c2c30, { roughness: 0.6 }), 0, -0.885, 0.07)
  }
  // torso
  const torso = group(rig, 0, 1.28, 0)
  addMesh(torso, roundBox(0.74, 0.8, 0.46, 0.2, 4), shirt, 0, 0, 0)
  // apron front
  addMesh(torso, roundBox(0.56, 0.9, 0.085, 0.06), apron, 0, -0.14, 0.235)
  addMesh(torso, roundBox(0.32, 0.24, 0.045, 0.04), apronDark, 0, -0.25, 0.285)
  // apron straps
  addMesh(torso, roundBox(0.065, 0.48, 0.04, 0.02), apronDark, -0.19, 0.36, 0.24, { rz: 0.17 })
  addMesh(torso, roundBox(0.065, 0.48, 0.04, 0.02), apronDark, 0.19, 0.36, 0.24, { rz: -0.17 })
  // belt + buckle
  addMesh(torso, roundBox(0.8, 0.09, 0.5, 0.03), mat(0x14100e, { roughness: 0.7 }), 0, 0.28, 0.0)
  addMesh(torso, roundBox(0.13, 0.1, 0.04, 0.02), mat(0xb08b4b, { metalness: 0.8, roughness: 0.35 }), 0, 0.28, 0.26)
  // blood stains
  addMesh(torso, new THREE.SphereGeometry(0.07, 8, 6), blood, -0.12, -0.08, 0.29, { scale: [1.2, 1, 0.22] })
  addMesh(torso, new THREE.SphereGeometry(0.045, 8, 6), blood, 0.16, -0.36, 0.3, { scale: [1, 1.4, 0.2] })
  addMesh(torso, new THREE.SphereGeometry(0.05, 8, 6), blood, 0.25, -0.1, 0.285, { scale: [0.8, 1.3, 0.2] })
  // small chest pocket with thermometer
  addMesh(torso, roundBox(0.15, 0.14, 0.035, 0.02), apronDark, 0.17, 0.14, 0.28)
  addMesh(torso, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), mat(0xe7e2d3), 0.19, 0.2, 0.305, { rz: -0.28 })
  addMesh(torso, new THREE.SphereGeometry(0.028, 8, 6), mat(0xda3d3d, { roughness: 0.3 }), 0.222, 0.3, 0.305)

  // arms
  const armL = group(torso, -0.45, 0.28, 0)
  const armR = group(torso, 0.45, 0.28, 0)
  for (const [arm, side] of [[armL, -1], [armR, 1]]) {
    addMesh(arm, new THREE.CapsuleGeometry(0.125, 0.44, 4, 10), sleeve, 0, -0.3, 0)
    // rolled cuff
    addMesh(arm, new THREE.CylinderGeometry(0.138, 0.138, 0.1, 10), mat(0x4a5563, { roughness: 0.9 }), 0, -0.5, 0)
    // forearm skin
    addMesh(arm, new THREE.CapsuleGeometry(0.09, 0.24, 4, 9), skin, 0, -0.63, 0)
    // glove
    addMesh(arm, new THREE.SphereGeometry(0.125, 10, 8), black, 0, -0.82, 0.02, { scale: [0.95, 1.15, 0.95] })
    addMesh(arm, new THREE.SphereGeometry(0.055, 8, 6), black, side * -0.11, -0.78, 0.06)
    // blood on glove
    addMesh(arm, new THREE.SphereGeometry(0.04, 7, 6), blood, side * 0.05, -0.87, 0.1)
  }
  armL.rotation.set(-0.32, 0, 0.14)
  armR.rotation.set(-0.32, 0, -0.14)

  // neck + head
  addMesh(torso, new THREE.CylinderGeometry(0.13, 0.16, 0.18, 9), skin, 0, 0.45, 0)
  const head = group(torso, 0, 0.68, 0)
  // burlap sack mask
  addMesh(head, new THREE.SphereGeometry(0.29, 18, 14), burlap, 0, 0.05, 0, { scale: [0.94, 1.08, 0.96] })
  addMesh(head, new THREE.SphereGeometry(0.3, 14, 10), burlapDark, 0, 0.03, -0.05, { scale: [0.97, 1.07, 0.9] })
  // eye holes
  for (const sx of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.068, 10, 8), black, sx * 0.095, 0.1, 0.235, { scale: [1.05, 0.82, 0.42], cast: false })
    addMesh(head, new THREE.SphereGeometry(0.022, 8, 6), mat(0xfff2d0, { emissive: 0xffdf9a, emissiveIntensity: 1.4, roughness: 0.2 }), sx * 0.09, 0.105, 0.27, { scale: [1, 1, 0.5], cast: false })
    // stitched X above eye
    addMesh(head, new THREE.BoxGeometry(0.012, 0.075, 0.012), black, sx * 0.18, 0.2, 0.225, { rz: sx * 0.7, cast: false })
    addMesh(head, new THREE.BoxGeometry(0.012, 0.075, 0.012), black, sx * 0.18, 0.2, 0.225, { rz: -sx * 0.7, cast: false })
  }
  // stitched grin
  addMesh(head, new THREE.BoxGeometry(0.25, 0.035, 0.03), mat(0x2a120f, { roughness: 0.8 }), 0, -0.07, 0.262, { rx: -0.08 })
  for (let i = -3; i <= 3; i++) {
    addMesh(head, new THREE.BoxGeometry(0.018, 0.085, 0.035), black, i * 0.04, -0.07, 0.27, { rz: 0.25 * (i % 2 ? 1 : -1) })
  }
  // sack seam on top / tie
  const tie = group(head, 0, 0.33, -0.02)
  addMesh(tie, new THREE.CylinderGeometry(0.12, 0.16, 0.07, 8), burlapDark, 0, 0, 0)
  // chef toque
  addMesh(head, new THREE.CylinderGeometry(0.26, 0.23, 0.28, 14), mat(0xd9d1c0, { roughness: 0.95 }), 0, 0.49, -0.01)
  addMesh(head, new THREE.SphereGeometry(0.29, 14, 9), mat(0xe4dccb, { roughness: 0.95 }), 0, 0.65, 0, { scale: [1.06, 0.6, 1.06] })
  // blood on toque + apron
  addMesh(head, new THREE.SphereGeometry(0.075, 8, 6), blood, 0.12, 0.5, 0.21, { scale: [1, 1.2, 0.35] })
  addMesh(head, new THREE.SphereGeometry(0.04, 8, 6), blood, -0.16, 0.6, 0.19, { scale: [1.2, 0.8, 0.4] })
  addMesh(head, new THREE.CylinderGeometry(0.265, 0.265, 0.045, 14), mat(0xbaaf9a, { roughness: 0.95 }), 0, 0.365, 0, {})

  // carry anchor (left hand-ish)
  const carryAnchor = group(torso, -0.58, 0.45, 0.42)
  // weapon mount in right glove
  const weaponMount = group(armR, 0, -0.82, 0.06)

  return {
    root, rig, torso, head, legL, legR, armL, armR, weaponMount, carryAnchor,
    weaponGlow: null,
    setWeapon(id) {
      this.weaponMount.clear()
      const m = createWeaponModel(id)
      this.weaponMount.add(m)
      this.weaponGlow = m.userData.sparkGlow || null
      this.currentWeapon = id
    },
  }
}

// ===========================================================================
// CARRY ITEMS — trays of meat / dishes
// ===========================================================================
export function createCarryModel(item) {
  const g = new THREE.Group()
  const trayMat = mat(0x4b3324, { roughness: 0.8 })
  const lower = item.type === 'raw' || item.type === 'cooked'
  if (lower) {
    addMesh(g, roundBox(0.68, 0.055, 0.5, 0.04), trayMat, 0, 0, 0)
    addMesh(g, roundBox(0.72, 0.035, 0.54, 0.03), mat(0x2b1c13, { roughness: 0.85 }), 0, -0.035, 0)
    addMesh(g, roundBox(0.62, 0.03, 0.44, 0.03), mat(0x7a6a58, { roughness: 0.9 }), 0, 0.035, 0)
  }
  if (item.type === 'raw') {
    const meat = mat(0xb64448, { roughness: 0.5 })
    const fat = mat(0xe9c8ba, { roughness: 0.6 })
    const d = [
      [-0.18, 0.11, -0.06, 0.17], [0.06, 0.13, 0.07, 0.2], [0.21, 0.1, -0.09, 0.13], [-0.02, 0.1, -0.14, 0.11],
    ]
    for (const [x, y, z, s] of d) {
      addMesh(g, new THREE.SphereGeometry(s, 9, 7), meat, x, y, z, { scale: [1.2, 0.72, 1], rz: x * 2 })
      addMesh(g, new THREE.SphereGeometry(s * 0.28, 7, 6), fat, x + s * 0.35, y + s * 0.15, z, { scale: [1, 0.7, 1.5] })
    }
    // bone sticking up
    addMesh(g, new THREE.CylinderGeometry(0.026, 0.032, 0.27, 7), mat(0xe7dcc4, { roughness: 0.7 }), -0.05, 0.25, 0.03, { rz: 0.55, rx: 0.2 })
    addMesh(g, new THREE.SphereGeometry(0.055, 8, 6), mat(0xe7dcc4, { roughness: 0.7 }), -0.13, 0.36, 0.06, { scale: [1, 0.8, 1] })
    // sprig
    addMesh(g, new THREE.ConeGeometry(0.035, 0.16, 5), mat(0x5f8a4a, { roughness: 0.9 }), 0.2, 0.16, 0.11, { rz: -0.6 })
  } else if (item.type === 'cooked') {
    const col = item.cook === 'rare' ? 0xc4645a : item.cook === 'golden' ? 0xb56a25 : 0x3a2b28
    const crust = mat(col, { roughness: 0.6 })
    addMesh(g, new THREE.SphereGeometry(0.25, 12, 9), crust, -0.06, 0.19, 0.0, { scale: [1.3, 0.82, 0.92] })
    addMesh(g, new THREE.SphereGeometry(0.17, 10, 8), mat(col, { roughness: 0.65 }), 0.19, 0.15, 0.02, { scale: [1, 0.8, 1] })
    // bones
    addMesh(g, new THREE.CylinderGeometry(0.032, 0.036, 0.36, 7), mat(0xe9dfc8, { roughness: 0.7 }), -0.05, 0.28, 0.02, { rz: 0.65 })
    addMesh(g, new THREE.SphereGeometry(0.06, 8, 6), mat(0xe9dfc8, { roughness: 0.7 }), 0.04, 0.39, 0.05)
    addMesh(g, new THREE.SphereGeometry(0.045, 8, 6), mat(0xe9dfc8, { roughness: 0.7 }), -0.13, 0.42, 0.06)
    // glaze shine
    addMesh(g, new THREE.SphereGeometry(0.05, 7, 6), mat(0xffc46b, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.4 }), -0.13, 0.31, -0.07, { scale: [1.4, 0.45, 1] })
    // herbs
    for (const [x, z, r] of [[-0.22, 0.1, 0.6], [-0.08, -0.14, -0.5], [0.13, 0.12, 1.2]]) {
      addMesh(g, new THREE.ConeGeometry(0.035, 0.17, 5), mat(0x5d8d48, { roughness: 0.9 }), x, 0.34, z, { rz: r, rx: 0.4 })
    }
    if (item.cook === 'charred') {
      // little smoke wisps via dark puffs
      for (const [x, y, z, s] of [[-0.08, 0.45, 0, 0.07], [0.03, 0.55, 0.03, 0.09], [-0.02, 0.68, 0.0, 0.11]]) {
        addMesh(g, new THREE.SphereGeometry(s, 7, 6), mat(0x18171c, { transparent: true, opacity: 0.35, roughness: 1 }), x, y, z, { cast: false })
      }
    }
  } else if (item.type === 'dish') {
    const silver = mat(0xd5dde4, { metalness: 0.9, roughness: 0.2 })
    addMesh(g, new THREE.CylinderGeometry(0.36, 0.3, 0.045, 24), silver, 0, 0.02, 0)
    addMesh(g, new THREE.CylinderGeometry(0.38, 0.38, 0.018, 24), mat(0x8b7b5c, { metalness: 0.8, roughness: 0.35 }), 0, 0.01, 0)
    // cloche dome
    const dome = addMesh(g, new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), silver, 0, 0.045, 0)
    dome.scale.set(1, 0.82, 1)
    addMesh(g, new THREE.SphereGeometry(0.055, 10, 8), mat(0xffca63, { metalness: 0.8, roughness: 0.25 }), 0, 0.32, 0)
    // seasoning ribbon
    if (item.seasoning) {
      const colors = { salt: 0xe4dccb, paprika: 0xff6a3d, herbs: 0x86d077, truffle: 0x8f7ad6, ghost: 0x61e7ff }
      addMesh(g, new THREE.TorusGeometry(0.306, 0.022, 6, 22, Math.PI), mat(colors[item.seasoning] || 0xffffff, { roughness: 0.5 }), 0, 0.055, 0, { rx: 0 })
    }
  }
  return g
}

// ===========================================================================
// RAGDOLLS — living patchwork people
// ===========================================================================
const RAG_PALETTES = [
  { coat: 0x36506b, pants: 0x2b2f3a, skin: 0xc9b18f, hair: 0x5a3421, patch: 0xa64b3c, shoe: 0x1d1714 },
  { coat: 0x6a3b44, pants: 0x2a2f35, skin: 0xd4c2a4, hair: 0x2a2420, patch: 0x3f6a5c, shoe: 0x211815 },
  { coat: 0x4c5c3b, pants: 0x3a2d27, skin: 0xbfa683, hair: 0xb68b4a, patch: 0x85537e, shoe: 0x1b1512 },
  { coat: 0x7a5a32, pants: 0x262c3e, skin: 0xd6b696, hair: 0x6b6b6b, patch: 0x3a5f88, shoe: 0x1d1714 },
  { coat: 0x3f3c66, pants: 0x26262b, skin: 0xb5967c, hair: 0x8e2f2f, patch: 0xd0a24a, shoe: 0x151311 },
  { coat: 0x7b3f2a, pants: 0x2b3a3a, skin: 0xd7c5ad, hair: 0x1e1b1c, patch: 0x9c6b8f, shoe: 0x1a1412 },
  { coat: 0x2f605f, pants: 0x3c3130, skin: 0xc2aa8e, hair: 0xcfc0a0, patch: 0xc25b46, shoe: 0x1a1412 },
]

export function createRagdoll(variant = 0) {
  const rnd = mulberry32(100 + variant * 17)
  const pal = RAG_PALETTES[variant % RAG_PALETTES.length]
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const coat = mat(pal.coat, { roughness: 0.96 })
  const coatDark = mat(new THREE.Color(pal.coat).multiplyScalar(0.65), { roughness: 0.96 })
  const pants = mat(pal.pants, { roughness: 0.97 })
  const skin = mat(pal.skin, { roughness: 0.96 })
  const hair = mat(pal.hair, { roughness: 0.98 })
  const patchM = mat(pal.patch, { roughness: 0.97 })
  const shoe = mat(pal.shoe, { roughness: 0.8 })
  const black = mat(0x0c0b0d, { roughness: 0.7 })
  const white = basic(0xf3eee0)
  const thread = mat(0xd8c9ae, { roughness: 1 })
  const mouthMat = mat(0x2a0d12, { roughness: 0.7 })
  const tongue = mat(0x9e3b49, { roughness: 0.7 })

  // legs
  const legL = group(rig, -0.145, 0.86, 0)
  const legR = group(rig, 0.145, 0.86, 0)
  for (const leg of [legL, legR]) {
    addMesh(leg, new THREE.CapsuleGeometry(0.108, 0.5, 4, 8), pants, 0, -0.33, 0)
    addMesh(leg, roundBox(0.2, 0.14, 0.33, 0.06), shoe, 0, -0.73, 0.07)
    addMesh(leg, new THREE.BoxGeometry(0.21, 0.025, 0.36), mat(0x0b0b0d, { roughness: 0.8 }), 0, -0.805, 0.07)
  }
  // torso
  const torso = group(rig, 0, 1.26, 0)
  addMesh(torso, roundBox(0.58, 0.74, 0.38, 0.17, 3), coat, 0, 0, 0)
  // coat opening / lapels
  addMesh(torso, roundBox(0.055, 0.62, 0.045, 0.02), coatDark, 0, 0.0, 0.185)
  // buttons
  for (let i = 0; i < 3; i++) {
    addMesh(torso, new THREE.SphereGeometry(0.03, 7, 6), i === 1 ? patchM : thread, 0.035, 0.2 - i * 0.18, 0.215, { cast: false })
  }
  // patch sewn on chest / shoulder
  addMesh(torso, roundBox(0.17, 0.15, 0.03, 0.015), patchM, -0.15, 0.12, 0.185, { rz: (rnd() - 0.5) * 0.6 })
  // stitches on patch
  for (let i = 0; i < 3; i++) {
    addMesh(torso, new THREE.BoxGeometry(0.06, 0.012, 0.012), thread, -0.15, 0.07 + i * 0.05, 0.205, { rz: 0.15, cast: false })
  }
  // belt line
  addMesh(torso, roundBox(0.63, 0.07, 0.42, 0.025), coatDark, 0, -0.27, 0)
  // neck + scarf optional
  addMesh(torso, new THREE.CylinderGeometry(0.095, 0.12, 0.13, 8), skin, 0, 0.42, 0)
  const scarf = rnd() > 0.55
  if (scarf) {
    addMesh(torso, new THREE.TorusGeometry(0.145, 0.055, 7, 14), mat(pal.patch, { roughness: 0.95 }), 0, 0.42, 0, { rx: Math.PI / 2 })
    addMesh(torso, roundBox(0.1, 0.32, 0.055, 0.03), mat(pal.patch, { roughness: 0.95 }), 0.12, 0.25, 0.2, { rz: -0.1 })
  }

  // arms with elbows
  const arms = {}
  for (const [name, sx] of [['L', -1], ['R', 1]]) {
    const shoulder = group(torso, sx * 0.35, 0.24, 0)
    addMesh(shoulder, new THREE.SphereGeometry(0.125, 9, 7), coat, 0, 0, 0)
    addMesh(shoulder, new THREE.CapsuleGeometry(0.092, 0.26, 3, 8), coat, 0, -0.19, 0)
    const elbow = group(shoulder, 0, -0.37, 0)
    addMesh(elbow, new THREE.CapsuleGeometry(0.082, 0.23, 3, 8), coat, 0, -0.16, 0)
    // cuff + hand
    addMesh(elbow, new THREE.CylinderGeometry(0.092, 0.082, 0.06, 8), patchM, 0, -0.31, 0)
    addMesh(elbow, new THREE.SphereGeometry(0.102, 9, 7), skin, 0, -0.4, 0.01, { scale: [0.95, 1.05, 0.95] })
    // mitten thumb
    addMesh(elbow, new THREE.SphereGeometry(0.045, 7, 6), skin, sx * -0.08, -0.38, 0.05)
    shoulder.rotation.z = sx * -0.12
    shoulder.rotation.x = -0.08
    elbow.rotation.x = -0.18
    arms[name] = { shoulder, elbow }
  }

  // head
  const head = group(torso, 0, 0.68, 0)
  addMesh(head, new THREE.SphereGeometry(0.255, 16, 12), skin, 0, 0.03, 0, { scale: [0.95, 1.04, 0.95] })
  // nose stitched
  addMesh(head, new THREE.SphereGeometry(0.04, 8, 6), skin, 0, -0.01, 0.25, { scale: [0.8, 0.9, 1.1] })
  // eyes: button eyes with cross stitching
  for (const sx of [-1, 1]) {
    addMesh(head, new THREE.CylinderGeometry(0.052, 0.052, 0.035, 12), black, sx * 0.088, 0.075, 0.23, { rx: Math.PI / 2, cast: false })
    addMesh(head, new THREE.CylinderGeometry(0.026, 0.026, 0.04, 10), rnd() > 0.5 ? white : mat(0xd7d1c2), sx * 0.088, 0.075, 0.234, { rx: Math.PI / 2, cast: false })
    for (const [dx, dy, rz] of [[-0.016, 0, 0.7], [0.016, 0, -0.7]]) {
      addMesh(head, new THREE.BoxGeometry(0.008, 0.065, 0.009), black, sx * 0.088 + dx, 0.075 + dy, 0.262, { rz, cast: false })
    }
    // embroidered brow
    addMesh(head, new THREE.BoxGeometry(0.09, 0.014, 0.02), hair, sx * 0.088, 0.15, 0.225, { rz: sx * -0.16, cast: false })
  }
  // mouth (closed stitches)
  const mouthClosed = group(head, 0, -0.095, 0.245)
  addMesh(mouthClosed, new THREE.BoxGeometry(0.17, 0.018, 0.022), mouthMat, 0, 0, 0, { cast: false })
  for (let i = -2; i <= 2; i++) {
    addMesh(mouthClosed, new THREE.BoxGeometry(0.011, 0.055, 0.019), thread, i * 0.035, 0, 0.003, { rz: 0.35 * (i % 2 ? 1 : -1), cast: false })
  }
  // mouth (open, for screaming)
  const mouthOpen = group(head, 0, -0.1, 0.24)
  const mOpen = addMesh(mouthOpen, new THREE.SphereGeometry(0.085, 10, 8), mouthMat, 0, 0, 0, { scale: [1.0, 0.78, 0.38], cast: false })
  addMesh(mouthOpen, new THREE.SphereGeometry(0.05, 8, 6), tongue, 0, -0.025, 0.025, { scale: [0.8, 0.5, 0.5], cast: false })
  mouthOpen.visible = false
  mouthOpen.scale.setScalar(0.01)

  // hair / hats
  const hairType = variant % 4
  if (hairType === 0) {
    // knitted beanie
    addMesh(head, new THREE.SphereGeometry(0.268, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.055, 0)
    addMesh(head, new THREE.TorusGeometry(0.245, 0.045, 8, 18), mat(pal.patch, { roughness: 0.98 }), 0, 0.105, 0, { rx: Math.PI / 2 })
    addMesh(head, new THREE.SphereGeometry(0.055, 8, 6), thread, 0, 0.34, 0)
  } else if (hairType === 1) {
    // flat cap + hair sides
    addMesh(head, new THREE.SphereGeometry(0.262, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.46), hair, 0, 0.06, 0)
    addMesh(head, new THREE.CylinderGeometry(0.22, 0.27, 0.075, 12), mat(pal.patch, { roughness: 0.95 }), 0, 0.25, 0.015)
    addMesh(head, roundBox(0.34, 0.035, 0.24, 0.03), mat(pal.patch, { roughness: 0.95 }), 0, 0.22, 0.23, { rx: 0.12 })
  } else if (hairType === 2) {
    // bun + fringe
    addMesh(head, new THREE.SphereGeometry(0.267, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.075, -0.025)
    addMesh(head, new THREE.SphereGeometry(0.12, 10, 8), hair, 0.04, 0.31, -0.2)
    addMesh(head, new THREE.TorusGeometry(0.07, 0.02, 6, 12), patchM, 0.04, 0.33, -0.16, { rx: 0.5 })
    addMesh(head, new THREE.ConeGeometry(0.07, 0.16, 6), hair, -0.14, 0.16, 0.14, { rz: 0.9 })
  } else {
    // bald with wild side tufts + little bow
    addMesh(head, new THREE.SphereGeometry(0.09, 8, 6), hair, -0.24, 0.08, -0.03, { scale: [0.6, 1.1, 1.2] })
    addMesh(head, new THREE.SphereGeometry(0.09, 8, 6), hair, 0.24, 0.08, -0.03, { scale: [0.6, 1.1, 1.2] })
    addMesh(head, new THREE.SphereGeometry(0.055, 8, 6), patchM, 0.03, 0.3, -0.08)
    addMesh(head, new THREE.ConeGeometry(0.05, 0.13, 6), patchM, 0.1, 0.34, -0.08, { rz: -0.9 })
    addMesh(head, new THREE.ConeGeometry(0.05, 0.13, 6), patchM, -0.04, 0.34, -0.08, { rz: 0.9 })
  }

  root.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return {
    root, rig, torso, head, legL, legR, armL: arms.L, armR: arms.R,
    mouthClosed, mouthOpen, height: 1.95,
  }
}

// ===========================================================================
// MONSTERS — the clientele
// ===========================================================================
export function createMonster(speciesId) {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)
  const flat = { flatShading: true }
  const info = { root, rig, arms: [], tentacles: [], mouth: null, extras: [] }

  if (speciesId === 'gristle') {
    const skin = mat(0x718c43, { roughness: 0.9, ...flat })
    const bellyM = mat(0x9aab5c, { roughness: 0.92, ...flat })
    const overalls = mat(0x2c4259, { roughness: 0.95 })
    const tusk = mat(0xe7dcc0, { roughness: 0.7 })
    const mouthM = mat(0x2a0f14, { roughness: 0.8 })
    // big belly + torso
    addMesh(rig, new THREE.SphereGeometry(0.6, 12, 9), skin, 0, 1.16, 0, { scale: [1.0, 1.05, 0.92] })
    addMesh(rig, new THREE.SphereGeometry(0.45, 11, 8), bellyM, 0, 1.1, 0.28, { scale: [1.0, 0.98, 0.72] })
    // overalls bib + straps
    addMesh(rig, roundBox(0.56, 0.48, 0.16, 0.05), overalls, 0, 0.89, 0.46)
    addMesh(rig, new THREE.BoxGeometry(0.1, 0.58, 0.06), overalls, -0.23, 1.35, 0.38, { rx: -0.25, rz: -0.18 })
    addMesh(rig, new THREE.BoxGeometry(0.1, 0.58, 0.06), overalls, 0.23, 1.35, 0.38, { rx: -0.25, rz: 0.18 })
    addMesh(rig, new THREE.SphereGeometry(0.045, 7, 6), mat(0xd6b05b, { metalness: 0.7, roughness: 0.4 }), -0.18, 1.13, 0.54)
    addMesh(rig, new THREE.SphereGeometry(0.045, 7, 6), mat(0xd6b05b, { metalness: 0.7, roughness: 0.4 }), 0.18, 1.13, 0.54)
    // stained napkin bib
    addMesh(rig, new THREE.ConeGeometry(0.26, 0.34, 3), mat(0xd9cdb8, { roughness: 0.95 }), 0, 1.56, 0.45, { rx: 0.25, rz: Math.PI })
    // head
    const head = group(rig, 0, 1.86, 0.05)
    addMesh(head, new THREE.SphereGeometry(0.37, 12, 9), skin, 0, 0, 0, { scale: [1.05, 0.95, 0.95] })
    // ears
    addMesh(head, new THREE.ConeGeometry(0.11, 0.28, 6), skin, -0.4, 0.06, -0.02, { rz: -1.15, rx: 0.2 })
    addMesh(head, new THREE.ConeGeometry(0.11, 0.28, 6), skin, 0.4, 0.06, -0.02, { rz: 1.15, rx: 0.2 })
    // eyes
    for (const sx of [-1, 1]) {
      addMesh(head, new THREE.SphereGeometry(0.075, 9, 7), mat(0xe8d56d, { emissive: 0xb89a2a, emissiveIntensity: 0.6, roughness: 0.3 }), sx * 0.14, 0.12, 0.3, { scale: [1, 0.85, 0.6] })
      addMesh(head, new THREE.SphereGeometry(0.03, 8, 6), black, sx * 0.14, 0.12, 0.35, { scale: [0.5, 1.25, 0.5], cast: false })
      addMesh(head, new THREE.BoxGeometry(0.17, 0.04, 0.06), mat(0x3d4d23, { roughness: 0.9 }), sx * 0.14, 0.24, 0.28, { rz: sx * -0.32 })
    }
    // wide mouth
    const mouth = group(head, 0, -0.09, 0.28)
    addMesh(mouth, new THREE.SphereGeometry(0.2, 10, 7), mouthM, 0, 0, 0, { scale: [1.35, 0.45, 0.45] })
    // lower lip
    addMesh(mouth, new THREE.SphereGeometry(0.16, 9, 6), mat(0x8e5b35, { roughness: 0.8 }), 0, -0.075, 0.06, { scale: [1.35, 0.35, 0.5] })
    // tusks
    addMesh(head, new THREE.ConeGeometry(0.05, 0.22, 7), tusk, -0.22, -0.04, 0.35, { rx: -0.15, rz: -0.25 })
    addMesh(head, new THREE.ConeGeometry(0.05, 0.22, 7), tusk, 0.22, -0.04, 0.35, { rx: -0.15, rz: 0.25 })
    // teeth
    for (let i = -2; i <= 2; i++) {
      addMesh(mouth, new THREE.ConeGeometry(0.028, 0.08, 5), tusk, i * 0.085, 0.055, 0.07, { rx: Math.PI })
    }
    // tiny fancy hat
    addMesh(head, new THREE.CylinderGeometry(0.12, 0.13, 0.2, 9), mat(0x1e1c24, { roughness: 0.8 }), 0.13, 0.42, 0, { rz: -0.16 })
    addMesh(head, new THREE.CylinderGeometry(0.22, 0.22, 0.035, 12), mat(0x1e1c24, { roughness: 0.8 }), 0.16, 0.32, 0, { rz: -0.16 })
    addMesh(head, new THREE.CylinderGeometry(0.135, 0.135, 0.045, 9), mat(0x8e2740, { roughness: 0.6 }), 0.135, 0.36, 0, { rz: -0.16 })
    info.head = head
    info.mouth = mouth
    // arms resting forward on table
    for (const sx of [-1, 1]) {
      const arm = group(rig, sx * 0.61, 1.55, 0)
      addMesh(arm, new THREE.CapsuleGeometry(0.16, 0.42, 4, 8), skin, 0, -0.28, 0)
      const fore = group(arm, 0, -0.56, 0)
      addMesh(fore, new THREE.CapsuleGeometry(0.14, 0.38, 4, 8), skin, 0, -0.26, 0)
      addMesh(fore, new THREE.SphereGeometry(0.17, 9, 7), skin, 0, -0.54, 0.02, { scale: [1, 0.82, 1.05] })
      arm.rotation.set(-0.62, 0, sx * 0.28)
      fore.rotation.x = -0.7
      info.arms.push({ shoulder: arm, elbow: fore, side: sx })
    }
  } else if (speciesId === 'umbra') {
    const gown = mat(0x2a1d42, { roughness: 0.85, ...flat })
    const gownLight = mat(0x45326b, { roughness: 0.8, ...flat })
    const pale = mat(0xc7bbdb, { roughness: 0.8, ...flat })
    const black = mat(0x0b0810, { roughness: 0.7 })
    const cyan = basic(0x7ff7e0, { toneMapped: false })
    // gown / seated height
    addMesh(rig, new THREE.CylinderGeometry(0.26, 0.62, 1.28, 9), gown, 0, 0.72, 0)
    addMesh(rig, new THREE.TorusGeometry(0.42, 0.08, 7, 12), gownLight, 0, 0.55, 0, { rx: Math.PI / 2 })
    addMesh(rig, new THREE.SphereGeometry(0.36, 9, 7), gown, 0, 1.48, 0, { scale: [0.88, 1.1, 0.8] })
    // high collar
    addMesh(rig, new THREE.CylinderGeometry(0.42, 0.27, 0.34, 10, 1, true), gownLight, 0, 1.76, -0.06, { rx: -0.18 })
    // fur stole
    addMesh(rig, new THREE.TorusGeometry(0.33, 0.09, 7, 12), mat(0xb7a8c9, { roughness: 1 }), 0, 1.62, 0.02, { rx: Math.PI / 2 })
    // head
    const head = group(rig, 0, 2.08, 0.05)
    addMesh(head, new THREE.SphereGeometry(0.25, 12, 9), pale, 0, 0, 0, { scale: [0.9, 1.18, 0.9] })
    // eyes
    for (const sx of [-1, 1]) {
      addMesh(head, new THREE.SphereGeometry(0.085, 10, 8), black, sx * 0.095, 0.06, 0.19, { scale: [0.88, 1.25, 0.45] })
      addMesh(head, new THREE.SphereGeometry(0.032, 8, 6), cyan, sx * 0.095, 0.06, 0.23, { scale: [0.8, 1.15, 0.4], cast: false })
      // lashes
      addMesh(head, new THREE.BoxGeometry(0.13, 0.014, 0.025), black, sx * 0.1, 0.16, 0.2, { rz: sx * -0.28, cast: false })
    }
    // lips
    addMesh(head, new THREE.SphereGeometry(0.05, 8, 6), mat(0x6b1e47, { roughness: 0.5 }), 0, -0.08, 0.215, { scale: [1.2, 0.45, 0.4] })
    // hair swoop + wide hat
    addMesh(head, new THREE.SphereGeometry(0.265, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), black, 0, 0.09, -0.025)
    addMesh(head, new THREE.CylinderGeometry(0.55, 0.58, 0.05, 18), black, 0, 0.31, 0, { rx: -0.05 })
    addMesh(head, new THREE.CylinderGeometry(0.24, 0.3, 0.32, 14), gown, 0, 0.48, 0, { rz: 0.08 })
    addMesh(head, new THREE.CylinderGeometry(0.305, 0.31, 0.06, 14), mat(0x9a6ad6, { roughness: 0.5, emissive: 0x3a1a66, emissiveIntensity: 0.5 }), 0, 0.36, 0)
    // feather
    addMesh(head, new THREE.ConeGeometry(0.07, 0.55, 5), mat(0x7ff7e0, { roughness: 0.7, emissive: 0x1b5f58, emissiveIntensity: 0.4 }), 0.36, 0.58, -0.02, { rz: -0.6 })
    info.head = head
    // long arms with claws
    for (const sx of [-1, 1]) {
      const arm = group(rig, sx * 0.37, 1.52, 0)
      addMesh(arm, new THREE.CapsuleGeometry(0.07, 0.42, 4, 7), gownLight, 0, -0.27, 0)
      const fore = group(arm, 0, -0.52, 0)
      addMesh(fore, new THREE.CapsuleGeometry(0.06, 0.4, 4, 7), gown, 0, -0.25, 0)
      addMesh(fore, new THREE.SphereGeometry(0.085, 8, 6), pale, 0, -0.48, 0.0, { scale: [0.8, 1.1, 0.7] })
      for (let f = -1; f <= 1; f++) {
        addMesh(fore, new THREE.ConeGeometry(0.022, 0.2, 5), pale, f * 0.045, -0.6, 0.04, { rx: 0.35 })
      }
      arm.rotation.set(-0.58, 0, sx * 0.24)
      fore.rotation.x = -0.55
      info.arms.push({ shoulder: arm, elbow: fore, side: sx })
    }
  } else if (speciesId === 'bones') {
    const bone = mat(0xe5dcc6, { roughness: 0.75, ...flat })
    const suit = mat(0x222737, { roughness: 0.9, ...flat })
    const suitLight = mat(0x343b52, { roughness: 0.9, ...flat })
    const red = mat(0xa5243a, { roughness: 0.6 })
    const black = mat(0x09090c, { roughness: 0.7 })
    // pelvis + spine
    addMesh(rig, roundBox(0.38, 0.2, 0.26, 0.07), bone, 0, 0.92, 0)
    // jacket torso
    addMesh(rig, roundBox(0.58, 0.72, 0.34, 0.12), suit, 0, 1.35, 0)
    // shirt V + lapels
    addMesh(rig, new THREE.ConeGeometry(0.2, 0.44, 3), mat(0xe9e3d6, { roughness: 0.9 }), 0, 1.44, 0.17, { rx: 0.06, rz: Math.PI })
    addMesh(rig, new THREE.BoxGeometry(0.08, 0.5, 0.04), suitLight, -0.16, 1.44, 0.185, { rz: -0.24 })
    addMesh(rig, new THREE.BoxGeometry(0.08, 0.5, 0.04), suitLight, 0.16, 1.44, 0.185, { rz: 0.24 })
    // ribcage peeking through cutout lines
    for (let i = 0; i < 3; i++) addMesh(rig, new THREE.BoxGeometry(0.22, 0.035, 0.03), bone, 0, 1.5 - i * 0.1, 0.185)
    // bow tie
    addMesh(rig, new THREE.ConeGeometry(0.08, 0.13, 4), red, -0.075, 1.63, 0.2, { rz: Math.PI / 2, ry: 0 })
    addMesh(rig, new THREE.ConeGeometry(0.08, 0.13, 4), red, 0.075, 1.63, 0.2, { rz: -Math.PI / 2 })
    addMesh(rig, new THREE.SphereGeometry(0.04, 7, 6), red, 0, 1.63, 0.215)
    // arms in suit sleeves with bone hands
    for (const sx of [-1, 1]) {
      const arm = group(rig, sx * 0.37, 1.57, 0)
      addMesh(arm, new THREE.CapsuleGeometry(0.085, 0.42, 3, 7), suit, 0, -0.27, 0)
      const fore = group(arm, 0, -0.52, 0)
      addMesh(fore, new THREE.CapsuleGeometry(0.075, 0.36, 3, 7), suit, 0, -0.23, 0)
      addMesh(fore, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 7), mat(0xe9e3d6), 0, -0.43, 0)
      addMesh(fore, new THREE.SphereGeometry(0.085, 8, 6), bone, 0, -0.5, 0, { scale: [0.9, 1.0, 0.7] })
      for (let f = -1; f <= 1; f++) addMesh(fore, new THREE.CapsuleGeometry(0.022, 0.11, 3, 5), bone, f * 0.042, -0.59, 0.03, { rx: 0.5 })
      arm.rotation.set(-0.62, 0, sx * 0.22)
      fore.rotation.x = -0.62
      info.arms.push({ shoulder: arm, elbow: fore, side: sx })
    }
    // neck + skull
    addMesh(rig, new THREE.CylinderGeometry(0.055, 0.07, 0.18, 7), bone, 0, 1.8, 0)
    const head = group(rig, 0, 2.08, 0.03)
    addMesh(head, new THREE.SphereGeometry(0.27, 12, 9), bone, 0, 0.05, 0, { scale: [0.94, 1.05, 0.96] })
    addMesh(head, roundBox(0.26, 0.15, 0.22, 0.06), bone, 0, -0.19, 0.07)
    // jaw line + teeth
    addMesh(head, new THREE.BoxGeometry(0.22, 0.03, 0.04), black, 0, -0.14, 0.2)
    for (let i = -2; i <= 2; i++) addMesh(head, new THREE.BoxGeometry(0.032, 0.06, 0.035), mat(0xf0e8d6), i * 0.047, -0.155, 0.2)
    // eye sockets + glow
    for (const sx of [-1, 1]) {
      addMesh(head, new THREE.SphereGeometry(0.075, 9, 7), black, sx * 0.1, 0.07, 0.21, { scale: [0.95, 1.15, 0.5] })
      addMesh(head, new THREE.SphereGeometry(0.026, 8, 6), basic(0xffcf6b, { toneMapped: false }), sx * 0.1, 0.07, 0.245, { scale: [1, 1, 0.5], cast: false })
    }
    // nasal hole
    addMesh(head, new THREE.ConeGeometry(0.035, 0.08, 3), black, 0, -0.045, 0.255, { rx: Math.PI, cast: false })
    // fedora
    addMesh(head, new THREE.CylinderGeometry(0.43, 0.46, 0.045, 14), suit, 0, 0.31, 0, { rx: -0.06 })
    addMesh(head, new THREE.CylinderGeometry(0.24, 0.28, 0.26, 12), suit, 0, 0.44, 0, { rz: 0.06 })
    addMesh(head, new THREE.CylinderGeometry(0.285, 0.29, 0.05, 12), red, 0, 0.35, 0, { rz: 0.06 })
    info.head = head
  } else if (speciesId === 'maw') {
    const purple = mat(0x64388c, { roughness: 0.85, ...flat })
    const purpleDark = mat(0x40225e, { roughness: 0.9, ...flat })
    const tentM = mat(0x7a479f, { roughness: 0.8, ...flat })
    const white = mat(0xf1ead8, { roughness: 0.4 })
    const iris = mat(0xffa63d, { roughness: 0.3, emissive: 0x7a3400, emissiveIntensity: 0.5 })
    const black = mat(0x07060a, { roughness: 0.5 })
    // main body
    addMesh(rig, new THREE.SphereGeometry(0.62, 13, 10), purple, 0, 1.4, 0, { scale: [1.02, 1.06, 0.96] })
    // lumps
    for (const [x, y, z, r] of [[-0.45, 1.82, 0.12, 0.2], [0.42, 1.0, 0.2, 0.24], [0.5, 1.75, -0.1, 0.17], [-0.3, 0.95, 0.3, 0.2]]) {
      addMesh(rig, new THREE.SphereGeometry(r, 8, 6), purpleDark, x, y, z)
    }
    // giant eye
    addMesh(rig, new THREE.SphereGeometry(0.36, 16, 12), white, 0, 1.56, 0.47, { scale: [1, 1, 0.62] })
    addMesh(rig, new THREE.SphereGeometry(0.19, 14, 10), iris, 0, 1.56, 0.68, { scale: [1, 1, 0.32] })
    addMesh(rig, new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), black, 0, 1.56, 0.75, { rx: Math.PI / 2, scale: [0.55, 1, 1.6] })
    // eye lid upper
    addMesh(rig, new THREE.TorusGeometry(0.36, 0.06, 7, 18), purple, 0, 1.56, 0.42, { scale: [1.04, 1.04, 0.75] })
    // tiny top hat
    addMesh(rig, new THREE.CylinderGeometry(0.32, 0.35, 0.045, 14), black, 0.16, 2.06, -0.05, { rz: -0.16 })
    addMesh(rig, new THREE.CylinderGeometry(0.18, 0.2, 0.3, 12), purpleDark, 0.19, 2.23, -0.05, { rz: -0.16 })
    addMesh(rig, new THREE.CylinderGeometry(0.205, 0.21, 0.05, 12), mat(0x7ff7e0, { roughness: 0.5, emissive: 0x1c6f65, emissiveIntensity: 0.5 }), 0.175, 2.14, -0.05, { rz: -0.16 })
    // little bowtie
    addMesh(rig, new THREE.ConeGeometry(0.09, 0.15, 4), mat(0xdba93a, { roughness: 0.5 }), -0.1, 1.0, 0.54, { rz: Math.PI / 2 })
    addMesh(rig, new THREE.ConeGeometry(0.09, 0.15, 4), mat(0xdba93a, { roughness: 0.5 }), 0.1, 1.0, 0.54, { rz: -Math.PI / 2 })
    addMesh(rig, new THREE.SphereGeometry(0.045, 7, 6), mat(0x8a2626), 0, 1.0, 0.56)
    // tentacles around the mouth
    const tentPositions = [
      [-0.36, 0.92, 0.38, -0.5], [0.36, 0.9, 0.38, 0.5], [-0.52, 1.25, 0.3, -0.9], [0.54, 1.25, 0.3, 0.9], [0.0, 0.82, 0.52, 0.0],
    ]
    for (const [x, y, z, rot] of tentPositions) {
      const t = group(rig, x, y, z)
      const seg1 = addMesh(t, new THREE.CapsuleGeometry(0.075, 0.3, 4, 7), tentM, 0, -0.2, 0.06, { rx: -0.25 })
      const tip = group(t, 0, -0.4, 0.12)
      addMesh(tip, new THREE.CapsuleGeometry(0.055, 0.22, 4, 7), tentM, 0, -0.15, 0.02, { rx: 0.35 })
      addMesh(tip, new THREE.SphereGeometry(0.04, 6, 5), mat(0xd58ee8, { roughness: 0.3, emissive: 0x5a2a66, emissiveIntensity: 0.4 }), 0, -0.3, 0.08)
      t.rotation.set(-0.5, 0, rot * 0.35)
      info.tentacles.push({ group: t, tip, phase: Math.random() * 6 })
    }
    info.head = group(rig, 0, 1.56, 0.5)
  } else if (speciesId === 'glutton') {
    const fish = mat(0x3e6677, { roughness: 0.8, ...flat })
    const belly = mat(0x9db7a8, { roughness: 0.85, ...flat })
    const fin = mat(0x7a4f8f, { roughness: 0.8, ...flat })
    const mouthM = mat(0x2b0e15, { roughness: 0.8 })
    const tooth = mat(0xefe6cf, { roughness: 0.5 })
    const overalls = mat(0x5a3428, { roughness: 0.9 })
    // enormous belly
    addMesh(rig, new THREE.SphereGeometry(0.68, 13, 10), fish, 0, 1.16, 0, { scale: [1.04, 1.0, 0.95] })
    addMesh(rig, new THREE.SphereGeometry(0.52, 11, 8), belly, 0, 1.05, 0.28, { scale: [1, 0.98, 0.72] })
    // overall straps
    addMesh(rig, new THREE.BoxGeometry(0.1, 0.7, 0.06), overalls, -0.22, 1.46, 0.47, { rx: -0.2 })
    addMesh(rig, new THREE.BoxGeometry(0.1, 0.7, 0.06), overalls, 0.22, 1.46, 0.47, { rx: -0.2 })
    addMesh(rig, roundBox(0.5, 0.3, 0.1, 0.04), overalls, 0, 1.24, 0.61)
    // side fins
    addMesh(rig, new THREE.ConeGeometry(0.26, 0.5, 4), fin, -0.72, 1.3, -0.05, { rz: 1.1 })
    addMesh(rig, new THREE.ConeGeometry(0.26, 0.5, 4), fin, 0.72, 1.3, -0.05, { rz: -1.1 })
    // head: huge mouth
    const head = group(rig, 0, 1.9, 0.05)
    addMesh(head, new THREE.SphereGeometry(0.46, 12, 9), fish, 0, 0.02, 0, { scale: [1.08, 0.9, 1.0] })
    // gaping mouth
    addMesh(head, new THREE.SphereGeometry(0.33, 11, 8), mouthM, 0, -0.08, 0.34, { scale: [1.2, 0.68, 0.5] })
    addMesh(head, new THREE.SphereGeometry(0.26, 9, 7), mat(0x7a334a, { roughness: 0.7 }), 0, -0.16, 0.42, { scale: [1.15, 0.38, 0.5] })
    // lips
    addMesh(head, new THREE.TorusGeometry(0.34, 0.065, 7, 16), mat(0x2c5263, { roughness: 0.7 }), 0, -0.07, 0.4, { scale: [1.22, 0.72, 0.8] })
    // teeth top and bottom
    for (let i = -3; i <= 3; i++) {
      addMesh(head, new THREE.ConeGeometry(0.045, 0.13, 5), tooth, i * 0.085, 0.065, 0.49 - Math.abs(i) * 0.02, { rx: 0.25 + Math.abs(i) * 0.05 })
      addMesh(head, new THREE.ConeGeometry(0.04, 0.11, 5), tooth, i * 0.08 + 0.02, -0.205, 0.49 - Math.abs(i) * 0.02, { rx: Math.PI - 0.2 })
    }
    // droopy eyes on stalks
    for (const sx of [-1, 1]) {
      addMesh(head, new THREE.CylinderGeometry(0.045, 0.06, 0.24, 7), fish, sx * 0.25, 0.33, 0.1, { rz: sx * -0.55 })
      addMesh(head, new THREE.SphereGeometry(0.12, 10, 8), mat(0xefe9d6, { roughness: 0.35 }), sx * 0.33, 0.44, 0.13)
      addMesh(head, new THREE.SphereGeometry(0.052, 8, 6), black, sx * 0.34, 0.43, 0.225, { scale: [1, 1, 0.6], cast: false })
      addMesh(head, new THREE.SphereGeometry(0.018, 6, 5), basic(0xffffff), sx * 0.355, 0.46, 0.26, { scale: [1, 1, 0.4], cast: false })
    }
    // angler lure
    addMesh(head, new THREE.CylinderGeometry(0.02, 0.03, 0.5, 6), fish, 0, 0.46, -0.08, { rx: -0.2 })
    addMesh(head, new THREE.TorusGeometry(0.24, 0.022, 6, 12, Math.PI * 0.9), fish, 0, 0.64, 0.06, { rz: 0.1, rx: 0.2 })
    const lure = addMesh(head, new THREE.SphereGeometry(0.085, 10, 8), mat(0xffe07a, { roughness: 0.3, emissive: 0xffc94d, emissiveIntensity: 2.2 }), 0.24, 0.62, 0.1, { cast: false })
    const lg = glowSprite('#ffdf7a', 1.0, 0.7)
    lg.position.set(0.24, 0.62, 0.12)
    head.add(lg)
    info.lure = { bulb: lure, glow: lg }
    info.head = head
    // thick arms
    for (const sx of [-1, 1]) {
      const arm = group(rig, sx * 0.68, 1.52, 0)
      addMesh(arm, new THREE.CapsuleGeometry(0.15, 0.36, 4, 8), fish, 0, -0.26, 0)
      const fore = group(arm, 0, -0.5, 0)
      addMesh(fore, new THREE.CapsuleGeometry(0.14, 0.34, 4, 8), fish, 0, -0.23, 0)
      addMesh(fore, new THREE.SphereGeometry(0.17, 9, 7), fish, 0, -0.48, 0.02, { scale: [1, 0.8, 1.05] })
      arm.rotation.set(-0.62, 0, sx * 0.3)
      fore.rotation.x = -0.68
      info.arms.push({ shoulder: arm, elbow: fore, side: sx })
    }
  }

  if (!info.head) info.head = group(rig, 0, 2, 0)
  root.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return info
}

// ===========================================================================
// SECURITY GUARD & POLICE
// ===========================================================================
export function createLawman(kind = 'guard', variant = 0) {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)
  const guard = kind === 'guard'
  const navy = mat(guard ? 0x24324c : 0x18243d, { roughness: 0.88 })
  const navyLight = mat(guard ? 0x334667 : 0x263659, { roughness: 0.88 })
  const skinTone = guard ? 0xc58f6a : [0x9a6b4f, 0xd0a583, 0x6f4a36][variant % 3]
  const skin = mat(skinTone, { roughness: 0.9 })
  const black = mat(0x0c0d11, { roughness: 0.65 })
  const gold = mat(0xd9ae4a, { metalness: 0.8, roughness: 0.35 })
  const white = mat(0xe7e0d2, { roughness: 0.8 })

  // legs
  const legL = group(rig, -0.17, 0.88, 0)
  const legR = group(rig, 0.17, 0.88, 0)
  for (const leg of [legL, legR]) {
    addMesh(leg, new THREE.CapsuleGeometry(0.135, 0.5, 4, 9), navy, 0, -0.34, 0)
    addMesh(leg, roundBox(0.24, 0.17, 0.38, 0.06), black, 0, -0.76, 0.07)
  }
  // torso (guard is stockier)
  const torso = group(rig, 0, 1.26, 0)
  const tw = guard ? 0.86 : 0.74
  addMesh(torso, roundBox(tw, 0.78, 0.46 + (guard ? 0.06 : 0), 0.18, 4), navy, 0, 0, 0)
  // shirt/zip front
  addMesh(torso, roundBox(0.09, 0.68, 0.04, 0.02), navyLight, 0, 0.02, 0.245)
  // duty belt
  addMesh(torso, roundBox(tw + 0.04, 0.1, 0.5, 0.035), black, 0, -0.28, 0)
  addMesh(torso, roundBox(0.12, 0.12, 0.05, 0.02), gold, 0, -0.28, 0.26)
  // radio + torch pouch
  addMesh(torso, roundBox(0.11, 0.16, 0.08, 0.02), black, -0.28, -0.22, 0.26)
  addMesh(torso, new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6), black, -0.26, -0.06, 0.25)
  // badge
  addMesh(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.025, 7), gold, guard ? 0.24 : -0.22, 0.2, 0.255, { rx: Math.PI / 2 })
  // shoulder patches
  addMesh(torso, new THREE.BoxGeometry(0.04, 0.13, 0.13), gold, guard ? tw / 2 + 0.02 : -tw / 2 - 0.02, 0.2, 0)
  // name tag
  addMesh(torso, roundBox(0.16, 0.055, 0.025, 0.01), white, guard ? -0.2 : 0.22, 0.12, 0.25)
  // neck + head
  addMesh(torso, new THREE.CylinderGeometry(0.105, 0.14, 0.15, 8), skin, 0, 0.44, 0)
  const head = group(torso, 0, 0.67, 0)
  addMesh(head, new THREE.SphereGeometry(0.245, 14, 10), skin, 0, 0.03, 0, { scale: guard ? [1.02, 1.0, 1.0] : [0.92, 1.06, 0.96] })
  // ears
  addMesh(head, new THREE.SphereGeometry(0.055, 7, 6), skin, -0.235, 0.02, 0)
  addMesh(head, new THREE.SphereGeometry(0.055, 7, 6), skin, 0.235, 0.02, 0)
  // eyes
  for (const sx of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.035, 8, 6), black, sx * 0.085, 0.045, 0.22, { scale: [1, 0.8, 0.5], cast: false })
    addMesh(head, new THREE.BoxGeometry(0.1, 0.025, 0.04), mat(0x3a2a20, { roughness: 0.9 }), sx * 0.085, 0.125, 0.21, { rz: sx * (guard ? -0.28 : -0.1) })
  }
  // nose
  addMesh(head, new THREE.SphereGeometry(0.048, 8, 6), skin, 0, -0.01, 0.25, { scale: [0.9, 1.1, 1.0] })
  if (guard) {
    // magnificent mustache
    addMesh(head, new THREE.CapsuleGeometry(0.045, 0.15, 4, 7), mat(0x3a2a20, { roughness: 0.95 }), -0.09, -0.085, 0.235, { rz: 1.25 })
    addMesh(head, new THREE.CapsuleGeometry(0.045, 0.15, 4, 7), mat(0x3a2a20, { roughness: 0.95 }), 0.09, -0.085, 0.235, { rz: -1.25 })
  } else {
    addMesh(head, new THREE.BoxGeometry(0.11, 0.022, 0.03), mat(0x4a2f25), 0, -0.085, 0.225)
    // cap hair
    addMesh(head, new THREE.SphereGeometry(0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(guard ? 0x4a3628 : [0x2a1e18, 0x6b4a28, 0x141212][variant % 3], { roughness: 0.95 }), 0, 0.06, -0.02)
  }
  // hat
  const capColor = navy
  addMesh(head, new THREE.CylinderGeometry(0.27, 0.23, 0.16, 14), capColor, 0, 0.29, 0.0, { rx: -0.04 })
  addMesh(head, new THREE.SphereGeometry(0.3, 14, 7), mat(navyLight, { roughness: 0.85 }), 0, 0.35, -0.01, { scale: [1, 0.42, 1.04] })
  addMesh(head, roundBox(guard ? 0.3 : 0.34, 0.035, 0.22, 0.025), black, 0, 0.215, 0.255, { rx: 0.12 })
  addMesh(head, new THREE.CylinderGeometry(0.05, 0.05, 0.028, 8), gold, 0, 0.27, 0.225, { rx: Math.PI / 2 })
  // arms
  const armL = group(torso, -tw / 2 - 0.04, 0.27, 0)
  const armR = group(torso, tw / 2 + 0.04, 0.27, 0)
  for (const [arm, sx] of [[armL, -1], [armR, 1]]) {
    addMesh(arm, new THREE.CapsuleGeometry(guard ? 0.135 : 0.115, 0.42, 4, 8), navy, 0, -0.3, 0)
    addMesh(arm, new THREE.SphereGeometry(0.11, 9, 7), skin, 0, -0.62, 0)
    addMesh(arm, new THREE.CapsuleGeometry(0.09, 0.14, 3, 7), navyLight, 0, -0.47, 0)
  }
  armL.rotation.set(-0.15, 0, 0.14)
  armR.rotation.set(-0.2, 0, -0.14)
  // flashlight in right hand pointing forward
  const torch = group(armR, 0, -0.66, 0.04)
  addMesh(torch, new THREE.CylinderGeometry(0.055, 0.042, 0.32, 10), mat(0x22262c, { metalness: 0.6, roughness: 0.45 }), 0, 0, 0.12, { rx: Math.PI / 2 })
  addMesh(torch, new THREE.CylinderGeometry(0.07, 0.055, 0.1, 10), mat(0x2d3239, { metalness: 0.6, roughness: 0.4 }), 0, 0, 0.3, { rx: Math.PI / 2 })
  const lens = addMesh(torch, new THREE.CircleGeometry(0.06, 12), basic(0xfff3c4, { toneMapped: false }), 0, 0, 0.353, { cast: false })
  const beam = new THREE.SpotLight(0xffe6ae, 22, 12, 0.42, 0.55, 1.6)
  beam.position.set(0, 0, 0.36)
  beam.target.position.set(0, -0.25, 4.5)
  torch.add(beam)
  torch.add(beam.target)
  info_beacon(torch)
  // handcuffs on belt
  addMesh(torso, new THREE.TorusGeometry(0.045, 0.014, 6, 10), mat(0xa9adb3, { metalness: 0.8, roughness: 0.4 }), 0.28, -0.28, 0.26)

  root.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return { root, rig, torso, head, legL, legR, armL, armR, torch, kind }
}

function info_beacon(torch) {
  const gl = glowSprite('#ffe6ae', 0.7, 0.55)
  gl.position.set(0, 0, 0.38)
  torch.add(gl)
}

// ===========================================================================
// POLICE CRUISER
// ===========================================================================
export function createPoliceCar() {
  const g = new THREE.Group()
  const bodyM = mat(0x141b2b, { metalness: 0.35, roughness: 0.38 })
  const dark = mat(0x080a10, { metalness: 0.4, roughness: 0.5 })
  const glass = mat(0x0c1a2e, { metalness: 0.6, roughness: 0.12, transparent: true, opacity: 0.92 })
  const white = mat(0xd7d9dc, { roughness: 0.45, metalness: 0.2 })
  // main body
  addMesh(g, roundBox(1.9, 0.55, 4.1, 0.2, 4), bodyM, 0, 0.62, 0)
  addMesh(g, roundBox(1.94, 0.2, 2.4, 0.08), white, 0, 0.62, 0.0)
  // hood/trunk
  addMesh(g, roundBox(1.8, 0.2, 1.1, 0.12), bodyM, 0, 0.86, 1.45)
  addMesh(g, roundBox(1.8, 0.18, 0.9, 0.12), bodyM, 0, 0.87, -1.5)
  // cabin
  addMesh(g, roundBox(1.62, 0.62, 2.15, 0.25, 4), bodyM, 0, 1.27, -0.15)
  addMesh(g, roundBox(1.68, 0.38, 1.8, 0.2, 4), glass, 0, 1.33, -0.12)
  // pillars
  for (const sx of [-1, 1]) for (const z of [0.55, -0.2, -0.9]) addMesh(g, new THREE.BoxGeometry(0.06, 0.52, 0.1), bodyM, sx * 0.843, 1.31, z)
  // bumpers + grille
  addMesh(g, roundBox(1.95, 0.2, 0.25, 0.08), dark, 0, 0.5, 2.1)
  addMesh(g, roundBox(1.95, 0.2, 0.25, 0.08), dark, 0, 0.5, -2.1)
  addMesh(g, roundBox(1.0, 0.24, 0.08, 0.03), dark, 0, 0.7, 2.06)
  for (let i = -2; i <= 2; i++) addMesh(g, new THREE.BoxGeometry(0.04, 0.2, 0.04), mat(0x8b939c, { metalness: 0.7, roughness: 0.3 }), i * 0.16, 0.7, 2.11)
  // headlights
  for (const sx of [-1, 1]) {
    addMesh(g, roundBox(0.36, 0.16, 0.08, 0.04), basic(0xfff1c9, { toneMapped: false }), sx * 0.66, 0.72, 2.045, { cast: false })
    addMesh(g, roundBox(0.36, 0.14, 0.07, 0.04), basic(0xb5202a, { toneMapped: false }), sx * 0.66, 0.74, -2.045, { cast: false })
    const hg = glowSprite('#ffefc4', 1.6, 0.65)
    hg.position.set(sx * 0.66, 0.72, 2.15)
    g.add(hg)
  }
  // wheels
  for (const sx of [-1, 1]) for (const z of [1.28, -1.3]) {
    addMesh(g, new THREE.CylinderGeometry(0.37, 0.37, 0.26, 14), dark, sx * 0.93, 0.4, z, { rz: Math.PI / 2 })
    addMesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10), mat(0x5e6670, { metalness: 0.6, roughness: 0.4 }), sx * 0.95, 0.4, z, { rz: Math.PI / 2 })
  }
  // light bar
  const redMat = basic(0x3a0508, { toneMapped: false })
  const blueMat = basic(0x050a3a, { toneMapped: false })
  addMesh(g, roundBox(1.25, 0.08, 0.28, 0.03), dark, 0, 1.61, -0.15)
  addMesh(g, roundBox(0.52, 0.15, 0.24, 0.05), redMat, -0.32, 1.72, -0.15, { cast: false })
  addMesh(g, roundBox(0.52, 0.15, 0.24, 0.05), blueMat, 0.32, 1.72, -0.15, { cast: false })
  const redGlow = glowSprite('#ff2b3d', 2.6, 0.0)
  redGlow.position.set(-0.5, 1.9, -0.15)
  const blueGlow = glowSprite('#3f6bff', 2.6, 0.0)
  blueGlow.position.set(0.5, 1.9, -0.15)
  g.add(redGlow, blueGlow)
  // "POLICE" text decal texture on sides
  const c = document.createElement('canvas')
  c.width = 256; c.height = 64
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 256, 64)
  ctx.fillStyle = '#e8e9ec'
  ctx.font = '800 52px "Barlow Condensed", sans-serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('POLICE', 128, 34)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  for (const sx of [-1, 1]) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.29), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    plane.position.set(sx * 0.976, 0.68, -0.2)
    plane.rotation.y = sx * Math.PI / 2
    g.add(plane)
  }
  g.userData = { redMat, blueMat, redGlow, blueGlow }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return g
}

export function setSirenLights(car, phase, active = true) {
  const { redMat, blueMat, redGlow, blueGlow } = car.userData
  const p = (phase * 2.4) % 1
  const redOn = active && p < 0.5
  const blueOn = active && p >= 0.5
  redMat.color.setHex(redOn ? 0xff3048 : 0x3a0508)
  blueMat.color.setHex(blueOn ? 0x4674ff : 0x050a3a)
  redGlow.material.opacity = redOn ? 0.8 : 0.0
  blueGlow.material.opacity = blueOn ? 0.8 : 0.0
}
