// VÉU // PROTOCOLO CARNIÇAL — ponto de entrada, missão, HUD, arsenal e controles.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

import { GAME, CORES, SPAWNS, WEAPONS, WEAPON_BY_ID, DEFAULT_LOADOUT, CATEGORIES, ENEMY_TYPES } from './data.js';
import { createMaterials } from './textures.js';
import { Batcher } from './batcher.js';
import { buildYard } from './level_yard.js';
import { buildInterior } from './level_interior.js';
import { buildContainment } from './level_containment.js';
import { Nav, clamp } from './nav.js';
import { AudioEngine } from './audio.js';
import { Effects } from './effects.js';
import { Player } from './player.js';
import { EnemyManager } from './enemies.js';
import { generateThumbnails } from './weapons.js';

const $ = (id) => document.getElementById(id);
const PI = Math.PI;

const ui = {
  loading: $('loading'), menu: $('menu'), arsenal: $('arsenal'), help: $('help'), pause: $('pause'),
  death: $('death'), victory: $('victory'), hud: $('hud'), lock: $('lock-overlay'), touch: $('touch'),
  loadFill: $('load-fill'), loadText: $('load-text'),
  healthNum: $('health-num'), healthFill: $('health-fill'), armorNum: $('armor-num'), armorFill: $('armor-fill'),
  scoreVal: $('score-val'), weaponClass: $('weapon-class'), weaponMode: $('weapon-mode'), weaponName: $('weapon-name'),
  ammoMag: $('ammo-mag'), ammoRes: $('ammo-res'), reloadBar: $('reload-bar'), reloadFill: $('reload-fill'), slots: $('slots'),
  objectiveTitle: $('objective-title'), objectiveSub: $('objective-sub'), objectiveList: $('objective-list'),
  zoneLabel: $('zone-label'), mapZone: $('map-zone'), coordVal: $('coord-val'), alertStatus: $('alert-status'), alertText: $('alert-text'),
  bossBar: $('boss-bar'), bossFill: $('boss-fill'), bossName: $('boss-bar').querySelector('.boss-name'),
  compass: $('compass'), minimap: $('minimap'), killfeed: $('killfeed'), interact: $('interact'), interactText: $('interact-text'),
  zoneBanner: $('zone-banner'), zoneBannerTitle: $('zone-banner-title'), zoneBannerSub: $('zone-banner-sub'),
  radio: $('radio'), radioText: $('radio-text'), damageDirs: $('damage-dirs'), lowAmmo: $('lowammo-warn'),
  crosshair: $('crosshair'), hitmarker: $('hitmarker'), scope: $('scope-overlay'), fxDamage: $('fx-damage'),
  fxLow: $('fx-lowhealth'), fxBlood: $('fx-blood'), deathStats: $('death-stats'), victoryStats: $('victory-stats'),
  victoryScore: $('victory-score'), victoryTitle: $('victory-title'), rankLetter: $('rank-letter'),
  menuWeaponCount: $('menu-weapon-count'), arsenalCount: $('arsenal-count'), arsenalTabs: $('arsenal-tabs'),
  arsenalGrid: $('arsenal-grid'), slotPicker: $('slot-picker'), tInteract: $('t-interact'),
  setSens: $('set-sens'), setSensVal: $('set-sens-val'), setVol: $('set-vol'), setVolVal: $('set-vol-val'),
  setQuality: $('set-quality'), setMute: $('set-mute'),
};
const ctx2d = { compass: ui.compass.getContext('2d'), minimap: ui.minimap.getContext('2d') };

// ───────────────────────── estado global ─────────────────────────
let state = 'loading';
let renderer, scene, camera, composer, bloomPass, renderPass;
let M, textures, sprites, signs, envTex, pmrem;
let nav, audio, effects, player, enemies, ctx, moonLight;
let time = 0;
let isTouch = false;
let lockFailed = false;
const input = { fwd: false, back: false, left: false, right: false, jump: false, crouch: false, sprint: false, fire: false, ads: false, touchX: 0, touchY: 0 };
let mouseFire = false, mouseAds = false, touchFire = false, touchAim = false, touchCrouch = false, crouchToggle = false, crouchHold = false, jumpQueued = false;
let lastShotTime = -1, lastWeaponEvent = 0;
let interactTarget = null;
let hudT = 0, mapT = 0, lowHealthPulse = 0;

const mission = {
  cores: CORES.map(c => ({ ...c, taken: false, mesh: null })),
  score: 0, kills: 0, headshots: 0, time: 0,
  bossSpawned: false, bossDead: false, interiorSeen: false,
  radioQueue: [], radioT: 0, bannerT: 0, lastAlertCount: 0, alertRadioPlayed: false,
  zone: '', extractionReady: false, deathShown: false,
};

const settings = { sens: 1, vol: 0.7, quality: 'auto', mute: false };
let loadout = DEFAULT_LOADOUT.slice();
let arsenalSlot = 0;
let arsenalTab = 'all';
let arsenalFrom = 'menu';
let thumbs = {};
let loadoutDirty = false;

const touchState = { joyId: null, joyX: 0, joyY: 0, lookId: null, lookX: 0, lookY: 0 };

// ───────────────────────── persistência ─────────────────────────
function loadPersisted() {
  try {
    const s = JSON.parse(localStorage.getItem('veu_settings_v1') || 'null');
    if (s && typeof s === 'object') Object.assign(settings, s);
    const l = JSON.parse(localStorage.getItem('veu_loadout_v1') || 'null');
    if (Array.isArray(l) && l.length === 6 && l.every(id => WEAPON_BY_ID[id])) loadout = l;
  } catch (e) { /* localStorage indisponível */ }
  if (!Array.isArray(loadout) || loadout.length !== 6) loadout = DEFAULT_LOADOUT.slice();
}
function saveSettings() { try { localStorage.setItem('veu_settings_v1', JSON.stringify(settings)); } catch (e) {} }
function saveLoadout() { try { localStorage.setItem('veu_loadout_v1', JSON.stringify(loadout)); } catch (e) {} }

// ───────────────────────── inicialização ─────────────────────────
async function stage(text, pct) {
  ui.loadText.textContent = text;
  ui.loadFill.style.width = pct + '%';
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 16)));
}

async function boot() {
  loadPersisted();
  isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch) document.body.classList.add('touch-mode');
  if (isTouch) ui.lock.classList.add('hidden');

  ui.menuWeaponCount.textContent = WEAPONS.length;
  ui.arsenalCount.textContent = WEAPONS.length;

  await stage('INICIALIZANDO MOTOR GRÁFICO...', 8);
  const canvas = $('game');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    ui.loadText.textContent = 'WEBGL NÃO DISPONÍVEL NESTE NAVEGADOR.';
    throw e;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a0e);
  scene.fog = new THREE.FogExp2(0x0a1218, 0.0115);

  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 240);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.32;

  await stage('GERANDO TEXTURAS E MATERIAIS...', 22);
  const built = createMaterials(renderer);
  M = built.M; textures = built.tex; sprites = built.sprites; signs = built.signs;

  await stage('CONSTRUINDO PÁTIO EXTERNO...', 38);
  const colliders = [];
  ctx = {
    scene, camera, renderer, M, tex: textures, sprites, signs, colliders,
    shafts: [], beacons: [], fogSprites: [], decalMats: null,
  };
  const B = new Batcher(M);
  buildYard(ctx, B);
  await stage('CONSTRUINDO ÁTRIO E LABORATÓRIOS...', 50);
  buildInterior(ctx, B);
  await stage('CONSTRUINDO SETOR DE CONTENÇÃO...', 62);
  buildContainment(ctx, B);
  B.finalize(scene);

  // iluminação global + locais
  setupLights();

  // núcleos colecionáveis (visuais)
  setupCores();

  await stage('CALIBRANDO COLISÃO E NAVEGAÇÃO...', 72);
  nav = new Nav(colliders);

  audio = new AudioEngine();
  audio.volume = settings.vol; audio.muted = settings.mute;

  effects = new Effects(scene, camera, ctx, M, sprites);
  ui.fxBlood.style.backgroundImage = `url(${sprites.splatterURL})`;

  player = new Player({ camera, scene, M, nav, effects, audio, onEvent: onPlayerEvent });
  enemies = new EnemyManager({
    scene, M, nav, effects, audio, sprites,
    hooks: {
      playerPos: () => ({ x: player.x, z: player.z }),
      onShake: (a) => player.addShake(a),
      onKill: onEnemyKill,
      onBossDead: onBossDead,
      onFirstAlert: onFirstAlert,
      onRadio: (text) => queueRadio(text, 3.8),
    },
  });

  await stage('COMPILANDO ILUMINAÇÃO E SOMBRAS...', 84);
  setupPostFX();
  applySettings(true);
  bindUI();
  bindInput();

  // câmera do menu (visão cinematográfica do complexo)
  player.rig.visible = false;
  updateEnvironment(0.016, 0);
  await stage('CARREGANDO ARSENAL PROCEDURAL...', 94);
  // pré-compila alguns materiais para evitar engasgo no primeiro tiro
  try { renderer.compile(scene, camera); } catch (e) {}
  await stage('SISTEMAS ONLINE.', 100);
  await new Promise(r => setTimeout(r, 260));
  showMenu();
  requestAnimationFrame(frame);
  // miniaturas do arsenal são geradas em segundo plano após o menu aparecer
  setTimeout(() => {
    try { thumbs = generateThumbnails(envTex, M); } catch (e) { console.warn('[arsenal] miniaturas', e); }
    if (!ui.arsenal.classList.contains('hidden')) renderArsenal();
  }, 350);
}

