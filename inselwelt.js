// Flugspiel – Inselwelt, Phase 3 (INSELWELT_KONZEPT.md): die 16 Inseln bekommen einen Steckbrief und sehen nach ihrem Stil aus.
// Laedt nach flugspiel_neu.js (braucht FS_NEU.archipel aus Abschnitt 24) und vor fgr.js/passagiere.js ist egal.
//
// Gleis (03.11.2026): Doerfer, Baeume, Laternen, See, Leuchtturm und Tiere halten Abstand zum Gleis an der Oberflaeche (bahn.js,
// FS.aufGleis); bahn.js ruft danach FS.inselwelt.neuRechnen.
// Insel 17 (03.11.2026): Wildnis mit Riesen-Godzilla – stapft, schaut, bruellt Fahrzeuge an, Stampfen und Beben (Abschnitt 8).
// Phase 4 (03.11.2026): der Fuji in der Naehe bricht aus, danach brennt es an seinem Fuss – loeschen mit Canadair/Feuerwehrboot (Abschnitt 7).
// Leuchttuerme (03.11.2026): auf jeder Insel einer am Wiesenrand (Abschnitt 5g, leuchtturm_glb.js), Lichtkegel nachts (FS.nacht).
// Staedte mit Flughafen (03.11.2026): Vorfeld, Terminal, Tower und Rakete auch dort; die Tuerme im Weg fallen weg (Abschnitt 5f).
// Terminal-Tuer: gläserne Schiebetuer, die fuer die Passagiere aufgeht (ladung.js).
// Phase 3b Tiere (03.11.2026): thematisch je Insel, am Strand Schildkroeten, auf den Seen Entchen (Abschnitt 6).
// Teil 3d (03.11.2026): Seen und Oasen auf 5 Inseln (Abschnitt 5e) – waten, Canadair tankt dort.
// Seen (03.11.2026): ~2,7 m tief, schwimmen und tauchen wie im Geheimland (5e), Schilf, Seerosen, Seegras, Forellen, Libellen (5h).
// Leuchttuerme (03.11.2026): nachts nur ein kleiner Lichtkegel (45 m, Radius 3 m).
// Flughafen komplett (03.11.2026): Rakete als 7. Platz am Vorfeld vor dem A380 statt auf der Wiese, Bahnbefeuerung (Abschnitt 5d).
// Laternen (03.11.2026): an Dorf- und Stadtstrassen (Abschnitt 5c, laterne_glb.js).
// Teil 3c (03.11.2026): Flughafen mit Tower und Terminal im Inselstil (Abschnitt 5b), ein Weg zum Dorf.
// Teil 3b (03.11.2026): Doerfer mit Strassen und Haeusern im Inselstil (Abschnitt 5), Staedte mit Betonstrassen und Tuermen je Stil.
// Teil 3a (03.11.2026):
//   1. Steckbriefe: Stil je Insel (europa 5 + 1 Stadt, asien 4 + 1 Stadt, wueste 4 + 1 Stadt) und Fuji auf 7 Inseln.
//   2. Fuji statt der Kegelhuegel (SFG fuji_glb.js): nur noch auf den Fuji-Inseln, je einer, gegenueber dem Vorfeld. Grenzen wie
//      bisher (der Kegel aus makeHill: gleiche Grundflaeche und Hoehe).
//   3. Boden: Wuesteninseln bekommen Sand statt Wiese.
//   4. Baeume je Stil (InstancedMesh je Baumart und Insel, Grenzen in hitsBuilding): europa Tanne + Laubbaum, asien Kiefer +
//      Kirschbaum, wueste Palme + Kaktus; in Staedten nur wenige. Frei bleiben Landebahn samt Anflug, Vorfeld, Haeuser, Fuji, Steg
//      und Hafen, Raketenrampe.
// Gekruemmter Horizont: alle neuen Flaechen sind klein genug (Baeume) bzw. eingebaute Materialien – die Kruemmung gilt von selbst.
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS || !FS.archipel){ console.warn('inselwelt.js: FS_NEU.archipel fehlt'); return; }
const A = FS.archipel;

// ============================================================================================================================
// 1. Steckbriefe (Nummer wie in ARCHIPEL, flugspiel_neu.js Abschnitt 24)
// ============================================================================================================================
const STECKBRIEF = {
  1: { stil: 'europa' },               // Startinsel
  2: { stil: 'europa', see: true },
  3: { stil: 'asien', fuji: true },
  4: { stil: 'asien' },                // Stadt (asiatisch, Kronen)
  5: { stil: 'europa', fuji: true },
  6: { stil: 'wueste', see: true },
  7: { stil: 'asien', see: true },
  8: { stil: 'wueste', see: true },
  9: { stil: 'europa' },               // Stadt (modern europaeisch)
  10: { stil: 'asien', fuji: true },
  11: { stil: 'wueste', fuji: true },
  12: { stil: 'europa', fuji: true },
  13: { stil: 'asien', fuji: true },
  14: { stil: 'wueste', see: true },
  15: { stil: 'amerika' },             // Stadt Minneapolis (04.11.2026: amerikanisch statt Wuestenstadt – dunkle Glastuerme, Antennen)
  16: { stil: 'europa', fuji: true },
  17: { stil: 'europa', godzilla: true },   // Insel 17: Wildnis mit Riesen-Godzilla
};
for(const e of A.ARCHIPEL) Object.assign(e, STECKBRIEF[e.nr] || { stil: 'europa' });
A.stilAn = (cx, cz) => { const e = A.inselAn(cx, cz); return e ? e.stil : null; };

// Geometrien, die sich alle Inseln teilen: beim Abbau einer Insel nicht freigeben (sharedGeos der Engine)
const GETEILT = new Set();
const sharedGeosVorher = sharedGeos;
sharedGeos = function(){ const s = sharedGeosVorher.apply(this, arguments); for(const g of GETEILT) s.add(g); return s; };

// ============================================================================================================================
// 2. Fuji statt Kegelhuegel
// ============================================================================================================================
// Modell: Mount Fuji - Honshu, Japan by Rafael Kenji Horota, CC-BY-4.0 (fuji_glb.js aus SFG: 2.752 Dreiecke, Grundradius 1, Hoehe 1,
// Fuss auf y = 0, Farben vom Original abgetastet). Ab halber Hoehe abwaerts zur Wiese hin gruener, auf Wuesteninseln zum Sand hin.
const fujiMesh = {};
function fujiVorlage(stil){
  const art = stil === 'wueste' ? 'wueste' : 'wiese';
  if(fujiMesh[art]) return fujiMesh[art];
  if(!window.FUJI_DATEN) return null;
  const d = window.FUJI_DATEN, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
  const col = new Float32Array(d.col.length), fuss = art === 'wueste' ? [0.62, 0.5, 0.3] : [0.24, 0.42, 0.16];
  for(let i = 0; i < d.col.length; i += 3){
    const yy = d.pos[i + 1], f = Math.max(0, Math.min(1, (0.45 - yy) / 0.45)) * 0.6;
    for(let k = 0; k < 3; k++){ const lin = Math.pow(d.col[i + k], 2.2); col[i + k] = lin * (1 - f) + fuss[k] * f; }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(d.idx); geo.computeVertexNormals();
  GETEILT.add(geo);
  fujiMesh[art] = { geo, mat: new THREE.MeshLambertMaterial({ vertexColors: true }) };
  return fujiMesh[art];
}
let bauStil = null;                                     // Stil der Insel, die buildIsland gerade baut (fuer makeHill)
const makeHillVorher = makeHill;
makeHill = function(x, z, rnd, rnd2){
  const v = locale === 'earth' ? fujiVorlage(bauStil) : null;
  if(!v) return makeHillVorher.apply(this, arguments);
  const r = 30 + rnd * 50, h = 20 + rnd2 * 40;          // wie makeHill der Engine (Grenze: hitsBuilding rechnet damit)
  const g = new THREE.Group(), m = new THREE.Mesh(v.geo, v.mat);
  m.scale.set(r, h, r); m.rotation.y = rnd2 * Math.PI * 2; m.castShadow = true; m.receiveShadow = true;
  g.add(m); g.position.set(x, ISLAND_Y, z);
  return { mesh: g, w: r * 2, d: r * 2, h, isHill: true };
};
// Platz: auf der Seite gegenueber dem Vorfeld, bei 55 % des Radius, so gross wie es passt (Radius 30..75 m, Hoehe 0,8 x Radius)
function fujiPlatz(cx, cz){
  const info = islandInfo(cx, cz); if(!info) return null;
  const R = info.radius, pk = parkLocal(cx, cz), side = pk ? -pk.side : 1, rl = rocketLocal(cx, cz);
  // seit 04.11.2026 weiter aussen: auf dieser Seite liegt der Bahnhof neben der Landebahn (bahn.js BF_X 84 m + Bahnsteig + Rand)
  const r = Math.min(75, R * 0.38, (R * 0.9 - 102) / 2); if(r < 30) return null;
  const h = Math.min(60, Math.max(20, r * 0.8)), x = side * (R * 0.9 - r);
  for(const z of [0, 45, -45, 90, -90]){
    if(Math.hypot(x, z) + r > R * 0.95) continue;
    if(rl && Math.hypot(rl.x - x, rl.z - z) < r + PAD_R + 10) continue;
    return { x, z, r1: (r - 30) / 50, r2: (h - 20) / 40, type: 'hill', fuji: true, rFuji: r };
  }
  return null;
}
// Fuji befahrbar (Live-Wunsch 01.01.2027: "mach den Fuji zum Befahren", mit dem Skateboard hoch und ueber den Krater): Hoehenraster
// FUJI_N x FUJI_N aus dem Modell (Dreiecke von oben abgetastet, hoechster Punkt je Zelle, Einheitsberg), in evaFootY ist der Boden dort
// die Fuji-Oberflaeche. Die Kegel-Grenze der Engine (hitsBuilding, type 'hill') gilt weiter fuer Flieger, Figur und Autos; nur solange
// das Skateboard rechnet (FS.skateRechnet, auto.js skateSchritt) ist der Eintrag kein Huegel (type-Getter, hh -1: keine Haus-Grenze) – dann
// tragen Boden und Kanten-Regel (unten am Fuss hat der Berg auf manchen Seiten eine steile Stufe, dort kommt man nicht hinauf).
const FUJI_N = 160; let _fujiR = null; const _fujiZ = new Map();
function fujiRaster(){
  if(_fujiR || !window.FUJI_DATEN) return _fujiR;
  const d = window.FUJI_DATEN, p = d.pos, ix = d.idx, N = FUJI_N, G = new Float32Array(N * N).fill(-1), zelle = (v) => (v + 1) / 2 * N;
  for(let t = 0; t < ix.length; t += 3){ const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ax = p[a], az = p[a + 2], bx = p[b], bz = p[b + 2], cx = p[c], cz = p[c + 2];
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if(Math.abs(det) < 1e-12) continue;
    const i0 = Math.max(0, Math.floor(zelle(Math.min(ax, bx, cx)))), i1 = Math.min(N - 1, Math.ceil(zelle(Math.max(ax, bx, cx)))),
      j0 = Math.max(0, Math.floor(zelle(Math.min(az, bz, cz)))), j1 = Math.min(N - 1, Math.ceil(zelle(Math.max(az, bz, cz))));
    for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const x = (i + 0.5) / N * 2 - 1, z = (j + 0.5) / N * 2 - 1;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, l3 = 1 - l1 - l2;
      if(l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue; const y = l1 * p[a + 1] + l2 * p[b + 1] + l3 * p[c + 1]; if(y > G[i * N + j]) G[i * N + j] = y; } }
  return (_fujiR = G);
}
// Fuji einer Zelle in Weltlage (Mitte, Radius, Hoehe, Drehung wie makeHill: rotation.y = r2 * 2 pi), gemerkt je Zelle
function fujiZelle(cx, cz){
  const k = cx * 8192 + cz; let F = _fujiZ.get(k);
  if(F === undefined){ F = null; const info = islandInfo(cx, cz), b = info && (islandBuildings(cx, cz) || []).find(q => q.fuji);
    if(b){ const w = b.r2 * Math.PI * 2; F = { x: info.wx + b.x, z: info.wz + b.z, r: 30 + b.r1 * 50, h: 20 + b.r2 * 40, c: Math.cos(w), s: Math.sin(w) }; }
    _fujiZ.set(k, F); }
  return F;
}
// Fuji, auf dessen Grundflaeche (x, z) liegt (der Berg steht weit aussen: auch die Nachbarzellen, wie seeBei), sonst null
function fujiHier(x, z){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const F = fujiZelle(pcx + dx, pcz + dz);
    if(F && (x - F.x) * (x - F.x) + (z - F.z) * (z - F.z) <= F.r * F.r) return F; }
  return null;
}
// Hoehe der Fuji-Oberflaeche (Welt-y) oder null
function fujiHoehe(x, z){
  if(locale !== 'earth') return null; const F = fujiHier(x, z); if(!F) return null;
  const wx = x - F.x, wz = z - F.z; if(wx * wx + wz * wz > F.r * F.r) return null; const G = fujiRaster(); if(!G) return null;
  const lx = (wx * F.c - wz * F.s) / F.r, lz = (wx * F.s + wz * F.c) / F.r, N = FUJI_N;          // zurueckgedreht, Einheitsberg
  const fi = Math.max(0, Math.min(N - 1.001, (lx + 1) / 2 * N - 0.5)), fj = Math.max(0, Math.min(N - 1.001, (lz + 1) / 2 * N - 0.5)), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
  const g = (a, b) => Math.max(0, G[a * N + b]);
  return ISLAND_Y + F.h * ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v);
}
FS.fujiHoehe = fujiHoehe; FS.fujiHier = fujiHier;
// Bauwerksliste: alle alten Huegel weg, auf den Fuji-Inseln ein Fuji (und die Haeuser, die darin stuenden, auch weg)
const islandBuildingsVorher = islandBuildings;
islandBuildings = function(cx, cz){
  const key = cx + ',' + cz;
  if(_bldgCache.has(key)) return _bldgCache.get(key);
  const list = islandBuildingsVorher.apply(this, arguments);
  const e = list && A.inselAn(cx, cz);
  if(!e) return list;
  if(e.godzilla){ list.length = 0; _dorfCache.set(cx + ',' + cz, null); _seeCache.set(cx + ',' + cz, null); return list; }   // Insel 17: nur Wildnis
  rocketLocal(cx, cz);                                   // die Rampe zuerst festlegen (sie liest die Liste): immer dieselbe Reihenfolge
  for(let i = list.length - 1; i >= 0; i--) if(list[i].type === 'hill') list.splice(i, 1);
  if(e.fuji && !e.stadt){
    const f = fujiPlatz(cx, cz);
    if(f){
      for(let i = list.length - 1; i >= 0; i--) if(Math.hypot(list[i].x - f.x, list[i].z - f.z) < f.rFuji + 12) list.splice(i, 1);
      // Skateboard und seit 02.01.2027 auch zu Fuss (Live-Befund: "im Krater stecken bleiben", der Kegel sperrte schon unten am Fuss): kein Kegel
      const frei = () => FS.skateRechnet || !!(FS.schritt && eva && !eva.rover);
      Object.defineProperty(f, 'type', { get: () => frei() ? 'fujiFrei' : 'hill', enumerable: true, configurable: true });
      Object.defineProperty(f, 'hh', { get: () => frei() ? -1 : undefined, enumerable: true, configurable: true });
      list.push(f);
    }
  }
  // Stadt (seit 03.11.2026 480 m Radius): innen dicht, aussen nur jeder dritte Turm – sonst ueber 1.500 Meshes je Stadt, und am Rand braucht
  // es Platz fuer Hafen und Bahnhof
  if(e.stadt){ const info = islandInfo(cx, cz);
    for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type === 'tower' && Math.hypot(b.x, b.z) > info.radius * 0.62 && cellRnd(cx, cz, 5800 + i) > 0.33) list.splice(i, 1); } }
  if(e.stadt && FS.aufGleis){ const info = islandInfo(cx, cz);                      // Tuerme weichen Gleis und Bahnhof (bahn.js)
    for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type === 'tower' && FS.aufGleis(info.wx + b.x, info.wz + b.z, 16)) list.splice(i, 1); } }
  if(e.stadt) for(const b of list) if(b.type === 'tower' && b.hw === undefined) b.hw = (14 + 10 * Math.max(b.r1, b.r2)) / 2;
  if(e.stadt){ stadtFlughafen(cx, cz, e, list); feuerwacheStadt(cx, cz, e, list); leuchtturmAnlegen(cx, cz, e, list); stadtStrassen(cx, cz, list); stadtSchanze(cx, cz, e, list); } else dorfAnlegen(cx, cz, e, list);
  seeAnlegen(cx, cz, e, list);
  if(!e.stadt) leuchtturmAnlegen(cx, cz, e, list);                       // Stadt: schon vor den Strassen (sie weichen ihm aus)
  wegweiserAnlegen(cx, cz, e, list);
  return list;
};

// ============================================================================================================================
// 3. Boden: Sand auf den Wuesteninseln
// ============================================================================================================================
// Eigene Sandtextur (Duenen-Koernung), dieselben Meter-UVs wie das Gras (buildIsland: eine Wiederholung je GRASS_TILE_M)
function wuesteTextur(){
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#d8bf83'; g.fillRect(0, 0, 128, 128);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for(let i = 0; i < 2600; i++){
    const v = rnd(), x = rnd() * 128, y = rnd() * 128;
    g.fillStyle = v < 0.5 ? 'rgba(170,138,84,0.35)' : 'rgba(240,222,170,0.4)';
    g.fillRect(x, y, 1 + rnd() * 2, 1);
  }
  for(let i = 0; i < 9; i++){                        // ein paar weiche Duenenwellen
    g.strokeStyle = 'rgba(190,158,100,0.25)'; g.lineWidth = 3; g.beginPath();
    const y0 = rnd() * 128; g.moveTo(0, y0);
    for(let x = 0; x <= 128; x += 8) g.lineTo(x, y0 + Math.sin(x / 20 + i) * 4);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const wuesteMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: wuesteTextur() });

// ============================================================================================================================
// 4. Baeume je Stil
// ============================================================================================================================
// Jede Baumart ist EINE Geometrie mit Vertexfarben (Stamm und Krone in einem), je Insel eine InstancedMesh je Art.
// Masse fuer die Grenze (in m bei Groesse 1): h Hoehe, stamm Stammradius, kroneU Unterkante der Krone, krone Kronenradius.
function bunt(teile, eigen){                            // eigen: nur fuer ein Objekt (wird mit der Insel freigegeben)
  const P = [], N = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), nm = new THREE.Matrix3();
  const v = new THREE.Vector3(), c = new THREE.Color();
  for(const t of teile){
    const g = t.geo.index ? t.geo.toNonIndexed() : t.geo, r = t.rot || [0, 0, 0];
    m.compose(new THREE.Vector3(t.pos[0], t.pos[1], t.pos[2]), q.setFromEuler(e.set(r[0], r[1], r[2], t.ord || 'XYZ')),
      new THREE.Vector3(...(t.scale || [1, 1, 1])));
    nm.getNormalMatrix(m); c.set(t.farbe);
    const p = g.attributes.position, n = g.attributes.normal;
    for(let i = 0; i < p.count; i++){
      v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      C.push(c.r, c.g, c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  out.computeBoundingSphere();
  if(!eigen) GETEILT.add(out);
  return out;
}
const RINDE = 0x6b4a2f, RINDE_HELL = 0x8a6a48;
const BAUM = {
  tanne: { h: 7.7, stamm: 0.35, kroneU: 1.6, krone: 2.2, bau: () => bunt([
    { geo: new THREE.CylinderGeometry(0.25, 0.35, 2, 6), farbe: RINDE, pos: [0, 1, 0] },
    { geo: new THREE.ConeGeometry(2.4, 3.2, 8), farbe: 0x2f5d34, pos: [0, 3.2, 0] },
    { geo: new THREE.ConeGeometry(1.9, 2.8, 8), farbe: 0x356a3a, pos: [0, 4.9, 0], rot: [0, 0.4, 0] },
    { geo: new THREE.ConeGeometry(1.3, 2.4, 8), farbe: 0x3c7440, pos: [0, 6.5, 0], rot: [0, 0.8, 0] }]) },
  laub: { h: 6.8, stamm: 0.4, kroneU: 2.6, krone: 2.6, bau: () => bunt([
    { geo: new THREE.CylinderGeometry(0.25, 0.4, 3.2, 6), farbe: RINDE, pos: [0, 1.6, 0] },
    { geo: new THREE.IcosahedronGeometry(2.2, 0), farbe: 0x4f8a34, pos: [0, 4.4, 0] },
    { geo: new THREE.IcosahedronGeometry(1.6, 0), farbe: 0x5b9a3c, pos: [1.1, 3.9, 0.5] },
    { geo: new THREE.IcosahedronGeometry(1.5, 0), farbe: 0x467d2f, pos: [-0.9, 4.0, -0.6] },
    { geo: new THREE.IcosahedronGeometry(1.4, 0), farbe: 0x62a443, pos: [0.2, 5.4, -0.3] }]) },
  kiefer: { h: 5.6, stamm: 0.35, kroneU: 2.8, krone: 2.4, bau: () => bunt([
    { geo: new THREE.CylinderGeometry(0.2, 0.35, 4.2, 6), farbe: 0x5a3e2a, pos: [0.25, 2.1, 0], rot: [0, 0, -0.12] },
    { geo: new THREE.CylinderGeometry(2.2, 2.6, 0.7, 8), farbe: 0x2e5a3a, pos: [0.6, 4.1, 0] },
    { geo: new THREE.CylinderGeometry(1.5, 1.8, 0.6, 8), farbe: 0x35663f, pos: [-0.9, 3.3, 0.6] },
    { geo: new THREE.CylinderGeometry(1.4, 1.7, 0.6, 8), farbe: 0x3a6f45, pos: [0.9, 5.1, -0.4] }]) },
  kirsche: { h: 6.1, stamm: 0.35, kroneU: 2.3, krone: 2.4, bau: () => bunt([
    { geo: new THREE.CylinderGeometry(0.22, 0.35, 2.6, 6), farbe: 0x4a3328, pos: [0, 1.3, 0] },
    { geo: new THREE.IcosahedronGeometry(2.0, 0), farbe: 0xf2b8c6, pos: [0, 3.8, 0] },
    { geo: new THREE.IcosahedronGeometry(1.4, 0), farbe: 0xf7c9d4, pos: [1.2, 3.4, 0.4] },
    { geo: new THREE.IcosahedronGeometry(1.4, 0), farbe: 0xeaa6b8, pos: [-1.0, 3.5, -0.5] },
    { geo: new THREE.IcosahedronGeometry(1.3, 0), farbe: 0xf9d6de, pos: [0.1, 4.8, 0.2] }]) },
  palme: { h: 6.6, stamm: 0.3, kroneU: 5.4, krone: 3.0, bau: () => {
    const t = [{ geo: new THREE.CylinderGeometry(0.17, 0.28, 6.2, 6), farbe: RINDE_HELL, pos: [0.35, 3.1, 0], rot: [0, 0, -0.11] }];
    for(let i = 0; i < 7; i++){
      const a = i / 7 * Math.PI * 2;
      t.push({ geo: new THREE.BoxGeometry(0.55, 0.07, 3.2), farbe: i % 2 ? 0x3f8a2c : 0x4f9a36,
        pos: [0.7 + Math.sin(a) * 1.4, 5.9, Math.cos(a) * 1.4], rot: [0.38, a, 0], ord: 'YXZ' });
    }
    t.push({ geo: new THREE.IcosahedronGeometry(0.35, 0), farbe: 0x6b4a22, pos: [0.7, 6.0, 0] });
    return bunt(t);
  } },
  kaktus: { h: 3.2, stamm: 0.9, kroneU: 99, krone: 0, bau: () => bunt([
    { geo: new THREE.CylinderGeometry(0.33, 0.4, 3.2, 8), farbe: 0x4f8a3e, pos: [0, 1.6, 0] },
    { geo: new THREE.CylinderGeometry(0.2, 0.2, 0.9, 6), farbe: 0x4f8a3e, pos: [0.6, 1.3, 0], rot: [0, 0, Math.PI / 2] },
    { geo: new THREE.CylinderGeometry(0.2, 0.22, 1.2, 6), farbe: 0x5a9a48, pos: [1.0, 1.9, 0] },
    { geo: new THREE.CylinderGeometry(0.18, 0.18, 0.7, 6), farbe: 0x4f8a3e, pos: [-0.5, 1.8, 0], rot: [0, 0, Math.PI / 2] },
    { geo: new THREE.CylinderGeometry(0.18, 0.2, 0.9, 6), farbe: 0x5a9a48, pos: [-0.8, 2.3, 0] }]) },
};
const BAUM_MIX = {                                       // Anteil je Art (Rest: die zweite)
  europa: [['tanne', 0.5], ['laub', 0.5]],
  asien: [['kiefer', 0.55], ['kirsche', 0.45]],
  wueste: [['palme', 0.45], ['kaktus', 0.55]],
};
const STADT_BAUM = { europa: 'laub', asien: 'kirsche', wueste: 'palme', amerika: 'laub' };
const baumMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const baumGeo = {};
const geoVon = (art) => baumGeo[art] || (baumGeo[art] = BAUM[art].bau());

// Baumliste einer Insel (lokal zur Inselmitte), deterministisch aus der Kachelzelle (Salt ab 5000, jenseits aller Engine-Bereiche); Masse nur aus der Bauwerksliste (Schaetzwerte),
// nicht aus dem fertigen Bau – sonst haenge sie davon ab, ob die Insel schon einmal gebaut war
const _baumCache = new Map();
// Insel 17: kleine Graspiste am Rand (Abschnitt 8, Live-Wunsch 30.12.2026) – Mitte bei x = xf * R (z = 0), laengs z; baumfrei samt Anflug
const GZ_BAHN = { xf: 0.75, L: 200, B: 18, frei: 24, anflug: 90, stand: 22, ein: 9 };   // Lage · Laenge · Breite · baumfrei halbe Breite und ueber die Enden · Mustang vom Ende · Y-Abstand
// Funpark auf der Godzilla-Insel (Live-Wunsch 01.01.2027: "einen Asphaltring mit Kickern und Rampen und ein paar beskatbaren Hindernissen
// und Flaechen", "dann wird die Godzilla-Insel eine Art Funpark", spaeter weiter ausbauen): Asphaltring bei GZ_PARK.ring x R (ausserhalb
// von Godzillas Kreis 0,45 R samt Koerper, innerhalb der Graspiste), in der Mitte ein runder Platz, dazwischen zwei Speichen. Auf dem Ring
// Tische (Rampe hinauf, flache Platte, Rampe hinunter, in beiden Richtungen; der Kicker wirft schon ab Schritttempo ueber den ganzen
// Tisch): vier Kicker, zwei grosse Rampen. Auf dem Platz Funbox, Pyramide, ein Kicker-Tisch und ein niedriger
// Kasten (mit A hinauf). Kaesten gelten in evaFootY (gzParkHoehe), Rampen wie die Rally-Schanzen (schanzeBei -> gzSchanzeBei); die Seiten
// sind Kanten. Alles lokal zur Inselmitte, gemerkt je Zelle; Baeume bleiben weg (inGzPark).
// Live-Wunsch 01.01.2027 abends (Godzilla groesser, "wenn man den Skatepark mehr an den Rand baut, haette Godzilla Platz in der Mitte",
// "zur Mitte hin zeigend neben die Landebahn"): statt des runden Platzes in der Mitte eine Flaeche innen neben der Graspiste (GZ_PARK.flaeche:
// Mitte ab m innen von der Piste, b breit quer, l lang laengs der Piste, zm Versatz laengs), eine Speiche hinueber zum Ring. Die Teile zeigen
// zur Inselmitte (Achse quer zur Piste).
const GZ_PARK = { ring: 0.68, ringB: 10, speiche: 8, linie: 0.35, flaeche: { ab: 60, b: 46, l: 130, zm: -10 } };
function gzFlaeche(R){ const F = GZ_PARK.flaeche, xm = R * GZ_BAHN.xf - F.ab; return { xm, zm: F.zm, x0: xm - F.b / 2, x1: xm + F.b / 2, z0: F.zm - F.l / 2, z1: F.zm + F.l / 2 }; }
const GZ_KICK = { L: 6, H: 1.2, B: 4, ab: 0.6, vmin: 3, peak: 5, tMin: 1.0, tMax: 1.8, luecke: 10 };
const GZ_RAMPE = { L: 9, H: 2.2, B: 4.5, ab: 0.7, vmin: 4, peak: 5.5, tMin: 1.2, tMax: 2.2, luecke: 16 };
const _gzPark = new Map();
function gzPark(cx, cz){
  const k = cx * 8192 + cz; if(_gzPark.has(k)) return _gzPark.get(k);
  const info = islandInfo(cx, cz), e = info && A.inselAn(cx, cz); let P = null;
  if(e && e.godzilla){
    const R = info.radius, rr = R * GZ_PARK.ring, S = [], K = [];
    const schanze = (T, fx, fz, ux, uz) => S.push({ fx, fz, ux, uz, L: T.L, H: T.H, B: T.B, ab: T.ab, vmin: T.vmin, peak: T.peak, tMin: T.tMin, tMax: T.tMax, zoneB: 2 * T.B,
      lx: fx + ux * (2 * T.L + T.luecke), lz: fz + uz * (2 * T.L + T.luecke) });
    // Kasten (Mitte x/z, laengs ux/uz, quer m breit, laengs m lang, h hoch), wahlweise mit Rampen (ohne Absprung) an den Enden
    const kasten = (x, z, ux, uz, quer, laengs, h, rampeL, beide) => { K.push({ x, z, ux, uz, q: quer / 2, l: laengs / 2, h });
      if(!rampeL) return; const T = { L: rampeL, H: h, B: quer / 2, ab: 2, vmin: 1e9, peak: 0, tMin: 1, tMax: 1, luecke: 0 }, a = laengs / 2 + rampeL;
      schanze(T, x - ux * a, z - uz * a, ux, uz); schanze(T, x + ux * a, z + uz * a, -ux, -uz);
      if(beide){ const T2 = Object.assign({}, T, { B: laengs / 2 }), b = quer / 2 + rampeL; schanze(T2, x - uz * b, z + ux * b, uz, -ux); schanze(T2, x + uz * b, z - ux * b, -uz, ux); } };
    // Tisch: Kicker hinauf, Platte (luecke lang, Hoehe H), Kicker hinunter
    const tisch = (T, x, z, ux, uz) => { const a = T.luecke / 2 + T.L; schanze(T, x - ux * a, z - uz * a, ux, uz); schanze(T, x + ux * a, z + uz * a, -ux, -uz);
      K.push({ x, z, ux, uz, q: T.B, l: T.luecke / 2, h: T.H, tisch: true }); };
    for(const [w, T] of [[45, GZ_KICK], [135, GZ_KICK], [225, GZ_KICK], [315, GZ_KICK], [90, GZ_RAMPE], [270, GZ_RAMPE]]){ const a = w * Math.PI / 180;
      tisch(T, Math.cos(a) * rr, Math.sin(a) * rr, -Math.sin(a), Math.cos(a)); }
    const Fl = gzFlaeche(R), xm = Fl.xm, zm = Fl.zm;                                          // Flaeche neben der Piste, alles zur Mitte hin
    tisch(GZ_KICK, xm, zm - 45, -1, 0);                                                      // Kicker-Tisch
    kasten(xm, zm - 15, 1, 0, 6, 10, 1.0, 4, false);                                         // Funbox
    kasten(xm, zm + 15, 1, 0, 6, 6, 1.5, 5, true);                                           // Pyramide
    kasten(xm, zm + 45, 1, 0, 3, 10, 0.45, 0, false);                                        // niedriger Kasten
    P = { R, rr, S, K, info };
  }
  _gzPark.set(k, P); return P;
}
// Park der Insel, in deren Naehe (x, z) liegt (Nachbarzellen wie seeBei), mit lokaler Lage
function gzParkHier(x, z){
  if(locale !== 'earth') return null; const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const P = gzPark(pcx + dx, pcz + dz); if(!P) continue;
    const lx = x - P.info.wx, lz = z - P.info.wz; if(lx * lx + lz * lz < (P.R * 0.8) ** 2) return { P, lx, lz }; }
  return null;
}
function gzKastenBei(P, lx, lz){ let h = 0; for(const K of P.K){ const dx = lx - K.x, dz = lz - K.z, u = dx * K.ux + dz * K.uz, q = -dx * K.uz + dz * K.ux;
  if(Math.abs(u) < K.l && Math.abs(q) < K.q && K.h > h) h = K.h; } return h; }
function gzParkHoehe(x, z){ const H = gzParkHier(x, z); if(!H) return null; const h = gzKastenBei(H.P, H.lx, H.lz); return h > 0 ? ISLAND_Y + h : null; }
function gzSchanzeBei(x, z){ const H = gzParkHier(x, z); if(!H) return null;
  for(const S of H.P.S){ const px = H.lx - S.fx, pz = H.lz - S.fz, t = (px * S.ux + pz * S.uz) / S.L, q = -px * S.uz + pz * S.ux;
    if(t >= 0 && t <= 1 && Math.abs(q) <= S.B) return { S, t, q, info: H.P.info }; }
  return null; }
// Baeume weg: Ring, Platz, Speichen (lokal, rand m dazu)
function inGzPark(x, z, R, rand){ const r = Math.hypot(x, z), rr = R * GZ_PARK.ring;
  const F = gzFlaeche(R); return Math.abs(r - rr) < GZ_PARK.ringB / 2 + rand || (x > F.x0 - rand && x < F.x1 + rand && z > F.z0 - rand && z < F.z1 + rand)
    || (Math.abs(z) < GZ_PARK.speiche / 2 + rand && x > F.x1 - 1 && r < rr); }
FS.gzPark = gzPark; FS.gzParkHoehe = gzParkHoehe;
function inGzBahn(x, z, R, rand){ return Math.abs(x - R * GZ_BAHN.xf) < GZ_BAHN.frei + rand && Math.abs(z) < GZ_BAHN.L / 2 + GZ_BAHN.anflug + rand; }
function inselBaeume(cx, cz){
  const key = cx + ',' + cz;
  if(_baumCache.has(key)) return _baumCache.get(key);
  const info = islandInfo(cx, cz), e = info && A.inselAn(cx, cz);
  let out = null;
  if(e){
    out = [];
    const R = info.radius, pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz), list = islandBuildings(cx, cz) || [];
    const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
    const ziel = Math.round(R * (e.stadt ? 0.06 : e.godzilla ? 0.6 : 0.22)), see = seeVon(cx, cz);
    if(see && see.oase) for(let i = 0; i < 9; i++){                                     // Palmen rings um die Oase
      const a = i / 9 * Math.PI * 2 + cellRnd(cx, cz, 5910 + i) * 0.4, rr = see.r + 6 + cellRnd(cx, cz, 5920 + i) * 5;
      const x = see.x + Math.cos(a) * rr, z = see.z + Math.sin(a) * rr;
      if(Math.abs(x) < 30 || Math.hypot(x, z) > R * 0.9 || aufStrasse(cx, cz, x, z, 3)) continue;
      out.push({ x, z, art: 'palme', s: 0.9 + cellRnd(cx, cz, 5930 + i) * 0.4, dreh: a * 3 });
    }
    for(let i = 0; i < ziel * 5 && out.length < ziel; i++){
      const a = cellRnd(cx, cz, 5000 + i * 3) * Math.PI * 2, rr = R * (0.15 + 0.75 * Math.sqrt(cellRnd(cx, cz, 5001 + i * 3)));
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if(Math.abs(x) < 30 && !e.godzilla) continue;                                     // Landebahn samt Anflug
      if(e.godzilla && (inGzBahn(x, z, R, 4) || inGzPark(x, z, R, 5))) continue;         // Insel 17: Graspiste samt Anflug, Funpark
      if(pk && inParkLocal(pk, x, z, 12)) continue;                                      // Vorfeld und Rollweg
      const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW));
      if(Math.abs(dw) < 0.3 && rr > R * 0.55) continue;                                  // Steg und Hafen
      if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + 10) continue;                    // Raketenrampe
      let frei = true;
      for(const b of list){
        if(b.type === 'hill'){ if(Math.hypot(x - b.x, z - b.z) < 30 + b.r1 * 50 + 4){ frei = false; break; } continue; }
        const hw = b.hwS || (b.type === 'tower' ? 13 : 8);
        if(Math.abs(x - b.x) < hw + 4 && Math.abs(z - b.z) < hw + 4){ frei = false; break; }
      }
      if(!frei) continue;
      if(aufStrasse(cx, cz, x, z, 3)) continue;                                        // Strassen und Platz
      if(see && Math.hypot(x - see.x, z - see.z) < see.r + 5) continue;                 // nicht in den See
      if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, 3)) continue;                                   // nicht aufs Gleis
      if(out.some(t => Math.hypot(t.x - x, t.z - z) < 4.5)) continue;
      const mix = BAUM_MIX[e.stil] || BAUM_MIX.europa, w = cellRnd(cx, cz, 5002 + i * 3);
      const art = e.stadt ? STADT_BAUM[e.stil] : e.godzilla ? ['tanne', 'laub', 'kiefer'][Math.floor(w * 3) % 3] : (w < mix[0][1] ? mix[0][0] : mix[1][0]);
      out.push({ x, z, art, s: 0.8 + w * 0.5, dreh: w * 37 % (Math.PI * 2) });
    }
  }
  _baumCache.set(key, out);
  return out;
}
FS.inselBaeume = inselBaeume;
function baeumeBauen(g, cx, cz){
  const liste = inselBaeume(cx, cz); if(!liste || !liste.length) return;
  const jeArt = {};
  for(const t of liste) (jeArt[t.art] = jeArt[t.art] || []).push(t);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0);
  for(const art in jeArt){
    const l = jeArt[art], im = new THREE.InstancedMesh(geoVon(art), baumMat, l.length);
    l.forEach((t, i) => { m.compose(new THREE.Vector3(t.x, ISLAND_Y, t.z), q.setFromAxisAngle(ach, t.dreh), new THREE.Vector3(t.s, t.s, t.s)); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;                           // die Huelle waere die eines Baums in der Inselmitte
    im.castShadow = true;
    g.add(im);
  }
}
// Grenze: unten der Stamm (dort laeuft die Figur, ihr Kopf ist unter 2,2 m), darueber die Krone (Flugzeuge)
function trifftBaum(x, y, z){
  const ay = y - ISLAND_Y; if(ay > 11 || ay < -1) return false;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const lx = x - info.wx, lz = z - info.wz;
    if(lx * lx + lz * lz > info.radius * info.radius) continue;
    const liste = inselBaeume(pcx + dx, pcz + dz); if(!liste) continue;
    for(const t of liste){
      const ddx = lx - t.x, ddz = lz - t.z; if(Math.abs(ddx) > 4 || Math.abs(ddz) > 4) continue;
      const B = BAUM[t.art], s = t.s, d = Math.hypot(ddx, ddz);
      if(ay > B.h * s) continue;
      if(ay < Math.max(2.2, B.kroneU * s)){ if(d < B.stamm * s + 0.2) return true; }
      else if(d < B.krone * s * 0.8) return true;
    }
  }
  return false;
}
const hitsBuildingVorher = hitsBuilding;
hitsBuilding = function(x, y, z){
  if(hitsBuildingVorher.apply(this, arguments)) return true;
  return locale === 'earth' && (trifftBaum(x, y, z) || trifftLaterne(x, y, z) || trifftRiese(x, y, z));
};

