// Enemies, bosses, levels, shop and the saved progress on this phone.
export const KINDS = {
  grunt:   { hp: 55,  speed: 2.7, reach: 1.45, dmg: 11, windup: .55, rest: .9,  weapon: 'bat', style: 'grunt' },
  shadow:  { hp: 45,  speed: 4.0, reach: 1.3,  dmg: 10, windup: .38, rest: .7,  weapon: 'blade', style: 'shadow', evade: .25 },
  brute:   { hp: 170, speed: 1.9, reach: 1.9,  dmg: 24, windup: .85, rest: 1.1, weapon: 'hammer', style: 'brute', heavy: true },
  shield:  { hp: 80,  speed: 2.2, reach: 1.4,  dmg: 12, windup: .6,  rest: 1,   weapon: 'bat', style: 'shield', shield: true },
  thrower: { hp: 40,  speed: 2.6, reach: 7,    dmg: 12, windup: .75, rest: 2.1, style: 'thrower', ranged: 'bottle', keep: 5 },
  bomber:  { hp: 35,  speed: 3.7, reach: 1.3,  dmg: 24, windup: .95, rest: 1,   style: 'bomber', bomb: true },
  archer:  { hp: 40,  speed: 2.4, reach: 11,   dmg: 13, windup: .95, rest: 2.3, weapon: 'bow', style: 'archer', ranged: 'arrow', keep: 6.5 },
  friend:  { hp: 160, speed: 0, style: 'friend' },
  ninja:   { hp: 55,  speed: 4.3, reach: 1.35, dmg: 14, windup: .42, rest: .9,  weapon: 'blade', style: 'ninja', vanish: true },
  guard:   { hp: 150, speed: 1.8, reach: 1.5,  dmg: 17, windup: .7,  rest: 1.1, weapon: 'bat', style: 'guard', shield: true, plates: 2, heavy: true },
  dog:     { hp: 38,  speed: 5.0, reach: 2.2,  dmg: 11, windup: .5,  rest: 1.2, style: 'dog', body: 'dog', lunge: true },
  gunner:  { hp: 45,  speed: 2.3, reach: 11,   dmg: 18, windup: 1.3, rest: 2.6, style: 'gunner', ranged: 'laser', keep: 6 },
  drone:   { hp: 34,  speed: 2.8, reach: 9,    dmg: 9,  windup: .9,  rest: 2.2, style: 'drone', body: 'drone', ranged: 'bolt', keep: 3.5, fly: true },
};
// One big one per level. moves: slam (ground wave), charge, lob (bombs), bottles, arrows, call (helpers), dash, spin, blink, shield
const boss = (name, hp, body, joint, eye, size, t, weapon, moves, extra = {}) => ({ boss: true, heavy: true, name, hp, speed: 2.5, reach: 2.1, dmg: 22, windup: .8, rest: .9, weapon, moves, style: 'brute', look: { body, joint, eye, size, t, pads: true, ...extra }, ...(extra.speed ? { speed: extra.speed } : {}) });
export const BOSSES = [
  boss('BIG TUNDE',      220, 0x8d6a4a, 0x3a2616, 0xffffff, 1.22, 1.6, 'bat',    ['slam']),
  boss('THE BUTCHER',    260, 0x9fb4c4, 0x2c3b47, 0xffd21f, 1.28, 1.55, 'blade',  ['charge']),
  boss('OIL DRUM',       300, 0xd8872a, 0x4a2a08, 0x111111, 1.3,  2.0,  'hammer', ['lob']),
  boss('THE FOREMAN',    360, 0xe0b22c, 0x3b3b44, 0xffffff, 1.35, 1.75, 'hammer', ['shield', 'slam'], { horns: false }),
  boss('NEEDLE',         270, 0x2fb7b0, 0x0d3b39, 0xffffff, 1.2,  1.0,  'blade',  ['dash', 'bottles'], { pads: false, speed: 3.6 }),
  boss('IRON MAMA',      400, 0xb0567d, 0x451a2e, 0xffe27a, 1.34, 1.9,  'bat',    ['spin', 'call']),
  boss('THE LOOKOUT',    330, 0x6f8f46, 0x25341a, 0xffffff, 1.25, 1.3,  'bow',    ['arrows', 'dash'], { speed: 3.2 }),
  boss('TWIN BLADES',    430, 0x7a3cf0, 0x1d0f45, 0x57f0ff, 1.25, 1.05, 'blade',  ['dash', 'spin'], { speed: 3.8 }),
  boss('FURNACE',        480, 0x34343e, 0xff6a20, 0xff6a20, 1.42, 1.9,  'hammer', ['slam', 'lob'], { horns: true }),
  boss('THE CONDUCTOR',  450, 0x2b4f8f, 0x101c38, 0xffd21f, 1.32, 1.6,  'bat',    ['charge', 'call']),
  boss('GHOST CAP',      420, 0xdfe6f5, 0x5a6480, 0x2a2a3a, 1.28, 1.2,  'blade',  ['blink', 'bottles'], { speed: 3.4 }),
  boss('THE BOMBARDIER', 520, 0x4a5a3a, 0x1c2416, 0xffb020, 1.42, 2.0,  'hammer', ['lob', 'charge']),
  boss('STONE HEAD',     620, 0x8b8f9c, 0x41444f, 0x35e0ff, 1.55, 2.1,  'hammer', ['slam', 'shield']),
  boss('THE WIDOW',      520, 0x1f1b2a, 0xb13a8e, 0xff7ad9, 1.3,  1.15, 'blade',  ['blink', 'spin', 'arrows'], { speed: 3.5 }),
  boss('THE COLLECTOR',  640, 0xc9a227, 0x4a3805, 0xffffff, 1.48, 1.8,  'hammer', ['charge', 'call', 'lob'], { horns: true }),
  boss('MARROW, THE DRAINER',    820, 0x15131f, 0x6c4bd6, 0xc9a0ff, 1.62, 1.95, 'hammer', ['slam', 'call', 'blink', 'lob'], { horns: true }),
];

