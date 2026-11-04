// Flugspiel – Autos (neue Fahrzeugklasse, Live-Wunsch 04.11.2026), zuerst das Feuerwehrauto.
// Laedt als letztes Skript (nach ringe.js).
//
//   Auf jeder Dorfinsel ist das erste Haus an der Zufahrt hinter dem Vorfeld die Feuerwehr (inselwelt.js: rote Halle, Schild,
//   Wegweiser "Feuerwehr"); dahinter parkt das Feuerwehrauto. Y daneben (roter Ring) = einsteigen – das Auto am Haus ist dann weg,
//   wie bei den Flugzeugen. Y im Stand = aussteigen (neben der Fahrertuer), das Auto bleibt dort stehen; steigt man in ein anderes,
//   faehrt das alte heim. Steuern: Standard-Schubkontrolle (rechter Stick / W,S in 10-%-Stufen, Balken wie Zug und Frachtschiff),
//   linker Stick lenkt, X (C) halten = bremsen, laenger = rueckwaerts; losgelassen weiter mit der jetzigen Fahrt. Hoechstens 50 km/h.
//   Faehrt ueber Strassen, Wiesen, Sand – nicht ins Wasser. Gegen Haeuser, Baeume, Laternen, Menschen, Tiere, Feuer: bleibt stehen.
//   B = Wasserstrahl (Wasser ohne Ende). Brennt es auf der Insel: Blaulicht und ein leises Tatuetata (leiser als die Standard-Sirene;
//   solange man faehrt, keine andere Sirene). Radar: die Feuer der Insel (rot).
//   Feuer bekommen eine Grenze (ein Flammenring am Rand, damit sie sichtbar ist): weder hineinlaufen noch -fahren; geloescht = weg.
//
// Technisch ist das Auto, in dem man sitzt, eva.rover (wie der Rover auf Mond/Mars): Kamera, HUD, Eingaben, Ringe aus. Eigene Physik
// (updateRover ersetzt, wenn eva.rover ein Feuerwehrauto ist).
(function(){
'use strict';
const FS = window.FS_NEU; if(!FS){ console.warn('auto.js: FS_NEU fehlt'); return; }

const AU = { VMAX: 50 / 3.6, ACC: 3.2, VERZ: 1.4, BREMS: 7, RUECK: 10 / 3.6, LENK: 0.85, HALB: { b: 1.5, l: 4.3 }, SITZ: 2.4,
  STEHT: 0.5, RAND_EIN: 2.2, STRAHL_T: 2.5, STRAHL_WEIT: 22, LOESCH_R: 14, HEIM_WEIT: 2500, SIRENE: 0.027, CRASH: 0.6 };   // Sirene: 60 % der Standard-Sirene (0,045), Crash: 60 % des Flugzeugs
const FEUER = { R: 25.5, RING: 24, N: 24, H: 10 };          // Grenze (m um die Mitte), Flammenring, Flammen, Hoehe der Grenze
const ROT = '#c62828';
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- Modell: Feuerwehrauto der Engine (makeFireTruck, ~8 m) plus Blaulicht und Duese, Lage aus dem Modell -------------------------
const blauAn = new THREE.MeshBasicMaterial({ color: 0x3f7bff }), blauAus = new THREE.MeshLambertMaterial({ color: 0x1b2a55 });
const BLAU_GEO = new THREE.BoxGeometry(0.55, 0.26, 0.32);
let _vermessen = null, _vermessenVon = null;
function vermessen(t){                                         // Oberkante vorn (Kabine) und hinten, Front (-z), aus den Ecken
  if(_vermessen && _vermessenVon === truckTemplate) return _vermessen;
  t.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(t), v = new THREE.Vector3();
  let yVorn = bb.min.y, yHint = bb.min.y;
  t.traverse(o => { if(!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position;
    for(let i = 0; i < p.count; i += 3){ v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if(v.z < bb.min.z + 2.2) yVorn = Math.max(yVorn, v.y); else yHint = Math.max(yHint, v.y); } });
  const M = { vorn: bb.min.z, hinten: bb.max.z, b: (bb.max.x - bb.min.x) / 2, yVorn, yHint };
  if(truckTemplate){ _vermessen = M; _vermessenVon = truckTemplate; }
  return M;
}
function autoModell(){
  const g = new THREE.Group(), t = makeFireTruck(); g.add(t);
  const M = vermessen(t);
  const blau = [-1, 1].map(s => { const m = new THREE.Mesh(BLAU_GEO, blauAus); m.position.set(s * 0.45, M.yVorn + 0.13, M.vorn + 1.4); g.add(m); return m; });
  g.userData.feuerAuto = true; g.userData.blau = blau; g.userData.glb = !!truckTemplate;
  g.userData.duese = new THREE.Vector3(0, Math.max(M.yVorn, M.yHint) + 0.3, M.vorn + 2.6);
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; } });
  return g;
}
function blaulicht(g, an, t){ const B = g.userData.blau; if(!B) return; const k = Math.floor(t * 6) % 2;
  B[0].material = an && k === 0 ? blauAn : blauAus; B[1].material = an && k === 1 ? blauAn : blauAus; }

