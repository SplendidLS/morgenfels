// Figuren: stilisierte Menschen mit Mimik, Blinzeln, Blickkontakt, Sprechen und Gehen; dazu die Eule.
import * as THREE from '../vendor/three.module.js';

const geoCache = {};
function g(key, f) { return geoCache[key] || (geoCache[key] = f()); }
const matCache = new Map();
export function mat(farbe, { rau = 0.85, metall = 0, emissive = null, ei = 0 } = {}) {
  const k = farbe + '|' + rau + '|' + metall + '|' + emissive + '|' + ei;
  if (!matCache.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, metalness: metall });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei; }
    matCache.set(k, m);
  }
  return matCache.get(k);
}

function mesh(geo, m, schatten = true) {
  const x = new THREE.Mesh(geo, m);
  x.castShadow = schatten; x.receiveShadow = false;
  return x;
}

function robenProfil(unten, sitzt) {
  // Profilpunkte (Radius, Hoehe) fuer LatheGeometry
  const pts = sitzt
    ? [[0.001, 0.46], [0.3, 0.46], [0.27, 0.7], [0.22, 1.05], [0.21, 1.3], [0.2, 1.42], [0.09, 1.5], [0.001, 1.5]]
    : [[0.001, 0.02], [unten, 0.02], [unten * 0.92, 0.3], [0.27, 0.8], [0.22, 1.1], [0.21, 1.3], [0.2, 1.42], [0.09, 1.5], [0.001, 1.5]];
  return pts.map(([r, y]) => new THREE.Vector2(r, y));
}

