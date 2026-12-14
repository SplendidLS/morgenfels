// Zwergenbank Eisenhort: Schalterhalle mit Zwergen am Pult.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { mensch, updateMensch } from '../mensch.js';
import { fmtGeld, HELLER_PRO_TALER, START } from '../data.js';

export const id = 'bank';

export async function bauen(E, opts = {}) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#0e0c0a');
  sc.fog = new THREE.Fog('#1a1610', 18, 45);
  const H = 9;
  B.boden(sc, 16, 16, T.steinplatten({ hell: 78, sat: 4, hue: 40, n: 2, schach: true, seed: 22 }), { pro: 2, z: -7, rau: 0.25 });
  const marmor = B.texMat(T.steinplatten({ hell: 82, sat: 5, hue: 38, n: 2, seed: 23 }), { rau: 0.4, rx: 4, ry: 2 });
  B.wand(sc, 0, -15, 16, H, 0, marmor); B.wand(sc, 0, 1, 16, H, Math.PI, marmor);
  B.wand(sc, -8, -7, 16, H, Math.PI / 2, marmor); B.wand(sc, 8, -7, 16, H, -Math.PI / 2, marmor);
  B.decke(sc, 16, 16, H, B.m('#3a2e22', { rau: 0.8 }), { z: -7 });
  E.box(-8.4, -8, -15, 1); E.box(8, 8.4, -15, 1); E.box(-8, 8, 1, 1.4);
  const gold = B.m('#c9a35a', { metall: 0.9, rau: 0.3 });
  // Saeulen
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -1.5 - i * 3.6;
    B.zylinder(sc, 0.4, 0.45, H, B.m('#e8e2d4', { rau: 0.35 }), s * 6.5, H / 2, z, 20);
    B.quader(sc, 1.1, 0.4, 1.1, gold, s * 6.5, H - 0.2, z); B.quader(sc, 1.1, 0.3, 1.1, B.m('#d8d0c0'), s * 6.5, 0.15, z);
    E.boxUm(s * 6.5, z, 1, 1);
  }
  // Langer Schalter
  const pultM = B.texMat(T.holz({ farbe: [16, 46, 16], dielen: 5 }), { rau: 0.35 });
  B.quader(sc, 12, 1.4, 0.8, pultM, 0, 0.7, -9);
  B.quader(sc, 12.4, 0.08, 1.0, B.m('#2a1a0c', { rau: 0.25 }), 0, 1.44, -9);
  B.quader(sc, 12, 0.12, 0.08, gold, 0, 1.2, -8.58);
  E.box(-6.2, 6.2, -9.5, -8.6);
  // Zwerge am Pult
  const schreiber = [];
  for (let i = 0; i < 5; i++) {
    const x = -4.8 + i * 2.4; if (Math.abs(x) < 0.5) continue;
    const z = mensch({ zwerg: true, groesse: 1.15, haut: ['#d8a888', '#c99470', '#e8c0a0'][i % 3], haar: ['#3b2516', '#8a5a3a', '#d8d4cc', '#1c1410'][i % 4], bart: ['#3b2516', '#8a5a3a', '#d8d4cc', '#1c1410'][i % 4], frisur: 'glatze', robe: '#3a2a4a', akzent: '#c9a35a', brille: i % 2 === 0, sitzt: true });
    z.root.position.set(x, 0.75, -9.8); z.pose = 'schreiben'; sc.add(z.root); schreiber.push(z);
    B.quader(sc, 0.5, 0.04, 0.35, B.m('#efe3c4', { rau: 0.9 }), x, 1.5, -9.05);
    const feder = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.25, 5), B.m('#e8e8e8')); feder.position.set(x + 0.15, 1.6, -9.1); feder.rotation.z = -0.4; sc.add(feder);
    B.quader(sc, 0.25, 0.3, 0.12, B.m('#c8a040', { metall: 0.8, rau: 0.35 }), x - 0.3, 1.63, -9.0); // Muenzwaage
  }
  const bodo = npc(E, {
    id: 'bodo', name: 'Bodo Eisenbart', rolle: 'Schalterzwerg', beschreibung: 'der Zwerg am mittleren Schalter',
    pos: [0, -9.8], y: 0.75, ry: 0, pose: 'schreiben', ausdruck: 'skeptisch', avatar: 'm05', av: { sitzt: true, breite: 1.35, bart: '#8a3b1f', langerBart: true, umhang: { farbe: '#2a3a2a', akzent: '#c9a35a' } },
    aussehen: { zwerg: true, groesse: 1.2, haut: '#d8a888', haar: '#8a3b1f', bart: '#8a3b1f', frisur: 'glatze', robe: '#2a3a2a', akzent: '#c9a35a', brille: true, sitzt: true, nase: 1.3 },
    gespraech: (c) => gesprBodo(c, E),
    radius: 2.4,
  });
  void bodo;
  // Grosse Tuer zu den Stollen
  B.quader(sc, 3.2, 5, 0.3, B.m('#6a4a22', { metall: 0.8, rau: 0.4 }), 0, 2.5, -14.85);
  const rad = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 30), gold); rad.position.set(0, 2.6, -14.65); sc.add(rad);
  // Kronleuchter
  const kerzen = [];
  for (const z of [-4, -11]) {
    const g = new THREE.Group(); g.position.set(0, H - 2, z); sc.add(g);
    for (const r of [1.2, 0.7]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 40), gold); ring.rotation.x = Math.PI / 2; ring.position.y = r === 0.7 ? 0.5 : 0; g.add(ring); for (let i = 0; i < (r > 1 ? 12 : 8); i++) { const a = i / (r > 1 ? 12 : 8) * Math.PI * 2; kerzen.push(B.kerze(g, Math.cos(a) * r, r === 0.7 ? 0.52 : 0.02, Math.sin(a) * r, { h: 0.12 })); } }
    const l = new THREE.PointLight('#ffd090', 26, 18, 1.3); l.position.set(0, H - 2.3, z); sc.add(l);
    if (z === -4) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); }
  }
  sc.add(new THREE.HemisphereLight('#e8d8c0', '#3a2a1a', 0.55));
  // Eingangstuer
  B.quader(sc, 3, 4.5, 0.2, B.m('#8a6a3a', { metall: 0.85, rau: 0.35 }), 0, 2.25, 0.9);
  E.interaktion({ pos: [0, 1.4, 0.4], radius: 2, text: 'Zurück in die Laternengasse', aktion: () => { A.spiel('tuer'); E.spieler.steuerbar = false; E.wechsel('gasse', { von: 'bank' }); } });
  // Wartende Kundschaft
  const kunde = mensch({ haut: '#eccbb0', haar: '#d8d4cc', frisur: 'dutt', robe: '#4a2a3a', hut: true, groesse: 1.6 });
  kunde.root.position.set(-4.8, 0, -7.8); kunde.root.rotation.y = Math.PI; sc.add(kunde.root);
  E.boxUm(-4.8, -7.8, 0.5, 0.5);

  E.jedenFrame((dt, t, sp) => {
    B.flackern(kerzen, t);
    for (const z of schreiber) updateMensch(z, dt, t, sp);
    updateMensch(kunde, dt, t, sp);
  });
  A.musik('bank'); A.ambiente(['uhr']);
  ui.hudZeigen(true);
  if (!st.flag('bank_besucht')) ui.ziel('Sprich mit dem Zwerg am mittleren Schalter.');
  if (opts.vonStollen) return { start: [0, -7.6, 0], boden: 'stein', umgebung: 0.3, post: { belichtung: 1.0, bloom: { staerke: 0, radius: 0.4, schwelle: 1 }, ao: { an: false }, farbe: { waerme: 0, vignette: 0, kontrast: 1, saettigung: 1, koernung: 0, schattenTon: [0, 0, 0], lichterTon: [0, 0, 0] } } };
  return { start: [0, -0.4, 0], boden: 'stein', umgebung: 0.3, post: { belichtung: 1.0, bloom: { staerke: 0, radius: 0.4, schwelle: 1 }, ao: { an: false }, farbe: { waerme: 0, vignette: 0, kontrast: 1, saettigung: 1, koernung: 0, schattenTon: [0, 0, 0], lichterTon: [0, 0, 0] } } };
}

