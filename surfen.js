// Flugspiel – Inselwelt Abschnitt 5b "Surfen" (INSELWELT_KONZEPT.md). Laedt nach fgr.js und zug.js (und surfboard_glb.js davor).
//
// Mechanik aus dem SFG-Finale (finale.js, "Surfen auf Brandungswellen"): eigenes, feines Wellenfeld, Wellenreihen laufen von der See
// auf den Strand zu (hier: auf den runden Inselstrand zu, die Kaemme liegen als Ringe um die Insel), freie Fahrt mit Schwung im
// Bezugssystem der Wellen, Tricks, Monsterwellen bis 30 m, die Engine-Duenung wird dabei abgesenkt.
// - Seit 04.11.2026 wie im SFG (Live-Wunsch): mit dem Brett ins Wasser = ab Schwimmtiefe steht man darauf und faehrt frei (auch ohne Welle);
//   keine Erklaertexte; A wechselt jederzeit zwischen Stehen und Paddeln, B springt; Sturz = Waschgang (wie im SFG), danach paddelnd auf
//   dem Brett; an den Strand gefahren = Brett in der Hand, Y = zurueck an seinen Platz.
//   (Die Beschreibung darunter ist der fruehere Ablauf.)
// - Surfstraende auf 4 Inseln (SURF): am Strand steckt ein Brett im Sand (gelbes Y = nehmen). Mit dem Brett ins Wasser laufen =
//   lospaddeln (auf dem Brett liegen), auf der Front einer Welle A (oder B) = aufstehen und surfen.
// - Brandung nur vor diesen Straenden und nur, solange dort jemand mit dem Brett im Wasser ist (Feld blendet weich ein und aus).
// - Surfen: linker Stick links/rechts lenken, vor = pumpen, zurueck = bremsen; A/B springen; LT/RT bzw. Q/E drehen, rechter Stick
//   bzw. I/K Flip. Unsauber gelandet = runtergefallen -> schwimmen (fgr.js); Y am treibenden Brett = wieder drauf (paddeln).
// - Paddeln: linker Stick (vor = paddeln, links/rechts drehen); Y = vom Brett ins Wasser.
// - Am Strand angekommen: man steht auf dem Sand, das Brett liegt daneben (Y = wieder nehmen). Getragen: Y = ablegen.
// - Verlaesst man die Insel (weiter als WEG_R m vom Strand), steckt das Brett wieder an seinem Platz.
// Die Figur (fgr.js) bleibt die Spielfigur: beim Paddeln und Surfen setzt diese Datei fig.aktion = 'surfen' (fgr.js laesst dann die
// Clips in Ruhe) und spielt 'swim' (paddeln) bzw. 'skate' (stehen) selbst; beim Runterfallen uebernimmt das Schwimmen aus fgr.js
// (ueber evaEnterDinghy). seaYAt liefert im aktiven Feld die Hoehe der Brandung – so schwimmen Figur und Brett auf ihr.
(function(){
'use strict';
const FS = window.FS_NEU; if(!FS || !FS.archipel){ console.warn('surfen.js: FS_NEU fehlt'); return; }
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const winkel = (w) => Math.atan2(Math.sin(w), Math.cos(w));

// ---- Surfstraende: Inselnummer (1-basiert), Richtung des Strands (Grad, lokal: x = cos, z = sin), Grundhoehe der Wellen ----------
// Gewaehlt mit C:/tmp/fz/surf_wahl.js: freies Meer >= 500 m vor dem Strand (+-200 m seitlich), weit weg von Steg (>= 70 Grad),
// Gleis und Bruecken (>= 390 m, nur Insel 1: 650 m), Landebahn samt Anflug (|x| > 110 m), Haeuser >= 90 m, Baeume >= 60 m.
const SURF = [
  { nr: 1, w: 225, H: 2 },                     // Startinsel (europa): kleine Wellen zum Ueben
  { nr: 12, w: 180, H: 3.5 },                  // europa
  { nr: 7, w: 180, H: 2.5 },                   // asien
  { nr: 13, w: 165, H: 5, monster: true },     // asien: nach 2 Minuten auf dem Wasser Monsterwellen bis 30 m
];
const SURF_NR = new Map(SURF.map(s => [s.nr, s]));
const SAND = 1.12;                             // BEACH_FACTOR der Engine
const HEIM_R = 1.06;                           // Brettplatz: mitten auf dem Sandring (Anteil des Radius)
const WEG_R = 700;                             // so weit vom Strand weg kommt das Brett wieder an seinen Platz
const GREIF = 3.2;                             // Y-Reichweite am Brett (m)
// Wartet das Brett (steckt am Strand, liegt, treibt), ist es BRETT_GROSS mal so gross – man sieht es von weitem (Live-Wunsch 01.01.2027,
// wie beim Skateboard: "mach das Surfbrett 3mal so gross"); genommen, getragen, gepaddelt, gesurft normal
const BRETT_GROSS = 3;
const TRICK_NAMEN = false;                     // kurz den Namen eines gelungenen Tricks zeigen (seit 04.11.2026 aus: keine Statistik, keine Texte)

// ---- Wellen (aus finale.js; d = Abstand zur Sandkante, negativ = draussen, waechst zum Strand; q = Bogen laengs des Strands) ----
const WEL = { L: 70, V: 10, C0: -440, ANLAUF: 120, BRICHT: -30, SEE: -3.5, Q: 220, QRAND: 60,
  HALT: 0.35, G: 0.9, REIB: 0.12, SCHUB: 1.2, VMAX: 20, TRAG: 0.35 };
const VY_MAX = 25;
const PADDEL = { V: 3, DREH: 1.8, TIEF: 0.5, WELLE: 0.3 };   // m/s, rad/s, Figur unter der Brettoberkante, Mitnahme auf der Front (Anteil V)
const welle = { t: 0, wasserT: 0, amp: 0, mesh: null, hoehen: new Map(), off: new Map(), angesagt: new Set() };
let _rbN = 0;

// ---- Zustand --------------------------------------------------------------------------------------------------------------------
// modus: 'aus' | 'tragen' | 'paddeln' | 'surfen'; brett.ort: 'heim' | 'hand' | 'unter' | 'liegt' | 'treibt'
// Brettplatz einer Surfinsel (lokal zur Inselmitte) – fuer die Wegweiser (inselwelt.js)
function brettLokal(nr){ const S = SURF_NR.get(nr), e = S && FS.archipel.ARCHIPEL.find(a => a.nr === nr); return e ? heimLokal(e, S) : null; }
// Ringe (ringe.js): das Brett am Strand (GREIF m) und ein liegengelassenes/treibendes Brett
function ringZonen(){
  const Z = [];
  if(islandCells) for(const [, isl] of islandCells){ const h = isl && isl.userData.surfHeim; if(!h || !h.visible) continue;
    Z.push({ art: 'surf', x: isl.position.x + h.position.x, z: isl.position.z + h.position.z, y: ISLAND_Y, r: GREIF }); }
  const B = sf.brett; if(B.ort === 'liegt' || B.ort === 'treibt') Z.push({ art: 'surf', x: B.x, z: B.z, y: B.y || ISLAND_Y, r: GREIF });
  return Z;
}
const sf = FS.surfen = { skatePose: (kt) => { figurClip('skate', 1); fuesseAusrichten(kt); }, figurFrei: () => figurFrei(), ringZonen, brettLokal, modus: 'aus', strand: null, heimKey: null, brett: { ort: 'heim', x: 0, y: 0, z: 0, yaw: 0 }, welle, SURF, WEL };
const ab = { x: 0, z: 0, y: 0, vy: 0, a: 0, vb: 0, drift: 0, luft: false, luftT: 0, spin: 0, spin0: 0, flip: 0, qv: 0, lx: 0, lz: 0,
  wH: 0, vp: 0, yaw: 0, t: 0, kalT: 0, camW: 0, v: 0, vz: 0 };

// ---- Brett-Modell (surfboard_glb.js: Nase +Z, 1,90 m; hier um 180 Grad gedreht: Nase -Z = vorn wie die Figur) -------------------
let vorlage = null, brettOben = 0.04;
const ersatzMat = new THREE.MeshLambertMaterial({ color: 0xf4f1e6 }), streifMat = new THREE.MeshLambertMaterial({ color: 0x1f8fd0 });
function brettModell(){
  const g = new THREE.Group();
  if(vorlage){ const o = vorlage.clone(true); o.rotation.y = Math.PI; g.add(o); }
  else {                                                     // Ersatz, bis das Modell geladen ist (oder ohne surfboard_glb.js)
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.9), ersatzMat); g.add(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.085, 1.7), streifMat); g.add(s);
  }
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
  return g;
}
function brettTauschen(halter){ halter.clear(); halter.add(brettModell()); }
(function laden(){
  if(!window.SURF_GLB || !THREE.GLTFLoader) return;
  const b = atob(window.SURF_GLB.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    vorlage = gl.scene; vorlage.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(vorlage); if(isFinite(bb.max.y)) brettOben = Math.max(0.02, bb.max.y);
    brettTauschen(brettG);
    for(const [, isl] of islandCells){ const h = isl && isl.userData.surfHeim; if(h) brettTauschen(h.userData.innen); }
  }, (e) => console.warn('Surfbrett-GLB', e));
})();
const brettG = new THREE.Group(); brettG.add(brettModell()); brettG.visible = false; scene.add(brettG);

