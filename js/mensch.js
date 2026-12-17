// Einheitlicher Zugang zu Figuren: Erwachsene werden realistische Rocketbox-Figuren mit Umhang,
// Kinder sind MakeHuman-Figuren auf demselben Skelett, mit zufaelligem Aussehen.
import { updatePerson } from './figures.js';
import { avatar, updateAvatar } from './avatar.js';
import { zufallsAussehen } from './mhkind.js';

const MAENNER = ['m01', 'm03', 'm04', 'm05', 'm07', 'm08', 'm12', 'm13', 'm14', 'm20'];
const FRAUEN = ['f02', 'f07', 'f09', 'f11', 'f14', 'f15'];
let zaehler = 0;

export function mensch(o = {}) {
  const weiblich = o.weiblich ?? ['dutt', 'zopf', 'lang'].includes(o.frisur);
  if (o.kind) {
    // Kinder: MakeHuman-Figuren mit zufaelligem Aussehen
    const n = zaehler++;
    return avatar('mh', {
      groesse: o.groesse || 1.4, sitzt: !!o.sitzt,
      umhang: o.ohneUmhang ? null : { farbe: o.robe || '#2a2a33', akzent: o.akzent || '#8a7a5a' },
      aussehen: zufallsAussehen(n * 7 + 3 + (o.seed || 0), { geschlecht: weiblich ? 'w' : 'm', ...(o.aussehen || {}) }),
    });
  }
  const liste = weiblich ? FRAUEN : MAENNER;
  const nr = Math.floor(zaehler++ * 7 + Math.abs(Math.round(o.seed || 0)));
  const id = o.modell || liste[((nr % liste.length) + liste.length) % liste.length];
  const zwerg = !!o.zwerg;
  return avatar(id, {
    groesse: zwerg ? 1.2 : o.kind ? (o.groesse || 1.42) : (o.groesse || (weiblich ? 1.66 : 1.78)),
    breite: zwerg ? 1.35 : (o.statur && o.statur > 1.1 ? 1.08 : 1),
    umhang: o.ohneUmhang ? null : { farbe: o.robe || '#2a2a33', akzent: o.akzent || '#8a7a5a' },
    hut: o.hut ? (o.hutFarbe || o.robe || '#2a2a33') : null,
    bart: zwerg ? (o.bart || '#6a4a2a') : null, langerBart: zwerg,
    sitzt: !!o.sitzt,
  });
}

export function updateMensch(p, dt, t, sp) {
  if (p.istAvatar) updateAvatar(p, dt, t, sp); else updatePerson(p, dt, t, sp);
}
