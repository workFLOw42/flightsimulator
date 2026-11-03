// Flugspiel – Inselwelt, Phase 3 (INSELWELT_KONZEPT.md): die 16 Inseln bekommen einen Steckbrief und sehen nach ihrem Stil aus.
// Laedt nach flugspiel_neu.js (braucht FS_NEU.archipel aus Abschnitt 24) und vor fgr.js/passagiere.js ist egal.
//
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
  2: { stil: 'europa' },
  3: { stil: 'asien', fuji: true },
  4: { stil: 'asien' },                // Stadt (asiatisch, Kronen)
  5: { stil: 'europa', fuji: true },
  6: { stil: 'wueste' },
  7: { stil: 'asien' },
  8: { stil: 'wueste' },
  9: { stil: 'europa' },               // Stadt (modern europaeisch)
  10: { stil: 'asien', fuji: true },
  11: { stil: 'wueste', fuji: true },
  12: { stil: 'europa', fuji: true },
  13: { stil: 'asien', fuji: true },
  14: { stil: 'wueste' },
  15: { stil: 'wueste' },              // Stadt (Wuestenstadt)
  16: { stil: 'europa', fuji: true },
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
  const r = Math.min(75, R * 0.38, R * 0.55 - 35); if(r < 30) return null;
  const h = Math.min(60, Math.max(20, r * 0.8)), x = side * R * 0.55;
  for(const z of [0, 45, -45, 90, -90]){
    if(Math.hypot(x, z) + r > R * 0.95) continue;
    if(rl && Math.hypot(rl.x - x, rl.z - z) < r + PAD_R + 10) continue;
    return { x, z, r1: (r - 30) / 50, r2: (h - 20) / 40, type: 'hill', fuji: true, rFuji: r };
  }
  return null;
}
// Bauwerksliste: alle alten Huegel weg, auf den Fuji-Inseln ein Fuji (und die Haeuser, die darin stuenden, auch weg)
const islandBuildingsVorher = islandBuildings;
islandBuildings = function(cx, cz){
  const key = cx + ',' + cz;
  if(_bldgCache.has(key)) return _bldgCache.get(key);
  const list = islandBuildingsVorher.apply(this, arguments);
  const e = list && A.inselAn(cx, cz);
  if(!e) return list;
  for(let i = list.length - 1; i >= 0; i--) if(list[i].type === 'hill') list.splice(i, 1);
  if(e.fuji && !e.stadt){
    const f = fujiPlatz(cx, cz);
    if(f){
      for(let i = list.length - 1; i >= 0; i--) if(Math.hypot(list[i].x - f.x, list[i].z - f.z) < f.rFuji + 12) list.splice(i, 1);
      list.push(f);
    }
  }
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
function bunt(teile){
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
  GETEILT.add(out);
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
const STADT_BAUM = { europa: 'laub', asien: 'kirsche', wueste: 'palme' };
const baumMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const baumGeo = {};
const geoVon = (art) => baumGeo[art] || (baumGeo[art] = BAUM[art].bau());

// Baumliste einer Insel (lokal zur Inselmitte), deterministisch aus der Kachelzelle (Salt ab 5000, jenseits aller Engine-Bereiche); Masse nur aus der Bauwerksliste (Schaetzwerte),
// nicht aus dem fertigen Bau – sonst haenge sie davon ab, ob die Insel schon einmal gebaut war
const _baumCache = new Map();
function inselBaeume(cx, cz){
  const key = cx + ',' + cz;
  if(_baumCache.has(key)) return _baumCache.get(key);
  const info = islandInfo(cx, cz), e = info && A.inselAn(cx, cz);
  let out = null;
  if(e){
    out = [];
    const R = info.radius, pk = parkLocal(cx, cz), rl = rocketLocal(cx, cz), list = islandBuildings(cx, cz) || [];
    const S = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null, stegW = S ? Math.atan2(S.rz, S.rx) : -Math.PI / 2;
    const ziel = Math.round(R * (e.stadt ? 0.06 : 0.22));
    for(let i = 0; i < ziel * 5 && out.length < ziel; i++){
      const a = cellRnd(cx, cz, 5000 + i * 3) * Math.PI * 2, rr = R * (0.15 + 0.75 * Math.sqrt(cellRnd(cx, cz, 5001 + i * 3)));
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if(Math.abs(x) < 30) continue;                                                     // Landebahn samt Anflug
      if(pk && inParkLocal(pk, x, z, 12)) continue;                                      // Vorfeld und Rollweg
      const dw = Math.atan2(Math.sin(a - stegW), Math.cos(a - stegW));
      if(Math.abs(dw) < 0.3 && rr > R * 0.55) continue;                                  // Steg und Hafen
      if(rl && Math.hypot(x - rl.x, z - rl.z) < PAD_R + 10) continue;                    // Raketenrampe
      let frei = true;
      for(const b of list){
        if(b.type === 'hill'){ if(Math.hypot(x - b.x, z - b.z) < 30 + b.r1 * 50 + 4){ frei = false; break; } continue; }
        const hw = b.type === 'tower' ? 13 : 8;
        if(Math.abs(x - b.x) < hw + 4 && Math.abs(z - b.z) < hw + 4){ frei = false; break; }
      }
      if(!frei) continue;
      if(out.some(t => Math.hypot(t.x - x, t.z - z) < 4.5)) continue;
      const mix = BAUM_MIX[e.stil] || BAUM_MIX.europa, w = cellRnd(cx, cz, 5002 + i * 3);
      const art = e.stadt ? STADT_BAUM[e.stil] : (w < mix[0][1] ? mix[0][0] : mix[1][0]);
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
  return locale === 'earth' && trifftBaum(x, y, z);
};

// ============================================================================================================================
// Insel bauen: Stil merken (fuer makeHill), Boden, Baeume
// ============================================================================================================================
const buildIslandVorher = buildIsland;
buildIsland = function(cx, cz){
  const e = A.inselAn(cx, cz);
  bauStil = e ? e.stil : null;
  let g;
  try { g = buildIslandVorher.apply(this, arguments); } finally { bauStil = null; }
  if(!g || !e) return g;
  if(e.stil === 'wueste') for(const o of g.children) if(o.isMesh && o.material === grassMat) o.material = wuesteMat;
  baeumeBauen(g, cx, cz);
  return g;
};

// Alles, was schon mit den alten Huegeln gebaut oder gemerkt wurde, neu (wie weltNeu in Abschnitt 24)
for(const c of [_bldgCache, _rockCache, _xwpCache]) c.clear();
_baumCache.clear();
refreshIslands();
FS.inselwelt = { STECKBRIEF, BAUM, inselBaeume, trifftBaum };
})();
