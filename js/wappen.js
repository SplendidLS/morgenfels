// Eigenes Wappen der Morgenfels-Akademie: vier Felder mit Hirsch, Fuchs, Eule und Baer.
export function wappenSVG({ siegel = false } = {}) {
  if (siegel) {
    // Wachssiegel: rot, gepraegt
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="wachs" cx="40%" cy="35%"><stop offset="0" stop-color="#c8432f"/><stop offset=".7" stop-color="#8e1f16"/><stop offset="1" stop-color="#5e130d"/></radialGradient></defs>
      <path d="M50 3 C62 5 70 2 78 9 C86 15 95 22 96 36 C98 48 95 58 92 68 C88 80 80 90 66 95 C56 99 44 98 34 95 C20 90 10 80 6 66 C2 54 3 40 8 28 C13 16 24 8 36 5 C42 3 46 3 50 3Z" fill="url(#wachs)"/>
      <circle cx="50" cy="50" r="33" fill="none" stroke="#5e130d" stroke-width="2" opacity=".7"/>
      <g transform="translate(50 50) scale(.42) translate(-50 -58)" color="#6e1a12" fill="#6e1a12" opacity=".9">${schild(true)}</g>
      <path d="M30 30 Q40 22 52 24" stroke="#e8846c" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg">${schild(false)}
    <path d="M6 104 Q50 118 94 104 L90 114 Q50 126 10 114Z" fill="#e8d9b0" stroke="#7a5a2a" stroke-width=".8"/>
    <text x="50" y="114" font-size="5.6" text-anchor="middle" fill="#4a2a12" font-family="Georgia, serif" letter-spacing=".4">SAPIENTIA LUX IN TENEBRIS</text>
  </svg>`;
}

function schild(einfarbig) {
  const f = einfarbig ? ['currentColor', 'currentColor', 'currentColor', 'currentColor'] : ['#8c2a1f', '#c26a1a', '#2a4a7a', '#3d5f2f'];
  const tier = einfarbig ? '#b84a36' : '#f2e6c8';
  const rahmen = einfarbig ? '#b84a36' : '#c9a35a';
  return `
  <clipPath id="sc${einfarbig ? 1 : 0}"><path d="M10 8 H90 V58 C90 84 70 98 50 104 C30 98 10 84 10 58Z"/></clipPath>
  <g clip-path="url(#sc${einfarbig ? 1 : 0})">
    <rect x="0" y="0" width="50" height="56" fill="${f[0]}"/><rect x="50" y="0" width="50" height="56" fill="${f[1]}"/>
    <rect x="0" y="56" width="50" height="60" fill="${f[2]}"/><rect x="50" y="56" width="50" height="60" fill="${f[3]}"/>
  </g>
  <path d="M10 8 H90 V58 C90 84 70 98 50 104 C30 98 10 84 10 58Z" fill="none" stroke="${rahmen}" stroke-width="3"/>
  <path d="M50 8 V104 M10 56 H90" stroke="${rahmen}" stroke-width="2"/>
  <!-- Hirsch -->
  <g fill="${tier}" stroke="${tier}" stroke-linecap="round">
    <ellipse cx="30" cy="38" rx="6" ry="9"/>
    <path d="M27 30 L20 18 M20 18 L15 16 M20 18 L18 12 M23 23 L17 22 M33 30 L40 18 M40 18 L45 16 M40 18 L42 12 M37 23 L43 22" stroke-width="2" fill="none"/>
    <path d="M24 32 L19 29 L24 35Z M36 32 L41 29 L36 35Z"/>
  </g>
  <!-- Fuchs -->
  <g fill="${tier}">
    <path d="M60 22 L64 34 L70 30 L76 34 L80 22 L82 36 C82 44 76 50 70 52 C64 50 58 44 58 36Z"/>
    <circle cx="66" cy="38" r="1.4" fill="${f[1]}"/><circle cx="74" cy="38" r="1.4" fill="${f[1]}"/>
  </g>
  <!-- Eule -->
  <g fill="${tier}">
    <path d="M22 64 L26 70 L34 70 L38 64 L38 80 C38 88 34 92 30 92 C26 92 22 88 22 80Z"/>
    <circle cx="27" cy="74" r="3" fill="${f[2]}"/><circle cx="33" cy="74" r="3" fill="${f[2]}"/>
    <circle cx="27" cy="74" r="1.2"/><circle cx="33" cy="74" r="1.2"/>
    <path d="M30 76 L28.6 79 L31.4 79Z" fill="${f[2]}"/>
  </g>
  <!-- Baer -->
  <g fill="${tier}">
    <circle cx="70" cy="76" r="10"/><circle cx="62" cy="67" r="3.8"/><circle cx="78" cy="67" r="3.8"/>
    <ellipse cx="70" cy="80" rx="4" ry="3" fill="${f[3]}"/><circle cx="66" cy="74" r="1.3" fill="${f[3]}"/><circle cx="74" cy="74" r="1.3" fill="${f[3]}"/>
  </g>
  <!-- Mitte -->
  <circle cx="50" cy="56" r="11" fill="${einfarbig ? 'currentColor' : '#1c1410'}" stroke="${rahmen}" stroke-width="2"/>
  <text x="50" y="61" font-size="14" text-anchor="middle" fill="${rahmen}" font-family="Georgia, serif" font-weight="bold">M</text>`;
}
