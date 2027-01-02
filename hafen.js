// Flugspiel – Hafen mit Container-Kran und Frachtschiff auf den drei Wolkenkratzer-Inseln (Wunsch 03.11.2026: "Die drei Wolkenkratzer-
// Inseln sollen den Hafen aus dem SFG-Spiel mit dem Kran bekommen. Das juengste Kind moechte gerne mal ein Frachtschiff fahren.").
// Laedt nach zug.js und hafen_glb.js (Modelle aus Spiel_SFG: "Cargo Ship 06" by gogiart, CC-BY-4.0 · "Container" by H.A.K Niazi,
// CC-BY-4.0 · "building crane low poly" by Mostafa Hamed).
//
// 1. Hafen: Kai aus Beton (Oberkante KAI_Y), von der Wiese ueber den Strand ins Wasser, 160 m lang an der Kueste; innen eine Rampe von der
//    Wiese hinauf. Lage je Stadt gerechnet (platzRechnen): weg von Steg, Landebahn-Schneise (|x| < 72), Vorfeld, Leuchtturm, Gleis und
//    Bruecken. Tuerme, Baeume und Laternen auf dem Kai fallen weg. Darauf der Kran, 4 Container wie in SFG, laengsseits das Schiff (96 m).
//    Grenzen: Kai, Kranfuss, Container, Schiffsrumpf (hitsBuilding); auf dem Kai kann man laufen (evaSolid, evaFootY).
// 2. Kran-Minispiel wie in SFG (Etappe 4): Y am Kranfuss. Linker Stick / Pfeile <-> = Ausleger drehen (5 Grad je Druck), LT/RT bzw. Q/E =
//    Laufkatze (ein Marker je Druck), rechter Stick / W,S = Haken, B = anhaengen / loesen, P (D-Pad links) = Ladeplan, Y = aussteigen.
//    Pendel wie in SFG, ohne Wind (31.12.2026), Anhaken von selbst, sobald der Haken nah genug ist (B = loslassen); fuer kleine Kinder: keine Zeit, keine Fehler – daneben abgesetzt heisst nur, der
//    Container steht wieder an seinem Platz am Kai. Alle 4 im Schiff: Daumen hoch, dann Y an der Gangway.
// 3. Frachtschiff fahren: rechter Stick / W,S = Schub (vor, langsam zurueck), linker Stick / A,D bzw. Pfeile = Ruder, A / Leertaste = Bremse,
//    B = Horn. Hoechstens 18 m/s, dreht langsam. Kein Land, Strand, keine Bauwerke (stoppt und laesst sich wieder freifahren). Anzeige unten:
//    Fahrt, Schub, Ziel mit Pfeil und Entfernung (naechste Stadt in der Reihe 4 -> 15 -> 9 -> 4, naechste Kopie in der Welt).
// 4. Ankunft: naeher als 150 m am freien Liegeplatz und langsamer als 2 m/s – Y legt an, die Container stehen am Kai, Daumen hoch. Dort
//    kann man wieder mit dem Kran laden und weiterfahren.
// Zustand je Stadt (ST): c[i] je Container -2 = nicht da, -1 = am Kai, 0..3 = in Luecke; schiff 'da' (leeres Schiff, Kran), 'voll' (volles
// Schiff, Modell mit Containern aus hafen_voll_glb.js: Y an der Gangway und losfahren) oder 'weg' (Liegeplatz frei).
// 5. (Wunsch 03.11.2026) Volles Schiff: Y an der Gangway, ohne Kran. Beim Ablegen macht das Schiff am Ziel den Liegeplatz frei; bei der
//    Ankunft liegt es dann am Start (Tausch). Angelegt wird immer ausgeladen: die Container stehen am Kai, das Schiff ist leer (Kran).
//    Anfang: Insel 4 leeres Schiff + Container (Kran), Insel 15 volles Schiff, Insel 9 freier Liegeplatz mit Containern am Kai.
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS || !FS.archipel || !FS.inselwelt){ console.warn('hafen.js: FS_NEU fehlt'); return; }
const A = FS.archipel, KACHEL = A.KACHEL, TK = KACHEL * CELL;
const BEACH_F = typeof BEACH_FACTOR !== 'undefined' ? BEACH_FACTOR : 1.12;
const STAEDTE = A.ARCHIPEL.filter(e => e.stadt).map(e => e.nr);
const REIHE = [4, 15, 9].filter(n => STAEDTE.includes(n)).length === STAEDTE.length ? [4, 15, 9] : STAEDTE.slice();
const naechsteStadt = (nr) => REIHE[(REIHE.indexOf(nr) + 1) % REIHE.length];

// ---- Hafen-Layout (aus SFG etappe4.js). Ursprung = Kranturm, +x = zum Schiff (aus der Insel hinaus), z = laengs der Kueste. ---------
// Hoehen absolut ueber dem Meeresspiegel wie in SFG (Kai 2,5 m, Laderaum 7 m).
const KAI_X = 14.5;               // Kaikante (SFG 12: dort ragten die Lager-Container ueber die Kante)
const KAI_Y = ISLAND_Y + 2.2;     // Kaihoehe (2,5 m wie SFG)
const KAI_IN = -70, RAMPE_IN = -82, KAI_L = 160, KAI_GRUND = -10;   // Kai bis x -70, Rampe bis -82 hinunter auf die Wiese
// TIEFER (Live-Wunsch 04.11.2026, Bild: Schraube und Ruder ragten aus dem Wasser): Modell, Laderaumboden und Gangway gemeinsam tiefer,
// damit Container und Kran stimmen. Gemessen (C:/tmp/fz/schiff_heck.py): Schraube 2..6 m, Ruderoeffnung bis 7 m ueber dem Kiel – die
// Wasserlinie liegt jetzt 8 m ueber dem Kiel (Kiel bei SCHIFF_Y = -8), so bleibt das Heck auch auf der Welle unter Wasser.
const TIEFER = 4.8;
const DECK_Y = 7 - TIEFER;         // Boden des Laderaums
const SCHIFF_X = 31, SCHIFF_Y = -3.2 - TIEFER, SCHIFF_L = 96;   // Schiffsmitte, Lage im Wasser, Laenge
const RUMPF = { x0: 18, x1: 44, z: 48, h: 29 };       // Rumpf fuer Grenzen (Modell gemessen: 26,2 m breit, Aufbau hinten bis 28,6 m)
const GANG_Z = 30;                // Gangway (Einstieg ins Schiff) am Kai
const BUCHT = 6.4, REIHE_ABST = 2.6;
const CONT = { l: 6.1, b: 2.44, h: 2.6 };
const TURM_Y = 34, KATZE_MAX = 46;
const SEIL_MIN = 6, SEIL_MAX = 40, SEIL_V = (SEIL_MAX - SEIL_MIN) / 10;
const W_STUFE = 5;
const DREH_MAX_GRAD = 35;         // SFG 30 (Luecke 3 nur mit Windtrick) – hier direkt erreichbar
const DREH_MAX = DREH_MAX_GRAD * Math.PI / 180;
const MARKER_R = [11, 24, 30.25, 36.5, 42.75];
const M_MAX = MARKER_R.length - 1;
const rVon = m => MARKER_R[Math.max(0, Math.min(M_MAX, m))];
function rasterPunkt(grad, marker){ const a = grad * Math.PI / 180, r = rVon(marker); return { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
const DREH_V = 0.18, KATZE_V = 2.2;
const LUECKE_TOL = 3.5;           // so nah (waagerecht) an der Lueckenmitte rutscht der Container hinein (31.12.2026: 2,4 -> 3,5, der naechsten Luecke)
const GREIF_R = 3, GREIF_HOCH = 5;  // Anhaken von selbst: so nah waagerecht, hoechstens so hoch ueber dem Container (vorher 2,5 / 4 und B)
const LUECKEN = [
  Object.assign({ n: 1, grad: 0,   m: 2 }, rasterPunkt(0, 2)),
  Object.assign({ n: 2, grad: 0,   m: 3 }, rasterPunkt(0, 3)),
  Object.assign({ n: 3, grad: 25,  m: 3 }, rasterPunkt(25, 3)),     // 31.12.2026: vorher 35 / 2 (am Anschlag, ohne Wind kaum zu treffen), jetzt gespiegelt zu 4
  Object.assign({ n: 4, grad: -25, m: 3 }, rasterPunkt(-25, 3)),
];
const STAPEL = [ [-20, 0], [-10, 0], [10, 0], [20, 0] ].map(([g, m]) => Object.assign({ grad: g, m }, rasterPunkt(g, m)));
const LADUNG_FARBEN = [0xd94f2b, 0x1f7fbf, 0x2e9e4a, 0xe0a020];
const FARBEN = [0xb8412c, 0x2f5f9e, 0x3c7d3a, 0xc98a1b, 0x777777, 0x8a2f6b];
const SEIL_GREIFEN = 31, SEIL_UEBER_LADUNG = 24, SEIL_IN_LUECKE = 26.5;

const imSchiff = (x, z) => x > RUMPF.x0 && x < RUMPF.x1 && Math.abs(z) < RUMPF.z;
const rampeY = (x) => ISLAND_Y + (KAI_Y - ISLAND_Y) * Math.max(0, Math.min(1, (x - RAMPE_IN) / (KAI_IN - RAMPE_IN)));
const rechteckAbst = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

// Ladung im Laderaum: alle Rasterpunkte, deren Container ganz im Laderaum liegt (wie SFG ladungsPunkte), ohne die 4 Luecken
const PLAETZE = (function(){
  const out = []; let n = 0;
  for(let m = 1; m <= M_MAX; m++) for(let g = -45; g <= 45; g += W_STUFE){
    const a = g * Math.PI / 180, r = rVon(m), x = Math.cos(a) * r, z = Math.sin(a) * r;
    const ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux;
    const ok = [[1,1],[1,-1],[-1,1],[-1,-1]].every(([s, t]) => {
      const ex = x + ux * s * CONT.l / 2 + vx * t * CONT.b / 2, ez = z + uz * s * CONT.l / 2 + vz * t * CONT.b / 2;
      return ex > 20.5 && ex < 41.5 && Math.abs(ez) < 24;
    });
    if(!ok || (m === 1 && g !== 0)) continue;
    if(LUECKEN.some(l => l.grad === g && l.m === m)) continue;
    out.push({ x, z, y: DECK_Y + CONT.h / 2, grad: g, m, farbe: (n * 5 + m) % FARBEN.length }); n++;
  }
  return out;
})();

// ============================================================================================================================
// Geteilte Geometrien und Materialien (beim Inselabbau behalten: sharedGeos)
// ============================================================================================================================
const GETEILT = new Set();
const geteilt = (g) => { GETEILT.add(g); return g; };
const sharedGeosHafen = sharedGeos;
sharedGeos = function(){ const s = sharedGeosHafen.apply(this, arguments); for(const g of GETEILT) s.add(g); return s; };
const KAI_GEO = geteilt(new THREE.BoxGeometry(KAI_X - KAI_IN, KAI_Y - KAI_GRUND, KAI_L, 8, 1, 16));
const RAMPE_LANG = Math.hypot(KAI_IN - RAMPE_IN, KAI_Y - ISLAND_Y), RAMPE_W = Math.atan2(KAI_Y - ISLAND_Y, KAI_IN - RAMPE_IN);
const RAMPE_GEO = geteilt(new THREE.BoxGeometry(RAMPE_LANG, 1, KAI_L, 2, 1, 16));
const KANTE_GEO = geteilt(new THREE.BoxGeometry(0.6, 0.12, KAI_L, 1, 1, 16));
const POLLER_GEO = geteilt(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 8));
const GANG_GEO = geteilt(new THREE.BoxGeometry(1, 0.25, 1.6));
const SEIL_GEO = geteilt(new THREE.CylinderGeometry(0.06, 0.06, 1, 6));
const HAKEN_GEO = geteilt(new THREE.BoxGeometry(1.2, 0.5, 1.2));
const KATZE_GEO = geteilt(new THREE.BoxGeometry(2.4, 1.4, 2.4));
const CONT_BOX = geteilt(new THREE.BoxGeometry(CONT.b, CONT.h, CONT.l));
const RUMPF_BOX = geteilt(new THREE.BoxGeometry(RUMPF.x1 - RUMPF.x0, 9, SCHIFF_L - 6));
const MAT = {
  beton: new THREE.MeshLambertMaterial({ color: 0x8a857e }),
  kante: new THREE.MeshLambertMaterial({ color: 0xf2c200 }),
  poller: new THREE.MeshLambertMaterial({ color: 0x2b2b2b }),
  gang: new THREE.MeshLambertMaterial({ color: 0xb9bec4 }),
  seil: new THREE.MeshBasicMaterial({ color: 0x222222 }),
  gelb: new THREE.MeshLambertMaterial({ color: 0xf2c200 }),
  rumpf: new THREE.MeshLambertMaterial({ color: 0x8b2e2e }),
};
const _farbMat = new Map();
function matFarbe(farbe){
  const k = (vorlage.contMat ? 'm' : 'b') + farbe;
  if(!_farbMat.has(k)){
    let m;
    if(vorlage.contMat){ m = vorlage.contMat.clone(); m.color = new THREE.Color(farbe); }
    else m = new THREE.MeshLambertMaterial({ color: farbe });
    _farbMat.set(k, m);
  }
  return _farbMat.get(k);
}
const contGeo = () => vorlage.contGeo || CONT_BOX;

// ============================================================================================================================
// Modelle (hafen_glb.js) – fehlen sie (oder laden sie noch), gibt es Ersatz: Kisten als Container, ein Kasten als Rumpf, kein Kranmodell
// ============================================================================================================================
const vorlage = { schiff: null, voll: null, kran: null, contGeo: null, contMat: null };
function ladeGlb(daten, fertig){
  if(!daten || !THREE.GLTFLoader || typeof atob !== 'function') return;
  const bin = atob(daten.split(',')[1]), bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (g) => { try { fertig(g); modelleUeberall(); } catch(e){ console.warn('Hafen-Modell', e); } }, (e) => console.warn('Hafen-Modell', e));
}
// auf Laenge l (groesste waagerechte Ausdehnung), Unterkante auf 0, mittig (SFG normiere)
function normiere(obj, l){
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj), s = new THREE.Vector3(); b.getSize(s);
  obj.scale.multiplyScalar(l / Math.max(s.x, s.z));
  obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj), c = new THREE.Vector3(); b2.getCenter(c);
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b2.min.y;
  const w = new THREE.Group(); w.add(obj); return w;
}
const geoMerken = (o) => o.traverse(m => { if(m.isMesh){ m.castShadow = true; if(m.geometry) GETEILT.add(m.geometry); } });
// (aufgerufen am Dateiende: parse kann sofort fertig sein, dann muss alles andere schon stehen)
function modelleLaden(){
// Schiff: gemessen liegt die Laenge im Modell auf x, der Aufbau (Bruecke) bei +x, der spitze Bug bei -x (C:/tmp/fz/hafen/bug.js).
// Im Hafen um 90 Grad gedreht: Bug zeigt nach +z.
ladeGlb(window.HAFEN_SCHIFF_GLB, (g) => { const s = normiere(g.scene, SCHIFF_L); geoMerken(s); vorlage.schiff = s; });
// volles Schiff: dasselbe Modell mit Containern (gleiche Box -3,78..4,01 x -1,05..1,53, also gleiche Lage, Wasserlinie und Bug)
ladeGlb(window.HAFEN_SCHIFF_VOLL_GLB, (g) => { const s = normiere(g.scene, SCHIFF_L); geoMerken(s); vorlage.voll = s; });
// Container: eine Kiste (12 Dreiecke, Textur). Geometrie einmal fertig gerechnet (Laenge auf z, Mitte im Ursprung) – geteilt fuer alle
ladeGlb(window.HAFEN_CONTAINER_GLB, (g) => {
  const o = g.scene; o.updateMatrixWorld(true);
  let mesh = null; o.traverse(m => { if(m.isMesh && !mesh) mesh = m; });
  if(!mesh) return;
  const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
  geo.computeBoundingBox(); let s = new THREE.Vector3(); geo.boundingBox.getSize(s);
  if(s.x > s.z){ geo.rotateY(Math.PI / 2); geo.computeBoundingBox(); geo.boundingBox.getSize(s); }
  const k = CONT.l / Math.max(s.x, s.y, s.z); geo.scale(k, k, k);
  geo.computeBoundingBox(); const c = new THREE.Vector3(); geo.boundingBox.getCenter(c); geo.translate(-c.x, -c.y, -c.z);
  geo.computeBoundingSphere(); geo.computeVertexNormals && !geo.attributes.normal && geo.computeVertexNormals();
  vorlage.contGeo = geteilt(geo);
  vorlage.contMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
});
// Kran: wie SFG baueKran – Massstab ueber die Hoehe der Laufkatze (Cube) = TURM_Y, Drehpunkt Null_1 im Ursprung, Ausleger nach +x
ladeGlb(window.HAFEN_KRAN_GLB, (g) => {
  const o = g.scene; o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o), katze0 = o.getObjectByName('Cube'), kw = new THREE.Vector3();
  if(!katze0 || !o.getObjectByName('Null_1')) return;
  katze0.getWorldPosition(kw);
  o.scale.multiplyScalar(TURM_Y / (kw.y - b.min.y)); o.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(o); o.position.y -= b2.min.y; o.updateMatrixWorld(true);
  const dw = new THREE.Vector3(); o.getObjectByName('Null_1').getWorldPosition(dw); o.position.x -= dw.x; o.position.z -= dw.z;
  const haken = o.getObjectByName('Sweep_3'); if(haken) haken.visible = false;
  katze0.visible = false;                                    // eigene Laufkatze, genau am Seil
  const kran = new THREE.Group(); kran.add(o);
  const arm = o.getObjectByName('Cube_6') || o.getObjectByName('Sweep_2');
  if(arm){ kran.updateMatrixWorld(true); const ba = new THREE.Box3().setFromObject(arm), ca = new THREE.Vector3(); ba.getCenter(ca);
    if(ca.x < 0) o.rotation.y += Math.PI; kran.updateMatrixWorld(true);
    o.getObjectByName('Null_1').getWorldPosition(dw); o.position.x -= dw.x; o.position.z -= dw.z; kran.updateMatrixWorld(true); }
  // Ausleger verlaengern (Live-Befund 31.12.2026: "in der letzten Position schwebt die Laufkatze in der Luft" – das Modell endet bei 32 m,
  // der letzte Marker liegt bei 42,75 m): Arm (Cube_6) und Abspannseile (Sweep_2) vorn auf AUSLEGER_X strecken, Gegenausleger bleibt
  kran.updateMatrixWorld(true);
  const AUSLEGER_X = rVon(M_MAX) + 2.5, v = new THREE.Vector3();
  for(const nm of ['Cube_6', 'Sweep_2']){ const ob = o.getObjectByName(nm); if(!ob) continue;
    ob.traverse(m => { if(!m.isMesh || !m.geometry) return;
      const bb = new THREE.Box3().setFromObject(m); if(bb.max.x < 5 || bb.max.x >= AUSLEGER_X) return;
      const f = AUSLEGER_X / bb.max.x, M = m.matrixWorld, Mi = M.clone().invert(), pos = m.geometry.attributes.position;
      for(let i = 0; i < pos.count; i++){ v.fromBufferAttribute(pos, i).applyMatrix4(M); if(v.x <= 0) continue; v.x *= f; v.applyMatrix4(Mi); pos.setXYZ(i, v.x, v.y, v.z); }
      pos.needsUpdate = true; m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }); }
  geoMerken(kran); vorlage.kran = kran;
});
}