function setupLights() {
  const hemi = new THREE.HemisphereLight(0x8eb2d4, 0x241c18, 0.85);
  scene.add(hemi);
  // luar frio directionado sobre o pátio e fachada
  moonLight = new THREE.DirectionalLight(0xbcd7ff, 1.55);
  moonLight.position.set(-22, 36, 34);
  moonLight.target.position.set(0, 0, 6);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -46; moonLight.shadow.camera.right = 46;
  moonLight.shadow.camera.top = 52; moonLight.shadow.camera.bottom = -52;
  moonLight.shadow.camera.near = 2; moonLight.shadow.camera.far = 120;
  moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.05;
  scene.add(moonLight, moonLight.target);

  const point = (color, intensity, dist, x, y, z) => {
    const l = new THREE.PointLight(color, intensity, dist, 2);
    l.position.set(x, y, z); scene.add(l); return l;
  };
  // pátio
  point(0xffc48a, 110, 34, 0, 6.2, 20);
  point(0xffb070, 80, 28, -13.5, 7.0, 35);
  point(0xffb070, 80, 28, 13.5, 7.0, 35);
  point(0x8fb8e8, 55, 26, 0, 8.0, 46);
  // átrio / labs / contenção
  point(0xffe0b8, 85, 25, 0, 5.4, 11.5);
  point(0xcfe8ff, 65, 21, -13.5, 5.2, -2.5);
  point(0xcfe8ff, 65, 21, 13.5, 5.2, -2.5);
  point(0xffd0a8, 85, 26, 0, 5.3, -17.5);
  point(0x9dff72, 70, 26, 0, 5.2, -35.5);
  point(0xff4c36, 38, 20, 0, 3.0, -36.0);
}

function setupCores() {
  for (const c of mission.cores) {
    const g = new THREE.Group();
    g.position.set(c.pos[0], 1.55, c.pos[1]);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0a2a2c, emissive: 0x44f2ff, emissiveIntensity: 3.4, roughness: .15, metalness: .55,
    });
    const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), coreMat);
    const shell = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 6, 26), new THREE.MeshStandardMaterial({ color: 0x1b3438, emissive: 0x2fd6e8, emissiveIntensity: 1.5, metalness: .8, roughness: .25 }));
    shell.rotation.x = PI / 2;
    const shell2 = shell.clone(); shell2.scale.setScalar(0.78); shell2.rotation.set(0, PI / 2, 0);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprites.glow, color: 0x4fe6ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(1.9);
    const light = new THREE.PointLight(0x4fe6ff, 9, 6, 2);
    g.add(octa, shell, shell2, glow, light);
    g.userData = { octa, shell, shell2, glow, light, phase: Math.random() * 6 };
    scene.add(g);
    c.mesh = g;
  }
}

function setupPostFX() {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  composer.setSize(window.innerWidth, window.innerHeight);
  renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.52, 0.56, 0.8);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
}

function detectSoftwareRenderer() {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software/i.test(String(name));
  } catch (e) { return false; }
}
let softwareRenderer = false;

function effectiveQuality() {
  if (!softwareRenderer) softwareRenderer = detectSoftwareRenderer();
  if (settings.quality === 'high' || settings.quality === 'medium') return settings.quality;
  return softwareRenderer ? 'medium' : 'high';
}

function applySettings(initial = false) {
  settings.sens = clamp(Number(settings.sens) || 1, 0.35, 2.5);
  settings.vol = clamp(Number(settings.vol), 0, 1);
  if (player) player.mult = settings.sens;
  if (audio) { audio.setVolume(settings.vol); audio.setMuted(!!settings.mute); }
  const q = effectiveQuality();
  const dpr = Math.min(window.devicePixelRatio || 1, q === 'high' ? 1.75 : 1);
  if (renderer) {
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }
  if (composer) {
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);
  }
  if (bloomPass) {
    bloomPass.strength = q === 'high' ? 0.55 : 0.42;
    bloomPass.radius = q === 'high' ? 0.6 : 0.5;
    bloomPass.threshold = q === 'high' ? 0.78 : 0.84;
  }
  if (moonLight) {
    const size = q === 'high' ? 2048 : 1024;
    if (moonLight.shadow.mapSize.x !== size) {
      moonLight.shadow.mapSize.set(size, size);
      if (moonLight.shadow.map) { moonLight.shadow.map.dispose(); moonLight.shadow.map = null; }
    }
  }
  if (effects) effects.setRainCount(q === 'high' ? 850 : 480);
  // controles de ajustes
  if (ui.setSens) {
    ui.setSens.value = String(settings.sens);
    ui.setSensVal.textContent = Number(settings.sens).toFixed(2);
    ui.setVol.value = String(settings.vol);
    ui.setVolVal.textContent = Math.round(settings.vol * 100) + '%';
    ui.setQuality.value = settings.quality;
    ui.setMute.checked = !!settings.mute;
  }
  if (!initial) saveSettings();
}

// ───────────────────────── UI / telas ─────────────────────────
function hideAllScreens() {
  for (const el of [ui.menu, ui.arsenal, ui.help, ui.pause, ui.death, ui.victory]) el.classList.add('hidden');
}
function showMenu() {
  state = 'menu';
  hideAllScreens();
  ui.loading.classList.add('hidden');
  ui.menu.classList.remove('hidden');
  ui.hud.classList.add('hidden');
  ui.touch.classList.add('hidden');
  ui.lock.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (player) {
    player.rig.visible = false;
    player.rockets.forEach(r => scene.remove(r.mesh));
    player.rockets.length = 0;
  }
  if (audio) { audio.setMode('menu'); audio.resume(); }
  resetInputs();
  camera.fov = 52; camera.updateProjectionMatrix();
  if (effects) effects.clear();
  if (enemies) enemies.clear();
  updateMenuCamera(time);
}
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused';
  resetInputs();
  ui.pause.classList.remove('hidden');
  ui.lock.classList.add('hidden');
  ui.touch.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (audio) ui.setQuality && null;
  audio?.playUI('click');
}
function resumeGame() {
  if (state !== 'paused') return;
  state = 'playing';
  ui.pause.classList.add('hidden');
  if (audio) { audio.resume(); audio.playUI('click'); }
  if (isTouch) ui.touch.classList.remove('hidden');
  else requestPointerLock();
}
function requestPointerLock() {
  if (isTouch) return;
  const canvas = $('game');
  const p = canvas.requestPointerLock?.();
  if (p && typeof p.catch === 'function') p.catch(() => { lockFailed = true; });
}