// ---- Brett am Strand jeder Surfinsel (buildIsland, lokale Koordinaten -> in jeder Kachel-Kopie) ----------------------------------
function heimLokal(e, S){ const th = S.w * Math.PI / 180, r = e.r * HEIM_R; return { x: Math.cos(th) * r, z: Math.sin(th) * r, th }; }
const buildIslandSurf = buildIsland;
buildIsland = function(cx, cz){
  const g = buildIslandSurf.apply(this, arguments);
  try {
    const e = g && FS.archipel.inselAn(cx, cz), S = e && SURF_NR.get(e.nr);
    if(S){
      const P = heimLokal(e, S), h = new THREE.Group(), innen = new THREE.Group();
      innen.add(brettModell()); h.add(innen); h.userData.innen = innen; h.userData.key = cx + ',' + cz;
      // steckt fast senkrecht im Sand (25 cm tief), die Oberseite zum Meer
      h.position.set(P.x, ISLAND_Y + (0.95 * Math.sin(1.4) - 0.25) * BRETT_GROSS, P.z); h.rotation.set(1.4, Math.atan2(Math.cos(P.th), Math.sin(P.th)), 0, 'YXZ');
      h.scale.setScalar(BRETT_GROSS);
      g.add(h); g.userData.surfHeim = h;
      const D = surfDeko(cx, cz);                                       // Torii und Meoto-Iwa (Wahrzeichen am Surfstrand)
      if(D && D.torii){ const T = toriiBauen(); T.position.set(D.torii.x, ISLAND_Y + TORII.Y, D.torii.z); T.rotation.y = -D.torii.a; T.userData.surfDeko = 'torii'; g.add(T); }
      if(D && D.meoto){ const M = meotoBauen(); M.position.set(D.meoto.x, 0, D.meoto.z); M.rotation.y = -D.meoto.a; M.userData.surfDeko = 'meoto'; g.add(M); }
    }
  } catch(err){ console.warn('Surfen:', err); }
  return g;
};
// ---- Wahrzeichen am Surfstrand (Live-Wunsch 04.11.2026): Torii neben dem Brett, Meoto-Iwa vor dem Strand ------------------------------
// Wie im SFG-Finale (etappe6.js baueTorii / baueMeotoIwa): das weisse Ryobu-Torii steht auf dem Sand ~TORII_Q m seitlich vom Brett (die
// andere Seite als der Leuchtturm, inselwelt.js), Saeulen laengs des Strands, Durchgang zum Meer. Die zwei Felsen mit dem Strohseil
// stehen im Meer vor dem Strand, in einer Linie vor Brett, Tor und Leuchtturm (Live-Wunsch 04.11.2026, wie im SFG), MEOTO_D m vor der
// Sandkante; vorher seitlich vom Wellenfeld (gut 370 m daneben). Beim Surfen sind sie Grenze: dagegen = Waschgang, paddelnd = stehen bleiben.
// Plaetze werden geprueft (frei von Gleis, Roehren, Bruecken, Steg, Hafen, Haeusern, Baeumen; Felsen ganz im offenen Meer), sonst die
// naechste Stelle. Grenzen genau nach dem Modell (trifftSurfDeko in hitsBuilding): Saeulen und Gestell, Balken oben (Flieger), Felsen
// als Ellipsoide etwas innerhalb der Oberflaeche – keine unsichtbaren Waende; zwischen den Saeulen und zwischen den Felsen ist frei.
const TORII_Q = [-20, -30, -42, 20, 30], TORII = { SA: 4.2, H: 12, R: 0.52, Y: -0.3 };
const MEOTO_Q = [0, -15, 15, -30, 30, -50, 50], MEOTO_D = [170, 210, 140];
const MEOTO_FELS = [{ dz: -26, h: 16, b: 13 }, { dz: 24, h: 22, b: 16 }], MEOTO_FREI = 34;   // m Pruefradius um die Mitte (Sockel bis ~20 m)
const _deko = new Map();
let _dekoSucht = false;
// Lage (lokal zur Inselmitte) fuer Insel (cx, cz): { torii: { x, z, a }, meoto: { x, z, a } } (a = Richtung zum Meer) oder null
function surfDeko(cx, cz){
  const key = cx + ',' + cz;
  if(_deko.has(key)) return _deko.get(key);
  const e = FS.archipel.inselAn(cx, cz), S = e && SURF_NR.get(e.nr), info = islandInfo(cx, cz);
  if(!S || !info){ _deko.set(key, null); return null; }                 // keine Surfinsel: gemerkt (hitsBuilding fragt oft)
  if(_dekoSucht) return null;
  _dekoSucht = true; _deko.set(key, null);
  const D = { torii: null, meoto: null };
  try {
    const th = S.w * Math.PI / 180, P = heimLokal(e, S), r = Math.hypot(P.x, P.z), rs = info.radius * SAND;
    const W = (x, z) => ({ x: info.wx + x, z: info.wz + z });
    const st = FS.stegRahmen ? FS.stegRahmen(cx, cz) : null;
    const vomSteg = (x, z) => { if(!st) return 1e9; const w = W(x, z), dx = w.x - (info.wx + st.rx * rs), dz = w.z - (info.wz + st.rz * rs), l = Math.max(0, Math.min(140, dx * st.rx + dz * st.rz));
      return Math.hypot(dx - st.rx * l, dz - st.rz * l); };
    // Torii auf dem Sand (gleicher Abstand zur Mitte wie das Brett)
    for(const q of TORII_Q){
      const a = th + q / r, x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a), tz = Math.cos(a);
      let ok = vomSteg(x, z) > 40 && !(FS.aufGleis && FS.aufGleis(W(x, z).x, W(x, z).z, 12));
      for(const s of [-1, 0, 1]) for(const n of [-1, 0, 1]){ if(!ok) break;
        const px = x + tx * s * (TORII.SA + 2) + Math.cos(a) * n * 2, pz = z + tz * s * (TORII.SA + 2) + Math.sin(a) * n * 2, w = W(px, pz);
        if(hitsBuilding(w.x, ISLAND_Y + 2, w.z, false) || hitsBuilding(w.x, ISLAND_Y + 9, w.z, false)) ok = false; }
      if(ok){ D.torii = { x, z, a }; break; }
    }
    // Meoto-Iwa im offenen Meer
    for(const d of MEOTO_D){ if(D.meoto) break;
      for(const q of MEOTO_Q){
        const a = th + q / rs, rr = rs + d, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        let ok = vomSteg(x, z) > 90 && !(FS.aufGleis && FS.aufGleis(W(x, z).x, W(x, z).z, MEOTO_FREI + 20));
        for(let k = 0; k <= 12 && ok; k++){
          const ka = k * Math.PI / 6, rad = k === 12 ? 0 : MEOTO_FREI, w = W(x + Math.cos(ka) * rad, z + Math.sin(ka) * rad);
          if(isOnLand(w.x, w.z) || isOnBeach(w.x, w.z) || !isOpenWater(w.x, w.z)) ok = false;
          else for(const y of [-14, -6, 1, 8, 20]) if(hitsBuilding(w.x, y, w.z, false)){ ok = false; break; }
        }
        if(ok){ D.meoto = { x, z, a }; break; }
      }
    }
  } catch(err){ console.warn('Surf-Wahrzeichen:', err); }
  _dekoSucht = false;
  const out = (D.torii || D.meoto) ? D : null; _deko.set(key, out);
  return out;
}
const toriiMat = new THREE.MeshLambertMaterial({ color: 0xf4f4f0 }), seilMat = new THREE.MeshLambertMaterial({ color: 0xd9c38a });
const felsMat = [0x5e5650, 0x6e655c, 0x4f4842].map(c => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 4 }));
const shideMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
// Torii (wie SFG baueTorii): lokal x = zum Meer, z = laengs des Strands
function toriiBauen(){
  const T = new THREE.Group(), { SA, H, R } = TORII, saeule = new THREE.CylinderGeometry(R, R * 1.08, H + 2, 16);
  for(const sz of [-1, 1]){
    const s1 = new THREE.Mesh(saeule, toriiMat); s1.position.set(0, H / 2 - 1, sz * SA); T.add(s1);
    for(const sx of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 4.6, 10), toriiMat); p.position.set(sx * 1.5, 1.3, sz * SA); T.add(p); }
    for(const y of [1.2, 2.9]){ const q = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 0.32), toriiMat); q.position.set(0, y, sz * SA); T.add(q); }
  }
  const kasagi = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, SA * 2 + 3.4, 18), toriiMat); kasagi.rotation.x = Math.PI / 2; kasagi.position.set(0, H - 0.6, 0); T.add(kasagi);
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, SA * 2 + 1.2), toriiMat); nuki.position.set(0, H - 2.7, 0); T.add(nuki);
  T.traverse(o => { if(o.isMesh) o.castShadow = true; });
  return T;
}
// Meoto-Iwa (wie SFG baueMeotoIwa, fester Zufall): lokal x = zum Meer, z = laengs des Strands
function meotoBauen(){
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const brocken = (r, d) => { const geo = new THREE.IcosahedronGeometry(r, d), p = geo.attributes.position, m = new Map();
    for(let i = 0; i < p.count; i++){ const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2); if(!m.has(k)) m.set(k, 0.8 + rnd() * 0.4); const f = m.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
    geo.computeVertexNormals(); return geo; };
  const M = new THREE.Group(), spitzen = [];
  MEOTO_FELS.forEach(({ dz, h, b }, i) => {
    const f = new THREE.Mesh(brocken(1, 1), felsMat[i]); f.scale.set(b * 0.8, h, b); f.position.set(0, h * 0.35 - 2, dz); f.rotation.y = rnd() * 3; M.add(f);
    const fuss = new THREE.Mesh(brocken(1, 0), felsMat[2]); fuss.scale.set(b * 1.3, 2.5, b * 1.15); fuss.position.set(0, -1, dz); M.add(fuss);
    spitzen.push(new THREE.Vector3(0, h * 0.35 - 2 + h * 0.62, dz));
  });
  const a = spitzen[0].clone().add(new THREE.Vector3(0, -1.2, 4)), b = spitzen[1].clone().add(new THREE.Vector3(0, -2.5, -4));
  const kurve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -17, 0)), b);
  if(!MEOTO_SEIL.length) for(let i = 0; i <= 30; i++){ const p = kurve.getPoint(i / 30); MEOTO_SEIL.push({ v: p.z, y: p.y }); }   // fuer seilBei
  M.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 24, 0.32, 8, false), seilMat));
  const shideG = new THREE.PlaneGeometry(0.35, 1.3);
  for(let i = 1; i < 6; i++){ const p = kurve.getPoint(i / 6), sh = new THREE.Mesh(shideG, shideMat); sh.position.copy(p).add(new THREE.Vector3(0, -0.75, 0)); sh.rotation.y = Math.PI / 2; M.add(sh); }
  return M;
}
// in den Rahmen eines Wahrzeichens (lokal x = zum Meer u, z = laengs v)
const MEOTO_SEIL = [];                                       // Seil im Meoto-Rahmen: { v (laengs des Strands), y (Hoehe) }, alle gleich
// Hoehe des Seils ueber (x, z), wenn der Punkt in der Luecke zwischen den Felsen liegt (quer hoechstens 1,2 m vom Seil), sonst null
function seilBei(x, z){
  if(!MEOTO_SEIL.length) return null;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const E = _dekoN.get((pcx + dx) * 100003 + (pcz + dz)); if(!E || !E.D.meoto) continue;
    const { u, v } = rahmenDeko(x - E.wx, z - E.wz, E.D.meoto); if(Math.abs(u) > 1.2) continue;
    const L = MEOTO_SEIL; if(v < L[0].v || v > L[L.length - 1].v) continue;
    for(let i = 1; i < L.length; i++) if(v <= L[i].v){ const k = (v - L[i - 1].v) / Math.max(1e-6, L[i].v - L[i - 1].v); return L[i - 1].y + (L[i].y - L[i - 1].y) * k; }
  }
  return null;
}
function rahmenDeko(lx, lz, P){ const dx = lx - P.x, dz = lz - P.z, c = Math.cos(P.a), s = Math.sin(P.a); return { u: dx * c + dz * s, v: -dx * s + dz * c }; }
// hitsBuilding wird sehr oft gefragt: Zahlen-Schluessel je Zelle, Inselmitte gemerkt, Hoehe und Abstand vorab
const _dekoN = new Map(), DEKO_WEIT = 720;          // m um die Inselmitte, ausserhalb steht nichts (Felsen bei Sand + 200 m)
function trifftSurfDeko(x, y, z){
  if(locale !== 'earth' || _dekoSucht || y > 32 || y < -18) return false;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const cx = pcx + dx, cz = pcz + dz, k = cx * 100003 + cz;
    let E = _dekoN.get(k);
    if(E === undefined){ const D = surfDeko(cx, cz), info = D && islandInfo(cx, cz); if(_dekoSucht) continue; E = D ? { D, wx: info.wx, wz: info.wz } : null; _dekoN.set(k, E); }
    if(!E) continue;
    const lx = x - E.wx, lz = z - E.wz; if(Math.abs(lx) > DEKO_WEIT || Math.abs(lz) > DEKO_WEIT) continue;
    const D = E.D;
    if(D.torii){ const { u, v } = rahmenDeko(lx, lz, D.torii), ay = y - (ISLAND_Y + TORII.Y), { SA, H } = TORII;
      if(Math.abs(u) < 2 && Math.abs(v) < SA + 2){
        for(const sz of [-SA, SA]){
          if(ay < H + 1 && Math.hypot(u, v - sz) < 0.62) return true;                        // Saeule
          if(ay < 3.6 && Math.abs(u) < 1.75 && Math.abs(v - sz) < 0.3) return true;           // Stuetzgestell (Pfosten und Riegel)
        }
        if(ay > H - 3.1 && ay < H - 0.05 && Math.abs(u) < 0.5 && Math.abs(v) < SA + 1.7) return true;   // Kasagi und Nuki
      } }
    if(D.meoto){ const { u, v } = rahmenDeko(lx, lz, D.meoto);
      if(Math.abs(u) < 25 && Math.abs(v) < 50) for(const F of MEOTO_FELS){
        const d = Math.hypot(u, v - F.dz), yc = F.h * 0.35 - 2, t = (y - yc) / F.h;
        if(Math.abs(t) < 1 && d < 0.72 * F.b * Math.sqrt(1 - t * t)) return true;                // Fels (etwas innerhalb der Oberflaeche)
        const ts = (y + 1) / 2.5; if(Math.abs(ts) < 1 && d < 0.95 * F.b * Math.sqrt(1 - ts * ts)) return true;   // flacher Sockel
      } }
  }
  return false;
}
sf.dekoLage = surfDeko;                                              // fuer Tests
const hitsBuildingSurf = hitsBuilding;
hitsBuilding = function(x, y, z){ if(hitsBuildingSurf.apply(this, arguments)) return true; return trifftSurfDeko(x, y, z); };
function strandAus(key){
  const [cx, cz] = key.split(',').map(Number), e = FS.archipel.inselAn(cx, cz), S = e && SURF_NR.get(e.nr), info = islandInfo(cx, cz);
  if(!S || !info) return null;
  return { key, nr: e.nr, wx: info.wx, wz: info.wz, rs: info.radius * SAND, r: info.radius, th: S.w * Math.PI / 180, H: S.H, monster: !!S.monster };
}

