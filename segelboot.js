// Flugspiel – Segelboot am Steg (Wunsch 03.11.2026: "anstelle des Schlauchbootes das Segelboot aus dem JFG-Spiel am Steg").
// Laedt als letzte Datei (nach nacht.js), Modell: segelboot_glb.js (SEGELBOOT_GLB, Sailboat by JinnMx, CC-BY-4.0, aus dem Geheimland).
// Vorbild: Das Geheimland steg.js (Boot, Fahren, Wasserlinie, Schatten, Gischtring, Kurvenneigung) und segeln.js / wasserspuren.js
// (Gischt an den Bordwaenden, Heckwelle, Fahrtwind).
//
//   An jedem Steg liegt links (vom Strand aufs Meer gesehen), wo frueher das Schlauchboot lag, das Segelboot, Bug aufs Meer.
//   Y auf dem Steg neben dem Boot = einsteigen (die Figur kniet im Heck, an Joshis Platz im Geheimland, Blick zum Bug).
//   Segeln wie im Geheimland und in allen Fahrzeugen der Engine: rechter Stick (W/S) = Schub in 10-%-Stufen (bleibt stehen),
//   A (C) halten = rueckwaerts/Bremse, linker Stick lenkt (nur mit Fahrt richtig, wie ein Segelboot). LB/RB schauen zur Seite.
//   Y im Boot: nahe an einem Steg (seitlich oder vor dem Ende) = anlegen, man steht auf dem Steg und das Boot liegt wieder an
//   seinem Platz; auf dem offenen Meer = ins Wasser springen (schwimmen, fgr.js), das Boot treibt aus und bleibt liegen.
//   Schwimmend Y neben dem Boot = wieder hinein (auch an ein Boot am Steg). Weit weg (WEIT m) faehrt das Boot heim an seinen Steg.
//
// Technisch ist das Boot, in dem man sitzt, eva.boat (wie das Schlauchboot der Engine): damit gelten die Fahrzeug-Belegung der
// Tasten, Schubbalken, Radar, keine Spruenge, Knien (fgr.js). Eigene Physik (updateDinghy), Kamera, Gischt; das Meer im Rumpf
// blendet die Engine aus (measureOpenHull / setOpenHull / addHullCutout).
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS || !FS.stegRahmen || !FS.STEG) return;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const STEG = FS.STEG;
const sw = () => FS.schwimm || { aktiv: false };          // fgr.js
const fig = () => FS.fig || {};

// ---- Masse ----------------------------------------------------------------------------------------------------------------
const BOOT_L = 6.2;                 // m, wie im Geheimland (Rumpf "DarkBlue" auf diese Laenge)
const WASSERLINIE = 0.35;           // Modell-y der Wasserlinie (Geheimland steg.js: kein Meer im Boot, etwas Blau sichtbar)
const KRAENGUNG = -0.12;            // das Modell liegt schief (14 Grad), die Haelfte davon bleibt als leichte Kraengung
// Liegeplatz: links vom Steg, wo das Schlauchboot lag (fgr.js DGY.d = 12); Bootsmitte 1,7 m neben der Kante (halbe Breite ~1,2 m)
const SB = { d: 12, q: -(STEG.B / 2 + 1.7) };
const FAHRT_MAX = 4.5, FAHRT_RUECK = 1.0;    // m/s vor / zurueck (Geheimland 3,2 – die Inselwelt ist groesser)
const DREH_MAX = 0.55;                       // rad/s in voller Fahrt (im Stand dreht es kaum)
const KURVE_ROLL_MAX = 0.16, KURVE_ROLL_PRO = 0.45, KURVE_ROLL_FOLGT = 2.2;   // Kurvenneigung wie im Geheimland
const ANLEGEN_KANTE = 6;            // m: so weit darf die Bootsmitte von den Planken weg sein (seitlich und vor dem Ende)
const GREIF = 1.6;                  // m: so nah an der Bordwand kann man schwimmend wieder einsteigen
const WEIT = 400;                   // m: so weit weg vom liegengelassenen Boot -> es liegt wieder an seinem Steg
const STEHT = 0.6;                  // m/s: darunter steht das Boot (gelbes Y)
// Bordkante (Draufsicht) je Laengsscheibe [links, rechts] in Bootskoordinaten (Bug +z), Geheimland steg.js RUMPF_OBEN (ausgemessen)
const RUMPF_OBEN = [[-0.14, 0.16], [-0.68, 0.60], [-1.10, 1.04], [-1.10, 1.04], [-1.17, 1.14], [-1.20, 1.18], [-1.20, 1.18], [-1.20, 1.18],
                    [-1.17, 1.16], [-1.17, 1.16], [-1.11, 1.10], [-1.03, 0.97], [-1.03, 0.97], [-0.82, 0.76], [-0.82, 0.76], [-0.49, 0.40]];

