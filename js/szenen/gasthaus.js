// Gasthaus Zur Silbernen Laterne und der Hinterhof mit der Mauer zur Laternengasse.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc, hintergrundGespraech } from '../npc.js';
import { gehe, setzeAusdruck } from '../figures.js';
import { SPEISEKARTE, fmtGeld } from '../data.js';

export const id = 'gasthaus';

export async function bauen(E, opts = {}) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#0a0806');
  sc.fog = new THREE.Fog('#120c08', 14, 40);
  const H = 3.4;

  // ---------- Raum ----------
  B.boden(sc, 14, 10, T.steinplatten({ hell: 38, sat: 10, hue: 30, n: 3 }), { pro: 2.2, rau: 0.85, farbe: 0xa89880 });
  const putzM = B.texMat(T.putz({ farbe: '#b9a585', flecken: 0.12 }), { rx: 4, ry: 1 });
  const holzM = B.texMat(T.holz({ farbe: [24, 38, 20], dielen: 8 }), { rau: 0.7, rx: 2, ry: 1 });
  // Untere Wandvertaefelung + Putz
  const wandTeil = (x, z, b, ry) => { B.wand(sc, x, z, b, 1.2, ry, holzM); B.wand(sc, x, z, b, H - 1.2, ry, putzM, { y0: 1.2 }); };
  wandTeil(0, 5, 14, Math.PI);
  wandTeil(-7, 0, 10, Math.PI / 2);
  wandTeil(7, 0, 10, -Math.PI / 2);
  // Nordwand mit Tueroeffnung bei x = 4.5
  const nordL = (-7 + 3.9) / 2, nordR = (5.1 + 7) / 2;
  wandTeil(nordL, -5, 3.9 + 7, 0); wandTeil(nordR, -5, 7 - 5.1, 0);
  B.wand(sc, 4.5, -5, 1.2, H - 2.25, 0, putzM, { y0: 2.25 });
  B.decke(sc, 14, 10, H, B.texMat(T.holz({ farbe: [22, 30, 14], dielen: 10 }), { rx: 3, ry: 3, rau: 0.9 }));
  const balkenM = B.m('#2a1a0f', { rau: 0.8 });
  for (const x of [-5, -2.5, 0, 2.5, 5]) B.quader(sc, 0.28, 0.3, 10, balkenM, x, H - 0.15, 0);
  B.quader(sc, 14, 0.3, 0.3, balkenM, 0, H - 0.15, 0);
  for (const [x, z] of [[-2.5, -2.5], [2.5, 2.5], [0, 0]]) if (x !== 0) { B.quader(sc, 0.3, H, 0.3, balkenM, x, H / 2, z); E.boxUm(x, z, 0.3, 0.3); }
  // Waende als Kollider
  E.box(-7.4, -7, -5, 5); E.box(7, 7.4, -5, 5); E.box(-7, 7, 5, 5.4);
  E.box(-7, 3.9, -5.4, -5); E.box(5.1, 7, -5.4, -5);
  const tuerKollider = { minX: 3.9, maxX: 5.1, minZ: -5.3, maxZ: -5 }; E.kollider.push(tuerKollider);

  // Fenster (Suedwand) mit Tageslicht
  const fensterM = new THREE.MeshStandardMaterial({ color: '#9ab0c8', emissive: '#b8cce0', emissiveIntensity: 0.9, roughness: 0.3 });
  for (const x of [0, 3.5]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), fensterM); f.position.set(x, 1.9, 4.98); f.rotation.y = Math.PI; sc.add(f);
    for (const [w, h, dx, dy] of [[1.2, 0.07, 0, 0.65], [1.2, 0.07, 0, -0.65], [0.07, 1.3, -0.58, 0], [0.07, 1.3, 0.58, 0], [0.04, 1.3, 0, 0], [1.2, 0.04, 0, 0]]) B.quader(sc, w, h, 0.06, balkenM, x + dx, 1.9 + dy, 4.96);
    const sl = new THREE.SpotLight('#b8cce0', 8, 7, 0.5, 0.8, 1.2); sl.position.set(x, 2.2, 4.8); sl.target.position.set(x, 0, 2.5); sc.add(sl, sl.target);
  }
  // Eingangstuer (Strasse)
  B.quader(sc, 1.1, 2.2, 0.08, B.m('#3a2414', { rau: 0.7 }), -4, 1.1, 4.95);
  B.quader(sc, 0.05, 0.05, 0.1, B.m('#b8963a', { metall: 0.8, rau: 0.3 }), -3.6, 1.05, 4.88);
  E.interaktion({ pos: [-4, 1.3, 4.8], radius: 1.6, text: 'Zur Straße', aktion: () => ui.toast('Die Laternengasse liegt nicht draußen auf der Straße, sondern hinter dem Gasthaus.') });

  // Theke
  const theke = new THREE.Group(); sc.add(theke);
  const tm = B.texMat(T.holz({ farbe: [20, 42, 18], dielen: 5 }), { rau: 0.45, rx: 1, ry: 2 });
  B.quader(sc, 0.6, 1.1, 5, tm, -5.3, 0.55, -0.5);
  B.quader(sc, 0.8, 0.06, 5.2, B.m('#2e1a0c', { rau: 0.3 }), -5.3, 1.12, -0.5);
  E.box(-5.65, -4.95, -3.1, 2.1);
  // Regal mit Flaschen hinter der Theke
  for (let r = 0; r < 3; r++) {
    B.quader(sc, 0.35, 0.04, 4.4, balkenM, -6.8, 1.4 + r * 0.5, -0.5);
    for (let i = 0; i < 16; i++) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24 + Math.random() * 0.1, 8),
        new THREE.MeshPhysicalMaterial({ color: ['#2a5a3a', '#6a2a2a', '#3a3a6a', '#8a6a2a'][i % 4], roughness: 0.1, transparent: true, opacity: 0.85 }));
      fl.position.set(-6.8 + (Math.random() - 0.5) * 0.1, 1.55 + r * 0.5, -2.6 + i * 0.27); sc.add(fl);
    }
  }
  const faesser = [];
  for (let i = 0; i < 3; i++) { const f = B.zylinder(sc, 0.32, 0.32, 0.8, B.m('#5a3a1e', { rau: 0.8 }), -6.6, 0.4, -3.8 + i * 0.75, 18); f.rotation.z = Math.PI / 2; faesser.push(f); }
  // Kamin (Ostwand)
  const stein = B.texMat(T.ziegel({ farbe: [25, 14, 30], fuge: '#3a342e', breit: 5, hoch: 9 }), {});
  B.quader(sc, 0.8, 2.0, 2.4, stein, 6.6, 1.0, 0.5);
  B.quader(sc, 0.4, H - 2.0, 1.4, stein, 6.8, 2.0 + (H - 2) / 2, 0.5);
  B.quader(sc, 0.06, 1.0, 1.2, B.m('#050302', { rau: 1 }), 6.18, 0.6, 0.5, { schatten: false });
  B.quader(sc, 1.0, 0.1, 2.6, B.m('#4a3424'), 6.5, 2.0, 0.5);
  const fe = B.feuer(sc, 6.35, 0.1, 0.5, 0.8);
  const feuerL = new THREE.PointLight('#ff8a3a', 14, 11, 1.4); feuerL.position.set(5.7, 0.9, 0.5); feuerL.castShadow = true; feuerL.shadow.mapSize.set(1024, 1024); feuerL.shadow.bias = -0.002; feuerL.shadow.normalBias = 0.04; feuerL.shadow.radius = 6; sc.add(feuerL);
  E.box(6.1, 7, -0.7, 1.7);

  // Kronleuchter
  const kerzen = [];
  const kl = new THREE.Group(); kl.position.set(0, 2.75, -0.5); sc.add(kl);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.03, 8, 32), B.m('#2a2018', { metall: 0.7, rau: 0.4 })); ring.rotation.x = Math.PI / 2; kl.add(ring);
  for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, H - 2.75, 4), B.m('#1a1410')); k.position.set(Math.cos(i * 1.57) * 0.35, (H - 2.75) / 2, Math.sin(i * 1.57) * 0.35); kl.add(k); }
  for (let i = 0; i < 8; i++) kerzen.push(B.kerze(kl, Math.cos(i * 0.785) * 0.7, 0.02, Math.sin(i * 0.785) * 0.7, { h: 0.12 }));
  const lusterL = new THREE.PointLight('#ffb870', 10, 13, 1.3); lusterL.position.set(0, 2.6, -0.5); sc.add(lusterL);
  const thekeL = new THREE.PointLight('#ffb060', 6, 6, 1.5); thekeL.position.set(-5.4, 2.3, -0.5); sc.add(thekeL);
  sc.add(new THREE.HemisphereLight('#8a7058', '#20150c', 0.45));
  // Wandleuchter
  for (const [x, z, ry] of [[-6.95, 3.5, Math.PI / 2], [6.95, -3.5, -Math.PI / 2], [-3, -4.95, 0]]) {
    const hl = B.quader(sc, 0.08, 0.2, 0.08, B.m('#2a2018', { metall: 0.6 }), x, 2.0, z); hl.rotation.y = ry;
    kerzen.push(B.kerze(sc, x + Math.sin(ry) * 0.12, 2.12, z + Math.cos(ry) * 0.12));
  }

  // Tische und Stuehle
  const tischM = B.texMat(T.holz({ farbe: [26, 40, 26], dielen: 4 }), { rau: 0.5 });
  const tischLichter = [];
  const tischAn = (x, z, rund = true, w = 1.1) => { B.tisch(sc, x, z, { rund, w, d: 0.8, holzMat: tischM }); E.boxUm(x, z, w * 0.85, rund ? w * 0.85 : 0.8); kerzen.push(B.kerze(sc, x + 0.1, 0.785, z, { h: 0.1 }));  };
  tischAn(-1.5, -2.5); tischAn(2, -2.8); tischAn(-1, 1.5); tischAn(3, 2); tischAn(5.6, -3.6, true, 0.8);
  const stuehle = [[-1.5, -3.2, 0], [-2.2, -2.5, Math.PI / 2], [-0.8, -2.5, -Math.PI / 2], [2, -3.55, 0], [-1.7, 1.5, Math.PI / 2], [-0.3, 1.5, -Math.PI / 2], [2.3, 2, Math.PI / 2], [3.7, 2, -Math.PI / 2], [6.2, -3.6, -Math.PI / 2], [2.7, -2.8, -Math.PI / 2]];
  for (const [x, z, ry] of stuehle) { B.stuhl(sc, x, z, ry, tischM); }
  for (let i = 0; i < 4; i++) B.hocker(sc, -4.7, -2.5 + i * 1.1, tischM);
  // Krug und Teller als Details
  B.zylinder(sc, 0.05, 0.045, 0.14, B.m('#8a8a90', { metall: 0.6, rau: 0.4 }), 3.3, 0.85, 2.1);
  B.zylinder(sc, 0.05, 0.045, 0.14, B.m('#8a8a90', { metall: 0.6, rau: 0.4 }), 2.7, 0.85, 1.9);
  B.zylinder(sc, 0.14, 0.12, 0.02, B.m('#e8e0d0', { rau: 0.3 }), -0.75, 0.79, 1.55);
  B.zylinder(sc, 0.04, 0.035, 0.09, B.m('#e8e0d0', { rau: 0.3 }), 2.1, 0.83, -2.6);
  // Strickzeug auf dem Tisch: Nadeln bewegen sich selbst
  const wolle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), B.m('#7a2a5a', { rau: 1 })); wolle.position.set(1.8, 0.85, -2.7); sc.add(wolle);
  const nadeln = [0, 1].map(() => { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 5), B.m('#c8c0a8', { metall: 0.6, rau: 0.3 })); sc.add(n); return n; });
  const strick = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), new THREE.MeshStandardMaterial({ color: '#7a2a5a', roughness: 1, side: THREE.DoubleSide })); sc.add(strick);
  B.bild(sc, -2, 2.2, -4.97, 0, 0.8, 0.55, 'landschaft'); B.bild(sc, 1, 2.2, -4.97, 0, 0.5, 0.65, 'portraet');
  const schildIn = B.quader(sc, 1.6, 0.4, 0.05, new THREE.MeshStandardMaterial({ map: T.schild('Zur Silbernen Laterne', { grund: '#1e1510', schrift: '#d8d8e0', rand: '#9a9aa8' }) }), -5.3, 2.6, -3.3);
  schildIn.rotation.y = Math.PI / 2;

  // ---------- Hinterhof ----------
  B.boden(sc, 5, 5.2, T.pflaster(), { pro: 1.4, x: 4.5, z: -7.6, y: 0.005 });
  const hofZiegel = B.texMat(T.ziegel({ farbe: [10, 38, 30], fuge: '#6a645a' }), { rx: 2, ry: 1.5 });
  B.wand(sc, 2, -7.5, 5, 4, Math.PI / 2, hofZiegel); B.wand(sc, 7, -7.5, 5, 4, -Math.PI / 2, hofZiegel);
  B.wand(sc, 4.5, -5.02, 5, 4 - H, Math.PI, hofZiegel, { y0: H });
  // Aussenseite der Gasthauswand im Hof
  B.wand(sc, (2 + 3.9) / 2, -5.02, 1.9, H, Math.PI, hofZiegel); B.wand(sc, (5.1 + 7) / 2, -5.02, 1.9, H, Math.PI, hofZiegel);
  B.wand(sc, 4.5, -5.02, 1.2, H - 2.25, Math.PI, hofZiegel, { y0: 2.25 });
  E.box(1.6, 2, -10.2, -5); E.box(7, 7.4, -10.2, -5);
  const mauerKoll = { minX: 2, maxX: 7, minZ: -10.4, maxZ: -9.95 }; E.kollider.push(mauerKoll);
  // Hof-Kram
  for (const [x, z] of [[2.5, -5.8], [2.5, -6.6], [6.4, -9.3]]) { B.zylinder(sc, 0.3, 0.3, 0.85, B.m('#4a3018', { rau: 0.85 }), x, 0.43, z, 16); E.boxUm(x, z, 0.6, 0.6); }
  B.quader(sc, 0.7, 0.5, 0.6, B.m('#6a5030', { rau: 0.9 }), 6.4, 0.25, -6.0, {}); E.boxUm(6.4, -6.0, 0.7, 0.6);
  B.quader(sc, 0.5, 0.4, 0.5, B.m('#5a4428', { rau: 0.9 }), 6.4, 0.7, -6.0).rotation.y = 0.4;
  // Efeu
  for (let i = 0; i < 70; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), B.m(i % 3 ? '#2a4a22' : '#355a2a', { rau: 0.9 })); b.position.set(6.97, 0.6 + Math.random() * 3, -5.5 - Math.random() * 2.5); b.scale.set(0.3, 1, 1); sc.add(b); }
  // Himmel ueber dem Hof
  B.himmelKuppel(sc, T.himmel([[0, '#7a8aa0'], [0.5, '#c8ccd0'], [1, '#8a8a8a']], { wolken: 14 }), 150);
  const sonne = new THREE.DirectionalLight('#e8e8f0', 1.6); sonne.position.set(1, 12, -3); sonne.target.position.set(4.5, 0, -7.5);
  sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024); Object.assign(sonne.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sc.add(sonne, sonne.target);

  // Hintertuer
  const tuerPiv = new THREE.Group(); tuerPiv.position.set(3.9, 0, -5); sc.add(tuerPiv);
  const tuer = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.25, 0.07), B.texMat(T.holz({ farbe: [22, 40, 22], dielen: 4 }), { rau: 0.7 }));
  tuer.position.set(0.6, 1.125, 0); tuer.castShadow = true; tuerPiv.add(tuer);
  const knauf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), B.m('#b8963a', { metall: 0.8, rau: 0.3 })); knauf.position.set(1.05, 1.05, 0.06); tuerPiv.add(knauf);
  let tuerOffen = false;
  const oeffneTuer = async () => { if (tuerOffen) return; tuerOffen = true; A.spiel('tuer'); await E.tween(1.0, (k) => { tuerPiv.rotation.y = k * 1.7; }); E.kollider.splice(E.kollider.indexOf(tuerKollider), 1); };
  E.interaktion({ pos: [4.5, 1.2, -4.9], radius: 1.5, text: 'Hintertür öffnen', bedingung: () => !tuerOffen && st.figur('lorenz').getroffen > 0, aktion: () => {
    if (!st.flag('lorenz_fuehrt')) ui.untertitel('', 'Die Tür ist verriegelt. Vielleicht weiß jemand im Gasthaus mehr.'); else oeffneTuer();
  } });

  // Magische Mauer aus einzelnen Ziegeln
  const mauer = baueMauer(sc);
  // Blick in die Gasse hinter der Mauer
  const gasseBild = gasseTextur();
  const durchblick = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.6), new THREE.MeshBasicMaterial({ map: gasseBild, fog: false }));
  durchblick.position.set(4.5, 1.8, -10.35); sc.add(durchblick);
  const gasseLicht = new THREE.SpotLight('#ffcf8a', 0, 9, 0.7, 0.6, 1.2); gasseLicht.position.set(4.5, 1.8, -11); gasseLicht.target.position.set(4.5, 0, -6); sc.add(gasseLicht, gasseLicht.target);

  // ---------- Figuren ----------
  const tagesZeit = st.s.figur;
  void tagesZeit;
  const docke = npc(E, {
    id: 'docke', name: 'Fridolin Docke', rolle: 'Wirt der Silbernen Laterne', beschreibung: 'der Wirt',
    pos: [-6.1, -0.5], ry: Math.PI / 2, pose: 'theke', avatar: 'm14', av: { umhang: { farbe: '#5a4636', akzent: '#d8d0b8' } },
    aussehen: { haut: '#e8b898', haar: '#8a5a3a', frisur: 'glatze', bart: '#7a4a2a', robe: '#5a4a3a', akzent: '#d8d0b8', groesse: 1.72, statur: 1.2, gesicht: 'rund', nase: 1.25 },
    gespraech: gesprWirt,
  });
  const uhl = npc(E, {
    id: 'uhl', name: 'Margarethe Uhl', rolle: 'Kräuterhexe', beschreibung: 'die alte Hexe mit dem Strickzeug',
    pos: [2, -3.55], ry: 0, pose: 'sitzen', avatar: 'f14', av: { sitzt: true, umhang: { farbe: '#3a4a2a', akzent: '#8a6a3a' }, hut: '#2a3a1e' }, aussehen: { sitzt: true, haut: '#e8c8b0', haar: '#d8d4cc', frisur: 'dutt', robe: '#3a4a2a', akzent: '#8a6a3a', hut: true, hutFarbe: '#2a3a1e', groesse: 1.6, brille: true, gesicht: 'schmal', nase: 1.2 },
    gespraech: gesprUhl,
  });
  const clara = npc(E, {
    id: 'clara', name: 'Clara Wendt', rolle: 'auch neu an der Akademie', beschreibung: 'das rothaarige Mädchen', nameErstNachVorstellung: true,
    pos: [-1.7, 1.5], ry: Math.PI / 2, pose: 'sitzen', avatar: 'mh', av: { sitzt: true, umhang: { farbe: '#2f5a3a', akzent: '#c8b870' }, aussehen: { geschlecht: 'w', haut: '#f0d0b8', haar: '#a33b1f', frisur: 'zopf', augen: '#3f6e3a', sommersprossen: true, gesicht: 'schmal', nase: 0.8, mund: 1, statur: 0.94, pulli: '#2f5a3a' } }, aussehen: { sitzt: true, kind: true, groesse: 1.42, haut: '#f0d0b8', haar: '#a33b1f', frisur: 'zopf', pulli: '#2f5a3a', hose: '#3a3a44', groesse: 1.42, sommersprossen: true, augen: '#3f6e3a' },
    gespraech: gesprClara,
  });
  const hedwig = npc(E, {
    id: 'hedwig', name: 'Hedwig Wendt', rolle: 'Claras Mutter', beschreibung: 'Claras Mutter',
    pos: [-0.3, 1.5], ry: -Math.PI / 2, pose: 'trinken', avatar: 'f07', av: { sitzt: true, umhang: { farbe: '#4a3a5a', akzent: '#b8a8c8' } }, aussehen: { sitzt: true, haut: '#f0d0b8', haar: '#8a3b1f', frisur: 'dutt', robe: '#4a3a5a', groesse: 1.68 },
    gespraech: async (c) => { await c.sag(c.st.figur('clara').getroffen ? `Wie schön, dass Clara schon jemanden kennt. Pass ein bisschen auf sie auf, ja? Sie tut mutiger, als sie ist.` : `Oh, hallo! Bist du auch neu? Dann sag doch mal Clara Hallo, sie platzt fast vor Aufregung.`); c.bez(2); },
  });
  const brumm = npc(E, {
    id: 'brummfeld', name: 'Egon Brummfeld', rolle: 'Sturmball-Anhänger', beschreibung: 'der laute Mann mit dem Krug',
    pos: [2.3, 2], ry: Math.PI / 2, pose: 'trinken', avatar: 'm05', av: { sitzt: true, breite: 1.08, umhang: { farbe: '#6a2a1e', akzent: '#c9a35a' } }, aussehen: { sitzt: true, haut: '#d8a888', haar: '#3b2516', frisur: 'kurz', bart: '#3b2516', robe: '#6a2a1e', groesse: 1.8, statur: 1.2 },
    gespraech: async (c) => { c.vorgestellt(); await c.sag('Sturmball! Der schönste Sport der Welt, Kind. Sieben Spieler, drei Bälle, ein Himmel. Und die Nordheimer Falken sind dieses Jahr unschlagbar, egal was Kiesel sagt.', ['Spielt man das auch an der Akademie?', 'Aha.']).then(async (k) => { if (k === 0) { await c.sag('Natürlich! Jedes Haus hat eine Mannschaft. Ab dem zweiten Jahr darfst du vorspielen. Übe vorher fleißig auf dem Besen!'); c.bez(4); } }); },
  });
  const kiesel = npc(E, {
    id: 'kiesel', name: 'Anton Kiesel', rolle: 'Sturmball-Anhänger', beschreibung: 'der dünne Mann mit der Brille',
    pos: [3.7, 2], ry: -Math.PI / 2, pose: 'sitzen', avatar: 'm13', av: { sitzt: true, umhang: { farbe: '#2a3a5a', akzent: '#8a9ab8' } }, aussehen: { sitzt: true, haut: '#e8c0a0', haar: '#6a6a6a', frisur: 'seitenscheitel', brille: true, robe: '#2a3a5a', groesse: 1.75, statur: 0.88, gesicht: 'schmal' },
    gespraech: async (c) => { c.vorgestellt(); await c.sag('Hör nicht auf Brummfeld. Die Falken haben einen Sucher, der den Funkenball nicht mal fände, wenn er ihm in den Hut fliegt.'); c.bez(2); },
  });
  hintergrundGespraech(E, [3, 2], 4.2, [
    ['Egon Brummfeld', 'Die Falken holen den Pokal. Das sag ich dir.'],
    ['Anton Kiesel', 'Mit dem Sucher? Der hat letzte Saison eine Taube gefangen. Eine Taube, Egon!'],
    ['Egon Brummfeld', 'Das war Taktik.'],
    ['Anton Kiesel', 'Taktik. Natürlich.'],
    ['Egon Brummfeld', 'Wirt! Noch zwei Holunder, Kiesel zahlt!'],
    ['Anton Kiesel', 'Kiesel zahlt gar nichts.'],
  ], { 'Egon Brummfeld': brumm, 'Anton Kiesel': kiesel });
  const grau = npc(E, {
    id: 'grau', name: 'Herr Grau', rolle: 'Stammgast', beschreibung: 'der mürrische Mann in der Ecke',
    pos: [6.1, -3.6], ry: -Math.PI / 2, pose: 'sitzen', ausdruck: 'skeptisch', avatar: 'm07', av: { sitzt: true, umhang: { farbe: '#1e1e24', akzent: '#3a3a44' }, hut: '#1a1a1e' }, aussehen: { sitzt: true, haut: '#d8c0a8', haar: '#2a2a2a', frisur: 'kurz', robe: '#1a1a1e', hut: true, groesse: 1.78, gesicht: 'schmal', nase: 1.3, mund: 0.85 },
    gespraech: gesprGrau,
  });
  // Zeitung von Herrn Grau
  const zeitung = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), new THREE.MeshStandardMaterial({ map: T.schild('Die Abendeule', { grund: '#e8e0cc', schrift: '#222', rand: '#999', unter: 'Kessel explodiert in der Laternengasse' }), side: THREE.DoubleSide }));
  zeitung.position.set(5.75, 1.05, -3.6); zeitung.rotation.set(-0.3, Math.PI / 2, 0); sc.add(zeitung);
  const gast = npc(E, {
    id: 'gast_theke', name: 'Pankraz', rolle: 'Gast an der Theke', beschreibung: 'der Gast an der Theke',
    pos: [-4.7, 0.8], ry: -Math.PI / 2, pose: 'trinken', avatar: 'm04', av: { hocker: true, umhang: { farbe: '#4a3a22', akzent: '#8a7a52' } }, aussehen: { sitzt: true, haut: '#c99470', haar: '#1c1410', frisur: 'locken', robe: '#4a3a22', groesse: 1.7 },
    gespraech: async (c) => { c.vorgestellt(); await c.sag('Pankraz. Freut mich. Ich warte hier, bis es aufhört zu regnen. Seit drei Jahren.', ['Es regnet doch gar nicht.', 'Viel Glück dabei.']).then(async (k) => { if (k === 0) { await c.sag('Eben. Gemütlich, oder?', ['Weiter'], 'freude'); c.bez(3); } }); },
  });
  const rosa = npc(E, {
    id: 'rosa', name: 'Rosa', rolle: 'Bedienung', beschreibung: 'die Bedienung',
    pos: [-4.4, -1.5], ry: 0, avatar: 'f11', aussehen: { haut: '#eccbb0', haar: '#3b2516', frisur: 'zopf', pulli: '#7d1f22', hose: '#2a2a30', groesse: 1.66 },
    gespraech: async (c) => { c.vorgestellt(); await c.sag(['Bestellungen bitte an der Theke, Schätzchen. Ich hab nur zwei Hände.', 'Vorsicht, heiß!', 'Fridolin sagt, du bist neu für Morgenfels? Dann viel Glück!'][(Math.random() * 3) | 0]); },
  });
  gehe(rosa, [[-4.4, -1.5], [-1.4, -1.4], [1.3, -1.8], [1.6, 0.4], [0.5, 3.2], [-2.6, 3.1], [-4.3, 1.2]], { schleife: true, tempo: 0.85 });

  const lorenz = npc(E, {
    id: 'lorenz', name: 'Lorenz Weidenbusch', rolle: 'Archivar der Akademie', beschreibung: 'der große Mann an der Hintertür',
    pos: [4.5, -4.3], ry: 0, avatar: 'm03', av: { umhang: { farbe: '#2f4a3a', akzent: '#c9a35a' }, hut: '#24382c' }, aussehen: { haut: '#e8c0a0', haar: '#b8b0a4', frisur: 'kurz', bart: '#c8c0b4', robe: '#2f4a3a', akzent: '#c9a35a', hut: true, hutFarbe: '#24382c', groesse: 1.95, brille: true, gesicht: 'oval' },
    gespraech: (c) => gesprLorenz(c, { oeffneTuer, mauer, durchblick, gasseLicht, mauerKoll }),
  });
  lorenz.def.zuMauer = null;

  // ---------- Takt ----------
  E.jedenFrame((dt, t, sp) => {
    fe.userData.update(t); B.flackern(kerzen, t); B.flackerLicht(feuerL, 14, t, 1); B.flackerLicht(lusterL, 10, t, 2);
    nadeln[0].position.set(1.95 + Math.sin(t * 7) * 0.02, 0.9, -2.68); nadeln[0].rotation.set(0.4, 0, 0.9 + Math.sin(t * 7) * 0.15);
    nadeln[1].position.set(2.05 - Math.sin(t * 7) * 0.02, 0.9, -2.68); nadeln[1].rotation.set(0.4, 0, -0.9 - Math.sin(t * 7) * 0.15);
    strick.position.set(2.0, 0.84, -2.66); strick.rotation.set(-1.2, 0, Math.sin(t * 7) * 0.05);
    mauer.update(dt);
    // Durch den Torbogen in die Gasse
    if (mauer.offen && sp.z < -9.7 && Math.abs(sp.x - 4.5) < 1.2 && !E._wechselt) {
      E._wechselt = true; E.spieler.steuerbar = false;
      E.wechsel('gasse', { titel: ['Die Laternengasse'] });
    }
    // Lichtpegel Menge abhaengig von der Position (Hof leiser)
    A.ambiPegel('menge', sp.z < -5 ? 0.35 : 1);
  });

  A.musik('gasthaus');
  A.ambiente(['menge', 'feuer']);
  ui.hudZeigen(true);
  ui.ziel(st.flag('mauer_offen') ? 'Geh durch den Torbogen in die Laternengasse.' : 'Finde den Weg in die Laternengasse.');

  // Rueckkehr aus der Gasse: Mauer bereits offen
  if (opts.vonGasse || st.flag('mauer_offen')) {
    tuerPiv.rotation.y = 1.7; tuerOffen = true; E.kollider.splice(E.kollider.indexOf(tuerKollider), 1);
    mauer.sofortOffen(); E.kollider.splice(E.kollider.indexOf(mauerKoll), 1);
    gasseLicht.intensity = 18;
    lorenz.root.visible = false; lorenz.def.bedingung = () => false;
  }
  E._wechselt = false;
  if (opts.vonGasse) return { start: [4.5, -9.2, 0 + Math.PI], boden: 'stein', umgebung: 0.15, post: { belichtung: 1.0, bloom: { staerke: 0.65, radius: 0.55, schwelle: 0.75 }, ao: { radius: 0.4, staerke: 1.0 }, farbe: { saettigung: 1.05, kontrast: 1.08, waerme: 0.04, schattenTon: [0.0, 0.005, 0.02], vignette: 0.3, anheben: 0.035 } } };
  if (!st.flag('gasthaus_intro')) {
    st.dispatch({ type: 'flag', key: 'gasthaus_intro' });
    setTimeout(() => ui.toast('Geh mit W A S D, sieh dich mit der Maus um. Sprich Leute mit E an.', 6500), 1500);
  }
  return { start: [-4, 4.1, 0], boden: 'stein', umgebung: 0.15, post: { belichtung: 1.0, bloom: { staerke: 0.65, radius: 0.55, schwelle: 0.75 }, ao: { radius: 0.4, staerke: 1.0 }, farbe: { saettigung: 1.05, kontrast: 1.08, waerme: 0.04, schattenTon: [0.0, 0.005, 0.02], vignette: 0.3, anheben: 0.035 } } };
}

