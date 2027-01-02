// Flugspiel – Neuerungen aus "Trip to Japan" und "Das Geheimland" (Umstellung 02.11.2026, Branch engine-neu, bis nach Weihnachten nicht live).
// Diese Datei laedt NACH dem Engine-Block (Flugspiel.html, eigenes <script> hinter dem Engine-Skript). tools/build_engine.ps1 der Spiele
// liest nur den Engine-Block und die Skripte DAVOR – hier steht also nur, was das Flugspiel selbst bekommt. Die Spiele behalten ihre Hooks,
// nichts wirkt doppelt.
//
// Inhalt:
//   1. Start als Astronaut auf dem Flugfeld einer Insel mit Vorfeld (kein Hangar-Start im All, kein Modellwechsel per Taste)
//   2. Vorfeld: von jedem Typ genau ein Flugzeug; wer einsteigt, steht damit auf der Bahn, sein Platz ist leer; das alte kehrt zurueck
//   3. Keine KI-Maschine landet oder startet auf der Bahn, auf der man steht
//   4. Steg wie im Geheimland statt des Hafens: links das U-Boot, rechts das Feuerwehrboot (Einstiegszonen getrennt)
//   5. Gelbes Y ueber dem, worin man gerade einsteigen kann (wie in den Spielen)
//   6. Watzone am Strand (die ersten WAT_W m flach, wie in den Spielen)
//   7. Grenzen: geparkte Flugzeuge, das eigene, Boote und U-Boot in ihrer echten Groesse (Teile einzeln, in 3D)
//   8. Warp-Streifen statt Ring (aus Trip to Japan)
//   9. Boote und U-Boot legen sich nach der echten Drehrate in die Kurve (aus Trip to Japan)
//  10. Strandleben an (Forellen, Seeloewen, Rochen; Ringe und Gischt kommen aus updateSpuren der Engine)
//  11. Moewen: kreisende ueber jeder Insel, sitzende am Strand, die auffliegen (moewe_glb.js aus Spiel_SFG)
//  12. Pflanzen und Steine unter Wasser auf dem gezeichneten Grund (aus dem Geheimland)
//  13. Anzeigen wie in den Spielen: Gyro links oben, Radar rechts, Schub- und Hoehenbalken, nichts oben links, keine Symbole
//  14. Helles Ladebild statt blauem HUD und schwarzem Vorhang
//  15. Propeller der Transall (C-400) drehen
//  16. Radar im Feuerwehrboot: alle erreichbaren Feuer in Rot
//  17. Sonar-Karte im U-Boot nach dem Ping (aus Trip to Japan)
//  18. Boote: Gischt an den Seiten und Heckwelle (wie das Segelboot im Geheimland)
//  19. Schlauchboot: kein Loch im Wasser hinter dem Heck
//  20. Beim Uebergang ins Weltall gerade ausrichten
//  21. Radar je Flugzeug: Feuer nur bei Canadair und Feuerwehrboot, Transall Abwurfziel, Airbus Zielflughafen
//  22. Schatten der Figur auf dem Boden, auf dem sie steht (Mond, Mars, Steg), nach dem Gelaende geneigt
//  23. Seeloewe und Robbe ziehen mit an den Strand nahe dem Spieler
//  24. Archipel-Kachel: 16 Inseln auf 10 x 10 Zellen, die Welt wiederholt sich (INSELWELT_KONZEPT.md, Phase 1)
//  25. Heimat: Leuchtturm auf der Startinsel, Haus-Symbol auf dem Radar
(function(){
'use strict';
const FS = window.FS_NEU = { ohneFlieger: true, gestartet: false, sperre: null, bild: 0, y: null, steg: new Map() };

// ============================================================================================================================
// 1. Start: Astronaut auf dem Flugfeld, kein Hangar, kein Modellwechsel
// ============================================================================================================================
// Solange FS.ohneFlieger gilt, hat man noch kein Flugzeug gewaehlt: das Startmodell der Engine (X-Wing) ist nur ein Platzhalter,
// unsichtbar und nicht zu besteigen – der X-Wing steht dafuer mit allen anderen auf dem Vorfeld.
wantHangarStart = false;                                       // Engine: kein Wechsel in den Todesstern-Hangar
cycleModel = function(){};                                     // Taste M / Steuerkreuz: kein Durchschalten der Modelle mehr
const istPlatzhalter = () => FS.ohneFlieger && MODEL_NAMES[currentModel] === 'XWing';

function startZelle(){
  const s = findStart('Transall');                             // Bahnende einer Nicht-Stadt-Insel nahe dem Ursprung (hat ein Vorfeld)
  const x = s ? s.x : 0, z = s ? s.z : 110;
  return { cx: Math.round(x / CELL), cz: Math.round(z / CELL) };
}
function fsStart(){
  if(FS.gestartet || eva || locale !== 'earth') return;
  FS.gestartet = true;
  const { cx, cz } = startZelle(), info = islandInfo(cx, cz), pk = parkLocal(cx, cz);
  // Platzhalter unsichtbar auf der Bahn der Startinsel (dort stand er schon)
  evaExit();
  if(!eva) return;
  // Auf dem Rollweg zwischen Bahn und Vorfeld, Blick zu den Flugzeugen
  const sd = pk ? pk.side : 1, x = info.wx + sd * (12 + PARK_GAP / 2), z = info.wz + 6;
  eva.group.position.set(x, evaFootY(x, z), z);
  eva.yaw = -sd * Math.PI / 2; eva.group.rotation.y = eva.yaw;
  evaOrbit = 0; evaPitch = 0;
  jetSnapCam();
  kulisseTauschen();                                           // der X-Wing steht jetzt auch auf dem Vorfeld
  showBig(''); FS.startBild = FS.bild;                         // das Ladebild blendet danach aus (ladebildSchritt)
}

// ============================================================================================================================
// 2. Vorfeld: je Typ ein Flugzeug
// ============================================================================================================================
// Die ersten PARK_MODELS.length Plaetze bekommen je ein anderes Modell (Reihenfolge je Insel gemischt, wie bisher), die uebrigen
// Plaetze bleiben leer. Das Flugzeug, in dem man gerade sitzt (oder das man auf der Bahn stehen liess), fehlt auf seinem Platz;
// steigt man in ein anderes um, verschwindet das alte von der Bahn und steht wieder auf seinem Platz (refreshIslands der Engine).
const parkPlaneAtOrig = parkPlaneAt;
parkPlaneAt = function(cx, cz, slotIdx, slotCount){
  if(slotIdx >= PARK_MODELS.length) return null;
  return parkPlaneAtOrig.apply(this, arguments);
};
// Die Engine laesst nur den X-Wing immer stehen (man startete in ihm) – jetzt fehlt auch er, wenn man ihn fliegt
const kulisseSchluesselOrig = kulisseSchluessel;                  // Platzhalter: der X-Wing steht mit auf dem Vorfeld
kulisseSchluessel = function(){ return kulisseSchluesselOrig.apply(this, arguments) + (istPlatzhalter() ? '|ph' : ''); };
const makeParkedPlaneOrig = makeParkedPlane;
makeParkedPlane = function(name){
  if(!name) return null;
  if(name === MODEL_NAMES[currentModel] && !istPlatzhalter()) return null;
  return makeParkedPlaneOrig.apply(this, arguments);
};
// Aufstellung (eine Reihe, Nasen zur Bahn, feste Reihenfolge) steht seit 03.11.2026 in der Engine (parkSlots / PARK_REIHE).
// Der einzelne X-Wing auf der Wiese entfaellt: er steht mit auf dem Vorfeld
xwingLocal = function(){ return null; };
function eigenFehlt(nm){ return nm === MODEL_NAMES[currentModel] && !istPlatzhalter(); }
parkPlaneNear = function(){
  if(!eva || eva.rover || eva.boat || eva.jet) return null;
  if(locale !== 'earth') return null;
  const p = eva.group.position, pcx = Math.round(p.x / CELL), pcz = Math.round(p.z / CELL);
  let best = null, bd = Infinity;
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const cx = pcx + dx, cz = pcz + dz, info = islandInfo(cx, cz); if(!info) continue;
    const pk = parkLocal(cx, cz); if(!pk) continue;
    const nRow = Math.max(1, Math.floor(pk.len / PARK_SLOT));
    // Einstiegszone je Stellplatz (Live-Wunsch 03.11.2026: "die A380 kann ich von rechts nicht erreichen, die Grenze sperrt zu weit"):
    // das Rechteck zwischen den weissen Streifen des Platzes, 1,5 m davon entfernt (die Abgrenzung bleibt klar) – statt 14 m um die Mitte
    const lx = p.x - info.wx, lz = p.z - info.wz;
    if(lx < pk.xa + 1.5 || lx > pk.xb - 1.5) continue;
    for(const s of parkSlots(cx, cz)){
      const wx = info.wx + s.x, wz = info.wz + s.z, d = Math.hypot(p.x - wx, p.z - wz);
      const halb = (s.w !== undefined ? s.w / 2 + PARK_LUFT / 2 : PARK_SLOT / 2) - 1.5;
      if(Math.abs(lz - s.z) > halb || d >= bd) continue;
      const nm = parkPlaneAt(cx, cz, s.row * nRow + s.idx, 0);
      if(!nm || eigenFehlt(nm) || !glbTemplates[nm]) continue;
      bd = d; best = { name: nm, x: wx, z: wz, dist: d, cx, cz };
    }
  }
  return best;
};
// Einsteigen: kurze Blende, dann sitzt man im neuen Flugzeug auf der Bahn (evaBoardParked der Engine setzt es dorthin)
const evaBoardParkedOrig = evaBoardParked;
// Live-Befund 04.11.2026: die Engine setzt jedes Flugzeug ans +Z-Ende der Bahn – der A380 stand so oft am anderen Ende als das Terminal
// (die Passagiere liefen 200 m). Jetzt: A380 ans Bahnende auf der Seite des Terminals, alle anderen ans Ende naechst ihrem Abstellplatz;
// die Nase zeigt die Bahn entlang (yaw 0 = Nase nach -Z, am -Z-Ende also umgedreht).
evaBoardParked = function(name, cx, cz){
  FS.ohneFlieger = false;
  const vonZ = eva && eva.group ? eva.group.position.z : null;
  const r = evaBoardParkedOrig.apply(this, arguments);
  const info = locale === 'earth' ? islandInfo(cx, cz) : null;
  if(info && MODEL_NAMES[currentModel] === name){
    const rwLen = Math.min(260, info.radius * 1.4);                    // wie buildIsland / evaBoardParked der Engine
    let seite = vonZ !== null ? Math.sign(vonZ - info.wz) || 1 : 1;
    if(name === 'Airbus'){ const t = (islandBuildings(cx, cz) || []).find(b => b.dorf && b.dorf.art === 'terminal'); if(t) seite = Math.sign(t.z) || 1; }
    state.pos.set(info.wx, ISLAND_Y, info.wz + seite * (rwLen * 0.5 - 20));
    state.quat.setFromEuler(new THREE.Euler(0, seite > 0 ? 0 : Math.PI, 0, 'YXZ'));
    state.vel.set(0, 0, 0); state.throttle = 0; state.onGround = true;
    planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat);
    if(typeof snapCamera === 'function') snapCamera();
  }
  planeGroup.visible = true;
  flashFade(0.8);
  return r;
};
// Aussteigen (Live-Befund 04.11.2026: aus dem A380 stand man unter dem Fluegel und steckte fest): die Engine setzt einen 6 m rechts neben die
// Mitte. Jetzt so weit daneben, wie das Modell breit ist (lokal vermessen, AUSSTIEG_LUFT m Abstand): rechts, sonst links, hinter dem Heck,
// vor der Nase – jeweils nur, wo man stehen kann und nichts im Weg ist.
const AUSSTIEG_LUFT = 3, modellMasse = new Map();
// Aussteigen nur im Stillstand (Live-Befund 04.11.2026: man konnte aus dem rollenden Flugzeug steigen) – die Engine prueft nur onGround
const AUSSTIEG_V = 0.5;                                                // m/s
const evaAllowedFS = evaAllowed;
evaAllowed = function(){ if(!eva && Math.hypot(state.vel.x, state.vel.z) > AUSSTIEG_V) return false; return evaAllowedFS.apply(this, arguments); };
function modellBox(){
  const key = MODEL_NAMES[currentModel]; if(modellMasse.has(key)) return modellMasse.get(key);
  planeGroup.updateMatrixWorld(true);
  const inv = planeGroup.matrixWorld.clone().invert(), b = new THREE.Box3(), m = new THREE.Matrix4();
  planeGroup.traverse(o => { if(!o.isMesh || !o.geometry || !o.visible) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
  if(b.isEmpty()) return null;
  modellMasse.set(key, b); return b;
}
const evaExitFS = evaExit;
evaExit = function(){
  const vorher = !!eva, r = evaExitFS.apply(this, arguments);
  if(vorher || !eva || locale !== 'earth' || istPlatzhalter()) return r;
  const b = modellBox(); if(!b) return r;
  const re = new THREE.Vector3(1, 0, 0).applyQuaternion(state.quat), hi = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quat); re.y = 0; hi.y = 0; re.normalize(); hi.normalize();
  const L = AUSSTIEG_LUFT, ziele = [[re, b.max.x + L], [re, b.min.x - L], [hi, b.max.z + L], [hi, b.min.z - L]];   // lokal: rechts +x, Heck +z, Nase -z
  for(const [u, d] of ziele){
    const x = state.pos.x + u.x * d, z = state.pos.z + u.z * d, y = evaFootY(x, z);
    if(!evaSolid(x, z) || hitsBuilding(x, y + 1, z, true)) continue;
    eva.group.position.set(x, y, z); break;
  }
  return r;
};
// Einstiegszonen fuer die Ringe (ringe.js, Wunsch 04.11.2026): dieselben Grenzen wie beim Einsteigen – eigenes Flugzeug (Umriss + EINSTIEG_RAND),
// Vorfeld-Stellplaetze (parkPlaneNear), Steg: Segelboot, Feuerwehrboot, U-Boot (amLiegeplatz / segelboot.js amStegBoot)
FS.ringZonen = function(px, pz){
  const Z = [];
  if(locale !== 'earth') return Z;
  if(eva && eva.planeAt && planeGroup.visible && !istPlatzhalter()){
    const b = modellBox();
    if(b){ const c = new THREE.Vector3((b.min.x + b.max.x) / 2, 0, (b.min.z + b.max.z) / 2).applyQuaternion(state.quat), yaw = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ').y;
      const x = eva.planeAt.x + c.x, z = eva.planeAt.z + c.z;
      Z.push({ art: 'flugzeug', x, z, y: evaFootY(x, z), hx: (b.max.x - b.min.x) / 2 + EINSTIEG_RAND, hz: (b.max.z - b.min.z) / 2 + EINSTIEG_RAND, yaw }); }
  }
  const pcx = Math.round(px / CELL), pcz = Math.round(pz / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const cx = pcx + dx, cz = pcz + dz, info = islandInfo(cx, cz); if(!info) continue;
    const pk = parkLocal(cx, cz);
    if(pk){ const nRow = Math.max(1, Math.floor(pk.len / PARK_SLOT));
      for(const s of parkSlots(cx, cz)){
        const nm = parkPlaneAt(cx, cz, s.row * nRow + s.idx, 0); if(!nm || eigenFehlt(nm) || !glbTemplates[nm]) continue;
        const halb = (s.w !== undefined ? s.w / 2 + PARK_LUFT / 2 : PARK_SLOT / 2) - 1.5;
        Z.push({ art: 'flugzeug', x: info.wx + (pk.xa + pk.xb) / 2, z: info.wz + s.z, y: ISLAND_Y, hx: (pk.xb - pk.xa) / 2 - 1.5, hz: halb, yaw: 0 }); } }
    const Rs = stegRahmen(cx, cz), isl = islandCells.get(cx + ',' + cz); if(!Rs || !isl) continue;
    const yaw = Math.atan2(Rs.rx, Rs.rz), steg = (art, d0, d1) => { d1 = Math.min(d1, STEG.dEnde); const dm = (d0 + d1) / 2, p = stegLokal(Rs, dm, 0);
      Z.push({ art, x: Rs.info.wx + p.x, z: Rs.info.wz + p.z, y: stegY(dm), hx: STEG.B / 2, hz: (d1 - d0) / 2, yaw }); };
    const SB = FS.segelboot && FS.segelboot.SB, sbL = FS.segelboot && FS.segelboot.BOOT_L, sbB = isl.userData.segelboot;
    if(SB && sbB && sbB.g && sbB.g.visible) steg('segelboot', SB.d - sbL / 2 - 0.5, SB.d + sbL / 2 + 0.5);
    if(isl.userData.harborBoat && isl.userData.harborBoat.visible !== false) steg('feuerwehrboot', BOOT_D - BOOT_HALB_L - SUB_ZONE, BOOT_D + BOOT_HALB_L + SUB_ZONE);
    if(isl.userData.harborSub && isl.userData.harborSub.visible !== false) steg('uboot', SUB_D - SUB_HALB - SUB_ZONE, SUB_D + SUB_HALB + SUB_ZONE);
  }
  return Z;
};
// Den Platzhalter kann man nicht besteigen
const evaCanBoardOrig = evaCanBoard;
// Wieder einsteigen (Live-Befund 04.11.2026): seit man neben der Fluegelspitze aussteigt, war man fuer die 8 m der Engine (EVA_BOARD_R ab der
// Mitte) zu weit weg. Jetzt auch bis EINSTIEG_RAND m um den vermessenen Umriss (modellBox, Abschnitt Aussteigen) – Fluegelspitze, Heck, Nase.
const EINSTIEG_RAND = 5;
evaCanBoard = function(){
  if(istPlatzhalter()) return false;
  if(evaCanBoardOrig.apply(this, arguments)) return true;
  if(!eva || eva.boat || eva.rover || eva.jet || locale !== 'earth' || !eva.planeAt || !planeGroup.visible) return false;
  const b = modellBox(); if(!b) return false;
  const d = eva.group.position.clone().sub(eva.planeAt).applyQuaternion(state.quat.clone().invert());   // in die Lage des Flugzeugs
  return d.x > b.min.x - EINSTIEG_RAND && d.x < b.max.x + EINSTIEG_RAND && d.z > b.min.z - EINSTIEG_RAND && d.z < b.max.z + EINSTIEG_RAND && Math.abs(d.y) < 12;
};

// ============================================================================================================================
// 3. KI-Verkehr: nicht auf der Bahn, auf der man steht
// ============================================================================================================================
// Gesperrt ist die Bahn, auf der der Astronaut steht oder das eigene Flugzeug am Boden steht/rollt.
function bahnUnter(x, z){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const rwLen = Math.min(260, info.radius * 1.4);
    // mit Rand: wer neben der Bahn steht, steht im Weg der Tragflaechen
    if(Math.abs(x - info.wx) <= 30 && Math.abs(z - info.wz) <= rwLen / 2 + 40) return { cx: pcx + dx, cz: pcz + dz, info };
  }
  return null;
}
function sperreRechnen(){
  FS.sperre = null;
  if(locale !== 'earth') return;
  if(eva && !eva.boat && !eva.jet){ FS.sperre = bahnUnter(eva.group.position.x, eva.group.position.z); return; }
  if(!eva && state.onGround && !isWaterCraft()) FS.sperre = bahnUnter(state.pos.x, state.pos.z);
}
const istGesperrt = (cx, cz) => !!FS.sperre && FS.sperre.cx === cx && FS.sperre.cz === cz;
aiFindRunwayIsland = function(e, exCx, exCz){
  const pred = (info, cx, cz) => cellRnd(cx, cz, 99) >= 0.10 && !(cx === exCx && cz === exCz) && !istGesperrt(cx, cz);
  return aiFindIsland(e, pred, { cone: true, R: 3 }) || aiFindIsland(e, pred, { R: 3 });
};
aiFindDistantIsland = function(e){
  const pred = (info, cx, cz) => cellRnd(cx, cz, 99) >= 0.10 && !istGesperrt(cx, cz);
  return aiFindIsland(e, pred, { minCells: 5, R: 9, cone: true }) || aiFindIsland(e, pred, { minCells: 5, R: 9 });
};
// Schon im Anflug auf die gesperrte Bahn: durchstarten, neues Ziel suchen (e.dst = null, die Missionslogik waehlt ein anderes)
const aiFlyRunwayOrig = aiFlyRunway;
aiFlyRunway = function(e, info, dt){
  const S = FS.sperre;
  if(S && info && S.info.wx === info.wx && S.info.wz === info.wz){
    e.onFinal = false; e.rolling = false; e.dst = null;
    flyToward(e, e.group.position.x - Math.sin(e.heading) * 400, e.group.position.z - Math.cos(e.heading) * 400, Math.max(cruiseAltFor(e), 90), dt);
    return false;
  }
  return aiFlyRunwayOrig.apply(this, arguments);
};
// Am Boden auf der gesperrten Bahn: warten, bis sie frei ist
const aiDepartRunwayOrig = aiDepartRunway;
aiDepartRunway = function(e, dt){
  const S = FS.sperre, p = e.group.position;
  if(S && (e.rollRun || 0) < 130 && p.y < ISLAND_Y + 3){ const b = bahnUnter(p.x, p.z); if(b && b.cx === S.cx && b.cz === S.cz) return false; }
  return aiDepartRunwayOrig.apply(this, arguments);
};

