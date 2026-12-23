'use strict';
/* Prepare windows/app/index.html : copie l'application du depot et y ajoute desktop-shim.js */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const SKIP = ['node_modules', '.git', '.github', 'apk', 'windows'];
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.html$/i.test(e.name)) out.push(p);
  }
  return out;
}
let src = path.join(root, 'index.html');
if (!fs.existsSync(src)) {
  const found = walk(root, []);
  if (!found.length) { console.error('ERREUR : aucun fichier .html dans le depot. Deposez votre application (le fichier .html) dans le depot.'); process.exit(1); }
  src = found.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0];
}
let s = fs.readFileSync(src, 'utf8');
const shim = fs.readFileSync(path.join(__dirname, 'desktop-shim.js'), 'utf8');
const i = Math.max(s.lastIndexOf('</body>'), s.lastIndexOf('</BODY>'));
if (i < 0) { console.error('ERREUR : balise </body> introuvable'); process.exit(1); }
s = s.slice(0, i) + '<script>\n' + shim + '\n</script>\n' + s.slice(i);
fs.mkdirSync(path.join(__dirname, 'app'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'app', 'index.html'), s);
console.log('Application utilisee :', path.relative(root, src));
