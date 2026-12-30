/* Tests de Boucle Vidéo, sans rien installer : node tests/run.js
   Vérifie la syntaxe des fichiers JavaScript et la logique (logic.js) avec les mêmes cas que tests.html.
   Sort avec le code 1 si un test échoue (utilisé par GitHub Actions). */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let echecs = 0, total = 0;

function test(nom, fn) {
  total++;
  try { fn(); console.log('✓ ' + nom); }
  catch (e) { echecs++; console.log('✗ ' + nom + ' : ' + e.message); }
}
function eq(obtenu, attendu) {
  const a = JSON.stringify(obtenu), b = JSON.stringify(attendu);
  if (a !== b) throw new Error('attendu ' + b + ', obtenu ' + a);
}

test('syntaxe des fichiers .js', () => {
  for (const f of ['logic.js', 'boucle.js', 'app.js', 'sw.js', 'tests/cas.js'])
    execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
});

// logic.js est un script de navigateur : on l'exécute dans un contexte à part, comme une balise <script>.
const ctx = vm.createContext({ URL });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'logic.js'), 'utf8') + '\nthis.SPEEDS = SPEEDS;', ctx);
for (const nom of ['buildSpeeds', 'clamp', 'stepSpeed', 'loopTarget', 'parseTime', 'formatTime', 'extractId', 'countLabel']) {
  if (typeof ctx[nom] !== 'function') { echecs++; console.log('✗ logic.js : ' + nom + ' manquant'); }
}
Object.assign(global, { SPEEDS: ctx.SPEEDS }, Object.fromEntries(
  ['clamp', 'stepSpeed', 'loopTarget', 'parseTime', 'formatTime', 'extractId', 'countLabel'].map((n) => [n, ctx[n]])));
require('./cas.js')(test, eq);

console.log('\n' + (total - echecs) + '/' + total + ' tests passent');
process.exit(echecs ? 1 : 0);
