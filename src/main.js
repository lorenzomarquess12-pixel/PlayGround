import * as THREE from 'three';
import './style.css';
import { APP_HTML } from './template.js';
import { buildWorld } from './world.js';
import { WEAPONS, buildWeaponGroup } from './weapons.js';
import { createEnemyAssets, createInfected, ENEMY_TYPES } from './enemies.js';
import { Effects } from './effects.js';
import * as Audio from './audio.js';

const app = document.querySelector('#app');
app.innerHTML = APP_HTML;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const ui = {
  hud: $('#hud'),
  start: $('#startScreen'),
  pause: $('#pauseScreen'),
  gameover: $('#gameOverScreen'),
  bodycam: $('#bodycam'),
  crosshair: $('#crosshair'),
  adsOverlay: $('#adsOverlay'),
  hitmarker: $('#hitmarker'),
  centerMsg: $('#centerMsg'),
  subMsg: $('#subMsg'),
  killfeed: $('#killfeed'),
  healthNum: $('#healthNum'),
  healthFill: $('#healthFill'),
  staminaFill: $('#staminaFill'),
  vitals: $('#vitals'),
  ammoMag: $('#ammoMag'),
  ammoReserve: $('#ammoReserve'),
  weaponName: $('#weaponName'),
  weaponCaliber: $('#weaponCaliber'),
  weaponMode: $('#weaponMode'),
  weaponSlots: $$('.wslot'),
  touchWeapons: $$('#touchWeapons .tbtn'),
  reloadTrack: $('#reloadTrack'),
  reloadFill: $('#reloadFill'),
  waveNum: $('#waveNum'),
  waveHostiles: $('#waveHostiles'),
  waveBarFill: $('#waveBarFill'),
  recTimer: $('#recTimer'),
  bcClock: $('#bcClock'),
  bcDate: $('#bcDate'),
  bcRec: $('#bcRec'),
  damage: $('#damage'),
  touch: $('#touch'),
};

// ---------- Renderer / scene ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.36;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.045, 190);
camera.rotation.order = 'YXZ';
scene.add(camera);

// Viewmodel-only fill lights. The weapon lives on render layer 1 so the world
// flashlight (which washes out close metal) does not hit it; see renderFrame().
const viewLight = new THREE.PointLight(0xffe4cc, 4.2, 4.8, 2);
viewLight.position.set(0.38, 0.26, 0.44);
viewLight.layers.set(1);
camera.add(viewLight);
const rimLight = new THREE.PointLight(0x8fb4d9, 2.6, 4.2, 2);
rimLight.position.set(-0.52, 0.34, -0.5);
rimLight.layers.set(1);
camera.add(rimLight);
const viewAmbient = new THREE.AmbientLight(0xa7b9cc, 0.34);
viewAmbient.layers.set(1);
camera.add(viewAmbient);
// Bodycam / weapon-mounted flashlight that sweeps the street ahead
const flashlight = new THREE.SpotLight(0xfff0dc, 36, 36, 0.5, 0.66, 1.5);
flashlight.position.set(0.12, -0.08, 0.02);
camera.add(flashlight);
flashlight.target.position.set(0.04, -0.28, -6);
camera.add(flashlight.target);
// Soft spill at the muzzle so close targets and gore stay readable
const nearBeam = new THREE.PointLight(0xffe8d0, 0.34, 6.5, 2);
nearBeam.position.set(0.05, -0.1, -0.6);
camera.add(nearBeam);
const muzzleLight = new THREE.PointLight(0xffb468, 0, 16, 2);
muzzleLight.position.set(0.2, -0.1, -1.0);
muzzleLight.layers.enable(1);
camera.add(muzzleLight);

const world = buildWorld(scene);
const obstacles = world.obstacles;
const effects = new Effects(scene);
for (const [x, z, r] of world.bloodSpots) effects.spawnPool(new THREE.Vector3(x, 0, z), r, true);

const weaponRig = new THREE.Group();
camera.add(weaponRig);
const weaponModels = WEAPONS.map((def) => {
  const g = buildWeaponGroup(def);
  g.visible = false;
  weaponRig.add(g);
  return g;
});
weaponRig.traverse((o) => o.layers.set(1));
const adsHideParts = [];
weaponModels.forEach((g) => g.traverse((o) => { if (o.userData.adsHide) adsHideParts.push(o); }));
weaponRig.visible = false;

const enemyAssets = createEnemyAssets();

// ---------- Game state ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  mode: 'menu',
  time: 0,
  health: 100,
  stamina: 100,
  wave: 1,
  waveTotal: 7,
  waveKilled: 0,
  toSpawn: 0,
  spawnTimer: 0,
  intermission: 0,
  waveActive: false,
  maxOnField: 11,
  currentWeapon: 0,
  switchTo: -1,
  switching: 0,
  switchSwapped: true,
  ammo: WEAPONS.map((d) => d.magSize),
  reserve: WEAPONS.map((d) => d.reserveStart),
  reloading: false,
  reloadTimer: 0,
  reloadDuration: 0,
  fireCooldown: 0,
  triggerHeld: false,
  aiming: false,
  touchAim: false,
  ads: 0,
  kills: 0,
  shotsFired: 0,
  shotsHit: 0,
  recoilKick: 0,
  recoilPitch: 0,
  recoilYaw: 0,
  flashTimer: 0,
  shake: 0,
  hurtFlash: 0,
  deathTime: 0,
  gameOverShown: false,
  lastStepIdx: 0,
  swayX: 0,
  swayY: 0,
  msgTimer: 0,
  hitTimer: 0,
  groanTimer: 2.5,
  lastDamageSource: null,
};

const player = {
  pos: new THREE.Vector3(0, 0, 11),
  yaw: 0,
  pitch: 0,
  bobPhase: 0,
  bobAmt: 0,
  radius: 0.34,
  moving: false,
  sprinting: false,
};

const enemies = [];
const hitMeshes = [];
const pickups = [];
let pickupsGroup = new THREE.Group();
scene.add(pickupsGroup);

