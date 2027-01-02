// Flugspiel – Autos (neue Fahrzeugklasse, Live-Wunsch 04.11.2026): Feuerwehrauto und Porsche 911.
// Laedt als letztes Skript (nach ringe.js); Modelle: makeFireTruck der Engine, porsche_glb.js (PORSCHE_GLB).
//
//   Auf jeder Insel mit Flughafen steht eine Feuerwehr (inselwelt.js: im Dorf das erste Haus an der Zufahrt hinter dem Vorfeld, in der
//   Stadt am anderen Ende des Vorfelds; rote Halle, Schild, Wegweiser "Feuerwehr"). Dahinter parken das Feuerwehrauto und daneben der
//   Porsche. Y daneben (Ring: rot bzw. blau) = einsteigen – das Auto am Haus ist dann weg, wie bei den Flugzeugen. Y im Stand =
//   aussteigen (neben der Fahrertuer), das Auto bleibt dort; steigt man in ein anderes desselben Typs, faehrt das alte heim.
//   Steuern: Standard-Schubkontrolle (rechter Stick / W,S in 10-%-Stufen, Balken wie Zug und Frachtschiff), linker Stick lenkt,
//   X (C) halten = bremsen, laenger = rueckwaerts; losgelassen weiter mit der jetzigen Fahrt. Feuerwehr 80 km/h, Porsche 120 km/h (31.12.2026, vorher 50/100).
//   Faehrt ueber Strassen, Wiesen, Sand – nicht ins Wasser. Gegen Haeuser, Baeume, Laternen, Menschen, Tiere, Feuer: bleibt stehen,
//   mit einem (leiseren) Crash-Geraeusch.
//   Feuerwehr: B = Wasserstrahl (Wasser ohne Ende). Brennt es auf der Insel: Blaulicht und ein leises Tatuetata (leiser als die
//   Standard-Sirene; im Auto keine andere Sirene). Radar: die Feuer der Insel (rot). Faehrt man Feuerwehr, bricht auf der Insel ab und
//   zu ein kleines Feuer aus. Porsche: lackiert wie der Eurofighter (blau, rot, graue Akzente); nachts leuchten seine Lichter.
//   Feuer bekommen eine Grenze (ein Flammenring am Rand, damit sie sichtbar ist): weder hineinlaufen noch -fahren; geloescht = weg.
//
// Technisch ist das Auto, in dem man sitzt, eva.rover (wie der Rover auf Mond/Mars): Kamera, HUD, Eingaben, Ringe aus. Eigene Physik
// (updateRover ersetzt, wenn eva.rover ein Auto ist: userData.autoTyp).
(function(){
'use strict';
const FS = window.FS_NEU; if(!FS){ console.warn('auto.js: FS_NEU fehlt'); return; }

const TYP = {
  feuer:   { VMAX: 80 / 3.6,  ACC: 3.2, VERZ: 1.4, BREMS: 7, RUECK: 10 / 3.6, LENK: 0.85, HALB: { b: 1.5, l: 4.3 },  SITZ: 2.4, ring: 'feuerwehrauto', feuer: true },
  porsche: { VMAX: 120 / 3.6, VMAX_GLEIS: 200 / 3.6, ACC: 7, VERZ: 1.8, BREMS: 9, RUECK: 12 / 3.6, LENK: 1.1,  HALB: { b: 0.95, l: 2.15 }, SITZ: 1.1, ring: 'feuerwehrauto', feuer: false,
             DRIFT: { AB: 80 / 3.6, HAFT: 2.9, EXTRA: 0.42 } },   // roter Ring: Farbe fuer alle Autos (Live-Wunsch 04.11.2026)
  // Skateboard (01.01.2027): erst 20 km/h, dann 100, nach dem Ausprobieren "80 km sind fein"; Ring wie das Surfbrett; SITZ = Deckhoehe (skateLaden misst nach)
  skate:   { VMAX: 80 / 3.6, VMAX_GLEIS: 160 / 3.6, ACC: 6, VERZ: 1.2, BREMS: 9, RUECK: 8 / 3.6, LENK: 1.7, HALB: { b: 0.3, l: 0.5 }, SITZ: 0.12, ring: 'surf', feuer: false, skate: true }
};
const AU = { STEHT: 0.5, RAND_EIN: 2.2, STRAHL_T: 2.5, STRAHL_WEIT: 22, LOESCH_R: 14, HEIM_WEIT: 2500,
  SIRENE: 0.027, SIRENE_WEIT: 400, CRASH: 0.6, FEUER_AB: [35, 70], FEUER_KLEIN: 0.5 };   // Sirene 60 % der Standard (0,045), Crash 60 % des Flugzeugs
const FEUER = { R: 25.5, RING: 24, N: 24, H: 10 };          // Grenze (m um die Mitte), Flammenring, Flammen, Hoehe der Grenze
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
// Sand (Live-Wunsch 30.12.2026: "mehr Staub, das Driften sehr viel staerker, ohne dass das Auto komplett ausbricht; bremsen und lenken:
// quer stellen"): ab AB rutscht das Heck mit (EXTRA), die Fahrtrichtung folgt der Nase nur mit HAFT, hoechstens MAX schraeg (rad).
// Bremse + Lenken: QUER (fast 90 Grad). Bremsen auf Sand schwaecher (BREMS), Rutschen kostet weniger Tempo (VERLUST).
// Kuppensprung (31.12.2026): Schwerkraft, Mindesttempo, Steigen ab (m/s) und mindestens so lange (s), Absprung hoechstens, Boden darunter ab (m), Landeschlag ab (m/s)
const KUPPE = { G: 12, VMIN: 7, VY_AB: 1.5, STEIG_T: 0.12, VY_MAX: 9, AB: 0.12, SCHLAG: 5 };
const SAND = { AB: 5, EXTRA: 0.75, HAFT: 2.1, MAX: 0.85, BREMS: 0.55, VERLUST: 1.4, QUER: { AB: 2.5, EXTRA: 2.6, HAFT: 0.55, MAX: 1.6 } };
let _skY = null;                                           // Skateboard rechnet gerade: Hoehe des Bretts (SKF, skateSchritt)
let _genauAn = false, _imTreffer = false;    // genaue Grenzen an (Auto, zu Fuss) · gerade in der Engine-Pruefung (dort gilt die islandBuildings-Kopie)

// ---- Modelle --------------------------------------------------------------------------------------------------------------------
// Feuerwehrauto: makeFireTruck der Engine (~8 m) plus Blaulicht und Duese, Lage aus dem Modell (Front -z)
const blauAn = new THREE.MeshBasicMaterial({ color: 0x3f7bff }), blauAus = new THREE.MeshLambertMaterial({ color: 0x1b2a55 });
const BLAU_GEO = new THREE.BoxGeometry(0.55, 0.26, 0.32);
let _vermessen = null, _vermessenVon = null;
function vermessen(t){
  if(_vermessen && _vermessenVon === truckTemplate) return _vermessen;
  t.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(t), v = new THREE.Vector3();
  let yVorn = bb.min.y, yHint = bb.min.y;
  t.traverse(o => { if(!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position;
    for(let i = 0; i < p.count; i += 3){ v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if(v.z < bb.min.z + 2.2) yVorn = Math.max(yVorn, v.y); else yHint = Math.max(yHint, v.y); } });
  const M = { vorn: bb.min.z, yVorn, yHint };
  if(truckTemplate){ _vermessen = M; _vermessenVon = truckTemplate; }
  return M;
}
function feuerModell(){
  const g = new THREE.Group(), t = makeFireTruck(); g.add(t);
  const M = vermessen(t);
  const blau = [-1, 1].map(s => { const m = new THREE.Mesh(BLAU_GEO, blauAus); m.position.set(s * 0.45, M.yVorn + 0.13, M.vorn + 1.4); g.add(m); return m; });
  g.userData.blau = blau; g.userData.glb = !!truckTemplate;
  g.userData.duese = new THREE.Vector3(0, Math.max(M.yVorn, M.yHint) + 0.3, M.vorn + 2.6);
  return g;
}
// Porsche: Vorlage aus porsche_glb.js – auf 4,29 m Laenge, Front nach -z, Raeder auf y = 0. Karosserie (Material "material", weiss)
// wie der Eurofighter: Rumpf blau, aussen (Kotfluegel) und Heckfluegel rot, oben in der Mitte ein grauer Streifen (wie die grauen
// Ruder). Lichter: Eigenleuchten nachts (FS.nacht), keine Lichtkegel.
const PO = { L: 4.29, BLAU: 0x1f4fbf, ROT: 0xc8202a, GRAU: 0x5a5f66, vorlage: null, laedt: false, licht: [] };
const PO_LICHT = { head_light1: 0xfff4d6, lights_glass1: 0xfff4d6, detail_glass_cle1: 0xfff4d6, detail_glass_amb1: 0xffb347,
  Color_E01: 0xffe066, tail_light2: 0xff2a2a, detail_glass_red1: 0xff2a2a, reverse_light2: 0x000000 };
const PO_LACK = new Set(['material', 'body2', 'body_2', 'matte_colors2', 'frame2']);
function porscheLaden(){
  if(PO.vorlage || PO.laedt || !window.PORSCHE_GLB || !THREE.GLTFLoader) return;
  PO.laedt = true;
  const b = atob(window.PORSCHE_GLB.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    const o = gl.scene; o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3()), k = PO.L / sz.z;
    const W = sz.x / 2, H = sz.y, L = sz.z / 2, c0 = bb.getCenter(new THREE.Vector3());
    const blau = new THREE.Color(PO.BLAU), rot = new THREE.Color(PO.ROT), grau = new THREE.Color(PO.GRAU), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    const hol = ['getX', 'getY', 'getZ', 'getW'], neu = new Map();
    o.traverse(m => {
      if(!m.isMesh || !m.material) return;
      m.castShadow = true; m.frustumCulled = false;
      const name = m.material.name;
      if(PO_LICHT[name] !== undefined){ if(!neu.has(m.material)){ const l = m.material.clone(); l.emissive = new THREE.Color(PO_LICHT[name]); l.emissiveIntensity = 0; neu.set(m.material, l); PO.licht.push(l); } m.material = neu.get(m.material); return; }
      if(!PO_LACK.has(name)) return;                         // weisse Karosserie (body2/body_2/matte_colors2: Teile mit weissem Atlas)
      // je Dreieck eigene Ecken und eine Farbe nach Lage (Modellmass, Mitte c0): wie euroVorbereiten der Engine
      const g0 = m.geometry, idx = g0.index, nn = idx ? idx.count : g0.attributes.position.count, g = new THREE.BufferGeometry();
      for(const [an, a] of Object.entries(g0.attributes)){ const ks = a.itemSize, arr = new Float32Array(nn * ks);
        for(let i = 0; i < nn; i++){ const j = idx ? idx.getX(i) : i; for(let q = 0; q < ks; q++) arr[i * ks + q] = a[hol[q]](j); }
        g.setAttribute(an, new THREE.BufferAttribute(arr, ks)); }
      const p = g.attributes.position, col = new Float32Array(p.count * 3), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
      for(let i = 0; i < p.count; i += 3){ let ax = 0, ay = 0, az = 0;
        for(let q = 0; q < 3; q++){ v.fromBufferAttribute(p, i + q).applyMatrix4(m.matrixWorld).sub(c0); ax += Math.abs(v.x) / 3; ay += (v.y + H / 2) / 3; az += v.z / 3; }
        const a3 = v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld), b3 = n.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld).sub(a3);
        const c3 = new THREE.Vector3().fromBufferAttribute(p, i + 2).applyMatrix4(m.matrixWorld).sub(a3), oben = b3.cross(c3).normalize().y;
        const fluegel = az < -L * 0.72 && ay > H * 0.72;                           // Heckfluegel (hinten = -z im Modell)
        c.copy(fluegel || (ax > W * 0.8 && ay < H * 0.55) ? rot : (Math.abs(oben) > 0.6 && ax < W * 0.22 && ay > H * 0.45 ? grau : blau));   // rot: Heckfluegel, untere Flanken
        for(let q = 0; q < 3; q++) col.set([c.r, c.g, c.b], (i + q) * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if(!g.attributes.normal) g.computeVertexNormals();
      m.geometry = g;
      if(!neu.has(m.material)){ const l = m.material.clone(); l.vertexColors = true; l.map = null; if(l.color) l.color.set(0xffffff); l.metalness = 0.25; l.roughness = 0.45; l.needsUpdate = true; neu.set(m.material, l); }
      m.material = neu.get(m.material);
    });
    o.position.sub(c0); const w = new THREE.Group(); w.add(o); w.scale.setScalar(k); w.rotation.y = Math.PI;   // Front (+z im Modell) nach -z
    const h = new THREE.Group(); h.add(w); h.updateMatrixWorld(true);
    const bb2 = new THREE.Box3().setFromObject(h); w.position.y = -bb2.min.y;
    PO.vorlage = h;
    stellAuffrischen();
  }, (e) => { console.warn('Porsche-GLB', e); PO.laedt = false; });
}
const poErsatzMat = new THREE.MeshLambertMaterial({ color: PO.BLAU });
function porscheModell(){
  porscheLaden();
  const g = new THREE.Group();
  if(PO.vorlage){ g.add(PO.vorlage.clone(true)); g.userData.glb = true; }
  else { const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 4.29), poErsatzMat); m.position.y = 0.65; g.add(m); g.userData.glb = false; }
  return g;
}
// Skateboard (Live-Wunsch 01.01.2027: "laufen zieht sich zu lange"): "Skateboard Free" von Daniel Moon (Sketchfab, CC-BY-4.0), dezimiert auf
// ~5400 Dreiecke (C:\tmp\glbtool dezimieren.mjs, ohne Normalen/UV – hier neu berechnet). Die Kick-Animation des Modells steht auf Bild 0
// (Brett flach), die Teile werden je Material zu einem Mesh zusammengefasst (20 Boards je Insel: wenige Zeichenaufrufe). SK.L m lang,
// Rollen auf y = 0, laengs z. Die Gruppe hat innen einen Drehpunkt (userData.dreh) auf halber Hoehe: um ihn dreht sich das Brett beim Trick.
// Geparkt (im Ring) SK.GROSS mal so gross (Live-Wunsch 01.01.2027: "sonst sieht man es nicht, erst wenn man Y drueckt normal"; erst 3x,
// nach dem Ausprobieren "5mal groesser ist besser")
// Fuesse: der Clip 'skate' steht die Zehen ~9 cm ueber dem Ursprung und die Fuesse ~7 cm zur Zehenseite (gemessen, faelle_fuesse.cjs) – SK.FUSS gleicht das aus
const SK = { L: 0.9, vorlage: null, laedt: false, oben: 0.12, GROSS: 5, FUSS: { x: -0.07, y: -0.09, z: 0.02 } };
function skateLaden(){
  if(SK.vorlage || SK.laedt || !window.SKATE_GLB || !THREE.GLTFLoader) return;
  SK.laedt = true;
  const b = atob(window.SKATE_GLB.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    const o = gl.scene;
    if(gl.animations && gl.animations[0]){ const mx = new THREE.AnimationMixer(o); mx.clipAction(gl.animations[0]).play(); mx.setTime(0); }
    o.updateMatrixWorld(true);
    const teile = new Map(), v = new THREE.Vector3();
    o.traverse(m => { if(!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
      const p = m.geometry.attributes.position, idx = m.geometry.index; let T = teile.get(m.material); if(!T){ T = { pos: [], idx: [] }; teile.set(m.material, T); }
      const off = T.pos.length / 3; for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); T.pos.push(v.x, v.y, v.z); }
      if(idx) for(let i = 0; i < idx.count; i++) T.idx.push(off + idx.getX(i)); else for(let i = 0; i < p.count; i++) T.idx.push(off + i); });
    const w = new THREE.Group();
    for(const [mat, T] of teile){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); g.setIndex(T.idx); g.computeVertexNormals();
      const mm = mat.clone(); if('metalness' in mm) mm.metalness = 0.1; if('roughness' in mm) mm.roughness = 0.7; mm.side = THREE.DoubleSide;
      const me = new THREE.Mesh(g, mm); me.castShadow = true; me.receiveShadow = true; w.add(me); }
    const bb = new THREE.Box3().setFromObject(w), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const laengsX = sz.x > sz.z, k = SK.L / Math.max(sz.x, sz.z);
    w.position.set(-c.x, -bb.min.y, -c.z);
    const s = new THREE.Group(); s.add(w); s.scale.setScalar(k); if(laengsX) s.rotation.y = Math.PI / 2;
    SK.oben = sz.y * k; TYP.skate.SITZ = SK.oben;
    SK.vorlage = s;
    stellAuffrischen();
  }, (e) => { console.warn('Skateboard-GLB', e); SK.laedt = false; });
}
const skErsatzMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
function skateModell(){
  skateLaden();
  const g = new THREE.Group(), dreh = new THREE.Group(), h = SK.oben / 2; dreh.position.y = h; g.add(dreh);
  if(SK.vorlage){ const m = SK.vorlage.clone(true); m.position.y = -h; dreh.add(m); g.userData.glb = true; }
  else { const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, SK.L), skErsatzMat); m.position.y = 0.1 - h; dreh.add(m); g.userData.glb = false; }
  g.userData.dreh = dreh;
  return g;
}
function autoModell(typ){
  const g = typ === 'feuer' ? feuerModell() : typ === 'skate' ? skateModell() : porscheModell();
  g.userData.autoTyp = typ;
  g.traverse(o => { if(o.isMesh) o.castShadow = true; });
  return g;
}
function blaulicht(g, an, t){ const B = g && g.userData.blau; if(!B) return; const k = Math.floor(t * 6) % 2;
  B[0].material = an && k === 0 ? blauAn : blauAus; B[1].material = an && k === 1 ? blauAn : blauAus; }

// ---- Feuerwehr je Insel: Haus (inselwelt.js art 'feuerwehr'), Stellplaetze dahinter (lokal), geprueft gegen alles Feste -------------
function freiLokal(info, x, z, yaw, H){
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for(const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]){
    const lx = a * (H.b + 0.6), lz = b * (H.l + 0.6), wx = info.wx + x + lx * c + lz * s, wz = info.wz + z - lx * s + lz * c;
    if(!isOnLand(wx, wz) || hitsBuilding(wx, ISLAND_Y + 1, wz, false) || hitsBuilding(wx, ISLAND_Y + 3.2, wz, false)) return false;
    if(FS.aufGleis && FS.aufGleis(wx, wz, 2)) return false;
  }
  return true;
}
const _wache = new Map();
function wache(cx, cz){
  const key = cx + ',' + cz; if(_wache.has(key)) return _wache.get(key);
  const info = islandInfo(cx, cz), list = info && islandBuildings(cx, cz);
  const Hs = list && list.find(b => b.dorf && b.dorf.art === 'feuerwehr');
  let W = null;
  _wache.set(key, null);                                       // waehrend der Suche (hitsBuilding fragt die Stellplaetze ab)
  if(Hs){
    const dr = Hs.dorf.dreh, vx = Math.sin(dr), vz = Math.cos(dr), qx = Math.cos(dr), qz = -Math.sin(dr);   // vorn (Tor) und laengs der Front
    const yaw = Math.atan2(-qx, -qz), TF = TYP.feuer.HALB, TP = TYP.porsche.HALB;
    const hw = Hs.hw + 3 + TF.b + 0.8;                                                                       // Haus-Grenze (+3) und Abstand
    for(const [hinten, seit] of [[hw, 0], [hw + 3, 0], [hw + 6, 0], [hw, 6], [hw, -6], [hw + 3, 6], [hw + 3, -6]]){
      const x = Hs.x - vx * hinten + qx * seit, z = Hs.z - vz * hinten + qz * seit;
      if(!freiLokal(info, x, z, yaw, TF)) continue;
      const P = { feuer: { x, z, yaw } };
      // Porsche daneben (laengs gleich ausgerichtet): weiter weg vom Haus, sonst seitlich
      // Abstand so, dass sich die Einstiegsringe (Auto + RAND_EIN) nicht ueberlagern (Live-Befund 04.11.2026)
      const ab = TF.b + TP.b + 2 * AU.RAND_EIN + 0.8, rx = Math.cos(yaw), rz = -Math.sin(yaw);
      for(const [d, l] of [[ab, 0], [-ab, 0], [ab, 3], [-ab, 3], [ab, -3], [-ab, -3]]){
        const px = x + rx * d - Math.sin(yaw) * l, pz = z + rz * d - Math.cos(yaw) * l;
        if(Math.hypot(px - Hs.x, pz - Hs.z) < hinten - 0.5) continue;                                        // nicht naeher am Haus als das Feuerwehrauto
        if(freiLokal(info, px, pz, yaw, TP)){ P.porsche = { x: px, z: pz, yaw }; break; }
      }
      W = { key, cx, cz, haus: { x: Hs.x, z: Hs.z }, P, info }; break;
    }
  }
  _wache.set(key, W);
  return W;
}
FS.feuerwehrWache = wache;
// Porsche und Skateboards auf jeder Insel (Live-Wunsch 31.12.2026: "die grossen Staedte brauchen mehr Porsche, 10 gleichmaessig parkend";
// 01.01.2027: "verteile doch noch ein paar auf den anderen und auch die Skateboards, vielleicht 20 Stueck, so dass es mit den 10 Porsche
// gleichmaessig verteilt ist", "aber natuerlich nicht auf einer Rallystrecke und nicht mitten auf den Asphaltstrassen"):
// VERT.PO + VERT.SK Plaetze gleichmaessig ueber das ganze Wegenetz (Strassen, im Dorf auch die Erdwege ohne Langstrecke), jeder dritte
// ein Porsche. Je Platz neben dem Weg, laengs, nicht auf einer Strasse, einem Erdweg, einer Rampe oder Landezone, nicht auf Landebahn,
// Vorfeld, See, Huegel oder an der Feuerwache; sonst ein Stueck weiter. Wie an der Wache: einsteigen = der Platz ist leer, nimmt man ein
// anderes desselben Typs, kehrt das alte heim.
// PO 0 (Live-Wunsch 01.01.2027 abends, Ruckeln in der Naehe: "wir nehmen die geparkten Porsche wieder weg"; jeder Porsche sind viele Teile)
// SK 0 (Live-Wunsch 01.01.2027 abends: "und auch die Skateboards" weg; dafuer D-Pad links = Skateboard unter den Fuessen, skateRufen)
const VERT = { PO: 0, SK: 0, GODZI_SK: 0, GODZI_PLATZ: 0 }; // Godzilla-Insel (kein Dorf): im Ring um die Mitte, dazu auf dem Funpark-Platz
const _vert = new Map();
function abSt(px, pz, s){ const vx = s.bx - s.ax, vz = s.bz - s.az, l2 = vx * vx + vz * vz, t = l2 ? klemme(((px - s.ax) * vx + (pz - s.az) * vz) / l2, 0, 1) : 0;
  return Math.hypot(px - s.ax - vx * t, pz - s.az - vz * t); }
