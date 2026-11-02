// Flugspiel – die neue Spielfigur FGR (Live-Wunsch 02.11.2026: "der Astronaut soll komplett ersetzt werden"). Laedt nach
// flugspiel_neu.js (nur im Flugspiel, hinter dem Engine-Block). Die KI-Flieger behalten den Astronauten.
// Modell: eigenes Foto -> Gemini -> MakerWorld -> Mixamo (24 Clips, 60 fps, C:\tmp\fgr\merge.py) -> fgr_glb.js (FGR_GLB).
//
//   Linker Stick: stehen (Breathing Idle), gehen, langsam laufen, rennen – nach dem Ausschlag
//   A / Leertaste: springen; im Lauf: Sprinting Forward Roll
//   B: hinknien / aufstehen
//   X: Headspin (Start, drehen, Ende)
//   Y: einsteigen (wo ein gelbes Y steht), sonst Backflip
//   Schlauchboot: Y, wenn es steht = aussteigen und schwimmen (am Steg: auf den Steg); schwimmend Y neben ihm = wieder hinein;
//                 Land beruehrt = ausgestiegen (Engine). Am Steg liegt hinter dem Feuerwehrboot ein Schlauchboot. Ins U-Boot nur mit Y
//                 (Schlauchboot steht am Rumpf) – nicht mehr beim Dagegenfahren.
//   Absprung: B in jedem Flugzeug (in der Luft; im Weltall bleibt B beim X-Wing der Laser) – auch aus dem abstuerzenden Flugzeug
//   KI-Flieger: harte Grenze; wer dagegen fliegt, stuerzt ab (keine Steuerung mehr), der KI-Flieger auch. Danach zu Fuss aufs Vorfeld.
//   X in Canadair und Transall: Wasser bzw. Kisten abwerfen (Controller X, Tastatur X); sonst hat X im Fahrzeug keine Aufgabe
//             (kein Vollgas mehr – das geht mit dem rechten Stick und an der Tastatur mit Shift). Y in der Luft: Geraderichten (Engine). – erst ~2 s Falling, dann Flying (gesteuert:
//             Stick links/rechts drehen, vor = schneller), ab FALLSCHIRM_AUF m ueber dem Boden der Fallschirm (Hanging, gesteuert).
//             B oeffnet ihn auch frueher. Gelandet steht man zu Fuss da, im Wasser im Schlauchboot; das Flugzeug steht wieder auf dem Vorfeld.
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS || !window.FGR_GLB) return;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// ============================================================================================================================
// Figur laden: ein Objekt mit Skelett – wird nie geklont, sondern in die jeweilige Gruppe umgehaengt
// ============================================================================================================================
const FIG_H = 1.76;
const EINMAL = ['jump', 'roll', 'kneel', 'backflip', 'headspin_start', 'headspin_end', 'frontflip', 'aerial_evade'];
const fig = FS.fig = { obj: null, mixer: null, acts: {}, cur: null, weg: {}, aktion: null, aktT: 0, kniet: false, ausschlag: 0, tempo: 0, hs: null, hsN: 0 };
(function laden(){
  const bin = atob(window.FGR_GLB.split(',')[1]), u = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gltf) => {
    const obj = gltf.scene;
    obj.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    obj.scale.multiplyScalar(FIG_H / Math.max(0.001, size.y));
    obj.updateMatrixWorld(true);
    obj.position.y -= new THREE.Box3().setFromObject(obj).min.y;          // Fuesse auf y = 0
    obj.rotation.y = Math.PI;                                              // Modell schaut +Z, Engine erwartet -Z
    obj.traverse(o => { if(!o.isMesh) return; o.castShadow = true; o.frustumCulled = false;
      if(o.material){ o.material.metalness = 0; o.material.roughness = 0.85; } });   // FBX2glTF setzt metallic 0,4 (speckig)
    const wrap = new THREE.Group(); wrap.add(obj);
    fig.obj = wrap; fig.inner = obj; fig.s = obj.scale.x;
    fig.mixer = new THREE.AnimationMixer(obj);
    const jA = (gltf.parser && gltf.parser.json && gltf.parser.json.animations) || [];
    for(const clip of gltf.animations){
      const a = fig.acts[clip.name] = fig.mixer.clipAction(clip);
      if(EINMAL.includes(clip.name)){ a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
      const j = jA.find(x => x.name === clip.name); if(j && j.extras && j.extras.weg) fig.weg[clip.name] = j.extras.weg;   // [x, z] in m (Modell)
    }
    figurAnim('idle');
  }, (e) => console.warn('FGR-Figur:', e));
})();
function figurAnim(name, blend, tempo){
  const a = fig.acts[name]; if(!a) return;
  if(tempo !== undefined) a.timeScale = tempo;
  if(fig.cur === name) return;
  const alt = fig.cur && fig.acts[fig.cur];
  for(const n in fig.acts){ const b = fig.acts[n]; if(b !== a && b !== alt) b.stop(); }
  a.reset(); a.setEffectiveWeight(1); a.play();
  if(alt) alt.crossFadeTo(a, blend || 0.25, false);
  fig.cur = name;
}
function neuStarten(name, blend, tempo){ if(fig.cur === name) fig.cur = 'neu'; figurAnim(name, blend, tempo); }
// Jedes Bild: die Figur steckt in der Gruppe des Spielers (die Engine baut sie beim Aussteigen mit dem Astronauten neu)
function figurWache(){
  if(!fig.obj || SP.aktiv || !eva || !eva.group) return;
  if(fig.obj.parent !== eva.group){ eva.group.clear(); eva.group.add(fig.obj); }
  fig.obj.visible = true;
}

