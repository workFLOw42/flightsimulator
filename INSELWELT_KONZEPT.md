# Inselwelt-Konzept: 16 Inseln, Shinkansen, Fuji

Stand: 03.11.2026 · Flugspiel, Branch `engine-neu` (Freeze bis nach Weihnachten, nichts live) · nur Konzept, noch kein Code.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Größe | **16 Inseln**, von Hand beschrieben (Steckbriefe) |
| Weltende | Kommt man am Ende der Welt an, ist man wieder am Anfang (Globus ohne Kugel) |
| Horizont | **gekrümmt, dezent** (rein optisch) |
| Zug | Shinkansen, **selbst gesteuert**, endlos fahrbar; Ein- und Aussteigen mit **Y nur an Bahnhöfen**, großzügiger Haltebereich |
| Strecke | **Ringstrecke durch alle 16 Inseln, im Uhrzeigersinn**; **3 Wolkenkratzer-Inseln**, weit auseinander, mit **Express-Gleis** 1 → 2 → 3 → 1 |
| Weichen | wie in SFG: kurz **nach** dem Bahnhof ein Wechselbereich mit parallelen Gleisen, Gleiswechsel per Stick; **vor** dem Bahnhof führt das Express-Gleis von selbst (ohne Stick) zurück aufs Hauptgleis |
| Stile | gemischt: **Wüste, asiatisch, europäisch** |
| Fuji | ersetzt die Kegelberge, bricht regelmäßig aus, **an keinen Stil gebunden** |
| Tiere | genug vorhanden (Möwen, Seelöwen, Robben, Orcas, Fische) |
| Ariane 6 | bleibt (siehe Abschnitt 8) |

## 1. Weltmodell: ein Archipel, der sich wiederholt

Heute ist die Welt endlos und zufällig: ein Raster aus 850-m-Zellen (`CELL`), in ~55 % liegt eine Insel, alles wird aus der
Zellnummer gewürfelt (`islandInfo`, `cellRnd`); gebaut werden die 7 × 7 Zellen um den Spieler (`VIEW_CELLS = 3`).

**Neu:** Eine **Kachel aus 10 × 10 Zellen (8,5 × 8,5 km)** enthält die 16 Inseln und 84 Meerzellen (Träger, Wracks, Schiffe) –
ordentlich Wasser dazwischen, im Mittel ~2,1 km von Insel zu Insel (entschieden 03.11.2026; 8 × 8 hätte ~1,7 km ergeben). Die
Kachel wiederholt sich in alle Richtungen. Technisch wird jede Zellnummer vor dem Nachschlagen auf die Kachel umgerechnet:

    kachel(c) = ((c % 10) + 10) % 10

Alles, was aus der Zelle berechnet wird, wiederholt sich damit von selbst. Die Welt ist also endlich – nur 16 Inseln werden
gebaut –, und wer immer geradeaus fliegt (oder fährt), ist nach 8,5 km wieder am Anfang. Es gibt **keine Naht und keinen Sprung**:
die Koordinaten laufen weiter, nur der Inhalt wiederholt sich.

- **Nie dieselbe Insel zweimal im Bild:** Die Sichtweite (7 × 7 Zellen) ist deutlich kleiner als die Kachel (10 × 10).
- **Weltumrundung:** Mustang ~90 s, Airbus ~40 s, Eurofighter ~25 s.
- **Genauigkeit:** Nach sehr vielen Runden werden die Koordinaten groß (Fließkomma). Ab z. B. 50 km Abstand vom Ursprung wird
  die ganze Welt um ein Vielfaches der Kachel zurückgesetzt – unsichtbar, weil dort exakt dasselbe steht.

### Gekrümmter Horizont

Ein Vertex-Shader senkt alles mit der Entfernung zur Kamera ab: `y -= d² / (2 · R)`. **Dezent** (entschieden 03.11.2026): R ≈ 40 km
(stilisiert, die echte Erde hat 6.371 km) – am Rand der Sichtweite (2,5 km) sinkt etwas ~80 m ab, nah sieht man nichts davon. So tauchen Inseln und Schiffe am Horizont auf wie auf einer Kugel. Rein optisch: Physik, Kollision und Höhen
bleiben flach. Eingebaut an **einer** Stelle (der Projektions-Chunk aller Materialien), Stärke als Konstante einstellbar.

**Umgesetzt (03.11.2026, Phase 2):** `Flugspiel.html` direkt nach `scene.fog` – `KRUEMM_R = 40000` (Stärke), `KRUEMM_BIS = 15000`
(weiter weg wird nichts gesenkt: Nachtmond 26 km, Sternenkuppel 40 km). Nur Materialien mit Nebel (Himmel/Mond/Sterne haben
`fog: false` und bleiben, wo sie sind), nicht die Schattenkarte (bleibt flach, passt so zu den flachen Weltkoordinaten). Das Uniform
`KRUEMMUNG` setzt `loop()` jedes Bild: Erde 1 / (2 R), Weltall/Mond/Mars/Todesstern 0.

### Weltall

Die Erdkugel gibt es schon. Austritts- und Eintrittspunkt werden zwischen Kachel und Kugel umgerechnet (x/z der Kachel ↔ Länge/
Breite): Wer über der Wüsteninsel ins All steigt, sieht unter sich die passende Stelle der Kugel und kommt dort wieder herunter.

## 2. Die 16 Inseln (Steckbriefe)

Jede Insel ist ein Eintrag in einer Liste – statt gewürfelt:

    { zelle: [x, z], versatz: [dx, dz], radius, stil, stadt, vorfeld: { seite }, steg: { winkel },
      bahnhof: { winkel, gleise }, fuji: [{ x, z, hoehe }], see: { x, z, r }, wald, ariane, start }

