let ctx = null;
let master = null;
let noiseBuffer = null;
let ambienceStarted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -12;
    master.knee.value = 18;
    master.ratio.value = 5;
    master.attack.value = 0.003;
    master.release.value = 0.2;
    const out = ctx.createGain();
    out.gain.value = 0.5;
    master.connect(out);
    out.connect(ctx.destination);

    const len = Math.floor(ctx.sampleRate * 2);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } catch (e) {
    ctx = null;
  }
}

function connectEnv(node, gainValue, attack, dur, when = 0) {
  const t = ctx.currentTime + when;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(g);
  g.connect(master);
  return { g, t };
}

function noiseHit({ dur = 0.15, gain = 0.5, type = 'bandpass', freq = 1000, q = 0.8, freqEnd = null, when = 0 }) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const t = ctx.currentTime + when;
  if (freqEnd !== null) filter.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  src.connect(filter);
  connectEnv(filter, gain, 0.004, dur, when);
  src.start(t, Math.random() * 1.2);
  src.stop(t + dur + 0.02);
}

function tone({ freq = 100, freqEnd = 50, dur = 0.15, gain = 0.4, type = 'sine', when = 0, attack = 0.004 }) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  const t = ctx.currentTime + when;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), t + dur);
  connectEnv(osc, gain, attack, dur, when);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playShot(kind) {
  if (!ctx) return;
  if (kind === 'pistol') {
    noiseHit({ dur: 0.14, gain: 0.55, type: 'bandpass', freq: 1500, q: 0.6, freqEnd: 500 });
    noiseHit({ dur: 0.05, gain: 0.4, type: 'highpass', freq: 2800 });
    tone({ freq: 170, freqEnd: 55, dur: 0.16, gain: 0.55 });
  } else if (kind === 'shotgun') {
    noiseHit({ dur: 0.36, gain: 0.9, type: 'lowpass', freq: 2400, freqEnd: 320, q: 0.5 });
    noiseHit({ dur: 0.08, gain: 0.7, type: 'highpass', freq: 1600 });
    tone({ freq: 105, freqEnd: 36, dur: 0.34, gain: 0.95 });
    // Pump action
    noiseHit({ dur: 0.045, gain: 0.25, type: 'bandpass', freq: 900, q: 2, when: 0.42 });
    noiseHit({ dur: 0.055, gain: 0.3, type: 'bandpass', freq: 600, q: 2, when: 0.56 });
  } else {
    noiseHit({ dur: 0.09, gain: 0.42, type: 'bandpass', freq: 1900, q: 0.7, freqEnd: 700 });
    noiseHit({ dur: 0.03, gain: 0.28, type: 'highpass', freq: 3400 });
    tone({ freq: 150, freqEnd: 60, dur: 0.1, gain: 0.38 });
  }
}

export function playDry() {
  noiseHit({ dur: 0.03, gain: 0.2, type: 'bandpass', freq: 2300, q: 4 });
}

export function playReload(kind = 'pistol') {
  if (!ctx) return;
  const d = kind === 'shotgun' ? 0.42 : 0.3;
  noiseHit({ dur: 0.035, gain: 0.26, type: 'bandpass', freq: 1800, q: 3, when: 0.08 });
  noiseHit({ dur: 0.045, gain: 0.32, type: 'bandpass', freq: 700, q: 2.4, when: d });
  noiseHit({ dur: 0.05, gain: 0.35, type: 'bandpass', freq: 1100, q: 2.6, when: d + 0.3 });
  noiseHit({ dur: 0.04, gain: 0.3, type: 'bandpass', freq: 2400, q: 3, when: d + 0.62 });
  tone({ freq: 640, freqEnd: 460, dur: 0.03, gain: 0.08, type: 'square', when: d + 0.62 });
}

export function playHit(headshot = false) {
  if (!ctx) return;
  noiseHit({ dur: 0.09, gain: 0.42, type: 'lowpass', freq: 520, q: 1.2 });
  tone({ freq: headshot ? 210 : 130, freqEnd: 45, dur: 0.12, gain: headshot ? 0.5 : 0.35 });
  if (headshot) {
    noiseHit({ dur: 0.035, gain: 0.35, type: 'bandpass', freq: 2800, q: 3 });
    tone({ freq: 1250, freqEnd: 900, dur: 0.035, gain: 0.07, type: 'triangle' });
  }
}

export function playGroan() {
  if (!ctx) return;
  const base = 62 + Math.random() * 46;
  const osc = ctx.createOscillator();
  osc.type = Math.random() < 0.5 ? 'sawtooth' : 'square';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 360 + Math.random() * 180;
  const t = ctx.currentTime;
  const dur = 0.45 + Math.random() * 0.55;
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.linearRampToValueAtTime(base * (0.68 + Math.random() * 0.2), t + dur);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 8 + Math.random() * 9;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 9;
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  osc.connect(filter);
  connectEnv(filter, 0.055, 0.08, dur);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + dur + 0.03);
  lfo.stop(t + dur + 0.03);
}

export function playHurt() {
  if (!ctx) return;
  noiseHit({ dur: 0.2, gain: 0.45, type: 'lowpass', freq: 420, freqEnd: 140 });
  tone({ freq: 95, freqEnd: 42, dur: 0.3, gain: 0.6 });
}

export function playPickup() {
  if (!ctx) return;
  tone({ freq: 660, freqEnd: 660, dur: 0.08, gain: 0.12, type: 'triangle' });
  tone({ freq: 990, freqEnd: 990, dur: 0.1, gain: 0.12, type: 'triangle', when: 0.08 });
}

export function playEmptyClick() {
  noiseHit({ dur: 0.035, gain: 0.22, type: 'bandpass', freq: 1500, q: 4 });
}

export function playBeep() {
  if (!ctx) return;
  tone({ freq: 1560, freqEnd: 1560, dur: 0.07, gain: 0.07, type: 'sine' });
  tone({ freq: 1900, freqEnd: 1900, dur: 0.1, gain: 0.07, type: 'sine', when: 0.11 });
}

export function playStep(sprint = false) {
  if (!ctx) return;
  noiseHit({ dur: 0.06, gain: sprint ? 0.11 : 0.075, type: 'lowpass', freq: 230 + Math.random() * 120, q: 0.6 });
}

export function playSwitch() {
  if (!ctx) return;
  noiseHit({ dur: 0.04, gain: 0.2, type: 'bandpass', freq: 1400, q: 3 });
  noiseHit({ dur: 0.05, gain: 0.22, type: 'bandpass', freq: 850, q: 2, when: 0.14 });
}

export function playWaveClear() {
  if (!ctx) return;
  tone({ freq: 520, freqEnd: 520, dur: 0.12, gain: 0.1, type: 'triangle' });
  tone({ freq: 780, freqEnd: 780, dur: 0.18, gain: 0.1, type: 'triangle', when: 0.14 });
}

export function startAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  try {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.4;
    const gain = ctx.createGain();
    gain.gain.value = 0.085;
    src.connect(lp);
    lp.connect(gain);
    gain.connect(master);
    src.start();
    // Low city hum
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 54;
    const og = ctx.createGain();
    og.gain.value = 0.025;
    osc.connect(og);
    og.connect(master);
    osc.start();
    // Slow rain swell LFO on the noise layer
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lg = ctx.createGain();
    lg.gain.value = 0.03;
    lfo.connect(lg);
    lg.connect(gain.gain);
    lfo.start();
  } catch (e) { /* audio is optional */ }
}