// ---- Modell -----------------------------------------------------------------------------------------------------------------
// V.tpl: innere Gruppe (Modell skaliert, Wasserlinie auf y = 0, Kraengung) – je Boot geklont (Geometrien geteilt).
// V.hull: Rumpfprofil der Engine (einmal vermessen, gilt fuer alle Boote: gleiche Lage in ihrer Gruppe)
const V = { tpl: null, hull: null, deckY: (0.62 - WASSERLINIE) * 0.594, platzJoshi: -1.38, wartet: [], geos: new Set() };
(function laden(){
  if(!window.SEGELBOOT_GLB || !THREE.GLTFLoader) return;
  const bin = atob(window.SEGELBOOT_GLB.split(',')[1]), u = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    const m = gl.scene; m.updateMatrixWorld(true);
    // Rumpf = Mesh "DarkBlue" (z -5,5..4,95 im Modell, Bug bei +z; die Segel ragen ueber das Heck)
    let rumpf = null; m.traverse(o => { if(o.isMesh){ o.castShadow = true; if(/DarkBlue/.test(o.name)) rumpf = o; } });
    const bb = new THREE.Box3().setFromObject(rumpf || m), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const k = BOOT_L / sz.z;
    m.scale.multiplyScalar(k);
    m.position.set(-c.x * k, -WASSERLINIE * k, -c.z * k);
    // Farben (Geheimland: nachts fast schwarz): sehr dunkle etwas aufhellen, matt
    m.traverse(o => { if(o.isMesh && o.material){ for(const mt of (Array.isArray(o.material) ? o.material : [o.material])){ mt.metalness = 0;
      if(mt.color){ const h = {}; mt.color.getHSL(h); if(h.l < 0.2) mt.color.setHSL(h.h, h.s, 0.26); } } } });
    const innen = new THREE.Group(); innen.add(m); innen.rotation.z = KRAENGUNG;
    V.tpl = innen;
    innen.traverse(o => { if(o.geometry) V.geos.add(o.geometry); });
    // Plaetze (Geheimland): Joshi kniet im Heck zwischen hinterer Bank und Ruder (Modell z ~ -2,6), auf dem Bootsboden (Modell y 0,62)
    V.platzJoshi = (-2.6 - c.z) * k; V.deckY = (0.62 - WASSERLINIE) * k;
    // Kein Wasser im Boot: Rumpf vermessen (Wasserlinie = y 0 der Bootsgruppe), wie im Geheimland meerImBootAus
    const probe = new THREE.Group(); probe.add(innen.clone(true));
    V.hull = measureOpenHull(probe, { wl: 0, meshes: /DarkBlue|Wood|Board|Flor/ });
    // flugspiel_neu.js Abschnitt 19 schliesst beim Schlauchboot (eva.boat) die Scheiben hinter dem Heckbrett – beim Segelboot nicht
    if(V.hull) V.hull.heckZu = true;
    for(const g of V.wartet) fuellen(g);
    V.wartet.length = 0;
  }, (e) => console.warn('Segelboot-GLB:', e));
})();
function fuellen(g){
  if(g.userData.gefuellt || !V.tpl) return;
  g.userData.gefuellt = true; g.add(V.tpl.clone(true)); g.userData.hull = V.hull;
}

