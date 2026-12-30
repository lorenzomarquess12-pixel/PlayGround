// Modelos procedurais dos inimigos (soldados, aberrações e o chefe CARNIÇAL), montados por partes animáveis.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);

class PB {
  constructor() { this.map = new Map(); }
  _push(part, key, g) { let m = this.map.get(part); if (!m) { m = new Map(); this.map.set(part, m); } let a = m.get(key); if (!a) { a = []; m.set(key, a); } a.push(g); }
  _t(part, key, g, x, y, z, rx = 0, ry = 0, rz = 0) {
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(1, 1, 1);
    g.applyMatrix4(_m.compose(_p, _q, _s)); this._push(part, key, g);
  }
  box(part, key, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) { this._t(part, key, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  sph(part, key, r, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, seg = 9) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)); g.scale(sx, sy, sz); this._t(part, key, g, x, y, z, rx, ry, rz);
  }
  cyl(part, key, rt, rb, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 8) { this._t(part, key, new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz); }
  cone(part, key, r, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 7) { this._t(part, key, new THREE.ConeGeometry(r, h, seg), x, y, z, rx, ry, rz); }
  torus(part, key, R, tube, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) { this._t(part, key, new THREE.TorusGeometry(R, tube, 6, 14, arc), x, y, z, rx, ry, rz); }
  // Cilindro cônico entre dois pontos do espaço do personagem
  limb(part, key, r1, r2, a, b, seg = 7) {
    const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
    const d = vb.clone().sub(va), len = d.length(); d.normalize();
    const g = new THREE.CylinderGeometry(r2, r1, len, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
    const mid = va.add(vb).multiplyScalar(0.5);
    g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
    this._push(part, key, g);
  }
  tube(part, key, pts, r, seg = 20, radial = 6) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    this._push(part, key, new THREE.TubeGeometry(curve, seg, r, radial, false));
  }
  build(M, pivots) {
    const root = new THREE.Group(), parts = {};
    for (const [pname, matMap] of this.map) {
      const pv = pivots[pname] || [0, 0, 0];
      const grp = new THREE.Group(); grp.name = 'part_' + pname; grp.position.set(pv[0], pv[1], pv[2]);
      for (const [key, geos] of matMap) {
        let merged;
        try { merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0]; } catch (e) { merged = geos[0]; }
        if (!merged) continue;
        merged.translate(-pv[0], -pv[1], -pv[2]);
        const mesh = new THREE.Mesh(merged, M[key] || M.cloth);
        mesh.castShadow = false; mesh.receiveShadow = false;
        grp.add(mesh);
        if (geos.length > 1) geos.forEach(g => { if (g !== merged) g.dispose(); });
      }
      root.add(grp); parts[pname] = grp;
    }
    return { root, parts };
  }
}

