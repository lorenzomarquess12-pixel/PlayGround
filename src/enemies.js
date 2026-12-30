import * as THREE from 'three';
import { makeClothTexture, makeSkinTexture, mulberry32 } from './textures.js';

export const ENEMY_TYPES = {
  walker: {
    name: 'INFECTED CIVILIAN',
    hp: 85,
    speed: [1.35, 1.65],
    damage: 9,
    reach: 1.28,
    scale: [0.95, 1.03],
    attackEvery: 1.0,
  },
  sprinter: {
    name: 'SPRINTER',
    hp: 58,
    speed: [2.55, 3.05],
    damage: 7,
    reach: 1.25,
    scale: [0.9, 0.97],
    attackEvery: 0.75,
  },
  officer: {
    name: 'INFECTED OFFICER',
    hp: 140,
    speed: [1.6, 1.9],
    damage: 13,
    reach: 1.4,
    scale: [1.0, 1.06],
    attackEvery: 1.05,
  },
  brute: {
    name: 'HEAVY INFECTED',
    hp: 235,
    speed: [1.0, 1.25],
    damage: 19,
    reach: 1.62,
    scale: [1.12, 1.2],
    attackEvery: 1.35,
  },
};

export function createEnemyAssets() {
  const clothDefs = [
    ['#3d4e60', 101],
    ['#503d2d', 202],
    ['#31483f', 303],
    ['#572b2c', 404],
    ['#45464c', 505],
    ['#1c2a3b', 606], // navy uniform
    ['#25282b', 707], // heavy dark coat
  ];
  const pantsDefs = [
    ['#1c2430', 811],
    ['#2a2a2d', 822],
    ['#2c3128', 833],
    ['#191b20', 844],
  ];
  const skinDefs = [
    ['#83857a', 901],
    ['#8a7d70', 912],
    ['#767f76', 923],
    ['#8f8173', 934],
  ];
  const clothMats = clothDefs.map(
    ([hex, seed]) => new THREE.MeshStandardMaterial({ map: makeClothTexture(hex, seed), roughness: 0.88, metalness: 0.02 })
  );
  const pantsMats = pantsDefs.map(
    ([hex, seed]) => new THREE.MeshStandardMaterial({ map: makeClothTexture(hex, seed), roughness: 0.92 })
  );
  const skinMats = skinDefs.map(
    ([hex, seed]) => new THREE.MeshStandardMaterial({ map: makeSkinTexture(hex, seed), roughness: 0.66 })
  );
  const hairMats = ['#1b1512', '#2a1d14', '#4b4137', '#101012', '#58534d'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })
  );
  const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  return {
    clothMats,
    pantsMats,
    skinMats,
    hairMats,
    blood: new THREE.MeshStandardMaterial({
      color: 0x420406, roughness: 0.4, metalness: 0.04, emissive: 0x100000, emissiveIntensity: 0.14,
    }),
    darkBlood: new THREE.MeshStandardMaterial({ color: 0x1e0203, roughness: 0.48, emissive: 0x090000, emissiveIntensity: 0.12 }),
    freshBlood: new THREE.MeshStandardMaterial({ color: 0x64080a, roughness: 0.3, metalness: 0.04, emissive: 0x150000, emissiveIntensity: 0.13 }),
    bone: std(0xd3c7ab, 0.62),
    teeth: std(0xc6bda0, 0.42),
    mouth: std(0x160304, 0.72),
    eye: std(0xd8d3c0, 0.24),
    iris: new THREE.MeshStandardMaterial({ color: 0x2a0705, roughness: 0.2, emissive: 0x7a1206, emissiveIntensity: 0.9 }),
    socket: std(0x160405, 0.6),
    shoe: std(0x0d0e10, 0.82),
    belt: std(0x101214, 0.6),
    buckle: std(0x8a7436, 0.35, 0.85),
    vest: std(0x15191d, 0.82),
    pouch: std(0x1e2226, 0.78),
    badge: std(0xb08d45, 0.3, 0.9),
    cap: new THREE.MeshStandardMaterial({ color: 0x131d2a, roughness: 0.8 }),
    capBrim: new THREE.MeshStandardMaterial({ color: 0x090c10, roughness: 0.5, metalness: 0.2 }),
    torn: new THREE.MeshStandardMaterial({ color: 0x491313, roughness: 0.75 }),
    shorts: new THREE.MeshStandardMaterial({ color: 0x2d2f33, roughness: 0.9 }),
    sunGlint: null,
  };
}

