// Spielinhalte als Daten, getrennt von der Spiellogik.
// Waehrung: 1 Krone = 20 Taler, 1 Taler = 12 Heller. Alle Preise in Heller.

export const HELLER_PRO_TALER = 12;
export const TALER_PRO_KRONE = 20;
export const HELLER_PRO_KRONE = HELLER_PRO_TALER * TALER_PRO_KRONE;

export const K = (k = 0, t = 0, h = 0) => k * HELLER_PRO_KRONE + t * HELLER_PRO_TALER + h;

export function fmtGeld(heller, kurz = false) {
  heller = Math.max(0, Math.round(heller));
  const k = Math.floor(heller / HELLER_PRO_KRONE);
  const t = Math.floor((heller % HELLER_PRO_KRONE) / HELLER_PRO_TALER);
  const h = heller % HELLER_PRO_TALER;
  if (kurz) {
    const p = [];
    if (k) p.push(k + ' K');
    if (t) p.push(t + ' T');
    if (h || !p.length) p.push(h + ' H');
    return p.join(' ');
  }
  const p = [];
  if (k) p.push(k + (k === 1 ? ' Krone' : ' Kronen'));
  if (t) p.push(t + ' Taler');
  if (h || !p.length) p.push(h + ' Heller');
  return p.join(', ');
}

export const START = {
  geldbeutel: K(1, 5),       // Taschengeld der Eltern
  verlies: K(60),            // Erspartes im Verlies 412
  verliesNr: 412,
};