// ───────────────────────────── Soldados VÉU ─────────────────────────────
function buildSoldier(M, heavy) {
  const P = new PB(), s = heavy ? 1.1 : 1;
  const piv = { torso: [0, 0.98 * s, 0], head: [0, 1.56 * s, 0.02], armR: [0.30 * s, 1.43 * s, 0], armL: [-0.30 * s, 1.43 * s, 0], legR: [0.12 * s, 0.95 * s, 0], legL: [-0.12 * s, 0.95 * s, 0] };
  const x = v => v * s, y = v => v * s, z = v => v * s;
  // pernas
  for (const [part, side] of [['legR', 1], ['legL', -1]]) {
    const hx = side * 0.12 * s;
    P.limb(part, heavy ? 'clothBlack' : 'clothOlive', 0.105 * s, 0.085 * s, [hx, y(0.92), 0], [hx, y(0.53), 0.025 * s], 8);
    P.limb(part, heavy ? 'armor' : 'clothOlive', 0.085 * s, 0.07 * s, [hx, y(0.53), 0.025 * s], [hx, y(0.12), 0], 8);
    P.sph(part, 'armor', 0.095 * s, hx, y(0.53), 0.06 * s, 1, 0.9, 1.05, 0, 0, 0, 8); // joelheira
    P.box(part, 'clothBlack', 0.16 * s, 0.13 * s, 0.3 * s, hx, y(0.07), 0.055 * s);
    P.box(part, 'armor', 0.17 * s, 0.06 * s, 0.28 * s, hx, y(0.02), 0.06 * s);
    if (side > 0) { P.box(part, 'armor', 0.07 * s, 0.22 * s, 0.14 * s, hx + 0.11 * s, y(0.66), 0.02 * s); P.box(part, 'blackMetal', 0.06 * s, 0.16 * s, 0.07 * s, hx + 0.2 * s, y(0.62), 0.02 * s); }
  }
  // tronco
  P.box('torso', heavy ? 'clothBlack' : 'clothOlive', 0.36 * s, 0.22 * s, 0.23 * s, 0, y(1.0), 0); // quadril
  P.box('torso', 'armor', 0.38 * s, 0.1 * s, 0.26 * s, 0, y(1.08), 0); // cinto
  P.box('torso', 'blackMetal', 0.09 * s, 0.09 * s, 0.05 * s, 0.14 * s, y(1.08), 0.13 * s); // coldre
  P.box('torso', heavy ? 'clothBlack' : 'clothOlive', 0.44 * s, 0.5 * s, 0.26 * s, 0, y(1.32), 0);
  P.sph('torso', heavy ? 'clothBlack' : 'clothOlive', 0.26 * s, 0, y(1.47), 0, 1.02, 0.6, 0.72, 0, 0, 0, 9);
  P.box('torso', 'armor', (heavy ? 0.56 : 0.46) * s, 0.38 * s, 0.34 * s, 0, y(1.31), 0.01 * s); // colete
  P.box('torso', 'armor', 0.5 * s, 0.1 * s, 0.36 * s, 0, y(1.15), 0.01 * s);
  for (const px of [-0.15, -0.05, 0.05, 0.15]) P.box('torso', 'clothBlack', 0.085 * s, 0.14 * s, 0.07 * s, px * s, y(1.14), 0.19 * s); // bolsos
  P.box('torso', heavy ? 'armor' : 'clothBlack', 0.2 * s, 0.26 * s, 0.1 * s, -0.12 * s, y(1.34), -0.2 * s); // rádio/mochila
  P.cone('torso', 'blackMetal', 0.012 * s, 0.26 * s, -0.17 * s, y(1.56), -0.21 * s, 0, 0, 0.12, 5);
  P.box('torso', heavy ? 'emissiveRed' : 'redPaint', 0.1 * s, 0.07 * s, 0.02 * s, 0.13 * s, y(1.39), 0.185 * s); // patch vermelho
  P.box('torso', 'steelDark', 0.05 * s, 0.05 * s, 0.02 * s, 0.13 * s, y(1.39), 0.195 * s);
  // ombreiras
  for (const side of [-1, 1]) {
    P.sph('torso', 'armor', (heavy ? 0.17 : 0.12) * s, side * 0.32 * s, y(1.47), 0, 1.15, 0.8, 1.1, 0, 0, 0, 8);
    if (heavy) P.box('torso', 'armor', 0.16 * s, 0.26 * s, 0.3 * s, side * 0.39 * s, y(1.36), 0, 0, 0, side * 0.25);
  }
  // cabeça / capacete
  P.cyl('head', 'skinPale', 0.055 * s, 0.065 * s, 0.12 * s, 0, y(1.55), 0.01 * s, 0, 0, 0, 8);
  P.sph('head', 'skinPale', 0.115 * s, 0, y(1.68), 0.025 * s, 0.95, 1.05, 1, 0, 0, 0, 10);
  if (heavy) {
    P.sph('head', 'armor', 0.155 * s, 0, y(1.71), 0, 1.05, 1.02, 1.12, 0, 0, 0, 10); // capacete fechado
    P.box('head', 'blackMetal', 0.21 * s, 0.07 * s, 0.08 * s, 0, y(1.69), 0.135 * s); // viseira
    P.box('head', 'emissiveRed', 0.17 * s, 0.026 * s, 0.02 * s, 0, y(1.69), 0.178 * s); // fenda vermelha
    P.cyl('head', 'armor', 0.06 * s, 0.07 * s, 0.09 * s, 0, y(1.61), 0.125 * s, Math.PI / 2, 0, 0, 8); // filtro
    P.cyl('head', 'armor', 0.035 * s, 0.035 * s, 0.16 * s, 0.05 * s, y(1.61), 0.16 * s, Math.PI / 2, 0, 0, 6);
  } else {
    P.sph('head', 'armor', 0.142 * s, 0, y(1.735), -0.005 * s, 1.04, 0.8, 1.12, 0, 0, 0, 10); // capacete
    P.box('head', 'armor', 0.1 * s, 0.05 * s, 0.05 * s, 0, y(1.725), 0.125 * s); // suporte NVG
    P.cyl('head', 'blackMetal', 0.022 * s, 0.026 * s, 0.11 * s, 0.05 * s, y(1.77), 0.15 * s, Math.PI / 2, 0, 0, 6);
    P.box('head', 'glassDark', 0.19 * s, 0.055 * s, 0.05 * s, 0, y(1.685), 0.105 * s); // óculos
    P.box('head', 'emissiveRed', 0.035 * s, 0.02 * s, 0.02 * s, -0.052 * s, y(1.686), 0.133 * s);
    P.box('head', 'emissiveRed', 0.035 * s, 0.02 * s, 0.02 * s, 0.052 * s, y(1.686), 0.133 * s);
    P.cyl('head', 'armor', 0.052 * s, 0.062 * s, 0.085 * s, 0, y(1.615), 0.12 * s, Math.PI / 2.4, 0, 0, 8); // máscara de gás
    P.cyl('head', 'blackMetal', 0.03 * s, 0.03 * s, 0.05 * s, 0, y(1.585), 0.165 * s, Math.PI / 2.4, 0, 0, 6);
  }
  // braço direito + arma
  P.limb('armR', heavy ? 'clothBlack' : 'clothOlive', 0.088 * s, 0.075 * s, [0.31 * s, y(1.42), 0], [0.33 * s, y(1.22), 0.1 * s], 8);
  P.limb('armR', 'armor', 0.07 * s, 0.055 * s, [0.33 * s, y(1.22), 0.1 * s], [0.17 * s, y(1.2), 0.3 * s], 8);
  P.sph('armR', 'armor', 0.06 * s, 0.16 * s, y(1.2), 0.33 * s, 1, 1, 1, 0, 0, 0, 7);
  if (heavy) {
    // metralhadora pesada
    P.box('armR', 'gunmetal', 0.11 * s, 0.15 * s, 0.5 * s, 0.15 * s, y(1.24), 0.46 * s);
    P.box('armR', 'blackMetal', 0.09 * s, 0.1 * s, 0.3 * s, 0.2 * s, y(1.19), 0.24 * s);
    P.cyl('armR', 'steelDark', 0.055 * s, 0.055 * s, 0.62 * s, 0.15 * s, y(1.27), 0.9 * s, Math.PI / 2, 0, 0, 10);
    for (let i = 0; i < 3; i++) P.cyl('armR', 'blackMetal', 0.022 * s, 0.022 * s, 0.66 * s, 0.09 * s + i * 0.06 * s, y(1.27), 0.94 * s, Math.PI / 2, 0, 0, 7);
    P.box('armR', 'oliveMat', 0.26 * s, 0.3 * s, 0.36 * s, 0.15 * s, y(1.05), 0.44 * s); // caixa de munição
    P.box('armR', 'emissiveRed', 0.02 * s, 0.03 * s, 0.04 * s, 0.15 * s, y(1.34), 0.5 * s);
  } else {
    P.box('armR', 'gunmetal', 0.065 * s, 0.11 * s, 0.44 * s, 0.14 * s, y(1.25), 0.46 * s);
    P.box('armR', 'blackMetal', 0.055 * s, 0.07 * s, 0.28 * s, 0.14 * s, y(1.28), 0.78 * s);
    P.cyl('armR', 'steelDark', 0.021 * s, 0.021 * s, 0.24 * s, 0.14 * s, y(1.285), 1.03 * s, Math.PI / 2, 0, 0, 7);
    P.box('armR', 'blackMetal', 0.05 * s, 0.14 * s, 0.24 * s, 0.14 * s, y(1.21), 0.13 * s); // coronha
    P.box('armR', 'blackMetal', 0.045 * s, 0.2 * s, 0.085 * s, 0.14 * s, y(1.11), 0.47 * s, 0.22, 0, 0); // carregador
    P.box('armR', 'blackMetal', 0.04 * s, 0.05 * s, 0.05 * s, 0.14 * s, y(1.2), 0.34 * s, -0.3, 0, 0); // empunhadura
    P.box('armR', 'blackMetal', 0.075 * s, 0.06 * s, 0.18 * s, 0.14 * s, y(1.325), 0.48 * s); // red dot
    P.box('armR', 'lensRed', 0.045 * s, 0.04 * s, 0.012 * s, 0.14 * s, y(1.335), 0.58 * s);
    P.cyl('armR', 'blackMetal', 0.03 * s, 0.026 * s, 0.16 * s, 0.14 * s, y(1.285), 1.2 * s, Math.PI / 2, 0, 0, 7); // supressor
  }
  // braço esquerdo de apoio
  P.limb('armL', heavy ? 'clothBlack' : 'clothOlive', 0.088 * s, 0.075 * s, [-0.31 * s, y(1.42), 0], [-0.3 * s, y(1.24), 0.2 * s], 8);
  P.limb('armL', 'armor', 0.07 * s, 0.055 * s, [-0.3 * s, y(1.24), 0.2 * s], [-0.02 * s, y(1.22), 0.56 * s], 8);
  P.sph('armL', 'armor', 0.06 * s, 0.0, y(1.22), 0.58 * s, 1, 1, 1, 0, 0, 0, 7);

  const built = P.build(M, piv);
  built.root.name = heavy ? 'heavy' : 'soldier';
  return {
    root: built.root, parts: built.parts, height: heavy ? 2.02 : 1.82,
    muzzle: heavy ? { part: 'armR', local: [0.15 * s - 0.30 * s, 1.27 * s - 1.43 * s, 1.28 * s] } : { part: 'armR', local: [0.14 * s - 0.30 * s, 1.285 * s - 1.43 * s, 1.3 * s] },
    flashSize: heavy ? 1.05 : 0.62,
  };
}

