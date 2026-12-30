// IA e gerenciamento dos inimigos: sentinelas VÉU, aberrações e o chefe CARNIÇAL.
import * as THREE from 'three';
import { ENEMY_TYPES, SPAWNS } from './data.js';
import { cloneEnemyTemplate } from './enemy_models.js';
import { clamp, angleDelta, turnToward, raySphere, rand } from './nav.js';

const HITBOX = {
  soldier: [[.46, .3, 'body'], [.82, .33, 'body'], [1.22, .34, 'body'], [1.68, .19, 'head', .03]],
  heavy: [[.5, .38, 'body'], [.92, .42, 'body'], [1.38, .44, 'body'], [1.9, .21, 'head', .03]],
  crawler: [[.5, .52, 'body', 0], [.56, .24, 'head', .72]],
  mutant: [[.68, .42, 'body'], [1.28, .48, 'body'], [1.66, .38, 'body'], [1.96, .2, 'head', .2]],
  brute: [[.82, .55, 'body'], [1.5, .76, 'body'], [2.16, .74, 'body'], [2.56, .24, 'head', .28]],
  boss: [[1.2, .72, 'body'], [2.3, 1.02, 'body'], [3.35, 1.04, 'body', .02], [4.44, .42, 'head', .55], [3.3, .46, 'chest', .95]],
};
const ATK = {
  crawler: { range: 1.9, dur: .5, windup: .22, reach: 2.35 },
  mutant: { range: 2.3, dur: .68, windup: .32, reach: 2.85 },
  brute: { range: 3.0, dur: 1.05, windup: .52, reach: 3.7 },
  boss: { range: 5.8, dur: 1.3, windup: .62, reach: 6.9 },
};
const SOLDIER_SCALE = { soldier: 1, heavy: 1.1 };

export class EnemyManager {
  constructor({ scene, M, nav, effects, audio, hooks, sprites }) {
    this.scene = scene; this.M = M; this.nav = nav; this.effects = effects; this.audio = audio; this.hooks = hooks || {}; this.sprites = sprites;
    this.list = []; this.nextId = 1; this.fieldT = 0; this.time = 0; this.boss = null; this.wasAnyAlert = false;
    this.projectiles = []; this._bilePool = [];
    this.alertIconMat = sprites ? new THREE.SpriteMaterial({ map: sprites.markAlert, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }) : null;
  }

  spawn(type, x, z, yaw = 0, mode = 'guard', opts = {}) {
    const def = ENEMY_TYPES[type]; if (!def) return null;
    const nav = this.nav;
    if (!nav.walkableAt(x, z)) { const near = nav.findWalkableNear(x, z); if (near) { x = near[0]; z = near[1]; } }
    const tm = cloneEnemyTemplate(type, this.M);
    const root = tm.root;
    root.position.set(x, 0, z); root.rotation.y = yaw;
    this.scene.add(root);
    const e = {
      id: this.nextId++, type, def, kind: def.kind, isBoss: type === 'boss',
      root, parts: tm.parts, info: tm.info, height: def.height, radius: def.radius,
      x, z, yaw, homeX: x, homeZ: z, homeYaw: yaw, mode,
      patrol: opts.patrol || null, patrolIdx: 0, patrolWait: 0,
      hp: def.health * (opts.hpMul || 1), maxHp: def.health * (opts.hpMul || 1), alive: true,
      alert: !!opts.alert, aggro: opts.alert ? 6 : 0, canSee: false, losT: Math.random() * 0.25, dist: 99, lx: x, lz: z, returning: false,
      sight: def.sight, eyeH: def.height * (type === 'crawler' ? .7 : .88),
      animT: Math.random() * 8, moveAmt: 0, curSpeed: 0, stride: 0, recoil: 0, stagger: 0,
      attackT: 0, attackDur: 0, attackWindup: 0, attackHit: false, attackCd: .6 + Math.random() * 1.2, attackAnim: 0,
      shootCd: .8 + Math.random() * 1.2, burstLeft: 0, burstCd: 0, strafe: Math.random() < .5 ? 1 : -1, strafeT: 1 + Math.random() * 2,
      roamT: 1 + Math.random() * 4, tx: x, tz: z, moving: false, stuckT: 0,
      dying: 0, deadT: 0, fallFwd: false, sink: 0, removed: false,
      burn: 0, burnT: 0, burnTick: 0, summonCd: 7, phase: Math.random() * 6.28,
      alertT: 0, hitFlash: 0,
    };
    if (opts.yaw !== undefined) e.yaw = opts.yaw;
    if (this.alertIconMat) {
      const sp = new THREE.Sprite(this.alertIconMat.clone()); sp.position.set(0, def.height + 0.45, 0); sp.scale.setScalar(type === 'boss' ? 1.3 : 0.55); sp.visible = false; sp.renderOrder = 10;
      root.add(sp); e.icon = sp;
    }
    this.list.push(e);
    return e;
  }

  loadSpawns(spawns = SPAWNS) {
    for (const s of spawns) { const type = s[6] || s[0]; this.spawn(type, s[1], s[2], s[3], s[4], { patrol: s[5] }); }
  }
  clear() {
    for (const e of this.list) { if (e.root.parent) this.scene.remove(e.root); }
    this.list.length = 0; this.boss = null; this.wasAnyAlert = false;
  }
  reset(spawns = SPAWNS) { this.clear(); this.loadSpawns(spawns); this.fieldT = 0; }

