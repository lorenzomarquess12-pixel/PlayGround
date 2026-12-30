import * as THREE from 'three'

/** Small seeded RNG so the world looks the same on every load. */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function finish(canvas, { repeat = null, srgb = true, filter = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  if (filter) {
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
  }
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

export function softCircleTexture(color = '255,255,255') {
  const c = makeCanvas(128, 128)
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, `rgba(${color},1)`)
  g.addColorStop(0.22, `rgba(${color},0.72)`)
  g.addColorStop(0.55, `rgba(${color},0.18)`)
  g.addColorStop(1, `rgba(${color},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return finish(c, { srgb: true })
}

export function splatTexture(seed = 1, color = '96,10,16') {
  const rnd = mulberry32(seed)
  const c = makeCanvas(256, 256)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 256, 256)
  ctx.fillStyle = `rgba(${color},0.92)`
  // main blob
  ctx.beginPath()
  const points = 26
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2
    const r = 52 + Math.sin(a * 3 + seed) * 9 + (rnd() - 0.5) * 34
    const x = 128 + Math.cos(a) * r
    const y = 128 + Math.sin(a) * r
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fill()
  // droplets
  for (let i = 0; i < 28; i++) {
    const a = rnd() * Math.PI * 2
    const d = 55 + rnd() * 64
    const r = 1.5 + rnd() * 7
    ctx.beginPath()
    ctx.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r * (1 + rnd()), r, a, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${color},${0.5 + rnd() * 0.45})`
    ctx.fill()
  }
  return finish(c)
}

export function splatTextureWhite(seed = 1) {
  return splatTexture(seed, '255,255,255')
}

export function checkerTexture() {
  const rnd = mulberry32(4)
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  const tiles = 4
  const s = 512 / tiles
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const dark = (x + y) % 2 === 0
      ctx.fillStyle = dark ? '#191b20' : '#b9ad97'
      ctx.fillRect(x * s, y * s, s, s)
      // tile shading / bevel
      const g = ctx.createLinearGradient(x * s, y * s, x * s + s, y * s + s)
      g.addColorStop(0, dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.07)')
      g.addColorStop(1, dark ? 'rgba(0,0,0,0.22)' : 'rgba(40,25,15,0.22)')
      ctx.fillStyle = g
      ctx.fillRect(x * s, y * s, s, s)
      // grout
      ctx.strokeStyle = 'rgba(8,8,10,0.75)'
      ctx.lineWidth = 5
      ctx.strokeRect(x * s + 2.5, y * s + 2.5, s - 5, s - 5)
    }
  }
  // scuffs and grime
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = `rgba(${20 + rnd() * 30},${16 + rnd() * 20},${14 + rnd() * 15},${0.05 + rnd() * 0.12})`
    const x = rnd() * 512
    const y = rnd() * 512
    ctx.beginPath()
    ctx.ellipse(x, y, 3 + rnd() * 24, 2 + rnd() * 12, rnd() * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  // old blood stains, baked into the floor
  for (let i = 0; i < 10; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const g = ctx.createRadialGradient(x, y, 0, x, y, 18 + rnd() * 28)
    g.addColorStop(0, 'rgba(70,10,13,0.42)')
    g.addColorStop(0.6, 'rgba(58,8,11,0.2)')
    g.addColorStop(1, 'rgba(40,5,8,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, 46, 0, Math.PI * 2)
    ctx.fill()
  }
  return finish(c, { repeat: [10, 7] })
}

export function brickTexture({ base = [62, 38, 34], mortar = '#191615', variation = 16 } = {}) {
  const rnd = mulberry32(11)
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  ctx.fillStyle = mortar
  ctx.fillRect(0, 0, 512, 512)
  const rows = 10
  const cols = 5
  const bh = 512 / rows
  const bw = 512 / cols
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? bw / 2 : 0
    for (let cI = -1; cI <= cols; cI++) {
      const x = cI * bw + off
      const y = r * bh
      const v = (rnd() - 0.5) * variation
      const col = `rgb(${Math.max(0, base[0] + v)},${Math.max(0, base[1] + v * 0.8)},${Math.max(0, base[2] + v * 0.7)})`
      ctx.fillStyle = col
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6)
      const g = ctx.createLinearGradient(x, y, x, y + bh)
      g.addColorStop(0, 'rgba(255,255,255,0.06)')
      g.addColorStop(1, 'rgba(0,0,0,0.2)')
      ctx.fillStyle = g
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6)
      // pits
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = `rgba(0,0,0,${0.06 + rnd() * 0.1})`
        ctx.fillRect(x + 4 + rnd() * (bw - 10), y + 4 + rnd() * (bh - 10), 2 + rnd() * 8, 1 + rnd() * 3)
      }
    }
  }
  return finish(c, { repeat: [1, 1] })
}

