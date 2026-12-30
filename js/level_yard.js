// Pátio externo, fachada do Complexo VÉU, muro perimetral e veículos.
import * as THREE from 'three';
import { addBoxCollider, addRotCollider } from './batcher.js';
import { addSign, addDecal, addWallDecal, addLightShaft, makeBeacon, addFogSprite } from './level_helpers.js';

const PI = Math.PI;

function container(ctx, B, x, z, ry, key) {
  B.withOrigin(x, z, ry, () => {
    B.box(key, 5.8, 2.6, 2.4, 0, 1.3, 0);
    for (let i = 0; i < 14; i++) {
      const lx = -2.64 + i * .405;
      B.box(key, .085, 2.42, .065, lx, 1.3, 1.225);
      B.box(key, .085, 2.42, .065, lx, 1.3, -1.225);
    }
    for (const lx of [-2.86, 2.86]) for (const ly of [.14, 2.48]) for (const lz of [-1.14, 1.14]) B.box('steelDark', .26, .26, .26, lx, ly, lz);
    B.box('steelDark', 5.96, .12, .12, 0, 2.58, 1.19); B.box('steelDark', 5.96, .12, .12, 0, 2.58, -1.19);
    B.box('steelDark', 5.96, .14, .12, 0, .08, 1.19); B.box('steelDark', 5.96, .14, .12, 0, .08, -1.19);
    // portas traseiras e barras de travamento
    B.box(key, .08, 2.34, 2.16, 2.925, 1.3, 0);
    B.box('steelDark', .05, 2.3, .05, 2.975, 1.3, .05);
    for (const lz of [-.62, .62]) { B.cyl('steel', .035, .035, 2.38, 2.985, 1.3, lz, 'y', 8); B.box('steel', .06, .08, .18, 2.99, 1.25, lz, 0, 0, 0); }
    B.box('redPaint', .07, .32, .34, 2.95, 1.32, .33);
  });
  addRotCollider(ctx.colliders, x, z, 5.98, 2.56, ry, 0, 2.72);
}

function truck(ctx, B, x, z, ry) {
  B.withOrigin(x, z, ry, () => {
    B.box('steelDark', 2.25, .3, 6.9, 0, .8, 0);
    // rodas
    for (const lz of [2.35, -1.35, -2.55]) for (const lx of [-1.16, 1.16]) {
      B.cyl('rubber', .52, .52, .38, lx, .52, lz, 'x', 16);
      B.cyl('steelDark', .24, .24, .4, lx, .52, lz, 'x', 12);
      B.cyl('steel', .1, .1, .42, lx, .52, lz, 'x', 8);
    }
    // cabine
    B.box('oliveMat', 2.2, .72, 1.7, 0, 1.27, 2.3);
    B.box('oliveMat', 2.12, .56, 1.2, 0, 1.32, 3.25);
    B.box('oliveMat', 2.18, .13, 1.65, 0, 2.575, 2.25);
    B.box('glassDark', 1.92, .76, .06, 0, 2.02, 3.06, 0, -.16, 0);
    B.box('glassDark', .05, .62, .8, 1.11, 2.02, 2.4); B.box('glassDark', .05, .62, .8, -1.11, 2.02, 2.4);
    B.box('oliveMat', .07, .8, .1, .99, 2.02, 2.98); B.box('oliveMat', .07, .8, .1, -.99, 2.02, 2.98);
    B.box('blackMetal', 1.7, .42, .08, 0, 1.3, 3.86);
    for (let i = 0; i < 6; i++) B.box('steel', .06, .36, .05, -.64 + i * .256, 1.3, 3.9, 0, 0, 0);
    for (const lx of [-.76, .76]) { B.cyl('steelDark', .16, .16, .12, lx, 1.36, 3.88, 'z', 12); B.cyl('emissiveWarm', .12, .12, .13, lx, 1.36, 3.9, 'z', 12); }
    B.box('steelDark', 2.36, .22, .22, 0, .7, 3.86);
    for (const lx of [-1.16, 1.16]) { B.box('steelDark', .05, .24, .18, lx, 2.0, 3.0); B.box('blackMetal', .07, .3, .2, lx * 1.05, 2.0, 3.12); }
    B.box('steelDark', 2.3, .22, .18, 0, .88, -3.5); B.box('redPaint', .16, .1, .05, -.86, .88, -3.6); B.box('redPaint', .16, .1, .05, .86, .88, -3.6);
    // carroceria e lona
    B.box('steelDark', 2.5, .2, 3.6, 0, 1.16, -.95);
    B.box('oliveMat', 2.48, .52, 3.5, 0, 1.5, -.95);
    for (const lx of [-1.22, 1.22]) B.box('steelDark', .09, .62, 3.5, lx, 1.5, -.95);
    B.add('tarp', new THREE.CylinderGeometry(1.26, 1.26, 3.48, 18, 1, false, 0, PI), 0, 1.62, -.95, PI / 2, 0, 0);
    for (const lz of [-2.6, -1.7, -.8, .1, .72]) {
      B.add('oliveMat', new THREE.TorusGeometry(1.28, .035, 5, 16, PI), 0, 1.62, lz, 0, PI / 2, 0);
    }
    B.box('oliveMat', 2.4, .1, .14, 0, 1.72, -2.72);
    B.cyl('steelDark', .32, .32, 1.25, 1.19, .8, .25, 'z', 12);
    B.box('steelDark', .7, .07, .7, 0, 1.25, 2.0);
  });
  addRotCollider(ctx.colliders, x, z, 2.72, 7.75, ry, 0, 3.0);
  // marcas de sangue e corpos ao redor
  const c = Math.cos(ry), s = Math.sin(ry);
  const wp = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const [ax, az] = wp(-2.05, 1.4); addDecal(ctx, ax, az, 1.9, .6, 1, .04, 1.5, 1);
  const [bx, bz] = wp(1.9, -.7); addDecal(ctx, bx, bz, 2.2, 2.1, 0, .04, 1, .7);
}

