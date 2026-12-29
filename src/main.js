import * as T from '../vendor/three.module.min.js';
import { buildWorld } from './world.js';
import { FX } from './fx.js';
import { Game, WAVES } from './game.js';
import { input, setupInput } from './input.js';
import { sfx, unlock } from './sfx.js';

const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, .1, 120);
buildWorld(scene);
const fx = new FX(scene);

const store = { get coins() { try { return +localStorage.getItem('rt.coins') || 0; } catch { return 0; } },
  set coins(v) { try { localStorage.setItem('rt.coins', v); } catch {} } };
let toastTimer;
const nums = [];
const hooks = {
  toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1100); },
  flash() { const el = $('flash'); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); },
  number(p, n, big) { const el = document.createElement('div'); el.className = 'num' + (big ? ' big' : ''); el.textContent = n; $('hud').appendChild(el); nums.push({ el, p: p.clone(), age: 0 }); },
  over(won, s) {
    const coins = won ? 50 + s.kos * 10 + Math.round(s.hp / 2) + s.best * 2 : s.kos * 5;
    store.coins = store.coins + coins;
    setTimeout(() => {
      $('rTitle').textContent = won ? 'ROOFTOP CLEARED' : 'THE THREAD SNAPPED';
      $('rStats').innerHTML = `<span><b>${s.kos}</b>KO</span><span><b>${s.best}</b>best combo</span><span><b>+${coins}</b>coins</span>`;
      $('rTotal').textContent = `${store.coins} coins saved`;
      $('again').textContent = won ? 'FIGHT AGAIN' : 'TRY AGAIN';
      $('result').hidden = false; document.body.classList.remove('playing');
    }, won ? 1400 : 1100);
    won ? sfx.win() : sfx.lose();
  },
};
const game = new Game(scene, fx, hooks);
setupInput($('zone'), $('stick'), $('knob'), [...document.querySelectorAll('[data-act]')], unlock);

function start() {
  unlock(); $('menu').hidden = true; $('result').hidden = true; document.body.classList.add('playing');
  game.reset(true); game.spawn(0); hooks.toast('WAVE 1');
}
$('play').addEventListener('click', start); $('again').addEventListener('click', start);
$('coins').textContent = store.coins ? `${store.coins} coins` : '';

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < h ? 52 : 40; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const look = new T.Vector3(0, 1, 0), v = new T.Vector3();
function frameCamera(dt) {
  const h = game.hero.pos, a = camera.aspect, menu = !$('menu').hidden;
  const portrait = a < 1;
  const dist = menu ? (portrait ? 9.5 : 8) : portrait ? Math.min(15.5, 8.6 / Math.sqrt(a) * .95) : 11;
  const tx = menu ? h.x : h.x * (portrait ? .8 : .45), tz = menu ? h.z - .6 : h.z * .5 - .5, ty = menu ? (portrait ? 1.75 : 1.2) : .7;
  const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 6);
  look.x += (tx - look.x) * k; look.y += (ty - look.y) * k; look.z += (tz - look.z) * k;
  const el = menu ? .2 : portrait ? .72 : .6, s = game.shake;
  camera.position.set(look.x + (Math.random() - .5) * s, look.y + Math.sin(el) * dist + (Math.random() - .5) * s, look.z + Math.cos(el) * dist);
  camera.lookAt(look);
}

function drawHud(dt) {
  const h = game.hero;
  $('hp').style.width = h.hp + '%';
  $('wave').textContent = `WAVE ${game.wave + 1}/${WAVES.length}`;
  $('combo').textContent = game.combo > 1 ? `${game.combo} HITS` : '';
  $('weap').textContent = h.rig.heldKind ? `${{ bat: 'NAIL BAT', blade: 'PLASMA BLADE', hammer: 'TITAN HAMMER' }[h.rig.heldKind]} · ${h.durability}` : '';
  const throwing = h.grab && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2;
  $('scarfBtn').textContent = throwing ? 'THROW' : 'SCARF';
  $('scarfBtn').classList.toggle('ready', !!throwing);
  $('scarfBtn').style.setProperty('--cd', throwing ? 0 : Math.max(0, h.cool / .9));
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.age += dt; n.p.y += dt * 1.2;
    v.copy(n.p).project(camera); n.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`;
    n.el.style.opacity = Math.min(1, (.7 - n.age) * 3);
    if (n.age > .7) { n.el.remove(); nums.splice(i, 1); } }
  // health bars over hurt enemies
  const bars = $('bars'); let i = 0;
  for (const e of game.enemies) {
    if (!e.alive || e.hp >= e.k.hp) continue;
    v.set(e.pos.x, e.pos.y + 2.35 * e.rig.style.size, e.pos.z).project(camera);
    const b = bars.children[i] || bars.appendChild(Object.assign(document.createElement('i'), { innerHTML: '<b></b>' })); i++;
    b.style.display = 'block'; b.style.transform = `translate(${(v.x + 1) / 2 * innerWidth - 24}px,${(1 - v.y) / 2 * innerHeight}px)`;
    b.firstChild.style.width = Math.max(0, e.hp / e.k.hp * 100) + '%';
  }
  for (; i < bars.children.length; i++) bars.children[i].style.display = 'none';
}

let paused = false, last = 0, frames = 0, slowTime = 0;
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; });
function step(dt) { game.eye = camera.position; game.update(dt); frameCamera(dt); drawHud(dt); }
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
frameCamera(1);
if (new URLSearchParams(location.search).has('test')) window.__t = { game, input, start, step, draw: () => renderer.render(scene, camera), renderer };
else requestAnimationFrame(loop);
$('load').hidden = true;
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