// ============================================================================================================================
// Lage des Hafens je Stadt (lokal zur Inselmitte). Gerechnet einmal je Kachelzelle (in jeder Weltkopie gleich).
// ============================================================================================================================
const platzCache = new Map();                                // Kachelzelle -> P | null
const kKey = (cx, cz) => A.kachel(cx) + ',' + A.kachel(cz);
const umlauf = (d) => d - Math.round(d / TK) * TK;
function bahnPunkte(info, R){
  const out = [], B = FS.bahn; if(!B) return out;
  const nimm = (p, y, typ) => { const dx = umlauf(p.x - info.wx), dz = umlauf(p.z - info.wz); if(Math.abs(dx) < R + 320 && Math.abs(dz) < R + 320) out.push({ x: dx, z: dz, y, typ }); };
  const linien = [...Object.values(B.LINIEN || {}), ...((B.EXPRESS_TEILE || []).map(T => T.P))];
  for(const L of linien) if(Array.isArray(L)) for(const p of L){ if(p.typ === 'erde' || p.typ === 'glas') continue; nimm(p, p.y, p.typ); }
  for(const b of B.BAHNHOF || []) for(let s = -b.lang / 2; s <= b.lang / 2; s += 10) for(const q of [-6, 6])
    nimm({ x: b.x + b.ux * s - b.uz * q, z: b.z + b.uz * s + b.ux * q }, ISLAND_Y + 1, 'steig');
  return out;
}
function platzRechnen(cx, cz, e, list){
  const key = kKey(cx, cz);
  if(platzCache.has(key)) return platzCache.get(key);
  const info = islandInfo(cx, cz); if(!info){ platzCache.set(key, null); return null; }
  const R = info.radius, r0 = R * BEACH_F + 2 - KAI_X;      // Kaikante 2 m hinter dem Sandrand (dort ist es Wasser)
  const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
  const pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz), see = FS.inselwelt.seeVon ? FS.inselwelt.seeVon(cx, cz) : null;
  const hb = typeof harborLocal === 'function' ? harborLocal(cx, cz) : null;
  const bauten = (list || []).filter(b => b.dorf);           // Terminal, Tower, Leuchtturm
  const bahn = bahnPunkte(info, R);
  let best = null;
  for(let k = 0; k < 144; k++){
    const a = k * Math.PI * 2 / 144, ca = Math.cos(a), sa = Math.sin(a);
    const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW)); if(Math.abs(dw) < 0.6) continue;     // Steg, Boote, Engine-Hafen
    const P = { a, ca, sa, cx: ca * r0, cz: sa * r0, r0 };
    const lok = (hx, hz) => ({ x: P.cx + hx * ca - hz * sa, z: P.cz + hx * sa + hz * ca });
    // Landebahn-Schneise: Kai samt Rampe, Liegeplatz und Ausfahrt ganz ausserhalb |x| < 72
    let ok = true;
    for(const [x0, x1, z0, z1] of [[RAMPE_IN, KAI_X, -KAI_L / 2, KAI_L / 2], [16, 60, -150, 150]]){
      let mn = Infinity, mx = -Infinity;
      for(const [hx, hz] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]){ const p = lok(hx, hz); mn = Math.min(mn, p.x); mx = Math.max(mx, p.x); }
      if(mx > -72 && mn < 72){ ok = false; break; }
    }
    if(!ok) continue;
    // Kai-Flaeche abtasten
    for(let hx = RAMPE_IN; hx <= KAI_X + 0.01 && ok; hx += (KAI_X - RAMPE_IN) / 12) for(let hz = -KAI_L / 2; hz <= KAI_L / 2 && ok; hz += 10){
      const p = lok(hx, hz);
      if(pk && p.x > pk.xa - 10 && p.x < pk.xb + 10 && p.z > pk.za - 10 && p.z < pk.zb + 10) ok = false;
      else if(rl && Math.hypot(p.x - rl.x, p.z - rl.z) < PAD_R + 14) ok = false;
      else if(see && Math.hypot(p.x - see.x, p.z - see.z) < see.r + 10) ok = false;
      else if(bauten.some(b => Math.abs(p.x - b.x) < (b.hwS || b.hw || 8) + 8 && Math.abs(p.z - b.z) < (b.hwS || b.hw || 8) + 8)) ok = false;
      else if(FS.aufGleis && FS.aufGleis(info.wx + p.x, info.wz + p.z, 8)) ok = false;
    }
    if(!ok) continue;
    if(hb){ const dx = hb.x - P.cx, dz = hb.z - P.cz; if(rechteckAbst(dx * ca + dz * sa, -dx * sa + dz * ca, RAMPE_IN, KAI_X, -KAI_L / 2, KAI_L / 2) < 40) continue; }
    // Gleis, Bahnsteige, Bruecken: Kai (12 m), Kranausleger (Kreis 52 m, Bruecken unter 55 m), Liegeplatz und Ausfahrt (25 m, unter 40 m)
    let score = 400;
    for(const q of bahn){
      const dx = q.x - P.cx, dz = q.z - P.cz, hx = dx * ca + dz * sa, hz = -dx * sa + dz * ca;
      if(q.y < 70 && rechteckAbst(hx, hz, RAMPE_IN, KAI_X, -KAI_L / 2, KAI_L / 2) < 12){ ok = false; break; }
      if(q.y < 55 && Math.hypot(hx, hz) < 52){ ok = false; break; }
      if(q.y < 40 && rechteckAbst(hx, hz, 16, 60, -150, 150) < 25){ ok = false; break; }
      if(q.y < 70) score = Math.min(score, rechteckAbst(hx, hz, 16, 46, -60, 60));
    }
    if(!ok) continue;
    P.score = score;
    if(!best || score > best.score + 1e-6) best = P;
  }
  if(!best) console.warn('Hafen: kein Platz auf Insel', e && e.nr);
  platzCache.set(key, best);
  return best;
}
const platzVon = (cx, cz) => platzCache.get(kKey(cx, cz)) || null;
// lokal (Insel) <-> Hafen
const inHafen = (P, lx, lz) => { const dx = lx - P.cx, dz = lz - P.cz; return { x: dx * P.ca + dz * P.sa, z: -dx * P.sa + dz * P.ca }; };
function aufKaiFlaeche(P, lx, lz, rand){ const h = inHafen(P, lx, lz); return h.x > RAMPE_IN - rand && h.x < KAI_X + rand && Math.abs(h.z) < KAI_L / 2 + rand; }

