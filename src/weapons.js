import * as THREE from 'three';
import { makeFlashTexture } from './textures.js';

export const WEAPONS = [
  {
    id: 'pistol',
    slot: 1,
    name: 'M9 SIDEARM',
    short: 'M9',
    caliber: '9×19MM',
    magSize: 12,
    reserveStart: 60,
    reserveMax: 120,
    damage: 38,
    pellets: 1,
    spread: 0.009,
    fireRate: 0.21,
    auto: false,
    reloadTime: 1.15,
    kick: 0.095,
    range: 85,
    zoom: 16,
    adsLabel: 'IRON SIGHTS // M9',
    basePos: new THREE.Vector3(0.275, -0.265, -0.46),
    baseRot: new THREE.Euler(0.015, 0.055, -0.015),
    adsOffset: new THREE.Vector3(-0.255, 0.195, 0.08),
    flashScale: 0.30,
    sound: 'pistol',
  },
  {
    id: 'shotgun',
    slot: 2,
    name: 'BREACHER 12G',
    short: '12G',
    caliber: '12 GAUGE',
    magSize: 6,
    reserveStart: 24,
    reserveMax: 48,
    damage: 15,
    pellets: 8,
    spread: 0.072,
    fireRate: 0.82,
    auto: false,
    reloadTime: 1.65,
    kick: 0.20,
    range: 40,
    zoom: 10,
    adsLabel: 'BEAD SIGHT // 12G',
    basePos: new THREE.Vector3(0.31, -0.28, -0.56),
    baseRot: new THREE.Euler(0.012, 0.055, 0.0),
    adsOffset: new THREE.Vector3(-0.30, 0.232, 0.07),
    flashScale: 0.62,
    sound: 'shotgun',
  },
  {
    id: 'carbine',
    slot: 3,
    name: 'M4 CARBINE',
    short: 'M4',
    caliber: '5.56 NATO',
    magSize: 30,
    reserveStart: 120,
    reserveMax: 240,
    damage: 24,
    pellets: 1,
    spread: 0.021,
    fireRate: 0.09,
    auto: true,
    reloadTime: 1.45,
    kick: 0.065,
    range: 110,
    zoom: 14,
    adsLabel: 'RED DOT // M4',
    basePos: new THREE.Vector3(0.32, -0.27, -0.65),
    baseRot: new THREE.Euler(0.008, 0.05, 0.01),
    adsOffset: new THREE.Vector3(-0.30, 0.172, 0.06),
    flashScale: 0.44,
    sound: 'carbine',
  },
];

let flashTexture = null;

function mats() {
  return {
    metal: new THREE.MeshStandardMaterial({ color: 0x343a42, metalness: 0.85, roughness: 0.34 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x1a1e22, metalness: 0.8, roughness: 0.42 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x656c75, metalness: 0.9, roughness: 0.26 }),
    polymer: new THREE.MeshStandardMaterial({ color: 0x202428, metalness: 0.08, roughness: 0.8 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x111315, metalness: 0.0, roughness: 0.95 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: 0.92, roughness: 0.3 }),
    hull: new THREE.MeshStandardMaterial({ color: 0x8c1712, metalness: 0.1, roughness: 0.6 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x24282d, metalness: 0.05, roughness: 0.86 }),
    sleeve: new THREE.MeshStandardMaterial({ color: 0x223349, metalness: 0.0, roughness: 0.92 }),
    lens: new THREE.MeshStandardMaterial({ color: 0x3a566b, metalness: 0.4, roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false }),
    redDot: new THREE.MeshBasicMaterial({ color: 0xff2c1e }),
  };
}

function box(parent, w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function cylZ(parent, radius, len, x, y, z, mat, radialSeg = 12, radiusTop = radius) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radius, len, radialSeg), mat);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function limb(parent, a, b, radius, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.12, len, 9), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
  return m;
}

function makeHand(m, side = 1) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), m.glove);
  palm.scale.set(0.95, 1.25, 0.72);
  g.add(palm);
  // Four curled fingers wrapping the front of the grip / handguard
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.036, 3, 6), m.glove);
    f.position.set(-0.028 + i * 0.019, 0.018 - i * 0.004, -0.038);
    f.rotation.x = 0.9;
    f.rotation.z = side * (0.18 - i * 0.06);
    g.add(f);
  }
  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), m.glove);
  thumb.position.set(side * 0.042, 0.012, -0.018);
  thumb.rotation.x = 1.05;
  thumb.rotation.z = side * -0.45;
  g.add(thumb);
  return g;
}

