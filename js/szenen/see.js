// Teil 2, Szene 3: Ankunft in Seewinkel bei Nacht. Die Faehrfrau fuehrt die Erstklaessler zum Steg,
// mit Booten geht es ueber den Morgensee zum Schloss auf dem Felsen.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { mensch, updateMensch } from '../mensch.js';
import { wagen, dampflok, gleis, nachthimmel, schloss, dampf } from '../reise.js';
import { claraAussehen } from './bahnhof.js';

export const id = 'see';
const SCHLOSS = new THREE.Vector3(0, 0, -330);

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#05070f');
  sc.fog = new THREE.FogExp2('#0a1020', 0.0055);
  nachthimmel(sc, { r: 600 });
  sc.add(new THREE.HemisphereLight('#3a4a70', '#05060a', 0.35));
  const mond = new THREE.DirectionalLight('#9ab0e0', 0.9); mond.position.set(-60, 80, -120); mond.castShadow = true;
  mond.shadow.mapSize.set(1024, 1024); Object.assign(mond.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 260 }); sc.add(mond, mond.target);

  // ------------------------------------------------ Ufer, Bahnsteig, Weg
  const erdeM = B.texMat(T.fels({ seed: 21, farbe: [90, 18, 14] }), { rau: 1, rx: 30, ry: 30 });
  const ufer = new THREE.Mesh(new THREE.PlaneGeometry(220, 120, 60, 30), erdeM); ufer.rotation.x = -Math.PI / 2;
  const up = ufer.geometry.attributes.position;
  const OBEN = 1.8;
  const hoehe = (x, z) => {
    let h = Math.max(-1.5, Math.min(OBEN, (z + 30) * 0.06));
    const ax = Math.abs(x - 1);
    if (z > -25 && ax > 6) h += Math.sin(x * 0.08 + z * 0.05) * 0.5 * Math.min(1, (ax - 6) / 6);
    h += Math.max(0, ax - 18) * 0.14;
    return h;
  };
  for (let i = 0; i < up.count; i++) {
    const x = up.getX(i), z = -up.getY(i) - 10;
    up.setZ(i, hoehe(x, z) - 0.03);
  }
  ufer.geometry.computeVertexNormals(); ufer.position.z = -10; ufer.receiveShadow = true; sc.add(ufer);
  const oben = new THREE.Group(); oben.position.y = OBEN; sc.add(oben);
  // Bahnsteig
  B.boden(oben, 8, 40, T.steinplatten({ hell: 40, sat: 6, hue: 30, n: 3, seed: 81 }), { pro: 2.5, x: 1, z: 20, y: 0.02 });
  const zugX = 7;
  gleis(oben, zugX, 42, 0);
  const lok = dampflok(); lok.gruppe.position.set(zugX, 0.1, 6); oben.add(lok.gruppe);
  for (let i = 0; i < 2; i++) { const w = wagen({ seed: 50 + i }); w.position.set(zugX, 0.1, 20.5 + i * 14.7); oben.add(w); }
  const rauch = dampf(sc, lok.schlot.clone().add(lok.gruppe.position).add(new THREE.Vector3(0, OBEN, 0)), { anzahl: 24, tempo: 0.7, groesse: 1.3, dichte: 0.5, wind: new THREE.Vector3(0.3, 0, 0.3) });
  E.box(5.2, 30, -2, 45); E.box(-30, -5, -40, 45); E.box(-30, 30, 38, 45); E.box(5.2, 30, -40, -2);
  // Laternen am Weg
  const lampen = [];
  for (let z = 18; z > -40; z -= 7) {
    const x = (Math.floor(z / 7) % 2 ? -3 : 3);
    B.zylinder(sc, 0.05, 0.07, 2.4, B.m('#1a1a1a', { metall: 0.7 }), x, hoehe(x, z) + 1.2, z, 6);
    const k = B.kerze(sc, x, hoehe(x, z) + 2.45, z, { h: 0.02, r: 0.08 }); k.userData.flamme.scale.set(0.14, 0.22, 1); k.userData.glow.scale.setScalar(1.1); lampen.push(k);
    if (Math.round(z) % 14 === 4) { const l = new THREE.PointLight('#ffb860', 7, 14, 1.5); l.position.set(x, hoehe(x, z) + 2.5, z); sc.add(l); }
  }
  // Baeume als Silhouetten
  const n = 160;
  const kr = new THREE.InstancedMesh(new THREE.ConeGeometry(2, 7, 6), B.m('#0c140e', { rau: 1 }), n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    let x = (Math.random() - 0.5) * 200, z = 30 - Math.random() * 70;
    if (Math.abs(x) < 12) x += Math.sign(x || 1) * 14;
    d.position.set(x, hoehe(x, z) + 3.5, z); d.scale.setScalar(0.7 + Math.random() * 0.9); d.updateMatrix(); kr.setMatrixAt(i, d.matrix);
  }
  sc.add(kr);

  // ------------------------------------------------ See und Steg
  const see = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshStandardMaterial({ color: '#081222', roughness: 0.3, metalness: 0.1, envMapIntensity: 0.1 }));
  see.rotation.x = -Math.PI / 2; see.position.set(0, 0.0, -400); sc.add(see);
  const holzM = B.texMat(T.holz({ farbe: [24, 30, 22], dielen: 4, seed: 9 }), { rau: 0.85, rx: 1, ry: 4 });
  B.quader(sc, 3, 0.15, 22, holzM, 0, 0.35, -46);
  for (let z = -36; z > -58; z -= 3) for (const s of [-1, 1]) B.zylinder(sc, 0.12, 0.12, 2.2, holzM, s * 1.4, -0.6, z, 6);
  const hoeheGes = (x, z) => (z < -34.5 && Math.abs(x) < 1.6 ? 0.42 : hoehe(x, z));
  E.box(1.55, 5, -60, -34); E.box(-5, -1.55, -60, -34); E.box(-5, 5, -100, -57.2);
  // Boote
  const boote = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const rumpf = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B.m('#4a2e1a', { rau: 0.8 }));
    rumpf.scale.set(0.95, 0.45, 2.2); rumpf.material.side = THREE.DoubleSide; g.add(rumpf);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 24), B.m('#2a1a10')); rand.rotation.x = Math.PI / 2; rand.scale.set(0.95, 2.2, 1); g.add(rand);
    for (const z of [-0.8, 0.4]) B.quader(g, 1.7, 0.05, 0.3, holzM, 0, -0.05, z);
    const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), B.m('#2a1a10')); stab.position.set(0, 0.6, -1.9); g.add(stab);
    const lat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), B.m('#ffd890', { emissive: '#ffb050', ei: 1.0 })); lat.position.set(0, 1.25, -1.9); g.add(lat);
    if (i < 2) { const ll = new THREE.PointLight('#ffb860', 3, 8, 1.6); ll.position.copy(lat.position); g.add(ll); }
    const x = [0, -4, 4, -8, 8][i];
    g.position.set(x, 0.12, i === 0 ? -60.5 : -58 - Math.abs(x) * 0.4); sc.add(g);
    boote.push(g);
  }
  // ------------------------------------------------ Das Schloss
  const burg = schloss(sc); burg.position.copy(SCHLOSS); burg.scale.setScalar(1.5);
  // Spiegelungen der Fenster auf dem Wasser
  const spiegel = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + Math.random(), 18 + Math.random() * 24), new THREE.MeshBasicMaterial({ color: '#ffb860', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.set((Math.random() - 0.5) * 70, 0.05, SCHLOSS.z + 95 + Math.random() * 30); sc.add(m); spiegel.push(m);
  }
  const bootshaus = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: '#ffc070' })); bootshaus.position.set(0, 3, SCHLOSS.z + 77); sc.add(bootshaus);
  const bhL = new THREE.PointLight('#ffb860', 30, 40, 1.6); bhL.position.set(0, 4, SCHLOSS.z + 82); sc.add(bhL);

  // ------------------------------------------------ Figuren
  const kinder = [];
  const kp = [[-1.2, -32, 0.2], [0.9, -31.5, -0.3], [-0.4, -30, 0], [1.6, -29.5, -0.6], [-1.8, -28.5, 0.5], [0.3, -27.8, 0.1], [1.2, -26.5, -0.2]];
  kp.forEach(([x, z, ry], i) => { const k = mensch({ kind: true, seed: 90 + i * 7, robe: '#1e1e26' }); k.root.position.set(x, hoehe(x, z), z); k.root.rotation.y = Math.PI + ry; sc.add(k.root); kinder.push(k); });
  const clara = npc(E, {
    id: 'clara', name: 'Clara Wendt', rolle: 'Erstklässlerin', beschreibung: 'Clara',
    pos: [-1.4, -34.6], ry: Math.PI - 0.4, avatar: 'mh', av: { groesse: 1.42, umhang: { farbe: '#1e1e26', akzent: '#5a5a66' }, aussehen: claraAussehen() },
    gespraech: async (c) => { await c.sag('Boote! Wir fahren mit Booten über den See! Ich steige zu dir, ja?', ['Na klar!'], 'freude'); },
    radius: 2.2,
  });
  clara.root.position.y = 0.42;
  const ilse = npc(E, {
    id: 'ilse', name: 'Ilse Brakmann', rolle: 'Fährfrau der Akademie', beschreibung: 'die Frau mit der Laterne',
    pos: [0.4, -36.5], ry: 0, avatar: 'f02', av: { umhang: { farbe: '#3a3428', akzent: '#7a6a4a' }, hut: '#2a2418' },
    aussehen: { groesse: 1.72 },
    gespraech: (c) => gesprIlse(c, E),
    radius: 2.6,
  });
  ilse.root.position.y = 0.42;
  const ilseLat = new THREE.PointLight('#ffc070', 6, 10, 1.6); ilseLat.position.set(0.9, 1.6, -36.2); sc.add(ilseLat);
  const ilseLatM = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), B.m('#ffe0a0', { emissive: '#ffb050', ei: 1.2 })); ilseLatM.position.copy(ilseLat.position); sc.add(ilseLatM);

  E.jedenFrame((dt, t, sp) => {
    B.flackern(lampen, t);
    for (const k of kinder) updateMensch(k, dt, t, sp);
    rauch.update(dt);
    for (const [i, b] of boote.entries()) { if (!b.userData.faehrt) { b.position.y = 0.12 + Math.sin(t * 1.3 + i) * 0.04; b.rotation.z = Math.sin(t * 0.9 + i) * 0.02; } }
    for (const [i, m] of spiegel.entries()) m.material.opacity = 0.08 + Math.sin(t * 2 + i * 1.7) * 0.04;
  });

  const zustand = { faehrt: false };
  E.interaktion({
    pos: [0, 0.9, -58.5], radius: 2.4, text: 'In das vordere Boot steigen',
    bedingung: () => st.flag('ilse_gesprochen') && !zustand.faehrt,
    aktion: () => { zustand.faehrt = true; bootsfahrt(E, { boote, clara, kinder, burg }).catch((e) => { console.error(e); E.wechsel('halle', {}); }); },
  });

  A.musik('see'); A.ambiente(['wasser', 'nacht']);
  ui.hudZeigen(true);
  ui.ziel(st.flag('ilse_gesprochen') ? 'Steig in das vordere Boot am Steg.' : 'Geh zu der Frau mit der Laterne unten am Steg.');
  return { start: [1.5, 30, 0], hoehe: hoeheGes, boden: 'stein', umgebung: 0.05, post: { belichtung: 1.15, bloom: { staerke: 0.55, radius: 0.55, schwelle: 0.82 }, ao: { radius: 0.5, staerke: 0.9 }, farbe: { saettigung: 1.0, kontrast: 1.12, waerme: -0.02, schattenTon: [0.0, 0.01, 0.05], vignette: 0.45 } } };
}

