/* Flugspiel Service Worker – Offline-Cache
   CACHE wird vom pre-commit-Hook hochgezaehlt: eine neue sw.js ist fuer den Browser das Signal "Update".

   Seit 02.01.2027 (Live-Befund: "er laedt sich am Tablet zu Tode und startet das Spiel nicht"): bis v358 loeschte jede neue Version
   den ganzen Cache, das Tablet lud danach alle ~205 MB Modelle neu – bei jedem Push. Jetzt liegt jede Datei in 'flugspiel-dateien'
   unter ihrem git-Blob-Hash (DATEIEN, vom Hook aus dem Index geschrieben: werkzeug/sw_dateien.cjs). Eine neue Version laedt nur, was
   sich geaendert hat; alles andere kommt aus dem Cache. Beim Herunterladen meldet der Worker der Seite die Bytes (Ladebalken), und
   gespeichert wird nur, was den erwarteten Hash hat (liefert das CDN kurz nach dem Push noch die alte Datei, wird sie nicht gemerkt). */
const CACHE = 'flugspiel-v365';
const DATEI_CACHE = 'flugspiel-dateien';

// <DATEIEN>
const DATEIEN = {
  "Flugspiel.html": ["49f191e232c368678c9faa0a577263c0954ff9bf", 1017053],
  "GLTFLoader.js": ["cfa518ede1b0893f1da14347d78fcd19355f3686", 96550],
  "airbus_glb.js": ["86c24c7c2c0139356e3c2ff6f2e37d356b0f061e", 604446],
  "alphajet_glb.js": ["78e75d64c22e2ec6923241314d6dd33e56cbeb53", 1379439],
  "ambient.js": ["2a7c309b2d3c416e3f23fd4bec3e613ca9a04986", 2263904],
  "ariane.js": ["7f8816fba9f950764e689210000e5181c7ed65d5", 19603],
  "asteroid_glb.js": ["736cb3627bfe49103f47895c3653ef203e613e6e", 2051416],
  "astronaut_glb.js": ["b1aa76715a512536f3b93d76781fbd7276a799ac", 1322488],
  "auto.js": ["01a48865844d21fe82849ea1ac0db3a01dc02118", 127208],
  "auto_snd.js": ["9b4cbfd40b857e0e590f889b62d33a504ce4f140", 291551],
  "bahn.js": ["ef31423a7c872a13556909691320b6e2d074a4d1", 58546],
  "boat_glb.js": ["ae8bbbf05c17df2baf0f4997339ac0eb778c7f86", 31953424],
  "canadair_glb.js": ["6ab5b6e142e05c5a5a1da7cb74cff8635cad5469", 6908560],
  "chute2_glb.js": ["71143ba6f5417aedcef20afdf743e763e860ba71", 454653],
  "container_glb.js": ["21e55fab3103f922e5e29794c1370c361ec6041c", 1415870],
  "crater_glb.js": ["18ae76bcca877197248ce0327e1c03ec615c5ea5", 1845742],
  "cruise_glb.js": ["ebcf70c58a28001b36bda49e8580a5aa166bf27c", 514015],
  "dinghy_glb.js": ["ac9b261c8a3150565829c86bb29d33d2c5d8fcdd", 930851],
  "earth_glb.js": ["d6e299d758a3e7954923289ec56dc6e65f30e733", 301301],
  "eichhoernchen_glb.js": ["079b43be04349a32518daa93b441735d8a46367c", 520685],
  "elch_glb.js": ["35a241404c6bf50e34929839801e13f2454c50e8", 966524],
  "empty_glb.js": ["6885d09f4a1b58baf58779cd7bcde95fcd7931dd", 2388314],
  "entchen_glb.js": ["0abc11d8468e36302979d20399c24820a668ce1b", 278847],
  "fgr.js": ["2db0105c586d2dd5ee5c771e06f8b08cb0ba2ed6", 66541],
  "fgr_glb.js": ["86bf436fd2f72f01ef2f9b3174acc1b1db3d4d77", 14767963],
  "firetruck_glb.js": ["433a60f069fd291416a65dbe2ad6aa08089bd734", 230465],
  "flugspiel_neu.js": ["bb9a5d915950f4ad754619e61cd0730d964a5655", 133492],
  "ford_glb.js": ["6790983239206554208a0c1f1b831bffef1f5612", 1442324],
  "forelle_glb.js": ["9d69ffb31b92729f0513e66925e8450e7de04883", 702959],
  "fuchsi_glb.js": ["62436e5bd6d018d3c8ac2f95b3c27a1fd8f39e6d", 3772950],
  "fuji_glb.js": ["d63e24e09fd2cb4ad75101d16671c88c7a496aee", 89478],
  "godzilla_glb.js": ["567722d3db6bc29431b59f0b5d758430ef1a86f6", 3940639],
  "godzilla_snd.js": ["b84825d319b3fee2b1d526690955a30ca647ef10", 930391],
  "hafen.js": ["0bc7343be650d9f38a78000dd36ef566144dbf3b", 75858],
  "hafen_glb.js": ["2808361102da313c90962c9776f4cbe6c11c3707", 4527477],
  "hafen_voll_glb.js": ["bb9a8920b17ef6b3c5e562babc30a7c4dc70581a", 2682276],
  "harbor_glb.js": ["e4e8bb5d775ddc8005b90c872d63faa3ac298f1f", 7071502],
  "hase_glb.js": ["27bf260baf2233e26f311a3717f528a64e97b3d4", 1119404],
  "hasenbaby_glb.js": ["813f7874ad8c3d57a3aceb9eb875925ea9e2f096", 577281],
  "hch_glb.js": ["213ae1700cb776dfeaff333afc6a04bab25de11e", 3710507],
  "inselwelt.js": ["d180c170add7ed8973ab8dd7b6e2b849fcc6a4f4", 240233],
  "iss_glb.js": ["f227694a9928ca9f9bc74434dff15f1cf3c81a4b", 3123667],
  "joshi_glb.js": ["d4ce5e2de79dd3a3a3e06d41ce1be2c9ac20c8d8", 4538365],
  "kamel_glb.js": ["c06c94f83baee2d8a40af043317f9da4a90ac4cc", 2302739],
  "ladeliste.js": ["2d20d4b83b0bb0f6b9e785d0fd5fa8a99fbbb6c9", 2304],
  "ladung.js": ["b3784b928ffa76aeabbdaff900c39730491977f6", 9750],
  "lama_glb.js": ["7f1e4aa76dfa46bb32c26b77dc127d3dda19380b", 1198524],
  "laterne_glb.js": ["6ee59cf5864fb6645834b171aa42a95570d8d234", 269544],
  "leuchtturm_glb.js": ["a0ae98ea69f46b1d17a78d49e10608011f9f2ee6", 115771],
  "liberty_glb.js": ["3a49e77393a14a1b247a577c1c2f18dfead45a38", 2309716],
  "lunar_glb.js": ["879f0451b758b132219104def6f61a41b108d2f8", 3314008],
  "mars_glb.js": ["aa75639163ac9e3346ddd49202cc3bf3ae63fce3", 275604],
  "marsground_glb.js": ["88c1389cea69a2adfee3cb16371fb1363e532e60", 3309178],
  "meeresschildkroete_glb.js": ["f0399c583e17e85eabedb9898a0fc1ce94235a6f", 2001563],
  "milkyway_glb.js": ["0888983d8192d6032c7a1b74003ea100cf55d5a7", 455351],
  "moewe_glb.js": ["e9f76389388606ab18282b492f89f9e165cb0d34", 2770115],
  "moon_glb.js": ["2e0b42385adde9da98517ba244f809343c4213e0", 289068],
  "moonbase_glb.js": ["53301e3a3bebfad23c569cfd894a90c797626621", 3706456],
  "mustang_glb.js": ["f457b6221336dc0ad664dd6c7996a1a3796c0a06", 4099475],
  "nacht.js": ["3b452448e89060aca740ce0fb51f1af36d5ee465", 4472],
  "orca_glb.js": ["a644d90d4f55b5329374afd22cade8a461508cfd", 660388],
  "pad_glb.js": ["d68009cdac206f09fbd95f8896d660fb9ef936ad", 322406],
  "panda_glb.js": ["db07e631b218bf9edb556b4d2ce5cb15d1a6364b", 528365],
  "parachute_glb.js": ["bbcc2aeb0662d37c051ac1e0fdd64bb98746a516", 705301],
  "passagiere.js": ["72fc5761099a498a9792b33045e405bf848b5e30", 7525],
  "polizei_glb.js": ["0141ba41cf38a57d891f809ea3c820e3562c5340", 424568],
  "porsche_glb.js": ["f82a2c01e22c79faa9d2c7d39cbb1b664d4fa163", 4558950],
  "rakete_snd.js": ["4d8f57c55081974dfdbe9cf9c2a5aa4cd213865b", 59183],
  "ringe.js": ["5c0ad5d3adc138a491ecc9f2811850f959877fde", 4605],
  "robbe_glb.js": ["0a8ca8f0437ae4833747188415c79bc429cc1d5b", 1076241],
  "rochen_glb.js": ["6365590e25506efa69453d5cd5eb980012740d70", 507357],
  "rocket_glb.js": ["263aaeebc0ceec8446ddfed7d0f171023d61575a", 1553225],
  "rover_glb.js": ["e6d6d3b41866ded1ea9ade4cbb2450149e73c664", 2746241],
  "samu_glb.js": ["248008574a8faaabb2e222b8a1b287f99766bb7b", 9444292],
  "schiff_snd.js": ["de1a692e213f8912971fce2614b6d900d92540b2", 1758730],
  "seeloewe_glb.js": ["1f6d007de3d542cf4467b879ed2c8ac97ebdc572", 1616276],
  "segelboot.js": ["2cd2af8113fb6100dc7ee2e39bf34037a78e406d", 35795],
  "segelboot_glb.js": ["71fb77bfba88d4dd6eb0c319d9ac597299f0ae09", 403861],
  "shiba_glb.js": ["1c9a98fa4395c9a0d8880de77fcf2653eea40dca", 1670637],
  "shuttle_glb.js": ["c05425630d7a8179bd1c22feae3a39ae66bd8498", 829319],
  "skate_glb.js": ["dab734c094c7cf8b1a1d532f1506d9841fe5a20e", 133628],
  "sounds.js": ["9a01e0f7bdded51d9199453f059f834d5ce6defb", 654525],
  "spacedrive_glb.js": ["0d0db86d3c5dd1e403e886bdcaea97dc5a8b0be0", 3039014],
  "stadtleben.js": ["26cdb7bbdaac735853df823b81201dcda3d34a76", 24451],
  "stars_glb.js": ["31ece4083c868b492e6e6776fb71ce3445f03da5", 127141],
  "submarine_glb.js": ["0b96c516936c911897a6cb7c5b3ed776ad0d45c4", 5244944],
  "sun_glb.js": ["03e11ec92616f9afaaf5224d9b3929a2b29d7659", 988207],
  "surfboard_glb.js": ["41bf32ae91ebe9523133c9125e631174ba966a3f", 951295],
  "surfen.js": ["bf41066aecdc092a4c578bfad31dfd4546ba6ecc", 64174],
  "three.min.js": ["b14f47c0908bab15e890b468d53bb07db0be3a18", 603445],
  "transall_glb.js": ["efe7587ca7f08a078faf50e31166504e3c443c53", 3948064],
  "xwing_alt_glb.js": ["0064d1f4adba8980cb1f61cc1c33d114ec89bdaa", 2407553],
  "xwing_glb.js": ["6c71dcebcf42f23b5cf0ee74f59e65c972513175", 10296805],
  "zug.js": ["73fffab5dac38380dbeb44de9449f2685d65cdd0", 31295],
  "zug_glb.js": ["debad7b5bc1213a0b6a2e02b6d77c94784589423", 3512390],
  "zug_snd.js": ["97cd373a113b776a02b0639e3c15fdc4ad599145", 705926],
};
// </DATEIEN>

