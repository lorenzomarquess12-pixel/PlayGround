// Jogador em primeira pessoa: movimento, câmera, armas, recuo, recarga, ADS e projéteis.
import * as THREE from 'three';
import { WEAPON_BY_ID } from './data.js';
import { buildWeaponModel } from './weapons.js';
import { clamp, damp, lerp } from './nav.js';

const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3();
const _dir = new THREE.Vector3(), _muzzle = new THREE.Vector3(), _end = new THREE.Vector3();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();

const FIRE_MODE_LABEL = {
  auto: 'AUTO', semi: 'SEMI', burst: 'RAJADA 3', pump: 'BOMBA', bolt: 'FERROLHO',
  spin: 'ROTAÇÃO', rocket: 'FOGUETE', flame: 'CHAMA', rail: 'RAIL',
};

function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

export class Player {
  constructor({ camera, scene, M, nav, effects, audio, onEvent }) {
    this.camera = camera; this.scene = scene; this.M = M; this.nav = nav;
    this.effects = effects; this.audio = audio; this.onEvent = onEvent || (() => {});
    this.sens = 0.0022; this.mult = 1;
    this.baseFov = 72;
    this.rig = new THREE.Group(); this.rig.name = 'viewmodel';
    camera.add(this.rig);
    // luz suave presa à câmera para o viewmodel nunca sumir no escuro
    this.camLight = new THREE.PointLight(0xffe6c8, 1.25, 4.5, 2);
    this.camLight.position.set(0.15, 0.1, 0.05);
    camera.add(this.camLight);

    this.modelCache = new Map();
    this.rockets = [];
    this.currentSlot = 0; this.slots = [];
    this.weaponObj = null; this.muzzleMarker = null;
    this.state = null;
    this.x = 0; this.z = 45; this.y = 0; this.vy = 0; this.grounded = true;
    this.yaw = 0; this.pitch = 0; this.roll = 0;
    this.health = 100; this.maxHealth = 100; this.armor = 75; this.maxArmor = 100;
    this.alive = true; this.deathT = 0;
    this.vx = 0; this.vz = 0; this.moveAmt = 0; this.crouching = false; this.sprinting = false;
    this.bobPhase = 0; this.stepDist = 0; this.landDip = 0; this.landVel = 0;
    this.crouchT = 0; this.eyeH = 1.68;
    this.recoilPitch = 0; this.recoilYaw = 0; this.recoilVelP = 0; this.recoilVelY = 0;
    this.shake = 0; this.shakeT = 0; this.hurtT = 0; this.lastDamageT = 99;
    this.switching = 0; this.pendingSlot = -1; this.swapped = false;
    this.reloading = false; this.reloadT = 0; this.reloadDur = 1;
    this.cooldown = 0; this.burstLeft = 0; this.firePressed = false;
    this.spinUp = 0; this.flameTick = 0; this.flameSoundT = 0; this.burnAcc = 0;
    this.adsT = 0; this.adsHeld = false; this.scoped = false;
    this.swayX = 0; this.swayY = 0; this.viewKick = 0; this.viewKickRot = 0; this.cycleT = 0; this.cycleDur = 0.5; this.cycleSound = false;
    this.time = 0; this.stats = { shots: 0, hits: 0 };
    this.weaponName = ''; this.lastFov = 72;
  }

  // ───────────── loadout / armas ─────────────
  setLoadout(ids, preserve = false) {
    const prev = {};
    if (preserve) for (const s of this.slots) prev[s.spec.id] = { ammo: s.ammo, reserve: s.reserve };
    this.slots = ids.map(id => {
      const spec = WEAPON_BY_ID[id] || WEAPON_BY_ID.m16;
      const old = preserve ? prev[id] : null;
      return { spec, ammo: old ? old.ammo : spec.mag, reserve: old ? old.reserve : spec.reserve };
    });
    if (this.currentSlot >= this.slots.length) this.currentSlot = 0;
    this.equipSlot(this.currentSlot, true);
  }

  reset(x, z, yaw, loadoutIds) {
    this.x = x; this.z = z; this.y = 0; this.vy = 0; this.grounded = true;
    this.yaw = yaw; this.pitch = 0; this.roll = 0;
    this.health = this.maxHealth; this.armor = 75; this.alive = true; this.deathT = 0;
    this.vx = 0; this.vz = 0; this.moveAmt = 0; this.recoilPitch = 0; this.recoilYaw = 0; this.recoilVelP = 0; this.recoilVelY = 0;
    this.shake = 0; this.hurtT = 0; this.lastDamageT = 99; this.bobPhase = 0; this.stepDist = 0; this.landDip = 0; this.landVel = 0;
    this.switching = 0; this.pendingSlot = -1; this.reloading = false; this.reloadT = 0; this.cooldown = 0; this.burstLeft = 0;
    this.spinUp = 0; this.adsT = 0; this.adsHeld = false; this.scoped = false; this.firePressed = false; this.stats = { shots: 0, hits: 0 };
    this.time = 0; this.flameTick = 0; this.cycleT = 0;
    for (const r of this.rockets) this.scene.remove(r.mesh);
    this.rockets.length = 0;
    this.currentSlot = 0;
    this.setLoadout(loadoutIds);
    this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
  }