function verteilung(cx, cz){
  const key = cx + ',' + cz; if(_vert.has(key)) return _vert.get(key);
  const IW = FS.inselwelt, d = IW && IW.dorfVon && IW.dorfVon(cx, cz), info = islandInfo(cx, cz);
  const ei = FS.archipel && FS.archipel.inselAn ? FS.archipel.inselAn(cx, cz) : null;
  if(ei && ei.godzilla && info){                              // Godzilla-Insel (Live-Wunsch 01.01.2027: "auch ein paar Skateboards"): kein Dorf, auf der Wiese im Ring
    const V = { po: [], sk: [] }, H = TYP.skate.HALB; _vert.set(key, V);
    for(let k = 0; k < VERT.GODZI_PLATZ; k++){ const w = (k + 0.5) / VERT.GODZI_PLATZ * Math.PI * 2, x = Math.cos(w) * 45, z = Math.sin(w) * 45;   // Funpark-Platz
      if(evaFootY(info.wx + x, info.wz + z) <= ISLAND_Y + 0.25 && freiLokal(info, x, z, w, H)) V.sk.push({ x, z, yaw: w, key: key + '#gp' + k }); }
    for(let k = 0; k < VERT.GODZI_SK; k++) for(const rr of [0.6, 0.56, 0.52, 0.48]){ const w = (k + 0.5) / VERT.GODZI_SK * Math.PI * 2, x = Math.cos(w) * info.radius * rr, z = Math.sin(w) * info.radius * rr, yaw = w;
      const wx = info.wx + x, wz = info.wz + z; if((typeof ueberSee === 'function' && ueberSee(wx, wz)) || evaFootY(wx, wz) > ISLAND_Y + 0.25 || !freiLokal(info, x, z, yaw, H)) continue;
      V.sk.push({ x, z, yaw, key: key + '#gz' + k }); break; }
    return V;
  }
  if(!d || !info) return { po: [], sk: [] };                  // Strassen noch nicht angelegt: nichts merken, spaeter nochmal
  const V = { po: [], sk: [] }; _vert.set(key, V);
  if(!d.strassen || !d.strassen.length) return V;
  const netz = d.strassen.filter(s => !s.pp).concat(d.beton ? [] : (d.sand || []).filter(q => q.art === 'weg' && !q.oval));
  const S = netz.map(s => ({ s, l: Math.hypot(s.bx - s.ax, s.bz - s.az) })).filter(q => q.l > 0.5), ges = S.reduce((a, q) => a + q.l, 0);
  if(ges < 10) return V;
  const stelle = (u) => { let r = ((u % ges) + ges) % ges; for(const q of S){ if(r <= q.l) return { q, t: r }; r -= q.l; } const q = S[S.length - 1]; return { q, t: q.l }; };
  const alle = d.strassen.concat(d.sand || []), rwHalb = Math.min(260, info.radius * 1.4) / 2;
  const pk = typeof parkLocal === 'function' ? parkLocal(cx, cz) : null, W = wache(cx, cz), wp = W ? Object.values(W.P) : [];
  const frei = (x, z, yaw, H) => {
    if(Math.abs(x) < 12 + H.l + 8 && Math.abs(z) < rwHalb + 15) return false;                   // Landebahn samt Rand
    if(pk && typeof inParkLocal === 'function' && inParkLocal(pk, x, z, 6)) return false;         // Vorfeld
    if(wp.some(p => Math.hypot(p.x - x, p.z - z) < 9)) return false;                             // Feuerwache
    for(const Sc of d.schanzen || []){ if(Math.hypot(Sc.fx + Sc.ux * Sc.L / 2 - x, Sc.fz + Sc.uz * Sc.L / 2 - z) < Sc.L / 2 + 7) return false;
      if(Sc.lx !== undefined && Math.hypot(Sc.lx - x, Sc.lz - z) < 12) return false; }
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for(const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]){
      const lx = a * (H.b + 0.3), lz = b * (H.l + 0.3), px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
      for(const q of alle) if(abSt(px, pz, q) < q.b / 2 + (q.oval ? 7 : 0.4)) return false;    // nicht auf Strasse, Erdweg, Rampe, Langstrecke samt Wall
      const wx = info.wx + px, wz = info.wz + pz;
      if(typeof ueberSee === 'function' && ueberSee(wx, wz)) return false;
      if(evaFootY(wx, wz) > ISLAND_Y + 0.25) return false;                                        // Huegel, Fuji, Bahnsteig
    }
    return freiLokal(info, x, z, yaw, H);
  };
  const N = VERT.PO + VERT.SK;
  for(let i = 0; i < N; i++){
    const po = VERT.PO > 0 && i % 3 === 1, H = po ? TYP.porsche.HALB : TYP.skate.HALB, u0 = (i + 0.5) / N * ges;
    let P = null;
    for(const dl of [0, 7, -7, 14, -14, 22, -22, 32, -32]){
      const { q, t } = stelle(u0 + dl), s = q.s, ux = (s.bx - s.ax) / q.l, uz = (s.bz - s.az) / q.l, yaw = Math.atan2(-ux, -uz) + (i % 2 ? Math.PI : 0);
      for(const seite of (i % 2 ? [1, -1] : [-1, 1])){
        const o = seite * (s.b / 2 + H.b + (po ? 0.8 : 1.6)), x = s.ax + ux * t - uz * o, z = s.az + uz * t + ux * o;
        if(V.po.some(p => Math.hypot(p.x - x, p.z - z) < 9) || V.sk.some(p => Math.hypot(p.x - x, p.z - z) < (po ? 7 : 5))) continue;
        if(frei(x, z, yaw, H)){ P = { x, z, yaw, key: key + (po ? '#po' : '#sk') + i }; break; }
      }
      if(P) break;
    }
    if(P) (po ? V.po : V.sk).push(P);
  }
  return V;
}
const stadtPorsche = (cx, cz) => verteilung(cx, cz).po;      // alter Name (Tests)

// ---- Zustand je Typ: das Auto unterwegs (frei geparkt oder gefahren); die geparkten an den Wachen sind in der Inselgruppe -----------
const Z = { feuer: null, porsche: null, skate: null };                    // { g, heim, v, yaw, faehrt, typ }
const A = { t: 0, osc: null, gain: null, sirT: 0, hoch: true, strahl: null, strahlT: 0, inp: 0, feuerT: 0 };
FS.auto = A; A.Z = Z;
const fahrend = () => (eva && eva.rover && eva.rover.userData.autoTyp) ? Z[eva.rover.userData.autoTyp] : null;
const _stell = new Map();                                     // 'Zelle|Typ' -> Halter in der Inselgruppe
// Parkplatz (Live-Wunsch 04.11.2026, Vorbild Vorfeld): Flaeche unter beiden Stellplaetzen, Linien zwischen und neben den Buchten und vorn eine
// Querlinie. Lokal zur Insel, laengs der Autos (yaw); flach, keine Grenze. 31.12.2026 (Live-Wunsch "in Asphaltfarbe, mit Umrandungen, mit der
// Strasse verbinden"): grau wie die Strassen, schwarze Linien, rundum eine Randlinie mit Luecke, wo die Zufahrt (inselwelt.js, pp) ankommt
const PP = { beton: new THREE.MeshLambertMaterial({ color: 0x75797e, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  linie: new THREE.MeshLambertMaterial({ color: 0x1c1c1e, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), RAND: 1.6, LINIE: 0.18, EIN: 0.4 };
// Flaeche der Buchten im Parkplatz-Rahmen (Feuerwehrauto F, quer rx/rz = q, laengs fx/fz = l)
function ppFlaeche(W){
  const F = W.P.feuer, yaw = F.yaw, rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  // Buchten quer (rechts-Achse): Lage jedes Autos auf dieser Achse, Breite = Auto + RAND_EIN
  const bucht = Object.keys(W.P).map(t => { const P = W.P[t], q = (P.x - F.x) * rx + (P.z - F.z) * rz, l = (P.x - F.x) * fx + (P.z - F.z) * fz;
    return { q, l, h: TYP[t].HALB.b + AU.RAND_EIN }; });
  const q0 = Math.min(...bucht.map(b => b.q - b.h)), q1 = Math.max(...bucht.map(b => b.q + b.h));
  const L = Math.max(...Object.keys(W.P).map(t => TYP[t].HALB.l)) + PP.RAND, l0 = Math.min(...bucht.map(b => b.l)) - L, l1 = Math.max(...bucht.map(b => b.l)) + L;
  return { F, yaw, rx, rz, fx, fz, bucht, q0, q1, L, l0, l1 };
}
// Zufahrt vor dem Bau der Insel auf die ganze Parkplatzseite verbreitern (inselwelt.js zufahrtBreit): beide Buchten offen zur Strasse
function zufahrtAnpassen(cx, cz){
  const IW = FS.inselwelt; if(locale !== 'earth' || !IW || !IW.zufahrtBreit || !IW.dorfVon) return;
  const d = IW.dorfVon(cx, cz), s = d && d.strassen && d.strassen.find(q => q.pp); if(!s || s.ppBreit) return;
  const W = wache(cx, cz); if(!W) return;
  const R = ppFlaeche(W), l = Math.hypot(s.bx - s.ax, s.bz - s.az); if(l < 1) return;
  const nx = -(s.bz - s.az) / l, nz = (s.bx - s.ax) / l; let von = Infinity, bis = -Infinity;
  for(const q of [R.q0 - 0.5, R.q1 + 0.5]) for(const ll of [R.l0, R.l1]){
    const x = R.F.x + R.rx * q + R.fx * ll, z = R.F.z + R.rz * q + R.fz * ll, o = (x - s.ax) * nx + (z - s.az) * nz; von = Math.min(von, o); bis = Math.max(bis, o); }
  IW.zufahrtBreit(cx, cz, von, bis);
}
function parkplatz(W){
  const R = ppFlaeche(W), { F, yaw, rx, rz, fx, fz, bucht, L } = R; let { q0, q1, l0, l1 } = R;
  // Zufahrt: Lage im Parkplatz-Rahmen; die Flaeche reicht bis an sie heran
  const d = FS.inselwelt && FS.inselwelt.dorfVon && FS.inselwelt.dorfVon(W.cx, W.cz), zu = d && d.strassen.find(s => s.pp);
  let tor = null;
  if(zu){ const lq = (x, z) => [(x - F.x) * rx + (z - F.z) * rz, (x - F.x) * fx + (z - F.z) * fz], [aq, al] = lq(zu.ax, zu.az), [bq, bl] = lq(zu.bx, zu.bz);
    const dq = bq - aq, dl = bl - al, h = zu.b / 2;
    const br = !!zu.ppBreit;                                     // ueber die ganze Seite: die Seite bleibt ohne Randlinie, nichts verbreitert
    if(Math.abs(dq) > Math.abs(dl)){ q0 = Math.min(q0, aq - 1); q1 = Math.max(q1, aq + 1); if(!br){ l0 = Math.min(l0, al - h - 1); l1 = Math.max(l1, al + h + 1); } tor = { seite: dq > 0 ? 'q1' : 'q0', a: br ? -1e9 : al - h, b: br ? 1e9 : al + h, ende: br ? bq : null }; }
    else { l0 = Math.min(l0, al - 1); l1 = Math.max(l1, al + 1); if(!br){ q0 = Math.min(q0, aq - h - 1); q1 = Math.max(q1, aq + h + 1); } tor = { seite: dl > 0 ? 'l1' : 'l0', a: br ? -1e9 : aq - h, b: br ? 1e9 : aq + h, ende: br ? bl : null }; } }
  const g = new THREE.Group(); g.position.set(F.x, ISLAND_Y + 0.035, F.z); g.rotation.y = yaw; g.userData.keinKoerper = true; g.userData.deko = true;
  const flach = (w, dd, x, z, m) => { if(w <= 0.05 || dd <= 0.05) return; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, dd), m); o.rotation.x = -Math.PI / 2; o.position.set(x, m === PP.linie ? 0.01 : 0, z); o.receiveShadow = true; g.add(o); };
  // lokal: x = rechts (q), z = hinten (-l)
  const Q0 = q0 - 0.5, Q1 = q1 + 0.5;
  flach(Q1 - Q0, l1 - l0, (Q0 + Q1) / 2, -(l0 + l1) / 2, PP.beton);
  const grenzen = [q0]; bucht.sort((a, b) => a.q - b.q).forEach((b, i, A) => grenzen.push(i < A.length - 1 ? (b.q + b.h + A[i + 1].q - A[i + 1].h) / 2 : b.q + b.h));
  const bl0 = Math.min(...bucht.map(b => b.l)) - L, bl1 = Math.max(...bucht.map(b => b.l)) + L;
  for(const q of grenzen.slice(1, -1)) flach(PP.LINIE, bl1 - bl0 - 0.6, q, -(bl0 + bl1) / 2, PP.linie);              // Buchtlinien laengs (nur zwischen den Buchten, aussen die Randlinie)
  // Randlinie rundum (EIN innen), Luecke an der Zufahrt
  const e = PP.EIN, W_ = PP.LINIE;
  const kante = (seite, a, b, fest) => { const st = tor && tor.seite === seite ? [[a, tor.a], [tor.b, b]] : [[a, b]];
    for(const [u, v] of st){ const lo = Math.max(a, u), hi = Math.min(b, v); if(hi - lo < 0.3) continue;
      if(seite[0] === 'q') flach(W_, hi - lo, fest, -(lo + hi) / 2, PP.linie); else flach(hi - lo, W_, (lo + hi) / 2, -fest, PP.linie); } };
  // breite Zufahrt: die beiden Seitenlinien laufen bis an die Randlinie der Strasse durch (das Ende der Zufahrt liegt knapp darauf)
  const bis = (a, b, achse) => tor && tor.ende !== null && tor.ende !== undefined && tor.seite[0] === achse ? ((z) => [Math.min(a, z), Math.max(b, z)])(tor.ende + Math.sign((a + b) / 2 - tor.ende) * 0.95) : [a, b];   // 0,95 m: bis auf die Randlinie, nicht drueber
  const [qa, qb] = bis(Q0 + e, Q1 - e, 'q'), [la, lb] = bis(l0 + e, l1 - e, 'l');
  kante('q0', la, lb, Q0 + e); kante('q1', la, lb, Q1 - e); kante('l0', qa, qb, l0 + e); kante('l1', qa, qb, l1 - e);
  return g;
}
const buildIslandAuto = buildIsland;
buildIsland = function(cx, cz){
  try { zufahrtAnpassen(cx, cz); } catch(err){ console.warn('Zufahrt:', err); }
  const g = buildIslandAuto.apply(this, arguments);
  try {
    const W = g && wache(cx, cz);
    if(W) g.add(parkplatz(W));
    if(W) for(const typ of Object.keys(W.P)){ const P = W.P[typ], h = new THREE.Group(); h.position.set(P.x, ISLAND_Y, P.z); h.rotation.y = P.yaw;
      h.add(autoModell(typ)); h.userData.autoStell = W.key; h.userData.typ = typ; g.add(h); _stell.set(W.key + '|' + typ, h); }
    if(g){ const V = verteilung(cx, cz);                           // Porsche und Skateboards verteilt
      for(const [typ, L] of [['porsche', V.po], ['skate', V.sk]]) for(const P of L){ const h = new THREE.Group(); h.position.set(P.x, ISLAND_Y, P.z); h.rotation.y = P.yaw;
        const m = autoModell(typ); if(typ === 'skate') m.scale.setScalar(SK.GROSS); h.add(m); h.userData.autoStell = P.key; h.userData.typ = typ; g.add(h); _stell.set(P.key + '|' + typ, h); } }
    stellSichtbar();
  } catch(err){ console.warn('Feuerwehr:', err); }
  return g;
};
// Modelle spaeter geladen: die Behelfsautos an den Wachen tauschen
function stellAuffrischen(){
  for(const [k, h] of _stell){ if(!h.parent){ _stell.delete(k); continue; } const m = h.children[0], typ = h.userData.typ;
    if(m && !m.userData.glb && (typ === 'feuer' ? truckTemplate : typ === 'skate' ? SK.vorlage : PO.vorlage)){ h.remove(m); const n = autoModell(typ); if(typ === 'skate') n.scale.setScalar(SK.GROSS); h.add(n); } }
}
function stellSichtbar(){ for(const [k, h] of _stell){ const typ = h.userData.typ, z = Z[typ]; h.visible = !(z && z.heim === h.userData.autoStell); } }
// Gemerkt, solange Eltern-Gruppe und Lage gleich sind (31.12.2026 Leistungsmessung: trifftAuto rechnete die Weltlage jedes geparkten Autos
// bei jeder Kollisionsabfrage neu, samt Matrixkette – rund 1,5 ms je Bild im Auto)
function stellWelt(h){
  const p = h.parent, u = h.userData, c = u._welt, m = p && p.matrixWorld.elements;
  if(c && c.p === p && (!m || (c.mx === m[12] && c.mz === m[14])) && c.hx === h.position.x && c.hz === h.position.z && c.hr === h.rotation.y && c.pr === (p ? p.rotation.y : 0)) return c.w;
  const v = new THREE.Vector3(); h.getWorldPosition(v); const w = { x: v.x, y: v.y, z: v.z, yaw: h.rotation.y + (p ? p.rotation.y : 0) }, m2 = p && p.matrixWorld.elements;
  u._welt = { p, mx: m2 ? m2[12] : 0, mz: m2 ? m2[14] : 0, hx: h.position.x, hz: h.position.z, hr: h.rotation.y, pr: p ? p.rotation.y : 0, w };
  return w;
}

// Sichtweite der geparkten Autos (31.12.2026 Leistungsmessung: 10 Porsche je Stadt, jeder aus vielen Teilen = vielen Zeichenaufrufen):
// weiter als STELL_SICHT m von der Kamera wird das Modell nicht gezeichnet; die Haltegruppe (Kollision in trifftAuto) bleibt, wie sie ist
const STELL_SICHT = 250, STELL_SICHT_SK = 120; let _stellT = 0;          // Skateboards sind klein: 120 m reichen
function stellNah(){
  if(++_stellT % 10) return;                                   // alle 10 Bilder reicht
  for(const [k, h] of _stell){ const m = h.children[0]; if(!m || !h.parent) continue; const w = stellWelt(h);
    m.visible = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) < (h.userData.typ === 'skate' ? STELL_SICHT_SK : STELL_SICHT); }
}