// ---- Schatten und Gischtring (je Boot, flach auf dem Wasser, mit der Welle geneigt) -----------------------------------------
const GEO = {}, MAT = {};
function texturen(){
  if(GEO.schatten) return;
  // weiches Oval (Geheimland), Meer und Schatten im Rumpf ausgeblendet (addHullCutout)
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
  MAT.schatten = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  addHullCutout(MAT.schatten);
  GEO.schatten = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // Helle Gischt entlang der Wasserlinie (Geheimland): schmaler weicher Ring in Rumpfform, innen hell, aussen auslaufend. Statt des
  // eigenen Shaders dort ein MeshBasicMaterial mit Verlauf (uv.y 0 innen .. 1 aussen) – so gelten Nebel, Erdkruemmung und der
  // logarithmische Tiefenpuffer der Engine; der Rumpfausschnitt kommt ueber addHullCutout.
  const rc = document.createElement('canvas'); rc.width = 4; rc.height = 64; const rx = rc.getContext('2d'), rg = rx.createLinearGradient(0, 0, 0, 64);
  rg.addColorStop(0, 'rgba(235,245,255,0.9)'); rg.addColorStop(1, 'rgba(235,245,255,0)'); rx.fillStyle = rg; rx.fillRect(0, 0, 4, 64);
  const tex = new THREE.CanvasTexture(rc);
  const N = 48, rx0 = 1.18, rz0 = BOOT_L * 0.5, breit = 0.55, pos = [], uv = [], idx = [];
  for(let i = 0; i <= N; i++){
    const a = i / N * Math.PI * 2, c = Math.cos(a), s2 = Math.sin(a), spitz = 1 - 0.18 * Math.max(0, s2);   // vorn (Bug, +z) spitzer
    pos.push(c * rx0 * spitz, 0, s2 * rz0, c * (rx0 + breit) * spitz, 0, s2 * (rz0 + breit));
    uv.push(i / N, 1, i / N, 0);                                   // v = 1 (oberer Bildrand, flipY) deckend = innen
    if(i < N){ const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  GEO.ring = geo;
  MAT.ring = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  addHullCutout(MAT.ring);
  MAT.ringFahrt = MAT.ring.clone(); addHullCutout(MAT.ringFahrt);  // eigenes fuer das Boot, in dem man sitzt (mehr Gischt in Fahrt)
}
// Ein Boot: Gruppe (Bug +z, Wasserlinie y 0), Schatten und Gischtring, Lage (x, z lokal zum Elternteil), Kurs yaw (ab +z), Fahrt v
function neuesBoot(eltern, x, z, yaw, frei){
  texturen();
  const g = new THREE.Group(); g.userData.segel = true;
  if(V.tpl) fuellen(g); else V.wartet.push(g);
  const schatten = new THREE.Mesh(GEO.schatten, MAT.schatten); schatten.scale.set(3.4, 1, BOOT_L * 1.15); schatten.renderOrder = 1; schatten.userData.deko = true;
  const ring = new THREE.Mesh(GEO.ring, frei ? MAT.ringFahrt : MAT.ring); ring.renderOrder = 2; ring.frustumCulled = false; ring.userData.deko = true;
  const B = { g, schatten, ring, eltern, x, z, yaw, v: 0, t: Math.random() * 10, nick: 0, roll: 0, kurve: 0, yawVor: yaw, heim: null };
  g.userData.sb = B;
  eltern.add(g); eltern.add(schatten); eltern.add(ring);
  lage(B, 0);
  return B;
}
function weg(B){ for(const o of [B.g, B.schatten, B.ring]) if(o.parent) o.parent.remove(o); }
const ox = (B) => B.eltern === scene ? 0 : B.eltern.position.x, oz = (B) => B.eltern === scene ? 0 : B.eltern.position.z;
// Lage auf der Duenung (Geheimland steg.js): Hoehe aus Bug/Heck/Seiten (nie tiefer als die Mitte), Neigung laengs und quer wie die
// Wasserflaeche (gedaempft), dazu die Kurvenneigung aus der Drehrate. Quer hier mit dem richtigen Vorzeichen: dort, wo das Wasser hoeher
// steht, hebt sich die Bordwand (im Geheimland war es andersherum – bei der kleinen Duenung dort fiel das nicht auf).
function lage(B, dt){
  B.t += dt;
  const wx = B.x + ox(B), wz = B.z + oz(B), fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), L = BOOT_L * 0.4, Q = 0.8;
  const yB = seaYAt(wx + fx * L, wz + fz * L), yH = seaYAt(wx - fx * L, wz - fz * L);
  const yP = seaYAt(wx + fz * Q, wz - fx * Q), yN = seaYAt(wx - fz * Q, wz + fx * Q), yM = seaYAt(wx, wz);   // +x / -x der Bootsgruppe
  const nick = Math.atan2(yH - yB, 2 * L), roll = Math.atan2(yP - yN, 2 * Q), k = dt > 0 ? Math.min(1, dt * 4) : 1;
  B.nick += (nick - B.nick) * k; B.roll += (roll - B.roll) * k;
  let dy = B.yaw - B.yawVor; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); B.yawVor = B.yaw;
  const fahrt = Math.min(1, Math.abs(B.v) / FAHRT_MAX);
  const kz = dt > 0 ? klemme(-dy / dt * KURVE_ROLL_PRO * fahrt, -KURVE_ROLL_MAX, KURVE_ROLL_MAX) : 0;
  B.kurve += (kz - B.kurve) * Math.min(1, KURVE_ROLL_FOLGT * dt);
  const y = Math.max(yM, (yB + yH + yP + yN) / 4), mittel = (yB + yH + yP + yN + yM) / 5;
  B.g.position.set(B.x, y, B.z);
  B.g.rotation.set(B.nick + Math.sin(B.t * 0.6 + 1) * 0.006, B.yaw, B.roll + B.kurve + Math.sin(B.t * 0.9) * 0.008, 'YXZ');
  B.g.updateMatrixWorld(true);
  // Schatten und Gischtring liegen in der Ebene der Welle (Neigung des Wassers, ohne Kurvenneigung und Schaukeln)
  B.schatten.position.set(B.x + 0.15, mittel + 0.04, B.z); B.schatten.rotation.set(B.nick, B.yaw, B.roll, 'YXZ');
  B.ring.position.set(B.x, mittel + 0.06, B.z); B.ring.rotation.set(B.nick, B.yaw, B.roll, 'YXZ');
}
// Bordwand an der Laengsstelle vor (m, Heck -L/2 .. Bug +L/2): x links (seite -1) bzw. rechts (+1). oben: Bordkante (Draufsicht),
// sonst die Wasserlinie aus der Vermessung der Engine (Zeile auf Hoehe 0)
function rumpfWasserlinie(){
  const h = V.hull; if(!h) return RUMPF_OBEN.map(r => [r[0] * 0.8, r[1] * 0.8]);
  if(!h.wl){ const j = Math.round(-h.y0 / h.dh), T = [];
    for(let k = 0; k < HULL_NS; k++){ const n = (j * HULL_NS + k) * 2; T.push([h.lr[n], h.lr[n + 1]]); }
    h.wl = T; }
  return h.wl;
}
function bordwand(vor, seite, oben){
  const T = oben ? RUMPF_OBEN : rumpfWasserlinie();
  const N = T.length, f = klemme((vor / BOOT_L + 0.5) * N - 0.5, 0, N - 1), i = Math.min(N - 2, Math.floor(f)), t = f - i, j = seite < 0 ? 0 : 1;
  return T[i][j] + (T[i + 1][j] - T[i][j]) * t;
}
const _bp = new THREE.Vector3();
function bootPunkt(B, vor, seit, hoch){ return _bp.set(seit || 0, V.deckY + (hoch || 0), vor || 0).applyMatrix4(B.g.matrixWorld); }
// Liegt (x, z) im Umriss des Boots (Draufsicht, Bordkante + rand)?
function imBoot(B, x, z, rand){
  const dx = x - B.x - ox(B), dz = z - B.z - oz(B); if(dx * dx + dz * dz > (BOOT_L / 2 + rand + 1) * (BOOT_L / 2 + rand + 1)) return false;
  const s = Math.sin(B.yaw), c = Math.cos(B.yaw), lz = dx * s + dz * c, lx = dx * c - dz * s;
  if(Math.abs(lz) > BOOT_L / 2 + rand) return false;
  return lx > bordwand(lz, -1, true) - rand && lx < bordwand(lz, 1, true) + rand;
}