function watchtower(ctx, B, x, z) {
  B.withOrigin(x, z, 0, () => {
    for (const lx of [-1.05, 1.05]) for (const lz of [-1.05, 1.05]) {
      B.cyl('steelDark', .11, .13, 4.7, lx, 2.35, lz, 'y', 8);
      B.box('concreteDark', .5, .25, .5, lx, .125, lz);
    }
    for (const side of [-1, 1]) {
      B.box('steelDark', .1, .1, 2.3, side * 1.05, 1.25, 0, 0, .78, 0);
      B.box('steelDark', .1, .1, 2.3, side * 1.05, 1.25, 0, 0, -.78, 0);
      B.box('steelDark', 2.3, .1, .1, 0, 2.3, side * 1.05, 0, 0, .78);
      B.box('steelDark', 2.3, .1, .1, 0, 3.35, side * 1.05, 0, 0, -.78);
    }
    B.box('grate', 3.0, .18, 3.0, 0, 4.65, 0);
    B.box('steelDark', 3.05, .16, .12, 0, 4.73, 1.46); B.box('steelDark', 3.05, .16, .12, 0, 4.73, -1.46);
    // guarda-corpo
    for (const s of [-1, 1]) {
      B.box('steelDark', 3.0, .08, .08, 0, 5.75, s * 1.42); B.box('steelDark', .08, .08, 3.0, s * 1.42, 5.75, 0);
      for (const k of [-1.2, -.4, .4, 1.2]) { B.box('steelDark', .07, 1.05, .07, k, 5.25, s * 1.42); B.box('steelDark', .07, 1.05, .07, s * 1.42, 5.25, k); }
    }
    // guarita
    B.box('metalPanel', 2.4, 1.55, 2.2, 0, 5.64, -.15);
    B.box('blackMetal', 2.48, .1, 2.28, 0, 6.44, -.15);
    B.box('blackMetal', 2.7, .12, 2.7, 0, 6.62, 0);
    B.box('metalRust', 2.84, .08, 2.84, 0, 6.72, 0, 0, 0, .02);
    B.box('glassDark', 1.2, .5, .06, 0, 6.05, .97);
    B.box('glassDark', .06, .5, 1.2, 1.22, 6.05, -.1);
    // holofote
    B.box('steelDark', .5, .42, .56, .45, 5.55, 1.15);
    B.cyl('steelDark', .24, .3, .16, .45, 5.55, 1.48, 'z', 14);
    B.cyl('emissiveWarm', .21, .21, .03, .45, 5.55, 1.57, 'z', 14);
    B.box('steelDark', .06, .42, .06, .45, 5.2, 1.25);
    // escada
    for (const lz of [-.45, .45]) B.box('steelDark', .06, 4.7, .06, 1.52, 2.35, lz);
    for (let i = 0; i < 13; i++) B.box('steelDark', .07, .05, .92, 1.52, .3 + i * .34, 0);
    // rede de camuflagem
    B.add('tarp', new THREE.ConeGeometry(1.9, 1.6, 8, 1, true), 0, 7.35, 0, 0, .4, 0, 1, 1, .95);
  });
  addBoxCollider(ctx.colliders, x - 1.45, x + 1.45, z - 1.45, z + 1.45, 0, 4.8);
  addLightShaft(ctx, x + .45, 5.35, z + 2.4, 7.5, .28, 4.2, 0xffc78a, .055, -.42, .08);
  makeBeacon(ctx, x, 7.9, z, 0xff2a1e, { scale: .9, speed: .8, opacity: .06 });
}

