// Zustand ist die einzige Wahrheit. Aenderungen nur ueber dispatch(aktion).
import { ITEMS, START, TRAITS, LISTE_GRUPPEN, WOCHENTAGE, MONATE } from './data.js';

export const SAVE_KEY = 'morgenfels.spielstand';
export const VERSION = 1;

export function neuerZustand() {
  return {
    version: VERSION,
    erstellt: Date.now(),
    gespeichert: 0,
    figur: null,                 // aus der Charaktererstellung
    szene: 'erstellung',
    flags: {},
    geldbeutel: START.geldbeutel,
    verlies: START.verlies,
    inventar: {},                // id -> { anzahl, meta }
    tagebuch: [],                // { datum, titel, text }
    figuren: {},                 // npc-id -> { getroffen, beziehung, merk: {} }
    traits: Object.fromEntries(TRAITS.map((t) => [t, 0])),
    zauberstab: null,
    haustier: null,              // { art, name }
    // Spielkalender: Tage ab 1.1. des Spieljahres (Montag, 22. Juli = Tag 203)
    uhr: { tag: 203, minuten: 19 * 60 + 40 },
    einstellungen: { musik: 0.45, effekte: 0.8, maus: 1, qualitaet: 'hoch', kopfwippen: true },
    statistik: { schritte: 0, ausgegeben: 0 },
  };
}

// Migration aelterer Speicherstaende
function migriere(s) {
  if (!s || typeof s !== 'object') return null;
  const basis = neuerZustand();
  // fehlende Felder ergaenzen, ohne vorhandene zu ueberschreiben
  for (const k of Object.keys(basis)) if (!(k in s)) s[k] = basis[k];
  for (const k of Object.keys(basis.einstellungen)) if (!(k in s.einstellungen)) s.einstellungen[k] = basis.einstellungen[k];
  s.version = VERSION;
  return s;
}

export class Store {
  constructor() {
    this.s = neuerZustand();
    this.hoerer = new Set();
    this.dirty = false;
  }
  on(fn) { this.hoerer.add(fn); return () => this.hoerer.delete(fn); }
  emit(a) { for (const fn of this.hoerer) fn(a, this.s); }

  dispatch(a) {
    const r = AKTIONEN[a.type];
    if (!r) { console.warn('Unbekannte Aktion', a); return false; }
    const erg = r(this.s, a);
    if (erg !== false) { this.dirty = true; this.emit(a); }
    return erg;
  }

