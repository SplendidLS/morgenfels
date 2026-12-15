// Fahrt mit der Lore durch die Stollen unter der Bank bis zu Verlies 412.
import * as THREE from '../../vendor/three.module.js';
import * as B from '../bau.js';
import * as T from '../textures.js';
import { setzeAusdruck } from '../figures.js';
import { mensch, updateMensch } from '../mensch.js';
import { fmtGeld, HELLER_PRO_TALER, START } from '../data.js';

export const id = 'stollen';

export async function bauen(E) {
  const sc = E.scene, st = E.store, ui = E.ui, A = E.audio;
  sc.background = new THREE.Color('#050404');
  sc.fog = new THREE.FogExp2('#0a0806', 0.035);

  const P = [[0, 0, 4], [0, 0, -8], [0, -1.5, -18], [6, -6, -30], [16, -10, -37], [25, -17, -30], [23, -24, -15], [12, -29, -8], [0, -33, -16], [-10, -37, -30], [-20, -43, -24], [-21, -48, -10], [-12, -52, -6], [-3, -52, -6], [4, -52, -6]];
  const kurve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L = kurve.getLength();
  const felsTex = T.fels({ seed: 3 });
  const felsM = B.texMat(felsTex, { rau: 0.95, rx: 30, ry: 3 });
  felsM.side = THREE.BackSide;

  // Stollenroehren (Hoehle in der Mitte ausgespart)
  const hoehleVon = 0.52, hoehleBis = 0.66;
  const roehre = (u0, u1) => {
    const pts = []; for (let i = 0; i <= 40; i++) pts.push(kurve.getPointAt(u0 + (u1 - u0) * i / 40));
    const k = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(k, Math.ceil(L * (u1 - u0) / 1.2), 2.6, 14, false);
    const pos = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const d = (Math.sin(x * 1.7 + z * 0.9) + Math.sin(y * 2.3 + x * 0.6) + Math.sin(z * 1.3 - y)) * 0.18;
      pos.setXYZ(i, x - n.getX(i) * d, y - n.getY(i) * d, z - n.getZ(i) * d);
    }
    geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, felsM); me.receiveShadow = true; sc.add(me);
  };
  roehre(0, hoehleVon + 0.01); roehre(hoehleBis - 0.01, 1);

  // Grosse Hoehle mit unterirdischem See
  const hm = kurve.getPointAt((hoehleVon + hoehleBis) / 2);
  const hGeo = new THREE.IcosahedronGeometry(22, 4);
  const hp = hGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const v = new THREE.Vector3(hp.getX(i), hp.getY(i), hp.getZ(i));
    const d = 1 + (Math.sin(v.x * 0.4) * Math.cos(v.z * 0.35) + Math.sin(v.y * 0.5 + v.x * 0.2)) * 0.12;
    v.multiplyScalar(d); v.y *= 0.65; hp.setXYZ(i, v.x, v.y, v.z);
  }
  hGeo.computeVertexNormals();
  const hoehle = new THREE.Mesh(hGeo, B.texMat(felsTex, { rau: 0.95, rx: 8, ry: 8 })); hoehle.material.side = THREE.BackSide;
  hoehle.position.copy(hm).add(new THREE.Vector3(0, 2, 0)); sc.add(hoehle);
  const see = new THREE.Mesh(new THREE.CircleGeometry(19, 48), new THREE.MeshStandardMaterial({ color: '#0a2a3a', roughness: 0.05, metalness: 0.4, emissive: '#0a4a6a', emissiveIntensity: 0.5 }));
  see.rotation.x = -Math.PI / 2; see.position.copy(hm).add(new THREE.Vector3(0, -9, 0)); sc.add(see);
  const seeL = new THREE.PointLight('#3aa0d0', 60, 45, 1.2); seeL.position.copy(see.position).add(new THREE.Vector3(0, 3, 0)); sc.add(seeL);
  // Tropfsteine
  const tropf = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 4, 7), B.m('#5a4a3a', { rau: 0.9 }), 80);
  const d = new THREE.Object3D();
  for (let i = 0; i < 80; i++) {
    const a = Math.random() * Math.PI * 2, r = 5 + Math.random() * 15;
    const oben = i < 50;
    d.position.set(hm.x + Math.cos(a) * r, hm.y + (oben ? 10 + Math.random() * 3 : -8.5), hm.z + Math.sin(a) * r);
    d.rotation.set(oben ? Math.PI : 0, 0, 0); d.scale.set(0.5 + Math.random(), 0.6 + Math.random() * 1.6, 0.5 + Math.random());
    d.updateMatrix(); tropf.setMatrixAt(i, d.matrix);
  }
  sc.add(tropf);
  // Wasserfall
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(3, 20), new THREE.MeshStandardMaterial({ color: '#a8d8f0', transparent: true, opacity: 0.35, emissive: '#3a7a9a', emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  fall.position.copy(hm).add(new THREE.Vector3(-14, 0, 8)); fall.lookAt(hm); sc.add(fall);
  // Leuchtende Kristalle
  for (let i = 0; i < 26; i++) {
    const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.3 + Math.random() * 0.5), B.m('#8ad0ff', { emissive: '#3a9ad8', ei: 1.5, rau: 0.2 }));
    const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 8;
    k.position.set(hm.x + Math.cos(a) * r, hm.y - 6 + Math.random() * 10, hm.z + Math.sin(a) * r); k.scale.y = 2; k.rotation.set(Math.random(), Math.random(), Math.random()); sc.add(k);
  }

  // Schienen und Schwellen
  const auf = new THREE.Vector3(0, 1, 0);
  const schiene = (off) => {
    const pts = []; for (let i = 0; i <= 300; i++) { const u = i / 300, p = kurve.getPointAt(u), t = kurve.getTangentAt(u); const s = new THREE.Vector3().crossVectors(t, auf).normalize(); pts.push(p.clone().addScaledVector(s, off).add(new THREE.Vector3(0, 0.1, 0))); }
    const me = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.04, 6, false), B.m('#5a5a5e', { metall: 0.9, rau: 0.35 })); sc.add(me);
  };
  schiene(-0.5); schiene(0.5);
  const nSchw = Math.floor(L / 0.8);
  const schw = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.1, 0.2), B.m('#3a2a1a', { rau: 0.9 }), nSchw);
  for (let i = 0; i < nSchw; i++) { const u = i / nSchw, p = kurve.getPointAt(u), t = kurve.getTangentAt(u); d.position.copy(p); d.lookAt(p.clone().add(t)); d.updateMatrix(); schw.setMatrixAt(i, d.matrix); }
  sc.add(schw);
  // Fackeln an den Waenden (nur Leuchtflecken, Licht kommt von der Lore)
  const fackeln = [];
  for (let s = 8; s < L - 6; s += 11) {
    const u = s / L; if (u > hoehleVon - 0.02 && u < hoehleBis + 0.02) continue;
    const p = kurve.getPointAt(u), t = kurve.getTangentAt(u); const side = new THREE.Vector3().crossVectors(t, auf).normalize().multiplyScalar((Math.floor(s / 11) % 2 ? 1 : -1) * 2.1);
    const pos = p.clone().add(side).add(new THREE.Vector3(0, 1.6, 0));
    B.zylinder(sc, 0.04, 0.05, 0.4, B.m('#2a1a10'), pos.x, pos.y - 0.2, pos.z, 6);
    const k = B.kerze(sc, pos.x, pos.y - 0.05, pos.z, { h: 0.02, r: 0.05 });
    k.userData.flamme.scale.set(0.15, 0.3, 1); k.userData.glow.scale.setScalar(1.6);
    fackeln.push(k);
  }

  // ---------- Verlies am Ende ----------
  const ende = kurve.getPointAt(1);
  const wand = new THREE.Mesh(new THREE.RingGeometry(1.45, 3.4, 30), B.texMat(felsTex, { rx: 2, ry: 2 })); wand.material.side = THREE.DoubleSide; wand.position.set(ende.x + 2.4, ende.y + 1.3, ende.z); wand.rotation.y = -Math.PI / 2; sc.add(wand);
  const tuer = new THREE.Group(); tuer.position.set(ende.x + 2.35, ende.y + 1.3, ende.z); sc.add(tuer);
  const tuerM = B.m('#6a5a4a', { metall: 0.85, rau: 0.35 });
  const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 40), tuerM); scheibe.rotation.z = Math.PI / 2; scheibe.castShadow = true; tuer.add(scheibe);
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 1.3), B.m('#8a7a5a', { metall: 0.9, rau: 0.3 })); r.position.set(-0.17, Math.sin(i * 0.785) * 0.7, Math.cos(i * 0.785) * 0.7); r.rotation.x = i * 0.785; tuer.add(r); }
  const nummer = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshStandardMaterial({ map: T.schild(String(START.verliesNr), { grund: '#3a3028', schrift: '#e8c870', rand: '#8a7a5a', breite: 256, hoehe: 100 }) }));
  nummer.position.set(-0.17, 1.0, 0); nummer.rotation.y = -Math.PI / 2; tuer.add(nummer);
  // Innenraum mit Muenzbergen
  const raum = new THREE.Group(); raum.position.set(ende.x + 2.6, ende.y, ende.z); sc.add(raum);
  const rb = new THREE.Mesh(new THREE.BoxGeometry(5, 3.4, 5), B.texMat(felsTex, { rx: 2, ry: 2 })); rb.material.side = THREE.BackSide; rb.position.set(2.5, 1.7, 0); raum.add(rb);
  const muenzen = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10), new THREE.MeshStandardMaterial({ color: '#e8b84a', metalness: 1, roughness: 0.25 }), 1400);
  const farben = [new THREE.Color('#e8b84a'), new THREE.Color('#d8d8e0'), new THREE.Color('#b8653a')];
  const anteil = Math.min(1, st.s.verlies / START.verlies);
  let mi = 0;
  for (const [hx, hz, r, h, f] of [[2.2, -1.2, 1.1, 0.8, 0], [3.4, 0.9, 0.9, 0.55, 1], [1.6, 1.3, 0.7, 0.4, 2], [3.8, -1.6, 0.6, 0.35, 0]]) {
    const n = Math.floor(350 * anteil);
    for (let i = 0; i < n && mi < 1400; i++) {
      const rr = Math.sqrt(Math.random()) * r, a = Math.random() * Math.PI * 2;
      const y = (1 - rr / r) * h * anteil + Math.random() * 0.04;
      d.position.set(hx + Math.cos(a) * rr, y, hz + Math.sin(a) * rr); d.rotation.set((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2); d.scale.setScalar(1);
      d.updateMatrix(); muenzen.setMatrixAt(mi, d.matrix); muenzen.setColorAt(mi, farben[f].clone().multiplyScalar(0.8 + Math.random() * 0.4)); mi++;
    }
  }
  muenzen.count = mi; raum.add(muenzen);
  const raumL = new THREE.PointLight('#ffd080', 0, 8, 1.4); raumL.position.set(ende.x + 4.5, ende.y + 2.6, ende.z); sc.add(raumL);

  // ---------- Lore mit Zwerg ----------
  const lore = new THREE.Group(); sc.add(lore);
  const lm = B.m('#4a3a2a', { metall: 0.6, rau: 0.5 });
  for (const [w, h, dd, x, y, z] of [[1.3, 0.06, 2.4, 0, 0.28, 0], [0.06, 0.6, 2.4, -0.62, 0.55, 0], [0.06, 0.6, 2.4, 0.62, 0.55, 0], [1.3, 0.6, 0.06, 0, 0.55, -1.18], [1.3, 0.6, 0.06, 0, 0.55, 1.18]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), lm); b.position.set(x, y, z); lore.add(b); }
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 2.5), B.m('#2a2622', { metall: 0.9, rau: 0.3 })); r.position.set(s * 0.64, 0.86, 0); lore.add(r); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14), B.m('#2a2a2a', { metall: 0.8 })); r.rotation.z = Math.PI / 2; r.position.set(sx * 0.6, 0.22, sz * 0.8); lore.add(r); }
  const laterne = new THREE.PointLight('#ffb060', 22, 16, 1.5); laterne.position.set(0, 1.9, -0.2); laterne.castShadow = true; laterne.shadow.mapSize.set(512, 512); lore.add(laterne);
  const latM = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.15), B.m('#ffe0a0', { emissive: '#ffb060', ei: 2 })); latM.position.set(0.45, 1.25, -1.05); lore.add(latM);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), lm); stange.position.set(0.45, 1.0, -1.05); lore.add(stange);
  const griesgram = mensch({ zwerg: true, groesse: 1.15, haut: '#c99470', haar: '#5a5a5a', bart: '#8a8a8a', frisur: 'glatze', robe: '#3a2a1a', akzent: '#c9a35a', sitzt: true, nase: 1.35 });
  griesgram.root.position.set(0, 0.25, -0.7); griesgram.root.rotation.y = Math.PI; griesgram.pose = 'sitzen'; lore.add(griesgram.root);
  setzeAusdruck(griesgram, 'skeptisch');
  sc.add(new THREE.HemisphereLight('#3a3028', '#0a0806', 0.25));

  E.jedenFrame((dt, t, sp) => {
    B.flackern(fackeln, t);
    updateMensch(griesgram, dt, t, null);
    fall.material.opacity = 0.3 + Math.sin(t * 5) * 0.04;
  });
  A.musik('stollen'); A.ambiente(['rumpeln', 'hoehle']);
  ui.hudZeigen(false);

  fahrt(E, { kurve, L, lore, griesgram, tuer, raumL, ende, muenzen }).catch((e) => console.error(e));
  return { steuerbar: false, boden: 'stein', umgebung: 0.05, post: { belichtung: 1.1, bloom: { staerke: 0.9, radius: 0.7, schwelle: 0.55 }, ao: { radius: 0.8, staerke: 1.0 }, farbe: { waerme: 0.02, schattenTon: [0.0, 0.01, 0.04], vignette: 0.5, kontrast: 1.1 } } };
}