function sandbags(ctx, B, x, z, ry, len, rows = 2) {
  const r = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  B.withOrigin(x, z, ry, () => {
    for (let row = 0; row < rows; row++) {
      const y = .17 + row * .28, off = row % 2 ? .28 : 0, step = .55;
      for (let lx = -len / 2 + .28 + off; lx <= len / 2 - .22; lx += step) {
        B.add('sandbag', new THREE.SphereGeometry(.36, 9, 6), lx + (r() - .5) * .05, y, (r() - .5) * .09, 0, (r() - .5) * .35, (r() - .5) * .15, 1, .58, .86);
      }
    }
    for (let lx = -len / 2 + .85; lx < len / 2; lx += 1.45) B.box('wood', .08, rows * .28 + .28, .72, lx, (rows * .28 + .2) / 2, 0);
  });
  addRotCollider(ctx.colliders, x, z, len, .78, ry, 0, rows * .29 + .15);
}

function barrier(ctx, B, x, z, ry) {
  B.withOrigin(x, z, ry, () => {
    B.box('concrete', 1.0, .32, 2.75, 0, .16, 0);
    B.box('concrete', .62, .78, 2.55, 0, .71, 0);
    B.box('concrete', .38, .36, 2.5, 0, 1.14, 0);
    B.box('hazard', .4, .16, 1.1, 0, 1.22, 0);
    B.box('steelDark', .9, .12, .12, 0, .8, 1.3); B.box('steelDark', .9, .12, .12, 0, .8, -1.3);
  });
  addRotCollider(ctx.colliders, x, z, 1.0, 2.78, ry, 0, 1.35);
}

function crate(ctx, B, x, z, size, ry, key = 'wood', stack = 1, withCollider = true) {
  B.withOrigin(x, z, ry, () => {
    for (let s = 0; s < stack; s++) {
      const y = s * size * .98 + size / 2;
      B.box(key, size, size * .98, size, (s ? .08 : 0), y, 0);
      const k = size / 2 + .02, t = .075;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        B.box('steelDark', t, size * 1.0, t, sx * k, y, sz * k);
        B.box('steelDark', t, t, size * .98, sx * k, y + size * .44, sz * k * .5);
      }
      B.box('steelDark', size + .04, t, t, 0, y + size * .44, k); B.box('steelDark', size + .04, t, t, 0, y - size * .44, k);
      if (key === 'oliveMat') B.box('yellowPaint', size * .35, size * .16, .03, 0, y + .1, k + .01);
    }
  });
  if (withCollider) addRotCollider(ctx.colliders, x, z, size + .1, size + .1, ry, 0, size * stack);
}

function barrel(ctx, B, x, z, key = 'redPaint', tipped = false, ry = 0, withCollider = true) {
  B.withOrigin(x, z, ry, () => {
    if (tipped) {
      B.cyl(key, .31, .31, .94, 0, .31, 0, 'x', 14);
      for (const lx of [-.28, .28]) B.cyl('steelDark', .32, .32, .05, lx, .31, 0, 'x', 14);
      B.cyl('blackMetal', .025, .025, .96, 0, .31, .24, 'x', 8);
    } else {
      B.cyl(key, .31, .31, .94, 0, .47, 0, 'y', 14);
      for (const ly of [.22, .72]) B.cyl('steelDark', .325, .325, .05, 0, ly, 0, 'y', 14);
      B.cyl('steelDark', .25, .25, .025, 0, .955, 0, 'y', 14);
      B.cyl('blackMetal', .035, .035, .03, .16, .97, 0, 'y', 8);
      if (key === 'greenPaint') B.cyl('slime', .26, .26, .02, 0, .975, 0, 'y', 14);
    }
  });
  if (withCollider) { if (tipped) addRotCollider(ctx.colliders, x, z, 1.0, .66, ry, 0, .62); else addBoxCollider(ctx.colliders, x - .32, x + .32, z - .32, z + .32, 0, .96); }
}

