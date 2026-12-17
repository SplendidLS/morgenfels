// Teil 2, Szene 4: Die Grosse Halle. Rede der Rektorin, Einteilung am Herzstein, Festessen.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { avatar, updateAvatar } from '../avatar.js';
import { zufallsAussehen } from '../mhkind.js';
import { banner, hausWertung } from '../reise.js';
import { claraAussehen } from './bahnhof.js';
import { HAEUSER } from '../data.js';

export const id = 'halle';
const TISCH_X = { hirschhorn: -7.2, fuchsfeuer: -2.4, eulenlicht: 2.4, baerenherz: 7.2 };
const STEIN = new THREE.Vector3(0, 0, -29.2);

export async function bauen(E, opts = {}) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#0a0806');
  sc.fog = new THREE.Fog('#140e0a', 30, 70);
  const W = 22, Lz = 42, H = 14;
  // ------------------------------------------------ Raum
  B.boden(sc, W, Lz, T.steinplatten({ hell: 44, sat: 8, hue: 32, n: 3, seed: 91 }), { pro: 2.5, z: -Lz / 2 + 1, rau: 0.6 });
  const wandM = B.texMat(T.ziegel({ farbe: [30, 14, 40], fuge: '#4a4238', seed: 92, breit: 6, hoch: 12 }), { rau: 0.95, rx: 5, ry: 3 });
  B.wand(sc, 0, 1, W, H, Math.PI, wandM); B.wand(sc, 0, -Lz + 1, W, H, 0, wandM);
  for (const s of [-1, 1]) B.wand(sc, s * W / 2, -Lz / 2 + 1, Lz, H, -s * Math.PI / 2, wandM);
  E.box(-20, 20, 0.6, 4); E.box(-20, 20, -60, -Lz + 1.6); E.box(-20, -W / 2 + 0.4, -60, 4); E.box(W / 2 - 0.4, 20, -60, 4);
  // Decke mit Balken
  B.decke(sc, W, Lz, H, B.m('#1e1610', { rau: 0.9 }), { z: -Lz / 2 + 1 });
  const balkenM = B.texMat(T.holz({ farbe: [22, 40, 18], dielen: 2, seed: 4 }), { rau: 0.7 });
  for (let z = -2; z > -Lz; z -= 4) B.quader(sc, W, 0.5, 0.45, balkenM, 0, H - 0.6, z);
  // Hohe Fenster (Mondlicht)
  const fensterM = new THREE.MeshStandardMaterial({ color: '#3a5080', emissive: '#4a6aa8', emissiveIntensity: 0.9, roughness: 0.2 });
  const sprosse = B.m('#2a2018', { metall: 0.4 });
  for (const s of [-1, 1]) for (let z = -5; z > -Lz + 4; z -= 6) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7), fensterM); f.position.set(s * (W / 2 - 0.02), 7.5, z); f.rotation.y = -s * Math.PI / 2; sc.add(f);
    const bo = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20, 0, Math.PI), fensterM); bo.position.set(s * (W / 2 - 0.02), 11, z); bo.rotation.y = -s * Math.PI / 2; sc.add(bo);
    for (const dy of [-1.5, 0.8, 3]) B.quader(sc, 0.06, 0.06, 2.2, sprosse, s * (W / 2 - 0.05), 7.5 + dy, z);
    B.quader(sc, 0.06, 7, 0.06, sprosse, s * (W / 2 - 0.05), 7.5, z);
  }
  // Grosses Rundfenster hinter dem Podest
  const rund = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshStandardMaterial({ color: '#1e2a50', emissive: '#2a3a70', emissiveIntensity: 0.9 })); rund.position.set(0, 10.5, -Lz + 1.05); sc.add(rund);
  for (let i = 0; i < 8; i++) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 6.4, 0.05), sprosse); sp2.position.set(0, 10.5, -Lz + 1.08); sp2.rotation.z = i / 8 * Math.PI; sc.add(sp2); }
  const rr = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 8, 40), sprosse); rr.position.set(0, 10.5, -Lz + 1.08); sc.add(rr);
  // Podest und Lehrertisch
  const holzM = B.texMat(T.holz({ farbe: [20, 42, 22], dielen: 5, seed: 7 }), { rau: 0.45 });
  B.quader(sc, W - 1, 0.6, 7, B.texMat(T.steinplatten({ hell: 38, sat: 6, hue: 30, n: 2, seed: 93 }), { rx: 6, ry: 2 }), 0, 0.3, -Lz + 4.6);
  B.quader(sc, 12, 0.08, 1.2, holzM, 0, 1.38, -35.5); B.quader(sc, 11.6, 0.75, 1.0, holzM, 0, 0.98, -35.5);
  E.box(-W / 2, W / 2, -Lz, -31.4);
  // Banner hinter dem Lehrertisch und an den Waenden
  Object.keys(TISCH_X).forEach((h, i) => {
    banner(sc, h, -6 + i * 4, 7, -Lz + 1.1, 0, 2, 5);
    for (const s of [-1, 1]) if ((s < 0 && i < 2) || (s > 0 && i >= 2)) banner(sc, h, s * (W / 2 - 0.15), 9.5, -10 - (i % 2) * 12, -s * Math.PI / 2, 1.6, 4);
  });
  // Vier lange Tische mit Baenken
  for (const [haus, x] of Object.entries(TISCH_X)) {
    B.quader(sc, 1.2, 0.08, 22, holzM, x, 0.78, -16.5); B.quader(sc, 0.9, 0.7, 21.6, holzM, x, 0.39, -16.5);
    for (const s of [-1, 1]) B.quader(sc, 0.35, 0.45, 22, holzM, x + s * 0.95, 0.22, -16.5);
    E.box(x - 1.15, x + 1.15, -27.6, -5.4);
    const lauf = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 21.6), B.m(HAEUSER[haus].farbe, { rau: 0.9 })); lauf.rotation.x = -Math.PI / 2; lauf.position.set(x, 0.825, -16.5); sc.add(lauf);
  }
  // Schwebende Lichter
  const lichtTex = T.glow();
  const lichter = [];
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lichtTex, color: '#ffd890', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set((Math.random() - 0.5) * (W - 3), 6 + Math.random() * 5, -2 - Math.random() * (Lz - 6)); s.scale.setScalar(0.35 + Math.random() * 0.25);
    s.userData = { y: s.position.y, p: Math.random() * 10 }; sc.add(s); lichter.push(s);
    const kern = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), B.m('#fff4d0', { emissive: '#ffe0a0', ei: 3 })); s.add(kern); kern.scale.setScalar(1 / s.scale.x);
  }
  for (const [x, z] of [[-5, -8], [5, -8], [-5, -22], [5, -22], [0, -34]]) { const l = new THREE.PointLight('#ffcf90', 24, 22, 1.3); l.position.set(x, 8, z); sc.add(l); if (z === -22 && x < 0) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); } }
  sc.add(new THREE.HemisphereLight('#5a5a7a', '#2a1a10', 0.35));
  // Feuerschalen
  const feuer = [];
  for (const [x, z] of [[-9.5, -31], [9.5, -31], [-9.5, -3], [9.5, -3]]) {
    B.zylinder(sc, 0.2, 0.3, 1.4, B.m('#3a3028', { metall: 0.6 }), x, 0.7, z, 10);
    const sch = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.3, 0.35, 14), B.m('#5a4a30', { metall: 0.8, rau: 0.4 })); sch.position.set(x, 1.55, z); sc.add(sch);
    feuer.push(B.feuer(sc, x, 1.6, z, 0.6));
  }
  // ------------------------------------------------ Der Herzstein
  const steinM = B.texMat(T.fels({ seed: 33, farbe: [30, 10, 40] }), { rau: 0.8, rx: 1, ry: 1 });
  const sockel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.0, 10), steinM); sockel.position.set(STEIN.x, 0.5, STEIN.z); sc.add(sockel);
  const herz = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: '#2a2230', roughness: 0.25, metalness: 0.3, emissive: '#ffd090', emissiveIntensity: 0.1, flatShading: true }));
  herz.position.set(STEIN.x, 1.24, STEIN.z); herz.scale.y = 0.85; sc.add(herz);
  E.boxUm(STEIN.x, STEIN.z, 1.2, 1.2);
  const flammeGr = new THREE.Group(); flammeGr.position.set(STEIN.x, 1.6, STEIN.z); sc.add(flammeGr);
  const flammen = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flamme(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd890', opacity: 0 }));
    s.position.set((Math.random() - 0.5) * 0.3, Math.random() * 0.4, (Math.random() - 0.5) * 0.3); s.userData = { p: Math.random() * 10 }; flammeGr.add(s); flammen.push(s);
  }
  const herzLicht = new THREE.PointLight('#ffd890', 0, 12, 1.4); herzLicht.position.set(STEIN.x, 2.2, STEIN.z); sc.add(herzLicht);
  const flamme = { staerke: 0, farbe: new THREE.Color('#ffd890'), ziel: new THREE.Color('#ffd890') };

  // ------------------------------------------------ Schueler an den Tischen
  const figuren = [];
  const sitzend = (x, z, seed, haus, seite) => {
    const a = avatar('mh', { groesse: 1.38 + (seed % 5) * 0.06, sitzt: true, umhang: { farbe: '#1a1a20', akzent: HAEUSER[haus].farbe }, aussehen: zufallsAussehen(seed) });
    a.root.position.set(x + seite * 0.95, 0.05, z); a.root.rotation.y = -seite * Math.PI / 2; sc.add(a.root); figuren.push(a);
    return a;
  };
  let seed = 300;
  for (const [haus, x] of Object.entries(TISCH_X)) {
    sitzend(x, -12 - (seed % 3), seed++, haus, -1);
    sitzend(x, -15.5 + (seed % 2), seed++, haus, 1);
  }
  // Weitere Schueler (je nach Grafikstufe), alle als vollstaendige Figuren
  const q = st.s.einstellungen.qualitaet;
  const proTisch = q === 'hoch' ? 4 : q === 'mittel' ? 2 : 1;
  const zPlaetze = [-7.2, -24.5, -9.4, -22.2, -18.6, -6.2];
  for (const [haus, x] of Object.entries(TISCH_X)) for (let i = 0; i < proTisch; i++) sitzend(x, zPlaetze[i] + (seed % 2) * 0.3, seed++, haus, i % 2 ? 1 : -1);
  // Lehrer
  const lehrer = [];
  const lehrerDef = [['m01', -4, '#2a2a3a'], ['f02', -2, '#3a3428'], ['m12', 2, '#3a2a1a'], ['m13', 4, '#1a2a3a']];
  for (const [idL, x, robe] of lehrerDef) { const a = avatar(idL, { groesse: 1.75, sitzt: true, umhang: { farbe: robe, akzent: '#8a7a5a' } }); a.root.position.set(x, 0.6, -36.4); sc.add(a.root); lehrer.push(a); }
  const rektorin = avatar('f07', { groesse: 1.74, umhang: { farbe: '#3a1e4a', akzent: '#c9a35a' }, hut: '#2a1436' });
  rektorin.root.position.set(0, 0.6, -36.6); sc.add(rektorin.root); lehrer.push(rektorin);
  // Erstklaessler in der Mitte
  const neue = [];
  const neuDef = [
    { name: 'Ben Achterberg', haus: 'fuchsfeuer', a: zufallsAussehen(501, { geschlecht: 'm' }) },
    { name: 'Lotte Sommer', haus: 'eulenlicht', a: zufallsAussehen(502, { geschlecht: 'w' }) },
    { name: 'Mats Lindgren', haus: 'hirschhorn', a: zufallsAussehen(503, { geschlecht: 'm' }) },
    { name: 'Clara Wendt', haus: 'baerenherz', a: claraAussehen(), clara: true },
    { name: 'Theo Falkenrath', haus: 'fuchsfeuer', a: zufallsAussehen(77, { geschlecht: 'm', haar: '#e2c88e', frisur: 'seitenscheitel', haut: '#f6dcc6', augen: '#7aa3c4', gesicht: 'schmal', brille: false, sommersprossen: false, pulli: '#24406b', statur: 1 }) },
  ];
  const gruppe = [[-0.9, -24.6], [1.0, -24.2], [-0.4, -23.2], [-1.2, -25.6], [0.9, -23.0]];
  neuDef.forEach((n, i) => {
    const a = avatar('mh', { groesse: 1.42, umhang: { farbe: '#1e1e26', akzent: '#5a5a66' }, aussehen: n.a });
    a.root.position.set(gruppe[i][0], 0, gruppe[i][1]); a.root.rotation.y = Math.PI; sc.add(a.root);
    n.fig = a; neue.push(n); figuren.push(a);
  });
  for (const [x, z] of [[1.8, -25.4], [-1.9, -24.4], [0.2, -26.2], [1.6, -26.5]]) { const a = avatar('mh', { groesse: 1.4, umhang: { farbe: '#1e1e26', akzent: '#5a5a66' }, aussehen: zufallsAussehen(Math.round(x * 100 + z)) }); a.root.position.set(x, 0, z); a.root.rotation.y = Math.PI; sc.add(a.root); figuren.push(a); }

  // ------------------------------------------------ Festessen (zunaechst unsichtbar)
  const essen = [];
  const teller = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.12, 0.03, 16), B.m('#f0ece0', { rau: 0.3 }), 160);
  const becher = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 10), B.m('#c9a35a', { metall: 0.9, rau: 0.3 }), 160);
  const braten = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 12, 8), B.m('#7a3a1a', { rau: 0.5 }), 24);
  const brot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 6), B.m('#c8904a', { rau: 0.8 }), 40);
  const obst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), B.m('#ffffff', { rau: 0.4 }), 240);
  const d = new THREE.Object3D(); let ti = 0, oi = 0;
  for (const x of Object.values(TISCH_X)) {
    for (let z = -6.5; z > -26.5; z -= 0.8) for (const s of [-1, 1]) {
      d.position.set(x + s * 0.38, 0.84, z); d.scale.setScalar(1); d.rotation.set(0, 0, 0); d.updateMatrix(); teller.setMatrixAt(ti, d.matrix);
      d.position.set(x + s * 0.5, 0.91, z - 0.25); d.updateMatrix(); becher.setMatrixAt(ti, d.matrix); ti++;
    }
    for (let k = 0; k < 6; k++) { d.position.set(x, 0.92, -8 - k * 3.4); d.scale.set(1.3, 0.8, 1); d.updateMatrix(); braten.setMatrixAt(essen.length ? (Object.values(TISCH_X).indexOf(x) * 6 + k) : k, d.matrix); }
    for (let k = 0; k < 10; k++) { d.position.set(x + (k % 2 ? 0.12 : -0.12), 0.88, -7 - k * 2); d.scale.set(1.4, 0.8, 1); d.updateMatrix(); brot.setMatrixAt(Object.values(TISCH_X).indexOf(x) * 10 + k, d.matrix); }
    for (let k = 0; k < 60; k++) { d.position.set(x + (Math.random() - 0.5) * 0.3, 0.88 + Math.random() * 0.06, -6 - (k / 60) * 20); d.scale.setScalar(1); d.updateMatrix(); obst.setMatrixAt(oi, d.matrix); obst.setColorAt(oi, new THREE.Color(['#c83a2a', '#e8b030', '#6aa030', '#8a3a8a'][k % 4])); oi++; }
  }
  teller.count = becher.count = ti;
  for (const m of [teller, becher, braten, brot, obst]) { m.visible = false; sc.add(m); essen.push(m); }
  for (let i = 0; i < 24; i++) { /* Braten-Matrizen fuer alle Tische setzen */
    const x = Object.values(TISCH_X)[Math.floor(i / 6)], k = i % 6;
    d.position.set(x, 0.92, -8 - k * 3.4); d.scale.set(1.3, 0.8, 1); d.updateMatrix(); braten.setMatrixAt(i, d.matrix);
  }

  E.jedenFrame((dt, t, spPos) => {
    for (const f of feuer) f.userData.update?.(t);
    for (const s of lichter) s.position.y = s.userData.y + Math.sin(t * 0.6 + s.userData.p) * 0.25;
    for (const f of figuren) updateAvatar(f, dt, t, spPos);
    for (const f of lehrer) updateAvatar(f, dt, t, spPos);
    // Flamme des Herzsteins
    flamme.farbe.lerp(flamme.ziel, Math.min(1, dt * 3));
    flammen.forEach((s, i) => {
      const k = ((t * 1.4 + s.userData.p) % 1);
      s.position.y = k * 1.1 * flamme.staerke; s.scale.set(0.35 * (1 - k * 0.6) * flamme.staerke + 0.001, 0.6 * (1 - k * 0.3) * flamme.staerke + 0.001, 1);
      s.material.opacity = Math.sin(k * Math.PI) * 0.9 * Math.min(1, flamme.staerke);
      s.material.color.copy(flamme.farbe);
      void i;
    });
    herzLicht.color.copy(flamme.farbe); herzLicht.intensity = flamme.staerke * 9;
    herz.material.emissive.copy(flamme.farbe); herz.material.emissiveIntensity = 0.1 + flamme.staerke * 0.35;
  });

  A.musik('halle'); A.ambiente(['menge', 'feuer']);
  A.ambiPegel?.('menge', 0.6);
  ui.hudZeigen(true); ui.ziel(null);
  const sp = E.spieler;
  sp.pos.set(0.1, 0, -24.0); sp.yaw = 0; sp.pitch = 0.08; sp.blickFrei = true;
  const hand = E.hand; if (hand) hand.gr.visible = false;
  const ctx = { E, neue, flamme, rektorin, essen, figuren, sitzend };
  if (st.s.flags.haus) fertigStand(E, ctx).catch((e) => console.error(e));
  else zeremonie(E, ctx).catch((e) => { console.error(e); E.wechsel('turm', {}); });
  return { steuerbar: false, boden: 'stein', umgebung: 0.12, post: { belichtung: 1.08, bloom: { staerke: 0.7, radius: 0.6, schwelle: 0.7 }, ao: { radius: 0.5, staerke: 1.0 }, farbe: { saettigung: 1.05, kontrast: 1.1, waerme: 0.07, vignette: 0.35 } } };
}

