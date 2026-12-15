// Bausteine fuer Teil 2 (Reise zur Akademie): Dampflok, Wagen, Dampf, Schloss, Banner, Sternenhimmel.
import * as THREE from '../vendor/three.module.js';
import * as B from './bau.js';
import * as T from './textures.js';
import { HAEUSER } from './data.js';

const lackRot = () => B.m('#6a1a18', { metall: 0.5, rau: 0.35 });
const schwarz = () => B.m('#1a1816', { metall: 0.6, rau: 0.45 });
const messing = () => B.m('#c9a35a', { metall: 0.9, rau: 0.3 });

// Rad mit Speichen (liegt in der YZ-Ebene, Achse entlang X)
function rad(r, mat, speiche) {
  const g = new THREE.Group();
  const reif = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.09, 8, 28), mat); reif.rotation.y = Math.PI / 2; g.add(reif);
  const nabe = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.18, 0.14, 12), speiche); nabe.rotation.z = Math.PI / 2; g.add(nabe);
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, r * 1.85, 0.05), speiche); s.rotation.x = (i / 10) * Math.PI; g.add(s);
  }
  return g;
}

// Dampflok, Front zeigt nach -Z. Gibt { gruppe, schlot, raeder }
export function dampflok() {
  const g = new THREE.Group();
  const rot = lackRot(), sw = schwarz(), ms = messing();
  const kessel = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 6.2, 28), rot); kessel.rotation.x = Math.PI / 2; kessel.position.set(0, 2.25, -1.2); g.add(kessel);
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.03, 6, 28), ms); b.position.set(0, 2.25, -3.9 + i * 1.4); g.add(b); }
  const rauchkammer = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.2, 28), sw); rauchkammer.rotation.x = Math.PI / 2; rauchkammer.position.set(0, 2.25, -4.9); g.add(rauchkammer);
  const tuer = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 24), sw); tuer.rotation.x = Math.PI / 2; tuer.position.set(0, 2.25, -5.52); g.add(tuer);
  const stern = new THREE.Mesh(new THREE.CircleGeometry(0.22, 5), ms); stern.position.set(0, 2.25, -5.58); stern.rotation.y = Math.PI; g.add(stern);
  const schlot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.3, 16), sw); schlot.position.set(0, 3.75, -4.8); g.add(schlot);
  const kranz = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.06, 6, 16), ms); kranz.rotation.x = Math.PI / 2; kranz.position.set(0, 4.38, -4.8); g.add(kranz);
  const dom = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), ms); dom.position.set(0, 3.15, -2.4); g.add(dom);
  const dom2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.35, 16), ms); dom2.position.set(0, 3.12, -2.4); g.add(dom2);
  // Fuehrerhaus
  const haus = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.2), rot); haus.position.set(0, 2.9, 2.6); g.add(haus);
  const dach = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 2.7), sw); dach.position.set(0, 4.15, 2.6); g.add(dach);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), B.m('#ffd890', { emissive: '#ffb060', ei: 1.2 })); f.position.set(s * 1.26, 3.3, 2.4); f.rotation.y = s * Math.PI / 2; g.add(f); }
  // Rahmen, Umlauf, Puffer
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 10.5), sw); rahmen.position.set(0, 1.15, -0.6); g.add(rahmen);
  const umlauf = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 7.4), sw); umlauf.position.set(0, 1.4, -1.6); g.add(umlauf);
  for (const s of [-1, 1]) {
    const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 14), ms); pb.rotation.x = Math.PI / 2; pb.position.set(s * 0.9, 1.15, -6.0); g.add(pb);
    const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), B.m('#fff2c0', { emissive: '#ffd070', ei: 3 })); lampe.position.set(s * 0.8, 1.75, -5.75); g.add(lampe);
  }
  const brust = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.5, 0.15), rot); brust.position.set(0, 1.15, -5.85); g.add(brust);
  // Raeder
  const raeder = [];
  for (const s of [-1, 1]) {
    for (const z of [-2.8, -0.9, 1.0]) { const r = rad(0.78, sw, rot); r.position.set(s * 1.05, 0.8, z); g.add(r); raeder.push(r); }
    for (const z of [-4.8, 3.2]) { const r = rad(0.45, sw, sw); r.position.set(s * 1.05, 0.47, z); g.add(r); raeder.push(r); }
    const stange = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 3.9), ms); stange.position.set(s * 1.18, 0.8, -0.9); g.add(stange); stange.userData.kuppel = true;
    raeder.push(stange);
  }
  // Namensschild
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), new THREE.MeshStandardMaterial({ map: T.schild('Akademie-Express', { breite: 512, hoehe: 90, grund: '#5a1412', schrift: '#f0d080', rand: '#c9a35a' }), roughness: 0.4, metalness: 0.4 }));
  for (const s of [-1, 1]) { const k = schild.clone(); k.position.set(s * 0.97, 2.25, -1.2); k.rotation.y = s * Math.PI / 2; g.add(k); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { gruppe: g, schlot: new THREE.Vector3(0, 4.5, -4.8), raeder };
}