function startMission() {
  if (!player) return;
  hideAllScreens();
  ui.loading.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.lock.classList.add('hidden');
  if (isTouch) ui.touch.classList.remove('hidden'); else ui.touch.classList.add('hidden');
  resetMission();
  state = 'playing';
  if (audio) { audio.init(); audio.resume(); audio.setVolume(settings.vol); audio.setMuted(!!settings.mute); audio.setMode('yard'); }
  if (!isTouch) requestPointerLock();
  ui.lock.classList.remove('hidden');
  if (document.pointerLockElement === $('game')) ui.lock.classList.add('hidden');
}

function resetMission() {
  mission.cores.forEach(c => { c.taken = false; if (c.mesh) c.mesh.visible = true; });
  mission.score = 0; mission.kills = 0; mission.headshots = 0; mission.time = 0;
  mission.bossSpawned = false; mission.bossDead = false; mission.interiorSeen = false;
  mission.radioQueue.length = 0; mission.radioT = 0; mission.bannerT = 0;
  mission.alertRadioPlayed = false; mission.zone = ''; mission.extractionReady = false; mission.deathShown = false;
  mission.lastAlertCount = 0;
  lastShotTime = -1; interactTarget = null; lowHealthPulse = 0;
  if (effects) effects.clear();
  if (enemies) {
    enemies.clear();
    if (enemies.projectiles) {
      for (const p of enemies.projectiles) { if (p.mesh) p.mesh.visible = false; }
      enemies.projectiles.length = 0;
    }
    enemies.reset(SPAWNS);
  }
  player.rig.visible = true;
  player.reset(GAME.playerStart[0], GAME.playerStart[1], 0, loadout);
  player.mult = settings.sens;
  ui.bossBar.classList.add('hidden');
  ui.killfeed.innerHTML = '';
  ui.damageDirs.innerHTML = '';
  ui.hitmarker.className = '';
  ui.radio.classList.remove('show');
  ui.zoneBanner.classList.remove('show');
  ui.interact.classList.add('hidden');
  ui.scope.classList.remove('active');
  ui.fxBlood.style.opacity = '0';
  ui.fxDamage.style.opacity = '0';
  ui.fxLow.style.opacity = '0';
  if (ui.tInteract) ui.tInteract.classList.add('hidden');
  updateObjectiveUI();
  updateSlotsUI();
  setZone('PÁTIO EXTERNO', 'PÁTIO', false);
  queueRadio('Agente 07, bem-vindo ao inferno. O complexo VÉU está logo à frente. Recupere os três núcleos.', 5.2);
  queueRadio('Alfa e Beta estão nos laboratórios. Ômega está na contenção. Não faça barulho desnecessário.', 5.4);
}

function resetInputs() {
  for (const k of ['fwd', 'back', 'left', 'right', 'jump', 'crouch', 'sprint', 'fire', 'ads']) input[k] = false;
  input.touchX = 0; input.touchY = 0;
  mouseFire = false; mouseAds = false; touchFire = false; touchAim = false; touchCrouch = false;
  crouchToggle = false; crouchHold = false; jumpQueued = false;
  touchState.joyId = null; touchState.lookId = null; touchState.joyX = 0; touchState.joyY = 0;
  const knob = $('joy-knob'); if (knob) knob.style.transform = 'translate(-50%, -50%)';
  const aimBtn = $('t-aim'); if (aimBtn) aimBtn.classList.remove('active');
  if (player) player.firePressed = false;
}

function onPlayerEvent(ev) {
  if (!ev) return;
  switch (ev.type) {
    case 'weapon': {
      if (!player) return;
      ui.weaponName.textContent = ev.spec.name;
      ui.weaponClass.textContent = CATEGORIES[ev.spec.cls]?.short || ev.spec.cls.toUpperCase();
      const modes = { auto: 'AUTO', semi: 'SEMI', burst: 'RAJADA', pump: 'BOMBA', bolt: 'FERROLHO', spin: 'ROTAÇÃO', rocket: 'FOGUETE', flame: 'CHAMA', rail: 'RAIL' };
      ui.weaponMode.textContent = (modes[ev.spec.mode] || ev.spec.mode).toUpperCase() + (ev.spec.suppress ? ' // SUPR' : '');
      updateSlotsUI();
      lastWeaponEvent = time;
      break;
    }
    case 'damage': {
      const deg = (ev.angle * 180 / PI);
      const el = document.createElement('div');
      el.className = 'dmg-dir';
      el.style.transform = `translate(-50%,-50%) rotate(${deg}deg)`;
      ui.damageDirs.appendChild(el);
      setTimeout(() => el.remove(), 1150);
      if (ev.type === 'bile') ui.fxBlood.style.opacity = '0.5';
      break;
    }
    case 'hit': {
      // feedback de impacto no inimigo
      break;
    }
    case 'hitconfirm': {
      ui.hitmarker.classList.remove('show', 'kill', 'head');
      void ui.hitmarker.offsetWidth;
      ui.hitmarker.classList.add('show');
      if (ev.kill) ui.hitmarker.classList.add('kill');
      if (ev.head) ui.hitmarker.classList.add('head');
      if (player) player.audio.playHitmarker(!!ev.head, !!ev.kill);
      setTimeout(() => ui.hitmarker.classList.remove('show'), 240);
      break;
    }
    case 'death': {
      // a tela de morte aparece após a animação de queda
      break;
    }
    default: break;
  }
}

