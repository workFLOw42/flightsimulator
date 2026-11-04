// Flugspiel – Einstiegsringe (Wunsch 04.11.2026, "wie beim SFG-Spiel, aber diesmal sauber um die Zonen drum rum"): zu Fuss zeigt ein pulsierender
// farbiger Rahmen am Boden genau die Zone, in der Y einsteigen laesst – je Fahrzeugart eine Farbe. Sitzt man in irgendeinem Fahrzeug (Flugzeug,
// Boot, Schlauch-/Segelboot, Rover, Jetpack, Zug, Frachtschiff, Kran, auf dem Surfbrett), sind alle Ringe aus.
// Die Zonen liefern die Dateien, die auch das Einsteigen pruefen: flugspiel_neu.js FS.ringZonen (eigenes Flugzeug, Vorfeld, Steg),
// zug.js FS.zugRingZone (Bahnsteig, wenn der Zug steht), hafen.js FS.hafen.ringZonen (Kran, Gangway), surfen.js FS.surfen.ringZonen (Brett).
// Zone: { art, x, z, y, hx, hz, yaw } (Rechteck) oder { art, x, z, y, r } (Kreis).
(function(){
'use strict';
const FS = window.FS_NEU;
if(!FS) return;
// Farben wie die Wegweiser (inselwelt.js WW_ZIELE, Wunsch 04.11.2026: einheitlich): Airport, Bahnhof, Hafen, Steg (U-Boot-Schild meint den Steg:
// alle drei Zonen dort), Surfen
const RING_FARBE = { flugzeug: 0x1f5fa8, zug: 0x2e7d32, kran: 0x16708f, schiff: 0x16708f, feuerwehrboot: 0xd9a400, uboot: 0xd9a400, segelboot: 0xd9a400, surf: 0xe8642c, feuerwehrauto: 0xc62828, porsche: 0x1f4fbf };
const RING_W = 0.4, RING_SICHT = 150;                     // Breite des Rahmens (m), so nah muss die Zone sein
const mats = new Map(), geos = new Map(), pool = [];
function mat(art){
  if(!mats.has(art)) mats.set(art, new THREE.MeshBasicMaterial({ color: RING_FARBE[art] || 0xffd23f, transparent: true, opacity: 0.8, side: THREE.DoubleSide,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  return mats.get(art);
}
// Rahmen um ein Rechteck (halbe Masse hx, hz) bzw. Kreisring – flach in x-z, geteilt je Groesse
function geo(Z){
  const w = Math.min(RING_W * (Z.r ? 1 : Math.max(1, Math.min(Z.hx, Z.hz) / 6)), 1.2);
  const k = Z.r ? 'k' + Z.r.toFixed(1) : 'r' + Z.hx.toFixed(1) + '|' + Z.hz.toFixed(1);
  if(geos.has(k)) return geos.get(k);
  let g;
  if(Z.r) g = new THREE.RingGeometry(Math.max(0.1, Z.r - w), Z.r, 48);
  else {
    const s = new THREE.Shape(); s.moveTo(-Z.hx, -Z.hz); s.lineTo(Z.hx, -Z.hz); s.lineTo(Z.hx, Z.hz); s.lineTo(-Z.hx, Z.hz); s.lineTo(-Z.hx, -Z.hz);
    const h = new THREE.Path(), ix = Math.max(0.05, Z.hx - w), iz = Math.max(0.05, Z.hz - w);
    h.moveTo(-ix, -iz); h.lineTo(-ix, iz); h.lineTo(ix, iz); h.lineTo(ix, -iz); h.lineTo(-ix, -iz); s.holes.push(h);
    g = new THREE.ShapeGeometry(s);
  }
  g.rotateX(-Math.PI / 2);                                // aus x-y auf den Boden (x-z)
  geos.set(k, g); return g;
}
function zuFuss(){
  if(locale !== 'earth' || !eva || eva.boat || eva.rover || eva.jet) return false;
  if(FS.zugFahrt && FS.zugFahrt()) return false;
  if(FS.hafen && ((FS.hafen.fahrt && FS.hafen.fahrt.aktiv) || (FS.hafen.kran && FS.hafen.kran.aktiv))) return false;
  if(FS.surfen && (FS.surfen.modus === 'paddeln' || FS.surfen.modus === 'surfen')) return false;
  if(FS.sprung && FS.sprung.aktiv) return false;
  return true;
}
function zonen(){
  const p = eva.group.position, L = [];
  try { if(FS.ringZonen) L.push(...FS.ringZonen(p.x, p.z)); } catch(e){}
  try { const z = FS.zugRingZone && FS.zugRingZone(); if(z) L.push(z); } catch(e){}
  try { if(FS.hafen && FS.hafen.ringZonen) L.push(...FS.hafen.ringZonen(p.x, p.z)); } catch(e){}
  try { if(FS.surfen && FS.surfen.ringZonen) L.push(...FS.surfen.ringZonen()); } catch(e){}
  try { if(FS.autoRingZonen) L.push(...FS.autoRingZonen()); } catch(e){}
  return L.filter(Z => Number.isFinite(Z.x) && Number.isFinite(Z.z) && Math.hypot(Z.x - p.x, Z.z - p.z) < RING_SICHT + Math.max(Z.r || 0, Z.hx || 0, Z.hz || 0));
}
function schritt(){
  const L = zuFuss() ? zonen() : [];
  const puls = 0.55 + 0.35 * Math.sin(performance.now() / 1000 * 3);
  for(const m of mats.values()) m.opacity = puls;
  L.forEach((Z, i) => {
    let m = pool[i];
    if(!m){ m = new THREE.Mesh(geo(Z), mat(Z.art)); m.renderOrder = 996; m.frustumCulled = false; m.userData.deko = true; scene.add(m); pool.push(m); }
    const g = geo(Z); if(m.geometry !== g) m.geometry = g;
    const mt = mat(Z.art); if(m.material !== mt) m.material = mt;
    m.position.set(Z.x, (Z.y || ISLAND_Y) + 0.05, Z.z); m.rotation.set(0, Z.yaw || 0, 0); m.visible = true;
  });
  for(let i = L.length; i < pool.length; i++) pool[i].visible = false;
}
FS.ringe = { zonen, RING_FARBE };
const camRinge = updateCamera;
updateCamera = function(){
  const r = camRinge.apply(this, arguments);
  try { schritt(); } catch(e){ console.warn('Ringe:', e); }
  return r;
};
})();
