# Flugspiel 🛩️

Ein kindgerechtes 3D-Spiel zum freien Fliegen, Fahren, Löschen, Retten und Entdecken. Es läuft komplett
**im Browser**, auf Desktop, Tablet und Handy. Gedacht für kleine Kinder, deshalb gibt es
**keine Lesetexte im Spiel, nur Symbole und Farben**.

Offene Punkte stehen in **[TODO.md](TODO.md)**.

## ▶️ Spielen
**[→ Jetzt spielen](https://workflow42.github.io/flightsimulator/Flugspiel.html)**
(`https://workflow42.github.io/flightsimulator/Flugspiel.html`)

- Am besten in **Chrome / Edge** (Controller und Vibration).
- Am Handy oder Tablet: **Bluetooth-Controller** koppeln (z. B. 8BitDo), dann im Chrome-Menü
  „Zum Startbildschirm hinzufügen“. Das Spiel startet dann im Vollbild wie eine App und läuft auch offline.
- Beim Laden zeigt ein **Balken**, wie viele MB von wie vielen schon da sind.
- **Ton** ist an; D-Pad ↓ bzw. Taste **N** schaltet ihn aus und wieder an.

## 🕹️ Steuerung

Man startet **zu Fuß** als Spielfigur auf dem Rollweg der Startinsel München, direkt neben dem Vorfeld.
Eingestiegen wird, indem man zu einem Fahrzeug läuft: ein **gelbes Y** und ein farbiger Ring zeigen, wo es geht.

### Überall

| Aktion | Controller | Tastatur |
|---|---|---|
| Ein- und aussteigen, umsteigen | Y | Y |
| Ansicht von links/rechts (halten) | LB / RB | — |
| Kamera wechseln | — | V |
| Hilfe ein/aus (pausiert das Spiel) | D-Pad ↑ | H |
| Ton an/aus | D-Pad ↓ | N |
| Reset | Start | R |

### Zu Fuß

| Aktion | Controller | Tastatur |
|---|---|---|
| Gehen / rennen (je nach Ausschlag) | linker Stick | Pfeiltasten |
| Umsehen | rechter Stick | I / J / K / L |
| Springen (beim Rennen: Rolle) | A | Leertaste |
| Knien | B | B |
| Kopfstand-Drehung | X | — |
| Rückwärtssalto (wenn kein Fahrzeug in der Nähe ist) | Y | Y |
| Schwimmen im Meer, aus dem Wasser an den Strand | linker Stick | Pfeiltasten |

### Flugzeuge

| Aktion | Controller | Tastatur |
|---|---|---|
| Lenken · Nase hoch/runter | linker Stick | Pfeiltasten |
| Rollen (loslassen = richtet sich bis 60° Querlage von selbst auf) | LT / RT | Q / E |
| Schub in 10-%-Stufen (bleibt stehen) | rechter Stick ↕ | W / S |
| Vollgas · Boost (halten) | — | Leertaste · Shift |
| Bremse / Umkehrschub (halten, losgelassen weiter mit der jetzigen Fahrt) | X | C |
| Geraderichten in der Luft | A | — |
| Spezialfunktion (siehe Fahrzeuge) | B | B |
| In der Luft abspringen (Fallschirm) · am Boden aussteigen | Y | Y |

Oben rechts sind **Radar** und **künstlicher Horizont**. Der Ring des Horizonts wird **grün**, wenn die Lage
für eine sanfte Landung passt. Auf der Erde zeigt das Radar die nächste brennende Stelle, im Weltall
Mond, Mars, Erde und ISS (logarithmische Skala).

**Fallschirmsprung:** etwa 2 s freier Fall, dann gleitet man; der Schirm öffnet sich spätestens auf 75 m
von selbst. Über dem Fuji trägt die Thermik nach oben. Wer im Meer landet, sitzt im **Schlauchboot**.

### Autos und Skateboard

| Aktion | Controller | Tastatur |
|---|---|---|
| Gas | RT | W |
| Bremse / rückwärts | LT | S |
| Lenken | linker Stick | ← / → |
| Skateboard: Sprung (Ollie) | A | Leertaste |
| Skateboard: Tricks (Drehungen, Flips) | rechter Stick | — |
| Feuerwehrauto: Wasserstrahl | B | B |
| Skateboard wegrollen lassen / herrufen | LB / RB | — |

X ist in Autos und auf dem Skateboard frei.

### Boote und U-Boot

| Aktion | Controller | Tastatur |
|---|---|---|
| Lenken | linker Stick ←→ | ← / → |
| Schub in 10-%-Stufen | rechter Stick ↕ | W / S |
| Bremse / rückwärts | X | C |
| U-Boot: tauchen / auftauchen (Nase runter/hoch) | linker Stick ↕ | ↑ / ↓ |
| Feuerwehrboot: Wasserstrahl · U-Boot: Sonar | B | B |
| Segelboot: am Steg anlegen, auf dem Meer ins Wasser springen | Y | Y |

Aus dem U-Boot steigt man nur aufgetaucht aus, und zwar ins Schlauchboot. Zurück geht es durch Heranfahren
und Antippen des Rumpfs.

### Zug

| Aktion | Controller | Tastatur |
|---|---|---|
| Einsteigen am Bahnsteig, aussteigen im Stand am Bahnsteig | Y | Y |
| Schub | rechter Stick ↕ | W / S |
| Bremse | X | C |
| Weiche im Stadtbahnhof: Ring oder Express | linker Stick ←→ | ← / → |

Eine gelbe Tafel am Gleis zeigt den Bremspunkt vor dem nächsten Bahnhof.

### Hafen: Kran und Frachtschiff

| Aktion | Controller | Tastatur |
|---|---|---|
| Kran: an den Fuß des Krans gehen und einsteigen | Y | Y |
| Kran drehen · Laufkatze · Haken heben/senken | linker Stick · LT / RT · rechter Stick | — |
| Kran: Container loslassen · Ladeplan | B · D-Pad ← | — |
| Schiff: an der Gangway einsteigen | Y | Y |
| Schiff: Schub · Ruder | rechter Stick ↕ · linker Stick | W / S · A / D |
| Schiff: Bremse · Horn | X · B | C · X |

### Rakete

Y an der Rampe steigt in die Ariane. Nach dem Countdown startet sie und landet zufällig auf dem **Mond** oder
dem **Mars**. Dort steigt man mit Y aus, läuft herum oder fährt Rover. Y im blauen Viereck steigt wieder ein,
Schub startet den Rückflug; die Rakete landet senkrecht auf ihrer Rampe auf der Startinsel.

### Surfen

Am Surfstrand steckt ein Brett im Sand (Y = nehmen). Mit dem Brett ins Wasser laufen, dann:
A wechselt zwischen **Stehen und Paddeln**, B springt, linker Stick lenkt. Wer stürzt, paddelt danach weiter.
Zurück am Strand hat man das Brett in der Hand; Y steckt es wieder an seinen Platz.

## ✈️ Fahrzeuge

| Fahrzeug | Wo | Spezialfunktion (B) |
|---|---|---|
| X-Wing | Vorfeld | Laser im Weltall; fliegt ins All |
| Canadair | Vorfeld | Wasser aufnehmen (übers Meer streifen) und über Feuern ablassen |
| Eurofighter | Vorfeld | — |
| Airbus A380 | Vorfeld | Passagiere steigen ein und aus |
| Transall (A400M) | Vorfeld | Kisten am Fallschirm abwerfen |
| Mustang | Vorfeld, Piste auf der Godzilla-Insel | — |
| Feuerwehrboot | rechts am Steg | Wasserstrahl |
| U-Boot | links am Steg | Sonar |
| Segelboot | am Steg | — |
| Schlauchboot | nach einer Landung im Meer | — |
| Feuerwehrauto (80 km/h) | Feuerwache auf jeder Flughafen-Insel | Wasserstrahl, Blaulicht und Sirene, wenn es brennt |
| Porsche (120 km/h, Drift) | Feuerwache | — |
| Skateboard (80 km/h) | überall auf den Inseln | Sprünge und Tricks |
| Shinkansen (bis 300 km/h) | Bahnhöfe | — |
| Frachtschiff | Häfen der drei Städte | Horn |
| Ariane 6 | Rampe | Flug zu Mond oder Mars |

Auf jeder Insel steht auf dem Vorfeld von jedem Flugzeug eines; das eigene Flugzeug bleibt dort geparkt,
wo man es verlassen hat.

Porsche und Skateboard fahren auch auf den **Gleisen und Brücken** der Bahn (Porsche bis 200 km/h,
Skateboard bis 160 km/h). Das Skateboard springt über Rampen, Schanzen und Kuppen in den Dörfern, über
parkende und fahrende Autos und auf Dächer, fährt durch Feuer und den Fuji hinunter bis 160 km/h; auf der
Godzilla-Insel gibt es einen Funpark.

## 🏝️ Die Inselwelt

- **16 Inseln**, die sich endlos wiederholen: 1 München, 2 Mosbach (Baden), 3 Jakarta, 4 Tokio, 5 Madeira,
  6 Amman, 7 Hanoi, 8 Kairo, 9 Berlin, 10 Manila, 11 Lima, 12 Binz, 13 Kathmandu, 14 Canberra,
  15 Minneapolis, 16 Reykjavík. Dazu Insel 17, die **Godzilla-Insel**: Wildnis mit Mini-Godzillas,
  Mustang-Piste und Skate-Funpark.
- Jede Insel hat einen Stil (Europa, Asien, Wüste, Amerika) mit passenden Häusern und Tieren
  (Kamele, Pandas, Lamas, Elche, Hasen, Eichhörnchen, Schildkröten am Strand, Entchen auf den Seen).
- **Tokio, Berlin und Minneapolis** sind Städte mit Wolkenkratzern, Stadtbahnhof und Hafen
  (Kran, Container, Frachtschiff).
- **Fuji-Vulkane** auf den Inseln 3, 5, 10, 11, 12, 13 und 16: sie brechen aus und entzünden Feuer.
  Man kann sie zu Fuß besteigen. Wer in den Krater läuft, wird von einem Ausbruch **1 km hoch** geschleudert
  und kommt am Fallschirm herunter.
- **Feuer** löscht man mit Canadair, Feuerwehrboot oder Feuerwehrauto.
- **Dörfer** mit Straßen, Laternen und Leuchttürmen; im **Stadtleben** laufen Figuren und ein Hund und ein
  Fuchs herum, KI-Feuerwehrautos und Polizeiautos fahren.
- **Bahn:** ein Ring durch alle 16 Inseln und ein Express zwischen den Städten 4 → 15 → 9, mit Tunneln und
  hohen Brücken.
- **Auf und im Meer:** Flugzeugträger, Kreuzfahrtschiff, Frachter, Containerschiff, Großsegler, KI-Flugverkehr,
  Möwen, Seelöwen und Robben; unter Wasser Fische, Rochen, Orcas und Wracks.
- **Surfstrände** mit Brandung und den Meoto-Iwa-Felsen.
- **Tag und Nacht:** 3 min Tag, 2 min Dämmerung, 3 min Nacht, 2 min Morgen.

## 🚀 Weltall

Mit dem **X-Wing** steil nach oben fliegt man ins All (Warp-Streifen). Dort gibt es:

- den **Mond** mit Mondbasis und Mondfahrzeug,
- den **Mars** mit dem Rover Perseverance,
- die **ISS** und das **Space Shuttle**,
- KI-X-Wings und **Asteroiden**, die man mit dem Laser (B) zerlegt,
- Erde, Sonne und Sterne.

Auf Mond und Mars kann man landen, aussteigen, herumlaufen und Rover fahren.

## 📦 Laden und offline

- Beim ersten Start lädt das Spiel rund **190 MB**; der Ladebalken zeigt den Fortschritt in MB.
- Ein **Service Worker** speichert jede Datei einzeln. Danach läuft das Spiel offline, und ein Update lädt
  nur die Dateien, die sich geändert haben.

## 🔧 Technik

- Reines HTML + JavaScript + WebGL mit **[three.js](https://threejs.org)** (r128, GLTFLoader).
  Keine Installation, kein Build. Alle Modelle und Sounds sind als Base64 in `*_glb.js`/`*_snd.js` eingebettet,
  deshalb läuft das Spiel online und per Doppelklick lokal (`file://`).
- `Flugspiel.html` ist die Engine; die Erweiterungen hängen sich der Reihe nach an:
  `flugspiel_neu.js` (Grundlagen, Start zu Fuß), `fgr.js` (Spielfigur, Fallschirm, Schwimmen),
  `passagiere.js`, `inselwelt.js` (Inseln, Fuji, Godzilla-Insel), `ladung.js` (Transall-Kisten),
  `bahn.js` + `zug.js`, `hafen.js`, `stadtleben.js`, `surfen.js`, `nacht.js`, `segelboot.js`,
  `ringe.js` (Einstiegsringe), `auto.js` (Autos, Skateboard), `ariane.js`.
- `sw.js` ist der Service Worker. Seine Dateiliste (Git-Hash und Größe je Datei) und `ladeliste.js`
  (für den Ladebalken) erzeugt `werkzeug/sw_dateien.cjs`; das erledigt der Pre-commit-Hook zusammen mit
  dem Hochzählen der Version.

## 🙏 Danksagungen

Dieses Spiel wäre ohne die großartige Arbeit vieler Künstlerinnen und Künstler nicht möglich.
Ein herzliches Dankeschön an die folgenden Damen und Herren, deren 3D-Modelle über
**[Sketchfab](https://sketchfab.com)** unter Creative-Commons-Lizenzen bereitgestellt wurden
(Namensnennung gemäß Lizenz):

| Modell | Künstler/in (Sketchfab) |
|---|---|
| Canadair CL-215 | **AlessioPassera** |
| Lowpoly Eurofighter Typhoon F2 | **SIpriv** |
| Orthoceras – Steampunk Abyssal Cruiser | **Red Kaiser** |
| Airbus A380-800 | **OUTPISTON** |
| Transall: „C-400“ (A400M), CC-BY-NC-4.0 | **42manako** |
| P-51 Mustang | **UlissesVinicios** |
| Fire Rescue Boat | **gogiart** |
| Mercedes Atego Fire Engine | **Aeroux Games 3D** |
| Parachute | **stroodledoodle** |
| Parachute Simple | **TopNotch Assets** |
| Gerald R. Ford Aircraft Carrier | **Usman Zia** |
| The Wharf – Fishing Harbor | **Mehdi Shahsavan** |
| X-Wing 2.0 | **GaryPhelps** |
| Earth · Moon · Mars | **Akshat** |
| Moon – Giordano Bruno Crater · Mars – Aram Chaos Region · Sun | **Sebastian Sosnowski** |
| Minecraft Java Edition Stars | **AjaxGb** |
| Spacedrive | **tamminen** |
| Asteroid 01 | **exabyte** |
| Moonbase | **eggshell.d** |
| ISS | **colinf** |
| Space Shuttle | **Jan Tesař** |
| Perseverance (NASA Mars Landing 2021) | **Thomas Flynn** |
| Mondfahrzeug (Lunar Rover), Deutsches Museum Inv.-Nr. 2019-407 – CC-BY-SA-4.0; im Spiel verkleinert, diese Fassung steht ebenfalls unter CC-BY-SA | **Deutsches Museum Digital** |
| Astronaut im Raumanzug | **LasquetiSpice** |
| Schlauchboot | **Mike0916** |
| Kreuzfahrtschiff | **farhad.Guli** |
| Liberty-Frachter | **AlanTinka** |
| Containerschiff | **RM02** |
| Großsegler | **Liaval** |
| U-Boot (Submarine) | **Helindu** |
| Killerwal (Killer Whale) | **Trouvaille** |
| ESA Ariane 6 (64), CC-BY-4.0 | **Clarence365** |
| Mount Fuji – Honshu, Japan (vereinfacht auf 2.752 Dreiecke), CC-BY-4.0 | **Rafael Kenji Horota** |
| Street Light Lamp (Straßenlaternen), CC-BY-4.0 | **amurin** |
| Lighthouse (Lampe mit Dreh-Animation, Laterne, Tür, Fenster; Turm nachgebaut), CC-BY-4.0 | **dylanheyes** |
| N700-3000 Series Shinkansen (Triebwagen und Mittelwagen), CC-BY-4.0 | **Layo** (bciarfello) |
| Cargo Ship 06 without containers (Frachtschiff im Stadthafen), CC-BY-4.0 | **gogiart** (agt14032013) |
| Cargo Ship 06 (beladenes Frachtschiff, auf 52.000 Dreiecke und 256-px-Texturen verkleinert), CC-BY-4.0 | **gogiart** |
| Container (Hafen, skaliert, eingefärbt), CC-BY-4.0 | **H.A.K_Niazi** |
| Building crane low poly (Hafenkran, Haken/Laufkatze ersetzt), CC-BY-4.0 | **Mostafa Hamed** |
| Prancha de Surf / surfboard (Surfbrett, ausgerichtet, skaliert), CC-BY-SA-4.0 | **Leandro Cruz** |
| Sailboat (Segelboot am Steg), CC-BY-4.0 | **JinnMx** |
| Bactrian Camel (Low Poly), CC-BY-NC-SA-4.0 (Kamele auf den Wüsteninseln) | **Nyilonelycompany** |
| Panda, CC-BY-4.0 (asiatische Inseln) | **firoh** (Assets 4 Games) |
| Godzilla, CC-BY-4.0 (Mini-Godzillas, verkleinert und aufgehellt) | **savounited** |
| Sea Turtle und SeaTurtle Baby – Animated Low Poly, CC-BY-NC-4.0 (an den Stränden) | **WildPoly3D** |
| Llama, Rabbit, Rabbit Baby, Squirrel, Moose – Animated Low Poly, CC-BY-NC-4.0 | **WildPoly3D** |
| Wooden Duck Toy (Entchen auf den Seen), CC-BY-4.0 | **Ujjwal Chauhan** |
| Ring-Billed Gull (sitzend und im Flug), CC-BY-4.0 | **Oregon State University Ecampus** (osuecampus) |
| Fox (Fuchsi), CC-BY-4.0 | **pxltiger** |
| Shiba Inu Doggy (Barki), CC-BY-4.0 | **aaadragon** |
| 1982 Porsche 911 Offroad (Porsche an der Feuerwache, auf ~40.600 Dreiecke reduziert und umlackiert), CC-BY-4.0 | **Vyacheslav** |
| [Skateboard Free](https://sketchfab.com/3d-models/skateboard-free-ef605aba69b6442cac62bd6277676a76) (auf ~5.400 Dreiecke reduziert), CC-BY-4.0 | **Daniel Moon** |
| Police Car (Polizeiauto im Stadtleben), CC-BY-4.0 | **S.Stecca** |
| Spielfigur FGR (eigenes Foto → Google Gemini → Bambu Lab MakerWorld → Adobe Mixamo, 24 Animationen) | **workFLOw42** |
| Figuren im A380 und im Stadtleben (aus „Das Geheimland“ und „Reise nach Japan“, gleicher Weg wie FGR) | **workFLOw42** |
| Vierte Person HCH (A380, Stadtleben): eigenes Modell (Tripo) → Adobe Mixamo | **workFLOw42** |

**Sounds** (alle [Pixabay](https://pixabay.com), Pixabay-Lizenz):
- Motoren, Crash, Ambiente: „Prop Plane“, „Jet Engine“, „Thai Motor Boat“ (freesound_community), „Car Crash Sound Effect“
  und „Deepsea Sonar“ (Dragon Studio), „Seagulls in Coastal Village“ (jonathanslattermusic), „Ocean Waves“ (magiaz).
- Godzilla: „Godzilla Roars“ (freesound_community), „Kamata grito“ (skullhuskxen), „Colossal Footsteps“ (Dragon Studio).
- Zug: „8 Freight Train“ (freesound_community, ID 58909).
- Schiff: „Big Ship Stationary 2“ (freesound_community, ID 63726), „Big Ship Horn Blast“ (flutie8211, ID 546920),
  „Ship Engine“ (freesound_community, ID 32705).
- Autos: „Porsche“ (Standgas) und „Engine“ (ID 47745, Fahren), beide freesound_community.
- Rakete: „Rocket Launch“ (Pixabay-Nutzer 49053354, ID 306441).

Vielen Dank für eure Kreativität und dafür, dass ihr eure Werke mit der Community teilt! ❤️

## 📄 Lizenz
Der Spielcode ist frei nutzbar. Die 3D-Modelle und Sounds unterliegen ihren jeweiligen Lizenzen
(siehe Danksagungen). Bei Weiterverwendung bitte die Namensnennung der Autorinnen und Autoren beibehalten.
