// Texturas procedurais, materiais PBR, placas e sprites — tudo gerado em canvas (sem assets externos).
import * as THREE from 'three';

function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function cv(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function clamp(v, a = 0, b = 255) { return Math.max(a, Math.min(b, v)); }

function pixelTexture(size, fn) {
  const c = cv(size, size), ctx = c.getContext('2d'), img = ctx.createImageData(size, size), d = img.data, r = rng(991);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = (y * size + x) * 4, col = fn(x, y, r, size);
    d[p] = clamp(col[0]); d[p + 1] = clamp(col[1]); d[p + 2] = clamp(col[2]); d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function blotches(ctx, w, h, count, seed, colors, minR, maxR, alpha) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, rad = minR + r() * (maxR - minR);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const col = colors[Math.floor(r() * colors.length)];
    g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

function cracks(ctx, w, h, seed, count, color = 'rgba(0,0,0,.45)', width = 1.3, len = 80) {
  const r = rng(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2;
    ctx.strokeStyle = color; ctx.lineWidth = width * (.5 + r());
    ctx.beginPath(); ctx.moveTo(x, y);
    const segs = 3 + Math.floor(r() * 7);
    for (let s = 0; s < segs; s++) {
      a += (r() - .5) * 1.1; const l = len * (.2 + r() * .3);
      x += Math.cos(a) * l; y += Math.sin(a) * l; ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function tileable(ctx, size, draw) {
  // Desenha 9 vezes (3x3) para manter a textura contínua nas bordas.
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    ctx.save(); ctx.translate(ox * size, oy * size); draw(); ctx.restore();
  }
}

function makeCanvasTex(canvas, { srgb = true, repeat = [1, 1], aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

// ───────────────────────── texturas base ─────────────────────────
function makeAsphalt() {
  const S = 512;
  const c = pixelTexture(S, (x, y, r) => {
    let v = 27 + r() * 23;
    if (r() > .985) v += 40 + r() * 70;
    const wave = Math.sin(x * .031) * 3 + Math.sin(y * .043 + x * .01) * 4;
    return [v + wave, v + 1 + wave, v + 4 + wave];
  });
  const ctx = c.getContext('2d');
  blotches(ctx, S, S, 20, 3, ['12,16,20', '60,68,72', '8,10,12'], 30, 110, .32);
  // agregado e marcas de pneu
  const r = rng(5);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(${120 + r() * 90},${120 + r() * 90},${120 + r() * 85},${.12 + r() * .3})`;
    const s = .5 + r() * 1.7; ctx.fillRect(r() * S, r() * S, s, s);
  }
  cracks(ctx, S, S, 19, 11, 'rgba(3,4,5,.65)', 1.6, 110);
  return makeCanvasTex(c);
}
function makeAsphaltBump() {
  const S = 256;
  const c = pixelTexture(S, (x, y, r) => { const v = 100 + r() * 80; return [v, v, v]; });
  const t = makeCanvasTex(c, { srgb: false }); return t;
}

function makeConcrete(seed, baseR, baseG, baseB, grime = 0) {
  const S = 512;
  const c = pixelTexture(S, (x, y, r) => {
    let v = r() * 34 - 17;
    const stain = Math.sin(x * .025 + y * .013) * 7;
    return [baseR + v + stain, baseG + v + stain, baseB + v + stain * .9];
  });
  const ctx = c.getContext('2d');
  blotches(ctx, S, S, 22, seed, ['12,16,14', '190,190,180', grime ? '48,64,44' : '70,60,48'], 25, 120, .26);
  // manchas verticais de escorrimento
  const r = rng(seed + 7);
  for (let i = 0; i < 26; i++) {
    const x = r() * S, w = 2 + r() * 12, h = 60 + r() * 260, y = r() * S * .6;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(10,14,12,.30)'); g.addColorStop(1, 'rgba(10,14,12,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  }
  // fôrmas de concretagem
  ctx.strokeStyle = 'rgba(8,10,10,.30)'; ctx.lineWidth = 3;
  tileable(ctx, S, () => { ctx.strokeRect(0, 0, S, S / 2); });
  cracks(ctx, S, S, seed + 3, 9, 'rgba(5,7,6,.5)', 1.2, 70);
  // buracos de tirar forma
  tileable(ctx, S, () => {
    ctx.fillStyle = 'rgba(8,10,9,.55)';
    for (const [x, y] of [[28, 28], [S - 28, 28], [28, S / 2 - 24], [S - 28, S / 2 - 24]]) ctx.beginPath(), ctx.arc(x, y, 3.2, 0, 7), ctx.fill();
  });
  return makeCanvasTex(c);
}

function makeConcreteBump(seed) {
  const S = 256;
  const c = pixelTexture(S, (x, y, r) => { const v = 110 + r() * 60; return [v, v, v]; });
  const ctx = c.getContext('2d'); cracks(ctx, S, S, seed + 2, 7, 'rgba(20,20,20,.8)', 1.5, 70);
  return makeCanvasTex(c, { srgb: false });
}

function makeTileFloor() {
  const S = 512, c = cv(S, S), ctx = c.getContext('2d');
  const r = rng(51);
  ctx.fillStyle = '#202725'; ctx.fillRect(0, 0, S, S);
  const n = 4, g = 5, ts = (S - g * (n + 1)) / n;
  for (let iy = 0; iy < n; iy++) for (let ix = 0; ix < n; ix++) {
    const x = g + ix * (ts + g), y = g + iy * (ts + g);
    const v = 76 + r() * 26, greenish = r() * 14;
    ctx.fillStyle = `rgb(${v - 8},${v + greenish - 4},${v - 4})`;
    ctx.fillRect(x, y, ts, ts);
    const gr = ctx.createLinearGradient(x, y, x + ts, y + ts);
    gr.addColorStop(0, 'rgba(230,238,228,.16)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = gr; ctx.fillRect(x, y, ts, ts);
    // sujeira nos cantos
    for (let k = 0; k < 3; k++) {
      const px = x + (r() > .5 ? r() * 14 : ts - r() * 14), py = y + (r() > .5 ? r() * 14 : ts - r() * 14);
      const rg = ctx.createRadialGradient(px, py, 0, px, py, 22 + r() * 22);
      rg.addColorStop(0, 'rgba(22,28,20,.35)'); rg.addColorStop(1, 'rgba(22,28,20,0)');
      ctx.fillStyle = rg; ctx.fillRect(px - 50, py - 50, 100, 100);
    }
    if (r() > .72) {
      ctx.strokeStyle = 'rgba(10,14,12,.45)'; ctx.lineWidth = 1.1; ctx.beginPath();
      let cx = x + r() * ts, cy = y + r() * ts; ctx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) { cx += (r() - .5) * 34; cy += 8 + r() * 22; ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
  }
  cracks(ctx, S, S, 52, 8, 'rgba(8,12,10,.5)', 1.3, 68);
  return makeCanvasTex(c);
}

function makeMetalPanel(base = 120) {
  const S = 512;
  const c = pixelTexture(S, (x, y, r) => {
    let v = base + r() * 26 - 13;
    if ((x % 256 < 2) || (y % 256 < 2)) v *= .45;
    return [v, v + 2, v + 4];
  });
  const ctx = c.getContext('2d'), r = rng(21);
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 256, 0); ctx.lineTo(i * 256, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * 256); ctx.lineTo(S, i * 256); ctx.stroke(); }
  // rebites
  for (let iy = 0; iy < 2; iy++) for (let ix = 0; ix < 2; ix++) {
    const ox = ix * 256, oy = iy * 256;
    for (const [dx, dy] of [[14, 14], [242, 14], [14, 242], [242, 242], [128, 12], [128, 244]]) {
      ctx.fillStyle = 'rgba(230,235,238,.3)'; ctx.beginPath(); ctx.arc(ox + dx, oy + dy, 3, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(ox + dx + .8, oy + dy + 1, 3.4, 0, 7); ctx.fill();
    }
  }
  blotches(ctx, S, S, 12, 22, ['15,20,18', '190,200,195'], 25, 90, .2);
  // riscos
  for (let i = 0; i < 34; i++) {
    ctx.strokeStyle = `rgba(${r() > .5 ? '225,230,235' : '0,0,0'},${.08 + r() * .22})`; ctx.lineWidth = .6 + r();
    const x = r() * S, y = r() * S, l = 15 + r() * 80, a = -.25 + r() * .5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  return makeCanvasTex(c);
}

function makeHazard() {
  const S = 128, c = cv(S, S), ctx = c.getContext('2d');
  ctx.fillStyle = '#d6a41c'; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#0e0f10';
  for (let i = -S; i < S * 2; i += 44) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 22, 0); ctx.lineTo(i + 22 + S, S); ctx.lineTo(i + S, S); ctx.closePath(); ctx.fill(); }
  const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = makeCanvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function makeFlesh(seed = 61, base = [146, 92, 82]) {
  const S = 384;
  const c = pixelTexture(S, (x, y, r) => {
    let v = r() * 34 - 17;
    if (r() > .994) return [70, 25, 28];
    return [base[0] + v, base[1] + v * .72, base[2] + v * .66];
  });
  const ctx = c.getContext('2d');
  blotches(ctx, S, S, 26, seed, ['60,20,26', '205,150,135', '92,32,36', '130,40,42'], 12, 70, .33);
  const r = rng(seed + 4);
  // veias
  tileable(ctx, S, () => {
    for (let i = 0; i < 14; i++) {
      let x = r() * S, y = r() * S, a = r() * 6.28;
      ctx.strokeStyle = `rgba(${58 + r() * 25},${8 + r() * 12},${14 + r() * 12},${.35 + r() * .3})`;
      ctx.lineWidth = .7 + r() * 1.8; ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        a += (r() - .5) * 1.2; x += Math.cos(a) * 18; y += Math.sin(a) * 18; ctx.lineTo(x, y);
        if (r() > .6) { const bx = x + (r() - .5) * 20, by = y + (r() - .5) * 20; ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.moveTo(x, y); }
      }
      ctx.stroke();
    }
  });
  // poros e feridas
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(${45 + r() * 25},${10 + r() * 12},${14 + r() * 12},${.25 + r() * .35})`;
    ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 1 + r() * 4, .7 + r() * 2.4, r() * 3, 0, 7); ctx.fill();
  }
  return makeCanvasTex(c);
}

function makeFabric(seed = 4) {
  const S = 128, c = pixelTexture(S, (x, y, r) => {
    const w = ((x + y) % 4 === 0) ? -10 : 0; const v = 105 + r() * 20 + w; return [v, v, v];
  });
  return makeCanvasTex(c, { srgb: false });
}

function makeHazard2() { return makeHazard(); }

// ───────────────────────── placas e letreiros ─────────────────────────
function makeSign(w, h, draw) {
  const c = cv(w, h), ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
  return { tex, mat, aspect: w / h, canvas: c };
}

function drawVeuMark(ctx, x, y, s, color = '#e8e4d9') {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = s * .07; ctx.lineJoin = 'miter';
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * .9, s * .7); ctx.lineTo(-s * .9, s * .7); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -s * .35); ctx.lineTo(s * .34, s * .28); ctx.lineTo(-s * .34, s * .28); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function makeSigns() {
  const S = {};
  S.veuLogo = makeSign(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    drawVeuMark(ctx, 100, 118, 74, '#f0ece2');
    ctx.fillStyle = '#f2eee5'; ctx.font = '400 218px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText('VÉU', 205, 116);
    ctx.fillStyle = '#d9252b'; ctx.fillRect(558, 40, 8, 154);
    ctx.fillStyle = '#b8b5ad'; ctx.font = '600 34px "Barlow Condensed", Arial, sans-serif';
    ctx.fillText('PESQUISA BIOLÓGICA', 590, 86); ctx.fillText('CONTENÇÃO NÍVEL 5', 590, 128);
    ctx.fillStyle = '#777873'; ctx.font = '24px "Share Tech Mono", monospace'; ctx.fillText('UNIDADE 07 // SUBSOLO', 590, 168);
  });
  S.veuLogoRed = makeSign(768, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); drawVeuMark(ctx, 82, 122, 60, '#d9252b');
    ctx.fillStyle = '#d9252b'; ctx.font = '400 190px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('VÉU', 160, 124);
    ctx.fillStyle = '#a9a59a'; ctx.font = '600 30px "Barlow Condensed", Arial'; ctx.fillText('PROTOCOLO CARNIÇAL', 162, 218);
  });
  S.containment = makeSign(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0b0f10'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#c12025'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#d9252b'; ctx.fillRect(8, 8, 24, h - 16);
    ctx.fillStyle = '#e9e4d8'; ctx.font = '400 150px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('CONTENÇÃO', 66, 108);
    ctx.fillStyle = '#d9252b'; ctx.font = '600 38px "Barlow Condensed", Arial'; ctx.fillText('SETOR 07  //  ACESSO RESTRITO  //  RISCO BIOLÓGICO', 70, 204);
  });
  S.danger = makeSign(768, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d6a41c'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#0d0e0f';
    for (let i = -h; i < w + h; i += 92) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 38, 0); ctx.lineTo(i + 38 - h * .55, h); ctx.lineTo(i - h * .55, h); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#d6a41c'; ctx.fillRect(22, 22, w - 44, h - 44); ctx.fillStyle = '#0d0e0f'; ctx.fillRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = '#f0e8d2'; ctx.font = '400 108px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillText('PERIGO  //  AGENTES BIOLÓGICOS', w / 2, h / 2 + 4);
  });
  S.labA = makeSign(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#101614'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#7fd04a'; ctx.fillRect(0, 0, 14, h);
    ctx.fillStyle = '#d7e8c8'; ctx.font = '400 100px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('LABORATÓRIO A', 34, 64);
    ctx.fillStyle = '#73936a'; ctx.font = '26px "Share Tech Mono", monospace'; ctx.fillText('AMOSTRA // NÚCLEO ALFA', 36, 128);
  });
  S.labB = makeSign(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#101614'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#e0a12e'; ctx.fillRect(0, 0, 14, h);
    ctx.fillStyle = '#e8dec8'; ctx.font = '400 100px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('LABORATÓRIO B', 34, 64);
    ctx.fillStyle = '#a39169'; ctx.font = '26px "Share Tech Mono", monospace'; ctx.fillText('AMOSTRA // NÚCLEO BETA', 36, 128);
  });
  S.exit = makeSign(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0b1710'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#6be06d'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = '#83ef83'; ctx.font = '400 108px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('EXTRAÇÃO  →', 34, 82);
  });
  S.noEntry = makeSign(640, 300, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(-.06); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(126,12,16,.9)'; ctx.font = '400 170px "Bebas Neue", Impact, sans-serif';
    ctx.shadowColor = 'rgba(80,0,0,.8)'; ctx.shadowBlur = 8; ctx.fillText('NÃO ENTRE', 0, -8);
    // escorridos
    const r = rng(9); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(126,12,16,.75)'; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = -w * .4 + r() * w * .8, y = 12 + r() * 44, l = 20 + r() * 90; ctx.lineWidth = 3 + r() * 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 8, y + l); ctx.stroke(); }
    ctx.restore();
  });
  S.them = makeSign(760, 220, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(132,16,18,.9)';
    ctx.font = '400 104px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('ELES OUVEM VOCÊS', 26, 78);
    ctx.font = '600 34px "Barlow Condensed", Arial'; ctx.fillStyle = 'rgba(155,26,26,.8)'; ctx.fillText('— não confie nas luzes —', 250, 166);
  });
  S.hand = makeSign(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = 'rgba(150,22,22,.82)'; ctx.font = '400 88px "Bebas Neue", Impact, sans-serif'; ctx.fillText('CARNIÇAL', 14, 86);
  });
  S.zone = makeSign(512, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#a9b3ad'; ctx.font = '600 52px "Barlow Condensed", Arial'; ctx.textBaseline = 'middle'; ctx.fillText('SUBSOLO 07  //  ACESSO CONTROLADO', 6, 50);
  });
  S.warning = makeSign(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#0e1314'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#d2a025'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#e4bd4d'; ctx.font = '600 34px "Barlow Condensed", Arial'; ctx.textBaseline = 'middle';
    ctx.fillText('⚠  ÁREA DE QUARENTENA', 24, 42); ctx.fillStyle = '#a49a7a'; ctx.font = '24px "Share Tech Mono", monospace'; ctx.fillText('NÃO ALIMENTE OS ESPÉCIMES', 24, 88);
  });
  S.core = makeSign(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0a1311'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#62f2a0'; ctx.fillRect(0, 140, w, 20);
    ctx.fillStyle = '#c8f8de'; ctx.font = '400 86px "Bebas Neue", Impact, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('NÚCLEO DE PESQUISA', 24, 62);
    ctx.fillStyle = '#6f9c8a'; ctx.font = '25px "Share Tech Mono", monospace'; ctx.fillText('VÉU // MATERIAL GENÉTICO CLASSE 5', 26, 120);
  });
  return S;
}

