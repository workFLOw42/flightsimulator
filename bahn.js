// Flugspiel – Inselwelt Phase 5 (INSELWELT_KONZEPT.md Abschnitt 6): Gleisnetz zum Anschauen. Laedt nach inselwelt.js.
//
// Ring im Uhrzeigersinn durch alle 16 Inseln (RING, Reihenfolge um die Kachelmitte), Express zwischen den drei Staedten 4 -> 15 -> 9 -> 4.
// Je Insel faehrt das Gleis gerade vom Strand Richtung Vorgaenger zum Strand Richtung Nachfolger. Wo es die Landebahn samt Anflug
// (|x| < 72 m), den Fuji oder eine fremde Insel kreuzt, liegt es im Tunnel (unter der Erde, mit Portalen); der Bahnhof steht auf dem
// laengsten Stueck an der Oberflaeche. Ueber das Wasser abwechselnd: hohe Bruecke (Pylonen, Fahrbahn bis BR_H ueber dem Meer, darunter
// passen die Schiffe), Glastunnel am Meeresgrund, oder Oeresund (Bruecke -> kuenstliche Insel -> Tunnel). Steigung hoechstens STEIG.
// Gebaut wird stueckweise (STUECK Punkte) nur in der Naehe der Kamera, jeweils in der naechsten Kachelkopie (die Welt wiederholt sich).
// Grenzen: Bruecke, Pfeiler, Pylonen und Bahnsteige sind hart (hitsBuilding); inselwelt.js haelt Haeuser, Baeume, See usw. vom Gleis
// fern (FS.aufGleis). Die Fahrt selbst steht in zug.js.
// 04.11.2026 (Live-Befund): Glastunnel liegen auf dem Meeresgrund (seabedY, mindestens 6 m tief) samt Pflanzen und Steinen, die Pfeiler
// reichen bis zum Grund; die Tunneleingaenge an der Kueste liegen auf dem Strand (das Gleis geht schon auf der Insel in die Erde); jedes
// Portal steckt in einem kleinen Erdhuegel (vorher: Mauer, auf die man zufuhr), das Gleis taucht erst darin steil ab; Bruecken und
// Pylonen gedaempft (ueberstrahlten); Weichen an den Express-Abzweigen (Ueberleitung schraeg, Zunge, Stellantrieb, Signal).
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
const STEIG_ERDE = 0.3, STEIG_GLAS = 0.16, KUESTE_ERDE = 6;
const BF_X = KORRIDOR + 12, BF_HALB = 100, QUER_Z = 80;   // Bahnhof: Abstand zur Bahnmitte, halbe Laenge des geraden Stuecks   // Landtunnel unter dem Huegel steil · unter Wasser · Punkte vor dem Strand im Tunnel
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
  const rwH = Math.min(260, h.I.r * 1.4) / 2;
  if(Math.abs(h.lx) < KORRIDOR && Math.abs(h.lz) < rwH + 30) return true;     // Landebahn, Rollweg, Vorfeld (hinter dem Bahnende: ebenerdige Querung)
  { const cx0 = Math.round(h.I.x / CELL), cz0 = Math.round(h.I.z / CELL), L0 = islandBuildings(cx0, cz0) || [], rl = rocketLocal(cx0, cz0);
    if(L0.some(b => b.dorf && (b.dorf.art === 'terminal' || b.dorf.art === 'flugturm') && Math.abs(h.lx - b.x) < b.hw + 8 && Math.abs(h.lz - b.z) < b.hw + 8)) return true;
    if(rl && Math.hypot(h.lx - rl.x, h.lz - rl.z) < 20) return true; }
  const cx = Math.round(h.I.x / CELL), cz = Math.round(h.I.z / CELL);
  const f = (islandBuildings(cx, cz) || []).find(b => b.fuji);
  if(f && Math.hypot(h.lx - f.x, h.lz - f.z) < 30 + f.r1 * 50 + 12) return true;
  return false;
}
// Eine Linie (Liste von Inselnummern, geschlossen) zu Punkten: gerade Stuecke, dann Ecken gerundet (der 75-m-Zug faehrt durch Kurven),
// dann je Punkt die Art (Boden, Tunnel, Bruecke, Glas, kuenstliche Insel) und der Hoehenverlauf
function linieBauen(folge, arten){
  // Gleis auf jeder Insel gerade (Wunsch 04.11.2026: "lass die Gleise auf den Inseln gerade, abseits der Inseln ist genug Platz fuer schoene
  // Boegen"): parallel zur Landebahn bei x = -Vorfeldseite * BF_X, von Strand zu Strand, Bahnhof in der Mitte. Fahrtrichtung je Insel nach
  // der Lage von Vorgaenger und Nachfolger (z). Zwischen zwei Inseln ein weiter Bogen (Bezier, Tangenten entlang der Inselachsen).
  const ACH = folge.map((nr, k) => {
    const I = inselNr(nr), V = inselNr(folge[(k - 1 + folge.length) % folge.length]), N = inselNr(folge[(k + 1) % folge.length]);
    const pk = parkLocal(I.e.zelle[0], I.e.zelle[1]), x = I.x + (pk ? -pk.side : 1) * BF_X, zB = Math.sqrt(Math.max(0, (I.r * 1.06) ** 2 - BF_X * BF_X));
    // Fahrtrichtung: die mit dem kleineren Wendewinkel an beiden Inselenden (zum Vorgaenger hin und zum Nachfolger hin)
    const wink = (ax, az, bx, bz) => Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1))));
    const kosten = (d) => wink(0, d, N.x - x, N.z - (I.z + d * zB)) + wink((I.z - d * zB) - V.z === 0 ? 0 : x - V.x, (I.z - d * zB) - V.z, 0, d);
    const d = kosten(1) <= kosten(-1) ? 1 : -1;
    return { I, d, E: { x, z: I.z - d * zB }, X: { x, z: I.z + d * zB } };
  });
  const P = [];
  for(let k = 0; k < folge.length; k++){
    const a = ACH[k], b = ACH[(k + 1) % folge.length];
    const j0 = P.length; strecke(P, a.E.x, a.E.z, a.X.x, a.X.z, 'insel', [a.I.nr]);
    for(let j = j0; j < P.length; j++) if(Math.abs(P[j].z - a.I.z) < BF_HALB - 3) P[j].bf = a.I.nr;
    bogen(P, a.X, a.d, b.E, b.d, arten[k % arten.length], [a.I.nr, b.I.nr]);
  }
  runden(P, true);
  for(const p of P) einordnen(p);
