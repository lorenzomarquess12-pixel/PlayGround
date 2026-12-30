import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { STATIONS, SEASONINGS, COOK_BY_ID } from './data.js'
import { worldLabelTexture } from './textures.js'
import { mat, basic, glowSprite } from './models.js'

function roundBox(w, h, d, r = 0.06, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))
}

function makeLabel(title, sub, accent) {
  const tex = worldLabelTexture({ title, sub, accent })
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })
  const s = new THREE.Sprite(m)
  s.scale.set(4.3, 1.344, 1)
  s.renderOrder = 8
  return s
}

function makeInteractRing(color, radius = 1.0) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), m)
  ring.rotation.x = -Math.PI / 2
  ring.scale.setScalar(radius)
  ring.renderOrder = 6
  return ring
}

export function registerStation(kit, id, ring, label) {
  const def = STATIONS[id]
  ring.position.set(def.ix, kit.world.surfaceY(def.ix, def.iz) + 0.035, def.iz)
  kit.scene.add(ring)
  label.position.set(def.x + (label.userData.xOff || 0), label.userData.y || 4.1, def.z + (label.userData.zOff || 0))
  kit.scene.add(label)
  kit.world.stations[id] = { ...def, ring, label, ringTarget: 0, baseY: label.position.y, phase: Math.random() * 6 }
  return kit.world.stations[id]
}