function addHandAndArm(parent, m, handPos, handRot, armEnd, armRadius = 0.038) {
  const hand = makeHand(m, 1);
  hand.position.copy(handPos);
  hand.rotation.set(handRot.x, handRot.y, handRot.z);
  parent.add(hand);
  // Forearm from wrist toward bottom of frame. Sleeves are hidden in ADS so
  // they cannot fill the camera near plane when the weapon centers on-screen.
  const wrist = new THREE.Vector3(handPos.x + 0.03, handPos.y - 0.07, handPos.z + 0.035);
  const sleeve = limb(parent, armEnd, wrist, armRadius * 0.82, m.sleeve);
  sleeve.userData.adsHide = true;
  // Cuff
  const cuffDir = new THREE.Vector3().subVectors(armEnd, wrist).normalize();
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(armRadius * 0.96, armRadius * 0.96, 0.055, 9), m.glove);
  cuff.position.copy(wrist).addScaledVector(cuffDir, 0.045);
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cuffDir);
  cuff.userData.adsHide = true;
  parent.add(cuff);
}

function finishGroup(g, def, m) {
  if (!flashTexture) flashTexture = makeFlashTexture();
  const flash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flashTexture,
      color: 0xffd9a8,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      opacity: 1,
    })
  );
  flash.position.copy(def.muzzle);
  flash.scale.set(def.flashScale, def.flashScale, 1);
  flash.visible = false;
  flash.renderOrder = 999;
  g.add(flash);
  g.userData.flash = flash;
  g.userData.muzzle = def.muzzle.clone();
  g.userData.basePos = def.basePos.clone();
  g.position.copy(def.basePos);
  g.rotation.copy(def.baseRot);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
    }
  });
  return g;
}

function buildPistol(def) {
  const m = mats();
  const g = new THREE.Group();
  // Slide
  box(g, 0.072, 0.078, 0.28, 0, 0.032, -0.12, m.steel);
  box(g, 0.075, 0.02, 0.26, 0, 0.073, -0.125, m.darkMetal);
  for (let i = 0; i < 5; i++) box(g, 0.077, 0.058, 0.007, 0, 0.034, -0.012 - i * 0.015, m.darkMetal);
  // Frame + dust cover
  box(g, 0.064, 0.042, 0.22, 0, -0.018, -0.1, m.polymer);
  box(g, 0.05, 0.03, 0.07, 0, -0.012, -0.245, m.polymer);
  // Barrel + recoil guide
  cylZ(g, 0.0125, 0.26, 0, 0.034, -0.19, m.darkMetal, 12);
  cylZ(g, 0.008, 0.21, 0, 0.008, -0.15, m.steel, 8);
  // Grip
  box(g, 0.064, 0.18, 0.095, 0, -0.118, 0.032, m.polymer, -0.17);
  box(g, 0.069, 0.115, 0.074, 0, -0.128, 0.043, m.rubber, -0.17);
  // Trigger guard + trigger
  box(g, 0.012, 0.06, 0.014, 0, -0.06, -0.09, m.polymer);
  box(g, 0.012, 0.012, 0.085, 0, -0.092, -0.06, m.polymer);
  box(g, 0.01, 0.043, 0.012, 0, -0.064, -0.048, m.steel, 0.28);
  // Sights
  box(g, 0.013, 0.017, 0.016, 0, 0.091, -0.252, m.darkMetal);
  box(g, 0.013, 0.018, 0.014, -0.024, 0.091, 0.004, m.darkMetal);
  box(g, 0.013, 0.018, 0.014, 0.024, 0.091, 0.004, m.darkMetal);
  box(g, 0.062, 0.012, 0.016, 0, 0.085, 0.004, m.darkMetal);
  // Hammer
  box(g, 0.016, 0.03, 0.018, 0, 0.068, 0.034, m.darkMetal, -0.35);
  // Hand controls
  box(g, 0.008, 0.012, 0.035, -0.037, 0.01, -0.02, m.darkMetal);

  def.muzzle = new THREE.Vector3(0, 0.034, -0.325);
  addHandAndArm(g, m, new THREE.Vector3(0.014, -0.13, 0.045), new THREE.Euler(0.12, 0, 0.05), new THREE.Vector3(0.27, -0.48, 0.36));
  addHandAndArm(g, m, new THREE.Vector3(-0.036, -0.135, -0.02), new THREE.Euler(-0.18, 0.2, -0.35), new THREE.Vector3(-0.31, -0.47, 0.25));
  return finishGroup(g, def, m);
}