// ---- Feuerwehr je Insel: Haus (inselwelt.js art 'feuerwehr'), Stellplatz dahinter (lokal), geprueft gegen alles Feste ----------------
const _wache = new Map();
function wache(cx, cz){
  const key = cx + ',' + cz; if(_wache.has(key)) return _wache.get(key);
  const info = islandInfo(cx, cz), list = info && islandBuildings(cx, cz);
  const H = list && list.find(b => b.dorf && b.dorf.art === 'feuerwehr');
  let W = null;
  if(H){
    const dr = H.dorf.dreh, vx = Math.sin(dr), vz = Math.cos(dr), qx = Math.cos(dr), qz = -Math.sin(dr);   // vorn (Tor) und quer (laengs der Front)
    const yaw = Math.atan2(-qx, -qz);                                                                      // Auto laengs der Front
    const frei = (x, z, y) => {
      const c = Math.cos(y), s = Math.sin(y);
      for(const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]){
        const lx = a * (AU.HALB.b + 0.6), lz = b * (AU.HALB.l + 0.6), wx = info.wx + x + lx * c + lz * s, wz = info.wz + z - lx * s + lz * c;
        if(!isOnLand(wx, wz) || hitsBuilding(wx, ISLAND_Y + 1, wz, false) || hitsBuilding(wx, ISLAND_Y + 3.2, wz, false)) return false;
        if(FS.aufGleis && FS.aufGleis(wx, wz, 2)) return false;
      }
      return true;
    };
    const hw = H.hw + 3 + AU.HALB.b + 0.8;                                                                  // Haus-Grenze (+3) und Abstand
    for(const [hinten, seit] of [[hw, 0], [hw + 3, 0], [hw + 6, 0], [hw, 6], [hw, -6], [0, hw + AU.HALB.l], [0, -(hw + AU.HALB.l)]]){
      const x = H.x - vx * hinten + qx * seit, z = H.z - vz * hinten + qz * seit;
      if(frei(x, z, yaw)){ W = { key, cx, cz, haus: { x: H.x, z: H.z }, x, z, yaw, info }; break; }
    }
  }
  _wache.set(key, W);
  return W;
}
FS.feuerwehrWache = wache;