  aliveCount() { let n = 0; for (const e of this.list) if (e.alive) n++; return n; }
  alertCount() { let n = 0; for (const e of this.list) if (e.alive && e.alert) n++; return n; }
  nearest(x, z, maxD = 999) {
    let best = null, bd = maxD * maxD;
    for (const e of this.list) { if (!e.alive) continue; const d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < bd) { bd = d; best = e; } }
    return best;
  }

  // Alerta por barulho (tiros, passos, explosões). Raio em metros.
  alertNoise(x, z, radius, source = 'noise') {
    if (!radius || radius <= 0) return;
    const r2 = radius * radius;
    for (const e of this.list) {
      if (!e.alive) continue;
      const d2 = (e.x - x) ** 2 + (e.z - z) ** 2;
      if (d2 > r2) continue;
      if (source === 'step' && e.alert && d2 > 36) continue;
      if (!e.alert) {
        e.alert = true; e.aggro = 5; e.lx = x; e.lz = z; e.losT = 0.05; e.alertT = 1.1;
        if (e.kind === 'abomination') this.audio.playGrowl(e.type, Math.sqrt(d2));
      } else { e.aggro = Math.max(e.aggro, 5); if (source !== 'step') { e.lx = x; e.lz = z; } }
    }
  }

  alert(e, x, z, shout = true) {
    const first = !e.alert;
    e.alert = true; e.aggro = 6.5; e.lx = x; e.lz = z;
    if (first) {
      e.alertT = 1.25; e.losT = 0.1;
      const d = Math.hypot(e.x - (this.hooks.playerPos?.().x ?? x), e.z - (this.hooks.playerPos?.().z ?? z));
      if (e.kind === 'abomination') this.audio.playGrowl(e.type, Math.min(18, d));
      else this.audio.playGrowl('soldier', Math.min(16, d));
      if (shout) {
        for (const o of this.list) {
          if (o === e || !o.alive || o.alert) continue;
          const dist = Math.hypot(o.x - e.x, o.z - e.z);
          if (dist < (e.isBoss ? 26 : 11)) { o.alert = true; o.aggro = 5; o.lx = x; o.lz = z; o.alertT = 1.0; o.losT = 0.05 + Math.random() * 0.15; }
        }
      }
      if (!this.wasAnyAlert) { this.wasAnyAlert = true; this.hooks.onFirstAlert?.(e); }
    }
  }

  // ───────────── combate: raios e dano ─────────────
  raycast(ox, oy, oz, dx, dy, dz, maxDist = 130, wallT = Infinity) {
    const out = [], limit = Math.min(maxDist, wallT);
    for (const e of this.list) {
      if (!e.alive) continue;
      const boxes = HITBOX[e.type]; let best = null;
      const sn = Math.sin(e.yaw), cs = Math.cos(e.yaw);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i]; const zoff = b[3] || 0;
        const t = raySphere(ox, oy, oz, dx, dy, dz, e.x + sn * zoff, b[0], e.z + cs * zoff, b[1]);
        if (t >= 0 && t <= limit && (!best || t < best.t)) best = { t, part: b[2], enemy: e };
      }
      if (best) { best.x = ox + dx * best.t; best.y = oy + dy * best.t; best.z = oz + dz * best.t; out.push(best); }
    }
    out.sort((a, b) => a.t - b.t);
    return out;
  }

  damage(e, amount, hit, origin) {
    if (!e.alive) return null;
    const part = hit.part || 'body';
    let mult = 1;
    if (e.isBoss) mult = part === 'chest' ? 1.75 : part === 'head' ? 1.15 : 0.72;
    else if (part === 'head') mult = e.type === 'brute' ? 1.55 : e.type === 'crawler' ? 1.8 : 2.0;
    else if (part === 'chest') mult = 1.4;
    const dealt = Math.max(1, amount * mult);
    e.hp -= dealt; e.hitFlash = 0.14;
    if (!e.alert) { this.alert(e, origin?.x ?? e.x, origin?.z ?? e.z, true); }
    else { e.aggro = 6.5; if (origin) { e.lx = origin.x; e.lz = origin.z; } }
    if (!e.isBoss) {
      e.stagger = Math.min(0.3, e.stagger + 0.05 + dealt / 900);
      const d = hit.dir;
      if (d) { e.x += d.x * Math.min(.22, dealt / 900 + .04); e.z += d.z * Math.min(.22, dealt / 900 + .04); if (e.attackT > 0 && Math.random() < .25) { e.attackT = 0; e.attackAnim = 0; } }
    } else {
      e.stagger = Math.min(0.12, e.stagger + 0.02);
    }
    if (e.hp <= 0) { this.kill(e, { part, dir: hit.dir, head: part === 'head', weapon: hit.weapon }); return { killed: true, part, dealt }; }
    return { killed: false, part, dealt };
  }

  kill(e, info = {}) {
    if (!e.alive) return;
    e.alive = false; e.alert = false; e.attackT = 0; e.attackAnim = 0; e.dying = 0; e.deadT = 0; e.hp = 0;
    const dir = info.dir || { x: 0, y: 0, z: 1 };
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    e.fallFwd = (dir.x * fx + dir.z * fz) > 0.05;
    if (e.icon) e.icon.visible = false;
    const hy = e.height * 0.55;
    const pos = { x: e.x, y: hy, z: e.z };
    // Cabeça arrancada em headshot (não para o chefe)
    if (info.part === 'head' && !e.isBoss && e.parts.head) {
      e.parts.head.visible = false;
      const hp = { x: e.x + fx * (e.type === 'crawler' ? .7 : .15), y: e.height * 0.92, z: e.z + fz * (e.type === 'crawler' ? .7 : .15) };
      this.effects.spawnGib(hp, dir, 1.5, e.kind === 'soldier' ? 'bone' : 'flesh');
      this.effects.spawnBlood(hp, { x: dir.x * .6, y: 1.2, z: dir.z * .6 }, 22, 1.3);
    }
    let gore;
    if (e.isBoss) gore = 36; else if (e.type === 'brute') gore = 12; else if (e.kind === 'abomination') gore = 8; else gore = 5;
    const pow = e.isBoss ? 2.2 : e.type === 'brute' ? 1.5 : e.kind === 'abomination' ? 1.15 : 1;
    this.effects.spawnGore(pos, dir, gore, pow, 'flesh');
    if (e.kind === 'abomination') this.effects.spawnSlime({ x: e.x, y: hy, z: e.z }, dir, Math.round(8 * pow), pow);
    this.effects.bloodPool(e.x, e.z, e.isBoss ? 6.4 : Math.max(1.2, e.radius * 3.1), { life: e.isBoss ? 110 : 70 });
    if (e.isBoss) {
      this.effects.bloodPool(e.x + 2.2, e.z + 1.2, 3.8, { life: 110 }); this.effects.bloodPool(e.x - 2.0, e.z - 1.0, 3.4, { life: 110 });
      this.effects.spawnSlime({ x: e.x, y: 2.2, z: e.z }, { x: 0, y: 1, z: 0 }, 34, 2.4);
      this.effects.spawnSmoke({ x: e.x, y: 2.4, z: e.z }, 20, [0.25, 0.28, 0.24], 2.2, 0.9);
      this.effects.pulse({ x: e.x, y: 3, z: e.z }, 0xff7a3a, 240, 40, 0.6);
      this.audio.playBossRoar(); this.hooks.onShake?.(0.9);
    } else if (e.kind === 'abomination') this.audio.playGrowl(e.type, Math.hypot(e.x - this.hooks.playerPos?.().x || 0, e.z - this.hooks.playerPos?.().z || 0));
    this.hooks.onKill?.(e, info);
    if (e.isBoss) { this.boss = null; this.hooks.onBossDead?.(e, info); }
  }

  // Dano em área (foguetes, slam do chefe, etc.)
  explode(pos, radius, damage, source = 'explosion') {
    let hits = 0, kills = 0, parts = [];
    for (const e of this.list) {
      if (!e.alive) continue;
      const dy = (e.height * 0.5) - Math.max(0.3, pos.y);
      const dist = Math.hypot(e.x - pos.x, e.z - pos.z, dy * 0.6) - e.radius * 0.55;
      if (dist > radius) continue;
      const falloff = clamp(1 - Math.max(0, dist) / radius, 0, 1);
      const dmg = damage * (0.22 + 0.78 * falloff);
      const dx = e.x - pos.x, dz = e.z - pos.z, dl = Math.hypot(dx, dz) || 1;
      const res = this.damage(e, dmg, { part: 'body', dir: { x: dx / dl, y: .3, z: dz / dl }, weapon: source }, pos);
      if (res) { hits++; if (res.killed) kills++; parts.push(res.part); }
    }
    return { hits, kills, parts };
  }

  applyBurn(e, dps, dur, origin) {
    if (!e.alive) return;
    e.burn = Math.max(e.burn, dps); e.burnT = Math.max(e.burnT, dur);
  }

  spawnBoss(x, z, yaw) {
    const b = this.spawn('boss', x, z, yaw, 'boss', { alert: true });
    if (!b) return null;
    b.aggro = 999; b.summonCd = 6.5; this.boss = b; this.wasAnyAlert = true;
    const side = (dx) => { const nx = x + dx, nz = z + 2.2; const near = this.nav.findWalkableNear(nx, nz) || [nx, nz]; return near; };
    for (const dx of [-3.2, 3.2]) { const [cx, cz] = side(dx); const c = this.spawn('crawler', cx, cz, yaw, 'roam', { alert: true }); if (c) c.aggro = 999; }
    return b;
  }

  // Disparo de soldado (hitscan com chance de acerto e efeitos visuais)
  fireSoldierShot(e, player) {
    const sc = SOLDIER_SCALE[e.type] || 1;
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    const muzzle = { x: e.x + fx * 1.08 * sc + fz * 0.14 * sc, y: 1.28 * sc, z: e.z + fz * 1.08 * sc - fx * 0.14 * sc };
    const py = 1.5 + player.y - (player.crouching ? 0.42 : 0) - (player.sprinting ? 0.06 : 0);
    const dist = Math.hypot(player.x - e.x, player.z - e.z);
    let acc = e.def.aimSkill * (1 - clamp((dist - 5) / 38, 0, 0.55));
    if (player.sprinting) acc *= 0.68; if (player.crouching) acc *= 0.8; if (!player.grounded) acc *= 0.75; if (player.moveAmt > 0.6) acc *= 0.86;
    if (player.armor > 5) acc *= 0.92;
    const hit = Math.random() < clamp(acc + 0.05, 0.08, 0.82);
    let tx = player.x, ty = py, tz = player.z;
    // desvio lateral/vertical
    const miss = hit ? rand(0, 0.16) : rand(0.55, 1.5) + dist * 0.02;
    const side = Math.random() < 0.5 ? -1 : 1;
    tx += fz * side * miss * (hit ? 0.5 : 0.8) + rand(-.3, .3) * miss;
    ty += (hit ? rand(-.12, .12) : rand(-0.2, 0.55));
    tz += -fx * side * miss * (hit ? 0.5 : 0.8);
    const dx = tx - muzzle.x, dy = ty - muzzle.y, dz = tz - muzzle.z, len = Math.hypot(dx, dy, dz) || 1;
    this.effects.tracer(muzzle, { x: tx, y: ty, z: tz }, 0xff9a5a, 0.013, 0.055);
    this.effects.flash(muzzle, 0.62 * sc, 0xffc080, 0.05);
    this.effects.pulse(muzzle, 0xffa050, 16, 7, 0.08);
    this.audio.playEnemyShot(dist);
    e.recoil = 1;
    if (hit && player.alive) {
      const dmg = e.def.damage * (1 - clamp((dist - 16) / 40, 0, 0.45));
      player.damage(dmg, e.x, e.z, 'bullet');
    }
    // faísca no impacto do mundo se errou
    if (!hit) {
      const w = this.nav.rayWorld(muzzle.x, muzzle.y, muzzle.z, dx / len, dy / len, dz / len, Math.min(len + 4, 60));
      if (w.hit) { this.effects.spawnSparks({ x: w.x, y: w.y, z: w.z }, { x: w.nx, y: w.ny, z: w.nz }, 3); this.effects.bulletHole({ x: w.x, y: w.y, z: w.z }, { x: w.nx, y: w.ny, z: w.nz }); }
    }
  }

  // ───────────── IA dos inimigos vivos ─────────────
  updateAlive(e, dt, player) {
    const def = e.def, nav = this.nav, time = this.time;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.stagger = Math.max(0, e.stagger - dt);
    e.recoil = Math.max(0, e.recoil - dt * 4.5);
    e.alertT = Math.max(0, e.alertT - dt);
    e.attackCd = Math.max(0, e.attackCd - dt);
    e.shootCd = Math.max(0, e.shootCd - dt);
    e.summonCd -= dt;   // pode ficar negativo; usado só pelo chefe
    e.bileCd = (e.bileCd ?? 2.2) - dt;
    e.animT += dt;

    // queimadura (lança-chamas)
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.burnTick -= dt;
      if (e.burnTick <= 0 && e.alive) {
        e.burnTick = 0.34;
        this.effects.spawnFire({ x: e.x + rand(-.3, .3), y: 0.5 + Math.random() * e.height * .7, z: e.z + rand(-.3, .3) }, { x: 0, y: 1.4, z: 0 }, .26, .4);
        const res = this.damage(e, e.burn * 0.36, { part: 'body', dir: { x: 0, y: 0, z: 0 }, weapon: 'flamethrower' }, { x: e.x, z: e.z });
        if (res && res.killed) return;
      }
      if (e.burnT <= 0) { e.burn = 0; e.burnT = 0; }
    }

    const dx = player.x - e.x, dz = player.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const nx = dx / dist, nz = dz / dist;
    e.dist = dist;
    const py = 1.35 + player.y - (player.crouching ? 0.4 : 0);
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    const facing = fx * nx + fz * nz;

    // visão (LoS testado em intervalos para economizar)
    e.losT -= dt;
    if (e.losT <= 0) {
      e.losT = 0.16 + Math.random() * 0.1;
      const range = e.alert ? Math.max(def.sight, 28) : def.sight;
      const inCone = facing > Math.cos(def.fov) || dist < 2.4;
      e.canSee = player.alive && dist < range && inCone && nav.hasLOS(e.x, e.eyeH, e.z, player.x, py, player.z);
    }
    if (e.canSee && player.alive) {
      if (!e.alert) {
        const detectDelay = (0.34 + dist * 0.022) * (player.crouching ? 1.35 : player.sprinting ? 0.75 : 1);
        e.sightT = (e.sightT || 0) + dt;
        if (dist < 3.2) e.sightT = 9;
        if (e.sightT >= detectDelay) { this.alert(e, player.x, player.z, true); }
      } else { e.aggro = 6.5; e.lx = player.x; e.lz = player.z; }
    } else if (!e.alert) {
      e.sightT = Math.max(0, (e.sightT || 0) - dt * 0.8);
    }

    // perda de interesse
    if (e.alert && !e.isBoss) {
      if (!e.canSee) e.aggro -= dt;
      if (e.aggro <= 0) { e.alert = false; e.sightT = 0; e.returning = true; e.attackT = 0; e.burstLeft = 0; }
    }

    e.curSpeed = 0;
    let wantMove = false, tx = e.x, tz = e.z, speed = def.speed;

    if (!e.alert) {
      // ───── patrulha / guarda / roaming / alimentação ─────
      if (e.returning) {
        const hx = e.homeX - e.x, hz = e.homeZ - e.z, hd = Math.hypot(hx, hz);
        if (hd < 0.8) { e.returning = false; e.yaw = turnToward(e.yaw, e.homeYaw, 4 * dt); }
        else { tx = e.homeX; tz = e.homeZ; wantMove = true; speed *= 0.62; e.yaw = turnToward(e.yaw, Math.atan2(hx, hz), 5 * dt); }
      } else if (e.mode === 'patrol' && e.patrol && e.patrol.length > 1) {
        const wp = e.patrol[e.patrolIdx % e.patrol.length];
        const wx = wp[0] - e.x, wz = wp[1] - e.z, wd = Math.hypot(wx, wz);
        if (wd < 0.75) {
          e.patrolWait += dt;
          if (e.patrolWait > 1.6 + (e.id % 3) * 0.5) { e.patrolWait = 0; e.patrolIdx = (e.patrolIdx + 1) % e.patrol.length; }
          // olha em volta enquanto espera
          e.yaw = turnToward(e.yaw, e.homeYaw + Math.sin(time * 0.6 + e.id) * 0.65, 1.8 * dt);
        } else {
          tx = wp[0]; tz = wp[1]; wantMove = true; speed *= 0.5;
          e.yaw = turnToward(e.yaw, Math.atan2(wx, wz), 3.6 * dt);
        }
      } else if (e.mode === 'roam') {
        e.roamT -= dt;
        const rx = e.tx - e.x, rz = e.tz - e.z, rd = Math.hypot(rx, rz);
        if (e.roamT <= 0 && rd < 0.9 || rd < 0.25 || !e.hasTarget) {
          if (e.roamWait > 0) { e.roamWait -= dt; e.yaw = turnToward(e.yaw, e.homeYaw + Math.sin(time * 0.5 + e.id) * 0.8, 1.4 * dt); }
          else {
            const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 5;
            const near = nav.findWalkableNear(e.homeX + Math.cos(a) * r, e.homeZ + Math.sin(a) * r);
            if (near) { e.tx = near[0]; e.tz = near[1]; e.hasTarget = true; e.roamWait = 0.6 + Math.random() * 1.6; e.roamT = 6; }
            else { e.roamWait = 0.5; }
          }
        } else if (e.roamWait > 0) {
          e.roamWait -= dt;
          e.yaw = turnToward(e.yaw, Math.atan2(rx, rz), 1.5 * dt);
        } else {
          tx = e.tx; tz = e.tz; wantMove = true; speed *= 0.42;
          e.yaw = turnToward(e.yaw, Math.atan2(rx, rz), 3.2 * dt);
        }
      } else if (e.mode === 'feed') {
        e.yaw += Math.sin(time * 0.7 + e.id * 2) * 0.18 * dt;
        if (Math.random() < dt * 0.05 && this.audio) this.audio.playGrowl(e.type, 14 + Math.random() * 8);
      } else { // guard
        e.yaw = turnToward(e.yaw, e.homeYaw + Math.sin(time * 0.45 + e.id * 1.7) * 0.55, 1.2 * dt);
        if (e.mode === 'guard' && e.homeX !== undefined) {
          const hd = Math.hypot(e.homeX - e.x, e.homeZ - e.z);
          if (hd > 1.2) { tx = e.homeX; tz = e.homeZ; wantMove = true; speed *= 0.6; }
        }
      }
      // reparo: preso em parede
      if (wantMove) { e.tx = tx; e.tz = tz; }
    } else {
      // ───── combate ─────
      const tgtX = e.canSee ? player.x : e.lx, tgtZ = e.canSee ? player.z : e.lz;
      const tdx = tgtX - e.x, tdz = tgtZ - e.z, td = Math.hypot(tdx, tdz) || 0.001;
      const wantYaw = Math.atan2(tdx, tdz);
      const turnRate = e.kind === 'abomination' ? 4.2 : 6.2;

      if (e.kind === 'soldier') {
        e.attackT = 0;
        if (e.attackAnim > 0) e.attackAnim = 0;
        if (e.stagger <= 0) e.yaw = turnToward(e.yaw, wantYaw, turnRate * dt);
        const prefer = e.type === 'heavy' ? 10 : 8;
        if (e.canSee) {
          if (dist > prefer + 4.5 || e.stagger > 0) { tx = player.x; tz = player.z; wantMove = dist > 6; speed *= 0.95; }
          else if (dist < prefer - 4) {
            tx = e.x - nx * 3; tz = e.z - nz * 3; wantMove = true; speed *= 0.55;
          } else {
            e.strafeT -= dt;
            if (e.strafeT <= 0) { e.strafeT = 1.1 + Math.random() * 1.8; e.strafe = Math.random() < .5 ? 1 : -1; }
            tx = e.x + (-nz) * e.strafe * 3; tz = e.z + nx * e.strafe * 3; wantMove = true; speed *= 0.44;
          }
          const aimErr = Math.abs(angleDelta(e.yaw, wantYaw));
          if (aimErr < 0.24 && dist < 28 && e.stagger <= 0) {
            if (e.burstLeft > 0) {
              e.burstCd -= dt;
              if (e.burstCd <= 0) {
                e.burstCd = 0.105 + Math.random() * 0.035;
                e.burstLeft--;
                this.fireSoldierShot(e, player);
                if (e.burstLeft <= 0) e.shootCd = def.fireRate * (0.75 + Math.random() * 0.55);
              }
            } else if (e.shootCd <= 0) {
              e.burstLeft = def.burst; e.burstCd = 0; e.shootCd = 0;
            }
          } else if (e.burstLeft === 0) {
            // mantém contagem regressiva normal
          }
        } else {
          e.burstLeft = 0;
          tx = tgtX; tz = tgtZ; wantMove = td > 1.4; speed *= 0.9;
        }
      } else {
        // ───── abominações: investida e golpe corpo a corpo ─────
        const atk = ATK[e.type] || ATK.mutant;
        const reach = atk.reach;
        if (e.attackT > 0) {
          e.attackT -= dt;
          const prog = clamp(1 - e.attackT / e.attackDur, 0, 1);
          if (!e.attackHit && e.attackT <= e.attackDur - e.attackWindup) {
            e.attackHit = true;
            const hitRange = reach + 0.35;
            const face = fx * nx + fz * nz;
            if (dist < hitRange && face > 0.15 && player.alive) {
              const dmg = def.damage * (e.isBoss ? (dist < 3.2 ? 1 : 0.75) : 1);
              player.damage(dmg, e.x, e.z, 'melee');
              if (e.isBoss || e.type === 'brute') this.hooks.onShake?.(e.isBoss ? 0.85 : 0.4);
              this.effects.spawnDust({ x: player.x, y: 0.15, z: player.z }, 5, [0.3, 0.28, 0.25]);
            }
            if (e.isBoss || e.type === 'brute') {
              const gy = 0.09;
              this.effects.shockwave({ x: e.x + fx * 1.6, y: gy, z: e.z + fz * 1.6 }, 0.5, e.isBoss ? 7.5 : 4.2, e.isBoss ? 0xff6a3a : 0xc9b08a, 0.5);
              this.effects.spawnDust({ x: e.x + fx * 1.8, y: 0.2, z: e.z + fz * 1.8 }, e.isBoss ? 16 : 8, [0.34, 0.31, 0.27]);
              this.audio.playImpact('concrete', e.isBoss ? 1 : 0.6);
              if (e.isBoss) this.effects.pulse({ x: e.x, y: 1.5, z: e.z }, 0xff7a3a, 80, 26, 0.3);
            }
          }
          if (e.attackT <= 0) {
            e.attackCd = (def.attackRate || 1) * (e.isBoss ? 0.78 : 0.9) + Math.random() * 0.2;
            e.attackAnim = 0;
          }
          e.yaw = turnToward(e.yaw, wantYaw, 1.2 * dt);
        } else {
          e.attackAnim = 0;
          const chaseSpeed = speed * (e.isBoss ? 0.78 : e.canSee ? 1 : 0.72);
          if (dist > reach * 0.72 || !e.canSee) {
            tx = tgtX; tz = tgtZ; wantMove = !(e.canSee && dist <= reach * 0.75);
            speed = chaseSpeed;
          } else if (e.canSee) {
            // perto o bastante: encara o jogador e golpeia
            wantMove = false;
          }
          if (e.stagger <= 0) e.yaw = turnToward(e.yaw, wantYaw, turnRate * dt);
          const faceErr = Math.abs(angleDelta(e.yaw, wantYaw));
          if (e.canSee && dist < reach * 0.92 && e.attackCd <= 0 && faceErr < 0.9 && e.stagger <= 0) {
            e.attackT = e.attackDur = atk.dur; e.attackWindup = atk.windup; e.attackHit = false; e.attackAnim = 1;
            this.audio.playSwing();
            if (e.isBoss) {
              // rugido de investida
              if (Math.random() < 0.5) this.audio.playGrowl('boss', Math.max(0, dist - 8));
            }
          }
        }

        // habilidades do chefe: invocar crias e cuspir bile
        if (e.isBoss) {
          if (e.summonCd <= 0) {
            e.summonCd = 12 + Math.random() * 4;
            const alive = this.list.filter(o => o.alive && o !== e).length;
            if (alive < 14) {
              for (const s of [-1, 1]) {
                const sx = e.x + s * 3.2, sz = e.z + 2.0;
                const near = nav.findWalkableNear(sx, sz);
                if (near) {
                  const c = this.spawn('crawler', near[0], near[1], e.yaw, 'roam', { alert: true });
                  if (c) { c.aggro = 999; c.yaw = e.yaw; }
                }
              }
              this.audio.playBossRoar();
              this.effects.spawnSmoke({ x: e.x, y: 1.2, z: e.z }, 14, [0.22, 0.26, 0.2], 1.8, 0.6);
              this.hooks.onRadio?.('O CARNIÇAL está gerando crias!');
            }
          }
          if (e.canSee && dist > 6 && dist < 30 && e.bileCd <= 0 && player.alive) {
            e.bileCd = 3.0 + Math.random() * 1.6;
            this._throwBile(e, player);
          }
        }
      }
    }

    // aplica movimento (campo de fluxo quando perseguindo o jogador)
    if (wantMove) {
      let mx = tx - e.x, mz = tz - e.z, md = Math.hypot(mx, mz);
      let ax = mx / (md || 1), az = mz / (md || 1);
      if (e.alert && e.canSee && dist > 3.5 && md > 2.0) {
        const step = nav.nextStep(e.x, e.z);
        if (step) { const sx = step[0] - e.x, sz = step[1] - e.z, sd = Math.hypot(sx, sz) || 1; ax = sx / sd; az = sz / sd; }
      }
      // desvio quando emperrado
      if (e.stuckT > 0.35) {
        const wig = Math.sin(time * 4.2 + e.id) > 0 ? 1 : -1;
        const bx = ax, bz = az;
        ax = bx - bz * 0.8 * wig; az = bz + bx * 0.8 * wig; // desliza lateralmente
      }
      const ml = Math.hypot(ax, az) || 1; ax /= ml; az /= ml;
      const stepLen = Math.min(md, speed * dt * (e.stagger > 0 ? 0.35 : 1));
      const [cx, cz] = nav.collide(e.x + ax * stepLen, e.z + az * stepLen, Math.min(0.85, e.radius * 0.78));
      const moved = Math.hypot(cx - e.x, cz - e.z);
      e.x = cx; e.z = cz;
      e.curSpeed = dt > 0 ? moved / dt : 0;
      e.moving = true;
      e.stride += moved * 2.4;
      if (md > 0.2 && moved < stepLen * 0.3) e.stuckT += dt; else e.stuckT = Math.max(0, e.stuckT - dt * 2);
    } else {
      e.moving = false;
      e.stuckT = Math.max(0, e.stuckT - dt * 2);
    }

    // anima e posiciona
    const targetAmt = wantMove ? Math.min(1, e.curSpeed / Math.max(0.5, def.speed * 0.5)) : 0;
    e.moveAmt += (targetAmt - e.moveAmt) * Math.min(1, dt * 9);
    e.root.position.set(e.x, 0, e.z);
    e.root.rotation.y = e.yaw;
    this.animate(e, dt);
  }

  _throwBile(e, player) {
    if (!this.projectiles) this.projectiles = [];
    let mesh = this._bilePool && this._bilePool.find(p => !p.active);
    if (!mesh) {
      const geo = new THREE.IcosahedronGeometry(0.24, 1);
      const mat = new THREE.MeshStandardMaterial({ color: 0x6fbf2e, emissive: 0x7dff32, emissiveIntensity: 2.4, roughness: .3 });
      mesh = new THREE.Mesh(geo, mat); mesh.visible = false; this.scene.add(mesh);
      mesh.userData = { active: false };
      if (!this._bilePool) this._bilePool = [];
      this._bilePool.push(mesh);
    }
    mesh.visible = true; mesh.userData.active = true;
    const sx = e.x + Math.sin(e.yaw) * 1.1, sy = 3.6, sz = e.z + Math.cos(e.yaw) * 1.1;
    mesh.position.set(sx, sy, sz);
    const tx = player.x + rand(-1.5, 1.5), tz = player.z + rand(-1.5, 1.5);
    const flight = clamp(Math.hypot(tx - sx, tz - sz) / 13, 0.6, 2.2);
    const ty = 0.5;
    const p = { mesh, x: sx, y: sy, z: sz, vx: (tx - sx) / flight, vz: (tz - sz) / flight, vy: (ty - sy + 0.5 * 16 * flight * flight) / flight, life: flight + 0.1, radius: 2.15, dmg: 26, owner: e };
    this.projectiles.push(p);
    this.audio.playGrowl('boss', Math.max(0, e.dist - 10));
    this.effects.spawnSlime({ x: sx, y: sy, z: sz }, { x: 0, y: 0.5, z: 0 }, 6, 0.8);
  }

  _updateProjectiles(dt, player) {
    if (!this.projectiles || !this.projectiles.length) return;
    const pars = this.projectiles;
    for (let i = pars.length - 1; i >= 0; i--) {
      const p = pars[i];
      p.life -= dt; p.vy -= 16 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 6; p.mesh.rotation.y += dt * 4;
      const hitPlayer = player.alive && Math.hypot(p.x - player.x, p.y - (1.1 + player.y), p.z - player.z) < 1.15;
      if (p.y <= 0.25 || p.life <= 0 || hitPlayer) {
        const pos = { x: p.x, y: Math.max(0.25, p.y), z: p.z };
        this.effects.spawnSlime(pos, { x: 0, y: 1, z: 0 }, 18, 1.4);
        this.effects.spawnSmoke(pos, 7, [0.24, 0.32, 0.16], 1.1, 0.42);
        this.effects.pulse(pos, 0x8dff4a, 55, 12, 0.24);
        this.effects.shockwave({ x: p.x, y: 0, z: p.z }, 0.4, p.radius * 1.25, 0x8dff4a, 0.35);
        this.audio.playImpact('flesh', 0.75);
        if (player.alive) {
          const d = Math.hypot(p.x - player.x, p.z - player.z);
          if (d < p.radius) player.damage(p.dmg * clamp(1 - d / p.radius, 0.25, 1), p.x, p.z, 'bile');
        }
        p.mesh.visible = false; p.mesh.userData.active = false;
        pars.splice(i, 1);
      }
    }
  }

  // ───────────── animação procedural dos modelos ─────────────
  animate(e, dt) {
    const P = e.parts, pv = e.info.pivots; if (!P || !pv) return;
    const m = e.moveAmt, t = e.animT, ph = e.stride;
    const hitK = e.hitFlash > 0 ? 1 : 0;
    const atk = e.attackT > 0 ? clamp(1 - e.attackT / Math.max(0.01, e.attackDur), 0, 1) : 0;
    const windF = e.attackDur > 0 ? e.attackWindup / e.attackDur : 0.4;
    let atkPose = 0;
    if (e.attackT > 0) atkPose = atk < windF ? -1.5 * (atk / windF) : -1.5 + 2.5 * ((atk - windF) / (1 - windF));

    if (e.kind === 'soldier') {
      const s = e.type === 'heavy' ? 1.1 : 1;
      const sw = Math.sin(ph * 2) * 0.55 * m;
      if (P.legR) P.legR.rotation.x = sw;
      if (P.legL) P.legL.rotation.x = -sw;
      if (P.armL) { P.armL.rotation.x = -sw * 0.4 + (e.alert ? -0.05 : 0); P.armL.rotation.z = 0; }
      if (P.armR) {
        P.armR.rotation.x = -e.recoil * 0.14 - Math.sin(t * 1.5 + e.id) * 0.012 - sw * 0.12 + (e.alert ? -0.04 : 0.04);
        P.armR.rotation.y = e.alert ? -0.05 : 0;
      }
      if (P.torso) {
        P.torso.rotation.x = -e.recoil * 0.05 + (e.stagger > 0 ? -e.stagger * 0.8 : 0) + Math.sin(t * 1.2 + e.id) * 0.012;
        P.torso.rotation.y = Math.sin(ph) * 0.06 * m;
        P.torso.rotation.z = Math.sin(ph) * 0.025 * m + (e.stagger > 0 ? e.stagger * 0.5 : 0);
        P.torso.position.y = pv.torso[1] + Math.abs(Math.sin(ph)) * 0.022 * s * m;
      }
      if (P.head) {
        const look = e.alert && !e.canSee ? Math.sin(t * 2.6 + e.id) * 0.35 : Math.sin(t * 0.8 + e.id) * 0.14;
        P.head.rotation.y = look;
        P.head.rotation.x = Math.sin(t * 1.1 + e.id) * 0.03 - e.recoil * 0.03;
      }
      e.root.position.y = Math.max(0, -0.02 * m);
    } else if (e.type === 'crawler') {
      const sw = Math.sin(ph * 2.6) * 0.55 * m;
      const legAmp = Math.max(0.12, m);
      if (P.body) {
        P.body.rotation.z = Math.sin(ph * 1.3) * 0.05 * m;
        P.body.rotation.x = Math.sin(t * 2.2 + e.id) * 0.025 + (atk > 0 ? -0.1 * Math.sin(atk * Math.PI) : 0);
        P.body.position.y = pv.body[1] + Math.sin(t * 3.1 + e.id) * 0.025 + Math.abs(Math.sin(ph * 2.6)) * 0.035 * m;
      }
      if (P.head) {
        P.head.rotation.x = -0.1 + Math.sin(t * 2 + e.id) * 0.06 + (e.attackT > 0 ? -0.45 * Math.sin(atk * Math.PI) : 0);
        P.head.rotation.y = Math.sin(t * 1.3 + e.id) * 0.22;
        P.head.position.y = pv.head[1] + Math.sin(t * 3.1 + e.id + 0.5) * 0.02;
      }
      if (P.legFL) P.legFL.rotation.x = sw * legAmp;
      if (P.legBR) P.legBR.rotation.x = sw * legAmp;
      if (P.legFR) P.legFR.rotation.x = -sw * legAmp;
      if (P.legBL) P.legBL.rotation.x = -sw * legAmp;
      if (P.tail) P.tail.rotation.y = Math.sin(t * 4.2 + e.id) * 0.32 * (0.4 + m * 0.6);
    } else {
      // mutante / bruto / chefe (bípedes)
      const heavy = e.type === 'brute' ? 1.35 : e.isBoss ? 2.0 : 1;
      const sw = Math.sin(ph * 1.9) * 0.5 * m * (e.isBoss ? 0.75 : 1);
      if (P.legR) P.legR.rotation.x = sw;
      if (P.legL) P.legL.rotation.x = -sw;
      const armSwing = e.isBoss ? 0 : sw * 0.7;
      if (P.armR) {
        P.armR.rotation.x = armSwing + atkPose * (e.isBoss ? 0.85 : 0.9) + Math.sin(t * 1.7 + e.id) * 0.03;
        P.armR.rotation.z = e.isBoss ? 0.06 : 0;
      }
      if (P.armL) {
        P.armL.rotation.x = -armSwing + atkPose * (e.isBoss ? 0.55 : 0.8) + Math.sin(t * 1.5 + e.id + 1) * 0.03;
        P.armL.rotation.z = e.isBoss ? -0.06 : 0;
      }
      if (P.torso) {
        const breathe = Math.sin(t * 1.4 + e.id) * 0.018;
        P.torso.rotation.x = 0.07 + Math.sin(ph) * 0.03 * m + (e.attackT > 0 ? atkPose * 0.13 : 0) + breathe;
        P.torso.rotation.y = Math.sin(ph) * 0.07 * m + (e.alert && !e.canSee ? Math.sin(t * 1.8 + e.id) * 0.18 : 0);
        P.torso.rotation.z = Math.sin(ph) * 0.03 * m;
        P.torso.position.y = pv.torso[1] + Math.abs(Math.sin(ph)) * 0.035 * m + breathe * 0.7 * heavy;
      }
      if (P.head) {
        P.head.rotation.x = -0.05 + Math.sin(t * 1.3 + e.id) * 0.05 - e.recoil * 0.2 + (e.isBoss && e.alert ? -0.12 + Math.sin(t * 2.2) * 0.06 : 0);
        P.head.rotation.y = e.alert && !e.canSee ? Math.sin(t * 2.4 + e.id) * 0.4 : Math.sin(t * 0.7 + e.id) * 0.16;
        P.head.rotation.z = Math.sin(t * 0.9 + e.id) * 0.03;
      }
      if (e.isBoss) {
        const sway = (k, p) => { if (P[k]) { P[k].rotation.x = Math.sin(t * 2.1 + p) * 0.16; P[k].rotation.y = Math.sin(t * 1.6 + p * 2) * 0.2; P[k].rotation.z = Math.cos(t * 1.9 + p) * 0.12; } };
        sway('tendrilA', 0); sway('tendrilB', 2.1); sway('tendrilC', 4.2);
      }
      e.root.position.y = 0;
    }
    if (hitK && P.torso) { P.torso.rotation.x += Math.sin(t * 60) * 0.025; }
  }

  updateDead(e, dt) {
    e.deadT += dt;
    const fall = e.isBoss ? 2.3 : e.type === 'brute' ? 1.25 : 0.8;
    const k = 1 - Math.pow(1 - clamp(e.deadT / fall, 0, 1), 3);
    e.root.rotation.x = (e.fallFwd ? 1 : -1) * k * (e.isBoss ? 1.15 : 1.46);
    const restY = e.isBoss ? 0.15 : 0.04 * e.height;
    e.root.position.y = restY * k;
    // pequeno solavanco no impacto com o chão
    if (e.deadT > fall && !e.landed) {
      e.landed = true;
      const p = { x: e.x, y: 0.15, z: e.z };
      this.effects.spawnDust(p, e.isBoss ? 18 : Math.round(4 + e.radius * 4), [0.3, 0.28, 0.25]);
      if (e.isBoss) this.hooks.onShake?.(0.5);
    }
    const removeAt = e.isBoss ? 90 : 26;
    if (e.deadT > removeAt - 5) {
      const s = clamp((e.deadT - (removeAt - 5)) / 5, 0, 1);
      e.root.position.y = restY * k - s * s * 2.6;
      if (e.deadT >= removeAt) {
        if (e.root.parent) this.scene.remove(e.root);
        e.removed = true;
      }
    }
  }

  update(dt, player) {
    this.time += dt;
    const nav = this.nav;
    this.fieldT -= dt;
    if (this.fieldT <= 0) { this.fieldT = 0.24; nav.computeField(player.x, player.z); }
    this._updateProjectiles(dt, player);
    let anyAlert = false;
    for (const e of this.list) {
      if (e.removed) continue;
      if (!e.alive) { this.updateDead(e, dt); continue; }
      e.animT += dt;
      this.updateAlive(e, dt, player);
      if (e.alive && e.alert) anyAlert = true;
      // ícone de alerta
      if (e.icon) {
        const show = e.alive && (e.alert || (e.sightT || 0) > 0.15);
        e.icon.visible = show;
        if (show) {
          e.icon.material.opacity = e.alert ? (0.75 + Math.sin(this.time * 9 + e.id) * 0.25) : 0.6;
          e.icon.position.y = e.height + 0.45 + Math.sin(this.time * 3 + e.id) * 0.05;
        }
      }
    }
    // Separação simples entre inimigos
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (!a.alive) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j]; if (!b.alive) continue;
        const dx = b.x - a.x, dz = b.z - a.z, min = (a.radius + b.radius) * 0.82;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01, push = (min - d) * 0.5;
        const nx = dx / d, nz = dz / d;
        const wa = b.isBoss ? 1 : a.isBoss ? 0 : 0.5, wb = 1 - wa;
        const [ax, az] = nav.collide(a.x - nx * push * wa, a.z - nz * push * wa, Math.min(a.radius * .8, .8));
        const [bx, bz] = nav.collide(b.x + nx * push * wb, b.z + nz * push * wb, Math.min(b.radius * .8, .8));
        a.x = ax; a.z = az; b.x = bx; b.z = bz;
      }
    }
    this.anyAlert = anyAlert;
  }
}