// Personenwagen: Laenge entlang Z, Mitte im Ursprung
export function wagen({ laenge = 14, seed = 1, licht = true } = {}) {
  const g = new THREE.Group();
  const rot = lackRot(), sw = schwarz(), ms = messing();
  const fensterTex = T.fensterLicht(seed, licht);
  const fenster = new THREE.MeshStandardMaterial({ map: fensterTex, emissive: '#ffcc88', emissiveMap: fensterTex, emissiveIntensity: licht ? 0.9 : 0.1, roughness: 0.2 });
  const kasten = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, laenge), rot); kasten.position.y = 2.3; g.add(kasten);
  const dach = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, laenge + 0.1, 24, 1, false, -Math.PI / 2.8, Math.PI / 1.4), B.m('#2a2622', { rau: 0.7 })); dach.rotation.x = Math.PI / 2; dach.rotation.y = Math.PI; dach.position.y = 2.35; dach.rotation.z = Math.PI; g.add(dach);
  const n = Math.floor(laenge / 2.1);
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), fenster); f.position.set(s * 1.41, 2.6, -laenge / 2 + 1.2 + i * (laenge - 2.4) / (n - 1)); f.rotation.y = s * Math.PI / 2; g.add(f);
    }
    const linie = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, laenge), ms); linie.position.set(s * 1.41, 1.95, 0); g.add(linie);
    const linie2 = linie.clone(); linie2.position.y = 3.2; g.add(linie2);
    for (const z of [-laenge / 2 + 0.6, laenge / 2 - 0.6]) { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 0.8), B.m('#4a1210', { rau: 0.4 })); tr.position.set(s * 1.42, 2.05, z); g.add(tr); }
  }
  const unter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, laenge - 1), sw); unter.position.y = 0.85; g.add(unter);
  for (const z of [-laenge / 2 + 2, laenge / 2 - 2]) for (const s of [-1, 1]) for (const dz of [-0.7, 0.7]) { const r = rad(0.45, sw, sw); r.position.set(s * 0.95, 0.47, z + dz); g.add(r); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// Gleis entlang Z von z0 bis z1 bei x
export function gleis(sc, x, z0, z1) {
  const l = Math.abs(z1 - z0), zm = (z0 + z1) / 2;
  const sm = B.m('#6a6a70', { metall: 0.9, rau: 0.3 });
  for (const s of [-0.72, 0.72]) B.quader(sc, 0.07, 0.15, l, sm, x + s, 0.24, zm, { schatten: false });
  const n = Math.floor(l / 0.7);
  const sw = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 0.26), B.m('#3a2c20', { rau: 0.95 }), n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { d.position.set(x, 0.1, Math.min(z0, z1) + i * 0.7 + 0.35); d.updateMatrix(); sw.setMatrixAt(i, d.matrix); }
  sw.receiveShadow = true; sc.add(sw);
  const schotter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, l), B.texMat(T.pflaster({ grau: 38, seed: 41 }), { rx: 2, ry: l / 2, rau: 1 })); schotter.position.set(x, 0.04, zm); schotter.receiveShadow = true; sc.add(schotter);
}