function makeLedgerScreenTexture() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 176
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#04130f'; ctx.fillRect(0, 0, 256, 176)
  const g = ctx.createLinearGradient(0, 0, 0, 176)
  g.addColorStop(0, 'rgba(80,255,210,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.2)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 176)
  ctx.fillStyle = '#8ff7df'
  ctx.font = '700 22px "Barlow Condensed", sans-serif'
  ctx.fillText('GRIM LEDGER v1.692', 14, 28)
  ctx.font = '500 15px "Special Elite", monospace'
  ctx.fillStyle = 'rgba(143,247,223,0.75)'
  const lines = ['CASH ......... OPEN', 'RAGDOLLS ..... TASTY', 'POLICE ....... 0 CALLS', 'HEALTH ....... F', 'STATUS ... PROFIT?']
  lines.forEach((l, i) => ctx.fillText(l, 14, 54 + i * 21))
  ctx.fillStyle = '#ffcf6b'
  ctx.fillRect(14, 152, 70, 5)
  ctx.font = '600 13px "Barlow Condensed", sans-serif'
  ctx.fillText('PRESS B TO OPEN', 142, 160)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildStations(kit) {
  const { world, M, mesh, box, addBoxCollider, glowSprite, scene } = kit
  const floor = 0.09

  // =========================================================================
  // PREP BLOCK
  // =========================================================================
  {
    const def = STATIONS.prep
    const g = new THREE.Group()
    g.position.set(def.x, floor, def.z)
    scene.add(g)
    for (const lx of [-1.45, 1.45]) for (const lz of [-0.72, 0.72]) box(g, 0.17, 0.9, 0.17, M.woodDark, lx, 0.45, lz)
    box(g, 2.95, 0.09, 1.56, M.woodMid, 0, 0.26, 0)
    // little crate of scraps on the shelf
    mesh(g, roundBox(0.62, 0.34, 0.46, 0.04), M.woodLight, 0.85, 0.47, 0.1)
    for (const [x, z, c] of [[-0.08, 0.02, 0x9e4047], [0.12, 0.08, 0xb6585a], [0.02, -0.1, 0x8b3038]]) {
      mesh(g, new THREE.SphereGeometry(0.13, 8, 6), mat(c, { roughness: 0.5 }), 0.85 + x, 0.69, 0.1 + z, { scale: [1.2, 0.75, 1] })
    }
    mesh(g, roundBox(3.46, 0.3, 2.04, 0.08, 4), M.woodRed, 0, 1.0, 0)
    // steel edge trims
    for (const sx of [-1.68, 1.68]) box(g, 0.07, 0.33, 2.06, M.iron, sx, 1.0, 0)
    // chopping board with blood
    mesh(g, roundBox(1.4, 0.09, 0.92, 0.04), M.woodLight, 0.12, 1.195, 0.12)
    mesh(g, new THREE.CircleGeometry(0.36, 22), mat(0x4d0d13, { roughness: 0.55 }), -0.08, 1.246, 0.1, { rx: -Math.PI / 2, cast: false })
    mesh(g, new THREE.CircleGeometry(0.17, 16), mat(0x65121a, { roughness: 0.5 }), 0.3, 1.247, 0.26, { rx: -Math.PI / 2, cast: false })
    // cleaver stuck in the board
    const cleaver = new THREE.Group()
    cleaver.position.set(0.46, 1.66, 0.05)
    cleaver.rotation.set(0.18, 0.12, 0.36)
    g.add(cleaver)
    mesh(cleaver, new THREE.BoxGeometry(0.05, 0.58, 0.46), M.steel, 0, 0.05, 0.1)
    mesh(cleaver, new THREE.BoxGeometry(0.054, 0.07, 0.46), mat(0xdfe6eb, { metalness: 0.9, roughness: 0.18 }), 0, -0.25, 0.1)
    mesh(cleaver, new THREE.CylinderGeometry(0.052, 0.052, 0.4, 8), M.woodDark, 0, 0.53, -0.06, { rx: 0.32 })
    // extra knives on the block
    for (const [x, z, rz] of [[-0.9, 0.3, 0.4], [-1.02, 0.05, -0.2]]) {
      const kg = new THREE.Group()
      kg.position.set(x, 1.42, z); kg.rotation.z = rz
      g.add(kg)
      mesh(kg, new THREE.BoxGeometry(0.04, 0.46, 0.16), M.steel, 0, 0.05, 0)
      mesh(kg, new THREE.CylinderGeometry(0.04, 0.045, 0.24, 7), M.woodDark, 0, 0.4, 0)
    }
    // hanging rack with hooks and a swaying apron / cut
    for (const sx of [-1.62, 1.62]) box(g, 0.1, 3.35, 0.1, M.iron, sx, 1.68, -0.92)
    box(g, 3.4, 0.1, 0.1, M.iron, 0, 3.35, -0.92)
    for (const hx of [-1.0, -0.35, 0.35, 1.0]) {
      mesh(g, new THREE.CylinderGeometry(0.022, 0.022, 0.55, 6), M.ironLight, hx, 3.06, -0.92)
      mesh(g, new THREE.TorusGeometry(0.09, 0.024, 6, 12, Math.PI * 1.35), M.ironLight, hx, 2.76, -0.92, { rz: 0.6 })
    }
    const swayA = new THREE.Group()
    swayA.position.set(-0.35, 2.76, -0.92)
    g.add(swayA)
    // hanging apron
    mesh(swayA, new THREE.CylinderGeometry(0.02, 0.02, 0.24, 6), M.iron, 0, -0.12, 0)
    mesh(swayA, roundBox(0.78, 1.12, 0.07, 0.05), mat(0x7d2028, { roughness: 0.95 }), 0, -0.8, 0)
    mesh(swayA, roundBox(0.4, 0.3, 0.04, 0.03), mat(0x5e151c, { roughness: 0.95 }), 0, -1.0, 0.05)
    box(g, 0.96, 0.06, 0.06, M.iron, 0, 3.04, -0.92)
    // labels + ring
    const label = makeLabel('PREP', 'Dress the catch', def.accent)
    label.userData.y = 4.25
    const ring = makeInteractRing(def.accent, 1.08)
    registerStation(kit, 'prep', ring, label)
    addBoxCollider(def.x - 1.75, def.x + 1.75, def.z - 1.05, def.z + 1.05)
    world.updaters.push((dt, t) => { swayA.rotation.z = Math.sin(t * 0.9) * 0.035 })
  }

  // =========================================================================
  // BRICK OVEN
  // =========================================================================
  {
    const def = STATIONS.oven
    const g = new THREE.Group()
    g.position.set(def.x, floor, def.z)
    scene.add(g)
    // body (front face local z ~ +0.8)
    mesh(g, roundBox(4.7, 3.15, 2.35, 0.26, 4), M.brick, 0, 1.58, -0.35)
    mesh(g, roundBox(4.95, 0.22, 2.55, 0.08), M.stone, 0, 3.2, -0.35)
    // hearth ledge
    mesh(g, roundBox(3.0, 0.24, 1.2, 0.08), M.stoneDark, 0, 0.52, 1.16)
    // mouth recess
    box(g, 2.02, 1.5, 0.12, M.black, 0, 1.5, 0.79)
    box(g, 2.3, 0.16, 0.2, M.iron, 0, 2.36, 0.82)
    box(g, 0.16, 1.9, 0.2, M.iron, -1.12, 1.47, 0.82)
    box(g, 0.16, 1.9, 0.2, M.iron, 1.12, 1.47, 0.82)
    // brick arch keystones
    for (const [x, y, rz] of [[-0.84, 2.56, -0.5], [-0.42, 2.68, -0.22], [0, 2.72, 0], [0.42, 2.68, 0.22], [0.84, 2.56, 0.5]]) {
      box(g, 0.36, 0.28, 0.24, M.woodRed, x, y, 0.8, { rz })
    }
    // iron grate bars
    for (const gx of [-0.45, 0.0, 0.45]) mesh(g, new THREE.CylinderGeometry(0.028, 0.028, 1.34, 6), M.iron, gx, 1.32, 0.9, {})
    // fire
    const fireGroup = new THREE.Group()
    fireGroup.position.set(0, 1.35, 0.83)
    g.add(fireGroup)
    const flameSprites = []
    for (const [x, y, z, col, size, op] of [[0, 0, 0, '#ff6b2a', 1.55, 0.8], [0.18, -0.04, 0.01, '#ffb23d', 0.95, 0.9], [-0.22, -0.08, 0.01, '#ff7b35', 0.8, 0.75], [0.05, -0.28, 0.03, '#ffe08a', 0.55, 0.85]]) {
      const sp = glowSprite(col, size, op)
      sp.position.set(x, y, z)
      fireGroup.add(sp)
      flameSprites.push({ sp, baseX: x, baseY: y, baseSize: size, baseOp: op })
    }
    const fireLight = new THREE.PointLight(0xff7a2f, 26, 11, 2)
    fireLight.position.set(0, 1.45, 1.55)
    g.add(fireLight)
    world.lights.oven = fireLight
    // chimney
    box(g, 1.1, 2.4, 1.1, M.wallNorth, 1.55, 4.0, -0.65)
    mesh(g, roundBox(1.3, 0.18, 1.3, 0.05), M.stone, 1.55, 5.28, -0.65)
    // chimney soot band
    box(g, 1.16, 0.2, 1.16, M.charcoal, 1.55, 3.05, -0.65)
    // roast on the hearth
    const roast = new THREE.Group()
    roast.position.set(0, 0.66, 1.13)
    g.add(roast)
    mesh(roast, roundBox(1.0, 0.055, 0.7, 0.04), M.woodDark, 0, 0, 0)
    mesh(roast, roundBox(1.04, 0.03, 0.74, 0.03), M.ironLight, 0, 0.028, 0)
    const roastMats = [mat(0xd08a86, { roughness: 0.55 }), mat(0xe2a29b, { roughness: 0.6 })]
    mesh(roast, new THREE.SphereGeometry(0.25, 12, 9), roastMats[0], -0.07, 0.19, 0, { scale: [1.32, 0.85, 0.95] })
    mesh(roast, new THREE.SphereGeometry(0.17, 10, 8), roastMats[1], 0.2, 0.15, 0.02, { scale: [1, 0.82, 1] })
    const boneM = mat(0xe9dfc8, { roughness: 0.7 })
    mesh(roast, new THREE.CylinderGeometry(0.032, 0.036, 0.38, 7), boneM, -0.05, 0.28, 0.02, { rz: 0.65 })
    mesh(roast, new THREE.SphereGeometry(0.06, 8, 6), boneM, 0.04, 0.39, 0.05)
    roast.visible = false
    addBoxCollider(1.15, 5.85, -18.0, -14.55)
    const label = makeLabel('OVEN', 'Chase the golden hour', def.accent)
    label.userData.y = 4.72
    label.userData.xOff = -0.35
    const ring = makeInteractRing(def.accent, 1.15)
    registerStation(kit, 'oven', ring, label)
    world.oven = {
      group: g, fireGroup, fireLight, flameSprites, roast, roastMats, state: null,
      fireBase: 26,
    }
    world.updaters.push((dt, t) => {
      for (const f of flameSprites) {
        const w = Math.sin(t * 9 + f.baseX * 9) * 0.12 + Math.sin(t * 15 + f.baseX * 4) * 0.06
        f.sp.scale.setScalar(f.baseSize * (1 + w))
        f.sp.position.x = f.baseX + Math.sin(t * 7 + f.baseX * 5) * 0.05
        f.sp.position.y = f.baseY + Math.cos(t * 8 + f.baseX * 3) * 0.05
        f.sp.material.opacity = f.baseOp * (0.82 + 0.18 * Math.sin(t * 12 + f.baseX * 7))
      }
      fireLight.intensity = 26 + Math.sin(t * 11) * 4 + Math.sin(t * 17.3) * 2
      world.oven.fireBase = fireLight.intensity
    })
  }

  // =========================================================================
  // SPICE BENCH
  // =========================================================================
  {
    const def = STATIONS.spice
    const g = new THREE.Group()
    g.position.set(def.x, floor, def.z)
    scene.add(g)
    for (const lx of [-1.22, 1.22]) for (const lz of [-0.52, 0.52]) box(g, 0.14, 0.84, 0.14, M.woodDark, lx, 0.42, lz)
    box(g, 2.6, 0.08, 1.1, M.woodMid, 0, 0.24, 0)
    mesh(g, roundBox(3.05, 0.16, 1.58, 0.06), M.woodMid, 0, 0.9, 0)
    box(g, 2.7, 0.3, 0.06, M.woodDark, 0, 0.71, 0.64)
    // rack at the back
    for (const sx of [-1.38, 1.38]) box(g, 0.09, 2.7, 0.09, M.woodDark, sx, 1.35, -0.6)
    for (const sy of [0.0, 1.76, 2.2, 2.68]) box(g, 2.84, 0.075, 0.3, M.woodMid, 0, sy, -0.59)
    // jars on the rack shelves
    const jarColors = [...SEASONINGS.map((s) => s.color), '#e0b46b', '#b88a5a']
    for (let s = 0; s < 2; s++) {
      const sy = s === 0 ? 1.8 : 2.24
      for (let j = 0; j < 8; j++) {
        const col = jarColors[(j + s * 3) % jarColors.length]
        mesh(g, new THREE.CylinderGeometry(0.085, 0.085, 0.23, 9), mat(new THREE.Color(col).multiplyScalar(0.82), { roughness: 0.35 }), -1.12 + j * 0.32, sy + 0.15, -0.56)
        mesh(g, new THREE.CylinderGeometry(0.068, 0.075, 0.05, 8), M.woodLight, -1.12 + j * 0.32, sy + 0.29, -0.56)
      }
    }
    // top shelf with baskets and dried herbs
    for (let j = 0; j < 3; j++) {
      mesh(g, roundBox(0.55, 0.28, 0.32, 0.06), M.woodLight, -0.85 + j * 0.85, 2.85, -0.56)
      for (let k = 0; k < 3; k++) {
        mesh(g, new THREE.SphereGeometry(0.12, 7, 6), mat([0x5e8a4a, 0x8a6a3a, 0x9b343a][(j + k) % 3], { roughness: 0.95 }), -0.97 + j * 0.85 + k * 0.12, 3.02, -0.53, { scale: [1, 0.8, 1] })
      }
    }
    // big jars on the table
    SEASONINGS.forEach((s, i) => {
      const jx = -0.25 + i * 0.3
      mesh(g, new THREE.CylinderGeometry(0.105, 0.11, 0.36, 11), mat(new THREE.Color(s.color).multiplyScalar(0.86), { roughness: 0.32 }), jx, 1.17, 0.23)
      mesh(g, new THREE.CylinderGeometry(0.116, 0.116, 0.045, 11), M.woodLight, jx, 1.37, 0.23)
      mesh(g, new THREE.CylinderGeometry(0.07, 0.07, 0.06, 9), M.cream, jx, 1.145, 0.23)
    })
    // mortar & pestle
    mesh(g, new THREE.CylinderGeometry(0.25, 0.19, 0.26, 14), mat(0x565b64, { roughness: 0.9 }), -0.92, 1.12, 0.12)
    mesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14), mat(0x3f7a3a, { roughness: 0.95 }), -0.92, 1.26, 0.12, { cast: false })
    mesh(g, new THREE.CapsuleGeometry(0.042, 0.38, 4, 7), mat(0x6c7179, { roughness: 0.8 }), -0.84, 1.42, 0.1, { rz: -0.55, rx: 0.2 })
    // bowls
    for (const [bx, col] of [[-0.38, 0xd9a13c], [0.06, 0xb84a37]]) {
      mesh(g, new THREE.CylinderGeometry(0.17, 0.1, 0.11, 12), mat(0x402a1e, { roughness: 0.7 }), bx, 1.04, 0.42)
      mesh(g, new THREE.SphereGeometry(0.14, 10, 7), mat(col, { roughness: 0.95 }), bx, 1.1, 0.42, { scale: [1, 0.35, 1], cast: false })
    }
    // hanging herb bundles from the rack
    for (const [hx, col] of [[-1.15, 0x5f8a4a], [1.1, 0x758a4a], [0.62, 0x9a5a3c]]) {
      mesh(g, new THREE.ConeGeometry(0.12, 0.46, 6), mat(col, { roughness: 0.96 }), hx, 2.38, -0.4, { rx: 0.15 })
    }
    const label = makeLabel('SPICE', 'A pinch of something', def.accent)
    label.userData.y = 3.95
    const ring = makeInteractRing(def.accent, 1.06)
    registerStation(kit, 'spice', ring, label)
    addBoxCollider(def.x - 1.6, def.x + 1.6, def.z - 0.88, def.z + 0.88)
  }

  // =========================================================================
  // MANAGER'S DESK / LEDGER
  // =========================================================================
  {
    const def = STATIONS.ledger
    const g = new THREE.Group()
    g.position.set(def.x, floor, def.z)
    scene.add(g)
    mesh(g, roundBox(2.85, 0.14, 1.3, 0.05), M.woodDark, 0, 0.88, 0)
    for (const sx of [-1.32, 1.32]) box(g, 0.14, 0.82, 1.16, M.woodDark, sx, 0.43, 0)
    box(g, 2.6, 0.08, 1.12, M.woodDark, 0, 0.12, 0)
    // drawers facing the camera
    for (const dx of [-0.85, 0, 0.85]) {
      mesh(g, roundBox(0.74, 0.23, 0.06, 0.03), M.woodMid, dx, 0.68, 0.6)
      mesh(g, new THREE.SphereGeometry(0.045, 8, 6), M.brass, dx, 0.68, 0.65)
    }
    box(g, 2.5, 0.1, 0.08, M.woodMid, 0, 0.3, 0.5)
    // CRT terminal
    const crt = new THREE.Group()
    crt.position.set(-0.55, 1.27, -0.16)
    crt.rotation.y = 0.16
    g.add(crt)
    mesh(crt, roundBox(0.64, 0.08, 0.5, 0.03), mat(0x2a2c30, { roughness: 0.7 }), 0, -0.18, 0)
    mesh(crt, roundBox(0.84, 0.62, 0.54, 0.07, 4), mat(0xa9a08a, { roughness: 0.8 }), 0, 0.14, 0)
    mesh(crt, roundBox(0.68, 0.46, 0.04, 0.03), mat(0x555042, { roughness: 0.7 }), 0, 0.16, 0.265)
    mesh(crt, new THREE.PlaneGeometry(0.62, 0.42), basic(0xffffff, { map: makeLedgerScreenTexture(), toneMapped: false }), 0, 0.16, 0.289, { cast: false })
    const crtGlow = glowSprite('#68f0d2', 1.1, 0.26)
    crtGlow.position.set(0, 0.16, 0.42)
    crt.add(crtGlow)
    // keyboard
    mesh(g, roundBox(0.7, 0.06, 0.26, 0.025), mat(0x9e9581, { roughness: 0.8 }), -0.45, 1.0, 0.35, { ry: 0.08 })
    for (let r = 0; r < 2; r++) for (let cIdx = 0; cIdx < 6; cIdx++) {
      box(g, 0.075, 0.02, 0.065, mat(0x3a3a3c, { roughness: 0.7 }), -0.71 + cIdx * 0.105, 1.036, 0.29 + r * 0.085, { ry: 0.08 })
    }
    // cash register
    const reg = new THREE.Group()
    reg.position.set(0.65, 1.02, -0.02)
    g.add(reg)
    mesh(reg, roundBox(0.76, 0.44, 0.54, 0.06), M.iron, 0, 0.02, 0)
    mesh(reg, roundBox(0.82, 0.08, 0.6, 0.04), M.brass, 0, 0.27, 0)
    mesh(reg, roundBox(0.7, 0.18, 0.46, 0.05), mat(0x232a28, { roughness: 0.55 }), 0, 0.4, -0.02, { rx: -0.35 })
    for (let r = 0; r < 3; r++) for (let cIdx = 0; cIdx < 5; cIdx++) {
      mesh(reg, roundBox(0.085, 0.045, 0.07, 0.018), mat([0xd9d1bd, 0xb63a3a, 0xd9b04a][(r + cIdx) % 3], { roughness: 0.5 }), -0.26 + cIdx * 0.13, 0.33 - r * 0.015, 0.27 - r * 0.075, { rx: -0.38 })
    }
    box(reg, 0.56, 0.32, 0.06, M.brass, 0, -0.06, 0.285)
    // rotary phone
    const ph = new THREE.Group()
    ph.position.set(-1.02, 0.95, 0.34)
    g.add(ph)
    mesh(ph, roundBox(0.34, 0.11, 0.27, 0.04), mat(0x9c1f2b, { roughness: 0.4, metalness: 0.15 }), 0, 0.07, 0)
    mesh(ph, new THREE.CylinderGeometry(0.095, 0.095, 0.03, 14), M.cream, 0.02, 0.135, 0.03)
    mesh(ph, new THREE.CylinderGeometry(0.065, 0.065, 0.032, 12), mat(0x2b2622, { roughness: 0.5 }), 0.02, 0.14, 0.03)
    mesh(ph, new THREE.CapsuleGeometry(0.05, 0.34, 4, 8), mat(0x7e1621, { roughness: 0.4 }), 0, 0.17, -0.1, { rz: Math.PI / 2 })
    mesh(ph, new THREE.SphereGeometry(0.075, 8, 6), mat(0x7e1621, { roughness: 0.4 }), -0.2, 0.17, -0.1, { scale: [1, 0.9, 1.2] })
    mesh(ph, new THREE.SphereGeometry(0.075, 8, 6), mat(0x7e1621, { roughness: 0.4 }), 0.2, 0.17, -0.1, { scale: [1, 0.9, 1.2] })
    // banker's lamp
    const lampG = new THREE.Group()
    lampG.position.set(-1.15, 0.95, -0.36)
    g.add(lampG)
    mesh(lampG, new THREE.CylinderGeometry(0.12, 0.15, 0.05, 12), M.brass, 0, 0.025, 0)
    mesh(lampG, new THREE.CylinderGeometry(0.022, 0.022, 0.42, 7), M.brass, 0, 0.25, 0)
    mesh(lampG, new THREE.CylinderGeometry(0.18, 0.18, 0.42, 12, 1, false, 0, Math.PI), mat(0x1f6b4b, { roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide }), 0, 0.54, 0.17, { rx: Math.PI / 2, rz: Math.PI / 2 })
    const bankGlow = glowSprite('#9dffb2', 1.0, 0.45)
    bankGlow.position.set(0, 0.46, 0.1)
    lampG.add(bankGlow)
    // papers + quill
    mesh(g, roundBox(0.42, 0.035, 0.3, 0.015), mat(0xd7ccb3, { roughness: 0.95 }), 0.12, 0.97, 0.35, { ry: -0.25 })
    mesh(g, roundBox(0.4, 0.035, 0.28, 0.015), mat(0xc8bca4, { roughness: 0.95 }), 0.18, 1.0, 0.32, { ry: 0.12 })
    mesh(g, new THREE.ConeGeometry(0.035, 0.36, 5), mat(0xd9cfb8, { roughness: 0.8 }), 0.34, 1.2, 0.28, { rz: -0.5, rx: 0.2 })
    mesh(g, new THREE.CylinderGeometry(0.06, 0.075, 0.12, 9), mat(0x191b20, { roughness: 0.4 }), 0.17, 1.06, 0.08)
    const label = makeLabel('LEDGER', 'Upgrades & arsenal', def.accent)
    label.userData.y = 3.0
    const ring = makeInteractRing(def.accent, 1.06)
    registerStation(kit, 'ledger', ring, label)
    addBoxCollider(def.x - 1.52, def.x + 1.52, def.z - 0.75, def.z + 0.75)
  }

  // =========================================================================
  // Kitchen counter along the north wall + fridge
  // =========================================================================
  {
    const cg = new THREE.Group()
    cg.position.set(11.55, floor, -17.3)
    scene.add(cg)
    mesh(cg, roundBox(7.55, 0.9, 1.08, 0.06), M.woodDark, 0, 0.5, -0.05)
    for (const dx of [-2.5, -1.25, 0, 1.25, 2.5]) {
      mesh(cg, roundBox(1.15, 0.68, 0.05, 0.03), mat(0x3d4350, { roughness: 0.85 }), dx, 0.5, 0.5)
      mesh(cg, new THREE.SphereGeometry(0.035, 7, 6), M.brass, dx + 0.38, 0.55, 0.54)
    }
    box(cg, 7.7, 0.1, 1.14, M.steel, 0, 1.0, -0.02)
    // sink
    mesh(cg, roundBox(1.7, 0.07, 0.72, 0.04), mat(0x161b22, { metalness: 0.8, roughness: 0.3 }), -1.2, 1.055, -0.02)
    mesh(cg, new THREE.CylinderGeometry(0.05, 0.06, 0.5, 9), M.steelDark, -1.2, 1.32, -0.4)
    box(cg, 0.1, 0.1, 0.6, M.steelDark, -1.2, 1.56, -0.18)
    mesh(cg, new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), M.steelDark, -1.2, 1.46, 0.1)
    // stock pot
    mesh(cg, new THREE.CylinderGeometry(0.34, 0.32, 0.52, 16), mat(0x2d343c, { metalness: 0.7, roughness: 0.35 }), 0.9, 1.31, 0.02)
    mesh(cg, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16), M.steelDark, 0.9, 1.59, 0.02)
    mesh(cg, new THREE.SphereGeometry(0.07, 8, 6), M.brass, 0.9, 1.66, 0.02)
    for (const sx of [-0.36, 0.36]) mesh(cg, new THREE.TorusGeometry(0.08, 0.022, 6, 10, Math.PI), M.steelDark, 0.9 + sx, 1.45, 0.02, { rz: sx > 0 ? -Math.PI / 2 : Math.PI / 2 })
    // plates stack
    for (let i = 0; i < 6; i++) mesh(cg, new THREE.CylinderGeometry(0.25, 0.23, 0.035, 18), mat(0xd8d3c5, { roughness: 0.35 }), 2.55, 1.09 + i * 0.04, 0.0)
    // cutting board + knives
    mesh(cg, roundBox(1.2, 0.06, 0.7, 0.03), M.woodLight, -2.6, 1.08, 0.03)
    const kb = mesh(cg, roundBox(0.28, 0.3, 0.22, 0.04), M.woodMid, 2.0, 1.2, -0.25)
    kb.rotation.z = -0.25
    for (let i = 0; i < 3; i++) mesh(cg, new THREE.CylinderGeometry(0.028, 0.032, 0.32, 6), M.black, 1.92 + i * 0.085, 1.44 + i * 0.02, -0.25, { rz: -0.25 })
    // spice tins on a tiny wall shelf
    box(cg, 2.6, 0.07, 0.28, M.woodMid, -1.6, 2.1, -0.52)
    for (let i = 0; i < 7; i++) mesh(cg, new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), mat([0x7a2e24, 0xc19b4c, 0x4b6b3e, 0x6b4f8f, 0x9a5035][i % 5], { metalness: 0.3, roughness: 0.5 }), -2.65 + i * 0.36, 2.27, -0.52)
    addBoxCollider(7.75, 15.45, -18.0, -16.55)

    // tall cold storage locker
    const fg = new THREE.Group()
    fg.position.set(15.02, floor, -12.8)
    scene.add(fg)
    mesh(fg, roundBox(1.84, 3.3, 2.5, 0.1, 4), mat(0x465865, { metalness: 0.55, roughness: 0.45 }), 0, 1.65, 0)
    // double doors facing west (toward kitchen)
    for (const dz of [-0.61, 0.61]) {
      mesh(fg, roundBox(0.08, 2.9, 1.12, 0.03), mat(0x566b7a, { metalness: 0.55, roughness: 0.4 }), -0.93, 1.65, dz)
      mesh(fg, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), M.steel, -0.99, 1.62, dz + (dz < 0 ? 0.4 : -0.4))
    }
    box(fg, 0.06, 2.7, 0.06, mat(0x1f2a32, { roughness: 0.7 }), -0.94, 1.65, 0)
    for (let i = 0; i < 5; i++) box(fg, 0.03, 0.05, 0.9, mat(0x1d262d), -0.985, 2.92 - i * 0.1, 0)
    // boxes on top
    mesh(fg, roundBox(0.8, 0.55, 0.7, 0.04), M.paper, -0.1, 3.6, -0.5)
    mesh(fg, roundBox(0.6, 0.42, 0.6, 0.04), mat(0x9b7b58, { roughness: 0.9 }), 0.05, 3.54, 0.35)
    addBoxCollider(14.0, 16.0, -14.15, -11.45)
  }

  // -------------------------------------------------------------------------
  // station highlights + label bob
  // -------------------------------------------------------------------------
  world.setStationHighlight = (id, on) => {
    for (const key of Object.keys(world.stations)) {
      if (key === id) world.stations[key].ringTarget = on ? 1 : 0
    }
  }
  world.updateStations = (dt, time) => {
    for (const key of Object.keys(world.stations)) {
      const s = world.stations[key]
      const pulse = 0.65 + 0.35 * Math.sin(time * 5 + s.phase)
      s.ring.material.opacity += ((s.ringTarget ? 0.85 * pulse + 0.12 : 0.09 + 0.05 * Math.sin(time * 2 + s.phase)) - s.ring.material.opacity) * Math.min(1, dt * 8)
      s.ring.rotation.z += dt * (0.4 + s.ringTarget * 0.8)
      s.label.position.y = s.baseY + Math.sin(time * 1.6 + s.phase) * 0.06
    }
  }
}