// Bauwerksliste: Tuerme auf dem Kai weg (Turm-Halbbreite bis 12 m plus Rand)
const ibHafen = islandBuildings;
islandBuildings = function(cx, cz){
  const key = cx + ',' + cz;
  if(_bldgCache.has(key)) return _bldgCache.get(key);
  const list = ibHafen.apply(this, arguments);
  const e = list && locale === 'earth' && A.inselAn(cx, cz);
  if(e && e.stadt){
    const P = platzRechnen(cx, cz, e, list);
    if(P) for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type === 'tower' && aufKaiFlaeche(P, b.x, b.z, 15)) list.splice(i, 1); }
  }
  return list;
};
// Baeume und Laternen auf dem Kai weg (ihre Listen sind gecacht; einmal je Liste)
function aufraeumen(cx, cz, P){
  const B = FS.inselBaeume && FS.inselBaeume(cx, cz);
  if(B && !B._hafen){ for(let i = B.length - 1; i >= 0; i--) if(aufKaiFlaeche(P, B[i].x, B[i].z, 5)) B.splice(i, 1); B._hafen = true; }
  const L = FS.inselwelt.inselLaternen && FS.inselwelt.inselLaternen(cx, cz);
  if(L && !L._hafen){ for(let i = L.length - 1; i >= 0; i--) if(aufKaiFlaeche(P, L[i].x, L[i].z, 2)) L.splice(i, 1); L._hafen = true; }
}

// Die drei Haefen in Kachel-0-Weltkoordinaten (Kranturm), fuer schnelle Abfragen ueberall in der Welt
let HAEFEN = null, haefenBau = false;
function haefen(){
  if(HAEFEN) return HAEFEN;
  if(haefenBau) return [];
  haefenBau = true;
  try {
    const l = [];
    for(const e of A.ARCHIPEL){
      if(!e.stadt) continue;
      const [kx, kz] = e.zelle, info = islandInfo(kx, kz); if(!info) continue;
      const list = islandBuildings(kx, kz);
      let P = platzVon(kx, kz);
      if(!P && !platzCache.has(kKey(kx, kz))) P = platzRechnen(kx, kz, e, list);
      if(P) l.push({ nr: e.nr, e, kx, kz, P, T0x: info.wx + P.cx, T0z: info.wz + P.cz });
    }
    HAEFEN = l;
  } finally { haefenBau = false; }
  return HAEFEN;
}
// Hafen an (x, z) in der Welt (naechste Kopie) innerhalb rad m um den Kranturm: Hafenkoordinaten hx, hz und die Zelle der Kopie
function hafenBei(x, z, rad){
  const L = haefen();
  for(const H of L){
    const ki = Math.round((x - H.T0x) / TK), kj = Math.round((z - H.T0z) / TK);
    const dx = x - H.T0x - ki * TK, dz = z - H.T0z - kj * TK;
    if(Math.abs(dx) > rad || Math.abs(dz) > rad) continue;
    return { H, nr: H.nr, P: H.P, cx: H.kx + KACHEL * ki, cz: H.kz + KACHEL * kj, ox: H.T0x + ki * TK, oz: H.T0z + kj * TK,
             hx: dx * H.P.ca + dz * H.P.sa, hz: -dx * H.P.sa + dz * H.P.ca };
  }
  return null;
}
// Hafenkoordinaten -> Welt (fuer eine Kopie mit Kranturm ox, oz)
// Ringe (ringe.js): Kranfuss, solange es zu laden gibt (amKran: Rechteck hx -4..8, hz -6..6 plus 6 m), Gangway, solange ein Schiff liegt (5 m)
function ringZonen(px, pz){
  const K = hafenBei(px, pz, 300); if(!K) return [];
  const Z = [], yaw = Math.atan2(-K.P.sa, K.P.ca);
  if(kranMoeglich(K.nr)){ const p = welt(K, 2, 0); Z.push({ art: 'kran', x: p.x, z: p.z, y: KAI_Y, hx: 12, hz: 12, yaw }); }
  if(schiffDa(K.nr)){ const p = welt(K, KAI_X - 2.5, GANG_Z); Z.push({ art: 'schiff', x: p.x, z: p.z, y: KAI_Y, r: 5 }); }
  return Z;
}
const welt = (K, hx, hz) => ({ x: K.ox + hx * K.P.ca - hz * K.P.sa, z: K.oz + hx * K.P.sa + hz * K.P.ca });
// naechste Kopie des Hafens nr zu (x, z)
function kopieNah(nr, x, z){
  const H = haefen().find(h => h.nr === nr); if(!H) return null;
  const ki = Math.round((x - H.T0x) / TK), kj = Math.round((z - H.T0z) / TK);
  return { H, nr, P: H.P, cx: H.kx + KACHEL * ki, cz: H.kz + KACHEL * kj, ox: H.T0x + ki * TK, oz: H.T0z + kj * TK };
}

// ============================================================================================================================
// Zustand je Stadt
// ============================================================================================================================
const ST = {};
for(const nr of STAEDTE) ST[nr] = { c: [-1, -1, -1, -1], schiff: 'da' };
if(ST[15]){ ST[15].schiff = 'voll'; ST[15].c = [-2, -2, -2, -2]; }
// (bis 04.11.2026 startete Insel 9 ohne Schiff – Live-Befund: man landet am Hafen und es liegt keins da. Seit Laden und Fahren unabhaengig
// sind, liegt ueberall eins; bei einer Fahrt macht das Ziel seinen Liegeplatz frei, sein Schiff liegt danach am Start: schiffEinsteigen/anlegen)
// mit Y an der Gangway abfahren: mit dem Kran beladen oder volles Schiff
const beladen = (nr) => !!ST[nr] && ((ST[nr].schiff === 'da' && ST[nr].c.every(c => c >= 0)) || ST[nr].schiff === 'voll');
// ein leeres Schiff ohne Container am Kai bekommt neue Container (jeder Hafen hat immer etwas zu tun)
function auffuellen(){ for(const nr of STAEDTE) if(ST[nr].schiff === 'da' && ST[nr].c.every(c => c === -2)) ST[nr].c = [-1, -1, -1, -1]; }
const schiffDa = (nr) => !!ST[nr] && ST[nr].schiff !== 'weg';         // am Liegeplatz liegt ein Schiff (leer, teilbeladen oder voll)
const kranMoeglich = (nr) => !!ST[nr] && ST[nr].schiff === 'da' && ST[nr].c.some(c => c === -1);
const instanzen = new Map();                                 // Zelle 'cx,cz' -> Hafen-Instanz (Teil der Inselgruppe)
function geaendert(nr){ for(const I of instanzen.values()) if(I.nr === nr) stellen(I); }

// ============================================================================================================================
// Bauen (in die Inselgruppe, lokale Koordinaten)
// ============================================================================================================================
function containerMesh(farbe){ const m = new THREE.Mesh(contGeo(), matFarbe(farbe)); m.castShadow = true; m.userData.farbe = farbe; return m; }
function fuellerBauen(ziel, dx){                             // Ladung im Laderaum: eine InstancedMesh je Farbe
  const out = [];
  FARBEN.forEach((f, fi) => {
    const l = PLAETZE.filter(q => q.farbe === fi); if(!l.length) return;
    const im = new THREE.InstancedMesh(contGeo(), matFarbe(f), l.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0), eins = new THREE.Vector3(1, 1, 1);
    l.forEach((p, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(p.x + dx, p.y, p.z), q.setFromAxisAngle(ach, Math.PI / 2 - p.grad * Math.PI / 180), eins)));
    im.instanceMatrix.needsUpdate = true; im.userData.farbe = f; im.castShadow = true;
    ziel.add(im); out.push(im);
  });
  return out;
}
function hafenBauen(insel, cx, cz, e, P){
  const key = cx + ',' + cz, info = islandInfo(cx, cz);
  const hg = new THREE.Group(); hg.position.set(P.cx, 0, P.cz); hg.rotation.y = -P.a; insel.add(hg);
  const kai = new THREE.Mesh(KAI_GEO, MAT.beton); kai.position.set((KAI_X + KAI_IN) / 2, (KAI_Y + KAI_GRUND) / 2, 0); kai.receiveShadow = true; hg.add(kai);
  const rampe = new THREE.Mesh(RAMPE_GEO, MAT.beton);         // Oberkante geht durch die Mitte der Rampe
  const mx = (RAMPE_IN + KAI_IN) / 2, my = (ISLAND_Y + KAI_Y) / 2;
  rampe.position.set(mx + Math.sin(RAMPE_W) * 0.5, my - Math.cos(RAMPE_W) * 0.5, 0); rampe.rotation.z = RAMPE_W; rampe.receiveShadow = true; hg.add(rampe);
  const kante = new THREE.Mesh(KANTE_GEO, MAT.kante); kante.position.set(KAI_X - 0.4, KAI_Y + 0.06, 0); hg.add(kante);
  for(let z = -KAI_L / 2 + 10; z <= KAI_L / 2 - 10; z += 20){ const p = new THREE.Mesh(POLLER_GEO, MAT.poller); p.position.set(KAI_X - 1.2, KAI_Y + 0.4, z + 5); hg.add(p); }
  // Schiff (Modell oder Ersatz), Ladung im Laderaum, Gangway
  const schiffG = new THREE.Group(); hg.add(schiffG);
  const ersatz = new THREE.Mesh(RUMPF_BOX, MAT.rumpf); ersatz.position.set(SCHIFF_X, 1.3, 0); schiffG.add(ersatz);
  const fueller = fuellerBauen(schiffG, 0);
  const DECK_OBEN = 9 - TIEFER, gl = Math.hypot(RUMPF.x0 + 1.5 - KAI_X, DECK_OBEN - KAI_Y), gang = new THREE.Mesh(GANG_GEO, MAT.gang);
  gang.scale.x = gl; gang.position.set((KAI_X + RUMPF.x0 + 1.5) / 2 - 0.6, (KAI_Y + DECK_OBEN) / 2, GANG_Z); gang.rotation.z = Math.atan2(DECK_OBEN - KAI_Y, RUMPF.x0 + 1.5 - KAI_X); schiffG.add(gang);
  // volles Schiff (eigenes Modell) mit eigener Gangway
  const vollG = new THREE.Group(); hg.add(vollG);
  const gang2 = gang.clone(); vollG.add(gang2);
  // die 4 Container der Ladung
  const cont = LADUNG_FARBEN.map(f => { const m = containerMesh(f); hg.add(m); return m; });
  // Seil, Haken, Laufkatze (eigene, wie SFG)
  const seil = new THREE.Mesh(SEIL_GEO, MAT.seil), haken = new THREE.Mesh(HAKEN_GEO, MAT.gelb), katze2 = new THREE.Mesh(KATZE_GEO, MAT.gelb);
  hg.add(seil, haken, katze2);
  const I = { key, cx, cz, nr: e.nr, info, P, g: hg, insel, schiffG, vollG, vollM: null, ersatz, schiffM: null, kran: null, dreh: null, fueller, cont, seil, haken, katze2,
              ox: info.wx + P.cx, oz: info.wz + P.cz, geboren: bild };
  modelle(I); stellen(I); kranZeigen(I, kranAktivIn(I) ? kran : RUHE);
  instanzen.set(key, I);
  return I;
}
// Modelle einsetzen (sobald geladen)
function modelle(I){
  if(vorlage.schiff && !I.schiffM){ const s = vorlage.schiff.clone(true); s.rotation.y = Math.PI / 2; s.position.set(SCHIFF_X, SCHIFF_Y, 0); I.schiffG.add(s); I.schiffM = s; I.ersatz.visible = false; }
  if(vorlage.voll && !I.vollM){ const s = vorlage.voll.clone(true); s.rotation.y = Math.PI / 2; s.position.set(SCHIFF_X, SCHIFF_Y, 0); I.vollG.add(s); I.vollM = s; stellen(I); }
  if(vorlage.kran && I.g && !I.kran){ const k = vorlage.kran.clone(true); k.position.set(0, KAI_Y, 0); I.g.add(k); I.kran = k; I.dreh = k.getObjectByName('Null_1') || null; }
  for(const m of I.cont){ m.geometry = contGeo(); m.material = matFarbe(m.userData.farbe); }
  for(const im of I.fueller){ im.geometry = contGeo(); im.material = matFarbe(im.userData.farbe); }
}
function modelleUeberall(){ for(const I of instanzen.values()) modelle(I); if(fahrt.g) fahrtModelle(); }
// Container und Schiff nach dem Zustand stellen
function stellen(I){
  const S = ST[I.nr]; if(!S) return;
  // ohne geladenes Vollmodell zeigt 'voll' das leere Schiff mit seiner Ladung im Laderaum
  I.vollG.visible = S.schiff === 'voll' && !!I.vollM;
  I.schiffG.visible = S.schiff === 'da' || (S.schiff === 'voll' && !I.vollM);
  const aktiv = kranAktivIn(I);
  I.cont.forEach((m, i) => {
    if(aktiv && kran.haengt === i) return;                   // haengt am Kran (kranZeigen)
    const c = S.c[i];
    if(c === -2 || (c >= 0 && S.schiff !== 'da')){ m.visible = false; return; }
    m.visible = true;
    const p = c >= 0 ? LUECKEN[c] : STAPEL[i], y = c >= 0 ? DECK_Y + CONT.h / 2 : KAI_Y + CONT.h / 2;
    m.position.set(p.x, y, p.z); m.rotation.set(0, Math.PI / 2 - p.grad * Math.PI / 180, 0);
  });
}
const buildIslandHafen = buildIsland;
buildIsland = function(cx, cz){
  const e = locale === 'earth' && A.inselAn(cx, cz);
  let P = null;
  if(e && e.stadt){ islandBuildings(cx, cz); P = platzVon(cx, cz); if(P) aufraeumen(cx, cz, P); }
  const g = buildIslandHafen.apply(this, arguments);
  if(g && P){ try { hafenBauen(g, cx, cz, e, P); } catch(err){ console.warn('Hafen bauen:', err); } }
  return g;
};