// ---- Wellenfeld -------------------------------------------------------------------------------------------------------------------
// Lage eines Weltpunkts zum aktiven Strand: d (zur Sandkante, + = an Land), q (Bogen), u = Einheitsvektor zur Insel (Laufrichtung der
// Wellen), t = laengs des Strands (wachsendes q)
const _F = { d: 0, q: 0, ux: 0, uz: 0, tx: 0, tz: 0 };
function rahmen(x, z){
  const S = sf.strand, dx = x - S.wx, dz = z - S.wz, rho = Math.hypot(dx, dz) || 1;
  _F.d = S.rs - rho; _F.q = S.rs * winkel(Math.atan2(dz, dx) - S.th);
  _F.ux = -dx / rho; _F.uz = -dz / rho; _F.tx = -dz / rho; _F.tz = dx / rho;
  return _F;
}
function neueWellenHoehe(){
  const S = sf.strand, H = S ? S.H : 2, r = Math.random();
  if(welle.wasserT > 120){
    if(S && S.monster){ if(r < 0.005) return 30; if(r < 0.015) return 20; if(r < 0.035) return 15; if(r < 0.085) return 10; }
    else if(r < 0.05) return H * 2;
  }
  return H * (0.85 + Math.random() * 0.3);
}
function reiheH(n){ let h = welle.hoehen.get(n); if(h === undefined){ h = neueWellenHoehe(); welle.hoehen.set(n, h); } return h; }
function reiheX(n){ return WEL.C0 + welle.t * WEL.V - reiheOff(n); }
function reiheOff(n){
  let o = welle.off.get(n); if(o !== undefined) return o;
  if(!welle.off.size){ welle.off.set(0, 0); if(n === 0) return 0; }
  let k = n; while(!welle.off.has(k)) k += n > 0 ? -1 : 1;
  o = welle.off.get(k);
  if(n > k) for(let i = k + 1; i <= n; i++){ o += abstand(i - 1); welle.off.set(i, o); }
  else for(let i = k - 1; i >= n; i--){ o -= abstand(i); welle.off.set(i, o); }
  return o;
}
function abstand(a){ return Math.max(WEL.L, ruecken(reiheH(a)) + vorne(reiheH(a + 1)) + 14); }
function vorne(H){ return 5 + 1.5 * H; }
function ruecken(H){ return vorne(H) * (H < 8 ? 3 : 2); }
function reiheBei(x){ let n = _rbN; while(reiheX(n) < x) n--; while(reiheX(n + 1) >= x) n++; _rbN = n; return n; }
function wellenZone(d){ return klemme((d - WEL.C0) / WEL.ANLAUF, 0, 1) * klemme((6 - d) / 36, 0, 1); }
function seitZone(q){ return klemme((WEL.Q - Math.abs(q)) / WEL.QRAND, 0, 1); }
let _wH = 0, _wF = -1, _wN = 0;
function profil(d){
  _wH = 0; _wF = -1;
  const z = wellenZone(d); if(z <= 0) return 0;
  const n0 = reiheBei(d); let best = 0; _wN = n0;
  for(let n = n0; n <= n0 + 1; n++){
    const H = reiheH(n), s = d - reiheX(n), w = vorne(H), wr = ruecken(H);
    let y = 0, f = -1;
    if(s >= 0){ if(s < w){ f = s / w; y = H * Math.pow(1 - f, 1.7); } }
    else if(-s < wr) y = H * Math.pow(1 + s / wr, 2);
    if(y > best){ best = y; _wH = H; _wF = f; _wN = n; }
  }
  return best * z;
}
// Hoehe der Brandung (ohne Engine-Duenung); setzt _wF/_wH/_wN fuer den Punkt
function wellenY(x, z){
  if(!sf.strand){ _wF = -1; _wH = 0; return 0; }
  const F = rahmen(x, z), A = welle.amp;
  const p = profil(F.d) * seitZone(F.q);
  return A * (p * (1 + 0.06 * Math.sin(F.q * 0.045 + welle.t * 0.7)) - 0.3 + Math.sin(F.q * 0.11 + welle.t * 1.6) * 0.06);
}
// Gewicht des Felds an einem Punkt (am Rand weich auf die Engine-See)
function feldGewicht(x, z){
  if(!sf.strand || welle.amp <= 0) return 0;
  const F = rahmen(x, z), r = Math.min(F.d - (WEL.C0 - 40), WEL.Q + 40 - Math.abs(F.q), 14 - F.d);
  return r <= 0 ? 0 : welle.amp * klemme(r / 30, 0, 1);
}
// seaYAt der Engine: im aktiven Feld die Brandung (Schwimmen, treibendes Brett, Platsch, Kamera von fgr.js liegen dann auf ihr)
const seaYAtVorher = seaYAt;
// Live-Befund 05.11.2026 (Orca-Finnen "mitten auf der Wiese" der Heimatinsel): solange das Feld aktiv ist, liegt die ganze Engine-See um
// WEL.SEE * amp tiefer (feldSchritt: ground.position.y) – ausserhalb des Felds gab seaYAt aber die alte Hoehe zurueck. Orcas, Fische,
// Schiffe und Boote schwammen dann 3,5 m ueber dem sichtbaren Wasser, auf Hoehe der Wiese. Jetzt ueberall die gezeigte Wasserflaeche.
seaYAt = function(x, z){
  const y0 = seaYAtVorher.apply(this, arguments);
  if(welle.amp <= 0 || !sf.strand) return y0;
  const unten = y0 + WEL.SEE * welle.amp;                 // die abgesenkte Engine-See, wie sie zu sehen ist
  const w = feldGewicht(x, z); if(w <= 0) return unten;
  return unten * (1 - w) + wellenY(x, z) / welle.amp * w;  // wellenY enthaelt amp schon, die Blende traegt das Gewicht w
};

