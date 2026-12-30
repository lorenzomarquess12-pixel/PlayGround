// VÉU // PROTOCOLO CARNIÇAL — dados de armas, inimigos e balanceamento

export const CATEGORIES = {
  all:     { label: 'TODAS',          short: 'TODAS' },
  ar:      { label: 'FUZIS',          short: 'FUZIL' },
  smg:     { label: 'SUBMETRALHADORAS', short: 'SMG' },
  shotgun: { label: 'ESPINGARDAS',    short: 'SHOTGUN' },
  sniper:  { label: 'SNIPERS',        short: 'SNIPER' },
  pistol:  { label: 'PISTOLAS',       short: 'PISTOLA' },
  heavy:   { label: 'PESADAS',        short: 'PESADA' },
  special: { label: 'ESPECIAIS',      short: 'ESPECIAL' },
};

const G = (id, name, cls, cal, stats, model, extra = {}) => ({
  id, name, cls, cal, ...stats, ...extra, model
});

// 30 armas. Cada modelo tem silhueta, ferrolho, carregador, coronha e mira próprios.
export const WEAPONS = [
  // ─────────────────────────── FUZIS (8) ───────────────────────────
  G('m16', 'M16A4 Relíquia', 'ar', '5.56×45mm',
    { dmg: 34, rpm: 760, mag: 30, reserve: 210, reload: 2.15, spread: 1.05, recoil: 0.016, zoom: 46, mode: 'auto', sfx: 'rifle', desc: 'O fuzil que saiu das mãos erradas. Confiável, cirúrgico e letal em rajadas curtas.' },
    { len: .46, h: .16, w: .068, recv: 'black', accent: 'polymer', barrel: .58, br: .021, handguard: 'm16', stock: 'm16', mag: 'stanag', railTop: 'carry', muzzle: 'flash', guardColor: 'steel' }),
  G('ak47', 'AK-47 Foice', 'ar', '7.62×39mm',
    { dmg: 46, rpm: 600, mag: 30, reserve: 180, reload: 2.35, spread: 1.55, recoil: 0.027, zoom: 48, mode: 'auto', sfx: 'rifle_heavy', desc: 'Madeira, aço e pólvora bruta. Cada disparo arranca pedaços.' },
    { len: .48, h: .16, w: .072, recv: 'gunmetal', accent: 'wood', barrel: .55, br: .023, handguard: 'wood', stock: 'wood', mag: 'ak', railTop: 'iron', muzzle: 'brake', gasTube: true }),
  G('ak74', 'AK-74 Rubro', 'ar', '5.45×39mm',
    { dmg: 34, rpm: 660, mag: 30, reserve: 210, reload: 2.25, spread: 1.25, recoil: 0.019, zoom: 47, mode: 'auto', sfx: 'rifle', desc: 'O irmão mais frio do AK. Coronha de polímero, carregador cor de sangue seco.' },
    { len: .46, h: .155, w: .07, recv: 'black', accent: 'plum', barrel: .55, br: .02, handguard: 'ribbed', stock: 'modern', mag: 'ak74', railTop: 'rail', muzzle: 'bigbrake', gasTube: true }),
  G('scar', 'SCAR-H Predador', 'ar', '7.62×51mm',
    { dmg: 50, rpm: 540, mag: 20, reserve: 160, reload: 2.55, spread: 1.2, recoil: 0.03, zoom: 43, mode: 'auto', sfx: 'rifle_heavy', desc: 'Areia e aço. Projetada para caçar coisas que não deveriam existir.' },
    { len: .5, h: .17, w: .074, recv: 'tan', accent: 'tan', barrel: .5, br: .024, handguard: 'vent', stock: 'modern', mag: 'box', railTop: 'reddot', muzzle: 'brake' }),
  G('m4', 'M4A1 Sombra', 'ar', '5.56×45mm',
    { dmg: 30, rpm: 820, mag: 30, reserve: 240, reload: 1.95, spread: 1.0, recoil: 0.014, zoom: 46, mode: 'auto', sfx: 'rifle_supp', suppress: true, desc: 'Cadência alta e supressor experimental. Os corredores vão sussurrar de volta.' },
    { len: .42, h: .155, w: .068, recv: 'black', accent: 'polymer', barrel: .34, br: .019, handguard: 'short', stock: 'modern', mag: 'stanag', railTop: 'reddot', muzzle: 'suppressor' }),
  G('g36', 'G36C Névoa', 'ar', '5.56×45mm',
    { dmg: 28, rpm: 760, mag: 30, reserve: 240, reload: 1.9, spread: 0.95, recoil: 0.013, zoom: 46, mode: 'auto', sfx: 'rifle', desc: 'Polímero tático e mira integrada. Leve como névoa, rápida como um estalo.' },
    { len: .4, h: .17, w: .07, recv: 'polymer', accent: 'polymer', barrel: .25, br: .019, handguard: 'vent', stock: 'skeleton', mag: 'stanag', railTop: 'acog', muzzle: 'flash' }),
  G('famas', 'FAMAS Trovão', 'ar', '5.56×45mm',
    { dmg: 30, rpm: 900, mag: 25, reserve: 225, reload: 2.1, spread: 1.15, recoil: 0.016, zoom: 47, mode: 'burst', sfx: 'rifle', desc: 'Bullpup francês com alma de metralhadora. Rajadas que rasgam o silêncio.' },
    { len: .56, h: .16, w: .068, recv: 'gunmetal', accent: 'polymer', barrel: .3, br: .019, handguard: 'short', stock: 'bullpup', mag: 'short', railTop: 'carry', muzzle: 'flash', bullpup: true, gripX: .18 }),
  G('aug', 'AUG A3 Vigília', 'ar', '5.56×45mm',
    { dmg: 32, rpm: 700, mag: 30, reserve: 210, reload: 2.05, spread: 0.9, recoil: 0.015, zoom: 42, mode: 'auto', sfx: 'rifle', desc: 'Compacto, oliva e mortal. A mira óptica transforma cada corredor em uma linha reta.' },
    { len: .5, h: .16, w: .066, recv: 'olive', accent: 'olive', barrel: .38, br: .02, handguard: 'short', stock: 'bullpup', mag: 'stanag', railTop: 'scope', muzzle: 'brake', bullpup: true, gripX: .18 }),

  // ─────────────────────────── SMGs (5) ───────────────────────────
  G('mp5', 'MP5SD Sussurro', 'smg', '9×19mm',
    { dmg: 21, rpm: 800, mag: 30, reserve: 270, reload: 1.8, spread: 1.25, recoil: 0.011, zoom: 50, mode: 'auto', sfx: 'smg_supp', suppress: true, desc: 'O silêncio transformado em arma. Perfeita para apagar sentinelas sem acordar o resto.' },
    { len: .36, h: .14, w: .062, recv: 'black', accent: 'polymer', barrel: .28, br: .018, handguard: 'tube', stock: 'skeleton', mag: 'smg', railTop: 'reddot', muzzle: 'suppressor' }),
  G('uzi', 'Uzi Enxame', 'smg', '9×19mm',
    { dmg: 17, rpm: 950, mag: 32, reserve: 288, reload: 1.55, spread: 1.9, recoil: 0.014, zoom: 54, mode: 'auto', sfx: 'smg', desc: 'Pequena, brutal e barulhenta. Um enxame de balas em segundos.' },
    { len: .28, h: .15, w: .066, recv: 'gunmetal', accent: 'black', barrel: .12, br: .018, handguard: 'none', stock: 'none', mag: 'grip', railTop: 'iron', muzzle: 'flash', gripX: -.05 }),
  G('p90', 'P90 Colmeia', 'smg', '5.7×28mm',
    { dmg: 19, rpm: 900, mag: 50, reserve: 300, reload: 2.3, spread: 1.35, recoil: 0.012, zoom: 48, mode: 'auto', sfx: 'smg', desc: 'Cinquenta abelhas por carregador. Disparo contínuo e penetração de colmeia.' },
    { len: .48, h: .17, w: .07, recv: 'polymer', accent: 'polymer', barrel: .16, br: .018, handguard: 'none', stock: 'thumbhole', mag: 'p90', railTop: 'reddot', muzzle: 'flash', bullpup: true, gripX: .1, p90: true }),
  G('vector', 'Vector Víbora', 'smg', '.45 ACP',
    { dmg: 25, rpm: 1100, mag: 25, reserve: 250, reload: 2.0, spread: 1.3, recoil: 0.012, zoom: 48, mode: 'auto', sfx: 'smg_heavy', desc: 'Cadência absurda com recuo de brisa. A Víbora morde antes de você piscar.' },
    { len: .38, h: .16, w: .068, recv: 'tan', accent: 'black', barrel: .18, br: .02, handguard: 'short', stock: 'skeleton', mag: 'smg_ext', railTop: 'reddot', muzzle: 'brake', foregrip: true }),
  G('mac10', 'MAC-10 Cerramente', 'smg', '.45 ACP',
    { dmg: 23, rpm: 1000, mag: 30, reserve: 270, reload: 1.65, spread: 2.3, recoil: 0.018, zoom: 55, mode: 'auto', sfx: 'smg_heavy', desc: 'Uma caixa de correio que cospe chumbo. Não serve para mirar: serve para fechar corredores.' },
    { len: .27, h: .16, w: .07, recv: 'gunmetal', accent: 'black', barrel: .11, br: .02, handguard: 'none', stock: 'none', mag: 'grip', railTop: 'iron', muzzle: 'flash', gripX: -.04, strap: true }),

  // ─────────────────────────── ESPINGARDAS (4) ───────────────────────────
  G('rem870', 'Remington 870 Coveiro', 'shotgun', 'calibre 12',
    { dmg: 15, pellets: 9, rpm: 68, mag: 6, reserve: 48, reload: 2.9, spread: 4.2, recoil: 0.05, zoom: 56, mode: 'pump', sfx: 'shotgun', desc: 'Ampola de madeira, cano longo e nove bagos de chumbo. O Coveiro enterra o que encontra.' },
    { len: .42, h: .15, w: .066, recv: 'gunmetal', accent: 'wood', barrel: .66, br: .028, handguard: 'wood', stock: 'wood', mag: 'tube', railTop: 'iron', muzzle: 'none', pump: true, pumpLen: .26, tube: true }),
  G('spas', 'SPAS-12 Carniceiro', 'shotgun', 'calibre 12',
    { dmg: 14, pellets: 9, rpm: 92, mag: 8, reserve: 56, reload: 3.2, spread: 3.9, recoil: 0.045, zoom: 55, mode: 'pump', sfx: 'shotgun', desc: 'Semiautomática com escudo térmico e coronha em gancho. Feita para carne que se move.' },
    { len: .44, h: .16, w: .07, recv: 'black', accent: 'gunmetal', barrel: .55, br: .028, handguard: 'vent', stock: 'skeleton', mag: 'tube', railTop: 'iron', muzzle: 'none', pump: true, pumpLen: .22, tube: true, heatshield: true }),
  G('aa12', 'AA-12 Triturador', 'shotgun', 'calibre 12',
    { dmg: 11, pellets: 8, rpm: 300, mag: 8, reserve: 64, reload: 3.4, spread: 4.6, recoil: 0.036, zoom: 55, mode: 'auto', sfx: 'shotgun_auto', desc: 'Oito cartuchos, oito vezes por segundo. Não há abrigo que aguente o Triturador.' },
    { len: .5, h: .19, w: .08, recv: 'gunmetal', accent: 'polymer', barrel: .32, br: .03, handguard: 'vent', stock: 'modern', mag: 'drum', railTop: 'reddot', muzzle: 'brake', foregrip: true }),
  G('moss500', 'Mossberg 500 Juiz', 'shotgun', 'calibre 12',
    { dmg: 16, pellets: 9, rpm: 72, mag: 6, reserve: 48, reload: 2.8, spread: 4.5, recoil: 0.055, zoom: 57, mode: 'pump', sfx: 'shotgun', desc: 'Cano curto, punho tático e bocarra. O Juiz sentencia à queima-roupa.' },
    { len: .36, h: .15, w: .068, recv: 'black', accent: 'black', barrel: .36, br: .03, handguard: 'ribbed', stock: 'pistolgrip', mag: 'tube', railTop: 'iron', muzzle: 'none', pump: true, pumpLen: .22, tube: true }),

  // ─────────────────────────── SNIPERS (4) ───────────────────────────
  G('awp', 'AWP Longo Inverno', 'sniper', '.338 Lapua',
    { dmg: 195, rpm: 44, mag: 5, reserve: 35, reload: 3.0, spread: 0.3, recoil: 0.075, zoom: 19, mode: 'bolt', sfx: 'sniper', scope: true, desc: 'Um disparo, um inverno inteiro. A bala atravessa o crânio e o que estiver atrás.' },
    { len: .5, h: .16, w: .07, recv: 'olive', accent: 'olive', barrel: .72, br: .024, handguard: 'short', stock: 'sniper', mag: 'short', railTop: 'scope', muzzle: 'brake', bipod: true, scopeLarge: true }),
  G('barrett', 'Barrett M82 Apocalipse', 'sniper', '.50 BMG',
    { dmg: 330, rpm: 52, mag: 10, reserve: 40, reload: 3.5, spread: 0.42, recoil: 0.09, zoom: 19, mode: 'semi', sfx: 'sniper_heavy', scope: true, pierce: 2, desc: 'Antimatéria em forma de fuzil. O recuo reescreve o seu ombro; o projétil reescreve a sala.' },
    { len: .58, h: .19, w: .08, recv: 'tan', accent: 'black', barrel: .84, br: .032, handguard: 'short', stock: 'sniper', mag: 'box', railTop: 'scope', muzzle: 'bigbrake', bipod: true, scopeLarge: true, carryHandleSmall: true }),
  G('svd', 'SVD Olho de Águia', 'sniper', '7.62×54mmR',
    { dmg: 96, rpm: 170, mag: 10, reserve: 60, reload: 2.7, spread: 0.55, recoil: 0.04, zoom: 24, mode: 'semi', sfx: 'sniper', scope: true, desc: 'Semiautomático, madeira e paciência. O Olho de Águia acompanha o alvo até o último suspiro.' },
    { len: .52, h: .16, w: .07, recv: 'gunmetal', accent: 'wood', barrel: .66, br: .024, handguard: 'wood', stock: 'sniper_wood', mag: 'ak74', railTop: 'pso', muzzle: 'brake', scopeLarge: true }),
  G('kar98', 'Kar98k Herança', 'sniper', '7.92×57mm',
    { dmg: 155, rpm: 40, mag: 5, reserve: 35, reload: 3.1, spread: 0.36, recoil: 0.065, zoom: 21, mode: 'bolt', sfx: 'sniper', scope: true, desc: 'Uma herança de guerra com luneta antiga. Ferrolho lento, execução eterna.' },
    { len: .5, h: .15, w: .068, recv: 'steel_dark', accent: 'wood', barrel: .66, br: .022, handguard: 'wood', stock: 'wood_full', mag: 'internal', railTop: 'scope_old', muzzle: 'none', scopeLarge: true, boltHandle: true }),

  // ─────────────────────────── PISTOLAS (4) ───────────────────────────
  G('deagle', 'Desert Eagle Besta', 'pistol', '.50 AE',
    { dmg: 68, rpm: 220, mag: 7, reserve: 49, reload: 1.65, spread: 1.5, recoil: 0.038, zoom: 56, mode: 'semi', sfx: 'pistol_heavy', pistol: true, desc: 'Meio quilo de aço cromado. Cada tiro soa como uma sentença.' },
    { len: .34, h: .12, w: .052, recv: 'chrome', accent: 'black', barrel: .08, br: .018, mag: 'pistol', railTop: 'rail', muzzle: 'none', pistol: true, slide: 'deagle' }),
  G('glock18', 'Glock 18 Zumbido', 'pistol', '9×19mm',
    { dmg: 18, rpm: 1100, mag: 19, reserve: 133, reload: 1.45, spread: 1.8, recoil: 0.013, zoom: 58, mode: 'auto', sfx: 'pistol', pistol: true, desc: 'Uma pistola que esqueceu que é pistola. Segure o gatilho e ouça o zumbido.' },
    { len: .27, h: .105, w: .046, recv: 'polymer', accent: 'polymer', barrel: .04, br: .015, mag: 'pistol_ext', railTop: 'iron', muzzle: 'none', pistol: true, slide: 'box' }),
  G('m1911', '1911 Confissão', 'pistol', '.45 ACP',
    { dmg: 44, rpm: 280, mag: 7, reserve: 56, reload: 1.55, spread: 1.15, recoil: 0.026, zoom: 56, mode: 'semi', sfx: 'pistol_heavy', pistol: true, desc: 'Aço fosco e empunhadura de madeira. Um clássico que nunca precisou pedir desculpas.' },
    { len: .29, h: .105, w: .046, recv: 'steel_dark', accent: 'wood_grip', barrel: .045, br: .014, mag: 'pistol', railTop: 'iron', muzzle: 'none', pistol: true, slide: 'round' }),
  G('revolver', '.357 Cânone', 'pistol', '.357 Magnum',
    { dmg: 84, rpm: 130, mag: 6, reserve: 42, reload: 2.25, spread: 1.2, recoil: 0.05, zoom: 55, mode: 'semi', sfx: 'pistol_heavy', pistol: true, desc: 'Tambor de seis tiros e um cano que parece um canhão. Poucos alvos precisam de um segundo.' },
    { len: .3, h: .11, w: .05, recv: 'chrome', accent: 'wood_grip', barrel: .24, br: .02, mag: 'revolver', railTop: 'iron', muzzle: 'revolver', pistol: true, cylinder: true }),

  // ─────────────────────────── PESADAS (3) ───────────────────────────
  G('m249', 'M249 Dilúvio', 'heavy', '5.56×45mm',
    { dmg: 31, rpm: 820, mag: 100, reserve: 300, reload: 4.6, spread: 2.1, recoil: 0.021, zoom: 48, mode: 'auto', sfx: 'lmg', desc: 'Cem balas antes de recarregar. O Dilúvio transforma qualquer corredor em história.' },
    { len: .54, h: .19, w: .082, recv: 'gunmetal', accent: 'olive', barrel: .62, br: .026, handguard: 'vent', stock: 'modern', mag: 'belt', railTop: 'reddot', muzzle: 'brake', bipod: true, carryHandleSmall: true }),
  G('minigun', 'Minigun Moinho', 'heavy', '7.62×51mm',
    { dmg: 27, rpm: 1500, mag: 300, reserve: 600, reload: 5.2, spread: 2.8, recoil: 0.018, zoom: 52, mode: 'spin', sfx: 'minigun', spinup: true, desc: 'Seis canos girando. O Moinho não deixa sobreviventes, apenas sangue e ouvidos zumbindo.' },
    { len: .52, h: .24, w: .15, recv: 'gunmetal', accent: 'black', barrel: .62, br: .032, handguard: 'none', stock: 'none', mag: 'ammo_box', railTop: 'none', muzzle: 'minigun', minigun: true, gripX: -.08 }),
  G('rpg', 'RPG-7 Juízo Final', 'heavy', 'OG-7V 40mm',
    { dmg: 520, rpm: 36, mag: 1, reserve: 9, reload: 3.6, spread: 0.9, recoil: 0.11, zoom: 50, mode: 'rocket', sfx: 'rocket', explosive: 8.5, rocket: true, desc: 'Uma ogiva, uma lição. O Juízo Final apaga grupos inteiros de aberrações.' },
    { len: .95, h: .085, w: .085, recv: 'olive', accent: 'wood', barrel: .14, br: .058, handguard: 'wood', stock: 'none', mag: 'none', railTop: 'scope_small', muzzle: 'rocket', rpg: true, gripX: .05 }),

  // ─────────────────────────── ESPECIAIS (2) ───────────────────────────
  G('flamethrower', 'Lança-chamas Inferno', 'special', 'Combustível gel',
    { dmg: 15, rpm: 900, mag: 140, reserve: 280, reload: 3.8, spread: 0.4, recoil: 0.004, zoom: 58, mode: 'flame', sfx: 'flame', flame: true, desc: 'Um jato de fogo que gruda na carne. O Inferno limpa salas e deixa só cinzas e ossos.' },
    { len: .44, h: .16, w: .09, recv: 'red_metal', accent: 'gunmetal', barrel: .26, br: .026, handguard: 'tube', stock: 'none', mag: 'none', railTop: 'none', muzzle: 'nozzle', flame: true, gripX: -.06, tanks: true }),
  G('railgun', 'Railgun X-77 Deicida', 'special', 'Plasma ferroviário',
    { dmg: 280, rpm: 58, mag: 5, reserve: 25, reload: 3.4, spread: 0.18, recoil: 0.085, zoom: 22, mode: 'rail', sfx: 'rail', pierce: 5, scope: true, rail: true, desc: 'Prototype da VÉU que nunca deveria ter saído do cofre. Atravessa paredes, carne e osso.' },
    { len: .72, h: .2, w: .09, recv: 'black', accent: 'gunmetal', barrel: .72, br: .02, handguard: 'rail', stock: 'skeleton', mag: 'battery', railTop: 'scope', muzzle: 'coil', rail: true, scopeLarge: true, clip: true }),
];