// ---- Boote an den Stegen (in jeder Insel, lokal) -----------------------------------------------------------------------------
FS.segelAus = null;                 // Zelle, deren Steg-Boot gerade unterwegs ist (man sitzt darin oder es liegt draussen)
const buildIslandVorher = buildIsland;
buildIsland = function(cx, cz){
  const g = buildIslandVorher.apply(this, arguments);
  const R = g && FS.stegRahmen(cx, cz);
  if(R){ const p = FS.stegLokal(R, SB.d, SB.q), B = neuesBoot(g, p.x, p.z, Math.atan2(R.rx, R.rz), false);
    B.zelle = cx + ',' + cz; B.R = R; g.userData.segelboot = B; }
  return g;
};
// geteilte Geometrien beim Abbau einer Insel nicht freigeben (wie inselwelt.js / hafen.js)
const sharedGeosVorher = sharedGeos;
sharedGeos = function(){ const s = sharedGeosVorher.apply(this, arguments); for(const g of V.geos) s.add(g); if(GEO.schatten){ s.add(GEO.schatten); s.add(GEO.ring); } return s; };
function stegBoote(){ const L = []; for(const [, isl] of islandCells){ const B = isl && isl.userData.segelboot; if(B && B.g.visible) L.push(B); } return L; }

// ---- Das Boot, in dem man sitzt bzw. das draussen liegt (in der Szene, Weltkoordinaten) ------------------------------------
const S = { frei: null, cam: null };
const segeltGerade = () => !!(eva && S.frei && eva.boat === S.frei.g);
FS.segelboot = { aktiv: segeltGerade, boot: () => S.frei, imBoot, SB, BOOT_L };
function freiWeg(){ if(!S.frei) return; weg(S.frei); S.frei = null; FS.segelAus = null; }
function alleBoote(){ const L = stegBoote(); if(S.frei && !segeltGerade()) L.push(S.frei); return L; }
function fremdesBoot(x, z, rand, selbst){ for(const B of stegBoote()) if(B !== selbst && imBoot(B, x, z, rand)) return B;
  const F = S.frei; if(F && F !== selbst && !segeltGerade() && imBoot(F, x, z, rand)) return F; return null; }

// Einsteigen: vom Steg (Steg-Boot) oder schwimmend (liegengelassenes Boot oder ein Boot am Steg)
function einsteigen(B){
  let F = S.frei;
  if(B !== F){
    freiWeg();
    const wx = B.x + ox(B), wz = B.z + oz(B);
    F = S.frei = neuesBoot(scene, wx, wz, B.yaw, true);
    F.nick = B.nick; F.roll = B.roll; lage(F, 0);
    F.heim = B.zelle || null; FS.segelAus = F.heim;
    B.g.visible = B.schatten.visible = B.ring.visible = false;   // an seinem Platz fehlt es, solange es unterwegs ist
  }
  F.v = 0;
  eva.boat = F.g; eva.boatVel = new THREE.Vector3(0, 0, 0); eva.boatThr = 0; state.throttle = 0;
  const s = sw(); s.aktiv = false; s.eintauchen = null;
  const f = fig(); f.kniet = false; f.aktion = null; if(f.obj){ f.obj.rotation.x = 0; f.obj.position.y = 0; }
  eva.yaw = F.yaw + Math.PI; eva.vy = 0; eva.onGround = true;
  if(typeof evaJumpFrom !== 'undefined') evaJumpFrom = null;
  evaOrbit = 0; evaPitch = 0; S.cam = null;
  figurImBoot();
  if(typeof flashFade === 'function') flashFade(0.4);
}
// Anlegen: wo darf man aussteigen? Bootsmitte hoechstens ANLEGEN_KANTE m von den Planken (seitlich oder vor dem Ende), nicht an der Rampe
function anlegeStelle(){
  const F = S.frei, s = FS.stegBei(F.x, F.z); if(!s) return null;
  const dq = Math.max(0, Math.abs(s.q) - STEG.B / 2), dd = Math.max(0, s.d - STEG.dEnde, (STEG.dRampe1 + 1) - s.d);
  if(Math.hypot(dq, dd) >= ANLEGEN_KANTE) return null;
  return { R: s.R, d: klemme(s.d, STEG.dRampe1 + 1, STEG.dEnde - 1), q: s.q >= 0 ? 1 : -1 };
}
function vonBord(){
  eva.boat = null; eva.boatVel = null; eva.boatThr = 0; state.throttle = 0;
  eva.vy = 0; eva.onGround = true; evaOrbit = 0; evaPitch = 0; S.cam = null;
  FS.leineFrei = true;                                         // nach einer langen Fahrt: EVA-Leine kurz um die Figur (hafen.js)
}
function anlegen(A){
  vonBord();
  freiWeg();                                                   // das Boot liegt wieder an seinem Steg (alle Steg-Boote sichtbar)
  const w = FS.stegLokal(A.R, A.d, A.q * (STEG.B / 2 - 0.7)), x = A.R.info.wx + w.x, z = A.R.info.wz + w.z;
  eva.yaw = Math.atan2(A.R.rx, A.R.rz);                        // Blick zum Strand
  eva.group.position.set(x, FS.stegY(A.d), z); eva.group.rotation.set(0, eva.yaw, 0);
  if(typeof flashFade === 'function') flashFade(0.4);
}
// Ins Wasser: an der Seite des Boots, wo offenes Wasser ist, von Deckhoehe hinein (fgr.js schwimmStart: faellt, Platsch, Ring)
function insWasser(){
  const F = S.frei;
  let ziel = null;
  for(const seite of [1, -1]){
    const wand = bordwand(V.platzJoshi, seite, true), p = bootPunkt(F, V.platzJoshi, wand + seite * 0.9, 0.2);
    if(isOpenWater(p.x, p.z) && !(FS.watGrund && FS.watGrund(p.x, p.z) !== null)){ ziel = p.clone(); break; }
  }
  if(!ziel) ziel = bootPunkt(F, V.platzJoshi, bordwand(V.platzJoshi, 1, true) + 0.9, 0.2).clone();
  vonBord();
  eva.group.rotation.set(0, eva.yaw, 0);
  eva.group.position.copy(ziel);
  if(FS.schwimmStart) FS.schwimmStart(ziel.x, ziel.z);
  else { const s = sw(); s.aktiv = true; eva.group.position.y = seaYAt(ziel.x, ziel.z) - 0.72; }
}
// Schwimmend: welches Boot ist zum Greifen nah? (Bordwand + GREIF, nicht tief getaucht)
function greifbar(){
  const p = eva.group.position; if(p.y < seaYAt(p.x, p.z) - 2.2) return null;
  let best = null, bd = Infinity;
  for(const B of alleBoote()){ if(!imBoot(B, p.x, p.z, GREIF)) continue; const d = Math.hypot(p.x - B.x - ox(B), p.z - B.z - oz(B)); if(d < bd){ bd = d; best = B; } }
  return best;
}
// Zu Fuss auf dem Steg neben dem Boot (volle Stegbreite, so lang wie das Boot + 0,5 m je Ende)
function amStegBoot(){
  const f = fig();
  if(!eva || eva.boat || eva.rover || eva.jet || sw().aktiv || (FS.sprung && FS.sprung.aktiv) || f.aktion) return null;
  const p = eva.group.position, s = FS.stegBei(p.x, p.z);
  if(!s || !FS.aufSteg(s, 0) || !FS.stegGilt(s) || Math.abs(s.d - SB.d) > BOOT_L / 2 + 0.5) return null;
  const isl = islandCells.get(s.R.cx + ',' + s.R.cz), B = isl && isl.userData.segelboot;
  return B && B.g.visible ? B : null;
}

