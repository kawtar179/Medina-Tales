/* Run with: npm test  — checks the order parser, the story data, the audio files and the writing checker. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const F = require('../js/story.js'), O = require('../js/order.js'); global.Order = O; const B = require('../js/bargain.js');
require('../js/data/words.js'); const WR = require('../js/writing-checker.js');
let pass = 0, fail = 0; const ok = (c, l, x) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l + (x ? '\n      ' + x : '')); } };
const items = (t, s) => JSON.stringify(O.parseOrder(t, s, F.SHOPS).items.map(i => i.key + ':' + i.qty).sort());

console.log('Order parser');
[['hamid', 'Two kilos of tomatoes, one kilo of potatoes and a bunch of parsley, please.', ['parsley:1', 'potatoes:1', 'tomatoes:2']],
 ['hamid', '2 kg tomatos and parsly', ['parsley:1', 'tomatoes:2']], ['hamid', 'I would like 2kg tomatoes', ['tomatoes:2']], ['hamid', 'half a kilo of onions', ['onions:0.5']],
 ['hamid', 'tomatoes, potatoes', ['potatoes:1', 'tomatoes:1']], ['hamid', 'coriander please', ['coriander:1']], ['driss', 'Two kilos of tomatoes and one kilo of potatoes, please.', ['potatoes:1', 'tomatoes:2']], ['zineb', 'Hello! I need six eggs and one bottle of olive oil, please.', ['eggs:6', 'oliveoil:1']],
 ['zineb', 'a dozen eggs', ['eggs:12']], ['zineb', 'sunflower oil', ['sunfloweroil:1']], ['hamza', 'four loaves of bread', ['bread:4']], ['hamza', '4 loaves', ['bread:4']], ['hamza', 'I want 4 breads', ['bread:4']],
 ['hamza', 'a loaf of bread and 2 cookies', ['bread:1', 'cookies:2']]].forEach(([s, t, exp]) => ok(items(t, s) === JSON.stringify(exp.sort()), 'parse "' + t + '"', 'got ' + items(t, s)));
ok(O.parseOrder('6 eggs and a bottle of oil', 'zineb', F.SHOPS).ambiguousOil, '"oil" alone is ambiguous at Lalla Zineb');
ok(O.parseOrder('six eggs', 'hamid', F.SHOPS).elsewhere[0].shop === 'zineb', 'Ba Hamid knows eggs are sold elsewhere');
ok(O.parseOrder('some bananas', 'hamid', F.SHOPS).unknown.length === 1, 'unknown things are noticed');
['No, that’s all', "that's all, thank you", 'nothing else', 'no thanks'].forEach(t => ok(O.parseOrder(t, 'hamid', F.SHOPS).done, 'finishing phrase: ' + t));
[['24', 24], ['twenty-four dirhams', 24], ['fifty seven', 57], ['57 dh', 57], ['a hundred', 100], ['one hundred', 100], ['forty-five', 45], ['8', 8]].forEach(([t, n]) => ok(O.parseAmount(t) === n, 'amount "' + t + '" = ' + n, 'got ' + O.parseAmount(t)));
ok(O.describe('bread', 4, F.SHOPS) === '4 loaves of bread' && O.describe('parsley', 1, F.SHOPS) === 'a bunch of parsley' && O.describe('eggs', 6, F.SHOPS) === '6 eggs', 'items are described in correct English');

console.log('Story data & audio');
Object.entries(F.LINES).forEach(([id, [who, text]]) => { ok(F.CHARACTERS[who], 'line ' + id + ' has a known speaker'); ok(text.trim().length > 1, 'line ' + id + ' has text'); const f = path.join(ROOT, 'audio/voice', id + '.mp3'); ok(fs.existsSync(f) && fs.statSync(f).size > 500, 'audio exists: ' + id + '.mp3'); });
['hamid', 'zineb', 'hamza', 'driss'].forEach(s => { for (let n = 1; n <= 150; n++) ok(fs.existsSync(path.join(ROOT, 'audio/voice', `n_${s}_${n}.mp3`)), `price audio ${s} ${n}`); });
F.MISSION1.list.forEach(r => ok(Object.values(F.SHOPS).some(s => s.items[r.item]), 'mission item is sold somewhere: ' + r.item));
const sticker = F.MISSION1.list.reduce((a, r) => a + r.qty * Object.values(F.SHOPS).find(s => s.items[r.item]).items[r.item].price, 0);
const best = F.MISSION1.list.reduce((a, r) => a + Math.min(...Object.values(F.SHOPS).filter(s => s.items[r.item]).map(s => Math.ceil(r.qty * s.items[r.item].price * (s.bargain ? s.bargain.floor : 1)))), 0);
ok(sticker > F.MISSION1.money, 'paying the first prices is NOT enough (' + sticker + ' > ' + F.MISSION1.money + ')');
ok(best <= F.MISSION1.money, 'good bargaining makes it possible without side quests (' + best + ' ≤ ' + F.MISSION1.money + ')');
Object.keys(F.QUESTS).forEach(q => ok(F.QUESTS[q].reward > 0, 'quest ' + q + ' pays a reward'));
ok(F.DIRECTIONS.every(d => d.options[d.a]), 'every direction step has a right answer');
ok(F.MISSION1.hammam.options[F.MISSION1.hammam.a].includes('three') && F.LINES.a_message[1].includes('three o’clock in the afternoon'), 'neighbour message and question agree');

console.log('Bargaining');
const W0 = F.BARGAIN_WORDS, mk = (shop, ask, ctx) => B.create(shop, ask, F.SHOPS[shop].bargain, ctx || {});
{ const s1 = mk('hamid', 28); const r1 = B.offer(s1, '20', W0); ok(r1.ev === 'number', 'a bare number annoys the seller'); }
{ const s1 = mk('hamid', 28); const r1 = B.offer(s1, 'Could you do 22 dirhams, please?', W0); ok(r1.ev === 'accept' || r1.ev === 'counter', 'a polite full-sentence offer works'); }
{ const s1 = mk('hamid', 28); B.offer(s1, 'You are a thief!! Give me for 10', W0); ok(s1.mood < 40, 'rudeness makes the seller angry'); }
{ const s1 = mk('hamid', 28); const r1 = B.offer(s1, 'I can pay 40 dirhams please', W0); ok(r1.ev === 'more_than', 'offering more than the price means you did not listen'); }
{ const s1 = mk('hamid', 28, { knowsCompetitor: true }); B.offer(s1, 'Moulay Driss sells them for 7 dirhams a kilo. Could you do 20, please?', W0); ok(s1.current < 28, 'a real competitor price lowers the price'); }
{ const s1 = mk('hamid', 28, { knowsCompetitor: false }); const r1 = B.offer(s1, 'Moulay Driss is cheaper. 20 please?', W0); ok(r1.tags.includes('bluff'), 'a bluff is noticed when you have not seen the competitor'); }
{ const s1 = mk('zineb', 62); B.offer(s1, 'I am Khadija’s son. Could you do 45, please?', W0); ok(s1.current <= 59, 'mentioning your mother helps'); }
{ const s1 = mk('hamid', 28); B.offer(s1, 'Could you do 21 dirhams, please?', W0); const w = B.walkAway(s1); ok(w.ev === 'callback' && w.price === s1.floor, 'walking away makes a friendly seller call you back with the lowest price'); }
{ let worst = 99; for (let k = 0; k < 30; k++) { const s1 = mk('zineb', 62); let r; for (let i = 0; i < 8 && (!r || r.ev !== 'accept'); i++) r = B.offer(s1, 'Could you do ' + (40 + i) + ' dirhams, please?', W0); if (r.ev === 'accept') worst = Math.min(worst, r.price); } ok(worst >= Math.ceil(62 * .8), 'a seller never goes below the hidden lowest price'); }
{ const s1 = mk('driss', 20); B.offer(s1, 'Could you do 15 please?', W0); B.offer(s1, '17 please', W0); ok(s1.current >= 18, 'grumpy Moulay Driss barely moves'); }

console.log('Writing checker (message to Dad)');
[['Hi Baba! I bought tomatoes, potatoes, parsley, eggs and bread. Can you come home for lunch at one o’clock?', 0], ['Hello Dad, I bought eggs, olive oil and four loaves of bread. Please come home at 1 for lunch.', 0],
 ['hi baba i buyed tomatos', -1], ['I payed 20 dirhams.', -1]].forEach(([t, n]) => { const r = WR.check(t).issues.filter(x => !x.unsure); ok(n === 0 ? r.length === 0 : r.length > 0, (n === 0 ? 'correct: ' : 'mistakes found: ') + t, r.map(x => x.title).join(', ')); });
ok(WR.check('I buyed bread.').corrected === 'I bought bread.', 'irregular past: buyed → bought');

console.log('Project files');
const html = fs.readFileSync(path.join(ROOT, 'city.html'), 'utf8');
[...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]).forEach(r => ok(fs.existsSync(path.join(ROOT, r)), 'file exists: ' + r));
fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).forEach(f => { try { new vm.Script(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')); ok(true); } catch (e) { ok(false, 'syntax error in js/' + f + ': ' + e.message); } });
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
