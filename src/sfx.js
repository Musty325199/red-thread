// All sound and music is made in code, so there are no audio files to download.
let ac, fxOut, musicOut, noise, timer, step = 0, nextAt = 0;
const opts = { sound: true, music: true, fight: false };

// iPhone: without this the ring/silent switch mutes web games completely.
function session() { try { if (navigator.audioSession) navigator.audioSession.type = opts.sound || opts.music ? 'playback' : 'ambient'; } catch {} }
export function unlock() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  if (!ac) {
    session(); ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    fxOut = ac.createGain(); fxOut.connect(comp); musicOut = ac.createGain(); musicOut.connect(comp);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start(0);
    apply(); timer = setInterval(schedule, 90);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
// iOS only lets sound start from a finished tap
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, unlock, true);
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume().catch(() => {}); });
function apply() { session(); if (!ac) return; fxOut.gain.value = opts.sound ? .9 : 0; musicOut.gain.value = opts.music ? .34 : 0; }
export function setAudio(o) { Object.assign(opts, o); apply(); }
export const audioState = () => ac;

function tone(f0, f1, dur, vol, type = 'sine', at = 0, out = fxOut) {
  if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function hiss(dur, vol, f0, f1, type = 'bandpass', at = 0, out = fxOut) {
  if (!ac || ac.state !== 'running') return; const t = at || ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + dur);
}
// a small loop in A minor: calm on the home screen, drums when fighting. Every place and the bosses have their own tune
const BASS = [110, 0, 110, 0, 131, 0, 110, 0, 87, 0, 87, 0, 98, 0, 98, 82];
const PLUCK = [440, 0, 0, 523, 0, 0, 659, 0, 0, 587, 0, 523, 0, 0, 494, 0, 440, 0, 0, 0, 392, 0, 330, 0, 0, 0, 392, 0, 440, 0, 0, 0];
// speed, key (times the A minor notes), melody voice, how far the melody is shifted along, drum pattern
const TUNES = {
  home: [104, 1, 'square', 0, 4], roof: [108, 1, 'square', 0, 4], market: [116, 1.122, 'square', 3, 4], site: [112, .891, 'sawtooth', 6, 4], train: [132, 1, 'square', 9, 2],
  harbour: [98, .794, 'triangle', 3, 4], temple: [92, 1.189, 'triangle', 6, 4], subway: [124, .749, 'sawtooth', 16, 4], highway: [138, 1.122, 'square', 12, 2], factory: [118, .667, 'sawtooth', 19, 2],
  snow: [88, 1.335, 'sine', 9, 8], sky: [120, 1.498, 'triangle', 0, 4], boss: [142, .707, 'sawtooth', 3, 2], run: [146, 1.122, 'square', 12, 2],
};
function schedule() {
  if (!ac || ac.state !== 'running' || !opts.music) return;
  const [bpm, key, voice, shift, beat] = TUNES[opts.tune] || TUNES.home, len = 60 / bpm / 2; if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
  while (nextAt < ac.currentTime + .25) {
    const i = step % 16, t = nextAt, b = BASS[i] * key, p = PLUCK[(step + shift) % 32] * key, soft = voice === 'sawtooth' ? .09 : voice === 'square' ? .16 : .3;
    if (b) tone(b, b, len * 1.6, .5, 'triangle', t, musicOut);
    if (p) tone(p, p, len * 2.2, soft, voice, t, musicOut);
    if (opts.fight) {
      if (i % beat === 0) tone(130, 45, .16, .9, 'sine', t, musicOut);
      if (i % 8 === 4) hiss(.12, .5, 2400, 900, 'bandpass', t, musicOut);
      if (i % 2 === 1) hiss(.035, .22, 7000, 6000, 'highpass', t, musicOut);
    }
    nextAt += len; step++;
  }
}
const chord = (list, gap, vol) => { if (!ac) return; list.forEach((f, i) => tone(f, f * .98, .25, vol, 'triangle', ac.currentTime + i * gap + .001)); };
export const sfx = {
  swish: () => hiss(.14, .3, 900, 3200),
  // a short "huh" from whoever was hit; bigger bodies sound lower
  grunt: k => { const f = (150 + Math.random() * 60) * k; tone(f, f * .62, .13, .32, 'sawtooth'); hiss(.1, .22, 900 * k, 500 * k); },
  crack: () => { hiss(.12, .9, 3200, 900); hiss(.3, .5, 900, 200, 'lowpass'); },
  zap:   () => { tone(1800, 200, .18, .35, 'sawtooth'); hiss(.14, .5, 6000, 2000, 'highpass'); },
  hit:   () => { tone(190, 60, .14, .9); hiss(.08, .7, 2600, 500, 'lowpass'); },
  heavy: () => { tone(130, 36, .32, 1); hiss(.2, .9, 1800, 200, 'lowpass'); },
  whip:  () => { if (!ac) return; hiss(.16, .45, 500, 4200); hiss(.05, 1, 5200, 3000, 'highpass', ac.currentTime + .13); },
  snatch:() => chord([420, 900, 1300], .07, .3),
  hurt:  () => { tone(230, 90, .2, .55, 'sawtooth'); tone(320, 180, .16, .25, 'square'); },
  warn:  () => tone(880, 660, .12, .2, 'square'),
  boom:  () => { tone(90, 28, .7, 1); hiss(.7, 1, 1800, 90, 'lowpass'); },
  tap:   () => tone(620, 760, .06, .25, 'triangle'),
  buy:   () => chord([784, 988, 1319], .07, .35),
  no:    () => tone(180, 140, .14, .3, 'square'),
  win:   () => chord([523, 659, 784, 1047], .12, .4),
  lose:  () => chord([330, 262, 196], .2, .4),
};