// ---- Fahren (Geheimland steg.js updateFahrt) --------------------------------------------------------------------------------
// Nicht an Land, nicht in die Watzone, nicht in den Steg (isOpenWater), nicht in Pfaehle, Feuerwehrboot, U-Boot (FS.schwimmSperre)
// und andere Segelboote. Steckt es schon fest, darf es jede Fahrt, die nicht tiefer hineinfuehrt (nie verhaken).
const RUMPF_PKT = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.6, 0.8], [0.6, -0.8], [-0.6, 0.8], [-0.6, -0.8]];
const _pk = RUMPF_PKT.map(() => ({ x: 0, z: 0 })), _pk2 = RUMPF_PKT.map(() => ({ x: 0, z: 0 }));
function punkte(x, z, yaw, P){
  const fx = Math.sin(yaw), fz = Math.cos(yaw), L = BOOT_L / 2;
  RUMPF_PKT.forEach((r, i) => { const v = r[0] * L, q = r[1] * 1.0; P[i].x = x + fx * v + fz * q; P[i].z = z + fz * v - fx * q; });
  return P;
}
function punktFrei(x, z, selbst){ return isOpenWater(x, z) && !(FS.watGrund && FS.watGrund(x, z) !== null) && !fremdesBoot(x, z, 0.2, selbst); }
let sperreVorher = null;              // FS.schwimmSperre von flugspiel_neu.js (Pfaehle, Feuerwehrboot, U-Boot)
function besetzt(P, alt, selbst){
  let n = 0;
  P.forEach((p, i) => {
    if(!punktFrei(p.x, p.z, selbst)) n++;
    else if(alt && sperreVorher){ const a = alt[i], wy = seaYAt(a.x, a.z); if(sperreVorher({ x: a.x, y: wy + 0.2, z: a.z }, p.x, p.z)) n++; }
  });
  return n;
}
function bewegen(F, dt){
  const nx = F.x + Math.sin(F.yaw) * F.v * dt, nz = F.z + Math.cos(F.yaw) * F.v * dt;
  if(Math.abs(F.v) < 1e-4) return;
  const alt = punkte(F.x, F.z, F.yaw, _pk), nAlt = besetzt(alt, null, F), neu = punkte(nx, nz, F.yaw, _pk2), nNeu = besetzt(neu, alt, F);
  if(nNeu === 0 || (nAlt > 0 && nNeu <= nAlt)){ F.x = nx; F.z = nz; }
  else F.v *= 0.3;                                             // angestossen: fast stehen bleiben
}
function segelFahrt(dt, inp){
  const F = S.frei;
  const lenk = inp.yaw || 0, schub = klemme(state.throttle || 0, -0.2, 1);
  const soll = schub >= 0 ? schub * FAHRT_MAX : schub / 0.2 * FAHRT_RUECK;
  F.v += (soll - F.v) * Math.min(1, dt * (Math.abs(soll) > Math.abs(F.v) ? 0.7 : 1.2));   // traege anfahren, etwas schneller bremsen
  F.yaw -= lenk * DREH_MAX * Math.min(1, Math.abs(F.v) / 1.5 + 0.15) * Math.sign(F.v || 1) * dt;
  bewegen(F, dt);
  eva.yaw = F.yaw + Math.PI;                                   // Engine: Nase -Z
  if(!eva.boatVel) eva.boatVel = new THREE.Vector3();
  eva.boatVel.set(Math.sin(F.yaw) * F.v, 0, Math.cos(F.yaw) * F.v);   // fuer die Anzeige (km/h im Schubbalken)
  eva.boatThr = schub;
  eva.group.position.x = F.x; eva.group.position.z = F.z;      // Tempo der Engine (evaKmh); genau setzt es figurImBoot
  eva.vy = 0; eva.onGround = true;
}
const updateDinghyVorher = updateDinghy;
updateDinghy = function(dt, inp){
  if(segeltGerade()){ segelFahrt(dt || 0, inp || {}); return; }
  // Schlauchboot: nicht in ein Segelboot hineinfahren
  const b = eva && eva.boat, x0 = b ? b.position.x : 0, z0 = b ? b.position.z : 0;
  const r = updateDinghyVorher.apply(this, arguments);
  if(b && eva && eva.boat === b && locale === 'earth' && fremdesBoot(b.position.x, b.position.z, 1.4) && !fremdesBoot(x0, z0, 1.4)){
    b.position.x = x0; b.position.z = z0; if(eva.boatVel){ eva.boatVel.x = 0; eva.boatVel.z = 0; }
    eva.group.position.x = x0; eva.group.position.z = z0;
  }
  return r;
};
// Die Figur kniet im Heck (Joshis Platz im Geheimland), auf dem Bootsboden, Blick zum Bug, und schaukelt mit
const _qPi = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), _fp = new THREE.Vector3();
function figurImBoot(){
  const F = S.frei; if(!F || !eva) return;
  _fp.set(0, V.deckY + 0.05, V.platzJoshi).applyMatrix4(F.g.matrixWorld);
  eva.group.position.copy(_fp);
  eva.group.quaternion.copy(F.g.quaternion).multiply(_qPi);
  eva.vy = 0; eva.onGround = true;
}

