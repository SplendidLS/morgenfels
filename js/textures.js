// Prozedurale Texturen aus Canvas, damit das Spiel ohne Bilddateien auskommt.
import * as THREE from '../vendor/three.module.js';

let anisotropie = 4;
export function setAnisotropie(a) { anisotropie = a; }
const cache = new Map();

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function tex(c, rx = 1, ry = 1, farbe = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = anisotropie;
  if (farbe) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rauschen(g, w, h, r, staerke, groesse = 1) {
  for (let i = 0; i < (w * h) / (60 * groesse); i++) {
    const a = r() * staerke;
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.6})`;
    g.fillRect(r() * w, r() * h, groesse * (1 + r() * 2), groesse * (1 + r() * 2));
  }
}
function hsl(h, s, l) { return `hsl(${h},${s}%,${l}%)`; }

// Holzdielen
export function holz({ farbe = [28, 45, 32], dielen = 6, seed = 1 } = {}) {
  const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  const dh = H / dielen;
  for (let i = 0; i < dielen; i++) {
    const l = farbe[2] + (r() - 0.5) * 10;
    g.fillStyle = hsl(farbe[0] + (r() - 0.5) * 6, farbe[1], l);
    g.fillRect(0, i * dh, W, dh);
    // Maserung
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,230,200'},${0.04 + r() * 0.07})`;
      g.lineWidth = 0.5 + r() * 1.5;
      g.beginPath();
      const y = i * dh + r() * dh;
      g.moveTo(0, y);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 2 * r());
      g.stroke();
    }
    // Astloch
    if (r() < 0.5) { g.fillStyle = 'rgba(40,20,10,0.35)'; g.beginPath(); g.ellipse(r() * W, i * dh + dh / 2, 6 + r() * 6, 3 + r() * 3, 0, 0, Math.PI * 2); g.fill(); }
    // Fugen
    g.fillStyle = 'rgba(20,10,5,0.6)'; g.fillRect(0, i * dh, W, 2);
    const sx = r() * W; g.fillRect(sx, i * dh, 2, dh);
  }
  return tex(c);
}