// ============================================================================================================================
// Grenzen und Boden
// ============================================================================================================================
function trifftHafen(K, y){
  const hx = K.hx, hz = K.hz, S = ST[K.nr];
  if(Math.abs(hz) <= KAI_L / 2){
    if(hx >= KAI_IN && hx <= KAI_X && y < KAI_Y && y > KAI_GRUND) return true;            // Kaimauer
    if(hx >= RAMPE_IN && hx < KAI_IN && y < rampeY(hx) && y > ISLAND_Y - 3) return true;     // Rampe
  }
  if(Math.abs(hx - 2) < 6 && Math.abs(hz) < 6 && y < KAI_Y + 44) return true;              // Kranturm
  if(!S) return false;
  if(y < KAI_Y + CONT.h + 0.2 && y > KAI_Y - 1){                                            // Container am Kai
    const aktiv = kran.aktiv && kran.nr === K.nr;
    for(let i = 0; i < 4; i++){
      if(S.c[i] !== -1 || (aktiv && kran.haengt === i)) continue;
      const p = STAPEL[i], g = p.grad * Math.PI / 180, dx = hx - p.x, dz = hz - p.z;
      const u = dx * Math.cos(g) + dz * Math.sin(g), v = -dx * Math.sin(g) + dz * Math.cos(g);
      if(Math.abs(u) < CONT.l / 2 + 0.2 && Math.abs(v) < CONT.b / 2 + 0.2) return true;
    }
  }
  if(S.schiff !== 'weg' && hx > RUMPF.x0 && hx < RUMPF.x1 && Math.abs(hz) < RUMPF.z && y < RUMPF.h) return true;   // Schiffsrumpf
  return false;
}
const hitsHafen = hitsBuilding;
hitsBuilding = function(x, y, z){
  if(hitsHafen.apply(this, arguments)) return true;
  if(locale !== 'earth' || y > 60) return false;
  const K = hafenBei(x, z, 220);
  return !!K && trifftHafen(K, y);
};
function kaiHoehe(K){
  if(Math.abs(K.hz) > KAI_L / 2 || K.hx > KAI_X || K.hx < RAMPE_IN) return null;
  return K.hx >= KAI_IN ? KAI_Y : rampeY(K.hx);
}
const evaSolidHafen = evaSolid;
evaSolid = function(x, z){
  if(locale === 'earth'){ const K = hafenBei(x, z, 220); if(K && kaiHoehe(K) !== null) return true; }
  return evaSolidHafen.apply(this, arguments);
};
const evaFootYHafen = evaFootY;
evaFootY = function(x, z){
  const y = evaFootYHafen.apply(this, arguments);
  if(locale !== 'earth') return y;
  const K = hafenBei(x, z, 220), k = K ? kaiHoehe(K) : null;
  return k === null ? y : Math.max(y, k);
};

// ============================================================================================================================
// Kran: Zustand und Physik (aus SFG etappe4.js)
// ============================================================================================================================
const DAEMPF = 0.06, DAEMPF_KURZ = 0.9;
const RUHE = { dreh: 0, r: rVon(0), L: 20, phiR: 0, phiT: 0 };
const kran = { aktiv: false, fertig: false, endeT: 0, key: null, nr: 0, K: null,
  dreh: 0, r: 11, L: 20, phiR: 0, phiT: 0, wR: 0, wT: 0, haengt: null, vDreh: 0, vKatze: 0, _vDreh: 0, _vKatze: 0,
  plan: true, zielGrad: 0, zielM: 0, _dS: 0, _kS: 0, aufgesetzt: false, last: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, hudEl: null, planEl: null };
