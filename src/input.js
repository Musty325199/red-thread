// Thumb stick on one side, buttons on the other. Keys work on a computer.
export const input = { x: 0, y: 0, pressed: {}, held: {} };
export function setupInput(zone, stick, knob, buttons) {
  let id = null, ox = 0, oy = 0; const R = 50;
  const rest = () => { id = null; input.x = input.y = 0; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; knob.style.transform = 'translate(-50%,-50%)'; };
  const move = e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > R * 1.5) { ox += dx * (1 - R * 1.5 / d); oy += dy * (1 - R * 1.5 / d); dx = e.clientX - ox; dy = e.clientY - oy; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; }   // the stick follows your thumb
    const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
    input.x = l < 7 ? 0 : dx / R; input.y = l < 7 ? 0 : dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY;
    try { zone.setPointerCapture(id); } catch {}
    stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); });
  zone.addEventListener('pointermove', move);
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, e => { if (e.pointerId === id) rest(); });
  for (const b of buttons) {
    const act = b.dataset.act, up = () => { input.held[act] = false; b.classList.remove('hit'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); input.pressed[act] = performance.now(); input.held[act] = true; b.classList.add('hit'); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const keys = {}, map = { j: 'attack', k: 'scarf', l: 'dodge', ' ': 'dodge', i: 'block', o: 'item', u: 'ally', h: 'rage' };
  const dir = () => { input.x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); input.y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); };
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (map[k]) { if (!e.repeat) input.pressed[map[k]] = performance.now(); input.held[map[k]] = true; } keys[k] = true; dir(); });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (map[k]) input.held[map[k]] = false; keys[k] = false; dir(); });
  const clear = () => { for (const k in keys) delete keys[k]; input.held = {}; input.pressed = {}; rest(); };
  addEventListener('blur', clear);
  return clear;
}
// a press stays "live" briefly, so tapping early in a combo still counts
export function take(act, ms = 260) {
  const t = input.pressed[act]; if (t && performance.now() - t < ms) { delete input.pressed[act]; return true; } return false;
}