// opts: haut, haar, augen, frisur, robe, akzent, hut, groesse (m), statur (0.85..1.2), bart, brille,
//       gesicht ('rund'|'oval'|'schmal'), nase (0.8..1.3), kind, zwerg, sitzt, pulli, hose
export function person(opts = {}) {
  const o = Object.assign({
    haut: '#e0b896', haar: '#3b2516', augen: '#5a3b22', frisur: 'kurz', robe: '#2a2a33', akzent: null,
    hut: false, groesse: 1.75, statur: 1, bart: null, brille: false, gesicht: 'oval', nase: 1, mund: 1,
    kind: false, zwerg: false, sitzt: false, pulli: null, hose: '#2b2b30', schuh: '#1f1712', hutFarbe: null, sommersprossen: false,
  }, opts);
  const root = new THREE.Group();
  const koerper = new THREE.Group(); root.add(koerper);
  const haut = mat(o.haut, { rau: 0.62 });
  const stoffFarbe = o.pulli || o.robe;
  const stoff = mat(stoffFarbe, { rau: 0.92 });
  const haar = mat(o.haar, { rau: 0.7 });

  // Unterkoerper
  if (o.pulli) {
    const hose = mat(o.hose, { rau: 0.9 });
    for (const s of [-1, 1]) {
      if (o.sitzt) {
        const ober = mesh(g('bein', () => new THREE.CapsuleGeometry(0.075, 0.38, 4, 10)), hose);
        ober.rotation.x = Math.PI / 2; ober.position.set(s * 0.1, 0.52, 0.2); koerper.add(ober);
        const unter = mesh(g('bein', () => new THREE.CapsuleGeometry(0.075, 0.38, 4, 10)), hose);
        unter.position.set(s * 0.1, 0.27, 0.42); koerper.add(unter);
        const schuh = mesh(g('schuh', () => new THREE.BoxGeometry(0.1, 0.07, 0.2)), mat(o.schuh, { rau: 0.5 }));
        schuh.position.set(s * 0.1, 0.04, 0.47); koerper.add(schuh);
      } else {
        const bein = mesh(g('beinL', () => new THREE.CapsuleGeometry(0.075, 0.72, 4, 10)), hose);
        bein.position.set(s * 0.1, 0.45, 0); koerper.add(bein);
        const schuh = mesh(g('schuh', () => new THREE.BoxGeometry(0.1, 0.07, 0.2)), mat(o.schuh, { rau: 0.5 }));
        schuh.position.set(s * 0.1, 0.04, 0.04); koerper.add(schuh);
        bein.userData.seite = s; (root.userData.beine ||= []).push(bein);
      }
    }
    const rumpf = mesh(g('rumpf', () => new THREE.CapsuleGeometry(0.19, 0.42, 6, 14)), stoff);
    rumpf.position.y = 1.15; rumpf.scale.set(1.05, 1, 0.75); koerper.add(rumpf);
    root.userData.rumpf = rumpf;
  } else {
    const robe = mesh(new THREE.LatheGeometry(robenProfil(0.36, o.sitzt), 22), stoff);
    koerper.add(robe); root.userData.rumpf = robe;
    if (o.akzent) { // Saum / Schaerpe
      const s = mesh(g('schaerpe', () => new THREE.TorusGeometry(0.215, 0.018, 6, 20)), mat(o.akzent, { rau: 0.6 }));
      s.rotation.x = Math.PI / 2; s.position.y = 1.08; s.scale.set(1, 0.85, 1); koerper.add(s);
    }
    if (o.sitzt) {
      for (const sd of [-1, 1]) {
        const knie = mesh(g('knie', () => new THREE.CapsuleGeometry(0.1, 0.34, 4, 10)), stoff);
        knie.rotation.x = Math.PI / 2; knie.position.set(sd * 0.11, 0.52, 0.22); koerper.add(knie);
        const schien = mesh(g('schien', () => new THREE.CylinderGeometry(0.09, 0.14, 0.46, 10)), stoff);
        schien.position.set(sd * 0.11, 0.24, 0.43); koerper.add(schien);
      }
    }
  }

  // Arme
  const arme = [];
  for (const s of [-1, 1]) {
    const schulter = new THREE.Group(); schulter.position.set(s * 0.23, 1.4, 0);
    const arm = mesh(g('arm', () => new THREE.CapsuleGeometry(0.058, 0.48, 4, 10)), stoff);
    arm.position.y = -0.27; schulter.add(arm);
    const hand = mesh(g('hand', () => new THREE.SphereGeometry(0.052, 12, 10)), haut);
    hand.position.y = -0.56; hand.scale.set(0.9, 1.15, 0.7); schulter.add(hand);
    schulter.rotation.z = s * 0.08;
    koerper.add(schulter); arme.push(schulter);
  }

  // Kopf
  const hals = mesh(g('hals', () => new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10)), haut);
  hals.position.y = 1.52; koerper.add(hals);
  const kopf = new THREE.Group(); kopf.position.y = 1.66; koerper.add(kopf);
  const fs = { rund: [1, 0.98, 1], oval: [0.92, 1.06, 0.98], schmal: [0.85, 1.1, 0.95] }[o.gesicht] || [0.92, 1.06, 0.98];
  const schaedel = mesh(g('schaedel', () => new THREE.SphereGeometry(0.115, 28, 22)), haut);
  schaedel.scale.set(...fs); kopf.add(schaedel);
  // Kinn / Kiefer
  const kinn = mesh(g('kinn', () => new THREE.SphereGeometry(0.07, 16, 12)), haut);
  kinn.position.set(0, -0.06, 0.045); kinn.scale.set(fs[0] * 1.05, 0.8, 0.9); kopf.add(kinn);
  // Ohren
  for (const s of [-1, 1]) {
    const ohr = mesh(g('ohr', () => new THREE.SphereGeometry(0.026, 10, 8)), haut);
    ohr.position.set(s * 0.108 * fs[0], -0.005, 0); ohr.scale.set(0.5, 1, 0.8); kopf.add(ohr);
  }
  // Augen
  const augen = [];
  const weiss = mat('#f4f0ea', { rau: 0.25 });
  const iris = mat(o.augen, { rau: 0.3 });
  const pupille = mat('#0b0b0b', { rau: 0.2 });
  for (const s of [-1, 1]) {
    const auge = new THREE.Group(); auge.position.set(s * 0.04, 0.012, 0.094 * fs[2]);
    const w = mesh(g('augW', () => new THREE.SphereGeometry(0.021, 14, 10)), weiss, false); w.scale.set(1, 0.85, 0.6); auge.add(w);
    const i = mesh(g('augI', () => new THREE.SphereGeometry(0.0115, 12, 8)), iris, false); i.position.z = 0.012; i.scale.z = 0.4; auge.add(i);
    const p = mesh(g('augP', () => new THREE.SphereGeometry(0.0055, 8, 6)), pupille, false); p.position.z = 0.0165; p.scale.z = 0.4; auge.add(p);
    // Lid als Hautkappe fuer Blinzeln
    const lid = mesh(g('lid', () => new THREE.SphereGeometry(0.0225, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), haut, false);
    lid.scale.set(1, 0.9, 0.7); lid.rotation.x = -0.9; auge.add(lid); auge.userData.lid = lid;
    kopf.add(auge); augen.push(auge);
  }
  // Augenbrauen
  const brauen = [];
  for (const s of [-1, 1]) {
    const b = mesh(g('braue', () => new THREE.BoxGeometry(0.038, 0.007, 0.01)), haar, false);
    b.position.set(s * 0.04, 0.045, 0.1 * fs[2]); b.rotation.z = -s * 0.08; kopf.add(b); brauen.push(b);
  }
  // Nase
  const nase = mesh(g('nase', () => new THREE.SphereGeometry(0.017, 12, 10)), haut, false);
  nase.position.set(0, -0.012, 0.112 * fs[2]); nase.scale.set(0.8 * o.nase, 1.2 * o.nase, 1.1 * o.nase); kopf.add(nase);
  // Mund: Bogen + Oeffnung
  const mundGr = new THREE.Group(); mundGr.position.set(0, -0.052, 0.1 * fs[2]); kopf.add(mundGr);
  const lippe = mesh(g('lippe', () => new THREE.TorusGeometry(0.022, 0.0048, 6, 16, Math.PI)), mat(shade(o.haut, -0.25), { rau: 0.5 }), false);
  lippe.scale.x = o.mund; mundGr.add(lippe);
  const oeff = mesh(g('oeff', () => new THREE.SphereGeometry(0.016, 10, 6)), mat('#3a1512', { rau: 0.9 }), false);
  oeff.scale.set(1.1 * o.mund, 0.05, 0.3); oeff.position.z = -0.003; mundGr.add(oeff);
  // Sommersprossen
  if (o.sommersprossen) {
    const sm = mat(shade(o.haut, -0.25), { rau: 0.7 });
    for (let i = 0; i < 10; i++) {
      const s = i < 5 ? -1 : 1;
      const f = mesh(g('spross', () => new THREE.SphereGeometry(0.003, 4, 3)), sm, false);
      f.position.set(s * (0.025 + Math.random() * 0.035), -0.01 - Math.random() * 0.02, 0.104 * fs[2]); kopf.add(f);
    }
  }
  // Haare
  frisur(kopf, o.frisur, haar, fs);
  // Bart
  if (o.bart) {
    const bm = mat(o.bart, { rau: 0.85 });
    const bart = mesh(g('bart', () => new THREE.ConeGeometry(0.1, o.zwerg ? 0.42 : 0.22, 14, 1, true)), bm);
    bart.rotation.x = Math.PI; bart.position.set(0, o.zwerg ? -0.25 : -0.15, 0.05); kopf.add(bart);
    const schnurr = mesh(g('schnurr', () => new THREE.CapsuleGeometry(0.012, 0.06, 4, 8)), bm, false);
    schnurr.rotation.z = Math.PI / 2; schnurr.position.set(0, -0.035, 0.108); kopf.add(schnurr);
    lippe.visible = false;
  }
  // Brille
  if (o.brille) {
    const gm = mat('#2a2018', { rau: 0.3, metall: 0.6 });
    for (const s of [-1, 1]) {
      const r = mesh(g('brille', () => new THREE.TorusGeometry(0.025, 0.003, 6, 18)), gm, false);
      r.position.set(s * 0.04, 0.012, 0.112 * fs[2]); kopf.add(r);
    }
    const steg = mesh(g('steg', () => new THREE.BoxGeometry(0.03, 0.004, 0.004)), gm, false);
    steg.position.set(0, 0.018, 0.115 * fs[2]); kopf.add(steg);
  }
  // Hut
  if (o.hut) {
    const hm = mat(o.hutFarbe || o.robe, { rau: 0.9 });
    const krempe = mesh(g('krempe', () => new THREE.CylinderGeometry(0.22, 0.22, 0.012, 24)), hm);
    krempe.position.y = 0.085; kopf.add(krempe);
    const spitze = mesh(g('spitze', () => new THREE.ConeGeometry(0.12, 0.36, 18)), hm);
    spitze.position.set(0, 0.26, -0.01); spitze.rotation.x = -0.12; kopf.add(spitze);
  }

  // Groesse und Proportionen
  let skal = o.groesse / 1.75;
  if (o.kind) kopf.scale.setScalar(1.28);
  if (o.zwerg) { kopf.scale.setScalar(1.25); koerper.scale.set(1.25, 1, 1.15); }
  root.scale.setScalar(skal);
  koerper.scale.x *= o.statur; koerper.scale.z *= o.statur;

  const p = {
    root, kopf, augen, brauen, mund: mundGr, lippe, oeff, arme, koerper, opts: o,
    blinzelIn: 1 + Math.random() * 3, blinzelT: 0, redet: false, redeT: 0,
    ausdruck: 'neutral', blickZiel: null, blickYaw: 0, blickPitch: 0, phase: Math.random() * 10,
    pose: 'stehen', gestenT: 0, laeuft: false, weg: null, wegI: 0, tempo: 1.2,
  };
  setzeAusdruck(p, 'neutral');
  return p;
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l * (1 + f))));
  return '#' + c.getHexString();
}