// ============================================================================================================================
// Zu Fuss: Tempo nach Stick-Ausschlag, Tasten
// ============================================================================================================================
// Ausschlag bis 0,4 gehen (bis 1,6 m/s), bis 0,75 langsam laufen (bis 3,6 m/s), darueber rennen (bis EVA_SPEED 6 m/s)
function tempoAus(a){
  if(a <= 0.05) return 0;
  if(a <= 0.4) return 0.6 + (a - 0.05) / 0.35 * 1.0;
  if(a <= 0.75) return 2.2 + (a - 0.4) / 0.35 * 1.4;
  return 4.2 + (a - 0.75) / 0.25 * (EVA_SPEED - 4.2);
}
const ROLL_HUB = 0.3;                                       // m: die Rolle ist ein kleiner Sprung (wie im Geheimland, ERD_ROLLE)
const ROLL_V = Math.sqrt(2 * 9.81 * ROLL_HUB);
const HS_DREHUNGEN = 3;                                     // Headspin: so oft dreht er sich zwischen Start und Ende
const updEvaVorher = updateEva;
updateEva = function(dt, inp){
  if(!eva || SP.aktiv) return updEvaVorher.apply(this, arguments);
  inp = inp || {};
  if(eva.boat || eva.rover || eva.jet){ fig.ausschlag = 0; fig.tempo = 0; fig.aktion = null; fig.kniet = false; return updEvaVorher.apply(this, arguments); }
  if(sw.aktiv){ schwimmUpdate(dt, inp); return; }
  const roh = -(inp.pitch || 0), a = Math.abs(roh), dreh = Math.abs(inp.yaw || 0);
  if(fig.kniet && (a > 0.3 || dreh > 0.5)) aufstehen();
  if(fig.aktion === 'roll') return updEvaVorher.call(this, dt, { pitch: -fig.rollV / EVA_SPEED, yaw: (inp.yaw || 0) * 0.3 });
  if(fig.aktion === 'headspin' && fig.hs === 'mitte' && a > 0.3) headspinEnde();   // Stick: aufhoeren
  if((fig.aktion && fig.aktion !== 'jump') || fig.kniet){ fig.ausschlag = 0; fig.tempo = 0; return updEvaVorher.call(this, dt, {}); }
  fig.ausschlag = a; fig.tempo = tempoAus(a);
  return updEvaVorher.call(this, dt, Object.assign({}, inp, { pitch: -Math.sign(roh) * fig.tempo / EVA_SPEED }));
};
// A springen (im Lauf: Rolle), B knien, X Headspin, Y Backflip (wenn es nichts zum Einsteigen gibt)
const evaJumpOrig = evaJump;
function frei(){ return eva && !eva.boat && !eva.rover && !eva.jet && !sw.aktiv && !SP.aktiv && fig.obj; }
function springen(){
  if(!frei() || fig.aktion || fig.kniet || !eva.onGround) return;
  if(fig.tempo > 3.0 && fig.acts.roll){
    fig.aktion = 'roll'; fig.aktT = 0; fig.rollV = klemme(fig.tempo, 3.2, EVA_SPEED);
    eva.vy = ROLL_V; eva.onGround = false; evaJumpFrom = eva.group.position.clone(); evaJumpDist = 0;
    neuStarten('roll', 0.12, 1);
  } else if(fig.acts.jump){
    fig.aktion = 'jump'; fig.aktT = 0;
    evaJumpOrig();
    neuStarten('jump', 0.12, 1);
    const A = fig.acts.jump, g = (typeof GRAV_AT !== 'undefined' && GRAV_AT[locale]) || 9.81, flug = 2 * Math.max(0.5, eva.vy) / g;
    A.timeScale = klemme(A.getClip().duration / (flug + 0.9), 0.15, 1);    // nur strecken (Mond, Mars), nie beschleunigen
  }
}
function hinknien(){ if(!frei() || fig.aktion || !eva.onGround || !fig.acts.kneel) return; fig.kniet = true; figurAnim('kneel', 0.35, 1); }
function aufstehen(){ fig.kniet = false; figurAnim('idle', 0.4, 1); }
evaActionB = function(){ if(!frei() || fig.aktion) return; if(fig.kniet) aufstehen(); else hinknien(); };
function backflip(){
  if(!frei() || fig.aktion || !eva.onGround || !fig.acts.backflip) return;
  if(fig.kniet) fig.kniet = false;
  fig.aktion = 'backflip'; fig.aktT = 0; fig.wegAlt = 0; neuStarten('backflip', 0.2, 1);
}
function headspin(){
  if(!frei() || fig.aktion || !eva.onGround || !fig.acts.headspin_start) return;
  if(fig.kniet) fig.kniet = false;
  fig.aktion = 'headspin'; fig.hs = 'start'; fig.aktT = 0; fig.hsN = 0; neuStarten('headspin_start', 0.25, 1);
}
function headspinEnde(){ fig.hs = 'ende'; fig.aktT = 0; neuStarten('headspin_end', 0.15, 1); }
// Weg eines Clips (extras.weg: Hueftweg am Ende, im Modell +z = vorn, +x = links) gleichmaessig ueber den Clip verteilt
function wegSchieben(clip, anteilJetzt){
  const w = fig.weg[clip]; if(!w || !eva) return;
  const d = anteilJetzt - (fig.wegAlt || 0); fig.wegAlt = anteilJetzt; if(d <= 0) return;
  const vor = w[1] * d, seit = w[0] * d, y = eva.yaw, g = eva.group.position;
  const nx = g.x - Math.sin(y) * vor - Math.cos(y) * seit, nz = g.z - Math.cos(y) * vor + Math.sin(y) * seit;
  if(evaSolid(nx, nz) && !hitsBuilding(nx, evaFootY(nx, nz) + 1, nz, false)){ g.x = nx; g.z = nz; if(eva.onGround) g.y = evaFootY(nx, nz); }
}
function aktionSchritt(dt){
  fig.aktT += dt;
  const n = fig.aktion;
  if(n === 'jump'){
    const A = fig.acts.jump, D = A.getClip().duration;
    if(!eva.onGround && A.time > D * 0.55) A.timeScale = 0.001;              // in der Luft die Pose halten (Mond, Mars, vom Steg)
    if(eva.onGround && A.timeScale < 0.01) A.timeScale = 1;                  // gelandet: der Rest normal
    if(eva.onGround && fig.aktT > 0.35 && (A.time >= D - 0.25 || (fig.ausschlag > 0.1 && fig.aktT > 0.7))) fig.aktion = null;
    return;
  }
  if(n === 'roll'){ const A = fig.acts.roll; if(A.time >= A.getClip().duration - 0.15 && eva.onGround) fig.aktion = null; return; }
  if(n === 'backflip'){ const A = fig.acts.backflip, D = A.getClip().duration; wegSchieben('backflip', Math.min(1, A.time / D));
    if(A.time >= D - 0.3){ fig.aktion = null; fig.wegAlt = 0; } return; }
  if(n === 'headspin'){
    if(fig.hs === 'start'){ const A = fig.acts.headspin_start; if(A.time >= A.getClip().duration - 0.15){ fig.hs = 'mitte'; fig.aktT = 0; figurAnim('headspin', 0.15, 1); } }
    else if(fig.hs === 'mitte'){ const D = fig.acts.headspin.getClip().duration; if(fig.aktT >= D * HS_DREHUNGEN) headspinEnde(); }
    else { const A = fig.acts.headspin_end; if(A.time >= A.getClip().duration - 0.2){ fig.aktion = null; fig.hs = null; } }
  }
}
// Tasten: A und X liest die Engine zu Fuss nicht (A = Schubbremse, X = Vollgas, Leertaste = Vollschub – nur im Fahrzeug)
const tasten = { a: false, x: false, prevA: true, prevX: true };
addEventListener('keydown', e => { if(e.repeat) return; if(e.code === 'Space') tasten.a = true; if(e.code === 'KeyX') tasten.x = true; });
function tastenLesen(){
  let a = false, x = false;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ a = !!(gp.buttons[0] && gp.buttons[0].pressed); x = !!(gp.buttons[2] && gp.buttons[2].pressed); }
  const neuA = (a && !tasten.prevA) || tasten.a, neuX = (x && !tasten.prevX) || tasten.x;
  tasten.prevA = a; tasten.prevX = x; tasten.a = tasten.x = false;
  if(neuA) springen();
  if(neuX) headspin();
}
// Zu Fuss stellen Leertaste/X den Schub des (unsichtbaren oder abgestellten) Flugzeugs nicht um; X startet keinen X-Wing
const readInputOrig = readInput;
readInput = function(){ const thr = state.throttle, zuFuss = !!(eva && !eva.boat); const r = readInputOrig.apply(this, arguments); if(zuFuss) state.throttle = thr; return r; };
const boostDruckOrig = boostDruck;
boostDruck = function(){ if(eva || SP.aktiv) return; return boostDruckOrig.apply(this, arguments); };
// Kein Jetpack mehr (Live-Wunsch 02.11.2026)
evaStartJet = function(){};