function addMesh(parent, geo, mat, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, shadow = false, zone = null, hits = null, owner = null, name = '' } = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = shadow;
  mesh.receiveShadow = false;
  if (zone) {
    mesh.userData.hitZone = zone;
    mesh.userData.owner = owner;
    mesh.userData.partName = name;
    if (hits) hits.push(mesh);
  }
  parent.add(mesh);
  return mesh;
}

function buildLimbChain(parts, key, parent, assets, upperMat, foreMat, skinMat, bloodMat, isLeg, hits, owner) {
  const shoulder = new THREE.Group();
  shoulder.position.set(isLeg ? key * 0.135 : key * 0.305, isLeg ? 0.93 : 0.52, 0);
  parent.add(shoulder);
  const upperR = isLeg ? 0.108 : 0.074;
  const foreR = isLeg ? 0.086 : 0.061;
  const upperLen = isLeg ? 0.25 : 0.2;
  const foreLen = isLeg ? 0.24 : 0.2;
  const upper = addMesh(
    shoulder,
    new THREE.CapsuleGeometry(upperR, upperLen, 5, 10),
    upperMat,
    0,
    isLeg ? -0.21 : -0.17,
    0,
    { sx: isLeg ? 1.04 : 1, sz: isLeg ? 1.02 : 1, shadow: true, zone: 'limb', hits, owner, name: isLeg ? 'thigh' : 'upperArm' }
  );
  // torn trouser / sleeve patch
  if (Math.random() < 0.6) {
    addMesh(shoulder, new THREE.SphereGeometry(0.026 + Math.random() * 0.014, 7, 5), bloodMat, key * 0.042, isLeg ? -0.16 - Math.random() * 0.12 : -0.1 - Math.random() * 0.1, 0.072, { sx: 0.55, sy: 1.75, sz: 0.2 });
  }
  const joint = new THREE.Group();
  joint.position.y = isLeg ? -0.42 : -0.335;
  shoulder.add(joint);
  const fore = addMesh(
    joint,
    new THREE.CapsuleGeometry(foreR, foreLen, 5, 10),
    foreMat,
    0,
    isLeg ? -0.2 : -0.15,
    0,
    { shadow: true, zone: 'limb', hits, owner, name: isLeg ? 'shin' : 'forearm' }
  );
  let end = null;
  if (isLeg) {
    end = addMesh(joint, new THREE.BoxGeometry(0.16, 0.11, 0.33), assets.shoe, 0, -0.425, 0.07, { shadow: true, zone: 'limb', hits, owner, name: 'foot' });
    // boot sole
    addMesh(joint, new THREE.BoxGeometry(0.17, 0.025, 0.335), assets.belt, 0, -0.475, 0.07);
  } else {
    // Hand: palm + spread fingers
    const hand = new THREE.Group();
    hand.position.set(0, -0.315, 0);
    joint.add(hand);
    const palm = addMesh(hand, new THREE.SphereGeometry(0.064, 9, 7), skinMat, 0, -0.035, 0, { sx: 0.82, sy: 1.22, sz: 0.68, shadow: false, zone: 'limb', hits, owner, name: 'hand' });
    for (let i = 0; i < 4; i++) {
      const finger = addMesh(hand, new THREE.CapsuleGeometry(0.0125, 0.042, 3, 6), skinMat, -0.036 + i * 0.024, -0.125 - Math.abs(i - 1.5) * -0.006, 0.008, {
        rx: -0.25 + i * 0.04, rz: (i - 1.5) * -0.12,
      });
      addMesh(finger, new THREE.SphereGeometry(0.012, 6, 5), bloodMat, 0, -0.03, 0.006, { sx: 0.9, sy: 0.9, sz: 0.8 });
    }
    addMesh(hand, new THREE.CapsuleGeometry(0.014, 0.04, 3, 6), skinMat, 0.055, -0.05, 0.02, { rx: 0.4, rz: -0.85 });
    addMesh(hand, new THREE.SphereGeometry(0.021, 7, 5), bloodMat, 0.006, -0.04, 0.036, { sx: 0.9, sy: 1.5, sz: 0.16 });
    end = hand;
  }
  parts[key < 0 ? (isLeg ? 'legL' : 'armL') : (isLeg ? 'legR' : 'armR')] = shoulder;
  parts[key < 0 ? (isLeg ? 'kneeL' : 'foreL') : (isLeg ? 'kneeR' : 'foreR')] = joint;
  return { shoulder, joint, end, upper, fore };
}

