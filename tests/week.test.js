/* Checks for "A Week in Fez" (Tuesday: School · Wednesday: Café): data, voices, answers, game rules. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
const F = require('../js/week-data.js');
const SC = F.SCHOOL, CF = F.CAFE;
// every character speaking has a voice profile, every line has a fallback clip
for (const [id, [who, text]] of Object.entries(F.LINES)) { ok(F.CHARACTERS[who], 'speaker of ' + id + ' exists'); ok(text && text.length > 2, 'text of ' + id); ok(fs.existsSync(path.join(ROOT, 'audio/voice', id + '.mp3')), 'clip for ' + id); }
for (const id of ['brahim', 'yassine', 'salma', 'anas', 'larbi', 'thami', 'allal', 'moha', 'jilali', 'kamal', 'tv']) { const c = F.CHARACTERS[id]; ok(c && c.voice && c.voice.prefer.length >= 4, 'voice list for ' + id); ok(c && c.flite, 'fallback voice for ' + id); }
ok(F.CHARACTERS.salma.voice.female === true, 'Salma has a female voice');
// school data
SC.dictation.concat(SC.sentences).forEach(id => ok(F.LINES[id], 'line ' + id));
const toks = F.homeworkTokens(SC.homework), mist = toks.filter(t => t.fix);
ok(mist.length === 6, 'six homework mistakes');
mist.forEach(t => { ok(t.opts.includes(t.fix), 'fix offered for ' + t.w); ok(new Set(t.opts).size === t.opts.length, 'no duplicate options for ' + t.w); ok(!t.opts.includes(t.w), 'the wrong word is not an option for ' + t.w); });
ok(toks.map(t => t.fix || t.w).join(' ').includes('He doesn’t like fish'), 'corrected homework reads well');
SC.quiz.forEach(q => { ok(q.a >= 0 && q.a < q.o.length, 'quiz answer in range: ' + q.q); ok(new Set(q.o).size === q.o.length, 'quiz options unique: ' + q.q); });
ok(SC.quiz.length >= SC.quizCount, 'enough quiz questions');
SC.noticeQ.forEach(q => ok(q.type === 'num' ? SC.notice.includes(String(q.a)) : q.a < q.o.length, 'notice answer valid: ' + q.q));
ok(/7:00/.test(SC.notice) && /120/.test(SC.notice) && /before Friday/i.test(SC.notice), 'notice contains the answers');
// the late note rules
const note = 'Dear Ustad Brahim, I am sorry that I am late. I missed the bus because I woke up late this morning.';
ok(SC.note.sorry.test(note) && SC.note.because.test(note) && SC.note.past.test(note), 'a good late note passes the content rules');
ok(!SC.note.because.test('I am sorry I am late.'), 'a note without “because” is caught');
// café data
const total = CF.orders.length * CF.orderPay + CF.changePay + CF.footballPay + CF.rondaPay + CF.letterPay + CF.proverbPay;
ok(total >= CF.goal + 5, 'the jobs can pay for the trip (' + total + ' dh ≥ ' + CF.goal + ')');
ok(total - CF.letterPay < CF.goal + 15, 'you need most of the jobs to reach the goal');
CF.orders.forEach(o => { ok(F.LINES[o.line], 'order line ' + o.line); Object.keys(o.tray).forEach(k => ok(CF.menu[k], 'menu item ' + k)); });
ok(JSON.stringify(CF.change.map(F.changeDue)) === '[5,31,56,0]', 'change due: 5, 31, 56, 0');
CF.change.forEach((c, i) => ok(JSON.stringify(c.items) === JSON.stringify(CF.orders[i].tray), 'till matches order ' + (i + 1)));
CF.football.forEach(f => ok(f.type === 'score' ? f.a.test('1-1') && f.a.test('one all') && !f.a.test('2-1') : f.a < f.o.length, 'football question: ' + f.q));
ok(/1-0|one, Wydad nil/.test(F.LINES.tv_2[1]) || /Raja one/.test(F.LINES.tv_2[1]), 'commentary gives the first goal');
CF.proverbs.forEach(p => ok(F.LINES[p.line], 'proverb line ' + p.line));
const letter = 'Dear Karim, I am fine, but my knee hurts when it rains. The café is the same as always. When will you bring the baby to Fez? Love, your father.';
CF.letter.checks.forEach(c => ok(c[0].test(letter), 'a good letter passes: ' + c[1]));
ok(!CF.letter.checks[4][0].test('the cafeteria'), '“cafeteria” is not “café”');
// the writing checker accepts the new words
require('../js/data/words.js'); const WR = require('../js/writing-checker.js');
ok(!WR.check(letter).issues.filter(x => !x.unsure).length, 'checker: the model letter has no errors');
ok(!WR.check(note).issues.filter(x => !x.unsure).length, 'checker: the model late note has no errors');
ok(WR.check('Yesterday I goed to school.').issues.length > 0, 'checker still finds mistakes');
// game rules from week.js (run in a tiny fake browser)
const ctx = { console, setTimeout, performance: { now: () => 0 }, localStorage: { getItem: () => null, setItem() {} }, document: { querySelector: () => null, querySelectorAll: () => [] } };
ctx.window = ctx; ctx.FEZ = F; ctx.World = {}; ctx.Sound = {}; ctx.MFWriting = WR; ctx.Order = require('../js/order.js'); vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/week.js'), 'utf8'), ctx);
const WK = ctx.WEEK;
const J = (s, a, b) => WK.judgeCompare(s, a, b);
ok(J('My seven is higher than your four.', 7, 4) === 'ok', 'ronda: correct comparative');
ok(J('My 7 is bigger than your 4', 7, 4) === 'ok', 'ronda: digits are fine');
ok(J('Your four is lower than my seven.', 7, 4) === 'ok', 'ronda: his card as the subject');
ok(J('My seven is lower than your four.', 7, 4) === 'false', 'ronda: a false sentence is caught');
ok(J('seven four', 7, 4) === 'form', 'ronda: no comparative');
ok(J('My king is higher than your jack.', 12, 10) === 'ok', 'ronda: king vs jack');
ok(J('Your horse is higher than my two.', 2, 11) === 'ok', 'ronda: horse');
ok(J('My five is the same as your five.', 5, 5) === 'ok', 'ronda: equal cards');
ok(J('My six is higher than your three.', 7, 4) === 'cards', 'ronda: wrong cards named');
ok(WK.judgeSuper('The king is the highest card.', 12) === 'ok' && WK.judgeSuper('The king is high.', 12) === 'form' && WK.judgeSuper('The seven is the highest.', 12) === 'false', 'ronda: superlatives');
const d = WK.wordDiff('My neighbour’s cat is always hungry.', "my nieghbour's cat is allways hungry");
ok(d.total === 6 && d.right === 4, 'dictation: two misspelled words found');
ok(WK.wordDiff('Could you open the window, please?', 'could you open the window please').right === 6, 'dictation: punctuation and capitals ignored');
ok(WK.wordDiff('The school is next to the souk.', 'The school is next the souk').right === 6, 'dictation: a missing word costs one');
// page wiring
const city = fs.readFileSync(path.join(ROOT, 'city.html'), 'utf8');
ok(city.indexOf('week-data.js') > city.indexOf('story.js') && city.indexOf('week.js"') > city.indexOf('game.js'), 'city.html loads the week scripts in order');
ok(/id="days"/.test(city) && /id="clueBtn"/.test(city), 'day picker and clue button');
ok(/week-data\.js/.test(fs.readFileSync(path.join(ROOT, 'studio.html'), 'utf8')), 'Voice Studio lists the new lines');
console.log(pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
