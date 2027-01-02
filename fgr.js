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
//                 Land beruehrt = ausgestiegen (Engine). Ins U-Boot nur mit Y (Schlauchboot steht am Rumpf) – nicht mehr beim Dagegenfahren.
//                 Seit 03.11.2026 gibt es das Schlauchboot NUR noch nach der Fallschirmlandung auf dem Meer: am Steg liegt stattdessen das
//                 Segelboot aus dem Geheimland (segelboot.js). Ist man an Land (zu Fuss, auch nach dem Schwimmen), ist das Schlauchboot weg.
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
const FIG_H = 1.80;                                         // Groesse der Figur in m (04.11.2026: 1,80 statt 1,76)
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
// Sprung und Sprungrolle wie im Geheimland (Wunsch 03.11.2026): Absprung und Landung laufen im normalen Tempo des Clips, nur die
// Luftphase (LUFT: Clipzeit Absprung .. Aufsetzen) wird auf die echte Flugzeit gestreckt; ist er dann noch nicht unten (Steg,
// Huegel), haelt er die Luftpose bis zur Landung, danach laeuft der Rest normal (Rolle: das Abrollen am Boden).
//   jump: derselbe Mixamo-Clip wie Joshis (1,883 s, Hueftbahn Punkt fuer Punkt gleich, C:/tmp/fz/huefte2.js) -> die JFG-Zeiten 0,5 / 1,05
//   roll: eigener Clip (1,167 s). Hueftbahn: bis 0,47 s geduckter Lauf, ab 0,5 s abtauchen, 0,7 s am Boden, dann hoch -> Absprung am
//         Ende des Laufs (0,33 s), Aufsetzen mit den Haenden (0,6 s)
// Absprung erst zur Clipzeit LUFT[0] (vorher sprang er schon beim Druecken, waehrend der Clip noch in die Knie ging). Sprung: die
// Engine springt (EVA_JUMP_V, Schwerkraft des Orts – auf dem Mond 6 x so hoch). Rolle: ROLLE.h hoch in ROLLE.T s auf der Erde, mit
// weicher Schwerkraft ROLLE.g; auf Mond und Mars im selben Verhaeltnis schwaecher (gleicher Absprung) -> Mond 4,5 m / 6,1 s, Mars 2,0 m / 2,6 s.
const LUFT = { jump: [0.5, 1.05], roll: [0.33, 0.6] };
const ROLLE = { h: 0.75, T: 1.0 }; ROLLE.g = 8 * ROLLE.h / (ROLLE.T * ROLLE.T); ROLLE.v = ROLLE.g * ROLLE.T / 2;   // 6 m/s², Absprung 3 m/s
const gOrt = () => (typeof GRAV_AT !== 'undefined' && GRAV_AT[locale]) || 9.81;
const HS_DREHUNGEN = 3;                                     // Headspin: so oft dreht er sich zwischen Start und Ende
// Headspin auf Mond und Mars (Wunsch 03.11.2026): die mittlere Drehung dauert HS_SCHWEBE_T s (6 Umdrehungen statt 3), er hebt dabei ab –
// sanft hinauf bis zur Mitte, sanft wieder hinunter bis zum Ende (Kosinus-Bogen: Tempo 0 am Anfang, oben und unten). Auf dem Mond hoeher.
const HS_SCHWEBE = { moon: 2.5, mars: 1.2 }, HS_SCHWEBE_T = 5;
// Abheben und Aufsetzen mitten in einer laufenden Drehung (Wunsch 03.11.2026: die Clip-Wechsel lagen genau auf Abheben und Landen und
// sahen seltsam aus). Gemessen an der Drehung der Huefte (C:/tmp/fz/headspin.js): im Start-Clip dreht er ab 2,4 s (8..14,6 rad/s, die
// Mitte hat 15,1), im End-Clip bis 1,2 s, bei 1,3 s bricht die Drehung ab, danach steht er auf. Also abheben bei HS_ABHEBEN im Start-
// Clip, aufsetzen bei HS_LANDEN im End-Clip – beide Wechsel passieren in der Luft, oben (Kosinus-Bogen) liegt die Mitte der Drehung.
const HS_ABHEBEN = 2.4, HS_LANDEN = 1.2;
// Backflip: Luftphase im Clip (Hueftbahn, C:/tmp/fz/huefte3.js: in die Knie bis 1,0 s, Absprung ~1,17, Scheitel 1,58, Landung ~1,83 s)
// und die zusaetzliche Hoehe auf der Erde (0,6 m -> 0,70 s Flug, passt zur Luftphase 0,66 s; Mars 1,6 m / 1,8 s, Mond 3,6 m / 4,2 s)
const BF_LUFT = [1.17, 1.83], BF_H = 0.6;
function hsSchweben(dt){
  if(fig.hsFlug == null || !fig.obj) return;
  fig.hsFlug += dt;
  let h, k;
  if(fig.hsAb){ fig.hsAb.t += dt; k = Math.min(1, fig.hsAb.t / HS_LANDEN); h = fig.hsAb.h0 * (1 + Math.cos(Math.PI * k)) / 2; }   // frueher beendet
  else { k = Math.min(1, fig.hsFlug / fig.hsF); h = fig.hsH * (1 - Math.cos(2 * Math.PI * k)) / 2; }
  if(k >= 1){ fig.hsFlug = null; fig.hsAb = null; h = 0; }
  fig.obj.position.y = h;
}
const updEvaVorher = updateEva;
updateEva = function(dt, inp){
  if(!eva || SP.aktiv) return updEvaVorher.apply(this, arguments);
  inp = inp || {};
  if(eva.boat || eva.rover || eva.jet){ fig.ausschlag = 0; fig.tempo = 0; fig.aktion = null; fig.kniet = false; return updEvaVorher.apply(this, arguments); }
  if(sw.aktiv){ schwimmUpdate(dt, inp); return; }
  const roh = -(inp.pitch || 0), a = Math.abs(roh), dreh = Math.abs(inp.yaw || 0);
  if(a > 0.05 || dreh > 0.05) fig.steht = 0;                  // linker Stick: Tanz abbrechen (wie die Gitarre im Geheimland)
  // Aufstehen per Stick erst, nachdem er nach dem Hinknien einmal losgelassen war (Wunsch 03.11.2026: hielt man ihn beim Druecken von B
  // noch, stand die Figur sofort wieder auf)
  if(fig.kniet && !fig.knieFrei && a < 0.15 && dreh < 0.15) fig.knieFrei = true;
  if(fig.kniet && fig.knieFrei && (a > 0.3 || dreh > 0.5)) aufstehen();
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
    fig.aktion = 'roll'; fig.aktT = 0; fig.rollV = klemme(fig.tempo, 3.2, EVA_SPEED); fig.luft = 'anlauf';
    neuStarten('roll', 0.12, 1);
  } else if(fig.acts.jump){
    fig.aktion = 'jump'; fig.aktT = 0; fig.luft = 'anlauf';
    neuStarten('jump', 0.12, 1);
  }
}
function hinknien(){ if(!frei() || fig.aktion || !eva.onGround || !fig.acts.kneel) return; fig.kniet = true; fig.knieFrei = false; figurAnim('kneel', 0.35, 1); }
function aufstehen(){ fig.kniet = false; figurAnim('idle', 0.4, 1); }
evaActionB = function(){ if(!frei() || fig.aktion) return; if(fig.kniet) aufstehen(); else hinknien(); };
function backflip(){
  if(!frei() || fig.aktion || !eva.onGround || !fig.acts.backflip) return;
  if(fig.kniet) fig.kniet = false;
  fig.aktion = 'backflip'; fig.aktT = 0; fig.wegAlt = 0; fig.bf = null; neuStarten('backflip', 0.2, 1);
}
function headspin(){
  if(!frei() || fig.aktion || !eva.onGround || !fig.acts.headspin_start) return;
  if(fig.kniet) fig.kniet = false;
  fig.aktion = 'headspin'; fig.hs = 'start'; fig.aktT = 0; fig.hsN = 0; fig.hsH = HS_SCHWEBE[locale] || 0; fig.hsFlug = null; fig.hsAb = null; neuStarten('headspin_start', 0.25, 1);
}
function headspinEnde(){
  // vorzeitig beendet (Stick) und noch hoch oben: in HS_LANDEN s weich hinunter, bis zum Aufsetzpunkt des End-Clips
  if(fig.hsFlug != null && !fig.hsAb && fig.hsFlug < fig.hsF - HS_LANDEN - 0.05 && fig.obj) fig.hsAb = { h0: fig.obj.position.y, t: 0 };
  fig.hs = 'ende'; fig.aktT = 0; neuStarten('headspin_end', 0.15, 1);
}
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
  if(n === 'jump' || n === 'roll'){
    const A = fig.acts[n], D = A.getClip().duration, L = LUFT[n];
    if(fig.luft === 'anlauf' && A.time >= L[0]){                             // Absprung zur Clipzeit (siehe LUFT)
      if(!eva.onGround) fig.luft = 'ab';
      else if(n === 'jump'){ evaJumpOrig(); A.timeScale = (L[1] - L[0]) / (2 * Math.max(0.5, eva.vy) / gOrt()); fig.luft = 'flug'; }
      else {
        fig.rollG = ROLLE.g * gOrt() / 9.81;                                 // Mond/Mars: im selben Verhaeltnis weicher
        eva.vy = ROLLE.v; eva.onGround = false; evaJumpFrom = eva.group.position.clone(); evaJumpDist = 0;
        A.timeScale = (L[1] - L[0]) / (2 * ROLLE.v / fig.rollG); fig.luft = 'flug';
      }
    }
    if(fig.luft === 'flug'){
      // Rolle: die Engine zieht mit der Schwerkraft des Orts – den Unterschied zurueckgeben, dann wirkt nur fig.rollG (weicher, laenger)
      if(n === 'roll' && !eva.onGround) eva.vy += (gOrt() - fig.rollG) * dt;
      if(eva.onGround){ A.timeScale = 1; fig.luft = 'ab'; }                  // gelandet: der Rest des Clips normal (Rolle: abrollen)
      else if(A.time >= L[1] - 0.02) A.timeScale = 0.001;                    // noch nicht unten (Steg, Huegel): Luftpose halten
    }
    if(fig.luft !== 'anlauf' && fig.luft !== 'flug' && eva.onGround){
      const fertig = n === 'roll' ? A.time >= D - 0.15 : (fig.aktT > 0.35 && (A.time >= D - 0.25 || (fig.ausschlag > 0.1 && A.time > L[1] + 0.15)));
      if(fertig){ fig.aktion = null; fig.luft = null; }
    }
    return;
  }
  if(n === 'backflip'){ const A = fig.acts.backflip, D = A.getClip().duration; wegSchieben('backflip', Math.min(1, A.time / D));
    // hoeher (Wunsch 03.11.2026): ab dem Absprung im Clip ein Wurf nach oben, auf der Erde BF_H m, auf Mond und Mars mit demselben
    // Absprung entsprechend hoeher und laenger; die Luftphase des Clips wird auf die Flugzeit gestreckt (wie beim Sprung)
    if(!fig.bf && A.time >= BF_LUFT[0]){ const g = gOrt(), v = Math.sqrt(2 * 9.81 * BF_H); fig.bf = { t: 0, v, g, T: 2 * v / g };
      A.timeScale = (BF_LUFT[1] - BF_LUFT[0]) / fig.bf.T; }
    if(fig.bf && fig.bf.t !== null && fig.obj){ fig.bf.t += dt; const t = fig.bf.t;
      if(t >= fig.bf.T){ fig.obj.position.y = 0; A.timeScale = 1; fig.bf.t = null; }
      else fig.obj.position.y = Math.max(0, fig.bf.v * t - fig.bf.g * t * t / 2); }
    if(A.time >= D - 0.3){ fig.aktion = null; fig.wegAlt = 0; fig.bf = null; } return; }
  if(n === 'headspin'){
    hsSchweben(dt);
    if(fig.hs === 'start'){ const A = fig.acts.headspin_start, D = A.getClip().duration;
      // Mond/Mars: abheben, sobald er im Start-Clip dreht; Flugdauer = Rest des Start-Clips + Mitte + Anfang des End-Clips
      if(fig.hsH && fig.hsFlug == null && A.time >= HS_ABHEBEN){ fig.hsFlug = 0; fig.hsAb = null; fig.hsF = Math.max(0, D - 0.15 - HS_ABHEBEN) + HS_SCHWEBE_T + HS_LANDEN; }
      if(A.time >= D - 0.15){ fig.hs = 'mitte'; fig.aktT = 0; figurAnim('headspin', 0.15, 1); } }
    else if(fig.hs === 'mitte'){
      const D = fig.acts.headspin.getClip().duration, T = fig.hsH ? HS_SCHWEBE_T : D * HS_DREHUNGEN;
      if(fig.aktT >= T) headspinEnde();
    }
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
  // A am Controller im Flugzeug in der Luft: geraderichten (seit 04.11.2026 – vorher Y, das jetzt abspringen ist); nur der Knopf, nicht die
  // Leertaste (die ist im Flugzeug Vollgas)
  if(a && !tasten.prevA && !eva && !SP.aktiv && typeof geradeMoeglich === 'function' && geradeMoeglich()) geradeStart();
  tasten.prevA = a; tasten.prevX = x; tasten.a = tasten.x = false;
  if(neuA) springen();
  if(neuX) headspin();
}
// Zu Fuss stellen Leertaste/X den Schub des (unsichtbaren oder abgestellten) Flugzeugs nicht um; X startet keinen X-Wing
const readInputOrig = readInput;
// Beim Schwimmen gehoert der rechte Stick (senkrecht) dem Tauchen: die Kamera kippt dabei nicht mit (lookY der Engine)
// (seit 04.11.2026 nicht im Auto/Rover: dort gilt der Schub – Live-Befund: der rechte Stick liess das Feuerwehrauto nicht fahren)
readInput = function(){ const thr = state.throttle, zuFuss = !!(eva && !eva.boat && !eva.rover); const r = readInputOrig.apply(this, arguments); if(zuFuss) state.throttle = thr; if(sw.aktiv) lookY = 0; return r; };
const boostDruckOrig = boostDruck;
boostDruck = function(){ if(eva || SP.aktiv) return; return boostDruckOrig.apply(this, arguments); };
// Kein Jetpack mehr (Live-Wunsch 02.11.2026)
evaStartJet = function(){};