function buildShotgun(def) {
  const m = mats();
  const g = new THREE.Group();
  // Receiver
  box(g, 0.072, 0.092, 0.32, 0, 0.008, -0.16, m.metal);
  box(g, 0.06, 0.018, 0.26, 0, 0.058, -0.16, m.darkMetal);
  box(g, 0.008, 0.036, 0.09, 0.037, 0.026, -0.14, m.rubber);
  // Barrel and magazine tube
  cylZ(g, 0.022, 0.7, 0, 0.035, -0.56, m.steel, 14);
  cylZ(g, 0.01, 0.7, 0, 0.06, -0.56, m.darkMetal, 12);
  cylZ(g, 0.0165, 0.56, 0, -0.01, -0.50, m.darkMetal, 12);
  cylZ(g, 0.021, 0.035, 0, -0.01, -0.79, m.metal, 12);
  // Heat shield
  cylZ(g, 0.03, 0.26, 0, 0.035, -0.55, m.darkMetal, 12);
  for (let i = 0; i < 5; i++) box(g, 0.064, 0.012, 0.022, 0, 0.035, -0.68 + i * 0.05, m.rubber);
  // Pump forend with ribs
  box(g, 0.072, 0.062, 0.24, 0, -0.02, -0.48, m.polymer);
  for (let i = 0; i < 7; i++) box(g, 0.076, 0.056, 0.012, 0, -0.02, -0.58 + i * 0.032, m.rubber);
  // Stock + grip. The buttstock sits behind the first-person camera plane, so
  // it is omitted from the viewmodel rather than clipping across the near plane.
  box(g, 0.052, 0.115, 0.07, 0, -0.088, 0.012, m.polymer, -0.28);
  box(g, 0.012, 0.05, 0.012, 0, -0.06, -0.08, m.darkMetal);
  box(g, 0.012, 0.012, 0.075, 0, -0.086, -0.05, m.darkMetal);
  // Sight bead + rear notch
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), m.brass);
  bead.position.set(0, 0.066, -0.875);
  g.add(bead);
  box(g, 0.03, 0.016, 0.016, 0, 0.075, -0.02, m.darkMetal);
  // Side-saddle spare shells
  for (let i = 0; i < 4; i++) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.055, 8), m.hull);
    shell.rotation.x = Math.PI / 2;
    shell.position.set(-0.045, -0.005, -0.13 - i * 0.05);
    g.add(shell);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.013, 8), m.brass);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.045, -0.005, -0.098 - i * 0.05);
    g.add(cap);
  }

  def.muzzle = new THREE.Vector3(0, 0.035, -0.925);
  addHandAndArm(g, m, new THREE.Vector3(0.005, -0.095, -0.47), new THREE.Euler(0.0, 0, 0.15), new THREE.Vector3(-0.24, -0.47, 0.16), 0.04);
  addHandAndArm(g, m, new THREE.Vector3(0.02, -0.125, 0.045), new THREE.Euler(0.1, 0, 0.02), new THREE.Vector3(0.28, -0.48, 0.4), 0.04);
  return finishGroup(g, def, m);
}

