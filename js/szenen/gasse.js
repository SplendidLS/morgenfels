// Die Laternengasse: frei begehbare Einkaufsstrasse mit Laeden, Menschen und der Bank am Ende.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc, hintergrundGespraech } from '../npc.js';
import { gehe, eule, updateEule } from '../figures.js';
import { mensch, updateMensch } from '../mensch.js';
import { LADEN, ITEMS, fmtGeld, K } from '../data.js';

export const id = 'gasse';
const BREIT = 4; // halbe Strassenbreite

export async function bauen(E, opts = {}) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#a8bcd0');
  sc.fog = new THREE.Fog('#d8c8a8', 30, 110);

  // ---------- Boden ----------
  B.boden(sc, BREIT * 2 + 0.2, 80, T.pflaster({ grau: 50 }), { pro: 1.6, z: -38, rau: 0.9, farbe: 0xf0dcc0 });
  B.boden(sc, 26, 16, T.steinplatten({ hell: 62, sat: 8, hue: 40, n: 4 }), { pro: 3, z: -70, y: 0.002 });
  // Rinnsteine
  for (const s of [-1, 1]) B.quader(sc, 0.3, 0.05, 78, B.m('#4a4640', { rau: 0.9 }), s * (BREIT - 0.15), 0.02, -38, { schatten: false });

  // ---------- Himmel und Licht ----------
  B.himmelKuppel(sc, T.himmel([[0, '#4a76b4'], [0.38, '#88acd2'], [0.5, '#e4caa0'], [0.52, '#c8b08a'], [1, '#5a4a3a']], { wolken: 18 }), 250).material.color.setScalar(0.85);
  sc.add(new THREE.HemisphereLight('#c8dcf0', '#7a6248', 0.8));
  const sonne = new THREE.DirectionalLight('#ffd8a0', 2.7);
  sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
  sonne.shadow.bias = -0.0008; sonne.shadow.normalBias = 0.02;
  sc.add(sonne, sonne.target);
  const sonnenRichtung = new THREE.Vector3(-14, 26, 9);

  // ---------- Haeuser ----------
  const links = [[6], [7, 'schneiderei'], [6, 'buchhandlung'], [5], [7, 'apotheke'], [6], [7, 'tierhandlung'], [6], [6], [6]];
  const rechts = [[7], [7, 'ausruestung'], [6], [7, 'scherzladen'], [6], [8, 'werkstatt'], [6], [6], [9]];
  const tueren = {};
  const reihe = (liste, seite) => {
    let z = 1;
    liste.forEach(([b, laden], i) => {
      const zc = z - b / 2;
      const info = haus(E, seite, zc, b, { laden, seed: i * 7 + (seite > 0 ? 100 : 0) });
      if (laden) tueren[laden] = info;
      z -= b;
    });
  };
  reihe(links, -1); reihe(rechts, 1);

  // Eingangsmauer mit Bogen (Rueckweg)
  const ziegelM = B.texMat(T.ziegel({ farbe: [10, 38, 30], fuge: '#6a645a' }), { rx: 3, ry: 2 });
  B.wandMitLoch(sc, 0, 1, 8.4, 6, Math.PI, ziegelM, { x: 0, unten: 0, oben: 2.8, breite: 2.3 });
  B.wandMitLoch(sc, 0, 1.02, 8.4, 6, 0, ziegelM, { x: 0, unten: 0, oben: 2.8, breite: 2.3 });
  const hofBlick = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.8), B.m('#4a4038', { rau: 1 })); hofBlick.position.set(0, 1.4, 2.2); hofBlick.rotation.y = Math.PI; sc.add(hofBlick);
  E.box(-5, -1.15, 0.9, 1.3); E.box(1.15, 5, 0.9, 1.3); E.box(-1.15, 1.15, 1.6, 2.0);
  E.interaktion({ pos: [0, 1.3, 1.3], radius: 1.8, text: 'Zurück ins Gasthaus', aktion: () => { E.spieler.steuerbar = false; E.wechsel('gasthaus', { vonGasse: true }); } });
  // Seitengrenzen hinter den Haeusern und Ende
  E.box(-30, -BREIT, -62, 1); E.box(BREIT, 30, -62, 1);

  // Haeuser rund um den Bankplatz
  for (const s of [-1, 1]) {
    const fm = B.texMat(T.fassade({ grund: s < 0 ? '#c8b090' : '#b8c4b0', seed: 90 + s }), { rx: 5, ry: 3 });
    const blk = B.quader(sc, 10, 14, 16, [B.m('#a89878'), B.m('#a89878'), B.m('#8a7a68'), B.m('#a89878'), fm, fm], s * 13, 7, -69);
    blk.material = [s < 0 ? fm : B.m('#a89878'), s > 0 ? fm : B.m('#a89878'), B.m('#6a5a4a'), B.m('#a89878'), fm, B.m('#a89878')];
    B.quader(sc, 3, 9, 3, B.texMat(T.fassade({ grund: '#d8c8a8', seed: 70 + s }), { rx: 1, ry: 2 }), s * 5.5, 4.5, -61.2);
    E.boxUm(s * 5.5, -61.2, 3, 3);
  }
  // ---------- Bank am Ende ----------
  const bankTuer = bank(E, sc);

  // ---------- Brunnen ----------
  const brunnen = new THREE.Group(); brunnen.position.set(0, 0, -50); sc.add(brunnen);
  const sm = B.texMat(T.steinplatten({ hell: 66, sat: 6, n: 2 }), { rau: 0.8 });
  const becken = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.6, 28, 1, true), sm); becken.position.y = 0.3; becken.castShadow = true; brunnen.add(becken);
  const rand = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.1, 8, 32), sm); rand.rotation.x = Math.PI / 2; rand.position.y = 0.6; brunnen.add(rand);
  const wasser = new THREE.Mesh(new THREE.CircleGeometry(1.48, 32), new THREE.MeshStandardMaterial({ color: '#3a6a7a', roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.85 }));
  wasser.rotation.x = -Math.PI / 2; wasser.position.y = 0.5; brunnen.add(wasser);
  const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.6, 12), sm); saeule.position.y = 1.1; saeule.castShadow = true; brunnen.add(saeule);
  const schale = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.2, 0.25, 20), sm); schale.position.y = 1.85; schale.castShadow = true; brunnen.add(schale);
  // Leuchtende Laterne auf dem Brunnen
  const lat = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), B.m('#fff0c0', { emissive: '#ffcf70', ei: 0.9 })); lat.position.y = 2.4; brunnen.add(lat);
  const wasserStrahl = [];
  for (let i = 0; i < 8; i++) { const a = i * 0.785; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 1.3, 5), new THREE.MeshStandardMaterial({ color: '#c8e8f8', transparent: true, opacity: 0.45, roughness: 0.1 })); s.position.set(Math.cos(a) * 0.55, 1.25, Math.sin(a) * 0.55); s.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); brunnen.add(s); wasserStrahl.push(s); }
  E.boxUm(0, -50, 3.2, 3.2);

  // ---------- Laternen, Wimpel, schwebende Lichter ----------
  const latM = B.m('#1c1814', { metall: 0.7, rau: 0.4 });
  const glasM = B.m('#ffe8b0', { emissive: '#ffc060', ei: 0.8 });
  for (let z = -5; z > -62; z -= 9) {
    for (const s of [-1, 1]) {
      const x = s * (BREIT - 0.45), zz = z + (s > 0 ? 4.5 : 0);
      if (zz < -61) continue;
      B.zylinder(sc, 0.05, 0.07, 3.2, latM, x, 1.6, zz, 8);
      const kopf = B.quader(sc, 0.25, 0.35, 0.25, glasM, x, 3.35, zz, { schatten: false });
      void kopf;
      B.quader(sc, 0.32, 0.05, 0.32, latM, x, 3.55, zz);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xffc070, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); gl.position.set(x, 3.35, zz); gl.scale.setScalar(1.1); sc.add(gl);
      E.boxUm(x, zz, 0.2, 0.2);
    }
  }
  const wimpelFarben = ['#9b2c22', '#d9a23a', '#2a5a8a', '#3d6f3a', '#e8e0d0'];
  for (const z of [-8, -22, -36, -48, -58]) {
    const n = 18, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(-BREIT + t * BREIT * 2, 5.4 - Math.sin(t * Math.PI) * 0.9, z)); }
    const seil = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2a2018' })); sc.add(seil);
    for (let i = 0; i < n; i++) {
      const p = pts[i].clone().lerp(pts[i + 1], 0.5);
      const w = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 3), new THREE.MeshStandardMaterial({ color: wimpelFarben[i % 5], roughness: 0.9, side: THREE.DoubleSide }));
      w.position.copy(p).add(new THREE.Vector3(0, -0.18, 0)); w.rotation.x = Math.PI; w.scale.z = 0.15; sc.add(w);
    }
  }
  const lichter = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: new THREE.Color().setHSL(0.1 + Math.random() * 0.05, 0.9, 0.45), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(0.25 + Math.random() * 0.2);
    s.userData = { x: (Math.random() - 0.5) * 5, y: 3.2 + Math.random() * 2, z: -2 - Math.random() * 58, p: Math.random() * 10 };
    sc.add(s); lichter.push(s);
  }

  // ---------- Marktstand: Maronen ----------
  const stand = new THREE.Group(); stand.position.set(-2.6, 0, -27); sc.add(stand);
  const karre = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.7), B.m('#6a3a1e', { rau: 0.8 })); karre.position.y = 0.6; karre.castShadow = true; stand.add(karre);
  const ofen = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.4, 14), B.m('#2a2420', { metall: 0.6, rau: 0.5 })); ofen.position.set(0.2, 1.2, 0); stand.add(ofen);
  const glutM = new THREE.Mesh(new THREE.CircleGeometry(0.22, 14), B.m('#ff6020', { emissive: '#ff5010', ei: 2 })); glutM.rotation.x = -Math.PI / 2; glutM.position.set(0.2, 1.41, 0); stand.add(glutM);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 14), B.m('#3a2a1a')); r.rotation.z = Math.PI / 2; r.position.set(s * 0.45, 0.25, 0.38); stand.add(r); }
  E.boxUm(-2.6, -27, 1.3, 0.8);
  const rauch = [];
  for (let i = 0; i < 6; i++) { const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow(), color: 0xcfc8c0, transparent: true, opacity: 0.25, depthWrite: false })); r.userData.p = i / 6; sc.add(r); rauch.push(r); }
  npc(E, {
    id: 'maronen', name: 'Bertl', rolle: 'Maronenverkäufer', beschreibung: 'der Maronenverkäufer',
    pos: [-2.6, -26.3], ry: Math.PI, avatar: 'm12', av: { umhang: { farbe: '#6a5a2a', akzent: '#3a3028' }, hut: '#3a3028' }, aussehen: { haut: '#d8a888', haar: '#3b2516', frisur: 'kurz', bart: '#3b2516', pulli: '#6a5a2a', hose: '#3a2a1a', groesse: 1.7, statur: 1.1, hut: true, hutFarbe: '#3a3028' },
    gespraech: async (c) => {
      c.vorgestellt();
      const k = await c.sag('Heiße Maronen! Frisch aus dem Feuer! Eine Tüte für einen Taler, und die erste ist für Erstklässler umsonst.', ['Eine Tüte, bitte.', 'Nein danke.']);
      if (k === 0) {
        const frei = !c.f.merk.gratis;
        if (!frei && !c.st.dispatch({ type: 'bezahlen', betrag: K(0, 1) })) { await c.sag('Ohne Taler keine Maronen. Die Bank ist am Ende der Gasse!'); return; }
        c.merk('gratis'); c.bez(3); A.spiel(frei ? 'papier' : 'muenzen', { n: 2 });
        await c.ui.sag('', 'Die Tüte ist so heiß, dass du sie von einer Hand in die andere werfen musst. Die Maronen schmecken süß und rauchig.', ['Weiter']);
        c.st.dispatch({ type: 'tagebuch', einmal: 'maronen', datum: c.st.datumText(), titel: 'Maronen', text: 'Bertl verkauft in der Laternengasse heiße Maronen. Die erste Tüte war umsonst.' });
      }
    },
  });

  // ---------- Menschen ----------
  const passanten = [];
  const kleider = ['#2a2a33', '#4a2a2a', '#2a3a4a', '#3a4a2a', '#5a4a3a', '#3a2a4a', '#6a5a4a', '#1e2a2a'];
  const haare = ['#1c1410', '#3b2516', '#6a4226', '#c99a5b', '#d8d4cc', '#a33b1f', '#9b6b3c'];
  const haeute = ['#f6dcc6', '#eccbb0', '#dcae8a', '#c99470', '#a8734f', '#8a5a3c', '#6b4330'];
  const R = (a) => a[(Math.random() * a.length) | 0];
  const anzahlPassanten = st.s.einstellungen.qualitaet === 'hoch' ? 12 : 6;
  for (let i = 0; i < anzahlPassanten; i++) {
    const kind = i % 6 === 5;
    const p = mensch({ haut: R(haeute), haar: R(haare), frisur: R(['kurz', 'lang', 'zopf', 'dutt', 'locken', 'seitenscheitel', 'glatze']), robe: R(kleider), hut: Math.random() < 0.45, hutFarbe: R(kleider), groesse: kind ? 1.3 + Math.random() * 0.2 : 1.6 + Math.random() * 0.3, kind, bart: !kind && Math.random() < 0.25 ? R(haare) : null, brille: Math.random() < 0.2, statur: 0.9 + Math.random() * 0.25, pulli: kind ? R(kleider) : null });
    const z = -4 - Math.random() * 54, x = (Math.random() - 0.5) * 5;
    p.root.position.set(x, 0, z); sc.add(p.root);
    const weg = [];
    const n = 4 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) { let wx = (Math.random() - 0.5) * 5.4, wz = -3 - Math.random() * 56; if (Math.abs(wz + 50) < 2.4 && Math.abs(wx) < 2.4) wx = wx < 0 ? -2.9 : 2.9; weg.push([wx, wz]); }
    gehe(p, weg, { schleife: true, tempo: kind ? 1.3 : 0.9 + Math.random() * 0.5 });
    passanten.push(p);
  }
  // Stehende Gruppen vor Schaufenstern
  const steher = [];
  const vorFenster = (laden, dx, kind = false) => {
    const t = tueren[laden]; if (!t) return;
    const p = mensch({ haut: R(haeute), haar: R(haare), frisur: R(['kurz', 'zopf', 'locken']), robe: R(kleider), kind, pulli: kind ? R(kleider) : null, groesse: kind ? 1.35 : 1.7 });
    p.root.position.set(t.fenster.x + t.normal.x * 0.9 + dx * t.normal.z, 0, t.fenster.z + t.normal.z * 0.9 - dx * t.normal.x);
    p.root.rotation.y = Math.atan2(-t.normal.x, -t.normal.z); p.blickZiel = t.fenster.clone(); p.blickZiel.y = 1.3;
    sc.add(p.root); steher.push(p);
  };
  vorFenster('scherzladen', 0.3, true); vorFenster('scherzladen', -0.4, true); vorFenster('tierhandlung', 0.2); vorFenster('buchhandlung', -0.3);
  const plauderA = mensch({ haut: '#e8c0a0', haar: '#6a4226', frisur: 'dutt', robe: '#5a2a4a', hut: true, groesse: 1.66 });
  const plauderB = mensch({ haut: '#a8734f', haar: '#1c1410', frisur: 'kurz', robe: '#2a4a3a', groesse: 1.78, bart: '#1c1410' });
  plauderA.root.position.set(2.2, 0, -33); plauderA.root.rotation.y = -Math.PI / 2;
  plauderB.root.position.set(1.4, 0, -33); plauderB.root.rotation.y = Math.PI / 2;
  sc.add(plauderA.root, plauderB.root); steher.push(plauderA, plauderB);
  hintergrundGespraech(E, [1.8, -33], 4, [
    ['Hexe', 'Hast du gehört? In der Apotheke ist gestern ein Kessel explodiert.'],
    ['Zauberer', 'Das war kein Kessel. Das war Mechthilds Niespulver.'],
    ['Hexe', 'Die halbe Gasse hat eine Stunde lang geniest!'],
    ['Zauberer', 'Ich niese immer noch. Hatschi!'],
  ], { Hexe: plauderA, Zauberer: plauderB });

  // Clara mit Mutter vor der Buchhandlung, wenn man sie kennt
  const clF = st.figur('clara');
  if (clF.getroffen) {
    const t = tueren.buchhandlung;
    npc(E, {
      id: 'clara', name: 'Clara Wendt', rolle: 'auch neu an der Akademie', beschreibung: 'Clara',
      pos: [t.fenster.x + t.normal.x * 1.2, t.fenster.z + t.normal.z * 1.2 - 1.2], ry: Math.atan2(-t.normal.x, -t.normal.z) + 0.6,
      avatar: 'mh', av: { umhang: { farbe: '#2f5a3a', akzent: '#c8b870' }, aussehen: { geschlecht: 'w', haut: '#f0d0b8', haar: '#a33b1f', frisur: 'zopf', augen: '#3f6e3a', sommersprossen: true, gesicht: 'schmal', nase: 0.8, mund: 1, statur: 0.94, pulli: '#2f5a3a' } }, aussehen: { kind: true, haut: '#f0d0b8', haar: '#a33b1f', frisur: 'zopf', pulli: '#2f5a3a', hose: '#3a3a44', groesse: 1.42, sommersprossen: true, augen: '#3f6e3a' },
      gespraech: async (c) => {
        const f = c.f, ich = c.figur;
        if (f.merk.freunde) {
          if (!f.merk.gasse) {
            c.merk('gasse');
            await c.sag(`${ich.vorname}! Da bist du ja! Schau mal, ich hab schon alle Bücher. Das hier über magische Geschöpfe ist das Beste. Es gibt ein Kapitel über Nachtschwärmer-Eulen, die Briefe nur im Mondlicht zustellen!`, ['Toll! Ich muss meine noch kaufen.', 'Hast du schon einen Zauberstab?'], 'freude')
              .then(async (k) => { if (k === 1) await c.sag('Noch nicht! Mama sagt, Meisterin Holm lässt einen manchmal eine Stunde lang Stäbe ausprobieren. Ich bin so gespannt.'); });
            c.bez(5);
          } else if (c.st.s.zauberstab) {
            await c.sag(`Du hast deinen Stab! Zeig mal! ${c.st.s.zauberstab.holz}? Der passt zu dir.`, ['Danke!'], 'freude'); c.bez(3);
          } else await c.sag('Wir sehen uns im Zug, ja? Versprochen?', ['Versprochen!'], 'freude');
        } else if (f.beziehung < 0) {
          await c.sag('Ach, du schon wieder.', ['Tut mir leid wegen vorhin.', 'Ja, ich.']).then(async (k) => {
            if (k === 0) { c.bez(12); c.merk('freunde'); await c.sag('Schon gut. Ich war auch nur nervös. Freunde?', ['Freunde.'], 'freude'); }
          });
        } else {
          await c.sag('Hallo nochmal! Hast du schon alles? Ich brauche noch einen Kessel.', ['Weiter'], 'freude'); c.bez(2);
        }
      },
    });
  }

  // Lorenz am Brunnen
  npc(E, {
    id: 'lorenz', name: 'Lorenz Weidenbusch', rolle: 'Archivar der Akademie', beschreibung: 'Lorenz',
    pos: [1.9, -48.3], ry: Math.PI * 0.8, pose: 'stehen', avatar: 'm03', av: { umhang: { farbe: '#2f4a3a', akzent: '#c9a35a' }, hut: '#24382c' },
    aussehen: { haut: '#e8c0a0', haar: '#b8b0a4', frisur: 'kurz', bart: '#c8c0b4', robe: '#2f4a3a', akzent: '#c9a35a', hut: true, hutFarbe: '#24382c', groesse: 1.95, brille: true },
    gespraech: (c) => gesprLorenzBrunnen(c, E),
  });

  // Eule ueber der Gasse
  const eu = eule({ brief: true }); eu.modus = 'fliegen'; eu.root.scale.setScalar(1.2); sc.add(eu.root);
  let euT = 0;

  // ---------- Laeden: Tueren ----------
  for (const [lid, t] of Object.entries(tueren)) {
    if (lid === 'werkstatt') {
      E.interaktion({ pos: t.tuer, radius: 1.8, text: 'Zauberstabwerkstatt Holm betreten', aktion: async () => { A.spiel('ladenglocke'); E.spieler.steuerbar = false; E.wechsel('werkstatt', {}); } });
    } else {
      E.interaktion({ pos: t.tuer, radius: 1.8, text: `${LADEN[lid].name} betreten`, aktion: async () => {
        A.spiel('ladenglocke'); A.spiel('tuer');
        await ui.laden(lid, { aufKauf: (iid) => nachKauf(E, iid) });
        A.spiel('ladenglocke');
        zielAktualisieren(E);
      } });
    }
  }
  E.interaktion({ pos: [bankTuer.x, 1.4, bankTuer.z], radius: 2.4, text: 'Zwergenbank Eisenhort betreten', aktion: () => { A.spiel('tuer'); E.spieler.steuerbar = false; E.wechsel('bank', {}); } });

  // ---------- Takt ----------
  const _p = new THREE.Vector3();
  E.jedenFrame((dt, t, sp) => {
    // Schatten folgen dem Spieler
    _p.set(sp.x, 0, sp.z - 6);
    sonne.position.copy(_p).add(sonnenRichtung); sonne.target.position.copy(_p);
    for (const p of passanten) updateMensch(p, dt, t, sp);
    for (const p of steher) updateMensch(p, dt, t, p.blickZiel ? null : sp);
    for (const l of lichter) { const u = l.userData; l.position.set(u.x + Math.sin(t * 0.3 + u.p) * 0.6, u.y + Math.sin(t * 0.7 + u.p) * 0.3, u.z + Math.cos(t * 0.25 + u.p) * 0.6); }
    for (const r of rauch) { const k = (r.userData.p + t * 0.15) % 1; r.position.set(-2.4 + Math.sin(k * 6 + t) * 0.15 * k, 1.5 + k * 2.2, -27 + k * 0.3); r.material.opacity = 0.28 * (1 - k); r.scale.setScalar(0.3 + k * 1.2); }
    for (const s of wasserStrahl) s.scale.y = 1 + Math.sin(t * 9 + s.position.x * 5) * 0.04;
    wasser.material.opacity = 0.8 + Math.sin(t * 3) * 0.04;
    lat.rotation.y = t * 0.6; lat.position.y = 2.4 + Math.sin(t * 1.3) * 0.05;
    // Eule zieht ihre Runden
    euT += dt * 0.05; const ek = euT % 1;
    eu.root.position.set(Math.sin(ek * Math.PI * 2) * 3, 9 + Math.sin(ek * 12) * 0.6, -60 * ek);
    eu.root.lookAt(Math.sin((ek + 0.01) * Math.PI * 2) * 3, 9, -60 * (ek + 0.01));
    updateEule(eu, dt);
    for (const t2 of Object.values(tueren)) if (t2.schild) t2.schild.userData.pivot.rotation.x = Math.sin(t * 1.2 + t2.tuer.z) * 0.04;
    A.ambiPegel('menge', 0.6 + Math.min(1, 1.8 / (1 + Math.abs(sp.z + 30) / 15)) * 0.6);
    A.ambiPegel('brunnen', Math.max(0, 1 - Math.hypot(sp.x, sp.z + 50) / 14) * 3);
  });

  A.musik('gasse');
  A.ambiente(['menge', 'voegel', 'brunnen']);
  ui.hudZeigen(true);
  zielAktualisieren(E);
  if (!st.flag('gasse_besucht')) {
    st.dispatch({ type: 'flag', key: 'gasse_besucht' });
    st.dispatch({ type: 'tagebuch', einmal: 'gasse', datum: st.datumText(), titel: 'Die Laternengasse', text: 'Ich war zum ersten Mal in der Laternengasse. Überall Läden, Lichter, die in der Luft schweben, und eine Eule kreist über den Dächern.' });
    setTimeout(() => ui.toast('Die Einkaufsliste findest du mit L. Läden betrittst du mit E an der Tür.', 6000), 2500);
  }
  const hoehe = (x, z) => (Math.abs(x) < 7 && z < -64.1 ? Math.min(0.72, Math.max(0, Math.ceil((-64.1 - z) / 0.45)) * 0.18) : 0);
  if (opts.von === 'bank') return { start: [bankTuer.x, bankTuer.z + 3.4, Math.PI], boden: 'stein', hoehe, umgebung: 0.2, post: { belichtung: 1.07, bloom: { staerke: 0.25, radius: 0.45, schwelle: 0.95 }, ao: { radius: 0.45, staerke: 1.0 }, farbe: { saettigung: 1.1, kontrast: 1.1, waerme: 0.05, vignette: 0.22, lichterTon: [0.02, 0.01, -0.01] } } };
  if (opts.von === 'werkstatt') { const t = tueren.werkstatt; return { start: [t.tuer.x + t.normal.x * 1.3, t.tuer.z + t.normal.z * 1.3, yawVon(t.normal)], boden: 'stein', hoehe, umgebung: 0.2, post: { belichtung: 1.07, bloom: { staerke: 0.25, radius: 0.45, schwelle: 0.95 }, ao: { radius: 0.45, staerke: 1.0 }, farbe: { saettigung: 1.1, kontrast: 1.1, waerme: 0.05, vignette: 0.22, lichterTon: [0.02, 0.01, -0.01] } } }; }
  return { start: [0, -0.8, 0], boden: 'stein', hoehe, umgebung: 0.2, post: { belichtung: 1.07, bloom: { staerke: 0.25, radius: 0.45, schwelle: 0.95 }, ao: { radius: 0.45, staerke: 1.0 }, farbe: { saettigung: 1.1, kontrast: 1.1, waerme: 0.05, vignette: 0.22, lichterTon: [0.02, 0.01, -0.01] } } };
}