Erster Entwurf (Plätze und Größen werden beim Bauen festgelegt):

| Stil | Anzahl | Typisch |
|---|---|---|
| europäisch | 5 | Fachwerk/Satteldach-Häuser, Laub- und Nadelbäume, ein Dorf mit Kirchturm; **Startinsel** hier |
| asiatisch | 5 | japanische und südostasiatische Häuser, Kiefern, Bambus, ein Tempel; Kirschbäume |
| Wüste | 4 | Lehmhäuser mit Flachdach und Kuppel, Sand statt Wiese, Palmen an Oasen, Kakteen; Kamele möglich (`kamel_glb.js` aus SFG) |
| Stadt | 3 | Wolkenkratzer: eine asiatische (mit „Kronen“ wie Kuala Lumpur, SFG Etappe 4), eine moderne europäische, eine dritte; hier liegen die **Weichen** des Rings |
| **Insel 17** | 1 | **Godzilla-Insel**: einsam, nichts außer Wildnis und einem **Riesen-Godzilla** – kein Bahnhof, kein Vorfeld, kein Steg, keine Häuser |

Für die 16: **Bahnhof** und **Flughafen** (Landebahn, **Tower**, kleines **Terminal**). Für alle außer den Städten: Vorfeld mit allen
Flugzeugen, Steg mit Schlauchboot, Feuerwehrboot und U-Boot. Fuji auf 6–8 Inseln, See auf 4–6 (Oasen auf den Wüsteninseln), Ariane
auf 2. Insel 17 liegt abseits des Rings; erreichbar per Flugzeug (Canadair auf dem Wasser, X-Wing senkrecht), Boot oder U-Boot.

**Umgesetzt (03.11.2026, Phase 3a, `inselwelt.js`):** Stile und Fuji je Insel (Nummer wie in `ARCHIPEL`):

| Nr | Zelle | Stil | Besonderes |
|---|---|---|---|
| 1 | 0,0 | europäisch | Startinsel |
| 2 | 3,0 | europäisch | |
| 3 | 5,1 | asiatisch | Fuji |
| 4 | 8,0 | asiatisch | Stadt (Kronen) |
| 5 | 1,3 | europäisch | Fuji |
| 6 | 4,2 | Wüste | |
| 7 | 6,3 | asiatisch | |
| 8 | 9,2 | Wüste | |
| 9 | 0,5 | europäisch | Stadt (modern) |
| 10 | 2,6 | asiatisch | Fuji |
| 11 | 5,5 | Wüste | Fuji |
| 12 | 7,6 | europäisch | Fuji |
| 13 | 1,8 | asiatisch | Fuji |
| 14 | 4,8 | Wüste | |
| 15 | 6,8 | Wüste | Stadt (Wüstenstadt) |
| 16 | 9,8 | europäisch | Fuji |

Je Stil 4–5 Inseln plus eine Stadt (europäisch 5 + 1, asiatisch 4 + 1, Wüste 4 + 1). Der Fuji (SFG `fuji_glb.js`) ersetzt die
Kegelhügel: nur auf den 7 Fuji-Inseln, je einer, gegenüber dem Vorfeld (Radius bis 75 m, Höhe bis 60 m). Wüsteninseln haben
Sand statt Wiese. Bäume je Stil (InstancedMesh, harte Grenzen): europäisch Tanne + Laubbaum, asiatisch Kiefer + Kirschbaum, Wüste
Palme + Kaktus, in Städten nur wenige. Noch die alten Häuser – Dörfer mit Straßen kommen in 3b.

### Tiere – thematisch auf die Inseln verteilt

Alle Modelle gibt es schon (SFG, Geheimland, Flugspiel); sie laufen frei auf „ihrer“ Insel herum (wie die Tiere im Geheimland).

| Inseln | Tiere |
|---|---|
| Wüste / Oasen | **Kamele** (SFG), Lamas (JFG) |
| asiatisch | **Pandas** (SFG), Shibas, **Mini-Godzillas** (SFG, klein wie in Etappe 6) |
| europäisch | Rehe, Hasen mit Babys, Füchse, Eichhörnchen, Elche, Eulen, Vögel (JFG), Hunde (SFG) |
| Seen | Entchen (JFG) |
| Strände und Meer | **Meeresschildkröten** mit Babys (SFG/JFG), Seelöwen, Robben, Möwen, Orcas, Fische, Rochen (Flugspiel) |
| Insel 17 | **Riesen-Godzilla** (SFG, so groß wie in Etappe 6 – überragt alles) |

**Umgesetzt (03.11.2026, Phase 3b, `inselwelt.js` Abschnitt 6):** europäisch 4 Hasen, 3 Hasenbabys, 3 Eichhörnchen, 2 Elche ·
asiatisch 3 Pandas, 2 Shibas, 3 Mini-Godzillas (1 m) · Wüste 3 Kamele, 3 Lamas · an jedem Dorfstrand 2 Meeresschildkröten und
3 Babys · auf jedem See 4 Entchen (Holzspielzeug, ziehen Kreise). Sie stehen, schauen, laufen ein Stück zu einem freien Ziel (nicht
in Häuser, Bäume, Bahn, Vorfeld, See), Kamel und Hasenbaby nur stehend (kein Lauf-Clip). Konsole: `FS_NEU.tierInfo()`. Annahme:
die Modelle schauen nach +z – läuft eins rückwärts, bekommt es im Steckbrief `TIERE` ein `dreh`. Die Städte bleiben ohne Tiere.
Insel 17 (Riesen-Godzilla) folgt als eigener Schritt.