// ---------------------------------------------------------------- Gespraeche
async function gesprWirt(c) {
  const { st, f } = c;
  if (c.erstes) {
    const k = await c.sag('Willkommen in der Silbernen Laterne! Du schaust dich um, als hättest du einen Brief mit rotem Siegel in der Tasche. Erstes Jahr an der Akademie?', ['Ja! Ich fange im September an.', 'Woher wissen Sie das?', 'Das geht Sie nichts an.']);
    if (k === 0) { c.bez(5); await c.sag('Das sieht man dir an der Nasenspitze an. Ich bin Fridolin Docke, mir gehört der Laden. Herzlich willkommen!', ['Weiter'], 'freude'); }
    else if (k === 1) { c.bez(2); await c.sag('Fünfunddreißig Jahre hinter dieser Theke, Kind. Die Neuen gucken immer zur Decke und dann zur Hintertür. Ich bin übrigens Fridolin Docke.'); }
    else { c.bez(-10); c.merk('frech'); await c.sag('Na, na. Freundlichkeit kostet nichts, hier drin sowieso nicht. Fridolin Docke, wenn du was brauchst.', ['Weiter'], 'skeptisch'); }
    c.vorgestellt();
  }
  for (;;) {
    const gruss = f.beziehung < -5 ? 'Hm. Was darf es sein?' : f.merk.bestellt ? 'Hat es geschmeckt? Noch etwas?' : 'Was darf es sein?';
    const opts = [...SPEISEKARTE.map((s) => `${s.name} (${fmtGeld(s.preis, true)})`), 'Wie komme ich in die Laternengasse?', 'Erzählen Sie mir vom Gasthaus.', 'Nichts, danke.'];
    const k = await c.sag(gruss, opts, 'neutral');
    if (k < SPEISEKARTE.length) {
      const s = SPEISEKARTE[k];
      if (!st.dispatch({ type: 'bezahlen', betrag: s.preis }) && st.s.geldbeutel < s.preis) { c.E.audio.spiel('fehler'); await c.sag('Das reicht leider nicht ganz. Die Bank ist in der Gasse, gleich am Ende.'); continue; }
      c.E.audio.spiel('muenzen', { n: 3 });
      c.merk('bestellt'); c.bez(2);
      c.E.audio.spiel(s.id === 'punsch' || s.id === 'schoko' ? 'trinken' : 'papier');
      if (s.id === 'schoko') { const p = c.E.augenPos(new THREE.Vector3()); const d = new THREE.Vector3(); c.E.camera.getWorldDirection(d); c.E.funken(p.add(d.multiplyScalar(0.5)).add(new THREE.Vector3(0, -0.2, 0)), { anzahl: 40, farbe: 0xff9a40, tempo: 0.4, leben: 1.5, schwerkraft: 0.3, groesse: 0.03 }); c.E.audio.spiel('funken'); }
      await c.ui.sag('', s.text, ['Weiter']);
      st.dispatch({ type: 'tagebuch', einmal: 'essen_' + s.id, datum: st.datumText(), titel: 'In der Silbernen Laterne', text: `Ich habe ${s.name} probiert. ${s.text}` });
    } else if (k === SPEISEKARTE.length) {
      await c.sag(st.flag('mauer_offen') ? 'Durch den Hof, durch den Torbogen. Du warst ja schon drüben.' : 'Siehst du den großen Mann an der Hintertür? Das ist Lorenz Weidenbusch von der Akademie. Er bringt die Neuen hinüber. Sprich ihn ruhig an.');
      if (!st.flag('mauer_offen')) c.ui.ziel('Sprich mit dem großen Mann an der Hintertür.');
    } else if (k === SPEISEKARTE.length + 1) {
      await c.sag('Die Silberne Laterne steht hier seit gut vierhundert Jahren. Früher war sie der einzige Weg in die Gasse. Und die Laterne über der Tür ist echt Silber, also Finger weg.');
      c.bez(1);
    } else break;
  }
}

