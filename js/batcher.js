// Agrupador de geometria estática: mescla centenas de peças por material para poucos draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

const PI = Math.PI;
const UV_DEFAULT = {
  asphalt: 4, tileFloor: 2.2, concrete: 4, concreteDark: 4, concreteGreen: 4, ceiling: 4, wetConcrete: 4,
  metalPanel: 3, metalMaroon: 3, metalTeal: 3, metalTan: 3, metalRust: 3, grate: 2, hazard: 1.1,
  flesh: 2.2, fleshDark: 2.2, cloth: .6, clothOlive: .6, clothBlack: .6, clothTan: .6,
  whitePaint: 3, whiteCeramic: 2, sandbag: .9, tarp: 1.2, wood: 1.2, woodDark: 1.2, plastic: 2,
  cardboard: .8, redPaint: 2, yellowPaint: 2, greenPaint: 2, oliveMat: 2, steelDark: 1.5, pipe: 1.5,
};

export class Batcher {
  constructor(M) {
    this.M = M; this.buckets = new Map();
    this.ox = 0; this.oy = 0; this.oz = 0; this.oyaw = 0;
  }
  _originM() { return new THREE.Matrix4().makeRotationY(this.oyaw).setPosition(this.ox, this.oy, this.oz); }
  addGeoRaw(key, geo, useOrigin = true) {
    if (useOrigin) geo.applyMatrix4(this._originM());
    if (!this.buckets.has(key)) this.buckets.set(key, []);
    this.buckets.get(key).push(geo);
    return geo;
  }
  add(key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz));
    geo.applyMatrix4(m);
    return this.addGeoRaw(key, geo);
  }
  withOrigin(x, z, ry, fn, y = 0) {
    const prev = [this.ox, this.oy, this.oz, this.oyaw];
    this.ox = x; this.oy = y; this.oz = z; this.oyaw = ry;
    try { fn(); } finally { this.ox = prev[0]; this.oy = prev[1]; this.oz = prev[2]; this.oyaw = prev[3]; }
  }
  boxGeo(w, h, d, key) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv, s = UV_DEFAULT[key] || 2;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let j = 0; j < 4; j++) {
      const i = f * 4 + j;
      uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s);
    }
    uv.needsUpdate = true;
    return geo;
  }
  box(key, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
    return this.add(key, this.boxGeo(w, h, d, key), x, y, z, rx, ry, rz);
  }
  floor(key, w, d, x, y, z, ry = 0, uvScale) {
    const geo = new THREE.PlaneGeometry(w, d);
    const uv = geo.attributes.uv, s = uvScale || UV_DEFAULT[key] || 4;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / s, uv.getY(i) * d / s);
    geo.rotateX(-PI / 2);
    return this.add(key, geo, x, y, z, 0, ry, 0);
  }
  cyl(key, rt, rb, len, x, y, z, axis = 'y', seg = 12) {
    const geo = new THREE.CylinderGeometry(rt, rb, len, seg);
    const rot = axis === 'x' ? [0, 0, -PI / 2] : axis === 'z' ? [PI / 2, 0, 0] : [0, 0, 0];
    return this.add(key, geo, x, y, z, rot[0], rot[1], rot[2]);
  }
  sphere(key, r, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, ry = 0, seg = 10) {
    const geo = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
    return this.add(key, geo, x, y, z, 0, ry || 0, rz || 0, sx, sy, sz);
  }
  torus(key, R, tube, x, y, z, axis = 'y', arc = PI * 2, rx = 0, ry = 0, rz = 0) {
    const geo = new THREE.TorusGeometry(R, tube, 6, 20, arc);
    if (axis === 'y') return this.add(key, geo, x, y, z, PI / 2 + rx, ry, rz);
    return this.add(key, geo, x, y, z, rx, ry, rz);
  }
  tube(key, points, radius = .1, seg = 20, radial = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, seg, radius, radial, false);
    return this.addGeoRaw(key, geo);
  }
  finalize(scene) {
    const noShadow = /emissive|glass|slime|puddle|screen|glow|lens/;
    for (const [key, geos] of this.buckets) {
      const mat = this.M[key];
      if (!mat) { console.warn('[Batcher] material ausente:', key); continue; }
      let merged;
      try { merged = mergeGeometries(geos, false); } catch (e) { console.warn('[Batcher] merge falhou para', key, e); merged = null; }
      if (!merged) { geos.forEach(g => { const m = new THREE.Mesh(g, mat); scene.add(m); }); continue; }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = 'static_' + key;
      mesh.castShadow = !noShadow.test(key);
      mesh.receiveShadow = !/emissive|glow|puddle|screen/.test(key);
      if (/glass|slime|puddle|glow/.test(key)) mesh.renderOrder = 1;
      scene.add(mesh);
      geos.forEach(g => { if (g !== merged) g.dispose(); });
    }
    this.buckets.clear();
  }
}

export function addBoxCollider(colliders, minX, maxX, minZ, maxZ, minY = 0, maxY = 4) {
  colliders.push({ minX, maxX, minZ, maxZ, minY, maxY });
}
export function addRotCollider(colliders, cx, cz, w, d, ry, minY = 0, maxY = 4) {
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
  colliders.push({ minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, minY, maxY });
}