  _getWeaponObject(spec) {
    let entry = this.modelCache.get(spec.id);
    if (entry) return entry;
    const model = buildWeaponModel(spec, this.M);
    const center = model.userData.center.clone();
    model.position.copy(center).multiplyScalar(-1);
    const spin = new THREE.Group(); spin.rotation.y = Math.PI / 2; spin.add(model);
    const wrap = new THREE.Group(); wrap.add(spin);
    const marker = new THREE.Object3D();
    marker.position.copy(model.userData.muzzleLocal).sub(center);
    spin.add(marker);
    entry = { wrap, spin, model, marker, size: model.userData.size.clone() };
    this.modelCache.set(spec.id, entry);
    return entry;
  }

  _removeWeaponObject() {
    if (this.weaponObj) { this.rig.remove(this.weaponObj.wrap); this.weaponObj = null; this.muzzleMarker = null; }
  }

  equipSlot(idx, instant = false) {
    if (idx < 0 || idx >= this.slots.length) return;
    this.currentSlot = idx;
    const st = this.slots[idx];
    const spec = st.spec;
    this.state = st;
    this._removeWeaponObject();
    const obj = this._getWeaponObject(spec);
    this.weaponObj = obj;
    this.muzzleMarker = obj.marker;
    this.rig.add(obj.wrap);
    this.weaponName = spec.name;
    this.reloading = false; this.reloadT = 0; this.burstLeft = 0; this.spinUp = 0; this.cycleT = 0;
    this.adsHeld = false; this.adsT = 0; this.scoped = false;
    // enquadramento por classe: normaliza o comprimento do modelo para caber na câmera sem cortar a coronha
    const big = /^(rpg|minigun|m249|barrett|awp|railgun|flamethrower|kar98|svd)$/.test(spec.id);
    const pistol = !!spec.model.pistol;
    const L = Math.max(0.2, obj.size.x || 1);
    const target = pistol ? 0.25 : Math.min(0.84, Math.max(0.58, L * 0.55));
    obj.wrap.scale.setScalar(target / L);
    const half = target / 2;
    this._hip = pistol ? [0.19, -0.155, -0.42] : big ? [0.26, -0.235, -(0.13 + half)] : [0.22, -0.205, -(0.11 + half)];
    this._ads = pistol ? [0, -0.10, -0.33] : [0, -0.115, -(0.07 + half)];
    this._baseYaw = pistol ? 0.045 : 0.085;
    if (instant) this._applyView(0, 0);
    this.onEvent({ type: 'weapon', spec });
  }

  switchSlot(idx) {
    if (idx === this.currentSlot || idx < 0 || idx >= this.slots.length) return;
    if (this.switching > 0) { this.pendingSlot = idx; return; }
    this.pendingSlot = idx; this.switching = 0.34; this.swapped = false;
    this.reloading = false; this.burstLeft = 0; this.adsHeld = false; this.spinUp = 0;
    this.audio.playSwitch();
  }
  nextWeapon(dir) {
    const n = this.slots.length;
    this.switchSlot(((this.currentSlot + dir) % n + n) % n);
  }

  startReload() {
    const st = this.state; if (!st || this.reloading || this.switching > 0 || this.alive === false) return;
    if (st.ammo >= st.spec.mag || st.reserve <= 0) return;
    this.reloading = true; this.reloadT = 0; this.reloadDur = st.spec.reload;
    this.burstLeft = 0; this.spinUp = 0; this.adsHeld = false;
    const kind = st.spec.mode === 'pump' || st.spec.mode === 'bolt' ? 'pump' : st.spec.mode === 'rocket' ? 'bolt' : 'mag';
    this.audio.playReload(this.reloadDur, kind);
    this.onEvent({ type: 'reload' });
  }

  // ───────────── entrada ─────────────
  look(dx, dy) {
    if (!this.alive) return;
    const mul = this.sens * this.mult * (this.scoped ? (this.camera.fov / this.baseFov + 0.15) : this.adsT > 0.5 ? 0.78 : 1);
    this.yaw -= dx * mul;
    this.pitch -= dy * mul;
    this.pitch = clamp(this.pitch, -1.48, 1.48);
    this.swayX = clamp(this.swayX - dx * 0.00022, -0.035, 0.035);
    this.swayY = clamp(this.swayY + dy * 0.00018, -0.025, 0.025);
  }
  onTriggerDown() { this.firePressed = true; }

  addShake(a) { this.shake = Math.max(this.shake, a); this.shakeT = Math.max(this.shakeT, 0.35); }