// ============================================================================================================================
// 5. Doerfer und Strassen (Teil 3b, 03.11.2026)
// ============================================================================================================================
// Statt verstreuter Haeuser ein Dorf je Insel (ausser den Staedten): auf der Vorfeld-Seite, hinter dem Vorfeld. Eine Zufahrt fuehrt
// von der Aussenkante des Vorfelds quer zur Bahn ins Dorf, dort kreuzt die Dorfstrasse (parallel zur Bahn); an der Kreuzung ein Platz,
// am Ende der Dorfstrasse das Wahrzeichen (europa Kirche, asien Pagode, wueste Kuppelbau mit Turm). Haeuser beidseits der Strassen,
// die Tuer zur Strasse. Strassen: Kies 6 m breit (Dorf), Beton 10 m (Stadt: ein Raster zwischen den Tuermen); so breit und so
// gerade, dass spaeter Autos darauf fahren koennen. Flache Streifen mit Stuetzpunkten alle 10 m (gekruemmter Horizont).
// Die Haeuser stehen in der Bauwerksliste der Engine (Typ 'house', mit hw/hh und den Massen in b.dorf): Grenzen, KI-Hoehen und
// Baumabstand gelten von selbst. r1/r2 sind so gesetzt, dass die Schaetzungen der Engine (KI-Hoehen) ungefaehr passen.
// Live-Wunsch 30.12.2026 ("die Strassen in den Orten sind zu schmal, wir muessten sie doppelt so breit machen"): Dorf 6 -> 12 m, Stadt 10 -> 20 m;
// die Haeuser ruecken mit (HAUS_VERSATZ 11 -> 14: Hausfront 9 m von der Mitte, 3 m Gehweg), die Zufahrt laesst am Vorfeld ZUFAHRT_FREI m frei
const PP_WEG_B = 6;   // Zufahrt zum Feuerwehr-Parkplatz (31.12.2026)
const STRASSE_B = 12, STADT_STRASSE_B = 20, STADT_STRASSE_BAHN = 14, HAUS_ABST = 15, HAUS_VERSATZ = 14, ZUFAHRT_FREI = 22, PLATZ_R = 13, WEG_B = 8;
// 31.12.2026: alle Strassen grau mit schwarzer Markierung (Dorf vorher beige)
const kiesMat = new THREE.MeshLambertMaterial({ color: 0x75797e });
const betonMat = new THREE.MeshLambertMaterial({ color: 0x6e7277 });
const platzMat = new THREE.MeshLambertMaterial({ color: 0xcfc5ae });
const _dorfCache = new Map();                            // Zelle -> { strassen: [{ ax, az, bx, bz, b, y }], platz: { x, z, r } | null, beton }
function dorfVon(cx, cz){ return _dorfCache.get(cx + ',' + cz) || null; }
function abstandStrecke(px, pz, s){
  const vx = s.bx - s.ax, vz = s.bz - s.az, l2 = vx * vx + vz * vz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - s.ax) * vx + (pz - s.az) * vz) / l2)) : 0;
  return Math.hypot(px - (s.ax + vx * t), pz - (s.az + vz * t));
}
function aufStrasse(cx, cz, x, z, rand){
  const d = dorfVon(cx, cz); if(!d) return false;
  for(const s of d.strassen) if(abstandStrecke(x, z, s) < s.b / 2 + rand) return true;
  if(aufSandLokal(d, x, z, rand)) return true;                                                // Sandwege, Rampen, Landezone
  return !!(d.platz && Math.hypot(x - d.platz.x, z - d.platz.z) < d.platz.r + rand);
}
FS.aufStrasse = aufStrasse;

// ---- 5c. Rallye-Rundkurs, Schanze, Gleis-Sprung (Live-Wunsch 30.12.2026, Umbau 31.12.2026, fuer den Kleinen) --------------------------
// Neben den Asphaltstrassen Erdwege (eigene Liste d.sand: keine Laternen, keine Fussgaenger, kein Stadtverkehr; Baeume, Seen, Leuchtturm
// und Wegweiser weichen ihnen ueber aufStrasse aus). Alle Lagen sind gleich gebaut: Vorfeld bei x = side * 20..50, Bahnhof bei
// x = -side * 84 laengs z, Terminal am Ende +z * sign(tz). Wunsch 31.12.: breiter, erdiger, richtige Kurven (Ecken als Kreisboegen),
// ein geschlossener Rundkurs und die grosse Schanze ueber die Bahnhofsmitte (unterm Dach durch, drueber weg) mit je einer Rampe auf
// beiden Seiten, auf der man immer landet:
//   Zubringer: Terminal-Weg -> am Tower vorbei -> hinter dem Landebahnende quer -> auf den Rundkurs (innere Gerade)
//   Rundkurs (Rechteck mit runden Ecken): innere Gerade zwischen Bahn und Bahnhof (u = 40, u = Abstand von der Bahnachse Richtung
//     Bahnhof) -> quer zur Doppelschanze in der Bahnhofsmitte (Rampe innen bergauf, Flug ueber Bahnsteige + Gleis, Landung auf der
//     Rampe aussen bergab; zurueck genauso) -> aeussere Gerade hinter dem Bahnhof -> quer zum Gleis-Sprung 110 m weiter (zwei Kicker,
//     hin und zurueck) -> wieder auf die innere Gerade. Beide Richtungen fahrbar.
//   Surfinseln (wie surfen.js SURF): ein Weg zum Brett – hinter dem Gleis von der aeusseren Geraden aus, sonst vom Dorf aus.
// Auf den Wegen fahren die Autos rutschiger (auto.js, Untergrund 'sand'). Rampenhoehe: evaFootY (laufen und fahren hinauf).
const SAND_B = 11, KURVE_R = 12;
const UEBERGANG = { GERADE: 20, L: 10, KURVE: 14, BREIT: 0.9 };   // Erdweg -> Strassenende: gerades Stueck, Verlauf auf der Strasse, Kurvenradius, Breite x Strasse
// Doppelschanze: Kante 10 m neben der Gleisachse (Bahnsteig/Dach enden bei 7,1 m), Rampe 12 m lang, 3,5 m hoch; Landung bei landT der Gegenrampe
const SCHANZE = { kante: 10, L: 12, H: 3.5, B: 5, peak: 7, ab: 0.75, vmin: 4, tMin: 1.4, tMax: 2.4, landT: 0.55 };
const KICKER = { kante: 5, L: 6, H: 1.2, B: 4.5, land: 16, peak: 5, ab: 0.6, vmin: 3, tMin: 1.0, tMax: 1.8 };
const RUND = { innen: 40, aussen: [126, 122, 118], zuB: 9,          // u der Geraden (aussen: erste, die passt), Zubringer breit
  // Lage laengs [Schanze, Kicker] ab Bahnhofsmitte (in Richtung Terminal +): erst unterm Dach; Fuji-Inseln (Berg hinter dem Bahnhof): am Bahnsteigende
  lagen: [[0, -110], [-20, -130], [20, -90], [-35, -145], [62, 172], [-62, -172]] };
const SURF_W = { 1: 225, 12: 180, 7: 180, 13: 165 };                     // wie surfen.js SURF (Grad; Brett auf dem Sandring)
// Polylinie mit runden Ecken (Kreisbogen Radius r, an kurzen Stuecken kleiner), Bogen in Schritten <= 3 m
function rundePunkte(P, r){
  if(P.length < 3) return P.map(p => p.slice());
  const out = [P[0].slice()];
  for(let i = 1; i < P.length - 1; i++){
    const a = P[i - 1], b = P[i], c = P[i + 1];
    let ux = a[0] - b[0], uz = a[1] - b[1], vx = c[0] - b[0], vz = c[1] - b[1];
    const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz); if(lu < 0.5 || lv < 0.5){ out.push(b.slice()); continue; }
    ux /= lu; uz /= lu; vx /= lv; vz /= lv;
    const th = Math.acos(Math.max(-1, Math.min(1, ux * vx + uz * vz)));      // Winkel zwischen den Schenkeln
    if(th > Math.PI - 0.02){ out.push(b.slice()); continue; }
    const tan2 = Math.tan(th / 2), tmax = Math.min(lu * (i === 1 ? 0.9 : 0.5), lv * (i === P.length - 2 ? 0.9 : 0.5));
    const t = Math.min(r / tan2, tmax), rr = t * tan2;
    let hx = ux + vx, hz = uz + vz; const hl = Math.hypot(hx, hz); hx /= hl; hz /= hl;
    const mx = b[0] + hx * rr / Math.sin(th / 2), mz = b[1] + hz * rr / Math.sin(th / 2);
    const a1 = Math.atan2(b[1] + uz * t - mz, b[0] + ux * t - mx), a2 = Math.atan2(b[1] + vz * t - mz, b[0] + vx * t - mx);
    const dw = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)), n = Math.max(2, Math.ceil(Math.abs(dw) * rr / 3));
    for(let k = 0; k <= n; k++){ const w = a1 + dw * k / n; out.push([mx + Math.cos(w) * rr, mz + Math.sin(w) * rr]); }
  }
  out.push(P[P.length - 1].slice());
  return out;
}
// Langstrecke (Oval, 31.12.2026): Kurvenradius (Mitte), Abstand der nahen Geraden zur aeusseren Geraden des Rundkurses, halbe Laenge der
// Geraden, Steilkurve aussen H m hoch (Profil q^2 ueber die Breite) plus Wall WALL m, Buckelpiste (Hoehe, Abstand der Buckel)
const OVAL = { rc: [24, 20, 16], abstand: [32, 46, 62], hlMax: 160, hlMin: 40, rcInnen: [15, 13], hlInnen: 120, H: 5, WALL: 5, BUCKEL: 0.55, PER: 7 };   // 31.12.: Steilkurve doppelt so hoch (Live-Wunsch)
// Strandring (31.12.2026): Schritt (Grad), Abstaende vom Mittelpunkt (Anteil R, erster freier zaehlt), Glaettung (Nachbarn je Seite),
// Abstand zu Rampen/Oval, Gleisquerung hoechstens GLEIS_MAX m Luecke und nicht naeher als BAHNHOF_FREI am Bahnhof, Sprung alle SPRUNG_AB m
const RING = { SCHRITT: 1.5, R: [0.9, 0.87, 0.84, 0.81, 0.78, 0.75, 0.72, 0.69, 0.66, 0.63, 0.6, 0.57], GLATT: 3, ABST: 6, GLEIS_MAX: 170, BAHNHOF_FREI: 75, SPRUNG_AB: 260, ZWEIG_B: 9,
  ANLAUF: 24, KURVE: 34, KUERZ: 5, LUECKE_UMWEG: 70, GERADE_MIN: 0.8, UM: [0.945, 0.935, 0.925, 0.915] };   // GERADE_MIN: schraeg uebers Gleis bis ~37 Grad   // Gleisquerung: gerader Anlauf, Bogenradius; Abzweig durch eine Schanzenluecke: hoechstens so viel weiter
