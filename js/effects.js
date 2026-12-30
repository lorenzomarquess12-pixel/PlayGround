// Efeitos visuais: partículas (sangue, faíscas, fogo, fumaça), traçantes, gibs, decalques, estilhaços, chuva e luzes pulsantes.
import * as THREE from 'three';

const VS = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
uniform float uScale; varying vec3 vColor; varying float vAlpha;
void main() {
  vColor = aColor; vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (uScale / max(0.12, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform sampler2D uMap; varying vec3 vColor; varying float vAlpha;
void main() {
  vec4 t = texture2D(uMap, gl_PointCoord);
  float a = t.a * vAlpha;
  if (a < 0.012) discard;
  gl_FragColor = vec4(vColor * t.rgb, a);
}`;

function makeTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeEffectsTextures() {
  const glow = makeTex(64, 64, (x, w) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
  });
  const drop = makeTex(64, 64, (x) => {
    const g = x.createRadialGradient(28, 28, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.92)'); g.addColorStop(.82, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(32, 32, 27, 24, .6, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(46, 18, 9, 6, .5, 0, 7); x.fill();
  });
  const smoke = makeTex(128, 128, (x) => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 18; i++) {
      const px = 64 + (r() - .5) * 56, py = 64 + (r() - .5) * 56, rad = 22 + r() * 34;
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
  });
  const muzzle = makeTex(128, 128, (x) => {
    x.translate(64, 64); x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 62);
    g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(.18, 'rgba(255,214,140,.9)'); g.addColorStop(.5, 'rgba(255,130,40,.32)'); g.addColorStop(1, 'rgba(255,80,10,0)');
    x.fillStyle = g; for (let i = 0; i < 5; i++) {
      x.save(); x.rotate(i / 5 * Math.PI + .3); x.beginPath();
      x.moveTo(0, -8); x.lineTo(58 - i * 4, 0); x.lineTo(0, 8); x.closePath(); x.fillStyle = 'rgba(255,220,150,.8)'; x.fill(); x.restore();
    }
    x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fillStyle = g; x.fill();
  });
  const hole = makeTex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(4,4,5,.95)'); g.addColorStop(.35, 'rgba(10,10,12,.8)'); g.addColorStop(.62, 'rgba(30,28,26,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  return { glow, drop, smoke, muzzle, hole };
}

class ParticlePool {
  constructor(scene, map, max, additive, tex) {
    this.max = max; this.i = 0;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.base = new Float32Array(max);
    this.grow = new Float32Array(max); this.drag = new Float32Array(max); this.grav = new Float32Array(max); this.a0 = new Float32Array(max);
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map }, uScale: { value: 600 } }, vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 8;
    scene.add(this.points); this.geo = geo; this.texKey = tex;
  }
  spawn(x, y, z, vx, vy, vz, o) {
    const i = this.i; this.i = (i + 1) % this.max; const i3 = i * 3;
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z;
    this.vel[i3] = vx; this.vel[i3 + 1] = vy; this.vel[i3 + 2] = vz;
    const c = o.color || [1, 1, 1]; this.col[i3] = c[0]; this.col[i3 + 1] = c[1]; this.col[i3 + 2] = c[2];
    this.life[i] = this.maxLife[i] = o.life || 0.6; this.base[i] = this.size[i] = o.size || 0.1;
    this.alpha[i] = this.a0[i] = o.alpha ?? 1; this.grow[i] = o.grow || 0; this.drag[i] = o.drag || 0; this.grav[i] = o.grav ?? -9.8;
  }
  update(dt) {
    const { pos, vel, life, maxLife, alpha, size, base, grow, drag, grav, a0 } = this; const max = this.max;
    for (let i = 0; i < max; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt;
      const i3 = i * 3;
      if (life[i] <= 0) { alpha[i] = 0; pos[i3 + 1] = -999; continue; }
      const t = life[i] / maxLife[i];
      vel[i3 + 1] += grav[i] * dt;
      if (drag[i]) { const k = Math.max(0, 1 - drag[i] * dt); vel[i3] *= k; vel[i3 + 1] *= k; vel[i3 + 2] *= k; }
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
      if (pos[i3 + 1] < 0.035 && vel[i3 + 1] < 0 && grav[i] < 0) { pos[i3 + 1] = 0.035; vel[i3 + 1] *= -0.28; vel[i3] *= 0.55; vel[i3 + 2] *= 0.55; }
      alpha[i] = a0[i] * Math.min(1, t * 2.4);
      size[i] = base[i] * (1 + grow[i] * (1 - t));
    }
    const g = this.geo;
    g.attributes.position.needsUpdate = true; g.attributes.aAlpha.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aColor.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.alpha.fill(0); for (let i = 0; i < this.max; i++) this.pos[i * 3 + 1] = -999; this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aAlpha.needsUpdate = true; }
}

const COL = {
  blood: [0.52, 0.025, 0.035], bloodDark: [0.3, 0.012, 0.02], slime: [0.36, 0.95, 0.22],
  spark: [1.0, 0.72, 0.3], fire: [1.0, 0.46, 0.12], fireCore: [1.0, 0.86, 0.5],
  smoke: [0.34, 0.37, 0.4], dust: [0.5, 0.48, 0.44], steam: [0.65, 0.7, 0.72],
};

export class Effects {
  constructor(scene, camera, ctx, M, sprites) {
    this.scene = scene; this.camera = camera; this.M = M; this.sprites = sprites; this.ctx = ctx;
    this.tex = makeEffectsTextures(); this.uScale = 600; this.time = 0;
    this.blood = new ParticlePool(scene, this.tex.drop, 340, false, 'drop');
    this.sparks = new ParticlePool(scene, this.tex.glow, 300, true, 'glow');
    this.fire = new ParticlePool(scene, this.tex.glow, 320, true, 'glow');
    this.smoke = new ParticlePool(scene, this.tex.smoke, 240, false, 'smoke');
    this.slime = new ParticlePool(scene, this.tex.glow, 200, false, 'glow');
    this.pools = [this.blood, this.sparks, this.fire, this.smoke, this.slime];

    // Traçantes
    this.tracers = [];
    const tg = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const m = new THREE.Mesh(tg, mat); m.visible = false; m.frustumCulled = false; m.renderOrder = 9; scene.add(m);
      this.tracers.push({ mesh: m, life: 0, max: 0.06 });
    }
    this.tracerIdx = 0;
    // Clarões (sprites)
    this.flashes = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.tex.muzzle, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat); sp.visible = false; sp.renderOrder = 9; scene.add(sp);
      this.flashes.push({ sp, life: 0, max: 0.06, size: 1 });
    }
    this.flashIdx = 0;
    // Buracos de bala
    this.holes = []; this.holeIdx = 0;
    const hg = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 52; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: this.tex.hole, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      const m = new THREE.Mesh(hg, mat); m.visible = false; scene.add(m);
      this.holes.push({ mesh: m, life: 0 });
    }
    // Manchas de sangue em paredes
    this.wallSplats = []; this.wallIdx = 0; this.wallSplatCount = 16;
    // Poças de sangue no piso
    this.floorSplats = []; this.floorIdx = 0; this.floorSplatCount = 26;
    const fol = sprites.bloodSplats.map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    for (let i = 0; i < this.floorSplatCount; i++) {
      const mat = fol[i % fol.length].clone();
      const m = new THREE.Mesh(hg, mat); m.visible = false; m.renderOrder = 3;
      scene.add(m); this.floorSplats.push({ mesh: m, mat, grow: 0, target: 1, age: 0, life: 0, maxLife: 45, opacity: 0.9 });
    }
    // Gibs
    this.gibs = []; this.gibIdx = 0; this.gibCount = 46;
    const gibGeos = [new THREE.SphereGeometry(0.09, 6, 5), new THREE.BoxGeometry(0.14, 0.09, 0.11), new THREE.OctahedronGeometry(0.09, 0), new THREE.CylinderGeometry(0.035, 0.045, 0.2, 5)];
    const gibMats = [M.gore, M.fleshDark, M.gore, M.flesh, M.bone, M.gore];
    for (let i = 0; i < this.gibCount; i++) {
      const m = new THREE.Mesh(gibGeos[i % gibGeos.length], gibMats[i % gibMats.length]); m.visible = false; m.castShadow = false; scene.add(m);
      this.gibs.push({ mesh: m, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, life: 0, base: 1, active: false, floor: 0.05 });
    }
    // Estilhaços de fumaça / ondas de choque
    this.rings = [];
    const rg = new THREE.RingGeometry(0.72, 1.0, 48);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const m = new THREE.Mesh(rg, mat); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
      this.rings.push({ mesh: m, mat, life: 0, max: 0.5, r0: 0.5, r1: 6, color: new THREE.Color(0xffc890) });
    }
    this.ringIdx = 0;
    // Luzes pulsantes
    this.lights = [];
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffaa66, 0, 24, 2); scene.add(l); this.lights.push({ light: l, life: 0, max: 0.25, peak: 0 }); }
    this.lightIdx = 0;
    // Chuva (apenas pátio externo)
    const N = 850; this.rainN = N;
    this.rainPos = new Float32Array(N * 6); this.rainSeed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const x = -21 + Math.random() * 42, z = 16.7 + Math.random() * 35.6, y = Math.random() * 14, sp = 20 + Math.random() * 12;
      this.rainSeed[i * 4] = x; this.rainSeed[i * 4 + 1] = y; this.rainSeed[i * 4 + 2] = z; this.rainSeed[i * 4 + 3] = sp;
    }
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0x9fb8cc, transparent: true, opacity: 0.3, depthWrite: false, fog: true });
    this.rain = new THREE.LineSegments(rainGeo, this.rainMat); this.rain.frustumCulled = false; this.rain.renderOrder = 7; scene.add(this.rain);
    for (let i = 0; i < 16; i++) this._makeWallSplat();
    this._writeRain(0);
  }

  _makeWallSplat() {
    const sprites = this.sprites, hg = this.holes[0].mesh.geometry;
    const mat = new THREE.MeshBasicMaterial({ map: sprites.bloodSplats[this.wallSplats.length % 3], transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const m = new THREE.Mesh(hg, mat); m.visible = false; m.renderOrder = 3; this.scene.add(m);
    this.wallSplats.push({ mesh: m, mat, life: 0 });
  }

  _writeRain(dt) {
    const p = this.rainPos, s = this.rainSeed, N = this.rainN, slant = 0.9, len = 0.55;
    for (let i = 0; i < N; i++) {
      let y = s[i * 4 + 1] - s[i * 4 + 3] * dt; if (y < 0) y += 14; s[i * 4 + 1] = y;
      const x = s[i * 4] + (14 - y) * 0.035 * slant, z = s[i * 4 + 2], i6 = i * 6;
      p[i6] = x; p[i6 + 1] = y; p[i6 + 2] = z;
      p[i6 + 3] = x + len * 0.035 * slant; p[i6 + 4] = y + len; p[i6 + 5] = z;
    }
    this.rain.geometry.attributes.position.needsUpdate = true;
  }
  setRainCount(n) { this.rainN = Math.min(n, this.rainSeed.length / 4); this.rain.geometry.setDrawRange(0, this.rainN * 2); }

  // ───────────── partículas ─────────────
  spawnBlood(pos, dir, count = 10, power = 1) {
    const d = dir || { x: 0, y: 1, z: 0 };
    for (let i = 0; i < count; i++) {
      const s = (2.2 + Math.random() * 5) * power, r = () => (Math.random() - 0.5) * 2.6 * power;
      this.blood.spawn(pos.x + (Math.random() - .5) * .12, pos.y + (Math.random() - .5) * .12, pos.z + (Math.random() - .5) * .12,
        d.x * s + r(), d.y * s * .5 + Math.random() * 2.4 * power, d.z * s + r(),
        { life: 0.45 + Math.random() * 0.65, size: 0.06 + Math.random() * 0.09, color: Math.random() < .3 ? COL.bloodDark : COL.blood, grav: -11, drag: 0.6 });
    }
    for (let i = 0; i < Math.ceil(count / 4); i++) {
      this.blood.spawn(pos.x, pos.y, pos.z, d.x * 1.2 + (Math.random() - .5) * 1.4, 0.5 + Math.random(), d.z * 1.2 + (Math.random() - .5) * 1.4,
        { life: 0.5 + Math.random() * 0.4, size: 0.24 + Math.random() * 0.2, color: COL.bloodDark, grav: -0.7, drag: 2.2, grow: 1.4, alpha: 0.42 });
    }
  }
  spawnSlime(pos, dir, count = 8, power = 1) {
    const d = dir || { x: 0, y: 1, z: 0 };
    for (let i = 0; i < count; i++) {
      const s = (1.5 + Math.random() * 3) * power;
      this.slime.spawn(pos.x, pos.y, pos.z, d.x * s + (Math.random() - .5) * 2.2, d.y * s * .4 + Math.random() * 2, d.z * s + (Math.random() - .5) * 2.2,
        { life: 0.5 + Math.random() * 0.5, size: 0.07 + Math.random() * 0.08, color: COL.slime, grav: -9, drag: 0.5, alpha: 0.9 });
    }
  }
  spawnSparks(pos, normal, count = 8, color = COL.spark, power = 1) {
    const n = normal || { x: 0, y: 1, z: 0 };
    for (let i = 0; i < count; i++) {
      const s = (2 + Math.random() * 6) * power;
      this.sparks.spawn(pos.x, pos.y, pos.z, n.x * s * .7 + (Math.random() - .5) * 4 * power, n.y * s * .7 + Math.random() * 3 * power, n.z * s * .7 + (Math.random() - .5) * 4 * power,
        { life: 0.22 + Math.random() * 0.35, size: 0.035 + Math.random() * 0.05, color, grav: -13, drag: 1.0 });
    }
  }
  spawnSmoke(pos, count = 4, color = COL.smoke, power = 1, size = 0.3) {
    for (let i = 0; i < count; i++) {
      this.smoke.spawn(pos.x + (Math.random() - .5) * .2 * power, pos.y + Math.random() * .2, pos.z + (Math.random() - .5) * .2 * power,
        (Math.random() - .5) * 1.2 * power, 0.5 + Math.random() * 1.2 * power, (Math.random() - .5) * 1.2 * power,
        { life: 0.7 + Math.random() * 0.9, size: size * (0.7 + Math.random() * .7), color, grav: 0.35, drag: 1.4, grow: 2.2, alpha: 0.34 });
    }
  }
  spawnDust(pos, count = 3, color = COL.dust) { this.spawnSmoke(pos, count, color, 0.8, 0.22); }
  spawnFire(pos, vel, size = 0.16, life = 0.42, core = false) {
    this.fire.spawn(pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, { life: life * (0.7 + Math.random() * .5), size: size * (0.7 + Math.random() * .6), color: core || Math.random() < .3 ? COL.fireCore : COL.fire, grav: 1.6, drag: 1.6, grow: 1.8, alpha: 0.85 });
  }

  // ───────────── projéteis / rastros / flashes ─────────────
  tracer(from, to, color = 0xffd890, width = 0.014, life = 0.055) {
    const t = this.tracers[this.tracerIdx]; this.tracerIdx = (this.tracerIdx + 1) % this.tracers.length;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, len = Math.hypot(dx, dy, dz);
    if (len < 0.2) return;
    t.mesh.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    t.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    t.mesh.scale.set(width, len, width); t.mesh.material.color.setHex(color); t.mesh.material.opacity = 0.95;
    t.mesh.visible = true; t.life = t.max = life;
  }
  flash(pos, size = 0.5, color = 0xffd9a0, life = 0.06) {
    const f = this.flashes[this.flashIdx]; this.flashIdx = (this.flashIdx + 1) % this.flashes.length;
    f.sp.position.set(pos.x, pos.y, pos.z); f.sp.scale.setScalar(size); f.sp.material.color.setHex(color);
    f.sp.material.rotation = Math.random() * 6.28; f.sp.material.opacity = 1; f.sp.visible = true; f.life = f.max = life; f.size = size;
  }
  pulse(pos, color = 0xffaa66, intensity = 60, distance = 16, dur = 0.22) {
    const l = this.lights[this.lightIdx]; this.lightIdx = (this.lightIdx + 1) % this.lights.length;
    l.light.position.set(pos.x, pos.y, pos.z); l.light.color.setHex(color); l.light.distance = distance; l.light.intensity = intensity;
    l.peak = intensity; l.life = l.max = dur;
  }
  shockwave(pos, r0 = 0.5, r1 = 6, color = 0xffc890, life = 0.45) {
    const r = this.rings[this.ringIdx]; this.ringIdx = (this.ringIdx + 1) % this.rings.length;
    r.mesh.position.set(pos.x, 0.09 + (pos.y || 0), pos.z); r.mesh.scale.setScalar(r0); r.mat.color.setHex(color); r.mat.opacity = 0.75;
    r.mesh.visible = true; r.life = r.max = life; r.r0 = r0; r.r1 = r1;
  }

  // ───────────── marcas / decalques ─────────────
  bulletHole(pos, normal) {
    const h = this.holes[this.holeIdx]; this.holeIdx = (this.holeIdx + 1) % this.holes.length;
    h.mesh.position.set(pos.x + normal.x * 0.012, pos.y + normal.y * 0.012, pos.z + normal.z * 0.012);
    h.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(normal.x, normal.y, normal.z));
    h.mesh.rotateZ(Math.random() * 6.28);
    const s = 0.08 + Math.random() * 0.1; h.mesh.scale.set(s, s, 1);
    h.mesh.material.opacity = 0.85; h.mesh.visible = true; h.life = 22;
  }
  wallBlood(pos, normal, size = 0.8) {
    const idx = this.wallIdx; this.wallIdx = (this.wallIdx + 1) % this.wallSplats.length;
    const w = this.wallSplats[idx];
    w.mesh.position.set(pos.x + normal.x * 0.02, pos.y + normal.y * 0.02, pos.z + normal.z * 0.02);
    w.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(normal.x, normal.y, normal.z));
    w.mesh.rotateZ(Math.random() * 6.28);
    w.mesh.scale.set(size, size * (0.75 + Math.random() * .5), 1); w.mat.opacity = 0.9; w.mesh.visible = true; w.life = 60;
  }
  _floorY(x, z) { return z < 16.2 ? 0.075 : 0.04; }
  bloodPool(x, z, size = 1.7, opts = {}) {
    const f = this.floorSplats[this.floorIdx]; this.floorIdx = (this.floorIdx + 1) % this.floorSplats.length;
    const tex = this.sprites.bloodSplats[(opts.sparse ? 3 : (Math.random() * 3) | 0)];
    f.mat.map = tex; f.mat.needsUpdate = true; f.mat.opacity = 0;
    f.mesh.position.set(x, this._floorY(x, z) + (opts.y || 0), z);
    f.mesh.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
    f.mesh.scale.set(0.1, 0.1, 1); f.mesh.visible = true;
    f.grow = 0; f.target = size; f.age = 0; f.life = 0; f.maxLife = opts.life || 55; f.opacity = opts.opacity ?? 0.92; f.stretch = opts.stretch || (0.8 + Math.random() * .4);
    f.mesh.rotation.z = Math.random() * 6.28;
  }
  decalSplat(pos, normal, kind = 'wall') { if (kind === 'wall') this.wallBlood(pos, normal, 0.6 + Math.random() * 0.5); else this.bloodPool(pos.x, pos.z, 1.1 + Math.random()); }

  // ───────────── gibs / estilhaços ─────────────
  spawnGib(pos, dir, power = 1, kind = 'flesh') {
    const g = this.gibs[this.gibIdx]; this.gibIdx = (this.gibIdx + 1) % this.gibs.length;
    g.mesh.visible = true; g.active = true;
    g.mesh.position.set(pos.x + (Math.random() - .5) * .3, pos.y + (Math.random() - .5) * .3, pos.z + (Math.random() - .5) * .3);
    g.vx = dir.x * (1.5 + Math.random() * 3) * power + (Math.random() - .5) * 4.2 * power;
    g.vy = 1.6 + Math.random() * 3.4 * power; g.vz = dir.z * (1.5 + Math.random() * 3) * power + (Math.random() - .5) * 4.2 * power;
    g.rx = (Math.random() - .5) * 12; g.ry = (Math.random() - .5) * 12; g.rz = (Math.random() - .5) * 12;
    g.base = 0.7 + Math.random() * 1.2; g.mesh.scale.setScalar(g.base);
    g.life = 7 + Math.random() * 4; g.floor = Math.max(0.05, this._floorY(pos.x, pos.z) - 0.03);
    if (kind === 'slime') g.mesh.material = Math.random() < .5 ? this.M.slime : this.M.fleshDark;
    else if (kind === 'bone') g.mesh.material = this.M.bone;
    else g.mesh.material = Math.random() < .5 ? this.M.gore : (Math.random() < .6 ? this.M.fleshDark : this.M.flesh);
  }
  spawnGore(pos, dir, count = 6, power = 1, kind = 'flesh') {
    this.spawnBlood(pos, dir, Math.round(16 * power), power);
    for (let i = 0; i < count; i++) this.spawnGib(pos, dir, power, kind);
  }
  spawnShell(pos, right, forward) {
    // usa um gib reservado? pool próprio simples de 12 cápsulas
    if (!this._shells) {
      this._shells = [];
      const geo = new THREE.CylinderGeometry(0.009, 0.011, 0.045, 6);
      for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(geo, this.M.brass); m.visible = false; this.scene.add(m); this._shells.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, active: false }); }
      this._shellIdx = 0;
    }
    const s = this._shells[this._shellIdx]; this._shellIdx = (this._shellIdx + 1) % this._shells.length;
    s.mesh.visible = true; s.active = true; s.mesh.position.copy(pos);
    s.vx = right.x * (1.2 + Math.random() * 1.2) + (Math.random() - .5) * .6; s.vy = 1.6 + Math.random() * 1.1; s.vz = right.z * (1.2 + Math.random() * 1.2) + (Math.random() - .5) * .6;
    s.life = 1.3 + Math.random() * .5; s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  }

  // ───────────── explosões ─────────────
  explosion(pos, radius = 6) {
    const p = new THREE.Vector3(pos.x, Math.max(0.25, pos.y), pos.z);
    const k = radius / 6;
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * 6.28, e = Math.random() * 1.2, s = (2 + Math.random() * 7) * k;
      this.fire.spawn(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * s, 0.6 + Math.random() * 4.5 * k, Math.sin(a) * Math.cos(e) * s,
        { life: 0.35 + Math.random() * 0.55, size: (0.3 + Math.random() * 0.42) * k, color: Math.random() < .35 ? COL.fireCore : COL.fire, grav: 2.2, drag: 2.4, grow: 2.2, alpha: 0.95 });
    }
    this.spawnSparks(p, { x: 0, y: 1, z: 0 }, 34, COL.spark, 1.7 * k);
    this.spawnSmoke(p, 22, [0.18, 0.18, 0.2], 1.7 * k, 0.55 * k);
    this.spawnSmoke(p, 8, COL.dust, 1.1 * k, 0.4 * k);
    this.flash(p, 3.2 * k, 0xffc070, 0.12);
    this.pulse(p, 0xff9a4a, 150 * k, 22 * k, 0.4);
    this.shockwave({ x: p.x, y: 0, z: p.z }, 0.6, radius * 1.15, 0xffb060, 0.48);
  }

  // ───────────── atualização ─────────────
  update(dt) {
    this.time += dt;
    const sc = this.uScale;
    for (const p of this.pools) { p.mat.uniforms.uScale.value = sc; p.update(dt); }
    for (const t of this.tracers) {
      if (t.life > 0) { t.life -= dt; t.mesh.material.opacity = Math.max(0, t.life / t.max) * 0.95; if (t.life <= 0) t.mesh.visible = false; }
    }
    for (const f of this.flashes) {
      if (f.life > 0) { f.life -= dt; const k = Math.max(0, f.life / f.max); f.sp.material.opacity = k; f.sp.scale.setScalar(f.size * (1.2 - k * 0.4)); if (f.life <= 0) f.sp.visible = false; }
    }
    for (const h of this.holes) {
      if (h.life > 0) { h.life -= dt; if (h.life < 2) h.mesh.material.opacity = Math.max(0, h.life / 2) * 0.85; if (h.life <= 0) h.mesh.visible = false; }
    }
    for (const w of this.wallSplats) { if (w.life > 0) { w.life -= dt; if (w.life <= 0) w.mesh.visible = false; } }
    for (const f of this.floorSplats) {
      if (!f.mesh.visible) continue;
      f.age += dt;
      if (f.age < 0.9) { const k = 1 - Math.pow(1 - f.age / 0.9, 3); const s = 0.1 + (f.target - 0.1) * k; f.mesh.scale.set(s, s * f.stretch, 1); f.mat.opacity = f.opacity * Math.min(1, k * 1.6); }
      else f.mat.opacity = f.opacity;
      f.life += dt;
      const left = f.maxLife - f.life;
      if (left < 6) { f.mat.opacity = f.opacity * Math.max(0, left / 6); }
      if (left <= 0) f.mesh.visible = false;
    }
    for (const g of this.gibs) {
      if (!g.active) continue;
      g.life -= dt;
      if (g.life <= 0) { g.active = false; g.mesh.visible = false; continue; }
      g.vy -= 15 * dt; g.mesh.position.x += g.vx * dt; g.mesh.position.y += g.vy * dt; g.mesh.position.z += g.vz * dt;
      if (g.mesh.position.y < g.floor) { g.mesh.position.y = g.floor; g.vy *= -0.32; g.vx *= 0.55; g.vz *= 0.55; g.rx *= 0.5; g.rz *= 0.5; if (Math.abs(g.vy) < 0.5) g.vy = 0; }
      g.mesh.rotation.x += g.rx * dt; g.mesh.rotation.y += g.ry * dt; g.mesh.rotation.z += g.rz * dt;
      const fade = Math.min(1, g.life / 1.6); g.mesh.scale.setScalar(g.base * fade);
    }
    if (this._shells) for (const s of this._shells) {
      if (!s.active) continue; s.life -= dt; if (s.life <= 0) { s.active = false; s.mesh.visible = false; continue; }
      s.vy -= 13 * dt; s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
      if (s.mesh.position.y < 0.05) { s.mesh.position.y = 0.05; s.vy = Math.abs(s.vy) > 1.5 ? -s.vy * 0.35 : 0; s.vx *= 0.5; s.vz *= 0.5; }
      s.mesh.rotation.x += 9 * dt; s.mesh.rotation.z += 6 * dt;
    }
    for (const r of this.rings) {
      if (r.life > 0) { r.life -= dt; const k = 1 - Math.max(0, r.life / r.max); r.mesh.scale.setScalar(r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 2))); r.mat.opacity = 0.75 * (1 - k); if (r.life <= 0) r.mesh.visible = false; }
    }
    for (const l of this.lights) {
      if (l.life > 0) { l.life -= dt; const k = Math.max(0, l.life / l.max); l.light.intensity = l.peak * k * k; if (l.life <= 0) l.light.intensity = 0; }
    }
    this._writeRain(dt);
  }

  clear() {
    for (const p of this.pools) p.clear();
    for (const t of this.tracers) { t.life = 0; t.mesh.visible = false; }
    for (const f of this.flashes) { f.life = 0; f.sp.visible = false; }
    for (const h of this.holes) { h.life = 0; h.mesh.visible = false; }
    for (const w of this.wallSplats) { w.life = 0; w.mesh.visible = false; }
    for (const f of this.floorSplats) { f.mesh.visible = false; f.life = f.maxLife; }
    for (const g of this.gibs) { g.active = false; g.life = 0; g.mesh.visible = false; }
    if (this._shells) for (const s of this._shells) { s.active = false; s.life = 0; s.mesh.visible = false; }
    for (const r of this.rings) { r.life = 0; r.mesh.visible = false; }
    for (const l of this.lights) { l.life = 0; l.light.intensity = 0; }
  }
}
