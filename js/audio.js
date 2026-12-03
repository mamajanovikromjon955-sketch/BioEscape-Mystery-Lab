// BIO-QOCHISH — Procedural Web Audio engine (0 KB audio files)
// Fon musiqasi (har zonaga alohida), atmosfera tovushlari va sifatli effektlar. Internet va ovoz fayllari kerak emas.
class BioAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.zone = 1;
    this.sess = null;
    this.musicOn = false;
    try { this.muted = localStorage.getItem('bio_muted') === '1'; } catch (e) {}
    const wake = () => { this.init(); this.startMusic(); };
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => document.addEventListener(ev, wake, { once: true, passive: true }));
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else if (!this.muted) this.ctx.resume();
    });
  }

  /* ---------- Core ---------- */
  init() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      const c = (this.ctx = new A());
      this.master = c.createGain(); this.master.gain.value = 0.9;
      this.comp = c.createDynamicsCompressor();
      this.master.connect(this.comp); this.comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.connect(this.master);
      this.mus = c.createGain(); this.mus.gain.value = 0.55; this.mus.connect(this.master);
      this.rev = c.createConvolver(); this.rev.buffer = this.impulse(2.2, 2.6);
      this.revIn = c.createGain(); this.revIn.gain.value = 0.4;
      this.revIn.connect(this.rev); this.rev.connect(this.master);
      this.noiseBuf = this.makeNoise(2);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
    return this.ctx;
  }
  impulse(sec, decay) {
    const c = this.ctx, n = (c.sampleRate * sec) | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }
  makeNoise(sec) {
    const c = this.ctx, n = (c.sampleRate * sec) | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  ready() { if (this.muted) return false; return !!this.init(); }
  get t() { return this.ctx.currentTime; }
  mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- Building blocks ---------- */
  tone(f, type, t0, a, d, peak, dest, wet = 0, fEnd = null) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, t0 + a + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    o.connect(g); g.connect(dest || this.sfx);
    if (wet > 0) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.revIn); }
    o.start(t0); o.stop(t0 + a + d + 0.05);
    return g;
  }
  noise(t0, dur, type, f0, f1, q, peak, dest, a = 0.004, wet = 0) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true;
    fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfx);
    if (wet > 0) { const w = c.createGain(); w.gain.value = wet; g.connect(w); w.connect(this.revIn); }
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  bell(f, t0, peak = 0.14, dur = 1.6, dest = null) {
    [[1, 1, 1], [2.76, 0.32, 0.5], [5.4, 0.12, 0.25]].forEach(([r, gn, dm]) =>
      this.tone(f * r, 'sine', t0, 0.003, dur * dm, peak * gn, dest || this.sfx, 0.55));
  }
  plop(t0, peak = 0.07, dest = null) {
    const f = 260 + Math.random() * 320;
    this.tone(f, 'sine', t0, 0.004, 0.11, peak, dest || this.sfx, 0.3, f * 2.2);
  }

  /* ---------- Sound effects ---------- */
  click() {
    if (!this.ready()) return; const t = this.t;
    this.noise(t, 0.03, 'bandpass', 2600, 2600, 1.2, 0.2, this.sfx);
    this.tone(170, 'sine', t, 0.002, 0.07, 0.2, this.sfx);
  }
  close() {
    if (!this.ready()) return; const t = this.t;
    this.tone(300, 'sine', t, 0.002, 0.06, 0.1, this.sfx);
    this.noise(t, 0.025, 'bandpass', 1800, 1800, 1, 0.1, this.sfx);
  }
  key(k) {
    if (!this.ready()) return; const t = this.t;
    const i = '0123456789'.indexOf(k), f = 520 + (i >= 0 ? i : k.charCodeAt(0) % 10) * 28;
    this.tone(f, 'triangle', t, 0.002, 0.1, 0.15, this.sfx, 0.12);
    this.noise(t, 0.02, 'bandpass', 3200, 3200, 1.5, 0.1, this.sfx);
  }
  turn() {
    if (!this.ready()) return; const t = this.t;
    this.noise(t, 0.28, 'bandpass', 300, 1400, 0.8, 0.12, this.sfx, 0.06, 0.15);
    this.tone(95, 'sine', t + 0.2, 0.004, 0.12, 0.12, this.sfx);
  }
  pickup() {
    if (!this.ready()) return; const t = this.t;
    this.noise(t, 0.12, 'highpass', 3000, 5200, 0.7, 0.05, this.sfx);
    this.bell(this.mtof(81), t, 0.13, 1.2); this.bell(this.mtof(88), t + 0.08, 0.11, 1.4);
  }
  combine() {
    if (!this.ready()) return; const t = this.t;
    for (let i = 0; i < 3; i++) this.plop(t + i * 0.07, 0.08);
    [76, 80, 84].forEach((m, i) => this.bell(this.mtof(m), t + 0.18 + i * 0.1, 0.12, 1.3));
  }
  error() {
    if (!this.ready()) return; const c = this.ctx, t = this.t;
    const g = c.createGain(), fl = c.createBiquadFilter();
    fl.type = 'lowpass'; fl.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    [110, 117].forEach(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.3); o.connect(fl); o.start(t); o.stop(t + 0.35); });
    fl.connect(g); g.connect(this.sfx);
    this.tone(70, 'sine', t, 0.003, 0.15, 0.2, this.sfx);
  }
  unlock() {
    if (!this.ready()) return; const t = this.t;
    [0, 0.13].forEach(o => { this.noise(t + o, 0.025, 'bandpass', 3600, 3600, 2, 0.18, this.sfx); this.tone(2800, 'sine', t + o, 0.001, 0.03, 0.06, this.sfx); });
    this.tone(95, 'sine', t + 0.28, 0.004, 0.2, 0.28, this.sfx, 0, 55);
    this.noise(t + 0.28, 0.14, 'lowpass', 400, 200, 0.7, 0.2, this.sfx);
    this.bell(this.mtof(84), t + 0.5, 0.12, 1.6); this.bell(this.mtof(91), t + 0.62, 0.1, 1.8);
  }
  doorOpen() {
    if (!this.ready()) return; const c = this.ctx, t = this.t;
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(92, t + 0.6); o.frequency.linearRampToValueAtTime(130, t + 1.3);
    lfo.frequency.value = 23; lg.gain.value = 10; lfo.connect(lg); lg.connect(o.frequency);
    fl.type = 'bandpass'; fl.frequency.value = 700; fl.Q.value = 6;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.15); g.gain.linearRampToValueAtTime(0.1, t + 1.0); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(fl); fl.connect(g); g.connect(this.sfx);
    const w = c.createGain(); w.gain.value = 0.3; g.connect(w); w.connect(this.revIn);
    o.start(t); lfo.start(t); o.stop(t + 1.6); lfo.stop(t + 1.6);
    this.noise(t, 1.3, 'lowpass', 140, 90, 0.8, 0.16, this.sfx, 0.2);
    this.tone(70, 'sine', t + 1.35, 0.004, 0.2, 0.2, this.sfx);
  }
  win() {
    if (!this.ready()) return; this.doorOpen(); const t = this.t + 0.9;
    [72, 76, 79, 84, 88, 91].forEach((m, i) => this.bell(this.mtof(m), t + i * 0.14, 0.12, 2.2));
    [60, 64, 67].forEach(m => this.tone(this.mtof(m), 'triangle', t, 0.4, 1.6, 0.05, this.sfx, 0.5));
  }
  hint() {
    if (!this.ready()) return; const t = this.t;
    this.bell(this.mtof(83), t, 0.1, 1.2); this.bell(this.mtof(90), t + 0.12, 0.09, 1.4);
  }
  coin() {
    if (!this.ready()) return; const t = this.t;
    this.bell(this.mtof(96), t, 0.09, 0.6); this.bell(this.mtof(103), t + 0.07, 0.07, 0.7);
  }
  bubbles() {
    if (!this.ready()) return; let t = this.t;
    for (let i = 0; i < 8; i++) { t += 0.05 + Math.random() * 0.18; this.plop(t, 0.06); }
  }
  scope() {
    if (!this.ready()) return; const t = this.t;
    [0, 0.09, 0.17].forEach(o => { this.noise(t + o, 0.02, 'bandpass', 2400, 2400, 2, 0.12, this.sfx); this.tone(900, 'square', t + o, 0.001, 0.02, 0.03, this.sfx); });
    this.noise(t + 0.2, 0.25, 'bandpass', 1800, 2800, 3, 0.05, this.sfx, 0.05);
  }
  playTone(freq, type = 'sine', duration = 0.12, gainVal = 0.12) {
    if (!this.ready()) return; this.tone(freq, type, this.t, 0.003, duration, gainVal, this.sfx);
  }

  /* ---------- Music: slow generative ambience, different key per zone ---------- */
  setZone(id) {
    this.zone = id || 1;
    if (this.musicOn) { this.stopMusic(2); this.startMusic(); }
  }
  setMuted(m) {
    this.muted = !!m;
    try { localStorage.setItem('bio_muted', this.muted ? '1' : '0'); } catch (e) {}
    if (this.muted) this.stopMusic(0.4); else { this.init(); this.startMusic(); }
  }
  stopMusic(fade = 1) {
    const s = this.sess; this.sess = null; this.musicOn = false;
    if (!s || !this.ctx) return;
    s.dead = true; clearInterval(s.iv);
    const t = this.t; s.out.gain.cancelScheduledValues(t); s.out.gain.setValueAtTime(s.out.gain.value, t); s.out.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => { s.srcs.forEach(n => { try { n.stop(); } catch (e) {} }); try { s.out.disconnect(); } catch (e) {} }, fade * 1000 + 200);
  }
  startMusic() {
    if (this.muted || this.musicOn || !this.init()) return;
    this.musicOn = true;
    const c = this.ctx, z = this.zone, root = [50, 52, 54, 55, 57, 59, 49][(z - 1) % 7];
    const out = c.createGain(); out.gain.setValueAtTime(0, this.t); out.gain.linearRampToValueAtTime(1, this.t + 3); out.connect(this.mus);
    const s = (this.sess = { out, srcs: [], dead: false, next: this.t + 0.2, step: 0 });
    // room tone (low filtered noise)
    const bed = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain();
    bed.buffer = this.noiseBuf; bed.loop = true; bf.type = 'lowpass'; bf.frequency.value = 170; bg.gain.value = 0.05;
    bed.connect(bf); bf.connect(bg); bg.connect(out); bed.start(); s.srcs.push(bed);
    // zone colour: machine hum (zones 3 and 6)
    if (z === 3 || z === 6) {
      const h = c.createOscillator(), hg = c.createGain(), hf = c.createBiquadFilter();
      h.type = z === 3 ? 'square' : 'sine'; h.frequency.value = z === 3 ? 55 : 120; hf.type = 'lowpass'; hf.frequency.value = 260; hg.gain.value = z === 3 ? 0.018 : 0.012;
      h.connect(hf); hf.connect(hg); hg.connect(out); h.start(); s.srcs.push(h);
    }
    const prog = [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 7, 10, 14], [-2, 5, 9, 12]], pent = [0, 3, 5, 7, 10];
    const chord = () => {
      const t0 = s.next, ch = prog[s.step++ % 4];
      ch.forEach((semi, i) => {
        [-4, 4].forEach(cent => {
          const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
          o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = this.mtof(root + semi); o.detune.value = cent;
          f.type = 'lowpass'; f.frequency.value = 1000;
          g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.045, t0 + 2.6); g.gain.linearRampToValueAtTime(0.035, t0 + 5.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 9.5);
          o.connect(f); f.connect(g); g.connect(out);
          const w = c.createGain(); w.gain.value = 0.5; g.connect(w); w.connect(this.revIn);
          o.start(t0); o.stop(t0 + 9.7);
        });
      });
      const n = z === 4 ? 5 : 3;
      for (let k = 0; k < n; k++) {
        const bt = t0 + 0.8 + Math.random() * 6.5, note = root + 24 + pent[(Math.random() * 5) | 0] + (z === 4 ? 12 : 0);
        this.bell(this.mtof(note), bt, 0.045, 2.4, out);
      }
      if (z === 5) for (let k = 0; k < 4; k++) this.plop(t0 + Math.random() * 8, 0.03, out);
      s.next = t0 + 8;
    };
    const crackle = () => {
      if (s.dead) return;
      if (this.ctx.state === 'running') this.noise(this.t, 0.02 + Math.random() * 0.02, 'bandpass', 1800 + Math.random() * 2500, 1800, 1.5, 0.025 + Math.random() * 0.02, out);
      setTimeout(crackle, 250 + Math.random() * 1500);
    };
    chord(); crackle();
    s.iv = setInterval(() => { if (!s.dead && this.ctx.state === 'running' && s.next - this.t < 3) chord(); }, 800);
  }
}

window.bioAudio = new BioAudio();
