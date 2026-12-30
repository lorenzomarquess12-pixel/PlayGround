// Estrutura interna do Complexo VÉU: átrio de triagem e laboratório de contenção.
import * as THREE from 'three';
import { addBoxCollider, addRotCollider } from './batcher.js';
import { addSign, addDecal, addWallDecal, addLightShaft, makeBeacon } from './level_helpers.js';
import { CORES } from './data.js';

const PI = Math.PI;

function labBench(ctx, B, x, z, ry, len, depth, theme = 0) {
  const screen = theme === 1 ? 'screenRed' : theme === 2 ? 'emissiveCyan' : 'screen';
  B.withOrigin(x, z, ry, () => {
    B.box('steelDark', len * .88, .86, depth * .78, 0, .43, 0);
    B.box('whiteCeramic', len, .085, depth, 0, .925, 0);
    B.box('steelDark', len + .04, .09, .07, 0, .9, -depth / 2 + .035);
    B.box('steelDark', len, .11, .08, 0, .07, depth * .39);
    const n = Math.max(2, Math.floor(len / .62));
    for (let i = 0; i < n; i++) {
      const cx = -len / 2 + (i + .5) * len / n;
      B.box('whiteCeramic', len / n - .055, .3, .055, cx, .67, depth * .395);
      B.box('whiteCeramic', len / n - .055, .32, .055, cx, .33, depth * .395);
      B.box('steel', len / n * .38, .035, .045, cx, .73, depth * .43);
      B.box('steel', len / n * .38, .035, .045, cx, .39, depth * .43);
    }
    // monitor de bancada
    const mx = -len * .24;
    B.box('blackMetal', .64, .44, .065, mx, 1.29, -depth * .14, 0, .08, 0);
    B.box(screen, .55, .34, .058, mx, 1.29, -depth * .14 + .026, 0, .08, 0);
    B.box('steelDark', .08, .28, .08, mx, 1.11, -depth * .17);
    B.box('steelDark', .32, .035, .22, mx, 1.0, -depth * .16);
    B.box('blackMetal', .38, .024, .14, mx + .02, 1.0, depth * .12);
    // frascos, bandeja e equipamento
    B.box('steel', .42, .028, .26, len * .2, .985, depth * .1);
    const liq = theme === 2 ? 'emissiveCyan' : 'emissiveGreen';
    for (let k = 0; k < 4; k++) {
      const fx = len * .2 - .15 + k * .1, fz = depth * .1 + (k % 2 ? .05 : -.05);
      B.cyl('glass', .036, .036, .17, fx, 1.08, fz, 'y', 8);
      B.cyl(liq, .028, .028, .085 + (k % 3) * .018, fx, 1.04 + (k % 3) * .009, fz, 'y', 8);
      B.cyl('steelDark', .038, .038, .016, fx, 1.17, fz, 'y', 8);
    }
    // microscópio
    const qx = len * .36;
    B.box('whiteCeramic', .2, .055, .24, qx, 1.0, -depth * .12);
    B.box('whiteCeramic', .075, .3, .085, qx, 1.15, -depth * .2, 0, 0, .13);
    B.box('blackMetal', .075, .13, .07, qx + .045, 1.17, -depth * .14, 0, 0, -.38);
    B.cyl('steelDark', .026, .032, .12, qx + .085, 1.22, -depth * .14, 'y', 8);
    B.cyl('steel', .018, .018, .04, qx + .085, 1.145, -depth * .14, 'y', 8);
    B.box('whiteCeramic', .16, .025, .16, qx, 1.03, -depth * .05);
    // papéis e caneca
    B.box('whitePaint', .28, .008, .2, len * .02, .975, depth * .23, .2);
    B.box('whitePaint', .26, .008, .19, len * .04, .985, depth * .24, -.15);
    B.cyl('redPaint', .045, .04, .1, len * .08, 1.0, -depth * .25, 'y', 10);
    // gaveta aberta com sangue
    B.box('steelDark', .35, .05, .3, len * .3, .92, depth * .55, .12);
    B.box('whitePaint', .27, .015, .22, len * .3, .952, depth * .55, .12);
  });
  addRotCollider(ctx.colliders, x, z, len, depth, ry, 0, 1.35);
}