// ---- Zustand: die geparkten Autos an den Wachen (in der Inselgruppe), eins unterwegs (frei geparkt oder gefahren) ------------------
const A = { g: null, heim: null, v: 0, yaw: 0, faehrt: false, strahl: null, strahlT: 0, t: 0, osc: null, gain: null, sirT: 0, hoch: true, inp: 0 };
FS.auto = A;
const _stell = new Map();                                     // Zellen-Schluessel -> Halter in der Inselgruppe
const buildIslandAuto = buildIsland;
buildIsland = function(cx, cz){
  const g = buildIslandAuto.apply(this, arguments);
  try {
    const W = g && wache(cx, cz);
    if(W){ const h = new THREE.Group(); h.position.set(W.x, ISLAND_Y, W.z); h.rotation.y = W.yaw; h.add(autoModell()); h.userData.autoStell = W.key;
      h.visible = A.heim !== W.key; g.add(h); _stell.set(W.key, h); }
  } catch(err){ console.warn('Feuerwehr:', err); }
  return g;
};
// Wurde die Vorlage spaeter geladen: die Behelfsautos an den Wachen tauschen
function stellAuffrischen(){
  if(!truckTemplate) return;
  for(const [k, h] of _stell){ if(!h.parent){ _stell.delete(k); continue; } const m = h.children[0]; if(m && !m.userData.glb){ h.remove(m); h.add(autoModell()); } }
}
function stellSichtbar(){ for(const [k, h] of _stell) h.visible = A.heim !== k; }
// Welt-Lage eines geparkten Autos an seiner Wache (naechste Kopie zur Figur)
function stellWelt(h){ const v = new THREE.Vector3(); h.getWorldPosition(v); const p = h.parent; return { x: v.x, z: v.z, yaw: h.rotation.y + (p ? p.rotation.y : 0) }; }

// ---- Grenzen: geparkte Autos (Rechteck in Bodennaehe), Feuer (Kreis bis FEUER.H) --------------------------------------------------
function inRechteck(x, z, px, pz, yaw, rand){ const dx = x - px, dz = z - pz, c = Math.cos(yaw), s = Math.sin(yaw);
  return Math.abs(dx * c - dz * s) < AU.HALB.b + rand && Math.abs(dx * s + dz * c) < AU.HALB.l + rand; }
function feuerListe(){ const L = []; if(fire && fire.group && fire.group.userData.feuerR) L.push({ x: fire.x, z: fire.z, r: fire.group.userData.feuerR });
  for(const f of aiFires) if(f.grp && f.grp.userData.feuerR) L.push({ x: f.x, z: f.z, r: f.grp.userData.feuerR }); return L; }
function trifftAuto(x, y, z){
  if(locale !== 'earth' || y > ISLAND_Y + 4) return false;
  if(A.g && !A.faehrt && inRechteck(x, z, A.g.position.x, A.g.position.z, A.yaw, 0)) return true;
  for(const [k, h] of _stell){ if(!h.visible || !h.parent || !h.parent.visible) continue; const w = stellWelt(h);
    if(Math.abs(x - w.x) < 8 && Math.abs(z - w.z) < 8 && inRechteck(x, z, w.x, w.z, w.yaw, 0)) return true; }
  return false;
}
function trifftFeuer(x, y, z){
  if(locale !== 'earth' || y - ISLAND_Y > FEUER.H) return false;
  for(const f of feuerListe()) if(Math.hypot(x - f.x, z - f.z) < f.r) return true;
  return false;
}
const hitsBuildingAuto = hitsBuilding;
hitsBuilding = function(x, y, z){ if(hitsBuildingAuto.apply(this, arguments)) return true; return trifftAuto(x, y, z) || trifftFeuer(x, y, z); };
// Feuer: ein Ring aus Flammen am Rand (die Grenze ist sichtbar), Radius der Grenze am Feuer gemerkt; die Flammen flackern mit
const makeFireAuto = makeFire;
makeFire = function(x, z){
  const f = makeFireAuto.apply(this, arguments);
  try {
    for(let i = 0; i < FEUER.N; i++){
      const a = i / FEUER.N * Math.PI * 2 + Math.random() * 0.1, fl = new THREE.Mesh(new THREE.ConeGeometry(2.2 + Math.random() * 0.6, 6 + Math.random() * 5, 6), flameMat);
      fl.position.set(Math.cos(a) * FEUER.RING, ISLAND_Y + 3, Math.sin(a) * FEUER.RING); f.group.add(fl); if(f.flames) f.flames.push(fl);
    }
    f.group.userData.feuerR = FEUER.R;
  } catch(err){ console.warn('Feuer-Ring:', err); }
  return f;
};