// ───────────────────────────── Rastejante ─────────────────────────────
function buildCrawler(M) {
  const P = new PB();
  const piv = { body: [0, 0.5, 0], head: [0, 0.55, 0.55], tail: [0, 0.48, -0.58], legFL: [-0.34, 0.5, 0.4], legFR: [0.34, 0.5, 0.4], legBL: [-0.32, 0.48, -0.38], legBR: [0.32, 0.48, -0.38] };
  // tronco
  P.sph('body', 'fleshDark', 0.5, 0, 0.52, 0, 0.62, 0.46, 1.05, 0, 0, 0, 12);
  P.sph('body', 'flesh', 0.34, 0, 0.44, 0.34, 0.7, 0.62, 0.95, 0, 0, 0, 9);
  P.sph('body', 'gore', 0.3, 0, 0.42, -0.08, 1.15, 0.32, 0.85, 0, 0, 0, 9);
  for (let i = 0; i < 6; i++) {
    const z = 0.34 - i * 0.17, r = 0.3 - Math.abs(i - 2.5) * 0.03;
    P.torus('body', 'bone', r, 0.028, 0, 0.62 + Math.sin(i * 1.3) * 0.035, z, 0, 0, 0, Math.PI * 0.82);
    P.cone('body', 'bone', 0.035, 0.16, 0, 0.82 + Math.sin(i * 1.1) * 0.03, z, -0.5, 0, 0, 5);
  }
  P.sph('body', 'fleshDark', 0.2, -0.26, 0.6, 0.1, 1, 0.8, 1.2, 0, 0, 0, 8);
  P.sph('body', 'fleshDark', 0.2, 0.26, 0.6, -0.05, 1, 0.8, 1.2, 0, 0, 0, 8);
  // cabeça
  P.limb('head', 'fleshDark', 0.18, 0.2, [0, 0.54, 0.38], [0, 0.58, 0.7], 9);
  P.sph('head', 'skinPale', 0.21, 0, 0.6, 0.76, 0.92, 0.82, 1.15, 0, 0, 0, 10);
  P.box('head', 'gore', 0.2, 0.08, 0.24, 0, 0.47, 0.82); // mandíbula
  P.box('head', 'gore', 0.12, 0.045, 0.2, 0, 0.5, 0.88);
  for (const sx of [-0.075, 0, 0.075]) { P.cone('head', 'bone', 0.016, 0.09, sx, 0.525, 0.95, Math.PI, 0, 0, 5); P.cone('head', 'bone', 0.014, 0.075, sx, 0.435, 0.94, 0.15, 0, 0, 5); }
  P.sph('head', 'emissiveYellow', 0.032, -0.085, 0.65, 0.9, 1, 1, 1, 0, 0, 0, 7);
  P.sph('head', 'emissiveYellow', 0.032, 0.085, 0.65, 0.9, 1, 1, 1, 0, 0, 0, 7);
  P.sph('head', 'gore', 0.05, 0, 0.62, 0.94, 1.2, 0.5, 0.8, 0, 0, 0, 6);
  // patas
  const legs = [['legFL', -0.34, 0.42, 0.56], ['legFR', 0.34, 0.42, 0.56], ['legBL', -0.32, -0.38, 0.44], ['legBR', 0.32, -0.38, 0.44]];
  for (const [part, sx, z0, kneeOut] of legs) {
    P.limb(part, 'fleshDark', 0.085, 0.06, [sx, 0.5, z0], [sx * 1.85, 0.34, z0 + (z0 > 0 ? 0.12 : -0.1)], 7);
    P.limb(part, 'fleshDark', 0.06, 0.035, [sx * 1.85, 0.34, z0 + (z0 > 0 ? 0.12 : -0.1)], [sx * 2.05, 0.03, z0 + (z0 > 0 ? 0.22 : -0.16)], 7);
    P.sph(part, 'bone', 0.055, sx * 1.85, 0.34, z0 + (z0 > 0 ? 0.12 : -0.1), 1, 1, 1, 0, 0, 0, 6);
    for (let k = -1; k <= 1; k++) P.cone(part, 'bone', 0.018, 0.13, sx * 2.05 + k * 0.04, 0.025, z0 + (z0 > 0 ? 0.3 : -0.06), Math.PI / 2, 0, 0, 5);
  }
  // cauda
  P.limb('tail', 'fleshDark', 0.085, 0.04, [0, 0.48, -0.48], [0.12, 0.34, -0.85], 7);
  P.limb('tail', 'flesh', 0.04, 0.016, [0.12, 0.34, -0.85], [-0.06, 0.24, -1.16], 6);
  P.cone('tail', 'bone', 0.03, 0.14, -0.08, 0.19, -1.24, -1.2, 0, 0.1, 5);
  const built = P.build(M, piv);
  built.root.name = 'crawler';
  return { root: built.root, parts: built.parts, height: 1.05 };
}