// Glatter Putz / Wand
export function putz({ farbe = '#d8ccb4', seed = 2, flecken = 0.06 } = {}) {
  const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = farbe; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 30; i++) {
    const cx = r() * W, cy = r() * W;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 30 + r() * 60);
    gr.addColorStop(0, `rgba(0,0,0,${flecken * r()})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
  }
  rauschen(g, W, W, r, 0.06);
  return tex(c);
}

// Tapete mit Muster
export function tapete({ grund = '#5b3a2e', muster = '#7a5240', seed = 3 } = {}) {
  const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = grund; g.fillRect(0, 0, W, W);
  g.fillStyle = muster;
  for (let x = 0; x < W; x += 64) for (let y = 0; y < W; y += 64) {
    const ox = (y / 64) % 2 ? 32 : 0;
    g.save(); g.translate(x + ox + 32, y + 32);
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -10, 4, 10, 0, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.fillStyle = 'rgba(255,240,220,0.06)';
  for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 2, W);
  rauschen(g, W, W, r, 0.05);
  return tex(c);
}

// Ziegelmauer
export function ziegel({ farbe = [12, 45, 36], fuge = '#8a8273', seed = 4, breit = 8, hoch = 16 } = {}) {
  const W = 512, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = fuge; g.fillRect(0, 0, W, H);
  const bw = W / breit, bh = H / hoch;
  for (let j = 0; j < hoch; j++) for (let i = -1; i < breit; i++) {
    const ox = j % 2 ? bw / 2 : 0;
    g.fillStyle = hsl(farbe[0] + (r() - 0.5) * 8, farbe[1] + (r() - 0.5) * 10, farbe[2] + (r() - 0.5) * 12);
    g.fillRect(i * bw + ox + 2, j * bh + 2, bw - 4, bh - 4);
  }
  rauschen(g, W, H, r, 0.12, 1.5);
  return tex(c);
}

// Kopfsteinpflaster
export function pflaster({ seed = 5, grau = 52 } = {}) {
  const W = 512, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#2d2a26'; g.fillRect(0, 0, W, W);
  const n = 11, s = W / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const ox = j % 2 ? s / 2 : 0;
    const cx = i * s + ox + (r() - 0.5) * 5, cy = j * s + s / 2 + (r() - 0.5) * 5;
    const l = grau + (r() - 0.5) * 18;
    const gr = g.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, s * 0.55);
    gr.addColorStop(0, hsl(30, 8, l + 8)); gr.addColorStop(1, hsl(30, 8, l - 12));
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(cx, cy, s * 0.45, s * 0.42, r() * 0.4, 0, Math.PI * 2); g.fill();
    // Wiederholung an der Kante
    if (i === n - 1 && ox) { g.beginPath(); g.ellipse(cx - W, cy, s * 0.45, s * 0.42, 0, 0, Math.PI * 2); g.fill(); }
  }
  rauschen(g, W, W, r, 0.1);
  return tex(c);
}

// Steinplatten (Boden Gasthaus / Bank)
export function steinplatten({ hell = 55, sat = 6, hue = 35, seed = 6, n = 4, schach = false } = {}) {
  const W = 512, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  const s = W / n;
  g.fillStyle = '#2a2622'; g.fillRect(0, 0, W, W);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let l = hell + (r() - 0.5) * 10;
    if (schach && (i + j) % 2) l = hell - 32;
    g.fillStyle = hsl(hue, sat, l);
    g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
    for (let k = 0; k < 6; k++) { // Adern
      g.strokeStyle = `rgba(${schach ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.08})`;
      g.beginPath(); let x = i * s + r() * s, y = j * s + r() * s; g.moveTo(x, y);
      for (let q = 0; q < 5; q++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); }
      g.stroke();
    }
  }
  rauschen(g, W, W, r, 0.07);
  return tex(c);
}

// Fels fuer Stollen
export function fels({ seed = 7, farbe = [25, 10, 26] } = {}) {
  const W = 512, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = hsl(...farbe); g.fillRect(0, 0, W, W);
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = r() * W, rad = 8 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const l = farbe[2] + (r() - 0.5) * 18;
    gr.addColorStop(0, hsl(farbe[0], farbe[1], l)); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 60; i++) { // Risse
    g.strokeStyle = `rgba(0,0,0,${0.2 + r() * 0.3})`; g.lineWidth = 1 + r();
    g.beginPath(); let x = r() * W, y = r() * W; g.moveTo(x, y);
    for (let q = 0; q < 6; q++) { x += (r() - 0.5) * 50; y += r() * 30; g.lineTo(x, y); }
    g.stroke();
  }
  rauschen(g, W, W, r, 0.15, 1.5);
  return tex(c);
}

// Fachwerk-Fassade
export function fassade({ grund = '#d9c9a8', balken = '#3b2a1e', seed = 8, fachwerk = true } = {}) {
  const W = 256, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = grund; g.fillRect(0, 0, W, H);
  rauschen(g, W, H, r, 0.08);
  for (let i = 0; i < 12; i++) {
    const cx = r() * W, cy = r() * H;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 40 + r() * 80);
    gr.addColorStop(0, 'rgba(60,40,20,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  if (fachwerk) {
    g.fillStyle = balken;
    for (let y = 0; y < H; y += 128) { g.fillRect(0, y, W, 10); }
    for (let x = 0; x <= W; x += 128) g.fillRect(x - 5, 0, 10, H);
    g.lineWidth = 9; g.strokeStyle = balken;
    for (let y = 0; y < H; y += 128) {
      g.beginPath(); g.moveTo(0, y + 128); g.lineTo(60, y + 10); g.stroke();
      g.beginPath(); g.moveTo(W, y + 128); g.lineTo(W - 60, y + 10); g.stroke();
    }
  }
  return tex(c);
}

// Dachziegel
export function dach({ farbe = [8, 35, 30], seed = 9 } = {}) {
  const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#1a1412'; g.fillRect(0, 0, W, W);
  const s = 32;
  for (let j = 0; j < W / 16; j++) for (let i = -1; i < W / s + 1; i++) {
    const ox = j % 2 ? s / 2 : 0;
    g.fillStyle = hsl(farbe[0] + (r() - 0.5) * 6, farbe[1], farbe[2] + (r() - 0.5) * 10);
    g.beginPath(); g.ellipse(i * s + ox + s / 2, j * 16 + 14, s / 2 - 1, 12, 0, 0, Math.PI); g.fill();
  }
  rauschen(g, W, W, r, 0.1);
  return tex(c);
}

// Stoff (Polster, Teppich)
export function stoff({ farbe = '#7a2a24', muster = 'rauten', seed = 10, zweit = null } = {}) {
  const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = farbe; g.fillRect(0, 0, W, W);
  if (muster === 'rauten') {
    g.strokeStyle = zweit || 'rgba(255,220,160,0.25)'; g.lineWidth = 3;
    for (let i = -W; i < W * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W, W); g.stroke(); g.beginPath(); g.moveTo(i, W); g.lineTo(i + W, 0); g.stroke(); }
  } else if (muster === 'teppich') {
    g.strokeStyle = zweit || '#c9a35a'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, W - 28);
    g.lineWidth = 3; g.strokeRect(34, 34, W - 68, W - 68);
    g.fillStyle = zweit || '#c9a35a';
    g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI / 4); g.fillRect(-30, -30, 60, 60); g.restore();
  }
  for (let y = 0; y < W; y += 2) { g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.04})`; g.fillRect(0, y, W, 1); }
  rauschen(g, W, W, r, 0.06);
  return tex(c);
}