// ============================================================================================================================
// 4. Steg wie im Geheimland (steg.js), statt des Hafen-Modells
// ============================================================================================================================
// Er steht dort, wo der Hafen stand (gleicher Winkel je Insel), senkrecht vom Strand aufs Meer. Masse in Metern ab der Sandkante
// (d, nach aussen) und quer dazu (q, + = rechts, vom Strand aufs Meer gesehen). Das Kuestenprofil der Engine (kuesteTiefe) gibt am
// Bootsplatz rund 5 m Wasser, am U-Boot-Platz 25 bis 70 m.
const STEG = {
  B: 5.0,          // Breite (31.12.2026, Live-Wunsch: 5 m, damit man mit dem Auto drauf fahren kann; vorher 3,0)
  dSand: -10,      // Beginn: flache Planken auf dem Sand
  dRampe0: -4,     // Rampe vom Sand hinauf ...
  dRampe1: 5,      // ... bis auf Steghoehe
  dEnde: 100,      // Ende draussen: 6 m hinter dem Turm des U-Boots (Turm in der Rumpfmitte +-8 m, also d = 78..94; Hoehenprofil
                   // C:/tmp/fz/subturm2.js). Das Heck ragt weiter hinaus wie an einem echten Liegeplatz (Wunsch 03.11.2026)
  H: 2.0,          // Plankenhoehe ueber dem Meeresspiegel (die Duenung der Engine ist hoeher als in den Spielen)
  RAND: 0.35,      // so weit vom Rand bleibt man (Koerper)
};
// Rechts liegen vorn das Schlauchboot (fgr.js, DGY.d = 12) und dahinter das Feuerwehrboot, links weiter draussen das U-Boot
// (Wunsch 03.11.2026: Schlauchboot und Feuerwehrboot getauscht, mit mehr Abstand; vorher Feuerwehrboot 14, Schlauchboot 28).
const BOOT_D = 34, BOOT_Q = STEG.B / 2 + BOAT_HALF_W + 1.2;            // Feuerwehrboot rechts, hinter dem Schlauchboot
const SUB_HALB = 42;                                                   // halbe Laenge des U-Boots (83,4 m, Engine seit 22.10.2026; vorher hier 31)
const SUB_D = 86, SUB_Q = -(STEG.B / 2 + SUB_HALF_W + 1.5);            // U-Boot links, weiter draussen (Rumpf d = 44..128)
const BOOT_ZONE = 8.5;                                                 // (nicht mehr fuers Einsteigen, siehe amLiegeplatz)
const BOOT_HALB_L = 8;                                                 // halbe Laenge des Feuerwehrboots (16 m)
const SUB_ZONE = 0.5;                                                  // Einstiegszonen: so viel laenger als das Boot (je Ende)
// Zonen auf dem Steg (volle Breite, Wunsch 03.11.2026): Schlauchboot links d = 9,4..14,6 (fgr.js) · Feuerwehrboot rechts 25,5..42,5 ·
// U-Boot links 43,5 bis zum Stegende (100) – sie ueberlappen nicht.
// Stand: Schlauchboot-Zone (fgr.js) d = 8,5..15,5; Feuerwehrboot 16 m lang, Rumpf d = 26..42, Y-Zone auf dem Steg d = 27..41 (Bootsmitte
// 4,9 m neben der Stegmitte); U-Boot-Zone ab d = 41 (SUB_D - SUB_HALB - SUB_ZONE) – nie zwei Y zugleich. Zwischen Schlauchboot und Bug
// des Feuerwehrboots rund 12 m Wasser.
function stegRahmen(cx, cz){
  const key = cx + ',' + cz;
  if(FS.steg.has(key)) return FS.steg.get(key);
  const info = islandInfo(cx, cz), ae = FS.archipel && FS.archipel.inselAn(cx, cz);
  let R = null;
  if(info && !(ae && ae.godzilla)){                                   // Insel 17 (Godzilla): kein Steg
    const ang = FS.hafenWinkel ? FS.hafenWinkel(cx, cz) : -Math.PI / 2 + (cellRnd(cx, cz, 46) - 0.5) * 1.2;   // wie harborLocal (bahn.js: weg vom Gleis)
    const rx = Math.cos(ang), rz = Math.sin(ang), r0 = info.radius * BEACH_FACTOR;
    R = { cx, cz, info, rx, rz, tx: -rz, tz: rx, r0, ox: info.wx + rx * r0, oz: info.wz + rz * r0, rot: Math.atan2(-rx, -rz) };
  }
  FS.steg.set(key, R);
  return R;
}
// lokal (zur Inselmitte) bzw. Welt aus (d, q)
const stegLokal = (R, d, q) => ({ x: R.rx * (R.r0 + d) + R.tx * q, z: R.rz * (R.r0 + d) + R.tz * q });
FS.stegLokal = stegLokal; FS.stegRahmen = stegRahmen; FS.STEG = STEG;
// (x, z) in Stegkoordinaten des naechsten Stegs, oder null (schnell: nur die 3x3 Zellen, grobe Kreisprobe)
function stegBei(x, z){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const R = stegRahmen(pcx + dx, pcz + dz); if(!R) continue;
    const vx = x - R.ox, vz = z - R.oz;
    if(vx * vx + vz * vz > 140 * 140) continue;
    return { R, d: vx * R.rx + vz * R.rz, q: vx * R.tx + vz * R.tz };
  }
  return null;
}
function stegY(d){
  const sand = ISLAND_Y + 0.06;
  if(d <= STEG.dRampe0) return sand;
  if(d >= STEG.dRampe1) return STEG.H;
  return sand + (STEG.H - sand) * (d - STEG.dRampe0) / (STEG.dRampe1 - STEG.dRampe0);
}
FS.stegY = stegY;
// Schanze am Stegende (31.12.2026, Live-Wunsch: "der Kleine wollte mit dem Auto drauf fahren und hinten ueber eine kleine Schanze ins
// Wasser springen, danach soll das Fahrzeug wieder am Strand stehen"): Holzkeil mittig auf den letzten Metern, traegt Auto und Figur
// (evaFootY); Sprung, Platsch und Zuruecksetzen macht auto.js (meerStart/meerSchritt)
const KEIL = { L: 6, H: 1.2, B: 3.6, ende: 5, kipp: 0.24 };   // kipp: seitlich geneigt fuer die Schraube (31.12.2026)                // Laenge, Hoehe an der Kante, Breite, Abstand der Kante vom Stegende (so weit, dass auch die Wagenmitte des Feuerwehrautos oben ankommt)
const keilD0 = () => STEG.dEnde - KEIL.ende - KEIL.L;
function keilT(s){ if(!s || Math.abs(s.q) > KEIL.B / 2) return -1; const t = (s.d - keilD0()) / KEIL.L; return t >= 0 && t <= 1 ? t : -1; }
function keilH(s){ const t = keilT(s); return t < 0 ? 0 : t * (KEIL.H + s.q * Math.tan(KEIL.kipp)); }   // quer geneigt (q = -x im Keil)
FS.stegKeil = (x, z) => { if(locale !== 'earth') return null; const s = stegBei(x, z); if(!s || !aufSteg(s, 0)) return null; const t = keilT(s); if(t <= 0) return null;
  return { t, ux: s.R.rx, uz: s.R.rz, R: s.R, d: s.d, q: s.q, kipp: KEIL.kipp }; };
FS.STEG_KEIL = KEIL;
const KEIL_MAT = [new THREE.MeshLambertMaterial({ color: 0xd23a2a }), new THREE.MeshLambertMaterial({ color: 0xf6f3ea })];
// Keil lokal: x quer, z vom Strand aufs Meer (0 = Fuss, L = Kante), y hoch; 'oben' = Schraege, sonst Seiten + Rueckwand
function keilGeo(L, H, B, teil){
  const b = B / 2, A = [-b, 0, 0], Bp = [b, 0, 0], C = [b, H, L], D = [-b, H, L], P = [];
  const tri = (...v) => { for(const p of v) P.push(...p); };
  if(teil === 'oben'){ tri(A, C, Bp); tri(A, D, C); }
  else { tri([b, 0, 0], [b, H, L], [b, 0, L]); tri([-b, 0, 0], [-b, 0, L], [-b, H, L]); tri([-b, 0, L], [b, 0, L], [b, H, L]); tri([-b, 0, L], [b, H, L], [-b, H, L]); }
  for(let i = 0; i < P.length; i += 3) if(P[i + 1] > 0) P[i + 1] -= P[i] * Math.tan(KEIL.kipp) * P[i + 2] / L;   // seitlich geneigt
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const aufSteg = (s, rand) => !!s && s.d >= STEG.dSand && s.d <= STEG.dEnde && Math.abs(s.q) < STEG.B / 2 - (rand || 0);
// Gilt der Steg fuer den, der gerade hier steht? Wer im Wasser ist (Schlauchboot, schwimmt), faehrt darunter durch; die flache
// Rampe am Strand kann man immer betreten.
function stegGilt(s){
  if(!aufSteg(s, 0)) return false;
  if(!eva || eva.boat) return s.d <= 0;
  const y = eva.group.position.y;
  return s.d <= 0 || y > stegY(s.d) - 0.6;
}

FS.stegBei = stegBei; FS.aufSteg = aufSteg; FS.stegGilt = stegGilt; FS.stegRahmen = stegRahmen;

// Bauen: in jede Insel (buildIsland), aus wenigen geteilten Geometrien (Planken und Pfaehle als InstancedMesh)
const STEG_MAT = { planke: new THREE.MeshLambertMaterial({ color: 0x9a7348 }), planke2: new THREE.MeshLambertMaterial({ color: 0x8a6640 }),
  dunkel: new THREE.MeshLambertMaterial({ color: 0x5b3e24 }) };
const STEG_GEO = { planke: new THREE.BoxGeometry(1, 0.08, 0.30), balken: new THREE.BoxGeometry(1, 1, 1), pfahl: new THREE.CylinderGeometry(0.14, 0.17, 1, 8) };
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _p4 = new THREE.Vector3(), _s4 = new THREE.Vector3(), _e4 = new THREE.Euler();
function baueSteg(R){
  const g = new THREE.Group(); g.name = 'steg';
  const yaw = Math.atan2(R.rx, R.rz);                          // lokale +z der Teile = vom Strand aufs Meer
  const setze = (inst, i, d, q, y, sx, sy, sz, kipp, dreh) => {
    const p = stegLokal(R, d, q);
    _e4.set(kipp || 0, yaw + (dreh || 0), 0, 'YXZ'); _q4.setFromEuler(_e4);
    inst.setMatrixAt(i, _m4.compose(_p4.set(p.x, y, p.z), _q4, _s4.set(sx, sy, sz)));
  };
  // Planken quer, leicht unregelmaessig
  const nPl = Math.ceil((STEG.dEnde - STEG.dSand) / 0.34);
  // Platz fuer ALLE Planken in beiden (Screenshot 03.11.2026: am Ende nur jede dritte): verteilt wird 2:1 (i % 3), vorher hatte jedes
  // nur nPl / 2 Plaetze – dem ersten gingen ab der Stegmitte die Plaetze aus, es blieben nur die Planken des zweiten
  const pa = new THREE.InstancedMesh(STEG_GEO.planke, STEG_MAT.planke, nPl), pb = new THREE.InstancedMesh(STEG_GEO.planke, STEG_MAT.planke2, nPl);
  let ia = 0, ib = 0;
  const rampe = Math.atan2(STEG.H - ISLAND_Y, STEG.dRampe1 - STEG.dRampe0);
  for(let i = 0; i < nPl; i++){
    const d = STEG.dSand + 0.17 + i * 0.34; if(d > STEG.dEnde) break;
    const kipp = (d > STEG.dRampe0 && d < STEG.dRampe1) ? -rampe : 0;
    const inst = i % 3 ? pa : pb, k = (i % 3 ? ia++ : ib++);
    if(k >= inst.count) continue;
    setze(inst, k, d, Math.sin(i * 2.3) * 0.02, stegY(d) - 0.04, STEG.B - (i % 4 === 1 ? 0.06 : 0), 1, 1, kipp, Math.sin(i * 7.1) * 0.012);
  }
  pa.count = ia; pb.count = ib; g.add(pa, pb);
  // Pfaehle alle 3 m an beiden Seiten, bis in den Grund (seabedY), ein Stueck ueber die Planken (Gelaenderpfosten)
  const oben = STEG.H + 0.45, pf = [];
  for(let d = STEG.dRampe1 - 1; d <= STEG.dEnde + 0.01; d += 3) for(const s of [-1, 1]) pf.push([Math.min(d, STEG.dEnde - 0.15), s * (STEG.B / 2 - 0.05)]);
  const pfi = new THREE.InstancedMesh(STEG_GEO.pfahl, STEG_MAT.dunkel, pf.length);
  pf.forEach(([d, q], i) => {
    const w = stegLokal(R, d, q), unten = seabedY(R.info.wx + w.x, R.info.wz + w.z) - 0.6, lang = oben - unten;
    setze(pfi, i, d, q, (oben + unten) / 2, 1 + lang / 60, lang, 1 + lang / 60);
  });
  g.add(pfi);
  // Laengstraeger unter den Planken, niedrige Kante an den Seiten und vorn (zeigt die Grenze), Poller an den Liegeplaetzen
  const L = STEG.dEnde - STEG.dRampe1, bal = [];
  for(const s of [-1, 1]){
    bal.push([STEG.dRampe1 + L / 2, s * (STEG.B / 2 - 0.2), STEG.H - 0.16, 0.16, 0.18, L]);
    bal.push([STEG.dRampe1 + L / 2, s * (STEG.B / 2 - 0.05), STEG.H + 0.08, 0.1, 0.16, L]);
  }
  bal.push([STEG.dEnde - 0.05, 0, STEG.H + 0.08, STEG.B, 0.16, 0.1]);
  for(const d of [BOOT_D - 5, BOOT_D + 5]) bal.push([d, STEG.B / 2 - 0.3, STEG.H + 0.25, 0.24, 0.5, 0.24]);
  for(const d of [SUB_D - 28, SUB_D - 12, SUB_D + 10]) bal.push([d, -(STEG.B / 2 - 0.3), STEG.H + 0.25, 0.24, 0.5, 0.24]);   // alle vor dem Stegende
  const bi = new THREE.InstancedMesh(STEG_GEO.balken, STEG_MAT.dunkel, bal.length);
  bal.forEach(([d, q, y, sx, sy, sz], i) => setze(bi, i, d, q, y, sx, sy, sz));
  g.add(bi);
  // Schanze am Ende: Holzkeil (Oberseite wie die Planken, Seiten dunkel), Kante in 6 rot-weissen Feldern
  { const p = stegLokal(R, keilD0(), 0), k = new THREE.Group(); k.position.set(p.x, STEG.H, p.z); k.rotation.y = yaw;
    k.add(new THREE.Mesh(keilGeo(KEIL.L, KEIL.H, KEIL.B, 'oben'), STEG_MAT.planke), new THREE.Mesh(keilGeo(KEIL.L, KEIL.H, KEIL.B, 'seiten'), STEG_MAT.dunkel));
    for(let i = 0; i < 6; i++){ const f = new THREE.Mesh(new THREE.BoxGeometry(KEIL.B / 6, 0.1, 0.35), KEIL_MAT[i % 2]); const fx = -KEIL.B / 2 + (i + 0.5) * KEIL.B / 6; f.position.set(fx, KEIL.H + 0.03 - fx * Math.tan(KEIL.kipp), KEIL.L - 0.18); f.rotation.z = -KEIL.kipp; k.add(f); }
    g.add(k); }
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
  return g;
}
// Liegeplaetze an den Steg (die Engine fragt sie ueberall: Kulisse, Einsteigen, Startplatz)
harborBoatLocal = function(cx, cz){ const R = stegRahmen(cx, cz); if(!R) return null; const p = stegLokal(R, BOOT_D, BOOT_Q); return { x: p.x, z: p.z, rot: R.rot }; };
harborSubLocal = function(cx, cz){ const R = stegRahmen(cx, cz); if(!R) return null; const p = stegLokal(R, SUB_D, SUB_Q); return { x: p.x, z: p.z, rot: R.rot }; };
// Einsteigen: Boot nah an seiner Mitte, U-Boot nah am Rumpf (die Engine nahm 12 bzw. 55 m Radius – das U-Boot-Y kam sonst schon am Boot)
function amLiegeplatz(art){
  if(!eva || eva.rover || eva.boat || eva.jet || locale !== 'earth') return null;
  if(art === 'Boat' ? isWaterCraft() : isSub()) return null;
  const p = eva.group.position, s = stegBei(p.x, p.z);
  if(!s || !aufSteg(s, 0) || !stegGilt(s)) return null;
  // Einstiegszone = der Steg in voller Breite, so lang wie das Boot daneben (Wunsch 03.11.2026; vorher nur nahe der Bootsmitte)
  const mitte = art === 'Boat' ? BOOT_D : SUB_D, halb = art === 'Boat' ? BOOT_HALB_L : SUB_HALB;
  if(Math.abs(s.d - mitte) <= halb + SUB_ZONE) return { cx: s.R.cx, cz: s.R.cz };
  return null;
}
harborBoatNear = function(){ return amLiegeplatz('Boat'); };
harborSubNear = function(){ return amLiegeplatz('Sub'); };
// Das Kai-Boot lag mit dem Heck im Sand – jetzt schwimmt es am Steg: auf der Welle, nach Bug und Heck geneigt
updateHarborBoats = function(dt){
  if(locale !== 'earth') return;
  for(const [, isl] of islandCells){
    if(!isl) continue;
    const fb = isl.userData.harborBoat; if(!fb) continue;
    const wx = isl.position.x + fb.position.x, wz = isl.position.z + fb.position.z;
    const fx = -Math.sin(fb.rotation.y), fz = -Math.cos(fb.rotation.y);
    const bug = seaYAt(wx + fx * 6, wz + fz * 6, dt), heck = seaYAt(wx - fx * 6, wz - fz * 6, dt);
    fb.position.y = Math.max(bug, heck, seaYAt(wx, wz, dt)) - BOAT_DRAFT;
    fb.rotation.x = Math.atan2(bug - heck, 12) * 0.8;
  }
};
// In jede Insel bauen; das Hafen-Modell faellt weg (auch wenn es spaeter fertig laedt), seine Kollision auch
const buildIslandOrig = buildIsland;
buildIsland = function(cx, cz){
  harborTemplate = null; harborHeight = -100;
  const g = buildIslandOrig.apply(this, arguments);
  if(g){ const R = stegRahmen(cx, cz); if(R) g.add(baueSteg(R)); }
  return g;
};
// Gehen auf dem Steg: die Planken tragen, der Rand ist Grenze (nur zum Strand hin frei); vom Steg aus kein Schlauchboot
const evaSolidOrig = evaSolid, evaFootYOrig = evaFootY, isOpenWaterOrig = isOpenWater, evaEnterDinghyOrig = evaEnterDinghy;
evaSolid = function(x, z){
  if(locale === 'earth'){
    const s = stegBei(x, z);
    if(s && stegGilt(s)) return aufSteg(s, STEG.RAND) || s.d <= 0;
    if(s && eva && !eva.boat){ const e = stegBei(eva.group.position.x, eva.group.position.z); if(e && aufSteg(e, 0) && stegGilt(e) && e.d > 0) return false; }   // vom Steg nicht hinunter
    if(watGrund(x, z) !== null) return true;
  }
  return evaSolidOrig.apply(this, arguments);
};
evaFootY = function(x, z){
  if(locale === 'earth'){
    const s = stegBei(x, z); if(s && stegGilt(s)) return stegY(s.d) + keilH(s);   // + Schanze am Ende
    const w = watGrund(x, z); if(w !== null) return w;
  }
  return evaFootYOrig.apply(this, arguments);
};
// Planken: Boden; Boote und Schlauchboot prallen ab, nur wer schwimmt, kommt darunter durch
isOpenWater = function(x, z){
  if(locale === 'earth'){ const s = stegBei(x, z); if(s && s.d >= STEG.dSand && s.d <= STEG.dEnde + 0.6 && Math.abs(s.q) < STEG.B / 2 + 0.6 && (!eva || eva.boat || stegGilt(s))) return false; }
  return isOpenWaterOrig.apply(this, arguments);
};
evaEnterDinghy = function(x, z){
  if(eva && locale === 'earth'){ const s = stegBei(eva.group.position.x, eva.group.position.z); if(s && aufSteg(s, 0) && stegGilt(s) && s.d > 0) return; }
  if(watGrund(x, z) !== null) return;                           // in der Watzone steht man noch
  return evaEnterDinghyOrig.apply(this, arguments);
};
// Aussteigen am Steg: im Boot (oder aufgetaucht im U-Boot) am Liegeplatz – Y legt an, man steht auf dem Steg, das Fahrzeug liegt
// wieder als Kulisse an seinem Platz, das eigene Flugzeug wartet, wo es stand
function anlegePlatz(){
  if(eva || locale !== 'earth') return null;
  const art = isBoat() ? 'Boat' : isSub() ? 'Sub' : null; if(!art) return null;
  if(art === 'Sub' && !state.onGround) return null;
  if(Math.hypot(state.vel.x, state.vel.z) > 3) return null;
  // Anlegen geht ueberall laengs der Planken, auf beiden Seiten und an jedem Steg (Wunsch 03.11.2026; vorher nur am eigenen Liegeplatz):
  // die Bootsmitte hoechstens ANLEGE_LUFT m neben der Bordwand-Linie. Man steht dann auf dem Steg auf Hoehe des Boots, auf seiner Seite;
  // das Fahrzeug liegt danach wieder an seinem Liegeplatz (refreshIslands in anlegen).
  const s = stegBei(state.pos.x, state.pos.z); if(!s) return null;
  const halb = art === 'Boat' ? BOAT_HALF_W : SUB_HALF_W;
  if(Math.abs(s.q) > STEG.B / 2 + halb + ANLEGE_LUFT[art]) return null;
  if(s.d < STEG.dRampe1 + 1 || s.d > STEG.dEnde + 2) return null;    // nicht an der Rampe (dort ist es zu flach) und nicht vor dem Ende
  return { art, R: s.R, d: klemme(s.d, STEG.dRampe1 + 1, STEG.dEnde - 1), q: s.q >= 0 ? 1 : -1 };
}
const ANLEGE_LUFT = { Boat: 4, Sub: 8 };
function anlegen(A){
  const f = harborBoatFrom; harborBoatFrom = null;
  const model = f ? f.model : 'XWing', idx = Math.max(0, MODEL_NAMES.indexOf(model));
  currentModel = idx;
  document.getElementById('mdl').textContent = MODEL_NAMES[idx];
  buildModel(MODEL_NAMES[idx]);
  spec = PLANE_SPECS[MODEL_NAMES[idx]] || DEFAULT_SPEC;
  placeAtStart(MODEL_NAMES[idx]);
  if(f){ state.pos.set(f.x, f.y, f.z); state.quat.setFromEuler(new THREE.Euler(0, f.yaw, 0, 'YXZ')); }
  state.vel.set(0, 0, 0); state.throttle = 0; state.onGround = true;
  planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat);
  const g = makeAstronaut(), w = stegLokal(A.R, A.d, Math.sign(A.q) * (STEG.B / 2 - 0.8));
  const x = A.R.info.wx + w.x, z = A.R.info.wz + w.z, yaw = Math.atan2(A.R.rx, A.R.rz);   // Blick zum Strand
  g.position.set(x, stegY(A.d), z); g.rotation.y = yaw; scene.add(g);
  eva = { group: g, vy: 0, onGround: true, yaw, planeAt: state.pos.clone() };
  evaOrbit = 0; evaPitch = 0;
  kulisseTauschen(); jetSnapCam(); flashFade(0.6);
  showBig('\u{1F9D1}\u{200D}\u{1F680}'); bigTimer = 1.2;
}
// Einsteigen ins Feuerwehrboot / U-Boot am Steg: die Engine setzt einen hinein, macht das Fahrzeug aber nicht sichtbar. Kam man vom
// Platzhalter (noch kein Flugzeug genommen), war planeGroup versteckt – das Boot blieb unsichtbar und mit ihm der Schubbalken (die
// Engine zeigt ihn nur bei sichtbarem Fahrzeug).
for(const n of ['evaBoardHarborBoat', 'evaBoardHarborSub']){
  const orig = window[n];
  window[n] = function(){ const r = orig.apply(this, arguments); if(!eva && isWaterCraft()) planeGroup.visible = true; return r; };
}
// U-Boot (Wunsch 03.11.2026): ein- und aussteigen nur am Steg. Auf offener See setzte Y einen ins Schlauchboot neben dem Rumpf –
// zurueck ins U-Boot kam man frueher, indem man mit ihm an den Rumpf fuhr; das gibt es nicht mehr, man saesse dort fest.
evaExitToDinghy = function(){};
// B im U-Boot: das Sonar pingt immer. Die Engine pingte nur getaucht und zeigte aufgetaucht ein Pfeil-Symbol ("erst abtauchen"),
// das jetzt wegfaellt (Abschnitt 13) – B taete dort scheinbar nichts. Die Sonar-Karte auf dem Radar (updatePeriscope) bleibt getaucht.
const buttonBSub = buttonB;
buttonB = function(){
  if(!eva && isSub() && locale === 'earth' && uwCamBlend <= 0.6){ sonarPing(); return; }
  return buttonBSub.apply(this, arguments);
};
const buttonYOrig = buttonY;
buttonY = function(){
  const A = anlegePlatz();
  if(A){ anlegen(A); return; }
  return buttonYOrig.apply(this, arguments);
};