const L = (name, goal, o) => ({ name, goal, place: 'roof', type: 'fight', cap: 4, barrels: 2, goals: [['hp', 50], ['combo', 8]], ...o });
export const LEVELS = [
  L('First Thread', 'Beat the gang', { foes: { grunt: 8 }, cap: 3 }),
  L('Blue Blades', 'Beat the blade runners', { foes: { grunt: 6, shadow: 5 }, goals: [['hp', 50], ['combo', 10]] }),
  L('Night Market', 'Break their shields', { place: 'market', foes: { grunt: 6, shield: 4, thrower: 2 }, barrels: 3, goals: [['barrel', 2], ['hp', 50]] }),
  L('The Foreman', 'Take the building site', { place: 'site', foes: { grunt: 8, shield: 3, shadow: 3 }, beam: true, goals: [['ringout', 3], ['hp', 40]] }),
  L('Roof Run', 'Swing across the roofs', { type: 'run', run: { length: 14, chase: false }, foes: { grunt: 3 }, goals: [['falls', 0], ['hp', 50]] }),
  L('Bottle Alley', 'Send their bottles back', { place: 'market', foes: { grunt: 7, thrower: 5, shadow: 3 }, goals: [['back', 3], ['combo', 10]] }),
  L('Hold Him Up', 'Protect your friend', { type: 'rescue', place: 'harbour', foes: { grunt: 9, shadow: 4, bomber: 2 }, goals: [['friend', 60], ['hp', 40]] }),
  L('Freight Line', 'Fight on the moving train', { place: 'train', foes: { grunt: 6, shadow: 6, archer: 2 }, barrels: 3, goals: [['ringout', 4], ['combo', 12]] }),
  L('Hot Floor', 'Send 6 off the roof', { type: 'ringout', place: 'factory', ringout: 6, foes: { grunt: 8, shadow: 4, bomber: 3 }, vents: true, goals: [['hp', 50], ['time', 100]] }),
  L('Last Train', 'Clear the platform', { place: 'subway', foes: { grunt: 8, shield: 4, bomber: 4 }, goals: [['barrel', 2], ['hp', 40]] }),
  L('The Thief', 'Chase down the thief', { type: 'run', run: { length: 18, chase: true }, foes: { grunt: 4, shadow: 2 }, goals: [['falls', 0], ['hp', 50]] }),
  L('Bomb Yard', 'Throw them into each other', { place: 'highway', foes: { bomber: 7, shield: 4, thrower: 3, grunt: 4 }, barrels: 5, goals: [['barrel', 3], ['combo', 12]] }),
  L('Long Night', 'Survive 90 seconds', { type: 'survive', place: 'snow', survive: 90, foes: { grunt: 8, shadow: 6, thrower: 3, shield: 3 }, cap: 5, goals: [['hp', 40], ['combo', 15]] }),
  L('Silk and Steel', 'Break her web', { place: 'temple', foes: { shadow: 8, archer: 4, shield: 4 }, cap: 5, goals: [['hp', 40], ['combo', 14]] }),
  L('The Vault Roof', 'Get past the collector', { place: 'harbour', foes: { brute: 3, shield: 4, bomber: 4, archer: 3 }, beam: true, vents: true, goals: [['ringout', 4], ['hp', 30]] }),
  L('The Drainer', 'Bring the colour back', { place: 'sky', foes: { shadow: 6, brute: 2, thrower: 3, grunt: 5 }, cap: 5, barrels: 4, goals: [['hp', 30], ['combo', 15]] }),
].map((l, index) => ({ ...l, index, boss: index, chapter: 0, n: index }));
// who else turns up, level by level
const MORE = { 5: { dog: 3 }, 7: { ninja: 3 }, 8: { dog: 3 }, 9: { guard: 2, dog: 2 }, 11: { gunner: 3 }, 12: { drone: 3, ninja: 2 }, 13: { ninja: 4 }, 14: { guard: 3, gunner: 3 }, 15: { drone: 3, ninja: 3, gunner: 2 } };
for (const [i, add] of Object.entries(MORE)) LEVELS[i].foes = { ...LEVELS[i].foes, ...add };
LEVELS.forEach((l, i) => { l.crates = l.type === 'run' ? 0 : 2 + (i % 3 === 2 ? 1 : 0); });
// chapters two and three replay the city harder: more enemies, new hazards, tougher bosses
export const CHAPTERS = [{ name: 'Grey City', need: 0 }, { name: 'Black Rain', need: 30 }, { name: 'No Colour', need: 70 }, { name: 'Iron Night', need: 115 }, { name: 'Deep Ink', need: 165 }, { name: 'Last Thread', need: 215 }];
export const HP_MUL = [1, 1.3, 1.6, 1.85, 2.1, 2.35], DMG_MUL = [1, 1.15, 1.28, 1.38, 1.46, 1.54];
const BASE = [...LEVELS];
for (let c = 1; c < CHAPTERS.length; c++) for (const l of BASE) {
  const hard = Math.min(c, 2);
  const foes = Object.fromEntries(Object.entries(l.foes).map(([k, v]) => [k, Math.round(v * (1 + hard * .25))]));
  const extra = c % 2 ? ['thrower', 'shield', 'bomber', 'archer'][l.index % 4] : ['archer', 'bomber', 'brute', 'shield'][l.index % 4];
  foes[extra] = (foes[extra] || 0) + hard + 1;
  LEVELS.push({ ...l, chapter: c, n: c * 16 + l.index, foes, barrels: Math.max(0, l.barrels - hard + 1), beam: l.beam || (c >= 2 && (l.index + c) % 3 === 0), vents: l.vents || (c === 1 && l.index % 4 === 2) || (c >= 2 && (l.index + c) % 3 === 2),
    goals: l.goals.map(([k, v]) => [k, ['combo', 'barrel', 'ringout', 'back'].includes(k) ? v + hard * 2 : v]), survive: l.survive && l.survive + hard * 30, ringout: l.ringout && l.ringout + hard,
    run: l.run && { ...l.run, length: l.run.length + hard * 5 } });
}
export const stars = () => save.stars.reduce((a, b) => a + (b || 0), 0);

