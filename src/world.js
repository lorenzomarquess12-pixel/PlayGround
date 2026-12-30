import * as THREE from 'three';
import {
  makeAsphaltTexture, makeConcreteTexture, makeFacadeMaterial, makeSignTexture, makePoliceSideTexture, makeStripeTexture, mulberry32,
} from './textures.js';

export function buildWorld(scene) {
  const rng = mulberry32(20261230);
  const obstacles = [];
  const flickerLights = [];
  const animated = [];

  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.FogExp2(0x070a0f, 0.0185);

  // ---------- Lighting ----------
  const hemi = new THREE.HemisphereLight(0x5c7897, 0x090a0c, 0.55);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xa9c3e2, 1.55);
  moon.position.set(-16, 28, 14);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1536, 1536);
  moon.shadow.camera.left = -28;
  moon.shadow.camera.right = 28;
  moon.shadow.camera.top = 34;
  moon.shadow.camera.bottom = -34;
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 80;
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.025;
  scene.add(moon);
  scene.add(moon.target);
  moon.target.position.set(0, 0, -6);

  // Cool rim light from the far end of the street
  const rim = new THREE.PointLight(0x3e6c9a, 60, 60, 2);
  rim.position.set(0, 7, -40);
  scene.add(rim);

  // ---------- Ground ----------
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(), roughness: 0.44, metalness: 0.18, color: 0xc7ccd0,
  });
  const street = new THREE.Mesh(new THREE.PlaneGeometry(140, 190), asphaltMat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0, -5);
  street.receiveShadow = true;
  scene.add(street);

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.9 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  scene.add(outerGround);

  // Sidewalks + curbs
  const concreteBase = makeConcreteTexture();
  for (const side of [-1, 1]) {
    const tex = concreteBase.clone();
    tex.repeat.set(2, 26);
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, color: 0xbfc2c0 });
    const walk = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.24, 122), mat);
    walk.position.set(side * 16.9, 0.12, -2);
    walk.receiveShadow = true;
    scene.add(walk);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0x5c6060, roughness: 0.82 });
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 122), curbMat);
    curb.position.set(side * 14.55, 0.13, -2);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // Lane paint
  const paintMat = new THREE.MeshStandardMaterial({ color: 0x9b8a45, roughness: 0.7 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0x8c8f8b, roughness: 0.7 });
  for (let z = -50; z <= 48; z += 9) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.4), paintMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.013, z);
    scene.add(dash);
  }
  for (let z = -48; z <= 46; z += 8.5) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 3.6), whitePaintMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(-13.4, 0.012, z + 2);
    scene.add(edge);
    const edge2 = edge.clone();
    edge2.position.x = 13.4;
    scene.add(edge2);
  }

  // Puddles
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x0a1016, roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.75, depthWrite: false,
  });
  const puddleSpots = [
    [-3.8, 6.5, 2.2, 1.0], [4.2, -4, 1.7, 1.2], [-6.4, -14, 2.6, 1.1], [7.5, -25, 2.0, 0.9],
    [-2.5, 24, 2.3, 1.2], [5.2, 34, 1.8, 0.8], [-8.8, 3, 1.4, 0.8], [2.6, -36, 2.4, 1.1],
  ];
  for (const [x, z, rx, rz] of puddleSpots) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 18), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = rng() * 3;
    p.scale.set(rx, rz, 1);
    p.position.set(x, 0.016, z);
    scene.add(p);
  }

  // Paper debris
  const paperGeo = new THREE.PlaneGeometry(0.24, 0.33);
  paperGeo.rotateX(-Math.PI / 2);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0x77766c, roughness: 0.95 });
  for (let i = 0; i < 45; i++) {
    const p = new THREE.Mesh(paperGeo, paperMat);
    p.position.set((rng() - 0.5) * 27, 0.02 + rng() * 0.003, -49 + rng() * 98);
    p.rotation.y = rng() * Math.PI * 2;
    p.scale.setScalar(0.7 + rng() * 0.8);
    scene.add(p);
  }

  // Manhole covers
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x181b1d, roughness: 0.55, metalness: 0.7 });
  for (const [x, z] of [[2.2, -12], [-5.8, 19], [6.4, -33]]) {
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.025, 20), ironMat);
    mh.position.set(x, 0.018, z);
    scene.add(mh);
  }

  // ---------- Buildings ----------
  const facadeMats = [11, 23, 37, 53, 71, 89].map((s) => makeFacadeMaterial(s));
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0d0f11, roughness: 0.9 });
  const signDefs = [
    ['LIQUOR', '#ff5a3c'], ['24 HRS', '#57e0b0'], ['MOTEL', '#ffb347'], ['PIZZA', '#ff4d5a'], ['DINER', '#ffd166'], ['LAUNDRY', '#6fc3ff'],
  ];
  let signCounter = 0;
  for (const side of [-1, 1]) {
    let z = -55;
    let i = 0;
    while (z < 56) {
      const depth = 9.5 + rng() * 5.5;
      const height = 9 + rng() * 15;
      const width = 10;
      const x = side * (19.6 + width / 2);
      const mat = facadeMats[(i + (side > 0 ? 2 : 0)) % facadeMats.length];
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
      bldg.position.set(x, height / 2, z + depth / 2);
      bldg.castShadow = false;
      bldg.receiveShadow = false;
      scene.add(bldg);

      // Roof parapet / AC unit for silhouette variation
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.5, depth + 0.3), roofMat);
      parapet.position.set(x, height + 0.25, z + depth / 2);
      scene.add(parapet);
      if (rng() < 0.75) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(2.2 + rng() * 1.4, 1.0 + rng() * 1.3, 1.8 + rng()), roofMat);
        ac.position.set(x + side * 0.4, height + 1.0, z + depth * (0.25 + rng() * 0.5));
        scene.add(ac);
      }

      // Broken sign on every other building
      if (i % 2 === 0 && signCounter < 8) {
        const [text, color] = signDefs[signCounter % signDefs.length];
        const signMat = new THREE.MeshStandardMaterial({
          map: makeSignTexture(text, color, 50 + signCounter), emissive: new THREE.Color(color),
          emissiveMap: makeSignTexture(text, color, 50 + signCounter), emissiveIntensity: 0.85, roughness: 0.6,
          transparent: true, opacity: 0.92,
        });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.15), signMat);
        sign.position.set(side * (19.6 - 0.03), 3.35, z + depth * 0.5);
        sign.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(sign);
        if (signCounter === 1 || signCounter === 4) {
          animated.push({ type: 'flickerSign', mat: signMat, base: 0.85, phase: rng() * 10 });
        }
        signCounter++;
      }

      // Awning / metal shutter strip for street-level detail
      const awning = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, depth * 0.56), new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.7 }));
      awning.position.set(side * (19.6 - 0.28), 4.02, z + depth * 0.5);
      awning.castShadow = false;
      scene.add(awning);

      // Narrow alley gap
      z += depth + 1.0 + rng() * 0.9;
      i++;
    }
  }

  // ---------- Street lamps ----------
  const lampDefs = [
    [14.2, 14.5], [-14.2, -1.5], [14.2, -17.5], [-14.2, -33], [14.2, 31], [-14.2, 43],
  ];
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b2f, roughness: 0.55, metalness: 0.6 });
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xffb266, transparent: true, opacity: 0.026, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  lampDefs.forEach(([x, z], i) => {
    const side = Math.sign(x);
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 6.4, 9), poleMat);
    pole.position.set(x, 3.2, z);
    pole.castShadow = true;
    g.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.35, 9), poleMat);
    base.position.set(x, 0.4, z);
    g.add(base);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.075, 0.075), poleMat);
    arm.position.set(x - side * 0.85, 6.32, z);
    arm.rotation.z = side * 0.08;
    g.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.3), poleMat);
    head.position.set(x - side * 1.72, 6.22, z);
    g.add(head);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), bulbMat);
    bulb.position.set(x - side * 1.72, 6.14, z);
    bulb.rotation.x = Math.PI / 2;
    g.add(bulb);
    // Volumetric cone
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.3, 6.1, 22, 1, true), shaftMat);
    cone.position.set(x - side * 1.72, 6.12 - 3.05, z);
    cone.renderOrder = 1;
    g.add(cone);
    scene.add(g);

    const light = new THREE.PointLight(0xffad5e, 62, 24, 2);
    light.position.set(x - side * 1.72, 5.85, z);
    scene.add(light);
    flickerLights.push({ light, base: 62, phase: i * 2.1, broken: i === 2 || i === 4 });
  });

  // ---------- Cars ----------
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.94 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x44494e, roughness: 0.35, metalness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a131b, roughness: 0.12, metalness: 0.65, transparent: true, opacity: 0.92 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x515860, roughness: 0.25, metalness: 0.9 });
  const offHeadlightMat = new THREE.MeshStandardMaterial({ color: 0x73776f, roughness: 0.2, metalness: 0.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x410808, roughness: 0.3, emissive: 0x3a0505, emissiveIntensity: 0.5 });
  const policeSideTex = makePoliceSideTexture();
  const carLights = [];

  function createCar(bodyColor, isPolice = false) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.38 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 4.45), bodyMat);
    lower.position.y = 0.62;
    lower.castShadow = true;
    lower.receiveShadow = true;
    g.add(lower);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.13, 1.35), isPolice ? new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.42, metalness: 0.35 }) : bodyMat);
    hood.position.set(0, 0.93, -1.42);
    hood.rotation.x = -0.03;
    hood.castShadow = true;
    g.add(hood);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.12, 0.95), isPolice ? bodyMat : bodyMat);
    trunk.position.set(0, 0.92, 1.68);
    g.add(trunk);

    // Cabin glass volume
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.44, 2.0), glassMat);
    glass.position.set(0, 1.17, 0.22);
    glass.castShadow = true;
    g.add(glass);
    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.09, 1.72), bodyMat);
    roof.position.set(0, 1.43, 0.27);
    roof.castShadow = true;
    g.add(roof);
    // Pillars
    for (const sx of [-1, 1]) {
      for (const pz of [-0.74, 0.16, 1.08]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.13), bodyMat);
        pillar.position.set(sx * 0.82, 1.17, pz + 0.2);
        pillar.rotation.x = pz === -0.74 ? 0.35 : pz === 1.08 ? -0.35 : 0;
        g.add(pillar);
      }
    }
    // Bumpers
    for (const z of [-2.24, 2.24]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.17, 0.16), chromeMat);
      bumper.position.set(0, 0.42, z);
      g.add(bumper);
    }
    // Wheels
    for (const sx of [-1, 1]) {
      for (const wz of [-1.38, 1.4]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.23, 16), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx * 0.93, 0.36, wz);
        wheel.castShadow = true;
        g.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 12), hubMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx * 0.93, 0.36, wz);
        g.add(hub);
      }
    }
    // Lights
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.05), offHeadlightMat);
      hl.position.set(sx * 0.62, 0.75, -2.22);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.05), tailMat);
      tl.position.set(sx * 0.62, 0.76, 2.22);
      g.add(tl);
    }
    // Mirrors
    for (const sx of [-1, 1]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), bodyMat);
      mirror.position.set(sx * 0.99, 1.02, -0.62);
      g.add(mirror);
    }

    if (isPolice) {
      // Push bar
      const barMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.4, metalness: 0.8 });
      for (const sx of [-0.55, 0.55]) {
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), barMat);
        v.position.set(sx, 0.62, -2.42);
        g.add(v);
      }
      for (const y of [0.48, 0.82]) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.06), barMat);
        h.position.set(0, y, -2.44);
        g.add(h);
      }
      // Side POLICE panels
      for (const side of [-1, 1]) {
        const sideMat = new THREE.MeshStandardMaterial({
          map: policeSideTex, transparent: true, roughness: 0.45, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2,
        });
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.58), sideMat);
        panel.position.set(side * 0.966, 0.63, 0.45);
        panel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(panel);
      }
      // Light bar
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.3), barMat);
      barBase.position.set(0, 1.5, 0.28);
      g.add(barBase);
      const redMat = new THREE.MeshStandardMaterial({ color: 0xff1a12, emissive: 0xff120a, emissiveIntensity: 4.5, roughness: 0.25 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x1a5cff, emissive: 0x1048ff, emissiveIntensity: 4.5, roughness: 0.25 });
      const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.14, 0.29), redMat);
      redLamp.position.set(-0.27, 1.59, 0.28);
      g.add(redLamp);
      const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.14, 0.29), blueMat);
      blueLamp.position.set(0.27, 1.59, 0.28);
      g.add(blueLamp);
      const rLight = new THREE.PointLight(0xff2018, 30, 18, 2);
      rLight.position.set(-0.42, 1.95, 0.45);
      g.add(rLight);
      const bLight = new THREE.PointLight(0x2050ff, 30, 18, 2);
      bLight.position.set(0.42, 1.95, 0.45);
      g.add(bLight);
      carLights.push({ rLight, bLight, redMat, blueMat });
    }
    return g;
  }

  // Police cruiser near the player start
  const policeCar = createCar(0xd6d8d3, true);
  policeCar.position.set(7.25, 0, 5.4);
  policeCar.rotation.y = 0.11;
  scene.add(policeCar);
  obstacles.push({ x: 7.25, z: 5.4, r: 2.1 });

  const civCars = [
    [0x1d3a44, -10.7, -7.6, 0.04],
    [0x542321, 10.8, -17.2, -0.06],
    [0x2c3035, -10.3, -29.5, 0.15],
    [0x243a2e, 10.2, 27.5, -0.1],
    [0x3d3528, -10.5, 21, 0.04],
    [0x1b1e24, 10.4, 39, 0.08],
    [0x4b3a2a, -8.8, -42, 0.38],
  ];
  for (const [color, x, z, ry] of civCars) {
    const car = createCar(color, false);
    car.position.set(x, 0, z);
    car.rotation.y = ry;
    scene.add(car);
    obstacles.push({ x, z, r: 2.15 });
  }

  // ---------- Barricades ----------
  const stripeTex = makeStripeTexture();
  const stripeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.5, metalness: 0.6 });
  function makeBarricade() {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.32, 0.09), stripeMat);
    beam.position.y = 1.02;
    beam.castShadow = true;
    g.add(beam);
    const beam2 = beam.clone();
    beam2.position.y = 0.56;
    g.add(beam2);
    for (const sx of [-1.25, 1.25]) {
      for (const sz of [-0.26, 0.26]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.18, 0.07), legMat);
        leg.position.set(sx, 0.52, sz);
        leg.rotation.x = sz > 0 ? 0.32 : -0.32;
        leg.castShadow = true;
        g.add(leg);
      }
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.9), legMat);
      foot.position.set(sx, 0.03, 0);
      g.add(foot);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff9a20, emissive: 0xff6a00, emissiveIntensity: 2.8 }));
    beacon.position.set(1.25, 1.22, 0);
    g.add(beacon);
    return g;
  }
  const barricadeDefs = [[-6.9, -22.5, 0.08], [7.0, -35.5, -0.06], [-7.2, 35.5, 0.1], [6.4, 17.5, -0.04]];
  for (const [x, z, ry] of barricadeDefs) {
    const b = makeBarricade();
    b.position.set(x, 0, z);
    b.rotation.y = ry;
    scene.add(b);
    obstacles.push({ x, z, r: 1.45 });
  }

  // ---------- Sidewalk props ----------
  const dumpsterMat = new THREE.MeshStandardMaterial({ color: 0x1a3228, roughness: 0.65, metalness: 0.35 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x101c17, roughness: 0.7, metalness: 0.3 });
  for (const [x, z, ry] of [[-16.8, -11, 0.08], [16.8, 18, -0.05], [16.5, -27, 0.02]]) {
    const d = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.25, 1.25), dumpsterMat);
    body.position.y = 0.85;
    body.castShadow = true;
    d.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 1.35), lidMat);
    lid.position.set(0, 1.53, -0.03);
    lid.rotation.x = -0.08;
    d.add(lid);
    for (const sx of [-0.85, 0.85]) {
      for (const sz of [-0.45, 0.45]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.2, sz);
        d.add(wheel);
      }
    }
    d.position.set(x, 0.24, z);
    d.rotation.y = ry;
    scene.add(d);
  }
  // Trash bags
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x0d0f10, roughness: 0.38, metalness: 0.05 });
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.32 + rng() * 0.2, 9, 7), bagMat);
    bag.scale.y = 0.75 + rng() * 0.3;
    bag.position.set(side * (15.6 + rng() * 2.0), 0.42, -44 + rng() * 88);
    bag.rotation.y = rng() * 3;
    bag.castShadow = true;
    scene.add(bag);
  }
  // Traffic cones
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd45a17, roughness: 0.7 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xd8d5c4, roughness: 0.6 });
  const coneSpots = [[-4.6, 3.2], [4.1, -8.4], [6.8, -19.5], [-7.6, -27], [-3.6, 28.5], [4.4, 33], [-8.6, 12.5], [2.4, -41]];
  for (const [x, z] of coneSpots) {
    const c = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), coneMat);
    c.add(base);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 12), coneMat);
    cone.position.y = 0.3;
    cone.castShadow = true;
    c.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.09, 12), bandMat);
    band.position.y = 0.34;
    c.add(band);
    c.position.set(x, 0.02, z);
    c.rotation.y = rng() * 3;
    scene.add(c);
  }
  // Fire hydrant
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0x7a1c14, roughness: 0.55, metalness: 0.25 });
  for (const [x, z] of [[-15.4, 9], [15.4, -9], [15.4, 34]]) {
    const h = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.62, 10), hydrantMat);
    body.position.y = 0.5;
    h.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 7), hydrantMat);
    cap.position.y = 0.83;
    h.add(cap);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8), hydrantMat);
    side.rotation.z = Math.PI / 2;
    side.position.y = 0.6;
    h.add(side);
    h.position.set(x, 0.24, z);
    scene.add(h);
  }

  // ---------- Rain ----------
  const rainCount = 620;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  const rainDrops = [];
  for (let i = 0; i < rainCount; i++) {
    const d = {
      x: (rng() - 0.5) * 44, y: rng() * 18, z: -10 + (rng() - 0.5) * 62,
      speed: 15 + rng() * 8, len: 0.35 + rng() * 0.35,
    };
    rainDrops.push(d);
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xa9c0d4, transparent: true, opacity: 0.24, depthWrite: false })
  );
  rain.frustumCulled = false;
  rain.renderOrder = 4;
  scene.add(rain);

  // Preexisting blood trails on the street
  const bloodSpots = [
    [-2.4, -2.8, 1.15], [3.6, -10.5, 0.85], [-5.8, -18, 1.35], [2.0, -27, 0.95],
    [6.4, 10.5, 0.8], [-7.8, 15.5, 1.1], [-1.8, 30.5, 1.0], [8.4, -3.5, 0.75], [4.6, 39, 0.9],
  ];

  function update(dt, time, camera) {
    // Flickering street lamps
    for (const f of flickerLights) {
      if (f.broken) {
        const n = Math.sin(time * 19 + f.phase) * Math.sin(time * 7.3 + f.phase * 2.4);
        const drop = n > 0.72 ? 0.18 + Math.random() * 0.2 : 0.82 + Math.sin(time * 31 + f.phase) * 0.12;
        f.light.intensity = f.base * drop;
      } else {
        f.light.intensity = f.base * (0.94 + Math.sin(time * 2.2 + f.phase) * 0.06);
      }
    }

    // Police light bar sweep
    for (const c of carLights) {
      const redPulse = Math.max(0, Math.sin(time * 6.2));
      const bluePulse = Math.max(0, Math.sin(time * 6.2 + Math.PI));
      c.rLight.intensity = 4 + redPulse * redPulse * 46;
      c.bLight.intensity = 4 + bluePulse * bluePulse * 46;
      c.redMat.emissiveIntensity = 0.6 + redPulse * 5;
      c.blueMat.emissiveIntensity = 0.6 + bluePulse * 5;
    }

    // Animated signs
    for (const a of animated) {
      if (a.type === 'flickerSign') {
        const s = Math.sin(time * 13 + a.phase) + Math.sin(time * 3.1 + a.phase * 0.5);
        a.mat.emissiveIntensity = s > 1.15 ? 0.15 : a.base * (0.85 + Math.sin(time * 27 + a.phase) * 0.15);
      }
    }

    // Rain follows the camera loosely
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const d = rainDrops[i];
      d.y -= d.speed * dt;
      d.x -= 1.6 * dt;
      if (d.y < 0) {
        d.y = 12 + rng() * 7;
        d.x = camera.position.x + (rng() - 0.5) * 42;
        d.z = camera.position.z + (rng() - 0.5) * 56;
      }
      const idx = i * 6;
      pos[idx] = d.x; pos[idx + 1] = d.y; pos[idx + 2] = d.z;
      pos[idx + 3] = d.x + 0.035; pos[idx + 4] = d.y + d.len; pos[idx + 5] = d.z + 0.02;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  return { obstacles, update, bloodSpots };
}