// ───────────────────────── missão ─────────────────────────
function setZone(name, short, announce) {
  if (mission.zone === name) return;
  mission.zone = name;
  ui.zoneLabel.textContent = name;
  ui.mapZone.textContent = short;
  if (announce) {
    showBanner(name, short === 'PÁTIO' ? 'ZONA EXTERNA // CHUVA FORTE' : short === 'ÁTRIO' ? 'COMPLEXO VÉU // SETOR CIENTÍFICO' : 'ABERRAÇÕES DETECTADAS');
    audio?.playSwitchZone();
  }
}
function zoneFor(z) {
  if (z > 16.2) return ['PÁTIO EXTERNO', 'PÁTIO'];
  if (z > -12.2) return ['COMPLEXO VÉU // ÁTRIO', 'ÁTRIO'];
  return ['SETOR DE CONTENÇÃO', 'CONTENÇÃO'];
}
function showBanner(title, sub) {
  ui.zoneBannerTitle.textContent = title;
  ui.zoneBannerSub.textContent = sub;
  ui.zoneBanner.classList.remove('show');
  void ui.zoneBanner.offsetWidth;
  ui.zoneBanner.classList.add('show');
  mission.bannerT = 3.4;
}
function queueRadio(text, dur = 4.2) {
  mission.radioQueue.push({ text, dur });
  if (mission.radioQueue.length > 6) mission.radioQueue.shift();
}
function updateRadio(dt) {
  mission.bannerT -= dt;
  if (mission.bannerT <= 0 && ui.zoneBanner.classList.contains('show')) ui.zoneBanner.classList.remove('show');
  if (mission.radioT > 0) {
    mission.radioT -= dt;
    if (mission.radioT <= 0) ui.radio.classList.remove('show');
    return;
  }
  if (mission.radioQueue.length) {
    const m = mission.radioQueue.shift();
    ui.radioText.textContent = m.text;
    ui.radio.classList.add('show');
    mission.radioT = m.dur;
    audio?.playUI('radio');
  }
}
function addKillFeed(name, tag, isHead = false, isBoss = false) {
  const el = document.createElement('div');
  el.className = 'kf-item' + (isBoss ? ' boss' : '');
  el.innerHTML = `<span class="kf-name">${name}</span><span class="kf-tag">${tag}</span>`;
  ui.killfeed.appendChild(el);
  while (ui.killfeed.children.length > 5) ui.killfeed.removeChild(ui.killfeed.firstChild);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 4200);
}
function addScore(n, x, z) {
  mission.score += n;
  // feedback discreto de pontuação pode ser adicionado ao killfeed
}
function onEnemyKill(e, info) {
  mission.kills++;
  mission.score += e.def?.score || 0;
  if (info?.head) { mission.headshots++; mission.score += 50; }
  const tags = [];
  if (info?.head) tags.push('HEADSHOT');
  const w = info?.weapon ? WEAPON_BY_ID[info.weapon]?.name : '';
  if (e.isBoss) tags.push('CHEFE');
  addKillFeed(e.def?.name || e.type, tags.length ? tags.join(' // ') : (w || 'ABATE'), !!info?.head, !!e.isBoss);
  if (e.kind === 'abomination') mission.score += 25;
}
function onFirstAlert() {
  if (mission.alertRadioPlayed) return;
  mission.alertRadioPlayed = true;
  queueRadio('Sentinelas alertadas! Use cobertura, agache para precisão e mire na cabeça.', 4.2);
}
function onBossDead() {
  mission.bossDead = true;
  mission.bossSpawned = false;
  mission.score += 1500;
  ui.bossBar.classList.add('hidden');
  audio?.setMode('interior');
  showBanner('CARNIÇAL NEUTRALIZADO', 'EXTRAÇÃO LIBERADA // PORTÃO TRASEIRO DO PÁTIO');
  queueRadio('CARNIÇAL neutralizado. Extração liberada no portão traseiro do pátio. Corra, Agente.', 5.5);
  updateObjectiveUI();
  checkExtractionReady();
  audio?.playVictory();
}
function checkExtractionReady() {
  const all = mission.cores.every(c => c.taken);
  mission.extractionReady = all && mission.bossDead;
  if (mission.extractionReady) updateObjectiveUI();
}
function updateObjectiveUI() {
  const all = mission.cores.every(c => c.taken);
  let title = 'INFILTRAR O COMPLEXO', sub = 'Atravesse o pátio em direção ao portão principal';
  const boss = enemies?.boss;
  if (mission.extractionReady) {
    title = 'EXTRAIR DO COMPLEXO';
    sub = 'Retorne ao portão traseiro do pátio e aguarde a extração';
  } else if (mission.bossSpawned && boss?.alive) {
    title = 'ELIMINAR O CARNIÇAL';
    sub = 'Mire no ponto fraco brilhante no peito da criatura';
  } else if (mission.bossDead && !all) {
    title = 'RECUPERAR OS NÚCLEOS RESTANTES';
    sub = 'Ainda há núcleos de pesquisa espalhados pelo complexo';
  } else if (mission.interiorSeen) {
    title = 'RECUPERAR OS NÚCLEOS';
    sub = 'Laboratórios A e B nas laterais; contenção ao fundo';
  }
  ui.objectiveTitle.textContent = title;
  ui.objectiveSub.textContent = sub;
  const items = mission.cores.map(c => {
    const done = c.taken;
    return `<span class="obj-item${done ? ' done' : ''}"><i></i>${c.name.toUpperCase()}</span>`;
  });
  items.push(`<span class="obj-item${mission.bossDead ? ' done' : mission.bossSpawned ? ' danger' : ''}"><i></i>${mission.bossSpawned && !mission.bossDead ? 'CARNIÇAL' : 'CARNIÇAL'}</span>`);
  ui.objectiveList.innerHTML = items.join('');
}
function updateSlotsUI() {
  if (!player) return;
  const html = player.slots.map((s, i) => {
    const short = (CATEGORIES[s.spec.cls]?.short || s.spec.cls).slice(0, 5);
    return `<div class="slot${i === player.currentSlot ? ' active' : ''}"><b>${i + 1}</b><span>${short}</span></div>`;
  }).join('');
  ui.slots.innerHTML = html;
}

function collectCore(c) {
  if (c.taken) return;
  c.taken = true;
  if (c.mesh) c.mesh.visible = false;
  mission.score += 750;
  audio?.playCore();
  const remaining = mission.cores.filter(x => !x.taken).length;
  if (c.id === 'core-c') {
    mission.bossSpawned = true;
    const b = enemies.spawnBoss(GAME.bossSpawn[0], GAME.bossSpawn[1], PI);
    if (b) {
      ui.bossBar.classList.remove('hidden');
      ui.bossName.textContent = 'CARNIÇAL';
      mission.radioT = 0;
      queueRadio('Núcleo Ômega extraído... espere. Algo enorme acordou na contenção. É o CARNIÇAL!', 5.5);
      showBanner('CARNIÇAL DESPERTOU', 'ABERRAÇÃO CLASSE 5 // ELIMINE A CRIATURA');
      audio?.playAlarm();
      audio?.playBossRoar();
      audio?.setMode('boss');
      enemies.fieldT = 0;
      player.addShake(0.45);
    }
  } else {
    queueRadio(`${c.name} assegurado. ${remaining > 0 ? 'Restam ' + remaining + ' núcleo(s) de pesquisa.' : 'Todos os núcleos foram recuperados. Ainda falta o Ômega, na contenção.'}`, 4.8);
    showBanner(c.name.toUpperCase() + ' RECUPERADO', c.zone + ' // ' + remaining + ' RESTANTE(S)');
  }
  updateObjectiveUI();
  checkExtractionReady();
}

function triggerInteract() {
  if (state !== 'playing' || !player?.alive) return;
  if (interactTarget?.type === 'core') collectCore(interactTarget.core);
  else if (interactTarget?.type === 'extract') triggerVictory();
}

function triggerVictory() {
  if (state !== 'playing') return;
  state = 'victory';
  resetInputs();
  ui.hud.classList.add('hidden');
  ui.touch.classList.add('hidden');
  ui.lock.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
  mission.score += 2000 + Math.max(0, Math.round(1500 - mission.time * 1.2));
  audio?.playVictory();
  fillEndStats(ui.victoryStats);
  const rank = getRank();
  ui.rankLetter.textContent = rank.letter;
  ui.victoryTitle.textContent = rank.title;
  ui.victoryScore.textContent = 'PONTUAÇÃO FINAL ' + String(Math.max(0, Math.round(mission.score))).padStart(6, '0');
  ui.victory.classList.remove('hidden');
}
function triggerDeathScreen() {
  if (mission.deathShown) return;
  mission.deathShown = true;
  state = 'dead';
  resetInputs();
  ui.hud.classList.add('hidden');
  ui.touch.classList.add('hidden');
  ui.lock.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
  fillEndStats(ui.deathStats);
  ui.death.classList.remove('hidden');
}
function fillEndStats(container) {
  const acc = player && player.stats.shots > 0 ? Math.round(clamp(player.stats.hits / player.stats.shots, 0, 1) * 100) : 0;
  const cores = mission.cores.filter(c => c.taken).length;
  const rows = [
    ['TEMPO', formatTime(mission.time)],
    ['ABATES', String(mission.kills)],
    ['CRÂNIOS', String(mission.headshots)],
    ['PRECISÃO', acc + '%'],
    ['NÚCLEOS', cores + ' / 3'],
    ['PONTUAÇÃO', String(Math.max(0, Math.round(mission.score))).padStart(6, '0')],
  ];
  container.innerHTML = rows.map(([k, v]) => `<div class="stat-cell"><span>${k}</span><b>${v}</b></div>`).join('');
}
function getRank() {
  const s = mission.score;
  const acc = player && player.stats.shots > 0 ? player.stats.hits / player.stats.shots : 0;
  if (s >= 6500 && mission.time < 1000) return { letter: 'S', title: 'CARNICEIRO LENDÁRIO' };
  if (s >= 4800) return { letter: 'A', title: 'FANTASMA DO VÉU' };
  if (s >= 3200) return { letter: 'B', title: 'AGENTE DE ELITE' };
  return { letter: 'C', title: 'SOBREVIVENTE DO PROTOCOLO' };
}
function formatTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