const kranAktivIn = (I) => kran.aktiv && kran.key === I.key;
function hakenPosVon(K){
  const ca = Math.cos(K.dreh), sa = Math.sin(K.dreh);
  const ax = ca * K.r, az = sa * K.r, ay = KAI_Y + TURM_Y;
  const dr = Math.sin(K.phiR) * K.L, dt = Math.sin(K.phiT) * K.L;
  const y = ay - K.L * Math.cos(K.phiR) * Math.cos(K.phiT);
  return { x: ax + ca * dr - sa * dt, z: az + sa * dr + ca * dt, y, ax, az, ay };
}
const hakenPos = () => hakenPosVon(kran);
function kranPhysik(dt, inp){
  const dreh = (inp.yaw || 0), katze = (inp.roll || 0);
  let seil = 0;
  if(keys['KeyW']) seil = -1; else if(keys['KeyS']) seil = 1;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ry = gp.axes[3] || 0; if(Math.abs(ry) > 0.2) seil = ry; }
  const dS = dreh > 0.6 ? 1 : dreh < -0.6 ? -1 : 0, kS = katze > 0.6 ? 1 : katze < -0.6 ? -1 : 0;
  if(dS && dS !== kran._dS) kran.zielGrad = Math.max(-DREH_MAX_GRAD, Math.min(DREH_MAX_GRAD, kran.zielGrad + dS * W_STUFE));
  if(kS && kS !== kran._kS) kran.zielM = Math.max(0, Math.min(M_MAX, kran.zielM + kS));
  kran._dS = dS; kran._kS = kS;
  const zielDreh = kran.zielGrad * Math.PI / 180, zielR = rVon(kran.zielM);
  const fahr = (ist, ziel, vIst, vMax, a) => {
    const rest = ziel - ist;
    let vSoll = Math.sign(rest) * Math.min(vMax, Math.sqrt(2 * a * Math.abs(rest)));
    if(Math.abs(rest) < 1e-4) vSoll = 0;
    const dv = vSoll - vIst;
    return vIst + Math.sign(dv) * Math.min(Math.abs(dv), a * dt);
  };
  kran.vDreh = fahr(kran.dreh, zielDreh, kran.vDreh, DREH_V, 0.12);
  kran.vKatze = fahr(kran.r, zielR, kran.vKatze, KATZE_V, 1.6);
  kran.dreh += kran.vDreh * dt; kran.r += kran.vKatze * dt;
  if(Math.abs(kran.dreh - zielDreh) < 0.0006 && Math.abs(kran.vDreh) < 0.004){ kran.dreh = zielDreh; kran.vDreh = 0; }
  if(Math.abs(kran.r - zielR) < 0.01 && Math.abs(kran.vKatze) < 0.03){ kran.r = zielR; kran.vKatze = 0; }
  kran.L = Math.max(SEIL_MIN, Math.min(SEIL_MAX, kran.L + seil * SEIL_V * dt));
  const aTang = kran.r * (kran.vDreh - (kran._vDreh || 0)) / Math.max(dt, 1e-4);
  const aRad  = (kran.vKatze - (kran._vKatze || 0)) / Math.max(dt, 1e-4);
  kran._vDreh = kran.vDreh; kran._vKatze = kran.vKatze;
  const g = 9.81, L = kran.L, FEST_L = SEIL_MIN + 2;
  if(kran.haengt === null || L <= FEST_L){                   // ohne Last senkrecht, ganz oben fest unter der Katze
    const k = Math.min(1, (kran.haengt !== null ? 6 : 10) * dt);
    kran.phiR -= kran.phiR * k; kran.phiT -= kran.phiT * k; kran.wR = 0; kran.wT = 0;
    return;
  }
  const nahOben = Math.max(0, 1 - (L - FEST_L) / 6);
  const daempf = DAEMPF + DAEMPF_KURZ / L + nahOben * 1.5;
  kran.wR += (-(g / L) * Math.sin(kran.phiR) - aRad / L * Math.cos(kran.phiR) - daempf * kran.wR) * dt;
  kran.wT += (-(g / L) * Math.sin(kran.phiT) - aTang / L * Math.cos(kran.phiT) - daempf * kran.wT) * dt;
  kran.phiR += kran.wR * dt; kran.phiT += kran.wT * dt;
  kran.phiR = Math.max(-0.6, Math.min(0.6, kran.phiR)); kran.phiT = Math.max(-0.6, Math.min(0.6, kran.phiT));
}
function ruhig(){
  return Math.abs(kran.L * kran.phiR) < 0.3 && Math.abs(kran.L * kran.phiT) < 0.3
    && Math.abs(kran.L * kran.wR) < 0.25 && Math.abs(kran.L * kran.wT) < 0.25;
}
function steht(){ return Math.abs(kran.vDreh) < 0.003 && Math.abs(kran.vKatze) < 0.03; }
// Unterkante des haengenden Containers setzt auf: Ladung, Deck, Kai (dort auch andere Container), sonst Wasser
function aufsetzHoehe(x, z){
  const S = ST[kran.nr];
  if(imSchiff(x, z)){
    for(const p of PLAETZE) if(Math.hypot(p.x - x, p.z - z) < CONT.b * 0.9) return p.y + CONT.h / 2;
    if(S) for(let i = 0; i < 4; i++){ const c = S.c[i]; if(c >= 0 && Math.hypot(LUECKEN[c].x - x, LUECKEN[c].z - z) < CONT.b * 0.9) return DECK_Y + CONT.h; }
    return DECK_Y;
  }
  if(x < KAI_X){
    if(S) for(let i = 0; i < 4; i++) if(S.c[i] === -1 && kran.haengt !== i && Math.hypot(STAPEL[i].x - x, STAPEL[i].z - z) < CONT.b * 0.9) return KAI_Y + CONT.h;
    return KAI_Y;
  }
  return -2;
}
function greifbar(i, h){
  const p = STAPEL[i], oben = KAI_Y + CONT.h;
  return Math.hypot(p.x - h.x, p.z - h.z) < GREIF_R && h.y - oben < GREIF_HOCH && h.y > oben - 0.5;
}
// naechster greifbarer Container am Kai (oder -1)
function greifNaechster(h){
  const S = ST[kran.nr]; if(!S) return -1; let best = -1, bd = Infinity;
  for(let i = 0; i < 4; i++){ if(S.c[i] !== -1 || !greifbar(i, h)) continue; const d = Math.hypot(STAPEL[i].x - h.x, STAPEL[i].z - h.z); if(d < bd){ bd = d; best = i; } }
  return best;
}
// Anhaken von selbst (31.12.2026). Nach dem Loslassen erst wieder, wenn der Haken einmal von allen Containern weg war.
function autoGreifen(){
  if(kran.haengt !== null || kran.fertig) return;
  const h = hakenPos(), i = greifNaechster(h);
  if(i < 0){ kran.greifSperre = false; return; }
  if(kran.greifSperre) return;
  kran.haengt = i; lastRechnen(); hinweis('Angehängt! Jetzt hoch (rechter Stick / W) und zu einer gelben Lücke im Schiff – dort B.', 5);
}
function hoeheUeberGrund(){
  const h = hakenPos();
  if(kran.haengt !== null){ const c = kran.last; return c.y - CONT.h / 2 - aufsetzHoehe(c.x, c.z); }
  let unter = aufsetzHoehe(h.x, h.z);
  const S = ST[kran.nr];
  if(S) for(let i = 0; i < 4; i++){ if(S.c[i] !== -1) continue; const q = STAPEL[i]; if(Math.hypot(q.x - h.x, q.z - h.z) < 2.5) unter = Math.max(unter, KAI_Y + CONT.h); }
  return h.y - unter;
}
// haengender Container: unter dem Haken, setzt auf (Seil wird schlaff)
function lastRechnen(){
  if(kran.haengt === null) return;
  const h = hakenPos();
  let y = h.y - 0.3 - CONT.h / 2;
  const boden = aufsetzHoehe(h.x, h.z) + CONT.h / 2;
  if(y < boden){ y = boden; kran.wR *= 0.85; kran.wT *= 0.85; kran.aufgesetzt = true; } else kran.aufgesetzt = false;
  const L = kran.last; L.x = h.x; L.y = y; L.z = h.z; L.rx = kran.phiR * 0.3; L.ry = -kran.dreh + Math.PI / 2; L.rz = kran.phiT * 0.3;
}
function greifHinweis(){
  if(kran.haengt !== null){ return hoeheUeberGrund() < 0.4 ? 'B: lösen' : ''; }
  const h = hakenPos(), S = ST[kran.nr]; if(!S) return '';
  for(let i = 0; i < 4; i++){
    if(S.c[i] !== -1) continue;
    const p = STAPEL[i];
    if(Math.hypot(p.x - h.x, p.z - h.z) >= GREIF_R) continue;
    return greifbar(i, h) ? '' : '▼ tiefer';
  }
  return '';
}
// B: greifen / loesen. Kein Fehlerzaehler: daneben heisst nur "zurueck an den Platz am Kai"
function kranB(){
  if(!kran.aktiv || kran.fertig) return;
  const S = ST[kran.nr]; if(!S) return;
  if(kran.haengt === null){                                  // anhaken geht von selbst (autoGreifen)
    hinweis(greifHinweis() === '▼ tiefer' ? 'Noch etwas tiefer – dann hakt er von selbst an.' : 'Fahr den Haken über einen Container am Kai (Ladeplan: P).', 4);
    return;
  }
  const i = kran.haengt, p = kran.last, hoehe = p.y - CONT.h / 2 - aufsetzHoehe(p.x, p.z);
  let best = -1, bd = LUECKE_TOL;
  LUECKEN.forEach((l, k) => { if(S.c.includes(k)) return; const d = Math.hypot(l.x - p.x, l.z - p.z); if(d < bd){ bd = d; best = k; } });
  kran.haengt = null; kran.greifSperre = true;              // nicht gleich wieder anhaken
  if(best < 0){
    geaendert(kran.nr);
    if(p.x < KAI_X && hoehe < 0.6) hinweis('Der Container steht wieder an seinem Platz am Kai.', 4);
    else { hinweis('Hoppla! Das war keine Lücke – der Container ist zurück auf dem Kai. Versuch es nochmal!', 5); if(typeof rumble === 'function') rumble(250, 0.5, 0.3); }
    return;
  }
  S.c[i] = best; geaendert(kran.nr);
  const voll = S.c.filter(c => c >= 0).length;
  if(voll >= 4){ kranGeschafft(); return; }
  hinweis((hoehe > 3 ? 'Plumps! ' : '') + ['Sehr gut, der erste sitzt!', 'Prima, schon zwei!', 'Klasse, nur noch einer!'][voll - 1], 4);
}
function kranGeschafft(){
  kran.fertig = true; kran.endeT = 3;
  if(typeof showThumb === 'function') showThumb();
  hinweis('Das Frachtschiff ist beladen – steig mit Y ein und fahr zur nächsten Wolkenkratzer-Insel!', 9);
}
function kranEinsteigen(K){
  Object.assign(kran, { aktiv: true, fertig: false, endeT: 0, key: K.cx + ',' + K.cz, nr: K.nr, K,
    dreh: 0, r: rVon(0), L: 20, phiR: 0, phiT: 0, wR: 0, wT: 0, haengt: null, vDreh: 0, vKatze: 0, _vDreh: 0, _vKatze: 0,
    zielGrad: 0, zielM: 0, _dS: 0, _kS: 0, aufgesetzt: false, kam: null });
  if(eva && eva.group) eva.group.visible = false;
  if(typeof flashFade === 'function') flashFade(0.4);
  hinweis('Container-Kran: Linker Stick (◀▶) dreht den Ausleger · LT/RT (Q/E) fährt die Laufkatze · rechter Stick (W/S) hebt und senkt · '
    + 'der Haken hakt von selbst an, B lässt los · P zeigt den Ladeplan · Y steigt aus. Bring alle vier Container in die gelben Lücken!', 14);
  kranHud(); planZeigen();
}
function kranAussteigen(){
  if(!kran.aktiv) return;
  kran.aktiv = false; kran.haengt = null; kran.fertig = false;
  if(eva && eva.group) eva.group.visible = true;
  geaendert(kran.nr);
  const I = instanzen.get(kran.key); if(I) kranZeigen(I, RUHE);
  kranHud(); planZeigen();
  if(!beladen(kran.nr)) hinweis('');
}
function kranSchritt(dt, inp){
  if(!kran.fertig){ kranPhysik(dt, inp); lastRechnen(); autoGreifen(); }
  else { kran.endeT -= dt; if(kran.endeT <= 0){ kranAussteigen(); return; } }
  const I = instanzen.get(kran.key);
  if(I) kranZeigen(I, kran);
}

