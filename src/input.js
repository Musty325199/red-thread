// Left side of the screen: move stick. Right side: buttons. Keys work on a computer.
export const input = { x: 0, y: 0, pressed: {} };
export function setupInput(zone, stick, knob, buttons, onAny) {
  let id = null, ox = 0, oy = 0; const R = 52;
  const end = e => { if (e.pointerId !== id) return; id = null; input.x = input.y = 0; stick.classList.remove('on'); };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); onAny(); if (id !== null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY;
    try { zone.setPointerCapture(id); } catch {}
    stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)'; });
  zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    input.x = dx / R; input.y = dy / R; knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; });
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
  for (const b of buttons) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onAny(); input.pressed[b.dataset.act] = performance.now(); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110); });
  const keys = {}; const map = { j: 'attack', k: 'scarf', l: 'dodge', ' ': 'dodge' };
  const dir = () => { input.x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0); input.y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); };
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); onAny(); if (map[k]) input.pressed[map[k]] = performance.now(); keys[k] = true; dir(); });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; dir(); });
  addEventListener('blur', () => { for (const k in keys) delete keys[k]; input.x = input.y = 0; id = null; stick.classList.remove('on'); });
}
// a press stays "live" briefly, so tapping early in a combo still counts
export function take(act, ms = 260) {
  const t = input.pressed[act]; if (t && performance.now() - t < ms) { delete input.pressed[act]; return true; } return false;
}