const keys = {};
const stick = { x: 0, y: 0, active: false, id: null };
const pageStart = performance.now();
const feedBase = new Date(2026, 11, 30, 23, 47, 12).getTime();
let touchMode = false;
function markTouch() {
  touchMode = true;
  document.body.classList.add('touch-mode');
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _ray = new THREE.Raycaster();
const _muzzle = new THREE.Vector3();

function activeDef() {
  return WEAPONS[state.currentWeapon];
}

// ---------- UI helpers ----------
function pad(n, len = 2) {
  return String(Math.max(0, Math.floor(n))).padStart(len, '0');
}

function formatMMSS(sec) {
  return `${pad(sec / 60)}:${pad(sec % 60)}`;
}

function updateBodycam() {
  const elapsed = (performance.now() - pageStart) / 1000;
  ui.recTimer.textContent = `${pad(elapsed / 3600)}:${pad((elapsed / 60) % 60)}:${pad(elapsed % 60)}`;
  const d = new Date(feedBase + elapsed * 1000);
  ui.bcDate.textContent = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  ui.bcClock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function updateVitalsUI() {
  const hp = clamp(state.health, 0, 100);
  ui.healthNum.textContent = Math.ceil(hp);
  ui.healthFill.style.width = `${hp}%`;
  ui.vitals.classList.toggle('low', hp <= 35);
}

function updateStaminaUI() {
  ui.staminaFill.style.width = `${clamp(state.stamina, 0, 100)}%`;
}

function updateWeaponHUD() {
  const def = activeDef();
  const idx = state.currentWeapon;
  ui.ammoMag.textContent = pad(state.ammo[idx]);
  ui.ammoReserve.textContent = pad(state.reserve[idx], 3);
  ui.weaponName.textContent = def.name;
  ui.weaponCaliber.textContent = def.caliber;
  $('#adsLabel').textContent = `OPTIC // ${def.adsLabel}`;
  ui.weaponMode.textContent = def.auto ? 'AUTO' : 'SEMI';
  ui.ammoMag.classList.toggle('low', state.ammo[idx] <= Math.ceil(def.magSize * 0.25));
  ui.ammoMag.classList.toggle('empty', state.ammo[idx] === 0);
  ui.weaponSlots.forEach((el, i) => el.classList.toggle('active', i === idx));
  ui.touchWeapons.forEach((el, i) => el.classList.toggle('active', i === idx));
}

function updateReloadUI() {
  if (state.reloading && state.reloadDuration > 0) {
    const p = 1 - state.reloadTimer / state.reloadDuration;
    ui.reloadFill.style.width = `${clamp(p, 0, 1) * 100}%`;
    ui.reloadTrack.classList.add('show');
  } else {
    ui.reloadTrack.classList.remove('show');
    ui.reloadFill.style.width = '0%';
  }
}

function updateWaveUI() {
  const alive = enemies.reduce((n, e) => n + (e.userData.dead ? 0 : 1), 0);
  ui.waveNum.textContent = pad(state.wave);
  ui.waveHostiles.textContent = state.intermission > 0 ? 'SECTOR CLEAR' : `HOSTILES ${pad(alive + state.toSpawn)}`;
  const pct = clamp(state.waveKilled / Math.max(1, state.waveTotal), 0, 1) * 100;
  ui.waveBarFill.style.width = `${pct}%`;
}

function showMessage(text, duration = 1.6, sub = '') {
  ui.centerMsg.textContent = text;
  ui.subMsg.textContent = sub;
  ui.centerMsg.classList.add('show');
  ui.subMsg.classList.add('show');
  state.msgTimer = duration;
}

function showKillFeed(name, headshot, points) {
  const div = document.createElement('div');
  div.className = 'feedItem';
  div.innerHTML = `<span>${headshot ? 'HEADSHOT' : 'NEUTRALIZED'}</span> ${name} <b>+${points}</b>`;
  ui.killfeed.prepend(div);
  while (ui.killfeed.children.length > 4) ui.killfeed.lastElementChild.remove();
  setTimeout(() => {
    div.classList.add('out');
    setTimeout(() => div.remove(), 450);
  }, 1900);
}

function showHitmarker(headshot, kill) {
  ui.hitmarker.className = '';
  // Force reflow so the pop animation restarts on every hit
  void ui.hitmarker.offsetWidth;
  ui.hitmarker.classList.add('show');
  if (headshot) ui.hitmarker.classList.add('head');
  if (kill) ui.hitmarker.classList.add('kill');
  clearTimeout(state.hitTimer);
  state.hitTimer = setTimeout(() => {
    ui.hitmarker.className = '';
  }, 170);
}

function updateCrosshair() {
  const def = activeDef();
  const move = clamp(Math.hypot(player.moveDirX || 0, player.moveDirZ || 0), 0, 1);
  let px = 7 + def.spread * 330 + move * (player.sprinting ? 12 : 5);
  if (state.ads > 0.5) px *= 0.35;
  if (state.reloading) px = 18;
  ui.crosshair.style.setProperty('--gap', `${px.toFixed(1)}px`);
  ui.crosshair.classList.toggle('ads', state.ads > 0.55);
  ui.crosshair.classList.toggle('reloading', state.reloading);
  ui.adsOverlay.style.opacity = state.mode === 'playing'
    ? String(clamp((state.ads - 0.5) / 0.42, 0, 1).toFixed(3))
    : '0';
}

function updateDamageOverlay(dt) {
  state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.4);
  const low = state.health > 0 && state.health < 35 ? (1 - state.health / 35) * 0.32 : 0;
  const pulse = low > 0 ? low * (0.7 + 0.3 * Math.sin(performance.now() * 0.006)) : 0;
  const op = clamp(state.hurtFlash * 0.8 + pulse, 0, 0.9);
  ui.damage.style.opacity = `${op}`;
}

function setScreen(mode) {
  state.mode = mode;
  ui.start.classList.toggle('hidden', mode !== 'menu');
  ui.pause.classList.toggle('hidden', mode !== 'paused');
  ui.gameover.classList.toggle('hidden', mode !== 'dead' || !state.gameOverShown);
  ui.hud.classList.toggle('show', mode === 'playing' || mode === 'paused');
  document.body.classList.toggle('in-game', mode === 'playing' || mode === 'paused');
  ui.bodycam.classList.toggle('lost', mode === 'dead');
  ui.touch.classList.toggle('active', mode === 'playing');
  if (mode !== 'playing' && ui.adsOverlay) ui.adsOverlay.style.opacity = '0';
  if (mode === 'dead') ui.bcRec.textContent = 'SIGNAL LOST';
  else ui.bcRec.textContent = mode === 'paused' ? 'PAUSED' : 'REC';
}

function resetHUD() {
  updateVitalsUI();
  updateStaminaUI();
  updateWeaponHUD();
  updateReloadUI();
  updateWaveUI();
}

// ---------- Input: look / pointer lock ----------
function applyLook(dx, dy) {
  if (state.mode !== 'playing') return;
  const zoom = state.ads > 0.5 ? 0.62 : 1;
  const sens = 0.00215 * zoom;
  player.yaw -= dx * sens;
  player.pitch -= dy * sens;
  player.pitch = clamp(player.pitch, -1.15, 1.02);
  state.swayX = clamp(state.swayX + dx * 0.00035, -1, 1);
  state.swayY = clamp(state.swayY + dy * 0.00035, -1, 1);
}

function requestLock() {
  if (touchMode) return;
  try {
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* pointer lock is optional */ }
}

let dragging = false;
let dragMoved = false;
let lastMouseX = 0;
let lastMouseY = 0;

canvas.addEventListener('mousedown', (e) => {
  if (state.mode !== 'playing' || touchMode) return;
  if (e.button === 0) {
    dragging = true;
    dragMoved = false;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (document.pointerLockElement !== canvas && !touchMode) requestLock();
    state.triggerHeld = true;
    tryFire();
  } else if (e.button === 2) {
    state.aiming = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    state.triggerHeld = false;
    dragging = false;
  } else if (e.button === 2) {
    state.aiming = false;
  }
});

window.addEventListener('mousemove', (e) => {
  if (state.mode !== 'playing') return;
  // Browsers can emit one huge movement spike the instant pointer lock engages;
  // clamp per-event motion so the camera never snaps on lock or a flaky mouse.
  const mx = clamp(e.movementX || 0, -160, 160);
  const my = clamp(e.movementY || 0, -160, 160);
  if (document.pointerLockElement === canvas) {
    if (performance.now() - (state.lockTime || 0) > 140) applyLook(mx, my);
  } else if (dragging && !touchMode) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragMoved = true;
    applyLook(dx * 1.4, dy * 1.4);
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    state.hadPointerLock = true;
    state.lockTime = performance.now();
  } else if (state.hadPointerLock && state.mode === 'playing' && !touchMode) {
    // User pressed Escape or focus was lost — pause the feed
    state.hadPointerLock = false;
    pauseGame();
  }
});

window.addEventListener('keydown', (e) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    if (state.mode === 'playing') e.preventDefault();
  }
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state.mode === 'playing') pauseGame();
    // Pointer-lock exit and the Escape key can arrive together; ignore a resume
    // triggered in the same instant the feed was paused.
    else if (state.mode === 'paused' && performance.now() - (state.pauseTime || 0) > 260) resumeGame();
    return;
  }
  if (state.mode !== 'playing') return;
  if (e.code === 'KeyR') startReload();
  if (e.code === 'Digit1') switchWeapon(0);
  if (e.code === 'Digit2') switchWeapon(1);
  if (e.code === 'Digit3') switchWeapon(2);
  if (e.code === 'KeyQ') cycleWeapon(-1);
  if (e.code === 'KeyE') cycleWeapon(1);
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

