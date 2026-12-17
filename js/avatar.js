// Realistische Figuren (Microsoft Rocketbox, MIT-Lizenz) mit Skelett-Animationen,
// einem Umhang, der sich mit dem Skelett bewegt, optional Hut und Bart.
// Gleiche Schnittstelle wie die einfachen Figuren aus figures.js: root, kopf, redet, laeuft, weg, blickZiel.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ladeMHModell, kleideMH, updateMHGesicht, mhInfo } from './mhkind.js';
export { setzeAussehenMH } from './mhkind.js';

const loader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const modellCache = new Map();
const clipCache = new Map();

const ANIM = {
  m: { stehen: 'm_idle_neutral_01', umsehen: 'm_idle_look_around_01', reden: 'm_gestic_talk_neutral_01', reden2: 'm_gestic_talk_relaxed_01', gehen: 'm_walk_neutral_01', sitzen: 'm_sit_table_idle_neutral_01', sitzReden: 'm_sit_table_gestic_thoughtful', hocker: 'm_sit_chair_idle_neutral_01' },
  f: { stehen: 'f_idle_neutral_01', umsehen: 'f_idle_neutral_01', reden: 'f_gestic_talk_neutral_01', reden2: 'f_gestic_talk_neutral_01', gehen: 'f_walk_neutral_01', sitzen: 'f_sit_table_idle_neutral_01', sitzReden: 'f_sit_table_gestic_thoughtful', hocker: 'f_sit_table_idle_neutral_01' },
};

function tex(pfad, farbe = true) {
  const t = texLoader.load(pfad);
  t.flipY = false;
  if (farbe) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.geteilt = true;
  return t;
}

async function ladeModell(id) {
  if (id === 'mh') return ladeMHModell();
  if (!modellCache.has(id)) {
    modellCache.set(id, (async () => {
      const basis = `assets/figuren/${id}/`;
      const gltf = await loader.loadAsync(basis + 'figur.glb');
      const kf = tex(basis + 'body_color.jpg'), kn = tex(basis + 'body_normal.jpg', false);
      const hf = tex(basis + 'head_color.jpg'), hn = tex(basis + 'head_normal.jpg', false);
      let maske = null;
      gltf.scene.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => (m.name || '').endsWith('_opacity'))) maske = maske || tex(basis + 'opacity_color.webp'); });
      // Kinderfiguren nutzen 'Bip02' statt 'Bip01': vereinheitlichen, damit alle Animationen passen
      gltf.scene.traverse((o) => { if (o.name.startsWith('Bip02')) o.name = 'Bip01' + o.name.slice(5); });
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        const neu = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
          const n = m.name || '';
          let mm = m;
          if (n.endsWith('_body')) mm = new THREE.MeshStandardMaterial({ name: n, map: kf, normalMap: kn, roughness: 0.78 });
          else if (n.endsWith('_head')) mm = new THREE.MeshStandardMaterial({ name: n, map: hf, normalMap: hn, roughness: 0.55 });
          else if (n.endsWith('_opacity')) mm = new THREE.MeshStandardMaterial({ name: n, map: maske, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 });
          mm.userData.geteilt = true;
          return mm;
        });
        o.material = Array.isArray(o.material) ? neu : neu[0];
      });
      return gltf.scene;
    })());
  }
  return modellCache.get(id);
}