// ───────────────────────── texturas de efeito ─────────────────────────
function makeGlowTex() {
  const S = 128, c = cv(S, S), ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeFogTex() {
  const S = 256, c = cv(S, S), ctx = c.getContext('2d');
  const r = rng(77);
  for (let i = 0; i < 22; i++) {
    const x = S * .5 + (r() - .5) * 110, y = S * .5 + (r() - .5) * 80, rad = 35 + r() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }
  // recorta suavemente as bordas
  const img = ctx.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x / S - .5) * 2, dy = (y / S - .5) * 2, f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    d[(y * S + x) * 4 + 3] *= Math.min(1, f * 2.1);
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeSmokeTex() {
  const S = 128, c = cv(S, S), ctx = c.getContext('2d'), r = rng(17);
  for (let i = 0; i < 16; i++) {
    const x = S / 2 + (r() - .5) * 52, y = S / 2 + (r() - .5) * 52, rad = 22 + r() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeBloodSplat(seed, sparse = false) {
  const S = 256, c = cv(S, S), ctx = c.getContext('2d'), r = rng(seed);
  const cx = S / 2, cy = S / 2;
  const col = () => `rgba(${78 + Math.floor(r() * 48)},${4 + Math.floor(r() * 9)},${8 + Math.floor(r() * 9)},${.7 + r() * .25})`;
  // poça central
  const blobN = sparse ? 5 : 13;
  for (let i = 0; i < blobN; i++) {
    const a = r() * 6.28, d = r() * (sparse ? 34 : 44), rad = (sparse ? 12 : 18) + r() * (sparse ? 32 : 42);
    ctx.fillStyle = col(); ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rad * (.7 + r() * .7), rad * (.6 + r() * .5), r() * 3, 0, 7); ctx.fill();
  }
  // respingos
  const drops = sparse ? 20 : 62;
  for (let i = 0; i < drops; i++) {
    const a = r() * 6.28, d = 36 + Math.pow(r(), .7) * 84, s = .8 + Math.pow(r(), 3) * 5.5;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    ctx.fillStyle = col(); ctx.beginPath(); ctx.ellipse(x, y, s * (1 + r() * 1.6), s, a, 0, 7); ctx.fill();
    if (r() > .72) { // escorrido
      ctx.strokeStyle = `rgba(88,8,10,${.4 + r() * .35})`; ctx.lineWidth = 1 + r() * 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (8 + r() * 22), y + Math.sin(a) * (8 + r() * 22)); ctx.stroke();
    }
  }
  // brilho úmido
  const g = ctx.createRadialGradient(cx - 14, cy - 16, 2, cx - 10, cy - 12, 55);
  g.addColorStop(0, 'rgba(255,120,110,.20)'); g.addColorStop(1, 'rgba(255,80,80,0)');
  ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function makeScreenSplatter() {
  const W = 960, H = 600, c = cv(W, H), ctx = c.getContext('2d'), r = rng(301);
  // manchas grandes nas bordas, centro limpo
  for (let i = 0; i < 28; i++) {
    const edge = Math.floor(r() * 4); let x, y;
    if (edge === 0) { x = r() * W * .3; y = r() * H; }
    else if (edge === 1) { x = W - r() * W * .3; y = r() * H; }
    else if (edge === 2) { x = r() * W; y = r() * H * .25; }
    else { x = r() * W; y = H - r() * H * .25; }
    const rad = 20 + r() * 70, n = 5 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, d = r() * rad;
      ctx.fillStyle = `rgba(${112 + r() * 42},${4 + r() * 10},${8 + r() * 10},${.45 + r() * .45})`;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, rad * (.25 + r() * .4), rad * (.18 + r() * .3), r() * 3, 0, 7); ctx.fill();
    }
    for (let k = 0; k < 12; k++) {
      const a = Math.atan2(y - H / 2, x - W / 2) + (r() - .5) * 1.5, d = rad + r() * 110, s = 1 + r() * 6;
      ctx.fillStyle = `rgba(125,8,12,${.45 + r() * .5})`; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, 7); ctx.fill();
      if (r() > .6) { ctx.strokeStyle = `rgba(105,6,10,${.35 + r() * .3})`; ctx.lineWidth = 1 + r() * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (d + 60), y + Math.sin(a) * (d + 60)); ctx.stroke(); }
    }
  }
  return c.toDataURL('image/jpeg', .84);
}

