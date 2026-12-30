import * as THREE from 'three'
import { softCircleTexture, splatTextureWhite, dampenerFieldTexture, dampenerDomeTexture, roundRect } from './textures.js'

const _v = new THREE.Vector3()

function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3) }

export class FX {
  constructor(scene) {
    this.scene = scene
    this.softTex = softCircleTexture('255,255,255')
    this._initParticles()
    this._initDecals()
    this._initRings()
    this._initDampener()
    this.texts = []
  }

  // -------------------------------------------------------------------------
  _initParticles() {
    this.sprites = []
    this.chunks = []
    const spriteGeo = new THREE.PlaneGeometry(1, 1)
    for (let i = 0; i < 110; i++) {
      const m = new THREE.SpriteMaterial({
        map: this.softTex, transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.NormalBlending, toneMapped: false,
      })
      const s = new THREE.Sprite(m)
      s.visible = false
      s.renderOrder = 5
      this.scene.add(s)
      this.sprites.push({ mesh: s, active: false, vel: new THREE.Vector3(), gravity: 0, life: 0, maxLife: 1, size0: 0.2, size1: 0.8, opacity: 0.8, drag: 0, kind: 'puff', fadeIn: 0.1, rotSpeed: 0 })
    }
    const chunkGeo = new THREE.DodecahedronGeometry(1, 0)
    for (let i = 0; i < 90; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0x7c1118, transparent: true, opacity: 1 })
      const mesh = new THREE.Mesh(chunkGeo, m)
      mesh.visible = false
      mesh.renderOrder = 4
      this.scene.add(mesh)
      this.chunks.push({ mesh, active: false, vel: new THREE.Vector3(), gravity: 10, life: 0, maxLife: 1, size: 0.06, spin: new THREE.Vector3(), rot: new THREE.Vector3() })
    }
    this._spriteCursor = 0
    this._chunkCursor = 0
    this.emojiTex = null
  }

  _getSprite() {
    for (let i = 0; i < this.sprites.length; i++) {
      const idx = (this._spriteCursor + i) % this.sprites.length
      if (!this.sprites[idx].active) { this._spriteCursor = idx + 1; return this.sprites[idx] }
    }
    const p = this.sprites[this._spriteCursor % this.sprites.length]
    this._spriteCursor++
    return p
  }

  _spawnSprite(pos, opts) {
    const p = this._getSprite()
    p.active = true
    p.mesh.visible = true
    p.mesh.position.set(pos.x + (opts.jitter || 0) * (Math.random() - 0.5), pos.y + (opts.jitterY || 0) * (Math.random() - 0.5), pos.z + (opts.jitter || 0) * (Math.random() - 0.5))
    p.vel.set(opts.vx || 0, opts.vy || 0, opts.vz || 0)
    p.gravity = opts.gravity ?? 0
    p.drag = opts.drag ?? 0.4
    p.life = 0
    p.maxLife = opts.life ?? 1
    p.size0 = opts.size0 ?? 0.2
    p.size1 = opts.size1 ?? opts.size0 ?? 0.4
    p.opacity = opts.opacity ?? 0.8
    p.fadeIn = opts.fadeIn ?? 0.08
    p.kind = opts.kind || 'puff'
    p.rotSpeed = opts.rotSpeed ?? 0
    p.mesh.material.color.set(opts.color || '#ffffff')
    p.mesh.material.blending = p.kind === 'glow' ? THREE.AdditiveBlending : THREE.NormalBlending
    p.mesh.material.rotation = Math.random() * Math.PI * 2
    p.mesh.scale.setScalar(p.size0)
    p.mesh.material.opacity = 0
    return p
  }

  _getChunk() {
    for (let i = 0; i < this.chunks.length; i++) {
      const idx = (this._chunkCursor + i) % this.chunks.length
      if (!this.chunks[idx].active) { this._chunkCursor = idx + 1; return this.chunks[idx] }
    }
    const p = this.chunks[this._chunkCursor % this.chunks.length]
    this._chunkCursor++
    return p
  }

  _spawnChunk(pos, opts) {
    const p = this._getChunk()
    p.active = true
    p.mesh.visible = true
    p.mesh.position.copy(pos)
    p.vel.set(opts.vx || 0, opts.vy || 0, opts.vz || 0)
    p.gravity = opts.gravity ?? 10
    p.life = 0
    p.maxLife = opts.life ?? 0.8
    p.size = opts.size ?? 0.07
    p.mesh.scale.set(p.size * (0.6 + Math.random() * 0.8), p.size * (0.6 + Math.random() * 0.8), p.size * (0.6 + Math.random() * 0.8))
    p.mesh.material.color.set(opts.color || '#7c1118')
    p.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14)
    p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3)
    return p
  }

  // -------------------------------------------------------------------------
  _initDecals() {
    this.decalGeo = new THREE.PlaneGeometry(1, 1)
    this.decals = []
    this._decalCursor = 0
    for (let i = 0; i < 42; i++) {
      const m = new THREE.MeshBasicMaterial({
        map: splatTextureWhite(i + 1), transparent: true, opacity: 0, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })
      const mesh = new THREE.Mesh(this.decalGeo, m)
      mesh.rotation.x = -Math.PI / 2
      mesh.visible = false
      mesh.renderOrder = 1
      this.scene.add(mesh)
      this.decals.push({ mesh, active: false })
    }
  }

  bloodDecal(x, z, { y = 0.12, size = 1.2, color = '#4a0a10', opacity = 0.8, seed } = {}) {
    const idx = this._decalCursor % this.decals.length
    this._decalCursor++
    const d = this.decals[idx]
    d.active = true
    d.mesh.visible = true
    d.mesh.position.set(x, y, z)
    d.mesh.rotation.z = Math.random() * Math.PI * 2
    d.mesh.scale.set(size * (0.8 + Math.random() * 0.5), size * (0.7 + Math.random() * 0.5), 1)
    d.mesh.material.color.set(color)
    d.mesh.material.opacity = opacity
    if (seed) d.mesh.material.map = splatTextureWhite(seed)
  }

  // -------------------------------------------------------------------------
  _initRings() {
    this.rings = []
    const geo = new THREE.RingGeometry(0.93, 1.0, 56)
    for (let i = 0; i < 12; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      const mesh = new THREE.Mesh(geo, m)
      mesh.rotation.x = -Math.PI / 2
      mesh.visible = false
      mesh.renderOrder = 6
      this.scene.add(mesh)
      this.rings.push({ mesh, active: false, life: 0, maxLife: 0.7, r0: 0.6, r1: 8 })
    }
    this._ringCursor = 0
  }

  screamRing(x, y, z, radius, { dampened = false, color = null, life = 0.65 } = {}) {
    const idx = this._ringCursor % this.rings.length
    this._ringCursor++
    const r = this.rings[idx]
    r.active = true
    r.mesh.visible = true
    r.mesh.position.set(x, y, z)
    r.mesh.material.color.set(color || (dampened ? '#66f0d8' : '#ff5a4a'))
    r.mesh.material.opacity = 0.9
    r.life = 0
    r.maxLife = life
    r.r0 = 0.5
    r.r1 = radius
    r.mesh.scale.setScalar(0.5)
  }

  // -------------------------------------------------------------------------
  _initDampener() {
    const g = new THREE.Group()
    g.visible = false
    const groundMat = new THREE.MeshBasicMaterial({
      map: dampenerFieldTexture(), transparent: true, opacity: 0.72, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    })
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), groundMat)
    plane.rotation.x = -Math.PI / 2
    const spin = new THREE.Group()
    spin.add(plane)
    g.add(spin)
    const domeMat = new THREE.MeshBasicMaterial({
      map: dampenerDomeTexture(), transparent: true, opacity: 0.055, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, color: 0x72f3df,
    })
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat)
    g.add(dome)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x72f3df, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.985, 1.0, 80), ringMat)
    rim.rotation.x = -Math.PI / 2
    rim.position.y = 0.015
    spin.add(rim)
    this.scene.add(g)
    this.field = { group: g, spin, plane, dome, rim, groundMat, domeMat, ringMat, active: false, pulse: 0 }
  }

  setDampenerVisual(active) {
    this.field.active = active
    this.field.group.visible = active
  }

  updateDampener(x, y, z, radius, dt, { batteryFrac = 1, low = false } = {}) {
    const f = this.field
    if (!f.active) return
    f.pulse += dt
    f.group.position.set(x, y, z)
    f.plane.scale.set(radius * 1.035, radius * 1.035, 1)
    f.rim.scale.setScalar(radius * 1.0)
    f.dome.scale.set(radius * 0.985, radius * 0.33, radius * 0.985)
    f.spin.rotation.y += dt * (0.22 + (low ? 0.3 : 0) + (1 - batteryFrac) * 0.12)
    const col = low ? 0xff8b5a : 0x72f3df
    f.groundMat.color.setHex(col)
    f.domeMat.color.setHex(col)
    f.ringMat.color.setHex(col)
    const pulse = 0.5 + 0.5 * Math.sin(f.pulse * (low ? 9 : 3.4))
    f.groundMat.opacity = 0.58 + pulse * 0.22
    f.domeMat.opacity = 0.04 + pulse * 0.035
    f.ringMat.opacity = 0.45 + pulse * 0.4
  }

  // -------------------------------------------------------------------------
  burst(pos, { blood = 0, sparks = 0, coins = 0, smoke = 0, steam = 0, hearts = 0, embers = 0, dust = 0 } = {}) {
    for (let i = 0; i < blood; i++) {
      if (i % 3 === 0) {
        this._spawnSprite(pos, {
          jitter: 0.25, jitterY: 0.2, vx: (Math.random() - 0.5) * 1.5, vy: 0.5 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 1.5,
          gravity: 1.5, drag: 1.2, life: 0.45 + Math.random() * 0.3, size0: 0.35, size1: 0.9, opacity: 0.55, color: i % 2 ? '#b21f2b' : '#7a0e18', kind: 'puff',
        })
      } else {
        this._spawnChunk(pos, {
          vx: (Math.random() - 0.5) * 5.2, vy: 2.2 + Math.random() * 4.2, vz: (Math.random() - 0.5) * 5.2,
          gravity: 13, life: 0.55 + Math.random() * 0.45, size: 0.035 + Math.random() * 0.06, color: Math.random() > 0.4 ? '#8f111d' : '#5b0a12',
        })
      }
    }
    for (let i = 0; i < sparks; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 1.5 + Math.random() * 4.2
      this._spawnSprite(pos, {
        jitter: 0.15, jitterY: 0.15, vx: Math.cos(a) * sp, vy: 1 + Math.random() * 3, vz: Math.sin(a) * sp,
        gravity: 7, drag: 0.5, life: 0.2 + Math.random() * 0.25, size0: 0.16, size1: 0.02, opacity: 0.95, color: i % 2 ? '#8df2ff' : '#fff2a8', kind: 'glow', fadeIn: 0.01,
      })
    }
    for (let i = 0; i < coins; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 0.8 + Math.random() * 2.4
      this._spawnChunk(pos, {
        vx: Math.cos(a) * sp, vy: 3.2 + Math.random() * 2.8, vz: Math.sin(a) * sp, gravity: 8,
        life: 0.8 + Math.random() * 0.5, size: 0.055 + Math.random() * 0.035, color: i % 2 ? '#ffd35a' : '#ffb02e',
      })
      this._spawnSprite(pos, { jitter: 0.2, jitterY: 0.2, vy: 0.35, drag: 0.6, life: 0.55, size0: 0.4, size1: 0.05, opacity: 0.6, color: '#ffe08a', kind: 'glow' })
    }
    for (let i = 0; i < smoke; i++) {
      this._spawnSprite(pos, {
        jitter: 0.25, jitterY: 0.2, vx: (Math.random() - 0.5) * 0.8, vy: 0.9 + Math.random() * 0.9, vz: (Math.random() - 0.5) * 0.8,
        drag: 0.7, life: 0.7 + Math.random() * 0.8, size0: 0.35, size1: 1.5 + Math.random(), opacity: 0.35, color: i % 2 ? '#4a4650' : '#211f25', kind: 'puff', rotSpeed: 0.3,
      })
    }
    for (let i = 0; i < steam; i++) {
      this._spawnSprite(pos, {
        jitter: 0.18, jitterY: 0.15, vx: (Math.random() - 0.5) * 0.35, vy: 0.7 + Math.random() * 0.7, vz: (Math.random() - 0.5) * 0.35,
        drag: 0.5, life: 1.1 + Math.random() * 0.8, size0: 0.16, size1: 0.8 + Math.random() * 0.6, opacity: 0.26, color: '#e9f1f5', kind: 'puff', rotSpeed: 0.25,
      })
    }
    for (let i = 0; i < hearts; i++) {
      const a = Math.random() * Math.PI * 2
      this._spawnSprite(pos, {
        jitter: 0.5, jitterY: 0.3, vx: Math.cos(a) * 0.7, vy: 0.9 + Math.random() * 0.8, vz: Math.sin(a) * 0.5,
        drag: 0.8, life: 1.0 + Math.random() * 0.4, size0: 0.28, size1: 0.42, opacity: 0.85, color: i % 2 ? '#ff7ba6' : '#ffb4cd', kind: 'glow', rotSpeed: 0.4,
      })
    }
    for (let i = 0; i < embers; i++) {
      this._spawnSprite(pos, {
        jitter: 0.5, jitterY: 0.2, vx: (Math.random() - 0.5) * 0.5, vy: 0.9 + Math.random() * 1.4, vz: 0.3 + Math.random() * 0.8,
        gravity: -0.5, drag: 0.4, life: 0.9 + Math.random() * 1.1, size0: 0.09, size1: 0.015, opacity: 0.9, color: i % 2 ? '#ffb347' : '#ff6b2e', kind: 'glow', fadeIn: 0.02,
      })
    }
    for (let i = 0; i < dust; i++) {
      this._spawnSprite(pos, {
        jitter: 0.4, jitterY: 0.1, vx: (Math.random() - 0.5) * 2.2, vy: 0.4 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 2.2,
        drag: 1.5, gravity: 2, life: 0.4 + Math.random() * 0.3, size0: 0.2, size1: 0.7, opacity: 0.3, color: '#9c9a94', kind: 'puff',
      })
    }
  }

  // -------------------------------------------------------------------------
  floatText(text, pos, { color = '#fff2d8', size = 2.2, life = 1.15, style = 'plain', rise = 0.95, sub = null } = {}) {
    const c = document.createElement('canvas')
    const ctx = c.getContext('2d')
    let W = 512, H = 128
    let font, outline = 'rgba(4,6,12,0.92)', lineW = 10, bubble = false
    if (style === 'speech') {
      bubble = true
      font = '600 50px "Barlow Condensed", "Arial Narrow", sans-serif'
    } else if (style === 'rye') {
      font = '62px "Rye", Georgia, serif'
      H = 160
    } else if (style === 'money') {
      font = '800 82px "Barlow Condensed", "Arial Narrow", sans-serif'
    } else if (style === 'shout') {
      font = '800 78px "Barlow Condensed", "Arial Narrow", sans-serif'
    } else if (style === 'note') {
      font = '500 46px "Special Elite", "Courier New", monospace'
    } else {
      font = '800 68px "Barlow Condensed", "Arial Narrow", sans-serif'
    }
    ctx.font = font
    const lines = [text]
    if (sub) lines.push(sub)
    let tw = 0
    for (const l of lines) tw = Math.max(tw, ctx.measureText(l).width)
    if (bubble) {
      W = Math.min(1100, Math.ceil(tw + 110))
      H = 150
    } else {
      W = Math.min(1100, Math.max(220, Math.ceil(tw + 100)))
      if (lines.length > 1) H += 72
    }
    c.width = W; c.height = H
    ctx.clearRect(0, 0, W, H)
    if (bubble) {
      roundRect(ctx, 12, 10, W - 24, H - 50, 26)
      ctx.fillStyle = 'rgba(8,11,20,0.9)'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = 'rgba(255,214,153,0.7)'
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(W / 2 - 18, H - 42); ctx.lineTo(W / 2, H - 8); ctx.lineTo(W / 2 + 18, H - 42); ctx.closePath()
      ctx.fillStyle = 'rgba(8,11,20,0.9)'; ctx.fill(); ctx.stroke()
      ctx.font = font
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = color
      ctx.fillText(text, W / 2, (H - 40) / 2 + 2, W - 56)
    } else {
      ctx.font = font
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.lineWidth = lineW
      ctx.strokeStyle = outline
      ctx.fillStyle = color
      const drawLine = (line, y, f) => {
        ctx.font = f
        ctx.strokeText(line, W / 2, y, W - 24)
        ctx.fillText(line, W / 2, y, W - 24)
      }
      if (lines.length > 1) {
        drawLine(lines[0], H * 0.32, font)
        drawLine(lines[1], H * 0.68, '700 52px "Barlow Condensed", "Arial Narrow", sans-serif')
      } else {
        drawLine(lines[0], H * 0.5, font)
      }
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.minFilter = THREE.LinearFilter
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false })
    const s = new THREE.Sprite(mat)
    const h = bubble ? 0.62 : 1.0
    s.scale.set(h * (W / H) * (size / 2.2), h * (size / 2.2), 1)
    s.position.set(pos.x, pos.y, pos.z)
    s.renderOrder = 20
    this.scene.add(s)
    this.texts.push({ sprite: s, life: 0, maxLife: life, rise, baseScale: s.scale.clone(), style })
    if (this.texts.length > 30) {
      const old = this.texts.shift()
      this.scene.remove(old.sprite)
      old.sprite.material.map.dispose()
      old.sprite.material.dispose()
    }
  }

  speech(text, pos, { color = '#fff2d8', life = 1.5, size = 2.2 } = {}) {
    this.floatText(text, pos, { color, life, size, style: 'speech', rise: 0.35 })
  }

  // -------------------------------------------------------------------------
  update(dt) {
    for (const p of this.sprites) {
      if (!p.active) continue
      p.life += dt
      const t = p.life / p.maxLife
      if (t >= 1) {
        p.active = false
        p.mesh.visible = false
        continue
      }
      if (p.drag) {
        const k = Math.exp(-p.drag * dt)
        p.vel.x *= k
        p.vel.z *= k
        if (p.kind === 'puff') p.vel.y *= k
      }
      p.vel.y -= p.gravity * dt
      p.mesh.position.addScaledVector(p.vel, dt)
      const e = easeOutCubic(t)
      const sz = p.size0 + (p.size1 - p.size0) * e
      p.mesh.scale.setScalar(sz)
      const fadeIn = Math.min(1, p.life / Math.max(0.01, p.fadeIn))
      const fadeOut = t > 0.55 ? 1 - Math.pow((t - 0.55) / 0.45, 1.4) : 1
      p.mesh.material.opacity = p.opacity * fadeIn * Math.max(0, fadeOut)
      if (p.rotSpeed) p.mesh.material.rotation += p.rotSpeed * dt
    }
    for (const p of this.chunks) {
      if (!p.active) continue
      p.life += dt
      const t = p.life / p.maxLife
      if (t >= 1) {
        p.active = false
        p.mesh.visible = false
        continue
      }
      p.vel.y -= p.gravity * dt
      p.mesh.position.addScaledVector(p.vel, dt)
      p.mesh.rotation.x += p.spin.x * dt
      p.mesh.rotation.y += p.spin.y * dt
      p.mesh.rotation.z += p.spin.z * dt
      // crude bounce on floor
      const floor = 0.12
      if (p.mesh.position.y < floor && p.vel.y < 0) {
        p.mesh.position.y = floor
        p.vel.y *= -0.35
        p.vel.x *= 0.6
        p.vel.z *= 0.6
        p.spin.multiplyScalar(0.5)
      }
      p.mesh.material.opacity = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1
    }
    for (const r of this.rings) {
      if (!r.active) continue
      r.life += dt
      const t = r.life / r.maxLife
      if (t >= 1) {
        r.active = false
        r.mesh.visible = false
        continue
      }
      const e = easeOutCubic(t)
      const rad = r.r0 + (r.r1 - r.r0) * e
      r.mesh.scale.setScalar(rad)
      r.mesh.material.opacity = (1 - t) * 0.85
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const f = this.texts[i]
      f.life += dt
      const t = f.life / f.maxLife
      if (t >= 1) {
        this.scene.remove(f.sprite)
        f.sprite.material.map.dispose()
        f.sprite.material.dispose()
        this.texts.splice(i, 1)
        continue
      }
      f.sprite.position.y += f.rise * dt * (1 - t * 0.6)
      const fadeIn = Math.min(1, f.life / 0.08)
      const fadeOut = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1
      f.sprite.material.opacity = Math.max(0, fadeIn * fadeOut)
      const s = 1 + Math.sin(Math.min(1, f.life / 0.18) * Math.PI * 0.5) * (f.style === 'shout' || f.style === 'money' ? 0.18 : 0.05)
      f.sprite.scale.copy(f.baseScale).multiplyScalar(s)
    }
  }
}