async function ladeClip(name, ohneWurzel = false, faktor = 1, mhHoehe = 0) {
  const key = name + (ohneWurzel ? ':fest' : '') + ':' + faktor + ':' + mhHoehe;
  if (!clipCache.has(key)) {
    clipCache.set(key, (async () => {
      const g = await loader.loadAsync(`assets/anim/${name}.glb`);
      const clip = g.animations[0].clone();
      clip.name = key;
      clip.tracks = clip.tracks.filter((t) => !/Footsteps|MotionExtractionHelper/.test(t.name) && !(ohneWurzel && /^Bip01\.position$/.test(t.name)));
      if (ohneWurzel) {
        // Hoehe der Huefte behalten, nur die Vorwaertsbewegung entfernen
        const g2 = await loader.loadAsync(`assets/anim/${name}.glb`);
        const pos = g2.animations[0].tracks.find((t) => t.name === 'Bip01.position');
        if (pos) {
          const v = pos.values.slice(), x0 = v[0], z0 = v[2];
          for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
          clip.tracks.push(new THREE.VectorKeyframeTrack('Bip01.position', pos.times, v));
        }
      }
      if (mhHoehe) {
        // MakeHuman-Kinder: eigene Knochenlaengen behalten (nur Rotationen und die Hueftposition uebernehmen),
        // Hueftposition auf die Koerpergroesse umrechnen
        const pos = clip.tracks.find((t) => t.name === 'Bip01.position');
        faktor = pos ? mhHoehe / pos.values[1] : 1;
        clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.position') || t.name === 'Bip01.position' || t.name === 'Bip01_Pelvis.position');
        clip.tracks = clip.tracks.filter((t) => t.name !== 'Bip01_Pelvis.position');
      }
      if (faktor !== 1) {
        // Kinder: Hueftposition der Erwachsenen-Animation auf die Koerpergroesse umrechnen
        clip.tracks = clip.tracks.map((t) => {
          if (t.name !== 'Bip01.position') return t;
          const v = t.values.slice(); for (let i = 0; i < v.length; i++) v[i] *= faktor;
          return new THREE.VectorKeyframeTrack(t.name, t.times, v);
        });
      }
      return clip;
    })());
  }
  return clipCache.get(key);
}

// ---------------------------------------------------------------- Umhang
const stoffTex = new Map();
// Ruhiger Wollstoff ohne feine Linien (vermeidet Moiré auf Distanz)
function weicherStoff(farbe) {
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d');
  g.fillStyle = farbe; g.fillRect(0, 0, W, W);
  let r = 12345; const zf = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x = zf() * W, y = zf() * W, rad = 20 + zf() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const hell = zf() < 0.5;
    gr.addColorStop(0, hell ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let x = 0; x < W; x += 1) { const v = Math.sin(x / W * Math.PI * 6) * 0.06; g.fillStyle = v > 0 ? `rgba(255,255,255,${v * 0.5})` : `rgba(0,0,0,${-v})`; g.fillRect(x, 0, 1, W); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function stoffMat(farbe) {
  if (!stoffTex.has(farbe)) {
    const t = weicherStoff(farbe);
    t.repeat.set(2, 3); t.userData.geteilt = true;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide, vertexColors: true });
    m.userData.geteilt = true;
    stoffTex.set(farbe, m);
  }
  return stoffTex.get(farbe);
}

function knochenPos(knochen, name) {
  const b = knochen[name]; if (!b) return null;
  return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
}

