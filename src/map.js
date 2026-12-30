// The city map: your red thread runs from roof to roof and colour comes back behind it.
const BLOCKS = [['#8a6ab8', '#3a2a66', '#57408c'], ['#e08a5a', '#7a3a3a', '#a8554a'], ['#5aa0a8', '#23505c', '#347380']];
const DEAD = ['#4a4d5e', '#24262f', '#33353f'];
const STEP = 96, H = 16 * STEP + 130;
export const nodeXY = i => [[96, 210, 292, 224, 110, 76, 180, 288, 250, 138, 70, 160, 282, 262, 146, 196][i], H - 100 - i * STEP];
const iso = (x, y, h, [top, left, right], lit, r) => {
  let s = `<path d="M${x} ${y - h}l18 -9 18 9 -18 9z" fill="${top}"/><path d="M${x} ${y - h}l18 9v${h}l-18 -9z" fill="${left}"/><path d="M${x + 18} ${y - h + 9}l18 -9v${h}l-18 9z" fill="${right}"/>`;
  for (let j = 6; j < h - 4; j += 10) if (r() < .65) s += `<path d="M${x + 24} ${y - h + 12 + j}l8 -4v4l-8 4z" fill="${lit ? '#ffd28a' : '#565a6c'}"/>`;
  return s;
};
// levels: the sixteen of one chapter. info(level) -> { open, stars }
export function cityMap(levels, sel, info) {
  let seed = 3 + levels[0].chapter * 17; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nodes = levels.map((_, i) => nodeXY(i)), done = levels.filter(l => info(l).stars > 0).length;
  let art = '';
  for (let row = 0; row < H / 50; row++) for (let k = -1; k < 7; k++) {
    const x = k * 62 + (row % 2) * 31 + r() * 9, y = 60 + row * 50 + r() * 8, h = 12 + r() * 38, p = BLOCKS[Math.floor(r() * 3)];
    if (nodes.some(([a, b]) => Math.abs(x + 18 - a) < 38 && y - b > -20 && y - h - b < 34)) continue;
    const lit = y > H - 100 - done * STEP + 30;
    art += iso(x, y, h, lit ? p : DEAD, lit, r);
  }
  const path = n => n.map(([x, y], i) => i ? `Q${(x + n[i - 1][0]) / 2 + (i % 2 ? 30 : -30)} ${(y + n[i - 1][1]) / 2} ${x} ${y}` : `M${x} ${y}`).join('');
  const red = path(nodes.slice(0, Math.min(done + 1, 16)));
  const pins = levels.map((l, i) => {
    const [x, y] = nodes[i], { open, stars } = info(l), on = i === sel, big = i % 4 === 3;
    return `<g data-node="${l.n}" class="node"><ellipse cx="${x}" cy="${y + 16}" rx="26" ry="9" fill="#0008"/>
      ${on ? `<circle class="ring" cx="${x}" cy="${y}" r="33" fill="none" stroke="#ffd45a" stroke-width="3"/>` : ''}
      <circle cx="${x}" cy="${y}" r="${big ? 27 : 23}" fill="${on ? '#e8182f' : open ? '#1b1e4d' : '#2b2d36'}" stroke="${big ? '#ff9a3a' : open ? '#fff' : '#666a78'}" stroke-width="${big ? 4 : 3}"/>
      <text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${open ? '#fff' : '#8a8e9c'}">${i + 1}</text>
      ${stars ? `<text x="${x}" y="${y + 40}" text-anchor="middle" font-size="13" fill="#ffd45a" class="halo">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</text>` : ''}
      <text x="${x}" y="${y - (big ? 36 : 32)}" text-anchor="middle" font-size="11" fill="${open ? '#fff' : '#9a9eac'}" class="halo">${l.name}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 360 ${H}" width="100%">${art}<path d="${path(nodes)}" fill="none" stroke="#8a8e9c" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/>
    <path d="${red}" fill="none" stroke="#0b0c20" stroke-width="10" stroke-linecap="round"/><path d="${red}" fill="none" stroke="#ff2a42" stroke-width="5.5" stroke-linecap="round"/>${pins}</svg>`;
}
