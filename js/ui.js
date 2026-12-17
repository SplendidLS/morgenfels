// Benutzeroberflaeche: HUD, Dialoge, Laeden, Menue, Briefe, Eingaben. Alles DOM ueber der Canvas.
import { ITEMS, LISTE_GRUPPEN, LADEN, fmtGeld, TRAIT_NAMEN, CHAR_OPTIONEN, HAEUSER } from './data.js';
import { stufe } from './sozial.js';

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class UI {
  constructor(store, audio) {
    this.store = store; this.audio = audio; this.engine = null;
    this.root = $('#ui');
    this.root.innerHTML = `
      <div id="hud" class="aus">
        <div id="hud-oben"><span id="hud-datum"></span><span id="hud-uhr"></span><span id="hud-geld"></span></div>
        <div id="hud-ziel" class="aus"></div>
        <div id="fadenkreuz"></div>
        <div id="hinweis" class="aus"></div>
        <div id="untertitel"></div>
        <div id="toasts"></div>
        <div id="touch-knoepfe"><button id="t-e">E</button><button id="t-menu">☰</button></div>
        <div id="stick" class="aus"><div id="stick-knopf"></div></div>
        <div id="klickhinweis" class="aus">Klicken, um weiterzuspielen</div>
      </div>
      <div id="aktion" class="aus"></div>
      <div id="modal" class="aus"></div>
      <div id="fade"></div>
      <div id="titelkarte" class="aus"></div>`;
    this.modalEl = $('#modal'); this.fadeEl = $('#fade');
    this.stapel = 0;
    $('#t-e').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.engine?.interagiere(); });
    $('#t-menu').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.menue(); });
  }

  offen() { return this.stapel > 0; }
  _oeffnen() {
    this.stapel++;
    this.engine?.entsperren();
    $('#klickhinweis').classList.add('aus');
  }
  _schliessen() {
    this.stapel = Math.max(0, this.stapel - 1);
    if (this.stapel === 0 && this.engine?.spieler.steuerbar) {
      this.engine.sperren();
      if (!this.engine.istTouch) setTimeout(() => { if (!this.engine.gesperrt && !this.offen() && this.engine.spieler.steuerbar) $('#klickhinweis').classList.remove('aus'); }, 400);
    }
  }
  pause() { if (!this.offen()) this.menue(); }

  taste(e) {
    if (e.code === 'Tab' || e.code === 'KeyM') { e.preventDefault(); if (this.menueOffen) this.menueZu(); else if (!this.offen() && this.engine?.spieler.steuerbar) this.menue(); }
    else if (e.code === 'KeyL' && !this.offen() && this.engine?.spieler.steuerbar) this.menue('liste');
    else if (e.code === 'KeyI' && !this.offen() && this.engine?.spieler.steuerbar) this.menue('inventar');
    else if (e.code === 'KeyJ' && !this.offen() && this.engine?.spieler.steuerbar) this.menue('tagebuch');
    else if (e.code === 'Escape' && this.menueOffen) this.menueZu();
    else if ((e.code === 'Space' || e.code === 'Enter') && this._weiterFn) { e.preventDefault(); this._weiterFn(); }
  }

  // ------------------------------------------------------------------ HUD
  hudZeigen(an) { $('#hud').classList.toggle('aus', !an); }
  hud() {
    const s = this.store;
    const d = s.datumText(), u = s.uhrText(), g = fmtGeld(s.s.geldbeutel, true);
    if (d !== this._d) $('#hud-datum').textContent = this._d = d;
    if (u !== this._u) $('#hud-uhr').textContent = this._u = u;
    if (g !== this._g) $('#hud-geld').textContent = '◉ ' + (this._g = g);
  }
  ziel(text) {
    const el = $('#hud-ziel');
    if (!text) { el.classList.add('aus'); return; }
    if (el.dataset.t !== text) { el.dataset.t = text; el.innerHTML = '<span>Ziel</span> ' + esc(text); el.classList.remove('aus'); el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu'); }
  }
  hinweis(text) {
    if (text === this._hinweis) return;
    this._hinweis = text;
    const el = $('#hinweis');
    if (!text) { el.classList.add('aus'); return; }
    el.innerHTML = `<kbd>${this.engine?.istTouch ? 'E' : 'E'}</kbd> ${esc(text)}`;
    el.classList.remove('aus');
  }
  toast(text, dauer = 4200) {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = text;
    $('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('weg'), dauer); setTimeout(() => el.remove(), dauer + 600);
  }
  untertitel(sprecher, text, dauer = 4500) {
    const el = document.createElement('div'); el.className = 'ut';
    el.innerHTML = sprecher ? `<b>${esc(sprecher)}:</b> ${esc(text)}` : esc(text);
    const box = $('#untertitel'); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('weg'), dauer); setTimeout(() => el.remove(), dauer + 700);
  }
  stick(an, x, y, dx, dy) {
    const s = $('#stick');
    s.classList.toggle('aus', !an);
    if (an) { s.style.left = x + 'px'; s.style.top = y + 'px'; $('#stick-knopf').style.transform = `translate(${dx}px,${dy}px)`; }
  }
  // Grosser Aktionsknopf in der Bildmitte unten (z. B. "Fenster oeffnen")
  aktionsknopf(text) {
    return new Promise((res) => {
      const el = $('#aktion');
      el.innerHTML = `<button class="gross">${esc(text)}</button>`;
      el.classList.remove('aus');
      this.engine?.entsperren();
      const b = el.querySelector('button');
      const los = () => { this.audio.start(); this.audio.spiel('klick'); el.classList.add('aus'); el.innerHTML = ''; this._weiterFn = null; res(); };
      b.addEventListener('click', los);
      this._weiterFn = los;
    });
  }

  // ------------------------------------------------------------------ Blenden
  blende(an, dauer = 0.8) {
    return new Promise((res) => {
      this.fadeEl.style.transitionDuration = dauer + 's';
      this.fadeEl.classList.toggle('an', an);
      setTimeout(res, dauer * 1000 + 30);
    });
  }
  async titelkarte(oben, unten = '', dauer = 2.6) {
    const el = $('#titelkarte');
    el.innerHTML = `<div class="tk-oben">${esc(oben)}</div>${unten ? `<div class="tk-unten">${esc(unten)}</div>` : ''}`;
    el.classList.remove('aus');
    await new Promise((r) => setTimeout(r, dauer * 1000));
    el.classList.add('aus');
    await new Promise((r) => setTimeout(r, 600));
  }

  // ------------------------------------------------------------------ Modal-Grundlage
  modal(html, { klasse = '', schliessbar = false } = {}) {
    this._oeffnen();
    const el = document.createElement('div');
    el.className = 'fenster ' + klasse;
    el.innerHTML = html;
    this.modalEl.appendChild(el);
    this.modalEl.classList.remove('aus');
    const zu = () => { if (!el.isConnected) return; el.remove(); if (!this.modalEl.children.length) this.modalEl.classList.add('aus'); this._weiterFn = null; this._schliessen(); };
    if (schliessbar) { const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.onclick = zu; el.prepend(x); }
    return { el, zu };
  }

  // Gespraech: Text mit Schreibmaschineneffekt, dann Antwortoptionen. Gibt den Index zurueck.
  sag(sprecher, text, optionen = ['Weiter'], { figur = null, rolle = '' } = {}) {
    return new Promise((res) => {
      const { el, zu } = this.modal(`
        <div class="dlg-kopf"><span class="dlg-name">${esc(sprecher)}</span>${rolle ? `<span class="dlg-rolle">${esc(rolle)}</span>` : ''}</div>
        <div class="dlg-text"></div>
        <div class="dlg-opt aus"></div>`, { klasse: 'dialog' });
      const tEl = $('.dlg-text', el), oEl = $('.dlg-opt', el);
      if (figur) figur.redet = true;
      let i = 0, fertig = false;
      const voll = () => {
        fertig = true; tEl.innerHTML = esc(text).replace(/\n/g, '<br>');
        if (figur) figur.redet = false;
        oEl.classList.remove('aus');
        this._weiterFn = optionen.length === 1 ? () => waehle(0) : null;
      };
      const tick = () => {
        if (fertig || !el.isConnected) return;
        i += 2; tEl.textContent = text.slice(0, i);
        if (i >= text.length) voll(); else setTimeout(tick, 18);
      };
      tick();
      oEl.innerHTML = optionen.map((o, k) => `<button data-k="${k}">${optionen.length > 1 ? `<span class="nr">${k + 1}</span>` : ''}${esc(o)}</button>`).join('');
      const waehle = (k) => { if (!fertig) { voll(); return; } this.audio.spiel('klick'); zu(); res(k); };
      oEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => waehle(+b.dataset.k)));
      tEl.addEventListener('click', () => { if (!fertig) voll(); });
      this._weiterFn = () => { if (!fertig) voll(); };
      const zahl = (e) => { if (!el.isConnected) { removeEventListener('keydown', zahl); return; } const n = +e.key; if (fertig && n >= 1 && n <= optionen.length) { removeEventListener('keydown', zahl); waehle(n - 1); } };
      addEventListener('keydown', zahl);
    });
  }

  // Freitext-Eingabe
  eingabe(titel, text, { platzhalter = '', mehrzeilig = false, knopf = 'OK', max = 400, vorgabe = '' } = {}) {
    return new Promise((res) => {
      const { el, zu } = this.modal(`
        <h2>${esc(titel)}</h2><p>${esc(text)}</p>
        ${mehrzeilig ? `<textarea maxlength="${max}" rows="6" placeholder="${esc(platzhalter)}">${esc(vorgabe)}</textarea>` : `<input maxlength="${max}" placeholder="${esc(platzhalter)}" value="${esc(vorgabe)}">`}
        <div class="knoepfe"><button class="primär">${esc(knopf)}</button></div>`, { klasse: mehrzeilig ? 'pergament' : '' });
      const f = $(mehrzeilig ? 'textarea' : 'input', el);
      setTimeout(() => f.focus(), 50);
      const ok = () => { const v = f.value.trim(); if (!v) { f.classList.add('wackeln'); setTimeout(() => f.classList.remove('wackeln'), 400); return; } zu(); res(v); };
      $('button', el).onclick = ok;
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !mehrzeilig) ok(); });
    });
  }

  // Auswahl mit Schieberegler (z. B. Geld abheben)
  betrag(titel, text, max, schritt, fmt, { ja = 'Abheben', nein = 'Nichts abheben', start: startWert = null } = {}) {
    return new Promise((res) => {
      const start = startWert != null ? Math.min(max, startWert) : Math.min(max, Math.round(max * 0.5 / schritt) * schritt);
      const { el, zu } = this.modal(`
        <h2>${esc(titel)}</h2><p>${esc(text)}</p>
        <input type="range" min="0" max="${max}" step="${schritt}" value="${start}">
        <div class="betrag">${esc(fmt(start))}</div>
        <div class="knoepfe"><button class="neben">${esc(nein)}</button><button class="primär">${esc(ja)}</button></div>`);
      const r = $('input', el), b = $('.betrag', el);
      r.oninput = () => { b.textContent = fmt(+r.value); this.audio.spiel('klick'); };
      const [neinKnopf, jaKnopf] = el.querySelectorAll('.knoepfe button');
      neinKnopf.onclick = () => { zu(); res(0); };
      jaKnopf.onclick = () => { zu(); res(+r.value); };
    });
  }

  // ------------------------------------------------------------------ Laden
  laden(id, { inhaber = null, aufKauf = null } = {}) {
    return new Promise((res) => {
      const L = LADEN[id], st = this.store;
      const f = st.figur('laden_' + id);
      const gruss = f.getroffen ? L.wieder : L.erst;
      st.dispatch({ type: 'treffen', id: 'laden_' + id, name: L.inhaber, rolle: L.name });
      if (inhaber) inhaber.redet = true;
      setTimeout(() => { if (inhaber) inhaber.redet = false; }, 2200);
      const { el, zu } = this.modal(`
        <div class="laden-kopf"><div><h2>${esc(L.name)}</h2><div class="laden-art">${esc(L.art)} · ${esc(L.inhaber)}</div></div><div class="laden-geld"></div></div>
        <p class="laden-gruss">„${esc(gruss)}“</p>
        <div class="laden-liste"></div>
        <div class="knoepfe"><button class="primär">Laden verlassen</button></div>`, { klasse: 'laden', schliessbar: false });
      const liste = $('.laden-liste', el);
      const zeichne = () => {
        $('.laden-geld', el).textContent = 'Im Beutel: ' + fmtGeld(st.s.geldbeutel);
        liste.innerHTML = L.ids.map((iid) => {
          const it = ITEMS[iid];
          const soll = it.liste;
          const ist = soll ? st.erfuellt(iid) : st.anzahl(iid);
          const gruppeErfuellt = it.gruppe && st.erfuellt(iid) >= 1;
          const tierSchon = it.tier && st.s.haustier;
          const voll = (soll && ist >= soll) || gruppeErfuellt && !soll && false;
          let marke = '';
          if (soll) marke = `<span class="marke ${ist >= soll ? 'ok' : ''}">Liste ${Math.min(ist, soll)}/${soll}</span>`;
          else if (it.gruppe) marke = `<span class="marke ${gruppeErfuellt ? 'ok' : ''}">erfüllt Liste</span>`;
          else if (it.tier) marke = `<span class="marke frei">freiwillig, ein Tier erlaubt</span>`;
          else marke = `<span class="marke frei">nicht auf der Liste</span>`;
          const besitz = st.anzahl(iid) ? `<span class="besitz">im Besitz: ${st.anzahl(iid)}</span>` : '';
          const sperre = tierSchon ? 'disabled title="Du hast schon ein Tier."' : '';
          return `<div class="ware ${voll ? 'gedimmt' : ''}">
            <div class="ware-text"><div class="ware-name">${esc(it.name)}${it.autor ? ` <i>von ${esc(it.autor)}</i>` : ''}</div>
              <div class="ware-info">${marke}${besitz}${it.text ? ` <span class="klein">${esc(it.text)}</span>` : ''}</div></div>
            <div class="ware-preis">${esc(fmtGeld(it.preis, true))}</div>
            <button data-id="${iid}" ${sperre}>Kaufen</button></div>`;
        }).join('');
        liste.querySelectorAll('button[data-id]').forEach((b) => b.onclick = () => kaufe(b.dataset.id));
      };
      const kaufe = async (iid) => {
        const it = ITEMS[iid];
        if (st.s.geldbeutel < it.preis) {
          this.audio.spiel('fehler');
          $('.laden-gruss', el).textContent = st.s.verlies > 0 ? '„Das reicht leider nicht. Die Bank am Ende der Gasse hilft dir sicher weiter.“' : '„Das reicht leider nicht.“';
          return;
        }
        let meta = null;
        if (it.tier) {
          el.parentElement && (el.style.visibility = 'hidden');
          const name = await this.eingabe(`Deine ${it.name}`, 'Welchen Namen gibst du deinem neuen Begleiter?', { platzhalter: 'Name', max: 24 });
          el.style.visibility = '';
          meta = { name };
          st.dispatch({ type: 'haustier', tier: { art: iid, name } });
        }
        st.dispatch({ type: 'kaufen', id: iid, meta });
        this.audio.spiel('kauf');
        $('.laden-gruss', el).textContent = '„' + L.kauf[(Math.random() * L.kauf.length) | 0] + '“';
        aufKauf?.(iid);
        zeichne();
      };
      zeichne();
      $('.knoepfe button', el).onclick = () => { zu(); res(); };
    });
  }

  // ------------------------------------------------------------------ Menue
  menue(tab = 'charakter') {
    if (this.menueOffen) { this.zeigeTab(tab); return; }
    this.menueOffen = true;
    const tabs = [['charakter', 'Charakter'], ['inventar', 'Inventar'], ['liste', 'Einkaufsliste'], ['geld', 'Geld'], ['bekannte', 'Beziehungen'], ['tagebuch', 'Tagebuch'], ['einstellungen', 'Einstellungen'], ['hilfe', 'Steuerung']];
    const { el, zu } = this.modal(`
      <div class="menue-tabs">${tabs.map(([k, n]) => `<button data-tab="${k}">${n}</button>`).join('')}</div>
      <div class="menue-inhalt"></div>
      <div class="knoepfe"><button class="primär weiter">Weiterspielen</button></div>`, { klasse: 'menue' });
    this._menue = { el, zu };
    el.querySelectorAll('.menue-tabs button').forEach((b) => b.onclick = () => { this.audio.spiel('klick'); this.zeigeTab(b.dataset.tab); });
    $('.weiter', el).onclick = () => this.menueZu();
    this.zeigeTab(tab);
  }
  menueZu() { if (!this.menueOffen) return; this.menueOffen = false; this._menue.zu(); }
  zeigeTab(tab) {
    const el = this._menue.el, st = this.store, s = st.s;
    el.querySelectorAll('.menue-tabs button').forEach((b) => b.classList.toggle('aktiv', b.dataset.tab === tab));
    const box = $('.menue-inhalt', el);
    let h = '';
    if (tab === 'charakter') {
      const f = s.figur || {};
      const traits = Object.entries(s.traits).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
      h = `<h2>${esc(f.vorname)} ${esc(f.nachname)}</h2>
        <div class="zeilen">
          <div><span>Größe</span><b>${((f.groesse || 0) * 100).toFixed(0)} cm</b></div>
          <div><span>Haare</span><b><i class="farbe" style="background:${f.haar}"></i>${esc(CHAR_OPTIONEN.frisurNamen[f.frisur] || '')}</b></div>
          <div><span>Augen</span><b><i class="farbe" style="background:${f.augen}"></i></b></div>
          <div><span>Kleidung</span><b><i class="farbe" style="background:${f.pulli}"></i>${st.anzahl('umhang') ? 'Pullover, Arbeitsumhang im Gepäck' : 'Pullover'}</b></div>
          ${s.flags.haus && HAEUSER[s.flags.haus] ? `<div><span>Haus</span><b>${esc(HAEUSER[s.flags.haus].name)}</b></div>` : ''}
          ${s.zauberstab ? `<div><span>Zauberstab</span><b>${esc(s.zauberstab.holz)}, ${esc(s.zauberstab.kern)}, ${s.zauberstab.laenge} cm, ${esc(s.zauberstab.biegsamkeit)}</b></div>` : ''}
          ${s.haustier ? `<div><span>Haustier</span><b>${esc(ITEMS[s.haustier.art].name)} ${esc(s.haustier.name)}</b></div>` : ''}
        </div>
        ${traits.length ? `<h3>Was Meisterin Holm in dir gesehen hat</h3><div class="balken">${traits.map(([k, v]) => `<div><span>${TRAIT_NAMEN[k]}</span><i style="width:${Math.min(100, v * 12)}%"></i></div>`).join('')}</div>` : ''}`;
    } else if (tab === 'inventar') {
      const e = Object.entries(s.inventar);
      const gruppen = {};
      for (const [id, v] of e) { const it = ITEMS[id]; (gruppen[it.kat] ||= []).push([it, v]); }
      h = '<h2>Inventar</h2>' + (e.length ? Object.entries(gruppen).map(([k, l]) => `<h3>${esc(k)}</h3><ul class="inv">${l.map(([it, v]) => `<li><b>${v.anzahl > 1 ? v.anzahl + '× ' : ''}${esc(it.name)}${v.meta?.name ? ' „' + esc(v.meta.name) + '“' : ''}</b>${it.text ? `<span>${esc(it.text)}</span>` : ''}</li>`).join('')}</ul>`).join('') : '<p>Noch leer.</p>')
        + (s.zauberstab ? `<h3>Zauberstab</h3><ul class="inv"><li><b>${esc(s.zauberstab.holz)} mit ${esc(s.zauberstab.kern)}</b><span>${s.zauberstab.laenge} cm, ${esc(s.zauberstab.biegsamkeit)}. ${esc(s.zauberstab.text)}</span></li></ul>` : '');
    } else if (tab === 'liste') {
      h = `<h2>Einkaufsliste für das erste Schuljahr</h2>` + LISTE_GRUPPEN.map((g) => `<h3>${esc(g.titel)}</h3><ul class="liste">${g.ids.map((id) => {
        const it = ITEMS[id], soll = it.liste || 1, ist = st.erfuellt(id);
        return `<li class="${ist >= soll ? 'ok' : ''}"><i>${ist >= soll ? '✓' : ''}</i>${soll > 1 ? soll + ' × ' : ''}${esc(id === 'flaeschchen' ? 'Satz Glas- oder Kristallfläschchen' : it.name)}${it.autor ? ` <em>(${esc(it.autor)})</em>` : ''}${soll > 1 ? ` <small>${Math.min(ist, soll)}/${soll}</small>` : ''}</li>`;
      }).join('')}</ul>${g.hinweis ? `<p class="klein">${esc(g.hinweis)}</p>` : ''}`).join('')
        + `<h3>Außerdem</h3><p class="klein">Schülerinnen und Schüler dürfen eine Eule, eine Katze oder eine Kröte mitbringen.${s.haustier ? ` Erledigt: ${esc(ITEMS[s.haustier.art].name)} „${esc(s.haustier.name)}“.` : ''}</p>`;
    } else if (tab === 'geld') {
      h = `<h2>Geld</h2><div class="zeilen">
        <div><span>Im Geldbeutel</span><b>${fmtGeld(s.geldbeutel)}</b></div>
        <div><span>Im Verlies Nr. 412</span><b>${fmtGeld(s.verlies)}</b></div>
        <div><span>Bisher ausgegeben</span><b>${fmtGeld(s.statistik.ausgegeben)}</b></div></div>
        <p class="klein">1 Krone = 20 Taler, 1 Taler = 12 Heller. Geld abheben kannst du in der Zwergenbank Eisenhort am Ende der Laternengasse.</p>`;
    } else if (tab === 'bekannte') {
      const l = Object.entries(s.figuren).filter(([, f]) => f.name && f.getroffen);
      h = '<h2>Beziehungen</h2>' + (l.length ? `<div class="balken bez">${l.map(([, f]) => {
        const b = f.beziehung, s = stufe(b);
        return `<div><span>${esc(f.name)}<small>${esc(f.rolle || '')}</small></span><i class="${b < 0 ? 'neg' : ''}" style="width:${Math.max(2, Math.min(100, 50 + b / 2))}%;background:${s.farbe}"></i><em style="color:${s.farbe}">${s.name}</em></div>`;
      }).join('')}</div><p class="klein">Beziehungen wachsen langsam. Wenn du jemanden ansiehst, kannst du mit G etwas gemeinsam tun: unterhalten, etwas schenken, Zeit verbringen. Wer dich nicht mag, mit dem kannst du dich versöhnen oder streiten.</p>` : '<p>Du hast noch niemanden kennengelernt.</p>');
    } else if (tab === 'tagebuch') {
      h = '<h2>Tagebuch</h2>' + (s.tagebuch.length ? s.tagebuch.slice().reverse().map((e) => `<div class="eintrag"><div class="e-datum">${esc(e.datum)}</div><div class="e-titel">${esc(e.titel)}</div><p>${esc(e.text)}</p></div>`).join('') : '<p>Noch keine Einträge.</p>');
    } else if (tab === 'einstellungen') {
      const e = s.einstellungen;
      h = `<h2>Einstellungen</h2><div class="einst">
        <label>Musik <input type="range" min="0" max="1" step="0.05" data-k="musik" value="${e.musik}"></label>
        <label>Effekte <input type="range" min="0" max="1" step="0.05" data-k="effekte" value="${e.effekte}"></label>
        <label>Mausempfindlichkeit <input type="range" min="0.3" max="2.5" step="0.05" data-k="maus" value="${e.maus}"></label>
        <label>Grafik und Bildeffekte <select data-k="qualitaet"><option value="hoch">hoch: alle Effekte</option><option value="mittel">mittel: ohne Verschattung</option><option value="niedrig">niedrig: ohne Effekte</option></select></label>
        <label>Kopfwippen beim Gehen <input type="checkbox" data-k="kopfwippen" ${e.kopfwippen ? 'checked' : ''}></label>
        </div>
        <h3>Spielstand</h3>
        <div class="knoepfe links"><button data-a="speichern">Jetzt speichern</button><button data-a="export">Exportieren</button><button data-a="import">Importieren</button><button data-a="neu" class="gefahr">Neues Spiel</button></div>
        <textarea class="exportfeld aus" rows="4"></textarea>`;
    } else if (tab === 'hilfe') {
      h = `<h2>Steuerung</h2><div class="zeilen">
        <div><span>Umsehen</span><b>Maus (ins Bild klicken)</b></div>
        <div><span>Gehen</span><b>W A S D oder Pfeiltasten, Umschalt zum Laufen</b></div>
        <div><span>Sprechen, benutzen</span><b>E</b></div>
        <div><span>Gemeinsam etwas tun (bekannte Figur ansehen)</span><b>G</b></div>
        <div><span>Menü</span><b>Tab, M oder Esc</b></div>
        <div><span>Einkaufsliste / Inventar / Tagebuch</span><b>L / I / J</b></div>
        <div><span>Licht am Zauberstab</span><b>F (sobald du einen hast)</b></div>
        <div><span>Touch</span><b>links ziehen = gehen, rechts ziehen = umsehen</b></div></div>`;
    }
    box.innerHTML = h;
    if (tab === 'einstellungen') this.einstellungenBinden(box);
  }
  einstellungenBinden(box) {
    const st = this.store;
    box.querySelectorAll('[data-k]').forEach((f) => {
      if (f.tagName === 'SELECT') f.value = st.s.einstellungen[f.dataset.k];
      f.onchange = f.oninput = () => {
        const v = f.type === 'checkbox' ? f.checked : f.type === 'range' ? +f.value : f.value;
        st.dispatch({ type: 'einstellung', key: f.dataset.k, wert: v });
        this.audio.lautstaerke();
        if (f.dataset.k === 'qualitaet') this.engine?.resize();
      };
    });
    const feld = $('.exportfeld', box);
    box.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'speichern') { st.speichern(); this.toast('Gespeichert.'); }
      if (a === 'export') { feld.classList.remove('aus'); feld.value = st.exportieren(); feld.select(); this.toast('Text kopieren und sicher aufbewahren.'); }
      if (a === 'import') {
        if (feld.classList.contains('aus')) { feld.classList.remove('aus'); feld.value = ''; feld.placeholder = 'Exportierten Text hier einfügen und erneut auf Importieren klicken'; return; }
        if (st.importieren(feld.value)) location.reload(); else this.toast('Dieser Text ist kein gültiger Spielstand.');
      }
      if (a === 'neu') {
        if (b.dataset.sicher) { st.loeschen(); location.reload(); }
        else { b.dataset.sicher = '1'; b.textContent = 'Wirklich alles löschen?'; }
      }
    });
  }
}
