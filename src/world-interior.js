import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TABLES, INTERIOR } from './data.js'
import {
  checkerTexture, neonSignTexture, chalkboardTexture, certificateTexture, posterTexture, roundRect,
} from './textures.js'
import { mat, basic, glowSprite } from './models.js'
import { cloneMap, surfaceYAt } from './worldkit.js'

function roundBox(w, h, d, r = 0.06, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))
}

function makeReservedTexture() {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 160
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 512, 160)
  roundRect(ctx, 8, 8, 496, 144, 18)
  ctx.fillStyle = 'rgba(9,12,20,0.92)'; ctx.fill()
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,179,92,0.7)'; ctx.stroke()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#e8dcc6'
  ctx.font = '68px "Rye", Georgia, serif'
  ctx.fillText('RESERVED', 256, 70)
  ctx.font = '600 27px "Barlow Condensed", sans-serif'
  ctx.fillStyle = '#ffb35c'
  ctx.fillText('UPGRADE THE DINING ROOM', 256, 122)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildInterior(kit) {
  const { world, M, mesh, box, addBoxCollider, addCircleCollider, glowSprite, scene } = kit
  const g = new THREE.Group()
  g.name = 'interior'
  scene.add(g)

  // -------------------------------------------------------------------------
  // Floor
  // -------------------------------------------------------------------------
  const floorMat = mat(0xffffff, { map: checkerTexture(), roughness: 0.68, metalness: 0.08 })
  const floor = mesh(g, new THREE.PlaneGeometry(38.3, 26.3), floorMat, -3, INTERIOR.floorY, -4.97, { rx: -Math.PI / 2, cast: false, receive: true })
  floor.renderOrder = 0
  // dark foundation lip around the cutaway floor
  box(g, 38.9, 0.22, 0.35, M.stoneDark, -3, 0.02, 8.22)
  box(g, 0.3, 0.22, 26.3, M.stoneDark, -22.18, 0.02, -4.97)
  box(g, 0.3, 0.22, 26.3, M.stoneDark, 16.18, 0.02, -4.97)

  // Entry runner
  const rug = mesh(g, new THREE.PlaneGeometry(2.55, 7.0), mat(0x3a0f17, { roughness: 0.98 }), -1.5, 0.097, 3.9, { rx: -Math.PI / 2, cast: false, receive: true })
  mesh(g, new THREE.PlaneGeometry(2.2, 6.65), mat(0x561823, { roughness: 0.98 }), -1.5, 0.099, 3.9, { rx: -Math.PI / 2, cast: false, receive: true })
  for (const zz of [7.15, 0.65]) mesh(g, new THREE.PlaneGeometry(2.2, 0.07), mat(0xb28c4f, { roughness: 0.7 }), -1.5, 0.101, zz, { rx: -Math.PI / 2, cast: false })
  for (const xx of [-2.58, -0.42]) mesh(g, new THREE.PlaneGeometry(0.07, 6.4), mat(0xb28c4f, { roughness: 0.7 }), xx, 0.101, 3.9, { rx: -Math.PI / 2, cast: false })

  // -------------------------------------------------------------------------
  // Walls (cutaway diorama: tall N/W/E, low brick front)
  // -------------------------------------------------------------------------
  const wallH = 3.8
  box(g, 38.9, wallH, 0.55, M.wallNorth, -3, wallH / 2, -18.275)
  box(g, 0.55, wallH, 26.85, M.wallSide, -22.275, wallH / 2, -5.02)
  box(g, 0.55, wallH, 26.85, M.wallSide, 16.275, wallH / 2, -5.02)
  // caps
  box(g, 39.15, 0.14, 0.78, M.woodDark, -3, wallH + 0.06, -18.275)
  box(g, 0.78, 0.14, 27.05, M.woodDark, -22.275, wallH + 0.06, -5.02)
  box(g, 0.78, 0.14, 27.05, M.woodDark, 16.275, wallH + 0.06, -5.02)
  // wainscot panels + rails
  const wainMatN = mat(0xffffff, { map: cloneMap(M.woodDark.map, 5, 0.6), roughness: 0.86 })
  const wainMatW = mat(0xffffff, { map: cloneMap(M.woodDark.map, 8, 0.6), roughness: 0.86 })
  box(g, 0.09, 1.15, 25.8, wainMatW, -21.955, 0.66, -5.0)
  box(g, 0.13, 0.085, 25.9, M.woodMid, -21.93, 1.28, -5.0)
  box(g, 16.2, 1.15, 0.09, wainMatN, -13.9, 0.66, -17.955)
  box(g, 16.2, 0.085, 0.13, M.woodMid, -13.9, 1.28, -17.93)
  box(g, 0.09, 1.15, 25.8, wainMatW, 15.955, 0.66, -5.0)
  box(g, 0.13, 0.085, 25.9, M.woodMid, 15.93, 1.28, -5.0)
  // baseboards
  box(g, 0.14, 0.22, 26.0, M.charcoal, -21.92, 0.19, -5.0)
  box(g, 16.2, 0.22, 0.14, M.charcoal, -13.9, 0.19, -17.92)
  box(g, 0.14, 0.22, 26.0, M.charcoal, 15.92, 0.19, -5.0)

  // wall colliders (also block sight)
  addBoxCollider(-22.65, 16.65, -18.65, -18.0, { sight: true })
  addBoxCollider(-22.65, -22.0, -18.3, 8.3, { sight: true })
  addBoxCollider(16.0, 16.65, -18.3, 8.3, { sight: true })

  // front low wall segments with custom brick tiling
  const lowMatL = mat(0xffffff, { map: cloneMap(M.brickC, 6.2, 0.42), roughness: 0.95 })
  const lowMatR = mat(0xffffff, { map: cloneMap(M.brickC, 5.1, 0.42), roughness: 0.95 })
  box(g, 17.75, 1.06, 0.5, lowMatL, -13.225, 0.53, 8.25)
  box(g, 14.85, 1.06, 0.5, lowMatR, 8.725, 0.53, 8.25)
  box(g, 17.95, 0.1, 0.64, M.woodDark, -13.225, 1.11, 8.25)
  box(g, 15.05, 0.1, 0.64, M.woodDark, 8.725, 1.11, 8.25)
  addBoxCollider(-22.2, -4.45, 8.0, 8.5)
  addBoxCollider(1.45, 16.2, 8.0, 8.5)
  // wooden door posts
  for (const px of [-4.15, 1.15]) {
    box(g, 0.44, 4.15, 0.58, M.woodDark, px, 2.075, 8.25)
    box(g, 0.56, 0.18, 0.7, M.woodMid, px, 0.15, 8.25)
    box(g, 0.6, 0.14, 0.74, M.woodMid, px, 4.1, 8.25)
  }
  addBoxCollider(-4.45, -3.85, 7.9, 8.6)
  addBoxCollider(0.85, 1.45, 7.9, 8.6)

  // big neon sign over the door — faces the camera / street
  const signTex = neonSignTexture({
    lines: ['GRIM BISTRO'], width: 1200, height: 320, accent: '#ff5f8f', glow: '#ffc2d2', small: 'EST. 1692 · FINE DINING FOR DARK APPETITES',
  })
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false, toneMapped: false })
  const sign = mesh(g, new THREE.PlaneGeometry(10.2, 2.72), signMat, -1.5, 4.48, 8.62, { cast: false })
  sign.renderOrder = 3
  // sign frame bars behind it
  box(g, 9.9, 0.09, 0.08, M.iron, -1.5, 3.28, 8.5)
  box(g, 9.9, 0.09, 0.08, M.iron, -1.5, 5.68, 8.5)
  for (const sx of [-6.2, 3.2]) box(g, 0.1, 2.55, 0.08, M.iron, sx, 4.48, 8.5)
  const signGlowA = glowSprite('#ff4d7a', 6.4, 0.28)
  signGlowA.position.set(-4.8, 4.45, 8.9)
  const signGlowB = glowSprite('#55f0d1', 4.3, 0.25)
  signGlowB.position.set(2.6, 4.35, 8.9)
  g.add(signGlowA, signGlowB)
  const neonLight = new THREE.PointLight(0xff5f8f, 26, 13, 2)
  neonLight.position.set(-1.5, 3.9, 10.6)
  g.add(neonLight)
  world.lights.neon = neonLight
  world.neon = { signMat, glowA: signGlowA, glowB: signGlowB, phase: 1.3 }

  // -------------------------------------------------------------------------
  // Wall art / neon / atmosphere
  // -------------------------------------------------------------------------
  const feedTex = neonSignTexture({ lines: ['FEED THE DARK'], width: 1280, height: 300, accent: '#ff5f8f', glow: '#ffd0da' })
  const feed = mesh(g, new THREE.PlaneGeometry(10.0, 2.35), new THREE.MeshBasicMaterial({ map: feedTex, transparent: true, depthWrite: false, toneMapped: false }), -12.8, 2.82, -17.92, { cast: false })
  feed.renderOrder = 2
  const feedGlow = glowSprite('#ff5f8f', 8.5, 0.2)
  feedGlow.position.set(-12.8, 2.75, -17.55)
  g.add(feedGlow)

  // chalkboard on west wall
  box(g, 0.09, 2.66, 4.72, M.woodMid, -21.95, 2.58, -7.9)
  mesh(g, new THREE.PlaneGeometry(4.44, 2.42), basic(0xffffff, { map: chalkboardTexture() }), -21.895, 2.58, -7.9, { ry: Math.PI / 2, cast: false })
  // health certificate
  box(g, 0.08, 1.62, 1.28, M.woodDark, -21.95, 2.42, 3.7)
  mesh(g, new THREE.PlaneGeometry(1.14, 1.46), basic(0xffffff, { map: certificateTexture() }), -21.9, 2.42, 3.7, { ry: Math.PI / 2, cast: false })
  // posters on the north wall
  const posterSpots = [[-19.9, 2.48, 0], [-5.9, 2.5, 1]]
  for (const [px, py, kind] of posterSpots) {
    box(g, 1.1, 1.44, 0.07, M.woodDark, px, py, -17.95)
    mesh(g, new THREE.PlaneGeometry(0.96, 1.3), basic(0xffffff, { map: posterTexture(kind) }), px, py, -17.905, { cast: false })
  }
  // poster near the kitchen door on east wall
  box(g, 0.07, 1.3, 1.0, M.woodDark, 15.95, 2.5, 1.4)
  mesh(g, new THREE.PlaneGeometry(0.88, 1.16), basic(0xffffff, { map: posterTexture(2) }), 15.9, 2.5, 1.4, { ry: -Math.PI / 2, cast: false })
  // coat hooks by the door
  box(g, 1.5, 0.12, 0.08, M.woodMid, 3.8, 2.25, 7.95)
  for (let i = 0; i < 4; i++) {
    mesh(g, new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), M.brass, 3.25 + i * 0.36, 2.17, 8.03, { rx: Math.PI / 2 })
    mesh(g, new THREE.SphereGeometry(0.04, 7, 6), M.brass, 3.25 + i * 0.36, 2.17, 8.15)
  }
  // coat on last hook (long dark thing)
  box(g, 0.36, 1.05, 0.16, mat(0x2d3340, { roughness: 0.96 }), 4.3, 1.62, 8.06)
  box(g, 0.42, 0.38, 0.18, mat(0x252a35, { roughness: 0.96 }), 4.3, 2.04, 8.06)

  // -------------------------------------------------------------------------
  // Pendant lamps
  // -------------------------------------------------------------------------
  const shadeMat = mat(0x1f3a34, { metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide })
  const wireMat = mat(0x0c0d10, { metalness: 0.4, roughness: 0.6 })
  function addPendant(x, y, z, { intensity = 48, distance = 15, color = 0xffb45e, shade = 0.66, wireTop = 7.2 } = {}) {
    const grp = new THREE.Group()
    grp.position.set(x, 0, z)
    g.add(grp)
    mesh(grp, new THREE.CylinderGeometry(0.02, 0.02, wireTop - y, 5), wireMat, 0, (wireTop + y) / 2 + 0.1, 0, { cast: false })
    mesh(grp, new THREE.ConeGeometry(shade, 0.44, 18, 1, true), shadeMat, 0, y, 0)
    mesh(grp, new THREE.TorusGeometry(shade * 0.985, 0.028, 6, 20), M.brass, 0, y - 0.215, 0, { rx: Math.PI / 2 })
    mesh(grp, new THREE.SphereGeometry(0.12, 12, 9), basic(0xffe9b8, { toneMapped: false }), 0, y - 0.2, 0, { cast: false })
    const gl = glowSprite('#ffb45e', 3.1, 0.55)
    gl.position.set(0, y - 0.22, 0)
    grp.add(gl)
    const light = new THREE.PointLight(color, intensity, distance, 2)
    light.position.set(0, y - 0.38, 0)
    grp.add(light)
    return { gl, light }
  }
  const lampA = addPendant(-12.8, 4.15, -7.2, { intensity: 62, distance: 18 })
  addPendant(8.6, 4.15, -7.35, { intensity: 52, distance: 16 })
  addPendant(-1.8, 4.2, 3.1, { intensity: 42, distance: 14 })
  addPendant(12.4, 4.2, 1.9, { intensity: 22, distance: 10, shade: 0.52, color: 0xffc075 })
  world.lights.lampA = lampA.light
  world.updaters.push((dt, t) => {
    lampA.light.intensity = 62 + Math.sin(t * 13) * 1.2 + Math.sin(t * 7.3) * 0.8
    lampA.gl.material.opacity = 0.5 + Math.sin(t * 6.1) * 0.04
  })

  // -------------------------------------------------------------------------
  // Dining tables + chairs (monsters are seated by game.js)
  // -------------------------------------------------------------------------
  const reservedTex = makeReservedTexture()
  const plateMat = mat(0xd9d4c6, { roughness: 0.32, metalness: 0.08 })
  const clothMat = mat(0x6f1d2b, { roughness: 0.96 })
  const runnerMat = mat(0xd3c2a2, { roughness: 0.96 })
  const rugMat = mat(0x2d141b, { roughness: 1 })
  const rugTrim = mat(0x582531, { roughness: 1 })
  const cushionMat = mat(0x7a2233, { roughness: 0.95 })
  const flameMat = basic(0xffb03a, { toneMapped: false })

  TABLES.forEach((t, i) => {
    const tg = new THREE.Group()
    tg.position.set(t.x, INTERIOR.floorY, t.z)
    scene.add(tg)
    // rug
    const rugMesh = mesh(tg, new THREE.CircleGeometry(2.25, 30), rugMat, 0, 0.012, 0, { rx: -Math.PI / 2, cast: false, receive: true })
    mesh(tg, new THREE.RingGeometry(2.02, 2.16, 34), rugTrim, 0, 0.016, 0, { rx: -Math.PI / 2, cast: false })
    // table legs
    for (const lx of [-1.0, 1.0]) for (const lz of [-0.52, 0.52]) box(tg, 0.13, 0.74, 0.13, M.woodDark, lx, 0.4, lz)
    box(tg, 1.9, 0.1, 0.12, M.woodDark, 0, 0.33, 0)
    // table top and cloth
    mesh(tg, roundBox(2.56, 0.14, 1.48, 0.06), M.woodDark, 0, 0.83, 0)
    mesh(tg, roundBox(2.42, 0.075, 1.34, 0.035), clothMat, 0, 0.925, 0.0)
    box(tg, 2.46, 0.24, 0.045, clothMat, 0, 0.82, 0.685)
    box(tg, 2.46, 0.24, 0.045, clothMat, 0, 0.82, -0.685)
    box(tg, 0.045, 0.24, 1.36, clothMat, -1.222, 0.82, 0)
    box(tg, 0.045, 0.24, 1.36, clothMat, 1.222, 0.82, 0)
    mesh(tg, roundBox(0.62, 0.03, 1.35, 0.02), runnerMat, 0, 0.975, 0)
    // place setting
    const plate = mesh(tg, new THREE.CylinderGeometry(0.29, 0.22, 0.04, 20), plateMat, 0, 1.0, 0.03)
    mesh(tg, new THREE.CylinderGeometry(0.19, 0.19, 0.012, 18), mat(0xbfb9aa, { roughness: 0.4 }), 0, 1.023, 0.03, { cast: false })
    box(tg, 0.035, 0.025, 0.36, M.steel, -0.38, 0.998, 0.03)
    box(tg, 0.035, 0.025, 0.36, M.steel, 0.38, 0.998, 0.03)
    mesh(tg, new THREE.CylinderGeometry(0.075, 0.06, 0.17, 10), mat(0x8fa4ad, { metalness: 0.2, roughness: 0.2, transparent: true, opacity: 0.65 }), 0.54, 1.1, -0.28)
    // candle
    const candleGrp = new THREE.Group()
    candleGrp.position.set(-0.86, 0.99, -0.03)
    tg.add(candleGrp)
    mesh(candleGrp, new THREE.CylinderGeometry(0.11, 0.14, 0.05, 12), M.brass, 0, 0.02, 0)
    mesh(candleGrp, new THREE.CylinderGeometry(0.045, 0.055, 0.25, 9), mat(0xd9ccb0, { roughness: 0.85 }), 0, 0.16, 0)
    const flame = mesh(candleGrp, new THREE.ConeGeometry(0.045, 0.16, 7), flameMat, 0, 0.37, 0, { cast: false })
    const cGlow = glowSprite('#ffb35c', 1.25, 0.7)
    cGlow.position.set(0, 0.38, 0)
    candleGrp.add(cGlow)
    world.flames.push({ flame, glow: cGlow, baseY: 0.37, phase: i * 1.7 + 0.4 })
    // chair behind the table (monster sits here, facing camera)
    const ch = new THREE.Group()
    ch.position.set(0, 0, -1.25)
    tg.add(ch)
    mesh(ch, roundBox(0.95, 0.14, 0.9, 0.06), cushionMat, 0, 0.55, 0)
    box(ch, 0.98, 0.1, 0.94, M.woodDark, 0, 0.46, 0)
    for (const lx of [-0.38, 0.38]) for (const lz of [-0.36, 0.36]) box(ch, 0.1, 0.46, 0.1, M.woodDark, lx, 0.23, lz)
    // tall decorative back
    box(ch, 0.98, 1.05, 0.11, M.woodDark, 0, 1.08, -0.42, { rx: -0.07 })
    mesh(ch, roundBox(0.72, 0.72, 0.08, 0.05), cushionMat, 0, 1.1, -0.35, { rx: -0.07 })
    for (const sx of [-0.5, 0.5]) mesh(ch, new THREE.SphereGeometry(0.075, 8, 6), M.brass, sx, 1.62, -0.46)
    // locked cover + reserved sign
    const cover = new THREE.Group()
    tg.add(cover)
    mesh(cover, roundBox(2.62, 0.3, 1.56, 0.1), M.charcoal, 0, 0.98, 0)
    box(cover, 2.66, 0.3, 0.05, M.charcoal, 0, 0.82, 0.75)
    box(cover, 2.66, 0.3, 0.05, M.charcoal, 0, 0.82, -0.75)
    const resMat = new THREE.MeshBasicMaterial({ map: reservedTex, transparent: true, depthWrite: false, toneMapped: false })
    const resSign = mesh(cover, new THREE.PlaneGeometry(2.1, 0.66), resMat, 0, 1.62, 0.0, { rx: -0.5, cast: false })
    resSign.renderOrder = 2
    // highlight ring
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
    const ring = mesh(tg, new THREE.RingGeometry(0.94, 1.0, 60), ringMat, 0, 0.06, -0.35, { rx: -Math.PI / 2, cast: false })
    ring.scale.setScalar(2.55)
    ring.renderOrder = 4
    // colliders
    addBoxCollider(t.x - 1.3, t.x + 1.3, t.z - 0.78, t.z + 0.78)
    addCircleCollider(t.x, t.z - 1.25, 0.52)
    world.tables.push({
      ...t, group: tg, cover, reservedSign: resSign, ring, ringTarget: 0,
      candleGlow: cGlow, candleFlame: flame, candleGrp, plate, unlocked: i < 2,
    })
  })

  world.setTableLocked = (i, locked) => {
    const t = world.tables[i]
    if (!t) return
    t.unlocked = !locked
    t.cover.visible = locked
    t.candleGrp.visible = !locked
  }
  for (let i = 2; i < world.tables.length; i++) world.setTableLocked(i, true)

  world.updateInterior = (dt, time) => {
    for (const t of world.tables) {
      const target = t.ringTarget
      const pulse = 0.7 + 0.3 * Math.sin(time * 5)
      t.ring.material.opacity += (target * pulse - t.ring.material.opacity) * Math.min(1, dt * 10)
    }
    // neon flicker
    const n = world.neon
    n.phase -= dt
    let flick = 1
    if (n.phase < 0) {
      if (n.phase < -0.11) n.phase = 1.6 + Math.random() * 3.2
      flick = 0.35 + Math.random() * 0.25
    } else if (Math.random() < 0.015) flick = 0.6
    n.signMat.opacity = 0.92 + 0.08 * flick
    n.glowA.material.opacity = (0.22 + 0.06 * flick) * (0.9 + 0.1 * Math.sin(time * 2.1))
    n.glowB.material.opacity = 0.2 + 0.06 * Math.sin(time * 2.7 + 1)
    if (world.lights.neon) world.lights.neon.intensity = 26 * flick
  }
}
