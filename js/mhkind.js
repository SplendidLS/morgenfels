// Kinderfiguren aus MakeHuman (CC0) auf dem Rocketbox-Skelett: anpassbar über Morph-Targets,
// Haut-, Augen- und Haartexturen sowie austauschbare Frisuren. Wird von avatar.js genutzt.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASIS = 'assets/figuren/mhkind/';
const loader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const texCache = new Map();
const haarCache = new Map();
let infoP = null, modellP = null;

export const FRISUREN = {
  kurz: { datei: 'short02', name: 'Kurz' },
  seitenscheitel: { datei: 'short04', name: 'Seitenscheitel' },
  strubbelig: { datei: 'short01', name: 'Strubbelig' },
  locken: { datei: 'afro01', name: 'Locken' },
  bob: { datei: 'bob02', name: 'Bob' },
  pony: { datei: 'bob01', name: 'Pony' },
  lang: { datei: 'long01', name: 'Lang offen' },
  zopf: { datei: 'braid01', name: 'Zopf' },
  pferdeschwanz: { datei: 'ponytail01', name: 'Pferdeschwanz' },
};
// alte Spielstände
const ALT = { dutt: 'pferdeschwanz' };

const AUGEN = { '#5a3b22': 'brown', '#7a5a2c': 'brownlight', '#3f6e3a': 'green', '#4a7aa3': 'blue', '#7aa3c4': 'lightblue', '#6f7376': 'grey' };

export function mhInfo() {
  if (!infoP) infoP = fetch(BASIS + 'info.json').then((r) => r.json());
  return infoP;
}

function tex(datei, farbe = true) {
  if (!texCache.has(datei)) {
    const t = texLoader.load(BASIS + datei);
    t.flipY = false; t.anisotropy = 4; t.userData.geteilt = true;
    if (farbe) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(datei, t);
  }
  return texCache.get(datei);
}

export async function ladeMHModell() {
  if (!modellP) {
    modellP = (async () => {
      const [gltf] = await Promise.all([loader.loadAsync(BASIS + 'figur.glb'), mhInfo()]);
      gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      return gltf.scene;
    })();
  }
  return modellP;
}

function ladeHaar(datei) {
  if (!haarCache.has(datei)) haarCache.set(datei, loader.loadAsync(BASIS + `haar_${datei}.glb`).then((g) => {
    let mesh = null; g.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    return mesh;
  }));
  return haarCache.get(datei);
}

const lin = (hex) => new THREE.Color(hex);
function luminanz(hex) { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; }