const OVAL_SPRUNG = { kante: 6, L: 9, H: 2.2, B: 5, peak: 4.5, ab: 0.7, vmin: 4, tMin: 1.0, tMax: 2.0, landT: 0.55 };
// Strandrunde (31.12.2026, Live-Wunsch "die Kicker an Land etwas mehr Abstand, dann hat man mehr Zeit fuer eine Drehung", "die normalen
// Kicker koennen auch etwas weiter auseinander"): Luecke zwischen den Kanten 18 m (normal) bzw. 24 m (Schraube), hoeherer Bogen, laenger in der Luft
const RING_SPRUNG = Object.assign({}, OVAL_SPRUNG, { kante: 9, peak: 5.5, tMin: 1.2, tMax: 2.5 });
const SCHRAUBE_SPRUNG = Object.assign({}, OVAL_SPRUNG, { kante: 12, peak: 6.5, tMin: 1.6, tMax: 3.0 });
// Ovalpunkte (lokal), alle ~1,5 m: nahe Gerade bei u1, Kurve um (u1 + rc, zm +- hl), ferne Gerade bei u1 + 2 rc; geschlossen
function ovalPunkte(X, u1, rc, zm, hl){
  const Q = [], uc = u1 + rc, st = 1.5;
  for(let z = zm - hl; z < zm + hl; z += st) Q.push([u1, z]);
  for(let k = 0, n = Math.ceil(Math.PI * rc / st); k < n; k++){ const f = Math.PI - Math.PI * k / n; Q.push([uc + rc * Math.cos(f), zm + hl + rc * Math.sin(f)]); }
  for(let z = zm + hl; z > zm - hl; z -= st) Q.push([u1 + 2 * rc, z]);
  for(let k = 0, n = Math.ceil(Math.PI * rc / st); k < n; k++){ const f = -Math.PI * k / n; Q.push([uc + rc * Math.cos(f), zm - hl + rc * Math.sin(f)]); }
  Q.push(Q[0].slice());
  return Q.map(([u, z]) => [X(u), z]);
}
// Zusatzhoehe auf der Langstrecke (lokal): Steilkurve (setzt 6 m vor der Kurve ein) und Buckel
function zusatzLokal(d, x, z){
  let h = 0;
  for(const S of d.steil || []){
    const dx = x - S.cx, dz = z - S.cz, rho = Math.hypot(dx, dz), inn = S.r - S.b / 2, aus = S.r + S.b / 2;
    if(rho < inn || rho > aus + S.berm) continue;
    let f = Math.max(0, Math.min(1, (dx * S.ax + dz * S.az + 6) / 12)); if(f <= 0) continue; f = f * f * (3 - 2 * f);
    const q = (rho - inn) / S.b, hq = rho <= aus ? S.H * q * q : S.H * (1 - (rho - aus) / S.berm);
    h = Math.max(h, hq * f);
  }
  for(const B of d.buckel || []){
    const vx = B.bx - B.ax, vz = B.bz - B.az, L = Math.hypot(vx, vz) || 1, t = ((x - B.ax) * vx + (z - B.az) * vz) / L, q = Math.abs((x - B.ax) * vz - (z - B.az) * vx) / L;
    if(t < 0 || t > L || q > B.b / 2 + 1) continue;
    const seit = q <= B.b / 2 ? 1 : 1 - (q - B.b / 2);                                    // 1 m Boeschung seitlich
    h = Math.max(h, B.H * Math.pow(Math.sin(Math.PI * t / B.per), 2) * seit);
  }
  return h;
}
// Band mit Hoehen (Langstrecke): quer 7 Spalten ueber die Breite, dazu je eine Randspalte (Wall/Boeschung), die auf den Wegrand
// zusammenfaellt, wo dort nichts hoch ist
function hochBand(W, d){
  const P = W.P, b = W.b, ext = OVAL.WALL, cols = [-b / 2 - 1.2]; for(let k = 0; k <= 6; k++) cols.push(-b / 2 + b * k / 6); cols.push(b / 2 + ext);
  const pos = [], uv = [], idx = [], nc = cols.length; let v = 0;
  for(let i = 0; i < P.length; i++){
    const p = P[Math.max(0, i - 1)], n = P[Math.min(P.length - 1, i + 1)]; let tx = n[0] - p[0], tz = n[1] - p[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let nx = tz, nz = -tx; if(nx * (P[i][0] - W.mitte[0]) + nz * (P[i][1] - W.mitte[1]) < 0){ nx = -nx; nz = -nz; }   // nach aussen
    if(i > 0) v += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 12;
    const hAt = (o) => zusatzLokal(d, P[i][0] + nx * o, P[i][1] + nz * o);
    for(let c = 0; c < nc; c++){
      let o = cols[c]; const rand = c === 0 || c === nc - 1, nb = c === 0 ? -b / 2 : b / 2;
      if(rand && hAt(o) < 0.01 && hAt(nb) < 0.01) o = nb;                                   // nichts hoch: Randspalte faellt weg
      pos.push(P[i][0] + nx * o, 0.036 + hAt(o), P[i][1] + nz * o); uv.push(Math.max(0, Math.min(1, (o + b / 2) / b)), v);
    }
    if(i > 0) for(let c = 0; c < nc - 1; c++){ const a = (i - 1) * nc + c, e = i * nc + c;                       // Dreiecke von oben gegen den Uhrzeigersinn (Vorderseite oben)
      const ax = pos[a * 3], az = pos[a * 3 + 2], bx2 = pos[(a + 1) * 3], bz2 = pos[(a + 1) * 3 + 2], ex = pos[e * 3], ez2 = pos[e * 3 + 2];
      if((bz2 - az) * (ex - ax) - (bx2 - ax) * (ez2 - az) >= 0) idx.push(a, a + 1, e, a + 1, e + 1, e); else idx.push(a, e, a + 1, a + 1, e, e + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; for(let i = 0; i < nr.count; i++) if(nr.getY(i) < 0) nr.setXYZ(i, -nr.getX(i), -nr.getY(i), -nr.getZ(i));   // nach oben
  return g;
}
function sandAnlegen(cx, cz, e, list, o){
  const d = _dorfCache.get(cx + ',' + cz); if(!d) return;
  d.sand = []; d.schanzen = []; d.wege = []; d.hoch = []; d.steil = []; d.buckel = []; d.uebergang = [];
  const info = islandInfo(cx, cz), { R, side, pk, rl, fuji } = o, s = side, rwHalb = Math.min(260, R * 1.4) / 2;   // wie Flugspiel.html buildIsland rwLen
  const gleis = (x, z, r) => !!(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, r));
  const frei = (x, z, rand, amRand) => {
    if(!amRand && Math.hypot(x, z) + rand > R * 0.95) return false;
    if(pk && inParkLocal(pk, x, z, rand)) return false;
    if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + rand + 2) return false;
    if(fuji && Math.hypot(x - fuji.x, z - fuji.z) < fuji.rFuji + rand + 4) return false;
    // Landebahn und Rollweg zum Vorfeld (Live-Befund 01.01.2027: "ein paar Rally-Strecken kreuzen die Startbahnen"): Bahn 24 m breit, rwHalb lang
    if(!e.godzilla && Math.abs(x) < 12 + rand + 3 && Math.abs(z) < rwHalb + rand + 6) return false;
    if(!e.godzilla && Math.abs(x) < 22 + rand && Math.abs(z) < 8 + rand + 2) return false;
    return !list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hw || 8) + rand && Math.abs(b.z - z) < (b.hw || 8) + rand);
  };
  // Strecke pruefen (alle 3 m): frei, nicht aufs Gleis (ausser gleisOk), am Rand nur, wenn amRand (Weg bis in den Sand)
  const ok = (ax, az, bx, bz, b, gleisOk, amRand) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
    for(let i = 0; i <= n; i++){ const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if(!frei(x, z, b / 2 + 0.5, amRand && i > n / 2)) return false;
      if(!gleisOk && gleis(x, z, b / 2 + 1)) return false; }
    return true;
  };
  const kette = (P, b, amRand) => { for(let i = 1; i < P.length; i++) if(!ok(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], b, false, amRand && i === P.length - 1)) return false; return true; };
  // Weg: Punkte (schon gerundet) als Band zum Zeichnen (d.wege) und als Stuecke fuer Untergrund/Ausweichen (d.sand)
  // Aufweitung (31.12.2026, Live-Wunsch "die Kreuzungen insgesamt koennten smoother werden"): an einer Einmuendung (Ende auf der Mitte
  // des anderen Wegs) wird der Weg trichterfoermig breiter – auf dem anderen Weg unsichtbar (Erde auf Erde), davor eine weiche Ecke
  const aufweiten = (P, b, anf, end) => { const Q = P.map(p => p.slice()), B = Q.map(() => b);
    const ende = () => { const n = Q.length, a = Q[n - 2], e = Q[n - 1], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if(l < 17) return;
      const ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l; Q.pop(); B.pop();
      for(const [dd, f] of [[16, 1], [11, 1.12], [8, 1.4], [5.5, 2.05], [0, 2.4]]){ Q.push([e[0] - ux * dd, e[1] - uz * dd]); B.push(b * f); } };
    if(end) ende(); if(anf){ Q.reverse(); B.reverse(); ende(); Q.reverse(); B.reverse(); }
    return { Q, B }; };
  const weg = (P, b, y, auf) => { if(auf && (auf.a || auf.e)){ const { Q, B } = aufweiten(P, b, auf.a, auf.e); d.wege.push({ P: Q, b, B, y: y || 0.036 }); }
    else d.wege.push({ P, b, y: y || 0.036 });
    for(let i = 1; i < P.length; i++) d.sand.push({ ax: P[i - 1][0], az: P[i - 1][1], bx: P[i][0], bz: P[i][1], b, y: y || 0.036, art: 'weg' }); };
  const rampe = (K, fx, fz, ux, uz, extra) => Object.assign({ fx, fz, ux, uz, L: K.L, H: K.H, B: K.B, ab: K.ab, vmin: K.vmin, peak: K.peak,
    tMin: K.tMin, tMax: K.tMax, zoneB: 2 * K.B, lx: fx + ux * (K.L + K.kante + K.land), lz: fz + uz * (K.L + K.kante + K.land) }, extra || {});
  const rampeSand = (S) => d.sand.push({ ax: S.fx, az: S.fz, bx: S.fx + S.ux * S.L, bz: S.fz + S.uz * S.L, b: 2 * S.B, y: 0.036, art: 'rampe' });
  // Bahnhof (lokal): bahn.js BAHNHOF; nur das gerade Inselgleis laengs z
  const B = FS.bahn && FS.bahn.BAHNHOF.find(b => b.nr === e.nr); if(!B || !e.d) return;
  const bx = B.x - (e.zelle[0] + e.d[0]) * CELL, bz = B.z - (e.zelle[1] + e.d[1]) * CELL;
  const bahnOk = Math.abs(B.uz) > 0.98 && Math.abs(bx + s * 84) < 3;
  const w = o.weg, ez = w ? Math.sign(w.z - o.z0) || s : s;
  // Uebergang Erde -> Asphalt (31.12.2026, Live-Wunsch "koennten die Rally-Strassen am Ende eines Dorfes nahtlos in die Asphaltstrassen uebergehen?"):
  // ein Erdweg, der an einem Strassenende ankommt, laeuft die letzten UEBERGANG.GERADE m in Strassenrichtung und weitet sich auf die
  // Strassenbreite; auf den letzten UEBERGANG.L m der Strasse geht der Asphalt in Erde ueber (d.uebergang, sandBauen), die Markierung endet davor.
  const asphaltEnden = [{ x: o.xe, z: o.z0, ux: s, uz: 0, b: STRASSE_B }];
  if(o.lp + o.lm > 20) asphaltEnden.push({ x: o.xc, z: o.z0 + o.lp, ux: 0, uz: 1, b: STRASSE_B }, { x: o.xc, z: o.z0 - o.lm, ux: 0, uz: -1, b: STRASSE_B });
  if(w) asphaltEnden.push({ x: w.x, z: w.z, ux: 0, uz: ez, b: WEG_B });
  const amEnde = (x, z) => asphaltEnden.find(A => Math.hypot(A.x - x, A.z - z) < 0.5) || null;
  // Weg von p zum Strassenende A: Bogen, dann gerade in Strassenrichtung hinein; null, wenn das nicht frei ist (dann gerade wie bisher)
  const zumEnde = (p, A, b, amRand, extra) => { const U = UEBERGANG, at = (t) => [A.x + A.ux * t, A.z + A.uz * t];
    for(const g of [U.GERADE, 12, 7]){ const k = at(g);                     // kurz, wenn gleich dahinter etwas steht (Wahrzeichen am Ende der Dorfstrasse)
      if((p[0] - A.x) * A.ux + (p[1] - A.z) * A.uz < g * 0.6 || Math.hypot(p[0] - k[0], p[1] - k[1]) < 8) continue;   // nicht zurueck ueber die Strasse
      if(!ok(k[0], k[1], A.x, A.z, b, false, false) || !ok(k[0], k[1], p[0], p[1], b, false, amRand) || (extra && !extra(p, k))) continue;
      return rundePunkte([p, k, at(g * 0.3)], Math.min(U.KURVE, g)).concat([4, 2].filter(t => t < g * 0.3 - 0.5).map(at), [[A.x, A.z]]); }
    // Ecke (geradeaus steht gleich etwas, das Ziel liegt seitlich): kurz hinter dem Strassenende quer weg, der Anfang liegt unter dem Verlauf
    for(const g of [5, 3]){ const k = at(g);
      if((p[0] - A.x) * A.ux + (p[1] - A.z) * A.uz < -5 || Math.hypot(p[0] - k[0], p[1] - k[1]) < 10) continue;
      if(!ok(k[0], k[1], A.x, A.z, b, false, false) || !ok(k[0], k[1], p[0], p[1], b, false, amRand) || (extra && !extra(p, k))) continue;
      return rundePunkte([p, k, at(-2)], 6); }
    return null; };
  const asphaltWeg = (P, b, y, A, anf, breit = true) => { const { Q, B } = anf ? aufweiten(P, b, true, false) : { Q: P.map(q => q.slice()), B: P.map(() => b) }, U = UEBERGANG;
    for(let i = 0; i < Q.length; i++){ const dd = Math.hypot(Q[i][0] - A.x, Q[i][1] - A.z);
      if(breit && dd < U.GERADE){ const f = 1 - dd / U.GERADE; B[i] = Math.max(B[i], b + (A.b * U.BREIT - b) * f * f * (3 - 2 * f)); } }
    d.wege.push({ P: Q, b, B, y: y || 0.036 });
    for(let i = 1; i < P.length; i++) d.sand.push({ ax: P[i - 1][0], az: P[i - 1][1], bx: P[i][0], bz: P[i][1], b, y: y || 0.036, art: 'weg' });
    /* 01.01.2027 (Live-Wunsch "die Rally-Strassen sollen nicht auf die Asphaltstrassen drauf gehen, sondern hart mit ihnen treffen"): kein Erd-Verlauf mehr auf dem Asphalt (d.uebergang bleibt leer) */ };
  const X = (u) => bx + s * (84 - u);                                     // u: Abstand von der Bahnachse Richtung Bahnhof -> lokales x
  let aussenPunkt = null;
  for(const [dz, dk] of RUND.lagen){                                     // erste Lage, in die der ganze Rundkurs passt
    if(!bahnOk || !w || d.schanzen.length) break;
    const zj = bz + ez * dz, zk = bz + ez * dk, ui = RUND.innen;
    const Si = rampe(SCHANZE, X(84 - SCHANZE.kante - SCHANZE.L), zj, -s, 0), So = rampe(SCHANZE, X(84 + SCHANZE.kante + SCHANZE.L), zj, s, 0);
    const landAuf = (Z) => [Z.fx + Z.ux * Z.L * SCHANZE.landT, Z.fz + Z.uz * Z.L * SCHANZE.landT];
    [Si.lx, Si.lz] = landAuf(So); [So.lx, So.lz] = landAuf(Si); Si.gross = So.gross = true;
    const K1 = rampe(KICKER, X(84 - KICKER.kante - KICKER.L), zk, -s, 0), K2 = rampe(KICKER, X(84 + KICKER.kante + KICKER.L), zk, s, 0);
    const kickerOk = gleis(bx, zk, 0) && ok(Si.fx, zj, Si.fx + Si.ux * Si.L, zj, 2 * SCHANZE.B, true) && ok(So.fx, zj, So.fx + So.ux * So.L, zj, 2 * SCHANZE.B, true);
    // innen: Schanzenfuss -> Ecke -> Ecke -> Kickerfuss
    const A = rundePunkte([[Si.fx, zj], [X(ui), zj], [X(ui), zk], [K1.fx, zk]], KURVE_R);
    if(kickerOk && kette(A, SAND_B)){
      let Bp = null;
      for(const ua of RUND.aussen){ const P = rundePunkte([[K2.fx, zk], [X(ua), zk], [X(ua), zj], [So.fx, zj]], KURVE_R);
        if(kette(P, SAND_B)){ Bp = P; aussenPunkt = [X(ua), (zj + zk) / 2]; break; } }
      if(Bp){
        // Zubringer vom Terminal, muendet tangential in die innere Gerade
        const zq = ez * (Math.min(260, R * 1.4) / 2 + 20);
        const Z = rundePunkte([[w.x + s * 2, w.z - ez * 29], [w.x + s * 17.5, w.z - ez * 13], [w.x + s * 17.5, zq], [X(ui), zq], [X(ui), (zj + zk) / 2]], KURVE_R);
        if(kette(Z, RUND.zuB)) weg(Z, RUND.zuB, 0.034, { e: true });
        weg(A, SAND_B); weg(Bp, SAND_B);
        for(const S of [Si, So, K1, K2]){ rampeSand(S); d.schanzen.push(S); }
      }
    }
  }
  // Langstrecke (Live-Wunsch 31.12.2026: "ein paar mehr und laengere Strecken mit ein paar Spruengen und ein paar sandigen Steilkurven"):
  // ein Oval (Geraden laengs der Bahn), beide Enden als Steilkurve (aussen OVAL.H m hoch, dahinter ein Wall), auf der fernen Geraden eine
  // Doppelschanze (Rampe hinauf, Luecke, Rampe hinab, beide Richtungen), auf der nahen eine Buckelpiste. Lage: hinter dem Rundkurs (ein
  // Querweg von dessen aeusserer Gerader); wo dort der Fuji steht, innen zwischen Landebahn und Gleis als Verlaengerung der inneren Geraden
  // am Ende, an dem der Zubringer nicht hereinkommt.
  if(aussenPunkt){
    const ua = 84 - (aussenPunkt[0] - bx) * s, zm0 = aussenPunkt[1], zjR = d.schanzen[0].fz, zkR = d.schanzen[2].fz, halbRund = Math.abs(zjR - zkR) / 2;
    let best = null;
    for(const rc of OVAL.rc) for(const gap of OVAL.abstand){ const u1 = ua + gap;
      for(const dzm of [0, 40, -40, 80, -80, 120, -120, 160, -160]){ const zm = zm0 + dzm;
        for(let hl = OVAL.hlMax; hl >= OVAL.hlMin; hl -= 20){
          if(best && hl <= best.hl) break;
          const zl = Math.max(zm - hl + 15, Math.min(zm + hl - 15, zm0)); if(Math.abs(zl - zm0) > halbRund - 15) continue;
          const P = ovalPunkte(X, u1, rc, zm, hl), grob = P.filter((p, i) => i % 3 === 0), Q = [[X(ua), zl], [X(u1) + s * SAND_B / 2, zl]];
          if(!kette(grob, SAND_B + 2 * OVAL.WALL) || !kette(Q, SAND_B)) continue;
          best = { u1, rc, zm, hl, zl, P, Q }; break;
        } } }
    if(!best){                                                                            // innen (Fuji-Inseln)
      const zMitte = (zjR + zkR) / 2, zuDir = Math.sign(ez * (Math.min(260, R * 1.4) / 2 + 20) - zMitte) || ez, ui = RUND.innen;
      for(const zE of [zjR, zkR]){ const dir = Math.sign(zE - zMitte); if(dir === zuDir || best) continue;
        for(const rc of OVAL.rcInnen) for(let hl = OVAL.hlInnen; hl >= 30 && !best; hl -= 10){
          const zN = zE + dir * 18, zm = zN + dir * hl, P = ovalPunkte(X, ui, rc, zm, hl), grob = P.filter((p, i) => i % 3 === 0), Q = [[X(ui), zE], [X(ui), zN]];
          if(kette(grob, SAND_B + 2 * OVAL.WALL) && kette(Q, SAND_B)) best = { u1: ui, rc, zm, hl, zl: zN, P, Q, innen: true };
        } }
    }
    if(best){
      const { u1, rc, zm, hl, zl, P, Q } = best, u2 = u1 + 2 * rc;
      d.hoch.push({ P, b: SAND_B, mitte: [X(u1 + rc), zm] });
      for(let i = 1; i < P.length; i++) d.sand.push({ ax: P[i - 1][0], az: P[i - 1][1], bx: P[i][0], bz: P[i][1], b: SAND_B, y: 0.036, art: 'weg', oval: true });
      weg(Q, SAND_B, 0.033, { a: true, e: true });                                        // Verbindung zum Rundkurs
      for(const v of [1, -1]) d.steil.push({ cx: X(u1 + rc), cz: zm + v * hl, ax: 0, az: v, r: rc, b: SAND_B, H: OVAL.H, berm: OVAL.WALL });
      // Doppelschanze auf der fernen Geraden (Mitte)
      const K = OVAL_SPRUNG, Si = rampe(K, X(u2), zm - K.kante - K.L, 0, 1), So = rampe(K, X(u2), zm + K.kante + K.L, 0, -1);
      const landAuf = (Z) => [Z.fx + Z.ux * Z.L * K.landT, Z.fz + Z.uz * Z.L * K.landT];
      [Si.lx, Si.lz] = landAuf(So); [So.lx, So.lz] = landAuf(Si);
      for(const S of [Si, So]){ rampeSand(S); d.schanzen.push(S); }
      // Buckelpiste auf der nahen Geraden, auf der Haelfte ohne Verbindung
      const a0 = zl >= zm ? zm - hl + 14 : zm + 10, a1 = zl >= zm ? zm - 10 : zm + hl - 14, n = Math.floor((a1 - a0) / OVAL.PER);
      if(n >= 3) d.buckel.push({ ax: X(u1), az: a0, bx: X(u1), bz: a0 + n * OVAL.PER, b: SAND_B, H: OVAL.BUCKEL, per: OVAL.PER });
    }
  }
  // Strandring (Live-Wunsch 31.12.2026: "auf den Inseln ohne die grossen Staedte einen Rally-Ring neben dem Strand, einmal rund um die Insel,
  // ab und an ein paar Spruenge und ein paar Abzweigungen, damit man ueberall gut hin kommt"): je Richtung (alle RING.SCHRITT Grad) der
  // aeusserste freie Abstand (RING.R, Anteil des Inselradius), geglaettet; wo nichts frei ist, eine Luecke. Ueber das Gleis quer mit
  // zwei Kickern (wie am Rundkurs). Auf geraden Stuecken alle RING.SPRUNG_AB m eine Doppelschanze; Abzweigungen zu Dorf, Terminal, Rundkurs.
  {
    const nRing = Math.round(360 / RING.SCHRITT), belegt = (x, z) => d.sand.some(q => (q.art === 'rampe' || q.oval) && abstandStrecke(x, z, q) < q.b / 2 + RING.ABST);
    const punktOk = (x, z) => frei(x, z, SAND_B / 2 + 0.5) && !gleis(x, z, SAND_B / 2 + 1) && !belegt(x, z);
    let rr = [];
    // Umweg (Live-Wunsch 01.01.2027: "wenn fuer den Strandring Vulkane im Weg sind, koennte die Sandstrasse drum rum fahren"): wo in keinem Abstand
    // aus RING.R etwas frei ist (der Fuji steht mitten drin), ein Stueck weiter aussen zwischen Berg und Strand (RING.UM); diese Punkte bleiben ungeglaettet
    const um = new Set();
    for(let i = 0; i < nRing; i++){ const th = i * RING.SCHRITT * Math.PI / 180; let r = null;
      for(const f of RING.R){ const x = Math.cos(th) * R * f, z = Math.sin(th) * R * f; if(punktOk(x, z)){ r = R * f; break; } }
      if(r === null && fuji) for(const f of RING.UM){ const x = Math.cos(th) * R * f, z = Math.sin(th) * R * f; if(punktOk(x, z)){ r = R * f; um.add(i); break; } }
      rr.push(r); }
    // glaetten (gleitendes Mittel ueber die gueltigen Nachbarn), danach neu pruefen
    const gl = rr.map((r, i) => { if(r === null) return null; if(um.has(i)) return r; let su = 0, n = 0; for(let k = -RING.GLATT; k <= RING.GLATT; k++){ const q = rr[(i + k + nRing) % nRing]; if(q !== null){ su += q; n++; } } return su / n; });
    const pt = gl.map((r, i) => { if(r === null) return null; const th = i * RING.SCHRITT * Math.PI / 180, x = Math.cos(th) * r, z = Math.sin(th) * r; return punktOk(x, z) ? [x, z] : null; });
    // Stuecke: aufeinanderfolgende Punkte, deren Verbindung frei ist
    const verb = (a, b) => a && b && ok(a[0], a[1], b[0], b[1], SAND_B, false, false) && !belegt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    let start = pt.findIndex((p, i) => p && !verb(pt[(i - 1 + nRing) % nRing], p)); const ganz = start < 0 && pt.every(Boolean);
    if(start < 0) start = 0;
    const laeufe = []; let cur = [];
    for(let k = 0; k <= nRing; k++){ const i = (start + k) % nRing, p = pt[i];
      if(p && (!cur.length || verb(cur[cur.length - 1], p))) cur.push(p);
      else { if(cur.length > 1) laeufe.push(cur); cur = p ? [p] : []; } }
    if(cur.length > 1) laeufe.push(cur);
    if(ganz && laeufe.length === 1){ laeufe[0].push(laeufe[0][0].slice()); }
    // Gleis: zwischen zwei Laeufen, deren Enden beiderseits des Gleises liegen, quer hinueber mit zwei Kickern
    if(bahnOk) for(let k = 0; k < laeufe.length; k++){
      const A = laeufe[k], Bn = laeufe[(k + 1) % laeufe.length]; if(A === Bn && !(laeufe.length === 1 && !ganz)) continue;
      const a = A[A.length - 1], b = Bn[0], ua = 84 - (a[0] - bx) * s, ub = 84 - (b[0] - bx) * s;
      if(Math.sign(ua - 84) === Math.sign(ub - 84) || Math.hypot(a[0] - b[0], a[1] - b[1]) > RING.GLEIS_MAX) continue;
      if(Math.abs((a[1] + b[1]) / 2 - bz) < RING.BAHNHOF_FREI) continue;                    // nicht am Bahnhof (Bahnsteige)
      // gerade (Live-Befund 31.12.2026: "eine Kurve vor dem Gleissprung, wo die Strasse eigentlich gerade laufen koennte"): liegen die Ringenden
      // fast gegenueber, laeuft der Weg auf der Verbindung zwischen ihnen gerade (auch schraeg) uebers Gleis; die Kicker stehen in Wegrichtung,
      // ihre Kante mit demselben Abstand zur Gleisachse wie quer. Sonst wie bisher quer mit Anlauf.
      { const kA = A.length > RING.KUERZ + 4 ? RING.KUERZ : 0, kB = Bn.length > RING.KUERZ + 4 ? RING.KUERZ : 0;
        const a1 = A[A.length - 1 - kA], a0 = A[A.length - 3 - kA], b0 = Bn[kB], b1 = Bn[kB + 2]; if(!a0 || !a1 || !b0 || !b1) continue;   // zu kurze Stuecke (z. B. am Fuji-Umweg)
        const dx = b0[0] - a1[0], dz = b0[1] - a1[1], dl = Math.hypot(dx, dz), ex = dx / dl, ey = dz / dl, tr = (bx - a1[0]) / dx, cz = a1[1] + dz * tr;
        if(Math.abs(ex) > RING.GERADE_MIN && tr > 0.15 && tr < 0.85 && Math.abs(cz - bz) >= RING.BAHNHOF_FREI && gleis(bx, cz, 0)){
          const h = KICKER.kante / Math.abs(ex) + KICKER.L, f1 = [bx - ex * h, cz - ey * h], f2 = [bx + ex * h, cz + ey * h];
          const K1 = rampe(KICKER, f1[0], f1[1], ex, ey), K2 = rampe(KICKER, f2[0], f2[1], -ex, -ey);
          const Pa = rundePunkte([a0, a1, f1], RING.KURVE), Pb = rundePunkte([f2, b0, b1], RING.KURVE);
          if(ok(f1[0], f1[1], f1[0] + ex * KICKER.L, f1[1] + ey * KICKER.L, 2 * KICKER.B, true) && ok(f2[0], f2[1], f2[0] - ex * KICKER.L, f2[1] - ey * KICKER.L, 2 * KICKER.B, true)
             && kette(Pa, SAND_B) && kette(Pb, SAND_B)){
            if(kA) A.splice(A.length - kA, kA); if(kB) Bn.splice(0, kB);
            weg(Pa, SAND_B, 0.035); weg(Pb, SAND_B, 0.035); for(const S of [K1, K2]){ rampeSand(S); d.schanzen.push(S); }
            d.gleisGerade = (d.gleisGerade || 0) + 1; continue;
          } } }
      const zc = (a[1] + b[1]) / 2, ka = ua < 84 ? -s : s;                                 // Richtung von a zum Gleis
      const fa = X(84 - Math.sign(84 - ua) * (KICKER.kante + KICKER.L)), fb = X(84 + Math.sign(84 - ua) * (KICKER.kante + KICKER.L));
      const K1 = rampe(KICKER, fa, zc, ka, 0), K2 = rampe(KICKER, fb, zc, -ka, 0);
      if(!gleis(bx, zc, 0) || !ok(K1.fx, zc, K1.fx + K1.ux * K1.L, zc, 2 * KICKER.B, true) || !ok(K2.fx, zc, K2.fx + K2.ux * K2.L, zc, 2 * KICKER.B, true)) continue;
      // weich (Live-Befund 31.12.2026: "vor den Gleisen macht die Strecke immer so einen komischen Knick"): Ringrichtung mitnehmen, langer gerader Anlauf, grosse Boegen
      // der Ring endet RING.KUERZ Punkte frueher (Platz fuer den Bogen), die Verbindung beginnt dort in Ringrichtung
      const kA = A.length > RING.KUERZ + 4 ? RING.KUERZ : 0, kB = Bn.length > RING.KUERZ + 4 ? RING.KUERZ : 0;
      const a1 = A[A.length - 1 - kA], a0 = A[A.length - 3 - kA], b0 = Bn[kB], b1 = Bn[kB + 2]; if(!a0 || !a1 || !b0 || !b1) continue;   // zu kurze Stuecke (z. B. am Fuji-Umweg)
      const Pa = rundePunkte([a0, a1, [fa - ka * RING.ANLAUF, zc], [fa, zc]], RING.KURVE), Pb = rundePunkte([[fb, zc], [fb + ka * RING.ANLAUF, zc], b0, b1], RING.KURVE);
      if(!kette(Pa, SAND_B) || !kette(Pb, SAND_B)) continue;
      if(kA) A.splice(A.length - kA, kA); if(kB) Bn.splice(0, kB);
      weg(Pa, SAND_B, 0.035); weg(Pb, SAND_B, 0.035); for(const S of [K1, K2]){ rampeSand(S); d.schanzen.push(S); }
    }
    // Spruenge auf geraden Stuecken
    const sprung = []; let schraubeDa = false, erstesPaar = null;
    for(const L of laeufe){ let seit = RING.SPRUNG_AB * 0.5, lauf = 0;
      for(let i = 2; i < L.length - 2; i++){ lauf += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); seit += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
        if(seit < RING.SPRUNG_AB || lauf < 30) continue;
        const c = L[i], p = L[i - 2], n = L[i + 2]; let tx = n[0] - p[0], tz = n[1] - p[1]; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
        // laengste passende Fassung: Schraube (einmal je Runde), sonst normal, sonst kurz wie bisher; beide Rampenfuesse auf dem Weg
        const fuss = (q) => L.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 4);
        const pruefe = (K) => { const h = K.kante + K.L, f1 = [c[0] - tx * h, c[1] - tz * h], f2 = [c[0] + tx * h, c[1] + tz * h];
          if(Math.abs((f1[0] - p[0]) * tz - (f1[1] - p[1]) * tx) > 3 || Math.abs((f2[0] - n[0]) * tz - (f2[1] - n[1]) * tx) > 3) return null;   // zu krumm
          if(K === SCHRAUBE_SPRUNG && (!fuss(f1) || !fuss(f2))) return null;                  // Schraube: der Weg muss so weit gerade sein
          return ok(f1[0], f1[1], f2[0], f2[1], 2 * K.B + 1, false, false) ? [f1, f2] : null; };
        let K = null, f = null;
        for(const k of schraubeDa ? [RING_SPRUNG, OVAL_SPRUNG] : [SCHRAUBE_SPRUNG, RING_SPRUNG, OVAL_SPRUNG]){ f = pruefe(k); if(f){ K = k; break; } }
        if(!f) continue;
        const [f1, f2] = f, Si = rampe(K, f1[0], f1[1], tx, tz), So = rampe(K, f2[0], f2[1], -tx, -tz);
        if(K === SCHRAUBE_SPRUNG){ Si.kipp = So.kipp = SCHRAUBE_KIPP; schraubeDa = true; }   // schraeg: Schraube
        if(!erstesPaar) erstesPaar = [Si, So];
        const landAuf = (Z) => [Z.fx + Z.ux * Z.L * K.landT, Z.fz + Z.uz * Z.L * K.landT];
        [Si.lx, Si.lz] = landAuf(So); [So.lx, So.lz] = landAuf(Si);
        for(const S of [Si, So]){ rampeSand(S); d.schanzen.push(S); } sprung.push([c[0], c[1], tx, tz]); seit = 0;
      } }
    if(!schraubeDa && erstesPaar) for(const S of erstesPaar) S.kipp = SCHRAUBE_KIPP;          // nirgends Platz fuer die lange: das erste Paar wird schraeg
    for(const L of laeufe) weg(L, SAND_B, 0.035);
    // Abzweigungen: vom naechsten Ringpunkt geradeaus zum Ziel (erste freie von ein paar Nachbarpunkten)
    const ziele = [[o.xe, o.z0], [o.xc, o.z0 + o.lp], [o.xc, o.z0 - o.lm]];                // [x, z, Erdweg dort?]
    if(w) ziele.push([w.x, w.z]);
    if(aussenPunkt) ziele.push([aussenPunkt[0], aussenPunkt[1], true]);
    if(d.schanzen.length >= 4 && bahnOk) ziele.push([X(RUND.innen), (d.schanzen[0].fz + d.schanzen[2].fz) / 2, true]);
    // nicht auf einer Rampe enden (Live-Befund 31.12.2026: "eine Kreuzung, wo genau ein Kicker steht – lustiger, wenn man zwischen den Kickern
    // durchfahren koennte"): wo es passt, quer durch die Luecke einer Doppelschanze des Rings, sonst am naechsten Ringpunkt ohne Rampe
    const alle = [].concat(...laeufe); let abzw = 0;
    // Querweg durch eine Schanzenluecke (31.12.2026, Live-Wunsch "koennte die Querstrasse bis zum Strand gehen und sanft in ihn uebergehen"):
    // so weit es frei ist geradeaus weiter, bis in den Strand (dort laeuft das Band weich aus, wegeBauen); sonst wie bisher kurz hinter den Ring
    const strandWaerts = (c, ux, uz, e) => { let best = e;
      for(let t = 13; t <= 90; t += 4){ const q = [c[0] + ux * t, c[1] + uz * t];
        let frei_ = true; for(let u = t - 4; u <= t && frei_; u += 2){ const x = c[0] + ux * u, z = c[1] + uz * u; if(!frei(x, z, RING.ZWEIG_B / 2 + 0.5, true) || gleis(x, z, RING.ZWEIG_B / 2 + 1)) frei_ = false; }
        if(!frei_) break; best = q; if(Math.hypot(q[0], q[1]) > R) break; }
      return Math.hypot(best[0], best[1]) > R * 0.97 ? best : e; };
    const rampeNah = (x, z, r) => d.schanzen.some(S => abstandStrecke(x, z, { ax: S.fx, az: S.fz, bx: S.fx + S.ux * S.L, bz: S.fz + S.uz * S.L }) < S.B + r);
    const quert = (a, b) => { for(let k = 0; k <= 12; k++){ if(rampeNah(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12, 1.5)) return true; } return false; };
    for(const [tx, tz, erdZiel] of ziele){ if(!alle.length) break;
      const sortiert = alle.map(p => [Math.hypot(p[0] - tx, p[1] - tz), p]).sort((u, v) => u[0] - v[0]);
      let p = null, luecke = false;
      for(const c of sprung.slice().sort((u, v) => Math.hypot(u[0] - tx, u[1] - tz) - Math.hypot(v[0] - tx, v[1] - tz))){
        const dist = Math.hypot(c[0] - tx, c[1] - tz); if(dist > sortiert[0][0] + RING.LUECKE_UMWEG) break; if(dist < 20) continue;
        const ux = (c[0] - tx) / dist, uz = (c[1] - tz) / dist; if(Math.abs(ux * c[2] + uz * c[3]) > 0.45) continue;   // nicht quer genug
        const e = [c[0] + ux * 9, c[1] + uz * 9];                                                     // ein Stueck hinter den Ring
        if(ok(tx, tz, c[0] - ux * 8, c[1] - uz * 8, RING.ZWEIG_B, false, false) && !quert([tx, tz], [c[0] - ux * 8, c[1] - uz * 8]) && ok(c[0], c[1], e[0], e[1], RING.ZWEIG_B, false, false)){ p = strandWaerts(c, ux, uz, e); luecke = true; break; }
      }
      if(!p) for(const [dist, q] of sortiert.slice(0, 14)){ if(dist < 15) break; if(rampeNah(q[0], q[1], 12)) continue;
        if(ok(q[0], q[1], tx, tz, RING.ZWEIG_B, false, false) && !belegt((q[0] + tx) / 2, (q[1] + tz) / 2) && !quert(q, [tx, tz])){ p = q; break; } }
      if(p){ const A = !erdZiel && amEnde(tx, tz), P = A && zumEnde(p, A, RING.ZWEIG_B, false, (u, v) => !quert(u, v));
        if(A) asphaltWeg(P || [p, [tx, tz]], RING.ZWEIG_B, 0.034, A, !luecke, !!P); else weg([p, [tx, tz]], RING.ZWEIG_B, 0.034, { a: !luecke, e: !!erdZiel }); abzw++; if(luecke) d.ringLuecken = (d.ringLuecken || 0) + 1; }
    }
    // Erdweg an der Vorfeld-Ecke (31.12.2026, Live-Wunsch "hier koennte auch eine Sandstrecke losgehen"): verlaengert den Terminal-Weg ueber die
    // Zufahrt hinaus am Vorfeld entlang, bis er auf einen Erdweg (Ring, Abzweig) trifft oder am Strand auslaeuft
    if(w){ const dzv = -ez, xv = w.x + s * 1, z0v = o.z0 + dzv * (STRASSE_B / 2 - 1), bv = RING.ZWEIG_B; let ende = null, t = 0;
      const aufErde = (x, z) => d.sand.some(q => q.art === 'weg' && abstandStrecke(x, z, q) < q.b / 2 - 1);
      for(t = 6; t <= 400; t += 3){ const x = xv, z = z0v + dzv * t;
        if(aufErde(x, z)){ ende = [x, z + dzv * 2]; break; }
        if(Math.hypot(x, z) > R){ ende = [x, z]; break; }
        if(!frei(x, z, bv / 2 + 0.5, true) || gleis(x, z, bv / 2 + 1) || belegt(x, z)) break; }
      if(ende && t >= 24) weg([[xv, z0v], ende], bv, 0.034);
    }
    d.ring = { laeufe: laeufe.length, punkte: alle.length, spruenge: sprung.length, abzw, ganz };
  }
  // Surfweg: bis in den Sand vor dem Brett
  const sw = SURF_W[e.nr];
  if(sw !== undefined){
    const th = sw * Math.PI / 180, ziel = [Math.cos(th) * R * 1.03, Math.sin(th) * R * 1.03];
    const hinterGleis = Math.cos(th) * -s > 0;
    const starts = hinterGleis ? (aussenPunkt ? [aussenPunkt] : []) : [[o.xe, o.z0], [o.xc, o.z0 + o.lp], [o.xc, o.z0 - o.lm]];
    for(const a of starts){ const A = !hinterGleis && amEnde(a[0], a[1]), P = A && zumEnde(ziel, A, SAND_B, true);
      if(P){ asphaltWeg(P, SAND_B, 0.032, A, false); break; }
      if(ok(a[0], a[1], ziel[0], ziel[1], SAND_B, false, true)){ if(A) asphaltWeg([ziel, a], SAND_B, 0.032, A, false, false); else weg([a, ziel], SAND_B, 0.032, { a: hinterGleis }); break; } }
  }
}
// Ruckel-Messung 01.01.2027 nachts: aufSandLokal/aufSand gingen bei jeder Frage ueber alle Sandstuecke des Dorfs (Rallyweg, Oval, Rampen: einige
// hundert) – Tiere, Hunde und der Staub fragen jedes Bild. Jetzt ein Raster je Dorf (SG m): jede Zelle kennt die Stuecke, die bis SG_RAND m
// Rand an sie heranreichen; groessere Raender rechnen wie bisher alles durch. Gleiches Ergebnis (geprueft an Zufallspunkten).
const SG = 16, SG_RAND = 4;
function sandGitter(d){
  if(d._sg && d._sgN === d.sand.length) return d._sg;
  const G = new Map();
  for(const s of d.sand){ const r = s.b / 2 + SG_RAND;
    const x0 = Math.floor((Math.min(s.ax, s.bx) - r) / SG), x1 = Math.floor((Math.max(s.ax, s.bx) + r) / SG);
    const z0 = Math.floor((Math.min(s.az, s.bz) - r) / SG), z1 = Math.floor((Math.max(s.az, s.bz) + r) / SG);
    for(let ix = x0; ix <= x1; ix++) for(let iz = z0; iz <= z1; iz++){ const k = (ix + 2048) * 4096 + iz + 2048; let L = G.get(k); if(!L) G.set(k, L = []); L.push(s); } }
  d._sg = G; d._sgN = d.sand.length; return G;
}
const _sgLeer = [];
function sandNah(d, x, z, rand){ return rand > SG_RAND ? d.sand : (sandGitter(d).get((Math.floor(x / SG) + 2048) * 4096 + Math.floor(z / SG) + 2048) || _sgLeer); }
function aufSandLokal(d, x, z, rand){
  if(!d || !d.sand || !d.sand.length) return false;
  rand = rand || 0;
  for(const s of sandNah(d, x, z, rand)) if(abstandStrecke(x, z, s) < s.b / 2 + rand) return true;
  return false;
}
// Dorf unter einem Weltpunkt (nur schon angelegte: dorfVon, kein islandBuildings – evaFootY fragt waehrend des Anlegens)
function dorfHier(x, z){
  if(locale !== 'earth') return null;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const d = dorfVon(pcx + dx, pcz + dz); if(!d || !d.sand || !d.sand.length) continue;
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const lx = x - info.wx, lz = z - info.wz; if(lx * lx + lz * lz > (info.radius * 1.15) ** 2) continue;
    return { d, info, lx, lz };
  }
  return null;
}
// Rampe unter einem Weltpunkt: { S, t (0 Fuss .. 1 Kante), q (seitlich), info } oder null
function schanzeBei(x, z){
  const h = dorfHier(x, z); if(!h || !h.d.schanzen) return gzSchanzeBei(x, z);                  // Godzilla-Insel: Funpark
  for(const S of h.d.schanzen){
    const px = h.lx - S.fx, pz = h.lz - S.fz, t = (px * S.ux + pz * S.uz) / S.L, q = -px * S.uz + pz * S.ux;
    if(t >= 0 && t <= 1 && Math.abs(q) <= S.B) return { S, t, q, info: h.info };
  }
  return null;
}
function aufSand(x, z){
  const h = dorfHier(x, z); if(!h) return false;
  for(const s of sandNah(h.d, h.lx, h.lz, 0)) if(s.art !== 'rampe' && abstandStrecke(h.lx, h.lz, s) < s.b / 2) return true;
  return false;
}
// Zeichnen: Erdwege als durchgehendes Band (Fahrspuren, Kies, dunklere Raender), Rampen (Holzkeil mit rot-weisser Kante)
// weich (31.12.2026, Live-Wunsch "wo sich die Strecken kreuzen, sieht man die Grenzen – das koennte nahtlos ineinander uebergehen"): der Rand
// laeuft durchsichtig aus statt in einen Grasstreifen, uebereinander liegende Wege gehen so Erde in Erde ueber. Fuer die Langstrecke
// (Hoehenband mit Wall, undurchsichtig) bleibt der alte Rand.
function erdTexBauen(weich){
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  x.fillStyle = '#6b4c2e'; x.fillRect(0, 0, 64, 256);
  for(let i = 0; i < 2600; i++){ const v = rnd(); x.fillStyle = v < 0.45 ? 'rgba(52,34,18,0.4)' : v < 0.85 ? 'rgba(140,108,70,0.35)' : 'rgba(170,160,140,0.55)';
    x.fillRect(rnd() * 64, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
  for(const m of [18, 46]){ const gr = x.createLinearGradient(m - 7, 0, m + 7, 0);                   // Fahrspuren
    gr.addColorStop(0, 'rgba(80,56,32,0)'); gr.addColorStop(0.5, 'rgba(58,38,20,0.6)'); gr.addColorStop(1, 'rgba(80,56,32,0)'); x.fillStyle = gr; x.fillRect(m - 7, 0, 14, 256); }
  if(weich){ x.globalCompositeOperation = 'destination-out';
    for(const [a, b] of [[0, 14], [64, 50]]){ const gr = x.createLinearGradient(a, 0, b, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.7)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(Math.min(a, b), 0, 14, 256); }   // 31.12.: weicher ins Gras
    x.globalCompositeOperation = 'source-over'; }
  else for(const [a, b] of [[0, 5], [64, 59]]){ const gr = x.createLinearGradient(a, 0, b, 0);          // Rand: Erde geht ins Gras ueber
    gr.addColorStop(0, 'rgba(92,96,48,0.85)'); gr.addColorStop(1, 'rgba(92,96,48,0)'); x.fillStyle = gr; x.fillRect(Math.min(a, b), 0, 5, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; return t;
}
const erdTex = erdTexBauen(false);
const sandWegMat = new THREE.MeshLambertMaterial({ map: erdTexBauen(true), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const sandHochMat = new THREE.MeshLambertMaterial({ map: erdTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });const rampeMat = new THREE.MeshLambertMaterial({ color: 0xa8743f, side: THREE.DoubleSide });
// Kante in 6 rot-weissen Feldern als EIN Mesh mit Vertex-Farben, geteilt je Rampenbreite (31.12.2026 Leistungsmessung: vorher 6 Einzel-Meshes
// mit eigener Geometrie je Schanze – mit Ring, Oval und Kickern ueber 400 Zeichenaufrufe nur fuer die Streifen)
const rampeKanteMat = new THREE.MeshLambertMaterial({ vertexColors: true }), _rampeKante = new Map();
function rampeKanteGeo(B){
  let g = _rampeKante.get(B); if(g) return g;
  const n = 6, pos = [], nor = [], col = [], farbe = [new THREE.Color(0xd23a2a), new THREE.Color(0xf6f3ea)];
  for(let i = 0; i < n; i++){
    const b = new THREE.BoxGeometry(2 * B / n, 0.14, 0.5).toNonIndexed(); b.translate(-B + (i + 0.5) * 2 * B / n, 0, 0);
    const p = b.attributes.position.array, q = b.attributes.normal.array, c = farbe[i % 2];
    for(let j = 0; j < p.length; j++){ pos.push(p[j]); nor.push(q[j]); }
    for(let j = 0; j < p.length / 3; j++) col.push(c.r, c.g, c.b);
    b.dispose();
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); GETEILT.add(g); _rampeKante.set(B, g);
  return g;
}
// Schraege Kicker (31.12.2026, Live-Wunsch "2 der Kicker der Strandrunde anschraegen, so dass man perfekt eine Schraube dreht"): seitlich
// um SCHRAUBE_KIPP geneigt, das Auto kippt schon auf der Rampe und dreht im Flug eine volle Umdrehung (auto.js flugSchritt)
const SCHRAUBE_KIPP = 0.24;
function rampeGeo(L, H, B, kipp){                        // Keil: Fuss bei z 0 (Hoehe 0), Kante bei z L (Hoehe H), senkrechte Rueckwand; kipp: seitlich geneigt
  const P = [-B, 0, 0, B, 0, 0, B, H, L,   -B, 0, 0, B, H, L, -B, H, L,               // Schraege
             -B, H, L, B, H, L, B, 0, L,   -B, H, L, B, 0, L, -B, 0, L,               // Rueckwand
             -B, 0, 0, -B, H, L, -B, 0, L,  B, 0, 0, B, 0, L, B, H, L];               // Seiten
  if(kipp) for(let i = 0; i < P.length; i += 3) if(P[i + 1] > 0) P[i + 1] -= P[i] * Math.tan(kipp) * P[i + 2] / L;   // quer = -x (schanzeBei q)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
// Band entlang der Punkte (Breite b), Textur alle 12 m wiederholt
function wegBand(P, b, B, A){                             // B: Breite je Punkt (Aufweitung an Einmuendungen), sonst b; A: Alpha je Punkt
  const pos = [], uv = [], idx = [], col = []; let v = 0;
  for(let i = 0; i < P.length; i++){
    const p = P[Math.max(0, i - 1)], n = P[Math.min(P.length - 1, i + 1)]; let tx = n[0] - p[0], tz = n[1] - p[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    if(i > 0) v += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 12;
    const bi = B ? B[i] : b, qx = tz * bi / 2, qz = -tx * bi / 2;
    pos.push(P[i][0] + qx, 0, P[i][1] + qz, P[i][0] - qx, 0, P[i][1] - qz); uv.push(0, v, 1, v); const al = A ? A[i] : 1; col.push(1, 1, 1, al, 1, 1, 1, al);
    if(i > 0){ const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; for(let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);     // flach, egal wie herum gewickelt
  return g;
}
// Uebergang Asphalt -> Erde (31.12.2026): Erdtextur ueber den letzten U.L m der Strasse, zum Strassenende hin deckend (Verlauf als alphaMap)
const verlaufTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.35, '#3a3a3a'); gr.addColorStop(0.75, '#d0d0d0'); gr.addColorStop(1, '#fff'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
const uebergangMat = new THREE.MeshLambertMaterial({ map: sandWegMat.map, alphaMap: verlaufTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });
function uebergangGeo(U){
  const n = 4, h = U.b * UEBERGANG.BREIT / 2, qx = U.uz * h, qz = -U.ux * h, pos = [], uv = [], nor = [], idx = [];
  for(let i = 0; i <= n; i++){ const t = -U.L + U.L * i / n, x = U.x + U.ux * t, z = U.z + U.uz * t;
    pos.push(x + qx, 0, z + qz, x - qx, 0, z - qz); uv.push(0, i / n, 1, i / n); nor.push(0, 1, 0, 0, 1, 0);
    if(i){ const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Weiche Erdwege (31.12.2026, Live-Wunsch "alle Sandstrassen einen sanfteren Uebergang zur Wiese", "an der Kreuzung sieht man deutlich beide
// Strassen", Querweg "sanft in den Strand"): das Band ist WEG_VIS mal so breit wie die Fahrbahn (breiter weicher Rand in der Textur); wo es auf
// einem anderen Erdweg liegt, tritt der schmalere (bei gleicher Breite der spaetere) bis auf WEG_DRUEBER zurueck; freie Enden laufen auf WEG_AUS m aus
const WEG_VIS = 1.4, WEG_AUS = 8, WEG_DRUEBER = 0.12;
// 01.01.2027 (Live-Wunsch "hart treffen"): die Erdwege liegen WEG_UNTER m tiefer als angegeben, unter jeder Asphaltstrasse (0,03..0,034 m, dazu der
// Vorrang aus ebeneMat ab Stufe 1) – wo sie auf eine Strasse stossen oder sie kreuzen, deckt der Asphalt sie mit harter Kante ab
const WEG_UNTER = 0.01;
function polyNah(P, x, z){ let best = 1e9, ende = false; const n = P.length;
  for(let i = 1; i < n; i++){ const a = P[i - 1], b = P[i], vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2)) : 0, dd = Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t);
    if(dd < best){ best = dd; ende = (i === 1 && t === 0) || (i === n - 1 && t === 1); } }
  return { d: best, ende }; }
// Ruckel-Messung 01.01.2027 nachts: das Ausblenden der Erdwege (polyNah je 2-m-Punkt gegen jeden anderen Weg) war nach der Markierung der
// groesste Posten beim Inselbau und lief bei jedem Neubau (refreshIslands) – jetzt je Dorf einmal gerechnet (d._wegeM), gebaut wird nur das Band.
function wegeBauen(g, d){
  if(!d._wegeM){ const k = JSON.stringify([d.wege || null, d.hoch || null, d.strassen, d.schanzen || null]);
    d._wegeM = _wegeInhalt.get(k); if(!d._wegeM){ d._wegeM = wegeRechnen(d); _wegeInhalt.set(k, d._wegeM); } }
  for(const w of d._wegeM){ const m = new THREE.Mesh(wegBand(w.P, w.b, w.B, w.A), sandWegMat); m.position.y = w.y; m.receiveShadow = true; g.add(m); }
}
function wegeRechnen(d){
  const M = [], wege = d.wege || [], andere = wege.map((W, k) => ({ P: W.P, b: W.b, k })).concat((d.hoch || []).map(W => ({ P: W.P, b: W.b, k: -1, hoch: true })));
  const fein = (W) => { const P = [], B = [];                                             // Stuetzpunkte alle <= 2 m (Alpha je Punkt)
    for(let i = 0; i < W.P.length; i++){ const bi = W.B ? W.B[i] : W.b;
      if(i){ const a = W.P[i - 1], c = W.P[i], n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2), ba = W.B ? W.B[i - 1] : W.b;
        for(let j = 1; j < n; j++){ const f = j / n; P.push([a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]); B.push(ba + (bi - ba) * f); } }
      P.push(W.P[i].slice()); B.push(bi); }
    return { P, B }; };
  const endeFrei = (p, k) => !andere.some(o => o.k !== k && polyNah(o.P, p[0], p[1]).d < o.b / 2 + 2)
    && !d.strassen.some(s => abstandStrecke(p[0], p[1], s) < s.b / 2 + 2)
    && !(d.schanzen || []).some(S => abstandStrecke(p[0], p[1], { ax: S.fx, az: S.fz, bx: S.fx + S.ux * S.L, bz: S.fz + S.uz * S.L }) < S.B + 3);
  wege.forEach((W, k) => {
    const { P, B } = fein(W), n = P.length, A = new Array(n).fill(1), s = [0];
    for(let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = s[n - 1], fa = endeFrei(W.P[0], k), fe = endeFrei(W.P[W.P.length - 1], k);
    const vor = andere.filter(o => o.k !== k && (o.hoch || o.b > W.b || (o.b === W.b && o.k < k)));   // diese bleiben sichtbar, W tritt zurueck
    for(let i = 0; i < n; i++){
      if(fa && s[i] < WEG_AUS) A[i] = Math.min(A[i], s[i] / WEG_AUS);
      if(fe && L - s[i] < WEG_AUS) A[i] = Math.min(A[i], (L - s[i]) / WEG_AUS);
      for(const o of vor){ const r = polyNah(o.P, P[i][0], P[i][1]); if(!r.ende && r.d < o.b / 2 - 1){ A[i] = Math.min(A[i], WEG_DRUEBER); break; } }
    }
    M.push({ P, b: W.b * WEG_VIS, B: B.map(v => v * WEG_VIS), A, y: ISLAND_Y + W.y - WEG_UNTER });
  });
  return M;
}
function sandBauen(g, d){
  for(const U of d.uebergang || []){ const m = new THREE.Mesh(uebergangGeo(U), uebergangMat); m.position.y = ISLAND_Y + 0.04; m.receiveShadow = true; g.add(m); }
  wegeBauen(g, d);
  for(const W of d.hoch || []){ const m = new THREE.Mesh(hochBand(W, d), sandHochMat); m.position.y = ISLAND_Y; m.receiveShadow = true; g.add(m); }   // Langstrecke
  for(const S of d.schanzen || []){
    const m = new THREE.Mesh(rampeGeo(S.L, S.H, S.B, S.kipp), rampeMat);
    m.position.set(S.fx, ISLAND_Y, S.fz); m.rotation.y = Math.atan2(S.ux, S.uz); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const k = new THREE.Mesh(rampeKanteGeo(S.B), rampeKanteMat); k.position.set(0, S.H - 0.02, S.L - 0.25); if(S.kipp) k.rotation.z = -S.kipp; m.add(k);   // Kante in rot-weissen Feldern
  }
}

// Masse je Stil (w entlang der Strasse, d Tiefe, h Wandhoehe; dazu Dach) und Wahrzeichen (Grundriss-Halbbreite, Gesamthoehe)
function hausMasse(stil, r){
  if(stil === 'asien') return { w: 8 + r[0] * 4, d: 7 + r[1] * 3, h: 4 + r[2], dach: 2.4 };
  if(stil === 'wueste') return { w: 7 + r[0] * 3, d: 7 + r[1] * 3, h: r[2] < 0.3 ? 7 : 4 + r[2] * 1.5, dach: r[3] < 0.35 ? 2.6 : 0.4 };
  return { w: 8 + r[0] * 3, d: 7 + r[1] * 2, h: 5 + r[2] * 2, dach: 3.4 };
}
const WAHRZEICHEN = { europa: { hw: 10.5, hh: 26 }, asien: { hw: 6.5, hh: 19 }, wueste: { hw: 8.5, hh: 24 } };

function dorfAnlegen(cx, cz, e, list){
  const info = islandInfo(cx, cz), R = info.radius, pk = parkLocal(cx, cz), side = pk ? pk.side : 1, rl = rocketLocal(cx, cz);
  const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
  const fuji = list.find(b => b.fuji);
  for(let i = list.length - 1; i >= 0; i--) if(list[i].type === 'house') list.splice(i, 1);    // die alten verstreuten Haeuser
  const fh = flughafenAnlegen(cx, cz, e, list, pk, rl, stegW);                                     // Tower und Terminal (Abschnitt 5b)
  const xc = side * Math.min(R * 0.6, R - 62);                                                    // Dorfstrasse
  const xi = pk ? (side > 0 ? pk.xb : pk.xa) : side * 30;                                         // Zufahrt beginnt am Vorfeld
  const xe = xc + side * 32;                                                                       // ... und endet hinter dem Dorf
  const frei = (x, z, rand) => {
    const r = Math.hypot(x, z);
    if(r + rand > R * 0.9 || Math.abs(x) < 30 + rand) return false;
    if(pk && inParkLocal(pk, x, z, rand + 2)) return false;
    if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + rand + 6) return false;
    if(fuji && Math.hypot(x - fuji.x, z - fuji.z) < fuji.rFuji + rand + 6) return false;
    if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, rand + 2)) return false;                       // Gleis und Bahnsteig
    const a = Math.atan2(z, x), dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW));
    return !(Math.abs(dw) < 0.32 && r > R * 0.5);
  };
  // Lage entlang der Bahn: die erste, bei der Kreuzung und Zufahrt frei sind (meist 0)
  let z0 = null;
  for(const z of [0, 30, -30, 55, -55]){
    let ok = frei(xc, z, 12) && frei(xe, z, 4);
    for(let x = xi; ok && Math.abs(x - xi) <= Math.abs(xe - xi); x += side * 8) if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + 8) ok = false;
    if(ok){ z0 = z; break; }
  }
  if(z0 === null) return;
  // Dorfstrasse: so lang, wie sie auf der Insel frei ist (je Richtung bis 75 m)
  const lang = (dir) => { let l = 0; while(l < 75 && frei(xc, z0 + dir * (l + 8), STRASSE_B / 2)) l += 5; return l; };
  const lp = lang(1), lm = lang(-1);
  // Zufahrt (31.12.2026, Live-Wunsch "die Strasse sollte hier einfach abknicken und nicht bis zum Rollfeld gehen"): mit Terminal-Weg beginnt sie
  // an dessen Aussenkante, der Weg knickt als Ecke in die Zufahrt ab und nichts reicht mehr ans Vorfeld; der Weg beginnt dafuer an der Gegenkante
  const za = fh && fh.weg ? fh.weg.x - side * WEG_B / 2 : xi;
  const strassen = [{ ax: za, az: z0, bx: xe, bz: z0, b: STRASSE_B, y: 0.03 }];
  if(lp + lm > 20) strassen.push({ ax: xc, az: z0 - lm, bx: xc, bz: z0 + lp, b: STRASSE_B, y: 0.034 });
  if(fh && fh.weg) strassen.push({ ax: fh.weg.x, az: z0 - Math.sign(fh.weg.z - z0) * STRASSE_B / 2, bx: fh.weg.x, bz: fh.weg.z, b: WEG_B, y: 0.032 });   // Weg vom Terminal zur Zufahrt
  _dorfCache.set(cx + ',' + cz, { strassen, platz: { x: xc, z: z0, r: PLATZ_R }, beton: false });
  // Haeuser
  let idx = 0;
  const rn = (j) => cellRnd(cx, cz, 7000 + idx * 4 + j);
  const setze = (x, z, dreh, art) => {
    const r = [rn(0), rn(1), rn(2), rn(3)];
    let m, hw, hh;
    if(art === 'wahrzeichen'){ const W = WAHRZEICHEN[e.stil] || WAHRZEICHEN.europa; hw = W.hw; hh = W.hh; m = null; }
    else { m = hausMasse(e.stil, r); hw = Math.max(m.w, m.d) / 2; hh = m.h + m.dach; }
    if(!frei(x, z, hw + 1)) return false;
    if(list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hw || 8) + hw + 1 && Math.abs(b.z - z) < (b.hw || 8) + hw + 1)) return false;
    if(aufStrasse(cx, cz, x, z, hw - 1.5)) return false;                                          // nicht auf der Strasse
    const w = m ? m.w : 16, d = m ? m.d : 14;
    list.push({ x, z, type: 'house', hw, hh, hwS: hw,
      r1: art === 'wahrzeichen' ? 1 : Math.max(0, Math.min(1, (w - 5) / 11)), r2: art === 'wahrzeichen' ? 1 : Math.max(0, Math.min(1, (d - 5) / 9)),
      dorf: { stil: e.stil, art, dreh, r, m } });
    idx++;
    return true;
  };
  // Wahrzeichen zuerst (es ist das groesste): am Ende der Dorfstrasse, sonst am Ende der Zufahrt
  const W = WAHRZEICHEN[e.stil] || WAHRZEICHEN.europa;
  const wAb = W.hw + STRASSE_B / 2 - 1;
  if(!(lp > 30 && setze(xc, z0 + lp + wAb, Math.PI, 'wahrzeichen')))
    if(!(lm > 30 && setze(xc, z0 - lm - wAb, 0, 'wahrzeichen')))
      setze(xe + side * wAb, z0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 'wahrzeichen');
  // beidseits der Dorfstrasse (die Tuer zur Strasse: Haus auf der +x-Seite schaut nach -x)
  for(let k = 1; k <= 5; k++) for(const dir of [1, -1]){
    const z = z0 + dir * k * HAUS_ABST;
    if(dir > 0 ? k * HAUS_ABST > lp + 2 : k * HAUS_ABST > lm + 2) continue;
    setze(xc + HAUS_VERSATZ, z, -Math.PI / 2, 'haus');
    setze(xc - HAUS_VERSATZ, z, Math.PI / 2, 'haus');
  }
  // beidseits der Zufahrt (nicht direkt an der Kreuzung)
  for(let x = xi + side * ZUFAHRT_FREI; Math.abs(x - xi) <= Math.abs(xe - xi) - 4; x += side * HAUS_ABST){
    if(Math.abs(x - xc) < STRASSE_B / 2 + 9) continue;
    setze(x, z0 + HAUS_VERSATZ, Math.PI, 'haus');
    setze(x, z0 - HAUS_VERSATZ, 0, 'haus');
  }
  // Feuerwehr (Live-Wunsch 04.11.2026): das erste Haus an der Zufahrt hinter dem Vorfeld; dahinter parkt das Feuerwehrauto (auto.js)
  const fw = list.filter(b => b.dorf && b.dorf.art === 'haus' && Math.abs(Math.abs(b.z - z0) - HAUS_VERSATZ) < 0.01 && (b.x - xi) * side > 0)
    .sort((a, b) => Math.abs(a.x - xi) - Math.abs(b.x - xi))[0];
  if(fw){ fw.dorf.art = 'feuerwehr'; fw.hh = fw.dorf.m.h + 0.5; }
  // Zufahrt zum Feuerwehr-Parkplatz (31.12.2026, Live-Wunsch "den Parkplatz mit der Strasse verbinden, achtung ggf. Laterne im Weg"): vom
  // Stellplatz hinter dem Haus (wie auto.js wache: hw + 5,3 hinter der Front) gerade zur naechsten Strasse, kuerzeste freie Richtung. Als Strasse
  // mit pp: ohne eigene Markierung, ohne Laternen/Wegweiser daran, kein Stadtverkehr; Laternen der anderen Strassen weichen ihr aus.
  if(fw){ const vz = Math.sign(z0 - fw.z) || 1, P = [fw.x, fw.z - vz * (fw.hw + 5.3)]; let best = null;
    for(const [ux, uz] of [[1, 0], [-1, 0], [0, -vz]]){
      for(let t = 4; t <= 40; t += 1){ const x = P[0] + ux * t, z = P[1] + uz * t;
        if(strassen.some(q => abstandStrecke(x, z, q) < q.b / 2 - 0.5)){ if(!best || t < best.t) best = { t, x, z }; break; }
        if(!frei(x, z, PP_WEG_B / 2)) break;
        if(list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hw || 8) + PP_WEG_B / 2 && Math.abs(b.z - z) < (b.hw || 8) + PP_WEG_B / 2)) break; } }
    if(best) strassen.push({ ax: P[0], az: P[1], bx: best.x, bz: best.z, b: PP_WEG_B, y: 0.0335, pp: true }); }
  sandAnlegen(cx, cz, e, list, { R, side, pk, rl, fuji, xc, xe, z0, lp, lm, weg: fh && fh.weg });   // Sandwege und Schanzen (5c)
}
// Stadt: Betonstrassen im Raster zwischen den Tuermen (Engine: STEP 46, Schneise |x| < 26 um die Bahn)
function stadtStrassen(cx, cz, list){
  const info = islandInfo(cx, cz), R = info.radius, STEP = 46, N = Math.floor(R / STEP) + 1, roh = [];
  for(let k = -N; k < N; k++){
    const g = (k + 0.5) * STEP, hl = Math.sqrt(Math.max(0, (R * 0.93) ** 2 - g * g));
    if(hl < 25) continue;
    roh.push({ ax: g, az: -hl, bx: g, bz: hl, b: Math.abs(g) < 30 ? STADT_STRASSE_BAHN : STADT_STRASSE_B, y: 0.03 });   // laengs (wie die Bahn)
    if(hl > 30){ roh.push({ ax: -hl, az: g, bx: -26, bz: g, b: STADT_STRASSE_B, y: 0.034 });               // quer, links und rechts der Bahn
                 roh.push({ ax: 26, az: g, bx: hl, bz: g, b: STADT_STRASSE_B, y: 0.034 }); }
  }
  // Flaechen, die frei bleiben (Vorfeld, Flughafenbauten, Rampe) – achsparallele Strassen dort ausschneiden
  const frei = [], pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz);
  if(pk) frei.push([pk.xa - 4, pk.xb + 4, pk.za - 4, pk.zb + 4]);
  if(rl) frei.push([rl.x - PAD_R - 4, rl.x + PAD_R + 4, rl.z - PAD_R - 4, rl.z + PAD_R + 4]);
  for(const b of list || []) if(b.dorf) frei.push([b.x - b.hw - 2, b.x + b.hw + 2, b.z - b.hw - 2, b.z + b.hw + 2]);
  const strassen = [];
  for(const st of roh){
    const laengs = st.ax === st.bx, fest = laengs ? st.ax : st.az;
    let stuecke = [[Math.min(laengs ? st.az : st.ax, laengs ? st.bz : st.bx), Math.max(laengs ? st.az : st.ax, laengs ? st.bz : st.bx)]];
    for(const [x0, x1, z0, z1] of frei){
      const [f0, f1, l0, l1] = laengs ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
      if(fest + st.b / 2 < f0 || fest - st.b / 2 > f1) continue;
      const neu = []; for(const [a, b] of stuecke){ if(b <= l0 || a >= l1){ neu.push([a, b]); continue; } if(a < l0) neu.push([a, l0]); if(b > l1) neu.push([l1, b]); }
      stuecke = neu;
    }
    for(const [a, b] of stuecke) if(b - a > 12) strassen.push(laengs ? { ax: fest, az: a, bx: fest, bz: b, b: st.b, y: st.y } : { ax: a, az: fest, bx: b, bz: fest, b: st.b, y: st.y });
  }
  _dorfCache.set(cx + ',' + cz, { strassen, platz: null, beton: true });
}
// Stadt-Schanze (Live-Wunsch 31.12.2026: "gibt es in den grossen Staedten auch eine Rampe ueber den Bahnhof? die koennte ja von einer Strasse
// aus losgehen"): dieselbe Doppelschanze wie auf den Dorfinseln (SCHANZE, Landung auf der Gegenrampe) auf der Querstrasse, die unter dem
// Bahnhofsdach ueber das Gleis laeuft; die Rampenfuesse liegen auf den Laengsstrassen beiderseits des Bahnhofs. Keine Erdwege.
function stadtSchanze(cx, cz, e, list){
  const d = _dorfCache.get(cx + ',' + cz); if(!d) return;
  d.sand = []; d.schanzen = []; d.wege = [];
  const info = islandInfo(cx, cz), B = FS.bahn && FS.bahn.BAHNHOF.find(b => b.nr === e.nr); if(!B || !e.d || Math.abs(B.uz) < 0.98) return;
  const bx = B.x - (e.zelle[0] + e.d[0]) * CELL, bz = B.z - (e.zelle[1] + e.d[1]) * CELL, w = -Math.sign(bx) || 1;   // w: vom Bahnhof zur Landebahn
  const K = SCHANZE, dach = B.lang * 0.3 - K.B - 1;
  const frei = (x, z, r) => Math.hypot(x, z) + r < info.radius * 0.9 && !list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hw || 8) + r && Math.abs(b.z - z) < (b.hw || 8) + r);
  const quer = d.strassen.filter(s => s.az === s.bz && Math.abs(s.az - bz) < dach && Math.min(s.ax, s.bx) < bx - K.kante - K.L - 6 && Math.max(s.ax, s.bx) > bx + K.kante + K.L + 6)
    .sort((a, b) => Math.abs(a.az - bz) - Math.abs(b.az - bz));
  for(const s of quer){
    const z = s.az, fi = bx + w * (K.kante + K.L), fo = bx - w * (K.kante + K.L);
    let ok = true; for(let x = Math.min(fi, fo) - 8; x <= Math.max(fi, fo) + 8 && ok; x += 2) if(Math.abs(x - bx) > 8 && !frei(x, z, K.B + 0.5)) ok = false;
    if(!ok) continue;
    const mk = (fx, ux) => ({ fx, fz: z, ux, uz: 0, L: K.L, H: K.H, B: K.B, ab: K.ab, vmin: K.vmin, peak: K.peak, tMin: K.tMin, tMax: K.tMax, zoneB: 2 * K.B, gross: true });
    const Si = mk(fi, -w), So = mk(fo, w), land = (Z) => [Z.fx + Z.ux * Z.L * K.landT, Z.fz];
    [Si.lx, Si.lz] = land(So); [So.lx, So.lz] = land(Si);
    for(const S of [Si, So]){ d.schanzen.push(S); d.sand.push({ ax: S.fx, az: S.fz, bx: S.fx + S.ux * S.L, bz: S.fz, b: 2 * S.B, y: 0.036, art: 'rampe' }); }
    return;
  }
}
// Fahrbahnmarkierung (Live-Wunsch 31.12.2026, Vorlage: Foto Landstrasse): durchgehende Randlinien und gestrichelte Mittellinie,
// unterbrochen, wo sie auf einer anderen Fahrbahn liegen. Eine Geometrie je Insel, Stuecke hoechstens MARK.STUECK m (gekruemmter Horizont).
const MARK = { RAND: 0.18, MITTE: 0.15, EIN: 0.5, STRICH: 3, LUECKE: 5, KREUZ: 1, STUECK: 6, HOCH: 0.012 };
const markMat = new THREE.MeshLambertMaterial({ color: 0x1c1c1e });   // schwarz auf grau (Wunsch: Strassen heller als auf dem Foto)
// Ruckeln (Messung 01.01.2027 nachts): die Markierung war ~90 % der Bauzeit einer Insel (800 ms Dorf, 1.200 ms Stadt im Test) – jedes 25-cm-
// Stueck wurde gegen alle Strassen und Erdwege geprueft, und refreshIslands (Ein-/Aussteigen, Modellwechsel) baute alle 49 Zellen neu. Jetzt:
// das Ergebnis je Dorf gemerkt (d._markP, wie _dorfCache), und fuer jede Strasse nur die Nachbarn, deren Rechteck ihres beruehrt (nah).
const _mkBox = (s, r) => [Math.min(s.ax, s.bx) - r, Math.max(s.ax, s.bx) + r, Math.min(s.az, s.bz) - r, Math.max(s.az, s.bz) + r];
const _mkSchnitt = (a, b) => a[0] <= b[1] && b[0] <= a[1] && a[2] <= b[3] && b[2] <= a[3];
// nach Inhalt gemerkt (Langflug-Messung 01.01.2027 nachts: jede neue Weltzelle ist eine Kopie einer Kachelzelle und rechnete alles neu,
// Spitzen bis 800 ms): gleiche Strassen, Wege, Uebergaenge und Platz -> dieselbe Markierung. Die Startinsel (Zufahrt je nach Flieger) rechnet selbst.
const _markInhalt = new Map(), _wegeInhalt = new Map();
function markierungBauen(g, d){
  if(!d._markP){ const k = JSON.stringify([d.strassen, d.sand || null, d.uebergang || null, d.platz || null]);
    d._markP = _markInhalt.get(k); if(!d._markP){ d._markP = markierungRechnen(d); _markInhalt.set(k, d._markP); } }
  const P = d._markP; if(!P.length) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const N = new Float32Array(P.length); for(let i = 1; i < N.length; i += 3) N[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));   // alle nach oben
  const m = new THREE.Mesh(geo, ebeneMat(markMat, 5)); m.receiveShadow = true; g.add(m);
}
function markierungRechnen(d){
  const P = [], quad = (ax, az, bx, bz, ux, uz, w, y) => {               // Band von a nach b, Breite w, quer (ux, uz)
    const hx = ux * w / 2, hz = uz * w / 2;
    P.push(ax - hx, y, az - hz, bx - hx, y, bz - hz, bx + hx, y, bz + hz,  ax - hx, y, az - hz, bx + hx, y, bz + hz, ax + hx, y, az + hz);   // Normale nach oben
  };
  // 31.12.2026 (Live-Befund "die Linienfuehrung an Kreuzungen und Abzweigungen stimmt nicht"): eine Linie entfaellt nur dort, wo sie auf der
  // Fahrbahn einer anderen Strasse liegt (innerhalb von deren Randlinien). So laeuft an einer Einmuendung die gegenueberliegende Randlinie
  // durch, die Randlinien der einmuendenden Strasse stossen an die der anderen, an Ecken treffen sich die Randlinien.
  const pl = d.platz, R0 = MARK.EIN + MARK.RAND / 2;
  let nahS = d.strassen, nahW = d.sand || [];                                  // je Strasse vorausgewaehlt (unten)
  const aufAnderer = (x, z, s) => nahS.some(o => { if(o === s) return false;
    const vx = o.bx - o.ax, vz = o.bz - o.az, l = Math.hypot(vx, vz); if(l < 1) return false;
    const t = ((x - o.ax) * vx + (z - o.az) * vz) / l, q = Math.abs((x - o.ax) * vz - (z - o.az) * vx) / l;
    return t > R0 && t < l - R0 && q < o.b / 2 - R0; });
  for(const s of d.strassen){
    const len = Math.hypot(s.bx - s.ax, s.bz - s.az); if(len < 8 || s.pp) continue;   // Parkplatz-Zufahrt: ohne eigene Linien
    const fx = (s.bx - s.ax) / len, fz = (s.bz - s.az) / len, ux = fz, uz = -fx, y = ISLAND_Y + s.y + MARK.HOCH;
    { const B = _mkBox(s, s.b / 2 + 1); nahS = d.strassen.filter(o => o !== s && _mkSchnitt(B, _mkBox(o, o.b / 2))); nahW = (d.sand || []).filter(r => _mkSchnitt(B, _mkBox(r, r.b / 2 + 0.5))); }
    const frei = (t, q) => { const x = s.ax + fx * t + ux * q, z = s.az + fz * t + uz * q;
      if(aufAnderer(x, z, s)) return false;
      if((d.uebergang || []).some(U => { const t = (x - U.x) * U.ux + (z - U.z) * U.uz; return t > -U.L - 0.5 && t < 1 && Math.abs((x - U.x) * U.uz - (z - U.z) * U.ux) < U.b / 2 + 1; })) return false;   // Erd-Uebergang
      if(pl && Math.hypot(x - pl.x, z - pl.z) < pl.r + MARK.KREUZ) return false;
      // Erdwege (Live-Befund 31.12.2026: "die durchgezogenen Linien duerfen an Abzweigungen nicht sein"): wo ein Erdweg auf die Strasse kommt, keine Linie
      return !nahW.some(r => abstandStrecke(x, z, r) < r.b / 2 + 0.5); };
    // freie Abschnitte einer Linie im Querabstand q (Raster 0,25 m, Grenzen genau nachgeschaerft); an einem freien Strassenende hoert sie EIN vorher auf
    const grenze = (ja, nein, q) => { for(let i = 0; i < 8; i++){ const m = (ja + nein) / 2; if(frei(m, q)) ja = m; else nein = m; } return ja; };
    const abschnitte = (q) => { const A = [], t0 = MARK.EIN - MARK.RAND / 2, t1 = len - t0, n = Math.ceil((t1 - t0) / 0.25); let a = null, e = 0, vor = t0;
      for(let i = 0; i <= n; i++){ const t = t0 + (t1 - t0) * i / n;
        if(frei(t, q)){ if(a === null) a = i ? grenze(t, vor, q) : t; e = t; } else if(a !== null){ A.push([a, grenze(e, t, q)]); a = null; }
        vor = t; }
      if(a !== null) A.push([a, e]); return A; };
    const band = (q, w, a, b) => { for(let t = a; t < b - 0.05; t += MARK.STUECK){ const e = Math.min(b, t + MARK.STUECK);
      quad(s.ax + fx * t + ux * q, s.az + fz * t + uz * q, s.ax + fx * e + ux * q, s.az + fz * e + uz * q, ux, uz, w, y); } };
    for(const v of [-1, 1]){ const q = v * (s.b / 2 - MARK.EIN); for(const [a, b] of abschnitte(q)) if(b - a > 0.4) band(q, MARK.RAND, a, b); }
    // Mittellinie gestrichelt; ein Strich, der an eine Kreuzung stoesst, wird dort gekuerzt
    const M = abschnitte(0);
    for(let k = MARK.LUECKE / 2; k < len; k += MARK.STRICH + MARK.LUECKE)
      for(const [a, b] of M){ const p = Math.max(a, k), e = Math.min(b, k + MARK.STRICH); if(e - p > 0.4) band(0, MARK.MITTE, p, e); }
  }
  return new Float32Array(P);
}
// Ebenen (31.12.2026, Live-Befund "an den Abzweigungen kleine Artefakte an den Raendern, die Strassen ueberlappen"): die Strassen liegen nur
// Millimeter uebereinander, aus der Ferne flimmerte das. Je Hoehe ein fester Vorrang (polygonOffset): laengs < Weg < quer < Platz < Markierung.
const _ebeneMat = new Map();
function ebeneMat(mat, stufe){ const k = mat.uuid + '#' + stufe; let m = _ebeneMat.get(k);
  if(!m){ m = mat.clone(); m.polygonOffset = true; m.polygonOffsetFactor = -stufe; m.polygonOffsetUnits = -4 * stufe; _ebeneMat.set(k, m); } return m; }