  damage(amount, sx, sz, type = 'bullet') {
    if (!this.alive) return;
    const absorb = Math.min(this.armor, amount * 0.62);
    this.armor = Math.max(0, this.armor - absorb);
    const dmg = amount - absorb;
    this.health -= dmg;
    this.lastDamageT = 0; this.hurtT = 0.55;
    this.addShake(Math.min(0.5, 0.12 + amount * 0.012));
    this.audio.playDamage(amount);
    let angle = 0;
    if (sx !== undefined && sz !== undefined) {
      const bearing = Math.atan2(sx - this.x, -(sz - this.z));
      angle = bearing - (-this.yaw);
    }
    this.onEvent({ type: 'damage', amount, angle, type });
    if (this.health <= 0) {
      this.health = 0; this.alive = false; this.deathT = 0; this.adsHeld = false; this.firePressed = false;
      this.reloading = false; this.burstLeft = 0; this.spinUp = 0;
      this.audio.playDeath();
      this.onEvent({ type: 'death' });
    }
  }

  // ───────────── atualização principal ─────────────
  update(dt, input, enemies) {
    this.time += dt;
    this.lastDamageT += dt;
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.landDip += this.landVel * dt; this.landVel -= 40 * dt; if (this.landDip < -0.4) { this.landDip = -0.4; this.landVel = 0; }

    if (!this.alive) {
      this.deathT += dt;
      const k = smoothstep(Math.min(1, this.deathT / 0.85));
      this.camera.position.set(this.x, lerp(this.eyeH, 0.32, k), this.z);
      this.camera.rotation.set(this.pitch * (1 - k) + 0.12 * k, this.yaw, 0.55 * k, 'YXZ');
      if (this.weaponObj) this.rig.position.y = lerp(this.rig.position.y, -0.5, Math.min(1, dt * 5));
      this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
      this._updateRockets(dt, enemies);
      return;
    }

    // regeneração lenta de vida após 7s sem dano
    if (this.lastDamageT > 7 && this.health < this.maxHealth) this.health = Math.min(this.maxHealth, this.health + dt * 4.5);

    // ───── movimento ─────
    const fwdIn = (input.fwd ? 1 : 0) - (input.back ? 1 : 0) + (input.touchY || 0);
    const strIn = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.touchX || 0);
    let il = Math.hypot(fwdIn, strIn); if (il > 1) { }
    const fi = il > 1 ? fwdIn / il : fwdIn, si = il > 1 ? strIn / il : strIn;
    const moving = Math.abs(fi) + Math.abs(si) > 0.12;
    const wantCrouch = !!input.crouch;
    this.crouching = wantCrouch;
    this.crouchT = damp(this.crouchT, this.crouching ? 1 : 0, 12, dt);

    this.adsHeld = !!input.ads && !this.reloading && this.switching <= 0 && this.alive;
    const adsActive = this.adsHeld && this.state && !this.reloading;
    this.adsT = damp(this.adsT, adsActive ? 1 : 0, 13, dt);

    this.sprinting = !!input.sprint && fi > 0.25 && !this.crouching && !adsActive && this.grounded && !input.fire;
    let maxSpeed = this.crouching ? 2.45 : this.sprinting ? 7.1 : 4.45;
    if (adsActive) maxSpeed *= 0.62;
    if (this.state && this.state.spec.mode === 'spin' && this.spinUp > 0.3) maxSpeed *= 0.6;

    const _sy = Math.sin(this.yaw), _cy = Math.cos(this.yaw);
    // frente (yaw=0 -> -Z), direita = (cos yaw, -sin yaw)
    const wx = -_sy * fi + _cy * si;
    const wz = -_cy * fi - _sy * si;
    const accel = this.grounded ? 11 : 3.2;
    this.vx = damp(this.vx, wx * maxSpeed, accel, dt);
    this.vz = damp(this.vz, wz * maxSpeed, accel, dt);

    const [nx, nz] = this.nav.collide(this.x + this.vx * dt, this.z + this.vz * dt, 0.34);
    const realSpd = dt > 0 ? Math.hypot(nx - this.x, nz - this.z) / dt : 0;
    this.x = nx; this.z = nz;
    const moveFrac = clamp(realSpd / Math.max(1, maxSpeed), 0, 1.2);
    this.moveAmt = damp(this.moveAmt, moving ? Math.min(1, 0.35 + moveFrac) : 0, 9, dt);

