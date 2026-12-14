// Charaktererstellung mit Live-Vorschau der Figur.
import * as THREE from '../../vendor/three.module.js';
import { avatar, updateAvatar, setzeAussehenMH } from '../avatar.js';
import { FRISUREN } from '../mhkind.js';
import { CHAR_OPTIONEN as O } from '../data.js';
import * as B from '../bau.js';
import * as T from '../textures.js';

export const id = 'erstellung';

export async function bauen(E) {
  const sc = E.scene;
  sc.background = new THREE.Color('#0d0a08');
  sc.fog = new THREE.Fog('#0d0a08', 6, 14);
  const holz = T.holz({ farbe: [26, 40, 24] });
  B.boden(sc, 12, 12, holz, { pro: 2.5 });
  const wm = B.texMat(T.tapete({ grund: '#2e3a34', muster: '#3c4a42' }), { rx: 4, ry: 1.2 });
  B.wand(sc, 0, -3, 12, 4, 0, wm);
  B.buecherregal(sc, -2.2, -2.8, 0, { w: 1.8, h: 2.4 });
  B.buecherregal(sc, 2.6, -2.8, 0, { w: 1.4, h: 2.4, seed: 4 });
  // Spiegel
  const spiegel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.7), new THREE.MeshStandardMaterial({ color: '#8a9aa6', roughness: 0.05, metalness: 1 }));
  spiegel.position.set(0.4, 1.3, -2.96); sc.add(spiegel);
  B.quader(sc, 1.0, 1.8, 0.04, B.m('#6a4a20', { rau: 0.4, metall: 0.4 }), 0.4, 1.3, -2.99);
  const teppich = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), B.texMat(T.stoff({ farbe: '#5a1e1a', muster: 'teppich' }), { rau: 0.95 }));
  teppich.rotation.x = -Math.PI / 2; teppich.position.y = 0.005; teppich.receiveShadow = true; sc.add(teppich);

  sc.add(new THREE.HemisphereLight('#d8c8b0', '#2a1a10', 0.5));
  const key = new THREE.SpotLight('#ffe2b8', 40, 12, 0.6, 0.5, 1.5); key.position.set(2.2, 3.4, 2.2); key.target.position.set(0, 0.9, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); sc.add(key, key.target);
  const rim = new THREE.PointLight('#8ab0ff', 6, 6); rim.position.set(-1.6, 2, -1.2); sc.add(rim);
  const kerzen = [B.kerze(sc, -1.4, 0, -1.6, { h: 0.3, r: 0.04 }), B.kerze(sc, -1.3, 0, -1.75, { h: 0.22, r: 0.035 })];
  const kl = new THREE.PointLight('#ffa050', 3, 5); kl.position.set(-1.35, 0.5, -1.6); sc.add(kl);

  E.spieler.kameraFrei = true;
  const breit = innerWidth > 700;
  E.camera.position.set(breit ? -0.55 : 0, 1.25, 2.4);
  E.camera.lookAt(breit ? -0.55 : 0, 1.0, 0);
  if (!breit) { E.camera.position.set(0, 1.05, 2.6); E.camera.lookAt(0, 1.2, 0); }

  E.audio.musik('erstellung');
  E.audio.ambiente(['feuer']);

  // Startwerte
  const f = Object.assign({
    vorname: '', nachname: '', geschlecht: 'w', haut: O.haut[2], haar: O.haar[2], augen: O.augen[3], frisur: 'lang',
    gesicht: 'oval', nase: 1, mund: 1, sommersprossen: false, brille: false, groesse: 1.45, statur: 1, pulli: O.pulli[1],
  }, E.store.s.figur || {});

  if (!FRISUREN[f.frisur]) f.frisur = f.frisur === 'dutt' ? 'pferdeschwanz' : 'lang';
  let drehung = 0.3;
  const fig = avatar('mh', { groesse: 1.45, aussehen: f });
  fig.ausdruck = 'freude';
  E.testFigur = { fig, f, setze: (o) => { Object.assign(f, o); setzeAussehenMH(fig, f); } };
  sc.add(fig.root);
  const blick = new THREE.Vector3(E.camera.position.x, E.camera.position.y, E.camera.position.z);
  fig.blickZiel = blick;
  const groesseSetzen = () => fig.root.scale.setScalar(f.groesse / 1.45);
  groesseSetzen();
  let warte = null;
  const baueFigur = () => {
    // Aenderungen sammeln und gebuendelt anwenden
    if (warte) return;
    warte = requestAnimationFrame(() => { warte = null; if (fig.bereit) setzeAussehenMH(fig, f); });
  };
  E.jedenFrame((dt, t) => {
    B.flackern(kerzen, t); B.flackerLicht(kl, 3, t);
    if (!ziehen) drehung += dt * 0.12;
    fig.root.rotation.y = Math.sin(drehung) * 0.7;
    updateAvatar(fig, dt, t, blick);
  });

  // Figur per Ziehen drehen
  let ziehen = false, lx = 0;
  const cv = E.canvas;
  const pd = (e) => { ziehen = true; lx = e.clientX; };
  const pm = (e) => { if (ziehen) { drehung += (e.clientX - lx) * 0.01; lx = e.clientX; } };
  const pu = () => { ziehen = false; };
  cv.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu);

  // Formular
  const p = document.createElement('div'); p.id = 'erstellung';
  const sw = (key, liste) => `<div class="swatches" data-k="${key}">${liste.map((c) => `<button style="background:${c}" data-v="${c}" class="${f[key] === c ? 'an' : ''}" aria-label="${c}"></button>`).join('')}</div>`;
  const chips = (key, liste) => `<div class="chips" data-k="${key}">${liste.map(([v, n]) => `<button data-v="${v}" class="${String(f[key]) === String(v) ? 'an' : ''}">${n}</button>`).join('')}</div>`;
  p.innerHTML = `
    <h2>Wer bist du?</h2>
    <p class="klein">Du bist elf Jahre alt. In wenigen Tagen ändert sich alles.</p>
    <div class="reihe zwei"><label><span class="klein">Vorname</span><input id="vn" maxlength="20" value="${f.vorname}" placeholder="Vorname"></label>
      <label><span class="klein">Nachname</span><input id="nn" maxlength="24" value="${f.nachname}" placeholder="Nachname"></label></div>
    <div class="reihe"><span>Anrede im Brief</span>${chips('geschlecht', [['w', 'Liebe …'], ['m', 'Lieber …'], ['d', 'Hallo …']])}</div>
    <div class="reihe"><span>Hautton</span>${sw('haut', O.haut)}</div>
    <div class="reihe"><span>Gesichtsform</span>${chips('gesicht', [['rund', 'rund'], ['oval', 'oval'], ['schmal', 'schmal']])}</div>
    <div class="reihe"><span>Augenfarbe</span>${sw('augen', O.augen)}</div>
    <div class="reihe"><span>Nase</span>${chips('nase', [[0.8, 'klein'], [1, 'mittel'], [1.25, 'markant']])}</div>
    <div class="reihe"><span>Mund</span>${chips('mund', [[0.85, 'schmal'], [1, 'mittel'], [1.2, 'breit']])}</div>
    <div class="reihe"><span>Frisur</span>${chips('frisur', Object.entries(FRISUREN).map(([v, d]) => [v, d.name]))}</div>
    <div class="reihe"><span>Haarfarbe</span>${sw('haar', O.haar)}</div>
    <div class="reihe"><span>Extras</span>${chips('sommersprossen', [[false, 'keine Sommersprossen'], [true, 'Sommersprossen']])}<div style="height:6px"></div>${chips('brille', [[false, 'ohne Brille'], [true, 'Brille']])}</div>
    <div class="reihe"><span>Größe: <b id="gr">${Math.round(f.groesse * 100)} cm</b></span><input type="range" min="1.32" max="1.6" step="0.01" id="groesse" value="${f.groesse}"></div>
    <div class="reihe"><span>Statur</span>${chips('statur', [[0.88, 'schmal'], [1, 'mittel'], [1.14, 'kräftig']])}</div>
    <div class="reihe"><span>Pullover</span>${sw('pulli', O.pulli)}</div>
    <div class="knoepfe"><button class="primär los">Diese Person bin ich</button></div>
    <p class="klein">Figur drehen: im Bild ziehen.</p>`;
  document.body.appendChild(p);
  const setze = (k, v) => { f[k] = v; baueFigur(); E.audio.spiel('klick'); };
  p.querySelectorAll('[data-k]').forEach((grp) => {
    grp.querySelectorAll('button').forEach((b) => b.onclick = () => {
      grp.querySelectorAll('button').forEach((x) => x.classList.remove('an')); b.classList.add('an');
      let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v) && v !== '') v = +v;
      setze(grp.dataset.k, v);
    });
  });
  p.querySelector('#groesse').oninput = (e) => { f.groesse = +e.target.value; p.querySelector('#gr').textContent = Math.round(f.groesse * 100) + ' cm'; groesseSetzen(); };
  E.ui.hudZeigen(false);

  return new Promise((res) => {
    p.querySelector('.los').onclick = () => {
      const vn = p.querySelector('#vn'), nn = p.querySelector('#nn');
      f.vorname = vn.value.trim(); f.nachname = nn.value.trim();
      if (!f.vorname || !f.nachname) {
        [vn, nn].forEach((x) => { if (!x.value.trim()) { x.classList.add('wackeln'); setTimeout(() => x.classList.remove('wackeln'), 400); } });
        E.audio.spiel('fehler'); return;
      }
      E.audio.start();
      E.store.dispatch({ type: 'figurSetzen', figur: { ...f } });
      cv.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu);
      p.remove();
      E.spieler.kameraFrei = false;
      res({ steuerbar: false, fertig: true, post: { bloom: { staerke: 0.5, radius: 0.6, schwelle: 0.7 }, farbe: { waerme: 0.05, vignette: 0.45, kontrast: 1.08 } } });
    };
  });
}