// Yaw so, dass der Blick in Richtung des Vektors zeigt (Kamera blickt bei Yaw 0 nach -z)
function yawVon(v) { return Math.atan2(-v.x, -v.z); }

function zielAktualisieren(E) {
  const st = E.store, ui = E.ui;
  if (st.s.geldbeutel < 240 && st.listeOffen().length > 0 && st.s.verlies > 0 && !st.flag('bank_besucht')) ui.ziel('Hol Geld aus der Zwergenbank Eisenhort am Ende der Gasse.');
  else if (st.listeOffen().length) ui.ziel(`Kaufe alles von der Liste (noch ${st.listeOffen().length} offen, L zeigt sie).`);
  else if (!st.flag('teil1_fertig')) ui.ziel('Alles beisammen! Triff Lorenz am Brunnen.');
  else ui.ziel('Sprich mit Lorenz am Brunnen, wenn du bereit für die Reise bist.');
}

function nachKauf(E, iid) {
  const st = E.store, it = ITEMS[iid];
  if (it.liste || it.gruppe) {
    const offen = st.listeOffen().length;
    if (offen === 0) E.ui.toast('Die Einkaufsliste ist vollständig!');
  }
  if (it.tier) st.dispatch({ type: 'tagebuch', einmal: 'tier', datum: st.datumText(), titel: 'Ein neuer Begleiter', text: `In der Tierhandlung Feder & Pfote habe ich mir ${it.name === 'Eule' ? 'eine Eule' : it.name === 'Katze' ? 'eine Katze' : 'eine Kröte'} ausgesucht. Sie heißt ${st.s.haustier.name}.` });
  if (iid === 'umhang' && st.anzahl('umhang') === 1) st.dispatch({ type: 'tagebuch', einmal: 'umhang', datum: st.datumText(), titel: 'Mein erster Umhang', text: 'Frau Fadenreich hat meinen Namen in den Umhang gestickt. Er kratzt ein bisschen, aber er ist meiner.' });
}