/* Kleinkram ausserhalb der Liste (Manifest, Symbole): je Version neu */
const REST = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
async function blobHash(daten){                      // wie git hash-object: sha1("blob <n>\0" + Inhalt)
  const kopf = new TextEncoder().encode('blob ' + daten.byteLength + '\0'), alles = new Uint8Array(kopf.length + daten.byteLength);
  alles.set(kopf, 0); alles.set(new Uint8Array(daten), kopf.length);
  return hex(await crypto.subtle.digest('SHA-1', alles));
}
// Kopfzeilen fuer die eigene Antwort: ohne Kompression/Laenge (der Inhalt ist schon entpackt)
function kopf(h){ const k = new Headers(h); k.delete('content-encoding'); k.delete('content-length'); return k; }
const schluessel = (name) => new URL('./' + name + '?h=' + DATEIEN[name][0], self.location).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(REST)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const dc = await caches.open(DATEI_CACHE);
    // Alte Versions-Caches (bis v358 lag dort alles unter der Adresse): was unveraendert ist, einmal uebernehmen (Hash geprueft)
    // Nur die eigenen Caches: Das Geheimland und Reise nach Japan liegen unter derselben Adresse (workflow42.github.io) und teilen
    // sich den Speicher – deren Caches bleiben unangetastet.
    for(const k of await caches.keys()){
      if(k === DATEI_CACHE || k === CACHE || !k.startsWith('flugspiel-')) continue;
      if(k.startsWith('flugspiel-v')){
        const alt = await caches.open(k);
        for(const n of Object.keys(DATEIEN)){
          try {
            const key = schluessel(n); if(await dc.match(key)) continue;
            const r = await alt.match(new URL('./' + n, self.location).href); if(!r) continue;
            const buf = await r.arrayBuffer();
            if(buf.byteLength === DATEIEN[n][1] && await blobHash(buf) === DATEIEN[n][0]) await dc.put(key, new Response(buf, { headers: kopf(r.headers) }));
          } catch(e){}
        }
      }
      await caches.delete(k);
    }
    const gueltig = new Set(Object.keys(DATEIEN).map(schluessel));     // nicht mehr gebrauchte Staende weg
    for(const r of await dc.keys()) if(!gueltig.has(r.url)) await dc.delete(r);
    await self.clients.claim();
  })());
});