function frisur(kopf, art, m, fs) {
  const kappe = new THREE.Mesh(g('kappe', () => new THREE.SphereGeometry(0.124, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)), m);
  kappe.castShadow = true;
  kappe.scale.set(fs[0] * 1.02, fs[1] * 1.02, fs[2] * 1.04); kappe.position.set(0, 0.012, -0.008); kappe.rotation.x = -0.25;
  kopf.add(kappe);
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const h = new THREE.Mesh(geo, m); h.castShadow = true; h.position.set(x, y, z); h.scale.set(sx, sy, sz); h.rotation.x = rx; kopf.add(h); return h; };
  const hinten = () => add(g('hinten', () => new THREE.SphereGeometry(0.12, 18, 14)), 0, 0.0, -0.035, fs[0] * 1.02, 1.0, 0.9);
  if (art === 'kurz') { hinten(); }
  else if (art === 'seitenscheitel') { hinten(); add(g('pony', () => new THREE.CapsuleGeometry(0.03, 0.1, 4, 8)), 0.03, 0.085, 0.085, 1, 1, 0.6, 0).rotation.z = 1.2; }
  else if (art === 'locken') {
    hinten();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = 0.115;
      add(g('locke', () => new THREE.SphereGeometry(0.035, 10, 8)), Math.cos(a) * r * fs[0], 0.03 + Math.sin(i * 1.7) * 0.03, Math.sin(a) * r * 0.9 - 0.02);
    }
    for (let i = 0; i < 6; i++) add(g('locke', () => new THREE.SphereGeometry(0.035, 10, 8)), (i - 2.5) * 0.035, 0.1 + (i % 2) * 0.01, 0.02 - Math.abs(i - 2.5) * 0.01);
  } else if (art === 'lang') {
    hinten();
    add(g('langH', () => new THREE.CapsuleGeometry(0.1, 0.2, 6, 14)), 0, -0.12, -0.06, fs[0] * 1.05, 1, 0.55);
    for (const s of [-1, 1]) add(g('strähne', () => new THREE.CapsuleGeometry(0.03, 0.18, 4, 8)), s * 0.1 * fs[0], -0.08, 0.01, 1, 1, 0.8);
  } else if (art === 'zopf') {
    hinten();
    const z = add(g('zopf', () => new THREE.CapsuleGeometry(0.035, 0.26, 4, 10)), 0, -0.14, -0.12, 1, 1, 1, 0.25);
    z.userData.zopf = true;
  } else if (art === 'dutt') {
    hinten();
    add(g('dutt', () => new THREE.SphereGeometry(0.055, 14, 12)), 0, 0.09, -0.1);
  } else if (art === 'glatze') {
    kappe.visible = false;
    add(g('kranz', () => new THREE.TorusGeometry(0.1, 0.025, 8, 20, Math.PI * 1.3)), 0, -0.005, -0.02, fs[0] * 1.1, 1, 1, Math.PI / 2).rotation.z = -0.65 * Math.PI;
  }
}