// Animation nach Zustand
function updateFigur(dt){
  if(!fig.mixer) return;
  fig.mixer.update(dt);
  // Schwebe-Hoehe vom Headspin: endet der Headspin anders (Fahrzeug, Wasser, ...), weich zurueck auf den Boden
  if(fig.obj && fig.obj.position.y !== 0 && !(fig.aktion === 'headspin' && fig.hsFlug != null) && !(fig.aktion === 'backflip' && fig.bf && fig.bf.t !== null)){
    fig.hsFlug = null; fig.hsAb = null;
    fig.obj.position.y *= Math.max(0, 1 - 4 * dt); if(Math.abs(fig.obj.position.y) < 0.005) fig.obj.position.y = 0; }
  // Tanz-Zaehler nur, wenn die Figur wirklich zu Fuss steht (Live-Befund 04.11.2026: im Auto lief er weiter, die Figur tanzte beim Aussteigen;
  // im Flugzeug und beim Sprung blieb er stehen statt zurueckzugehen)
  if(SP.aktiv || !eva){ fig.steht = 0; return; }
  if(eva.boat || eva.rover || eva.jet || sw.aktiv || fig.aktion || fig.kniet || !eva.onGround) fig.steht = 0;   // nur echtes Stehen zaehlt fuer den Tanz
  if(eva.boat){ figurAnim(fig.acts.kneel ? 'kneel' : 'idle', 0.4, 1); return; }   // im Schlauchboot kniet er (Wunsch 03.11.2026), im Segelboot ebenso (segelboot.js: an Joshis Platz im Heck)
  if(sw.aktiv){ if(sw.eintauchen && sw.eintauchen.luft) figurAnim('fall', 0.2, 1); else figurAnim('swim', 0.3, 0.6 + fig.ausschlag * 0.6); return; }
  if(fig.aktion){ aktionSchritt(dt); if(fig.aktion) return; }
  if(fig.kniet) return;
  if(!eva.onGround){ if(eva.vy < -7) figurAnim('fall', 0.5, 1); else if(fig.cur !== 'fall') figurAnim('jump', 0.2, 0.8); return; }
  const v = fig.tempo;
  if(v > 4.0) figurAnim('run', 0.2, klemme(v / 5.2, 0.85, 1.25));
  else if(v > 1.9) figurAnim('run_slow', 0.25, klemme(v / 3.0, 0.8, 1.25));
  else if(v > 0.05) figurAnim('walk', 0.25, klemme(v / 1.3, 0.6, 1.3));
  else {
    // Idle-Bewegung (wie Joshis Gitarre im Geheimland, Wunsch 03.11.2026): nach TANZ_NACH s Stillstehen der Hip-Hop-Tanz, mit einer
    // langsamen Kreisfahrt der Kamera (tanzKamera). Der Stick bricht ab (updateEva setzt fig.steht = 0), ebenso jede Aktion (A, B, X, Y).
    fig.steht = (fig.steht || 0) + dt;
    figurAnim(fig.steht > TANZ_NACH && fig.acts.dance_hiphop ? 'dance_hiphop' : 'idle', 0.4, 1);
  }
  if(v > 0.05) fig.steht = 0;
}