// Mesh: ein Ring-Ausschnitt, der mit dem Spieler wandert – fein in d (2 m, das Profil), grob laengs (6 m). Am Rand sinkt er auf die
// abgesenkte Engine-See.
const NX = 150, NZ = 100, SX = 2, SZ = 6, NX1 = NX + 1, NZ1 = NZ + 1;
const _wf = new THREE.Color(0x52d6e8), _wt = new THREE.Color(0x0e5d86), _wm = new THREE.Color(0x2fa6cf), _ws = new THREE.Color(0xffffff), _ww = new THREE.Color(0x0b4f74), _wc = new THREE.Color();
const spY = new Float32Array(NX1), spF = new Float32Array(NX1), spH = new Float32Array(NX1), spR = new Float32Array(NX1), spG = new Float32Array(NX1), spB = new Float32Array(NX1), spS = new Float32Array(NX1), spE = new Float32Array(NX1), wurzel = Math.sqrt, zQ = new Float32Array(NZ1), zC = new Float32Array(NZ1), zS = new Float32Array(NZ1), zL = new Float32Array(NZ1);
function wellenBauen(){
  if(welle.mesh) return;
  const n = NX1 * NZ1, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
  for(let j = 0; j < NZ; j++) for(let i = 0; i < NX; i++){ const a = j * NX1 + i, b = a + 1, c = a + NX1, d = c + 1; idx.push(a, b, c, b, d, c); }   // Oberseite nach oben (nachgerechnet)
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.96, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m); welle.mesh = m;
}
function wellenWeg(){
  if(typeof ground !== 'undefined' && ground) ground.position.y = 0;
  if(!welle.mesh) return; scene.remove(welle.mesh); welle.mesh.geometry.dispose(); welle.mesh.material.dispose(); welle.mesh = null;
}
function wellenMesh(px, pz){
  const m = welle.mesh, S = sf.strand; if(!m || !S) return;
  const F = rahmen(px, pz), A = welle.amp;
  const dc = Math.round(klemme(F.d, WEL.C0 + 100, -140) / SX) * SX, qc = Math.round(klemme(F.q, -WEL.Q, WEL.Q) / SZ) * SZ;
  m.position.set(S.wx, 0, S.wz);
  for(let i = 0; i < NX1; i++){ const d = dc + (i - NX / 2) * SX; spY[i] = profil(d); spF[i] = _wF; spH[i] = _wH; }
  for(let j = 0; j < NZ1; j++){ const q = qc + (j - NZ / 2) * SZ, w = S.th + q / S.rs; zQ[j] = q; zC[j] = Math.cos(w); zS[j] = Math.sin(w); zL[j] = seitZone(q); }
  // Farbe und Steigung je Spalte (Front hell, an der Lippe Schaum, Ruecken dunkler, im Brechen am Strand Weisswasser) – die Wellen
  // aendern sich laengs kaum, deshalb einmal je Spalte; die Normalen kommen aus der Steigung in d (statt computeVertexNormals)
  for(let i = 0; i < NX1; i++){
    const p = spY[i], d = dc + (i - NX / 2) * SX, h = spH[i] > 0 ? Math.min(1, p / spH[i]) : 0, f = spF[i];
    if(f >= 0){ _wc.copy(_wt).lerp(_wf, 0.35 + h * 0.65); if(f < 0.14 && h > 0.55) _wc.lerp(_ws, 1 - f / 0.14); }
    else _wc.copy(_ww).lerp(_wm, h * 0.55);
    const brand = d - WEL.BRICHT;
    if(brand > 0 && p > 0.15) _wc.lerp(_ws, Math.min(0.85, brand / 20));
    spR[i] = _wc.r; spG[i] = _wc.g; spB[i] = _wc.b; spE[i] = Math.abs(i - NX / 2) / (NX / 2);
    spS[i] = A * ((spY[Math.min(NX, i + 1)] - spY[Math.max(0, i - 1)]) / ((Math.min(NX, i + 1) - Math.max(0, i - 1)) * SX));
  }
  const P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array, N = m.geometry.attributes.normal.array, see = WEL.SEE * A;
  for(let j = 0; j < NZ1; j++){
    const q = zQ[j], ej = Math.abs(j - NZ / 2) / (NZ / 2), wob = 1 + 0.06 * Math.sin(q * 0.045 + welle.t * 0.7), rip = Math.sin(q * 0.11 + welle.t * 1.6) * 0.06;
    const cj = zC[j], sj = zS[j], lj = zL[j];
    for(let i = 0; i < NX1; i++){
      const k = j * NX1 + i, k3 = k * 3, d = dc + (i - NX / 2) * SX, rho = S.rs - d;
      const e = spE[i] > ej ? spE[i] : ej, r = e > 0.85 ? (e - 0.85) / 0.15 : 0;      // in der Schleife ohne Math (schnell)
      P[k3] = cj * rho; P[k3 + 2] = sj * rho;
      P[k3 + 1] = d > 8 ? -1 : A * (spY[i] * lj * wob - 0.3 + rip) * (1 - r) + see * r;
      // y steigt mit d (zur Insel, also gegen (cos, sin)): Normale (s cos, 1, s sin) normiert
      const s = spS[i] * lj * (1 - r), nl = 1 / wurzel(1 + s * s);
      N[k3] = s * cj * nl; N[k3 + 1] = nl; N[k3 + 2] = s * sj * nl;
      C[k3] = spR[i]; C[k3 + 1] = spG[i]; C[k3 + 2] = spB[i];
    }
  }
  m.geometry.attributes.position.needsUpdate = true; m.geometry.attributes.color.needsUpdate = true; m.geometry.attributes.normal.needsUpdate = true;
}
// Feld an/aus: nur mit dem Brett im Wasser vor dem eigenen Surfstrand (oder schwimmend, waehrend das Brett dort treibt)
function feldSoll(){
  if(!sf.strand || locale !== 'earth' || !eva) return 0;
  const p = sf.modus === 'paddeln' || sf.modus === 'surfen' ? ab : eva.group.position;
  const imWasser = sf.modus === 'paddeln' || sf.modus === 'surfen' || (sw() && sw().aktiv && sf.brett.ort === 'treibt');
  if(!imWasser) return 0;
  const F = rahmen(p.x, p.z);
  return F.d > WEL.C0 - 120 && F.d < 20 && Math.abs(F.q) < WEL.Q + 150 ? 1 : 0;
}
function feldSchritt(dt){
  const soll = feldSoll();
  if(soll && !welle.amp){ welle.t = 0; welle.wasserT = 0; welle.hoehen.clear(); welle.off.clear(); welle.angesagt.clear(); _rbN = 0; }
  welle.amp = klemme(welle.amp + (soll ? dt : -dt) / 2.5, 0, 1);
  if(welle.amp <= 0){ if(welle.mesh) wellenWeg(); return; }
  welle.t += dt; welle.wasserT += dt;
  wellenBauen();
  if(typeof ground !== 'undefined' && ground) ground.position.y = WEL.SEE * welle.amp;
  const p = sf.modus === 'paddeln' || sf.modus === 'surfen' ? ab : eva ? eva.group.position : state.pos;
  wellenMesh(p.x, p.z);
}
// Wasserhoehe fuer Brett und Figur: Engine-See, im Feld die Brandung
function wasserY(x, z){ return seaYAt(x, z); }

// ---- Eingaben -------------------------------------------------------------------------------------------------------------------
const gpad = () => (gamepadIndex !== null && navigator.getGamepads ? navigator.getGamepads()[gamepadIndex] : null);
function stick(){
  let x = (keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0), y = (keys['ArrowDown'] ? 1 : 0) - (keys['ArrowUp'] ? 1 : 0);
  const gp = gpad(); if(gp){ const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; if(Math.abs(ax) > 0.15) x = ax; if(Math.abs(ay) > 0.15) y = ay; }
  return { x, y };
}
function rStick(){
  let x = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0), y = (keys['KeyK'] ? 1 : 0) - (keys['KeyI'] ? 1 : 0);
  const gp = gpad();
  if(gp){ const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0; if(Math.abs(rt - lt) > 0.1) x = rt - lt;
    const ay = gp.axes[3] || 0; if(Math.abs(ay) > 0.25) y = ay; }
  return { x, y };
}
const taste = { a: false, prevA: true };
if(typeof addEventListener === 'function') addEventListener('keydown', e => { if(!e.repeat && e.code === 'Space') taste.a = true; });
function aGedrueckt(){
  const gp = gpad(), a = !!(gp && gp.buttons[0] && gp.buttons[0].pressed), neu = (a && !taste.prevA) || taste.a;
  taste.prevA = a; taste.a = false; return neu;
}

// ---- Figur ------------------------------------------------------------------------------------------------------------------------
const fig = () => FS.fig || null, sw = () => FS.schwimm || null;
function figurClip(n, tempo){
  const F = fig(); if(!F || !F.acts) return;
  const a = F.acts[n] || F.acts.idle; if(!a) return;
  if(tempo !== undefined) a.timeScale = tempo;
  const name = F.acts[n] ? n : 'idle'; if(F.cur === name) return;
  const alt = F.cur && F.acts[F.cur];
  for(const k in F.acts){ const b = F.acts[k]; if(b !== a && b !== alt) b.stop(); }
  a.reset(); a.setEffectiveWeight(1); a.play();
  if(alt && alt !== a) alt.crossFadeTo(a, 0.25, false);
  F.cur = name;
}
// Fuesse auf die Brettachse (wie finale.js): die Fusslinie links->rechts auf +Z drehen (linker Fuss vorn = -Z), Mitte aufs Brett.
// Einmal gemessen (der Clip ist immer derselbe), danach nur noch angewandt.
let kal = null;
const _fl = new THREE.Vector3(), _fr = new THREE.Vector3(), _mi = new THREE.Matrix4();
function fussPunkte(g){
  g.updateMatrixWorld(true); _mi.copy(g.matrixWorld).invert(); let l = null, r = null;
  g.traverse(o => { if(o.name === 'mixamorigLeftFoot') l = o; else if(o.name === 'mixamorigRightFoot') r = o; });
  if(!l || !r) return false; l.getWorldPosition(_fl).applyMatrix4(_mi); r.getWorldPosition(_fr).applyMatrix4(_mi); return true;
}
function fuesseAusrichten(kt){                                 // kt: eigene Zeit seit dem Aufsteigen (Skateboard, auto.js), sonst ab.kalT
  const F = fig(), o = F && F.obj; if(!o || !eva) return;
  if(kal){ o.rotation.y = kal.rot; o.position.x = kal.px; o.position.z = kal.pz; return; }
  if((kt !== undefined ? kt : ab.kalT) < 0.6 || !F.mixer) return;
  o.rotation.y = 0; o.position.x = 0; o.position.z = 0;
  const g = eva.group;
  for(let i = 0; i < 4; i++){ if(!fussPunkte(g)) { kal = { rot: 0, px: 0, pz: 0 }; return; }
    const w = Math.atan2(_fr.x - _fl.x, _fr.z - _fl.z); if(Math.abs(w) < 0.03) break; o.rotation.y -= w; }
  if(!fussPunkte(g)) return;
  o.position.x -= (_fl.x + _fr.x) / 2; o.position.z -= (_fl.z + _fr.z) / 2;
  kal = { rot: o.rotation.y, px: o.position.x, pz: o.position.z };
}
function figurFrei(){
  const F = fig(); if(!F) return;
  if(F.aktion === 'surfen') F.aktion = null;
  if(F.obj){ F.obj.rotation.y = 0; F.obj.position.x = 0; F.obj.position.z = 0; }
  if(eva && eva.group) eva.group.rotation.set(0, eva.yaw || 0, 0);     // Neigung und Tricks weg, aufrecht
}

