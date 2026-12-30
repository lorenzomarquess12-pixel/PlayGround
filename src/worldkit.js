import * as THREE from 'three'
import { addMesh, mat, basic, glowSprite } from './models.js'
import { brickTexture, woodTexture, concreteTexture } from './textures.js'
import { INTERIOR } from './data.js'

export function collidesAt(colliders, x, z, r) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i]
    if (c.type === 'box') {
      const nx = Math.max(c.minX, Math.min(x, c.maxX))
      const nz = Math.max(c.minZ, Math.min(z, c.maxZ))
      const dx = x - nx, dz = z - nz
      if (dx * dx + dz * dz < r * r) return true
    } else {
      const dx = x - c.x, dz = z - c.z
      const rr = r + c.r
      if (dx * dx + dz * dz < rr * rr) return true
    }
  }
  return false
}

export function cloneMap(tex, rx, ry) {
  const t = tex.clone()
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.needsUpdate = true
  return t
}

export function surfaceYAt(x, z) {
  if (x >= -22 && x <= 16 && z >= -18 && z <= 8.05) return INTERIOR.floorY
  if (z >= 8 && z <= 12.5) return 0.072
  return 0.02
}

export function createKit(scene) {
  const world = {
    scene,
    colliders: [],
    navColliders: [],
    sightBlockers: [],
    lights: {},
    stations: {},
    tables: [],
    flames: [],
    updaters: [],
    oven: {},
    callbox: {},
    booth: {},
    rain: null,
    lightning: 0,
    time: 0,
  }
  world.surfaceY = surfaceYAt

  function addBoxCollider(minX, maxX, minZ, maxZ, opts = {}) {
    const c = { type: 'box', minX, maxX, minZ, maxZ, blocksSight: !!opts.sight, nav: opts.nav !== false }
    world.colliders.push(c)
    if (c.nav) world.navColliders.push(c)
    if (c.blocksSight) world.sightBlockers.push(c)
    return c
  }
  function addCircleCollider(x, z, r, opts = {}) {
    const c = { type: 'circle', x, z, r, blocksSight: !!opts.sight, nav: opts.nav === true }
    world.colliders.push(c)
    if (c.nav) world.navColliders.push(c)
    if (c.blocksSight) world.sightBlockers.push(c)
    return c
  }

  const brickA = brickTexture({ base: [66, 42, 38], mortar: '#15110f', variation: 18 })
  const brickB = brickTexture({ base: [48, 36, 36], mortar: '#100d0d', variation: 14 })
  const brickC = brickTexture({ base: [72, 50, 40], mortar: '#1b1512', variation: 20 })
  const woodDarkTex = woodTexture({ base: '#3b2418', streak: '#180d08' })
  const woodMidTex = woodTexture({ base: '#6a452b', streak: '#2f1c10' })
  const woodLightTex = woodTexture({ base: '#9a6f45', streak: '#5a3a1f' })
  const stoneTex = concreteTexture({ base: '#4b515c', repeat: [1, 1], seed: 9 })

  const M = {
    brickA, brickB, brickC,
    brick: mat(0xffffff, { map: cloneMap(brickC, 4.2, 3.2), roughness: 0.95 }),
    woodDark: mat(0xffffff, { map: cloneMap(woodDarkTex, 1, 1), roughness: 0.85 }),
    woodMid: mat(0xffffff, { map: cloneMap(woodMidTex, 1, 1), roughness: 0.82 }),
    woodLight: mat(0xffffff, { map: cloneMap(woodLightTex, 1, 1), roughness: 0.8 }),
    woodRed: mat(0x4d2822, { roughness: 0.85 }),
    iron: mat(0x20252d, { metalness: 0.65, roughness: 0.5 }),
    ironLight: mat(0x3a414b, { metalness: 0.7, roughness: 0.42 }),
    brass: mat(0xb58a45, { metalness: 0.8, roughness: 0.35 }),
    steel: mat(0xb4bdc6, { metalness: 0.85, roughness: 0.3 }),
    steelDark: mat(0x555e69, { metalness: 0.75, roughness: 0.42 }),
    stone: mat(0xffffff, { map: cloneMap(stoneTex, 1, 1), roughness: 0.94 }),
    stoneDark: mat(0x22262e, { roughness: 0.95 }),
    concrete: mat(0x555b65, { roughness: 0.95 }),
    black: mat(0x08090c, { roughness: 0.9 }),
    charcoal: mat(0x161a20, { roughness: 0.9 }),
    crimson: mat(0x6c1b26, { roughness: 0.9 }),
    crimsonDark: mat(0x3f1018, { roughness: 0.92 }),
    velvet: mat(0x842235, { roughness: 0.98 }),
    cream: mat(0xd8c9ac, { roughness: 0.9 }),
    paper: mat(0xcdbf9f, { roughness: 0.95 }),
    glass: mat(0x16232f, { metalness: 0.5, roughness: 0.12, transparent: true, opacity: 0.55 }),
    glassWarm: mat(0xffc978, { roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.5, emissive: 0x8a4a12, emissiveIntensity: 0.6 }),
    water: mat(0x0b1a29, { metalness: 0.75, roughness: 0.08, transparent: true, opacity: 0.86 }),
    redPaint: mat(0x9c1f2b, { roughness: 0.55, metalness: 0.25 }),
    greenPaint: mat(0x254d43, { roughness: 0.6, metalness: 0.25 }),
    yellowPaint: mat(0xc99a35, { roughness: 0.6 }),
    bone: mat(0xe7dcc5, { roughness: 0.7 }),
  }
  // Realistic tiling for big brick surfaces
  M.wallNorth = mat(0xffffff, { map: cloneMap(brickB, 12.6, 1.25), roughness: 0.95 })
  M.wallSide = mat(0xffffff, { map: cloneMap(brickA, 8.6, 1.25), roughness: 0.95 })
  M.wallLow = mat(0xffffff, { map: cloneMap(brickC, 6.0, 0.38), roughness: 0.95 })

  function mesh(parent, geo, material, x = 0, y = 0, z = 0, opts = {}) {
    return addMesh(parent, geo, material, x, y, z, opts)
  }
  function box(parent, w, h, d, material, x = 0, y = 0, z = 0, opts = {}) {
    return addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, opts)
  }

  return { scene, world, addBoxCollider, addCircleCollider, M, mesh, box, glowSprite, woodTextures: { woodDarkTex, woodMidTex, woodLightTex } }
}
