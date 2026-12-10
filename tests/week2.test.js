/* Checks for Thursday (Dar Chouafa), Friday (the hammam) and Saturday (the roof and the bus). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
const F = require('../js/week-data2.js'), CH = F.CHOUAFA, HM = F.HAMMAM, FI = F.FINALE;
require('../js/data/words.js'); const WR = require('../js/writing-checker.js');
for (const [id, [who, text]] of Object.entries(F.LINES)) { ok(F.CHARACTERS[who], 'speaker of ' + id); ok(text && text.length > 2, 'text ' + id); ok(fs.existsSync(path.join(ROOT, 'audio/voice', id + '.mp3')), 'clip for ' + id); }
['fatna', 'mimouna', 'said', 'bouchaib', 'hadda'].forEach(id => ok(F.CHARACTERS[id].voice.prefer.length >= 4, 'voices for ' + id));
ok(F.CHARACTERS.mimouna.voice.female && F.CHARACTERS.hadda.voice.female && !F.CHARACTERS.bouchaib.voice.female, 'voice genders');
// Thursday
CH.future.concat(CH.conditionals, CH.trick).forEach(q => { ok(q.a >= 0 && q.a < q.o.length, 'answer in range: ' + q.q); ok(new Set(q.o).size === q.o.length, 'unique options: ' + q.q); });
const goodQ = [['Where is the bracelet?', "Where's my mother's bracelet?"], ['Who took the bracelet?', "Who took my mother's bracelet?", 'Who has taken it?'], ['When did the bracelet disappear?', 'When did it go missing?', 'When was it stolen?'], ['Is the thief a person?', 'Is it a person?']];
const badQ = [['Where the bracelet is?', 'Where is the bracelet', 'The bracelet is where?'], ['Who took the bracelet', 'Who the bracelet took?'], ['When it disappeared?', 'When did the bracelet disappeared'], ['The thief is a person?', 'Is the thief a person']];
CH.mirror.forEach((m, i) => { goodQ[i].forEach(q => ok(m.ok.test(q), 'mirror accepts: ' + q)); badQ[i].forEach(q => ok(!m.ok.test(q), 'mirror refuses: ' + q)); ok(F.LINES[m.answer], 'mirror answer line ' + m.answer); });
ok(CH.prophecy.filter(p => p[1] === 'fact').length === 3 && CH.prophecy.every(p => /^(fact|guess)$/.test(p[1])), 'prophecy: 3 facts, 3 guesses');
const how = 'I knew because Hajj Thami told me about his glasses at the café. I also saw a shoe under the curtain.';
ok(CH.how.because.test(how) && new Set(how.match(CH.how.keys).map(x => x.toLowerCase())).size >= 2, 'a good explanation passes');
ok(!WR.check(how).issues.filter(x => !x.unsure).length, 'checker: model explanation is clean');
// Friday
ok(HM.steps.length === 5 && HM.stepsF.length === 5 && HM.stepsF.join(' ').includes('kessala') && HM.steps.join(' ').includes('kessal '), 'hammam steps for boys and girls');
HM.steps.concat(HM.stepsF).forEach(s => ok(!WR.check(s).issues.filter(x => !x.unsure).length, 'step sentence is clean: ' + s));
const req = ['Could you pass me the bucket, please?', 'Could you scrub my back, please?', 'Can you give me more black soap, please?', 'Would you mind closing the door?'];
HM.requests.forEach((q, i) => { ok(q.key.test(req[i]) && HM.polite.test(req[i]) && !HM.rude.test(req[i]), 'polite request accepted: ' + req[i]); ['m', 'f'].forEach(g => { ok(F.CHARACTERS[q.who[g]], 'request target ' + q.who[g]); ok(F.LINES[q.yes[g]], 'answer line ' + q.yes[g]); }); });
ok(HM.rude.test('Give me the bucket') && !HM.polite.test('Give me the bucket'), 'rude request detected');
HM.rooms.concat(HM.gossipQ).forEach(q => ok(q.a < q.o.length, 'answer: ' + q.q));
HM.pairs.forEach(([w, o]) => { ok(o.includes(w), 'pair has the word ' + w); ['_m', '_f'].forEach(s => ok(new RegExp('\\b' + w + '\\b', 'i').test(F.LINES['mp_' + w + s][1]), 'pair line says ' + w + s)); });
['g1', 'g2', 'g3', 'g4'].forEach(g => ['_m', '_f'].forEach(s => ok(F.LINES[g + s], 'gossip ' + g + s)));
ok(/water tank/.test(F.LINES.g3_m[1]) && /water tank/.test(F.LINES.g3_f[1]) && /midnight/.test(F.LINES.g1_f[1]), 'gossip contains the answers');
['m_sa_found', 'br_sa_bus', 'y_sa_cat'].forEach(id => ok(F.LINES[id], 'Saturday line ' + id));
// Saturday
ok(FI.suspects.some(s => s.id === FI.culprit) && FI.suspects.filter(s => s.id !== FI.culprit).every(s => s.why), 'suspects have explanations');
const ex = 'I think Bechir took it because he loves shiny things. He stole Hajj Thami’s glasses, and he hides things behind our water tank.';
ok(FI.explain.culprit.test(ex) && FI.explain.because.test(ex) && new Set(ex.match(FI.explain.keys).map(x => x.toLowerCase())).size >= 2, 'a good deduction passes');
const story = 'First, on Tuesday, Yassine saw a cat on our roof. Then Hajj Thami told me that the cat stole his glasses. After that, Lalla Mimouna said that cats love high places. Finally, at the hammam, we heard about the water tank, and we found the bracelet.';
ok(new Set(story.match(FI.story.seq).map(x => x.toLowerCase())).size >= 2 && FI.story.bracelet.test(story) && story.split(/\s+/).length >= FI.story.minWords, 'a good story passes');
ok(!WR.check(story).issues.filter(x => !x.unsure).length, 'checker: model story is clean');
ok(F.WEEK.days.length === 6 && !F.WEEK.days.some(d => d.locked), 'six playable days');
['yassine', 'thami', 'mimouna', 'hammam'].forEach(c => ok(F.WEEK.clues[c], 'clue ' + c));
// wiring
const city = fs.readFileSync(path.join(ROOT, 'city.html'), 'utf8');
ok(city.indexOf('week-data2.js') > city.indexOf('week-data.js') && city.indexOf('week2.js"') > city.indexOf('week.js"'), 'city.html loads part 2 in order');
const world = fs.readFileSync(path.join(ROOT, 'js/world.js'), 'utf8');
['buildChouafa', 'buildHammam', 'buildRoof', 'buildBus', 'W.setMood', 'W.chFX', 'W.chReveal'].forEach(k => ok(world.includes(k), 'world has ' + k));
console.log(pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