// ---------------------------------------------------------------------------
// Gegenstaende
// liste: Menge laut Einkaufsliste (0 = nicht auf der Liste)
// ---------------------------------------------------------------------------
export const ITEMS = {
  // Uniform
  umhang:       { name: 'Arbeitsumhang, schwarz', kat: 'Uniform', preis: K(0, 18), laden: 'schneiderei', liste: 3, text: 'Schlichter Wollumhang mit eingesticktem Namensschild.' },
  hut:          { name: 'Spitzer Hut, schwarz', kat: 'Uniform', preis: K(0, 12), laden: 'schneiderei', liste: 1, text: 'Ein einfacher Spitzhut. Hält die Ohren warm.' },
  handschuhe:   { name: 'Schutzhandschuhe aus Drachenleder', kat: 'Uniform', preis: K(1, 2), laden: 'schneiderei', liste: 1, text: 'Für Kräuterkunde und Tränke. Riechen ein wenig nach Rauch.' },
  winterumhang: { name: 'Winterumhang mit Silberschnallen', kat: 'Uniform', preis: K(2, 5), laden: 'schneiderei', liste: 1, text: 'Schwer, warm und mit zwei Schnallen in Mondsilber.' },
  schal:        { name: 'Gestrickter Schal (freie Farbe)', kat: 'Extras', preis: K(0, 6), laden: 'schneiderei', liste: 0, text: 'Nicht auf der Liste, aber im Winter Gold wert.' },

  // Buecher
  buch_formeln:   { name: 'Grundlagen der Zauberformeln, Band 1', autor: 'Odila Fernbach', kat: 'Bücher', preis: K(0, 14), laden: 'buchhandlung', liste: 1 },
  buch_geschichte:{ name: 'Eine kurze Geschichte der Zauberei', autor: 'Konrad Achterberg', kat: 'Bücher', preis: K(0, 11), laden: 'buchhandlung', liste: 1 },
  buch_theorie:   { name: 'Theorie der Magie für Anfänger', autor: 'Lioba Sternhagen', kat: 'Bücher', preis: K(0, 12), laden: 'buchhandlung', liste: 1 },
  buch_verwandlung:{ name: 'Erste Schritte der Verwandlung', autor: 'Bertram Quell', kat: 'Bücher', preis: K(0, 13), laden: 'buchhandlung', liste: 1 },
  buch_kraeuter:  { name: 'Heilkräuter, Pilze und Zauberpflanzen', autor: 'Mathilda Grünspan', kat: 'Bücher', preis: K(0, 12), laden: 'buchhandlung', liste: 1 },
  buch_traenke:   { name: 'Tränke und Tinkturen', autor: 'Ewald Kesselring', kat: 'Bücher', preis: K(0, 13), laden: 'buchhandlung', liste: 1 },
  buch_geschoepfe:{ name: 'Magische Geschöpfe der Wälder und Seen', autor: 'Ansgar Wildfang', kat: 'Bücher', preis: K(0, 15), laden: 'buchhandlung', liste: 1 },
  buch_schutz:    { name: 'Schutzzauber: Verteidigung für Anfänger', autor: 'Henrike Wehrstein', kat: 'Bücher', preis: K(0, 12), laden: 'buchhandlung', liste: 1 },
  buch_sterne:    { name: 'Sternkarten des Nordhimmels', autor: 'Ilse Morgenroth', kat: 'Extras', preis: K(0, 9), laden: 'buchhandlung', liste: 0, text: 'Freiwillig. Hilft im Astronomieunterricht.' },
  buch_raetsel:   { name: 'Rätsel alter Schlösser', autor: 'anonym', kat: 'Extras', preis: K(0, 7), laden: 'buchhandlung', liste: 0, text: 'Ein abgegriffenes Buch über verborgene Türen. Wer weiß.' },

  // Ausruestung
  kessel:     { name: 'Kessel aus Zinn, Größe 2', kat: 'Ausrüstung', preis: K(2), laden: 'ausruestung', liste: 1 },
  flaeschchen:{ name: 'Satz Glasfläschchen', kat: 'Ausrüstung', preis: K(0, 15), laden: 'ausruestung', liste: 1, gruppe: 'flaeschchen' },
  kristall:   { name: 'Satz Kristallfläschchen', kat: 'Ausrüstung', preis: K(2, 10), laden: 'ausruestung', liste: 0, gruppe: 'flaeschchen', text: 'Erfüllt die Liste ebenso. Teurer, aber hitzefester.' },
  teleskop:   { name: 'Teleskop aus Messing', kat: 'Ausrüstung', preis: K(3), laden: 'ausruestung', liste: 1 },
  waage:      { name: 'Messingwaage', kat: 'Ausrüstung', preis: K(1, 10), laden: 'ausruestung', liste: 1 },
  federn:     { name: 'Schreibfedern und Tinte', kat: 'Extras', preis: K(0, 4), laden: 'ausruestung', liste: 0, text: 'Steht nicht auf der Liste. Braucht man trotzdem jeden Tag.' },
  pergament:  { name: 'Rolle Pergament', kat: 'Extras', preis: K(0, 3), laden: 'ausruestung', liste: 0 },

  // Apotheke (freiwillig)
  zutaten:    { name: 'Grundset Trankzutaten', kat: 'Extras', preis: K(1, 4), laden: 'apotheke', liste: 0, text: 'Getrocknete Brennnessel, Baldrian, Ingwerwurzel, Mondsteinpulver.' },
  moerser:    { name: 'Mörser und Stößel', kat: 'Extras', preis: K(0, 16), laden: 'apotheke', liste: 0 },
  hustenbonbon:{ name: 'Salbeibonbons gegen Heiserkeit', kat: 'Extras', preis: K(0, 1, 6), laden: 'apotheke', liste: 0 },

  // Tiere (freiwillig, eines erlaubt)
  eule:   { name: 'Eule', kat: 'Haustier', preis: K(10), laden: 'tierhandlung', liste: 0, tier: true, text: 'Überbringt Briefe. Schaltet später die Eulenpost frei.' },
  katze:  { name: 'Katze', kat: 'Haustier', preis: K(7), laden: 'tierhandlung', liste: 0, tier: true, text: 'Schnurrt, wärmt und findet jede Maus.' },
  kroete: { name: 'Kröte', kat: 'Haustier', preis: K(2, 10), laden: 'tierhandlung', liste: 0, tier: true, text: 'Genügsam. Quakt bei Gewitter.' },
  futter: { name: 'Tierfutter für einen Monat', kat: 'Extras', preis: K(0, 8), laden: 'tierhandlung', liste: 0 },

  // Scherzladen
  kicherkreide: { name: 'Kicherkreide', kat: 'Scherzartikel', preis: K(0, 5), laden: 'scherzladen', liste: 0, text: 'Was man damit schreibt, kichert, wenn man es liest.' },
  niesbonbon:   { name: 'Niespastillen', kat: 'Scherzartikel', preis: K(0, 3), laden: 'scherzladen', liste: 0, text: 'Eine lutschen, dreimal niesen, Konfetti inklusive.' },
  seifenblasen: { name: 'Schwebende Seifenblasen', kat: 'Scherzartikel', preis: K(0, 4), laden: 'scherzladen', liste: 0, text: 'Platzen erst, wenn man ihren Namen ruft.' },
  knallfrosch:  { name: 'Knallfrosch', kat: 'Scherzartikel', preis: K(0, 6), laden: 'scherzladen', liste: 0, text: 'Hüpft, quakt, knallt. In dieser Reihenfolge.' },
  // Naschwagen im Akademie-Express
  sternapfel:   { name: 'Kandierter Sternapfel', kat: 'Naschwerk', preis: K(0, 0, 8), laden: 'naschwagen', liste: 0, text: 'Funkelt im Dunkeln. Schmeckt nach Zimt und Herbst.' },
  fluesterlakritz: { name: 'Flüsterlakritz', kat: 'Naschwerk', preis: K(0, 1), laden: 'naschwagen', liste: 0, text: 'Beim Kauen flüstert es kleine Witze. Manche sind gut.' },
  wolkenbaiser: { name: 'Wolkenbaiser', kat: 'Naschwerk', preis: K(0, 1, 6), laden: 'naschwagen', liste: 0, text: 'So leicht, dass man es festhalten muss, sonst schwebt es davon.' },
  honigtoffee:  { name: 'Honigwaben-Toffee', kat: 'Naschwerk', preis: K(0, 0, 10), laden: 'naschwagen', liste: 0, text: 'Klebt an den Zähnen, bis man ein freundliches Wort sagt.' },
  feuerbonbon:  { name: 'Drachenatem-Bonbon', kat: 'Naschwerk', preis: K(0, 2), laden: 'naschwagen', liste: 0, text: 'Danach kommt eine kleine, harmlose Rauchwolke aus der Nase.' },
  kakaoflasche: { name: 'Heiße Schokolade im Steinkrug', kat: 'Naschwerk', preis: K(0, 1, 4), laden: 'naschwagen', liste: 0, text: 'Bleibt den ganzen Tag warm.' },

  // Sonstiges
  schluessel: { name: 'Verliesschlüssel Nr. 412', kat: 'Wichtig', preis: 0, liste: 0, text: 'Kleiner goldener Schlüssel, von den Eltern überreicht.' },
  brief:      { name: 'Aufnahmebrief der Akademie', kat: 'Wichtig', preis: 0, liste: 0 },
  zauberstab: { name: 'Zauberstab', kat: 'Wichtig', preis: K(7), liste: 1 },
};

