// Flugspiel – Inselwelt Phase 6 (INSELWELT_KONZEPT.md Abschnitt 6 "Zug"): Shinkansen fahren. Laedt nach bahn.js (und fgr.js).
//
// Modell: N700-3000 Series Shinkansen by Layo (bciarfello), CC-BY-4.0 (zug_glb.js aus SFG: Triebwagen + Mittelwagen; der hintere
// Triebwagen ist der vordere, gedreht). Kurz: Triebwagen, Mittelwagen, Triebwagen (je 25 m), jeder Wagen folgt dem Gleis fuer sich.
// - Der Zug ist immer da: steht man zu Fuss auf einer Insel und der Zug ist weit weg, wartet er an ihrem Bahnhof.
// - Einsteigen: Y auf dem Bahnsteig, wenn der Zug dort steht (ganzer Bahnsteig). Aussteigen: Y, wenn er am Bahnsteig steht (+-30 m um
//   den Bahnsteig, langsamer als 5 km/h). Das gelbe Y erscheint, sobald es geht.
// - Fahren (nur vorwaerts, im Uhrzeigersinn): rechter Stick vor/zurueck bzw. W/S = Schub, A (Controller) bzw. Leertaste/C = Bremse,
//   bis 300 km/h. Im Wechselbereich nach einem Stadtbahnhof waehlt der linke Stick links/rechts (Tastatur <-/->) Ring oder Express;
//   vor dem naechsten Stadtbahnhof fuehrt das Express-Gleis von selbst zurueck aufs Hauptgleis.
// - Passagiere steigen an den Bahnhoefen aus und ein (paxSchritt).
// - Kamera von hinten; im Tunnel unter einer Insel bleibt sie ueber dem Boden ("Tunnel"). Anzeige: Fahrt in km/h, im Wechselbereich das
//   gewaehlte Gleis.
(function(){
'use strict';
const FS = window.FS_NEU, B = FS && FS.bahn; if(!B){ console.warn('zug.js: FS_NEU.bahn fehlt'); return; }
const { LINIEN, BAHNHOF, EXPRESS_TEILE, TK, DS, WECHSEL, EX_VERSATZ, Y_BODEN } = B;
const RING = LINIEN.ring, NR = RING.length;
const V_MAX = 300 / 3.6, BESCHL = 1.6, BREMS = 3.5, ROLL = 0.12, WAGEN = 25, ZUG_K = 25 / 8.9;
const zug = { g: null, wagen: [], linie: 'ring', ex: -1, s: 0, v: 0, schub: 0, spur: 0, spurZiel: 0, kopie: { ox: 0, oz: 0 }, bf: null };
FS.zug = zug;
let fahrt = false;                                           // sitzt man drin?

// ---- Modell ----------------------------------------------------------------------------------------------------------------
function laden(){
  if(!window.ZUG_END_GLB || !window.ZUG_MITTE_GLB || !THREE.GLTFLoader) return;
  const lade = (d, f) => { const b = atob(d.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    new THREE.GLTFLoader().parse(u.buffer, '', g => f(g.scene), e => console.warn('Zug:', e)); };
  lade(window.ZUG_END_GLB, (end) => lade(window.ZUG_MITTE_GLB, (mit) => {
    const wagen = (obj, gedreht) => {                           // Wagen um seine Mitte, Nase +x, Unterkante y = 0, in m
      const o = obj.clone(true); o.scale.setScalar(ZUG_K); o.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new THREE.Vector3());
      o.position.set(-c.x, -bb.min.y, -c.z);
      o.traverse(m => { if(m.isMesh){ m.castShadow = true; m.frustumCulled = false; } });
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
// Lage eines Punkts "zurueck" m hinter dem Kopf (Wagen): auf dem Express vor seinem Anfang -> auf dem Ring daneben
function lage(zurueck){
  const d = zurueck / DS;
  if(zug.linie === 'ring'){ const p = punkt(RING, zug.s - d, true); return seit(p, zug.spur); }
  const T = EXPRESS_TEILE[zug.ex], j = zug.s - d;
  if(j < 0) return seit(punkt(RING, T.vonRing + j, true), EX_VERSATZ);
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
function bahnhofAm(){
  if(zug.linie !== 'ring') return null;
  for(const b of BAHNHOF){ let d = zug.s - b.i; d -= Math.round(d / NR) * NR; if(Math.abs(d) * DS < b.lang / 2 + 30) return b; }
  return null;
}

// ---- Steuerung ----------------------------------------------------------------------------------------------------------------
function eingabe(){
  let gas = 0, bremse = false, lenk = 0;
  if(keys['KeyW'] || keys['ArrowUp']) gas += 1;
  if(keys['KeyS'] || keys['ArrowDown']) gas -= 1;
  if(keys['Space'] || keys['KeyC']) bremse = true;
  if(keys['ArrowLeft'] || keys['KeyA']) lenk -= 1;
  if(keys['ArrowRight'] || keys['KeyD']) lenk += 1;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ry = gp.axes[3] || 0; if(Math.abs(ry) > 0.2) gas -= ry; const lx = gp.axes[0] || 0; if(Math.abs(lx) > 0.5) lenk = Math.sign(lx);
    if(gp.buttons[0] && gp.buttons[0].pressed) bremse = true; }
  return { gas: Math.max(-1, Math.min(1, gas)), bremse, lenk };
}
function fahren(dt){
  const e = eingabe();
  zug.schub = Math.max(0, Math.min(1, zug.schub + e.gas * dt * 0.6));
  const ziel = zug.schub * V_MAX;
  if(e.bremse){ zug.v = Math.max(0, zug.v - BREMS * dt); zug.schub = Math.min(zug.schub, zug.v / V_MAX); }
  else if(zug.v < ziel) zug.v = Math.min(ziel, zug.v + BESCHL * dt);
  else zug.v = Math.max(ziel, zug.v - ROLL * dt - (zug.v - ziel) * 0.05 * dt);
  zug.s += zug.v * dt / DS;
  // Weichen: im Wechselbereich nach einem Stadtbahnhof das Gleis waehlen, an seinem Ende abzweigen; am Ende des Express zurueck
  zug.wechsel = null;
  if(zug.linie === 'ring'){
    zug.s = ((zug.s % NR) + NR) % NR;
    for(let k = 0; k < EXPRESS_TEILE.length; k++){
      const T = EXPRESS_TEILE[k]; let j = zug.s - T.vonRing; j -= Math.floor(j / NR) * NR;
      if(j < WECHSEL - 1){ zug.wechsel = k; if(e.lenk) zug.spurZiel = e.lenk > 0 ? 1 : 0; }
      else if(j < WECHSEL + 2 && zug.spurZiel === 1 && zug.spur > EX_VERSATZ - 0.5){ zug.linie = 'express'; zug.ex = k; zug.s = WECHSEL - 1 + (j - (WECHSEL - 1)); zug.spur = 0; break; }
    }
    if(zug.wechsel === null && zug.linie === 'ring') zug.spurZiel = 0;
  } else {
    const T = EXPRESS_TEILE[zug.ex];
    if(zug.s >= T.P.length - 1){ zug.linie = 'ring'; zug.s = T.bisRing + (zug.s - (T.P.length - 1)); zug.spur = EX_VERSATZ; zug.spurZiel = 0; zug.ex = -1; }
  }
  if(zug.linie === 'ring') zug.spur += ((zug.spurZiel ? EX_VERSATZ : 0) - zug.spur) * Math.min(1, dt * (zug.spurZiel ? 1.2 : 2.5));   // zurueck schneller (vor dem Bahnsteig)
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
    zug.linie = 'ring'; zug.ex = -1; zug.s = best.i + (best.lang / 2 - 10) / DS; zug.v = 0; zug.schub = 0; zug.spur = 0; zug.spurZiel = 0;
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

// ---- Kamera und Anzeige ------------------------------------------------------------------------------------------------------------
let anzeige = null;
function anzeigen(){
  if(!anzeige){ anzeige = document.createElement('div');
    anzeige.style.cssText = 'position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.6);'
      + 'color:#fff;font:700 18px system-ui,sans-serif;z-index:20;pointer-events:none;display:none;white-space:nowrap;';
    document.body.appendChild(anzeige); }
  if(!fahrt){ anzeige.style.display = 'none'; return; }
  const kmh = Math.round(zug.v * 3.6), k = lage(0), tunnel = k.typ === 'erde';
  let t = '🚄 ' + kmh + ' km/h · Schub ' + Math.round(zug.schub * 100) + ' %' + (tunnel ? ' · Tunnel' : '') + (zug.pax ? ' · ' + ['🧒', '🧑', '🦊', '🐕'].slice(0, zug.pax).join('') : '');
  if(zug.wechsel !== null && zug.linie === 'ring') t += ' · Gleis: ' + (zug.spurZiel ? '⬅ Ring  <b style="color:#ffd84a">Express ➡</b>' : '<b style="color:#ffd84a">⬅ Ring</b>  Express ➡');
  if(zug.linie === 'express') t += ' · Express';
  anzeige.innerHTML = t; anzeige.style.display = 'block';
}
const _ck = new THREE.Vector3(), _cz = new THREE.Vector3();
let kamWeich = null;
function kamera(dt){
  const k = lage(0), w = lage(WAGEN * 1.2);
  const fx = k.x - w.x, fz = k.z - w.z, l = Math.hypot(fx, fz) || 1;
  _cz.set(k.x + zug.kopie.ox + fx / l * 20, k.y + 3, k.z + zug.kopie.oz + fz / l * 20);
  _ck.set(k.x + zug.kopie.ox - fx / l * 42, k.y + 13, k.z + zug.kopie.oz - fz / l * 42);
  const land = isOnLand(_ck.x, _ck.z) || isOnBeach(_ck.x, _ck.z);
  if(land && k.typ === 'erde') _ck.y = Math.max(_ck.y, ISLAND_Y + 16);         // im Tunnel unter der Insel: ueber dem Boden bleiben
  if(!kamWeich) kamWeich = _ck.clone(); else kamWeich.lerp(_ck, Math.min(1, dt * 4));
  camera.position.copy(kamWeich); camera.up.set(0, 1, 0); camera.lookAt(_cz);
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
  } catch(e){ console.warn('Zug:', e); }
  return r;
};
})();