// ───────────────────────── update da missão / jogo ─────────────────────────
function updateMission(dt) {
  mission.time += dt;
  updateRadio(dt);

  // zona
  const [zn, zs] = zoneFor(player.z);
  if (zn !== mission.zone) {
    if (mission.zone !== '') setZone(zn, zs, true);
    else setZone(zn, zs, false);
    if (player.z < 16.2 && !mission.interiorSeen) {
      mission.interiorSeen = true;
      queueRadio('Você está dentro. Laboratório A à esquerda, Laboratório B à direita. A contenção fica ao fundo.', 5.0);
      updateObjectiveUI();
    }
  }
  // áudio dinâmico
  const wantMode = enemies.boss && enemies.boss.alive ? 'boss' : (player.z > 16.2 ? 'yard' : 'interior');
  if (audio.mode !== wantMode) audio.setMode(wantMode);

  // interação (núcleos / extração)
  let best = null, bestD = 1e9;
  for (const c of mission.cores) {
    if (c.taken) continue;
    const d = Math.hypot(player.x - c.pos[0], player.z - c.pos[1]);
    if (d < 2.75 && d < bestD) { bestD = d; best = { type: 'core', core: c, text: 'EXTRAIR ' + c.name.toUpperCase() }; }
  }
  if (!best && mission.extractionReady) {
    const ex = GAME.extraction;
    const d = Math.hypot(player.x - ex[0], player.z - ex[1]);
    if (d < 3.6) best = { type: 'extract', text: 'EXTRAIR DO COMPLEXO' };
  }
  interactTarget = best;
  const showPrompt = !!(best && player.alive);
  ui.interact.classList.toggle('hidden', !showPrompt);
  if (showPrompt) ui.interactText.textContent = best.text;
  if (ui.tInteract) ui.tInteract.classList.toggle('hidden', !showPrompt);

  // barra do chefe
  const boss = enemies.boss;
  if (mission.bossSpawned && boss && boss.alive) {
    ui.bossFill.style.width = clamp(boss.hp / boss.maxHp, 0, 1) * 100 + '%';
  }
  // status de alerta (4x/s)
  if (!updateMission._t || time - updateMission._t > 0.25) {
    updateMission._t = time;
    const ac = enemies.alertCount();
    if (ac !== mission.lastAlertCount) {
      mission.lastAlertCount = ac;
      ui.alertStatus.classList.toggle('danger', ac > 0);
      ui.alertText.textContent = ac > 0 ? `COMBATE // ${ac} HOSTIS` : 'INFILTRAÇÃO';
    }
    if (audio) audio.update(dt, player.alive && player.health < 35);
  }
}

// ───────────────────────── ambiente animado ─────────────────────────
function updateEnvironment(dt, t) {
  if (!ctx) return;
  for (const s of ctx.shafts) {
    s.mat.opacity = s.base * (0.72 + 0.28 * Math.sin(t * s.speed + s.phase));
  }
  for (const b of ctx.beacons) {
    b.group.rotation.y = t * b.speed + b.phase;
    b.beamMat.opacity = b.opacity * (0.6 + 0.4 * Math.sin(t * 3.1 + b.phase));
    b.bulbMat.color.offsetHSL(0, 0, Math.sin(t * 6 + b.phase) * 0.08);
  }
  for (const f of ctx.fogSprites) {
    f.sprite.material.opacity = f.baseOpacity * (0.6 + 0.4 * Math.sin(t * f.speed + f.phase));
    f.sprite.position.x = f.baseX + Math.sin(t * f.speed * 0.7 + f.phase) * f.amp;
    f.sprite.position.z = f.baseZ + Math.cos(t * f.speed * 0.5 + f.phase) * f.amp * 0.5;
  }
  for (const c of mission.cores) {
    if (!c.mesh || !c.mesh.visible) continue;
    const u = c.mesh.userData;
    c.mesh.position.y = 1.55 + Math.sin(t * 1.7 + u.phase) * 0.09;
    u.octa.rotation.y = t * 1.1 + u.phase;
    u.octa.rotation.x = Math.sin(t * 0.8 + u.phase) * 0.25;
    u.shell.rotation.z = t * 0.9 + u.phase;
    u.shell2.rotation.y = -t * 1.3 + u.phase;
    u.glow.material.opacity = 0.42 + 0.18 * Math.sin(t * 3 + u.phase);
    u.light.intensity = 8 + Math.sin(t * 3 + u.phase) * 3;
  }
}
function updateMenuCamera(t) {
  camera.position.set(Math.sin(t * 0.07) * 7.5, 6.6 + Math.sin(t * 0.11) * 1.1, 37.5 + Math.cos(t * 0.07) * 3.0);
  camera.fov = 52; camera.updateProjectionMatrix();
  camera.lookAt(Math.sin(t * 0.05) * 2.0, 4.6, 15.5);
}

// ───────────────────────── HUD ─────────────────────────
function updateHUD(dt) {
  const st = player.state;
  // rápidos (todo frame)
  const hp = Math.max(0, Math.ceil(player.health));
  if (ui.healthNum.textContent !== String(hp)) ui.healthNum.textContent = String(hp);
  ui.healthFill.style.width = clamp(player.health / player.maxHealth, 0, 1) * 100 + '%';
  ui.healthFill.classList.toggle('low', player.health < 35);
  ui.armorFill.style.width = clamp(player.armor / player.maxArmor, 0, 1) * 100 + '%';
  const ar = Math.round(player.armor);
  if (ui.armorNum.textContent !== String(ar)) ui.armorNum.textContent = String(ar);

  // arma / munição
  if (st) {
    const ammo = st.spec.flame ? Math.ceil(st.ammo) : st.ammo;
    if (ui.ammoMag.textContent !== String(ammo)) ui.ammoMag.textContent = String(ammo);
    if (ui.ammoRes.textContent !== String(st.reserve)) ui.ammoRes.textContent = String(st.reserve);
    const frac = st.ammo / st.spec.mag;
    ui.ammoMag.classList.toggle('low', frac <= 0.25 && st.ammo > 0);
    ui.ammoMag.classList.toggle('empty', st.ammo <= 0);
    ui.lowAmmo.classList.toggle('show', frac <= 0.25 && !player.reloading && st.reserve > 0 && player.alive);
    if (player.reloading) {
      ui.reloadBar.classList.add('active');
      ui.reloadFill.style.width = clamp(player.reloadT / player.reloadDur, 0, 1) * 100 + '%';
    } else {
      ui.reloadBar.classList.remove('active');
      ui.reloadFill.style.width = '0%';
    }
    // luneta / ADS
    ui.scope.classList.toggle('active', !!player.scoped);
    ui.crosshair.classList.toggle('hidden', !!player.scoped || player.adsT > 0.82);
    const gap = 7 + (st.spec.spread * 2.6) * (1 - player.adsT * 0.55) * (1 + player.moveAmt * 1.5) + player.recoilPitch * 60;
    ui.crosshair.style.setProperty('--gap', gap.toFixed(1) + 'px');
    ui.crosshair.style.opacity = player.alive ? '1' : '0';
  }

  // efeitos de dano
  const hurt = clamp(player.hurtT / 0.55, 0, 1);
  ui.fxDamage.style.opacity = (hurt * 0.85).toFixed(3);
  const low = player.alive && player.health < 35 ? clamp(1 - player.health / 35, 0, 1) : 0;
  lowHealthPulse += dt * (3.2 + low * 3);
  ui.fxLow.style.opacity = (low * (0.45 + 0.35 * Math.sin(lowHealthPulse))).toFixed(3);
  const bile = player.hurtT > 0 ? clamp((ui.fxBlood.style.opacity || 0) - dt * 0.6, 0, 0.5) : clamp((parseFloat(ui.fxBlood.style.opacity) || 0) - dt * 0.55, 0, 0.5);
  ui.fxBlood.style.opacity = player.lastDamageT < 0.3 ? Math.max(bile, 0.45).toFixed(3) : bile.toFixed(3);

  // lock overlay (pointer lock perdido durante o jogo)
  if (!isTouch) {
    const locked = document.pointerLockElement === $('game');
    ui.lock.classList.toggle('hidden', locked || state !== 'playing');
  }

  // throttle para textos e canvas
  hudT -= dt; mapT -= dt;
  if (hudT <= 0) {
    hudT = 0.1;
    ui.scoreVal.textContent = String(Math.max(0, Math.round(mission.score))).padStart(6, '0');
    ui.coordVal.textContent = `X ${player.x.toFixed(1)} / Z ${player.z.toFixed(1)}`;
    drawCompass();
    drawMinimap();
  } else if (mapT <= 0) {
    mapT = 0.05;
    drawCompass();
  }
}