export function concreteTexture({ base = '#3a404c', repeat = [1, 1], seed = 2 } = {}) {
  const rnd = mulberry32(seed)
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 2600; i++) {
    const v = rnd()
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.012 + rnd() * 0.03})` : `rgba(0,0,0,${0.03 + rnd() * 0.06})`
    ctx.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 4, 1 + rnd() * 4)
  }
  // slab joints
  ctx.strokeStyle = 'rgba(8,10,14,0.7)'
  ctx.lineWidth = 5
  for (let i = 0; i <= 2; i++) {
    ctx.beginPath()
    ctx.moveTo(i * 256, 0)
    ctx.lineTo(i * 256, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * 256)
    ctx.lineTo(512, i * 256)
    ctx.stroke()
  }
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = `rgba(8,10,14,${0.25 + rnd() * 0.3})`
    ctx.lineWidth = 1 + rnd() * 1.5
    ctx.beginPath()
    let x = rnd() * 512
    let y = rnd() * 512
    ctx.moveTo(x, y)
    for (let k = 0; k < 5; k++) {
      x += (rnd() - 0.5) * 60
      y += (rnd() - 0.5) * 60
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  // damp patches
  for (let i = 0; i < 8; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30 + rnd() * 40)
    g.addColorStop(0, 'rgba(6,10,16,0.28)')
    g.addColorStop(1, 'rgba(6,10,16,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
  }
  return finish(c, { repeat })
}

export function asphaltTexture() {
  const rnd = mulberry32(27)
  const c = makeCanvas(512, 512)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#161a24'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) {
    const l = rnd()
    ctx.fillStyle = l > 0.6 ? `rgba(140,150,170,${0.02 + rnd() * 0.09})` : `rgba(0,0,0,${0.06 + rnd() * 0.18})`
    const s = 1 + rnd() * 2.4
    ctx.fillRect(rnd() * 512, rnd() * 512, s, s)
  }
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(3,5,8,${0.35 + rnd() * 0.3})`
    ctx.lineWidth = 1.5 + rnd() * 2.5
    ctx.beginPath()
    let x = rnd() * 512
    let y = rnd() * 512
    ctx.moveTo(x, y)
    for (let k = 0; k < 6; k++) {
      x += (rnd() - 0.5) * 80
      y += (rnd() - 0.5) * 80
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  // repair patches
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(8,10,16,${0.25 + rnd() * 0.2})`
    ctx.save()
    ctx.translate(rnd() * 512, rnd() * 512)
    ctx.rotate(rnd() * 0.6 - 0.3)
    ctx.fillRect(-50 - rnd() * 40, -24, 100 + rnd() * 80, 48)
    ctx.restore()
  }
  return finish(c, { repeat: [9, 3] })
}

export function woodTexture({ base = '#3d281b', streak = '#1d120c', repeat = [1, 1] } = {}) {
  const rnd = mulberry32(31)
  const c = makeCanvas(256, 256)
  const ctx = c.getContext('2d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = rnd() > 0.5 ? streak : 'rgba(255,220,180,0.06)'
    ctx.globalAlpha = 0.12 + rnd() * 0.26
    ctx.lineWidth = 0.6 + rnd() * 2.2
    const y = rnd() * 256
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(80, y + (rnd() - 0.5) * 12, 180, y + (rnd() - 0.5) * 12, 256, y + (rnd() - 0.5) * 8)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // planks
  ctx.strokeStyle = 'rgba(5,3,2,0.55)'
  ctx.lineWidth = 3
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 256)
    ctx.stroke()
  }
  return finish(c, { repeat })
}

export function neonSignTexture({ lines, width = 1024, height = 320, accent = '#ff5f8f', glow = '#ff9db8', small = null }) {
  const c = makeCanvas(width, height)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, width, height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const main = lines[0]
  ctx.shadowColor = accent
  ctx.shadowBlur = 34
  ctx.font = `400 ${Math.round(height * 0.56)}px "Rye", Georgia, serif`
  ctx.fillStyle = accent
  ctx.fillText(main, width / 2, height * 0.44)
  ctx.shadowBlur = 16
  ctx.fillStyle = glow
  ctx.fillText(main, width / 2, height * 0.44)
  ctx.shadowBlur = 0
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.strokeText(main, width / 2, height * 0.44)
  if (lines[1]) {
    ctx.font = `600 ${Math.round(height * 0.19)}px "Barlow Condensed", sans-serif`
    ctx.shadowColor = '#55f0d1'
    ctx.shadowBlur = 18
    ctx.fillStyle = '#7ff7e0'
    ctx.fillText(lines[1], width / 2, height * 0.84)
    ctx.shadowBlur = 0
  }
  if (small) {
    ctx.font = `500 ${Math.round(height * 0.12)}px "Special Elite", monospace`
    ctx.fillStyle = 'rgba(255,225,190,0.75)'
    ctx.fillText(small, width / 2, height * 0.15)
  }
  const tex = finish(c)
  return tex
}

export function worldLabelTexture({ title, sub = '', accent = '#ffb35c', bg = 'rgba(8,10,18,0.82)' }) {
  const W = 640
  const H = 200
  const c = makeCanvas(W, H)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  roundRect(ctx, 20, 22, W - 40, H - 62, 20)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = accent
  ctx.globalAlpha = 0.85
  ctx.stroke()
  ctx.globalAlpha = 1
  // small pointer
  ctx.beginPath()
  ctx.moveTo(W / 2 - 18, H - 42)
  ctx.lineTo(W / 2, H - 10)
  ctx.lineTo(W / 2 + 18, H - 42)
  ctx.closePath()
  ctx.fillStyle = bg
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(W / 2 - 18, H - 42)
  ctx.lineTo(W / 2, H - 10)
  ctx.lineTo(W / 2 + 18, H - 42)
  ctx.stroke()
  // accent notch
  ctx.fillStyle = accent
  ctx.fillRect(42, 44, 8, sub ? 62 : 92)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff3df'
  ctx.font = `${sub ? 54 : 64}px "Rye", Georgia, serif`
  ctx.fillText(title, 68, sub ? 74 : 94, W - 120)
  if (sub) {
    ctx.font = '600 34px "Barlow Condensed", sans-serif'
    ctx.fillStyle = accent
    ctx.fillText(sub, 68, 136, W - 110)
  }
  return finish(c)
}

export function orderBubbleTexture({ name, title, cookLabel, cookColor, seasoningLabel, seasoningColor, priceHint = '' }) {
  const W = 640
  const H = 300
  const c = makeCanvas(W, H)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, W, H)
  roundRect(ctx, 14, 12, W - 28, H - 72, 28)
  ctx.fillStyle = 'rgba(7,10,19,0.9)'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = 'rgba(255,214,153,0.72)'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(W / 2 - 24, H - 62)
  ctx.lineTo(W / 2, H - 18)
  ctx.lineTo(W / 2 + 24, H - 62)
  ctx.closePath()
  ctx.fillStyle = 'rgba(7,10,19,0.9)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,214,153,0.72)'
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffcf87'
  ctx.font = '700 34px "Barlow Condensed", sans-serif'
  ctx.fillText(`ORDER · ${name.toUpperCase()}${title ? ' · ' + title.toUpperCase() : ''}`, W / 2, 52, W - 80)
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  ctx.fillRect(50, 82, W - 100, 2)
  // cook
  ctx.font = '800 62px "Barlow Condensed", sans-serif'
  ctx.fillStyle = cookColor
  ctx.fillText(cookLabel.toUpperCase(), W / 2, 136, W - 90)
  // separator dot / plus
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.font = '600 34px "Barlow Condensed", sans-serif'
  ctx.fillText('— with —', W / 2, 176)
  // seasoning
  ctx.font = '800 54px "Barlow Condensed", sans-serif'
  ctx.fillStyle = seasoningColor
  ctx.fillText(seasoningLabel.toUpperCase(), W / 2, 218, W - 70)
  return finish(c)
}

export function chalkboardTexture() {
  const c = makeCanvas(768, 420)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#101816'
  ctx.fillRect(0, 0, 768, 420)
  // chalk dust
  const rnd = mulberry32(9)
  for (let i = 0; i < 1300; i++) {
    ctx.fillStyle = `rgba(235,235,220,${rnd() * 0.04})`
    ctx.fillRect(rnd() * 768, rnd() * 420, 1 + rnd() * 8, 1 + rnd() * 3)
  }
  ctx.strokeStyle = '#7b5a38'
  ctx.lineWidth = 18
  ctx.strokeRect(9, 9, 750, 402)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f0e8d4'
  ctx.font = '46px "Rye", Georgia, serif'
  ctx.fillText("TONIGHT'S MENU", 384, 76)
  ctx.strokeStyle = 'rgba(240,232,212,0.6)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(170, 96)
  ctx.lineTo(598, 96)
  ctx.stroke()
  ctx.font = '600 36px "Barlow Condensed", sans-serif'
  ctx.fillStyle = '#e6dcc6'
  ctx.fillText('THE HOUSE RAGDOLL  ·  market price', 384, 146)
  ctx.fillText('ROASTED · SEASONED · REGRETTED', 384, 190)
  ctx.fillStyle = '#ffb36b'
  ctx.font = '44px "Rye", Georgia, serif'
  ctx.fillText('NO REFUNDS', 250, 262)
  ctx.fillStyle = '#7ff7e0'
  ctx.fillText('NO WITNESSES', 530, 262)
  ctx.font = '500 30px "Special Elite", monospace'
  ctx.fillStyle = 'rgba(240,232,212,0.78)'
  ctx.fillText('"Ask about our frequent diner card."', 384, 338)
  ctx.fillStyle = 'rgba(255,160,170,0.85)'
  ctx.font = '600 25px "Barlow Condensed", sans-serif'
  ctx.fillText('— GRIM BISTRO · EST. 1692 —', 384, 384)
  return finish(c)
}

export function certificateTexture() {
  const c = makeCanvas(300, 380)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#d8cfb4'
  ctx.fillRect(0, 0, 300, 380)
  ctx.strokeStyle = '#4a3a28'
  ctx.lineWidth = 10
  ctx.strokeRect(10, 10, 280, 360)
  ctx.strokeStyle = '#8a2b2b'
  ctx.lineWidth = 3
  ctx.strokeRect(22, 22, 256, 336)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#2a2118'
  ctx.font = '600 18px "Barlow Condensed", sans-serif'
  ctx.fillText('CITY OF LOWER GRIMSBY', 150, 62)
  ctx.font = '28px "Rye", Georgia, serif'
  ctx.fillText('HEALTH', 150, 104)
  ctx.fillText('GRADE', 150, 140)
  ctx.fillStyle = '#9c1f22'
  ctx.font = '160px "Rye", Georgia, serif'
  ctx.fillText('F', 150, 274)
  ctx.fillStyle = '#2a2118'
  ctx.font = '500 15px "Special Elite", monospace'
  ctx.fillText('“Technically, still open.”', 150, 320)
  ctx.fillText('INSPECTED: NEVER', 150, 348)
  return finish(c)
}

export function posterTexture(kind = 0) {
  const configs = [
    { bg: '#20141c', title: 'LOST', sub: 'ONE APPETITE', accent: '#ffcf87' },
    { bg: '#101d22', title: 'WANTED', sub: 'FOR BAD TASTE', accent: '#7ff7e0' },
    { bg: '#221318', title: 'EAT', sub: 'AT GRIM BISTRO', accent: '#ff6b86' },
    { bg: '#191b24', title: 'HELP', sub: 'IS ON THE MENU', accent: '#ffcf87' },
  ]
  const cfg = configs[kind % configs.length]
  const c = makeCanvas(300, 400)
  const ctx = c.getContext('2d')
  ctx.fillStyle = cfg.bg
  ctx.fillRect(0, 0, 300, 400)
  ctx.strokeStyle = cfg.accent
  ctx.lineWidth = 6
  ctx.strokeRect(12, 12, 276, 376)
  ctx.textAlign = 'center'
  ctx.fillStyle = cfg.accent
  ctx.font = '64px "Rye", Georgia, serif'
  ctx.fillText(cfg.title, 150, 110, 250)
  ctx.font = '600 34px "Barlow Condensed", sans-serif'
  ctx.fillStyle = '#f3e9d7'
  ctx.fillText(cfg.sub, 150, 166, 260)
  // crude silhouette
  ctx.fillStyle = 'rgba(243,233,215,0.82)'
  ctx.beginPath()
  ctx.arc(150, 242, 30, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(118, 274, 64, 76)
  ctx.fillStyle = cfg.bg
  ctx.beginPath()
  ctx.arc(140, 238, 5, 0, Math.PI * 2)
  ctx.arc(160, 238, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = cfg.bg
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(132, 258)
  ctx.quadraticCurveTo(150, 270, 168, 258)
  ctx.stroke()
  ctx.fillStyle = 'rgba(243,233,215,0.7)'
  ctx.font = '500 20px "Special Elite", monospace'
  ctx.fillText('NO QUESTIONS PLEASE', 150, 372, 240)
  return finish(c)
}

export function facadeTexture({ width = 256, height = 512, base = '#161b2a', accent = '#ffb35c', seed = 1, cols = 3, rows = 4, shop = '' }) {
  const rnd = mulberry32(seed)
  const c = makeCanvas(width, height)
  const ctx = c.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 0, height)
  grad.addColorStop(0, base)
  grad.addColorStop(1, '#080b12')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)
  // brick courses
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'
  ctx.lineWidth = 2
  for (let y = 0; y < height; y += 14) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  // windows
  const top = 34
  const bottom = shop ? height - 150 : height - 40
  const cw = (width - 36) / cols
  const ch = (bottom - top) / rows
  for (let r = 0; r < rows; r++) {
    for (let cI = 0; cI < cols; cI++) {
      const x = 18 + cI * cw + cw * 0.18
      const y = top + r * ch + ch * 0.16
      const w = cw * 0.64
      const h = ch * 0.66
      const lit = rnd() < 0.3
      if (lit) {
        const palette = ['#ffb35c', '#ffcf87', '#63d6c2', '#ff7d9a', '#bfd0ff']
        const col = palette[Math.floor(rnd() * palette.length)]
        ctx.fillStyle = col
        ctx.globalAlpha = 0.75 + rnd() * 0.2
        ctx.fillRect(x, y, w, h)
        ctx.globalAlpha = 1
        // curtain/blinds silhouette
        ctx.fillStyle = 'rgba(10,12,20,0.42)'
        ctx.fillRect(x, y, w * (0.15 + rnd() * 0.3), h)
        ctx.fillStyle = 'rgba(10,12,20,0.34)'
        ctx.fillRect(x, y + h * 0.62 + rnd() * h * 0.15, w, 3)
      } else {
        ctx.fillStyle = 'rgba(20,30,48,0.8)'
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = 'rgba(110,140,180,0.12)'
        ctx.beginPath()
        ctx.moveTo(x, y + h)
        ctx.lineTo(x + w * 0.55, y)
        ctx.lineTo(x + w * 0.8, y)
        ctx.lineTo(x + w * 0.25, y + h)
        ctx.closePath()
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(4,6,10,0.9)'
      ctx.lineWidth = 4
      ctx.strokeRect(x, y, w, h)
      ctx.beginPath()
      ctx.moveTo(x + w / 2, y)
      ctx.lineTo(x + w / 2, y + h)
      ctx.moveTo(x, y + h / 2)
      ctx.lineTo(x + w, y + h / 2)
      ctx.stroke()
    }
  }
  if (shop) {
    // ground-floor shopfront
    const sy = height - 132
    const g = ctx.createLinearGradient(0, sy, 0, height)
    g.addColorStop(0, 'rgba(30,24,28,0.95)')
    g.addColorStop(1, '#090a0f')
    ctx.fillStyle = g
    ctx.fillRect(0, sy, width, 132)
    // warm shop window
    ctx.fillStyle = accent
    ctx.globalAlpha = 0.5
    ctx.fillRect(24, sy + 40, width - 48, 56)
    ctx.globalAlpha = 1
    ctx.fillStyle = 'rgba(5,7,12,0.75)'
    ctx.fillRect(24, sy + 40, width - 48, 56)
    ctx.fillStyle = accent
    ctx.font = `${Math.round(width * 0.17)}px "Rye", Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = accent
    ctx.shadowBlur = 20
    ctx.fillText(shop, width / 2, sy + 68, width - 50)
    ctx.shadowBlur = 0
    // awning
    ctx.fillStyle = '#2d1820'
    ctx.fillRect(0, sy + 4, width, 26)
    for (let x = 0; x < width; x += 28) {
      ctx.fillStyle = 'rgba(255,200,150,0.15)'
      ctx.fillRect(x, sy + 4, 14, 26)
    }
  }
  return finish(c)
}