// ============================================================================================================================
// 5. Gelbes Y ueber dem, worin man einsteigen kann (bzw. am Liegeplatz zum Aussteigen) – wie in den Spielen
// ============================================================================================================================
function yZeichen(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(64, 68, 56, 0, 7); x.fill();
  x.fillStyle = '#f5c518'; x.beginPath(); x.arc(64, 62, 54, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#1a1a1a'; x.font = 'bold 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', 64, 66);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false }));
  sp.renderOrder = 999; sp.visible = false; scene.add(sp); return sp;
}
const _yp = new THREE.Vector3();
function yZiel(){
  if(locale !== 'earth') return null;
  if(FS.yZusatz){ const z = FS.yZusatz(); if(z) return _yp.copy(z); if(z === false) return null; }   // fgr.js: Schlauchboot, Schwimmen
  if(!eva){ const A = anlegePlatz(); if(A) return _yp.set(state.pos.x, state.pos.y + (A.art === 'Sub' ? 14 : 7), state.pos.z); return null; }
  if(eva.boat || eva.jet || eva.rover) return null;
  const pn = parkPlaneNear(); if(pn) return _yp.set(pn.x, ISLAND_Y + 7, pn.z);
  if(evaCanBoard()) return _yp.set(eva.planeAt.x, eva.planeAt.y + 7, eva.planeAt.z);
  // Feuerwehrboot und U-Boot: das Y neben der Figur, zur Seite des Boots, auf Kopfhoehe (Screenshot 03.11.2026: ueber dem U-Boot hing es
  // 13 m hoch und 11 m seitlich – ausserhalb des Bildes; ueber dem Feuerwehrboot 7 m hoch)
  const hb = harborBoatNear(), hs = hb ? null : harborSubNear();
  if(hb || hs){ const p = eva.group.position, s = stegBei(p.x, p.z), w = stegLokal(s.R, s.d, (hb ? 1 : -1) * (STEG.B / 2 + 0.6));
    return _yp.set(s.R.info.wx + w.x, p.y + 2.4, s.R.info.wz + w.z); }
  return null;
}
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
function updateY(dt){
  if(!FS.y) FS.y = yZeichen();
  const z = yZiel();
  FS.y.visible = !!z;
  if(!z) return;
  FS.yT = (FS.yT || 0) + dt;
  FS.y.position.set(z.x, z.y + Math.sin(FS.yT * 3) * 0.2, z.z);
  FS.y.scale.setScalar(Math.max(1.4, camera.position.distanceTo(FS.y.position) * 0.045));
}

// ============================================================================================================================
// 6. Watzone: die ersten WAT_W m hinter der Sandkante steht der Astronaut im flachen Wasser (wie Joshi und Samu)
// ============================================================================================================================
const WAT_W = 6, WAT_TIEF = 0.6;
function watAbstand(x, z){
  let rand = Infinity; const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const i = islandInfo(pcx + dx, pcz + dz); if(i) rand = Math.min(rand, Math.hypot(x - i.wx, z - i.wz) - i.radius * BEACH_FACTOR); }
  if(rand > WAT_W + 1) return Infinity;
  if(rand <= 0) return 0;
  if(isOnCarrier(x, z)) return Infinity;
  return rand <= WAT_W ? Math.max(0.01, rand) : Infinity;
}
function watGrund(x, z){ if(locale !== 'earth') return null; const d = watAbstand(x, z); if(d === 0 || d === Infinity) return null; return Math.max(seabedY(x, z), seaYAt(x, z) - WAT_TIEF * (d / WAT_W)); }
FS.watGrund = watGrund;

// ============================================================================================================================
// 7. Grenzen in echter Groesse: geparkte Flugzeuge, das abgestellte eigene, Boot und U-Boot am Steg
// ============================================================================================================================
// Jedes Teil (Mesh) ist ein Quader in seiner eigenen Lage (Geometrie-Box, mit dem Mesh gedreht und skaliert) – so laeuft man unter
// einem hohen Fluegel durch, aber nicht durch Rumpf, Fahrwerk oder tiefe Fluegel. Animierte Modelle (Skinned Mesh, X-Wing) als ein
// Quader aus den echten Punkten der aktuellen Haltung (orcaPunkte der Engine). Nur fuer den Astronauten (updateEva prueft jeden
// Schritt mit hitsBuilding); wer schon drinsteckt, darf jeden Schritt (nie verhaken).
// Raster statt Quader (Live-Wunsch 31.12.2026: "die Grenzen der Flugzeuge besser an die echten Flugzeuge anpassen" – vorher war ein Teil
// wie der ganze A380-Rumpf samt Fluegeln EIN Quader, 24 x 27 m, und sperrte die Luft zwischen Fluegel und Leitwerk): die Oberflaeche jedes
// Teils wird abgetastet (Dreiecke, alle ~0,35 m; Skinned Mesh: die Punkte der aktuellen Haltung, orcaPunkte) und in Saeulen von VOX m
// einsortiert; je Saeule gilt tiefster bis hoechster Punkt als fest (der Rumpf ist innen voll), dazu ein Feld Rand ringsum.
// Unter einem hohen Fluegel bleibt man frei (dort ist die Saeule nur der Fluegel), Rumpf, Fahrwerk und tiefe Fluegel sind hart.
const FIG_R = 0.3, FIG_H = 1.8, VOX = 0.5;
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _bb = new THREE.Box3(), _vxM = new THREE.Matrix4();
const _voxCache = new Map();
const _sk = (ix, iz) => (ix + 20000) * 40000 + (iz + 20000);
function teileVon(obj){
  if(obj.userData.fsTeile) return obj.userData.fsTeile;
  obj.updateMatrixWorld(true);
  const s = Math.max(1e-6, obj.matrixWorld.getMaxScaleOnAxis()), vl = VOX / s;
  let skin = false, key = ''; obj.traverse(o => { if(o.isSkinnedMesh) skin = true; if(o.isMesh && o.geometry) key += o.geometry.uuid + (o.visible ? ';' : '-;'); });
  key += vl.toFixed(5);
  let R = _voxCache.get(key);
  if(!R){
    _inv.copy(obj.matrixWorld).invert();
    const roh = new Map();                                   // Saeule -> [ymin, ymax] (lokal)
    const rein = (p) => { const k = _sk(Math.floor(p.x / vl), Math.floor(p.z / vl)), r = roh.get(k);
      if(r){ if(p.y < r[0]) r[0] = p.y; if(p.y > r[1]) r[1] = p.y; } else roh.set(k, [p.y, p.y]); };
    if(skin){ for(const p of orcaPunkte(obj)) rein(_v.copy(p).applyMatrix4(_inv)); }
    else {
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), schritt = 0.35 / s;
      obj.traverse(o => {
        if(!o.isMesh || !o.geometry || !o.visible) return;
        const m = o.material; if(m && m.transparent && m.depthWrite === false) return;   // Schatten, Glanz, Effekte
        _vxM.multiplyMatrices(_inv, o.matrixWorld);
        const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
        for(let i = 0; i + 2 < n; i += 3){
          a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(_vxM);
          b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(_vxM);
          c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(_vxM);
          const k = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / schritt));
          for(let u = 0; u <= k; u++) for(let w = 0; w <= k - u; w++){
            const fu = k ? u / k : 0, fw = k ? w / k : 0;
            rein(p.copy(a).multiplyScalar(1 - fu - fw).addScaledVector(b, fu).addScaledVector(c, fw));
          }
        }
      });
    }
    // Rand: jede Saeule nimmt die Spanne ihrer Nachbarn mit auf (ein Feld ringsum)
    const S = new Map();
    for(const [k, r] of roh){ const ix = Math.floor(k / 40000) - 20000, iz = k % 40000 - 20000;
      for(let dx = -1; dx <= 1; dx++) for(let dz = -1; dz <= 1; dz++){ const kk = _sk(ix + dx, iz + dz), q = S.get(kk);
        if(q){ if(r[0] < q[0]) q[0] = r[0]; if(r[1] > q[1]) q[1] = r[1]; } else S.set(kk, [r[0], r[1]]); } }
    R = { S, vl }; _voxCache.set(key, R);
  }
  // Mittelpunkt und Radius des ganzen Objekts fuer die schnelle Vorpruefung – je Modell einmal (setFromObject geht ueber alle Ecken), + 2 m
  // Rand, weil die Huelle eines gedrehten Exemplars etwas anders liegt
  if(!R.mitte){ _bb.setFromObject(obj); const c = _bb.getCenter(new THREE.Vector3()); R.mitte = obj.worldToLocal(c.clone()); R.r = _bb.getSize(_v).length() / 2 + 3; }
  obj.userData.fsTeile = R; obj.userData.fsMitte = R.mitte; obj.userData.fsR = R.r;
  return R;
}
function grenzObjekte(){
  const L = [];
  for(const [, isl] of islandCells){
    if(!isl) continue;
    if(isl.userData.parked) for(const p of isl.userData.parked) L.push(p);
    if(isl.userData.harborBoat) L.push(isl.userData.harborBoat);
    if(isl.userData.harborSub) L.push(isl.userData.harborSub);
  }
  if(eva && !istPlatzhalter() && planeGroup.visible) L.push(planeGroup);
  return L;
}
// Steckt eine Saeule (Fuss fy, Hoehe FIG_H) bei (x, z) im Raster? > 0 = steckt; grobe Tiefe (Zahl der Hoehen darin) – vergleichbar
// mit der Lage davor: hinaus oder seitlich (nicht tiefer) darf man immer
const _c = new THREE.Vector3();
// Ruckel-Messung 01.01.2027 nachts: der erste Schritt zu Fuss hing 850 ms – teileVon tastete jeden geparkten Flieger und jedes Hafenboot auf
// allen 49 Inselzellen ab, auch kilometerweit weg, und nach jedem refreshIslands wieder. Jetzt nur, was naeher als GRENZ_NAH ist (Flos Idee).
const GRENZ_NAH = 120;
function steckt(x, fy, z, L){
  let tief = 0;
  for(const o of L){
    if(!o.parent) continue;
    if(!o.userData.fsTeile){ o.getWorldPosition(_c); if(Math.hypot(x - _c.x, z - _c.z) > GRENZ_NAH) continue; }
    const R = teileVon(o);
    _c.copy(o.userData.fsMitte); o.localToWorld(_c);
    if(Math.hypot(x - _c.x, z - _c.z) > o.userData.fsR + FIG_R) continue;
    o.updateWorldMatrix(true, false); _inv.copy(o.matrixWorld).invert();
    const s = Math.max(1e-6, o.matrixWorld.getMaxScaleOnAxis()), rand = R.vl * 0.5;
    for(let h = 0.25; h <= FIG_H; h += 0.5){
      _v.set(x, fy + h, z).applyMatrix4(_inv);
      const q = R.S.get(_sk(Math.floor(_v.x / R.vl), Math.floor(_v.z / R.vl)));
      if(q && _v.y >= q[0] - rand && _v.y <= q[1] + rand) tief += VOX * 0.5;            // je Hoehe, die drinsteckt (mehr = tiefer)
    }
  }
  return tief;
}
FS.steckt = (x, z) => steckt(x, evaFootY(x, z), z, grenzObjekte());
// ---- Grenzen im Wasser (Wunsch 03.11.2026: "haben die Boote und der Steg auch die korrekten harten Objektgrenzen?") ---------------
// Bisher galten die Teile nur zu Fuss. Jetzt auch fuer den Schwimmer (fgr.js fragt FS.schwimmSperre) und fuer Schlauchboot, Feuerwehr-
// boot und U-Boot gegen die Boote am Steg (Feuerwehrboot, U-Boot, Schlauchboot) – jeweils dieselben Teile in echter Groesse (teileVon).
// Wer schon drinsteckt, darf sich herausbewegen (nie verhaken). Der Steg selbst ist fuer Boote schon zu (isOpenWater), der Schwimmer
// schwimmt unter den Planken durch, aber nicht durch die Pfaehle (alle 3 m an beiden Kanten, Radius 0,17 m).
function wasserGrenzen(){
  const L = [];
  for(const [, isl] of islandCells){
    if(!isl) continue;
    if(isl.userData.harborBoat) L.push(isl.userData.harborBoat);
    if(isl.userData.harborSub) L.push(isl.userData.harborSub);
    if(isl.userData.stegDinghy && isl.userData.stegDinghy.visible) L.push(isl.userData.stegDinghy);
  }
  return L;
}
function stegPfahl(x, z, r){
  const s = stegBei(x, z); if(!s || s.d < STEG.dRampe1 - 1.5 || s.d > STEG.dEnde + 0.5) return false;
  const k = Math.max(0, Math.round((s.d - (STEG.dRampe1 - 1)) / 3)), dp = Math.min(STEG.dEnde - 0.15, STEG.dRampe1 - 1 + k * 3);
  for(const sg of [-1, 1]) if(Math.hypot(s.d - dp, s.q - sg * (STEG.B / 2 - 0.05)) < 0.17 + r) return true;
  return false;
}
// Steckt ein Fahrzeug (Punkte laengs und quer, mehrere Hoehen) in einem der Teile? Gibt die groesste Eindringtiefe.
function rumpfTief(x, z, yaw, halbL, halbB, hoehen, L){
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
  let t = 0;
  const n = Math.max(2, Math.ceil(halbL / 2));
  for(let i = -n; i <= n; i++){ const s = halbL * i / n;
    for(const q of (Math.abs(i) === n ? [0] : [-halbB, 0, halbB])){
      const px = x + fx * s + rx * q, pz = z + fz * s + rz * q;
      for(const fy of hoehen) t += steckt(px, fy, pz, L); } }
  return t;
}
FS.schwimmSperre = function(p, nx, nz){
  if(locale !== 'earth') return false;
  if(stegPfahl(nx, nz, FIG_R) && !stegPfahl(p.x, p.z, FIG_R)) return true;
  const L = wasserGrenzen(); if(!L.length) return false;
  const neu = steckt(nx, p.y - 0.4, nz, L); if(neu <= 0) return false;
  return neu > steckt(p.x, p.y - 0.4, p.z, L) + 1e-4;
};
// Schlauchboot (eva.boat): nach dem Fahrschritt der Engine zurueck, wenn es in ein Boot am Steg fahren wuerde
const updateDinghyGrenze = updateDinghy;
updateDinghy = function(dt){
  const b = eva && eva.boat; if(!b || locale !== 'earth') return updateDinghyGrenze.apply(this, arguments);
  const x0 = b.position.x, z0 = b.position.z;
  const r = updateDinghyGrenze.apply(this, arguments);
  if(!eva || eva.boat !== b) return r;                                // ausgestiegen
  const L = wasserGrenzen().filter(o => o !== b); if(!L.length) return r;
  const y = seaYAt(b.position.x, b.position.z) - 0.6, hoehen = [y];
  const neu = rumpfTief(b.position.x, b.position.z, eva.yaw, 2.1, 1.2, hoehen, L);
  if(neu > 0 && neu > rumpfTief(x0, z0, eva.yaw, 2.1, 1.2, hoehen, L) + 1e-4){
    b.position.x = x0; b.position.z = z0; if(eva.boatVel){ eva.boatVel.x = 0; eva.boatVel.z = 0; }
    eva.group.position.x = x0; eva.group.position.z = z0;
  }
  return r;
};
// Feuerwehrboot und U-Boot (man sitzt drin): ebenso gegen die Boote am Steg. Das U-Boot getaucht nur, wo der Rumpf wirklich ist
// (drei Hoehen vom Kiel bis zur Wasserlinie: unter dem Feuerwehrboot faehrt es getaucht hindurch, am U-Boot-Rumpf nicht).
const stepPhysicsGrenze = stepPhysics;
stepPhysics = function(dt){
  if(eva || locale !== 'earth' || !isWaterCraft()) return stepPhysicsGrenze.apply(this, arguments);
  const x0 = state.pos.x, z0 = state.pos.z;
  const r = stepPhysicsGrenze.apply(this, arguments);
  if(eva || !isWaterCraft()) return r;
  const L = wasserGrenzen(); if(!L.length) return r;
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat), yaw = Math.atan2(-f.x, -f.z), sub = isSub(), y = state.pos.y;
  const halbL = sub ? 41 : 8, halbB = sub ? 5 : 2.2, hoehen = sub ? [y - 9.5, y - 5, y - 1] : [y - 1];
  const neu = rumpfTief(state.pos.x, state.pos.z, yaw, halbL, halbB, hoehen, L);
  if(neu > 0 && neu > rumpfTief(x0, z0, yaw, halbL, halbB, hoehen, L) + 1e-4){
    state.pos.x = x0; state.pos.z = z0; state.vel.x = 0; state.vel.z = 0;
    planeGroup.position.x = x0; planeGroup.position.z = z0;
  }
  return r;
};
const updateEvaOrig = updateEva;
updateEva = function(){
  FS.schritt = eva && !eva.boat && !eva.jet ? { L: grenzObjekte(), jetzt: null } : null;
  try { return updateEvaOrig.apply(this, arguments); } finally { FS.schritt = null; }
};
const hitsBuildingOrig = hitsBuilding;
hitsBuilding = function(x, y, z){
  if(hitsBuildingOrig.apply(this, arguments)) return true;
  const S = FS.schritt;
  if(!S || !eva || !S.L.length) return false;
  const p = eva.group.position;
  if(S.jetzt === null) S.jetzt = steckt(p.x, p.y, p.z, S.L);
  const neu = steckt(x, y - 1, z, S.L);
  return neu > 0 && neu > S.jetzt + 1e-4;                     // steckt er schon, darf er hinaus oder seitlich (nie verhaken)
};