function drawCompass() {
  const ctx = ctx2d.compass, W = 720, H = 54;
  ctx.clearRect(0, 0, W, H);
  const heading = -player.yaw;
  const fov = PI * 0.82, half = fov / 2;
  const xOf = (bearing) => {
    let d = bearing - heading;
    while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2;
    if (Math.abs(d) > half) return null;
    return W / 2 + (d / half) * (W / 2 - 26);
  };
  // fundo
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, 'rgba(8,12,15,0)'); grad.addColorStop(0.2, 'rgba(8,12,15,.55)'); grad.addColorStop(0.8, 'rgba(8,12,15,.55)'); grad.addColorStop(1, 'rgba(8,12,15,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // ticks
  const step = PI / 12;
  const start = Math.floor((heading - half) / step) * step;
  for (let a = start; a <= heading + half + 0.01; a += step) {
    const x = xOf(a); if (x == null) continue;
    const deg = ((a * 180 / PI) % 360 + 360) % 360;
    const major = Math.abs(deg % 90) < 1 || Math.abs(deg % 90 - 90) < 1;
    const mid = Math.abs(deg % 45) < 1;
    ctx.strokeStyle = major ? 'rgba(235,240,238,.85)' : mid ? 'rgba(235,240,238,.5)' : 'rgba(235,240,238,.25)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, H - 4); ctx.lineTo(x, H - (major ? 16 : mid ? 11 : 7)); ctx.stroke();
    if (major) {
      const names = { 0: 'N', 90: 'L', 180: 'S', 270: 'O' };
      ctx.fillStyle = deg === 0 ? '#ff5a48' : 'rgba(235,240,238,.95)';
      ctx.font = '600 17px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(names[Math.round(deg) % 360] || '', x, 16);
    }
  }
  // centro
  ctx.fillStyle = '#ff5a48'; ctx.beginPath(); ctx.moveTo(W / 2, H - 2); ctx.lineTo(W / 2 - 5, H - 12); ctx.lineTo(W / 2 + 5, H - 12); ctx.closePath(); ctx.fill();
  // marcadores de objetivo
  const markers = [];
  for (const c of mission.cores) if (!c.taken) markers.push({ x: c.pos[0], z: c.pos[1], color: '#5ee7ff', shape: 'diamond' });
  if (mission.bossSpawned && enemies.boss?.alive) markers.push({ x: enemies.boss.x, z: enemies.boss.z, color: '#ff3b30', shape: 'boss' });
  if (mission.extractionReady) markers.push({ x: GAME.extraction[0], z: GAME.extraction[1], color: '#7dff67', shape: 'diamond' });
  for (const m of markers) {
    const bx = m.x - player.x, bz = m.z - player.z;
    const bearing = Math.atan2(bx, -bz);
    const x = xOf(bearing);
    if (x == null) continue;
    ctx.save(); ctx.translate(x, H - 22);
    ctx.fillStyle = m.color; ctx.shadowColor = m.color; ctx.shadowBlur = 8;
    if (m.shape === 'boss') { ctx.beginPath(); ctx.arc(0, 0, 6, 0, PI * 2); ctx.fill(); }
    else { ctx.rotate(PI / 4); ctx.fillRect(-4.5, -4.5, 9, 9); }
    ctx.restore();
  }
}