// ---- Grenzen: geparkte Autos (Rechteck in Bodennaehe), Feuer (Kreis bis FEUER.H) --------------------------------------------------
function inRechteck(x, z, px, pz, yaw, H, rand){ const dx = x - px, dz = z - pz, c = Math.cos(yaw), s = Math.sin(yaw);
  return Math.abs(dx * c - dz * s) < H.b + rand && Math.abs(dx * s + dz * c) < H.l + rand; }
function feuerListe(){ const L = []; if(fire && fire.group && fire.group.userData.feuerR) L.push({ x: fire.x, z: fire.z, r: fire.group.userData.feuerR });
  for(const f of aiFires) if(f.grp && f.grp.userData.feuerR) L.push({ x: f.x, z: f.z, r: f.grp.userData.feuerR }); return L; }
function trifftAuto(x, y, z){
  if(locale !== 'earth' || y > ISLAND_Y + 4) return false;
  const sk = _skY !== null;                                 // Skateboard: nur bis zum Dach (SKF.AUTO_H), Boards sind kein Hindernis
  for(const typ in Z){ const a = Z[typ]; if(a && !a.faehrt && inRechteck(x, z, a.g.position.x, a.g.position.z, a.yaw, TYP[typ].HALB, 0) && (!sk || y < a.g.position.y + (SKF.AUTO_H[typ] || 0))) return true; }
  for(const [k, h] of _stell){ if(!h.visible || !h.parent || !h.parent.visible) continue; const w = stellWelt(h);
    if(Math.abs(x - w.x) < 8 && Math.abs(z - w.z) < 8 && inRechteck(x, z, w.x, w.z, w.yaw, TYP[h.userData.typ].HALB, 0) && (!sk || y < w.y + (SKF.AUTO_H[h.userData.typ] || 0))) return true; }
  return false;
}
function trifftFeuer(x, y, z){
  if(locale !== 'earth' || y - ISLAND_Y > FEUER.H) return false;
  for(const f of feuerListe()) if(Math.hypot(x - f.x, z - f.z) < f.r) return true;
  return false;
}
const hitsBuildingAuto = hitsBuilding;
// Genaue Grenzen (_genauAn: im Auto und zu Fuss): Dorfhaeuser und Terminal als gedrehtes Rechteck, Wegweiser nur der Pfosten. Feuer sperren
// dann nicht: zu Fuss laeuft man hindurch, das Auto prueft sie selbst (lageFrei) und kommt immer wieder heraus (Live-Wunsch 30.12.2026:
// "man kann von den Flammen eingeschlossen werden und kommt nicht mehr raus"). Fuer Flugzeuge und KI bleibt alles wie bisher.
hitsBuilding = function(x, y, z){
  const g = _genauAn; _imTreffer = g;
  try { if(hitsBuildingAuto.apply(this, arguments)) return true; } finally { _imTreffer = false; }
  if(g && hausGenau(x, y, z)) return true;
  if(g && zuFuss() && imZug(x, y, z)){ const p = eva.group.position; if(!imZug(p.x, p.y + 1, p.z)) return true; }   // steht man schon drin: hinaus darf man
  return trifftAuto(x, y, z) || (!g && trifftFeuer(x, y, z));
};
// ---- Zug und Bahnhof (Live-Wunsch 30.12.2026: "mit dem Auto kann man durch den Zug und durch den Bahnhof fahren, das geht nicht") ------
// Zugwagen (zug.js: 25 m, Shinkansen ~3,4 m breit) als gedrehter Quader, fuer Auto und Figur; der Bahnhof (bahn.js bahnhofBauen: Bahnsteige
// bei +-4,4 m, 4,5 m breit, Saeulen bei +-5,8 m) als ein Rechteck nur fuers Auto – zu Fuss steigt man auf die Bahnsteige (evaFootY).
const ZUG_HALB = { l: 12.6, b: 1.8 }, BF_AUTO_B = 7, _ze = new THREE.Vector3();
function imZug(x, y, z){
  const Zg = FS.zug; if(locale !== 'earth' || !Zg || !Zg.g || !Zg.g.visible || !Zg.wagen.length || (FS.zugFahrt && FS.zugFahrt())) return false;
  for(const w of Zg.wagen){ const p = w.position, dx = x - p.x, dz = z - p.z; if(dx * dx + dz * dz > 225 || y < p.y - 0.5 || y > p.y + 4.5) continue;
    _ze.set(1, 0, 0).applyQuaternion(w.quaternion); const l = Math.hypot(_ze.x, _ze.z) || 1, ex = _ze.x / l, ez = _ze.z / l;
    if(Math.abs(dx * ex + dz * ez) < ZUG_HALB.l && Math.abs(dz * ex - dx * ez) < ZUG_HALB.b) return true; }
  return false;
}
function imBahnhof(x, z){
  const B = FS.bahn; if(locale !== 'earth' || !B || !B.BAHNHOF) return false;
  for(const b of B.BAHNHOF){ let dx = x - b.x, dz = z - b.z; dx -= Math.round(dx / B.TK) * B.TK; dz -= Math.round(dz / B.TK) * B.TK;
    if(Math.abs(dx) > b.lang || Math.abs(dz) > b.lang) continue;
    const l = Math.hypot(b.ux, b.uz) || 1, ux = b.ux / l, uz = b.uz / l;
    if(Math.abs(dx * ux + dz * uz) < b.lang / 2 + 0.3 && Math.abs(dx * uz - dz * ux) < BF_AUTO_B) return true; }
  return false;
}
function zugNah(x, z){                                         // ein Wagen naeher als 25 m? (sonst spart autoImZug die Bodenabfragen)
  const Zg = FS.zug; if(locale !== 'earth' || !Zg || !Zg.g || !Zg.g.visible || !Zg.wagen.length || (FS.zugFahrt && FS.zugFahrt())) return false;
  for(const w of Zg.wagen){ const dx = x - w.position.x, dz = z - w.position.z; if(dx * dx + dz * dz < 625) return true; }
  return false;
}
function autoImZug(x, z, yaw, T){
  if(!zugNah(x, z)) return false;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for(const [lx, lz] of umriss(T)){ const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c; if(imZug(wx, evaFootY(wx, wz) + 1, wz)) return true; }
  return false;
}
// Feuer: ein Ring aus Flammen am Rand (die Grenze ist sichtbar), Radius der Grenze am Feuer gemerkt; die Flammen flackern mit
const makeFireAuto = makeFire;
makeFire = function(x, z){
  const f = makeFireAuto.apply(this, arguments);
  try {
    for(let i = 0; i < FEUER.N; i++){
      const a = i / FEUER.N * Math.PI * 2 + Math.random() * 0.1, fl = new THREE.Mesh(new THREE.ConeGeometry(2.2 + Math.random() * 0.6, 6 + Math.random() * 5, 6), flameMat);
      fl.position.set(Math.cos(a) * FEUER.RING, ISLAND_Y + 3, Math.sin(a) * FEUER.RING); f.group.add(fl); if(f.flames) f.flames.push(fl);
    }
    f.group.userData.feuerR = FEUER.R;
  } catch(err){ console.warn('Feuer-Ring:', err); }
  return f;
};

// ---- Einsteigen / Aussteigen ----------------------------------------------------------------------------------------------------
function zuFuss(){ return locale === 'earth' && eva && !eva.boat && !eva.rover && !eva.jet && !(FS.schwimm && FS.schwimm.aktiv) && !(FS.sprung && FS.sprung.aktiv); }
// Auto in Reichweite der Figur: { art: 'frei', typ } oder { art: 'stell', typ, h, key, w }
function autoNah(){
  if(!zuFuss()) return null;
  const p = eva.group.position;
  for(const typ in Z){ const a = Z[typ]; if(a && !a.faehrt && inRechteck(p.x, p.z, a.g.position.x, a.g.position.z, a.yaw, TYP[typ].HALB, AU.RAND_EIN)) return { art: 'frei', typ }; }
  for(const [k, h] of _stell){ if(!h.visible || !h.parent) continue; const w = stellWelt(h), typ = h.userData.typ;
    if(Math.abs(p.x - w.x) < 12 && Math.abs(p.z - w.z) < 12 && inRechteck(p.x, p.z, w.x, w.z, w.yaw, TYP[typ].HALB, AU.RAND_EIN)) return { art: 'stell', typ, h, key: h.userData.autoStell, w }; }
  return null;
}
// Wie gerade eingestiegen (31.12.2026, Live-Wunsch nach dem Sprung ins Wasser: "ein gespawntes Auto als parkend, aber drinsitzend werten,
// als ob man gerade eingestiegen ist"): steht, Schub 0, alles von Spruengen, Kuppen und Stuerzen geloescht – beim Einsteigen und nach dem Platsch
function frischDrin(a){
  a.v = 0; a.kurs = undefined; a.flug = null; a.meer = null; a.luft = false; a.trick = null; a.sl = null; a.vy = 0; a.steigT = 0; a.steckT = 0; a.neig = 0; a.roll = 0;
  state.throttle = 0; if(eva && eva.roverVel) eva.roverVel.set(0, 0, 0);
}
function einsteigen(N){
  const typ = N.typ;
  if(N.art === 'stell'){
    if(Z[typ]) scene.remove(Z[typ].g);                        // das alte dieses Typs faehrt heim
    const g = autoModell(typ); scene.add(g);
    g.position.set(N.w.x, evaFootY(N.w.x, N.w.z), N.w.z); g.rotation.y = N.w.yaw;
    Z[typ] = { g, heim: N.key, v: 0, yaw: N.w.yaw, faehrt: false, typ };
    stellSichtbar();
  }
  const a = Z[typ];
  eva.rover = a.g; eva.roverVel = new THREE.Vector3(); eva.yaw = a.yaw;
  frischDrin(a); a.faehrt = true;
  eva.group.visible = false;
  state.throttle = 0;
  if(typ === 'feuer') A.feuerT = AU.FEUER_AB[0] * 0.5 + Math.random() * 15;   // das erste kleine Feuer nach einer halben Minute
  if(typeof stopSiren === 'function') stopSiren();
}
function aussteigen(){
  const a = fahrend(); if(!a) return false;
  if(a.typ === 'skate') return skateWeg(a);                  // Skateboard: jederzeit, es verschwindet einfach
  if(Math.abs(a.v) > AU.STEHT) return false;                  // nur im Stand
  // auf dem Gleis: auf der Insel normal (dann vom Gleis); auf der Bruecke springt die Figur ins Meer (Live-Wunsch 31.12.2026: "die Figur kann
  // ja schwimmen"), das Auto bleibt oben stehen; im Tunnel nicht
  let brueckeY = null;
  if(a.gleis){ const p = glPunkt(gleisRing(), a.gleis.s); if(a.gleis.fall || p.typ === 'glas' || p.typ === 'erde') return false;
    if(p.typ === 'bruecke') brueckeY = a.g.position.y + 0.5; else a.gleis = null; }
  const H = TYP[a.typ].HALB, c = Math.cos(a.yaw), s = Math.sin(a.yaw), p = a.g.position;   // rechts = (cos, -sin), vorn = (-sin, -cos)
  let ex = null, ez = null;
  // q = nach rechts, l = nach vorn: zuerst links vorn (Fahrertuer), dann rechts, hinten, vorn
  for(const [q, l] of [[-(H.b + 1.2), H.l * 0.3], [H.b + 1.2, H.l * 0.3], [0, -(H.l + 1.5)], [0, H.l + 1.5]]){
    const x = p.x + c * q - s * l, z = p.z - s * q - c * l;
    if(evaSolid(x, z) && !hitsBuildingAuto(x, evaFootY(x, z) + 1, z, false)){ ex = x; ez = z; break; }   // auch ins Feuer (zu Fuss kommt man hindurch)
  }
  if(ex === null){ ex = p.x - c * (H.b + 1.2); ez = p.z + s * (H.b + 1.2); }
  a.faehrt = false; a.v = 0;
  eva.rover = null; eva.roverVel = null;
  eva.group.position.set(ex, evaFootY(ex, ez), ez); eva.group.visible = true; eva.vy = 0; eva.onGround = true;
  if(brueckeY !== null){ const H2 = TYP[a.typ].HALB, rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);           // seitlich neben der Fahrbahn, faellt
    eva.group.position.set(p.x - rx * (H2.b + 6), brueckeY, p.z - rz * (H2.b + 6)); eva.vy = 2; eva.onGround = false; }
  state.throttle = 0;
  FS.leineFrei = true;                                         // nach einer langen Fahrt: EVA-Leine kurz um die Figur (hafen.js)
  strahlAus(); sireneAus(); blaulicht(a.g, false, 0);
  if(a.typ === 'skate') skateAb(a);                           // Figur wieder aufrecht, Laufen wie immer
  return true;
}
const evaBoardYAuto = evaBoardY;
evaBoardY = function(){
  if(fahrend()){ aussteigen(); return; }
  const N = autoNah(); if(N){ einsteigen(N); return; }
  return evaBoardYAuto.apply(this, arguments);
};
const evaLeaveRoverAuto = evaLeaveRover;
evaLeaveRover = function(){ if(fahrend()){ aussteigen(); return; } return evaLeaveRoverAuto.apply(this, arguments); };
// gelbes Y ueber dem Auto (flugspiel_neu.js yZiel)
const yZusatzAuto = FS.yZusatz, _ya = new THREE.Vector3();
FS.yZusatz = function(){
  if(locale === 'earth'){
    if(fahrend()) return false;
    const N = autoNah(); if(N){ const w = N.art === 'frei' ? Z[N.typ].g.position : N.w; return _ya.set(w.x, ISLAND_Y + (N.typ === 'feuer' ? 5.5 : N.typ === 'skate' ? 2.6 : 3.2), w.z); }
  }
  return yZusatzAuto ? yZusatzAuto.apply(this, arguments) : null;
};
// Ringe (ringe.js): rot um das Feuerwehrauto, blau um den Porsche
FS.autoRingZonen = function(){
  const L = [];
  if(locale !== 'earth') return L;
  const zone = (typ, x, z, y, yaw) => { const H = TYP[typ].HALB; L.push({ art: TYP[typ].ring, x, z, y, hx: H.b + AU.RAND_EIN, hz: H.l + AU.RAND_EIN, yaw }); };
  for(const typ in Z){ const a = Z[typ]; if(a && !a.faehrt) zone(typ, a.g.position.x, a.g.position.z, a.g.position.y, a.yaw); }
  for(const [k, h] of _stell){ if(!h.visible || !h.parent || !h.parent.visible) continue; const w = stellWelt(h); zone(h.userData.typ, w.x, w.z, ISLAND_Y, w.yaw); }
  return L;
};

