// Flugspiel – mit der Ariane fliegen (Wunsch des Juengsten, 30.12.2026).
// Laedt nach auto.js. Die Ariane 6 auf der Startrampe am Vorfeld startet nicht mehr von selbst, wenn man naeherkommt (Engine updateRockets):
// sie steht wie jedes Fahrzeug, zu Fuss zeigt ein blaues Viereck um die Rampe, Y = einsteigen.
//   Erde: Countdown 3-2-1, dann startet sie senkrecht. Oben (WECHSEL_ERDE) Ueberblendung, und sie kommt per Zufall 50/50 ("mal so, mal so")
//   ueber dem Mond oder dem Mars heraus und landet senkrecht auf einer Kopie der Startrampe: auf dem Mond neben der Basis (MOND_AB m vom
//   Zentrum, auf deren flacher Flaeche), auf dem Mars am Landepunkt der Engine (0,0) – dort stellt die Engine den Rover 30 m daneben ab.
//   Y = aussteigen (umherlaufen, Rover fahren); Y im blauen Viereck = wieder einsteigen; Schub geben = Start. Oben Ueberblendung, und sie
//   landet senkrecht in ihrer eigenen Rampe auf der Insel, von der sie gestartet ist. Y = aussteigen, fertig.
// Das eigene Flugzeug bleibt solange auf der Erde geparkt (gemerkt, auf Mond und Mars unsichtbar, danach wieder an seinem Platz).
// Technisch ist die Rakete, in der man sitzt, eva.rover (wie die Autos in auto.js): Eingaben, Y (evaLeaveRover), Ringe aus.
(function(){
'use strict';
const FS = window.FS_NEU; if(!FS){ console.warn('ariane.js: FS_NEU fehlt'); return; }

const AR = { ZONE: 9, COUNT: 3, A: 10, VMAX: 260, WECHSEL_ERDE: 1500, WECHSEL_ZIEL: 900, ANFLUG_ZIEL: 650, ANFLUG_ERDE: 750,
  SINK_A: 5.0, SINK_MIN: 2.5, MOND_AB: 150, MARS: { x: 0, z: 0 }, SCHUB: 0.05, AUS: 7, RING_SICHT: 120 };
// phase: 'aus' (keine Mission) · 'count' · 'steigen' · 'sinken' · 'steht' · ort: 'erde' | 'moon' | 'mars'
const R = { phase: 'aus', ort: 'erde', heim: null, g: null, pad: null, x: 0, z: 0, y: 0, v: 0, t: 0, zahl: 0, D: new THREE.Vector3(1, 0, 0) };

// ---- Modell: Klon der Engine-Rakete, Flamme und Rauch wie in buildIsland --------------------------------------------------------
function raketeBauen(){
  if(typeof rocketTemplate === 'undefined' || !rocketTemplate) return null;
  const g = rocketTemplate.clone(true), fg = new THREE.Group();
  for(let i = 0; i < 5; i++){ const fl = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.random() * 0.8, 9 + Math.random() * 5, 6), flameMat);
    fl.rotation.x = Math.PI; fl.position.set((Math.random() - 0.5) * 2.4, -4, (Math.random() - 0.5) * 2.4); fg.add(fl); }
  for(let i = 0; i < 4; i++){ const sm = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 2.5, 6, 5), smokeMat);
    sm.position.set((Math.random() - 0.5) * 9, -2 - Math.random() * 4, (Math.random() - 0.5) * 9); fg.add(sm); }
  fg.visible = false; g.add(fg); g.userData.flame = fg; g.userData.ariane = true;
  return g;
}
function flamme(an){ const f = R.g && R.g.userData.flame; if(!f) return; f.visible = an; if(an) for(const fl of f.children) fl.scale.y = 0.7 + Math.random() * 0.6; }
const drin = () => !!(eva && R.g && eva.rover === R.g);
const zuFuss = () => !!(eva && !eva.rover && !eva.boat && !eva.jet);
const boden = () => R.ort === 'erde' ? ISLAND_Y : surfaceY(R.x, R.z);