function melde(cid, name, geladen, gesamt){
  if(!cid) return;
  self.clients.get(cid).then((c) => { if(c) c.postMessage({ fs: 'laden', name, geladen, gesamt }); }).catch(() => {});
}

async function datei(name, cid){
  const [hash, groesse] = DATEIEN[name], key = schluessel(name), dc = await caches.open(DATEI_CACHE);
  const da = await dc.match(key);
  if(da){ melde(cid, name, groesse, groesse); return da; }
  let res;
  try { res = await fetch(new URL('./' + name, self.location).href, { cache: 'no-cache' }); }
  catch(e){ const alt = await dc.match(new URL('./' + name, self.location).href, { ignoreSearch: true }); if(alt) return alt; throw e; }   // offline: irgendein Stand
  if(!res.ok || !res.body) return res;
  // Durchreichen und dabei zaehlen; die Stuecke sammeln und erst mit passendem Hash speichern
  const leser = res.body.getReader(), teile = []; let n = 0, gemeldet = 0;
  const strom = new ReadableStream({
    async pull(ctl){
      const { done, value } = await leser.read();
      if(done){
        ctl.close(); melde(cid, name, groesse, groesse);
        try {
          const buf = new Uint8Array(n); let o = 0; for(const t of teile){ buf.set(t, o); o += t.length; }
          if(await blobHash(buf.buffer) === hash) await dc.put(key, new Response(buf, { headers: kopf(res.headers) }));
        } catch(e){}
        return;
      }
      teile.push(value); n += value.length; ctl.enqueue(value);
      if(n - gemeldet > 262144){ gemeldet = n; melde(cid, name, n, groesse); }
    },
    cancel(){ leser.cancel(); }
  });
  return new Response(strom, { status: res.status, statusText: res.statusText, headers: kopf(res.headers) });
}