// Animation nach Zustand
function updateFigur(dt){
  if(!fig.mixer) return;
  fig.mixer.update(dt);
  if(SP.aktiv || !eva) return;
  if(eva.boat){ figurAnim('idle', 0.3, 1); return; }
  if(sw.aktiv){ figurAnim('swim', 0.3, 0.6 + fig.ausschlag * 0.6); return; }
  if(fig.aktion){ aktionSchritt(dt); if(fig.aktion) return; }
  if(fig.kniet) return;
  if(!eva.onGround){ if(eva.vy < -7) figurAnim('fall', 0.5, 1); else if(fig.cur !== 'fall') figurAnim('jump', 0.2, 0.8); return; }
  const v = fig.tempo;
  if(v > 4.0) figurAnim('run', 0.2, klemme(v / 5.2, 0.85, 1.25));
  else if(v > 1.9) figurAnim('run_slow', 0.25, klemme(v / 3.0, 0.8, 1.25));
  else if(v > 0.05) figurAnim('walk', 0.25, klemme(v / 1.3, 0.6, 1.3));
  else figurAnim('idle', 0.3, 1);
}

// ============================================================================================================================
// Schwimmen (wie in den Spielen): aus dem stehenden Schlauchboot mit Y; an Land (Watzone, Strand) steht er wieder auf
// ============================================================================================================================
// SCHWIMM_TIEF: so tief liegt der Ursprung unter der Oberflaeche (Ruecken und Kopf schauen heraus; mit 0,85 nur der Kopf)
const SCHWIMM_V = 1.8, SCHWIMM_TIEF = 0.72, BOOT_GREIF = 3;
const sw = FS.schwimm = { aktiv: false };
function schwimmUpdate(dt, inp){
  const g = eva.group;
  eva.yaw -= (inp.yaw || 0) * EVA_TURN * dt; g.rotation.y = eva.yaw;
  const a = -(inp.pitch || 0); fig.ausschlag = Math.abs(a); fig.tempo = 0;
  const v = a * SCHWIMM_V, nx = g.position.x - Math.sin(eva.yaw) * v * dt, nz = g.position.z - Math.cos(eva.yaw) * v * dt;
  const s = FS.stegBei(nx, nz), unterSteg = s && FS.aufSteg(s, 0) && s.d > 0;
  if(!unterSteg && evaSolid(nx, nz)){ sw.aktiv = false; g.position.set(nx, evaFootY(nx, nz), nz); eva.vy = 0; eva.onGround = true; return; }
  if(isOpenWater(nx, nz) || unterSteg){ g.position.x = nx; g.position.z = nz; }
  g.position.y = seaYAt(g.position.x, g.position.z, dt) - SCHWIMM_TIEF;
  eva.vy = 0; eva.onGround = true;
  state.pos.copy(eva.planeAt);
  evaKmh = Math.abs(v) * 3.6;
}