// ---- Rampen der Erde: die naechste mit stehender Rakete -------------------------------------------------------------------------
function rampeNah(rand){
  if(locale !== 'earth' || !eva) return null;
  const p = eva.group.position; let best = null;
  for(const [key, isl] of islandCells){
    if(!isl || !isl.userData.rocketCell || !isl.userData.rocket || !isl.userData.rocket.visible) continue;
    const [cx, cz] = key.split(',').map(Number), rl = rocketLocal(cx, cz); if(!rl) continue;
    const x = isl.position.x + rl.x, z = isl.position.z + rl.z, d = Math.max(Math.abs(p.x - x), Math.abs(p.z - z));
    if(d < rand && (!best || d < best.d)) best = { key, cx, cz, x, z, d, isl };
  }
  return best;
}
function inZone(x, z){ const p = eva.group.position; return Math.abs(p.x - x) < AR.ZONE && Math.abs(p.z - z) < AR.ZONE; }

// ---- Einsteigen / Aussteigen ------------------------------------------------------------------------------------------------------
function blick(x, z){ const p = eva.group.position, dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz); if(l > 0.5) R.D.set(dx / l, 0, dz / l); }
function einsteigenErde(N){
  const g = raketeBauen(); if(!g) return false;
  R.g = g; scene.add(g); R.ort = 'erde'; R.x = N.x; R.z = N.z; R.y = 0; R.v = 0;
  R.heim = { key: N.key, cx: N.cx, cz: N.cz, x: N.x, z: N.z, pos: state.pos.clone(), quat: state.quat.clone() };
  N.isl.userData.rocket.visible = false;
  blick(N.x, N.z); sitzen();
  R.phase = 'count'; R.t = AR.COUNT + 0.99; R.zahl = 0;
  return true;
}
function sitzen(){
  eva.rover = R.g; eva.roverVel = new THREE.Vector3(); eva.group.visible = false; state.throttle = 0;
  g_stellen();
}
function einsteigenZiel(){ blick(R.x, R.z); sitzen(); }
function aussteigen(){
  if(!drin() || R.phase !== 'steht') return false;                 // nur, wenn sie steht
  const b = boden(), x = R.x + R.D.x * AR.AUS, z = R.z + R.D.z * AR.AUS;
  eva.rover = null; eva.roverVel = null;
  eva.group.position.set(x, R.ort === 'erde' ? evaFootY(x, z) : surfaceY(x, z), z); eva.group.visible = true; eva.vy = 0; eva.onGround = true;
  eva.yaw = Math.atan2(R.D.x, R.D.z); state.throttle = 0;
  if(R.ort === 'erde') ende();                                    // daheim: die Rakete steht wieder auf ihrer Rampe
  return true;
}
function ende(){
  if(R.g){ scene.remove(R.g); R.g = null; }
  if(R.pad){ scene.remove(R.pad); R.pad = null; }
  if(R.heim && locale === 'earth'){ const isl = islandCells.get(R.heim.key); if(isl && isl.userData.rocket) isl.userData.rocket.visible = true; }
  if(typeof planeGroup !== 'undefined' && locale === 'earth') planeGroup.visible = true;
  R.phase = 'aus'; R.heim = null; FS.leineFrei = true;
}