function pod(ctx, B, x, z, state = 'intact', tint = 'green') {
  B.withOrigin(x, z, 0, () => {
    B.cyl('metalPanel', .6, .64, .3, 0, .15, 0, 'y', 12);
    B.torus('steelDark', .56, .035, 0, .31, 0, 'y');
    B.cyl('steelDark', .53, .53, .1, 0, .38, 0, 'y', 12);
    if (state === 'intact') {
      B.cyl(tint === 'cyan' ? 'glassGreen' : 'glass', .43, .43, 2.05, 0, 1.45, 0, 'y', 18);
      B.cyl('slime', .31, .31, 1.5, 0, 1.36, 0, 'y', 14);
      B.cyl('emissiveGreen', .05, .05, 1.3, 0, 1.4, 0, 'y', 6);
      // espécime suspenso
      B.sphere('fleshDark', .22, 0, 1.6, 0, 1.0, 1.5, .8, .15);
      B.sphere('flesh', .14, 0, 2.12, .06, 1.0, 1.15, .95, .2);
      B.cyl('bone', .025, .035, .52, -.2, 1.5, 0, 'y', 6); B.cyl('bone', .025, .035, .48, .21, 1.44, .03, 'y', 6);
      B.cyl('flesh', .045, .055, .56, -.18, .98, .06, 'y', 6); B.cyl('flesh', .045, .055, .5, .2, 1.02, -.06, 'y', 6);
      B.cyl('steelDark', .02, .02, .45, 0, 2.35, 0, 'y', 6); B.cyl('steelDark', .02, .02, .3, -.12, 2.48, 0, 'y', 6);
      for (let i = 0; i < 5; i++) B.sphere('slime', .035 + (i % 2) * .02, Math.sin(i * 2.1) * .2, 1.15 + i * .32, Math.cos(i * 1.7) * .2, 1, 1, 1, 0, 0, 6);
    } else {
      B.cyl('glass', .43, .43, .3, 0, .57, 0, 'y', 18); // cacos restantes
      for (let i = 0; i < 8; i++) { const a = i * 1.7; B.add('glass', new THREE.ConeGeometry(.07, .3, 4), Math.cos(a) * .62, .04, Math.sin(a) * .62, PI / 2, a, .2); }
      B.sphere('fleshDark', .25, .25, .3, .32, 1.2, .8, .9, .3);
      B.cyl('bone', .025, .03, .36, -.25, .2, .28, 'x', 6);
    }
    B.cyl('metalPanel', .57, .55, .34, 0, 2.68, 0, 'y', 12);
    B.torus('steelDark', .56, .04, 0, 2.52, 0, 'y');
    B.torus('steelDark', .56, .04, 0, .42, 0, 'y');
    B.cyl('steelDark', .13, .17, .16, 0, 2.94, 0, 'y', 10);
    B.cyl('pipe', .075, .075, 3.05, .32, 4.45, 0, 'y', 8);
    B.cyl('pipe', .05, .05, 2.9, -.33, 4.5, 0, 'y', 8);
    B.box('blackMetal', .65, .22, .1, 0, 1.9, .47);
    B.box(state === 'intact' ? 'emissiveGreen' : 'blackMetal', .38, .035, .03, 0, 1.93, .525);
    B.box('hazard', .62, .14, .06, 0, .16, .61);
  });
  addRotCollider(ctx.colliders, x, z, 1.25, 1.25, 0, 0, 3.0);
}

