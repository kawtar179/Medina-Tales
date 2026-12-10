/* Checks for the Darija word list: every word is found, spoken with its spelling, names keep their capital. */
const D = require('../js/darija.js'), F = require('../js/week-data2.js'), fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
console.log('Darija words');
ok(D.spoken('Sbah lkhir, Amine!') === 'Sbahe khir, Amine!', 'two-word expression (team spelling)');
ok(D.spoken('Salam alikoum!').startsWith('Salaam alaykoom') && D.spoken('Salam alaykum').startsWith('Salaam alaykoom'), 'both spellings of the greeting');
ok(D.spoken('He said the souk was full.') === 'He said the sook was full.', 'English “said” is not the name Saïd');
ok(D.spoken('Khalti Mimouna!') === 'Khaltee Meemoona!', 'names');
ok(D.spoken('Yallah, habibti!') === 'Yalla, habeebtee!', 'yallah + habibti');
ok(new Set(D.WORDS.map(w => w.id)).size === D.WORDS.length, 'unique ids');
D.WORDS.forEach(w => ok(w.say && w.mean && w.forms.length, 'complete: ' + w.id));
const used = new Set(); Object.values(F.LINES).forEach(([, t]) => D.ids(t.replace(/\{hb\}/g, 'habibi habibti')).forEach(i => used.add(i)));
D.WORDS.forEach(w => ok(used.has(w.id), 'used in a line: ' + w.id));
const gen = fs.readFileSync(path.join(__dirname, '..', 'tools/generate-voices.js'), 'utf8'), v = fs.readFileSync(path.join(__dirname, '..', 'js/voice.js'), 'utf8'), st = fs.readFileSync(path.join(__dirname, '..', 'studio.html'), 'utf8');
ok(/DJ\.spoken\(/.test(gen), 'backup recordings use the spellings');
ok(/wordClips\(line\.text\)/.test(v) && /DJ\.parts\(sent\)/.test(v), 'browser voices use the spellings and word recordings');
ok(!/id="darija"/.test(st) && !/fez-pron/.test(fs.readFileSync(path.join(__dirname, '..', 'js/darija.js'), 'utf8')), 'the spelling tool is gone: spellings live in js/darija.js');
console.log('\n' + pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
