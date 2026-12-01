// Neon Tide — audio.js
// Synthesized WebAudio sound effects. No audio files, no network.
// Every sound is a short oscillator envelope built on demand.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only allow audio after a user gesture; call from a key/click handler.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted || !this.master) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.5, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Pearl caught: bright blip, pitch rises with the combo.
  catch(combo) {
    const base = 520 + Math.min(combo || 1, 8) * 55;
    this.tone(base, 0.12, 'sine', 0.5, base * 1.6);
  }

  // Golden pearl: a two-note chime.
  golden() {
    this.tone(880, 0.16, 'triangle', 0.5, 1320);
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + 0.07;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1318, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.45, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.32);
  }

  // Mine hit: low noise burst plus a falling saw tone.
  explosion() {
    this.tone(160, 0.35, 'sawtooth', 0.55, 42);
    this.tone(90, 0.28, 'square', 0.3, 38);
  }

  // Magnet pulse: soft rising sweep.
  pulse() {
    this.tone(220, 0.22, 'sine', 0.35, 660);
  }

  // New wave: short rising fanfare.
  fanfare() {
    this.tone(392, 0.12, 'triangle', 0.45);
    if (!this.ctx) return;
    const notes = [523, 659];
    notes.forEach((f, i) => {
      const t0 = this.ctx.currentTime + 0.1 + i * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.45, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  // Game over: slow falling notes.
  gameOver() {
    const notes = [392, 311, 233];
    notes.forEach((f, i) => {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + i * 0.22;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.4, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
  }
}
