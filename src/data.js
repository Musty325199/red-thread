// Levels, shop, styles and the saved progress on this phone.
export const LEVELS = [
  { name: 'First Thread',  goal: 'Beat the gang',            waves: [['grunt', 'grunt'], ['grunt', 'grunt', 'grunt']], barrels: 2 },
  { name: 'Blue Blades',   goal: 'Beat the blade runners',   waves: [['grunt', 'shadow'], ['shadow', 'shadow', 'grunt']], barrels: 1 },
  { name: 'Powder Roof',   goal: 'Use the barrels',          waves: [['grunt', 'grunt', 'grunt'], ['grunt', 'shadow', 'grunt', 'grunt'], ['shadow', 'shadow', 'grunt']], barrels: 6 },
  { name: 'Wrecking Line', goal: 'Mind the swinging beam',   waves: [['grunt', 'grunt', 'shadow'], ['shadow', 'grunt', 'shadow', 'grunt']], barrels: 1, beam: true },
  { name: 'The Hammer',    goal: 'Bring down the brutes',    waves: [['brute', 'grunt'], ['brute', 'shadow', 'shadow']], barrels: 3 },
  { name: 'Long Night',    goal: 'Survive 60 seconds',       waves: [['grunt', 'grunt'], ['shadow', 'grunt'], ['shadow', 'shadow'], ['brute'], ['grunt', 'shadow', 'grunt']], barrels: 3, survive: 60 },
  { name: 'Hot Floor',     goal: 'Send 4 off the roof',      waves: [['grunt', 'grunt', 'grunt'], ['grunt', 'shadow', 'grunt']], barrels: 2, vents: true, ringout: 4 },
  { name: 'The Drainer',   goal: 'Beat the colour thief',    waves: [['shadow', 'shadow', 'grunt'], ['boss']], barrels: 4, beam: true },
].map((l, index) => ({ ...l, index }));
export const WEAPONS = [
  { id: null,     name: 'Bare hands',   price: 0,    info: 'Snatch weapons with your scarf' },
  { id: 'bat',    name: 'Nail Bat',     price: 300,  info: 'Start armed. 14 swings' },
  { id: 'blade',  name: 'Plasma Blade', price: 700,  info: 'Hits 25% harder. 14 swings' },
  { id: 'hammer', name: 'Titan Hammer', price: 1200, info: 'Hits 60% harder. 10 swings' },
];
export const UPGRADES = [
  { id: 'health', name: 'Health', info: '+20 health each level' },
  { id: 'power',  name: 'Power',  info: '+12% damage each level' },
  { id: 'scarf',  name: 'Scarf speed', info: 'Scarf is ready sooner' },
];
export const UP_COST = [150, 300, 500, 800, 1200];
export const OUTFITS = [
  { id: 'classic', name: 'Last Red',  price: 0,    body: 0xf4f6fb, joint: 0xe52d3f, eye: 0x18e0ff, hat: 'band' },
  { id: 'ink',     name: 'Ink Hood',  price: 400,  body: 0x262a3a, joint: 0xe52d3f, eye: 0xff6677, hat: 'hood' },
  { id: 'ronin',   name: 'Ronin',     price: 800,  body: 0xeadfc6, joint: 0x7a1f28, eye: 0x1c1c28, hat: 'straw' },
  { id: 'night',   name: 'Night Mask', price: 1000, body: 0xa9b8d8, joint: 0x1c2340, eye: 0xffffff, hat: 'mask' },
  { id: 'gold',    name: 'Gold Heart', price: 2000, body: 0xffd45a, joint: 0x6b4608, eye: 0xffffff, hat: 'band' },
];
const fresh = () => ({ coins: 0, stars: [], weapons: ['fists'], weapon: null, up: { health: 0, power: 0, scarf: 0 }, outfits: ['classic'], outfit: 'classic',
  sound: true, music: true, buzz: true, lefty: false });
export const save = fresh();
try {
  Object.assign(save, JSON.parse(localStorage.getItem('rt.save') || '{}'));
  if (!localStorage.getItem('rt.save')) save.coins = +localStorage.getItem('rt.coins') || 0;   // coins from the first version
} catch {}
export function persist() { try { localStorage.setItem('rt.save', JSON.stringify(save)); } catch {} }
export const unlocked = i => i === 0 || (save.stars[i - 1] || 0) > 0;
export const nextLevel = () => { const i = LEVELS.findIndex((_, k) => !(save.stars[k] > 0)); return i < 0 ? LEVELS.length - 1 : i; };
export const loadout = () => ({
  hp: 100 + save.up.health * 20, power: 1 + save.up.power * .12, cool: .9 - save.up.scarf * .11,
  weapon: save.weapon, outfit: OUTFITS.find(o => o.id === save.outfit) || OUTFITS[0],
});
