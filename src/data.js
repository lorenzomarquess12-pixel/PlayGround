// ---------------------------------------------------------------------------
// GRIM BISTRO — tuning data, layout & content
// ---------------------------------------------------------------------------

export const INTERIOR = {
  minX: -22, maxX: 16, minZ: -18, maxZ: 8,
  floorY: 0.09,
}

export const STATIONS = {
  prep: {
    id: 'prep', title: 'PREP', name: 'Prep Block', sub: 'Dress the catch',
    x: 10, z: -11.5, ix: 10, iz: -9.6, radius: 2.55, accent: '#ff8a6b',
  },
  oven: {
    id: 'oven', title: 'OVEN', name: 'Brick Oven', sub: 'Low, slow, golden',
    x: 3.5, z: -16.3, ix: 3.5, iz: -13.4, radius: 2.65, accent: '#ffb35c',
  },
  spice: {
    id: 'spice', title: 'SPICE', name: 'Spice Bench', sub: 'A pinch of something',
    x: 12.6, z: -3.2, ix: 12.6, iz: -1.7, radius: 2.5, accent: '#7fe08a',
  },
  ledger: {
    id: 'ledger', title: 'LEDGER', name: "Manager's Desk", sub: 'Upgrades & arsenal',
    x: 12.6, z: 4.8, ix: 12.6, iz: 3.3, radius: 2.55, accent: '#7ff7e0',
  },
}

export const TABLES = [
  { id: 0, x: -17.0, z: -13.0, label: 'Table 1' },
  { id: 1, x: -8.6, z: -13.0, label: 'Table 2' },
  { id: 2, x: -17.0, z: -4.4, label: 'Table 3' },
  { id: 3, x: -8.6, z: -4.4, label: 'Table 4' },
  { id: 4, x: -17.0, z: 3.8, label: 'Table 5' },
  { id: 5, x: -8.6, z: 3.8, label: 'Table 6' },
]

export const CALLBOX = { x: 24.0, z: 10.6, tx: 24.0, tz: 12.1, radius: 1.85, callTime: 2.3 }
export const BOOTH = { x: 25.0, z: 4.8, guardX: 25.0, guardZ: 7.85 }
export const SPAWN = { x: -1.5, z: 6.2, facing: Math.PI }
export const DOOR = { x: -1.5, outZ: 10.25, inZ: 6.45 }

export const COOK_STATES = [
  { id: 'raw', label: 'Raw', color: '#f2b6b0', text: '#5a2323' },
  { id: 'rare', label: 'Rare', color: '#e8675f', text: '#3a0d10' },
  { id: 'golden', label: 'Golden', color: '#ffb04a', text: '#3b2100' },
  { id: 'charred', label: 'Charred', color: '#5a4a48', text: '#f3e6df' },
]
export const COOK_BY_ID = Object.fromEntries(COOK_STATES.map((c) => [c.id, c]))

export const SEASONINGS = [
  { id: 'salt', name: 'Ashen Salt', label: 'Ashen Salt', color: '#e4dccb', desc: 'Smoky, classic, faintly funereal.', unlock: null },
  { id: 'paprika', name: 'Hellfire Paprika', label: 'Hellfire Paprika', color: '#ff6a3d', desc: 'Smoulders all the way down.', unlock: null },
  { id: 'herbs', name: 'Grave Herbs', label: 'Grave Herbs', color: '#86d077', desc: 'Dug up this morning. Probably.', unlock: null },
  { id: 'truffle', name: 'Black Truffle Shavings', label: 'Black Truffle', color: '#8f7ad6', desc: 'Absurdly fancy. Unlocked by Spice Rack I.', unlock: 'spice', level: 1 },
  { id: 'ghost', name: 'Ghost Chili Glaze', label: 'Ghost Chili Glaze', color: '#61e7ff', desc: 'Haunts you twice. Unlocked by Spice Rack II.', unlock: 'spice', level: 2 },
]
export const SEASONING_BY_ID = Object.fromEntries(SEASONINGS.map((s) => [s.id, s]))

