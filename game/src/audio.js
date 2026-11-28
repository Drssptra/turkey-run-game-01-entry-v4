// Tiny WebAudio synth: every sound is generated, no audio files are loaded.
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, E5: 659.25, G5: 783.99 };

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  unlock() {
    if (!this.context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) this.context = new Ctor();
      } catch {
        this.context = null;
      }
    }
    if (this.context && this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  jump() {
    this.tone(320, 0.16, 'square', 0.06, 640);
  }

  pickup(combo) {
    const base = NOTE.E5 + Math.min(combo, 6) * 40;
    this.tone(base, 0.12, 'sine', 0.12);
    this.tone(base * 1.5, 0.14, 'sine', 0.08);
  }

  feather() {
    this.tone(NOTE.C5, 0.1, 'triangle', 0.1);
    this.tone(NOTE.G5, 0.16, 'triangle', 0.1);
  }

  stumble() {
    this.tone(180, 0.22, 'sawtooth', 0.1, 90);
  }

  hurt() {
    this.tone(220, 0.3, 'sawtooth', 0.14, 70);
    this.tone(110, 0.35, 'square', 0.08, 55);
  }

  caught() {
    this.tone(NOTE.A4, 0.25, 'sawtooth', 0.12, NOTE.E4);
    this.tone(NOTE.E4, 0.4, 'sawtooth', 0.12, NOTE.C4);
  }

  win() {
    const seq = [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5];
    seq.forEach((freq, i) => {
      setTimeout(() => this.tone(freq, 0.22, 'triangle', 0.12), i * 110);
    });
  }

  click() {
    this.tone(700, 0.06, 'square', 0.05);
  }

  knifeThrow() {
    this.tone(900, 0.12, 'sine', 0.05, 300);
  }

  // A cheerful plucky bassline, one note per beat while running.
  musicTick(dt) {
    if (!this.context || this.muted) return;
    this.musicTimer += dt;
    if (this.musicTimer < 0.24) return;
    this.musicTimer = 0;
    const bass = [NOTE.C4, NOTE.G4, NOTE.A4, NOTE.F4, NOTE.C4, NOTE.G4, NOTE.E4, NOTE.G4];
    const note = bass[this.musicStep % bass.length];
    this.musicStep += 1;
    this.tone(note, 0.2, 'triangle', 0.045);
  }
}
