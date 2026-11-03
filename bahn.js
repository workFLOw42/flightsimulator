// Flugspiel – Inselwelt Phase 5 (INSELWELT_KONZEPT.md Abschnitt 6): Gleisnetz zum Anschauen. Laedt nach inselwelt.js.
//
// Ring im Uhrzeigersinn durch alle 16 Inseln (RING, Reihenfolge um die Kachelmitte), Express zwischen den drei Staedten 4 -> 15 -> 9 -> 4.
// Je Insel faehrt das Gleis gerade vom Strand Richtung Vorgaenger zum Strand Richtung Nachfolger. Wo es die Landebahn samt Anflug
// (|x| < 72 m), den Fuji oder eine fremde Insel kreuzt, liegt es im Tunnel (unter der Erde, mit Portalen); der Bahnhof steht auf dem
// laengsten Stueck an der Oberflaeche. Ueber das Wasser abwechselnd: hohe Bruecke (Pylonen, Fahrbahn bis BR_H ueber dem Meer, darunter
// passen die Schiffe), Glastunnel am Meeresgrund, oder Oeresund (Bruecke -> kuenstliche Insel -> Tunnel). Steigung hoechstens STEIG.
// Gebaut wird stueckweise (STUECK Punkte) nur in der Naehe der Kamera, jeweils in der naechsten Kachelkopie (die Welt wiederholt sich).
// Grenzen: Bruecke, Pfeiler, Pylonen und Bahnsteige sind hart (hitsBuilding); inselwelt.js haelt Haeuser, Baeume, See usw. vom Gleis
// fern (FS.aufGleis). Die Fahrt selbst (Zug, Weichen, Ein-/Aussteigen) kommt in Phase 6.
(function(){
'use strict';
const FS = window.FS_NEU; if(!FS || !FS.archipel){ console.warn('bahn.js: FS_NEU.archipel fehlt'); return; }
const AR = FS.archipel, TK = AR.KACHEL * CELL;
const RING = [5, 1, 2, 6, 3, 4, 7, 8, 12, 16, 15, 11, 14, 13, 10, 9];
const EXPRESS = [4, 15, 9];
const RING_ART = ['bruecke', 'glas', 'oeresund', 'glas', 'bruecke', 'oeresund', 'glas', 'bruecke', 'glas', 'oeresund', 'bruecke', 'glas', 'oeresund', 'bruecke', 'glas', 'bruecke'];
const EXPRESS_ART = ['bruecke', 'glas', 'oeresund'];
const DS = 5, STUECK = 80, SICHT = 2600;                      // m je Punkt · Punkte je Baustueck (400 m) · Bauweite
const Y_BODEN = ISLAND_Y + 0.35, Y_ERDE = -14, Y_GLAS = -24, BR_H = 62, STEIG = 0.11, KORRIDOR = 72, BAHNSTEIG = 150;
const inselNr = (nr) => { const e = AR.ARCHIPEL[nr - 1]; return { nr, e, x: (e.zelle[0] + e.d[0]) * CELL, z: (e.zelle[1] + e.d[1]) * CELL, r: e.r }; };
const ALLE = AR.ARCHIPEL.map((e, i) => inselNr(i + 1));
// Insel unter einem Punkt (Kachel 0): { I, lx, lz } oder null (mit Strand)
function inselBei(x, z){
  for(const I of ALLE){ const lx = x - I.x, lz = z - I.z; if(lx * lx + lz * lz < (I.r * 1.12) ** 2) return { I, lx, lz }; }
  return null;
}
// Ist dieser Punkt einer Insel fuer ein Gleis an der Oberflaeche gesperrt? (Bahn/Anflug, Fuji, fremde Insel, Strand ist frei)
function gesperrt(h, eigene){
  if(!eigene.includes(h.I.nr)) return true;                                   // fremde Insel: unten durch
  if(h.I.e.godzilla) return true;
  if(Math.hypot(h.lx, h.lz) > h.I.r * 0.97) return false;                     // Strand
  if(Math.abs(h.lx) < KORRIDOR) return true;                                  // Landebahn samt Anflug, Vorfeld, Terminal
  const cx = Math.round(h.I.x / CELL), cz = Math.round(h.I.z / CELL);
  const f = (islandBuildings(cx, cz) || []).find(b => b.fuji);
  if(f && Math.hypot(h.lx - f.x, h.lz - f.z) < 30 + f.r1 * 50 + 12) return true;
  return false;
}
// Eine Linie (Liste von Inselnummern, geschlossen) zu Punkten: gerade Stuecke, dann Ecken gerundet (der 75-m-Zug faehrt durch Kurven),
// dann je Punkt die Art (Boden, Tunnel, Bruecke, Glas, kuenstliche Insel) und der Hoehenverlauf
function linieBauen(folge, arten){
  const P = [];
  for(let k = 0; k < folge.length; k++){
    const I = inselNr(folge[k]), V = inselNr(folge[(k - 1 + folge.length) % folge.length]), N = inselNr(folge[(k + 1) % folge.length]);
    const ein = norm(V.x - I.x, V.z - I.z), aus = norm(N.x - I.x, N.z - I.z), nein = norm(I.x - N.x, I.z - N.z);
    const E = { x: I.x + ein.x * I.r * 1.06, z: I.z + ein.z * I.r * 1.06 }, X = { x: I.x + aus.x * I.r * 1.06, z: I.z + aus.z * I.r * 1.06 };
    const N2 = { x: N.x + nein.x * N.r * 1.06, z: N.z + nein.z * N.r * 1.06 };
    strecke(P, E.x, E.z, X.x, X.z, 'insel', [I.nr]);
    strecke(P, X.x, X.z, N2.x, N2.z, arten[k % arten.length], [I.nr, N.nr]);
  }
  runden(P, true);
  for(const p of P) einordnen(p);
  hoehen(P, true, () => false);
  return P;
}
function norm(x, z){ const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; }
function strecke(P, ax, az, bx, bz, art, eigene){
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / DS));
  for(let i = 0; i < n; i++){ const t = i / n; P.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, art, eigene, t }); }
}
// Ecken runden: gleitender Mittelwert der Lage (3 Durchlaeufe, +-6 Punkte), danach Richtung aus den Nachbarn
function runden(P, zu){
  const n = P.length;
  for(let r = 0; r < 3; r++){
    const X = P.map(p => p.x), Z = P.map(p => p.z);
    for(let i = 0; i < n; i++){ if(!zu && (i < 6 || i >= n - 6)) continue; let sx = 0, sz = 0;
      for(let k = -6; k <= 6; k++){ const j = zu ? (i + k + n) % n : i + k; sx += X[j]; sz += Z[j]; } P[i].x = sx / 13; P[i].z = sz / 13; }
  }
  richtungen(P, zu);
}
function richtungen(P, zu){
  const n = P.length;
  for(let i = 0; i < n; i++){ const a = P[zu ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[zu ? (i + 1) % n : Math.min(n - 1, i + 1)], u = norm(b.x - a.x, b.z - a.z); P[i].ux = u.x; P[i].uz = u.z; }
}
function einordnen(p){
  const h = inselBei(p.x, p.z);
  if(h){ if(gesperrt(h, p.eigene)){ p.soll = Y_ERDE; p.typ = 'erde'; p.nr = 0; } else { p.soll = Y_BODEN; p.typ = 'boden'; p.nr = h.I.nr; } return; }
  p.nr = 0;
  if(p.art === 'bruecke'){ p.soll = BR_H; p.typ = 'bruecke'; }
  else if(p.art === 'glas'){ p.soll = Y_GLAS; p.typ = 'glas'; }
  else if(p.art === 'oeresund'){ p.soll = p.t < 0.47 ? BR_H : p.t > 0.53 ? Y_GLAS : Y_BODEN; p.typ = p.t < 0.47 ? 'bruecke' : p.t > 0.53 ? 'glas' : 'kunst'; p.kunst = p.typ === 'kunst'; }
  else { p.soll = BR_H; p.typ = 'bruecke'; }
}
// Hoehenverlauf: Ziele mit begrenzter Steigung verbinden (vor- und rueckwaerts); Bodenpunkte und feste Punkte bleiben
function hoehen(P, zu, fest){
  const n = P.length, y = P.map(p => p.y !== undefined && fest(p) ? p.y : p.soll), d = STEIG * DS, frei = (i) => P[i].typ !== 'boden' && !fest(P[i]);
  for(let r = 0; r < 2; r++){
    if(zu){ for(let i = 1; i < 2 * n; i++){ const a = (i - 1) % n, b = i % n; if(frei(b)) y[b] = Math.min(Math.max(y[b], y[a] - d), y[a] + d); }
            for(let i = 2 * n - 2; i >= 0; i--){ const a = (i + 1) % n, b = i % n; if(frei(b)) y[b] = Math.min(Math.max(y[b], y[a] - d), y[a] + d); } }
    else { for(let i = 1; i < n; i++) if(frei(i)) y[i] = Math.min(Math.max(y[i], y[i - 1] - d), y[i - 1] + d);
           for(let i = n - 2; i >= 0; i--) if(frei(i)) y[i] = Math.min(Math.max(y[i], y[i + 1] - d), y[i + 1] + d); }
  }
  for(let i = 0; i < n; i++) P[i].y = y[i];
}
// Bahnhoefe: je Insel das laengste Bodenstueck, Bahnsteig in seiner Mitte
function bahnhoefe(P, linie){
  const B = [], n = P.length, stuecke = [];
  let i = 0;
  while(i < n){ if(P[i].typ === 'boden' && P[i].nr){ const a = i, nr = P[i].nr; while(i < n && P[i].typ === 'boden' && P[i].nr === nr) i++; stuecke.push({ a, b: i - 1, nr }); } else i++; }
  const best = {};
  for(const s of stuecke) if(!best[s.nr] || s.b - s.a > best[s.nr].b - best[s.nr].a) best[s.nr] = s;
  for(const nr in best){
    const s = best[nr], m = Math.floor((s.a + s.b) / 2), p = P[m], lang = Math.min(BAHNSTEIG, (s.b - s.a) * DS - 10);
    if(lang < 50) continue;
    B.push({ nr: +nr, i: m, x: p.x, z: p.z, ux: p.ux, uz: p.uz, lang, linie, stadt: !!inselNr(+nr).e.stadt });
  }
  return B;
}
const RING_P = linieBauen(RING, RING_ART);
const BAHNHOF = bahnhoefe(RING_P, 'ring');
// Express (Konzept: Weichen wie in SFG): nach dem Bahnhof einer Stadt laeuft das Express-Gleis WECHSEL Punkte (600 m) parallel neben dem
// Ring (rechts, EX_VERSATZ m) – dort waehlt man das Gleis –, dann quer zur naechsten Stadt, dort wieder WECHSEL Punkte parallel bis kurz
// vor deren Bahnhof, wo es von selbst aufs Hauptgleis zurueckfuehrt. Je Stadtpaar ein offenes Stueck: { P, vonRing, bisRing }.
const WECHSEL = 120, EX_VERSATZ = 9, VOR_BF = 14;
function expressBauen(){
  const S = EXPRESS.map(nr => BAHNHOF.find(b => b.nr === nr)).filter(Boolean), n = RING_P.length, out = [];
  if(S.length < 2) return out;
  for(let k = 0; k < S.length; k++){
    const A = S[k], B = S[(k + 1) % S.length], P = [];
    const parallel = (von, anz) => { for(let j = 0; j < anz; j++){ const r = RING_P[(von + j) % n];
      P.push({ x: r.x - r.uz * EX_VERSATZ, z: r.z + r.ux * EX_VERSATZ, y: r.y, typ: r.typ, nr: r.nr, art: r.art, eigene: r.eigene, t: r.t, fest: true, ring: (von + j) % n }); } };
    const a0 = (A.i + VOR_BF) % n, b0 = (B.i - VOR_BF - WECHSEL + n) % n;
    parallel(a0, WECHSEL);
    const p1 = P[P.length - 1], q0 = RING_P[b0], q = { x: q0.x - q0.uz * EX_VERSATZ, z: q0.z + q0.ux * EX_VERSATZ };
    const mitte = []; strecke(mitte, p1.x, p1.z, q.x, q.z, EXPRESS_ART[k % EXPRESS_ART.length], [A.nr, B.nr]);
    mitte.shift(); for(const p of mitte){ einordnen(p); P.push(p); }
    parallel(b0, WECHSEL);
    // Uebergaenge zwischen Parallel- und Querstueck runden (nur das Querstueck bewegt sich), dann Richtungen und Hoehen
    const X = P.map(p => p.x), Z = P.map(p => p.z);
    for(let r = 0; r < 3; r++) for(let i = 6; i < P.length - 6; i++){ if(P[i].fest) continue; let sx = 0, sz = 0;
      for(let j = -6; j <= 6; j++){ sx += X[i + j]; sz += Z[i + j]; } P[i].x = sx / 13; P[i].z = sz / 13; X[i] = P[i].x; Z[i] = P[i].z; }
    richtungen(P, false);
    for(const p of P) if(!p.fest) einordnen(p);
    hoehen(P, false, (p) => !!p.fest);
    out.push({ P, von: A.nr, nach: B.nr, vonRing: a0, bisRing: (b0 + WECHSEL - 1) % n });
  }
  return out;
}
const EXPRESS_TEILE = expressBauen();
const LINIEN = { ring: RING_P };
EXPRESS_TEILE.forEach((t, k) => { LINIEN['express' + k] = t.P; });
FS.bahn = { LINIEN, BAHNHOF, RING, EXPRESS, EXPRESS_TEILE, TK, DS, WECHSEL, EX_VERSATZ, Y_BODEN };
// (FS.aufGleis steht weiter unten; danach rechnet inselwelt.js seine Inseln neu: FS.inselwelt.neuRechnen)

// ---- Freihalten (fuer inselwelt.js) und Grenzen -----------------------------------------------------------------------------
// Raster (Kachel 0, 50 m) mit allen Punkten an der Oberflaeche (Gleisbett + Bahnsteige) und allen Bruecken-/Pfeilerpunkten
const RASTER = new Map(), RZ = 50, NG = Math.round(TK / RZ);
const inKachel = (v) => ((v % TK) + TK) % TK, umlauf = (d) => d - Math.round(d / TK) * TK;
const rk = (gx, gz) => (((gx % NG) + NG) % NG) + ',' + (((gz % NG) + NG) % NG);
function eintragen(p, art, r){ const x = inKachel(p.x), z = inKachel(p.z), k = rk(Math.floor(x / RZ), Math.floor(z / RZ)); (RASTER.get(k) || RASTER.set(k, []).get(k)).push({ x, z, y: p.y, art, r }); }
for(const L of Object.values(LINIEN)) L.forEach((p, i) => {
  if(p.typ === 'boden') eintragen(p, 'boden', 3);
  else if(p.y > ISLAND_Y + 3 && !inselBei(p.x, p.z)){ eintragen(p, 'bruecke', 5); if(i % 12 === 0 && p.typ === 'bruecke' && p.y > ISLAND_Y + 6) eintragen(p, 'pfeiler', 2.6); }
});
for(const b of BAHNHOF) for(let s = -b.lang / 2; s <= b.lang / 2; s += 5) for(const q of [-6, 6]) eintragen({ x: b.x + b.ux * s - b.uz * q, z: b.z + b.uz * s + b.ux * q, y: Y_BODEN }, 'steig', 4.5);
function nahe(x, z, f){
  const X = inKachel(x), Z = inKachel(z), gx = Math.floor(X / RZ), gz = Math.floor(Z / RZ);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const L = RASTER.get(rk(gx + dx, gz + dz)); if(!L) continue;
    for(const q of L) if(f(q, q.x + umlauf(X - q.x), q.z + umlauf(Z - q.z))) return true;
  }
  return false;
}
// Liegt ein Punkt (Weltkoordinaten) naeher als rand am Gleis an der Oberflaeche oder am Bahnsteig?
FS.aufGleis = (x, z, rand) => nahe(x, z, (q, X, Z) => (q.art === 'boden' || q.art === 'steig') && Math.hypot(X - q.x, Z - q.z) < q.r + (rand || 0));
if(FS.inselwelt && FS.inselwelt.neuRechnen) FS.inselwelt.neuRechnen();
// harte Grenze: Bruecke (Fahrbahn und Pfeiler), Pylonen
function trifftBahn(x, y, z){
  return nahe(x, z, (q, X, Z) => {
    const d = Math.hypot(X - q.x, Z - q.z);
    if(q.art === 'bruecke') return d < q.r && y < q.y + 2 && y > q.y - 3;
    if(q.art === 'pfeiler') return d < q.r && y < q.y;
    return false;
  });
}
const evaFootYBahn = evaFootY;
evaFootY = function(x, z){ const y = evaFootYBahn.apply(this, arguments);
  if(locale === 'earth' && nahe(x, z, (q, X, Z) => q.art === 'steig' && Math.hypot(X - q.x, Z - q.z) < 2.6)) return Math.max(y, Y_BODEN - 0.35 + 1.1);
  return y; };