async function gesprLorenzBrunnen(c, E) {
  const st = c.st, offen = st.listeOffen();
  if (st.flag('teil1_fertig')) {
    const k = await c.sag('Na, bereit für die große Reise? Am ersten September fährt der Akademie-Express.', ['Ich bin bereit. Auf zum Bahnhof!', 'Ich sehe mich noch ein bisschen um.'], 'freude');
    if (k === 0) await zurReise(E);
    return;
  }
  if (offen.length) {
    const namen = offen.slice(0, 4).map((id) => ITEMS[id].name).join(', ');
    await c.sag(`Na, wie kommst du voran? Mir scheint, es fehlt noch einiges: ${namen}${offen.length > 4 ? ' und noch mehr' : ''}.${!st.s.zauberstab ? ' Und vergiss den Zauberstab nicht. Meisterin Holm ist auf der rechten Seite.' : ''}`, ['Ich mache weiter.']);
    return;
  }
  await c.sag(`Alles beisammen? Zeig her … Umhänge, Bücher, Kessel, Waage … und ein Zauberstab aus ${st.s.zauberstab.holz}. Hervorragend, ${st.s.figur.vorname}.`, ['Weiter'], 'freude');
  await c.sag('Am ersten September fährt der Akademiezug. Deine Eltern bekommen noch eine Eule mit allen Einzelheiten. Und dann beginnt das eigentliche Abenteuer.', ['Ich kann es kaum erwarten!', 'Ich bin ein bisschen nervös.']).then(async (k) => {
    if (k === 1) await c.sag('Das sind alle. Wer nicht nervös ist, hat nicht verstanden, wie wunderbar das wird.');
  });
  c.bez(10);
  st.dispatch({ type: 'flag', key: 'teil1_fertig' });
  st.dispatch({ type: 'tagebuch', einmal: 'teil1', datum: st.datumText(), titel: 'Alles beisammen', text: `Ich habe alles für das erste Jahr gekauft und meinen Zauberstab gefunden. Im Beutel sind noch ${fmtGeld(st.s.geldbeutel)}, im Verlies ${fmtGeld(st.s.verlies)}. Am 1. September geht es los.` });
  st.speichern();
  const weiter = await c.sag('Wenn du magst, springen wir gleich zum ersten September. Oder du schaust dich noch in Ruhe in der Gasse um und sprichst mich später wieder an.', ['Auf zum ersten September!', 'Ich sehe mich noch um.']);
  if (weiter === 0) { await zurReise(E); return; }
  zielAktualisieren(E);
}

