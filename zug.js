// Flugspiel – Inselwelt Phase 6 (INSELWELT_KONZEPT.md Abschnitt 6 "Zug"): Shinkansen fahren. Laedt nach bahn.js (und fgr.js).
//
// Modell: N700-3000 Series Shinkansen by Layo (bciarfello), CC-BY-4.0 (zug_glb.js aus SFG: Triebwagen + Mittelwagen; der hintere
// Triebwagen ist der vordere, gedreht). Kurz: Triebwagen, Mittelwagen, Triebwagen (je 25 m), jeder Wagen folgt dem Gleis fuer sich.
// - Der Zug ist immer da: steht man zu Fuss auf einer Insel und der Zug ist weit weg, wartet er an ihrem Bahnhof.
// - Einsteigen: Y auf dem Bahnsteig, wenn der Zug dort steht (ganzer Bahnsteig). Aussteigen: Y, wenn er am Bahnsteig steht (+-30 m um
//   den Bahnsteig, langsamer als 5 km/h). Das gelbe Y erscheint, sobald es geht.
// - Fahren (nur vorwaerts, im Uhrzeigersinn): rechter Stick vor/zurueck bzw. W/S = Schub, A (Controller) bzw. Leertaste/C = Bremse,
//   bis 300 km/h. Schub seit 04.11.2026 wie im Flugzeug (10-%-Schritte, Schubbalken an seinem Platz). Im Stadtbahnhof bis zur Weiche
//   waehlt der linke Stick links/rechts (Tastatur <-/->) Ring oder Express (blaues Gleis); der Zug faehrt ueber die Weiche hinueber,
//   vor dem naechsten Stadtbahnhof fuehrt die Einmuendung von selbst zurueck. Bremspunkt: gelbe Tafel am Gleis + Anzeige.
// - Passagiere steigen an den Bahnhoefen aus und ein (paxSchritt).
// - Kamera von hinten; im Tunnel unter einer Insel bleibt sie ueber dem Boden ("Tunnel"). Anzeige: Fahrt in km/h, im Wechselbereich das
//   gewaehlte Gleis.
(function(){
'use strict';
const FS = window.FS_NEU, B = FS && FS.bahn; if(!B){ console.warn('zug.js: FS_NEU.bahn fehlt'); return; }
const { LINIEN, BAHNHOF, EXPRESS_TEILE, TK, DS, WECHSEL, EX_VERSATZ, Y_BODEN } = B, WEICHE = B.WEICHE || 14;
const RING = LINIEN.ring, NR = RING.length;
const V_MAX = 300 / 3.6, BESCHL = 1.6, BREMS = 3.5, ROLL = 0.12, WAGEN = 25, ZUG_K = 25 / 8.9;
const zug = { g: null, wagen: [], linie: 'ring', ex: -1, s: 0, v: 0, schub: 0, spurZiel: 0, gestellt: -1, kommtVon: -1, kopie: { ox: 0, oz: 0 }, bf: null };
FS.zug = zug;
let fahrt = false;                                           // sitzt man drin?
FS.zugFahrt = () => fahrt;                                   // inselwelt.js (Kulisse): im Zug keine Moewen, keine Wellen

// ---- Modell ----------------------------------------------------------------------------------------------------------------
function laden(){
  if(!window.ZUG_END_GLB || !window.ZUG_MITTE_GLB || !THREE.GLTFLoader) return;
  const lade = (d, f) => { const b = atob(d.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    new THREE.GLTFLoader().parse(u.buffer, '', g => f(g.scene), e => console.warn('Zug:', e)); };
  lade(window.ZUG_END_GLB, (end) => lade(window.ZUG_MITTE_GLB, (mit) => {
    // Wagen um seine KASTENMITTE (wie SFG etappe6.js: Triebwagen 129,68, Mittelwagen 120,79 Modelleinheiten, Wagenteilung 8,9), Nase +x,
    // Unterkante (-0,25) auf y = 0. Vorher um die Mitte des Umrisses: der Wagenuebergang gehoert zum Umriss des Mittelwagens, dessen Mitte
    // verrutschte – zwischen Triebwagen und Mittelwagen fehlte der Uebergang (Live-Befund 04.11.2026).
    const M_END = 129.68, M_MITTE = 120.79;
    const wagen = (obj, gedreht) => {
      const o = obj.clone(true); o.scale.setScalar(ZUG_K); o.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new THREE.Vector3());
      o.position.set(-(obj === mit ? M_MITTE : M_END) * ZUG_K, 0.25 * ZUG_K, -c.z);
      o.traverse(m => { if(!m.isMesh) return; m.castShadow = true; m.frustumCulled = false;
        const mats = Array.isArray(m.material) ? m.material : [m.material];   // 04.11.2026: der weisse Zug ueberstrahlte -> Farben auf 72 %, kein Glanz
        m.material = mats.map(x => { const c = x.clone(); if(c.color) c.color.multiplyScalar(0.72); if(c.emissive) c.emissive.setRGB(0, 0, 0); if('metalness' in c) c.metalness = Math.min(c.metalness, 0.2); if('roughness' in c) c.roughness = Math.max(c.roughness, 0.6); return c; });
        if(m.material.length === 1) m.material = m.material[0]; });
      const w = new THREE.Group(), innen = new THREE.Group(); innen.add(o); if(gedreht) innen.rotation.y = Math.PI; w.add(innen); return w;
    };
    zug.g = new THREE.Group();
    zug.wagen = [wagen(end, false), wagen(mit, false), wagen(end, true)];
    for(const w of zug.wagen) zug.g.add(w);
    scene.add(zug.g);
  }));
}
laden();

// ---- Lage auf dem Gleis ---------------------------------------------------------------------------------------------------------
// Punkt auf einer Linie bei Index s (Ring geschlossen, Express offen); versatz = seitlich nach rechts
function punkt(L, s, zu){
  const n = L.length; let i = Math.floor(s), f = s - i;
  if(zu){ i = ((i % n) + n) % n; } else if(i < 0){ i = 0; f = 0; } else if(i >= n - 1){ i = n - 2; f = 1; }
  const a = L[i], b = L[zu ? (i + 1) % n : i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, ux: a.ux + (b.ux - a.ux) * f, uz: a.uz + (b.uz - a.uz) * f, typ: f < 0.5 ? a.typ : b.typ };
}
// Lage eines Punkts "zurueck" m hinter dem Kopf (Wagen). Seitlicher Versatz nur auf den Weichen: am Abzweig (Ring -> Express) waehrend
// der WEICHE Punkte vor dem Parallelstueck, an der Einmuendung (Express -> Ring) waehrend der WEICHE Punkte danach.
function lage(zurueck){
  const d = zurueck / DS;
  if(zug.linie === 'ring'){
    const t = zug.s - d;
    if(zug.kommtVon >= 0){ const T = EXPRESS_TEILE[zug.kommtVon]; let j = t - T.bisRing; j -= Math.round(j / NR) * NR;
      if(j < 0) return punkt(T.P, T.P.length - 1 + j, false);                                   // noch auf dem Express
      if(j < WEICHE) return seit(punkt(RING, t, true), EX_VERSATZ * (1 - j / WEICHE)); }        // auf der Einmuendung
    if(zug.gestellt >= 0){ const T = EXPRESS_TEILE[zug.gestellt]; let j = t - (T.vonRing - WEICHE); j -= Math.round(j / NR) * NR;
      if(j >= 0 && j < WEICHE) return seit(punkt(RING, t, true), EX_VERSATZ * j / WEICHE); }    // auf dem Abzweig
    return punkt(RING, t, true);
  }
  const T = EXPRESS_TEILE[zug.ex], j = zug.s - d;
  if(j < 0){ const w = j + WEICHE; return seit(punkt(RING, T.vonRing + j, true), EX_VERSATZ * Math.max(0, Math.min(1, w / WEICHE))); }
  return punkt(T.P, j, false);
}
function seit(p, q){ if(q){ p.x -= p.uz * q; p.z += p.ux * q; } return p; }
function zugStellen(){
  if(!zug.g) return;
  zug.wagen.forEach((w, k) => {
    const m = WAGEN * k, a = lage(m - WAGEN * 0.4), b = lage(m + WAGEN * 0.4), c = lage(m);
    w.position.set(c.x + zug.kopie.ox, c.y + 0.38, c.z + zug.kopie.oz);
    const dx = a.x - b.x, dz = a.z - b.z, dy = a.y - b.y;
    w.rotation.set(0, Math.atan2(-dz, dx), 0); w.rotateZ(Math.atan2(dy, Math.hypot(dx, dz)));
  });
}
const naechsteKopie = (x, z, cx, cz) => ({ ox: Math.round((cx - x) / TK) * TK, oz: Math.round((cz - z) / TK) * TK });
const inKachel = (v) => ((v % TK) + TK) % TK, umlauf = (d) => d - Math.round(d / TK) * TK;
// Bahnhof, an dem der Kopf gerade steht (oder null)
// Ring (ringe.js): der Bahnsteig, an dem der Zug steht (dort steigt man mit Y ein), auf den Bahnsteigen
FS.zugRingZone = function(){
  if(fahrt || !zug.g || zug.v > 0.3) return null; const b = bahnhofAm(); if(!b) return null;
  return { art: 'zug', x: b.x + zug.kopie.ox, z: b.z + zug.kopie.oz, y: Y_BODEN + 0.78, hx: 6.4, hz: b.lang / 2, yaw: Math.atan2(b.ux, b.uz) };
};
function bahnhofAm(){
  if(zug.linie !== 'ring') return null;
  for(const b of BAHNHOF){ let d = zug.s - b.i; d -= Math.round(d / NR) * NR; if(Math.abs(d) * DS < b.lang / 2 + 30) return b; }
  return null;
}

// ---- Steuerung ---------------------------------------------------------------------------------------------------------------
// Schub wie im Flugzeug (Wunsch 04.11.2026: "die Standard-Schubkontrolle", Engine-Eingabe in Flugspiel.html): rechter Stick vor/zurueck
// bzw. W/S in 10-%-Schritten (gehalten wiederholt), Leertaste = Vollgas, A (Controller) bzw. C halten = Bremse, beim Loslassen Schub 0;
// X (Controller) bzw. Shift halten = Boost (100 %), beim Loslassen 50 %; Taste X = Schub aus. Linker Stick bzw. <-/-> = Gleis.
const tast = { t: 0, vor: false, bremse: false, boost: false };
function eingabe(dt){
  let stufe = 0, bremse = false, lenk = 0, voll = false, aus = false;
  if(keys['KeyW'] || keys['ArrowUp']) stufe = 1;
  if(keys['KeyS'] || keys['ArrowDown']) stufe = -1;
  if(keys['Space']) voll = true;
  if(keys['KeyC']) bremse = true;
  if(keys['KeyX']) aus = true;
  let boost = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  if(keys['ArrowLeft'] || keys['KeyA']) lenk -= 1;
  if(keys['ArrowRight'] || keys['KeyD']) lenk += 1;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ry = gp.axes[3] || 0; if(ry < -0.5) stufe = 1; else if(ry > 0.5) stufe = -1;
    const lx = gp.axes[0] || 0; if(Math.abs(lx) > 0.5) lenk = Math.sign(lx);
    if(gp.buttons[2] && gp.buttons[2].pressed) bremse = true; }   // X = Bremse (04.11.2026, vorher A); Boost nur Shift
  // 10-%-Schritte: sofort beim Druecken, gehalten alle 0,35 s (Engine THR_REPEAT_MS)
  tast.t -= dt;
  if(stufe && (!tast.vor || tast.t <= 0)){ zug.schub = Math.round(Math.max(0, Math.min(1, zug.schub + stufe * 0.1)) * 10) / 10; tast.t = 0.35; }
  tast.vor = !!stufe;
  if(voll || boost) zug.schub = 1; if(aus) zug.schub = 0;
  if(!bremse && tast.bremse) zug.schub = Math.min(1, zug.v / V_MAX);      // Bremse losgelassen: weiter mit der jetzigen Fahrt (Live-Wunsch 04.11.2026)
  if(!boost && tast.boost) zug.schub = 0.5;                               // Boost losgelassen: 50 % (wie der Standard)
  tast.bremse = bremse; tast.boost = boost;
  if(stufe || voll || aus || bremse || boost) balkenZeit = 0;                     // Schub betaetigt: Balken wieder ganz sichtbar
  return { bremse, lenk };
}
// Lage zu den Weichen: -1 ausserhalb, sonst Index k des Express-Teils, wenn der Kopf im Wahlbereich (Bahnhof bis Weiche) steht
function wahlbereich(){
  for(let k = 0; k < EXPRESS_TEILE.length; k++){ const T = EXPRESS_TEILE[k], A = BAHNHOF.find(b => b.nr === T.von); if(!A) continue;
    let j = zug.s - (A.i - A.lang / 2 / DS); j -= Math.floor(j / NR) * NR;
    if(j < (T.vonRing - WEICHE) - (A.i - A.lang / 2 / DS)) return k; }
  return -1;
}
// Automatisch halten (Live-Wunsch 04.11.2026, statt Bremspunkt-Anzeige): wer den Schub auf 0 setzt, waehrend die Schnauze noch mindestens
// AUTO_HALT_AB m vor dem Bahnsteiganfang ist, haelt genau am Haltepunkt – der Zug bremst gleichmaessig (v^2 / 2s), egal wie weit vorher.
// Schub geben oder A (Bremse) beendet es.
const AUTO_HALT_AB = 100;
function fahren(dt){
  const e = eingabe(dt);
  const ziel = zug.schub * V_MAX;
  zug.bremst = !!e.bremse;                                               // Balken: beim Bremsen ganz rot (wie der Standard)
  const H = naechsterHalt();
  if(zug.schub > 0 || e.bremse) zug.autoHalt = null;
  else if(zug.schubVorher > 0 && H && zug.v > 0.5 && H.m - MITTE - H.b.lang / 2 >= AUTO_HALT_AB) zug.autoHalt = H.b.nr;
  zug.schubVorher = zug.schub;
  if(!e.bremse && zug.autoHalt !== null && zug.autoHalt !== undefined && H && H.b.nr === zug.autoHalt){
    const rest = Math.max(0.05, H.m);
    zug.v = Math.max(0, zug.v - zug.v * zug.v / (2 * rest) * dt);
    if(H.m < 0.3 || zug.v < 0.05){ zug.v = 0; zug.autoHalt = null; }
  }
  else if(e.bremse) zug.v = Math.max(0, zug.v - BREMS * dt);
  else if(zug.v < ziel) zug.v = Math.min(ziel, zug.v + BESCHL * dt);
  else zug.v = Math.max(ziel, zug.v - ROLL * dt - (zug.v - ziel) * 0.05 * dt);
  zug.s += zug.v * dt / DS;
  zug.abfahrtWeg = (zug.abfahrtWeg || 0) + zug.v * dt;                   // Weg seit der letzten Abfahrt (Anzeige)
  zug.wechsel = null;
  if(zug.linie === 'ring'){
    zug.s = ((zug.s % NR) + NR) % NR;
    const k = wahlbereich();
    if(k >= 0){ zug.wechsel = k; if(e.lenk) zug.spurZiel = e.lenk > 0 ? 1 : 0; zug.gestellt = zug.spurZiel ? k : -1; }
    // auf der Weiche (gestellt) und an ihrem Ende abzweigen
    if(zug.gestellt >= 0 && k < 0){ const T = EXPRESS_TEILE[zug.gestellt]; let j = zug.s - T.vonRing; j -= Math.round(j / NR) * NR;
      if(j >= 0){ zug.linie = 'express'; zug.ex = zug.gestellt; zug.s = j; zug.gestellt = -1; zug.spurZiel = 0; }
      else if(j < -WEICHE - 2){ zug.gestellt = -1; zug.spurZiel = 0; } }
    if(zug.kommtVon >= 0){ const T = EXPRESS_TEILE[zug.kommtVon]; let j = zug.s - T.bisRing; j -= Math.round(j / NR) * NR; if(j > WEICHE + 3 * WAGEN / DS + 2) zug.kommtVon = -1; }
  } else {
    const T = EXPRESS_TEILE[zug.ex];
    if(zug.s >= T.P.length - 1){ zug.linie = 'ring'; zug.s = T.bisRing + (zug.s - (T.P.length - 1)); zug.kommtVon = zug.ex; zug.ex = -1; }
  }
  B.weichenStellung = {}; if(zug.gestellt >= 0) B.weichenStellung[zug.gestellt] = true;
}
// Naechster Halt auf dem Weg: Ring -> der naechste Bahnhof voraus; Express -> der Bahnhof der Zielstadt. Abstand in m bis zur Bahnhofsmitte.
const MITTE = WAGEN;                                          // m: Kopf vor der Bahnhofsmitte, damit der Mittelwagen in der Mitte steht
function naechsterHalt(){ const h = naechsterHaltRoh(); if(h) h.m += MITTE; return h; }
function ringHalt(){ const g = zug.gestellt; zug.gestellt = -1; try { return naechsterHalt(); } finally { zug.gestellt = g; } }
function naechsterHaltRoh(){
  if(zug.linie === 'express'){ const T = EXPRESS_TEILE[zug.ex], Bz = BAHNHOF.find(b => b.nr === T.nach); if(!Bz) return null;
    let r = Bz.i - T.bisRing; r -= Math.floor(r / NR) * NR; return { b: Bz, m: ((T.P.length - 1 - zug.s) + r) * DS }; }
  let best = null;
  for(const b of BAHNHOF){ let d = b.i - zug.s; d -= Math.floor(d / NR) * NR; if(d * DS < 20 - MITTE && d * DS > NR * DS - MITTE - 5) continue; if(d * DS > NR * DS - MITTE - 5) d -= NR; if(!best || d < best.d) best = { b, d }; }
  if(zug.gestellt >= 0){ const T = EXPRESS_TEILE[zug.gestellt], Bz = BAHNHOF.find(b => b.nr === T.nach);      // Express gestellt: dorthin
    if(Bz){ let a = T.vonRing - zug.s; a -= Math.floor(a / NR) * NR; let r = Bz.i - T.bisRing; r -= Math.floor(r / NR) * NR; return { b: Bz, m: (a + T.P.length - 1 + r) * DS }; } }
  return best ? { b: best.b, m: best.d * DS } : null;
}

// ---- Ein- und Aussteigen ----------------------------------------------------------------------------------------------------
function amBahnsteig(){
  if(!eva || eva.boat || eva.rover || fahrt || !zug.g) return null;
  const p = eva.group.position, X = inKachel(p.x), Z = inKachel(p.z);
  for(const b of BAHNHOF){
    const dx = umlauf(X - b.x), dz = umlauf(Z - b.z), l = dx * b.ux + dz * b.uz, q = -dx * b.uz + dz * b.ux;
    if(Math.abs(l) < b.lang / 2 && Math.abs(q) < 7.5) return { b, ox: p.x - X - dx + b.x - b.x, oz: 0 };
  }
  return null;
}
function kannEinsteigen(){
  const A = amBahnsteig(); if(!A) return null;
  const bf = bahnhofAm(); if(!bf || bf.nr !== A.b.nr || zug.v > 0.3) return null;
  return A;
}
function kannAussteigen(){ return fahrt && zug.v < 5 / 3.6 && !!bahnhofAm(); }
function einsteigen(){
  fahrt = true; zug.schub = 0; zug.v = 0;
  if(eva && eva.group) eva.group.visible = false;
  if(typeof flashFade === 'function') flashFade(0.5);
}
function aussteigen(){
  const b = bahnhofAm(); if(!b) return;
  fahrt = false; zug.v = 0; zug.schub = 0;
  FS.leineFrei = true;                                       // nach einer langen Fahrt: EVA-Leine kurz um die Figur (hafen.js)
  const m = lage(WAGEN), x = m.x - m.uz * 5.2 + zug.kopie.ox, z = m.z + m.ux * 5.2 + zug.kopie.oz;   // rechts auf den Bahnsteig
  if(eva && eva.group){ eva.group.position.set(x, evaFootY(x, z), z); eva.group.visible = true; eva.yaw = Math.atan2(-m.uz, m.ux) + Math.PI / 2; eva.vy = 0; eva.onGround = true; }
  if(typeof flashFade === 'function') flashFade(0.5);
}
// Reset (Start/R): die Zugfahrt endet, man landet wie nach jedem Reset zu Fuss auf dem Rollweg einer Insel (fgr.js)
const resetPlaneZug = resetPlane;
resetPlane = function(){
  if(fahrt){ fahrt = false; zug.v = 0; zug.schub = 0; }
  const r = resetPlaneZug.apply(this, arguments);
  if(eva && eva.group) eva.group.visible = true;
  return r;
};
// Y: im Zug aussteigen, am Bahnsteig einsteigen, sonst wie bisher
const evaBoardYZug = evaBoardY;
evaBoardY = function(){
  if(fahrt){ if(kannAussteigen()) aussteigen(); return; }
  if(kannEinsteigen()){ einsteigen(); return; }
  return evaBoardYZug.apply(this, arguments);
};
const yZusatzZug = FS.yZusatz;
const _yz = new THREE.Vector3();
FS.yZusatz = function(){
  if(fahrt){ if(!kannAussteigen()) return false; const m = lage(WAGEN); return _yz.set(m.x + zug.kopie.ox, m.y + 6, m.z + zug.kopie.oz); }
  if(kannEinsteigen()){ const m = lage(WAGEN); return _yz.set(m.x + zug.kopie.ox, m.y + 6, m.z + zug.kopie.oz); }
  return yZusatzZug ? yZusatzZug.apply(this, arguments) : null;
};
// waehrend der Fahrt: B tut nichts, die Figur sitzt im Zug (und mit ihr laedt die Welt nach)
const buttonBZug = buttonB;
buttonB = function(){ if(fahrt) return; return buttonBZug.apply(this, arguments); };
const updateEvaZug = updateEva;
updateEva = function(dt){
  if(!fahrt) return updateEvaZug.apply(this, arguments);
  const m = lage(WAGEN);
  if(eva && eva.group){ eva.group.position.set(m.x + zug.kopie.ox, m.y + 1, m.z + zug.kopie.oz); eva.group.visible = false; eva.vy = 0; }
};

// ---- Der Zug ist immer da: zu Fuss auf einer Insel mit Bahnhof wartet er dort ------------------------------------------------
function warten(){
  if(fahrt || !eva || !eva.group || eva.boat) return;
  const p = eva.group.position, X = inKachel(p.x), Z = inKachel(p.z);
  let best = null, bd = 700;
  for(const b of BAHNHOF){ const d = Math.hypot(umlauf(X - b.x), umlauf(Z - b.z)); if(d < bd){ bd = d; best = b; } }
  if(!best) return;
  const k = lage(WAGEN), dz = Math.hypot(umlauf(X - inKachel(k.x)), umlauf(Z - inKachel(k.z)));
  if(dz > 1500 || (zug.v === 0 && bahnhofAm() !== best && dz > 900)){
    zug.linie = 'ring'; zug.ex = -1; zug.s = best.i + MITTE / DS; zug.v = 0; zug.schub = 0; zug.spurZiel = 0; zug.gestellt = -1; zug.kommtVon = -1;
  }
}

// ---- Passagiere (Konzept: "Joshi, Samu, Fuchsi und Barki steigen an den Bahnhoefen ein und aus", wie beim A380) ------------------
// Haelt der Zug (in dem man sitzt) am Bahnsteig, steigen erst die Mitfahrenden aus (aus den Tueren auf den rechten Bahnsteig und weg), dann
// kommen bis zu PAX_MAX neue vom Bahnsteig und steigen ein. Faehrt er vorher los, drehen die Wartenden um. Figuren: makePerson()
// (passagiere.js: reihum Joshi, Samu, Fuchsi, Barki, laufen von selbst animiert).
const PAX_MAX = 4, PAX_V = 2.6, PAX_ABST = 0.8;
zug.pax = 0;
const paxGeher = [];                                           // { g, ein, ziel: {x, z} | 'tuer', weg: {x, z} }
let paxHalt = null;                                            // { nr, phase, t }
function tuerPunkt(k, aussen){                                  // rechte Tuer am Wagen k (0..2), aussen = auf dem Bahnsteig
  const m = lage(WAGEN * k + (k === 1 ? 0 : (k ? -6 : 6))), q = aussen ? 5.4 : 2.0;
  return { x: m.x - m.uz * q + zug.kopie.ox, z: m.z + m.ux * q + zug.kopie.oz, y: m.y };
}
function paxSchritt(dt){
  const b = fahrt ? bahnhofAm() : null, steht = !!(b && zug.v < 0.2);
  if(steht){
    if(!paxHalt || paxHalt.nr !== b.nr) paxHalt = { nr: b.nr, phase: zug.pax > 0 ? 'aus' : 'ein', t: 0 };
    paxHalt.t -= dt;
    if(paxHalt.phase === 'aus'){
      if(zug.pax > 0 && paxHalt.t <= 0){ const k = zug.pax % 3, t = tuerPunkt(k, false), a = tuerPunkt(k, true), m = lage(WAGEN * k);
        const g = makePerson(); g.position.set(t.x, Y_BODEN - 0.35 + 1.1, t.z); scene.add(g);
        paxGeher.push({ g, ein: false, ziel: { x: a.x + m.ux * (8 + Math.random() * 20), z: a.z + m.uz * (8 + Math.random() * 20) } });
        zug.pax--; paxHalt.t = PAX_ABST; }
      if(zug.pax === 0){ paxHalt.phase = 'ein'; paxHalt.t = 1.5; }
    } else if(paxHalt.phase === 'ein'){
      const unterwegs = paxGeher.filter(w => w.ein).length;
      if(zug.pax + unterwegs < PAX_MAX && paxHalt.t <= 0){ const k = (zug.pax + unterwegs) % 3, a = tuerPunkt(k, true), m = lage(WAGEN * k), d = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 14);
        const g = makePerson(); g.position.set(a.x + m.ux * d, Y_BODEN - 0.35 + 1.1, a.z + m.uz * d); scene.add(g);
        paxGeher.push({ g, ein: true, k, weg: { x: g.position.x, z: g.position.z } }); paxHalt.t = PAX_ABST; }
      if(zug.pax >= PAX_MAX && !unterwegs) paxHalt.phase = 'fertig';
    }
  } else if(paxHalt && (!b || zug.v >= 0.2)){ paxHalt = null; }
  for(let i = paxGeher.length - 1; i >= 0; i--){
    const w = paxGeher[i], p = w.g.position;
    let z;
    if(w.ein && steht){ const t = tuerPunkt(w.k, false); z = t; }
    else if(w.ein) z = w.weg;                                   // der Zug faehrt: zurueck
    else z = w.ziel;
    const dx = z.x - p.x, dz = z.z - p.z, l = Math.hypot(dx, dz);
    if(l < 0.6){ if(w.ein && steht){ zug.pax = Math.min(PAX_MAX, zug.pax + 1); } scene.remove(w.g); paxGeher.splice(i, 1); continue; }
    const st = Math.min(l, PAX_V * dt); p.x += dx / l * st; p.z += dz / l * st;
  }
}

