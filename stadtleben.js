// Flugspiel – Stadtleben (Wunsch 04.11.2026): Joshi, Samu, Fuchsi und Barki laufen durch Staedte und Doerfer, immer paarweise (Joshi mit
// Fuchsi, Samu mit Barki: das Tier geht bei Fuss, aussen neben seinem Menschen), immer am Rand der Strassen (Buergersteig) und nur
// auf den Strassen; auf jeder Insel mit Strassen faehrt ein Feuerwehrauto. Nur auf der Insel, auf der man steht, und nur zu Fuss (nicht
// im Boot, Zug, Frachtschiff, Flugzeug) – sonst ist alles weg. Laedt nach passagiere.js (Figuren: makePerson(name), die Huelle dort
// animiert sie nach ihrem Tempo und dreht sie in Laufrichtung) und inselwelt.js (Strassen: FS.inselwelt.dorfVon).
// Strassen sind gerade Stuecke { ax, az, bx, bz, b } (lokal zur Inselmitte). Kreuzungen werden einmal je Insel berechnet. Figuren gehen
// GEH_RAND m innerhalb der Strassenkante und biegen an Kreuzungen mit GEH_ABBIEGEN um die Ecke (ohne Sprung: an der Ecke liegt der Punkt
// auf beiden Buergersteigen); am Ende einer Strasse drehen sie um. Das Auto faehrt rechts, biegt an Kreuzungen zufaellig ab.
// Seit 04.11.2026 (2. Wunsch): a) harte Grenzen fuer die eigene Figur (hitsBuilding), sie bleiben stehen, wenn man im Weg steht;
// b) Standard-Schatten (ovalShadowMat, folgt den Fuessen) und Staub/Spuren der Engine (spurQuelle); c) sie bleiben in der Naehe des
// Flughafens (Start nahe dem Terminal, weiter als HEIM_R m weg: umdrehen bzw. zum Flughafen abbiegen); d) Feuerwehrauto auf jeder Insel;
// e) seit 04.11.2026 zusaetzlich je ein Polizeiauto auf Streife (polizei_glb.js, gleiche Anzahl wie die Feuerwehrautos).
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS) return;
const PAARE = [['Joshi', 'Fuchsi'], ['Samu', 'Barki'], ['HCH']];   // Gruppen; HCH (vierte Person, 04.11.2026) allein
// Wie oft (Live-Wunsch 04.11.2026): jede Figur 2x im Dorf, 4x in der kleinen Stadt (Dorf ab KLEINSTADT Haeusern), 8x in der Wolkenkratzer-
// stadt – also doppelt so viele Paare; Feuerwehrautos 1 / 2 / 6. HEIM_R / START_R: m um den Flughafen, in der grossen Stadt weiter.
const ART = { dorf: { je: 2, autos: 1, heim: 150, start: 120 }, kleinstadt: { je: 4, autos: 2, heim: 150, start: 120 }, stadt: { je: 12, autos: 6, heim: 220, start: 160 } };   // je: wie oft jede Gruppe (Stadt 31.12.2026: 8 -> 12)
const KLEINSTADT = 40, GEH_RAND = 0.2, GEH_ABBIEGEN = 0.4, AUTO_V = 7, AUTO_ABBIEGEN = 0.5, AUTO_FOLGE = 14;
// Masse je Auto (halbe Breite b, halbe Laenge l, frei zum Wenden): Feuerwehr ~8,6 m, Polizei 4,8 m (es ueberstreicht beim Drehen ~2,7 m)
const AUTO_MASS = { feuer: { b: 1.5, l: 4.3, wende: 5.2 }, polizei: { b: 1.1, l: 2.45, wende: 3.2 } };
const R_MENSCH = 0.55, R_TIER = 0.45, AUTO_HALB = AUTO_MASS.feuer;   // Grenzen (die eigene Figur hat selbst etwa 0,3 m)
const SCHATTEN = { HCH: 0.7, Joshi: 0.6, Samu: 0.7, Fuchsi: 0.5, Barki: 0.5 }, STAUB = { HCH: 1.3, Joshi: 1.1, Samu: 1.3, Fuchsi: 0.9, Barki: 0.8 };
const leben = { key: null, geher: [], autos: [], netz: null, info: null, heim: null, art: ART.dorf };
FS.stadtleben = leben;