async function gesprUhl(c) {
  const { st, f } = c;
  if (c.erstes) {
    await c.sag('Setz dich ruhig, Kind. Die Nadeln beißen nicht. Meistens.');
    c.vorgestellt();
    await c.sag('Margarethe Uhl. Kräuter, Tees und Socken, in dieser Reihenfolge.');
  } else if (st.anzahl('zutaten') || st.anzahl('moerser')) {
    await c.sag('Ah, du warst bei Mechthild! Riecht man. Gut so.', ['Weiter'], 'freude');
  } else {
    await c.sag(f.beziehung > 5 ? 'Da bist du ja wieder. Setz dich.' : 'Hm? Ach, du.');
  }
  for (;;) {
    const k = await c.sag('Was möchtest du wissen?', ['Stricken die Nadeln ganz von allein?', 'Was soll ich in der Gasse unbedingt anschauen?', 'Was für ein Muster wird das?', 'Ich lasse Sie weiterstricken.']);
    if (k === 0) { await c.sag('Natürlich. Ich sage ihnen das Muster, sie machen den Rest. Bei Socken muss man allerdings streng sein, sonst werden es Handschuhe.'); c.bez(2); }
    else if (k === 1) {
      await c.sag('Die Apotheke Zum Goldenen Mörser. Mechthild Salbei hat die besten Kräuter weit und breit. Sag ihr, Margarethe schickt dich. Dann wird sie freundlich. Und billiger.');
      if (!f.merk.tipp) { c.merk('tipp'); c.ui.toast('Gemerkt: In der Apotheke Zum Goldenen Mörser gibt es mit Margarethes Gruß Rabatt.'); }
      c.bez(3);
    } else if (k === 2) { await c.sag('Ein Schal. Für meinen Neffen. Er ist an der Akademie, im vierten Jahr. Vielleicht triffst du ihn ja.', ['Weiter'], 'freude'); c.merk('neffe'); c.bez(2); }
    else break;
  }
}

