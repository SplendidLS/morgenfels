// Prozedurales Audio: Effekte, Umgebungsgeraeusche und generative Musik, ohne Audiodateien.
export class Audio {
  constructor(store) {
    this.store = store;
    this.ctx = null;
    this.ambis = new Map();
    this.musikTimer = null;
    this.musikStimmung = null;
  }

  // Erst nach einer Nutzergeste starten (Browser-Regel)
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.connect(this.master);
    this.mus = c.createGain(); this.mus.connect(this.master);
    // Hall fuer Musik und Effekte
    this.hall = c.createConvolver(); this.hall.buffer = this.impuls(2.6, 2.2);
    this.hallGain = c.createGain(); this.hallGain.gain.value = 0.35;
    this.hall.connect(this.hallGain); this.hallGain.connect(this.master);
    this.rausch = this.rauschPuffer(3);
    this.lautstaerke();
    if (this._warteMusik) { const m = this._warteMusik; this._warteMusik = null; this.musik(m); }
    if (this._warteAmbi) { const l = this._warteAmbi; this._warteAmbi = null; this.ambiente(l); }
  }
  lautstaerke() {
    if (!this.ctx) return;
    const e = this.store.s.einstellungen;
    this.sfx.gain.value = e.effekte;
    this.amb.gain.value = e.effekte * 0.9;
    this.mus.gain.value = e.musik * 0.55;
  }
  impuls(dauer, abfall) {
    const c = this.ctx, n = Math.floor(c.sampleRate * dauer);
    const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, abfall);
    }
    return b;
  }
  rauschPuffer(sek) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sek);
    const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let braun = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; braun = (braun + 0.02 * w) / 1.02; d[i] = w * 0.5 + braun * 3; }
    return b;
  }
  rauschQuelle(loop = false) {
    const s = this.ctx.createBufferSource(); s.buffer = this.rausch; s.loop = loop;
    if (!loop) s.loopStart = 0;
    return s;
  }
  env(g, t, a, h, r, peak = 1) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + h);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r);
  }
  ton(freq, dauer, { typ = 'sine', vol = 0.2, a = 0.01, ziel = this.sfx, hall = 0, glide = 0, start = 0 } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = typ; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * glide), t + dauer);
    this.env(g, t, a, 0, dauer, vol);
    o.connect(g); g.connect(ziel);
    if (hall) { const hg = c.createGain(); hg.gain.value = hall; g.connect(hg); hg.connect(this.hall); }
    o.start(t); o.stop(t + a + dauer + 0.05);
  }
  rauschStoss(dauer, { freq = 1000, q = 1, vol = 0.3, typ = 'bandpass', a = 0.005, start = 0, glide = 0, ziel = this.sfx, hall = 0 } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + start;
    const s = this.rauschQuelle(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = typ; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (glide) f.frequency.exponentialRampToValueAtTime(freq * glide, t + dauer);
    this.env(g, t, a, 0, dauer, vol);
    s.connect(f); f.connect(g); g.connect(ziel);
    if (hall) { const hg = c.createGain(); hg.gain.value = hall; g.connect(hg); hg.connect(this.hall); }
    s.start(t, Math.random() * 2); s.stop(t + a + dauer + 0.05);
  }

  // ---------- Effekte ----------
  spiel(name, opt = {}) {
    if (!this.ctx) return;
    const R = Math.random;
    switch (name) {
      case 'klopfen':
        for (let i = 0; i < 3; i++) {
          this.rauschStoss(0.05, { freq: 2400, q: 4, vol: 0.5, start: i * 0.16 });
          this.ton(900 + R() * 80, 0.04, { typ: 'triangle', vol: 0.15, start: i * 0.16 });
        }
        break;
      case 'knarren':
        this.ton(140, 0.6, { typ: 'sawtooth', vol: 0.05, glide: 1.6 });
        this.rauschStoss(0.6, { freq: 600, q: 8, vol: 0.12, glide: 2 });
        break;
      case 'fluegel':
        this.rauschStoss(0.12, { freq: 500, q: 0.7, vol: 0.25 * (opt.vol ?? 1), typ: 'lowpass' });
        break;
      case 'papier':
        this.rauschStoss(0.25, { freq: 3500, q: 0.6, vol: 0.18, typ: 'highpass' });
        this.rauschStoss(0.15, { freq: 5000, q: 1, vol: 0.12, start: 0.12 });
        break;
      case 'siegel':
        this.rauschStoss(0.06, { freq: 1800, q: 3, vol: 0.4 });
        this.ton(300, 0.08, { typ: 'square', vol: 0.05 });
        break;
      case 'schritt': {
        const art = opt.boden || 'holz';
        const f = art === 'stein' ? 1600 : art === 'holz' ? 700 : 1100;
        this.rauschStoss(0.07, { freq: f * (0.85 + R() * 0.3), q: 1.2, vol: 0.12 * (opt.vol ?? 1), typ: 'bandpass' });
        if (art === 'holz') this.ton(110 + R() * 20, 0.05, { typ: 'sine', vol: 0.05 });
        break;
      }
      case 'muenzen':
        for (let i = 0; i < (opt.n || 5); i++) this.ton(2600 + R() * 1800, 0.12, { typ: 'triangle', vol: 0.06, start: i * 0.05 + R() * 0.03, hall: 0.2 });
        break;
      case 'glocke':
        [1, 2.76, 5.4].forEach((m, i) => this.ton(880 * m, 1.6 / (i + 1), { vol: 0.12 / (i + 1), hall: 0.5 }));
        break;
      case 'klick': this.ton(1200, 0.03, { typ: 'square', vol: 0.04 }); break;
      case 'kauf':
        this.spiel('muenzen', { n: 3 });
        this.ton(660, 0.15, { typ: 'triangle', vol: 0.08, start: 0.1 });
        this.ton(990, 0.25, { typ: 'triangle', vol: 0.08, start: 0.2, hall: 0.3 });
        break;
      case 'fehler': this.ton(220, 0.2, { typ: 'sawtooth', vol: 0.05, glide: 0.7 }); break;
      case 'funken':
        for (let i = 0; i < 10; i++) this.ton(1500 + R() * 3000, 0.08, { typ: 'sine', vol: 0.04, start: i * 0.04, hall: 0.4 });
        this.rauschStoss(0.5, { freq: 6000, q: 1, vol: 0.08, typ: 'highpass' });
        break;
      case 'knall':
        this.rauschStoss(0.4, { freq: 300, q: 0.5, vol: 0.6, typ: 'lowpass', hall: 0.4 });
        this.ton(80, 0.3, { typ: 'sine', vol: 0.4, glide: 0.5 });
        break;
      case 'scherben':
        for (let i = 0; i < 9; i++) this.ton(3000 + R() * 4000, 0.1 + R() * 0.2, { typ: 'triangle', vol: 0.05, start: R() * 0.25, hall: 0.3 });
        this.rauschStoss(0.3, { freq: 5000, q: 0.8, vol: 0.25, typ: 'highpass' });
        break;
      case 'poltern':
        for (let i = 0; i < 7; i++) this.rauschStoss(0.08, { freq: 400 + R() * 400, q: 2, vol: 0.3, start: i * 0.09 + R() * 0.05 });
        break;
      case 'wind':
        this.rauschStoss(1.8, { freq: 400, q: 0.6, vol: 0.25, typ: 'bandpass', glide: 2.5, a: 0.4 });
        break;
      case 'erfolg': {
        const akk = [523.25, 659.25, 783.99, 1046.5];
        akk.forEach((f, i) => this.ton(f, 2.5, { typ: 'sine', vol: 0.07, a: 0.08, start: i * 0.08, hall: 0.8 }));
        akk.forEach((f, i) => this.ton(f / 2, 2.8, { typ: 'triangle', vol: 0.03, a: 0.3, start: 0.1, hall: 0.6 }));
        break;
      }
      case 'stein':
        this.rauschStoss(0.35, { freq: 250, q: 1, vol: 0.35, typ: 'lowpass', a: 0.05 });
        this.rauschStoss(0.2, { freq: 1200, q: 3, vol: 0.1, start: 0.05 });
        break;
      case 'tuer':
        this.ton(90, 0.5, { typ: 'sawtooth', vol: 0.04, glide: 1.3 });
        this.rauschStoss(0.4, { freq: 300, q: 1, vol: 0.15, typ: 'lowpass' });
        break;
      case 'ladenglocke':
        [1568, 2093, 1760].forEach((f, i) => this.ton(f, 0.5, { typ: 'sine', vol: 0.06, start: i * 0.09, hall: 0.4 }));
        break;
      case 'trinken':
        for (let i = 0; i < 3; i++) this.rauschStoss(0.12, { freq: 500, q: 6, vol: 0.12, start: i * 0.3, glide: 1.6 });
        break;
      case 'eule': // Ruf
        this.ton(420, 0.35, { typ: 'sine', vol: 0.1, glide: 0.92, hall: 0.4 });
        this.ton(400, 0.6, { typ: 'sine', vol: 0.1, glide: 0.88, start: 0.5, hall: 0.4 });
        break;
      case 'tresor':
        for (let i = 0; i < 4; i++) this.rauschStoss(0.1, { freq: 900, q: 6, vol: 0.25, start: i * 0.22 });
        this.ton(60, 1.5, { typ: 'sawtooth', vol: 0.08, a: 0.3, start: 0.9 });
        this.rauschStoss(1.4, { freq: 180, q: 0.8, vol: 0.3, typ: 'lowpass', start: 0.9, a: 0.3, hall: 0.5 });
        break;
    }
  }

  // ---------- Ambiente (Schleifen) ----------
  ambiente(liste) {
    if (!this.ctx) { this._warteAmbi = liste; return; }
    const neu = new Set(liste);
    for (const [k, a] of this.ambis) if (!neu.has(k)) { this.stoppAmbi(a); this.ambis.delete(k); }
    for (const k of neu) if (!this.ambis.has(k)) this.ambis.set(k, this.baueAmbi(k));
  }
  stoppAmbi(a) {
    const t = this.ctx.currentTime;
    a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t);
    a.g.gain.linearRampToValueAtTime(0, t + 1.2);
    setTimeout(() => { a.nodes.forEach((n) => { try { n.stop?.(); n.disconnect(); } catch {} }); clearInterval(a.iv); }, 1400);
  }
  baueAmbi(k) {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0; g.connect(this.amb);
    const nodes = [g]; let iv = null; let ziel = 0.3;
    const rausch = (typ, f, q) => {
      const s = this.rauschQuelle(true), fl = c.createBiquadFilter();
      fl.type = typ; fl.frequency.value = f; fl.Q.value = q;
      s.connect(fl); s.start(0, Math.random() * 2); nodes.push(s, fl); return fl;
    };
    if (k === 'menge') { // Stimmengewirr: modulierte Formantbaender
      for (const f of [450, 900, 1800]) {
        const fl = rausch('bandpass', f, 3), mg = c.createGain(); mg.gain.value = 0.3;
        const lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = 3 + Math.random() * 3; lg.gain.value = 0.2;
        lfo.connect(lg); lg.connect(mg.gain); lfo.start(); nodes.push(lfo, lg, mg);
        fl.connect(mg); mg.connect(g);
      }
      ziel = 0.22;
      iv = setInterval(() => { if (Math.random() < 0.25) this.ton(180 + Math.random() * 160, 0.25, { typ: 'triangle', vol: 0.012, ziel: g, glide: 1.2 }); }, 400);
    } else if (k === 'feuer') {
      const fl = rausch('lowpass', 500, 0.5); fl.connect(g); ziel = 0.25;
      iv = setInterval(() => { for (let i = 0; i < 3; i++) if (Math.random() < 0.6) this.rauschStoss(0.02, { freq: 2500 + Math.random() * 3000, q: 2, vol: 0.12, start: Math.random() * 0.2, ziel: g }); }, 220);
    } else if (k === 'wind') {
      const fl = rausch('bandpass', 350, 0.8); fl.connect(g); ziel = 0.18;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 200;
      lfo.connect(lg); lg.connect(fl.frequency); lfo.start(); nodes.push(lfo, lg);
    } else if (k === 'uhr') {
      ziel = 0.5; let tick = false;
      iv = setInterval(() => { tick = !tick; this.rauschStoss(0.02, { freq: tick ? 3200 : 2600, q: 8, vol: 0.12, ziel: g }); }, 1000);
    } else if (k === 'rumpeln') {
      const fl = rausch('lowpass', 140, 1); this.rumpelGain = c.createGain(); this.rumpelGain.gain.value = 1;
      fl.connect(this.rumpelGain); this.rumpelGain.connect(g); ziel = 0.6; nodes.push(this.rumpelGain);
      const quiet = rausch('highpass', 3000, 0.5); this.quietschGain = c.createGain(); this.quietschGain.gain.value = 0;
      quiet.connect(this.quietschGain); this.quietschGain.connect(g); nodes.push(this.quietschGain);
    } else if (k === 'hoehle') {
      const fl = rausch('lowpass', 220, 0.7); fl.connect(g); ziel = 0.15;
      iv = setInterval(() => { if (Math.random() < 0.5) this.ton(1400 + Math.random() * 900, 0.15, { vol: 0.05, ziel: g, glide: 0.6, hall: 0.6 }); }, 900);
    } else if (k === 'voegel') {
      ziel = 0.5;
      iv = setInterval(() => {
        if (Math.random() < 0.35) { const b = 2500 + Math.random() * 1500; for (let i = 0; i < 3; i++) this.ton(b * (1 + i * 0.08), 0.07, { vol: 0.03, start: i * 0.09, ziel: g, glide: 1.3 }); }
      }, 700);
    } else if (k === 'brunnen') {
      const fl = rausch('highpass', 1800, 0.4); fl.connect(g); ziel = 0.06;
    }
    const t = c.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(ziel, t + 1.5);
    return { g, nodes, iv, ziel };
  }
  ambiPegel(k, faktor) {
    const a = this.ambis.get(k); if (!a || !this.ctx) return;
    a.g.gain.setTargetAtTime(a.ziel * faktor, this.ctx.currentTime, 0.2);
  }

  // ---------- Generative Musik ----------
  musik(stimmung) {
    if (!this.ctx) { this._warteMusik = stimmung; return; }
    if (this.musikStimmung === stimmung) return;
    this.musikStimmung = stimmung;
    clearInterval(this.musikTimer);
    if (!stimmung) return;
    const skalen = {
      zuhause: { grund: 196, stufen: [0, 3, 5, 7, 10, 12, 15], tempo: 900, dichte: 0.5 },
      gasthaus: { grund: 220, stufen: [0, 2, 4, 7, 9, 12, 14], tempo: 700, dichte: 0.45 },
      gasse: { grund: 261.6, stufen: [0, 2, 4, 5, 7, 9, 12, 14], tempo: 560, dichte: 0.55 },
      bank: { grund: 146.8, stufen: [0, 3, 7, 10, 12, 15], tempo: 1100, dichte: 0.35 },
      stollen: { grund: 110, stufen: [0, 1, 5, 7, 8, 12], tempo: 420, dichte: 0.5 },
      werkstatt: { grund: 174.6, stufen: [0, 2, 3, 7, 9, 12, 14], tempo: 1000, dichte: 0.4 },
      erstellung: { grund: 220, stufen: [0, 3, 7, 10, 12, 14, 15], tempo: 1000, dichte: 0.45 },
    };
    const sk = skalen[stimmung]; if (!sk) return;
    let schritt = 0;
    const akkorde = [[0, 7, 12], [5, 9, 12], [3, 7, 10], [7, 10, 14]];
    this.musikTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const R = Math.random;
      if (schritt % 16 === 0) { // Flaechenakkord
        const ak = akkorde[(schritt / 16) % akkorde.length | 0];
        ak.forEach((st) => this.ton(sk.grund * Math.pow(2, st / 12) / 2, sk.tempo * 16 / 1000, { typ: 'sine', vol: 0.035, a: 1.5, ziel: this.mus, hall: 0.7 }));
      }
      if (R() < sk.dichte) {
        const st = sk.stufen[(R() * sk.stufen.length) | 0];
        const f = sk.grund * Math.pow(2, st / 12) * (R() < 0.3 ? 2 : 1);
        this.ton(f, 1.4, { typ: 'triangle', vol: 0.03, a: 0.005, ziel: this.mus, hall: 0.9 });
        this.ton(f * 2, 0.6, { typ: 'sine', vol: 0.012, a: 0.005, ziel: this.mus, hall: 0.9 });
      }
      schritt++;
    }, sk.tempo);
  }
}
