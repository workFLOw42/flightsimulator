// Flugspiel – die Passagiere des A380 sind Joshi, Samu, Fuchsi und Barki (Live-Wunsch 02.11.2026), beim eigenen Airbus und bei den
// KI-Airbussen. Laedt nach fgr.js (nur im Flugspiel). Modelle aus Trip to Japan (joshi_glb.js, samu_glb.js, fuchsi_glb.js, shiba_glb.js).
// Die Engine baut jeden Passagier mit makePerson() (Zylinder + Kugelkopf) und schiebt ihn 14 m seitlich von der Tuer weg bzw. zu ihr hin –
// in 1,5 s (gut 9 m/s). Hier: reihum eine der vier Figuren (eigener Klon mit eigenem Mixer), gemuetlich in PAX_T s, Blick in Laufrichtung.
(function(){
'use strict';
const PAX_T = 5;                                   // s fuer die 14 m (statt 1,5 s)
const ARTEN = [
  { name: 'HCH',    daten: 'HCH_GLB',    hoch: 1.65, gehen: 'walk', rennen: 'run', stehen: 'idle', mensch: true },   // vierte Person (04.11.2026), steigt zuerst ein
  { name: 'Joshi',  daten: 'JOSHI_GLB',  hoch: 1.20, gehen: 'walk', rennen: null, mensch: true },
  { name: 'Samu',   daten: 'SAMU_GLB',   hoch: 1.55, gehen: 'walk', rennen: 'run', mensch: true },
  { name: 'Fuchsi', daten: 'FUCHSI_GLB', lang: 0.90, gehen: 'Fox_Walk_InPlace', rennen: 'Fox_Run_InPlace', stehen: 'Fox_Idle' },
  { name: 'Barki',  daten: 'SHIBA_GLB',  lang: 0.78, gehen: 'Dog|Walk', rennen: 'Dog|Run', stehen: 'Dog|Idle' },
];
for(const A of ARTEN) if(window[A.daten]) laden(A);
function laden(A){
  const b = atob(window[A.daten].split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (g) => {
    const obj = g.scene; A.clips = g.animations;
    obj.traverse(o => { if(!o.isMesh) return; o.frustumCulled = false; o.castShadow = false; if(A.mensch && o.material){ o.material.metalness = 0; o.material.roughness = 0.85; } });
    // Hueftspur waagerecht festhalten (bewegt wird die Figur von der Engine)
    for(const c of g.animations) for(const t of c.tracks){ if(!/Hips\.position$/.test(t.name)) continue; const v = t.values, x0 = v[0], z0 = v[2]; for(let i = 0; i < v.length; i += 3){ v[i] = x0; v[i + 2] = z0; } }
    // in der gehaeuteten Haltung messen (Tiere: die Bindepose-Box passt nicht)
    const mx = new THREE.AnimationMixer(obj), c0 = A.clips.find(c => c.name === (A.stehen || A.gehen)) || A.clips[0]; if(c0) mx.clipAction(c0).play(); mx.update(0.01); obj.updateMatrixWorld(true);
    const bb = new THREE.Box3(), p = new THREE.Vector3();
    obj.traverse(m => { if(!m.isSkinnedMesh) return; const n = m.geometry.attributes.position.count; for(let i = 0; i < n; i += 3){ m.boneTransform(i, p); p.applyMatrix4(m.matrixWorld); bb.expandByPoint(p); } });
    if(bb.isEmpty()) bb.setFromObject(obj);
    const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    // Blickrichtung: Menschen schauen im Modell +Z; Tiere nach ihrem Kopfknochen
    A.dreh = 0;
    if(!A.mensch){ let kopf = null; obj.traverse(o => { if(!kopf && o.isBone && /head/i.test(o.name)) kopf = o; });
      if(kopf){ const kp = kopf.getWorldPosition(new THREE.Vector3()); A.dreh = -Math.atan2(kp.x - c.x, kp.z - c.z); } }
    const k = A.mensch ? A.hoch / Math.max(0.001, sz.y) : A.lang / Math.max(0.001, Math.max(sz.x, sz.z));
    obj.scale.multiplyScalar(k); obj.position.set(-c.x * k, -bb.min.y * k, -c.z * k);
    mx.stopAllAction(); mx.uncacheRoot(obj);
    const tpl = new THREE.Group(); const innen = new THREE.Group(); innen.add(obj); innen.rotation.y = A.dreh; tpl.add(innen);
    A.tpl = tpl;
  }, (e) => console.warn('Passagier ' + A.name, e));
}
// Ist die Figur schon geladen? (stadtleben.js wartet, bis alle da sind – sonst vergab makePerson(name) reihum eine andere)
if(window.FS_NEU) window.FS_NEU.figurBereit = (name) => !!ARTEN.find(A => A.name === name && A.tpl);
// Reihum: Joshi, Samu, Fuchsi, Barki, Joshi, ...
let reihe = 0;
const laufend = new Set();
const makePersonOrig = makePerson;
// Optional mit Namen (stadtleben.js: Joshi mit Fuchsi, Samu mit Barki); ohne – wie die Engine ruft – reihum
makePerson = function(name){
  const bereit = ARTEN.filter(A => A.tpl);
  if(!bereit.length) return makePersonOrig.apply(this, arguments);
  const A = (typeof name === 'string' && bereit.find(B => B.name === name)) || bereit[reihe++ % bereit.length];
  const k = cloneSkinned(A.tpl), g = new THREE.Group(); g.add(k);
  const mixer = new THREE.AnimationMixer(k.children[0].children[0]);
  const P = { g, A, mixer, acts: {}, cur: null, x: NaN, z: NaN };
  for(const c of A.clips) P.acts[c.name] = mixer.clipAction(c);
  laufend.add(P);
  return g;
};
function anim(P, name, tempo){
  const a = P.acts[name]; if(!a) return;
  a.timeScale = tempo;
  if(P.cur === name) return;
  const alt = P.cur && P.acts[P.cur];
  a.reset().play(); if(alt) alt.crossFadeTo(a, 0.2, false);
  P.cur = name;
}
// Gemuetlicher: der Laufweg der Engine braucht 1,5 s – hier gestreckt auf PAX_T s (eigener Airbus: activePax, KI: makePaxWalker)
const updatePaxOrig = updatePax;
updatePax = function(dt){
  const r = updatePaxOrig.apply(this, arguments);
  for(const p of activePax) p.t -= dt * (1 - 1.5 / PAX_T);
  return r;
};
makePaxWalker = function(x, z, rx, rz, away, phase, delay){
  const g = makePerson(); g.position.set(phase === 'out' ? x : x + rx * away, ISLAND_Y, phase === 'out' ? z : z + rz * away);
  g.visible = false; scene.add(g);
  const T = PAX_T, verz = delay * T / 1.5;
  return { obj: g, t: -verz, update(dt){
    this.t += dt; if(this.t < 0) return true; this.obj.visible = true;
    const f = Math.min(1, this.t / T), dist = phase === 'out' ? f * away : (1 - f) * away;
    this.obj.position.set(x + rx * dist, ISLAND_Y, z + rz * dist);
    if(this.t > T + 0.1){ scene.remove(this.obj); return false; }
    return true;
  } };
};
// Jedes Bild: Blick in Laufrichtung, gehen oder rennen nach Tempo, weg sobald die Engine sie entfernt hat
const _w = new THREE.Vector3();
const camVorher = updateCamera;
updateCamera = function(){
  const r = camVorher.apply(this, arguments);
  const dt = dtCam || 0;
  for(const P of laufend){
    if(!P.g.parent){ laufend.delete(P); continue; }
    if(!P.g.visible || dt <= 0) continue;
    // Tempo geglaettet und mit Abstand zwischen den Schwellen (Wunsch 03.11.2026: "ruckeln beim Einstieg"): der Laufweg ist 14 m in
    // PAX_T = 5 s = 2,8 m/s, knapp unter der alten Renn-Grenze 3,2. Aus der Strecke je Bild geschaetzt schwankte das Tempo (Bild- und
    // Physiktakt), die Figur sprang zwischen Gehen und Rennen, und jeder Wechsel startete den Clip neu. Jetzt: Tempo ueber ~0,3 s
    // gemittelt, rennen erst ab 3,8 und zurueck unter 3,0 m/s, stehen erst unter 0,1 und los ab 0,3 m/s; die Blickrichtung dreht weich.
    P.g.getWorldPosition(_w);
    const dx = _w.x - P.x, dz = _w.z - P.z, roh = isNaN(dx) ? 0 : Math.hypot(dx, dz) / dt;
    P.x = _w.x; P.z = _w.z;
    P.v = P.v === undefined ? roh : P.v + (roh - P.v) * Math.min(1, dt * 3.5);
    if(roh > 0.05 && !isNaN(dx)){ const soll = Math.atan2(dx, dz), alt = P.blick === undefined ? soll : P.blick;
      P.blick = alt + Math.atan2(Math.sin(soll - alt), Math.cos(soll - alt)) * Math.min(1, dt * 8); P.g.rotation.y = P.blick; }
    const A = P.A, v = P.v;
    if(P.rennt ? v < 3.0 : v > 3.8) P.rennt = !P.rennt;
    if(P.geht ? v < 0.1 : v > 0.3) P.geht = !P.geht;
    if(P.rennt && A.rennen) anim(P, A.rennen, Math.min(1.4, v / 4.5));
    else if(P.geht) anim(P, A.gehen, Math.max(0.7, Math.min(2, v / 1.4)));
    else if(A.stehen) anim(P, A.stehen, 1); else anim(P, A.gehen, 0.001);
    P.mixer.update(dt);
  }
  return r;
};
})();
