# Morgenfels – Ein Leben an der Zauberakademie

3D-Browsergame in Ich-Perspektive (Three.js, ohne Build-Schritt). Eigene Welt, inspiriert vom Konzept „Ein Leben in einer Zauberschule“: eigene Akademie, eigene Figuren, eigene Häuser, eigenes Wappen.

**Spielen:** https://splendidls.github.io/morgenfels/

## Stand: Teil 1 (Phase 1 des Konzepts)

- Charaktererstellung mit Live-Vorschau (Name, Anrede, Hautton, Gesichtsform, Augen, Nase, Mund, Frisur, Haarfarbe, Sommersprossen, Brille, Größe, Statur, Pullover). Die Größe bestimmt die Augenhöhe im Spiel und die Länge des Zauberstabs.
- Prolog im Wohnzimmer: Eule klopft, Fenster öffnen, Flug durchs Zimmer, Brief fällt auf den Schoß, Siegel brechen, Aufnahmebrief, Einkaufsliste, eigene Antwort schreiben (wird gespeichert und später von Figuren zitiert).
- Gasthaus Zur Silbernen Laterne: Wirt mit Speisekarte, acht Figuren mit eigenen Gesprächen, Erinnerung und Beziehungswerten, Hintergrundgespräche, Bedienung mit Laufweg, sich selbst strickende Nadeln.
- Hinterhof: Die Mauer öffnet sich Stein für Stein.
- Laternengasse: frei begehbar, sechs Läden mit eigenen Inhabern, Maronenstand, Brunnen, Passanten, Wimpel, schwebende Lichter.
- Zwergenbank Eisenhort: Schalter, Einzahlen, Lorenfahrt durch die Stollen mit unterirdischem See, Verlies 412, Abheben per Regler.
- Zauberstabwerkstatt Holm: Persönlichkeitsquiz (die Werte werden für die spätere Hauseinteilung gespeichert), zwei missglückte Proben, der eigene Stab aus Holz, Kern, Länge und Biegsamkeit, danach Lichtzauber mit F.
- Systeme: dauerhaftes Geld (Kronen, Taler, Heller), Inventar, Einkaufsliste mit automatischem Abhaken, Tagebuch, Beziehungen, Ziele, Spieluhr und Kalender, Einstellungen, Speichern mit Export und Import.

## Stand: Teil 2 (Die Reise zur Akademie)

- Abschied von den Eltern am Bahnhof Kreuzhafen. Die alte Uhr zwischen Gleis 4 und 5 öffnet nach drei Tippern mit dem Zauberstab einen Bogen zum verborgenen Bahnsteig Morgenfels.
- Fahrt im Akademie-Express vom Mittag bis in die Nacht: Clara im Abteil, der Naschwagen von Frau Kandis mit eigenen Süßigkeiten, Theo Falkenrath, die Vertrauensschülerin Hanna. Die Antworten prägen Beziehungen und Persönlichkeitswerte.
- Ankunft in Seewinkel bei Nacht, Fährfrau Ilse, Bootsfahrt über den Morgensee zum Schloss auf dem Felsen.
- Große Halle: Rede der Rektorin, Einteilung am Herzstein. Seine Flamme schwankt zwischen den zwei Häusern, die am besten zu deinen Werten passen, und du darfst wählen. Danach Festessen.
- Gemeinschaftsraum des eigenen Hauses mit Vertrauensschüler(in), erste Nacht im Schlafsaal, Ende von Teil 2.

## Beziehungen

Jede Figur, die du kennst, hat eine Beziehung zu dir: Hasst dich, Feinde, Mag dich nicht, Neutral, Mag dich, Gute Freunde, Sehr gute Freunde, Beste Freunde. Mit G (wenn du die Figur ansiehst) kannst du dich unterhalten, etwas schenken, Zeit verbringen, abklatschen, ein Geheimnis anvertrauen oder ein Freundschaftsband schenken. Bei schlechter Beziehung kannst du dich versöhnen, provozieren oder streiten. Jede Aktion hat eine Ruhezeit in Spielzeit, und nahe den Extremen wirkt sie schwächer. Freundschaften entstehen deshalb langsam. Das Spiel hat keine Levels.

## Figuren

Die realistischen Figuren und Animationen stammen aus der Microsoft-Rocketbox-Bibliothek (MIT-Lizenz, siehe assets/LIZENZ-Rocketbox.txt). Umhänge, Hüte und Bärte werden im Spiel erzeugt und bewegen sich mit dem Skelett.

Die Kinder (deine Spielfigur, Clara und die Mitschüler) sind MakeHuman-Figuren (Grundmodell, Formen, Haut, Haare, Augen und Kleidung unter CC0, makehumancommunity.org). Sie sitzen auf demselben Skelett wie die Rocketbox-Figuren und nutzen deren Animationen. Gesichtsform, Nase, Mund, Statur, Mimik und Blinzeln laufen über Morph-Targets. Die Erwachsenen zeigen Mimik (Lächeln, Staunen, Skepsis, Trauer, Ärger) über ihre Gesichtsknochen. Die Werkzeuge zum Neubauen liegen in tools/mhkind (Blender mit MPFB, siehe dort).

## Steuerung

Maus (ins Bild klicken) zum Umsehen, W A S D zum Gehen, Umschalt zum Laufen, E zum Sprechen und Benutzen, G für gemeinsame Aktionen mit einer bekannten Figur, Tab oder M für das Menü, L Einkaufsliste, I Inventar, J Tagebuch, F Licht am Zauberstab. Auf Touchgeräten: links ziehen zum Gehen, rechts ziehen zum Umsehen.

## Testhilfe

`index.html?szene=gasse&geld=40` springt direkt in eine Szene (erstellung, zimmer, gasthaus, gasse, bank, stollen, werkstatt, bahnhof, zug, see, halle, turm), bei Bedarf mit einer Beispielfigur und Geld in Kronen. `&stab=1` gibt der Testfigur einen Zauberstab, `&haus=eulenlicht` setzt ein Haus.

## Aufbau

- `js/state.js` Zustand als einzige Wahrheit, Änderungen nur über Aktionen, versionierter Speicherstand
- `js/data.js` alle Inhalte (Waren, Preise, Läden, Quiz, Zauberstabhölzer) getrennt von der Logik
- `js/engine.js` Renderer, Spielschleife, Steuerung, Kollision, Interaktion
- `js/figures.js` Figuren mit Mimik, Blinzeln, Blickkontakt, Sprechen, Gehen; Eule
- `js/npc.js` Gespräche mit Erinnerung und Beziehung
- `js/szenen/*` je Ort ein Modul
- `js/audio.js` Geräusche und Musik werden im Browser erzeugt, keine Audiodateien

## Nächste Teile

3. Schulleben: Schloss, Gemeinschaftsraum, Schlafsaal, Stundenplan, Unterricht
4. Magie und Soziales: Zauber per Mausgeste, Tränke, Eulenpost, Schimpfbriefe
5. Abenteuer: Sturmball, Dorf, Wald, Geheimgänge, Raum der Wünsche
6. Langzeit: Jahreszeiten, Feste, mehrere Schuljahre