### Weitere Tiere aus der Modellsammlung

Quelle: `C:\Users\flori\Documents\Software\3d Modelle\Spiele` (153 GLBs, Stand 03.11.2026). Viele sind **animiert** (Skelett +
mehrere Clips: laufen, fressen, trinken, fliegen, schlafen …) – die meisten Low-Poly von WildPoly3D (je ~1 MB, 1–2 Tsd. Dreiecke),
also leicht genug für viele Tiere gleichzeitig. Vorschlag zur Verteilung:

| Inseln | Tiere (Anzahl Animationen) |
|---|---|
| Wüste / Oasen | Trampeltier (Idle), Westkamel (3), Gazelle (12: u. a. trinken), Löwin (3), Büffel (2), Flamingo am Oasensee (5), Nilkrokodil im See (schwimmen) |
| asiatisch / tropisch | Panda (1), Affe (9), Gorilla (18), Tukan (3), Kasuar (7), Shiba (5) |
| europäisch | Fuchs (**30**), Kaninchen (12) + Baby (4), Eichhörnchen (5), Elch (9), Wolf (Heulen), Waschbär (5), Puma (8), Eule (5), Adler (8), Vögel (3), Labrador, Hamster, Schmetterling |
| Seen | Ente (**15**: schwimmen, gründeln, flattern …) |
| Strände und Meer | Meeresschildkröte (11) + Baby (10), Seehund (9: u. a. klatschen), Seebär (11: u. a. Ball), Pelikan (5), Möwe (4), Rochen (2), Orca, Forelle |
| Insel 17 | Riesen-Godzilla (animiert, siehe unten) |

### Godzilla auf Insel 17 (entschieden 03.11.2026: er soll etwas tun)

**Umgesetzt (03.11.2026, `inselwelt.js` Abschnitt 8):** Insel 17 in Zelle 8,4 (Radius 240 m), nur dichter Wald, kein Flughafen, Steg,
Hafen, Dorf oder Leuchtturm. Der Riese (60 m) stapft im Kreis, bleibt ab und zu stehen und schaut sich um; näher als 300 m dreht er
sich zum Fahrzeug (oder zur Figur) und brüllt (alle 7 s, drei Brüller abwechselnd). Jeder Schritt stampft, in der Nähe bebt die
Kamera. Harte Grenze (Zylinder 9 m). Töne: `godzilla_snd.js`. Schwanz- und Armschläge nach tief Vorbeifliegenden: noch offen.

- Er **stapft** über seine Insel (die eine Animation des Modells, 1,6 s Schritt), bleibt stehen, schaut sich um.
- **Stampfen:** bei jedem schweren Schritt bebt die Kamera leicht (in der Nähe), Staub steigt auf, Wasser am Ufer spritzt.
- **Brüllen:** ab und zu von selbst, und **sobald ein Flugzeug (oder Boot) näher als ~300 m kommt**: er dreht Kopf und Körper zum
  Fahrzeug und brüllt es an; fliegt man sehr tief vorbei, schlägt er mit dem Schwanz/den Armen danach (trifft nie, nur Show).
- Technik: Beide Godzilla-Modelle (SFG und Sammlung) haben nur **eine** Animation (1,6 s, 156 Knochen) – Kopfdrehung, Brüll-Pose und
  Stampfen werden über die Knochen selbst bewegt (wie die Kopfdrehung der Tiere zum Spieler).
- **Ton:** zwei Brüller vom Nutzer (03.11.2026), abwechselnd bzw. zufällig gewählt:
  `Musik/freesound_community-godzilla-roars-59572.mp3` (2,7 MB, beim Einbetten kürzen bzw. in einzelne Rufe schneiden) und
  `Musik/skullhuskxen-kamata-grito-1-142981.mp3` (135 KB, kurzer Schrei). Stampfen = `Musik/dragon-studio-colossal-footsteps-467495.mp3`
  (8,8 s, vom Nutzer): nur die **zwei Stampfer** verwenden – Stampfer 1 bei 0,04–0,86 s, Stampfer 2 bei 0,88–3,4 s (mit langem
  Nachrollen); danach nur Rauschen. Je Schritt einer der beiden, abwechselnd.

Hinweise: Jedes Modell wird wie bisher als `*_glb.js` eingebettet (Base64, +33 %); das Gesamtbudget im Blick behalten (heute ~80 MB).
Lizenzen der Modelle stehen in den Dateinamen bzw. bei Sketchfab und kommen wie bisher in die Danksagungen.

## Musik und Geräusche

Quelle: `C:\Users\flori\Documents\Software\Musik` (42 Dateien, 35 MB). Vorschlag: **Musik und Umgebung je Inselstil**, leise im
Hintergrund, weich übergeblendet, wenn man die Insel wechselt (wie die Umgebungstöne heute):

| Wo | Musik / Umgebung |
|---|---|
| asiatisch | `alec_koff-ancient-japan`, `nourishedbymusic-chinese-flute`, `vadim_makes_sound-atlas-thailand` |
| Wüste / Oasen | `bombinsound-arabic…-music`, `tanweraman-desert-wind` |
| europäisch | `oliviaaydin-birds-singing`, `kulakovka-summer-vacation` |
| Strände, Steg, Meer | `vadim_makes_sound-atlas-maldives`, `magiaz-ocean_waves`, `jonathanslattermusic-seagulls-in-coastal-village` |
| Geräusche | Gorilla-Brüllen, Adler, Eule, Hundebellen, Raketenstart, Motorboot (`thai-motor-boat`) für die Boote, sanfter Wind |