const hitsBahnVorher = hitsBuilding;
hitsBuilding = function(x, y, z){ if(hitsBahnVorher.apply(this, arguments)) return true; return locale === 'earth' && trifftBahn(x, y, z); };

// ---- Bauen ------------------------------------------------------------------------------------------------------------------
const MAT = {
  schiene: new THREE.MeshLambertMaterial({ color: 0x5a5f66 }), schwelle: new THREE.MeshLambertMaterial({ color: 0x6b5442 }),
  bett: new THREE.MeshLambertMaterial({ color: 0x8b8378 }), beton: new THREE.MeshLambertMaterial({ color: 0xc9cbcd }),
  pylon: new THREE.MeshLambertMaterial({ color: 0xe8e9ea }), seil: new THREE.LineBasicMaterial({ color: 0xdddddd }),
  glas: new THREE.MeshLambertMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
  glasRing: new THREE.MeshLambertMaterial({ color: 0xd0d6dc }), portal: new THREE.MeshLambertMaterial({ color: 0x8f9398 }),
  sand: new THREE.MeshLambertMaterial({ color: 0xd9c98f }), dach: new THREE.MeshLambertMaterial({ color: 0x5c6670 }),
  steig: new THREE.MeshLambertMaterial({ color: 0xb7b2a6 }) };