// ---- HUD (unten Mitte) und Ladeplan (rechts) ----------------------------------------------------------------------------------
function kranHud(){
  if(!kran.hudEl){
    kran.hudEl = document.createElement('div');
    kran.hudEl.style.cssText = 'position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:none;gap:16px;align-items:center;'
      + 'padding:8px 16px;border-radius:10px;background:rgba(0,0,0,.66);color:#fff;font:700 18px system-ui,sans-serif;pointer-events:none;z-index:20;white-space:nowrap;';
    document.body.appendChild(kran.hudEl);
  }
  if(!kran.aktiv){ if(kran.hudEl.style.display !== 'none') kran.hudEl.style.display = 'none'; return; }
  kran.hudEl.style.display = 'flex';
  const px = Math.max(-1, Math.min(1, kran.L * kran.phiT / 2)) * 11, py = Math.max(-1, Math.min(1, kran.L * kran.phiR / 2)) * 11;
  const pendel = '<span style="position:relative;display:inline-block;width:28px;height:28px;border:2px solid #fff;border-radius:50%">'
    + '<span style="position:absolute;left:' + (11 + px).toFixed(0) + 'px;top:' + (11 + py).toFixed(0) + 'px;width:6px;height:6px;border-radius:50%;background:' + (ruhig() ? '#2ecc40' : '#ffb000') + '"></span></span>';
  const a = Math.max(0, hoeheUeberGrund()), f = a < 0.4 ? '#2ecc40' : a < 3 ? '#ffd23f' : '#fff';
  const gross = 'font-size:24px;color:#ffd23f;font-variant-numeric:tabular-nums';
  const S = ST[kran.nr], voll = S ? S.c.filter(c => c >= 0).length : 0, gh = greifHinweis();
  const html = (gh ? '<b style="color:#ffd23f">' + gh + '</b>' : '') + pendel
    + '<span style="' + gross + '">' + (kran.zielGrad > 0 ? '+' : '') + kran.zielGrad + '°</span>'
    + '<span>Marker <span style="' + gross + '">' + kran.zielM + '</span></span>'
    + '<span>Seil ' + kran.L.toFixed(1) + ' m</span><span>' + (kran.haengt !== null ? '📦' : '🪝') + ' <span style="font-size:22px;color:' + f + '">'
    + (a < 0.4 ? 'aufgesetzt' : '↕ ' + a.toFixed(1) + ' m') + '</span></span>'
    + '<span>📦 ' + voll + '/4</span><span style="opacity:.75">Y: aussteigen</span>';
  if(kran.hudEl._h !== html){ kran.hudEl.innerHTML = html; kran.hudEl._h = html; }
}
const PLAN_W = 260, PLAN_H = 250;
function planZeigen(){
  if(!kran.planEl){
    kran.planEl = document.createElement('div');
    kran.planEl.style.cssText = 'position:absolute;right:12px;top:290px;padding:10px;border-radius:10px;background:rgba(10,25,40,.82);'
      + 'color:#fff;font:600 15px/1.45 system-ui,sans-serif;pointer-events:none;z-index:19;display:none;';
    const kopf = document.createElement('div'); kopf.style.marginBottom = '6px';
    kopf.innerHTML = '📋 Ladeplan <span style="opacity:.6;font-weight:400">(P)</span>';
    kran.planCv = document.createElement('canvas'); kran.planCv.width = PLAN_W; kran.planCv.height = PLAN_H;
    kran.planCv.style.display = 'block'; kran.planCv.style.borderRadius = '6px';
    kran.planTxt = document.createElement('div');
    kran.planEl.appendChild(kopf); kran.planEl.appendChild(kran.planCv); kran.planEl.appendChild(kran.planTxt);
    document.body.appendChild(kran.planEl);
  }
  if(!kran.aktiv || !kran.plan){ if(kran.planEl.style.display !== 'none') kran.planEl.style.display = 'none'; return; }
  kran.planEl.style.display = 'block';
  const g = kran.planCv.getContext('2d'); if(!g) return;
  const S = ST[kran.nr] || { c: [] }, Sk = 4.6, ox = PLAN_W / 2, oy = PLAN_H - 18;
  const Pp = (x, z) => [ox + z * Sk, oy - x * Sk];
  g.clearRect(0, 0, PLAN_W, PLAN_H);
  g.fillStyle = '#163650'; g.fillRect(0, 0, PLAN_W, PLAN_H);
  const [, kaiY] = Pp(KAI_X, 0);
  g.fillStyle = '#5a5650'; g.fillRect(0, kaiY, PLAN_W, PLAN_H - kaiY);
  const box = (x, z, grad, fuell, rand) => {
    const [cx, cy] = Pp(x, z);
    g.save(); g.translate(cx, cy); g.rotate(grad * Math.PI / 180);
    g.fillStyle = fuell; g.fillRect(-CONT.b * Sk / 2, -CONT.l * Sk / 2, CONT.b * Sk, CONT.l * Sk);
    if(rand){ g.strokeStyle = rand; g.lineWidth = 2; g.strokeRect(-CONT.b * Sk / 2, -CONT.l * Sk / 2, CONT.b * Sk, CONT.l * Sk); }
    g.restore();
  };
  for(const q of PLAETZE) box(q.x, q.z, q.grad, '#6b5a4a');
  LUECKEN.forEach((l, k) => {
    const belegt = S.c.includes(k);
    box(l.x, l.z, l.grad, belegt ? '#2e9e4a' : '#0b1a26', belegt ? null : '#ffd23f');
    if(!belegt){ const [cx, cy] = Pp(l.x, l.z); g.fillStyle = '#ffd23f'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(l.n), cx, cy + 1); }
  });
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1;
  for(let m = 0; m <= M_MAX; m++){ g.beginPath(); g.arc(ox, oy, rVon(m) * Sk, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9); g.stroke(); }
  g.fillStyle = 'rgba(255,210,63,0.10)'; g.beginPath(); g.moveTo(ox, oy);
  for(let a = -DREH_MAX; a <= DREH_MAX + 1e-6; a += DREH_MAX / 12){ const [qx, qy] = Pp(Math.cos(a) * KATZE_MAX, Math.sin(a) * KATZE_MAX); g.lineTo(qx, qy); }
  g.closePath(); g.fill();
  const ca = Math.cos(kran.dreh), sa = Math.sin(kran.dreh), [ex, ey] = Pp(ca * (KATZE_MAX + 3), sa * (KATZE_MAX + 3));
  g.strokeStyle = '#f2c200'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke();
  const h = hakenPos(), [hx, hy] = Pp(h.x, h.z);
  g.fillStyle = kran.haengt !== null ? '#ff8a3c' : '#fff'; g.beginPath(); g.arc(hx, hy, 4, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f2c200'; g.fillRect(ox - 5, oy - 5, 10, 10);
  STAPEL.forEach((p, i) => { if(S.c[i] === -1 && kran.haengt !== i) box(p.x, p.z, p.grad, '#c96a2b'); });
  const vz = n => (n > 0 ? '+' : '') + n;
  const txt = LUECKEN.map((l, k) => { const b = S.c.includes(k); return '<div style="opacity:' + (b ? 0.45 : 1) + '">' + (b ? '✔' : '▢') + ' <b style="color:#ffd23f">' + l.n + '</b>  '
      + vz(l.grad) + '° · Marker ' + l.m + '</div>'; }).join('')
    + '<div style="opacity:.75;margin-top:4px">Lager: ' + STAPEL.map(s => vz(s.grad) + '°').join(' ') + ' · Marker 0</div>'
    + '<div style="opacity:.75;margin-top:6px;border-top:1px solid rgba(255,255,255,.2);padding-top:4px">Seil: greifen ' + SEIL_GREIFEN + ' m · über Ladung bis ' + SEIL_UEBER_LADUNG + ' m · in der Lücke ' + SEIL_IN_LUECKE + ' m</div>';
  if(kran.planTxt._h !== txt){ kran.planTxt.innerHTML = txt; kran.planTxt._h = txt; }
}
// Kranteile, Seil, haengender Container
function kranZeigen(I, K){
  if(I.dreh) I.dreh.rotation.y = -K.dreh;
  const h = hakenPosVon(K);
  const dx = h.ax - h.x, dy = h.ay - h.y, dz = h.az - h.z, l = Math.hypot(dx, dy, dz) || 1;
  I.seil.position.set((h.ax + h.x) / 2, (h.ay + h.y) / 2, (h.az + h.z) / 2);
  I.seil.scale.set(1, l, 1);
  I.seil.quaternion.setFromUnitVectors(_auf, _v.set(dx / l, dy / l, dz / l));
  I.haken.position.set(h.x, h.y, h.z);
  I.katze2.position.set(h.ax, h.ay + 0.7, h.az); I.katze2.rotation.y = -K.dreh;
  if(K === kran && kran.haengt !== null){
    const c = I.cont[kran.haengt], L = kran.last;
    c.visible = true; c.position.set(L.x, L.y, L.z); c.rotation.set(L.rx, L.ry, L.rz);
  }
}
const _auf = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3();
// Kamera: hinter dem Turm, seitlich und ueber dem Ausleger, Blick auf den Haken (SFG kranKamera, eigene Glaettung)
const _kp = new THREE.Vector3();
function kranKamera(dt){
  const K = kran.K; if(!K) return;
  const h = hakenPos(), ca = Math.cos(kran.dreh), sa = Math.sin(kran.dreh), qx = -sa, qz = ca;
  const s = welt(K, -ca * 22 + qx * 9, -sa * 22 + qz * 9), z = welt(K, h.x, h.z);
  _kp.set(s.x, KAI_Y + TURM_Y + 12, s.z);
  if(!kran.kam) kran.kam = _kp.clone(); else kran.kam.lerp(_kp, Math.min(1, 3 * dt));
  camera.position.copy(kran.kam); camera.up.set(0, 1, 0);
  camera.lookAt(z.x, Math.max(DECK_Y, h.y - 4), z.z);
}

// ============================================================================================================================
// Frachtschiff fahren
// ============================================================================================================================
const V_MAX = 18, V_RUECK = 4, BESCHL = 0.5, VERZ = 0.35, BREMS = 1.6;
const fahrt = { aktiv: false, von: 0, ziel: 0, x: 0, z: 0, psi: 0, v: 0, schub: 0, y: SCHIFF_Y, g: null, schiffM: null, ersatz: null, fueller: [], cont: [],
                kam: null, stossT: 0, anzeige: null };