async function gesprClara(c) {
  const { st, f, figur } = c;
  if (c.erstes) {
    const k = await c.sag('Oh! Hallo. Bist du auch … also, auch neu? An der Akademie?', ['Ja! Ich heiße ' + figur.vorname + '.', 'Kommt drauf an, wer fragt.', 'Ja. Und ich werde bestimmt der Beste im Jahrgang.']);
    if (k === 0) { c.bez(10); }
    else if (k === 1) { c.bez(-2); await c.sag('Äh … ich? Clara.', ['Weiter'], 'staunen'); }
    else { c.bez(-6); c.merk('angeber'); await c.sag('Aha. Na dann.', ['Weiter'], 'skeptisch'); }
    c.vorgestellt();
    const k2 = await c.sag('Ich bin Clara. Clara Wendt. Ich hab so Angst, dass mich der Sortierstein in gar kein Haus steckt. Meine Tante sagt, das ist noch nie passiert, aber was, wenn ich die Erste bin?', ['Mir geht es genauso. Wollen wir zusammenhalten?', 'Das passiert bestimmt nicht.', 'Wäre schon lustig, wenn doch.']);
    if (k2 === 0) { c.bez(15); c.merk('freunde'); await c.sag('Ja! Unbedingt! Dann bin ich nicht allein im Zug.', ['Weiter'], 'freude'); st.dispatch({ type: 'tagebuch', einmal: 'clara', datum: st.datumText(), titel: 'Clara', text: 'Im Gasthaus habe ich Clara Wendt kennengelernt. Sie kommt auch nach Morgenfels und ist genauso aufgeregt wie ich. Wir wollen zusammenhalten.' }); }
    else if (k2 === 1) { c.bez(5); await c.sag('Hoffentlich hast du recht.', ['Weiter'], 'freude'); }
    else { c.bez(-8); c.merk('gemein'); await c.sag('Für dich vielleicht.', ['Weiter'], 'traurig'); }
    return;
  }
  if (f.merk.freunde) await c.sag(`${figur.vorname}! Wir sehen uns bestimmt in der Gasse. Ich muss noch zu den Büchern.`, ['Bis gleich!'], 'freude');
  else if (f.beziehung < 0) await c.sag('Hm. Hallo.', ['Weiter'], 'skeptisch');
  else await c.sag('Mama sagt, wir gehen gleich rüber. Ich bin so aufgeregt!', ['Weiter'], 'freude');
}

