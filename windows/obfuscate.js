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
const SCRIPT_RE = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;

function obfCode(code) {
  return JSO.obfuscate(code, OPTIONS).getObfuscatedCode().replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
}

// Brouille les <script> integres d'une chaine HTML
function obfHtml(h, label) {
  return h.replace(SCRIPT_RE, (all, attrs, code) => {
    attrs = attrs || '';
    const isJs = !/\btype\s*=/.test(attrs) || /\btype\s*=\s*["']?(text\/javascript|module|application\/javascript)/i.test(attrs);
    if (/\bsrc\s*=/.test(attrs) || !isJs || !code.trim()) { skipped++; return all; }
    try {
      const t0 = Date.now();
      let src = code;
      // Atlas : les modules sont stockes en base64 (var DATA={nom:"..."}) : on brouille aussi leur code
      src = src.replace(/var DATA=\{([^}]*)\};/, (m0, body) => {
        let n = 0;
        const nb = body.replace(/(\w+):"([A-Za-z0-9+\/=]+)"/g, (m1, k, v) => {
          try {
            const dec = Buffer.from(v, 'base64').toString('utf8');
            const enc = Buffer.from(obfHtml(dec, k), 'utf8').toString('base64');
            n++;
            return k + ':"' + enc + '"';
          } catch (e) { console.log('AVERTISSEMENT : module ' + k + ' laisse tel quel (' + e.message + ')'); return m1; }
        });
        console.log('Modules integres brouilles : ' + n);
        return 'var DATA={' + nb + '};';
      });
      const r = obfCode(src);
      before += code.length; after += r.length; done++;
      console.log('Bloc brouille' + (label ? ' [' + label + ']' : '') + ' : ' + code.length + ' -> ' + r.length + ' octets en ' + (Date.now() - t0) + ' ms');
      return '<script' + attrs + '>' + r + '</script>';
    } catch (e) {
      console.log('AVERTISSEMENT : bloc laisse tel quel (' + e.message + ')'); skipped++; return all;
    }
  });
}

const out = obfHtml(html, '');
fs.writeFileSync(file, out, 'utf8');
console.log('Brouillage termine : ' + done + ' bloc(s) brouille(s), ' + skipped + ' ignore(s).');
