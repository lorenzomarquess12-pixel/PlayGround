// Áudio 100% procedural via WebAudio: tiros, impactos, criaturas, UI e ambiência dinâmica.
export class AudioEngine {
  constructor() {
    this.ctx = null; this.ready = false; this.volume = 0.7; this.muted = false;
    this.mode = 'yard'; this.amb = {}; this.lastStep = 0; this.heartT = 0; this.listener = { x: 0, z: 0 };
  }

  init() {
    if (this.ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : this.volume;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.22;
      this.master.connect(comp); comp.connect(c.destination);
      // Reverb procedural
      const conv = c.createConvolver(); conv.buffer = this._impulse(1.7, 2.6);
      this.revGain = c.createGain(); this.revGain.gain.value = 0.32; this.revGain.connect(conv); conv.connect(this.master);
      // Buffers de ruído
      this.noiseBuf = this._noiseBuffer(2.5, 'white');
      this.brownBuf = this._noiseBuffer(3.5, 'brown');
      this._startAmbience();
      this.ready = true;
    } catch (e) { console.warn('[audio] falhou ao iniciar', e); }
  }

  _noiseBuffer(sec, kind = 'white') {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.025 * w) / 1.025; d[i] = last * 3.2; } else d[i] = w;
    }
    return buf;
  }
  _impulse(sec, decay) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  _startAmbience() {
    const c = this.ctx;
    const loop = (buf, type, freq, q, gain, dest = this.master) => {
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(dest); src.start();
      return g;
    };
    this.amb.rain = loop(this.noiseBuf, 'bandpass', 3200, 0.45, 0.0001);
    this.amb.wind = loop(this.brownBuf, 'lowpass', 380, 0.7, 0.0001);
    // Hum elétrico interior
    const hg = c.createGain(); hg.gain.value = 0.0001; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 50;
    const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = 100.5;
    o1.connect(lp); o2.connect(lp); lp.connect(hg); hg.connect(this.master); o1.start(); o2.start();
    this.amb.hum = hg;
    // Drone de tensão
    const dg = c.createGain(); dg.gain.value = 0.0001; const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 110;
    const d1 = c.createOscillator(); d1.type = 'sawtooth'; d1.frequency.value = 36.7;
    const d2 = c.createOscillator(); d2.type = 'sawtooth'; d2.frequency.value = 55.1; d2.detune.value = 14;
    d1.connect(dlp); d2.connect(dlp); dlp.connect(dg); dg.connect(this.master); d1.start(); d2.start();
    this.amb.drone = dg;
    // LFO do vento
    const lfo = c.createOscillator(); lfo.frequency.value = 0.11; const lg = c.createGain(); lg.gain.value = 0.035;
    lfo.connect(lg); lg.connect(this.amb.wind.gain); lfo.start();
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : v, this.ctx.currentTime, 0.05); }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.04); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  setMode(mode) { this.mode = mode; }

  update(dt, lowHealth = false) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime, a = this.amb;
    const set = (g, v) => g.gain.setTargetAtTime(Math.max(0.0001, v), t, 0.25);
    const yard = this.mode === 'yard' || this.mode === 'menu';
    const boss = this.mode === 'boss';
    set(a.rain, yard ? 0.11 : 0.012);
    set(a.wind, yard ? 0.16 : 0.025);
    set(a.hum, yard ? 0.012 : 0.045);
    set(a.drone, boss ? 0.09 : (this.mode === 'interior' ? 0.028 : 0.018));
    if (lowHealth) {
      this.heartT -= dt;
      if (this.heartT <= 0) { this.heartT = 0.95; this._heartbeat(); }
    } else this.heartT = 0;
  }

  _env(g, t, attack, dur, peak) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // Ruído filtrado com envelope
  _noise({ dur = 0.15, gain = 0.5, type = 'bandpass', freq = 1500, freqEnd = null, q = 0.8, attack = 0.002, rev = 0.25, buf = null, pan = 0 }) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = buf || this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(Math.max(30, freq), t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    const g = c.createGain(); this._env(g, t, attack, dur, gain);
    let out = g;
    if (pan !== 0 && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); out = p; }
    src.connect(f); f.connect(g); out.connect(this.master);
    if (rev > 0) { const rg = c.createGain(); rg.gain.value = rev; out.connect(rg); rg.connect(this.revGain); }
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.08);
  }
  // Tom com varredura de frequência
  _tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.2, gain = 0.4, attack = 0.003, delay = 0, rev = 0.15, pan = 0 }) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (pan !== 0 && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); out = p; }
    o.connect(g); out.connect(this.master);
    if (rev > 0) { const rg = c.createGain(); rg.gain.value = rev; out.connect(rg); rg.connect(this.revGain); }
    o.start(t); o.stop(t + dur + 0.05);
  }
  _click(delay = 0, gain = 0.25, freq = 2200) {
    this._tone({ type: 'square', f0: freq, f1: freq * 0.6, dur: 0.03, gain, rev: 0.05, delay });
    this._noise({ dur: 0.025, gain: gain * 0.8, freq: freq * 1.6, q: 2, rev: 0.05 });
  }

  // ───────────── armas ─────────────
  playShot(spec) {
    if (!this.ready) return; const key = spec.sfx || 'rifle';
    switch (key) {
      case 'rifle':
        this._noise({ dur: 0.16, gain: 0.62, type: 'lowpass', freq: 5200, freqEnd: 900, q: 0.7, rev: 0.35 });
        this._noise({ dur: 0.07, gain: 0.5, type: 'bandpass', freq: 2100, q: 0.9, rev: 0.2 });
        this._tone({ type: 'triangle', f0: 150, f1: 52, dur: 0.13, gain: 0.55, rev: 0.1 }); this._click(0.03, 0.12); break;
      case 'rifle_heavy':
        this._noise({ dur: 0.22, gain: 0.72, type: 'lowpass', freq: 3800, freqEnd: 600, q: 0.7, rev: 0.45 });
        this._tone({ type: 'triangle', f0: 118, f1: 42, dur: 0.18, gain: 0.7, rev: 0.12 }); break;
      case 'rifle_supp':
        this._noise({ dur: 0.08, gain: 0.34, type: 'bandpass', freq: 2600, freqEnd: 1100, q: 1.1, rev: 0.12 });
        this._tone({ type: 'sine', f0: 130, f1: 70, dur: 0.07, gain: 0.3, rev: 0.05 }); this._click(0.035, 0.14, 1700); break;
      case 'smg':
        this._noise({ dur: 0.09, gain: 0.48, type: 'bandpass', freq: 2400, freqEnd: 900, q: 0.8, rev: 0.22 });
        this._tone({ type: 'triangle', f0: 175, f1: 68, dur: 0.08, gain: 0.42, rev: 0.06 }); break;
      case 'smg_supp':
        this._noise({ dur: 0.055, gain: 0.24, type: 'bandpass', freq: 3000, freqEnd: 1500, q: 1.3, rev: 0.08 });
        this._tone({ type: 'sine', f0: 160, f1: 90, dur: 0.05, gain: 0.22, rev: 0 }); break;
      case 'smg_heavy':
        this._noise({ dur: 0.11, gain: 0.55, type: 'bandpass', freq: 1800, freqEnd: 700, q: 0.8, rev: 0.25 });
        this._tone({ type: 'triangle', f0: 140, f1: 55, dur: 0.1, gain: 0.5, rev: 0.06 }); break;
      case 'shotgun':
        this._noise({ dur: 0.32, gain: 0.8, type: 'lowpass', freq: 3200, freqEnd: 420, q: 0.7, rev: 0.55 });
        this._tone({ type: 'triangle', f0: 96, f1: 34, dur: 0.24, gain: 0.8, rev: 0.15 }); break;
      case 'shotgun_auto':
        this._noise({ dur: 0.24, gain: 0.7, type: 'lowpass', freq: 2800, freqEnd: 420, q: 0.7, rev: 0.45 });
        this._tone({ type: 'triangle', f0: 104, f1: 38, dur: 0.18, gain: 0.7, rev: 0.1 }); break;
      case 'sniper':
        this._noise({ dur: 0.36, gain: 0.85, type: 'bandpass', freq: 2200, freqEnd: 500, q: 0.45, rev: 0.7 });
        this._noise({ dur: 0.12, gain: 0.6, type: 'highpass', freq: 2400, q: 0.6, rev: 0.4 });
        this._tone({ type: 'triangle', f0: 105, f1: 30, dur: 0.3, gain: 0.85, rev: 0.2 }); break;
      case 'sniper_heavy':
        this._noise({ dur: 0.48, gain: 0.95, type: 'bandpass', freq: 1500, freqEnd: 320, q: 0.4, rev: 0.85 });
        this._tone({ type: 'triangle', f0: 82, f1: 24, dur: 0.42, gain: 1.0, rev: 0.3 }); this._click(0.05, 0.2, 1400); break;
      case 'pistol':
        this._noise({ dur: 0.09, gain: 0.42, type: 'bandpass', freq: 2500, freqEnd: 1000, q: 0.9, rev: 0.2 });
        this._tone({ type: 'triangle', f0: 190, f1: 74, dur: 0.08, gain: 0.4, rev: 0.06 }); break;
      case 'pistol_heavy':
        this._noise({ dur: 0.17, gain: 0.68, type: 'bandpass', freq: 1700, freqEnd: 500, q: 0.7, rev: 0.35 });
        this._tone({ type: 'triangle', f0: 122, f1: 46, dur: 0.14, gain: 0.62, rev: 0.08 }); break;
      case 'lmg':
        this._noise({ dur: 0.13, gain: 0.6, type: 'lowpass', freq: 4200, freqEnd: 700, q: 0.7, rev: 0.3 });
        this._tone({ type: 'triangle', f0: 132, f1: 48, dur: 0.12, gain: 0.6, rev: 0.08 }); break;
      case 'minigun':
        this._noise({ dur: 0.06, gain: 0.42, type: 'bandpass', freq: 1500, freqEnd: 800, q: 0.7, rev: 0.16 });
        this._tone({ type: 'sawtooth', f0: 128, f1: 64, dur: 0.05, gain: 0.34, rev: 0.04 }); break;
      case 'rocket':
        this._noise({ dur: 0.7, gain: 0.7, type: 'lowpass', freq: 1800, freqEnd: 220, q: 0.5, attack: 0.02, rev: 0.5 });
        this._tone({ type: 'sawtooth', f0: 260, f1: 60, dur: 0.4, gain: 0.32, rev: 0.2 }); break;
      case 'flame':
        this._noise({ dur: 0.11, gain: 0.26, type: 'bandpass', freq: 520 + Math.random() * 260, q: 0.6, attack: 0.02, rev: 0.08, buf: this.brownBuf }); break;
      case 'rail':
        this._tone({ type: 'sawtooth', f0: 2100, f1: 140, dur: 0.3, gain: 0.42, rev: 0.5 });
        this._tone({ type: 'sine', f0: 70, f1: 30, dur: 0.35, gain: 0.7, rev: 0.2 });
        this._noise({ dur: 0.25, gain: 0.55, type: 'highpass', freq: 3200, q: 0.7, rev: 0.5 }); break;
      default: this._noise({ dur: 0.14, gain: 0.55, freq: 2200, rev: 0.3 }); this._tone({ f0: 150, f1: 55, dur: 0.1, gain: 0.45 });
    }
  }
  playSpin(level) { if (!this.ready) return; this._tone({ type: 'sawtooth', f0: 140 + level * 210, f1: 190 + level * 300, dur: 0.09, gain: 0.07 + level * 0.05, rev: 0.05 }); }
  playDryFire() { this._click(0, 0.3, 2600); }
  playReload(dur, kind = 'mag') {
    if (!this.ready) return;
    this._click(0.05, 0.3, 1800);
    this._noise({ dur: 0.08, gain: 0.18, type: 'bandpass', freq: 1200, q: 1.2, rev: 0.05 });
    this._click(Math.max(0.3, dur * 0.42), 0.26, 1400);
    this._noise({ dur: 0.1, gain: 0.22, type: 'bandpass', freq: 900, q: 1, rev: 0.08 });
    this._click(Math.max(0.55, dur - 0.18), 0.34, 2400);
    this._tone({ type: 'square', f0: 900, f1: 500, dur: 0.04, gain: 0.1, delay: Math.max(0.6, dur - 0.1), rev: 0.05 });
    if (kind === 'pump' || kind === 'bolt') {
      this._noise({ dur: 0.09, gain: 0.3, type: 'bandpass', freq: 1500, freqEnd: 700, q: 1.4, rev: 0.08 });
      this._click(0.16, 0.3, 1200);
    }
  }
  playBolt() { this._noise({ dur: 0.08, gain: 0.26, type: 'bandpass', freq: 1500, freqEnd: 800, q: 1.4, rev: 0.06 }); this._click(0.1, 0.24, 1500); }
  playSwitch() { this._click(0, 0.2, 1300); this._noise({ dur: 0.12, gain: 0.16, type: 'bandpass', freq: 900, q: 1, rev: 0.05 }); this._click(0.16, 0.16, 1900); }

  // ───────────── impactos, inimigos e mundo ─────────────
  playImpact(kind = 'concrete', gain = 0.5) {
    if (!this.ready) return;
    if (kind === 'flesh') {
      this._noise({ dur: 0.09, gain: 0.42 * gain * 2, type: 'lowpass', freq: 620, freqEnd: 180, q: 0.8, rev: 0.06 });
      this._tone({ type: 'sine', f0: 110, f1: 52, dur: 0.08, gain: 0.34 * gain * 2, rev: 0 });
    } else if (kind === 'metal') {
      this._noise({ dur: 0.07, gain: 0.34 * gain * 2, type: 'bandpass', freq: 3600, q: 1.6, rev: 0.18 });
      this._tone({ type: 'triangle', f0: 1700 + Math.random() * 700, f1: 900, dur: 0.14, gain: 0.12 * gain * 2, rev: 0.25 });
    } else if (kind === 'glass') {
      this._noise({ dur: 0.16, gain: 0.3 * gain * 2, type: 'highpass', freq: 4200, q: 0.6, rev: 0.2 });
    } else {
      this._noise({ dur: 0.08, gain: 0.36 * gain * 2, type: 'lowpass', freq: 1500, freqEnd: 500, q: 0.7, rev: 0.14 });
    }
  }
  playHitmarker(head = false, kill = false) {
    if (!this.ready) return;
    this._tone({ type: 'square', f0: head ? 1900 : 1250, f1: head ? 1700 : 1100, dur: 0.035, gain: 0.16, rev: 0 });
    if (kill) this._tone({ type: 'triangle', f0: 520, f1: 210, dur: 0.16, gain: 0.3, rev: 0.08 });
    if (head) this._tone({ type: 'sine', f0: 2500, dur: 0.06, gain: 0.1, rev: 0.05, delay: 0.03 });
  }
  playStep(surface = 'asphalt', vol = 1) {
    if (!this.ready) return; const tile = surface === 'tile';
    this._noise({ dur: 0.08, gain: 0.16 * vol, type: 'lowpass', freq: tile ? 1100 : 420, freqEnd: tile ? 500 : 160, q: 0.7, rev: tile ? 0.16 : 0.04 });
    this._tone({ type: 'sine', f0: tile ? 120 : 78, f1: 55, dur: 0.06, gain: 0.14 * vol, rev: 0 });
  }
  playLand() { this._noise({ dur: 0.14, gain: 0.3, type: 'lowpass', freq: 500, freqEnd: 140, q: 0.7, rev: 0.08 }); this._tone({ type: 'sine', f0: 90, f1: 45, dur: 0.12, gain: 0.32, rev: 0 }); }
  playJump() { this._noise({ dur: 0.1, gain: 0.16, type: 'bandpass', freq: 700, q: 0.8, rev: 0.05 }); }

  playGrowl(kind = 'mutant', dist = 10) {
    if (!this.ready) return; const vol = Math.max(0.08, 1 - dist / 30); const c = this.ctx, t = c.currentTime;
    const cfg = {
      crawler: { f: 260, f1: 150, dur: 0.35, g: 0.2, type: 'sawtooth', lp: 1400, hiss: 0.16 },
      mutant: { f: 118, f1: 72, dur: 0.75, g: 0.32, type: 'sawtooth', lp: 720, hiss: 0.08 },
      brute: { f: 74, f1: 44, dur: 0.95, g: 0.42, type: 'sawtooth', lp: 460, hiss: 0.1 },
      boss: { f: 58, f1: 31, dur: 1.9, g: 0.6, type: 'sawtooth', lp: 380, hiss: 0.22 },
      soldier: { f: 150, f1: 110, dur: 0.22, g: 0.1, type: 'square', lp: 1100, hiss: 0.05 },
    }[kind] || { f: 120, f1: 70, dur: 0.6, g: 0.3, type: 'sawtooth', lp: 700, hiss: 0.08 };
    try {
      const o = c.createOscillator(); o.type = cfg.type; o.frequency.setValueAtTime(cfg.f, t); o.frequency.exponentialRampToValueAtTime(cfg.f1, t + cfg.dur);
      const lfo = c.createOscillator(); lfo.frequency.value = kind === 'boss' ? 7 : 13; const lg = c.createGain(); lg.gain.value = cfg.f * 0.07; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + cfg.dur + 0.1);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cfg.lp, t); f.frequency.exponentialRampToValueAtTime(cfg.lp * 0.5, t + cfg.dur); f.Q.value = 3;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(cfg.g * vol, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + cfg.dur);
      o.connect(f); f.connect(g); g.connect(this.master); const rg = c.createGain(); rg.gain.value = 0.35; g.connect(rg); rg.connect(this.revGain);
      o.start(t); o.stop(t + cfg.dur + 0.1);
      this._noise({ dur: cfg.dur * 0.8, gain: cfg.hiss * vol, type: 'bandpass', freq: kind === 'boss' ? 320 : 900, freqEnd: 240, q: 1.2, attack: 0.05, rev: 0.3, buf: cfg.hiss > 0.12 ? this.brownBuf : null });
    } catch (e) { /* ignore */ }
  }
  playBossRoar() { this.playGrowl('boss', 0); this._tone({ type: 'sawtooth', f0: 46, f1: 26, dur: 2.3, gain: 0.5, attack: 0.15, rev: 0.6 }); this._noise({ dur: 2.0, gain: 0.42, type: 'lowpass', freq: 600, freqEnd: 150, q: 0.6, attack: 0.2, rev: 0.5, buf: this.brownBuf }); }
  playSwing() { this._noise({ dur: 0.16, gain: 0.22, type: 'bandpass', freq: 480, freqEnd: 1500, q: 1.2, rev: 0.1 }); }
  playEnemyShot(dist = 10) { const v = Math.max(0.15, 1 - dist / 34); this._noise({ dur: 0.12, gain: 0.4 * v, type: 'bandpass', freq: 1900, freqEnd: 700, q: 0.8, rev: 0.35 }); this._tone({ type: 'triangle', f0: 160, f1: 60, dur: 0.1, gain: 0.32 * v, rev: 0.15 }); }

  playExplosion(dist = 0) { if (!this.ready) return; const v = Math.max(0.25, 1 - dist / 48);
    this._noise({ dur: 1.35, gain: 0.95 * v, type: 'lowpass', freq: 900, freqEnd: 110, q: 0.5, rev: 0.6, buf: this.brownBuf });
    this._noise({ dur: 0.2, gain: 0.75 * v, type: 'bandpass', freq: 2400, freqEnd: 500, q: 0.5, rev: 0.5 });
    this._tone({ type: 'triangle', f0: 86, f1: 24, dur: 0.75, gain: 0.95 * v, rev: 0.3 });
  }
  playThunder(delay = 0) { if (!this.ready) return; this._noise({ dur: 2.6, gain: 0.5, type: 'lowpass', freq: 190, freqEnd: 60, q: 0.5, attack: 0.18, rev: 0.6, buf: this.brownBuf }); if (delay > 0) setTimeout(() => { if (this.ready) this._noise({ dur: 2.2, gain: 0.38, type: 'lowpass', freq: 150, freqEnd: 50, q: 0.5, attack: 0.25, rev: 0.6, buf: this.brownBuf }); }, delay * 1000); }

  playPickup() { this._tone({ type: 'sine', f0: 620, f1: 940, dur: 0.12, gain: 0.22, rev: 0.12 }); this._tone({ type: 'sine', f0: 940, f1: 1320, dur: 0.14, gain: 0.18, delay: 0.08, rev: 0.15 }); }
  playCore() {
    if (!this.ready) return;
    [523, 659, 784, 1046].forEach((f, i) => this._tone({ type: 'triangle', f0: f, dur: 0.35, gain: 0.2, delay: i * 0.09, rev: 0.4 }));
    this._noise({ dur: 0.5, gain: 0.14, type: 'bandpass', freq: 3800, freqEnd: 6000, q: 1.5, rev: 0.4 });
  }
  playAlarm() { if (!this.ready) return; [0, 0.42, 0.84].forEach((d, i) => this._tone({ type: 'sawtooth', f0: i % 2 ? 560 : 740, f1: i % 2 ? 740 : 560, dur: 0.34, gain: 0.11, delay: d, rev: 0.3 })); }
  playUI(kind = 'click') {
    if (!this.ready) return;
    if (kind === 'hover') this._tone({ type: 'sine', f0: 1350, dur: 0.025, gain: 0.045, rev: 0 });
    else if (kind === 'deny') { this._tone({ type: 'square', f0: 210, f1: 140, dur: 0.14, gain: 0.14, rev: 0.04 }); }
    else if (kind === 'confirm') { this._tone({ type: 'triangle', f0: 660, f1: 990, dur: 0.1, gain: 0.15, rev: 0.1 }); this._tone({ type: 'triangle', f0: 990, f1: 1320, dur: 0.12, gain: 0.13, delay: 0.07, rev: 0.12 }); }
    else if (kind === 'big') { this._tone({ type: 'sawtooth', f0: 110, f1: 55, dur: 0.5, gain: 0.3, rev: 0.3 }); this._noise({ dur: 0.5, gain: 0.25, type: 'lowpass', freq: 900, freqEnd: 200, q: 0.7, rev: 0.4 }); }
    else { this._tone({ type: 'square', f0: 980, f1: 760, dur: 0.035, gain: 0.085, rev: 0.03 }); }
  }
  playDamage(amount) { if (!this.ready) return; this._noise({ dur: 0.12, gain: Math.min(0.5, 0.18 + amount * 0.008), type: 'lowpass', freq: 700, freqEnd: 200, q: 0.8, rev: 0.05 }); this._tone({ type: 'sine', f0: 120, f1: 55, dur: 0.14, gain: Math.min(0.4, 0.14 + amount * 0.006), rev: 0 }); }
  playDeath() { if (!this.ready) return; this._tone({ type: 'sawtooth', f0: 180, f1: 38, dur: 1.4, gain: 0.35, rev: 0.5 }); this._noise({ dur: 1.2, gain: 0.3, type: 'lowpass', freq: 500, freqEnd: 90, q: 0.6, rev: 0.5 }); }
  playHeartbeat() { this._heartbeat(); }
  _heartbeat() {
    this._tone({ type: 'sine', f0: 64, f1: 42, dur: 0.12, gain: 0.32, rev: 0 }); this._tone({ type: 'sine', f0: 58, f1: 38, dur: 0.14, gain: 0.24, rev: 0, delay: 0.2 });
  }
  playVictory() { if (!this.ready) return; [392, 523, 659, 784, 1046].forEach((f, i) => this._tone({ type: 'triangle', f0: f, dur: 0.6, gain: 0.2, delay: i * 0.14, rev: 0.5 })); }
  playSwitchZone() { this._noise({ dur: 0.4, gain: 0.14, type: 'bandpass', freq: 500, freqEnd: 1500, q: 0.9, attack: 0.1, rev: 0.3 }); this._tone({ type: 'sine', f0: 220, f1: 330, dur: 0.35, gain: 0.1, attack: 0.08, rev: 0.3 }); }
}