function zuFuss(){
  if(locale !== 'earth' || !eva || eva.boat || eva.jet || (eva.rover && !eva.rover.userData.autoTyp)) return false;   // im Feuerwehrauto (auto.js) bleibt das Leben
  if(FS.zugFahrt && FS.zugFahrt()) return false;
  if(FS.hafen && FS.hafen.fahrt && FS.hafen.fahrt.aktiv) return false;
  return true;
}
function inselHier(){
  const p = eva.group.position, pcx = Math.round(p.x / CELL), pcz = Math.round(p.z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz);
    if(info && Math.hypot(p.x - info.wx, p.z - info.wz) < info.radius * 1.12) return { cx: pcx + dx, cz: pcz + dz, info };
  }
  return null;
}
// Flughafen = das Terminal (sonst die Inselmitte)
function heimVon(cx, cz, info){
  const t = (islandBuildings(cx, cz) || []).find(b => b.dorf && b.dorf.art === 'terminal');
  return t ? { x: info.wx + t.x, z: info.wz + t.z } : { x: info.wx, z: info.wz };
}
// Strassennetz in Weltkoordinaten: je Stueck Anfang, Richtung u, Normale n, Laenge, Breite und seine Kreuzungen { s, j, sj }
function netzBauen(cx, cz, info){
  const d = FS.inselwelt && FS.inselwelt.dorfVon ? FS.inselwelt.dorfVon(cx, cz) : null;
  if(!d || !d.strassen.length) return null;
  const S = d.strassen.filter(s => !s.pp).map(s => { const ax = info.wx + s.ax, az = info.wz + s.az, l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
    const ux = (s.bx - s.ax) / l, uz = (s.bz - s.az) / l; return { ax, az, ux, uz, nx: -uz, nz: ux, l, b: s.b, y: ISLAND_Y + (s.y || 0.03), kreuz: [] }; }).filter(s => s.l > 8);
  if(!S.length) return null;
  for(let i = 0; i < S.length; i++) for(let j = i + 1; j < S.length; j++){
    const A = S[i], B = S[j], den = A.ux * B.uz - A.uz * B.ux; if(Math.abs(den) < 0.3) continue;   // (fast) parallel
    const dx = B.ax - A.ax, dz = B.az - A.az, si = (dx * B.uz - dz * B.ux) / den, sj = (dx * A.uz - dz * A.ux) / den;
    const ri = B.b / 2 + 1, rj = A.b / 2 + 1;                                            // T-Kreuzungen: Ende ragt bis an die Kante
    if(si < -ri || si > A.l + ri || sj < -rj || sj > B.l + rj) continue;
    A.kreuz.push({ s: si, j, sj }); B.kreuz.push({ s: sj, j: i, sj: si });
  }
  return { S, stadt: d.beton };
}
function lage(S, w){ const s = S[w.i]; return { x: s.ax + s.ux * w.s + s.nx * w.q, z: s.az + s.uz * w.s + s.nz * w.q, y: s.y }; }
// naechster Punkt eines Strassenstuecks zum Flughafen (Laenge s darauf) und sein Abstand
function amNaechsten(s, H){ const t = Math.max(0, Math.min(s.l, (H.x - s.ax) * s.ux + (H.z - s.az) * s.uz)); return { t, d: Math.hypot(s.ax + s.ux * t - H.x, s.az + s.uz * t - H.z) }; }
// Standard-Schatten (wie die eigene Figur: ovalShadowMat, folgt den Fuessen) als Kind der Figur
function schatten(g, r, folgt){
  if(typeof ovalShadowMat === 'undefined') return;
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), ovalShadowMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.03;
  if(typeof r === 'number') m.scale.set(r, r, 1); else m.scale.set(r.x, r.z, 1);
  g.add(m); if(folgt && typeof shadowFollowFeet === 'function') shadowFollowFeet(m, g);
}
function figur(name){
  const g = makePerson(name); scene.add(g);
  schatten(g, SCHATTEN[name] || 0.6, true);
  if(typeof spurQuelle === 'function') spurQuelle(g, { groesse: STAUB[name] || 1 });   // Staub, Spuren, Wasserringe je Untergrund
  return g;
}
// Start (Live-Wunsch 04.11.2026, Bild: alle liefen als Pulk am Terminal): je ein Paar jeder Art nahe dem Flughafen (bleibt dort, heimR),
// die uebrigen auf der anderen Seite der Insel (weiter als FERN_ANTEIL des groessten Abstands), auf den Flughafen zu – sie kommen einem
// entgegen und laufen danach frei. Jedes Paar fuer sich: mindestens START_ABSTAND m zu den schon gesetzten.
const FERN_ANTEIL = 0.6, START_ABSTAND = 40;
function geherNeu(netz, k){
  const S = netz.S, H = leben.heim, paar = PAARE[k % PAARE.length], nahPaar = k < PAARE.length;
  const L = []; for(let i = 0; i < S.length; i++) for(let t = 3; t < S[i].l - 3; t += 8){ const x = S[i].ax + S[i].ux * t, z = S[i].az + S[i].uz * t; L.push({ i, t, x, z, d: Math.hypot(x - H.x, z - H.z) }); }
  const dMax = Math.max(...L.map(o => o.d)), frei = (o) => leben.geher.every(w => Math.hypot(w.g.position.x - o.x, w.g.position.z - o.z) >= START_ABSTAND);
  let kand = L.filter(o => nahPaar ? o.d < leben.art.start : o.d > dMax * FERN_ANTEIL); if(!kand.length) kand = L;
  const freieK = kand.filter(frei), wahl = (freieK.length ? freieK : kand)[Math.floor(Math.random() * (freieK.length || kand.length))];
  const i = wahl.i, s = S[i], rand = s.b / 2 - GEH_RAND;
  const zuH = ((H.x - wahl.x) * s.ux + (H.z - wahl.z) * s.uz) >= 0 ? 1 : -1;               // Richtung Flughafen auf diesem Stueck
  const g = figur(paar[0]), tier = paar[1] ? figur(paar[1]) : null;
  const w = { g, tier, i, s: wahl.t, dir: nahPaar ? (Math.random() < 0.5 ? 1 : -1) : zuH, q: (Math.random() < 0.5 ? 1 : -1) * rand, v: 1.0 + Math.random() * 0.6, warte: 0, kehr: 0,
    heimR: nahPaar ? leben.art.heim : Infinity };
  const p = lage(S, w), pt = tierZiel(S, w); g.position.set(p.x, p.y, p.z); if(tier) tier.position.set(pt.x, pt.y, pt.z);
  return w;
}
// steht die eigene Figur an (x, z)? (dann warten die anderen)
function imWeg(x, z, r){ const p = eva.group.position; return Math.hypot(p.x - x, p.z - z) < r; }
// steht ein Feuerwehrauto auf (x, z)? (Rechteck plus rand)
function inBox(a, x, z, rand){ const r = a.g.rotation.y, dx = x - a.g.position.x, dz = z - a.g.position.z, c = Math.cos(r), s = Math.sin(r);
  return Math.abs(dx * c - dz * s) < a.H.b + rand && Math.abs(dx * s + dz * c) < a.H.l + rand; }
