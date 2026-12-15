// Teil 2, Szene 5: Der Gemeinschaftsraum des eigenen Hauses. Begruessung, Schlafsaal, Ende von Teil 2.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { mensch, updateMensch } from '../mensch.js';
import { zufallsAussehen } from '../mhkind.js';
import { banner, zeichneTier } from '../reise.js';
import { claraAussehen } from './bahnhof.js';
import { HAEUSER } from '../data.js';

export const id = 'turm';
const VERTRAUEN = {
  hirschhorn: { name: 'Jonte Hagedorn', a: { geschlecht: 'm', haar: '#3b2516', frisur: 'strubbelig' } },
  fuchsfeuer: { name: 'Valeska Brandt', a: { geschlecht: 'w', haar: '#1c1410', frisur: 'bob' } },
  eulenlicht: { name: 'Hanna Lindqvist', a: { geschlecht: 'w', haar: '#3b2516', frisur: 'pferdeschwanz', haut: '#dcae8a', augen: '#5a3b22', brille: true } },
  baerenherz: { name: 'Oskar Feldmann', a: { geschlecht: 'm', haar: '#9b6b3c', frisur: 'kurz' } },
};

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  const haus = st.s.flags.haus || 'baerenherz';
  const H = HAEUSER[haus];
  sc.background = new THREE.Color('#080608');
  const R = 7.5, HH = 6;
  // Runder Raum
  B.boden(sc, R * 2, R * 2, T.holz({ farbe: [22, 40, 22], dielen: 10, seed: 12 }), { pro: 2, rau: 0.6 });
  const teppich = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), B.texMat(T.stoff({ farbe: H.farbe, muster: 'rauten', seed: 8 }), { rau: 1, rx: 3, ry: 3 })); teppich.rotation.x = -Math.PI / 2; teppich.position.y = 0.01; sc.add(teppich);
  const wandTex = T.ziegel({ farbe: [28, 16, 36], fuge: '#4a4036', seed: 95, breit: 6, hoch: 12 });
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(R, R, HH, 40, 1, true), B.texMat(wandTex, { rau: 0.9, rx: 10, ry: 2 })); wand.material.side = THREE.BackSide; wand.position.y = HH / 2; wand.receiveShadow = true; sc.add(wand);
  const decke = new THREE.Mesh(new THREE.ConeGeometry(R, 3, 40, 1, true), B.texMat(T.holz({ farbe: [20, 38, 18], dielen: 14, seed: 13 }), { rau: 0.8, rx: 6, ry: 1 })); decke.material.side = THREE.BackSide; decke.position.y = HH + 1.5; sc.add(decke);
  // Kollision: Kreis aus Boxen
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; E.boxUm(Math.cos(a) * (R + 0.3), Math.sin(a) * (R + 0.3), 2.2, 2.2); }
  // Kamin
  const kaminM = B.texMat(T.steinplatten({ hell: 36, sat: 6, hue: 30, n: 2, seed: 96 }), { rau: 0.9, rx: 2, ry: 2 });
  B.quader(sc, 3.2, 3.2, 1.0, kaminM, 0, 1.6, -R + 0.6); B.quader(sc, 2.0, 1.4, 0.8, B.m('#0a0605'), 0, 0.7, -R + 1.0);
  B.quader(sc, 3.6, 0.2, 1.2, kaminM, 0, 3.25, -R + 0.7);
  const fe = B.feuer(sc, 0, 0.15, -R + 1.15, 1.0);
  const feuerL = new THREE.PointLight('#ff9a4a', 10, 12, 1.4); feuerL.position.set(0, 1, -R + 2); feuerL.castShadow = true; feuerL.shadow.mapSize.set(1024, 1024); sc.add(feuerL);
  E.boxUm(0, -R + 0.8, 3.6, 1.6);
  // Wappen ueber dem Kamin
  const wc = document.createElement('canvas'); wc.width = wc.height = 256; const wg = wc.getContext('2d');
  wg.fillStyle = H.farbe; wg.beginPath(); wg.moveTo(28, 20); wg.lineTo(228, 20); wg.lineTo(228, 140); wg.quadraticCurveTo(228, 220, 128, 246); wg.quadraticCurveTo(28, 220, 28, 140); wg.closePath(); wg.fill();
  wg.strokeStyle = '#d8b860'; wg.lineWidth = 8; wg.stroke(); wg.fillStyle = '#f0d890'; wg.strokeStyle = '#f0d890'; wg.lineWidth = 7; wg.lineCap = 'round';
  zeichneTier(wg, H.tier, 128, 130, 0.85);
  const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace;
  const wappen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: 0.4, roughness: 0.6 })); wappen.position.set(0, 4.3, -R + 0.98); sc.add(wappen);
  // Fenster mit Nachthimmel
  const fM = new THREE.MeshStandardMaterial({ color: '#2a3a60', emissive: '#3a5090', emissiveIntensity: 0.8 });
  for (const a of [0.9, 2.2, -0.9, -2.2]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), fM); f.position.set(Math.sin(a) * (R - 0.05), 2.8, -Math.cos(a) * (R - 0.05)); f.lookAt(0, 2.8, 0); sc.add(f);
  }
  // Sessel, Sofa, Tisch, Regale
  const samt = B.texMat(T.stoff({ farbe: H.farbe, muster: 'keins', seed: 3 }), { rau: 1 });
  const holz = B.texMat(T.holz({ farbe: [18, 40, 20], dielen: 4, seed: 15 }), { rau: 0.5 });
  const sessel = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; sc.add(g);
    B.quader(g, 0.9, 0.45, 0.85, samt, 0, 0.22, 0); B.quader(g, 0.9, 0.7, 0.2, samt, 0, 0.75, -0.33);
    for (const s of [-1, 1]) B.quader(g, 0.16, 0.35, 0.85, samt, s * 0.4, 0.55, 0);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    E.boxUm(x, z, 0.9, 0.9);
  };
  sessel(-2.2, -3.2, 0.6); sessel(2.2, -3.2, -0.6); sessel(-3.2, -0.6, 1.3); sessel(3.2, -0.6, -1.3);
  B.tisch(sc, 0, -1.2, { w: 1.2, d: 0.7, h: 0.5, holzMat: holz }); E.boxUm(0, -1.2, 1.2, 0.7);
  for (const a of [1.5, -1.5, 2.6]) B.buecherregal(sc, Math.sin(a) * (R - 0.4), -Math.cos(a) * (R - 0.4), -a + Math.PI, { w: 1.8, h: 2.6, holzMat: holz, seed: Math.round(a * 10) });
  banner(sc, haus, Math.sin(-0.5) * (R - 0.1), 3.6, -Math.cos(-0.5) * (R - 0.1), 0.5, 1.2, 3);
  banner(sc, haus, Math.sin(0.5) * (R - 0.1), 3.6, -Math.cos(0.5) * (R - 0.1), -0.5, 1.2, 3);
  // Tuer zum Schlafsaal (Treppe) und Kerzen
  const tuerA = 2.9;
  const tuer = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), B.texMat(T.holz({ farbe: [20, 42, 16], dielen: 3, seed: 21 }), { rau: 0.6 })); tuer.position.set(Math.sin(tuerA) * (R - 0.04), 1.2, -Math.cos(tuerA) * (R - 0.04)); tuer.lookAt(0, 1.2, 0); sc.add(tuer);
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), new THREE.MeshStandardMaterial({ map: T.schild('Schlafsaal', { breite: 256, hoehe: 64 }) })); schild.position.copy(tuer.position).add(new THREE.Vector3(0, 1.45, 0)).multiplyScalar(1).addScaledVector(tuer.position.clone().setY(0).normalize(), -0.02); schild.lookAt(0, 2.65, 0); sc.add(schild);
  const kerzen = [];
  for (const a of [0.4, -0.4, 1.9, -1.9, 2.5, -2.5]) kerzen.push(B.kerze(sc, Math.sin(a) * (R - 0.25), 2.2, -Math.cos(a) * (R - 0.25)));
  sc.add(new THREE.HemisphereLight('#6a5a7a', '#2a1a10', 0.3));
  const raumL = new THREE.PointLight('#ffd0a0', 6, 16, 1.4); raumL.position.set(0, 4.5, 0); sc.add(raumL);

  // ------------------------------------------------ Figuren
  const vt = VERTRAUEN[haus];
  const vertrauen = npc(E, {
    id: 'vertrauen_' + haus, name: vt.name, rolle: `Vertrauensschüler(in) von ${H.name}`, beschreibung: vt.name,
    pos: [0.8, -4.6], ry: 0.2, avatar: 'mh', av: { groesse: 1.66, umhang: { farbe: '#1a1a20', akzent: H.farbe }, aussehen: zufallsAussehen(611, vt.a) },
    gespraech: (c) => gesprVertrauen(c, E, haus),
    radius: 2.4,
  });
  void vertrauen;
  const andere = [];
  if (haus === 'baerenherz') {
    npc(E, {
      id: 'clara', name: 'Clara Wendt', rolle: 'Erstklässlerin, Bärenherz', beschreibung: 'Clara',
      pos: [-3.0, -0.4], ry: 1.3, pose: 'sitzen', avatar: 'mh', av: { sitzt: true, groesse: 1.42, umhang: { farbe: '#1e1e26', akzent: H.farbe }, aussehen: claraAussehen() },
      gespraech: async (c) => {
        await c.sag(st.flag('teil2_fertig') ? 'Guten Morgen, Schlafmütze! Heute ist der erste Unterrichtstag. Ich bin so aufgeregt!' : 'Ich kann nicht glauben, dass wir wirklich hier sind. Zusammen. Im selben Haus. Gute Nacht, und danke für alles heute.', ['Gute Nacht, Clara.'], 'freude');
      },
      radius: 2.2,
    });
  }
  for (const [x, z, ry, sitzt, seed] of [[2.6, -0.8, -1.3, true, 701], [-1.8, -2.6, 0.6, true, 702], [3.8, 2.6, -2.2, false, 703], [-4.2, 2.2, 2.4, false, 704]]) {
    const m = mensch({ kind: true, seed, sitzt, robe: '#1a1a20', akzent: H.farbe }); m.root.position.set(x, 0, z); m.root.rotation.y = ry; sc.add(m.root); andere.push(m);
  }
  E.interaktion({
    pos: [tuer.position.x, 1.3, tuer.position.z], radius: 2.0, text: () => (st.flag('teil2_fertig') ? 'Zum Schlafsaal' : 'In den Schlafsaal gehen und schlafen'),
    aktion: () => schlafen(E, haus),
  });
  E.jedenFrame((dt, t, sp) => {
    fe.userData.update?.(t); B.flackern(kerzen, t); B.flackerLicht(feuerL, 10, t);
    for (const m of andere) updateMensch(m, dt, t, sp);
  });
  A.musik('turm'); A.ambiente(['feuer', 'wind']);
  ui.hudZeigen(true);
  ui.ziel(st.flag('teil2_fertig') ? 'Sieh dich in deinem Gemeinschaftsraum um.' : `Sprich mit ${vt.name}, dann geh in den Schlafsaal.`);
  return { start: [0, 5.5, 0], boden: 'holz', umgebung: 0.1, post: { belichtung: 1.1, bloom: { staerke: 0.6, radius: 0.55, schwelle: 0.75 }, ao: { radius: 0.4, staerke: 1.0 }, farbe: { saettigung: 1.08, kontrast: 1.08, waerme: 0.08, vignette: 0.35 } } };
}