// ============================================================================================================================
// Schwimmen (wie in den Spielen): aus dem stehenden Schlauchboot mit Y; an Land (Watzone, Strand) steht er wieder auf
// ============================================================================================================================
// SCHWIMM_TIEF: so tief liegt der Ursprung unter der Oberflaeche (Ruecken und Kopf schauen heraus; mit 0,85 nur der Kopf)
const SCHWIMM_V = 1.8, SCHWIMM_TIEF = 0.72, BOOT_GREIF = 3;
const sw = FS.schwimm = { aktiv: false };
const TAUCH_V = 1.4, SCHWIMM_GRUND = 0.6;                    // m/s auf und ab · so dicht taucht er an den Grund (wie Trip to Japan)
function tauchEingabe(){
  let d = 0;
  if(keys['KeyE']) d -= 1;
  if(keys['KeyQ']) d += 1;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ry = gp.axes[3] || 0; if(Math.abs(ry) > 0.2) d += (ry - Math.sign(ry) * 0.2) / 0.8; }   // vor (negativ) = abtauchen
  return klemme(d, -1, 1);
}
// Ins Wasser laufen oder vom Steg springen = schwimmen (Wunsch 03.11.2026). Das Schlauchboot kommt nur noch bei der Fallschirmlandung im
// Wasser (gelandet setzt FS.schirmLandung). Die Engine ruft evaEnterDinghy an der Uferkante (fast auf Wasserhoehe) und wenn man von oben
// auf die Wasserlinie faellt. Steht man hoeher (Steg 2 m), wird man nur ueber die Kante gesetzt und faellt sichtbar hinein; unten
// ruft die Engine dann wieder evaEnterDinghy -> schwimmen. In der Watzone steht man noch (wie bisher).
// Eintauchen (wie in Trip to Japan und dem Geheimland, Wunsch 03.11.2026): wer von oben kommt (Steg 2 m, Traegerdeck) oder schneller
// als EINTAUCH.ab m/s ins Wasser faellt, faellt erst sichtbar bis zur Oberflaeche (luft), taucht dann mit dem Schwung kurz unter
// (mit = Anteil der Fallgeschwindigkeit, hoechstens max), das Wasser bremst (bremse), der Auftrieb traegt ihn weich wieder hoch
// (hoechstens hoch m/s); dabei gleitet er nach vorn weiter (vor) und neigt sich (abwaerts Kopf nach unten). Ring und Spritzer beim
// Eintauchen und beim Auftauchen (wasserRing / wasserTropfen der Engine). Die Kamera bleibt dabei ueber Wasser (schwimmKamera).
const EINTAUCH = { ab: 2.5, max: 7, mit: 1.0, auftrieb: 2.0, bremse: 1.0, hoch: 1.8, vor: 2.0, neigung: 0.9 };
function platsch(x, z, fall){
  const g = 1.2 + Math.min(2.5, fall * 0.25);
  wasserRing(x, z, g, 1); setTimeout(() => wasserRing(x, z, g * 0.7, 0.75), 280);
  wasserTropfen(x, z, g, 1, Math.round(10 + Math.min(20, fall * 2)));
}
function schwimmStart(x, z){
  const g = eva.group, fall = -(eva.vy || 0), hoehe = g.position.y - seaYAt(x, z), vorTempo = fig.tempo || 0;   // vor dem Zuruecksetzen
  sw.aktiv = true; fig.kniet = false; fig.aktion = null;
  g.position.set(x, seaYAt(x, z) - SCHWIMM_TIEF, z);
  if(fall > EINTAUCH.ab || hoehe > 0.15){
    const luft = hoehe > 0;
    g.position.y = seaYAt(x, z) + (luft ? hoehe : -0.1);
    sw.eintauchen = { vy: -Math.min(Math.max(0, fall), EINTAUCH.max) * (luft ? 1 : EINTAUCH.mit), vor: Math.max(EINTAUCH.vor, vorTempo), luft, y: g.position.y };
    if(!luft) platsch(x, z, fall);
  } else sw.eintauchen = null;
  eva.vy = 0; eva.onGround = true;
  evaJumpFrom = null;
}
FS.schwimmStart = schwimmStart;                                    // segelboot.js: vom Segelboot ins Wasser (faellt hinein, Platsch)
const enterDinghyVorher = evaEnterDinghy;
evaEnterDinghy = function(x, z){
  if(FS.schirmLandung || !eva || eva.boat || sw.aktiv || locale !== 'earth') return enterDinghyVorher.apply(this, arguments);
  if(FS.watGrund && FS.watGrund(x, z) !== null) return;           // Watzone: er steht
  schwimmStart(x, z);                                              // von oben: faellt erst bis zur Oberflaeche (sw.eintauchen.luft)
};
// Am Feuerwehrboot liess die Engine einen auf der Wasserlinie stehen (dort war das Schlauchboot gesperrt) – jetzt schwimmt man ueberall
nearHarborBoat = function(){ return false; };
// Kamera beim Schwimmen und Tauchen (wie in Trip to Japan): hinter der Figur, getaucht naeher und tiefer, sie folgt unter Wasser mit
// (die Kamera der Engine blieb ueber der Oberflaeche). Eigene, weich nachgefuehrte Lage – die Engine-Kamera wird danach ueberschrieben.
let schwimmCam = null;
function schwimmKamera(dt){
  // beim Eintauchen bleibt die Kamera ueber Wasser: sie rechnet mit der Schwimmhoehe statt der Tauchtiefe (wie Trip to Japan)
  const fp = eva.group.position, yaw = eva.yaw + (evaOrbit || 0);
  const pe = sw.eintauchen ? { x: fp.x, y: Math.max(fp.y, seaYAt(fp.x, fp.z) - SCHWIMM_TIEF), z: fp.z } : fp;
  const tief = seaYAt(pe.x, pe.z) - pe.y;                          // 0,72 an der Oberflaeche (SCHWIMM_TIEF)
  const k = klemme((tief - 0.5) / 2, 0, 1), dist = 6 - 2 * k, hoch = 2.2 - 1.8 * k;
  const soll = new THREE.Vector3(pe.x + Math.sin(yaw) * dist, pe.y + hoch, pe.z + Math.cos(yaw) * dist);
  const seite = typeof sideView !== 'undefined' ? sideView : 0;
  if(seite){ const qx = Math.cos(eva.yaw), qz = -Math.sin(eva.yaw); soll.set(pe.x + qx * 6 * seite, pe.y + 0.6 + 0.6 * (1 - k), pe.z + qz * 6 * seite); }
  if(!schwimmCam || schwimmCam.distanceTo(soll) > 30) schwimmCam = camera.position.clone();
  schwimmCam.lerp(soll, Math.min(1, 6 * dt));
  camera.position.copy(schwimmCam); camera.up.set(0, 1, 0);
  camera.lookAt(pe.x, pe.y + 0.4, pe.z);
}
function schwimmUpdate(dt, inp){
  const g = eva.group;
  eva.yaw -= (inp.yaw || 0) * EVA_TURN * dt; g.rotation.y = eva.yaw;
  const a = -(inp.pitch || 0); fig.ausschlag = Math.abs(a); fig.tempo = 0;
  const v = a * SCHWIMM_V, E = sw.eintauchen;
  let nx = g.position.x - Math.sin(eva.yaw) * v * dt, nz = g.position.z - Math.cos(eva.yaw) * v * dt;
  if(E){ E.vor = Math.max(0, E.vor - E.vor * 1.2 * dt); nx -= Math.sin(eva.yaw) * E.vor * dt; nz -= Math.cos(eva.yaw) * E.vor * dt; }   // gleitet nach vorn weiter
  // harte Grenzen im Wasser: Boote am Steg, Stegpfaehle (flugspiel_neu.js) – nicht hindurchschwimmen
  if(FS.schwimmSperre && FS.schwimmSperre(g.position, nx, nz)){ nx = g.position.x; nz = g.position.z; if(E) E.vor = 0; }
  const s = FS.stegBei(nx, nz), unterSteg = s && FS.aufSteg(s, 0) && s.d > 0;
  if(!unterSteg && evaSolid(nx, nz)){ sw.aktiv = false; sw.eintauchen = null; if(fig.obj) fig.obj.rotation.x = 0;
    g.position.set(nx, evaFootY(nx, nz), nz); eva.vy = 0; eva.onGround = true; return; }
  if(isOpenWater(nx, nz) || unterSteg){ g.position.x = nx; g.position.z = nz; }
  // Tauchen (wie in Trip to Japan, Wunsch 03.11.2026): rechter Stick vor = abtauchen, zurueck = auftauchen (Tastatur E / Q), bis
  // SCHWIMM_GRUND m ueber dem Grund. Ohne Eingabe treibt er langsam hoch; an der Oberflaeche (bis 0,4 m darunter) liegt er fest auf der
  // Schwimmhoehe, sonst hinge er bei Duenung staendig unter der Linie. Die Oberflaeche geht vor (im Flachen liegt der Grund hoeher).
  const oben = seaYAt(g.position.x, g.position.z, dt) - SCHWIMM_TIEF, unten = seabedY(g.position.x, g.position.z) + SCHWIMM_GRUND;
  const d = tauchEingabe();
  let y = g.position.y + d * TAUCH_V * dt;
  if(d === 0 && y < oben) y = (oben - y < 0.4) ? oben : Math.min(oben, y + 0.4 * dt);
  g.position.y = Math.min(oben, Math.max(unten, y));
  if(E){                                                           // eintauchen: erst fallen, dann abwaerts gebremst und weich hinauf
    let ye = E.y === undefined ? g.position.y : E.y;
    if(E.luft){ E.vy -= 9.81 * dt; ye += E.vy * dt;
      if(ye <= oben + SCHWIMM_TIEF - 0.1){ E.luft = false; platsch(g.position.x, g.position.z, -E.vy); E.vy *= EINTAUCH.mit; } }
    else { E.vy = Math.min(EINTAUCH.hoch, E.vy + (EINTAUCH.auftrieb - EINTAUCH.bremse * E.vy) * dt); ye += E.vy * dt; }
    if(ye <= unten){ ye = unten; if(E.vy < 0) E.vy = 0; }
    E.y = ye;
    if(!E.luft && E.vy > 0 && ye >= oben){                         // wieder oben: kleiner Ring und ein paar Tropfen
      g.position.y = oben; sw.eintauchen = null;
      wasserRing(g.position.x, g.position.z, 0.8, 0.6); wasserTropfen(g.position.x, g.position.z, 0.8, 0.5, 6);
    } else {
      g.position.y = ye;
      // Neigung: sinkt er, geht der Kopf nach vorn unten (vorn ist -Z: negativer Winkel um x), steigt er, nach oben
      if(fig.obj && !E.luft) fig.obj.rotation.x = klemme(Math.atan2(E.vy, Math.max(1, E.vor + 0.5)), -EINTAUCH.neigung, EINTAUCH.neigung);
    }
  } else if(fig.obj && Math.abs(fig.obj.rotation.x) > 0.001) fig.obj.rotation.x *= Math.max(0, 1 - 5 * dt);   // Neigung weich zurueck
  eva.vy = 0; eva.onGround = true;
  state.pos.copy(eva.planeAt);
  evaKmh = Math.abs(v) * 3.6;
}

