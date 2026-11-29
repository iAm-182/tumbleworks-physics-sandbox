// TUMBLEWORKS — synthesized sound, no audio files.
// One clear job: every thud, creak, snap and chime comes from WebAudio
// oscillators and filtered noise, so the game ships zero sound assets.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastThud = 0;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  noise(dur, filterFreq, gain = 0.2) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  thud(speed) {
    const now = performance.now();
    if (now - this.lastThud < 70) return;   // one thud per impact burst
    this.lastThud = now;
    this.noise(0.12, 320, Math.min(0.35, speed * 0.02));
    this.tone(70 + Math.random() * 30, 0.12, 'sine', 0.18, 45);
  }

  creak(strain) {
    this.tone(180 + strain * 220, 0.18, 'sawtooth', 0.03, 120 + strain * 160);
  }

  snap() {
    this.noise(0.08, 2400, 0.3);
    this.tone(320, 0.1, 'square', 0.08, 90);
  }

  chime() {
    this.tone(880, 0.35, 'sine', 0.14);
    setTimeout(() => this.tone(1318, 0.4, 'sine', 0.12), 90);
  }

  pop() {
    this.tone(420, 0.08, 'triangle', 0.12, 720);
  }

  win() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.14), i * 110));
  }
}
