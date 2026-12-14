# MakeHuman-Kinderfigur bauen

1. `pip install bpy`, MPFB2 nach /home/claude/mpfb2 klonen, Asset-Pakete makehuman_system_assets, skins01 und system_hair_materials01 (CC0) von files.makehumancommunity.org in den MPFB-Datenordner entpacken.
2. `rb_richtungen.json` enthält die Knochenrichtungen des Rocketbox-Kinderskeletts. Daran wird die Ruhepose ausgerichtet.
3. `python3 stage_a.py <variante>` für basis und alle Formvarianten (Liste in stage_a.py). Ergebnis: out/*.npz.
4. `python3 texturen.py` bereitet die Texturen auf, `python3 stage_b.py` schreibt figur.glb, die Frisuren und info.json nach assets/figuren/mhkind.
