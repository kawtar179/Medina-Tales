/* After you put new recordings in audio/voice-pro/ (named like  m_wake.mp3  or  m_wake.wav),
   run:  node tools/scan-voice-pro.js
   It writes js/voice-pro-list.js so the game knows which lines have a professional recording.
   Those recordings are then played FIRST (only recordings made in the Voice Studio come before them). */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'audio', 'voice-pro'), out = path.join(__dirname, '..', 'js', 'voice-pro-list.js');
const F = require(path.join(__dirname, '..', 'js', 'week-data2.js'));
const known = new Set(Object.keys(F.LINES)); require(path.join(__dirname, '..', 'js', 'darija.js')).WORDS.forEach(w => known.add('w_' + w.id));   // single Darija words: w_yallah.mp3 … for (const s of ['hamid', 'zineb', 'hamza', 'driss']) for (let k = 1; k <= 150; k++) known.add(`n_${s}_${k}`);
const map = {}, unknown = [];
for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
  const m = f.match(/^(.+)\.(mp3|wav|ogg|m4a)$/i); if (!m) continue;
  const id = m[1].trim(); if (!known.has(id)) { unknown.push(f); continue; }
  if (!map[id] || /mp3$/i.test(f)) map[id] = f;               // prefer .mp3 when there are two
}
fs.writeFileSync(out, '/* Written by tools/scan-voice-pro.js — the lines that have a recording in audio/voice-pro/. */\nwindow.PRO_VOICES = ' + JSON.stringify(map, null, 0) + ';\n');
const lines = Object.keys(F.LINES), have = lines.filter(id => map[id]);
console.log(`${Object.keys(map).length} recordings found · ${have.length} / ${lines.length} story lines covered`);
if (unknown.length) console.log('Not used (the name does not match any line):', unknown.join(', '));
const missing = lines.filter(id => !map[id]); if (missing.length && missing.length < 60) console.log('Still missing:', missing.join(', '));