// ---- Einsteigen / Aussteigen ----------------------------------------------------------------------------------------------------
function zuFuss(){ return locale === 'earth' && eva && !eva.boat && !eva.rover && !eva.jet && !(FS.schwimm && FS.schwimm.aktiv) && !(FS.sprung && FS.sprung.aktiv); }
// Auto in Reichweite der Figur: { art: 'frei' } oder { art: 'stell', h, key }
function autoNah(){
  if(!zuFuss()) return null;
  const p = eva.group.position;
  if(A.g && !A.faehrt && inRechteck(p.x, p.z, A.g.position.x, A.g.position.z, A.yaw, AU.RAND_EIN)) return { art: 'frei' };
  for(const [k, h] of _stell){ if(!h.visible || !h.parent) continue; const w = stellWelt(h);
    if(Math.abs(p.x - w.x) < 12 && Math.abs(p.z - w.z) < 12 && inRechteck(p.x, p.z, w.x, w.z, w.yaw, AU.RAND_EIN)) return { art: 'stell', h, key: k, w }; }
  return null;
}
function einsteigen(N){
  if(N.art === 'stell'){
    if(A.g){ scene.remove(A.g); A.g = null; }                // das alte faehrt heim
    A.heim = N.key; A.g = autoModell(); scene.add(A.g);
    A.g.position.set(N.w.x, evaFootY(N.w.x, N.w.z), N.w.z); A.yaw = N.w.yaw; A.g.rotation.y = A.yaw;
    stellSichtbar();
  }
  A.v = 0; A.faehrt = true;
  eva.rover = A.g; eva.roverVel = new THREE.Vector3(); eva.yaw = A.yaw;
  eva.group.visible = false;
  state.throttle = 0;
  if(typeof stopSiren === 'function') stopSiren();
}
function aussteigen(){
  if(Math.abs(A.v) > AU.STEHT) return false;                  // nur im Stand
  const c = Math.cos(A.yaw), s = Math.sin(A.yaw), p = A.g.position;   // rechts = (cos, -sin)
  let ex = null, ez = null;
  // q = nach rechts, l = nach vorn: zuerst links vorn (Fahrertuer), dann rechts, hinten, vorn
  for(const [q, l] of [[-(AU.HALB.b + 1.2), 1.5], [AU.HALB.b + 1.2, 1.5], [0, -(AU.HALB.l + 1.5)], [0, AU.HALB.l + 1.5]]){
    const x = p.x + c * q - s * l, z = p.z - s * q - c * l;
    if(evaSolid(x, z) && !hitsBuildingAuto(x, evaFootY(x, z) + 1, z, false) && !trifftFeuer(x, ISLAND_Y + 1, z)){ ex = x; ez = z; break; }
  }
  if(ex === null){ ex = p.x - c * (AU.HALB.b + 1.2); ez = p.z + s * (AU.HALB.b + 1.2); }
  A.faehrt = false; A.v = 0;
  eva.rover = null; eva.roverVel = null;
  eva.group.position.set(ex, evaFootY(ex, ez), ez); eva.group.visible = true; eva.vy = 0; eva.onGround = true;
  state.throttle = 0;
  FS.leineFrei = true;                                         // nach einer langen Fahrt: EVA-Leine kurz um die Figur (hafen.js)
  strahlAus(); sireneAus(); blaulicht(A.g, false, 0);
  return true;
}
const evaBoardYAuto = evaBoardY;
evaBoardY = function(){
  if(eva && eva.rover && eva.rover.userData.feuerAuto){ aussteigen(); return; }
  const N = autoNah(); if(N){ einsteigen(N); return; }
  return evaBoardYAuto.apply(this, arguments);
};
const evaLeaveRoverAuto = evaLeaveRover;
evaLeaveRover = function(){ if(eva && eva.rover && eva.rover.userData.feuerAuto){ aussteigen(); return; } return evaLeaveRoverAuto.apply(this, arguments); };
// gelbes Y ueber dem Auto (flugspiel_neu.js yZiel)
const yZusatzAuto = FS.yZusatz, _ya = new THREE.Vector3();
FS.yZusatz = function(){
  if(locale === 'earth'){
    if(eva && eva.rover && eva.rover.userData.feuerAuto) return false;
    const N = autoNah(); if(N){ const w = N.art === 'frei' ? A.g.position : N.w; return _ya.set(w.x, ISLAND_Y + 5.5, w.z); }
  }
  return yZusatzAuto ? yZusatzAuto.apply(this, arguments) : null;
};
// Ring (ringe.js): rot um jedes Auto, in das man einsteigen kann
FS.autoRingZonen = function(){
  const Z = [], hx = AU.HALB.b + AU.RAND_EIN, hz = AU.HALB.l + AU.RAND_EIN;
  if(locale !== 'earth') return Z;
  if(A.g && !A.faehrt) Z.push({ art: 'feuerwehrauto', x: A.g.position.x, z: A.g.position.z, y: A.g.position.y, hx, hz, yaw: A.yaw });
  for(const [k, h] of _stell){ if(!h.visible || !h.parent || !h.parent.visible) continue; const w = stellWelt(h); Z.push({ art: 'feuerwehrauto', x: w.x, z: w.z, y: ISLAND_Y, hx, hz, yaw: w.yaw }); }
  return Z;
};

