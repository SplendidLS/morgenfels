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
    this.master = c.createGain();
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -10; this.limiter.knee.value = 6; this.limiter.ratio.value = 12; this.limiter.attack.value = 0.003; this.limiter.release.value = 0.25;
    this.master.connect(this.limiter); this.limiter.connect(c.destination);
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
    // Rosa Rauschen (Paul-Kellet-Filter): klingt weicher als weisses Rauschen
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    // weiche Schleifennaht
    const f = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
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

  // Eine gemurmelte Silbe (fuer Stimmengewirr)
  silbe(ziel, start = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + start, d = 0.08 + Math.random() * 0.18;
    const o = c.createOscillator(); o.type = 'sawtooth';
    const f0 = Math.random() < 0.5 ? 110 + Math.random() * 50 : 190 + Math.random() * 70;
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (0.85 + Math.random() * 0.3), t + d);
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass';
    f1.frequency.value = 350 + Math.random() * 450; f2.frequency.value = 1000 + Math.random() * 1200; f1.Q.value = 6; f2.Q.value = 8;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(ziel);
    o.start(t); o.stop(t + d + 0.05);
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
      case 'pfiff': // Dampfpfeife: zwei Toene mit Vibrato
        [587, 740].forEach((f) => { const c = this.ctx, t = c.currentTime; const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
          o.type = 'triangle'; o.frequency.value = f; lfo.frequency.value = 6; lg.gain.value = 5; lfo.connect(lg); lg.connect(o.frequency);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.15); g.gain.setValueAtTime(0.08, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
          o.connect(g); g.connect(this.sfx); const hg = c.createGain(); hg.gain.value = 0.5; g.connect(hg); hg.connect(this.hall);
          o.start(t); lfo.start(t); o.stop(t + 2); lfo.stop(t + 2); });
        break;
      case 'schienenstoss': { // ta-tamm ... ta-tamm
        const v = opt.vol ?? 1;
        for (const [d, f] of [[0, 95], [0.11, 80], [0.62, 95], [0.73, 80]]) {
          this.ton(f, 0.12, { typ: 'sine', vol: 0.14 * v, start: d, glide: 0.6 });
          this.rauschStoss(0.05, { freq: 900, q: 2, vol: 0.05 * v, start: d, typ: 'bandpass' });
        }
        break;
      }
      case 'platschen':
        this.ton(320 + R() * 200, 0.12, { typ: 'sine', vol: 0.05, glide: 1.8, hall: 0.3 });
        this.rauschStoss(0.25, { freq: 700, q: 1.2, vol: 0.05, typ: 'bandpass', a: 0.03 });
        break;
      case 'flamme':
        this.rauschStoss(0.8, { freq: 300, q: 0.7, vol: 0.18, typ: 'lowpass', a: 0.08, glide: 3 });
        this.ton(220, 1.2, { typ: 'sine', vol: 0.06, a: 0.1, glide: 2, hall: 0.6 });
        break;
      case 'applaus': // viele einzelne Klatscher statt Rauschteppich
        for (let i = 0; i < 70; i++) this.rauschStoss(0.03, { freq: 1200 + R() * 1400, q: 1.5, vol: 0.05 + R() * 0.05, start: Math.pow(R(), 0.7) * 2.4, typ: 'bandpass', a: 0.002 });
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
    if (k === 'menge') { // Stimmengewirr: fortlaufende, weich gefilterte Stimmen mit Satzmelodie, im Raumhall verschmolzen
      const tp = c.createBiquadFilter(); tp.type = 'lowpass'; tp.frequency.value = 950; tp.Q.value = 0.5;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140;
      tp.connect(hp); hp.connect(g);
      const hs = c.createGain(); hs.gain.value = 0.6; hp.connect(hs); hs.connect(this.hall);
      nodes.push(tp, hp, hs);
      const stimmen = [];
      for (let i = 0; i < 7; i++) {
        const o = c.createOscillator(); o.type = 'triangle';
        const grund = i % 2 ? 105 + Math.random() * 30 : 190 + Math.random() * 40;
        o.frequency.value = grund;
        const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 1.6; f1.frequency.value = 500;
        const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 2.2; f2.frequency.value = 1300;
        const f2g = c.createGain(); f2g.gain.value = 0.35;
        const vg = c.createGain(); vg.gain.value = 0;
        const pan = c.createStereoPanner ? c.createStereoPanner() : null;
        o.connect(f1); o.connect(f2); f2.connect(f2g); f1.connect(vg); f2g.connect(vg);
        if (pan) { pan.pan.value = (Math.random() - 0.5) * 1.6; vg.connect(pan); pan.connect(tp); } else vg.connect(tp);
        o.start();
        nodes.push(o, f1, f2, f2g, vg); if (pan) nodes.push(pan);
        stimmen.push({ o, f1, f2, vg, grund, frei: c.currentTime + Math.random() * 2, satz: 0 });
      }
      ziel = 0.55;
      iv = setInterval(() => {
        const t = c.currentTime;
        for (const v of stimmen) {
          if (t < v.frei - 0.05) continue;
          if (v.satz <= 0) { // Pause zwischen Saetzen, dann neuer Satz mit 4 bis 12 Silben
            v.satz = 4 + Math.floor(Math.random() * 9); v.frei = t + 0.4 + Math.random() * 1.6; v.lage = 0.95 + Math.random() * 0.15; continue;
          }
          const d = 0.12 + Math.random() * 0.16, st = Math.max(t, v.frei);
          const tonhoehe = v.grund * v.lage * (1 + (v.satz > 2 ? 0.04 : -0.08) * Math.random());
          v.o.frequency.setTargetAtTime(tonhoehe, st, 0.05);
          v.f1.frequency.setTargetAtTime(350 + Math.random() * 450, st, 0.03);
          v.f2.frequency.setTargetAtTime(900 + Math.random() * 1100, st, 0.03);
          const laut = 0.05 + Math.random() * 0.04;
          v.vg.gain.setTargetAtTime(laut, st, 0.025);
          v.vg.gain.setTargetAtTime(0.008, st + d * 0.75, 0.03);
          v.frei = st + d; v.satz--;
          if (v.satz <= 0) v.vg.gain.setTargetAtTime(0, st + d, 0.06);
        }
      }, 60);
    } else if (k === 'bahnhof') { // ferne Durchsagen-Glocke und Rollkoffer
      ziel = 0.5;
      iv = setInterval(() => {
        if (Math.random() < 0.05) [659, 523, 784].forEach((f, i) => this.ton(f, 0.6, { vol: 0.03, start: i * 0.35, ziel: g, hall: 0.8 }));
        if (Math.random() < 0.15) this.ton(70 + Math.random() * 20, 0.3, { typ: 'sine', vol: 0.03, ziel: g });
      }, 1200);
    } else if (k === 'dampf') {
      const fl = rausch('lowpass', 380, 0.6); const dg = c.createGain(); dg.gain.value = 0.3; fl.connect(dg); dg.connect(g); nodes.push(dg); ziel = 0.12;
      iv = setInterval(() => { if (Math.random() < 0.3) this.rauschStoss(0.9, { freq: 1400, q: 0.8, vol: 0.04, typ: 'bandpass', a: 0.2, ziel: g }); }, 1500);
    } else if (k === 'zug') { // Fahrgeraeusch: tiefes Brummen, kein Zischen
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = 48; og.gain.value = 0.25; o.connect(og); og.connect(g); o.start(); nodes.push(o, og);
      const fl = rausch('lowpass', 160, 0.7); const fg = c.createGain(); fg.gain.value = 0.35; fl.connect(fg); fg.connect(g); nodes.push(fg);
      ziel = 0.35;
    } else if (k === 'wasser') { // Plaetschern am Ufer: kleine Tropfen und sanfte Wellen
      ziel = 0.6;
      iv = setInterval(() => {
        if (Math.random() < 0.6) this.ton(500 + Math.random() * 900, 0.06, { typ: 'sine', vol: 0.02, glide: 1.6, ziel: g });
        if (Math.random() < 0.15) this.rauschStoss(1.2, { freq: 350, q: 0.6, vol: 0.05, typ: 'lowpass', a: 0.5, ziel: g });
      }, 300);
    } else if (k === 'nacht') { // Grillen
      ziel = 0.4;
      iv = setInterval(() => { if (Math.random() < 0.5) { const f = 4200 + Math.random() * 300; for (let i = 0; i < 4; i++) this.ton(f, 0.025, { vol: 0.012, start: i * 0.045, ziel: g }); } }, 700);
    } else if (k === 'feuer') {
      const fl = rausch('lowpass', 380, 0.5); fl.connect(g); ziel = 0.1;
      iv = setInterval(() => { for (let i = 0; i < 3; i++) if (Math.random() < 0.6) this.rauschStoss(0.02, { freq: 2500 + Math.random() * 3000, q: 2, vol: 0.12, start: Math.random() * 0.2, ziel: g }); }, 220);
    } else if (k === 'wind') {
      const fl = rausch('lowpass', 420, 0.5); fl.connect(g); ziel = 0.09;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 120;
      lfo.connect(lg); lg.connect(fl.frequency); lfo.start(); nodes.push(lfo, lg);
    } else if (k === 'uhr') {
      ziel = 0.5; let tick = false;
      iv = setInterval(() => { tick = !tick; this.rauschStoss(0.02, { freq: tick ? 3200 : 2600, q: 8, vol: 0.12, ziel: g }); }, 1000);
    } else if (k === 'rumpeln') {
      const fl = rausch('lowpass', 120, 1); this.rumpelGain = c.createGain(); this.rumpelGain.gain.value = 0.5;
      fl.connect(this.rumpelGain); this.rumpelGain.connect(g); ziel = 0.45; nodes.push(this.rumpelGain);
      // Quietschen der Raeder als Ton statt Hochpass-Rauschen
      const q = c.createOscillator(), qv = c.createOscillator(), qvg = c.createGain(); q.type = 'triangle'; q.frequency.value = 2300; qv.frequency.value = 7; qvg.gain.value = 60;
      qv.connect(qvg); qvg.connect(q.frequency); q.start(); qv.start();
      this.quietschGain = c.createGain(); this.quietschGain.gain.value = 0; q.connect(this.quietschGain); this.quietschGain.connect(g); nodes.push(q, qv, qvg, this.quietschGain);
    } else if (k === 'hoehle') {
      const fl = rausch('lowpass', 200, 0.7); fl.connect(g); ziel = 0.08;
      iv = setInterval(() => { if (Math.random() < 0.5) this.ton(1400 + Math.random() * 900, 0.15, { vol: 0.05, ziel: g, glide: 0.6, hall: 0.6 }); }, 900);
    } else if (k === 'voegel') {
      ziel = 0.5;
      iv = setInterval(() => {
        if (Math.random() < 0.35) { const b = 2500 + Math.random() * 1500; for (let i = 0; i < 3; i++) this.ton(b * (1 + i * 0.08), 0.07, { vol: 0.03, start: i * 0.09, ziel: g, glide: 1.3 }); }
      }, 700);
    } else if (k === 'brunnen') { // Wasserstrahl: leises Rauschen, dazu Tropfen
      const fl = rausch('bandpass', 900, 0.5); fl.connect(g); ziel = 0.035;
      iv = setInterval(() => { if (Math.random() < 0.5) this.ton(700 + Math.random() * 900, 0.05, { typ: 'sine', vol: 0.4, glide: 1.5, ziel: g }); }, 180);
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
      bahnhof: { grund: 246.9, stufen: [0, 2, 4, 7, 9, 11, 12], tempo: 620, dichte: 0.5 },
      zug: { grund: 196, stufen: [0, 2, 4, 7, 9, 12, 14], tempo: 760, dichte: 0.4 },
      see: { grund: 164.8, stufen: [0, 3, 5, 7, 10, 12, 15], tempo: 1200, dichte: 0.35 },
      halle: { grund: 196, stufen: [0, 4, 7, 9, 11, 12, 16], tempo: 900, dichte: 0.5 },
      turm: { grund: 174.6, stufen: [0, 2, 4, 7, 9, 12], tempo: 1100, dichte: 0.35 },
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
