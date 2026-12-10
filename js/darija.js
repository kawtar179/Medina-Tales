/* ==========================================================================
   Medina Tales — Darija words and Moroccan names: how the voices say them
   The subtitles keep the normal spelling. The voices use, for each word:
     1. a real recording of the word, if there is one
        (audio/voice-pro/w_<id>.mp3, then node tools/scan-voice-pro.js)
     2. otherwise the spelling in "say", written so an English computer voice
        gets close (spellings checked by ear by the team, December 2026).
   Fix a word once here and it is fixed in every line of the game.
   ========================================================================== */
(function (G) {
  'use strict';
  // id · forms found in the dialogues · how an English voice should read it · meaning · tip for the person who records it
  const WORDS = [
    // greetings and everyday expressions
    { id: 'sbah_lkhir', forms: ['Sbah lkhir'], say: 'Sbahe khir', mean: 'Good morning', tip: '“kh” from the throat, like the Spanish “j”' },
    { id: 'salam_alaykum', forms: ['Salam alikoum', 'Salam alaykum'], say: 'Salaam alaykoom', mean: 'Peace be upon you (hello)', tip: 'the long greeting' },
    { id: 'salam', forms: ['Salam'], say: 'Salaam', mean: 'Hello', tip: 'short and friendly' },
    { id: 'ahlan', forms: ['Ahlan'], say: 'Ahlan', mean: 'Welcome', tip: '' },
    { id: 'bslama', forms: ['Bslama'], say: 'Bess lama', mean: 'Goodbye', tip: 'no vowel between b and s' },
    { id: 'yallah', forms: ['Yallah'], say: 'Yalla', mean: 'Come on! Let’s go!', tip: '' },
    { id: 'wakha', forms: ['Wakha'], say: 'Wakha', mean: 'OK', tip: '“kh” from the throat' },
    { id: 'khlas', forms: ['Khlas'], say: 'Khlass', mean: 'That’s it! Enough!', tip: '“kh” from the throat' },
    { id: 'balak', forms: ['Balak'], say: 'Baalak', mean: 'Watch out!', tip: 'shouted, like the mule driver' },
    { id: 'shukran', forms: ['Shukran'], say: 'Shookran', mean: 'Thank you', tip: '' },
    { id: 'inshallah', forms: ['inshallah'], say: 'in sha Allah', mean: 'If God wills', tip: '' },
    { id: 'mashallah', forms: ['Mashallah'], say: 'ma sha Allah', mean: 'Wonderful! (God has willed it)', tip: '' },
    { id: 'ya_latif', forms: ['Ya latif'], say: 'Ya lateef', mean: 'Oh my God! (surprise)', tip: 'shocked, like Lalla Zineb' },
    { id: 'habibi', forms: ['habibi'], say: 'habeebee', mean: 'my darling (to a boy)', tip: 'warm, like a mother' },
    { id: 'habibti', forms: ['habibti'], say: 'habeebtee', mean: 'my darling (to a girl)', tip: 'warm, like a mother' },
    { id: 'khalti', forms: ['Khalti'], say: 'Khaltee', mean: 'my aunt', tip: '“kh” from the throat' },
    // titles
    { id: 'ustad', forms: ['Ustad'], say: 'Oostad', mean: 'teacher (title)', tip: '' },
    { id: 'lalla', forms: ['Lalla'], say: 'Lalla', mean: 'Madam (title)', tip: '' },
    { id: 'moulay', forms: ['Moulay'], say: 'Moolay', mean: 'Sir (title)', tip: '' },
    { id: 'hajj', forms: ['Hajj'], say: 'Hadj', mean: 'title for a man who went to Mecca', tip: '' },
    // places, food and the hammam
    { id: 'souk', forms: ['souk'], say: 'sook', mean: 'market', tip: '' },
    { id: 'hammam', forms: ['hammam'], say: 'hammaam', mean: 'public bath', tip: 'the “h” from the throat' },
    { id: 'riad', forms: ['riad'], say: 'reeyad', mean: 'traditional house with a garden', tip: '' },
    { id: 'chouafa', forms: ['Chouafa'], say: 'shoo-wafa', mean: 'fortune teller', tip: '' },
    { id: 'ferran', forms: ['ferran'], say: 'ferraan', mean: 'bread oven', tip: 'rolled r' },
    { id: 'fassi', forms: ['Fassi'], say: 'Fassee', mean: 'someone from Fez', tip: '' },
    { id: 'msemen', forms: ['msemen'], say: 'msemmen', mean: 'square Moroccan pancake', tip: 'no vowel between m and s' },
    { id: 'harcha', forms: ['harcha'], say: 'harsha', mean: 'semolina bread', tip: '' },
    { id: 'chebakia', forms: ['chebakia'], say: 'shebbakiya', mean: 'honey sesame cookie', tip: '' },
    { id: 'harira', forms: ['harira'], say: 'hareera', mean: 'Moroccan soup', tip: '' },
    { id: 'tagine', forms: ['tagine'], say: 'tajeen', mean: 'slow-cooked dish', tip: '' },
    { id: 'kessa', forms: ['kessa'], say: 'kessa', mean: 'scrubbing glove', tip: '' },
    { id: 'kessal', forms: ['kessal'], say: 'kessaal', mean: 'man who scrubs you in the hammam', tip: '' },
    { id: 'kessala', forms: ['kessala'], say: 'kessaala', mean: 'woman who scrubs you in the hammam', tip: '' },
    { id: 'ghassoul', forms: ['ghassoul'], say: 'ghassool', mean: 'clay for washing hair', tip: '“gh” like a French “r”' },
    { id: 'bkhour', forms: ['bkhour'], say: 'bkhoor', mean: 'incense', tip: '“kh” from the throat' },
    { id: 'darija', forms: ['Darija'], say: 'Dareeja', mean: 'Moroccan Arabic', tip: '' },
    // names the computer voices often say badly
    { id: 'bechir', forms: ['Bechir'], say: 'Basheer', mean: 'the cat', tip: '', name: true },
    { id: 'khadija', forms: ['Khadija'], say: 'Khadeeja', mean: 'Mama', tip: '', name: true },
    { id: 'driss', forms: ['Driss'], say: 'Dreess', mean: 'vegetable seller', tip: '', name: true },
    { id: 'zineb', forms: ['Zineb'], say: 'Zeenab', mean: 'grocer', tip: '', name: true },
    { id: 'mimouna', forms: ['Mimouna'], say: 'Meemoona', mean: 'the chouafa', tip: '', name: true },
    { id: 'said', forms: ['Saïd'], say: 'Saeed', mean: 'her nephew', tip: '', name: true },
    { id: 'bouchaib', forms: ['Bouchaib'], say: 'Booshaib', mean: 'the kessal', tip: '', name: true },
    { id: 'jilali', forms: ['Jilali'], say: 'Jeelaalee', mean: 'café customer', tip: '', name: true },
    { id: 'thami', forms: ['Thami'], say: 'Tami', mean: 'café customer', tip: '', name: true },
    { id: 'yassine', forms: ['Yassine'], say: 'Yaseen', mean: 'the class clown', tip: '', name: true },
    { id: 'brahim', forms: ['Brahim'], say: 'Braheem', mean: 'the teacher', tip: '', name: true },
    { id: 'karim', forms: ['Karim'], say: 'Kareem', mean: 'Ba Allal’s son', tip: '', name: true },
    { id: 'chefchaouen', forms: ['Chefchaouen'], say: 'Shefshawen', mean: 'the blue city', tip: '', name: true },
    { id: 'wydad', forms: ['Wydad'], say: 'Weedad', mean: 'football club', tip: '', name: true }
  ];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[ -]');
  const FORMS = []; WORDS.forEach(w => w.forms.forEach(f => FORMS.push([f, w])));
  FORMS.sort((a, b) => b[0].length - a[0].length);                // long forms first ("Salam alaykum" before "Salam")
  const RE = new RegExp('(^|[^\\p{L}])(' + FORMS.map(f => esc(f[0])).join('|') + ')(?![\\p{L}])', 'giu');
  const BY = new Map(); FORMS.forEach(([f, w]) => BY.set(f.toLowerCase().replace(/[ -]/g, ' '), w));

  const D = G.DARIJA = {
    WORDS,
    sayOf(w) { return w.say; },
    /* "Yallah, go!" -> [{ w: yallah, t: 'Yallah' }, { t: ', go!' }] */
    parts(text) {
      const out = []; let last = 0; text = String(text); RE.lastIndex = 0; let m;
      while ((m = RE.exec(text))) {
        const start = m.index + m[1].length; if (start > last) out.push({ t: text.slice(last, start) });
        const w = BY.get(m[2].toLowerCase().replace(/[ -]/g, ' '));
        if (w.name && !w.forms.includes(m[2])) continue;            // names only with their capital letter
        out.push({ w, t: m[2] }); last = start + m[2].length;
      }
      if (last < text.length) out.push({ t: text.slice(last) });
      return out;
    },
    /* the text an English voice should read */
    spoken(text) { return D.parts(text).map(p => p.w ? (/^[A-Z]/.test(p.t) && !p.w.name ? cap(D.sayOf(p.w)) : D.sayOf(p.w)) : p.t).join(''); },
    ids(text) { return [...new Set(D.parts(text).filter(p => p.w).map(p => p.w.id))]; }
  };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