kunstInsel(P);
  kuestenTunnel(P, true);
  hoehen(P, true, () => false);
  return P;
}
// vor (und hinter) jedem Glastunnel geht das Gleis schon auf der Insel in die Erde: der Eingang liegt auf dem Strand, nicht im Wasser
function kuestenTunnel(P, zu){
  const n = P.length;
  for(let i = 0; i < n; i++){ if(P[i].typ !== 'glas') continue;
    for(const s of [-1, 1]){ const j0 = zu ? (i + s + n) % n : i + s; if(j0 < 0 || j0 >= n || P[j0].typ === 'glas') continue;
      for(let k = 1; k <= KUESTE_ERDE; k++){ const j = zu ? (i + s * k + n * 4) % n : i + s * k; if(j < 0 || j >= n) break; const q = P[j];
        if(q.typ === 'glas') break; if(!inselBei(q.x, q.z)) continue; if(q.typ === 'boden'){ q.fest = false; q.typ = 'erde'; q.soll = Y_ERDE; q.nr = 0; q.kueste = true; } } } }
}
function bogen(P, X, dA, E, dB, art, eigene){
  const L = Math.hypot(E.x - X.x, E.z - X.z), k = 0.42 * L;
  const c = new THREE.CubicBezierCurve3(new THREE.Vector3(X.x, 0, X.z), new THREE.Vector3(X.x, 0, X.z + dA * k), new THREE.Vector3(E.x, 0, E.z - dB * k), new THREE.Vector3(E.x, 0, E.z));
  const n = Math.max(2, Math.round(c.getLength() / DS));
  const pts = c.getSpacedPoints(n);
  for(let i = 0; i < n; i++) P.push({ x: pts[i].x, z: pts[i].z, art, eigene, t: i / n });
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
// Glastunnel: Boden der Roehre 1,2 m ueber dem Meeresgrund, aber mindestens 6 m unter dem Meer (am flachen Strand im Grund vergraben)
function grundTunnel(x, z){ const g = typeof seabedY === 'function' ? seabedY(x, z) : Y_GLAS; return Math.min(g + 1.2, -8.5); }   // Dach (+6,8) mindestens 1,7 m unter Wasser
// In der Glasroehre: Kuestentunnel, Glasstrecke auf dem Meer unter 7 m (auch ueber der Fahrbahn, wo sie aus dem Wasser kommt) und das
// Abtauchen auf der kuenstlichen Insel. Bruecken kommen nie unter Wasser (sie ueberqueren fremde Inseln oben).
function inRoehre(p){ return !!p.kueste || (p.typ === 'glas' && p.y < ISLAND_Y + 7 && (p.kunst || !inselBei(p.x, p.z))); }
// Kuenstliche Insel (Oeresund): mindestens KUNST_L m flach (die Bruecke landet davor wie an einer echten Insel), auf den letzten
// KUNST_AB m davon taucht die Glasroehre schon ab – unter dem Sand, nicht auf offener See (04.11.2026: vorher war die Insel zu kurz,
// alle ihre Punkte lagen ueber 7 m und die Roehre stieg erst auf dem Meer ins Wasser).
const KUNST_L = 300, KUNST_AB = 70;
function kunstInsel(P){
  const n = P.length;
  for(let i = 0; i < n; i++){
    if(!P[i].kunst || (i > 0 && P[i - 1].kunst)) continue;
    let e = i; while(e + 1 < n && P[e + 1].kunst) e++;
    const fehlt = Math.max(0, Math.round(KUNST_L / DS) - (e - i + 1)), a = Math.max(0, i - Math.ceil(fehlt / 2)), b = Math.min(n - 1, e + Math.floor(fehlt / 2));
    const glasHinten = b + 1 < n && P[b + 1].typ === 'glas', ab = Math.round(KUNST_AB / DS);
    for(let j = a; j <= b; j++){ const p = P[j]; if(p.typ === 'boden' || p.typ === 'erde') continue;
      const tief = glasHinten ? j > b - ab : j < a + ab;
      p.kunst = true; p.kunstRand = j === a || j === b;
      if(tief){ p.typ = 'glas'; p.soll = grundTunnel(p.x, p.z); } else { p.typ = 'kunst'; p.soll = Y_BODEN; } }
    i = b;
  }
}
function einordnen(p){
  const h = inselBei(p.x, p.z);
  if(h && !p.eigene.includes(h.I.nr) && (p.art === 'bruecke' || (p.art === 'oeresund' && p.t < 0.5))){ p.soll = BR_H; p.typ = 'bruecke'; p.nr = 0; return; }   // ueber fremde Inseln hinweg
  if(h){ if(gesperrt(h, p.eigene)){ p.soll = Y_ERDE; p.typ = 'erde'; p.nr = 0; } else { p.soll = Y_BODEN; p.typ = 'boden'; p.nr = h.I.nr; } return; }
  p.nr = 0;
  if(p.art === 'bruecke'){ p.soll = BR_H; p.typ = 'bruecke'; }
  else if(p.art === 'glas'){ p.soll = grundTunnel(p.x, p.z); p.typ = 'glas'; }
  else if(p.art === 'oeresund'){ p.soll = p.t < 0.47 ? BR_H : p.t > 0.53 ? grundTunnel(p.x, p.z) : Y_BODEN; p.typ = p.t < 0.47 ? 'bruecke' : p.t > 0.53 ? 'glas' : 'kunst'; p.kunst = p.typ === 'kunst'; }
  else { p.soll = BR_H; p.typ = 'bruecke'; }
}
// Hoehenverlauf: Ziele mit begrenzter Steigung verbinden (vor- und rueckwaerts); Bodenpunkte und feste Punkte bleiben
function hoehen(P, zu, fest){
  for(const p of P) p.land = !!inselBei(p.x, p.z);
  const n = P.length, y = P.map(p => p.y !== undefined && fest(p) ? p.y : p.soll), frei = (i) => P[i].typ !== 'boden' && P[i].typ !== 'kunst' && !fest(P[i]);
  const stg = (a, b) => (P[a].land && P[b].land && (P[a].typ === 'erde' || P[b].typ === 'erde')) ? STEIG_ERDE : (P[a].typ === 'glas' || P[b].typ === 'glas') ? STEIG_GLAS : STEIG;
  const klemm = (b, a) => { const d = stg(a, b) * DS; y[b] = Math.min(Math.max(y[b], y[a] - d), y[a] + d); };
  for(let r = 0; r < 2; r++){
    if(zu){ for(let i = 1; i < 2 * n; i++){ const a = (i - 1) % n, b = i % n; if(frei(b)) klemm(b, a); }
            for(let i = 2 * n - 2; i >= 0; i--){ const a = (i + 1) % n, b = i % n; if(frei(b)) klemm(b, a); } }
    else { for(let i = 1; i < n; i++) if(frei(i)) klemm(i, i - 1);
           for(let i = n - 2; i >= 0; i--) if(frei(i)) klemm(i, i + 1); }
  }
  for(let i = 0; i < n; i++) P[i].y = y[i];
}
// Bahnhoefe: je Insel das laengste Bodenstueck, Bahnsteig in seiner Mitte
function bahnhoefe(P, linie){
  const B = [], n = P.length, stuecke = [];
  let i = 0;
  while(i < n){ if(P[i].typ === 'boden' && P[i].nr){ const a = i, nr = P[i].nr; while(i < n && P[i].typ === 'boden' && P[i].nr === nr) i++; stuecke.push({ a, b: i - 1, nr }); } else i++; }
  const best = {}, wert = (s) => (s.b - s.a) + (P.slice(s.a, s.b + 1).some(p => p.bf === s.nr) ? 1e6 : 0);   // das Stueck neben der Bahn zuerst
  for(const s of stuecke) if(!best[s.nr] || wert(s) > wert(best[s.nr])) best[s.nr] = s;
  for(const nr in best){
    const s = best[nr], bf = []; for(let j = s.a; j <= s.b; j++) if(P[j].bf === +nr) bf.push(j);
    const m = bf.length ? bf[Math.floor(bf.length / 2)] : Math.floor((s.a + s.b) / 2), p = P[m];   // Mitte des Stuecks neben der Landebahn
    const lang = Math.min(BAHNSTEIG, 2 * Math.min(m - s.a, s.b - m) * DS - 10);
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
const WECHSEL = 120, EX_VERSATZ = 9, VOR_BF = 32, WEICHE = 14;   // VOR_BF: hinter dem Bahnsteig (75 m) plus Weiche
function expressBauen(){
  // Seit 04.11.2026 (gerade Inselgleise): nach der Weiche hinter dem Stadtbahnhof laeuft das Express-Gleis rechts neben dem Ring ueber die
  // gerade Inselstrecke, bis der Ring die Insel verlaesst (Ende seines Bodenstuecks); von dort ein eigener weiter Bogen uebers Wasser zur
  // naechsten Stadt, wo es am selben Inselende wie der Ring ankommt und parallel bis zur Einmuendung vor dem Bahnhof laeuft.
  // (Vorher starr 600 m parallel: auf den grossen Stadtinseln reichte das bis in den Bogen des Rings ueber dem Wasser – 90-/130-Grad-Knicke.)
  const S = EXPRESS.map(nr => BAHNHOF.find(b => b.nr === nr)).filter(Boolean), n = RING_P.length, out = [];
  if(S.length < 2) return out;
  const ring = (i) => RING_P[((i % n) + n) % n];
  for(let k = 0; k < S.length; k++){
    const A = S[k], B = S[(k + 1) % S.length], P = [];
    const a0 = (A.i + VOR_BF) % n, bis = (B.i - VOR_BF - 1 + n) % n;
    let aE = 0; while(aE < 400 && ring(a0 + aE + 1).typ === 'boden') aE++;             // Parallelstueck auf Insel A (Punkte)
    let bS = 0; while(bS < 400 && ring(bis - bS - 1).typ === 'boden') bS++;             // ... und auf Insel B vor der Einmuendung
    const parallel = (von, anz) => { for(let j = 0; j < anz; j++){ const i = ((von + j) % n + n) % n, r = RING_P[i];
      P.push({ x: r.x - r.uz * EX_VERSATZ, z: r.z + r.ux * EX_VERSATZ, y: r.y, typ: r.typ, nr: r.nr, art: r.art, eigene: r.eigene, t: r.t, fest: true, ring: i }); } };
    parallel(a0, aE + 1);
    const p1 = P[P.length - 1], ra = ring(a0 + aE), rb = ring(bis - bS), q = { x: rb.x - rb.uz * EX_VERSATZ, z: rb.z + rb.ux * EX_VERSATZ };
    const mitte = []; bogenRichtung(mitte, p1, { x: ra.ux, z: ra.uz }, q, { x: rb.ux, z: rb.uz }, EXPRESS_ART[k % EXPRESS_ART.length], [A.nr, B.nr]);
    mitte.shift(); for(const p of mitte){ einordnen(p); P.push(p); }
    kunstInsel(P);
    parallel(bis - bS, bS + 1);
    richtungen(P, false);
    kuestenTunnel(P, false);
    hoehen(P, false, (p) => !!p.fest);
    out.push({ P, von: A.nr, nach: B.nr, vonRing: a0, bisRing: bis });
  }
  return out;
}
// Bogen mit beliebigen Anfangs-/Endrichtungen (Express): kubische Bezier, alle DS m
function bogenRichtung(P, X, uA, E, uB, art, eigene){
  // erst ANLAUF m gerade in Achsrichtung von der Insel weg, am Ziel ANLAUF m gerade in Achsrichtung auf die Insel zu – der weite Bogen liegt
  // dazwischen auf dem offenen Wasser (Wunsch 04.11.2026: "einen groesseren Bogen um die Insel, um dann sauber zusammen zu laufen")
  const ANLAUF = 300, Xa = { x: X.x + uA.x * ANLAUF, z: X.z + uA.z * ANLAUF }, Eb = { x: E.x - uB.x * ANLAUF, z: E.z - uB.z * ANLAUF };
  const gerade = (von, nach) => { const l = Math.hypot(nach.x - von.x, nach.z - von.z), m = Math.max(1, Math.round(l / DS)); for(let i = 0; i < m; i++) P.push({ x: von.x + (nach.x - von.x) * i / m, z: von.z + (nach.z - von.z) * i / m, art, eigene, t: 0 }); };
  gerade(X, Xa);
  const t0 = P.length;
  dubins(P, Xa, uA, Eb, uB, art, eigene);
  gerade(Eb, E); P.push({ x: E.x, z: E.z, art, eigene, t: 1 });
  for(let i = t0; i < P.length; i++) P[i].t = Math.min(1, (i - t0) / Math.max(1, P.length - t0 - ANLAUF / DS));   // Oeresund-Anteil nur im Bogen
}
// Kuerzester Weg mit Mindestradius R_EX zwischen zwei Lagen (Dubins: Bogen - Gerade - Bogen, alle vier Drehsinn-Kombinationen).
// Muss der Zug am Ziel entgegen seiner Anfahrt einfahren, wird daraus eine weite Schleife statt einer Haarnadel (04.11.2026: Bezier
// machte bei Insel 15 eine 63-Grad-Kehre auf 40 m).
const R_EX = 450;
function dubins(P, X, uA, E, uB, art, eigene){
  const R = R_EX, TAU = Math.PI * 2, mitte = (u, w) => ({ x: -w * R * u.z, z: w * R * u.x });      // Mittelpunkt relativ zum Punkt
  let best = null;
  for(const wA of [-1, 1]) for(const wB of [-1, 1]){
    const mA = mitte(uA, wA), mB = mitte(uB, wB), CA = { x: X.x + mA.x, z: X.z + mA.z }, CB = { x: E.x + mB.x, z: E.z + mB.z };
    const D = { x: CB.x - CA.x, z: CB.z - CA.z }, dd = Math.hypot(D.x, D.z), c = -(wB - wA) * R;
    if(dd * dd - c * c <= 1) continue;
    const lam = Math.sqrt(dd * dd - c * c), q = lam * lam + c * c, d = { x: (lam * D.x - c * D.z) / q, z: (lam * D.z + c * D.x) / q };
    const T1 = { x: CA.x + wA * R * d.z, z: CA.z - wA * R * d.x }, T2 = { x: CB.x + wB * R * d.z, z: CB.z - wB * R * d.x };
    const bogen = (C, a, b, w) => { const f0 = Math.atan2(a.z - C.z, a.x - C.x), f1 = Math.atan2(b.z - C.z, b.x - C.x); return { C, f0, w, D: (((f1 - f0) * w) % TAU + TAU) % TAU }; };
    const b1 = bogen(CA, X, T1, wA), b2 = bogen(CB, T2, E, wB), len = R * (b1.D + b2.D) + lam;
    if(!best || len < best.len) best = { len, b1, b2, T1, T2, lam };
  }
  if(!best){ bogenMitte(P, X, uA, E, uB, art, eigene); return; }
  const arc = (b) => { const m = Math.max(1, Math.round(R * b.D / DS)); for(let i = 0; i < m; i++){ const f = b.f0 + b.w * b.D * i / m; P.push({ x: b.C.x + R * Math.cos(f), z: b.C.z + R * Math.sin(f), art, eigene, t: 0 }); } };
  arc(best.b1);
  const m = Math.max(1, Math.round(best.lam / DS)); for(let i = 0; i < m; i++) P.push({ x: best.T1.x + (best.T2.x - best.T1.x) * i / m, z: best.T1.z + (best.T2.z - best.T1.z) * i / m, art, eigene, t: 0 });
  arc(best.b2);
}
function bogenMitte(P, X, uA, E, uB, art, eigene){
  const L = Math.hypot(E.x - X.x, E.z - X.z), k = 0.42 * L;
  const c = new THREE.CubicBezierCurve3(new THREE.Vector3(X.x, 0, X.z), new THREE.Vector3(X.x + uA.x * k, 0, X.z + uA.z * k),
    new THREE.Vector3(E.x - uB.x * k, 0, E.z - uB.z * k), new THREE.Vector3(E.x, 0, E.z));
  const m = Math.max(2, Math.round(c.getLength() / DS)), pts = c.getSpacedPoints(m);
  for(let i = 0; i < m; i++) P.push({ x: pts[i].x, z: pts[i].z, art, eigene, t: i / m });
}
// Querstueck nach dem Runden gleichmaessig neu verteilen (alle DS m): das Runden zog die Ecken an den Uebergaengen zum Parallelstueck
// zusammen, dort lagen 8 bis 14 m zwischen zwei Punkten (der Zug sprang). Die Parallelstuecke (fest) bleiben Punkt fuer Punkt erhalten.
function neuVerteilen(P){
  const a = P.findIndex(p => !p.fest), e = P.length - 1 - [...P].reverse().findIndex(p => !p.fest);
  if(a < 1 || e >= P.length - 1 || e <= a) return;
  const zug = P.slice(a - 1, e + 2), L = [0];
  for(let i = 1; i < zug.length; i++) L.push(L[i - 1] + Math.hypot(zug[i].x - zug[i - 1].x, zug[i].z - zug[i - 1].z));
  const gesamt = L[L.length - 1], n = Math.max(1, Math.round(gesamt / DS)), neu = [];
  for(let k = 1; k < n; k++){
    const w = gesamt * k / n; let i = 1; while(i < L.length - 1 && L[i] < w) i++;
    const f = (w - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), p = zug[i - 1], q = zug[i];
    neu.push(Object.assign({}, f < 0.5 ? p : q, { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, fest: false, ring: undefined }));
  }
  P.splice(a, e - a + 1, ...neu);
}
const EXPRESS_TEILE = expressBauen();
// Gemeinsame Bahnhofsstuecke (Wunsch 04.11.2026): am Express-Bahnhof von der Einmuendung (bisRing des ankommenden Teils) bis zur Weiche
// (vonRing des abfahrenden) bleibt das Bett grau – gefaerbt ist nur von Weiche zu Weiche (Ring gelb, Express blau)
for(const Tab of EXPRESS_TEILE){ const Tan = EXPRESS_TEILE.find(T => T.nach === Tab.von); if(!Tan) continue;
  const n = RING_P.length; let i = Tan.bisRing; for(let k = 0; k < n; k++){ RING_P[i].grau = true; if(i === Tab.vonRing) break; i = (i + 1) % n; } }
const LINIEN = { ring: RING_P };
EXPRESS_TEILE.forEach((t, k) => { LINIEN['express' + k] = t.P; });
FS.bahn = { LINIEN, BAHNHOF, RING, EXPRESS, EXPRESS_TEILE, TK, DS, WECHSEL, EX_VERSATZ, Y_BODEN, WEICHE };
// (FS.aufGleis steht weiter unten; danach rechnet inselwelt.js seine Inseln neu: FS.inselwelt.neuRechnen)

// ---- Freihalten (fuer inselwelt.js) und Grenzen -----------------------------------------------------------------------------
// Raster (Kachel 0, 50 m) mit allen Punkten an der Oberflaeche (Gleisbett + Bahnsteige) und allen Bruecken-/Pfeilerpunkten
const RASTER = new Map(), RZ = 50, NG = Math.round(TK / RZ);
const inKachel = (v) => ((v % TK) + TK) % TK, umlauf = (d) => d - Math.round(d / TK) * TK;
const rk = (gx, gz) => (((gx % NG) + NG) % NG) * 100000 + (((gz % NG) + NG) % NG);   // Zahl statt Text (31.12.2026: keine Wegwerf-Strings je Abfrage)
function eintragen(p, art, r){ const x = inKachel(p.x), z = inKachel(p.z), k = rk(Math.floor(x / RZ), Math.floor(z / RZ)); (RASTER.get(k) || RASTER.set(k, []).get(k)).push({ x, z, y: p.y, art, r }); }
for(const L of Object.values(LINIEN)) L.forEach((p, i) => {
  if(p.typ === 'boden') eintragen(p, 'boden', 3);
  else if(p.y > ISLAND_Y + 3 && !inselBei(p.x, p.z)){ eintragen(p, 'bruecke', 7.5); if(i % 12 === 0 && p.typ === 'bruecke' && p.y > ISLAND_Y + 6) eintragen(p, 'pfeiler', 2.6); }
  if(p.typ === 'bruecke' && p.y >= BR_H - 1 && i % 60 === 30) eintragen(p, 'pylon', 8);              // A-Pylon (92 m ueber der Fahrbahn)
  if(inRoehre(p)) eintragen(p, 'glas', 5);   // Glasroehre (Radius 4,6 m)
});
for(const L of Object.values(LINIEN)) L.forEach((p, i) => { const q = L[i + 1]; if(!q) return; const unten = (r) => r.y < ISLAND_Y - 1.5;
  if(unten(p) !== unten(q) && (inselBei(p.x, p.z) || inselBei(q.x, q.z)) && !p.kueste && !q.kueste){ const ux = unten(q) ? p.ux : -p.ux, uz = unten(q) ? p.uz : -p.uz, o = unten(q) ? p : q;
    for(const t of [10, 25, 40, 55]) eintragen({ x: o.x + ux * t, z: o.z + uz * t, y: ISLAND_Y + 9 }, 'huegel', 14); } });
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
FS.aufGleis = (x, z, rand) => nahe(x, z, (q, X, Z) => (q.art === 'boden' || q.art === 'steig' || q.art === 'huegel') && Math.hypot(X - q.x, Z - q.z) < q.r + (rand || 0));
// Hafen und Steg auf die dem Gleis abgewandte Seite (Live-Wunsch 04.11.2026: "man rauscht mitten durch das U-Boot, Gleise und Steg sollten
// sich nicht treffen"). Das Inselgleis verlaesst die Insel bei x = sT * BF_X am Nordstrand – genau dort, wo der Steg (Norden +-34 Grad)
// oft lag. Jetzt 20..37 Grad neben Norden auf der anderen Seite; Engine (harborLocal) und Steg (stegRahmen) rechnen mit demselben Winkel.
function hafenWinkel(cx, cz){ const pk = parkLocal(cx, cz), sT = pk ? -pk.side : 1; return -Math.PI / 2 - sT * (0.35 + cellRnd(cx, cz, 46) * 0.3); }
FS.hafenWinkel = hafenWinkel;
const harborLocalBahn = harborLocal;
if(typeof harborLocal === 'function') harborLocal = function(cx, cz){
  const e = FS.archipel && FS.archipel.inselAn(cx, cz); if(e && e.godzilla) return harborLocalBahn.apply(this, arguments);   // Insel 17: kein Hafen (inselwelt.js)
  const info = islandInfo(cx, cz), ang = hafenWinkel(cx, cz), rr = info.radius * 1.02;
  return { x: Math.cos(ang) * rr, z: Math.sin(ang) * rr, rot: ang + Math.PI / 2 };
};
if(FS.steg) FS.steg.clear();                                         // stegRahmen (flugspiel_neu.js) fragt FS.hafenWinkel und rechnet neu
if(FS.inselwelt && FS.inselwelt.neuRechnen) FS.inselwelt.neuRechnen();
// Kein Wasser in der Glasroehre: wo sie die Wasseroberflaeche schneidet (Strand, kuenstliche Insel, Uebergang von der Bruecke), blendet der
// Shader des Meeresgitters die Flaeche innerhalb der Roehre aus (wie seeMaske in inselwelt.js fuer die Seen). Je Bild die ROEHRE_N
// naechsten solchen Gleispunkte um die Kamera als Kreise (x, z, Radius der Roehre).
const ROEHRE_N = 48, ROEHRE_KREISE = { value: Array.from({ length: ROEHRE_N }, () => new THREE.Vector3()) };
const DURCHSTICH = [];
for(const L of Object.values(LINIEN)) L.forEach(p => { 
  if(inRoehre(p) && p.y - 1 < 1.5 && p.y + 7 > -1.5) DURCHSTICH.push(p); });
function roehreMaske(mat){
  if(!mat || mat.userData.roehreMaske) return;
  mat.userData.roehreMaske = true;
  const vorher = mat.onBeforeCompile, schluessel = mat.customProgramCacheKey;
  mat.onBeforeCompile = function(sh){
    if(vorher) vorher.apply(this, arguments);
    sh.uniforms.roehreKreise = ROEHRE_KREISE;
    if(sh.vertexShader.indexOf('vRoehreXZ') < 0) sh.vertexShader = 'varying vec2 vRoehreXZ;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vRoehreXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = 'uniform vec3 roehreKreise[ ' + ROEHRE_N + ' ];\nvarying vec2 vRoehreXZ;\n' + sh.fragmentShader.replace(/void main\(\)\s*\{/,
      'void main() {\n  for( int i = 0; i < ' + ROEHRE_N + '; i ++ ){ if( roehreKreise[ i ].z > 0.0 && distance( vRoehreXZ, roehreKreise[ i ].xy ) < roehreKreise[ i ].z ) discard; }');
  };
  mat.customProgramCacheKey = function(){ return (schluessel ? schluessel.apply(this, arguments) : '') + '|roehreMaske'; };
  mat.needsUpdate = true;
}
if(typeof ground !== 'undefined' && ground.material) roehreMaske(ground.material);
// Loch im Inselboden, wo die Roehre am Strand in den Grund geht (Live-Wunsch 04.11.2026: "ein Loch im Sand mit der Groesse des Tunnels,
// damit man nicht durch den Sand faehrt"): dieselben Kreise auf Sand, Gras und Wueste (gemeinsame Materialien aller Inseln)
if(typeof sandMat !== 'undefined') roehreMaske(sandMat);
if(typeof grassMat !== 'undefined') roehreMaske(grassMat);
if(FS.inselwelt && FS.inselwelt.wuesteMat) roehreMaske(FS.inselwelt.wuesteMat);
function roehreMaskeSchritt(){
  const cp = camera.position, nah = [];
  if(locale === 'earth') for(const p of DURCHSTICH){ const ox = Math.round((cp.x - p.x) / TK) * TK, oz = Math.round((cp.z - p.z) / TK) * TK, x = p.x + ox, z = p.z + oz, d = Math.hypot(x - cp.x, z - cp.z); if(d < 1500) nah.push([d, x, z]); }
  nah.sort((a, b) => a[0] - b[0]);
  ROEHRE_KREISE.value.forEach((v, i) => { const n = nah[i]; if(n) v.set(n[1], n[2], 4.4); else v.set(0, 0, 0); });
}
FS.bahn.durchstich = DURCHSTICH.length;
// Meeresgrund um die Unterwasserroehren plan (Wunsch 04.11.2026: "den Meeresboden rund um die Gleise plan machen"). Das Bodengitter der
// Engine hat 125 m Rasterschritt – eine schmale Glaettung neben der Roehre (vorher 22/48 m) lag zwischen seinen Punkten: die Funktion war
// flach, das sichtbare Gitter nicht (Pflanzen schwebten, die Roehre stach durch den Boden, beim Durchfahren blitzte es).
// Jetzt: unter jeder Roehre liegt ein eigener Grundstreifen (bis GB_FLACH m flach unter der Sohle, bis GB_RAND m schraeg auf GB_TIEF
// darunter), das Gitter liegt bis GG_FLACH m plan auf GB_TIEF und laeuft bis GG_AUS m ins Relief der Engine aus. Objekte (2 Argumente)
// bekommen die Hoehe des Streifens, das Gitter (3 Argumente) seine eigene.
// GB_TIEF: Rand des Streifens taucht unter das Gitter (GG_TIEF unter dem Gleis)
const GB_SOHLE = 2.4, GB_FLACH = 25, GB_RAND = 45, GB_TIEF = 10, GG_TIEF = 8.5, GG_FLACH = 180, GG_AUS = 320;
const grundPunkt = (p) => inRoehre(p) && p.y < -3 && (p.kunst || !inselBei(p.x, p.z));
// Naechster-Punkt-Feld (Kachel 0, Zellen GZ m): beim Laden einmal per Chamfer-Ausbreitung, danach je Abfrage nur die Punkte der 3x3
// Nachbarzellen (vorher Rastersuche ueber 320 m: 50 us je Abfrage, beim Neuaufbau des Gitters ~300 Abfragen je Bild).
const GZ = 20, GN = Math.ceil(TK / GZ), GX = [], GZz = [], GY = [];
for(const L of Object.values(LINIEN)) L.forEach((p) => { if(!grundPunkt(p)) return; GX.push(inKachel(p.x)); GZz.push(inKachel(p.z)); GY.push(p.y); });
const G_NAH = new Int32Array(GN * GN).fill(-1), G_D = new Float32Array(GN * GN).fill(1e9);
const gIdx = (i, j) => (((i % GN) + GN) % GN) * GN + (((j % GN) + GN) % GN);
function gAbst(k, i, j){ return Math.hypot(umlauf((i + 0.5) * GZ - GX[k]), umlauf((j + 0.5) * GZ - GZz[k])); }
for(let k = 0; k < GX.length; k++){ const i = Math.floor(GX[k] / GZ), j = Math.floor(GZz[k] / GZ), c = gIdx(i, j), d = gAbst(k, i, j); if(d < G_D[c]){ G_D[c] = d; G_NAH[c] = k; } }
if(GX.length) for(let r = 0; r < 3; r++) for(const dir of [1, -1]){
  for(let a = 0; a < GN; a++) for(let b = 0; b < GN; b++){
    const i = dir > 0 ? a : GN - 1 - a, j = dir > 0 ? b : GN - 1 - b, c = i * GN + j;
    for(const [di, dj] of [[-dir, 0], [0, -dir], [-dir, -dir], [-dir, dir]]){ const k = G_NAH[gIdx(i + di, j + dj)]; if(k < 0) continue;
      const d = gAbst(k, i, j); if(d < G_D[c] && d < GG_AUS + GZ * 2){ G_D[c] = d; G_NAH[c] = k; } }
  }
}
function grundNah(x, z){
  if(!GX.length) return null;
  const X = inKachel(x), Z = inKachel(z), i = Math.floor(X / GZ), j = Math.floor(Z / GZ);
  let bd = GG_AUS, best = -1;
  for(let di = -1; di <= 1; di++) for(let dj = -1; dj <= 1; dj++){ const k = G_NAH[gIdx(i + di, j + dj)]; if(k < 0) continue;
    const d = Math.hypot(umlauf(X - GX[k]), umlauf(Z - GZz[k])); if(d < bd){ bd = d; best = k; } }
  return best < 0 ? null : { d: bd, y: GY[best] };
}
const GRUND = { size: GX.length };
function grundStreifen(d, ty){ return d < GB_FLACH ? ty - GB_SOHLE : ty - GB_SOHLE - (GB_TIEF - GB_SOHLE) * glatt01((d - GB_FLACH) / (GB_RAND - GB_FLACH)); }
if(typeof seabedY === 'function'){
  const seabedVorher = seabedY;
  seabedY = function(x, z, islands){
    const y = seabedVorher.apply(this, arguments);
    if(locale !== 'earth' || !GRUND.size) return y;
    const g = grundNah(x, z); if(!g) return y;
    const plan = g.y - GG_TIEF;
    if(!islands && g.d < GB_RAND) return Math.max(plan, grundStreifen(g.d, g.y) - 0.3);   // Objekte: auf dem Grundstreifen (leicht eingesunken; am Rand auf dem Gitter)
    if(g.d < GG_FLACH) return plan;
    return plan + (y - plan) * glatt01((g.d - GG_FLACH) / (GG_AUS - GG_FLACH));
  };
  if(typeof seabedAtX !== 'undefined'){ seabedAtX = null; seabedAtZ = null; }          // Bodengitter neu rechnen
}
// Grundstreifen eines Streckenstuecks: je Punkt 6 Ecken quer (Rand schraeg, Mitte flach unter der Sohle)
const GB_QUER = [[-GB_RAND, GB_TIEF], [-GB_FLACH, GB_SOHLE], [0, GB_SOHLE], [GB_FLACH, GB_SOHLE], [GB_RAND, GB_TIEF]];
function grundBand(Q){
  const pos = [], idx = []; let lauf = 0;
  for(const p of Q){
    if(!grundPunkt(p)){ lauf = 0; continue; }
    const b = pos.length / 3;
    for(const [q, t] of GB_QUER) pos.push(p.x - p.uz * q, p.y - t, p.z + p.ux * q);
    if(lauf) for(let k = 0; k < GB_QUER.length - 1; k++){ const a = b - GB_QUER.length + k; idx.push(a, a + 1, b + k, a + 1, b + k + 1, b + k); }
    lauf++;
  }
  if(!idx.length) return null;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
function glatt01(t){ t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
// harte Grenze: Bruecke (Fahrbahn, Pfeiler, Pylonen ueber die ganze Hoehe), Glasroehren (U-Boot, Boote), Tunnelhuegel
function trifftBahn(x, y, z){
  return nahe(x, z, (q, X, Z) => {
    const d = Math.hypot(X - q.x, Z - q.z);
    if(q.art === 'bruecke') return d < q.r && y < q.y + 2 && y > q.y - 3;
    if(q.art === 'pfeiler') return d < q.r && y < q.y;
    if(q.art === 'huegel') return d < q.r && y < q.y;
    if(q.art === 'pylon') return d < q.r && y > q.y - 1 && y < q.y + 93;
    if(q.art === 'glas') return d < q.r && y > q.y - 2.6 && y < q.y + 7;
    return false;
  });
}
const evaFootYBahn = evaFootY;
// Bahnsteige genau wie gebaut (Befund 01.01.2027 beim Skateboard: die Laufflaeche lag 3,4–8,6 m neben der Gleismitte – Rasterpunkte bei
// 6 m –, gebaut sind die Bahnsteige 2,15–6,65 m: man schwebte aussen daneben und sank innen ein). BSTEIG = Masse aus bahnhofBauen.
const BSTEIG = { M: 4.4, B: 4.5, H: 1.1, DACH_M: 4.6, DACH_B: 5, DACH_L: 0.6, DACH_OBEN: 5.0, DACH_D: 0.4, SAEULE_M: 5.8, SAEULE_L: 0.28, SAEULE_AB: 12, SAEULE_OBEN: 4.8 };
// Lage im Bahnhof: u laengs (Gleisrichtung), w quer (lokales x von bahnhofBauen), Boden des Bahnhofs y0 = Y_BODEN - 0.35; sonst null
function bfLokal(x, z){
  for(const b of BAHNHOF){ let dx = x - b.x, dz = z - b.z; dx -= Math.round(dx / TK) * TK; dz -= Math.round(dz / TK) * TK;
    if(Math.abs(dx) > b.lang || Math.abs(dz) > b.lang) continue;
    const l = Math.hypot(b.ux, b.uz) || 1, u = (dx * b.ux + dz * b.uz) / l, w = (dx * b.uz - dz * b.ux) / l;
    if(Math.abs(u) < b.lang / 2 + 1 && Math.abs(w) < 9) return { b, u, w, y0: Y_BODEN - 0.35 }; }
  return null;
}
FS.bahn.STEIG = BSTEIG; FS.bahn.bfLokal = bfLokal;
evaFootY = function(x, z){ const y = evaFootYBahn.apply(this, arguments);
  if(locale !== 'earth') return y; const L = bfLokal(x, z);
  if(L && Math.abs(L.u) < L.b.lang / 2 && Math.abs(Math.abs(L.w) - BSTEIG.M) < BSTEIG.B / 2) return Math.max(y, L.y0 + BSTEIG.H);
  return y; };
const hitsBahnVorher = hitsBuilding;
hitsBuilding = function(x, y, z){ if(hitsBahnVorher.apply(this, arguments)) return true; return locale === 'earth' && trifftBahn(x, y, z); };

// ---- Bauen ------------------------------------------------------------------------------------------------------------------
const MAT_SAND_MASKE = () => roehreMaske(MAT.sand);                  // kuenstliche Insel: Loch, wo die Roehre abtaucht (unten aufgerufen)
const MAT = {
  schiene: new THREE.MeshLambertMaterial({ color: 0x5a5f66, side: THREE.DoubleSide }), schwelle: new THREE.MeshLambertMaterial({ color: 0x6b5442 }),
  bett: new THREE.MeshLambertMaterial({ color: 0xffd84a }), bettGrau: new THREE.MeshLambertMaterial({ color: 0x8b8378 }),   // Ring gelb wie in der Anzeige (zug.js RING_GELB, Wunsch 04.11.2026; vorher grau)
  beton: new THREE.MeshLambertMaterial({ color: 0x7d6b58 }),   // 04.11.2026: warmes Braungrau, hebt sich vom weissen Zug ab
  pylon: new THREE.MeshLambertMaterial({ color: 0xb4432f }), seil: new THREE.LineBasicMaterial({ color: 0x4a3a30 }),   // rostrote Pylonen, dunkle Seile
  glas: new THREE.MeshLambertMaterial({ color: 0x8fd0f0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }),   // 04.11.2026: deutlicher
  glasRing: new THREE.MeshLambertMaterial({ color: 0xd0d6dc }), portal: new THREE.MeshLambertMaterial({ color: 0x8f9398 }),
  sand: new THREE.MeshLambertMaterial({ color: 0xd9c98f }), grund: new THREE.MeshLambertMaterial({ color: 0xb3a27a, side: THREE.DoubleSide }), dach: new THREE.MeshLambertMaterial({ color: 0x5c6670 }),
  steig: new THREE.MeshLambertMaterial({ color: 0xb7b2a6 }),
  bettExpress: new THREE.MeshLambertMaterial({ color: 0x3f6fa8 }), gelb: new THREE.MeshLambertMaterial({ color: 0xf2c230 }), mast: new THREE.MeshLambertMaterial({ color: 0x444a50 }) };
MAT_SAND_MASKE();
// Band entlang der Punkte (Breite b, Hoehe ueber den Punkten dy): ein Streifen mit Stuetzpunkten an jedem Punkt (gekruemmter Horizont)
function band(Q, b, dy, nurTyp){
  const P = [], I = [];
  Q.forEach((p, i) => { const qx = -p.uz * b / 2, qz = p.ux * b / 2; P.push(p.x - qx, p.y + dy, p.z - qz, p.x + qx, p.y + dy, p.z + qz); });
  for(let i = 0; i < Q.length - 1; i++){ if(nurTyp && !(nurTyp(Q[i]) && nurTyp(Q[i + 1]))) continue; const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  if(!I.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// Schiene mit Hoehe (Live-Wunsch 04.11.2026: "die Gleise sind sehr duenn, von weiter weg sieht man nur die Querbalken"): Kopf bei oben,
// zwei Flanken bis unten (Oberkante der Schwellen). Je Flaeche eigene Ecken (scharfe Kanten); das Material ist zweiseitig.
function schiene(Q, b, oben, unten, nurTyp){
  const P = [], I = [];
  for(const [s0, y0, s1, y1] of [[-1, oben, 1, oben], [-1, oben, -1, unten], [1, unten, 1, oben]]){
    const basis = P.length / 3;
    Q.forEach(p => { const qx = -p.uz * b / 2, qz = p.ux * b / 2; P.push(p.x + s0 * qx, p.y + y0, p.z + s0 * qz, p.x + s1 * qx, p.y + y1, p.z + s1 * qz); });
    for(let i = 0; i < Q.length - 1; i++){ if(nurTyp && !(nurTyp(Q[i]) && nurTyp(Q[i + 1]))) continue; const a = basis + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  if(!I.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const SCHIENE_B = 0.16, SCHIENE_OBEN = 0.4, SCHIENE_UNTEN = 0.2;   // m: Breite, Kopf und Fuss ueber dem Gleispunkt (Schwellen-Oberkante 0,21)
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
  const punkte = Q.filter((p, i) => p.typ === 'glas' && p.y < -5 && (a + i) % 3 === 0); if(!punkte.length) return;
  zufallS = 1 + a * 7919;
  const je = { gras: [], koralle: [], stein: [] };
  for(const p of punkte) for(const seite of [-1, 1]){
    const n = 2 + Math.floor(rnd() * 3);
    for(let k = 0; k < n; k++){
      const q = seite * (6 + rnd() * 10), l = (rnd() - 0.5) * 12, w = rnd(), art = w < 0.5 ? 'gras' : w < 0.82 ? 'koralle' : 'stein';
      const fx = p.x - p.uz * q + p.ux * l, fz = p.z + p.ux * q + p.uz * l;
      je[art].push({ x: fx, y: p.y - GB_SOHLE - 0.2, z: fz, s: art === 'gras' ? 0.7 + rnd() * 0.8 : 0.6 + rnd() * 1.4, d: rnd() * 6.28,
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
const FAHRBAHN_B = 14, SEIL_Q = 6.2;                            // Breite der Brueckenfahrbahn, Seil-Einhaengung neben dem Gleis
const SEIL = new THREE.CylinderGeometry(0.25, 0.25, 1, 5), RING_GEO = new THREE.TorusGeometry(4.6, 0.42, 6, 16); MAT.seilM = new THREE.MeshLambertMaterial({ color: 0x4a3a30 });
const SCHWELLE = new THREE.BoxGeometry(2.6, 0.18, 0.3), PFEILER = new THREE.CylinderGeometry(1.6, 2.0, 1, 10), PORTAL = new THREE.BoxGeometry(9, 8, 2);
// Tunnelportal: kleiner Erdhuegel ueber dem Gleis (laenglich, 60 m), vorn ein Betonrahmen mit dunkler Oeffnung; das Gleis taucht darin ab
const HUEGEL = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), RAHMEN = new THREE.BoxGeometry(1, 1, 1), OEFFNUNG = new THREE.PlaneGeometry(6.4, 6.2);
MAT.huegel = new THREE.MeshLambertMaterial({ color: 0x5c8a3e }); MAT.loch = new THREE.MeshBasicMaterial({ color: 0x07090b });
function huegelPortal(p, q, hinein){
  const ux = hinein ? p.ux : -p.ux, uz = hinein ? p.uz : -p.uz, o = hinein ? p : q;      // Blick in den Tunnel hinein
  const pg = new THREE.Group(); pg.position.set(o.x, ISLAND_Y, o.z); pg.rotation.y = Math.atan2(ux, uz);
  const h = new THREE.Mesh(HUEGEL, MAT.huegel); h.scale.set(15, 10, 34); h.position.z = 36;   // Vorderkante bei z = 2: Rahmen und Oeffnung davor sichtbar h.castShadow = true; h.receiveShadow = true; pg.add(h);
  for(const [sx, sy, sz, x, y] of [[1.2, 7.4, 2.2, -3.8, 3.7], [1.2, 7.4, 2.2, 3.8, 3.7], [8.8, 1.4, 2.2, 0, 7.2]]){ const r = new THREE.Mesh(RAHMEN, MAT.portal); r.scale.set(sx, sy, sz); r.position.set(x, y, 0.4); pg.add(r); }
  const l = new THREE.Mesh(OEFFNUNG, MAT.loch); l.position.set(0, 3.1, 0.9); pg.add(l);
  return pg;
}
function stueckBauen(L, a, linie){
  const Q = L.slice(a, a + STUECK + 1); if(linie === 'ring' && a + STUECK >= L.length) Q.push(L[0]); if(Q.length < 2) return null;
  const g = new THREE.Group();
  const sicht = (p) => p.typ !== 'erde';
  const auf = (geo, mat) => { if(geo){ const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); } };
  const bettTyp = (p) => p.typ === 'boden' || p.typ === 'kunst';
  if(linie.startsWith('express')) auf(band(Q, 3.4, 0.0, bettTyp), MAT.bettExpress);
  else { auf(band(Q, 3.4, 0.0, (p) => bettTyp(p) && !p.grau), MAT.bett); auf(band(Q, 3.4, 0.0, (p) => bettTyp(p) && p.grau), MAT.bettGrau); }   // Schotterbett (Express blau)
  auf(band(Q, 1.2, -0.45, (p) => p.typ === 'bruecke' || (p.y > ISLAND_Y + 1 && p.typ !== 'erde')), linie.startsWith('express') ? MAT.bettExpress : MAT.bett);   // Streifen auf der Bruecke: Express blau, Ring gelb
  // Bruecken-Fahrbahn 14 m breit (04.11.2026: mit 9 m trafen die Seile die Auflage nicht); Express 5 cm tiefer (kein Flimmern, wo beide nebeneinander laufen)
  auf(band(Q, FAHRBAHN_B, linie.startsWith('express') ? -0.65 : -0.6, (p) => !p.kunst && (p.typ === 'bruecke' || (p.y > ISLAND_Y + 1 && p.typ !== 'erde'))), MAT.beton);   // Fahrbahn (traegt auch den Roehrenanfang)
  for(const s of [-0.75, 0.75]){                                                                     // Schienen
    const R = Q.map(p => ({ x: p.x - p.uz * s, z: p.z + p.ux * s, y: p.y, ux: p.ux, uz: p.uz, typ: p.typ }));
    auf(schiene(R, SCHIENE_B, SCHIENE_OBEN, SCHIENE_UNTEN, sicht), MAT.schiene);
  }
  // Glasroehre: am Strand (Kuestentunnel) und ueberall auf dem Meer, wo das Gleis weniger als 7 m ueber dem Wasser liegt – sie beginnt also,
  // bevor der Zug das Wasser beruehrt (Wunsch 04.11.2026: "unter Wasser braucht es immer Glasroehren")
  auf(roehre(Q, 4.6, inRoehre), MAT.glas);                                // Glastunnel
  // Schwellen alle 2 Punkte (10 m wirken bei der Geschwindigkeit wie ein Gleis; naeher ist mehr Last), Glasringe, Pfeiler, Portale
  const sch = Q.filter((p, i) => i % 1 === 0 && sicht(p)), m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0);
  if(sch.length){ const im = new THREE.InstancedMesh(SCHWELLE, MAT.schwelle, sch.length * 2);
    let k = 0; for(const p of sch) for(const o of [-1.25, 1.25]){ qd.setFromAxisAngle(ach, Math.atan2(p.ux, p.uz)); m4.compose(new THREE.Vector3(p.x + p.ux * o, p.y + 0.12, p.z + p.uz * o), qd, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k++, m4); }
    im.count = k; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im); }
  Q.forEach((p, i) => {
    const glob = a + i;
    if(inRoehre(p) && glob % 6 === 0){ const r = new THREE.Mesh(RING_GEO, MAT.glasRing); r.position.set(p.x, p.y + 2.2, p.z); r.rotation.y = Math.atan2(p.ux, p.uz); g.add(r); }
    if((p.typ === 'bruecke' || p.typ === 'glas') && !p.kunst && p.y > ISLAND_Y + 6 && glob % 12 === 0){ const h = p.y - (typeof seabedY === 'function' ? seabedY(p.x, p.z) : -30); const pf = new THREE.Mesh(PFEILER, MAT.beton); pf.scale.set(1, h, 1); pf.position.set(p.x, p.y - 0.8 - h / 2, p.z); g.add(pf); p.pfeiler = true; }
    const q = Q[i + 1], unten = (r) => r.y < ISLAND_Y - 1.5;
    if(q && unten(p) !== unten(q) && (inselBei(p.x, p.z) || inselBei(q.x, q.z)) && !p.kueste && !q.kueste){
      g.add(huegelPortal(p, q, unten(q))); }
    if(p.kunst && (glob % 20 === 0 || p.kunstRand)){ const k = new THREE.Mesh(new THREE.CircleGeometry(70, 24), MAT.sand); k.rotation.x = -Math.PI / 2; k.position.set(p.x, ISLAND_Y - 0.1, p.z); g.add(k); }
  });
  { const gb = grundBand(Q); if(gb){ const m = new THREE.Mesh(gb, MAT.grund); m.receiveShadow = true; g.add(m); } }   // planer Grund unter der Roehre
  floraBauen(g, Q, a);
  // Pylonen: in der Mitte jedes langen Brueckenstuecks ein A-Pylon (90 m) mit Seilen zur Fahrbahn
  for(let i = 0; i < Q.length; i++){ const p = Q[i], glob = a + i;
    if(p.typ !== 'bruecke' || p.y < BR_H - 1 || glob % 60 !== 30) continue;
    const pg = new THREE.Group(); pg.position.set(p.x, p.y, p.z); pg.rotation.y = Math.atan2(p.ux, p.uz);
    // kraeftige Saeulen (4 m) und je Seite 4 Seile als duenne Balken (vorher 32 Linien: von weitem ein schwebendes graues Dreieck)
    for(const s of [-1, 1]){ const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 92, 4), MAT.pylon); b.position.set(s * 6.5, 30, 0); b.rotation.z = -s * 0.09; b.castShadow = true; pg.add(b); }
    const quer = new THREE.Mesh(new THREE.BoxGeometry(15, 3, 4), MAT.pylon); quer.position.y = 62; pg.add(quer);
    // Seile am echten Fahrbahnrand ihres Gleispunkts (alle 30 m vor und hinter dem Pylon), in die Lage des Pylons umgerechnet – in Kurven
    // folgen sie der Fahrbahn (04.11.2026: vorher gerade Linie, sie ragten in Kurven auf die Gleise oder in die Luft)
    const th = Math.atan2(p.ux, p.uz), co = Math.cos(th), si = Math.sin(th), nL = L.length, zu = linie === 'ring';
    const lokal = (wx, wy, wz) => { const dx = wx - p.x, dz = wz - p.z; return new THREE.Vector3(dx * co - dz * si, wy - p.y, dx * si + dz * co); };
    for(const v of [-1, 1]) for(const s of [-1, 1]) for(let k = 1; k <= 4; k++){
      let j = glob + v * k * 6; if(zu) j = ((j % nL) + nL) % nL; else if(j < 0 || j >= nL) continue;
      const r = L[j]; if(r.typ !== 'bruecke') continue;
      const a = new THREE.Vector3(s * 3.4, 72 - k * 4, 0), b = lokal(r.x + r.uz * s * SEIL_Q, r.y + 0.5, r.z - r.ux * s * SEIL_Q), m = a.clone().add(b).multiplyScalar(0.5), l = a.distanceTo(b);
      const seil = new THREE.Mesh(SEIL, MAT.seilM); seil.scale.set(1, l, 1); seil.position.copy(m); seil.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); pg.add(seil); }
    g.add(pg);
  }
  return g;
}
// Weichen (wie SFG etappe6c: schraege Ueberleitung mit beiden Schienen, Weichenzunge, dazu Stellantrieb und Signal):
// Abzweig hinter dem Stadtbahnhof (Ring -> Express, WEICHE Punkte vor dem Parallelstueck), Einmuendung vor dem naechsten (Express -> Ring).
// Das Signal am Abzweig zeigt, welches Gleis gestellt ist (gruen = Express, rot = Ring; zug.js setzt FS.bahn.weichenStellung).
const WEICHEN = [];
for(const T of EXPRESS_TEILE){
  WEICHEN.push({ art: 'ab', von: T.vonRing - WEICHE, q0: 0, q1: EX_VERSATZ, nach: T.nach, ex: EXPRESS_TEILE.indexOf(T) });
  WEICHEN.push({ art: 'ein', von: T.bisRing, q0: EX_VERSATZ, q1: 0, nach: T.nach, ex: EXPRESS_TEILE.indexOf(T) });
}
const weichenLampen = [];
FS.bahn.WEICHEN = WEICHEN; FS.bahn.weichenStellung = {};
function schild(text, farbe){
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  if(x && x.fillRect){ x.fillStyle = farbe; x.fillRect(0, 0, 256, 96); x.fillStyle = '#fff'; x.font = 'bold 44px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 50); }
  return new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
}
function weicheBauen(W){
  const n = RING_P.length, g = new THREE.Group(), Q = [];
  for(let k = 0; k <= WEICHE; k++){ const r = RING_P[(W.von + k + n) % n], q = W.q0 + (W.q1 - W.q0) * k / WEICHE;
    Q.push({ x: r.x - r.uz * q, z: r.z + r.ux * q, y: r.y, ux: r.ux, uz: r.uz, typ: r.typ }); }
  richtungen(Q, false);
  const auf = (geo, mat) => { if(geo){ const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); } };
  const sicht = (p) => p.typ !== 'erde';
  auf(band(Q, 3.4, 0.01, sicht), MAT.bettExpress);
  for(const sv of [-0.75, 0.75]) auf(schiene(Q.map(p => ({ x: p.x - p.uz * sv, z: p.z + p.ux * sv, y: p.y, ux: p.ux, uz: p.uz, typ: p.typ })), SCHIENE_B, SCHIENE_OBEN + 0.01, SCHIENE_UNTEN, sicht), MAT.schiene);
  // Weichenzunge, Stellantrieb (gelb), Signal und Schild am Weichenanfang
  const a = Q[0], seite = W.q1 > W.q0 ? -1 : 1, rx = -a.uz, rz = a.ux, rot = Math.atan2(a.ux, a.uz);
  const zunge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 9), MAT.schiene); zunge.position.set(a.x + a.ux * 4.5 + rx * 0.4, a.y + 0.4, a.z + a.uz * 4.5 + rz * 0.4); zunge.rotation.y = rot + 0.05; g.add(zunge);
  const antrieb = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.4), MAT.gelb); antrieb.position.set(a.x + rx * seite * 2.4, a.y + 0.6, a.z + rz * seite * 2.4); antrieb.rotation.y = rot; g.add(antrieb);
  const mx = a.x - a.ux * 25 + rx * seite * 3.2, mz = a.z - a.uz * 25 + rz * seite * 3.2;
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5, 0.22), MAT.mast); mast.position.set(mx, a.y + 2.8, mz); g.add(mast);
  const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); lampe.position.set(mx, a.y + 5.4, mz); g.add(lampe);
  if(W.art === 'ab'){ weichenLampen.push({ lampe, W }); const sch = schild('EXPRESS ➜', '#2f5f9f'); sch.position.set(mx, a.y + 3.6, mz); sch.rotation.y = rot + Math.PI; g.add(sch); }
  else lampe.material.color.setHex(0xffd030);           // Einmuendung: gelb (fuehrt von selbst zurueck)
  return g;
}
function bahnhofBauen(b){
  const g = new THREE.Group(); g.position.set(b.x, Y_BODEN - 0.35, b.z); g.rotation.y = Math.atan2(b.ux, b.uz);
  const e = inselNr(b.nr).e, dachFarbe = e.stil === 'asien' ? 0x3d434b : e.stil === 'wueste' ? 0xe3cba0 : e.stil === 'amerika' ? 0x5c6670 : 0x8c3a2b;
  for(const s of [-1, 1]){
    const st = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.1, b.lang), MAT.steig); st.position.set(s * 4.4, 0.55, 0); st.receiveShadow = true; g.add(st);
    const da = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, b.lang * 0.6), new THREE.MeshLambertMaterial({ color: dachFarbe })); da.position.set(s * 4.6, 4.8, 0); da.castShadow = true; g.add(da);
    for(let z = -b.lang * 0.28; z <= b.lang * 0.28; z += 12){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.7, 0.3), MAT.dach); p.position.set(s * 5.8, 2.95, z); g.add(p); }
    // Namensschilder (04.11.2026: vorher ein leerer Kasten hinter der letzten Saeule): an beiden Enden mittig zwischen vorletzter und letzter
    // Saeule, unter dem Dach ueber dem Bahnsteig, parallel zum Gleis, mit dem Inselnamen
    const zs = []; for(let z = -b.lang * 0.28; z <= b.lang * 0.28; z += 12) zs.push(z);
    if(zs.length >= 2 && FS.inselwelt && FS.inselwelt.namensSchild){ const name = FS.inselName ? FS.inselName(b.nr) : 'Insel ' + b.nr;
      for(const zm of [(zs[0] + zs[1]) / 2, (zs[zs.length - 2] + zs[zs.length - 1]) / 2]){
        const sch = FS.inselwelt.namensSchild(name, 4.6, 0.9); sch.rotation.y = Math.PI / 2; sch.position.set(s * 4.4, 3.95, zm); g.add(sch);
        for(const dz of [-1.8, 1.8]){ const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.06), MAT.dach); st.position.set(s * 4.4, 4.5, zm + dz); g.add(st); } } }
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
  WEICHEN.forEach((W, wi) => { const r = RING_P[(W.von + RING_P.length) % RING_P.length], o = naechsteKopie(r.x, r.z, cp.x, cp.z);
    if(Math.hypot(r.x + o.ox - cp.x, r.z + o.oz - cp.z) > SICHT) return;
    const key = 'w' + wi + '|' + o.ox + '|' + o.oz; soll.add(key);
    if(!gebaut.has(key)){ const g = weicheBauen(W); g.position.set(o.ox, 0, o.oz); scene.add(g); gebaut.set(key, g); } });
  for(let i = weichenLampen.length - 1; i >= 0; i--){ const L = weichenLampen[i]; let o = L.lampe; while(o.parent) o = o.parent; if(o !== scene){ weichenLampen.splice(i, 1); continue; }
    L.lampe.material.color.setHex(FS.bahn.weichenStellung[L.W.ex] ? 0x30ff60 : 0xff3030); }
  for(const [k, g] of gebaut) if(!soll.has(k)){ scene.remove(g); g.traverse(o => { if(o.geometry && ![SCHWELLE, PFEILER, PORTAL, HUEGEL, RAHMEN, OEFFNUNG, SEIL, RING_GEO].includes(o.geometry) && !Object.values(FLORA).includes(o.geometry)) o.geometry.dispose(); if(o.isInstancedMesh) o.dispose(); }); gebaut.delete(k); }
}
let takt = 0;
const camVorher = updateCamera;
updateCamera = function(){ const r = camVorher.apply(this, arguments); const dtB = typeof dtCam !== 'undefined' ? dtCam || 0 : 0; takt -= dtB;
  for(let i = schwaerme.length - 1; i >= 0; i--){ const S = schwaerme[i]; if(!S.g.parent){ schwaerme.splice(i, 1); continue; } S.ring.rotation.z += S.v * dtB; }
  try { roehreMaskeSchritt(); } catch(e){}
  if(takt <= 0){ takt = 0.5; try { bahnSchritt(); } catch(e){ console.warn('Bahn:', e); } } return r; };
FS.bahnInfo = () => ({ ring: LINIEN.ring.length * DS / 1000 + ' km', express: EXPRESS_TEILE.map(t => t.von + '>' + t.nach + ' ' + (t.P.length * DS / 1000).toFixed(1) + ' km').join(', '), bahnhoefe: BAHNHOF.map(b => b.nr + ':' + Math.round(b.lang)), gebaut: gebaut.size });
})();