async function zurReise(E) {
  E.spieler.steuerbar = false;
  await E.ui.blende(true, 1.6);
  await E.ui.titelkarte('Ende von Teil 1', 'Fünf Wochen später …', 3);
  E.wechsel('bahnhof', { ohneBlende: true, titel: ['Der erste September', 'Bahnhof Kreuzhafen, kurz vor elf.'] });
}

// ---------------------------------------------------------------- Haus-Generator
const FARBEN = ['#d9c9a8', '#c8b090', '#b8c4b0', '#d8b8a0', '#c0b8c8', '#e0d4b8', '#a8b8c0', '#d0a888'];
const LADEN_ART = { schneiderei: 'stoffe', buchhandlung: 'buecher', apotheke: 'flaschen', tierhandlung: 'tiere', ausruestung: 'messing', scherzladen: 'scherz', werkstatt: 'staebe' };
const LADEN_FARBE = { schneiderei: '#6a2a4a', buchhandlung: '#2a4a3a', apotheke: '#2a5a4a', tierhandlung: '#6a5a2a', ausruestung: '#5a3a1a', scherzladen: '#c03a2a', werkstatt: '#2a2a3a' };

function haus(E, seite, zc, breite, { laden = null, seed = 1 }) {
  const sc = E.scene;
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tiefe = 8, hoehe = 7.5 + r() * 5, etagen = Math.floor((hoehe - 3.4) / 2.6) + 1;
  const g = new THREE.Group();
  g.position.set(seite * BREIT, 0, zc); g.rotation.y = seite < 0 ? Math.PI / 2 : -Math.PI / 2;
  g.rotation.z = (r() - 0.5) * 0.015;
  sc.add(g);
  const fassFarbe = FARBEN[(r() * FARBEN.length) | 0];
  const fachwerk = r() < 0.55;
  const fassTex = T.fassade({ grund: fassFarbe, seed: seed + 3, fachwerk });
  const front = B.texMat(fassTex, { rx: breite / 2.4, ry: hoehe / 4.8, rau: 0.9 });
  const seiteM = B.m(fassFarbe, { rau: 0.95 });
  // Erdgeschoss leicht zurueckgesetzt, Obergeschosse kragen vor
  const eg = new THREE.Mesh(new THREE.BoxGeometry(breite, 3.4, tiefe), [seiteM, seiteM, seiteM, seiteM, B.texMat(T.putz({ farbe: laden ? '#6a5848' : fassFarbe, seed }), { rx: breite / 3, ry: 1 }), seiteM]);
  eg.position.set(0, 1.7, -tiefe / 2 - 0.15); eg.castShadow = eg.receiveShadow = true; g.add(eg);
  const og = new THREE.Mesh(new THREE.BoxGeometry(breite, hoehe - 3.4, tiefe), [seiteM, seiteM, seiteM, seiteM, front, seiteM]);
  og.position.set(0, 3.4 + (hoehe - 3.4) / 2, -tiefe / 2 + 0.25); og.castShadow = og.receiveShadow = true; g.add(og);
  // Konsole/Gesims
  const holzM = B.m('#3a2618', { rau: 0.8 });
  const gesims = new THREE.Mesh(new THREE.BoxGeometry(breite, 0.18, 0.5), holzM); gesims.position.set(0, 3.42, 0.0); gesims.castShadow = true; g.add(gesims);
  // Dach mit Giebel zur Strasse
  const dachForm = new THREE.Shape(); const dh = 2.2 + r() * 1.6;
  dachForm.moveTo(-breite / 2 - 0.25, 0); dachForm.lineTo(0, dh); dachForm.lineTo(breite / 2 + 0.25, 0); dachForm.closePath();
  const dachGeo = new THREE.ExtrudeGeometry(dachForm, { depth: tiefe + 0.6, bevelEnabled: false });
  const dachTex = T.dach({ farbe: r() < 0.5 ? [8, 35, 30] : [210, 12, 28], seed });
  const dach = new THREE.Mesh(dachGeo, [B.texMat(fassTex, { rx: 1, ry: 0.5 }), B.texMat(dachTex, { rx: 0.4, ry: 0.4 })]);
  dach.position.set(0, hoehe, -tiefe + 0.0); dach.castShadow = true; g.add(dach);
  // Schornstein
  if (r() < 0.6) { const sch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), B.texMat(T.ziegel({ seed }), { rx: 0.3, ry: 0.5 })); sch.position.set((r() - 0.5) * breite * 0.5, hoehe + dh * 0.6, -tiefe * 0.6); sch.castShadow = true; g.add(sch); }
  // Fenster der Obergeschosse
  const nf = Math.max(2, Math.floor(breite / 1.8));
  for (let e = 0; e < etagen; e++) for (let i = 0; i < nf; i++) {
    const x = -breite / 2 + (i + 0.5) * breite / nf, y = 4.3 + e * 2.6;
    if (y > hoehe - 0.8) continue;
    const an = r() < 0.35;
    const fm = new THREE.MeshStandardMaterial({ map: T.fensterLicht(seed * 10 + e * 5 + i, an), roughness: 0.3, emissive: an ? '#ffb060' : '#000000', emissiveIntensity: an ? 0.6 : 0 });
    if (an) fm.emissiveMap = fm.map;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.2), fm); f.position.set(x, y, 0.27); g.add(f);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.18), holzM); bank.position.set(x, y - 0.65, 0.33); g.add(bank);
    if (r() < 0.35) { // Blumenkasten
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.2), B.m('#5a3a22')); k.position.set(x, y - 0.55, 0.4); g.add(k);
      for (let q = 0; q < 5; q++) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), B.m(['#c03a4a', '#e8c040', '#c870c0', '#e8e8f0'][(r() * 4) | 0], { rau: 0.9 })); bl.position.set(x - 0.35 + q * 0.18, y - 0.42, 0.42); g.add(bl); }
    }
  }
  const info = { seite, zc, breite };
  const welt = (x, y, z) => { g.updateMatrixWorld(true); return g.localToWorld(new THREE.Vector3(x, y, z)); };
  info.normal = new THREE.Vector3(-seite, 0, 0);
  // Erdgeschoss: Laden oder Wohnhaus
  const tuerX = breite * 0.28;
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, 0.08), B.texMat(T.holz({ farbe: [20, 40, 18], dielen: 4, seed }), { rau: 0.7 }));
  tuer.position.set(tuerX, 1.15, 0); tuer.castShadow = true; g.add(tuer);
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.45, 0.06), holzM); rahmen.position.set(tuerX, 1.2, -0.03); g.add(rahmen);
  const knauf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), B.m('#c8a040', { metall: 0.8, rau: 0.3 })); knauf.position.set(tuerX + 0.4, 1.1, 0.07); g.add(knauf);
  info.tuer = welt(tuerX, 1.3, 0.3);
  if (laden) {
    const fb = Math.min(breite * 0.5, 3.2);
    const fx = -breite / 2 + fb / 2 + 0.4;
    const fm = new THREE.MeshStandardMaterial({ map: T.schaufenster(LADEN_ART[laden], seed), emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.15 });
    fm.emissiveMap = fm.map;
    const fenster = new THREE.Mesh(new THREE.PlaneGeometry(fb, 1.9), fm); fenster.position.set(fx, 1.55, 0.02); g.add(fenster);
    for (const [w, h, x, y] of [[fb + 0.2, 0.12, fx, 2.56], [fb + 0.2, 0.25, fx, 0.48], [0.1, 2.1, fx - fb / 2 - 0.05, 1.55], [0.1, 2.1, fx + fb / 2 + 0.05, 1.55], [0.05, 1.9, fx, 1.55]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), B.m(LADEN_FARBE[laden], { rau: 0.6 })); b.position.set(x, y, 0.04); b.castShadow = true; g.add(b);
    }
    // Ladenschild ueber dem Erdgeschoss
    const L = LADEN[laden] || { name: 'Zauberstabwerkstatt Holm', art: 'seit 1702' };
    const schildTex = T.schild(laden === 'werkstatt' ? 'Holm' : L.name, { grund: LADEN_FARBE[laden], schrift: '#f0d690', rand: '#c9a35a', unter: laden === 'werkstatt' ? 'Zauberstäbe seit 1702' : L.art });
    const brett = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(breite - 0.6, 4.5), 0.85), new THREE.MeshStandardMaterial({ map: schildTex, roughness: 0.6 }));
    brett.position.set(0, 2.95, 0.16); g.add(brett);
    // Markise
    const mk = new THREE.Mesh(new THREE.BoxGeometry(fb + 0.4, 0.04, 1.1), new THREE.MeshStandardMaterial({ map: streifen(LADEN_FARBE[laden]), roughness: 0.9 }));
    mk.position.set(fx, 2.62, 0.55); mk.rotation.x = 0.35; mk.castShadow = true; g.add(mk);
    // Haengeschild
    const hs = B.haengeschild(sc, 0, 0, 0, 0, laden === 'werkstatt' ? 'Zauberstäbe' : L.art, { grund: '#1e1510', breite: 384, hoehe: 160 });
    sc.remove(hs); hs.position.set(tuerX + 0.9, 3.0, 0); g.add(hs);
    hs.rotation.y = Math.PI / 2 * 0; // Arm zeigt zur Strasse
    info.schild = hs;
    info.fenster = welt(fx, 1.3, 0);
    const lampe = new THREE.PointLight('#ffc070', 2.2, 5, 1.6); lampe.position.copy(welt(fx, 1.6, 0.8)); sc.add(lampe);
  } else {
    // Wohnhaus: kleine Fenster im Erdgeschoss
    for (const x of [-breite * 0.2]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshStandardMaterial({ map: T.fensterLicht(seed + 77, r() < 0.5), roughness: 0.3 })); f.position.set(x, 1.6, 0.02); g.add(f);
    }
  }
  return info;
}