// ---- Flug ---------------------------------------------------------------------------------------------------------------------
function g_stellen(){
  if(!R.g) return;
  const b = boden();
  R.g.position.set(R.x, b + R.y, R.z);
  if(R.pad) R.pad.position.set(R.x, b, R.z);
  if(drin()){ eva.group.position.set(R.x, b + R.y + 2, R.z); eva.roverVel.set(0, R.v, 0); }
}
function schritt(dt){
  if(R.phase === 'count'){
    R.t -= dt; const n = Math.floor(R.t);
    if(n !== R.zahl && n >= 1){ R.zahl = n; showBig(String(n)); }
    flamme(R.t < 1.2);
    if(R.t <= 0.99){ R.phase = 'steigen'; R.v = 0; showBig('\u{1F680}'); }
  } else if(R.phase === 'steht'){
    flamme(false); R.v = 0;
    if(state.throttle > AR.SCHUB){ R.phase = 'steigen'; R.v = 0; showBig('\u{1F680}'); }
  } else if(R.phase === 'steigen'){
    R.v = Math.min(AR.VMAX, R.v + AR.A * dt); R.y += R.v * dt; flamme(true);
    if(R.y > (R.ort === 'erde' ? AR.WECHSEL_ERDE : AR.WECHSEL_ZIEL)){ wechsel(); return; }
  } else if(R.phase === 'sinken'){
    R.v = -Math.max(AR.SINK_MIN, Math.sqrt(2 * AR.SINK_A * Math.max(0, R.y))); R.y += R.v * dt; flamme(true);
    if(R.y <= 0){ R.y = 0; R.v = 0; R.phase = 'steht'; flamme(false); state.throttle = 0;
      showBig(R.ort === 'moon' ? '\u{1F319}' : R.ort === 'mars' ? '\u{1F534}' : '\u{1F30D}'); }
  }
  g_stellen();
  evaKmh += (Math.abs(R.v) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
}
function padKopie(x, z){
  if(typeof padTemplate === 'undefined' || !padTemplate) return null;
  const p = padTemplate.clone(true); p.position.set(x, surfaceY(x, z), z); scene.add(p); return p;
}
function wechsel(){
  if(R.ort === 'erde'){
    const ziel = Math.random() < 0.5 ? 'moon' : 'mars';
    enterGround(ziel);                                              // Boden, Basis, Ueberblendung (setzt den Flieger in den Anflug)
    let x = AR.MARS.x, z = AR.MARS.z;
    if(ziel === 'moon'){ const bp = _basePosMoon || baseSpotForTile(0, 0); x = bp.x + AR.MOND_AB; z = bp.z; }
    R.ort = ziel; R.x = x; R.z = z; R.y = AR.ANFLUG_ZIEL; R.v = 0; R.phase = 'sinken';
    R.pad = padKopie(x, z);
    // der Flieger "steht" unsichtbar an der Rampe: Bezug fuer Basis, Rover (30 m daneben), Radar und EVA-Leine
    state.pos.set(x, surfaceY(x, z), z); state.vel.set(0, 0, 0); state.onGround = true; state.throttle = 0;
    eva.planeAt.set(x, state.pos.y, z); roverSpot[ziel] = null;
    planeGroup.visible = false;
  } else {
    const H = R.heim;
    if(R.pad){ scene.remove(R.pad); R.pad = null; }
    state.pos.copy(H.pos); state.quat.copy(H.quat); state.vel.set(0, 0, 0);
    locale = 'earth';
    if(earthBall) earthBall.visible = false;
    for(const b of bodies) if(b.obj) b.obj.visible = false;
    if(issObj) issObj.visible = false;
    if(hangarObj) hangarObj.visible = false;
    clearGroundTiles();
    R.ort = 'erde'; R.x = H.x; R.z = H.z; R.y = AR.ANFLUG_ERDE; R.v = 0; R.phase = 'sinken';
    eva.group.position.set(H.x, ISLAND_Y + R.y, H.z);              // Bezug fuer den Inselaufbau (worldFocus) schon hier
    earthWorldVisible(true);
    state.onGround = true; planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat); planeGroup.visible = true;
    eva.planeAt.copy(H.pos);
    if(typeof showSpaceHint === 'function') showSpaceHint('\u{1F30D}');
    flashFade();
  }
  showBig(R.ort === 'moon' ? '\u{1F319}' : R.ort === 'mars' ? '\u{1F534}' : '\u{1F30D}');
  g_stellen();
}