// Rumpfpunkte (quer x, laengs z; Bug +z)
const RUMPF_PUNKTE = [[0, 48], [8, 40], [-8, 40], [13, 15], [-13, 15], [13, -15], [-13, -15], [12, -46], [-12, -46], [0, -48]];
function fahrtBauen(){
  if(fahrt.g) return;
  // leerG: leeres Schiff mit Ladung im Laderaum und den 4 selbst geladenen Containern; vollG: das volle Modell
  const g = new THREE.Group(), leer = new THREE.Group(), voll = new THREE.Group(); g.add(leer, voll);
  fahrt.ersatz = new THREE.Mesh(RUMPF_BOX, MAT.rumpf); fahrt.ersatz.position.set(0, 1.3, 0); leer.add(fahrt.ersatz);
  fahrt.fueller = fuellerBauen(leer, -SCHIFF_X);
  fahrt.cont = LADUNG_FARBEN.map((f, i) => { const m = containerMesh(f), l = LUECKEN[i];
    m.position.set(l.x - SCHIFF_X, DECK_Y + CONT.h / 2, l.z); m.rotation.y = Math.PI / 2 - l.grad * Math.PI / 180; leer.add(m); return m; });
  fahrt.g = g; fahrt.leerG = leer; fahrt.vollG = voll; fahrtModelle();
}
function fahrtModelle(){
  if(vorlage.schiff && !fahrt.schiffM){ const s = vorlage.schiff.clone(true); s.rotation.y = Math.PI / 2; s.position.set(0, SCHIFF_Y, 0); fahrt.leerG.add(s); fahrt.schiffM = s; fahrt.ersatz.visible = false; }
  if(vorlage.voll && !fahrt.vollM){ const s = vorlage.voll.clone(true); s.rotation.y = Math.PI / 2; s.position.set(0, SCHIFF_Y, 0); fahrt.vollG.add(s); fahrt.vollM = s; }
  // volles Schiff gefahren: das volle Modell (sobald geladen); mit dem Kran beladen: das eigene Schiff mit den 4 Containern des Kindes
  const v = !!(fahrt.vollModell && fahrt.vollM); fahrt.vollG.visible = v; fahrt.leerG.visible = !v;
  for(const m of fahrt.cont){ m.geometry = contGeo(); m.material = matFarbe(m.userData.farbe); }
  for(const im of fahrt.fueller){ im.geometry = contGeo(); im.material = matFarbe(im.userData.farbe); }
}
function fahrtStellen(){
  const g = fahrt.g; if(!g) return;
  const wy = typeof seaYAt === 'function' ? seaYAt(fahrt.x, fahrt.z) : 0;
  fahrt.y += ((Number.isFinite(wy) ? wy * 0.35 : 0) - fahrt.y) * 0.1;
  g.position.set(fahrt.x, fahrt.y, fahrt.z); g.rotation.set(0, fahrt.psi, 0);
}
// wie viele Rumpfpunkte stossen an (Land, Strand, Bauwerke, Kai, andere Schiffe; Bruecken bis 27 m)?
function anstoesse(x, z, psi){
  const s = Math.sin(psi), c = Math.cos(psi); let n = 0;
  for(const [q, l] of RUMPF_PUNKTE){
    const px = x + q * c + l * s, pz = z - q * s + l * c;
    if(isOnLand(px, pz) || isOnBeach(px, pz) || hitsBuilding(px, 3, pz, false)) n++;
    else if(Math.abs(l) > 39 && hitsBuilding(px, 27, pz, false)) n++;
  }
  return n;
}
// Standard-Schubkontrolle (Live-Wunsch 04.11.2026, wie Flugzeug und Zug): W/S bzw. rechter Stick 10-%-Stufen (sofort, gehalten alle 350 ms),
// Leertaste Vollgas, Shift Boost (halten 100 %, loslassen 50 %), X (Taste und Controller) Horn, A/C halten = Bremse und nach dem
// Stillstand rueckwaerts (Umkehrschub -20 % wie bei den Booten der Engine), loslassen: weiter mit der jetzigen Fahrt.
const schubTast = { t: 0, vor: false, bremse: false, boost: false };
function fahrtEingabe(dt){
  let stufe = 0, bremse = false, lenk = 0, voll = false, aus = false, boost = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  if(keys['KeyW'] || keys['ArrowUp']) stufe = 1;
  if(keys['KeyS'] || keys['ArrowDown']) stufe = -1;
  if(keys['Space']) voll = true;
  if(keys['KeyC']) bremse = true;
  let hupe = !!keys['KeyX'];                                              // X = Horn (Live-Wunsch 04.11.2026)
  if(keys['ArrowLeft'] || keys['KeyA']) lenk -= 1;
  if(keys['ArrowRight'] || keys['KeyD']) lenk += 1;
  const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(gp){ const ry = gp.axes[3] || 0; if(ry < -0.5) stufe = 1; else if(ry > 0.5) stufe = -1; const lx = gp.axes[0] || 0; if(Math.abs(lx) > 0.2) lenk = lx;
    if(gp.buttons[2] && gp.buttons[2].pressed) bremse = true; }   // X = Bremse (04.11.2026); Horn: B (Spezialfunktion) bzw. Taste X
  if(hupe && !schubTast.hupe) horn(); schubTast.hupe = hupe;
  const T = schubTast; T.t -= dt || 0;
  if(stufe && (!T.vor || T.t <= 0)){ fahrt.schub = Math.round(Math.max(0, Math.min(1, fahrt.schub + stufe * 0.1)) * 10) / 10; T.t = 0.35; }
  T.vor = !!stufe;
  if(voll || boost) fahrt.schub = 1; if(aus) fahrt.schub = 0;
  if(bremse) fahrt.schub = -0.2;                                          // Umkehrschub (Balken rot)
  if(!bremse && T.bremse) fahrt.schub = Math.max(-V_RUECK / V_MAX, Math.min(1, fahrt.v / V_MAX));   // losgelassen: weiter mit der jetzigen Fahrt
  if(!boost && T.boost) fahrt.schub = 0.5;
  const eingabe = !!(stufe || voll || aus || bremse || boost); T.bremse = bremse; T.boost = boost;
  return { bremse, lenk: Math.max(-1, Math.min(1, lenk)), eingabe };
}
function fahren(dt){
  const e = fahrtEingabe(dt); fahrt.eingabe = e.eingabe; fahrt.bremst = e.bremse;
  if(e.bremse && fahrt.v > 0) fahrt.v = Math.max(0, fahrt.v - BREMS * dt);   // bremsen, danach (else) rueckwaerts mit dem Umkehrschub
  else {
    const ziel = fahrt.schub * V_MAX, dv = ziel - fahrt.v, a = Math.abs(ziel) > Math.abs(fahrt.v) && Math.sign(ziel) === Math.sign(fahrt.v || ziel) ? BESCHL : VERZ;
    fahrt.v += Math.sign(dv) * Math.min(Math.abs(dv), a * dt);
  }
  // Ruder: grosses Schiff dreht langsam, im Stand ganz wenig (damit man sich freidrehen kann); rueckwaerts umgekehrt
  const rate = 0.015 + 0.065 * Math.min(1, Math.abs(fahrt.v) / 8), richt = fahrt.v < -0.1 ? -1 : 1;
  const npsi = fahrt.psi - e.lenk * rate * richt * dt;
  const nx = fahrt.x + Math.sin(npsi) * fahrt.v * dt, nz = fahrt.z + Math.cos(npsi) * fahrt.v * dt;
  if(Math.abs(fahrt.v) < 1e-4 && Math.abs(npsi - fahrt.psi) < 1e-7) return;
  const neu = anstoesse(nx, nz, npsi);
  if(neu === 0){ fahrt.x = nx; fahrt.z = nz; fahrt.psi = npsi; return; }
  const jetzt = anstoesse(fahrt.x, fahrt.z, fahrt.psi);
  if(neu < jetzt){ fahrt.x = nx; fahrt.z = nz; fahrt.psi = npsi; return; }   // es wird besser: weiter (freifahren)
  // angestossen: anhalten
  if(Math.abs(fahrt.v) > 0.5){ if(typeof rumble === 'function') rumble(250, 0.7, 0.4); }
  fahrt.v = 0; fahrt.schub = 0;
  if(fahrt.stossT <= 0){ hinweis('Achtung, da geht es nicht weiter! Fahr rückwärts (rechter Stick zurück / S) oder lenk zur Seite.', 5); fahrt.stossT = 6; }
}
// freier Liegeplatz in der Naehe (langsam genug)? -> Anlegen mit Y
function anlegeZiel(){
  if(!fahrt.aktiv || Math.abs(fahrt.v) > 2) return null;
  let best = null, bd = 150;
  for(const nr of STAEDTE){
    if(ST[nr].schiff !== 'weg') continue;
    const K = kopieNah(nr, fahrt.x, fahrt.z); if(!K) continue;
    const b = welt(K, SCHIFF_X, 0), d = Math.hypot(b.x - fahrt.x, b.z - fahrt.z);
    if(d < bd){ bd = d; best = K; }
  }
  return best;
}
function schiffEinsteigen(K){
  const von = K.nr, ziel = naechsteStadt(von), voll = ST[von].schiff === 'voll';
  ST[von].schiff = 'weg';
  const anBord = voll ? null : ST[von].c.map(c => c >= 0 ? c : null);   // Lueckennummern der geladenen Container
  if(!voll) ST[von].c = ST[von].c.map(c => c >= 0 ? -2 : c);              // geladene fahren mit, ungeladene bleiben am Kai (volles Schiff: Kai bleibt)
  fahrt.anBord = anBord;
  fahrt.tausch = null;
  if(ziel !== von && ST[ziel] && ST[ziel].schiff !== 'weg'){              // das Schiff am Ziel macht den Liegeplatz frei (liegt dann am Start)
    fahrt.tausch = ST[ziel].schiff;
    ST[ziel].schiff = 'weg'; ST[ziel].c = ST[ziel].c.map(c => c >= 0 ? -1 : c);
  }
  geaendert(von); geaendert(ziel);
  fahrt.vollModell = voll;
  fahrtBauen(); fahrtModelle();
  if(fahrt.cont) fahrt.cont.forEach((m, i) => { m.visible = !fahrt.anBord || fahrt.anBord.includes(i); });   // nur belegte Luecken
  const b = welt(K, SCHIFF_X, 0);
  Object.assign(fahrt, { aktiv: true, von, ziel, x: b.x, z: b.z, psi: -K.P.a, v: 0, schub: 0, y: 0, kam: null, stossT: 0 });
  scene.add(fahrt.g); fahrt.g.visible = true; fahrtStellen();
  if(eva && eva.group) eva.group.visible = false;
  if(typeof flashFade === 'function') flashFade(0.5);
  horn();
  hinweis((voll ? 'Volles Frachtschiff! ' : '') + 'Leinen los! Rechter Stick (W/S): Gas · linker Stick (A/D): Ruder · A (Leertaste): bremsen · B: Horn. Folge dem Pfeil zur nächsten Wolkenkratzer-Insel!', 12);
}
FS.leineFrei = FS.leineFrei || false;   // gemeinsam mit zug.js (nach einer langen Fahrt die EVA-Leine kurz um die Figur)
function anlegen(K){
  const nr = K.nr;
  const von = fahrt.von, ziel = fahrt.ziel, tausch = fahrt.tausch;
  ST[nr].schiff = 'da'; ST[nr].c = [-1, -1, -1, -1];                    // ausgeladen: die Container stehen am Kai, das Schiff ist leer
  if(nr !== von && ST[von].schiff === 'weg') ST[von].schiff = nr === ziel && tausch ? tausch : 'da';   // Tausch: das Schiff vom Ziel liegt am Start
  if(nr !== ziel && tausch && ST[ziel].schiff === 'weg') ST[ziel].schiff = tausch;                     // woanders angelegt: Ziel wie vorher
  fahrt.tausch = null;
  auffuellen();
  for(const n of STAEDTE) geaendert(n);
  fahrt.aktiv = false; fahrt.v = 0; fahrt.schub = 0;
  if(fahrt.g && fahrt.g.parent) fahrt.g.parent.remove(fahrt.g);
  const p = welt(K, KAI_X - 3, GANG_Z);
  if(eva && eva.group){
    eva.group.position.set(p.x, evaFootY(p.x, p.z), p.z); eva.group.visible = true; eva.vy = 0; eva.onGround = true;
    eva.yaw = Math.atan2(K.P.ca, K.P.sa); eva.group.rotation.y = eva.yaw;                  // Blick zum Kran (in die Insel)
    const MAXD = typeof EVA_MAX_DIST !== 'undefined' ? EVA_MAX_DIST : 4000;
    if(eva.planeAt && Math.hypot(p.x - eva.planeAt.x, p.z - eva.planeAt.z) > MAXD * 0.7) FS.leineFrei = true;
  }
  if(typeof flashFade === 'function') flashFade(0.6);
  if(typeof showThumb === 'function') showThumb();
  horn();
  hinweis('Geschafft! Die Container sind ausgeladen. Am Kran (gelbes Y) kannst du das Schiff wieder beladen.', 9);
}
function fahrtAbbrechen(){
  if(!fahrt.aktiv) return;
  fahrt.aktiv = false;
  if(fahrt.vollModell) ST[fahrt.von].schiff = 'voll'; else { ST[fahrt.von].schiff = 'da'; ST[fahrt.von].c = [0, 1, 2, 3]; }
  if(fahrt.tausch && ST[fahrt.ziel].schiff === 'weg') ST[fahrt.ziel].schiff = fahrt.tausch;
  fahrt.tausch = null;
  for(const n of STAEDTE) geaendert(n);
  if(fahrt.g && fahrt.g.parent) fahrt.g.parent.remove(fahrt.g);
}
const _fk = new THREE.Vector3(), _fz = new THREE.Vector3();
function fahrtKamera(dt){
  const fx = Math.sin(fahrt.psi), fz = Math.cos(fahrt.psi);
  _fk.set(fahrt.x - fx * 120, 48, fahrt.z - fz * 120);
  _fz.set(fahrt.x + fx * 40, 8, fahrt.z + fz * 40);
  // LB/RB gehalten (Engine sideView, Live-Wunsch 04.11.2026): Blick von links bzw. rechts aufs Schiff – links von der Fahrt ist (fz, -fx)
  if(typeof sideView !== 'undefined' && sideView){ const lx = fz, lz = -fx; _fk.set(fahrt.x - lx * sideView * 110 - fx * 15, 40, fahrt.z - lz * sideView * 110 - fz * 15); _fz.set(fahrt.x, 10, fahrt.z); }
  if(!fahrt.kam) fahrt.kam = _fk.clone(); else fahrt.kam.lerp(_fk, Math.min(1, dt * 2.5));
  camera.position.copy(fahrt.kam); camera.up.set(0, 1, 0); camera.lookAt(_fz);
}
const STIL_NAME = { europa: 'Europa-Stadt', asien: 'Asien-Stadt', wueste: 'Wüsten-Stadt', amerika: 'Amerika-Stadt' };
// Fahrgeraeusch ("Big Ship Stationary 2", schiff_snd.js): im Stand leise, mit der Fahrt lauter und etwas hoeher (Live-Wunsch 04.11.2026)
const SCHIFF_VOL = 0.5;
let schiffQuelle = null, schiffGain = null, schiffLaedt = false;
function schiffTon(){
  if(typeof audioCtx === 'undefined' || !audioCtx || !window.SCHIFF_SND || !window.SCHIFF_SND.fahrt) return;
  const an = soundOn && fahrt.aktiv && locale === 'earth' && audioCtx.state === 'running';
  if(an && !schiffQuelle && !schiffLaedt){ schiffLaedt = true;
    decodeSound(window.SCHIFF_SND.fahrt).then(buf => { schiffLaedt = false; if(schiffQuelle) return; schiffGain = audioCtx.createGain(); schiffGain.gain.value = 0; schiffGain.connect(audioCtx.destination);
      schiffQuelle = audioCtx.createBufferSource(); schiffQuelle.buffer = buf; schiffQuelle.loop = true; schiffQuelle.connect(schiffGain); schiffQuelle.start(); }).catch(() => { schiffLaedt = false; }); }
  if(!schiffQuelle) return;
  const f = Math.min(1, Math.abs(fahrt.v) / V_MAX), t = audioCtx.currentTime;
  schiffGain.gain.setTargetAtTime(an ? SCHIFF_VOL * (0.25 + 0.75 * f) : 0, t, 0.4);
  schiffQuelle.playbackRate.setTargetAtTime(0.85 + 0.3 * f, t, 0.5);
}
function fahrtAnzeige(){
  schiffTon();
  if(fahrt.aktiv && FS.fahrBalken) FS.fahrBalken({ schub: fahrt.schub, bremst: !!fahrt.bremst, v: fahrt.v }, fahrt.eingabe);   // Standard-Schubbalken
  if(!HINWEISE_AN){ if(fahrt.anzeige) fahrt.anzeige.style.display = 'none'; return; }   // keine Fahrtzeile unten
  if(!fahrt.anzeige){ fahrt.anzeige = document.createElement('div');
    fahrt.anzeige.style.cssText = 'position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.6);'
      + 'color:#fff;font:700 18px system-ui,sans-serif;z-index:20;pointer-events:none;display:none;white-space:nowrap;';
    document.body.appendChild(fahrt.anzeige); }
  if(!fahrt.aktiv){ if(fahrt.anzeige.style.display !== 'none') fahrt.anzeige.style.display = 'none'; return; }
  const K = kopieNah(fahrt.ziel, fahrt.x, fahrt.z);
  let ziel = '';
  if(K){
    const b = welt(K, SCHIFF_X, 0), dx = b.x - fahrt.x, dz = b.z - fahrt.z, d = Math.hypot(dx, dz);
    const fx = Math.sin(fahrt.psi), fz = Math.cos(fahrt.psi), rx = -fz, rz = fx;
    const grad = Math.round(Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) * 180 / Math.PI);
    const e = A.ARCHIPEL.find(a => a.nr === fahrt.ziel), name = (e && e.name) || (e && STIL_NAME[e.stil]) || ('Insel ' + fahrt.ziel);   // echter Inselname, sonst der Stil
    ziel = ' · Ziel: ' + name + ' <span style="display:inline-block;transform:rotate(' + grad + 'deg);color:#ffd84a">⬆</span> '
      + (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m');
  }
  const an = anlegeZiel() ? ' · <b style="color:#ffd84a">Y: anlegen</b>' : '';
  const t = '🚢 ' + Math.round(Math.abs(fahrt.v) * 3.6) + ' km/h' + (fahrt.v < -0.1 ? ' rückwärts' : '') + ' · Schub ' + Math.round(fahrt.schub * 100) + ' %' + ziel + an;
  if(fahrt.anzeige._h !== t){ fahrt.anzeige.innerHTML = t; fahrt.anzeige._h = t; }
  fahrt.anzeige.style.display = 'block';
}
// Schiffshorn (zwei tiefe Toene), nur mit Ton
let hornBuf = null, hornLaedt = false, hornBis = 0;
function horn(){
  if(typeof soundOn === 'undefined' || !soundOn || typeof audioCtx === 'undefined' || !audioCtx) return;
  if(window.SCHIFF_SND && window.SCHIFF_SND.horn){                        // Aufnahme "Big Ship Horn Blast" (04.11.2026)
    if(!hornBuf){ if(!hornLaedt){ hornLaedt = true; decodeSound(window.SCHIFF_SND.horn).then(b => { hornBuf = b; horn(); }).catch(() => {}); } return; }
    if(audioCtx.currentTime < hornBis) return;                              // nicht ueber sich selbst
    const q = audioCtx.createBufferSource(), g = audioCtx.createGain(); g.gain.value = 0.55; q.buffer = hornBuf; q.connect(g); g.connect(audioCtx.destination); q.start();
    hornBis = audioCtx.currentTime + hornBuf.duration * 0.9; return;
  }
  try {
    const t = audioCtx.currentTime, lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(audioCtx.destination);
    for(const f of [98, 147]){ const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sawtooth'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.15); g.gain.setValueAtTime(0.07, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.6);
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + 1.7); }
  } catch(e){}
}