window.addEventListener('wheel', (e) => {
  if (state.mode !== 'playing') return;
  if (Math.abs(e.deltaY) > 15) cycleWeapon(e.deltaY > 0 ? 1 : -1);
}, { passive: true });

window.addEventListener('blur', () => {
  state.triggerHeld = false;
  state.aiming = false;
  for (const k of Object.keys(keys)) keys[k] = false;
});

// ---------- Collision ----------
function resolveCollisions(pos, radius, clampToStreet) {
  for (const o of obstacles) {
    let dx = pos.x - o.x;
    let dz = pos.z - o.z;
    let d = Math.hypot(dx, dz);
    const min = o.r + radius;
    if (d < min) {
      if (d < 0.0001) { dx = 1; dz = 0; d = 1; }
      const push = min - d;
      pos.x += (dx / d) * push;
      pos.z += (dz / d) * push;
    }
  }
  if (clampToStreet) {
    pos.x = clamp(pos.x, -13.5, 13.5);
    pos.z = clamp(pos.z, -45.5, 45.5);
  } else {
    pos.x = clamp(pos.x, -18.7, 18.7);
    pos.z = clamp(pos.z, -48, 48);
  }
}

// ---------- Weapons ----------
const SWITCH_DUR = 0.44;

function switchWeapon(idx) {
  if (state.mode !== 'playing') return;
  if (idx < 0 || idx >= WEAPONS.length) return;
  if (idx === state.currentWeapon && state.switchTo === -1) return;
  if (state.switching > 0 && state.switchTo === idx) return;
  if (state.reloading) {
    state.reloading = false;
    state.reloadTimer = 0;
    updateReloadUI();
  }
  state.switchTo = idx;
  state.switching = SWITCH_DUR;
  state.switchSwapped = false;
  state.triggerHeld = false;
  Audio.playSwitch();
}

function cycleWeapon(dir) {
  const base = state.switchTo >= 0 ? state.switchTo : state.currentWeapon;
  switchWeapon((base + dir + WEAPONS.length) % WEAPONS.length);
}

function startReload() {
  if (state.mode !== 'playing' || state.reloading || state.switching > 0) return;
  const idx = state.currentWeapon;
  const def = WEAPONS[idx];
  if (state.ammo[idx] >= def.magSize) return;
  if (state.reserve[idx] <= 0) {
    showMessage('NO RESERVE AMMO', 0.85, 'SWITCH WEAPONS [1-3]');
    Audio.playDry();
    return;
  }
  state.reloading = true;
  state.reloadDuration = def.reloadTime;
  state.reloadTimer = def.reloadTime;
  state.triggerHeld = false;
  Audio.playReload(def.id);
  updateReloadUI();
}

function finishReload() {
  const idx = state.currentWeapon;
  const def = WEAPONS[idx];
  const need = def.magSize - state.ammo[idx];
  const take = Math.min(need, state.reserve[idx]);
  state.ammo[idx] += take;
  state.reserve[idx] -= take;
  state.reloading = false;
  state.reloadTimer = 0;
  updateWeaponHUD();
  updateReloadUI();
}

function tryFire() {
  if (state.mode !== 'playing' || state.reloading || state.switching > 0 || state.fireCooldown > 0) return;
  const idx = state.currentWeapon;
  const def = WEAPONS[idx];

  if (state.ammo[idx] <= 0) {
    if (state.reserve[idx] > 0) {
      startReload();
    } else {
      state.triggerHeld = false;
      state.fireCooldown = 0.28;
      Audio.playDry();
      showMessage('OUT OF AMMO', 0.85, 'SWITCH WEAPONS [1-3]');
    }
    return;
  }

  state.ammo[idx]--;
  state.shotsFired++;
  state.fireCooldown = def.fireRate;
  state.recoilKick += def.kick;
  state.recoilPitch += def.kick * 0.62;
  state.recoilYaw += (Math.random() - 0.5) * def.kick * 0.55;
  state.shake = Math.max(state.shake, def.id === 'shotgun' ? 0.6 : def.id === 'carbine' ? 0.24 : 0.3);
  state.flashTimer = 0.055;
  muzzleLight.intensity = def.id === 'shotgun' ? 95 : def.id === 'carbine' ? 48 : 42;
  muzzleLight.position.set(0.2 + (Math.random() - 0.5) * 0.06, -0.12, -0.95);

  const flash = weaponModels[idx].userData.flash;
  flash.visible = true;
  const fs = def.flashScale * (0.85 + Math.random() * 0.35);
  flash.scale.set(fs, fs, 1);
  flash.material.rotation = Math.random() * Math.PI * 2;

  Audio.playShot(def.sound);
  updateWeaponHUD();

  // Make sure the ray matches the current look direction even when firing from an event
  updateCameraTransform(0);
  camera.updateMatrixWorld(true);

  const ads = state.ads;
  const localMuzzle = _muzzle.set(
    def.basePos.x + def.muzzle.x + def.adsOffset.x * ads,
    def.basePos.y + def.muzzle.y + def.adsOffset.y * ads,
    def.basePos.z + def.muzzle.z + def.adsOffset.z * ads
  );
  // Keep tracer origins within a metre of the eye even if the viewmodel sits
  // further forward, so point-blank shots still emit a visible tracer.
  if (localMuzzle.z < -1.05) localMuzzle.z = -1.05;
  camera.localToWorld(localMuzzle);
  const muzzleWorld = localMuzzle.clone();
  const forward = camera.getWorldDirection(new THREE.Vector3());
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  const spread = def.spread * (ads > 0.5 ? 0.52 : 1) * (player.sprinting ? 1.5 : 1) + (player.moving ? 0.006 : 0);

  let anyHit = false;
  let anyHead = false;
  let anyKill = false;
  for (let p = 0; p < def.pellets; p++) {
    const dir = forward.clone()
      .addScaledVector(right, (Math.random() - 0.5) * 2 * spread)
      .addScaledVector(up, (Math.random() - 0.5) * 2 * spread)
      .normalize();
    _ray.set(camera.position, dir);
    _ray.far = def.range;
    const hits = _ray.intersectObjects(hitMeshes, false);
    let endPoint;
    if (hits.length) {
      const hit = hits[0];
      const owner = hit.object.userData.owner;
      const zone = hit.object.userData.hitZone;
      const mult = zone === 'head' ? (def.id === 'shotgun' ? 1.45 : 2.55) : zone === 'limb' ? 0.72 : 1.0;
      const dmg = def.damage * mult;
      endPoint = hit.point;
      const killed = damageEnemy(owner, dmg, hit.point, dir, zone, def.id, hit.object.userData.partName);
      const isHead = zone === 'head';
      anyHit = true;
      anyHead = anyHead || isHead;
      anyKill = anyKill || killed;
      effects.spawnBlood(hit.point, def.pellets > 1 ? 7 : isHead ? 18 : 13, dir, def.pellets > 1 ? 1.05 : isHead ? 1.8 : 1.35);
    } else {
      endPoint = camera.position.clone().addScaledVector(dir, Math.min(def.range, 58));
    }
    if (p < 4) effects.spawnTracer(muzzleWorld, endPoint);
  }

  if (anyHit) {
    state.shotsHit++;
    Audio.playHit(anyHead);
    showHitmarker(anyHead, anyKill);
  }

  // Eject a casing to the right of the weapon
  const rightMuzzle = camera.localToWorld(new THREE.Vector3(
    def.basePos.x + 0.075 + def.adsOffset.x * ads,
    def.basePos.y + 0.045 + def.adsOffset.y * ads,
    def.basePos.z - 0.06 + def.adsOffset.z * ads
  ));
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const camBack = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
  const casVel = camRight.multiplyScalar(1.5 + Math.random() * 1.3)
    .addScaledVector(camUp, 1.0 + Math.random() * 0.7)
    .addScaledVector(camBack, 0.15 + Math.random() * 0.3);
  effects.spawnCasing(rightMuzzle, casVel);

  if (state.ammo[idx] === 0) {
    setTimeout(() => {
      if (state.mode === 'playing' && state.currentWeapon === idx && state.ammo[idx] === 0 && !state.reloading && state.switching <= 0) startReload();
    }, 220);
  }
}

