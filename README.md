# Flugspiel 🛩️

Ein kindgerechtes 3D-Flugspiel zum freien Fliegen, Löschen, Retten und Abwerfen — läuft komplett
**im Browser**, auf Desktop und Android. Gedacht für kleine Kinder — daher
**keine Lesetexte im Spiel, nur Symbole und Farben**.

Offene Punkte stehen in **[TODO.md](TODO.md)**.

## ▶️ Spielen
**[→ Jetzt spielen](https://workflow42.github.io/flightsimulator/Flugspiel.html)**
(`https://workflow42.github.io/flightsimulator/Flugspiel.html`)

- Läuft in **Chrome / Edge** am besten (Firefox/Safari eingeschränkt bei Controller/Vibration).
- Am Handy: **Bluetooth-Controller** koppeln (z.B. 8BitDo), dann im Chrome-Menü
  „Zum Startbildschirm hinzufügen“ → startet im Vollbild wie eine App.
- **Ton** ist standardmäßig an (D-Pad ↓ bzw. Taste **N** schaltet ihn aus und wieder an).

## 🕹️ Steuerung

| Aktion | Controller (X-Input) | Tastatur |
|---|---|---|
| Lenken | linker Stick ←→ | ← / → |
| Nase hoch/runter | linker Stick ↕ | ↑ / ↓ |
| Rollen (loslassen = richtet sich auf) | LT / RT | Q / E |
| Schub 0–100 % | rechter Stick ↕ | W / S |
| **Umsehen** (nur zu Fuß) | rechter Stick ↕←→ | I / J / K / L |
| Vollgas | — | Leertaste |
| **Boost** (halten): 100 % + extra Schub | — *(seit 04.11.2026 nur Tastatur)* | Shift |
| **Bremse / Umkehrschub** (halten; losgelassen weiter mit der jetzigen Fahrt) – auch Auto, Zug, Schiff, Boote | X | C |
| **Geraderichten** in der Luft · zu Fuß **springen** · beim Surfen **stehen ⇄ paddeln** | A | Leertaste (zu Fuß) |
| **Ein- und aussteigen, umsteigen** · in der Luft **abspringen** (Fallschirm) | Y | Y |
| **Spezialfunktion** (Wasser, Kisten, Laser, Horn, Wasserstrahl …) · zu Fuß **knien** · beim Surfen **springen** | B | B |
| Im **Schlauchboot** fahren: lenken · Schub | L-Stick ←→ · R-Stick ↕ | ← → · W / S |
| Modell wechseln *(abgeschaltet – umgestiegen wird am Vorfeld)* | D-Pad → | M |
| Kamera wechseln | — | V |
| Ansicht von links/rechts (halten) – auch in Zug, Frachtschiff und beim Fallschirmsprung | LB / RB | — |
| Hilfe/Anleitung ein/aus (pausiert das Spiel) | D-Pad ↑ | H |
| Ton an/aus | D-Pad ↓ | N |
| Reset | Start | R |

Oben rechts: **Radar** und darunter ein **Gyroskop / künstlicher Horizont** — sein Ring wird
**grün**, wenn die Fluglage für eine sanfte Landung passt. In der Inselwelt zeigt das Radar die
**nächstgelegene brennende Stelle** (bewusst nur eine, sonst wird die Scheibe zu voll), im Weltall
die anfliegbaren Ziele: **Mond, Mars, Erde und ISS**, jedes in eigener Farbe (der Todesstern ist seit 04.11.2026 entfernt).

Im Weltall ist die Radar-Skala **logarithmisch**, denn dort liegen 2 km (ISS) und 900 km (Sonne)
nebeneinander: linear gerechnet klebten ISS und Erde beide unter dem eigenen Flieger-Symbol in der
Mitte. So bekommt jede Größenordnung denselben Platz und man kann die Ziele auseinanderhalten.

### Selbst-Aufrichten der Querlage
Lässt man **LT/RT** (bzw. **Q/E**) los, dreht sich die Schräglage von allein wieder auf null — der
Flieger legt sich also waagerecht, ohne dass man gegensteuern muss. Betroffen ist **nur die
Querlage**: die Nase bleibt, wo der linke Stick sie hingestellt hat, Steigen und Sinken sind
unverändert steuerbar.

Damit **Kunstflug** möglich bleibt, wirkt die Hilfe nur bis **60° Querlage**. Wer weiter rollt
(Richtung Rückenflug), bleibt dort liegen und kann die Rolle sauber durchziehen; kleine Schräglagen
räumt der Flieger von selbst auf.

**Im Weltall gilt sie ebenso — und dort ist sie sogar wichtiger.** Die Querlage erzeugt nämlich eine
Kurve (wie bei einem echten Flugzeug), also driftete ein schräg stehender X-Wing dauernd vom Kurs ab
und flog am angepeilten Planeten vorbei. Jetzt stellt er sich beim Loslassen wieder gerade, und der
Kurs hält. Weil die Kamera im All mitrollt, dreht sich dabei die Sternenkulisse sichtbar mit zurück.

### Kein Aufgaben- und kein Verkehrsschalter mehr
Die früheren **Aufgaben** (RB / T) sind **ausgebaut**: vorgegebene Zielringe und die Erfolgsmeldung
danach haben sich als unpraktisch erwiesen. **Alle Fähigkeiten bleiben** — es brechen Brände aus,
die man löschen kann, der Airbus transportiert Leute von A nach B, die Transall wirft Fracht ab.
Man sucht sich das Wohin nur selbst aus. Der **Flugverkehr läuft immer** (kein LB / J mehr), und
das HUD zeigt entsprechend keine Schaltersymbole.

## ✈️ Flugzeuge, Boot & was man mit ihnen macht
Jedes Modell startet an einem passenden Ort (Hafen, Landebahn, Stadt oder Flugzeugträger) — der
**X-Wing im Hangar des Todessterns**. **Das Spiel startet mit ihm**; mit **Y** bzw. **M** schaltet man
durch die Modelle, und jedes andere Modell beginnt wieder in der Inselwelt:

- **Canadair CL-215** (Löschflugboot) — 🔥 **Waldbrand löschen**: tief übers Wasser fliegen füllt den
  Tank, über dem Feuer **B** = Wasser ablassen. Als Flugboot setzt sie auf **Wasser** auf und darf auf
  die **Landebahn** und aufs **Trägerdeck** — mitten auf dem Meer ist der Träger der nächste Platz zum
  Nachtanken. Mit 18,5 m Spannweite passt sie auf die 38 m Deckbreite.
- **Dornier Alpha-Jet** — Kunstflug-Jet (Looping/Rolle), **Überschall** bei Vollgas. **B = Schleudersitz**.
  Startet/landet auf Landebahn oder Flugzeugträger.
- **Airbus A380** — 🧍 **Menschen transportieren**: auf einer Landebahn stehen bleiben, Leute steigen
  um — bei **jeder** Landung, auf **jeder** Bahn. Man fliegt sie also weiter von A nach B und sucht
  sich B selbst aus. Startet in einer Wolkenkratzer-Stadt.
- **Transall (A400M)** — 📦 **Fracht abwerfen**: auf der **Landebahn** oder auf dem **Trägerdeck**
  4 Kisten laden (das 📦 über dem Flieger zeigt es an), dann mit **B** am Fallschirm abwerfen — wo man
  mag, ein vorgegebenes Ziel gibt es nicht mehr. Sie startet auf der Bahn einer **Nicht-Stadt-Insel**:
  träge wie sie ist, wäre eine Schneise zwischen Wolkenkratzern ein unschöner Anfang.
- **P-51 Mustang** — flotter Warbird (Kunstflug), **B = Schleudersitz**. Startet auf der Landebahn einer
  **Nicht-Stadt-Insel** — sie ist ein Warbird, kein Marineflieger, und dort findet man sie leichter
  wieder. Landen darf sie weiterhin überall auf einer Insel und auf dem Trägerdeck.
- **Feuerwehrboot** 🚤 — **fährt** auf dem Meer statt zu fliegen und ist das siebte Fahrzeug in der
  **Y/M**-Reihe. Es startet **vor dem Hafen** einer Insel im offenen Wasser (weiter draußen als die
  Canadair, weil die Hafenmole für ein Boot eine Wand ist und es dort sonst nicht wegkäme).
  Es liegt mit **1,5 m Tiefgang im Wasser** (nicht darauf — sonst sähe man die Schrauben) und nickt
  mit der Dünung; gelenkt wird mit dem linken Stick, der Schub arbeitet wie bei den Fliegern als
  Zielgeschwindigkeit (rund 86 km/h bei Vollgas), und **A/C** fährt rückwärts. Weil eine laufende
  Schraube auch im Stand Wasser aufs Ruder drückt, dreht es sich selbst dann, wenn es steht.
  **Land und Strand sind eine Wand**: es rammt nicht und sinkt nicht, es kommt einfach nicht weiter.
  An einer Küste **gleitet es entlang** — auch dann, wenn man genau senkrecht darauf zufährt: es
  sucht sich selbst die freie Richtung und dreht die Fahrt dorthin, statt anzuhalten.
  **B = Wasserstrahl** nach vorn (2,5 s), der alles Brennende um den Zielpunkt des Strahls löscht:
  einen **Waldbrand am Ufer** genauso wie die **brennenden Wracks** abgestürzter KI-Flieger und die
  Brände der KI-Canadairs. Zusammen reicht das rund **160 m** weit — nach **hinten** löscht es nicht.
  Er kommt aus der **Bugkanone**, und zwar seit einer Korrektur wirklich von dort: vorher begann er
  4 m vor der Bootsmitte auf 7,1 m über dem Kiel — das Boot ist aber nur 6,4 m hoch, der Strahl
  entstand also **über dem Mast**, mitten in der Luft. Am gebauten Modell ausgemessen sitzt die Kanone
  6,4 m vor der Mitte (1,6 m hinter der Bugspitze) und 4,12 m über dem Kiel.
  Es klingt nach **Motorboot**: ein tiefes Bollern, das synthetisch erzeugt wird (die sechs Sounds im
  Spiel sind alle Flugzeugmotoren, und ein Bootssample hätte die Datei vergrößert). Rückwärts klingt
  es genauso — die Schraube dreht ja nur andersherum.
  Einen **Tank braucht es nicht**: das Boot schöpft aus dem Meer, unter dem es fährt. Höhenanzeige,
  Gyro und Flugschatten sind beim Boot ausgeblendet, weil sie dort nichts zu sagen haben, und die
  Kamera sitzt weiter hinten und höher (55 m / 14 m) als bei den Fliegern — aus der Flieger-Ansicht
  sah man vom Boot fast nur den Aufbau.
- **X-Wing** 🚀 — **Senkrechtstarter** und mit Abstand der schnellste: **Schallmauer schon bei 50 %**
  Schub, **Mach 2 bei Vollgas** (2470 km/h). Unter 30 % steuert der Schub nicht die Fahrt, sondern die
  Senkrechte:
  - **20 % = abheben und schweben** — er steigt auf 20 m über Grund (Landebahn, Wiese, Trägerdeck,
    Wasser oder Mondkrater) und **bleibt dort stehen**. Ist er schon höher, hält er einfach seine Höhe.
  - **ab 30 % = waagerechter Vorwärtsflug** — die Höhe bleibt, er beschleunigt geradeaus. Steigen und
    Sinken kommen dann aus der Nase, wie beim Alpha-Jet.
  - **10 % = Senkrechtlandung** mit 10 m/s, setzt immer sauber auf. **0 % = Antrieb aus** — dann fällt er.

  Er darf **überall landen**. Solange der Antrieb läuft, trägt ihn sein Repulsorlift: er sackt nie
  durch und hat keinen Strömungsabriss.

**Abstürze über dem Meer**: Fährt man das Feuerwehrboot, fällt regelmäßig einem KI-**Jet** über
offenem Wasser das Triebwerk aus — etwa alle 20 Sekunden einer, und zwar **rund zehn Sekunden
Fahrzeit voraus**, damit man ihn herunterkommen sieht. Liegt dort eine Insel, weicht der Ort seitlich
aus, bleibt aber im Blickfeld. Der Pilot kommt am Fallschirm herunter, das **Wrack brennt auf dem
Wasser** — und bleibt dort liegen, bis man es selbst gelöscht hat (die KI-Feuerwehr hält sich dann
zurück, sonst wäre der Brand aus, bevor man da ist). Das Radar zeigt, wo. Ohne Boot passiert das
nicht: dann stürzt nur ab, wer wie bisher gegen einen Berg oder ein Haus fliegt.

Das war nötig, weil Abstürze sonst **ausschließlich an Land** passieren — die Auslöser sind Berge und
Häuser — und ein Wrack dort bis zu 199 m vom Ufer liegt, also außerhalb der Reichweite eines Boots.
Es gab für das Feuerwehrboot also nie eine Absturzstelle zu löschen, nur Waldbrände.

**Brände** brechen aus, solange man ein **Löschfahrzeug** steuert — die **Canadair** oder das
**Feuerwehrboot**. Für das Boot brennt es dabei **nahe am Ufer** (auf 80–93 % des Inselradius),
weil sein Strahl nicht weit reicht und es nicht an Land kann; für die Canadair bleibt die ganze
Wiese offen (35–75 %). Das **Radar** zeigt die nächste brennende Stelle. Auch die **KI-Canadairs**
legen eigene Brände, und die kann man mit beiden Löschfahrzeugen selbst ausmachen.

**Am Fallschirm** hängt beim Schleudersitz ein **Astronaut** — dasselbe Modell, mit dem man auch
aussteigen kann, unter einem echten Fallschirm. Das gilt für den Spieler **und** für die
KI-Flieger; vorher waren das ein Zylinder mit Kugelkopf und eine Halbkugel. Denselben Schirm tragen
jetzt auch die **Transall-Kisten**, damit alles zusammenpasst. Kommt ein Springer **aufs Meer**
herunter, wird er auf einem **Schlauchboot** gerettet und der Schirm verschwindet — siehe
[Ins Wasser](#-ins-wasser-das-schlauchboot).

**Absturz**: Wer zu langsam wird (Strömungsabriss), gegen Berg/Haus/Hafen/Trägerwand fliegt oder falsch
aufsetzt, stürzt ab — dann rückt die **Feuerwehr** an (Löschauto an Land, Boot auf dem Wasser).
Im Strömungsabriss kippt die Nase nach unten und der Flieger **fällt wirklich** (aus 300 m ist er in
7–10 s unten): kein Auftrieb, keine Ruderwirksamkeit, und der Leerlauf bremst den Sturz nicht ab.
Herauskommen geht nur mit Fahrt — Nase runter und Schub geben.

## 🧑‍🚀 Aussteigen und herumlaufen

Wer **gelandet** ist, steigt mit **Y** aus und läuft als Astronaut umher. Das geht auf **Insel,
Landebahn, Wolkenkratzer-Stadt, Trägerdeck, Mond und Mars** — überall dort, wo fester Boden ist.
**Aussteigen** geht **nicht** in der Luft, nicht über Wasser und nicht mit dem Feuerwehrboot. Ins
Wasser kann man aber zu Fuß hinein — dort steht man dann im **Schlauchboot** (siehe unten).

- Der **linke Stick** (bzw. die Pfeiltasten) steuert wie ein Fahrzeug: ←→ dreht, ↕ läuft vor und
  zurück. „Vorwärts" ist also immer die Blickrichtung — für Kinder einfacher als eine Steuerung, die
  sich nach der Kamera richtet.
- **B hüpft**, und zwar mit derselben Absprungkraft überall — nur die **Anziehungskraft** ist
  verschieden. Auf der Erde kommt man gut **1 m** hoch, auf dem **Mars 2,8 m** und auf dem **Mond
  6,5 m**: genau das Sechsfache, weil der Mond ein Sechstel der Erdanziehung hat. Das ist der Reiz
  daran, deshalb wird es bewusst nicht ausgeglichen.
- **Über den Strand** darf man laufen, bis ins Wasser hinein. Vorher endete der feste Grund an der
  Grasfläche, während der **Sandrand 12 % weiter** reicht — man blieb also **31 m vor der Wasserlinie**
  mitten auf dem sichtbaren Strand stehen (gemessen). Für **Flugzeuge** ist der Strand weiterhin Wasser:
  daran hängt, wo gelandet werden darf.
- Häuser und Berge sind fest; an einer Kante läuft man entlang.
- Das **Flugzeug bleibt stehen**, wo man gelandet ist, mit abgeschaltetem Motor. Kommt man ihm
  wieder näher als **8 m**, wird **B zum Einsteigen** — das HUD zeigt mit ✈️ bzw. ⤒ an, was B gerade
  tut. Der Radius ist bewusst kleiner als die Spannweite eines X-Wing (11 m), damit man direkt neben
  dem Flieger noch hüpfen kann.
  Weiter als 4 km kommt man nicht weg, sonst verlässt man die geladene Welt.
- Die Kamera folgt von **hinten**, leicht von oben. **LB/RB** gehalten zeigt von der Seite — dieselben
  Tasten wie im Flugzeug.
- Mit dem **rechten Stick** kann man sich **umsehen**: ←→ schwenkt den Blick nach links und rechts,
  ↕ hebt ihn **in den Himmel** (bis 52° hinauf) oder senkt ihn **auf den Boden** vor sich (25°
  hinunter). Der Stick ist zu Fuß komplett frei — im Fahrzeug steuert er den Schub, aber draußen ist
  der Motor aus. Entscheidend ist, dass das **Blickziel** mitwandert und nicht nur die Kamera um den
  Astronauten kreist: sonst schaut man immer nur auf ihn, und „nach oben schauen" gibt es nicht.
- Das **HUD oben links** zeigt zu Fuß **Höhe**, **Lauftempo** (rund 22 km/h) und die **Sprungweite**
  in Metern statt Schub — der Motor ist draußen ja aus. Die Weite bleibt nach der Landung stehen,
  damit man sie ablesen kann: auf der Erde etwa 6 m, auf dem Mars 14 m, auf dem **Mond 40 m** — und
  vom **Dach der Mondbasis** noch deutlich weiter.
  **Lässt man ihn los, gleitet die Kamera von allein wieder hinter den Astronauten**, damit man die
  Orientierung nicht verliert. Gelaufen wird weiter mit dem linken Stick: Blick und Laufrichtung sind
  unabhängig, das Umsehen dreht die Figur also nicht. Auf der Tastatur liegt es auf **I J K L**.
- Das **Radar** zeigt draußen, wo die Fahrzeuge stehen. Auf der Erde ist das dein Flugzeug, auf
  **Mond und Mars bis zu drei Blips in eigenen Farben**: **weiß** der X-Wing, **orange** der
  Mars-Rover, **blau** der Lunar Rover. Sitzt man im Rover, bleibt nur der weiße X-Wing übrig — man
  fährt ja gerade das andere Fahrzeug. Der Maßstab ist ein anderer als im Flug (500 m statt 2500 m
  füllen die Scheibe), denn zu Fuß sind ein paar Hundert Meter weit. Brände zeigt es nicht — löschen
  kann man zu Fuß ohnehin nicht.
- Auf **Mond und Mars** steht **30 m rechts neben dem gelandeten X-Wing ein Fahrzeug**, in das man
  **einsteigen und wegfahren** kann (siehe eigenes Kapitel). Es **folgt nicht mehr**: früher setzte es
  sich jeden Frame neben den Astronauten, war dabei aber reine Deko. Jetzt läuft man entweder selbst
  oder fährt. Damit ist auch die **orange Leuchtsäule** weg, die auf einen gewürfelten Ankerpunkt
  45–80 m weit zeigte — das Fahrzeug steht ja sichtbar daneben. Seine Bodenhöhe wird über ein kleines
  Kreuz gemessen, nicht an einem einzelnen Punkt: das Höhenraster von Mond und Mars hat nur alle 59 m
  einen Stützpunkt, und dazwischen sank ein mehrere Meter langes Fahrzeug sonst in den Hang ein.
- Der **Astronaut hat die Arme angelegt**. Das Originalmodell schwebt mit ausgestreckten Armen; die
  Pose wurde umgerechnet, damit er wie ein Fußgänger aussieht (Spannweite von 262 auf 76 Einheiten,
  bei unveränderter Höhe und Tiefe).
- Während man draußen ist, richtet sich die **Welt am Astronauten aus**, nicht am abgestellten
  Flugzeug: Boden-Kacheln, Bodenhöhe, Meer und Inseln werden um ihn herum nachgezogen. Ohne das
  passierte alles am Standort des Fliegers — die Kachel unter den Füßen fehlte, und die Bodenhöhe
  galt für eine Stelle Hunderte Meter entfernt. Auf dem **Mars** fiel das am stärksten auf, weil sein
  Höhenraster mit 59 m Stützpunktabstand doppelt so grob ist wie das des Mondes (24 m) — die
  Mars-Kachel ist bei gleicher Rasterzahl 2,5-mal so groß.
- Auf der **Mondbasis** zählt beim Laufen die Höhe **ihrer Fläche**, nicht der Kraterboden darunter.
  Die Basis wird über das Relief angehoben (bis über 20 m), sonst steckte sie im Hang — wer das nicht
  mitrechnet, sackt genau um diese Anhebung durch.

## 🛳️ Schiffe auf dem Meer

Auf dem offenen Meer fahren vier echte Schiffe ihre Bahnen — **langsam und gemächlich**, wie es sich
für Handelsschiffe gehört. Sie sind **keine Kulisse**, sondern feste Hindernisse: wer hineinfliegt,
stürzt ab, genau wie an einem Berg oder am Trägerrumpf. Darüber weg geht.

| Schiff | Länge | Tempo | Modell von |
|---|---|---|---|
| 🚢 Containerschiff | 300 m (Panamax) | 18 km/h | **RM02** |
| 🛳️ Kreuzfahrtschiff | 250 m | 20 km/h | **farhad.Guli** |
| 🚢 Liberty-Frachter | 135 m | 16 km/h | **AlanTinka** |
| ⛵ Großsegler | 90 m Rumpf, 60 m Masthöhe | 11 km/h | **Liaval** |

### Und die Flugzeugträger?
Nach dem Einbau der Schiffe wirkte es, als gäbe es **weniger Träger**. Nachgemessen: es waren
genauso viele wie vorher. Der Würfel im Code steht auf 10 %, gilt aber nur für **Wasserzellen** — und
53 % aller Zellen sind Inseln. Effektiv kamen so nur **3,8 %** aller Zellen auf einen Träger (24 in
625 Zellen gemessen). Die Schiffe teilen also nur die Aufmerksamkeit und verdecken Träger im
Blickfeld; die Häufigkeit war unverändert.

Trotzdem angehoben, weil man ihnen öfter begegnen soll: Schwelle 0,10 → **0,18**, damit **41 statt
24** Träger in denselben 625 Zellen (6,6 % statt 3,8 %).

Die Größen stimmen **zueinander** und zu den echten Vorbildern; der Flugzeugträger im Spiel ist
280 m lang, alles liegt also in derselben Größenordnung. Sieben Schiffe fahren gleichzeitig in einem
Ring von 1,2 bis 2,4 km um den Spieler und werden nachgezogen, wenn man weiterfliegt — genau wie der
Flugverkehr in der Luft.

**Warum 2,4 km und nicht mehr:** dort endet das Wasser. Das Meeresgitter ist 6 km groß, reicht also
3 km um den Spieler — und es ist **quadratisch**, quer zur Kante ist bei genau 3 km Schluss. Vorher
wurden Schiffe bis 3,5 km ausgesetzt und erst bei 5,2 km recycelt: **45,9 %** aller möglichen
Schiffsplätze hatten damit *gar kein* gerendertes Wasser unter sich. Ein Schiff nimmt seine Höhe aus
der Wellenformel, schwebte dort also sichtbar in der Luft — mit dem ganzen schwarzen Unterwasserrumpf
frei. Genau so ein Schiff war auf einem Screenshot zu sehen.

- **Die Hülle ist ein Rechteck, kein Kreis.** Bei einem 300-m-Schiff wäre ein Kreis eine 300 m breite
  Sperrzone, durch die man nicht mehr seitlich vorbeifliegen könnte. Gerechnet wird deshalb im
  Koordinatensystem des Schiffs: 46 m quer daneben ist frei, 46 m in Längsrichtung ist noch Rumpf.
- **Sie meiden Land selbst.** Geprüft wird eine halbe Schiffslänge **vor dem Bug**, sonst schiebt sich
  ein 300-m-Schiff mit der Nase in den Strand, bevor sein Mittelpunkt Land erreicht. Kommt Land, dreht
  es über mehrere Sekunden sichtbar ab — ein Frachter wendet nicht ruckartig.
  Über drei Minuten Spielzeit gemessen: **0-mal** auf Land, **0-mal** ineinander, geringster Abstand
  zwischen zwei Schiffen 355 m.
- **Auch die KI-Maschinen sehen die Schiffe** — und den Flugzeugträger. Das fehlte zunächst: ihre
  Hindernisliste kannte nur Inseln, weil alles auf dem Meer nicht im Zellenraster steht. Sie flogen
  durch die Handelsschiffe *und* durch den Träger hindurch. Jetzt gilt für sie dasselbe wie an Land:
  Airliner ziehen hoch und weichen aus, Jets stürzen ab.
- **…aber nicht in jedem Flugzustand — ein Jet flog weiter durchs Containerschiff.** Die Vermeidung
  lief nur in fünf von zwölf fliegenden Zuständen. Der auffälligste war die **Träger-Platzrunde**
  (`carrierLap`): dort kreist ein Jet auf **Deckhöhe (12 m)** und sah überhaupt keine Hindernisse,
  während ein Containerschiff 47 m hoch ist. Ebenso fehlten `toFire`, `toTarget` und `landing` —
  normale Reisestrecken, auf denen bloß nie gemessen wurde.
  Die Platzrunde durfte man dabei **nicht** einfach dazunehmen: die Hindernisabfrage meldet für den
  Träger genau die Deckhöhe, und die Gefahrenschwelle liegt 25 m darüber. Der Jet hätte seinen
  **eigenen Träger** als Hindernis gesehen und wäre bei jedem Landeversuch abgestürzt (nachgerechnet,
  bevor es eingebaut wurde). Sie bekommt deshalb eine eigene, engere Prüfung, die **nur die
  Handelsschiffe** kennt und alle 30 m abtastet statt an drei Punkten — auf Deckhöhe zählt jeder
  Meter, und die Lücken der normalen Abtastung sind bei 200 m/s bis zu 153 m breit, ein Schiff quer
  aber nur rund 45 m. Erkannt wird jetzt ab 300 m Entfernung.
  `toWater`, `dropFire` und `dropping` bleiben bewusst **aus**: dort fliegt die Maschine absichtlich
  im Tiefflug (Wasser aufnehmen, abwerfen), Ausweichen würde die Mission zerstören.
- **Auch das Feuerwehrboot und das Schlauchboot** kommen nicht durch ein Schiff hindurch — für sie
  gilt derselbe Rumpf wie für die Flugzeuge (25 s Vollgas frontal dagegen: 0 Bilder im Rumpf).
- **Ein Schiff verdrängt, es blockiert nicht nur.** Das musste nachgebessert werden: die Schiffe
  FAHREN, ein Rumpf kann sich also über ein stillliegendes Boot schieben. Die normale
  Küsten-Ausweichlogik hilft dort nicht, weil sie nur **nach vorne** sucht (±120° um die
  Fahrtrichtung) — mitten im Rumpf findet sie nirgends Wasser und bewegt gar nichts. Gemessen saß ein
  Boot **10 Sekunden bewegungslos** in der Schiffsmitte, während das Schiff darüber hinwegfuhr: genau
  so fährt man scheinbar *durch* ein Schiff. Jetzt drückt der Rumpf ein Boot mit 30 m/s **quer**
  heraus (der kurze Weg: 16 m Halbbreite gegen 125 m halbe Länge). Aus der Schiffsmitte ist man damit
  in 0,65 s frei.
- **Und es verdrängt auch daneben — die Bugwelle.** Nachgemeldet: „frontal in die Liberty gefahren,
  dann erst **in der Mitte des Schiffes** seitlich hinausgedrängt." Zwei naheliegende Verdächtige waren
  es *nicht*. Die Sperre greift einwandfrei: bei Anfahrt auf die Flanke kommt ein Boot aus **keinem**
  Winkel in den Rumpf (0,0 m Eindringung). Und den „kürzesten Weg hinaus" auch nach vorn zu nehmen ist
  **messbar schlechter** — nach vorn schieben heißt in Fahrtrichtung schieben, und da kommt der Rumpf
  hinterher: die Eindringung stieg bei der Liberty von 1,9 auf **14,5 m**, beim Container auf 27,2 m.
  Der wahre Grund ist **Gleiten an der Zonengrenze**: die Küstenlogik hält das Boot an der Bordwand,
  man gibt weiter Gas dagegen, und das Schiff fährt darunter durch — das Boot wandert mit. Gemessen an
  der Liberty: **115 s** an der Wand, **25,5 m** Wanderung, Ende bei **91 %** der halben Länge, also
  querab der Mitte. Die Küstenlogik kann das nicht sehen, sie sucht Wasser relativ zur *Welt* und kennt
  das Schiff nicht als **bewegtes** Hindernis. Jetzt drückt der Rumpf in einem **8-m-Saum neben sich**
  mit nach außen auslaufender Kraft: **13 s** statt 115, **7,2 m** statt 25,5, Ende bei **62 %** statt
  91 %. Ab 14 m neben der Bordwand bleibt man unbehelligt — normale Vorbeifahrt stört das nicht.
- **Das Feuerwehrboot prüfte nur seinen Mittelpunkt.** Nachgemeldet: „ich kann eindringen und werde
  dann rausgeschoben, ich pralle nicht ab." Beides stimmte. Das Boot ist **16 m lang**, geprüft wurde
  aber nur der Punkt in seiner Mitte — der **Bug** steckte deshalb gemessen **17,9 m** im Rumpf eines
  Containerschiffs, bevor überhaupt etwas ansprach. Das Schlauchboot schaut über `DINGHY_LAND_R` seit
  je 3 m voraus; dem viel längeren Boot fehlte das. Jetzt prüft es **8 m voraus** (halbe Rumpflänge),
  und **auch die Küsten-Ausweichlogik** tut das — ohne sie blieben 6,7 m übrig, weil sie das Boot in
  Lagen schob, in denen nur der Bug im Rumpf stand. Zusammen: **1,0 m** statt 17,9 m.
- **Und es prallt jetzt ab, statt herauszugleiten.** Die Verdrängung setzte die Fahrt auf
  „quer × Tempo × 0,6" — das Boot behielt 60 % seines Tempos in einer neuen Richtung und *glitt*
  heraus. Jetzt wird nur der Anteil behandelt, der **in** die Bordwand zeigt: der wird weggenommen und
  zu 35 % zurückgeworfen. Die Fahrt **längs** der Wand bleibt unberührt, man schrammt also weiter
  entlang, statt quer weggedreht zu werden.
- **Die Barriere lag teils komplett neben dem Schiff.** Gemeldet: „von einer Seite kann ich
  durchfahren, auf der anderen ist weit davor Schluss." Ursache: die Hülle kam aus der **gesamten
  Bounding-Box** — und die enthält Masten, Rahen, Kräne und Bugspriet, während der Rumpf darin
  **asymmetrisch** liegt. Beim Großsegler stand die Barriere bei z = ±49 m, der Rumpf aber nur bei
  z = −18,2…+34,7: **hinten 30,8 m unsichtbare Wand, vorn 14,3 m**. Quer dasselbe — Hülle ±18,1 m
  gegen einen 8,3 m breiten Rumpf, das waren die Rahen.
  Jetzt wird die Hülle aus dem **Rumpf an der Wasserlinie** vermessen (Band −2…+3 m, dort wo ein Boot
  fährt) und **mit Mittenversatz** gespeichert. Nachgemessen sitzt sie auf allen vier Seiten exakt
  4,00 m um den Rumpf — bei allen vier Schiffen. Für die **Flieger** zählt weiter die volle Höhe
  inklusive Masten.
- **Und von vorne fuhr man trotzdem durch — verursacht vom Fix davor.** Die 8-m-Vorausschau, die das
  Eindringen quer behoben hat, machte das **Ausweichen** blind: steht man frontal vor einem 300-m-Rumpf,
  liegt der 8 m entfernte Prüfpunkt in *jeder* Richtung noch im Schiff. Von 12 Ausweichrichtungen
  blieben **4 statt 8** frei, das Boot fand keinen Ausweg, blieb stehen — und das Containerschiff fuhr
  darüber hinweg. Deshalb läuft die Ausweichsuche jetzt **zweimal**: erst mit Vorausschau, dann ohne
  (Notausgang). Lieber knapp am Rumpf entlangschrammen als bewegungslos überfahren werden. Nachgemessen
  aus 7 Anfahrtwinkeln × 4 Schiffen: **kein Durchfahren mehr**, höchstens 2,53 m Kontakt am Bug.
- **Die Grenze folgt jetzt der Rumpfform, nicht einem Rechteck.** Auf die Frage „kann man die
  Objektgrenze nicht einfach 1:1 an den Rumpf knüpfen?" — ja, und so ist es jetzt: der Rumpf wird
  längs in **24 Scheiben** geteilt und je Scheibe die halbe Breite gespeichert. Die Prüfung fragt
  danach „ist |quer| kleiner als die Breite **an dieser Längsstelle**". Am spitzen Bug wird die Sperre
  damit schmal wie der Rumpf selbst; am Rechteck waren **20 bis 26 %** der Sperrzone überflüssig.
  Die Falle bei diesem Ansatz sind **leere Scheiben**: die Vertexdichte der Modelle ist ungleich,
  einzelne Scheiben treffen gar keinen Punkt. Ungefüllt wäre dort ein Loch, durch das man hindurchfährt
  — deshalb werden sie aus den Nachbarn gefüllt und jede Scheibe aufs Maximum ihrer Nachbarschaft
  gezogen. Nachgemessen hat danach kein Profil eine Breite von 0.
- **Und geprüft wird der ganze Bootsumriss, nicht ein Punkt.** Das war die eigentliche Lücke beim
  gemeldeten „ich fahre immer noch durch das Containerschiff": geprüft wurde nur *ein* Punkt 8 m vor
  der Bootsmitte. Gemessen haben **5,4 %** aller Lagen die Bootsmitte im Rumpf, während dieser eine
  Punkt schon wieder im Freien liegt — Nase quer zur Bordwand hinaus, oder über die Bugspitze hinweg.
  Die Sperre gab die Fahrt dann frei, mitten im Stahl, und von dort ging es ungehindert weiter.
  Jetzt werden **neun Punkte** geprüft: Bug, Mitte und Heck, jeweils auf der Mittellinie und an beiden
  Seiten. Dasselbe gilt für die Ausweichlogik, und dort zusätzlich: sie prüft jetzt die **tatsächliche
  Ziellage** (wohin das Boot in diesem Frame kommt), nicht mehr einen Punkt 8 m weiter voraus — die
  Lage, in der es wirklich landete, war vorher ungeprüft.
  Über **1.280 Anfahrten** (4 Schiffe × 4 Kurse × 20 Richtungen × 2 Abstände × vor/rückwärts) kommt
  die Bootsmitte danach höchstens **3 %** in den Rumpf hinein; vorher waren es 28 %.
- **DER Fehler: zwei Vorzeichen in der Drehung.** Das Durchfahren, das sich über Stunden nicht fassen
  ließ, waren zwei Vorzeichenfehler im Wechsel zwischen Welt- und Schiffskoordinaten — und **die
  Diagnose-Taste hat sie geliefert**: sie meldete „quer −31,3 bei Grenze 25,2 → frei", während das Boot
  sichtbar im Rumpf saß. Da das Modell nur 21,2 m breit ist, *kann* bei 31,3 m kein Schiff sein: also
  war nicht die Hülle zu klein, sondern die Rechnung, die die Position ins Schiffssystem übersetzt.

  | | Code vorher | richtig |
  |---|---|---|
  | Rückdrehung ins Schiffssystem | `cos(-h)`, `sin(-h)` bei sonst gleicher Formel | `cos(h)`, `sin(h)` |
  | Querachse des Schiffs in der Welt | `(cos h, +sin h)` | `(cos h, −sin h)` |

  Beides dreht **um +h statt um −h**: die Kollisionshülle wanderte *mit* dem Schiff, anstatt die
  Weltposition zurückzurechnen. Gegen echtes three.js gemessen lag die Hülle bei **90° Kurs 203 m
  neben dem Rumpf**, und **92 %** aller Kurse hatten mehr als eine Schiffsbreite Versatz. Der zweite
  Fehler drehte zusätzlich die Verdrängung um: sie schob das Boot mit 0,5 m pro Frame **zur
  Mittellinie**, statt es hinauszudrücken.

  **Warum es so lange gedauert hat:** bei Kurs 0° und 180° ist `sin(h) = 0`, dort stimmt beides
  zufällig. Alle meine früheren Tests benutzten ein Schiff mit `heading = 0` — und, schlimmer, *dieselbe
  falsche Formel* wie das Spiel. Sie waren in sich konsistent falsch und konnten den Fehler nicht
  sehen. Erst der Vergleich gegen `three.js worldToLocal`, also gegen das, was der **Renderer**
  tatsächlich zeichnet, macht ihn sichtbar. Ein alter Kommentar im Code behauptete sogar das Gegenteil
  („mit −sin h schob es diagonal") — eine Fehldiagnose von damals, als beide Fehler zugleich drin waren
  und sich bei `heading = 0` gegenseitig aufhoben.

  Nach der Korrektur bleiben über **864 Fahrten** (4 Schiffe × 9 Kurse × 12 Anfahrtsrichtungen ×
  vorwärts/rückwärts, je 30 s Vollgas mitten auf den Rumpf zu) **alle** im freien Wasser — vorher
  landeten 252 davon bis auf der Mittellinie.
- **Am Strand hing man fest — verursacht von der Umriss-Prüfung.** Die neun Punkte müssen *alle* im
  Wasser liegen, und am Ufer ist das nie erfüllt: zeigt der Bug ins Wasser, steckt das Heck im Sand.
  Gemessen war bis **8 m vom Strandrand keine von 24 Richtungen** frei, das Boot stand bewegungslos.
  Die Prüfung ist für **Schiffe** richtig (kein Teil des Boots darf im Stahl stecken), für den Strand
  aber falsch — dort soll man anlegen *und* wieder wegkommen. Beides ist jetzt getrennt: Schiffe prüfen
  den ganzen Umriss, Land und Strand nur den Bug. Nach der Trennung kommt das Boot aus jeder Startlage
  frei, auch von 8 m *im* Sand (nach 15 s rund 320 m vom Ufer).
- **Diagnose im Spiel (früher Taste J, inzwischen ausgebaut).** Weil ein gemeldetes Durchfahren in
  über 1.200 simulierten Anfahrten *nicht* reproduzierbar war, zeigte das HUD auf Wunsch die Lage zum
  nächsten Schiff: quer und längs, jeweils gegen die Grenze, dazu „frei" oder „IM RUMPF". Damit war im
  Spiel selbst zu unterscheiden, ob eine Hülle zu klein ist (dann steht „frei", obwohl man sichtbar im
  Stahl sitzt) oder ob die Sperre nicht greift (dann steht „IM RUMPF") — die beiden Fälle brauchen ganz
  verschiedene Fixes. **Sie hat ihren Zweck erfüllt** (siehe die zwei Vorzeichen weiter oben) und ist
  mitsamt der Taste wieder heraus — J dient jetzt nur noch dem Umsehen nach links.

### Sie wackeln nach ihrer Größe
Wie stark ein Schiff in der Dünung arbeitet, hängt an **seiner Länge** — nicht an einem Wert pro
Schiff. Kurze Rümpfe folgen der Welle, lange überbrücken mehrere und liegen ruhig. Bezugslänge sind
120 m; darunter reagiert ein Schiff voll, darüber im Verhältnis weniger:

| | Länge | Neigung | Hebung |
|---|---|---|---|
| Schlauchboot | 4,2 m | 3,81° | reitet auf der Welle |
| Feuerwehrboot | 16 m | 3,13° | reitet auf der Welle |
| ⛵ Großsegler | 90 m | 2,09° | 1,95 m |
| 🚢 Liberty | 135 m | 1,29° | 1,73 m |
| 🛳️ Kreuzfahrtschiff | 250 m | 0,22° | 0,93 m |
| 🚢 Containerschiff | 300 m | 0,10° | 0,78 m |

Bei den langen Schiffen laufen die Wellen dadurch **sichtbar am Rumpf hoch und runter** — die
Wasserlinie wandert, statt dass das ganze Schiff mitschaukelt. Beim Containerschiff steigt das Wasser
um 2,30 m an der Bordwand, während es sich selbst nur 0,65 m hebt.

Die Neigungen in der Tabelle sind die Werte gegen die **Wellenformel**. Seit alles Schwimmende auf der
**gesehenen** Fläche liegt (siehe unten), sind sie in Wirklichkeit **rund halb so groß** — Feuerwehrboot
1,73° statt 4,24°, Schlauchboot 2,07° statt 5,21°, und der Hub eines treibenden Boots 4,06 m statt
5,44 m. Das ist die ehrliche Neigung dessen, was man sieht: flache Dreiecke sind nun einmal weniger
steil als die Welle, die sie annähern. Die **Staffelung** von klein nach groß bleibt unverändert.

Die **Wellen selbst** sind größer geworden: Hub 2,19 m → **4,10 m**. Kürzer machen ließ sie sich
nicht — das Meeresgitter hat 62,5 m Punktabstand, darstellbar sind erst Wellen ab etwa 250 m Länge,
und mehr Segmente sind nicht drin (das Gitter kostet bei 96 Segmenten schon 8,3 ms von 16,7, bei 128
wären es 14,7). Deshalb sind sie **höher** statt kürzer.

Der **Großsegler** brauchte dadurch mehr Freibord (4,13 m), weil er als kürzestes der vier Schiffe voll
mitschwingt *und* nickt — bei 1,89 m tauchte sein Deck im Zusammenspiel beider um 1,08 m ein.

Und das **Feuerwehrboot** lief danach sichtbar mit Wasser voll. Schuld war ein falscher Kommentar in
meinem eigenen Code: er verortete das Deck bei 2,70 m und die Schrauben bei 0,14–1,31. Am gebauten
Objekt nachgemessen liegt das **Deck bei 3,00** (die dichteste Punktebene, 70.401 Punkte) und der
**Antrieb reicht nur bis 0,55** hinunter. Ich hatte den Tiefgang deshalb zweimal in die falsche
Richtung korrigiert, bis auf 2,0 m — davon blieben nach Wellenreserve 0,11 m, und der Rumpf war
komplett unter Wasser. Richtig sind **1,1 m**: Antrieb 0,55 m unter Wasser, 1,90 m Freibord, davon
1,01 m Reserve.

Zu dieser Reserve gehört ein Effekt, der leicht übersehen wird: das **gerenderte Wasser liegt im
Wellental bis 0,45 m höher** als der Wert, mit dem ein Boot rechnet. Das Meeresgitter interpoliert
linear zwischen Punkten, die 62,5 m auseinander liegen, während das Boot nur 16 m lang ist und den
exakten Wellenwert an seinem Mittelpunkt benutzt. Wer nur gegen `waveY` rechnet, liegt zu hoch.

### Bug und Heck: nicht berechenbar
Zwei der vier Modelle sind **gegen** die Fahrtrichtung gebaut und fuhren rückwärts (Kreuzfahrtschiff
und Liberty-Frachter, beide jetzt um 180° gedreht). Automatisch feststellen lässt sich das nicht
zuverlässig:
- Die **Rumpfform** taugt bei Kastenrümpfen nicht — Container und Kreuzfahrtschiff sind über fast
  ihre ganze Länge gleich breit (gemessen 92 bis 100 % der Maximalbreite).
- Die **Brücke** ist auch kein sicheres Kriterium. Bei Frachtern steht sie klassisch am Heck, bei
  modernen Containerschiffen aber mittschiffs, damit vor ihr mehr Container gestapelt werden können —
  genau so ist dieses Modell gebaut. Ich habe den Container deshalb erst falsch gedreht, obwohl er
  richtig fuhr.

Wer hier etwas ändert: **im Spiel nachsehen, nicht rechnen.**

### Der Fehler, der alles Durchfahren erklärte
Trotz Kollisionshülle konnte man mit dem Boot durch die Schiffe fahren — und die Flugzeuge auch. Die
Ursache war eine falsche **Reihenfolge** beim Aufbereiten der Modelle: ich habe erst zentriert, dann
gedreht. `rotation.y` dreht aber um den *Objektursprung*, nicht um den Modellmittelpunkt, und hebt das
Zentrieren damit wieder auf.

Gemessen stand der Container-Rumpf danach bei x = −61,7 bis −19,4 — also **40 m neben seiner eigenen
Kollisionshülle** (die 21,2 m um x = 0 abdeckt). **86 % seiner Punkte lagen außerhalb**, davon 414
direkt an der Wasserlinie: genau dort, wo ein Boot vorbeifährt. Es hat also nie etwas berührt.

Jetzt wird **nach** der Drehung zentriert, und die Halbmaße kommen aus den tatsächlichen Grenzen
(`max(|min|, |max|)`) statt aus der Boxgröße — liegt ein Modell doch einmal unsymmetrisch, deckt die
größere Seite beides ab. Der breiteste Punkt liegt seither bei jedem Schiff **innerhalb** der Hülle
(Container 21,2 statt 61,7 m). Nachgemessen mit 112 Anfahrten aus je 16 Richtungen: tiefste
Eindringung 2,7 m in die 4-m-Pufferzone, in den Rumpf selbst **nie**.

### Die Wasserlinie muss man ausmessen
Jedes Modell hat seinen eigenen Maßstab (von 0,14 bis 27.000 Einheiten) und seine eigene Bauart. Wo
die Wasseroberfläche hingehört, ist deshalb pro Schiff gemessen: die Höhe, ab der der Rumpf **mittschiffs**
seine volle Breite erreicht (Bug und Heck sind immer schmal und verfälschen das). In Prozent der
Schiffslänge: Kreuzfahrtschiff **2,99 %**, Liberty **6,69 %**, Container **0,93 %**, Segler **10,27 %**.

Beim Kreuzfahrtschiff fällt der Wert aus dem Rahmen, und das hat einen Grund: sein Rumpf ist
**unter der Wasserlinie gar nicht modelliert** — gemessen zeigen nur 0,5 % seiner Fläche nach unten,
das Modell ist dort einfach abgeschnitten. Hätte man es so tief gelegt wie die anderen, würde man in
ein Loch sehen.

Die 92-%-Regel hat mich dabei zweimal in die Irre geführt, und ich habe deshalb umgestellt: **maßgeblich
ist jetzt der Tiefgang des Vorbilds**, nicht eine am Modell gemessene Breite.

| | Länge | Vorbild-Tiefgang | Wert |
|---|---|---|---|
| 🚢 Containerschiff | 300 m | 13 m (Panamax) | 2,86 % → 8,6 m |
| 🛳️ Kreuzfahrtschiff | 250 m | 8 m | 3,20 % → 8,0 m |
| 🚢 Liberty-Frachter | 135 m | 8,2 m (27 ft der Baureihe) | 6,07 % → 8,2 m |
| ⛵ Großsegler | 90 m | 5 m | 5,56 % → 5,0 m |

Beim Containerschiff geht die volle Tiefe nicht: sein Rumpf ist nur bis −4,38 modelliert (auf die
Ziellänge skaliert −8,58), tiefer würde man in ein Loch sehen. 2,86 % nutzen ihn fast vollständig aus.
Vorher lag er bei 1,46 % und **schwebte sichtbar** — der ganze rote Unterwasserrumpf war zu sehen.

## 🚀 Die Raumschiffe flogen halb gekippt

Gemeldet: „der Millennium Falcon fliegt seitwärts, die rechte Seite ist jetzt vorne."

Die Ausrichtung des Modells war dabei **richtig** — am Umriss nachgesehen zeigen die beiden Mandibeln
(die Bug-Gabel) nach vorn. Der Fehler lag daran, **wie** die Schiffe in ihre Flugrichtung gedreht
wurden: mit `setFromUnitVectors`, und das liefert die *kürzeste* Drehung von der Nase zur
Flugrichtung. Die lässt den **Roll frei** — das Schiff kippt beliebig um seine Längsachse.

Über 10.500 zufällige Flugrichtungen gemessen:

| | vorher | jetzt |
|---|---|---|
| Roll im Mittel | **45,3°** | 1,6° |
| mehr als 25° gekippt | **51,2 %** der Richtungen | — |
| schlimmster Fall | 179,9° | (nur bei Senkrechtflug) |
| Nase trifft die Flugrichtung | ja | ja (0,00° Abweichung) |

Bei einem länglichen Schiff fällt das kaum auf, beim Falcon dagegen sofort: er ist eine **flache
Scheibe**, und um 90° gekippt sieht sie aus wie ein Schiff, das seitwärts fliegt. Jetzt wird über
`Matrix4.lookAt` mit definiertem Oben gedreht, das Deck bleibt waagerecht.

Zwei Details, beide durchgerechnet statt geraten: `lookAt` richtet die **+Z**-Achse aufs Ziel, unsere
Nase ist aber −Z — mit dem Ziel *entgegen* der Flugrichtung stand das Schiff genau rückwärts, mit dem
Ziel **in** Flugrichtung stimmt es. Und bei fast senkrechtem Flug ist „oben" nicht definiert, dort
braucht es eine andere Bezugsachse.

## 🌑 Schatten für alles, was tief unterwegs ist

Der Höhen-Schatten (sichtbar ab 20 m) war ein **Flugzeug**-Umriss: zwei gekreuzte Ellipsen für Rumpf
und Flügel. Unter einem Boot sah das falsch aus, deshalb war er dort ganz **abgeschaltet** — und der
Astronaut hatte nie einen.

Jetzt gibt es einen zweiten, **ovalen** Schatten für alles, was kein Flugzeug ist:

| | Form | Bezug |
|---|---|---|
| Feuerwehrboot | 6,0 × 18,4 m, längs zum Kurs | fährt immer auf der Wasserlinie |
| Schlauchboot | 2,9 × 5,0 m, längs zum Kurs | dito |
| Astronaut zu Fuß | rund, 1,8 m | wächst mit der **Sprunghöhe** |

Die Maße liegen bewusst rund 15 % über den echten Umrissen: ein Schatten ist nie so scharf wie das
Objekt, und knapp zu klein sah aus, als schwebte das Fahrzeug.

**Das Objekt verdeckt seinen Schatten selbst.** Er lag zunächst *über* dem Boot und über den Füßen des
Astronauten — Ursache war `depthTest:false` plus `renderOrder 999`: damit wird eine Fläche immer zuletzt
und über allem gezeichnet. Ein ausgespartes vorderes Viertel half dagegen, sah aber als V-Kerbe
künstlich aus. Jetzt ist `depthTest` **an**, und der Tiefenpuffer erledigt es richtig: sichtbar bleibt
der Schatten seitlich und hinter dem Rumpf, davor verdeckt ihn das Boot.

Damit er über Wasser nicht abgeschnitten wird, liegt er auf dem **höchsten Wellenpunkt** unter seiner
Fläche — nicht auf dem an seiner Mitte. Die Scheibe ist waagerecht, die Wasserfläche darunter geneigt:
auf den Mittelwert gelegt tauchte der Rand bis 0,47 m ein und flackerte. Nachgemessen an 200.430
Randpunkten liegt jetzt **kein einziger** unter Wasser, und der Abstand bleibt mit 0,32 m im Mittel
klein genug, dass die alte Parallaxe (bis 5,59 m) nicht zurückkommt.

Die Scheibe zu **neigen** wäre eleganter gewesen und ist verworfen: mit meiner Euler-Rechnung tauchten
45,5 % der Randpunkte ein statt 28 %, und die Längsachse stand bei 90° Kurs um 88° verdreht. Die
Reihenfolge `ZYX` mischt die drei Winkel anders, als es aussieht — gegen three.js nachgemessen und
wieder ausgebaut.

Beim Astronauten ist das mehr als Zierde: der Schatten bleibt am **Boden** stehen und wird beim
Springen größer und blasser. Erst dadurch sieht man, wie hoch er kommt — und auf dem Mond kommt er
sechsmal so hoch wie auf der Erde. Über Wasser liegt der Schatten 1,4 m hoch, damit ihn kein
Wellenberg verdeckt (dieselbe Überlegung wie beim Flugzeug-Schatten).

Zwei Kleinigkeiten, die beim Einbau auffielen und ausgemessen wurden:
- Die Drehachse ist `rotation.z`, nicht `.y` — die Kreisfläche ist ja schon um X gekippt. Und das
  **Vorzeichen** ist positiv: mit `-yaw` stand der Bootsschatten quer zur Fahrt. Beides mit echtem
  three.js nachgesehen statt hergeleitet.
- **Der Schatten lag auf fester Höhe und wanderte dadurch.** Gemeldet: „der Schatten wandert
  selbständig, und wenn ich von der Seite schaue, wandert er anders." Er saß auf konstanten 1,55 m,
  das Boot schwankt aber mit der Welle — gemessen lag er bis zu **5,59 m** über dem Boot. Weil er mit
  `depthTest:false` immer davor gezeichnet wird, erscheint diese Höhendifferenz als **Versatz im Bild**,
  und der ändert sich mit dem Blickwinkel: genau das „Wandern". Jetzt liegt er auf der **Wellenhöhe an
  seiner Stelle**, die Differenz zum Boot ist konstant 1,25 m (= Tiefgang, also genau die Wasserlinie).
- Der neue Schatten braucht ein **eigenes Material**. Beide setzen ihre Deckkraft nach der Höhe; mit
  einem gemeinsamen Material hätte der eine den anderen mitverstellt.

## 🛟 Ins Wasser: das Schlauchboot

Früher war das Meer für den Astronauten eine unsichtbare Wand — man stand am Rand des
Flugzeugträgers und kam nicht weiter, obwohl das Wasser direkt davor lag. Jetzt gibt es dort ein
**Schlauchboot** (Modell von **Mike0916**), und zwar in drei Situationen:

- **Zu Fuß ins Wasser laufen.** Wer über den Strand hinaus oder über eine Kaikante läuft, steht im
  Schlauchboot statt an einer Wand. Es taucht genau dort auf, wo er ins Wasser geraten wäre.
- **Vom Flugzeugträger springen.** Läuft man über die Deckkante, **fällt** man die 12 m sichtbar
  hinunter (rund 1,6 s) und landet im Boot, das unter einem auftaucht.
- **Fallschirmspringer, die aufs Meer herunterkommen** — der Spieler nach dem Schleudersitz genauso
  wie die **KI-Piloten** und die Vorbeiflug-Maschine. Der **Schirm ist dann weg**: im Wasser wird er
  als erstes abgeworfen, und ein Schirm über einem Boot sah aus, als hinge der Springer noch in der
  Luft. Diese Boote **treiben** nur mit der Dünung, gefahren wird ausschließlich das eigene.

**Gefahren wird genau wie mit dem Feuerwehrboot:** linker Stick ←→ **lenkt**, rechter Stick ↕ setzt
den **Schub** in 10-%-Stufen (Tastatur W/S, Leertaste = Vollgas), **A bzw. C** fährt rückwärts. Bis
**40 km/h**, wendiger als das 16 m lange Feuerwehrboot. Der Außenborder ist derselbe synthetische
Motor-Loop — es ist ja auch einer. Zwei verschiedene Bootssteuerungen zu lernen wäre für ein Kind
eine unnötige Hürde, deshalb ist es bewusst dieselbe (das Umsehen mit dem rechten Stick gibt es
darum nur **zu Fuß**, nicht im Boot).

- **Im Boot wird nicht gehüpft.** Dort ist man ein **Fahrzeug**, kein Mensch: B tut nichts, und das
  HUD zeigt statt der Sprungweite wieder **Schub in Prozent** — genau wie beim Feuerwehrboot. Die
  Höhenzeile verschwindet, weil man immer auf der Wasserlinie fährt.
- **An Land steigt man von allein aus**, und das Boot verschwindet. Geprüft wird **3 m vor dem Bug**,
  sonst stiege man erst aus, wenn das halbe Boot im Sand steckt. Ein leeres Boot am Strand liegen zu
  lassen sähe aus wie ein Fehler — und wieder einsteigen kann man überall.
- **Land ist nicht gleich Ufer.** Vor einem Bauwerk oder der **Bordwand** des Trägers steigt man
  nicht aus, sondern **gleitet daran ab** (dieselbe Küstenlogik wie beim Feuerwehrboot, jetzt für
  beide Boote gemeinsam) — sonst stünde der Astronaut plötzlich in einer Hauswand.
- Der Astronaut **steht** im Boot. Sitzen kann er nicht: seine Pose ist beim Verkleinern des Modells
  fest in die Geometrie gebacken, es gibt keine Knochen mehr. Stehend passt es aber besser — er ist
  auf **4,2 m** Bootslänge gut zu sehen, sitzend verschwände er hinter dem Wulst.
- **Der Tiefgang ist ausgemessen, nicht geschätzt** — und musste zweimal nach: mit 0,18 m schaute der
  Außenborder heraus, mit 0,32 m schwamm das Boot sichtbar obenauf (der 1,93 m hohe Wulst ragte 1,61 m
  aus dem Wasser). Am normierten Modell reicht der Antrieb bis **0,114 m** über dem Kiel hinunter, der
  **Innenboden** liegt bei **0,462** — das brauchbare Fenster ist also nur 35 cm breit. Gewählt sind
  **0,42 m**: Antrieb 0,31 m unter Wasser, Innenboden noch 4 cm trocken, Wulst ragt 1,51 m heraus.
  Dass die Füße gelegentlich nass werden, ist bei einem Schlauchboot in Ordnung — anders als bei einem
  Feuerwehrboot, dessen ganzes Deck dann unter Wasser läge.
- **Die Rettungsboote liefen voll — und zwar nur sie.** Der Tiefgang war richtig, das eigene Boot lag
  trocken. Der Unterschied ist nicht das Treiben, sondern der **Ort**: das eigene Boot sitzt immer in
  der **Mitte des Meeresgitters** (das folgt dem Astronauten), und dort liegt ein Stützpunkt. Die
  Rettungsboote treiben irgendwo dazwischen — und zwischen den Stützpunkten ist das Wasser **flach**.
  Das Gitter kennt die Welle nur alle 62,5 m und spannt Dreiecke dazwischen; im Wellenberg schneidet
  diese Sehne den Bogen ab. Die Fläche, die man **sieht**, steht deshalb bis zu **1,005 m höher** als
  die Wellenformel am selben Punkt (gemessen gegen das echte Mesh mit 18.432 Dreiecken). Ein Boot, das
  seine Höhe aus der Formel nimmt, liegt damit bis zu einem Meter zu tief — bei **44,5 %** aller
  Stichproben stand der Innenboden unter Wasser. Jetzt rechnet alles Schwimmende die Gitterdreiecke
  nach (Abweichung zum echten Mesh: **0,000000000 m**), und der Boden bleibt in **100 %** der Fälle
  trocken. Das Meeresgitter selbst rechnet weiter mit der Formel — es *setzt* die Stützpunkte, dort ist
  sie die Wahrheit, und bei 9.409 Punkten wäre das Nachrechnen auch zu teuer.

### Zwei Fallen beim Einbau (beide ausgemessen)
- **Der Trägerrumpf ist 4 m breiter als das Deck.** Direkt neben der Deckkante ist also Bordwand,
  nicht Wasser — bis zum freien Wasser sind es von der Kante **6,75 m**. Wer nur den nächsten Schritt
  prüft, findet dort nie Wasser, und der Astronaut bleibt stehen: genau die harte Grenze, die weg
  sollte. Er sucht deshalb bis **9 m voraus** und springt über die Bordwand hinweg.
- **„Steht er fest?" braucht eine Schwelle.** Bei einem Kurs von genau -90° ist die Z-Komponente der
  Blickrichtung nicht 0, sondern -6·10⁻¹⁷ — der Astronaut rutschte pro Bild um 10⁻¹⁸ m zur Seite, und
  ein exakter Vergleich zählte das als Bewegung. Gemessen: 60 Bilder bewegungslos am Ufer. Jetzt gilt
  „fest", wenn weniger als ein Zehntel des gewollten Schritts herauskommt.

## Parkplatz: alle Flugzeuge zum Aussuchen

Neben der Landebahn **jeder Insel außer den Städten** liegt ein **Vorfeld von 200 × 70 m** mit
**10 Stellplätzen** in zwei Reihen, die Nasen zueinander. Darauf stehen **alle sechs Flugzeuge** —
X-Wing, Canadair, Alpha Jet, Airbus, Transall und Mustang. Ein **Rollweg** verbindet Vorfeld und Bahn.

Zu Fuß hinlaufen, vor ein Flugzeug stellen, **Y** drücken: man sitzt drin und steht startklar am
Anfang der Landebahn **dieser** Insel. Welches Modell auf welchem Platz steht, ist deterministisch
aus der Zelle gewürfelt — dieselbe Insel zeigt beim Wiederbetreten dieselbe Aufstellung.

Der Platz des Flugzeugs, das man **selbst fliegt**, bleibt leer: sonst stünde das Modell doppelt in
der Welt, einmal unter dem Spieler und einmal geparkt. `parkPlaneNear` überspringt diesen Platz
ebenfalls, sonst stiege man in ein unsichtbares Flugzeug ein.

Der frühere **einzelne X-Wing auf der Wiese** (Ring bei 45 % des Inselradius) ist damit entfallen —
er steht jetzt mit den anderen auf dem Vorfeld. `xwingLocal` gibt `null` zurück, statt samt Aufrufern
ausgebaut zu werden: die Funktion wird an fünf Stellen gefragt, und alle prüfen schon auf `null`. So
fällt er überall zugleich weg, ohne dass eine dieser Stellen zur Baustelle wird.

### Das fertige Flughafen-Modell war unbrauchbar

`airport_by_nermin.glb` lag bereit und war der naheliegende Weg. Ausgemessen ist es aber ein
**3000 x 1577 m** grosses Gelaende mit nur **3,47 m** hohen Aufbauten. Die Inseln haben 170-330 m
Radius: skaliert man es passend, sind die Terminals **30 cm** hoch - niedriger als der Astronaut
mit 1,8 m. Gebaut ist deshalb ein eigenes Vorfeld aus derselben Geometrie wie die Landebahn selbst.

### Der Platz wird freigehalten, nicht gesucht

Das ist der entscheidende Punkt und der Unterschied zu Rakete und geparktem X-Wing, die sich einen
freien Ring absuchen. Ein 200 x 70 m grosses Rechteck zwischen 8 bis 18 gewuerfelte Bauwerke zu
bekommen gelingt nur auf **76 %** der Inseln (durchgerechnet ueber 7.218 Inseln). Die Landebahn
loest dasselbe Problem schon lange, indem `islandBuildings` ihren Streifen von vornherein ausspart -
der Parkplatz macht es jetzt genauso. Ergebnis: er passt auf **100 %** der Inseln, und ueber 4.103
geprueften Inseln gibt es **null** Kollisionen mit Bahn, Haeusern, Hafen, Startrampe oder dem
geparkten X-Wing. Engster Abstand zu einem Haus: 6,0 m.

### Die Stellplatzgroesse ist gemessen, nicht geschaetzt

Im Browser nachgemessen ist das groesste Flugzeug der **Airbus** mit **27,1 m** Spannweite und
**24,93 m** Laenge. Daraus das Raster von **34 m** (6,9 m Luft zum Nachbarn). Schaetzen waere hier
schiefgegangen: `GLB_SPAN` normiert die **groessere waagerechte Achse**, und das ist nicht bei jedem
Modell die Spannweite - beim X-Wing zum Beispiel die Laenge.

Die geparkten Flugzeuge haben **bewusst keine Kollisionshuelle**, genau wie der geparkte X-Wing:
`hitsBuilding` gilt auch fuer die Schritte des Astronauten, eine Huelle wuerde also den Weg zum
Flugzeug blockieren und den Zweck der Sache zerstoeren.

## Jetpack: zu Fuß ins Weltall

> **Abgeschaltet** (seit 02.11.2026), der Todesstern als Gastgeber ist seit 04.11.2026 entfernt. Der Abschnitt bleibt als Bauprotokoll.

Im **Hangar** aussteigen (**Y**) und einfach **hinauslaufen**: an der Hallenkante zündet das
**Jetpack**, und man ist wirklich **im Weltall** — mit Erde, Mond, Mars, Sonne, Raumschiffen und
Asteroiden, genau wie im X-Wing. Geflogen wird auch wie im X-Wing: der Schub gibt die
Zielgeschwindigkeit (bis **45 m/s = 162 km/h**), der linke Stick dreht und hebt die Nase, geflogen
wird in Blickrichtung. Gas weg: die Bremsdüsen halten an. Es ist schwerelos, man fällt also nicht.

Zurück geht es, indem man **den Todesstern anfliegt** — man dockt an und steht wieder im Hangar neben
seinem X-Wing. Das Radar zeigt dabei alle Ziele in ihren Farben, wie im Flieger. Auf **Mond** oder
**Mars** zu setzt man dort auf und läuft weiter. In die **Sonne** und in die **Erde** kommt man nicht:
dort zieht eine Grenze einen seitlich vorbei (ein Wiedereintritt ohne Schiff wäre auch kein gutes
Ende).

### Es ist ein Fahrzeug, kein Hangar-Anhängsel

Das ist der Kern und war der zweite Anlauf. Der erste Entwurf ließ den Ort auf `death` stehen und
den Astronauten "vor" der Halle schweben. Das Ergebnis im Test: **man sah nur Sterne** — keine
Planeten, kein Raumschiff — und **zurück kam man nicht**, weil man die Hallenöffnung treffen musste.

Jetzt wechselt das Jetpack den Ort wirklich ins Weltall (`locale = 'space'`) und setzt den
Astronauten dorthin, wo `leaveHangar` auch den Flieger absetzt. Damit gilt die **vorhandene**
Weltall-Logik ohne eine Zeile eigener Arbeit: Anflug, Andocken, Asteroiden, Schiffe, Sternenkuppel,
Nebel und Radar. Eigen ist nur der Antrieb — ein Astronaut fliegt nicht mit Warp, sondern mit
45 m/s. Gebaut ist es als `eva.jet`, der **dritte Sub-Modus** neben `eva.boat` (Schlauchboot) und
`eva.rover`, nach demselben Muster: eigene Physik, eigener Kamerafaktor, eigene HUD-Anzeige, eigener
Eingabezweig.

### Vier Fehler, die erst die Messung gezeigt hat

- **Der Astronaut hing seitlich in der Luft.** `rotation.set` benutzt die three.js-Vorgabe **XYZ**,
  also erst Nicken um X, dann Drehen um Y — dabei wandert die schon gekippte Längsachse mit der
  Y-Drehung weg. Gemessen **45,8°** Querlage bei halbem Nickwinkel und **71,6°** am Anschlag. Mit
  **YXZ** bleibt sie bei 0: über 35 geprüfte Lagen (7 Nickwinkel × 5 Kurse) maximal **0,000°**. Der
  Rest des Spiels rechnet überall in YXZ, dies war die einzige Stelle, die aus der Reihe fiel.
- **Die Kamera blieb im Hangar stehen** — gemessen **183.871 m** vom Astronauten entfernt. Bei 1,9 m
  Körpergröße ist er damit unsichtbar, und man sah tatsächlich nur Sterne, auch nachdem die
  Himmelskörper schon sichtbar waren. `jetSnapCam` setzt sie bei jedem Ortswechsel hart hinter ihn
  (Abstand danach 14,2 m) und benutzt dieselbe Formel wie `updateCamera`, damit sie im nächsten Bild
  nicht zurückspringt.
- **`state.pos` wurde jeden Frame zurückgesetzt.** `updateEva` schreibt im Jetpack-Zweig
  `state.pos = eva.planeAt` — richtig für Boot und Rover, wo der Flieger stillsteht, falsch hier:
  an `state.pos` hängt die gesamte Weltall-Logik. Ohne die Korrektur schaut das Spiel weiter auf die
  Stelle im Hangar, und man fliegt an allem vorbei, ohne dass etwas näher kommt.
- **Die Kamera blieb waagerecht.** Die EVA-Kamera ist für einen Laufenden gebaut. Im Steigflug sah
  man dem Astronauten auf den Rücken, während das Ziel aus dem Bild wanderte. Am Jetpack folgt sie
  jetzt dem Nickwinkel und schaut voraus.

### Der Fehler, den der eigene Test verdeckt hatte

Die Rücksetzung von `state.pos` war in der ersten Messung **nicht** aufgefallen, weil das Testskript
`updateJet` **direkt** aufrief und damit die Zeile in `updateEva` umging. Die Messung sah gut aus,
das Spiel hätte nicht funktioniert. Erst der Blick auf `state.pos` nach einem echten
`updateEva`-Durchlauf zeigte es: die Position blieb bei (−20, 6, 0), während der Astronaut 250 km
entfernt war.

**Lehre, schon zum zweiten Mal in diesem Projekt:** eine Teilfunktion direkt zu takten prüft die
Teilfunktion, nicht das Spiel. Der Weg muss dort beginnen, wo der Spieler ihn auch beginnt.

Dazu passt eine Fehldiagnose in derselben Runde: ein Regressionstest meldete "X-Wing kommt nicht mehr
ins Weltall". Das Skript hatte den Nickwinkel auf `-1.2` gesetzt — Nase **runter**. Der Flieger
stürzte ab und wurde in den Hangar zurückgesetzt. Mit `+1.2` steigt er auf y = 4006 und ist im
Weltall. Nichts war kaputt.
## 🌍 Ins Weltall: Mond, Mars, Todesstern und Sonne (nur X-Wing)

> **Aufgeräumt am 04.11.2026:** Todesstern (auch als Himmelskörper), Hangar, Sternenzerstörer, Razor Crest, Serenity, Enterprise und
> Millennium Falcon sind entfernt, ebenso das Andocken. Es bleiben die KI-X-Wings, das Space Shuttle und die Ariane; die ISS bleibt als
> Kulisse. Ein Reset führt nicht mehr in den Hangar. Die Beschreibung darunter ist der frühere Stand.

Mit **80–100 % Schub steil steigen**: ab **3 km** wird der Himmel dunkler und die Sterne kommen, ab
**4 km** ist man im **Weltall**. Unter 80 % riegelt die Atmosphäre bei **3 km** ab — erst die volle Fahrt
trägt hinaus. Alle anderen Flugzeuge behalten ihren gewohnten Höhendeckel; **nur der X-Wing** kommt ins
Weltall, und ein **Modellwechsel bringt sofort zur Erde zurück**.

Im Weltall **dreht sich die Kamera mit dem Flieger**: er bleibt immer richtig herum im Bild, und die
Sternenkulisse kippt stattdessen. Vorher sah man dem X-Wing kaum an, ob er aufrecht oder auf dem Kopf
flog — und ein „oben" gibt es dort ohnehin nicht. Der Übergang blendet sich weich ein; auf **Mond und
Mars** (mit Boden und Schwerkraft) bleibt die Kamera aufrecht.

Im Weltall wird die Erde zur **Kugel** unter einem, es ist **schwerelos**, und es gibt keine Höhenangabe
mehr — dafür **Warp**: 100 % Schub sind **Warp 1**, und wer 100 % hält, rutscht immer weiter in den
**Hyperraum** bis **Warp 10**. Das ist kein Tor und kein Schalter: der Effekt blendet sich mit der
Geschwindigkeit ein, genau wie der Übergang vom Himmel ins Weltall — der leuchtende Ring erscheint
**ab Lichtgeschwindigkeit** (Warp 1). **Kurz vor jedem Himmelskörper bremst er von selbst aus dem
Hyperraum** und drosselt auf **90 %** Schub — nah genug, dass der Anflug zügig bleibt: beim Mond
setzt das 18 km vor der Mitte ein, beim Mars 45 km. **Angekommen** geht es mit **30 %** weiter, und
das ist genau die Schwelle, ab der der X-Wing waagerecht vorwärts fliegt: eine Stufe weniger und er
schwebt.

Der Schub ist im Weltall **linear**: 10 % sind Warp 0,1, 50 % sind Warp 0,5, 100 % ist Warp 1.

**Suchhilfe**: Über dem Flieger blitzen — genauso groß wie die Wassertropfen und Kisten — für drei
Sekunden Symbole auf, und zwar nur bei einem **echten Wechsel**: beim Ortswechsel (🌍 🚀 🌙 🛰️), wenn man
ein neues Ziel eine Sekunde lang stabil ansteuert, und bei jedem Asteroiden-Treffer der Zähler (💥).
Dauerhaft und klein steht oben links der Ort mit der Entfernung zum **angeflogenen** Himmelskörper
(🌙 Mond, 🔴 Mars, ☀️ Sonne) — nicht zum nächstgelegenen; das Radar zeigt die Richtung. Der Mond liegt
immer genau in der Richtung, in die man die Atmosphäre verlassen hat. Zurück auf die Erde geht es erst
**unter 2,2 km** — beim Suchen fällt man also nicht versehentlich heim.

Vier Ziele hängen dort draußen: der **Mond** (150 km), der **Todesstern** (250 km), der **Mars**
(400 km) und die **Sonne** (900 km).

**Landen** kann man auf **Mond** und **Mars**: unter dem X-Wing liegt dann eine echte Landschaft, die
sich endlos fortsetzt — auf dem Mond der **Giordano-Bruno-Krater** mit einem Sechstel der Erdanziehung
und einer **552 m großen Mondbasis**, auf dem Mars die **Aram-Chaos-Region** mit gut einem Drittel
Anziehung und dem **Perseverance-Rover**. Auf dem Mond steht auf **jeder Kachel** eine Basis an einer
festen Stelle; über ihr steht eine **hellblaue Leuchtsäule**, damit man sie aus der Luft findet. Die
**Fahrzeuge** brauchen keine mehr: sie stehen immer **30 m rechts neben dem gelandeten X-Wing**, auf dem
Mars der **Perseverance**, auf dem Mond der **Apollo Lunar Rover**. Am Himmel steht dabei die Erde.

Man landet **auch auf der Basis selbst**: ihre Rampen und ihr Dach zählen als Boden, man setzt also
dort auf, wo man darüber schwebt. Beim Anflug auf Mond oder Mars wird der Flieger so eingesetzt, dass
die **Mondbasis direkt vor ihm** liegt — man muss sie nicht erst suchen.

Beim Übergang ins Weltall geht der Schub automatisch auf **50 %**, damit man sich erst umsehen kann
und nicht sofort in den Hyperraum rutscht.

Auf dem **Todesstern** kann man **im Hangar landen**: einfach anfliegen wie einen Planeten. Drinnen
schwebt man mittig über dem Hangarboden (20 % Schub) und setzt mit 10 % auf; **Boden und Decke sind
fest**, hinaus geht es durch die Öffnung. **Dort startet der X-Wing auch** — beim Spielstart und nach jedem
Reset. Genauso funktionieren die **Star Destroyer** (fünf davon, die Flugzeugträger des Weltalls) und
die **ISS** — anfliegen, im selben Hangar landen, wieder hinausfliegen. Rundherum sieht man **andere
Schiffe einfliegen**. Nach dem Hinausfliegen bleibt das Andocken ein paar Sekunden gesperrt, sonst
würde der Gastgeber einen sofort wieder einsaugen — er zieht ja mit. Die **Sonne** kann man nur
**umkreisen** — eine unsichtbare Grenze stoppt nur die Bewegung zu ihr hin, seitlich fliegt man weiter.

Die **ISS** ist im Spiel **2400 m groß** — doppelt so groß wie ein Star Destroyer — und **leuchtet
leicht von selbst**. Im Originalmodell hat sie nur 109 m, und damit war sie im Sternenfeld praktisch
nicht zu finden: sie besteht aus dunklem Metall, und im Weltall ist das Streulicht bewusst
heruntergefahren. Jetzt sieht man sie von weitem, und im Radar hat sie zusätzlich ihren **eigenen
Blip**.

### Wie genau sind die Größen?
Die **Schiffslängen folgen den offiziellen Angaben**, damit die Verhältnisse untereinander stimmen:
Space Shuttle 37 m · Razor Crest 24,3 m · Millennium Falcon 40 m · Serenity 82,1 m ·
USS Enterprise-D 642,5 m · Star Destroyer 1200 m · X-Wing 12,5 m.

Zwei Dinge sind **bewusst unmaßstäblich**, weil es sonst nicht spielbar wäre:

- Die **ISS** ist real 109 m lang. Maßstabsgetreu wäre sie ein Punkt von wenigen Pixeln — man würde
  sie nie finden.
- Der **Todesstern** hat im Kanon 160 km Durchmesser, im Spiel sind es 40 km. Bei 160 km wäre er
  größer als der halbe Anflugweg (die Himmelskörper stehen 150 bis 900 km auseinander) und würde beim
  Anflug den ganzen Himmel füllen.

Auch die **Entfernungen** sind zusammengeschoben: der Mond steht 150 km weit weg statt 384.400 km.
Sonst wäre man mit Mach 2 wochenlang unterwegs.

Im Weltall ist außerdem Verkehr: die **ISS** zieht in Erdnähe ihre Bahn, und **Space Shuttle** (9×),
**Razor Crest** (6×), **Millennium Falcon** (4×), **Serenity** (2×) und
**USS Enterprise-D** (2×) fliegen ihre eigenen Kurse durchs All — jedes fünfte Schiff steuert einen Star Destroyer an, von denen fünf
im Raum verteilt stehen. Ihr Tempo liegt nahe an
deinem — manche überholen dich langsam, andere werden überholt, mancher zieht einfach quer durchs
Bild. **Rammen kann man sie nicht**, und Waffen haben sie keine; **nur X-Wings schießen** auf
Asteroiden. Der Todesstern bleibt stumm: für ihn zeigt das HUD bewusst kein Symbol.

An **Mondbasis und Rover** ist ebenfalls Betrieb: zwei Schiffe **starten und landen** dort
fortwährend — auf dem Mond **auf der hellen Fläche neben dem Gebäude**, wo man sie gut sieht. Ihre
Aufsetzhöhe wird an der Basis selbst gemessen, denn die Fläche fällt nach außen von 25 m auf 11 m ab.

**Asteroiden abschießen**: Im Weltall treiben 20 Felsbrocken (60–200 m) auf zufälligen Kursen umher.
Sie **passen ihr Tempo dem Flieger an** und bleiben nur 2–8 % zurück — man zieht also langsam an ihnen
vorbei und hat Zeit zu zielen.
**B** feuert zwei **orangene Laserblitze** — ein Schuss pro Druck. Ein Treffer lässt den Asteroiden
zerplatzen, und das HUD zählt die Treffer mit (💥). Wer hineinfliegt, zerlegt ihn ebenfalls, ohne selbst
Schaden zu nehmen. Dazu sind **sechs fremde X-Wings** unterwegs, die eigene Brocken ins Visier nehmen und abschießen;
sie halten mit deinem Tempo mit. Alles das gibt es nur **unterhalb von Warp 1**: im Hyperraum ist der Raum leer.

**Zurück** geht es jederzeit: Auf dem Mond hochsteigen (über 4 km) → Weltall. Im Weltall absinken →
wieder in die Inselwelt. Das HUD zeigt links, wo man ist (🚀 Weltall, 🌙 Mond), auf dem Mond die Höhe
über dem Kraterboden. **Reset (R / Start)** bringt immer zur Erde zurück. Eine **Feuerwehr** gibt es
im Weltall und auf dem Mond nicht — dort endet ein Absturz einfach mit dem Neustart auf der Erde.

## 🚀 Raketenstarts auf den Inseln
Auf **jeder zweiten Insel, die keine Stadt ist**, steht eine **Ariane 6** auf ihrer Startrampe.
Kommt man ihr **näher als 1,5 km**, **startet sie**: Triebwerk an, Rauch, und sie steigt
beschleunigt (9 m/s², bis 900 m/s) davon. Ab der Weltraumgrenze ist sie weg — und **dort trifft
man sie wieder**, denn im Weltall zieht sie als eines der Raumschiffe ihre Bahn wie Shuttle oder
Falcon. Auf der leeren Rampe **wächst nach 45 Sekunden die nächste** nach.

**Wo sie steht, ist nicht geraten.** Der Platz wird auf einem Ring bei 62 % des Inselradius in 16
Richtungen gesucht, mit gewürfeltem Startwinkel, und muss **Landebahn, Hafen und jedes Haus** um
mindestens 12 m frei lassen. Von 154 geprüften Inseln fand **jede** einen Platz.

**Städte bleiben raketenfrei** — dort steht das Turmraster zu dicht.

### Das Modell musste erst spielbar werden
Die Ariane 6 kam mit **133.750 Dreiecken** und 5,5 MB. Bei rund einem Dutzend gleichzeitig
sichtbaren Inseln wäre das nicht tragbar. Also **Vertex-Clustering**: alle Punkte in einem
0,3-m-Raster zu einem zusammenfassen, entartete Dreiecke wegwerfen. Ergebnis **19.378 Dreiecke**
bei 53 cm Silhouettenfehler — an einer 62 m hohen Rakete unsichtbar, und damit in derselben
Größenordnung wie die anderen Modelle (Container 22.178, X-Wing 37.889).

**Die Rampe steckte mit im Modell.** Die Silhouette war 10 m breit, die echte Ariane 6 hat aber nur
5,4 m Durchmesser — im GLB war der **Startturm mit modelliert**. Über die Geometrie sauber getrennt
(die Rakete liegt innerhalb 3,2 m Radius über die volle Höhe, Turm und Rampe sitzen außen und enden
bei 23 m) und in **zwei Modelle** zerlegt: die Rakete fliegt, die Rampe bleibt stehen.

**Beides hat eine Kollisionshülle** (am Modell ausgemessen: Rakete 62 m hoch bei 3,05 m Halbmaß,
Rampe 22,73 m bei 5,00 m). Sie sitzt in derselben Prüfung wie Häuser und Hafen — damit gilt sie in
einem Zug für den **Absturz des Fliegers, die Bootsfahrt, die Schritte des Astronauten und das
Ausweichen der KI**. Beim Steigen **wandert die Hülle mit** der Rakete nach oben.

### Eine Falle, die fast zugeschnappt wäre
Für den Würfel „welche Insel bekommt eine Rakete" brauchte es einen **freien Salt**. Naheliegend
wäre 77 gewesen — und das wäre **falsch** gewesen: die Salts im Spiel sind **Bereiche**, keine
Einzelwerte. Die Wolkenkratzer-Städte zählen `70 + idx` bis **idx = 128** hoch und belegen damit
real 70..198, `300 + idx` sogar bis 428. Ein Salt 77 hätte mitten in den Türmen gelegen und deren
Zufall mit dem der Rakete verkoppelt. Jetzt sind es **900 und 901**, sicher jenseits aller Bereiche.
## ✈️ Flugverkehr in der Luft (läuft immer)
Der Himmel lebt: eine **Flotte von ~11 KI-Fliegern** reist mit dir durch die Welt und fliegt **dieselben
echten Missionen wie du** (keine bloße Deko) — **ohne Kollision mit dir**. Fliegt einer zu weit weg,
taucht in deiner Nähe ein neuer mit neuer Mission auf, so bleibt der Himmel immer belebt.

- **Canadair** pendelt **Wasser ↔ Feuer**: tankt tief über dem Meer, fliegt zu einer brennenden Insel
  und löscht. Dieses **KI-Feuer kannst du selbst löschen** — mit der eigenen Canadair (Wasser drüber
  ablassen) oder vom **Feuerwehrboot** aus (Wasserstrahl mit **B**).
- **Transall** lädt auf der **Landebahn von Insel A** Kisten, fliegt zu **Insel B** und wirft sie am
  Fallschirm ab.
- **Airbus** nimmt Passagiere auf, fliegt **weit** zu einer anderen Landebahn und lässt sie aussteigen.
  Airbus & Transall fliegen einen **echten Bahnanflug** (auf die Bahnachse einschwenken, aufsetzen,
  ausrollen) und starten wieder — sie landen nicht mehr im Gras.
- **Mustang** reist mit **Kunstflug** (Rolle/Looping); **Alpha-Jet** zieht schnelle Reisebahnen.
- Über **Flugzeugträgern** setzen **Alpha-Jet & Mustang** im **Touch-and-Go** kurz auf dem Deck auf.

**Hindernisse sind für die KI real.** Häuser, Berge und Wolkenkratzer-Städte werden nicht durchflogen:
- **Airbus/Transall** (langsam) **ziehen hoch und weichen aus**.
- **Alpha-Jet/Mustang** (schnell) entscheiden dynamisch aus Flughöhe, Steigrate und Hindernishöhe:
  weit genug weg → **rechtzeitig übersteigen**; zu nah/zu tief → **Absprung (Schleudersitz) + Absturz**,
  dann rückt (wie beim Spieler) die **Feuerwehr** aus.
- Der sporadische **Überschall-Vorbeiflug** (Alpha-Jet von hinten, Schallmauer-Knall) folgt derselben
  Regel: über einer Stadt steigt er drüber oder stürzt ab — je nach Distanz.

Nah vorbeikommende Flieger **wackeln** zum Gruß mit den Flügeln; schnelle/hohe ziehen
**Kondensstreifen**. Der Verkehr **läuft immer** — der frühere Schalter (J / LB) ist entfallen.

## 🌊 Die Unterwasserwelt und das fahrbare U-Boot

Unter der Wasserfläche war bisher **nichts** — kein Boden, keine Rückseite der Wellen, und die Kamera
durfte gar nicht unter `y = 2`. Jetzt gibt es eine Welt darunter, und das **U-Boot** ist das
Fahrzeug, mit dem man sie ansieht. Es ist dasselbe Modell (**submarine by Helindu**), das schon als
KI-Kulisse auf dem Meer auf- und abtauchte — jetzt sitzt man selbst darin.

### Einsteigen: genau wie beim Feuerwehrboot

Das U-Boot liegt **rückwärts am Strand jeder Insel**, auf der **dritten Seite des Hafens**: das
Feuerwehrboot liegt 55 m tangential neben dem Hafen, die Canadair auf der anderen Seite, das U-Boot
165 m weiter — zwischen den Rümpfen bleiben 55 m Luft (nachgemessen 120 m von Bootsmitte zu
Bootsmitte). Es liegt **im Wasser** und nicht im Sand: mit 13 m Rumpfdurchmesser läge es auf der
Sandkante zur Hälfte im Strand, deshalb steht seine Mitte etwas weiter draußen (Faktor 1,30 gegen
1,12 beim Feuerwehrboot).

- **Hinlaufen und Y drücken.** Man kommt von hinten heran (das Heck zeigt zur Insel), steigt ein und
  fährt vorwärts los. Wie beim Feuerwehrboot wird der **Platz des eigenen Fliegers gemerkt** — Y an
  Land bringt einen dorthin zurück.
- **Oder über die Modellauswahl** (D-Pad → bzw. M): das U-Boot steht **als letztes** in der Reihe.
  Dann liegt es an seinem Strandplatz und man sitzt gleich darin.
- **Es steht nie doppelt da.** Solange man es fährt, verschwindet die Kulisse am Strand — dieselbe
  Regel, die beim Feuerwehrboot schon gilt (sonst sitzt man in einem zweiten Boot).
- **Aussteigen geht überall auf dem Wasser** — man landet im **Schlauchboot** und kann sofort
  losfahren. **Zurück ins U-Boot: heranfahren und den Rumpf berühren.** Nur **getaucht** geht es
  nicht: dann zeigt Y ein **⬆️** („erst auftauchen").

  Das war zuerst anders gebaut — Y setzte den Astronauten **an den Strand**, wie beim Feuerwehrboot.
  Nachgemessen stand er dabei **im Wasser**: das U-Boot hält **85 m** vor der Sandkante (95 m Rumpf,
  Liegeplatz weiter draußen), und die Ufersuche des Feuerwehrboots reicht nur 24 m. Statt sie zu
  verlängern ist jetzt das Schlauchboot der Weg — dasselbe Muster, mit dem das Spiel schon jede
  andere Wasserkante löst (Trägerdeck, Kaikante): es **fängt den Schritt auf**, statt ihn zu
  verbieten. Damit gibt es das Wasserproblem gar nicht mehr. Wer trotzdem an den Strand fährt und
  über ihn eingestiegen ist, kommt mit Y wie gehabt zu seinem Flieger zurück.

  Eine Feinheit steckt darin: das Schlauchboot entsteht **direkt neben dem Rumpf**, also noch in der
  Berührungszone — ohne Gegenmaßnahme saß man im selben Moment wieder im U-Boot (gemessen: Umstieg
  nach **0 Frames**, Aussteigen unmöglich). Eine Sperre löst deshalb erst, wenn man die Zone einmal
  verlassen hat; im Spiel nach **0,9 Sekunden**.

### Fahren und tauchen: die Nase steuert die Tiefe

| | |
|---|---|
| **Fahrt** | rechter Stick ↕ (W/S, Leertaste = Vollgas) — bis **50 km/h** |
| **Lenken** | linker Stick ←→ (Pfeile ←→) |
| **Tiefe** | linker Stick ↕ bzw. **Pfeil ↑ = abtauchen, ↓ = auftauchen** |
| **Tiefste Stelle** | rund **200 m** auf offener See |

Getaucht wird **wie mit einem Flugzeug**: man legt die Nase an (höchstens 30°), und die **Fahrt**
trägt das Boot hinunter oder hinauf. Steht es still, bringt die schönste Nasenlage nichts — ohne
Anströmung wirken die Tiefenruder nicht. Das ist physikalisch richtig und spielt sich gut, weil man
dadurch von selbst Gas gibt, statt sich senkrecht auf den Grund zu setzen. Bei Vollgas sinkt es
5,2 m/s, von der Oberfläche auf 200 m sind das rund 38 Sekunden.

Zwei Dinge, die man sofort merkt:

- **Es taucht nicht von allein wieder auf.** Lässt man den Stick los, richtet sich nur die **Nase**
  waagerecht; die **Tiefe bleibt stehen**, wie bei einem austarierten U-Boot. Ohne das müsste man
  dauernd gegen einen Auftrieb ansteuern.
- **Es setzt sich nicht auf den Grund.** 12 m über dem Boden ist Schluss (der Rumpf ist 13 m dick) —
  nachgemessen bleibt die Bodenfreiheit auf genau diesem Wert stehen, auch wenn man voll dagegen
  drückt. Nach oben ist die **Wellenhöhe** die Grenze: aufgetaucht liegt es auf seiner Wasserlinie
  und fährt wie ein Boot weiter.

Das **HUD** stellt sich mit um: die Höhenzeile heißt im U-Boot **„Tiefe"** und zählt nach unten,
Bezug ist die Wasseroberfläche **an dieser Stelle** (bei 2 m Dünung wäre ein fester Nullpunkt dauernd
daneben). Das **Gyro ist aus** — es gibt keine Fluglage und nichts zu landen. Das Symbol zeigt
🛥️ aufgetaucht und **🛥️ 🌊 getaucht**.

### Was man unten sieht

- **Der Meeresboden** steigt zu jeder Insel hin an: ein flacher **Schelf** von rund 100 m Breite am
  Ufer, dann eine sichtbare Abbruchkante in die Tiefe (`smoothstep`, keine gleichmäßige Rampe). Dazu
  Relief aus zwei überlagerten langen Wellen — Sandbänke und Hügel. Die Farbe folgt der Tiefe: heller
  Sand am Ufer, Schlick in der Mitte, fast schwarz unten.
- **Wracks.** Der **Liberty-Frachter** (135 m) und der **Großsegler** (90 m) liegen gekippt auf dem
  Grund, um 35 bis 80 Grad auf die Seite gelegt und **über Bug oder Heck so geneigt, wie der Grund
  unter ihnen abfällt** (`wreckPitch` liest Bug- und Heckhöhe mit `seabedY`). Vorher war diese
  Neigung gewürfelt, und ein 135-m-Rumpf lag damit in einem Winkel, der mit dem Gefälle nichts zu tun
  hatte — nachgemessen schwebte ein Ende im Median **6,34 m** über dem Sand, während das andere
  7,55 m darin steckte. Aufgesetzt wird auf den **Mittelwert** der drei Bodenhöhen unter Bug, Mitte
  und Heck (`wreckRestY`), minus `WRECK_SINK` 0,4 m: ein Wrack liegt seit Jahrzehnten im Sand, es
  steht nicht darauf. Wo der Grund zwischen Bug und Heck mehr als `WRECK_WOELB_MAX` (3 m) **gewölbt**
  ist, entsteht gar keines — ein starrer Rumpf kann dort in keinem Winkel aufliegen. Beide sind
  **rostbraun umgefärbt** und ohne Textur — ein Wrack ist nicht mehr weiß und rot. Sie sind
  **dieselben Modelle**, die oben als Handelsschiffe fahren: kein neues GLB, kein Megabyte mehr.
  Nachgemessen liegt eines etwa alle **4,7 km**, und im Schnitt sind 0,7 gleichzeitig geladen — ein
  Wrack soll ein Fund sein, kein Schrottplatz. Sie liegen nur, wo es **mindestens 45 m tief** ist,
  sonst ragten sie heraus.
- **Seegras und Korallen** wachsen ringsum auf dem Schelf, bis 40 m Tiefe — tiefer kommt kein Licht
  hin. Rund 33 Büschel und Stöcke je Insel.
- **Fischschwärme**, fünf gleichzeitig, je 34 Fische in einer Wolke, die selbst langsam wandert. Sie
  bleiben über dem Grund und springen nicht aus dem Wasser. Bewusst **kein Modell**, sondern
  abgeflachte Kugeln in einer `InstancedMesh`: ein Schwarm kostet damit einen einzigen Draw-Call.
  Zieht ein Schwarm aus der Sicht, wird er **voraus** wieder ausgesetzt — in einem Kegel von
  ±60 Grad um die Fahrtrichtung (`SPAWN_KEGEL`) und nicht mehr rundherum. Vorher landete jeder zweite
  hinter dem Boot und war sofort wieder fällig; gemessen über zehn Minuten Vollfahrt sank die Zahl der
  Umsetzungen von 28 auf 21 pro Minute, und gleichzeitig stieg die Zahl der **sichtbaren** Schwärme
  von 4,6 auf 6,8. Im Stand fällt es auf Zufall zurück. Gilt genauso für die Orcas.
- **Killerwale in drei Rollen.** Ein Drittel **springt** (45 Grad Absprung, 10 m hoch, 40 m weit),
  der Rest bildet die **Schule** an der Oberfläche, die auf 7 m abtaucht und zum Blasen wieder
  hochkommt — und die halbe Herde (`ORCA_DEEP_N`) sind **Tiefseetiere**, die auf der Tiefe ziehen, auf
  der das U-Boot gerade fährt. Die braucht es, weil ein Orca auf 7 m Tiefe bei 50 m Reisetiefe 43 m
  **über** dem Boot ist: man müsste senkrecht nach oben schauen. Sie folgen der Bootstiefe träge
  (`ORCA_DEEP_VY` 1,49 m/s, also 33 s für 50 m) und nicken dabei höchstens 25 Grad — derselbe
  Bahnwinkel wie die Schule oben. Nach unten hält der Meeresboden sie, **40 m vorausgelesen**, weil
  der Schelf steiler steigt (0,82 m je Meter) als sie klettern können; wird das Wasser so flach, dass
  ihr Rücken herausragen würde, **drehen sie ab**. Ein Tiefseetier springt nicht.
- **Die Orcas und die Schiffsrümpfe von unten.** Beides hing schon immer im Wasser, war aber nie zu
  sehen. Die Wasserfläche selbst ist jetzt **beidseitig** (`DoubleSide`) — von unten steht sie
  dunkel im Licht, genau wie eine echte Wasseroberfläche aus der Tiefe.

**Die Sicht** macht den Unterschied zwischen „die Kamera ist unter Null" und „ich bin im Meer": Der
Nebel steht an Luft auf 900/3000 m, unter Wasser auf **3 bis 42 m** — und mit der Tiefe wird daraus
16 m. Die Farbe läuft von Türkis an der Oberfläche nach fast Schwarz auf 200 m (Rot verschwindet im
Wasser zuerst, deshalb nach Blaugrün und nicht nach Grau), und das Sonnenlicht dringt nicht mit ein.
Der Übergang wird geblendet, das Durchtauchen der Oberfläche ist also kein Schnitt.

**Getaucht gelten andere Hindernisse.** Eine Insel ist unter Wasser kein Land mehr, sondern ein Hang,
der zum Strand hinaufführt — dagegen schützt schon die Bodenfreiheit. Was weiterhin sperrt, sind die
**Schiffsrümpfe**: durch einen 300-m-Frachter fährt man nicht hindurch, auch nicht darunter.

### Warum der Boden nicht Bildrate kostet

Das Meeresgitter rechnet **jeden Frame** alle 9.409 Punkte neu — die Wellen wandern ja (gemessen
6,8 ms von 16,7 ms Budget). Der Boden bewegt sich nicht, also darf er das nicht auch tun. Zwei
Maßnahmen, beide nachgemessen:

1. **Er rastet auf ein festes Weltgitter ein** (125 m) und wird nur neu berechnet, wenn der Spieler
   eine Rasterzelle weiterfährt — nicht 60-mal pro Sekunde.
2. **Die Neuberechnung läuft in Häppchen** über mehrere Bilder, 6 Gitterzeilen pro Frame. Alles auf
   einmal kostete **9,3 ms** und hätte zusammen mit dem Meer das Budget gesprengt; verteilt sind es
   **0,8 ms**. Dasselbe Verfahren, mit dem `stepGroundFields` das Höhenraster von Mond und Mars
   ausmisst.

Gesamtkosten der Unterwasserwelt nach der Messung: rund **1,05 ms** pro Frame (Boden 0,80 · Fische
0,12 · Strand-U-Boote 0,11 · Zellen 0,02) — gegen 6,8 ms für das bestehende Meer.

### Was in der Welt nach Entfernung abgeschaltet wird

Nicht die Rechenzeit war das Problem beim Ruckeln mit schnellen Flugzeugen, sondern die Zahl der
**Dreiecke** in der Szene — und zwei Posten machen fast alles davon aus.

Die **geparkten Flugzeuge** auf den Vorfeldern sind 11,6 Mio Dreiecke: 27 Inseln in Sicht, je zehn
Plätze, im Mittel 43.135 Dreiecke je Modell. Ab `PARK_LOD_D` **1.200 m** werden sie unsichtbar
gestellt (89 % gespart). Die Grenze ist aus der Bildgröße gerechnet: bei 27,1 m Spannweite, 60 Grad
FOV und 1080p ist ein Flieger dort noch 21 px groß — gerade noch als Flugzeug erkennbar.

Der zweite Posten war lange unentdeckt und größer, als die Vorfelder es je waren. Das
**Feuerwehrboot am Kai** hat **461.941 Punkte** für 16 m Bootslänge — mehr als Containerfrachter
(264.447), Transall (66.272) und Flugzeugträger (3.362) **zusammen**, und es liegt an jedem Hafen,
also auf jeder Insel. Bei 26 Inselzellen in Sicht sind das **12,0 Mio Punkte**, die immer gezeichnet
wurden: 81 % von allem, was nach dem Vorfeld-LOD überhaupt noch in der Szene stand. Am Sichtrand
(2.550 m) ist dieses Boot **6 px** groß.

Mit demselben 21-px-Kriterium gerechnet: `BEACH_LOD_D` **800 m** für das Boot, `XPARK_LOD_D`
**700 m** für den geparkten X-Wing. Das **U-Boot am Strand bleibt ohne Grenze** — 95 m lang und am
Sichtrand noch 38 px, da wäre eine Grenze sichtbares Verschwinden bei einem Siebtel der Ersparnis.

Abgeschaltet wird immer mit `.visible = false` und nie durch Entfernen: Three.js überspringt einen
unsichtbaren Knoten samt Kindern beim Zeichnen, die Klone bleiben aber stehen. Ein Entfernen und
Neuaufbauen wäre genau der Ruckler, den der häppchenweise Zellbau gerade loswird. Das **Einsteigen
ist davon unberührt**: `harborBoatNear` prüft 12 m Abstand und liest die Position, nicht die
Sichtbarkeit — wer nah genug zum Einsteigen ist, sieht das Boot ohnehin.

### Grafikspeicher: was wegfällt, wird freigegeben

`scene.remove()` nimmt ein Objekt nur aus dem Bild — seine Geometrie bleibt im Grafikspeicher, bis
`dispose()` gerufen wird. Das tat lange niemand, und so lief der Speicher beim Dauerflug voll:
gemessen stieg die Zahl der Geometrien in 5 Minuten von 709 auf 8.900 (rund 30 je Sekunde), obwohl
nur ein Bruchteil davon in der Szene stand. Es ruckelte deshalb erst **nach einer Weile**.

Jetzt geben Insel-, Träger- und Unterwasserzellen, Raketen, KI-Flieger und der Vorbeiflug ihre
eigenen Geometrien beim Abbau frei (`dropFromScene` / `disposeTree`). Ausgenommen bleibt alles
Geteilte: die Einheitsgeometrien, die Fisch-Geometrie und alles aus den GLB-Vorlagen — `clone(true)`
teilt Geometrie mit der Vorlage, und eine freigegebene Vorlage müsste beim nächsten Zeichnen neu
hochgeladen werden. Nachgemessen bleibt der Wert über 5 Minuten stabil zwischen 600 und 900.

## 🚒 Autos: Feuerwehr, Porsche, Polizei (04.11.2026)

Neue Fahrzeugklasse (`auto.js`). Die Inseln sind groß, zu Fuß braucht man ewig – mit dem Auto ist man schnell überall.

- **Feuerwache auf jeder Insel mit Flughafen** (16 Inseln; nur Godzillas Insel 17 hat keine): im Dorf das erste Haus an der Zufahrt
  hinter dem Vorfeld, in der Stadt am anderen Ende des Vorfelds als das Terminal. Rote Halle mit zwei weißen Toren und Schild
  „🚒 Feuerwehr“, auf den Wegweisern ein rotes Schild „Feuerwehr“.
- **Parkplatz dahinter:** Betonfläche mit weißen Buchtlinien wie am Vorfeld; darauf das **Feuerwehrauto** und daneben der **Porsche 911**.
  Beide haben einen **roten Ring** (die Farbe für alle Autos). Die Buchten liegen so weit auseinander, dass sich die Ringe nicht überlagern.
- **Einsteigen mit Y** – das Auto am Parkplatz ist dann weg, wie bei den Flugzeugen. **Aussteigen mit Y nur im Stand**, das Auto
  bleibt dort stehen; steigt man in ein anderes desselben Typs, fährt das alte heim (ebenso, wenn man 2,5 km weit weg ist).
- **Steuerung:** Standard-Schubkontrolle (rechter Stick in 10-%-Stufen, Balken wie Zug und Frachtschiff), linker Stick lenkt (nur mit
  Fahrt), **X halten = bremsen, länger = rückwärts**, losgelassen weiter mit der jetzigen Fahrt. Feuerwehr **50 km/h**, Porsche
  **100 km/h**. Kein Gyroskop, keine Höhe; Radar nur im Feuerwehrauto.
- Fährt über Straßen, Wiesen und Sand, nicht ins Wasser. Gegen Häuser, Bäume, Laternen, Menschen, Tiere, Feuer und andere Autos bleibt
  es stehen, mit einem leiseren Crash-Geräusch.
- **Feuerwehr:** **B = Wasserstrahl** (Wasser ohne Ende). Brennt es auf der Insel, gehen **Blaulicht und Sirene** an – nur, solange man
  im Auto sitzt (ausgestiegen aus, wieder eingestiegen an); die Sirene ist leiser als die Standard-Sirene, und im Auto läuft keine
  andere. Das Radar zeigt die Feuer der Insel. Fährt man Feuerwehr, bricht auf der Insel ab und zu ein **kleines Feuer** aus.
- **Porsche:** lackiert wie der Eurofighter (Rumpf blau, untere Flanken und Heckflügel rot, graue Akzente auf Haube und Dach), nachts
  leuchten Scheinwerfer, Rücklichter und die Lichtleiste (ohne Lichtkegel). **Ab 80 km/h driftet er in Kurven** ein wenig (bis etwa
  26°), mit Staub an den Hinterrädern. B tut darin nichts.
- **Motorgeräusch** beim Selbstfahren: im Stand Standgas, beim Fahren ein gleichmäßiges Blubbern, dazwischen weich übergeblendet;
  im Feuerwehrauto tiefer.
- **Feuer haben eine Grenze:** ein Flammenring am Rand macht sie sichtbar; weder hineinlaufen noch -fahren. Gelöscht = Grenze weg.
- **Polizei auf Streife:** im Stadtleben fahren zusätzlich zu den Feuerwehrautos Polizeiautos (je Dorf, Kleinstadt, Stadt 1 / 2 / 6);
  selbst fahrbar sind sie nicht.

Zwei Lehren aus dem Einbau:
- **Die Engine gibt jedem Bauwerk 3 m Rand** (`hitsBuilding`: `hw + 3`, gedacht für Flugzeuge). Fürs Auto waren das unsichtbare
  Wände – ein Wegweiser war 6,7 m breit, aus der Parklücke kam man nicht heraus. Das Auto prüft deshalb genau: Häuser als gedrehtes
  Rechteck, alles andere mit 25 cm Luft, alle 1 m am Umriss.
- **Die Inseltiere liegen in der Inselgruppe** (lokale Koordinaten). Mit Weltkoordinaten verglichen ergaben sie unsichtbare Hindernisse
  mitten auf der Wiese.

## 🏄 Surfen (Stand 04.11.2026)

Es geht rein ums Fahren – keine Erklärtexte, keine Tricknamen, keine Statistik.
- **Brett nehmen:** auf den Surfinseln (1, 7, 12, 13) steckt es am Strand im Sand, neben dem **Leuchtturm** und einem weißen **Torii**
  (wie im SFG-Finale); orangefarbener Ring, Y = in die Hand nehmen.
- **Ins Wasser laufen:** ab Schwimmtiefe liegt man **paddelnd** auf dem Brett. **A wechselt jederzeit zwischen Stehen und Paddeln**
  (keine Welle nötig), **B springt**. Im Sprung zeigt ein **Ring** wie im SFG, wo und wann man landet (grün → gelb → rot).
- **Sturz** (unsauber gelandet, gegen einen Felsen, am Seil hängen geblieben) = **Waschgang** wie im SFG: kurz unter Wasser gewirbelt,
  danach paddelnd auf dem Brett.
- **Meoto-Iwa:** die zwei Felsen mit dem Seil stehen in einer Linie vor Brett, Tor und Leuchtturm im Wasser. Zwischen ihnen ist eine
  Lücke; das Seil hängt in der Mitte etwa 6 m hoch – auf einer hohen Welle bleibt man daran hängen, darüber springen geht.
- **Zurück an den Strand gefahren:** man hat das Brett wieder in der Hand, **Y steckt es zurück** an seinen Platz.
- Auch außerhalb der Wellen fährt man einfach weiter (ohne Strömung aufs Meer hinaus).

## 🙏 Danksagungen

Dieses Spiel wäre ohne die großartige Arbeit vieler Künstlerinnen und Künstler nicht möglich.
Ein herzliches Dankeschön an die folgenden Damen und Herren, deren 3D-Modelle über
**[Sketchfab](https://sketchfab.com)** unter Creative-Commons-Lizenzen bereitgestellt wurden
(Namensnennung gemäß Lizenz):

| Modell | Künstler/in (Sketchfab) |
|---|---|
| Canadair CL-215 | **AlessioPassera** |
| Dornier Alpha Jet A (West Germany) | **42manako** *(bis 22.10.2026)* |
| Lowpoly Eurofighter Typhoon F2 *(Modell des „AlphaJet“)* | **SIpriv** |
| Orthoceras – Steampunk Abyssal Cruiser *(Modell des U-Boots)* | **Red Kaiser** |
| Airbus A380-800 | **OUTPISTON** |
| Transall: „C-400“ (A400M) | **42manako** (CC-BY-NC-4.0) |
| P-51 Mustang | **UlissesVinicios** |
| Fire Rescue Boat | **gogiart** |
| Mercedes Atego Fire Engine | **Aeroux Games 3D** |
| Parachute | **stroodledoodle** |
| Gerald R. Ford Aircraft Carrier | **Usman Zia** |
| The Wharf – Fishing Harbor | **Mehdi Shahsavan** |
| X-Wing 2.0 | **GaryPhelps** |
| Earth · Moon | **Akshat** |
| Moon – Giordano Bruno Crater | **Sebastian Sosnowski** |
| Minecraft Java Edition Stars | **AjaxGb** |
| Mars | **Akshat** |
| Sun | **Sebastian Sosnowski** |
| Spacedrive | **tamminen** |
| Asteroid 01 | **exabyte** |
| Mars – Aram Chaos Region | **Sebastian Sosnowski** |
| Moonbase | **eggshell.d** |
| ISS | **colinf** |
| Space Shuttle | **Jan Tesař** |
| Razor Crest (Star Wars) | **Quiznos323** |
| Serenity | **mohamedhussien** |
| Perseverance (NASA Mars Landing 2021) | **Thomas Flynn** |
| Mondfahrzeug (Lunar Rover), Deutsches Museum Inv.-Nr. 2019-407 – CC-BY-SA-4.0; im Spiel verkleinert, diese Fassung steht ebenfalls unter CC-BY-SA | **Deutsches Museum Digital** |
| Death Star (Star Wars) | **Sebastian Sosnowski** |
| Star Wars Hangar Interior | **Aditya Voxel** |
| Star Destroyer (Star Wars) | **rubaun** |
| USS Enterprise-D (Star Trek) | **LoganRolphh** |
| Astronaut im Raumanzug | **LasquetiSpice** |
| Millennium Falcon (Star Wars) | **jay2307** |
| Parachute Simple | **TopNotch Assets** |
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
| N700-3000 Series Shinkansen (Triebwagen und Mittelwagen, aus SFG), CC-BY-4.0 | **Layo** (bciarfello) |
| Cargo Ship 06 without containers (Frachtschiff im Stadthafen, aus SFG), CC-BY-4.0 | **gogiart** (agt14032013) |
| Cargo Ship 06 (beladenes Frachtschiff, auf 52.000 Dreiecke und 256-px-Texturen verkleinert), CC-BY-4.0 | **gogiart** |
| Container (Hafen, skaliert, eingefärbt), CC-BY-4.0 | **H.A.K_Niazi** |
| Building crane low poly (Hafenkran, Haken/Laufkatze ersetzt), CC-BY-4.0 | **Mostafa Hamed** |
| Prancha de Surf / surfboard (Surfbrett, ausgerichtet, skaliert, aus SFG), CC-BY-SA-4.0 | **Leandro Cruz** |
| Sailboat (Segelboot am Steg, aus Das Geheimland), CC-BY-4.0 | **JinnMx** |
| Bactrian Camel (Low Poly), CC-BY-NC-SA-4.0 (Kamele auf den Wüsteninseln, aus SFG) | **Nyilonelycompany** |
| Panda, CC-BY-4.0 (asiatische Inseln, aus SFG) | **firoh** (Assets 4 Games) |
| Godzilla, CC-BY-4.0 (Mini-Godzillas, verkleinert und aufgehellt, aus SFG) | **savounited** |
| Sea Turtle und SeaTurtle Baby – Animated Low Poly, CC-BY-NC-4.0 (an den Stränden) | **WildPoly3D** |
| Llama, Rabbit, Rabbit Baby, Squirrel, Moose – Animated Low Poly, CC-BY-NC-4.0 (aus dem Geheimland) | **WildPoly3D** |
| Wooden Duck Toy (Entchen auf den Seen), CC-BY-4.0 | **Ujjwal Chauhan** |
| Godzilla-Töne: „Godzilla Roars“ (freesound_community), „Kamata grito“ (skullhuskxen), „Colossal Footsteps“ (Dragon Studio) – Pixabay-Lizenz | Pixabay |
| Zuggeräusch: „8 Freight Train“ (freesound_community, Pixabay-ID 58909) – Pixabay-Lizenz | Pixabay |
| Schiffsklänge: „Big Ship Stationary 2“ (freesound_community, Pixabay-ID 63726), „Big Ship Horn Blast“ (flutie8211, Pixabay-ID 546920), „Ship Engine“ (freesound_community, Pixabay-ID 32705) – Pixabay-Lizenz | Pixabay |
| Ring-Billed Gull (sitzend und in Flight), CC-BY-4.0 | **Oregon State University Ecampus** (osuecampus) |
| Spielfigur FGR (eigenes Foto → Google Gemini → Bambu Lab MakerWorld → Adobe Mixamo, 24 Animationen) | **workFLOw42** |
| Passagiere im A380: Joshi und Samu (Figuren aus „Das Geheimland“ und „Reise nach Japan“, gleicher Weg wie FGR) | **workFLOw42** |
| Vierte Person HCH (Passagier im A380, Stadtleben): eigenes Modell (Tripo) → Adobe Mixamo (Gehen, Laufen, Stehen) | **workFLOw42** |
| Fox (Fuchsi), CC-BY-4.0 | **pxltiger** |
| Shiba Inu Doggy (Barki), CC-BY-4.0 | **aaadragon** |
| 1982 Porsche 911 Offroad (Porsche an der Feuerwache, auf ~40.600 Dreiecke reduziert und umlackiert), CC-BY-4.0 | **Vyacheslav** |
| [Skateboard Free](https://sketchfab.com/3d-models/skateboard-free-ef605aba69b6442cac62bd6277676a76) (Skateboards auf allen Inseln, auf ~5.400 Dreiecke reduziert), CC-BY-4.0 | **Daniel Moon** |
| Police Car (Polizeiauto im Stadtleben), CC-BY-4.0 | **S.Stecca** |
| Motorgeräusche der Autos: „Porsche“ (Standgas) und „Engine“ (Pixabay-ID 47745, Fahren), beide freesound_community – Pixabay-Lizenz | Pixabay |
| Raketenton: „Rocket Launch“ (Pixabay-Nutzer 49053354, Pixabay-ID 306441, aus dem Geheimland-Spiel) – Pixabay-Lizenz | Pixabay |

Vielen Dank für eure Kreativität und dafür, dass ihr eure Werke mit der Community teilt! ❤️

Weitere verwendete Technik:
- **[three.js](https://threejs.org)** (r128) — 3D-Rendering, inkl. GLTFLoader & DRACOLoader.
- **Motor-, Crash- und Ambiente-Sounds** (seit 23.10.2026, alle [Pixabay](https://pixabay.com), Pixabay-Lizenz): „Prop Plane“ und „Jet Engine“ und „Thai Motor Boat“ von freesound_community, „Car Crash Sound Effect“ und „Deepsea Sonar“ von Dragon Studio, „Seagulls in Coastal Village“ von jonathanslattermusic, „Ocean Waves“ von magiaz.

## 🔧 Technik (kurz)
- Reines HTML + JavaScript + WebGL, keine Installation, kein Build. Alle Modelle/Sounds sind
  eingebettet (Base64) — das Spiel läuft sowohl online als auch per Doppelklick lokal.
- Die eingebetteten Modelle sind **rund 98 MB**; der Service Worker cached sie beim ersten Start
  komplett und lädt sie bei einem Update erneut. Fünf schwere Modelle (Hangar, Serenity,
  Rover, Enterprise, Razor Crest) wurden dafür **vereinfacht** — zusammen rund 100 MB und
  1,1 Mio. Dreiecke gespart, bei gleichen Außenmaßen.
- Der **Astronaut** wurde von **19,3 MB auf 1,0 MB** gebracht (5 %). Texturen allein hätten wenig
  gebracht: sie waren nur ein Drittel der Datei, während **10,8 MB reine Vertex-Attribute** waren
  (Texturkoordinaten, Tangenten, Normalen) — und die hängen an der Dreieckszahl. Also 58.312 → 14.288
  Dreiecke (die Silhouette stimmt gemessen noch zu **99 %**), Texturen auf ein Viertel der
  Kantenlänge, und die **Animation** samt Skinning-Daten heraus, weil die Figur nicht animiert wird.
- Der **Millennium Falcon** ging von **3,78 MB auf 0,58 MB** (15 %) — hier lag es umgekehrt zum
  Astronauten: nur 3.703 Dreiecke, aber **94 % der Datei waren Texturen**. Also nur die Texturen
  halbiert (1024 → 512) und die zweiten UV-Sätze entfernt, die three.js ohnehin nicht nutzt.
- Das **Schlauchboot** ging von **1,47 MB auf 0,67 MB** (45 %) — wie beim Falcon steckte der
  Großteil in den Texturen (0,89 MB = 60 % der Binärdaten bei nur 17.233 Dreiecken). Also nur die
  eine Textur halbiert (1024 → 512); die Geometrie blieb unangetastet, weil das Boot aus der Nähe
  zu sehen ist.
- Die **vier Schiffe** gingen von zusammen **54,0 MB auf 4,7 MB** (9 %). Dabei kamen drei ganz
  verschiedene Ursachen zum Vorschein — pauschal hätte keine Maßnahme gereicht:
  - Der **Liberty-Frachter** brachte **zehn UV-Sätze** mit (TEXCOORD_0 bis _9, zusammen 5 MB), von
    denen three.js genau einen nutzt.
  - Beim **Containerschiff** war es reine Geometrie: 188.676 Dreiecke. Vertex-Clustering machte
    daraus 22.178 (12 %) bei gleicher Silhouette.
  - Beim **Großsegler** waren **78 % der Datei Texturen** (17 Bilder à 1 MB) — die auf ein Viertel
    der Kantenlänge, und aus 20,2 MB wurden 3,8.
  Der größte Einzelfehler steckte aber im Werkzeug: es übernahm ganze `bufferView`-Blöcke, und weil
  sich mehrere Attribute einen Block teilen, kamen die gerade entfernten UV-Sätze **wieder mit**.
  Beim Liberty waren das 3,8 MB Nutzdaten in einer 8,3 MB großen Datei. Erst das dichte Neupacken
  **pro Accessor** löste das.
- Alle **181 Texturen** wurden zusätzlich auf die **halbe Kantenlänge** gebracht (meist 1024 → 512).
  Entscheidend ist dabei nicht die Dateigröße, sondern der Grafikspeicher: dort liegen Texturen
  unkomprimiert, und aus **735 MB wurden 184 MB** (145 → 36 Megapixel). Auf einem Tablet passte das
  vorher nicht in den Grafikspeicher — genau das war der Grund für das lange Ruckeln nach dem Start.
- Endlose, ortsfeste Inselwelt (deterministisch je Rasterzelle), animiertes Meer, Flugzeugträger,
  Häfen, Wolkenkratzer-Städte.

## 🎮 Y steigt ein, B macht Aktionen

> Stand 04.11.2026 gilt die Tabelle oben unter „Steuerung“ (X bremst, A richtet gerade/springt, B Spezialfunktion, Y ein/aus und
> abspringen). Dieser Abschnitt ist der frühere Umbau.

**B** machte vorher beides: einsteigen *und* die Aktion des Flugzeugs. Wer neben seiner Canadair stand
und löschen wollte, stieg stattdessen ein. Jetzt hat jede Taste eine Aufgabe:

| Taste | Aufgabe |
|---|---|
| **Y** | ein- und aussteigen, umsteigen — aus dem Flieger heraus, in ein geparktes Flugzeug hinein, in den Rover, zurück ins eigene |
| **B** | nur Aktion: Wasser ablassen, löschen, Kiste abwerfen, Schleudersitz, Laser, zu Fuß hüpfen |
| **D-Pad →** | Modell wechseln (war frei — Y brauchte den Platz) |

`buttonY` bündelt alles, was man an einem Fahrzeug tun kann, und die Reihenfolge zählt: wer drin
sitzt, will heraus; wer daneben steht, hinein. Am **Jetpack** tut Y nichts — dort kommt man über das
Andocken am Todesstern zurück, und eine Taste, die im leeren Raum aussteigen ließe, wäre eine Falle.

Neue Reihenfolge des Modellwechsels: **X-Wing, Canadair, Mustang, Feuerwehrboot, Alpha Jet, Airbus,
Transall, U-Boot**. Das U-Boot steht als letztes: es kam zuletzt dazu und ist das einzige, das taucht. `currentModel` ist nur ein Index in `MODEL_NAMES` — vor dem Umsortieren geprüft, dass keine
Stelle im Code einen harten Index annimmt.

## 📄 Lizenz
Der Spielcode ist frei nutzbar. Die 3D-Modelle unterliegen ihren jeweiligen Creative-Commons-Lizenzen
der oben genannten Sketchfab-Autorinnen und -Autoren — bei Weiterverwendung bitte deren Namensnennung
beibehalten.
