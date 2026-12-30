import * as THREE from 'three'
import { mat, basic } from './models.js'
import { concreteTexture, asphaltTexture, facadeTexture, softCircleTexture, mulberry32, roundRect } from './textures.js'

function signTexture(text, color, bg = 'rgba(6,9,15,0.9)') {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 512
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 256, 512)
  roundRect(ctx, 18, 12, 220, 488, 18)
  ctx.fillStyle = bg; ctx.fill()
  ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.stroke()
  ctx.font = '64px "Rye", Georgia, serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.shadowColor = color; ctx.shadowBlur = 22
  ctx.fillStyle = color
  const chars = text.split('')
  chars.forEach((ch, i) => ctx.fillText(ch, 128, 80 + i * 84))
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function buildStreet(kit) {
  const { world, M, mesh, box, scene, glowSprite } = kit

  // -------------------------------------------------------------------------
  // Base ground, road, sidewalks
  // -------------------------------------------------------------------------
  mesh(scene, new THREE.PlaneGeometry(150, 120), mat(0x070a10, { roughness: 1 }), 2, -0.07, 5, { rx: -Math.PI / 2, cast: false, receive: true })
  const roadMat = mat(0xffffff, { map: asphaltTexture(), roughness: 0.38, metalness: 0.2 })
  mesh(scene, new THREE.BoxGeometry(88, 0.08, 14.5), roadMat, 2, -0.04, 19.75, { cast: false, receive: true })
  const nearTex = concreteTexture({ base: '#3c4350', repeat: [19, 1.0], seed: 5 })
  mesh(scene, new THREE.BoxGeometry(88, 0.14, 4.55), mat(0xffffff, { map: nearTex, roughness: 0.8 }), 2, -0.01, 10.22, { cast: false, receive: true })
  box(scene, 88, 0.14, 0.28, M.concrete, 2, -0.012, 12.5, { cast: false })
  const farTex = concreteTexture({ base: '#343b47', repeat: [19, 0.9], seed: 12 })
  mesh(scene, new THREE.BoxGeometry(88, 0.14, 4.3), mat(0xffffff, { map: farTex, roughness: 0.86 }), 2, -0.01, 29.12, { cast: false, receive: true })
  box(scene, 88, 0.14, 0.28, M.concrete, 2, -0.012, 26.97, { cast: false })

  // -------------------------------------------------------------------------
  // Road markings
  // -------------------------------------------------------------------------
  const paintYellow = mat(0xc7b478, { roughness: 0.7, emissive: 0x3a3218, emissiveIntensity: 0.25 })
  const paintWhite = mat(0xc8ccd0, { roughness: 0.68, emissive: 0x2b2e32, emissiveIntensity: 0.2 })
  for (let x = -39; x <= 43; x += 4.3) {
    mesh(scene, new THREE.PlaneGeometry(1.85, 0.22), paintYellow, x, 0.012, 19.73, { rx: -Math.PI / 2, cast: false })
  }
  for (const z of [13.45, 26.12]) {
    mesh(scene, new THREE.PlaneGeometry(85, 0.11), paintWhite, 2, 0.011, z, { rx: -Math.PI / 2, cast: false })
  }
  // zebra crossing aligned with the bistro door
  for (let i = 0; i < 5; i++) {
    mesh(scene, new THREE.PlaneGeometry(0.62, 11.4), paintWhite, -4.1 + i * 1.08, 0.014, 19.72, { rx: -Math.PI / 2, cast: false })
  }
  // stop bar
  mesh(scene, new THREE.PlaneGeometry(0.32, 6.4), paintWhite, 1.42, 0.012, 16.2, { rx: -Math.PI / 2, cast: false })
  // worn tyre marks
  for (const [x, z, l, r] of [[-12, 15.2, 9, 0.12], [14, 23, 11, -0.06], [25, 16.4, 6, 0.1], [-22, 23.6, 7, 0.04]]) {
    mesh(scene, new THREE.PlaneGeometry(l, 0.22), basic(0x05070b, { transparent: true, opacity: 0.35, depthWrite: false }), x, 0.016, z, { rx: -Math.PI / 2, rz: r, cast: false })
  }

  // -------------------------------------------------------------------------
  // Puddles reflecting the night
  // -------------------------------------------------------------------------
  const puddleMat = mat(0x0b1a2b, { roughness: 0.05, metalness: 0.82, transparent: true, opacity: 0.82 })
  const puddles = [
    [-8.2, 15.5, 3.2, 1.45, 0.3], [6.8, 17.4, 2.5, 1.1, -0.4], [17.2, 22.8, 4.1, 1.7, 0.15],
    [-17.2, 21.4, 3.3, 1.35, -0.2], [-2.4, 22.9, 2.7, 1.05, 0.5], [25.4, 16.2, 2.8, 1.2, 0.2],
    [31.5, 24.4, 2.6, 1.2, -0.3], [2.5, 12.0, 1.5, 0.48, 0.05], [-13.5, 10.1, 1.25, 0.42, -0.1],
    [20.3, 9.9, 1.1, 0.4, 0.1], [19.8, -4.6, 2.0, 1.0, 0.25], [-26.6, -3.2, 1.7, 0.85, -0.1],
  ]
  for (const [x, z, sx, sz, rot] of puddles) {
    const y = world.surfaceY(x, z) + 0.012
    const p = mesh(scene, new THREE.CircleGeometry(1, 26), puddleMat, x, y, z, { rx: -Math.PI / 2, rz: rot, scale: [sx, sz, 1], cast: false })
    p.renderOrder = 0
    world.puddles.push({ x, z, sx, sz, mesh: p })
  }
  // manhole covers
  for (const [x, z] of [[5.4, 21.8], [-15.8, 16.3], [28.5, 21.0]]) {
    mesh(scene, new THREE.CylinderGeometry(0.55, 0.55, 0.025, 20), mat(0x20242c, { metalness: 0.7, roughness: 0.5 }), x, 0.018, z, { cast: false })
    mesh(scene, new THREE.TorusGeometry(0.42, 0.025, 6, 20), mat(0x111419, { metalness: 0.6, roughness: 0.5 }), x, 0.033, z, { rx: Math.PI / 2, cast: false })
  }

  // -------------------------------------------------------------------------
  // Background city block (facades with lit windows & shopfronts)
  // -------------------------------------------------------------------------
  const defs = [
    { x: -33.0, w: 11.5, h: 10.2, base: '#151c2c', accent: '#ffb35c', seed: 3, shop: 'PAWN', awn: 0x3a1e2a, cols: 3, rows: 3 },
    { x: -21.6, w: 11.0, h: 13.6, base: '#1e1728', accent: '#7ff7e0', seed: 7, shop: 'ODDS', awn: 0x1d3a3a, cols: 3, rows: 4 },
    { x: -10.0, w: 11.6, h: 9.4, base: '#18202a', accent: '#ffcf87', seed: 12, shop: '24H', awn: 0x33202b, cols: 3, rows: 3 },
    { x: 2.2, w: 12.0, h: 12.2, base: '#201826', accent: '#ff6b86', seed: 15, shop: 'MOTEL', awn: 0x391a28, cols: 4, rows: 4 },
    { x: 14.6, w: 11.2, h: 8.8, base: '#16232a', accent: '#ffb35c', seed: 19, shop: 'DINER', awn: 0x1f3330, cols: 3, rows: 2 },
    { x: 26.3, w: 10.8, h: 11.6, base: '#1c1928', accent: '#7fd6ff', seed: 23, shop: 'BOOKS', awn: 0x222b44, cols: 3, rows: 3 },
    { x: 36.6, w: 9.8, h: 13.8, base: '#161b26', accent: '#ffcf87', seed: 29, shop: 'TAILOR', awn: 0x2f2024, cols: 3, rows: 4 },
  ]
  defs.forEach((d, i) => {
    const tex = facadeTexture({ width: 256, height: 512, base: d.base, accent: d.accent, seed: d.seed, cols: d.cols, rows: d.rows, shop: d.shop })
    mesh(scene, new THREE.PlaneGeometry(d.w, d.h), basic(0xffffff, { map: tex }), d.x, d.h / 2, 31.32, { cast: false })
    box(scene, d.w, d.h, 7.2, mat(0x0a0d14, { roughness: 0.96 }), d.x, d.h / 2, 34.95, { cast: false })
    // cornice + roof clutter
    box(scene, d.w + 0.24, 0.3, 0.55, mat(0x171b25, { roughness: 0.9 }), d.x, d.h + 0.12, 31.4, { cast: false })
    box(scene, d.w + 0.15, 0.22, 0.35, mat(0x0d1017, { roughness: 0.9 }), d.x, 3.05, 31.25, { cast: false })
    if (i % 2 === 0) {
      mesh(scene, new THREE.CylinderGeometry(0.9, 0.95, 1.7, 10), mat(0x1a2130, { roughness: 0.9 }), d.x + (i % 4 === 0 ? 2.0 : -2.2), d.h + 1.0, 33.8)
      mesh(scene, new THREE.ConeGeometry(1.05, 0.7, 10), mat(0x11151f, { roughness: 0.9 }), d.x + (i % 4 === 0 ? 2.0 : -2.2), d.h + 2.2, 33.8)
      box(scene, 1.7, 0.12, 1.7, mat(0x1b2130), d.x + (i % 4 === 0 ? 2.0 : -2.2), d.h + 0.25, 33.8)
    } else {
      mesh(scene, new THREE.BoxGeometry(1.5, 0.8, 1.2), mat(0x202634, { roughness: 0.8, metalness: 0.3 }), d.x - 1.6, d.h + 0.55, 33.5)
      mesh(scene, new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), mat(0x2c3340), d.x + 2.4, d.h + 1.4, 33.4)
      box(scene, 1.6, 0.05, 0.05, mat(0x2c3340), d.x + 2.4, d.h + 2.25, 33.4)
    }
    // striped awning above the shop
    const awning = box(scene, d.w * 0.74, 0.13, 1.55, mat(d.awn, { roughness: 0.9 }), d.x, 2.28, 30.55, { rx: 0.22, cast: false })
    for (let s = 0; s < 5; s++) {
      box(scene, 0.32, 0.14, 1.56, mat(i % 2 ? 0xcdbfa5 : 0x8f3d44, { roughness: 0.9 }), d.x - d.w * 0.3 + s * (d.w * 0.6 / 4), 2.28, 30.55, { rx: 0.22, cast: false })
    }
    // window glow splashes on the far sidewalk
    const warmGlow = glowSprite(d.accent, 6.5, 0.14)
    warmGlow.position.set(d.x, 1.7, 30.7)
    scene.add(warmGlow)
  })
  // vertical neon signs jutting out
  const v1 = mesh(scene, new THREE.PlaneGeometry(1.35, 2.7), basic(0xffffff, { map: signTexture('ROOMS', '#ff6b9a'), transparent: true, toneMapped: false }), 15.1, 7.2, 30.7, { cast: false })
  v1.renderOrder = 2
  const v1g = glowSprite('#ff6b9a', 3.8, 0.32)
  v1g.position.set(15.1, 7.2, 30.4)
  scene.add(v1g)
  const v2 = mesh(scene, new THREE.PlaneGeometry(1.35, 1.8), basic(0xffffff, { map: signTexture('EAT', '#7ff7e0'), transparent: true, toneMapped: false }), -9.9, 6.3, 30.7, { cast: false })
  v2.renderOrder = 2
  const v2g = glowSprite('#7ff7e0', 3.0, 0.28)
  v2g.position.set(-9.9, 6.3, 30.4)
  scene.add(v2g)

  // distant silhouettes + water tower
  for (const [x, w, h] of [[-30, 15, 18], [-11, 13, 22], [8, 16, 17], [27, 14, 21], [44, 12, 18]]) {
    box(scene, w, h, 8, mat(0x0a0f19, { roughness: 1 }), x, h / 2, 44, { cast: false })
  }
  mesh(scene, new THREE.CylinderGeometry(2.1, 2.1, 3.0, 12), mat(0x0f1420, { roughness: 0.95 }), -15, 21.5, 40, { cast: false })
  mesh(scene, new THREE.ConeGeometry(2.4, 1.4, 12), mat(0x0c111b, { roughness: 0.95 }), -15, 23.7, 40, { cast: false })
  for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) mesh(scene, new THREE.CylinderGeometry(0.12, 0.12, 5.2, 6), mat(0x0d1119), -15 + sx, 17.3, 40 + sz, { cast: false })

  // stars + hazy moon
  const rnd = mulberry32(88)
  const starPos = new Float32Array(280 * 3)
  for (let i = 0; i < 280; i++) {
    const a = rnd() * Math.PI * 2
    const rad = 70 + rnd() * 30
    starPos[i * 3] = Math.cos(a) * rad
    starPos[i * 3 + 1] = 22 + rnd() * 38
    starPos[i * 3 + 2] = Math.sin(a) * rad - 10
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfd2ff, size: 0.5, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }))
  scene.add(stars)
  const moonGlow = glowSprite('#8fa8ff', 25, 0.52)
  moonGlow.position.set(-26, 27, -50)
  scene.add(moonGlow)
  const moon = glowSprite('#e9efff', 7, 0.95)
  moon.position.set(-26, 27, -49.5)
  scene.add(moon)

  // -------------------------------------------------------------------------
  // Rain (single LineSegments draw call)
  // -------------------------------------------------------------------------
  const DROPS = 950
  const rainPos = new Float32Array(DROPS * 6)
  const rainData = new Float32Array(DROPS * 4) // x, y, z, speed
  const rr = mulberry32(123)
  for (let i = 0; i < DROPS; i++) {
    const x = -36 + rr() * 80
    const y = rr() * 22
    const z = -20 + rr() * 52
    const sp = 20 + rr() * 14
    rainData[i * 4] = x; rainData[i * 4 + 1] = y; rainData[i * 4 + 2] = z; rainData[i * 4 + 3] = sp
    writeDrop(rainPos, i, x, y, z)
  }
  const rainGeo = new THREE.BufferGeometry()
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3))
  const rainMat = new THREE.LineBasicMaterial({ color: 0xa9c2e2, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false })
  const rain = new THREE.LineSegments(rainGeo, rainMat)
  rain.frustumCulled = false
  rain.renderOrder = 9
  scene.add(rain)
  world.rain = { pos: rainPos, data: rainData, geo: rainGeo, count: DROPS }
  world.moon = moon
  world.stars = stars

  world.updaters.push((dt) => {
    const { pos, data, count, geo } = world.rain
    for (let i = 0; i < count; i++) {
      const o = i * 4
      data[o + 1] -= data[o + 3] * dt
      data[o] -= 2.2 * dt
      if (data[o + 1] < 0.1) {
        data[o] = -36 + Math.random() * 80
        data[o + 1] = 18 + Math.random() * 6
        data[o + 2] = -20 + Math.random() * 52
      }
      writeDrop(pos, i, data[o], data[o + 1], data[o + 2])
    }
    geo.attributes.position.needsUpdate = true
  })
}

function writeDrop(arr, i, x, y, z) {
  const o = i * 6
  arr[o] = x; arr[o + 1] = y; arr[o + 2] = z
  arr[o + 3] = x - 0.09; arr[o + 4] = y + 0.52; arr[o + 5] = z + 0.02
}