// ---- Haken in die Engine ---------------------------------------------------------------------------------------------------------
// Die Raketen starten nicht mehr von selbst (Wunsch: "die bleiben wie jedes andere Fahrzeug auf dem Boden").
updateRockets = function(){};
const updateRoverAriane = updateRover;
updateRover = function(dt, inp){ if(drin()) return schritt(dt || 0); return updateRoverAriane.apply(this, arguments); };
const evaLeaveRoverAriane = evaLeaveRover;
evaLeaveRover = function(){ if(drin()){ aussteigen(); return; } return evaLeaveRoverAriane.apply(this, arguments); };
const evaBoardYAriane = evaBoardY;
evaBoardY = function(){
  if(drin()){ aussteigen(); return; }
  if(zuFuss()){
    if(R.phase === 'aus'){ const N = rampeNah(AR.ZONE); if(N && einsteigenErde(N)) return; }
    else if(R.phase === 'steht' && R.ort !== 'erde' && locale === R.ort && inZone(R.x, R.z)){ einsteigenZiel(); return; }
  }
  return evaBoardYAriane.apply(this, arguments);
};
// Auf Mond und Mars waehrend des Besuchs kein Jetpack (sonst bliebe die Rakete dort stehen und das Flugzeug unsichtbar)
const evaStartJetAriane = evaStartJet;
evaStartJet = function(){ if(R.phase !== 'aus' && locale !== 'earth') return; return evaStartJetAriane.apply(this, arguments); };
// Radar auf Mond/Mars waehrend des Besuchs (Wunsch 31.12.2026): statt des unsichtbar geparkten Flugzeugs ein Punkt, der zur Rakete fuehrt
const footTargetsAriane = footTargets;
footTargets = function(){
  const out = footTargetsAriane.apply(this, arguments);
  if(R.phase === 'aus' || R.ort === 'erde' || locale !== R.ort) return out;
  return [{ x: R.x, z: R.z, col: '#ffffff' }].concat(out.filter(o => o.art !== 'flieger'));
};
// Y ueber der Rampe (Erde: ueber flugspiel_neu.js yZiel; Mond/Mars: eigenes Zeichen)
const yZusatzAriane = FS.yZusatz;
FS.yZusatz = function(){
  if(locale === 'earth' && zuFuss() && R.phase === 'aus'){ const N = rampeNah(AR.ZONE); if(N) return _y.set(N.x, ISLAND_Y + 7, N.z); }
  return yZusatzAriane ? yZusatzAriane.apply(this, arguments) : null;
};
const _y = new THREE.Vector3();

// ---- Raketenton (Live-Befund 01.01.2027: "die Rakete macht beim Start und der Landung kein Geraeusch"; Nutzer: "im JFG-Spiel gibt es einen") ----
// Wie im Geheimland (Browser_Spiel_JFG heimflug.js): rakete_snd.js (Pixabay 306441), der gleichmaessige Teil der Aufnahme in Schleife,
// die Lautstaerke folgt dem Flug: Zuendung im Countdown, voll beim Steigen, beim Sinken zum Aufsetzen hin leiser, steht = aus.
const RTON = { VOL: 0.25, VON: 0.3, BIS: 3.3 };
const rton = { buf: null, laedt: false, src: null, gain: null };
function rtonLaden(){ if(rton.buf || rton.laedt || !window.RAKETE_SND || typeof decodeSound !== 'function' || !audioCtx) return; rton.laedt = true;
  decodeSound(window.RAKETE_SND).then(b => { rton.buf = b; }).catch(e => { console.warn('Raketen-Ton', e); rton.laedt = false; }); }
function rtonAus(){ const s = rton.src, g = rton.gain; if(!s) return; rton.src = null; rton.gain = null;
  const t = audioCtx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.4);
  try { s.stop(t + 0.45); } catch(e){} }
function raketenTon(v){
  rtonLaden();
  if(!(v > 0.01) || !audioCtx || !soundOn){ rtonAus(); return; }
  if(!rton.src){ if(!rton.buf) return;
    const s = audioCtx.createBufferSource(), g = audioCtx.createGain(); s.buffer = rton.buf; s.loop = true;
    s.loopStart = RTON.VON; s.loopEnd = Math.min(RTON.BIS, rton.buf.duration);
    g.gain.setValueAtTime(0, audioCtx.currentTime); s.connect(g); g.connect(audioCtx.destination); s.start(0, RTON.VON); rton.src = s; rton.gain = g; }
  rton.gain.gain.setTargetAtTime(Math.min(1, v) * RTON.VOL, audioCtx.currentTime, 0.12);
}
function tonStaerke(){
  if(!R.g) return 0;
  if(R.phase === 'count') return R.t < 1.2 ? 0.5 : 0;
  if(R.phase === 'steigen') return 1;
  if(R.phase === 'sinken') return Math.max(0.3, Math.min(1, R.y / 150));
  return 0;
}