// ---- Anzeige ------------------------------------------------------------------------------------------------------------------------
let hudEl = null, toastEl = null, toastT = 0;
function dom(css){ if(typeof document === 'undefined' || !document.createElement) return null; const d = document.createElement('div'); d.style.cssText = css; if(document.body) document.body.appendChild(d); return d; }
function zeige(t, sek){
  if(!toastEl) toastEl = dom('position:absolute;left:50%;top:18%;transform:translateX(-50%);padding:8px 16px;border-radius:12px;background:rgba(0,40,70,.55);'
    + 'color:#fff;font:700 22px system-ui,sans-serif;z-index:21;pointer-events:none;display:none;white-space:nowrap;text-shadow:0 1px 3px #000;');
  sf.letzteMeldung = t;
  if(!toastEl) return; toastEl.textContent = t; toastEl.style.display = 'block'; toastT = sek || 2;
}
function hud(dt){
  if(toastEl && toastT > 0){ toastT -= dt; if(toastT <= 0) toastEl.style.display = 'none'; }
  if(!hudEl) hudEl = dom('position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.6);'
    + 'color:#fff;font:700 17px system-ui,sans-serif;z-index:20;pointer-events:none;display:none;white-space:nowrap;');
  let t = '';
  if(false && sf.modus === 'tragen') t = '🏄 Mit dem Brett ins Wasser laufen = lospaddeln · Y: Brett ablegen';
  else if(sf.modus === 'paddeln') t = sf.aufFront ? '🌊 Jetzt <b style="color:#ffd84a">A</b>: aufstehen!' : '🏄 Paddeln: Stick · auf einer Welle A = aufstehen · Y: ins Wasser';
  else if(sf.modus === 'surfen') t = '🏄 ' + Math.round(ab.v * 3.6) + ' km/h · Stick lenken · A/B springen · LT/RT drehen · rechter Stick Flip';
  else if(sw() && sw().aktiv && sf.brett.ort === 'treibt' && brettNah()) t = '🏄 Y: wieder aufs Brett';
  t = '';                                                         // seit 04.11.2026 keine Erklaerung mehr (Live-Wunsch)
  sf.hudText = t;
  if(!hudEl) return;
  if(!t){ hudEl.style.display = 'none'; return; }
  hudEl.innerHTML = t; hudEl.style.display = 'block';
}

// ---- Brett nehmen, ablegen, treiben ----------------------------------------------------------------------------------------------
function spielerPos(){ return eva && eva.group ? eva.group.position : state.pos; }
// naechstes Heim-Brett (sichtbar, in Reichweite) -> { h, key, x, y, z }
function heimNah(){
  if(!eva || !islandCells) return null; const p = eva.group.position;
  for(const [, isl] of islandCells){
    const h = isl && isl.userData.surfHeim; if(!h || !h.visible) continue;
    const x = isl.position.x + h.position.x, z = isl.position.z + h.position.z;
    if(Math.hypot(x - p.x, z - p.z) < GREIF) return { h, key: h.userData.key, x, y: ISLAND_Y, z };
  }
  return null;
}
function brettNah(){
  const B = sf.brett; if(!eva || (B.ort !== 'liegt' && B.ort !== 'treibt')) return false;
  const p = eva.group.position; return Math.hypot(B.x - p.x, B.z - p.z) < GREIF;
}
function zuFussFrei(){ const S = sw(), F = fig(); return eva && !eva.boat && !eva.rover && !eva.jet && !(S && S.aktiv) && !(FS.sprung && FS.sprung.aktiv) && !(F && F.aktion) && eva.onGround !== false; }
function nehmen(H){
  if(H){ sf.heimKey = H.key; sf.strand = strandAus(H.key); }
  if(!sf.strand && sf.heimKey) sf.strand = strandAus(sf.heimKey);
  sf.brett.ort = 'hand'; sf.modus = 'tragen'; brettG.visible = true;
  const F = fig(); if(F){ F.kniet = false; }
}
function ablegen(){
  const p = eva.group.position, y = eva.yaw, rx = Math.cos(y), rz = -Math.sin(y);
  let x = p.x + rx * 1.1, z = p.z + rz * 1.1;
  if(typeof evaSolid === 'function' && !evaSolid(x, z)){ x = p.x; z = p.z; }
  liegtAuf(x, z, y);
  sf.modus = 'aus';
}
function liegtAuf(x, z, yaw){
  const B = sf.brett; B.ort = 'liegt'; B.x = x; B.z = z; B.yaw = yaw;
  B.y = Math.max(typeof evaFootY === 'function' ? evaFootY(x, z) : ISLAND_Y, ISLAND_Y) + 0.02;
  brettG.visible = true; brettG.position.set(x, B.y, z); brettG.rotation.set(0, yaw, 0);
}
function zurueckAnSeinenPlatz(){
  sf.brett.ort = 'heim'; sf.heimKey = null; sf.strand = null; brettG.visible = false;
  if(sf.modus !== 'aus'){ figurFrei(); sf.modus = 'aus'; }
}
// treibendes Brett: liegt auf dem Wasser, die Front einer Welle schiebt es zum Strand; am Strand bleibt es liegen
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1), _v = new THREE.Vector3();
function treiben(dt){
  const B = sf.brett;
  if(sf.strand && welle.amp > 0){
    const y = wellenY(B.x, B.z), vor = _wF >= 0 && y > 0.4 ? WEL.V * 0.5 : 0.4, F = rahmen(B.x, B.z);
    B.x += F.ux * vor * dt * welle.amp; B.z += F.uz * vor * dt * welle.amp;
  }
  if(landBei(B.x, B.z)){ const P = amStrand(B.x, B.z, 0); liegtAuf(P.x, P.z, B.yaw); return; }
  B.y = wasserY(B.x, B.z);
  const gx = wasserY(B.x + 0.6, B.z) - wasserY(B.x - 0.6, B.z), gz = wasserY(B.x, B.z + 0.6) - wasserY(B.x, B.z - 0.6);
  brettG.visible = true; brettG.position.set(B.x, B.y - 0.02, B.z);
  brettG.rotation.set(Math.atan2(gz, 1.2), B.yaw, -Math.atan2(gx, 1.2), 'XZY');
}
// Land oder Watzone (dort steht man)?
function landBei(x, z){
  if(typeof evaSolid === 'function' && evaSolid(x, z)) return true;
  return !!(FS.watGrund && FS.watGrund(x, z) !== null);
}
// Punkt auf dem Sand am naechsten Strand (seitlich versetzt um q m)
function amStrand(x, z, q){
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL); let best = null, bd = 1e9;
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){ const i = islandInfo(pcx + dx, pcz + dz); if(!i) continue;
    const d = Math.hypot(x - i.wx, z - i.wz) - i.radius * SAND; if(d < bd){ bd = d; best = i; } }
  if(!best) return { x, z, yaw: 0 };
  const w = Math.atan2(z - best.wz, x - best.wx) + q / (best.radius * SAND), r = best.radius * SAND - 1.5;
  const ox = Math.cos(w), oz = Math.sin(w);
  return { x: best.wx + ox * r, z: best.wz + oz * r, yaw: Math.atan2(ox, oz) };   // yaw: Blick zur Inselmitte
}