export function setzeAusdruck(p, art) {
  p.ausdruck = art;
  if (!p.brauen) return; // realistische Figuren: Ausdruck wird im Update ueber Morph-Targets gesetzt
  const [bl, br] = p.brauen;
  bl.position.y = br.position.y = 0.045; bl.rotation.z = 0.08; br.rotation.z = -0.08;
  p.lippe.rotation.z = Math.PI; p.lippe.scale.y = 0.45; p.lippe.position.y = 0.006;
  if (art === 'freude') { p.lippe.scale.y = 0.85; p.lippe.position.y = 0.012; bl.position.y = br.position.y = 0.05; }
  else if (art === 'traurig') { p.lippe.rotation.z = 0; p.lippe.scale.y = 0.4; p.lippe.position.y = -0.012; bl.rotation.z = -0.25; br.rotation.z = 0.25; }
  else if (art === 'wut') { p.lippe.rotation.z = 0; p.lippe.scale.y = 0.25; p.lippe.position.y = -0.008; bl.rotation.z = 0.35; br.rotation.z = -0.35; bl.position.y = br.position.y = 0.038; }
  else if (art === 'staunen') { p.lippe.scale.y = 0.2; bl.position.y = br.position.y = 0.058; }
  else if (art === 'skeptisch') { p.lippe.scale.y = 0.15; bl.position.y = 0.058; br.rotation.z = -0.25; }
  p.basisLippeY = p.lippe.position.y;
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export function updatePerson(p, dt, t, spielerPos) {
  p.phase += dt;
  // Atmen
  const atem = Math.sin(p.phase * 1.6) * 0.012;
  p.koerper.position.y = atem * 0.2;
  p.kopf.position.y = 1.66 + atem * 0.4;

  // Blinzeln
  p.blinzelIn -= dt;
  if (p.blinzelIn <= 0) { p.blinzelT = 0.14; p.blinzelIn = 2 + Math.random() * 4; }
  if (p.blinzelT > 0) p.blinzelT -= dt;
  const zu = p.blinzelT > 0 ? Math.sin((p.blinzelT / 0.14) * Math.PI) : 0;
  for (const a of p.augen) { a.userData.lid.rotation.x = -0.9 + zu * 1.3; }

  // Gehen entlang eines Weges
  if (p.weg && p.weg.length) {
    const ziel = p.weg[p.wegI];
    _v.set(ziel.x - p.root.position.x, 0, ziel.z - p.root.position.z);
    const d = _v.length();
    if (d < 0.15) {
      p.wegI++;
      if (p.wegI >= p.weg.length) { if (p.wegSchleife) p.wegI = 0; else { p.weg = null; p.laeuft = false; p.wegFertig?.(); } }
    } else {
      _v.normalize();
      const schritt = Math.min(d, p.tempo * dt);
      p.root.position.x += _v.x * schritt; p.root.position.z += _v.z * schritt;
      const ziel = Math.atan2(_v.x, _v.z);
      let dy = ziel - p.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      p.root.rotation.y += dy * Math.min(1, dt * 6);
      p.laeuft = true;
    }
  }
  if (p.laeuft) {
    const f = p.phase * p.tempo * 5.5;
    p.koerper.position.y += Math.abs(Math.sin(f)) * 0.025;
    p.arme[0].rotation.x = Math.sin(f) * 0.45; p.arme[1].rotation.x = -Math.sin(f) * 0.45;
    if (p.root.userData.beine) for (const b of p.root.userData.beine) b.rotation.x = Math.sin(f) * 0.5 * b.userData.seite;
    p.koerper.rotation.z = Math.sin(f) * 0.02;
  } else if (p.pose === 'trinken') {
    p.gestenT += dt;
    const zyk = (p.gestenT % 7) / 7; const hoch = zyk < 0.25 ? Math.sin(zyk / 0.25 * Math.PI) : 0;
    p.arme[1].rotation.x = -0.3 - hoch * 1.5; p.arme[1].rotation.z = -0.15;
    p.arme[0].rotation.x = -0.5;
  } else if (p.pose === 'schreiben') {
    p.gestenT += dt;
    p.arme[1].rotation.x = -0.9 + Math.sin(p.gestenT * 9) * 0.06; p.arme[1].rotation.z = -0.15 + Math.sin(p.gestenT * 4) * 0.08;
    p.arme[0].rotation.x = -0.8;
  } else if (p.pose === 'stricken') {
    p.gestenT += dt;
    p.arme[0].rotation.x = -0.9 + Math.sin(p.gestenT * 7) * 0.08; p.arme[1].rotation.x = -0.9 - Math.sin(p.gestenT * 7) * 0.08;
    p.arme[0].rotation.z = 0.3; p.arme[1].rotation.z = -0.3;
  } else if (p.pose === 'sitzen') {
    p.arme[0].rotation.x = p.arme[1].rotation.x = -0.6;
  } else if (p.pose === 'theke') {
    p.gestenT += dt;
    p.arme[0].rotation.x = -0.7; p.arme[1].rotation.x = -0.7 + Math.sin(p.gestenT * 2.2) * 0.25; p.arme[1].rotation.z = -0.2;
  } else {
    p.arme[0].rotation.x *= 0.9; p.arme[1].rotation.x *= 0.9;
    p.koerper.rotation.z *= 0.9;
    if (p.root.userData.beine) for (const b of p.root.userData.beine) b.rotation.x *= 0.85;
  }

  // Reden: Mund und Gesten
  if (p.redet) {
    p.redeT += dt;
    const o = Math.max(0, Math.sin(p.redeT * 14) * 0.5 + Math.sin(p.redeT * 23) * 0.5);
    p.oeff.scale.y = 0.05 + o * 0.6;
    p.lippe.position.y = (p.basisLippeY || 0) - o * 0.006;
    if (!p.laeuft && p.pose === 'stehen') {
      p.arme[1].rotation.x = -0.5 + Math.sin(p.redeT * 2.1) * 0.25;
      p.arme[1].rotation.z = -0.2;
    }
    p.kopf.rotation.z = Math.sin(p.redeT * 1.3) * 0.05;
  } else {
    p.oeff.scale.y += (0.05 - p.oeff.scale.y) * 0.3;
    p.kopf.rotation.z *= 0.9;
  }

  // Blickkontakt mit dem Spieler (Kopf dreht sich mit Grenzen)
  let zielYaw = 0, zielPitch = 0;
  const ziel = p.blickZiel || spielerPos;
  if (ziel) {
    p.kopf.getWorldPosition(_w);
    const dx = ziel.x - _w.x, dz = ziel.z - _w.z, dist = Math.hypot(dx, dz);
    if (dist < (p.blickZiel ? 30 : 4.5)) {
      const welt = Math.atan2(dx, dz);
      let rel = welt - p.root.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) < 1.6) { zielYaw = Math.max(-1.1, Math.min(1.1, rel)); zielPitch = Math.max(-0.4, Math.min(0.4, -Math.atan2((ziel.y ?? 1.5) - _w.y, dist))); }
    }
  }
  if (!ziel || zielYaw === 0) zielYaw = Math.sin(p.phase * 0.23) * 0.25;
  p.blickYaw += (zielYaw - p.blickYaw) * Math.min(1, dt * 4);
  p.blickPitch += (zielPitch - p.blickPitch) * Math.min(1, dt * 4);
  p.kopf.rotation.y = p.blickYaw; p.kopf.rotation.x = p.blickPitch;
}