function sprich(E, fig, name, text, opts = ['Weiter'], rolle = '') { return E.ui.sag(name, text, opts, { figur: fig, rolle }); }

async function flammeZeigen(ctx, haus, E) {
  const { flamme } = ctx;
  E.audio.spiel('funken');
  await E.tween(0.8, (k) => { flamme.staerke = k; });
  await E.warte(0.8);
  flamme.ziel.set(HAEUSER[haus].farbe).multiplyScalar(1.6);
  E.audio.spiel('flamme');
  await E.tween(0.6, (k) => { flamme.staerke = 1 + k * 0.8; });
  E.audio.spiel('applaus');
  await E.warte(1.4);
  await E.tween(0.8, (k) => { flamme.staerke = 1.8 * (1 - k); });
  flamme.ziel.set('#ffd890');
}

async function zumTisch(E, fig, haus, z) {
  const x = TISCH_X[haus];
  fig.weg = [{ x: x + 1.65, z: -27.8 }, { x: x + 1.65, z }, { x: x + 1.0, z }];
  fig.tempo = 1.25;
  await new Promise((res) => { fig.wegFertig = res; setTimeout(res, 15000); });
  fig.root.rotation.y = -Math.PI / 2; fig.opts.sitzt = true; fig.root.position.x = x + 0.95;
}