const ebeneVon = (y) => y < 0.031 ? 0 : y < 0.033 ? 1 : 2;
function strassenBauen(g, cx, cz){
  const d = dorfVon(cx, cz); if(!d) return;
  const mat = d.beton ? betonMat : kiesMat;
  for(const s of d.strassen){
    const len = Math.hypot(s.bx - s.ax, s.bz - s.az); if(len < 1) continue;
    const geo = new THREE.PlaneGeometry(s.b, len, 1, Math.ceil(len / 10));           // Stuetzpunkte alle 10 m (gekruemmter Horizont)
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, ebeneMat(mat, ebeneVon(s.y) + 1));                 // + 1: immer vor den Erdwegen (sandWegMat -1/-1)
    m.position.set((s.ax + s.bx) / 2, ISLAND_Y + s.y, (s.az + s.bz) / 2);
    m.rotation.y = Math.atan2(s.bx - s.ax, s.bz - s.az);
    m.receiveShadow = true; g.add(m);
  }
  markierungBauen(g, d);
  if(d.platz){
    const p = new THREE.Mesh(new THREE.RingGeometry(0, d.platz.r, 24, 2).rotateX(-Math.PI / 2), ebeneMat(platzMat, 4));
    p.position.set(d.platz.x, ISLAND_Y + 0.04, d.platz.z); p.receiveShadow = true; g.add(p);
  }
  sandBauen(g, d);
}

// ---- Haeuser bauen (je Haus eine Geometrie mit Vertexfarben; Tuer lokal +z) ------------------------------------------------
function prisma(w, h, d){                                // Satteldach: Dreieck in x-y, entlang z gezogen (Giebel vorn und hinten)
  const x = w / 2, z = d / 2, P = [
    -x, 0, z,  x, 0, z,  0, h, z,      x, 0, -z, -x, 0, -z,  0, h, -z,                       // Giebel
    -x, 0, -z, -x, 0, z,  0, h, z,     -x, 0, -z,  0, h, z,  0, h, -z,                        // linke Dachflaeche
     x, 0, z,  x, 0, -z,  0, h, -z,     x, 0, z,  0, h, -z,  0, h, z,                         // rechte Dachflaeche
    -x, 0, -z, x, 0, -z,  x, 0, z,     -x, 0, -z,  x, 0, z, -x, 0, z ];                       // Boden
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return g;
}
const kiste = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const WAND = { europa: [0xf3ead8, 0xefe2c4, 0xe9dccb, 0xf5f0e6], asien: [0xf2efe6, 0xe9e2d0, 0xf4ece0], wueste: [0xd9b98a, 0xe1c79d, 0xcfae7f, 0xe6d2ad] };
const DACH = { europa: [0xa8442e, 0x8c3a2b, 0x6e4a3a, 0x9a5236], asien: [0x4a4f57, 0x3d434b, 0x5a4a3c], wueste: [0xe8d9b8, 0x3f7fa8, 0xd8c39a] };
const wahl = (l, r) => l[Math.floor(r * l.length) % l.length];
function fenster(t, w, h, d, y, farbe, nVorn){
  const n = nVorn || 2;
  for(let i = 0; i < n; i++){ const x = (i - (n - 1) / 2) * (w / (n + 0.5)); if(Math.abs(x) < 1.2 && n > 1 && n % 2) continue;
    t.push({ geo: kiste(1.1, 1.1, 0.12), farbe, pos: [x + (x === 0 ? 0 : 0), y, d / 2 + 0.03] }); }
  for(const s of [-1, 1]) t.push({ geo: kiste(0.12, 1.1, 1.1), farbe, pos: [s * (w / 2 + 0.03), y, 0] });
}
// Feuerwehr: rote Halle mit Flachdach, zwei weisse Rolltore zur Strasse, weisser Streifen (Schild in makeHouse)
function feuerwacheGeo(m){
  const t = [], { w, d, h } = m;
  t.push({ geo: kiste(w, h, d), farbe: 0xb3261e, pos: [0, h / 2, 0] });
  t.push({ geo: kiste(w + 0.5, 0.45, d + 0.5), farbe: 0x3a3f45, pos: [0, h + 0.22, 0] });
  t.push({ geo: kiste(w + 0.04, 0.35, d + 0.04), farbe: 0xf2f2f2, pos: [0, h * 0.72, 0] });
  for(const s of [-1, 1]){ t.push({ geo: kiste(w * 0.36, h * 0.62, 0.14), farbe: 0xf2f2f2, pos: [s * w * 0.22, h * 0.31, d / 2 + 0.05] });
    for(let k = 1; k < 4; k++) t.push({ geo: kiste(w * 0.36, 0.06, 0.16), farbe: 0xbdbdbd, pos: [s * w * 0.22, h * 0.62 * k / 4, d / 2 + 0.06] }); }
  return bunt(t, true);
}
function hausGeo(stil, m, r){
  const t = [], { w, d, h } = m, wand = wahl(WAND[stil] || WAND.europa, r[0]), dach = wahl(DACH[stil] || DACH.europa, r[1]);
  if(stil === 'asien'){
    t.push({ geo: kiste(w, 0.6, d), farbe: 0x5b3a26, pos: [0, 0.3, 0] });                                   // dunkler Sockel
    t.push({ geo: kiste(w, h - 0.6, d), farbe: wand, pos: [0, 0.6 + (h - 0.6) / 2, 0] });
    for(const sx of [-1, 1]) for(const sz of [-1, 1]) t.push({ geo: kiste(0.35, h, 0.35), farbe: 0x4a2f20, pos: [sx * w / 2, h / 2, sz * d / 2] });
    t.push({ geo: kiste(2.2, 2.3, 0.14), farbe: 0xd9cdb0, pos: [0, 1.75, d / 2 + 0.04] });                    // Schiebetuer
    t.push({ geo: kiste(2.5, 0.16, 0.18), farbe: 0x4a2f20, pos: [0, 2.95, d / 2 + 0.06] });
    const dg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); dg.rotateY(Math.PI / 4);
    t.push({ geo: dg, farbe: dach, pos: [0, h + m.dach / 2, 0], scale: [w + 2.4, m.dach, d + 2.4] });
    t.push({ geo: kiste(w * 0.5, 0.35, 0.5), farbe: 0x2f3338, pos: [0, h + m.dach - 0.1, 0] });               // First
    fenster(t, w, h, d, h * 0.62, 0xbfb59a, 2);
  } else if(stil === 'wueste'){
    t.push({ geo: kiste(w, h, d), farbe: wand, pos: [0, h / 2, 0] });
    for(const [px, pz, sw, sd] of [[0, d / 2 - 0.15, w, 0.3], [0, -d / 2 + 0.15, w, 0.3], [w / 2 - 0.15, 0, 0.3, d], [-w / 2 + 0.15, 0, 0.3, d]])
      t.push({ geo: kiste(sw, 0.5, sd), farbe: wand, pos: [px, h + 0.25, pz] });                             // Bruestung
    t.push({ geo: kiste(1.3, 2.3, 0.14), farbe: 0x5a3d22, pos: [0, 1.15, d / 2 + 0.04] });
    for(let i = 0; i < 4; i++) t.push({ geo: kiste(0.16, 0.16, 0.7), farbe: 0x6b4a2a, pos: [(i - 1.5) * w / 4.5, h - 0.4, d / 2 + 0.3] });   // Balkenkoepfe
    fenster(t, w, h, d, h > 6 ? h * 0.72 : h * 0.6, 0x3d3226, 2);
    if(m.dach > 1){ const kr = Math.min(w, d) * 0.3;
      t.push({ geo: new THREE.SphereGeometry(kr, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), farbe: dach, pos: [w * 0.15, h, -d * 0.1] }); }
  } else {
    t.push({ geo: kiste(w, h, d), farbe: wand, pos: [0, h / 2, 0] });
    const holz = 0x5a3d2b;                                                                                   // Fachwerk
    for(const sx of [-1, -0.33, 0.33, 1]) t.push({ geo: kiste(0.28, h, 0.12), farbe: holz, pos: [sx * (w / 2 - 0.14), h / 2, d / 2 + 0.02] });
    t.push({ geo: kiste(w, 0.28, 0.12), farbe: holz, pos: [0, h * 0.5, d / 2 + 0.02] });
    t.push({ geo: kiste(w, 0.28, 0.12), farbe: holz, pos: [0, h - 0.14, d / 2 + 0.02] });
    for(const sx of [-1, 1]) t.push({ geo: kiste(0.12, 0.28, d), farbe: holz, pos: [sx * (w / 2 + 0.02), h * 0.5, 0] });
    t.push({ geo: kiste(1.2, 2.2, 0.14), farbe: 0x5a3a26, pos: [w * 0.18, 1.1, d / 2 + 0.05] });
    t.push({ geo: prisma(w + 0.8, m.dach, d + 0.8), farbe: dach, pos: [0, h, 0] });
    t.push({ geo: kiste(0.7, 1.8, 0.7), farbe: 0x7a5a4a, pos: [w * 0.22, h + m.dach * 0.55, -d * 0.2] });   // Kamin
    fenster(t, w, h, d, h * 0.72, 0x4a6a8a, 2);
  }
  return bunt(t, true);
}
function wahrzeichenGeo(stil){
  const t = [];
  if(stil === 'asien'){                                     // Pagode (drei Stufen)
    const roh = 0xb3352a, dach = 0x3d434b;
    let y = 0;
    for(const [b, hh, dw] of [[9, 3.6, 12.5], [7, 3.1, 10], [5, 2.7, 7.5]]){
      t.push({ geo: kiste(b, hh, b), farbe: roh, pos: [0, y + hh / 2, 0] });
      const dg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); dg.rotateY(Math.PI / 4);
      t.push({ geo: dg, farbe: dach, pos: [0, y + hh + 0.9, 0], scale: [dw, 1.8, dw] });
      y += hh + 1.8;
    }
    t.push({ geo: new THREE.CylinderGeometry(0.15, 0.2, 3.2, 6), farbe: 0xd4a83a, pos: [0, y + 1.6, 0] });
    t.push({ geo: kiste(2.4, 2.6, 0.2), farbe: 0x2a1a14, pos: [0, 1.3, 4.55] });
  } else if(stil === 'wueste'){                             // Kuppelbau mit schlankem Turm
    const wand = 0xe3cba0;
    t.push({ geo: kiste(13, 8, 13), farbe: wand, pos: [0, 4, 0] });
    t.push({ geo: new THREE.SphereGeometry(5.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), farbe: 0x3f7fa8, pos: [0, 8, 0] });
    t.push({ geo: new THREE.CylinderGeometry(0.4, 0.4, 2, 6), farbe: 0xd4a83a, pos: [0, 14.2, 0] });
    t.push({ geo: kiste(3, 20, 3), farbe: wand, pos: [5.5, 10, -5.5] });
    t.push({ geo: kiste(4, 0.5, 4), farbe: 0xcfae7f, pos: [5.5, 17, -5.5] });
    t.push({ geo: new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), farbe: 0x3f7fa8, pos: [5.5, 20, -5.5] });
    t.push({ geo: kiste(2.6, 3.6, 0.2), farbe: 0x5a3d22, pos: [0, 1.8, 6.55] });
    for(const s of [-1, 1]) t.push({ geo: kiste(1.2, 2, 0.15), farbe: 0x3d3226, pos: [s * 4, 5, 6.55] });
  } else {                                                  // Kirche: Schiff mit Satteldach, Turm mit Spitze vorn
    const wand = 0xeee6d6;
    t.push({ geo: kiste(8, 7, 16), farbe: wand, pos: [0, 3.5, -2] });
    t.push({ geo: prisma(8.8, 4.2, 16.8), farbe: 0x8c3a2b, pos: [0, 7, -2] });
    t.push({ geo: kiste(5, 17, 5), farbe: wand, pos: [0, 8.5, 8] });
    t.push({ geo: new THREE.ConeGeometry(3.2, 8.5, 8), farbe: 0x5e8f7f, pos: [0, 21.2, 8] });
    t.push({ geo: new THREE.CylinderGeometry(1, 1, 0.15, 16), farbe: 0xf5f0e6, pos: [0, 13.5, 10.55], rot: [Math.PI / 2, 0, 0] });   // Uhr
    t.push({ geo: kiste(1.8, 3.2, 0.2), farbe: 0x5a3a26, pos: [0, 1.6, 10.55] });
    for(const s of [-1, 1]) for(const z of [-6, -1, 4]) t.push({ geo: kiste(0.15, 2.6, 1.1), farbe: 0x4a6a8a, pos: [s * 4.05, 4, z - 2] });
  }
  return bunt(t, true);
}
const dorfMat = new THREE.MeshLambertMaterial({ vertexColors: true });
let dorfBau = null, bauNr = 0, bauZelle = null;                            // Insel, die gerade gebaut wird: Zelle -> Liste (fuer makeHouse), ihre Nummer
// Namensschild (04.11.2026: Bahnhof und Terminal tragen den Inselnamen): Rahmen plus Text auf beiden Seiten (lokal: Flaeche in x-y, Text nach
// +z und -z lesbar), Schrift auf die Breite eingepasst; je Text und Farbe ein Material (geteilt). Auch fuer bahn.js (FS.inselwelt.namensSchild).
const SCHILD_MAT = new Map();
function schildMat(text, grund){
  const k = text + '|' + grund; if(SCHILD_MAT.has(k)) return SCHILD_MAT.get(k);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d');
  if(x && x.fillRect){ x.fillStyle = grund; x.fillRect(0, 0, 1024, 192); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = 120; do { x.font = 'bold ' + px + 'px system-ui,sans-serif'; px -= 6; } while(px > 30 && x.measureText && ((x.measureText(text) || {}).width || 0) > 960);
    x.fillText(text, 512, 100); }
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }); SCHILD_MAT.set(k, m); return m;
}
const SCHILD_RAHMEN = new THREE.MeshLambertMaterial({ color: 0x2b2f35 }), SCHILD_EBENE = new THREE.PlaneGeometry(1, 1), SCHILD_KISTE = new THREE.BoxGeometry(1, 1, 1);
GETEILT.add(SCHILD_EBENE); GETEILT.add(SCHILD_KISTE);
function namensSchild(text, breite, hoehe, grund){
  const g = new THREE.Group(), mat = schildMat(text, grund || '#1f4f8f'), d = 0.14;
  const r = new THREE.Mesh(SCHILD_KISTE, SCHILD_RAHMEN); r.scale.set(breite + 0.16, hoehe + 0.16, d); g.add(r);
  for(const s of [1, -1]){ const f = new THREE.Mesh(SCHILD_EBENE, mat); f.scale.set(breite, hoehe, 1); f.position.z = s * (d / 2 + 0.01); f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); }
  return g;
}
const makeHouseVorher = makeHouse;
makeHouse = function(x, z, rnd, rnd2){
  const b = dorfBau && dorfBau.find(q => q.dorf && q.x === x && q.z === z);
  if(!b) return makeHouseVorher.apply(this, arguments);
  if(b.dorf.art === 'wegweiser'){ const g = wegweiserBauen(x, z); g.position.set(x, ISLAND_Y, z); return { mesh: g, w: b.hw * 2, d: b.hw * 2, h: b.hh }; }
  if(b.dorf.art === 'leuchtturm'){ const g = leuchtturmBauen(b.dorf); g.position.set(x, ISLAND_Y, z); g.rotation.y = b.dorf.dreh; return { mesh: g, w: b.hw * 2, d: b.hw * 2, h: b.hh }; }
  const D = b.dorf, geo = D.art === 'wahrzeichen' ? wahrzeichenGeo(D.stil) : D.art === 'terminal' ? terminalGeo(D.stil)
    : D.art === 'flugturm' ? flugturmGeo(D.stil) : D.art === 'feuerwehr' ? feuerwacheGeo(D.m) : hausGeo(D.stil, D.m, D.r);
  const g = new THREE.Group(), m = new THREE.Mesh(geo, dorfMat);
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  g.position.set(x, ISLAND_Y, z); g.rotation.y = D.dreh;
  if(D.art === 'feuerwehr'){ const sch = namensSchild('\u{1F692} Feuerwehr', D.m.w * 0.8, 1.2, '#c62828'); sch.position.set(0, D.m.h * 0.86, D.m.d / 2 + 0.12); g.add(sch); }
  if(D.art === 'terminal'){
    const fl = [-1, 1].map(sx => { const f = new THREE.Mesh(TUER_GEO, tuerMat); f.position.set(sx * 0.75, 1.42, 6.14); g.add(f); return f; });
    terminalTueren.push({ g, fl, auf: 0 });
    // Schild auf dem Dach (vorn, zur Bahn): "✈ <Inselname> Airport" – Dachhoehe je Stil (terminalGeo)
    const name = FS.inselName ? FS.inselName(bauNr) : 'Insel ' + bauNr, yDach = D.stil === 'asien' ? 8.4 : D.stil === 'wueste' ? 7.6 : 7.5;
    const sch = namensSchild('✈ ' + name + ' Airport', 15, 2.2, '#1f3b5c'); sch.position.set(0, yDach + 1.3, 4.6); g.add(sch);
    for(const sx of [-6, 6]){ const p = new THREE.Mesh(SCHILD_KISTE, SCHILD_RAHMEN); p.scale.set(0.2, 1.4, 0.2); p.position.set(sx, yDach + 0.2, 4.6); g.add(p); }
  }
  return { mesh: g, w: b.hw * 2, d: b.hw * 2, h: b.hh };
};
// Schiebetuer des Terminals: zwei Glasfluegel (1,5 x 2,8 m); ladung.js oeffnet sie, wenn ein Passagier kommt (auf: 0..1)
const TUER_GEO = new THREE.BoxGeometry(1.5, 2.8, 0.08); GETEILT.add(TUER_GEO);
const tuerMat = new THREE.MeshLambertMaterial({ color: 0x9fd0ea, transparent: true, opacity: 0.7 });
const terminalTueren = [];
FS.terminalTueren = terminalTueren;
// ---- 5b. Flughafen: Tower und Terminal (Teil 3c) ---------------------------------------------------------------------------
// Das Terminal steht quer am einen Ende des Vorfelds (Tuer zum Vorfeld, 24 x 12 m), der Tower daneben (Kanzel in ~20 m Hoehe).
// Ein Weg fuehrt aussen am Vorfeld entlang vom Terminal zur Zufahrt des Dorfs.
const FLUGHAFEN = { terminal: { hw: 12, hh: 11 }, flugturm: { hw: 3.5, hh: 25 } };
function flughafenAnlegen(cx, cz, e, list, pk, rl, stegW){
  if(!pk) return null;
  const info = islandInfo(cx, cz), R = info.radius, side = pk.side, aussen = side > 0 ? pk.xb : pk.xa;
  // Terminal quer am Vorfeld-Ende OHNE Rakete (die steht als 7. Platz vor dem A380, Abschnitt 5d), der Tower gleich daneben, aussen
  // hinter dem Weg ins Dorf. Ohne Rakete: das Ende ohne Steg.
  const stegNah = (x, z) => { const a = Math.atan2(z, x), dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW)); return Math.abs(dw) < 0.35 && Math.hypot(x, z) > R * 0.7; };
  let ende = rl ? -Math.sign(rl.z) : 1;
  if(!rl && stegNah(side * 38, pk.zb + 12)) ende = -1;
  // Tuer zur Bahn (Live-Befund 03.11.2026: quer zum Vorfeld kamen die Passagiere hinter der Ecke hervor, die Tuer war vom Gebaeude verdeckt):
  // Laengsseite parallel zur Bahn, 16 m hinter dem Vorfeld-Ende
  const tz = ende > 0 ? pk.zb + 16 : pk.za - 16, tDreh = side > 0 ? -Math.PI / 2 : Math.PI / 2;
  const out = {};
  const setze = (art, x, z, dreh) => {
    const F = FLUGHAFEN[art];
    if(Math.hypot(Math.abs(x) + F.hw, Math.abs(z) + F.hw) > R * 0.92) return false;
    if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + F.hw + 6) return false;
    if(stegNah(x, z)) return false;
    list.push({ x, z, type: 'house', hw: F.hw, hh: F.hh, hwS: F.hw, r1: 1, r2: 1, dorf: { stil: e.stil, art, dreh } });
    return true;
  };
  if(setze('terminal', side * 38, tz, tDreh)) out.weg = { x: aussen + side * (WEG_B / 2 + 0.5), z: tz };
  setze('flugturm', aussen + side * 12, tz, tDreh);
  return out;
}
// ---- 5g. Leuchttuerme (Wunsch 03.11.2026: "koennten die Inseln bitte auch einen Leuchtturm bekommen") ----------------------------
// Modell "Lighthouse" von dylanheyes (CC-BY-4.0): Lampe mit Dreh-Animation, Laternenglas, Tuer und Fenster aus leuchtturm_glb.js (verschlankt);
// der Turmkoerper (im Original 155.000 Dreiecke) als Drehform mit seinen gemessenen Massen (rot-weiss, Galerie, rotes Dach).
// Auf jeder Insel einer am Rand der Wiese, nicht vor der Bahn, nicht am Steg, frei von allem anderen; in den Staedten weichen die Tuerme.
// ~30 m hoch, harte Grenze (Bauwerksliste). Nachts (FS.nacht 0..1, sobald es einen Tag-Nacht-Wechsel gibt) leuchtet ein Lichtkegel,
// der sich mit der Lampe dreht; das Lampenglas leuchtet schon im Modell.
const LT = { S: 2.44, hw: 4.8, hh: 31 };
FS.nacht = FS.nacht || 0;
let ltVorlage = null, ltLaedt = false;
function ltLaden(){
  if(ltVorlage || ltLaedt || !window.LEUCHTTURM_GLB || !THREE.GLTFLoader) return;
  ltLaedt = true;
  const bin = atob(window.LEUCHTTURM_GLB.split(',')[1]), bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (gl) => {
    gl.scene.traverse(o => { if(o.isMesh){ o.castShadow = true; if(o.geometry) GETEILT.add(o.geometry); } });
    ltVorlage = { scene: gl.scene, clip: gl.animations[0] || null };
    refreshIslands();
  }, (e) => console.warn('Leuchtturm:', e));
}
const LT_MAT = { rot: new THREE.MeshLambertMaterial({ color: 0xb8322a }), weiss: new THREE.MeshLambertMaterial({ color: 0xf2efe8 }),
  schiefer: new THREE.MeshLambertMaterial({ color: 0x3d4248 }),
  kegel: new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }) };