export function gehe(p, punkte, { schleife = false, tempo = 1.2, fertig = null } = {}) {
  p.weg = punkte.map((q) => new THREE.Vector3(q[0] ?? q.x, 0, q[1] ?? q.z));
  p.wegI = 0; p.wegSchleife = schleife; p.tempo = tempo; p.wegFertig = fertig;
}

// ---------------------------------------------------------------------------
// Eule
// ---------------------------------------------------------------------------
export function eule({ farbe = '#efece4', brief = true } = {}) {
  const root = new THREE.Group();
  const fm = mat(farbe, { rau: 0.95 });
  const fleck = mat('#c9c2b4', { rau: 0.95 });
  const koerper = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), fm);
  koerper.scale.set(1, 1.35, 0.95); koerper.castShadow = true; root.add(koerper);
  for (let i = 0; i < 14; i++) { // Sprenkel
    const s = new THREE.Mesh(g('sprenk', () => new THREE.SphereGeometry(0.008, 5, 4)), fleck);
    const a = Math.random() * Math.PI * 2, y = (Math.random() - 0.3) * 0.2;
    s.position.set(Math.sin(a) * 0.1, y, Math.cos(a) * 0.09 - 0.02); s.scale.set(1.5, 0.6, 1); root.add(s);
  }
  const kopf = new THREE.Group(); kopf.position.set(0, 0.17, 0.01); root.add(kopf);
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), fm); k.scale.set(1.1, 0.95, 1); k.castShadow = true; kopf.add(k);
  const schleier = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat('#faf8f2', { rau: 1 }));
  schleier.position.z = 0.04; schleier.scale.set(1.15, 1, 0.5); kopf.add(schleier);
  const augen = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(g('euAug', () => new THREE.SphereGeometry(0.019, 12, 10)), mat('#f3b31b', { rau: 0.2, emissive: '#5a3a00', ei: 0.3 }));
    a.position.set(s * 0.033, 0.012, 0.072); a.scale.z = 0.5; kopf.add(a);
    const pu = new THREE.Mesh(g('euPup', () => new THREE.SphereGeometry(0.01, 8, 6)), mat('#050505', { rau: 0.1 }));
    pu.position.set(s * 0.033, 0.012, 0.08); pu.scale.z = 0.4; kopf.add(pu);
    augen.push(a);
  }
  const schnabel = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 8), mat('#3d3328', { rau: 0.4 }));
  schnabel.rotation.x = Math.PI / 2 + 0.6; schnabel.position.set(0, -0.012, 0.085); kopf.add(schnabel);
  // Fluegel als flache Formen an Gelenken
  const fluegel = [];
  const form = new THREE.Shape();
  form.moveTo(0, 0); form.bezierCurveTo(0.12, 0.05, 0.3, 0.02, 0.42, -0.06); form.lineTo(0.36, -0.1); form.lineTo(0.3, -0.08); form.lineTo(0.24, -0.13);
  form.lineTo(0.18, -0.1); form.lineTo(0.1, -0.14); form.bezierCurveTo(0.05, -0.12, 0.02, -0.08, 0, -0.06); form.closePath();
  const fgeo = new THREE.ShapeGeometry(form);
  for (const s of [-1, 1]) {
    const gel = new THREE.Group(); gel.position.set(s * 0.085, 0.07, -0.01);
    const f = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.95, side: THREE.DoubleSide }));
    f.rotation.x = -Math.PI / 2; f.scale.set(s, 1, 1); f.castShadow = true;
    gel.add(f); root.add(gel); fluegel.push(gel);
  }
  const schwanz = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 8), fm);
  schwanz.position.set(0, -0.12, -0.08); schwanz.rotation.x = -2.4; root.add(schwanz);
  const fuesse = [];
  for (const s of [-1, 1]) {
    const fu = new THREE.Mesh(g('euFuss', () => new THREE.CylinderGeometry(0.012, 0.014, 0.05, 6)), mat('#8a8070', { rau: 0.8 }));
    fu.position.set(s * 0.035, -0.16, 0.02); root.add(fu); fuesse.push(fu);
  }
  let briefMesh = null;
  if (brief) {
    briefMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, 0.05), mat('#efe3c4', { rau: 0.9 }));
    briefMesh.position.set(0.035, -0.17, 0.03); briefMesh.rotation.z = 0.3; root.add(briefMesh);
  }
  const e = { root, kopf, fluegel, briefMesh, phase: 0, modus: 'sitzen' };
  return e;
}