async function zeremonie(E, ctx) {
  const st = E.store, ui = E.ui, A = E.audio, sp = E.spieler;
  const { neue, rektorin } = ctx;
  await ui.blende(false, 1.4);
  if (!st.flag('halle_hinweis')) { ui.toast('Sieh dich mit der Maus um. Die Zeremonie läuft von allein weiter.', 5000); st.dispatch({ type: 'flag', key: 'halle_hinweis' }); }
  await E.warte(2.5);
  A.spiel('glocke');
  A.ambiPegel?.('menge', 0.15);
  rektorin.blickZiel = E.augenPos(new THREE.Vector3());
  st.dispatch({ type: 'treffen', id: 'rektorin', name: 'Amalia Morgenroth', rolle: 'Rektorin der Akademie Morgenfels' });
  await sprich(E, rektorin, 'Rektorin Morgenroth', 'Willkommen. Willkommen an der Akademie Morgenfels, ihr Neuen, und willkommen zurück, ihr anderen. Ich bin Amalia Morgenroth, und ich freue mich über jedes einzelne Gesicht in dieser Halle.', ['Weiter'], 'Rektorin');
  await sprich(E, rektorin, 'Rektorin Morgenroth', 'Bevor wir essen, gehört die Nacht den Erstklässlern. Unsere Akademie hat vier Häuser: Hirschhorn, Fuchsfeuer, Eulenlicht und Bärenherz. Euer Haus wird eure Familie, solange ihr hier seid.', ['Weiter'], 'Rektorin');
  await sprich(E, rektorin, 'Rektorin Morgenroth', 'Vor mir steht der Herzstein. Ihr legt die Hand auf ihn, und seine Flamme zeigt, was in euch brennt. Manchmal zögert sie. Dann dürft ihr ihr eine Antwort geben. Ein Haus ist keine Schublade, sondern ein Zuhause.', ['Weiter'], 'Rektorin');
  rektorin.blickZiel = null;
  // Die anderen Erstklaessler
  const tischZ = { hirschhorn: -20, fuchsfeuer: -20, eulenlicht: -20, baerenherz: -20 };
  for (const n of neue) {
    if (n.clara && st.s.flags.haus) continue;
    ui.untertitel('Rektorin Morgenroth', `${n.name}!`, 2500);
    await E.warte(0.6);
    const f = n.fig;
    f.weg = [{ x: STEIN.x - 0.2, z: STEIN.z + 1.1 }]; f.tempo = 1.1;
    await new Promise((res) => { f.wegFertig = res; setTimeout(res, 8000); });
    f.root.rotation.y = Math.PI;
    await E.warte(0.4);
    await flammeZeigen(ctx, n.haus, E);
    ui.untertitel('', `${HAEUSER[n.haus].name}!`, 2200);
    if (n.clara) {
      st.dispatch({ type: 'merken', id: 'clara', key: 'haus', wert: n.haus });
      ui.untertitel('Clara', 'Bärenherz! Wie meine ganze Familie!', 3000);
    }
    tischZ[n.haus] -= 1.1;
    zumTisch(E, f, n.haus, tischZ[n.haus]);
    await E.warte(1.2);
  }
  // Der Spieler
  ui.untertitel('Rektorin Morgenroth', `${st.s.figur.vorname} ${st.s.figur.nachname}!`, 3000);
  await E.warte(1);
  const von = sp.pos.clone(), nach = new THREE.Vector3(STEIN.x + 0.1, 0, STEIN.z + 1.45);
  sp.blickFrei = false;
  await E.tween(2.2, (k) => { sp.pos.lerpVectors(von, nach, k); A.spiel; });
  await E.schaueAuf(new THREE.Vector3(STEIN.x, 1.5, STEIN.z), 0.7);
  await ui.aktionsknopf('Die Hand auf den Herzstein legen');
  const hand = E.hand; if (hand) { hand.gr.visible = true; hand.stab.visible = false; }
  E.audio.spiel('funken');
  await E.tween(1.2, (k) => { ctx.flamme.staerke = k; });
  const [h1, h2] = hausWertung(st.s.traits);
  // Die Flamme schwankt zwischen den zwei staerksten Haeusern
  let wechsel = true;
  (async () => { let i = 0; while (wechsel) { ctx.flamme.ziel.set(HAEUSER[i++ % 2 ? h2 : h1].farbe).multiplyScalar(1.4); await E.warte(0.9); } })();
  await E.warte(1.5);
  const wahl = await E.ui.sag('Der Herzstein', `Eine warme Stimme, die nur du hörst: „${HAEUSER[h1].tugend} … ich sehe es deutlich. Und doch auch ${HAEUSER[h2].tugend.toLowerCase()}. ${HAEUSER[h1].name} würde dich stark machen. ${HAEUSER[h2].name} ebenso. Wohin zieht es dich?“`, [`${HAEUSER[h1].name}`, `${HAEUSER[h2].name}`, 'Entscheide du für mich.'], { rolle: 'Flüstern in deinem Kopf' });
  wechsel = false;
  const haus = wahl === 1 ? h2 : h1;
  if (wahl === 2) st.dispatch({ type: 'traits', w: { loyalitaet: 1 } });
  ctx.flamme.ziel.set(HAEUSER[haus].farbe).multiplyScalar(1.8);
  A.spiel('flamme');
  await E.tween(0.8, (k) => { ctx.flamme.staerke = 1 + k; });
  A.spiel('applaus'); A.spiel('erfolg');
  await ui.titelkarte(HAEUSER[haus].name.toUpperCase() + '!', `${HAEUSER[haus].tugend}. Dein Wappentier: ${HAEUSER[haus].tier}.`, 3);
  st.dispatch({ type: 'flag', key: 'haus', wert: haus });
  const mitClara = haus === 'baerenherz';
  st.dispatch({ type: 'tagebuch', einmal: 'einteilung', datum: st.datumText(), titel: `Ich bin in ${HAEUSER[haus].name}!`, text: `Heute Abend hat mich der Herzstein in der Großen Halle nach ${HAEUSER[haus].name} geschickt. ${mitClara ? 'Clara ist auch in Bärenherz. Wir sind im selben Haus!' : 'Clara ist in Bärenherz. Wir haben uns versprochen, trotzdem Freunde zu bleiben.'}` });
  if (mitClara) st.dispatch({ type: 'beziehung', id: 'clara', delta: 10 });
  st.speichern();
  await E.tween(0.8, (k) => { ctx.flamme.staerke = 2 * (1 - k); });
  if (hand) hand.gr.visible = !!st.s.zauberstab, hand.stab.visible = !!st.s.zauberstab;
  // Zum eigenen Tisch
  const x = TISCH_X[haus];
  const p0 = sp.pos.clone();
  const pfad = new THREE.CatmullRomCurve3([p0, new THREE.Vector3(x + 1.7, 0, -27.5), new THREE.Vector3(x + 1.7, 0, -24), new THREE.Vector3(x + 1.0, 0, -23.6)]);
  await E.tween(4, (k) => { const p = pfad.getPointAt(k); sp.pos.set(p.x, 0, p.z); const n = pfad.getPointAt(Math.min(1, k + 0.05)); if (k < 0.95) sp.yaw = Math.atan2(-(n.x - p.x), -(n.z - p.z)); });
  sp.sitzt = true; sp.blickFrei = true; sp.pitch = -0.15;
  await E.tween(0.8, (k) => { sp.yaw = sp.yaw + (Math.PI / 2 - sp.yaw) * k; });
  await festessen(E, ctx, haus);
}