let ltGeo = null;
function ltKoerper(){                                       // Drehformen in Modell-Einheiten (Fuss bei y = -1,66)
  if(ltGeo) return ltGeo;
  const dreh = (pts) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24); GETEILT.add(g); return g; };
  ltGeo = [
    [dreh([[0, -1.66], [1.78, -1.66], [1.55, -1.4], [1.42, -0.4], [1.41, 0.05], [1.12, 1.86], [0, 1.86]]), 'rot'],
    [dreh([[1.12, 1.85], [1.0, 4.02]]), 'weiss'],
    [dreh([[1.005, 4.0], [1.01, 6.12]]), 'rot'],
    [dreh([[1.015, 6.1], [1.11, 7.6]]), 'weiss'],
    [dreh([[1.08, 6.7], [1.9, 7.0], [2.06, 7.24], [0, 7.24]]), 'rot'],
    [dreh([[0, 7.24], [1.9, 7.24], [1.9, 7.4], [0, 7.4]]), 'schiefer'],
    [dreh([[1.0, 7.38], [1.0, 8.27]]), 'weiss'],
    [dreh([[0, 9.62], [1.2, 9.65], [1.17, 9.8], [0.8, 10.0], [0.23, 10.2], [0.12, 10.4], [0.04, 10.64], [0, 10.64]]), 'rot'],
    [dreh([[1.86, 7.82], [1.9, 7.86], [1.9, 7.92], [1.86, 7.95]]), 'schiefer'],
  ];
  const pfosten = new THREE.BoxGeometry(0.06, 0.55, 0.06), sprosse = new THREE.BoxGeometry(0.08, 1.4, 0.08);
  GETEILT.add(pfosten); GETEILT.add(sprosse);
  ltGeo.pfosten = pfosten; ltGeo.sprosse = sprosse;
  return ltGeo;
}
const leuchttuermeIW = [];                                  // { g, mx, lampe, kegel }
function leuchtturmBauen(D){
  const g = new THREE.Group(), m = new THREE.Group(); m.scale.setScalar(LT.S); m.position.y = 1.66 * LT.S; g.add(m);
  const K = ltKoerper();
  for(const [geo, mat] of K){ const t = new THREE.Mesh(geo, LT_MAT[mat]); t.castShadow = true; m.add(t); }
  for(let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, p = new THREE.Mesh(K.pfosten, LT_MAT.schiefer); p.position.set(Math.cos(a) * 1.88, 7.66, Math.sin(a) * 1.88); m.add(p); }
  for(let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2 + 0.2, p = new THREE.Mesh(K.sprosse, LT_MAT.weiss); p.position.set(Math.cos(a) * 0.98, 8.95, Math.sin(a) * 0.98); m.add(p); }
  const E = { g, mx: null, lampe: null, kegel: null };
  if(ltVorlage){
    const k = ltVorlage.scene.clone(true); m.add(k);
    k.traverse(o => { if(!E.lampe && /^Lamp$/i.test(o.name)) E.lampe = o; });
    if(ltVorlage.clip){ E.mx = new THREE.AnimationMixer(k); E.mx.clipAction(ltVorlage.clip).play(); E.mx.setTime(Math.random() * ltVorlage.clip.duration); }
  }
  // Lichtkegel (nachts): zwei kurze schmale Kegel um die Lampe (45 m, Radius 3 m – Wunsch 03.11.2026: keine grossen Kegel), dreht sich mit ihr
  const kegel = new THREE.Group(); kegel.position.y = (1.66 + 8.75) * LT.S;
  for(const s of [1, -1]){ const c = new THREE.Mesh(new THREE.ConeGeometry(3, 45, 12, 1, true), LT_MAT.kegel); c.rotation.z = s * Math.PI / 2; c.position.x = s * 22.5; kegel.add(c); }
  kegel.visible = false; g.add(kegel); E.kegel = kegel;
  leuchttuermeIW.push(E);
  return g;
}
// Platz: am Wiesenrand, Tuer zur Inselmitte
function leuchtturmAnlegen(cx, cz, e, list){
  ltLaden();
  const info = islandInfo(cx, cz), R = info.radius, pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz), see = _seeCache.get(cx + ',' + cz);
  const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2, a0 = stegW + Math.PI;
  const hw = LT.hw, rr = R * 0.9 - hw - 1;
  // Surfinsel (Live-Wunsch 04.11.2026: "das Surfbrett finde ich nicht – koennte es neben dem Leuchtturm sein"): die Suche beginnt
  // ~25 m seitlich neben dem Brett (surfen.js: Brett auf dem Sand im Winkel SURF.w); sonst gegenueber vom Steg wie bisher
  const SU = FS.surfen && FS.surfen.SURF && FS.surfen.SURF.find(s => s.nr === e.nr);
  const aStart = SU ? SU.w * Math.PI / 180 + 25 / rr : a0, rrS = SU ? R - hw - 2 : rr;   // Surfinsel: am aeusseren Wiesenrand, naeher am Brett
  for(let k = 0; k < 24; k++){
    const a = aStart + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12, x = Math.cos(a) * rrS, z = Math.sin(a) * rrS;
    if(Math.abs(x) < 30 + hw) continue;                                                   // Bahn samt Anflug
    const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW)); if(Math.abs(dw) < 0.5) continue;
    if(pk && inParkLocal(pk, x, z, hw + 4)) continue;
    if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + hw + 6) continue;
    if(see && Math.hypot(x - see.x, z - see.z) < see.r + SEE_UFER + hw) continue;
    if(aufStrasse(cx, cz, x, z, hw + 2)) continue;
    if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, hw + 2)) continue;
    if(list.some(b => b.type !== 'tower' && (b.type === 'hill' ? Math.hypot(b.x - x, b.z - z) < 30 + b.r1 * 50 + hw + 4
      : Math.abs(b.x - x) < (b.hwS || b.hw || 8) + hw + 3 && Math.abs(b.z - z) < (b.hwS || b.hw || 8) + hw + 3))) continue;
    if(e.stadt) for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type === 'tower' && Math.abs(b.x - x) < 13 + hw + 3 && Math.abs(b.z - z) < 13 + hw + 3) list.splice(i, 1); }
    else if(list.some(b => b.type === 'tower' && Math.abs(b.x - x) < 13 + hw + 3 && Math.abs(b.z - z) < 13 + hw + 3)) continue;
    list.push({ x, z, type: 'house', hw, hh: LT.hh, hwS: hw, r1: 1, r2: 1, dorf: { stil: e.stil, art: 'leuchtturm', dreh: Math.atan2(-x, -z) } });
    return;
  }
}
// Gierwinkel (rotation.y) zu einem Quaternion ueber die waagerechteste seiner Achsen – ohne Kardansperre
const _ga = new THREE.Vector3(), _q2 = new THREE.Quaternion();
// ach: Index der lokalen Achse, die waagerecht liegt (einmal je Objekt festgelegt: die senkrechteste ist die Drehachse, die naechste nimmt man)
const ACHSEN = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function waagAchse(q){ let senk = 0, sl = -1; ACHSEN.forEach(([x, y, z], i) => { _ga.set(x, y, z).applyQuaternion(q); if(Math.abs(_ga.y) > sl){ sl = Math.abs(_ga.y); senk = i; } }); return (senk + 1) % 3; }
function gierAus(q, ach){ const [x, y, z] = ACHSEN[ach]; _ga.set(x, y, z).applyQuaternion(q); return Math.atan2(-_ga.z, _ga.x); }
function leuchttuermeSchritt(dt){
  const cp = camera.position, nacht = Math.max(0, Math.min(1, FS.nacht || 0));
  LT_MAT.kegel.opacity = 0.35 * nacht;
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3();
  for(let i = leuchttuermeIW.length - 1; i >= 0; i--){
    const L = leuchttuermeIW[i]; let o = L.g; while(o.parent) o = o.parent;
    if(o !== scene){ leuchttuermeIW.splice(i, 1); continue; }                            // Insel abgebaut
    L.g.getWorldPosition(_p);
    if(Math.hypot(_p.x - cp.x, _p.z - cp.z) > 2000) continue;
    if(L.mx) L.mx.update(dt);
    L.kegel.visible = nacht > 0.01;
    // Live-Befund 04.11.2026: der Kegel drehte sich nicht – die Lampe sitzt unter einer um -90 Grad gekippten FBX-Wurzel, die Euler-Zerlegung
    // (YXZ) lag damit in der Kardansperre und lieferte einen festen Winkel. Jetzt ueber eine waagerechte Achse der Lampe (stabil);
    // ohne Lampe oder Animation dreht sich der Kegel selbst.
    if(L.kegel.visible){
      if(L.lampe && L.mx){ L.lampe.getWorldQuaternion(_q); if(L.ach === undefined) L.ach = waagAchse(_q); L.kegel.rotation.y = gierAus(_q, L.ach) - gierAus(L.g.getWorldQuaternion(_q2), 0); }
      else L.kegel.rotation.y += dt * 0.9;
    }
  }
}

// ---- 5f. Flughafen in der Stadt (Wunsch 03.11.2026: "die Wolkenkratzer-Inseln brauchen auch Platz fuer einen kompletten Flughafen") --
// Vorfeld (parkLocal gibt es jetzt auch fuer die Staedte), Rampe vor dem A380, Terminal und Tower: genau die Tuerme, die dort stehen,
// fallen weg (Turm-Halbbreite bis 12 m plus Rand); Strassen werden an diesen Flaechen abgeschnitten (stadtStrassen).
function stadtFlughafen(cx, cz, e, list){
  const pk = parkLocal(cx, cz); if(!pk) return;
  const rl = rocketLocal(cx, cz), S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
  const weg = (x0, x1, z0, z1) => { for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type !== 'tower') continue;
    if(b.x + 13 > x0 && b.x - 13 < x1 && b.z + 13 > z0 && b.z - 13 < z1) list.splice(i, 1); } };
  weg(pk.xa - 6, pk.xb + 6, pk.za - 6, pk.zb + 6);                                              // Vorfeld samt Rand
  if(rl) weg(rl.x - PAD_R - 8, rl.x + PAD_R + 8, rl.z - PAD_R - 8, rl.z + PAD_R + 8);          // Rampe
  // Terminal und Tower: ihre Plaetze (wie flughafenAnlegen) vorher frei raeumen
  const ende = rl ? -Math.sign(rl.z) : 1, tz = ende > 0 ? pk.zb + 16 : pk.za - 16, aussen = pk.side > 0 ? pk.xb : pk.xa;
  weg(pk.side * 38 - 16, pk.side * 38 + 16, tz - 16, tz + 16);
  weg(aussen + pk.side * 12 - 7, aussen + pk.side * 12 + 7, tz - 7, tz + 7);
  flughafenAnlegen(cx, cz, e, list, pk, rl, stegW);
}
// Feuerwehr in der Stadt (Live-Wunsch 04.11.2026: "jede Insel mit einem Flughafen sollte eine Feuerwehr haben"): am anderen Ende des
// Vorfelds als das Terminal, Tor zum Vorfeld; dahinter (vom Vorfeld weg) Platz fuer Feuerwehrauto und Porsche (auto.js). Tuerme dort weichen.
function feuerwacheStadt(cx, cz, e, list){
  const pk = parkLocal(cx, cz); if(!pk) return;
  const info = islandInfo(cx, cz), R = info.radius, rl = rocketLocal(cx, cz), ende = rl ? -Math.sign(rl.z) : 1;   // Terminal-Ende wie stadtFlughafen
  const r = [0, 1, 2, 3].map(j => cellRnd(cx, cz, 7900 + j)), m = hausMasse('europa', r), hw = Math.max(m.w, m.d) / 2, s = ende > 0 ? -1 : 1;
  for(const zus of [0, 20, 40]) for(const dx of [0, -pk.side * 30, pk.side * 30]){
    const x = pk.cx + dx, z = (s < 0 ? pk.za : pk.zb) + s * (hw + 12 + zus);
    const x0 = x - 22, x1 = x + 22, z0 = Math.min(z - s * (hw + 4), z + s * (hw + 26)), z1 = Math.max(z - s * (hw + 4), z + s * (hw + 26));
    if(Math.abs(x) - 22 < 30 || Math.hypot(Math.abs(x) + 22, Math.max(Math.abs(z0), Math.abs(z1))) > R * 0.9) continue;   // Bahn samt Anflug, Rand
    if(rl && rl.x > x0 - PAD_R - 8 && rl.x < x1 + PAD_R + 8 && rl.z > z0 - PAD_R - 8 && rl.z < z1 + PAD_R + 8) continue;
    let gleis = false; for(let gx = x0; gx <= x1 && !gleis; gx += 11) for(let gz = z0; gz <= z1 && !gleis; gz += 10) if(FS.aufGleis && FS.aufGleis(info.wx + gx, info.wz + gz, 4)) gleis = true;
    if(gleis) continue;
    if(list.some(b => b.type !== 'tower' && b.type !== 'hill' && b.x + (b.hw || 8) > x0 && b.x - (b.hw || 8) < x1 && b.z + (b.hw || 8) > z0 && b.z - (b.hw || 8) < z1)) continue;
    for(let i = list.length - 1; i >= 0; i--){ const b = list[i]; if(b.type === 'tower' && b.x + 13 > x0 && b.x - 13 < x1 && b.z + 13 > z0 && b.z - 13 < z1) list.splice(i, 1); }
    list.push({ x, z, type: 'house', hw, hh: m.h + 0.5, hwS: hw, r1: Math.max(0, Math.min(1, (m.w - 5) / 11)), r2: Math.max(0, Math.min(1, (m.d - 5) / 9)),
      dorf: { stil: e.stil, art: 'feuerwehr', dreh: s < 0 ? 0 : Math.PI, r, m } });                                  // Tor (+z lokal) zum Vorfeld
    return;
  }
}
const parkLocalVorher = parkLocal;
parkLocal = function(cx, cz){
  const e = locale === 'earth' && A.inselAn(cx, cz);
  if(e && e.godzilla) return null;                                  // Insel 17: kein Flughafen
  if(!e || !e.stadt) return parkLocalVorher.apply(this, arguments);
  const key = cx + ',' + cz; if(_parkCache.has(key)) return _parkCache.get(key);
  const info = islandInfo(cx, cz), side = cellRnd(cx, cz, PARK_SALT) < 0.5 ? -1 : 1, xi = 12 + PARK_GAP, xo = xi + PARK_WID;
  let len = PARK_LEN; while(len > 60 && Math.hypot(xo, len / 2) > info.radius * 0.9) len -= 10;
  const xa = side > 0 ? xi : -xo, xb = side > 0 ? xo : -xi, r = { xa, xb, za: -len / 2, zb: len / 2, side, len, wid: PARK_WID, cx: (xa + xb) / 2 };
  _parkCache.set(key, r); return r;
};

function terminalGeo(stil){
  const t = [];
  if(stil === 'asien'){
    t.push({ geo: kiste(24, 0.8, 12), farbe: 0x5b3a26, pos: [0, 0.4, 0] });
    t.push({ geo: kiste(24, 5.4, 12), farbe: 0xf0ece2, pos: [0, 3.5, 0] });
    t.push({ geo: kiste(20, 3.6, 0.15), farbe: 0x7fa7c4, pos: [0, 3.2, 6.05] });
    const dg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); dg.rotateY(Math.PI / 4);
    t.push({ geo: dg, farbe: 0x3d434b, pos: [0, 6.2 + 1.9, 0], scale: [29, 3.8, 17] });
  } else if(stil === 'wueste'){
    t.push({ geo: kiste(24, 7, 12), farbe: 0xe3cba0, pos: [0, 3.5, 0] });
    for(let i = 0; i < 5; i++) t.push({ geo: kiste(2.6, 4.2, 0.15), farbe: 0x6f8fa6, pos: [(i - 2) * 4.4, 2.3, 6.05] });
    for(const [px, pz, sw, sd] of [[0, 5.85, 24, 0.3], [0, -5.85, 24, 0.3], [11.85, 0, 0.3, 12], [-11.85, 0, 0.3, 12]])
      t.push({ geo: kiste(sw, 0.6, sd), farbe: 0xd9b98a, pos: [px, 7.3, pz] });
    t.push({ geo: new THREE.SphereGeometry(4, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), farbe: 0x3f7fa8, pos: [0, 7, 0] });
  } else {
    t.push({ geo: kiste(24, 7, 12), farbe: 0xd7dade, pos: [0, 3.5, 0] });
    t.push({ geo: kiste(22, 4.6, 0.15), farbe: 0x7fa7c4, pos: [0, 3.3, 6.05] });
    t.push({ geo: kiste(25, 0.5, 13), farbe: 0x9aa0a6, pos: [0, 7.25, 0] });
    t.push({ geo: kiste(6, 0.3, 3), farbe: 0x9aa0a6, pos: [0, 3.6, 7.4] });                                 // Vordach
  }
  t.push({ geo: kiste(3.6, 0.35, 0.3), farbe: 0x3a4048, pos: [0, 3.0, 6.12] });                                // Tuerrahmen oben
  for(const sx of [-1, 1]) t.push({ geo: kiste(0.3, 3.0, 0.3), farbe: 0x3a4048, pos: [sx * 1.65, 1.5, 6.12] });  // Pfosten
  t.push({ geo: kiste(3.0, 2.85, 0.05), farbe: 0x1d2a33, pos: [0, 1.42, 6.0] });                              // dahinter dunkel (Innenraum)
  return bunt(t, true);
}
function flugturmGeo(stil){
  const t = [], schaft = stil === 'wueste' ? 0xe3cba0 : 0xe6e6e6;
  t.push({ geo: kiste(4, 18, 4), farbe: schaft, pos: [0, 9, 0] });
  t.push({ geo: kiste(6, 0.6, 6), farbe: 0x9aa0a6, pos: [0, 18.2, 0] });
  t.push({ geo: new THREE.CylinderGeometry(3.6, 3.0, 3.2, 8), farbe: 0x6f9fbf, pos: [0, 20.1, 0] });          // Kanzel (Glas)
  if(stil === 'asien'){ const dg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); dg.rotateY(Math.PI / 4);
    t.push({ geo: dg, farbe: 0x3d434b, pos: [0, 22.6, 0], scale: [9, 1.8, 9] }); }
  else if(stil === 'wueste') t.push({ geo: new THREE.SphereGeometry(3.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), farbe: 0x3f7fa8, pos: [0, 21.7, 0] });
  else { t.push({ geo: new THREE.CylinderGeometry(3.8, 3.8, 0.5, 8), farbe: 0x9aa0a6, pos: [0, 21.95, 0] });
         t.push({ geo: new THREE.CylinderGeometry(0.08, 0.08, 3, 4), farbe: 0x333333, pos: [0, 23.7, 0] }); }
  t.push({ geo: kiste(1.4, 2.4, 0.2), farbe: 0x3a4048, pos: [0, 1.2, 2.1] });
  return bunt(t, true);
}

// ---- 5c. Strassenlaternen (03.11.2026) ---------------------------------------------------------------------------------------
// "Street Light Lamp" von amurin (laterne_glb.js, CC-BY-4.0): 4,8 m, an jeder Dorfstrasse alle 24 m, in der Stadt alle 40 m, abwechselnd
// links und rechts knapp neben der Fahrbahn. Je Insel eine InstancedMesh je Bauteil (Mast, Leuchte). Der Mast ist eine harte Grenze.
// In den Staedten (rund 160 Laternen je Stadt) waere das Modell mit seinen 6.000 Dreiecken zu schwer (fast 1 Mio. Dreiecke je Stadt):
// dort eine schlichte, selbst gebaute Mastleuchte mit Ausleger (6,5 m, ~60 Dreiecke).
// Das Modell laedt im Hintergrund; ist es da, werden die Inseln einmal neu gebaut (refreshIslands).
const LATERNE = { h: 4.8, hStadt: 6.5, r: 0.3, abst: 24, abstStadt: 40 };
let stadtLaterneGeo = null;
function stadtLaterne(){
  return stadtLaterneGeo || (stadtLaterneGeo = bunt([
    { geo: new THREE.CylinderGeometry(0.1, 0.15, 6.5, 6), farbe: 0x5c636b, pos: [0, 3.25, 0] },
    { geo: kiste(0.12, 0.12, 1.6), farbe: 0x5c636b, pos: [0, 6.4, 0.75] },
    { geo: kiste(0.5, 0.18, 0.8), farbe: 0xfff2c4, pos: [0, 6.3, 1.45] }]));
}
let laterneTeile = null, laterneLaedt = false;
function laterneLaden(){
  if(laterneTeile || laterneLaedt || !window.LATERNE_GLB || !THREE.GLTFLoader) return;
  laterneLaedt = true;
  const bin = atob(window.LATERNE_GLB.split(',')[1]), bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (gl) => {
    gl.scene.updateMatrixWorld(true);
    const teile = [], bb = new THREE.Box3();
    gl.scene.traverse(o => { if(!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); geo.computeBoundingBox(); bb.union(geo.boundingBox); teile.push({ geo, mat: o.material }); });
    if(!teile.length) return;
    // Mast-Fuss in den Ursprung (das Modell liegt neben dem Nullpunkt), unten auf y = 0, auf LATERNE.h Hoehe
    const k = LATERNE.h / (bb.max.y - bb.min.y), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    for(const t of teile){ t.geo.translate(-cx, -bb.min.y, -cz); t.geo.scale(k, k, k); t.geo.computeBoundingSphere(); GETEILT.add(t.geo); }
    laterneTeile = teile;
    refreshIslands();
  }, (e) => console.warn('Laterne:', e));
}
const _laternenCache = new Map();
// Wegweiser mit Piktogrammen (Wunsch 04.11.2026): an Strassenkreuzungen – im Dorf an jeder, in der Wolkenkratzerstadt bis WW_STADT_R des
// Radius im Abstand WW_STADT_ABST – je ein Pfosten an einer freien Ecke, darauf je Ziel der Insel eine Pfeiltafel, die zum Ziel zeigt:
// Airport (Terminal), Bahnhof (bahn.js), Hafen (nur Wolkenkratzerstadt: Containerhafen, hafen.js), U-Boot (zum Steg), Surfen (Surfinseln).
// In der Bauliste (harte Grenze wie ein Haus, Laternen weichen aus); die Richtungen erst beim Bauen (dann sind alle Skripte geladen).
const WW_STADT_R = 0.75, WW_STADT_ABST = 110, WW_ECKE = 1.6, WW_HW = 0.35, WW_H = 3.4;
const WW_ZIELE = [
  { art: 'airport', text: 'Airport', bild: '✈', farbe: '#1f5fa8' }, { art: 'bahnhof', text: 'Bahnhof', bild: '\u{1F689}', farbe: '#2e7d32' },
  { art: 'hafen', text: 'Hafen', bild: '⚓', farbe: '#16708f' }, { art: 'uboot', text: 'U-Boot', bild: null, farbe: '#d9a400' },
  { art: 'surfen', text: 'Surfen', bild: '\u{1F3C4}', farbe: '#e8642c' }, { art: 'feuerwehr', text: 'Feuerwehr', bild: '\u{1F692}', farbe: '#c62828' }];
function wegweiserAnlegen(cx, cz, e, list){
  const d = dorfVon(cx, cz); if(!d || e.godzilla) return;
  const info = islandInfo(cx, cz), S = d.strassen, gesetzt = [];
  for(let i = 0; i < S.length; i++) for(let j = i + 1; j < S.length; j++){
    if(S[i].pp || S[j].pp) continue;                                   // nicht an der Parkplatz-Zufahrt
    const A = S[i], B = S[j], la = Math.hypot(A.bx - A.ax, A.bz - A.az), lb = Math.hypot(B.bx - B.ax, B.bz - B.az); if(la < 1 || lb < 1) continue;
    const ua = [(A.bx - A.ax) / la, (A.bz - A.az) / la], ub = [(B.bx - B.ax) / lb, (B.bz - B.az) / lb], den = ua[0] * ub[1] - ua[1] * ub[0];
    if(Math.abs(den) < 0.3) continue;
    const dx = B.ax - A.ax, dz = B.az - A.az, si = (dx * ub[1] - dz * ub[0]) / den, sj = (dx * ua[1] - dz * ua[0]) / den;
    if(si < -B.b / 2 - 1 || si > la + B.b / 2 + 1 || sj < -A.b / 2 - 1 || sj > lb + A.b / 2 + 1) continue;
    const kx = A.ax + ua[0] * si, kz = A.az + ua[1] * si;
    if(d.beton && Math.hypot(kx, kz) > info.radius * WW_STADT_R) continue;
    if(gesetzt.some(p => Math.hypot(p.x - kx, p.z - kz) < (d.beton ? WW_STADT_ABST : 30))) continue;   // Stadt: nicht an jeder Kreuzung (Meshes)
    const oa = B.b / 2 + WW_ECKE, ob = A.b / 2 + WW_ECKE;
    for(const [sa, sb] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]){
      const x = kx + ua[0] * oa * sa + ub[0] * ob * sb, z = kz + ua[1] * oa * sa + ub[1] * ob * sb;
      if(aufStrasse(cx, cz, x, z, 0.6) || Math.abs(x) < 26) continue;
      if(list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hwS || b.hw || 8) + 1 && Math.abs(b.z - z) < (b.hwS || b.hw || 8) + 1)) continue;
      if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, 2)) continue;
      list.push({ x, z, type: 'house', hw: WW_HW, hh: WW_H, hwS: WW_HW, r1: 1, r2: 1, dorf: { stil: e.stil, art: 'wegweiser', dreh: 0 } });
      gesetzt.push({ x: kx, z: kz }); break;
    }
  }
}
// Ziele der Insel, lokal zur Inselmitte
function wegweiserZiele(cx, cz){
  const e = A.inselAn(cx, cz), info = islandInfo(cx, cz); if(!e || !info) return {};
  const out = {}, list = islandBuildings(cx, cz) || [];
  const t = list.find(b => b.dorf && b.dorf.art === 'terminal'); if(t) out.airport = { x: t.x, z: t.z };
  const fw = list.find(b => b.dorf && b.dorf.art === 'feuerwehr'); if(fw) out.feuerwehr = { x: fw.x, z: fw.z };   // Feuerwehr (auto.js)
  const bf = FS.bahn && FS.bahn.BAHNHOF && FS.bahn.BAHNHOF.find(b => b.nr === e.nr);
  if(bf){ const I0 = islandInfo(e.zelle[0], e.zelle[1]); out.bahnhof = { x: bf.x - I0.wx, z: bf.z - I0.wz }; }
  const K = e.stadt && FS.hafen && FS.hafen.kopieNah ? FS.hafen.kopieNah(e.nr, info.wx, info.wz) : null;
  if(K) out.hafen = { x: K.ox - info.wx, z: K.oz - info.wz };                // Hafen: nur der Containerhafen der Wolkenkratzerstaedte
  const St = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null;                    // U-Boot: zum Steg (dort liegt es)
  if(St) out.uboot = { x: St.ox - info.wx, z: St.oz - info.wz };
  if(FS.surfen && FS.surfen.brettLokal){ const s = FS.surfen.brettLokal(e.nr); if(s) out.surfen = { x: s.x, z: s.z }; }
  // nur was wirklich auf dieser Insel ist (Live-Wunsch 04.11.2026): gueltige Lage innerhalb des Strands
  for(const k of Object.keys(out)){ const p = out[k]; if(!isFinite(p.x) || !isFinite(p.z) || Math.hypot(p.x, p.z) > info.radius * 1.2) delete out[k]; }
  return out;
}
// Pfeiltafel: vorn zeigt der Pfeil nach +x (lokal), hinten (gespiegelt gedreht) ebenfalls zum Ziel; Piktogramm am Pfosten, Text daneben
const WW_MAT = new Map();
function wwMat(Z, hinten){
  const k = Z.art + (hinten ? '|h' : ''); if(WW_MAT.has(k)) return WW_MAT.get(k);
  const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d');
  if(x && x.fillRect){
    x.save(); if(hinten){ x.translate(512, 0); x.scale(-1, 1); }                // Pfeil hinten nach links (zeigt so ebenfalls zum Ziel)
    x.fillStyle = Z.farbe; x.beginPath(); x.moveTo(4, 8); x.lineTo(440, 8); x.lineTo(508, 56); x.lineTo(440, 104); x.lineTo(4, 104); x.closePath(); x.fill();
    x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.restore();
    const ix = hinten ? 444 : 68;                                               // Piktogramm am Pfosten
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ix, 56, 40, 0, Math.PI * 2); x.fill();
    if(Z.bild){ x.font = '52px system-ui,"Segoe UI Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a1a1a'; x.fillText(Z.bild, ix, 59); }
    else { x.fillStyle = '#d9a400'; x.beginPath(); if(x.ellipse) x.ellipse(ix, 64, 32, 12, 0, 0, Math.PI * 2); x.fill(); x.fillRect(ix - 8, 40, 16, 16); x.fillRect(ix + 2, 30, 4, 12);   // U-Boot
      x.fillStyle = '#1a1a1a'; for(const dx of [-16, -4, 8]){ x.beginPath(); x.arc(ix + dx, 64, 3.5, 0, Math.PI * 2); x.fill(); } }
    x.fillStyle = Z.art === 'uboot' ? '#1a1a1a' : '#ffffff'; x.font = 'bold 50px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(Z.text, hinten ? 230 : 282, 60);
  }
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, alphaTest: 0.5 }); WW_MAT.set(k, m); return m;
}
const WW_PFOSTEN = new THREE.CylinderGeometry(0.07, 0.08, WW_H, 8); GETEILT.add(WW_PFOSTEN);
function wegweiserBauen(px, pz){
  const g = new THREE.Group(), p = new THREE.Mesh(WW_PFOSTEN, SCHILD_RAHMEN); p.position.y = WW_H / 2; p.castShadow = true; g.add(p);
  const Z = bauZelle ? wegweiserZiele(bauZelle[0], bauZelle[1]) : {};
  let k = 0;
  for(const W of WW_ZIELE){
    const ziel = Z[W.art]; if(!ziel) continue;
    const t = new THREE.Group(); t.position.y = WW_H - 0.3 - k * 0.5; t.rotation.y = Math.atan2(-(ziel.z - pz), ziel.x - px); g.add(t); k++;
    for(const hinten of [false, true]){ const f = new THREE.Mesh(SCHILD_EBENE, wwMat(W, hinten)); f.scale.set(2.0, 0.44, 1); f.position.set(1.08, 0, hinten ? -0.015 : 0.015); if(hinten) f.rotation.y = Math.PI; t.add(f); }
  }
  return g;
}
function inselLaternen(cx, cz){
  const key = cx + ',' + cz;
  if(_laternenCache.has(key)) return _laternenCache.get(key);
  const d = (islandBuildings(cx, cz), dorfVon(cx, cz)), list = islandBuildings(cx, cz) || [], out = [];
  if(d){
    for(const s of d.strassen){
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az); if(len < 10 || s.pp) continue;   // keine Laternen an der Parkplatz-Zufahrt
      const ux = (s.bx - s.ax) / len, uz = (s.bz - s.az) / len, ab = d.beton ? LATERNE.abstStadt : LATERNE.abst;
      let seite = 1;
      for(let t0 = ab / 2; t0 < len - 4; t0 += ab, seite = -seite){
        const q = s.b / 2 + 1.2, an = (t) => [s.ax + ux * t - uz * q * seite, s.az + uz * t + ux * q * seite];
        const quer = (x, z) => d.strassen.find(o => o !== s && abstandStrecke(x, z, o) < o.b / 2 + 0.5);
        let [x, z] = an(t0), qs = quer(x, z);
        // an der Parkplatz-Zufahrt nicht weglassen, sondern daneben (Live-Wunsch 31.12.2026: "ggf. die Laterne versetzen")
        if(qs && qs.pp) for(let k = 1; k <= 10; k++) for(const v of [1, -1]){ if(!qs) break; const t = t0 + v * 1.5 * k; if(t < 2 || t > len - 2) continue;
          const [x2, z2] = an(t); if(!quer(x2, z2)){ x = x2; z = z2; qs = null; } }
        if(qs) continue;                                                                          // nicht auf eine Querstrasse
        if(Math.abs(x) < 26) continue;                                                            // nicht an die Bahn
        if(list.some(b => b.type !== 'hill' && Math.abs(b.x - x) < (b.hw || 8) + 0.6 && Math.abs(b.z - z) < (b.hw || 8) + 0.6)) continue;
        if(d.platz && Math.hypot(x - d.platz.x, z - d.platz.z) < d.platz.r + 0.5) continue;
        if(aufSandLokal(d, x, z, 0.8)) continue;                                                  // nicht auf Sandweg oder Rampe
        if(FS.aufGleis){ const iI = islandInfo(cx, cz); if(iI && FS.aufGleis(iI.wx + x, iI.wz + z, 1)) continue; }
        out.push({ x, z, dreh: Math.atan2(uz * seite, -ux * seite) });                         // Ausleger zur Fahrbahn (Stadt)
      }
    }
  }
  _laternenCache.set(key, out);
  return out;
}
function laternenBauen(g, cx, cz){
  const l = inselLaternen(cx, cz); if(!l.length) return;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), ach = new THREE.Vector3(0, 1, 0), eins = new THREE.Vector3(1, 1, 1);
  const d = dorfVon(cx, cz);
  if(d && d.beton){
    const im = new THREE.InstancedMesh(stadtLaterne(), dorfMat, l.length);
    l.forEach((p, i) => { m.compose(new THREE.Vector3(p.x, ISLAND_Y, p.z), q.setFromAxisAngle(ach, p.dreh), eins); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = true; g.add(im);
    return;
  }
  laterneLaden();
  if(!laterneTeile) return;
  for(const t of laterneTeile){
    const im = new THREE.InstancedMesh(t.geo, t.mat, l.length);
    l.forEach((p, i) => { m.makeTranslation(p.x, ISLAND_Y, p.z); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = true;
    g.add(im);
  }
}
function trifftLaterne(x, y, z){
  const ay = y - ISLAND_Y; if(ay > LATERNE.hStadt + 0.3 || ay < -1) return false;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const lx = x - info.wx, lz = z - info.wz;
    if(lx * lx + lz * lz > info.radius * info.radius) continue;
    for(const p of inselLaternen(pcx + dx, pcz + dz)) if(Math.abs(lx - p.x) < 1 && Math.abs(lz - p.z) < 1 && Math.hypot(lx - p.x, lz - p.z) < LATERNE.r + 0.2) return true;
  }
  return false;
}

// ---- 5d. Flughafen komplett: Rakete als 7. Platz am Vorfeld, Lichter an der Bahn (Wunsch 03.11.2026) ------------------------
// "Nimm lieber die Rakete erstmal weg, lieber einen kompletten Flughafen, vielleicht inkl. Lichtern entlang des Runways. Die Rakete
// koennen wir auf dem Parkplatz platzieren, wenn Platz ist – nach dem A380, also 7. Parkplatz."
// Rakete: rocketLocal der Engine gibt fuer die Archipel-Inseln den Platz vor dem A380 zurueck (in der Vorfeld-Reihe, PARK_LUFT Abstand),
// wenn er auf die Insel passt; Startrampe, Start, Grenzen und Radar der Engine gelten dort wie bisher. Keine Rakete mehr auf der Wiese.
const rocketLocalVorher = rocketLocal;
rocketLocal = function(cx, cz){
  const e = locale === 'earth' && A.inselAn(cx, cz);
  if(!e) return rocketLocalVorher.apply(this, arguments);
  const key = cx + ',' + cz;
  if(_rockCache.has(key)) return _rockCache.get(key);
  let r = null;
  const pk = parkLocal(cx, cz), info = islandInfo(cx, cz);
  if(pk && info && typeof PARK_REIHE !== 'undefined'){
    const u = []; let a = 0;
    for(const [, w] of PARK_REIHE){ u.push(a + w / 2); a += w + PARK_LUFT; }
    const mitte = (u[2] + PARK_REIHE[2][1] / 2 + u[3] - PARK_REIHE[3][1] / 2) / 2;          // wie parkSlots
    const ur = -(PARK_LUFT + PAD_R + 1), x = pk.cx, z = pk.side * (ur - mitte);               // vor dem A380 (u = 0 ist seine Kante)
    if(Math.hypot(Math.abs(x) + PAD_R, Math.abs(z) + PAD_R) < info.radius * 0.88) r = { x, z };
  }
  _rockCache.set(key, r);
  return r;
};
// Bahnbefeuerung: Randlichter alle 15 m (gelblich weiss), Schwellen an beiden Enden (gruen), Anflugbalken hinter den Enden (weiss),
// solange sie auf der Insel liegen. Unbeleuchtete Materialien (MeshBasic): sie leuchten auch nachts. Keine Grenze (flach und klein).
const LICHT = { rand: new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), schwelle: new THREE.MeshBasicMaterial({ color: 0x5cff7a }),
  anflug: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
const LICHT_GEO = new THREE.BoxGeometry(0.4, 0.35, 0.4); GETEILT.add(LICHT_GEO);
function bahnLichter(g, cx, cz){
  const info = islandInfo(cx, cz); if(!info) return;
  const R = info.radius, rw = Math.min(260, R * 1.4), y = ISLAND_Y + 0.18, je = { rand: [], schwelle: [], anflug: [] };
  for(let z = -rw / 2; z <= rw / 2 + 0.1; z += 15) for(const x of [-12.8, 12.8]) je.rand.push([x, z]);
  for(const s of [-1, 1]){
    for(let i = 0; i < 8; i++) je.schwelle.push([-10.5 + i * 3, s * (rw / 2 + 0.6)]);
    for(let d = 12; d <= 60; d += 12){ const z = s * (rw / 2 + d); if(Math.abs(z) > R * 0.95) break;
      for(let i = -2; i <= 2; i++) je.anflug.push([i * 2, z]); }
  }
  const m = new THREE.Matrix4();
  for(const art in je){
    const l = je[art]; if(!l.length) continue;
    const im = new THREE.InstancedMesh(LICHT_GEO, LICHT[art], l.length);
    l.forEach(([x, z], i) => { m.makeTranslation(x, y, z); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
    g.add(im);
  }
}

// ---- 5e. Seen und Oasen (Teil 3d, 03.11.2026) ---------------------------------------------------------------------------------
// Auf 5 Inseln ein See (Steckbrief see: true), auf den Wuesteninseln als Oase mit Palmen ringsum. Radius 22..30 m, bis ~1 m tief:
// man watet hinein (evaFootY folgt dem Grund, Wasserringe statt Staub), die Canadair tankt im Tiefflug (ueberSee der Engine).
// Bau: ein Loch in der Wiese (Dreiecke mit einer Ecke im See fallen weg), darueber ein Uferring in der Bodenfarbe, der den zackigen
// Lochrand deckt, darunter das Seebett (Mulde) und die Wasserflaeche knapp unter der Wiese.
// Schwimmen wie im Geheimland (Wunsch 03.11.2026: "Schwimmen im See wie bei Joshi auch. Auch Flora und Fauna koennte uebernommen
// werden"): der See ist jetzt in der Mitte ~2,7 m tief. Am Ufer ein Flachwasser zum Waten (SEE_WAT m breit, bis ~0,8 m tief), dann
// steil bis zur Kante, zur Mitte gemaechlich (Profil wie wueste.js im Geheimland). Ab SEE_SCHWIMM m Wassertiefe schwimmt die Figur
// (fgr.js: schwimmStart ueber evaEnterDinghy), bei hoechstens SEE_STEH steht sie wieder auf (Abstand dazwischen: kein Flattern).
// Solange sie im See schwimmt (und nur dann, seeAktiv), gelten fuer Punkte im See: seaYAt = Seespiegel, seabedY = Seegrund,
// isOpenWater = tiefer Teil, evaSolid = nicht im tiefen Teil. So bleibt sie im See (das Flachwasser rundum ist "Land"), und Boote,
// Schiffe und Feuerwehrboot sehen den See nie als offenes Wasser.
// Unter der Insel liegen das Meeresgitter (-1 m) und der Meeresboden (-1,2 m) der Engine; im See werden beide ausgeblendet
// (seeMaske: Shader verwirft Fragmente in den naechsten Seekreisen), sonst laege eine Flaeche mitten im tiefen Wasser.
// Der Sand der Insel (Scheibe knapp unter der Wiese) bekommt dasselbe Loch wie die Wiese (sonst deckte er Wasser und Grund).
const SEE_TIEF = 2.8, SEE_WASSER = -0.12, SEE_UFER = 24;      // m Grund in der Mitte (unter ISLAND_Y) · Wasser unter ISLAND_Y · Uferring
const SEE_WAT = 5, SEE_WAT_TIEF = 0.9, SEE_KANTE = 10, SEE_KANTE_TIEF = 2.3;   // m vom Ufer: Flachwasser, Kante (Grundtiefe dort)
const SEE_STEH = 1.0, SEE_SCHWIMM = 1.2;                       // m Wassertiefe: bis hier steht er · ab hier schwimmt er
const SEE_Y = ISLAND_Y + SEE_WASSER;                           // Seespiegel
const seeWeich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// Grundtiefe unter ISLAND_Y - 0,02 bei d m vom Ufer (d <= 0: Ufer)
function seeProfil(d, r){
  if(d <= 0) return 0;
  if(d <= SEE_WAT) return SEE_WAT_TIEF * d / SEE_WAT;
  if(d <= SEE_KANTE) return SEE_WAT_TIEF + (SEE_KANTE_TIEF - SEE_WAT_TIEF) * seeWeich((d - SEE_WAT) / (SEE_KANTE - SEE_WAT));
  return SEE_KANTE_TIEF + (SEE_TIEF - SEE_KANTE_TIEF) * seeWeich((d - SEE_KANTE) / Math.max(1, r - SEE_KANTE));
}
const seeGrundLokal = (d, r) => ISLAND_Y - 0.02 - seeProfil(d, r);
const _seeCache = new Map();
function seeVon(cx, cz){ islandBuildings(cx, cz); return _seeCache.get(cx + ',' + cz) || null; }
function seeAnlegen(cx, cz, e, list){
  const key = cx + ',' + cz; _seeCache.set(key, null);
  if(!e.see || e.stadt) return;
  const info = islandInfo(cx, cz), R = info.radius, pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz);
  const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
  const r = 22 + cellRnd(cx, cz, 5901) * 8, rand = r + SEE_UFER + 2, a0 = cellRnd(cx, cz, 5900) * Math.PI * 2;
  for(const f of [0.5, 0.6, 0.42]) for(let k = 0; k < 24; k++){
    const a = a0 + k * Math.PI / 12, x = Math.cos(a) * R * f, z = Math.sin(a) * R * f;
    if(Math.abs(x) - rand < 30 || Math.hypot(x, z) + rand > R * 0.92) continue;
    if(pk && inParkLocal(pk, x, z, rand)) continue;
    if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + rand + 4) continue;
    const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW)); if(Math.abs(dw) < 0.35) continue;
    if(aufStrasse(cx, cz, x, z, rand)) continue;
    if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, rand)) continue;
    if(list.some(b => b.type === 'hill' ? Math.hypot(b.x - x, b.z - z) < 30 + b.r1 * 50 + rand
      : Math.abs(b.x - x) < (b.hwS || b.hw || 8) + rand && Math.abs(b.z - z) < (b.hwS || b.hw || 8) + rand)) continue;
    _seeCache.set(key, { x, z, r, oase: e.stil === 'wueste' });
    return;
  }
}
// See an einer Weltstelle: { see, info, lx, lz, d } oder null
function seeBei(x, z){
  if(locale !== 'earth') return null;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const s = seeVon(pcx + dx, pcz + dz); if(!s) continue;
    const lx = x - info.wx - s.x, lz = z - info.wz - s.z, d = Math.hypot(lx, lz);
    if(d < s.r) return { see: s, info, d };
  }
  return null;
}
const seeGrundY = (h) => seeGrundLokal(h.see.r - h.d, h.see.r);
const seeWasserTiefe = (h) => SEE_Y - seeGrundY(h);
FS.seeBei = seeBei;
// Engine-Haken: Canadair tankt ueber dem See (updateScoop/updateScoopHint fragen ueberSee)
ueberSee = function(x, z){ const h = seeBei(x, z); return !!(h && h.d < h.see.r - 2); };
// Waten: der Fuss steht auf dem Seegrund
const evaFootYVorher = evaFootY;
evaFootY = function(x, z){ const h = seeBei(x, z); return h ? seeGrundY(h) : evaFootYVorher.apply(this, arguments); };
// Wasserringe statt Staub, sobald der Fuss unter der Wasserflaeche ist
if(typeof untergrundAt === 'function'){
  const untergrundVorher = untergrundAt;
  untergrundAt = function(x, z, y){ const h = seeBei(x, z); if(h && seeGrundY(h) < ISLAND_Y + SEE_WASSER - 0.05) return 'wasser'; return untergrundVorher.apply(this, arguments); };
}
// Sandwege (5c): Untergrund Sand (Staub, rutschiges Fahren in auto.js); Rampen: der Boden steigt bis zur Kante an
if(typeof untergrundAt === 'function'){
  const untergrundOhneSand = untergrundAt;
  untergrundAt = function(x, z, y){ const a = untergrundOhneSand.apply(this, arguments); return a === 'erde' && aufSand(x, z) ? 'sand' : a; };
}
const evaFootYOhneRampe = evaFootY;
evaFootY = function(x, z){ const y = evaFootYOhneRampe.apply(this, arguments), h = schanzeBei(x, z); if(h) return y + h.S.H * h.t + (h.S.kipp ? h.q * Math.tan(h.S.kipp) * h.t : 0);
  const o = dorfHier(x, z); return o && ((o.d.steil && o.d.steil.length) || (o.d.buckel && o.d.buckel.length)) ? y + zusatzLokal(o.d, o.lx, o.lz) : y; };   // Steilkurven, Buckel