async function gesprGrau(c) {
  const { f } = c;
  const n = f.merk.angesprochen || 0;
  c.merk('angesprochen', n + 1);
  if (n === 0) {
    const k = await c.sag('Hm.', ['Guten Tag.', 'Was lesen Sie da?', 'Sie sehen ja schlecht gelaunt aus.']);
    if (k === 0) { c.bez(3); await c.sag('Tag.'); }
    else if (k === 1) { await c.sag('Die Abendeule. In der Laternengasse ist ein Kessel explodiert. Wundert mich nicht. Und jetzt lass mich lesen.'); }
    else { c.bez(-10); await c.sag('Und du siehst aus, als würdest du gleich gehen.', ['Weiter'], 'wut'); }
    c.vorgestellt();
  } else if (f.beziehung >= 3 && !f.merk.tipp) {
    c.merk('tipp');
    await c.sag('Du schon wieder. Na schön, weil du höflich warst: In der Zauberstabwerkstatt lass dich nicht hetzen. Der richtige Stab braucht Zeit. Mehr sage ich nicht.');
    c.bez(5);
  } else if (n < 3) {
    c.bez(-3); await c.sag('Ich lese.', ['Weiter'], 'skeptisch');
  } else {
    c.bez(-5); await c.sag('Fridolin! Kannst du dem Kind da mal etwas zu essen geben, damit es beschäftigt ist?', ['Weiter'], 'wut');
  }
}