// ============================================================================================================================
// Schlauchboot: aussteigen (Y, nur wenn es steht), wieder einsteigen
// ============================================================================================================================
// Am Steg liegt seit 03.11.2026 kein Schlauchboot mehr, sondern das Segelboot aus dem Geheimland (segelboot.js, am selben Platz:
// links vom Steg, vor dem Feuerwehrboot). Das Schlauchboot kommt nur noch bei der Fallschirmlandung auf dem Meer (gelandet ->
// evaEnterDinghy). Faehrt man damit an Land, nimmt es die Engine weg (evaLeaveDinghy); ist man daraus geschwommen und an Land
// gegangen, verschwindet es ebenfalls (updateBoote).
const geparkt = { b: null };                                // das Schlauchboot, aus dem man schwimmen gegangen ist
function insBoot(b){
  eva.boat = b; eva.boatVel = new THREE.Vector3(0, 0, 0); eva.boatThr = 0; state.throttle = 0;
  sw.aktiv = false; fig.kniet = false; fig.aktion = null;
  eva.yaw = b.rotation.y; eva.group.rotation.y = eva.yaw;
  eva.group.position.set(b.position.x, b.position.y + (b.userData.floorY || 0), b.position.z);
  eva.vy = 0; eva.onGround = true; evaJumpFrom = null;
}
function bootSteht(){ const v = eva.boatVel; return !v || Math.hypot(v.x, v.z) < 0.6; }
// am Steg? (Bootsmitte bis 3,5 m neben den Planken)
function amStegAus(){
  const p = eva.boat.position, s = FS.stegBei(p.x, p.z);
  if(!s || s.d < 2 || s.d > FS.STEG.dEnde || Math.abs(s.q) > FS.STEG.B / 2 + 3.5) return null;
  return s;
}
// Aus dem Schlauchboot geht es nicht ins U-Boot (eingestiegen wird am Steg) – die Engine fragt dinghyTouchesHarborSub jedes Bild
dinghyTouchesHarborSub = function(){ return null; };
function bootAussteigen(){
  if(!bootSteht()) return;
  // Ins U-Boot steigt man ueber den Steg (Wunsch 03.11.2026) – nicht mehr aus dem Schlauchboot am Rumpf
  const b = eva.boat, s = amStegAus();
  if(s){                                                    // auf den Steg: das Boot ist wieder an seinem Platz
    scene.remove(b); eva.boat = null; eva.boatVel = null; eva.boatThr = 0; state.throttle = 0;
    const w = FS.stegLokal(s.R, s.d, Math.sign(s.q || 1) * (FS.STEG.B / 2 - 0.7)), x = s.R.info.wx + w.x, z = s.R.info.wz + w.z;
    eva.group.position.set(x, FS.stegY(s.d), z); eva.vy = 0; eva.onGround = true;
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
  // das geparkte Schlauchboot schaukelt auf der Welle; weit weg verschwindet es – und sobald man an Land ist (Wunsch 03.11.2026:
  // "Sobald man an Land ist, ist das Schlauchboot weg"): zu Fuss, nicht schwimmend, nicht in einem Boot, nicht im Sprung
  const b = geparkt.b;
  if(b){ b.position.y = seaYAt(b.position.x, b.position.z, dt) - DINGHY_DRAFT;
    const p = eva ? eva.group.position : state.pos, anLand = !!(eva && !eva.boat && !sw.aktiv && !SP.aktiv);
    if(!b.parent || anLand || !eva || Math.hypot(b.position.x - p.x, b.position.z - p.z) > 250){ if(b.parent) scene.remove(b); geparkt.b = null; } }
}
// Y: Schlauchboot, Schwimmen, sonst wie die Engine (einsteigen) – und wo nichts ist: Backflip (das Segelboot: segelboot.js davor)
const evaBoardYOrig = evaBoardY;
evaBoardY = function(){
  if(!eva || SP.aktiv) return;
  if(eva.boat){ bootAussteigen(); return; }
  if(sw.aktiv){ if(geparktNah()) wiederEinsteigen(); return; }
  if(eva.rover) return evaBoardYOrig.apply(this, arguments);
  if(roverNear() || parkPlaneNear() || evaCanBoard() || harborBoatNear() || harborSubNear()){ fig.kniet = false; fig.aktion = null; return evaBoardYOrig.apply(this, arguments); }
  backflip();
};
// gelbes Y (flugspiel_neu.js updateY): ueber dem Schlauchboot zum Wieder-Einsteigen, im stehenden Boot zum Aussteigen (Segelboot: segelboot.js)
const _yz = new THREE.Vector3();
FS.yZusatz = function(){
  if(SP.aktiv) return false;
  if(!eva) return null;
  if(eva.boat) return bootSteht() ? _yz.set(eva.group.position.x, eva.group.position.y + 2.4, eva.group.position.z) : false;
  if(sw.aktiv) return geparktNah() ? _yz.set(geparkt.b.position.x, geparkt.b.position.y + 2.2, geparkt.b.position.z) : false;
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
// Vom Skateboard in der Luft (auto.js skateWeg, Live-Wunsch 01.01.2027 abends: "im Sprung am Gipfel Y druecken, dann waere man im Fall
// fuer den Fallschirm"): die Figur verlaesst den Lauf-Modus und faellt frei wie nach dem Absprung aus dem Flugzeug (ohne Flieger);
// gelandet() macht unten wieder eine laufende Figur daraus
// hoch (Fuji-Ausbruch, inselwelt.js): erst frei hinauf bis zum hoechsten Punkt – kein Gleiten, kein Schirm, solange es steigt
function sprungVomBrett(x, y, z, vx, vy, vz, yaw, hoch){
  if(!eva || SP.aktiv || locale !== 'earth' || !fig.obj) return false;
  if(eva.group && eva.group.parent) eva.group.parent.remove(eva.group);
  if(fig.obj.parent) fig.obj.parent.remove(fig.obj);
  eva = null; planeGroup.visible = false;
  SP.aktiv = true; SP.phase = 'fall'; SP.t = 0; SP.flieger = null; SP.yaw = yaw; SP.hoch = !!hoch;
  const g = new THREE.Group(), d = new THREE.Group(); d.add(fig.obj); g.add(d); scene.add(g); SP.g = g; SP.d = d; SP.rolle = 0; SP.salto = 0;
  g.position.set(x, y, z); SP.v.set(vx, vy, vz); SP.cam.copy(camera.position);
  state.pos.set(x, y, z); state.vel.copy(SP.v); state.onGround = false; state.throttle = 0; fig.aktion = null; fig.kniet = false;
  neuStarten('fall', 0.2, 1);
  return true;
}
FS.sprungVomBrett = sprungVomBrett;
function absprung(){
  if(eva || state.onGround || SP.aktiv || locale !== 'earth' || !fig.obj) return false;
  SP.aktiv = true; SP.phase = 'fall'; SP.t = 0;
  // cloneSkinned statt clone(true): beim X-Wing (Skelett) hinge die Kopie sonst an den Knochen des unsichtbaren Originals und bliebe
  // an der Absprungstelle stehen, statt weiterzufliegen (fuer die starren Flugzeuge ist es dasselbe wie clone(true))
  const f = cloneSkinned(planeGroup); xwOhneCulling(f); scene.add(f); SP.flieger = { g: f, v: state.vel.clone(), t: 0, faellt: !!(FS.absturz || state.falling) };   // fliegt geradeaus weiter (im Absturz: trudelt hinunter)
  FS.absturz = null;
  planeGroup.visible = false;
  const e = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ'), back = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quat);
  SP.yaw = e.y;
  if(fig.obj.parent) fig.obj.parent.remove(fig.obj);
  // aussen Lage und Kurs, innen (SP.d) die Tricks um die Koerpermitte
  const g = new THREE.Group(), d = new THREE.Group(); d.add(fig.obj); g.add(d); scene.add(g); SP.g = g; SP.d = d; SP.rolle = 0; SP.salto = 0;
  g.position.set(state.pos.x + back.x * 8, state.pos.y - 3, state.pos.z + back.z * 8);
  SP.v.copy(state.vel).multiplyScalar(0.6); SP.v.y = Math.min(0, SP.v.y);
  SP.cam.copy(camera.position);
  state.throttle = 0; fig.aktion = null; fig.kniet = false;
  neuStarten('fall', 0.2, 1);
  return true;
}
// ---- Tricks im freien Fall und im Flug (wie im Geheimland fallschirm.js / Trip to Japan finale.js, Wunsch 03.11.2026) ----------------
// Rolle um die Laengsachse: RT / LT (Tastatur E / Q), ~1,4 s je Rolle. Salto um die Querachse: rechter Stick vor/zurueck (Tastatur
// I / K), vor = Kopf runter. Losgelassen richtet er sich weich auf die naechste ganze Umdrehung auf. Gedreht wird um die Koerpermitte
// (TRICK_MITTE m ueber dem Ursprung), keine Trickanzeige. Am Schirm keine Tricks (schirmAuf stellt gerade).
const TRICK_MITTE = 0.8;
const _tq1 = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tX = new THREE.Vector3(1, 0, 0), _tZ = new THREE.Vector3(0, 0, 1), _tM = new THREE.Vector3();
function trickStick(){
  let x = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0), y = (keys['KeyK'] ? 1 : 0) - (keys['KeyI'] ? 1 : 0);
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0;
    if(Math.abs(rt - lt) > 0.1) x = rt - lt; const ay = gp.axes[3] || 0; if(Math.abs(ay) > 0.25) y = ay;
    const ax = gp.axes[2] || 0; if(Math.abs(ax) > 0.25 && Math.abs(rt - lt) <= 0.1) x = ax; }   // rechter Stick seitlich = Rolle (wie SFG, Wunsch 30.12.2026)
  return { x, y };
}
function trickPose(){
  if(!SP.d) return;
  SP.d.quaternion.copy(_tq1.setFromAxisAngle(_tX, SP.salto)).multiply(_tq2.setFromAxisAngle(_tZ, SP.rolle));
  _tM.set(0, TRICK_MITTE, 0); SP.d.position.copy(_tM).sub(_tM.clone().applyQuaternion(SP.d.quaternion));   // Mitte bleibt, wo sie ist
}
function trickSchritt(dt){
  const rs = trickStick();
  SP.rolle -= rs.x * 4.5 * dt;
  SP.salto += rs.y * 3.5 * dt;
  if(!rs.x && !rs.y){ const z = (w) => Math.round(w / (2 * Math.PI)) * 2 * Math.PI, f = Math.min(1, dt * 2.5);
    SP.rolle += (z(SP.rolle) - SP.rolle) * f; SP.salto += (z(SP.salto) - SP.salto) * f; }
  trickPose();
}
function schirmAuf(){
  if(!SP.aktiv || SP.phase === 'schirm') return;
  SP.phase = 'schirm';
  SP.rolle = 0; SP.salto = 0; trickPose();                 // am Schirm haengt er gerade
  const ch = makeParachute();                                // Engine: [0] Astronaut, [1] der Schirm (chute2, TopNotch Assets)
  const pc = ch.children[1];
  if(pc){ ch.remove(pc); pc.position.add(SCHIRM_VERSATZ); SP.g.add(pc); SP.schirm = pc; }
  SP.g.rotation.set(0, SP.yaw, 0);
  figurAnim('hang', 0.3, 1);
  SP.v.y = Math.max(SP.v.y, -20);
}
// Einsatz ohne eigenen Absturz (der verlassene Flieger schlaegt allein auf): die Engine raeumt Feuerwehr und Sirene nur im
// Absturz-Reset ab (state.crashed, 3 s) – hier lief die Sirene endlos weiter (Live-Wunsch 04.11.2026). Eigener Takt: EINSATZ_T s
// loeschen, dann abziehen.
const EINSATZ_T = 6; FS.einsatzT = 0;
function einsatzSchritt(dt){
  if(!(FS.einsatzT > 0)) return;
  if(state.crashed){ FS.einsatzT = 0; return; }          // eigener Absturz: ab hier macht es die Engine
  updateRescue(dt); FS.einsatzT -= dt;
  if(FS.einsatzT <= 0) clearRescue();
}
function sprungSchritt(dt){
  const f = SP.flieger;
  if(f){ f.t += dt;
    if(f.faellt){ f.v.y -= 26 * dt; f.g.rotateX(1.0 * dt); f.g.rotateY(1.4 * dt); f.g.rotateZ(2.2 * dt);
      if(f.g.position.y + f.v.y * dt <= surfaceY(f.g.position.x, f.g.position.z)){ playCrash(); crashRescue(f.g.position.x, f.g.position.z, isOnLand(f.g.position.x, f.g.position.z)); FS.einsatzT = EINSATZ_T; scene.remove(f.g); SP.flieger = null; } }
    if(SP.flieger){ f.g.position.addScaledVector(f.v, dt); if(f.t > 14 && !f.faellt){ scene.remove(f.g); SP.flieger = null; } } }
  SP.t += dt;
  const st = sprungStick(), p = SP.g.position, h = p.y - bodenUnter(p.x, p.z);
  const fx = -Math.sin(SP.yaw), fz = -Math.cos(SP.yaw);
  if(SP.phase === 'fall'){
    SP.v.y = Math.max(-FALL_MAX, SP.v.y - 9.81 * dt);
    const k = Math.max(0, 1 - 0.6 * dt); SP.v.x *= k; SP.v.z *= k;
    SP.g.rotation.set(0, SP.yaw, 0); trickSchritt(dt);
    if(SP.hoch && SP.v.y <= 0){ SP.hoch = false; SP.t = 0; }                // oben: ab hier wie jeder Absprung
    if(SP.t > FALL_T && !SP.hoch){ SP.phase = 'flug'; figurAnim('fly', 0.6, 1); }
  } else if(SP.phase === 'flug'){
    SP.yaw -= st.x * 1.3 * dt;
    const vor = FLUG_VOR[0] + (FLUG_VOR[1] - FLUG_VOR[0]) * klemme(0.5 - st.y * 0.5, 0, 1), a = Math.min(1, dt * 0.8);
    SP.v.x += (fx * vor - SP.v.x) * a; SP.v.z += (fz * vor - SP.v.z) * a;
    SP.v.y += (-FLUG_SINK - SP.v.y) * Math.min(1, dt * 0.6);
    SP.g.rotation.set(0, SP.yaw, -st.x * 0.35, 'YXZ');      // in die Kurve gelegt
    trickSchritt(dt);
  } else {
    SP.yaw -= st.x * 0.8 * dt;
    const vor = SCHIRM_VOR[0] + (SCHIRM_VOR[1] - SCHIRM_VOR[0]) * klemme(0.5 - st.y * 0.5, 0, 1), a = Math.min(1, dt * 1.5);
    SP.v.x += (fx * vor - SP.v.x) * a; SP.v.z += (fz * vor - SP.v.z) * a;
    SP.v.y += (-SINK_SCHIRM - SP.v.y) * a;
    SP.g.rotation.set(0, SP.yaw, Math.sin(SP.t * 1.3) * 0.06 - st.x * 0.12, 'YXZ');
  }
  if(SP.phase !== 'schirm' && h < SCHIRM_AUF && !SP.hoch) schirmAuf();
  if(!SP.hoch) thermik(dt, p);
  p.addScaledVector(SP.v, dt); p.addScaledVector(SP.th, dt);
  state.pos.copy(p); state.vel.copy(SP.v); state.onGround = false; state.throttle = 0;
  const gy = bodenUnter(p.x, p.z);
  if(p.y <= gy){ p.y = gy; gelandet(p.x, p.z); }
}
// Thermik ueber dem Fuji (Live-Wunsch 01.01.2027 spaet: "wenn man ueber dem Fuji abgesprungen ist, muesste einen die warme Luft schnell nach
// oben und nochmal zur Seite schieben"): ueber dem Krater steht eine Saeule warmer Luft (Radius TH.R x Bergradius, bis TH.OBEN m ueber dem
// Krater, oben weich aus). Sie hebt mit bis zu TH.AUF m/s (im Ausbruch x TH.AUS), ab TH.SEITE_AB m ueber dem Krater schiebt sie mit bis zu
// TH.SEITE m/s zur Seite (Windrichtung je Berg) – so kommt man aus ihr heraus und gleitet weiter. Eigene Geschwindigkeit SP.th, weich (TH.K).
const TH = { R: 0.45, OBEN: 170, AUS_OBEN: 60, AUF: 18, AUS: 1.4, SEITE: 9, SEITE_AB: 60, SEITE_VOLL: 130, K: 1.8 };
SP.th = new THREE.Vector3();
function thermik(dt, p){
  let zx = 0, zy = 0, zz = 0;
  const F = locale === 'earth' && FS.fujiHier ? FS.fujiHier(p.x, p.z) : null;
  if(F){ const d = Math.hypot(p.x - F.x, p.z - F.z), R = F.r * TH.R, hk = p.y - (ISLAND_Y + F.h);
    if(d < R && hk > -15 && hk < TH.OBEN){
      let aus = false; if(FS.vulkane) for(const V of FS.vulkane.values()) if(V.a && V.F && Math.hypot(V.F.x - F.x, V.F.z - F.z) < 1) aus = true;
      const quer = 1 - (d / R) * (d / R), oben = klemme((TH.OBEN - hk) / TH.AUS_OBEN, 0, 1);
      zy = TH.AUF * (aus ? TH.AUS : 1) * quer * oben;
      const sk = klemme((hk - TH.SEITE_AB) / (TH.SEITE_VOLL - TH.SEITE_AB), 0, 1), s = sk * sk * (3 - 2 * sk);
      zx = F.c * TH.SEITE * s; zz = F.s * TH.SEITE * s; } }
  const k = Math.min(1, dt * TH.K); SP.th.x += (zx - SP.th.x) * k; SP.th.y += (zy - SP.th.y) * k; SP.th.z += (zz - SP.th.z) * k;
}
function gelandet(x, z){
  SP.th.set(0, 0, 0);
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
  kulisseTauschen();
  // im Wasser: ins Schlauchboot (Engine), in der Watzone steht er
  if(locale === 'earth' && !evaSolid(x, z) && isOpenWater(x, z)){ FS.schirmLandung = true; try { evaEnterDinghy(x, z); } finally { FS.schirmLandung = false; } }
  jetSnapCam();
}
// Kamera beim Sprung: hinter der Figur, im freien Fall/Flug hoeher und naeher, am Schirm weiter weg (wie im Geheimland)
const _cp = new THREE.Vector3();
function sprungKamera(){
  const p = SP.g.position, fx = -Math.sin(SP.yaw), fz = -Math.cos(SP.yaw), schirm = SP.phase === 'schirm';
  const hinten = schirm ? 13 : 8, hoch = schirm ? 3.2 : 4.5;
  _cp.set(p.x - fx * hinten, p.y + hoch, p.z - fz * hinten);
  // LB/RB gehalten (Engine sideView, Live-Wunsch 04.11.2026): Blick von links bzw. rechts auf die Figur – links der Blickrichtung ist (fz, -fx)
  const seite = typeof sideView !== 'undefined' ? sideView : 0;
  if(seite){ const ab = schirm ? 14 : 10; _cp.set(p.x - fz * seite * ab, p.y + (schirm ? 1.5 : 1), p.z + fx * seite * ab); }
  const w = schirm ? 0.12 : 0.3;
  SP.cam.x += (_cp.x - SP.cam.x) * w; SP.cam.z += (_cp.z - SP.cam.z) * w; SP.cam.y = Math.max(_cp.y, bodenUnter(SP.cam.x, SP.cam.z) + 3);
  camera.position.copy(SP.cam); camera.up.set(0, 1, 0);
  if(seite) camera.lookAt(p.x, p.y + (schirm ? 1.5 : 0), p.z);
  else camera.lookAt(p.x + fx * 5, p.y + (schirm ? 0.4 : -2.5), p.z + fz * 5);
}
// Windfaeden im freien Fall und im Flug (Live-Wunsch 04.11.2026, wie beim Segeln): feine Striche in der Luft, die an der Figur vorbeiziehen.
// Sie stehen in der Luft still und liegen laengs der Bewegung (senkrecht UND waagerecht: SP.v) – faellt man, kommen sie von schraeg vorn
// unten und ziehen nach oben vorbei. Erst ab WIND_AB m/s, weich ein- und ausgeblendet; am Schirm (7 m/s) keine.
const WIND_N = 34, WIND_AB = 18, WIND_OPAZ = 0.55, _wv = new THREE.Vector3(), _wq = new THREE.Vector3(), _wr = new THREE.Vector3();
let windL = null, windPos = null; const windT = [];
function windFaeden(dt){
  if(!windL){ windPos = new Float32Array(WIND_N * 6); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
    windL = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    windL.frustumCulled = false; windL.userData.deko = true; scene.add(windL); for(let i = 0; i < WIND_N; i++) windT.push({ x: 0, y: 0, z: 0, neu: true }); }
  const an = SP.aktiv && SP.g && SP.phase !== 'schirm', v = an ? SP.v.length() : 0, st = Math.max(0, Math.min(1, (v - WIND_AB) / 15));
  windL.material.opacity += (WIND_OPAZ * st - windL.material.opacity) * Math.min(1, dt * 3);
  windL.visible = windL.material.opacity > 0.005;
  if(!windL.visible || !SP.g || v < 1){ for(const w of windT) w.neu = true; return; }
  const p = SP.g.position, d = _wv.copy(SP.v).divideScalar(v);
  _wq.set(0, 1, 0); if(Math.abs(d.y) > 0.9) _wq.set(1, 0, 0); _wq.cross(d).normalize(); _wr.copy(d).cross(_wq);   // zwei Achsen quer zur Bewegung
  const len = 0.6 + v * 0.05;
  windT.forEach((w, i) => {
    const vor = (w.x - p.x) * d.x + (w.y - p.y) * d.y + (w.z - p.z) * d.z;
    if(w.neu || vor < -6 || vor > 40){ const ab = 8 + Math.random() * 26, a = Math.random() * Math.PI * 2, rr = 1.6 + Math.random() * 4.5;   // vorn, rund um die Bahn (Mitte frei)
      w.x = p.x + d.x * ab + (_wq.x * Math.cos(a) + _wr.x * Math.sin(a)) * rr; w.y = p.y + d.y * ab + (_wq.y * Math.cos(a) + _wr.y * Math.sin(a)) * rr;
      w.z = p.z + d.z * ab + (_wq.z * Math.cos(a) + _wr.z * Math.sin(a)) * rr; w.neu = false; }
    windPos.set([w.x, w.y, w.z, w.x + d.x * len, w.y + d.y * len, w.z + d.z * len], i * 6);
  });
  windL.geometry.attributes.position.needsUpdate = true;
}
// Einhaengen: B springt ab (im Sprung nichts mehr: der Schirm oeffnet bei 75 m von selbst), waehrend des Sprungs keine Flugphysik, eigene Kamera
const buttonBOrig = buttonB;
buttonB = function(){
  // im Sprung tut B nichts (Live-Wunsch 03.11.2026: die Flugphase dauert bis SCHIRM_AUF = 75 m ueber dem Boden; ein zweites B oeffnete
  // den Schirm vorher sofort, auch in ueber 1.000 m) – der Schirm geht nur noch von selbst auf
  if(SP.aktiv) return;
  // Seit 04.11.2026 ist B die Spezialfunktion (Wasser, Kisten, Laser, ...) – abgesprungen wird mit Y (Live-Wunsch: "Y = aussteigen");
  // der Schleudersitz der Engine (Mustang, Eurofighter = AlphaJet) entfaellt ("das macht ja jetzt Y")
  if(!eva && (isMustang() || isAlphaJet())) return;
  return buttonBOrig.apply(this, arguments);
};
// Y in der Luft = abspringen (Fallschirm) in jedem Flugzeug (vorher B; die Engine richtete mit Y in der Luft den Flieger gerade)
const buttonYSprung = buttonY;
buttonY = function(){
  if(SP.aktiv) return;
  if(!eva && !state.onGround && locale === 'earth' && !isWaterCraft()){ if(absprung()) return; }
  return buttonYSprung.apply(this, arguments);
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
  // (Controller-X loest seit 04.11.2026 keine Aktion mehr aus: X bremst, die Aktion liegt auf B)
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
  playCrash();
  trudelnStart();
}
// Trudeln nach jedem Aufprall in der Luft (Wunsch 03.11.2026) – KI-Flieger, Gebaeude, Berg: keine Steuerung mehr, kein Schub, das
// Fahrwerk bleibt, wie es war (updateEuroFahrwerk und der X-Wing-Clip laufen nicht). Der Flieger kippt zuegig auf TRUDEL_NICK nach
// unten und dreht sich dabei um die Hochachse (TRUDEL_DREH), sein Schwerpunkt zieht eine enge Schraube (TRUDEL_R) – die Fahrt von
// vorher ist nach ~1 s weg, er segelt also nicht weiter. Fallen: TRUDEL_G m/s^2 bis TRUDEL_VMAX. Der Aufprall am Hindernis hat das
// erste Geraeusch schon gemacht (Engine bzw. absturzStart), der Aufschlag am Boden macht das zweite.
const TRUDEL_NICK = -1.05, TRUDEL_DREH = 2.6, TRUDEL_R = 6, TRUDEL_G = 30, TRUDEL_VMAX = 85;
function trudelnStart(){
  const e = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ');
  FS.absturz = { t: 0, nick: e.x, gier: e.y, roll: e.z, w: 0, mx: state.pos.x, mz: state.pos.z, vx: state.vel.x * 0.5, vz: state.vel.z * 0.5 };
  state.throttle = 0; state.falling = false; state.stalling = false; boosting = false;
  state.vel.set(0, Math.min(0, state.vel.y) - 4, 0);
}
function absturzSchritt(dt){
  const A = FS.absturz; A.t += dt;
  const k = Math.min(1, dt * 2.5);
  A.nick += (TRUDEL_NICK - A.nick) * k; A.roll += (0.5 - A.roll) * k;          // Nase runter, leicht auf der Seite
  A.w = Math.min(TRUDEL_DREH, A.w + TRUDEL_DREH * 1.5 * dt);                   // Drehung kommt in ~0,7 s
  A.gier += A.w * dt;
  state.quat.setFromEuler(new THREE.Euler(A.nick, A.gier, A.roll, 'YXZ'));
  const d = Math.exp(-2.2 * dt); A.vx *= d; A.vz *= d;                         // Restfahrt der Mitte
  A.mx += A.vx * dt; A.mz += A.vz * dt;
  const r = TRUDEL_R * Math.min(1, A.t / 0.8);                                 // die Schraube oeffnet sich weich
  state.pos.x = A.mx + Math.cos(A.gier) * r; state.pos.z = A.mz - Math.sin(A.gier) * r;
  state.vel.y = Math.max(-TRUDEL_VMAX, state.vel.y - TRUDEL_G * dt);
  state.pos.y += state.vel.y * dt; state.throttle = 0;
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
  // Gebaeude/Berg: die Engine laesst den Flieger senkrecht fallen (state.falling) und liest dabei weiter die Steuerung – hier gleich
  // ins Trudeln (ihr erstes Crash-Geraeusch ist schon gespielt, die Fahrt hat sie am Hindernis schon auf 0 gesetzt)
  if(state.falling && !eva && !state.crashed) trudelnStart();
  kiZusammenstoss();
  return r;
};
// Fahrwerk: im Trudeln und als Wrack faehrt es nicht aus (die Engine fuhr es unter 50 m und bei wenig Schub aus, am Boden immer)
const euroFahrwerkOrig = updateEuroFahrwerk;
updateEuroFahrwerk = function(){ if(FS.absturz || state.falling || state.crashed) return; return euroFahrwerkOrig.apply(this, arguments); };