async function gesprVertrauen(c, E, haus) {
  const { st } = c, H = HAEUSER[haus];
  if (c.erstes) {
    await c.sag(`Willkommen in ${H.name}! Das hier ist unser Gemeinschaftsraum. Der beste im ganzen Schloss, aber das sagen alle Häuser.`, ['Er ist wunderschön.'], 'freude');
    c.vorgestellt();
    const texte = {
      hirschhorn: 'Bei uns zählt Mut. Nicht der laute, sondern der, der dableibt, wenn es schwierig wird.',
      fuchsfeuer: 'Bei uns zählt, was man aus sich macht. Wer etwas erreichen will, findet hier Verbündete.',
      eulenlicht: 'Bei uns zählen Fragen mehr als Antworten. Die Bibliothek ist gleich zwei Stockwerke tiefer.',
      baerenherz: 'Bei uns lässt niemand jemanden im Stich. Wenn du Hilfe brauchst, klopf einfach an irgendeine Tür.',
    };
    await c.sag(texte[haus], ['Das gefällt mir.']);
    await c.sag('Die Schlafsäle sind die Treppe hoch, hinter der Tür mit dem Schild. Euer Gepäck ist schon oben. Morgen früh um acht gibt es Frühstück in der Halle, danach bekommt ihr eure Stundenpläne.', ['Danke!'], 'freude');
    return;
  }
  await c.sag(st.flag('teil2_fertig') ? 'Morgen beginnt der Unterricht. Die Stundenpläne gibt es beim Frühstück.' : 'Ab ins Bett mit dir. Es war ein langer Tag.', ['Gute Nacht.']);
}