export const GOAL_TEXT = { hp: n => `Finish with ${n}% health`, combo: n => `Chain ${n} hits`, barrel: n => `Catch ${n} with barrels`, ringout: n => `Knock ${n} off the roof`,
  back: n => `Return ${n} bottles`, falls: () => 'Never fall', friend: n => `Friend keeps ${n}% health`, time: n => `Finish under ${n}s` };

export const DIFF = {
  easy:   { name: 'Easy',   hp: .75, dmg: .6,  rest: 1.35, coin: .8 },
  normal: { name: 'Normal', hp: 1,   dmg: 1,   rest: 1,    coin: 1 },
  hard:   { name: 'Hard',   hp: 1.25, dmg: 1.35, rest: .8, coin: 1.5 },
};
export const WEAPONS = [
  { id: null,     name: 'Bare hands',   price: 0,    info: 'Snatch weapons with your scarf' },
  { id: 'bat',    name: 'Nail Bat',     price: 300,  info: 'Start armed. 16 swings' },
  { id: 'blade',  name: 'Plasma Blade', price: 700,  info: 'Hits 25% harder. 16 swings' },
  { id: 'hammer', name: 'Titan Hammer', price: 1200, info: 'Hits 60% harder. 12 swings' },
  { id: 'spear',  name: 'Long Spear',   price: 900,  info: 'Longest reach. Special: Pierce' },
  { id: 'sticks', name: 'Twin Sticks',  price: 1100, info: 'Very fast combos. Special: Flurry' },
  { id: 'chain',  name: 'Iron Chain',   price: 1500, info: 'Wide swings. Special: pull them all in' },
  { id: 'bow',    name: 'Night Bow',    price: 1800, info: 'Shoot from far. Special: Arrow Rain' },
  { id: 'knives', name: 'Throwing Knives', price: 2200, info: 'Three at a time. Special: Fan' },
];
export const UPGRADES = [
  { id: 'health', name: 'Health', info: '+20 health each level' },
  { id: 'power',  name: 'Power',  info: '+12% damage each level' },
  { id: 'scarf',  name: 'Scarf speed', info: 'Scarf is ready sooner' },
];
export const UP_COST = [150, 350, 700, 1200, 2000, 3000, 4500, 6500];
export const WEAPON_COST = [400, 800, 1400, 2200, 3200];
export const RANKS = ['Stray Thread', 'Runner', 'Scarf Hand', 'Roof Walker', 'Gang Breaker', 'Bottle Back', 'Night Blade', 'Wall Breaker', 'Red Name', 'City Hope', 'Colour Bringer', 'Legend', 'The Last Red'];
export const rankOf = xp => Math.min(RANKS.length - 1, Math.floor(Math.sqrt(xp / 250)));
export const rankXp = r => r * r * 250;
export const ACHIEVEMENTS = [
  ['kos', [50, 300, 1500, 5000], n => `Defeat ${n} enemies`], ['boss', [3, 16, 40, 100], n => `Beat ${n} bosses`],
  ['ringout', [15, 100, 400], n => `Knock ${n} off roofs`], ['barrel', [10, 60, 250], n => `Catch ${n} with barrels`],
  ['back', [10, 75, 300], n => `Send back ${n} bottles`], ['combo', [15, 30, 60], n => `Chain ${n} hits`],
  ['stars', [24, 60, 144, 288], n => `Earn ${n} stars`], ['endless', [60, 150, 300], n => `${n} KOs in one Endless run`], ['streak', [3, 7, 30], n => `Play ${n} days in a row`],
].flatMap(([key, tiers, text]) => tiers.map((n, i) => ({ id: key + n, key, n, text: text(n), reward: [150, 400, 900, 2000][i] })));
const MISSION_POOL = [['kos', 40, n => `Defeat ${n} enemies`], ['wins', 3, n => `Win ${n} fights`], ['ringout', 8, n => `Knock ${n} off roofs`], ['barrel', 4, n => `Catch ${n} with barrels`],
  ['back', 4, n => `Send back ${n} bottles`], ['boss', 2, n => `Beat ${n} bosses`], ['combo', 20, n => `Chain ${n} hits`]];
