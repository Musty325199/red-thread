import * as T from '../vendor/three.module.min.js';
import { buildWorld } from './world.js';
import { Run } from './run.js';
import { Ride } from './ride.js';
import { SPECIAL } from './moves.js';
import { cityMap, nodeXY } from './map.js';
import { FX } from './fx.js';
import { Game } from './game.js';
import { input, setupInput } from './input.js';
import { sfx, unlock, setAudio, audioState } from './sfx.js';
import { LEVELS, CHAPTERS, WEAPONS, UPGRADES, UP_COST, WEAPON_COST, MOVES, OUTFITS, GOAL_TEXT, STORY, DIFF, RANKS, rankOf, rankXp, ACHIEVEMENTS, missions, record, progress, dailyLogin, week, rushLevel, dailyLevel, endlessLevel, today, stars, ENDING, PAGES, WEEKLY, SECRET_OUTFIT, SECRETS, rideLevel, sneakLevel, towerLevel, secretLevel, weekly, weekCount, save, persist, unlocked, nextLevel, loadout } from './data.js';

const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, .1, 120);
const world = buildWorld(scene);
const fx = new FX(scene);

let screen = 'home', level = LEVELS[0], mode = null, chapter = 0, sel = 0, awards = false, runStats = null, lastRun = null, toastTimer, resultTimer, shown = null, storyNext = null;
const nums = [];
const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const hooks = {
  toast(t) { const el = $('toast'); el.textContent = t; restart(el, 'show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1100); },
  flash() { restart($('flash'), 'show'); },
  buzz(ms) { if (save.buzz && navigator.vibrate) navigator.vibrate(ms); },
  number(p, n, big) { const el = document.createElement('div'); el.className = 'num' + (big ? ' big' : ''); el.textContent = n; $('hud').appendChild(el); nums.push({ el, p: p.clone(), age: 0 }); },
  page() { const i = save.pages.length; if (i >= PAGES.length) return; save.pages.push(i); persist(); hooks.toast(`STORY PAGE ${i + 1} FOUND`); sfx.buy(); },
  loot() { if (save.loot.includes(level.n)) return hooks.toast('ALREADY EMPTIED'); save.loot.push(level.n); const c = 150 + level.chapter * 80; save.coins += c; persist(); hooks.toast(`TREASURE +${c}`); sfx.buy(); },
  runDone(r) {
    // the run ends on a roof where the big one is waiting
    runStats = r; const hp = r.hp; run.stop(); mode = game;
    game.reset({ ...level, type: 'fight' }, loadout()); game.hero.hp = Math.max(game.hero.hpMax * .5, game.hero.hpMax * hp);
    this.toast(level.run.chase ? 'CAUGHT UP. HIS BOSS IS HERE' : 'ACROSS! NOW FIGHT'); frameCamera(1);
  },
  over(won, r) {
    const L = level, campaign = L.n !== undefined;
    if (runStats) { r.falls = runStats.falls; r.time += runStats.time; }
    const met = L.goals.map(([k, v]) => won && (k === 'falls' || k === 'time' ? r[k] <= v : r[k] >= v));
    const got = won ? 1 + met.filter(Boolean).length : 0, first = campaign && won && !(save.stars[L.n] > 0), rate = loadout().diff.coin;
    let coins = !won ? r.kos * 4 : campaign ? (first ? 1 : .3) * (120 + L.index * 35 + L.chapter * 250) + r.kos * 6 + got * 20 : r.kos * 8 + 150;
    if (L.type === 'endless') coins = r.kos * 8;
    if (won && L.ride) coins = 300 + L.stage * 80;
    if (won && L.sneak) coins = (250 + L.sneak * 40) * (r.silent ? 2 : 1);
    if (won && L.tower) coins = 100 + L.tower * 60;
    coins = Math.round(coins * rate);
    const extra = [], rankBefore = rankOf(save.xp);
    if (won && L.daily && save.daily !== today()) { save.daily = today(); coins += 500; extra.push('Daily reward +500'); }
    if (won && L.rush && save.rush !== week()) { save.rush = week(); coins += 1500; extra.push('Weekly reward +1500'); }
    if (L.type === 'endless' && r.kos > save.best) { save.best = r.kos; extra.push('New Endless record'); }
    if (won && ++save.chest.wins === 3) extra.unshift('Victory chest is ready');
    if (won && L.ride) save[L.ride] = Math.max(save[L.ride], L.stage);
    if (won && L.sneak) { save.sneak = Math.max(save.sneak, L.sneak); if (r.silent) extra.push('Never seen: double coins'); }
    if (won && L.tower) save.tower = Math.max(save.tower, L.tower);
    const room = won && L.secretRoom !== undefined && SECRET_OUTFIT[L.secretRoom];
    if (room && !save.outfits.includes(room)) { save.outfits.push(room); extra.unshift(`New style: ${OUTFITS.find(o => o.id === room).name}`); }
    for (const [t, c] of weekCount({ kos: r.kos, ...(won && L.ride ? { chase: 1 } : {}), ...(won && L.sneak && r.silent ? { sneak: 1 } : {}), ...(won && L.tower ? { floor: L.tower } : {}) })) extra.push(`${t} +${c}`);
    const ending = won && L.n === LEVELS.length - 1 && !save.ended;
    if (ending) { save.ended = true; save.outfits.push('dawn'); extra.unshift('New style: New Dawn'); }
    const secret = won && r.secret && !save.outfits.includes(SECRET_OUTFIT[SECRETS[L.n]]) ? SECRETS[L.n] : null;
    save.coins += coins; if (campaign && won) save.stars[L.n] = Math.max(save.stars[L.n] || 0, got);
    for (const [t, c] of record({ kos: r.kos, boss: r.boss, ringout: r.ringout, barrel: r.barrel, back: r.back, combo: r.best, wins: won ? 1 : 0 })) extra.push(`${t} +${c}`);
    save.xp += r.kos * 5 + got * 20;
    if (rankOf(save.xp) > rankBefore) { save.coins += 500; extra.push(`New rank: ${RANKS[rankOf(save.xp)]} +500`); }
    persist();
    lastRun = r;
    resultTimer = setTimeout(() => {
      shown = won;
      $('rTitle').textContent = won ? (L.n === LEVELS.length - 1 ? 'THE COLOUR RETURNS' : L.n !== undefined && L.index === 15 ? 'CHAPTER CLEARED' : 'ROOF CLEARED') : L.type === 'endless' ? `${r.kos} KNOCKED OUT` : 'THE THREAD SNAPPED';
      $('rStars').innerHTML = won && campaign ? starRow(got) : ''; $('rChest').textContent = won ? `Victory chest ${Math.min(3, save.chest.wins)}/3` : '';
      $('rStats').innerHTML = `${won && r.style ? `<span class="grade"><b>${r.style}</b>style</span>` : ''}<span><b>${r.kos}</b>KO</span><span><b>${r.best}</b>best combo</span><span><b>+${coins}</b>coins</span>`;
      $('rHint').innerHTML = [...(campaign ? L.goals.map(([k, v], i) => `${met[i] ? '★' : '☆'} ${GOAL_TEXT[k](v)}`) : []), ...extra.slice(0, 4), ...(won ? [] : ['Buy upgrades, then try again'])].join('<br>');
      const nxt = campaign && L.n < LEVELS.length - 1 && unlocked(L.n + 1);
      $('next').hidden = !(won && (nxt || L.ride || L.sneak || L.tower));
      $('next').textContent = L.tower ? 'NEXT FLOOR' : 'NEXT LEVEL';
      $('secretGo').hidden = secret === null; $('secretGo').dataset.room = secret ?? '';
      $('again').textContent = won ? 'REPLAY' : 'TRY AGAIN';
      $('again').classList.toggle('ghost', !$('next').hidden);
      if (ending) { storyNext = () => show('result'); $('storyText').innerHTML = ENDING.map((t, i) => `<p style="animation-delay:${i * .9}s">${t}</p>`).join(''); return show('story'); }
      show('result');
    }, won ? 1400 : 1100);
    won ? sfx.win() : sfx.lose();
  },
};
const game = new Game(scene, fx, hooks, world), run = new Run(scene, fx, hooks, game, world), ride = new Ride(scene, fx, hooks, game, world);
mode = game;
const clearInput = setupInput($('zone'), $('stick'), $('knob'), [...document.querySelectorAll('[data-act]')]);

// ---- screens
const SCREENS = ['modes', 'pages', 'backup', 'layout', 'home', 'levels', 'shop', 'upgrades', 'styles', 'goals', 'settings', 'result', 'pause', 'story'];
function show(name) {
  screen = name;
  for (const s of SCREENS) $(s).hidden = s !== name;
  document.body.classList.toggle('playing', name === 'play');
  document.body.classList.toggle('arranging', name === 'layout');
  const tabs = ['home', 'levels', 'shop', 'upgrades', 'styles'];
  $('nav').hidden = !tabs.includes(name); $('tip').hidden = true;
  for (const b of $('nav').children) b.classList.toggle('on', b.dataset.go === name);
  setAudio({ sound: save.sound, music: save.music, fight: name === 'play', ...(name === 'play' ? {} : { tune: 'home' }) });
  for (const el of document.querySelectorAll('.coins')) el.textContent = save.coins.toLocaleString('en');
  render[name]?.();
}
// the city regains colour as you clear it
const colour = () => .25 + .75 * Math.min(1, save.stars.filter(n => n > 0).length / 16);
function tidy() { clearTimeout(resultTimer); nums.splice(0).forEach(n => n.el.remove()); clearInput(); run.stop(); ride.stop(); mode = game; runStats = null; shown = null; }
function home() { tidy(); game.colour = colour(); game.reset(null, loadout()); show('home'); frameCamera(1); }
function play(L) {
  unlock(); const story = L.n !== undefined && STORY[L.n];
  if (story && !save.seen.includes(L.n)) { level = L; storyNext = null; $('storyText').innerHTML = story.map((t, i) => `<p style="animation-delay:${i * .5}s">${t}</p>`).join(''); return show('story'); }
  tidy(); level = L; game.colour = L.n !== undefined && L.chapter === 0 ? Math.max(colour(), .3 + L.index * .045) : colour();
  if (L.type === 'run') { mode = run; run.start(L, loadout()); } else if (L.type === 'ride') { mode = ride; ride.start(L, loadout()); } else game.reset({ ...L }, loadout());
  if (L.tower && L.hpFrac !== undefined) game.hero.hp = Math.min(game.hero.hpMax, game.hero.hpMax * (L.hpFrac / 100 + .3));
  show('play'); frameCamera(1);
  $('lname').textContent = L.n !== undefined ? `${L.chapter + 1}-${L.index + 1}. ${L.name}` : L.name; hooks.toast(L.goal.toUpperCase());
}
const starRow = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');
const card = (cls, data, title, info, tag) => `<button class="card ${cls}" ${data}><span><b>${title}</b><small>${info}</small></span><em>${tag}</em></button>`;
const coin = n => `${n} ●`;
const render = {
  home() { const L = LEVELS[nextLevel()]; $('playSub').textContent = unlocked(L.n) ? `${L.chapter + 1}-${L.index + 1} · ${L.name}` : `EARN ${CHAPTERS[L.chapter].need - stars()} MORE ★`;
    const r = rankOf(save.xp); $('rank').textContent = `${RANKS[r]} · ${stars()} ★`;
    const ready = save.chest.wins >= 3; $('chest').classList.toggle('ready', ready); $('chestSub').textContent = ready ? 'OPEN' : `CHEST ${save.chest.wins}/3`;
    $('dailySub').textContent = save.daily === today() ? 'DONE' : '+500'; $('rushSub').textContent = save.rush === week() ? 'DONE' : '+1500'; $('endSub').textContent = `BEST ${save.best}`; },
  levels() {
    const c = CHAPTERS[chapter], list = LEVELS.slice(chapter * 16, chapter * 16 + 16);
    if (!list.some(l => l.n === sel)) sel = (list.find(l => !(save.stars[l.n] > 0)) || list[15]).n;
    $('chName').textContent = c.name.toUpperCase();
    $('chSub').textContent = stars() < c.need ? `Needs ${c.need} ★ · you have ${stars()}` : `Chapter ${chapter + 1} of ${CHAPTERS.length} · ${list.reduce((s, l) => s + (save.stars[l.n] || 0), 0)}/48 ★`;
    $('chPrev').style.visibility = chapter ? 'visible' : 'hidden'; $('chNext').style.visibility = chapter < CHAPTERS.length - 1 ? 'visible' : 'hidden';
    $('map').innerHTML = cityMap(list, LEVELS[sel].index, l => ({ open: unlocked(l.n), stars: save.stars[l.n] || 0 }));
    $('fight').querySelector('b').textContent = unlocked(sel) ? 'FIGHT' : 'LOCKED'; $('fightSub').textContent = `${LEVELS[sel].name} · ${LEVELS[sel].goal}`; },
  shop() { $('shopList').innerHTML = WEAPONS.map(w => { const own = !w.id || save.weapons.includes(w.id), on = save.weapon === w.id, lv = save.wlevel[w.id] || 0;
    return card(on ? 'on' : '', `data-weapon="${w.id || ''}"`, w.name + (lv ? ` +${lv}` : ''), w.info, on ? 'EQUIPPED' : own ? 'EQUIP' : coin(w.price))
      + (on && w.id && lv < 5 ? card('sub', `data-forge="${w.id}"`, `Sharpen ${w.name}`, '+10% damage, +2 swings', coin(WEAPON_COST[lv])) : ''); }).join(''); },
  upgrades() { $('upList').innerHTML = UPGRADES.map(u => { const n = save.up[u.id], max = u.id === 'scarf' ? 5 : 8;
    return card('', `data-up="${u.id}"`, u.name, `${u.info}<br><span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`, n >= max ? 'MAX' : coin(UP_COST[n])); }).join('')
    + MOVES.map(m => card(save.moves.includes(m.id) ? 'on' : '', `data-move="${m.id}"`, m.name, m.info, save.moves.includes(m.id) ? 'LEARNED' : coin(m.price))).join(''); },
  styles() { $('styleList').innerHTML = OUTFITS.map(o => { const own = save.outfits.includes(o.id), on = save.outfit === o.id;
    return card(on ? 'on' : '', `data-outfit="${o.id}"`, o.name, `<i class="dot" style="background:#${o.body.toString(16).padStart(6, '0')}"></i><i class="dot" style="background:#${o.joint.toString(16).padStart(6, '0')}"></i>${o.secret && !own ? '<br>' + o.secret : ''}`, on ? 'WEARING' : own ? 'WEAR' : o.secret ? 'SECRET' : coin(o.price)); }).join(''); },
  goals() {
    const r = rankOf(save.xp), next = r < RANKS.length - 1 ? `${save.xp}/${rankXp(r + 1)} XP to ${RANKS[r + 1]}` : 'Top rank';
    const row = (text, have, n, reward, done) => card(done ? 'on' : '', '', text, `${Math.min(have, n)}/${n}`, done ? 'DONE' : coin(reward));
    $('goalList').innerHTML = card('', '', RANKS[r], next, `RANK ${r + 1}`) + '<h3>TODAY</h3>' + missions().map(m => row(m.text, m.have, m.n, m.reward, m.done)).join('')
      + '<h3>ACHIEVEMENTS</h3>' + ACHIEVEMENTS.filter(a => !save.got.includes(a.id)).filter((a, i, l) => l.findIndex(b => b.key === a.key) === i).map(a => row(a.text, progress(a.key), a.n, a.reward, false)).join('')
      + `<p class="tiny">${save.got.length} of ${ACHIEVEMENTS.length} earned</p>`;
    if (awards) requestAnimationFrame(() => $('goalList').querySelectorAll('h3')[1]?.scrollIntoView()); },
  backup() { $('code').value = code(); },
  modes() {
    const w = weekly(), row = (id, title, info, tag) => card('', `id="${id}"`, title, info, tag);
    $('modeList').innerHTML = row('mBike', 'Bike Chase', 'Kick riders off, catch their leader', `STAGE ${save.bike + 1}`) + row('mTruck', 'Truck Chase', 'Send its barrels back into it', `STAGE ${save.truck + 1}`)
      + row('mSneak', 'Silent Night', 'Unseen means double coins', `NIGHT ${save.sneak + 1}`) + row('mTower', 'Tower Climb', `Harder every floor. Best: ${save.tower}`, 'CLIMB')
      + card('', 'data-go="pages"', 'Story Pages', 'Break crates to find them', `${save.pages.length}/${PAGES.length}`)
      + '<h3>THIS WEEK</h3>' + WEEKLY.map(([k, text, n, reward]) => card(w.done[k] ? 'on' : '', '', text, `${Math.min(n, w.have[k] || 0)}/${n}`, w.done[k] ? 'DONE' : coin(reward))).join(''); },
  pages() { $('pageList').innerHTML = PAGES.map((t, i) => `<p>${i < save.pages.length ? t : `Page ${i + 1}. Not found yet.`}</p>`).join(''); },
  settings() { for (const k of ['sound', 'music', 'buzz', 'lefty']) $('set-' + k).classList.toggle('on', !!save[k]); $('diffName').textContent = DIFF[save.difficulty].name.toUpperCase(); },
  pause() { $('pauseGoals').innerHTML = level.n !== undefined ? level.goals.map(([k, v]) => '☆ ' + GOAL_TEXT[k](v)).join('<br>') : level.goal; },
};
function spend(cost) { if (save.coins < cost) { sfx.no(); note(`You need ${cost - save.coins} more coins`); return false; } save.coins -= cost; sfx.buy(); return true; }
// your own button places and size, kept with the save
function placeButtons() {
  for (const b of $('pad').children) { const [x, y] = save.layout?.[b.id] || [0, 0]; b.style.translate = `${x}px ${y}px`; b.style.scale = save.psize || 1; }
}
let drag = null;
$('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (screen !== 'layout' || !b) return; const [x, y] = save.layout?.[b.id] || [0, 0]; drag = { b, x, y, px: e.clientX, py: e.clientY }; b.setPointerCapture?.(e.pointerId); }, true);
addEventListener('pointermove', e => { if (!drag) return; const r = drag.b.getBoundingClientRect(), flip = save.lefty ? -1 : 1;
  let x = drag.x + (e.clientX - drag.px) * flip, y = drag.y + (e.clientY - drag.py); (save.layout ||= {})[drag.b.id] = [Math.round(Math.max(-innerWidth + 90, Math.min(40, x))), Math.round(Math.max(-innerHeight + 260, Math.min(40, y)))]; placeButtons(); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (drag) { drag = null; persist(); } });
const code = () => 'RT1.' + btoa(unescape(encodeURIComponent(JSON.stringify(save))));
function loadCode(text) {
  try { const data = JSON.parse(decodeURIComponent(escape(atob(text.trim().replace(/^RT1\./, '')))));
    if (!Array.isArray(data.stars) || typeof data.coins !== 'number') throw 0;
    Object.assign(save, data); persist(); placeButtons(); return true; } catch { return false; }
}
// a picture of the fight you just won, for your status
function share() {
  renderer.render(scene, camera);
  const src = $('c'), out = document.createElement('canvas'); out.width = 1080; out.height = 1350; const g = out.getContext('2d');
  const k = Math.max(out.width / src.width, out.height / src.height); g.drawImage(src, (out.width - src.width * k) / 2, (out.height - src.height * k) / 2, src.width * k, src.height * k);
  g.fillStyle = 'rgba(11,12,32,.82)'; g.fillRect(0, 0, 1080, 330); g.fillRect(0, 1060, 1080, 290);
  const say = (t, y, size, colour = '#fff') => { g.font = `italic 900 ${size}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = colour; g.fillText(t, 540, y, 1020); };
  say('RED THREAD', 130, 104, '#ff2a42'); say($('rTitle').textContent, 250, 60);
  say(lastRun ? `${lastRun.kos} KO · ${lastRun.best} best combo${lastRun.style ? ` · style ${lastRun.style}` : ''}` : '', 1160, 52, '#ffd45a'); say(level.name, 1260, 44);
  out.toBlob(async blob => { const file = new File([blob], 'red-thread.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: 'Red Thread' }); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
}
function note(t) { const el = $('note'); el.textContent = t; restart(el, 'show'); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.dataset.act) return;
  unlock(); const d = b.dataset;
  if (d.go) { sfx.tap(); if (d.go === 'home') return home(); awards = !!d.awards;
    if (d.go === 'levels') { sel = LEVELS[nextLevel()].n; chapter = LEVELS[sel].chapter; show('levels'); return scrollMap(); }
    return show(d.go); }
  if (b.id === 'chPrev' || b.id === 'chNext') { chapter += b.id === 'chNext' ? 1 : -1; sfx.tap(); show('levels'); return scrollMap(); }
  if (b.id === 'fight') { if (!unlocked(sel)) { sfx.no(); return note(stars() < CHAPTERS[chapter].need ? `Earn ${CHAPTERS[chapter].need - stars()} more stars` : 'Clear the level before it first'); } sfx.tap(); return play(LEVELS[sel]); }
  if (b.id === 'chest') { if (save.chest.wins < 3) { sfx.no(); return note(`Win ${3 - save.chest.wins} more fights to open it`); }
    const prize = 250 + Math.floor(Math.random() * 6) * 50 + rankOf(save.xp) * 40; save.chest = { wins: save.chest.wins - 3 }; save.coins += prize; sfx.buy(); note(`Chest: +${prize} coins`); persist(); return show('home'); }
  if (b.id === 'play') { sfx.tap(); const n = nextLevel(); if (unlocked(n)) return play(LEVELS[n]); sel = n; chapter = Math.floor(n / 16); show('levels'); return scrollMap(); }
  if (b.id === 'daily') { sfx.tap(); return play(dailyLevel()); }
  if (b.id === 'rush') { if (!(save.stars[3] > 0)) { sfx.no(); return note('Clear level 4 to open Boss Rush'); } sfx.tap(); return play(rushLevel()); }
  if (b.id === 'endless') { sfx.tap(); return play(endlessLevel()); }
  if (b.id === 'next') { sfx.tap(); return play(level.tower ? towerLevel(level.tower + 1, lastRun.hp) : level.ride ? rideLevel(level.ride, level.stage + 1) : level.sneak ? sneakLevel(level.sneak + 1) : LEVELS[level.n + 1]); }
  if (b.id === 'mBike' || b.id === 'mTruck') { sfx.tap(); const k = b.id === 'mBike' ? 'bike' : 'truck'; return play(rideLevel(k, save[k] + 1)); }
  if (b.id === 'mSneak') { sfx.tap(); return play(sneakLevel(save.sneak + 1)); }
  if (b.id === 'mTower') { sfx.tap(); return play(towerLevel(1)); }
  if (b.id === 'secretGo') { sfx.tap(); return play(secretLevel(+d.room)); }
  if (b.id === 'again' || b.id === 'restart') { sfx.tap(); return play(level.type === 'endless' ? endlessLevel() : level.rush ? rushLevel() : level.tower && shown === false ? towerLevel(1) : level); }
  if (b.id === 'storyGo') { sfx.tap(); if (storyNext) { const f = storyNext; storyNext = null; return f(); } save.seen.push(level.n); persist(); return play(level); }
  if (b.id === 'share') { sfx.tap(); return share(); }
  if (b.id === 'arrange') { sfx.tap(); return show('layout'); }
  if (d.size) { save.psize = Math.round(Math.max(.8, Math.min(1.3, (save.psize || 1) + d.size * .1)) * 10) / 10; sfx.tap(); placeButtons(); persist(); return; }
  if (b.id === 'layReset') { save.layout = {}; save.psize = 1; sfx.tap(); placeButtons(); persist(); return; }
  if (b.id === 'copyCode') { $('code').value = code(); $('code').select(); (navigator.clipboard?.writeText($('code').value) || Promise.reject()).then(() => note('Code copied'), () => note('Hold the code and copy it')); return; }
  if (b.id === 'loadCode') { if (!loadCode($('code').value)) { sfx.no(); return note('That code is not complete'); } sfx.buy(); note('Progress is back'); return home(); }
  if (b.id === 'pauseBtn') { clearInput(); return show('pause'); }
  if (b.id === 'resume') { sfx.tap(); return show('play'); }
  if (d.weapon !== undefined) { const w = WEAPONS.find(x => (x.id || '') === d.weapon);
    if (w.id && !save.weapons.includes(w.id)) { if (!spend(w.price)) return; save.weapons.push(w.id); } else sfx.tap(); save.weapon = w.id; }
  if (d.forge) { const n = save.wlevel[d.forge] || 0; if (n >= 5 || !spend(WEAPON_COST[n])) return; save.wlevel[d.forge] = n + 1; }
  if (d.up) { const n = save.up[d.up]; if (n >= (d.up === 'scarf' ? 5 : 8) || !spend(UP_COST[n])) return; save.up[d.up]++; }
  if (d.move) { const m = MOVES.find(x => x.id === d.move); if (save.moves.includes(m.id) || !spend(m.price)) return; save.moves.push(m.id); }
  if (d.outfit) { const o = OUTFITS.find(x => x.id === d.outfit);
    if (!save.outfits.includes(o.id)) { if (o.secret) { sfx.no(); return note(o.secret); } if (!spend(o.price)) return; save.outfits.push(o.id); } else sfx.tap(); save.outfit = o.id; game.reset(null, loadout()); }
  if (d.set) { if (d.set === 'difficulty') { const k = Object.keys(DIFF); save.difficulty = k[(k.indexOf(save.difficulty) + 1) % k.length]; } else save[d.set] = !save[d.set]; document.body.classList.toggle('lefty', save.lefty); sfx.tap(); }
  persist(); show(screen);
});

$('map').addEventListener('click', ev => { const g = ev.target.closest('[data-node]'); if (!g) return; unlock(); sfx.tap(); const n = +g.dataset.node;
  if (n === sel && unlocked(n)) return play(LEVELS[n]); sel = n; render.levels(); });
function scrollMap() { const box = $('mapScroll'), k = $('map').querySelector('svg').clientWidth / 360;
  box.scrollTop = 60 + nodeXY(LEVELS[sel].index)[1] * k - box.clientHeight * .55; }
// first fight: one hint at a time until each thing has been done
const TIPS = [['DRAG THE LEFT SIDE TO MOVE', () => Math.hypot(input.x, input.y) > .3], ['TAP HIT TO PUNCH', () => game.combo >= 2], ['TAP SCARF TO GRAB ONE', () => game.hero.state === 'whip'], ['TAP DODGE TO ROLL AWAY', () => game.hero.state === 'dodge'], ['HOLD BLOCK. TAP IT LATE TO PARRY', () => game.hero.state === 'block'], ['HOLD HIT, LET GO: HEAVY BLOW', () => game.used.has('heavy')]];
let tipAt = 0, tipWait = 0;
function tips(dt) {
  const on = !save.tut && level.n === 0 && mode === game && tipAt < TIPS.length;
  $('tip').hidden = !on; if (!on) return;
  text('tip', TIPS[tipAt][0]); tipWait += dt;
  if (tipWait > .8 && TIPS[tipAt][1]()) { tipAt++; tipWait = 0; if (tipAt === TIPS.length) { save.tut = true; persist(); } }
}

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
    const mv = game.mv, running = mode !== game;
    tx = h.x * (portrait ? .82 : .45) + (running ? 0 : mv.x * .18); ty = .7; tz = running ? -2.5 : h.z * .5 - .5 + mv.z * .15;
    wd = portrait ? Math.min(15.5, 8.6 / Math.sqrt(a) * .95) : 11; we = running ? .5 : portrait ? .64 : .55;
  } else {
    tx = h.x + (portrait ? 0 : sheet ? 2.4 : -1.7); ty = sheet ? (portrait ? -.5 : 1) : portrait ? .8 : 1.1; tz = h.z;
    wd = sheet && portrait ? 10.5 : portrait ? 7.8 : 6.6; we = .1;
  }
  const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * 6);
  if (inFight && mode === game && game.cine) { tx = look.x; tz = look.z; wd = dist; }
  look.x += (tx - look.x) * k; look.y += (ty - look.y) * k; look.z += (tz - look.z) * k; dist += (wd - dist) * k; elev += (we - elev) * k;
  const s = inFight ? mode.shake : 0;
  const cine = inFight && mode === game ? game.cine : null;
  if (cine) { const k = Math.min(1, dt * 7); look.x += (cine.at.x - look.x) * k; look.z += (cine.at.z - look.z) * k; look.y += (1.1 - look.y) * k; dist += (wd * (cine.zoom || .66) - dist) * k; }
  const near = inFight && mode === game ? 1 - (game.punch || 0) : 1, reach = dist * near;
  camera.position.set(look.x + (Math.random() - .5) * s, look.y + Math.sin(elev) * reach + (Math.random() - .5) * s, look.z + Math.cos(elev) * reach);
  camera.lookAt(look);
}

const WEAPON_NAME = { bat: 'NAIL BAT', blade: 'PLASMA BLADE', hammer: 'TITAN HAMMER', spear: 'LONG SPEAR', sticks: 'TWIN STICKS', chain: 'IRON CHAIN', bow: 'NIGHT BOW', knives: 'KNIVES' };
const text = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };
function drawHud(dt) {
  const h = game.hero, running = mode !== game;
  setAudio({ tune: running ? 'run' : game.enemies.some(e => e.k.boss && e.alive) ? 'boss' : level.place });
  $('hp').style.width = h.hp / h.hpMax * 100 + '%';
  text('wave', mode.objective());
  const c = running ? 0 : game.combo; text('hits', c > 1 ? `${c} HITS` : ''); text('grade', c >= 20 ? 'S' : c >= 12 ? 'A' : c >= 6 ? 'B' : c >= 3 ? 'C' : '');
  tips(dt);
  text('weap', h.rig.heldKind ? `${WEAPON_NAME[h.rig.heldKind]} · ${h.durability}` : '');
  const boss = running ? null : game.enemies.find(e => e.k.boss && e.alive);
  $('boss').hidden = !boss; if (boss) { text('bossName', boss.k.name); $('bossHp').style.width = boss.hp / boss.k.hp * 100 + '%'; }
  const friend = !running && game.friend; $('friend').hidden = !friend; if (friend) $('friendHp').style.width = friend.hp / friend.hpMax * 100 + '%';
  const throwing = !running && h.grab && h.grab.state === 'held' && h.dist(h.grab.pos) < 2.2, catchIt = !running && game.catchable();
  text('scarfText', running ? (mode.gapAhead(5) ? 'SWING' : 'SCARF') : catchIt ? 'CATCH' : throwing ? 'THROW' : 'SCARF');
  const hint = running ? mode.hint() : null;
  $('scarfBtn').classList.toggle('ready', !!(throwing || catchIt || hint === 'scarf'));
  $('hitBtn').classList.toggle('ready', hint === 'attack' || (!running && h.counterT > 0));
  $('dodgeBtn').classList.toggle('ready', hint === 'dodge');
  $('scarfBtn').style.setProperty('--cd', running || throwing || catchIt ? 0 : Math.max(0, h.cool / game.load.cool));
  $('dodgeBtn').style.setProperty('--cd', running ? 0 : Math.max(0, h.dcool / .55));
  $('rageBtn').hidden = running || h.rage < 100; text('rageText', SPECIAL[h.rig.heldKind || 'fists']);
  $('blockBtn').hidden = running; $('itemBtn').hidden = running || !game.item; text('itemText', game.item === 'smoke' ? 'SMOKE' : 'BOMB');
  $('allyBtn').hidden = running || game.allyUsed; $('rageFill').style.width = (running ? 0 : h.rage) + '%';
  drawArrows(running);
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.age += dt; n.p.y += dt * 1.2;
    v.copy(n.p).project(camera); n.el.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`;
    n.el.style.opacity = Math.min(1, (.7 - n.age) * 3);
    if (n.age > .7) { n.el.remove(); nums.splice(i, 1); } }
  const bars = $('bars'); let i = 0;
  for (const e of game.enemies) {
    if (running || !e.alive || e.hp >= e.k.hp || e.k.boss) continue;
    v.set(e.pos.x, e.pos.y + 2.35 * e.rig.style.size, e.pos.z).project(camera);
    const b = bars.children[i] || bars.appendChild(Object.assign(document.createElement('i'), { innerHTML: '<b></b>' })); i++;
    b.style.display = 'block'; b.style.transform = `translate(${(v.x + 1) / 2 * innerWidth - 24}px,${(1 - v.y) / 2 * innerHeight}px)`;
    b.firstChild.style.width = Math.max(0, e.hp / e.k.hp * 100) + '%';
  }
  for (; i < bars.children.length; i++) bars.children[i].style.display = 'none';
}

// arrows at the screen edge point to enemies you cannot see
function drawArrows(running) {
  const box = $('arrows'); let i = 0;
  if (!running) for (const e of game.enemies) {
    if (!e.alive) continue; v.set(e.pos.x, 1, e.pos.z).project(camera);
    if (Math.abs(v.x) < .98 && Math.abs(v.y) < .9) continue;
    const k = Math.max(Math.abs(v.x) / .9, Math.abs(v.y) / .7, 1), x = (v.x / k + 1) / 2 * innerWidth, y = (1 - v.y / k) / 2 * innerHeight;
    const a = box.children[i] || box.appendChild(document.createElement('i')); i++;
    a.style.display = 'block'; a.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${Math.atan2(-v.y, v.x)}rad)`;
  }
  for (; i < box.children.length; i++) box.children[i].style.display = 'none';
}
let paused = false, last = 0, frames = 0, slowTime = 0;
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; if (document.hidden && screen === 'play') { clearInput(); show('pause'); } });
function step(dt) { if (screen === 'shop' || screen === 'styles') game.hero.face += dt * .9;
  if (screen !== 'pause') mode.update(dt); game.eye = camera.position; frameCamera(dt); if (screen === 'play') drawHud(dt); }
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

document.body.classList.toggle('lefty', save.lefty); placeButtons();
if (!navigator.vibrate) $('set-buzz').hidden = true;
const bonus = dailyLogin(); record({});
home(); if (bonus) setTimeout(() => note(`Day ${save.streak} reward: +${bonus} coins`), 1400);
game.update(1 / 60); renderer.render(scene, camera);
if (new URLSearchParams(location.search).has('test')) window.__t = { render: () => show(screen), game, run, ride, rideLevel, sneakLevel, towerLevel, secretLevel, input, play, home, show, LEVELS, dailyLevel, rushLevel, endlessLevel, mode: () => mode, step, save, audioState, draw: () => renderer.render(scene, camera) };
else requestAnimationFrame(loop);
// hand over from the splash once the first picture is on screen
setTimeout(() => { const s = $('splash'); s.classList.add('gone'); setTimeout(() => s.remove(), 450); }, Math.max(0, 1100 - performance.now()));
if ('serviceWorker' in navigator && window.isSecureContext) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && screen === 'home') location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