async function schlafen(E, haus) {
  const st = E.store, ui = E.ui, A = E.audio;
  if (st.flag('teil2_fertig')) { ui.untertitel('', 'Dein Bett ist frisch gemacht. Für den nächsten Tag ist alles bereit.', 3500); return; }
  E.spieler.steuerbar = false;
  await ui.blende(true, 1.4);
  A.ambiente(['wind']);
  await ui.titelkarte('Der Schlafsaal', 'Ein Himmelbett mit Vorhängen in den Farben deines Hauses. Dein Koffer steht schon davor.', 3.2);
  st.dispatch({ type: 'tagebuch', einmal: 'erste_nacht', datum: st.datumText(), titel: 'Die erste Nacht in Morgenfels', text: `Ich liege im Schlafsaal von ${HAEUSER[haus].name}. Draußen heult der Wind um den Turm, und irgendwo schlägt eine Uhr. Morgen beginnt der Unterricht. Ich kann nicht schlafen vor Aufregung. Doch, eigentlich schon …` });
  st.dispatch({ type: 'flag', key: 'teil2_fertig' });
  st.dispatch({ type: 'zeit', tag: 244, minuten: 7 * 60 + 15 });
  st.speichern();
  A.spiel('erfolg');
  await ui.titelkarte('Ende von Teil 2', 'Du bist an der Akademie Morgenfels angekommen. Der Schulalltag mit Stundenplan und Unterricht folgt in Teil 3.', 5.5);
  await ui.blende(false, 1.4);
  ui.toast('Dein Spielstand ist gespeichert. Du kannst dich im Gemeinschaftsraum umsehen.', 6000);
  ui.ziel('Sieh dich in deinem Gemeinschaftsraum um.');
  A.ambiente(['feuer', 'wind']);
  E.spieler.steuerbar = true;
}