    // pulo / gravidade
    if (input.jump && this.grounded && !this.crouching) {
      this.vy = 6.7; this.grounded = false; this.audio.playJump();
    }
    if (!this.grounded) {
      this.vy -= 22 * dt; this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0; this.grounded = true;
        const impact = Math.min(1, -this.vy / 9);
        this.audio.playLand(); this.landVel = -impact * 3.2;
        if (impact > 0.25) enemies?.alertNoise(this.x, this.z, 7 * impact, 'step');
        this.vy = 0;
      }
    }

    // passos
    if (this.grounded && realSpd > 0.8) {
      this.bobPhase += realSpd * dt * 1.65;
      this.stepDist += realSpd * dt;
      const stride = this.sprinting ? 2.35 : this.crouching ? 1.9 : 1.95;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        const surface = this.z < 16.4 ? 'tile' : 'asphalt';
        const vol = this.crouching ? 0.28 : this.sprinting ? 1.15 : 0.78;
        this.audio.playStep(surface, vol);
        enemies?.alertNoise(this.x, this.z, this.crouching ? 1.6 : this.sprinting ? 8.5 : 4.2, 'step');
      }
    } else this.stepDist = Math.min(this.stepDist, 1.0);

    // ───── armas / recarga / troca ─────
    this._updateWeapon(dt, input, enemies);
    this._updateRockets(dt, enemies);

    // ───── recuo / câmera ─────
    // molas do recuo (pitch sobe e recupera)
    this.recoilPitch += this.recoilVelP * dt; this.recoilVelP = damp(this.recoilVelP, 0, 9, dt);
    this.recoilPitch = damp(this.recoilPitch, 0, 7, dt);
    this.recoilYaw = damp(this.recoilYaw, 0, 8, dt);

    const eyeTarget = lerp(1.68, 1.02, this.crouchT);
    this.eyeH = damp(this.eyeH, eyeTarget, 13, dt);
    const bobAmp = this.moveAmt * (this.grounded ? 1 : 0.2) * (1 - this.adsT * 0.72);
    const bobY = Math.sin(this.bobPhase * 2) * 0.028 * bobAmp;
    const bobX = Math.cos(this.bobPhase) * 0.022 * bobAmp;
    let shakeX = 0, shakeY = 0, shakeR = 0;
    if (this.shake > 0.001) {
      shakeX = (Math.random() - 0.5) * this.shake * 0.06;
      shakeY = (Math.random() - 0.5) * this.shake * 0.06;
      shakeR = (Math.random() - 0.5) * this.shake * 0.06;
    }
    const rightX = _cy, rightZ = -_sy;
    const camX = this.x + rightX * (bobX + shakeX);
    const camZ = this.z + rightZ * (bobX + shakeX);
    const camY = this.y + this.eyeH + bobY + this.landDip + shakeY;
    this.camera.position.set(camX, camY, camZ);
    const finalPitch = clamp(this.pitch + this.recoilPitch, -1.5, 1.5);
    this.camera.rotation.set(finalPitch, this.yaw + this.recoilYaw, Math.sin(this.bobPhase) * 0.006 * bobAmp + shakeR, 'YXZ');
    this.camera.updateMatrixWorld(true);

    // FOV (ADS / luneta)
    const spec = this.state?.spec;
    const targetFov = spec ? lerp(this.baseFov, spec.zoom, smoothstep(this.adsT)) : this.baseFov;
    this.scoped = !!(spec && spec.scope && this.adsT > 0.72 && !this.reloading && this.switching <= 0);
    this.camera.fov = targetFov;
    this.camera.updateProjectionMatrix();

    // posição do viewmodel
    this._applyView(dt, bobAmp);
  }

  _applyView(dt, bobAmp) {
    if (!this.weaponObj || !this._hip) return;
    const ads = smoothstep(this.adsT);
    const hip = this._hip, adsPos = this._ads;
    let px = lerp(hip[0], adsPos[0], ads) + Math.sin(this.bobPhase) * 0.012 * bobAmp;
    let py = lerp(hip[1], adsPos[1], ads) - Math.abs(Math.cos(this.bobPhase)) * 0.011 * bobAmp + Math.sin(this.time * 1.5) * 0.0025;
    let pz = lerp(hip[2], adsPos[2], ads) + this.viewKick * 0.085;

    // balanço da câmera
    const swayScale = 1 - ads * 0.75;
    px += this.swayX * swayScale; py += this.swayY * swayScale;
    this.swayX = damp(this.swayX, 0, 9, dt || 0.016); this.swayY = damp(this.swayY, 0, 9, dt || 0.016);
    this.viewKick = damp(this.viewKick, 0, 13, dt || 0.016);
    this.viewKickRot = damp(this.viewKickRot, 0, 11, dt || 0.016);

    let rx = this.viewKickRot, ry = lerp(this._baseYaw, 0, ads), rz = -this.swayX * 1.5 - Math.sin(this.bobPhase) * 0.012 * bobAmp;
    px += Math.sin(this.time * 1.05 + 1) * 0.002 * swayScale;

    // recarga
    if (this.reloading) {
      const k = clamp(this.reloadT / this.reloadDur, 0, 1);
      const s = Math.sin(Math.PI * k);
      py -= s * 0.16; px += s * 0.035; rz += s * 0.42; rx -= s * 0.35;
    }
    // troca de arma (abaixa e sobe)
    if (this.switching > 0) {
      const k = 1 - this.switching / 0.34;
      const s = Math.sin(Math.PI * clamp(k, 0, 1));
      py -= s * 0.3; rx -= s * 0.35;
    }
    // ciclo de bomba / ferrolho
    if (this.cycleT > 0) {
      const k = 1 - this.cycleT / this.cycleDur;
      const s = Math.sin(Math.PI * clamp(k, 0, 1));
      pz += s * 0.04; rx -= s * 0.12; rz += s * 0.08;
    }
    // vibração do cano girando (minigun)
    if (this.state && this.state.spec.mode === 'spin' && this.spinUp > 0.2) {
      rx += Math.sin(this.time * 85) * 0.0018 * this.spinUp;
      rz += Math.cos(this.time * 70) * 0.0022 * this.spinUp;
    }
    this.rig.position.set(px, py, pz);
    this.rig.rotation.set(rx, ry, rz);
    this.rig.visible = !this.scoped;
  }

  _updateWeapon(dt, input, enemies) {
    const st = this.state; if (!st) return;
    const spec = st.spec;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.cycleT > 0) {
      this.cycleT -= dt;
      if (this.cycleSound && this.cycleT < this.cycleDur * 0.55) { this.cycleSound = false; this.audio.playBolt(); }
    }
    // troca
    if (this.switching > 0) {
      this.switching -= dt;
      if (!this.swapped && this.switching <= 0.17) {
        this.swapped = true;
        const target = this.pendingSlot;
        if (target >= 0) { this.pendingSlot = -1; this.equipSlot(target, true); }
      }
      if (this.switching <= 0) { this.switching = 0; if (this.adsHeld) this.adsHeld = false; }
      this.firePressed = false;
      return;
    }
    // recarga
    if (this.reloading) {
      this.reloadT += dt;
      if (Math.random() < dt * 9 && this.weaponObj) {
        // pequenas sacudidas durante a recarga
        this.viewKickRot = Math.max(this.viewKickRot, 0.012);
      }
      if (this.reloadT >= this.reloadDur) {
        const need = spec.mag - Math.ceil(st.ammo);
        const take = Math.min(need, st.reserve);
        st.ammo = spec.flame ? Math.min(spec.mag, Math.ceil(st.ammo) + take) : st.ammo + take;
        st.reserve -= take;
        this.reloading = false; this.reloadT = 0;
        this.onEvent({ type: 'reloaded' });
      }
      this.firePressed = false;
      return;
    }

    // disparo
    const held = !!input.fire;
    if (spec.mode === 'flame') {
      this._updateFlame(dt, held, enemies);
      this.firePressed = false;
      return;
    }
    if (spec.mode === 'spin') {
      if (held && st.ammo > 0) {
        this.spinUp = Math.min(1, this.spinUp + dt / 0.8);
        this.flameSoundT -= dt;
        if (this.flameSoundT <= 0 && this.spinUp < 0.7) { this.flameSoundT = 0.11; this.audio.playSpin(this.spinUp); }
      } else {
        this.spinUp = Math.max(0, this.spinUp - dt * 1.8);
      }
      if (st.ammo <= 0 && this.firePressed && st.reserve > 0) this.startReload();
      if (held && this.spinUp >= 0.6 && this.cooldown <= 0) {
        if (st.ammo > 0) { this._fireShot(enemies); }
        else if (st.reserve <= 0) { if (this.firePressed) { this.audio.playDryFire(); this.cooldown = 0.3; } }
      }
    } else if (spec.mode === 'burst') {
      if (this.firePressed && this.burstLeft <= 0 && this.cooldown <= 0) {
        if (st.ammo > 0) this.burstLeft = 3;
        else if (st.reserve > 0) this.startReload();
        else { this.audio.playDryFire(); this.cooldown = 0.25; }
      }
      if (this.burstLeft > 0 && this.cooldown <= 0) {
        if (st.ammo > 0) { this._fireShot(enemies); this.burstLeft--; }
        else this.burstLeft = 0;
      }
    } else if (spec.mode === 'auto') {
      if (held && this.cooldown <= 0) {
        if (st.ammo > 0) this._fireShot(enemies);
        else if (st.reserve > 0) this.startReload();
        else if (this.firePressed) { this.audio.playDryFire(); this.cooldown = 0.3; }
      }
    } else { // semi / pump / bolt / rocket / rail
      if (this.firePressed && this.cooldown <= 0) {
        if (st.ammo > 0) this._fireShot(enemies);
        else if (st.reserve > 0) this.startReload();
        else { this.audio.playDryFire(); this.cooldown = 0.3; }
      }
    }
    this.firePressed = false;
  }

  // ───────────── disparos ─────────────
  _spreadDir(spreadDeg, out) {
    const camera = this.camera;
    _fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.tan(spreadDeg * Math.PI / 180);
    out.copy(_fwd).addScaledVector(_right, Math.cos(a) * r).addScaledVector(_up, Math.sin(a) * r).normalize();
    return out;
  }

  _getMuzzleWorld(out) {
    this.camera.updateMatrixWorld(true);
    if (this.muzzleMarker) {
      this.muzzleMarker.getWorldPosition(out);
      return out;
    }
    _fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    return out.copy(this.camera.position).addScaledVector(_fwd, 0.8);
  }

  _fireShot(enemies) {
    const st = this.state, spec = st.spec, m = spec.model;
    if (st.ammo <= 0 || !this.alive) return;
    if (spec.rocket) { this._fireRocket(enemies); return; }
    st.ammo--; this.cooldown = 60 / spec.rpm;
    this.stats.shots++;
    const moving = this.moveAmt > 0.25;
    let spread = spec.spread * (this.adsT > 0.5 ? 0.32 : 1) * (this.crouching ? 0.72 : 1) * (moving ? (this.sprinting ? 2.3 : 1.45) : 1) * (!this.grounded ? 1.8 : 1);
    if (spec.pellets) spread *= (this.adsT > 0.5 ? 0.85 : 1);
    const muzzle = this._getMuzzleWorld(_muzzle).clone();
    this._spreadDir(spread, _dir);
    const eye = this.camera.position;
    const isRail = !!spec.rail;

    // flash / som / fumaça
    const flashColor = isRail ? 0x7fe8ff : 0xffd493;
    const flashSize = (m.pistol ? 0.26 : /sniper|rpg|minigun|flame/.test(spec.sfx) ? 0.72 : 0.44) * (this.adsT > 0.5 ? 0.75 : 1);
    this.effects.flash(muzzle, flashSize, flashColor, 0.055);
    this.effects.pulse(muzzle, flashColor, isRail ? 70 : 26, isRail ? 14 : 8, 0.075);
    if (!spec.suppress) {
      this.effects.spawnSmoke(muzzle, spec.sfx === 'shotgun' ? 3 : 1, [0.55, 0.55, 0.55], 0.45, 0.1);
    }
    this.audio.playShot(spec);
    // cápsula
    _right.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    _fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    _v1.copy(this.camera.position).addScaledVector(_right, 0.16).addScaledVector(_fwd, 0.3);
    _v1.y -= 0.12;
    this.effects.spawnShell(_v1, _right, _fwd);

    // alerta sonoro
    const noise = spec.suppress ? 7 : isRail ? 46 : m.pistol ? 28 : /sniper/.test(spec.sfx) ? 52 : 36;
    if (noise > 0) enemies.alertNoise(this.x, this.z, noise, 'shot');

    // recuo
    const rec = spec.recoil * (this.adsT > 0.5 ? 0.72 : 1) * (this.crouching ? 0.8 : 1);
    this.recoilVelP += rec * 7.5 * (0.8 + Math.random() * 0.4);
    this.recoilVelY += (Math.random() - 0.5) * rec * 4.5;
    this.viewKick = Math.min(1.4, this.viewKick + 0.45 + rec * 7);
    this.viewKickRot = Math.min(0.35, this.viewKickRot + 0.08 + rec * 2.2);

    if (spec.mode === 'pump' || spec.mode === 'bolt') {
      this.cycleT = this.cycleDur = spec.mode === 'pump' ? 0.46 : 0.62; this.cycleSound = true;
    }

    const pellets = spec.pellets || 1;
    let anyHit = false, anyKill = false, headKill = false;
    let tracerDone = false;
    const pierceLeft = spec.pierce || 0;

    for (let p = 0; p < pellets; p++) {
      if (p > 0) this._spreadDir(spread, _dir);
      else if (pellets === 1 && spec.pellets) this._spreadDir(spread, _dir);
      const ox = eye.x, oy = eye.y, oz = eye.z;
      const wall = this.nav.rayWorld(ox, oy, oz, _dir.x, _dir.y, _dir.z, 165);
      const wallT = wall.hit ? wall.t : 165;
      let hits = enemies.raycast(ox, oy, oz, _dir.x, _dir.y, _dir.z, 165, isRail ? 165 : wallT);
      if (pierceLeft > 0 && !isRail) hits = hits.slice(0, pierceLeft + 1);
      let endT = wallT;
      if (hits.length === 0 || (!isRail && wallT < hits[0].t)) endT = wallT;
      else if (isRail) endT = wall.hit ? wallT : (hits.length ? hits[hits.length - 1].t + 1.2 : 80);
      else endT = hits[hits.length - 1].t;

      // aplica dano nos inimigos atingidos
      for (const h of hits) {
        if (!isRail && h.t > wallT) break;
        _end.set(ox + _dir.x * h.t, oy + _dir.y * h.t, oz + _dir.z * h.t);
        const res = enemies.damage(h.enemy, spec.dmg, { part: h.part, dir: { x: _dir.x, y: _dir.y, z: _dir.z }, weapon: spec.id }, { x: this.x, z: this.z });
        if (res) {
          anyHit = true;
          this.stats.hits++;
          const kind = h.enemy.kind === 'abomination' ? 'flesh' : 'flesh';
          this.effects.spawnBlood(_end, { x: _dir.x, y: Math.max(0.15, _dir.y + 0.2), z: _dir.z }, res.killed ? 16 : 8, h.part === 'head' ? 1.25 : 1);
          if (h.enemy.kind === 'abomination') this.effects.spawnSlime(_end, { x: _dir.x, y: 0.3, z: _dir.z }, res.killed ? 8 : 3, 0.9);
          if (Math.random() < 0.35 && wall.hit && !res.killed) {
            // respingo na parede atrás
            this.effects.wallBlood({ x: wall.x, y: wall.y, z: wall.z }, { x: wall.nx, y: wall.ny, z: wall.nz }, 0.5 + Math.random() * 0.5);
          }
          this.audio.playImpact('flesh', 0.65);
          if (res.killed) {
            anyKill = true;
            if (h.part === 'head') headKill = true;
          }
          this.onEvent({ type: 'hit', head: h.part === 'head' || h.part === 'chest', kill: res.killed, enemy: h.enemy, dealt: res.dealt, weapon: spec.id });
        }
      }
      // impacto no cenário
      if (wall.hit && (!isRail || hits.length === 0 || wallT < hits[hits.length - 1].t)) {
        const pos = { x: wall.x, y: wall.y, z: wall.z };
        const n = { x: wall.nx, y: wall.ny, z: wall.nz };
        this.effects.bulletHole(pos, n);
        this.effects.spawnSparks(pos, n, 3 + (spec.pellets ? 2 : 0));
        this.effects.spawnDust(pos, 1);
        this.audio.playImpact(wall.kind === 'floor' ? 'concrete' : 'concrete', 0.45);
        if (isRail) {
          this.effects.spawnSparks(pos, n, 18, 0x7fe8ff, 1.6);
          this.effects.pulse(pos, 0x62dcff, 65, 12, 0.3);
          this.effects.shockwave(pos, 0.2, 1.5, 0x7fe8ff, 0.28);
          this.effects.spawnSmoke(pos, 4, [0.4, 0.6, 0.7], 0.8, 0.2);
        }
      }
      // rastro
      if (!tracerDone || pellets > 1 || isRail) {
        const dist = Math.min(endT, 160);
        _end.set(ox + _dir.x * dist, oy + _dir.y * dist, oz + _dir.z * dist);
        if (!spec.suppress || isRail) {
          this.effects.tracer(muzzle, _end, isRail ? 0x7fe8ff : 0xffd890, isRail ? 0.055 : spec.sfx === 'sniper' || spec.sfx === 'sniper_heavy' ? 0.028 : 0.014, isRail ? 0.24 : 0.055);
        }
        if (pellets === 1) tracerDone = true;
      }
    }
    if (isRail) {
      // clarão e tremor do railgun
      this.addShake(0.28);
    }
    if (anyHit) this.onEvent({ type: 'hitconfirm', head: headKill, kill: anyKill });
  }

  _fireRocket(enemies) {
    const st = this.state, spec = st.spec;
    st.ammo--; this.cooldown = 60 / spec.rpm;
    this.stats.shots++;
    this.audio.playShot(spec);
    this.recoilVelP += spec.recoil * 8.5;
    this.viewKick = 1.4; this.viewKickRot = 0.32;
    this.addShake(0.3);
    const muzzle = this._getMuzzleWorld(_muzzle).clone();
    _fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.effects.flash(muzzle, 1.0, 0xffc278, 0.08);
    this.effects.spawnSmoke(muzzle, 10, [0.55, 0.55, 0.52], 1.6, 0.35);
    this.effects.pulse(muzzle, 0xff9a4a, 80, 14, 0.16);
    enemies.alertNoise(this.x, this.z, 52, 'shot');

    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.58, 8), this.M.oliveMat);
    body.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 8), this.M.gunmetal);
    tip.rotation.x = Math.PI / 2; tip.position.z = -0.4;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb060 }));
    glow.position.z = 0.34;
    group.add(body, tip, glow);
    group.position.copy(muzzle);
    group.quaternion.copy(this.camera.quaternion);
    this.scene.add(group);
    this.rockets.push({ mesh: group, x: muzzle.x, y: muzzle.y, z: muzzle.z, dx: _fwd.x, dy: _fwd.y, dz: _fwd.z, speed: 44, life: 4.5, radius: spec.explosive || 8, dmg: spec.dmg, smokeT: 0 });
    this.cycleT = this.cycleDur = 0.5; this.cycleSound = true;
  }

  _updateRockets(dt, enemies) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      const px = r.x, py = r.y, pz = r.z;
      const step = r.speed * dt;
      r.x += r.dx * step; r.y += r.dy * step; r.z += r.dz * step;
      r.mesh.position.set(r.x, r.y, r.z);
      r.smokeT -= dt;
      if (r.smokeT <= 0) {
        r.smokeT = 0.025;
        this.effects.spawnFire({ x: r.x - r.dx * 0.3, y: r.y - r.dy * 0.3, z: r.z - r.dz * 0.3 }, { x: (Math.random() - .5) * 0.8, y: (Math.random() - .5) * 0.8, z: (Math.random() - .5) * 0.8 }, 0.16, 0.28, true);
        this.effects.spawnSmoke({ x: r.x - r.dx * 0.4, y: r.y - r.dy * 0.4, z: r.z - r.dz * 0.4 }, 1, [0.5, 0.5, 0.5], 0.5, 0.16);
      }
      let boom = null;
      // colisão com inimigos
      if (enemies) {
        for (const e of enemies.list) {
          if (!e.alive) continue;
          const ex = e.x - r.x, ey = (e.height * 0.55) - r.y, ez = e.z - r.z;
          if (ex * ex + ey * ey + ez * ez < (e.radius + 0.55) * (e.radius + 0.55)) { boom = { x: r.x, y: Math.max(0.2, r.y), z: r.z }; break; }
        }
      }
      if (!boom) {
        const segLen = Math.hypot(r.x - px, r.y - py, r.z - pz);
        if (segLen > 0.001) {
          const w = this.nav.rayWorld(px, py, pz, (r.x - px) / segLen, (r.y - py) / segLen, (r.z - pz) / segLen, segLen);
          if (w.hit) boom = { x: w.x + w.nx * 0.12, y: w.y + w.ny * 0.12, z: w.z + w.nz * 0.12 };
        }
      }
      if (!boom && r.life <= 0) boom = { x: r.x, y: Math.max(0.25, r.y), z: r.z };
      if (boom) {
        this._explodeRocket(boom, r, enemies);
        this.scene.remove(r.mesh);
        this.rockets.splice(i, 1);
      }
    }
  }

  _explodeRocket(pos, r, enemies) {
    const radius = r.radius;
    this.effects.explosion(pos, radius);
    const dSelf = Math.hypot(pos.x - this.x, pos.z - this.z);
    this.audio.playExplosion(dSelf);
    this.addShake(clamp(1.0 - dSelf / (radius * 3.2), 0, 0.85));
    if (enemies) {
      const res = enemies.explode(pos, radius, r.dmg, 'rpg');
      this.onEvent({ type: 'explosion', hits: res.hits, kills: res.kills, pos });
    }
    if (dSelf < radius * 0.85 && this.alive) {
      const f = 1 - dSelf / (radius * 0.85);
      this.damage(46 * f, pos.x, pos.z, 'explosion');
    }
    enemies?.alertNoise(this.x, this.z, 55, 'shot');
  }

  _updateFlame(dt, held, enemies) {
    const st = this.state, spec = st.spec;
    if (!held || st.ammo <= 0) {
      if (this.firePressed && st.ammo <= 0) {
        if (st.reserve > 0) this.startReload(); else { this.audio.playDryFire(); this.cooldown = 0.35; }
      }
      this.firePressed = false;
      return;
    }
    st.ammo = Math.max(0, st.ammo - dt * 14.5);
    this.flameTick -= dt; this.flameSoundT -= dt;
    if (this.flameSoundT <= 0) { this.flameSoundT = 0.11; this.audio.playShot(spec); }
    this.viewKick = Math.max(this.viewKick, 0.18);
    if (this.flameTick > 0) { this.firePressed = false; return; }
    this.flameTick = 0.05;
    this.stats.shots++;
    const muzzle = this._getMuzzleWorld(_muzzle).clone();
    _fwd.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const range = 9.2;
    const wall = this.nav.rayWorld(this.camera.position.x, this.camera.position.y, this.camera.position.z, _fwd.x, _fwd.y, _fwd.z, range);
    const reach = wall.hit ? wall.t : range;
    // partículas de fogo em leque
    for (let i = 0; i < 3; i++) {
      this._spreadDir(4 + Math.random() * 6, _dir);
      const sp = 13 + Math.random() * 7;
      this.effects.spawnFire(
        { x: muzzle.x + _fwd.x * 0.15, y: muzzle.y, z: muzzle.z + _fwd.z * 0.15 },
        { x: _dir.x * sp + this.vx * 0.5, y: _dir.y * sp + 1.0, z: _dir.z * sp + this.vz * 0.5 },
        0.22 + Math.random() * 0.16, 0.34 + Math.random() * 0.22, i === 0);
    }
    if (Math.random() < 0.35) this.effects.spawnSmoke({ x: muzzle.x + _fwd.x * 1.5, y: muzzle.y + 0.2, z: muzzle.z + _fwd.z * 1.5 }, 1, [0.18, 0.17, 0.16], 1.2, 0.3);
    this.effects.pulse(muzzle, 0xff7a2a, 32, 9, 0.1);
    this.burnAcc += 0.05;
    // dano em cone
    if (enemies) {
      for (const e of enemies.list) {
        if (!e.alive) continue;
        const ex = e.x - this.x, ez = e.z - this.z, dist = Math.hypot(ex, ez);
        if (dist > reach + e.radius + 0.4) continue;
        const dot = (ex * _fwd.x + ez * _fwd.z) / (dist || 1);
        if (dot < 0.82 && dist > 1.2) continue;
        if (!this.nav.hasLOS(this.camera.position.x, this.camera.position.y, this.camera.position.z, e.x, 1.1 * e.height * 0.6, e.z)) continue;
        const res = enemies.damage(e, 7.5, { part: 'body', dir: { x: _fwd.x, y: 0, z: _fwd.z }, weapon: 'flamethrower' }, { x: this.x, z: this.z });
        enemies.applyBurn(e, 14, 3.2, { x: this.x, z: this.z });
        if (res) {
          this.stats.hits++;
          this.effects.spawnFire({ x: e.x, y: e.height * 0.55, z: e.z }, { x: 0, y: 1.2, z: 0 }, 0.3, 0.4);
          if (res.killed) this.onEvent({ type: 'hit', head: false, kill: true, enemy: e, dealt: res.dealt, weapon: 'flamethrower' });
        }
      }
    }
    enemies?.alertNoise(this.x, this.z, 16, 'shot');
    this.firePressed = false;
  }
}

