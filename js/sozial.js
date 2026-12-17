// Beziehungen: Stufen von "Hasst dich" bis "Beste Freunde" und gemeinsame Aktionen (Taste G).
// Beziehungen wachsen langsam: jede Aktion hat eine Ruhezeit in Spielzeit und wirkt nahe den Extremen schwaecher.
import { ITEMS } from './data.js';

export const STUFEN = [
  { min: -999, name: 'Hasst dich', farbe: '#a02020' },
  { min: -69, name: 'Feinde', farbe: '#c04030' },
  { min: -39, name: 'Mag dich nicht', farbe: '#c07040' },
  { min: -11, name: 'Neutral', farbe: '#a09a88' },
  { min: 15, name: 'Mag dich', farbe: '#8ab060' },
  { min: 40, name: 'Gute Freunde', farbe: '#60b070' },
  { min: 65, name: 'Sehr gute Freunde', farbe: '#40b0a0' },
  { min: 88, name: 'Beste Freunde', farbe: '#d8b040' },
];
export function stufe(b) { let s = STUFEN[0]; for (const x of STUFEN) if (b >= x.min) s = x; return s; }

const MIN = 60;
const jetzt = (st) => st.s.uhr.tag * 1440 + Math.floor(st.s.uhr.minuten);

// Beziehung aendern, mit Abschwaechung nahe den Extremen und Hinweis bei neuer Stufe
export function aendern(E, id, delta) {
  const st = E.store, f = st.figur(id), alt = f.beziehung || 0;
  const rest = delta > 0 ? (100 - alt) / 100 : (100 + alt) / 100;
  const d = Math.round(delta * (0.35 + 0.65 * Math.max(0, rest)));
  st.dispatch({ type: 'beziehung', id, delta: d || Math.sign(delta) });
  const neu = st.figur(id).beziehung;
  const s0 = stufe(alt), s1 = stufe(neu);
  if (s0 !== s1) E.ui.toast(`${f.name || 'Beziehung'}: ${s1.name}`, 4500);
  return neu - alt;
}

function bereit(st, id, art, minuten) {
  const m = st.figur(id).merk.sozial?.[art];
  return m == null || jetzt(st) - m >= minuten;
}
function merke(st, id, art) {
  const f = st.figur(id); const s = { ...(f.merk.sozial || {}) }; s[art] = jetzt(st);
  st.dispatch({ type: 'merken', id, key: 'sozial', wert: s });
}

const GESCHENKE = (st) => Object.keys(st.s.inventar).filter((i) => ['Naschwerk', 'Scherzartikel', 'Süßigkeiten'].includes(ITEMS[i]?.kat));

// Saetze je Stimmung; {n} = Vorname des Spielers
const SAETZE = {
  plaudern: {
    gut: ['Schön, dich zu sehen, {n}! Ich habe gerade an dich gedacht.', 'Weißt du, was mir heute passiert ist? Ich erzähle es dir, aber du darfst nicht lachen.', 'Mit dir kann man sich so gut unterhalten.'],
    neutral: ['Oh, hallo. Na, wie geht es dir?', 'Ganz schön was los heute, oder?', 'Und, hast du dich schon eingelebt?'],
    schlecht: ['Was willst du?', 'Ich habe gerade keine Zeit. Jedenfalls nicht für dich.', 'Hm.'],
  },
  zeit: ['Ihr setzt euch zusammen und redet, bis ihr die Zeit vergesst.', 'Ihr lacht über dieselben Dinge. Das tut gut.', 'Ihr teilt euch eine ruhige Ecke und erzählt euch von zu Hause.'],
  geheimnis: ['Das habe ich noch niemandem erzählt … danke, dass du es für dich behältst.', 'Ich vertraue dir. Das ist ein gutes Gefühl.'],
};
const zufall = (l) => l[Math.floor(Math.random() * l.length)];