// Dampfwolken: Sprites, die aufsteigen und verblassen
export function dampf(sc, quelle, { anzahl = 40, farbe = '#e8e4dc', tempo = 1.4, groesse = 1.4, wind = new THREE.Vector3(0, 0, 0.6), dichte = 1 } = {}) {
  const tex = T.glow();
  const teile = [];
  for (let i = 0; i < anzahl; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: farbe, transparent: true, depthWrite: false, opacity: 0 }));
    sc.add(s); teile.push({ s, t: Math.random() * 4, v: new THREE.Vector3() });
  }
  let staerke = dichte;
  const obj = {
    setzeStaerke(x) { staerke = x; },
    update(dt) {
      for (const p of teile) {
        p.t += dt * tempo * 0.4;
        if (p.t > 4) {
          p.t = Math.random() * 0.2;
          p.s.position.copy(quelle).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3));
          p.v.set((Math.random() - 0.5) * 0.4, 1.2 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4).multiplyScalar(tempo);
          p.aktiv = Math.random() < staerke;
        }
        p.s.position.addScaledVector(p.v, dt).addScaledVector(wind, dt);
        p.v.multiplyScalar(1 - dt * 0.35);
        const k = p.t / 4;
        p.s.scale.setScalar(groesse * (0.4 + k * 2.4));
        p.s.material.opacity = p.aktiv ? Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * 0.55 : 0;
      }
    },
  };
  return obj;
}

// Sternenhimmel bei Nacht
export function nachthimmel(sc, { mond = true, r = 400 } = {}) {
  return B.himmelKuppel(sc, T.himmel([[0, '#03050f'], [0.32, '#0a1330'], [0.47, '#1a2448'], [0.5, '#2a2a40'], [0.53, '#0a0a12'], [1, '#050508']], { sterne: 900, mond: mond ? [760, 150] : null, wolken: 4 }), r);
}

// Banner eines Hauses (Canvas): Farbe, Tier-Symbol, Name
export function bannerTex(hausId) {
  const H = HAEUSER[hausId];
  const c = document.createElement('canvas'); c.width = 256; c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = H.farbe; g.fillRect(0, 0, 256, 640);
  const grad = g.createLinearGradient(0, 0, 256, 0); grad.addColorStop(0, 'rgba(0,0,0,0.35)'); grad.addColorStop(0.5, 'rgba(255,255,255,0.08)'); grad.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 640);
  g.strokeStyle = '#d8b860'; g.lineWidth = 10; g.strokeRect(14, 14, 228, 560);
  // Spitze unten
  g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.moveTo(0, 600); g.lineTo(128, 640); g.lineTo(0, 640); g.fill(); g.beginPath(); g.moveTo(256, 600); g.lineTo(128, 640); g.lineTo(256, 640); g.fill();
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#f0d890'; g.strokeStyle = '#f0d890'; g.lineWidth = 8; g.lineCap = 'round';
  zeichneTier(g, H.tier, 128, 250, 1);
  g.font = 'bold 30px Georgia'; g.textAlign = 'center'; g.fillStyle = '#f4e4b0'; g.fillText(H.name.toUpperCase(), 128, 470);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Einfache Tiersymbole als Linien und Flaechen