// Himmel als Verlauf (fuer Hintergrund-Kuppel)
export function himmel(stops, { sterne = 0, mond = null, wolken = 0, seed = 11 } = {}) {
  const W = 1024, H = 512, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  const gr = g.createLinearGradient(0, 0, 0, H);
  stops.forEach(([p, col]) => gr.addColorStop(p, col));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < sterne; i++) { g.fillStyle = `rgba(255,255,240,${r() * 0.8})`; g.fillRect(r() * W, r() * H * 0.45, 1.2, 1.2); }
  for (let i = 0; i < wolken; i++) {
    const x = r() * W, y = H * (0.15 + r() * 0.3);
    for (let k = 0; k < 8; k++) {
      const gg = g.createRadialGradient(x + k * 20, y + (r() - 0.5) * 10, 0, x + k * 20, y, 30 + r() * 30);
      gg.addColorStop(0, 'rgba(255,240,230,0.18)'); gg.addColorStop(1, 'rgba(255,240,230,0)');
      g.fillStyle = gg; g.fillRect(x - 80, y - 80, 400, 160);
    }
  }
  if (mond) {
    const [mx, my] = mond;
    const mg = g.createRadialGradient(mx, my, 0, mx, my, 70);
    mg.addColorStop(0, 'rgba(255,250,220,0.9)'); mg.addColorStop(0.18, 'rgba(255,250,220,0.85)'); mg.addColorStop(0.22, 'rgba(255,240,200,0.2)'); mg.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = mg; g.fillRect(mx - 70, my - 70, 140, 140);
  }
  const t = tex(c); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// Schild mit Schrift