// Materialien einer Figur (pro Figur eigene Instanzen, Texturen geteilt)
function materialien(a) {
  if (a.mhMat) return a.mhMat;
  const M = (o) => new THREE.MeshStandardMaterial(o);
  a.mhMat = {
    mh_haut: M({ roughness: 0.62, metalness: 0 }),
    mh_augen: M({ roughness: 0.4, metalness: 0, color: '#d6d2cc', envMapIntensity: 0.4 }),
    mh_hornhaut: M({ color: '#ffffff', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.08, depthWrite: false }),
    mh_brauen: M({ map: tex('brauen.webp'), transparent: true, depthWrite: false, alphaTest: 0.08, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
    mh_wimpern: M({ map: tex('wimpern.webp'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, color: '#2a1e18' }),
    mh_pulli: M({ map: tex('kleidung.jpg'), normalMap: tex('kleidung_n.jpg', false), roughness: 0.92 }),
    mh_hose: M({ map: tex('kleidung.jpg'), normalMap: tex('kleidung_n.jpg', false), roughness: 0.85, color: '#454655' }),
    mh_schuhe: M({ map: tex('schuhe.jpg'), roughness: 0.5 }),
    mh_haar: M({ alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 }),
  };
  return a.mhMat;
}

// Figur einkleiden: Materialien zuweisen, Frisur anhängen, Formen setzen
export async function kleideMH(a, modell, aussehen) {
  const mat = materialien(a);
  a.mhMeshes = [];
  modell.traverse((o) => {
    if (!o.isMesh) return;
    const ms = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => mat[m.name] || m);
    o.material = Array.isArray(o.material) ? ms : ms[0];
    a.mhMeshes.push(o);
  });
  a.mhKoerper = a.mhMeshes.find((o) => o.name === 'koerper') || a.mhMeshes[0];
  a.mhModell = modell;
  a.mhMorph = {};      // Zielwerte
  a.mhAusdruck = {};   // geglättete Ausdruckswerte
  await setzeAussehenMH(a, aussehen || {});
}

function setzeMorph(a, name, wert) {
  for (const o of a.mhMeshes) {
    const i = o.morphTargetDictionary?.[name];
    if (i !== undefined) o.morphTargetInfluences[i] = wert;
  }
  if (a.mhHaar) { const i = a.mhHaar.morphTargetDictionary?.[name]; if (i !== undefined) a.mhHaar.morphTargetInfluences[i] = wert; }
}

export async function setzeAussehenMH(a, f) {
  const info = await mhInfo();
  const mat = materialien(a);
  a.mhAussehen = { ...f };
  // Haut: Grundtextur nach Helligkeit, Farbe als Faktor
  const hautHex = f.haut || '#eccbb0';
  const L = luminanz(hautHex);
  const ton = L > 0.62 ? 'hell' : L > 0.36 ? 'mittel' : 'dunkel';
  mat.mh_haut.map = tex(`haut_${ton}${f.sommersprossen ? '_sp' : ''}.jpg`);
  const ziel = new THREE.Color(hautHex), basis = new THREE.Color().setRGB(...info.hautMittel[ton], THREE.SRGBColorSpace);
  mat.mh_haut.color.setRGB(Math.min(1.6, ziel.r / basis.r), Math.min(1.6, ziel.g / basis.g), Math.min(1.6, ziel.b / basis.b));
  mat.mh_haut.needsUpdate = true;
  // Augen
  const auge = AUGEN[f.augen] || naechsteAugenfarbe(f.augen);
  mat.mh_augen.map = tex(`auge_${auge}.jpg`); mat.mh_augen.needsUpdate = true;
  // Haarfarbe (Brauen etwas dunkler)
  const haar = lin(f.haar || '#6a4226');
  mat.mh_haar.color.copy(haar);
  mat.mh_brauen.color.copy(haar).multiplyScalar(0.7);
  mat.mh_pulli.color.set(f.pulli || '#24406b');
  // Formen
  const m = {};
  m.weiblich = f.geschlecht === 'w' ? 1 : 0;
  m.maennlich = f.geschlecht === 'm' ? 1 : 0;
  const st = f.statur ?? 1;
  m.schlank = st < 1 ? Math.min(1, (1 - st) / 0.12) : 0;
  m.kraeftig = st > 1 ? Math.min(1, (st - 1) / 0.14) : 0;
  m.gesicht_rund = f.gesicht === 'rund' ? 1 : 0;
  m.gesicht_schmal = f.gesicht === 'schmal' ? 1 : 0;
  const n = f.nase ?? 1, mu = f.mund ?? 1;
  m.nase_klein = n < 1 ? Math.min(1, (1 - n) / 0.2) : 0;
  m.nase_markant = n > 1 ? Math.min(1, (n - 1) / 0.25) : 0;
  m.mund_schmal = mu < 1 ? Math.min(1, (1 - mu) / 0.15) : 0;
  m.mund_breit = mu > 1 ? Math.min(1, (mu - 1) / 0.2) : 0;
  a.mhMorph = m;
  for (const [k, v] of Object.entries(m)) setzeMorph(a, k, v);
  // Frisur
  const fr = FRISUREN[ALT[f.frisur] || f.frisur] || FRISUREN.kurz;
  if (a.mhHaarDatei !== fr.datei) {
    a.mhHaarDatei = fr.datei;
    const vorlage = await ladeHaar(fr.datei);
    if (a.mhHaarDatei !== fr.datei) return; // inzwischen anders gewählt
    if (a.mhHaar) { a.mhHaar.parent?.remove(a.mhHaar); }
    const h = vorlage.clone();
    const knochen = {}; a.mhModell.traverse((o) => { if (o.isBone) knochen[o.name] = o; });
    const skel = new THREE.Skeleton(vorlage.skeleton.bones.map((b) => knochen[b.name]), vorlage.skeleton.boneInverses);
    h.material = mat.mh_haar;
    mat.mh_haar.map = tex(`haar_${fr.datei}.webp`); mat.mh_haar.needsUpdate = true;
    h.castShadow = true; h.frustumCulled = false;
    a.mhKoerper.parent.add(h);
    h.bind(skel, a.mhKoerper.bindMatrix);
    a.mhHaar = h;
    for (const [k, v] of Object.entries(a.mhMorph)) setzeMorph(a, k, v);
  }
  // Brille
  setzeBrille(a, !!f.brille);
}

function naechsteAugenfarbe(hex) {
  if (!hex) return 'brown';
  const c = new THREE.Color(hex); let best = 'brown', bd = 1e9;
  for (const [h, n] of Object.entries(AUGEN)) {
    const d = new THREE.Color(h); const e = (d.r - c.r) ** 2 + (d.g - c.g) ** 2 + (d.b - c.b) ** 2;
    if (e < bd) { bd = e; best = n; }
  }
  return best;
}

function setzeBrille(a, an) {
  if (!an) { if (a.mhBrille) a.mhBrille.visible = false; return; }
  if (a.mhBrille) { a.mhBrille.visible = true; return; }
  // Brille im Koordinatensystem des Kopfknochens aufbauen (aus der Ruhepose, unabhängig von der Animation)
  const sk = a.mhKoerper.skeleton;
  const ix = (n) => sk.bones.findIndex((b) => b.name === n);
  const iK = ix('Bip01_Head'), iL = ix('Bip01_LEye'), iR = ix('Bip01_REye');
  if (iK < 0 || iL < 0 || iR < 0) return;
  const ruhe = (i) => sk.boneInverses[i].clone().invert();
  const kInv = sk.boneInverses[iK];
  const pL = new THREE.Vector3().setFromMatrixPosition(ruhe(iL)).applyMatrix4(kInv);
  const pR = new THREE.Vector3().setFromMatrixPosition(ruhe(iR)).applyMatrix4(kInv);
  const rot = new THREE.Matrix4().extractRotation(kInv);
  const vorn = new THREE.Vector3(0, 0, 1).applyMatrix4(rot).normalize();
  const xA = pL.clone().sub(pR).normalize();
  const yA = new THREE.Vector3().crossVectors(vorn, xA).normalize();
  const zA = new THREE.Vector3().crossVectors(xA, yA).normalize();
  const g = new THREE.Group();
  g.matrix.makeBasis(xA, yA, zA).setPosition(pL.clone().add(pR).multiplyScalar(0.5));
  g.matrix.decompose(g.position, g.quaternion, g.scale);
  const m = new THREE.MeshStandardMaterial({ color: '#8a7350', roughness: 0.3, metalness: 0.8 });
  const abst = pL.distanceTo(pR), r = abst * 0.3;
  for (const sx of [1, -1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0024, 8, 32), m);
    ring.position.set(sx * abst / 2, -0.004, 0.034); g.add(ring);
    const buegel = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0026, 0.085), m);
    buegel.position.set(sx * (abst / 2 + r + 0.004), 0.0, -0.01); g.add(buegel);
    const gelenk = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0026, 0.0026), m);
    gelenk.position.set(sx * (abst / 2 + r), 0.0, 0.034); g.add(gelenk);
  }
  const steg = new THREE.Mesh(new THREE.TorusGeometry(abst / 2 - r, 0.0022, 6, 12, Math.PI), m);
  steg.position.set(0, -0.001, 0.036); g.add(steg);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  sk.bones[iK].add(g);
  a.mhBrille = g;
}

