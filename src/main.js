import * as T from '../vendor/three.module.min.js';
import { buildWorld } from './world.js';
import { FX } from './fx.js';
import { Game } from './game.js';
import { input, setupInput } from './input.js';
import { sfx, unlock, setAudio, audioState } from './sfx.js';
import { LEVELS, WEAPONS, UPGRADES, UP_COST, OUTFITS, save, persist, unlocked, nextLevel, loadout } from './data.js';

const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, .1, 120);
buildWorld(scene);
const fx = new FX(scene);

let screen = 'home', level = 0, toastTimer, resultTimer, shown = null;
const nums = [];
const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const hooks = {
  toast(t) { const el = $('toast'); el.textContent = t; restart(el, 'show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1100); },
  flash() { restart($('flash'), 'show'); },
  buzz(ms) { if (save.buzz && navigator.vibrate) navigator.vibrate(ms); },
  number(p, n, big) { const el = document.createElement('div'); el.className = 'num' + (big ? ' big' : ''); el.textContent = n; $('hud').appendChild(el); nums.push({ el, p: p.clone(), age: 0 }); },
  over(won, s) {
    const stars = won ? 1 + (s.hp >= .5) + (s.best >= 12) : 0, first = won && !(save.stars[level] > 0);
    const coins = won ? Math.round((first ? 1 : .3) * (100 + level * 40)) + s.kos * 8 + stars * 20 : s.kos * 5;
    save.coins += coins; if (won) save.stars[level] = Math.max(save.stars[level] || 0, stars); persist();
    resultTimer = setTimeout(() => {
      shown = won;
      $('rTitle').textContent = won ? (level === LEVELS.length - 1 ? 'THE COLOUR RETURNS' : 'ROOF CLEARED') : 'THE THREAD SNAPPED';
      $('rStars').innerHTML = won ? [0, 1, 2].map(i => `<i class="${i < stars ? 'on' : ''}">★</i>`).join('') : '';
      $('rStats').innerHTML = `<span><b>${s.kos}</b>KO</span><span><b>${s.best}</b>best combo</span><span><b>+${coins}</b>coins</span>`;
      $('rHint').textContent = won ? (stars < 3 ? 'Keep half your health and chain 12 hits for 3 stars' : 'Perfect fight') : 'Spend coins on upgrades, then try again';
      $('next').hidden = !(won && level < LEVELS.length - 1);
      $('again').textContent = won ? 'REPLAY' : 'TRY AGAIN';
      $('again').classList.toggle('ghost', !$('next').hidden);
      show('result');
    }, won ? 1400 : 1100);
    won ? sfx.win() : sfx.lose();
  },
};
const game = new Game(scene, fx, hooks);
const clearInput = setupInput($('zone'), $('stick'), $('knob'), [...document.querySelectorAll('[data-act]')]);

// ---- screens
const SCREENS = ['home', 'levels', 'shop', 'upgrades', 'styles', 'settings', 'result', 'pause'];
function show(name) {
  screen = name;
  for (const s of SCREENS) $(s).hidden = s !== name;
  document.body.classList.toggle('playing', name === 'play');
  setAudio({ sound: save.sound, music: save.music, fight: name === 'play' });
  for (const el of document.querySelectorAll('.coins')) el.textContent = save.coins.toLocaleString('en');
  render[name]?.();
}
function home() {
  clearTimeout(resultTimer); nums.splice(0).forEach(n => n.el.remove()); clearInput();
  game.reset(null, loadout()); show('home'); frameCamera(1);
}
function play(i) {
  clearTimeout(resultTimer); nums.splice(0).forEach(n => n.el.remove()); clearInput(); unlock(); shown = null;
  level = i; game.reset(LEVELS[i], loadout()); show('play'); frameCamera(1);
  $('lname').textContent = `${i + 1}. ${LEVELS[i].name}`; hooks.toast(LEVELS[i].goal.toUpperCase());
}
const starRow = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');
const card = (cls, data, title, info, tag) => `<button class="card ${cls}" ${data}><span><b>${title}</b><small>${info}</small></span><em>${tag}</em></button>`;
const render = {
  home() { const n = nextLevel(); $('playSub').textContent = `LEVEL ${n + 1} · ${LEVELS[n].name}`; },
  levels() { $('levelList').innerHTML = LEVELS.map((l, i) => card(unlocked(i) ? '' : 'locked', `data-level="${i}"`, `${i + 1}. ${l.name}`, l.goal,
    unlocked(i) ? `<span class="stars">${starRow(save.stars[i] || 0)}</span>` : 'LOCKED')).join(''); },
  shop() { $('shopList').innerHTML = WEAPONS.map(w => { const own = !w.id || save.weapons.includes(w.id), on = save.weapon === w.id;
    return card(on ? 'on' : '', `data-weapon="${w.id || ''}"`, w.name, w.info, on ? 'EQUIPPED' : own ? 'EQUIP' : `${w.price} ●`); }).join(''); },
  upgrades() { $('upList').innerHTML = UPGRADES.map(u => { const n = save.up[u.id];
    return card('', `data-up="${u.id}"`, u.name, `${u.info}<br><span class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`, n >= 5 ? 'MAX' : `${UP_COST[n]} ●`); }).join(''); },
  styles() { $('styleList').innerHTML = OUTFITS.map(o => { const own = save.outfits.includes(o.id), on = save.outfit === o.id;
    return card(on ? 'on' : '', `data-outfit="${o.id}"`, o.name, `<i class="dot" style="background:#${o.body.toString(16).padStart(6, '0')}"></i><i class="dot" style="background:#${o.joint.toString(16).padStart(6, '0')}"></i>`, on ? 'WEARING' : own ? 'WEAR' : `${o.price} ●`); }).join(''); },
  settings() { for (const k of ['sound', 'music', 'buzz', 'lefty']) $('set-' + k).classList.toggle('on', !!save[k]); },
};
function spend(cost) { if (save.coins < cost) { sfx.no(); note(`You need ${cost - save.coins} more coins`); return false; } save.coins -= cost; sfx.buy(); return true; }
function note(t) { const el = $('note'); el.textContent = t; restart(el, 'show'); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.dataset.act) return;
  unlock(); const d = b.dataset;
  if (d.go) { sfx.tap(); return d.go === 'home' ? home() : show(d.go); }
  if (b.id === 'play') { sfx.tap(); return play(nextLevel()); }
  if (b.id === 'next') { sfx.tap(); return play(level + 1); }
  if (b.id === 'again' || b.id === 'restart') { sfx.tap(); return play(level); }
  if (b.id === 'pauseBtn') { clearInput(); return show('pause'); }
  if (b.id === 'resume') { sfx.tap(); return show('play'); }
  if (d.level !== undefined) { if (!unlocked(+d.level)) { sfx.no(); return note('Clear the level before it first'); } sfx.tap(); return play(+d.level); }
  if (d.weapon !== undefined) { const w = WEAPONS.find(x => (x.id || '') === d.weapon);
    if (w.id && !save.weapons.includes(w.id)) { if (!spend(w.price)) return; save.weapons.push(w.id); } else sfx.tap(); save.weapon = w.id; }
  if (d.up) { const n = save.up[d.up]; if (n >= 5) return; if (!spend(UP_COST[n])) return; save.up[d.up]++; }
  if (d.outfit) { const o = OUTFITS.find(x => x.id === d.outfit);
    if (!save.outfits.includes(o.id)) { if (!spend(o.price)) return; save.outfits.push(o.id); } else sfx.tap(); save.outfit = o.id; game.reset(null, loadout()); }
  if (d.set) { save[d.set] = !save[d.set]; document.body.classList.toggle('lefty', save.lefty); sfx.tap(); }
  persist(); show(screen);
});

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 52 : 40; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const look = new T.Vector3(0, 1, 0), v = new T.Vector3(); let dist = 9, elev = .2;
function frameCamera(dt) {
  const h = game.hero.pos, a = camera.aspect, portrait = a < 1;
  const inFight = screen === 'play' || screen === 'pause' || (screen === 'result' && shown !== null);
  const sheet = !inFight && screen !== 'home';
  let tx, ty, tz, wd, we;
  if (inFight) {
    const mv = game.mv;
    tx = h.x * (portrait ? .82 : .45) + mv.x * .18; ty = .7; tz = h.z * .5 - .5 + mv.z * .15;
    wd = portrait ? Math.min(15.5, 8.6 / Math.sqrt(a) * .95) : 11; we = portrait ? .72 : .6;
  } else {
    tx = h.x + (portrait ? 0 : sheet ? 2.4 : -1.7); ty = sheet ? (portrait ? -.5 : 1) : portrait ? 1.05 : 1.1; tz = h.z;
    wd = sheet && portrait ? 10.5 : portrait ? 7.6 : 6.6; we = .16;
  }
  const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 6);
  look.x += (tx - look.x) * k; look.y += (ty - look.y) * k; look.z += (tz - look.z) * k; dist += (wd - dist) * k; elev += (we - elev) * k;
  const s = inFight ? game.shake : 0;
  camera.position.set(look.x + (Math.random() - .5) * s, look.y + Math.sin(elev) * dist + (Math.random() - .5) * s, look.z + Math.cos(elev) * dist);
  camera.lookAt(look);
}

