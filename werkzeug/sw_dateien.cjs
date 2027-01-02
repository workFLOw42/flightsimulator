// Fuer den pre-commit-Hook (02.01.2027, Live-Befund: "er laedt sich am Tablet zu Tode"): bis v358 loeschte jede neue Version den ganzen
// Offline-Cache, das Tablet lud danach alle ~205 MB neu. Jetzt haelt sw.js jede Datei unter ihrem git-Blob-Hash – neu geladen wird nur,
// was sich geaendert hat. Dieses Skript schreibt aus dem Index-Stand (genau das, was gepusht wird):
//   - ladeliste.js: Groesse jeder Skript-Datei aus Flugspiel.html (fuer den Ladebalken "x von y MB", auch per file://)
//   - sw.js: den Block DATEIEN (Name -> [Blob-Hash, Bytes]) zwischen den Markierungen
// Aufruf aus dem Repo-Wurzelordner in zwei Schritten (das git add macht der Hook selbst – aus Node heraus scheitert es im Drive-Ordner):
//   node werkzeug/sw_dateien.cjs liste  ->  git add ladeliste.js  ->  node werkzeug/sw_dateien.cjs sw
'use strict';
const { execSync } = require('child_process'), fs = require('fs');
// Schreiben: im Google-Drive-Ordner scheitert fs.writeFileSync (ENOENT/EBADF) – ueber eine Temp-Datei und PowerShell Copy-Item, danach gegenlesen
const os = require('os'), path = require('path');
function schreibe(datei, inhalt){
  const tmp = path.join(os.tmpdir(), 'sw_dateien_' + path.basename(datei)); fs.writeFileSync(tmp, inhalt);
  execSync('powershell.exe -NoProfile -Command "Copy-Item -Force -LiteralPath \'' + tmp + '\' -Destination \'' + path.resolve(datei) + '\'"');
  if(fs.readFileSync(datei, 'utf8') !== inhalt) throw new Error('sw_dateien: ' + datei + ' nicht geschrieben');
}
const git = (a, input) => execSync('git ' + a, { encoding: 'utf8', maxBuffer: 1 << 26, input });

const html = git('show :Flugspiel.html');
const skripte = [];
for(const m of html.matchAll(/<script src="([^"?#]+)"/g)) if(!skripte.includes(m[1])) skripte.push(m[1]);

function stand(namen){
  const out = {};
  const zeilen = git('ls-files -s -- ' + namen.map(n => '"' + n + '"').join(' ')).trim().split('\n').filter(Boolean);
  for(const l of zeilen){ const [meta, name] = l.split('\t'); out[name] = [meta.split(' ')[1], 0]; }
  const liste = Object.keys(out);
  const groessen = git('cat-file --batch-check', liste.map(n => out[n][0]).join('\n') + '\n').trim().split('\n');
  liste.forEach((n, i) => { out[n][1] = +groessen[i].split(' ')[2]; });
  for(const n of namen) if(!out[n]) console.warn('sw_dateien: nicht im Index: ' + n);
  return out;
}

// 1) ladeliste.js (ohne sich selbst)
const ohne = skripte.filter(n => n !== 'ladeliste.js'), S = stand(ohne);
const dateien = {}; let gesamt = 0;
for(const n of ohne) if(S[n]){ dateien[n] = S[n][1]; gesamt += S[n][1]; }
const liste = '// automatisch (werkzeug/sw_dateien.cjs, pre-commit): Bytes je Skript fuer den Ladebalken\n' +
  'window.LADELISTE = { gesamt: ' + gesamt + ', dateien: ' + JSON.stringify(dateien) + ' };\n';
const alt = fs.existsSync('ladeliste.js') ? fs.readFileSync('ladeliste.js', 'utf8').replace(/\r\n/g, '\n') : '';
const schritt = process.argv[2];
if(schritt === 'liste'){ if(alt !== liste) schreibe('ladeliste.js', liste); process.exit(0); }
if(schritt !== 'sw'){ console.error('sw_dateien: Schritt liste oder sw'); process.exit(1); }

// 2) sw.js: DATEIEN (Seite + alle Skripte + ladeliste.js)
const A = stand(['Flugspiel.html', ...skripte.includes('ladeliste.js') ? skripte : ['ladeliste.js', ...skripte]]);
const zeilen = Object.keys(A).sort().map(n => '  ' + JSON.stringify(n) + ': [' + JSON.stringify(A[n][0]) + ', ' + A[n][1] + '],');
let sw = fs.readFileSync('sw.js', 'utf8');
const crlf = sw.includes('\r\n'); sw = sw.replace(/\r\n/g, '\n');
const a = sw.indexOf('// <DATEIEN>\n'), b = sw.indexOf('// </DATEIEN>');
if(a < 0 || b < a) throw new Error('sw.js: Markierungen // <DATEIEN> ... // </DATEIEN> fehlen');
sw = sw.slice(0, a) + '// <DATEIEN>\nconst DATEIEN = {\n' + zeilen.join('\n') + '\n};\n' + sw.slice(b);
if(crlf) sw = sw.replace(/\n/g, '\r\n');
schreibe('sw.js', sw);
console.log('sw_dateien: ' + Object.keys(A).length + ' Dateien, Skripte zusammen ' + (gesamt / 1048576).toFixed(0) + ' MB');