// Ausdruck, Blinzeln und Sprechen über Morph-Targets
const AUSDRUCK = { freude: { laecheln: 0.9 }, staunen: { staunen: 1, mund_auf: 0.25 }, skeptisch: { skeptisch: 1 }, traurig: { traurig: 1 }, wut: { skeptisch: 0.6, traurig: 0.3 }, neutral: {} };
const AUSDRUCK_NAMEN = ['laecheln', 'staunen', 'skeptisch', 'traurig'];
export function updateMHGesicht(a, dt) {
  const ziel = AUSDRUCK[a.ausdruck] || {};
  for (const n of AUSDRUCK_NAMEN) {
    const z = ziel[n] || 0, v = a.mhAusdruck[n] || 0;
    const nv = v + (z - v) * Math.min(1, dt * 5);
    if (Math.abs(nv - v) > 1e-4 || a.mhAusdruck[n] === undefined) { a.mhAusdruck[n] = nv; setzeMorph(a, n, nv); }
  }
  // Sprechen
  const off = a.redet ? Math.max(0, Math.sin(a.phase * 13) * 0.5 + Math.sin(a.phase * 21) * 0.5) : 0;
  a.mundOffen = (a.mundOffen || 0) + (off - (a.mundOffen || 0)) * Math.min(1, dt * 16);
  setzeMorph(a, 'mund_auf', Math.min(1, a.mundOffen * 0.75 + (ziel.mund_auf || 0)));
  // Blinzeln
  a.blinzelIn -= dt;
  if (a.blinzelIn <= 0) { a.blinzelT = 0.16; a.blinzelIn = 2 + Math.random() * 4; }
  if (a.blinzelT > 0) a.blinzelT -= dt;
  const zu = a.blinzelT > 0 ? Math.sin((Math.max(0, a.blinzelT) / 0.16) * Math.PI) : 0;
  setzeMorph(a, 'blinzeln', zu);
}