// ============================================================================================================================
// 8. Warp: Bewegungsstreifen statt Ring (Trip to Japan, story.js)
// ============================================================================================================================
// Ab Warp 1 rasen Lichtstreifen von vorn an der Kamera vorbei; mit dem Warpfaktor (1 -> 10) wachsen linear Zahl, Laenge, Tempo und
// Helligkeit, und sie ruecken naeher an die Flugachse. Ausgerichtet erst, wenn die Kamera fuer dieses Bild steht (sonst lag die
// Mitte bei Warp-Tempo eine Flieger-Hoehe ueber dem X-Wing).
const WS_N = 420, WS_TIEFE = 1400, WS_R_MAX = 520, WS_R_MIN = 70, WS_V_MIN = 400, WS_V_MAX = 5200, WS_L_MIN = 30, WS_L_MAX = 420;
const ws = { mesh: null, mat: null, z: null, a: null, r: null, dt: 0 };
const _wsM = new THREE.Matrix4(), _wsQ = new THREE.Quaternion(), _wsP = new THREE.Vector3(), _wsS = new THREE.Vector3(),
      _wsF = new THREE.Vector3(), _wsU = new THREE.Vector3(), _wsR = new THREE.Vector3(), _wsX = new THREE.Vector3(1, 0, 0);
function wsNeu(i){ ws.a[i] = Math.random() * Math.PI * 2; ws.r[i] = 0.25 + Math.random() * 0.75; }
function wsEnsure(){
  if(ws.mesh) return;
  ws.mat = new THREE.MeshBasicMaterial({ map: makeCometTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  ws.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), ws.mat, WS_N);
  ws.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ws.mesh.frustumCulled = false; ws.mesh.renderOrder = 996;
  ws.z = new Float32Array(WS_N); ws.a = new Float32Array(WS_N); ws.r = new Float32Array(WS_N);
  for(let i = 0; i < WS_N; i++){ ws.z[i] = Math.random() * WS_TIEFE; wsNeu(i); }
  scene.add(ws.mesh);
}
function updateWarpStreifen(dt){
  if(warpRing) warpRing.visible = false;
  const warp = locale === 'space' ? state.vel.length() / SPACE_C : 0;
  const k = Math.max(0, Math.min(1, (warp - 1) / (WARP_MAX - 1)));
  if(warp < 1){ if(ws.mesh) ws.mesh.visible = false; return; }
  wsEnsure(); ws.mesh.visible = true;
  const n = Math.round(WS_N * (0.12 + 0.88 * k)), R = WS_R_MAX + (WS_R_MIN - WS_R_MAX) * k, v = WS_V_MIN + (WS_V_MAX - WS_V_MIN) * k, L = WS_L_MIN + (WS_L_MAX - WS_L_MIN) * k;
  ws.mat.opacity = 0.35 + 0.6 * k;
  _wsF.copy(state.pos).sub(camera.position);
  if(_wsF.lengthSq() < 1) _wsF.set(0, 0, -1).applyQuaternion(state.quat); else _wsF.normalize();
  _wsU.set(0, 1, 0).applyQuaternion(state.quat); _wsR.crossVectors(_wsF, _wsU).normalize(); _wsU.crossVectors(_wsR, _wsF).normalize();
  _wsQ.setFromUnitVectors(_wsX, _wsF); _wsS.set(L, 1.1 + 1.4 * k, 1);
  const c = camera.position;
  for(let i = 0; i < WS_N; i++){
    if(i >= n){ _wsM.makeScale(0, 0, 0); ws.mesh.setMatrixAt(i, _wsM); continue; }
    ws.z[i] -= v * dt; if(ws.z[i] < -L){ ws.z[i] += WS_TIEFE + L; wsNeu(i); }
    const rr = R * ws.r[i], a = ws.a[i];
    _wsP.copy(c).addScaledVector(_wsF, ws.z[i]).addScaledVector(_wsR, Math.cos(a) * rr).addScaledVector(_wsU, Math.sin(a) * rr);
    ws.mesh.setMatrixAt(i, _wsM.compose(_wsP, _wsQ, _wsS));
  }
  ws.mesh.instanceMatrix.needsUpdate = true;
}
const updateWarpOrig = updateWarp;
updateWarp = function(dt){ const r = updateWarpOrig.apply(this, arguments); ws.dt += (dt || 0); return r; };

// ============================================================================================================================
// 9. Kurvenlage der Boote und des U-Boots nach der echten Drehrate (Trip to Japan, story.js neigenWieDrehrate)
// ============================================================================================================================
// Die Engine neigt nach dem Ruderausschlag (auch im Stand voll). Hier: aus Drehrate mal Fahrtanteil (Fliehkraft), zur Kurveninnenseite.
const U_ROLL_MAX = 0.26, U_ROLL_PRO = 0.55, B_ROLL_MAX = 0.16, B_ROLL_PRO = 0.16, ROLL_FOLGT = 2.2, NEIG_FAHRT_VOLL = 0.6;
function neigenWieDrehrate(name, max, pro){
  const orig = window[name];
  let yawVor = null, roll = 0;
  const _eu = new THREE.Euler();
  window[name] = function(dt){
    const r = orig.apply(this, arguments);
    _eu.setFromQuaternion(state.quat, 'YXZ');
    if(yawVor === null || dt <= 0){ yawVor = _eu.y; return r; }
    let dy = _eu.y - yawVor; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yawVor = _eu.y;
    const fahrt = Math.min(1, Math.hypot(state.vel.x, state.vel.z) / Math.max(1, spec.vMax || 1));
    const ziel = Math.max(-max, Math.min(max, dy / dt * pro * fahrt / NEIG_FAHRT_VOLL));
    roll += (ziel - roll) * Math.min(1, ROLL_FOLGT * dt);
    state.quat.setFromEuler(_eu.set(_eu.x, _eu.y, roll, 'YXZ'));
    return r;
  };
}
neigenWieDrehrate('stepSub', U_ROLL_MAX, U_ROLL_PRO);
neigenWieDrehrate('stepBoat', B_ROLL_MAX, B_ROLL_PRO);

// ============================================================================================================================
// 10. Strandleben (Forellen, Seeloewen, Robben, Rochen) wie in den Spielen
// ============================================================================================================================
strandleben.an = true;

// ============================================================================================================================
// 11. Moewen an jeder Insel: kreisende ueber Strand und Steg, sitzende am Strand, die auffliegen (Trip to Japan tiere.js)
// ============================================================================================================================
// Ring-Billed Gull – sitzend ("Head Turn") und in Flight (Oregon State University Ecampus, CC-BY-4.0), Datei moewe_glb.js aus Spiel_SFG.
// Jedes Tier ist ein eigener Klon (cloneSkinned der Engine) mit eigenem Mixer und Zeitversatz; sie haengen in der Inselgruppe und
// verschwinden mit ihr. Kommt der Astronaut einer sitzenden zu nahe, fliegt sie auf, zieht einen Bogen und landet wieder auf ihrem Platz.
const vorlagen = {};
function vorlage(name, daten, mass, achse, fertig){
  const v = vorlagen[name];
  if(v){ if(v.tpl) fertig(v); else v.warten.push(fertig); return; }
  const neu = vorlagen[name] = { tpl: null, clips: [], warten: [fertig] };
  if(!daten || !THREE.GLTFLoader) return;
  const bin = atob(daten.split(',')[1]), bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (g) => {
    const obj = g.scene;
    obj.traverse(o => { if(o.isMesh){ o.frustumCulled = false; o.castShadow = false; } });
    const clip = g.animations[0], mx = new THREE.AnimationMixer(obj); if(clip) mx.clipAction(clip).play(); mx.update(0.01);
    obj.updateMatrixWorld(true);
    const bb = new THREE.Box3(), p = new THREE.Vector3();
    obj.traverse(m => { if(!m.isSkinnedMesh) return; const n = m.geometry.attributes.position.count;
      for(let i = 0; i < n; i += 3){ m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); bb.expandByPoint(p); } });
    if(bb.isEmpty()) bb.setFromObject(obj);
    const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = mass / (achse === 'x' ? sz.x : sz.z);
    obj.scale.multiplyScalar(k); obj.position.set(-c.x * k, -bb.min.y * k, -c.z * k);
    mx.stopAllAction(); mx.uncacheRoot(obj);
    const tpl = new THREE.Group(); tpl.add(obj);
    neu.tpl = tpl; neu.clips = g.animations; neu.clip = clip;
    for(const f of neu.warten) f(neu); neu.warten.length = 0;
  }, (e) => console.warn('Moewe', e));
}
function tierNeu(v, w, rnd){
  const k = cloneSkinned(v.tpl); k.userData.deko = true; w.add(k);
  let mixer = null; if(v.clip){ mixer = new THREE.AnimationMixer(k); mixer.clipAction(v.clip).play(); mixer.setTime(rnd() * v.clip.duration); mixer.timeScale = 0.8 + rnd() * 0.4; }
  return { k, mixer };
}
const zufall = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const MOEWE_FLUG_B = 1.6, SITZ_L = 0.7, SCHEU_R = 3.5, MOEWE_BOGEN_H = 9, MOEWE_SICHT = 500, MOEWE_ANIM = 180, MOEWEN_MAX = 200, SITZ_MAX = 400;   // nur noch Sicherheitsgrenzen (gebaut wird nach Naehe, moewenOffenSchritt)
const kreiser = new Set(), sitzer = new Set();
FS.moewen = { kreiser, sitzer };
// Erst setzen, wenn die Insel wirklich in islandCells steht (Wunsch 03.11.2026: "ich sehe keine Moewen"): vorher brach das Setzen ab,
// sobald unter dem Schluessel noch eine ANDERE Insel stand – das ist bei refreshIslands immer so (die alte steht noch drin, waehrend die
// neue gebaut wird), und refreshIslands laeuft schon beim Start (fsStart) und bei jedem Ein- und Umsteigen. Die alten Moewen raeumte
// updateMoewen danach ab, neue kamen nie. Jetzt wartet die Insel in moewenOffen, bis sie eingetragen ist (oder verworfen wurde).
// Nach Naehe statt nach Reihenfolge (Wunsch 03.11.2026: "am Strand nie welche", "nach dem Weltall keine mehr"): vorher bekamen die
// zuerst gebauten Inseln die Moewen, bis MOEWEN_MAX / SITZ_MAX voll waren – alle 49 gebauten Inseln zaehlten mit, auch die fernen. Die
// Grenze war nach wenigen Inseln erreicht, und wo man gerade war, blieb nichts uebrig (nach der Rueckkehr aus dem All, beim Weiter-
// fliegen; sitzende bis 25 je Insel -> nach ~4 Inseln voll). Jetzt bekommt eine Insel ihre Moewen, sobald man ihrem Rand naeher als
// MOEWE_AN m kommt (hoechstens eine Insel je Bild), und gibt sie ab MOEWE_AUS m wieder ab. Gleicher Zufall je Zelle: dieselben Plaetze.
const moewenInseln = new Map();                                    // Zelle -> { g, cx, cz, an }
// Nur die Insel, auf der man ist, und die naechsten Nachbarn (Wunsch 03.11.2026): Inseln liegen 850 m auseinander (Radius ab 170 m),
// ihre Raender also rund 300..500 m – mit 250 m hat man die eigene sicher, die naechste meist; abgegeben ab 450 m.
const MOEWE_AN = 250, MOEWE_AUS = 450;
function inselMoewenAn(g, cx, cz){ moewenInseln.set(cx + ',' + cz, { g, cx, cz, an: false }); }
// Fehlersuche (03.11.2026, in der Browser-Konsole: FS_NEU.moewenInfo()): Vorlagen geladen? Wie viele Moewen gibt es, wie viele sind
// sichtbar, wo ist die naechste, und hat die Insel, auf der man steht, ihre Moewen bekommen?
FS.moewenInfo = function(){
  const cp = camera.position, nah = (S) => { let best = null;
    for(const o of S){ const p = o.k.getWorldPosition(new THREE.Vector3()), d = Math.hypot(p.x - cp.x, p.z - cp.z);
      if(!best || d < best.d) best = { d: Math.round(d), y: +p.y.toFixed(1), sichtbar: o.k.visible, imSzene: !!o.k.parent && !!o.insel.parent, skala: +o.k.getWorldScale(new THREE.Vector3()).x.toFixed(3) }; }
    return best; };
  const P = eva ? eva.group.position : state.pos, cx = Math.round(P.x / CELL), cz = Math.round(P.z / CELL), hier = moewenInseln.get(cx + ',' + cz);
  return { ort: locale, vorlagen: Object.fromEntries(Object.entries(vorlagen).map(([n, v]) => [n, v.tpl ? 'geladen' : 'laedt/fehlt (' + v.warten.length + ' warten)'])),
    fliegend: kreiser.size, sitzend: sitzer.size, inselnMitMoewen: [...moewenInseln.values()].filter(e => e.an).length, inselnBekannt: moewenInseln.size,
    dieseInsel: hier ? { an: hier.an, eingetragen: islandCells.get(cx + ',' + cz) === hier.g } : (islandInfo(cx, cz) ? 'nicht in moewenInseln' : 'keine Insel hier'),
    naechsteFliegende: nah(kreiser), naechsteSitzende: nah(sitzer) };
};
function moewenAbbauen(g){
  for(const o of kreiser) if(o.insel === g){ if(o.k.parent) o.k.parent.remove(o.k); kreiser.delete(o); }
  for(const o of sitzer) if(o.insel === g){ if(o.k.parent) o.k.parent.remove(o.k); if(o.flieg && o.flieg.k.parent) o.flieg.k.parent.remove(o.flieg.k); sitzer.delete(o); }
}
function moewenOffenSchritt(){
  if(locale !== 'earth') return;
  const cp = camera.position; let gebaut = 0;
  for(const [key, e] of moewenInseln){
    if(islandCells.get(key) !== e.g){ moewenInseln.delete(key); continue; }   // verworfen (die Tiere raeumt updateMoewen ab)
    const info = islandInfo(e.cx, e.cz), d = Math.hypot(e.g.position.x - cp.x, e.g.position.z - cp.z) - (info ? info.radius : 0);
    if(!e.an && d < MOEWE_AN && gebaut < 1){ e.an = true; gebaut++; inselMoewenBauen(e.g, e.cx, e.cz); }
    else if(e.an && d > MOEWE_AUS){ e.an = false; moewenAbbauen(e.g); }
  }
}
function inselMoewenBauen(g, cx, cz){
  const info = islandInfo(cx, cz); if(!info || !window.MOEWE_FLUG_GLB) return;
  const key = cx + ',' + cz, rnd = zufall(1009 + Math.abs((cx * 73856093) ^ (cz * 19349663)) % 100000);
  vorlage('flug', window.MOEWE_FLUG_GLB, MOEWE_FLUG_B, 'x', (v) => {
    if(islandCells.get(key) !== g) return;                          // Insel inzwischen verworfen
    // mehr und ueber der ganzen Insel verteilt (Wunsch 03.11.2026: vorher 3..5, alle nahe der Inselmitte): 7..10, die Kreise liegen
    // ueber Wiese und Strand bis an den Rand, ein Schwarm kreist immer ueber dem Steg
    const n = 7 + Math.floor(rnd() * 4), dreh = rnd() < 0.5 ? 1 : -1, RS = stegRahmen(cx, cz);
    for(let i = 0; i < n && kreiser.size < MOEWEN_MAX; i++){
      const o = tierNeu(v, g, rnd), a0 = rnd() * Math.PI * 2, rr = info.radius * (0.2 + rnd() * 0.85);
      const stegKreis = RS && i < 3, sx = stegKreis ? stegLokal(RS, 20 + i * 15, 0) : null;
      o.kreis = { x: stegKreis ? sx.x : Math.cos(a0) * rr, z: stegKreis ? sx.z : Math.sin(a0) * rr, r: 18 + rnd() * 40, y: 10 + rnd() * 20, w: dreh * (7 + rnd() * 3) / 40, a: rnd() * Math.PI * 2, hub: 1 + rnd() * 2, t: rnd() * 10 };
      o.insel = g; o.zelle = key; kreiser.add(o);
    }
  });
  if(!window.MOEWE_SITZ_GLB) return;
  vorlage('sitz', window.MOEWE_SITZ_GLB, SITZ_L, 'z', (v) => {
    if(islandCells.get(key) !== g) return;                          // Insel inzwischen verworfen
    const R = stegRahmen(cx, cz), stegWinkel = R ? Math.atan2(R.rz, R.rx) : 99;
    // mehr Gruppen rund um den Strand (Wunsch 03.11.2026: vorher 2..4 an zufaelligen Stellen – auf 1..2 km Strand sah man kaum eine):
    // 7..10, gleichmaessig verteilt (mit etwas Zufall), die erste immer links neben dem Steg
    const gruppen = 7 + Math.floor(rnd() * 4);
    for(let gi = 0; gi < gruppen; gi++){
      let a = gi === 0 && R ? stegWinkel + 0.2 : stegWinkel + (gi / gruppen) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
      if(!R) a = (gi / gruppen) * Math.PI * 2 + rnd() * 0.5;
      if(Math.abs(Math.atan2(Math.sin(a - stegWinkel), Math.cos(a - stegWinkel))) < 0.12) a += 0.3;   // nicht auf dem Steg
      const blick = a + Math.PI + (rnd() - 0.5);                  // meist aufs Land hin (Kopf +Z)
      const n = 3 + Math.floor(rnd() * 3);
      for(let i = 0; i < n && sitzer.size < SITZ_MAX; i++){
        const r = info.radius * (1.03 + rnd() * 0.07), aa = a + (rnd() - 0.5) * 6 / info.radius;
        const x = Math.cos(aa) * r + (rnd() - 0.5) * 2, z = Math.sin(aa) * r + (rnd() - 0.5) * 2;
        if(isOnRunway(info.wx + x, info.wz + z)) continue;
        const o = tierNeu(v, g, rnd);
        o.platz = { x, y: ISLAND_Y, z }; o.k.position.set(x, ISLAND_Y, z);
        o.k.rotation.y = blick + (rnd() - 0.5) * 2; o.k.scale.multiplyScalar(0.9 + rnd() * 0.2);
        o.insel = g; o.zelle = key; sitzer.add(o);
      }
    }
  });
  vorlage('flug', window.MOEWE_FLUG_GLB, MOEWE_FLUG_B, 'x', () => {});
}
function sicht(o, dt){
  const ip = o.insel.position, cp = camera.position, d = Math.hypot(ip.x + o.k.position.x - cp.x, ip.z + o.k.position.z - cp.z);
  o.k.visible = locale === 'earth' && d < MOEWE_SICHT;
  if(o.k.visible && o.mixer && d < MOEWE_ANIM && dt) o.mixer.update(dt);
}
function moeweAuf(o, von){
  const v = vorlagen.flug; if(!v || !v.tpl) return;
  if(!o.flieg){ o.flieg = tierNeu(v, o.insel, Math.random); o.flieg.insel = o.insel; }
  o.weg = 'auf'; o.t = 0; o.vy = 3; o.v = 6;
  o.yaw = Math.atan2(o.k.position.x - von.x, o.k.position.z - von.z) + (Math.random() - 0.5) * 0.8;
  o.dreh = (Math.random() < 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.15); o.tKreis = 10 + Math.random() * 6;
}
function moeweFliegt(o, dt){
  o.t += dt; const p = o.k.position, P = o.platz; let neig = 0, kipp = 0;
  if(o.weg === 'auf'){ o.vy = Math.max(0.8, o.vy - dt * 0.6); p.y += o.vy * dt; neig = -0.25; if(o.t > 6){ o.weg = 'kreis'; o.t = 0; } }
  else if(o.weg === 'kreis'){ o.yaw += o.dreh * dt; kipp = Math.sign(o.dreh) * 0.35; p.y += (P.y + MOEWE_BOGEN_H - p.y) * Math.min(1, dt * 0.5); if(o.t > o.tKreis){ o.weg = 'anflug'; o.t = 0; } }
  else if(o.weg === 'anflug'){
    const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
    let soll = Math.atan2(dx, dz) - o.yaw; soll = Math.atan2(Math.sin(soll), Math.cos(soll));
    o.yaw += klemme(soll, -1.2 * dt, 1.2 * dt); kipp = klemme(soll, -0.4, 0.4);
    o.v = Math.max(2, Math.min(6, d * 0.4));
    p.y += (P.y + Math.min(MOEWE_BOGEN_H, d * 0.25) - p.y) * Math.min(1, dt * 1.5); neig = 0.15;
    if(d < 0.4){ p.set(P.x, P.y, P.z); o.weg = 0; o.k.rotation.y = o.yaw; return; }
  }
  p.x += Math.sin(o.yaw) * o.v * dt; p.z += Math.cos(o.yaw) * o.v * dt;
  o.k.rotation.y = o.yaw;
  const f = o.flieg.k; f.position.copy(p); f.position.y += 0.15; f.rotation.set(neig, o.yaw, kipp, 'YXZ');
  if(o.flieg.mixer) o.flieg.mixer.update(dt * (o.weg === 'anflug' && o.v < 3 ? 0.7 : 1.3));
}
function updateMoewen(dt){
  // ERST die Moewen verworfener Inseln austragen, DANN die neuen setzen (Wunsch 03.11.2026: "immer noch keine Moewen"): MOEWEN_MAX /
  // SITZ_MAX zaehlten sonst die alten noch mit – nach refreshIslands (schon beim Start) war die Grenze voll, die neuen wurden
  // uebersprungen, gleich danach fielen die alten weg: null Moewen.
  for(const o of kreiser) if(islandCells.get(o.zelle) !== o.insel) kreiser.delete(o);
  for(const o of sitzer) if(islandCells.get(o.zelle) !== o.insel) sitzer.delete(o);
  moewenOffenSchritt();
  for(const o of kreiser){
    if(islandCells.get(o.zelle) !== o.insel){ kreiser.delete(o); continue; }
    const kr = o.kreis; kr.a += kr.w * dt; kr.t += dt;
    o.k.position.set(kr.x + Math.cos(kr.a) * kr.r, ISLAND_Y + kr.y + Math.sin(kr.t * 0.7) * kr.hub, kr.z + Math.sin(kr.a) * kr.r);
    o.k.rotation.set(0, Math.atan2(-Math.sin(kr.a) * kr.w, Math.cos(kr.a) * kr.w), 0); o.k.rotateZ(Math.sign(kr.w) * 0.35);
    sicht(o, dt);
  }
  const fig = eva && !eva.boat ? eva.group.position : null;
  for(const o of sitzer){
    if(islandCells.get(o.zelle) !== o.insel){ sitzer.delete(o); continue; }
    if(fig){
      const ip = o.insel.position, lx = fig.x - ip.x, lz = fig.z - ip.z;
      if(Math.hypot(lx - o.k.position.x, lz - o.k.position.z) < SCHEU_R && Math.abs(fig.y - o.k.position.y) < 3 && (!o.weg || o.weg === 'anflug')) moeweAuf(o, { x: lx, z: lz });
    }
    if(o.weg) moeweFliegt(o, dt);
    if(o.weg && o.flieg){ o.k.visible = false; sicht(o.flieg, 0); }
    else { sicht(o, dt); if(o.flieg) o.flieg.k.visible = false; }
  }
}
// Die Vorlagen-Geometrie teilen alle Moewen: beim Verwerfen einer Insel nicht freigeben (disposeTree schont nur, was sharedGeos kennt)
const sharedGeosMoewen = sharedGeos;
sharedGeos = function(){
  const s = sharedGeosMoewen.apply(this, arguments);
  for(const n in vorlagen){ const v = vorlagen[n]; if(v.tpl) v.tpl.traverse(o => { if(o.geometry) s.add(o.geometry); }); }
  return s;
};
const buildIslandMoewen = buildIsland;
buildIsland = function(cx, cz){ const g = buildIslandMoewen.apply(this, arguments); if(g) inselMoewenAn(g, cx, cz); return g; };