function damageEnemy(enemy, dmg, point, dir, zone, weaponId, partName) {
  const u = enemy.userData;
  if (u.dead) return false;
  u.hp -= dmg;
  u.flinch = Math.max(u.flinch, zone === 'head' ? 0.46 : 0.28);
  u.hitHead = zone === 'head';
  u.flinchDir = u.flinchDir || new THREE.Vector3();
  u.flinchDir.set(dir.x, 0, dir.z);
  if (u.flinchDir.lengthSq() > 0.001) u.flinchDir.normalize();
  enemy.position.addScaledVector(u.flinchDir, zone === 'head' ? 0.035 : 0.055);
  u.phase += 0.7;
  if (u.hp <= 0) {
    killEnemy(enemy, point, dir, zone, weaponId, partName);
    return true;
  }
  return false;
}

function killEnemy(enemy, point, dir, zone, weaponId, partName) {
  const u = enemy.userData;
  if (u.dead) return;
  u.dead = true;
  u.deathTime = 0;
  u.fallDir = Math.random() < 0.62 ? -1 : 1;
  state.kills++;
  state.waveKilled++;

  for (const h of u.hits) {
    const i = hitMeshes.indexOf(h);
    if (i >= 0) hitMeshes.splice(i, 1);
  }

  const isHead = zone === 'head';
  effects.spawnBlood(point, isHead ? 32 : 22, dir, isHead ? 2.0 : 1.6);
  effects.spawnPool(new THREE.Vector3(enemy.position.x, 0, enemy.position.z), 0.55 + Math.random() * 0.3 + (u.type === 'brute' ? 0.25 : 0));
  if (isHead) effects.spawnPool(new THREE.Vector3(point.x, 0, point.z), 0.36 + Math.random() * 0.24);

  const points = (isHead ? 150 : 100) + (u.type === 'brute' ? 150 : u.type === 'officer' ? 75 : u.type === 'sprinter' ? 40 : 0);
  showKillFeed(u.displayName, isHead, points);

  const drop = Math.random();
  if (drop < 0.2 || (state.health < 55 && drop < 0.38)) {
    spawnPickup('med', enemy.position.clone());
  } else if (drop < 0.56) {
    spawnPickup('ammo', enemy.position.clone());
  }
  updateWaveUI();
}

// ---------- Spawning / waves ----------
function chooseType(wave) {
  const r = Math.random();
  const brutes = enemies.reduce((n, e) => n + (!e.userData.dead && e.userData.type === 'brute' ? 1 : 0), 0);
  const bruteCap = 1 + Math.floor(wave / 3);
  if (wave >= 4 && r < 0.14 && brutes < bruteCap) return 'brute';
  if (wave >= 2 && r < 0.36) return 'officer';
  if (wave >= 2 && r < 0.6) return 'sprinter';
  if (wave >= 5 && r < 0.72 && brutes < bruteCap) return 'brute';
  return 'walker';
}

function spawnEnemy(typeKey, angle, radius) {
  const type = typeKey || chooseType(state.wave);
  const enemy = createInfected(enemyAssets, type, Math.random);
  const u = enemy.userData;
  const a = angle === undefined ? Math.random() * Math.PI * 2 : angle;
  const r = radius === undefined ? 12.5 + Math.random() * 9 : radius;
  let x = player.pos.x + Math.sin(a) * r;
  let z = player.pos.z - Math.cos(a) * r;
  const pos = new THREE.Vector3(x, 0, z);
  resolveCollisions(pos, 0.42 * u.scale, false);
  if (radius === undefined) {
    const dx = pos.x - player.pos.x;
    const dz = pos.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 9.5) {
      const nx = d > 0.01 ? dx / d : 1;
      const nz = d > 0.01 ? dz / d : 0;
      pos.x = player.pos.x + nx * 9.5;
      pos.z = player.pos.z + nz * 9.5;
      resolveCollisions(pos, 0.42 * u.scale, false);
    }
  }
  enemy.position.copy(pos);
  enemy.position.y = 0;
  enemy.rotation.y = Math.atan2(player.pos.x - pos.x, player.pos.z - pos.z);

  // Wave scaling
  const hpScale = 1 + (state.wave - 1) * 0.045;
  u.hp = Math.round(u.maxHp * hpScale);
  u.maxHp = u.hp;
  u.speed *= 1 + Math.min(0.22, (state.wave - 1) * 0.03);
  u.damage = Math.round(u.damage * (1 + Math.min(0.35, (state.wave - 1) * 0.04)));
  u.jawBaseY = u.jaw.position.y;
  u.jawBaseRX = u.jaw.rotation.x;

  scene.add(enemy);
  enemies.push(enemy);
  hitMeshes.push(...u.hits);
  return enemy;
}

function startWave() {
  state.waveTotal = 5 + state.wave * 2;
  state.waveKilled = 0;
  state.toSpawn = state.waveTotal;
  state.maxOnField = Math.min(13, 6 + state.wave * 2);
  state.spawnTimer = 1.7;
  state.intermission = 0;
  state.waveActive = true;
  showMessage(`WAVE ${pad(state.wave)}`, 1.9, state.wave === 1 ? 'HOSTILES INBOUND · HOLD THE STREET' : 'HOSTILES INBOUND · STAY MOBILE');
  if (state.wave === 1) {
    spawnEnemy('walker', 0.14, 9.2);
    state.toSpawn--;
    spawnEnemy('walker', -0.27, 11.5);
    state.toSpawn--;
    state.spawnTimer = 2.6;
  }
  updateWaveUI();
}

function onWaveClear() {
  state.intermission = 4.2;
  state.waveActive = false;
  const heal = 18;
  state.health = Math.min(100, state.health + heal);
  for (let i = 0; i < WEAPONS.length; i++) {
    state.reserve[i] = Math.min(WEAPONS[i].reserveMax, state.reserve[i] + Math.ceil(WEAPONS[i].magSize * 1.5));
  }
  showMessage('SECTOR CLEAR', 2.7, `WAVE ${pad(state.wave)} COMPLETE · +${heal} HP · RESERVE AMMO RESTOCKED`);
  Audio.playWaveClear();
  updateVitalsUI();
  updateWeaponHUD();
  updateWaveUI();
}

function updateWaveFlow(dt) {
  if (state.intermission > 0) {
    state.intermission -= dt;
    if (state.intermission <= 0) {
      state.wave++;
      startWave();
    }
    return;
  }
  const alive = enemies.reduce((n, e) => n + (e.userData.dead ? 0 : 1), 0);
  if (state.toSpawn > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && alive < state.maxOnField) {
      spawnEnemy();
      state.toSpawn--;
      state.spawnTimer = Math.max(0.22, 1.4 - state.wave * 0.07) * (0.68 + Math.random() * 0.7);
      updateWaveUI();
    }
  }
  if (state.toSpawn === 0 && alive === 0) {
    onWaveClear();
  }
}