async function gesprIlse(c, E) {
  const { st } = c;
  if (c.erstes) {
    await c.sag('Erstklässler? Gut. Ilse Brakmann, Fährfrau. Seit einundvierzig Jahren bringe ich die Neuen über den See, und ich habe noch keinen verloren.', ['Guten Abend!'], 'freude');
    c.vorgestellt();
  }
  await c.sag('Höchstens vier in ein Boot. Hinsetzen, stillsitzen, nicht mit der Hand ins Wasser. Und wenn wir um die Landzunge kommen, schaut nach vorn. Den Anblick vergesst ihr nie.', ['Wir steigen ein.'], 'neutral');
  st.dispatch({ type: 'flag', key: 'ilse_gesprochen' });
  E.ui.ziel('Steig in das vordere Boot am Steg.');
}

async function bootsfahrt(E, { boote, clara, kinder }) {
  const st = E.store, ui = E.ui, A = E.audio, sp = E.spieler;
  sp.steuerbar = false;
  await ui.blende(true, 0.6);
  // Spieler und Clara ins vordere Boot
  const b0 = boote[0];
  b0.add(clara.root); clara.root.position.set(-0.4, -0.15, 0.4); clara.root.rotation.y = Math.PI; clara.opts.sitzt = true;
  kinder.slice(0, 6).forEach((k, i) => { const b = boote[1 + (i % 4)]; b.add(k.root); k.root.position.set(i < 4 ? 0 : 0.3, -0.15, i < 4 ? 0.4 : -0.6); k.root.rotation.y = Math.PI; if (k.opts) k.opts.sitzt = true; });
  sp.sitzt = true; sp.blickFrei = true; sp.yawGrenze = null;
  if (E.hand) E.hand.gr.visible = false;
  const sitz = new THREE.Vector3(0.35, 0, -0.6);
  const setzeSpieler = () => { const p = b0.localToWorld(sitz.clone()); sp.pos.set(p.x, 0, p.z); sp.bodenY = b0.position.y + 0.15; };
  E.hoehenFn = null;
  setzeSpieler(); sp.yaw = 0; sp.pitch = 0.02;
  await ui.blende(false, 0.8);
  ui.untertitel('Ilse', 'Alle sitzen? Dann los!', 3000);
  const start = boote.map((b) => b.position.clone());
  const dauer = 34;
  boote.forEach((b) => { b.userData.faehrt = true; });
  let wellen = 0;
  const tween = E.tween(dauer, (k, dt) => {
    boote.forEach((b, i) => {
      b.position.x = start[i].x * (1 - k * 0.6) + Math.sin(k * 3 + i) * 2;
      b.position.z = start[i].z + (-238 - start[i].z) * k - Math.abs(start[i].x) * 0.2;
      b.position.y = 0.12 + Math.sin(E.zeit * 1.6 + i) * 0.05;
      b.rotation.z = Math.sin(E.zeit * 1.1 + i) * 0.03; b.rotation.x = Math.sin(E.zeit * 0.8 + i) * 0.015;
    });
    setzeSpieler();
    wellen += dt || 0;
    if (wellen > 1.4) { wellen = 0; A.spiel('platschen'); }
  }, { glatt: true });
  await E.warte(5);
  ui.untertitel('Clara', 'Ist das Wasser tief? Es ist so schwarz …', 3500);
  await E.warte(7);
  ui.untertitel('Ilse', 'Gleich kommt die Landzunge. Jetzt nach vorne sehen!', 3500);
  await E.warte(6);
  A.spiel('erfolg');
  ui.untertitel('', 'Hoch über dem See, auf einem schroffen Felsen, erhebt sich Morgenfels. Hunderte Fenster leuchten in der Nacht.', 6000);
  st.dispatch({ type: 'tagebuch', einmal: 'see', datum: st.datumText(), titel: 'Über den Morgensee', text: 'Mit kleinen Booten sind wir über den Morgensee gefahren. Als wir um die Landzunge kamen, lag Morgenfels vor uns, mit Hunderten leuchtenden Fenstern. Ich werde diesen Anblick nie vergessen.' });
  await tween;
  await ui.blende(true, 1.2);
  E.wechsel('halle', { ohneBlende: true, titel: ['Die Große Halle', 'Die Nacht der Einteilung.'] });
}
