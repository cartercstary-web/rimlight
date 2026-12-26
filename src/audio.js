// All sound is synthesised in the browser; there are no audio files.
let ac, master, noise, crowdGain, muted = false;
export function initAudio() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; crowdGain = ac.createGain(); crowdGain.gain.value = 0.022; s.connect(f).connect(crowdGain).connect(master); s.start();
}
export const isMuted = () => muted;
export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.8; }
export function suspend(v) { if (ac) v ? ac.suspend() : ac.resume(); }
function env(g, v, a, d) { const t = ac.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f0, f1, v, d, a = 0.003) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, ac.currentTime); o.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + d); env(g, v, a, d); o.connect(g).connect(master); o.start(); o.stop(ac.currentTime + a + d + 0.05); }
function hiss(type, f0, f1, q, v, d, a = 0.004) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, ac.currentTime); f.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + d); env(g, v, a, d); s.connect(f).connect(g).connect(master); s.start(0, Math.random()); s.stop(ac.currentTime + a + d + 0.05); }
export const sfx = {
  bounce: (v = 0.5) => ac && (tone('sine', 150, 62, 0.42 * v, 0.12), hiss('lowpass', 900, 300, 1, 0.12 * v, 0.05)),
  swish: () => ac && hiss('bandpass', 3800, 1300, 0.8, 0.5, 0.32, 0.03),
  rim: (v = 0.5) => ac && [412, 655, 1040].forEach((f, i) => tone('triangle', f, f * 0.985, 0.2 * v / (i + 1), 0.35)),
  board: () => ac && (tone('sine', 190, 110, 0.3, 0.12), hiss('lowpass', 700, 200, 1, 0.2, 0.07)),
  dunk: () => ac && (tone('sine', 120, 38, 0.8, 0.35), sfx.rim(1), hiss('lowpass', 1600, 200, 1, 0.5, 0.25)),
  whistle: () => ac && (tone('square', 2350, 2300, 0.05, 0.28), tone('sine', 2480, 2420, 0.1, 0.28)),
  buzzer: () => ac && (tone('sawtooth', 220, 218, 0.22, 0.85), tone('square', 277, 275, 0.1, 0.85)),
  squeak: () => ac && tone('sine', 1500, 2250, 0.05, 0.08),
  crack: (v = 1) => ac && (hiss('bandpass', 2600, 700, 0.8, 0.5 + 0.35 * Math.min(1.2, v), 0.07, 0.001), tone('triangle', 620, 210, 0.35, 0.09, 0.001)),
  whoosh: () => ac && hiss('bandpass', 700, 1900, 1.2, 0.16, 0.16, 0.05),
  glove: () => ac && (hiss('lowpass', 1300, 260, 1, 0.45, 0.07, 0.001), tone('sine', 210, 90, 0.25, 0.08)),
  slap: () => ac && hiss('bandpass', 1500, 500, 1, 0.55, 0.08),
  fire: () => ac && (tone('sawtooth', 180, 620, 0.1, 0.45), setTimeout(() => tone('triangle', 990, 1480, 0.12, 0.3), 120)),
  perfect: () => ac && (tone('triangle', 880, 884, 0.12, 0.16), setTimeout(() => tone('triangle', 1320, 1326, 0.12, 0.28), 65)),
  ui: () => ac && tone('triangle', 520, 660, 0.08, 0.07),
  tick: () => ac && tone('square', 900, 890, 0.04, 0.07),
  cheer: (v = 1) => { if (!ac) return; const t = ac.currentTime, g = crowdGain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.05 + 0.2 * v, t + 0.15); g.exponentialRampToValueAtTime(0.022, t + 1.4 + v); },
};
