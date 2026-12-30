// ---------------------------------------------------------------------------
// Fully procedural WebAudio soundscape — no external audio files.
// ---------------------------------------------------------------------------
export class SoundEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.muted = false
    this.volume = 0.82
    this.noiseBuf = null
    this.dampGain = null
    this.sirenNodes = null
    this.sirenWanted = false
    this.lastScream = 0
    this.lastStep = 0
    this.ambientOn = false
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : this.volume
      const comp = this.ctx.createDynamicsCompressor()
      comp.threshold.value = -16
      comp.knee.value = 22
      comp.ratio.value = 5
      comp.attack.value = 0.004
      comp.release.value = 0.22
      this.master.connect(comp)
      comp.connect(this.ctx.destination)
      this.noiseBuf = this.makeNoise(2.5)
      this.buildAmbient()
      this.buildDampener()
      if (this.sirenWanted) this.startSiren()
    } catch (e) {
      console.warn('Audio unavailable', e)
      this.ctx = null
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }

  setMuted(m) {
    this.muted = m
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.04)
  }

  makeNoise(seconds) {
    const ctx = this.ctx
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      d[i] = white * 0.55 + last * 2.2
    }
    return buf
  }

  noiseSource(loop = false) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    src.loop = loop
    return src
  }

  buildAmbient() {
    const ctx = this.ctx
    const t = ctx.currentTime
    // Low pulsating drone
    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.055
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 180
    droneGain.connect(lp)
    lp.connect(this.master)
    for (const [freq, type, g] of [[43.65, 'triangle', 0.6], [65.4, 'sine', 0.3], [87.3, 'sine', 0.16]]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = freq
      const og = ctx.createGain()
      og.gain.value = g
      o.connect(og)
      og.connect(droneGain)
      o.start(t)
    }
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.08
    const lfoG = ctx.createGain()
    lfoG.gain.value = 0.022
    lfo.connect(lfoG)
    lfoG.connect(droneGain.gain)
    lfo.start(t)

    // Rain bed
    const rain = this.noiseSource(true)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1500
    bp.Q.value = 0.45
    const rg = ctx.createGain()
    rg.gain.value = 0.05
    rain.connect(bp)
    bp.connect(rg)
    rg.connect(this.master)
    rain.start(t)
    // Rain rumble
    const rum = this.noiseSource(true)
    const lp2 = ctx.createBiquadFilter()
    lp2.type = 'lowpass'
    lp2.frequency.value = 380
    const rg2 = ctx.createGain()
    rg2.gain.value = 0.06
    rum.connect(lp2)
    lp2.connect(rg2)
    rg2.connect(this.master)
    rum.start(t)
    // Slow gust swell
    const gust = ctx.createOscillator()
    gust.frequency.value = 0.05
    const gustG = ctx.createGain()
    gustG.gain.value = 0.018
    gust.connect(gustG)
    gustG.connect(rg.gain)
    gust.start(t)
    this.ambientOn = true
  }

  buildDampener() {
    const ctx = this.ctx
    const g = ctx.createGain()
    g.gain.value = 0
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 310
    g.connect(lp)
    lp.connect(this.master)
    for (const [f, type, v] of [[58, 'sine', 0.6], [87, 'triangle', 0.25], [174.5, 'sine', 0.08]]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = f
      const og = ctx.createGain()
      og.gain.value = v
      o.connect(og)
      og.connect(g)
      o.start()
    }
    const trem = ctx.createOscillator()
    trem.frequency.value = 5.2
    const tg = ctx.createGain()
    tg.gain.value = 0.016
    trem.connect(tg)
    tg.connect(g.gain)
    trem.start()
    this.dampGain = g
  }

  setDampener(on, low = false) {
    if (!this.dampGain || !this.ctx) return
    this.dampGain.gain.setTargetAtTime(on ? 0.055 : 0, this.ctx.currentTime, 0.08)
  }

  // ---- Siren ---------------------------------------------------------------
  startSiren() {
    if (!this.ctx || this.sirenNodes) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = 690
    const lfo = ctx.createOscillator()
    lfo.type = 'triangle'
    lfo.frequency.value = 1.35
    const lfoG = ctx.createGain()
    lfoG.gain.value = 250
    lfo.connect(lfoG)
    lfoG.connect(osc.frequency)
    const harm = ctx.createOscillator()
    harm.type = 'sawtooth'
    harm.frequency.value = 345
    const hg = ctx.createGain()
    hg.gain.value = 0.15
    harm.connect(hg)
    hg.connect(lfoG)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 880
    bp.Q.value = 0.9
    const g = ctx.createGain()
    g.gain.value = 0
    osc.connect(bp)
    bp.connect(g)
    g.connect(this.master)
    const hg2 = ctx.createGain()
    harm.connect(hg2)
    hg2.connect(bp)
    osc.start(t)
    harm.start(t)
    lfo.start(t)
    g.gain.setTargetAtTime(0.05, t, 0.6)
    this.sirenNodes = { osc, lfo, harm, g }
  }

  stopSiren(fade = 1.2) {
    if (!this.sirenNodes) return
    const { osc, lfo, harm, g } = this.sirenNodes
    const t = this.ctx.currentTime
    g.gain.setTargetAtTime(0, t, fade / 4)
    setTimeout(() => {
      try { osc.stop(); lfo.stop(); harm.stop() } catch {}
    }, fade * 1000 + 250)
    this.sirenNodes = null
  }

  setSiren(active) {
    this.sirenWanted = active
    if (!this.ctx) return
    if (active) {
      if (!this.sirenNodes) this.startSiren()
    } else if (this.sirenNodes) {
      this.stopSiren()
    }
  }

  // ---- SFX helpers ----------------------------------------------------------
  noiseBurst({ dur = 0.2, gain = 0.12, type = 'bandpass', f0 = 800, f1 = 500, q = 0.8, attack = 0.006 }) {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = this.noiseSource()
    const filt = ctx.createBiquadFilter()
    filt.type = type
    filt.Q.value = q
    filt.frequency.setValueAtTime(Math.max(20, f0), t)
    filt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(filt)
    filt.connect(g)
    g.connect(this.master)
    src.start(t, Math.random() * 1.5, dur + 0.05)
    src.stop(t + dur + 0.08)
  }

  tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.2, gain = 0.08, attack = 0.006, delay = 0 }) {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    g.connect(this.master)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  swing(weapon = 'cleaver') {
    if (!this.ctx) return
    if (weapon === 'chainsaw') {
      this.noiseBurst({ dur: 0.32, gain: 0.1, type: 'bandpass', f0: 320, f1: 190, q: 2.5 })
      this.tone({ freq: 90, freqEnd: 64, type: 'sawtooth', dur: 0.28, gain: 0.055 })
    } else if (weapon === 'bat') {
      this.noiseBurst({ dur: 0.24, gain: 0.13, type: 'lowpass', f0: 620, f1: 160, q: 0.7 })
    } else {
      this.noiseBurst({ dur: 0.16, gain: 0.09, type: 'bandpass', f0: 1500, f1: 380, q: 1.1 })
    }
  }

  hit(power = 1) {
    this.tone({ freq: 150, freqEnd: 44, type: 'sine', dur: 0.2, gain: 0.16 + power * 0.04 })
    this.noiseBurst({ dur: 0.14, gain: 0.12, type: 'lowpass', f0: 900, f1: 180, q: 0.8 })
    this.tone({ freq: 240, freqEnd: 90, type: 'square', dur: 0.06, gain: 0.025 })
  }

  chop() {
    this.noiseBurst({ dur: 0.08, gain: 0.16, type: 'highpass', f0: 2000, f1: 900, q: 0.7 })
    this.tone({ freq: 190, freqEnd: 60, type: 'sine', dur: 0.12, gain: 0.13 })
    this.tone({ freq: 920, freqEnd: 780, type: 'triangle', dur: 0.16, gain: 0.035, delay: 0.03 })
  }

  cash(perfect = false) {
    const notes = perfect ? [1318, 1568, 2093] : [1318, 1760]
    notes.forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.22, gain: 0.07, delay: i * 0.075 }))
    this.tone({ freq: 2637, type: 'triangle', dur: 0.3, gain: 0.025, delay: notes.length * 0.07 })
  }

  coin() {
    this.tone({ freq: 1975, freqEnd: 2637, type: 'sine', dur: 0.1, gain: 0.045 })
  }

  bell() {
    this.tone({ freq: 880, type: 'sine', dur: 0.7, gain: 0.08 })
    this.tone({ freq: 1320, type: 'sine', dur: 0.5, gain: 0.035 })
  }

  click() {
    this.tone({ freq: 680, freqEnd: 520, type: 'triangle', dur: 0.045, gain: 0.04 })
  }

  buy() {
    this.cash(false)
    this.tone({ freq: 523, type: 'triangle', dur: 0.14, gain: 0.045, delay: 0.05 })
    this.tone({ freq: 784, type: 'triangle', dur: 0.18, gain: 0.04, delay: 0.12 })
  }

  error() {
    this.tone({ freq: 150, freqEnd: 110, type: 'square', dur: 0.16, gain: 0.035 })
  }

  phone() {
    for (let i = 0; i < 3; i++) {
      this.tone({ freq: 697, type: 'sine', dur: 0.09, gain: 0.035, delay: i * 0.22 })
      this.tone({ freq: 1477, type: 'sine', dur: 0.09, gain: 0.03, delay: i * 0.22 + 0.1 })
    }
  }

  phoneRing() {
    for (let i = 0; i < 2; i++) {
      this.tone({ freq: 440, type: 'triangle', dur: 0.3, gain: 0.03, delay: i * 0.5 })
      this.tone({ freq: 480, type: 'triangle', dur: 0.3, gain: 0.03, delay: i * 0.5 + 0.25 })
    }
  }

  alarmSting() {
    this.tone({ freq: 207, type: 'sawtooth', dur: 0.5, gain: 0.045, delay: 0 })
    this.tone({ freq: 220, type: 'sawtooth', dur: 0.5, gain: 0.045, delay: 0.02 })
    this.tone({ freq: 147, type: 'sawtooth', dur: 0.7, gain: 0.04, delay: 0.08 })
  }

  growl(pitch = 1) {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(58 * pitch, t)
    o.frequency.linearRampToValueAtTime(46 * pitch, t + 0.35)
    o.frequency.linearRampToValueAtTime(70 * pitch, t + 0.55)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 24
    const lg = ctx.createGain()
    lg.gain.value = 16
    lfo.connect(lg)
    lg.connect(o.frequency)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 420
    lp.Q.value = 2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.075, t + 0.08)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62)
    o.connect(lp)
    lp.connect(g)
    g.connect(this.master)
    o.start(t)
    lfo.start(t)
    o.stop(t + 0.7)
    lfo.stop(t + 0.7)
  }

  poof() {
    this.noiseBurst({ dur: 0.45, gain: 0.06, type: 'lowpass', f0: 900, f1: 180, q: 0.6 })
    this.tone({ freq: 210, freqEnd: 85, type: 'triangle', dur: 0.35, gain: 0.045 })
  }

  ding() {
    this.tone({ freq: 1046, type: 'sine', dur: 0.5, gain: 0.065 })
    this.tone({ freq: 1568, type: 'sine', dur: 0.35, gain: 0.028, delay: 0.04 })
  }

  step(run = false) {
    if (!this.ctx) return
    const now = performance.now()
    if (now - this.lastStep < (run ? 250 : 360)) return
    this.lastStep = now
    this.noiseBurst({ dur: 0.07, gain: 0.022 + Math.random() * 0.012, type: 'lowpass', f0: 300 + Math.random() * 80, f1: 90, q: 0.6 })
  }

  thunder() {
    this.noiseBurst({ dur: 2.4, gain: 0.22, type: 'lowpass', f0: 240, f1: 50, q: 0.4, attack: 0.25 })
    this.noiseBurst({ dur: 0.5, gain: 0.09, type: 'lowpass', f0: 800, f1: 120, q: 0.5, attack: 0.02 })
  }

  // ---- The scream -----------------------------------------------------------
  scream(pitch = 1, { dampened = false, volume = 1 } = {}) {
    if (!this.ctx) return
    if (dampened) return this.muffledScream(pitch, volume)
    const now = performance.now()
    if (now - this.lastScream < 70) return
    this.lastScream = now
    const ctx = this.ctx
    const sr = ctx.sampleRate
    const t = ctx.currentTime + 0.005
    const dur = 0.62 + Math.random() * 0.12
    const p = pitch * (0.9 + Math.random() * 0.25)
    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.15 * volume, t + 0.025)
    out.gain.setValueAtTime(0.15 * volume, t + dur * 0.55)
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    const shaper = ctx.createBiquadFilter()
    shaper.type = 'highpass'
    shaper.frequency.value = 260
    const bp1 = ctx.createBiquadFilter()
    bp1.type = 'bandpass'
    bp1.frequency.setValueAtTime(1000 * p, t)
    bp1.frequency.linearRampToValueAtTime(1450 * p, t + dur * 0.5)
    bp1.Q.value = 1.6
    const bp2 = ctx.createBiquadFilter()
    bp2.type = 'bandpass'
    bp2.frequency.value = 2700 * p
    bp2.Q.value = 2.8
    const b1 = ctx.createGain()
    b1.gain.value = 1.0
    const b2 = ctx.createGain()
    b2.gain.value = 0.35
    const osc1 = ctx.createOscillator()
    osc1.type = 'sawtooth'
    osc1.frequency.setValueAtTime(360 * p, t)
    osc1.frequency.exponentialRampToValueAtTime(1180 * p, t + 0.09)
    osc1.frequency.linearRampToValueAtTime(980 * p, t + 0.28)
    osc1.frequency.exponentialRampToValueAtTime(1320 * p, t + 0.42)
    osc1.frequency.exponentialRampToValueAtTime(400 * p, t + dur)
    // vibrato
    const vib = ctx.createOscillator()
    vib.frequency.value = 23 + Math.random() * 6
    const vg = ctx.createGain()
    vg.gain.setValueAtTime(20, t)
    vg.gain.linearRampToValueAtTime(65, t + dur * 0.4)
    vib.connect(vg)
    vg.connect(osc1.frequency)
    // raspy noise breath
    const noise = this.noiseSource()
    const nb = ctx.createBiquadFilter()
    nb.type = 'bandpass'
    nb.frequency.setValueAtTime(1700 * p, t)
    nb.frequency.linearRampToValueAtTime(2600 * p, t + dur * 0.5)
    nb.Q.value = 1.3
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.0001, t)
    ng.gain.exponentialRampToValueAtTime(0.055 * volume, t + 0.03)
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc1.connect(b1)
    b1.connect(bp1)
    bp1.connect(out)
    osc1.connect(b2)
    b2.connect(bp2)
    bp2.connect(out)
    noise.connect(nb)
    nb.connect(ng)
    ng.connect(out)
    // vocal fry square an octave below
    const osc2 = ctx.createOscillator()
    osc2.type = 'square'
    osc2.frequency.setValueAtTime(180 * p, t)
    osc2.frequency.exponentialRampToValueAtTime(590 * p, t + 0.09)
    osc2.frequency.exponentialRampToValueAtTime(200 * p, t + dur)
    const g2 = ctx.createGain()
    g2.gain.value = 0.14
    osc2.connect(g2)
    g2.connect(bp1)
    out.connect(shaper)
    shaper.connect(this.master)
    osc1.start(t); osc2.start(t); vib.start(t)
    noise.start(t, Math.random() * 1.2, dur + 0.05)
    osc1.stop(t + dur + 0.05); osc2.stop(t + dur + 0.05); vib.stop(t + dur + 0.05)
    noise.stop(t + dur + 0.08)
  }

  muffledScream(pitch = 1, volume = 1) {
    if (!this.ctx) return
    const ctx = this.ctx
    const t = ctx.currentTime + 0.005
    const p = pitch * (0.9 + Math.random() * 0.2)
    const dur = 0.45
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(240 * p, t)
    o.frequency.exponentialRampToValueAtTime(140 * p, t + dur * 0.4)
    o.frequency.exponentialRampToValueAtTime(110 * p, t + dur)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 360
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.085 * volume, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(lp); lp.connect(g); g.connect(this.master)
    o.start(t); o.stop(t + dur + 0.03)
  }

  whooshDamp() {
    this.noiseBurst({ dur: 0.35, gain: 0.045, type: 'bandpass', f0: 900, f1: 200, q: 1.5 })
    this.tone({ freq: 180, freqEnd: 90, type: 'sine', dur: 0.3, gain: 0.04 })
  }
}