export function missions() {
  if (save.mission.day !== today()) save.mission = { day: today(), done: {}, have: {} };
  const s = Math.floor(new Date().setHours(12, 0, 0, 0) / 864e5);
  return [0, 2, 4].map(k => { const [key, n, text] = MISSION_POOL[(s + k) % MISSION_POOL.length]; return { key, n, text: text(n), reward: 200, have: Math.min(n, save.mission.have[key] || 0), done: !!save.mission.done[key] }; });
}
// adds one fight's numbers to the totals and pays anything that is now complete
export function record(r) {
  const paid = [], t = save.total;
  for (const k of ['kos', 'boss', 'ringout', 'barrel', 'back', 'wins']) t[k] = (t[k] || 0) + (r[k] || 0);
  t.combo = Math.max(t.combo || 0, r.combo || 0);
  missions(); const h = save.mission.have;
  for (const k of ['kos', 'boss', 'ringout', 'barrel', 'back', 'wins']) h[k] = (h[k] || 0) + (r[k] || 0);
  h.combo = Math.max(h.combo || 0, r.combo || 0);
  for (const m of missions()) if (!m.done && m.have >= m.n) { save.mission.done[m.key] = true; save.coins += m.reward; paid.push(['Mission done', m.reward]); }
  for (const a of ACHIEVEMENTS) if (!save.got.includes(a.id) && progress(a.key) >= a.n) { save.got.push(a.id); save.coins += a.reward; paid.push([a.text, a.reward]); }
  return paid;
}
export const progress = k => k === 'stars' ? stars() : k === 'endless' ? save.best : k === 'streak' ? save.streak : save.total[k] || 0;
export function dailyLogin() {
  if (save.lastDay === today()) return 0;
  const y = new Date(Date.now() - 864e5), yk = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  save.streak = save.lastDay === yk ? save.streak + 1 : 1; save.lastDay = today(); const reward = 50 * Math.min(7, save.streak); save.coins += reward; persist(); return reward;
}
export const week = () => Math.floor((Date.now() / 864e5 + 3) / 7);
export const rushLevel = () => { const w = week(); return { name: 'Boss Rush', goal: 'Four bosses, one life', place: ['temple', 'sky', 'factory', 'harbour'][w % 4], type: 'rush', foes: {}, barrels: 3, goals: [], index: 6, chapter: 0,
  bosses: [0, 1, 2, 3].map(i => (w * 3 + i * 4) % 16), rush: true }; };