// ---- Fahren (statt updateRover, wenn eva.rover das Feuerwehrauto ist) ----------------------------------------------------------
// Steht das Auto mit der Lage (x, z, yaw) frei? Umriss gegen alles Feste (Haeuser, Baeume, Laternen, Gleis-Bauten, Feuer, andere Autos),
// Menschen und Tiere (Stadtleben, Inseltiere), nur auf festem Grund (nicht ins Wasser)
function lageFrei(x, z, yaw){
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for(const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0], [-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]){
    const lx = a * AU.HALB.b, lz = b * AU.HALB.l, wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    if(!evaSolid(wx, wz)) return false;
    const gy = evaFootY(wx, wz);
    if(hitsBuilding(wx, gy + 1, wz, false) || hitsBuilding(wx, gy + 2.8, wz, false)) return false;
  }
  const L = FS.stadtleben;
  if(L && L.geher) for(const w of L.geher){
    if(inRechteck(w.g.position.x, w.g.position.z, x, z, yaw, 0.7)) return false;
    if(w.tier && inRechteck(w.tier.position.x, w.tier.position.z, x, z, yaw, 0.6)) return false;
  }
  if(L && L.autos) for(const a of L.autos){ const p = a.g.position; if(Math.hypot(p.x - x, p.z - z) < 10 && inRechteck(p.x, p.z, x, z, yaw, 2.5)) return false; }
  if(FS.tiere) for(const t of FS.tiere){ const p = t.g && t.g.position; if(p && t.g.parent && Math.abs(p.x - x) < 8 && Math.abs(p.z - z) < 8 && inRechteck(p.x, p.z, x, z, yaw, 0.8)) return false; }
  return true;
}
let _schubAlt = 0;
function fahren(dt, inp){
  const g = A.g; if(!g || !dt) return;
  const th = state.throttle, vor = A.v;
  if(th < -0.01){                                              // Bremse (X / C): erst stehen, laenger gehalten rueckwaerts
    if(A.v > 0.05) A.v = Math.max(0, A.v - AU.BREMS * dt);
    else A.v = Math.max(-AU.RUECK, A.v - AU.ACC * 0.6 * dt);
  } else {
    const ziel = klemme(th, 0, 1) * AU.VMAX, dv = ziel - A.v;
    A.v += Math.sign(dv) * Math.min(Math.abs(dv), (dv > 0 && A.v >= 0 ? AU.ACC : A.v < 0 ? AU.BREMS : AU.VERZ) * dt);
  }
  // lenken: nur mit Fahrt (wie ein Auto), rueckwaerts umgekehrt
  const lenk = (inp && inp.yaw) || 0, k = klemme(Math.abs(A.v) / 4, 0, 1) * Math.sign(A.v || 0);
  const nyaw = A.yaw - lenk * AU.LENK * k * dt;
  const fx = -Math.sin(nyaw), fz = -Math.cos(nyaw), nx = g.position.x + fx * A.v * dt, nz = g.position.z + fz * A.v * dt;
  if(Math.abs(A.v) > 1e-4 || nyaw !== A.yaw){
    if(lageFrei(nx, nz, nyaw)){ g.position.x = nx; g.position.z = nz; A.yaw = nyaw; }
    else if(lageFrei(g.position.x, g.position.z, nyaw) && Math.abs(A.v) < 0.3){ A.yaw = nyaw; A.v = 0; }
    else {                                                     // dagegen: stehen bleiben (rueckwaerts oder lenken kommt man frei)
      if(Math.abs(A.v) > 2 && typeof playCrash === 'function') playCrash(AU.CRASH);   // Aufprall: Crash-Geraeusch, leiser als im Flugzeug
      A.v = 0;
    }
  }
  g.position.y = evaFootY(g.position.x, g.position.z);
  g.rotation.y = A.yaw; g.visible = true;
  eva.yaw = A.yaw;
  eva.group.position.set(g.position.x, g.position.y + AU.SITZ, g.position.z); eva.group.rotation.y = A.yaw; eva.group.visible = false;
  eva.roverVel.set(-Math.sin(A.yaw) * A.v, 0, -Math.cos(A.yaw) * A.v);
  evaKmh += (Math.abs(A.v) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
  A.inp = th !== _schubAlt || th < -0.01 ? 1 : 0; _schubAlt = th;
}
const updateRoverAuto = updateRover;
updateRover = function(dt, inp){ if(eva && eva.rover && eva.rover.userData.feuerAuto) return fahren(dt, inp); return updateRoverAuto.apply(this, arguments); };
// Bremse losgelassen: weiter mit der jetzigen Fahrt des Autos (nicht der des geparkten Fliegers)
const schubHaltenAuto = schubHalten;
schubHalten = function(){ if(eva && eva.rover && eva.rover.userData.feuerAuto) return klemme(A.v / AU.VMAX, 0, 1); return schubHaltenAuto.apply(this, arguments); };

// ---- B: Wasserstrahl -----------------------------------------------------------------------------------------------------------
const buttonBAuto = buttonB;
buttonB = function(){
  if(eva && eva.rover && eva.rover.userData.feuerAuto){ A.strahlT = AU.STRAHL_T; return; }
  return buttonBAuto.apply(this, arguments);
};
function strahlAus(){ if(A.strahl){ scene.remove(A.strahl); A.strahl = null; } A.strahlT = 0; }
const _dw = new THREE.Vector3(), _zl = new THREE.Vector3(), _ab = new THREE.Vector3(0, -1, 0), _ri = new THREE.Vector3();
function strahl(dt){
  if(A.strahlT <= 0 || !A.g){ if(A.strahl) strahlAus(); return; }
  A.strahlT -= dt;
  if(!A.strahl){ A.strahl = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1, 10), waterJetMat); A.strahl.userData.deko = true; scene.add(A.strahl); }
  const g = A.g, fx = -Math.sin(A.yaw), fz = -Math.cos(A.yaw);
  _dw.copy(g.userData.duese || _dw.set(0, 3.5, -2)).applyAxisAngle(_ab.set(0, 1, 0), A.yaw).add(g.position);
  _zl.set(g.position.x + fx * AU.STRAHL_WEIT, evaFootY(g.position.x + fx * AU.STRAHL_WEIT, g.position.z + fz * AU.STRAHL_WEIT) + 0.5, g.position.z + fz * AU.STRAHL_WEIT);
  const m = A.strahl;
  m.visible = Math.floor(A.strahlT * 14) % 2 === 0;
  m.position.copy(_dw).lerp(_zl, 0.5); m.scale.set(1, _dw.distanceTo(_zl), 1);
  m.quaternion.setFromUnitVectors(_ab.set(0, -1, 0), _ri.copy(_zl).sub(_dw).normalize());
  extinguishNear(_zl.x, _zl.z, AU.LOESCH_R);
  if(A.strahlT <= 0) strahlAus();
}