const evaFootYOhneFuji = evaFootY;
evaFootY = function(x, z){ const y = evaFootYOhneFuji.apply(this, arguments), f = fujiHoehe(x, z); return f !== null && f > y ? f : y; };   // Fuji-Hang (2.)
const evaFootYOhnePark = evaFootY;
evaFootY = function(x, z){ const y = evaFootYOhnePark.apply(this, arguments), f = gzParkHoehe(x, z); return f !== null && f > y ? f : y; };   // Funpark-Kaesten
const evaFootYOhneRiese = evaFootY;
evaFootY = function(x, z){ const y = evaFootYOhneRiese.apply(this, arguments); if(!(FS.skateRechnet || FS.fussRechnet) || FS.riesenAus) return y; const f = riesenHoehe(x, z); return f !== null && f > y ? f : y; };   // Godzilla (8.)
// ---- Schwimmen im See (fgr.js: FS.schwimm, schwimmStart ueber evaEnterDinghy, schwimmUpdate) ------------------------------------
// seeStartet: waehrend dieser Datei evaEnterDinghy ruft · seeSchwimmt: der See, in dem die Figur gerade schwimmt (sonst null)
let seeStartet = false, seeSchwimmt = null;
const seeAktiv = () => seeStartet || !!(seeSchwimmt && FS.schwimm && FS.schwimm.aktiv && eva && !eva.boat && locale === 'earth');
const seeTiefBei = (x, z) => { const h = seeBei(x, z); return h && seeWasserTiefe(h) > SEE_STEH ? h : null; };
if(typeof seaYAt === 'function'){
  const seaYAtVorher = seaYAt;
  seaYAt = function(x, z){ if(seeAktiv() && seeBei(x, z)) return SEE_Y; return seaYAtVorher.apply(this, arguments); };
}
if(typeof seabedY === 'function'){
  const seabedYVorher = seabedY;
  seabedY = function(x, z, islands){ if(!islands && seeAktiv()){ const h = seeBei(x, z); if(h) return seeGrundY(h); } return seabedYVorher.apply(this, arguments); };
}
if(typeof isOpenWater === 'function'){
  const isOpenWaterVorher = isOpenWater;
  isOpenWater = function(x, z){ if(seeAktiv() && seeTiefBei(x, z)) return true; return isOpenWaterVorher.apply(this, arguments); };
}
if(typeof evaSolid === 'function'){
  const evaSolidVorher = evaSolid;
  evaSolid = function(x, z){ if(seeAktiv() && seeTiefBei(x, z)) return false; return evaSolidVorher.apply(this, arguments); };
}
// Nach jedem Schritt zu Fuss: steht (oder faellt) die Figur im tiefen Teil eines Sees, schwimmt sie los (mit Schwung: Eintauchen).
// Aussteigen macht fgr.js selbst: evaSolid meldet das Flachwasser als Land, dort steht er auf (evaFootY = Seegrund).
function seeSchwimmPruefen(){
  const sw = FS.schwimm;
  if(!eva || !sw || eva.boat || eva.rover || eva.jet || locale !== 'earth' || (FS.sprung && FS.sprung.aktiv)){ seeSchwimmt = null; return; }
  if(sw.aktiv) return;
  seeSchwimmt = null;
  if(FS.surfen && FS.surfen.modus !== 'aus') return;                           // mit dem Surfbrett: kein Paddeln im See (surfen.js)
  const p = eva.group.position, h = seeBei(p.x, p.z);
  if(!h || seeWasserTiefe(h) < SEE_SCHWIMM || p.y > SEE_Y + 0.05 || typeof evaEnterDinghy !== 'function') return;
  seeStartet = true;
  try { evaEnterDinghy(p.x, p.z); } finally { seeStartet = false; }
  if(sw.aktiv) seeSchwimmt = h.see;
}
if(typeof updateEva === 'function'){
  const updateEvaSee = updateEva;
  updateEva = function(){ const r = updateEvaSee.apply(this, arguments);
    try { seeSchwimmPruefen(); } catch(e){ console.warn('See schwimmen:', e); }
    return r; };
}
const seeMat = { wasser: new THREE.MeshLambertMaterial({ color: 0x3d86a8, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }),
  bett: new THREE.MeshLambertMaterial({ color: 0x6d6448 }), oase: new THREE.MeshLambertMaterial({ color: 0x8a7a50 }),
  rand: new THREE.MeshLambertMaterial({ color: 0xcdbb8a }) };
function seeBauen(g, cx, cz, info){
  const s = seeVon(cx, cz); if(!s) return;
  // 1. Loch in die Wiese und in die Sandscheibe darunter: Dreiecke mit einer Ecke naeher als r + 2 am See weglassen (beide liegen
  // in x-y, Welt-z = -y)
  const gras = g.children.find(o => o.isMesh && (o.material === grassMat || o.material === wuesteMat));
  const sand = typeof sandMat !== 'undefined' ? g.children.find(o => o.isMesh && o.material === sandMat) : null;
  for(const m of [gras, sand]){
    if(!m || !m.geometry.index) continue;
    const p = m.geometry.attributes.position, idx = m.geometry.index.array, neu = [], gr = (s.r + 2) ** 2;
    const nah = (i) => { const dx = p.getX(i) - s.x, dz = -p.getY(i) - s.z; return dx * dx + dz * dz < gr; };
    for(let i = 0; i < idx.length; i += 3) if(!nah(idx[i]) && !nah(idx[i + 1]) && !nah(idx[i + 2])) neu.push(idx[i], idx[i + 1], idx[i + 2]);
    m.geometry.setIndex(neu);
  }
  const flach = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(s.x, y, s.z); m.receiveShadow = true; g.add(m); return m; };
  // 2. Uferring in der Bodenfarbe (Meter-UVs wie die Wiese), schmaler Sandrand am Wasser
  const ufer = new THREE.RingGeometry(s.r, s.r + SEE_UFER, 48, 3), uv = ufer.attributes.uv, up = ufer.attributes.position;
  for(let i = 0; i < uv.count; i++) uv.setXY(i, (up.getX(i) + s.x + info.wx) / GRASS_TILE_M, (up.getY(i) - s.z + info.wz) / GRASS_TILE_M);
  flach(ufer, gras ? gras.material : grassMat, ISLAND_Y + 0.012);
  flach(new THREE.RingGeometry(s.r - 1.5, s.r + 2.5, 48, 1), seeMat.rand, ISLAND_Y + 0.016);
  // 3. Seebett (Profil seeProfil, Ringe alle ~1,3 m) und Wasser (beidseitig: getaucht sieht man die Oberflaeche von unten)
  const bett = new THREE.RingGeometry(0, s.r + 3, 40, 22), bp = bett.attributes.position;
  for(let i = 0; i < bp.count; i++){ const d = Math.hypot(bp.getX(i), bp.getY(i)); bp.setZ(i, seeGrundLokal(s.r - d, s.r) - ISLAND_Y); }
  bett.computeVertexNormals();
  flach(bett, s.oase ? seeMat.oase : seeMat.bett, ISLAND_Y);
  flach(new THREE.RingGeometry(0, s.r + 0.5, 40, 4), seeMat.wasser, SEE_Y).renderOrder = 2;
  seeFloraBauen(g, cx, cz, s);
}

// ---- 5h. Flora und Fauna am See (Wunsch 03.11.2026, nach dem Geheimland) ----------------------------------------------------------
// Das Geheimland hat in seiner Oase Palmen am Ufer, am Grund Seegras und Pflanzen, im Wasser Forellen. Hier je See, guenstig und
// selbst gebaut (Vertexfarben wie die Baeume, je Art eine InstancedMesh je See): am Ufer Schilf mit Rohrkolben (Oase: Papyrus), Steine,
// auf dem Wasser Seerosen mit Blueten (Oase: rosa Lotus) und ein paar Froesche darauf, am Grund Seegras (nur im Tiefen, mindestens
// 0,4 m unter der Oberflaeche). Tiere: Forellen (Vorlage der Engine wie im Geheimland, strandGLB), ein Schwarm kleiner Fische und
// Libellen ueber dem Schilf – animiert nur in der Naehe (SEE_ANIM). Alles deterministisch aus der Kachelzelle (Salt 5910).
const SEE_ANIM = 260, SEE_FORELLEN = 3, SEE_SCHWARM = 14, SEE_LIBELLEN = 5;
const seeFloraMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const seeFloraGeo = {};
function seeGeo(art){
  if(seeFloraGeo[art]) return seeFloraGeo[art];
  const t = [];
  if(art === 'schilf' || art === 'papyrus'){
    const pap = art === 'papyrus';
    const n = pap ? 3 : 5;
    for(let i = 0; i < n; i++){
      const a = i / n * Math.PI * 2 + 0.3, h = (pap ? 2.2 : 1.6) + (i % 3) * 0.25, k = pap ? 0.08 : 0.16;
      t.push({ geo: new THREE.ConeGeometry(pap ? 0.035 : 0.045, h, 3, 1, true), farbe: i % 2 ? 0x5f8a3a : 0x6f9a44,
        pos: [Math.cos(a) * 0.12 + Math.sin(a) * k * h / 2, h / 2, Math.sin(a) * 0.12], rot: [0, 0, -k * Math.cos(a)] });
      if(pap) t.push({ geo: new THREE.ConeGeometry(0.32, 0.3, 6, 1, true), farbe: 0x7aa64a, pos: [Math.cos(a) * 0.12 + Math.sin(a) * k * h, h + 0.05, Math.sin(a) * 0.12], rot: [Math.PI, 0, 0] });
    }
    if(!pap) for(const [x, z, h] of [[0.05, 0.02, 1.35], [-0.08, -0.06, 1.15]]){
      t.push({ geo: new THREE.CylinderGeometry(0.05, 0.05, 0.3, 4, 1, true), farbe: 0x6b4426, pos: [x, h, z] });
      t.push({ geo: new THREE.CylinderGeometry(0.012, 0.012, h, 3, 1, true), farbe: 0x7a9a4a, pos: [x, h / 2, z] });
    }
  } else if(art === 'blatt'){
    t.push({ geo: new THREE.CircleGeometry(0.45, 7, 0.35, Math.PI * 2 - 0.7), farbe: 0x3f7a34, pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0] });
  } else if(art === 'rose' || art === 'lotus'){
    const lo = art === 'lotus';
    t.push({ geo: new THREE.ConeGeometry(0.17, 0.12, 6, 1, true), farbe: lo ? 0xe58fb4 : 0xf4f1ea, pos: [0, 0.07, 0], rot: [Math.PI, 0, 0] });
    t.push({ geo: new THREE.ConeGeometry(0.1, 0.13, 5, 1, true), farbe: lo ? 0xf2b6cf : 0xf9e3ec, pos: [0, 0.1, 0], rot: [Math.PI, 0.3, 0] });
    t.push({ geo: new THREE.OctahedronGeometry(0.035, 0), farbe: 0xf2c53a, pos: [0, 0.1, 0] });
  } else if(art === 'frosch'){
    t.push({ geo: new THREE.SphereGeometry(0.07, 5, 3), farbe: 0x5a9a3a, pos: [0, 0.05, 0], scale: [1, 0.7, 1.3] });
    for(const x of [-0.035, 0.035]) t.push({ geo: new THREE.OctahedronGeometry(0.022, 0), farbe: 0x2a3a1a, pos: [x, 0.1, -0.06] });
    for(const x of [-0.06, 0.06]) t.push({ geo: new THREE.BoxGeometry(0.03, 0.025, 0.1), farbe: 0x4f8a32, pos: [x, 0.02, 0.04] });
  } else if(art === 'seegras'){
    for(let i = 0; i < 4; i++){ const a = i * 1.7, h = 0.7 + (i % 3) * 0.25;
      t.push({ geo: new THREE.ConeGeometry(0.05, h, 3, 1, true), farbe: i % 2 ? 0x2f6a3a : 0x3f7f3a, pos: [Math.cos(a) * 0.1, h / 2, Math.sin(a) * 0.1], rot: [0.15 * Math.sin(a), 0, 0.15 * Math.cos(a)] }); }
  } else if(art === 'stein'){
    t.push({ geo: new THREE.IcosahedronGeometry(0.5, 0), farbe: 0x8a8578, pos: [0, 0.15, 0], scale: [1.2, 0.6, 1] });
  } else if(art === 'fisch'){                                    // Nase nach -z
    t.push({ geo: new THREE.OctahedronGeometry(0.05, 0), farbe: 0x9aa4a8, pos: [0, 0, 0], scale: [0.6, 1, 2.4] });
    t.push({ geo: new THREE.ConeGeometry(0.04, 0.07, 3), farbe: 0x7a8488, pos: [0, 0, 0.13], rot: [-Math.PI / 2, 0, 0] });
  } else if(art === 'libelle'){                                  // Nase nach -z
    t.push({ geo: new THREE.BoxGeometry(0.025, 0.025, 0.14), farbe: 0x2a7ab8, pos: [0, 0, 0] });
    for(const z of [-0.025, 0.015]) t.push({ geo: new THREE.PlaneGeometry(0.2, 0.035), farbe: 0xd8eef8, pos: [0, 0.015, z], rot: [-Math.PI / 2, 0, 0] });
  }
  return (seeFloraGeo[art] = bunt(t));
}
const seeDreiecke = (art) => seeGeo(art).attributes.position.count / 3;
const _sm = new THREE.Matrix4(), _sq = new THREE.Quaternion(), _se = new THREE.Euler(), _sv = new THREE.Vector3(), _ss = new THREE.Vector3();
const seeMatrix = (x, y, z, dreh, k, kippX) => _sm.compose(_sv.set(x, y, z), _sq.setFromEuler(_se.set(kippX || 0, dreh, 0, 'YXZ')), _ss.set(k, k, k));
function seeInst(g, art, liste, schatten){
  if(!liste.length) return null;
  const im = new THREE.InstancedMesh(seeGeo(art), seeFloraMat, liste.length);
  liste.forEach((p, i) => im.setMatrixAt(i, seeMatrix(p[0], p[1], p[2], p[3], p[4], p[5])));
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.castShadow = !!schatten; im.userData.seeArt = art;
  g.add(im); return im;
}
const seeLeben = [];                                      // { g, key, s, info, schwarm, libellen, forellen, t, ... } je gebautem See
function seeFloraBauen(g, cx, cz, s){
  let sk = Math.floor(cellRnd(cx, cz, 5910) * 2147483646) + 1;
  const rnd = () => (sk = (sk * 16807) % 2147483647) / 2147483647;
  const ort = (rr, a) => [s.x + Math.cos(a) * rr, s.z + Math.sin(a) * rr];
  const grund = (rr) => seeGrundLokal(s.r - rr, s.r);
  // Schilf/Papyrus in Gruppen am Ufer (vom Ufer bis gut 2 m ins Flachwasser), dazwischen frei
  const schilf = [], gruppen = s.oase ? 5 : 7, je = s.oase ? 4 : 4;
  for(let k = 0; k < gruppen; k++){
    const a0 = (k + rnd() * 0.6) / gruppen * Math.PI * 2;
    for(let i = 0; i < je; i++){
      const a = a0 + (rnd() - 0.5) * 0.22, rr = s.r - 2.4 + rnd() * 3.2, [x, z] = ort(rr, a);
      schilf.push([x, Math.max(grund(rr), ISLAND_Y - 0.02) - 0.03, z, rnd() * 6.3, 0.8 + rnd() * 0.5]);
    }
  }
  seeInst(g, s.oase ? 'papyrus' : 'schilf', schilf, true);
  // Steine am Ufer, halb im Wasser
  const steine = [];
  for(let i = 0; i < 8; i++){ const a = rnd() * Math.PI * 2, rr = s.r - 1.5 + rnd() * 3, [x, z] = ort(rr, a);
    steine.push([x, Math.max(grund(rr), ISLAND_Y - 0.02) - 0.12, z, rnd() * 6.3, 0.5 + rnd() * 0.7]); }
  seeInst(g, 'stein', steine, true);
  // Seerosen: Blaetter auf dem Wasser in lockeren Gruppen (vom Flachwasser bis halb zur Mitte), jede dritte mit Bluete, Froesche
  const blatt = [], bluete = [], frosch = [], nB = s.oase ? 16 : 28;
  for(let i = 0; i < nB; i++){
    const a = (Math.floor(i / 4) / Math.ceil(nB / 4) + rnd() * 0.08) * Math.PI * 2 + (rnd() - 0.5) * 0.3;
    const rr = s.r - 3 - rnd() * Math.max(2, s.r * 0.45), [x, z] = ort(rr, a), k = 0.7 + rnd() * 0.6;
    blatt.push([x, SEE_Y + 0.012, z, rnd() * 6.3, k]);
    if(i % 3 === 0) bluete.push([x + 0.1 * k, SEE_Y + 0.02, z - 0.08 * k, rnd() * 6.3, 0.8 + rnd() * 0.4]);
    else if(frosch.length < 3 && i % 5 === 2) frosch.push([x, SEE_Y + 0.02, z, rnd() * 6.3, 0.9 + rnd() * 0.3]);
  }
  seeInst(g, 'blatt', blatt, false); seeInst(g, s.oase ? 'lotus' : 'rose', bluete, false); seeInst(g, 'frosch', frosch, false);
  // Seegras am Grund, nur wo es tiefer als 1,6 m ist; so klein, dass es 0,4 m unter der Oberflaeche endet
  const gras = [];
  for(let i = 0, n = 0; i < 200 && n < 18; i++){
    const a = rnd() * Math.PI * 2, rr = rnd() * (s.r - SEE_WAT - 1), t = SEE_Y - grund(rr); if(t < 1.6) continue;
    const [x, z] = ort(rr, a); gras.push([x, grund(rr) - 0.05, z, rnd() * 6.3, Math.min(1 + rnd() * 0.6, (t - 0.4) / 1.25)]); n++;
  }
  seeInst(g, 'seegras', gras, false);
  // bewegte Tiere: Schwarm und Libellen (Matrizen je Bild), Forellen kommen, sobald die Vorlage der Engine geladen ist
  const schwarm = seeInst(g, 'fisch', Array.from({ length: SEE_SCHWARM }, () => [s.x, SEE_Y - 1, s.z, 0, 1]), false);
  const libellen = seeInst(g, 'libelle', Array.from({ length: SEE_LIBELLEN }, () => [s.x, SEE_Y + 1, s.z, 0, 1]), false);
  const L = { g, s, cx, cz, info: islandInfo(cx, cz), key: cx + ',' + cz, schwarm, libellen, forellen: null, t: rnd() * 100,
    fisch: Array.from({ length: SEE_SCHWARM }, () => ({ dx: (rnd() - 0.5) * 1.6, dy: (rnd() - 0.5) * 0.4, dz: (rnd() - 0.5) * 1.6, ph: rnd() * 6.3 })),
    lib: Array.from({ length: SEE_LIBELLEN }, () => { const q = schilf[Math.floor(rnd() * schilf.length)]; return { x: q[0], z: q[2], ph: rnd() * 6.3, w: 0.6 + rnd() * 0.5, r: 1 + rnd() * 1.5 }; }),
    schwarmA: rnd() * 6.3, schwarmR: Math.max(4, (s.r - SEE_KANTE) * (0.5 + rnd() * 0.3)), rnd };
  seeLeben.push(L);
}
// Forellen wie im Geheimland (wueste.js tiereBauen): Kreise im tiefen Teil, 1..2 m tief, mindestens 0,5 m ueber dem Grund
function seeForellen(L){
  if(L.forellen || typeof strandGLB !== 'function' || typeof strandleben === 'undefined') return;
  strandGLB('forelle', 'FORELLE_GLB');
  const tpl = strandleben.tpl.forelle; if(!tpl) return;
  L.forellen = [];
  for(let i = 0; i < SEE_FORELLEN; i++){
    const o = cloneSkinned(tpl), mx = new THREE.AnimationMixer(o), c = strandClip(tpl, 'Trout_Swim');
    if(c){ mx.clipAction(c).play(); mx.setTime(L.rnd() * c.duration); }
    L.g.add(o);
    L.forellen.push({ o, mx, r: 3 + L.rnd() * Math.max(1, L.s.r - SEE_KANTE - 3), a: L.rnd() * 6.3, w: (0.15 + L.rnd() * 0.12) * (L.rnd() < 0.5 ? -1 : 1), h: 0.9 + L.rnd() * 1.1 });
  }
}
function seeLebenSchritt(dt){
  if(locale !== 'earth') return;
  const cp = camera.position;
  for(let i = seeLeben.length - 1; i >= 0; i--){
    const L = seeLeben[i];
    const cur = islandCells.get(L.key);
    if(cur !== L.g){ if(cur || !L.g.parent) seeLeben.splice(i, 1); continue; }    // Insel abgebaut oder neu gebaut
    const wx = L.info.wx + L.s.x, wz = L.info.wz + L.s.z;
    if(Math.hypot(wx - cp.x, wz - cp.z) > SEE_ANIM) continue;
    seeForellen(L);
    L.t += dt; const s = L.s, t = L.t;
    // Schwarm: zieht im tiefen Teil im Kreis, die Fische schlaengeln um seine Mitte
    L.schwarmA += dt * 0.5 / L.schwarmR;
    const sx = s.x + Math.cos(L.schwarmA) * L.schwarmR, sz = s.z + Math.sin(L.schwarmA) * L.schwarmR, kurs = Math.atan2(Math.sin(L.schwarmA), -Math.cos(L.schwarmA));
    L.fisch.forEach((f, k) => {
      const x = sx + f.dx + Math.sin(t * 1.3 + f.ph) * 0.25, z = sz + f.dz + Math.cos(t * 1.1 + f.ph) * 0.25;
      L.schwarm.setMatrixAt(k, seeMatrix(x, SEE_Y - 0.8 + f.dy + Math.sin(t * 0.9 + f.ph) * 0.08, z, kurs + Math.sin(t * 3 + f.ph) * 0.25, 1));
    });
    L.schwarm.instanceMatrix.needsUpdate = true;
    // Libellen: schwirren in kleinen Achten ueber dem Schilf, ab und zu stehen sie in der Luft
    L.lib.forEach((b, k) => {
      const u = t * b.w + b.ph, halt = Math.sin(u * 0.37) > 0.6 ? 0.15 : 1, a = u * halt;
      const x = b.x + Math.sin(a) * b.r, z = b.z + Math.sin(a * 2) * b.r * 0.5;
      L.libellen.setMatrixAt(k, seeMatrix(x, SEE_Y + 1.0 + Math.sin(u * 1.7) * 0.3, z, Math.atan2(-Math.cos(a) * b.r, -Math.cos(a * 2) * b.r), 1.6));
    });
    L.libellen.instanceMatrix.needsUpdate = true;
    if(L.forellen) for(const f of L.forellen){
      f.a += f.w * dt; const x = s.x + Math.cos(f.a) * f.r, z = s.z + Math.sin(f.a) * f.r, vx = -Math.sin(f.a) * Math.sign(f.w), vz = Math.cos(f.a) * Math.sign(f.w);
      f.o.position.set(x, Math.max(seeGrundLokal(s.r - f.r, s.r) + 0.5, SEE_Y - f.h) + Math.sin(t * 0.7 + f.r) * 0.12, z);
      f.o.rotation.y = Math.atan2(-vx, -vz); f.mx.update(dt);
    }
  }
}
// Meeresgitter und Meeresboden der Engine im See ausblenden: die 4 naechsten Seen um die Kamera als Kreise (x, z, r) im Shader
const SEE_KREISE = { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] };
function seeMaske(mat){
  if(!mat || mat.userData.seeMaske) return;
  mat.userData.seeMaske = true;
  const vorher = mat.onBeforeCompile, schluessel = mat.customProgramCacheKey;
  mat.onBeforeCompile = function(sh){
    if(vorher) vorher.apply(this, arguments);
    sh.uniforms.seeKreise = SEE_KREISE;
    sh.vertexShader = 'varying vec2 vSeeXZ;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vSeeXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = 'uniform vec3 seeKreise[ 4 ];\nvarying vec2 vSeeXZ;\n' + sh.fragmentShader.replace(/void main\(\)\s*\{/,
      'void main() {\n  for( int i = 0; i < 4; i ++ ){ if( seeKreise[ i ].z > 0.0 && distance( vSeeXZ, seeKreise[ i ].xy ) < seeKreise[ i ].z ) discard; }');
  };
  mat.customProgramCacheKey = function(){ return (schluessel ? schluessel.apply(this, arguments) : '') + '|seeMaske'; };
  mat.needsUpdate = true;
}
if(typeof ground !== 'undefined' && ground.material) seeMaske(ground.material);
if(typeof seabedMesh !== 'undefined' && seabedMesh.material) seeMaske(seabedMesh.material);
function seeMaskeSchritt(){
  const cp = camera.position, nah = [];
  if(locale === 'earth') for(const [key, insel] of islandCells){
    if(!insel) continue;
    const [cx, cz] = key.split(',').map(Number), s = _seeCache.get(key); if(!s) continue;
    const info = islandInfo(cx, cz); if(!info) continue;
    const x = info.wx + s.x, z = info.wz + s.z; nah.push([Math.hypot(x - cp.x, z - cp.z), x, z, s.r]);
  }
  nah.sort((a, b) => a[0] - b[0]);
  SEE_KREISE.value.forEach((v, i) => { const n = nah[i]; if(n) v.set(n[1], n[2], n[3]); else v.set(0, 0, 0); });
}

// Wolkenkratzer je Stil: asien mit "Kronen" (wie Kuala Lumpur, SFG Etappe 4), wueste sandfarben mit Nadel, europa mit Glasaufsatz
const UNIT_ZYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12); GETEILT.add(UNIT_ZYL);
const turmMat = { gold: new THREE.MeshLambertMaterial({ color: 0xc9b27a }), sand: new THREE.MeshLambertMaterial({ color: 0xd9c4a0 }),
  silber: new THREE.MeshLambertMaterial({ color: 0xc8ccd2 }), glas: new THREE.MeshLambertMaterial({ color: 0x8fb4cc }),
  nacht: new THREE.MeshLambertMaterial({ color: 0x3e5368 }), stahl: new THREE.MeshLambertMaterial({ color: 0x5c6670 }), rot: new THREE.MeshLambertMaterial({ color: 0xc03a2b }) };
const makeTowerVorher = makeTower;
makeTower = function(x, z, rnd, rnd2){
  const t = makeTowerVorher.apply(this, arguments);
  if(locale !== 'earth' || !bauStil) return t;
  const g = t.mesh, w = t.w, h = t.h, teil = (geo, mat, sx, sy, sz, y) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.y = y; g.add(m); return m; };
  if(bauStil === 'asien'){
    let y = h, r = w * 0.95;
    for(let i = 0; i < 2; i++){ teil(UNIT_ZYL, turmMat.silber, r, h * 0.05, r, y + h * 0.025); y += h * 0.05; r *= 0.7; }   // 2 Stufen (Staedte mit 480 m: Meshes sparen)
    teil(UNIT_CONE16, turmMat.silber, r * 0.5, h * 0.16, r * 0.5, y + h * 0.08);
    t.h = y + h * 0.16;
  } else if(bauStil === 'amerika'){                        // Minneapolis: dunkles Glas, Ruecksprung oben, Antenne mit roter Spitze
    if(g.children[0]) g.children[0].material = turmMat.nacht;
    teil(UNIT_BOX, turmMat.stahl, w * 0.72, h * 0.08, w * 0.72, h + h * 0.04);
    teil(UNIT_ZYL, turmMat.stahl, w * 0.05, h * 0.16, w * 0.05, h * 1.08 + h * 0.08);
    teil(UNIT_ZYL, turmMat.rot, w * 0.08, h * 0.02, w * 0.08, h * 1.25);
    t.h = h * 1.26;
  } else if(bauStil === 'wueste'){
    if(g.children[0]) g.children[0].material = turmMat.sand;
    teil(UNIT_BOX, turmMat.sand, w * 0.7, h * 0.12, w * 0.7, h + h * 0.06);
    teil(UNIT_CONE16, turmMat.gold, w * 0.12, h * 0.3, w * 0.12, h * 1.12 + h * 0.15);
    t.h = h * 1.42;
  } else {
    teil(UNIT_BOX, turmMat.glas, w * 0.82, h * 0.07, w * 0.82, h + h * 0.035);
    t.h = h * 1.07;
  }
  return t;
};

