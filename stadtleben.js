// Flugspiel – Stadtleben (Wunsch 04.11.2026): Joshi, Samu, Fuchsi und Barki laufen durch Staedte und Doerfer, immer paarweise (Joshi mit
// Fuchsi, Samu mit Barki: das Tier folgt der Spur seines Menschen in TIER_ABSTAND m), immer am Rand der Strassen
// (Buergersteig) und nur auf den Strassen; durch jede Stadt faehrt ein Feuerwehrauto. Nur auf der Insel, auf der man steht, und nur zu
// Fuss (nicht im Boot, Zug, Frachtschiff, Flugzeug) – sonst ist alles weg. Laedt nach passagiere.js (Figuren: makePerson, die Huelle
// dort animiert sie nach ihrem Tempo und dreht sie in Laufrichtung) und inselwelt.js (Strassen: FS.inselwelt.dorfVon).
// Strassen sind gerade Stuecke { ax, az, bx, bz, b } (lokal zur Inselmitte). Kreuzungen werden einmal je Insel berechnet. Figuren gehen
// GEH_RAND m innerhalb der Strassenkante und biegen an Kreuzungen mit GEH_ABBIEGEN um die Ecke (ohne Sprung: an der Ecke liegt der Punkt
// auf beiden Buergersteigen); am Ende einer Strasse drehen sie um. Das Auto faehrt rechts, biegt an Kreuzungen zufaellig ab.
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS) return;
const PAARE = [['Joshi', 'Fuchsi'], ['Samu', 'Barki']], TIER_ABSTAND = 1.3;
const ANZAHL = { stadt: 6, dorf: 2 }, GEH_RAND = 0.9, GEH_ABBIEGEN = 0.4, AUTO_V = 7, AUTO_ABBIEGEN = 0.5;   // ANZAHL: Paare
const leben = { key: null, geher: [], auto: null, netz: null, info: null };
FS.stadtleben = leben;