export const MOVES = [
  { id: 'counter', name: 'Counter', price: 400, info: 'Dodge at the last moment, then HIT' },
  { id: 'juggle',  name: 'Air Juggle', price: 600, info: 'Your kick launches. Keep hitting' },
  { id: 'slam',    name: 'Ground Slam', price: 900, info: 'HIT an enemy who is down' },
];
export const OUTFITS = [
  { id: 'classic', name: 'Last Red',  price: 0,    body: 0xf4f6fb, joint: 0xe52d3f, eye: 0x18e0ff, hat: 'band' },
  { id: 'ink',     name: 'Ink Hood',  price: 400,  body: 0x262a3a, joint: 0xe52d3f, eye: 0xff6677, hat: 'hood' },
  { id: 'ronin',   name: 'Ronin',     price: 800,  body: 0xeadfc6, joint: 0x7a1f28, eye: 0x1c1c28, hat: 'straw' },
  { id: 'night',   name: 'Night Mask', price: 1000, body: 0xa9b8d8, joint: 0x1c2340, eye: 0xffffff, hat: 'mask' },
  { id: 'gold',    name: 'Gold Heart', price: 2000, body: 0xffd45a, joint: 0x6b4608, eye: 0xffffff, hat: 'band' },
  { id: 'jade',    name: 'Jade Ghost', secret: 'Secret room in chapter 1', body: 0x9ff0cc, joint: 0x0f5c46, eye: 0xffffff, hat: 'hood' },
  { id: 'ember',   name: 'Ember',      secret: 'Secret room in chapter 2', body: 0xff8a3c, joint: 0x3a1408, eye: 0xfff2a0, hat: 'mask' },
  { id: 'void',    name: 'Void Walker', secret: 'Secret room in chapter 3', body: 0x3a2a6a, joint: 0xc9a0ff, eye: 0xffffff, hat: 'straw' },
  { id: 'dawn',    name: 'New Dawn',   secret: 'Finish the story', body: 0xfff4d6, joint: 0xff5a7a, eye: 0x1c1c28, hat: 'band' },
];
export const STORY = {
  0:  ['The city woke up grey.', 'Someone is draining every colour out of it.', 'One red scarf survived. Yours.'],
  4:  ['The gangs work for someone they call Marrow.', 'The fastest way to him is over the roofs.'],
  8:  ['Colour is coming back to the streets you cleared.', 'Marrow has noticed. He is sending worse.'],
  12: ['His tower is close.', 'Hold on through the night.'],
  15: ['MARROW: "A red thread. I missed one."', 'Take it all back.'],
  16: ['The rain came down black.', 'He was never one man. He was a whole company of them.'],
  24: ['A guard talks before he runs.', '"Marrow keeps the colours in bottles."'],
  32: ['Every light is out.', 'MARROW: "You want the city back? Come and drink it."'],
  48: ['The docks smell of paint.', 'Crates of stolen blue, stolen green, stolen gold.'],
  63: ['MARROW: "I was grey before any of you."', 'MARROW: "Why should you keep what I never had?"'],
  64: ['You know why now.', 'It does not give him the right.'],
  80: ['The last climb.', 'Every colour you freed is waiting on you.'],
  95: ['Marrow stands alone on the final roof.', 'MARROW: "Take it then. All of it."', 'End this.'],
};
export const ENDING = ['Marrow falls to his knees. The bottles break.', 'Colour floods down every street at once.', 'He looks at his own hands. For the first time, they are not grey.', 'You loosen the red scarf, and leave him a single thread.', 'THE END'];
const fresh = () => ({ coins: 0, stars: [], weapons: ['fists'], weapon: null, up: { health: 0, power: 0, scarf: 0 }, moves: [], outfits: ['classic'], outfit: 'classic',
  difficulty: 'normal', best: 0, wlevel: {}, total: {}, got: [], mission: {}, streak: 0, lastDay: '', chest: { wins: 0 }, layout: {}, psize: 1, bike: 0, truck: 0, sneak: 0, tower: 0, pages: [], loot: [], ended: false, weekly: { id: '', have: {}, done: {} }, tut: false, rush: -1, xp: 0, daily: '', seen: [], sound: true, music: true, buzz: true, lefty: false });