async function gesprLorenz(c, h) {
  const { st, figur, p, E } = c;
  if (st.flag('mauer_offen')) { await c.sag('Durch den Bogen, und dann immer geradeaus zur Bank. Ich warte hier und lese ein wenig.'); return; }
  if (c.erstes) {
    const antwort = st.figur('akademie').merk.antwort || '';
    const zitat = antwort.split(/\s+/).slice(0, 6).join(' ');
    await c.sag(`Ah! Du musst ${figur.vorname} ${figur.nachname} sein. Professorin Wendelin hat mir deine Antwort gezeigt. „${zitat}…“ Sehr schön geschrieben.`, ['Weiter'], 'freude');
    c.vorgestellt();
    await c.sag('Ich bin Lorenz Weidenbusch, Archivar der Akademie. Jeden Sommer bringe ich die Neuen hinüber in die Laternengasse. Ohne Führung findet den Eingang niemand.');
  }
  const k = await c.sag('Bereit? Dann komm mit.', ['Ich bin bereit.', 'Ich sehe mich noch ein wenig um.']);
  if (k === 1) { await c.sag('Lass dir Zeit. Ich warte hier.'); c.ui.ziel('Sprich mit Lorenz Weidenbusch, wenn du bereit bist.'); return; }
  st.dispatch({ type: 'flag', key: 'lorenz_fuehrt' });
  c.ui.ziel('Folge Lorenz in den Hinterhof.');
  // Lorenz geht vor, oeffnet die Tuer, stellt sich an die Mauer
  await new Promise((res) => gehe(p, [[4.5, -4.6]], { tempo: 1.1, fertig: res }));
  await h.oeffneTuer();
  await new Promise((res) => gehe(p, [[4.5, -6.0], [5.4, -8.7]], { tempo: 1.1, fertig: res }));
  p.root.rotation.y = Math.PI;
  // Warten, bis der Spieler im Hof ist
  await new Promise((res) => { const iv = setInterval(() => { if (E.spieler.pos.z < -6.4) { clearInterval(iv); res(); } }, 200); });
  E.spieler.steuerbar = false;
  await E.schaueAuf(new THREE.Vector3(4.8, 1.3, -10), 1.0);
  p.root.rotation.y = Math.PI * 0.85;
  await c.sag('Gut aufpassen: drei Steine über dem Fass, zwei nach links … und dann einmal klopfen. Höflich. Die Mauer ist empfindlich.', ['Weiter']);
  // Klopfen
  p.arme[1].rotation.x = -1.6;
  for (let i = 0; i < 3; i++) { E.audio.spiel('stein'); await E.warte(0.35); }
  p.arme[1].rotation.x = 0;
  E.audio.spiel('erfolg');
  setzeAusdruck(p, 'freude');
  await h.mauer.oeffnen(E, h.gasseLicht);
  E.kollider.splice(E.kollider.indexOf(h.mauerKoll), 1);
  st.dispatch({ type: 'flag', key: 'mauer_offen' });
  st.dispatch({ type: 'tagebuch', einmal: 'mauer', datum: st.datumText(), titel: 'Die Mauer', text: 'Lorenz Weidenbusch hat an eine ganz gewöhnliche Mauer geklopft, und die Steine sind einfach zur Seite gerollt. Dahinter lag die Laternengasse.' });
  await c.sag('Willkommen in der Laternengasse! Zuerst zur Zwergenbank Eisenhort, ganz am Ende der Gasse. Ohne Geld kein Kessel. Wenn du alles von der Liste hast, triff mich am Brunnen.', ['Danke!'], 'freude');
  c.bez(8);
  c.ui.ziel('Geh durch den Torbogen in die Laternengasse.');
  E.spieler.steuerbar = true;
  E.sperren();
}