// ---- Viereck, Y auf Mond/Mars, Kamera, Aufraeumen (jedes Bild) -------------------------------------------------------------------
const ringMat = new THREE.MeshBasicMaterial({ color: (FS.ringe && FS.ringe.RING_FARBE.flugzeug) || 0x1f5fa8, transparent: true, opacity: 0.8,
  side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
function ringGeo(h, w){
  const s = new THREE.Shape(); s.moveTo(-h, -h); s.lineTo(h, -h); s.lineTo(h, h); s.lineTo(-h, h); s.lineTo(-h, -h);
  const i = h - w, l = new THREE.Path(); l.moveTo(-i, -i); l.lineTo(-i, i); l.lineTo(i, i); l.lineTo(i, -i); l.lineTo(-i, -i); s.holes.push(l);
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
}
const ring = new THREE.Mesh(ringGeo(AR.ZONE, 0.6), ringMat); ring.renderOrder = 996; ring.frustumCulled = false; ring.userData.deko = true; ring.visible = false; scene.add(ring);
let yZiel = null;
function yZeichen(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#f5c518'; x.beginPath(); x.arc(64, 62, 54, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#1a1a1a'; x.font = 'bold 76px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Y', 64, 66);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false }));
  sp.renderOrder = 999; sp.scale.set(2.2, 2.2, 1); sp.visible = false; scene.add(sp); return sp;
}
// Y so gross wie das Engine-Y (flugspiel_neu.js updateY), aus der Ferne gut zu sehen
function yGross(sp){ sp.scale.setScalar(Math.max(1.6, camera.position.distanceTo(sp.position) * 0.045)); }
// Rover auf Mond und Mars (Live-Wunsch 01.01.2027: "der Mars-Rover hat keinen Ring und kein Y", "dieselbe Farbe wie das Surfbrett", "schau auch auf
// dem Mond"): Kreisring um die Einstiegszone (Engine roverNear, ROVER_BOARD_R) und ein Y ueber dem Fahrzeug, zu Fuss
const roverRingMat = new THREE.MeshBasicMaterial({ color: (FS.ringe && FS.ringe.RING_FARBE.surf) || 0xe8642c, transparent: true, opacity: 0.8,
  side: THREE.DoubleSide, depthWrite: false, depthTest: false });
const roverRing = new THREE.Mesh(new THREE.RingGeometry(ROVER_BOARD_R - 0.6, ROVER_BOARD_R, 64).rotateX(-Math.PI / 2), roverRingMat);
roverRing.renderOrder = 996; roverRing.frustumCulled = false; roverRing.userData.deko = true; roverRing.visible = false; scene.add(roverRing);
let roverY = null;
// Bodenhoehe fuer einen flachen Ring auf unebenem Grund: der hoechste Punkt am Rand (auf Mond/Mars zeichnet er ohnehin obendrauf)
function ringBodenY(x, z, r){ let y = surfaceY(x, z); for(let k = 0; k < 8; k++){ const w = k * Math.PI / 4; y = Math.max(y, surfaceY(x + Math.cos(w) * r, z + Math.sin(w) * r)); } return y; }
function proBild(){
  try { raketenTon(tonStaerke()); } catch(e){}
  ring.visible = false; if(yZiel) yZiel.visible = false; roverRing.visible = false; if(roverY) roverY.visible = false;
  ringMat.depthTest = locale === 'earth';                          // Mond/Mars: Ring ueber dem huegeligen Boden sichtbar
  if(R.phase !== 'aus' && !eva){ ende(); return; }                 // z. B. Neustart mitten im Flug
  if(R.phase !== 'aus'){
    if(locale === 'earth' && R.heim){ const isl = islandCells.get(R.heim.key); if(isl && isl.userData.rocket) isl.userData.rocket.visible = false; }
    if(locale !== 'earth') planeGroup.visible = false;
    if(R.g) R.g.visible = (R.ort === 'erde') === (locale === 'earth');
  }
  const puls = 0.55 + 0.35 * Math.sin(performance.now() / 1000 * 3); ringMat.opacity = puls; roverRingMat.opacity = puls;
  if(zuFuss() && (locale === 'moon' || locale === 'mars')){
    const s = roverSpot[locale], o = roverObjFor(locale), p = eva.group.position;
    if(s && o && o.visible && Math.hypot(p.x - s.x, p.z - s.z) < AR.RING_SICHT){
      roverRing.position.set(s.x, ringBodenY(s.x, s.z, ROVER_BOARD_R) + 0.1, s.z); roverRing.visible = true;
      if(roverNear()){ if(!roverY) roverY = yZeichen(); roverY.visible = true;
        roverY.position.set(s.x, vehicleGroundY(s.x, s.z) + (locale === 'mars' ? 7 : 4) + Math.sin(performance.now() / 330) * 0.2, s.z); yGross(roverY); }
    }
  }
  // Viereck: Erde an der naechsten Rampe mit Rakete, Mond/Mars an der gelandeten Rakete
  if(zuFuss()){
    let x = null, z = null, y = 0;
    if(locale === 'earth' && R.phase === 'aus'){ const N = rampeNah(AR.RING_SICHT); if(N){ x = N.x; z = N.z; y = ISLAND_Y; } }
    else if(R.phase === 'steht' && locale === R.ort && R.ort !== 'erde' && Math.hypot(eva.group.position.x - R.x, eva.group.position.z - R.z) < AR.RING_SICHT){
      x = R.x; z = R.z; y = ringBodenY(R.x, R.z, AR.ZONE);
      if(inZone(R.x, R.z)){ if(!yZiel) yZiel = yZeichen(); yZiel.visible = true; yZiel.position.set(R.x + R.D.x * 4, y + 7 + Math.sin(performance.now() / 330) * 0.2, R.z + R.D.z * 4); yGross(yZiel); }
    }
    if(x !== null){ ring.position.set(x, y + 0.08, z); ring.visible = true; }
  }
  // Kamera: drinnen von schraeg unten auf die Rakete, sie weicht beim Steigen zurueck
  if(drin() && typeof camera !== 'undefined'){
    const b = boden(), ty = b + R.y + 26, d = Math.min(170, 70 + R.y * 0.12);
    camera.position.set(R.x + R.D.x * d, Math.max(b + 6, ty - 14), R.z + R.D.z * d);
    camera.up.set(0, 1, 0); camera.lookAt(R.x, ty, R.z);
  }
}
const updateCameraAriane = updateCamera;
updateCamera = function(){
  const r = updateCameraAriane.apply(this, arguments);
  try { proBild(); } catch(e){ console.warn('Ariane:', e); }
  return r;
};
// In der Rakete Radar und Lageanzeige aus (Live-Wunsch 01.01.2027: "in der Rakete kann das Radar und die Nivellierungsanzeige ausgeblendet werden")
let hudWeg = false;
function hudRakete(){ const weg = drin(); if(weg === hudWeg) return weg; hudWeg = weg;
  const r = document.getElementById('radar'), g = document.getElementById('gyro'); if(r) r.style.display = weg ? 'none' : ''; if(g) g.style.display = weg ? 'none' : ''; return weg; }
const updateRadarAriane = updateRadar;
updateRadar = function(){ if(hudRakete()) return; return updateRadarAriane.apply(this, arguments); };
const updateGyroAriane = updateGyro;
updateGyro = function(){ if(hudRakete()) return; return updateGyroAriane.apply(this, arguments); };
FS.ariane = { R, AR, raketenTon, rampeNah, einsteigenErde, aussteigen, wechsel, ende };
})();