// ============================================================================================================================
// Jedes Bild (nach der Kamera der Engine und flugspiel_neu.js)
// ============================================================================================================================
// ---- Kamerablick bleibt stehen (wie im Geheimland und Trip to Japan, Wunsch 03.11.2026) ----------------------------------------
// Mit dem rechten Stick gedreht oder gehoben, bleibt die Kamera so, solange die Figur steht. Erst wenn sie laeuft, springt oder rollt
// (oder im Wasser, im Schlauchboot, im Rover), gleitet sie wie bisher hinter sie zurueck. Die Engine zieht ohne Eingabe jedes Bild um
// k = EVA_LOOK_RETURN * dt zurueck – darum vorher um genau so viel vergroessert, dann rechnet sie mit dem alten Winkel.
function kameraZurueck(){
  while(evaOrbit > Math.PI) evaOrbit -= 2 * Math.PI; while(evaOrbit < -Math.PI) evaOrbit += 2 * Math.PI;   // kuerzester Weg zurueck
  if(!eva || eva.boat || eva.rover || eva.jet || sw.aktiv || SP.aktiv) return true;
  return fig.tempo > 0.05 || !eva.onGround || fig.aktion === 'jump' || fig.aktion === 'roll';
}
function kameraMitHalten(f, self, args){
  const blick = Math.abs(lookX) > 0.01 || Math.abs(lookY) > 0.01, seite = typeof sideView !== 'undefined' ? sideView : 0;
  if(eva && !blick && !seite && !kameraZurueck()){
    const k = Math.min(1, EVA_LOOK_RETURN * (dtCam || 0));
    if(k < 0.9){ const o = evaOrbit, p = evaPitch; evaOrbit = o / (1 - k); evaPitch = p / (1 - k);
      try { return f.apply(self, args); } finally { evaOrbit = o; evaPitch = p; } }
  }
  return f.apply(self, args);
}
// ---- Kamera beim Tanz: langsame Kreisfahrt um die Figur (eine Runde in KAM_RUNDE s), etwas weiter weg und hoeher ------------------
// Wie beim Gitarrespielen im Geheimland. Der rechte Stick dreht selbst weiter (die Engine nimmt lookX), danach laeuft die Fahrt weiter.
// Weich ueberblendet (tanzW), am Ende gleitet die Kamera zurueck hinter die Figur, sobald sie laeuft (kameraZurueck).
const TANZ_NACH = 12, KAM_RUNDE = 40, KAM_WEIT = 1.6;
let tanzW = 0, tanzCam = null;
function tanzKamera(dt){
  const soll = eva && !eva.boat && !eva.rover && !sw.aktiv && fig.cur === 'dance_hiphop' ? 1 : 0;
  tanzW += (soll - tanzW) * Math.min(1, 1.2 * dt);
  if(!eva || tanzW < 0.01){ tanzCam = null; return; }
  if(soll && Math.abs(lookX) <= 0.01) evaOrbit += (Math.PI * 2 / KAM_RUNDE) * dt * tanzW;
  const p = eva.group.position, yaw = eva.yaw + evaOrbit, w = tanzW;
  let dist = 7 * (1 + (KAM_WEIT - 1) * w);
  for(let s = 1.5; s <= dist; s += 0.5){                           // steht hinter der Figur etwas (Haus, Palme): naeher heran
    const x = p.x + Math.sin(yaw) * s, z = p.z + Math.cos(yaw) * s;
    if(hitsBuilding(x, p.y + 2.5, z, false)){ dist = Math.max(4, s - 1); break; }
  }
  const ziel = new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + 3.4 + 1.0 * w, p.z + Math.cos(yaw) * dist);
  if(!tanzCam) tanzCam = camera.position.clone();
  tanzCam.lerp(ziel, Math.min(1, 3 * dt));
  camera.position.lerp(tanzCam, w);
  camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + 1.0, p.z);
}
// Schritte (Wunsch 03.11.2026: "leise und dezent im Hintergrund. wirklich dezent"): Grasschritte, solange die Figur geht oder rennt –
// nicht im Wasser (Schwimmen, Watzone), nicht im Sprung oder Fall, nicht bei Aktionen (Rolle, Headspin, Tanz), nicht im Boot oder Rover.
// Zwei Schritte je Durchlauf der Lauf-Animation (Takt der Fuesse), jeder ein zufaelliger der 7 Schnipsel (ambient.js FMS_AMB.schritte),
// leicht verstimmt und verschieden laut, damit es nicht maschinell klingt. Auf dem Mond still (kein Schall im Vakuum).
// Zum Vergleich: Moewen 0,21, Meer 0,17 (Dauerton). Ein Schritt ist kurz und gedaempft, er braucht daher fast so viel Lautstaerke.
const SCHRITT_VOL = { walk: 0.165, run_slow: 0.21, run: 0.255 };   // 03.11.2026: 0,035 .. 0,06 ging unter den Moewen unter, dann 0,11 .. 0,17 noch 50 % zu leise
let schrittBufs = null, schrittLaedt = false, schrittPhase = -1, schrittLetzter = -1;
function schrittTon(){
  if(!soundOn || !audioCtx || !window.FMS_AMB || !window.FMS_AMB.schritte) return;
  if(!schrittBufs){
    if(!schrittLaedt){ schrittLaedt = true; Promise.all(window.FMS_AMB.schritte.map(decodeSound)).then(b => { schrittBufs = b; }).catch(e => console.warn('Schritte:', e)); }
    return;
  }
  const vol = SCHRITT_VOL[fig.cur], a = vol && fig.acts[fig.cur], p = eva && eva.group && eva.group.position;
  const an = a && p && !SP.aktiv && !eva.boat && !eva.rover && !sw.aktiv && eva.onGround && !fig.aktion && !fig.kniet && locale !== 'moon'
    && !(FS.watGrund && FS.watGrund(p.x, p.z) !== null);
  if(!an){ schrittPhase = -1; return; }
  const ph = (a.time / a.getClip().duration * 2) % 1;
  if(schrittPhase >= 0 && ph < schrittPhase){
    let i = Math.floor(Math.random() * schrittBufs.length); if(i === schrittLetzter) i = (i + 1) % schrittBufs.length; schrittLetzter = i;
    const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
    src.buffer = schrittBufs[i]; src.playbackRate.value = 0.92 + Math.random() * 0.16;
    g.gain.value = vol * (0.85 + Math.random() * 0.3);
    src.connect(g).connect(audioCtx.destination); src.start(); FS.schritte = (FS.schritte || 0) + 1;   // Zaehler zum Nachsehen in der Konsole
  }
  schrittPhase = ph;
}
// Vibration nur, solange jemand im Flugzeug sitzt (Live-Befund 03.11.2026: nach dem Absprung ueber einer Insel vibrierte der Controller
// ohne Ende weiter, auch nach der Landung zu Fuss). Ursache: das unsichtbare echte Flugzeug (state) bleibt nach dem Absprung im Zustand
// "Stall" stehen, und updateRumble stoesst dafuer alle 0,22 s ein Zittern an – ohne zu fragen, ob noch jemand drin ist. Im Sprung, am
// Schirm und zu Fuss deshalb keine Flugzeug-Vibration; die Flanken (Crash, Aufsetzen) laufen still mit, damit beim Wiedereinsteigen
// nichts nachtraeglich ausgeloest wird. Beim Uebergang einmal stopRumble (ein gerade laufender Stoss endet sofort).
const updateRumbleFlug = updateRumble;
let rumbleOhnePilot = false;
updateRumble = function(dt){
  const ohne = !!(SP.aktiv || (eva && !eva.boat));
  if(ohne){
    if(!rumbleOhnePilot) stopRumble();
    rumbleOhnePilot = true;
    _rumPrevCrashed = state.crashed; _rumPrevGround = state.onGround; _rumStallT = 0;
    return;
  }
  rumbleOhnePilot = false;
  return updateRumbleFlug.apply(this, arguments);
};
const camVorher = updateCamera;
updateCamera = function(){
  const r = kameraMitHalten(camVorher, this, arguments);
  const dt = dtCam || 0;
  figurWache();
  tastenLesen();
  updateFigur(dt);
  schrittTon();
  updateBoote(dt);
  aktionXTakt();
  einsatzSchritt(dt);
  windFaeden(dt);
  if(SP.aktiv && SP.g){ planeGroup.visible = false; if(typeof planeShadow !== 'undefined') planeShadow.visible = false; sprungKamera(); }
  else if(eva && sw.aktiv){ schwimmKamera(dt); tanzW = 0; tanzCam = null; }
  else { schwimmCam = null; tanzKamera(dt); }
  return r;
};
})();
