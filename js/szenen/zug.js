// Teil 2, Szene 2: Fahrt im Akademie-Express. Abteil mit Clara, Naschwagen, ein vorlauter Junge,
// die Vertrauensschuelerin, Landschaft vom Mittag bis in die Nacht.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { avatar, updateAvatar } from '../avatar.js';
import { claraAussehen } from './bahnhof.js';
import { zufallsAussehen } from '../mhkind.js';

export const id = 'zug';
const V = 24; // Fahrgeschwindigkeit m/s

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#9ab8d8');
  sc.fog = new THREE.Fog('#b8c8d8', 80, 520);

  // ------------------------------------------------ Himmel in drei Stimmungen
  const himmel = [
    B.himmelKuppel(sc, T.himmel([[0, '#4a7ab8'], [0.42, '#a8c4e0'], [0.5, '#e8dcc0'], [0.53, '#7a8a6a'], [1, '#3a4a2a']], { wolken: 26, seed: 5 }), 700),
    B.himmelKuppel(sc, T.himmel([[0, '#2a2a5a'], [0.36, '#7a5a8a'], [0.46, '#e08a5a'], [0.5, '#f8c070'], [0.53, '#5a4a3a'], [1, '#2a2018']], { wolken: 14, seed: 6 }), 690),
    B.himmelKuppel(sc, T.himmel([[0, '#03050f'], [0.35, '#0a1330'], [0.48, '#1a2448'], [0.5, '#24243a'], [0.53, '#0a0a10'], [1, '#050508']], { sterne: 700, wolken: 3, seed: 7 }), 680),
  ];
  himmel.forEach((h, i) => { h.material.transparent = true; h.material.opacity = i === 0 ? 1 : 0; h.renderOrder = -3 + i; });
  const hemi = new THREE.HemisphereLight('#c8dcf0', '#4a5a3a', 0.9); sc.add(hemi);
  const sonne = new THREE.DirectionalLight('#fff0d8', 2.6); sonne.position.set(60, 50, 20); sonne.castShadow = true;
  sonne.shadow.mapSize.set(1024, 1024); Object.assign(sonne.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 140 }); sonne.shadow.bias = -0.0008;
  sc.add(sonne, sonne.target);

  // ------------------------------------------------ Landschaft, die vorbeizieht
  const welt = new THREE.Group(); sc.add(welt);
  const hoehe = (x, z, seed) => {
    const ax = Math.abs(x);
    const k = Math.min(1, Math.max(0, (ax - 18) / 160)), flach = k * k * (3 - 2 * k);
    const h = Math.sin(x * 0.012 + seed) * 16 + Math.sin(z * 0.017 + seed * 2) * 12 + Math.sin((x + z) * 0.031) * 5;
    const nah = Math.sin(x * 0.09 + z * 0.06 + seed) * 0.6 + Math.sin(z * 0.11) * 0.4;
    return (h + 14) * flach + nah * Math.min(1, ax / 20) - 1.2;
  };
  const KACHEL = 360, N = 3;
  const wiese = B.texMat(T.steinplatten({ hell: 38, sat: 35, hue: 95, n: 1, seed: 71 }), { rau: 1, rx: 40, ry: 40 });
  const kacheln = [];
  for (let k = 0; k < N; k++) {
    const seed = k * 1.7 + 0.4;
    const geo = new THREE.PlaneGeometry(900, KACHEL, 90, 36); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, farben = [];
    const see = k === 1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let y = hoehe(x, z, seed);
      if (see && x > 30 && x < 260 && Math.abs(z) < 150) y = Math.min(y, -2 - (1 - Math.abs(z) / 150) * 4);
      p.setY(i, y);
      const c = new THREE.Color().setHSL(0.25 + Math.sin(x * 0.01 + z * 0.02) * 0.04, 0.42, 0.24 + Math.min(0.12, Math.max(0, y) * 0.004));
      farben.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
    geo.computeVertexNormals();
    const m = wiese.clone(); m.vertexColors = true;
    const me = new THREE.Mesh(geo, m); me.receiveShadow = false;
    const g = new THREE.Group(); g.add(me);
    if (see) {
      const wasser = new THREE.Mesh(new THREE.PlaneGeometry(240, 300), new THREE.MeshStandardMaterial({ color: '#3a5a7a', roughness: 0.08, metalness: 0.3 }));
      wasser.rotation.x = -Math.PI / 2; wasser.position.set(145, -2.6, 0); g.add(wasser);
    }
    // Baeume
    const n = 520;
    const stamm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 5), B.m('#4a3424', { rau: 1 }), n);
    const krone = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 7, 7), B.m('#2a4a2a', { rau: 1 }), n);
    const d = new THREE.Object3D(); let r = k * 977 + 13; const zf = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    let j = 0;
    for (let i = 0; i < n * 3 && j < n; i++) {
      const x = (zf() - 0.5) * 2 * 440, z = (zf() - 0.5) * KACHEL;
      if (Math.abs(x) < 14) continue;
      const y = hoehe(x, z, seed);
      if (see && x > 30 && x < 260 && Math.abs(z) < 150) continue;
      const s = 0.7 + zf() * 0.9;
      d.position.set(x, y + 1.4 * s, z); d.scale.setScalar(s); d.rotation.y = zf() * 6; d.updateMatrix(); stamm.setMatrixAt(j, d.matrix);
      d.position.y = y + 5.4 * s; d.updateMatrix(); krone.setMatrixAt(j, d.matrix);
      krone.setColorAt(j, new THREE.Color().setHSL(0.26 + zf() * 0.08, 0.4, 0.16 + zf() * 0.1));
      j++;
    }
    stamm.count = krone.count = j; g.add(stamm, krone);
    g.position.z = -KACHEL * k + KACHEL; welt.add(g); kacheln.push(g);
  }
  // Telegrafenmasten nah am Gleis
  const masten = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Group();
    const pf = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 7, 6), B.m('#3a2a1a')); pf.position.y = 3.5; m.add(pf);
    const q = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), B.m('#3a2a1a')); q.position.y = 6.6; m.add(q);
    m.position.set(7.5, -0.6, -i * 45); welt.add(m); masten.push(m);
  }
  // Ferne Berge (bewegen sich kaum)
  const berge = new THREE.Group(); sc.add(berge);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r = 480 + (i % 3) * 30;
    const b = new THREE.Mesh(new THREE.ConeGeometry(60 + (i * 37) % 50, 90 + (i * 53) % 90, 6), B.m('#5a6a7a', { rau: 1 }));
    b.position.set(Math.cos(a) * r, 20, Math.sin(a) * r); berge.add(b);
  }
  // Bahndamm unter dem Zug
  const damm = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 2000), B.texMat(T.pflaster({ grau: 40, seed: 3 }), { rx: 4, ry: 600, rau: 1 })); damm.position.set(0, -1.1, 0); sc.add(damm);

  // ------------------------------------------------ Das Abteil
  const holzM = B.texMat(T.holz({ farbe: [22, 45, 28], dielen: 8, seed: 5 }), { rau: 0.5, rx: 2, ry: 1 });
  const samt = B.texMat(T.stoff({ farbe: '#6a1a22', muster: 'rauten', seed: 4 }), { rau: 0.95, rx: 3, ry: 2 });
  const abteil = new THREE.Group(); sc.add(abteil);
  const X0 = -1.05, X1 = 1.35, Z0 = -1.2, Z1 = 1.2, HH = 2.45;
  const wandM = holzM;
  B.boden(abteil, X1 - X0, Z1 - Z0, T.holz({ farbe: [20, 35, 22], dielen: 6, seed: 9 }), { pro: 1, x: (X0 + X1) / 2, z: 0, rau: 0.7 });
  B.decke(abteil, X1 - X0, Z1 - Z0, HH, B.m('#e8dcc4', { rau: 0.9 }), { x: (X0 + X1) / 2, z: 0 });
  B.wand(abteil, (X0 + X1) / 2, Z0, X1 - X0, HH, 0, wandM); B.wand(abteil, (X0 + X1) / 2, Z1, X1 - X0, HH, Math.PI, wandM);
  // Fensterwand mit grossem Fenster
  B.wandMitLoch(abteil, X1, 0, Z1 - Z0, HH, -Math.PI / 2, wandM, { x: 0, unten: 0.82, oben: 2.0, breite: 1.7 });
  const rahmenM = B.m('#3a2416', { rau: 0.5 });
  B.quader(abteil, 0.08, 0.06, 1.8, rahmenM, X1 - 0.02, 0.82, 0); B.quader(abteil, 0.08, 0.06, 1.8, rahmenM, X1 - 0.02, 2.0, 0);
  const tischchen = B.quader(abteil, 0.42, 0.04, 0.7, holzM, X1 - 0.24, 0.72, 0);
  void tischchen;
  // Tuerwand zum Gang (Glas in der Tuer)
  B.wandMitLoch(abteil, X0, 0, Z1 - Z0, HH, Math.PI / 2, wandM, { x: 0.15, unten: 0, oben: 2.05, breite: 0.85 });
  const tuer = new THREE.Group(); tuer.position.set(X0 - 0.03, 0, 0.15); abteil.add(tuer);
  B.quader(tuer, 0.04, 2.05, 0.86, holzM, 0, 1.03, 0);
  const tuerGlas = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.0), new THREE.MeshStandardMaterial({ color: '#a8c0c8', transparent: true, opacity: 0.25, roughness: 0.05 })); tuerGlas.position.set(0.03, 1.45, 0); tuerGlas.rotation.y = Math.PI / 2; tuer.add(tuerGlas);
  const gang = new THREE.Mesh(new THREE.BoxGeometry(1.2, HH, 6), B.m('#5a3a24', { rau: 0.7 })); gang.material.side = THREE.BackSide; gang.position.set(X0 - 0.65, HH / 2, 0); abteil.add(gang);
  const gangL = new THREE.PointLight('#ffd8a0', 2, 4, 1.5); gangL.position.set(X0 - 0.6, 2.1, 0); abteil.add(gangL);
  // Baenke
  for (const s of [-1, 1]) {
    const z = s * 0.88;
    B.quader(abteil, X1 - X0 - 0.1, 0.45, 0.6, samt, (X0 + X1) / 2, 0.22, z);
    B.quader(abteil, X1 - X0 - 0.1, 0.75, 0.14, samt, (X0 + X1) / 2, 0.82, z + s * 0.27);
    B.quader(abteil, X1 - X0, 0.04, 0.42, B.m('#8a7a5a', { metall: 0.8, rau: 0.35 }), (X0 + X1) / 2, 1.95, z + s * 0.12);
  }
  // Gepaeck im Netz
  const koffer = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.4), B.m('#6a3a1a', { rau: 0.6 })); koffer.position.set(0.3, 2.13, 1.0); abteil.add(koffer);
  const koffer2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.4), B.m('#2a3a5a', { rau: 0.6 })); koffer2.position.set(0.1, 2.13, -1.0); abteil.add(koffer2);
  // Lampe
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), B.m('#fff0c8', { emissive: '#ffd890', ei: 0.5 })); lampe.position.set(0.15, HH - 0.12, 0); abteil.add(lampe);
  const lampL = new THREE.PointLight('#ffd8a0', 1.2, 6, 1.4); lampL.position.set(0.15, HH - 0.3, 0); abteil.add(lampL);
  abteil.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // ------------------------------------------------ Figuren
  if (st.s.uhr.tag < 243) st.dispatch({ type: 'zeit', tag: 243, minuten: 11 * 60 + 5 });
  else st.dispatch({ type: 'zeit', minuten: 11 * 60 + 5 });
  const sp = E.spieler;
  sp.pos.set(0.55, 0, 0.62); sp.sitzt = true; sp.yaw = -0.35; sp.pitch = -0.05; sp.blickFrei = true;
  sp.yawGrenze = [-2.3, 1.2]; sp.pitchGrenze = [-1.1, 0.8];
  const clara = npc(E, {
    id: 'clara', name: 'Clara Wendt', rolle: 'Erstklässlerin', beschreibung: 'Clara',
    pos: [0.5, -0.86], y: 0, ry: 0, pose: 'sitzen', avatar: 'mh',
    av: { sitzt: true, groesse: 1.42, umhang: { farbe: '#1e1e26', akzent: '#5a5a66' }, aussehen: claraAussehen() },
    gespraech: (c) => gesprClara(c, E, ablauf),
    radius: 2.2,
  });
  clara.root.visible = false;
  const ablauf = { schritt: 0, clara, warte: 0 };
  ablauf.claraDa = () => { clara.root.visible = true; };

  // Tageszeit: 0 Mittag, 1 Abend, 2 Nacht (weiche Uebergaenge)
  let tz = 0, tzZiel = 0;
  const lichtStufen = [
    { sonne: ['#fff0d8', 2.6], hemi: ['#c8dcf0', '#4a5a3a', 0.9], nebel: '#b8c8d8', lampe: 1.2 },
    { sonne: ['#ffa860', 1.8], hemi: ['#b89098', '#3a2a2a', 0.55], nebel: '#c89880', lampe: 3.2 },
    { sonne: ['#8090c0', 0.35], hemi: ['#3a4a6a', '#0a0a10', 0.18], nebel: '#0a0c18', lampe: 5.5 },
  ];
  const ca = new THREE.Color(), cb = new THREE.Color();
  const setzeTageszeit = (x) => {
    const i = Math.min(1, Math.floor(x)), f = Math.min(1, x - i);
    const a = lichtStufen[i], b = lichtStufen[Math.min(2, i + 1)];
    sonne.color.copy(ca.set(a.sonne[0]).lerp(cb.set(b.sonne[0]), f)); sonne.intensity = a.sonne[1] + (b.sonne[1] - a.sonne[1]) * f;
    hemi.color.copy(ca.set(a.hemi[0]).lerp(cb.set(b.hemi[0]), f)); hemi.groundColor.copy(ca.set(a.hemi[1]).lerp(cb.set(b.hemi[1]), f)); hemi.intensity = a.hemi[2] + (b.hemi[2] - a.hemi[2]) * f;
    sc.fog.color.copy(ca.set(a.nebel).lerp(cb.set(b.nebel), f)); sc.background.copy(sc.fog.color);
    lampL.intensity = a.lampe + (b.lampe - a.lampe) * f; lampe.material.emissiveIntensity = 0.5 + x * 0.8;
    himmel[0].material.opacity = Math.max(0, 1 - x); himmel[1].material.opacity = x <= 1 ? x : Math.max(0, 2 - x); himmel[2].material.opacity = Math.max(0, x - 1);
    sonne.position.set(60 - x * 20, 50 - x * 22, 20 + x * 30);
    for (const g of kacheln) g.children[0].material.color.setScalar(1 - x * 0.38);
  };
  ablauf.tageszeit = (z) => { tzZiel = z; };

  // ------------------------------------------------ Bewegung
  let v = 0, vZiel = V, weg = 0, rattern = 0;
  ablauf.tempo = (x) => { vZiel = x; };
  E.jedenFrame((dt, t, spPos) => {
    v += (vZiel - v) * Math.min(1, dt * 0.25);
    const s = v * dt; weg += s;
    for (const g of kacheln) { g.position.z += s; if (g.position.z > KACHEL * 1.5) g.position.z -= KACHEL * N; }
    for (const m of masten) { m.position.z += s; if (m.position.z > 40) m.position.z -= 360; }
    berge.rotation.y += s * 0.00002;
    tz += (tzZiel - tz) * Math.min(1, dt * 0.08); setzeTageszeit(tz);
    // Schaukeln des Wagens
    const amp = Math.min(1, v / V);
    abteil.position.y = Math.sin(t * 9.1) * 0.006 * amp + Math.sin(t * 2.3) * 0.004 * amp;
    abteil.rotation.z = Math.sin(t * 1.7) * 0.004 * amp;
    E.camera.position.y += abteil.position.y; E.camera.rotation.z += abteil.rotation.z * 0.6;
    // Schienenstoesse
    rattern += s;
    if (rattern > 18 && v > 2) { rattern = 0; A.spiel('schienenstoss', { vol: Math.min(1, v / V) }); }
    for (const f of figuren) if (f !== clara) updateAvatar(f, dt, t, spPos);
  });
  const figuren = [];
  ablauf.figur = (id, opts) => { const f = avatar(id, opts); abteil.add(f.root); figuren.push(f); return f; };

  A.musik('zug');
  A.ambiente(['zug']);
  ui.hudZeigen(true);
  ui.ziel(null);
  const hand = E.hand; if (hand) hand.gr.visible = false;
  fahrt(E, ablauf).catch((e) => { console.error(e); notausgang(E); });
  return { steuerbar: true, boden: 'holz', umgebung: 0.2, post: { belichtung: 1.05, bloom: { staerke: 0.45, radius: 0.55, schwelle: 0.8 }, ao: { radius: 0.35, staerke: 0.9 }, farbe: { saettigung: 1.05, kontrast: 1.06, waerme: 0.05, vignette: 0.3 } } };
}