// Seis slots iniciais — todos os 30 podem ser equipados no Arsenal.
export const DEFAULT_LOADOUT = ['m16', 'mp5', 'rem870', 'awp', 'deagle', 'rpg'];

export function getWeapon(id) {
  return WEAPONS.find(w => w.id === id) || WEAPONS[0];
}

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

// ─────────────────────────── INIMIGOS ───────────────────────────
export const ENEMY_TYPES = {
  soldier: {
    name: 'Sentinela VÉU', kind: 'soldier', health: 110, speed: 3.3, radius: .48,
    sight: 17, fov: 0.72, damage: 9, fireRate: 1.15, burst: 3, aimSkill: .58,
    score: 150, color: 0x2e3531, accent: 0x9a2a24, height: 1.82, xp: 15,
  },
  heavy: {
    name: 'Pesado VÉU', kind: 'soldier', health: 290, speed: 2.45, radius: .58,
    sight: 18, fov: 0.76, damage: 11, fireRate: .82, burst: 6, aimSkill: .48,
    score: 350, color: 0x23282b, accent: 0xb3342a, height: 2.02, heavy: true, xp: 40,
  },
  crawler: {
    name: 'Rastejante', kind: 'abomination', variant: 'crawler', health: 68, speed: 5.6, radius: .55,
    sight: 13, fov: 1.4, damage: 10, attackRate: .85, score: 120, flesh: 0xbfa391, height: 1.0, xp: 12,
  },
  mutant: {
    name: 'Mutante', kind: 'abomination', variant: 'mutant', health: 155, speed: 3.7, radius: .66,
    sight: 16, fov: 1.35, damage: 19, attackRate: 1.05, score: 200, flesh: 0xb59a88, height: 2.05, xp: 20,
  },
  brute: {
    name: 'Bruto Carniceiro', kind: 'abomination', variant: 'brute', health: 520, speed: 2.65, radius: 1.0,
    sight: 17, fov: 1.35, damage: 34, attackRate: 1.45, score: 500, flesh: 0x9e7d6c, height: 2.75, xp: 60,
  },
  boss: {
    name: 'CARNIÇAL', kind: 'abomination', variant: 'boss', health: 2400, speed: 2.9, radius: 1.65,
    sight: 60, fov: 2, damage: 34, attackRate: 1.5, score: 3000, flesh: 0x917467, height: 4.6, xp: 300,
  },
};