// ---- Y ------------------------------------------------------------------------------------------------------------------------
const evaBoardYVorher = evaBoardY;
evaBoardY = function(){
  if(!eva || (FS.sprung && FS.sprung.aktiv) || locale !== 'earth') return evaBoardYVorher.apply(this, arguments);
  if(segeltGerade()){ const A = anlegeStelle(); if(A) anlegen(A); else insWasser(); return; }
  if(sw().aktiv){ const B = greifbar(); if(B){ const p = eva.group.position; einsteigen(B);
      if(typeof wasserRing === 'function'){ wasserRing(p.x, p.z, 0.8, 0.6); wasserTropfen(p.x, p.z, 0.8, 0.5, 6); } return; } }
  else { const B = amStegBoot(); if(B){ einsteigen(B); return; } }
  return evaBoardYVorher.apply(this, arguments);
};
// gelbes Y (flugspiel_neu.js updateY): im stehenden Boot (anlegen bzw. ins Wasser), schwimmend am Boot, auf dem Steg neben dem Boot
const _yz = new THREE.Vector3();
const yZusatzVorher = FS.yZusatz;
FS.yZusatz = function(){
  if(eva && locale === 'earth' && !(FS.sprung && FS.sprung.aktiv)){
    if(segeltGerade()){ const p = eva.group.position; return Math.abs(S.frei.v) < STEHT ? _yz.set(p.x, p.y + 2.4, p.z) : false; }
    if(sw().aktiv){ const B = greifbar(); if(B) return _yz.set(B.x + ox(B), B.g.position.y + 2.6, B.z + oz(B)); }
    else { const B = amStegBoot(); if(B) return _yz.set(B.x + ox(B), STEG.H + 2.4, B.z + oz(B)); }
  }
  return yZusatzVorher ? yZusatzVorher.apply(this, arguments) : null;
};
// Schwimmer: nicht durch ein Segelboot hindurch (nur nahe der Oberflaeche – tief getaucht geht es unter dem Kiel durch)
sperreVorher = FS.schwimmSperre || null;
FS.schwimmSperre = function(p, nx, nz){
  if(sperreVorher && sperreVorher.apply(this, arguments)) return true;
  if(locale !== 'earth' || p.y < seaYAt(p.x, p.z) - 2.2) return false;
  return !!fremdesBoot(nx, nz, 0.3) && !fremdesBoot(p.x, p.z, 0.3);
};

// ---- Motorgeraeusch und Ovalschatten der Engine: im Segelboot nicht ------------------------------------------------------------
const engineSoundVorher = updateEngineSound;
updateEngineSound = function(){ if(segeltGerade()){ if(typeof engineGain !== 'undefined' && engineGain) engineGain.gain.value = 0; return; } return engineSoundVorher.apply(this, arguments); };
const ovalVorher = updateOvalShadow;
updateOvalShadow = function(){ const r = ovalVorher.apply(this, arguments); if(segeltGerade() && typeof ovalShadow !== 'undefined') ovalShadow.visible = false; return r; };