function deadSoldier(ctx, B, x, z, ry, cloth = 'clothOlive', helmet = true) {
  B.withOrigin(x, z, ry, () => {
    B.sphere(cloth, .32, 0, .2, 0, 1.25, .55, .8, 0, .2);
    B.sphere('armor', .27, .0, .28, 0, 1.05, .6, .9);
    B.sphere('skinPale', .14, .5, .19, .05, 1, .9, .9);
    if (helmet) B.sphere('armor', .18, .52, .24, .03, 1, .7, 1);
    B.cyl(cloth, .1, .11, .68, -.5, .11, .2, 'x', 8); B.cyl(cloth, .1, .1, .64, -.48, .11, -.2, 'x', 8);
    B.cyl(cloth, .085, .08, .56, .12, .14, -.42, 'x', 8); B.cyl('skinPale', .075, .07, .5, .38, .12, .4, 'x', 8);
    B.box('steelDark', .6, .08, .06, .15, .11, -.74, .3);
    B.sphere('gore', .3, .15, .012, .1, 1.6, .08, 1.2);
    B.sphere('fleshDark', .11, .25, .11, -.1, 1.4, .6, 1);
  });
}

export function buildYard(ctx, B) {
  const { scene, M, signs, colliders } = ctx;

  // ───────────── pisos ─────────────
  B.floor('asphalt', 47, 43, 0, -.012, 33.6, 0, 4);
  // poças d'água
  const puddle = (x, z, sx, sz, ry = 0, green = false, y = .012) => {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 28), green ? M.puddleGreen : M.puddle);
    mesh.scale.set(sx, sz, 1); mesh.rotation.set(-PI / 2, 0, ry); mesh.position.set(x, y, z); mesh.renderOrder = 1; scene.add(mesh);
  };
  ctx.addPuddle = puddle;
  puddle(-3.4, 30.2, 3.3, 1.45, .3); puddle(5.9, 37.2, 2.3, 1.1, -.35); puddle(-9.6, 24.7, 2.5, .95, .2);
  puddle(15.3, 23.8, 2.0, .85, .55); puddle(-14.3, 44.1, 1.9, .78, .1); puddle(1.6, 42.1, 1.35, .62, -.2);
  puddle(7.8, 19.0, 1.6, .7, .1); puddle(-4.4, 45.8, 1.5, .55, .5); puddle(16.6, 46.0, 1.4, .6, -.4);

  // ───────────── muro perimetral do pátio ─────────────
  B.box('concrete', .9, 3.9, 37.2, -20.45, 1.95, 34.3);
  B.box('concrete', .9, 3.9, 37.2, 20.45, 1.95, 34.3);
  B.box('concrete', 41.8, 3.9, .9, 0, 1.95, 52.45);
  for (const x of [-20.45, 20.45]) for (let z = 18.0; z <= 51; z += 6.5) {
    B.box('concreteDark', 1.16, 4.35, .9, x, 2.17, z);
    B.box('steelDark', 1.28, .16, 1.02, x, 4.42, z);
  }
  for (let x = -19; x <= 19; x += 6.3) B.box('concreteDark', .9, 4.35, 1.16, x, 2.17, 52.45);
  // arame farpado / concertina
  for (let z = 16.6; z < 52.2; z += .68) {
    for (const s of [-1, 1]) {
      B.add('steelDark', new THREE.TorusGeometry(.3, .014, 4, 9), s * 20.38, 4.45 + Math.sin(z * 2.1) * .05, z, 0, PI / 2, .5);
      B.add('steelDark', new THREE.TorusGeometry(.24, .012, 4, 9), s * 20.55, 4.58 + Math.cos(z * 1.7) * .05, z + .2, .4, PI / 2, -.4);
    }
  }
  for (let x = -20.1; x < 20.3; x += .68) {
    B.add('steelDark', new THREE.TorusGeometry(.3, .014, 4, 9), x, 4.45 + Math.sin(x * 2.1) * .05, 52.4, .4, 0, .5);
    B.add('steelDark', new THREE.TorusGeometry(.24, .012, 4, 9), x + .2, 4.58 + Math.cos(x * 1.7) * .05, 52.56, -.3, 0, -.4);
  }
  addBoxCollider(colliders, -21.0, -19.9, 16.0, 52.9, 0, 4.6);
  addBoxCollider(colliders, 19.9, 21.0, 16.0, 52.9, 0, 4.6);
  addBoxCollider(colliders, -21.0, 21.0, 51.95, 52.95, 0, 4.6);

  // portão traseiro (extração) — barras de ferro e arco
  B.withOrigin(0, 51.95, 0, () => {
    for (const x of [-4.5, 4.5]) { B.box('concreteDark', 1.1, 4.7, 1.2, x, 2.35, 0); B.box('hazard', 1.12, .55, 1.22, x, .32, 0); }
    for (let x = -4.0; x <= 4.0; x += .32) { B.cyl('steelDark', .045, .045, 3.6, x, 2.0, 0, 'y', 8); }
    for (const y of [.35, 1.7, 3.65]) B.box('steelDark', 8.2, .14, .14, 0, y, 0);
    B.box('blackMetal', 4.8, .95, .18, 0, 4.2, -.12);
    B.box('emissiveWarm', 2.2, .09, .04, 0, 3.72, .35);
  });
  addSign(ctx, 'veuLogoRed', 3.4, 0, 4.2, 50.72, PI); // visível de dentro do pátio olhando para trás? face -Z: rot PI
  // placa na face interna do muro traseiro (olhando para -Z)
  addWallDecal(ctx, 8.2, 2.25, 51.95, 4.5, PI, 0, 1.0, .06, .0);

  // ───────────── fachada do Complexo VÉU ─────────────
  // paredes frontais (deixando o vão do portão x ∈ [-6, 6])
  for (const s of [-1, 1]) {
    B.box('concreteDark', 14.4, 6.7, .8, s * 13.2, 3.35, 16.25);
    B.box('concrete', 14.4, 1.2, .9, s * 13.2, .6, 16.25); // rodapé
  }
  B.box('concreteDark', 12.2, 1.95, .8, 0, 5.72, 16.25); // viga sobre o portão
  // pórtico e pilastras
  for (const x of [-17.1, -11.0, -7.0, 7.0, 11.0, 17.1]) B.box('concreteDark', 1.16, 6.7, 1.15, x, 3.35, 16.7);
  B.box('concreteDark', 42.0, .62, 1.35, 0, 6.35, 16.78);
  B.box('concreteDark', 42.0, .22, 17.0, 0, 6.9, 8.2); // beiral / teto exterior
  B.box('blackMetal', 5.5, 1.9, .22, 0, 5.75, 16.81);
  // faixa de perigo no piso do portão
  B.box('hazard', 12.4, .07, 1.0, 0, .035, 16.1);
  B.box('hazard', 12.4, .3, .16, 0, .15, 15.82);
  // colunas de perigo ladeando o portão
  for (const s of [-1, 1]) {
    B.box('hazard', .34, 4.55, .5, s * 6.38, 2.28, 16.55);
    B.box('emissiveRed', .1, 3.9, .1, s * 7.35, 2.65, 16.98);
    B.box('blackMetal', .26, 4.3, .16, s * 7.35, 2.65, 16.88);
    B.box('steelDark', .3, .12, .3, s * 7.35, 4.84, 16.94);
  }
  // portas blindadas escancaradas
  for (const s of [-1, 1]) {
    B.withOrigin(s * 7.3, 14.6, s * -.26, () => {
      B.box('metalPanel', .28, 4.5, 2.7, 0, 2.3, 0);
      for (let i = 0; i < 4; i++) B.box('metalRust', .32, .16, 2.5, 0, .6 + i * 1.12, 0);
      B.box('hazard', .31, .34, 2.72, 0, .25, 0);
      B.box('steelDark', .34, 2.4, .16, 0, 2.3, 1.12); B.box('steelDark', .34, 2.4, .16, 0, 2.3, -1.12);
    });
    addBoxCollider(colliders, s > 0 ? 6.5 : -8.7, s > 0 ? 8.7 : -6.5, 12.8, 15.5, 0, 4.5);
  }
  // letreiros da fachada
  addSign(ctx, 'veuLogo', 10.4, 0, 5.78, 16.94);
  addSign(ctx, 'zone', 5.2, 0, 3.96, 16.94);
  addSign(ctx, 'warning', 4.2, -10.4, 2.92, 16.96);
  addSign(ctx, 'danger', 4.3, 10.4, 2.92, 16.96);
  // luminárias da fachada
  for (const x of [-12.3, 12.3]) {
    B.box('blackMetal', 1.05, .2, .48, x, 4.85, 17.0);
    B.box('emissiveWarm', .85, .06, .3, x, 4.73, 17.02);
    addLightShaft(ctx, x, 4.72, 18.4, 6.4, .22, 3.4, 0xffc88f, .043, -.48, 0);
  }

  // ───────────── veículos e contêineres ─────────────
  container(ctx, B, -12.8, 37.3, .1, 'metalMaroon');
  container(ctx, B, 12.9, 37.5, -.12, 'metalTeal');
  container(ctx, B, 15.7, 44.3, 1.18, 'metalTan');
  addSign(ctx, 'noEntry', 2.55, -12.17, 1.72, 38.7, .1);
  addSign(ctx, 'hand', 2.15, 12.36, 1.66, 38.95, -.12);
  // barro / sangue escorrendo do contêiner vermelho
  addWallDecal(ctx, -10.9, 1.1, 38.68, 1.5, .1, 0, 1.2, .2, .85);
  addWallDecal(ctx, -14.6, .4, 36.0, 1.2, -.6, 1, 1, .1, .7);

  truck(ctx, B, 10.1, 27.4, .1);
  watchtower(ctx, B, -17.0, 28.4);

  // barreiras de concreto no eixo central
  barrier(ctx, B, -2.9, 33.2, .07); barrier(ctx, B, 3.05, 31.9, -.1);
  barrier(ctx, B, -3.45, 38.1, .08); barrier(ctx, B, 2.25, 40.9, -.04);
  barrier(ctx, B, -15.5, 21.3, 1.2);
  // sacos de areia junto ao portão
  sandbags(ctx, B, -8.9, 20.7, .06, 3.1, 3); sandbags(ctx, B, 8.9, 20.4, -.08, 2.9, 3);
  sandbags(ctx, B, -17.5, 45.6, 1.45, 2.7, 2); sandbags(ctx, B, 18.3, 32.0, 1.5, 2.2, 2);
  // caixotes
  crate(ctx, B, -17.4, 39.1, 1.15, .12, 'wood', 2);
  crate(ctx, B, -15.9, 39.6, .85, -.25, 'oliveMat', 1);
  crate(ctx, B, -16.2, 46.5, 1.0, .35, 'wood', 1);
  crate(ctx, B, 16.9, 39.2, 1.05, -.2, 'wood', 2);
  crate(ctx, B, 17.8, 37.8, .8, .3, 'oliveMat', 1);
  crate(ctx, B, 14.4, 19.2, .95, .14, 'oliveMat', 2);
  crate(ctx, B, 13.1, 19.45, .72, -.3, 'wood', 1);
  crate(ctx, B, -14.8, 18.6, 1.0, .08, 'oliveMat', 1);
  crate(ctx, B, -13.5, 18.8, .65, .45, 'wood', 1);
  // tambores
  barrel(ctx, B, 7.7, 31.7, 'redPaint', true, .55);
  barrel(ctx, B, 12.9, 31.6, 'oliveMat', false, 0);
  barrel(ctx, B, 13.6, 31.85, 'redPaint', false, 0);
  barrel(ctx, B, 13.2, 32.55, 'greenPaint', false, 0);
  barrel(ctx, B, -18.7, 34.1, 'greenPaint', false, 0);
  barrel(ctx, B, -18.2, 34.9, 'metalRust', false, 0);
  barrel(ctx, B, -11.6, 18.0, 'redPaint', false, 0);
  barrel(ctx, B, 18.6, 41.5, 'oliveMat', true, 2.2);
  // holofotes móveis (torres de luz) no pátio
  for (const [x, z, ry] of [[-16.2, 22.0, .5], [16.8, 22.4, -.4]]) {
    B.withOrigin(x, z, ry, () => {
      B.cyl('steelDark', .07, .08, 5.2, 0, 2.6, 0, 'y', 8);
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; addStrut(B, .09, 2.8, Math.cos(a) * .55, 1.2, Math.sin(a) * .55, Math.sin(a) * -.14, Math.cos(a) * .14); }
      B.box('blackMetal', 1.1, .55, .38, 0, 5.25, 0);
      for (const lx of [-.33, 0, .33]) { B.cyl('steelDark', .2, .23, .14, lx, 5.25, .25, 'z', 12); B.cyl('emissiveWarm', .17, .17, .04, lx, 5.25, .33, 'z', 12); }
    });
    addBoxCollider(colliders, x - .48, x + .48, z - .48, z + .48, 0, 5.3);
    addLightShaft(ctx, x, 5.15, z, 7.2, .3, 3.4, 0xffd2a0, .05, -ry * .35, .1);
  }
  // tenda de triagem / lona
  B.withOrigin(-15.8, 48.7, .25, () => {
    for (const lx of [-1.3, 1.3]) for (const lz of [-1.1, 1.1]) B.cyl('steelDark', .045, .045, 2.5, lx, 1.25, lz, 'y', 8);
    B.add('tarp', new THREE.ConeGeometry(2.25, 1.1, 4, 1), 0, 2.85, 0, 0, PI / 4, 0, 1, 1, .86);
    B.box('tarp', .05, 1.9, .05, -1.3, 1.3, 1.1); B.box('tarp', .05, 1.9, .05, 1.3, 1.3, -1.1);
  });
  addFogSprite(ctx, -6, 1.2, 28, 15, 0x7f9ca3, .12, { speed: .1 });
  addFogSprite(ctx, 7, .9, 41, 12, 0x8ca7aa, .1, { speed: .14, phase: 2.2 });
  addFogSprite(ctx, -12, 1.5, 46, 12, 0x6f8c95, .11, { speed: .08, phase: 4.1 });

  // ───────────── corpos, sangue e rastros ─────────────
  deadSoldier(ctx, B, 7.0, 18.9, .55, 'clothOlive');
  deadSoldier(ctx, B, -1.2, 13.8, -.4, 'clothOlive');
  deadSoldier(ctx, B, -5.2, 24.8, .2, 'clothOlive');
  deadSoldier(ctx, B, 6.1, 36.7, 2.6, 'clothOlive');
  deadSoldier(ctx, B, 12.1, 26.2, -.8, 'cloth', false);
  // decalques de sangue no pátio
  addDecal(ctx, 6.6, 18.3, 2.6, .4, 0, .036, 1.4, .85);
  addDecal(ctx, -1.3, 13.2, 2.2, 1.2, 1, .05, 1.1, .8);
  addDecal(ctx, -5.6, 24.2, 2.0, 2.0, 2, .036, 1.2, .75);
  addDecal(ctx, 5.8, 36.2, 3.0, .8, 0, .036, 1.6, .8);
  addDecal(ctx, -11.0, 25.0, 2.4, .4, 1, .036, 1, .55);
  addDecal(ctx, -8.6, 22.9, 1.5, 2.4, 3, .036, 1.1, .5);
  addDecal(ctx, 2.8, 35.4, 2.2, 1.4, 0, .036, .9, 1.4);
  addDecal(ctx, 9.4, 43.6, 1.8, .2, 2, .036, 1.2, .8);
  addDecal(ctx, -16.2, 30.0, 1.8, 1.1, 3, .036, .9, 1.1);
  addWallDecal(ctx, -6.4, 1.6, 38.3, 1.7, .3, 0, 1.4, .3, .82);
  addWallDecal(ctx, 11.7, 1.5, 38.6, 1.9, -.3, 2, 1.1, .2, .85);
  // poças luminosas tóxicas perto dos tambores
  puddle(13.2, 32.95, .85, .45, .3, true, .016); puddle(-18.5, 34.6, .8, .4, 1.2, true, .016);

  // rain will be provided by effects; guard reference
  ctx.yardPuddleCount = 9;
}

// pequeno apoio para pernas das torres de luz
function addStrut(B, th, len, x, y, z, rz, rx) {
  B.add('steelDark', new THREE.BoxGeometry(th, len, th), x, y, z, rx, 0, rz, 1, 1, 1);
}