// ---- Fahren (statt updateRover, wenn eva.rover ein Auto ist) --------------------------------------------------------------------
// Steht das Auto (Typ T) mit der Lage (x, z, yaw) frei? Umriss gegen alles Feste (Haeuser, Baeume, Laternen, Gleis-Bauten, Feuer, andere
// Autos), Menschen und Tiere (Stadtleben, Inseltiere), nur auf festem Grund (nicht ins Wasser)
// Genaue Grenzen fuers Auto (Live-Befund 04.11.2026: "man kommt nicht aus der Parkluecke, permanent etwas Unsichtbares im Weg"): die Engine
// gibt jedem Bauwerk der Liste 3 m Rand (hitsBuilding: hw + 3, fuer Flugzeuge) – das Auto stiess dort an unsichtbare Waende (Hauswand,
// Wegweiser mit 3,35 m!). Waehrend der Pruefung liefert islandBuildings eine Kopie mit hw so verkleinert, dass hw + 3 = echte halbe Breite
// + GENAU_RAND ist; Haeuser des Dorfs (gedrehtes Rechteck w x d) prueft dieses Skript selbst und schaltet sie dort ab.
const GENAU_RAND = 0.25, _genau = new WeakMap(), WW_PFOSTEN_R = 0.08, TERMINAL_MASSE = { w: 24, d: 12 };
// Masse fuer das gedrehte Rechteck: Dorfhaeuser und Feuerwehr (b.dorf.m), Terminal 24 x 12 m (inselwelt.js FLUGHAFEN, Tuer an der langen Seite)
function genauMasse(b){ return !b.dorf ? null : b.dorf.m || (b.dorf.art === 'terminal' ? TERMINAL_MASSE : null); }
const islandBuildingsAuto = islandBuildings;
islandBuildings = function(cx, cz){
  const L = islandBuildingsAuto.apply(this, arguments);
  if(!_imTreffer || !L) return L;
  let G = _genau.get(L);
  if(!G){ G = L.map(b => { if(b.type === 'hill' || b.fuji) return b; const q = Object.assign({}, b);
      q.hw = genauMasse(b) ? -3.001 : (b.dorf && b.dorf.art === 'wegweiser' ? WW_PFOSTEN_R : b.hw || 8) + GENAU_RAND - 3; if(q.hw === 0) q.hw = -1e-6; return q; });
    _genau.set(L, G); }
  return G;
};
function hausGenau(x, y, z){                                   // Dorfhaeuser und Feuerwehr: gedrehtes Rechteck w x d (Masse aus der Liste)
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const info = islandInfo(pcx + dx, pcz + dz); if(!info) continue;
    const L = islandBuildingsAuto(pcx + dx, pcz + dz); if(!L) continue;
    const lx0 = x - info.wx, lz0 = z - info.wz;
    for(const b of L){ const M = genauMasse(b); if(!M || y - ISLAND_Y > (b.hh || 12)) continue;
      const ddx = lx0 - b.x, ddz = lz0 - b.z; if(Math.abs(ddx) > 14 || Math.abs(ddz) > 14) continue;
      const c = Math.cos(b.dorf.dreh), s = Math.sin(b.dorf.dreh), u = ddx * c - ddz * s, v = ddx * s + ddz * c;
      if(Math.abs(u) < M.w / 2 + GENAU_RAND && Math.abs(v) < M.d / 2 + GENAU_RAND) return true; }
  }
  return false;
}
function festGenau(x, y, z){ const vor = _genauAn; _genauAn = true; try { return hitsBuilding(x, y, z, false); } finally { _genauAn = vor; } }
// Zu Fuss dieselben genauen Grenzen (Live-Wunsch 30.12.2026: "die Grenzen der Gebaeude, Schilder etc. sind teilweise ueber das eigentliche
// Objekt hinaus"): vorher galt beim Laufen die Flugzeug-Grenze der Engine – 3 m Rand um jedes Bauwerk, als Quadrat, beim Wegweiser 3,35 m
const updateEvaAuto = updateEva;
updateEva = function(){
  if(!zuFuss()) return updateEvaAuto.apply(this, arguments);
  const vor = _genauAn; _genauAn = true;
  try { return updateEvaAuto.apply(this, arguments); } finally { _genauAn = vor; }
};
// ---- Godzilla zu Fuss (Live-Wunsch 01.01.2027 spaet: "kann man Godzilla auch hochlaufen? und auf seinem Kopf stehen und sich umhertragen
// lassen? sowohl zu Fuss als auch auf dem Skateboard?" und "zu Fuss runterspringen ... muesste sich doch gleich der Fallschirm oeffnen").
// Ist die Figur nah (inselwelt.js riesenSchritt: dann laeuft er geradeaus weiter und hat seine Fahrflaeche), gilt dieselbe Flaeche fuer sie
// (FS.fussRechnet: evaFootY mit Godzilla, kein Zylinder). Die Engine setzt die Figur am Boden jedes Bild auf evaFootY – hier die Grenzen:
// hoeher als GZFUSS.STUFE auf einmal ist eine Wand (zurueck), tiefer als GZFUSS.KANTE ist eine Kante (sie faellt). An der Huefte
// (riesenSchanze 'klettern') fuehrt es sie in GZFUSS.KLETTER_T s die Rueckenwand hinauf auf die Schultern. Wer steht, wird mitgetragen
// (riesenAuf/riesenTrag wie das Brett). Faellt sie hoeher als SKF.ABSPRUNG_H ueber dem Boden, springt sie ab: Fallschirm (fgr.js
// sprungVomBrett, unter 75 m geht er sofort auf).
// Klettern: Dauer aus der Strecke (Live 01.01.2027 spaet: "man wird teilweise ultra schnell" – bei 75 m waren es 50 m in 3,5 s), KLETTER_V m/s
const GZFUSS = { STUFE: 1.2, KANTE: 1.5, KLETTER_V: 5.5, KLETTER_MIN: 3 };
function gzKletterT(M, v, tMin){ return Math.max(tMin, Math.abs(M.lz1 - M.lz0) / v); }
let _gzF = null;                                                  // { x, y, z, vx, vz } vom letzten Bild
function gzFussAn(){ return zuFuss() && FS.riesen && FS.riesen.some(R => R.fahr); }
function bodenOhneRiese(x, z){ const v = FS.fussRechnet; FS.fussRechnet = false; try { return evaFootY(x, z); } finally { FS.fussRechnet = v; } }
const updateEvaGz = updateEva;
updateEva = function(dt, inp){
  if(!gzFussAn()){ FS.fussRechnet = false; if(eva){ eva.gzTrag = null; eva.gzKlett = null; } _gzF = null; return updateEvaGz.apply(this, arguments); }
  const e = eva, g = e.group, p = g.position; FS.fussRechnet = true;
  // von aussen (Rolle, Aktionen) auf die Wand gesetzt: zurueck
  if(_gzF && e.onGround && p.y - _gzF.y > GZFUSS.STUFE && !e.gzKlett){ p.set(_gzF.x, _gzF.y, _gzF.z); }
  // die Rueckenwand hinauf
  if(e.gzKlett){ const K = e.gzKlett; K.t += dt; const u = Math.min(1, K.t / K.T), s = u * u * (3 - 2 * u), W = FS.riesenWelt(K.R, K.lx, K.lz0 + (K.lz1 - K.lz0) * s);
    if(!W){ e.gzKlett = null; } else { p.set(W.x, W.y, W.z); e.yaw = W.yaw + Math.PI; g.rotation.y = e.yaw; e.vy = 0; e.onGround = true;
      if(u >= 1){ e.gzKlett = null; e.gzTrag = FS.riesenAuf(p.x, p.y, p.z); }
      _gzF = { x: p.x, y: p.y, z: p.z, vx: 0, vz: 0 }; state.pos.copy(e.planeAt); return; } }
  // mitgetragen
  if(e.gzTrag && e.onGround){ const w = FS.riesenTrag(e.gzTrag); if(w){ p.x = w.x; p.z = w.z; p.y = evaFootY(w.x, w.z); e.yaw += w.dyaw; g.rotation.y = e.yaw; } }
  const x0 = p.x, y0 = p.y, z0 = p.z, amBoden = e.onGround;
  const r = updateEvaGz.apply(this, arguments);
  if(eva !== e) return r;
  if(amBoden && e.onGround){
    if(p.y - y0 > GZFUSS.STUFE){                                 // Wand: an der Huefte hinauf, sonst zurueck
      const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), M = FS.riesenSchanze ? FS.riesenSchanze(x0, z0, y0, fx, fz) : null;
      if(M && M.art === 'klettern'){ e.gzKlett = { R: M.R, lx: M.lx, lz0: M.lz0, lz1: M.lz1, t: 0, T: gzKletterT(M, GZFUSS.KLETTER_V, GZFUSS.KLETTER_MIN) }; }
      p.set(x0, y0, z0);
    } else if(y0 - p.y > GZFUSS.KANTE){ p.y = y0; e.onGround = false; e.vy = 0; }   // Kante: hinunterfallen
  }
  // an der Huefte auch ohne Wand davor (auf dem Schwanz Richtung Kopf unterwegs)
  if(e.onGround && !e.gzKlett && Math.abs(inp && inp.pitch || 0) > 0.3 && FS.riesenSchanze){ const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), M = FS.riesenSchanze(p.x, p.z, p.y, fx, fz);
    if(M && M.art === 'klettern') e.gzKlett = { R: M.R, lx: M.lx, lz0: M.lz0, lz1: M.lz1, t: 0, T: gzKletterT(M, GZFUSS.KLETTER_V, GZFUSS.KLETTER_MIN) }; }
  e.gzTrag = e.onGround ? FS.riesenAuf(p.x, p.y, p.z) : null;
  const vx = dt > 1e-6 && _gzF ? (p.x - _gzF.x) / dt : 0, vz = dt > 1e-6 && _gzF ? (p.z - _gzF.z) / dt : 0;
  _gzF = { x: p.x, y: p.y, z: p.z, vx: klemme(vx, -12, 12), vz: klemme(vz, -12, 12) };
  // hinunter: hoch genug ueber dem Boden -> Fallschirm
  if(!e.onGround && e.vy < -1 && FS.sprungVomBrett && p.y - bodenOhneRiese(p.x, p.z) > SKF.ABSPRUNG_H){
    FS.fussRechnet = false; FS.sprungVomBrett(p.x, p.y, p.z, _gzF.vx, e.vy, _gzF.vz, e.yaw); _gzF = null; }
  return r;
};
// Wie tief steckt das Auto (Lage x, z, yaw) in einem Feuer? (groesste Eindringtiefe eines Umrisspunkts, 0 = frei)
function feuerTiefe(x, z, yaw, T){
  const L = feuerListe(); if(!L.length) return 0;
  const c = Math.cos(yaw), s = Math.sin(yaw); let tief = 0;
  for(const [lx, lz] of umriss(T)){ const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    for(const f of L){ const t = f.r - Math.hypot(wx - f.x, wz - f.z); if(t > tief) tief = t; } }
  return tief;
}
// Pruefpunkte am Umriss (hoechstens 1 m auseinander, damit duenne Pfosten nicht durchrutschen), je Typ einmal
const _umriss = new Map();
function umriss(T){
  if(_umriss.has(T)) return _umriss.get(T);
  const H = T.HALB, P = [], nb = Math.max(1, Math.ceil(2 * H.b)), nl = Math.max(1, Math.ceil(2 * H.l));
  for(let i = 0; i <= nl; i++){ const lz = -H.l + 2 * H.l * i / nl; P.push([-H.b, lz], [H.b, lz]); }
  for(let i = 1; i < nb; i++){ const lx = -H.b + 2 * H.b * i / nb; P.push([lx, -H.l], [lx, H.l]); }
  _umriss.set(T, P); return P;
}
// Lage pruefen: lageTreffer zaehlt, was im Weg ist (Umrisspunkte + Feuer/Geher/Tiere); lageFrei = nichts im Weg.
// Verhakt (Live-Befund 31.12.2026: anderes Auto, Hochhaus, Bahnsteigkante – weder vor noch zurueck): siehe fahren, raus darf man immer.
function lageFrei(x, z, yaw, T){ return lageTreffer(x, z, yaw, T, true) === 0; }
function lageTreffer(x, z, yaw, T, frueh){
  const c = Math.cos(yaw), s = Math.sin(yaw), H = T.HALB; let n = 0;
  const a0 = fahrend(), zugEgal = !!(a0 && autoImZug(a0.g.position.x, a0.g.position.z, a0.yaw, T));   // faehrt der Zug ins Auto: hinaus darf es
  for(const [lx, lz] of umriss(T)){
    const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    const gy = evaFootY(wx, wz);
    if(!evaSolid(wx, wz) || (T.skate ? skStufe(wx, wz, gy, x, z) : imBahnhof(wx, wz)) || (!zugEgal && imZug(wx, gy + 1, wz)) ||
       festGenau(wx, gy + 0.8, wz) || festGenau(wx, gy + Math.min(2.8, T.SITZ + 0.3), wz)){ n++; if(frueh) return n; }
  }
  // Feuer: nicht hinein, aber immer heraus – gesperrt nur, wenn das Auto tiefer hineinkaeme, als es jetzt steckt
  const ft = T.skate ? 0 : feuerTiefe(x, z, yaw, T);                   // Skateboard (Live-Wunsch 02.01.2027): einfach hindurch
  if(ft > 0){ const a = fahrend(); if(!a || ft > feuerTiefe(a.g.position.x, a.g.position.z, a.yaw, T) + 1e-4){ n++; if(frueh) return n; } }
  const L = FS.stadtleben;
  if(L && L.geher) for(const w of L.geher){
    if(inRechteck(w.g.position.x, w.g.position.z, x, z, yaw, H, 0.7)){ n++; if(frueh) return n; }
    if(w.tier && inRechteck(w.tier.position.x, w.tier.position.z, x, z, yaw, H, 0.6)){ n++; if(frueh) return n; }
  }
  // Inseltiere: ihre Lage ist lokal zur Inselgruppe (inselwelt.js insel.add) – Welt = Insel + lokal (Live-Befund 04.11.2026: vorher
  // Weltkoordinaten verglichen, das ergab unsichtbare "Tiere" mitten auf der Wiese)
  if(FS.tiere) for(const t of FS.tiere){ const I = t.insel, p = t.g && t.g.position; if(!p || !I || !I.parent || t.g.parent !== I) continue;
    const wx = I.position.x + p.x, wz = I.position.z + p.z; if(Math.abs(wx - x) < 8 && Math.abs(wz - z) < 8 && inRechteck(wx, wz, x, z, yaw, H, 0.8)){ n++; if(frueh) return n; } }
  return n;
}
// Festgefahren: naechste freie Lage in der Naehe (Ringe 1..12 m, gleiche Nase)
function freiSchieben(a, T){
  const g = a.g;
  for(let r = 1; r <= 12; r += 1) for(let k = 0; k < 16; k++){ const w = k / 16 * Math.PI * 2, x = g.position.x + Math.cos(w) * r, z = g.position.z + Math.sin(w) * r;
    if(lageFrei(x, z, a.yaw, T)){ g.position.x = x; g.position.z = z; return true; } }
  return false;
}
let _schubAlt = 0;
// ---- Auf dem Gleis von Insel zu Insel (Live-Wunsch 31.12.2026: "Joshi versucht es dauernd") ---------------------------------------
// Faehrt das Auto laengs auf dem Ring-Gleis (hoechstens GL.QUER m daneben, Nase fast parallel, in Fahrt), rastet es ein und faehrt wie
// ein Schienenfahrzeug: Gas/Bremse wie sonst, Lenken nicht – ueber die Bruecken, durch die Glas- und Erdtunnel, durch die Bahnhoefe,
// in beide Richtungen. Herunter: auf einer Insel (Gleis an der Oberflaeche) GL.RAUS_T s lang kraeftig lenken. Solange ein Auto auf dem
// Gleis ist, ist der Zug weg (er wartet sonst am Bahnhof der Insel und stuende im Weg). Kamera im Erdtunnel ueber dem Boden (wie zug.js).
// Auf der Bruecke kraeftig lenken (Live-Wunsch 31.12.2026: "ins Wasser platschen darf man schon, es darf auch Platsch machen"): das Auto
// springt seitlich hinunter, faellt ins Meer (Ringe, Spritzer, Platsch-Ton), taucht kurz ein und steht dann wieder an derselben Stelle
// auf der Bruecke (GL.WIEDER s nach dem Aufschlag).
const GL = { QUER: 1.2, PARALLEL: 0.96, V_AB: 1, RAUS_LENK: 0.35, RAUS_T: 0.15, Y: 0.4, KAM_HINTEN: 14, KAM_Y: 3.2, SEIT: 7, HOCH: 4, G: 9.81, WIEDER: 1.6, SINK: 2.5 };   // 31.12.: leichter herunter, weniger leicht drauf
// Platsch: kurzes Rauschen, Tiefpass faellt von hell nach dumpf (kein Platsch-Ton in sounds.js)
let _platschBuf = null;
function platschTon(staerke){
  if(typeof audioCtx === 'undefined' || !audioCtx || audioCtx.state !== 'running' || (typeof soundOn !== 'undefined' && !soundOn)) return;
  const sr = audioCtx.sampleRate, n = Math.floor(sr * 1.1);
  if(!_platschBuf){ _platschBuf = audioCtx.createBuffer(1, n, sr); const d = _platschBuf.getChannelData(0); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2); }
  const q = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(), t = audioCtx.currentTime;
  q.buffer = _platschBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.9);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * staerke, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  q.connect(f); f.connect(g); g.connect(audioCtx.destination); q.start(t); q.stop(t + 1.1);
}
function gleisFall(a, T, dt){
  const G = a.gleis, F = G.fall, g = a.g;
  F.t += dt;
  if(!F.platsch){
    F.vy -= GL.G * dt; g.position.x += F.vx * dt; g.position.z += F.vz * dt; g.position.y += F.vy * dt;
    const wasser = isOpenWater(g.position.x, g.position.z), boden = wasser ? seaYAt(g.position.x, g.position.z, 0) : evaFootY(g.position.x, g.position.z);
    // ueber einer Insel (Live-Wunsch 31.12.2026: "nicht unter den Boden platschen, sondern auf den Raedern landen"): gerade richten
    if(wasser){ a.neig = klemme(a.neig + 0.6 * dt, -0.9, 0.9); g.rotation.z += F.dreh * dt; }
    else { const k = Math.min(1, 6 * dt); a.neig -= a.neig * k; g.rotation.z -= g.rotation.z * k; }
    if(!wasser && g.position.y <= boden){                                                     // auf den Raedern landen, normal weiterfahren
      g.position.y = boden; g.rotation.z = 0; a.neig = 0; a.v = Math.hypot(F.vx, F.vz) * 0.4; a.kurs = a.yaw;
      a.gleis = null; a.gleisSperre = true; if(typeof playCrash === 'function') playCrash(AU.CRASH * 0.25);
      g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = 0; eva.group.position.set(g.position.x, boden + T.SITZ, g.position.z); return; }
    if(g.position.y <= boden){ F.platsch = F.t; F.unten = boden;
      if(wasser){ try { wasserRing(g.position.x, g.position.z, 3.5, 1); setTimeout(() => wasserRing(g.position.x, g.position.z, 2.5, 0.8), 260); wasserTropfen(g.position.x, g.position.z, 3.5, 1, 40); } catch(e){} platschTon(1); }
      else if(typeof playCrash === 'function') playCrash(AU.CRASH * 0.5); }
  } else {
    g.position.y = Math.max(F.unten - 3, g.position.y - GL.SINK * dt);                      // taucht ein
    if(F.t - F.platsch > GL.WIEDER){                                                         // wieder auf der Bruecke
      G.fall = null; a.v = 0; g.rotation.z = 0; a.neig = 0;
      frischDrin(a);                                            // wie gerade eingestiegen
      const p = glPunkt(gleisRing(), G.s); g.position.set(p.x + G.ox, p.y + GL.Y, p.z + G.oz);
      if(typeof flashFade === 'function') flashFade(0.3);
    }
  }
  g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = a.neig; g.visible = true;
  eva.group.position.set(g.position.x, Math.max(g.position.y, ISLAND_Y) + T.SITZ, g.position.z); eva.group.visible = false;
  eva.roverVel.set(F.vx, 0, F.vz); evaKmh += (Math.hypot(F.vx, F.vz, F.vy) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
}
const gleisRing = () => FS.bahn && FS.bahn.LINIEN && FS.bahn.LINIEN.ring;
const glUmlauf = (d) => { const TK = FS.bahn.TK; return d - Math.round(d / TK) * TK; };
function glPunkt(L, s){
  const n = L.length; let i = Math.floor(s); const f = s - i; i = ((i % n) + n) % n;
  const a = L[i], b = L[(i + 1) % n];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, ux: a.ux + (b.ux - a.ux) * f, uz: a.uz + (b.uz - a.uz) * f, typ: f < 0.5 ? a.typ : b.typ };
}
// naechster Ringpunkt (Index, Abstand, Kachelkopie) – nur gerufen, wenn das Auto schon auf einem Gleis an der Oberflaeche steht
function glNaechster(x, z, L){
  let best = -1, bd = Infinity;
  for(let i = 0; i < L.length; i++){ const p = L[i]; const dx = glUmlauf(x - p.x), dz = glUmlauf(z - p.z), d = dx * dx + dz * dz; if(d < bd){ bd = d; best = i; } }
  if(best < 0) return null;
  const p = L[best];
  // genauer: auf dem Stueck davor oder danach
  let s = best, q = Infinity;
  for(const j of [best - 1, best]){ const a = glPunkt(L, j), b = glPunkt(L, j + 1), vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz || 1;
    const px = glUmlauf(x - a.x), pz = glUmlauf(z - a.z), t = Math.max(0, Math.min(1, (px * vx + pz * vz) / l2)), d = Math.hypot(px - vx * t, pz - vz * t);
    if(d < q){ q = d; s = j + t; } }
  return { s, quer: q, ox: x - p.x - glUmlauf(x - p.x), oz: z - p.z - glUmlauf(z - p.z) };
}
function gleisEinstieg(a, T){
  const L = gleisRing(); if(!L || a.gleis || Math.abs(a.v) < GL.V_AB || locale !== 'earth') return;
  const g = a.g.position; if(!(FS.aufGleis && FS.aufGleis(g.x, g.z, 0.5))){ a.gleisSperre = false; return; }
  if(a.gleisSperre) return;                                    // gerade heruntergefahren: erst wieder, wenn es einmal ganz vom Gleis war
  const N = glNaechster(g.x, g.z, L); if(!N || N.quer > GL.QUER) return;
  const p = glPunkt(L, N.s); if(p.typ !== 'boden') return;
  const ul = Math.hypot(p.ux, p.uz) || 1, fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), dot = (fx * p.ux + fz * p.uz) / ul;
  if(Math.abs(dot) < GL.PARALLEL) return;
  a.gleis = { s: N.s, dir: Math.sign(dot) * Math.sign(a.v || 1), ox: N.ox, oz: N.oz, rausT: 0 };
}
function gleisSchritt(a, T, dt, inp){
  const L = gleisRing(), G = a.gleis, g = a.g, th = state.throttle, DS = FS.bahn.DS;
  if(G.fall) return gleisFall(a, T, dt);
  if(th < -0.01){ if(a.v > 0.05) a.v = Math.max(0, a.v - T.BREMS * dt); else a.v = Math.max(-T.RUECK, a.v - T.ACC * 0.6 * dt); }
  else { const ziel = klemme(th, 0, 1) * (T.VMAX_GLEIS || T.VMAX), dv = ziel - a.v; a.v += Math.sign(dv) * Math.min(Math.abs(dv), (dv > 0 && a.v >= 0 ? T.ACC : a.v < 0 ? T.BREMS : T.VERZ) * dt); }   // 31.12.: Porsche auf Land 120, auf Schienen 200 km/h
  G.s += G.dir * a.v * dt / DS; G.s = ((G.s % L.length) + L.length) % L.length;
  const p = glPunkt(L, G.s), ul = Math.hypot(p.ux, p.uz) || 1, ux = p.ux / ul * G.dir, uz = p.uz / ul * G.dir;
  g.position.set(p.x + G.ox, p.y + GL.Y, p.z + G.oz);
  a.yaw = a.kurs = Math.atan2(-ux, -uz);
  const vor = glPunkt(L, G.s + G.dir * 1.2), hin = glPunkt(L, G.s - G.dir * 1.2);
  a.neig = klemme(Math.atan2(vor.y - hin.y, 2 * DS * 1.2), -0.45, 0.45);
  g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = a.neig; g.rotation.z = 0; a.roll = 0; g.visible = true;
  eva.yaw = a.yaw; eva.group.position.set(g.position.x, g.position.y + T.SITZ, g.position.z); eva.group.rotation.y = a.yaw; eva.group.visible = false;
  eva.roverVel.set(-Math.sin(a.yaw) * a.v, 0, -Math.cos(a.yaw) * a.v);
  evaKmh += (Math.abs(a.v) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
  A.inp = th !== _schubAlt || th < -0.01 ? 1 : 0; _schubAlt = th;
  // herunter: auf der Insel kraeftig lenken; auf der Bruecke: Sprung ins Meer
  const lenk = (inp && inp.yaw) || 0;
  if(p.typ === 'bruecke' && Math.abs(lenk) > GL.RAUS_LENK && g.position.y > ISLAND_Y + 6){
    G.rausT += dt;
    if(G.rausT > GL.RAUS_T * 0.6){ const sx = Math.cos(a.yaw), sz = -Math.sin(a.yaw), seite = lenk > 0 ? 1 : -1;   // rechts = (cos, -sin)
      G.fall = { t: 0, vx: -Math.sin(a.yaw) * a.v * 0.6 + sx * seite * GL.SEIT, vz: -Math.cos(a.yaw) * a.v * 0.6 + sz * seite * GL.SEIT, vy: GL.HOCH, dreh: -seite * 0.9, platsch: 0 };
      G.rausT = 0; }
    return;
  }
  if((p.typ === 'boden' || p.typ === 'kunst') && Math.abs(lenk) > GL.RAUS_LENK && Math.abs(g.position.y - GL.Y - evaFootY(g.position.x, g.position.z)) < 1.2){
    G.rausT += dt;
    if(G.rausT > GL.RAUS_T){ a.gleis = null; a.gleisSperre = true; a.v = Math.min(a.v, T.VMAX); g.position.y = evaFootY(g.position.x, g.position.z); a.yaw -= Math.sign(lenk) * 0.5; a.kurs = a.yaw; g.rotation.y = a.yaw; }
  } else G.rausT = 0;
}
// Erdtunnel von innen (Live-Wunsch 31.12.2026: "im Erdtunnel auch die Kamera hinters Auto"): bahn.js zeichnet im Erdtunnel nichts
// (keine Wand, keine Schienen). Solange ein Auto dort faehrt, laeuft ein Tunnelstueck mit (Steinroehre, Boden, Schienen, Lampen),
// je Gleispunkt ein Teil, ERD.VOR Punkte voraus und ERD.HINTER zurueck. Es ist nur sichtbar, waehrend das Auto im Erdtunnel ist.
const ERD = { R: 4.4, MITTE: 2.2, VOR: 30, HINTER: 6, LAMPE: 3 };
let _erdTeile = null;
function erdTex(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#5a4634'; x.fillRect(0, 0, 128, 128);
  for(let i = 0; i < 260; i++){ const v = 60 + Math.random() * 60 | 0; x.fillStyle = 'rgb(' + v + ',' + (v * 0.8 | 0) + ',' + (v * 0.6 | 0) + ')'; x.fillRect(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 14, 3 + Math.random() * 8); }
  x.fillStyle = 'rgba(0,0,0,0.25)'; for(let i = 0; i < 128; i += 32) x.fillRect(0, i, 128, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1); return t;
}
function erdTeileBauen(){
  const n = ERD.VOR + ERD.HINTER + 1, wand = new THREE.MeshBasicMaterial({ map: erdTex(), side: THREE.BackSide, color: 0xb8a690 });
  const roehre = new THREE.CylinderGeometry(ERD.R, ERD.R, 1, 18, 1, true); roehre.rotateX(Math.PI / 2);   // Achse entlang z
  const boden = new THREE.BoxGeometry(4.2, 0.1, 1), schiene = new THREE.BoxGeometry(0.14, 0.18, 1), lampe = new THREE.BoxGeometry(0.5, 0.15, 1.2);
  const bodenM = new THREE.MeshBasicMaterial({ color: 0x4a4038 }), schieneM = new THREE.MeshBasicMaterial({ color: 0x9a9a9a }), lampeM = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
  const T = [];
  for(let i = 0; i < n; i++){
    const g = new THREE.Group(), s = new THREE.Group();                // s wird auf die Stuecklaenge gestreckt
    const w = new THREE.Mesh(roehre, wand); w.position.y = ERD.MITTE; s.add(w);
    const b = new THREE.Mesh(boden, bodenM); b.position.y = -0.05; s.add(b);
    for(const q of [-0.75, 0.75]){ const r = new THREE.Mesh(schiene, schieneM); r.position.set(q, 0.09, 0); s.add(r); }
    const l = new THREE.Mesh(lampe, lampeM); l.position.y = ERD.MITTE + ERD.R - 0.25; l.scale.z = 1; g.add(s); g.add(l);
    g.userData.s = s; g.userData.l = l; g.visible = false; g.frustumCulled = false; scene.add(g); T.push(g);
  }
  return T;
}
const _erdA = new THREE.Vector3(), _erdB = new THREE.Vector3();
function erdTunnel(a){
  const R = gleisRing(), G = a && a.gleis, an = !!(G && !G.fall && locale === 'earth' && R && glPunkt(R, G.s).typ === 'erde');
  if(!an){ if(_erdTeile) for(const t of _erdTeile) t.visible = false; return; }
  if(!_erdTeile) _erdTeile = erdTeileBauen();
  const n = R.length, i0 = Math.floor(G.s);
  for(let k = 0; k < _erdTeile.length; k++){
    const t = _erdTeile[k], j = ((i0 + (k - ERD.HINTER) * G.dir) % n + n) % n, j2 = (j + 1) % n, p = R[j], q = R[j2];
    if(p.typ !== 'erde' && q.typ !== 'erde'){ t.visible = false; continue; }
    _erdA.set(p.x + G.ox, p.y, p.z + G.oz); _erdB.set(q.x + G.ox, q.y, q.z + G.oz);
    const l = _erdA.distanceTo(_erdB); if(l < 0.01){ t.visible = false; continue; }
    t.position.copy(_erdA).add(_erdB).multiplyScalar(0.5); t.lookAt(_erdB);
    t.userData.s.scale.z = l + 0.15; t.userData.l.visible = j % ERD.LAMPE === 0; t.visible = true;
  }
}
FS.gleisAuto = () => { const a = fahrend(); return !!(a && a.gleis); };
// Zug weg, solange ein Auto auf dem Gleis faehrt; Kamera in Glas- und Erdtunnel hinter dem Auto
const camGleis = updateCamera;
updateCamera = function(){
  const r = camGleis.apply(this, arguments);
  try {
    // Zug faehrt (man sitzt drin): Autos, die noch auf den Gleisen stehen, fahren heim (Live-Wunsch 31.12.2026: "einfach loeschen")
    if(FS.zugFahrt && FS.zugFahrt()) for(const typ in Z){ const z = Z[typ]; if(!z || z.faehrt) continue;
      if(z.gleis || (FS.aufGleis && FS.aufGleis(z.g.position.x, z.g.position.z, TYP[typ].HALB.l))){ scene.remove(z.g); Z[typ] = null; stellSichtbar(); } }
    const a = fahrend(); erdTunnel(a);
    if(a && a.gleis && locale === 'earth'){
      if(FS.zug && FS.zug.g) FS.zug.g.visible = false;
      const R = gleisRing(), p = glPunkt(R, a.gleis.s), G = a.gleis;
      // Glastunnel im Meer (Live-Befund 31.12.2026: "je nach Tiefe sieht man nur das Meer"): Kamera IN der Roehre (Radius 4,6 m, Mitte 2,2 m
      // ueber dem Gleis), GL.KAM_HINTEN m hinter dem Auto entlang der Strecke, Blick aufs Auto und voraus
      // Erdtunnel genauso (31.12.2026), dort mit dem mitlaufenden Tunnelstueck von erdTunnel()
      if((p.typ === 'glas' || p.typ === 'erde') && !G.fall){
        const DS = FS.bahn.DS, v = glPunkt(R, G.s + G.dir * 8 / DS);
        // im Erdtunnel nah genug heran, dass die Kamera selbst unter dem Boden ist (sonst schneidet am Mundloch die Oberflaeche durchs Bild)
        let h = glPunkt(R, G.s - G.dir * GL.KAM_HINTEN / DS);
        if(p.typ === 'erde') for(const d of [GL.KAM_HINTEN, 11, 8, 6, 4.5, 3]){ const q = glPunkt(R, G.s - G.dir * d / DS), qx = q.x + G.ox, qz = q.z + G.oz;
          h = q; if(q.y + GL.KAM_Y < ISLAND_Y - 0.4 || !(isOnLand(qx, qz) || isOnBeach(qx, qz))) break; }
        camera.position.set(h.x + G.ox, h.y + GL.KAM_Y, h.z + G.oz); camera.up.set(0, 1, 0); camera.lookAt(v.x + G.ox, v.y + 1.2, v.z + G.oz);
      }
    }
  } catch(e){ console.warn('Gleisfahrt:', e); }
  return r;
};
// MIT: die Wolke fliegt mit diesem Anteil des Tempos mit (sonst blieb sie bei 100 km/h sofort hinter der Kamera zurueck, die 10 m hinter dem
// Auto faehrt – deshalb sah man am Strand Staub, langsam und driftend, auf den Rally-Wegen aber nicht)
// Live 01.01.2027 abends: "viel zu viel, gerade beim Skaten sieht man die Figur irgendwann nicht mehr ... weniger und weniger dicht":
// seltener, kleiner, duenner, kuerzer; auf dem Skateboard (SK) nochmals seltener, kleiner und duenner (auch auf Sand)
const STAUB_RALLY = { T: 0.065, GROSS: 1.8, K: 1.0, DAUER: 1.15, MIT: 0.45, HOCH: 2.9, FARBE: 0xf1e9d6, SK: { T: 2.2, GROSS: 0.46, K: 0.375 } };   // 01.01. spaet: "ein klein wenig mehr" (Autos), Skateboard bleibt wie es war   // Rally-Wege: alle 50 ms je Rad, Groesse, Dichte, Lebensdauer (s, fest: vergeht, wenn sie die Kamera erreicht), Mitflug, Steigen, Farbe (hell: die Sandfarbe ging im braunen Weg unter)
function fahren(dt, inp){
  const a = fahrend(); if(!a || !dt) return;
  const T = TYP[a.typ], g = a.g, th = state.throttle;
  if(a.flug) return flugSchritt(a, T, dt);                    // Sprung (Schanze, Gleis): fester Flug bis zur Landung
  if(a.meer) return meerSchritt(a, T, dt);                    // vom Steg ins Meer gesprungen
  if(a.gleis) return gleisSchritt(a, T, dt, inp);             // auf dem Gleis von Insel zu Insel
  const sand = typeof untergrundAt === 'function' && untergrundAt(g.position.x, g.position.z) === 'sand';
  if(th < -0.01){                                              // Bremse (X / C): erst stehen, laenger gehalten rueckwaerts
    if(a.v > 0.05) a.v = Math.max(0, a.v - T.BREMS * (sand ? SAND.BREMS : 1) * dt);
    else a.v = Math.max(-T.RUECK, a.v - T.ACC * 0.6 * dt);
  } else {
    const ziel = klemme(th, 0, 1) * T.VMAX, dv = ziel - a.v;
    a.v += Math.sign(dv) * Math.min(Math.abs(dv), (dv > 0 && a.v >= 0 ? T.ACC : a.v < 0 ? T.BREMS : T.VERZ) * dt);
  }
  // lenken: nur mit Fahrt (wie ein Auto), rueckwaerts umgekehrt
  const lenk = (inp && inp.yaw) || 0, k = klemme(Math.abs(a.v) / 4, 0, 1) * Math.sign(a.v || 0);
  let nyaw = a.yaw - lenk * T.LENK * k * dt;
  // Drift (Porsche, Live-Wunsch 04.11.2026: "ab 80 km/h in den Kurven ein wenig driften"): ueber DRIFT.AB und mit Lenkeinschlag dreht das
  // Heck etwas mehr herum (Uebersteuern), die Fahrtrichtung (kurs) folgt der Nase nur mit wenig Haftung – das Auto rutscht schraeg.
  // Darunter (und rueckwaerts) haftet es wie bisher. Rutschen kostet etwas Tempo; hinten wirbelt Staub/Gischt auf (spurAn der Engine).
  let kurs = a.kurs === undefined ? a.yaw : a.kurs, haft = 14, maxSchief = 9;
  const D = T.DRIFT, driftet = D && a.v > D.AB && Math.abs(lenk) > 0.25;
  if(driftet){ nyaw -= lenk * T.LENK * D.EXTRA * klemme((a.v - D.AB) / 4, 0, 1) * dt; haft = D.HAFT; }
  const sandP = sand ? (th < -0.01 && Math.abs(lenk) > 0.3 ? SAND.QUER : SAND) : null;   // Sand: beide Autos, siehe SAND
  if(sandP && a.v > sandP.AB){
    if(Math.abs(lenk) > 0.15) nyaw -= lenk * T.LENK * sandP.EXTRA * klemme((a.v - sandP.AB) / 3, 0, 1) * dt;
    haft = Math.min(haft, sandP.HAFT); maxSchief = sandP.MAX;
  }
  if(a.v <= 0) kurs = nyaw;
  else { const d = Math.atan2(Math.sin(nyaw - kurs), Math.cos(nyaw - kurs)); kurs += d * Math.min(1, haft * dt); }
  let schief = Math.atan2(Math.sin(nyaw - kurs), Math.cos(nyaw - kurs));
  if(Math.abs(schief) > maxSchief){ schief = Math.sign(schief) * maxSchief; kurs = nyaw - schief; }   // bricht nicht ganz aus
  if(Math.abs(schief) > 0.05) a.v = Math.max(0, a.v - Math.abs(Math.sin(schief)) * (sand ? SAND.VERLUST : 3) * dt);
  const nx = g.position.x - Math.sin(kurs) * a.v * dt, nz = g.position.z - Math.cos(kurs) * a.v * dt;
  const rutscht = (D || sand) && Math.abs(schief) > 0.12, sandStaub = sand && Math.abs(a.v) > 3;   // auf Sand staubt es immer
  // Rally-Wege (Live-Befund 01.01.2027: "mit dem Porsche ueber die Rally-Strecken staubt es immer noch nicht, am Strand schon"): dort faehrt
  // man meist geradeaus, die grossen Wolken kamen aber nur beim Rutschen -> auf den Wegen dichter, groesser und laenger (STAUB_RALLY)
  const rally = sandStaub && FS.inselwelt && FS.inselwelt.aufSand && FS.inselwelt.aufSand(g.position.x, g.position.z);
  if((rutscht || sandStaub) && typeof spurAn === 'function'){ a.staubT = (a.staubT || 0) - dt;
    if(a.staubT <= 0){ a.staubT = (rally ? STAUB_RALLY.T : rutscht ? (sand ? 0.04 : 0.06) : (sand ? 0.06 : 0.1)) * (a.typ === 'skate' ? STAUB_RALLY.SK.T : 1); const c = Math.cos(nyaw), s = Math.sin(nyaw), bx = -Math.sin(kurs), bz = -Math.cos(kurs);
      if(!sand) for(const q of [-0.8, 0.8]){ const x = g.position.x + q * c + s * 1.6, z = g.position.z - q * s + c * 1.6; try { spurAn(x, z, g.position.y, 1.6, a.v, -bx, -bz); } catch(e){} }
      // Rally-Staub (Live-Wunsch 31.12.2026: "es sollte doller stauben und in den Kurven ordentlich Staub nach aussen werfen", vorher schon
      // "beim Driften seitwaerts"): grosse Wolken an den Hinterraedern, die mit der Querbewegung (Rutschen) und in Kurven nach aussen fliegen
      if(sand || rutscht) try { const vx = -Math.sin(kurs) * a.v, vz = -Math.cos(kurs) * a.v, fx = -Math.sin(nyaw), fz = -Math.cos(nyaw), l = vx * fx + vz * fz,
          qx = vx - fx * l, qz = vz - fz * l, rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
        const dreh = (nyaw - a.yaw) / Math.max(dt, 1e-3), aus = klemme(dreh * Math.abs(a.v) * 0.55, -10, 10);   // Linkskurve (dreh > 0): nach rechts
        const ox = qx * 0.7 + rx * aus, oz = qz * 0.7 + rz * aus, gross = (sand ? (rally ? STAUB_RALLY.GROSS : 1.7) + Math.min(1.3, Math.abs(a.v) / 18) : 1.5) * (a.typ === 'skate' ? STAUB_RALLY.SK.GROSS : 1);
        if(sand || Math.hypot(ox, oz) > 1.5) for(const q of [-1, 1]){ const x = g.position.x + q * c + s * 1.4, z = g.position.z - q * s + c * 1.4, art = untergrundFuer(x, z, g.position.y, 2.5);
          if(!art || art === 'wasser') continue;
          staubPuff(x, evaFootY(x, z), z, art, 3, (rally ? STAUB_RALLY.K : 1) * (a.typ === 'skate' ? STAUB_RALLY.SK.K : 1));
          let best = null, bd = 9; for(const p of spuren.staub){ if(p.alter !== 0) continue; const dd = (p.sp.position.x - x) ** 2 + (p.sp.position.z - z) ** 2; if(dd < bd){ bd = dd; best = p; } }
          if(best){ const k = 0.55 + Math.random() * 0.4; const mit = rally ? STAUB_RALLY.MIT : -0.1; best.dx = ox * k + fx * a.v * mit; best.dz = oz * k + fz * a.v * mit; best.dauer = rally ? STAUB_RALLY.DAUER : best.dauer * (sand ? 1.8 : 1.4); best.s1 *= gross; best.hoch *= rally ? STAUB_RALLY.HOCH : 1.6; if(rally && typeof spurLicht === 'function') best.sp.material.color.setHex(STAUB_RALLY.FARBE).multiplyScalar(spurLicht()); } }
      } catch(e){} } }  // Schanze: auf dem oberen Teil der Rampe, vorwaerts in Rampenrichtung und schnell genug -> Sprung
  const SB = FS.inselwelt && FS.inselwelt.schanzeBei, h = SB && a.v > 2 ? SB(g.position.x, g.position.z) : null;
  if(h && h.t >= h.S.ab && a.v >= h.S.vmin && -Math.sin(kurs) * h.S.ux - Math.cos(kurs) * h.S.uz > 0.7){
    if(T.skate){ g.position.x = nx; g.position.z = nz; a.yaw = nyaw; a.kurs = nyaw; skateAbsprung(a, h); return; }   // Skateboard: freier Flug (skateLuft)
    sprungStart(a, T, h); return flugSchritt(a, T, dt); }
  // Schanze am Stegende (flugspiel_neu.js stegKeil): die Wagenmitte oben am Keil, vorwaerts aufs Meer -> Sprung ins Wasser
  if(FS.stegKeil && a.v > 2){ const ex = -Math.sin(a.yaw), ez = -Math.cos(a.yaw), K = FS.stegKeil(g.position.x, g.position.z);
    if(K && K.t > 0.85 && ex * K.ux + ez * K.uz > 0.7){ meerStart(a, T, K); return meerSchritt(a, T, dt); } }
  const x0 = g.position.x, z0 = g.position.z;
  if(Math.abs(a.v) > 1e-4 || nyaw !== a.yaw){
    let jetzt = 0;                                                // steckt das Auto schon drin? (nur gerechnet, wenn der Weg nicht frei ist)
    if(lageFrei(nx, nz, nyaw, T)){ g.position.x = nx; g.position.z = nz; a.yaw = nyaw; a.kurs = kurs; }
    else if((jetzt = lageTreffer(x0, z0, a.yaw, T, false)) > 0 && lageTreffer(nx, nz, nyaw, T, false) <= jetzt){ g.position.x = nx; g.position.z = nz; a.yaw = nyaw; a.kurs = kurs; }   // heraus darf es immer
    else if(lageFrei(g.position.x, g.position.z, nyaw, T) && Math.abs(a.v) < 0.3){ a.yaw = nyaw; a.v = 0; }
    else {                                                     // dagegen: stehen bleiben (rueckwaerts oder lenken kommt man frei)
      if(Math.abs(a.v) > 2 && typeof playCrash === 'function') playCrash(AU.CRASH);   // Aufprall: Crash-Geraeusch, leiser als im Flugzeug
      a.v = 0; a.kurs = a.yaw;
    }
  }
  // Sicherheitsnetz: mit Gas/Bremse ueber 1 s nicht vom Fleck und verhakt (steckt drin oder vorn und hinten zu) -> zur naechsten freien Stelle
  const bewegt = Math.hypot(g.position.x - x0, g.position.z - z0);
  if(Math.abs(th) > 0.05 && bewegt < 0.02 * Math.max(dt * 60, 1)) a.steckT = (a.steckT || 0) + dt; else a.steckT = 0;
  if(a.steckT > 1){ a.steckT = 0;
    const fx = -Math.sin(a.yaw) * 0.6, fz = -Math.cos(a.yaw) * 0.6;
    if(lageTreffer(g.position.x, g.position.z, a.yaw, T, true) > 0 || (!lageFrei(g.position.x + fx, g.position.z + fz, a.yaw, T) && !lageFrei(g.position.x - fx, g.position.z - fz, a.yaw, T))){
      if(freiSchieben(a, T)){ a.v = 0; a.kurs = a.yaw; } } }
  // Abheben an Kuppen (Live-Wunsch 31.12.2026: "kann man auch springen, wenn man ueber die Steilkurve senkrecht faehrt, von vorne oder hinten"):
  // das Auto behaelt seine Steiggeschwindigkeit; faellt der Boden schneller weg als die Schwerkraft zieht, fliegt es im Bogen weiter.
  // Nur nach KUPPE.STEIG_T s Steigen (eine Stufe im Boden ist kein Sprung), ab KUPPE.VMIN, Absprung hoechstens KUPPE.VY_MAX m/s
  const K = KUPPE, boden = evaFootY(g.position.x, g.position.z), yv = g.position.y;
  if(a.luft){ a.vy -= K.G * dt; const y = yv + a.vy * dt;
    if(y <= boden){ g.position.y = boden; a.luft = false;
      if(a.vy < -K.SCHLAG){ if(typeof playCrash === 'function') playCrash(AU.CRASH * 0.3);
        if(typeof spurAn === 'function') for(const q of [-1.2, 1.2]){ const c = Math.cos(a.yaw), s = Math.sin(a.yaw); try { spurAn(g.position.x + q * c, g.position.z - q * s, boden, 2.4, 10, 0, 0); } catch(e){} } }
      a.vy = 0; a.steigT = 0; }
    else g.position.y = y; }
  else { const ball = yv + (a.vy || 0) * dt - 0.5 * K.G * dt * dt;
    if(Math.abs(a.v) > K.VMIN && (a.vy || 0) > K.VY_AB && (a.steigT || 0) >= K.STEIG_T && boden < ball - K.AB){
      a.luft = true; a.vy = Math.min(a.vy, K.VY_MAX); g.position.y = ball; }
    else { a.vy = klemme((boden - yv) / dt, -30, 30); a.steigT = a.vy > K.VY_AB ? (a.steigT || 0) + dt : 0; g.position.y = boden; } }
  if(a.luft){ a.neig = (a.neig || 0) + (klemme(Math.atan2(a.vy, Math.max(4, Math.abs(a.v))), -0.6, 0.6) - (a.neig || 0)) * Math.min(1, 4 * dt);
    g.rotation.order = 'YXZ'; g.rotation.x = a.neig; }
  else neigen(a, T, dt);
  g.rotation.y = a.yaw; g.visible = true;
  eva.yaw = a.yaw;
  eva.group.position.set(g.position.x, g.position.y + T.SITZ, g.position.z); eva.group.rotation.y = a.yaw; eva.group.visible = false;
  const kv = a.kurs === undefined ? a.yaw : a.kurs; eva.roverVel.set(-Math.sin(kv) * a.v, 0, -Math.cos(kv) * a.v);
  evaKmh += (Math.abs(a.v) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
  A.inp = th !== _schubAlt || th < -0.01 ? 1 : 0; _schubAlt = th;
  if(!a.luft) gleisEinstieg(a, T);                                         // laengs aufs Gleis: einrasten (Gleisfahrt)
}
// Neigung laengs (Rampen): Boden vorn und hinten
function neigen(a, T, dt){
  const g = a.g, l = T.HALB.l * 0.8, fx = -Math.sin(a.yaw) * l, fz = -Math.cos(a.yaw) * l;
  const ziel = klemme(Math.atan2(evaFootY(g.position.x + fx, g.position.z + fz) - evaFootY(g.position.x - fx, g.position.z - fz), 2 * l), -0.6, 0.6);
  a.neig = (a.neig || 0) + (ziel - (a.neig || 0)) * Math.min(1, 10 * dt);
  // quer (Steilkurve, 31.12.2026): Boden rechts und links, rechts hoeher -> rotation.z positiv
  const b = T.HALB.b, sx = Math.cos(a.yaw) * b, sz = -Math.sin(a.yaw) * b;
  const rz = klemme(Math.atan2(evaFootY(g.position.x + sx, g.position.z + sz) - evaFootY(g.position.x - sx, g.position.z - sz), 2 * b), -0.8, 0.8);
  a.roll = (a.roll || 0) + (rz - (a.roll || 0)) * Math.min(1, 10 * dt);
  g.rotation.order = 'YXZ'; g.rotation.x = a.neig; g.rotation.z = a.roll;
}
// Sprung (Live-Wunsch 30.12.2026: "mit beiden Autos drueber springen und immer auf der Landezone landen"): vom Absprung in fester Bahn
// zum Landepunkt (Zonenmitte, die seitliche Lage auf der Rampe bleibt), Hoehe als Bogen (peak ueber der Sehne), Dauer aus dem Tempo.
// Im Flug keine Grenzen (Bahnsteige, Zug), die Nase dreht in Rampenrichtung; Landung: Staub und ein dumpfer Schlag.
function sprungStart(a, T, h){
  const S = h.S, I = h.info, g = a.g, qm = Math.max(0, S.zoneB / 2 - T.HALB.b - 0.5), q = klemme(h.q, -qm, qm);
  const x1 = I.wx + S.lx - S.uz * q, z1 = I.wz + S.lz + S.ux * q, D = Math.hypot(x1 - g.position.x, z1 - g.position.z);
  a.flug = { t: 0, T: klemme(D / Math.max(a.v, 1), S.tMin, S.tMax), x0: g.position.x, z0: g.position.z, y0: g.position.y, x1, z1,
    y1: evaFootY(x1, z1), H: S.peak, yaw0: a.yaw, yaw1: Math.atan2(S.ux, S.uz) + Math.PI, D: Math.max(1, D),
    r0: a.roll || 0, dir: S.kipp ? (Math.abs(a.roll || 0) > 0.03 ? Math.sign(a.roll) : Math.sign(S.kipp)) : 0 };   // schraeger Kicker: Schraube
}
function flugSchritt(a, T, dt){
  const f = a.flug, g = a.g; f.t += dt; const u = Math.min(1, f.t / f.T);
  g.position.x = f.x0 + (f.x1 - f.x0) * u; g.position.z = f.z0 + (f.z1 - f.z0) * u;
  g.position.y = f.y0 + (f.y1 - f.y0) * u + 4 * f.H * u * (1 - u);
  const dy = (f.y1 - f.y0) + 4 * f.H * (1 - 2 * u), dw = Math.atan2(Math.sin(f.yaw1 - f.yaw0), Math.cos(f.yaw1 - f.yaw0));
  a.yaw = f.yaw0 + dw * Math.min(1, u * 3); a.kurs = a.yaw; a.neig = Math.atan2(dy, f.D) * 0.8;
  g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = a.neig;
  g.rotation.z = f.dir ? f.r0 + (f.dir * 2 * Math.PI - f.r0) * u * u * (3 - 2 * u) : (a.roll || 0) * (1 - u); g.visible = true;   // Schraube: volle Umdrehung bis zur Landung
  eva.yaw = a.yaw; eva.group.position.set(g.position.x, g.position.y + T.SITZ, g.position.z); eva.group.rotation.y = a.yaw; eva.group.visible = false;
  eva.roverVel.set((f.x1 - f.x0) / f.T, 0, (f.z1 - f.z0) / f.T);
  evaKmh += (f.D / f.T * 3.6 - evaKmh) * Math.min(1, 8 * dt);
  if(u < 1) return;
  a.flug = null; a.luft = false; a.vy = 0; a.steigT = 0; a.v = Math.min(a.v, T.VMAX) * 0.85; a.neig = 0; g.rotation.x = 0; a.roll = 0; g.rotation.z = 0;
  if(typeof playCrash === 'function') playCrash(AU.CRASH * 0.35);
  if(typeof spurAn === 'function') for(const q of [-1.2, 1.2]) for(const l of [-2, 0, 2]){ const c = Math.cos(a.yaw), s = Math.sin(a.yaw);
    try { spurAn(g.position.x + q * c + l * s, g.position.z - q * s + l * c, g.position.y, 2.6, 12, 0, 0); } catch(e){} }
}
// Sprung vom Steg ins Meer (31.12.2026, Live-Wunsch "hinten ueber eine kleine Schanze ins Wasser springen, danach soll das Fahrzeug
// wieder am Strand spawnen"): freier Bogen in Fahrtrichtung (Absprung aus Tempo), Platsch wie von der Bruecke (Ringe, Spritzer, Ton),
// eintauchen, dann kurze Blende und das Auto steht am Strand vor dem Steg, Nase zum Steg – gleich nochmal
// Weite fest (Live-Wunsch 31.12.2026: "25 m oder 30 m weit ballistisch springen"): 25 m langsam bis 30 m mit Vollgas, immer derselbe hohe Bogen
// (VY m/s nach oben); die Vorwaertsgeschwindigkeit ergibt sich aus der Flugzeit bis zur Wasserlinie
const MEER = { VY: 7, WEIT: [25, 30], V_WEIT: [4, 22], SINK: 1.4, WIEDER: 1.6, START_D: -16 };
function meerStart(a, T, K){
  const g = a.g, ex = -Math.sin(a.yaw), ez = -Math.cos(a.yaw), see = seaYAt(g.position.x, g.position.z, 0), h = Math.max(0, g.position.y - see);
  const tFlug = (MEER.VY + Math.sqrt(MEER.VY * MEER.VY + 2 * GL.G * h)) / GL.G;
  const k = klemme((a.v - MEER.V_WEIT[0]) / (MEER.V_WEIT[1] - MEER.V_WEIT[0]), 0, 1), vh = (MEER.WEIT[0] + (MEER.WEIT[1] - MEER.WEIT[0]) * k) / tFlug;
  // Schraube (Live-Wunsch 31.12.2026: Kicker "anschraegen, so dass man perfekt eine Schraube dreht"): vom Kippen auf dem schraegen Keil
  // weiter in dieselbe Richtung, eine volle Umdrehung bis zum Eintauchen
  const r0 = a.roll || 0, dir = K.kipp ? (Math.abs(r0) > 0.03 ? Math.sign(r0) : Math.sign(K.kipp)) : 0;
  a.meer = { t: 0, vx: ex * vh, vz: ez * vh, vy: MEER.VY, platsch: 0, unten: 0, R: K.R, x0: g.position.x, z0: g.position.z, T: tFlug, r0, dir };
}
function meerSchritt(a, T, dt){
  const M = a.meer, g = a.g; M.t += dt;
  if(!M.platsch){
    M.vy -= GL.G * dt; g.position.x += M.vx * dt; g.position.z += M.vz * dt; g.position.y += M.vy * dt;
    a.neig = klemme(Math.atan2(M.vy, Math.hypot(M.vx, M.vz)) * 0.8, -0.9, 0.6);
    const see = seaYAt(g.position.x, g.position.z, 0);
    if(g.position.y <= see){ M.platsch = M.t; M.unten = see; M.vx = M.vz = 0;
      try { wasserRing(g.position.x, g.position.z, 4, 1.2); setTimeout(() => wasserRing(g.position.x, g.position.z, 3, 0.9), 260); wasserTropfen(g.position.x, g.position.z, 4, 1.2, 50); } catch(e){}
      platschTon(1.2); }
  } else {
    g.position.y = Math.max(M.unten - 3, g.position.y - MEER.SINK * dt);                    // taucht ein
    if(M.t - M.platsch > MEER.WIEDER){                                                       // wieder am Strand vor dem Steg
      const R = M.R, w = FS.stegLokal(R, MEER.START_D, 0), x = R.info.wx + w.x, z = R.info.wz + w.z;
      frischDrin(a); a.yaw = R.rot;                           // wie gerade eingestiegen (Live-Befund 31.12.2026: danach fuhr es nicht mehr)
      g.position.set(x, evaFootY(x, z), z); g.rotation.order = 'YXZ'; g.rotation.set(0, a.yaw, 0, 'YXZ');
      eva.yaw = a.yaw; eva.group.position.set(x, g.position.y + T.SITZ, z); eva.group.rotation.y = a.yaw; eva.group.visible = false; eva.roverVel.set(0, 0, 0);
      if(typeof flashFade === 'function') flashFade(0.3);
      return;
    }
  }
  const um = Math.min(1, M.t / (M.T || 1)), rz = M.platsch ? 0 : M.dir ? M.r0 + (M.dir * 2 * Math.PI - M.r0) * um * um * (3 - 2 * um) : M.r0 * (1 - um);
  g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = a.neig; g.rotation.z = rz; g.visible = true;
  eva.yaw = a.yaw; eva.group.position.set(g.position.x, Math.max(g.position.y, ISLAND_Y) + T.SITZ, g.position.z); eva.group.rotation.y = a.yaw; eva.group.visible = false;
  eva.roverVel.set(M.vx, 0, M.vz); evaKmh += (Math.hypot(M.vx, M.vz) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
}
// X losgelassen (Flugspiel.html readInput -> schubHalten: "weiter mit der jetzigen Fahrt"): im Auto zaehlt dessen Tempo, nicht das des
// abgestellten Fliegers (das war immer 0, der Schub stand danach auf null; Live-Befund 31.12.2026 nach dem Sprung ins Wasser)
const schubHaltenAuto = schubHalten;
schubHalten = function(){ const a = fahrend(); if(a && locale === 'earth'){ const T = TYP[a.typ]; return klemme(a.v / ((a.gleis && T.VMAX_GLEIS) || T.VMAX), 0, 1); }
  return schubHaltenAuto.apply(this, arguments); };
// Skateboard fahren (Live-Wunsch 01.01.2027): wie ein Auto (Schub rechter Stick, linker Stick lenkt, LT bremst und faehrt rueckwaerts,
// Y ein/aus, Schanzen/Schraube/Steg wie gehabt), aber die Figur bleibt sichtbar und steht in der Surf-Haltung darauf (surfen.js skatePose:
// Clip 'skate', Fuesse laengs aufs Brett). B = Trick (Live-Wunsch: "wenn der Trick gemacht wird, muss das Board frei unter dem Spieler
// einmal drehen koennen"): die Figur springt TRICK.H_FIG m hoch, das Brett TRICK.H_BRETT m und dreht sich dabei einmal um seine
// Laengsachse (Kickflip), in TRICK.T s. Die Hoehe des Hopsers wird vor jedem Fahrschritt herausgerechnet (a.hop), damit Kuppen und
// Steigen davon nichts merken.
const TRICK = { T: 0.75, H_FIG: 1.0, H_BRETT: 0.65 };
// In der Luft (Live-Wunsch 01.01.2027: "auch ueber die normalen Kicker den Kickflip machen"): die Figur bleibt auf ihrer Bahn, das Brett
// sinkt TRICK_LUFT.H m unter die Fuesse, dreht sich einmal und kommt zurueck
const TRICK_LUFT = { T: 0.6, H: 0.35 };
// Frei fliegen (Live-Wunsch 01.01.2027: "ohne die Sperre bei den Spruengen ... auf dem Bahnsteig fahren und auf dem Bahnhofsdach, ueber den
// Porsche oder das Feuerwehrauto springen"): A springt echt (SKF.A_VY m/s hoch: ~3,8 m, ueber das Feuerwehrauto, SKF.A_SCHUB m/s
// schneller), Kicker werfen das Brett so hoch wie sonst das Auto (S.peak), dann ballistisch mit dem eigenen Tempo, in der Luft lenkt man
// etwas (SKF.LUFT_LENK). Gelandet wird auf allem, was unter dem Brett liegt und hoechstens SKF.STUFE m hoeher ist als das Brett:
// Boden, Bahnsteig, Bahnhofsdach, Autodach (SKF.AUTO_H). Am Boden sperrt nur eine Kante (Bahnsteigkante, Autoseite): zwischen Brettmitte
// und Umrisspunkt steigt der Boden auf SKF.KANTE_D m mehr als SKF.STEIL mal so viel (ueber ~68 Grad) – Schraegen wie Steilkurve, Wall
// und Rampen faehrt man hinauf, egal wie (Live-Befund 01.01.2027: erst galt jede Stufe ueber 0,45 m auf 0,5 m als Wand, die Steilkurve
// sperrte). Hoeher hinauf geht es nur springend; ueber eine Kante hinaus faellt man (mehr Gefaelle als SKF.FALL mal der Weg in diesem
// Bild plus STUFE). Unter dem Dach stoesst der Kopf an (SKF.KOPF), die Saeulen sperren.
const SKF = { G: 12, WIEDER: 1.6, STUFE: 0.45, KANTE_AB: 0.25, KANTE_D: 0.15, STEIL: 2.5, FALL: 1.5, A_VY: 9.6, A_SCHUB: 2, LUFT_LENK: 0.6, KOPF: 1.6, SAEULE_R: 0.4, SCHLAG: 6, AUTO_H: { porsche: 1.35, feuer: 2.96 },
  FUJI_V: 160 / 3.6, FUJI_B: 14, FUJI_S: 0.25, KLETTER_T: 2.6, KLETTER_FAHRT: 8, KLETTER_V: 10, ABSPRUNG_H: 10 };   // Godzillas Rueckenwand: so lange hinauf, danach mindestens so schnell   // Fuji-Abfahrt: hoechstens 160 km/h, bis 14 m/s^2 ab 25 % Gefaelle (fujiAbfahrt)
// Flaechen ueber dem Boden, auf denen das Brett stehen kann (Oberkante hoechstens bis): Bahnhofsdach, Autodaecher
function skObenAuf(x, z, bis){
  let best = -Infinity; if(locale !== 'earth') return best;
  const B = FS.bahn, L = B && B.bfLokal ? B.bfLokal(x, z) : null;
  if(L){ const S = B.STEIG, t = L.y0 + S.DACH_OBEN; if(Math.abs(L.u) < L.b.lang * S.DACH_L / 2 && Math.abs(Math.abs(L.w) - S.DACH_M) < S.DACH_B / 2 && t <= bis) best = t; }
  const auto = (typ, px, py, pz, yaw) => { const t = py + (SKF.AUTO_H[typ] || 0); if(SKF.AUTO_H[typ] && t <= bis && t > best && inRechteck(x, z, px, pz, yaw, TYP[typ].HALB, 0)) best = t; };
  for(const typ in Z){ const a = Z[typ]; if(a && !a.faehrt) auto(typ, a.g.position.x, a.g.position.y, a.g.position.z, a.yaw); }
  for(const [k, h] of _stell){ if(!h.visible || !h.parent || !h.parent.visible || h.userData.typ === 'skate') continue; const w = stellWelt(h);
    if(Math.abs(x - w.x) < 8 && Math.abs(z - w.z) < 8) auto(h.userData.typ, w.x, w.y, w.z, w.yaw); }
  const SL = FS.stadtleben; if(SL && SL.dachBei){ const t = SL.dachBei(x, z, bis); if(t > best) best = t; }   // KI-Polizei und -Feuerwehr
  return best;
}
const evaFootYSk = evaFootY;
evaFootY = function(x, z){ const y = evaFootYSk.apply(this, arguments); if(_skY === null) return y; const o = skObenAuf(x, z, _skY + SKF.STUFE); return o > y ? o : y; };
// Dachunterkante ueber (x, z), wenn man unter einem Bahnhofsdach ist (sonst null)
function skDecke(x, z){ const B = FS.bahn, L = locale === 'earth' && B && B.bfLokal ? B.bfLokal(x, z) : null; if(!L) return null; const S = B.STEIG;
  return Math.abs(L.u) < L.b.lang * S.DACH_L / 2 && Math.abs(Math.abs(L.w) - S.DACH_M) < S.DACH_B / 2 ? L.y0 + S.DACH_OBEN - S.DACH_D : null; }
function skSaeule(x, z, y){ const B = FS.bahn, L = locale === 'earth' && B && B.bfLokal ? B.bfLokal(x, z) : null; if(!L) return false; const S = B.STEIG;
  if(Math.abs(Math.abs(L.w) - S.SAEULE_M) > SKF.SAEULE_R || y > L.y0 + S.SAEULE_OBEN || Math.abs(L.u) > L.b.lang * S.SAEULE_L + SKF.SAEULE_R) return false;
  const u0 = -L.b.lang * S.SAEULE_L, k = Math.round((L.u - u0) / S.SAEULE_AB); return Math.abs(L.u - (u0 + k * S.SAEULE_AB)) < SKF.SAEULE_R; }
// Kante, Saeule oder Dachkante vor dem Kopf (fuer lageTreffer und den Flug); gy = Flaeche am Umrisspunkt (x, z), cx/cz = Brettmitte
function skStufe(x, z, gy, cx, cz){ if(_skY === null) return false; const y = _skY;
  if(gy > y + SKF.KANTE_AB && cx !== undefined){                // hoeher als das Brett: gibt es dazwischen eine Kante?
    const l = Math.hypot(x - cx, z - cz), n = Math.max(1, Math.ceil(l / SKF.KANTE_D)), seg = l / n; let vor = evaFootY(cx, cz);
    for(let i = 1; i <= n; i++){ const h = i === n ? gy : evaFootY(cx + (x - cx) * i / n, cz + (z - cz) * i / n); if(h - vor > SKF.STEIL * seg + 0.05) return true; vor = h; } }
  if(skSaeule(x, z, y)) return true;
  const d = skDecke(x, z); return d !== null && y < d && y + SKF.KOPF > d; }
// frei fuer das fliegende Brett in Hoehe y? (wie lageTreffer, aber Hindernisse in der Hoehe des Bretts; Menschen, Tiere, Feuer ueberfliegt es;
// steckt es schon im Zug, darf es hinaus)
function skFrei(x, z, yaw, T, y, zugEgal){
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for(const [lx, lz] of umriss(T)){ const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    if(skStufe(wx, wz, evaFootY(wx, wz), x, z) || (!zugEgal && imZug(wx, y + 0.5, wz)) || festGenau(wx, y + 0.3, wz) || festGenau(wx, y + 1.2, wz)) return false; }
  return true;
}
function skateAbsprung(a, h){ const S = h.S, r0 = a.roll || 0, vy = Math.sqrt(2 * SKF.G * S.peak);
  a.sl = { vy, t: 0, r0, tR: 2 * vy / SKF.G, dir: S.kipp ? (Math.abs(r0) > 0.03 ? Math.sign(r0) : Math.sign(S.kipp)) : 0 }; a.luft = false; a.vy = 0; }   // schraeger Kicker: Schraube
function skateSprung(a){ if(!a || a.sl || a.flug || a.luft || a.meer || a.gleis || a.trick) return;
  a.sl = { vy: SKF.A_VY, t: 0, r0: a.roll || 0, tR: 0, dir: 0 }; if(a.v > 0.5) a.v = Math.max(a.v, Math.min(TYP.skate.VMAX, a.v + SKF.A_SCHUB)); }   // schneller (Fuji-Abfahrt) bleibt schneller
function skateLuft(a, T, dt, inp){
  const g = a.g, L = a.sl; L.t += dt;
  if(L.platsch !== undefined) return skatePlatsch(a, T, dt);
  const lenk = (inp && inp.yaw) || 0; a.yaw -= lenk * T.LENK * SKF.LUFT_LENK * dt; a.kurs = a.yaw;
  const y0 = g.position.y, nx = g.position.x - Math.sin(a.yaw) * a.v * dt, nz = g.position.z - Math.cos(a.yaw) * a.v * dt;
  L.vy -= SKF.G * dt; let y = y0 + L.vy * dt;
  const d = skDecke(g.position.x, g.position.z); if(d !== null && y0 < d && y + SKF.KOPF > d && L.vy > 0){ y = Math.max(y0, d - SKF.KOPF); L.vy = 0; }   // Kopf ans Dach
  _skY = Math.max(y, y0);
  if(Math.abs(a.v) > 1e-3){ if(skFrei(nx, nz, a.yaw, T, _skY, imZug(g.position.x, y0 + 0.5, g.position.z))){ g.position.x = nx; g.position.z = nz; }
    else { if(Math.abs(a.v) > 3 && typeof playCrash === 'function') playCrash(AU.CRASH * 0.5); a.v = 0; } }   // dagegen: faellt senkrecht weiter
  _skY = y0; const boden = evaFootY(g.position.x, g.position.z);                                           // Flaeche unter dem Brett (hoechstens Stufe hoeher)
  if(!evaSolid(g.position.x, g.position.z) && typeof seaYAt === 'function'){ const see = seaYAt(g.position.x, g.position.z, 0);   // ins Wasser
    if(y <= Math.max(see, boden) + 0.05 && L.vy <= 0){ g.position.y = see; L.platsch = 0; L.unten = see; a.v = 0;   // Boden ueber dem Meer liegt ueber dem Wasserspiegel
      try { wasserRing(g.position.x, g.position.z, 3, 1); setTimeout(() => wasserRing(g.position.x, g.position.z, 2.4, 0.8), 260); wasserTropfen(g.position.x, g.position.z, 3, 1, 40); } catch(e){}
      platschTon(1); return; } }
  if(y <= boden && L.vy <= 0){ y = boden;
    if(L.vy < -SKF.SCHLAG && typeof playCrash === 'function') playCrash(AU.CRASH * 0.25);
    if(typeof spurAn === 'function' && L.vy < -SKF.SCHLAG) for(const q of [-0.4, 0.4]){ const c = Math.cos(a.yaw), s = Math.sin(a.yaw); try { spurAn(g.position.x + q * c, g.position.z - q * s, boden, 1.2, 8, 0, 0); } catch(e){} }
    a.sl = null; a.vy = 0; a.steigT = 0; a.luft = false; a.neig = 0; a.roll = 0; }
  g.position.y = y;
  const um = L.tR ? Math.min(1, L.t / L.tR) : 0;
  if(a.sl){ a.neig = klemme(Math.atan2(L.vy, Math.max(4, Math.abs(a.v))) * 0.5, -0.5, 0.5); a.roll = L.dir ? L.r0 + (L.dir * 2 * Math.PI - L.r0) * um * um * (3 - 2 * um) : L.r0 * Math.max(0, 1 - L.t * 4); }
  g.rotation.order = 'YXZ'; g.rotation.set(a.neig || 0, a.yaw, a.roll || 0, 'YXZ'); g.visible = true;
  eva.yaw = a.yaw; eva.roverVel.set(-Math.sin(a.yaw) * a.v, L.vy, -Math.cos(a.yaw) * a.v);
  evaKmh += (Math.abs(a.v) * 3.6 - evaKmh) * Math.min(1, 8 * dt);
}
// Im Wasser gelandet: eintauchen, nach SKF.WIEDER s kurze Blende und das Brett steht an der letzten Stelle an Land (a.skLetzt)
function skatePlatsch(a, T, dt){
  const g = a.g, L = a.sl; L.platsch += dt; g.position.y = Math.max(L.unten - 1.5, g.position.y - 1.2 * dt);
  if(L.platsch < SKF.WIEDER) return;
  const P = a.skLetzt || { x: g.position.x, z: g.position.z, yaw: a.yaw }; frischDrin(a); a.yaw = a.kurs = P.yaw;
  g.position.set(P.x, evaFootY(P.x, P.z), P.z); g.rotation.order = 'YXZ'; g.rotation.set(0, a.yaw, 0, 'YXZ'); eva.yaw = a.yaw;
  if(typeof flashFade === 'function') flashFade(0.3);
}
// Brett rechnen: Flaechen in Brett-Hoehe an (_skY), in der Luft skateLuft, sonst fahren; ueber eine Kante hinaus (Boden faellt mehr als die
// Stufe) fliegt es weiter statt hinunterzuspringen
// Fuji-Abfahrt (Live-Wunsch 01.01.2027: "wenn man den Fuji runterfaehrt, sollte man waehrend der Abfahrt auf 160 km/h beschleunigen und
// dann auf ebener Flaeche wieder normal auf 80 zurueckgehen ueber die Zeit"): am Fuji-Hang bergab zieht die Schwerkraft das Brett ueber
// VMAX hinaus (bis SKF.FUJI_V, je steiler desto mehr, voll ab SKF.FUJI_S Gefaelle). Das Bremsen darueber kommt von fahren(): oberhalb
// des Ziels nimmt es mit VERZ (1,2 m/s^2) ab, unten in der Ebene also in rund 18 s von 160 zurueck auf 80 km/h. Am Hang faellt das Brett
// meist in kurzen Stuecken (a.luft) – das zaehlt mit.
function fujiAbfahrt(a, vVor, y0, dt){
  const g = a.g; if(a.sl || a.flug || a.meer || a.gleis || !dt || vVor <= 1 || !FS.fujiHier || !FS.fujiHier(g.position.x, g.position.z)) return;
  const fall = y0 - g.position.y; if(fall <= 0) return;
  const s = fall / Math.max(0.01, vVor * dt);
  a.v = Math.max(a.v, Math.min(SKF.FUJI_V, vVor + SKF.FUJI_B * klemme(s / SKF.FUJI_S, 0, 1) * dt));
}
function skateSchritt(a, dt, inp){
  const g = a.g, y0 = g.position.y; let r;
  _skY = y0; FS.skateRechnet = true; FS.riesenAus = !!(a.sl && a.sl.mega);   // Fuji-Hang, Godzilla-Flaeche (inselwelt.js); im Mega-Sprung ohne Godzilla
  try {
    // Godzillas Rueckenwand hinauf (inselwelt.js riesenSchanze 'klettern'): gefuehrt, laeuft mit ihm mit
    if(a.gzKlett){ const K = a.gzKlett; K.t += dt; const u = Math.min(1, K.t / K.T), s = u * u * (3 - 2 * u), W = FS.riesenWelt ? FS.riesenWelt(K.R, K.lx, K.lz0 + (K.lz1 - K.lz0) * s) : null;
      if(!W || a.flug || a.meer || a.gleis) a.gzKlett = null;
      else { g.position.set(W.x, W.y, W.z); a.yaw = a.kurs = W.yaw + Math.PI; g.rotation.y = a.yaw; a.sl = null; a.luft = false; a.vy = 0; a.gzTrag = null; if(eva) eva.yaw = a.yaw;
        if(u >= 1) a.gzKlett = null; return r; } }
    // auf dem laufenden Godzilla: mitgetragen und mitgedreht (inselwelt.js riesenAuf/riesenTrag)
    if(a.gzTrag && !a.sl && FS.riesenTrag){ const W = FS.riesenTrag(a.gzTrag); if(W){ g.position.x = W.x; g.position.z = W.z; a.yaw += W.dyaw; if(a.kurs !== undefined) a.kurs += W.dyaw; g.rotation.y = a.yaw; } }
    if(a.sl && !a.flug && !a.meer && !a.gleis) r = skateLuft(a, TYP.skate, dt, inp);
    else { a.sl = null; const vVor = a.v; r = fahren(dt, inp); fujiAbfahrt(a, vVor, y0, dt);
      const M = !a.sl && !a.flug && !a.meer && !a.gleis && a.v > 3 && FS.riesenSchanze ? FS.riesenSchanze(g.position.x, g.position.z, g.position.y, -Math.sin(a.yaw), -Math.cos(a.yaw)) : null;
      if(M && M.art === 'klettern'){ a.gzKlett = { R: M.R, lx: M.lx, lz0: M.lz0, lz1: M.lz1, t: 0, T: gzKletterT(M, SKF.KLETTER_FAHRT, SKF.KLETTER_T) }; a.v = Math.max(a.v, SKF.KLETTER_V); }   // Rueckenwand hinauf
      else if(M){ a.sl = { vy: Math.sqrt(2 * SKF.G * Math.max(5, M.yZiel - g.position.y)), t: 0, r0: 0, tR: 0, dir: 0, mega: true }; a.v = Math.max(a.v, M.v); a.luft = false; a.vy = 0; }   // Godzilla-Schanze
      if(!a.sl && !a.luft && !a.flug && !a.meer && g.position.y < ISLAND_Y + 3 && evaSolid(g.position.x, g.position.z)) a.skLetzt = { x: g.position.x, z: g.position.z, yaw: a.yaw };
      if(!a.sl && !a.flug && !a.meer && !a.gleis && !a.luft && y0 - g.position.y > SKF.STUFE + SKF.FALL * Math.abs(a.v) * dt){ g.position.y = y0; a.sl = { vy: 0, t: 0, r0: a.roll || 0, tR: 0, dir: 0 }; a.vy = 0; } }
    a.gzTrag = !a.sl && !a.flug && !a.meer && !a.gleis && FS.riesenAuf ? FS.riesenAuf(g.position.x, g.position.y, g.position.z) : null;
  } finally { _skY = null; FS.skateRechnet = false; FS.riesenAus = false; }
  return r;
}
const _skq = new THREE.Quaternion(), _skv = new THREE.Vector3();
function skateVor(a){ skateTrickAb(a); if(a.hop){ a.g.position.y -= a.hop; a.hop = 0; } }
function skateNach(a, dt){
  const g = a.g, T = TYP.skate, dreh = g.userData.dreh;
  let hb = 0, hf = 0, rot = 0;
  if(a.trick){
    if(a.gleis || (a.meer && a.meer.platsch) || (a.sl && a.sl.platsch !== undefined)) a.trick = null;
    else { const luft = a.trick.art === 'luft', K = luft ? TRICK_LUFT : TRICK; a.trick.t += dt; const u = Math.min(1, a.trick.t / K.T), s = 4 * u * (1 - u);
      if(luft){ hb = -K.H * s; hf = 0; } else { hb = K.H_BRETT * s; hf = K.H_FIG * s; }
      rot = 2 * Math.PI * u * u * (3 - 2 * u);
      if(u >= 1){ a.trick = null; hb = hf = rot = 0; if(!luft && typeof playCrash === 'function') playCrash(AU.CRASH * 0.12); } }
  }
  a.hop = hb; g.position.y += hb; if(dreh) dreh.rotation.z = rot;
  if(dt){ skateTricks(a, dt); skateTrickAuf(a); }
  g.updateMatrix(); _skq.setFromEuler(g.rotation);
  _skv.set(SK.FUSS.x, T.SITZ + SK.FUSS.y + (hf - hb), SK.FUSS.z).applyQuaternion(_skq);
  eva.group.position.set(g.position.x + _skv.x, g.position.y + _skv.y, g.position.z + _skv.z);
  eva.group.quaternion.copy(_skq);
  eva.group.visible = !(a.meer && a.meer.platsch) && !(a.sl && a.sl.platsch > 0.3) && !(a.gleis && a.gleis.fall && a.gleis.fall.platsch);   // auch von der Bruecke ins Wasser: abgetaucht wie der Porsche
  a.kalT = (a.kalT || 0) + dt;
  if(FS.fig) FS.fig.aktion = 'skate';                         // fgr.js: keine Lauf-/Stehanimation darueber
  if(FS.surfen && FS.surfen.skatePose) FS.surfen.skatePose(a.kalT);
}
// Skateboard auf Knopfdruck (Live-Wunsch 01.01.2027 abends, erst LB + RB, dann "auf dem Steuerkreuz sind noch Tasten frei" -> D-Pad links
// an/aus: "steht man auf dem Skateboard; drueckt man nochmal, verschwindet es einfach; drueckt man Y zum Absteigen, verschwindet es auch", "im Flug oder Sprung Y druecken,
// dann waere man im Fall fuer den Fallschirm"): zu Fuss (am Boden) kommt das Brett unter die Figur, Absteigen nimmt es weg. In der Luft
// hoeher als SKF.ABSPRUNG_H ueber dem Boden: freier Fall mit Fallschirm (fgr.js sprungVomBrett, im naechsten Bild), darunter faellt die
// Figur einfach auf die Fuesse. Tastatur: K.
let _lbrbAlt = false, _sprungWartet = null;
function lbrbNeu(){ const gp = typeof gamepadIndex !== 'undefined' && gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  const an = !!(gp && gp.buttons[14] && gp.buttons[14].pressed) || !!(typeof keys !== 'undefined' && keys['KeyK']), neu = an && !_lbrbAlt;   // D-Pad links (14)
  _lbrbAlt = an; return neu; }
function skateRufen(){
  if(!zuFuss() || !eva.onGround || fahrend()) return false;
  if(Z.skate){ scene.remove(Z.skate.g); Z.skate = null; }
  const p = eva.group.position, yaw = eva.yaw || 0, g = autoModell('skate'); scene.add(g);
  g.position.set(p.x, evaFootY(p.x, p.z), p.z); g.rotation.y = yaw;
  Z.skate = { g, heim: null, v: 0, yaw, faehrt: false, typ: 'skate' };
  einsteigen({ art: 'frei', typ: 'skate' }); return true;
}
function skateWeg(a){
  const p = a.g.position, yaw = a.yaw, f = FS.fujiHoehe ? FS.fujiHoehe(p.x, p.z) : null, boden = Math.max(evaFootY(p.x, p.z), f === null ? -1e9 : f);
  const luft = !!(a.sl || a.luft), vy = a.sl ? a.sl.vy : (a.vy || 0), vx = -Math.sin(yaw) * a.v, vz = -Math.cos(yaw) * a.v, x = p.x, y = p.y, z = p.z;
  skateAb(a); a.faehrt = false; a.v = 0; a.gzKlett = null; a.gzTrag = null; scene.remove(a.g); if(Z.skate === a) Z.skate = null;
  eva.rover = null; eva.roverVel = null; eva.group.visible = true; eva.yaw = yaw; state.throttle = 0;
  eva.group.position.set(x, luft ? y : evaFootY(x, z), z); eva.vy = luft ? vy : 0; eva.onGround = !luft;
  if(luft && y - boden > SKF.ABSPRUNG_H) _sprungWartet = { vx, vy, vz, yaw };
  return true;
}
function skateAb(a){
  if(a){ skateVor(a); a.trick = null; a.sl = null; a.rt = null; if(a.g.userData.dreh) a.g.userData.dreh.rotation.z = 0; }
  if(FS.fig && FS.fig.aktion === 'skate') FS.fig.aktion = null;
  if(FS.surfen && FS.surfen.figurFrei) FS.surfen.figurFrei();
}
// B = Kickflip: am Boden mit Hopser, in der Luft (Sprung, Kicker, Schanze, Steg) nur das Brett; auf dem Gleis nicht
function skateTrick(a){ if(!a || a.trick || a.gleis || (a.meer && a.meer.platsch)) return; a.trick = { t: 0, art: a.sl || a.flug || a.luft || a.meer ? 'luft' : 'kick' }; }
// Knopf A (die Engine nutzt ihn im Fahrzeug nicht; fgr.js springt nur zu Fuss)
let _aAlt = true;
function aNeu(){ const gp = typeof gamepadIndex !== 'undefined' && gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  const an = !!(gp && gp.buttons[0] && gp.buttons[0].pressed), neu = an && !_aAlt; _aAlt = an; return neu; }
// Gas und Bremse am Controller (Live-Wunsch 01.01.2027 spaet: "solange man RT drueckt, gibt das Auto Gas / bleibt bei vollem Schub, laesst
// man los, rollt es aus und wird langsam langsamer. Drueckt man LT, bremst es aktiv wie jetzt mit X" – Autos und Skateboard): RT (analog) ist
// der Schub, LT oder X gehalten = Bremse, danach rueckwaerts (fahren: state.throttle -0,2), nichts gedrueckt = 0 (ausrollen mit VERZ).
// Damit ist der rechte Stick frei (Tricks, skateStick). Die Tastatur bleibt wie sie war: W/S/C/Shift schalten zurueck auf die Stufen.
let _padSchub = true;
function padSchub(){
  const gp = typeof gamepadIndex !== 'undefined' && gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  if(keys['KeyW'] || keys['KeyS'] || keys['KeyC'] || keys['ShiftLeft'] || keys['ShiftRight']) _padSchub = false;
  if(!gp) return;
  const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0, x = !!(gp.buttons[2] && gp.buttons[2].pressed);
  if(rt > 0.05 || lt > 0.05 || x) _padSchub = true;
  if(!_padSchub) return;
  // X bremst hier nicht mehr (Live-Wunsch 02.01.2027: "x als bremse in autos und dem skateboard braucht es nicht, dann wird x frei"):
  // nur LT. Die Engine stellt bei gehaltenem X den Schub auf -0,2 (readInput) – das wird hier jedes Bild ueberschrieben.
  state.throttle = lt > 0.15 ? -0.2 : rt > 0.05 ? Math.min(1, rt) : 0;
}
// Tricks in der Luft (Live-Wunsch: "ueber den rechten Stick Saltos und Schrauben wie beim Snowboard im SFG-Spiel", finale.js): rechter
// Stick seitlich = Schraube (um die Hochachse, SKT.SPIN rad/s), vor/zurueck = Salto (SKT.FLIP, vor = Nase runter). Sauber gelandet =
// Schraube auf halbe Umdrehungen (+-SKT.TOL_S, 75 Grad), Salto auf ganze (+-SKT.TOL_F, 90 Grad; mehr Spielraum als im SFG-Spiel: hier spielt vor allem der Kleine); sonst "Uff": das Brett verliert SKT.UFF seines Tempos. Nach
// der Landung dreht sich der Rest weich zurueck (SKT.AUS). Gedreht wird um die Koerpermitte (SKT.MITTE m ueber dem Brett), in skateNach
// auf die Lage gelegt und in skateVor wieder abgezogen (wie hop).
const SKT = { SPIN: 8, FLIP: 7.5, TOL_S: 1.31, TOL_F: 1.57, UFF: 0.4, AUS: 7, MITTE: 0.9, TOT: 0.25 };
function skateStick(){
  const gp = typeof gamepadIndex !== 'undefined' && gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null;
  let x = 0, y = 0;                                              // nur am Controller (Tastatur bleibt, wie sie war)
  if(gp){ const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0; if(Math.abs(ax) > SKT.TOT) x = ax; if(Math.abs(ay) > SKT.TOT) y = ay; }
  return { x, y };
}
function skateTricks(a, dt){
  const R = a.rt || (a.rt = { spin: 0, flip: 0, luft: false });
  const luft = !!((a.sl && a.sl.platsch === undefined) || a.flug) && !a.gzKlett;
  if(luft){ if(!R.luft){ R.luft = true; R.spin = 0; R.flip = 0; }
    const s = skateStick(); R.spin -= s.x * SKT.SPIN * dt; R.flip += s.y * SKT.FLIP * dt; return; }
  if(R.luft){ R.luft = false;
    const sr = R.spin - Math.round(R.spin / Math.PI) * Math.PI, fr = R.flip - Math.round(R.flip / (2 * Math.PI)) * 2 * Math.PI;
    if((Math.abs(sr) > SKT.TOL_S || Math.abs(fr) > SKT.TOL_F) && !(a.sl && a.sl.platsch !== undefined)){ a.v *= 1 - SKT.UFF; if(typeof playCrash === 'function') playCrash(AU.CRASH * 0.3); }
    R.spin -= Math.round(R.spin / (2 * Math.PI)) * 2 * Math.PI; R.flip = fr; }        // Rest (hoechstens eine halbe Drehung) dreht zurueck
  const k = Math.max(0, 1 - SKT.AUS * dt); R.spin *= k; R.flip *= k; if(Math.abs(R.spin) < 1e-3) R.spin = 0; if(Math.abs(R.flip) < 1e-3) R.flip = 0;
}
const _rtq = new THREE.Quaternion(), _rtM = new THREE.Vector3();
function skateTrickAuf(a){ const R = a.rt; if(!R || (!R.spin && !R.flip)) return; const g = a.g;
  _rtq.setFromEuler(g.rotation); _rtM.set(0, SKT.MITTE, 0).applyQuaternion(_rtq);
  const mx = g.position.x + _rtM.x, my = g.position.y + _rtM.y, mz = g.position.z + _rtM.z;
  g.rotation.order = 'YXZ'; g.rotation.y += R.spin; g.rotation.x += R.flip; _rtq.setFromEuler(g.rotation); _rtM.set(0, SKT.MITTE, 0).applyQuaternion(_rtq);
  const o = [mx - _rtM.x - g.position.x, my - _rtM.y - g.position.y, mz - _rtM.z - g.position.z]; g.position.x += o[0]; g.position.y += o[1]; g.position.z += o[2];
  a.rtAuf = { spin: R.spin, flip: R.flip, o }; }
function skateTrickAb(a){ const A = a.rtAuf; if(!A) return; const g = a.g; g.rotation.y -= A.spin; g.rotation.x -= A.flip; g.position.x -= A.o[0]; g.position.y -= A.o[1]; g.position.z -= A.o[2]; a.rtAuf = null; }
const updateRoverAuto = updateRover;
updateRover = function(dt, inp){ const a = fahrend();
  if(a) padSchub();
  if(a){ if(a.typ !== 'skate') return fahren(dt, inp); skateVor(a); const r = dt ? skateSchritt(a, dt, inp) : undefined; skateNach(a, dt || 0); return r; }
  return updateRoverAuto.apply(this, arguments); };

// ---- B: Wasserstrahl (Feuerwehr); im Porsche tut B nichts -------------------------------------------------------------------------
const buttonBAuto = buttonB;
buttonB = function(){
  const a = fahrend(); if(a){ if(a.typ === 'feuer') A.strahlT = AU.STRAHL_T; else if(a.typ === 'skate') skateTrick(a); return; }
  return buttonBAuto.apply(this, arguments);
};
function strahlAus(){ if(A.strahl){ scene.remove(A.strahl); A.strahl = null; } A.strahlT = 0; }
const _dw = new THREE.Vector3(), _zl = new THREE.Vector3(), _ab = new THREE.Vector3(), _ri = new THREE.Vector3();
function strahl(dt){
  const a = fahrend();
  if(A.strahlT <= 0 || !a || a.typ !== 'feuer'){ if(A.strahl) strahlAus(); return; }
  A.strahlT -= dt;
  if(!A.strahl){ A.strahl = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1, 10), waterJetMat); A.strahl.userData.deko = true; scene.add(A.strahl); }
  const g = a.g, fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
  _dw.copy(g.userData.duese || _dw.set(0, 3.5, -2)).applyAxisAngle(_ab.set(0, 1, 0), a.yaw).add(g.position);
  _zl.set(g.position.x + fx * AU.STRAHL_WEIT, evaFootY(g.position.x + fx * AU.STRAHL_WEIT, g.position.z + fz * AU.STRAHL_WEIT) + 0.5, g.position.z + fz * AU.STRAHL_WEIT);
  const m = A.strahl;
  m.visible = Math.floor(A.strahlT * 14) % 2 === 0;
  m.position.copy(_dw).lerp(_zl, 0.5); m.scale.set(1, _dw.distanceTo(_zl), 1);
  m.quaternion.setFromUnitVectors(_ab.set(0, -1, 0), _ri.copy(_zl).sub(_dw).normalize());
  if(extinguishNear(_zl.x, _zl.z, AU.LOESCH_R)) A.feuerT = AU.FEUER_AB[0] + Math.random() * (AU.FEUER_AB[1] - AU.FEUER_AB[0]);
  if(A.strahlT <= 0) strahlAus();
}

// ---- Insel, Feuer, Sirene ----------------------------------------------------------------------------------------------------------
function inselHier(x, z){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const i = islandInfo(pcx + dx, pcz + dz);
    if(i && Math.hypot(x - i.wx, z - i.wz) < i.radius * 1.15) return Object.assign({ cx: pcx + dx, cz: pcz + dz }, i); }
  return null;
}
function feuerAufInsel(I){ if(!I) return []; return feuerListe().filter(f => Math.hypot(f.x - I.wx, f.z - I.wz) < I.radius * 1.15); }
// Kleines Feuer auf der Insel (nur im Feuerwehrauto): auf der Wiese, frei von Bahn, Vorfeld, Bauten, Gleis, See; >= 120 m vom Auto
function kleinesFeuer(I, ax, az){
  const pk = parkLocal(I.cx, I.cz);
  for(let n = 0; n < 40; n++){
    const w = Math.random() * Math.PI * 2, r = I.radius * (0.3 + Math.random() * 0.55), lx = Math.cos(w) * r, lz = Math.sin(w) * r, x = I.wx + lx, z = I.wz + lz;
    if(Math.abs(lx) < 45 || (pk && inParkLocal(pk, lx, lz, 20)) || Math.hypot(x - ax, z - az) < 120) continue;
    const R = FEUER.R * AU.FEUER_KLEIN + 6; let ok = true;
    for(let k = 0; k <= 8 && ok; k++){ const a = k * Math.PI / 4, px = x + (k < 8 ? Math.cos(a) * R : 0), pz = z + (k < 8 ? Math.sin(a) * R : 0);
      if(!isOnLand(px, pz) || ueberSee(px, pz) || hitsBuilding(px, ISLAND_Y + 1, pz, false) || hitsBuilding(px, ISLAND_Y + 6, pz, false) || (FS.aufGleis && FS.aufGleis(px, pz, 4))) ok = false; }
    if(!ok) continue;
    const f = makeFire(x, z); f.group.scale.setScalar(AU.FEUER_KLEIN); f.group.userData.feuerR = FEUER.R * AU.FEUER_KLEIN;
    aiFires.push({ grp: f.group, x, z, r: 25, owner: null, auto: true });
    return true;
  }
  return false;
}
function sireneAn(){
  if(!soundOn || !audioCtx || audioCtx.state !== 'running'){ sireneAus(); return; }
  if(!A.osc){ A.osc = audioCtx.createOscillator(); A.osc.type = 'square'; A.gain = audioCtx.createGain(); A.gain.gain.value = AU.SIRENE;
    A.osc.connect(A.gain).connect(audioCtx.destination); A.osc.frequency.value = 660; A.osc.start(); A.sirT = 0; A.hoch = true; }
}
function sireneAus(){ if(A.osc){ try { A.osc.stop(); } catch(e){} try { A.osc.disconnect(); } catch(e){} A.osc = null; A.gain = null; } }
function sireneTakt(dt){
  if(!A.osc) return;
  A.sirT += dt; if(A.sirT >= 0.5){ A.sirT -= 0.5; A.hoch = !A.hoch; A.osc.frequency.setValueAtTime(A.hoch ? 660 : 500, audioCtx.currentTime); }   // Ta-Tue
}