// Band entlang der Punkte (Breite b, Hoehe ueber den Punkten dy): ein Streifen mit Stuetzpunkten an jedem Punkt (gekruemmter Horizont)
function band(Q, b, dy, nurTyp){
  const P = [], I = [];
  Q.forEach((p, i) => { const qx = -p.uz * b / 2, qz = p.ux * b / 2; P.push(p.x - qx, p.y + dy, p.z - qz, p.x + qx, p.y + dy, p.z + qz); });
  for(let i = 0; i < Q.length - 1; i++){ if(nurTyp && !(nurTyp(Q[i]) && nurTyp(Q[i + 1]))) continue; const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  if(!I.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// Roehre entlang der Punkte (Glastunnel)
function roehre(Q, r, nurTyp){
  const P = [], I = [], N = 10;
  Q.forEach(p => { for(let k = 0; k < N; k++){ const w = k / N * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r;
    P.push(p.x - p.uz * c, p.y + 2.2 + s, p.z + p.ux * c); } });
  for(let i = 0; i < Q.length - 1; i++){ if(!(nurTyp(Q[i]) && nurTyp(Q[i + 1]))) continue;
    for(let k = 0; k < N; k++){ const a = i * N + k, b = i * N + (k + 1) % N, c = a + N, d = b + N; I.push(a, c, b, b, c, d); } }
  if(!I.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// Flora und Fauna am Glastunnel (Konzept: "links und rechts der Roehre Seegras, Korallen, Steine und Fischschwaerme gezielt entlang der
// Strecke"): je Seite in 6..16 m Abstand, je Baustueck eine InstancedMesh je Art (Farben je Instanz), Schwaerme als Gruppen, die sich drehen
const FLORA = { gras: new THREE.ConeGeometry(0.35, 3.2, 5), koralle: new THREE.IcosahedronGeometry(1, 0), stein: new THREE.DodecahedronGeometry(1, 0), fisch: new THREE.ConeGeometry(0.22, 0.9, 5) };
FLORA.fisch.rotateX(Math.PI / 2);
const FLORA_MAT = new THREE.MeshLambertMaterial({ color: 0xffffff });
const KORALLE = [0xff6f61, 0xffa94d, 0xf06292, 0xba68c8, 0xffd54f], GRAS = [0x2e7d32, 0x388e3c, 0x4caf50], STEIN = [0x6d6a64, 0x857f74, 0x5a5650];
const FISCH = [0xffb300, 0x29b6f6, 0xef5350, 0xffee58, 0x66bb6a];
const schwaerme = [];
let zufallS = 1; const rnd = () => (zufallS = (zufallS * 16807) % 2147483647) / 2147483647;
function floraBauen(g, Q, a){
  const punkte = Q.filter((p, i) => p.typ === 'glas' && p.y < -6 && (a + i) % 3 === 0); if(!punkte.length) return;
  zufallS = 1 + a * 7919;
  const je = { gras: [], koralle: [], stein: [] };
  for(const p of punkte) for(const seite of [-1, 1]){
    const n = 2 + Math.floor(rnd() * 3);
    for(let k = 0; k < n; k++){
      const q = seite * (6 + rnd() * 10), l = (rnd() - 0.5) * 12, w = rnd(), art = w < 0.5 ? 'gras' : w < 0.82 ? 'koralle' : 'stein';
      je[art].push({ x: p.x - p.uz * q + p.ux * l, y: p.y - 1.6, z: p.z + p.ux * q + p.uz * l, s: art === 'gras' ? 0.7 + rnd() * 0.8 : 0.6 + rnd() * 1.4, d: rnd() * 6.28,
        f: (art === 'gras' ? GRAS : art === 'koralle' ? KORALLE : STEIN)[Math.floor(rnd() * 5) % (art === 'gras' ? 3 : art === 'koralle' ? 5 : 3)] });
    }
  }
  const m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for(const art in je){
    const L = je[art]; if(!L.length) continue;
    const im = new THREE.InstancedMesh(FLORA[art], FLORA_MAT, L.length);
    L.forEach((o, i) => { qd.setFromAxisAngle(ach, o.d); const sy = art === 'gras' ? o.s : o.s * 0.7;
      m4.compose(new THREE.Vector3(o.x, o.y + (art === 'gras' ? 1.6 * o.s : 0), o.z), qd, new THREE.Vector3(o.s, sy, o.s)); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHex(o.f)); });
    im.instanceMatrix.needsUpdate = true; if(im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; g.add(im);
  }
  // ein Schwarm je 20 Glaspunkte: 14 Fische auf einem Ring um die Roehre, der Ring dreht sich (bahnSchritt -> schwaermeDrehen)
  punkte.forEach((p, i) => { if(i % 7 !== 3) return;
    const sw = new THREE.Group(); sw.position.set(p.x, p.y + 2.2, p.z); sw.rotation.y = Math.atan2(p.ux, p.uz);
    const ring = new THREE.Group(); sw.add(ring);
    const im = new THREE.InstancedMesh(FLORA.fisch, FLORA_MAT, 14), farbe = FISCH[Math.floor(rnd() * FISCH.length)];
    for(let k = 0; k < 14; k++){ const w = k / 14 * Math.PI * 2, r = 9 + (k % 3) * 0.8; qd.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0);
      const pos = new THREE.Vector3(Math.cos(w) * r, Math.sin(w) * r * 0.6, (k % 4) * 0.8);
      const blick = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-Math.sin(w), Math.cos(w) * 0.6, 0).normalize());
      m4.compose(pos, blick, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k, m4); im.setColorAt(k, c.setHex(farbe)); }
    im.instanceMatrix.needsUpdate = true; if(im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false;
    ring.add(im); g.add(sw); schwaerme.push({ ring, g, v: (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.2) });
  });
}
const SCHWELLE = new THREE.BoxGeometry(2.6, 0.18, 0.3), PFEILER = new THREE.CylinderGeometry(1.6, 2.0, 1, 10), PORTAL = new THREE.BoxGeometry(9, 8, 2);
function stueckBauen(L, a, linie){
  const Q = L.slice(a, a + STUECK + 1); if(linie === 'ring' && a + STUECK >= L.length) Q.push(L[0]); if(Q.length < 2) return null;
  const g = new THREE.Group();
  const sicht = (p) => p.typ !== 'erde';
  const auf = (geo, mat) => { if(geo){ const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); } };
  auf(band(Q, 3.4, 0.0, (p) => p.typ === 'boden' || p.typ === 'kunst'), MAT.bett);                  // Schotterbett
  auf(band(Q, 9, -0.6, (p) => p.typ === 'bruecke' || (p.y > ISLAND_Y + 1 && p.typ !== 'erde')), MAT.beton);   // Bruecken-Fahrbahn
  for(const s of [-0.75, 0.75]){                                                                     // Schienen
    const R = Q.map(p => ({ x: p.x - p.uz * s, z: p.z + p.ux * s, y: p.y, ux: p.ux, uz: p.uz, typ: p.typ }));
    auf(band(R, 0.12, 0.32, sicht), MAT.schiene);
  }
  auf(roehre(Q, 4.6, (p) => p.typ === 'glas' && p.y < ISLAND_Y), MAT.glas);                                // Glastunnel
  // Schwellen alle 2 Punkte (10 m wirken bei der Geschwindigkeit wie ein Gleis; naeher ist mehr Last), Glasringe, Pfeiler, Portale
  const sch = Q.filter((p, i) => i % 1 === 0 && sicht(p)), m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0);
  if(sch.length){ const im = new THREE.InstancedMesh(SCHWELLE, MAT.schwelle, sch.length * 2);
    let k = 0; for(const p of sch) for(const o of [-1.25, 1.25]){ qd.setFromAxisAngle(ach, Math.atan2(p.ux, p.uz)); m4.compose(new THREE.Vector3(p.x + p.ux * o, p.y + 0.12, p.z + p.uz * o), qd, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k++, m4); }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im); }
  Q.forEach((p, i) => {
    const glob = a + i;
    if(p.typ === 'glas' && p.y < -2 && glob % 4 === 0){ const r = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.25, 6, 14), MAT.glasRing); r.position.set(p.x, p.y + 2.2, p.z); r.rotation.y = Math.atan2(p.ux, p.uz); g.add(r); }
    if(p.typ === 'bruecke' && p.y > ISLAND_Y + 6 && glob % 12 === 0){ const h = p.y + 30; const pf = new THREE.Mesh(PFEILER, MAT.beton); pf.scale.set(1, h, 1); pf.position.set(p.x, p.y - 0.8 - h / 2, p.z); g.add(pf); p.pfeiler = true; }
    const q = Q[i + 1], unten = (r) => r.y < ISLAND_Y - 1.5;
    if(q && unten(p) !== unten(q) && (inselBei(p.x, p.z) || inselBei(q.x, q.z))){
      const po = new THREE.Mesh(PORTAL, MAT.portal); po.position.set((p.x + q.x) / 2, ISLAND_Y + 3.5, (p.z + q.z) / 2); po.rotation.y = Math.atan2(p.ux, p.uz); g.add(po); }
    if(p.kunst && glob % 20 === 0){ const k = new THREE.Mesh(new THREE.CircleGeometry(70, 24), MAT.sand); k.rotation.x = -Math.PI / 2; k.position.set(p.x, ISLAND_Y - 0.1, p.z); g.add(k); }
  });
  floraBauen(g, Q, a);
  // Pylonen: in der Mitte jedes langen Brueckenstuecks ein A-Pylon (90 m) mit Seilen zur Fahrbahn
  for(let i = 0; i < Q.length; i++){ const p = Q[i], glob = a + i;
    if(p.typ !== 'bruecke' || p.y < BR_H - 1 || glob % 60 !== 30) continue;
    const pg = new THREE.Group(); pg.position.set(p.x, p.y, p.z); pg.rotation.y = Math.atan2(p.ux, p.uz);
    for(const s of [-1, 1]){ const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 92, 2.4), MAT.pylon); b.position.set(s * 6, 30, 0); b.rotation.z = -s * 0.09; pg.add(b); }
    const quer = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 2.4), MAT.pylon); quer.position.y = 62; pg.add(quer);
    const S = [];
    for(let k = 1; k <= 8; k++) for(const v of [-1, 1]) for(const s of [-1, 1]) S.push(s * 2.2, 70 - k * 2, 0, s * 4.4, 0, v * k * 16);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); pg.add(new THREE.LineSegments(sg, MAT.seil));
    g.add(pg);
    eintragen({ x: p.x, z: p.z, y: p.y + 70 }, 'bruecke', 8);
  }
  return g;
}
function bahnhofBauen(b){
  const g = new THREE.Group(); g.position.set(b.x, Y_BODEN - 0.35, b.z); g.rotation.y = Math.atan2(b.ux, b.uz);
  const e = inselNr(b.nr).e, dachFarbe = e.stil === 'asien' ? 0x3d434b : e.stil === 'wueste' ? 0xe3cba0 : 0x8c3a2b;
  for(const s of [-1, 1]){
    const st = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.1, b.lang), MAT.steig); st.position.set(s * 4.4, 0.55, 0); st.receiveShadow = true; g.add(st);
    const da = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, b.lang * 0.6), new THREE.MeshLambertMaterial({ color: dachFarbe })); da.position.set(s * 4.6, 4.8, 0); da.castShadow = true; g.add(da);
    for(let z = -b.lang * 0.28; z <= b.lang * 0.28; z += 12){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.7, 0.3), MAT.dach); p.position.set(s * 5.8, 2.95, z); g.add(p); }
    const schild = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.1, 5), new THREE.MeshBasicMaterial({ color: 0x1f4f8f })); schild.position.set(s * 6.2, 3.6, b.lang * 0.32); g.add(schild);
  }
  return g;
}