## 3. Häuser, Dörfer und Städte

- Grundlage: SFG `haeuser.js` (Anime-Look, Stil je Region, Tür, Dach, Grundfläche b × t × h) – je Stil eigene Formen und Farben;
  neu der Stil **Wüste**.
- **Als Dörfer und Städte angelegt**, nicht verstreut: Häuser stehen an **Straßen** (Beton in Städten, Kies auf dem Land), mit
  Plätzen, Kreuzungen und einem Ortskern (Kirchturm, Tempel, Markt, Oase). Die Straßen sind so gebaut, dass später **Autos** darauf
  fahren können (Spuren, Breite, Kurvenradien) – Autos selbst noch nicht.
- Wolkenkratzer: Fensterbänder, abgestufte Aufsätze und Spitzen (SFG Etappe 4), an Hauptstraßen.
- **Flughafen** je Insel: Landebahn und Vorfeld wie heute, dazu ein **Tower** und ein kleines **Terminal** (im Stil der Insel),
  durch einen Weg mit dem Ort verbunden.
- Alles als `InstancedMesh` (eine Geometrie für viele Häuser), Grenzen wie heute (`islandBuildings` / `hitsBuilding`).

**Umgesetzt (03.11.2026, Phase 3b, `inselwelt.js` Abschnitt 5):** je Insel (außer den Städten) ein Dorf auf der Vorfeld-Seite: eine
Zufahrt von der Außenkante des Vorfelds quer zur Bahn, die Dorfstraße parallel zur Bahn, an der Kreuzung ein Platz, am Ende das
Wahrzeichen (europäisch Kirche mit Turm, asiatisch dreistufige Pagode, Wüste Kuppelbau mit schlankem Turm). 23–37 Häuser je Dorf,
Tür zur Straße: europäisch Fachwerk mit Satteldach und Kamin, asiatisch mit dunklem Sockel, Schiebetür und Walmdach, Wüste
Flachdach mit Brüstung, Balkenköpfen, manche mit Kuppel. Straßen: Kies 6 m (Dorf), Beton 10 m im Raster zwischen den Türmen (Stadt);
gerade und breit genug für spätere Autos. Wolkenkratzer je Stil: asiatisch mit „Kronen“, Wüste sandfarben mit goldener Nadel,
europäisch mit Glasaufsatz. Je Haus ein Mesh (Vertexfarben), keine InstancedMesh – die Häuser sind alle verschieden.

**Flughafen komplett** (03.11.2026): Terminal quer am Vorfeld-Ende ohne Rakete, der Tower gleich daneben (außen, hinter dem Weg ins
Dorf), auf allen 13 Dorfinseln. Bahnbefeuerung: Randlichter alle 15 m, grüne Schwellen an beiden Enden, weiße Anflugbalken hinter den
Enden (soweit auf der Insel), unbeleuchtete Materialien – sie leuchten auch nachts.

**Laternen** (03.11.2026): „Street Light Lamp“ von amurin (CC-BY-4.0, 0,2 MB, 4,8 m) an jeder Dorfstraße alle 24 m, in der Stadt alle
40 m, abwechselnd links und rechts; der Mast ist eine harte Grenze.

**Für die Autos vorgemerkt** (Modelle vom Nutzer, 03.11.2026, alle CC-BY-4.0, in `3d Modelle/Spiele`):
- `traffic_light_animated_by_BaptisteBerard.glb` – Ampel (3,8 m; Einheiten ×0,01), 2,7 MB, 12.000 Dreiecke. Ruhepose = **Rot**, die
  Animation „Take 001“ (13 s) schaltet auf **Grün** und zurück. An die Kreuzungen in den Städten (und am Ortskern), wenn Autos fahren.
- `street_light_-_impact_damage_by_juleswilcox.glb` – große Laterne (8 m, Ausleger 2 m). Ruhepose = normale Laterne, die Animation
  (4,5 s) wackelt wie nach einem Aufprall. **47,9 MB** (fast nur Animationsdaten) – vor dem Einbetten verkleinern. Idee: fährt ein
  Auto (oder rollt ein Flugzeug) in eine Laterne, spielt die Wackel-Animation.

## 4. Fuji und Ausbruch

- SFG `fuji_glb.js` (2.752 Dreiecke), auf die heutigen Hügelmaße skaliert (Radius 30–80 m, Höhe 20–60 m), je Berg gedreht. Weil
  Grundfläche und Höhe gleich bleiben, passen die Grenzen.
- Ausbruch wie beim Transall-Rundflug im SFG-Finale: 20–30 s Ruhe, 18–25 s Ausbruch (Lava, Rauch, Asche). Nur der Fuji in der Nähe
  bricht aus (Leistung).
- **Umgesetzt (03.11.2026, Phase 4, `inselwelt.js` Abschnitt 7):** der Fuji in Sichtweite (bis 2,5 km, immer nur einer) ruht 20–30 s und
  bricht dann 18–25 s aus: Feuerschein im Krater, Rauchsäule, glühende Lavabrocken, vier Lavaströme den Hang hinab (auf die Berggröße
  verkleinert). Danach 2–3 Brände am Fuß des Bergs (Feuer der Engine: Canadair und Feuerwehrboot löschen, beide sehen sie auf dem Radar);
  solange es dort brennt, bricht er nicht wieder aus. Konsole: `FS_NEU.vulkane`.
- **Nach dem Ausbruch brennt es** am Berg und auf der Wiese darunter – ein Brand für Canadair und Feuerwehrboot (wie die Feuer heute,
  auf dem Radar der Löschfahrzeuge). Der Fuji ist an keinen Stil gebunden.