// ---- Gischt an den Bordwaenden, Heckwelle, Fahrtwind (Geheimland segeln.js updateFahrtOptik / wasserspuren.js) ----------------
// Fahrtwind (Live-Befund 04.11.2026: "fast nicht zu sehen"): mehr Striche, deutlich kraeftiger, laenger und schon ab einem Viertel der Fahrt
const GISCHT_MAX = 160, WELLEN_MAX = 40, WIND_N = 26, WIND_OPAZ = 0.6, WIND_AB = 0.25, GISCHT_RAND = 0.35;
const FX = { g: [], w: [], gMat: null, wMat: null, wGeo: null, gT: 0, wT: 0, wind: null, windPos: null, windT: [] };
function fxBauen(){
  if(FX.gMat) return;
  FX.gMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.85, depthWrite: false });
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 8, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  FX.wMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 });
  FX.wGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  FX.windPos = new Float32Array(WIND_N * 6);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(FX.windPos, 3));
  FX.wind = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  FX.wind.frustumCulled = false; FX.wind.userData.deko = true; scene.add(FX.wind);
  for(let i = 0; i < WIND_N; i++) FX.windT.push({ x: 0, y: 0, z: 0, life: 0 });
}
function heckWelle(x, z, rich, k, groesse){
  let w = FX.w.find(q => !q.m.visible);
  if(!w){ if(FX.w.length >= WELLEN_MAX) return; w = { m: new THREE.Mesh(FX.wGeo, FX.wMat.clone()) }; w.m.renderOrder = 2; w.m.userData.deko = true; scene.add(w.m); FX.w.push(w); }
  w.m.position.set(x, seaYAt(x, z) + 0.06, z); w.m.rotation.y = rich; w.m.visible = true; w.t = 0; w.k = k; w.g = groesse;
}
const _gInv = new THREE.Matrix4(), _gL = new THREE.Vector3(), _gK = new THREE.Vector3(), _gV = new THREE.Vector3();
function fahrtOptik(dt){
  fxBauen();
  const erde = locale === 'earth';
  if(!erde){ for(const t of FX.g) t.m.visible = false; for(const w of FX.w) w.m.visible = false; FX.wind.material.opacity = 0; FX.wind.visible = false; return; }
  FX.wind.visible = true;
  const F = S.frei, an = segeltGerade(), v = an ? Math.abs(F.v) : 0, k = klemme(v / FAHRT_MAX, 0, 1);
  // Gischt: vorn an beiden Bordwaenden, aussen an der Bordkante, auf der Wasserlinie; seitlich hinaus, nach hinten und hoch
  FX.gT -= dt;
  if(an && v > 0.4 && FX.gT <= 0){
    FX.gT = 0.022 / (0.3 + k);                                 // bei voller Fahrt ~ 60 Spritzer pro Sekunde und Seite
    const fx = Math.sin(F.yaw), fz = Math.cos(F.yaw), vor = F.v >= 0 ? 1 : -1;
    for(const seite of [-1, 1]){
      let t = FX.g.find(q => !q.m.visible);
      if(!t){ if(FX.g.length >= GISCHT_MAX) break; t = { m: new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), FX.gMat), v: new THREE.Vector3() }; t.m.userData.deko = true; scene.add(t.m); FX.g.push(t); }
      const lz = (1.0 + Math.random() * 1.0) * vor, wand = bordwand(lz, seite, true);
      const p = _gV.copy(bootPunkt(F, lz, wand + seite * 0.12, -0.3));
      t.m.position.set(p.x, seaYAt(p.x, p.z) + 0.05, p.z); t.m.visible = true; t.t = 0; t.s = 0.6 + Math.random() * 1.0;
      const quer = (0.8 + Math.random() * 0.9) * (0.5 + k), hoch = 0.8 + Math.random() * 1.0 * (0.4 + k), zurueck = 0.4 + k * 0.8;
      t.v.set(fz * seite * quer - fx * zurueck * vor, hoch, -fx * seite * quer - fz * zurueck * vor);
    }
  }
  // Heckwelle: alle paar Zehntel eine helle Scheibe hinter dem Heck, die auseinanderlaeuft und vergeht
  FX.wT -= dt;
  if(an && v > 0.5 && FX.wT <= 0){
    FX.wT = 0.16 / (0.4 + k);
    const vor = F.v >= 0 ? 1 : -1, p = bootPunkt(F, -3.3 * vor, 0, -0.3);
    heckWelle(p.x, p.z, F.yaw + (vor < 0 ? Math.PI : 0), 0.3 + k * 0.6, 0.55);
  }
  // nie ueber dem Boot, nahe der Bordwand nicht hoeher als ihre Oberkante, und nicht auf der von der Kamera abgewandten Seite
  // (man saehe sie ueber den niedrigen Rand hinweg "im Boot") – alles in Bootskoordinaten
  const inv = F ? _gInv.copy(F.g.matrixWorld).invert() : null;
  if(inv) _gK.copy(camera.position).applyMatrix4(inv);
  for(const t of FX.g) if(t.m.visible){
    t.t += dt; t.v.y -= 9.81 * dt; t.m.position.addScaledVector(t.v, dt);
    t.m.scale.setScalar(t.s * Math.max(0.15, 1 - t.t * 1.4));
    if(t.t > 0.7 || t.m.position.y < seaYAt(t.m.position.x, t.m.position.z) - 0.2) t.m.visible = false;
    else if(inv){ _gL.copy(t.m.position).applyMatrix4(inv);
      const l = bordwand(_gL.z, -1, true), r = bordwand(_gL.z, 1, true);
      if(Math.abs(_gL.z) < 3.2 && (_gL.x > l - 0.05 && _gL.x < r + 0.05 || (_gL.x > l - 0.6 && _gL.x < r + 0.6 && _gL.y > GISCHT_RAND))) t.m.visible = false;
      else if(Math.abs(_gK.x) > 1.5 && Math.abs(_gL.z) < 3.2 && Math.sign(_gL.x) !== Math.sign(_gK.x)) t.m.visible = false; }
  }
  for(const w of FX.w) if(w.m.visible){
    w.t += dt; const a = w.t / 1.6, g = w.g || 1;
    w.m.scale.set((2.4 + a * 7 * (0.5 + w.k)) * g, 1, (1.6 + a * 3) * g);
    w.m.position.y = seaYAt(w.m.position.x, w.m.position.z) + 0.06;
    w.m.material.opacity = 0.6 * (0.4 + w.k) * (1 - a);
    if(a >= 1) w.m.visible = false;
  }
  // Fahrtwind: duenne Striche um die Kamera, die nach hinten ziehen – erst ab halber Fahrt, sanft ein- und ausblenden
  const st = an ? klemme((k - WIND_AB) / (1 - WIND_AB) * 1.6, 0, 1) : 0;
  FX.wind.material.opacity += (WIND_OPAZ * st - FX.wind.material.opacity) * Math.min(1, dt * 2);
  if(FX.wind.material.opacity < 0.005 || !F) return;
  const fx = Math.sin(F.yaw) * Math.sign(F.v || 1), fz = Math.cos(F.yaw) * Math.sign(F.v || 1), c = camera.position;
  FX.windT.forEach((w, i) => {
    w.life -= dt;
    if(w.life <= 0){ w.life = 0.5 + Math.random() * 0.5;
      const vor = 4 + Math.random() * 8, a = Math.random() * 6.28, r = 2 + Math.random() * 3;   // Ring um die Blickachse (Mitte frei)
      w.x = c.x + fx * vor + fz * Math.cos(a) * r; w.y = c.y - 0.8 + Math.sin(a) * r * 0.6; w.z = c.z + fz * vor - fx * Math.cos(a) * r; }
    const zu = (v * 2.5 + 2) * dt;
    w.x += F.v * Math.sin(F.yaw) * dt - fx * zu; w.z += F.v * Math.cos(F.yaw) * dt - fz * zu;
    const len = 1.2 + v * 0.3;
    FX.windPos.set([w.x, w.y, w.z, w.x + fx * len, w.y, w.z + fz * len], i * 6);
  });
  FX.wind.geometry.attributes.position.needsUpdate = true;
}