export const LISTE_GRUPPEN = [
  { titel: 'Uniform', ids: ['umhang', 'hut', 'handschuhe', 'winterumhang'], hinweis: 'Alle Kleidungsstücke tragen ein Namensschild.' },
  { titel: 'Bücher', ids: ['buch_formeln', 'buch_geschichte', 'buch_theorie', 'buch_verwandlung', 'buch_kraeuter', 'buch_traenke', 'buch_geschoepfe', 'buch_schutz'] },
  { titel: 'Sonstige Ausrüstung', ids: ['zauberstab', 'kessel', 'flaeschchen', 'teleskop', 'waage'] },
];

export const LADEN = {
  schneiderei: {
    name: 'Gewandhaus Fadenreich', inhaber: 'Agathe Fadenreich', art: 'Schneiderei',
    erst: 'Ah, ein neues Gesicht für Morgenfels! Stell dich gerade hin, Kind, das Maßband ist ungeduldig.',
    wieder: 'Da bist du ja wieder. Passt alles? Das Maßband hat dich vermisst.',
    kauf: ['Ich sticke dir gleich dein Namensschild hinein.', 'Gute Wahl. Wolle aus den Hochmooren.', 'Steht dir ausgezeichnet.'],
    ids: ['umhang', 'hut', 'handschuhe', 'winterumhang', 'schal'],
  },
  buchhandlung: {
    name: 'Tintenfass & Söhne', inhaber: 'Hubertus Tintenfass', art: 'Buchhandlung',
    erst: 'Willkommen, willkommen. Bitte nichts anfassen, was knurrt. Die Erstklässlerbücher stehen vorne.',
    wieder: 'Noch mehr Lesestoff? So gefällst du mir.',
    kauf: ['Ein ausgezeichnetes Buch. Ich habe es dreimal gelesen.', 'Pass auf die Ecken auf.', 'Lies das Vorwort. Niemand liest das Vorwort.'],
    ids: ['buch_formeln', 'buch_geschichte', 'buch_theorie', 'buch_verwandlung', 'buch_kraeuter', 'buch_traenke', 'buch_geschoepfe', 'buch_schutz', 'buch_sterne', 'buch_raetsel'],
  },
  ausruestung: {
    name: 'Messing & Glas', inhaber: 'Balduin Kupfer', art: 'Ausrüstung',
    erst: 'Kessel, Waagen, Fernrohre. Alles geprüft, alles geeicht. Was darf es sein?',
    wieder: 'Noch etwas vergessen? Passiert den Besten.',
    kauf: ['Bitte sehr. Nicht fallen lassen.', 'Präzisionsarbeit, das sage ich dir.', 'Das hält ein Leben lang. Mindestens.'],
    ids: ['kessel', 'flaeschchen', 'kristall', 'teleskop', 'waage', 'federn', 'pergament'],
  },
  apotheke: {
    name: 'Apotheke Zum Goldenen Mörser', inhaber: 'Mechthild Salbei', art: 'Apotheke',
    erst: 'Langsam, langsam. Hier riecht alles nach etwas, und manches beißt. Wie kann ich helfen?',
    wieder: 'Der Duft hat dich zurückgelockt, nicht wahr?',
    kauf: ['Trocken und dunkel lagern.', 'Nicht an der Kröte probieren.', 'Gute Wahl.'],
    ids: ['zutaten', 'moerser', 'hustenbonbon'],
  },
  tierhandlung: {
    name: 'Feder & Pfote', inhaber: 'Jonte Wiesel', art: 'Tierhandlung',
    erst: 'Leise bitte, die Eulen haben Nachtschicht gehabt. Suchst du einen Begleiter für Morgenfels?',
    wieder: 'Die Tiere erinnern sich an dich. Die Kröte besonders.',
    kauf: ['Gib ihm Zeit, sich an dich zu gewöhnen.', 'Ihr werdet euch gut verstehen.', 'Er hat dich ausgesucht, nicht umgekehrt.'],
    ids: ['eule', 'katze', 'kroete', 'futter'],
  },
  scherzladen: {
    name: 'Knallfrosch & Co.', inhaber: 'Pippa Knallfrosch', art: 'Scherzartikel',
    erst: 'Hereinspaziert! Alles hier ist harmlos. Fast alles. Na gut, das meiste.',
    wieder: 'Ein Stammkunde! Das freut mich. Und die Lehrer weniger.',
    kauf: ['Nicht vor dem Frühstück benutzen!', 'Hihi. Das wird ein Spaß.', 'Du hast das nicht bei mir gekauft, verstanden?'],
    ids: ['kicherkreide', 'niesbonbon', 'seifenblasen', 'knallfrosch'],
  },
  naschwagen: {
    name: 'Der Naschwagen', inhaber: 'Frau Kandis', art: 'Süßigkeiten im Akademie-Express',
    erst: 'Etwas vom Wagen, Liebes? Für die lange Fahrt braucht man Nervennahrung.',
    wieder: 'Na, schon wieder Hunger? Das ist die Bergluft.',
    kauf: ['Lass es dir schmecken!', 'Nicht alles auf einmal, sonst schwebst du weg.', 'Gute Wahl, das nehme ich selbst am liebsten.'],
    ids: ['sternapfel', 'fluesterlakritz', 'wolkenbaiser', 'honigtoffee', 'feuerbonbon', 'kakaoflasche'],
  },
};