export function zeichneTier(g, tier, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath();
  if (tier === 'Hirsch') {
    g.ellipse(0, 30, 34, 44, 0, 0, Math.PI * 2); g.fill();
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 18, -8); g.quadraticCurveTo(sx * 40, -60, sx * 30, -110); g.moveTo(sx * 30, -50); g.lineTo(sx * 64, -70); g.moveTo(sx * 34, -80); g.lineTo(sx * 70, -104); g.moveTo(sx * 24, -30); g.lineTo(sx * 52, -36); g.stroke(); }
  } else if (tier === 'Fuchs') {
    g.moveTo(0, 80); g.lineTo(-58, -10); g.lineTo(-52, -90); g.lineTo(-20, -40); g.lineTo(20, -40); g.lineTo(52, -90); g.lineTo(58, -10); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(-22, 0, 8, 5, 0.4, 0, Math.PI * 2); g.ellipse(22, 0, 8, 5, -0.4, 0, Math.PI * 2); g.fill();
  } else if (tier === 'Eule') {
    g.ellipse(0, 10, 52, 72, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(-22, -14, 16, 0, Math.PI * 2); g.arc(22, -14, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f0d890'; g.beginPath(); g.moveTo(-40, -50); g.lineTo(-48, -84); g.lineTo(-20, -60); g.moveTo(40, -50); g.lineTo(48, -84); g.lineTo(20, -60); g.fill();
  } else {
    g.ellipse(0, 20, 62, 58, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-44, -34, 20, 0, Math.PI * 2); g.arc(44, -34, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(0, 40, 18, 12, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// Haengendes Banner
export function banner(sc, hausId, x, y, z, ry = 0, b = 1.4, h = 3.5) {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(b, h, 1, 8), new THREE.MeshStandardMaterial({ map: bannerTex(hausId), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
  me.position.set(x, y, z); me.rotation.y = ry; sc.add(me);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, b + 0.3, 8), messing()); stange.rotation.z = Math.PI / 2; stange.position.set(0, h / 2 + 0.02, 0); me.add(stange);
  return me;
}

// Das Schloss Morgenfels auf einem Felsen (Nachtansicht mit erleuchteten Fenstern). Ursprung = Fuss des Felsens.
export function schloss(sc, { seed = 3 } = {}) {
  const g = new THREE.Group(); sc.add(g);
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const fels = B.texMat(T.fels({ seed: 12, farbe: [25, 8, 22] }), { rau: 0.95, rx: 6, ry: 4 });
  // Fels: verformter Kegelstumpf
  const fg = new THREE.CylinderGeometry(34, 52, 46, 40, 12);
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const d = 1 + Math.sin(a * 5 + y * 0.12) * 0.08 + Math.sin(a * 13 + y * 0.3) * 0.04 + Math.sin(y * 0.4) * 0.03;
    p.setXYZ(i, x * d, y, z * d);
  }
  fg.computeVertexNormals();
  const felsM = new THREE.Mesh(fg, fels); felsM.position.y = 23 - 4; g.add(felsM);
  const stein = B.texMat(T.steinplatten({ hell: 46, sat: 6, hue: 35, n: 3, seed: 31 }), { rau: 0.9, rx: 4, ry: 3 });
  const dachM = B.texMat(T.dach({ farbe: [210, 25, 22], seed: 7 }), { rau: 0.75, rx: 3, ry: 2 });
  const fensterTex = T.fensterLicht(seed, true);
  const fensterM = new THREE.MeshStandardMaterial({ map: fensterTex, emissive: '#ffb860', emissiveMap: fensterTex, emissiveIntensity: 2.2, roughness: 0.4 });
  const basis = 42;
  const fensterReihe = (gr, w, h, d, y0, etagen) => {
    for (let e = 0; e < etagen; e++) for (const seite of [0, 1, 2, 3]) {
      const n = Math.max(1, Math.floor((seite % 2 ? d : w) / 3.2));
      for (let i = 0; i < n; i++) {
        if (r() < 0.25) continue;
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6), fensterM);
        const lang = seite % 2 ? d : w, off = -lang / 2 + (i + 0.5) * lang / n;
        const ry = [0, Math.PI / 2, Math.PI, -Math.PI / 2][seite];
        const dist = (seite % 2 ? w : d) / 2 + 0.03;
        f.position.set(Math.sin(ry) * dist + Math.cos(ry) * off, y0 + 2 + e * 3.6, Math.cos(ry) * dist - Math.sin(ry) * off);
        f.rotation.y = ry; gr.add(f);
      }
    }
  };
  const block = (x, z, w, h, d, ry = 0) => {
    const gr = new THREE.Group(); gr.position.set(x, basis, z); gr.rotation.y = ry; g.add(gr);
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stein); k.position.y = h / 2; gr.add(k);
    const dach = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.02, Math.min(w, d) * 0.7, 4), dachM); dach.position.y = h + Math.min(w, d) * 0.35; dach.rotation.y = Math.PI / 4; dach.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414); gr.add(dach);
    fensterReihe(gr, w, h, d, 0, Math.floor(h / 3.6));
    return gr;
  };
  const turm = (x, z, rad, h) => {
    const gr = new THREE.Group(); gr.position.set(x, basis, z); g.add(gr);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.08, h, 18), stein); k.position.y = h / 2; gr.add(k);
    const kranz = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.18, rad * 1.18, 1.2, 18), stein); kranz.position.y = h; gr.add(kranz);
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.25, rad * 3.2, 18), dachM); spitze.position.y = h + 0.6 + rad * 1.6; gr.add(spitze);
    for (let e = 0; e < Math.floor(h / 4); e++) for (let i = 0; i < 4; i++) {
      if (r() < 0.3) continue;
      const a = (i / 4) * Math.PI * 2 + e;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.5), fensterM); f.position.set(Math.sin(a) * (rad + 0.05), 3 + e * 4, Math.cos(a) * (rad + 0.05)); f.rotation.y = a; gr.add(f);
    }
    const fahne = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), B.m('#8c2a1f', { rau: 0.8 })); fahne.material.side = THREE.DoubleSide; fahne.position.set(0.85, h + rad * 3.4 + 1.2, 0); gr.add(fahne);
    return gr;
  };
  block(0, 0, 30, 16, 14);          // Hauptbau mit grosser Halle
  block(-14, -10, 10, 22, 10);      // Westfluegel
  block(15, -8, 12, 19, 10);
  block(2, -14, 16, 12, 8);
  turm(-17, 8, 4, 30); turm(17, 8, 3.5, 26); turm(-4, -18, 3, 36); turm(10, -18, 2.6, 24); turm(24, -2, 2.4, 20); turm(-24, -4, 2.8, 22);
  // Grosse Fenster der Halle (Front)
  const hallM = new THREE.MeshStandardMaterial({ color: '#ffd8a0', emissive: '#ffb050', emissiveIntensity: 2.6 });
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 5.5), hallM); f.position.set(-11 + i * 4.4, basis + 7, 7.04); g.add(f); const bo = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16, 0, Math.PI), hallM); bo.position.set(-11 + i * 4.4, basis + 9.75, 7.04); g.add(bo); }
  g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
  return g;
}