export async function menue(E, p) {
  const st = E.store, ui = E.ui, A = E.audio, def = p.def, id = def.id;
  const f = st.figur(id);
  if (!f.getroffen) { ui.toast('Ihr kennt euch noch nicht. Sprich die Person zuerst an.'); return; }
  const name = (def.name || '').split(' ')[0];
  const b = f.beziehung || 0, s = stufe(b);
  const opts = [];
  const add = (text, fn) => opts.push([text, fn]);
  const n = st.s.figur.vorname;
  const sprich = (text, ausdruck, wahl = ['Weiter']) => { if (ausdruck) p.ausdruck = ausdruck; return ui.sag(def.name, text.replace('{n}', n), wahl, { figur: p, rolle: s.name }); };

  if (b > -70) add('Unterhalten', async () => {
    if (!bereit(st, id, 'plaudern', 2 * MIN)) { await sprich(b >= 15 ? 'Wir haben doch gerade erst geredet. Später gern wieder!' : 'Wir haben doch gerade erst geredet.', 'neutral'); return; }
    merke(st, id, 'plaudern');
    await sprich(zufall(SAETZE.plaudern[b >= 15 ? 'gut' : b > -12 ? 'neutral' : 'schlecht']), b >= 15 ? 'freude' : b > -12 ? 'neutral' : 'skeptisch');
    const k = await sprich('…', null, ['Zuhören und nachfragen', 'Von dir erzählen', 'Einen Witz machen']);
    const passt = [0.8, 0.6, def.humor === false ? -0.4 : 0.7][k];
    aendern(E, id, b < -11 ? 2 : Math.round(3 * (1 + passt)));
    p.ausdruck = 'freude';
  });
  const gaben = GESCHENKE(st);
  if (gaben.length && b > -70) add('Etwas schenken', async () => {
    if (!bereit(st, id, 'geschenk', 24 * MIN)) { await sprich('Du hast mir heute schon etwas geschenkt. Das ist lieb, aber nicht nötig.', 'freude'); return; }
    const k = await ui.sag('Geschenk', `Was möchtest du ${name} schenken?`, [...gaben.slice(0, 5).map((i) => ITEMS[i].name), 'Doch nichts']);
    if (k >= Math.min(5, gaben.length)) return;
    const i = gaben[k];
    st.dispatch({ type: 'abgeben', id: i });
    merke(st, id, 'geschenk'); A.spiel('papier');
    const mag = !def.mag || def.mag.includes(ITEMS[i].kat) || def.mag.includes(i);
    await sprich(mag ? (b >= 15 ? `Für mich? ${ITEMS[i].name}! Das ist so lieb von dir!` : `Oh … danke. ${ITEMS[i].name}. Damit habe ich nicht gerechnet.`) : 'Danke. Das ist nicht so meins, aber nett gemeint.', mag ? 'freude' : 'neutral');
    aendern(E, id, mag ? (b < -11 ? 6 : 8) : 2);
  });
  if (b >= 15) add('Zeit zusammen verbringen', async () => {
    if (!bereit(st, id, 'zeit', 20 * MIN)) { await sprich('Heute haben wir schon so viel zusammen gemacht. Morgen wieder?', 'freude'); return; }
    merke(st, id, 'zeit');
    await ui.blende(true, 0.6);
    st.dispatch({ type: 'zeit', minuten: st.s.uhr.minuten + 45 });
    await E.warte(0.4);
    await ui.blende(false, 0.6);
    await ui.sag('', zufall(SAETZE.zeit).replace('ihr', 'ihr'), ['Weiter']);
    aendern(E, id, 7);
    p.ausdruck = 'freude';
  });
  if (b >= 40) add('Abklatschen', async () => {
    A.spiel('klick');
    await sprich(zufall(['Ha! Gutes Team!', 'Jawohl!', 'Wir zwei, unschlagbar.']), 'freude');
    if (bereit(st, id, 'abklatschen', 6 * MIN)) { merke(st, id, 'abklatschen'); aendern(E, id, 1); }
  });
  if (b >= 40) add('Ein Geheimnis anvertrauen', async () => {
    if (!bereit(st, id, 'geheimnis', 3 * 24 * MIN)) { await sprich('Du hast mir erst neulich etwas anvertraut. Ich habe es niemandem gesagt.', 'freude'); return; }
    merke(st, id, 'geheimnis');
    await ui.sag('', `Du erzählst ${name} etwas, das sonst niemand weiß.`, ['Weiter']);
    await sprich(zufall(SAETZE.geheimnis), 'freude');
    aendern(E, id, 6);
  });
  if (b >= 65 && !f.merk.freundschaftsband) add('Ein Freundschaftsband schenken', async () => {
    A.spiel('erfolg');
    await sprich(`Ein Freundschaftsband? Für mich? ${n}, das trage ich jeden Tag. Versprochen.`, 'freude');
    st.dispatch({ type: 'merken', id, key: 'freundschaftsband', wert: true });
    st.dispatch({ type: 'tagebuch', datum: st.datumText(), titel: `Freundschaftsband für ${name}`, text: `Ich habe ${name} ein Freundschaftsband geschenkt. Wir sind richtig gute Freunde geworden.` });
    aendern(E, id, 10);
  });
  if (b <= -12) add('Sich versöhnen', async () => {
    if (!bereit(st, id, 'versoehnen', 24 * MIN)) { await sprich('Nicht schon wieder. Lass mir Zeit.', 'skeptisch'); return; }
    merke(st, id, 'versoehnen');
    const k = await sprich(b <= -40 ? 'Was? Du willst dich vertragen? Nach allem?' : 'Na? Was gibt es?', 'skeptisch', ['Es tut mir leid, ehrlich.', 'Können wir neu anfangen?', 'Ach, vergiss es.']);
    if (k === 2) return;
    const klappt = Math.random() < (b <= -70 ? 0.3 : b <= -40 ? 0.55 : 0.8);
    if (klappt) { await sprich('Na gut. Ich versuche es. Aber du musst mir zeigen, dass du es ernst meinst.', 'neutral'); aendern(E, id, 9); }
    else { await sprich('Das glaube ich dir noch nicht.', 'traurig'); aendern(E, id, 2); }
  });
  if (b > -100) add(b <= -40 ? 'Streiten' : 'Provozieren', async () => {
    st.dispatch({ type: 'traits', w: { mut: 1 } });
    if (b <= -40) {
      const k = await sprich('Du schon wieder. Hast du nichts Besseres zu tun?', 'wut', ['Du hast angefangen!', 'Lass mich einfach in Ruhe.', 'Gut, ich gehe.']);
      if (k === 0) { await sprich('Pass bloß auf, was du sagst.', 'wut'); aendern(E, id, -6); } else if (k === 1) { await sprich('Mit Vergnügen.', 'skeptisch'); aendern(E, id, -2); } else { await sprich('Ja, geh nur.', 'skeptisch'); }
    } else {
      await sprich(b >= 15 ? 'Hey! Das war gemein. Ich dachte, wir verstehen uns?' : 'Bitte? Was soll das denn?', b >= 15 ? 'traurig' : 'wut');
      aendern(E, id, -7);
    }
  });
  opts.push(['Nichts', null]);
  const k = await ui.sag(def.name, `${s.name}. Was möchtest du mit ${name} machen?`, opts.map((o) => o[0]), { figur: p, rolle: 'Gemeinsam' });
  const fn = opts[k]?.[1];
  if (fn) await fn();
  p.ausdruck = def.ausdruck || 'neutral';
}
