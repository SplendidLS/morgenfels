// Einstieg: Titelbild, Szenenwechsel, Spielstand.
import { Store } from './state.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Engine } from './engine.js';
import { wappenSVG } from './wappen.js';
import * as erstellung from './szenen/erstellung.js';
import * as zimmer from './szenen/zimmer.js';
import * as gasthaus from './szenen/gasthaus.js';
import * as gasse from './szenen/gasse.js';
import * as bank from './szenen/bank.js';
import * as stollen from './szenen/stollen.js';
import * as werkstatt from './szenen/werkstatt.js';
import * as bahnhof from './szenen/bahnhof.js';
import * as zug from './szenen/zug.js';
import * as see from './szenen/see.js';
import * as halle from './szenen/halle.js';
import * as turm from './szenen/turm.js';

const SZENEN = { erstellung, zimmer, gasthaus, gasse, bank, stollen, werkstatt, bahnhof, zug, see, halle, turm };
const SELBST_BLENDE = new Set(['zimmer', 'stollen', 'zug', 'halle']); // diese Szenen blenden selbst auf

const store = new Store();
const audio = new Audio(store);
const ui = new UI(store, audio);
const E = new Engine(document.getElementById('spiel'), store, ui, audio);
ui.engine = E;
window.__spiel = { E, store, ui }; // fuer Tests und Fehlersuche

let wechselt = false;
E.wechsel = async (id, opts = {}) => {
  if (wechselt) { E._wartenderWechsel = [id, opts]; return; }
  wechselt = true;
  try {
    E.spieler.steuerbar = false;
    E.entsperren();
    if (!opts.ohneBlende) await ui.blende(true, 0.7);
    if (opts.titel) await ui.titelkarte(opts.titel[0], opts.titel[1] || '', 2.4);
    await E.lade(SZENEN[id], opts);
    if (!SELBST_BLENDE.has(id)) await ui.blende(false, 0.9);
    if (E.spieler.steuerbar && !E.istTouch) E.sperren();
  } catch (e) {
    // Absturzschutz: nie mit schwarzem Bild haengen bleiben
    console.error('Szenenwechsel fehlgeschlagen', id, e);
    ui.toast('Hoppla, beim Laden ist etwas schiefgegangen. Ich versuche es noch einmal.', 5000);
    try { await E.lade(SZENEN[id] || SZENEN.gasse, opts); } catch (e2) { console.error(e2); await E.lade(SZENEN.gasse, {}); }
    await ui.blende(false, 0.9);
  } finally {
    wechselt = false;
    if (E._wartenderWechsel) { const [i2, o2] = E._wartenderWechsel; E._wartenderWechsel = null; E.wechsel(i2, o2); }
  }
};

try { navigator.storage?.persist?.(); } catch {}
E.start();

// ---------- Titelbild ----------
const titel = document.createElement('div');
titel.id = 'titel';
const hatStand = store.hatSpielstand();
titel.innerHTML = `${wappenSVG()}
  <h1>Morgenfels</h1>
  <div class="unter">Ein Leben an der Zauberakademie</div>
  <div class="knoepfe">${hatStand ? '<button class="primär weiter">Fortsetzen</button>' : ''}<button class="${hatStand ? '' : 'primär '}neu">${hatStand ? 'Neues Spiel' : 'Spiel beginnen'}</button></div>
  <p class="klein">Teil 1 und 2: Der Brief, die Laternengasse, der Akademie-Express und die Einteilung. Mit Kopfhörern am schönsten. Maus und Tastatur oder Touch.</p>`;
document.body.appendChild(titel);
ui.blende(false, 0.01);

titel.querySelector('.neu').onclick = async (e) => {
  if (hatStand && !e.target.dataset.sicher) { e.target.dataset.sicher = '1'; e.target.textContent = 'Alten Spielstand überschreiben?'; return; }
  audio.start(); audio.spiel('klick');
  store.loeschen();
  titel.remove();
  await E.lade(erstellung);
  await ui.blende(true, 1.2);
  await ui.titelkarte('Ein Sommerabend', 'Irgendwo in einer kleinen Stadt.', 2.6);
  await E.lade(zimmer);
};
titel.querySelector('.weiter')?.addEventListener('click', async () => {
  audio.start(); audio.spiel('klick');
  store.laden();
  titel.remove();
  let id = store.s.szene;
  if (!store.s.figur || id === 'erstellung') { await E.lade(erstellung); await ui.blende(true, 1); return E.lade(zimmer); }
  if (id === 'stollen') id = 'bank';
  if (id === 'halle' && store.s.flags.haus) id = 'turm';
  if (!SZENEN[id]) id = 'gasse';
  await ui.blende(true, 0.01);
  await E.wechsel(id, {});
});

// Testhilfe: ?szene=gasse springt direkt in eine Szene (mit Beispielfigur, falls keine existiert)
const param = new URLSearchParams(location.search);
if (param.get('zeitraffer')) E.zeitfaktor = Math.min(8, +param.get('zeitraffer') || 1); // nur fuer automatische Tests
if (param.get('szene') && SZENEN[param.get('szene')]) {
  titel.remove();
  if (!store.laden() || !store.s.figur) {
    store.dispatch({ type: 'figurSetzen', figur: { vorname: 'Test', nachname: 'Figur', geschlecht: 'w', haut: '#dcae8a', haar: '#6a4226', augen: '#4a7aa3', frisur: 'zopf', gesicht: 'oval', nase: 1, mund: 1, sommersprossen: true, brille: false, groesse: 1.45, statur: 1, pulli: '#24406b' } });
    store.dispatch({ type: 'bekommen', id: 'schluessel' });
  }
  if (param.get('geld')) store.s.geldbeutel = +param.get('geld') * 240;
  if (param.get('stab') && !store.s.zauberstab) store.dispatch({ type: 'zauberstab', stab: { holz: 'Esche', kern: 'Greifenfeder', laenge: 26, biegsamkeit: 'biegsam', text: '', hand: 'rechts', farbe: '#a88a60', traitHaupt: 'mut' } });
  if (param.get('haus')) store.dispatch({ type: 'flag', key: 'haus', wert: param.get('haus') });
  ui.blende(true, 0.01).then(() => E.wechsel(param.get('szene'), {}));
}

window.addEventListener('error', (e) => console.error('Spielfehler:', e.message));