function baueUmhang(modell, opts) {
  modell.updateMatrixWorld(true);
  let koerper = null;
  modell.traverse((o) => { if (o.isSkinnedMesh && !koerper) koerper = o; });
  if (!koerper) return null;
  const skel = koerper.skeleton;
  const index = {}, K = {};
  skel.bones.forEach((b, i) => { index[b.name] = i; K[b.name] = b; });
  const P = (n) => knochenPos(K, 'Bip01_' + n);
  const becken = P('Pelvis'), hals = P('Neck'), kopf = P('Head');
  const lo = P('L_UpperArm'), ro = P('R_UpperArm'), ls = P('L_Thigh'), rs = P('R_Thigh'), lf = P('L_Foot'), rf = P('R_Foot');
  if (!becken || !hals || !lo || !ro || !ls || !rs || !lf) return null;
  const oben = hals.clone().sub(becken).normalize();
  const seite = lo.clone().sub(ro).normalize();                       // Richtung zur linken Schulter
  const vorn = new THREE.Vector3().crossVectors(seite, oben).normalize();
  // Vorn so ausrichten, dass es in Blickrichtung des Gesichts zeigt
  if (kopf && P('LEye')) { const auge = P('LEye').sub(kopf); if (auge.dot(vorn) < 0) vorn.negate(); }
  const fussY = Math.min(lf.dot(oben), rf.dot(oben));
  const groesse = (kopf.dot(oben) - fussY) / 0.9;
  const schulter = lo.distanceTo(ro) / 2, huefte = ls.distanceTo(rs) / 2;
  const mitte = becken.clone();
  const kette = ['Neck', 'Spine2', 'Spine1', 'Spine', 'Pelvis'].map((n) => ({ n: 'Bip01_' + n, p: P(n) })).filter((k) => k.p);
  const sitzt = !!opts.sitzt;

  const pos = [], ski = [], skw = [], uv = [], farbe = [], idx = [];
  const akzent = new THREE.Color(opts.akzent || opts.farbe), grund = new THREE.Color('#ffffff');
  const hoehe = (p) => p.dot(oben);
  const yHals = hoehe(hals) + groesse * 0.012, yBecken = hoehe(becken), ySaum = fussY + groesse * (sitzt ? 0.12 : 0.04);
  const ringe = 40, segs = 36;
  const yGurt = yBecken + groesse * 0.06;
  // Mittelpunkt je Hoehe: oben entlang der Wirbelsaeule (folgt der Haltung), unten ueber dem Becken
  const zentrum = (y) => {
    let c = null;
    if (y >= yBecken) {
      const pk = [...kette].reverse(); // Becken -> Hals
      for (let i = 0; i < pk.length - 1; i++) {
        const ya = hoehe(pk[i].p), yb = hoehe(pk[i + 1].p);
        if (y >= ya && y <= yb) { c = pk[i].p.clone().lerp(pk[i + 1].p, (y - ya) / Math.max(1e-6, yb - ya)); break; }
      }
      if (!c) c = hals.clone();
      c.addScaledVector(vorn, groesse * 0.012);
    } else c = mitte.clone().addScaledVector(vorn, groesse * 0.012);
    return c.addScaledVector(oben, y - hoehe(c));
  };
  const linksPositiv = ls.clone().sub(becken).dot(seite) > 0;
  const gewichte = (y, s) => {
    // s: -1 rechts ... +1 links (Seitenanteil des Punktes)
    const w = {};
    const add = (n, v) => { if (v > 0.001 && index[n] != null) w[n] = (w[n] || 0) + v; };
    if (y >= yBecken) {
      for (let i = 0; i < kette.length - 1; i++) {
        const a = kette[i], b = kette[i + 1], ya = hoehe(a.p), yb = hoehe(b.p);
        if (y <= ya + 1e-6 && y >= yb - 1e-6 || (i === 0 && y > ya)) {
          const t = Math.max(0, Math.min(1, (ya - y) / Math.max(1e-6, ya - yb)));
          add(a.n, 1 - t); add(b.n, t); break;
        }
      }
      if (!Object.keys(w).length) add('Bip01_Pelvis', 1);
    } else {
      const t = Math.min(1, (yBecken - y) / Math.max(1e-6, yBecken - ySaum));
      const seiteAnteil = sitzt ? 1 : Math.min(1, Math.abs(s) * 1.4);
      const bein = Math.min(sitzt ? 0.95 : 0.75, seiteAnteil * Math.min(1, t * 2.2));
      const links = (s >= 0) === linksPositiv ? 'L' : 'R';
      const anderes = links === 'L' ? 'R' : 'L';
      const knie = Math.max(0, Math.min(1, (t - 0.45) / 0.25));
      const teilen = sitzt ? Math.max(0, 1 - Math.abs(s) * 2.5) * 0.5 : 0; // Mitte vorn folgt beiden Beinen
      const b1 = bein * (1 - teilen), b2 = bein * teilen;
      add(`Bip01_${links}_Thigh`, b1 * (1 - knie)); add(`Bip01_${links}_Calf`, b1 * knie);
      add(`Bip01_${anderes}_Thigh`, b2 * (1 - knie)); add(`Bip01_${anderes}_Calf`, b2 * knie);
      add('Bip01_Pelvis', 1 - bein);
    }
    return w;
  };
  const schreibe = (p, w, u, v, c) => {
    const lokal = koerper.worldToLocal(p.clone());
    pos.push(lokal.x, lokal.y, lokal.z); uv.push(u, v); farbe.push(c.r, c.g, c.b);
    const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = e.reduce((s, x) => s + x[1], 0) || 1;
    for (let k = 0; k < 4; k++) { ski.push(e[k] ? index[e[k][0]] : 0); skw.push(e[k] ? e[k][1] / sum : 0); }
  };
  // Profil: Halbachsen seitlich (rx) und nach vorn (rz) je Hoehe
  const profil = (y) => {
    const yS = hoehe(lo);
    if (y >= yS) { const k = Math.pow((y - yS) / Math.max(1e-6, yHals - yS), 1.8); return [schulter * (1.22 - 0.85 * k), groesse * (0.11 - 0.058 * k)]; }
    if (y >= yBecken) { const k = (yS - y) / Math.max(1e-6, yS - yBecken); return [schulter * (1.15 - 0.1 * k), groesse * (0.105 - 0.002 * k)]; }
    const k = (yBecken - y) / Math.max(1e-6, yBecken - ySaum);
    const rx0 = Math.max(huefte * 1.9, schulter * 1.1);
    return [rx0 * (1 + (sitzt ? 0.25 : 0.55) * k), groesse * (0.105 + (sitzt ? 0.03 : 0.06) * k)];
  };
  // Rumpf und Rock
  for (let r = 0; r <= ringe; r++) {
    const v = r / ringe;
    const y = yHals + (ySaum - yHals) * v;
    const [rx, rz] = profil(y);
    // Mittelpunkt: oben entlang der Wirbelsaeule, unten ueber dem Becken
    const c = zentrum(y);
    const band = v > 0.96 || v < 0.03 || Math.abs(y - yGurt) < groesse * 0.016;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      const sx = Math.sin(a), cz = Math.cos(a);
      const unten = Math.max(0, (yBecken - y) / Math.max(1e-6, yBecken - ySaum));
      const welle = 1 + Math.sin(a * 9 + 0.7) * (0.012 + 0.05 * unten) + Math.sin(a * 23) * 0.008 * unten;
      const p = c.clone().addScaledVector(seite, sx * rx * welle).addScaledVector(vorn, cz * rz * welle);
      const naht = Math.abs(Math.atan2(sx, cz)) < 0.07 && v > 0.03;
      schreibe(p, gewichte(y, sx), s / segs, v, band || naht ? akzent : grund);
    }
  }
  for (let r = 0; r < ringe; r++) for (let s = 0; s < segs; s++) {
    const a = r * (segs + 1) + s, b = a + segs + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // Aermel
  for (const lr of ['L', 'R']) {
    const ua = P(lr + '_UpperArm'), fa = P(lr + '_Forearm'), hd = P(lr + '_Hand');
    if (!ua || !fa || !hd) continue;
    const start = pos.length / 3;
    const n1 = 8, rs = 14;
    const achseGes = hd.clone().sub(ua);
    for (let r = 0; r <= n1; r++) {
      const t = r / n1;
      const p0 = t < 0.5 ? ua.clone().lerp(fa, t * 2) : fa.clone().lerp(hd, (t - 0.5) * 2);
      if (r === n1) p0.addScaledVector(achseGes.clone().normalize(), -groesse * 0.015);
      const dir = (t < 0.5 ? fa.clone().sub(ua) : hd.clone().sub(fa)).normalize();
      const q1 = new THREE.Vector3().crossVectors(dir, oben); if (q1.lengthSq() < 1e-6) q1.copy(vorn); q1.normalize();
      const q2 = new THREE.Vector3().crossVectors(q1, dir).normalize();
      const rad = groesse * (0.05 + 0.03 * Math.pow(t, 2));
      const w = {};
      const add = (n, v) => { if (v > 0.001 && index[n] != null) w[n] = (w[n] || 0) + v; };
      if (t < 0.12) { add('Bip01_Spine2', 0.5 - t * 3); add(`Bip01_${lr}_UpperArm`, 0.5 + t * 3); }
      else if (t < 0.42) add(`Bip01_${lr}_UpperArm`, 1);
      else if (t < 0.58) { const k = (t - 0.42) / 0.16; add(`Bip01_${lr}_UpperArm`, 1 - k); add(`Bip01_${lr}_Forearm`, k); }
      else add(`Bip01_${lr}_Forearm`, 1);
      for (let s = 0; s <= rs; s++) {
        const a = (s / rs) * Math.PI * 2;
        const p = p0.clone().addScaledVector(q1, Math.cos(a) * rad).addScaledVector(q2, Math.sin(a) * rad);
        schreibe(p, w, s / rs, t, r === n1 ? akzent : grund);
      }
    }
    for (let r = 0; r < n1; r++) for (let s = 0; s < rs; s++) {
      const a = start + r * (rs + 1) + s, b = a + rs + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ski, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skw, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const umhang = new THREE.SkinnedMesh(geo, stoffMat(opts.farbe));
  umhang.castShadow = true; umhang.receiveShadow = true; umhang.frustumCulled = false;
  koerper.parent.add(umhang);
  umhang.position.copy(koerper.position); umhang.quaternion.copy(koerper.quaternion); umhang.scale.copy(koerper.scale);
  umhang.bind(skel, koerper.bindMatrix);
  // Beine und Rumpf des Originals unter dem Umhang verbergen ist nicht noetig: der Umhang deckt sie ab.
  return { oben, vorn, groesse, K };
}

// Hut und Bart als starre Teile am Kopfknochen
function baueKopfschmuck(modell, info, opts) {
  const kopf = info.K['Bip01_Head']; if (!kopf) return;
  const kp = new THREE.Vector3().setFromMatrixPosition(kopf.matrixWorld);
  const g = info.groesse;
  if (opts.hut) {
    const m = stoffMat(opts.hut);
    const hut = new THREE.Group();
    const krempe = new THREE.Mesh(new THREE.CylinderGeometry(g * 0.13, g * 0.13, g * 0.008, 28), m);
    const spitze = new THREE.Mesh(new THREE.ConeGeometry(g * 0.07, g * 0.22, 24, 4), m);
    spitze.position.y = g * 0.11; spitze.rotation.x = -0.12;
    hut.add(krempe, spitze);
    hut.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(o.geometry.attributes.position.count * 3).fill(1), 3)); } });
    hut.position.copy(kp).addScaledVector(info.oben, g * 0.085).addScaledVector(info.vorn, -g * 0.008);
    hut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), info.oben);
    modell.add(hut); kopf.attach(hut);
  }
  if (opts.bart) {
    const bm = new THREE.MeshStandardMaterial({ color: opts.bart, roughness: 0.95 });
    const bart = new THREE.Mesh(new THREE.ConeGeometry(g * 0.05, g * (opts.langerBart ? 0.22 : 0.1), 16, 3), bm);
    bart.castShadow = true;
    bart.position.copy(kp).addScaledVector(info.oben, -g * (opts.langerBart ? 0.1 : 0.06)).addScaledVector(info.vorn, g * 0.045);
    bart.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), info.oben.clone().negate());
    modell.add(bart); kopf.attach(bart);
  }
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();