// ---- Kamera und Anzeige -------------------------------------------------------------------------------------------------------
// Schubbalken: dieselben Segmente und Farben wie im Flugzeug (schubSegmente der Engine), an derselben Stelle (die letzte Lage des
// Engine-Balkens wird gemerkt), oberstes leuchtendes Segment mit der Fahrt in km/h. Darunter (unten in der Mitte) nur noch Gleis,
// Bremspunkt, Tunnel und wer mitfaehrt.
// Seit 04.11.2026 (Live-Wunsch) keine Bremspunkt-Anzeige mehr: der naechste Bahnhof steht nur bis ANZEIGE_BIS m nach der Abfahrt oben,
// an der Weiche beide Ziele (Ring gelb, Express blau); halten im Bahnhof geht automatisch (fahren: AUTO_HALT_AB).
const EX_BLAU = '#3f6fa8', RING_GELB = '#ffd84a';                    // Express im Blau der Express-Schienen (bahn.js MAT.bettExpress), Ring gelb
const inselName = (nr) => FS.inselName ? FS.inselName(nr) : 'Insel ' + nr;
const ANZEIGE_BIS = 500;                                                 // m nach der Abfahrt: so lange steht der naechste Bahnhof oben
function haltFuerAnzeige(){
  const H = fahrt ? naechsterHalt() : null; if(!H) return null;
  if(zug.v < 0.5 && H.m < H.b.lang / 2 + MITTE + 10){ zug.abBf = H.b.nr; zug.abfahrtWeg = 0; }   // steht im Bahnhof: der zaehlt nicht
  if(zug.abBf === H.b.nr) return null;
  if(zug.zielBf !== H.b.nr){ zug.zielBf = H.b.nr; zug.abfahrtWeg = 0; }   // Bahnhof durchfahren (neuer naechster Halt): 500 m lang anzeigen
  zug.abBf = null; return H;
}
let balkenStufe = null;
let anzeige = null, balken = null, balkenSeg = [], balkenStil = null, tafel = null, balkenZeit = 0, balkenUhr = 0;
const BALKEN_SICHT = 5, BALKEN_AUS = 1.5;   // wie der Standard-Schubbalken (flugspiel_neu.js SCHUB_SICHT, SCHUB_AUS)
const SCHRIFT = 'font:800 14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:visible;';
// Gemeinsamer Schubbalken (seit 04.11.2026 auch fuers Frachtschiff, hafen.js: FS.fahrBalken) – W = { schub, bremst, v }
function balkenZeigen(an, W){
  if(!balken){ balken = document.createElement('div');
    balken.style.cssText = 'position:absolute;right:62px;top:292px;width:24px;height:240px;padding:3px;border-radius:7px;background:rgba(0,0,0,.45);display:none;flex-direction:column-reverse;gap:2px;pointer-events:none;z-index:15;';
    for(let i = 0; i < 10; i++){ const q = document.createElement('div'); q.style.cssText = 'flex:1;border-radius:3px;opacity:.15;' + SCHRIFT; balken.appendChild(q); balkenSeg.push(q); }
    document.body.appendChild(balken); }
  const jetzt = performance.now() / 1000, dtB = balkenUhr ? Math.min(0.1, jetzt - balkenUhr) : 0; balkenUhr = jetzt;
  if(!an){ balken.style.display = 'none'; balkenZeit = 0; return; }
  balkenZeit += dtB;
  const stufeJetzt = W.bremst ? 'b' : Math.round(W.schub * 10);       // aendert sich der Balken, ist er wieder da (wie die Hoehe)
  if(stufeJetzt !== balkenStufe){ balkenStufe = stufeJetzt; balkenZeit = 0; }
  // Lage wie der Standard-Schubbalken im Flugzeug (flugspiel_neu.js schubWieJFG): rechts, unter dem Radar, so breit wie das Radar
  const ra = document.getElementById('radar'), rw = ra && ra.getBoundingClientRect ? Math.round((ra.getBoundingClientRect().width || 130) - 6) : 124;
  const stil = 'position:absolute;right:12px;top:162px;width:' + rw + 'px;height:293px;padding:3px;border-radius:9px;background:rgba(0,0,0,.45);display:flex;flex-direction:column-reverse;gap:3px;pointer-events:none;z-index:15;';
  if(balken.dataset.stil !== stil){ balken.dataset.stil = stil; balken.style.cssText = stil; }
  balken.style.display = 'flex'; balken.style.opacity = Math.max(0, Math.min(1, 1 - (balkenZeit - BALKEN_SICHT) / BALKEN_AUS)).toFixed(2);
  const gap = parseFloat(balken.style.gap) || 2;
  if(typeof schubSegmente === 'function') schubSegmente(balkenSeg, W.bremst ? -1 : W.schub, gap);   // -1 = Bremse: alle Segmente rot (Engine SCHUB_BREMSE)
  const st = Math.round(W.schub * 10), kmh = Math.round(Math.abs(W.v) * 3.6) + ' km/h';
  balkenSeg.forEach((q, i) => { const t = (st >= 1 && !W.bremst ? i === st - 1 : i === 0) ? kmh : ''; if(q.textContent !== t) q.textContent = t; });
}
FS.fahrBalken = (W, eingabe) => { if(eingabe) balkenZeit = 0; balkenZeigen(true, W); };
function anzeigen(){
  if(!anzeige){ anzeige = document.createElement('div');
    anzeige.style.cssText = 'position:absolute;left:50%;top:16px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.6);'
      + 'color:#fff;font:700 18px system-ui,sans-serif;z-index:20;pointer-events:none;display:none;white-space:nowrap;';
    document.body.appendChild(anzeige); }
  if(fahrt) balkenZeigen(true, zug); else if(!(FS.hafen && FS.hafen.fahrt && FS.hafen.fahrt.aktiv)) balkenZeigen(false);   // im Schiff zeigt hafen.js
  const H = haltFuerAnzeige();
  
  if(!fahrt){ anzeige.style.display = 'none'; return; }
  const k = lage(0), tunnel = k.typ === 'erde', teile = [];
  const km = (m) => (m / 1000).toFixed(1).replace('.', ',') + ' km';
  // Weichenhinweis erst ab dem Haltepunkt (Live-Wunsch 04.11.2026: beim Einfahren in den Bahnhof verwirrte er – es gilt die Weiche hinter dem
  // Bahnsteig); waehlen kann man weiterhin im ganzen Bereich (wahlbereich)
  const amHalt = (k) => { const Bv = BAHNHOF.find(b => b.nr === EXPRESS_TEILE[k].von); if(!Bv) return true; let d = zug.s - Bv.i; d -= Math.round(d / NR) * NR; return d * DS >= MITTE - 1; };
  if(zug.wechsel !== null && zug.linie === 'ring' && amHalt(zug.wechsel)){   // Weiche: "Stadt (km) <- Ring – Express -> Stadt (km)"
    const T = EXPRESS_TEILE[zug.wechsel], R = ringHalt(), Bz = BAHNHOF.find(b => b.nr === T.nach);
    let a = T.vonRing - zug.s; a -= Math.floor(a / NR) * NR; let r = Bz ? Bz.i - T.bisRing : 0; r -= Math.floor(r / NR) * NR;
    const ex = (a + T.P.length - 1 + r) * DS + MITTE, wahl = (an, t) => an ? '<b>' + t + '</b>' : '<span style="opacity:.55">' + t + '</span>';
    const ring = '<span style="color:' + RING_GELB + '">' + (R ? inselName(R.b.nr) + ' (' + km(R.m) + ') ' : '') + '⬅ Ring</span>';
    const expr = '<span style="color:' + EX_BLAU + '">Express ➡ ' + inselName(T.nach) + ' (' + km(ex) + ')</span>';
    teile.push(wahl(!zug.spurZiel, ring) + ' – ' + wahl(!!zug.spurZiel, expr));
  } else if(H && (zug.abfahrtWeg || 0) < ANZEIGE_BIS) teile.push('🚉 Bahnhof ' + inselName(H.b.nr) + ' in ' + km(H.m));
  if(zug.autoHalt !== null && zug.autoHalt !== undefined) teile.push('Hält in ' + inselName(zug.autoHalt));
  if(zug.linie === 'express') teile.push('<b style="color:' + EX_BLAU + '">EXPRESS ➡ ' + inselName(EXPRESS_TEILE[zug.ex].nach) + '</b>');
  if(zug.pax) teile.push(['👩', '🧒', '🧑', '🦊', '🐕'].slice(0, zug.pax).join(''));
  anzeige.innerHTML = teile.join(' · '); anzeige.style.display = teile.length ? 'block' : 'none';
}
const _ck = new THREE.Vector3(), _cz = new THREE.Vector3();
let kamWeich = null;
function kamera(dt){
  const k = lage(0), w = lage(WAGEN * 1.2);
  const fx = k.x - w.x, fz = k.z - w.z, l = Math.hypot(fx, fz) || 1;
  _cz.set(k.x + zug.kopie.ox + fx / l * 20, k.y + 3, k.z + zug.kopie.oz + fz / l * 20);
  _ck.set(k.x + zug.kopie.ox - fx / l * 42, k.y + 13, k.z + zug.kopie.oz - fz / l * 42);
  // LB/RB gehalten (Engine sideView, 04.11.2026): Blick von links bzw. rechts auf den Zug
  if(typeof sideView !== 'undefined' && sideView){ const lx = fz / l, lz = -fx / l, m = lage(WAGEN);
    _ck.set(m.x + zug.kopie.ox - lx * sideView * 38, m.y + 9, m.z + zug.kopie.oz - lz * sideView * 38); _cz.set(m.x + zug.kopie.ox, m.y + 2, m.z + zug.kopie.oz); }
  const land = isOnLand(_ck.x, _ck.z) || isOnBeach(_ck.x, _ck.z);
  if(land && k.typ === 'erde') _ck.y = Math.max(_ck.y, ISLAND_Y + 16);         // im Tunnel unter der Insel: ueber dem Boden bleiben
  if(!kamWeich) kamWeich = _ck.clone(); else kamWeich.lerp(_ck, Math.min(1, dt * 4));
  camera.position.copy(kamWeich); camera.up.set(0, 1, 0); camera.lookAt(_cz);
}
// Fahrgeraeusch (Live-Wunsch 04.11.2026, zug_snd.js): eine 12-s-Schleife, Tempo 0,55..1,3-fach und Lautstaerke folgen der Fahrt,
// im Stand still. Nur wenn man drin sitzt (draussen hoert man den Zug nicht – das waere ein eigener Wunsch).
const ZUG_VOL = 0.32, ZUG_RATE_MIN = 0.55, ZUG_RATE_MAX = 1.3;
let zugQuelle = null, zugGain = null, zugLaedt = false;
function zugTon(){
  if(typeof audioCtx === 'undefined' || !audioCtx || !window.ZUG_SND) return;
  const an = soundOn && fahrt && locale === 'earth' && audioCtx.state === 'running';
  if(an && !zugQuelle && !zugLaedt){ zugLaedt = true;
    decodeSound(window.ZUG_SND).then(buf => { zugLaedt = false; if(zugQuelle) return;
      zugGain = audioCtx.createGain(); zugGain.gain.value = 0; zugGain.connect(audioCtx.destination);
      zugQuelle = audioCtx.createBufferSource(); zugQuelle.buffer = buf; zugQuelle.loop = true; zugQuelle.connect(zugGain); zugQuelle.start(); })
      .catch(e => { zugLaedt = false; console.warn('Zuggeraeusch:', e); }); }
  if(!zugQuelle) return;
  const f = Math.max(0, Math.min(1, zug.v / V_MAX)), anfahrt = Math.min(1, zug.v / 8);       // bis ~30 km/h leise einblenden
  const ziel = an ? ZUG_VOL * anfahrt * (0.5 + 0.5 * f) : 0, t = audioCtx.currentTime;
  zugGain.gain.setTargetAtTime(ziel, t, 0.25);
  zugQuelle.playbackRate.setTargetAtTime(ZUG_RATE_MIN + (ZUG_RATE_MAX - ZUG_RATE_MIN) * f, t, 0.3);
}
const camZug = updateCamera;
updateCamera = function(){
  const r = camZug.apply(this, arguments), dt = typeof dtCam !== 'undefined' ? dtCam || 0 : 0;
  try {
    if(locale === 'earth' && zug.g){
      if(fahrt) fahren(dt); else { warten(); }
      if(typeof makePerson === 'function') paxSchritt(dt);
      if(!fahrt){ const k = lage(WAGEN); const o = naechsteKopie(k.x, k.z, camera.position.x, camera.position.z); zug.kopie = o; }
      zugStellen();
      const k = lage(WAGEN); zug.g.visible = Math.hypot(k.x + zug.kopie.ox - camera.position.x, k.z + zug.kopie.oz - camera.position.z) < 3500;
      if(fahrt) kamera(dt); else kamWeich = null;
    } else if(zug.g) zug.g.visible = false;
    anzeigen();
    zugTon();
  } catch(e){ console.warn('Zug:', e); }
  return r;
};
})();