## 5. See und Bäume

- See wie die Oase im Geheimland (`wueste.js`): Wasserfläche mit flachem Ufer, waten und schwimmen. **Die Canadair kann dort Wasser
  aufnehmen** (entschieden 03.11.2026). Weil ein See kurz ist, wird das Tanken überall **doppelt so schnell**: `SCOOP_FULL` 2,0 s →
  **1,0 s** über dem Wasser für einen vollen Tank, angezeigt als **2 Tropfen statt 4**. Die abgeworfene Wassermenge bleibt gleich
  (ein voller Tank ist ein voller Tank).
**Umgesetzt (03.11.2026, Phase 3d):** Seen auf 5 Inseln (2 europäisch, 7 asiatisch, Oasen auf den Wüsteninseln 6, 8 und 14 mit
Palmen ringsum), Radius 22–30 m, gegenüber dem Dorf. Bis ~1 m tief: man **watet** hinein (der Fuß folgt dem Seegrund, Wasserringe
statt Staub) – **Schwimmen im See kommt später** (die Schwimm-Mechanik hängt am Meer). Die Canadair tankt im Tiefflug über dem See
(Engine-Haken `ueberSee`), `SCOOP_FULL` 1,0 s, Anzeige 2 Tropfen. Bau: Loch in der Wiese, Uferring in der Bodenfarbe, Seebett als
Mulde, Wasserfläche knapp unter der Wiese.

**Nachtrag (03.11.2026):** jetzt bis 2,8 m tief mit flachem Watrand wie die Oase im Geheimland – in der Mitte **schwimmt und taucht** man (Schwimmen aus fgr.js, nur im See umgeleitet), am Rand steht man auf und watet hinaus. Flora und Fauna: Schilf mit Rohrkolben (Oasen: Papyrus), Steine, Seerosenblätter mit Blüten (Oasen: Lotus), Frösche, Seegras, ein Fischschwarm, Libellen und drei Forellen. Das Meer unter dem See wird im Shader ausgeblendet (erst im Browser prüfbar).

- Bäume und Palmen aus dem Geheimland (`insel.js` Palme, `waldinsel.js` Tanne), dazu ein Laubbaum und ein Kirschbaum; je Stil
  andere Mischung, als `InstancedMesh`, mit Grenzen.

## 5b. Surfen (Wunsch 03.11.2026)

Die Mechanik gibt es schon im SFG-Finale (`finale.js`, „Surfen auf Brandungswellen“): ein eigenes, feines Wellenfeld, Wellenreihen
laufen von der See auf den Strand zu, man fährt frei darauf (nicht an eine Welle gekoppelt), Tricks, Monsterwellen bis 30 m, die
Engine-Dünung wird dabei abgesenkt. Die Figur hat eine **Skate-Pose** (Clip `skate` im Figurenmodell `fgr_glb.js`, 1 s) für den Stand auf dem Brett; das
Surfbrett-Modell gibt es (`surfboard_glb.js` aus SFG, `Surfboard.glb` in der Sammlung).

**Umgesetzt (03.11.2026, `surfen.js`):** Surfstrände auf den Inseln 1 (Startinsel, 2 m Wellen zum Üben), 12 (3,5 m), 7 (2,5 m) und
13 (5 m, nach 2 min Monsterwellen bis 30 m); jeweils vor offenem Meer, fern von Steg, Bahn und Gleis. Brett mit Y nehmen, ins Wasser
laufen = paddeln, auf der Wellenfront A = aufstehen (Clip `skate`), Tricks ohne Zählung, unsauber gelandet = runtergefallen (Schwimmen
aus fgr.js), Y am treibenden Brett = wieder drauf; am Strand bleibt das Brett liegen, 700 m weg steckt es wieder an seinem Platz.
Wellenfeld wie im SFG-Finale (Ringe um den Strand), Engine-Dünung dabei 3,5 m tiefer. Offen: Halte- und Liegeposition auf dem Brett
sind geschätzt, Wellen eher sanft (Finale-Physik unverändert).

- **Surfstrände:** 3–4 Inseln mit einem Surfstrand (tropisch/asiatisch und europäisch), dort lehnt ein Brett am Strand (gelbes Y
  zum Nehmen). Mit dem Brett ins Wasser laufen = lospaddeln, auf einer Welle aufstehen = surfen.
- Brandung nur vor diesen Stränden (das feine Wellenfeld ist teuer, es läuft nur dort, wo gesurft wird).
- Tricks wie im Finale (ohne Zählung/Anzeige), herunterfallen = schwimmen, Y am Brett = wieder drauf.
- Am Strand absteigen: das Brett liegt dort, wo man ankommt; zurück an seinen Platz kommt es, wenn man die Insel verlässt.

**Stand 04.11.2026 (nach Live-Tests):** rein ums Fahren, keine Texte, keine Tricknamen. Ins Wasser = ab Schwimmtiefe paddelnd auf dem
Brett; **A** wechselt jederzeit Stehen ⇄ Paddeln, **B** springt (Landering wie im SFG). Sturz, Felsen oder Seil = **Waschgang** (SFG),
danach paddelnd. An den Strand gefahren = Brett in der Hand, Y = zurück an seinen Platz. Kein Hinlegen mehr außerhalb der Wellen,
keine Strömung ohne Wellen. **Wahrzeichen:** der Leuchtturm steht auf Surfinseln neben dem Brett (kein zweiter, der vorhandene
rückt dorthin), 20 m daneben ein Ryobu-**Torii** auf dem Sand, ~190 m davor im Wasser die **Meoto-Iwa** (zwei Felsen mit Seil, wie
im SFG-Finale; genaue Grenzen, zwischen den Felsen frei, Seil ~6 m hoch). Falle beim Einbau: die Startinsel wird schon gebaut,
bevor `surfen.js` lädt – `surfen.js` rechnet die Inseln deshalb am Ende neu (`FS.inselwelt.neuRechnen`).