// ---- in der Naehe bauen, jeweils in der naechsten Kachelkopie ---------------------------------------------------------------------
const gebaut = new Map();                                       // Schluessel -> Gruppe
const naechsteKopie = (x, z, cx, cz) => ({ ox: Math.round((cx - x) / TK) * TK, oz: Math.round((cz - z) / TK) * TK });
function bahnSchritt(){
  if(locale !== 'earth'){ for(const [k, g] of gebaut){ scene.remove(g); gebaut.delete(k); } return; }
  const cp = camera.position, soll = new Set();
  for(const [name, L] of Object.entries(LINIEN)) for(let a = 0; a < L.length; a += STUECK){
    const m = L[Math.min(L.length - 1, a + STUECK / 2)], o = naechsteKopie(m.x, m.z, cp.x, cp.z);
    if(Math.hypot(m.x + o.ox - cp.x, m.z + o.oz - cp.z) > SICHT + STUECK * DS / 2) continue;
    const key = name + a + '|' + o.ox + '|' + o.oz; soll.add(key);
    if(!gebaut.has(key)){ const g = stueckBauen(L, a, name); if(g){ g.position.set(o.ox, 0, o.oz); scene.add(g); gebaut.set(key, g); } }
  }
  for(const b of BAHNHOF){ const o = naechsteKopie(b.x, b.z, cp.x, cp.z);
    if(Math.hypot(b.x + o.ox - cp.x, b.z + o.oz - cp.z) > SICHT) continue;
    const key = 'bf' + b.nr + '|' + o.ox + '|' + o.oz; soll.add(key);
    if(!gebaut.has(key)){ const g = bahnhofBauen(b); g.position.x += o.ox; g.position.z += o.oz; scene.add(g); gebaut.set(key, g); } }
  for(const [k, g] of gebaut) if(!soll.has(k)){ scene.remove(g); g.traverse(o => { if(o.geometry && o.geometry !== SCHWELLE && o.geometry !== PFEILER && o.geometry !== PORTAL && !Object.values(FLORA).includes(o.geometry)) o.geometry.dispose(); if(o.isInstancedMesh) o.dispose(); }); gebaut.delete(k); }
}
let takt = 0;
const camVorher = updateCamera;
updateCamera = function(){ const r = camVorher.apply(this, arguments); const dtB = typeof dtCam !== 'undefined' ? dtCam || 0 : 0; takt -= dtB;
  for(let i = schwaerme.length - 1; i >= 0; i--){ const S = schwaerme[i]; if(!S.g.parent){ schwaerme.splice(i, 1); continue; } S.ring.rotation.z += S.v * dtB; }
  if(takt <= 0){ takt = 0.5; try { bahnSchritt(); } catch(e){ console.warn('Bahn:', e); } } return r; };
FS.bahnInfo = () => ({ ring: LINIEN.ring.length * DS / 1000 + ' km', express: EXPRESS_TEILE.map(t => t.von + '>' + t.nach + ' ' + (t.P.length * DS / 1000).toFixed(1) + ' km').join(', '), bahnhoefe: BAHNHOF.map(b => b.nr + ':' + Math.round(b.lang)), gebaut: gebaut.size });
})();