// ---------------------------------------------------------------- Mimik der Erwachsenen (Rocketbox-Gesichtsknochen)
// Verschiebungen in Metern im Figurenraum: x = linke Gesichtshaelfte, y = oben, z = nach vorn.
const L = 'L', R = 'R';
const MIMIK = {
  freude: { MouthCorner: [[L, 0.006, 0.010, -0.003], [R, -0.006, 0.010, -0.003]], Cheek: [[L, 0.001, 0.004, 0.001], [R, -0.001, 0.004, 0.001]], MouthBottom: [[L, 0.001, 0.002, 0], [R, -0.001, 0.002, 0]], OuterEyebrow: [[L, 0, 0.002, 0], [R, 0, 0.002, 0]] },
  staunen: { InnerEyebrow: [[L, 0, 0.008, 0], [R, 0, 0.008, 0]], OuterEyebrow: [[L, 0, 0.007, 0], [R, 0, 0.007, 0]], MMiddleEyebrow: [[null, 0, 0.007, 0]], MBottomLip: [[null, 0, -0.006, 0]], MouthBottom: [[L, 0, -0.004, 0], [R, 0, -0.004, 0]] },
  skeptisch: { InnerEyebrow: [[L, 0, 0.009, 0], [R, 0.002, -0.005, 0]], OuterEyebrow: [[L, 0, 0.010, 0], [R, 0, -0.003, 0]], MouthCorner: [[L, 0.001, 0.003, 0], [R, 0, -0.001, 0]] },
  traurig: { InnerEyebrow: [[L, -0.001, 0.006, 0], [R, 0.001, 0.006, 0]], OuterEyebrow: [[L, 0, -0.003, 0], [R, 0, -0.003, 0]], MouthCorner: [[L, 0, -0.005, 0], [R, 0, -0.005, 0]], MBottomLip: [[null, 0, 0.001, 0.002]] },
  wut: { InnerEyebrow: [[L, -0.002, -0.005, 0.001], [R, 0.002, -0.005, 0.001]], MMiddleEyebrow: [[null, 0, -0.004, 0]], MouthCorner: [[L, -0.001, -0.002, 0], [R, 0.001, -0.002, 0]] },
};
function richteMimikEin(a, m, K) {
  m.updateMatrixWorld(true);
  const knochen = new Map();
  const sk = m.scale.x || 1;
  const nullP = new THREE.Vector3();
  const ziele = {};
  for (const [art, def] of Object.entries(MIMIK)) {
    for (const [teil, liste] of Object.entries(def)) {
      for (const [seite, x, y, z] of liste) {
        const name = 'Bip01_' + (seite ? seite + teil : teil);
        const b = K[name]; if (!b || !b.parent) continue;
        if (!knochen.has(name)) knochen.set(name, { b, ruhe: b.position.clone(), ziele: {} });
        const M = new THREE.Matrix4().copy(b.parent.matrixWorld).invert().multiply(m.matrixWorld);
        const p0 = nullP.clone().applyMatrix4(M);
        const p1 = new THREE.Vector3(x / sk, y / sk, z / sk).applyMatrix4(M).sub(p0);
        knochen.get(name).ziele[art] = p1;
        ziele[art] = true;
      }
    }
  }
  if (!knochen.size) return;
  a.mimik = { knochen: [...knochen.values()], gewicht: Object.fromEntries(Object.keys(MIMIK).map((k) => [k, 0])) };
}
function mimikAnwenden(a, dt) {
  const w = a.mimik.gewicht;
  for (const art of Object.keys(w)) {
    const ziel = a.ausdruck === art ? 1 : 0;
    w[art] += (ziel - w[art]) * Math.min(1, dt * 5);
  }
  for (const g of a.mimik.knochen) {
    for (const [art, d] of Object.entries(g.ziele)) if (w[art] > 0.002) g.b.position.addScaledVector(d, w[art]);
  }
}

