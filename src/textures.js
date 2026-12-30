import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  return c;
}

function toTexture(canvas, { repeat, srgb = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.anisotropy = anisotropy;
  return tex;
}

function speckle(ctx, w, h, rng, count, colors, minR = 0.5, maxR = 2.5) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
    const r = minR + rng() * (maxR - minR);
    ctx.globalAlpha = 0.25 + rng() * 0.55;
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, r, r * (0.4 + rng()), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function makeAsphaltTexture() {
  const rng = mulberry32(1337);
  const c = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#171a1d';
    ctx.fillRect(0, 0, w, h);
    // Wet sheen patches
    for (let i = 0; i < 30; i++) {
      const g = ctx.createRadialGradient(rng() * w, rng() * h, 5, rng() * w, rng() * h, 60 + rng() * 90);
      g.addColorStop(0, 'rgba(70,82,92,0.18)');
      g.addColorStop(1, 'rgba(70,82,92,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    speckle(ctx, w, h, rng, 4200, ['#2f353b', '#0b0d0f', '#3d444a', '#1e2226'], 0.4, 2.2);
    // Cracks
    ctx.strokeStyle = 'rgba(4,5,6,0.85)';
    for (let i = 0; i < 16; i++) {
      let x = rng() * w;
      let y = rng() * h;
      ctx.lineWidth = 0.7 + rng() * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 8; j++) {
        x += (rng() - 0.5) * 46;
        y += (rng() - 0.5) * 46;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Oil / grime streaks
    for (let i = 0; i < 18; i++) {
      const g = ctx.createLinearGradient(0, rng() * h, 0, rng() * h + 80);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rng() * w, rng() * h, 20 + rng() * 90, 60 + rng() * 90);
    }
  });
  return toTexture(c, { repeat: [7, 10] });
}

export function makeConcreteTexture() {
  const rng = mulberry32(4242);
  const c = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3b3e3f';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rng, 1800, ['#55595a', '#292c2d', '#484c4c', '#1f2223', '#656866'], 0.5, 3.2);
    ctx.strokeStyle = 'rgba(12,13,14,0.7)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x <= w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const g = ctx.createRadialGradient(rng() * w, rng() * h, 2, rng() * w, rng() * h, 30 + rng() * 40);
      g.addColorStop(0, 'rgba(0,0,0,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  });
  return toTexture(c, { repeat: [3, 9] });
}

const FACADE_PALETTES = [
  ['#1b2228', '#090d12', '#d8ae68'],
  ['#29231f', '#0c0908', '#e3b772'],
  ['#20201e', '#0a0c0c', '#c5d1d8'],
  ['#1c2524', '#080d0c', '#d8b06c'],
  ['#2a1d1b', '#100908', '#e6bd7e'],
];

export function makeFacadeMaterial(seed) {
  const rng = mulberry32(seed);
  const palette = FACADE_PALETTES[Math.floor(rng() * FACADE_PALETTES.length)];
  const map = makeCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = palette[0];
    ctx.fillRect(0, 0, w, h);
    // Brick / masonry texture
    const rows = 64;
    for (let r = 0; r < rows; r++) {
      const y = (r / rows) * h;
      ctx.fillStyle = r % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, w, h / rows);
      for (let x = (r % 2) * 16; x < w; x += 32) {
        ctx.fillStyle = `rgba(0,0,0,${0.04 + rng() * 0.08})`;
        ctx.fillRect(x, y, 1.5, h / rows);
      }
    }
    speckle(ctx, w, h, rng, 500, ['#000', '#fff', '#3a2a20'], 0.5, 3);
    // Stains running down from sills and roof
    for (let i = 0; i < 14; i++) {
      const x = rng() * w;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      const top = rng() * h * 0.6;
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.3, 'rgba(0,0,0,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, top, 4 + rng() * 12, 120 + rng() * 180);
    }
    // Windows
    const cols = 4, wrows = 7;
    const cw = w / cols;
    const rh = 430 / wrows;
    for (let r = 0; r < wrows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 15;
        const y = 44 + r * rh + 8;
        const ww = cw - 30;
        const wh = rh - 22;
        const lit = rng() < 0.16;
        ctx.fillStyle = '#0a0b0d';
        ctx.fillRect(x - 4, y - 4, ww + 8, wh + 8);
        if (lit) {
          const g = ctx.createLinearGradient(0, y, 0, y + wh);
          g.addColorStop(0, palette[2]);
          g.addColorStop(0.55, '#9a743d');
          g.addColorStop(1, '#2d2115');
          ctx.fillStyle = g;
          ctx.fillRect(x, y, ww, wh);
          if (rng() < 0.45) {
            ctx.fillStyle = 'rgba(20,15,10,0.65)';
            ctx.fillRect(x, y, ww, wh * (0.25 + rng() * 0.4));
          }
        } else {
          const g = ctx.createLinearGradient(x, y, x + ww, y + wh);
          g.addColorStop(0, '#101b24');
          g.addColorStop(0.5, '#24323d');
          g.addColorStop(1, '#070a0d');
          ctx.fillStyle = g;
          ctx.fillRect(x, y, ww, wh);
        }
        // Sill
        ctx.fillStyle = 'rgba(150,150,140,0.35)';
        ctx.fillRect(x - 6, y + wh + 3, ww + 12, 3);
        // Frame mullions
        ctx.fillStyle = '#060708';
        ctx.fillRect(x + ww / 2 - 1, y, 2, wh);
        ctx.fillRect(x, y + wh * 0.45, ww, 2);
      }
    }
    // Ground floor band
    ctx.fillStyle = '#111517';
    ctx.fillRect(0, 446, w, 66);
    ctx.fillStyle = 'rgba(190,170,120,0.22)';
    ctx.fillRect(0, 446, w, 3);
  });
  const tex = toTexture(map);
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.34,
    roughness: 0.88,
    metalness: 0.05,
  });
}