export const save = fresh();
try {
  Object.assign(save, JSON.parse(localStorage.getItem('rt.save') || '{}'));
  if (!localStorage.getItem('rt.save')) save.coins = +localStorage.getItem('rt.coins') || 0;
} catch {}
export function persist() { try { localStorage.setItem('rt.save', JSON.stringify(save)); } catch {} }
export const unlocked = i => i === 0 || ((save.stars[i - 1] || 0) > 0 && stars() >= CHAPTERS[Math.floor(i / 16)].need);
export const nextLevel = () => { const i = LEVELS.findIndex((_, k) => !(save.stars[k] > 0)); return i < 0 ? LEVELS.length - 1 : i; };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function dailyLevel() {
  let s = [...today()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 233280, 7); const r = n => (s = (s * 9301 + 49297) % 233280) % n;
  const places = ['roof', 'market', 'site', 'train', 'harbour', 'temple', 'subway', 'highway', 'factory', 'snow', 'sky'], kinds = ['shadow', 'shield', 'thrower', 'bomber', 'archer', 'brute'];
  const a = kinds[r(6)], b = kinds[(kinds.indexOf(a) + 1 + r(5)) % 6], mod = r(3);
  return { name: 'Daily Fight', goal: ['Fire vents are on', 'The beam is swinging', 'Barrels everywhere'][mod], place: places[r(4)], type: 'fight', cap: 4,
    barrels: mod === 2 ? 6 : 2, vents: mod === 0, beam: mod === 1, foes: { grunt: 6, [a]: a === 'brute' ? 2 : 4, [b]: b === 'brute' ? 2 : 4 }, goals: [['hp', 50], ['combo', 10]], index: 7, chapter: 0, boss: r(12), daily: true };
}
export const endlessLevel = () => ({ name: 'Endless', goal: 'Last as long as you can', place: 'roof', type: 'endless', cap: 4, barrels: 3, foes: { grunt: 1 }, goals: [], index: 0, chapter: 0 });
export const loadout = () => ({
  hp: 110 + save.up.health * 20, power: 1 + save.up.power * .12, cool: .9 - save.up.scarf * .11, moves: save.moves,
  weapon: save.weapon, wlevel: save.wlevel[save.weapon] || 0, outfit: OUTFITS.find(o => o.id === save.outfit) || OUTFITS[0], diff: DIFF[save.difficulty] || DIFF.normal,
});

