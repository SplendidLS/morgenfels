// Zauberstabwerkstatt Holm: Persoenlichkeitsquiz, Stabproben mit Missgeschicken, der eigene Stab.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { npc } from '../npc.js';
import { gehe, setzeAusdruck } from '../figures.js';
import { QUIZ, HOLZ, KERN, TRAITS, ITEMS, fmtGeld } from '../data.js';

export const id = 'werkstatt';

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#0b0907');
  sc.fog = new THREE.Fog('#0f0b08', 14, 40);
  const H = 5;
  B.boden(sc, 5, 12, T.holz({ farbe: [24, 36, 18], dielen: 9, seed: 41 }), { pro: 2, z: -6, rau: 0.7 });
  const wm = B.texMat(T.putz({ farbe: '#6a5a48', flecken: 0.2 }), { rx: 2, ry: 2 });
  B.wand(sc, 0, -12, 5, H, 0, wm); B.wand(sc, 0, 0, 5, H, Math.PI, wm);
  B.wand(sc, -2.5, -6, 12, H, Math.PI / 2, wm); B.wand(sc, 2.5, -6, 12, H, -Math.PI / 2, wm);
  B.decke(sc, 5, 12, H, B.m('#241a12', { rau: 0.9 }), { z: -6 });
  E.box(-2.9, -2.0, -12, 0); E.box(2.0, 2.9, -12, 0); E.box(-2.5, 2.5, 0, 0.4); E.box(-2.5, 2.5, -12.4, -12);
  // Regale mit tausenden Schachteln
  const regalM = B.m('#2e1d10', { rau: 0.8 });
  const n = 2600;
  const sch = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), B.m('#ffffff', { rau: 0.85 }), n);
  const d = new THREE.Object3D(); const farben = ['#3a2a1e', '#4a3a2a', '#2a2a2e', '#5a4a3a', '#3e2e2a', '#6a5a46'].map((c) => new THREE.Color(c));
  let i = 0;
  for (const s of [-1, 1]) {
    B.quader(sc, 0.5, H, 9.6, regalM, s * 2.25, H / 2, -6.2);
    for (let b = 0; b < 14 && i < n; b++) {
      const y = 0.15 + b * 0.34;
      B.quader(sc, 0.5, 0.025, 9.6, regalM, s * 1.98, y - 0.02, -6.2, { schatten: false });
      for (let z = -1.5; z > -10.9 && i < n; z -= 0.1 + Math.random() * 0.02) {
        if (Math.random() < 0.05) continue;
        const lang = 0.34 + Math.random() * 0.08;
        d.position.set(s * (2.0 - lang / 2 + 0.2) + (Math.random() - 0.5) * 0.04, y + 0.045 + (Math.random() < 0.3 ? 0.09 : 0), z);
        d.rotation.set(0, (Math.random() - 0.5) * 0.08, 0);
        d.scale.set(lang, 0.085, 0.085); d.updateMatrix(); sch.setMatrixAt(i, d.matrix);
        sch.setColorAt(i, farben[(Math.random() * farben.length) | 0].clone().multiplyScalar(0.8 + Math.random() * 0.5)); i++;
      }
    }
  }
  sch.count = i; sch.castShadow = true; sch.receiveShadow = true; sc.add(sch);
  // Leiter
  const leiter = new THREE.Group(); leiter.position.set(-1.75, 0, -5); leiter.rotation.z = -0.12; sc.add(leiter);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4, 0.05), regalM); h.position.set(0, 2, s * 0.22); leiter.add(h); }
  for (let k = 0; k < 11; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6), regalM); sp.rotation.x = Math.PI / 2; sp.position.set(0, 0.3 + k * 0.35, 0); leiter.add(sp); }
  // Theke
  const thekeM = B.texMat(T.holz({ farbe: [18, 40, 16], dielen: 4 }), { rau: 0.4 });
  B.quader(sc, 3.2, 1.0, 0.7, thekeM, 0, 0.5, -9);
  B.quader(sc, 3.4, 0.06, 0.85, B.m('#1a1008', { rau: 0.3 }), 0, 1.03, -9);
  E.box(-1.7, 1.7, -9.4, -8.6);
  const glocke = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), B.m('#c8a040', { metall: 0.9, rau: 0.25 }));
  glocke.position.set(0.9, 1.06, -8.85); sc.add(glocke);
  // Vase und Schachtelstapel (fuer Missgeschicke)
  const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.11, 0.08], [0.07, 0.22], [0.05, 0.28], [0.07, 0.32]].map(([x, y]) => new THREE.Vector2(x, y)), 16), B.m('#3a6a8a', { rau: 0.2 }));
  vase.position.set(-1.2, 1.06, -9.05); vase.castShadow = true; sc.add(vase);
  const blume = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), B.m('#c03a4a', { rau: 0.8 })); blume.position.set(-1.2, 1.48, -9.05); sc.add(blume);
  const stapel = [];
  for (let k = 0; k < 6; k++) { const b = B.quader(sc, 0.38, 0.09, 0.1, B.m(['#3a2a1e', '#5a4a3a', '#2a2a2e'][k % 3], { rau: 0.85 }), 1.1 + (Math.random() - 0.5) * 0.04, 1.11 + k * 0.09, -9.15, {}); b.rotation.y = (Math.random() - 0.5) * 0.3; stapel.push(b); }
  const papiere = [];
  for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshStandardMaterial({ color: '#b8a888', side: THREE.DoubleSide, roughness: 0.95 })); p.rotation.x = -Math.PI / 2; p.position.set(-0.5 + Math.random() * 0.6, 1.065 + k * 0.002, -9.1 + Math.random() * 0.1); sc.add(p); papiere.push(p); }
  // Licht
  const lampe = new THREE.PointLight('#ffc070', 7, 8, 1.4); lampe.position.set(0, 2.6, -8.6); lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); sc.add(lampe);
  const schirm = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.25, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#3a4a3a', side: THREE.DoubleSide, roughness: 0.6, emissive: '#ffb060', emissiveIntensity: 0.2 })); schirm.position.set(0, 2.75, -8.6); sc.add(schirm);
  const kabel = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, H - 2.8, 4), B.m('#111')); kabel.position.set(0, 2.85 + (H - 2.85) / 2, -8.6); sc.add(kabel);
  const fenster = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshStandardMaterial({ color: '#a8b8c8', emissive: '#c8d4e0', emissiveIntensity: 0.9 })); fenster.position.set(-1.0, 1.7, -0.02); fenster.rotation.y = Math.PI; sc.add(fenster);
  const fl = new THREE.SpotLight('#c8d8f0', 14, 12, 0.5, 0.9, 1.2); fl.position.set(-1, 2.2, -0.3); fl.target.position.set(0, 0, -5); fl.castShadow = true; sc.add(fl, fl.target);
  sc.add(new THREE.HemisphereLight('#c8a888', '#2a1a10', 0.9));
  for (const z of [-3, -6]) { const l = new THREE.PointLight('#ffb870', 3, 6, 1.5); l.position.set(0, 3.4, z); sc.add(l); }
  const kerzen = [B.kerze(sc, -0.4, 1.06, -9.2, { h: 0.18 })];
  // Staub im Licht
  const nS = 220, pa = new Float32Array(nS * 3);
  for (let k = 0; k < nS; k++) { pa[k * 3] = (Math.random() - 0.5) * 4; pa[k * 3 + 1] = Math.random() * 4; pa[k * 3 + 2] = -Math.random() * 11; }
  const staubGeo = new THREE.BufferGeometry(); staubGeo.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const staub = new THREE.Points(staubGeo, new THREE.PointsMaterial({ color: 0xffe8c0, size: 0.014, map: T.glow(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(staub);
  // Tuer hinaus
  B.quader(sc, 1.0, 2.3, 0.08, B.m('#2a1a10', { rau: 0.7 }), 1.3, 1.15, -0.04);
  E.interaktion({ pos: [1.3, 1.3, -0.3], radius: 1.6, text: 'Zurück in die Gasse', aktion: () => { A.spiel('ladenglocke'); E.spieler.steuerbar = false; E.wechsel('gasse', { von: 'werkstatt' }); } });

  // Meisterin Holm
  const holm = npc(E, {
    id: 'holm', name: 'Ilvana Holm', rolle: 'Zauberstabmacherin', beschreibung: 'die Frau hinter der Theke',
    pos: [1.5, -11.4], ry: 0, ausdruck: 'neutral', avatar: 'f14', av: { umhang: { farbe: '#2a2a3a', akzent: '#8a7a5a' } },
    aussehen: { haut: '#e8d0c0', haar: '#d8d4cc', frisur: 'lang', robe: '#2a2a3a', akzent: '#8a7a5a', groesse: 1.62, gesicht: 'schmal', augen: '#7aa3c4', nase: 1.1, statur: 0.9 },
    gespraech: (c) => gesprHolm(c, ctx),
    bedingung: () => ctx.da,
    radius: 2.6,
  });
  const ctx = { E, holm, vase, blume, stapel, papiere, glocke, lampe, da: false };
  if (st.s.zauberstab || st.flag('stab_reserviert')) { holm.root.position.set(0, 0, -9.7); ctx.da = true; }
  E.interaktion({ pos: [0.9, 1.1, -8.85], radius: 1.4, text: 'Glocke läuten', bedingung: () => !ctx.da, aktion: async () => {
    A.spiel('glocke');
    glocke.position.y = 1.08; setTimeout(() => { glocke.position.y = 1.06; }, 120);
    if (ctx.kommt) return; ctx.kommt = true;
    ui.untertitel('', 'Irgendwo zwischen den Regalen raschelt es.');
    await E.warte(1.2);
    await new Promise((res) => gehe(holm, [[1.5, -10.2], [0, -9.75]], { tempo: 0.8, fertig: res }));
    holm.root.rotation.y = 0; ctx.da = true;
    if (!st.figur('holm').getroffen) setTimeout(() => holmSpricht(), 100);
  } });
  const holmSpricht = () => { const it = E.interaktiv.find((x) => x.text && typeof x.text === 'function'); it?.aktion(); };

  E.jedenFrame((dt, t) => {
    B.flackern(kerzen, t);
    const p = staubGeo.attributes.position.array;
    for (let k = 0; k < nS; k++) { p[k * 3 + 1] += dt * 0.02 * Math.sin(t + k); p[k * 3] += dt * 0.015 * Math.cos(t * 0.7 + k); if (p[k * 3 + 1] > 4) p[k * 3 + 1] = 0; }
    staubGeo.attributes.position.needsUpdate = true;
    if (ctx.fliegen) ctx.fliegen(dt);
  });
  A.musik('werkstatt'); A.ambiente(['uhr']);
  ui.hudZeigen(true);
  ui.ziel(st.s.zauberstab ? 'Zurück in die Gasse.' : 'Läute die Glocke auf der Theke.');
  return { start: [0, -0.9, 0], boden: 'holz', umgebung: 0.18, post: { belichtung: 1.1, bloom: { staerke: 0.45, radius: 0.5, schwelle: 0.88 }, ao: { staerke: 1.1, radius: 0.45 }, farbe: { waerme: 0.06, vignette: 0.35, kontrast: 1.08, anheben: 0.04 } } };
}

// ---------------------------------------------------------------- Ablauf mit Meisterin Holm
async function gesprHolm(c, ctx) {
  const { st, E, ui } = c; const A = E.audio, figur = st.s.figur;
  if (st.s.zauberstab) {
    const s = st.s.zauberstab;
    await c.sag(`${s.holz} und ${s.kern}. Ich erinnere mich an jeden Stab, den ich verkauft habe. Pass gut auf ihn auf, dann passt er auf dich auf.`, ['Das werde ich.'], 'freude');
    return;
  }
  if (st.flag('stab_reserviert')) {
    const s = st.s.flags.stab_reserviert;
    if (st.s.geldbeutel < ITEMS.zauberstab.preis) { await c.sag(`Dein Stab aus ${s.holz} wartet noch auf dich. Sieben Kronen. Die Bank ist am Ende der Gasse.`); return; }
    await c.sag(`Da bist du ja. Dein Stab aus ${s.holz} hat schon unruhig in seiner Schachtel gelegen.`, ['Hier sind sieben Kronen.']);
    return bezahlen(c, ctx, s);
  }
  // Erstes Treffen
  c.vorgestellt();
  await c.sag(`Ah. Ein neues Gesicht. ${figur.vorname} ${figur.nachname}, nicht wahr? Ich habe deinen Namen im Buch der Begabten leuchten sehen. Ilvana Holm. Meine Familie baut Zauberstäbe seit 1702.`);
  const grauTipp = st.figur('grau').merk.tipp;
  const k = await c.sag('Der Stab wählt seinen Zauberer, nicht umgekehrt. Damit er dich findet, muss ich dich ein wenig kennenlernen. Erlaubst du ein paar Fragen?', grauTipp ? ['Natürlich.', 'Ich habe gehört, man soll sich hier Zeit lassen.'] : ['Natürlich.', 'Muss das sein?']);
  if (k === 1 && grauTipp) { c.bez(8); await c.sag('Wer hat dir das verraten? … Ach, der alte Grau. Er hat recht. Wir lassen uns Zeit.', ['Weiter'], 'freude'); }
  else if (k === 1) { c.bez(-3); await c.sag('Es muss. Ein falscher Stab ist schlimmer als gar keiner.', ['Weiter'], 'skeptisch'); }
  // Quiz
  const erg = await quiz(ui, A);
  st.dispatch({ type: 'traits', w: erg.w });
  await c.sag('Interessant. Sehr interessant. Warte hier.');
  // Holm holt Schachteln
  const p = ctx.holm;
  await new Promise((res) => gehe(p, [[-1.2, -10.4], [-1.4, -11.2]], { tempo: 1, fertig: res }));
  await E.warte(0.8);
  await new Promise((res) => gehe(p, [[-0.4, -10.2], [0, -9.75]], { tempo: 1, fertig: res }));
  p.root.rotation.y = 0;
  const stab = berechneStab(st.s.traits, erg.hand, figur);
  // Drei Proben
  const proben = [
    { holz: HOLZ[zweitbester(st.s.traits, 3)].name, kern: KERN[zweitbester(st.s.traits, 4)], farbe: '#6a3a2a', effekt: 'stapel' },
    { holz: HOLZ[zweitbester(st.s.traits, 2)].name, kern: KERN[zweitbester(st.s.traits, 5)], farbe: '#8a6a4a', effekt: 'vase' },
    { holz: stab.holz, kern: stab.kern, farbe: stab.farbe, effekt: 'erfolg' },
  ];
  for (let i = 0; i < proben.length; i++) {
    const pr = proben[i];
    await c.sag(i === 0 ? `Versuchen wir diesen hier. ${pr.holz}, ${pr.kern}. Nimm ihn und schwing ihn einmal, ganz locker.` : i === 1 ? `Nein, nein. Dann vielleicht ${pr.holz} mit ${pr.kern}?` : `Hm. Und wenn … Ja. Probier diesen. ${pr.holz} mit ${pr.kern}.`, ['Den Stab nehmen']);
    probeStab(E, pr.farbe, erg.hand);
    await ui.aktionsknopf('Zauberstab schwingen');
    await schwung(E);
    if (pr.effekt === 'stapel') {
      A.spiel('funken'); A.spiel('poltern');
      E.funken(new THREE.Vector3(0.2, 1.4, -8.4), { anzahl: 80, farbe: 0xff4a30, tempo: 2.5, leben: 1.2, groesse: 0.04 });
      flugStapel(ctx);
      setzeAusdruck(p, 'staunen');
      await E.warte(1.4);
      await c.sag('Hoppla. Nein, ganz und gar nicht. Gib ihn mir zurück, schnell.', ['Weiter'], 'staunen');
    } else if (pr.effekt === 'vase') {
      A.spiel('scherben'); A.spiel('wind');
      scherben(ctx, E);
      setzeAusdruck(p, 'traurig');
      await E.warte(1.4);
      await c.sag('Meine Großmutter hat diese Vase getöpfert. Nun ja. Sie mochte sie auch nicht besonders.', ['Das tut mir leid!', 'Ups.']).then((k) => { if (k === 0) c.bez(4); });
    } else {
      A.spiel('erfolg'); A.spiel('funken');
      E.funken(new THREE.Vector3(0.15, 1.3, -8.2), { anzahl: 160, farbe: 0xffd27a, tempo: 1.4, leben: 3, schwerkraft: 0.3, groesse: 0.05, spirale: 4 });
      const l0 = ctx.lampe.intensity;
      E.tween(3, (k) => { ctx.lampe.color.setHSL(0.1, 1, 0.6 + Math.sin(k * Math.PI) * 0.2); ctx.lampe.intensity = l0 + Math.sin(k * Math.PI) * 16; });
      setzeAusdruck(p, 'freude');
      await E.warte(2.2);
      await c.sag(`Da. Spürst du das? Er hat dich gewählt. ${stab.holz}, ${stab.kern}, ${stab.laenge} Zentimeter, ${stab.biegsamkeit}. ${stab.text}`, ['Weiter'], 'freude');
    }
    if (pr.effekt !== 'erfolg') stabWeg(E);
  }
  st.dispatch({ type: 'tagebuch', einmal: 'stabprobe', datum: st.datumText(), titel: 'Bei Meisterin Holm', text: `Der erste Stab hat einen Stapel Schachteln durch den Laden geschleudert, der zweite eine Vase zerspringen lassen. Der dritte hat sich warm angefühlt, wie ein Händedruck.` });
  await zeigeStabkarte(ui, stab);
  return bezahlen(c, ctx, stab);
}

async function bezahlen(c, ctx, stab) {
  const { st, E } = c;
  const preis = ITEMS.zauberstab.preis;
  if (st.s.geldbeutel < preis) {
    st.dispatch({ type: 'flag', key: 'stab_reserviert', wert: stab });
    stabWeg(E);
    await c.sag(`Er kostet ${fmtGeld(preis)}. Du hast nur ${fmtGeld(st.s.geldbeutel)}? Kein Problem. Ich lege ihn für dich zurück. Komm wieder, wenn du bei der Bank warst.`);
    E.ui.ziel('Hol Geld aus der Zwergenbank und kehre zu Meisterin Holm zurück.');
    return;
  }
  st.dispatch({ type: 'bezahlen', betrag: preis });
  E.audio.spiel('kauf');
  st.dispatch({ type: 'zauberstab', stab });
  st.dispatch({ type: 'flag', key: 'stab_reserviert', wert: false });
  st.dispatch({ type: 'tagebuch', einmal: 'stab', datum: st.datumText(), titel: 'Mein Zauberstab', text: `${stab.holz}, ${stab.kern}, ${stab.laenge} cm, ${stab.biegsamkeit}. Meisterin Holm sagt: ${stab.text}` });
  E.handAktualisieren();
  await c.sag('Sieben Kronen, vielen Dank. Und jetzt: Sag einmal leise „Lumina“, wenn du Licht brauchst. Er wird es verstehen.', ['Danke, Meisterin Holm!'], 'freude');
  c.bez(6);
  E.ui.toast('Neuer Zauber: Lumina. Mit F leuchtet die Spitze deines Stabs.', 6500);
  E.ui.ziel(st.listeOffen().length ? 'Kaufe den Rest von der Liste (L).' : 'Alles beisammen! Triff Lorenz am Brunnen.');
}

function quiz(ui, A) {
  return new Promise((res) => {
    const w = {}; let hand = 'rechts', i = 0;
    const { el, zu } = ui.modal('<div class="fortschritt"></div><div class="frage"></div><div class="dlg-opt"></div>', { klasse: 'quiz' });
    const zeig = () => {
      const q = QUIZ[i];
      el.querySelector('.fortschritt').textContent = `Meisterin Holm fragt · ${i + 1} von ${QUIZ.length}`;
      el.querySelector('.frage').textContent = q.f;
      const o = el.querySelector('.dlg-opt');
      o.innerHTML = q.a.map((a, k) => `<button data-k="${k}"><span class="nr">${k + 1}</span>${a.t}</button>`).join('');
      o.querySelectorAll('button').forEach((b) => b.onclick = () => {
        A.spiel('klick');
        const a = q.a[+b.dataset.k];
        for (const [t, v] of Object.entries(a.w)) w[t] = (w[t] || 0) + v;
        if (a.hand) hand = a.hand;
        i++;
        if (i < QUIZ.length) zeig(); else { zu(); res({ w, hand }); }
      });
    };
    zeig();
  });
}

function sortiert(traits) { return TRAITS.slice().sort((a, b) => (traits[b] || 0) - (traits[a] || 0)); }
function zweitbester(traits, n) { return sortiert(traits)[n % TRAITS.length]; }

function berechneStab(traits, hand, figur) {
  const s = sortiert(traits);
  const holz = HOLZ[s[0]], kern = KERN[s[1]];
  const laenge = Math.round(24 + (figur.groesse - 1.32) * 25 + ((traits.mut || 0) % 3));
  const k = (traits.kreativitaet || 0) - (traits.entschlossenheit || 0);
  const biegsamkeit = k > 2 ? 'sehr biegsam' : k > 0 ? 'biegsam' : k < -2 ? 'unnachgiebig' : k < 0 ? 'recht fest' : 'ausgewogen';
  const farben = { Eiche: '#6a4a2a', Schwarzdorn: '#2a1a14', Linde: '#c8a878', Esche: '#a88a60', Walnuss: '#4a2e1a', Kirschbaum: '#8a3a2a', Eibe: '#7a4a2a' };
  return { holz: holz.name, kern, laenge, biegsamkeit, text: holz.text, hand, farbe: farben[holz.name] || '#4a2e1a', traitHaupt: s[0] };
}

function zeigeStabkarte(ui, s) {
  return new Promise((res) => {
    const { el, zu } = ui.modal(`<div class="stabkarte"><div class="klein">Dein Zauberstab</div><div class="stabname">${s.holz} mit ${s.kern}</div>
      <div class="werte"><div><span>Holz</span>${s.holz}</div><div><span>Kern</span>${s.kern}</div><div><span>Länge</span>${s.laenge} cm</div><div><span>Biegsamkeit</span>${s.biegsamkeit}</div></div>
      <p><i>${s.text}</i></p></div><div class="knoepfe"><button class="primär">Weiter</button></div>`);
    el.querySelector('button').onclick = () => { zu(); res(); };
  });
}

function probeStab(E, farbe, hand) {
  const h = E.hand; if (!h) return;
  h.gr.visible = true; h.stab.visible = true;
  h.stabMesh.material = h.stabMesh.material.clone(); h.stabMesh.material.color.set(farbe);
  const links = hand === 'links';
  h.gr.position.x = links ? -0.2 : 0.2;
}
function stabWeg(E) { const h = E.hand; if (h && !E.store.s.zauberstab) { h.gr.visible = false; h.stab.visible = false; } }
async function schwung(E) {
  const h = E.hand; if (!h) return;
  await E.tween(0.18, (k) => { h.gr.rotation.x = 0.05 + k * 0.7; h.gr.position.z = -0.38 + k * 0.08; });
  await E.tween(0.25, (k) => { h.gr.rotation.x = 0.75 - k * 1.3; h.gr.position.z = -0.3 - k * 0.12; });
  E.tween(0.5, (k) => { h.gr.rotation.x = -0.55 + k * 0.6; h.gr.position.z = -0.42 + k * 0.04; });
}

function flugStapel(ctx) {
  const v = ctx.stapel.map(() => new THREE.Vector3((Math.random() - 0.3) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.2) * 3));
  const w = ctx.stapel.map(() => new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8));
  let t = 0;
  ctx.fliegen = (dt) => {
    t += dt; if (t > 3) { ctx.fliegen = null; return; }
    ctx.stapel.forEach((b, i) => {
      v[i].y -= 9.8 * dt; b.position.addScaledVector(v[i], dt);
      b.rotation.x += w[i].x * dt; b.rotation.z += w[i].z * dt;
      if (b.position.y < 0.05) { b.position.y = 0.05; v[i].y *= -0.3; v[i].x *= 0.6; v[i].z *= 0.6; w[i].multiplyScalar(0.5); }
      if (Math.abs(b.position.x) > 1.9) v[i].x *= -0.5;
    });
  };
}
function scherben(ctx, E) {
  ctx.vase.visible = false; ctx.blume.visible = false;
  const sc = E.scene, teile = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.03 + Math.random() * 0.03), ctx.vase.material);
    s.position.copy(ctx.vase.position).add(new THREE.Vector3(0, 0.15, 0)); sc.add(s);
    teile.push({ s, v: new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3) });
  }
  const pap = ctx.papiere.map((p) => ({ p, v: new THREE.Vector3((Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 1.5, 0.5 + Math.random()), r: Math.random() * 5 }));
  let t = 0;
  ctx.fliegen = (dt) => {
    t += dt; if (t > 4) { ctx.fliegen = null; return; }
    for (const q of teile) { q.v.y -= 9.8 * dt; q.s.position.addScaledVector(q.v, dt); q.s.rotation.x += dt * 9; if (q.s.position.y < 0.02) { q.s.position.y = 0.02; q.v.set(0, 0, 0); } }
    for (const q of pap) { q.v.y -= 1.6 * dt; q.v.multiplyScalar(0.99); q.p.position.addScaledVector(q.v, dt); q.p.rotation.z += q.r * dt; q.p.rotation.x = -Math.PI / 2 + Math.sin(t * 4 + q.r) * 0.6; if (q.p.position.y < 0.01) { q.p.position.y = 0.01; q.v.set(0, 0, 0); q.r = 0; q.p.rotation.x = -Math.PI / 2; } }
  };
}