// ───────────────────────────── Mutante ─────────────────────────────
function buildMutant(M) {
  const P = new PB();
  const piv = { torso: [0, 1.0, 0], head: [0, 1.84, 0.08], armR: [0.42, 1.6, 0.04], armL: [-0.42, 1.6, 0.04], legR: [0.17, 1.0, 0], legL: [-0.17, 1.0, 0] };
  for (const [part, side] of [['legR', 1], ['legL', -1]]) {
    const hx = side * 0.17;
    P.limb(part, 'fleshDark', 0.13, 0.095, [hx, 1.0, 0], [hx * 1.45, 0.56, 0.1], 8);
    P.limb(part, 'fleshDark', 0.09, 0.06, [hx * 1.45, 0.56, 0.1], [hx * 1.2, 0.14, -0.06], 8);
    P.sph(part, 'bone', 0.075, hx * 1.45, 0.56, 0.12, 1, 1, 1, 0, 0, 0, 6);
    P.box(part, 'flesh', 0.16, 0.1, 0.32, hx * 1.2, 0.07, 0.07);
    for (let k = -1; k <= 1; k += 2) P.cone(part, 'bone', 0.026, 0.14, hx * 1.2 + k * 0.05, 0.05, 0.26, Math.PI / 2, 0, 0, 5);
    P.box(part, 'clothBlack', 0.25, 0.24, 0.24, hx, 0.86, 0.02, 0.1, 0, 0); // bermuda rasgada
  }
  // tronco
  P.sph('torso', 'fleshDark', 0.34, 0, 1.06, 0, 0.95, 0.62, 0.75, 0, 0, 0, 10);
  P.sph('torso', 'flesh', 0.42, 0, 1.3, 0.02, 0.86, 0.76, 0.72, 0, 0, 0, 11);
  P.sph('torso', 'fleshDark', 0.48, 0, 1.6, 0.05, 0.86, 0.64, 0.66, 0.25, 0, 0, 11);
  P.sph('torso', 'gore', 0.3, -0.12, 1.55, 0.32, 0.9, 0.8, 0.45, 0, 0, 0.2, 9); // cavidade aberta
  for (let i = 0; i < 4; i++) P.torus('torso', 'bone', 0.2 - i * 0.012, 0.022, -0.1, 1.39 + i * 0.115, 0.29 - i * 0.012, 0.15, 0, Math.PI / 2 - 0.2, Math.PI * 0.7);
  for (let i = 0; i < 7; i++) P.cone('torso', 'bone', 0.038, 0.2, 0, 1.42 + i * 0.105, -0.34 + i * 0.008, -0.6, 0, 0, 5);
  P.sph('torso', 'flesh', 0.22, 0.34, 1.72, 0, 1, 0.8, 0.95, 0, 0, 0, 8);
  P.sph('torso', 'flesh', 0.2, -0.34, 1.7, 0, 1, 0.8, 0.95, 0, 0, 0, 8);
  P.sph('torso', 'gore', 0.1, 0.2, 1.55, -0.42, 1, 1.2, 0.6, 0, 0, 0, 7);
  // cabeça
  P.cyl('head', 'fleshDark', 0.085, 0.12, 0.2, 0, 1.86, 0.07, 0.35, 0, 0, 8);
  P.sph('head', 'skinPale', 0.155, 0, 1.97, 0.16, 0.92, 1.05, 1, 0, 0, 0, 10);
  P.box('head', 'gore', 0.19, 0.08, 0.2, 0, 1.86, 0.24, 0.25, 0, 0);
  P.box('head', 'gore', 0.15, 0.05, 0.17, 0, 1.8, 0.27, 0.35, 0, 0);
  for (const sx of [-0.065, 0, 0.065]) { P.cone('head', 'bone', 0.016, 0.085, sx, 1.91, 0.36, Math.PI, 0, 0, 5); P.cone('head', 'bone', 0.014, 0.07, sx, 1.82, 0.34, 0.2, 0, 0, 5); }
  P.sph('head', 'emissiveRed', 0.03, -0.062, 2.0, 0.27, 1, 1, 1, 0, 0, 0, 7);
  P.sph('head', 'emissiveRed', 0.03, 0.062, 2.0, 0.27, 1, 1, 1, 0, 0, 0, 7);
  P.sph('head', 'gore', 0.035, 0, 1.93, 0.325, 1.2, 0.6, 0.8, 0, 0, 0, 6);
  // braços longos com garras
  for (const [part, side] of [['armR', 1], ['armL', -1]]) {
    const sx = side * 0.42;
    P.sph(part, 'flesh', 0.17, sx, 1.62, 0.04, 1, 0.95, 1, 0, 0, 0, 8);
    P.limb(part, 'fleshDark', 0.14, 0.105, [sx, 1.62, 0.04], [sx * 1.48, 1.3, 0.2], 8);
    P.limb(part, 'flesh', 0.105, 0.075, [sx * 1.48, 1.3, 0.2], [sx * 1.36, 0.94, 0.46], 8);
    P.sph(part, 'skinPale', 0.105, sx * 1.34, 0.9, 0.5, 1, 0.9, 1.1, 0, 0, 0, 8);
    for (let k = -1; k <= 1; k++) {
      P.cone(part, 'bone', 0.026, 0.34, sx * 1.34 + k * 0.055, 0.81, 0.68, Math.PI / 2 + 0.5, 0, -side * 0.12 * k, 6);
    }
    P.limb(part, 'gore', 0.035, 0.025, [sx * 1.4, 1.18, 0.24], [sx * 1.22, 1.02, 0.36], 5);
  }
  const built = P.build(M, piv);
  built.root.name = 'mutant';
  return { root: built.root, parts: built.parts, height: 2.1, flashSize: 0 };
}

