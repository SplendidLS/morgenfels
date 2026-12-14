// Bausteine fuer Szenen: Raeume, Moebel, Lichter, Kerzen.
import * as THREE from '../vendor/three.module.js';
import { mat } from './figures.js';
import * as T from './textures.js';

export function m(farbe, opt) { return mat(farbe, opt); }

export function texMat(tex, { rau = 0.85, metall = 0, farbe = 0xffffff, rx = 1, ry = 1, emissive = null, ei = 1 } = {}) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  const mm = new THREE.MeshStandardMaterial({ map: t, roughness: rau, metalness: metall, color: farbe });
  if (emissive) { mm.emissive = new THREE.Color(emissive); mm.emissiveMap = t; mm.emissiveIntensity = ei; }
  return mm;
}

export function quader(scene, w, h, d, material, x, y, z, { schatten = true, empfang = true, ry = 0 } = {}) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  me.position.set(x, y, z); me.rotation.y = ry;
  me.castShadow = schatten; me.receiveShadow = empfang;
  scene.add(me); return me;
}

export function zylinder(scene, r1, r2, h, material, x, y, z, seg = 16) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material);
  me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; scene.add(me); return me;
}

// Boden als Ebene mit Wiederholung je Meter
export function boden(scene, w, d, tex, { pro = 2, x = 0, z = 0, y = 0, rau = 0.8, farbe = 0xffffff } = {}) {
  const mm = texMat(tex, { rau, rx: w / pro, ry: d / pro, farbe });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mm);
  me.rotation.x = -Math.PI / 2; me.position.set(x, y, z); me.receiveShadow = true; scene.add(me); return me;
}
export function decke(scene, w, d, h, material, { x = 0, z = 0 } = {}) {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  me.rotation.x = Math.PI / 2; me.position.set(x, h, z); me.receiveShadow = true; scene.add(me); return me;
}
// Wand als vertikale Ebene: Mittelpunkt (x,z), Breite, Hoehe, Blickrichtung ry (0 = Normal +z)
export function wand(scene, x, z, breite, hoehe, ry, material, { y0 = 0 } = {}) {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(breite, hoehe), material);
  me.position.set(x, y0 + hoehe / 2, z); me.rotation.y = ry; me.receiveShadow = true; scene.add(me); return me;
}
// Wand mit rechteckiger Oeffnung (fuer Fenster, Tueren) aus vier Teilen
export function wandMitLoch(scene, x, z, breite, hoehe, ry, material, loch) {
  // loch: { x (relativ zur Wandmitte), unten, oben, breite }
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const add = (w, h, cx, cy, rep) => {
    if (w <= 0.001 || h <= 0.001) return;
    const mm = material.clone(); if (mm.map) { mm.map = mm.map.clone(); mm.map.needsUpdate = true; mm.map.repeat.set(mm.map.repeat.x * w / breite, mm.map.repeat.y * h / hoehe); }
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mm); me.position.set(cx, cy, 0); me.receiveShadow = true; g.add(me);
  };
  const links = -breite / 2, rechts = breite / 2, lL = loch.x - loch.breite / 2, lR = loch.x + loch.breite / 2;
  add(lL - links, hoehe, (links + lL) / 2, hoehe / 2);
  add(rechts - lR, hoehe, (lR + rechts) / 2, hoehe / 2);
  add(loch.breite, loch.unten, loch.x, loch.unten / 2);
  add(loch.breite, hoehe - loch.oben, loch.x, (loch.oben + hoehe) / 2);
  return g;
}

// Tisch
export function tisch(scene, x, z, { w = 1.2, d = 0.8, h = 0.76, holzMat, rund = false } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const hm = holzMat || m('#5a3a22', { rau: 0.6 });
  if (rund) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.05, 28), hm); p.position.y = h; p.castShadow = p.receiveShadow = true; g.add(p);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 10), hm); s.position.y = h / 2; s.castShadow = true; g.add(s);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 16), hm); f.position.y = 0.025; g.add(f);
  } else {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), hm); p.position.y = h; p.castShadow = p.receiveShadow = true; g.add(p);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, 0.07), hm); b.position.set(sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)); b.castShadow = true; g.add(b);
    }
  }
  return g;
}
export function stuhl(scene, x, z, ry = 0, holzMat) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const hm = holzMat || m('#4a2e1a', { rau: 0.65 });
  const sitz = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.42), hm); sitz.position.y = 0.46; sitz.castShadow = true; g.add(sitz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.045), hm); b.position.set(sx * 0.19, 0.23, sz * 0.18); g.add(b); }
  const lehne = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.04), hm); lehne.position.set(0, 0.74, -0.2); lehne.castShadow = true; g.add(lehne);
  return g;
}
export function hocker(scene, x, z, hm) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.06, 14), hm); s.position.y = 0.78; s.castShadow = true; g.add(s);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.78, 6), hm); b.position.set(Math.cos(a) * 0.13, 0.39, Math.sin(a) * 0.13); b.rotation.set(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08); g.add(b); }
  return g;
}

