// Construtor procedural das 30 armas + renderização das miniaturas do Arsenal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { WEAPONS } from './data.js';

const HALF_PI = Math.PI / 2;

export function buildWeaponModel(spec, M, forThumb = false) {
  const m = spec.model;
  const buckets = new Map();
  const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpM = new THREE.Matrix4();

  const add = (key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    tmpE.set(rx, ry, rz); tmpQ.setFromEuler(tmpE); tmpP.set(x, y, z); tmpS.set(sx, sy, sz);
    tmpM.compose(tmpP, tmpQ, tmpS); geo.applyMatrix4(tmpM);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(geo);
  };
  const B = (key, w, h, d, x, y, z, rz = 0, ry = 0, rx = 0) => add(key, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  const CX = (key, rt, rb, len, x, y, z, seg = 10) => add(key, new THREE.CylinderGeometry(rt, rb, len, seg), x, y, z, 0, 0, -HALF_PI);
  const CY = (key, r, len, x, y, z, seg = 10) => add(key, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, 0, 0, 0);
  const CZ = (key, r, len, x, y, z, seg = 10) => add(key, new THREE.CylinderGeometry(r, r, len, seg), x, y, z, HALF_PI, 0, 0);
  const SP = (key, r, x, y, z, sx = 1, sy = 1, sz = 1) => add(key, new THREE.SphereGeometry(r, 10, 8), x, y, z, 0, 0, 0, sx, sy, sz);
  const TOR = (key, r, tube, x, y, z) => add(key, new THREE.TorusGeometry(r, tube, 6, 12), x, y, z, 0, 0, 0);

  const rail = (x0, len, y, key = 'black', teeth = true) => {
    B(key, len, .012, .032, x0 + len / 2, y + .006, 0);
    if (teeth) { const n = Math.max(3, Math.floor(len / .036)); for (let i = 0; i < n; i++) B(key, .017, .011, .036, x0 + .018 + i * (len - .02) / Math.max(1, n - 1), y + .017, 0); }
  };

  const grip = (x, col, len = .17, thick = .052, topY = -Infinity) => {
    const gy = Number.isFinite(topY) ? topY : -m.h / 2 - len / 2 + .02;
    B(col, .052, len, thick, x, gy, 0, -.27);
    SP(col, .026, x, gy, thick * .47, 1, 1, .35); SP(col, .026, x, gy, -thick * .47, 1, 1, .35);
  };
  const trigger = (x) => {
    B(m.recv, .13, .012, .022, x, -m.h / 2 - .048, 0);
    B(m.recv, .014, .05, .022, x + .058, -m.h / 2 - .022, 0);
    B('steel', .014, .045, .014, x + .022, -m.h / 2 - .03, 0, .28);
  };
  const gl = (k) => (k === m.accent ? m.recv : m.accent); // contraste de acabamento

  // ───────────────────────── PISTOLAS / REVÓLVER ─────────────────────────
  if (m.pistol) {
    const L = m.len, H = m.h, W = m.w, gx = -L / 2 + .065;
    const slideCol = m.recv, accentCol = m.accent;
    if (m.cylinder) {
      // Revólver .357 — estrutura, tambor e cano longo cromado
      B(slideCol, L * .62, H * .82, W, -L * .06, H * .1, 0);
      B(slideCol, L * .2, H * .32, W * .64, -L * .06, H * .58, 0, -.3);
      CX(slideCol, .021, .023, m.barrel + .06, L * .24 + (m.barrel + .06) / 2, H * .22, 0, 12);
      B(slideCol, m.barrel * .82, .02, .028, L * .28 + m.barrel * .4, H * .22 + .028, 0); // trilho ventilado
      for (let i = 0; i < 4; i++) B('black', .028, .014, .034, L * .26 + i * m.barrel * .24, H * .22 + .03, 0);
      CX('chrome', .066, .066, .13, -L * .05, H * .13, 0, 14); // tambor
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; CX('steel_dark', .016, .016, .132, -L * .05, H * .13 + Math.cos(a) * .052, Math.sin(a) * .052, 6); }
      CX(slideCol, .072, .072, .012, -L * .05 + .069, H * .13, 0, 14); CX(slideCol, .072, .072, .012, -L * .05 - .069, H * .13, 0, 14);
      // cão e alça
      B('steel_dark', .03, .07, .026, -L * .36, H * .55, 0, .35);
      B('steel_dark', .03, .028, .05, -L * .41, H * .03, 0, .7);
      B('steel_dark', .024, .03, .03, L * .24 + m.barrel - .02, H * .22 + .048, 0);
      B('steel_dark', .03, .026, .042, -L * .3, H * .56, 0);
      // empunhadura de madeira
      B(accentCol, .062, .19, .056, gx - .01, -H * .62, 0, -.32);
      SP(accentCol, .03, gx - .03, -H * .62 - .085, 0, 1.1, .7, .95);
      B('brass', .02, .02, .058, gx - .04, -H * .62 - .1, 0, -.32);
      trigger(gx + .075);
      // detalhes
      CY('brass', .008, .014, L * .03, H * .22 + .02, 0); B('steel', .05, .012, .014, gx + .035, -H * .1, .032, -.2);
    } else {
      const slideH = H * .6, slideY = H * .24;
      B(slideCol, L, slideH, W, 0, slideY, 0);
      B(m.slide === 'round' ? 'steel_dark' : slideCol, L * .94, slideH * .32, W * .84, 0, slideY + slideH * .42, 0);
      if (m.slide === 'deagle') {
        CX(slideCol, .032, .034, .09, L / 2 + .04, slideY + .004, 0, 8);
        B(slideCol, .05, .07, W * 1.04, L / 2 - .02, slideY - .002, 0);
        B('steel_dark', .2, .012, .03, .02, slideY + slideH * .59, 0);
        for (let i = 0; i < 7; i++) B('black', .02, .009, .036, -.07 + i * .03, slideY + slideH * .65, 0);
      }
      // serrilhas do ferrolho
      for (let i = 0; i < 5; i++) { B('black', .009, slideH * .66, W + .006, -L / 2 + .035 + i * .018, slideY + .004, 0, -.15); }
      // porta de ejeção
      B('black', L * .19, slideH * .3, .006, L * .06, slideY + slideH * .2, W / 2 + .002);
      B('steel', .035, slideH * .22, .008, L * .03, slideY + slideH * .2, W / 2 + .004);
      // cano da boca (Glock/M1911)
      if (m.slide !== 'deagle') CX('steel_dark', .015, .015, .03, L / 2 + .008, slideY + .008, 0, 10);
      // miras
      B('steel_dark', .016, .024, .014, L / 2 - .035, slideY + slideH / 2 + .012, 0);
      B('steel_dark', .022, .022, .036, -L / 2 + .03, slideY + slideH / 2 + .012, 0);
      B('black', .008, .012, .008, -L / 2 + .03, slideY + slideH / 2 + .028, 0);
      // empunhadura
      const gripCol = accentCol === m.recv ? 'polymer' : accentCol;
      const gy = -H * .52;
      B(gripCol, .056, .19, .054, gx, gy - .035, 0, -.24);
      B(m.blackGrip || 'polymer', .06, .065, .058, gx - .006, gy - .12, 0, -.24);
      for (let i = 0; i < 3; i++) B('black', .058, .006, .059, gx - .002 - i * .004, gy - .01 - i * .028, 0, -.24);
      // carregador / extensão
      if (m.mag === 'pistol_ext') { B('gunmetal', .036, .085, .04, gx - .032, gy - .175, 0, -.24); B('steel', .042, .012, .046, gx - .041, gy - .218, 0, -.24); }
      else B('steel', .058, .014, .058, gx - .024, gy - .142, 0, -.24);
      // gatilho e guarda
      B(slideCol, .01, .035, .02, L * .2, -H * .18, 0); // guarda? posição aproximada
      trigger(gx + .07);
      B('steel_dark', .012, .014, .016, -L * .12, slideY + slideH / 2 + .01, .0);
      CY('steel_dark', .008, W + .01, -L * .2, slideY - .005, 0); // pinos
      CY('steel_dark', .007, W + .01, L * .12, slideY - .002, 0);
      if (m.mag === 'pistol_ext') { B('steel', .028, .012, .03, gx + .044, slideY + .022, W / 2 + .008); } // seletor
    }
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── RPG-7 ─────────────────────────
  if (m.rpg) {
    const tubeY = .02;
    CX(m.recv, .054, .054, m.len, 0, tubeY, 0, 14);
    CX('gunmetal', .057, .088, .15, -m.len / 2 - .055, tubeY, 0, 14); // campânula traseira
    CX('black', .086, .09, .02, -m.len / 2 - .135, tubeY, 0, 14);
    CX('steel_dark', .069, .064, .05, m.len / 2 + .012, tubeY, 0, 14);
    CX(m.accent, .066, .066, .22, -.04, tubeY, 0, 14); // protetor térmico de madeira
    CX('black', .069, .069, .018, -.14, tubeY, 0, 14); CX('black', .069, .069, .018, .06, tubeY, 0, 14);
    // trem de disparo e punhos
    B('steel_dark', .24, .03, .05, -.02, -.055, 0);
    grip(-.15, m.accent, .15, .048, -.15); grip(.04, m.accent, .15, .048, -.15);
    B('steel_dark', .1, .012, .026, -.02, -.125, 0); B('steel_dark', .012, .06, .026, .03, -.105, 0);
    B('steel', .012, .04, .012, -.01, -.105, 0, .3);
    // miras
    B('steel_dark', .06, .08, .045, .25, .085, 0); B('black', .03, .036, .03, .25, .135, 0);
    B('steel_dark', .04, .07, .036, -.25, .085, 0);
    B('gunmetal', .035, .045, .04, -.11, .1, .045); CX('gunmetal', .026, .03, .17, -.11, .118, .07, 10); CX('steel_dark', .036, .04, .045, -.02, .118, .07, 10); CX('lensBlue', .031, .031, .008, -.02, .118, .07, 12);
    // ogiva carregada
    CX('gunmetal', .04, .05, .13, m.len / 2 + .11, tubeY, 0, 12);
    SP('olive', .098, m.len / 2 + .24, tubeY, 0, 1.5, .95, .95);
    add('olive', new THREE.CylinderGeometry(0, .036, .17, 12), m.len / 2 + .45, tubeY, 0, 0, 0, -HALF_PI);
    CX('steel_dark', .022, .04, .03, m.len / 2 + .365, tubeY, 0, 10);
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── MINIGUN ─────────────────────────
  if (m.minigun) {
    // corpo / motor
    B(m.recv, .48, .21, .15, -.04, -.01, 0);
    B(m.accent, .34, .075, .17, -.07, .085, 0);
    CX('steel_dark', .085, .1, .24, -.38, -.01, 0, 14);
    CX('black', .1, .1, .03, -.495, -.01, 0, 14);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B('black', .13, .02, .02, -.39, -.01 + Math.cos(a) * .09, Math.sin(a) * .09, 0, 0, a); }
    // alça superior
    B('steel_dark', .26, .028, .036, -.1, .185, 0); B('steel_dark', .026, .09, .036, -.21, .14, 0); B('steel_dark', .026, .09, .036, .01, .14, 0);
    // punhos / garras
    B('steel_dark', .05, .16, .05, -.1, -.17, .095, -.15); B('steel_dark', .05, .16, .05, -.1, -.17, -.095, -.15);
    B('black', .055, .06, .058, -.095, -.095, .095); B('black', .055, .06, .058, -.095, -.095, -.095);
    // seis canos
    const bx0 = .2, bl = .62, r = .068;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, y = Math.cos(a) * r, z = Math.sin(a) * r;
      CX(i % 2 ? 'steel_dark' : 'gunmetal', .019, .019, bl, bx0 + bl / 2, y, z, 8);
      CX('black', .024, .024, .035, bx0 + bl - .015, y, z, 8);
    }
    CX('steel_dark', .026, .026, bl + .04, bx0 + bl / 2, 0, 0, 8);
    for (const x of [bx0 + .12, bx0 + .42, bx0 + bl - .04]) { CX('gunmetal', .098, .098, .034, x, 0, 0, 14); CX('black', .102, .102, .012, x + .022, 0, 0, 14); }
    // caixa de munição e cinta
    B('olive', .18, .2, .16, .05, -.2, 0); B('steel_dark', .19, .025, .17, .05, -.11, 0);
    for (let i = 0; i < 5; i++) { CY('brass', .012, .16, .0 - i * .036, -.095 + i * .016, 0); B('olive', .028, .018, .162, .0 - i * .036, -.1 + i * .02, 0, .4); }
    B('steel_dark', .28, .022, .04, .12, -.075, 0);
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── P90 ─────────────────────────
  if (m.p90) {
    const rec = m.recv, pol = m.accent;
    B(pol, .46, .11, .092, .0, .04, 0); // corpo superior
    SP(pol, .06, .2, .04, 0, 1.2, .95, .78);
    B(pol, .28, .055, .078, -.12, -.075, 0); // base da coronha
    B(pol, .04, .2, .092, -.26, -.01, 0); // chapa traseira
    B(pol, .065, .17, .086, .055, -.075, 0, -.3); // punho dianteiro
    B('black', .08, .072, .086, .07, -.055, 0); // guarnição
    // furo do polegar: bloco escuro de fundo
    B('black', .14, .075, .06, -.06, -.02, 0);
    // carregador translúcido no topo
    B(rec, .3, .038, .072, -.03, .128, 0);
    B('brass', .24, .014, .074, -.03, .13, 0); B('black', .02, .04, .076, -.185, .128, 0);
    for (let i = 0; i < 6; i++) B('polymer', .008, .041, .076, -.15 + i * .045, .128, 0);
    // cano e freio
    CX('steel_dark', .02, .02, .15, .295, .032, 0, 10);
    B('steel_dark', .055, .038, .038, .39, .032, 0); B('black', .012, .04, .04, .41, .032, 0);
    // mira red dot
    B(rec, .1, .025, .055, .01, .17, 0); CX('gunmetal', .031, .035, .11, .01, .218, 0, 12); CX('gunmetal', .039, .039, .022, .06, .218, 0, 12); CX('lensBlue', .033, .033, .007, .072, .218, 0, 12);
    B('black', .02, .03, .02, .01, .17, .0);
    // gatilho, botões e alças
    B(pol, .09, .012, .026, .1, -.098, 0); B('steel', .012, .04, .014, .115, -.08, 0, .25);
    CY('steel_dark', .012, .095, -.04, -.01, 0); CY('steel_dark', .01, .095, .12, .015, 0);
    B('steel_dark', .06, .018, .012, -.19, .06, .048); B('steel_dark', .06, .018, .012, .16, .06, -.048);
    TOR('steel_dark', .022, .006, -.245, -.08, .048);
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── LANÇA-CHAMAS ─────────────────────────
  if (m.flame) {
    const rec = m.recv, acc = m.accent, gy = -m.h / 2;
    B(rec, m.len, m.h, m.w, 0, 0, 0);
    B(acc, .28, .035, .06, -.02, m.h / 2 + .005, 0); // tampa superior
    B('black', .24, .075, .015, -.03, .0, m.w / 2 + .008); B('steel_dark', .05, .05, .016, .1, .01, m.w / 2 + .01);
    B('steel_dark', .05, .05, .016, -.11, .01, m.w / 2 + .01);
    // cano e lança
    const by = .025, b0 = m.len / 2;
    CX('gunmetal', .036, .04, .28, b0 + .14, by, 0, 12);
    CX('steel_dark', .048, .048, .035, b0 + .02, by, 0, 12); CX('steel_dark', .048, .048, .035, b0 + .16, by, 0, 12);
    add('red_metal', new THREE.CylinderGeometry(.068, .032, .12, 14, 1, true), b0 + .34, by, 0, 0, 0, -HALF_PI);
    CX('black', .072, .072, .02, b0 + .395, by, 0, 14);
    B('glowOrange', .02, .02, .03, b0 + .355, by - .06, 0); B('steel_dark', .07, .02, .024, b0 + .32, by - .062, 0);
    // punhos
    grip(m.gripX ?? -.06, 'black', .16, .052, gy - .06); grip(b0 - .1, 'gunmetal', .17, .05, gy - .07);
    B('steel_dark', .12, .012, .026, m.gripX + .11, gy - .05, 0); B('steel', .012, .045, .014, m.gripX + .13, gy - .03, 0, .3);
    // tanques de combustível sob o corpo
    for (const z of [-.055, .055]) {
      CX('red_metal', .058, .058, .30, -.17, gy - .15, z, 14);
      SP('red_metal', .058, -.02, gy - .15, z, .45, 1, 1); SP('red_metal', .058, -.32, gy - .15, z, .45, 1, 1);
      CX('steel', .062, .062, .022, -.09, gy - .15, z, 14); CX('steel', .062, .062, .022, -.25, gy - .15, z, 14);
      CX('brass', .02, .02, .035, -.345, gy - .15, z, 8);
    }
    B('steel_dark', .05, .08, .12, -.02, gy - .07, 0);
    CX('black', .014, .014, .2, -.28, gy - .055, .03, 8);
    // manômetro e detalhes
    CZ('steel', .034, .02, -.02, .045, .045, 14); CZ('white', .027, .022, -.02, .045, .047, 14); B('red_metal', .004, .025, .006, -.02, .052, .062, .7);
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── RAILGUN ─────────────────────────
  if (m.rail) {
    const rec = m.recv, acc = m.accent, gy = -m.h / 2;
    B(rec, m.len, m.h, m.w, 0, 0, 0);
    B(acc, .36, .055, .07, -.02, m.h / 2 + .012, 0);
    B('black', .26, .07, .014, -.02, .025, m.w / 2 + .009);
    B('glowCyan', .22, .012, .017, .0, .045, m.w / 2 + .014); B('glowCyan', .12, .012, .017, -.04, -.005, m.w / 2 + .014);
    B(acc, .1, .12, .02, .215, -.0, m.w / 2 + .008); B('glowCyan', .055, .07, .023, .215, .0, m.w / 2 + .01);
    // coronha esqueletizada
    B(rec, .3, .04, .045, -m.len / 2 - .15, .05, 0); B(rec, .3, .04, .045, -m.len / 2 - .15, -.11, 0, .12);
    B(rec, .04, .2, .06, -m.len / 2 - .3, -.025, 0); B(acc, .16, .035, .06, -m.len / 2 - .16, .095, 0);
    B('black', .022, .2, .05, -m.len / 2 - .06, -.03, 0);
    // punho, gatilho, carregador-bateria
    grip(m.gripX ?? (-m.len / 2 + .17), 'black', .17, .054, gy - .02);
    B(rec, .12, .012, .024, -m.len / 2 + .29, gy - .04, 0); B('steel', .012, .045, .014, -m.len / 2 + .33, gy - .02, 0, .3);
    B('gunmetal', .085, .2, .048, -m.len / 2 + .25, gy - .1, 0, -.08);
    B('glowCyan', .05, .022, .052, -m.len / 2 + .238, gy - .04, 0, -.08); B('glowCyan', .05, .022, .052, -m.len / 2 + .25, gy - .14, 0, -.08);
    // trilhos e bobinas
    const b0 = m.len / 2, L = m.barrel;
    B(acc, L, .03, .04, b0 + L / 2, .072, 0); B(acc, L, .03, .04, b0 + L / 2, -.02, 0);
    B('glowCyan', L - .06, .014, .022, b0 + L / 2, .026, 0);
    B('black', .04, .12, .062, b0 + .015, .026, 0);
    for (let i = 0; i < 6; i++) {
      const x = b0 + .09 + i * (L - .13) / 5;
      CX('gunmetal', .06, .06, .05, x, .026, 0, 14);
      CX('glowCyan', .063, .063, .012, x + .032, .026, 0, 14);
      B('steel_dark', .07, .022, .084, x, .026, 0);
    }
    // garras do focinho
    B(acc, .12, .026, .03, b0 + L + .055, .082, .038, .18); B(acc, .12, .026, .03, b0 + L + .055, .082, -.038, -.18);
    B(acc, .12, .026, .03, b0 + L + .055, -.03, .038, -.18); B(acc, .12, .026, .03, b0 + L + .055, -.03, -.038, .18);
    B('glowCyan', .075, .026, .026, b0 + L + .028, .026, 0);
    // luneta
    B('gunmetal', .04, .07, .044, -.11, m.h / 2 + .06, 0); B('gunmetal', .04, .07, .044, .12, m.h / 2 + .06, 0);
    CY('gunmetal', .038, .07, 0, m.h / 2 + .085, 0); CY('gunmetal', .055, .02, -.02, m.h / 2 + .085, 0);
    CX('gunmetal', .036, .04, .3, -.05, m.h / 2 + .115, 0, 12); CX('gunmetal', .052, .04, .09, .19, m.h / 2 + .115, 0, 12); CX('gunmetal', .045, .036, .08, -.26, m.h / 2 + .115, 0, 12);
    CX('lensBlue', .045, .045, .008, -.302, m.h / 2 + .115, 0, 12); CX('glowCyan', .04, .04, .008, .233, m.h / 2 + .115, 0, 12);
    CY('black', .022, .045, -.05, m.h / 2 + .16, 0); CZ('black', .02, .055, -.05, m.h / 2 + .115, .048);
    for (let i = 0; i < 3; i++) B('glowCyan', .012, .012, .018, -.14 + i * .09, m.h / 2 + .155, 0);
    return finalize(spec, buckets, M);
  }

  // ───────────────────────── ARMAS LONGAS GENÉRICAS ─────────────────────────
  const len = m.len, H = m.h, W = m.w, rec = m.recv, acc = m.accent;
  const gripX = m.gripX ?? (-len / 2 + .16);
  const xr = -len / 2, xf = len / 2;
  const barrelY = .02 + (m.bullpup ? .005 : 0);
  const tipX = xf + m.barrel;

  // Receiver principal + painéis
  B(rec, len, H, W, 0, 0, 0);
  B(acc === rec ? rec : acc, len * .5, H * .3, W + .004, -len * .08, H * .34, 0);
  // lado direito: porta de ejeção, pinos, alavanca
  B('black', len * .18, H * .22, .008, len * .04, H * .12, W / 2 + .004);
  B('steel', len * .11, H * .14, .01, len * .03, H * .12, W / 2 + .007);
  for (const px of [-len * .3, -len * .12, len * .27]) { CY('steel_dark', .012, W + .012, px, -H * .14, 0); CY('steel', .006, W + .015, px, -H * .14, 0); }
  B('steel_dark', .055, .016, .016, len * .13, H * .23, W / 2 + .007);
  if (m.boltHandle) { CY('steel', .012, .1, -len * .22, H * .16, .07); SP('steel', .022, -len * .22, H * .16, .12); }
  if (m.carryHandleSmall) {
    B('gunmetal', .22, .026, .04, -len * .04, H / 2 + .048, 0); B('gunmetal', .028, .06, .04, -len * .13, H / 2 + .025, 0); B('gunmetal', .028, .06, .04, len * .04, H / 2 + .025, 0);
  }
  // coronha
  const stock = m.stock;
  const fullWood = stock === 'wood_full' || stock === 'sniper_wood';
  if (stock === 'm16') {
    CX('polymer', .022, .024, .28, xr - .13, .025, 0, 10);
    B(acc, .42, .145, .056, xr - .2, -.012, 0);
    B(acc, .085, .065, .058, xr - .39, .028, 0, .0);
    B('black', .035, .175, .066, xr - .425, -.012, 0);
    B('black', .14, .022, .06, xr - .25, -.07, 0);
    TOR('steel_dark', .028, .006, xr - .37, -.145, .0);
    B('steel_dark', .03, .028, .065, xr - .39, -.06, 0);
  } else if (stock === 'wood') {
    B(acc, .36, .1, .054, xr - .15, .0, 0);
    B(acc, .34, .085, .054, xr - .17, -.075, 0, -.11);
    B('steel_dark', .028, .185, .062, xr - .345, -.055, 0, -.08);
    B('steel_dark', .08, .02, .058, xr - .32, .06, 0);
    TOR('steel_dark', .026, .006, xr - .3, -.12, 0);
  } else if (stock === 'modern' || stock === 'solid') {
    CX('gunmetal', .02, .022, .26, xr - .11, .028, 0, 10);
    B(acc, .3, .13, .058, xr - .14, -.012, 0);
    B('black', .03, .18, .064, xr - .305, -.025, 0);
    B(acc, .15, .032, .06, xr - .16, .072, 0);
    B('black', .13, .045, .06, xr - .145, -.07, 0);
    B('steel_dark', .025, .06, .05, xr - .06, .0, 0);
    if (stock === 'modern') { add(acc, new THREE.CylinderGeometry(.062, .062, .04, 8), xr - .14, -.012, 0, HALF_PI, 0, 0, 1.3, 1, .55); }
  } else if (stock === 'sniper') {
    B(acc, .46, .045, .05, xr - .19, .04, 0);
    B(acc, .24, .055, .062, xr - .16, .085, 0);
    B(acc, .04, .2, .066, xr - .43, -.03, 0);
    B(acc, .34, .04, .05, xr - .21, -.115, 0, .1);
    B(acc, .05, .16, .052, xr - .095, -.06, 0, -.25);
    B('black', .07, .05, .056, xr - .4, -.045, 0);
    B(acc, .08, .1, .052, xr - .26, -.05, 0);
    CY('steel_dark', .02, .01, xr - .1, -.02, 0);
  } else if (stock === 'skeleton') {
    B(acc, .32, .036, .044, xr - .155, .03, 0);
    B(acc, .32, .042, .048, xr - .155, -.105, 0);
    B(acc, .038, .19, .06, xr - .325, -.035, 0);
    B('black', .035, .19, .064, xr - .345, -.035, 0);
    B(acc, .04, .14, .044, xr - .04, -.04, 0, -.15);
    B('steel_dark', .028, .1, .05, xr - .2, -.04, 0, .4);
  } else if (stock === 'sniper_wood') {
    B(acc, .46, .15, .058, xr - .21, -.04, 0);
    B(acc, .4, .1, .05, xr - .2, .045, 0);
    B(acc, .36, .092, .066, xf + .16, -.038, 0);
    B('steel_dark', .035, .2, .064, xr - .445, -.06, 0, -.06);
    B('black', .2, .034, .064, xr - .2, .08, 0);
    B('black', .05, .02, .062, xr - .14, .06, 0);
    B('steel_dark', .05, .005, .07, xr - .39, -.11, 0);
  } else if (stock === 'wood_full') {
    // coronha inteira em madeira (Kar98k)
    B(acc, .5, .13, .06, xr - .22, -.04, 0);
    B(acc, .42, .075, .062, xr - .24, .04, 0);
    B(acc, .38, .08, .064, xr - .42, -.08, 0, .07);
    B('steel_dark', .03, .2, .066, xr - .48, -.06, 0, -.1);
    // parte dianteira longa sob o cano
    B(acc, .58, .075, .062, xf + .27, -.02, 0);
    B(acc, .3, .035, .05, xf + .32, .052, 0);
    B('steel_dark', .04, .02, .066, xf + .01, .0, 0); B('steel_dark', .03, .055, .05, xf + .5, .005, 0); B('steel_dark', .035, .03, .07, tipX - .015, .028, 0);
    B('steel_dark', .08, .008, .068, xf + .22, .047, 0); B('steel_dark', .04, .05, .016, xf + .22, .02, .036);
    B('steel_dark', .02, .14, .012, xr - .1, -.08, .031, -.2);
  } else if (stock === 'bullpup') {
    // coronha integrada ao receiver + chapa traseira + apoio de bochecha
    B('black', .032, H * 1.06, W * 1.04, xr - .012, -.008, 0);
    B(acc, .22, .04, .052, xr + .17, H / 2 + .045, 0);
    B('black', .16, .06, W * .95, xr + .1, -H / 2 - .015, 0);
    B('steel_dark', .02, .06, .03, xr - .02, H * .38, 0);
  } else if (stock === 'pistolgrip') {
    // sem coronha — apenas argola de sling
    TOR('steel_dark', .024, .006, xr + .02, -H / 2 - .02, 0);
  }

  // Empunhadura + gatilho
  const gripCol = ['wood', 'wood_full', 'sniper_wood'].includes(stock) && acc === 'wood' ? 'wood_grip' : (m.stock === 'm16' ? 'polymer' : (acc === 'olive' || acc === 'tan' ? acc : 'polymer'));
  const gCol = spec.id === 'rem870' || stock === 'wood' ? 'wood_grip' : (spec.id === 'spas' || spec.id === 'aa12' ? 'polymer' : (stock === 'sniper_wood' || stock === 'wood_full' ? 'wood_grip' : (acc === 'tan' || acc === 'olive' ? acc : 'polymer')));
  grip(gripX, gCol, m.pistolGripLen || .17, .054, -H / 2 - .055);
  trigger(gripX + .105);

  // Carregador
  const magX = m.bullpup ? (xr - .07) : (m.magX ?? (-len / 2 + .3));
  const magCol = spec.id === 'ak74' ? 'plum' : (spec.id === 'ak47' ? 'gunmetal' : (m.stock === 'modern' && acc === 'tan' ? 'black' : 'gunmetal'));
  const mag = m.mag;
  if (mag === 'stanag') {
    B(magCol, .061, .205, .036, magX, -H / 2 - .1, 0, -.06); B('black', .066, .022, .043, magX - .006, -H / 2 - .205, 0, -.06);
    for (let i = 0; i < 3; i++) B('steel_dark', .058, .008, .038, magX + .012, -H / 2 - .065 - i * .04, 0, -.06);
    B('gunmetal', .052, .08, .04, magX + .022, -H / 2 - .015, 0, -.06);
  } else if (mag === 'ak' || mag === 'ak74') {
    const dark = spec.id === 'ak74';
    for (let i = 0; i < 3; i++) {
      const rz = dark ? -.12 - i * .11 : -.16 - i * .14;
      B(dark ? 'plum' : 'gunmetal', .072, .095, .05, magX + .015 + i * (dark ? .022 : .036), -H / 2 - .035 - i * .083, 0, rz);
    }
    B('steel_dark', .078, .018, .054, magX + (dark ? .078 : .121), -H / 2 - .265, 0, dark ? -.34 : -.42);
    for (let i = 0; i < 2; i++) B('steel_dark', .072, .008, .052, magX + .034 + i * (dark ? .03 : .048), -H / 2 - .075 - i * .07, 0, -.25 - i * .1);
  } else if (mag === 'box') {
    B(magCol, .072, .215, .058, magX, -H / 2 - .115, 0, -.05);
    B('black', .077, .024, .063, magX - .006, -H / 2 - .225, 0, -.05);
    B('steel_dark', .078, .05, .062, magX + .005, -H / 2 - .02, 0);
  } else if (mag === 'short') {
    B(magCol, .054, .13, .041, magX, -H / 2 - .065, 0, -.08);
    B('black', .058, .02, .046, magX - .005, -H / 2 - .135, 0, -.08);
  } else if (mag === 'smg' || mag === 'smg_ext') {
    const ml = mag === 'smg_ext' ? .3 : .21;
    B(magCol, .042, ml, .038, magX, -H / 2 - ml / 2 - .015, 0, -.06 - (mag === 'smg_ext' ? .1 : 0));
    B('black', .047, .018, .042, magX - (mag === 'smg_ext' ? .028 : .012), -H / 2 - ml - .02, 0, -.08);
    if (mag === 'smg_ext') B('steel_dark', .046, .16, .042, magX + .024, -H / 2 - .075, 0, -.03);
  } else if (mag === 'grip') {
    B(magCol, .04, .265, .042, gripX - .018, -H / 2 - .21, 0, -.27);
    B('black', .045, .018, .046, gripX - .052, -H / 2 - .34, 0, -.27);
    B('steel_dark', .045, .01, .045, gripX - .024, -H / 2 - .12, 0, -.27);
  } else if (mag === 'drum') {
    CZ('gunmetal', .125, .09, magX + .025, -H / 2 - .12, 0, 16);
    CZ('steel_dark', .13, .016, magX + .025, -H / 2 - .12, .045, 16); CZ('black', .06, .095, magX + .025, -H / 2 - .12, 0, 12);
    CZ('brass', .022, .098, magX + .025, -H / 2 - .12, 0, 10);
    B('gunmetal', .14, .065, .06, magX + .02, -H / 2 - .035, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; CZ('steel_dark', .014, .094, magX + .025 + Math.cos(a) * .08, -H / 2 - .12 + Math.sin(a) * .08, 0, 8); }
  } else if (mag === 'belt') {
    B('olive', .17, .15, .085, magX + .02, -H / 2 - .085, 0, -.04);
    B('steel_dark', .18, .03, .092, magX + .02, -H / 2 - .012, 0);
    B('black', .16, .02, .09, magX + .02, -H / 2 - .16, 0);
    for (let i = 0; i < 5; i++) { CY('brass', .012, .09, magX - .03 + i * .028, -H / 2 - .012, 0); B('steel_dark', .016, .052, .092, magX - .03 + i * .028, -H / 2 + .02, 0, .35); }
  } else if (mag === 'internal') {
    B('steel_dark', .085, .022, .058, magX, -H / 2 - .011, 0);
    B('steel', .02, .055, .016, magX + .03, -H / 2 - .035, .0, .25);
  } else if (mag === 'tube') {
    CX('steel_dark', .026, .026, m.pumpLen ? .58 : .5, xf + .25, barrelY - .052, 0, 10);
    CX('steel_dark', .029, .03, .022, xf + .54, barrelY - .052, 0, 10);
    B('steel_dark', .035, .07, .03, xf + .26, barrelY - .025, 0);
  }
  // Carregador AP munition não usado; 'ammo_box' fica no minigun; 'none' nos lançadores.

  // Cano principal
  CX(m.barrelCol || 'steel_dark', m.br, m.br * 1.04, m.barrel, xf + m.barrel / 2, barrelY, 0, 12);
  if (m.gasTube) {
    CX('steel_dark', .013, .013, Math.min(.34, m.barrel * .68), xf + Math.min(.34, m.barrel * .68) / 2, barrelY + .047, 0, 8);
    B('steel_dark', .045, .085, .036, xf + .34, barrelY + .028, 0, 0); B('steel_dark', .028, .05, .03, xf + .2, barrelY + .045, 0);
  }
  // Punho / forend / handguard
  const hg = m.handguard;
  if (!m.pump && !fullWood && hg !== 'none') {
    if (hg === 'm16') {
      CX(acc, .044, .044, .36, xf + .19, barrelY + .002, 0, 8);
      for (let i = 0; i < 13; i++) B(acc === 'polymer' ? 'polymer' : acc, .019, .074, .077, xf + .035 + i * .028, barrelY + .002, 0);
      rail(xf + .015, .38, barrelY + .052, 'black');
      CX('steel_dark', .012, .012, .1, xf + .07, barrelY - .05, 0, 8);
    } else if (hg === 'ribbed') {
      B(acc, .28, .092, .07, xf + .15, barrelY + .002, 0);
      for (let i = 0; i < 9; i++) B(acc, .016, .101, .077, xf + .035 + i * .029, barrelY + .002, 0);
      B('black', .26, .014, .03, xf + .15, barrelY + .057, 0);
      CX('steel_dark', .012, .012, .1, xf + .07, barrelY - .048, 0, 8);
    } else if (hg === 'wood') {
      B(acc, .28, .086, .07, xf + .14, barrelY - .005, 0);
      B(acc, .12, .022, .064, xf + .38, barrelY + .004, 0);
      B('wood_grip', .24, .009, .072, xf + .14, barrelY + .012, 0);
      for (let i = 0; i < 3; i++) B('steel_dark', .014, .092, .074, xf + .06 + i * .075, barrelY - .005, 0);
    } else if (hg === 'modern' || hg === 'vent' || hg === 'short') {
      const hl = hg === 'short' ? .19 : .32, hx = xf + hl / 2 + .01;
      B(acc, hl, H * .68, W * 1.08, hx, barrelY - .008, 0);
      const slots = hg === 'short' ? 3 : 6;
      for (let i = 0; i < slots; i++) {
        const sx = xf + .05 + i * ((hl - .07) / (slots - 1 || 1));
        B('black', .034, .03, W * 1.11, sx, barrelY + .008, 0, 0, 0, .35);
      }
      if (hg !== 'short') rail(xf + .02, hl - .025, barrelY + H * .34 - .015, 'black');
      else rail(xf + .02, hl - .02, barrelY + H * .34 - .015, 'black');
      if (hg === 'vent') { B(acc, hl * .7, .02, .03, hx, barrelY - H * .34 - .005, 0); }
    } else if (hg === 'tube') {
      CX(acc, .038, .04, .27, xf + .145, barrelY, 0, 12);
      for (let i = 0; i < 4; i++) CX('black', .041, .041, .012, xf + .06 + i * .06, barrelY, 0, 12);
      rail(xf + .02, .25, barrelY + .04, 'black', true);
    } else if (hg === 'rail') {
      // trilhos já construídos no railgun
    }
  } else if (fullWood) {
    // fora já construído
  }
  // Bomba da espingarda
  if (m.pump) {
    const px = xf + (m.pumpLen || .24) / 2 + .035, pl = m.pumpLen || .24;
    B(acc, pl, .076, .074, px, barrelY - .056, 0);
    for (let i = 0; i < 6; i++) B(acc, .015, .083, .078, px - pl / 2 + .02 + i * (pl - .03) / 5, barrelY - .056, 0);
    if (acc === 'wood') B('wood_grip', .015, .08, .076, px, barrelY - .056, 0);
    if (m.heatshield) {
      B('gunmetal', m.barrel * .88, .018, .062, xf + m.barrel * .44, barrelY + .036, 0);
      for (let i = 0; i < 7; i++) { B('black', .032, .014, .065, xf + .06 + i * (m.barrel * .82 / 6), barrelY + .04, 0); }
      B('gunmetal', .02, .08, .064, xf + .035, barrelY - .003, 0);
    }
  }
  if (m.foregrip) {
    B('polymer', .05, .11, .048, xf + .17, barrelY - H * .34 - .08, 0, -.2);
    B('black', .054, .04, .052, xf + .17, barrelY - H * .34 - .03, 0);
  }
  if (m.bipod) {
    for (const s of [-1, 1]) {
      add('steel_dark', new THREE.CylinderGeometry(.011, .011, .34, 8), xf + .22 + s * .015, -.13, s * .11, 0, 0, s * -.07, 1, 1, 1);
      add('steel_dark', new THREE.CylinderGeometry(.012, .012, .3, 8), xf + .18, -.15, s * .12, s * .38, 0, -.25);
      B('steel_dark', .05, .03, .035, xf + .22, -.02, s * .03);
      B('black', .014, .05, .022, xf + .19, -.3, s * .19);
    }
    B('steel_dark', .055, .035, .085, xf + .22, barrelY - .05, 0);
  }
  if (m.clip) B('steel_dark', .05, .03, .07, -.06, H / 2 + .03, 0);

  // Boca / mira frontal / freio
  const tipY = barrelY;
  if (m.muzzle === 'flash') {
    CX('steel_dark', m.br + .006, m.br + .004, .075, tipX + .034, tipY, 0, 10);
    for (let i = 0; i < 3; i++) B('black', .008, .017, .018, tipX + .016 + i * .018, tipY, .028);
  } else if (m.muzzle === 'brake') {
    CX('steel_dark', m.br + .012, m.br + .008, .09, tipX + .04, tipY, 0, 12);
    for (let i = 0; i < 3; i++) { B('black', .012, .03, .074, tipX + .015 + i * .026, tipY, 0); }
  } else if (m.muzzle === 'bigbrake') {
    B('steel_dark', .115, .064, .075, tipX + .055, tipY, 0);
    for (let i = 0; i < 3; i++) { B('black', .022, .026, .079, tipX + .02 + i * .033, tipY, 0); B('black', .018, .032, .06, tipX + .02 + i * .033, tipY, 0, 0, 0, 1); }
    B('steel_dark', .03, .05, .052, tipX + .012, tipY, 0);
  } else if (m.muzzle === 'suppressor') {
    CX('black', m.br + .021, m.br + .016, .34, tipX + .165, tipY, 0, 14);
    CX('steel_dark', m.br + .023, m.br + .023, .022, tipX + .025, tipY, 0, 14);
    CX('steel_dark', m.br + .024, m.br + .024, .018, tipX + .28, tipY, 0, 14);
    CX('black', m.br + .016, m.br + .02, .018, tipX + .338, tipY, 0, 14);
  } else if (m.muzzle === 'nozzle') {
    add('gunmetal', new THREE.CylinderGeometry(.055, .032, .1, 12, 1, true), tipX + .045, tipY, 0, 0, 0, -HALF_PI);
    B('red_metal', .025, .018, .06, tipX + .09, tipY, 0);
  } else if (m.muzzle === 'bigbrake' || m.muzzle === 'rocket') { /* tratado acima */ }

  // Miras / lunetas
  const rt = m.railTop;
  if (rt === 'carry') {
    const isFamas = m.bullpup;
    const cl = isFamas ? .42 : .3, cx = isFamas ? .0 : -.07, ty = H / 2 + (isFamas ? .12 : .075);
    B(rec, cl, .032, .04, cx, ty, 0, 0);
    B(rec, .026, isFamas ? .115 : .07, .036, cx - cl * .37, (ty + H / 2) / 2, 0, .34);
    B(rec, .026, isFamas ? .115 : .07, .036, cx + cl * .3, (ty + H / 2) / 2, 0, -.38);
    B('steel_dark', .06, .03, .046, cx - cl * .46, ty + .026, 0); B('steel_dark', .024, .034, .026, cx - cl * .46, ty + .056, 0);
    B('steel_dark', .02, .022, .02, cx + cl * .2, ty + .028, 0);
    for (let i = 0; i < Math.floor(cl / .05); i++) B('black', .014, .012, .044, cx - cl / 2 + .03 + i * .05, ty + .022, 0);
    // torre de mira frontal (A2)
    const fx = xf + .34, fy = barrelY + .02;
    B('gunmetal', .04, .115, .034, fx, fy + .02, 0);
    B('steel_dark', .018, .085, .018, fx, fy + .085, 0, 0);
    B('steel_dark', .05, .02, .068, fx, fy + .035, 0, 0, 0, 1); B('steel_dark', .012, .045, .012, fx + .012, fy + .07, .027, 0, 0, .3); B('steel_dark', .012, .045, .012, fx + .012, fy + .07, -.027, 0, 0, .3);
  } else if (rt === 'scope' || rt === 'scope_old' || rt === 'pso') {
    const sy = H / 2 + (m.bullpup ? .06 : .045), big = !!m.scopeLarge;
    const tubeR = rt === 'scope_old' ? .024 : (big ? .034 : .03);
    const tubeLen = big ? .38 : .29, cx = -.06;
    rail(cx - tubeLen * .5, tubeLen * .82, H / 2 - .004, 'black');
    B('gunmetal', .04, .055, .042, cx - tubeLen * .3, H / 2 + .045, 0); B('gunmetal', .04, .055, .042, cx + tubeLen * .24, H / 2 + .045, 0);
    CX(rt === 'scope_old' ? 'steel_dark' : 'gunmetal', tubeR, tubeR, tubeLen, cx, sy + .06, 0, 14);
    CX(rt === 'scope_old' ? 'steel_dark' : 'gunmetal', tubeR * 1.08, tubeR * 1.2, .05, cx - tubeLen / 2 - .02, sy + .06, 0, 14); // ocular
    CX(rt === 'scope_old' ? 'steel_dark' : 'gunmetal', tubeR * 1.48, tubeR * 1.1, .1, cx + tubeLen / 2 + .035, sy + .06, 0, 14); // objetiva
    CX('lensBlue', tubeR * 1.25, tubeR * 1.25, .008, cx + tubeLen / 2 + .087, sy + .06, 0, 14);
    CX(rt === 'pso' ? 'lensBlue' : 'black', tubeR * .95, tubeR * .95, .008, cx - tubeLen / 2 - .047, sy + .06, 0, 14);
    CY('gunmetal', tubeR * .55, .04, cx, sy + .06 + tubeR + .012, 0, 10);
    CZ('gunmetal', tubeR * .55, .04, cx, sy + .06, tubeR + .015, 10);
    if (rt === 'pso') { B('gunmetal', .09, .035, .05, cx + .03, sy + .06 + tubeR * 1.45, 0); B('gunmetal', .02, .05, .03, cx - .01, sy + .06 + tubeR * 1.8, 0); }
    if (rt === 'scope_old') { B('black', .055, .034, .05, cx - tubeLen * .36, sy + .06 + tubeR + .03, 0, .4); }
    CY('black', tubeR * .45, .03, cx - tubeLen * .12, sy + .06 + tubeR * .9, 0, 8);
  } else if (rt === 'reddot' || rt === 'holo') {
    const ry0 = H / 2 + .011;
    rail(-len * .28, len * .42, ry0, 'black');
    const rx = -len * .08, top = ry0 + .035;
    if (rt === 'holo') {
      B('gunmetal', .115, .025, .055, rx, top, 0); B('gunmetal', .02, .082, .056, rx - .052, top + .045, 0); B('gunmetal', .02, .082, .056, rx + .052, top + .045, 0); B('gunmetal', .12, .018, .058, rx, top + .088, 0);
      B('lensBlue', .006, .06, .04, rx, top + .045, 0); B('steel_dark', .04, .02, .05, rx + .035, top + .012, 0);
    } else {
      B('gunmetal', .05, .036, .05, rx, top + .012, 0);
      CX('gunmetal', .036, .036, .105, rx, top + .066, 0, 14); CX('gunmetal', .043, .043, .02, rx + .052, top + .066, 0, 14); CX('gunmetal', .04, .04, .02, rx - .05, top + .066, 0, 14);
      CX('lensBlue', .031, .031, .007, rx + .064, top + .066, 0, 14); CX('lensBlue', .031, .031, .007, rx - .061, top + .066, 0, 14);
      CY('black', .013, .022, rx, top + .108, 0, 8);
    }
    // mira frontal flip-up
    B('black', .026, .036, .04, xf + .025, ry0 + .03, 0); B('steel_dark', .012, .03, .012, xf + .025, ry0 + .055, 0);
  } else if (rt === 'acog') {
    const ry0 = H / 2 + .01; rail(-len * .22, .22, ry0, 'black');
    const sx = -len * .05, sy0 = ry0 + .035;
    B('gunmetal', .12, .04, .05, sx, sy0 + .015, 0); B('gunmetal', .065, .02, .056, sx - .08, sy0 + .03, 0); B('gunmetal', .065, .02, .056, sx + .08, sy0 + .03, 0);
    CX('gunmetal', .034, .034, .15, sx, sy0 + .075, 0, 12); CX('gunmetal', .043, .038, .065, sx + .095, sy0 + .075, 0, 12); CX('gunmetal', .038, .04, .045, sx - .085, sy0 + .075, 0, 12);
    CX('lensBlue', .036, .036, .008, sx + .13, sy0 + .075, 0, 12); CX('lensBlue', .032, .032, .008, sx - .11, sy0 + .075, 0, 12);
    CY('glowOrange', .006, .11, sx, sy0 + .112, 0, 8);
    CY('gunmetal', .015, .022, sx, sy0 + .118, 0, 8);
  } else if (rt === 'iron') {
    // alça traseira e massa de mira
    const ry0 = H / 2;
    if (m.bullpup || spec.id === 'uzi' || spec.id === 'mac10' || m.p90) {
      B('steel_dark', .035, .028, .046, xr + .1, ry0 + .014, 0); B('black', .014, .016, .014, xr + .1, ry0 + .034, 0);
      B('steel_dark', .018, .04, .016, xf - (m.handguard === 'none' ? .02 : .03), ry0 + .02, 0, 0, 0, 0);
    } else {
      B('steel_dark', .034, .032, .045, xr + .2, ry0 + .016, 0); B('black', .01, .02, .014, xr + .2, ry0 + .04, 0);
    }
    if (m.gasTube) {
      // massa de mira AK com "orelhas"
      const fx = xf + Math.min(m.barrel * .8, .42);
      CX('steel_dark', .018, .018, .035, fx, barrelY + .03, 0, 8);
      B('steel_dark', .018, .07, .014, fx, barrelY + .055, 0); B('steel_dark', .012, .06, .012, fx, barrelY + .06, .028, 0, 0, -.25); B('steel_dark', .012, .06, .012, fx, barrelY + .06, -.028, 0, 0, .25);
    } else {
      const fx = (m.pump || fullWood) ? (tipX + xf) * .5 + .1 : xf + Math.min(m.barrel * .86, .5);
      B('steel_dark', .022, .038, .03, fx, barrelY + .03, 0); B('steel', .01, .025, .012, fx, barrelY + .055, 0); B('steel', .01, .05, .012, fx, barrelY + .045, .028, 0, 0, -.2); B('steel', .01, .05, .012, fx, barrelY + .045, -.028, 0, 0, .2);
    }
  } else if (m.scope_small) {
    B('steel_dark', .03, .06, .04, -.1, H / 2 + .03, .04);
  }
  // Massa de mira padrão quando há luneta / red dot
  if (['scope', 'scope_old', 'pso', 'reddot', 'holo', 'acog', 'carry'].includes(rt) && !m.gasTube) {
    if (rt !== 'carry') { B('black', .03, .035, .038, tipX - .06, barrelY + m.br + .008, 0); B('steel_dark', .011, .03, .012, tipX - .06, barrelY + m.br + .034, 0); }
    else { B('black', .03, .045, .036, tipX - .07, barrelY + m.br + .01, 0); B('steel_dark', .011, .034, .012, tipX - .07, barrelY + m.br + .046, 0); }
  }
  if (m.heatshield && !m.pump) {
    B('gunmetal', m.barrel * .8, .02, .062, xf + m.barrel * .4, barrelY + .035, 0);
    for (let i = 0; i < 5; i++) B('black', .03, .014, .066, xf + .08 + i * .09, barrelY + .038, 0);
  }
  // pequenos detalhes
  if (spec.id === 'aa12') { B('steel_dark', .06, .08, .04, xf + .31, barrelY - .08, 0); }
  if (m.strap) { add('leather', new THREE.TorusGeometry(.12, .007, 4, 12), gripX - .05, -H / 2 - .18, .03, 0, 0, .25); }
  if (m.pistolGripLen) B('steel', .02, .02, .04, xr + .06, -H / 2 - .03, 0);

  return finalize(spec, buckets, M);
}

function finalize(spec, buckets, M) {
  const group = new THREE.Group();
  group.name = 'weapon_' + spec.id;
  for (const [key, geos] of buckets) {
    if (!M[key]) { console.warn('material de arma ausente:', key); continue; }
    let merged;
    try { merged = mergeGeometries(geos, false); } catch (e) { console.warn('merge falhou', spec.id, key, e); merged = geos[0]; }
    if (!merged) continue;
    merged.computeBoundingBox();
    const mesh = new THREE.Mesh(merged, M[key]);
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    group.add(mesh);
    geos.forEach(g => { if (g !== merged) g.dispose(); });
  }
  // Caixa delimitadora para enquadramento e boca do cano
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  group.userData = { spec, size, center, muzzleLocal: new THREE.Vector3(box.max.x + .02, spec.model.pistol ? .045 : .025, 0) };
  return group;
}

// ───────────────────────── miniaturas do Arsenal ─────────────────────────
export function generateThumbnails(envTexture, M) {
  const W = 440, H = 184;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch (e) { console.warn('Sem WebGL para miniaturas', e); return {}; }
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  // ambiente próprio deste contexto WebGL (texturas PMREM não cruzam renderers)
  let pmrem = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = 0.75;
  } catch (e) { scene.environment = envTexture || null; }
  scene.add(new THREE.HemisphereLight(0xbcd6ff, 0x2a1c14, 1.15));
  const key = new THREE.DirectionalLight(0xfff0d8, 3.2); key.position.set(1.5, 3.2, 4.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7dbdff, 2.4); rim.position.set(-3, 2, -3); scene.add(rim);
  const low = new THREE.DirectionalLight(0xff5a3a, 1.3); low.position.set(0, -2.5, 2.5); scene.add(low);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20); camera.position.set(0, 0, 5);
  const aspect = W / H;
  const thumbs = {};
  try {
    for (const spec of WEAPONS) {
      const g = buildWeaponModel(spec, M, true);
      const size = g.userData.size, center = g.userData.center;
      g.position.set(-center.x, -center.y, 0);
      scene.add(g);
      const halfW = Math.max(size.x * .5 + .08, (size.y * .5 + .07) * aspect, .35);
      camera.left = -halfW; camera.right = halfW; camera.top = halfW / aspect; camera.bottom = -halfW / aspect;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      thumbs[spec.id] = canvas.toDataURL('image/jpeg', .9);
      scene.remove(g);
      g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    }
  } catch (e) { console.warn('Falha ao gerar miniaturas', e); }
  try { if (pmrem) pmrem.dispose(); } catch (e) {}
  renderer.dispose();
  return thumbs;
}