// ============================================================================================================================
// 6. Tiere je Insel (Phase 3b, 03.11.2026)
// ============================================================================================================================
// Thematisch: europa Hasen mit Babys, Eichhoernchen, Elche · asien Pandas, Shibas, Mini-Godzillas (1 m, wie SFG Etappe 6) · wueste
// Kamele, Lamas · Strand jeder Dorfinsel Meeresschildkroeten mit Babys · Seen Entchen. Modelle aus SFG und dem Geheimland
// (*_glb.js, Lizenzen dort und in der README). Jedes Tier ist ein eigener Klon (cloneSkinned) mit eigenem Mixer; es steht eine Weile
// (Stand-Clip), laeuft dann ein Stueck (Lauf-Clip) zu einem freien Ziel in der Naehe – nicht in Haeuser, Baeume, Bahn, Vorfeld oder
// den See (hitsBuilding und die Freiflaechen-Pruefung). Tiere ohne Lauf-Clip (Kamel, Hasenbaby) bleiben stehen und drehen sich nur.
// Erzeugt werden sie je Insel, sobald die Insel steht und das Modell geladen ist (tiereSchritt jedes Bild); animiert nur in der Naehe.
// Annahme: die Modelle schauen nach +z (glTF); sonst je Art "dreh" (Bogenmass) im Steckbrief TIERE.
const TIERE = {
  hase:          { glb: 'HASE_GLB', mass: 0.45, lauf: /walk/i, steh: /idle|eat|lookaround/i, v: 0.9 },
  hasenbaby:     { glb: 'HASENBABY_GLB', mass: 0.22, lauf: null, steh: /idle|lookaround|wash/i, v: 0 },
  eichhoernchen: { glb: 'EICHHOERNCHEN_GLB', mass: 0.42, lauf: /^run$/i, steh: /^idle$|lookaround/i, v: 2.0, tempo: 0.5 },
  elch:          { glb: 'ELCH_GLB', mass: 2.6, lauf: /walk/i, steh: /idle/i, v: 1.1 },
  panda:         { glb: 'PANDA_GLB', mass: 1.5, lauf: /take/i, steh: null, v: 0.55 },
  shiba:         { glb: 'SHIBA_GLB', mass: 0.75, lauf: /\|Walk$/, steh: /\|Idle$|\|SitDown$/, v: 1.2 },
  godzi:         { glb: 'GODZILLA_GLB', hoehe: 1.0, lauf: /./, steh: null, v: 0.45 },
  kamel:         { glb: 'KAMEL_GLB', mass: 3.0, lauf: null, steh: /idle/i, v: 0 },
  lama:          { glb: 'LAMA_GLB', mass: 1.6, lauf: /^walk$/i, steh: /idle|lookaround/i, v: 0.9 },
  schildkroete:  { glb: 'MEERESSCHILDKROETE_GLB', mass: 1.1, lauf: /Turtle_walk$/, steh: /Turtle_idle$|Turtle_eat$/, v: 0.22, ort: 'strand' },
  schildbaby:    { glb: 'MEERESSCHILDKROETE_BABY_GLB', mass: 0.25, lauf: /\|walk$|^walk$/, steh: /\|idle$|^idle$/, v: 0.3, ort: 'strand' },
  ente:          { glb: 'ENTCHEN_GLB', mass: 0.35, lauf: null, steh: null, v: 0.4, ort: 'see' },
};
const BESATZ = {
  europa: [['hase', 4], ['hasenbaby', 3], ['eichhoernchen', 3], ['elch', 2]],
  asien: [['panda', 3], ['shiba', 2], ['godzi', 3]],
  wueste: [['kamel', 3], ['lama', 3]],
};
const TIER_SICHT = 450, TIER_ANIM = 260, TIER_SAND_ABST = 3;                     // Abstand zu Rallywegen (m)
const tierVorlagen = {};
function tierVorlage(art){
  const T = TIERE[art], v = tierVorlagen[art];
  if(v) return v.tpl ? v : null;
  const neu = tierVorlagen[art] = { tpl: null, clips: [] };
  const daten = window[T.glb]; if(!daten || !THREE.GLTFLoader) return null;
  const bin = atob(daten.split(',')[1]), bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (g) => {
    const obj = g.scene, clips = g.animations || [];
    obj.traverse(o => { if(o.isMesh){ o.frustumCulled = false; o.castShadow = true; } });
    // in der Laufhaltung messen (Skelett: Punkte ueber die Knochen, sonst die Geometrie)
    const c = clips.find(k => T.lauf && T.lauf.test(k.name)) || clips[0], mx = new THREE.AnimationMixer(obj);
    if(c){ mx.clipAction(c).play(); mx.setTime(c.duration * 0.3); }
    obj.updateMatrixWorld(true);
    const bb = new THREE.Box3(), p = new THREE.Vector3();
    obj.traverse(m => { if(!m.isSkinnedMesh) return; const n = m.geometry.attributes.position.count;
      for(let i = 0; i < n; i += 3){ m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); bb.expandByPoint(p); } });
    if(bb.isEmpty()) bb.setFromObject(obj);
    const sz = bb.getSize(new THREE.Vector3()), mi = bb.getCenter(new THREE.Vector3());
    const k = T.hoehe ? T.hoehe / sz.y : T.mass / Math.max(sz.x, sz.z);
    obj.scale.multiplyScalar(k); obj.position.set(-mi.x * k, -bb.min.y * k, -mi.z * k);
    mx.stopAllAction(); mx.uncacheRoot(obj);
    const tpl = new THREE.Group(); tpl.add(obj); if(T.dreh) obj.rotation.y += T.dreh;
    tpl.traverse(o => { if(o.geometry) GETEILT.add(o.geometry); });          // die Klone teilen die Geometrie: beim Inselabbau behalten
    neu.tpl = tpl; neu.clips = clips;
  }, (e) => console.warn('Tier ' + art + ':', e));
  return null;
}
const tiere = [];                                         // { art, g, mx, acts, cur, insel, key, lx, lz, ziel, t, ... }
// Freie Stelle fuer ein Landtier (lokal): Insel, nicht Bahn/Vorfeld/See/Haus/Baum/Strasse
function tierFrei(cx, cz, info, x, z, ort){
  const r = Math.hypot(x, z), R = info.radius;
  if(aufSandLokal(dorfVon(cx, cz), x, z, TIER_SAND_ABST)) return false;               // nie auf Rallywegen, Rampen, Oval (Live-Wunsch 31.12.2026)
  if(ort === 'strand') return r > R * 1.01 && r < R * 1.09;
  if(r > R * 0.88 || Math.abs(x) < 40) return false;                             // nicht auf Bahn, Rollweg und Anflug (04.11.2026)
  const pk = parkLocal(cx, cz); if(pk && inParkLocal(pk, x, z, 12)) return false;
  const s = seeVon(cx, cz); if(s && Math.hypot(x - s.x, z - s.z) < s.r + 1) return false;
  if(FS.aufGleis && FS.aufGleis(info.wx + x, info.wz + z, 1)) return false;
  return !hitsBuilding(info.wx + x, ISLAND_Y + 0.6, info.wz + z, false);
}
function tierSetzen(art, key, cx, cz, info, insel, i){
  const v = tierVorlage(art); if(!v) return false;
  const T = TIERE[art], S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
  let lx = null, lz = null;
  if(T.ort === 'see'){ const s = seeVon(cx, cz); if(!s) return true; lx = s.x; lz = s.z; }
  else for(let k = 0; k < 30; k++){
    const a = cellRnd(cx, cz, 6000 + i * 37 + k * 2) * Math.PI * 2, f = cellRnd(cx, cz, 6001 + i * 37 + k * 2);
    const rr = T.ort === 'strand' ? info.radius * (1.03 + f * 0.05) : info.radius * (0.25 + f * 0.6);
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if(T.ort === 'strand'){ const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW)); if(Math.abs(dw) < 0.4) continue; }
    if(tierFrei(cx, cz, info, x, z, T.ort)){ lx = x; lz = z; break; }
  }
  if(lx === null) return true;                                                    // kein Platz: weglassen
  const g = cloneSkinned(v.tpl); g.position.set(lx, ISLAND_Y, lz); g.rotation.y = cellRnd(cx, cz, 6020 + i) * Math.PI * 2;
  insel.add(g);
  const mx = new THREE.AnimationMixer(g), t = { art, T, g, mx, acts: {}, cur: null, insel, key, cx, cz, info, lx, lz, ziel: null,
    warte: 1 + cellRnd(cx, cz, 6030 + i) * 6, see: T.ort === 'see' ? seeVon(cx, cz) : null, phase: cellRnd(cx, cz, 6040 + i) * Math.PI * 2 };
  tierClip(t, T.steh || T.lauf, true);
  if(!T.steh && t.cur) t.cur.timeScale = 0;                                       // ohne Stand-Clip: Laufhaltung, angehalten
  if(t.see) g.position.y = ISLAND_Y + SEE_WASSER;
  tiere.push(t);
  return true;
}
function tierClip(t, re, sofort){
  if(!re) return;
  const v = tierVorlagen[t.art], c = v.clips.filter(k => re.test(k.name));
  if(!c.length) return;
  const clip = c[Math.floor(Math.random() * c.length)];
  if(t.cur && t.cur.getClip() === clip) return;
  const a = t.acts[clip.name] || (t.acts[clip.name] = t.mx.clipAction(clip));
  a.reset(); a.timeScale = t.T.tempo || 1; a.play();
  if(t.cur && !sofort) t.cur.crossFadeTo(a, 0.35, false); else if(t.cur) t.cur.stop();
  if(sofort) a.time = Math.random() * clip.duration;
  t.cur = a;
}
// je Insel und Art einmal erzeugen, sobald die Vorlage da ist
function tiereErzeugen(){
  for(const [key, insel] of islandCells){
    if(!insel) continue;
    const [cx, cz] = key.split(',').map(Number), e = A.inselAn(cx, cz); if(!e || e.stadt || e.godzilla) continue;
    const info = islandInfo(cx, cz); if(!info) continue;
    const ud = insel.userData.tiere || (insel.userData.tiere = {});
    const liste = (BESATZ[e.stil] || []).concat([['schildkroete', 2], ['schildbaby', 3]], seeVon(cx, cz) ? [['ente', 4]] : []);
    let i = 0;
    for(const [art, n] of liste){
      if(ud[art]){ i += n; continue; }
      if(!tierVorlage(art)){ i += n; continue; }
      for(let k = 0; k < n; k++) tierSetzen(art, key, cx, cz, info, insel, i++);
      ud[art] = true;
    }
  }
}
let tierTakt = 0;
function tiereSchritt(dt){
  if(locale !== 'earth'){ return; }
  tierTakt -= dt; if(tierTakt <= 0){ tierTakt = 0.5; tiereErzeugen(); }
  const cp = camera.position;
  for(let i = tiere.length - 1; i >= 0; i--){
    const t = tiere[i];
    if(islandCells.get(t.key) !== t.insel){ tiere.splice(i, 1); continue; }    // Insel abgebaut
    const wx = t.info.wx + t.g.position.x, wz = t.info.wz + t.g.position.z, d = Math.hypot(wx - cp.x, wz - cp.z);
    t.g.visible = d < TIER_SICHT;
    if(d > TIER_ANIM) continue;
    if(t.see){                                                                  // Ente: langsame Kreise auf dem See
      t.phase += dt * t.T.v / Math.max(4, t.see.r * 0.6);
      const r = t.see.r * (0.35 + 0.25 * Math.sin(t.phase * 0.7 + i));
      t.g.position.set(t.see.x + Math.cos(t.phase) * r, ISLAND_Y + SEE_WASSER - 0.05 + Math.sin(t.phase * 6) * 0.02, t.see.z + Math.sin(t.phase) * r);
      t.g.rotation.y = Math.atan2(-Math.sin(t.phase), Math.cos(t.phase));
      continue;
    }
    t.mx.update(dt);
    if(!t.ziel){
      t.warte -= dt;
      if(t.warte <= 0){
        if(!t.T.lauf || !t.T.v){ t.warte = 4 + Math.random() * 6; t.g.rotation.y += (Math.random() - 0.5) * 1.2; tierClip(t, t.T.steh); continue; }
        const a = Math.random() * Math.PI * 2, s = 5 + Math.random() * 14, x = t.g.position.x + Math.cos(a) * s, z = t.g.position.z + Math.sin(a) * s;
        const px = t.g.position.x, pz = t.g.position.z, weg = [1, 0.75, 0.5, 0.25].every(f => tierFrei(t.cx, t.cz, t.info, px + (x - px) * f, pz + (z - pz) * f, t.T.ort));
        if(weg){
          t.ziel = { x, z }; tierClip(t, t.T.lauf);
        } else t.warte = 1 + Math.random() * 2;
      }
      continue;
    }
    const dx = t.ziel.x - t.g.position.x, dz = t.ziel.z - t.g.position.z, l = Math.hypot(dx, dz);
    if(l < 0.3){ t.ziel = null; t.warte = 3 + Math.random() * 7; tierClip(t, t.T.steh || t.T.lauf); if(!t.T.steh && t.cur) t.cur.timeScale = 0; continue; }
    if(t.cur && t.cur.timeScale === 0) t.cur.timeScale = t.T.tempo || 1;
    const soll = Math.atan2(dx, dz); let dw = soll - t.g.rotation.y; dw = Math.atan2(Math.sin(dw), Math.cos(dw));
    t.g.rotation.y += dw * Math.min(1, dt * 3);
    const sch = Math.min(l, t.T.v * dt);
    t.g.position.x += dx / l * sch; t.g.position.z += dz / l * sch;
  }
}
const camTiere = updateCamera;
updateCamera = function(){ const r = camTiere.apply(this, arguments); const dt = typeof dtCam !== 'undefined' ? dtCam || 0 : 0;
  try { tiereSchritt(dt); } catch(e){ console.warn('Tiere:', e); }
  try { leuchttuermeSchritt(dt); } catch(e){ console.warn('Leuchttuerme:', e); }
  try { seeLebenSchritt(dt); seeMaskeSchritt(); } catch(e){ console.warn('See:', e); }
  try { vulkanSchritt(dt); } catch(e){ console.warn('Vulkan:', e); }
  try { riesenSchritt(dt); bebenSchritt(dt); } catch(e){ console.warn('Godzilla:', e); }
  return r; };

// ============================================================================================================================
// 7. Fuji-Ausbruch und Braende (Phase 4, 03.11.2026)
// ============================================================================================================================
// Wie beim Transall-Rundflug im SFG-Finale (etappe6b.js ausbruch), auf die Inselberge verkleinert: Feuerschein im Krater, eine dunkle
// Rauchsaeule, gluehende Lavabrocken in hohen Boegen, Lavastroeme den Hang hinab. Nur der Fuji in der Naehe (bis VULKAN_SICHT)
// bricht aus, immer nur einer: VULKAN_RUHE s Ruhe, dann VULKAN_DAUER s Ausbruch. Danach brennt es am Fuss des Bergs (2-3 Brandherde
// auf der Wiese) – Feuer der Engine (aiFires): Canadair und Feuerwehrboot loeschen sie, beide sehen sie auf dem Radar. Solange einer
// der Braende dieses Bergs noch brennt, bricht er nicht wieder aus. Alles mit Nebel (dann gilt auch der gekruemmte Horizont).
const VULKAN_SICHT = 2500, VULKAN_RUHE = [20, 30], VULKAN_DAUER = [18, 25], VULKAN_BRAENDE = [2, 3];
// Krater zu Fuss: innerhalb KRATER_R x Bergradius oben; KRATER_WARTE s nach Ausbruchsbeginn hinauf, mit KRATER_VY m/s (v^2 / 2g = 1.000 m)
const KRATER_R = 0.25, KRATER_WARTE = 1.2, KRATER_VY = Math.sqrt(2 * 9.81 * 1000);
const vulkane = new Map();                                // Zelle -> { t, phase: 'ruhe' | 'aus', a (Ausbruch), braende: [] }
const VMAT = { rauch: [0x2a2522, 0x3a3430, 0x4a423c].map(c => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.9 })),
  lava: new THREE.MeshBasicMaterial({ color: 0xff4a10 }), glut: new THREE.MeshBasicMaterial({ color: 0xffb030 }),
  schein: new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0.65, depthWrite: false }) };
const zufall = (a) => a[0] + Math.random() * (a[1] - a[0]);
function fujiVon(cx, cz){ const b = (islandBuildings(cx, cz) || []).find(q => q.fuji); if(!b) return null;
  const info = islandInfo(cx, cz); return { x: info.wx + b.x, z: info.wz + b.z, r: 30 + b.r1 * 50, h: 20 + b.r2 * 40, info, b }; }
// Hoehe auf dem Hang (der Fuji ist leicht hohl: etwas unter dem Kegel)
const hangY = (F, d) => ISLAND_Y + F.h * Math.pow(Math.max(0, 1 - d / F.r), 1.25);
function ausbruchStart(F){
  const g = new THREE.Group(), k = new THREE.Vector3(F.x, ISLAND_Y + F.h - 2, F.z), s = F.r / 75;   // Massstab: groesster Fuji = 1
  const schein = new THREE.Mesh(new THREE.SphereGeometry(14 * s, 14, 8), VMAT.schein); schein.position.copy(k); g.add(schein);
  const teile = [];
  for(let i = 0; i < 70; i++){
    const rauch = i < 28;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((rauch ? 9 + Math.random() * 9 : 1.6 + Math.random() * 1.8) * s, 1), rauch ? VMAT.rauch[i % 3] : (i % 3 ? VMAT.lava : VMAT.glut));
    m.position.copy(k); m.visible = false; g.add(m);
    teile.push({ m, v: new THREE.Vector3(), rauch, t: -i * (rauch ? 0.12 : 0.05) });
  }
  // Lavastroeme: Roehren vom Kraterrand den Hang hinab, wachsen mit der Zeit (drawRange)
  const stroeme = [], SEG = 32, RAD = 5, a0 = Math.random() * Math.PI * 2;
  for(let q = 0; q < 4; q++){
    const a = a0 + q * Math.PI / 2 + (Math.random() - 0.5) * 0.6, pts = [];
    for(let i = 0; i <= 10; i++){ const d = F.r * (0.04 + 0.86 * i / 10), w = a + Math.sin(i * 0.9 + q) * 0.08;
      pts.push(new THREE.Vector3(F.x + Math.sin(w) * d, hangY(F, d) + 0.8, F.z + Math.cos(w) * d)); }
    const kurve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(kurve, SEG, (1.6 + Math.random()) * s, RAD, false);
    geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, q % 2 ? VMAT.lava : VMAT.glut); m.frustumCulled = false; g.add(m);
    stroeme.push({ geo, lang: kurve.getLength(), verz: 0.5 + Math.random() * 2 });
  }
  scene.add(g);
  if(typeof playSonicBoom === 'function' && soundOn && Math.hypot(camera.position.x - F.x, camera.position.z - F.z) < 900) playSonicBoom();
  return { g, k, s, teile, stroeme, SEG, RAD, schein, t: 0, aus: null };
}
function teilNeu(a, p){
  const an = Math.random() * Math.PI * 2, r = Math.random(), s = a.s;
  p.m.position.copy(a.k); p.m.scale.setScalar(1); p.m.visible = true;
  if(p.rauch) p.v.set(Math.cos(an) * 3 * r * s, (32 + Math.random() * 14) * s, Math.sin(an) * 3 * r * s);
  else p.v.set(Math.cos(an) * (6 + 14 * r) * s, (16 + Math.random() * 18) * s, Math.sin(an) * (6 + 14 * r) * s);
}
function ausbruchSchritt(a, dt){
  a.t += dt;
  const ab = a.aus !== null ? Math.max(0, 1 - (a.t - a.aus) / 6) : 1;          // Auslaufen in 6 s
  a.schein.scale.setScalar((1 + 0.15 * Math.sin(a.t * 6)) * Math.max(0.05, ab));
  for(const st of a.stroeme){ const f = Math.max(0, Math.min(1, (a.t - st.verz) * 6 / st.lang)); st.geo.setDrawRange(0, Math.floor(f * a.SEG) * a.RAD * 6); }
  for(const p of a.teile){
    p.t += dt; if(p.t < 0) continue;
    if(!p.m.visible && a.aus === null){ teilNeu(a, p); continue; }
    if(!p.m.visible) continue;
    p.m.position.addScaledVector(p.v, dt);
    if(p.rauch){ p.v.y *= 1 - 0.3 * dt; p.m.scale.multiplyScalar(1 + 0.25 * dt);
      if(p.t > 3.2){ p.t = 0; if(a.aus === null) teilNeu(a, p); else p.m.visible = false; } }
    else { p.v.y -= 9.81 * dt; if(p.m.position.y < ISLAND_Y){ if(a.aus === null) teilNeu(a, p); else p.m.visible = false; } }
  }
  return a.aus === null || ab > 0;
}
function ausbruchWeg(a){ scene.remove(a.g); a.g.traverse(o => { if(o.geometry) o.geometry.dispose(); }); }
// Braende am Fuss des Bergs: auf der Wiese, nicht im See, nicht auf Bahn/Vorfeld
function braendeLegen(V, F){
  const n = Math.round(zufall(VULKAN_BRAENDE)), info = F.info;
  for(let i = 0; i < n * 6 && V.braende.length < n; i++){
    const a = Math.random() * Math.PI * 2, d = F.r + 6 + Math.random() * 35, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d;
    const lx = x - info.wx, lz = z - info.wz;
    if(Math.hypot(lx, lz) > info.radius * 0.9 || Math.abs(lx) < 30) continue;
    if(V.braende.some(b => Math.hypot(b.x - x, b.z - z) < 30)) continue;
    const s = seeVon(F.cx, F.cz); if(s && Math.hypot(lx - s.x, lz - s.z) < s.r + 4) continue;
    const f = makeFire(x, z), e = { grp: f.group, x, z, r: 40, owner: null, vulkan: true };
    aiFires.push(e); V.braende.push(e);
  }
}
function vulkanSchritt(dt){
  if(locale !== 'earth') return;
  // naechster Fuji in Sichtweite
  const cp = camera.position;
  let best = null, bd = VULKAN_SICHT;
  for(const [key] of islandCells){
    const [cx, cz] = key.split(',').map(Number), e = A.inselAn(cx, cz); if(!e || !e.fuji) continue;
    const F = fujiVon(cx, cz); if(!F) continue;
    const d = Math.hypot(F.x - cp.x, F.z - cp.z); if(d < bd){ bd = d; best = { key, F: Object.assign(F, { cx, cz }) }; }
  }
  for(const [key, V] of vulkane){
    V.braende = V.braende.filter(b => aiFires.includes(b));                         // geloescht (oder Insel weg)
    if(V.phase === 'aus'){ V.t -= dt; if(V.t <= 0){ V.phase = 'ruhe'; V.t = zufall(VULKAN_RUHE); if(V.a) V.a.aus = V.a.t; braendeLegen(V, V.F); } }
    if(V.a){ if(!ausbruchSchritt(V.a, dt)){ ausbruchWeg(V.a); V.a = null; } }
    if(!islandCells.get(key)){ if(V.a){ ausbruchWeg(V.a); V.a = null; } for(const b of V.braende){ scene.remove(b.grp); const i = aiFires.indexOf(b); if(i >= 0) aiFires.splice(i, 1); } vulkane.delete(key); }
  }
  if(!best) return;
  const V = vulkane.get(best.key) || (vulkane.set(best.key, { t: zufall(VULKAN_RUHE), phase: 'ruhe', a: null, braende: [], F: best.F }), vulkane.get(best.key));
  const anderer = [...vulkane.entries()].some(([k, W]) => k !== best.key && W.phase === 'aus');
  // Skateboard oben am Berg (Live-Wunsch 01.01.2027: "ueber den Krater springen mitten durch einen Ausbruch"): er bricht gleich aus
  const sk = FS.autoIntern && FS.autoIntern.fahrend ? FS.autoIntern.fahrend() : null, F = V.F;
  const skOben = !!(sk && sk.typ === 'skate' && Math.hypot(sk.g.position.x - F.x, sk.g.position.z - F.z) < F.r * 0.55 && sk.g.position.y > ISLAND_Y + F.h * 0.5);
  // Zu Fuss im Krater (Live-Idee 02.01.2027: "laeuft man den Fuji hoch und ist im Krater, bricht dieser aus und schleudert einen 1 km in die
  // Hoehe, dann Fall-Logik und Fallschirm"): er bricht sofort aus, nach KRATER_WARTE s fliegt man hinauf (fgr.js sprungVomBrett, hoch)
  const ev = eva && !eva.rover && !eva.boat && !eva.jet ? eva.group.position : null;
  const imKrater = !!(ev && Math.hypot(ev.x - F.x, ev.z - F.z) < F.r * KRATER_R && ev.y > ISLAND_Y + F.h * 0.75);
  if(imKrater && V.phase === 'aus' && V.a && V.a.t > KRATER_WARTE && !V.geschleudert && FS.sprungVomBrett){
    const a = Math.random() * Math.PI * 2;
    if(FS.sprungVomBrett(ev.x, ev.y + 1, ev.z, Math.sin(a) * 4, KRATER_VY, Math.cos(a) * 4, eva.yaw, true)) V.geschleudert = true; }
  if(V.phase === 'ruhe'){
    V.t -= dt; if(skOben || imKrater) V.t = 0; V.geschleudert = false;
    if(V.t <= 0 && (!V.braende.length || skOben || imKrater) && !anderer && !V.a){ V.phase = 'aus'; V.t = zufall(VULKAN_DAUER); V.a = ausbruchStart(V.F); }
    else if(V.t <= 0) V.t = 3;
  }
}
FS.vulkane = vulkane;

// ============================================================================================================================
// 8. Insel 17: Riesen-Godzilla (03.11.2026)
// ============================================================================================================================
// Eine einsame Insel abseits (Zelle 8,4), nur Wildnis: kein Dorf, kein Flughafen, kein Steg, kein Hafen, kein Leuchtturm – dichter Wald
// und ein Riesen-Godzilla (godzilla_glb.js aus SFG, 60 m hoch). Er stapft im grossen Kreis ueber seine Insel (die eine Animation des
// Modells, 1,6 s je Doppelschritt), bleibt ab und zu stehen und schaut sich um. Kommt ein Flugzeug, Boot oder die Figur naeher als
// GODZI_WACH, bleibt er stehen, dreht sich dorthin und bruellt (godzilla_snd.js: drei Brueller abwechselnd). Jeder Schritt stampft
// (zwei Stampfer abwechselnd, leiser mit der Entfernung) und laesst in der Naehe die Kamera beben. Er ist eine harte Grenze.
// Live-Wunsch 01.01.2027 abends: 75 statt 60 m ("75 m? das ginge doch fast ohne Anpassungen"); seine Masse in Metern (Zylinder r, GZF-Zonen)
// gehen mit GODZI.s = hoehe / 60 mit. Er stapft in der frei gewordenen Inselmitte (Kreis GODZI.kreis x R, Funpark-Flaeche neben der Piste).
const GODZI = { hoehe: 75, v: 3.2, tempo: 0.6, wach: 300, bruellPause: 7, beben: 350, r: 9, kreis: 0.3 }; GODZI.s = GODZI.hoehe / 60; GODZI.r *= GODZI.s;
TIERE.riese = { glb: 'GODZILLA_GLB', hoehe: GODZI.hoehe, lauf: /./, steh: null, v: GODZI.v };
const riesen = [];                                        // { g, insel, key, info, phi, rad, t, steht, bruell, act, letzt, dreh }
let godziBufs = null, godziLaedt = false, beben = 0, stampfNr = 0, bruellNr = 0;
function godziTon(art, d){
  if(!soundOn || !audioCtx || !window.GODZILLA_SND) return;
  if(!godziBufs){ if(!godziLaedt){ godziLaedt = true; const S = window.GODZILLA_SND;
      Promise.all([...S.bruell, ...S.stampf].map(decodeSound)).then(b => { godziBufs = { bruell: b.slice(0, S.bruell.length), stampf: b.slice(S.bruell.length) }; }).catch(e => console.warn('Godzilla-Ton:', e)); }
    return; }
  const liste = godziBufs[art]; if(!liste || !liste.length) return;
  const vol = art === 'bruell' ? 0.9 * Math.max(0, 1 - d / 1200) : 0.55 * Math.max(0, 1 - d / 700);
  if(vol < 0.02) return;
  const buf = art === 'bruell' ? liste[bruellNr++ % liste.length] : liste[stampfNr++ % liste.length];
  const src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = buf; g.gain.value = vol;
  src.connect(g).connect(audioCtx.destination); src.start();
}
function riesenErzeugen(){
  for(const [key, insel] of islandCells){
    if(!insel || insel.userData.riese) continue;
    const [cx, cz] = key.split(',').map(Number), e = A.inselAn(cx, cz); if(!e || !e.godzilla) continue;
    const v = tierVorlage('riese'); if(!v) continue;
    const info = islandInfo(cx, cz), g = cloneSkinned(v.tpl), mx = new THREE.AnimationMixer(g), clip = v.clips[0];
    insel.add(g); insel.userData.riese = true;
    const R = { g, mx, act: clip ? mx.clipAction(clip) : null, insel, key, info, phi: Math.random() * Math.PI * 2, rad: info.radius * GODZI.kreis,
      t: 20 + Math.random() * 10, steht: 0, bruell: 0, letzt: 0, dreh: 0, blick: 0 };
    if(R.act){ R.act.play(); R.act.timeScale = GODZI.tempo; }
    g.position.set(Math.cos(R.phi) * R.rad, ISLAND_Y, Math.sin(R.phi) * R.rad);                 // gleich auf seinen Kreis (sonst steht er mitten
    R.dreh = g.rotation.y = Math.atan2(-Math.sin(R.phi), Math.cos(R.phi));                      // im Funpark, wenn schon ein Skateboard nah ist)
    riesen.push(R);
  }
}
const _rp = new THREE.Vector3();
function riesenSchritt(dt){
  if(locale !== 'earth') return;
  riesenErzeugen();
  const ziel = eva ? eva.group.position : state.pos, cp = camera.position;
  const sk = FS.autoIntern && FS.autoIntern.fahrend ? FS.autoIntern.fahrend() : null;
  for(let i = riesen.length - 1; i >= 0; i--){
    const R = riesen[i];
    if(islandCells.get(R.key) !== R.insel){ riesen.splice(i, 1); continue; }
    // Skateboard in der Naehe: er stapft weiter seine Runde (dreht sich nicht zum Brett, Live-Wunsch 01.01.2027 abends), bruellt ab und zu;
    // die Fahrflaeche laeuft mit (gzPosen, gzFahrLage)
    // zu Fuss genauso (Live-Wunsch 01.01.2027 spaet: "kann man Godzilla auch hochlaufen ... sich umhertragen lassen?", auto.js gzFuss)
    const fu = !sk && eva && eva.group && !eva.boat && !eva.rover && !eva.jet && eva.group.visible !== false ? eva.group.position : null;
    const skNah = !!((sk && sk.typ === 'skate' && Math.hypot(sk.g.position.x - R.info.wx - R.g.position.x, sk.g.position.z - R.info.wz - R.g.position.z) < GZF.NAH)
      || (fu && Math.hypot(fu.x - R.info.wx - R.g.position.x, fu.z - R.info.wz - R.g.position.z) < GZF.NAH));
    const lx = Math.cos(R.phi) * R.rad, lz = Math.sin(R.phi) * R.rad;
    const wx = R.info.wx + R.g.position.x, wz = R.info.wz + R.g.position.z;
    const dZiel = Math.hypot(ziel.x - wx, ziel.z - wz, (ziel.y - ISLAND_Y) * 0.5), dKam = Math.hypot(cp.x - wx, cp.z - wz);
    R.bruell -= dt; R.t -= dt;
    let soll;                                               // gewuenschte Blickrichtung
    if(skNah && dZiel < GODZI.wach && R.bruell <= 0){ godziTon('bruell', dKam); R.bruell = GODZI.bruellPause * 2; }
    if(!skNah && dZiel < GODZI.wach){
      soll = Math.atan2(ziel.x - wx, ziel.z - wz);           // zum Fahrzeug drehen, stehen bleiben, bruellen
      R.steht = Math.max(R.steht, 1.5);
      if(R.bruell <= 0){ godziTon('bruell', dKam); R.bruell = GODZI.bruellPause; }
    } else if(R.steht > 0){
      R.blick += dt * 0.5; soll = skNah ? R.g.rotation.y : R.dreh + Math.sin(R.blick) * 0.7;   // umschauen (mit Brett in der Naehe nicht: Schwanz)
    } else if(skNah){
      // Skateboard nah: geradeaus (auf dem Kreis drehte er sich stetig, die Schwanzspitze 70 m hinter ihm schwenkte 1,6 m/s zur Seite);
      // am Rand (GZF.RAND x R) zur Mitte hin
      soll = R.g.rotation.y; const r = Math.hypot(R.g.position.x, R.g.position.z); if(r > R.info.radius * GZF.RAND) soll = Math.atan2(-R.g.position.x, -R.g.position.z);
      R.g.position.x += Math.sin(R.g.rotation.y) * GODZI.v * dt; R.g.position.z += Math.cos(R.g.rotation.y) * GODZI.v * dt; R.gerade = true; R.dreh = soll;
      if(R.t <= 0){ R.steht = 5 + Math.random() * 4; R.t = 25 + Math.random() * 15; R.blick = 0; }
    } else {
      if(R.gerade){ R.gerade = false; R.phi = Math.atan2(R.g.position.z, R.g.position.x); R.radIst = Math.hypot(R.g.position.x, R.g.position.z); }   // zurueck auf den Kreis
      if(R.radIst === undefined) R.radIst = R.rad; R.radIst += (R.rad - R.radIst) * Math.min(1, dt * 0.15);
      R.phi += GODZI.v / R.radIst * dt;                      // im Kreis stapfen
      R.g.position.set(Math.cos(R.phi) * R.radIst, ISLAND_Y, Math.sin(R.phi) * R.radIst);
      soll = Math.atan2(-Math.sin(R.phi), Math.cos(R.phi));  // Tangente (gegen den Uhrzeigersinn um die Inselmitte)
      R.dreh = soll;
      if(R.t <= 0){ R.steht = 5 + Math.random() * 4; R.t = 25 + Math.random() * 15; R.blick = 0; }
    }
    if(R.steht > 0) R.steht -= dt;
    let dw = soll - R.g.rotation.y; dw = Math.atan2(Math.sin(dw), Math.cos(dw)); R.g.rotation.y += dw * Math.min(1, dt * 1.2);
    // Animation: laufen, im Stand angehalten (die eine Animation ist der Schritt)
    if(R.act){
      const lauf = !(R.steht > 0);
      R.act.timeScale += ((lauf ? GODZI.tempo : 0) - R.act.timeScale) * Math.min(1, dt * 4);
      if(dKam < 3000) R.mx.update(dt);
      // Stampfen: zweimal je Durchlauf (Doppelschritt)
      const dur = R.act.getClip().duration, ph = Math.floor(R.act.time / (dur / 2));
      if(lauf && ph !== R.letzt){ R.letzt = ph; godziTon('stampf', dKam); if(dKam < GODZI.beben) beben = Math.max(beben, 0.7 * (1 - dKam / GODZI.beben)); }
    }
    R.g.visible = dKam < 4000;
    // Fahrflaeche, sobald die Schrittphasen stehen (gzPosen, je Bild eine); folgt ihm jedes Bild; weg, wenn kein Skateboard mehr nah ist
    if(skNah && !R.fahr){ const P = gzPosen(); if(P) gzFahrAn(R, P); }
    if(R.fahr) gzFahrLage(R);
    if(!skNah && R.fahr){ if(R.fahr.rampe) R.g.remove(R.fahr.rampe); R.fahr = null; }
  }
}
// ---- Godzilla befahrbar (Live-Wunsch 01.01.2027: "von hinten ueber den Schwanz bis nach oben fahren und dann mega weit abspringen") -----
// Kommt ein Skateboard naeher als GZF.NAH, laeuft er weiter (bis 01.01. abends blieb er stehen). Aus seiner Haltung (je Schrittphase) wird eine
// Fahrflaeche gerechnet: alle Dreiecke des Modells (mit Skelett) von oben auf ein GZF.Z-m-Raster in seiner Lage, hoechster Punkt je Zelle.
// Die gilt in evaFootY nur, solange das Skateboard rechnet (FS.skateRechnet) – Figur, Autos und Flieger haben weiter den Zylinder
// (trifftRiese). Der Schwanz steigt flach von ~3 auf ~14 m, der Ruecken ist eine Wand (Kanten-Regel in auto.js). Hinter der Schwanzspitze
// steht dann eine Auffahrt (GZF.RAMPE_L m, bis auf die Spitze), an der Huefte (GZF.SCHANZE, lokal, vorn = +z) wirft es das Brett in einem
// Mega-Bogen bis GZF.SPRUNG_Y m ueber den Kopf hinweg (auto.js skateSchritt; dabei ist Godzilla fuers Brett aus: FS.riesenAus).
// Live-Wunsch 01.01.2027 abends: "ich dachte, man faehrt einfach Schwanz und Ruecken hoch und springt am Kopf" (statt Holzrampe und Sprung
// an der Huefte): der Schwanz ist im Raster GZF.BREIT m zu jeder Seite breiter (oben nur 1-2 m, beim Laufen rutschte man herunter), vor
// der Schwanzspitze (3,5 m ueber dem Boden) steigt ein unsichtbarer Anlauf ueber GZF.ANLAUF m. Ab der Huefte ist sein Ruecken eine Wand
// (21 -> 49 m auf 6 m): dort (SCHANZE) fuehrt es das Brett in SKF.KLETTER_T s hinauf bis KLETTER_Z auf die Schultern; ueber Schultern und
// Kopf (49-57 m) faehrt man selbst, vorn am Kopf (KOPF) kommt der Mega-Sprung bis SPRUNG_Y.
const _gs = GODZI.s;                                             // Zonen in Metern bei 60 m Groesse, mitskaliert
const GZF = { NAH: 250, RAND: 0.35, Z: 1, RAMPE_L: 14, RAMPE_B: 2.5, BREIT: 2, ANLAUF: 14, SCHANZE: { z0: -8 * _gs, z1: 4 * _gs, x: 5 * _gs, y: 9 * _gs }, KLETTER_Z: 40 * _gs, RINNE: 4 * _gs,
  KOPF: { z0: 26 * _gs, x: 14 * _gs, y: 45 * _gs }, SPRUNG_Y: 85 * _gs, SPRUNG_V: 14 };
