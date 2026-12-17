// Hilfen fuer Nichtspielerfiguren: Platzieren, Ansprechen, Erinnerung, Beziehung.
import * as THREE from '../vendor/three.module.js';
import { person, updatePerson, setzeAusdruck } from './figures.js';
import { avatar, updateAvatar } from './avatar.js';
import { menue as sozialMenue, stufe } from './sozial.js';

export function npc(E, def) {
  const p = def.avatar ? avatar(def.avatar, { groesse: def.aussehen?.groesse || 1.75, ...(def.av || {}) }) : person(def.aussehen || {});
  const y = def.y || 0;
  p.root.position.set(def.pos[0], y, def.pos[1]);
  p.root.rotation.y = def.ry || 0;
  p.pose = def.pose || 'stehen';
  p.def = def;
  (E.npcs ||= []).push(p);
  E.scene.add(p.root);
  if (def.ausdruck) setzeAusdruck(p, def.ausdruck);
  const kopf = new THREE.Vector3();
  const it = def.gespraech ? E.interaktion({
    pos: new THREE.Vector3(), radius: def.radius || 1.9,
    text: () => { const f = E.store.figur(def.id); return f.getroffen ? `Mit ${def.name} sprechen  ·  ${stufe(f.beziehung || 0).name}${def.sozial === false || E.istTouch ? '' : '  ·  G: Gemeinsam'}` : `Ansprechen: ${def.beschreibung || def.name}`; },
    aktion: () => reden(E, p),
    bedingung: () => (def.bedingung ? def.bedingung() : true),
  }) : null;
  if (it && def.sozial !== false) it.sozial = () => sozialAufruf(E, p);
  E.jedenFrame((dt, t, spPos) => {
    if (p.istAvatar) updateAvatar(p, dt, t, spPos); else updatePerson(p, dt, t, spPos);
    if (it) { p.kopf.getWorldPosition(kopf); it.pos.copy(kopf); it.pos.y -= 0.15; }
  });
  return p;
}

let laeuft = false;
export async function reden(E, p) {
  if (laeuft) return; laeuft = true;
  const st = E.store, def = p.def;
  const auge = E.augenPos(new THREE.Vector3());
  p.blickZiel = auge;
  const altRy = p.root.rotation.y;
  // Stehende Figuren drehen sich zum Spieler
  if (p.pose === 'stehen' && !p.weg) {
    const z = Math.atan2(auge.x - p.root.position.x, auge.z - p.root.position.z);
    let d = z - altRy; d = Math.atan2(Math.sin(d), Math.cos(d));
    E.tween(0.5, (k) => { p.root.rotation.y = altRy + d * k; });
  }
  const pausiert = p.weg; if (pausiert) { p.weg = null; p.laeuft = false; }
  try {
    const f = st.figur(def.id);
    const ctx = {
      E, st, p, f, ui: E.ui, figur: st.s.figur,
      erstes: f.getroffen === 0,
      sag: (text, opts = ['Weiter'], ausdruck) => {
        if (ausdruck) setzeAusdruck(p, ausdruck);
        return E.ui.sag(st.figur(def.id).getroffen || !def.nameErstNachVorstellung ? def.name : def.beschreibung || def.name, text, opts, { figur: p, rolle: st.figur(def.id).getroffen ? def.rolle : '' });
      },
      bez: (delta) => st.dispatch({ type: 'beziehung', id: def.id, delta }),
      merk: (key, wert = true) => st.dispatch({ type: 'merken', id: def.id, key, wert }),
      ausdruck: (a) => setzeAusdruck(p, a),
    };
    const vorgestellt = () => st.dispatch({ type: 'treffen', id: def.id, name: def.name, rolle: def.rolle });
    ctx.vorgestellt = vorgestellt;
    await def.gespraech(ctx);
    if (!st.figur(def.id).getroffen) vorgestellt();
    // Auf Touchgeraeten gibt es keine Taste G: gemeinsame Aktionen am Ende anbieten
    if (E.istTouch && def.sozial !== false && !E.ui.offen()) {
      const k = await E.ui.sag(def.name, 'Möchtest du noch etwas mit ihr oder ihm machen?', ['Gemeinsam etwas tun', 'Nein, danke'], { figur: p });
      if (k === 0) await sozialMenue(E, p);
    }
  } finally {
    setzeAusdruck(p, def.ausdruck || 'neutral');
    p.blickZiel = null; p.redet = false;
    if (pausiert) { p.weg = pausiert; }
    laeuft = false;
  }
}

// Umgebungsgespraech: Zeilen als Untertitel, wenn der Spieler in der Naehe ist
export function hintergrundGespraech(E, pos, radius, zeilen, figuren = {}) {
  let i = 0, warte = 2;
  E.jedenFrame((dt, t, sp) => {
    warte -= dt;
    if (warte > 0 || E.ui.offen()) return;
    const d = Math.hypot(sp.x - pos[0], sp.z - pos[1]);
    if (d > radius) { warte = 1; return; }
    const [wer, text] = zeilen[i % zeilen.length];
    E.ui.untertitel(wer, text, 4200);
    const fig = figuren[wer];
    if (fig) { fig.redet = true; setTimeout(() => { fig.redet = false; }, Math.min(3800, 400 + text.length * 45)); }
    i++; warte = 2.6 + text.length * 0.035;
  });
}

// Taste G: gemeinsame Aktionen mit einer bekannten Figur
let sozialLaeuft = false;
export async function sozialAufruf(E, p) {
  if (sozialLaeuft || laeuft) return; sozialLaeuft = true;
  const auge = E.augenPos(new THREE.Vector3());
  p.blickZiel = auge;
  const pausiert = p.weg; if (pausiert) { p.weg = null; p.laeuft = false; }
  try { await sozialMenue(E, p); }
  finally { p.blickZiel = null; p.redet = false; if (pausiert) p.weg = pausiert; sozialLaeuft = false; }
}