function drawMinimap() {
  const ctx = ctx2d.minimap, W = 420, H = 560;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(7,11,14,.5)'; ctx.fillRect(0, 0, W, H);
  const sx = x => 210 + x * 5.3;
  const sz = z => 22 + (z + 45.5) * 5.15;
  // grade
  ctx.strokeStyle = 'rgba(150,180,190,.07)'; ctx.lineWidth = 1;
  for (let gx = -20; gx <= 20; gx += 5) { ctx.beginPath(); ctx.moveTo(sx(gx), 12); ctx.lineTo(sx(gx), H - 12); ctx.stroke(); }
  for (let gz = -45; gz <= 52; gz += 7) { ctx.beginPath(); ctx.moveTo(14, sz(gz)); ctx.lineTo(W - 14, sz(gz)); ctx.stroke(); }
  // piso pátio
  ctx.fillStyle = 'rgba(58,76,88,.35)'; ctx.fillRect(sx(-20.4), sz(16.4), sx(20.4) - sx(-20.4), sz(52) - sz(16.4));
  // interior
  ctx.fillStyle = 'rgba(48,70,78,.5)'; ctx.fillRect(sx(-19.8), sz(-44.2), sx(19.8) - sx(-19.8), sz(16.4) - sz(-44.2));
  // contenção
  ctx.fillStyle = 'rgba(33,68,44,.42)'; ctx.fillRect(sx(-19.8), sz(-44.2), sx(19.8) - sx(-19.8), sz(-12.2) - sz(-44.2));
  // contornos / paredes
  ctx.strokeStyle = 'rgba(190,215,220,.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(sx(-20.4), sz(16.4), sx(20.4) - sx(-20.4), sz(52) - sz(16.4));
  ctx.strokeStyle = 'rgba(190,215,220,.38)';
  ctx.strokeRect(sx(-19.8), sz(-44.2), sx(19.8) - sx(-19.8), sz(16.4) - sz(-44.2));
  // parede frontal com portão
  ctx.beginPath(); ctx.moveTo(sx(-20.4), sz(16.4)); ctx.lineTo(sx(-6), sz(16.4)); ctx.moveTo(sx(6), sz(16.4)); ctx.lineTo(sx(20.4), sz(16.4)); ctx.stroke();
  // divisória contenção
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(sx(-19.8), sz(-12.2)); ctx.lineTo(sx(-11), sz(-12.2)); ctx.moveTo(sx(11), sz(-12.2)); ctx.lineTo(sx(19.8), sz(-12.2)); ctx.stroke();
  ctx.setLineDash([]);
  // corredores/labs hints
  ctx.strokeStyle = 'rgba(160,190,195,.16)'; ctx.lineWidth = 1;
  for (const [x1, z1, x2, z2] of [[-14, 12, -14, -10], [14, 12, 14, -10], [-19, -20, 19, -20], [-19, -30, 19, -30], [-6, -26, 6, -26]]) {
    ctx.beginPath(); ctx.moveTo(sx(x1), sz(z1)); ctx.lineTo(sx(x2), sz(z2)); ctx.stroke();
  }
  // núcleos
  for (const c of mission.cores) {
    if (c.taken) continue;
    const x = sx(c.pos[0]), z = sz(c.pos[1]);
    ctx.save(); ctx.translate(x, z); ctx.rotate(PI / 4);
    ctx.fillStyle = '#5ee7ff'; ctx.shadowColor = '#5ee7ff'; ctx.shadowBlur = 10;
    ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  // extração
  if (mission.extractionReady) {
    const x = sx(GAME.extraction[0]), z = sz(GAME.extraction[1]);
    ctx.strokeStyle = '#7dff67'; ctx.lineWidth = 2.5; ctx.shadowColor = '#7dff67'; ctx.shadowBlur = 12;
    ctx.strokeRect(x - 13, z - 8, 26, 16); ctx.shadowBlur = 0;
    ctx.fillStyle = '#7dff67'; ctx.font = '600 11px "Share Tech Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('EXTRAÇÃO', x, z + 23);
  }
  // inimigos
  for (const e of enemies.list) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (!e.alert && d > 22) continue;
    const x = sx(e.x), z = sz(e.z);
    ctx.fillStyle = e.isBoss ? '#ff2a1e' : e.kind === 'abomination' ? '#b6ff4e' : e.alert ? '#ff4a3a' : 'rgba(255,120,100,.5)';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = e.alert ? 7 : 0;
    ctx.beginPath(); ctx.arc(x, z, e.isBoss ? 7 : e.kind === 'abomination' ? 3.4 : 2.7, 0, PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // jogador
  const px = sx(player.x), pz = sz(player.z);
  ctx.save(); ctx.translate(px, pz); ctx.rotate(-player.yaw);
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#8fe8ff'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ui.coordVal.textContent = `X ${player.x.toFixed(1)} / Z ${player.z.toFixed(1)}`;
}

// ───────────────────────── arsenal ─────────────────────────
function openArsenal(from) {
  arsenalFrom = from;
  if (from === 'pause') { state = 'arsenal-pause'; }
  else { state = 'arsenal-menu'; }
  hideAllScreens();
  ui.arsenal.classList.remove('hidden');
  ui.lock.classList.add('hidden');
  ui.touch.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock?.();
  renderArsenal();
  audio?.playUI('open');
}
function closeArsenal(save) {
  if (save) {
    saveLoadout();
    loadoutDirty = false;
    if (player) player.setLoadout(loadout, true);
  } else {
    // restaura loadout salvo
    try {
      const l = JSON.parse(localStorage.getItem('veu_loadout_v1') || 'null');
      if (Array.isArray(l) && l.length === 6) loadout = l;
    } catch (e) {}
  }
  ui.arsenal.classList.add('hidden');
  audio?.playUI('click');
  if (arsenalFrom === 'pause' && (state === 'paused' || state === 'arsenal-pause')) {
    state = 'paused';
    ui.pause.classList.remove('hidden');
  } else {
    showMenu();
  }
}
function equipWeapon(id) {
  if (!WEAPON_BY_ID[id]) return;
  const existing = loadout.indexOf(id);
  if (existing >= 0 && existing !== arsenalSlot) {
    // troca de posição com o slot selecionado
    const prev = loadout[arsenalSlot];
    loadout[arsenalSlot] = id;
    loadout[existing] = prev;
  } else {
    loadout[arsenalSlot] = id;
  }
  loadoutDirty = true;
  saveLoadout();
  audio?.playUI('equip');
  renderArsenal();
}
function renderArsenal() {
  // abas
  const tabs = Object.entries(CATEGORIES).map(([key, c]) => {
    const count = key === 'all' ? WEAPONS.length : WEAPONS.filter(w => w.cls === key).length;
    return `<button class="atab${arsenalTab === key ? ' active' : ''}" data-tab="${key}">${c.label}<span>${count}</span></button>`;
  }).join('');
  ui.arsenalTabs.innerHTML = tabs;

  // slots
  ui.slotPicker.innerHTML = loadout.map((id, i) => {
    const w = WEAPON_BY_ID[id] || WEAPONS[0];
    return `<button class="slot-chip${arsenalSlot === i ? ' active' : ''}" data-slot="${i}"><b>SLOT ${i + 1}</b><span>${w.name}</span></button>`;
  }).join('');

  // grid
  const list = WEAPONS.filter(w => arsenalTab === 'all' || w.cls === arsenalTab);
  ui.arsenalGrid.innerHTML = list.map(w => {
    const eqIdx = loadout.indexOf(w.id);
    const stats = [
      ['DANO', Math.min(100, w.dmg * (w.pellets || 1) / 2.2)],
      ['CADÊNCIA', Math.min(100, w.rpm / 15)],
      ['PENTE', Math.min(100, w.mag / 3)],
      ['PRECISÃO', Math.max(6, 100 - w.spread * 18)],
    ];
    const tags = [];
    if (w.suppress) tags.push('SUPRESSOR');
    if (w.scope) tags.push('LUNETA');
    if (w.pellets) tags.push(w.pellets + ' BAGOS');
    if (w.explosive) tags.push('EXPLOSIVO');
    if (w.flame) tags.push('FOGO');
    if (w.rail) tags.push('RAILGUN');
    if (w.rocket) tags.push('FOGUETE');
    const statHtml = stats.map(([k, v]) => `<div class="ws-row"><span>${k}</span><div class="ws-bar"><i style="width:${v.toFixed(0)}%"></i></div></div>`).join('');
    const img = thumbs[w.id]
      ? `<img src="${thumbs[w.id]}" alt="${w.name}" draggable="false">`
      : `<div class="wcard-noimg">GERANDO<div class="wcard-spin"></div></div>`;
    return `<article class="wcard${eqIdx === arsenalSlot ? ' selected' : ''}" data-id="${w.id}">
      <div class="wcard-top"><span class="wc-cal">${w.cal}</span><span class="wc-cls">${CATEGORIES[w.cls]?.short || ''}</span></div>
      <div class="wcard-img">${img}${eqIdx >= 0 ? `<span class="wcard-equipped">SLOT ${eqIdx + 1}</span>` : ''}</div>
      <div class="wcard-info">
        <div class="wcard-name">${w.name}</div>
        <div class="wcard-tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>
        <div class="wcard-stats">${statHtml}</div>
        <div class="wcard-nums"><span>DANO <b>${w.dmg}${w.pellets ? '×' + w.pellets : ''}</b></span><span>PENTE <b>${w.mag}</b></span><span>RPM <b>${w.rpm}</b></span></div>
        <p class="wcard-desc">${w.desc}</p>
        <button class="wcard-equip">${eqIdx === arsenalSlot ? 'EQUIPADA NESTE SLOT' : 'EQUIPAR NO SLOT ' + (arsenalSlot + 1)}</button>
      </div>
    </article>`;
  }).join('');

  ui.arsenalTabs.querySelectorAll('.atab').forEach(b => b.addEventListener('click', () => { arsenalTab = b.dataset.tab; audio?.playUI('click'); renderArsenal(); }));
  ui.slotPicker.querySelectorAll('.slot-chip').forEach(b => b.addEventListener('click', () => { arsenalSlot = Number(b.dataset.slot); audio?.playUI('click'); renderArsenal(); }));
  ui.arsenalGrid.querySelectorAll('.wcard').forEach(card => {
    card.addEventListener('click', () => equipWeapon(card.dataset.id));
  });
}

// ───────────────────────── entrada / controles ─────────────────────────
function bindUI() {
  $('btn-start').addEventListener('click', () => { audio?.init(); audio?.resume(); audio?.playUI('confirm'); startMission(); });
  $('btn-arsenal').addEventListener('click', () => openArsenal('menu'));
  $('btn-help').addEventListener('click', () => { ui.help.classList.remove('hidden'); ui.menu.classList.add('hidden'); audio?.playUI('click'); });
  $('btn-help-close').addEventListener('click', () => { ui.help.classList.add('hidden'); ui.menu.classList.remove('hidden'); audio?.playUI('click'); });
  $('btn-arsenal-close').addEventListener('click', () => closeArsenal(false));
  $('btn-arsenal-done').addEventListener('click', () => closeArsenal(true));

  $('btn-resume').addEventListener('click', resumeGame);
  $('btn-pause-arsenal').addEventListener('click', () => openArsenal('pause'));
  $('btn-pause-restart').addEventListener('click', () => { audio?.playUI('confirm'); startMission(); });
  $('btn-pause-menu').addEventListener('click', () => { audio?.playUI('click'); showMenu(); });

  $('btn-retry').addEventListener('click', () => { audio?.playUI('confirm'); startMission(); });
  $('btn-death-menu').addEventListener('click', () => showMenu());
  $('btn-again').addEventListener('click', () => { audio?.playUI('confirm'); startMission(); });
  $('btn-victory-arsenal').addEventListener('click', () => { // arsenal a partir da vitória
    ui.victory.classList.add('hidden'); openArsenal('menu');
  });
  $('btn-victory-menu').addEventListener('click', () => showMenu());

  // ajustes
  ui.setSens.addEventListener('input', () => { settings.sens = Number(ui.setSens.value); applySettings(); });
  ui.setVol.addEventListener('input', () => { settings.vol = Number(ui.setVol.value); applySettings(); });
  ui.setQuality.addEventListener('change', () => { settings.quality = ui.setQuality.value; applySettings(); });
  ui.setMute.addEventListener('change', () => { settings.mute = ui.setMute.checked; applySettings(); });

  // overlays
  ui.lock.addEventListener('click', () => { if (state === 'playing') { audio?.resume(); requestPointerLock(); } });
  $('game').addEventListener('click', () => { if (state === 'playing' && !isTouch && document.pointerLockElement !== $('game')) requestPointerLock(); });

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === $('game');
    if (locked) { ui.lock.classList.add('hidden'); lockFailed = false; }
    else if (state === 'playing' && !isTouch) {
      // Esc / perda de foco pausa a missão
      pauseGame();
    }
  });
  document.addEventListener('pointerlockerror', () => { lockFailed = true; });
  window.addEventListener('resize', onResize);
  window.addEventListener('blur', () => { if (state === 'playing' && !isTouch) pauseGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') pauseGame(); });
  bindTouch();
}
function onResize() {
  if (!renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applySettings(true);
  // aplica tamanho após mudança de aspecto
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  composer?.setSize(window.innerWidth, window.innerHeight);
}

function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const code = e.code;
    if (state === 'playing') {
      switch (code) {
        case 'KeyW': case 'ArrowUp': input.fwd = true; break;
        case 'KeyS': case 'ArrowDown': input.back = true; break;
        case 'KeyA': case 'ArrowLeft': input.left = true; break;
        case 'KeyD': case 'ArrowRight': input.right = true; break;
        case 'ShiftLeft': case 'ShiftRight': input.sprint = true; break;
        case 'ControlLeft': case 'ControlRight': crouchHold = true; break;
        case 'KeyC': crouchToggle = !crouchToggle; break;
        case 'Space': jumpQueued = true; e.preventDefault(); break;
        case 'KeyR': player.startReload(); break;
        case 'KeyE': triggerInteract(); break;
        case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4': case 'Digit5': case 'Digit6':
          player.switchSlot(Number(code.slice(5)) - 1); break;
        case 'Escape': pauseGame(); break;
        case 'Tab': e.preventDefault(); player.nextWeapon(1); break;
      }
    } else if (state === 'paused') {
      if (code === 'Escape' || code === 'KeyP') resumeGame();
    } else if (state === 'menu') {
      if (code === 'Enter' && !ui.menu.classList.contains('hidden')) startMission();
    }
    if (code === 'Escape' && (state === 'arsenal-menu' || state === 'arsenal-pause')) closeArsenal(false);
  });
  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': input.fwd = false; break;
      case 'KeyS': case 'ArrowDown': input.back = false; break;
      case 'KeyA': case 'ArrowLeft': input.left = false; break;
      case 'KeyD': case 'ArrowRight': input.right = false; break;
      case 'ShiftLeft': case 'ShiftRight': input.sprint = false; break;
      case 'ControlLeft': case 'ControlRight': crouchHold = false; break;
    }
  });
  // mouse
  const canvas = $('game');
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('mousemove', (e) => {
    if (state === 'playing' && document.pointerLockElement === canvas && player.alive) {
      player.look(e.movementX || 0, e.movementY || 0);
    }
  });
  document.addEventListener('mousedown', (e) => {
    if (state !== 'playing' || isTouch) return;
    if (document.pointerLockElement !== canvas) { if (e.target === canvas) requestPointerLock(); return; }
    if (e.button === 0) { mouseFire = true; player.onTriggerDown(); }
    else if (e.button === 2) { mouseAds = true; }
  });
  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseFire = false;
    else if (e.button === 2) mouseAds = false;
  });
  window.addEventListener('wheel', (e) => {
    if (state !== 'playing' || !player) return;
    const now = performance.now();
    if (now - lastShotTime < 140) return;
    lastShotTime = now;
    if (Math.abs(e.deltaY) > 2) player.nextWeapon(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
}

function bindTouch() {
  const joy = $('joy-zone'), base = $('joy-base'), knob = $('joy-knob'), look = $('look-zone');
  const R = 40;
  const updateJoy = (e) => {
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    touchState.joyX = dx / R; touchState.joyY = dy / R;
  };
  joy.addEventListener('pointerdown', (e) => {
    if (state !== 'playing') return;
    e.preventDefault(); touchState.joyId = e.pointerId; joy.setPointerCapture?.(e.pointerId); updateJoy(e);
  });
  joy.addEventListener('pointermove', (e) => { if (touchState.joyId === e.pointerId) { e.preventDefault(); updateJoy(e); } });
  const endJoy = (e) => {
    if (touchState.joyId !== e.pointerId) return;
    touchState.joyId = null; touchState.joyX = 0; touchState.joyY = 0;
    knob.style.transform = 'translate(-50%, -50%)';
  };
  joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);

  look.addEventListener('pointerdown', (e) => {
    if (state !== 'playing') return;
    e.preventDefault(); touchState.lookId = e.pointerId; touchState.lookX = e.clientX; touchState.lookY = e.clientY;
    look.setPointerCapture?.(e.pointerId);
  });
  look.addEventListener('pointermove', (e) => {
    if (touchState.lookId !== e.pointerId || state !== 'playing') return;
    e.preventDefault();
    const dx = e.clientX - touchState.lookX, dy = e.clientY - touchState.lookY;
    touchState.lookX = e.clientX; touchState.lookY = e.clientY;
    if (player.alive) player.look(dx * 1.9, dy * 1.9);
  });
  const endLook = (e) => { if (touchState.lookId === e.pointerId) touchState.lookId = null; };
  look.addEventListener('pointerup', endLook); look.addEventListener('pointercancel', endLook);

  const hold = (id, down, up) => {
    const el = $(id); if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('active'); down(e); });
    const end = (e) => { e.preventDefault(); el.classList.remove('active'); up?.(e); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('pointerleave', (e) => { if (e.buttons) end(e); });
  };
  hold('t-fire', () => { touchFire = true; player.onTriggerDown(); }, () => { touchFire = false; });
  $('t-aim').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); touchAim = !touchAim; $('t-aim').classList.toggle('active', touchAim); });
  hold('t-reload', () => player.startReload());
  hold('t-jump', () => { jumpQueued = true; });
  hold('t-crouch', () => { touchCrouch = !touchCrouch; $('t-crouch').classList.toggle('active', touchCrouch); });
  hold('t-switch', () => player.nextWeapon(1));
  hold('t-interact', () => triggerInteract());
  hold('t-pause', () => pauseGame());
}