function buildHead(parts, torsoPivot, assets, root, hits, opt, rng) {
  const { skinMat, clothMat, hairMat, faceVariant, hairStyle, officer, brute, shorts } = opt;
  const head = new THREE.Group();
  head.position.set(0, 0.69, 0);
  torsoPivot.add(head);
  parts.head = head;

  // Neck
  addMesh(torsoPivot, new THREE.CylinderGeometry(0.058, 0.066, 0.14, 10), skinMat, 0, 0.62, 0, { shadow: true });

  const owner = root;
  // Skull
  const skull = addMesh(head, new THREE.SphereGeometry(0.136, 18, 14), skinMat, 0, 0.105, 0, { sx: 0.91, sy: 1.1, sz: 0.96, shadow: true, zone: 'head', hits, owner, name: 'head' });
  // Jaw / chin
  const jawX = faceVariant === 3 ? 0.025 : 0;
  const jawY = faceVariant === 3 ? 0.008 : 0.025;
  const jaw = addMesh(head, new THREE.SphereGeometry(0.084, 14, 10), skinMat, jawX, jawY, 0.022, {
    sx: 1.02, sy: 0.78, sz: 0.86, rz: faceVariant === 3 ? -0.28 : 0.02, rx: faceVariant === 3 ? 0.16 : 0, shadow: true, zone: 'head', hits, owner, name: 'jaw',
  });
  // Cheekbones
  addMesh(head, new THREE.SphereGeometry(0.036, 8, 6), skinMat, -0.062, 0.076, 0.078, { sx: 0.95, sy: 0.8, sz: 0.8 });
  addMesh(head, new THREE.SphereGeometry(0.036, 8, 6), skinMat, 0.062, 0.076, 0.078, { sx: 0.95, sy: 0.8, sz: 0.8 });
  // Ears
  addMesh(head, new THREE.SphereGeometry(0.032, 8, 6), skinMat, -0.126, 0.095, 0.0, { sx: 0.45, sy: 1.0, sz: 0.8 });
  addMesh(head, new THREE.SphereGeometry(0.032, 8, 6), skinMat, 0.126, 0.095, 0.0, { sx: 0.45, sy: 1.0, sz: 0.8 });
  // Nose (broken / skewed on some variants)
  addMesh(head, new THREE.ConeGeometry(0.024, 0.07, 8), skinMat, faceVariant === 2 ? 0.012 : 0, 0.088, 0.134, {
    rx: Math.PI / 2 + 0.15, rz: faceVariant === 2 ? 0.3 : 0.0, sx: 0.9, sz: 0.82,
  });

  // Brow ridge
  const browMat = assets.hairMats[0];
  addMesh(head, new THREE.BoxGeometry(0.06, 0.014, 0.03), browMat, -0.053, 0.142, 0.108, { rz: 0.1, rx: -0.1 });
  addMesh(head, new THREE.BoxGeometry(0.06, 0.014, 0.03), browMat, 0.053, 0.142, 0.108, { rz: -0.1, rx: -0.1 });

  // Eye sockets, sclera, iris
  const missingEye = faceVariant === 1 ? (rng() < 0.5 ? -1 : 1) : 0;
  for (const s of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.035, 10, 7), assets.socket, s * 0.055, 0.112, 0.104, { sx: 1.15, sy: 0.86, sz: 0.5 });
    if (s === missingEye) {
      addMesh(head, new THREE.SphereGeometry(0.032, 9, 7), assets.darkBlood, s * 0.055, 0.11, 0.118, { sx: 1.0, sy: 1.0, sz: 0.55 });
      addMesh(head, new THREE.SphereGeometry(0.016, 7, 5), assets.freshBlood, s * 0.05, 0.105, 0.132, { sx: 1, sy: 1.1, sz: 0.5 });
      // torn eye lid chunks
      addMesh(head, new THREE.SphereGeometry(0.02, 6, 5), skinMat, s * 0.079, 0.126, 0.1, { sx: 0.8, sy: 1.2, sz: 0.6, rz: s * -0.5 });
    } else {
      addMesh(head, new THREE.SphereGeometry(0.0235, 10, 8), assets.eye, s * 0.055, 0.112, 0.122, { sx: 1.0, sy: 0.84, sz: 0.72 });
      const lookX = s * 0.055 + (rng() - 0.5) * 0.012;
      addMesh(head, new THREE.SphereGeometry(0.0095, 8, 6), assets.iris, lookX, 0.112, 0.138, { sx: 1, sy: 1, sz: 0.55 });
    }
  }

  // Open mouth and teeth
  addMesh(head, new THREE.SphereGeometry(0.048, 12, 8), assets.mouth, jawX * 0.6, 0.028 + (faceVariant === 3 ? -0.012 : 0), 0.118, { sx: 1.22, sy: 0.68 + (faceVariant === 3 ? 0.25 : 0), sz: 0.32 });
  for (let i = 0; i < 5; i++) {
    addMesh(head, new THREE.BoxGeometry(0.0115, 0.015, 0.01), assets.teeth, jawX * 0.6 - 0.034 + i * 0.017, 0.048 + (faceVariant === 3 ? -0.012 : 0) + rng() * 0.004, 0.137, { rz: (rng() - 0.5) * 0.25 });
    if (i % 2 === 0 || faceVariant === 3) {
      addMesh(head, new THREE.BoxGeometry(0.0105, 0.013, 0.009), assets.teeth, jawX * 0.6 - 0.026 + i * 0.017, 0.005 + (faceVariant === 3 ? -0.015 : 0), 0.133, { rz: (rng() - 0.5) * 0.3 });
    }
  }
  // Lips? thin dark strip under mouth
  addMesh(head, new THREE.SphereGeometry(0.035, 8, 5), assets.darkBlood, jawX * 0.5, 0.008, 0.118, { sx: 1.3, sy: 0.28, sz: 0.35 });

  // Hair / headwear
  if (officer) {
    addMesh(head, new THREE.CylinderGeometry(0.125, 0.138, 0.085, 16), assets.cap, 0, 0.247, -0.005, { shadow: true });
    addMesh(head, new THREE.CylinderGeometry(0.139, 0.139, 0.03, 16), assets.capBrim, 0, 0.208, -0.005);
    addMesh(head, new THREE.BoxGeometry(0.19, 0.016, 0.13), assets.capBrim, 0, 0.198, 0.125, { rx: 0.14 });
    addMesh(head, new THREE.BoxGeometry(0.04, 0.045, 0.012), assets.badge, 0, 0.245, 0.13, { rx: -0.08 });
    // short side hair
    addMesh(head, new THREE.SphereGeometry(0.128, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.38), hairMat, 0, 0.13, -0.01, { sx: 0.94, sy: 0.95, sz: 0.98 });
  } else if (brute) {
    // hooded raincoat silhouette
    addMesh(head, new THREE.SphereGeometry(0.175, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), clothMat, 0, 0.13, -0.055, { sx: 1.02, sy: 1.16, sz: 0.86, rx: -0.28, shadow: true });
    addMesh(head, new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), hairMat, 0, 0.15, 0.005, { sx: 0.93, sy: 0.9, sz: 0.94 });
  } else {
    if (hairStyle !== 2) {
      const cap = addMesh(head, new THREE.SphereGeometry(0.142, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat, 0, 0.125, -0.008, { sx: 0.94, sy: 1.08, sz: 0.98, rx: -0.16, shadow: true });
      if (hairStyle === 1) {
        addMesh(head, new THREE.SphereGeometry(0.11, 12, 9), hairMat, 0, 0.01, -0.065, { sx: 1.24, sy: 1.85, sz: 0.68 });
        addMesh(head, new THREE.SphereGeometry(0.045, 8, 7), hairMat, -0.108, 0.02, -0.02, { sx: 0.7, sy: 2.0, sz: 0.8 });
        addMesh(head, new THREE.SphereGeometry(0.045, 8, 7), hairMat, 0.108, 0.02, -0.02, { sx: 0.7, sy: 2.0, sz: 0.8 });
      }
      if (hairStyle === 3) {
        // patchy thinning hair
        cap.scale.x = 0.82; cap.scale.z = 0.86; cap.position.y = 0.145;
      }
    } else {
      // bald with a fringe
      addMesh(head, new THREE.TorusGeometry(0.107, 0.027, 6, 14, Math.PI * 1.25), hairMat, 0, 0.112, -0.018, { rx: Math.PI / 2, rz: Math.PI * 0.875, sx: 0.95, sy: 1.05 });
    }
  }

  // Blood coating: forehead / cheek smears
  const smearCount = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < smearCount; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    addMesh(head, new THREE.SphereGeometry(0.018 + rng() * 0.022, 7, 5), i % 3 === 0 ? assets.darkBlood : assets.blood,
      side * (0.025 + rng() * 0.075), 0.045 + rng() * 0.135, 0.108 + rng() * 0.022,
      { sx: 0.7 + rng() * 0.9, sy: 1.2 + rng() * 1.2, sz: 0.22, rz: (rng() - 0.5) * 0.5 });
  }

  // Face-specific trauma
  if (faceVariant === 0) {
    // Torn-open cheek
    const side = rng() < 0.5 ? -1 : 1;
    addMesh(head, new THREE.SphereGeometry(0.04, 9, 7), assets.darkBlood, side * 0.078, 0.052, 0.103, { sx: 0.75, sy: 1.5, sz: 0.42, rz: side * 0.3 });
    addMesh(head, new THREE.SphereGeometry(0.024, 8, 6), assets.freshBlood, side * 0.074, 0.047, 0.12, { sx: 0.8, sy: 1.55, sz: 0.35, rz: side * 0.3 });
    for (let i = 0; i < 3; i++) {
      addMesh(head, new THREE.BoxGeometry(0.014, 0.026, 0.012), assets.teeth, side * (0.062 + i * 0.012), 0.05 + i * 0.018, 0.13, { rz: side * (0.2 + i * 0.15) });
    }
    addMesh(head, new THREE.SphereGeometry(0.03, 7, 6), skinMat, side * 0.095, 0.085, 0.095, { sx: 0.5, sy: 1.2, sz: 0.8, rz: side * 0.9 });
  } else if (faceVariant === 2) {
    // Forehead gash / split brow
    addMesh(head, new THREE.SphereGeometry(0.045, 9, 7), assets.darkBlood, 0.035, 0.176, 0.082, { sx: 1.55, sy: 0.32, sz: 0.5, rz: 0.2 });
    addMesh(head, new THREE.SphereGeometry(0.028, 8, 6), assets.freshBlood, 0.038, 0.175, 0.1, { sx: 1.6, sy: 0.3, sz: 0.28, rz: 0.2 });
    addMesh(head, new THREE.SphereGeometry(0.036, 7, 6), skinMat, -0.02, 0.192, 0.075, { sx: 1.0, sy: 0.42, sz: 0.6, rz: -0.5 });
  } else if (faceVariant === 3) {
    // Hanging jaw — exposed lower teeth and raw tissue
    addMesh(head, new THREE.SphereGeometry(0.05, 9, 7), assets.darkBlood, 0.01, 0.005, 0.095, { sx: 1.15, sy: 0.75, sz: 0.5 });
    addMesh(head, new THREE.SphereGeometry(0.03, 8, 6), assets.freshBlood, 0.018, -0.012, 0.115, { sx: 1.2, sy: 0.7, sz: 0.4, rz: -0.25 });
    // Tongue-ish inside
    addMesh(head, new THREE.SphereGeometry(0.026, 8, 6), assets.freshBlood, 0.012, -0.005, 0.13, { sx: 0.75, sy: 0.65, sz: 1.3, rx: 0.4 });
  }

  // Dripping blood streams down face and neck
  const streamSpecs = [
    { x: -0.055, y: 0.045, z: 0.123, len: 0.15, rz: 0.06 },
    { x: 0.058, y: 0.03, z: 0.116, len: 0.2, rz: -0.1 },
    { x: 0.01, y: -0.055, z: 0.105, len: 0.23, rz: 0.05 },
    { x: -0.083, y: 0.075, z: 0.092, len: 0.12, rz: 0.22 },
  ];
  for (let i = 0; i < streamSpecs.length; i++) {
    if (rng() < 0.15) continue;
    const s = streamSpecs[i];
    const topR = 0.004 + rng() * 0.004;
    const botR = 0.008 + rng() * 0.008;
    addMesh(head, new THREE.CylinderGeometry(topR, botR, s.len, 6), i % 2 ? assets.blood : assets.darkBlood, s.x, s.y, s.z, {
      rz: s.rz, rx: 0.05,
    });
    // droplet bulb at end
    addMesh(head, new THREE.SphereGeometry(botR * 1.35, 7, 5), assets.freshBlood, s.x + Math.sin(-s.rz) * s.len * 0.5, s.y - Math.cos(s.rz) * s.len * 0.5, s.z + 0.002, { sy: 1.5 });
  }
  // Blood running from chin down neck onto collar
  addMesh(torsoPivot, new THREE.CylinderGeometry(0.012, 0.026, 0.22, 6), assets.darkBlood, jawX * 0.6, 0.56, 0.072, { rz: 0.05, rx: 0.12 });
  addMesh(torsoPivot, new THREE.SphereGeometry(0.055, 8, 6), assets.blood, jawX * 0.6 - 0.01, 0.45, 0.148, { sx: 0.85, sy: 1.4, sz: 0.3 });

  return { head, skull, jaw };
}

