// GOBBLE RUN — all sound is synthesized with WebAudio oscillators.
// No audio files, no network: every effect is a small envelope of tones.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  // A single tone: frequency slide from f0 to f1 over `dur` seconds.
  tone(f0, f1, dur, type, vol, delay = 0) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A short burst of noise (for thuds and rustles), made from a buffer.
  noise(dur, vol, lowpass, delay = 0) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol || 0.25;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  jump() { this.tone(320, 640, 0.16, 'sine', 0.22); }
  doubleJump() { this.tone(420, 840, 0.14, 'sine', 0.18); }
  slide() { this.noise(0.18, 0.12, 900); }
  dash() { this.noise(0.22, 0.2, 2400); this.tone(180, 520, 0.18, 'sawtooth', 0.08); }
  land() { this.noise(0.08, 0.1, 500); }

  corn() { this.tone(880, 1320, 0.09, 'triangle', 0.2); this.tone(1320, 1760, 0.08, 'triangle', 0.14, 0.06); }
  feather() { this.tone(660, 990, 0.1, 'triangle', 0.16); }
  powerup() {
    this.tone(523, 523, 0.1, 'square', 0.12);
    this.tone(659, 659, 0.1, 'square', 0.12, 0.09);
    this.tone(784, 784, 0.16, 'square', 0.14, 0.18);
  }
  closeCall() { this.tone(1200, 1800, 0.12, 'sine', 0.16); }

  hit() {
    this.noise(0.25, 0.3, 700);
    this.tone(160, 60, 0.3, 'sawtooth', 0.22);
  }
  shieldBreak() {
    this.tone(900, 300, 0.25, 'square', 0.16);
    this.noise(0.2, 0.18, 3000);
  }

  // The gobble: two low honks.
  gobble() {
    this.tone(220, 140, 0.14, 'sawtooth', 0.24);
    this.tone(200, 120, 0.16, 'sawtooth', 0.24, 0.15);
  }

  // Rising alarm while the farmer has you in his sights.
  spotted() {
    this.tone(440, 880, 0.28, 'square', 0.12);
    this.tone(440, 880, 0.28, 'square', 0.12, 0.3);
  }

  hide() { this.noise(0.3, 0.1, 600); this.tone(300, 180, 0.2, 'sine', 0.1); }
  found() { this.tone(180, 90, 0.35, 'sawtooth', 0.22); }

  caught() {
    // A little descending sad phrase.
    const notes = [392, 370, 349, 311];
    notes.forEach((f, i) => this.tone(f, f * 0.94, 0.28, 'triangle', 0.2, i * 0.26));
  }
  escaped() {
    // A bright rising fanfare.
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.2, i * 0.12));
  }
  click() { this.tone(700, 900, 0.05, 'square', 0.1); }
}