// Kerze mit flackerndem Flammen-Sprite (ohne eigenes Licht; Licht separat)
export function kerze(scene, x, y, z, { h = 0.14, r = 0.022, farbe = '#efe6d2' } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m(farbe, { rau: 0.5, emissive: '#ffb060', ei: 0.08 })); k.position.y = h / 2; g.add(k);
  const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flamme(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fl.scale.set(0.035, 0.07, 1); fl.position.y = h + 0.03; g.add(fl);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xffa040, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  gl.scale.setScalar(0.32); gl.position.y = h + 0.03; g.add(gl);
  g.userData.flamme = fl; g.userData.glow = gl; g.userData.p = Math.random() * 10;
  return g;
}
export function flackern(kerzen, t) {
  for (const k of kerzen) {
    const f = 0.85 + Math.sin(t * 11 + k.userData.p) * 0.08 + Math.sin(t * 23 + k.userData.p * 2) * 0.07;
    k.userData.flamme.scale.set(0.035 * (2 - f), 0.07 * f, 1);
    k.userData.glow.material.opacity = 0.28 + f * 0.1;
  }
}
export function flackerLicht(licht, basis, t, seed = 0) {
  licht.intensity = basis * (0.85 + Math.sin(t * 9 + seed) * 0.06 + Math.sin(t * 17.3 + seed * 3) * 0.05 + Math.sin(t * 31 + seed) * 0.04);
}

// Kaminfeuer: mehrere Flammen-Sprites
export function feuer(scene, x, y, z, breite = 0.7) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const flammen = [];
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flamme(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color().setHSL(0.07 + Math.random() * 0.03, 1, 0.6) }));
    s.position.set((Math.random() - 0.5) * breite, 0.15, (Math.random() - 0.5) * 0.2);
    s.userData = { p: Math.random() * 10, b: 0.18 + Math.random() * 0.15 };
    g.add(s); flammen.push(s);
  }
  for (let i = 0; i < 4; i++) {
    const scheit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, breite * 0.9, 8), m('#2a1a10', { rau: 0.9, emissive: '#ff5010', ei: 0.25 }));
    scheit.rotation.z = Math.PI / 2; scheit.rotation.y = (i - 1.5) * 0.4; scheit.position.y = 0.05 + (i % 2) * 0.06; g.add(scheit);
  }
  const glut = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xff6a20, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  glut.scale.set(breite * 2.2, 0.9, 1); glut.position.y = 0.2; g.add(glut);
  g.userData.update = (t) => {
    for (const s of flammen) {
      const f = 0.75 + Math.sin(t * 8 + s.userData.p) * 0.2 + Math.sin(t * 19 + s.userData.p * 3) * 0.12;
      s.scale.set(s.userData.b * 1.1, s.userData.b * 2.4 * f, 1);
      s.position.y = 0.12 + s.userData.b * f;
    }
  };
  return g;
}