// ============================================================================================================================
// 12. Pflanzen und Steine unter Wasser auf den GEZEICHNETEN Grund (Geheimland story.js hookMeeresgrund)
// ============================================================================================================================
// Die Engine setzt sie auf seabedY, gezeichnet ist der Grund als grobes Raster (SEABED_STEP) – am Kuestenhang liegen beide mehrere Meter
// auseinander, sie schwebten. grundGezeichnet rechnet die Hoehe wie das Raster; jedes Teil steht darauf, ein Stueck eingesunken und
// nach der Neigung gekippt (Steine ganz, Gewaechse halb). Ein Gewaechs, das dadurch zu flach steht, faellt weg.
const UW_BODEN = { makeWeed: { ein: 0.3, kipp: 0.5, flach: true }, makeCoralBush: { ein: 0.25, kipp: 0.5, flach: true },
  makeSponge: { ein: 0.25, kipp: 0.6 }, makeRock: { ein: 0.35, kipp: 1 } };
function grundGezeichnet(x, z){
  const S = SEABED_STEP, fx = x / S, fz = z / S, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const h = (i, k) => seabedY(i * S, k * S, _sbIslands.length ? _sbIslands : undefined);
  const ha = h(ix, iz), hb = h(ix, iz + 1), hc = h(ix + 1, iz + 1), hd = h(ix + 1, iz);
  if(u + v <= 1) return { y: ha + (hd - ha) * u + (hb - ha) * v, gx: (hd - ha) / S, gz: (hb - ha) / S };
  return { y: hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v), gx: (hc - hb) / S, gz: (hc - hd) / S };
}
for(const name of Object.keys(UW_BODEN)){
  const orig = window[name]; if(typeof orig !== 'function') continue;
  window[name] = function(){ const o = orig.apply(this, arguments), g = new THREE.Group(); g.add(o); g.userData.uwBoden = UW_BODEN[name]; return g; };
}
{
  const OBEN = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), zelleOrig = buildUwCell;
  buildUwCell = function(){
    const g = zelleOrig.apply(this, arguments); if(!g) return g;
    for(const o of g.children){ const B = o.userData.uwBoden; if(!B) continue;
      const G = grundGezeichnet(o.position.x, o.position.z), yaw = o.rotation.y;
      if(B.flach && G.y > -UW_PLANT_MIN_DEPTH){ o.visible = false; continue; }
      o.position.y = G.y - B.ein;
      o.quaternion.setFromUnitVectors(OBEN, n.set(-G.gx * B.kipp, 1, -G.gz * B.kipp).normalize()).multiply(q.setFromAxisAngle(OBEN, yaw));
    }
    return g; };
}
// ============================================================================================================================
// 13. Anzeigen wie in den Spielen (Trip to Japan / Das Geheimland, Wunsch 03.11.2026)
// ============================================================================================================================
// Oben links steht nichts mehr (#hud ist per CSS in Flugspiel.html aus). Gyroskop links oben, Radar rechts oben, darunter rechts der
// breite Schubbalken (Fahrt im obersten leuchtenden Segment, blendet SCHUB_SICHT s nach der letzten Schub-Eingabe aus), links
// gespiegelt der Hoehenbalken (im U-Boot die Tiefe). Zu Fuss kein Radar und kein Gyro, im Weltall kein Gyro, im Feuerwehrboot kein
// Radar. Die kleinen Symbole (Ort, Ein-/Aussteigen, Planet beim Anflug) entfallen: unterdrueckt wird alles in #big und ueber dem
// Flieger, was keinen Buchstaben und keine Ziffer hat (reine Emoji) – Texte und Zahlen bleiben.
const nurSymbol = (t) => !!t && !/[\p{L}\p{N}]/u.test(t);
const showBigOrig = showBig;
showBig = function(t){ return showBigOrig.call(this, nurSymbol(t) ? '' : t); };
const showSpaceHintOrig = showSpaceHint;
showSpaceHint = function(t){ if(nurSymbol(t)) return; return showSpaceHintOrig.apply(this, arguments); };

const SCHUB_H = 293, SCHUB_ABST = 20, SCHUB_SICHT = 5, SCHUB_AUS = 1.5, TIEFE_MAX = 100;
function schubWieJFG(){
  if(!schubEl || schubEl.style.display === 'none') return;
  const ra = document.getElementById('radar'); if(!ra) return;
  // immer unter dem Radar-Platz, auch wenn das Fahrzeug kein Radar zeigt
  const r = ra.getBoundingClientRect(), top = (12 + 130 + SCHUB_ABST) + 'px', w = Math.round((r.width || 130) - 6) + 'px';
  if(schubEl.style.top !== top) schubEl.style.top = top;
  if(schubEl.style.width !== w){ schubEl.style.width = w; schubEl.style.height = SCHUB_H + 'px'; schubEl.style.right = '12px';
    schubEl.style.borderRadius = '9px'; schubEl.style.gap = '3px'; }
}
let schubZeit = 0, schubOp = '', schubUhr = 0, schubWarAus = true;
function schubBetaetigt(){ schubZeit = 0; }
function schubAusblenden(){
  if(!schubEl) return;
  const jetzt = performance.now() / 1000, dt = schubUhr ? Math.min(0.1, jetzt - schubUhr) : 0; schubUhr = jetzt;
  if(schubEl.style.display === 'none'){ schubWarAus = true; return; }
  if(schubWarAus){ schubWarAus = false; schubZeit = 0; } else schubZeit += dt;
  const op = Math.max(0, Math.min(1, 1 - (schubZeit - SCHUB_SICHT) / SCHUB_AUS)).toFixed(2);
  if(op !== schubOp){ schubOp = op; schubEl.style.opacity = op; }
}
const BALKEN_SCHRIFT = 'font:800 14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.8);'
  + 'display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:visible;';
function segText(seg, i, txt){
  seg.forEach((s, j) => { if(!s.dataset.schrift){ s.dataset.schrift = '1'; s.style.cssText += BALKEN_SCHRIFT; } const w = j === i ? txt : ''; if(s.textContent !== w) s.textContent = w; });
}
function fahrtText(){
  if(locale === 'space') return 'Warp ' + warpAnzeige(state.vel.length());
  // Schlauchboot: Fahrt entlang seines Kurses (eva.yaw, wie updateDinghy der Engine)
  if(eva && eva.boat){ const v = eva.boatVel; return v ? Math.round((-Math.sin(eva.yaw) * v.x - Math.cos(eva.yaw) * v.z) * 3.6) : 0; }
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat);
  return Math.round(state.vel.dot(f) * 3.6);                      // vorwaerts +, rueckwaerts -
}
function schubTexte(){
  if(!schubEl || schubEl.style.display === 'none') return;
  const g = state.throttle, bremse = g < -0.01, an = Math.round(Math.max(0, Math.min(1, g)) * 10), v = fahrtText();
  let i = -1, txt = '';
  if(bremse){ i = 0; txt = typeof v === 'number' ? v + ' km/h' : v; }
  else if(an >= 1 && v !== 0){ i = an - 1; txt = typeof v === 'number' ? v + ' km/h' : v; }
  segText(schubSeg, i, txt);
}
let hoeheEl = null, hoeheSeg = [], hoeheAlt = '', hoeheStufe = null;
function hoeheMax(){
  if(locale === 'earth') return isXWing() ? SPACE_Y : ((spec && spec.maxAlt) || SPACE_Y);
  return (GROUNDS[locale] && GROUNDS[locale].leave) || 1000;
}
function hoeheJetzt(){
  const x = state.pos.x, z = state.pos.z, eb = schattenBoden(x, z);
  const ref = eb !== null ? eb : (GROUNDS[locale] || locale === 'death') ? surfaceY(x, z) : 0.3;
  return Math.max(0, Math.round(state.pos.y - ref));
}
// Beim Fallschirmsprung (fgr.js, FS.sprung) zeigt der Hoehenbalken die Hoehe, 100 % = die Absprunghoehe (Wunsch 03.11.2026). Der
// Schubbalken ist dann aus (kein Fahrzeug): der Hoehenbalken steht trotzdem an seinem Platz, so als waere er da.
let sprungH0 = null;
function sprungHoehe(){
  if(sprungH0 === null) sprungH0 = Math.max(1, hoeheJetzt());
  const ra = document.getElementById('radar'), r = ra ? ra.getBoundingClientRect() : null, h = hoeheEl.style;
  const w = Math.round(((r && r.width) || 130) - 6) + 'px', lage = 'sprung|' + w;
  if(hoeheEl.dataset.lage !== lage){ hoeheEl.dataset.lage = lage;
    h.left = '12px'; h.top = (12 + 130 + SCHUB_ABST) + 'px'; h.width = w; h.height = SCHUB_H + 'px'; h.gap = '3px'; h.borderRadius = '9px'; }
  if(h.opacity !== '1') h.opacity = '1';
  const m = hoeheJetzt(), an = Math.max(1, Math.min(SCHUB_N, Math.round(m / sprungH0 * SCHUB_N))), k = 'sprung|' + an + '|' + m;   // bis zur Landung mind. 1
  h.display = 'flex';
  if(k === hoeheAlt) return; hoeheAlt = k;
  schubSegmente(hoeheSeg, an / SCHUB_N, 3);
  segText(hoeheSeg, an >= 1 ? an - 1 : -1, an >= 1 ? m + ' m' : '');
}
function hoehenBalken(){
  const uboot = !eva && isSub();
  // nicht im Schlauchboot (dort fragt die Engine das Flugmodell, isWaterCraft ist falsch)
  const zeigen = schubEl && schubEl.style.display !== 'none' && locale !== 'space' && !(eva && eva.boat) && (!isWaterCraft() || uboot);
  if(!hoeheEl){
    hoeheEl = document.createElement('div');
    hoeheEl.style.cssText = 'position:absolute;left:12px;top:292px;width:24px;height:240px;padding:3px;border-radius:7px;'
      + 'background:rgba(0,0,0,.45);display:none;flex-direction:column-reverse;gap:2px;pointer-events:none;z-index:15;';
    for(let i = 0; i < SCHUB_N; i++){ const s = document.createElement('div'); s.style.cssText = 'flex:1;border-radius:3px;opacity:.15;'; hoeheEl.appendChild(s); hoeheSeg.push(s); }
    document.body.appendChild(hoeheEl);
  }
  if(FS.sprung && FS.sprung.aktiv){ sprungHoehe(); return; }
  sprungH0 = null;
  if(!zeigen){ hoeheStufe = null; if(hoeheAlt !== 'aus'){ hoeheEl.style.display = 'none'; hoeheAlt = 'aus'; } return; }
  // gespiegelt zum Schubbalken: gleiche Hoehe, Breite, Rundung, Abstaende und Deckkraft (blendet mit ihm aus)
  const r = schubEl.getBoundingClientRect(), cs = schubEl.style;
  const lage = Math.round(innerWidth - r.right) + '|' + Math.round(r.top) + '|' + cs.width + '|' + cs.height + '|' + cs.gap + '|' + cs.borderRadius;
  if(hoeheEl.dataset.lage !== lage){ hoeheEl.dataset.lage = lage; const h = hoeheEl.style;
    h.left = Math.round(innerWidth - r.right) + 'px'; h.top = Math.round(r.top) + 'px'; h.width = cs.width; h.height = cs.height; h.gap = cs.gap; h.borderRadius = cs.borderRadius; }
  if(hoeheEl.style.opacity !== cs.opacity) hoeheEl.style.opacity = cs.opacity;
  const m = uboot ? Math.max(0, Math.round(seaSurfaceY(0, 0, 0) - state.pos.y)) : hoeheJetzt();
  // in der Luft (bzw. getaucht) leuchtet immer mindestens das unterste Segment – bis man gelandet ist (Wunsch 03.11.2026)
  const luft = uboot ? m > 0 : (!state.onGround || m > 0);
  const an = Math.max(luft ? 1 : 0, Math.min(SCHUB_N, Math.round(m / (uboot ? TIEFE_MAX : hoeheMax()) * SCHUB_N)));
  // Neue Stufe des Hoehenbalkens = wie eine Schubeingabe (Live-Wunsch 03.11.2026): wer gleitet, dem blenden die Anzeigen aus; wer steigt
  // oder sinkt, sieht sie bei jeder neuen Stufe wieder (schnell steigen/sinken: dauernd). Im untersten Segment in der Luft bleiben
  // sie immer an (dort misst man vor der Landung genau). Schub und Hoehe blenden weiter gemeinsam.
  if((hoeheStufe !== null && an !== hoeheStufe) || (an === 1 && luft)) schubBetaetigt();
  hoeheStufe = an;
  const gap = parseFloat(cs.gap) || 2, k = an + '|' + m + '|' + gap;
  hoeheEl.style.display = 'flex';
  if(k === hoeheAlt) return; hoeheAlt = k;
  schubSegmente(hoeheSeg, an / SCHUB_N, gap);
  segText(hoeheSeg, an >= 1 ? an - 1 : -1, an >= 1 ? (uboot ? '-' : '') + m + ' m' : '');
}
// Schub-Eingaben holen den ausgeblendeten Balken zurueck: W/S und rechter Stick (thrHold), Leertaste, C, X, Shift, A, Boost
const thrHoldOrig = thrHold;
thrHold = function(dir){ if(dir) schubBetaetigt(); return thrHoldOrig.apply(this, arguments); };
const readInputHudOrig = readInput;
readInput = function(){
  const r = readInputHudOrig.apply(this, arguments);
  if(keys['Space'] || keys['KeyC'] || keys['KeyX'] || keys['ShiftLeft'] || keys['ShiftRight'] || aPrev || boosting) schubBetaetigt();
  return r;
};
// Im Schlauchboot (Wunsch 03.11.2026) auch der Schubbalken: die Engine zeigt ihn nur im Fahrzeug (!eva). Das Boot faehrt mit
// state.throttle (updateDinghy), Luecken wie im Boot. schubAlt bekommt einen eigenen Schluessel – danach zeichnet die Engine neu.
// Aendert sich der Schub (auch ueber den Stick), ist der ausgeblendete Balken sofort wieder da.
let schubWert = null;
const schubBalkenOrig = schubBalken;
schubBalken = function(){
  let r;
  if(eva && eva.boat){
    if(!schubEl) schubBalkenOrig.apply(this, arguments);           // baut den Balken (und blendet ihn aus)
    const g = state.throttle, gap = parseFloat(schubEl.style.gap) || 2;
    const k = 'boot|' + (g < -0.01 ? 'b' : Math.round(Math.max(0, Math.min(1, g)) * 10)) + '|' + gap;
    if(schubAlt !== k){ schubAlt = k; schubEl.style.display = 'flex'; schubSegmente(schubSeg, g, gap, 'boot'); }
  } else r = schubBalkenOrig.apply(this, arguments);
  const w = state.throttle; if(schubWert !== null && Math.abs(w - schubWert) > 0.001) schubBetaetigt(); schubWert = w;
  schubWieJFG(); schubAusblenden(); schubTexte(); hoehenBalken();
  return r;
};
// Gyroskop auch im U-Boot (es neigt sich in der Kurve, steigt und sinkt) – die Engine zeichnet es fuer Wasserfahrzeuge nicht
const updateGyroOrig = updateGyro;
updateGyro = function(){
  if(!(!eva && isSub())) return updateGyroOrig.apply(this, arguments);
  const iw = isWaterCraft; isWaterCraft = () => false;
  try { return updateGyroOrig.apply(this, arguments); } finally { isWaterCraft = iw; }
};
// Klassen fuer die Sichtbarkeit (CSS in Flugspiel.html), jedes Bild
function hudKlassen(){
  const b = document.body, setze = (k, an) => { if(b.classList.contains(k) !== an) b.classList.toggle(k, an); };
  const imSchiff = !!(FS.hafen && FS.hafen.fahrt && FS.hafen.fahrt.aktiv);   // das Frachtschiff ist ein eigenes Fahrzeug: Radar an
  setze('zufuss', !!(eva && !eva.boat && !eva.rover && !imSchiff));
  setze('imall', locale === 'space');
  setze('ohneRadar', false);                     // Feuerwehrboot mit Radar (Wunsch 03.11.2026; in Trip to Japan hat es keins)
  // kein Gyroskop im Schlauchboot und beim Fallschirmsprung (es zeigte dort die Lage des abgestellten Flugzeugs)
  setze('ohneGyro', !!(eva && eva.boat) || !!(FS.sprung && FS.sprung.aktiv) || imSchiff);   // Containerschiff: ein Boot, kein Gyroskop (04.11.2026)
}