// Nachfuellen (die Seite schickt {fs:'fuellen'} nach dem Laden): beim allerersten Besuch steuert der Service Worker die Seite noch nicht,
// die Dateien kamen also am Cache vorbei. Was fehlt, holt er hier nach – mit force-cache zuerst aus dem Browser-Cache, in dem die
// gerade geladenen Dateien noch liegen, sonst aus dem Netz. Eine Datei nach der anderen, nur mit passendem Hash.
let fuelltGerade = null;
function fuellen(){
  if(fuelltGerade) return fuelltGerade;
  fuelltGerade = (async () => {
    const dc = await caches.open(DATEI_CACHE);
    for(const name of Object.keys(DATEIEN)){
      const [hash, groesse] = DATEIEN[name], key = schluessel(name);
      try {
        if(await dc.match(key)) continue;
        const r = await fetch(new URL('./' + name, self.location).href, { cache: 'force-cache' }); if(!r.ok) continue;
        const buf = await r.arrayBuffer();
        if(buf.byteLength === groesse && await blobHash(buf) === hash) await dc.put(key, new Response(buf, { headers: kopf(r.headers) }));
      } catch(e){}
    }
  })().finally(() => { fuelltGerade = null; });
  return fuelltGerade;
}
self.addEventListener('message', (event) => { if(event.data && event.data.fs === 'fuellen') event.waitUntil(fuellen()); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  const name = decodeURIComponent(url.pathname.split('/').pop() || 'Flugspiel.html');
  if(DATEIEN[name] && !url.search){ event.respondWith(datei(name, event.clientId || event.resultingClientId)); return; }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if(res && res.ok && res.type === 'basic'){ const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })).catch(() => caches.match(req))
  );
});