const _gzP = new THREE.Vector3(), _gzI = new THREE.Matrix4();
function fahrFlaeche(R, ohneMesh){
  R.g.updateMatrixWorld(true); _gzI.copy(R.g.matrixWorld).invert();
  const V = [], T = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  // die Rueckenzacken (eigenes Mesh GZ_Scales) zaehlen nicht: sichtbar, aber kein Hindernis (Live-Wunsch 01.01.2027 abends)
  R.g.traverse(m => { if(!m.isMesh || !m.visible || m === (R.fahr && R.fahr.rampe) || (m.material && /scales/i.test(m.material.name || ''))) return; const pos = m.geometry.attributes.position, n = pos.count, b = V.length / 3;
    for(let i = 0; i < n; i++){ if(m.isSkinnedMesh) m.boneTransform(i, _gzP); else _gzP.fromBufferAttribute(pos, i); _gzP.applyMatrix4(m.matrixWorld).applyMatrix4(_gzI);
      V.push(_gzP.x, _gzP.y, _gzP.z); if(_gzP.x < x0) x0 = _gzP.x; if(_gzP.x > x1) x1 = _gzP.x; if(_gzP.z < z0) z0 = _gzP.z; if(_gzP.z > z1) z1 = _gzP.z; }
    const ix = m.geometry.index; if(ix) for(let i = 0; i < ix.count; i++) T.push(b + ix.getX(i)); else for(let i = 0; i < n; i++) T.push(b + i); });
  const Z = GZF.Z, nx = Math.ceil((x1 - x0) / Z) + 1, nz = Math.ceil((z1 - z0) / Z) + 1, G = new Float32Array(nx * nz);   // 0 = frei
  for(let t = 0; t < T.length; t += 3){ const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, ax = V[a], az = V[a + 2], bx = V[b], bz = V[b + 2], cx = V[c], cz = V[c + 2];
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / Z)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / Z)),
      j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / Z)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / Z));
    if(Math.abs(det) < 1e-9){ const y = Math.max(V[a + 1], V[b + 1], V[c + 1]); for(const [px, pz] of [[ax, az], [bx, bz], [cx, cz]]){ const k = Math.round((px - x0) / Z) * nz + Math.round((pz - z0) / Z); if(y > G[k]) G[k] = y; } continue; }
    for(let i = i0; i <= i1; i++) for(let j = j0; j <= j1; j++){ const x = x0 + i * Z, z = z0 + j * Z;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, l3 = 1 - l1 - l2;
      if(l1 < -0.02 || l2 < -0.02 || l3 < -0.02) continue; const y = l1 * V[a + 1] + l2 * V[b + 1] + l3 * V[c + 1]; if(y > G[i * nz + j]) G[i * nz + j] = y; } }
  // ohne Zacken hat der Koerper laengs der Wirbelsaeule eine Rinne (2-4 m breit, bis 30 m tief): quer auffuellen bis zur niedrigeren der
  // beiden Seiten (je GZF.RINNE m links und rechts)
  { const r = Math.round(GZF.RINNE / Z), H = new Float32Array(G);
    for(let j = 0; j < nz; j++) for(let i = 1; i < nx - 1; i++){ let l = 0, rr = 0; for(let d = 1; d <= r; d++){ if(i - d >= 0) l = Math.max(l, H[(i - d) * nz + j]); if(i + d < nx) rr = Math.max(rr, H[(i + d) * nz + j]); }
      const f = Math.min(l, rr); if(f > G[i * nz + j]) G[i * nz + j] = f; } }
  let Gf = G, fx0 = x0, fz0 = z0, fnx = nx, fnz = nz;
  if(ohneMesh){ const r = Math.round(GZF.BREIT / Z), m = Math.round(GZF.ANLAUF / Z), nx2 = nx + 2 * r, nz2 = nz + m, G2 = new Float32Array(nx2 * nz2);   // breiter + Anlauf
    for(let i = 0; i < nx; i++) for(let j = 0; j < nz; j++){ const v = G[i * nz + j]; if(v <= 0) continue; for(let d = -r; d <= r; d++){ const k = (i + r + d) * nz2 + j + m; if(v > G2[k]) G2[k] = v; } }
    let jTip = nz2; for(let i = 0; i < nx2; i++) for(let j = m; j < nz2 && j < jTip; j++) if(G2[i * nz2 + j] > 0.05){ jTip = j; break; }
    for(let i = 0; i < nx2; i++){ let j0 = -1; for(let j = m; j < nz2; j++) if(G2[i * nz2 + j] > 0.05){ j0 = j; break; }
      if(j0 < 0 || j0 > jTip + Math.round(3 / Z)) continue; const h = G2[i * nz2 + j0];
      for(let d = 1; d <= m; d++){ const k = i * nz2 + j0 - d, v = h * (1 - d / m); if(v > G2[k]) G2[k] = v; } }
    Gf = G2; fx0 = x0 - r * Z; fz0 = z0 - m * Z; fnx = nx2; fnz = nz2; }
  const F = { G: Gf, x0: fx0, z0: fz0, nx: fnx, nz: fnz, inv: _gzI.clone(), y0: new THREE.Vector3().setFromMatrixPosition(R.g.matrixWorld).y, rampe: null, R };
  // Auffahrt hinter der Schwanzspitze: hinterste Zeile mit Schwanz, dort die hoechste Stelle quer; die Rampe endet knapp darueber
  let jS = -1; for(let j = 0; j < nz && jS < 0; j++) for(let i = 0; i < nx; i++) if(G[i * nz + j] > 1.5){ jS = j; break; }
  if(jS >= 0){ const jT = Math.min(nz - 1, jS + 2); let iM = 0; for(let i = 0; i < nx; i++) if(G[i * nz + jT] > G[iM * nz + jT]) iM = i;
    const H = G[iM * nz + jT] + 0.15, zEnde = z0 + jT * Z, xr = x0 + iM * Z;
    F.rampeL = { x: xr, z0: zEnde - GZF.RAMPE_L, z1: zEnde, H };
    if(!ohneMesh){ const m = new THREE.Mesh(rampeGeo(GZF.RAMPE_L, H, GZF.RAMPE_B), rampeMat); m.position.set(xr, 0, zEnde - GZF.RAMPE_L); m.castShadow = true; m.receiveShadow = true;
    R.g.add(m); F.rampe = m; } }
  return F;
}
// lokale Lage (x, z) zu Godzilla F
function gzLokal(F, x, z){ const e = F.inv.elements; return [e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]]; }
// Hoehe eines Posen-Rasters (lokal zu Godzilla, 0 = frei)
function gzRasterH(Q, lx, lz){ const fi = (lx - Q.x0) / GZF.Z, fj = (lz - Q.z0) / GZF.Z; if(!(fi >= 0 && fj >= 0 && fi < Q.nx - 1 && fj < Q.nz - 1)) return 0;
  const i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, G = Q.G, n = Q.nz;
  return (G[i * n + j] * (1 - u) + G[(i + 1) * n + j] * u) * (1 - v) + (G[i * n + j + 1] * (1 - u) + G[(i + 1) * n + j + 1] * u) * v; }
// Hoehe ueber seinem Fuss (lokal) an Welt-(x, z): zwischen den beiden naechsten Schrittphasen gemischt, dazu die Auffahrt
function riesenHoeheR(R, x, z){ const F = R.fahr; if(!F) return 0; const [lx, lz] = gzLokal(F, x, z), A = F.P[F.k0], B = F.P[F.k1];
  let h = A && B ? gzRasterH(A, lx, lz) * (1 - F.f) + gzRasterH(B, lx, lz) * F.f : A ? gzRasterH(A, lx, lz) : B ? gzRasterH(B, lx, lz) : 0;
  const L = F.rampeL; if(L && Math.abs(lx - L.x) < GZF.RAMPE_B && lz > L.z0 && lz <= L.z1) h = Math.max(h, L.H * (lz - L.z0) / GZF.RAMPE_L);
  return h; }
// Hoehe der Fahrflaeche (Welt-y) oder null
function riesenHoehe(x, z){
  let best = null;
  for(const R of riesen){ if(!R.fahr) continue; const h = riesenHoeheR(R, x, z); if(h > 0.05){ const y = R.fahr.y0 + h; if(best === null || y > best) best = y; } }
  return best;
}
// Steht das Brett auf Godzilla? Dann seine lokale Lage merken (auto.js traegt es im naechsten Bild mit: riesenTrag)
// Mitgetragen am naechsten Knochen der Wirbelsaeule (Schwanz, Ruecken, Hals, Kopf: 'Bone...', ohne Arme/Beine 'L_/R_arm...'): im Schritt
// schwingt sein Kopf bis 5 m vor und zurueck – fest zu seinem Mittelpunkt wackelte man darauf hin und her (Live 01.01.2027 abends)
const _gzKp = new THREE.Vector3(), _gzKi = new THREE.Matrix4();
function gzKnochen(R){ if(!R.knochen){ R.knochen = []; R.g.traverse(b => { if(b.isBone && /^Bone/.test(b.name)) R.knochen.push(b); }); } return R.knochen; }
function riesenAuf(x, y, z){ for(const R of riesen){ const F = R.fahr; if(!F) continue; const h = riesenHoeheR(R, x, z);
  if(h > 0.05 && Math.abs(F.y0 + h - y) < 0.5){ const [lx, lz] = gzLokal(F, x, z), t = { R, lx, lz, rot: R.g.rotation.y, bone: null, off: null };
    let bd = 1e18; for(const b of gzKnochen(R)){ _gzKp.setFromMatrixPosition(b.matrixWorld); const d = (_gzKp.x - x) ** 2 + (_gzKp.y - y) ** 2 + (_gzKp.z - z) ** 2; if(d < bd){ bd = d; t.bone = b; } }
    if(t.bone) t.off = new THREE.Vector3(x, y, z).applyMatrix4(_gzKi.copy(t.bone.matrixWorld).invert());
    return t; } } return null; }
function riesenTrag(t){ const R = t && t.R; if(!R || !R.fahr || riesen.indexOf(R) < 0) return null; R.g.updateMatrixWorld(true); const e = R.g.matrixWorld.elements;
  if(t.bone && t.off){ _gzKp.copy(t.off).applyMatrix4(t.bone.matrixWorld); return { x: _gzKp.x, z: _gzKp.z, dyaw: R.g.rotation.y - t.rot }; }
  return { x: e[0] * t.lx + e[8] * t.lz + e[12], z: e[2] * t.lx + e[10] * t.lz + e[14], dyaw: R.g.rotation.y - t.rot }; }
// Schrittphasen (Live-Wunsch 01.01.2027 abends: "Godzilla muss ja nicht unbedingt stehen, wenn man auf und ueber ihn faehrt"): eine
// unsichtbare Kopie wird einmal je Sitzung in GZ_POSEN Phasen seines Schritts gestellt, je Bild eine (kein Ruck), und jede wird zum
// Raster wie oben. Danach ist die Kopie weg, die Raster bleiben. Die Fahrflaeche (gzFahrAn) folgt jedes Bild seiner Lage und Phase.
const GZ_POSEN = 12;
let _gzPosen = null;
function gzPosen(){
  if(_gzPosen && _gzPosen.fertig) return _gzPosen.P;
  const v = tierVorlage('riese'); if(!v || !v.clips || !v.clips[0]) return null;
  if(!_gzPosen){ const g = cloneSkinned(v.tpl), mx = new THREE.AnimationMixer(g), act = mx.clipAction(v.clips[0]); act.play(); _gzPosen = { g, mx, act, P: [], fertig: false }; }
  const Z = _gzPosen, dur = Z.act.getClip().duration, k = Z.P.length;
  Z.act.time = k / GZ_POSEN * dur; Z.mx.update(0); Z.g.updateMatrixWorld(true);
  try { Z.P.push(fahrFlaeche({ g: Z.g, fahr: null }, true)); } catch(e){ console.warn('Godzilla-Pose:', e); Z.P.push(null); }
  if(Z.P.length >= GZ_POSEN){ Z.fertig = true; Z.g = Z.mx = Z.act = null; }
  return Z.fertig ? Z.P : null;
}
function gzFahrAn(R, P){
  const P0 = P.find(Boolean); if(!P0) return null;
  const L = null;                                          // keine Holzrampe mehr: unsichtbarer Anlauf im Raster (fahrFlaeche, GZF.ANLAUF)
  const F = { P, inv: new THREE.Matrix4(), y0: 0, rampeL: L, rampe: null, k0: 0, k1: 1, f: 0, R };
  if(L){ const m = new THREE.Mesh(rampeGeo(GZF.RAMPE_L, L.H, GZF.RAMPE_B), rampeMat); m.position.set(L.x, 0, L.z0); m.castShadow = true; m.receiveShadow = true; R.g.add(m); F.rampe = m; }
  R.fahr = F; gzFahrLage(R); return F;
}
function gzFahrLage(R){ const F = R.fahr; R.g.updateMatrixWorld(true); F.inv.copy(R.g.matrixWorld).invert(); F.y0 = R.g.matrixWorld.elements[13];
  const n = F.P.length, d = R.act ? R.act.getClip().duration : 1, u = R.act ? (((R.act.time / d) % 1) + 1) % 1 * n : 0;
  F.k0 = Math.floor(u) % n; F.k1 = (F.k0 + 1) % n; F.f = u - Math.floor(u); }
// Mega-Schanze an der Huefte: das Brett steht dort oben auf Godzilla und faehrt nach vorn (fx, fz = Fahrtrichtung)?
// an der Huefte: hinauffuehren (art 'klettern'), vorn am Kopf: Mega-Sprung (art 'sprung'); nur in Fahrt Richtung Kopf (fx, fz)
function riesenSchanze(x, z, y, fx, fz){
  const S = GZF.SCHANZE, K = GZF.KOPF;
  for(const R of riesen){ const F = R.fahr; if(!F) continue; const e = R.g.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; if((fx * e[8] + fz * e[10]) / l <= 0.5) continue;
    const [lx, lz] = gzLokal(F, x, z), h = y - F.y0;
    if(h >= S.y && h < K.y && lz >= S.z0 && lz <= S.z1 && Math.abs(lx) <= S.x) return { art: 'klettern', R, lx, lz0: lz, lz1: GZF.KLETTER_Z };
    if(h >= K.y && lz >= K.z0 && Math.abs(lx) <= K.x) return { art: 'sprung', yZiel: ISLAND_Y + GZF.SPRUNG_Y, v: GZF.SPRUNG_V }; }
  return null;
}
// lokale Stelle (lx, lz) auf Godzilla in der Welt, mit Hoehe der Fahrflaeche und seiner Blickrichtung
function riesenWelt(R, lx, lz){ if(!R || !R.fahr || riesen.indexOf(R) < 0) return null; R.g.updateMatrixWorld(true); const e = R.g.matrixWorld.elements,
  x = e[0] * lx + e[8] * lz + e[12], z = e[2] * lx + e[10] * lz + e[14]; return { x, z, y: R.fahr.y0 + riesenHoeheR(R, x, z), yaw: R.g.rotation.y }; }
FS.riesenHoehe = riesenHoehe; FS.riesenSchanze = riesenSchanze; FS.GZF = GZF; FS.riesenAuf = riesenAuf; FS.riesenTrag = riesenTrag; FS.gzPosen = gzPosen; FS.riesenWelt = riesenWelt;
// harte Grenze: ein Zylinder um den Koerper
function trifftRiese(x, y, z){
  for(const R of riesen){
    R.g.getWorldPosition(_rp);
    if((FS.skateRechnet || FS.fussRechnet) && (R.fahr || FS.riesenAus)) continue;   // Skateboard und zu Fuss: Fahrflaeche statt Zylinder (8.)
    if(Math.hypot(x - _rp.x, z - _rp.z) < GODZI.r && y < ISLAND_Y + GODZI.hoehe) return true;
  }
  return false;
}
// Kamerabeben (nach der Kamera)
function bebenSchritt(dt){
  if(beben <= 0.001) return;
  camera.position.x += (Math.random() - 0.5) * beben; camera.position.y += (Math.random() - 0.5) * beben;
  beben *= Math.max(0, 1 - dt * 6);
}
// Insel 17 ohne Flughafen, Steg und Hafen – und kein Ziel der KI-Flieger (Live-Wunsch 04.11.2026: sie landeten auf der Wiese, wo die
// ausgeblendete Bahn der Engine liegt). aiFindIsland ist die gemeinsame Suche aller Missionen (Landung, Laden, Passagiere, Brand).
const aiFindIslandVorher = aiFindIsland;
aiFindIsland = function(e, pred, opts){ return aiFindIslandVorher.call(this, e, (info, cx, cz) => { const a = A.inselAn(cx, cz); return !(a && a.godzilla) && pred(info, cx, cz); }, opts); };
const harborLocalVorher = harborLocal;
harborLocal = function(cx, cz){ const e = A.inselAn(cx, cz); if(e && e.godzilla) return { x: 1e7, z: 1e7, rot: 0 }; return harborLocalVorher.apply(this, arguments); };
const harborBoatLocalVorher = harborBoatLocal;
harborBoatLocal = function(cx, cz){ const e = A.inselAn(cx, cz); if(e && e.godzilla) return null; return harborBoatLocalVorher.apply(this, arguments); };
const harborSubLocalVorher = harborSubLocal;
harborSubLocal = function(cx, cz){ const e = A.inselAn(cx, cz); if(e && e.godzilla) return null; return harborSubLocalVorher.apply(this, arguments); };
FS.riesen = riesen;
// Mini-Godzilla auf dem Radar (Live-Wunsch 01.01.2027 abends: "wenn man mit der Mustang fliegt und nur dort, sollte es einen Mini-Godzilla
// auf dem Radar geben, so dass man die Insel leichter findet, jetzt wo sie einen Funpark bekommt"): nur im Flug mit der Mustang, die naechste
// Kopie der Insel (die Welt wiederholt sich alle KACHEL Zellen), im Massstab der Engine (2,5 km bis zum Rand), weiter weg am Rand.
const GZ_RADAR = { WEIT: 2500, GROESSE: 17 };
function gzRadar(){
  if(locale !== 'earth' || eva || (FS.sprung && FS.sprung.aktiv) || MODEL_NAMES[currentModel] !== 'Mustang') return;
  const e = A.ARCHIPEL && A.ARCHIPEL.find(q => q.godzilla); if(!e) return; const info = islandInfo(e.zelle[0], e.zelle[1]); if(!info) return;
  const TK = 10 * CELL, um = (d) => d - Math.round(d / TK) * TK, dx = um(info.wx - state.pos.x), dz = um(info.wz - state.pos.z);
  const W = radarCv.width, cx = W / 2, cy = radarCv.height / 2, RMAX = W / 2 - 14, f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat), head = Math.atan2(f.x, f.z);
  const rel = head - Math.atan2(dx, dz), rr = Math.min(RMAX, Math.hypot(dx, dz) / GZ_RADAR.WEIT * RMAX), g = radarCtx;
  g.save(); g.font = GZ_RADAR.GROESSE + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🦖', cx + Math.sin(rel) * rr, cy - Math.cos(rel) * rr); g.restore();
}
const updateRadarGz = updateRadar;
updateRadar = function(){ const r = updateRadarGz.apply(this, arguments); try { gzRadar(); } catch(e){ console.warn('gzRadar', e); } return r; };
// Funpark zeichnen (Godzilla-Insel): Asphalt wie die Strassen, weisse Randlinien, Rampen wie die Rally-Schanzen, Kaesten aus Beton
const gzAsphaltMat = new THREE.MeshLambertMaterial({ color: 0x75797e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
// Rampen aus Beton beidseitig wie rampeMat (Live 01.01.2027 abends, Screenshot: an Funbox und Pyramide fehlte je Schraege ein Dreieck)
const gzBetonMat = new THREE.MeshLambertMaterial({ color: 0xa09d96 }), gzRampeBetonMat = new THREE.MeshLambertMaterial({ color: 0xa09d96, side: THREE.DoubleSide }), gzTischMat = new THREE.MeshLambertMaterial({ color: 0x8c6238 });
function gzParkBauen(g, cx, cz){
  const P = gzPark(cx, cz); if(!P) return; const B = GZ_PARK.ringB, rr = P.rr;
  const flach = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = ISLAND_Y + y; m.receiveShadow = true; m.userData.deko = true; g.add(m); return m; };
  flach(new THREE.RingGeometry(rr - B / 2, rr + B / 2, 160, 1), gzAsphaltMat, 0.03);                    // Ring (Stuetzpunkte ~8 m: gekruemmter Horizont)
  for(const s of [-1, 1]){ const r0 = rr + s * (B / 2 - 0.6); flach(new THREE.RingGeometry(r0 - GZ_PARK.linie / 2, r0 + GZ_PARK.linie / 2, 160, 1), gzMarkMat, 0.05); }
  const Fl = gzFlaeche(P.R), fb = Fl.x1 - Fl.x0, fl = Fl.z1 - Fl.z0, L = GZ_PARK.linie;                  // Flaeche neben der Piste, weisser Rand
  { const m = flach(new THREE.PlaneGeometry(fb, fl, Math.ceil(fb / 8), Math.ceil(fl / 8)), gzAsphaltMat, 0.03); m.position.x = Fl.xm; m.position.z = Fl.zm; }
  for(const [w, d, x, z] of [[fb - 1.2, L, Fl.xm, Fl.z0 + 0.6], [fb - 1.2, L, Fl.xm, Fl.z1 - 0.6], [L, fl - 1.2, Fl.x0 + 0.6, Fl.zm], [L, fl - 1.2, Fl.x1 - 0.6, Fl.zm]]){
    const m = flach(new THREE.PlaneGeometry(w, d, Math.ceil(w / 8), Math.ceil(d / 8)), gzMarkMat, 0.05); m.position.x = x; m.position.z = z; }
  { const sx = Math.sqrt(Math.max(0, rr * rr - 16)) - B / 2 + 1, sl = sx - Fl.x1 + 1;                   // Speiche hinueber zum Ring
    if(sl > 0){ const m = flach(new THREE.PlaneGeometry(sl, GZ_PARK.speiche, Math.ceil(sl / 8), 1), gzAsphaltMat, 0.03); m.position.x = Fl.x1 - 0.5 + sl / 2; } }
  for(const S of P.S){ const m = new THREE.Mesh(rampeGeo(S.L, S.H, S.B), S.ab <= 1 ? rampeMat : gzRampeBetonMat);
    m.position.set(S.fx, ISLAND_Y, S.fz); m.rotation.y = Math.atan2(S.ux, S.uz); m.castShadow = true; m.receiveShadow = true; g.add(m);
    if(S.ab <= 1){ const k = new THREE.Mesh(rampeKanteGeo(S.B), rampeKanteMat); k.position.set(0, S.H - 0.02, S.L - 0.25); m.add(k); } }
  for(const K of P.K){ const m = new THREE.Mesh(new THREE.BoxGeometry(2 * K.q, K.h, 2 * K.l), K.tisch ? gzTischMat : gzBetonMat);
    m.position.set(K.x, ISLAND_Y + K.h / 2, K.z); m.rotation.y = Math.atan2(K.ux, K.uz); m.castShadow = true; m.receiveShadow = true; g.add(m); }
}
// Graspiste mit geparkter Mustang (Live-Wunsch 30.12.2026: "auf der Godzilla-Insel muss es am Rand eine kleine Landebahn mit einer geparkten
// Mustang geben, damit man auch wieder wegkommt, wenn man per Fallschirm dort gelandet ist"). Tangential am Wiesenrand, weit ausserhalb von
// Godzillas Kreis (0,45 R); die Mustang landet ohnehin auf jeder Wiese (canLandHere), die Piste ist frei von Baeumen samt Anflug. Die Mustang
// steht am Suedende, Nase die Piste entlang; fliegt man selbst eine Mustang, fehlt sie (makeParkedPlane, wie auf jedem Vorfeld).
const gzBahnMat = new THREE.MeshLambertMaterial({ color: 0x86a556, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const gzMarkMat = new THREE.MeshLambertMaterial({ color: 0xf2f0e6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
function gzBahnBauen(g, cx, cz){
  const info = islandInfo(cx, cz); if(!info) return;
  const X = info.radius * GZ_BAHN.xf, L = GZ_BAHN.L, B = GZ_BAHN.B;
  const flach = (w, d, x, z, mat, y, seg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, seg || 1), mat); m.rotation.x = -Math.PI / 2;
    m.position.set(x, ISLAND_Y + y, z); m.receiveShadow = true; m.userData.deko = true; g.add(m); return m; };
  flach(B, L, X, 0, gzBahnMat, 0.03, 20);                                                        // Stuetzpunkte alle 10 m (gekruemmter Horizont)
  for(const s of [-1, 1]) for(let z = -L / 2 + 8; z <= L / 2 - 8; z += 16) flach(0.6, 7, X + s * (B / 2 - 0.8), z, gzMarkMat, 0.05);   // Randmarken
  for(const s of [-1, 1]) flach(B - 2, 1.4, X, s * (L / 2 - 1.5), gzMarkMat, 0.05);                 // Schwellen an beiden Enden
  const m = makeParkedPlane('Mustang');
  if(m){ m.position.set(X, ISLAND_Y, -L / 2 + GZ_BAHN.stand); m.rotation.y = Math.PI; g.add(m);   // yaw pi = Nase nach +z, die Piste entlang
    (g.userData.parked = g.userData.parked || []).push(m); g.userData.gzMustang = m; }
  (g.userData.parkPlaetze = g.userData.parkPlaetze || []).push({ nm: 'Mustang', x: X, z: -L / 2 + GZ_BAHN.stand, yaw: Math.PI, obj: m, gz: true });   // kulisseTauschen
}
// Y neben der Mustang: einsteigen (wie auf dem Vorfeld) – sie steht danach startklar am Pistenende, Nase die Piste entlang
const parkPlaneNearGz = parkPlaneNear;
parkPlaneNear = function(){
  const r = parkPlaneNearGz.apply(this, arguments); if(r) return r;
  if(!eva || eva.rover || eva.boat || eva.jet || locale !== 'earth' || !glbTemplates.Mustang) return null;
  const p = eva.group.position, pcx = Math.round(p.x / CELL), pcz = Math.round(p.z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const cx = pcx + dx, cz = pcz + dz, isl = islandCells.get(cx + ',' + cz), m = isl && isl.userData.gzMustang;
    if(!m || m.parent !== isl) continue;
    const info = islandInfo(cx, cz), wx = info.wx + m.position.x, wz = info.wz + m.position.z, d = Math.hypot(p.x - wx, p.z - wz);
    if(d < GZ_BAHN.ein) return { name: 'Mustang', x: wx, z: wz, dist: d, cx, cz };
  }
  return null;
};
const evaBoardParkedGz = evaBoardParked;
evaBoardParked = function(name, cx, cz){
  const r = evaBoardParkedGz.apply(this, arguments);
  const e = locale === 'earth' && A.inselAn(cx, cz), info = e && e.godzilla ? islandInfo(cx, cz) : null;
  if(info && name === 'Mustang' && MODEL_NAMES[currentModel] === 'Mustang'){
    state.pos.set(info.wx + info.radius * GZ_BAHN.xf, ISLAND_Y, info.wz - GZ_BAHN.L / 2 + GZ_BAHN.stand);
    state.quat.setFromEuler(new THREE.Euler(0, Math.PI, 0, 'YXZ'));
    state.vel.set(0, 0, 0); state.throttle = 0; state.onGround = true;
    planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat);
    if(typeof snapCamera === 'function') snapCamera();
  }
  return r;
};

// ============================================================================================================================
// Insel bauen: Stil merken (fuer makeHill, makeTower), Dorfhaeuser (makeHouse), Boden, Strassen, Baeume
// ============================================================================================================================
const buildIslandVorher = buildIsland;
buildIsland = function(cx, cz){
  const e = A.inselAn(cx, cz);
  bauStil = e ? e.stil : null; dorfBau = e ? islandBuildings(cx, cz) : null; bauNr = e ? e.nr : 0; bauZelle = [cx, cz];
  let g;
  try { g = buildIslandVorher.apply(this, arguments); } finally { bauStil = null; dorfBau = null; }
  if(!g || !e) return g;
  if(e.stil === 'wueste') for(const o of g.children) if(o.isMesh && o.material === grassMat) o.material = wuesteMat;
  seeBauen(g, cx, cz, islandInfo(cx, cz));
  if(e.godzilla){                                            // Insel 17: Bahn, Markierungen und Hafen weg
    for(let i = g.children.length - 1; i >= 0; i--){ const o = g.children[i]; if(o.isMesh && (o.material === runwayMat || o.material === lineMat)) g.remove(o); }
    if(g.userData.harbor){ g.remove(g.userData.harbor); g.userData.harbor = null; }
    baeumeBauen(g, cx, cz); gzBahnBauen(g, cx, cz); gzParkBauen(g, cx, cz); return g;
  }
  strassenBauen(g, cx, cz);
  laternenBauen(g, cx, cz);
  bahnLichter(g, cx, cz);
  baeumeBauen(g, cx, cz);
  return g;
};

// Alles, was schon mit den alten Huegeln gebaut oder gemerkt wurde, neu (wie weltNeu in Abschnitt 24)
for(const c of [_bldgCache, _rockCache, _xwpCache, _parkCache]) c.clear();
_baumCache.clear(); _dorfCache.clear(); _laternenCache.clear(); _seeCache.clear();
refreshIslands();
// Meeres-Kulisse nach dem Abstand zum Strand (Live-Wunsch 04.11.2026: "in der Inselmitte keine Wellen und nur leise die Moewen, vor allem in
// den Wolkenkratzerstaedten"; im Zug weder Moewen noch Wellen). Ersetzt updateAmbient der Engine: draussen wie bisher (Moewen bis
// Strandradius vom Ufer – Live-Wunsch 04.11.2026 "die Moewen sind rund um die Inseln", vorher pauschal AMB_GULL_R –, Wellen draussen laut); an Land laufen die Wellen bis KUL_WELLE m hinter der Strandkante aus, die Moewen sinken bis
// KUL_MOEWE m auf KUL_MOEWE_REST (Stadt KUL_MOEWE_STADT).
const KUL_WELLE = 70, KUL_MOEWE = 140, KUL_MOEWE_REST = 0.25, KUL_MOEWE_STADT = 0.08;
const glatt = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
updateAmbient = function(dt){
  if(!audioCtx || audioCtx.state !== 'running' || !window.FMS_AMB) return;
  if(!ambStarted){
    ambStarted = true;
    ambStart(window.FMS_AMB.gulls, (q, g) => { ambGullSrc = q; ambGullGain = g; });
    ambStart(window.FMS_AMB.ocean, (q, g) => { ambOceanSrc = q; ambOceanGain = g; });
  }
  if(!ambGullGain || !ambOceanGain) return;
  let gull = 0, ocean = 0;
  const imZug = !!(FS.zugFahrt && FS.zugFahrt());
  if(soundOn && locale === 'earth' && uwCamBlend < 0.3 && !imZug){
    const F = worldFocus(), y = eva ? eva.group.position.y : state.pos.y;
    if(y < AMB_MAX_Y){
      const hoehe = 1 - Math.max(0, Math.min(1, y / AMB_MAX_Y));
      let nah = 1e9, stadt = false, rand = 1;                             // Abstand zur Strandkante (innen negativ), Strandradius
      const pcx = Math.round(F.x / CELL), pcz = Math.round(F.z / CELL);
      for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
        const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
        const d = Math.hypot(F.x - info.wx, F.z - info.wz) - info.radius * 1.12;
        if(d < nah){ nah = d; rand = info.radius * 1.12; const e = A.inselAn(pcx + dx, pcz + dz); stadt = !!(e && e.stadt); }
      }
      if(nah >= 0){                                                       // auf dem Wasser: wie bisher
        const gRoh = 1 - Math.max(0, Math.min(1, nah / AMB_GULL_R));
        gull = (1 - glatt(nah / rand)) * AMB_GULL_VOL * hoehe;          // Moewen rund um die Insel: aus nach so viel Wasser wie Strand bis Mitte
        ocean = (0.33 + 0.67 * (1 - gRoh)) * AMB_MEER_VOL * hoehe;
      } else {                                                            // an Land: nach innen leiser
        const innen = -nah, rest = stadt ? KUL_MOEWE_STADT : KUL_MOEWE_REST;
        gull = (1 - (1 - rest) * glatt(innen / KUL_MOEWE)) * AMB_GULL_VOL * hoehe;
        ocean = 0.33 * (1 - glatt(innen / KUL_WELLE)) * AMB_MEER_VOL * hoehe;
      }
    }
  }
  const k = Math.min(1, AMB_RATE * dt);
  ambGullGain.gain.value += (gull - ambGullGain.gain.value) * k;
  ambOceanGain.gain.value += (ocean - ambOceanGain.gain.value) * k;
};
FS.inselwelt = { wegweiserZiele, namensSchild, wuesteMat, STECKBRIEF, BAUM, inselBaeume, trifftBaum, dorfVon, aufStrasse, inselLaternen, seeVon, seeBei, TIERE, tiere, _tierVorlagen: tierVorlagen,
  seeProfil, seeLeben, SEE: { SEE_Y, SEE_STEH, SEE_SCHWIMM, SEE_TIEF }, seeKreise: SEE_KREISE, schanzeBei, aufSand, SCHANZE, KICKER };
FS.inselwelt.neuRechnen = () => { for(const c of [_bldgCache, _rockCache, _xwpCache, _parkCache]) c.clear();
  _baumCache.clear(); _dorfCache.clear(); _laternenCache.clear(); _seeCache.clear(); refreshIslands(); };
// Konsole: FS_NEU.tierInfo() – wie viele Tiere je Art in der Welt sind und wie viele Vorlagen geladen
// Rallyweg oder Rampe unter einem Weltpunkt, mit Rand (stadtleben.js: Hunde nicht auf die Wege)
FS.inselwelt.aufRally = (x, z, rand) => { const h = dorfHier(x, z); return !!h && aufSandLokal(h.d, h.lx, h.lz, rand || 0); };
// Parkplatz-Zufahrt ueber die ganze Parkplatzseite (31.12.2026, Live-Wunsch "der Parkplatz passt noch nicht ganz, ggf. die Laterne versetzen,
// damit beide Seiten verbunden sind und die Linien besser passen"): auto.js gibt die Querlage der Parkplatzseite (von, bis, quer zur Zufahrt,
// ab ihrer Mittellinie) vor dem Bau der Insel. Die Strassenlinien bekommen damit eine Luecke ueber die ganze Breite, die Laterne dort rueckt
// zur Seite (inselLaternen). Nur, wenn dort nichts steht und die Zufahrt in ganzer Breite auf die Strasse trifft.
FS.inselwelt.zufahrtBreit = (cx, cz, von, bis) => {
  const d = dorfVon(cx, cz), s = d && d.strassen.find(q => q.pp); if(!s) return false; if(s.ppBreit) return true;
  const l = Math.hypot(s.bx - s.ax, s.bz - s.az); if(l < 1 || bis - von <= s.b) return false;
  const ux = (s.bx - s.ax) / l, uz = (s.bz - s.az) / l, nx = -uz, nz = ux, m = (von + bis) / 2, b = bis - von;
  const N = { ax: s.ax + nx * m, az: s.az + nz * m, bx: s.bx + nx * m, bz: s.bz + nz * m, b };
  const list = islandBuildings(cx, cz) || [];
  if(list.some(q => q.type !== 'hill' && !(q.dorf && q.dorf.art === 'feuerwehr') && abstandStrecke(q.x, q.z, N) < b / 2 + (q.hw || 8))) return false;
  for(const v of [-1, 1]){ const x = N.bx + nx * v * (b / 2 - 0.3), z = N.bz + nz * v * (b / 2 - 0.3);           // beide Ecken am Strassenende auf der Strasse
    if(!d.strassen.some(o => o !== s && abstandStrecke(x, z, o) < o.b / 2)) return false; }
  Object.assign(s, N, { ppBreit: true }); _laternenCache.delete(cx + ',' + cz);
  return true;
};
FS.tiere = tiere;                                          // fuer auto.js (das Feuerwehrauto haelt vor Tieren)
FS.tierInfo = () => { const n = {}; for(const t of tiere) n[t.art] = (n[t.art] || 0) + 1; return { tiere: n, vorlagen: Object.keys(tierVorlagen).filter(k => tierVorlagen[k].tpl) }; };
})();