// ---- Motorsound (auto_snd.js, Live-Wunsch 04.11.2026): Standgas und Fahren als Schleifen, mit der Fahrt uebergeblendet --------------
// Im Stand nur Standgas, mit der Fahrt lauter Fahren und hoeher; das Feuerwehrauto tiefer (TON.TIEF). Nur, solange man selbst faehrt.
const TON = { VOL: 0.42, TIEF: 0.72, q: null, laedt: false };
function autoTon(a){
  if(typeof audioCtx === 'undefined' || !audioCtx || !window.AUTO_SND || typeof decodeSound !== 'function') return;
  const an = !!a && soundOn && locale === 'earth' && audioCtx.state === 'running';
  if(an && !TON.q && !TON.laedt){ TON.laedt = true;
    Promise.all([decodeSound(window.AUTO_SND.leer), decodeSound(window.AUTO_SND.fahrt)]).then(([bl, bf]) => {
      TON.laedt = false; if(TON.q) return;
      const mk = (buf) => { const g = audioCtx.createGain(); g.gain.value = 0; g.connect(audioCtx.destination);
        const s = audioCtx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g); s.start(); return { s, g }; };
      TON.q = { leer: mk(bl), fahrt: mk(bf) };
    }).catch(() => { TON.laedt = false; }); }
  if(!TON.q) return;
  const t = audioCtx.currentTime, T = a ? TYP[a.typ] : null, f = a ? klemme(Math.abs(a.v) / T.VMAX, 0, 1) : 0;
  const tief = a && a.typ === 'feuer' ? TON.TIEF : 1;
  // Live-Befund 04.11.2026 (2x "wellenfoermig"): Fahren ist jetzt nur noch die gleichmaessige Schleife aus 5,4-6,15 s der Aufnahme (konstante
  // Drehzahl, Lautstaerke ausgeglichen, auto_snd.js), mit der Fahrt etwas hoeher und lauter; das Standgas nur im Stand und beim Anfahren
  // (bis FAHRT_AB der Hoechstfahrt uebergeblendet).
  // Weicher Uebergang (Live-Wunsch 04.11.2026): ueber das erste Viertel der Hoechstfahrt, leistungsgleich (cos/sin, keine Delle in der
  // Mitte). Fahren ist seit 04.11.2026 das gleichmaessige Blubbern ("engine-47745", ~22 Hz): mit der Fahrt etwas schneller und lauter.
  const FAHRT_AB = 0.25, fahr = klemme(f / FAHRT_AB, 0, 1), wl = Math.cos(fahr * Math.PI / 2), wf = Math.sin(fahr * Math.PI / 2);
  TON.q.leer.g.gain.setTargetAtTime(an ? TON.VOL * wl : 0, t, 0.3);
  TON.q.fahrt.g.gain.setTargetAtTime(an ? TON.VOL * (0.8 + 0.3 * f) * wf : 0, t, 0.3);
  TON.q.leer.s.playbackRate.setTargetAtTime(tief * (1 + 0.2 * fahr), t, 0.4);
  TON.q.fahrt.s.playbackRate.setTargetAtTime(tief * (0.85 + 0.4 * f), t, 0.5);
}