function buildCarbine(def) {
  const m = mats();
  const g = new THREE.Group();
  // Upper / lower receiver
  box(g, 0.064, 0.075, 0.3, 0, 0.018, -0.15, m.metal);
  box(g, 0.06, 0.065, 0.21, 0, -0.042, -0.125, m.darkMetal);
  box(g, 0.008, 0.028, 0.08, 0.035, 0.02, -0.125, m.rubber);
  // Handguard with rails and vents
  box(g, 0.06, 0.066, 0.37, 0, 0.012, -0.475, m.polymer);
  box(g, 0.036, 0.014, 0.37, 0, 0.052, -0.475, m.metal);
  for (let i = 0; i < 9; i++) box(g, 0.042, 0.01, 0.012, 0, 0.061, -0.62 + i * 0.035, m.darkMetal);
  for (let i = 0; i < 5; i++) {
    box(g, 0.064, 0.012, 0.034, 0, 0.01, -0.6 + i * 0.062, m.rubber);
  }
  // Barrel, gas block, muzzle brake
  cylZ(g, 0.0125, 0.38, 0, 0.018, -0.83, m.darkMetal, 12);
  box(g, 0.036, 0.055, 0.045, 0, 0.038, -0.72, m.metal);
  cylZ(g, 0.024, 0.085, 0, 0.018, -1.0, m.metal, 12);
  cylZ(g, 0.028, 0.018, 0, 0.018, -0.975, m.darkMetal, 12);
  // Buffer tube + stock are omitted from the first-person viewmodel (they sit
  // behind the eye and would clip through the camera's near plane).
  box(g, 0.045, 0.06, 0.1, 0, 0.02, 0.12, m.polymer);
  // Grip, trigger guard
  box(g, 0.05, 0.115, 0.065, 0, -0.11, 0.012, m.polymer, -0.3);
  box(g, 0.011, 0.052, 0.012, 0, -0.07, -0.085, m.darkMetal);
  box(g, 0.011, 0.011, 0.085, 0, -0.098, -0.05, m.darkMetal);
  box(g, 0.009, 0.04, 0.012, 0, -0.07, -0.045, m.steel, 0.3);
  // Magazine
  box(g, 0.047, 0.18, 0.078, 0, -0.148, -0.105, m.darkMetal, 0.2);
  box(g, 0.052, 0.022, 0.084, 0, -0.232, -0.124, m.polymer, 0.2);
  for (let i = 0; i < 3; i++) box(g, 0.05, 0.012, 0.08, 0, -0.105 - i * 0.038, -0.108 - i * 0.008, m.metal, 0.2);
  // Red-dot optic
  box(g, 0.044, 0.026, 0.08, 0, 0.075, -0.16, m.darkMetal);
  box(g, 0.055, 0.062, 0.05, 0, 0.118, -0.155, m.polymer);
  box(g, 0.055, 0.062, 0.05, 0, 0.118, -0.205, m.polymer);
  box(g, 0.06, 0.014, 0.11, 0, 0.152, -0.18, m.metal);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), m.lens);
  lens.position.set(0, 0.118, -0.231);
  lens.rotation.y = Math.PI;
  g.add(lens);
  const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 16), m.lens);
  rearLens.position.set(0, 0.118, -0.13);
  g.add(rearLens);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 7, 7), m.redDot);
  dot.position.set(0, 0.118, -0.175);
  g.add(dot);
  // Weapon light on right rail
  cylZ(g, 0.014, 0.13, 0.046, 0.0, -0.52, m.darkMetal, 10);
  const lightLens = new THREE.Mesh(new THREE.CircleGeometry(0.013, 12), new THREE.MeshBasicMaterial({ color: 0xcfe4ff }));
  lightLens.position.set(0.046, 0.0, -0.586);
  lightLens.rotation.y = Math.PI;
  g.add(lightLens);
  // Front backup sight
  box(g, 0.014, 0.036, 0.014, 0, 0.064, -0.665, m.darkMetal);

  def.muzzle = new THREE.Vector3(0, 0.018, -1.05);
  addHandAndArm(g, m, new THREE.Vector3(-0.005, -0.07, -0.47), new THREE.Euler(-0.05, 0, 0.2), new THREE.Vector3(-0.25, -0.48, 0.14), 0.039);
  addHandAndArm(g, m, new THREE.Vector3(0.02, -0.125, 0.03), new THREE.Euler(0.12, 0, 0.04), new THREE.Vector3(0.28, -0.49, 0.38), 0.039);
  return finishGroup(g, def, m);
}

export function buildWeaponGroup(def) {
  if (def.id === 'pistol') return buildPistol(def);
  if (def.id === 'shotgun') return buildShotgun(def);
  return buildCarbine(def);
}
