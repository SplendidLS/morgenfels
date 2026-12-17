// Teil 2, Szene 1: Bahnhof Kreuzhafen am ersten September. Abschied von den Eltern,
// die alte Bahnhofsuhr oeffnet den Weg zum verborgenen Bahnsteig Morgenfels mit dem Akademie-Express.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { mensch, updateMensch } from '../mensch.js';
import { dampflok, wagen, gleis, dampf } from '../reise.js';
import { ITEMS } from '../data.js';

export const id = 'bahnhof';
const VX = 70; // Versatz des verborgenen Bahnsteigs

export async function bauen(E, opts = {}) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  if (!st.flag('teil2_start')) {
    st.dispatch({ type: 'flag', key: 'teil2_start' });
    st.dispatch({ type: 'zeit', tag: 243, minuten: 10 * 60 + 20 });
  }
  sc.background = new THREE.Color('#b8c8d8');
  sc.fog = new THREE.Fog('#c8ccd0', 40, 160);
  B.himmelKuppel(sc, T.himmel([[0, '#5a86c0'], [0.4, '#9ab8d8'], [0.5, '#e8dcc0'], [0.52, '#b8b0a0'], [1, '#6a6258']], { wolken: 22, seed: 4 }), 300).material.color.setScalar(0.9);
  sc.add(new THREE.HemisphereLight('#d8e4f0', '#6a5a48', 0.9));
  const sonne = new THREE.DirectionalLight('#fff0d8', 2.4);
  sonne.position.set(-20, 40, 10); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 120 });
  sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.03; sc.add(sonne, sonne.target);

  // ------------------------------------------------ Bahnhofshalle
  const L = 64;
  B.boden(sc, 34, L, T.steinplatten({ hell: 60, sat: 5, hue: 35, n: 3, seed: 51 }), { pro: 3, z: -L / 2 + 2, rau: 0.85 });
  for (const x of [-11, 11]) gleis(sc, x, 4, -L - 10);
  // Bahnsteigkanten (gelbe Linie) und Sperren
  for (const s of [-1, 1]) {
    B.quader(sc, 0.25, 0.02, L, B.m('#d8b030', { rau: 0.6 }), s * 8.6, 0.011, -L / 2 + 2, { schatten: false });
    E.box(s > 0 ? 9 : -40, s > 0 ? 40 : -9, -L, 4);
  }
  E.box(-40, 40, 2.6, 4); E.box(-40, 40, -L - 6, -L + 0.5 - 2);
  // Rueckwand mit Uhr ueber dem Eingang
  const ziegelM = B.texMat(T.ziegel({ farbe: [14, 40, 34], fuge: '#7a7468', seed: 8 }), { rx: 6, ry: 2.5 });
  B.wand(sc, 0, 2.5, 34, 12, Math.PI, ziegelM);
  // Stuetzen und Dachbinder
  const eisen = B.m('#3a4a48', { metall: 0.7, rau: 0.5 });
  for (let z = -2; z > -L; z -= 8) {
    for (const s of [-1, 1]) { B.zylinder(sc, 0.18, 0.22, 7.5, eisen, s * 6, 3.75, z, 12); E.boxUm(s * 6, z, 0.5, 0.5); }
    const bogen = new THREE.Mesh(new THREE.TorusGeometry(16, 0.18, 6, 40, Math.PI), eisen); bogen.position.set(0, 4, z); bogen.scale.y = 0.55; sc.add(bogen);
    const quer = new THREE.Mesh(new THREE.BoxGeometry(32, 0.18, 0.18), eisen); quer.position.set(0, 7.3, z); sc.add(quer);
  }
  const glas = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, L, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#c8d8e0', transparent: true, opacity: 0.18, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  glas.rotation.x = Math.PI / 2; glas.rotation.z = Math.PI / 2; glas.position.set(0, 4, -L / 2 + 2); glas.scale.set(1, 1, 0.55); sc.add(glas);
  // Schilder
  for (let z = -6; z > -L; z -= 16) {
    for (const s of [-1, 1]) {
      const sch = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshStandardMaterial({ map: T.schild(`Gleis ${s < 0 ? 4 : 5}`, { breite: 256, hoehe: 96, grund: '#1a3a5a', schrift: '#ffffff', rand: '#ffffff' }) }));
      sch.position.set(s * 6, 3.2, z - 0.25); sch.rotation.y = Math.PI; sc.add(sch);
      const sch2 = sch.clone(); sch2.position.z = z + 0.25; sch2.rotation.y = 0; sc.add(sch2);
    }
  }
  // Baenke, Gepaeckkarren, Lampen
  const holzM = B.texMat(T.holz({ farbe: [26, 40, 30], dielen: 3 }), { rau: 0.6 });
  for (const z of [-12, -36, -52]) for (const s of [-1, 1]) {
    B.quader(sc, 0.5, 0.06, 2, holzM, s * 4.2, 0.48, z); B.quader(sc, 0.06, 0.5, 2, holzM, s * 4.45, 0.75, z);
    E.boxUm(s * 4.2, z, 0.6, 2.1);
  }
  const kerzen = [];
  for (let z = -4; z > -L; z -= 8) for (const s of [-1, 1]) {
    const k = B.kerze(sc, s * 6.3, 3.4, z, { h: 0.01, r: 0.08 }); k.userData.flamme.visible = false; k.userData.glow.scale.setScalar(1.2); kerzen.push(k);
  }
  // Normaler Zug an Gleis 4
  for (let i = 0; i < 3; i++) { const w = wagen({ seed: 20 + i, licht: false }); w.position.set(-11, 0.1, -14 - i * 14.6); w.traverse((o) => { if (o.material?.color && o.material.color.getHexString() === '6a1a18') { o.material = o.material.clone(); o.material.color.set('#2a4a3a'); } }); sc.add(w); }

  // ------------------------------------------------ Die alte Uhr auf dem Mittelpfeiler
  const UZ = -30;
  const pfeiler = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6, 1.6), ziegelM); pfeiler.position.set(0, 3, UZ); pfeiler.castShadow = true; sc.add(pfeiler);
  E.boxUm(0, UZ, 2.8, 1.8);
  const uhr = new THREE.Group(); uhr.position.set(0, 4.6, UZ + 0.82); sc.add(uhr);
  const ziffer = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), new THREE.MeshStandardMaterial({ map: uhrTex(), roughness: 0.5, emissive: '#fff4d8', emissiveIntensity: 0.15 })); uhr.add(ziffer);
  const rahmenU = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.07, 10, 40), B.m('#c9a35a', { metall: 0.9, rau: 0.3 })); uhr.add(rahmenU);
  const zeigerM = B.m('#1a1410', { metall: 0.5 });
  const stunde = new THREE.Group(), minute = new THREE.Group(); uhr.add(stunde, minute);
  const sz = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.02), zeigerM); sz.position.y = 0.2; sz.position.z = 0.02; stunde.add(sz);
  const mz = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.02), zeigerM); mz.position.y = 0.32; mz.position.z = 0.04; minute.add(mz);
  const stellUhr = (min) => { minute.rotation.z = -(min % 60) / 60 * Math.PI * 2; stunde.rotation.z = -(min / 60 % 12) / 12 * Math.PI * 2; };
  stellUhr(10 * 60 + 47);
  const plakette = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshStandardMaterial({ map: T.schild('Gestiftet 1612', { breite: 256, hoehe: 60, grund: '#3a2a1a', schrift: '#d8b860', rand: '#8a6a3a' }) }));
  plakette.position.set(0, 3.45, UZ + 0.82); sc.add(plakette);
  // Bogen, der sich unter der Uhr oeffnet
  const tor = new THREE.Group(); tor.position.set(0, 0, UZ + 0.815); sc.add(tor);
  const torStein = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), ziegelM); torStein.position.y = 1.25; tor.add(torStein);
  const torLicht = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0 })); torLicht.position.set(0, 1.25, -0.006); tor.add(torLicht);
  const bogenRand = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 24, Math.PI), B.m('#c9a35a', { metall: 0.9, rau: 0.3 })); bogenRand.position.set(0, 2.45, 0.02); bogenRand.scale.set(0.95, 0.5, 1); bogenRand.visible = false; tor.add(bogenRand);
  for (const sx of [-0.76, 0.76]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45, 0.12), B.m('#c9a35a', { metall: 0.9, rau: 0.3 })); p.position.set(sx, 1.22, 0.02); p.visible = false; tor.add(p); }
  const goldL = new THREE.PointLight('#ffd890', 0, 8, 1.5); goldL.position.set(0, 1.4, UZ + 1.5); sc.add(goldL);

  // ------------------------------------------------ Menschen in der Halle
  const leute = [];
  const reisende = [
    { pos: [-3, -8], weg: [[-3, -8], [-3, -50], [3, -50], [3, -8]] },
    { pos: [4, -40], weg: [[4, -40], [4, -6], [-2, -6], [-2, -40]], weiblich: true },
    { pos: [-5, -24], weg: [[-5, -24], [-5, -58], [-5, -24]], weiblich: true },
    { pos: [2, -55], weg: [[2, -55], [2, -16], [2, -55]] },
    { pos: [5, -20], weg: [[5, -20], [5, -44], [5, -20]] },
  ];
  reisende.forEach((r, i) => {
    const m = mensch({ ohneUmhang: true, weiblich: r.weiblich, seed: i * 3 + 1 });
    m.root.position.set(r.pos[0], 0, r.pos[1]); sc.add(m.root);
    m.weg = r.weg.map(([x, z]) => ({ x, z })); m.wegSchleife = true; m.tempo = 1.1 + (i % 3) * 0.15;
    leute.push(m);
  });
  for (const [x, z, ry] of [[-4.3, -12, Math.PI / 2], [4.3, -36, -Math.PI / 2]]) {
    const m = mensch({ ohneUmhang: true, sitzt: true, seed: x * 7 }); m.root.position.set(x, 0.05, z); m.root.rotation.y = ry; sc.add(m.root); leute.push(m);
  }
  // Wartende Reisende am Ende der Halle (vollstaendige Figuren)
  for (const [x, z, ry, w] of [[-3.2, -50, 0.4, true], [-2.4, -50.8, 2.6, false], [3.5, -54, -0.8, false], [4.2, -53.2, 2.2, true], [-1, -58, 0.1, false], [1.4, -46.5, 3.0, true]]) {
    const m = mensch({ ohneUmhang: true, weiblich: w, seed: Math.round(x * 13 + z) }); m.root.position.set(x, 0, z); m.root.rotation.y = ry; sc.add(m.root); leute.push(m);
  }

  // ------------------------------------------------ Eltern
  const fig = st.s.figur;
  const gepaeck = new THREE.Group(); gepaeck.position.set(1.6, 0, -24); sc.add(gepaeck);
  B.quader(gepaeck, 0.8, 0.08, 1.3, B.m('#3a3a3a', { metall: 0.6 }), 0, 0.4, 0);
  for (const sx of [-0.3, 0.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12), B.m('#1a1a1a')); r.rotation.z = Math.PI / 2; r.position.set(sx, 0.15, 0.45); gepaeck.add(r); }
  const koffer = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 1.0), B.m('#6a3a1a', { rau: 0.6 })); koffer.position.y = 0.68; gepaeck.add(koffer);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.47, 0.06), B.m('#c9a35a', { metall: 0.8 })); band.position.set(0, 0.68, 0.2); gepaeck.add(band);
  if (st.s.haustier) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.45, 10, 1, true), B.m('#8a7a5a', { metall: 0.8, rau: 0.4 })); k.position.set(0, 1.12, -0.2); k.material.wireframe = true; gepaeck.add(k); }
  E.boxUm(1.6, -24, 0.9, 1.4);
  const mama = npc(E, {
    id: 'mama', name: 'Mama', rolle: 'deine Mutter', beschreibung: 'Mama',
    pos: [2.6, -25.2], ry: -2.4, avatar: 'f09', av: { },
    aussehen: { groesse: 1.68 },
    gespraech: (c) => gesprEltern(c, E, 'mama'),
    radius: 2.4,
  });
  const papa = npc(E, {
    id: 'papa', name: 'Papa', rolle: 'dein Vater', beschreibung: 'Papa',
    pos: [0.6, -25.6], ry: 2.6, avatar: 'm08', av: { },
    aussehen: { groesse: 1.82 },
    gespraech: (c) => gesprEltern(c, E, 'papa'),
    radius: 2.4,
  });
  void mama; void papa;

  // Uhr benutzen
  const torOffen = { auf: st.flag('uhr_offen') };
  const oeffneTor = async (sofort = false) => {
    torOffen.auf = true;
    if (!sofort) {
      E.spieler.steuerbar = false;
      await E.schaueAuf(new THREE.Vector3(0, 4.4, UZ + 0.8), 0.8);
      for (let i = 0; i < 3; i++) { await tippen(E); A.spiel('klopfen'); await E.warte(0.25); }
      A.spiel('funken');
      E.funken(new THREE.Vector3(0, 4.6, UZ + 1), { anzahl: 80, farbe: 0xffe0a0, tempo: 1.2 });
      const start = 10 * 60 + 47;
      await E.tween(2.4, (k) => stellUhr(start + k * 12 * 60 * 2));
      A.spiel('glocke');
      await E.schaueAuf(new THREE.Vector3(0, 1.3, UZ + 0.8), 0.7);
      A.spiel('stein');
      await E.tween(2.2, (k) => { torStein.position.y = 1.25 - k * 2.55; torLicht.material.opacity = k * 0.95; goldL.intensity = k * 6; tor.children.forEach((c) => { if (c !== torStein && c !== torLicht) c.visible = k > 0.2; }); }, { glatt: false });
      ui.untertitel('', 'Wo eben noch Ziegel waren, öffnet sich ein Bogen voller warmem Licht.', 4500);
      st.dispatch({ type: 'flag', key: 'uhr_offen' });
      E.spieler.steuerbar = true;
    } else { torStein.position.y = -1.3; torLicht.material.opacity = 0.95; goldL.intensity = 6; tor.children.forEach((c) => { c.visible = c !== torStein; }); }
    stellUhr(10 * 60 + 52);
    ui.ziel('Geh durch den Bogen unter der Uhr.');
  };
  if (torOffen.auf) oeffneTor(true);
  E.interaktion({
    pos: [0, 2.6, UZ + 1.4], radius: 2.6, text: () => (st.flag('abschied') ? 'Dreimal mit dem Zauberstab an die Uhr tippen' : 'Die alte Bahnhofsuhr'),
    bedingung: () => !torOffen.auf,
    aktion: async () => {
      if (!st.flag('abschied')) { ui.untertitel('', 'Eine alte Uhr. Ihre Zeiger stehen auf dreizehn vor elf. Verabschiede dich erst von deinen Eltern.', 4500); return; }
      if (!st.s.zauberstab) { ui.untertitel('', 'Ohne Zauberstab passiert nichts.', 3000); return; }
      await oeffneTor();
    },
  });
  E.interaktion({
    pos: [0, 1.3, UZ + 1.1], radius: 1.7, text: 'Durch den Bogen gehen',
    bedingung: () => torOffen.auf && E.spieler.pos.x < VX / 2,
    aktion: async () => {
      E.spieler.steuerbar = false;
      A.spiel('wind');
      await ui.blende(true, 0.9);
      E.spieler.pos.set(VX, 0, -6); E.spieler.yaw = 0; E.spieler.pitch = 0;
      A.ambiente(['menge', 'dampf']);
      await E.warte(0.3);
      await ui.blende(false, 1.0);
      ui.titelkarte('Bahnsteig Morgenfels', 'Abfahrt elf Uhr', 2.4);
      ui.ziel('Such dir einen Platz im Akademie-Express.');
      E.spieler.steuerbar = true;
    },
  });

  // ------------------------------------------------ Verborgener Bahnsteig
  B.boden(sc, 22, 70, T.steinplatten({ hell: 52, sat: 8, hue: 30, n: 4, seed: 61 }), { pro: 3, x: VX, z: -28, rau: 0.9 });
  gleis(sc, VX + 7.5, 10, -80);
  B.quader(sc, 0.3, 0.02, 70, B.m('#c9a35a', { metall: 0.6, rau: 0.4 }), VX + 5.6, 0.011, -28, { schatten: false });
  E.box(VX + 5.9, VX + 30, -80, 20); E.box(VX - 30, VX - 7, -80, 20); E.box(VX - 30, VX + 30, 1.5, 20); E.box(VX - 30, VX + 30, -100, -64);
  // Rueckwand (Ziegel mit Bogen, durch den man kam) und Saeulengang links
  B.wand(sc, VX, 1.6, 16, 7, Math.PI, ziegelM);
  const bogenLicht = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0.6 })); bogenLicht.position.set(VX, 1.3, 1.55); bogenLicht.rotation.y = Math.PI; sc.add(bogenLicht);
  for (let z = -4; z > -64; z -= 7) {
    B.zylinder(sc, 0.25, 0.3, 6, B.m('#5a4a3a', { rau: 0.7 }), VX - 6.5, 3, z, 12);
    const l = B.kerze(sc, VX - 6.2, 2.7, z, { h: 0.02, r: 0.07 }); l.userData.flamme.scale.set(0.12, 0.2, 1); kerzen.push(l);
  }
  const dachG = new THREE.Mesh(new THREE.BoxGeometry(7, 0.25, 66), B.m('#7a5a3a', { rau: 0.8 })); dachG.position.set(VX - 4, 6.1, -30); dachG.castShadow = true; sc.add(dachG);
  const schildB = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.0), new THREE.MeshStandardMaterial({ map: T.schild('Bahnsteig Morgenfels', { breite: 512, hoehe: 108, unter: 'Akademie-Express · Abfahrt 11 Uhr' }) }));
  schildB.position.set(VX, 4.6, -10); sc.add(schildB);
  // Der Zug
  const lok = dampflok(); lok.gruppe.position.set(VX + 7.5, 0.1, -60); sc.add(lok.gruppe);
  const wagenZ = [-45.5, -30.8, -16.1];
  wagenZ.forEach((z, i) => { const w = wagen({ seed: 30 + i }); w.position.set(VX + 7.5, 0.1, z); sc.add(w); });
  const schlotWelt = lok.schlot.clone().add(lok.gruppe.position);
  const rauch = dampf(sc, schlotWelt, { anzahl: 46, tempo: 1.6, groesse: 1.6, wind: new THREE.Vector3(-0.4, 0, 0.9) });
  const zisch = dampf(sc, new THREE.Vector3(VX + 6.2, 0.6, -57), { anzahl: 18, tempo: 0.8, groesse: 1.0, wind: new THREE.Vector3(-0.8, 0, 0), dichte: 0.6 });
  // Schueler, Eltern, Schaffner
  const kinder = [];
  const plaetze = [[VX + 3, -14, 1.2], [VX + 2.4, -20, -2], [VX - 1, -26, 0.4], [VX + 4.2, -34, 1.6], [VX + 1, -40, 2.4], [VX - 2, -47, -0.8]];
  plaetze.forEach(([x, z, ry], i) => { const k = mensch({ kind: true, seed: 40 + i * 5, robe: '#1e1e26' }); k.root.position.set(x, 0, z); k.root.rotation.y = ry; sc.add(k.root); kinder.push(k); });
  for (const [x, z, ry, w] of [[VX + 3.6, -15.2, -2, true], [VX - 0.2, -27, 2.8, false], [VX + 2, -41, 0.6, true]]) { const m = mensch({ ohneUmhang: true, weiblich: w, seed: x + z }); m.root.position.set(x, 0, z); m.root.rotation.y = ry; sc.add(m.root); kinder.push(m); }
  for (const [x, z, ry, kind] of [[VX - 2.5, -51, 0.5, true], [VX - 1.6, -51.6, 2.8, true], [VX + 1.5, -55, -0.6, false], [VX + 2.2, -54.2, 2.4, true], [VX - 0.5, -58, 0.2, true]]) {
    const m = kind ? mensch({ kind: true, seed: Math.round(x * 7 - z), robe: '#1e1e26' }) : mensch({ ohneUmhang: true, seed: 77 }); m.root.position.set(x, 0, z); m.root.rotation.y = ry; sc.add(m.root); kinder.push(m);
  }
  const clara = npc(E, {
    id: 'clara', name: 'Clara Wendt', rolle: 'Erstklässlerin', beschreibung: 'Clara',
    pos: [VX + 4.6, -30.3], ry: -1.2, avatar: 'mh',
    av: { groesse: 1.42, umhang: { farbe: '#1e1e26', akzent: '#5a5a66' }, aussehen: claraAussehen() },
    gespraech: (c) => gesprClara(c, E),
    radius: 2.4,
  });
  void clara;
  const schaffner = npc(E, {
    id: 'schaffner', name: 'Schaffner Pfiff', rolle: 'Schaffner des Akademie-Express', beschreibung: 'der Schaffner',
    pos: [VX + 5, -22], ry: -1.5, avatar: 'm20', av: { umhang: { farbe: '#3a1414', akzent: '#c9a35a' }, hut: '#2a0e0e' },
    aussehen: { groesse: 1.74 },
    gespraech: async (c) => {
      if (c.erstes) { await c.sag('Fahrkarte brauchst du keine, der Zug weiß, wer mitfahren darf. Wer nicht darf, findet die Türen einfach nicht.'); c.vorgestellt(); }
      await c.sag('Einsteigen, bitte! Freie Abteile gibt es im mittleren Wagen. Und nicht den Kopf aus dem Fenster strecken, die Tunnel sind eng.', ['Danke!']);
    },
    radius: 2.2,
  });
  void schaffner;
  E.interaktion({
    pos: [VX + 6.1, 1.6, -30.8 + 6.4], radius: 2.2, text: 'In den Akademie-Express einsteigen',
    aktion: async () => {
      E.spieler.steuerbar = false;
      A.spiel('tuer');
      st.dispatch({ type: 'tagebuch', einmal: 'bahnhof', datum: st.datumText(), titel: 'Der erste September', text: 'Am Bahnhof Kreuzhafen habe ich mich von Mama und Papa verabschiedet. Unter der alten Uhr zwischen Gleis 4 und 5 öffnete sich ein Bogen zum Bahnsteig Morgenfels. Da stand er: der Akademie-Express.' });
      E.wechsel('zug', { titel: ['Der Akademie-Express', 'Elf Uhr. Mit einem langen Pfiff setzt sich der Zug in Bewegung.'] });
    },
  });

  E.jedenFrame((dt, t, sp) => {
    B.flackern(kerzen, t);
    for (const m of leute) updateMensch(m, dt, t, sp);
    for (const k of kinder) updateMensch(k, dt, t, sp);
    rauch.update(dt); zisch.update(dt);
    for (const r of lok.raeder) if (!r.userData.kuppel) r.rotation.x += 0;
  });

  A.musik('bahnhof');
  A.ambiente(['menge', 'bahnhof']);
  ui.hudZeigen(true);
  if (!st.flag('abschied')) ui.ziel('Verabschiede dich von Mama und Papa beim Gepäckwagen.');
  else if (!st.flag('uhr_offen')) ui.ziel('Tippe mit dem Zauberstab dreimal an die alte Uhr auf dem Mittelpfeiler.');
  const post = { belichtung: 1.05, bloom: { staerke: 0.3, radius: 0.5, schwelle: 0.9 }, ao: { radius: 0.45, staerke: 1.0 }, farbe: { saettigung: 1.05, kontrast: 1.06, waerme: 0.03, vignette: 0.25 } };
  if (opts.verborgen || st.flag('uhr_offen') && opts.vonZug) return { start: [VX, -6, 0], boden: 'stein', umgebung: 0.25, post };
  return { start: [0, -1, 0], boden: 'stein', umgebung: 0.25, post };
}