// ============================================================================================================================
// Hinweise (oben Mitte)
// ============================================================================================================================
let hinwEl = null, hinwT = 0;
// Seit 04.11.2026 (Live-Wunsch: das Spiel spielen meist Kinder, die nicht lesen koennen) keine Texthinweise mehr – die gelben Y-Zeichen
// und Ringe zeigen, wo es weitergeht. Die Aufrufe bleiben stehen (falls Texte einmal wiederkommen).
const HINWEISE_AN = false;
function hinweis(t, s){
  if(!HINWEISE_AN) t = '';
  if(!hinwEl){ hinwEl = document.createElement('div');
    hinwEl.style.cssText = 'position:absolute;left:50%;top:70px;transform:translateX(-50%);max-width:min(640px,90vw);width:max-content;padding:10px 16px;border-radius:12px;'
      + 'background:rgba(0,0,0,.66);color:#fff;font:700 18px/1.35 system-ui,sans-serif;text-align:center;z-index:21;pointer-events:none;display:none;';
    document.body.appendChild(hinwEl); }
  if(!t){ hinwEl.style.display = 'none'; hinwT = 0; hinwEl._t = ''; return; }
  hinwEl.innerHTML = t; hinwEl._t = t; hinwEl.style.display = 'block'; hinwT = s || 6;
}

// ============================================================================================================================
// Zu Fuss am Hafen: Kranfuss (Y), Gangway (Y)
// ============================================================================================================================
function amHafen(){
  if(!eva || !eva.group || eva.boat || eva.rover || eva.jet || locale !== 'earth') return null;
  const p = eva.group.position, K = hafenBei(p.x, p.z, 200); if(!K) return null;
  K.amKran = p.y > KAI_Y - 0.6 && rechteckAbst(K.hx, K.hz, -4, 8, -6, 6) < 6;
  K.amGang = p.y > KAI_Y - 0.6 && Math.hypot(K.hx - (KAI_X - 2.5), K.hz - GANG_Z) < 5;
  return K;
}
const evaBoardYHafen = evaBoardY;
evaBoardY = function(){
  if(kran.aktiv){ kranAussteigen(); return; }
  if(fahrt.aktiv){ const K = anlegeZiel(); if(K) anlegen(K); else hinweis('Zum Anlegen langsam (unter 7 km/h) an den freien Liegeplatz fahren – der Pfeil zeigt ihn.', 5); return; }
  const K = amHafen();
  if(K && K.amKran){
    if(kranMoeglich(K.nr)){ kranEinsteigen(K); return; }
    if(beladen(K.nr)){ hinweis('Das Schiff ist schon beladen – geh zur Gangway (gelbes Y) und steig ein!', 5); return; }
    hinweis(ST[K.nr] && ST[K.nr].schiff === 'weg' ? 'Der Liegeplatz ist frei – hier legt bald ein Schiff an. Bring eins her!' : 'Hier sind gerade keine Container zum Laden.', 5); return;
  }
  if(K && K.amGang && schiffDa(K.nr)){ schiffEinsteigen(K); return; }   // seit 04.11.2026: auch leer oder teilbeladen (Laden und Fahren unabhaengig)
  return evaBoardYHafen.apply(this, arguments);
};
const yZusatzHafen = FS.yZusatz, _yv = new THREE.Vector3();
FS.yZusatz = function(){
  if(locale === 'earth'){
    if(kran.aktiv) return false;
    if(fahrt.aktiv) return anlegeZiel() ? _yv.set(fahrt.x, 36, fahrt.z) : false;
    const K = amHafen();
    if(K && K.amKran && kranMoeglich(K.nr)){ const p = welt(K, -6, 0); return _yv.set(p.x, KAI_Y + 5, p.z); }
    if(K && K.amGang && schiffDa(K.nr)){ const p = welt(K, KAI_X - 1, GANG_Z); return _yv.set(p.x, KAI_Y + 4, p.z); }
  }
  return yZusatzHafen ? yZusatzHafen.apply(this, arguments) : null;
};
const buttonBHafen = buttonB;
buttonB = function(){
  if(kran.aktiv){ kranB(); return; }
  if(fahrt.aktiv){ horn(); return; }
  return buttonBHafen.apply(this, arguments);
};
// Im Kran / im Schiff: die Figur steht still (unsichtbar); sonst wie bisher. Nach einer langen Fahrt haelt die EVA-Leine der Engine
// (EVA_MAX_DIST um den abgestellten Flieger) die Figur nicht fest: dafuer gilt die Leine hier kurz um die Figur selbst.
// Radar im Frachtschiff (Live-Wunsch 04.11.2026: "das Frachtschiff ist ein eigenes Fahrzeug, das Radar soll die Zielstadt zeigen"):
// eigenes Symbol Boot, Ziel = Liegeplatz der naechsten Kopie der Zielstadt (flugspiel_neu.js footTargets/hudKlassen fragen FS.hafen)
const radarEigenArtHafen = radarEigenArt;
radarEigenArt = function(){ return fahrt.aktiv ? 'boot' : radarEigenArtHafen.apply(this, arguments); };
function radarZiel(){ if(!fahrt.aktiv) return null; const K = kopieNah(fahrt.ziel, fahrt.x, fahrt.z); if(!K) return null; const b = welt(K, SCHIFF_X, 0); return { x: b.x, z: b.z }; }
const updateEvaHafen = updateEva, _pa = new THREE.Vector3();
updateEva = function(dt, inp){
  if(eva && eva.group && kran.aktiv){ kranSchritt(dt || 0, inp || {}); return; }
  if(eva && eva.group && fahrt.aktiv){
    fahren(dt || 0); fahrtStellen();
    eva.group.position.set(fahrt.x, 3, fahrt.z); eva.group.visible = false; eva.vy = 0; eva.onGround = true;
    eva.yaw = fahrt.psi - Math.PI;                                       // Radar (Engine: Kurs = eva.yaw + PI) dreht mit dem Schiff
    return;
  }
  if(FS.leineFrei && eva && eva.planeAt && eva.group && !eva.boat && !eva.rover && !eva.jet){
    const MAXD = typeof EVA_MAX_DIST !== 'undefined' ? EVA_MAX_DIST : 4000, p = eva.group.position;
    if(Math.hypot(p.x - eva.planeAt.x, p.z - eva.planeAt.z) < MAXD * 0.7) FS.leineFrei = false;
    else {
      _pa.copy(eva.planeAt); eva.planeAt.copy(p);
      try { return updateEvaHafen.apply(this, arguments); }
      finally { if(eva && eva.planeAt){ eva.planeAt.copy(_pa); state.pos.copy(_pa); } }
    }
  }
  if(!eva) FS.leineFrei = false;
  return updateEvaHafen.apply(this, arguments);
};
if(typeof addEventListener === 'function') addEventListener('keydown', e => { if(e.code === 'KeyP' && !e.repeat && kran.aktiv){ kran.plan = !kran.plan; planZeigen(); } });

// ============================================================================================================================
// Jedes Bild (nach der Kamera der Engine)
// ============================================================================================================================
let bild = 0, dpadVor = false, zuletztNah = 0;
function schritt(dt){
  bild++;
  if(hinwT > 0){ hinwT -= dt; if(hinwT <= 0) hinweis(''); }
  if(bild % 30 === 0) for(const [k, I] of instanzen) if(islandCells.get(k) !== I.insel && bild - I.geboren > 10) instanzen.delete(k);
  if(locale !== 'earth' || !eva){
    if(kran.aktiv){ kran.aktiv = false; kran.haengt = null; if(eva && eva.group) eva.group.visible = true; geaendert(kran.nr); }
    if(fahrt.aktiv) fahrtAbbrechen();
    kranHud(); planZeigen(); fahrtAnzeige();
    return;
  }
  if(kran.aktiv){
    const gp = gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
    const d = !!(gp && gp.buttons[14] && gp.buttons[14].pressed);
    if(d && !dpadVor){ kran.plan = !kran.plan; }
    dpadVor = d;
    kranKamera(dt);
  }
  if(fahrt.aktiv){ if(fahrt.stossT > 0) fahrt.stossT -= dt; fahrtKamera(dt); }
  kranHud(); planZeigen(); fahrtAnzeige();
  // Erster Besuch am Hafen: kurzer Hinweis
  // (bis 04.11.2026 hier eine Ankuendigung beim Naeherkommen: "Ein Hafen! Am Kran ..." – entfernt, Live-Wunsch)
}
const camHafen = updateCamera;
updateCamera = function(){
  const r = camHafen.apply(this, arguments);
  try { schritt(typeof dtCam !== 'undefined' ? dtCam || 0 : 0.016); } catch(e){ console.warn('Hafen:', e); }
  return r;
};

// Inseln mit Hafen neu rechnen (Tuerme, Baeume, Laternen auf dem Kai weg)
FS.inselwelt.neuRechnen();
modelleLaden();
// Reset (Start/R): Schiffsfahrt und Kran beenden, sonst holte das Schiff die Figur im naechsten Bild wieder an Bord (unsichtbar);
// man landet wie nach jedem Reset zu Fuss auf dem Rollweg einer Insel (fgr.js)
const resetPlaneHafen = resetPlane;
resetPlane = function(){
  if(fahrt.aktiv) fahrtAbbrechen();
  if(kran.aktiv){ kran.aktiv = false; kran.haengt = null; geaendert(kran.nr); }
  const r = resetPlaneHafen.apply(this, arguments);
  if(eva && eva.group) eva.group.visible = true;
  return r;
};
FS.hafen = { ringZonen, radarZiel, ST, kran, fahrt, instanzen, platzVon, haefen, hafenBei, welt, kopieNah, anlegeZiel, anstoesse, hakenPos, steht, ruhig, hoeheUeberGrund,
  greifbar, LUECKEN, STAPEL, PLAETZE, KAI_X, KAI_Y, KAI_IN, RAMPE_IN, KAI_L, SCHIFF_X, GANG_Z, RUMPF, vorlage,
  _intern: { kranB, autoGreifen, kranEinsteigen, kranAussteigen, schiffEinsteigen, anlegen, trifftHafen, kaiHoehe, aufKaiFlaeche, hinweisText: () => hinwEl ? hinwEl._t : '' } };
})();