// ============================================================================================================================
// Schlauchboot: aussteigen (Y, nur wenn es steht), wieder einsteigen, das Schlauchboot am Steg
// ============================================================================================================================
const geparkt = { b: null };                                // das Schlauchboot, aus dem man schwimmen gegangen ist
const DGY = { d: 28, q: FS.STEG.B / 2 + 1.9 };               // Liegeplatz am Steg: rechts, hinter dem Feuerwehrboot
FS.dinghyAus = null;                                        // Zelle, deren Steg-Schlauchboot gerade unterwegs ist
function bootPlatz(R){ const p = FS.stegLokal(R, DGY.d, DGY.q); return { x: R.info.wx + p.x, z: R.info.wz + p.z }; }
const buildIslandVorher = buildIsland;
buildIsland = function(cx, cz){
  const g = buildIslandVorher.apply(this, arguments);
  const R = g && FS.stegRahmen(cx, cz);
  if(R){ const b = makeDinghy(), p = FS.stegLokal(R, DGY.d, DGY.q); b.position.set(p.x, -DINGHY_DRAFT, p.z); b.rotation.y = R.rot; b.userData.zelle = cx + ',' + cz; g.add(b); g.userData.stegDinghy = b; }
  return g;
};
function stegDinghyNah(){
  if(!frei() || fig.aktion) return null;
  const p = eva.group.position, s = FS.stegBei(p.x, p.z);
  if(!s || !FS.aufSteg(s, 0) || !FS.stegGilt(s) || Math.abs(s.d - DGY.d) > 3.5) return null;
  const key = s.R.cx + ',' + s.R.cz; if(FS.dinghyAus === key) return null;
  return s.R;
}
function insBoot(b){
  eva.boat = b; eva.boatVel = new THREE.Vector3(0, 0, 0); eva.boatThr = 0; state.throttle = 0;
  sw.aktiv = false; fig.kniet = false; fig.aktion = null;
  eva.yaw = b.rotation.y; eva.group.rotation.y = eva.yaw;
  eva.group.position.set(b.position.x, b.position.y + (b.userData.floorY || 0), b.position.z);
  eva.vy = 0; eva.onGround = true; evaJumpFrom = null;
}
function stegDinghyEinsteigen(R){
  const P = bootPlatz(R), b = makeDinghy();
  b.position.set(P.x, seaYAt(P.x, P.z) - DINGHY_DRAFT, P.z); b.rotation.y = R.rot; b.userData.fsSteg = R.cx + ',' + R.cz;
  scene.add(b); FS.dinghyAus = b.userData.fsSteg;
  insBoot(b); flashFade(0.4);
}
function bootSteht(){ const v = eva.boatVel; return !v || Math.hypot(v.x, v.z) < 0.6; }
// am Steg? (Bootsmitte bis 3,5 m neben den Planken)
function amStegAus(){
  const p = eva.boat.position, s = FS.stegBei(p.x, p.z);
  if(!s || s.d < 2 || s.d > FS.STEG.dEnde || Math.abs(s.q) > FS.STEG.B / 2 + 3.5) return null;
  return s;
}
// Ins U-Boot nur mit Y (Live-Wunsch 02.11.2026: nicht beim Dagegenfahren) – die Engine fragt dinghyTouchesHarborSub jedes Bild
const subBeruehrt = dinghyTouchesHarborSub;
dinghyTouchesHarborSub = function(){ return null; };
function bootAussteigen(){
  if(!bootSteht()) return;
  const sub = subBeruehrt(eva.boat.position.x, eva.boat.position.z);
  if(sub){ dinghyBoardSub(sub); return; }
  const b = eva.boat, s = amStegAus();
  if(s){                                                    // auf den Steg: das Boot ist wieder an seinem Platz
    scene.remove(b); eva.boat = null; eva.boatVel = null; eva.boatThr = 0; state.throttle = 0;
    const w = FS.stegLokal(s.R, s.d, Math.sign(s.q || 1) * (FS.STEG.B / 2 - 0.7)), x = s.R.info.wx + w.x, z = s.R.info.wz + w.z;
    eva.group.position.set(x, FS.stegY(s.d), z); eva.vy = 0; eva.onGround = true;
    if(b.userData.fsSteg) FS.dinghyAus = null;
    flashFade(0.4); return;
  }
  // ins Wasser: das Boot bleibt liegen, er schwimmt rechts daneben
  eva.boat = null; eva.boatVel = null; eva.boatThr = 0; state.throttle = 0;
  geparkt.b = b;
  const rx = Math.cos(eva.yaw), rz = -Math.sin(eva.yaw), x = b.position.x + rx * 1.8, z = b.position.z + rz * 1.8;
  eva.group.position.set(x, seaYAt(x, z) - SCHWIMM_TIEF, z);
  sw.aktiv = true; eva.vy = 0; eva.onGround = true;
}
function geparktNah(){ if(!geparkt.b || !eva || !sw.aktiv) return false; const b = geparkt.b.position, p = eva.group.position; return Math.hypot(b.x - p.x, b.z - p.z) < BOOT_GREIF; }
function wiederEinsteigen(){ const b = geparkt.b; geparkt.b = null; insBoot(b); }
function updateBoote(dt){
  // das geparkte Schlauchboot schaukelt auf der Welle; weit weg (oder an Land gegangen und weg) verschwindet es
  const b = geparkt.b;
  if(b){ b.position.y = seaYAt(b.position.x, b.position.z, dt) - DINGHY_DRAFT;
    const p = eva ? eva.group.position : state.pos;
    if(!b.parent || Math.hypot(b.position.x - p.x, b.position.z - p.z) > 250){ if(b.parent) scene.remove(b); if(b.userData.fsSteg) FS.dinghyAus = null; geparkt.b = null; } }
  // Steg-Schlauchboot unterwegs, aber nirgends mehr (die Engine hat es an Land entfernt): wieder an seinen Platz
  if(FS.dinghyAus){ const da = (eva && eva.boat && eva.boat.userData.fsSteg) || (geparkt.b && geparkt.b.userData.fsSteg); if(!da) FS.dinghyAus = null; }
  for(const [, isl] of islandCells){
    const d = isl && isl.userData.stegDinghy; if(!d) continue;
    d.visible = FS.dinghyAus !== d.userData.zelle;
    if(d.visible) d.position.y = seaYAt(isl.position.x + d.position.x, isl.position.z + d.position.z, dt) - DINGHY_DRAFT;
  }
}
// Y: Schlauchboot, Schwimmen, Steg-Schlauchboot, sonst wie die Engine (einsteigen) – und wo nichts ist: Backflip
const evaBoardYOrig = evaBoardY;
evaBoardY = function(){
  if(!eva || SP.aktiv) return;
  if(eva.boat){ bootAussteigen(); return; }
  if(sw.aktiv){ if(geparktNah()) wiederEinsteigen(); return; }
  if(eva.rover) return evaBoardYOrig.apply(this, arguments);
  const R = stegDinghyNah(); if(R){ stegDinghyEinsteigen(R); return; }
  if(roverNear() || parkPlaneNear() || evaCanBoard() || harborBoatNear() || harborSubNear()){ fig.kniet = false; fig.aktion = null; return evaBoardYOrig.apply(this, arguments); }
  backflip();
};
// gelbes Y (flugspiel_neu.js updateY): ueber dem Schlauchboot zum Wieder-Einsteigen, im stehenden Boot zum Aussteigen, am Steg-Boot
const _yz = new THREE.Vector3();
FS.yZusatz = function(){
  if(SP.aktiv) return false;
  if(!eva) return null;
  if(eva.boat) return bootSteht() ? _yz.set(eva.group.position.x, eva.group.position.y + 2.4, eva.group.position.z) : false;
  if(sw.aktiv) return geparktNah() ? _yz.set(geparkt.b.position.x, geparkt.b.position.y + 2.2, geparkt.b.position.z) : false;
  const R = stegDinghyNah(); if(R){ const P = bootPlatz(R); return _yz.set(P.x, 2.4, P.z); }
  return null;
};