// Regal mit Buechern (instanziert)
export function buecherregal(scene, x, z, ry, { w = 1.6, h = 2.2, d = 0.35, boeden = 5, holzMat, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const hm = holzMat || m('#3d2716', { rau: 0.7 });
  const rueck = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), hm); rueck.position.set(0, h / 2, -d / 2); g.add(rueck);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, d), hm); sw.position.set(s * w / 2, h / 2, 0); sw.castShadow = true; g.add(sw); }
  const farben = ['#6e1f1a', '#1f3a5a', '#2f4a2a', '#5a4a22', '#3e2a4a', '#2a2a2a', '#7a5a3a', '#8a3a1a'].map((c) => new THREE.Color(c));
  const bgeo = new THREE.BoxGeometry(1, 1, 1);
  const anz = boeden * Math.floor(w / 0.035);
  const inst = new THREE.InstancedMesh(bgeo, m('#ffffff', { rau: 0.75 }), anz);
  let n = 0; let s = seed * 9301;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const dummy = new THREE.Object3D();
  for (let b = 0; b < boeden; b++) {
    const y = 0.05 + b * (h - 0.1) / boeden;
    const brett = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), hm); brett.position.set(0, y, 0); brett.receiveShadow = true; g.add(brett);
    let bx = -w / 2 + 0.04;
    while (bx < w / 2 - 0.06 && n < anz) {
      const bw = 0.025 + r() * 0.035, bh = (h / boeden) * (0.55 + r() * 0.3);
      if (r() < 0.06) { bx += 0.06; continue; }
      dummy.position.set(bx + bw / 2, y + 0.015 + bh / 2, 0.02 - r() * 0.03);
      dummy.rotation.set(0, 0, r() < 0.05 ? 0.2 : 0);
      dummy.scale.set(bw, bh, d * 0.75); dummy.updateMatrix();
      inst.setMatrixAt(n, dummy.matrix); inst.setColorAt(n, farben[(r() * farben.length) | 0].clone().multiplyScalar(0.7 + r() * 0.5));
      n++; bx += bw + 0.002;
    }
  }
  inst.count = n; inst.castShadow = true; inst.receiveShadow = true; g.add(inst);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.04), hm); top.position.y = h; g.add(top);
  return g;
}

// Bilderrahmen mit einfachem gemaltem Motiv
export function bild(scene, x, y, z, ry, w = 0.6, h = 0.45, motiv = 'landschaft') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const gg = c.getContext('2d');
  if (motiv === 'landschaft') {
    const gr = gg.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, '#9ab3c9'); gr.addColorStop(0.6, '#e8d2a8'); gr.addColorStop(1, '#5a6a3a');
    gg.fillStyle = gr; gg.fillRect(0, 0, 128, 96);
    gg.fillStyle = '#4a5a3a'; gg.beginPath(); gg.moveTo(0, 70); gg.lineTo(40, 40); gg.lineTo(70, 60); gg.lineTo(100, 35); gg.lineTo(128, 62); gg.lineTo(128, 96); gg.lineTo(0, 96); gg.fill();
  } else if (motiv === 'portraet') {
    gg.fillStyle = '#2a1e16'; gg.fillRect(0, 0, 128, 96);
    gg.fillStyle = '#c9a27a'; gg.beginPath(); gg.ellipse(64, 40, 16, 20, 0, 0, Math.PI * 2); gg.fill();
    gg.fillStyle = '#3a2a3a'; gg.beginPath(); gg.ellipse(64, 96, 36, 34, 0, Math.PI, 0); gg.fill();
    gg.fillStyle = '#5a3a1a'; gg.beginPath(); gg.ellipse(64, 28, 18, 12, 0, Math.PI, 0); gg.fill();
  } else {
    gg.fillStyle = '#1a2a3a'; gg.fillRect(0, 0, 128, 96);
    gg.fillStyle = '#e8d8a8'; gg.beginPath(); gg.arc(90, 30, 10, 0, Math.PI * 2); gg.fill();
    gg.fillStyle = '#0a1018'; gg.fillRect(0, 70, 128, 26);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), m('#7a5a2a', { rau: 0.4, metall: 0.5 })); g.add(rahmen);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); b.position.z = 0.021; g.add(b);
  return g;
}

// Himmelskuppel
export function himmelKuppel(scene, tex, r = 300) {
  const me = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  me.renderOrder = -1; scene.add(me); return me;
}

// Schild an einer Halterung (haengend)
export function haengeschild(scene, x, y, z, ry, text, opt = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.9), m('#1c1612', { rau: 0.5, metall: 0.7 })); arm.position.set(0, 0.35, 0.45); g.add(arm);
  const pivot = new THREE.Group(); pivot.position.set(0, 0.33, 0.75); g.add(pivot);
  const tex = T.schild(text, opt);
  const brett = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.95), [m('#2b1d14'), m('#2b1d14'), m('#2b1d14'), m('#2b1d14'),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })]);
  // Schrift auf beiden Seiten: Box-Seiten 0/1 sind +x/-x
  brett.material[0] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  brett.material[1] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  brett.material[4] = brett.material[5] = m('#2b1d14');
  brett.position.y = -0.22; brett.castShadow = true; pivot.add(brett);
  g.userData.pivot = pivot;
  return g;
}