## 6. Shinkansen

### Netz
- **Ringstrecke:** ein geschlossener Ring durch alle 16 Bahnhöfe innerhalb der Kachel. Wer im Kreis fährt, kommt nach 16 Stationen
  wieder an – man kann also **endlos** fahren. Länge grob 16 × 2,1 km ≈ 34 km, bei 300 km/h knapp 7 min für eine Runde; die
  einzelnen Brücken und Tunnel sind 1,5–3 km lang (zum Vergleich: die Øresund-Brücke misst 7,8 km).
- **Richtung:** Alle Züge fahren **im Uhrzeigersinn** (Richtungsverkehr, kein Gegenverkehr, keine Umkehr).
- **Express-Gleis (Abkürzungen):** Die **3 Wolkenkratzer-Inseln** liegen weit auseinander auf dem Ring (grob jede fünfte Station,
  z. B. Station 1, 6 und 11). Zwischen ihnen läuft ein Express-Gleis quer durch den Ring: **Stadt 1 → Stadt 2 → Stadt 3 → Stadt 1**,
  ebenfalls im Uhrzeigersinn. Wer es nimmt, spart die Stationen dazwischen – wie ein Express.

      Ring:     S1 · · · · S2 · · · · S3 · · · · (zurück zu S1)      · = Bahnhof einer anderen Insel
      Express:  S1 ──────► S2 ──────► S3 ──────► S1                (quer durch den Ring, ohne Halt)

- **Weichen wie in SFG (Etappe 6c):**
  - **Nach** dem Bahnhof einer Wolkenkratzer-Insel liegt ein **Wechselbereich**: Ring- und Express-Gleis laufen dort ein Stück
    (~600 m) **parallel nebeneinander**. Solange man darin ist, wechselt ein Druck mit dem linken Stick (links/rechts, Tastatur ←/→)
    das Gleis. Am Ende des Bereichs trennen sich die Gleise; es gilt das gewählte.
  - **Vor** dem Bahnhof der nächsten Wolkenkratzer-Insel führt das Express-Gleis **von selbst** zurück aufs Hauptgleis (ohne Stick),
    man hält also immer am Bahnsteig. Danach kommt wieder ein Wechselbereich.
  - Eine Anzeige im Bild zeigt im Wechselbereich, welches Gleis gerade gewählt ist (Pfeil oder zwei Gleissymbole wie in SFG).
  - Alle anderen 13 Bahnhöfe haben nur das Ringgleis.
- Der Ring liegt ganz in einer Kachel; die Kopien in den Nachbarkacheln sind eigene, gleiche Ringe (dorthin wechselt man nur per
  Flugzeug oder Boot – für den Spieler ist das nicht zu unterscheiden).
- Streckenarten je Verbindung (fest im Steckbrief), für Ring **und** Express ein **guter Mix aus Brücke und Tunnel** (entschieden
  03.11.2026) – keine zwei gleichen Arten zu oft hintereinander:
  - **Glastunnel** am Meeresgrund: **links und rechts der Röhre Flora und Fauna** – Seegras, Korallen, Steine und Fischschwärme
    gezielt entlang der Strecke gesetzt (nicht nur zufällig wie heute), dazu Wracks, Rochen, Schildkröten und ab und zu ein Orca.
  - **Hohe Schrägseilbrücke** (Vorbild Øresund): Pylonen 60–80 m, Fahrbahn so hoch, dass die Schiffe darunter durchpassen
    (Großsegler: 60 m Masten → Durchfahrtshöhe ≥ 65 m).
  - **Øresund-Kombination:** Brücke → künstliche Insel → Tunnel (genau wie das Vorbild).
- Gleis als Kurve (Spline) zwischen den Bahnhofsausfahrten, Steigung begrenzt: Rampen auf der Insel bzw. vom Ufer hinab.

### Bahnhof
- Bahnsteig mit Dach im Stil der Insel, ein Gleis (Ring). An den Wolkenkratzer-Inseln davor die Einmündung des Express-Gleises,
  dahinter der Wechselbereich.

### Zug
- SFG-Modell N700 (`zug_glb.js`), **kurz**: Triebwagen vorn, ein Mittelwagen, Triebwagen hinten (entschieden 03.11.2026).
- **Steuerung** wie im Flugzeug: rechter Stick / W, S = Schub (nur vorwärts, im Uhrzeigersinn), A = Bremse, bis 300 km/h. Im
  Wechselbereich nach einer Wolkenkratzer-Insel wechselt der linke Stick das Gleis (siehe Netz).
- **Einsteigen** mit Y auf dem Bahnsteig (ganzer Bahnsteig = Einstiegszone, wie am Steg). **Aussteigen** mit Y nur, wenn der Zug
  im Haltebereich steht: Bahnsteig ± 30 m, langsamer als 5 km/h. Das gelbe Y erscheint, sobald es geht.
- **Der Zug ist immer da:** Es gibt genau einen. Betritt man eine Insel (zu Fuß), und der Zug ist nicht in Sicht, steht er am
  Bahnhof dieser Insel.
- Kamera: Verfolger, LB/RB von der Seite, im Tunnel näher am Glas. Anzeige: Schubbalken mit Fahrt, Radar mit Bahnhöfen und Strecke,
  kein Höhenbalken.