// Small deterministic pixel grunge used for clothing and skin
function grungeCanvas(baseHex, seed, type) {
  const rng = mulberry32(seed);
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255), bg = Math.round(base.g * 255), bb = Math.round(base.b * 255);
  return makeCanvas(256, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() - 0.5) * (type === 'skin' ? 26 : 18);
      d[i] = Math.max(0, Math.min(255, br + n));
      d[i + 1] = Math.max(0, Math.min(255, bg + n));
      d[i + 2] = Math.max(0, Math.min(255, bb + n * 0.8));
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    if (type === 'cloth') {
      // Woven texture
      ctx.globalAlpha = 0.06;
      ctx.strokeStyle = '#000';
      for (let y = 0; y < h; y += 4) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.strokeStyle = '#fff';
      for (let x = 0; x < w; x += 4) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Grime
      for (let i = 0; i < 16; i++) {
        const g = ctx.createRadialGradient(rng() * w, rng() * h, 2, rng() * w, rng() * h, 20 + rng() * 45);
        g.addColorStop(0, 'rgba(10,8,6,0.35)');
        g.addColorStop(1, 'rgba(10,8,6,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      // Stitched seams
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(w, 52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 200); ctx.lineTo(w, 196); ctx.stroke();
    } else {
      // Mottled dead skin
      for (let i = 0; i < 22; i++) {
        const g = ctx.createRadialGradient(rng() * w, rng() * h, 1, rng() * w, rng() * h, 10 + rng() * 30);
        g.addColorStop(0, rng() < 0.5 ? 'rgba(58,20,24,0.35)' : 'rgba(35,40,35,0.3)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      // Dark veins
      ctx.strokeStyle = 'rgba(40,20,30,0.45)';
      for (let i = 0; i < 14; i++) {
        let x = rng() * w, y = rng() * h;
        ctx.lineWidth = 0.7 + rng();
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (rng() - 0.5) * 36; y += (rng() - 0.5) * 36;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    // Blood staining
    const blots = type === 'skin' ? 9 : 7;
    for (let i = 0; i < blots; i++) {
      const x = rng() * w, y = rng() * h, r = 8 + rng() * (type === 'skin' ? 40 : 55);
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(92,6,8,0.9)');
      g.addColorStop(0.55, 'rgba(68,4,6,0.55)');
      g.addColorStop(1, 'rgba(40,2,3,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.4 + rng() * 0.7), rng() * 3, 0, Math.PI * 2);
      ctx.fill();
      // Drip tails
      if (rng() < 0.6) {
        ctx.fillStyle = 'rgba(72,5,7,0.5)';
        ctx.fillRect(x - 1.5, y, 3 + rng() * 2, r * (1 + rng() * 1.8));
      }
    }
  });
}

export function makeClothTexture(baseHex, seed) {
  const tex = toTexture(grungeCanvas(baseHex, seed, 'cloth'));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeSkinTexture(baseHex, seed) {
  const tex = toTexture(grungeCanvas(baseHex, seed, 'skin'));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeBloodPoolTexture() {
  const rng = mulberry32(9090);
  const c = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    // Main pool with irregular lobed edge
    for (let i = 0; i < 30; i++) {
      const a = rng() * Math.PI * 2;
      const dist = rng() * 62;
      const rx = 28 + rng() * 42;
      const ry = rx * (0.55 + rng() * 0.5);
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist * 0.82;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
      g.addColorStop(0, 'rgba(92,5,7,0.92)');
      g.addColorStop(0.65, 'rgba(66,3,5,0.82)');
      g.addColorStop(0.92, 'rgba(38,2,3,0.45)');
      g.addColorStop(1, 'rgba(30,1,2,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // Darker clotting center
    const g2 = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78);
    g2.addColorStop(0, 'rgba(24,1,2,0.65)');
    g2.addColorStop(0.6, 'rgba(50,3,4,0.35)');
    g2.addColorStop(1, 'rgba(40,2,3,0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.fill();
    // Satellite droplets
    for (let i = 0; i < 28; i++) {
      const a = rng() * Math.PI * 2;
      const d = 70 + rng() * 46;
      ctx.fillStyle = 'rgba(70,4,6,0.75)';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + rng() * 7, 2 + rng() * 5, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Drag streaks
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2;
      ctx.strokeStyle = 'rgba(58,3,5,0.5)';
      ctx.lineWidth = 5 + rng() * 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * (80 + rng() * 38), cy + Math.sin(a) * (80 + rng() * 38));
      ctx.stroke();
    }
  });
  const tex = toTexture(c, { anisotropy: 4 });
  return tex;
}

export function makeMistTexture() {
  const c = makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return toTexture(c, { anisotropy: 1 });
}

export function makeFlashTexture() {
  const c = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    // Hot core
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 104);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.16, 'rgba(255,232,150,0.95)');
    g.addColorStop(0.42, 'rgba(255,150,40,0.6)');
    g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 106, 0, Math.PI * 2); ctx.fill();
    // Star rays
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const len = i % 2 ? 64 + Math.random() * 24 : 106 + Math.random() * 20;
      const grd = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grd.addColorStop(0, 'rgba(255,240,190,0.95)');
      grd.addColorStop(1, 'rgba(255,110,20,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a + 0.16) * 10, Math.sin(a + 0.16) * 10);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a - 0.16) * 10, Math.sin(a - 0.16) * 10);
      ctx.closePath();
      ctx.fill();
    }
  });
  return toTexture(c, { anisotropy: 1 });
}

export function makeSignTexture(text, color, seed = 1) {
  const rng = mulberry32(seed);
  const c = makeCanvas(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#090b0c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.font = '900 48px "Arial Black", Impact, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillText(text, w / 2, h / 2 + 2);
    // Dead pixels / flicker grime
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.25 + rng() * 0.4})`;
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 8, 1);
    }
  });
  return toTexture(c, { anisotropy: 4 });
}

export function makePoliceSideTexture() {
  const c = makeCanvas(512, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(10,12,15,0.92)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e6e7e2';
    ctx.font = '900 74px "Arial Black", Impact, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', w / 2, h / 2 + 4);
  });
  return toTexture(c, { anisotropy: 4 });
}

export function makeStripeTexture() {
  const c = makeCanvas(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d8a21d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#141414';
    for (let x = -64; x < w + 64; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x + 64, h);
      ctx.lineTo(x + 32, h);
      ctx.closePath();
      ctx.fill();
    }
    // Grime
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 24; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 2 + Math.random() * 8);
  });
  return toTexture(c, { repeat: [2, 1] });
}