// Erzeugt sofort eine Figur (Gruppe); Modell und Animationen werden nachgeladen.
// opts: groesse, umhang: { farbe, akzent }, hut (Farbe), bart (Farbe), langerBart, sitzt, hocker, breite
export function avatar(id, opts = {}) {
  const groesse = opts.groesse || 1.75;
  const root = new THREE.Group();
  (window.__avatare ||= []).push({ id, root, get a() { return a; } }); // nur fuer automatische Tests
  const kopfPunkt = new THREE.Object3D(); kopfPunkt.position.y = groesse - 0.1; root.add(kopfPunkt);
  const a = {
    istAvatar: true, root, kopf: kopfPunkt, arme: [new THREE.Object3D(), new THREE.Object3D()],
    redet: false, laeuft: false, weg: null, wegI: 0, tempo: 1.2, blickZiel: null, pose: opts.sitzt ? 'sitzen' : 'stehen',
    blickYaw: 0, blickPitch: 0, phase: Math.random() * 10, bereit: false, aktiv: null, opts, blinzelIn: 2 + Math.random() * 3, blinzelT: 0,
  };
  (async () => {
    const vorlage = await ladeModell(id);
    const m = SkeletonUtils.clone(vorlage);
    const mh = id === 'mh';
    let mhI = null;
    if (mh) { mhI = await mhInfo(); a.mh = true; await kleideMH(a, m, opts.aussehen); }
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m);
    if (mh) { box.min.y = 0; box.max.y = mhI.groesse; }
    const h = box.max.y - box.min.y || 1;
    let info = null;
    if (opts.umhang) info = baueUmhang(m, { ...opts.umhang, sitzt: opts.sitzt || opts.hocker });
    if (info && (opts.hut || opts.bart)) baueKopfschmuck(m, info, opts);
    const s = groesse / h;
    m.scale.multiplyScalar(s);
    if (opts.breite) { m.scale.x *= opts.breite; m.scale.z *= opts.breite; }
    m.position.y = -box.min.y * s;
    root.add(m);
    a.modell = m;
    a.mixer = new THREE.AnimationMixer(m);
    const K = {}; m.traverse((o) => { if (o.isBone) K[o.name] = o; });
    a.knochen = {
      kopf: K.Bip01_Head, hals: K.Bip01_Neck, kiefer: K.Bip01_MJaw,
      lidOL: K.Bip01_LEyeBlinkTop, lidOR: K.Bip01_REyeBlinkTop, lidUL: K.Bip01_LEyeBlinkBottom, lidUR: K.Bip01_REyeBlinkBottom,
      mwL: K.Bip01_LMouthCorner, mwR: K.Bip01_RMouthCorner,
    };
    a.lidStart = {};
    if (!mh) for (const k of ['lidOL', 'lidOR', 'mwL', 'mwR']) if (a.knochen[k]) a.lidStart[k] = a.knochen[k].position.clone();
    if (!mh) richteMimikEin(a, m, K);
    const kind = id[0] === 'k';
    const weiblich = id[0] === 'f' || id.startsWith('kf') || (mh && opts.aussehen?.geschlecht === 'w');
    const satz = ANIM[weiblich ? 'f' : 'm'];
    const namen = ['stehen', 'umsehen', 'reden', 'reden2', 'gehen', 'sitzen', 'sitzReden', 'hocker'];
    const clips = await Promise.all(namen.map((n) => ladeClip(satz[n], n === 'gehen', kind ? 0.76 : 1, mh ? mhI.bip01Hoehe : 0)));
    a.aktionen = {};
    namen.forEach((n, i) => { a.aktionen[n] = a.mixer.clipAction(clips[i]); });
    for (const act of Object.values(a.aktionen)) act.time = Math.random() * act.getClip().duration;
    spiele(a, opts.hocker ? 'hocker' : opts.sitzt ? 'sitzen' : 'stehen', 0);
    a.bereit = true;
  })().catch((e) => {
    // Nicht stillschweigend ohne Figur bleiben: einmal neu versuchen
    console.error('Figur konnte nicht geladen werden', id, e);
    if (!opts._zweiterVersuch) setTimeout(() => {
      const b = avatar(id, { ...opts, _zweiterVersuch: true });
      const pruefe = setInterval(() => { if (b.bereit) { clearInterval(pruefe); Object.assign(a, { modell: b.modell, mixer: b.mixer, knochen: b.knochen, aktionen: b.aktionen, aktiv: b.aktiv, lidStart: b.lidStart, mimik: b.mimik, bereit: true }); for (const k of ['mh', 'mhMeshes', 'mhKoerper', 'mhModell', 'mhMorph', 'mhAusdruck', 'mhMat', 'mhHaar']) if (b[k] !== undefined) a[k] = b[k]; root.add(b.modell); } }, 300);
      setTimeout(() => clearInterval(pruefe), 30000);
    }, 1500);
  });
  return a;
}