- **Passagiere** wie beim A380: Joshi, Samu, Fuchsi und Barki steigen an den Bahnhöfen ein und aus (`passagiere.js`).

### Grenzen
- Brücke, Pfeiler und Pylonen: harte Grenzen für Flugzeuge, Boote und Schiffe; die KI-Schiffe fahren unter der Brücke durch.
- Tunnel: Grenze für das U-Boot, auf dem Sonar sichtbar.

Schienen seit 04.11.2026 mit Profil (16 cm breit, 20 cm hoch, auf den Schwellen) statt flacher Bänder – vorher sah man von weitem nur
die Schwellen.

## 6b. Stadthafen, Kran-Minispiel und Frachtschiff (Wunsch 03.11.2026: das jüngste Kind möchte ein Frachtschiff fahren)

**Umgesetzt (03.11.2026, `hafen.js`, Modelle `hafen_glb.js` aus SFG):** in jeder der drei Städte ein Betonkai (160 × 85 m, Oberkante
2,5 m, Rampe zur Wiese) mit SFG-Kran, 4 Containern und dem SFG-Frachtschiff (96 m) längsseits. Kran-Minispiel wie in SFG (Ausleger,
Laufkatze, Haken, Pendel, Wind, Ladeplan P), im Kind-Modus: keine Zeitgrenze, kein Fehlerzähler, Lücken großzügiger, weniger Wind.
Alle 4 Container im Schiff → Y an der Gangway = Frachtschiff fahren (bis 18 m/s, Ruder, Horn auf B), Ziel ist die nächste Stadt
(4 → 15 → 9 → 4, Pfeil und Entfernung); langsam am Liegeplatz Y = anlegen, die Container stehen am Kai, dort geht es wieder los.
Nach einer langen Fahrt lockert sich die EVA-Leine der Engine kurz (`FS_NEU.leineFrei`, auch nach der Zugfahrt).
Offen: Fortschritt wird nicht gespeichert; Radar-Ziel; voll beladenes Schiffsmodell (`cargo_ship_06`, roh 24 MB) erst nach Verkleinerung.

## 6c. Feuerwachen und Autos (04.11.2026)

Auf jeder Insel mit Flughafen eine **Feuerwache** (`inselwelt.js` art `feuerwehr`: Dorf = erstes Haus an der Zufahrt, Stadt = am anderen
Ende des Vorfelds), dahinter ein Parkplatz mit **Feuerwehrauto** und **Porsche** (`auto.js`). Wegweiser „Feuerwehr“. Im Stadtleben
fahren zusätzlich **Polizeiautos** Streife. Feuer haben eine Grenze (Flammenring). Einzelheiten in der README, Abschnitt Autos.

## 7. Was sich in der Engine ändert

Ersetzt durch die Steckbriefe: `islandInfo` (Lage, Radius), der Städte-Würfel, `islandBuildings`, `makeHill` (Fuji),
`stegRahmen` (Winkel), `parkLocal` (Seite), `rocketLocal`. Auf die Kachel umgerechnet: `cellRnd`, `carrierInfo`, `wreckInfo1`,
Fische, Meeresgrund. Anzupassen: KI-Flotte (Ziele auf den 16 Inseln), Handelsschiffe (Routen, Brücken), Radar, Sonar, `fsStart`
(Startinsel), Weltall-Ein-/Austritt.

## 8. Ariane 6

- **Geändert (03.11.2026, Wunsch: „lieber einen kompletten Flughafen“):** keine Rakete mehr auf der Wiese. Sie steht als **7. Platz am
  Vorfeld** vor dem A380 (gleicher Abstand wie die Flugzeuge), auf jeder Dorfinsel, auf der sie Platz hat (alle 13). Startrampe,
  Start, Grenzen und Radar der Engine gelten dort wie bisher.
- Modell: „ESA Ariane 6“ von **Clarence365**, **CC-BY-4.0**, in den Danksagungen der README genannt – die Lizenz verlangt die
  Nennung, das ist erfüllt.
- Der Name „Ariane“ ist ein Markenname. Für ein privates, nicht kommerzielles Spiel, das eine echte Rakete zeigt, ist das
  üblicherweise unproblematisch (keine Rechtsberatung). Sensibler wären eher die Science-Fiction-Fahrzeuge (X-Wing, Todesstern,
  Enterprise, Serenity, Razor Crest) – auch die sind Fan-Modelle unter CC-Lizenzen und für private, nicht kommerzielle Nutzung
  verbreitet.

## 8b. Leuchtturm – **umgesetzt 03.11.2026 auf allen 16 Inseln** (inselwelt.js Abschnitt 5g)

- Eingebaut: Lampe (mit „LampAction“), Laternenglas, Tür und Fenster aus dem Modell (verschlankt auf 84 KB, Texturen durch Farben ersetzt),
  der Turmkörper als Drehform mit den gemessenen Maßen (rot-weiß, Galerie, rotes Dach) – ~30 m hoch, am Wiesenrand, Tür zur Inselmitte,
  harte Grenze. Nachts (`FS_NEU.nacht` 0..1) ein Lichtkegel, der sich mit der Lampe dreht – wartet auf den Tag-Nacht-Wechsel.

Ursprüngliche Notiz:


- Der Code steht schon in `flugspiel_neu.js` Abschnitt 25 (Platz am Inselrand gegenüber dem Steg, harte Grenze, drehender
  Lichtkegel), ist aber mit `LEUCHTTURM_AN = false` aus. Zum Testen der Weltumrundung reicht vorerst das weiße Haus auf dem Radar.
