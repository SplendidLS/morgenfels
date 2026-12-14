// Prolog: Wohnzimmer am Abend, die Eule am Fenster, der Brief.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { eule, updateEule } from '../figures.js';
import { wappenSVG } from '../wappen.js';

export const id = 'zimmer';

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui;
  sc.background = new THREE.Color('#0b0f1a');

  // ---------- Raum (6 x 5 m, 2,7 m hoch) ----------
  const W = 6, D = 5, H = 2.7;
  B.boden(sc, W, D, T.holz({ farbe: [26, 42, 30], dielen: 7 }), { pro: 2, rau: 0.55 });
  const tap = T.tapete({ grund: '#4a3328', muster: '#5e4232' });
  const wm = B.texMat(tap, { rx: 6, ry: 2.7, rau: 0.9 });
  B.wandMitLoch(sc, 0, -D / 2, W, H, 0, wm, { x: 0, unten: 0.85, oben: 2.25, breite: 1.3 });
  B.wand(sc, 0, D / 2, W, H, Math.PI, wm);
  B.wand(sc, -W / 2, 0, D, H, Math.PI / 2, wm);
  B.wand(sc, W / 2, 0, D, H, -Math.PI / 2, wm);
  B.decke(sc, W, D, H, B.texMat(T.putz({ farbe: '#d6cbb6' }), { rx: 3, ry: 3 }));
  for (const x of [-1.8, 0, 1.8]) B.quader(sc, 0.16, 0.18, D, B.m('#3a2617', { rau: 0.7 }), x, H - 0.09, 0);
  // Fussleisten
  const leiste = B.m('#2e1d12', { rau: 0.6 });
  B.quader(sc, W, 0.12, 0.03, leiste, 0, 0.06, -D / 2 + 0.015); B.quader(sc, W, 0.12, 0.03, leiste, 0, 0.06, D / 2 - 0.015);
  B.quader(sc, 0.03, 0.12, D, leiste, -W / 2 + 0.015, 0.06, 0); B.quader(sc, 0.03, 0.12, D, leiste, W / 2 - 0.015, 0.06, 0);

  // ---------- Fenster ----------
  const rahmenM = B.m('#e8e0d0', { rau: 0.5 });
  const fz = -D / 2;
  B.quader(sc, 1.42, 0.08, 0.16, rahmenM, 0, 0.85, fz);
  B.quader(sc, 1.42, 0.08, 0.16, rahmenM, 0, 2.25, fz);
  B.quader(sc, 0.08, 1.48, 0.16, rahmenM, -0.69, 1.55, fz);
  B.quader(sc, 0.08, 1.48, 0.16, rahmenM, 0.69, 1.55, fz);
  B.quader(sc, 1.6, 0.05, 0.3, B.m('#d8d0c0', { rau: 0.5 }), 0, 0.82, fz + 0.12);   // innere Fensterbank
  B.quader(sc, 1.5, 0.05, 0.32, B.m('#8a8478', { rau: 0.8 }), 0, 0.82, fz - 0.2);   // aeussere Fensterbank
  const glas = new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false });
  const fluegel = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.65, 0, fz + 0.02); sc.add(piv);
    const fg = new THREE.Group(); piv.add(fg);
    const bw = 0.65, cx = -s * bw / 2;
    const add = (w, h, x, y) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), rahmenM); me.position.set(x, y, 0); me.castShadow = true; fg.add(me); };
    add(bw, 0.06, cx, 0.92); add(bw, 0.06, cx, 2.18); add(0.06, 1.32, cx - bw / 2 + 0.03, 1.55); add(0.06, 1.32, cx + bw / 2 - 0.03, 1.55); add(bw, 0.04, cx, 1.55);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.08, 1.22), glas); g.position.set(cx, 1.55, 0); fg.add(g);
    const griff = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.03), B.m('#b89a5a', { rau: 0.3, metall: 0.8 })); griff.position.set(cx + s * (bw / 2 - 0.06), 1.5, 0.04); fg.add(griff);
    fluegel.push({ piv, s });
  }
  // Vorhaenge
  const vorhang = B.texMat(T.stoff({ farbe: '#6a1e1c', muster: 'rauten' }), { rau: 0.95, rx: 1, ry: 3 });
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(0.55, 2.4, 12, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 22) * 0.04);
    geo.computeVertexNormals();
    const v = new THREE.Mesh(geo, vorhang); v.position.set(s * 1.05, 1.42, fz + 0.12); v.castShadow = true; sc.add(v);
  }
  B.quader(sc, 2.8, 0.04, 0.04, B.m('#7a5a2a', { rau: 0.3, metall: 0.7 }), 0, 2.48, fz + 0.12);

  // ---------- Draussen: Daemmerung ----------
  B.himmelKuppel(sc, T.himmel([[0, '#0b1430'], [0.35, '#1f2f5a'], [0.47, '#9b5a5a'], [0.5, '#e09a5a'], [0.53, '#2a2224'], [1, '#0a0806']], { sterne: 260, mond: [690, 120], wolken: 6 }), 120);
  // Silhouetten der Nachbarhaeuser und Baeume
  const sil = document.createElement('canvas'); sil.width = 1024; sil.height = 256;
  const sg = sil.getContext('2d'); sg.fillStyle = '#0c0a10';
  let x = 0; const rr = T; void rr;
  while (x < 1024) { const w = 60 + Math.random() * 90, h = 70 + Math.random() * 80; sg.fillRect(x, 256 - h, w, h); sg.beginPath(); sg.moveTo(x - 4, 256 - h); sg.lineTo(x + w / 2, 256 - h - 40); sg.lineTo(x + w + 4, 256 - h); sg.fill(); if (Math.random() < 0.6) { sg.fillStyle = '#ffcf7a'; sg.fillRect(x + w * 0.3, 256 - h + 25, 9, 12); sg.fillStyle = '#0c0a10'; } x += w + 6; }
  for (let i = 0; i < 6; i++) { const tx = Math.random() * 1024; sg.beginPath(); sg.arc(tx, 140, 40 + Math.random() * 30, 0, Math.PI * 2); sg.fill(); sg.fillRect(tx - 5, 150, 10, 110); }
  const silT = new THREE.CanvasTexture(sil); silT.colorSpace = THREE.SRGBColorSpace;
  const silM = new THREE.Mesh(new THREE.PlaneGeometry(60, 15), new THREE.MeshBasicMaterial({ map: silT, transparent: true, fog: false }));
  silM.position.set(0, 3.5, -26); sc.add(silM);
  const garten = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), B.m('#141a12', { rau: 1 })); garten.rotation.x = -Math.PI / 2; garten.position.set(0, -0.5, -17); sc.add(garten);

  // ---------- Einrichtung ----------
  const sofaM = B.texMat(T.stoff({ farbe: '#6b4a2e', muster: 'rauten', zweit: 'rgba(255,220,170,0.12)' }), { rau: 0.95, rx: 2, ry: 1 });
  const sofa = new THREE.Group(); sofa.position.set(0, 0, 0.75); sc.add(sofa);
  const sb = (w, h, d, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sofaM); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; sofa.add(me); };
  sb(2.0, 0.42, 0.9, 0, 0.21, 0); sb(2.0, 0.55, 0.22, 0, 0.7, 0.36); sb(0.22, 0.62, 0.9, -1.0, 0.31, 0); sb(0.22, 0.62, 0.9, 1.0, 0.31, 0);
  for (const xx of [-0.45, 0.45]) { const k = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.55, 4, 10), sofaM); k.rotation.z = Math.PI / 2; k.position.set(xx, 0.5, 0.0); k.scale.set(1, 1, 2.6); k.castShadow = true; sofa.add(k); }
  const kissen = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.12), B.m('#2f4a3a', { rau: 1 })); kissen.position.set(-0.7, 0.68, 0.2); kissen.rotation.set(-0.3, 0.2, 0.15); sofa.add(kissen);
  const decke = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.8), B.texMat(T.stoff({ farbe: '#3a4a6a', muster: 'rauten' }), { rau: 1 })); decke.position.set(0.7, 0.44, 0); decke.rotation.z = 0.05; sofa.add(decke);
  E.boxUm(0, 0.75, 2.2, 0.95);
  // Couchtisch
  const ct = B.tisch(sc, 0, -0.45, { w: 1.1, d: 0.6, h: 0.45, holzMat: B.texMat(T.holz({ farbe: [22, 40, 22], dielen: 3 }), { rau: 0.7 }) });
  const tasse = B.zylinder(sc, 0.04, 0.035, 0.09, B.m('#e8e2d6', { rau: 0.2 }), 0.3, 0.52, -0.35);
  void ct; void tasse;
  const buch = B.quader(sc, 0.18, 0.04, 0.25, B.m('#6a1e1a'), -0.25, 0.495, -0.5); buch.rotation.y = 0.3;
  const teppich = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), B.texMat(T.stoff({ farbe: '#6a2620', muster: 'teppich', zweit: '#c9a35a' }), { rau: 1 }));
  teppich.rotation.x = -Math.PI / 2; teppich.position.set(0, 0.006, -0.1); teppich.receiveShadow = true; sc.add(teppich);
  // Kamin an der Ostwand
  const stein = B.texMat(T.ziegel({ farbe: [18, 20, 40], fuge: '#5a5048', breit: 6, hoch: 10 }), { rx: 1, ry: 1 });
  B.quader(sc, 0.5, 1.2, 1.6, stein, W / 2 - 0.25, 0.6, 0.2);
  B.quader(sc, 0.6, 0.08, 1.8, B.m('#5a4636', { rau: 0.6 }), W / 2 - 0.3, 1.24, 0.2);
  const loch = B.quader(sc, 0.05, 0.6, 0.8, B.m('#0a0605', { rau: 1 }), W / 2 - 0.52, 0.4, 0.2, { schatten: false });
  void loch;
  const fe = B.feuer(sc, W / 2 - 0.4, 0.12, 0.2, 0.55);
  const feuerL = new THREE.PointLight('#ff8a3a', 6, 7, 1.6); feuerL.position.set(W / 2 - 0.8, 0.6, 0.2); feuerL.castShadow = true; feuerL.shadow.mapSize.set(512, 512); sc.add(feuerL);
  E.boxUm(W / 2 - 0.3, 0.2, 0.7, 1.8);
  // Kerzen und Uhr auf dem Kaminsims
  const kerzen = [B.kerze(sc, W / 2 - 0.3, 1.28, -0.35), B.kerze(sc, W / 2 - 0.3, 1.28, 0.75, { h: 0.2 })];
  const uhr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24), B.m('#7a5a2a', { rau: 0.3, metall: 0.6 }));
  uhr.rotation.z = Math.PI / 2; uhr.position.set(W / 2 - 0.3, 1.45, 0.2); sc.add(uhr);
  const zb = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), B.m('#efe8d8', { rau: 0.5 })); zb.rotation.y = -Math.PI / 2; zb.position.set(W / 2 - 0.33, 1.45, 0.2); sc.add(zb);
  const zeiger = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.09, 0.005), B.m('#111')); zeiger.position.set(W / 2 - 0.335, 1.47, 0.2); sc.add(zeiger);
  // Regal, Sessel, Stehlampe, Bilder, Pflanze
  B.buecherregal(sc, -W / 2 + 0.2, -0.6, Math.PI / 2, { w: 1.8, h: 2.3, seed: 3 });
  E.boxUm(-W / 2 + 0.2, -0.6, 0.45, 1.9);
  const sessel = new THREE.Group(); sessel.position.set(-1.9, 0, 0.9); sessel.rotation.y = 0.6; sc.add(sessel);
  const sm = B.m('#3a4a3a', { rau: 1 });
  [[0.8, 0.4, 0.8, 0, 0.2, 0], [0.8, 0.6, 0.18, 0, 0.7, 0.32], [0.16, 0.55, 0.8, -0.38, 0.35, 0], [0.16, 0.55, 0.8, 0.38, 0.35, 0]].forEach(([w, h, d, x, y, z]) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sm); me.position.set(x, y, z); me.castShadow = true; sessel.add(me); });
  E.boxUm(-1.9, 0.9, 0.9, 0.9);
  const lampe = new THREE.Group(); lampe.position.set(-1.3, 0, 1.75); sc.add(lampe);
  const lm = B.m('#2a2018', { rau: 0.4, metall: 0.6 });
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.55, 8), lm); stange.position.y = 0.78; lampe.add(stange);
  const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 16), lm); fuss.position.y = 0.015; lampe.add(fuss);
  const schirm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#e8c890', roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffb060', emissiveIntensity: 0.5 }));
  schirm.position.y = 1.62; lampe.add(schirm);
  const lampL = new THREE.PointLight('#ffc27a', 7, 9, 1.4); lampL.position.set(-1.3, 1.55, 1.75); lampL.castShadow = true; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.bias = -0.002; lampL.shadow.normalBias = 0.03; sc.add(lampL);
  B.bild(sc, -1.8, 1.65, -D / 2 + 0.03, 0, 0.7, 0.5, 'landschaft');
  B.bild(sc, 1.7, 1.7, -D / 2 + 0.03, 0, 0.45, 0.6, 'portraet');
  B.bild(sc, 0.2, 1.6, D / 2 - 0.03, Math.PI, 0.9, 0.6, 'nacht');
  const topf = B.zylinder(sc, 0.16, 0.12, 0.3, B.m('#8a4a2a', { rau: 0.8 }), 1.9, 0.15, -2.0);
  void topf;
  for (let i = 0; i < 9; i++) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), B.m('#2f5a2a', { rau: 0.9 })); bl.position.set(1.9 + Math.sin(i) * 0.12, 0.45 + (i % 3) * 0.13, -2.0 + Math.cos(i * 2) * 0.12); bl.scale.set(1, 1.6, 0.5); bl.rotation.set(i, i * 2, 0); sc.add(bl); }

  // ---------- Licht ----------
  sc.add(new THREE.HemisphereLight('#3a4a6a', '#1a120c', 0.35));
  const mond = new THREE.DirectionalLight('#8aa6ff', 1.2); mond.position.set(-1.5, 4.5, -8); mond.target.position.set(0, 0, 0.5);
  mond.castShadow = true; mond.shadow.mapSize.set(1024, 1024); mond.shadow.camera.left = -4; mond.shadow.camera.right = 4; mond.shadow.camera.top = 4; mond.shadow.camera.bottom = -4; mond.shadow.bias = -0.001;
  sc.add(mond, mond.target);
  sc.fog = new THREE.Fog('#0b0f1a', 30, 90);

  // ---------- Eule ----------
  const eu = eule(); eu.modus = 'klopfen';
  eu.root.position.set(0.28, 1.02, fz - 0.24); eu.root.rotation.y = 0; sc.add(eu.root);
  eu.root.visible = false;

  E.jedenFrame((dt, t) => {
    fe.userData.update(t); B.flackern(kerzen, t); B.flackerLicht(feuerL, 6, t); updateEule(eu, dt);
    zeiger.rotation.x = -t * 0.05;
  });

  E.audio.musik('zuhause');
  E.audio.ambiente(['feuer', 'uhr']);

  // ---------- Ablauf ----------
  const sp = E.spieler;
  sp.pos.set(0, 0, 0.85); sp.sitzt = true; sp.yaw = 0; sp.pitch = -0.05; sp.blickFrei = true;
  sp.yawGrenze = [-1.6, 1.6]; sp.pitchGrenze = [-1.2, 0.9];
  ui.hudZeigen(true);
  const hand = E.hand; if (hand) hand.gr.visible = false;

  ablauf(E, { eu, fluegel, fz }).catch((e) => console.error(e));
  return { boden: 'holz', steuerbar: false, umgebung: 0.1, post: { belichtung: 1.05, bloom: { staerke: 0.7, radius: 0.6, schwelle: 0.65 }, ao: { radius: 0.4, staerke: 1.0 }, farbe: { waerme: 0.05, schattenTon: [0.0, 0.01, 0.05], vignette: 0.45, kontrast: 1.1 } } };
}