// ───────────────────────────── Bruto ─────────────────────────────
function buildBrute(M) {
  const P = new PB();
  const piv = { torso: [0, 1.22, 0], head: [0, 2.46, 0.22], armR: [0.72, 2.15, 0.05], armL: [-0.72, 2.15, 0.05], legR: [0.32, 1.22, 0], legL: [-0.32, 1.22, 0] };
  for (const [part, side] of [['legR', 1], ['legL', -1]]) {
    const hx = side * 0.32;
    P.limb(part, 'fleshDark', 0.24, 0.18, [hx, 1.24, 0], [hx * 1.2, 0.66, 0.12], 9);
    P.limb(part, 'fleshDark', 0.17, 0.15, [hx * 1.2, 0.66, 0.12], [hx * 1.18, 0.16, 0], 9);
    P.sph(part, 'bone', 0.15, hx * 1.2, 0.64, 0.18, 1, 1.1, 0.7, 0, 0, 0, 7); // joelheira óssea
    P.box(part, 'flesh', 0.3, 0.16, 0.44, hx * 1.18, 0.09, 0.08);
    for (let k = -1; k <= 1; k++) P.cone(part, 'bone', 0.045, 0.2, hx * 1.18 + k * 0.09, 0.07, 0.36, Math.PI / 2, 0, 0, 5);
    P.box(part, 'steelDark', 0.34, 0.12, 0.3, hx, 0.9, 0.04, 0.1, 0, 0); // correia/armadura
    P.box(part, 'hazard', 0.1, 0.03, 0.31, hx, 0.9, 0.04, 0.1, 0, 0);
  }
  // tronco colossal
  P.sph('torso', 'fleshDark', 0.56, 0, 1.5, 0, 1.0, 0.85, 0.86, 0, 0, 0, 12);
  P.sph('torso', 'flesh', 0.68, 0, 1.95, 0.02, 0.98, 0.82, 0.78, 0, 0, 0, 13);
  P.sph('torso', 'fleshDark', 0.72, 0, 2.36, 0.0, 1.08, 0.62, 0.8, 0.15, 0, 0, 13);
  P.sph('torso', 'gore', 0.42, 0.04, 2.05, 0.42, 0.95, 0.8, 0.4, 0, 0, 0, 9); // tórax exposto
  for (let i = 0; i < 4; i++) P.torus('torso', 'bone', 0.34 - i * 0.02, 0.032, 0, 1.84 + i * 0.15, 0.42 - i * 0.025, 0.15, 0, Math.PI / 2 - 0.16, Math.PI * 0.72);
  for (let i = 0; i < 6; i++) P.cone('torso', 'bone', 0.06, 0.34, 0, 1.78 + i * 0.17, -0.56, -0.7, 0, 0, 6);
  // placas de armadura óssea nos ombros e costas
  for (const side of [-1, 1]) {
    P.sph('torso', 'armor', 0.4, side * 0.78, 2.36, 0, 1.05, 0.72, 1.05, 0, 0, side * 0.25, 10);
    P.cone('torso', 'bone', 0.13, 0.46, side * 0.92, 2.62, -0.02, 0.1, 0, -side * 0.6, 6);
    P.cone('torso', 'bone', 0.09, 0.32, side * 0.6, 2.72, -0.12, -0.2, 0, -side * 0.28, 6);
    P.sph('torso', 'emissiveGreen', 0.07, side * 0.36, 2.18, 0.44, 1, 1, 1, 0, 0, 0, 7); // pústulas brilhantes
    P.sph('torso', 'slime', 0.11, side * 0.5, 2.28, -0.28, 1, 1, 1, 0, 0, 0, 7);
  }
  P.sph('torso', 'emissiveGreen', 0.055, -0.2, 1.68, 0.5, 1, 1, 1, 0, 0, 0, 7);
  P.sph('torso', 'emissiveGreen', 0.045, 0.24, 1.58, 0.5, 1, 1, 1, 0, 0, 0, 7);
  // cabeça pequena
  P.cyl('head', 'fleshDark', 0.13, 0.17, 0.2, 0, 2.52, 0.2, 0.3, 0, 0, 9);
  P.sph('head', 'skinPale', 0.19, 0, 2.66, 0.32, 0.9, 0.95, 1.05, 0, 0, 0, 10);
  P.box('head', 'gore', 0.22, 0.1, 0.2, 0, 2.55, 0.42, 0.25, 0, 0);
  for (const sx of [-0.075, 0.075]) P.cone('head', 'bone', 0.02, 0.1, sx, 2.6, 0.52, Math.PI, 0, 0, 5);
  for (const sx of [-0.075, 0.075]) P.cone('head', 'bone', 0.015, 0.08, sx, 2.51, 0.5, 0.2, 0, 0, 5);
  for (const side of [-1, 1]) {
    P.sph('head', 'emissiveRed', 0.035, side * 0.085, 2.7, 0.44, 1, 1, 1, 0, 0, 0, 7);
    P.cone('head', 'bone', 0.055, 0.36, side * 0.16, 2.84, 0.26, -0.4, 0, -side * 0.85, 6); // chifres
  }
  // braços enormes
  for (const [part, side] of [['armR', 1], ['armL', -1]]) {
    const sx = side * 0.74;
    P.limb(part, 'fleshDark', 0.27, 0.23, [sx, 2.2, 0.04], [sx * 1.32, 1.72, 0.28], 9);
    P.limb(part, 'flesh', 0.23, 0.2, [sx * 1.32, 1.72, 0.28], [sx * 1.24, 1.14, 0.58], 9);
    P.sph(part, 'fleshDark', 0.32, sx * 1.24, 1.02, 0.64, 1.05, 1, 1.1, 0, 0, 0, 10); // punho
    P.cyl(part, 'steelDark', 0.245, 0.25, 0.14, sx * 1.28, 1.5, 0.36, 0.25, 0, -side * 0.12, 9); // algema
    for (let k = -1; k <= 1; k++) P.cone(part, 'bone', 0.055, 0.3, sx * 1.24 + k * 0.12, 1.06, 0.94, Math.PI / 2 + 0.25, 0, -side * k * 0.15, 6);
    P.sph(part, 'gore', 0.14, sx * 1.34, 1.86, 0.32, 0.8, 1.1, 0.9, 0, 0, 0, 7);
    P.sph(part, 'bone', 0.1, sx * 1.5, 1.78, 0.16, 1, 0.7, 1, 0, 0, 0, 7);
  }
  const built = P.build(M, piv);
  built.root.name = 'brute';
  return { root: built.root, parts: built.parts, height: 2.85 };
}

