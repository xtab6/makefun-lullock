// Lullock's sound, all synthesised in the browser: a low night drone, a soft
// wind of filtered noise, and one gentle pentatonic chime each time a star
// comes home. No audio files, no network. Nothing plays until the player
// begins (the browser's rule), and the master level only ever falls.

const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class NightAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.droneGain = null;
    this.windGain = null;
    this.started = false;
    this.level = 0.5;
    this.chimeCount = 0;
  }

  /** Build the graph on the player's first gesture; safe to call twice. */
  begin() {
    if (this.started) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);

      // The drone: two low sines a few cents apart, beating almost too slowly to notice.
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.5;
      const droneFilter = this.ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 320;
      for (const freq of [110, 110.6, 164.8]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = this.ctx.createGain();
        g.gain.value = freq < 120 ? 0.5 : 0.22;
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
      }
      droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.master);

      // The wind: looped noise through a slow-wandering bandpass, barely there.
      const length = this.ctx.sampleRate * 4;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 0.6;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      lfo.start();
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.12;
      noise.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      noise.start();

      this.started = true;
      this.ctx.resume().catch(() => {});
      this._fadeMaster(this.level, 3);
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  _fadeMaster(target, seconds) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(Math.max(0, target), now + seconds);
  }

  /** The session's overall level: called as stars come home, always downward. */
  setLevel(level) {
    this.level = level;
    if (this.started) this._fadeMaster(level, 4);
  }

  /** One soft chime when a star settles, a little higher each time. */
  chime() {
    if (!this.started || !this.ctx) return;
    const freq = CHIME_NOTES[this.chimeCount % CHIME_NOTES.length];
    this.chimeCount += 1;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2;
      const g = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      g2.gain.setValueAtTime(0, now);
      g2.gain.linearRampToValueAtTime(0.07, now + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      osc.connect(g);
      osc2.connect(g2);
      g.connect(this.master);
      g2.connect(this.master);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 3.4);
      osc2.stop(now + 1.8);
    } catch {
      // A chime that cannot play is a missed chime, never a broken game.
    }
  }

  /** Fade everything out over a few seconds (the session's end). */
  fadeOut(seconds) {
    this._fadeMaster(0, seconds);
  }
}
