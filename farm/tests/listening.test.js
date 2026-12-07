/* Checks that every listening exercise is complete and that its audio file exists. */
const fs = require('fs'), path = require('path');
const C = require('../js/data/content.js');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
console.log('Listening Coop content');
const ids = new Set();
for (const it of C.LISTENING) {
  ok(!ids.has(it.id), 'unique id ' + it.id); ids.add(it.id);
  ok(['pick', 'dictation', 'question'].includes(it.type), it.id + ' has a known type');
  ok(typeof it.say === 'string' && it.say.trim().length > 1, it.id + ' has text to say');
  if (it.type === 'pick') ok(it.options.includes(it.say), it.id + ': the right sentence is one of the options');
  if (it.type === 'question') ok(it.options.includes(it.answer) && it.q, it.id + ': has a question and the answer is an option');
  if (it.options) ok(new Set(it.options).size === it.options.length, it.id + ': options are all different');
  const f = path.join(__dirname, '..', 'audio', 'listening', it.id + '.mp3');
  ok(fs.existsSync(f) && fs.statSync(f).size > 2000, it.id + ': audio file exists (' + path.relative(process.cwd(), f) + ')');
  if (fs.existsSync(f)) { const b = fs.readFileSync(f); ok((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), it.id + ': audio file is a real MP3'); }
}
['pick', 'dictation', 'question'].forEach(t => ok(C.LISTENING.filter(x => x.type === t).length >= 2, 'at least 2 "' + t + '" exercises (a session uses 2 of each)'));
console.log('Story Cottage content');
for (const s of C.READING) for (const [q, o, a] of s.qs) ok(o.includes(a), s.id + ': answer is an option for "' + q + '"');
console.log('Grammar & vocabulary content');
for (const g of C.GRAMMAR) ok(g[2].includes(g[3]), 'grammar answer is an option: ' + g[1]);
ok(C.VOCAB.length >= 3, 'enough vocabulary words');
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