// ---- Sirene und Blaulicht: nur wenn es auf der Insel brennt ------------------------------------------------------------------
function inselHier(x, z){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const i = islandInfo(pcx + dx, pcz + dz);
    if(i && Math.hypot(x - i.wx, z - i.wz) < i.radius * 1.15) return i; }
  return null;
}
function feuerAufInsel(I){ if(!I) return []; return feuerListe().filter(f => Math.hypot(f.x - I.wx, f.z - I.wz) < I.radius * 1.15); }
function sireneAn(){
  if(!soundOn || !audioCtx || audioCtx.state !== 'running') { sireneAus(); return; }
  if(!A.osc){ A.osc = audioCtx.createOscillator(); A.osc.type = 'square'; A.gain = audioCtx.createGain(); A.gain.gain.value = AU.SIRENE;
    A.osc.connect(A.gain).connect(audioCtx.destination); A.osc.frequency.value = 660; A.osc.start(); A.sirT = 0; A.hoch = true; }
}
function sireneAus(){ if(A.osc){ try { A.osc.stop(); } catch(e){} try { A.osc.disconnect(); } catch(e){} A.osc = null; A.gain = null; } }
function sireneTakt(dt){
  if(!A.osc) return;
  A.sirT += dt; if(A.sirT >= 0.5){ A.sirT -= 0.5; A.hoch = !A.hoch; A.osc.frequency.setValueAtTime(A.hoch ? 660 : 500, audioCtx.currentTime); }   // Ta-Tue
}