// ---------- Pickups ----------
const pickupMats = {
  medBox: new THREE.MeshStandardMaterial({ color: 0xd8d8cc, roughness: 0.55 }),
  green: new THREE.MeshStandardMaterial({ color: 0x3fbf76, roughness: 0.45, emissive: 0x0c3a20, emissiveIntensity: 0.8 }),
  ammoBox: new THREE.MeshStandardMaterial({ color: 0x3b422d, roughness: 0.68, metalness: 0.15 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb8943e, roughness: 0.3, metalness: 0.9 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x15181a, roughness: 0.7 }),
  ringMed: new THREE.MeshBasicMaterial({ color: 0x48d68a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  ringAmmo: new THREE.MeshBasicMaterial({ color: 0xffc15a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
};

function spawnPickup(kind, pos) {
  const g = new THREE.Group();
  g.position.set(pos.x + (Math.random() - 0.5) * 0.85, 0, pos.z + (Math.random() - 0.5) * 0.85);
  resolveCollisions(g.position, 0.3, false);
  const baseY = 0.36;
  g.position.y = baseY;

  if (kind === 'med') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.27), pickupMats.medBox);
    body.castShadow = true;
    g.add(body);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.285), pickupMats.green);
    c1.position.y = 0.0;
    g.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.19, 0.285), pickupMats.green);
    c2.position.y = 0.0;
    g.add(c2);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.04), pickupMats.dark);
    handle.position.y = 0.14;
    g.add(handle);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.28), pickupMats.ammoBox);
    body.castShadow = true;
    g.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.3), pickupMats.dark);
    lid.position.y = 0.13;
    g.add(lid);
    for (let i = 0; i < 4; i++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 7), pickupMats.brass);
      round.position.set(-0.105 + i * 0.07, 0.21, 0.0);
      g.add(round);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.045, 0.29), pickupMats.brass);
    band.position.y = -0.04;
    g.add(band);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.43, 26), kind === 'med' ? pickupMats.ringMed : pickupMats.ringAmmo);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.325;
  g.add(ring);

  g.userData = { kind, baseY, phase: Math.random() * 6, life: 38 };
  pickupsGroup.add(g);
  pickups.push(g);
}

function updatePickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    const u = p.userData;
    u.life -= dt;
    p.rotation.y += dt * 1.7;
    p.position.y = u.baseY + Math.sin(state.time * 2.6 + u.phase) * 0.075;
    const d = Math.hypot(player.pos.x - p.position.x, player.pos.z - p.position.z);
    if (d < 1.35) {
      if (u.kind === 'med') {
        state.health = Math.min(100, state.health + 32);
        showMessage('+32 HEALTH', 0.95, 'TRAUMA KIT USED');
      } else {
        for (let w = 0; w < WEAPONS.length; w++) {
          const add = Math.ceil(WEAPONS[w].magSize * 1.5);
          state.reserve[w] = Math.min(WEAPONS[w].reserveMax, state.reserve[w] + add);
        }
        showMessage('AMMO RESUPPLY', 0.95, 'ALL WEAPON RESERVES RESTOCKED');
      }
      Audio.playPickup();
      updateVitalsUI();
      updateWeaponHUD();
      pickupsGroup.remove(p);
      pickups.splice(i, 1);
      continue;
    }
    if (u.life <= 0) {
      pickupsGroup.remove(p);
      pickups.splice(i, 1);
    }
  }
}

// ---------- Enemy simulation ----------
function updateEnemies(dt) {
  const alive = enemies.filter((e) => !e.userData.dead);
  for (const enemy of enemies) {
    const u = enemy.userData;
    if (u.dead) {
      u.deathTime += dt;
      const t = Math.min(1, u.deathTime / 0.62);
      const e = 1 - Math.pow(1 - t, 2);
      enemy.rotation.x = u.fallDir * (Math.PI / 2) * e;
      enemy.rotation.z = Math.sin(u.phase) * 0.035 * (1 - e);
      enemy.position.y = 0.13 * e;
      u.parts.torso.rotation.x = 0.08 * (1 - e) + 0.03;
      u.parts.armL.rotation.x = lerp(-1.05, -0.35, e);
      u.parts.armR.rotation.x = lerp(-1.0, -0.6, e);
      u.parts.foreL.rotation.x = lerp(-0.28, -0.1, e);
      u.parts.foreR.rotation.x = lerp(-0.24, -0.2, e);
      u.parts.legL.rotation.x = lerp(0.1, 0.06, e);
      u.parts.legR.rotation.x = lerp(-0.12, -0.08, e);
      u.parts.kneeL.rotation.x = lerp(0.14, 0.02, e);
      u.parts.kneeR.rotation.x = lerp(0.1, 0.04, e);
      if (u.deathTime > 11) u.remove = true;
      continue;
    }

    u.attackCooldown = Math.max(0, u.attackCooldown - dt);
    u.flinch = Math.max(0, u.flinch - dt);
    const dx = player.pos.x - enemy.position.x;
    const dz = player.pos.z - enemy.position.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    // Turn toward the officer
    const targetYaw = Math.atan2(dx, dz);
    let dYaw = targetYaw - enemy.rotation.y;
    dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
    enemy.rotation.y += dYaw * Math.min(1, dt * (u.type === 'sprinter' ? 8 : 5));

    let isMoving = false;
    if (u.attackTimer > 0) {
      u.attackTimer -= dt;
      if (!u.attackHit && u.attackTimer <= 0.18) {
        u.attackHit = true;
        const d2 = Math.hypot(player.pos.x - enemy.position.x, player.pos.z - enemy.position.z);
        if (d2 < u.reach + 0.58 && state.mode === 'playing') damagePlayer(u.damage, enemy);
      }
    } else if (dist <= u.reach + 0.15) {
      if (u.attackCooldown <= 0) {
        u.attackTimer = 0.48;
        u.attackHit = false;
        u.attackCooldown = u.attackEvery * (0.85 + Math.random() * 0.3);
      }
    } else {
      const step = u.speed * dt * (u.flinch > 0 ? 0.35 : 1);
      enemy.position.x += dirX * step;
      enemy.position.z += dirZ * step;
      isMoving = true;
      // Keep the swarm from stacking into a single point
      for (const other of alive) {
        if (other === enemy) continue;
        const ox = enemy.position.x - other.position.x;
        const oz = enemy.position.z - other.position.z;
        const od = Math.hypot(ox, oz);
        const minD = 0.7 * Math.max(u.scale, other.userData.scale);
        if (od > 0.001 && od < minD) {
          const push = (minD - od) * 0.5;
          enemy.position.x += (ox / od) * push;
          enemy.position.z += (oz / od) * push;
        }
      }
    }

    if (u.flinch > 0 && u.flinchDir) {
      enemy.position.addScaledVector(u.flinchDir, dt * 1.5 * (u.flinch / 0.28));
    }
    resolveCollisions(enemy.position, 0.36 * u.scale, false);

    u.moveAmount += ((isMoving ? 1 : 0) - u.moveAmount) * Math.min(1, dt * 7);
    u.phase += dt * (u.attackTimer > 0 ? 2.2 : 3.2 + u.speed * 2.5);
    const p = u.phase;
    const spd = u.moveAmount;
    const stride = (u.type === 'brute' ? 0.34 : u.type === 'sprinter' ? 0.74 : 0.48) * spd;

    // Leg cycle
    u.parts.legL.rotation.x = Math.sin(p) * stride + (u.attackTimer > 0 ? -0.12 : 0);
    u.parts.legR.rotation.x = -Math.sin(p) * stride + (u.attackTimer > 0 ? 0.1 : 0);
    u.parts.kneeL.rotation.x = Math.max(0, -Math.sin(p + 0.55)) * 0.62 * spd + 0.08;
    u.parts.kneeR.rotation.x = Math.max(0, Math.sin(p + 0.55)) * 0.62 * spd + 0.08;

    // Reaching, grasping zombie arms
    const twitch = u.type === 'sprinter' ? 0.25 : 0.13;
    let armLx = -1.02 - Math.sin(p * 0.5 + 1) * 0.14 + Math.sin(p * 1.1) * twitch * spd;
    let armRx = -0.98 + Math.sin(p * 0.5 + 2.2) * 0.14 - Math.sin(p * 1.1 + 0.9) * twitch * spd;
    if (u.type === 'sprinter') {
      armLx -= Math.sin(p * 1.9) * 0.3 * spd;
      armRx += Math.sin(p * 1.9) * 0.3 * spd;
    }
    let foreLx = -0.28 - Math.sin(p * 1.3) * 0.1 * spd;
    let foreRx = -0.24 + Math.sin(p * 1.3 + 1) * 0.1 * spd;

    if (u.attackTimer > 0) {
      const at = 1 - u.attackTimer / 0.48;
      if (at < 0.62) {
        const wr = at / 0.62;
        armLx = lerp(-1.05, -2.3, wr);
        armRx = lerp(-1.0, -2.2, wr);
        foreLx = lerp(-0.28, -0.55, wr);
        foreRx = lerp(-0.24, -0.55, wr);
      } else {
        const st = (at - 0.62) / 0.38;
        const sw = Math.sin(st * Math.PI * 0.5);
        armLx = lerp(-2.3, -0.62, sw);
        armRx = lerp(-2.2, -0.72, sw);
        foreLx = lerp(-0.55, -0.1, sw);
        foreRx = lerp(-0.55, -0.1, sw);
      }
    }
    u.parts.armL.rotation.x = armLx + u.flinch * 0.9;
    u.parts.armR.rotation.x = armRx + u.flinch * 0.9;
    u.parts.foreL.rotation.x = foreLx;
    u.parts.foreR.rotation.x = foreRx;

    const leanBase = u.type === 'brute' ? 0.13 : 0.08;
    const attackLean = u.attackTimer > 0 ? Math.sin((1 - u.attackTimer / 0.48) * Math.PI) * 0.1 : 0;
    u.parts.torso.rotation.x = leanBase + Math.sin(p * 2) * 0.025 * spd + attackLean - u.flinch * 0.45;
    u.parts.torso.rotation.z = Math.sin(p) * 0.045 * spd + (u.type === 'sprinter' ? Math.sin(p * 1.5) * 0.035 : 0);

    u.parts.head.rotation.x = Math.sin(p * 0.7) * 0.05 + u.flinch * 0.55 + (u.hitHead ? 0.08 : 0);
    u.parts.head.rotation.z = Math.sin(p * 0.5) * 0.07 + (u.type === 'sprinter' ? 0.07 : 0);
    u.parts.head.rotation.y = Math.sin(p * 0.33) * 0.08;
    u.jaw.position.y = u.jawBaseY + Math.abs(Math.sin(p * 1.7)) * 0.007;
    u.jaw.rotation.x = u.jawBaseRX + Math.sin(p * 1.7) * 0.06;

    enemy.position.y = Math.abs(Math.sin(p)) * 0.028 * spd * (u.type === 'brute' ? 0.5 : 1);
    enemy.rotation.z = Math.sin(p) * 0.032 * spd;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].userData.remove) {
      scene.remove(enemies[i]);
      enemies.splice(i, 1);
    }
  }
}