- Modell (vom Nutzer, 03.11.2026): `3d Modelle/Spiele/lighthouse_by_dylanheyes.glb` – „Lighthouse“ von **dylanheyes** (Sketchfab),
  **CC-BY-4.0** → in den Danksagungen der README nennen. Statt des selbst gebauten rot-weißen Turms verwenden.
- Vermessen (mit Knoten-Matrizen): 12,3 Einheiten hoch (Fuß bei y = −1,66), 4,1 breit → für ~34 m etwa **× 2,8** skalieren und
  um 1,66 anheben. 8 Teile (Turm rot/weiß, Tür, Fenster, Galerie, Laterne). Eine Animation **„LampAction“ (2,7 s)** dreht die
  Lampe – im Spiel per Mixer abspielen, der eigene Lichtkegel dreht sich im gleichen Takt mit.
- Gewicht: **10,2 MB, 158.000 Dreiecke**, davon ~4,5 MB Texturen (7 Bilder, bis 1,4 MB). Vor dem Einbetten Texturen auf 512 px
  verkleinern und das Netz vereinfachen (Ziel < 1,5 MB, < 20.000 Dreiecke) – er steht nur einmal je Kachel, ist aber von weit
  her sichtbar.

## 9. Phasen (jede für sich spielbar)

| # | Inhalt | Aufwand |
|---|---|---|
| 1 | Kachel 10 × 10 mit 16 Inseln aus der Liste (zunächst mit dem heutigen Inhalt), Welt wiederholt sich, Zurücksetzen bei großen Koordinaten – **fertig, vom Nutzer getestet (Umrundung Nord und West)** | M |
| 2 | Gekrümmter Horizont – **eingebaut 03.11.2026, Test durch den Nutzer offen** | S |
| 3 | Steckbriefe: Stile, Dörfer und Städte mit Straßen, Flughafen mit Tower und Terminal, Bäume/Palmen, See, Fuji (ohne Ausbruch) – **3a–3d eingebaut 03.11.2026** (Stile, Fuji, Wüstenboden, Bäume; Dörfer, Straßen, Häuser, Stadttürme; kompletter Flughafen mit Tower, Terminal, Rakete am Vorfeld und Bahnlichtern; Laternen; Seen und Oasen zum Waten, Canadair tankt dort) | L |
| 3b | Tiere thematisch je Insel, Insel 17 mit Riesen-Godzilla – **Tiere eingebaut 03.11.2026**, Insel 17 offen | M |
| 4 | Fuji-Ausbruch, danach Brände zum Löschen – **eingebaut 03.11.2026** | M |
| 4b | Surfen an 3–4 Surfstränden (Mechanik aus dem SFG-Finale, Skate-Pose der Figur) – **eingebaut 03.11.2026** | M |
| 5 | Gleisnetz zum Anschauen: Ring und Express, Bahnhöfe, Wechselbereiche, Brücken, Glastunnel mit Flora und Fauna, Grenzen – **eingebaut 03.11.2026** (`bahn.js`: Ring 34,5 km durch 5 1 2 6 3 4 7 8 12 16 15 11 14 13 10 9, Express 18,9 km 4 → 15 → 9; 16 Bahnhöfe mit 150-m-Bahnsteig; Brücke 62 m, Glastunnel −24 m, Øresund; auf den Inseln im Tunnel unter Bahn/Vorfeld/Fuji/fremden Inseln; Flora/Fauna am Glastunnel und Wechselbereiche noch offen) | L |
| 6 | Shinkansen fahren: Ein-/Aussteigen, Steuerung, Weichen, Kamera, „Zug ist immer da“ – **eingebaut 03.11.2026** (`zug.js`: Y am Bahnsteig, rechter Stick/W,S Schub, A/Leertaste Bremse, bis 300 km/h, Wechselbereich nach den Stadtbahnhöfen mit linkem Stick/←→, zurück aufs Hauptgleis von selbst; Passagiere im Zug noch offen) | L |
| 7 | Weltall-Übergang auf die Kachel, KI-Verkehr und Schiffe an Brücken, Radar/Sonar, Hilfe | M |

S = kleiner Block, M = Anpassung an Engine-Stellen, L = größerer Umbau.

## 10. Offene Fragen

Entschieden (03.11.2026): Kachel **10 × 10 Zellen (8,5 km)** · Krümmung **dezent** (R ≈ 40 km) · Weichen **wie in SFG** (Wechsel-
bereich nach dem Bahnhof, parallele Gleise, Stick; vor dem Bahnhof automatisch zurück aufs Hauptgleis) · Richtung **im Uhrzeigersinn**
· **3 Wolkenkratzer-Inseln** mit Express 1 → 2 → 3 → 1 · Tiere thematisch je Insel, **Insel 17 mit Riesen-Godzilla** · nach dem
Ausbruch **brennt es** · **Passagiere** wie beim A380 · Flughafen mit **Tower und Terminal** · Häuser als **Dörfer/Städte mit Straßen**
(später Autos) · im Glastunnel **Flora und Fauna** links und rechts.

· Zug **kurz** (Triebwagen, Mittelwagen, Triebwagen) · Canadair **tankt am See**, Tanken doppelt so schnell (1 s, 2 Tropfen, gleiche
Wassermenge) · Godzilla **stapft, stampft, brüllt und reagiert** auf Fahrzeuge in der Nähe.

· **Surfen** an 3–4 Surfstränden · Express-Gleis wie der Ring als **guter Mix aus Brücke und Tunnel**.

Noch offen:

1. – (Godzilla-Töne sind vollständig: zwei Brüller, zwei Stampfer.)