function imAuto(x, z, rand){ return leben.autos.some(a => inBox(a, x, z, rand)) || !!(FS.autoIntern && FS.autoIntern.imAuto(x, z, rand)); }
// ist jemand (Figur, Tier, man selbst) naeher als r an (x, z)?
function jemandNah(x, z, r){ if(imWeg(x, z, r)) return true; return leben.geher.some(w => Math.hypot(w.g.position.x - x, w.g.position.z - z) < r || (w.tier && Math.hypot(w.tier.position.x - x, w.tier.position.z - z) < r)); }
// Figur einen Schritt weiter: an einer Ecke ggf. abbiegen (weit vom Flughafen: zu ihm hin), am Ende umdrehen
function geherSchritt(netz, w, dt){
  const S = netz.S, H = leben.heim; let s = S[w.i];
  if(w.warte > 0){ w.warte -= dt; return; }
  const vor = lage(S, { i: w.i, s: w.s + w.dir * 0.6, q: w.q });
  if(imWeg(vor.x, vor.z, R_MENSCH + 0.35)){ w.warte = 0.4; return; }          // man steht im Weg: kurz warten
  if(imAuto(vor.x, vor.z, R_MENSCH)){ w.block = (w.block || 0) + dt; if(w.block > 2){ w.dir = -w.dir; w.block = 0; } return; }   // Auto im Weg: warten, nach 2 s umkehren
  w.block = 0;
  const p0 = lage(S, w), weit = Math.hypot(p0.x - H.x, p0.z - H.z) > w.heimR;
  w.kehr -= dt;
  if(weit && w.kehr <= 0 && ((p0.x - H.x) * s.ux + (p0.z - H.z) * s.uz) * w.dir > 0){ w.dir = -w.dir; w.kehr = 6; }   // laeuft weg: umdrehen
  const alt = w.s; w.s += w.dir * w.v * dt;
  for(const k of s.kreuz){                                // Ecke = Kreuzungsmitte minus Buergersteig-Abstand (vor der Querstrasse)
    const andere = S[k.j], ecke = k.s - w.dir * (andere.b / 2 - GEH_RAND);
    if((alt - ecke) * (w.s - ecke) > 0 || alt === ecke) continue;
    // Eckpunkt in die Lage der Querstrasse umrechnen: Laenge t und Seite q dort; weg in die Richtung, in die die Ecke liegt
    const px = s.ax + s.ux * ecke + s.nx * w.q, pz = s.az + s.uz * ecke + s.nz * w.q;
    const cx = andere.ax + andere.ux * k.sj, cz = andere.az + andere.uz * k.sj;
    const t = (px - cx) * andere.ux + (pz - cz) * andere.uz, q = (px - cx) * andere.nx + (pz - cz) * andere.nz, dirNeu = Math.sign(t || 1);
    const zumFlughafen = ((H.x - cx) * andere.ux + (H.z - cz) * andere.uz) * dirNeu > 0;
    if(k.sj + t < 0.5 || k.sj + t > andere.l - 0.5) continue;           // T-Kreuzung: auf dieser Seite geht die Querstrasse nicht weiter
    if(weit ? !zumFlughafen : Math.random() > GEH_ABBIEGEN) continue;   // weit weg: nur Richtung Flughafen abbiegen
    w.i = k.j; w.s = k.sj + t; w.q = Math.sign(q || 1) * (andere.b / 2 - GEH_RAND); w.dir = dirNeu;
    if(w.s < 0.5 || w.s > andere.l - 0.5) w.dir = -w.dir;
    break;
  }
  s = S[w.i];
  if(w.s < 0.5){ w.s = 0.5; w.dir = 1; if(Math.random() < 0.5) w.warte = 1 + Math.random() * 3; }
  if(w.s > s.l - 0.5){ w.s = s.l - 0.5; w.dir = -1; if(Math.random() < 0.5) w.warte = 1 + Math.random() * 3; }
  const p = lage(S, w); w.g.position.set(p.x, p.y, p.z);
}
// Tier "bei Fuss" (Live-Wunsch 04.11.2026): neben seinem Menschen, auf der Seite weg von der Fahrbahn (TIER_AUSSEN m weiter aussen, noch auf
// der Strassenkante) und TIER_HINTER m hinter ihm; es gleitet hin (an der Ecke wechselt die Aussenseite um 90 Grad – kein Sprung) und
// bleibt stehen, wenn man im Weg steht.
// Seit 04.11.2026 (Live-Wunsch: das Auto kam an den Gruppen nicht vorbei): Menschen am Strassenrand (GEH_RAND), Tiere daneben auf der Wiese,
// 0,45 m ausserhalb der Kante – die Laternen stehen bei 1,2 m (Radius 0,3), es bleibt gut 0,25 m Luft.
const TIER_AUSSEN = 0.65, TIER_HINTER = 0.3;
function tierZiel(S, w){ return lage(S, { i: w.i, s: w.s - w.dir * TIER_HINTER, q: Math.sign(w.q || 1) * (Math.abs(w.q) + TIER_AUSSEN) }); }
function tierSchritt(netz, w, dt){
  if(!w.tier) return;
  const z = tierZiel(netz.S, w), a = w.tier.position, dx = z.x - a.x, dz = z.z - a.z, d = Math.hypot(dx, dz);
  if(d < 0.01) return;
  const schritt = Math.min(d, Math.max(w.v * 1.6, d * 3) * dt), nx = a.x + dx / d * schritt, nz = a.z + dz / d * schritt;
  if(imWeg(nx, nz, R_TIER + 0.35) || imAuto(nx, nz, R_TIER)) return;
  // nie auf einen Rallyweg (Live-Wunsch 31.12.2026 "keine Tiere auf den Rally-Strecken"): am Rand warten, bis der Mensch weiter ist
  const SA = FS.inselwelt && FS.inselwelt.aufRally; if(SA && SA(nx, nz, 0.5) && !SA(a.x, a.z, 0.5)) return;
  a.x = nx; a.z = nz; a.y = z.y;
}
// Feuerwehrauto: Fahrbahnmitte plus Spur (rechts in Fahrtrichtung), weich auf die neue Spur nach dem Abbiegen
// Polizeiauto (Police Car by S.Stecca, 4.564 Dreiecke): auf 4,8 m Laenge, Front (+z im Modell) nach -z, Raeder auf y = 0
let polizeiVorlage = null, polizeiLaedt = false;
function polizeiLaden(){
  if(polizeiVorlage || polizeiLaedt || !window.POLIZEI_GLB || !THREE.GLTFLoader) return;
  polizeiLaedt = true;
  const b = atob(window.POLIZEI_GLB.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    const o = gl.scene; o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), k = 4.8 / sz.z;
    o.position.sub(c); const w = new THREE.Group(); w.add(o); w.scale.setScalar(k); w.rotation.y = Math.PI; w.position.y = sz.y / 2 * k;
    o.traverse(m => { if(m.isMesh){ m.castShadow = true; m.frustumCulled = false; } });
    const h = new THREE.Group(); h.add(w); polizeiVorlage = h;
  }, (e) => { console.warn('Polizei-GLB', e); polizeiLaedt = false; });
}
polizeiLaden();
function autoNeu(netz, art){
  art = art || 'feuer';
  if(art === 'polizei' ? !polizeiVorlage : typeof makeFireTruck !== 'function'){ polizeiLaden(); return null; }
  const S = netz.S, H = leben.heim, nah = S.map((s, k) => ({ k, d: amNaechsten(s, H).d })).sort((a, b) => a.d - b.d).slice(0, Math.max(3, Math.ceil(S.length / 3)));
  const i = nah[Math.floor(Math.random() * nah.length)].k;
  const M = AUTO_MASS[art], g = art === 'polizei' ? polizeiVorlage.clone(true) : makeFireTruck(); scene.add(g);
  schatten(g, { x: M.b * 1.15, z: M.l * 1.1 }, false);
  return { g, H: M, art, i, s: 4 + Math.random() * Math.max(0, S[i].l - 8), dir: Math.random() < 0.5 ? 1 : -1, q: 0, t: Math.random() * 3, v: AUTO_V * (0.85 + Math.random() * 0.3), fahrt: 0 };
}
// Spur und Halten (Live-Wunsch 04.11.2026: das Auto fuhr durch die Figuren – auf der 6-m-Dorfstrasse lag seine Kante auf dem Gehweg):
// rechts, aber mit AUTO_LUFT m Abstand zum Gehweg (Dorf: Mitte); steht eine Figur/ein Tier in der Spur, weicht es in die Mitte aus,
// geht das nicht, haelt es; steht man selbst vor ihm in seiner Spur, haelt es, bis man weg ist.
const AUTO_LUFT = 0.7, AUTO_VORN = 7;
function imKorridor(a, s, ox, oz, spur){                   // liegt (ox, oz) vor/neben dem Auto in der Spur (seitlich ab Strassenmitte)?
  const cx = s.ax + s.ux * a.s, cz = s.az + s.uz * a.s, vor = ((ox - cx) * s.ux + (oz - cz) * s.uz) * a.dir, quer = (ox - cx) * s.nx + (oz - cz) * s.nz;
  return vor > -a.H.l && vor < a.H.l + AUTO_VORN && Math.abs(quer - spur) < a.H.b + 0.4;   // 0,4 m: Koerper der Figur plus Luft
}
const richtung = (s, dir) => Math.atan2(s.ux * dir, s.uz * dir) + Math.PI;   // rotation.y des Autos (Front -Z) auf Stueck s in Fahrtrichtung dir
const WENDE_R = 5.2, WENDE_V = 0.9, WENDE_QUER = 2.5;      // m frei um das Auto (es ueberstreicht beim Drehen 4,55 m), rad/s, m/s quer
function autoSchritt(netz, a, dt){
  const S = netz.S; let s = S[a.i];
  a.t += dt;
  // Am Strassenende wenden: 90 Grad nach links (gegen den Uhrzeigersinn, +rotation.y), quer hinueber auf die Gegenspur, nochmal 90 Grad
  // nach links, dann weiter in der Gegenrichtung. Steht jemand nah, wartet es.
  if(a.wende){
    a.fahrt = 0; const W = a.wende;
    if(!jemandNah(a.g.position.x, a.g.position.z, a.H.wende)){
      if(W.ph === 2){                                      // quer hinueber (Front zeigt nach links)
        const d = W.q - a.q, st = Math.min(Math.abs(d), WENDE_QUER * dt); a.q += Math.sign(d) * st;
        a.g.position.set(s.ax + s.ux * a.s + s.nx * a.q, s.y, s.az + s.uz * a.s + s.nz * a.q);
        if(Math.abs(d) <= st + 1e-3){ a.q = W.q; W.ph = 3; }
      } else {
        const ziel = W.r0 + (W.ph === 1 ? Math.PI / 2 : Math.PI), r = a.g.rotation.y, st = Math.min(ziel - r, WENDE_V * dt);
        a.g.rotation.y = r + Math.max(0, st);
        if(ziel - r <= WENDE_V * dt + 1e-3){
          if(W.ph === 1){ a.g.rotation.y = ziel; W.ph = 2; }
          else { a.dir = -a.dir; a.wende = null; a.g.rotation.y = richtung(s, a.dir); }
        }
      }
    }
    blaulicht(a); return;
  }
  // Rechtsverkehr (Live-Befund 31.12.2026: "die Autos fahren auf der englischen Seite"): n = (-uz, ux) zeigt in three.js (y oben) nach RECHTS von u
  const rechts = a.dir * Math.max(0, Math.min(s.b / 4, s.b / 2 - GEH_RAND - a.H.b - AUTO_LUFT));
  const anderen = []; for(const w of leben.geher){ anderen.push(w.g.position); if(w.tier) anderen.push(w.tier.position); }
  const frei = (spur) => !anderen.some(p => imKorridor(a, s, p.x, p.z, spur));
  const ich = eva.group.position, ichVorn = imKorridor(a, s, ich.x, ich.z, a.q);
  // gedrehter Umriss (beim Eindrehen nach dem Abbiegen): ist jemand dicht dran, rollt es nicht weiter, dreht sich aber zu Ende
  const dicht = anderen.some(p => inBox(a, p.x, p.z, 0.6)) || inBox(a, ich.x, ich.z, 0.6);
  let soll = rechts, halt = ichVorn || dicht;
  if(!halt && !frei(rechts)){ if(frei(0)) soll = 0; else halt = true; }
  const vorn = { x: a.g.position.x + s.ux * a.dir * (a.H.l + 2), z: a.g.position.z + s.uz * a.dir * (a.H.l + 2) };
  const vorAuto = leben.autos.some(b => b !== a && Math.hypot(b.g.position.x - vorn.x, b.g.position.z - vorn.z) < AUTO_FOLGE / 2 && b.dir === a.dir && b.i === a.i);   // Abstand zum Vordermann
  a.fahrt += ((halt || vorAuto ? 0 : a.v) - a.fahrt) * Math.min(1, dt * (halt ? 6 : 2.5));
  const alt = a.s, vorI = a.i, vorDir = a.dir; a.s += a.dir * a.fahrt * dt;
  for(const k of s.kreuz){
    if((alt - k.s) * (a.s - k.s) > 0 || alt === k.s) continue;
    if(Math.random() > AUTO_ABBIEGEN) continue;
    if(jemandNah(s.ax + s.ux * k.s, s.az + s.uz * k.s, a.H.wende)) continue;   // an der Kreuzung steht jemand: geradeaus
    const andere = S[k.j]; a.i = k.j; a.s = k.sj; a.dir = Math.random() < 0.5 ? 1 : -1;
    if(a.s < 6) a.dir = 1; if(a.s > andere.l - 6) a.dir = -1;
    a.q = 0; break;                                        // ueber die Kreuzungsmitte auf die neue Spur einschwenken
  }
  s = S[a.i];
  const wendeNeu = () => ({ ph: 1, r0: a.g.rotation.y = richtung(s, a.dir), q: -a.dir * Math.max(0, Math.min(s.b / 4, s.b / 2 - GEH_RAND - a.H.b - AUTO_LUFT)) });
  if(a.s < 4 && a.dir < 0){ a.s = 4; a.wende = wendeNeu(); } if(a.s > s.l - 4 && a.dir > 0){ a.s = s.l - 4; a.wende = wendeNeu(); }
  if(a.i !== vorI || a.dir !== vorDir) soll = a.dir * Math.max(0, Math.min(s.b / 4, s.b / 2 - GEH_RAND - a.H.b - AUTO_LUFT));   // abgebogen/gewendet
  a.q += (soll - a.q) * Math.min(1, dt * 1.5);
  const x = s.ax + s.ux * a.s + s.nx * a.q, z = s.az + s.uz * a.s + s.nz * a.q;
  a.g.position.set(x, s.y, z);
  // immer entlang der Strasse (nicht nach der Bewegung: beim Spurwechsel schwenkte sonst das Heck auf den Gehweg); nach dem Abbiegen weich
  const ziel = richtung(s, a.dir), alt2 = a.g.rotation.y;
  if(!dicht) a.g.rotation.y = alt2 + Math.atan2(Math.sin(ziel - alt2), Math.cos(ziel - alt2)) * Math.min(1, dt * 4);   // dicht daneben jemand: auch nicht weiterdrehen
  blaulicht(a);
}
function blaulicht(a){                                     // wie bei der Feuerwehr der Engine
  const beacon = a.g.userData.beacon;
  if(beacon && typeof blueMat !== 'undefined') beacon.material = (Math.floor(a.t * 6) % 2 === 0) ? blueMat : darkMat;
}
// a) harte Grenzen fuer die eigene Figur: Menschen und Tiere als Kreis, das Auto als gedrehtes Rechteck (nur in Bodennaehe)
const hitsBuildingStadt = hitsBuilding;
// Nur so hoch wie die Figur/das Tier selbst (Live-Wunsch 31.12.2026: "ueber ein Tier springen sollte moeglich sein, die Grenze ist nur so hoch
// wie das Tier selber"): geprueft wird in Hoehe y = Fuesse + 1 m (Engine-Regel), gesperrt nur, solange die Fuesse unter dem Scheitel sind.
const hoeheVon = (o) => o.userData.hoch || (o.userData.hoch = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y || 1);
hitsBuilding = function(x, y, z){
  if(hitsBuildingStadt.apply(this, arguments)) return true;
  if(!leben.key || !eva || y > ISLAND_Y + 4) return false;
  const fuss = y - 1;
  for(const w of leben.geher){
    if(Math.hypot(x - w.g.position.x, z - w.g.position.z) < R_MENSCH && fuss < w.g.position.y + hoeheVon(w.g)) return true;
    if(w.tier && Math.hypot(x - w.tier.position.x, z - w.tier.position.z) < R_TIER && fuss < w.tier.position.y + hoeheVon(w.tier)) return true;
  }
  // KI-Autos (Live-Befund 02.01.2027: "ich kann nicht ueber das Polizeiauto springen oder auf das KI-Feuerwehrauto"): nur bis zum Dach.
  // Zu Fuss wie bei den Tieren (Fuesse unter dem Dach), mit dem Skateboard das Brett (y = Brett + 0,3, auto.js skFrei) unter dem Dach.
  for(const a of leben.autos){ const r = a.g.rotation.y, dx = x - a.g.position.x, dz = z - a.g.position.z, c = Math.cos(r), s = Math.sin(r);
    const lx = dx * c - dz * s, lz = dx * s + dz * c; if(Math.abs(lx) < a.H.b && Math.abs(lz) < a.H.l){ const top = a.g.position.y + hoeheVon(a.g); if(FS.skateRechnet ? y - 0.3 < top : fuss < top) return true; } }
  return false;
};
// Dach eines KI-Autos unter (x, z) fuers Skateboard (auto.js skObenAuf): hoechste Oberkante, hoechstens bis
leben.dachBei = function(x, z, bis){ let best = -Infinity;
  for(const a of leben.autos){ const r = a.g.rotation.y, dx = x - a.g.position.x, dz = z - a.g.position.z, c = Math.cos(r), s = Math.sin(r);
    if(Math.abs(dx * c - dz * s) >= a.H.b || Math.abs(dx * s + dz * c) >= a.H.l) continue; const t = a.g.position.y + hoeheVon(a.g); if(t <= bis && t > best) best = t; }
  return best; };