// Personen-Silhouetten fuer grosse Menschenmengen in der Ferne (billig, instanziert)
export function menge(sc, positionen, { farbe = '#1e1c22', hoehe = 1.4 } = {}) {
  const n = positionen.length;
  const koerper = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, hoehe * 0.55, 4, 8), B.m(farbe, { rau: 0.9 }), n);
  const kopf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), B.m('#d8b090', { rau: 0.7 }), n);
  const d = new THREE.Object3D();
  positionen.forEach(([x, y, z, sk = 1], i) => {
    d.position.set(x, y + hoehe * 0.42 * sk, z); d.scale.setScalar(sk); d.updateMatrix(); koerper.setMatrixAt(i, d.matrix);
    d.position.set(x, y + hoehe * 0.92 * sk, z); d.updateMatrix(); kopf.setMatrixAt(i, d.matrix);
  });
  sc.add(koerper, kopf);
  return { koerper, kopf };
}

// Haus aus den Persoenlichkeitswerten (zwei beste Haeuser)
export function hausWertung(traits) {
  const t = (k) => traits[k] || 0;
  const w = {
    hirschhorn: t('mut') * 1.0 + t('entschlossenheit') * 0.9,
    fuchsfeuer: t('ehrgeiz') * 1.0 + t('entschlossenheit') * 0.3 + t('wissbegierde') * 0.3,
    eulenlicht: t('wissbegierde') * 1.0 + t('kreativitaet') * 0.9,
    baerenherz: t('loyalitaet') * 1.0 + t('hilfsbereitschaft') * 0.9,
  };
  return Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