// ============================================================================================================================
// Absprung mit dem Fallschirm (aus dem Geheimland fallschirm.js / Trip to Japan finale.js, frei gesteuert statt mit Landepunkt)
// ============================================================================================================================
const SP = FS.sprung = { aktiv: false, phase: null, t: 0, g: null, v: new THREE.Vector3(), yaw: 0, flieger: null, cam: new THREE.Vector3() };
const FALL_T = 2.0;                              // s Falling, dann Flying
const FALL_MAX = 55, FLUG_SINK = 42, SINK_SCHIRM = 7;
const FLUG_VOR = [6, 26], SCHIRM_VOR = [2, 8];   // m/s waagerecht: Stick zurueck .. vor
const SCHIRM_AUF = typeof FALLSCHIRM_AUF !== 'undefined' ? FALLSCHIRM_AUF : 75;
const SCHIRM_VERSATZ = { x: -0.066, y: 0.05, z: -0.05 };   // Leinen auf FGRs Haenden (Engine-Schirm ist fuer 1,9 m gebaut)
function sprungStick(){
  let x = (keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0), y = (keys['ArrowDown'] ? 1 : 0) - (keys['ArrowUp'] ? 1 : 0);
  const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if(Math.abs(ax) > 0.15) x = ax; if(Math.abs(ay) > 0.15) y = ay; }
  return { x, y };
}
function bodenUnter(x, z){
  if(locale !== 'earth') return evaFootY(x, z);
  if(isOnLand(x, z) || isOnBeach(x, z) || isOnCarrier(x, z) || watGrundFS(x, z) !== null) return evaFootY(x, z);
  return seaYAt(x, z);
}
const watGrundFS = (x, z) => FS.watGrund ? FS.watGrund(x, z) : null;
function absprung(){
  if(eva || state.onGround || SP.aktiv || locale !== 'earth' || !fig.obj) return false;
  SP.aktiv = true; SP.phase = 'fall'; SP.t = 0;
  const f = planeGroup.clone(true); scene.add(f); SP.flieger = { g: f, v: state.vel.clone(), t: 0, faellt: !!(FS.absturz || state.falling) };   // fliegt geradeaus weiter (im Absturz: trudelt hinunter)
  FS.absturz = null;
  planeGroup.visible = false;
  const e = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ'), back = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quat);
  SP.yaw = e.y;
  if(fig.obj.parent) fig.obj.parent.remove(fig.obj);
  const g = new THREE.Group(); g.add(fig.obj); scene.add(g); SP.g = g;
  g.position.set(state.pos.x + back.x * 8, state.pos.y - 3, state.pos.z + back.z * 8);
  SP.v.copy(state.vel).multiplyScalar(0.6); SP.v.y = Math.min(0, SP.v.y);
  SP.cam.copy(camera.position);
  state.throttle = 0; fig.aktion = null; fig.kniet = false;
  neuStarten('fall', 0.2, 1);
  return true;
}
function schirmAuf(){
  if(!SP.aktiv || SP.phase === 'schirm') return;
  SP.phase = 'schirm';
  const ch = makeParachute();                                // Engine: [0] Astronaut, [1] der Schirm (chute2, TopNotch Assets)
  const pc = ch.children[1];
  if(pc){ ch.remove(pc); pc.position.add(SCHIRM_VERSATZ); SP.g.add(pc); SP.schirm = pc; }
  SP.g.rotation.set(0, SP.yaw, 0);
  figurAnim('hang', 0.3, 1);
  SP.v.y = Math.max(SP.v.y, -20);
}
function sprungSchritt(dt){
  const f = SP.flieger;
  if(f){ f.t += dt;
    if(f.faellt){ f.v.y -= 26 * dt; f.g.rotateX(1.0 * dt); f.g.rotateY(1.4 * dt); f.g.rotateZ(2.2 * dt);
      if(f.g.position.y + f.v.y * dt <= surfaceY(f.g.position.x, f.g.position.z)){ playCrash(); crashRescue(f.g.position.x, f.g.position.z, isOnLand(f.g.position.x, f.g.position.z)); scene.remove(f.g); SP.flieger = null; } }
    if(SP.flieger){ f.g.position.addScaledVector(f.v, dt); if(f.t > 14 && !f.faellt){ scene.remove(f.g); SP.flieger = null; } } }
  SP.t += dt;
  const st = sprungStick(), p = SP.g.position, h = p.y - bodenUnter(p.x, p.z);
  const fx = -Math.sin(SP.yaw), fz = -Math.cos(SP.yaw);
  if(SP.phase === 'fall'){
    SP.v.y = Math.max(-FALL_MAX, SP.v.y - 9.81 * dt);
    const k = Math.max(0, 1 - 0.6 * dt); SP.v.x *= k; SP.v.z *= k;
    SP.g.rotation.set(0, SP.yaw, 0);
    if(SP.t > FALL_T){ SP.phase = 'flug'; figurAnim('fly', 0.6, 1); }
  } else if(SP.phase === 'flug'){
    SP.yaw -= st.x * 1.3 * dt;
    const vor = FLUG_VOR[0] + (FLUG_VOR[1] - FLUG_VOR[0]) * klemme(0.5 - st.y * 0.5, 0, 1), a = Math.min(1, dt * 0.8);
    SP.v.x += (fx * vor - SP.v.x) * a; SP.v.z += (fz * vor - SP.v.z) * a;
    SP.v.y += (-FLUG_SINK - SP.v.y) * Math.min(1, dt * 0.6);
    SP.g.rotation.set(0, SP.yaw, -st.x * 0.35, 'YXZ');      // in die Kurve gelegt
  } else {
    SP.yaw -= st.x * 0.8 * dt;
    const vor = SCHIRM_VOR[0] + (SCHIRM_VOR[1] - SCHIRM_VOR[0]) * klemme(0.5 - st.y * 0.5, 0, 1), a = Math.min(1, dt * 1.5);
    SP.v.x += (fx * vor - SP.v.x) * a; SP.v.z += (fz * vor - SP.v.z) * a;
    SP.v.y += (-SINK_SCHIRM - SP.v.y) * a;
    SP.g.rotation.set(0, SP.yaw, Math.sin(SP.t * 1.3) * 0.06 - st.x * 0.12, 'YXZ');
  }
  if(SP.phase !== 'schirm' && h < SCHIRM_AUF) schirmAuf();
  p.addScaledVector(SP.v, dt);
  state.pos.copy(p); state.vel.copy(SP.v); state.onGround = false; state.throttle = 0;
  const gy = bodenUnter(p.x, p.z);
  if(p.y <= gy){ p.y = gy; gelandet(p.x, p.z); }
}
function gelandet(x, z){
  scene.remove(SP.g); if(SP.schirm && SP.schirm.parent) SP.schirm.parent.remove(SP.schirm); SP.schirm = null;
  if(SP.flieger){ scene.remove(SP.flieger.g); SP.flieger = null; }
  SP.aktiv = false; SP.phase = null; SP.g = null;
  if(fig.obj.parent) fig.obj.parent.remove(fig.obj);
  // das Flugzeug ist weg (der Autopilot bringt es zurueck): es steht wieder auf dem Vorfeld, man hat erst einmal keins
  const idx = Math.max(0, MODEL_NAMES.indexOf('XWing'));
  currentModel = idx; document.getElementById('mdl').textContent = MODEL_NAMES[idx];
  buildModel(MODEL_NAMES[idx]); spec = PLANE_SPECS[MODEL_NAMES[idx]] || DEFAULT_SPEC;
  FS.ohneFlieger = true; harborBoatFrom = null;
  const y = evaFootY(x, z);
  state.pos.set(x, Math.max(y, 0), z); state.vel.set(0, 0, 0); state.onGround = true; state.throttle = 0;
  state.quat.setFromEuler(new THREE.Euler(0, SP.yaw, 0, 'YXZ'));
  planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat); planeGroup.visible = false;
  const g = new THREE.Group(); g.add(fig.obj); g.position.set(x, y, z); g.rotation.y = SP.yaw; scene.add(g);
  eva = { group: g, vy: 0, onGround: true, yaw: SP.yaw, planeAt: state.pos.clone() };
  evaOrbit = 0; evaPitch = 0;
  figurAnim('idle', 0.3, 1);
  refreshIslands();
  // im Wasser: ins Schlauchboot (Engine), in der Watzone steht er
  if(locale === 'earth' && !evaSolid(x, z) && isOpenWater(x, z)) evaEnterDinghy(x, z);
  jetSnapCam();
}
// Kamera beim Sprung: hinter der Figur, im freien Fall/Flug hoeher und naeher, am Schirm weiter weg (wie im Geheimland)
const _cp = new THREE.Vector3();
function sprungKamera(){
  const p = SP.g.position, fx = -Math.sin(SP.yaw), fz = -Math.cos(SP.yaw), schirm = SP.phase === 'schirm';
  const hinten = schirm ? 13 : 8, hoch = schirm ? 3.2 : 4.5;
  _cp.set(p.x - fx * hinten, p.y + hoch, p.z - fz * hinten);
  const w = schirm ? 0.12 : 0.3;
  SP.cam.x += (_cp.x - SP.cam.x) * w; SP.cam.z += (_cp.z - SP.cam.z) * w; SP.cam.y = Math.max(_cp.y, bodenUnter(SP.cam.x, SP.cam.z) + 3);
  camera.position.copy(SP.cam); camera.up.set(0, 1, 0);
  camera.lookAt(p.x + fx * 5, p.y + (schirm ? 0.4 : -2.5), p.z + fz * 5);
}
// Einhaengen: B springt ab (bzw. oeffnet den Schirm), waehrend des Sprungs keine Flugphysik, eigene Kamera
const buttonBOrig = buttonB;
buttonB = function(){
  if(SP.aktiv){ schirmAuf(); return; }
  // B = Fallschirm in jedem Flugzeug (Live-Wunsch 02.11.2026: einheitlich); Wasser und Kisten liegen auf X (aktionX)
  if(!eva && !state.onGround && locale === 'earth' && !isWaterCraft()){ if(absprung()) return; }
  return buttonBOrig.apply(this, arguments);
};
// X in Canadair und Transall: die Aktion. Die Engine ruft boostDruck jedes Bild, solange Controller-X oder Shift gehalten wird –
// hier zaehlt nur der erste Druck von Controller-X; Shift bleibt Vollgas. Tastatur-X stellt in der Engine den Schub auf 0 – in
// diesen beiden Flugzeugen wird der Schub danach zurueckgestellt und die Aktion ausgeloest.
const aktionX = { gehalten: false, schub: 0 };
const mitAktion = () => !eva && !SP.aktiv && locale === 'earth' && (isCanadair() || isTransall());
function aktionAusloesen(){ if(isCanadair()) dropWater(); else dropCrate(); }
// Controller-X ist im Flugspiel kein Vollgas mehr (Live-Wunsch 02.11.2026) – Vollgas: rechter Stick ganz nach vorn, Tastatur Shift
boostDruck = (function(vorher){ return function(){
  const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
  const xDruck = !!(gp && gp.buttons[2] && gp.buttons[2].pressed), shift = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  if(xDruck && mitAktion() && !aktionX.gehalten){ aktionX.gehalten = true; aktionAusloesen(); }
  if(xDruck && !shift) return;
  return vorher.apply(this, arguments);
}; })(boostDruck);
addEventListener('keydown', e => { if(e.code !== 'KeyX' || e.repeat || !mitAktion()) return; state.throttle = aktionX.schub; aktionAusloesen(); });
function aktionXTakt(){ const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(!(gp && gp.buttons[2] && gp.buttons[2].pressed)) aktionX.gehalten = false; aktionX.schub = state.throttle; }
// ---- KI-Flieger als harte Grenze (Live-Wunsch 02.11.2026) ------------------------------------------------------------------------
// Jeder KI-Flieger ist ein Quader in seiner Modellgroesse (lokal, mit ihm gedreht). Geprueft werden fuenf Punkte des eigenen Flugzeugs
// (Mitte, Nase, Heck, beide Fluegelspitzen, aus seinem eigenen Quader). Trifft einer: der KI-Flieger stuerzt ab (aiCrash, sein Pilot
// springt ab), das eigene trudelt ohne Steuerung schnell zu Boden (wie die Engine bei state.ejected) – B (Fallschirm) geht weiter.
FS.absturz = null;
function lokalBox(obj){
  const key = MODEL_NAMES[currentModel];
  if(obj.userData.fsBox && obj.userData.fsBoxKey === (obj === planeGroup ? key : obj.userData.fsBoxKey)) return obj.userData.fsBox;
  obj.updateMatrixWorld(true);
  const inv = obj.matrixWorld.clone().invert(), b = new THREE.Box3();
  obj.traverse(o => { if(!o.isMesh || !o.geometry || !o.visible) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); });
  obj.userData.fsBox = b; obj.userData.fsBoxKey = obj === planeGroup ? key : 'ki';
  return b;
}
const _pk = [], _inv2 = new THREE.Matrix4(), _pv = new THREE.Vector3();
for(let i = 0; i < 5; i++) _pk.push(new THREE.Vector3());
function kiZusammenstoss(){
  if(eva || SP.aktiv || FS.absturz || state.onGround || state.crashed || state.falling || state.ejected || locale !== 'earth' || typeof fleet === 'undefined') return;
  const ob = lokalBox(planeGroup); if(ob.isEmpty()) return;
  const c = ob.getCenter(_pv);
  _pk[0].copy(c); _pk[1].set(c.x, c.y, ob.min.z); _pk[2].set(c.x, c.y, ob.max.z); _pk[3].set(ob.min.x, c.y, c.z); _pk[4].set(ob.max.x, c.y, c.z);
  planeGroup.updateMatrixWorld(true);
  const W = _pk.map(q => q.clone().applyMatrix4(planeGroup.matrixWorld));
  for(const e of fleet){
    if(!e || !e.group || !e.group.visible || e.state === 'crash') continue;
    if(e.group.position.distanceTo(state.pos) > 90) continue;
    const b = lokalBox(e.group); if(b.isEmpty()) continue;
    e.group.updateMatrixWorld(true); _inv2.copy(e.group.matrixWorld).invert();
    if(W.some(w => b.containsPoint(_pv.copy(w).applyMatrix4(_inv2)))){ absturzStart(e); return; }
  }
}
function absturzStart(e){
  try { aiCrash(e, false); } catch(err){ console.warn('aiCrash', err); }
  FS.absturz = { t: 0 }; state.throttle = 0; playCrash();
  state.vel.multiplyScalar(0.5);
}
function absturzSchritt(dt){
  const A = FS.absturz; A.t += dt;
  state.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.0 * dt, 1.4 * dt, 2.2 * dt, 'XYZ'))); state.quat.normalize();
  state.vel.y -= 26 * dt; state.vel.x *= Math.max(0, 1 - 0.3 * dt); state.vel.z *= Math.max(0, 1 - 0.3 * dt);
  state.pos.addScaledVector(state.vel, dt); state.throttle = 0;
  const gy = surfaceY(state.pos.x, state.pos.z);
  if(state.pos.y <= gy){
    state.pos.y = gy; FS.absturz = null;
    state.crashed = true; state.crashTimer = 3.0; playCrash();
    const w = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ'); state.quat.setFromEuler(new THREE.Euler(0.15, w.y, 0.4, 'YXZ'));
    crashRescue(state.pos.x, state.pos.z, isOnLand(state.pos.x, state.pos.z));
  }
  planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat);
}
// Nach dem Absturz (die Engine setzte einen zurueck ins Flugzeug auf die Startbahn): zu Fuss auf den Rollweg der naechsten Insel mit
// Vorfeld, ohne Flugzeug – wie beim Spielstart (flugspiel_neu.js fsStart)
const resetPlaneOrig = resetPlane;
resetPlane = function(){
  const r = resetPlaneOrig.apply(this, arguments);
  FS.absturz = null;
  if(!eva && locale === 'earth'){
    const idx = Math.max(0, MODEL_NAMES.indexOf('XWing'));
    if(currentModel !== idx){ currentModel = idx; document.getElementById('mdl').textContent = MODEL_NAMES[idx]; buildModel(MODEL_NAMES[idx]); spec = PLANE_SPECS[MODEL_NAMES[idx]] || DEFAULT_SPEC; placeAtStart(MODEL_NAMES[idx]); }
    FS.ohneFlieger = true; harborBoatFrom = null; FS.gestartet = false;   // fsStart setzt ihn im naechsten Bild auf den Rollweg
  }
  return r;
};
const stepPhysicsOrig = stepPhysics;
stepPhysics = function(dt){
  if(SP.aktiv){ sprungSchritt(dt); return; }
  if(FS.absturz && !eva){ absturzSchritt(dt); return; }
  const r = stepPhysicsOrig.apply(this, arguments);
  kiZusammenstoss();
  return r;
};

// ============================================================================================================================
// Jedes Bild (nach der Kamera der Engine und flugspiel_neu.js)
// ============================================================================================================================
const camVorher = updateCamera;
updateCamera = function(){
  const r = camVorher.apply(this, arguments);
  const dt = dtCam || 0;
  figurWache();
  tastenLesen();
  updateFigur(dt);
  updateBoote(dt);
  aktionXTakt();
  if(SP.aktiv && SP.g){ planeGroup.visible = false; if(typeof planeShadow !== 'undefined') planeShadow.visible = false; sprungKamera(); }
  return r;
};
})();