// ---- Paddeln ------------------------------------------------------------------------------------------------------------------------
function paddelnStart(x, z){
  const F = fig();
  sf.modus = 'paddeln'; sf.brett.ort = 'unter'; brettG.visible = true;
  ab.x = x; ab.z = z; ab.yaw = eva.yaw; ab.vp = 1.2; ab.t = 0; ab.luft = false; ab.wasch = 0;
  taste.a = false; taste.prevA = true;                         // ein frueheres A (Sprung an Land) zaehlt nicht
  if(F){ F.aktion = 'surfen'; F.kniet = false; }
  const S = sw(); if(S){ S.aktiv = false; S.eintauchen = null; }
  eva.vy = 0; eva.onGround = true; if(typeof evaJumpFrom !== 'undefined') { try { evaJumpFrom = null; } catch(e){} }
}
function aufFrontJetzt(x, z){ const y = sf.strand && welle.amp > 0.5 ? wellenY(x, z) : 0; return sf.strand && welle.amp > 0.5 && _wF >= 0 && y > 0.6; }
function paddelSchritt(dt){
  const st = stick(), g = eva.group;
  ab.yaw -= st.x * PADDEL.DREH * dt;
  const ziel = Math.max(0, -st.y) * PADDEL.V - Math.max(0, st.y) * 0.8;
  ab.vp += (ziel - ab.vp) * Math.min(1, 2 * dt);
  const fx = -Math.sin(ab.yaw), fz = -Math.cos(ab.yaw);
  let nx = ab.x + fx * ab.vp * dt, nz = ab.z + fz * ab.vp * dt;
  sf.aufFront = aufFrontJetzt(ab.x, ab.z);
  ab.t += dt;
  if(sf.strand && welle.amp > 0){ wellenY(ab.x, ab.z);           // die Front nimmt mit (nicht mehr im Auslauf am Strand)
    if(_wF >= 0){ const F = rahmen(ab.x, ab.z); if(F.d < -10){ const m = WEL.V * PADDEL.WELLE * welle.amp; nx += F.ux * m * dt; nz += F.uz * m * dt; } } }
  if(FS.schwimmSperre && FS.schwimmSperre(g.position, nx, nz)){ nx = ab.x; nz = ab.z; ab.vp = 0; }
  if(trifftSurfDeko(nx, wasserY(nx, nz) + 0.5, nz)){ nx = ab.x; nz = ab.z; ab.vp = 0; }   // Felsen: paddelnd davor stehen bleiben
  if(landBei(nx, nz)){
    if(ab.t > 1.5){ absteigen(nx, nz); return; }                    // gerade erst hinein: nicht gleich wieder absteigen
    nx = ab.x; nz = ab.z;
  }
  ab.x = nx; ab.z = nz;
  const y = wasserY(ab.x, ab.z);
  const gv = wasserY(ab.x + fx * 0.9, ab.z + fz * 0.9) - wasserY(ab.x - fx * 0.9, ab.z - fz * 0.9), neig = Math.atan2(gv, 1.8);
  _qa.setFromAxisAngle(_Y, ab.yaw).multiply(_qb.setFromAxisAngle(_X, neig));
  brettG.quaternion.copy(_qa); brettG.position.set(ab.x + fx * 0.25, y - 0.03, ab.z + fz * 0.25);
  g.quaternion.copy(_qa); g.position.set(ab.x, y + brettOben - PADDEL.TIEF, ab.z);
  eva.yaw = ab.yaw; eva.vy = 0; eva.onGround = true;
  figurClip('swim', 0.35 + Math.abs(ab.vp) / PADDEL.V * 0.6);
  ab.v = Math.abs(ab.vp);
  if(aGedrueckt()) aufstehen(true);                              // A: jederzeit aufstehen (keine Welle noetig)
}
function aufstehen(sofort){
  if(sf.modus !== 'paddeln') return;
  if(!sofort && !aufFrontJetzt(ab.x, ab.z)) return;
  const F = rahmen(ab.x, ab.z), fx = -Math.sin(ab.yaw), fz = -Math.cos(ab.yaw);
  ab.a = Math.atan2(fx * F.tx + fz * F.tz, fx * F.ux + fz * F.uz);
  ab.vb = Math.max(sofort ? 4 : 5, ab.vp + 4); ab.drift = sofort ? 0 : -WEL.V * WEL.HALT;
  ab.y = wellenY(ab.x, ab.z); ab.vy = 0; ab.luft = false; ab.spin = 0; ab.spin0 = 0; ab.flip = 0; ab.qv = 0; ab.kalT = 0; ab.wyJetzt = undefined;
  sf.modus = 'surfen';
  figurClip('skate', 1);
}
// sofort auf dem Brett stehen und fahren (SFG): Lage wie paddelnStart, dann aufstehen ohne Welle
function losSurfen(x, z, yaw){
  if(yaw !== undefined) eva.yaw = yaw;
  if(!sf.strand && sf.heimKey) sf.strand = strandAus(sf.heimKey);
  if(!sf.strand){ paddelnStart(x, z); return; }               // ohne Surfstrand (sollte nicht vorkommen): wie frueher
  paddelnStart(x, z); aufstehen(true);
}
// am Strand angekommen: auf den Sand stellen, das Brett liegt daneben
function absteigen(x, z){
  const P = amStrand(x, z, 0), Q = amStrand(x, z, 1.8);
  figurFrei(); sf.modus = 'tragen'; sf.brett.ort = 'hand'; brettG.visible = true;   // seit 04.11.2026: das Brett wieder in der Hand (Y = zurueckstecken)
  void Q;
  eva.group.quaternion.identity(); eva.yaw = P.yaw; eva.group.rotation.set(0, eva.yaw, 0);
  eva.group.position.set(P.x, typeof evaFootY === 'function' ? evaFootY(P.x, P.z) : ISLAND_Y, P.z); eva.vy = 0; eva.onGround = true;
  if(typeof flashFade === 'function') flashFade(0.4);
}
// vom Brett ins Wasser: das Brett treibt, man schwimmt (fgr.js)
function abwerfen(sturz){
  if(sturz && sf.modus === 'surfen'){ waschgangStart(); return; }   // seit 04.11.2026: Waschgang (wie im SFG), danach paddelnd auf dem Brett
  const B = sf.brett, y = wasserY(ab.x, ab.z);
  const yaw = sf.modus === 'surfen' ? Math.atan2(-(ab.dirX || 0), -(ab.dirZ === undefined ? -1 : ab.dirZ)) : ab.yaw;
  let ux = 0, uz = 0; if(sturz && sf.strand){ const F = rahmen(ab.x, ab.z); ux = F.ux; uz = F.uz; }
  B.ort = 'treibt'; B.yaw = yaw;
  if(sturz){ B.x = ab.x + ux * 2.5; B.z = ab.z + uz * 2.5; }                       // weggeschleudert: zum Strand hin
  else { B.x = ab.x + Math.cos(yaw) * 1.4; B.z = ab.z - Math.sin(yaw) * 1.4; }     // abgestiegen: rechts daneben
  figurFrei(); sf.modus = 'aus';
  eva.group.quaternion.identity(); eva.yaw = yaw; eva.group.rotation.set(0, yaw, 0);
  eva.group.position.set(ab.x, y + (sturz ? 0.8 : 0.05), ab.z); eva.vy = sturz ? -5 : 0; eva.onGround = false;
  if(sturz){ if(typeof rumble === 'function') try { rumble(450, 0.8, 0.6); } catch(e){} }
  evaEnterDinghy(ab.x, ab.z);
  const S = sw(); if(!(S && S.aktiv) && eva && !eva.boat){ eva.onGround = true; }
}
// Waschgang (SFG finale.js): kurz unter Wasser gewirbelt, das Brett treibt daneben, die Welle schiebt zum Strand; dann paddelnd drauf
const WASCH_T = 1.8;
function waschgangStart(){
  landeWeg();
  ab.wasch = WASCH_T; ab.luft = false; ab.spin = 0; ab.flip = 0; ab.qv = 0; ab.vy = 0;
  if(typeof rumble === 'function') try { rumble(500, 0.9, 0.7); } catch(e){}
  figurClip('swim', 1);
}
function waschSchritt(dt){
  ab.wasch -= dt;
  const wy = wasserY(ab.x, ab.z), k = 1 - ab.wasch / WASCH_T, tief = Math.sin(Math.min(1, k * 1.5) * Math.PI) * 1.6, F = rahmen(ab.x, ab.z);
  const nx = ab.x + F.ux * WEL.V * 0.3 * welle.amp * dt, nz = ab.z + F.uz * WEL.V * 0.3 * welle.amp * dt;
  if(!landBei(nx, nz) && !trifftSurfDeko(nx, wy, nz)){ ab.x = nx; ab.z = nz; }
  const g = eva.group, t = WASCH_T - ab.wasch;
  g.position.set(ab.x, wy - tief, ab.z); g.rotation.set(Math.sin(t * 7) * 0.8, (eva.yaw || 0) + t * 2, Math.cos(t * 5) * 0.6, 'YXZ');
  brettG.visible = true; brettG.position.set(ab.x + 1.4, wy - 0.02, ab.z); brettG.rotation.set(0, (eva.yaw || 0) + t * 0.6, 0);
  eva.vy = 0; eva.onGround = true; ab.v = 0;
  if(ab.wasch <= 0){ ab.wasch = 0; g.rotation.set(0, eva.yaw || 0, 0); hinlegen(); }
}
function wiederDrauf(){
  const B = sf.brett, S = sw();
  if(S){ S.aktiv = false; S.eintauchen = null; }
  const F = fig(); if(F && F.obj) F.obj.rotation.x = 0;
  eva.yaw = B.yaw; paddelnStart(B.x, B.z);
  if(typeof flashFade === 'function') flashFade(0.3);
}