export function claraAussehen() {
  return { geschlecht: 'w', haut: '#f0d0b8', haar: '#a33b1f', frisur: 'zopf', augen: '#3f6e3a', sommersprossen: true, gesicht: 'schmal', nase: 0.8, mund: 1, statur: 0.94, pulli: '#2f5a3a' };
}

async function tippen(E) {
  const h = E.hand; if (!h) return;
  await E.tween(0.12, (k) => { h.gr.rotation.x = 0.05 + k * 0.5; h.gr.position.z = -0.38 - k * 0.08; });
  await E.tween(0.12, (k) => { h.gr.rotation.x = 0.55 - k * 0.5; h.gr.position.z = -0.46 + k * 0.08; });
}

function uhrTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(256, 256, 256, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a2018'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 230, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#2a2018'; g.font = 'bold 54px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const zahlen = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  zahlen.forEach((z, i) => { const a = i / 12 * Math.PI * 2; g.save(); g.translate(256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180); g.font = 'bold 40px Georgia'; g.fillText(z, 0, 0); g.restore(); });
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 10 : 22; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(256 + Math.sin(a) * 222, 256 - Math.cos(a) * 222); g.lineTo(256 + Math.sin(a) * (222 - l), 256 - Math.cos(a) * (222 - l)); g.stroke(); }
  g.font = 'italic 22px Georgia'; g.fillText('Kreuzhafen', 256, 330);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