// ============================================================================================================================
// 14. Ladebild (#ladebild in Flugspiel.html): weg, sobald die Figur steht und ein paar Bilder gezeichnet sind
// ============================================================================================================================
// Der schwarze Startvorhang der Engine (startCurtain) entfaellt – das helle Ladebild deckt bis dahin alles ab. Laedt gerade eine
// neue Version (LADEBILD.updateLaedt, Service Worker unten in Flugspiel.html), bleibt es stehen, bis die Seite neu laedt.
fadeHold = 0; fadeT = 0; if(fadeEl){ fadeEl.style.opacity = '0'; fadeEl.textContent = ''; }
const LADE_BILDER = 30, LADE_MAX = 1500;
// Live-Befund 30.12.2026 ("manchmal laedt noch der Astronaut als Startfigur und nach ein paar Sekunden wechselt es zu meiner Figur"): die
// eigene Figur (fgr.js) wird im Hintergrund aus FGR_GLB entpackt, bis dahin steht der Astronaut der Engine da. Darum bleibt das Ladebild,
// bis die Figur in der Gruppe des Spielers steckt (fgr.js figurWache); LADE_MAX bleibt der Rueckfall.
function figurBereit(){ return !window.FGR_GLB || !!(FS.fig && FS.fig.obj && eva && eva.group && FS.fig.obj.parent === eva.group); }
// Ruckel-Messung 01.01.2027 nachts: hinter dem Ladebild je Bild eine Kachelinsel vorrechnen (islandBuildings, 50..260 ms je Insel) – KI-Flieger
// und -Schiffe fragen nur noch die Kachelzellen (bauListeKachel), so kommt im Spiel keine Spitze mehr, auch nicht beim ersten Mal.
let _warmI = 0;
// erst wenn alle Skripte da sind: die ersten Bilder laufen schon, waehrend inselwelt.js & Co. noch laden, und die leeren beim Laden alle Caches
function kachelVorwaermen(){ const A = FS.archipel && FS.archipel.ARCHIPEL; if(!A) return true; if(document.readyState !== 'complete') return false;
  if(_warmI < A.length){ const [cx, cz] = A[_warmI++].zelle; try { islandBuildings(cx, cz); } catch(e){} } return _warmI >= A.length; }
function ladebildSchritt(){
  const L = window.LADEBILD; if(!L || L.weg) return;
  const warm = kachelVorwaermen();
  if((warm && FS.gestartet && FS.bild - (FS.startBild || 0) >= LADE_BILDER && figurBereit()) || FS.bild > LADE_MAX) L.ausblenden();
}

// ============================================================================================================================
// 15. Propeller der Transall (C-400 / A400M) drehen (Wunsch 03.11.2026)
// ============================================================================================================================
// Im Modell sind es vier Naben (Propeller1..4, Kinder von Engine1..4) und 32 Blaetter (BladeCW/BladeCCW), die NICHT an den Naben haengen,
// sondern direkt am Modell. Nachgemessen (C:/tmp/fz/propcheck2.js, alle Knoten-Matrizen aufmultipliziert): je Nabe 8 Blaetter, der
// Blatt-Ursprung liegt genau auf der Wellenachse (radial 0, axial 35 Einheiten), das Blatt steht senkrecht zu ihr, die Welle ist das
// lokale y der Nabe (Nabe 1,06 x 1,49 x 1,06, rund in x und z). Darum: jedes Blatt an die naechste Nabe haengen (attach behaelt die
// Lage) und die Nabe um ihr y drehen. Innen und aussen drehen gegenlaeufig (CW/CCW aus den Blattnamen). Tempo wie bei der Mustang
// (PROP_LEER .. PROP_VOLL nach dem Schub), steht er leer da, im Trudeln oder als Wrack, laeuft er aus.
const C400_SCHRITT = 0.3;
const c400 = { hubs: [], speed: 0 }, _c4q = new THREE.Quaternion(), _c4y = new THREE.Vector3(0, 1, 0), _c4a = new THREE.Vector3(), _c4b = new THREE.Vector3();
function c400Propeller(wurzel){
  c400.hubs = []; c400.speed = 0;
  const hubs = [], blaetter = [];
  wurzel.traverse(o => { if(/^Propeller\d$/.test(o.name)) hubs.push(o); else if(/^BladeC{1,2}W(\.?\d+)?$/.test(o.name)) blaetter.push(o); });   // GLTFLoader entfernt den Punkt: BladeCW.001 -> BladeCW001
  if(!hubs.length) return;
  wurzel.updateMatrixWorld(true);
  const dreh = hubs.map(() => 0);
  for(const b of blaetter){
    b.getWorldPosition(_c4a);
    let best = 0, bd = Infinity;
    hubs.forEach((h, i) => { const d = h.getWorldPosition(_c4b).distanceTo(_c4a); if(d < bd){ bd = d; best = i; } });
    hubs[best].attach(b); dreh[best] += /CCW/.test(b.name) ? -1 : 1;
  }
  hubs.forEach((h, i) => c400.hubs.push({ node: h, basis: h.quaternion.clone(), w: 0, dir: dreh[i] < 0 ? -1 : 1 }));
}
const buildModelC400 = buildModel;
buildModel = function(name){
  const r = buildModelC400.apply(this, arguments);
  c400.hubs = [];
  if(name === 'Transall') c400Propeller(modelHolder);
  return r;
};
const updatePropSpinOrig = updatePropSpin;
updatePropSpin = function(dt){
  const r = updatePropSpinOrig.apply(this, arguments);
  if(c400.hubs.length && c400.hubs[0].node.parent){
    const soll = (eva || FS.absturz || state.crashed) ? 0 : PROP_LEER + Math.max(0, state.throttle) * (PROP_VOLL - PROP_LEER);
    c400.speed += (soll - c400.speed) * Math.min(1, dt * (soll > c400.speed ? 1.6 : 0.6));
    // Pro Bild hoechstens C400_SCHRITT rad (Wunsch 03.11.2026: "starre und sich drehende Propeller"): 8 Blaetter stehen 0,79 rad auseinander,
    // bei Vollgas (52 rad/s, 60 Bilder/s) waeren es 0,87 rad je Bild – knapp ein Blatt weiter, das Auge sieht stehende oder rueckwaerts
    // laufende Blaetter (Stroboskop), und weil innen und aussen gegenlaeufig drehen, jedes Paar anders. Unter der halben Blattteilung
    // (0,39 rad) laeuft die Drehung immer sichtbar vorwaerts. Im Modell gibt es keine starren Blaetter (geprueft: C:/tmp/fz/propstarr.js).
    const schritt = Math.min(c400.speed * dt, C400_SCHRITT);
    for(const h of c400.hubs){ h.w = (h.w + h.dir * schritt) % (Math.PI * 2); h.node.quaternion.copy(h.basis).multiply(_c4q.setFromAxisAngle(_c4y, h.w)); }
  }
  return r;
};

// ============================================================================================================================
// 16. Radar im Feuerwehrboot: alle Feuer, die das Boot loeschen kann, in Rot (Wunsch 03.11.2026)
// ============================================================================================================================
// Die Engine zeigt nur die naechste brennende Stelle (activeTarget), egal ob man sie erreicht. Im Boot hier stattdessen alle: den
// eigenen Brand (entsteht fuers Boot nahe am Ufer, spawnFire), die Braende der KI-Canadairs und die brennenden Wracks (Flotte,
// Vorbeiflug). Erreichbar nach der Loeschregel der Engine (sprayBoat/extinguishNear): der Strahl zielt BOAT_SPRAY_R vor den Bug und
// loescht im Umkreis BOAT_SPRAY_R (+ Feuerradius) – es reicht also ein Punkt im offenen Wasser hoechstens 2 * BOAT_SPRAY_R + r vom
// Feuer entfernt. Das wird je Feuer einmal abgetastet (16 Richtungen, 10-m-Schritte) und gemerkt. Massstab wie die Engine (2.500 m).
const FEUER_ROT = '#ff3b30', _feuerOk = new WeakMap();
function bootErreicht(schluessel, x, z, r){
  if(_feuerOk.has(schluessel)) return _feuerOk.get(schluessel);
  let ok = isOpenWater(x, z);
  for(let s = 0; !ok && s < 16; s++){
    const a = s / 16 * Math.PI * 2;
    for(let d = 10; d <= 2 * BOAT_SPRAY_R + r; d += 10) if(isOpenWater(x + Math.cos(a) * d, z + Math.sin(a) * d)){ ok = true; break; }
  }
  _feuerOk.set(schluessel, ok);
  return ok;
}
function bootFeuer(){
  const L = [];
  if(fire && bootErreicht(fire, fire.x, fire.z, fire.r)) L.push(fire);
  for(const f of aiFires) if(bootErreicht(f, f.x, f.z, f.r)) L.push(f);
  const wracks = fleet.filter(e => e.crashFire); if(flyby && flyby.crashFire) wracks.push(flyby);
  for(const w of wracks){ const p = w.group.position; if(bootErreicht(w.crashFire, p.x, p.z, 0)) L.push({ x: p.x, z: p.z }); }
  return L;
}
function bootFeuerZeichnen(){
  const L = bootFeuer(); if(!L.length) return;
  const g = radarCtx, W = radarCv.width, cx = W / 2, cy = radarCv.height / 2, RMAX = W / 2 - 6 - 8;
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat), head = Math.atan2(f.x, f.z);
  for(const p of L){
    const dx = p.x - state.pos.x, dz = p.z - state.pos.z, rel = head - Math.atan2(dx, dz), rr = Math.min(RMAX, Math.hypot(dx, dz) / 2500 * RMAX);
    g.fillStyle = FEUER_ROT; g.beginPath(); g.arc(cx + Math.sin(rel) * rr, cy - Math.cos(rel) * rr, 5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke();
  }
}
const updateRadarOrig = updateRadar;
updateRadar = function(){
  if(eva || !isBoat() || locale !== 'earth') return updateRadarOrig.apply(this, arguments);
  const at = activeTarget; activeTarget = () => null;          // Scheibe und eigenes Symbol von der Engine, ohne ihren einen Punkt
  try { updateRadarOrig.apply(this, arguments); } finally { activeTarget = at; }
  bootFeuerZeichnen();
};

// ============================================================================================================================
// 17. Sonar-Karte im U-Boot (aus Trip to Japan etappe5b.js, Wunsch 03.11.2026)
// ============================================================================================================================
// Getaucht ersetzt sie das Periskopbild der Engine: gedreht in Fahrtrichtung (oben = vorne), bezogen auf den Bug (die Spitze des
// U-Boot-Symbols). Getastet wird in SONAR_N x SONAR_N Punkten (rund 58 m); das Bild bleibt an der Welt fest und wandert beim Fahren mit:
//   Land gruen, Strand sandfarben (wie das Periskop) · Grund hoeher als der Kiel = orange (dort stoesst man an) · weniger als
//   SONAR_FLACH m unter dem Kiel = hellblau (eng) · tiefer = Grundfarbe · Steg als braune Linie · Wracks rot (Grossfunde groesser).
// Ein Instrument, immer sichtbar (Wunsch 03.11.2026, Auswahl "Immer sichtbar, Ping frischt auf", Reichweite wie das Periskop): getaucht
// zeigt die Scheibe die Sonarkarte statt des Periskopbilds der Engine (das deckt sie ganz ab). Sie wird alle SONAR_AUTO s von selbst neu
// abgetastet (gedaempft, SONAR_HELL_GRUND), der Ping (B) tastet sofort neu ab und laesst sie kurz hell aufleuchten (in SONAR_HALT s
// zurueck auf den Grundwert). Das U-Boot-Symbol bleibt immer gleich gross (massstaeblich waere es bei 1.400 m nur 3 px).
const SONAR_KARTE_R = 1400, SONAR_N = 49, SONAR_FLACH = 15, SONAR_AUTO = 1.5, SONAR_HALT = 2.5, SONAR_HELL_GRUND = 0.62;
const SUB_KIEL = 9.5;                     // m vom Ursprung (Wasserlinie aufgetaucht) bis zum Kiel: halber Rumpf (19 m, Engine)
const SONAR_FARBE = [null, '#2f6f86', '#ff8a3c', '#d8cf9a', '#5aa845'];
const sonar = { t0: -1, tAuto: -1, x: 0, z: 0, feld: null, wracks: [], stege: [] };
const jetztS = () => performance.now() / 1000;
function sonarAbtasten(ping){
  const N = SONAR_N, S = SONAR_KARTE_R, F = new Int8Array(N * N), x0 = state.pos.x, z0 = state.pos.z, kiel = state.pos.y - SUB_KIEL;
  for(let iz = 0; iz < N; iz++) for(let ix = 0; ix < N; ix++){
    const x = x0 + (ix / (N - 1) * 2 - 1) * S, z = z0 + (iz / (N - 1) * 2 - 1) * S;
    let v;
    if(isOnLand(x, z)) v = 4;
    else if(isOnBeach(x, z)) v = 3;
    else { const frei = kiel - seabedY(x, z); v = frei < 0 ? 2 : (frei < SONAR_FLACH ? 1 : 0); }
    F[iz * N + ix] = v;
  }
  sonar.feld = F; sonar.x = x0; sonar.z = z0; sonar.tAuto = jetztS(); if(ping) sonar.t0 = sonar.tAuto;
  sonar.wracks = []; sonar.stege = [];
  const pcx = Math.round(x0 / CELL), pcz = Math.round(z0 / CELL), span = Math.ceil(S / CELL) + 1;
  for(let dz = -span; dz <= span; dz++) for(let dx = -span; dx <= span; dx++){
    for(const wi of wreckInfos(pcx + dx, pcz + dz)) if(Math.hypot(wi.wx - x0, wi.wz - z0) < S * 1.5) sonar.wracks.push(wi);
    const R = stegRahmen(pcx + dx, pcz + dz);
    if(R){ const a = stegLokal(R, STEG.dSand, 0), b = stegLokal(R, STEG.dEnde, 0); sonar.stege.push([R.info.wx + a.x, R.info.wz + a.z, R.info.wx + b.x, R.info.wz + b.z]); }
  }
}
// Helligkeit: Grundwert, nach dem Ping kurz voll
function sonarHell(){
  if(sonar.t0 < 0) return SONAR_HELL_GRUND;
  const k = Math.max(0, Math.min(1, 1 - (jetztS() - sonar.t0 - 0.4) / SONAR_HALT));
  return SONAR_HELL_GRUND + (1 - SONAR_HELL_GRUND) * k;
}
const sonarPingKarte = sonarPing;
sonarPing = function(){
  const neu = sonarCool <= 0;
  const r = sonarPingKarte.apply(this, arguments);
  if(neu && isSub() && !eva && locale === 'earth') sonarAbtasten(true);
  return r;
};
const periscopeDazuOrig = periscopeDazu;
periscopeDazu = function(g, cx, cy, R){
  const r = periscopeDazuOrig.apply(this, arguments);
  if(!sonar.feld || jetztS() - sonar.tAuto > SONAR_AUTO) sonarAbtasten(false);   // von selbst neu (getaucht laeuft das jedes Bild)
  const W = radarCv.width, H = radarCv.height, N = SONAR_N, S = SONAR_KARTE_R, F = sonar.feld;
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat), kurs = Math.atan2(f.x, f.z), cK = Math.cos(kurs), sK = Math.sin(kurs);
  const bugX = state.pos.x + f.x * SUB_HALB, bugZ = state.pos.z + f.z * SUB_HALB;   // state.pos ist die Rumpfmitte; Symbolspitze = Bug
  // Weltpunkt -> Bildpunkt (dieselbe Drehung wie updatePeriscope der Engine), bezogen auf den Bug
  const bild = (x, z) => { const rx = x - bugX, rz = z - bugZ, dx = sK * rz - cK * rx, dz = cK * rz + sK * rx;
    return [cx + dx / S * (R - 2), cy - dz / S * (R - 2)]; };
  g.save();
  g.beginPath(); g.arc(cx, cy, R - 1, 0, Math.PI * 2); g.clip();
  g.fillStyle = 'rgb(10,40,55)'; g.fillRect(0, 0, W, H);                         // das Periskopbild darunter ganz abdecken
  const px = (R - 2) * 2 / (N - 1) + 1.2;
  for(let iz = 0; iz < N; iz++) for(let ix = 0; ix < N; ix++){
    const v = F[iz * N + ix]; if(!v) continue;
    const [X, Y] = bild(sonar.x + (ix / (N - 1) * 2 - 1) * S, sonar.z + (iz / (N - 1) * 2 - 1) * S);
    g.fillStyle = SONAR_FARBE[v]; g.fillRect(X - px / 2, Y - px / 2, px, px);
  }
  g.strokeStyle = '#c8a064'; g.lineWidth = 1.5;
  for(const [x1, z1, x2, z2] of sonar.stege){ const [a1, b1] = bild(x1, z1), [a2, b2] = bild(x2, z2); g.beginPath(); g.moveTo(a1, b1); g.lineTo(a2, b2); g.stroke(); }
  for(const wi of sonar.wracks){
    const [X, Y] = bild(wi.wx, wi.wz);
    g.fillStyle = wi.gross ? '#ff5544' : '#c03828'; g.beginPath(); g.arc(X, Y, wi.gross ? 4.5 : 3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1; g.stroke();
  }
  const dunkel = 1 - sonarHell();                                    // gedaempft, nach dem Ping hell
  if(dunkel > 0.01){ g.fillStyle = 'rgba(5,18,26,' + dunkel.toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
  g.restore();
  return r;
};
periscopeSicht = function(){ return 1; };                            // immer sichtbar (das Abdunkeln macht periscopeDazu)

// ============================================================================================================================
// 18. Boote: Gischt an den Seiten und Heckwelle (wie das Segelboot im Geheimland, segeln.js / wasserspuren.js; Wunsch 03.11.2026)
// ============================================================================================================================
// Die Engine macht Ringe und Tropfen nur fuer Figuren und Tiere im Wasser (spurQuelle, spielerSpur – die steigt im Boot aus). Fuer das
// Boot, in dem man sitzt (Schlauchboot, Feuerwehrboot, aufgetauchtes U-Boot): vorn an beiden Bordwaenden kleine helle Spritzer, die
// seitlich, nach hinten und hoch wegfliegen, und hinter dem Heck alle paar Zehntel eine helle Scheibe, die auseinanderlaeuft und
// vergeht – je schneller, desto mehr, weiter und breiter. Groesse (g) und Masse je Boot; getaucht nichts.
const BS = { tropfen: [], wellen: [], tMat: null, wMat: null, wGeo: null, gT: 0, wT: 0 };
const BS_TROPFEN_MAX = 220, BS_WELLEN_MAX = 40;
function bsBauen(){
  if(BS.tMat) return;
  BS.tMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.85, depthWrite: false });
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 8, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  BS.wMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 });
  BS.wGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}