function streifen(farbe) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#efe6d0' : farbe; g.fillRect(i * 8, 0, 8, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- Bank
function bank(E, sc) {
  const z0 = -64; // Vorderkante der Treppe
  const marmor = B.texMat(T.steinplatten({ hell: 74, sat: 6, hue: 38, n: 2, seed: 30 }), { rau: 0.35, rx: 2, ry: 2 });
  const weiss = B.m('#d8d0c2', { rau: 0.5 });
  // Treppe
  for (let i = 0; i < 4; i++) B.quader(sc, 14 - i * 0.4, 0.18, 1.2 - i * 0.05, marmor, 0, 0.09 + i * 0.18, z0 - 0.4 - i * 0.45);
  // Baukoerper
  const bau = B.quader(sc, 16, 11, 9, marmor, 0, 5.5, z0 - 7.2);
  void bau;
  B.quader(sc, 16.6, 0.6, 1.8, weiss, 0, 10.2, z0 - 2.5);
  const giebel = new THREE.Shape(); giebel.moveTo(-8.3, 0); giebel.lineTo(0, 2.6); giebel.lineTo(8.3, 0); giebel.closePath();
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(giebel, { depth: 1.8, bevelEnabled: false }), weiss); gm.position.set(0, 10.5, z0 - 3.4); gm.castShadow = true; sc.add(gm);
  // Saeulen
  for (let i = 0; i < 6; i++) {
    const x = -6.5 + i * 2.6;
    const s = B.zylinder(sc, 0.38, 0.42, 9, weiss, x, 0.72 + 4.5, z0 - 2.4, 20); s.castShadow = true;
    B.quader(sc, 1.0, 0.3, 1.0, weiss, x, 0.87, z0 - 2.4); B.quader(sc, 1.0, 0.3, 1.0, weiss, x, 9.75, z0 - 2.4);
    E.boxUm(x, z0 - 2.4, 0.9, 0.9);
  }
  // Bronzetuer
  const tuerM = B.m('#8a6a3a', { metall: 0.85, rau: 0.35 });
  B.quader(sc, 3.2, 5, 0.2, tuerM, 0, 3.22, z0 - 2.75);
  B.quader(sc, 0.06, 5, 0.25, B.m('#5a4020', { metall: 0.8, rau: 0.4 }), 0, 3.22, z0 - 2.7);
  const inschrift = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.0), new THREE.MeshStandardMaterial({ map: T.schild('ZWERGENBANK EISENHORT', { grund: '#ece6da', schrift: '#7a5a2a', rand: '#ece6da', breite: 1024, hoehe: 140, unter: 'gegründet im Jahre 1214' }), roughness: 0.5 }));
  inschrift.position.set(0, 9.0, z0 - 1.58); sc.add(inschrift);
  // Waechter
  for (const s of [-1, 1]) {
    const p = mensch({ zwerg: true, groesse: 1.15, haut: '#d8a888', haar: '#6a4a2a', bart: '#6a4a2a', frisur: 'kurz', robe: '#4a2a1a', akzent: '#c9a35a', hut: false, statur: 1.2 });
    p.root.position.set(s * 2.1, 0.72, z0 - 2.0); sc.add(p.root);
    const hell = new THREE.Mesh(new THREE.ConeGeometry(0.03, 2.0, 6), B.m('#8a8a8a', { metall: 0.8, rau: 0.3 })); hell.position.set(s * 0.32, 1.0, 0.1); p.root.add(hell);
    E.jedenFrame((dt, t, sp) => updateMensch(p, dt, t, sp));
  }
  E.box(-8.2, 8.2, z0 - 12, z0 - 2.6);
  E.box(-20, -8, z0 - 12, z0 + 2); E.box(8, 20, z0 - 12, z0 + 2);
  return { x: 0, z: z0 - 2.4 };
}
