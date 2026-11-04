// Flugspiel – Ladebalken und Passagierwege (Wunsch 03.11.2026). Laedt nach passagiere.js und inselwelt.js.
//
// 1. Ladebalken oben in der Mitte (wo in SFG das Startsequenz-Feld steht), statt der grossen Symbole in der Bildmitte:
//    - Canadair: Wasserbalken. Fuellt sich in SCOOP_FULL (1 s, "so schnell wie zwei Tropfen"), leert sich beim Abwurf im bisherigen
//      Tempo (DROP_FULL je voller Tank, gleiche Menge). Leer: aus; gefuellt: an, solange man in der Canadair sitzt.
//    - Transall: vier Kisten (geladene hell), A380: vier Passagiere (Joshi, Samu, Fuchsi, Barki – so viele, wie eingestiegen sind;
//      wer zu frueh losrollt, hat nur 1, 2 oder 3 dabei). Nichts geladen: aus.
// 2. Passagiere laufen auf den Dorfinseln aus dem Terminal (inselwelt.js, Tuer zum Vorfeld) zur Tuer des A380 und beim Aussteigen
//    zurueck ins Terminal. Rollt man los, bevor alle eingestiegen sind, drehen die uebrigen um und laufen zurueck; haelt man wieder an,
//    laufen sie zur neuen Stelle (ihr Ziel ist jedes Bild die Tuer, wo sie gerade ist). Ohne Terminal (Stadt, Traeger) wie bisher.
(function(){
'use strict';
const FS = window.FS_NEU;

// ============================================================================================================================
// 1. Ladebalken
// ============================================================================================================================
// Plaetze in fester Reihenfolge (04.11.2026): HCH zuerst, dann Joshi, Samu, Fuchsi, Barki – wer einsteigt, nimmt den naechsten freien Platz,
// ausgestiegen wird von vorn (Platz 1 zuerst). Symbole im Ladebalken in derselben Reihenfolge.
const PAX_FOLGE = ['HCH', 'Joshi', 'Samu', 'Fuchsi', 'Barki'];
const PAX_SYMBOL = ['👩', '🧒', '🧑', '🦊', '🐕'];
let el = null, wasserEl = null, zellen = [], modusAlt = '';
function bauen(){
  el = document.createElement('div');
  el.style.cssText = 'position:absolute;left:50%;top:16px;transform:translateX(-50%);padding:8px 10px;border-radius:10px;'
    + 'background:rgba(0,0,0,.6);z-index:20;display:none;pointer-events:none;';
  document.body.appendChild(el);
}
function modusSetzen(m){
  if(m === modusAlt) return; modusAlt = m;
  el.innerHTML = ''; zellen = []; wasserEl = null;
  if(m === 'wasser'){
    const rahmen = document.createElement('div');
    rahmen.style.cssText = 'width:240px;height:20px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden;';
    wasserEl = document.createElement('div');
    wasserEl.style.cssText = 'height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#1f6fb8,#4fb3ff);';
    rahmen.appendChild(wasserEl); el.appendChild(rahmen);
  } else if(m){
    const reihe = document.createElement('div'); reihe.style.cssText = 'display:flex;gap:6px;';
    for(let i = 0; i < (m === 'kisten' ? 4 : PAX_MAX); i++){
      const z = document.createElement('div');
      z.style.cssText = 'width:54px;height:34px;border-radius:6px;background:rgba(255,255,255,.12);display:flex;align-items:center;'
        + 'justify-content:center;font-size:24px;opacity:.25;';
      z.textContent = m === 'kisten' ? '📦' : PAX_SYMBOL[i];
      reihe.appendChild(z); zellen.push(z);
    }
    el.appendChild(reihe);
  }
}
function updateBalken(){
  if(!el) bauen();
  let m = null, wert = 0, n = 0;
  if(!eva && locale !== 'space'){
    if(isCanadair()){ m = 'wasser'; wert = waterDrop ? Math.max(0, Math.min(1, waterDrop.t / DROP_FULL)) : state.water; }
    else if(isTransall()){ m = 'kisten'; n = crateLoad; }
    else if(isAirbus()){ m = 'pax'; n = paxLoad; }
  }
  const zeigen = m && (m === 'wasser' ? wert > 0.002 : n > 0);
  if(!zeigen){ if(el.style.display !== 'none') el.style.display = 'none'; return; }
  modusSetzen(m);
  if(el.style.display !== 'block') el.style.display = 'block';
  if(wasserEl){ const w = (wert * 100).toFixed(1) + '%'; if(wasserEl.style.width !== w) wasserEl.style.width = w; }
  zellen.forEach((z, i) => { const o = i < n ? '1' : '.25', b = i < n ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.12)';
    if(z.style.opacity !== o){ z.style.opacity = o; z.style.background = b; } });
}
// die grossen Tropfen und Kisten in der Bildmitte fallen weg (der Balken zeigt dasselbe)
updateScoopHint = function(){ if(typeof scoopEl !== 'undefined' && scoopEl && scoopEl.style.opacity !== '0') scoopEl.style.opacity = '0'; };

// ============================================================================================================================
// 2. Passagiere: Terminal <-> Flugzeug
// ============================================================================================================================
const PAX_V = 4.2, PAX_ABSTAND = 0.9, TUER_NAH = 1.5, TERMINAL_NAH = 1.2;      // m/s (sie rennen) · s zwischen zwei · m
const geher = [];                                         // { g, einsteiger, ziel: 'flug' | 'terminal', T }
let halt = null;                                          // { key, phase: 'aus' | 'ein' | 'fertig', t }
// Terminal-Tuer der Insel unter (x, z) in Weltkoordinaten (Tuer lokal +z, in der Schiebetuer: 6,3 m vor der Mitte)
function terminalBei(x, z){
  if(locale !== 'earth') return null;
  const pcx = Math.round(x / CELL), pcz = Math.round(z / CELL);
  for(let dz = -1; dz <= 1; dz++) for(let dx = -1; dx <= 1; dx++){
    const cx = pcx + dx, cz = pcz + dz, info = islandInfo(cx, cz);
    if(!info || Math.hypot(x - info.wx, z - info.wz) > info.radius) continue;
    const t = (islandBuildings(cx, cz) || []).find(b => b.dorf && b.dorf.art === 'terminal');
    if(!t) return null;
    const d = t.dorf.dreh;
    return { x: info.wx + t.x + Math.sin(d) * 6.3, z: info.wz + t.z + Math.cos(d) * 6.3, key: cx + ',' + cz };
  }
  return null;
}
FS.terminalBei = terminalBei;
function geherNeu(x, z, einsteiger, T, platz){
  const g = makePerson(PAX_FOLGE[platz % PAX_FOLGE.length]); g.position.set(x, ISLAND_Y, z); scene.add(g);
  const w = { g, einsteiger, ziel: einsteiger ? 'flug' : 'terminal', T };
  geher.push(w); return w;
}
const updatePaxVorher = updatePax;
updatePax = function(dt){
  const T = isAirbus() && !eva && state.onGround ? terminalBei(state.pos.x, state.pos.z) : null;
  if(!T && !geher.length){ halt = null; return updatePaxVorher.apply(this, arguments); }
  if(!T && geher.length) for(const w of geher) w.ziel = 'terminal';               // abgehoben / weggerollt: alle zurueck
  if(T){
    if(!halt || halt.key !== T.key) halt = { key: T.key, phase: null, t: 0 };
    const steht = airbusStanding(), tuer = airbusDoorSide(1);
    if(steht){
      if(halt.phase === null){ halt.phase = paxLoad > 0 ? 'aus' : 'ein'; halt.n0 = paxLoad; }   // n0: so viele waren an Bord (Platz 1 steigt zuerst aus)
      halt.t -= dt;
      if(halt.phase === 'aus'){
        if(paxLoad > 0 && halt.t <= 0){ geherNeu(tuer.x, tuer.z, false, T, halt.n0 - paxLoad); paxLoad--; halt.t = PAX_ABSTAND; }
        if(paxLoad === 0){ halt.phase = 'ein'; halt.t = 1.2; }
      } else if(halt.phase === 'ein'){
        const unterwegs = geher.filter(w => w.einsteiger).length;
        if(paxLoad + unterwegs < PAX_MAX && halt.t <= 0){ geherNeu(T.x, T.z, true, T, paxLoad + unterwegs); halt.t = PAX_ABSTAND; }
        if(paxLoad >= PAX_MAX && !unterwegs) halt.phase = 'fertig';
      }
      for(const w of geher) if(w.einsteiger) w.ziel = 'flug';                       // (wieder) zur Tuer, wo sie jetzt ist
    } else for(const w of geher) if(w.einsteiger) w.ziel = 'terminal';             // er rollt: umdrehen
    // Gehen
    for(let i = geher.length - 1; i >= 0; i--){
      const w = geher[i], p = w.g.position, zx = w.ziel === 'flug' ? tuer.x : w.T.x, zz = w.ziel === 'flug' ? tuer.z : w.T.z;
      const dx = zx - p.x, dz = zz - p.z, l = Math.hypot(dx, dz);
      if(w.ziel === 'flug' && l < TUER_NAH){ scene.remove(w.g); geher.splice(i, 1); paxLoad = Math.min(PAX_MAX, paxLoad + 1); continue; }
      if(w.ziel === 'terminal' && l < TERMINAL_NAH){ scene.remove(w.g); geher.splice(i, 1); continue; }
      const s = Math.min(l, PAX_V * dt); p.x += dx / l * s; p.z += dz / l * s; p.y = ISLAND_Y;
    }
  } else {
    for(let i = geher.length - 1; i >= 0; i--){
      const w = geher[i], p = w.g.position, dx = w.T.x - p.x, dz = w.T.z - p.z, l = Math.hypot(dx, dz);
      if(l < TERMINAL_NAH){ scene.remove(w.g); geher.splice(i, 1); continue; }
      const s = Math.min(l, PAX_V * dt); p.x += dx / l * s; p.z += dz / l * s;
    }
    halt = null;
  }
  // die Engine-Logik ruht (sie wuerde nach Zeit einladen); ihre Zaehler passend halten, falls man woanders (ohne Terminal) landet
  lastPaxLoad = paxLoad; paxLoadT = paxLoad * (PAX_LOAD_TIME / PAX_MAX); paxServiced = !!(halt && halt.phase === 'fertig');
};

// Schiebetueren der Terminals (inselwelt.js): auf, solange ein Passagier naeher als 5 m ist, sonst langsam zu
const _tw = new THREE.Vector3();
function tuerenSchritt(dt){
  const T = FS.terminalTueren; if(!T) return;
  for(let i = T.length - 1; i >= 0; i--){
    const t = T[i]; let o = t.g; while(o.parent) o = o.parent;
    if(o !== scene){ T.splice(i, 1); continue; }                                          // Insel abgebaut
    t.fl[0].getWorldPosition(_tw);
    const nah = geher.some(w => Math.hypot(w.g.position.x - _tw.x, w.g.position.z - _tw.z) < 5);
    t.auf += ((nah ? 1 : 0) - t.auf) * Math.min(1, dt * (nah ? 5 : 2));
    t.fl[0].position.x = -0.75 - t.auf * 1.2; t.fl[1].position.x = 0.75 + t.auf * 1.2;
  }
}
// Jedes Bild
const camVorher = updateCamera;
updateCamera = function(){ const r = camVorher.apply(this, arguments);
  try { updateBalken(); tuerenSchritt(typeof dtCam !== 'undefined' ? dtCam || 0 : 0); } catch(e){ console.warn('Ladebalken:', e); } return r; };
FS.ladung = { geher, get halt(){ return halt; } };
})();