// ---------------------------------------------------------------- Mauer
function baueMauer(sc) {
  const bw = 0.25, bh = 0.085, x0 = 2, x1 = 7, hoehe = 4;
  const geo = new THREE.BoxGeometry(bw - 0.012, bh - 0.012, 0.2);
  const zeilen = Math.ceil(hoehe / bh), spalten = Math.ceil((x1 - x0) / bw) + 1;
  const n = zeilen * spalten;
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
  im.castShadow = true; im.receiveShadow = true;
  const fuge = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, hoehe), new THREE.MeshStandardMaterial({ color: '#5e584e', roughness: 1 }));
  fuge.position.set(4.5, hoehe / 2, -10.12); sc.add(fuge);
  const daten = []; const d = new THREE.Object3D(); const c = new THREE.Color();
  let i = 0;
  for (let r = 0; r < zeilen; r++) for (let s = 0; s < spalten; s++) {
    const x = x0 + s * bw + (r % 2 ? bw / 2 : 0) - bw / 2, y = bh / 2 + r * bh;
    if (x < x0 - 0.05 || x > x1 + 0.05) continue;
    const dx = (x - 4.5) / 1.15;
    const imBogen = Math.abs(dx) < 1 && y < 1.95 + 0.85 * Math.sqrt(Math.max(0, 1 - dx * dx));
    d.position.set(x, y, -10); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix();
    im.setMatrixAt(i, d.matrix);
    c.setHSL(0.03 + Math.random() * 0.02, 0.4 + Math.random() * 0.1, 0.26 + Math.random() * 0.09); im.setColorAt(i, c);
    daten.push({ i, x, y, imBogen, start: x, verz: Math.hypot(x - 4.5, y - 2.2) * 0.35 + Math.random() * 0.15, achse: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize() });
    i++;
  }
  im.count = i; sc.add(im);
  const m = { offen: false, t: -1 };
  m.setze = (k) => {
    for (const b of daten) {
      if (!b.imBogen) continue;
      const kk = Math.max(0, Math.min(1, (k * 2.6 - b.verz)));
      const e = kk * kk * (3 - 2 * kk);
      const ziel = b.x < 4.5 ? Math.min(b.x, 4.5 - 1.15 * Math.sqrt(Math.max(0, 1 - ((b.y - 1.95) / 0.85) ** 2))) - 0.1 : Math.max(b.x, 4.5 + 1.15) + 0.1;
      d.position.set(b.x + (ziel - b.x) * e, b.y + Math.sin(e * Math.PI) * 0.15, -10 - e * 0.25 - Math.sin(e * Math.PI) * 0.3);
      d.quaternion.setFromAxisAngle(b.achse, e * Math.PI * 2);
      d.scale.setScalar(1 - e);
      d.updateMatrix(); im.setMatrixAt(b.i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  m.update = () => {};
  m.oeffnen = (E, licht) => new Promise((res) => {
    let stein = 0;
    E.tween(3.2, (k) => {
      m.setze(k);
      fuge.scale.set(1, 1, 1);
      if (k > stein) { stein += 0.08; E.audio.spiel('stein'); }
      licht.intensity = k * 18;
      bogen(k);
    }, { glatt: false, fertig: () => { m.offen = true; res(); } });
  });
  // Fugenflaeche im Bogenbereich ausblenden: Loch per Alpha-Textur
  const can = document.createElement('canvas'); can.width = 256; can.height = 205; const g = can.getContext('2d');
  const tex = new THREE.CanvasTexture(can); fuge.material.alphaMap = tex; fuge.material.transparent = true; fuge.material.alphaTest = 0.5;
  const bogen = (k) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 205); g.fillStyle = '#000';
    const sx = 256 / 5, sy = 205 / 4; const r = 1.15 * Math.min(1, k * 1.3);
    if (r > 0.01) { g.beginPath(); g.moveTo((2.5 - r) * sx, 205); g.lineTo((2.5 - r) * sx, 205 - 1.95 * sy); g.ellipse(2.5 * sx, 205 - 1.95 * sy, r * sx, 0.85 * sy * (r / 1.15), 0, Math.PI, 0); g.lineTo((2.5 + r) * sx, 205); g.fill(); }
    tex.needsUpdate = true;
  };
  bogen(0);
  m.sofortOffen = () => { m.setze(1); bogen(1); m.offen = true; };
  return m;
}