// ---- Surfen (aus finale.js welleSchritt, im Ring-Bezugssystem) -----------------------------------------------------------------
function trickName(){
  const deg = Math.round(Math.abs(ab.spin - ab.spin0) / Math.PI) * 180, nf = Math.round(ab.flip / (2 * Math.PI)), t = [];
  if(deg >= 180) t.push(String(deg));
  if(nf){ const n = Math.abs(nf); t.push((n === 2 ? 'Doppel-' : n >= 3 ? n + 'fach-' : '') + (nf > 0 ? 'Backflip' : 'Frontflip')); }
  return t.join(' ');
}
function surfAbheben(wx, wz){ ab.luft = true; ab.luftT = 0; ab.spin0 = ab.spin; ab.flip = 0; ab.qv = 0; ab.lx = wx; ab.lz = wz; }
function springen(){
  if(sf.modus !== 'surfen' || ab.luft) return;
  surfAbheben(Math.cos(ab.a) * ab.vb + ab.drift, Math.sin(ab.a) * ab.vb);
  ab.vy = Math.min(VY_MAX, Math.max(0, ab.vy)) + 5 + Math.min(7, (ab.wH || 0) * 0.3);
}
function surfLanden(){
  const sr = ab.spin - Math.round(ab.spin / Math.PI) * Math.PI, fr = ab.flip - Math.round(ab.flip / (2 * Math.PI)) * 2 * Math.PI;
  ab.luft = false; ab.vy = 0;
  if(Math.abs(sr) > 0.87 || Math.abs(fr) > 1.05){ abwerfen(true); return false; }   // Toleranz +-50 / +-60 Grad
  const name = trickName(); ab.spin = Math.round(ab.spin / Math.PI) * Math.PI; ab.flip = 0;
  if(name && TRICK_NAMEN) zeige('✨ ' + name + '!', 1.6);
  return true;
}
const _pv = new THREE.Vector3();
function surfSchritt(dt){
  ab.t += dt; ab.kalT += dt;
  const st = stick(), rs = rStick();
  if(ab.wasch > 0){ waschSchritt(dt); return; }                 // Waschgang (nach einem Sturz)
  if(aGedrueckt() && !ab.luft){ hinlegen(); return; }           // A: hinlegen und paddeln (seit 04.11.2026; springen = B)
  ab.a -= st.x * (ab.luft ? 0.8 : 2.0) * dt;                     // (seit 04.11.2026 -=: vorher links/rechts vertauscht)
  const dx = Math.cos(ab.a), dz = Math.sin(ab.a);
  let F = rahmen(ab.x, ab.z); const ux = F.ux, uz = F.uz, tx = F.tx, tz = F.tz;
  let wx, wz;
  if(!ab.luft){
    wellenY(ab.x, ab.z); const front = _wF >= 0;
    const gx = wellenY(ab.x + ux * 0.5, ab.z + uz * 0.5) - wellenY(ab.x - ux * 0.5, ab.z - uz * 0.5);
    const gz = wellenY(ab.x + tx * 0.5, ab.z + tz * 0.5) - wellenY(ab.x - tx * 0.5, ab.z - tz * 0.5);
    const hang = -(gx * dx + gz * dz);
    ab.vb += (9.81 * WEL.G * hang * (front && hang < 0 ? WEL.TRAG : 1) - WEL.REIB * ab.vb - st.y * 2.5) * dt;
    if(front) ab.vb += WEL.SCHUB * dt;
    ab.vb = klemme(ab.vb, 1, WEL.VMAX);
    const drift = (front ? -WEL.V * WEL.HALT : -WEL.V) * welle.amp;   // ohne Wellen keine Stroemung (frei fahren)
    ab.drift += (drift - ab.drift) * Math.min(1, (front ? 2.5 : 0.8) * dt);
    wx = dx * ab.vb + ab.drift; wz = dz * ab.vb;
  } else { wx = ab.lx; wz = ab.lz; }
  const vx = WEL.V * welle.amp + wx;
  const nx = ab.x + (ux * vx + tx * wz) * dt, nz = ab.z + (uz * vx + tz * wz) * dt;
  if(!ab.luft && landBei(nx, nz)){ if(ab.t > 1.5){ absteigen(nx, nz); return; } ab.vb = 1; return; }   // gerade erst drauf: nicht gleich wieder absteigen
  if(FS.schwimmSperre && FS.schwimmSperre(eva.group.position, nx, nz)){ ab.vb = 1; return; }   // an der Sperre stehen bleiben (nicht stuerzen)
  if(trifftSurfDeko(nx, ab.y + 0.6, nz) || trifftSurfDeko(nx, ab.y + 1.8, nz)){ waschgangStart(); return; }   // gegen einen Felsen: Waschgang (wie im SFG)
  { const ys = seilBei(nx, nz); if(ys !== null && ab.y < ys + 0.3 && ab.y + 1.8 > ys - 0.35){ waschgangStart(); return; } }   // am Seil haengen geblieben (darueber gesprungen: frei)
  ab.x = nx; ab.z = nz;
  ab.v = Math.hypot(vx, wz); ab.vz = wz;
  const wy = wellenY(ab.x, ab.z), aufFront = _wF >= 0; ab.wH = _wH;
  ab.yAlt = ab.y; ab.wyAlt = ab.wyJetzt === undefined ? wy : ab.wyJetzt; ab.wyJetzt = wy;
  if(ab.luft){
    ab.luftT += dt; ab.vy -= 14 * dt; ab.y += ab.vy * dt;
    ab.spin -= rs.x * 8 * dt; ab.flip += rs.y * 7.5 * dt;
    if(ab.y <= wy){ const vyW = Math.min(VY_MAX, (wy - ab.wyAlt) / Math.max(dt, 0.008)); ab.y = wy; ab.drift = -WEL.V * (aufFront ? WEL.HALT : 1);
      if(ab.luftT < 0.15 && ab.vy > 0){ ab.luft = false; ab.vy = Math.max(ab.vy, vyW); }
      else { ab.vy = Math.max(0, vyW); if(!surfLanden()) return; } }
  } else {
    const vyW = klemme((wy - ab.y) / Math.max(dt, 0.008), -VY_MAX, VY_MAX);
    if(ab.vy > 2.5 && vyW < ab.vy - 6 * dt){ surfAbheben(wx, wz); ab.y += ab.vy * dt; }
    else { ab.vy += (vyW - ab.vy) * Math.min(1, dt * 30); ab.y = wy; }
    { const z = Math.round(ab.spin / (2 * Math.PI)) * 2 * Math.PI; ab.spin += (z - ab.spin) * Math.min(1, dt * 3); }
  }
  // Monsterwelle im Anmarsch (die naechsten zwei Reihen seewaerts)
  F = rahmen(ab.x, ab.z);
  const nS = reiheBei(F.d) + 1;
  for(let n = nS; n <= nS + 1; n++){ const H = reiheH(n);
    if(H >= 10 && !welle.angesagt.has(n) && wellenZone(reiheX(n)) > 0.4){ welle.angesagt.add(n); /* keine Ansage mehr (04.11.2026) */ } }
  // aus dem Feld hinaus (seitlich oder weit draussen): hinlegen und paddeln
  // (frueher: aus dem Feld hinaus = hinlegen und paddeln; seit 04.11.2026 faehrt man einfach weiter)
  // Pose: Neigung und Schraeglage aus dem Wasser unter dem Brett
  const wxW = ux * dx + tx * dz, wzW = uz * dx + tz * dz, rxW = -ux * dz + tx * dx, rzW = -uz * dz + tz * dx;   // Fahrtrichtung, rechts
  const neig = Math.atan2(wellenY(ab.x - wxW * 0.7, ab.z - wzW * 0.7) - wellenY(ab.x + wxW * 0.7, ab.z + wzW * 0.7), 1.4);
  const roll = Math.atan2(wellenY(ab.x + rxW * 0.4, ab.z + rzW * 0.4) - wellenY(ab.x - rxW * 0.4, ab.z - rzW * 0.4), 0.8);
  ab.qv = ab.luft ? 0 : -roll / 0.03 + st.x * 8;
  ab.dirX = wxW; ab.dirZ = wzW;
  pose(wxW, wzW, ab.luft ? 0 : neig);
  landeRing();
  gischt(dt, wxW, wzW);
}
function hinlegen(){
  const fxW = ab.dirX || 0, fzW = ab.dirZ || -1;
  ab.yaw = Math.atan2(-fxW, -fzW); ab.vp = 1;
  sf.modus = 'paddeln'; ab.luft = false;
  const F = fig(); if(F && F.obj){ F.obj.rotation.y = 0; F.obj.position.x = 0; F.obj.position.z = 0; }
}
// Landering wie im SFG (finale.js landeSchatten, Live-Wunsch 04.11.2026): im Sprung ein Schatten unter dem Brett und ein Ring, der bis zur
// Landung auf den Schatten schrumpft – gruen, kurz davor gelb, dann rot; nach der Landung und im Waschgang sofort weg
const lande = { g: null, sch: null, ring: null, mat: null, rmat: null };
function landeBauen(){
  if(lande.g) return;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const gr = x && x.createRadialGradient && x.createRadialGradient(32, 32, 2, 32, 32, 31); if(gr){ gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
  lande.mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: false, fog: false });
  lande.rmat = new THREE.MeshBasicMaterial({ color: 0x5dff7a, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
  lande.g = new THREE.Group(); lande.g.renderOrder = 3; lande.g.userData.deko = true;
  lande.sch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lande.mat); lande.sch.rotation.x = -Math.PI / 2; lande.sch.renderOrder = 3; lande.g.add(lande.sch);
  lande.ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), lande.rmat); lande.ring.rotation.x = -Math.PI / 2; lande.ring.renderOrder = 4; lande.g.add(lande.ring);
  lande.g.visible = false; scene.add(lande.g);
}
function landeWeg(){ if(lande.g) lande.g.visible = false; }
function landeRing(){
  if(sf.modus !== 'surfen' || !ab.luft || ab.wasch > 0){ landeWeg(); return; }
  landeBauen();
  const wy = wellenY(ab.x, ab.z), h = Math.max(0, ab.y - wy), T = (Math.max(0, ab.vy) + Math.sqrt(Math.max(0, ab.vy) ** 2 + 28 * h)) / 14;   // Zeit bis zur Landung (g 14)
  const gx = wellenY(ab.x + 1, ab.z) - wellenY(ab.x - 1, ab.z), gz = wellenY(ab.x, ab.z + 1) - wellenY(ab.x, ab.z - 1);
  lande.g.visible = true; lande.g.position.set(ab.x, wy + 0.15, ab.z); lande.g.rotation.set(Math.atan2(gz, 2), 0, -Math.atan2(gx, 2), 'XZY');
  const s = 1.6 + Math.min(4, h * 0.12); lande.sch.scale.set(s, s, 1); lande.mat.opacity = Math.max(0.35, 1 - h / 40);
  const rr = s * 0.55 + Math.min(1.2, T) * 2.6; lande.ring.scale.set(rr, rr, 1);
  lande.rmat.color.setHex(T > 0.45 ? 0x5dff7a : T > 0.2 ? 0xffd23f : 0xff4a3d);
}
const STEH_TIEF = 0.2;
function pose(tx, tz, neig){
  const g = eva.group, h = Math.atan2(-tx, -tz);
  _qa.setFromAxisAngle(_Y, h + ab.spin).multiply(_qb.setFromAxisAngle(_X, -(neig || 0) + ab.flip)).multiply(_qc.setFromAxisAngle(_Z, -ab.qv * 0.03));
  const mitte = ab.luft ? 0.8 : 0;
  _pv.set(0, mitte, 0).applyQuaternion(_qa);
  const bx = ab.x - _pv.x, by = ab.y + 0.03 + mitte - _pv.y, bz = ab.z - _pv.z;    // Brett-Ursprung
  brettG.quaternion.copy(_qa); brettG.position.set(bx, by, bz);
  _pv.set(0, brettOben - STEH_TIEF, 0).applyQuaternion(_qa);        // STEH_TIEF: die Figur stand ~20 cm ueber dem Brett (Live-Befund 04.11.2026)
  g.quaternion.copy(_qa); g.position.set(bx + _pv.x, by + _pv.y, bz + _pv.z);
  eva.yaw = h; eva.vy = 0; eva.onGround = true;
  figurClip('skate', 1);
  fuesseAusrichten();
}
// Gischt hinter dem Brett (finale.js)
const gisch = { teile: [], mat: null, t: 0, g: null };
function gischt(dt, tx, tz){
  if(!gisch.mat) gisch.mat = new THREE.MeshBasicMaterial({ color: 0xeafaff, transparent: true, opacity: 0.85 });
  if(!gisch.g){ gisch.g = new THREE.Group(); scene.add(gisch.g); }
  gisch.t -= dt;
  const kurve = Math.min(1, Math.abs(ab.vz) / 8);
  if(!ab.luft && gisch.t <= 0 && ab.v > 4){
    gisch.t = 0.03 / (1 + kurve * 2);
    let s = gisch.teile.find(p => !p.m.visible);
    if(!s && gisch.teile.length < 60){ s = { m: new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), gisch.mat), v: new THREE.Vector3(), t: 0 }; gisch.g.add(s.m); gisch.teile.push(s); }
    if(s){ const seite = Math.sign(ab.vz || 1) * -1; s.m.visible = true; s.t = 0; s.m.position.set(ab.x - tx * 0.8, ab.y + 0.1, ab.z - tz * 0.8);
      s.v.set(-tx * 3 - tz * seite * (2 + kurve * 5), 2 + Math.random() * 2 + kurve * 2, -tz * 3 + tx * seite * (2 + kurve * 5)); }
  }
}
function gischtBewegen(dt){
  for(const p of gisch.teile) if(p.m.visible){ p.t += dt; p.v.y -= 9.81 * dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(Math.max(0.1, 1 - p.t * 1.4)); if(p.t > 0.7) p.m.visible = false; }
}