// ---------- Player damage / death ----------
function damagePlayer(amount, source) {
  if (state.mode !== 'playing') return;
  state.health -= amount;
  state.hurtFlash = 1;
  state.shake = Math.max(state.shake, 0.95);
  state.lastDamageSource = source || null;
  Audio.playHurt();
  updateVitalsUI();
  if (state.health <= 0) {
    state.health = 0;
    updateVitalsUI();
    die();
  }
}

function die() {
  if (state.mode === 'dead') return;
  state.deathTime = 0;
  state.gameOverShown = false;
  state.triggerHeld = false;
  state.aiming = false;
  state.touchAim = false;
  state.dragging = false;
  state.mode = 'dead';
  weaponRig.visible = false;
  for (const m of weaponModels) m.userData.flash.visible = false;
  muzzleLight.intensity = 0;
  setScreen('dead');
  if (document.pointerLockElement === canvas) {
    try { document.exitPointerLock(); } catch (e) { /* ignore */ }
  }
}

function fillGameOverStats() {
  $('#statKills').textContent = state.kills;
  $('#statWave').textContent = state.wave;
  const acc = state.shotsFired > 0 ? Math.round((state.shotsHit / state.shotsFired) * 100) : 0;
  $('#statAcc').textContent = `${clamp(acc, 0, 100)}%`;
  $('#statTime').textContent = formatMMSS(state.time);
}

// ---------- Camera + weapon rig animation ----------
function updateCameraTransform(dt) {
  const def = activeDef();
  const bobAmt = player.bobAmt;
  const bobY = Math.sin(player.bobPhase * 2) * 0.028 * bobAmt;
  const bobX = Math.cos(player.bobPhase) * 0.018 * bobAmt;
  const shake = state.shake * state.shake;
  const sx = (Math.random() - 0.5) * 0.04 * shake;
  const sy = (Math.random() - 0.5) * 0.04 * shake;
  const roll = Math.cos(player.bobPhase) * 0.006 * bobAmt + (Math.random() - 0.5) * 0.05 * shake;
  camera.position.set(player.pos.x + bobX * 0.45, 1.7 + bobY - state.ads * 0.035, player.pos.z);
  camera.rotation.set(
    player.pitch + state.recoilPitch + sy,
    player.yaw + state.recoilYaw + sx,
    roll - state.swayX * 0.007
  );
  const targetFov = 76 - def.zoom * state.ads + (player.sprinting ? 2.5 : 0);
  const k = dt > 0 ? Math.min(1, dt * 10) : 0.05;
  camera.fov += (targetFov - camera.fov) * k;
  camera.updateProjectionMatrix();
}

function updateWeaponRig(dt) {
  const def = activeDef();
  const ads = state.ads;
  let switchDrop = 0;
  let switchRot = 0;
  if (state.switching > 0) {
    const t = clamp(1 - state.switching / SWITCH_DUR, 0, 1);
    const s = Math.sin(Math.PI * t);
    switchDrop = s * 0.36;
    switchRot = s * 0.95;
  }
  let reloadT = 0;
  if (state.reloading && state.reloadDuration > 0) {
    const t = clamp(1 - state.reloadTimer / state.reloadDuration, 0, 1);
    reloadT = Math.sin(Math.PI * t);
  }
  const bobAmt = player.bobAmt;
  const hideForAds = ads > 0.35;
  for (const part of adsHideParts) part.visible = !hideForAds;
  // Once the optic overlay takes over, the 3D viewmodel is lowered out of
  // frame; this keeps the sight picture clean and avoids near-plane clipping.
  weaponRig.visible = ads <= 0.55;
  const bobX = Math.sin(player.bobPhase) * 0.012 * bobAmt;
  const bobY = Math.abs(Math.cos(player.bobPhase)) * 0.011 * bobAmt;
  // Pull the viewmodel toward centre on narrow / portrait screens, where the
  // horizontal field of view would otherwise push it off-screen.
  const narrow = clamp((1.25 - camera.aspect) / 0.75, 0, 1);
  const viewScale = 1 - narrow * 0.3;
  for (const m of weaponModels) {
    const b = m.userData.basePos;
    m.scale.setScalar(viewScale);
    m.position.set(b.x * (1 - narrow * 0.78), b.y * (1 - narrow * 0.5), b.z);
  }
  const px = def.adsOffset.x * ads + bobX * (1 - ads * 0.72) + state.swayX * 0.035;
  const py = def.adsOffset.y * ads - bobY * (1 - ads * 0.65) + state.swayY * 0.022 - reloadT * 0.24 - switchDrop;
  const pz = def.adsOffset.z * ads + state.recoilKick * 0.55;
  weaponRig.position.set(px, py, pz);
  const rotX = state.recoilKick * 2.3 - reloadT * 0.52 - switchRot;
  const rotY = -state.swayX * 0.11 + Math.sin(player.bobPhase) * 0.012 * bobAmt;
  const rotZ = state.swayX * 0.09 + reloadT * 0.58 + Math.sin(player.bobPhase) * 0.02 * bobAmt;
  weaponRig.rotation.set(rotX, rotY, rotZ);

  if (state.flashTimer <= 0) {
    for (const m of weaponModels) m.userData.flash.visible = false;
    muzzleLight.intensity = 0;
  }
}