// ---- jedes Bild ------------------------------------------------------------------------------------------------------------------
let _uhr = 0;
const updateCameraAuto = updateCamera;
// Hochflug-Kamera (Live-Wunsch 01.01.2027: "wenn man ueber den Vulkan springt, muss die Kamera etwas weiter nach hinten und weiter nach
// oben, sonst sieht man den Spieler nicht"): fliegt das Skateboard hoch ueber dem Boden (ab KAMH.AB m, voll ab KAMH.VOLL m; Godzillas
// Mega-Schanze immer voll), schiebt sich die Kamera weich um bis zu KAMH.HINTEN m nach hinten und KAMH.HOCH m nach oben und schaut auf
// die Figur statt voraus. Die Engine-Kamera rechnet jedes Bild von ihrem eigenen Stand (KAMH.basis) weiter, sonst liefe der Versatz auf.
const KAMH = { HINTEN: 12, HOCH: 9, AB: 4, VOLL: 10, T: 1.5, w: 0, basis: null };
function kamHoch(){
  const a = fahrend(), dt = typeof dtCam === 'number' ? Math.min(0.1, dtCam) : 1 / 60;   // Bildzeit der Engine
  let ziel = 0;
  if(a && a.typ === 'skate' && ((a.sl && a.sl.platsch === undefined) || a.luft) && eva && locale === 'earth'){   // freier Sprung oder Fallen (Kraterrand) const p = a.g.position, f = FS.fujiHoehe ? FS.fujiHoehe(p.x, p.z) : null;
    const bo = Math.max(evaFootY(p.x, p.z), f === null ? -1e9 : f); ziel = a.sl && a.sl.mega ? 1 : klemme((p.y - bo - KAMH.AB) / (KAMH.VOLL - KAMH.AB), 0, 1); }
  KAMH.w += (ziel - KAMH.w) * Math.min(1, dt * KAMH.T);
  if(KAMH.w < 0.002 && ziel === 0){ KAMH.w = 0; KAMH.basis = null; return; }
  KAMH.basis = (KAMH.basis || new THREE.Vector3()).copy(camera.position);
  const g = eva.group.position, w = KAMH.w, bx = Math.sin(eva.yaw), bz = Math.cos(eva.yaw), la = (typeof EVA_LOOK_AHEAD === 'number' ? EVA_LOOK_AHEAD : 14) * (1 - w);
  camera.position.set(camera.position.x + bx * KAMH.HINTEN * w, camera.position.y + KAMH.HOCH * w, camera.position.z + bz * KAMH.HINTEN * w);
  camera.lookAt(g.x - bx * la, g.y + 1.2, g.z - bz * la);
}
// Kamera nicht in Godzilla (Live 01.01.2027 spaet: "man ist teilweise im Godzilla und sieht seine Knochen"): am steilen Ruecken hing sie
// hinter und unter der Figur im Koerper. Steht seine Flaeche an der Kamera oder auf halbem Weg zur Figur hoeher, geht sie GZKAM.UEBER m darueber.
const GZKAM = { UEBER: 2.5 };
function gzKamera(){
  if(!FS.riesenHoehe || !FS.riesen || !FS.riesen.some(R => R.fahr) || !eva || !eva.group || (FS.sprung && FS.sprung.aktiv)) return;
  const c = camera.position, p = eva.group.position, mx = (c.x + p.x) / 2, mz = (c.z + p.z) / 2, my = (c.y + p.y) / 2;
  const h1 = FS.riesenHoehe(c.x, c.z), h2 = FS.riesenHoehe(mx, mz); let hoch = 0;
  if(h1 !== null) hoch = Math.max(hoch, h1 + GZKAM.UEBER - c.y); if(h2 !== null) hoch = Math.max(hoch, 2 * (h2 + GZKAM.UEBER - my));
  if(hoch > 0){ c.y += hoch; camera.lookAt(p.x, p.y + 1.2, p.z); }
}
updateCamera = function(){
  if(KAMH.basis) camera.position.copy(KAMH.basis);
  const r = updateCameraAuto.apply(this, arguments);
  try { kamHoch(); } catch(e){ KAMH.w = 0; KAMH.basis = null; }
  try { gzKamera(); } catch(e){}
  try {
    const jetzt = performance.now() / 1000, dt = _uhr ? Math.min(0.1, jetzt - _uhr) : 0; _uhr = jetzt; A.t += dt;
    stellAuffrischen();
    stellNah();
    const a = fahrend();
    for(const typ in Z){ const z = Z[typ]; if(z && z.faehrt && z !== a){ z.faehrt = false; z.v = 0; } }   // z. B. Reset: das Auto bleibt stehen
    // Blaulicht und Sirene: nur, solange man im Feuerwehrauto sitzt und es auf der Insel brennt (Live-Wunsch 04.11.2026, bestaetigt:
    // aussteigen = aus, wieder einsteigen = an); geparkte Feuerwehrautos bleiben dunkel und still
    const brenntHier = !!(a && a.typ === 'feuer' && feuerAufInsel(inselHier(a.g.position.x, a.g.position.z)).length > 0);
    if(Z.feuer) blaulicht(Z.feuer.g, brenntHier && a === Z.feuer, A.t);
    if(brenntHier){ sireneAn(); if(A.gain) A.gain.gain.setTargetAtTime(AU.SIRENE, audioCtx.currentTime, 0.15); sireneTakt(dt); } else sireneAus();
    // kleine Feuer: nur, solange man selbst Feuerwehr faehrt und es auf der Insel nicht brennt
    if(a && a.typ === 'feuer'){ const I = inselHier(a.g.position.x, a.g.position.z);
      if(I && !feuerAufInsel(I).length){ A.feuerT -= dt; if(A.feuerT <= 0){ A.feuerT = kleinesFeuer(I, a.g.position.x, a.g.position.z) ? AU.FEUER_AB[1] : 5; } } }
    // Anzeigen im Auto (Live-Wunsch 04.11.2026): kein Gyroskop, keine Hoehe; Radar nur im Feuerwehrauto (nach hudKlassen von flugspiel_neu.js)
    const b = document.body;
    if(b && b.classList && a){ b.classList.toggle('ohneGyro', true); b.classList.toggle('ohneRadar', a.typ !== 'feuer'); }
    if(a){
      if(typeof stopSiren === 'function' && typeof sirenOsc !== 'undefined' && sirenOsc) stopSiren();   // im Auto keine andere Sirene
      if(FS.fahrBalken) FS.fahrBalken({ schub: Math.abs(state.throttle) < 0.02 ? schubHalten() : klemme(state.throttle, 0, 1),   // losgelassen: das Tempo (Live-Wunsch 02.01.2027)
        bremst: state.throttle < -0.01, v: a.v }, !!A.inp);
    }
    strahl(dt);
    autoTon(a && a.typ !== 'skate' ? a : null);
    if(a && a.typ === 'skate' && eva) eva.group.visible = !(a.meer && a.meer.platsch) && !(a.sl && a.sl.platsch > 0.3) && !(a.gleis && a.gleis.fall && a.gleis.fall.platsch);   // untergetaucht: weg
    if(aNeu() && a && a.typ === 'skate') skateSprung(a);
    if(lbrbNeu() && !(FS.hafen && FS.hafen.kran && FS.hafen.kran.aktiv)){ if(a && a.typ === 'skate') skateWeg(a); else if(!a) skateRufen(); }   // am Kran: D-Pad links = Plan
    if(_sprungWartet){ const s = _sprungWartet; _sprungWartet = null; if(eva && !eva.rover && FS.sprungVomBrett) FS.sprungVomBrett(eva.group.position.x, eva.group.position.y, eva.group.position.z, s.vx, eva.vy || s.vy, s.vz, s.yaw); }
    if(Z.skate) Z.skate.g.scale.setScalar(Z.skate.faehrt ? 1 : SK.GROSS);          // abgestellt: gross wie die geparkten
    // Lichter des Porsche nachts (Eigenleuchten, keine Kegel)
    const n = klemme(FS.nacht || 0, 0, 1); for(const l of PO.licht) l.emissiveIntensity = n * 1.6;
    // weit weg und nicht drin: das Auto faehrt heim an seine Wache; in Weltall/Mond unsichtbar
    for(const typ in Z){ const z = Z[typ]; if(!z) continue;
      if(z !== a && eva && Math.hypot(eva.group.position.x - z.g.position.x, eva.group.position.z - z.g.position.z) > AU.HEIM_WEIT){ scene.remove(z.g); Z[typ] = null; stellSichtbar(); continue; }
      z.g.visible = locale === 'earth'; }
  } catch(err){ console.warn('Auto:', err); }
  return r;
};
// Radar im Feuerwehrauto: die Feuer der Insel (rot), das naechste zuerst; im Porsche nichts
const footTargetsAuto = footTargets;
footTargets = function(){
  const a = locale === 'earth' && fahrend();
  if(a){ if(a.typ !== 'feuer') return [];
    const p = a.g.position, L = feuerAufInsel(inselHier(p.x, p.z)).sort((u, w) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(w.x - p.x, w.z - p.z));
    return L.map(f => ({ x: f.x, z: f.z, col: '#ff3b30' })); }
  return footTargetsAuto.apply(this, arguments);
};
porscheLaden(); skateLaden();
FS.autoIntern = { imAuto: (x, z, rand) => { for(const typ in Z){ const a = Z[typ]; if(a && inRechteck(x, z, a.g.position.x, a.g.position.z, a.yaw, TYP[typ].HALB, rand || 0)) return true; } return false; },
  TYP, AU, FEUER, PO, Z, wache, autoNah, lageFrei, einsteigen, aussteigen, feuerListe, trifftFeuer, trifftAuto, inselHier, feuerAufInsel, kleinesFeuer, fahrend, stadtPorsche, verteilung, VERT, SK, TRICK, TRICK_LUFT, KAMH, fujiAbfahrt, SKF, skateTrick, skateSprung, skFrei, skStufe, skObenAuf, skSetY: (y) => { _skY = y; }, skateRufen, skateWeg, stell: _stell };
// Inseln, die schon vor dieser Datei gebaut waren (Startinsel), neu bauen: sonst fehlen dort Parkplatz und Autos bis zum naechsten Aufbau
if(typeof refreshIslands === 'function') refreshIslands();
})();
