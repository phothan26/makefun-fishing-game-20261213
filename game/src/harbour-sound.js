// harbour-sound.js — synthesised WebAudio only: water, sonar, reel,
// auction gavel. No audio files, and sound never blocks play.

export class HarbourSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain = 0.08, freq = 800) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start();
  }

  cast() { this.noise(0.35, 0.05, 1800); this.tone(520, 0.3, 'sine', 0.05, 240); }
  splash() { this.noise(0.4, 0.14, 900); }
  sonar() { this.tone(1240, 0.5, 'sine', 0.09, 1180); this.tone(1240, 0.4, 'sine', 0.04, 1180, 0.45); }
  bite() { this.tone(880, 0.12, 'square', 0.07); this.tone(1174, 0.16, 'square', 0.07, null, 0.12); }
  reelTick() { this.tone(1900, 0.03, 'square', 0.025); }
  catchFanfare(rarity) {
    const base = 523 + rarity * 60;
    [0, 4, 7, 12].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.28, 'triangle', 0.11, null, i * 0.11);
    });
  }
  release() { this.splash(); this.tone(392, 0.5, 'sine', 0.08, 587, 0.1); }
  bid() { this.tone(740 + Math.random() * 220, 0.09, 'triangle', 0.06); }
  gavel() {
    this.noise(0.08, 0.2, 500);
    this.tone(180, 0.18, 'sine', 0.16, 90);
    this.noise(0.08, 0.16, 500);
  }
  coin() { this.tone(1568, 0.1, 'square', 0.05); this.tone(2093, 0.22, 'square', 0.05, null, 0.08); }
  walkAway() { this.tone(330, 0.6, 'sawtooth', 0.05, 196); }
  buy() { this.coin(); this.tone(1046, 0.2, 'triangle', 0.08, null, 0.16); }
}
