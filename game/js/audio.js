// Pulau Terakhir — audio.js
// Semua bunyi dibuat dengan WebAudio (oscillator + noise), tanpa file suara.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.3, filterFreq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  pickup() { this.tone(660, 0.09, 'sine', 0.4); this.tone(990, 0.12, 'sine', 0.35, null, 0.07); }
  chop() { this.noise(0.08, 0.5, 900); this.tone(180, 0.07, 'triangle', 0.4, 90); }
  craft() { this.tone(220, 0.1, 'square', 0.25); this.tone(330, 0.12, 'square', 0.25, null, 0.09); this.noise(0.12, 0.25, 700, 0.05); }
  eat() { this.tone(520, 0.08, 'sine', 0.35); this.tone(700, 0.1, 'sine', 0.3, null, 0.08); }
  cook() { this.noise(0.25, 0.2, 2500); this.tone(880, 0.15, 'sine', 0.25, 1200, 0.05); }
  hurt() { this.tone(160, 0.2, 'sawtooth', 0.4, 60); }
  boar() { this.tone(110, 0.25, 'sawtooth', 0.35, 70); this.noise(0.2, 0.3, 500, 0.05); }
  boarDie() { this.tone(220, 0.3, 'sawtooth', 0.35, 40); }
  swing() { this.noise(0.1, 0.3, 1800); }
  splash() { this.noise(0.3, 0.3, 900); this.tone(300, 0.2, 'sine', 0.2, 90, 0.05); }
  dayChime() { this.tone(523, 0.25, 'sine', 0.3); this.tone(659, 0.25, 'sine', 0.3, null, 0.15); this.tone(784, 0.4, 'sine', 0.3, null, 0.3); }
  nightChime() { this.tone(392, 0.3, 'sine', 0.3); this.tone(311, 0.4, 'sine', 0.3, null, 0.2); }
  storm() {
    this.noise(0.6, 0.15, 400);
    // Guntur: dentum rendah setengah detik kemudian.
    this.tone(55, 0.5, 'sine', 0.5, 30, 0.4);
    this.noise(0.4, 0.25, 200, 0.4);
  }
  win() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.35, null, i * 0.18));
  }
  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.3, null, i * 0.2));
  }
  click() { this.tone(800, 0.05, 'sine', 0.25); }
}