// ---------------------------------------------------------------------------
// Weapons — 7 total, six to purchase
// ---------------------------------------------------------------------------
export const WEAPONS = {
  cleaver: {
    id: 'cleaver', name: 'Rusty Cleaver', tag: 'Starter', cost: 0,
    damage: 1.0, cooldown: 0.44, range: 2.15, arc: 1.9, knockback: 2.6, noise: 4.5,
    blurb: 'Your inheritance. Still sharp enough to make a point.',
    stats: { Power: 2, Speed: 3, Reach: 2, Silence: 4 },
  },
  bat: {
    id: 'bat', name: 'Batter Up', tag: 'Blunt', cost: 95,
    damage: 1.35, cooldown: 0.62, range: 2.45, arc: 2.0, knockback: 6.2, noise: 6.5,
    blurb: 'A signed Louisville Slugger. The signature is now unreadable.',
    stats: { Power: 3, Speed: 2, Reach: 3, Silence: 3 },
  },
  prod: {
    id: 'prod', name: 'Cattle Prod', tag: 'Quiet', cost: 170,
    damage: 1.1, cooldown: 0.52, range: 2.3, arc: 1.25, knockback: 1.8, noise: 2.2, stun: 1.2,
    blurb: 'Low voltage, high drama. The quietest way to make someone flop.',
    stats: { Power: 2, Speed: 3, Reach: 3, Silence: 5 },
  },
  bonesaw: {
    id: 'bonesaw', name: 'Bone Saw', tag: 'Fast', cost: 240,
    damage: 1.45, cooldown: 0.36, range: 2.0, arc: 1.45, knockback: 2.8, noise: 5.0,
    blurb: 'A surgical instrument with a very relaxed bedside manner.',
    stats: { Power: 3, Speed: 4, Reach: 2, Silence: 4 },
  },
  axe: {
    id: 'axe', name: 'Fire Axe', tag: 'Heavy', cost: 340,
    damage: 2.15, cooldown: 0.82, range: 2.65, arc: 2.15, knockback: 4.8, noise: 9.5,
    blurb: 'Breaks the ice, the door, and most of the discourse.',
    stats: { Power: 5, Speed: 1, Reach: 4, Silence: 1 },
  },
  chainsaw: {
    id: 'chainsaw', name: 'Chainsaw', tag: 'Loud', cost: 590,
    damage: 0.86, cooldown: 0.17, range: 2.4, arc: 1.55, knockback: 1.4, noise: 14.5,
    blurb: 'Turns a quiet evening into a neighborhood event. Bring the dampener.',
    stats: { Power: 4, Speed: 4, Reach: 3, Silence: 0 },
  },
  golden: {
    id: 'golden', name: 'The Golden Cleaver', tag: 'Legend', cost: 1100,
    damage: 2.65, cooldown: 0.45, range: 2.75, arc: 2.25, knockback: 6.6, noise: 5.0,
    blurb: 'Solid gold. Terrible for cutting. Unbelievable for morale.',
    stats: { Power: 5, Speed: 3, Reach: 4, Silence: 4 },
  },
}
export const WEAPON_ORDER = ['cleaver', 'bat', 'prod', 'bonesaw', 'axe', 'chainsaw', 'golden']

// ---------------------------------------------------------------------------
// Upgrades
// ---------------------------------------------------------------------------
export const UPGRADES = {
  blades: {
    id: 'blades', name: 'Honed Steel', category: 'kitchen', max: 3, costs: [120, 260, 480],
    blurb: 'Sharper edge. +25% weapon damage per level.',
    effect: (lvl) => `Damage +${lvl * 25}%`,
    icon: 'blade',
  },
  oven: {
    id: 'oven', name: 'Brick Oven Repair', category: 'kitchen', max: 3, costs: [130, 280, 500],
    blurb: 'New firebricks and a bellows. Cooks 18% faster per level and widens the golden window.',
    effect: (lvl) => `Cook time −${Math.round((1 - Math.pow(0.82, lvl)) * 100)}%${lvl ? ' · wider golden window' : ''}`,
    icon: 'flame',
  },
  spice: {
    id: 'spice', name: 'Spice Rack', category: 'kitchen', max: 2, costs: [150, 340],
    blurb: 'Unlocks new seasonings at each level. Monsters tip 15% more per level.',
    effect: (lvl) => (lvl === 0 ? 'Unlock: Black Truffle Shavings' : lvl === 1 ? 'Unlock: Ghost Chili Glaze · tips +15%' : 'Tips +30%'),
    icon: 'spice',
  },
  yield: {
    id: 'yield', name: 'Prime Cuts', category: 'kitchen', max: 2, costs: [120, 280],
    blurb: 'Waste less, plate more. Prep is 30% faster per level and every dish pays 10% more.',
    effect: (lvl) => `Prep time −${lvl * 30}% · dish value +${lvl * 10}%`,
    icon: 'cleaver',
  },
  dining: {
    id: 'dining', name: 'Dining Room', category: 'dining', max: 2, costs: [200, 460],
    blurb: 'Unfurl the velvet ropes. Each level opens two more tables and raises all dish value by 15%.',
    effect: (lvl) => `${2 + lvl * 2} tables open · dish value +${lvl * 15}%`,
    icon: 'table',
  },
  radius: {
    id: 'radius', name: 'Wide Field Emitter', category: 'dampener', max: 2, costs: [160, 340],
    blurb: 'A bigger cone of silence around you. Screams and weapon noise inside the field are swallowed.',
    effect: (lvl) => `Field radius ${(6.5 + lvl * 3.2).toFixed(1)} m`,
    icon: 'wave',
  },
  battery: {
    id: 'battery', name: 'Deep Cell', category: 'dampener', max: 2, costs: [110, 240],
    blurb: 'More juice for your dampener. Recharges automatically while switched off.',
    effect: (lvl) => `Battery capacity ${100 + lvl * 60}`,
    icon: 'battery',
  },
}

