'use strict';

// Sixteen eighth notes per phrase, four harmonies per loop. Nulls are rests.
const songs = [
  {
    title: 'Emerald Drift',
    bpm: 84,
    bass: [45, 41, 48, 43],
    melody: [76, , 72, 74, , , 69, , 67, , 72, , 76, 79, , 74],
    offsets: [0, -3, 0, 2],
  },
  {
    title: 'Rain on Glass',
    bpm: 104,
    bass: [38, 41, 36, 43],
    melody: [74, 77, , 81, , 77, 74, , 72, , 69, 72, 74, , , 69],
    offsets: [0, 0, -2, -2],
  },
  {
    title: 'Afterglow',
    bpm: 72,
    bass: [40, 36, 43, 38],
    melody: [71, , , 67, 74, , , 76, , , 79, , 76, , 74],
    offsets: [0, 0, -5, -2],
  },
];
const sound = {
  ctx: null,
  index: 0,
  muted: false,
  music: 55,
  effects: 65,
  enabled: true,
  start() {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.bus = this.ctx.createGain();
      this.fx = this.ctx.createGain();
      this.bus.connect(this.master);
      this.fx.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.update();
      this.restart();
      setInterval(() => this.schedule(), 55);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  update() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted || document.hidden ? 0 : 0.8, t, 0.035);
    this.bus.gain.setTargetAtTime(this.enabled ? this.music / 100 : 0, t, 0.04);
    this.fx.gain.setTargetAtTime(this.effects / 100, t, 0.02);
  },
  restart() {
    this.beat = 0;
    if (this.ctx) this.next = this.ctx.currentTime + 0.05;
  },
  tone(note, time, length, vol, voice = 'sine', bus = this.bus, attack = 0.008) {
    const osc = this.ctx.createOscillator(),
      env = this.ctx.createGain();
    osc.type = voice;
    osc.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(vol, time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(env);
    env.connect(bus);
    osc.start(time);
    osc.stop(time + length + 0.01);
  },
  schedule() {
    const t = this.ctx.currentTime;
    if (document.hidden || this.muted || !this.enabled || !this.music) return;
    if (this.next < t - 0.1) this.next = t + 0.03;
    const song = songs[this.index],
      step = 30 / song.bpm;
    while (this.next < t + 0.18) {
      const pos = this.beat % 16,
        bar = Math.floor(this.beat / 16) % 4;
      const bass = song.bass[bar],
        note = song.melody[pos];
      if (pos % 8 === 0) {
        this.tone(bass, this.next, step * 10, 0.21);
        for (const interval of [12, 19, 26])
          this.tone(bass + interval, this.next, step * 12, 0.066, 'sine', this.bus, 0.35);
      }
      if (note) {
        const pitch = note + song.offsets[bar] + (this.beat % 128 >= 64 && pos === 0 ? 12 : 0);
        this.tone(pitch, this.next, 1.4, 0.145);
        this.tone(pitch + 12, this.next, 0.44, 0.024, 'triangle');
        this.tone(pitch, this.next + step * 1.5, 1.3, 0.033);
      }
      if (pos % 4 === 2) this.tone(bass + 19, this.next, 0.28, 0.065, 'triangle');
      if (this.index === 1 && pos % 2 === 1) this.tone(94, this.next, 0.075, 0.028, 'triangle');
      this.next += step;
      this.beat++;
    }
  },
  cue(event) {
    if (!this.ctx || this.muted || !this.effects) return;
    const notes = {
      win: [67, 71, 74, 79, 83],
      lose: [57, 52, 45],
      fruit: [76, 83],
      shield: [69, 76, 81],
      bonus: [72, 76, 79, 84],
      break: [76, 64],
    }[event] || [71];
    notes.forEach((n, i) =>
      this.tone(
        n,
        this.ctx.currentTime + i * 0.086,
        notes.length === 1 ? 0.16 : 0.45,
        0.16,
        'sine',
        this.fx,
      ),
    );
  },
};