async function ablauf(E, { eu, fluegel, fz }) {
  const st = E.store, ui = E.ui, sp = E.spieler, A = E.audio, f = st.s.figur;
  await ui.blende(false, 2.2);
  if (!st.flag('prolog_hinweis')) {
    ui.toast('Mit der Maus kannst du dich umsehen. Klick dazu ins Bild.', 5000);
    st.dispatch({ type: 'flag', key: 'prolog_hinweis' });
  }
  await E.warte(4.5);
  // Eule erscheint und klopft
  eu.root.visible = true;
  eu.modus = 'fliegen';
  const anflug = new THREE.CatmullRomCurve3([new THREE.Vector3(3, 3, -9), new THREE.Vector3(1.5, 2, -5), new THREE.Vector3(0.28, 1.25, fz - 0.6), new THREE.Vector3(0.28, 1.02, fz - 0.24)]);
  await E.tween(2.6, (k) => { const p = anflug.getPointAt(k); eu.root.position.copy(p); const n = anflug.getPointAt(Math.min(1, k + 0.02)); if (k < 0.98) eu.root.lookAt(n.x, p.y, n.z); if (Math.random() < 0.15) A.spiel('fluegel', { vol: 0.3 + k }); }, { glatt: false });
  eu.root.rotation.set(0, 0, 0); eu.modus = 'klopfen';
  let klopfAn = true;
  const klopfSchleife = async () => { while (klopfAn) { A.spiel('klopfen'); await E.warte(1.6); } };
  klopfSchleife();
  await E.warte(1.2);
  ui.untertitel('', 'Tock. Tock. Tock. Etwas klopft an die Scheibe.');
  await ui.aktionsknopf('Fenster öffnen');
  klopfAn = false; eu.modus = 'sitzen';
  // Aufstehen-Gefuehl: Blick zum Fenster
  sp.blickFrei = false;
  await E.schaueAuf(new THREE.Vector3(0, 1.4, fz), 0.8);
  A.spiel('knarren'); A.spiel('wind');
  await E.tween(1.3, (k) => { for (const fl of fluegel) fl.piv.rotation.y = fl.s * -k * 1.75; });
  A.ambiente(['feuer', 'uhr', 'wind']);
  await E.warte(0.6);
  // Flug ins Zimmer, Kreis, Brief faellt auf den Schoss
  eu.modus = 'fliegen'; A.spiel('eule');
  const flug = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28, 1.02, fz - 0.24), new THREE.Vector3(0.1, 1.55, fz + 0.5), new THREE.Vector3(1.3, 1.95, -0.6),
    new THREE.Vector3(1.0, 1.8, 1.4), new THREE.Vector3(-0.5, 1.55, 1.3), new THREE.Vector3(-0.4, 1.25, 0.2), new THREE.Vector3(-0.1, 0.62, -0.55),
  ]);
  const brief = eu.briefMesh; let briefLos = false;
  const briefFall = { v: new THREE.Vector3(), aktiv: false };
  const lap = new THREE.Vector3(0.02, 0.5, 0.58);
  let sicht = 0;
  await E.tween(5.2, (k, dt) => {
    const p = flug.getPointAt(k); eu.root.position.copy(p);
    const n = flug.getPointAt(Math.min(1, k + 0.015));
    if (k < 0.97) eu.root.lookAt(n);
    if (k > 0.92) eu.modus = 'gleiten';
    if (Math.random() < 0.2 && eu.modus === 'fliegen') A.spiel('fluegel', { vol: 1 });
    // Blick folgt der Eule
    const auge = E.augenPos(new THREE.Vector3());
    const dx = p.x - auge.x, dz = p.z - auge.z;
    const zy = Math.atan2(-dx, -dz), zp = Math.atan2(p.y - auge.y, Math.hypot(dx, dz));
    sicht = Math.min(1, sicht + dt * 2);
    let d = zy - sp.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    sp.yaw += d * Math.min(1, dt * 3) * sicht; sp.pitch += (zp - sp.pitch) * Math.min(1, dt * 3) * sicht;
    sp.yaw = Math.max(-1.6, Math.min(1.6, sp.yaw));
    if (!briefLos && k > 0.7) {
      briefLos = true; const wp = new THREE.Vector3(); brief.getWorldPosition(wp);
      eu.root.remove(brief); E.scene.add(brief); brief.position.copy(wp); briefFall.aktiv = true; A.spiel('papier');
    }
    if (briefFall.aktiv) {
      const ziel = lap; brief.position.lerp(ziel, Math.min(1, dt * 2.4));
      brief.rotation.y += dt * 3 * (brief.position.distanceTo(ziel) > 0.05 ? 1 : 0);
      brief.scale.setScalar(Math.min(3.2, brief.scale.x + dt * 3));
    }
  }, { glatt: false });
  eu.modus = 'sitzen'; eu.root.rotation.set(0, Math.PI * 0.9, 0);
  brief.position.copy(lap); brief.rotation.set(0, 0.2, 0);
  A.spiel('eule');
  await E.schaueAuf(new THREE.Vector3(0.02, 0.5, 0.45), 1.0);
  ui.untertitel('', 'Ein schwerer Umschlag aus Pergament liegt auf deinem Schoß. Er ist an dich adressiert.', 5000);
  await ui.aktionsknopf('Brief aufheben');
  A.spiel('papier');
  brief.visible = false;
  st.dispatch({ type: 'bekommen', id: 'brief' });
  await briefZeigen(E);
  // Antwort schreiben
  const antwort = await ui.eingabe('Deine Antwort', 'Die Eule wartet geduldig auf dem Couchtisch. Was schreibst du der Akademie?', {
    mehrzeilig: true, platzhalter: 'Sehr geehrte Professorin Wendelin, …', knopf: 'Brief an die Eule binden', max: 600,
  });
  st.dispatch({ type: 'merken', id: 'akademie', key: 'antwort', wert: antwort });
  st.dispatch({ type: 'tagebuch', einmal: 'brief', datum: st.datumText(), titel: 'Der Brief', text: `Heute Abend hat eine weiße Eule an mein Fenster geklopft. Ich bin an der Morgenfels-Akademie für Zauberei aufgenommen! Meine Antwort: „${antwort.slice(0, 140)}${antwort.length > 140 ? '…' : ''}“` });
  // Eule fliegt mit der Antwort davon
  A.spiel('papier');
  await E.warte(0.6);
  eu.modus = 'fliegen'; A.spiel('fluegel');
  const ab = new THREE.CatmullRomCurve3([eu.root.position.clone(), new THREE.Vector3(0.4, 1.4, -1.2), new THREE.Vector3(0.1, 1.55, fz + 0.2), new THREE.Vector3(0, 1.6, fz - 1), new THREE.Vector3(-2, 4, -10)]);
  await E.tween(3, (k) => { const p = ab.getPointAt(k); eu.root.position.copy(p); eu.root.lookAt(ab.getPointAt(Math.min(1, k + 0.02))); if (Math.random() < 0.15) A.spiel('fluegel', { vol: 1 - k }); }, { glatt: false });
  eu.root.visible = false;
  await E.warte(1.2);
  st.dispatch({ type: 'bekommen', id: 'schluessel' });
  await ui.sag('Deine Mutter', `${f.vorname}? Was war das für ein Flattern? … Oh. Oh! Ist das etwa der Brief?\n\nWir haben so gehofft, dass er kommt. Am Samstag fahren wir in die Stadt, zur Laternengasse. Hier, nimm schon mal den Schlüssel zu unserem Verlies. Du bist jetzt alt genug dafür.`, ['Ich kann es kaum glauben!', 'Was ist die Laternengasse?'], { rolle: 'aus der Küche' }).then(async (k) => {
    if (k === 1) await ui.sag('Deine Mutter', 'Eine Gasse mitten in der Stadt, die nur Zauberer finden. Du gehst durch das Gasthaus Zur Silbernen Laterne hinein. Dort kaufen alle ihre Schulsachen.', ['Weiter']);
  });
  ui.toast('Neu im Inventar: Verliesschlüssel Nr. 412 und der Aufnahmebrief');
  await E.warte(1);
  await ui.blende(true, 1.8);
  E.store.dispatch({ type: 'zeit', tag: st.s.uhr.tag + 4, minuten: 10 * 60 + 15 });
  E.store.speichern();
  E.wechsel('gasthaus', { titel: ['Einige Tage später', 'Gasthaus Zur Silbernen Laterne'] });
}