export const UPGRADE_TABS = [
  { id: 'kitchen', label: 'Kitchen & Menu', ids: ['blades', 'oven', 'spice', 'yield'] },
  { id: 'dining', label: 'Dining Room', ids: ['dining'] },
  { id: 'dampener', label: 'Voice Dampener', ids: ['radius', 'battery'] },
]

// ---------------------------------------------------------------------------
// Monsters
// ---------------------------------------------------------------------------
export const SPECIES = [
  {
    id: 'gristle', name: 'Gristle', title: 'Swamp Gourmand', likes: { seasoning: 'paprika', cook: 'golden' },
    line: 'Mmm. Screams just like chicken.', payMult: 1.0, labelY: 3.2, scale: 1.02,
  },
  {
    id: 'umbra', name: 'Madame Umbra', title: 'Night Aristocrat', likes: { seasoning: 'herbs', cook: 'rare' },
    line: 'Raw, darling. Like my nerves.', payMult: 1.1, labelY: 3.85, scale: 1.08,
  },
  {
    id: 'bones', name: 'Bonejamin', title: 'Retired Actuary', likes: { seasoning: 'salt', cook: 'golden' },
    line: 'Compliments to the chef. He will never see the light of day.', payMult: 1.0, labelY: 3.45, scale: 1.0,
  },
  {
    id: 'maw', name: 'Mister Maw', title: 'Eldritch Food Critic', likes: { seasoning: 'truffle', cook: 'rare' },
    line: 'Adequate. I shall not devour the staff tonight.', payMult: 1.25, labelY: 3.35, scale: 1.05,
  },
  {
    id: 'glutton', name: 'The Glutton', title: 'Bottomless Regular', likes: { seasoning: 'ghost', cook: 'charred' },
    line: 'Cronch. More. Please. Cronch.', payMult: 1.2, labelY: 3.05, scale: 1.06,
  },
]

export const RAGDOLL_NAMES = [
  ['Barnaby', 'Retired Postman'], ['Mildred', 'Amateur Beekeeper'], ['Tobias', 'Night Librarian'],
  ['Sister Agnes', 'Choir Practice'], ['Old Man Wexler', 'Neighborhood Watch'], ['Hattie', 'Knitting Circle'],
  ['Gideon', 'Health Inspector'], ['Dot', 'Shift Supervisor'], ['Silas', 'Volunteer Fireman'],
  ['Clementine', 'Dog Walker'], ['Ruth', 'Bridge Partner'], ['Pim', 'Food Critic (Unlicensed)'],
  ['Bramble', 'Retired Witch'], ['Juniper', 'Notary Public'], ['Moss', 'Paperboy Emeritus'],
  ['Wick', 'Candle Merchant'], ['Prudence', 'Town Crier'], ['Gerald', 'Just Passing Through'],
  ['Constance', 'Snoop'], ['Edith', 'Busybody at Large'],
]

export const IDLE_BARKS = [
  'Lovely evening for it.', 'Is that… rosemary?', 'I smell copper.', 'I heard a scream. Probably the wind.',
  'They say the bistro changed hands.', 'I am keeping an eye on that chef.', 'Awfully damp tonight.',
  'Has anyone seen Gerald?', 'I never liked this street.', 'Smells like dinner. Or a warning.',
  'I should call my mother.', 'You look familiar. From a poster.', 'The rain is good for the garden.',
]

