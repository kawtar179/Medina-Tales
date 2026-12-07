/* Optional: regenerates audio/voice/*.mp3 from js/story.js (needs ffmpeg built with "flite").
   Usage: node tools/generate-voices.js */
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const F = require(path.join(__dirname, '..', 'js', 'story.js'));
const out = path.join(__dirname, '..', 'audio', 'voice'); fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fezv'));
const ones = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tens = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const words = n => n < 20 ? ones[n] : n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '') : 'one hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
function rec(text, who, file) {
  const c = F.CHARACTERS[who]; fs.writeFileSync(path.join(tmp, 't.txt'), text.replace(/[’‘]/g, "'").replace(/…/g, '...'));
  const sh = c.fliteShift || 1;
  const af = (sh !== 1 ? `asetrate=16000*${sh},aresample=22050,atempo=${(1 / sh).toFixed(3)},` : '') + 'bass=g=3:f=180,treble=g=-4:f=5000,aecho=0.8:0.5:30:0.12,';
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `flite=textfile=${path.join(tmp, 't.txt')}:voice=${c.flite}`,
    '-af', af + 'loudnorm=I=-18:TP=-2', '-ar', '22050', '-ac', '1', '-b:a', '40k', file]);
}
let n = 0;
for (const [id, [who, text]] of Object.entries(F.LINES)) { rec(text, who, path.join(out, id + '.mp3')); n++; }
for (const who of ['hamid', 'zineb', 'hamza', 'driss']) for (let k = 1; k <= 150; k++) { rec(words(k), who, path.join(out, `n_${who}_${k}.mp3`)); n++; }
console.log('recorded', n, 'clips into', out);
