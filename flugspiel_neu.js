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
startCurtain(30);                                              // schwarz, bis der Astronaut geladen ist (fsStart hebt ihn auf)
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
  refreshIslands();                                            // der X-Wing steht jetzt auch auf dem Vorfeld
  showBig(''); flashFade(1.2);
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
const makeParkedPlaneOrig = makeParkedPlane;
makeParkedPlane = function(name){
  if(!name) return null;
  if(name === MODEL_NAMES[currentModel] && !istPlatzhalter()) return null;
  return makeParkedPlaneOrig.apply(this, arguments);
};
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
    for(const s of parkSlots(cx, cz)){
      const wx = info.wx + s.x, wz = info.wz + s.z, d = Math.hypot(p.x - wx, p.z - wz);
      if(d >= PARK_BOARD_R || d >= bd) continue;
      const nm = parkPlaneAt(cx, cz, s.row * nRow + s.idx, 0);
      if(!nm || eigenFehlt(nm) || !glbTemplates[nm]) continue;
      bd = d; best = { name: nm, x: wx, z: wz, dist: d, cx, cz };
    }
  }
  return best;
};
// Einsteigen: kurze Blende, dann sitzt man im neuen Flugzeug auf der Bahn (evaBoardParked der Engine setzt es dorthin)
const evaBoardParkedOrig = evaBoardParked;
evaBoardParked = function(){
  FS.ohneFlieger = false;
  const r = evaBoardParkedOrig.apply(this, arguments);
  planeGroup.visible = true;
  flashFade(0.8);
  return r;
};
// Den Platzhalter kann man nicht besteigen
const evaCanBoardOrig = evaCanBoard;
evaCanBoard = function(){ if(istPlatzhalter()) return false; return evaCanBoardOrig.apply(this, arguments); };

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
  B: 3.0,          // Breite
  dSand: -10,      // Beginn: flache Planken auf dem Sand
  dRampe0: -4,     // Rampe vom Sand hinauf ...
  dRampe1: 5,      // ... bis auf Steghoehe
  dEnde: 112,      // Ende draussen
  H: 2.0,          // Plankenhoehe ueber dem Meeresspiegel (die Duenung der Engine ist hoeher als in den Spielen)
  RAND: 0.35,      // so weit vom Rand bleibt man (Koerper)
};
const BOOT_D = 14, BOOT_Q = STEG.B / 2 + BOAT_HALF_W + 1.2;            // Feuerwehrboot rechts, vorn
const SUB_HALB = 31;                                                   // halbe Laenge des U-Boots (Modell 60 m)
const SUB_D = 75, SUB_Q = -(STEG.B / 2 + SUB_HALF_W + 1.5);            // U-Boot links, weiter draussen
const BOOT_ZONE = 8.5;                                                 // Y fuers Boot: so nah an der Bootsmitte
const SUB_ZONE = 3;                                                    // Y fuers U-Boot: so nah am Rumpf
// Stand: Bootszone endet bei d = 22,5, Schlauchboot (fgr.js) 24,5..31,5, U-Boot-Zone beginnt bei d = 41 (SUB_D - SUB_HALB - SUB_ZONE) – nie beide Y zugleich.
function stegRahmen(cx, cz){
  const key = cx + ',' + cz;
  if(FS.steg.has(key)) return FS.steg.get(key);
  const info = islandInfo(cx, cz);
  let R = null;
  if(info){
    const ang = -Math.PI / 2 + (cellRnd(cx, cz, 46) - 0.5) * 1.2;      // wie harborLocal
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
const aufSteg = (s, rand) => !!s && s.d >= STEG.dSand && s.d <= STEG.dEnde && Math.abs(s.q) < STEG.B / 2 - (rand || 0);
// Gilt der Steg fuer den, der gerade hier steht? Wer im Wasser ist (Schlauchboot, schwimmt), faehrt darunter durch; die flache
// Rampe am Strand kann man immer betreten.
function stegGilt(s){
  if(!aufSteg(s, 0)) return false;
  if(!eva || eva.boat) return s.d <= 0;
  const y = eva.group.position.y;
  return s.d <= 0 || y > stegY(s.d) - 0.6;
}

FS.stegBei = stegBei; FS.aufSteg = aufSteg; FS.stegGilt = stegGilt;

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
  const pa = new THREE.InstancedMesh(STEG_GEO.planke, STEG_MAT.planke, Math.ceil(nPl / 2)), pb = new THREE.InstancedMesh(STEG_GEO.planke, STEG_MAT.planke2, Math.ceil(nPl / 2));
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
  for(const d of [SUB_D - 22, SUB_D, SUB_D + 22]) bal.push([d, -(STEG.B / 2 - 0.3), STEG.H + 0.25, 0.24, 0.5, 0.24]);
  const bi = new THREE.InstancedMesh(STEG_GEO.balken, STEG_MAT.dunkel, bal.length);
  bal.forEach(([d, q, y, sx, sy, sz], i) => setze(bi, i, d, q, y, sx, sy, sz));
  g.add(bi);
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
  if(art === 'Boat'){ const w = stegLokal(s.R, BOOT_D, BOOT_Q); if(Math.hypot(p.x - s.R.info.wx - w.x, p.z - s.R.info.wz - w.z) < BOOT_ZONE) return { cx: s.R.cx, cz: s.R.cz }; return null; }
  if(Math.abs(s.d - SUB_D) < SUB_HALB + SUB_ZONE) return { cx: s.R.cx, cz: s.R.cz };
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
    const s = stegBei(x, z); if(s && stegGilt(s)) return stegY(s.d);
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
  const s = stegBei(state.pos.x, state.pos.z); if(!s) return null;
  const d = art === 'Boat' ? BOOT_D : SUB_D, q = art === 'Boat' ? BOOT_Q : SUB_Q;
  const w = stegLokal(s.R, d, q);
  if(Math.hypot(state.pos.x - s.R.info.wx - w.x, state.pos.z - s.R.info.wz - w.z) > (art === 'Boat' ? 14 : 30)) return null;
  return { art, R: s.R, d, q };
}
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
  refreshIslands(); jetSnapCam(); flashFade(0.6);
  showBig('\u{1F9D1}\u{200D}\u{1F680}'); bigTimer = 1.2;
}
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
  const hb = harborBoatNear(); if(hb){ const i = islandInfo(hb.cx, hb.cz), b = harborBoatLocal(hb.cx, hb.cz); return _yp.set(i.wx + b.x, 7, i.wz + b.z); }
  const hs = harborSubNear();
  if(hs){ const p = eva.group.position, s = stegBei(p.x, p.z), w = stegLokal(s.R, klemme(s.d, SUB_D - SUB_HALB + 4, SUB_D + SUB_HALB - 4), SUB_Q * 0.75);
    return _yp.set(s.R.info.wx + w.x, 13, s.R.info.wz + w.z); }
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
const FIG_R = 0.3, FIG_H = 1.8;
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _bb = new THREE.Box3();
function teileVon(obj){
  if(obj.userData.fsTeile) return obj.userData.fsTeile;
  const T = []; obj.updateMatrixWorld(true);
  let skin = false; obj.traverse(o => { if(o.isSkinnedMesh) skin = true; });
  if(skin){
    _inv.copy(obj.matrixWorld).invert();
    const b = new THREE.Box3(); for(const p of orcaPunkte(obj)) b.expandByPoint(_v.copy(p).applyMatrix4(_inv));
    T.push({ mesh: obj, box: b });
  } else obj.traverse(o => {
    if(!o.isMesh || !o.geometry || !o.visible) return;
    const m = o.material; if(m && m.transparent && m.depthWrite === false) return;   // Schatten, Glanz, Effekte
    if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox; if(b.isEmpty()) return;
    T.push({ mesh: o, box: b });
  });
  // Mittelpunkt und Radius des ganzen Objekts fuer die schnelle Vorpruefung
  _bb.setFromObject(obj); const c = _bb.getCenter(new THREE.Vector3());
  obj.userData.fsTeile = T; obj.userData.fsMitte = obj.worldToLocal(c.clone()); obj.userData.fsR = _bb.getSize(_v).length() / 2 + 1;
  return T;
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
// Steckt eine Saeule (Fuss fy, Hoehe FIG_H, Radius FIG_R) bei (x, z) in einem Teil? Gibt die groesste Eindringtiefe (> 0 = steckt).
const _c = new THREE.Vector3();
function steckt(x, fy, z, L){
  let tief = 0;
  for(const o of L){
    if(!o.parent) continue;
    const T = teileVon(o);
    _c.copy(o.userData.fsMitte); o.localToWorld(_c);
    if(Math.hypot(x - _c.x, z - _c.z) > o.userData.fsR + FIG_R) continue;
    for(const t of T){
      t.mesh.updateWorldMatrix(true, false);
      _inv.copy(t.mesh.matrixWorld).invert();
      const s = Math.max(1e-6, t.mesh.matrixWorld.getMaxScaleOnAxis()), r = FIG_R / s, b = t.box;
      for(let h = 0.25; h <= FIG_H; h += 0.5){
        _v.set(x, fy + h, z).applyMatrix4(_inv);
        const e = Math.min(_v.x - b.min.x + r, b.max.x + r - _v.x, _v.y - b.min.y, b.max.y - _v.y, _v.z - b.min.z + r, b.max.z + r - _v.z);
        if(e > 0) tief = Math.max(tief, e * s);
      }
    }
  }
  return tief;
}
FS.steckt = (x, z) => steckt(x, evaFootY(x, z), z, grenzObjekte());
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
  return neu > 0 && neu > S.jetzt - 1e-4;                     // steckt er schon, darf er hinaus (nie verhaken)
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
const MOEWE_FLUG_B = 1.6, SITZ_L = 0.7, SCHEU_R = 3.5, MOEWE_BOGEN_H = 9, MOEWE_SICHT = 500, MOEWE_ANIM = 180, MOEWEN_MAX = 60, SITZ_MAX = 90;
const kreiser = new Set(), sitzer = new Set();
FS.moewen = { kreiser, sitzer };
function inselMoewenAn(g, cx, cz){
  const info = islandInfo(cx, cz); if(!info || !window.MOEWE_FLUG_GLB) return;
  const key = cx + ',' + cz, rnd = zufall(1009 + Math.abs((cx * 73856093) ^ (cz * 19349663)) % 100000);
  vorlage('flug', window.MOEWE_FLUG_GLB, MOEWE_FLUG_B, 'x', (v) => {
    if(islandCells.has(key) && islandCells.get(key) !== g) return;   // Insel inzwischen verworfen (synchron: noch nicht eingetragen)
    const n = 3 + Math.floor(rnd() * 3), dreh = rnd() < 0.5 ? 1 : -1;
    for(let i = 0; i < n && kreiser.size < MOEWEN_MAX; i++){
      const o = tierNeu(v, g, rnd), a0 = rnd() * Math.PI * 2, rr = info.radius * (0.6 + rnd() * 0.6);
      o.kreis = { x: Math.cos(a0) * rr * 0.3, z: Math.sin(a0) * rr * 0.3, r: 25 + rnd() * 45, y: 14 + rnd() * 20, w: dreh * (7 + rnd() * 3) / 50, a: rnd() * Math.PI * 2, hub: 1 + rnd() * 2, t: rnd() * 10 };
      o.insel = g; o.zelle = key; kreiser.add(o);
    }
  });
  if(!window.MOEWE_SITZ_GLB) return;
  vorlage('sitz', window.MOEWE_SITZ_GLB, SITZ_L, 'z', (v) => {
    if(islandCells.has(key) && islandCells.get(key) !== g) return;   // Insel inzwischen verworfen (synchron: noch nicht eingetragen)
    const R = stegRahmen(cx, cz), stegWinkel = R ? Math.atan2(R.rz, R.rx) : 99;
    const gruppen = 2 + Math.floor(rnd() * 3);
    for(let gi = 0; gi < gruppen; gi++){
      let a = rnd() * Math.PI * 2;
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
  return r;
};
})();