async function festessen(E, ctx, haus) {
  const st = E.store, ui = E.ui, A = E.audio;
  const { rektorin, essen, neue } = ctx;
  await E.warte(1);
  await sprich(E, rektorin, 'Rektorin Morgenroth', 'Alle sind eingeteilt. Ich bin stolz auf jeden von euch. Und jetzt: Lasst es euch schmecken!', ['Weiter'], 'Rektorin');
  A.spiel('funken');
  for (const m of essen) { m.visible = true; m.scale.setScalar(0.01); }
  await E.tween(0.8, (k) => { for (const m of essen) m.scale.setScalar(0.01 + k * 0.99); });
  A.ambiPegel?.('menge', 1);
  const clara = neue.find((n) => n.clara)?.fig;
  await E.warte(4);
  if (haus === 'baerenherz' && clara) await sprich(E, clara, 'Clara', 'Wir sind im selben Haus! Ich hatte so gehofft, dass es klappt. Probier die Kürbistarte, die ist unglaublich.', ['Mach ich!']);
  else await sprich(E, null, 'Ein Mädchen neben dir', `Willkommen in ${HAEUSER[haus].name}! Ich bin Ida, zweites Jahr. Hier, nimm vom Braten, bevor die Jungs alles aufessen.`, ['Danke!']);
  await E.warte(6);
  await sprich(E, rektorin, 'Rektorin Morgenroth', 'Ein letztes Wort: Der Nordturm ist für Erstklässler verboten, der Wald hinter dem See ebenso. Und nun ab ins Bett. Vertrauensschüler, bringt die Neuen in ihre Häuser.', ['Weiter'], 'Rektorin');
  await ui.aktionsknopf('Den Vertrauensschülern folgen');
  E.wechsel('turm', { titel: [HAEUSER[haus].name, 'Der Gemeinschaftsraum deines Hauses.'] });
}

async function fertigStand(E, ctx) {
  // Spielstand nach der Einteilung geladen: gleich zum Festessen
  const st = E.store, sp = E.spieler;
  const haus = st.s.flags.haus;
  for (const n of ctx.neue) { const x = TISCH_X[n.haus]; n.fig.root.position.set(x + 0.95, 0.05, -20 - Math.random() * 3); n.fig.root.rotation.y = -Math.PI / 2; n.fig.opts.sitzt = true; }
  sp.pos.set(TISCH_X[haus] + 1.0, 0, -23.6); sp.sitzt = true; sp.blickFrei = true; sp.yaw = Math.PI / 2;
  await E.ui.blende(false, 1.2);
  await festessen(E, ctx, haus);
}