async function gesprEltern(c, E, wer) {
  const { st } = c, f = st.s.figur;
  if (st.flag('abschied')) {
    await c.sag(wer === 'mama' ? 'Na los, sonst fährt der Zug ohne dich. Schreib uns, ja?' : 'Die Uhr, mein Schatz. Dreimal tippen. So stand es in der Eule.', ['Mach ich!']);
    return;
  }
  const name = f.vorname;
  await c.sag(wer === 'mama' ? `Da bist du ja, ${name}. Hast du alles? Umhänge, Kessel, Bücher … und den Zauberstab?` : `Mein großes Kind. Ich fasse es nicht, dass es schon so weit ist.`, ['Ich habe alles.', 'Ich glaube schon …'], 'freude');
  await c.sag('In der Eule von der Akademie stand, wie man auf den Bahnsteig kommt: Die alte Uhr auf dem Mittelpfeiler zwischen Gleis 4 und 5. Dreimal mit dem Zauberstab antippen.', ['Klingt verrückt.', 'Ich bin gespannt.']);
  const k = await c.sag(wer === 'mama' ? 'Versprich mir, dass du schreibst. Und dass du isst. Und dass du nicht zu spät ins Bett gehst.' : 'Wenn etwas ist, egal was, du schickst eine Eule. Und sei mutig, aber nicht leichtsinnig.', ['Versprochen. Ich hab euch lieb.', 'Ihr werdet mir fehlen.', 'Keine Sorge, ich komme klar.']);
  c.ausdruck('traurig');
  await c.sag(k === 2 ? 'Das weiß ich. Trotzdem darf ich mir Sorgen machen, das ist mein Beruf.' : 'Wir dich auch. Unendlich. Jetzt geh, bevor ich anfange zu weinen.', ['Tschüss!'], 'traurig');
  c.bez(10);
  st.dispatch({ type: 'flag', key: 'abschied' });
  st.dispatch({ type: 'tagebuch', einmal: 'abschied', datum: st.datumText(), titel: 'Abschied', text: 'Mama und Papa haben mich zum Bahnhof gebracht. Der Abschied war schwerer, als ich dachte.' });
  E.ui.ziel('Tippe mit dem Zauberstab dreimal an die alte Uhr auf dem Mittelpfeiler.');
  void ITEMS;
}

async function gesprClara(c, E) {
  const { st } = c;
  if (st.flag('clara_bahnsteig')) { await c.sag('Komm, wir suchen uns ein Abteil! Im mittleren Wagen ist noch Platz.', ['Los!'], 'freude'); return; }
  const kennt = st.figur('clara').getroffen;
  if (kennt) await c.sag(`${st.s.figur.vorname}! Du bist da! Ich hatte schon Angst, ich muss allein fahren.`, ['Ich hab es doch versprochen.', 'Hallo Clara!'], 'freude');
  else { await c.sag('Hallo! Du bist auch neu, oder? Ich bin Clara. Clara Wendt. Ich habe so ein Kribbeln im Bauch, du auch?', ['Ja, total.', 'Ein bisschen.'], 'freude'); c.vorgestellt(); }
  await c.sag('Meine Oma sagt, im Zug gibt es einen Naschwagen, und die Frau, die ihn schiebt, ist schon seit hundert Jahren dabei. Setzen wir uns zusammen?', ['Gern!', 'Klar, komm mit.'], 'freude');
  c.bez(5);
  st.dispatch({ type: 'flag', key: 'clara_bahnsteig' });
}