// ───────────────────────── loop principal ─────────────────────────
let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastFrame) / 1000));
  lastFrame = now;
  time += dt;

  if (state === 'playing') {
    // sintetiza entrada
    input.touchX = touchState.joyX;
    input.touchY = -touchState.joyY;
    input.crouch = crouchHold || crouchToggle || touchCrouch;
    input.jump = jumpQueued;
    input.fire = mouseFire || touchFire;
    input.ads = mouseAds || touchAim;
    jumpQueued = false;

    player.update(dt, input, enemies);
    enemies.update(dt, player);
    updateMission(dt);
    effects.update(dt);
    updateEnvironment(dt, time);
    updateHUD(dt);

    if (audio) audio.update(dt, player.alive && player.health < 35);
    if (!player.alive && !mission.deathShown && player.deathT > 1.35) triggerDeathScreen();
  } else if (state === 'menu') {
    updateMenuCamera(time);
    effects.update(dt);
    updateEnvironment(dt, time);
  } else if (state === 'arsenal-menu') {
    updateMenuCamera(time);
    effects.update(dt * 0.4);
    updateEnvironment(dt * 0.4, time);
  } else if (state === 'dead' || state === 'victory') {
    effects.update(dt * 0.35);
    updateEnvironment(dt * 0.35, time);
  } else if (state === 'paused' || state === 'arsenal-pause') {
    // pausa congelada
  } else if (state === 'loading') {
    // aguardando boot
  }

  if (composer) composer.render();
}

// ───────────────────────── depuração / testes ─────────────────────────
window.__VEU__ = {
  get state() { return state; },
  get player() { return player; },
  get enemies() { return enemies; },
  get mission() { return mission; },
  get loadout() { return loadout; },
  get scene() { return scene; },
  get renderer() { return renderer; },
  startMission, pauseGame, resumeGame, showMenu, openArsenal, closeArsenal, collectCore, triggerVictory,
  teleport(x, z) { if (player) { player.x = x; player.z = z; } },
  takeCore(id) { const c = mission.cores.find(c => c.id === id); if (c) collectCore(c); },
  hurt(n) { player?.damage(n, player.x + 1, player.z); },
  killBoss() { if (enemies?.boss) enemies.damage(enemies.boss, 99999, { part: 'chest', dir: { x: 0, y: 0, z: 1 }, weapon: 'm16' }, { x: player.x, z: player.z }); },
  fire(ms = 140) { if (player) { mouseFire = true; player.onTriggerDown(); setTimeout(() => { mouseFire = false; }, ms); } },
};

boot().catch((err) => {
  console.error('[VÉU] falha na inicialização:', err);
  const t = document.getElementById('load-text');
  if (t) t.textContent = 'ERRO AO INICIAR: ' + (err?.message || err);
});
