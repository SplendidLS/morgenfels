// Engine: Renderer, Spielschleife, Ich-Perspektive-Steuerung (Maus/Tastatur und Touch),
// Kollision, Interaktion, Zwischensequenzen und Szenenwechsel.
import * as THREE from '../vendor/three.module.js';
import { spielerHand } from './figures.js';
import { setAnisotropie, glow } from './textures.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { Post } from './post.js';

const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Engine {
  constructor(canvas, store, ui, audio) {
    this.store = store; this.ui = ui; this.audio = audio; this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    setAnisotropie(Math.min(8, r.capabilities.getMaxAnisotropy()));
    const pm = new THREE.PMREMGenerator(r);
    this.umgebung = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.03, 600);
    this.scene = new THREE.Scene();
    this.scene.add(this.camera);
    this._letzte = performance.now();
    this.zeit = 0;

    // Spieler
    this.spieler = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, augenhoehe: 1.5, steuerbar: false, sitzt: false, bob: 0, schrittWeg: 0, radius: 0.28, yawGrenze: null, pitchGrenze: [-1.35, 1.35] };
    this.tasten = new Set();
    this.mausDX = 0; this.mausDY = 0;
    this.gesperrt = false;          // Pointer Lock aktiv
    this.touch = { aktiv: false, stick: null, blick: null, vx: 0, vy: 0 };
    this.kollider = [];             // {minX,maxX,minZ,maxZ}
    this.interaktiv = [];           // {pos:Vector3, radius, text, aktion, bedingung?}
    this.fokus = null;
    this.tweens = [];
    this.updater = [];
    this.szenenModul = null;
    this.bodenArt = 'holz';
    this.hand = null;
    this.zauberLicht = null;
    this.partikel = [];

    this.post = new Post(r, this.scene, this.camera);
    this.post.setzeStufe(this.stufeFuer(store.s.einstellungen.qualitaet));
    this.resize();
    addEventListener('resize', () => this.resize());
    this.eingabe();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const q = this.store.s.einstellungen.qualitaet;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'hoch' ? 2 : q === 'mittel' ? 1.5 : 1));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 78 : 70;
    this.camera.updateProjectionMatrix();
    if (this.post) { this.post.setzeStufe(this.stufeFuer(q)); this.post.setSize(w, h); }
  }
  stufeFuer(q) { return q === 'hoch' ? 'hoch' : q === 'mittel' ? 'mittel' : 'aus'; }

  // ------------------------------------------------------------------ Eingabe
  eingabe() {
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      this.tasten.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Enter') { if (this.spieler.steuerbar && this.fokus && !this.ui.offen()) { e.preventDefault(); this.interagiere(); } }
      if (e.code === 'KeyF' && this.spieler.steuerbar && !this.ui.offen()) this.lichtZauber();
      if (e.code === 'KeyG' && this.spieler.steuerbar && this.fokus?.sozial && !this.ui.offen()) { e.preventDefault(); this.fokus.sozial(); }
      this.ui.taste(e);
    });
    addEventListener('keyup', (e) => this.tasten.delete(e.code));
    addEventListener('blur', () => this.tasten.clear());
    document.addEventListener('mousemove', (e) => {
      if (this.gesperrt) { this.mausDX += e.movementX; this.mausDY += e.movementY; }
    });
    this.canvas.addEventListener('click', () => {
      this.audio.start();
      if (this.istTouch) return;
      if (!this.ui.offen() && (this.spieler.steuerbar || this.spieler.blickFrei)) this.sperren();
    });
    document.addEventListener('pointerlockchange', () => {
      const war = this.gesperrt;
      this.gesperrt = document.pointerLockElement === this.canvas;
      document.body.classList.toggle('gesperrt', this.gesperrt);
      if (war && !this.gesperrt && !this.ui.offen() && this.spieler.steuerbar && !this._entsperrtAbsicht) this.ui.pause();
      this._entsperrtAbsicht = false;
    });
    // Touch: linke Haelfte Bewegungsstick, rechte Haelfte Blick
    this.istTouch = matchMedia('(pointer: coarse)').matches;
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.istTouch = true; this.audio.start();
      document.body.classList.add('touch');
      if (e.clientX < innerWidth * 0.45 && !this.touch.stick) { this.touch.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.ui.stick(true, e.clientX, e.clientY, 0, 0); }
      else if (!this.touch.blick) this.touch.blick = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    c.addEventListener('pointermove', (e) => {
      if (this.touch.stick?.id === e.pointerId) {
        const dx = e.clientX - this.touch.stick.x, dy = e.clientY - this.touch.stick.y, m = 55;
        const l = Math.min(1, Math.hypot(dx, dy) / m), a = Math.atan2(dy, dx);
        this.touch.vx = Math.cos(a) * l; this.touch.vy = Math.sin(a) * l;
        this.ui.stick(true, this.touch.stick.x, this.touch.stick.y, Math.cos(a) * l * m, Math.sin(a) * l * m);
      } else if (this.touch.blick?.id === e.pointerId) {
        this.mausDX += (e.clientX - this.touch.blick.x) * 2.2; this.mausDY += (e.clientY - this.touch.blick.y) * 2.2;
        this.touch.blick.x = e.clientX; this.touch.blick.y = e.clientY;
      }
    });
    const ende = (e) => {
      if (this.touch.stick?.id === e.pointerId) { this.touch.stick = null; this.touch.vx = this.touch.vy = 0; this.ui.stick(false); }
      if (this.touch.blick?.id === e.pointerId) this.touch.blick = null;
    };
    c.addEventListener('pointerup', ende); c.addEventListener('pointercancel', ende);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.store.speichern(); this.tasten.clear(); } });
  }
  sperren() {
    if (this.istTouch) return;
    try { const p = this.canvas.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch {}
  }
  entsperren() {
    if (document.pointerLockElement) { this._entsperrtAbsicht = true; document.exitPointerLock(); }
  }

  // ------------------------------------------------------------------ Szenen
  async lade(modul, opts = {}) {
    window.__avatare = [];
    this.spieler.steuerbar = false;
    if (this.szenenModul?.verlassen) this.szenenModul.verlassen();
    // Aufraeumen
    const alt = this.scene;
    this.scene = new THREE.Scene();
    this.scene.add(this.camera);
    this.post.setzeSzene(this.scene, this.camera); this.post.anwenden({});
    if (this.hand) this.camera.remove(this.hand.gr);
    alt.traverse((o) => {
      if (o.geometry && !o.geometry.userData?.geteilt) o.geometry.dispose();
      if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!m.userData?.geteilt) { for (const k in m) if (m[k]?.isTexture && !m[k].userData?.geteilt) m[k].dispose(); m.dispose?.(); } }); }
    });
    this.hoehenFn = null; this.spieler.bodenY = 0;
    this.npcs = [];
    this.kollider = []; this.interaktiv = []; this.tweens = []; this.updater = []; this.partikel = [];
    this.fokus = null; this.ui.hinweis(null);
    this.spieler.sitzt = false; this.spieler.blickFrei = false; this.spieler.kameraFrei = false; this.spieler.yawGrenze = null; this.spieler.pitchGrenze = [-1.35, 1.35];
    this.spieler.augenhoehe = (this.store.s.figur?.groesse || 1.45) - 0.1;
    this.zauberLicht = null;
    this.szenenModul = modul;
    const info = await modul.bauen(this, opts) || {};
    this.bodenArt = info.boden || 'holz';
    this.scene.environment = this.umgebung; this.scene.environmentIntensity = info.umgebung ?? 0.3;
    this.post.setzeSzene(this.scene, this.camera); this.post.anwenden(info.post || {});
    this.hoehenFn = info.hoehe || null; this.spieler.bodenY = 0;
    if (info.start) {
      this.spieler.pos.set(info.start[0], 0, info.start[1]);
      this.spieler.yaw = info.start[2] || 0; this.spieler.pitch = 0;
    }
    this.handAktualisieren();
    this.spieler.steuerbar = info.steuerbar !== false;
    this.store.dispatch({ type: 'szene', id: modul.id });
    this.store.speichern();
    this.renderer.compile(this.scene, this.camera);
  }

  handAktualisieren() {
    if (this.hand) this.camera.remove(this.hand.gr);
    if (!this.store.s.figur) { this.hand = null; return; }
    this.hand = spielerHand(this.store.s.figur);
    const links = this.store.s.zauberstab?.hand === 'links';
    this.hand.gr.position.set(links ? -0.2 : 0.2, -0.2, -0.38);
    this.hand.gr.rotation.set(0.05, links ? 0.15 : -0.15, 0);
    this.hand.stab.visible = !!this.store.s.zauberstab;
    this.hand.gr.visible = !!this.store.s.zauberstab;
    this.camera.add(this.hand.gr);
  }

  // ------------------------------------------------------------------ Hilfen fuer Szenen
  box(minX, maxX, minZ, maxZ) { this.kollider.push({ minX, maxX, minZ, maxZ }); }
  boxUm(x, z, w, d) { this.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2); }
  interaktion(def) { const d = Object.assign({ radius: 1.6, hoehe: 1.3 }, def); if (!(d.pos instanceof THREE.Vector3)) d.pos = new THREE.Vector3(...d.pos); this.interaktiv.push(d); return d; }
  jedenFrame(fn) { this.updater.push(fn); }
  tween(dauer, update, { fertig, glatt = true, verz = 0 } = {}) {
    return new Promise((res) => this.tweens.push({ t: -verz, dauer, update, fertig: () => { fertig?.(); res(); }, glatt }));
  }
  warte(s) { return this.tween(s, () => {}); }

  // Kamera fuer Zwischensequenzen setzen (Weltkoordinaten)
  kameraAuf(pos, ziel) {
    this.camera.position.copy(pos);
    this.camera.lookAt(ziel);
    _e.setFromQuaternion(this.camera.quaternion);
    this.spieler.yaw = _e.y; this.spieler.pitch = _e.x;
  }
  // Spielerblick auf einen Punkt drehen (weich)
  async schaueAuf(ziel, dauer = 0.8) {
    const p = this.augenPos(_f.clone());
    const dx = ziel.x - p.x, dz = ziel.z - p.z, dy = ziel.y - p.y;
    const zy = Math.atan2(-dx, -dz), zp = Math.atan2(dy, Math.hypot(dx, dz));
    const sy = this.spieler.yaw, sp = this.spieler.pitch;
    let d = zy - sy; d = Math.atan2(Math.sin(d), Math.cos(d));
    await this.tween(dauer, (k) => { this.spieler.yaw = sy + d * k; this.spieler.pitch = sp + (zp - sp) * k; });
  }
  augenPos(v) { return v.set(this.spieler.pos.x, this.spieler.augenhoehe + (this.spieler.sitzt ? -0.45 : 0) + (this.spieler.bodenY || 0), this.spieler.pos.z); }

  // Partikel: einfacher Funkenregen / Staub
  funken(pos, { anzahl = 60, farbe = 0xffd27a, tempo = 1.5, leben = 1.6, schwerkraft = -1, groesse = 0.05, spirale = 0 } = {}) {
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(anzahl * 3), v = [];
    for (let i = 0; i < anzahl; i++) {
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2;
      v.push(new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b) + 0.3, Math.sin(a) * Math.cos(b)).multiplyScalar(tempo * (0.3 + Math.random())));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ color: farbe, size: groesse, map: glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, m); this.scene.add(pts);
    this.partikel.push({ pts, v, t: 0, leben, schwerkraft, spirale, zentrum: pos.clone() });
  }

  lichtZauber() {
    if (!this.store.s.zauberstab || !this.hand) return;
    if (this.zauberLicht) {
      this.hand.spitze.remove(this.zauberLicht.licht); this.hand.spitze.remove(this.zauberLicht.glanz); this.zauberLicht = null;
      this.audio.spiel('klick'); return;
    }
    const licht = new THREE.PointLight(0xcfe4ff, 2.5, 7, 1.6);
    const glanz = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xdfeeff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glanz.scale.setScalar(0.12);
    this.hand.spitze.add(licht); this.hand.spitze.add(glanz);
    this.zauberLicht = { licht, glanz };
    this.audio.spiel('funken');
    if (!this.store.flag('lichtzauber')) {
      this.store.dispatch({ type: 'flag', key: 'lichtzauber' });
      this.ui.toast('Dein erster Zauber: ein kleines Licht an der Stabspitze. (F schaltet es wieder aus)');
    }
  }

  interagiere() {
    const f = this.fokus; if (!f) return;
    this.audio.spiel('klick');
    f.aktion?.();
  }

  // ------------------------------------------------------------------ Schleife
  start() {
    const schleife = () => {
      requestAnimationFrame(schleife);
      const jetzt = performance.now(); let dt = (jetzt - this._letzte) / 1000; this._letzte = jetzt;
      if (document.hidden) return;
      dt = Math.min(dt, 0.05) * (this.zeitfaktor || 1);
      this.zeit += dt;
      this.update(dt);
      this.post.render(dt);
    };
    requestAnimationFrame(schleife);
  }

  update(dt) {
    const sp = this.spieler, s = this.store.s;
    // Tweens
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i]; tw.t += dt;
      if (tw.t < 0) continue;
      let k = Math.min(1, tw.t / tw.dauer);
      const kk = tw.glatt ? k * k * (3 - 2 * k) : k;
      tw.update(kk, dt);
      if (k >= 1) { this.tweens.splice(i, 1); tw.fertig(); }
    }
    // Blick
    const empf = 0.0022 * s.einstellungen.maus;
    if (!this.ui.offen() && (sp.steuerbar || sp.blickFrei)) {
      sp.yaw -= this.mausDX * empf; sp.pitch -= this.mausDY * empf;
      sp.pitch = Math.max(sp.pitchGrenze[0], Math.min(sp.pitchGrenze[1], sp.pitch));
      if (sp.yawGrenze) sp.yaw = Math.max(sp.yawGrenze[0], Math.min(sp.yawGrenze[1], sp.yaw));
    }
    this.mausDX = this.mausDY = 0;

    // Bewegung
    let bewegt = false;
    if (sp.steuerbar && !sp.sitzt && !this.ui.offen()) {
      let vx = 0, vz = 0;
      const T = this.tasten;
      if (T.has('KeyW') || T.has('ArrowUp')) vz -= 1;
      if (T.has('KeyS') || T.has('ArrowDown')) vz += 1;
      if (T.has('KeyA') || T.has('ArrowLeft')) vx -= 1;
      if (T.has('KeyD') || T.has('ArrowRight')) vx += 1;
      vx += this.touch.vx; vz += this.touch.vy;
      const l = Math.hypot(vx, vz);
      if (l > 0.05) {
        if (l > 1) { vx /= l; vz /= l; }
        const tempo = (T.has('ShiftLeft') || T.has('ShiftRight')) ? 4.2 : 2.4;
        const sin = Math.sin(sp.yaw), cos = Math.cos(sp.yaw);
        const dx = (vx * cos + vz * sin) * tempo * dt, dz = (-vx * sin + vz * cos) * tempo * dt;
        const vorher = sp.pos.clone();
        sp.pos.x += dx; this.kollision();
        sp.pos.z += dz; this.kollision();
        const weg = sp.pos.distanceTo(vorher);
        if (weg > 0.0005) {
          bewegt = true; sp.bob += weg * 4.2; sp.schrittWeg += weg;
          if (sp.schrittWeg > (tempo > 3 ? 0.9 : 0.7)) { sp.schrittWeg = 0; this.audio.spiel('schritt', { boden: this.bodenArt }); this.store.s.statistik.schritte++; }
        }
      }
    }
    if (this.hoehenFn) { const ziel = this.hoehenFn(sp.pos.x, sp.pos.z); sp.bodenY += (ziel - sp.bodenY) * Math.min(1, dt * 10); }
    // Kamera aus Spielerzustand (ausser waehrend Kamerafahrt)
    if (!sp.kameraFrei) {
      const bobAn = s.einstellungen.kopfwippen && bewegt;
      this.augenPos(this.camera.position);
      if (bobAn) { this.camera.position.y += Math.sin(sp.bob * 2) * 0.035; }
      _e.set(sp.pitch, sp.yaw, bobAn ? Math.sin(sp.bob) * 0.006 : 0);
      this.camera.quaternion.setFromEuler(_e);
    }
    // Hand wippt mit
    if (this.hand) {
      const links = s.zauberstab?.hand === 'links';
      this.hand.gr.position.y = -0.2 + (bewegt ? Math.sin(sp.bob * 2) * 0.008 : Math.sin(this.zeit * 1.5) * 0.003);
      this.hand.gr.position.x = (links ? -0.2 : 0.2) + (bewegt ? Math.cos(sp.bob) * 0.008 : 0);
      if (this.zauberLicht) this.zauberLicht.licht.intensity = 2.4 + Math.sin(this.zeit * 7) * 0.15;
    }

    // Interaktionsfokus: naechstes Ziel im Blickkegel
    this.fokus = null;
    if (sp.steuerbar && !this.ui.offen()) {
      const auge = this.augenPos(_v.clone());
      this.camera.getWorldDirection(_f);
      let best = null, bestWert = Infinity;
      for (const it of this.interaktiv) {
        if (it.bedingung && !it.bedingung()) continue;
        const ziel = it.pos;
        const d = auge.distanceTo(ziel);
        if (d > (it.radius + 0.6)) continue;
        const r = ziel.clone().sub(auge).normalize();
        const winkel = Math.acos(Math.max(-1, Math.min(1, r.dot(_f))));
        if (winkel > (d < 1 ? 0.9 : 0.45)) continue;
        const wert = winkel * 2 + d * 0.3;
        if (wert < bestWert) { bestWert = wert; best = it; }
      }
      this.fokus = best;
    }
    this.ui.hinweis(this.fokus ? (typeof this.fokus.text === 'function' ? this.fokus.text() : this.fokus.text) : null);

    // Szenen-Updates
    const sPos = this.augenPos(_v.clone());
    for (const fn of this.updater) fn(dt, this.zeit, sPos);

    // Partikel
    for (let i = this.partikel.length - 1; i >= 0; i--) {
      const p = this.partikel[i]; p.t += dt;
      const arr = p.pts.geometry.attributes.position.array;
      for (let j = 0; j < p.v.length; j++) {
        const v = p.v[j];
        v.y += p.schwerkraft * dt;
        if (p.spirale) { const x = arr[j * 3] - p.zentrum.x, z = arr[j * 3 + 2] - p.zentrum.z; v.x += -z * p.spirale * dt; v.z += x * p.spirale * dt; }
        arr[j * 3] += v.x * dt; arr[j * 3 + 1] += v.y * dt; arr[j * 3 + 2] += v.z * dt;
      }
      p.pts.geometry.attributes.position.needsUpdate = true;
      p.pts.material.opacity = Math.max(0, 1 - p.t / p.leben);
      if (p.t > p.leben) { this.scene.remove(p.pts); p.pts.geometry.dispose(); p.pts.material.dispose(); this.partikel.splice(i, 1); }
    }

    // Spieluhr: 1 Sekunde = 1 Spielminute, nur wenn steuerbar
    if (sp.steuerbar && !this.ui.offen()) { s.uhr.minuten += dt; if (s.uhr.minuten >= 1440) { s.uhr.minuten -= 1440; s.uhr.tag++; } }
    this.ui.hud(dt);

    // Autosave alle 20 s
    this._speicherT = (this._speicherT || 0) + dt;
    if (this._speicherT > 20) { this._speicherT = 0; if (this.store.dirty || sp.steuerbar) this.store.speichern(); }
  }

  kollision() {
    const p = this.spieler.pos, r = this.spieler.radius;
    for (const b of this.kollider) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
        else { // innerhalb: zur naechsten Kante schieben
          const opts = [[p.x - b.minX, -1, 0], [b.maxX - p.x, 1, 0], [p.z - b.minZ, 0, -1], [b.maxZ - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];
          if (opts[1] < 0) p.x = b.minX - r; else if (opts[1] > 0) p.x = b.maxX + r; else if (opts[2] < 0) p.z = b.minZ - r; else p.z = b.maxZ + r;
        }
      }
    }
  }
}