// Posições iniciais. [tipo, x, z, yaw, modo, pontos de patrulha opcionais]
export const SPAWNS = [
  // Pátio externo
  ['soldier', -5.4, 22.8, 0, 'patrol', [[-5.4, 22.8], [-8.5, 27.0]]],
  ['soldier', 5.6, 22.6, 0, 'guard'],
  ['soldier', 13.0, 33.0, Math.PI * .5, 'patrol', [[13.0, 33.0], [15.2, 26.0]]],
  ['crawler', -13.6, 40.6, 1.2, 'feed'],
  ['crawler', 14.2, 27.6, -1.0, 'roam', [[14.2, 27.6], [16.0, 31.0]]],
  // Átrio
  ['soldier', -8.2, 11.2, 0, 'guard'],
  ['soldier', 8.2, 10.8, .2, 'patrol', [[8.2, 10.8], [4.5, 7.5]]],
  // Laboratório
  ['mutant', -15.4, 5.6, 1.7, 'roam'],
  ['soldier', -11.6, -2.0, Math.PI, 'patrol', [[-11.6, -2.0], [-11.6, 3.4]]],
  ['mutant', 15.2, -1.8, -1.5, 'feed'],
  ['soldier', 11.4, 1.2, Math.PI * .9, 'guard'],
  ['crawler', -4.2, -7.2, 2.3, 'roam', [[-4.2, -7.2], [2.0, -7.8]]],
  ['soldier', 1.5, -9.8, Math.PI, 'patrol', [[1.5, -9.8], [7.0, -9.8]]],
  // Contenção
  ['mutant', -12.0, -17.8, .2, 'roam'],
  ['soldier', 7.6, -17.4, Math.PI, 'guard'],
  ['brute', 11.4, -22.6, -2.4, 'roam'],
  ['soldier', -1.8, -21.8, Math.PI, 'patrol', [[-1.8, -21.8], [2.0, -21.8]], 'heavy'],
  ['mutant', -8.6, -33.2, .7, 'roam'],
  ['crawler', 9.2, -34.4, -0.7, 'roam'],
];

export const CORES = [
  { id: 'core-a', name: 'Núcleo Alfa', pos: [-16.0, -6.6], zone: 'LABORATÓRIO A' },
  { id: 'core-b', name: 'Núcleo Beta', pos: [16.0, -6.9], zone: 'LABORATÓRIO B' },
  { id: 'core-c', name: 'Núcleo Ômega', pos: [0.0, -26.2], zone: 'CONTENÇÃO' },
];

export const GAME = {
  playerStart: [0.6, 45.3],
  playerHealth: 100,
  playerArmor: 75,
  extraction: [0, 48.0],
  bossSpawn: [0, -36.0],
};
