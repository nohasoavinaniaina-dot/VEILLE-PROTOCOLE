// Brouille le code JavaScript integre dans un fichier HTML (execute au moment de la construction).
// Usage : node obfuscate.js chemin/vers/index.html
// En cas de probleme, le fichier d'origine est conserve (la construction ne s'arrete pas).
const fs = require('fs');
let JSO;
try { JSO = require('javascript-obfuscator'); } catch (e) {
  console.log('AVERTISSEMENT : javascript-obfuscator absent, code non brouille.'); process.exit(0);
}
const file = process.argv[2];
if (!file) { console.log('Usage : node obfuscate.js index.html'); process.exit(1); }
const html = fs.readFileSync(file, 'utf8');
const OPTIONS = {
  compact: true,
  target: 'browser',
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,            // indispensable : les onclick="..." du HTML appellent des fonctions globales
  renameProperties: false,
  stringArray: true,
  stringArrayThreshold: 0.75,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  selfDefending: false,
  debugProtection: false,
  disableConsoleOutput: false,
  numbersToExpressions: false,
  simplify: true,
  splitStrings: false,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
  sourceMap: false
};
let done = 0, skipped = 0, before = 0, after = 0;
const out = html.replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi, (all, attrs, code) => {
  attrs = attrs || '';
  const isJs = !/\btype\s*=/.test(attrs) || /\btype\s*=\s*["']?(text\/javascript|module|application\/javascript)/i.test(attrs);
  if (/\bsrc\s*=/.test(attrs) || !isJs || !code.trim()) { skipped++; return all; }
  try {
    const t0 = Date.now();
    const r = JSO.obfuscate(code, OPTIONS).getObfuscatedCode().replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
    before += code.length; after += r.length; done++;
    console.log('Bloc brouille : ' + code.length + ' -> ' + r.length + ' octets en ' + (Date.now() - t0) + ' ms');
    return '<script' + attrs + '>' + r + '</script>';
  } catch (e) {
    console.log('AVERTISSEMENT : bloc laisse tel quel (' + e.message + ')'); skipped++; return all;
  }
});
fs.writeFileSync(file, out, 'utf8');
console.log('Brouillage termine : ' + done + ' bloc(s) brouille(s), ' + skipped + ' ignore(s).');
