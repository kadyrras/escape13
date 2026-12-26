/* Звук целиком синтезируется через Web Audio API: ни одного внешнего файла.
   Браузеры разрешают звук только после касания, поэтому unlock() вызывается по первому tap. */
E13.audio = {
  ctx: null, musicBus: null, sfxBus: null, timer: null, noiseBuf: null,

  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.ctx.destination);
      this.sfxBus.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolume();
      this.startMusic();
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
  },

  applyVolume() {
    if (!this.ctx) return;
    const s = E13.settings.data, now = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(s.sound ? s.music * 0.55 : 0, now, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.sound ? s.sfx : 0, now, 0.02);
  },

  tone(freq, { dur = 0.2, type = 'square', vol = 0.15, delay = 0, to = null, bus = null, attack = 0.005 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  },

  noise({ dur = 0.3, freq = 800, q = 1, vol = 0.2, delay = 0, to = null } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = this.noiseBuf;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.05);
  },

  play(name) {
    const fx = {
      tap: () => this.tone(520, { dur: 0.05, vol: 0.05 }),
      pickup: () => [660, 880, 1320].forEach((f, i) => this.tone(f, { delay: i * 0.07, dur: 0.14, vol: 0.09 })),
      mech: () => { this.noise({ dur: 0.08, freq: 2200, q: 4, vol: 0.35 }); this.tone(140, { dur: 0.09, vol: 0.12, delay: 0.02 }); },
      success: () => [392, 523, 659, 784].forEach((f, i) => this.tone(f, { delay: i * 0.11, dur: 0.45, type: 'triangle', vol: 0.18 })),
      error: () => { this.tone(150, { dur: 0.18, type: 'sawtooth', vol: 0.12 }); this.tone(110, { dur: 0.25, type: 'sawtooth', vol: 0.12, delay: 0.12 }); },
      door: () => {
        this.noise({ dur: 0.9, freq: 180, to: 900, q: 3, vol: 0.5 });
        this.tone(70, { dur: 0.8, type: 'sawtooth', vol: 0.12, to: 45 });
        this.noise({ dur: 0.15, freq: 300, q: 1, vol: 0.6, delay: 0.85 });
      },
      paper: () => this.noise({ dur: 0.18, freq: 3500, to: 1500, q: 0.7, vol: 0.18 }),
      secret: () => [523, 622, 784, 1046].forEach((f, i) => this.tone(f, { delay: i * 0.16, dur: 0.7, type: 'sine', vol: 0.14 }))
    }[name];
    if (fx && this.ctx) fx();
  },

  /* Эмбиент: низкий дрон с медленным «дыханием» и редкие ноты в ля миноре */
  startMusic() {
    const c = this.ctx;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const drone = c.createGain();
    drone.gain.value = 0.11;
    filter.connect(drone).connect(this.musicBus);
    [55, 55.35, 82.4].forEach(f => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(filter);
      o.start();
    });
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = 0.06;
    depth.gain.value = 140;
    lfo.connect(depth).connect(filter.frequency);
    lfo.start();

    const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
    this.timer = setInterval(() => {
      if (document.hidden || c.state !== 'running') return;
      const i = Math.floor(Math.random() * scale.length);
      this.tone(scale[i], { dur: 2.8, type: 'sine', vol: 0.09, bus: this.musicBus, attack: 0.3 });
      if (Math.random() < 0.35) {
        this.tone(scale[(i + 2) % scale.length], { dur: 2.4, type: 'sine', vol: 0.05, delay: 0.5, bus: this.musicBus, attack: 0.3 });
      }
    }, 3400);
  }
};

document.addEventListener('visibilitychange', () => {
  const a = E13.audio;
  if (!a.ctx) return;
  if (document.hidden) a.ctx.suspend(); else a.ctx.resume();
});