export function schild(text, { breite = 512, hoehe = 128, grund = '#2b1d14', schrift = '#e9c77b', rand = '#b88d3a', font = 'Georgia', unter = '' } = {}) {
  const key = 'schild:' + text + grund + schrift + unter + breite;
  if (cache.has(key)) return cache.get(key);
  const c = canvas(breite, hoehe), g = c.getContext('2d');
  g.fillStyle = grund; g.fillRect(0, 0, breite, hoehe);
  const r = rnd(text.length * 31);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.04})`; g.fillRect(0, r() * hoehe, breite, 1); }
  g.strokeStyle = rand; g.lineWidth = 6; g.strokeRect(8, 8, breite - 16, hoehe - 16);
  g.fillStyle = schrift; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = hoehe * (unter ? 0.4 : 0.5);
  g.font = `bold ${fs}px ${font}, serif`;
  while (g.measureText(text).width > breite - 50 && fs > 10) { fs -= 2; g.font = `bold ${fs}px ${font}, serif`; }
  g.fillText(text, breite / 2, unter ? hoehe * 0.42 : hoehe / 2 + 2);
  if (unter) { g.font = `italic ${hoehe * 0.18}px ${font}, serif`; g.fillText(unter, breite / 2, hoehe * 0.76); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, t);
  return t;
}

// Schaufenster mit angedeuteter Ware
export function schaufenster(art, seed = 12) {
  const W = 256, H = 256, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#3a2a18'); gr.addColorStop(1, '#ffcf7a');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // warme Ausleuchtung
  const lg = g.createRadialGradient(W / 2, H * 0.3, 10, W / 2, H * 0.5, W * 0.8);
  lg.addColorStop(0, 'rgba(255,220,150,0.7)'); lg.addColorStop(1, 'rgba(60,30,10,0.4)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  // Regalbretter
  g.fillStyle = '#4a3020';
  for (const y of [90, 170, 240]) g.fillRect(0, y, W, 8);
  const farben = ['#7d1f22', '#24406b', '#2f5a3a', '#6b5a2a', '#4b3a5f', '#a8642f', '#d9d2c2', '#222'];
  for (const y of [90, 170, 240]) {
    let x = 8;
    while (x < W - 10) {
      if (art === 'buecher') {
        const w = 10 + r() * 10, h = 40 + r() * 30;
        g.fillStyle = farben[(r() * farben.length) | 0]; g.fillRect(x, y - h, w, h);
        g.fillStyle = 'rgba(255,215,120,0.5)'; g.fillRect(x + 2, y - h + 8, w - 4, 2);
        x += w + 1;
      } else if (art === 'flaschen') {
        const w = 14 + r() * 8, h = 28 + r() * 30;
        g.fillStyle = ['#3e7a4a', '#7a3e6a', '#3e5a7a', '#a87a2a', '#6a2a2a'][(r() * 5) | 0];
        g.globalAlpha = 0.8; g.fillRect(x, y - h, w, h); g.fillRect(x + w / 3, y - h - 10, w / 3, 10); g.globalAlpha = 1;
        g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + 2, y - h + 4, 2, h - 8);
        x += w + 6;
      } else if (art === 'stoffe') {
        const w = 26 + r() * 10, h = 60;
        g.fillStyle = farben[(r() * farben.length) | 0];
        g.beginPath(); g.moveTo(x + w / 2, y - h); g.lineTo(x + w, y - h + 14); g.lineTo(x + w - 4, y); g.lineTo(x + 4, y); g.lineTo(x, y - h + 14); g.closePath(); g.fill();
        x += w + 8;
      } else if (art === 'messing') {
        const w = 20 + r() * 20;
        const mg = g.createLinearGradient(x, 0, x + w, 0); mg.addColorStop(0, '#6b4a1a'); mg.addColorStop(0.4, '#f0c870'); mg.addColorStop(1, '#6b4a1a');
        g.fillStyle = mg;
        if (r() < 0.5) { g.beginPath(); g.arc(x + w / 2, y - w / 2, w / 2, 0, Math.PI * 2); g.fill(); } else g.fillRect(x, y - w * 1.2, w, w * 1.2);
        x += w + 8;
      } else if (art === 'tiere') {
        const w = 40;
        g.strokeStyle = '#c9a35a'; g.lineWidth = 2;
        g.beginPath(); g.arc(x + w / 2, y - 44, w / 2, Math.PI, 0); g.lineTo(x + w, y); g.lineTo(x, y); g.closePath(); g.stroke();
        for (let q = 4; q < w; q += 7) { g.beginPath(); g.moveTo(x + q, y); g.lineTo(x + q, y - 44 - Math.sqrt(Math.max(0, (w / 2) ** 2 - (q - w / 2) ** 2))); g.stroke(); }
        g.fillStyle = ['#e8e4dc', '#8a6a4a', '#5a5a4a'][(r() * 3) | 0];
        g.beginPath(); g.ellipse(x + w / 2, y - 16, 10, 14, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f0c040'; g.fillRect(x + w / 2 - 6, y - 26, 4, 4); g.fillRect(x + w / 2 + 2, y - 26, 4, 4);
        x += w + 12;
      } else if (art === 'scherz') {
        const w = 18 + r() * 14;
        g.fillStyle = `hsl(${r() * 360},80%,55%)`;
        if (r() < 0.5) { g.beginPath(); g.arc(x + w / 2, y - w / 2, w / 2, 0, Math.PI * 2); g.fill(); }
        else { g.fillRect(x, y - w, w, w); g.fillStyle = '#fff'; g.fillRect(x + w / 2 - 2, y - w, 4, w); }
        x += w + 6;
      } else if (art === 'staebe') {
        const w = 70;
        g.fillStyle = ['#3a2416', '#5a3a22', '#2a1a10'][(r() * 3) | 0]; g.fillRect(x, y - 16, w, 14);
        g.strokeStyle = '#c9a35a'; g.lineWidth = 1; g.strokeRect(x + 2, y - 14, w - 4, 10);
        x += w + 6;
      } else { x += 40; }
    }
  }
  // Glasspiegelung
  g.fillStyle = 'rgba(255,255,255,0.07)';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(80, 0); g.lineTo(0, 120); g.fill();
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// Fenster mit warmem Licht (Obergeschosse)
export function fensterLicht(seed = 13, an = true) {
  const W = 64, H = 96, c = canvas(W, H), g = c.getContext('2d'), r = rnd(seed);
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (an) { gr.addColorStop(0, '#ffcf80'); gr.addColorStop(1, '#c4782e'); }
  else { gr.addColorStop(0, '#3a4a5a'); gr.addColorStop(1, '#1c2229'); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (an && r() < 0.6) { g.fillStyle = 'rgba(60,30,10,0.4)'; g.fillRect(r() * 30, 30 + r() * 30, 20, 40); }
  g.fillStyle = '#2a1c12'; g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4); g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
  g.fillRect(W / 2 - 2, 0, 4, H); g.fillRect(0, H / 2 - 2, W, 4);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// Pergament
export function pergament(seed = 14) {
  const W = 256, c = canvas(W, W), g = c.getContext('2d'), r = rnd(seed);
  g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 20; i++) {
    const cx = r() * W, cy = r() * W;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 20 + r() * 50);
    gr.addColorStop(0, 'rgba(150,110,50,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, W);
  }
  return tex(c);
}

// Weicher runder Lichtpunkt fuer Partikel und Glow
export function glow() {
  if (cache.has('glow')) return cache.get('glow');
  const W = 64, c = canvas(W, W), g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  cache.set('glow', t); return t;
}

// Flamme
export function flamme() {
  if (cache.has('flamme')) return cache.get('flamme');
  const W = 64, H = 128, c = canvas(W, H), g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, H * 0.7, 2, W / 2, H * 0.6, H * 0.5);
  gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.2, 'rgba(255,200,90,0.95)'); gr.addColorStop(0.55, 'rgba(255,110,20,0.6)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(W / 2, 4); g.bezierCurveTo(W, H * 0.5, W * 0.9, H, W / 2, H); g.bezierCurveTo(W * 0.1, H, 0, H * 0.5, W / 2, 4); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  cache.set('flamme', t); return t;
}