async function gesprBodo(c, E) {
  const { st, f, ui } = c;
  if (c.erstes) {
    await c.sag('Name. Anliegen. Schlüssel. In dieser Reihenfolge, bitte. Wir haben nicht den ganzen Tag. Wir haben genau bis Sonnenuntergang.');
    const k = await c.sag(`Der Name?`, [`${st.s.figur.vorname} ${st.s.figur.nachname}. Guten Tag!`, `${st.s.figur.vorname} ${st.s.figur.nachname}.`]);
    if (k === 0) { c.bez(4); await c.sag('Höflich. Selten bei Menschenkindern. Bodo Eisenbart, zu Diensten.', ['Weiter'], 'neutral'); }
    else await c.sag('Bodo Eisenbart.');
    c.vorgestellt();
  }
  for (;;) {
    const k = await c.sag(f.beziehung > 5 ? 'Was kann die Bank für Sie tun?' : 'Anliegen?', ['Ich möchte Geld aus meinem Verlies holen.', 'Ich möchte Geld einzahlen.', 'Wie funktioniert euer Geld?', 'Nichts, danke.']);
    if (k === 0) {
      if (!st.hat('schluessel')) { await c.sag('Ohne Schlüssel kein Verlies. So ist das Gesetz, und so war es schon immer.'); continue; }
      await c.sag('Schlüssel … Nummer vierhundertzwölf. Echt. Griesgram bringt Sie hinunter. Halten Sie sich gut fest und strecken Sie nichts aus der Lore. Wir zählen die Finger hinterher.', ['Hinunter!']);
      st.dispatch({ type: 'flag', key: 'bank_besucht' });
      E.spieler.steuerbar = false;
      E.wechsel('stollen', { titel: null });
      return;
    }
    if (k === 1) {
      if (st.s.geldbeutel <= 0) { await c.sag('Ihr Beutel ist leer. Wir nehmen keine Luft.'); continue; }
      const b = await ui.betrag('Einzahlen', `Wie viel soll in Verlies ${START.verliesNr}?`, st.s.geldbeutel, HELLER_PRO_TALER, (x) => fmtGeld(x), { ja: 'Einzahlen', nein: 'Doch nicht' });
      if (b > 0) { st.dispatch({ type: 'einzahlen', betrag: b }); E.audio.spiel('muenzen', { n: 6 }); await c.sag(`${fmtGeld(b)}. Gezählt, gewogen, verbucht. Ein Bote bringt es hinunter.`); c.bez(1); }
      continue;
    }
    if (k === 2) {
      await c.sag('Goldene Kronen, silberne Taler, kupferne Heller. Zwanzig Taler sind eine Krone, zwölf Heller ein Taler. Wer das durcheinanderbringt, zahlt zu viel. Wir bringen es nie durcheinander.');
      c.bez(1); continue;
    }
    break;
  }
}
