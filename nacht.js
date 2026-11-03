// Flugspiel – Tag und Nacht (Wunsch 03.11.2026): 3 min Tag, 2 min Daemmerung zur Nacht, 3 min Nacht, 2 min Morgen zurueck zum Tag.
// Laedt als letztes Skript (nach surfen.js).
//
// Nutzt den Nachthimmel der Engine (setSky('night') aus dem Geheimland: dunkelblauer Himmel, Sternenkuppel, Milchstrasse, Mond mit
// Mondlicht, keine Wolken) und blendet weich dorthin: der Himmel laeuft ueber Orange/Rosa (Daemmerung wie beim Abflug aus der Gorilla-
// Etappe im Geheimland) ins Nachtblau, die Sonne wird orange, sinkt und verliert an Kraft, Sterne und Milchstrasse blenden ein, die
// Wolken verschwinden. Nachts leuchten nur die Lampen der Leuchttuerme (mit kleinem, drehendem Licht), die Strassenlaternen und die
// Lichter am Flughafen – sie leuchten ohnehin selbst (unbeleuchtete bzw. selbstleuchtende Materialien), in der dunklen Welt sieht man sie.
// FS.nacht (0 = Tag, 1 = Nacht) bekommen die anderen Dateien (inselwelt.js: Licht der Leuchttuerme).
// Konsole: FS_NEU.tageszeit('tag' | 'abend' | 'nacht' | 'morgen') springt an den Anfang des Abschnitts; FS_NEU.tageszeit() sagt, wo man ist.
(function(){
'use strict';
const FS = window.FS_NEU || (window.FS_NEU = {});
const TAG = 180, UEBER = 120, NACHT = 180, ZYKLUS = TAG + UEBER + NACHT + UEBER;
let zeit = 0;                                                        // s im Zyklus (Start: Tag)
const glatt = (t) => t * t * (3 - 2 * t);
function nachtWert(t){
  if(t < TAG) return 0;
  if(t < TAG + UEBER) return glatt((t - TAG) / UEBER);
  if(t < TAG + UEBER + NACHT) return 1;
  return 1 - glatt((t - TAG - UEBER - NACHT) / UEBER);
}
// Himmelsfarbe: Tag -> Daemmerung (orange-rosa bei n ~ 0.35..0.55) -> Nacht
const C_TAG = new THREE.Color(0x87b8e8), C_ABEND = new THREE.Color(0xe98a5c), C_ROSA = new THREE.Color(0x8a5a8c), C_NACHT = new THREE.Color(0x0b1633);
const _c = new THREE.Color(), _s = new THREE.Color();
function himmel(n, out){
  if(n < 0.4) return out.copy(C_TAG).lerp(C_ABEND, glatt(n / 0.4));
  if(n < 0.65) return out.copy(C_ABEND).lerp(C_ROSA, glatt((n - 0.4) / 0.25));
  return out.copy(C_ROSA).lerp(C_NACHT, glatt((n - 0.65) / 0.35));
}
const SONNE_TAG = new THREE.Color(0xffffff), SONNE_ABEND = new THREE.Color(0xffa060);
const SONNE_POS_TAG = new THREE.Vector3(200, 400, 100), SONNE_POS_ABEND = new THREE.Vector3(420, 70, 150);
let nachtModus = false;
FS.nacht = 0;

const blendVorher = updateSpaceBlend;
updateSpaceBlend = function(dt){
  zeit = (zeit + (dt || 0)) % ZYKLUS;
  const n = nachtWert(zeit);
  FS.nacht = locale === 'earth' ? n : 0;
  // ab der Haelfte der Nachthimmel der Engine (Mond, Mondlicht, Sterne, keine Wolken), davor der Tageshimmel
  const soll = n >= 0.5;
  if(soll !== nachtModus){ nachtModus = soll; setSky(soll ? 'night' : 'day'); }
  himmel(n, _c); SKY_DAY.copy(_c);                                  // Grundfarbe, ueber die die Engine den Weltall-Blend legt
  const r = blendVorher.apply(this, arguments);
  if(locale !== 'earth') return r;
  const f = spaceBlend;
  // Licht weich zwischen Tag- und Nachtwerten (die Engine setzt im Nachtmodus die Nachtwerte hart)
  const hemiTag = 1.0 - 0.55 * f, sonneTag = 0.85 + 0.35 * f, hemiNacht = NIGHT.hemi + 0.1 * f, sonneNacht = NIGHT.sun + 0.5 * f;
  hemiLight.intensity = hemiTag + (hemiNacht - hemiTag) * n;
  sun.intensity = sonneTag + (sonneNacht - sonneTag) * n;
  if(!nachtModus){                                                   // Abend/Morgen: die Sonne sinkt und wird orange
    const k = glatt(Math.min(1, n / 0.5));
    sun.color.copy(_s.copy(SONNE_TAG).lerp(SONNE_ABEND, k));
    sun.position.copy(SONNE_POS_TAG).lerp(SONNE_POS_ABEND, k);
    // Sterne schon in der Daemmerung andeuten, Wolken ab der Daemmerung weg
    if(starDome && starMat && n > 0.25){ starDome.visible = true; starDome.position.copy(camera.position); starMat.opacity = Math.max(starMat.opacity, NIGHT.stars * glatt((n - 0.25) / 0.25)); }
    for(const c of clouds) c.visible = n < 0.3;
  } else if(starMat){                                                // Nacht: Sterne mit dem Nachtwert (am Uebergang weich)
    starMat.opacity = Math.max(f, NIGHT.stars * Math.min(1, (n - 0.5) / 0.15 + 0.6));
  }
  return r;
};
FS.tageszeit = function(was){
  const ziel = { tag: 0, abend: TAG, nacht: TAG + UEBER, morgen: TAG + UEBER + NACHT };
  if(was && ziel[was] !== undefined){ zeit = ziel[was]; return was; }
  return zeit < TAG ? 'tag' : zeit < TAG + UEBER ? 'abend' : zeit < TAG + UEBER + NACHT ? 'nacht' : 'morgen';
};
})();