function gasseTextur() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 368; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 368); gr.addColorStop(0, '#9ab4d0'); gr.addColorStop(0.5, '#f0d8a8'); gr.addColorStop(1, '#6a5a48');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 368);
  // Haeuser links und rechts in Fluchtperspektive
  for (let i = 0; i < 7; i++) {
    const t = i / 7, w = 120 * (1 - t), x = 256 - 240 * (1 - t) - w * 0.2;
    g.fillStyle = `hsl(${20 + i * 15},30%,${40 - i * 2}%)`; g.fillRect(x - w, 60 + t * 120, w, 300 - t * 150);
    g.fillStyle = `hsl(${200 + i * 20},25%,${38 - i * 2}%)`; g.fillRect(512 - x, 60 + t * 120, w, 300 - t * 150);
    g.fillStyle = '#ffd890'; g.fillRect(x - w * 0.7, 200 + t * 60, w * 0.3, 30 * (1 - t)); g.fillRect(512 - x + w * 0.4, 200 + t * 60, w * 0.3, 30 * (1 - t));
  }
  for (let i = 0; i < 12; i++) { const rg = g.createRadialGradient(80 + i * 32, 150 + (i % 3) * 10, 0, 80 + i * 32, 150, 14); rg.addColorStop(0, 'rgba(255,220,140,1)'); rg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = rg; g.fillRect(60 + i * 32, 130, 40, 40); }
  g.fillStyle = 'rgba(40,30,20,0.6)'; for (let i = 0; i < 9; i++) { const x = 150 + Math.random() * 220, s = 10 + Math.random() * 14; g.fillRect(x, 300 - s * 3, s, s * 3); g.beginPath(); g.arc(x + s / 2, 300 - s * 3.3, s * 0.45, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