export function updateEule(e, dt) {
  e.phase += dt;
  if (e.modus === 'fliegen') {
    const s = Math.sin(e.phase * 14);
    e.fluegel[0].rotation.z = s * 0.9 + 0.2; e.fluegel[1].rotation.z = -s * 0.9 - 0.2;
    e.fluegel[0].rotation.y = 0; e.fluegel[1].rotation.y = 0;
  } else if (e.modus === 'gleiten') {
    e.fluegel[0].rotation.z = -0.12; e.fluegel[1].rotation.z = 0.12;
  } else {
    // angelegt
    e.fluegel[0].rotation.z = 1.4; e.fluegel[1].rotation.z = -1.4;
    e.fluegel[0].rotation.y = 0.2; e.fluegel[1].rotation.y = -0.2;
    // typische Kopfbewegungen
    const k = Math.floor(e.phase / 2.3);
    const ziel = Math.sin(k * 12.9898) * 0.9;
    e.kopf.rotation.y += (ziel - e.kopf.rotation.y) * Math.min(1, dt * 8);
  }
  if (e.modus === 'klopfen') {
    const t = (e.phase % 1.6);
    e.kopf.rotation.x = t < 0.5 ? Math.max(0, Math.sin(t * 3 * Math.PI * 2)) * 0.55 : 0;
    e.kopf.position.z = 0.01 + (t < 0.5 ? Math.max(0, Math.sin(t * 3 * Math.PI * 2)) * 0.035 : 0);
  } else e.kopf.rotation.x *= 0.9;
}

