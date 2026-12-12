// audio.js — all sound is synthesized with WebAudio: card whooshes, hits,
// shell clangs, deaths, UI ticks, and a slow two-oscillator ambient pad in
// D minor that sounds like light humming through deep water. No audio files.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startPad();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, ctx.currentTime + 0.15);
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.15, freq = 900, q = 0.8, delay = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click: () => tone(660, 0.07, { type: 'triangle', gain: 0.08 }),
  hover: () => tone(880, 0.04, { type: 'sine', gain: 0.025 }),
  draw: () => noise(0.12, { gain: 0.06, freq: 1800, slide: 900 }),
  playCard: () => { noise(0.16, { gain: 0.12, freq: 700, slide: 1400 }); tone(392, 0.14, { type: 'triangle', gain: 0.08 }); },
  hit: (big = false) => {
    noise(big ? 0.3 : 0.16, { gain: big ? 0.3 : 0.18, freq: big ? 300 : 520, slide: -260 });
    tone(big ? 82 : 118, big ? 0.32 : 0.18, { type: 'sine', gain: big ? 0.34 : 0.2, slide: -40 });
  },
  blocked: () => { tone(1240, 0.16, { type: 'square', gain: 0.05 }); tone(1860, 0.1, { type: 'sine', gain: 0.07 }); },
  burn: () => noise(0.28, { gain: 0.1, freq: 2400, q: 0.4, slide: -1200 }),
  poison: () => tone(300, 0.24, { type: 'sawtooth', gain: 0.05, slide: -160 }),
  buff: () => { tone(523, 0.16, { type: 'triangle', gain: 0.1 }); tone(784, 0.22, { type: 'triangle', gain: 0.1, delay: 0.09 }); },
  debuff: () => { tone(392, 0.18, { type: 'triangle', gain: 0.1 }); tone(262, 0.26, { type: 'triangle', gain: 0.1, delay: 0.1 }); },
  death: () => { tone(220, 0.5, { type: 'sawtooth', gain: 0.09, slide: -170 }); noise(0.45, { gain: 0.12, freq: 420, slide: -300 }); },
  hurt: () => { tone(146, 0.22, { type: 'sine', gain: 0.26, slide: -50 }); noise(0.14, { gain: 0.14, freq: 640 }); },
  gold: () => { tone(1568, 0.1, { type: 'sine', gain: 0.09 }); tone(2093, 0.16, { type: 'sine', gain: 0.09, delay: 0.07 }); },
  heal: () => { tone(587, 0.3, { type: 'sine', gain: 0.1 }); tone(880, 0.36, { type: 'sine', gain: 0.08, delay: 0.12 }); },
  turn: () => tone(494, 0.12, { type: 'triangle', gain: 0.09 }),
  victory: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.12, delay: i * 0.14 })),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.11, delay: i * 0.2 })),
  boss: () => { tone(65, 1.1, { type: 'sine', gain: 0.34 }); tone(98, 1.1, { type: 'triangle', gain: 0.16, delay: 0.08 }); },
};

// Ambient pad: detuned sines through a slow filter LFO, very quiet.
function startPad() {
  if (!ctx || padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 240;
  lfo.connect(lfoGain).connect(filter.frequency);
  const oscs = [146.83, 220, 293.66, 349.23].map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i < 2 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = i % 2 ? 5 : -5;
    const og = ctx.createGain();
    og.gain.value = i < 2 ? 0.6 : 0.22;
    osc.connect(og).connect(filter);
    osc.start();
    return osc;
  });
  filter.connect(gain).connect(master);
  lfo.start();
  padNodes = { gain, oscs, lfo };
}
