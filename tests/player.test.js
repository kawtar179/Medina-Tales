/* Checks for the player: just a name (no password, no teacher area), habibi = boy, habibti = girl. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0; const ok = (c, l) => { if (c) pass++; else { fail++; console.log('  ✗ ' + l); } };
const F = require('../js/week-data2.js');
console.log('Name only — no password, no teacher area');
for (const f of ['index.html', 'farm/index.html', 'city.html', 'js/profile.js', 'farm/js/app.js', 'js/game.js', 'js/week.js']) {
  const s = read(f);
  ok(!/type="password"|id="pw"|\$\('#pw'\)/.test(s), 'no password field in ' + f);
  ok(!/data-r(ole)?="teacher"|id="teacher"|paintT|Teacher dashboard|role === 'teacher'/.test(s), 'no teacher area in ' + f);
}
ok(/What should we call you\?/.test(read('index.html')) && /What should we call you\?/.test(read('farm/index.html')), 'both places ask for the name');
ok(/data-g="f">habibti/.test(read('index.html')) && /data-g="f">habibti/.test(read('farm/index.html')) && /data-g="f">habibti/.test(read('city.html')), 'habibti choice everywhere');
console.log('Personal dialogues');
const named = Object.entries(F.LINES).filter(([, [, t]]) => /\{name\}/.test(t)), hb = Object.entries(F.LINES).filter(([, [, t]]) => /\{hb\}/.test(t));
ok(named.length >= 20, 'at least 20 lines use the player name (' + named.length + ')');
ok(hb.length >= 4, 'Mama says habibi / habibti (' + hb.length + ')');
Object.entries(F.LINES).forEach(([id, [, t]]) => ok(!/\{(?!name\}|hb\}|Hb\})/.test(t), 'only known tokens in ' + id));
['mama', 'brahim', 'yassine', 'abdellah', 'mimouna'].forEach(w => ok(named.some(([, [who]]) => who === w), w + ' calls the player by name'));
// the game fills them in
const game = read('js/game.js');
ok(/const fill = t =>/.test(game) && /line = personal\(line\)/.test(game), 'say() and play() fill in the name');
const fill = (t, name, g) => t.replace(/\{name\}/g, name).replace(/\{hb\}/g, g === 'f' ? 'habibti' : 'habibi');
ok(fill(F.LINES.m_wake[1], 'Kenza', 'f').startsWith('Sbah lkhir, Kenza'), 'Mama wakes Kenza');
ok(fill(F.LINES.m_go[1], 'Kenza', 'f').includes('habibti') && fill(F.LINES.m_go[1], 'Amine', 'm').includes('habibi'), 'habibi / habibti');
console.log('Boy or girl');
ok(F.CHARACTERS.you_f.voice.female && F.CHARACTERS.you_f.voice.kid && F.CHARACTERS.you_f.voice.prefer[0] === 'Ana', 'girl voice (Microsoft Ana first)');
ok(!F.CHARACTERS.you_m.voice.female && F.CHARACTERS.you_m.voice.kid, 'boy voice');
const world = read('js/world.js'), people = read('js/people.js');
ok(/W\.setLook = \(g, extra\) =>/.test(world) && /f: \{[^}]*skirt:[^}]*hairStyle: 'long'[^}]*hairband/.test(world), 'girl figure: dress, long hair, hair band');
ok(/o\.skirt/.test(people) && /o\.hairband/.test(people), 'people.js draws skirts and hair bands');
ok(/W\.setLook\(S\.g, /.test(game) && /who: S\.g === 'f' \? 'you_f' : 'you_m'/.test(game), 'the game switches look and voice');
console.log('\n' + pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