const WEAPON_NAME = { bat: 'NAIL BAT', blade: 'PLASMA BLADE', hammer: 'TITAN HAMMER' };
const text = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
function drawHud(dt) {
  const h = game.hero;
  $('hp').style.width = h.hp / h.hpMax * 100 + '%';
  text('wave', game.objective());
  text('combo', game.combo > 1 ? `${game.combo} HITS` : '');
  text('weap', h.rig.heldKind ? `${WEAPON_NAME[h.rig.heldKind]} · ${h.durability}` : '');
  const boss = game.enemies.find(e => e.kind === 'boss' && e.alive);
  $('boss').hidden = !boss; if (boss) $('bossHp').style.width = boss.hp / boss.k.hp * 100 + '%';
  const throwing = h.grab && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2;
  text('scarfText', throwing ? 'THROW' : 'SCARF');
  $('scarfBtn').classList.toggle('ready', !!throwing);
  $('scarfBtn').style.setProperty('--cd', throwing ? 0 : Math.max(0, h.cool / game.load.cool));
  $('dodgeBtn').style.setProperty('--cd', Math.max(0, h.dcool / .55));
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.age += dt; n.p.y += dt * 1.2;
    v.copy(n.p).project(camera); n.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`;
    n.el.style.opacity = Math.min(1, (.7 - n.age) * 3);
    if (n.age > .7) { n.el.remove(); nums.splice(i, 1); } }
  const bars = $('bars'); let i = 0;
  for (const e of game.enemies) {
    if (!e.alive || e.hp >= e.k.hp || e.kind === 'boss') continue;
    v.set(e.pos.x, e.pos.y + 2.35 * e.rig.style.size, e.pos.z).project(camera);
    const b = bars.children[i] || bars.appendChild(Object.assign(document.createElement('i'), { innerHTML: '<b></b>' })); i++;
    b.style.display = 'block'; b.style.transform = `translate(${(v.x + 1) / 2 * innerWidth - 24}px,${(1 - v.y) / 2 * innerHeight}px)`;
    b.firstChild.style.width = Math.max(0, e.hp / e.k.hp * 100) + '%';
  }
  for (; i < bars.children.length; i++) bars.children[i].style.display = 'none';
}

let paused = false, last = 0, frames = 0, slowTime = 0;
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; if (document.hidden && screen === 'play') { clearInput(); show('pause'); } });
function step(dt) { if (screen !== 'pause') game.update(dt); game.eye = camera.position; frameCamera(dt); if (screen === 'play') drawHud(dt); }
function loop(now) {
  requestAnimationFrame(loop);
  if (paused) return;
  const raw = last ? (now - last) / 1000 : 1 / 60; last = now;
  step(Math.min(raw, 1 / 30)); renderer.render(scene, camera);
  // weaker phones: trade sharpness, then shadows, for smoothness
  if (++frames > 60) { slowTime = raw > 1 / 45 ? slowTime + raw : Math.max(0, slowTime - raw);
    if (slowTime > 3) { slowTime = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); resize(); }
      else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse(o => o.material && (o.material.needsUpdate = true)); } } }
}

document.body.classList.toggle('lefty', save.lefty);
if (!navigator.vibrate) $('set-buzz').hidden = true;
home();
game.update(1 / 60); renderer.render(scene, camera);
if (new URLSearchParams(location.search).has('test')) window.__t = { game, input, play, home, show, step, save, audioState, draw: () => renderer.render(scene, camera) };
else requestAnimationFrame(loop);
// hand over from the splash once the first picture is on screen
setTimeout(() => { const s = $('splash'); s.classList.add('gone'); setTimeout(() => s.remove(), 450); }, Math.max(0, 1100 - performance.now()));
if ('serviceWorker' in navigator && window.isSecureContext) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && screen === 'home') location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