// ---------- Main gameplay update ----------
function updatePlaying(dt) {
  state.time += dt;

  if (state.msgTimer > 0) {
    state.msgTimer -= dt;
    if (state.msgTimer <= 0) {
      ui.centerMsg.classList.remove('show');
      ui.subMsg.classList.remove('show');
    }
  }
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);

  // Movement from keyboard + touch stick
  const kf = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const ks = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  let ix = clamp(ks + stick.x, -1, 1);
  let iz = clamp(kf - stick.y, -1, 1);
  const ilen = Math.hypot(ix, iz);
  if (ilen > 1) { ix /= ilen; iz /= ilen; }
  const moving = ilen > 0.08;
  const aimHeld = state.aiming || state.touchAim;
  const sprinting = (keys.ShiftLeft || keys.ShiftRight || false) && moving && state.stamina > 0.5 && !aimHeld;
  if (sprinting) state.stamina = Math.max(0, state.stamina - 24 * dt);
  else state.stamina = Math.min(100, state.stamina + 17 * dt);
  player.sprinting = sprinting;
  player.moving = moving;

  let speed = sprinting ? 7.0 : 4.35;
  if (state.ads > 0.5) speed *= 0.68;
  if (state.reloading) speed *= 0.9;

  const fwd = _v1.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = _v2.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  _v3.set(0, 0, 0).addScaledVector(fwd, iz).addScaledVector(right, ix);
  player.moveDirX = _v3.x;
  player.moveDirZ = _v3.z;
  if (moving) player.pos.addScaledVector(_v3, speed * dt);
  resolveCollisions(player.pos, player.radius, true);

  // Head bob + footsteps
  player.bobAmt += ((moving ? (sprinting ? 1.25 : 1) : 0) - player.bobAmt) * Math.min(1, dt * 7);
  player.bobPhase += dt * (moving ? (sprinting ? 11.8 : 8.8) : 1.4);
  const stepIdx = Math.floor(player.bobPhase / Math.PI);
  if (stepIdx !== state.lastStepIdx && moving && player.bobAmt > 0.35) {
    state.lastStepIdx = stepIdx;
    Audio.playStep(sprinting);
  }

  // ADS blend
  const wantAim = aimHeld && !state.reloading && state.switching <= 0;
  state.ads += ((wantAim ? 1 : 0) - state.ads) * Math.min(1, dt * 13);
  if (state.ads < 0.002) state.ads = 0;

  // Weapon switch animation midpoint
  if (state.switching > 0) {
    state.switching -= dt;
    if (!state.switchSwapped && state.switching <= SWITCH_DUR * 0.5) {
      state.currentWeapon = state.switchTo;
      state.switchTo = -1;
      state.switchSwapped = true;
      weaponModels.forEach((m, i) => { m.visible = i === state.currentWeapon; });
      updateWeaponHUD();
      updateReloadUI();
    }
    if (state.switching < 0) state.switching = 0;
  }

  // Reload
  if (state.reloading) {
    state.reloadTimer -= dt;
    if (state.reloadTimer <= 0) finishReload();
  }

  // Full-auto fire
  if (state.triggerHeld && !state.reloading && state.switching <= 0) {
    const d = activeDef();
    if (d.auto) tryFire();
  }

  updateWaveFlow(dt);
  updateEnemies(dt);
  updatePickups(dt);
  if (state.mode !== 'playing') return;

  // Ambient infected groans
  state.groanTimer -= dt;
  if (state.groanTimer <= 0) {
    if (enemies.some((e) => !e.userData.dead)) Audio.playGroan();
    state.groanTimer = 1.8 + Math.random() * 3.2;
  }

  // Recoil / sway decay
  state.recoilKick *= Math.exp(-dt * 10);
  state.recoilPitch *= Math.exp(-dt * 7);
  state.recoilYaw *= Math.exp(-dt * 7);
  state.shake *= Math.exp(-dt * 9);
  state.swayX *= Math.exp(-dt * 8);
  state.swayY *= Math.exp(-dt * 8);
  state.flashTimer -= dt;

  updateCameraTransform(dt);
  updateWeaponRig(dt);
  updateStaminaUI();
  updateReloadUI();
  updateCrosshair();
  updateDamageOverlay(dt);
}

// ---------- Touch controls ----------
const stickEl = $('#stick');
const knob = $('#knob');
const fireBtn = $('#fireBtn');
const touchReload = $('#touchReload');
const touchAim = $('#touchAim');
let stickPointer = null;
let lookTouch = null;
let lastLookX = 0;
let lastLookY = 0;

function resetStick() {
  stickPointer = null;
  stick.x = 0;
  stick.y = 0;
  if (knob) knob.style.transform = 'translate(0px, 0px)';
}

function setStickFromEvent(e) {
  const rect = stickEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const max = rect.width * 0.34;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
  stick.x = dx / max;
  stick.y = dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}

stickEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  markTouch();
  stickPointer = e.pointerId;
  try { stickEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  setStickFromEvent(e);
});
stickEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stickPointer) return;
  e.preventDefault();
  setStickFromEvent(e);
});
const endStick = (e) => {
  if (e.pointerId === stickPointer) resetStick();
};
stickEl.addEventListener('pointerup', endStick);
stickEl.addEventListener('pointercancel', endStick);
stickEl.addEventListener('lostpointercapture', () => resetStick());

function pressFire(e) {
  e.preventDefault();
  markTouch();
  try { fireBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  fireBtn.classList.add('down');
  state.triggerHeld = true;
  tryFire();
}
function releaseFire(e) {
  if (e) e.preventDefault();
  fireBtn.classList.remove('down');
  state.triggerHeld = false;
}
fireBtn.addEventListener('pointerdown', pressFire);
fireBtn.addEventListener('pointerup', releaseFire);
fireBtn.addEventListener('pointercancel', releaseFire);
fireBtn.addEventListener('lostpointercapture', () => { state.triggerHeld = false; fireBtn.classList.remove('down'); });

touchAim.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  markTouch();
  try { touchAim.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  state.touchAim = true;
  touchAim.classList.add('down');
});
const releaseAim = (e) => {
  if (e) e.preventDefault();
  state.touchAim = false;
  touchAim.classList.remove('down');
};
touchAim.addEventListener('pointerup', releaseAim);
touchAim.addEventListener('pointercancel', releaseAim);
touchAim.addEventListener('lostpointercapture', releaseAim);

touchReload.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  markTouch();
  startReload();
});
ui.touchWeapons.forEach((btn, i) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    markTouch();
    switchWeapon(i);
  });
});

canvas.addEventListener('touchstart', (e) => {
  if (state.mode !== 'playing') return;
  markTouch();
  if (lookTouch === null && e.changedTouches.length) {
    const t = e.changedTouches[0];
    lookTouch = t.identifier;
    lastLookX = t.clientX;
    lastLookY = t.clientY;
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', (e) => {
  if (lookTouch === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouch) {
      applyLook((t.clientX - lastLookX) * 1.45, (t.clientY - lastLookY) * 1.45);
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      e.preventDefault();
    }
  }
}, { passive: false });
const endLook = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouch) lookTouch = null;
  }
};
canvas.addEventListener('touchend', endLook, { passive: true });
canvas.addEventListener('touchcancel', endLook, { passive: true });