function zuFuss(){
  if(locale !== 'earth' || !eva || eva.boat || eva.rover || eva.jet) return false;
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
// Strassennetz in Weltkoordinaten: je Stueck Anfang, Richtung u, Normale n, Laenge, Breite und seine Kreuzungen { s, j, sj }
function netzBauen(cx, cz, info){
  const d = FS.inselwelt && FS.inselwelt.dorfVon ? FS.inselwelt.dorfVon(cx, cz) : null;
  if(!d || !d.strassen.length) return null;
  const S = d.strassen.map(s => { const ax = info.wx + s.ax, az = info.wz + s.az, l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
    const ux = (s.bx - s.ax) / l, uz = (s.bz - s.az) / l; return { ax, az, ux, uz, nx: -uz, nz: ux, l, b: s.b, y: ISLAND_Y + (s.y || 0.03), kreuz: [] }; }).filter(s => s.l > 8);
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
function geherNeu(netz, k){
  const S = netz.S, i = Math.floor(Math.random() * S.length), s = S[i], rand = s.b / 2 - GEH_RAND, paar = PAARE[k % PAARE.length];
  const g = makePerson(paar[0]), tier = makePerson(paar[1]); scene.add(g); scene.add(tier);
  const w = { g, tier, i, s: 2 + Math.random() * (s.l - 4), dir: Math.random() < 0.5 ? 1 : -1, q: (Math.random() < 0.5 ? 1 : -1) * rand, v: 1.0 + Math.random() * 0.6, warte: 0 };
  const p = lage(S, w); g.position.set(p.x, p.y, p.z); tier.position.set(p.x - S[i].ux * w.dir * TIER_ABSTAND, p.y, p.z - S[i].uz * w.dir * TIER_ABSTAND);
  return w;
}
// Tier: folgt seinem Menschen auf TIER_ABSTAND (geht dabei die Spur nach, auch um die Ecke), steht, wenn er wartet
function tierSchritt(w, dt){
  const a = w.tier.position, b = w.g.position, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if(d <= TIER_ABSTAND) return;
  const schritt = Math.min(d - TIER_ABSTAND, Math.max(w.v, (d - TIER_ABSTAND) * 2) * dt);
  a.x += dx / d * schritt; a.z += dz / d * schritt; a.y = b.y;
}
// Figur einen Schritt weiter: an einer Ecke ggf. abbiegen, am Ende umdrehen
function geherSchritt(netz, w, dt){
  const S = netz.S; let s = S[w.i];
  if(w.warte > 0){ w.warte -= dt; return; }
  const alt = w.s; w.s += w.dir * w.v * dt;
  const rand = Math.abs(w.q);
  for(const k of s.kreuz){                                // Ecke = Kreuzungsmitte minus Buergersteig-Abstand (vor der Querstrasse)
    const andere = S[k.j], ecke = k.s - w.dir * (andere.b / 2 - GEH_RAND);
    if((alt - ecke) * (w.s - ecke) > 0 || alt === ecke) continue;
    if(Math.random() > GEH_ABBIEGEN) continue;
    // Eckpunkt in die Lage der Querstrasse umrechnen: Laenge t und Seite q dort
    const px = s.ax + s.ux * ecke + s.nx * w.q, pz = s.az + s.uz * ecke + s.nz * w.q;
    const cx = andere.ax + andere.ux * k.sj, cz = andere.az + andere.uz * k.sj;
    const t = (px - cx) * andere.ux + (pz - cz) * andere.uz, q = (px - cx) * andere.nx + (pz - cz) * andere.nz;
    w.i = k.j; w.s = k.sj + t; w.q = Math.sign(q || 1) * (andere.b / 2 - GEH_RAND); w.dir = Math.sign(t || 1);
    if(w.s < 0.5 || w.s > andere.l - 0.5) w.dir = -w.dir;
    break;
  }
  s = S[w.i];
  if(w.s < 0.5){ w.s = 0.5; w.dir = 1; if(Math.random() < 0.5) w.warte = 1 + Math.random() * 3; }
  if(w.s > s.l - 0.5){ w.s = s.l - 0.5; w.dir = -1; if(Math.random() < 0.5) w.warte = 1 + Math.random() * 3; }
  const p = lage(S, w); w.g.position.set(p.x, p.y, p.z);
}
// Feuerwehrauto: Fahrbahnmitte plus Spur (rechts in Fahrtrichtung), weich auf die neue Spur nach dem Abbiegen
function autoNeu(netz){
  if(typeof makeFireTruck !== 'function') return null;
  const S = netz.S, lang = S.reduce((b, s, i) => s.l > S[b].l ? i : b, 0);
  const g = makeFireTruck(); scene.add(g);
  return { g, i: lang, s: S[lang].l / 2, dir: 1, q: 0, t: 0, v: AUTO_V };
}
function autoSchritt(netz, a, dt){
  const S = netz.S; let s = S[a.i];
  const alt = a.s; a.s += a.dir * a.v * dt; a.t += dt;
  for(const k of s.kreuz){
    if((alt - k.s) * (a.s - k.s) > 0 || alt === k.s) continue;
    if(Math.random() > AUTO_ABBIEGEN) continue;
    const andere = S[k.j]; a.i = k.j; a.s = k.sj; a.dir = Math.random() < 0.5 ? 1 : -1;
    if(a.s < 6) a.dir = 1; if(a.s > andere.l - 6) a.dir = -1;
    a.q = 0; break;                                        // ueber die Kreuzungsmitte auf die neue Spur einschwenken
  }
  s = S[a.i];
  if(a.s < 4){ a.s = 4; a.dir = 1; } if(a.s > s.l - 4){ a.s = s.l - 4; a.dir = -1; }
  const spur = -a.dir * s.b / 4;                           // rechts in Fahrtrichtung (n zeigt links von u)
  a.q += (spur - a.q) * Math.min(1, dt * 1.5);
  const x = s.ax + s.ux * a.s + s.nx * a.q, z = s.az + s.uz * a.s + s.nz * a.q;
  const dx = x - a.g.position.x, dz = z - a.g.position.z;
  a.g.position.set(x, s.y, z);
  if(Math.hypot(dx, dz) > 0.01){ const soll = Math.atan2(dx, dz) + Math.PI, alt2 = a.g.rotation.y; a.g.rotation.y = alt2 + Math.atan2(Math.sin(soll - alt2), Math.cos(soll - alt2)) * Math.min(1, dt * 6); }
  const beacon = a.g.userData.beacon;                       // Blaulicht wie bei der Feuerwehr der Engine
  if(beacon && typeof blueMat !== 'undefined') beacon.material = (Math.floor(a.t * 6) % 2 === 0) ? blueMat : darkMat;
}
function aufraeumen(){
  for(const w of leben.geher){ scene.remove(w.g); scene.remove(w.tier); }
  if(leben.auto) scene.remove(leben.auto.g);
  leben.geher.length = 0; leben.auto = null; leben.key = null; leben.netz = null;
}
function schritt(dt){
  if(!zuFuss()){ if(leben.key) aufraeumen(); return; }
  const I = inselHier(), key = I ? I.cx + ',' + I.cz : null;
  if(key !== leben.key){
    aufraeumen(); if(!I) return;
    leben.key = key; leben.info = I.info; leben.netz = netzBauen(I.cx, I.cz, I.info);
    const N = leben.netz; if(!N) return;
    for(let k = 0; k < (N.stadt ? ANZAHL.stadt : ANZAHL.dorf); k++) leben.geher.push(geherNeu(N, k));
    if(N.stadt) leben.auto = autoNeu(N);
  }
  const N = leben.netz; if(!N || dt <= 0) return;
  for(const w of leben.geher){ geherSchritt(N, w, dt); tierSchritt(w, dt); }
  if(leben.auto) autoSchritt(N, leben.auto, dt);
}
const camStadt = updateCamera;
updateCamera = function(){
  const r = camStadt.apply(this, arguments);
  try { schritt(Math.min(0.1, dtCam || 0)); } catch(e){ console.warn('Stadtleben:', e); }
  return r;
};
})();