// ───────────────────────────── Chefe CARNIÇAL ─────────────────────────────
function buildBoss(M) {
  const P = new PB();
  const piv = { torso: [0, 1.9, 0], head: [0, 4.02, 0.28], armR: [1.18, 3.6, 0.05], armL: [-1.18, 3.6, 0.05], tendrilA: [-0.5, 3.55, -0.6], tendrilB: [0.25, 3.9, -0.62], tendrilC: [0.75, 3.2, -0.56], legR: [0.55, 2.0, 0], legL: [-0.55, 2.0, 0] };
  // pernas-truncio
  for (const [part, side] of [['legR', 1], ['legL', -1]]) {
    const hx = side * 0.55;
    P.limb(part, 'fleshDark', 0.46, 0.38, [hx, 2.05, 0], [side * 0.78, 1.08, 0.18], 11);
    P.limb(part, 'fleshDark', 0.38, 0.33, [side * 0.78, 1.08, 0.18], [side * 0.72, 0.32, -0.04], 11);
    P.sph(part, 'bone', 0.34, side * 0.8, 1.06, 0.3, 1.05, 0.9, 0.75, 0, 0, 0, 8);
    P.box(part, 'flesh', 0.62, 0.34, 0.95, side * 0.74, 0.18, 0.2);
    for (let k = -1; k <= 1; k++) P.cone(part, 'bone', 0.1, 0.46, side * 0.74 + k * 0.2, 0.14, 0.8, Math.PI / 2, 0, 0, 6);
    P.sph(part, 'gore', 0.3, side * 0.84, 1.5, 0.22, 0.8, 1.3, 1, 0, 0, 0, 8);
    P.torus(part, 'steelDark', 0.37, 0.06, side * 0.77, 0.84, 0.1, 0.12, 0, 0, Math.PI / 2);
  }
  // tronco gigantesco
  P.sph('torso', 'fleshDark', 0.86, 0, 2.06, 0, 1.06, 0.72, 0.86, 0, 0, 0, 13);
  P.sph('torso', 'fleshDark', 1.0, 0, 2.62, 0.04, 0.98, 0.98, 0.84, 0, 0, 0, 14);
  P.sph('torso', 'flesh', 1.1, 0, 3.4, 0.02, 1.16, 0.82, 0.86, 0, 0, 0, 15);
  P.sph('torso', 'gore', 0.55, 0, 3.3, 0.72, 0.92, 1.05, 0.42, 0, 0, 0, 11); // cavidade peitoral
  for (let i = 0; i < 5; i++) {
    P.torus('torso', 'bone', 0.54 - i * 0.025, 0.055, 0, 2.86 + i * 0.2, 0.7 - i * 0.045, 0.15, 0, Math.PI / 2 - 0.1, Math.PI * 0.86);
  }
  // núcleo exposto brilhante (ponto fraco)
  P.sph('torso', 'emissiveOrange', 0.3, 0, 3.3, 1.02, 1, 1, 0.8, 0, 0, 0, 12);
  P.sph('torso', 'gore', 0.42, 0, 3.3, 0.94, 1, 1, 0.5, 0, 0, 0, 12);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    P.cone('torso', 'bone', 0.06, 0.3, Math.cos(a) * 0.4, 3.3 + Math.sin(a) * 0.42, 1.02, 0, 0, -a + Math.PI / 2, 5);
  }
  // ombros e corcunda de biomassa
  for (const side of [-1, 1]) {
    P.sph('torso', 'flesh', 0.58, side * 1.12, 3.66, 0, 1, 0.92, 1, 0, 0, 0, 11);
    P.torus('torso', 'bone', 0.46, 0.075, side * 1.14, 3.86, 0, 0.15, 0, side * 0.3, Math.PI * 0.9);
    P.cone('torso', 'bone', 0.14, 0.85, side * 1.28, 3.96, -0.18, -0.3, 0, -side * 0.72, 7);
    P.cone('torso', 'bone', 0.1, 0.55, side * 0.86, 4.08, -0.3, -0.2, 0, -side * 0.35, 6);
    P.sph('torso', 'slime', 0.14, side * 0.9, 3.58, 0.46, 1, 1, 1, 0, 0, 0, 7);
    P.sph('torso', 'emissiveGreen', 0.07, side * 0.66, 3.78, 0.36, 1, 1, 1, 0, 0, 0, 6);
  }
  P.sph('torso', 'fleshDark', 0.78, 0, 3.5, -0.62, 0.95, 0.85, 0.7, 0, 0, 0, 11);
  for (let i = 0; i < 8; i++) P.cone('torso', 'bone', 0.07, 0.34, (i % 2 ? 1 : -1) * (0.18 + (i % 4) * 0.13), 3.2 + i * 0.13, -1.08, -0.85, 0, (i % 2 ? 1 : -1) * 0.3, 5);
  P.sph('torso', 'gore', 0.2, -0.2, 2.5, 0.84, 1, 1, 0.5, 0, 0, 0, 8);
  P.sph('torso', 'gore', 0.16, 0.36, 2.28, 0.8, 1, 1, 0.5, 0, 0, 0, 8);

  // cabeça alongada com chifres
  P.cyl('head', 'fleshDark', 0.26, 0.36, 0.42, 0, 4.08, 0.24, 0.35, 0, 0, 10);
  P.sph('head', 'skinPale', 0.33, 0, 4.44, 0.52, 0.86, 0.96, 1.1, 0.1, 0, 0, 12);
  P.sph('head', 'fleshDark', 0.28, 0, 4.52, 0.4, 1.0, 0.85, 1.1, 0, 0, 0, 10);
  P.box('head', 'gore', 0.4, 0.16, 0.4, 0, 4.22, 0.72, 0.28, 0, 0); // mandíbula
  P.box('head', 'gore', 0.3, 0.09, 0.32, 0, 4.14, 0.74, 0.38, 0, 0);
  for (const sx of [-0.14, -0.05, 0.05, 0.14]) {
    P.cone('head', 'bone', 0.032, 0.15, sx, 4.31, 0.9, Math.PI, 0, 0, 5); P.cone('head', 'bone', 0.028, 0.13, sx, 4.2, 0.88, 0.2, 0, 0, 5);
  }
  for (const side of [-1, 1]) {
    P.sph('head', 'emissiveYellow', 0.055, side * 0.14, 4.5, 0.79, 1, 1, 1, 0, 0, 0, 7);
    P.sph('head', 'emissiveRed', 0.04, side * 0.23, 4.4, 0.71, 1, 1, 1, 0, 0, 0, 6);
    P.sph('head', 'emissiveRed', 0.035, side * 0.1, 4.6, 0.72, 1, 1, 1, 0, 0, 0, 6);
    // chifres curvos em 2 segmentos
    P.limb('head', 'bone', 0.1, 0.07, [side * 0.24, 4.62, 0.44], [side * 0.52, 4.95, 0.3], 7);
    P.limb('head', 'bone', 0.07, 0.02, [side * 0.52, 4.95, 0.3], [side * 0.62, 5.36, 0.12], 6);
  }
  // braço direito colossal (garra)
  P.sph('armR', 'flesh', 0.5, 1.24, 3.64, 0.04, 1, 0.95, 1, 0, 0, 0, 10);
  P.limb('armR', 'fleshDark', 0.42, 0.34, [1.24, 3.62, 0.05], [1.86, 3.0, 0.34], 11);
  P.limb('armR', 'fleshDark', 0.34, 0.28, [1.86, 3.0, 0.34], [1.68, 2.16, 0.88], 11);
  P.sph('armR', 'armor', 0.32, 1.86, 3.0, 0.34, 1, 0.8, 1, 0, 0, 0, 8);
  P.sph('armR', 'fleshDark', 0.43, 1.62, 1.98, 1.04, 1.08, 1, 1.1, 0, 0, 0, 11);
  for (let k = -1; k <= 1; k++) {
    P.limb('armR', 'bone', 0.085, 0.015, [1.62 + k * 0.2, 1.86, 1.2], [1.62 + k * 0.26, 1.5, 1.86], 7);
    P.cone('armR', 'bone', 0.07, 0.5, 1.62 + k * 0.2, 2.02, 1.16, 2.2, 0, -k * 0.2, 6);
  }
  P.sph('armR', 'gore', 0.24, 1.86, 2.7, 0.5, 0.9, 1.2, 0.9, 0, 0, 0, 8);
  P.limb('armR', 'bone', 0.07, 0.02, [1.95, 2.9, 0.42], [2.3, 2.42, 0.72], 6);
  // braço esquerdo mutado
  P.sph('armL', 'flesh', 0.46, -1.24, 3.64, 0.04, 1, 0.95, 1, 0, 0, 0, 10);
  P.limb('armL', 'fleshDark', 0.38, 0.3, [-1.24, 3.62, 0.05], [-1.82, 2.98, 0.36], 11);
  P.limb('armL', 'flesh', 0.3, 0.26, [-1.82, 2.98, 0.36], [-1.62, 2.1, 0.92], 11);
  P.sph('armL', 'fleshDark', 0.4, -1.56, 1.96, 1.02, 1.05, 1, 1.1, 0, 0, 0, 10);
  for (let k = -1; k <= 1; k++) P.cone('armL', 'bone', 0.07, 0.5, -1.56 + k * 0.2, 1.84, 1.18, 2.2, 0, -k * 0.2, 6);
  P.tube('armL', 'gore', [[-1.84, 2.86, 0.42], [-2.14, 2.5, 0.68], [-1.96, 2.18, 1.06]], 0.075, 10, 6);
  P.tube('armL', 'gore', [[-1.7, 3.12, 0.32], [-2.12, 2.92, 0.52], [-2.2, 2.5, 0.86]], 0.06, 10, 6);
  P.sph('armL', 'gore', 0.22, -1.8, 2.66, 0.5, 0.9, 1.2, 0.9, 0, 0, 0, 8);
  // tentáculos das costas
  P.tube('tendrilA', 'fleshDark', [[-0.5, 3.55, -0.6], [-0.95, 3.2, -1.15], [-0.7, 2.6, -1.55], [-1.1, 2.05, -1.3]], 0.17, 14, 7);
  P.cone('tendrilA', 'bone', 0.09, 0.42, -1.12, 1.9, -1.26, 2.3, 0, 0.4, 6);
  P.tube('tendrilB', 'flesh', [[0.25, 3.9, -0.62], [0.4, 3.55, -1.3], [0.05, 3.05, -1.75], [0.3, 2.45, -1.85]], 0.16, 14, 7);
  P.cone('tendrilB', 'bone', 0.085, 0.4, 0.32, 2.32, -1.86, 2.6, 0, 0.2, 6);
  P.tube('tendrilC', 'fleshDark', [[0.75, 3.2, -0.56], [1.25, 2.9, -1.0], [1.1, 2.3, -1.35], [1.5, 1.85, -1.2]], 0.15, 14, 7);
  P.cone('tendrilC', 'bone', 0.08, 0.38, 1.54, 1.74, -1.18, 2.2, 0, -0.45, 6);

  const built = P.build(M, piv);
  built.root.name = 'boss';
  return { root: built.root, parts: built.parts, height: 4.7 };
}

const BUILDERS = {
  soldier: M => buildSoldier(M, false), heavy: M => buildSoldier(M, true),
  crawler: M => buildCrawler(M), mutant: M => buildMutant(M), brute: M => buildBrute(M), boss: M => buildBoss(M),
};
const cache = new Map();
export function getEnemyTemplate(type, M) {
  if (!cache.has(type)) {
    const info = BUILDERS[type](M);
    info.type = type;
    info.pivots = {};
    for (const k of Object.keys(info.parts)) info.pivots[k] = info.parts[k].position.toArray();
    cache.set(type, info);
  }
  return cache.get(type);
}
export function cloneEnemyTemplate(type, M) {
  const t = getEnemyTemplate(type, M);
  const root = t.root.clone(true);
  const parts = {};
  for (const k of Object.keys(t.parts)) parts[k] = root.getObjectByName('part_' + k);
  return { root, parts, info: t };
}