// ---- jedes Bild ------------------------------------------------------------------------------------------------------------------
let _uhr = 0;
const updateCameraAuto = updateCamera;
updateCamera = function(){
  const r = updateCameraAuto.apply(this, arguments);
  try {
    const jetzt = performance.now() / 1000, dt = _uhr ? Math.min(0.1, jetzt - _uhr) : 0; _uhr = jetzt; A.t += dt;
    stellAuffrischen();
    const drin = !!(eva && eva.rover && eva.rover.userData.feuerAuto);
    if(!drin && A.faehrt){ A.faehrt = false; A.v = 0; }       // z. B. Reset: das Auto bleibt stehen
    if(drin){
      const brennt = feuerAufInsel(inselHier(A.g.position.x, A.g.position.z)).length > 0;
      blaulicht(A.g, brennt, A.t);
      if(brennt){ sireneAn(); sireneTakt(dt); } else sireneAus();
      if(typeof stopSiren === 'function' && typeof sirenOsc !== 'undefined' && sirenOsc) stopSiren();   // im Auto keine andere Sirene
      if(FS.fahrBalken) FS.fahrBalken({ schub: klemme(state.throttle, 0, 1), bremst: state.throttle < -0.01, v: A.v }, !!A.inp);
    } else { sireneAus(); if(A.g) blaulicht(A.g, false, 0); }
    strahl(dt);
    // weit weg und nicht drin: das Auto faehrt heim an seine Wache
    if(A.g && !drin && eva && Math.hypot(eva.group.position.x - A.g.position.x, eva.group.position.z - A.g.position.z) > AU.HEIM_WEIT){
      scene.remove(A.g); A.g = null; A.heim = null; stellSichtbar(); }
    if(A.g && locale !== 'earth'){ A.g.visible = false; } else if(A.g) A.g.visible = true;
  } catch(err){ console.warn('Feuerwehrauto:', err); }
  return r;
};
// Radar im Auto: die Feuer der Insel (rot), das naechste zuerst
const footTargetsAuto = footTargets;
footTargets = function(){
  if(locale === 'earth' && eva && eva.rover && eva.rover.userData.feuerAuto){
    const p = A.g.position, L = feuerAufInsel(inselHier(p.x, p.z)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    return L.map(f => ({ x: f.x, z: f.z, col: '#ff3b30' }));
  }
  return footTargetsAuto.apply(this, arguments);
};
FS.autoIntern = { imAuto: (x, z, rand) => !!A.g && inRechteck(x, z, A.g.position.x, A.g.position.z, A.yaw, rand || 0), AU, FEUER, wache, autoNah, lageFrei, einsteigen, aussteigen, feuerListe, trifftFeuer, trifftAuto, inselHier, feuerAufInsel };
})();
