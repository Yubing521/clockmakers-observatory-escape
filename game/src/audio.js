// Tiny WebAudio synth: clicks, lock clunks and a small victory arpeggio.
// No audio files, no network. Created lazily on first user gesture so
// browsers do not block the AudioContext.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.12, when = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur = 0.08, gain = 0.08, when = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0.05, 'triangle', 0.06); },
  key() { tone(880, 0.06, 'square', 0.035); },
  dialTick() { noise(0.04, 0.05); tone(320, 0.05, 'triangle', 0.05); },
  drawer() { noise(0.22, 0.1); tone(140, 0.2, 'sawtooth', 0.03); },
  lamp() { tone(1180, 0.07, 'sine', 0.07); tone(1560, 0.09, 'sine', 0.05, 0.06); },
  pickup() { tone(740, 0.09, 'triangle', 0.09); tone(1108, 0.12, 'triangle', 0.08, 0.08); },
  wrong() { tone(196, 0.18, 'sawtooth', 0.06); tone(185, 0.22, 'sawtooth', 0.06, 0.1); },
  unlock() {
    noise(0.07, 0.12);
    tone(392, 0.14, 'triangle', 0.1, 0.05);
    tone(587, 0.16, 'triangle', 0.1, 0.16);
    tone(784, 0.22, 'triangle', 0.09, 0.28);
  },
  door() { noise(0.5, 0.07); tone(98, 0.5, 'sine', 0.08); },
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, i * 0.13));
  },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