function makeMarkerTex(color = '#ffb233', kind = 'diamond') {
  const S = 128, c = cv(S, S), ctx = c.getContext('2d');
  ctx.translate(S / 2, S / 2); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 7; ctx.lineJoin = 'miter';
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  ctx.rotate(Math.PI / 4); ctx.strokeRect(-30, -30, 60, 60);
  ctx.shadowBlur = 0; ctx.fillRect(-13, -13, 26, 26);
  if (kind === 'boss') { ctx.rotate(-Math.PI / 4); ctx.strokeStyle = '#ff3a2e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeIndicatorTex(kind = 'alert') {
  const S = 128, c = cv(S, S), ctx = c.getContext('2d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  if (kind === 'alert') {
    ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 18; ctx.fillStyle = '#ff3b34'; ctx.font = '900 108px "Bebas Neue", Impact, sans-serif'; ctx.fillText('!', S / 2, S / 2 + 4);
  } else if (kind === 'search') {
    ctx.shadowColor = '#ffc94a'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffd25e'; ctx.font = '900 96px "Bebas Neue", Impact, sans-serif'; ctx.fillText('?', S / 2, S / 2 + 6);
  } else {
    ctx.shadowColor = '#ff3b34'; ctx.shadowBlur = 16; ctx.fillStyle = '#ff3b34';
    ctx.beginPath(); ctx.moveTo(S / 2, 20); ctx.lineTo(108, 104); ctx.lineTo(20, 104); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#160506'; ctx.font = '900 70px "Bebas Neue", Impact, sans-serif'; ctx.fillText('!', S / 2, 80);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeLabelTex(text, color = '#d9252b') {
  const c = cv(256, 64), ctx = c.getContext('2d');
  ctx.font = '700 40px "Bebas Neue", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fillStyle = '#fff'; ctx.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ───────────────────────── criação dos materiais ─────────────────────────
export function createMaterials(renderer) {
  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const std = (map, o = {}) => new THREE.MeshStandardMaterial({ map, ...o });
  const asphaltMap = makeAsphalt(), asphaltBump = makeAsphaltBump();
  const concreteC = makeConcrete(11, 82, 86, 84, 0), concreteDarkC = makeConcrete(13, 50, 56, 56, 1), concreteGreenC = makeConcrete(17, 56, 64, 55, 1);
  const concreteBump = makeConcreteBump(11), concreteDarkBump = makeConcreteBump(13);
  const tileMap = makeTileFloor();
  const metalMap = makeMetalPanel(122), hazardMap = makeHazard();
  const fleshMap = makeFlesh(61), fleshDarkMap = makeFlesh(63, [106, 64, 60]);
  const fabricMap = makeFabric(4);

  const M = {};
  // Piso / paredes
  M.asphalt = std(asphaltMap, { bumpMap: asphaltBump, bumpScale: .045, color: 0xc8d0dc, roughness: .36, metalness: .25, envMapIntensity: .85 });
  M.tileFloor = std(tileMap, { bumpMap: concreteBump, bumpScale: .02, color: 0xd2d9df, roughness: .34, metalness: .22, envMapIntensity: .8 });
  M.concrete = std(concreteC, { bumpMap: concreteBump, bumpScale: .055, color: 0xb5bcc0, roughness: .86, metalness: .02 });
  M.concreteDark = std(concreteDarkC, { bumpMap: concreteDarkBump, bumpScale: .06, color: 0xa8afb4, roughness: .88, metalness: .03 });
  M.concreteGreen = std(concreteGreenC, { bumpMap: concreteDarkBump, bumpScale: .06, color: 0xaab4aa, roughness: .82, metalness: .04 });
  M.ceiling = std(concreteDarkC, { bumpMap: concreteDarkBump, bumpScale: .05, color: 0x687078, roughness: .9 });
  M.wetConcrete = std(concreteC, { bumpMap: concreteBump, bumpScale: .05, color: 0x87949c, roughness: .25, metalness: .5, envMapIntensity: 1.1 });
  M.puddle = new THREE.MeshStandardMaterial({ color: 0x0a1016, roughness: .04, metalness: .92, envMapIntensity: 1.5, transparent: true, opacity: .82 });
  M.puddleGreen = new THREE.MeshStandardMaterial({ color: 0x0b2116, roughness: .06, metalness: .85, envMapIntensity: 1.4, transparent: true, opacity: .8 });
  // Metais
  M.metalPanel = std(metalMap, { color: 0x50666b, roughness: .5, metalness: .72, envMapIntensity: .9 });
  M.metalMaroon = std(metalMap, { color: 0x7a3b38, roughness: .55, metalness: .62, envMapIntensity: .8 });
  M.metalTeal = std(metalMap, { color: 0x3e6e70, roughness: .52, metalness: .65, envMapIntensity: .85 });
  M.metalTan = std(metalMap, { color: 0x8a7a5e, roughness: .6, metalness: .55, envMapIntensity: .7 });
  M.metalRust = std(metalMap, { color: 0x8f5d3c, roughness: .82, metalness: .35 });
  M.grate = std(metalMap, { color: 0x3a4146, roughness: .48, metalness: .85 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x8d959c, roughness: .27, metalness: .95, envMapIntensity: 1.1 });
  M.steelDark = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: .36, metalness: .9, envMapIntensity: 1.0 });
  M.blackMetal = new THREE.MeshStandardMaterial({ color: 0x101317, roughness: .42, metalness: .82, envMapIntensity: .9 });
  M.pipe = new THREE.MeshStandardMaterial({ color: 0x394349, roughness: .5, metalness: .8 });
  M.hazard = std(hazardMap, { roughness: .58, metalness: .3 });
  M.yellowPaint = new THREE.MeshStandardMaterial({ color: 0xc99a1e, roughness: .6, metalness: .25 });
  M.redPaint = new THREE.MeshStandardMaterial({ color: 0x9c1c1c, roughness: .55, metalness: .3 });
  M.greenPaint = new THREE.MeshStandardMaterial({ color: 0x2d5a3a, roughness: .6, metalness: .25 });
  M.whitePaint = new THREE.MeshStandardMaterial({ color: 0xc9cbc3, roughness: .62, metalness: .12 });
  M.rubber = new THREE.MeshStandardMaterial({ color: 0x0d0f11, roughness: .92, metalness: .02 });
  M.wood = std(fabricMap, { color: 0x6b472c, roughness: .72, metalness: .02 });
  M.woodDark = std(fabricMap, { color: 0x3d2a1c, roughness: .74, metalness: .02 });
  M.plastic = new THREE.MeshStandardMaterial({ color: 0x222a2c, roughness: .68, metalness: .08 });
  M.tarp = std(fabricMap, { color: 0x414a3e, roughness: .94, metalness: 0 });
  M.sandbag = std(fabricMap, { color: 0x7a6b52, roughness: .96, metalness: 0 });
  M.cardboard = std(fabricMap, { color: 0x6f5b3f, roughness: .95, metalness: 0 });
  M.oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f4a37, roughness: .78, metalness: .15 });
  M.whiteCeramic = new THREE.MeshStandardMaterial({ color: 0xbfc4ba, roughness: .35, metalness: .05 });
  // Emissivos (bloom)
  const em = (color, intensity, o = {}) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: .4, toneMapped: true, ...o });
  M.emissiveRed = em(0xff2018, 5.5);
  M.emissiveOrange = em(0xff7b20, 4.8);
  M.emissiveWarm = em(0xffdfae, 3.6);
  M.emissiveWhite = em(0xd8efff, 4.2);
  M.emissiveGreen = em(0x6dff3e, 4.2);
  M.emissiveCyan = em(0x35f0ff, 4.2);
  M.emissiveYellow = em(0xffc23a, 4.0);
  M.screen = em(0x57c7b8, 2.2, { color: 0x0a1818, roughness: .25 });
  M.screenRed = em(0xff3a2e, 2.8, { color: 0x1a0808, roughness: .25 });
  // Vidro e orgânicos
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x8fd9e0, roughness: .08, metalness: .1, transmission: 0, transparent: true, opacity: .22, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
  M.glassGreen = new THREE.MeshPhysicalMaterial({ color: 0x7fe06c, roughness: .1, metalness: .05, transparent: true, opacity: .3, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false });
  M.glassDark = new THREE.MeshStandardMaterial({ color: 0x0c1a1a, roughness: .12, metalness: .6, transparent: true, opacity: .55 });
  M.slime = new THREE.MeshStandardMaterial({ color: 0x3c9a2e, emissive: 0x54e03a, emissiveIntensity: 1.25, roughness: .22, metalness: .05, transparent: true, opacity: .82 });
  M.flesh = std(fleshMap, { color: 0xd8b8ad, roughness: .42, metalness: .02, emissive: 0x240607, emissiveIntensity: .55, envMapIntensity: .6 });
  M.fleshDark = std(fleshDarkMap, { color: 0xc2a59c, roughness: .38, metalness: .03, emissive: 0x200405, emissiveIntensity: .6, envMapIntensity: .6 });
  M.gore = new THREE.MeshStandardMaterial({ color: 0x5e1418, roughness: .32, metalness: .02, emissive: 0x160203, emissiveIntensity: .6 });
  M.bone = new THREE.MeshStandardMaterial({ color: 0xc8bd9f, roughness: .62, metalness: .02 });
  M.cloth = std(fabricMap, { color: 0x2c3536, roughness: .93, metalness: .02 });
  M.clothOlive = std(fabricMap, { color: 0x3d4436, roughness: .93, metalness: .02 });
  M.clothBlack = std(fabricMap, { color: 0x13171b, roughness: .9, metalness: .04 });
  M.clothTan = std(fabricMap, { color: 0x776b54, roughness: .93, metalness: .02 });
  M.armor = new THREE.MeshStandardMaterial({ color: 0x232a2c, roughness: .55, metalness: .35 });
  M.coat = new THREE.MeshStandardMaterial({ color: 0x0d1116, roughness: .82, metalness: .08, side: THREE.DoubleSide });
  M.skin = new THREE.MeshStandardMaterial({ color: 0xa98570, roughness: .68, metalness: 0 });
  M.skinPale = new THREE.MeshStandardMaterial({ color: 0xa9b6a4, roughness: .72, metalness: 0 });

  // Armas (chaves usadas pelo construtor)
  M.black = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: .4, metalness: .78, envMapIntensity: .95 });
  M.gunmetal = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: .32, metalness: .9, envMapIntensity: 1.05 });
  M.steel_dark = new THREE.MeshStandardMaterial({ color: 0x25292d, roughness: .36, metalness: .92, envMapIntensity: 1.0 });
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xc9cdd0, roughness: .16, metalness: 1.0, envMapIntensity: 1.3 });
  M.polymer = new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: .78, metalness: .08 });
  M.tan = new THREE.MeshStandardMaterial({ color: 0x9a845f, roughness: .68, metalness: .12 });
  M.olive = new THREE.MeshStandardMaterial({ color: 0x465238, roughness: .7, metalness: .15 });
  M.plum = new THREE.MeshStandardMaterial({ color: 0x4d2b36, roughness: .55, metalness: .22 });
  M.red_metal = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: .38, metalness: .62 });
  M.wood_grip = std(fabricMap, { color: 0x5c351e, roughness: .68, metalness: .03 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xb69145, roughness: .24, metalness: 1.0 });
  M.lensBlue = new THREE.MeshStandardMaterial({ color: 0x18324a, roughness: .05, metalness: .8, emissive: 0x1b6fa0, emissiveIntensity: .9 });
  M.lensRed = new THREE.MeshStandardMaterial({ color: 0x3a0a0a, roughness: .08, metalness: .7, emissive: 0xff241c, emissiveIntensity: 2.2 });
  M.glowCyan = em(0x32e6ff, 4.2);
  M.glowGreen = em(0x74ff46, 4.2);
  M.glowOrange = em(0xff7a1c, 4.4);
  M.glowRed = em(0xff261c, 4.2);
  M.leather = new THREE.MeshStandardMaterial({ color: 0x2c2019, roughness: .7, metalness: .05 });
  M.gold = new THREE.MeshStandardMaterial({ color: 0xc59a3d, roughness: .25, metalness: 1.0, envMapIntensity: 1.2 });
  M.white = new THREE.MeshStandardMaterial({ color: 0xd8d8d2, roughness: .5, metalness: .15 });

  // texturas auxiliares para efeitos
  const tex = {
    asphalt: asphaltMap, concrete: concreteC, tile: tileMap, metal: metalMap, flesh: fleshMap,
  };
  const sprites = {
    glow: makeGlowTex(), fog: makeFogTex(), smoke: makeSmokeTex(),
    markerAmber: makeMarkerTex('#ffb233'), markerGreen: makeMarkerTex('#7dff67'), markerRed: makeMarkerTex('#ff3b30', 'boss'),
    markAlert: makeIndicatorTex('alert'), markSearch: makeIndicatorTex('search'), markDanger: makeIndicatorTex('danger'),
    splatterURL: makeScreenSplatter(),
    bloodSplats: [makeBloodSplat(101), makeBloodSplat(202), makeBloodSplat(303), makeBloodSplat(404, true)],
  };
  const signs = makeSigns();
  return { M, tex, sprites, signs, aniso };
}

export { rng, cv, clamp };
