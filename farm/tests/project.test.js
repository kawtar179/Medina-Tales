/* Checks the project for missing files, broken references and JavaScript syntax errors. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
console.log('Project files');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).filter(r => !/^(https?:|data:)/.test(r));
ok(refs.length >= 9, 'index.html references the scripts and stylesheet');
refs.forEach(r => ok(fs.existsSync(path.join(ROOT, r)), 'file exists: ' + r));
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
ok(new Set(ids).size === ids.length, 'no duplicate element ids in index.html');
const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/world3d.js'), 'utf8');
const used = [...new Set([...app.matchAll(/\$\('#([A-Za-z0-9_-]+)'\)/g)].map(m => m[1]))];
const dyn = ['dgo', 'wt', 'wb', 'wr', 'wclear', 'wcount', 'wcopy', 'again', 'nx', 'lp', 'leq', 'lstate', 'lsrc', 'lslow', 'lstop', 'lshow', 'ltrans', 'ldict', 'lcheck', 'lsnd', 'more', 'rlisten', 'mt'];
used.filter(i => !dyn.includes(i)).forEach(i => ok(ids.includes(i), 'element #' + i + ' used by the code exists in index.html'));
console.log('JavaScript syntax');
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (['node_modules', 'backup-original'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]); }
walk(ROOT).filter(f => f.endsWith('.js')).forEach(f => { try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); ok(true); } catch (e) { ok(false, 'syntax error in ' + path.relative(ROOT, f) + ': ' + e.message); } });
console.log('No secrets');
walk(ROOT).filter(f => /\.(js|html|json|md|txt|css)$/.test(f) && !f.includes('backup-original') && !f.endsWith('words.js') && !f.endsWith('three.min.js')).forEach(f => {
  const t = fs.readFileSync(f, 'utf8'); ok(!/(api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i.test(t) && !/sk-[A-Za-z0-9]{20,}/.test(t), 'no API key or token in ' + path.relative(ROOT, f));
});
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