// ---- Engine-Haken ---------------------------------------------------------------------------------------------------------------
// Mit dem Brett in der Hand ins Wasser = lospaddeln (die Engine ruft evaEnterDinghy an der Uferkante; in der Watzone steht man noch)
const enterVorher = evaEnterDinghy;
evaEnterDinghy = function(x, z){
  if(sf.modus === 'tragen' && eva && !eva.boat && locale === 'earth'){
    if(FS.watGrund && FS.watGrund(x, z) !== null) return;
    paddelnStart(x, z); return;                                  // ab Schwimmtiefe: paddelnd auf dem Brett, A = aufstehen (Live-Wunsch 04.11.2026)
  }
  if(sf.modus === 'paddeln' || sf.modus === 'surfen') return;
  return enterVorher.apply(this, arguments);
};
// Y: nehmen, ablegen, wieder drauf, vom Brett ins Wasser – sonst wie bisher
const evaBoardYSurf = evaBoardY;
evaBoardY = function(){
  try {
    if(eva && locale === 'earth'){
      if(sf.modus === 'tragen'){ zurueckAnSeinenPlatz(); return; }   // seit 04.11.2026: steckt wieder an seinem Platz
      if(sf.modus === 'paddeln'){ abwerfen(false); return; }
      if(sf.modus === 'surfen') return;
      const S = sw();
      if(S && S.aktiv && !S.eintauchen && sf.brett.ort === 'treibt' && brettNah()){ wiederDrauf(); return; }
      if(zuFussFrei()){
        if(sf.brett.ort === 'liegt' && brettNah()){ nehmen(null); return; }
        const H = heimNah();
        if(H){ nehmen(H); return; }            // ein anderes Heim-Brett: das bisherige steckt wieder an seinem Platz
      }
    }
  } catch(e){ console.warn('Surfen:', e); }
  return evaBoardYSurf.apply(this, arguments);
};
const yZusatzSurf = FS.yZusatz;
const _yz = new THREE.Vector3();
FS.yZusatz = function(){
  if(eva && locale === 'earth'){
    if(sf.modus !== 'aus') return false;
    const S = sw(), B = sf.brett;
    if(S && S.aktiv){ if(B.ort === 'treibt' && brettNah() && !S.eintauchen) return _yz.set(B.x, B.y + 2, B.z); }
    else if(zuFussFrei()){
      if(B.ort === 'liegt' && brettNah()) return _yz.set(B.x, B.y + 2, B.z);
      const H = heimNah(); if(H) return _yz.set(H.x, ISLAND_Y + 2.8, H.z);
    }
  }
  return yZusatzSurf ? yZusatzSurf.apply(this, arguments) : null;
};
// B: beim Surfen springen, beim Paddeln aufstehen
const buttonBSurf = buttonB;
buttonB = function(){
  if(sf.modus === 'surfen'){ springen(); return; }
  if(sf.modus === 'paddeln'){ aufstehen(true); return; }
  return buttonBSurf.apply(this, arguments);
};
// Bewegung: beim Paddeln und Surfen uebernimmt diese Datei (die Engine und fgr.js laufen nicht)
const updateEvaSurf = updateEva;
updateEva = function(dt, inp){
  if(!eva || (sf.modus !== 'paddeln' && sf.modus !== 'surfen')) return updateEvaSurf.apply(this, arguments);
  try {
    if(sf.modus === 'paddeln') paddelSchritt(dt); else surfSchritt(dt);
    if(sf.modus !== 'surfen' || !ab.luft || ab.wasch > 0) landeWeg();
    if(eva && eva.planeAt) state.pos.copy(eva.planeAt);
    try { evaKmh = ab.v * 3.6; } catch(e){}
  } catch(e){ console.warn('Surfen:', e); figurFrei(); sf.modus = 'aus'; }
};

// ---- Kamera ----------------------------------------------------------------------------------------------------------------------
const _cp = new THREE.Vector3();
let camGlatt = null;
function surfKamera(dt){
  let fx, fz;
  if(sf.modus === 'surfen'){ fx = ab.dirX || 0; fz = ab.dirZ || -1; } else { fx = -Math.sin(ab.yaw); fz = -Math.cos(ab.yaw); }
  const w = Math.atan2(fz, fx);
  if(!camGlatt) ab.camW = w; else ab.camW += winkel(w - ab.camW) * Math.min(1, dt * 3.6);
  const cx = Math.cos(ab.camW), cz = Math.sin(ab.camW), H = sf.modus === 'surfen' ? (ab.wH || (sf.strand ? sf.strand.H : 2)) : 0;
  const hi = sf.modus === 'surfen' ? 9 + H * 0.4 : 7, ho = sf.modus === 'surfen' ? 3 + H * 0.35 : 2.8, py = sf.modus === 'surfen' ? ab.y : wasserY(ab.x, ab.z);
  _cp.set(ab.x - cx * hi, Math.max(py, 0) + ho, ab.z - cz * hi);
  if(!camGlatt) camGlatt = _cp.clone(); else camGlatt.lerp(_cp, Math.min(1, dt * 7));
  camera.position.copy(camGlatt);
  camera.position.y = Math.max(camera.position.y, wasserY(camera.position.x, camera.position.z) + 1.5);
  camera.up.set(0, 1, 0); camera.lookAt(ab.x + cx * 10, py + 0.5, ab.z + cz * 10);
}

// ---- Jedes Bild ------------------------------------------------------------------------------------------------------------------
const _hp = new THREE.Vector3();
function bild(dt){
  // Heim-Bretter: das genommene fehlt an seinem Platz
  if(islandCells) for(const [, isl] of islandCells){ const h = isl && isl.userData.surfHeim; if(h) h.visible = !(sf.heimKey === h.userData.key && sf.brett.ort !== 'heim'); }
  // Sicherheitsnetz: ohne Figur (eingestiegen, Weltall, ...) ist das Brett weg und alles aus
  if(locale !== 'earth' || !eva || eva.boat || eva.rover || eva.jet || (FS.sprung && FS.sprung.aktiv)){
    if(sf.modus !== 'aus' || sf.brett.ort === 'hand' || sf.brett.ort === 'unter'){ figurFrei(); sf.modus = 'aus'; if(sf.brett.ort === 'hand' || sf.brett.ort === 'unter') zurueckAnSeinenPlatz(); }
  }
  const B = sf.brett;
  if(B.ort === 'hand' && eva){                                  // getragen: rechts unter dem Arm, hochkant, Nase nach vorn
    const g = eva.group.position, y = eva.yaw, rx = Math.cos(y), rz = -Math.sin(y);
    brettG.visible = true; brettG.position.set(g.x + rx * 0.33, g.y + 0.95, g.z + rz * 0.33);
    _qa.setFromAxisAngle(_Y, y).multiply(_qb.setFromAxisAngle(_Z, Math.PI / 2)); brettG.quaternion.copy(_qa);
  }
  if(B.ort === 'treibt') treiben(dt);
  brettG.scale.setScalar(B.ort === 'liegt' || B.ort === 'treibt' ? BRETT_GROSS : 1);
  // Insel verlassen: das Brett steckt wieder an seinem Platz
  if(sf.strand && (B.ort === 'liegt' || B.ort === 'treibt')){
    const p = spielerPos(), d = Math.hypot(p.x - sf.strand.wx, p.z - sf.strand.wz) - sf.strand.rs;
    if(d > WEG_R || (!eva && d > 0)) zurueckAnSeinenPlatz();
  }
  feldSchritt(dt);
  gischtBewegen(dt);
  if(sf.modus === 'paddeln' || sf.modus === 'surfen') surfKamera(dt); else camGlatt = null;
  hud(dt);
}
const camSurf = updateCamera;
updateCamera = function(){
  const r = camSurf.apply(this, arguments), dt = typeof dtCam !== 'undefined' ? dtCam || 0 : 0;
  try { bild(dt); } catch(e){ console.warn('Surfen:', e); }
  return r;
};
// fuer Tests und die Konsole
sf._intern = { taste, waschgangStart, seilBei, MEOTO_SEIL, wellenY, wellenMesh, wellenBauen, wellenWeg, rahmen, reiheH, reiheX, profil, ab, feldGewicht, strandAus, heimNah, brettG, get kal(){ return kal; }, front: () => _wF };
// Live-Befund 04.11.2026 (Heimatinsel: Leuchtturm nicht beim Brett): die Engine baut die Startinsel schon beim Laden, bahn.js rechnet sie neu
// und baut sie wieder auf - bevor diese Datei geladen war. Der Leuchtturm (inselwelt.js leuchtturmAnlegen) kannte den Surfstrand noch nicht.
// Darum hier noch einmal alles neu rechnen (Bauwerkslisten und Inseln), jetzt mit FS.surfen.
if(FS.inselwelt && FS.inselwelt.neuRechnen) FS.inselwelt.neuRechnen();
})();