// Gasthaus-Speisekarte
export const SPEISEKARTE = [
  { id: 'punsch', name: 'Warmer Holunderpunsch', preis: K(0, 3), text: 'Süß, dunkelrot und dampfend. Dir wird warm bis in die Zehen.' },
  { id: 'schoko', name: 'Heiße Schokolade mit Zimtfunken', preis: K(0, 4), text: 'Kleine Funken tanzen über der Tasse und knistern auf der Zunge.' },
  { id: 'honigbrot', name: 'Honigbrot mit Nüssen', preis: K(0, 2), text: 'Frisch, knusprig, und der Honig glänzt im Kerzenlicht.' },
  { id: 'suppe', name: 'Kürbissuppe mit Kräuterbrot', preis: K(0, 6), text: 'Eine große Schale. Wirt Docke schwört auf seine geheime Gewürzmischung.' },
];

// ---------------------------------------------------------------------------
// Zauberstab-Quiz
// ---------------------------------------------------------------------------
export const TRAITS = ['mut', 'ehrgeiz', 'hilfsbereitschaft', 'loyalitaet', 'wissbegierde', 'kreativitaet', 'entschlossenheit'];
export const TRAIT_NAMEN = {
  mut: 'Mut', ehrgeiz: 'Ehrgeiz', hilfsbereitschaft: 'Hilfsbereitschaft', loyalitaet: 'Loyalität',
  wissbegierde: 'Wissbegierde', kreativitaet: 'Kreativität', entschlossenheit: 'Entschlossenheit',
};