export function createInfected(assets, typeKey, rng) {
  const cfg = ENEMY_TYPES[typeKey];
  const local = mulberry32(Math.floor(rng() * 1e9) + 1);
  const root = new THREE.Group();
  const hits = [];
  const parts = {};
  const scale = cfg.scale[0] + local() * (cfg.scale[1] - cfg.scale[0]);
  root.scale.setScalar(scale);

  let clothIdx = Math.floor(local() * 5);
  let pantsIdx = Math.floor(local() * assets.pantsMats.length);
  let skinIdx = Math.floor(local() * assets.skinMats.length);
  let hairStyle = Math.floor(local() * 4);
  const faceVariant = Math.floor(local() * 4);
  const officer = typeKey === 'officer';
  const brute = typeKey === 'brute';
  const sprinter = typeKey === 'sprinter';
  if (officer) { clothIdx = 5; pantsIdx = 0; hairStyle = 0; }
  if (brute) { clothIdx = 6; pantsIdx = 1; }
  if (sprinter) { pantsIdx = 2; hairStyle = local() < 0.5 ? 1 : 3; }

  const clothMat = assets.clothMats[clothIdx];
  const pantsMat = assets.pantsMats[pantsIdx];
  const skinMat = assets.skinMats[skinIdx];
  const hairMat = assets.hairMats[Math.floor(local() * assets.hairMats.length)];

  // Torso pivot allows the whole upper body to lurch independently from the legs
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.93, 0);
  root.add(torsoPivot);
  parts.torso = torsoPivot;

  // Pelvis and belt
  addMesh(root, new THREE.SphereGeometry(0.228, 14, 10), pantsMat, 0, 0.94, 0, { sx: 1.08, sy: 0.72, sz: 0.76, shadow: true, zone: 'body', hits, owner: root, name: 'pelvis' });
  if (!sprinter) addMesh(root, new THREE.CylinderGeometry(0.226, 0.232, 0.05, 16), assets.belt, 0, 1.005, 0, { sx: 1, sz: 0.73, shadow: false });
  if (officer || brute) {
    addMesh(root, new THREE.BoxGeometry(0.07, 0.06, 0.025), assets.pouch, -0.17, 1.0, 0.168, { rz: 0.05 });
    addMesh(root, new THREE.BoxGeometry(0.055, 0.085, 0.035), assets.pouch, 0.19, 0.98, 0.125, { rz: -0.15 });
    addMesh(root, new THREE.BoxGeometry(0.045, 0.04, 0.02), assets.buckle, 0, 1.005, 0.172);
  }

  // Torso — layered jacket over a visible inner shirt
  const torsoScale = brute ? 1.13 : sprinter ? 0.93 : 1.0;
  const torso = addMesh(torsoPivot, new THREE.CapsuleGeometry(0.228, 0.31, 6, 14), clothMat, 0, 0.335, 0, {
    sx: 1.18 * torsoScale, sy: 1.0, sz: 0.74 * torsoScale, shadow: true, zone: 'body', hits, owner: root, name: 'torso',
  });
  parts.torsoMesh = torso;
  // Upper chest / shoulders base
  addMesh(torsoPivot, new THREE.SphereGeometry(0.26, 14, 10), clothMat, 0, 0.48, 0, { sx: 1.22 * torsoScale, sy: 0.56, sz: 0.76 * torsoScale, shadow: true, zone: 'body', hits, owner: root, name: 'chest' });

  if (!brute) {
    // Open jacket lapels + inner shirt strip
    addMesh(torsoPivot, new THREE.BoxGeometry(0.125, 0.4, 0.03), sprinter ? skinMat : assets.clothMats[4], 0, 0.37, 0.168, { rx: -0.03 });
    addMesh(torsoPivot, new THREE.BoxGeometry(0.05, 0.44, 0.022), clothMat, -0.092, 0.385, 0.186, { rz: -0.12, rx: -0.03, shadow: false });
    addMesh(torsoPivot, new THREE.BoxGeometry(0.05, 0.44, 0.022), clothMat, 0.092, 0.385, 0.186, { rz: 0.12, rx: -0.03, shadow: false });
    addMesh(torsoPivot, new THREE.BoxGeometry(0.009, 0.43, 0.012), assets.buckle, 0.004, 0.35, 0.196, { rx: -0.03 });
  } else {
    // Heavy coat seam and collar
    addMesh(torsoPivot, new THREE.BoxGeometry(0.018, 0.54, 0.03), assets.belt, 0.0, 0.33, 0.21, { rx: -0.03 });
    addMesh(torsoPivot, new THREE.TorusGeometry(0.15, 0.055, 7, 14), clothMat, 0, 0.59, -0.005, { rx: Math.PI / 2, sx: 1.25, sz: 0.9, shadow: true });
  }

  // Officer duty vest, pouches and badge
  if (officer) {
    addMesh(torsoPivot, new THREE.SphereGeometry(0.272, 14, 10), assets.vest, 0, 0.36, 0.025, { sx: 0.96, sy: 1.02, sz: 0.68, shadow: true });
    for (let i = 0; i < 3; i++) {
      addMesh(torsoPivot, new THREE.BoxGeometry(0.075, 0.115, 0.04), assets.pouch, -0.135 + i * 0.135, 0.235, 0.202, { rx: -0.03 });
      addMesh(torsoPivot, new THREE.BoxGeometry(0.08, 0.022, 0.044), assets.vest, -0.135 + i * 0.135, 0.285, 0.204);
    }
    addMesh(torsoPivot, new THREE.BoxGeometry(0.06, 0.072, 0.018), assets.badge, 0.135, 0.45, 0.212, { rz: -0.03 });
    addMesh(torsoPivot, new THREE.BoxGeometry(0.1, 0.035, 0.02), assets.pouch, -0.12, 0.45, 0.21);
    // radio mic on shoulder
    addMesh(torsoPivot, new THREE.BoxGeometry(0.035, 0.07, 0.025), assets.belt, -0.215, 0.54, 0.125, { rx: -0.2, rz: 0.1 });
  }

  // Exposed torso wound with ribs
  if (brute || local() < 0.82) {
    const side = local() < 0.5 ? -1 : 1;
    const wx = side * (0.06 + local() * 0.07);
    const wy = 0.27 + local() * 0.1;
    const size = brute ? 1.25 : 1.0;
    const frontZ = (brute ? 0.214 : 0.194) + local() * 0.008;
    addMesh(torsoPivot, new THREE.SphereGeometry(0.092 * size, 10, 8), assets.darkBlood, wx, wy, frontZ, { sx: 1.0, sy: 1.55, sz: 0.3 });
    addMesh(torsoPivot, new THREE.SphereGeometry(0.067 * size, 9, 7), assets.freshBlood, wx, wy, frontZ + 0.008, { sx: 0.9, sy: 1.45, sz: 0.28 });
    // Ribs showing through the gash
    for (let r = -1; r <= 1; r++) {
      addMesh(torsoPivot, new THREE.BoxGeometry(0.12 * size, 0.013, 0.016), assets.bone, wx + r * 0.004, wy + r * 0.042 * size, frontZ + 0.017, {
        rz: side * (0.12 + r * 0.06), rx: 0.08,
      });
    }
    // Torn skin flap
    addMesh(torsoPivot, new THREE.SphereGeometry(0.05 * size, 8, 6), skinMat, wx + side * 0.08, wy + 0.05, frontZ - 0.005, { sx: 0.8, sy: 1.25, sz: 0.3, rz: side * 0.85 });
    // Blood running down to the waist
    addMesh(torsoPivot, new THREE.CylinderGeometry(0.012 * size, 0.028 * size, 0.28, 6), assets.darkBlood, wx + side * 0.015, wy - 0.17, frontZ + 0.01, { rz: side * -0.04, rx: 0.05 });
    addMesh(torsoPivot, new THREE.SphereGeometry(0.042 * size, 8, 6), assets.blood, wx + side * 0.02, wy - 0.31, frontZ + 0.01, { sx: 1.2, sy: 0.7, sz: 0.28 });
  }
  // Random blood streaks / stains on clothing
  for (let i = 0; i < 4; i++) {
    const sx = (local() - 0.5) * 0.36;
    addMesh(torsoPivot, new THREE.SphereGeometry(0.023 + local() * 0.026, 7, 5), i % 2 ? assets.darkBlood : assets.blood, sx, 0.14 + local() * 0.36, 0.196, {
      sx: 0.65 + local() * 0.5, sy: 1.4 + local() * 1.5, sz: 0.12, rz: (local() - 0.5) * 0.5,
    });
  }

  // Shoulder caps
  for (const s of [-1, 1]) {
    addMesh(torsoPivot, new THREE.SphereGeometry(0.12, 10, 8), brute ? clothMat : clothMat, s * 0.295 * torsoScale, 0.51, 0, { sx: 1.0, sy: 0.9, sz: 0.95, shadow: true });
  }

  // Arms (shirt sleeves or bare infected arms for sprinters)
  const bareArms = sprinter && local() < 0.6;
  for (const s of [-1, 1]) {
    buildLimbChain(parts, s, torsoPivot, assets, bareArms ? skinMat : clothMat, bareArms ? skinMat : clothMat, skinMat, assets.blood, false, hits, root);
  }
  // Legs
  for (const s of [-1, 1]) {
    buildLimbChain(parts, s, root, assets, pantsMat, sprinter && local() < 0.45 ? skinMat : pantsMat, skinMat, assets.blood, true, hits, root);
  }

  // Head and face
  const headData = buildHead(parts, torsoPivot, assets, root, hits, { skinMat, clothMat, hairMat, faceVariant, hairStyle, officer, brute, shorts: sprinter }, local);

  // Sprinter torn tank top / exposed shoulder skin already partly covered above
  if (sprinter) {
    addMesh(torsoPivot, new THREE.SphereGeometry(0.055, 8, 6), assets.blood, -0.17, 0.47, 0.148, { sx: 0.8, sy: 1.7, sz: 0.35, rz: 0.2 });
    addMesh(torsoPivot, new THREE.SphereGeometry(0.04, 8, 6), assets.darkBlood, 0.12, 0.28, 0.18, { sx: 0.8, sy: 2.1, sz: 0.3, rz: -0.15 });
  }

  // Store state and animation handles
  const startPose = () => {
    // Zombie reach pose
    parts.armL.rotation.set(-1.1 - local() * 0.25, 0.05, -0.12);
    parts.armR.rotation.set(-1.0 - local() * 0.3, -0.05, 0.12);
    parts.foreL.rotation.set(-0.28 - local() * 0.2, 0, 0.05);
    parts.foreR.rotation.set(-0.22 - local() * 0.25, 0, -0.05);
    torsoPivot.rotation.x = brute ? 0.13 : 0.08;
    parts.legL.rotation.x = 0.1;
    parts.legR.rotation.x = -0.12;
    parts.kneeL.rotation.x = 0.14;
    parts.kneeR.rotation.x = 0.1;
    headData.head.rotation.x = 0.04;
  };
  startPose();

  root.userData = {
    type: typeKey,
    displayName: cfg.name,
    hp: cfg.hp,
    maxHp: cfg.hp,
    speed: cfg.speed[0] + local() * (cfg.speed[1] - cfg.speed[0]),
    damage: cfg.damage,
    reach: cfg.reach * scale,
    scale,
    attackEvery: cfg.attackEvery,
    phase: local() * Math.PI * 2,
    attackCooldown: 0.25 + local() * 0.6,
    attackTimer: 0,
    attackHit: false,
    flinch: 0,
    hitFlash: 0,
    dead: false,
    deathTime: 0,
    fallDir: 1,
    moveAmount: 0,
    parts,
    hits,
    head: headData.head,
    jaw: headData.jaw,
    basePose: startPose,
    height: 1.88 * scale,
  };
  return root;
}

export function resetEnemyMaterials() {
  // Placeholder for future pooled-state resets. Materials are shared across enemies.
}
