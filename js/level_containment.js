// Setor de contenção: celas, biomassa, ninho do CARNIÇAL e o Núcleo Ômega.
import * as THREE from 'three';
import { addBoxCollider, addRotCollider } from './batcher.js';
import { addSign, addDecal, addWallDecal, addLightShaft, makeBeacon } from './level_helpers.js';
import { corePedestal } from './level_interior.js';
import { CORES } from './data.js';

const PI = Math.PI;

function pillar(ctx, B, x, z, h = 6.12) {
  B.box('concreteDark', .95, h, .95, x, h / 2, z);
  B.box('hazard', 1.0, .95, 1.0, x, .5, z);
  B.box('steelDark', 1.08, .22, 1.08, x, 3.25, z);
  B.box('steelDark', 1.08, .2, 1.08, x, .12, z);
  B.box('yellowPaint', 1.0, .08, 1.0, x, 1.0, z);
  addBoxCollider(ctx.colliders, x - .58, x + .58, z - .58, z + .58, 0, h);
}

function cage(ctx, B, x, z, ry = 0, w = 2.5, d = 1.65, h = 2.65, body = true, rseed = 1) {
  B.withOrigin(x, z, ry, () => {
    B.box('concreteDark', w + .24, .14, d + .24, 0, .07, 0);
    B.box('hazard', w + .16, .1, .08, 0, .86, d / 2 + .03);
    // moldura
    const rail = .08;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box('steelDark', .09, h, .09, sx * w / 2, h / 2 + .1, sz * d / 2);
    for (const y of [.16, h + .1]) {
      for (const sz of [-1, 1]) B.box('steelDark', w + .12, rail, rail, 0, y, sz * d / 2);
      for (const sx of [-1, 1]) B.box('steelDark', rail, rail, d + .12, sx * w / 2, y, 0);
    }
    // grades do painel frontal e traseiro
    const n = Math.round(w / .25);
    for (let i = 1; i < n; i++) {
      const lx = -w / 2 + i * w / n;
      B.cyl('steelDark', .028, .028, h, lx, h / 2 + .1, d / 2, 'y', 6);
      B.cyl('steelDark', .028, .028, h, lx, h / 2 + .1, -d / 2, 'y', 6);
    }
    const m = Math.max(2, Math.round(d / .27));
    for (let i = 1; i < m; i++) {
      const lz = -d / 2 + i * d / m;
      B.cyl('steelDark', .028, .028, h, w / 2, h / 2 + .1, lz, 'y', 6);
      B.cyl('steelDark', .028, .028, h, -w / 2, h / 2 + .1, lz, 'y', 6);
    }
    // barras de reforço do teto
    for (const lx of [-w / 4, 0, w / 4]) { B.box('steelDark', .055, .055, d, lx, h + .1, 0); B.box('steelDark', .055, .055, w, lx * .5, h + .1, 0, PI / 2); }
    // fechadura / corrente
    B.box('steel', .2, .24, .12, w / 2 - .2, 1.35, d / 2 + .07); B.box('redPaint', .08, .08, .03, w / 2 - .2, 1.36, d / 2 + .14);
    B.add('steelDark', new THREE.TorusGeometry(.11, .022, 5, 10), w / 2 - .09, 1.24, d / 2 + .08, .5, 0, .2);
    // ocupante
    if (body) {
      const r = (() => { let s = rseed * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      B.add('fleshDark', new THREE.SphereGeometry(.3, 10, 8), -.2 + r() * .2, .46, .02, 0, 0, .8, 1.5, .82, 1.7);
      B.add('flesh', new THREE.SphereGeometry(.17, 10, 8), .3, .34, .25, 0, r() * 3, 0, 1, .85, 1);
      B.cyl('bone', .022, .03, .62, .1, .25, -.25, 'x', 6); B.cyl('bone', .022, .03, .5, -.45, .22, .3, 'x', 6);
      B.sphere('gore', .26, -.05, .24, .1, 1.5, .35, 1.1);
      if (r() > .45) B.sphere('emissiveGreen', .04, .34, .38, .4, 1, 1, 1, 0, 0, 6);
    }
  });
  addRotCollider(ctx.colliders, x, z, w + .22, d + .22, ry, 0, h + .2);
}

function biomassClump(B, x, y, z, s = 1, seed = 1) {
  const r = (() => { let a = seed * 9301 + 49297; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 7; i++) {
    const px = x + (r() - .5) * 1.5 * s, py = y + (r() - .5) * 1.0 * s, pz = z + (r() - .5) * 1.1 * s, rad = (.3 + r() * .42) * s;
    B.sphere(i % 3 === 0 ? 'flesh' : 'fleshDark', rad, px, py, pz, 1 + r() * .5, .8 + r() * .5, 1 + r() * .35, r() * 2, r() * 6, 9);
  }
  for (let i = 0; i < 4; i++) {
    B.sphere(i === 0 ? 'slime' : 'gore', (.11 + r() * .08) * s, x + (r() - .5) * 1.2 * s, y + (r() - .5) * .6 * s, z + (r() - .5) * .9 * s, 1, 1, 1, 0, 0, 8);
  }
}

function deadBodyPile(B, x, z, ry = 0, cloth = 'clothOlive', seed = 1) {
  B.withOrigin(x, z, ry, () => {
    B.sphere(cloth, .32, 0, .2, 0, 1.3, .55, .85, 0, .3);
    B.sphere('armor', .27, 0, .29, 0, 1.05, .58, .9);
    B.sphere('skinPale', .14, .52, .18, .04, 1, .86, .92, .2);
    B.cyl(cloth, .1, .11, .7, -.55, .11, .22, 'x', 8); B.cyl(cloth, .1, .09, .64, -.52, .11, -.22, 'x', 8);
    B.cyl(cloth, .08, .075, .55, .14, .14, -.45, 'x', 8); B.cyl('flesh', .085, .07, .5, .42, .13, .43, 'x', 8);
    B.sphere('gore', .3, .12, .012, .1, 1.7, .08, 1.25);
    B.sphere('fleshDark', .16, .35, .13, -.12, 1.2, .65, 1);
  });
}

function nestDais(ctx, B) {
  // plataforma circular do ninho em (0, -36)
  B.cyl('grate', 5.7, 5.9, .18, 0, .1, -36, 'y', 32);
  B.torus('steelDark', 5.72, .14, 0, .22, -36, 'y');
  B.torus('yellowPaint', 5.95, .045, 0, .207, -36, 'y');
  B.torus('hazard', 4.7, .08, 0, .215, -36, 'y');
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * PI * 2;
    B.box('steelDark', .55, .08, 2.4, Math.cos(a) * 4.25, .215, -36 + Math.sin(a) * 4.25, -a + PI / 2);
    B.box(i % 2 ? 'redPaint' : 'yellowPaint', .1, .03, 2.0, Math.cos(a + .12) * 4.45, .27, -36 + Math.sin(a + .12) * 4.45, -a + PI / 2);
  }
  // anel de contenção quebrado na parede dos fundos
  B.add('gunmetal', new THREE.TorusGeometry(3.05, .42, 10, 30), 0, 3.25, -43.0, 0, 0, 0);
  B.add('steelDark', new THREE.TorusGeometry(3.2, .1, 6, 30), 0, 3.25, -43.25, 0, 0, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; B.box('steelDark', .55, .9, .5, Math.cos(a) * 3.05, 3.25 + Math.sin(a) * 3.05, -43.0, 0, 0, a - PI / 2); }
  B.add('gunmetal', new THREE.TorusGeometry(3.75, .12, 6, 30, PI), 0, 3.25, -43.5, 0, 0, 0);
  for (const sx of [-1, 1]) { B.box('metalPanel', .75, 3.4, .75, sx * 3.3, 1.7, -43.1); B.box('hazard', .79, .45, .79, sx * 3.3, .35, -43.1); addBoxCollider(ctx.colliders, sx * 3.3 - .45, sx * 3.3 + .45, -43.5, -42.7, 0, 3.5); }
  // correntes e cabos
  for (const [cx, cz] of [[-2.6, -41.6], [2.7, -41.2], [-1.4, -42.2], [1.5, -42.4], [-4.5, -38.6], [4.4, -39.2]]) {
    B.cyl('steelDark', .045, .045, 2.5, cx, 5.0, cz, 'y', 6);
    for (let k = 0; k < 4; k++) B.add('steelDark', new THREE.TorusGeometry(.09, .028, 5, 8), cx, 5.7 - k * .35, cz, 0, k % 2 ? PI / 2 : 0, .4);
  }
  for (const [px, pz] of [[0, -40.4], [1.4, -39.8], [-1.6, -40.1]]) {
    B.tube('fleshDark', [[px, 6.05, pz], [px + .25, 5.2, pz - .2], [px - .1, 4.3, pz - .7], [px, 3.4, -42.0]], .13, 14, 6);
  }
}

export function buildContainment(ctx, B) {
  const { colliders } = ctx;

  // ───────────── pórtico de entrada da contenção ─────────────
  for (const s of [-1, 1]) {
    B.box('metalPanel', .62, 5.55, .75, s * 11.25, 2.775, -12.7);
    B.box('hazard', .66, 1.2, .79, s * 11.25, .62, -12.7);
    B.box('steelDark', .78, .35, .9, s * 11.25, 3.9, -12.7);
    B.box('emissiveRed', .12, .5, .1, s * 11.25, 4.55, -12.26);
    addBoxCollider(colliders, s * 11.25 - .42, s * 11.25 + .42, -13.1, -12.28, 0, 5.6);
  }
  B.box('metalPanel', 23.1, .6, .72, 0, 5.75, -12.7);
  B.box('hazard', 23.1, .13, .76, 0, 5.41, -12.7);
  B.box('steelDark', 6.7, .12, .16, 0, 5.42, -12.26);
  addSign(ctx, 'containment', 5.3, 0, 4.62, -12.27);
  for (const s of [-1, 1]) { B.cyl('steelDark', .035, .035, .28, s * 2.5, 5.3, -12.5, 'y', 6); }
  // luzes de emergência no pórtico
  for (const x of [-8.2, 8.2]) {
    B.box('blackMetal', .95, .22, .42, x, 5.45, -13.1);
    B.box('emissiveRed', .8, .06, .3, x, 5.32, -13.12);
  }

  // ───────────── pilares, celas e corredores ─────────────
  pillar(ctx, B, -10.9, -15.3); pillar(ctx, B, 10.9, -15.3);
  pillar(ctx, B, -10.9, -27.3); pillar(ctx, B, 10.9, -27.3);
  pillar(ctx, B, -11.3, -38.2); pillar(ctx, B, 11.3, -38.2);

  cage(ctx, B, -18.25, -15.4, 0, 2.5, 1.65, 2.65, true, 1);
  cage(ctx, B, -18.25, -18.45, 0, 2.5, 1.65, 2.65, false, 2);
  cage(ctx, B, -18.25, -24.6, 0, 2.5, 1.65, 2.65, true, 3);
  cage(ctx, B, -18.25, -27.8, 0, 2.5, 1.65, 2.65, true, 4);
  cage(ctx, B, 18.25, -15.4, 0, 2.5, 1.65, 2.65, true, 5);
  cage(ctx, B, 18.25, -18.5, 0, 2.5, 1.65, 2.65, true, 6);
  cage(ctx, B, 18.25, -25.1, 0, 2.5, 1.65, 2.65, false, 7);
  cage(ctx, B, 18.25, -30.0, 0, 2.5, 1.65, 2.65, true, 8);
  // luzinhas vermelhas sobre as celas
  for (const [lx, lz] of [[-18.25, -15.4], [-18.25, -24.6], [18.25, -15.4], [18.25, -30.0]]) {
    B.box('blackMetal', .3, .12, .3, lx, 3.25, lz); B.box('emissiveRed', .16, .05, .16, lx, 3.17, lz);
  }

  // dutos e vigas extras no teto da contenção
  for (const z of [-17.5, -23.0, -29.0, -34.5, -39.5]) {
    B.cyl('metalRust', .24, .24, 38.5, 0, 5.72, z, 'x', 10);
    for (let x = -17; x <= 17; x += 5.7) B.box('steelDark', .22, .52, .6, x, 5.85, z);
    B.box('metalRust', .34, .34, .18, -15.5, 5.72, z, 0, 0, 0);
  }
  for (const x of [-8.6, 8.6]) B.cyl('pipe', .16, .16, 31, x, 5.4, -28.0, 'z', 8);
  // luminárias vermelhas de emergência
  for (let i = 0; i < 7; i++) {
    const z = -15.5 - i * 4.25;
    for (const s of [-1, 1]) { B.box('blackMetal', .3, .16, 2.8, s * 9.5, 5.9, z); B.box('emissiveRed', .1, .07, 2.3, s * 9.5, 5.81, z); }
  }
  // faixas de piso
  for (let i = 0; i < 5; i++) { B.box('yellowPaint', 8.8, .015, .11, 0, .062, -14.2 - i * 1.25); }
  B.box('yellowPaint', .12, .015, 5.2, -4.4, .062, -16.6); B.box('yellowPaint', .12, .015, 5.2, 4.4, .062, -16.6);

  // núcleo ômega
  corePedestal(ctx, B, CORES[2].pos[0], CORES[2].pos[1]);
  addSign(ctx, 'core', 3.5, 0, 5.3, -25.7, 0);

  // ───────────── biomassa e crescimentos ─────────────
  // raízes/tentáculos saindo do ninho
  const roots = [
    [[0, .13, -37.5], [-3.5, .12, -35.2], [-7.4, .14, -33.5], [-11.8, .12, -32.4], [-16.5, .2, -29.8], [-19.4, 1.5, -27.0]],
    [[0, .13, -37.5], [3.2, .12, -35.8], [6.4, .14, -32.2], [10.6, .12, -30.2], [15.2, .18, -27.5], [19.5, 1.3, -24.2]],
    [[0, .13, -37.5], [-2.2, .1, -35.0], [-3.2, .12, -30.6], [-5.8, .11, -26.2], [-8.3, .12, -22.4], [-11.8, .16, -19.8]],
    [[0, .13, -37.5], [2.6, .1, -34.8], [3.6, .12, -30.2], [6.3, .11, -25.8], [9.0, .12, -21.8], [12.8, .16, -18.6]],
    [[0, .13, -37.5], [-1.0, .12, -40.0], [-3.7, .14, -41.8], [-6.8, 1.2, -43.4], [-10.5, 2.6, -43.7]],
    [[0, .13, -37.5], [1.3, .12, -40.2], [4.1, .14, -41.9], [7.2, 1.3, -43.4], [10.8, 3.0, -43.7]],
    [[0, .13, -37.5], [-4.0, .1, -39.2], [-8.7, .14, -38.4], [-13.6, .1, -39.5], [-17.8, .6, -41.6]],
    [[0, .13, -37.5], [4.2, .1, -39.0], [9.0, .14, -38.1], [13.8, .1, -39.4], [17.8, .6, -41.2]],
  ];
  roots.forEach((pts, i) => {
    B.tube(i % 3 === 0 ? 'fleshDark' : i % 3 === 1 ? 'flesh' : 'gore', pts, i < 2 ? .24 : .17, 26, 7);
    // ramificações
    const a = pts[2], b = pts[3];
    B.tube('fleshDark', [[a[0], a[1], a[2]], [a[0] + .8, a[1] + .05, a[2] - 1.0], [b[0] + 1.0, b[1] + .05, b[2] - 1.6]], .085, 12, 5);
  });
  // crescimentos nas paredes e cantos
  biomassClump(B, -19.4, 2.2, -31.6, 1.35, 3); biomassClump(B, -19.3, 4.1, -36.8, 1.2, 4);
  biomassClump(B, 19.4, 2.3, -34.2, 1.4, 5); biomassClump(B, 19.2, 4.3, -39.5, 1.3, 6);
  biomassClump(B, -17.9, .55, -33.2, 1.1, 7); biomassClump(B, 17.6, .5, -33.8, 1.0, 8);
  biomassClump(B, -7.4, 6.0, -42.0, 1.3, 9); biomassClump(B, 7.6, 6.0, -42.2, 1.3, 10);
  biomassClump(B, -14.0, 5.7, -25.8, 1.0, 11); biomassClump(B, 13.2, 5.8, -40.6, 1.1, 12);
  // tentáculos subindo pelas paredes
  B.tube('flesh', [[-19.6, .2, -29.5], [-19.5, 1.4, -30.8], [-19.4, 2.8, -31.4], [-19.5, 4.6, -32.8]], .13, 16, 6);
  B.tube('fleshDark', [[-19.6, .2, -35.0], [-19.4, 1.8, -35.8], [-19.3, 3.3, -36.8], [-19.5, 5.2, -36.2]], .16, 16, 6);
  B.tube('flesh', [[19.6, .2, -33.0], [19.5, 1.5, -33.6], [19.4, 2.7, -34.2], [19.4, 4.8, -34.8]], .15, 16, 6);
  B.tube('fleshDark', [[19.6, .2, -38.4], [19.5, 1.7, -38.8], [19.3, 3.2, -39.2], [19.4, 5.0, -40.2]], .14, 16, 6);
  // ovos / casulos luminosos
  const rEgg = (() => { let s = 733; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const eggSpots = [[-16.6, -34.4, 1.2], [-14.8, -35.3, .8], [16.2, -35.8, 1.1], [14.6, -36.7, .7], [-13.6, -40.4, .9], [13.8, -40.0, .8], [-17.6, -29.8, .7], [17.2, -28.8, .7]];
  for (const [ex, ez, es] of eggSpots) {
    for (let k = 0; k < 5; k++) {
      const ox = ex + (rEgg() - .5) * 1.3, oz = ez + (rEgg() - .5) * 1.0, rad = (.24 + rEgg() * .16) * es;
      B.sphere(k % 3 === 0 ? 'flesh' : 'fleshDark', rad, ox, rad * .8, oz, 1, 1.22, 1, 0, rEgg() * 6, 9);
      if (k === 0) B.sphere('slime', rad * .45, ox + .05, rad * .95, oz, 1, 1.3, 1, 0, 0, 8);
    }
    B.sphere('gore', .62 * es, ex, .05, ez, 1.3, .08, 1.1);
  }
  // poças de slime no piso
  const slimePuddle = (x, z, sx, sz, ry = 0) => ctx.addPuddle(x, z, sx, sz, ry, true, .07);
  slimePuddle(0, -36, 4.6, 3.8, .2); slimePuddle(-12.2, -32.6, 2.3, 1.0, .3); slimePuddle(12.4, -30.4, 2.0, .9, -.2);
  slimePuddle(-6.8, -25.4, 1.5, .7, .9); slimePuddle(6.2, -26.2, 1.7, .7, -.4); slimePuddle(-15.2, -41.0, 2.2, 1.0, .2);
  slimePuddle(13.8, -40.2, 2.0, .85, .1); slimePuddle(-3.0, -19.0, 1.3, .6, .6);

  // sangue por todo o setor
  addDecal(ctx, -5.8, -14.5, 2.6, .3, 0, .074, 1.3, .8);
  addDecal(ctx, 4.6, -19.6, 2.8, 1.4, 1, .074, 1.1, .9);
  addDecal(ctx, -6.3, -22.2, 2.1, 2.3, 2, .074, .9, 1.3);
  addDecal(ctx, 2.9, -27.8, 2.6, .7, 0, .074, 1.4, .85);
  addDecal(ctx, -13.8, -30.6, 2.4, 1.1, 1, .074, 1.2, .9);
  addDecal(ctx, 14.1, -25.4, 2.5, 2.0, 2, .074, 1.2, .9);
  addDecal(ctx, -3.2, -34.0, 2.4, .5, 0, .074, 1.3, .9);
  addDecal(ctx, 5.8, -38.8, 2.2, 2.6, 3, .074, 1.3, .8);
  addDecal(ctx, -11.2, -18.0, 1.8, 1.9, 1, .074, 1.0, .9);
  addWallDecal(ctx, -19.78, 1.9, -21.0, 2.3, PI / 2, 0, 1.25, .25, .85);
  addWallDecal(ctx, 19.78, 1.8, -21.4, 2.0, -PI / 2, 2, 1.2, -.25, .8);
  addWallDecal(ctx, -19.78, 2.2, -22.5, 2.0, PI / 2, 1, 1.15, .1, .75);
  addSign(ctx, 'hand', 2.5, -19.75, 2.35, -29.6, PI / 2);
  addSign(ctx, 'noEntry', 2.6, 19.78, 2.55, -22.6, -PI / 2);
  addSign(ctx, 'them', 4.2, 19.78, 3.9, -27.4, -PI / 2);

  // corpos e pilhas
  deadBodyPile(B, -6.4, -14.4, .4, 'clothOlive', 2);
  deadBodyPile(B, 5.0, -19.8, 2.1, 'cloth', 3);
  deadBodyPile(B, -3.0, -23.6, 1.0, 'clothOlive', 4);
  deadBodyPile(B, 6.4, -29.4, -.5, 'cloth', 5);
  deadBodyPile(B, -7.8, -38.2, 2.4, 'clothOlive', 6);
  // biomassa sobre os corpos
  biomassClump(B, -6.4, .45, -14.4, .55, 15); biomassClump(B, 5.0, .45, -19.8, .55, 16);

  // destroços / caixas
  B.withOrigin(-15.8, -21.4, .3, () => {
    B.box('metalRust', 1.3, .75, .95, 0, .38, 0); B.box('steelDark', 1.36, .08, 1.0, 0, .78, 0);
    B.box('hazard', .3, .5, .05, -.25, .38, .49); B.box('blackMetal', .5, .08, .3, .1, .84, .05, .4);
  });
  addRotCollider(colliders, -15.8, -21.4, 1.5, 1.1, .3, 0, .9);
  B.withOrigin(15.2, -22.4, -.35, () => {
    B.box('oliveMat', 1.1, .95, .9, 0, .48, 0); B.box('steelDark', 1.16, .07, .95, 0, .86, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box('steelDark', .07, .98, .07, sx * .55, .5, sz * .45);
  });
  addRotCollider(colliders, 15.2, -22.4, 1.3, 1.1, -.35, 0, 1.05);

  // ───────────── ninho do CARNIÇAL ─────────────
  nestDais(ctx, B);
  // parede de biomassa ao redor do anel
  for (let i = 0; i < 9; i++) { const a = -.9 + i * .225; biomassClump(B, Math.cos(a) * 4.5, 5.7 + Math.sin(i * 1.7) * .3, -42.2 + Math.sin(a) * .4, 1.5, 20 + i); }
  biomassClump(B, -5.2, .8, -42.2, 1.6, 31); biomassClump(B, 5.3, .8, -42.2, 1.6, 32);
  biomassClump(B, -8.9, 1.5, -43.0, 1.8, 33); biomassClump(B, 8.8, 1.4, -43.0, 1.8, 34);
  // espinhos ósseos gigantes
  for (const [sx, sz, sh, tilt, da] of [[-2.8, -42.0, 1.6, .45, 0], [2.9, -42.1, 1.8, -.4, .2], [-4.6, -40.4, 1.2, .5, .6], [4.4, -40.6, 1.3, -.5, -.5], [0, -42.6, 2.1, 0, 0]]) {
    B.add('bone', new THREE.ConeGeometry(.16, sh, 7), sx, 2.1 + sh * .35, sz, tilt, 0, da);
  }
  // placa sobre o ninho
  addSign(ctx, 'veuLogoRed', 4.5, 0, 5.85, -43.86);
  addSign(ctx, 'danger', 3.6, -10.4, 5.2, -43.9, 0);
  addSign(ctx, 'danger', 3.6, 10.4, 5.2, -43.9, 0);
  // feixe de luz verde do ninho
  addLightShaft(ctx, 0, 6.05, -36.0, 5.8, .6, 4.8, 0x84ff54, .032);
}