export function vignetteTexture() {
  const c = makeCanvas(256, 256)
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 60, 128, 128, 128)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.7, 'rgba(0,0,0,0.35)')
  g.addColorStop(1, 'rgba(0,0,0,0.92)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return finish(c, { srgb: false })
}

export function grainTexture(seed = 3) {
  const rnd = mulberry32(seed)
  const c = makeCanvas(128, 128)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(128, 128)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(rnd() * 255)
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 22
  }
  ctx.putImageData(img, 0, 0)
  return finish(c, { repeat: [6, 6], srgb: false })
}

/** Dampener ground field texture: concentric arcs, ticks, faint glyph rings. */
export function dampenerFieldTexture() {
  const c = makeCanvas(1024, 1024)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 1024, 1024)
  const cx = 512, cy = 512
  const rings = [
    { r: 500, w: 7, a: 0.95 },
    { r: 474, w: 3, a: 0.5 },
    { r: 390, w: 2, a: 0.34 },
    { r: 320, w: 5, a: 0.55 },
    { r: 190, w: 2, a: 0.32 },
    { r: 96, w: 3, a: 0.5 },
  ]
  for (const ring of rings) {
    ctx.strokeStyle = `rgba(255,255,255,${ring.a})`
    ctx.lineWidth = ring.w
    ctx.beginPath()
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2)
    ctx.stroke()
  }
  // dashed mid rings
  for (const r of [430, 350, 250, 140]) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 5
    ctx.setLineDash([18, 26])
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.setLineDash([])
  // ticks & runes
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const long = i % 4 === 0
    const r1 = 500
    const r2 = long ? 456 : 478
    ctx.strokeStyle = `rgba(255,255,255,${long ? 0.85 : 0.45})`
    ctx.lineWidth = long ? 5 : 3
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const x = cx + Math.cos(a) * 356
    const y = cy + Math.sin(a) * 356
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a + Math.PI / 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-10, -11)
    ctx.lineTo(0, 11)
    ctx.lineTo(10, -11)
    ctx.moveTo(0, -11)
    ctx.lineTo(0, 14)
    ctx.stroke()
    ctx.restore()
  }
  return finish(c, { srgb: true })
}

export function dampenerDomeTexture() {
  const c = makeCanvas(512, 256)
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 512, 256)
  ctx.strokeStyle = 'rgba(255,255,255,0.42)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16) * 512
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 256)
    ctx.stroke()
  }
  for (let i = 0; i <= 8; i++) {
    const y = (i / 8) * 256
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(512, y)
    ctx.stroke()
  }
  return finish(c, { repeat: [4, 1], srgb: true })
}

export function miniNoiseTexture() {
  const c = makeCanvas(64, 64)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(64, 64)
  const rnd = mulberry32(8)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 180 + rnd() * 75
    img.data[i] = img.data[i + 1] = img.data[i + 2] = img.data[i + 3] = v * 0.5
  }
  ctx.putImageData(img, 0, 0)
  return finish(c, { srgb: false })
}