export async function briefZeigen(E, nurLesen = false) {
  const st = E.store, ui = E.ui, f = st.s.figur, A = E.audio;
  const anrede = f.geschlecht === 'w' ? 'Liebe' : f.geschlecht === 'm' ? 'Lieber' : 'Hallo';
  if (!nurLesen) {
    await new Promise((res) => {
      const { el, zu } = ui.modal(`
        <div class="umschlag"><div class="papier"><div class="anschrift">${esc(f.vorname)} ${esc(f.nachname)}</div>
        <button class="siegel" aria-label="Siegel brechen">${wappenSVG({ siegel: true })}</button></div>
        <div class="tipp">Klicke auf das Siegel, um es zu brechen.</div></div>`, { klasse: 'leer' });
      el.style.background = 'none'; el.style.border = '0'; el.style.boxShadow = 'none';
      const s = el.querySelector('.siegel');
      s.onclick = () => { s.classList.add('bricht'); A.spiel('siegel'); setTimeout(() => { A.spiel('papier'); zu(); res(); }, 650); };
    });
  }
  await new Promise((res) => {
    const { el, zu } = ui.modal(`
      <div class="kopf">${wappenSVG()}<div class="schule">MORGENFELS-AKADEMIE FÜR ZAUBEREI</div>
      <div class="rektor">Rektor: Aurelius Brandt<br>Großmeister des Silbernen Zirkels, Ehrenmitglied der Europäischen Zauberergilde</div></div>
      <p>${anrede} ${esc(f.vorname)} ${esc(f.nachname)},</p>
      <p>mit großer Freude teilen wir dir mit, dass dir ein Platz an der Morgenfels-Akademie für Zauberei zugesprochen wurde. Dein Name steht seit deiner Geburt im Buch der Begabten, und in diesem Sommer hat seine Tinte zu leuchten begonnen.</p>
      <p>Das Schuljahr beginnt am 1. September. Beiliegend findest du die Liste aller Bücher und Gegenstände, die du für das erste Jahr benötigst. Alles Nötige erhältst du in der Laternengasse.</p>
      <p>Bitte sende deine Antwort mit derselben Eule. Sie ist geduldig, aber nicht unendlich geduldig.</p>
      <div class="unterschrift">Mit herzlichen Grüßen<div class="name">Ida Wendelin</div>Professorin Ida Wendelin, Stellvertretende Rektorin</div>
      <div class="knoepfe"><button class="primär">${nurLesen ? 'Schließen' : 'Liste ansehen'}</button></div>`, { klasse: 'brief' });
    el.querySelector('button').onclick = () => { A.spiel('papier'); zu(); res(); };
  });
  if (!nurLesen) {
    ui.menue('liste');
    await new Promise((res) => { const iv = setInterval(() => { if (!ui.menueOffen) { clearInterval(iv); res(); } }, 200); });
    ui.toast('Die Einkaufsliste kannst du jederzeit mit L aufrufen.');
  }
}

function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