// Zufälliges Aussehen für Mitschüler
export function zufallsAussehen(seed, vorgaben = {}) {
  // Gut verteilter Zufall (mulberry32) aus dem Startwert
  let r = (Math.imul(Math.round(seed) ^ 0x9e3779b9, 2654435761) >>> 0) || 1;
  const z = () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const w = vorgaben.geschlecht ? vorgaben.geschlecht === 'w' : z() < 0.5;
  const haut = ['#f6dcc6', '#eccbb0', '#dcae8a', '#c99470', '#a8734f', '#6b4330'];
  const haar = ['#1c1410', '#3b2516', '#6a4226', '#9b6b3c', '#c99a5b', '#e2c88e', '#a33b1f'];
  const fw = ['lang', 'zopf', 'pferdeschwanz', 'bob', 'pony', 'locken'], fm = ['kurz', 'seitenscheitel', 'strubbelig', 'locken', 'kurz'];
  const augen = Object.keys(AUGEN);
  const p = (l) => l[Math.floor(z() * l.length)];
  return {
    geschlecht: w ? 'w' : 'm', haut: p(haut), haar: p(haar), augen: p(augen), frisur: w ? p(fw) : p(fm),
    gesicht: p(['rund', 'oval', 'schmal']), nase: p([0.8, 1, 1, 1.25]), mund: p([0.85, 1, 1.2]), sommersprossen: z() < 0.2,
    brille: z() < 0.15, statur: p([0.88, 1, 1, 1.14]), pulli: p(['#7d1f22', '#24406b', '#2f5a3a', '#6b5a2a', '#4b3a5f', '#3a3a3a']),
    ...vorgaben,
  };
}