// ---- side modes
const mode = (o) => ({ goals: [], foes: {}, barrels: 0, crates: 0, chapter: 0, index: 0, type: 'fight', place: 'roof', ...o });
export const rideLevel = (kind, stage) => mode({ type: 'ride', ride: kind, stage, place: 'highway', name: `${kind === 'bike' ? 'Bike' : 'Truck'} Chase ${stage}`, goal: kind === 'bike' ? 'Kick the riders off' : 'Wreck the truck', index: Math.min(15, stage * 2) });
const POSTS = [[-4.5, -2.5, -4.5, 1], [4.5, -3, 4.5, .5], [-1.5, -3.2, 2, -3.2], [-2.5, -.5, 2.5, -.5], [1, 1.2, 5, 1.2], [-5.5, -3.4, -1.5, -1.5], [5.5, -1, 2, -2.2], [-5, 1.3, -1, 1.3]];
export const sneakLevel = n => mode({ type: 'stealth', sneak: n, name: `Silent Night ${n}`, goal: 'Take them from behind', place: ['temple', 'harbour', 'factory', 'roof', 'snow'][(n - 1) % 5], index: Math.min(15, n + 2), chapter: Math.min(5, Math.floor((n - 1) / 8)),
  posts: Array.from({ length: Math.min(8, 3 + Math.floor(n / 2)) }, (_, i) => POSTS[(i * 3 + n) % POSTS.length]) });
export const towerLevel = (floor, hp) => {
  const foes = { grunt: 3 + Math.min(6, floor), shadow: Math.min(5, floor - 1) }, extra = ['shield', 'thrower', 'dog', 'archer', 'ninja', 'bomber', 'gunner', 'brute', 'drone', 'guard'];
  extra.slice(0, Math.max(0, floor - 2)).forEach(k => { foes[k] = 1 + Math.floor(floor / 12); });
  return mode({ tower: floor, hpFrac: hp, name: `Tower floor ${floor}`, goal: floor % 5 ? 'Clear the floor' : 'A boss holds this floor', foes, place: ['factory', 'subway', 'market', 'temple', 'sky'][Math.floor((floor - 1) / 3) % 5], index: Math.min(15, floor), chapter: Math.min(5, Math.floor((floor - 1) / 6)), boss: floor % 5 ? undefined : (floor - 1) % 16, barrels: floor % 2 ? 2 : 0, crates: 1, cap: 4 });
};
export const secretLevel = k => mode({ secretRoom: k, name: 'Secret Room', goal: 'Beat the keepers', place: ['temple', 'factory', 'sky'][k], index: 8, chapter: k, foes: { ninja: 3 + k, guard: 1 + k, shadow: 3 }, crates: 2, cap: 4 });
export const SECRET_OUTFIT = ['jade', 'ember', 'void'];
export const SECRETS = { 2: 0, 21: 1, 36: 2 };                       // level number -> which room
export const PAGES = [
  'Page 1. "Marrow was a sign painter. The best in the city."', 'Page 2. "One morning he could not see red any more."', 'Page 3. "Then blue. Then yellow. The doctors shrugged."',
  'Page 4. "He kept painting from memory. People laughed at the colours."', 'Page 5. "His shop closed the week the city put up new neon."', 'Page 6. "He built the first bottle from an old paint tin."',
  'Page 7. "It drank the red from a bus stop. He saw it again for one hour."', 'Page 8. "One hour was not enough. It was never enough."', 'Page 9. "He paid the gangs in bright things. They came running."',
  'Page 10. "A girl gave him a red scarf once, so he would remember."', 'Page 11. "He threw it from the tower roof."', 'Page 12. "Someone caught it."',
];
export const PAGE_AT = LEVELS.filter(l => l.crates).filter((l, i) => i % 7 === 3).slice(0, PAGES.length).map(l => l.n);
export const WEEKLY = [['floor', 'Reach tower floor 6', 6, 900], ['chase', 'Win 3 chases', 3, 900], ['sneak', 'Finish 2 silent nights unseen', 2, 900], ['kos', 'Knock out 250 enemies', 250, 1200]];
export function weekly() { if (save.weekly.id !== week()) save.weekly = { id: week(), have: {}, done: {} }; return save.weekly; }
// count this week's progress and pay out what has just been finished
export function weekCount(add) {
  const w = weekly(), paid = [];
  for (const [k, n] of Object.entries(add)) w.have[k] = k === 'floor' ? Math.max(w.have[k] || 0, n) : (w.have[k] || 0) + n;
  for (const [k, text, n, reward] of WEEKLY) if (!w.done[k] && (w.have[k] || 0) >= n) { w.done[k] = true; save.coins += reward; paid.push([text, reward]); }
  return paid;
}