function spiele(a, name, ueberblend = 0.35) {
  const neu = a.aktionen?.[name]; if (!neu || a.aktiv === neu) return;
  neu.reset().setEffectiveWeight(1).play();
  neu.time = Math.random() * neu.getClip().duration * 0.5;
  if (a.aktiv) a.aktiv.crossFadeTo(neu, ueberblend, false);
  a.aktiv = neu;
}

export function updateAvatar(a, dt, t, spielerPos) {
  a.phase += dt;
  if (a.weg && a.weg.length) {
    const ziel = a.weg[a.wegI];
    _v.set(ziel.x - a.root.position.x, 0, ziel.z - a.root.position.z);
    const d = _v.length();
    if (d < 0.15) {
      a.wegI++;
      if (a.wegI >= a.weg.length) { if (a.wegSchleife) a.wegI = 0; else { a.weg = null; a.laeuft = false; a.wegFertig?.(); } }
    } else {
      _v.normalize();
      const schritt = Math.min(d, a.tempo * dt);
      a.root.position.x += _v.x * schritt; a.root.position.z += _v.z * schritt;
      const zr = Math.atan2(_v.x, _v.z);
      let dy = zr - a.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      a.root.rotation.y += dy * Math.min(1, dt * 6);
      a.laeuft = true;
    }
  }
  if (!a.bereit) return;
  const o = a.opts;
  if (a.laeuft) { spiele(a, 'gehen'); a.aktionen.gehen.timeScale = a.tempo / 1.3; }
  else if (o.hocker) spiele(a, 'hocker');
  else if (o.sitzt) spiele(a, a.redet ? 'sitzReden' : 'sitzen', 0.5);
  else if (a.redet) spiele(a, a.redeVariante ? 'reden2' : 'reden');
  else spiele(a, (Math.floor(a.phase / 9) % 4 === 3) ? 'umsehen' : 'stehen', 0.6);
  if (a.mimik) for (const g of a.mimik.knochen) g.b.position.copy(g.ruhe);
  a.mixer.update(dt);
  if (a.mimik) mimikAnwenden(a, dt);

  const k = a.knochen;
  if (a.mh) updateMHGesicht(a, dt);
  else if (k.kiefer) {
    const off = a.redet ? Math.max(0, Math.sin(a.phase * 14) * 0.5 + Math.sin(a.phase * 23) * 0.5) : 0;
    a.kieferOffen = (a.kieferOffen || 0) + (off - (a.kieferOffen || 0)) * Math.min(1, dt * 18);
    k.kiefer.rotateZ(a.kieferOffen * 0.16);
  }
  // Blinzeln ueber die Lidknochen
  if (!a.mh) a.blinzelIn -= dt;
  if (a.blinzelIn <= 0) { a.blinzelT = 0.14; a.blinzelIn = 2 + Math.random() * 4; }
  if (a.blinzelT > 0) a.blinzelT -= dt;
  const zu = a.blinzelT > 0 ? Math.sin((a.blinzelT / 0.14) * Math.PI) : 0;
  for (const [key, ziel] of [['lidOL', k.lidOL], ['lidOR', k.lidOR]]) {
    if (!ziel || !a.lidStart[key]) continue;
    ziel.position.copy(a.lidStart[key]); ziel.position.x -= zu * (a.lidWeg ?? 0.45);
  }
  // Blickkontakt
  let zielYaw = 0, zielPitch = 0;
  const ziel = a.blickZiel || spielerPos;
  if (ziel && k.kopf) {
    k.kopf.getWorldPosition(_w);
    const dx = ziel.x - _w.x, dz = ziel.z - _w.z, dist = Math.hypot(dx, dz);
    if (dist < (a.blickZiel ? 30 : 4.5) && !a.laeuft) {
      let rel = Math.atan2(dx, dz) - a.root.rotation.y; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) < 1.7) { zielYaw = Math.max(-1.0, Math.min(1.0, rel)); zielPitch = Math.max(-0.35, Math.min(0.35, Math.atan2((ziel.y ?? 1.5) - _w.y, dist))); }
    }
  }
  a.blickYaw += (zielYaw - a.blickYaw) * Math.min(1, dt * 4);
  a.blickPitch += (zielPitch - a.blickPitch) * Math.min(1, dt * 4);
  if (k.kopf && (Math.abs(a.blickYaw) > 0.001 || Math.abs(a.blickPitch) > 0.001)) {
    for (const [b, anteil] of [[k.hals, 0.4], [k.kopf, 0.6]]) {
      if (!b) continue;
      b.parent.getWorldQuaternion(_q);
      const inv = _q.clone().invert();
      const hoch = new THREE.Vector3(0, 1, 0).applyQuaternion(inv);
      const rechts = new THREE.Vector3(Math.cos(a.root.rotation.y + a.blickYaw), 0, -Math.sin(a.root.rotation.y + a.blickYaw)).applyQuaternion(inv);
      b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(hoch, a.blickYaw * anteil));
      b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(rechts, -a.blickPitch * anteil));
    }
  }
  if (k.kopf) { k.kopf.getWorldPosition(_w); a.root.worldToLocal(_w); a.kopf.position.copy(_w); }
}