function surgeryTable(ctx, B, x, z, ry, withBody = true) {
  B.withOrigin(x, z, ry, () => {
    B.box('steelDark', .6, .74, .48, 0, .37, 0);
    B.box('steelDark', .95, .1, .7, 0, .12, 0);
    B.box('steel', 2.25, .085, .92, 0, .85, 0);
    B.box('steelDark', 2.1, .05, .7, 0, .79, 0);
    B.cyl('steel', .07, .07, .55, 0, 1.12, -1.0, 'x', 8); // suporte da luminária? (haste)
    B.box('steelDark', .5, .12, .5, 0, 5.98, 0);
    B.cyl('steel', .055, .055, 2.1, 0, 5.0, 0, 'y', 8);
    B.cyl('steel', .045, .045, .95, .36, 3.95, 0, 'x', 8);
    B.cyl('steelDark', .48, .42, .16, .8, 3.86, 0, 'y', 16);
    B.cyl('emissiveWarm', .37, .33, .045, .8, 3.77, 0, 'y', 16);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; B.box('steelDark', .07, .44, .025, 0, 1.06, 0, 0, 0, 0); }
    // correias
    for (const lx of [-.7, .15, .75]) { B.box('leather', .075, .095, .96, lx, .92, 0); B.box('steel', .07, .035, .08, lx, .96, .44); }
    if (withBody) {
      const f = 'fleshDark';
      B.sphere(f, .28, -.2, .99, 0, 2.0, .48, 1.1, 0, .1); // tronco
      B.sphere('flesh', .24, .55, 1.0, .02, 1.0, .52, 1.0);
      B.sphere('skinPale', .15, .93, 1.02, .03, 1, .9, 1);
      B.sphere('gore', .15, -.05, 1.1, 0, 1.3, .6, 1.25); // cavidade aberta
      for (let i = 0; i < 4; i++) { B.cyl('bone', .016, .016, .56, -.52 + i * .13, 1.1, 0, 'x', 6); B.cyl('bone', .016, .016, .58, -.52 + i * .13, 1.16, 0, 'x', 6); }
      B.sphere('gore', .075, -.18, 1.14, .02, 1, 1, .7);
      B.cyl('fleshDark', .085, .075, .7, -.9, .98, .26, 'x', 8); B.cyl('fleshDark', .085, .075, .68, -.9, .98, -.26, 'x', 8);
      B.cyl('fleshDark', .085, .07, .65, .92, .99, .25, 'x', 8); B.cyl('flesh', .085, .07, .62, .92, .99, -.27, 'x', 8);
      B.cyl('bone', .035, .03, .3, .32, 1.18, .16, 'x', 6); B.cyl('bone', .035, .03, .3, .3, 1.16, -.18, 'x', 6);
      B.sphere('gore', .2, -.28, .93, 0, 1.7, .18, 1.1);
    }
  });
  addRotCollider(ctx.colliders, x, z, 2.3, .95, ry, 0, 1.0);
  const c = Math.cos(ry), s = Math.sin(ry);
  addLightShaft(ctx, x + .8 * c, 3.8, z - .8 * s, 3.25, .28, 1.25, 0xfff0d2, .085, 0, 0);
}

export function corePedestal(ctx, B, x, z) {
  B.withOrigin(x, z, 0, () => {
    B.cyl('steelDark', .58, .66, .13, 0, .065, 0, 'y', 18);
    B.cyl('metalPanel', .34, .44, .68, 0, .44, 0, 'y', 14);
    B.cyl('steelDark', .43, .36, .1, 0, .82, 0, 'y', 16);
    B.torus('steel', .43, .035, 0, .88, 0, 'y');
    B.cyl('emissiveCyan', .35, .35, .022, 0, .875, 0, 'y', 24);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; B.box('steelDark', .06, .68, .11, Math.cos(a) * .39, .45, Math.sin(a) * .39, -a, 0, 0); }
    B.box('hazard', 1.08, .1, .05, 0, .1, .6);
  });
  addBoxCollider(ctx.colliders, x - .62, x + .62, z - .62, z + .62, 0, .95);
}

function ceilingLamp(B, x, z, len = 2.4, key = 'emissiveWarm', ry = 0) {
  B.box('blackMetal', len, .09, .42, x, 6.03, z, ry);
  B.box(key, len * .86, .04, .26, x, 5.975, z, ry);
  for (const s of [-1, 1]) B.cyl('steelDark', .025, .025, .36, x + Math.cos(ry) * s * len * .36, 6.24, z - Math.sin(ry) * s * len * .36, 'y', 6);
}