function notausgang(E) { E.ui.toast('Weiter geht es am See.'); E.wechsel('see', {}); }

// Wartet, bis kein Dialog offen ist
async function frei(E) { while (E.ui.offen()) await E.warte(0.3); }
function sag(E, fig, name, text, opts = ['Weiter'], ausdruck = null, rolle = '') {
  if (fig && ausdruck) fig.ausdruck = ausdruck;
  return E.ui.sag(name, text, opts, { figur: fig, rolle });
}

async function fahrt(E, ab) {
  const st = E.store, ui = E.ui, A = E.audio, f = st.s.figur;
  A.spiel('pfiff');
  await ui.blende(false, 1.5);
  if (!st.flag('zug_hinweis')) { ui.toast('Du sitzt im Abteil. Sieh dich mit der Maus um, mit E sprichst du jemanden an.', 5500); st.dispatch({ type: 'flag', key: 'zug_hinweis' }); }
  await E.warte(5);
  // Clara kommt herein
  A.spiel('tuer');
  ab.claraDa();
  ab.clara.blickZiel = E.augenPos(new THREE.Vector3());
  if (st.flag('clara_bahnsteig')) await sag(E, ab.clara, 'Clara', 'Puh, geschafft! Ich habe meinen Koffer fast nicht ins Netz bekommen. Darf ich ans Fenster?', ['Klar, setz dich.'], 'freude');
  else await sag(E, ab.clara, 'Clara', st.figur('clara').getroffen ? `${f.vorname}! Hier bist du! Ist der Platz noch frei?` : 'Entschuldigung, ist hier noch frei? Alle anderen Abteile sind voll. Ich bin Clara.', ['Setz dich ruhig.', 'Klar, komm rein.'], 'freude');
  if (!st.figur('clara').getroffen) st.dispatch({ type: 'treffen', id: 'clara', name: 'Clara Wendt', rolle: 'Erstklässlerin' });
  const k = await sag(E, ab.clara, 'Clara', 'Weißt du schon, in welches Haus du willst? Hirschhorn, Fuchsfeuer, Eulenlicht oder Bärenherz? Meine ganze Familie war in Bärenherz.', ['Hirschhorn klingt mutig.', 'Eulenlicht, wegen der Bibliothek.', 'Fuchsfeuer. Ich will es weit bringen.', 'Bärenherz, wenn du auch dort bist.'], 'neutral');
  st.dispatch({ type: 'merken', id: 'clara', key: 'wunschhaus', wert: ['hirschhorn', 'eulenlicht', 'fuchsfeuer', 'baerenherz'][k] });
  st.dispatch({ type: 'traits', w: [{ mut: 1 }, { wissbegierde: 1 }, { ehrgeiz: 1 }, { loyalitaet: 1 }][k] });
  if (k === 3) st.dispatch({ type: 'beziehung', id: 'clara', delta: 6 });
  await sag(E, ab.clara, 'Clara', 'Angeblich entscheidet das Feuer im Herzstein. Man legt die Hand darauf, und es zeigt, wohin man gehört. Hoffentlich tut es nicht weh.', ['Bestimmt nicht.', 'Jetzt bin ich nervös.'], 'staunen');
  ab.clara.ausdruck = 'neutral'; ab.clara.blickZiel = null;
  await E.warte(14);
  ab.tageszeit(0.5);
  // Naschwagen
  await frei(E);
  A.spiel('glocke');
  const kandis = ab.figur('f15', { groesse: 1.6 }); kandis.root.position.set(-1.55, 0, 0.1); kandis.root.rotation.y = Math.PI / 2;
  const wagen = new THREE.Group(); wagen.position.set(-1.55, 0, -0.75); E.scene.add(wagen);
  B.quader(wagen, 0.6, 0.9, 0.9, B.m('#6a3a2a', { rau: 0.6 }), 0, 0.5, 0);
  for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), B.m(['#c83a3a', '#e8c040', '#5aa0d0', '#e8e8e8', '#8a4aa0'][i % 5], { rau: 0.5 })); b.position.set((i % 3 - 1) * 0.16, 1.0, (Math.floor(i / 3) - 1.5) * 0.2); wagen.add(b); }
  kandis.blickZiel = E.augenPos(new THREE.Vector3());
  const naschen = await sag(E, kandis, 'Frau Kandis', 'Etwas vom Wagen, ihr Lieben? Sternäpfel, Flüsterlakritz, Wolkenbaiser … für die lange Fahrt braucht man Nervennahrung.', ['Ja, gern! Was gibt es denn?', 'Nein danke.'], 'freude', 'Naschwagen');
  if (naschen === 0) {
    E.entsperren();
    await ui.laden('naschwagen', { inhaber: kandis });
    const gekauft = ['sternapfel', 'fluesterlakritz', 'wolkenbaiser', 'honigtoffee', 'feuerbonbon', 'kakaoflasche'].filter((i) => st.anzahl(i));
    if (gekauft.length) {
      const teilen = await sag(E, ab.clara, 'Clara', 'Oh, was hast du dir geholt? Das sieht toll aus!', ['Willst du was abhaben?', 'Das ist meins.'], 'freude');
      if (teilen === 0) { st.dispatch({ type: 'beziehung', id: 'clara', delta: 8 }); st.dispatch({ type: 'traits', w: { hilfsbereitschaft: 1 } }); if (st.anzahl('feuerbonbon')) { A.spiel('knall'); await sag(E, ab.clara, 'Clara', 'Hihi, mir kommt Rauch aus der Nase! Danke, das ist das Beste, was ich je gegessen habe.', ['Gern geschehen!'], 'freude'); } else await sag(E, ab.clara, 'Clara', 'Danke! Du bist echt nett.', ['Gern geschehen!'], 'freude'); }
      else await sag(E, ab.clara, 'Clara', 'Schon gut. Ich habe ja noch Brote von meiner Oma.', ['Weiter'], 'traurig');
    }
  } else await sag(E, kandis, 'Frau Kandis', 'Dann vielleicht auf der nächsten Fahrt. Ich bin immer da.', ['Danke!'], 'neutral', 'Naschwagen');
  kandis.weg = [{ x: -1.55, z: 3 }]; kandis.tempo = 1; E.tween(2.5, (q) => { wagen.position.z = -0.75 + q * 4; });
  ab.clara.ausdruck = 'neutral';
  await E.warte(12);
  ab.tageszeit(1);
  // Theo
  await frei(E);
  A.spiel('tuer');
  const theoAuss = zufallsAussehen(77, { geschlecht: 'm', haar: '#e2c88e', frisur: 'seitenscheitel', haut: '#f6dcc6', augen: '#7aa3c4', gesicht: 'schmal', brille: false, sommersprossen: false, pulli: '#24406b', statur: 1 });
  const theo = ab.figur('mh', { groesse: 1.47, aussehen: theoAuss });
  theo.root.position.set(-1.6, 0, 0.15); theo.root.rotation.y = Math.PI / 2;
  await E.warte(0.6);
  theo.blickZiel = E.augenPos(new THREE.Vector3());
  await sag(E, theo, 'Ein blonder Junge', 'Na? Noch zwei Neue. Theo Falkenrath. Ja, *die* Falkenraths. Mein Großvater hat den Flügel mit der Sternwarte gestiftet.', ['Freut mich, Theo.', 'Und?'], 'skeptisch');
  st.dispatch({ type: 'treffen', id: 'theo', name: 'Theo Falkenrath', rolle: 'Erstklässler' });
  const tk = await sag(E, theo, 'Theo', `Ich komme natürlich nach Fuchsfeuer, wie alle in meiner Familie. Und du, Rothaarige? Bärenherz, nehme ich an. Da landen die, die sonst keiner will.`, ['Lass Clara in Ruhe.', 'Bärenherz klingt doch gut.', 'Fuchsfeuer? Erzähl mehr.'], 'skeptisch');
  if (tk === 0) {
    st.dispatch({ type: 'traits', w: { mut: 2, loyalitaet: 1 } }); st.dispatch({ type: 'beziehung', id: 'clara', delta: 10 }); st.dispatch({ type: 'beziehung', id: 'theo', delta: -5 });
    await sag(E, theo, 'Theo', 'Uh, eine Beschützerin. Oder ein Beschützer. Wir sehen uns bei der Einteilung.', ['Bis dann.'], 'skeptisch');
    await sag(E, ab.clara, 'Clara', 'Danke. Das hätte ich mich nie getraut.', ['Dafür sind Freunde da.'], 'freude');
  } else if (tk === 1) {
    st.dispatch({ type: 'traits', w: { hilfsbereitschaft: 1, loyalitaet: 1 } }); st.dispatch({ type: 'beziehung', id: 'clara', delta: 4 });
    await sag(E, theo, 'Theo', 'Wie ihr meint. Ich such mir ein Abteil mit mehr Niveau.', ['Viel Glück.'], 'skeptisch');
  } else {
    st.dispatch({ type: 'traits', w: { ehrgeiz: 2 } }); st.dispatch({ type: 'beziehung', id: 'theo', delta: 6 }); st.dispatch({ type: 'beziehung', id: 'clara', delta: -3 });
    await sag(E, theo, 'Theo', 'Endlich mal jemand mit Verstand. Fuchsfeuer hat die besten Zimmer, den besten Blick und die besten Leute. Vielleicht sehen wir uns da.', ['Vielleicht.'], 'freude');
  }
  theo.weg = [{ x: -1.6, z: 3 }]; theo.tempo = 1.2;
  ab.clara.ausdruck = 'neutral';
  await E.warte(14);
  ab.tageszeit(1.6);
  // Vertrauensschuelerin
  await frei(E);
  A.spiel('tuer');
  const hanna = ab.figur('mh', { groesse: 1.66, umhang: { farbe: '#2a4a7a', akzent: '#c9a35a' }, aussehen: zufallsAussehen(5, { geschlecht: 'w', haar: '#3b2516', frisur: 'pferdeschwanz', haut: '#dcae8a', augen: '#5a3b22', brille: true }) });
  hanna.root.position.set(-1.6, 0, 0.15); hanna.root.rotation.y = Math.PI / 2;
  await E.warte(0.5);
  hanna.blickZiel = E.augenPos(new THREE.Vector3());
  await sag(E, hanna, 'Ein älteres Mädchen', 'Hallo ihr zwei. Hanna Lindqvist, Vertrauensschülerin von Eulenlicht. In einer halben Stunde sind wir in Seewinkel. Zieht bitte eure Umhänge an.', ['Machen wir.'], 'freude', 'Vertrauensschülerin');
  st.dispatch({ type: 'treffen', id: 'hanna', name: 'Hanna Lindqvist', rolle: 'Vertrauensschülerin, Eulenlicht' });
  await sag(E, hanna, 'Hanna', 'Das Gepäck bleibt im Zug, das wird hochgebracht. Und keine Sorge wegen der Einteilung. Jeder kommt dorthin, wo er hingehört.', ['Danke, Hanna.'], 'freude', 'Vertrauensschülerin');
  hanna.weg = [{ x: -1.6, z: 3 }];
  await ui.aktionsknopf('Umhang anziehen');
  await ui.blende(true, 0.6); A.spiel('papier'); await E.warte(0.6);
  await ui.blende(false, 0.6);
  st.dispatch({ type: 'flag', key: 'umhang_an' });
  ab.tageszeit(2);
  await E.warte(10);
  await sag(E, ab.clara, 'Clara', 'Schau mal aus dem Fenster! Da vorne auf dem Felsen, siehst du die vielen Lichter? Das muss Morgenfels sein!', ['Wahnsinn …'], 'staunen');
  await E.warte(5);
  // Ankunft
  ab.tempo(0);
  A.spiel('pfiff');
  ui.untertitel('', 'Mit einem langen Zischen hält der Zug. Draußen ruft eine tiefe Stimme: „Erstklässler! Erstklässler hierher!“', 5000);
  await E.warte(6);
  st.dispatch({ type: 'zeit', tag: 243, minuten: 19 * 60 + 30 });
  st.dispatch({ type: 'tagebuch', einmal: 'zug', datum: st.datumText(), titel: 'Im Akademie-Express', text: 'Die Fahrt hat den ganzen Tag gedauert. Clara saß mit mir im Abteil. Ein Junge namens Theo Falkenrath hat angegeben, und Hanna, eine Vertrauensschülerin, hat uns gesagt, dass jeder dorthin kommt, wo er hingehört.' });
  await ui.aktionsknopf('Aussteigen');
  E.wechsel('see', { titel: ['Seewinkel', 'Am Ufer des Morgensees, kurz nach Sonnenuntergang.'] });
}

async function gesprClara(c, E) {
  const zeilen = [
    'Ich habe in „Die Akademie von Morgenfels: eine Geschichte“ gelesen, dass die Treppen im Nordturm manchmal ihre Meinung ändern.',
    'Was meinst du, ob es da Hausaufgaben am ersten Tag gibt?',
    'Meine Oma hat gesagt, ich soll mich nicht vor der Rektorin fürchten. Sie ist streng, aber gerecht.',
    'Ich vermisse jetzt schon meinen Hund. Aber Hunde dürfen leider nicht mit.',
  ];
  const n = (c.f.merk.zugGespraech || 0);
  await c.sag(zeilen[n % zeilen.length], ['Hm, spannend.', 'Erzähl mehr!'], 'neutral');
  c.merk('zugGespraech', n + 1);
}