  // ---------- Speichern ----------
  hatSpielstand() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
  }
  speichern() {
    try {
      this.s.gespeichert = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.s));
      this.dirty = false;
      return true;
    } catch (e) { console.warn('Speichern fehlgeschlagen', e); return false; }
  }
  laden() {
    try {
      const roh = localStorage.getItem(SAVE_KEY);
      if (!roh) return false;
      const s = migriere(JSON.parse(roh));
      if (!s) return false;
      this.s = s;
      return true;
    } catch (e) { console.warn('Laden fehlgeschlagen', e); return false; }
  }
  exportieren() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.s)))); }
  importieren(text) {
    try {
      const s = migriere(JSON.parse(decodeURIComponent(escape(atob(text.trim())))));
      if (!s) return false;
      this.s = s; this.speichern(); return true;
    } catch { return false; }
  }
  loeschen() { try { localStorage.removeItem(SAVE_KEY); } catch {} this.s = neuerZustand(); }

  // ---------- Abfragen ----------
  anzahl(id) { return this.s.inventar[id]?.anzahl || 0; }
  hat(id) { return this.anzahl(id) > 0; }
  flag(k) { return !!this.s.flags[k]; }
  figur(id) {
    if (!this.s.figuren[id]) this.s.figuren[id] = { getroffen: 0, beziehung: 0, merk: {} };
    return this.s.figuren[id];
  }
  // Wie viele Stueck eines Listenpostens erfuellt sind (Gruppen wie Glas/Kristall zaehlen gemeinsam)
  erfuellt(id) {
    const it = ITEMS[id];
    if (id === 'zauberstab') return this.s.zauberstab ? 1 : 0;
    if (it.gruppe) {
      return Object.entries(ITEMS).filter(([, v]) => v.gruppe === it.gruppe).reduce((n, [k]) => n + this.anzahl(k), 0);
    }
    return this.anzahl(id);
  }
  listeOffen() {
    const offen = [];
    for (const g of LISTE_GRUPPEN) for (const id of g.ids) {
      const soll = ITEMS[id].liste || 1;
      if (this.erfuellt(id) < soll) offen.push(id);
    }
    return offen;
  }
  datumText() {
    const d = new Date(2026, 0, 1); d.setDate(d.getDate() + this.s.uhr.tag);
    return `${WOCHENTAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
  }
  uhrText() {
    const m = Math.floor(this.s.uhr.minuten) % (24 * 60);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
  }
}

const AKTIONEN = {
  figurSetzen: (s, a) => { s.figur = a.figur; },
  szene: (s, a) => { s.szene = a.id; },
  flag: (s, a) => { s.flags[a.key] = a.wert ?? true; },
  zeit: (s, a) => {
    if (a.tag != null) s.uhr.tag = a.tag;
    if (a.minuten != null) s.uhr.minuten = a.minuten;
    if (a.plus) s.uhr.minuten += a.plus;
    while (s.uhr.minuten >= 1440) { s.uhr.minuten -= 1440; s.uhr.tag++; }
  },
  bekommen: (s, a) => {
    const e = s.inventar[a.id] || (s.inventar[a.id] = { anzahl: 0, meta: null });
    e.anzahl += a.anzahl || 1;
    if (a.meta) e.meta = a.meta;
  },
  abgeben: (s, a) => {
    const e = s.inventar[a.id];
    if (!e || e.anzahl < (a.anzahl || 1)) return false;
    e.anzahl -= a.anzahl || 1;
    if (e.anzahl <= 0) delete s.inventar[a.id];
  },
  // Kauf: prueft Geld, bucht ab, legt ins Inventar
  kaufen: (s, a) => {
    const it = ITEMS[a.id];
    const preis = a.preis ?? it.preis;
    if (s.geldbeutel < preis) return false;
    s.geldbeutel -= preis;
    s.statistik.ausgegeben += preis;
    const e = s.inventar[a.id] || (s.inventar[a.id] = { anzahl: 0, meta: null });
    e.anzahl += 1;
    if (a.meta) e.meta = a.meta;
  },
  bezahlen: (s, a) => {
    if (s.geldbeutel < a.betrag) return false;
    s.geldbeutel -= a.betrag;
    s.statistik.ausgegeben += a.betrag;
  },
  abheben: (s, a) => {
    const b = Math.min(a.betrag, s.verlies);
    if (b <= 0) return false;
    s.verlies -= b; s.geldbeutel += b;
  },
  einzahlen: (s, a) => {
    const b = Math.min(a.betrag, s.geldbeutel);
    if (b <= 0) return false;
    s.geldbeutel -= b; s.verlies += b;
  },
  tagebuch: (s, a) => {
    if (a.einmal && s.tagebuch.some((e) => e.id === a.einmal)) return false;
    s.tagebuch.push({ id: a.einmal || null, datum: a.datum, titel: a.titel, text: a.text });
  },
  treffen: (s, a) => {
    const f = s.figuren[a.id] || (s.figuren[a.id] = { getroffen: 0, beziehung: 0, merk: {} });
    f.getroffen++;
    if (a.name) f.name = a.name;
    if (a.rolle) f.rolle = a.rolle;
  },
  beziehung: (s, a) => {
    const f = s.figuren[a.id] || (s.figuren[a.id] = { getroffen: 0, beziehung: 0, merk: {} });
    f.beziehung = Math.max(-100, Math.min(100, f.beziehung + a.delta));
  },
  merken: (s, a) => {
    const f = s.figuren[a.id] || (s.figuren[a.id] = { getroffen: 0, beziehung: 0, merk: {} });
    f.merk[a.key] = a.wert ?? true;
  },
  traits: (s, a) => { for (const [k, v] of Object.entries(a.w)) s.traits[k] = (s.traits[k] || 0) + v; },
  zauberstab: (s, a) => { s.zauberstab = a.stab; },
  haustier: (s, a) => { s.haustier = a.tier; },
  einstellung: (s, a) => { s.einstellungen[a.key] = a.wert; },
  schritt: (s, a) => { s.statistik.schritte += a.n || 1; },
};