// ---------- Run lifecycle ----------
function resetRun() {
  for (const e of enemies) scene.remove(e);
  enemies.length = 0;
  hitMeshes.length = 0;
  for (const p of pickups) pickupsGroup.remove(p);
  pickups.length = 0;

  if (effects.resetTransient) effects.resetTransient();
  for (const [x, z, r] of world.bloodSpots) effects.spawnPool(new THREE.Vector3(x, 0, z), r, true);

  Object.assign(state, {
    mode: 'playing', time: 0, health: 100, stamina: 100,
    wave: 1, waveTotal: 7, waveKilled: 0, toSpawn: 0, spawnTimer: 0, intermission: 0, waveActive: false, maxOnField: 11,
    currentWeapon: 0, switchTo: -1, switching: 0, switchSwapped: true,
    ammo: WEAPONS.map((d) => d.magSize), reserve: WEAPONS.map((d) => d.reserveStart),
    reloading: false, reloadTimer: 0, reloadDuration: 0, fireCooldown: 0,
    triggerHeld: false, aiming: false, touchAim: false, ads: 0,
    kills: 0, shotsFired: 0, shotsHit: 0,
    recoilKick: 0, recoilPitch: 0, recoilYaw: 0, flashTimer: 0, shake: 0, hurtFlash: 0,
    deathTime: 0, gameOverShown: false, lastStepIdx: 0, swayX: 0, swayY: 0,
    msgTimer: 0, hitTimer: 0, groanTimer: 2.5, lastDamageSource: null, hadPointerLock: false,
  });

  player.pos.set(0, 0, 11);
  player.yaw = 0;
  player.pitch = 0;
  player.bobPhase = 0;
  player.bobAmt = 0;
  player.moving = false;
  player.sprinting = false;
  player.moveDirX = 0;
  player.moveDirZ = 0;

  resetStick();
  lookTouch = null;
  fireBtn.classList.remove('down');
  touchAim.classList.remove('down');
  for (const k of Object.keys(keys)) keys[k] = false;

  weaponModels.forEach((m, i) => {
    m.visible = i === 0;
    m.userData.flash.visible = false;
  });
  weaponRig.visible = true;
  weaponRig.position.set(0, 0, 0);
  weaponRig.rotation.set(0, 0, 0);
  muzzleLight.intensity = 0;

  camera.position.set(0, 1.7, 11);
  camera.rotation.set(0, 0, 0);
  camera.fov = 76;
  camera.updateProjectionMatrix();

  ui.killfeed.innerHTML = '';
  ui.hitmarker.className = '';
  ui.centerMsg.classList.remove('show');
  ui.subMsg.classList.remove('show');
  ui.damage.style.opacity = '0';

  setScreen('playing');
  resetHUD();
  startWave();
}

function startGame() {
  Audio.initAudio();
  Audio.startAmbience();
  Audio.playBeep();
  resetRun();
  requestLock();
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.pauseTime = performance.now();
  state.triggerHeld = false;
  state.aiming = false;
  state.touchAim = false;
  state.hadPointerLock = false;
  resetStick();
  fireBtn.classList.remove('down');
  touchAim.classList.remove('down');
  for (const k of Object.keys(keys)) keys[k] = false;
  if (document.pointerLockElement === canvas) {
    try { document.exitPointerLock(); } catch (e) { /* ignore */ }
  }
  setScreen('paused');
}

function resumeGame() {
  if (state.mode !== 'paused') return;
  Audio.initAudio();
  setScreen('playing');
  requestLock();
}

$('#startBtn').addEventListener('click', startGame);
$('#restartBtn').addEventListener('click', startGame);
$('#resumeBtn').addEventListener('click', resumeGame);

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Enter' && (state.mode === 'menu' || (state.mode === 'dead' && state.gameOverShown))) {
    startGame();
  }
  if (e.code === 'Space' && state.mode === 'menu') {
    e.preventDefault();
    startGame();
  }
});

// ---------- Menu idle camera ----------
function updateMenuCamera(time) {
  camera.position.set(Math.sin(time * 0.2) * 0.35, 1.72 + Math.sin(time * 0.45) * 0.025, 11.4 + Math.sin(time * 0.26) * 0.12);
  camera.rotation.set(-0.02 + Math.sin(time * 0.3) * 0.008, -0.17 + Math.sin(time * 0.17) * 0.03, Math.sin(time * 0.22) * 0.004);
  camera.fov = 72;
  camera.updateProjectionMatrix();
  weaponRig.visible = false;
}

// ---------- Main loop ----------
let lastFrame = performance.now();
let frameCount = 0;
let fpsTime = 0;

function animate(now) {
  requestAnimationFrame(animate);
  renderer.info.reset();
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastFrame) / 1000));
  lastFrame = now;
  const t = now / 1000;
  frameCount++;
  fpsTime += dt;

  updateBodycam();

  if (state.mode === 'menu') {
    updateMenuCamera(t);
  } else if (state.mode === 'playing') {
    updatePlaying(dt);
  } else if (state.mode === 'dead') {
    state.deathTime += dt;
    const tt = Math.min(1, state.deathTime / 0.9);
    const e = 1 - Math.pow(1 - tt, 3);
    camera.position.set(player.pos.x, 1.7 - e * 1.12, player.pos.z + e * 0.12);
    camera.rotation.set(player.pitch * 0.5 + e * 0.28, player.yaw, e * 0.72);
    camera.fov = 76;
    camera.updateProjectionMatrix();
    state.shake *= Math.exp(-dt * 8);
    ui.damage.style.opacity = `${Math.max(0, 0.55 - state.deathTime * 0.55)}`;
    if (!state.gameOverShown && state.deathTime >= 0.95) {
      state.gameOverShown = true;
      fillGameOverStats();
      setScreen('dead');
    }
  }

  if (state.mode !== 'paused') {
    effects.update(dt);
    world.update(dt, t, camera);
  } else {
    world.update(0, t, camera);
  }
  renderFrame();
}

// Two lighting passes sharing one camera: the street on layer 0, then the
// first-person weapon rig on layer 1 over a cleared depth buffer. This keeps
// the world flashlight and the viewmodel fill lights from contaminating each
// other while preserving a single tone-mapped image.
const _sceneBackground = scene.background;
function renderFrame() {
  camera.layers.set(0);
  if (scene.background !== _sceneBackground) scene.background = _sceneBackground;
  renderer.autoClear = true;
  renderer.render(scene, camera);
  if (weaponRig.visible && state.mode === 'playing') {
    camera.layers.set(1);
    scene.background = null; // prevent color clear; autoClear is off for pass 2
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = true;
    scene.background = _sceneBackground;
    camera.layers.set(0);
  }
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
});

// Initial state
setScreen('menu');
updateBodycam();
updateMenuCamera(0);
animate(performance.now());

// Debug / automated-test hooks (harmless in normal play)
window.__nightShift = {
  state, player, camera, scene, enemies, hitMeshes, effects, WEAPONS,
  startGame, pauseGame, resumeGame, spawnEnemy, tryFire, startReload, switchWeapon, updateCameraTransform, damagePlayer,
  teleport(x, z) {
    player.pos.set(x, 0, z);
    resolveCollisions(player.pos, player.radius, true);
  },
  aimAtEnemy(enemy, zone = 'head') {
    enemy.updateMatrixWorld(true);
    const u = enemy.userData;
    const target = new THREE.Vector3();
    if (zone === 'head') {
      u.head.getWorldPosition(target);
      target.y += 0.08 * u.scale;
    } else if (zone === 'body') {
      target.copy(enemy.position);
      target.y += 1.25 * u.scale;
    } else {
      target.copy(enemy.position);
      target.y += 0.72 * u.scale;
      target.x += 0.3 * u.scale;
    }
    const ex = player.pos.x, ey = 1.7, ez = player.pos.z;
    const dx = target.x - ex, dy = target.y - ey, dz = target.z - ez;
    player.yaw = Math.atan2(-dx, -dz);
    player.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.15, 1.02);
    updateCameraTransform(0);
    camera.updateMatrixWorld(true);
  },
  getStats() {
    return {
      mode: state.mode, health: state.health, wave: state.wave, kills: state.kills,
      ammo: [...state.ammo], reserve: [...state.reserve], weapon: state.currentWeapon,
      enemies: enemies.length, alive: enemies.filter((e) => !e.userData.dead).length,
      fps: frameCount / Math.max(0.001, fpsTime), draws: renderer.info.render.calls, tris: renderer.info.render.triangles,
    };
  },
};