// ---------------------------------------------------------------------------
// Erste-Person-Hand mit optionalem Zauberstab
// ---------------------------------------------------------------------------
export function spielerHand(figur) {
  const gr = new THREE.Group();
  const aermel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.35, 12), mat(figur?.pulli || '#3a3a3a', { rau: 0.9 }));
  aermel.rotation.x = Math.PI / 2 - 0.15; aermel.position.set(0, -0.02, 0.17); gr.add(aermel);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), mat(figur?.haut || '#e0b896', { rau: 0.6 }));
  hand.scale.set(0.85, 0.75, 1.15); gr.add(hand);
  const stab = new THREE.Group(); stab.visible = false; gr.add(stab);
  const stabMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.3, 8), mat('#4a2e1a', { rau: 0.5 }));
  stabMesh.rotation.x = Math.PI / 2; stabMesh.position.set(0, 0.01, -0.14); stab.add(stabMesh);
  const griff = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), mat('#2c1a0e', { rau: 0.5 }));
  griff.rotation.x = Math.PI / 2; griff.position.set(0, 0.01, 0.0); stab.add(griff);
  const spitze = new THREE.Object3D(); spitze.position.set(0, 0.01, -0.29); stab.add(spitze);
  return { gr, hand, stab, stabMesh, spitze, aermel };
}
