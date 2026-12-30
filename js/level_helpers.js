// Helpers visuais compartilhados pelo cenário: placas, decalques, feixes, giroflex e névoa.
import * as THREE from 'three';

export function addSign(ctx, key, width, x, y, z, ry = 0, rz = 0) {
  const s = ctx.signs[key];
  if (!s) { console.warn('placa ausente', key); return null; }
  const h = width / s.aspect;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, h), s.mat);
  mesh.position.set(x, y, z); mesh.rotation.set(0, ry, rz);
  mesh.renderOrder = 2;
  ctx.scene.add(mesh);
  return mesh;
}

export function addDecal(ctx, x, z, size, rot = 0, idx = 0, y = .04, sx = 1, sz = 1) {
  if (!ctx.decalMats) {
    ctx.decalMats = ctx.sprites.bloodSplats.map((tex, i) => new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: i === 3 ? .72 : .9, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -i - 1, polygonOffsetUnits: -i - 1,
    }));
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), ctx.decalMats[idx % ctx.decalMats.length]);
  mesh.scale.set(sx, sz, 1);
  mesh.rotation.set(-Math.PI / 2, 0, rot);
  mesh.position.set(x, y, z);
  mesh.renderOrder = 3;
  mesh.receiveShadow = false;
  ctx.scene.add(mesh);
  return mesh;
}

export function addWallDecal(ctx, x, y, z, size, ry = 0, idx = 0, sy = 1, rz = 0, opacity = 1) {
  if (!ctx.decalMats) { addDecal(ctx, 0, 0, .01, 0, 0, -5); }
  let mat = ctx.decalMats[idx % 4];
  if (opacity !== 1) { mat = mat.clone(); mat.opacity = opacity; }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.scale.set(1, sy, 1);
  mesh.rotation.set(0, ry, rz);
  mesh.position.set(x, y, z);
  mesh.renderOrder = 3;
  ctx.scene.add(mesh);
  return mesh;
}

export function addLightShaft(ctx, x, yTop, z, height, rTop, rBottom, color, opacity = .075, rx = 0, rz = 0) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, 20, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, yTop - height / 2, z);
  mesh.rotation.set(rx, 0, rz);
  mesh.renderOrder = 4;
  ctx.scene.add(mesh);
  ctx.shafts.push({ mesh, mat, base: opacity, phase: Math.random() * 10, speed: .4 + Math.random() * 1.2 });
  return mesh;
}

export function makeBeacon(ctx, x, y, z, color, opts = {}) {
  const group = new THREE.Group(); group.position.set(x, y, z);
  const s = opts.scale || 1;
  const bulbMat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13 * s, 12, 8), bulbMat);
  group.add(bulb);
  const beamMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opts.opacity ?? .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beamGeo = new THREE.CylinderGeometry(.05, 2.4 * s, 8.5 * s, 14, 1, true);
  beamGeo.translate(0, -4.25 * s, 0);
  const b1 = new THREE.Mesh(beamGeo, beamMat); b1.rotation.x = -Math.PI / 2; b1.renderOrder = 5;
  const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.x = Math.PI / 2; b2.renderOrder = 5;
  group.add(b1, b2);
  ctx.scene.add(group);
  const entry = { group, speed: opts.speed || .85, phase: opts.phase || 0, bulb, bulbMat, beamMat, opacity: beamMat.opacity };
  ctx.beacons.push(entry);
  return entry;
}

export function addFogSprite(ctx, x, y, z, scale, color = 0x7d9aa0, opacity = .15, opts = {}) {
  const mat = new THREE.SpriteMaterial({
    map: ctx.sprites.fog, color, transparent: true, opacity, depthWrite: false, blending: THREE.NormalBlending, fog: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, y, z); sp.scale.set(scale, scale * .48, 1); sp.renderOrder = 6;
  ctx.scene.add(sp);
  ctx.fogSprites.push({ sprite: sp, baseX: x, baseZ: z, baseOpacity: opacity, phase: opts.phase ?? Math.random() * 10, amp: opts.amp ?? 2.2, speed: opts.speed ?? .12 });
  return sp;
}