export const QUIZ = [
  { f: 'Ein Junge wird auf dem Schulhof ausgelacht. Was tust du?', a: [
    { t: 'Ich stelle mich vor ihn.', w: { mut: 2, loyalitaet: 1 } },
    { t: 'Ich tröste ihn, wenn die anderen weg sind.', w: { hilfsbereitschaft: 2, loyalitaet: 1 } },
    { t: 'Ich finde heraus, wer dahintersteckt, und sorge dafür, dass es aufhört.', w: { entschlossenheit: 2, ehrgeiz: 1 } },
    { t: 'Ich denke mir einen Streich aus, über den dann alle über die Lacher lachen.', w: { kreativitaet: 2, ehrgeiz: 1 } },
  ]},
  { f: 'Vor dir liegen vier Türen. Welche öffnest du?', a: [
    { t: 'Die Tür, hinter der jemand um Hilfe ruft und Rauch hervorquillt.', w: { mut: 2, hilfsbereitschaft: 1 } },
    { t: 'Die Tür mit einem Rätselschloss aus drehbaren Sternzeichen.', w: { wissbegierde: 2, kreativitaet: 1 } },
    { t: 'Die goldene Tür mit der Inschrift: Nur für die Besten.', w: { ehrgeiz: 2, entschlossenheit: 1 } },
    { t: 'Die Tür, hinter der meine Freunde lachen.', w: { loyalitaet: 2, hilfsbereitschaft: 1 } },
  ]},
  { f: 'Welches Geschenk wünschst du dir am meisten?', a: [
    { t: 'Ein Buch, das jede Frage beantwortet, aber nur einmal.', w: { wissbegierde: 2 } },
    { t: 'Einen Kompass, der immer zu dem zeigt, was ich am meisten will.', w: { ehrgeiz: 1, entschlossenheit: 2 } },
    { t: 'Ein Haus, in dem alle meine Freunde Platz haben.', w: { loyalitaet: 2, hilfsbereitschaft: 1 } },
    { t: 'Eine leere Schachtel, aus der jeden Tag etwas anderes herauskommt.', w: { kreativitaet: 2, mut: 1 } },
  ]},
  { f: 'Du hast einen Fehler gemacht, den niemand bemerkt hat.', a: [
    { t: 'Ich gebe ihn sofort zu.', w: { mut: 1, loyalitaet: 1, hilfsbereitschaft: 1 } },
    { t: 'Ich mache ihn heimlich wieder gut.', w: { entschlossenheit: 1, hilfsbereitschaft: 2 } },
    { t: 'Ich finde heraus, wie es dazu kam, damit es nie wieder passiert.', w: { wissbegierde: 2, entschlossenheit: 1 } },
    { t: 'Das kommt darauf an, was auf dem Spiel steht.', w: { ehrgeiz: 2, kreativitaet: 1 } },
  ]},
  { f: 'Wann fühlst du dich am lebendigsten?', a: [
    { t: 'Wenn ich etwas Gefährliches wage.', w: { mut: 2 } },
    { t: 'Wenn ich etwas erfinde, das es noch nie gab.', w: { kreativitaet: 2 } },
    { t: 'Wenn ich ein schwieriges Ziel endlich erreiche.', w: { entschlossenheit: 2, ehrgeiz: 1 } },
    { t: 'Wenn ich mit meinen Freunden zusammen bin.', w: { loyalitaet: 2 } },
  ]},
  { f: 'Nachts im Wald hörst du hinter dir ein Knacken.', a: [
    { t: 'Ich drehe mich um und sehe nach.', w: { mut: 2 } },
    { t: 'Ich bleibe still, beobachte und lese die Spuren.', w: { wissbegierde: 2 } },
    { t: 'Ich warne die anderen.', w: { hilfsbereitschaft: 1, loyalitaet: 2 } },
    { t: 'Ich lege mir einen Plan zurecht, bevor ich irgendetwas tue.', w: { entschlossenheit: 1, ehrgeiz: 1, kreativitaet: 1 } },
  ]},
  { f: 'Und ganz praktisch: Mit welcher Hand schreibst du?', hand: true, a: [
    { t: 'Mit der rechten.', hand: 'rechts', w: {} },
    { t: 'Mit der linken.', hand: 'links', w: {} },
  ]},
];