async function fahrt(E, o) {
  const { kurve, L, lore, griesgram, tuer, raumL, ende } = o;
  const st = E.store, ui = E.ui, A = E.audio, sp = E.spieler;
  sp.kameraFrei = true;
  const cam = E.camera;
  const setzeLore = (u) => {
    const p = kurve.getPointAt(u), t = kurve.getTangentAt(u);
    lore.position.copy(p); lore.lookAt(p.clone().sub(t));
    return { p, t };
  };
  setzeLore(0);
  // Kamera sitzt hinten in der Lore
  const kamLokal = new THREE.Vector3(0, 1.25, 0.7);
  let rollen = 0;
  const kameraNach = (u, dt) => {
    const p = lore.localToWorld(kamLokal.clone());
    cam.position.copy(p);
    const vor = kurve.getPointAt(Math.min(1, u + 0.025)).add(new THREE.Vector3(0, 0.9, 0));
    cam.lookAt(vor);
    // Neigung in Kurven
    const t1 = kurve.getTangentAt(u), t2 = kurve.getTangentAt(Math.min(1, u + 0.01));
    const kr = (t1.x * t2.z - t1.z * t2.x) * 40;
    rollen += (Math.max(-0.35, Math.min(0.35, kr)) - rollen) * Math.min(1, dt * 3);
    cam.rotateZ(rollen);
    return Math.abs(kr);
  };
  kameraNach(0, 0.016);
  await ui.blende(false, 1.2);
  griesgram.redet = true;
  ui.untertitel('Griesgram', 'Festhalten. Und nicht schreien. Das macht die Fledermäuse nervös.', 4000);
  await E.warte(2.5); griesgram.redet = false;
  // Fahrt
  let s = 0, v = 2;
  await new Promise((res) => {
    E.jedenFrame((dt) => {
      if (s >= L) return;
      const u = Math.min(1, s / L);
      const t = kurve.getTangentAt(u);
      const ziel = 7 + Math.max(0, -t.y) * 22 - Math.max(0, t.y) * 6;
      const bremse = s > L - 25 ? Math.max(0.15, (L - s) / 25) : 1;
      v += (ziel * bremse - v) * Math.min(1, dt * 1.2);
      s += v * dt;
      setzeLore(Math.min(1, s / L));
      const kurv = kameraNach(Math.min(1, s / L), dt);
      cam.position.y += Math.sin(E.zeit * 30) * 0.008 * (v / 10);
      if (A.rumpelGain) { A.rumpelGain.gain.value = Math.min(1, 0.3 + v / 20); A.quietschGain.gain.value = Math.min(0.03, kurv * 0.01 * (v / 10)); }
      if (s >= L) res();
    });
  });
  if (A.rumpelGain) { A.rumpelGain.gain.value = 0.05; A.quietschGain.gain.value = 0; }
  A.spiel('poltern');
  await E.warte(0.8);
  griesgram.redet = true;
  ui.untertitel('Griesgram', 'Vierhundertzwölf. Schlüssel.', 2500);
  await E.warte(1.2); griesgram.redet = false;
  A.spiel('tresor');
  await E.warte(0.8);
  const tStart = tuer.position.clone();
  await E.tween(2.2, (k) => { tuer.rotation.x = k * Math.PI * 1.5; tuer.position.z = tStart.z + Math.max(0, k - 0.5) * 2 * 2.6; raumL.intensity = k * 14; });
  // Kamera in den Raum
  const von = cam.position.clone(), nach = new THREE.Vector3(ende.x + 2.4, ende.y + 1.4, ende.z);
  const blick = new THREE.Vector3(ende.x + 5, ende.y + 0.2, ende.z);
  await E.tween(2.0, (k) => { cam.position.lerpVectors(von, nach, k); cam.lookAt(blick); });
  A.spiel('muenzen', { n: 8 });
  const tag = !st.flag('verlies_gesehen');
  if (tag) { st.dispatch({ type: 'flag', key: 'verlies_gesehen' }); st.dispatch({ type: 'tagebuch', einmal: 'verlies', datum: st.datumText(), titel: 'Verlies 412', text: 'Ich bin mit einer Lore durch die Stollen unter der Zwergenbank gerast, an einem unterirdischen See vorbei. In unserem Verlies liegen Berge von Münzen.' }); }
  const vorschlag = Math.max(0, Math.min(st.s.verlies, 30 * 240));
  const betrag = await ui.betrag('Verlies 412', `Im Verlies liegen ${fmtGeld(st.s.verlies)}. Im Beutel hast du ${fmtGeld(st.s.geldbeutel)}. Wie viel nimmst du mit? Tipp: Die Liste kostet etwa 26 Kronen, dazu vielleicht ein Haustier.`, st.s.verlies, HELLER_PRO_TALER * 5, (x) => fmtGeld(x), { start: vorschlag });
  if (betrag > 0) { st.dispatch({ type: 'abheben', betrag }); A.spiel('muenzen', { n: 12 }); ui.toast(`${fmtGeld(betrag)} in den Geldbeutel gesteckt.`); }
  await E.warte(1);
  ui.untertitel('Griesgram', 'Fertig? Dann wieder hoch. Die Rückfahrt ist schneller. Bergauf geht es mit Magie.', 3500);
  await E.warte(2.2);
  await ui.blende(true, 1.2);
  A.ambiente([]);
  E.wechsel('bank', { vonStollen: true, ohneBlende: true });
}
