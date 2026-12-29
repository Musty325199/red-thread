// All sounds are made in code, so there are no audio files to download.
let ac, out, noise;
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function hiss(dur, vol, f0, f1, type = 'bandpass', at = 0) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + dur);
}
export const sfx = {
  swish: () => hiss(.14, .25, 900, 3200),
  hit:   () => { tone(170, 55, .14, .8); hiss(.07, .6, 2200, 500, 'lowpass'); },
  heavy: () => { tone(120, 34, .32, 1); hiss(.18, .8, 1600, 200, 'lowpass'); },
  whip:  () => { hiss(.16, .4, 500, 4200); hiss(.05, .9, 5200, 3000, 'highpass', .13); },
  snatch:() => { tone(420, 900, .1, .25, 'triangle'); tone(900, 1300, .1, .2, 'triangle', .08); },
  hurt:  () => tone(230, 90, .2, .5, 'sawtooth'),
  warn:  () => tone(880, 660, .12, .18, 'square'),
  boom:  () => { tone(90, 28, .7, 1); hiss(.7, 1, 1800, 90, 'lowpass'); },
  win:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * .99, .22, .3, 'triangle', i * .12)),
  lose:  () => [330, 262, 196].forEach((f, i) => tone(f, f * .95, .32, .3, 'triangle', i * .2)),
};