function aufraeumen(){
  for(const w of leben.geher){ scene.remove(w.g); if(w.tier) scene.remove(w.tier); }
  for(const a of leben.autos) scene.remove(a.g);
  leben.geher.length = 0; leben.autos.length = 0; leben.key = null; leben.netz = null;
}
function schritt(dt){
  if(!zuFuss()){ if(leben.key) aufraeumen(); return; }
  const I = inselHier(), key = I ? I.cx + ',' + I.cz : null;
  if(key !== leben.key){
    aufraeumen(); if(!I) return;
    if(FS.figurBereit && !PAARE.every(p => p.every(n => FS.figurBereit(n)))) return;   // Modelle noch nicht geladen: spaeter
    leben.key = key; leben.info = I.info; leben.heim = heimVon(I.cx, I.cz, I.info); leben.netz = netzBauen(I.cx, I.cz, I.info);
    const N = leben.netz; if(!N) return;
    const haeuser = (islandBuildings(I.cx, I.cz) || []).filter(b => b.dorf).length;   // alle Bauten des Dorfs (wie die Uebersicht im Test)
    leben.art = N.stadt ? ART.stadt : haeuser >= KLEINSTADT ? ART.kleinstadt : ART.dorf;
    for(let k = 0; k < leben.art.je * PAARE.length; k++) leben.geher.push(geherNeu(N, k));
    for(let k = 0; k < leben.art.autos; k++){ const a = autoNeu(N); if(a) leben.autos.push(a); }
    leben.polizeiFehlt = leben.art.autos;                                    // e) Polizei (sobald ihr Modell geladen ist)   // d) auf jeder Insel mit Strassen
  }
  const N = leben.netz; if(!N || dt <= 0) return;
  if(leben.polizeiFehlt > 0 && !polizeiVorlage) polizeiLaden();   // polizei_glb.js laedt NACH dieser Datei: der Aufruf oben fand das Modell nie
  while(leben.polizeiFehlt > 0 && polizeiVorlage){ const a = autoNeu(N, 'polizei'); leben.polizeiFehlt--; if(a) leben.autos.push(a); }
  for(const w of leben.geher){ geherSchritt(N, w, dt); tierSchritt(N, w, dt); }
  for(const a of leben.autos) autoSchritt(N, a, dt);
}
const camStadt = updateCamera;
updateCamera = function(){
  const r = camStadt.apply(this, arguments);
  try { schritt(Math.min(0.1, dtCam || 0)); } catch(e){ console.warn('Stadtleben:', e); }
  return r;
};
})();