// ---- Kamera im Boot (Geheimland steg.js): genau hinter dem Heck, hoch genug, um ueber Figur und Segel hinweg aufs Meer zu sehen;
// LB/RB schwenken zur Seite (sideView der Engine), losgelassen gleitet sie zurueck -----------------------------------------------
const _ck = new THREE.Vector3(), _cz = new THREE.Vector3();
function segelKamera(dt){
  const F = S.frei, seite = typeof sideView !== 'undefined' && sideView ? sideView * Math.PI / 2 : 0;
  evaOrbit += (seite - evaOrbit) * Math.min(1, 4 * dt);
  const yaw = F.yaw + evaOrbit, b = F.g.position;
  _cz.set(b.x + Math.sin(yaw) * 3.0, b.y + 1.0, b.z + Math.cos(yaw) * 3.0);        // Blickpunkt: vorn im Boot
  _ck.set(b.x - Math.sin(yaw) * 7.8, b.y + 3.8, b.z - Math.cos(yaw) * 7.8);        // mittig hinter dem Heck
  _ck.y = Math.max(_ck.y, seaYAt(_ck.x, _ck.z) + 1.2);
  if(!S.cam || S.cam.distanceTo(_ck) > 40) S.cam = camera.position.clone();
  S.cam.lerp(_ck, Math.min(1, 3 * dt));
  camera.position.copy(S.cam); camera.up.set(0, 1, 0); camera.lookAt(_cz);
}

// ---- Jedes Bild ----------------------------------------------------------------------------------------------------------------
// welches Boot bekommt den Rumpfausschnitt im Meer (die Engine kann einen): das, in dem man sitzt (eva.boat, auch das Schlauchboot),
// sonst das naechste Segelboot in Kameranaehe
function rumpfAusschnitt(){
  if(eva && eva.boat){ setOpenHull(null); return; }
  let best = null, bd = 250;
  for(const B of alleBoote()){ const d = Math.hypot(camera.position.x - B.x - ox(B), camera.position.z - B.z - oz(B)); if(d < bd && B.g.userData.hull){ bd = d; best = B; } }
  setOpenHull(best ? best.g : null);
}
function aufraeumen(){
  const F = S.frei; if(!F) return;
  // die Engine hat das Boot entfernt (Modellwechsel, Reset: clearEva nimmt eva.boat aus der Szene) -> es liegt wieder am Steg
  if(!F.g.parent){ freiWeg(); return; }
  if(segeltGerade()) return;
  if(eva && eva.boat === F.g) return;
  const p = eva ? eva.group.position : state.pos;
  if(locale !== 'earth' || Math.hypot(p.x - F.x, p.z - F.z) > WEIT) freiWeg();
}
const camVorher = updateCamera;
updateCamera = function(){
  const dt = Math.min(0.1, dtCam || 0);
  aufraeumen();
  // Boote an den Stegen (nur in Sichtweite): schaukeln mit der Duenung; das gerade unterwegs ist, fehlt an seinem Platz
  const cp = camera.position;
  for(const [, isl] of islandCells){
    const B = isl && isl.userData.segelboot; if(!B) continue;
    const an = FS.segelAus !== B.zelle;
    if(B.g.visible !== an){ B.g.visible = an; B.schatten.visible = an; B.ring.visible = an; }
    if(an && Math.hypot(cp.x - B.x - ox(B), cp.z - B.z - oz(B)) < 1500) lage(B, dt);
  }
  const F = S.frei, segeln = segeltGerade();
  if(F){
    if(!segeln){ F.v *= Math.exp(-0.5 * dt); if(Math.abs(F.v) < 0.02) F.v = 0; bewegen(F, dt); }   // liegengelassen: treibt aus
    lage(F, dt);
    MAT.ringFahrt.opacity = klemme(0.7 + Math.sin(F.t * 2.3) * 0.15 + Math.min(0.3, Math.abs(F.v) * 0.1), 0, 1);   // in Fahrt mehr Gischt
  }
  if(segeln) figurImBoot();
  // Abschnitt 18 (flugspiel_neu.js) macht Gischt fuer eva.boat in Schlauchbootgroesse – beim Segelboot uebernimmt das fahrtOptik
  const bv = segeln ? eva.boatVel : null;
  if(segeln) eva.boatVel = null;
  let r;
  try { r = camVorher.apply(this, arguments); }
  finally { if(segeln && eva) eva.boatVel = bv; }
  if(segeln && eva && eva.boat === F.g){ segelKamera(dt); figurImBoot(); }
  if(locale === 'earth' || FX.gMat) fahrtOptik(dt);
  rumpfAusschnitt();
  return r;
};
})();