export const HOLZ = {
  mut: { name: 'Eiche', text: 'Eiche wählt Menschen, die stehen bleiben, wenn andere laufen.' },
  ehrgeiz: { name: 'Schwarzdorn', text: 'Schwarzdorn wird am besten, wenn man ihn fordert.' },
  hilfsbereitschaft: { name: 'Linde', text: 'Linde ist warm in der Hand und heilt gern.' },
  loyalitaet: { name: 'Esche', text: 'Esche bleibt ihrem Besitzer ein Leben lang treu und mag keinen zweiten.' },
  wissbegierde: { name: 'Walnuss', text: 'Walnuss gehört Köpfen, die nie aufhören zu fragen.' },
  kreativitaet: { name: 'Kirschbaum', text: 'Kirschholz überrascht. Es tut gern Dinge, die nicht im Buch stehen.' },
  entschlossenheit: { name: 'Eibe', text: 'Eibe ist zäh und lässt sich von niemandem umstimmen.' },
};
export const KERN = {
  mut: 'Greifenfeder', ehrgeiz: 'Feuersalamanderschuppe', hilfsbereitschaft: 'Einhornhaar',
  loyalitaet: 'Mondsilberfaden', wissbegierde: 'Eulenflaum', kreativitaet: 'Nixenhaar', entschlossenheit: 'Sturmvogelfeder',
};

// ---------------------------------------------------------------------------
// Charaktererstellung
// ---------------------------------------------------------------------------
export const CHAR_OPTIONEN = {
  haut: ['#f6dcc6', '#eccbb0', '#dcae8a', '#c99470', '#a8734f', '#8a5a3c', '#6b4330', '#4b2e21'],
  haar: ['#1c1410', '#3b2516', '#6a4226', '#9b6b3c', '#c99a5b', '#e2c88e', '#a33b1f', '#d8d4cc'],
  augen: ['#5a3b22', '#7a5a2c', '#3f6e3a', '#4a7aa3', '#7aa3c4', '#6f7376'],
  frisur: ['kurz', 'seitenscheitel', 'strubbelig', 'locken', 'bob', 'pony', 'lang', 'zopf', 'pferdeschwanz'],
  frisurNamen: { kurz: 'Kurz', seitenscheitel: 'Seitenscheitel', strubbelig: 'Strubbelig', locken: 'Locken', bob: 'Bob', pony: 'Pony', lang: 'Lang offen', zopf: 'Zopf', pferdeschwanz: 'Pferdeschwanz', dutt: 'Dutt' },
  pulli: ['#7d1f22', '#24406b', '#2f5a3a', '#6b5a2a', '#4b3a5f', '#3a3a3a', '#a8642f', '#d9d2c2'],
};

export const HAEUSER = {
  hirschhorn: { name: 'Hirschhorn', tugend: 'Mut und Entschlossenheit', farbe: '#8c2a1f', tier: 'Hirsch' },
  fuchsfeuer: { name: 'Fuchsfeuer', tugend: 'Ehrgeiz und Klugheit', farbe: '#c26a1a', tier: 'Fuchs' },
  eulenlicht: { name: 'Eulenlicht', tugend: 'Wissbegierde und Kreativität', farbe: '#2a4a7a', tier: 'Eule' },
  baerenherz: { name: 'Bärenherz', tugend: 'Loyalität und Hilfsbereitschaft', farbe: '#3d5f2f', tier: 'Bär' },
};

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