function bsTropfen(x, z, vx, vy, vz, s){
  bsBauen();
  let t = BS.tropfen.find(q => !q.m.visible);
  if(!t){ if(BS.tropfen.length >= BS_TROPFEN_MAX) return; t = { m: new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), BS.tMat), v: new THREE.Vector3() };
    t.m.userData.deko = true; scene.add(t.m); BS.tropfen.push(t); }
  t.m.position.set(x, seaYAt(x, z) + 0.05, z); t.m.visible = true; t.t = 0; t.s = s; t.v.set(vx, vy, vz);
}
function bsWelle(x, z, rich, k, g){
  bsBauen();
  let w = BS.wellen.find(q => !q.m.visible);
  if(!w){ if(BS.wellen.length >= BS_WELLEN_MAX) return; w = { m: new THREE.Mesh(BS.wGeo, BS.wMat.clone()) }; w.m.renderOrder = 2; w.m.userData.deko = true; scene.add(w.m); BS.wellen.push(w); }
  w.m.position.set(x, seaYAt(x, z) + 0.06, z); w.m.rotation.y = rich; w.m.visible = true; w.t = 0; w.k = k; w.g = g;
}
// Lage des Boots, in dem man sitzt: Mitte, Fahrtrichtung (waagerecht), Fahrt laengs, halbe Laenge/Breite, Groesse der Spuren
function bootLage(){
  if(locale !== 'earth') return null;
  // Containerschiff (hafen.js, Live-Wunsch 04.11.2026: "Ringe hinten bei der Fahrt und die Wasserspritzer"): 96 x 26 m, Kurs psi
  // (vorwaerts = sin/cos psi wie hafen.js fahrtSchritt), Groesse der Spuren nach dem Rumpf
  const H = FS.hafen && FS.hafen.fahrt;
  if(H && H.aktiv) return { x: H.x, z: H.z, fx: Math.sin(H.psi), fz: Math.cos(H.psi), vor: H.v, halbL: 48, halbB: 12, g: 3.5, vRef: 18 };
  if(eva && eva.boat){ const b = eva.boat, v = eva.boatVel, fx = -Math.sin(eva.yaw), fz = -Math.cos(eva.yaw);
    return { x: b.position.x, z: b.position.z, fx, fz, vor: v ? v.x * fx + v.z * fz : 0, halbL: 2.1, halbB: 1.2, g: 0.45, vRef: DINGHY_VMAX }; }
  if(eva || !isWaterCraft()) return null;
  if(isSub() && state.pos.y < -3) return null;                       // getaucht: keine Gischt
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat), l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l, sub = isSub();
  return { x: state.pos.x, z: state.pos.z, fx, fz, vor: state.vel.x * fx + state.vel.z * fz, halbL: sub ? 41 : 8, halbB: sub ? 6 : 2.2,
           g: sub ? 2.2 : 1.1, vRef: (spec && spec.vMax) || 14 };
}
function updateBootSpuren(dt){
  if(locale !== 'earth'){ for(const t of BS.tropfen) t.m.visible = false; for(const w of BS.wellen) w.m.visible = false; return; }
  if(!dt) return;
  const B = bootLage();
  if(B){
    const v = Math.abs(B.vor), k = klemme(v / (B.vRef * 0.6), 0, 1), vor = B.vor >= 0 ? 1 : -1, rx = -B.fz, rz = B.fx, m = 0.6 + B.g * 0.4;
    BS.gT -= dt;
    if(v > 0.6 && BS.gT <= 0){
      BS.gT = 0.022 / (0.3 + k);                                     // bei voller Fahrt ~ 60 Spritzer pro Sekunde und Seite
      for(const seite of [-1, 1]){
        const lz = B.halbL * (0.55 + Math.random() * 0.3) * vor, q = seite * (B.halbB + 0.12);   // vorn, aussen an der Bordwand
        const x = B.x + B.fx * lz + rx * q, z = B.z + B.fz * lz + rz * q;
        const quer = (0.8 + Math.random() * 0.9) * (0.5 + k) * m, hoch = (0.8 + Math.random() * (0.4 + k)) * m, zur = (0.4 + k * 0.8) * m;
        bsTropfen(x, z, rx * seite * quer - B.fx * zur * vor, hoch, rz * seite * quer - B.fz * zur * vor, (0.6 + Math.random()) * (0.6 + B.g * 0.5));
      }
    }
    BS.wT -= dt;
    if(v > 0.8 && BS.wT <= 0){
      BS.wT = 0.16 / (0.4 + k);
      const hx = B.x - B.fx * (B.halbL + 0.5) * vor, hz = B.z - B.fz * (B.halbL + 0.5) * vor;
      bsWelle(hx, hz, Math.atan2(B.fx * vor, B.fz * vor), 0.3 + k * 0.6, B.g);
    }
  }
  for(const t of BS.tropfen) if(t.m.visible){
    t.t += dt; t.v.y -= 9.81 * dt; t.m.position.addScaledVector(t.v, dt);
    t.m.scale.setScalar(t.s * Math.max(0.15, 1 - t.t * 1.4));
    if(t.t > 0.7 || t.m.position.y < seaYAt(t.m.position.x, t.m.position.z) - 0.2) t.m.visible = false;
  }
  for(const w of BS.wellen) if(w.m.visible){
    w.t += dt; const a = w.t / 1.6, g = w.g || 1;
    w.m.scale.set((2.4 + a * 7 * (0.5 + w.k)) * g, 1, (1.6 + a * 3) * g);
    w.m.position.y = seaYAt(w.m.position.x, w.m.position.z) + 0.06;
    w.m.material.opacity = 0.6 * (0.4 + w.k) * (1 - a);
    if(a >= 1) w.m.visible = false;
  }
}

// ============================================================================================================================
// 19. Schlauchboot: kein Loch im Wasser hinter dem Heck (Wunsch 03.11.2026)
// ============================================================================================================================
// Die Engine blendet das Meer im Umriss des Schlauchboots aus (measureOpenHull / hullCut), damit kein Wasser im Boot steht. Je
// Laengsscheibe zaehlt dabei der linke und rechte Rand von allem, was dort liegt. Hinter dem Heckbrett ragen aber die beiden Schlaeuche
// weiter nach hinten, dazwischen haengt der Motor im offenen Wasser – das wurde als Bootsinneres gezaehlt und das Meer dort weg-
// geschnitten: ein Loch hinter dem Boot, durch das man in die Tiefe sah. Gemessen am Modell (C:/tmp/fz/dinghy_heck.js; Boot 4,2 m,
// Heck auf +z): Boden und Heckbrett enden bei z ~ 1,1, dahinter in der Mitte nur der Motor (Kopf bis 1,9 m hoch, Bein bis 0,1 m
// unter die Wasserlinie 0,42), die Schlaeuche reichen bis z ~ 2,05. Die Scheiben hinter DINGHY_HECK_Z gelten jetzt als zu.
// 1,0 statt 1,25 (Screenshot 03.11.2026, 13:01: hinter dem Heckbrett blieb ein Streifen offen): der Shader laesst eine offene Scheibe noch
// eine halbe Scheibe in die geschlossene hinein laufen. Scheiben sind 0,26 m lang – mit 1,0 sind ab z = 1,05 alle zu, offen bleibt es bis
// ~1,18 (Heckbrett bei ~1,1, der Bootsboden reicht bis ~1,2). Vorher war es bis ~1,44 offen: gut 30 cm Loch hinter dem Heck.
const DINGHY_HECK_Z = 1.0;
function dinghyHeckZu(h){
  if(!h || h.heckZu || !h.lr) return;
  h.heckZu = true;
  const L = (h.z1 - h.z0) / HULL_NS;
  for(let k = 0; k < HULL_NS; k++){
    if(h.z0 + (k + 0.5) * L <= DINGHY_HECK_Z) continue;
    for(let j = 0; j < HULL_NH; j++){ const n = j * HULL_NS + k; h.lr[n * 2] = 0; h.lr[n * 2 + 1] = 0; }
  }
}
const updateOpenHullHeck = updateOpenHull;
updateOpenHull = function(){
  if(typeof dinghyHull !== 'undefined') dinghyHeckZu(dinghyHull);
  if(eva && eva.boat && eva.boat.userData.hull) dinghyHeckZu(eva.boat.userData.hull);
  return updateOpenHullHeck.apply(this, arguments);
};

// ============================================================================================================================
// 20. Beim Uebergang ins Weltall gerade ausrichten (Wunsch 03.11.2026: "dreht sich das Raumschiff, manchmal schraeg, manchmal verkehrt
//     herum")
// ============================================================================================================================
// Mond, Mars und die Erde verlaesst man steil nach oben, und leaveGround / enterSpace behalten die Lage – im Weltall dreht die Kamera
// mit dem Schiff, also stand das Bild schraeg oder auf dem Kopf (Nase senkrecht, dazu die Schraeglage beim Steigen). Jetzt richtet es
// sich in RAUM_GERADE_T s weich aus: Kurs bleibt, Nase und Fluegel waagerecht, die Fahrt geht in die neue Nasenrichtung (wie Y in der
// Luft, geradeStart der Engine; das gilt im Weltall nicht, darum hier eigen). Zeigt die Nase fast senkrecht, kommt der Kurs aus dem
// Flieger-Oben (dorthin kippt er beim Aufrichten).
const RAUM_GERADE_T = 1.2;
const raumG = { an: false, t: 0, von: new THREE.Quaternion(), nach: new THREE.Quaternion() };
function raumGeradeStart(){
  if(eva) return;
  raumG.von.copy(state.quat);
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat);
  if(Math.hypot(f.x, f.z) < 0.15){ const u = new THREE.Vector3(0, 1, 0).applyQuaternion(state.quat); f.set(f.y > 0 ? -u.x : u.x, 0, f.y > 0 ? -u.z : u.z); }
  raumG.nach.setFromEuler(new THREE.Euler(0, Math.atan2(-f.x, -f.z), 0, 'YXZ'));
  raumG.an = true; raumG.t = 0;
}
function raumGeradeSchritt(dt){
  if(!raumG.an) return;
  if(eva || locale !== 'space'){ raumG.an = false; return; }
  raumG.t = Math.min(1, raumG.t + dt / RAUM_GERADE_T);
  const k = raumG.t * raumG.t * (3 - 2 * raumG.t);
  state.quat.copy(raumG.von).slerp(raumG.nach, k);
  const v = state.vel.length(); state.vel.set(0, 0, -v).applyQuaternion(state.quat);
  planeGroup.quaternion.copy(state.quat);
  if(raumG.t >= 1) raumG.an = false;
}
for(const n of ['leaveGround', 'enterSpace']){
  const orig = window[n];
  window[n] = function(){ const r = orig.apply(this, arguments); if(locale === 'space') raumGeradeStart(); return r; };
}
const stepPhysicsRaum = stepPhysics;
stepPhysics = function(dt){ const r = stepPhysicsRaum.apply(this, arguments); raumGeradeSchritt(dt); return r; };

// ============================================================================================================================
// 21. Radar je Flugzeug (Wunsch 03.11.2026): Feuer nur bei den Loeschfahrzeugen, Transall = Abwurfziel, Airbus = Zielflughafen
// ============================================================================================================================
// Die Engine zeigt in jedem Flugzeug die naechste brennende Stelle (activeTarget). Jetzt:
//   Canadair, Feuerwehrboot: das Feuer (Feuerwehrboot: alle erreichbaren, Abschnitt 16)
//   Transall: die Insel, auf die die Kisten sollen – rot = leer (erst auf einer Bahn laden), gelb = beladen. Liegt eine Kiste dort und
//             sind alle abgeworfen, kommt das naechste Ziel. Die Kisten zaehlt die Engine schon (updateCrates: cargoTarget.delivered).
//   Airbus:   der Flughafen, zu dem die Passagiere wollen – rot = noch nicht voll, gelb = voll. Steht er dort, kommt der naechste. Ein-
//             und ausgestiegen wird weiter auf JEDER Bahn (updatePax der Engine), das Ziel ist nur ein Vorschlag.
//   andere Flugzeuge: kein Ziel.
// Die Zielsuche ist die des frueheren Minispiels (spawnCargoTarget / spawnPaxTarget), aber ohne Ring, Zielmast, Pfeile und Daumen.
// Seit 04.11.2026 (Live-Wunsch): weisser Punkt, Ziel zufaellig. Airbus: steigt der erste Passagier ein, ist ein Zielflughafen geplant (jede
// andere Insel ausser der Godzilla-Insel); steigen alle aus – egal wo –, ist er weg, mit den naechsten kommt ein neues Ziel. Transall:
// mit dem Laden der Kisten eine Abwurf-Insel (keine Stadt); sind alle abgeworfen – egal wo –, ist sie weg, eine neue erst mit neuer Fracht.
const ZIEL_FARBE = '#ffffff';
function zufallsInsel(ausser, auchStadt){ const L = ARCHIPEL.filter(e => !e.godzilla && e.nr !== ausser && (auchStadt || !e.stadt)); return L.length ? L[Math.floor(Math.random() * L.length)].nr : null; }
function hierNr(){ const c = currentIslandCell(), e = c && FS.archipel.inselAn(c.cx, c.cz); return e ? e.nr : 0; }
function naechsteKopie(nr){                                    // Zelle und Lage der naechsten Kopie der Insel nr (Kacheln wiederholen sich)
  const e = ARCHIPEL[nr - 1], cx = e.zelle[0] + Math.round((state.pos.x / CELL - e.zelle[0]) / KACHEL) * KACHEL, cz = e.zelle[1] + Math.round((state.pos.z / CELL - e.zelle[1]) / KACHEL) * KACHEL;
  const info = islandInfo(cx, cz); return info ? { info, cx, cz, x: info.wx, z: info.wz } : null;
}
let paxZielNr = null, paxVorher = 0, frachtZielNr = null, kistenVorher = 0;
updateTransallMission = function(){
  if(!isTransall() || eva || locale !== 'earth') return;
  if(crateLoad > 0 && kistenVorher === 0) frachtZielNr = zufallsInsel(hierNr(), false);   // neue Fracht: neues Ziel
  if(crateLoad === 0 && crateQueue <= 0) frachtZielNr = null;                              // alles abgeworfen (egal wo): Ziel weg
  kistenVorher = crateLoad;
  const k = frachtZielNr && naechsteKopie(frachtZielNr);
  if(!k){ cargoTarget = null; return; }
  if(!cargoTarget || cargoTarget.nr !== frachtZielNr) cargoTarget = { nr: frachtZielNr, group: null, delivered: 0 };
  Object.assign(cargoTarget, { x: k.x, z: k.z, cx: k.cx, cz: k.cz, r: Math.min(90, k.info.radius * 0.55) });   // Engine zaehlt Treffer damit
};
updateAirbusMission = function(){
  if(!isAirbus() || eva || locale !== 'earth') return;
  if(paxLoad > 0 && paxVorher === 0) paxZielNr = zufallsInsel(hierNr(), true);            // erster Passagier an Bord: Ziel geplant
  if(paxLoad === 0) paxZielNr = null;                                                     // alle ausgestiegen (egal wo): Ziel weg
  paxVorher = paxLoad;
  paxTarget = paxZielNr ? naechsteKopie(paxZielNr) : null;
};
const activeTargetOrig = activeTarget;
activeTarget = function(){
  if(eva || locale !== 'earth') return activeTargetOrig.apply(this, arguments);
  if(isCanadair() || isBoat()) return activeTargetOrig.apply(this, arguments);
  if(isTransall()) return cargoTarget && cargoTarget.x !== undefined ? { x: cargoTarget.x, z: cargoTarget.z, col: ZIEL_FARBE } : null;
  if(isAirbus()) return paxTarget ? { x: paxTarget.x, z: paxTarget.z, col: ZIEL_FARBE } : null;
  return null;
};

// ============================================================================================================================
// 22. Schatten der Figur auf dem Boden, auf dem sie steht (Wunsch 03.11.2026: "auf dem Mond nur das hintere Drittel", Steg pruefen)
// ============================================================================================================================
// updateOvalShadow legt den Schatten zu Fuss auf surfaceY (Mond/Mars: das grobe Hoehenraster) bzw. an Land auf ISLAND_Y, ueber
// Wasser auf die Welle – die Figur steht aber auf evaFootY (exaktes Gelaende, Steg-Planken, Watzone). Auf dem Mond steckte die
// vordere Haelfte daher im Gelaende (depthTest), auf dem Steg lag der Schatten unter den Planken auf dem Wasser. Jetzt: zu Fuss
// (nicht schwimmend) auf evaFootY und nach der Neigung des Gelaendes gekippt (aus evaFootY in +-0,6 m); an einer Kante (Steg, Stufe:
// Hoehensprung > 0,3 m) waagerecht.
const SCHATTEN_NEIG_D = 0.6;
const _snU = new THREE.Vector3(0, 1, 0), _snN = new THREE.Vector3(), _snQ = new THREE.Quaternion(), _snE = new THREE.Euler();
const updateOvalShadowOrig = updateOvalShadow;
updateOvalShadow = function(){
  // die Neigung unten setzt die Quaternion; die Engine setzt rotation.x (-90 Grad) nur einmal beim Anlegen und je Bild nur rotation.z –
  // ohne Zuruecksetzen blieben Boot- und Fahrzeugschatten nach dem Einsteigen schief
  ovalShadow.rotation.set(-Math.PI / 2, 0, ovalShadow.rotation.z);
  const r = updateOvalShadowOrig.apply(this, arguments);
  if(!eva || eva.boat || eva.rover || eva.jet || !ovalShadow.visible || (FS.schwimm && FS.schwimm.aktiv)) return r;
  const p = eva.group.position, x = p.x, z = p.z, d = SCHATTEN_NEIG_D, y0 = evaFootY(x, z);
  if(p.y - y0 > SHADOW_MAXALT){ ovalShadow.visible = false; return r; }
  const hx = evaFootY(x + d, z) - evaFootY(x - d, z), hz = evaFootY(x, z + d) - evaFootY(x, z - d);
  const kante = Math.abs(hx) > 0.3 || Math.abs(hz) > 0.3;
  _snN.set(kante ? 0 : -hx / (2 * d), 1, kante ? 0 : -hz / (2 * d)).normalize();
  ovalShadow.position.set(x, y0 + SHADOW_LIFT, z);
  // Lage wie in der Engine (rotation.x = -90 Grad, rotation.z = Kurs), davor auf die Gelaendenormale gekippt
  _snE.set(-Math.PI / 2, 0, ovalShadow.rotation.z, 'XYZ');
  ovalShadow.quaternion.setFromUnitVectors(_snU, _snN).multiply(_snQ.setFromEuler(_snE));
  return r;
};