function wallMonitor(B, x, y, z, ry, w = 1.5, h = .85, screenKey = 'screen') {
  B.withOrigin(x, z, ry, () => {
    B.box('blackMetal', w + .1, h + .1, .1, 0, y, 0);
    B.box(screenKey, w, h, .02, 0, y, .07);
    B.box('emissiveRed', .07, .07, .03, w * .36, y + h * .35, .085);
    B.box('steelDark', .5, .12, .08, 0, y - h * .48, .08);
    // gráficos simples na tela
    for (let i = 0; i < 5; i++) B.box('blackMetal', w * (.14 + (i % 3) * .18), .035, .012, -w * .25 + (i % 3) * w * .2, y - h * .18 + i * h * .09, .082);
    B.box('glassDark', w * .45, .06, .01, w * .18, y + h * .28, .082);
  });
}

// ───────────────────────── átrio + laboratório ─────────────────────────
export function buildInterior(ctx, B) {
  const { scene, M, colliders } = ctx;

  // pisos
  B.floor('tileFloor', 40.2, 28.2, 0, .02, 1.9, 0, 2.2); // z -12.2 .. 16
  B.floor('concreteGreen', 40.2, 32.0, 0, .025, -28.2, 0, 4); // z -44.2 .. -12.2
  B.box('hazard', 40.0, .065, 1.1, 0, .052, -12.25);
  B.box('hazard', 11.6, .05, .55, 0, .055, 16.35);
  // drenos e grades
  for (const [dx, dz] of [[0, 8.2], [-8, -5.5], [8, -7.8], [0, -34.0]]) {
    B.box('grate', .7, .035, .7, dx, .062, dz); B.box('blackMetal', .5, .04, .5, dx, .064, dz);
    for (let i = 0; i < 4; i++) B.box('steelDark', .5, .045, .035, dx, .068, dz - .18 + i * .12);
  }

  // paredes estruturais
  B.box('concreteDark', .8, 6.7, 61.2, -20.4, 3.35, -14.0);
  B.box('concreteDark', .8, 6.7, 61.2, 20.4, 3.35, -14.0);
  B.box('concreteDark', 41.6, 6.7, .8, 0, 3.35, -44.4);
  B.box('ceiling', 41.3, .38, 61.2, 0, 6.76, -14.0);
  for (const z of [14.5, 9.5, 4.5, -.5, -5.5, -10.5, -15.5, -20.5, -25.5, -30.5, -35.5, -40.5]) {
    B.box('concreteDark', 40.0, .48, .36, 0, 6.3, z);
  }
  // colisões das paredes / teto
  addBoxCollider(colliders, -21.0, -19.45, -44.9, 16.9, 0, 6.8);
  addBoxCollider(colliders, 19.45, 21.0, -44.9, 16.9, 0, 6.8);
  addBoxCollider(colliders, -21.0, 21.0, -44.95, -43.6, 0, 6.8);
  addBoxCollider(colliders, -21.0, 21.0, -44.9, 16.9, 5.98, 6.95); // teto
  // paredes frontais (laterais do portão) + viga
  addBoxCollider(colliders, -21.0, -6.05, 15.72, 16.86, 0, 6.8);
  addBoxCollider(colliders, 6.05, 21.0, 15.72, 16.86, 0, 6.8);
  addBoxCollider(colliders, -6.05, 6.05, 15.72, 16.86, 4.75, 6.8);

  // revestimento do laboratório (paredes claras + faixa verde)
  for (const s of [-1, 1]) {
    B.box('whitePaint', .12, 2.72, 19.2, s * 19.92, 1.38, -2.4);
    B.box('greenPaint', .15, .18, 19.2, s * 19.9, 2.64, -2.4);
    B.box('steelDark', .16, .18, 19.24, s * 19.9, .11, -2.4);
    for (let z = -11.4; z <= 7.0; z += 3.1) B.box('steelDark', .17, 2.78, .07, s * 19.9, 1.4, z);
    // tubulações altas ao longo do corredor
    B.cyl('pipe', .14, .14, 58.5, s * 19.68, 5.35, -14.0, 'z', 8);
    B.cyl('redPaint', .07, .07, 58.5, s * 19.6, 5.0, -14.0, 'z', 8);
    B.cyl('steelDark', .06, .06, 59.0, s * 18.9, 6.02, -14.0, 'z', 6);
    for (let z = -40; z <= 14; z += 6.2) {
      B.box('steelDark', .62, .12, .15, s * 19.72, 5.45, z);
      B.box('steelDark', .5, .1, .14, s * 19.72, 5.0, z);
    }
    // rodapé / faixa de contenção
    B.box('yellowPaint', .13, .08, 19.0, s * 19.88, 1.02, -2.4);
  }
  // revestimento verde-escuro da contenção
  for (const s of [-1, 1]) {
    B.box('concreteGreen', .14, 3.3, 31.6, s * 19.9, 1.65, -28.1);
    B.box('steelDark', .18, .22, 31.6, s * 19.88, .12, -28.1);
    B.box('hazard', .16, .18, 31.5, s * 19.88, 3.32, -28.1);
    for (let i = 0; i < 10; i++) { B.box('emissiveRed', .05, .22, .7, s * 19.78, 5.0, -41.0 + i * 3.1); B.box('blackMetal', .09, .3, .82, s * 19.82, 5.0, -41.0 + i * 3.1); }
  }

  // ───────────── átrio (z 8 .. 16) ─────────────
  addSign(ctx, 'zone', 5.6, 0, 5.42, 15.8, PI);
  addSign(ctx, 'warning', 4.0, -9.3, 3.25, 15.8, PI);
  addSign(ctx, 'exit', 3.2, 9.3, 3.25, 15.8, PI);
  addSign(ctx, 'them', 3.9, -19.86, 3.9, 9.2, PI / 2);
  addSign(ctx, 'veuLogoRed', 2.7, 19.86, 4.25, 12.6, -PI / 2);
  // detector de metais intacto
  B.withOrigin(2.8, 12.6, 0, () => {
    for (const s of [-1, 1]) { B.box('metalPanel', .17, 2.55, .58, s * .65, 1.275, 0); B.box('steelDark', .25, .16, .68, s * .65, .08, 0); B.box('hazard', .176, .3, .59, s * .65, .32, 0); }
    B.box('metalPanel', 1.62, .22, .58, 0, 2.6, 0);
    B.box('emissiveGreen', .55, .05, .04, 0, 2.48, .3);
    B.box('emissiveRed', .09, .09, .03, .56, 2.63, .3);
    addBoxCollider(colliders, 2.8 - .75, 2.8 - .55, 12.3, 12.9, 0, 2.7);
    addBoxCollider(colliders, 2.8 + .55, 2.8 + .75, 12.3, 12.9, 0, 2.7);
  });
  // detector quebrado do lado esquerdo
  B.box('metalPanel', .17, 2.55, .58, -3.55, 1.275, 12.6); B.box('steelDark', .25, .16, .68, -3.55, .08, 12.6);
  B.box('metalPanel', 1.9, .2, .55, -2.45, .16, 11.65, .62, 0, .05);
  B.box('hazard', .176, .3, .59, -3.55, .32, 12.6);
  addBoxCollider(colliders, -3.65, -3.45, 12.3, 12.9, 0, 2.6);
  B.box('emissiveRed', .36, .05, .03, -2.6, .28, 11.5, .62);
  // mesa de recepção / console
  labBench(ctx, B, -12.4, 10.9, 0, 4.2, .95, 1);
  labBench(ctx, B, 12.4, 10.7, 0, 3.6, .95, 0);
  // prateleiras metálicas nas laterais do átrio
  const shelf = (x, z, ry) => {
    B.withOrigin(x, z, ry, () => {
      for (const lx of [-1.25, 1.25]) for (const lz of [-.28, .28]) B.box('steelDark', .07, 2.6, .07, lx, 1.3, lz);
      for (let i = 0; i < 4; i++) {
        const y = .28 + i * .68;
        B.box('steelDark', 2.6, .06, .62, 0, y, 0);
        for (let k = 0; k < 3; k++) {
          const bw = .45 + (i + k) % 2 * .22, bh = .28 + (k + i) % 2 * .16;
          B.box(i % 2 ? 'cardboard' : 'oliveMat', bw, bh, .42, -1.0 + k * .8 + (i % 2) * .08, y + .03 + bh / 2, (k % 2 ? .03 : -.02), (k - 1) * .08);
          B.box('blackMetal', bw * .7, .035, .426, -1.0 + k * .8 + (i % 2) * .08, y + .03 + bh * .55, 0, (k - 1) * .08);
        }
      }
    });
    addRotCollider(colliders, x, z, 2.7, .72, ry, 0, 2.6);
  };
  shelf(-19.3, 13.4, PI / 2); shelf(19.3, 13.5, PI / 2);
  // caixas e tambores no átrio
  const crate = (x, z, size, ry, key, stack = 1) => {
    B.withOrigin(x, z, ry, () => {
      for (let s = 0; s < stack; s++) {
        const y = s * size * .98 + size / 2;
        B.box(key, size, size * .98, size, s * .06, y, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box('steelDark', .075, size, .075, sx * (size / 2 + .015), y, sz * (size / 2 + .015));
        B.box('steelDark', size + .04, .07, .75, 0, y + size * .45, size / 2 + .02); B.box('steelDark', size + .04, .07, .075, 0, y - size * .45, size / 2 + .02);
        if (key === 'oliveMat') B.box('yellowPaint', size * .32, size * .16, .03, 0, y + .08, size / 2 + .02);
      }
    });
    addRotCollider(colliders, x, z, size + .12, size + .12, ry, 0, size * stack);
  };
  crate(-11.0, 14.75, 1.15, .1, 'oliveMat', 2); crate(-12.5, 14.55, .85, -.2, 'wood', 1);
  crate(11.2, 14.7, 1.05, -.08, 'wood', 2); crate(12.6, 14.6, .8, .25, 'oliveMat', 1);
  crate(17.8, 8.4, .9, .2, 'cardboard', 1);
  const barrel = (x, z, key, tipped = false, ry = 0) => {
    B.withOrigin(x, z, ry, () => {
      if (tipped) { B.cyl(key, .31, .31, .94, 0, .31, 0, 'x', 14); B.cyl('steelDark', .32, .32, .05, -.28, .31, 0, 'x', 14); B.cyl('steelDark', .32, .32, .05, .28, .31, 0, 'x', 14); }
      else { B.cyl(key, .31, .31, .94, 0, .47, 0, 'y', 14); B.cyl('steelDark', .325, .325, .05, 0, .22, 0, 'y', 14); B.cyl('steelDark', .325, .325, .05, 0, .72, 0, 'y', 14); B.cyl('steelDark', .25, .25, .025, 0, .955, 0, 'y', 14); }
    });
    if (tipped) addRotCollider(colliders, x, z, 1.0, .66, ry, 0, .62); else addBoxCollider(colliders, x - .33, x + .33, z - .33, z + .33, 0, .96);
  };
  barrel(-17.8, 11.2, 'redPaint'); barrel(-18.5, 10.6, 'metalRust'); barrel(17.9, 10.7, 'oliveMat', true, .8);
  // câmeras de teto
  for (const [cx, cz] of [[-4.5, 13.8], [4.5, 13.8], [-9, 6], [9, 6]]) {
    B.cyl('steelDark', .03, .03, .45, cx, 6.0, cz, 'y', 6); B.box('blackMetal', .28, .18, .42, cx, 5.72, cz, .5, .25); B.box('glassDark', .18, .13, .05, cx + .05, 5.71, cz + .2, .5, .25);
    B.box('emissiveRed', .04, .04, .04, cx + .05, 5.73, cz + .23, .5, .25);
  }
  // luminárias do átrio
  ceilingLamp(B, -5.4, 12.8, 2.3); ceilingLamp(B, 5.4, 12.8, 2.3); ceilingLamp(B, 0, 8.4, 3.0, 'emissiveWarm');
  addLightShaft(ctx, 0, 5.95, 12.8, 5.8, .5, 3.5, 0xffe2b8, .022);
  // corpos e sangue no átrio
  addDecal(ctx, 3.6, 12.0, 2.6, .5, 0, .06, 1.2, .8);
  addDecal(ctx, -2.4, 14.0, 2.4, 1.7, 1, .06, .95, 1.3);
  addDecal(ctx, -8.9, 8.8, 1.7, .2, 2, .06, 1.25, .8);
  addDecal(ctx, 8.5, 13.0, 1.9, 2.3, 3, .06, 1.1, .9);
  addWallDecal(ctx, 8.2, 1.15, 15.84, 1.8, PI, 0, 1.3, .2, .8);
  addWallDecal(ctx, -15.8, 1.5, 15.84, 1.5, PI, 2, 1.1, -.2, .7);

  // ───────────── laboratório (z -12 .. 8) ─────────────
  addSign(ctx, 'labA', 4.3, -19.8, 3.62, 0.9, PI / 2);
  addSign(ctx, 'labB', 4.3, 19.8, 3.62, 0.9, -PI / 2);
  // bancadas
  labBench(ctx, B, -12.2, -3.3, 0, 3.7, 1.0, 0);
  labBench(ctx, B, 12.2, -3.9, 0, 3.7, 1.0, 1);
  labBench(ctx, B, -11.7, -8.8, 0, 4.3, .92, 2);
  labBench(ctx, B, 11.7, -8.8, 0, 4.3, .92, 0);
  // monitores de parede e suspensos
  wallMonitor(B, -19.82, 3.55, 8.2, PI / 2, 1.7, .95, 'screen');
  wallMonitor(B, 19.82, 3.55, -8.2, -PI / 2, 1.7, .95, 'screenRed');
  wallMonitor(B, -19.82, 3.65, -11.0, PI / 2, 1.5, .85, 'emissiveCyan');
  for (const [mx, mz, key] of [[-6.3, 1.2, 'screen'], [6.3, 1.0, 'screenRed'], [-5.6, -6.6, 'screen']]) {
    B.cyl('steelDark', .03, .03, 1.35, mx - .45, 5.42, mz, 'y', 6); B.cyl('steelDark', .03, .03, 1.35, mx + .45, 5.42, mz, 'y', 6);
    B.box('blackMetal', 1.55, .9, .1, mx, 4.7, mz, .12 * Math.sign(mx)); B.box(key, 1.42, .78, .025, mx, 4.7, mz + .065, .12 * Math.sign(mx));
    for (let i = 0; i < 4; i++) B.box('blackMetal', .55 + (i % 2) * .35, .05, .012, mx - .28 + (i % 2) * .1, 4.42 + i * .15, mz + .085, .12 * Math.sign(mx));
  }
  // cápsulas de contenção nas laterais
  pod(ctx, B, -18.35, 6.55, 'intact', 'green');
  pod(ctx, B, -18.35, 3.65, 'broken');
  pod(ctx, B, -18.35, -10.3, 'intact', 'green');
  pod(ctx, B, 18.35, 6.1, 'intact', 'cyan');
  pod(ctx, B, 18.35, 2.9, 'broken');
  pod(ctx, B, 18.35, -10.3, 'intact', 'green');
  addDecal(ctx, -17.6, 3.2, 2.2, .4, 1, .062, 1.2, 1); // vazamento da cápsula quebrada
  addDecal(ctx, 17.6, 2.4, 2.0, 2.2, 0, .062, 1.3, .9);
  // mesas cirúrgicas e sangue
  surgeryTable(ctx, B, -7.4, 5.1, .12);
  surgeryTable(ctx, B, 7.3, -6.7, -.1);
  addDecal(ctx, -7.2, 5.3, 3.2, .4, 0, .062, 1.4, 1);
  addDecal(ctx, 7.2, -6.5, 3.4, 1.9, 1, .062, 1.35, 1);
  addDecal(ctx, -8.6, 4.4, 1.6, .2, 3, .062, 1.5, .6);
  addDecal(ctx, 5.8, -5.2, 1.7, 1.2, 2, .062, 1.2, .7);
  addDecal(ctx, 1.2, -2.3, 1.4, .7, 3, .062, 1.5, .6);
  addDecal(ctx, -2.2, 6.5, 1.6, 2.0, 0, .062, 1, .7);
  addWallDecal(ctx, -19.78, 1.6, -1.4, 1.9, PI / 2, 0, 1.3, .2, .82);
  addWallDecal(ctx, 19.78, 1.8, -4.8, 1.7, -PI / 2, 2, 1.2, -.3, .8);
  addWallDecal(ctx, -19.78, 1.25, 5.1, 1.4, PI / 2, 1, 1.1, .15, .75);
  // pedestais dos núcleos A e B
  corePedestal(ctx, B, CORES[0].pos[0], CORES[0].pos[1]);
  corePedestal(ctx, B, CORES[1].pos[0], CORES[1].pos[1]);
  // faixas de piso e marcas
  B.box('yellowPaint', 2.6, .012, .12, -16.2, .068, -7.25); B.box('yellowPaint', 2.6, .012, .12, 16.2, .068, -7.55);
  B.box('blackMetal', 1.5, .02, .5, -16.2, .064, -5.2); B.box('blackMetal', 1.5, .02, .5, 16.2, .064, -5.5);
  // caixas, tambores e macas no laboratório
  crate(-17.5, -8.4, .85, .15, 'oliveMat', 1); crate(18.0, 9.3, .9, -.2, 'wood', 1);
  barrel(-8.9, 7.5, 'greenPaint'); barrel(-9.7, 7.55, 'greenPaint'); barrel(8.9, -9.6, 'redPaint');
  // luminárias do laboratório
  ceilingLamp(B, 0, 5.0, 3.2, 'emissiveWarm'); ceilingLamp(B, -9.5, 0.6, 2.4, 'emissiveWarm'); ceilingLamp(B, 9.5, 0.4, 2.4, 'emissiveWarm');
  ceilingLamp(B, 0, -3.5, 3.2, 'emissiveCyan'); ceilingLamp(B, -7.5, -9.6, 2.2, 'emissiveWarm'); ceilingLamp(B, 7.8, -9.6, 2.2, 'emissiveWarm');
  addLightShaft(ctx, 0, 5.95, 5.0, 5.8, .55, 3.8, 0xffe8c4, .024);
  addLightShaft(ctx, 0, 5.95, -3.5, 5.8, .45, 3.2, 0x9de8ff, .018);
  // corpos no laboratório
  B.withOrigin(13.6, 3.4, .7, () => {
    B.sphere('cloth', .32, 0, .2, 0, 1.3, .55, .8); B.sphere('armor', .27, .02, .28, 0, 1.05, .6, .9);
    B.sphere('skinPale', .14, .52, .19, .05); B.sphere('armor', .18, .54, .24, .03, 1, .7, 1);
    B.cyl('cloth', .1, .11, .7, -.55, .11, .2, 'x', 8); B.cyl('cloth', .1, .1, .65, -.52, .11, -.2, 'x', 8);
    B.sphere('gore', .3, .1, .012, .1, 1.7, .08, 1.2);
  });
  addDecal(ctx, 13.2, 3.2, 2.2, .8, 0, .065, 1.3, .85);
  // dutos de ar e detalhes
  B.box('grate', 1.1, .06, 1.6, 15.8, 6.02, 4.2); B.box('grate', 1.1, .06, 1.6, -15.8, 6.02, 4.2); B.box('grate', 1.1, .06, 1.6, 15.8, 6.02, -5.3); B.box('grate', 1.1, .06, 1.6, -14.8, 6.02, -5.3);
}