export const CALM_ALERTS = {
  quiet: { label: 'THE STREET IS QUIET', color: '#73e2c4', detail: 'Keep it that way.' },
  suspicious: { label: 'SOMEONE HEARD THAT', color: '#ffcf6b', detail: 'They are looking around.' },
  calling: { label: '911 CALL IN PROGRESS', color: '#ff855c', detail: 'Stop the caller!' },
  dispatched: { label: 'CALL CONNECTED — SECURITY EN ROUTE', color: '#ff5f68', detail: 'Police are on their way.' },
  pursuit: { label: 'EVADE THE NIGHT WATCH', color: '#ff4d63', detail: 'Do not get grabbed.' },
}

export const TUTORIAL = [
  { id: 'knock', title: 'Find a ragdoll on the street', hint: 'Aim with the mouse, click or SPACE to swing. Three good hits knocks one over.', check: (g) => g.stats.knockouts >= 1 },
  { id: 'pickup', title: 'Carry the ragdoll to the Prep Block', hint: 'Press E to pick up, then E again at the PREP station.', check: (g) => g.stats.prepped >= 1 },
  { id: 'cook', title: 'Cook raw cuts in the Brick Oven', hint: 'Load the oven, wait for GOLDEN, then press E to take the roast.', check: (g) => g.stats.cooked >= 1 },
  { id: 'season', title: 'Season at the Spice Bench', hint: 'Choose the rub the monster is asking for. Their order floats above the table.', check: (g) => g.stats.seasoned >= 1 },
  { id: 'serve', title: 'Serve a monster its order', hint: 'Carry the finished dish to a table and press E. Match cook and seasoning for a PERFECT tip.', check: (g) => g.stats.served >= 1 },
  { id: 'dampener', title: 'Try the Voice Dampener', hint: 'Press Q to mute screams near you. Witnesses who SEE you still reach for the phone.', check: (g) => g.stats.dampenerOn >= 1 },
  { id: 'ledger', title: 'Open the Ledger and buy an upgrade', hint: 'Click the LEDGER button or walk to the Manager’s Desk. New weapons are in the Arsenal tab.', check: (g) => g.stats.purchases >= 1 },
  { id: 'serve3', title: 'Serve 3 dishes and build your empire', hint: 'Combo up PERFECT dishes, expand the dining room, and keep three strikes off your licence.', check: (g) => g.stats.served >= 3 },
]

export const NIGHT_MINUTES_START = 23 * 60 // 11:00 PM
export const NIGHT_MINUTES_END = 28 * 60 // 4:00 AM
export const NIGHT_LENGTH_SECONDS = 300

export const RADIO_LINES = [
  'LOWER GRIMSBY — Police remind residents that screaming is “not automatically a crime.”',
  'WEATHER — Rain, fog, and a 90% chance of sirens. Bring a coat.',
  'LOCAL — Grim Bistro denies rumours that the special is “anyone who asks.”',
  'TRAFFIC — One lane closed on Mews Road while a van idles suspiciously.',
  'COMMUNITY — Neighborhood watch seeks volunteers with strong stomachs.',
  'CLASSIFIEDS — Lost: one husband, last seen near the bistro. Reward: leftovers.',
]

export const GAZETTE_HEADLINES = {
  great: ['BISTRO BOOMS!', 'MONSTERS QUEUE ROUND THE BLOCK', 'CITY’S FINEST TOO FULL TO CARE'],
  ok: ['A QUIET NIGHT, MOSTLY', 'BISTRO BREAKS EVEN, BREAKS FEW LAWS', 'POLICE “LOOKING INTO” COMPLAINTS'],
  rough: ['SIRENS SPOIL THE SOUFFLÉ', 'BISTRO FINED; RAGDOLLS UNIMPRESSED', 'NIGHT WATCH RUINS EVERYTHING AGAIN'],
}

export const TITLE_TIPS = [
  'Witnesses run for the red CALL BOX. Stop them before the dial tone.',
  'The dampener mutes screams, not eyeballs. Work out of sight.',
  'A perfect dish needs the right cook AND the right seasoning.',
  'Each night ends at 4:00 AM. Upgrades and cash carry over.',
  'Third strike and the health board seizes the bistro.',
]