// ============================================================================================================================
// 23. Seeloewe und Robbe ziehen mit (Wunsch 03.11.2026: "man sollte immer Moewen, Seeloewen und Robben sehen koennen")
// ============================================================================================================================
// Die Engine setzt EIN Paar an den ersten Strand nahe dem Spieler (loewenPlatz, einmal gesucht und gemerkt) und laesst es dort fuer
// immer – auf jeder anderen Insel sah man keine. Jetzt: ist man weiter als LOEWE_UMZUG m vom Platz weg, wird das Paar abgeraeumt und
// sucht sich beim naechsten Bild den Strand nahe dem Spieler (wie beim ersten Mal, bis 400 m). Ein vom Spiel fest vorgegebener Platz
// (festPlatz) bleibt.
// Ruckel-Messung 01.01.2027 nachts: das Umziehen klonte das Paar jedes Mal neu (100..200 ms, Knochen-Texturen blieben liegen), und ohne
// Strand in der Naehe (ueber dem Meer, in der Stadt) suchte loewenPlatz JEDES Bild 624 Punkte ab (40..130 ms). Jetzt: das Paar zieht um
// (dieselben Tiere an den neuen Strand), gesucht wird nur in Inselnaehe und erst nach LOEWE_SUCH_M m Weg wieder (Flos 120-m-Idee).
const LOEWE_UMZUG = 450, LOEWE_SUCH_M = 120, LOEWE_SUCH_R = 420;   // m: loewenPlatz sucht bis 400 m weit
let _lwSuche = null;
function loewenInselNah(F){ const pcx = Math.round(F.x / CELL), pcz = Math.round(F.z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const I = islandInfo(pcx + dx, pcz + dz); if(I && Math.hypot(F.x - I.wx, F.z - I.wz) < I.radius + LOEWE_SUCH_R) return true; }
  return false; }
function loewenSuchen(F){                                      // neuer Platz oder null; gedrosselt nach Weg
  if(_lwSuche && Math.hypot(F.x - _lwSuche.x, F.z - _lwSuche.z) < LOEWE_SUCH_M) return null;
  _lwSuche = { x: F.x, z: F.z };
  if(!loewenInselNah(F)) return null;
  const S = strandleben, alt = S.platz; S.platz = null; const np = loewenPlatz(F);
  if(!np){ S.platz = alt; return null; }
  _lwSuche = null; return np;
}
const updateLoewenOrig = updateLoewen;
updateLoewen = function(dt, F){
  const S = strandleben, pl = S.platz;
  if(!S.festPlatz && F){
    if(pl && S.loewen.length && Math.hypot(F.x - pl.x, F.z - pl.z) > LOEWE_UMZUG){
      const np = loewenSuchen(F);                              // bis ein neuer Strand da ist, bleibt das Paar am alten (ausser Sicht unsichtbar)
      if(np) S.loewen.forEach((t, i) => { t.x = np.x + (i ? 2.2 : -1.6); t.z = np.z + (i ? -1.4 : 1.2); t.heim = { x: t.x, z: t.z }; t.zustand = 'liegen';
        t.t = 6 + Math.random() * 10 + i * 9; t.runde = 0; t.y = undefined; strandAct(t, i ? 'sleep' : 'sleep_side'); });
    } else if(!pl && !S.loewen.length && !loewenSuchen(F)) return;   // noch kein Paar: erst wenn ein Strand gefunden ist
  }
  return updateLoewenOrig.apply(this, arguments);
};
// Fehlersuche U-Boot (in der Browser-Konsole auf dem Steg: FS_NEU.ubootInfo())
FS.ubootInfo = function(){
  if(!eva) return { zuFuss: false, modell: MODEL_NAMES[currentModel] };
  const p = eva.group.position, s = stegBei(p.x, p.z);
  const sub = s && islandCells.get(s.R.cx + ',' + s.R.cz) && islandCells.get(s.R.cx + ',' + s.R.cz).userData.harborSub;
  let subLage = null;
  if(sub){ const w = sub.getWorldPosition(new THREE.Vector3()), vx = w.x - s.R.ox, vz = w.z - s.R.oz;
    subLage = { d: Math.round(vx * s.R.rx + vz * s.R.rz), q: +(vx * s.R.tx + vz * s.R.tz).toFixed(1), y: +w.y.toFixed(1) }; }
  return { modell: MODEL_NAMES[currentModel], istSub: isSub(), boot: !!eva.boat, schwimmt: !!(FS.schwimm && FS.schwimm.aktiv),
    steg: s ? { d: +s.d.toFixed(1), q: +s.q.toFixed(2), aufSteg: aufSteg(s, 0), gilt: stegGilt(s), figurY: +p.y.toFixed(2), stegY: +stegY(s.d).toFixed(2) } : 'kein Steg in der Naehe',
    feuerwehrbootNah: !!harborBoatNear(), ubootNah: !!harborSubNear(), ubootZone: [SUB_D - SUB_HALB - SUB_ZONE, SUB_D + SUB_HALB + SUB_ZONE],
    kulissenUboot: subLage || 'fehlt' };
};

// ============================================================================================================================
// 24. Archipel-Kachel: 16 Inseln, die Welt wiederholt sich (INSELWELT_KONZEPT.md, Phase 1 – 03.11.2026)
// ============================================================================================================================
// Statt endloser Zufallsinseln (islandInfo: ~55 % der 850-m-Zellen gewuerfelt) eine feste Liste von 16 Inseln auf einer Kachel aus
// KACHEL x KACHEL Zellen (10 x 10 = 8,5 km). Die Kachel wiederholt sich in alle Richtungen: Auf der Erde rechnet cellRnd jede Zelle
// vorher auf die Kachel um (Zelle modulo 10) – alles, was aus der Zelle gewuerfelt wird (Haeuser, Huegel, Steg-Winkel, Vorfeld-Seite,
// Raketen, Wracks, Traeger), wiederholt sich damit von selbst. Wer immer geradeaus fliegt, faehrt oder schwimmt, ist nach 8,5 km
// wieder am Anfang; es gibt keine Naht und keinen Sprung (die Koordinaten laufen weiter, der Inhalt wiederholt sich).
// Phase 1: Inhalt der Inseln noch wie bisher (gewuerfelt, jetzt je Kachelzelle fest); nur Lage, Groesse und Stadt kommen aus der Liste.
// Geprueft (C:/tmp/fz/archipel_check.js): mittlerer Abstand zum Nachbarn 1,78 km, engster Abstand Strand zu Strand 948 m (auch ueber
// den Kachelrand), die drei Staedte 5,7 .. 7,8 km auseinander. Auf Mond und Mars bleibt cellRnd unveraendert (Mondbasis-Platz).
const KACHEL = 10;
const kachel = (c) => ((c % KACHEL) + KACHEL) % KACHEL;
// zelle: Kachelzelle [x, z] · d: Versatz in der Zelle (Anteil von CELL) · r: Radius (m) · stadt: Wolkenkratzer · start: Startinsel
// Radien seit 03.11.2026 groesser (Platz fuer Bahnhof, Gleise und den Stadthafen): normale Inseln x1,4 (252..448 m), Staedte 480 m,
// Insel 17 300 m – kleinster Strand-Abstand weiter 656 m (C:/tmp/fz/archipel_gross.js).
const ARCHIPEL = [
  { zelle: [0, 0], d: [0, 0], r: 364, start: true },
  { zelle: [3, 0], d: [0.12, 0.18], r: 322 },
  { zelle: [5, 1], d: [0.1, -0.15], r: 420 },
  { zelle: [8, 0], d: [-0.1, 0.2], r: 480, stadt: true },
  { zelle: [1, 3], d: [0.2, -0.1], r: 280 },
  { zelle: [4, 2], d: [-0.15, 0.2], r: 350 },
  { zelle: [6, 3], d: [0.2, 0.15], r: 266 },
  { zelle: [9, 2], d: [0.05, 0.25], r: 308 },
  { zelle: [0, 5], d: [0.15, 0.1], r: 480, stadt: true },
  { zelle: [2, 6], d: [0.1, -0.2], r: 336 },
  { zelle: [5, 5], d: [-0.2, 0.05], r: 448 },
  { zelle: [7, 6], d: [0.15, -0.1], r: 252 },
  { zelle: [1, 8], d: [-0.1, 0.2], r: 322 },
  { zelle: [4, 8], d: [0.2, 0.1], r: 378 },
  { zelle: [6, 8], d: [0.1, 0.2], r: 480, stadt: true },
  { zelle: [9, 8], d: [-0.05, -0.15], r: 294 },
  { zelle: [8, 4], d: [0, 0.1], r: 300, godzilla: true },      // Insel 17: Riesen-Godzilla, nur Wildnis (inselwelt.js Abschnitt 8)
];
const ARCHIPEL_MAP = new Map(ARCHIPEL.map((e, i) => { e.nr = i + 1; return [e.zelle[0] + ',' + e.zelle[1], e]; }));
// Inselnamen (Wunsch 04.11.2026; die uebrigen bleiben vorerst "Insel n" und werden spaeter ergaenzt). Wolkenkratzerstaedte: 4, 9, 15.
// Die uebrigen (04.11.2026, ausgesucht nach Stil, ueber alle Kontinente): Hauptstaedte; Vulkan-/Berginseln bekamen Staedte an Vulkanen/Bergen.
const INSEL_NAME = { 1: 'München', 2: 'Mosbach (Baden)', 3: 'Jakarta', 4: 'Tokio', 5: 'Madeira', 6: 'Amman', 7: 'Hanoi', 8: 'Kairo', 9: 'Berlin',
  10: 'Manila', 11: 'Lima', 12: 'Binz', 13: 'Kathmandu', 14: 'Canberra', 15: 'Minneapolis', 16: 'Reykjavík' };   // 17 (Godzilla-Insel): Name folgt, der Nutzer ueberlegt sich etwas samt Entdeckungen
for(const e of ARCHIPEL) e.name = INSEL_NAME[e.nr] || null;
FS.inselName = (nr) => INSEL_NAME[nr] || ('Insel ' + nr);
FS.archipel = { KACHEL, ARCHIPEL, kachel, inselAn: (cx, cz) => ARCHIPEL_MAP.get(kachel(cx) + ',' + kachel(cz)) || null };
// Insel einer Zelle aus der Liste (die Weltlage folgt der echten Zelle: die Kopien stehen je Kachel versetzt)
_islandInfoCalc = function(cx, cz){
  const e = ARCHIPEL_MAP.get(kachel(cx) + ',' + kachel(cz)); if(!e) return null;
  return { isStart: cx === 0 && cz === 0, wx: (cx + e.d[0]) * CELL, wz: (cz + e.d[1]) * CELL, radius: e.r, nr: e.nr };
};
// Wuerfel je Zelle auf die Kachel umrechnen; Salt 99 (Stadt oder nicht) kommt fuer Inselzellen aus der Liste (< 0,10 = Stadt)
const cellRndOrig = cellRnd;
cellRnd = function(cx, cz, salt){
  if(locale === 'moon' || locale === 'mars') return cellRndOrig.apply(this, arguments);
  const kx = kachel(cx | 0), kz = kachel(cz | 0);
  if(salt === 99){ const e = ARCHIPEL_MAP.get(kx + ',' + kz); if(e) return e.stadt ? 0.05 : 0.5; }
  return cellRndOrig.call(this, kx, kz, salt);
};
// Alles, was schon mit der alten Welt gebaut oder gemerkt wurde, verwerfen – es baut sich in den naechsten Bildern neu auf
(function weltNeu(){
  for(const c of [_islandCache, _bldgCache, _subBerthCache, _rockCache, _parkCache, _xwpCache, _wreckCache]) c.clear();
  FS.steg.clear();
  refreshIslands();
  const shared = sharedGeos();
  for(const [, grp] of carrierCells) if(grp) dropFromScene(grp, shared);
  carrierCells.clear();
  for(const e of fleet) removePlane(e);
  fleet.length = 0;
  if(typeof clearSeaShips === 'function') clearSeaShips();
  if(typeof clearUwCells === 'function') clearUwCells();
  seabedAtX = null; seabedAtZ = null;                                   // Meeresboden mit den neuen Inseln neu rechnen
})();

// ============================================================================================================================
// 25. Heimat: Leuchtturm auf der Startinsel und Haus-Symbol auf dem Radar (03.11.2026: "woher weiss ich, welche die Startinsel ist –
//     sonst kann ich nicht testen, ob ich rundfliegen kann")
// ============================================================================================================================
// Jede Kopie der Startinsel (Kachelzelle 0,0) bekommt einen rot-weissen Leuchtturm (LT_H m, drehender Lichtkegel) am Inselrand,
// gegenueber dem Steg, nicht auf Bahn, Vorfeld oder an einem Haus. Er ist eine harte Grenze (hitsBuilding). Auf dem Radar zeigt ein
// kleines weisses Haus immer zur naechsten Kopie der Startinsel (ab 2.500 m am Rand der Scheibe = Richtung).
// Leuchtturm vorerst AUS (Wunsch 03.11.2026: 'die Leuchtturm-Idee nehme ich fuer spaeter mit') – nur das Haus auf dem Radar ist an
const LEUCHTTURM_AN = false;
const LT_H = 34, LT_R_UNTEN = 3.4, LT_R_OBEN = 2.3;
const leuchttuerme = new Map();                                  // Zelle -> { g, kegel, x, z } (Weltlage)
const LT_MAT = { rot: new THREE.MeshLambertMaterial({ color: 0xc8302a }), weiss: new THREE.MeshLambertMaterial({ color: 0xf2f0ea }),
  dunkel: new THREE.MeshLambertMaterial({ color: 0x2a2d33 }), glas: new THREE.MeshBasicMaterial({ color: 0xfff1b0 }),
  kegel: new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }) };
function leuchtturmBauen(){
  const g = new THREE.Group(), N = 5, seg = LT_H / N;
  for(let i = 0; i < N; i++){                                     // Ringe abwechselnd rot und weiss, nach oben schmaler
    const r0 = LT_R_UNTEN + (LT_R_OBEN - LT_R_UNTEN) * (i / N), r1 = LT_R_UNTEN + (LT_R_OBEN - LT_R_UNTEN) * ((i + 1) / N);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, seg, 20), i % 2 ? LT_MAT.weiss : LT_MAT.rot);
    m.position.y = seg * (i + 0.5); g.add(m);
  }
  const umgang = new THREE.Mesh(new THREE.CylinderGeometry(LT_R_OBEN + 0.9, LT_R_OBEN + 0.9, 0.4, 20), LT_MAT.dunkel); umgang.position.y = LT_H + 0.2; g.add(umgang);
  const laterne = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.8, 12), LT_MAT.glas); laterne.position.y = LT_H + 1.8; g.add(laterne);
  const dach = new THREE.Mesh(new THREE.ConeGeometry(2.3, 2.2, 12), LT_MAT.rot); dach.position.y = LT_H + 4.3; g.add(dach);
  // Lichtkegel: zwei lange, flache Kegel, die sich um die Laterne drehen
  const kegel = new THREE.Group(); kegel.position.y = LT_H + 1.8;
  for(const s of [1, -1]){ const k = new THREE.Mesh(new THREE.ConeGeometry(9, 160, 16, 1, true), LT_MAT.kegel); k.rotation.z = s * Math.PI / 2; k.position.x = s * 80; kegel.add(k); }
  g.add(kegel);
  g.traverse(o => { if(o.isMesh && o.material !== LT_MAT.kegel) o.castShadow = true; });
  return { g, kegel };
}
// Platz: am Inselrand (radius * 0.9), gegenueber dem Steg, frei von Bahn, Vorfeld und Haeusern
function leuchtturmPlatz(cx, cz, info){
  const R = stegRahmen(cx, cz), basis = R ? Math.atan2(R.rz, R.rx) + Math.PI : 0, pk = parkLocal(cx, cz), haus = islandBuildings(cx, cz) || [];
  const rwHalb = Math.min(260, info.radius * 1.4) / 2;
  for(let k = 0; k < 24; k++){
    const a = basis + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, r = info.radius * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if(Math.abs(x) < 40 && Math.abs(z) < rwHalb + 60) continue;                      // Bahn samt Anflug
    if(pk && inParkLocal(pk, x, z, 20)) continue;                                      // Vorfeld
    if(R){ const d = Math.atan2(Math.sin(a - (basis - Math.PI)), Math.cos(a - (basis - Math.PI))); if(Math.abs(d) < 0.5) continue; }   // Steg
    if(haus.some(b => Math.hypot(b.x - x, b.z - z) < 25)) continue;                  // Haus, Huegel, Turm
    return { x, z };
  }
  return null;
}
const buildIslandHeimat = buildIsland;
buildIsland = function(cx, cz){
  const g = buildIslandHeimat.apply(this, arguments);
  const e = FS.archipel.inselAn(cx, cz), info = LEUCHTTURM_AN && g && e && e.start ? islandInfo(cx, cz) : null;
  if(info){ const p = leuchtturmPlatz(cx, cz, info);
    if(p){ const L = leuchtturmBauen(); L.g.position.set(p.x, ISLAND_Y, p.z); g.add(L.g); leuchttuerme.set(cx + ',' + cz, { g: L.g, kegel: L.kegel, x: info.wx + p.x, z: info.wz + p.z, insel: g }); } }
  return g;
};
// harte Grenze: Turm (bis LT_H + 5 m), etwas Rand
const hitsBuildingHeimat = hitsBuilding;
hitsBuilding = function(x, y, z){
  if(hitsBuildingHeimat.apply(this, arguments)) return true;
  if(locale !== 'earth') return false;
  for(const [, L] of leuchttuerme) if(y < ISLAND_Y + LT_H + 5 && Math.hypot(x - L.x, z - L.z) < LT_R_UNTEN + 0.6) return true;
  return false;
};
function updateLeuchttuerme(dt){
  for(const [key, L] of leuchttuerme){
    if(islandCells.get(key) !== L.insel){ leuchttuerme.delete(key); continue; }
    L.kegel.rotation.y += dt * 0.9;
  }
}
// Radar (Live-Wunsch 04.11.2026): zu Fuss ist es aus (CSS body.zufuss, hudKlassen); im Boot/Segelboot/auf dem Brett kein Flugzeug-Symbol mehr (man hat das Fahrzeug
// gewechselt, das abgestellte Flugzeug war nur noch ein Punkt, von dem man wegfuhr); (das weisse Haus zur Heimatinsel ist weg).
const footTargetsFS = footTargets;
footTargets = function(){
  if(locale !== 'earth') return footTargetsFS.apply(this, arguments);
  const z = FS.hafen && FS.hafen.radarZiel && FS.hafen.radarZiel();      // im Frachtschiff: der Zielhafen (gelb)
  if(!z || !eva) return [];
  // Die Engine misst draussen (eva) im Fussgaenger-Massstab (500 m = Rand), im Fahrzeug mit 2500 m: der Punkt wird auf ein Fuenftel
  // der Entfernung gemeldet – so zeigt das Radar im Frachtschiff denselben Massstab wie im Flugzeug und das Feuerwehrboot
  const p = eva.group.position;
  return [{ x: p.x + (z.x - p.x) / 5, z: p.z + (z.z - p.z) / 5, col: '#ffd84a' }];
};
// (bis 04.11.2026 hier ein weisser Punkt zur Godzilla-Insel – entfernt: "diese Insel gilt es zu finden")

// ============================================================================================================================
// Jedes Bild (nach der Kamera): Start, Platzhalter, Bahnsperre, Warp, Y
// ============================================================================================================================
const updateCameraOrig = updateCamera;
updateCamera = function(){
  const r = updateCameraOrig.apply(this, arguments);
  FS.bild++;
  if(!FS.gestartet && ((astronautTemplate && (!window.FGR_GLB || (FS.fig && FS.fig.obj))) || FS.bild > 600)) fsStart();   // mit der Figur (fgr.js), sobald sie geladen ist
  if(istPlatzhalter()){ planeGroup.visible = false; if(typeof planeShadow !== 'undefined') planeShadow.visible = false; }
  sperreRechnen();
  updateWarpStreifen(ws.dt); ws.dt = 0;
  updateY(dtCam || 0);
  updateMoewen(dtCam || 0);
  updateBootSpuren(dtCam || 0);
  updateLeuchttuerme(dtCam || 0);
  hudKlassen();
  ladebildSchritt();
  return r;
};
})();
