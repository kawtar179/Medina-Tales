/* Optional: regenerates audio/voice/*.mp3 from js/story.js (needs ffmpeg built with "flite").
   Usage: node tools/generate-voices.js             (new lines only)
          node tools/generate-voices.js --all       (re-record everything)
          node tools/generate-voices.js --personal  (re-record the lines that use the player's name)
          node tools/generate-voices.js --who=yassine,thami  (re-record only these characters)
   A clip cannot know the player's name, so {name} / {hb} are left out of the recorded text;
   in the game, the browser voice reads these lines with the real name. */
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const F = require(path.join(__dirname, '..', 'js', 'week-data2.js'));
const DJ = require(path.join(__dirname, '..', 'js', 'darija.js'));   // Darija words: how to say them   // loads story.js + all the week's lines
const ALL = process.argv.includes('--all'), PERSONAL = process.argv.includes('--personal');
const WHO = (process.argv.find(a => a.startsWith('--who=')) || '').slice(6).split(',').filter(Boolean);   // --who=yassine,thami : only these characters   // default: only record lines that have no clip yet
const out = path.join(__dirname, '..', 'audio', 'voice'); fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fezv'));
const ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tens = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const words = n => n < 20 ? ones[n] : n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '') : 'one hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
const TOKEN = /\{(name|hb|Hb)\}/;
const neutral = t => t.replace(/ \{name\}… (\w)/, (m, c) => ' ' + c.toUpperCase()).replace(/^\{name\}[,!…]\s*(\w)/, (m, c) => c.toUpperCase()).replace(/^\{name\}… (\w)/, (m, c) => c.toUpperCase())
  .replace(/,\s*\{(name|hb|Hb)\}(?=[,.!?…])/g, '').replace(/ \{hb\}/g, ' child').replace(/ \{name\}/g, '');
function rec(text, who, file) {
  text = DJ.spoken(neutral(text));
  const c = F.CHARACTERS[who]; fs.writeFileSync(path.join(tmp, 't.txt'), text.replace(/[’‘]/g, "'").replace(/…/g, '...'));
  const sh = c.fliteShift || 1;
  // every voice is first brought to 16 kHz, so a pitch shift is the same for all of them
  // (the old 8 kHz "kal" voice was shifted as if it were 16 kHz: twice too high and too fast).
  // No echo any more, and a gentle compressor: clearer speech.
  const af = 'aresample=16000,' + (sh !== 1 ? `asetrate=${Math.round(16000 * sh)},aresample=16000,atempo=${(1 / sh).toFixed(3)},` : '') +
    'highpass=f=75,lowpass=f=7600,equalizer=f=2800:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=80,';
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `flite=textfile=${path.join(tmp, 't.txt')}:voice=${c.flite}`,
    '-af', af + 'loudnorm=I=-18:TP=-2', '-ar', '22050', '-ac', '1', '-b:a', '56k', file]);
}
let n = 0;
for (const [id, [who, text]] of Object.entries(F.LINES)) { const f = path.join(out, id + '.mp3'); if (WHO.length && !WHO.includes(who)) continue; if (!ALL && !WHO.length && fs.existsSync(f) && !(PERSONAL && TOKEN.test(text))) continue; rec(text, who, f); n++; }
if (!PERSONAL) for (const who of ['hamid', 'zineb', 'hamza', 'driss']) for (let k = 1; k <= 150; k++) { const f = path.join(out, `n_${who}_${k}.mp3`); if (WHO.length && !WHO.includes(who)) continue; if (!ALL && !WHO.length && fs.existsSync(f)) continue; rec(words(k), who, f); n++; }
console.log('recorded', n, 'clips into', out);
