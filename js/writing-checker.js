/* ==========================================================================
   Mistake Farm — Writing checker (works offline, no server, no API key)
   --------------------------------------------------------------------------
   check(text) finds: spelling, grammar, missing words, word order,
   punctuation and capital letters. Every issue has:
     s, e        character positions in the text (s===e means "missing word here")
     from, to    the original text and the suggested replacement
     cat         'spelling' | 'grammar' | 'missing' | 'order' | 'punctuation'
     title, msg  short name + simple explanation for learners
   The rules are deliberately careful: when a sentence could be correct,
   the checker stays quiet rather than marking a valid sentence as wrong.
   ========================================================================== */
(function (G) {
  'use strict';

  /* ---------- dictionary ---------- */
  let LOW = null, CAP = null;
  function unpack(str) {
    const out = new Set(); let prev = '';
    for (const item of str.split(' ')) {
      const n = parseInt(item[0], 36); const w = prev.slice(0, n) + item.slice(1);
      out.add(w); prev = w;
    }
    return out;
  }
  function dict() {
    if (!LOW) {
      const W = G.MF_WORDS || { low: '', cap: '' };
      LOW = W.low ? unpack(W.low) : new Set(); CAP = W.cap ? unpack(W.cap) : new Set();
      EXTRA.forEach(w => LOW.add(w));
    }
    return LOW;
  }
  const EXTRA = ("i'm i've i'll i'd you're you've you'll you'd he's he'll he'd she's she'll she'd it's it'll we're we've we'll we'd they're they've they'll they'd " +
    "that's there's here's what's who's where's how's let's can't won't don't doesn't didn't isn't aren't wasn't weren't haven't hasn't hadn't couldn't " +
    "wouldn't shouldn't mustn't needn't ok okay email emails online website smartphone internet wifi selfie youtube tiktok instagram app apps " +
    "favourite favourites colour colours neighbour neighbours behaviour honour flavour humour labour rumour harbour centre centres theatre theatres metre metres " +
    "litre litres travelled travelling traveller cancelled cancelling labelled modelling programme programmes grey mum mums maths pyjamas cheque tyre tyres " +
    "jewellery cosy plough aluminium organise organised organising realise realised realising recognise recognised apologise apologised analyse analysed " +
    "practise practised licence defence offence catalogue dialogue enrol enrolment fulfil skilful sceptical moustache aeroplane kerb storey whilst amongst learnt " +
    "spelt dreamt burnt spoilt café cafés msemen harcha ronda souk souks riad riads couscous tagine tagines medina hammam djellaba").split(' ');
  const contractions = new Set(EXTRA.filter(w => w.includes("'")));

  function inDict(w) {
    const L = dict(); const l = w.toLowerCase().replace(/[’‘]/g, "'");
    if (L.has(l) || contractions.has(l)) return true;
    if (/'s$/.test(l) && (L.has(l.slice(0, -2)) || CAP.has(l.slice(0, -2)))) return true;
    if (/s'$/.test(l) && L.has(l.slice(0, -1))) return true;
    if (l.includes('-')) return l.split('-').every(p => !p || inDict(p));
    // British spellings: colour -> color, realise -> realize, centre -> center, travelled -> traveled
    const uk = [[/our(s|ed|ing|ite|ites|able|ful)?$/, 'or$1'], [/is(e|es|ed|ing|ation|ations)$/, 'iz$1'], [/ys(e|es|ed|ing)$/, 'yz$1'], [/tre(s)?$/, 'ter$1'], [/ll(ed|ing|er|ers)$/, 'l$1'], [/ence$/, 'ense'], [/ogue(s)?$/, 'og$1']];
    for (const [re, rep] of uk) { if (re.test(l) && L.has(l.replace(re, rep))) return true; }
    return false;
  }
  function isName(w) { dict(); return CAP.has(w.toLowerCase()); }

  /* ---------- common words (used to rank spelling suggestions) ---------- */
  const COMMON = ("the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is was are were been has had did does said made went got took came saw knew thought told gave found " +
    "friend friends family mother father sister brother school teacher student class lesson book books letter later little big small long great old young high different large next early important few public bad same able last own right left down home house room water food apple apples egg eggs bread milk tea coffee morning evening night today tomorrow yesterday week weekend month year years hour minute " +
    "very really always usually often sometimes never every each many much more less most least again still already yet soon here there where why how what which who whose because before after during while until since though although if unless " +
    "play plays played playing football tennis music song movie film game games read reads reading write writes writing wrote speak speaks spoke English French Arabic Spanish language word words sentence question answer " +
    "like likes liked love loves loved want wants wanted need needs needed help helps helped live lives lived study studies studied learn learns learned learnt watch watches watched visit visits visited travel travelled traveled " +
    "eat eats ate drink drinks drank sleep sleeps slept walk walks walked run runs ran swim swims swam open close start finish begin began stop stopped wait waited buy bought sell sold pay paid " +
    "city town country village street road car bus train plane bike park beach sea river lake mountain garden farm tree trees flower flowers grass field cow sheep chicken duck horse dog cat animal animals bird birds " +
    "happy sad tired hungry thirsty hot cold warm nice beautiful pretty ugly easy difficult hard fast slow cheap expensive rich poor clean dirty quiet loud funny boring interesting favourite favorite " +
    "red blue green yellow orange black white brown pink purple grey gray color colour " +
    "weather rain sun snow wind cloud sky summer winter spring autumn fall season holiday holidays vacation birthday party present gift " +
    "receive believe because friend definitely tomorrow until beginning different necessary separate which their there they're your you're it's its " +
    "receive received believe believed piece niece weird field yield achieve chief brief their foreign neighbor neighbour science receipt " +
    "shop shopping market supermarket restaurant hospital doctor nurse police office job work worked working money price cost").split(/\s+/);
  const RANK = new Map(); COMMON.forEach((w, i) => { const l = w.toLowerCase(); if (!RANK.has(l)) RANK.set(l, i); });

  /* frequent learner misspellings -> correct spelling (high confidence) */
  const MISSPELL = {
    recieve: 'receive', recieved: 'received', beleive: 'believe', beleived: 'believed', belive: 'believe', freind: 'friend', freinds: 'friends', frend: 'friend', frends: 'friends',
    becuase: 'because', becouse: 'because', beacause: 'because', becase: 'because', bcause: 'because', definately: 'definitely', definatly: 'definitely', tommorow: 'tomorrow', tomorow: 'tomorrow', tommorrow: 'tomorrow',
    untill: 'until', wich: 'which', whitch: 'which', wierd: 'weird', goverment: 'government', enviroment: 'environment', occured: 'occurred', ocurred: 'occurred', seperate: 'separate',
    neccessary: 'necessary', necesary: 'necessary', begining: 'beginning', beggining: 'beginning', writting: 'writing', wrinting: 'writing', realy: 'really', reely: 'really', allways: 'always', alway: 'always',
    familly: 'family', famili: 'family', diffrent: 'different', diferent: 'different', differant: 'different', intresting: 'interesting', interresting: 'interesting', studing: 'studying', studys: 'studies',
    adress: 'address', accomodation: 'accommodation', arguement: 'argument', basicly: 'basically', buisness: 'business', calender: 'calendar', collegue: 'colleague', comming: 'coming', commited: 'committed',
    embarass: 'embarrass', excercise: 'exercise', exemple: 'example', grammer: 'grammar', happend: 'happened', hapened: 'happened', heigth: 'height', knowlege: 'knowledge', libary: 'library', lisen: 'listen', lissen: 'listen',
    mispell: 'misspell', mistery: 'mystery', noticable: 'noticeable', ofen: 'often', oportunity: 'opportunity', peple: 'people', poeple: 'people', pepole: 'people', persue: 'pursue', posible: 'possible', prefered: 'preferred',
    probaly: 'probably', probly: 'probably', realise: null, recomend: 'recommend', remeber: 'remember', rember: 'remember', resturant: 'restaurant', restaurent: 'restaurant', scool: 'school', shcool: 'school', sentance: 'sentence',
    succesful: 'successful', sucessful: 'successful', suprise: 'surprise', thier: 'their', truely: 'truly', unfortunatly: 'unfortunately', unfortunetly: 'unfortunately', untill_: null, wether: 'weather', whit: 'with',
    wensday: 'Wednesday', wendsday: 'Wednesday', wednesay: 'Wednesday', febuary: 'February', feburary: 'February', saturday_: null, beatiful: 'beautiful', beautifull: 'beautiful', beutiful: 'beautiful', butiful: 'beautiful',
    wonderfull: 'wonderful', carefull: 'careful', usefull: 'useful', helpfull: 'helpful', hopefull: 'hopeful', thankfull: 'thankful', successfull: 'successful', finaly: 'finally', exited: null,
    childs: 'children', mans: 'men', womans: 'women', foots: 'feet', tooths: 'teeth', mouses: 'mice', sheeps: 'sheep', fishs: 'fish', gooses: 'geese', knifes: 'knives', wifes: 'wives', leafs: 'leaves', lifes: 'lives', tomatos: 'tomatoes', potatos: 'potatoes',
    gooder: 'better', goodest: 'best', badder: 'worse', baddest: 'worst', funner: 'more fun', alot: 'a lot', infact: 'in fact', aswell: 'as well', eachother: 'each other', incase: 'in case', atleast: 'at least', alright_: null,
    buyed: 'bought', goed: 'went', eated: 'ate', teached: 'taught', thinked: 'thought', catched: 'caught', bringed: 'brought', runned: 'ran', writed: 'wrote', speaked: 'spoke', drinked: 'drank',
    swimmed: 'swam', sleeped: 'slept', knowed: 'knew', maked: 'made', taked: 'took', gived: 'gave', comed: 'came', telled: 'told', finded: 'found', sitted: 'sat', standed: 'stood', choosed: 'chose', forgetted: 'forgot', leaved: 'left', meeted: 'met', payed: 'paid', sayed: 'said', getted: 'got', feeled: 'felt', losed: 'lost', sended: 'sent', spended: 'spent', builded: 'built', winned: 'won', breaked: 'broke', drived: 'drove', flied: 'flew', singed: 'sang', throwed: 'threw', growed: 'grew', drawed: 'drew', weared: 'wore', understanded: 'understood', hurted: 'hurt', putted: 'put', cutted: 'cut', hitted: 'hit', costed: 'cost',
    dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", couldnt: "couldn't",
    wouldnt: "wouldn't", shouldnt: "shouldn't", im: "I'm", ive: "I've", youre: "you're", theyre: "they're", thats: "that's", whats: "what's", doesn: "doesn't", didn: "didn't"
  };
  const FORCE_MISSPELL = new Set(['wether', 'whit', 'thier']);
  const APOS_WORDS = new Set(['dont', 'doesnt', 'didnt', 'cant', 'wont', 'isnt', 'arent', 'wasnt', 'werent', 'havent', 'hasnt', 'couldnt', 'wouldnt', 'shouldnt', 'im', 'ive', 'youre', 'theyre', 'thats', 'whats']);
  const IRREG_PAST = new Set('buyed goed eated teached thinked catched bringed runned writed speaked drinked swimmed sleeped knowed maked taked gived comed telled finded sitted standed choosed forgetted leaved meeted payed sayed getted feeled losed sended spended builded winned breaked drived flied singed throwed growed drawed weared understanded hurted putted cutted hitted costed'.split(' '));
  const IRREG_PL = new Set(['childs', 'mans', 'womans', 'foots', 'tooths', 'mouses', 'sheeps', 'fishs', 'gooses', 'knifes', 'wifes', 'leafs', 'lifes', 'tomatos', 'potatos']);

  /* ---------- verbs ---------- */
  const IRR = ("be was been|have had had|do did done|go went gone|say said said|make made made|get got got|know knew known|think thought thought|take took taken|see saw seen|come came come|give gave given|find found found|tell told told|" +
    "feel felt felt|leave left left|put put put|mean meant meant|keep kept kept|let let let|begin began begun|show showed shown|hear heard heard|run ran run|hold held held|bring brought brought|write wrote written|sit sat sat|stand stood stood|" +
    "lose lost lost|pay paid paid|meet met met|read read read|grow grew grown|understand understood understood|speak spoke spoken|spend spent spent|win won won|teach taught taught|buy bought bought|send sent sent|fall fell fallen|build built built|" +
    "eat ate eaten|drink drank drunk|swim swam swum|sing sang sung|fly flew flown|drive drove driven|ride rode ridden|sleep slept slept|wear wore worn|break broke broken|choose chose chosen|forget forgot forgotten|catch caught caught|" +
    "sell sold sold|throw threw thrown|draw drew drawn|wake woke woken|cut cut cut|hit hit hit|hurt hurt hurt|cost cost cost|lend lent lent|feed fed fed|fight fought fought|hide hid hidden|steal stole stolen|" +
    "shut shut shut|light lit lit|bite bit bitten|blow blew blown|dig dug dug|freeze froze frozen|hang hung hung|shake shook shaken|shine shone shone|shoot shot shot|sink sank sunk|tear tore torn|forgive forgave forgiven|become became become|" +
    "learn learned learned|dream dreamed dreamed|burn burned burned").split('|').map(x => x.split(' '));
  const REG = ("play work like love want need help live study watch visit travel cook clean dance walk talk listen look wait start finish open close call answer ask arrive stay enjoy hate prefer try use move change " +
    "carry cry worry hurry marry stop plan shop drop chat jog hug clap rob beg nod grab step admit prefer climb jump laugh smile rain snow learn dream burn wash brush paint kiss miss pass fix mix relax push pull " +
    "agree decide hope believe practise practice remember return receive repeat explain describe borrow prepare improve complete count dress hurry invite join kill knock land like listen marry order pick plant pray " +
    "rest share shout sign smell sound suggest support surprise taste thank touch train turn wish wonder worry happen check collect copy correct cross deliver depend develop discuss film follow guess hunt imagine " +
    "kick last lock mark match measure mention name notice offer own park phone post print promise protect pull reach record reply report rush save search serve smoke solve spell test trust type visit vote warn wave whisper").split(' ');
  const DOUBLE = new Set('stop plan shop drop chat jog hug clap rob beg nod grab step admit prefer travel swim run sit get put cut hit begin forget win'.split(' '));
  const BASE = new Set(), THIRD = new Map(), PAST = new Map(), PP = new Map(), ING = new Map(), PASTOF = new Map(), PPOF = new Map();
  function third(b) { return { have: 'has', do: 'does', go: 'goes', be: 'is' }[b] || (/(s|x|z|ch|sh|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's'); }
  function ingOf(b) {
    if (b === 'be' || b === 'see' || b === 'agree' || /ee$/.test(b)) return b + 'ing';
    if (/ie$/.test(b)) return b.slice(0, -2) + 'ying';
    if (/[^aeiouy]e$/.test(b) || b === 'move' || b === 'have' || b === 'make' || b === 'take' || b === 'give' || b === 'come' || b === 'write' || b === 'ride' || b === 'drive' || b === 'live' || b === 'love') return b.slice(0, -1) + 'ing';
    if (DOUBLE.has(b)) return b + b.slice(-1) + 'ing';
    return b + 'ing';
  }
  function regPast(b) { if (/e$/.test(b)) return b + 'd'; if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ied'; if (DOUBLE.has(b)) return b + b.slice(-1) + 'ed'; return b + 'ed'; }
  function addVerb(b, p, pp) {
    BASE.add(b); THIRD.set(third(b), b); ING.set(ingOf(b), b);
    PAST.set(p, b); PP.set(pp, b); if (!PASTOF.has(b)) PASTOF.set(b, p); if (!PPOF.has(b)) PPOF.set(b, pp);
  }
  IRR.forEach(([b, p, pp]) => addVerb(b, p, pp));
  REG.forEach(b => { if (!BASE.has(b)) { const p = regPast(b); addVerb(b, p, p); } });
  PAST.set('traveled', 'travel'); PP.set('traveled', 'travel'); ING.set('traveling', 'travel'); PAST.set('learnt', 'learn');
  THIRD.set('is', 'be'); PAST.set('were', 'be');
  const pastOf = b => PASTOF.get(b) || regPast(b);
  const ppOf = b => PPOF.get(b) || regPast(b);
  const isBase = w => BASE.has(w);
  const anyVerbForm = w => BASE.has(w) || THIRD.has(w) || PAST.has(w) || PP.has(w) || ING.has(w);
  const baseOf = w => BASE.has(w) ? w : THIRD.get(w) || PAST.get(w) || PP.get(w) || ING.get(w) || null;

  /* words that are verbs but very often nouns/adjectives too — rules that could misfire skip them */
  const NOUNISH = new Set('work help love rest sleep rain snow play dance cook drink walk smile dream plan change answer call visit hope need wish film order name mark match park phone post print record report test train trust type vote wave wait finish start return copy fight light hurt cost cut hit set fall show drop shop step lie hang feed travel'.split(' '));
  const SAME_PAST = new Set('put cut hit let read shut hurt cost set'.split(' '));
  const WANT_OK_NOUN = new Set('work help love rest sleep rain snow change trust'.split(' '));
  const SAFE_AFTER_TO = new Set('go see eat buy visit become be come learn travel watch read write speak meet find take leave stay live know understand make get have do tell say show sit stand swim fly drive ride sing open close start finish study play clean explain bring give send speak run teach think wear'.split(' '));
  const FREQ = new Set(['always', 'usually', 'never', 'rarely', 'seldom']);
  const MID_ADV = new Set(['always', 'usually', 'often', 'sometimes', 'never', 'rarely', 'seldom', 'also', 'really', 'still', 'only', 'just', 'even', 'often', 'already', 'generally', 'normally', 'probably']);
  const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'must', 'may', 'might', "can't", 'cannot', "couldn't", "won't", "wouldn't", "shouldn't", "mustn't", "'ll", "'d"]);
  const DOAUX = new Set(['do', 'does', 'did', "don't", "doesn't", "didn't"]);
  const SUBJ = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they']);
  const SUBJ3 = new Set(['he', 'she', 'it']);
  const SUBJPL = new Set(['i', 'you', 'we', 'they']);
  const DET = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'some', 'any', 'no', 'every', 'each', 'one', 'another']);
  const PREP = new Set(['to', 'in', 'on', 'at', 'for', 'with', 'about', 'from', 'by', 'of', 'into', 'like', 'without', 'after', 'before', 'than', 'as', 'near', 'under', 'over']);
  const WH = new Set(['where', 'what', 'when', 'why', 'how', 'who', 'which']);
  const BE_AUX = { am: 1, is: 1, are: 1, was: 1, were: 1, can: 1, will: 1, could: 1, would: 1, should: 1, have: 1, has: 1, did: 1, does: 1, do: 1, must: 1, may: 1, might: 1 };
  const ADJ = new Set(('big small tall short long old young new good bad nice happy sad tired hungry thirsty hot cold warm cool fast slow cheap expensive rich poor clean dirty quiet loud funny boring interesting beautiful pretty ugly easy ' +
    'difficult hard heavy light strong weak busy free late early angry afraid kind friendly lazy clever smart great small little large huge tiny red blue green yellow orange black white brown pink purple grey gray dark bright ' +
    'sick ill ready sure fine wonderful delicious dangerous important famous popular careful excited bored hungry full empty open closed sunny rainy windy cloudy snowy').split(' '));
  const SHORT_ADJ = { big: 'bigger|biggest', small: 'smaller|smallest', tall: 'taller|tallest', short: 'shorter|shortest', long: 'longer|longest', old: 'older|oldest', young: 'younger|youngest', fast: 'faster|fastest', slow: 'slower|slowest',
    cheap: 'cheaper|cheapest', hot: 'hotter|hottest', cold: 'colder|coldest', warm: 'warmer|warmest', easy: 'easier|easiest', happy: 'happier|happiest', nice: 'nicer|nicest', large: 'larger|largest', high: 'higher|highest',
    strong: 'stronger|strongest', rich: 'richer|richest', poor: 'poorer|poorest', late: 'later|latest', early: 'earlier|earliest', busy: 'busier|busiest', heavy: 'heavier|heaviest', funny: 'funnier|funniest', pretty: 'prettier|prettiest',
    small_: '', near: 'nearer|nearest', clean: 'cleaner|cleanest', quiet: 'quieter|quietest', hard: 'harder|hardest', good: 'better|best', bad: 'worse|worst', far: 'further|furthest', young_: '', big_: '', smart: 'smarter|smartest', kind: 'kinder|kindest', new: 'newer|newest', great: 'greater|greatest' };
  const COMPAR = new Set(); Object.values(SHORT_ADJ).forEach(v => v && COMPAR.add(v.split('|')[0])); ['more', 'less', 'better', 'worse', 'rather', 'fewer'].forEach(w => COMPAR.add(w));
  const PROF = new Set('teacher doctor student nurse engineer farmer pilot driver singer actor artist lawyer cook chef writer dentist scientist police baker waiter waitress mechanic journalist photographer player footballer musician programmer manager secretary architect vet pupil'.split(' '));
  const COUNT = { car: 'cars', dog: 'dogs', cat: 'cats', bike: 'bikes', bicycle: 'bicycles', house: 'houses', brother: 'brothers', sister: 'sisters', book: 'books', pen: 'pens', phone: 'phones', computer: 'computers', job: 'jobs', question: 'questions',
    problem: 'problems', idea: 'ideas', apple: 'apples', egg: 'eggs', umbrella: 'umbrellas', friend: 'friends', child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice', box: 'boxes',
    tomato: 'tomatoes', potato: 'potatoes', cow: 'cows', horse: 'horses', chicken: 'chickens', duck: 'ducks', tree: 'trees', flower: 'flowers', bird: 'birds', day: 'days', week: 'weeks', month: 'months', year: 'years', hour: 'hours',
    minute: 'minutes', student: 'students', teacher: 'teachers', boy: 'boys', girl: 'girls', baby: 'babies', city: 'cities', country: 'countries', room: 'rooms', table: 'tables', chair: 'chairs', window: 'windows', door: 'doors',
    orange: 'oranges', banana: 'bananas', carrot: 'carrots', pumpkin: 'pumpkins', song: 'songs', game: 'games', film: 'films', movie: 'movies', ticket: 'tickets', bag: 'bags', shoe: 'shoes', key: 'keys', letter: 'letters', word: 'words', story: 'stories',
    sheep: 'sheep', fish: 'fish', leaf: 'leaves', knife: 'knives', wife: 'wives', life: 'lives', bus: 'buses', glass: 'glasses', dish: 'dishes', class: 'classes', lesson: 'lessons', animal: 'animals', toy: 'toys', parent: 'parents', cousin: 'cousins' };
  const NO_ART_RULE = new Set('fish sheep film work class lesson room chicken duck pumpkin glass life day week month year hour minute'.split(' '));
  const PLURAL_OF = new Map(Object.entries(COUNT)); const SING_OF = new Map(Object.entries(COUNT).map(([s, p]) => [p, s]));
  const UNCOUNT = new Set('information advice furniture homework luggage baggage knowledge equipment money water bread music news traffic rice milk sugar weather work hair time research evidence software feedback progress fun'.split(' '));
  const UNC_BAD = { informations: 'information', advices: 'advice', furnitures: 'furniture', homeworks: 'homework', luggages: 'luggage', knowledges: 'knowledge', equipments: 'equipment', feedbacks: 'feedback', softwares: 'software', evidences: 'evidence', breads: 'bread', musics: 'music', traffics: 'traffic' };
  const NUMW = { two: 1, three: 1, four: 1, five: 1, six: 1, seven: 1, eight: 1, nine: 1, ten: 1, eleven: 1, twelve: 1, twenty: 1, many: 1, several: 1, few: 1, both: 1, these: 1, those: 1, hundred: 0 };
  const PERSON3 = new Set('mother father sister brother friend teacher cat dog son daughter uncle aunt grandmother grandfather grandma grandpa cousin boss neighbour neighbor baby boy girl man woman mum mom dad family wife husband'.split(' '));
  const PLACES = new Set('cinema park beach market supermarket station library shop hospital restaurant museum zoo farm city country mall pool bank office airport mosque church gym stadium theatre theater garden village town bakery cafe hotel'.split(' '));
  const CAP_WORDS = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday', january: 'January', february: 'February', april: 'April', june: 'June', july: 'July', september: 'September', october: 'October', november: 'November', december: 'December',
    english: 'English', french: 'French', arabic: 'Arabic', spanish: 'Spanish', german: 'German', italian: 'Italian', chinese: 'Chinese', japanese: 'Japanese', russian: 'Russian', portuguese: 'Portuguese', turkish: 'Turkish', dutch: 'Dutch',
    american: 'American', british: 'British', moroccan: 'Moroccan', algerian: 'Algerian', tunisian: 'Tunisian', egyptian: 'Egyptian', african: 'African', european: 'European', canadian: 'Canadian', mexican: 'Mexican', indian: 'Indian',
    england: 'England', france: 'France', morocco: 'Morocco', spain: 'Spain', london: 'London', paris: 'Paris', america: 'America', africa: 'Africa', europe: 'Europe', christmas: 'Christmas', ramadan: 'Ramadan', eid: 'Eid', islam: 'Islam', muslim: 'Muslim', christian: 'Christian' };
  const AN_EXC_RE = /^(unive|unifo|uniq|unit|unio|unic|unicy|usu|use|usa|eu|one|once|ufo|uk$|us$)/;
  const AN_EXC = new Set(['university', 'universities', 'unicorn', 'uniform', 'union', 'unique', 'unit', 'united', 'universe', 'user', 'useful', 'usual', 'usually', 'european', 'euro', 'one', 'once', 'ufo', 'utensil', 'uk', 'us', 'usa', 'ewe', 'eulogy', 'unicycle', 'unity', 'useless', 'ukulele', 'uranium', 'utility']);
  const A_EXC = new Set(['hour', 'hours', 'honest', 'honestly', 'honour', 'honor', 'heir', 'herb', 'hourly', 'honourable', 'honorable']);
  const PAST_MARK = /\b(yesterday|last (night|week|weekend|month|year|summer|winter|spring|autumn|holiday|holidays|monday|tuesday|wednesday|thursday|friday|saturday|sunday|time)|ago|in (19\d\d|200\d|201\d))\b/i;
  const FUT_MARK = /\b(tomorrow|next (week|weekend|month|year|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i;

  /* ---------- helpers ---------- */
  const capFirst = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const isUpper = s => s && s[0] !== s[0].toLowerCase();
  function tokenize(text) {
    const re = /[A-Za-zÀ-ɏ]+(?:['’][A-Za-z]+)*|\d+(?:[.,:]\d+)*|[^\sA-Za-z\dÀ-ɏ]/g; const out = []; let m;
    while ((m = re.exec(text))) {
      const t = m[0]; const k = /^[A-Za-zÀ-ɏ]/.test(t) ? 'w' : /^\d/.test(t) ? 'n' : 'p';
      out.push({ t, l: t.toLowerCase().replace(/’/g, "'"), s: m.index, e: m.index + t.length, k });
    }
    return out;
  }
  // sentences: split after . ! ? (not abbreviations / decimals) and at line breaks
  function sentences(text) {
    const out = []; let start = 0;
    const re = /([.!?]+)(?=\s|$)|\n+/g; let m;
    while ((m = re.exec(text))) {
      const end = m.index + m[0].length;
      if (m[1] && /\b(Mr|Mrs|Ms|Dr|St|etc|e\.g|i\.e|vs|No)\.$/i.test(text.slice(Math.max(0, m.index - 4), m.index + 1))) continue;
      const seg = text.slice(start, m[0][0] === '\n' ? m.index : end);
      if (seg.trim()) { const lead = seg.length - seg.trimStart().length; out.push({ s: start + lead, e: start + seg.trimEnd().length }); }
      start = end;
    }
    if (text.slice(start).trim()) { const seg = text.slice(start); const lead = seg.length - seg.trimStart().length; out.push({ s: start + lead, e: start + seg.trimEnd().length }); }
    return out;
  }

  /* ---------- spelling ---------- */
  const ALPHA = 'abcdefghijklmnopqrstuvwxyz';
  const KB = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  function near(a, b) { for (const r of KB) { const i = r.indexOf(a), j = r.indexOf(b); if (i >= 0 && j >= 0 && Math.abs(i - j) === 1) return true; } return false; }
  function edits1(w) {
    const out = new Set();
    for (let i = 0; i <= w.length; i++) {
      const L = w.slice(0, i), R = w.slice(i);
      if (R) out.add(L + R.slice(1));
      if (R.length > 1) out.add(L + R[1] + R[0] + R.slice(2));
      for (const c of ALPHA) { if (R) out.add(L + c + R.slice(1)); out.add(L + c + R); }
    }
    out.delete(w); return out;
  }
  function score(c, w) {
    let s = RANK.has(c) ? RANK.get(c) / 100 : 30;
    if (c[0] !== w[0]) s += 6;
    s += Math.abs(c.length - w.length) * 0.5;
    if (c.length === w.length + 1) { for (let i = 1; i < c.length; i++) if (c[i] === c[i - 1] && c.slice(0, i) + c.slice(i + 1) === w) { s -= 1.5; break; } }
    if (c.length === w.length) { let d = 0, k = -1; for (let i = 0; i < c.length; i++) if (c[i] !== w[i]) { d++; k = i; } if (d === 1 && near(c[k], w[k])) s -= 2; }
    if (/^[a-z]+$/.test(c) === false) s += 3;
    return s;
  }
  const SUGG_CACHE = new Map();
  function suggest(word) {
    const w = word.toLowerCase();
    if (!SUGG_CACHE.has(w)) SUGG_CACHE.set(w, suggestRaw(w));
    return SUGG_CACHE.get(w);
  }
  function suggestRaw(w) {
    const L = dict();
    if (MISSPELL[w]) return [MISSPELL[w]];
    let c = [...edits1(w)].filter(x => L.has(x));
    if (!c.length && w.length >= 4 && w.length <= 9) {
      const seen = new Set();
      for (const e1 of edits1(w)) for (const e2 of edits1(e1)) if (!seen.has(e2) && L.has(e2)) seen.add(e2);
      c = [...seen];
    }
    return c.sort((a, b) => score(a, w) - score(b, w)).slice(0, 3);
  }

  /* ---------- the checker ---------- */
  function check(text) {
    text = String(text || '');
    const issues = [];
    const add = (o) => { issues.push(o); return o; };
    const SENTS = sentences(text);

    /* 1. spacing and punctuation (raw text) */
    let m;
    const reSpaceBefore = /([A-Za-z\d)"'])(\s+)([,.!?;:])(?=\s|$|[A-Za-z])/g;
    while ((m = reSpaceBefore.exec(text))) {
      if (m[3] === '.' && text[m.index + m[0].length] === '.') continue;
      add({ s: m.index + 1, e: m.index + 1 + m[2].length, from: m[2], to: '', cat: 'punctuation', title: 'Extra space', msg: 'In English there is no space before , . ! ? ; or :' });
    }
    const reNoSpace = /([a-z]{2,}|[A-Z][a-z]+)([,;!?]|\.(?!\.))([A-Za-z])/g;
    while ((m = reNoSpace.exec(text))) {
      const after = text.slice(m.index + m[0].length - 1, m.index + m[0].length + 3);
      if (m[2] === '.' && /^(com|org|net|fr|uk|ma|html?|js)\b/i.test(after)) continue;
      const p = m.index + m[1].length + m[2].length;
      add({ s: p, e: p, from: '', to: ' ', cat: 'punctuation', title: 'Missing space', msg: 'Put a space after a comma or full stop.' });
    }
    const reDouble = /(,\s*,|;\s*;|(?<!\.)\.\s+\.(?!\.)|(?<![.])\.\.(?!\.))/g;
    while ((m = reDouble.exec(text))) add({ s: m.index, e: m.index + m[0].length, from: m[0], to: m[0][0], cat: 'punctuation', title: 'Double punctuation', msg: 'One punctuation mark is enough here.' });

    /* 2. sentence by sentence */
    SENTS.forEach(S => {
      const raw = text.slice(S.s, S.e);
      const T = tokenize(raw).map(t => Object.assign(t, { s: t.s + S.s, e: t.e + S.s }));
      if (!T.length) return;
      const words = T.filter(t => t.k === 'w');
      if (!words.length) return;
      const firstW = T.findIndex(t => t.k === 'w');

      // spelling ---------------------------------------------------------
      T.forEach((t, i) => {
        t.v = t.l;
        if (t.k !== 'w') return;
        const atStart = i === firstW || (i > 0 && /["“(]/.test(T[i - 1].t) && i - 1 === firstW - 1);
        const l = t.l;
        if (MISSPELL[l] && (!inDict(l) || FORCE_MISSPELL.has(l)) || IRREG_PL.has(l) || IRREG_PAST.has(l) || APOS_WORDS.has(l)) {
          let to = MISSPELL[l];
          if (to) {
            const ip = IRREG_PAST.has(l);
            const cat = APOS_WORDS.has(l) ? 'punctuation' : (IRREG_PL.has(l) || ip) ? 'grammar' : 'spelling';
            const title = APOS_WORDS.has(l) ? 'Missing apostrophe' : IRREG_PL.has(l) ? 'Irregular plural' : ip ? 'Irregular verb' : 'Spelling';
            const msg = APOS_WORDS.has(l) ? 'Short forms need an apostrophe (’): ' + to + '.' : IRREG_PL.has(l) ? 'This plural is irregular: one ' + (SING_OF.get(to) || to) + ', two ' + to + '.' : ip ? 'This verb is irregular: its past form is “' + to + '” (not -ed).' : 'This word is spelled “' + to + '”.';
            if (isUpper(t.t) && to !== "I'm" && to !== "I've") to = capFirst(to);
            add({ s: t.s, e: t.e, from: t.t, to, cat, title, msg, tok: i }); t.v = to.toLowerCase(); return;
          }
        }
        if (UNC_BAD[l]) { add({ s: t.s, e: t.e, from: t.t, to: UNC_BAD[l], cat: 'grammar', title: 'Uncountable noun', msg: '“' + UNC_BAD[l] + '” is uncountable in English: it has no plural -s.', tok: i }); t.v = UNC_BAD[l]; return; }
        if (l === 'i' && t.t === 'i') { add({ s: t.s, e: t.e, from: 'i', to: 'I', cat: 'punctuation', title: 'Capital letter', msg: 'The word “I” is always a capital letter.', tok: i }); return; }
        if (/^i'/.test(l) && t.t[0] === 'i') { add({ s: t.s, e: t.s + 1, from: 'i', to: 'I', cat: 'punctuation', title: 'Capital letter', msg: 'The word “I” is always a capital letter.' }); }
        if (CAP_WORDS[l] && !isUpper(t.t) && !(l === 'may' || l === 'march' || l === 'august')) { add({ s: t.s, e: t.e, from: t.t, to: CAP_WORDS[l], cat: 'punctuation', title: 'Capital letter', msg: 'Days, months, languages, countries and nationalities start with a capital letter.', tok: i }); return; }
        if (t.t.length > 1 && t.t === t.t.toUpperCase()) return;            // acronyms: BBC, USA
        if (isUpper(t.t) && !atStart) return;                               // names: Sara, Rabat
        if (inDict(l)) return;
        if (isUpper(t.t) && isName(l)) return;
        if (!isUpper(t.t) && isName(l)) { add({ s: t.s, e: t.e, from: t.t, to: capFirst(t.t), cat: 'punctuation', title: 'Capital letter', msg: 'Names of people and places start with a capital letter.', tok: i }); return; }
        // adjectives never take -s: "beautifuls flowers"
        if (/s$/.test(l) && ADJ.has(l.slice(0, -1))) { const to = t.t.slice(0, -1); add({ s: t.s, e: t.e, from: t.t, to, cat: 'grammar', title: 'Adjective with -s', msg: 'Adjectives never take -s in English, even before a plural noun: “' + to + ' flowers”.', tok: i }); t.v = to.toLowerCase(); return; }
        const pv1 = i > 0 ? T[i - 1].l : '', pv2 = i > 1 ? T[i - 2].l : '';
        if (!isUpper(t.t) && ((pv2 === 'name' && pv1 === 'is') || ['called', 'named', "i'm", 'meet'].includes(pv1) || (pv1 === 'am' && pv2 === 'i'))) {
          add({ s: t.s, e: t.e, from: t.t, to: capFirst(t.t), cat: 'punctuation', title: 'Capital letter', msg: 'Names of people and places start with a capital letter.', tok: i }); return;
        }
        const sg = suggest(l);
        const dist1 = [...edits1(l)].some(x => dict().has(x));
        if (isUpper(t.t)) {                                                // capitalised first word: probably a name unless a very close word exists
          const close = [...edits1(l)].filter(x => dict().has(x));
          if (!close.length && !MISSPELL[l]) return;
        }
        if (!sg.length) { add({ s: t.s, e: t.e, from: t.t, to: t.t, cat: 'spelling', title: 'Unknown word', msg: 'I don’t know this word. Check the spelling.', alts: [], tok: i, unsure: true }); return; }
        const to = isUpper(t.t) ? capFirst(sg[0]) : sg[0];
        if (!dist1 && !MISSPELL[l]) {   // far from any word: show ideas, but don't change it automatically (it may be a name)
          add({ s: t.s, e: t.e, from: t.t, to: t.t, cat: 'spelling', title: 'Check this word', msg: 'I don\u2019t know this word. Maybe: ' + sg.join(', ') + '? If it is a name, start it with a capital letter.', alts: sg, tok: i, unsure: true }); return;
        }
        add({ s: t.s, e: t.e, from: t.t, to, cat: 'spelling', title: 'Spelling', msg: 'Did you mean “' + sg[0] + '”?' + (sg.length > 1 ? ' Other ideas: ' + sg.slice(1).join(', ') + '.' : ''), alts: sg.slice(1), tok: i });
        t.v = sg[0].toLowerCase();
      });

      // shortcuts on the (spell-corrected) words --------------------------
      const v = i => (i >= 0 && i < T.length) ? T[i].v : '';
      const isW = i => i >= 0 && i < T.length && T[i].k === 'w';
      const prevWord = i => v(i - 1);
      const startOf = i => i === firstW;
      const keepCase = (i, to) => (isUpper(T[i].t) && T[i].t !== 'I' ? capFirst(to) : to);
      const rep = (i, j, to, cat, title, msg, extra) => add(Object.assign({ s: T[i].s, e: T[j].e, from: text.slice(T[i].s, T[j].e), to, cat, title, msg }, extra || {}));
      const ins = (i, word, cat, title, msg) => add({ s: T[i].s, e: T[i].s, from: '', to: word + ' ', cat, title, msg, ins: true });
      const sentenceEndsQ = /\?\s*$/.test(raw);
      const lastTok = T[T.length - 1];
      const objContext = i => anyVerbForm(prevWord(i)) || PREP.has(prevWord(i));
      const pastCtx = PAST_MARK.test(raw), futCtx = FUT_MARK.test(raw);
      const sinceCtx = /\bsince (\d{4}|last|i was|childhood)\b/i.test(raw) && !pastCtx && !futCtx;
      const isModal = w => MODALS.has(w) || /'(ll|d)$/.test(w);
      // the right verb form for a subject, taking time words into account
      const formFor = (subj, base) => {
        if (pastCtx) return { to: pastOf(base), title: 'Past simple', msg: 'This sentence is about the past (' + (raw.match(PAST_MARK) || [''])[0] + '), so use the past simple: “' + pastOf(base) + '”.' };
        if (sinceCtx && ['live', 'know', 'study', 'work', 'be', 'have', 'learn', 'play', 'teach', 'like', 'love'].includes(base)) { const aux = SUBJ3.has(subj) || PERSON3.has(subj) ? 'has' : 'have'; return { to: aux + ' ' + ppOf(base), title: 'Present perfect + since', msg: 'For something that started in the past and continues now, use the present perfect: “' + aux + ' ' + ppOf(base) + ' … since”.' }; }
        return null;
      };

      for (let i = 0; i < T.length; i++) {
        if (!isW(i)) continue;
        const a = v(i), b = v(i + 1), c = v(i + 2), d = v(i + 3);

        // ---- subject + verb agreement ----
        // he/she/it + base verb  ->  verb + s
        if (SUBJ3.has(a) && isW(i + 1)) {
          let j = i + 1; if (MID_ADV.has(v(j)) && isW(j + 1)) j++;
          const vb = v(j); const pv = prevWord(i);
          const blocked = DOAUX.has(pv) || isModal(pv) || (a === 'it' && objContext(i)) || pv === 'to' || pv === 'and' || pv === 'or';
          if (!blocked && isBase(vb) && vb !== 'be' && !isModal(vb) && !(SAME_PAST.has(vb) && !/\b(every|usually|always|often|never|sometimes)\b/i.test(raw))) {
            if (vb === 'do' && v(j + 1) === 'not') { rep(j, j, 'does', 'grammar', 'Present simple (he/she/it)', 'With he, she or it we use “does not / doesn’t”.'); continue; }
            const tf = formFor(a, vb);
            if (tf) { rep(j, j, keepCase(j, tf.to), 'grammar', tf.title, tf.msg); continue; }
            const to = third(vb);
            rep(j, j, keepCase(j, to), 'grammar', 'Present simple (he/she/it)', 'With he, she or it, the verb in the present simple takes -s: “' + a + ' ' + to + '”.' + (vb === 'have' ? ' (“have” becomes “has”.)' : ''));
            continue;
          }
          if (!blocked && vb === "don't") { rep(j, j, keepCase(j, "doesn't"), 'grammar', 'Present simple (he/she/it)', 'With he, she or it we use “doesn’t”, not “don’t”.'); continue; }
          if (!blocked && (vb === 'are' || vb === 'am') && j === i + 1) { rep(j, j, 'is', 'grammar', 'Verb “to be”', 'With he, she or it we use “is”.'); continue; }
          if (!blocked && vb === 'were' && j === i + 1 && !/\b(if|wish|as if)\b/i.test(raw) && a !== 'it') { rep(j, j, 'was', 'grammar', 'Verb “to be”', 'With he or she we use “was” (past).'); continue; }
        }
        // I / you / we / they + verb-s
        if (SUBJPL.has(a) && isW(i + 1)) {
          let j = i + 1; if (MID_ADV.has(v(j)) && isW(j + 1)) j++;
          const vb = v(j); const pv = prevWord(i);
          const blocked = DOAUX.has(pv) || isModal(pv) || (a === 'you' && objContext(i)) || pv === 'to' || pv === 'and' || pv === 'or';
          if (!blocked && THIRD.has(vb) && !BASE.has(vb) && vb !== 'is') {
            const to = THIRD.get(vb);
            const tf = formFor(a, to);
            if (tf) { rep(j, j, keepCase(j, tf.to), 'grammar', tf.title, tf.msg); continue; }
            rep(j, j, keepCase(j, to), 'grammar', 'Present simple', 'With ' + (a === 'i' ? 'I' : a) + ', the verb has no -s: “' + (a === 'i' ? 'I' : a) + ' ' + to + '”.');
            continue;
          }
          if (!blocked && vb === 'is' && j === i + 1) { const to = a === 'i' ? 'am' : 'are'; rep(j, j, to, 'grammar', 'Verb “to be”', 'We say “' + (a === 'i' ? 'I am' : a + ' are') + '”.'); continue; }
          if (!blocked && vb === 'are' && a === 'i' && j === i + 1) { rep(j, j, 'am', 'grammar', 'Verb “to be”', 'We say “I am”.'); continue; }
          if (!blocked && vb === 'was' && a !== 'i' && j === i + 1) { rep(j, j, 'were', 'grammar', 'Verb “to be”', 'We say “' + a + ' were”.'); continue; }
        }
        // My sister play... (sentence start) / Tom play...
        if ((startOf(i) && ['my', 'his', 'her', 'our', 'their', 'your', 'the'].includes(a) && PERSON3.has(b) && isBase(c) && c !== 'be' && !NOUNISH.has(c) && !SAME_PAST.has(c)) ||
            (startOf(i) && isUpper(T[i].t) && !dict().has(a) && isBase(b) && b !== 'be' && !NOUNISH.has(b) && !SAME_PAST.has(b) && isW(i + 2))) {
          const j = PERSON3.has(b) ? i + 2 : i + 1; const subj = PERSON3.has(b) ? b : 'he';
          const tf = formFor(subj, v(j));
          if (tf) { rep(j, j, tf.to, 'grammar', tf.title, tf.msg); continue; }
          rep(j, j, third(v(j)), 'grammar', 'Present simple (he/she/it)', 'One person (he/she) → the verb takes -s: “' + third(v(j)) + '”.'); continue;
        }
        if (['people', 'children', 'men', 'women'].includes(a) && ['is', 'was', 'has'].includes(b) && !(v(i - 1) === 'of' || (v(i - 1) === 'the' && v(i - 2) === 'of'))) {
          const to = { is: 'are', was: 'were', has: 'have' }[b]; rep(i + 1, i + 1, to, 'grammar', 'Plural subject', '“' + a + '” is plural, so we say “' + a + ' ' + to + '”.'); continue;
        }
        if (['everybody', 'everyone', 'nobody', 'somebody', 'someone', 'anybody', 'anyone'].includes(a) && ['are', 'were', 'have'].includes(b)) {
          const to = { are: 'is', were: 'was', have: 'has' }[b]; rep(i + 1, i + 1, to, 'grammar', 'Singular subject', '“' + a + '” is singular: “' + a + ' ' + to + '”.'); continue;
        }
        // there is + plural / there are + a
        if (a === 'there' && (b === 'is' || b === "'s" || b === 'was') && (NUMW[c] || ['many', 'some', 'lots', 'two', 'three', 'several'].includes(c) || (/^\d+$/.test(c) && +c > 1) || SING_OF.has(c) && !UNCOUNT.has(c) && SING_OF.get(c) !== c)) {
          const to = b === 'was' ? 'were' : 'are'; rep(i + 1, i + 1, to, 'grammar', 'There is / there are', 'Use “there ' + to + '” with plural nouns.'); continue;
        }
        if (a === 'there' && (b === 'are' || b === 'were') && (c === 'a' || c === 'an' || c === 'one') && !['lot', 'few', 'couple', 'number', 'lots'].includes(d)) { const to = b === 'were' ? 'was' : 'is'; rep(i + 1, i + 1, to, 'grammar', 'There is / there are', 'Use “there ' + to + '” with one thing.'); continue; }

        // ---- auxiliaries + wrong verb form ----
        // doesn't/didn't/can/will... + verb-s or past  -> base form
        if ((DOAUX.has(a) || isModal(a)) && isW(i + 1)) {
          let j = i + 1;
          if ((a === 'do' || a === 'does' || a === 'did' || MODALS.has(a)) && SUBJ.has(v(j)) && isW(j + 1)) j++;     // Did you went?
          if (v(j) === 'not' && isW(j + 1)) j++;
          if (MID_ADV.has(v(j)) && isW(j + 1)) j++;
          const vb = v(j);
          const base = (THIRD.has(vb) && !BASE.has(vb)) ? THIRD.get(vb) : (PAST.has(vb) && !BASE.has(vb) && vb !== 'were' && vb !== 'was') ? PAST.get(vb) : null;
          if (base) {
            const aw = /'ll$/.test(a) ? 'will' : /'d$/.test(a) ? 'would' : a;
            rep(j, j, keepCase(j, base), 'grammar', 'Base form after “' + aw + '”', 'After “' + aw + '” the verb stays in its base form (no -s, no past): “' + base + '”.'); continue;
          }
          if (MODALS.has(a) && vb === 'to' && j === i + 1 && isBase(v(j + 1)) && !(a === 'ought')) {
            rep(j, j, '', 'grammar', 'No “to” after “' + a + '”', 'After can, must, should, will… we don’t use “to”: “' + a + ' ' + v(j + 1) + '”.', { del: true }); continue;
          }
        }
        // to + past / to + goes
        if (a === 'to' && isW(i + 1) && SAFE_AFTER_TO.has(PAST.get(b) || THIRD.get(b) || '') && !BASE.has(b) && !['left', 'found', 'saw', 'felt', 'fell', 'bore', 'lay'].includes(b) && (THIRD.has(b) || !PP.has(b) || ['went', 'ate', 'came', 'took', 'gave', 'did', 'wrote', 'spoke', 'drove', 'flew', 'swam', 'ran', 'sang', 'drank', 'knew', 'grew', 'threw', 'chose', 'broke', 'forgot', 'bought', 'brought', 'thought', 'taught', 'caught', 'sold', 'told', 'slept', 'met', 'sent', 'spent', 'built', 'sat', 'stood', 'understood', 'won', 'paid', 'made', 'said', 'heard', 'had', 'got', 'became', 'began'].includes(b))) {
          const base = PAST.get(b) || THIRD.get(b);
          rep(i + 1, i + 1, base, 'grammar', 'Base form after “to”', 'After “to” we use the base form of the verb: “to ' + base + '”.'); continue;
        }

        // ---- be + base verb: "I am agree", "She is go" ----
        if ((a === 'am' || a === "i'm" || ((a === 'is' || a === 'are') && SUBJ.has(prevWord(i)) && prevWord(i) !== 'it')) && (a === "i'm" || SUBJ.has(prevWord(i) || 'i')) && isBase(b) && !NOUNISH.has(b) && !['like', 'be', 'have', 'do', 'used', 'set', 'cut', 'put', 'let', 'read', 'open', 'close', 'clean', 'free', 'light', 'cost', 'last', 'own', 'mean', 'fine', 'kind', 'present', 'double', 'empty', 'free', 'wrong', 'right', 'tired', 'sure', 'ready', 'ok'].includes(b) && !ADJ.has(b)) {
          const subj = a === "i'm" ? 'i' : (prevWord(i) || 'i');
          const vb = SUBJ3.has(subj) ? third(b) : b;
          if (a === "i'm") { rep(i, i + 1, 'I ' + b, 'grammar', b === 'agree' || b === 'disagree' ? '“agree” is a verb' : 'Two verbs together', b === 'agree' || b === 'disagree' ? 'In English “agree” is a verb, so we don’t use “am”: “I agree”.' : 'Use “I ' + b + '” or “I’m ' + ingOf(b) + '”.', { alts: ["I'm " + ingOf(b)] }); continue; }
          if (b === 'agree' || b === 'disagree') { rep(i, i + 1, vb, 'grammar', '“agree” is a verb', 'In English “agree” is a verb, so we don’t use “am/is/are”: “I agree”.'); continue; }
          rep(i, i + 1, vb, 'grammar', 'Two verbs together', 'Use the present simple (“' + (subj === 'i' ? 'I' : subj) + ' ' + vb + '”) or the present continuous (“' + (subj === 'i' ? 'I' : subj) + ' ' + a + ' ' + ingOf(b) + '”).', { alts: [a + ' ' + ingOf(b)] }); continue;
        }

        // ---- missing words ----
        // I going / she playing  ->  I am going
        if (SUBJ.has(a) && ING.has(b) && !objContext(i) && !DOAUX.has(prevWord(i)) && !isModal(prevWord(i)) && !BE_AUX[prevWord(i)] && (!(a === 'it' || a === 'you') || startOf(i))) {
          if (!['being'].includes(b)) {
            const be = a === 'i' ? 'am' : SUBJ3.has(a) ? 'is' : 'are';
            if (pastCtx) { const pb = (a === 'i' || SUBJ3.has(a)) ? 'was' : 'were'; ins(i + 1, pb, 'missing', 'Missing verb “to be”', 'The continuous form needs “to be” + -ing: “' + (a === 'i' ? 'I' : a) + ' ' + pb + ' ' + b + '”.'); }
            else ins(i + 1, be, 'missing', 'Missing verb “to be”', 'The present continuous needs “am / is / are” + -ing: “' + (a === 'i' ? 'I' : a) + ' ' + be + ' ' + b + '”.');
            continue;
          }
        }
        // she happy / he very tired  ->  she is happy
        if (SUBJ.has(a) && (ADJ.has(b) && !anyVerbForm(b) || (['very', 'so', 'too', 'really'].includes(b) && ADJ.has(c))) && !objContext(i) && !['light', 'free', 'clean', 'open', 'close', 'like', 'free', 'empty', 'dry'].includes(b) && (a !== 'it' && a !== 'you' || startOf(i))) {
          if (!(b === 'really' && !ADJ.has(c)) && !(b === 'so' && !ADJ.has(c))) {
            const be = pastCtx ? ((a === 'i' || SUBJ3.has(a)) ? 'was' : 'were') : (a === 'i' ? 'am' : SUBJ3.has(a) ? 'is' : 'are');
            ins(i + 1, be, 'missing', 'Missing verb “to be”', 'Adjectives need the verb “to be”: “' + (a === 'i' ? 'I' : a) + ' ' + be + ' ' + (b === 'very' || b === 'so' || b === 'too' || b === 'really' ? b + ' ' + c : b) + '”.');
            continue;
          }
        }
        // I very like  -> I really like
        if (a === 'very' && SUBJ.has(prevWord(i)) && (isBase(b) || THIRD.has(b) || PAST.has(b))) { rep(i, i, keepCase(i, 'really'), 'order', '“very” + verb', 'We don’t put “very” before a verb. Say “I really like it” or “I like it very much”.', { alts: ['(… very much)'] }); continue; }
        // he teacher / she doctor -> he is a teacher
        if (SUBJ.has(a) && PROF.has(b) && !objContext(i)) { const be = a === 'i' ? 'am' : SUBJ3.has(a) ? 'is' : 'are'; ins(i + 1, be + ' ' + (/^[aeiou]/.test(b) ? 'an' : 'a'), 'missing', 'Missing words', 'Say “' + (a === 'i' ? 'I' : a) + ' ' + be + ' ' + (/^[aeiou]/.test(b) ? 'an ' : 'a ') + b + '”.'); continue; }
        // is/am/was + profession without article
        if (['is', 'am', 'was', "'m", "'s"].includes(a) && PROF.has(b) && !DET.has(b) && v(i + 2) !== 's') { ins(i + 1, /^[aeiou]/.test(b) ? 'an' : 'a', 'missing', 'Missing article', 'Before a job we use “a” or “an”: “a ' + b + '”, “an engineer”.'); continue; }
        // I have car  -> a car
        if (['have', 'has', 'had', 'buy', 'bought', 'want', 'need', 'got', 'see', 'saw'].includes(a) && (SUBJ.has(prevWord(i)) || prevWord(i) === "'ve" || MODALS.has(prevWord(i))) ) {
          let j = i + 1; if (ADJ.has(v(j)) && isW(j + 1)) j++;
          const n = v(j);
          if (COUNT[n] && !NO_ART_RULE.has(n) && !DET.has(v(i + 1)) && T[j].k === 'w' && !(isW(j + 1) && (COUNT[v(j + 1)] || SING_OF.has(v(j + 1))))) {
            const art = /^[aeiou]/.test(v(i + 1)) && !AN_EXC.has(v(i + 1)) && !AN_EXC_RE.test(v(i + 1)) ? 'an' : 'a';
            ins(i + 1, art, 'missing', 'Missing article', 'One countable thing needs “a/an”: “' + art + ' ' + text.slice(T[i + 1].s, T[j].e) + '”.'); continue;
          }
        }
        // I want go -> want to go ; I would like eat -> to eat
        if (['want', 'wants', 'wanted', 'need', 'needs', 'needed', 'decide', 'decided', 'hope', 'hoped', 'plan', 'planned', 'try', 'tried', 'learn', 'learned', 'refuse', 'refused', 'promise', 'promised', 'forget', 'forgot', 'choose', 'chose'].includes(a) &&
            (SUBJ.has(prevWord(i)) || DOAUX.has(prevWord(i)) || isModal(prevWord(i)) || prevWord(i) === 'to' || PERSON3.has(prevWord(i))) && isW(i + 1) && b !== 'have' &&
            (SAFE_AFTER_TO.has(b) && !NOUNISH.has(b) || (/^(want|decide|hope|try|tried|plan)/.test(a) && isBase(b) && !WANT_OK_NOUN.has(b) && !SAME_PAST.has(b) && isW(i + 2) && (DET.has(c) || isUpper(T[i + 2].t) || isName(c) || ['football', 'tennis', 'games', 'music', 'with', 'in', 'outside', 'basketball', 'the'].includes(c))))) {
          ins(i + 1, 'to', 'missing', 'Missing “to”', 'After “' + a + '” we use “to” + verb: “' + a + ' to ' + b + '”.'); continue;
        }
        if (a === 'like' && (prevWord(i) === 'would' || prevWord(i) === "'d") && SAFE_AFTER_TO.has(b)) { ins(i + 1, 'to', 'missing', 'Missing “to”', '“would like” is followed by “to” + verb: “would like to ' + b + '”.'); continue; }
        if (['like', 'likes', 'love', 'loves', 'hate', 'hates', 'enjoy', 'enjoys', 'enjoyed', 'finish', 'finished', 'stop', 'stopped'].includes(a) && (SUBJ.has(prevWord(i)) || DOAUX.has(prevWord(i)) || PERSON3.has(prevWord(i))) && prevWord(i) !== 'would' &&
            (SAFE_AFTER_TO.has(b) && !NOUNISH.has(b) || (['play', 'dance', 'cook', 'walk', 'swim', 'travel'].includes(b) && isW(i + 2) && (DET.has(c) || ['football', 'tennis', 'basketball', 'games', 'music', 'with', 'in', 'outside', 'video', 'cards', 'chess'].includes(c))))) {
          const ing = ingOf(b); const ger = /^(enjoy|finish|stop)/.test(a);
          rep(i + 1, i + 1, ing, 'missing', 'Verb + -ing', ger ? 'After “' + a + '” we use the -ing form: “' + a + ' ' + ing + '”.' : 'After “' + a + '” use -ing or “to”: “' + a + ' ' + ing + '” or “' + a + ' to ' + b + '”.', { alts: ger ? [] : ['to ' + b] }); continue;
        }
        if (/^enjoy/.test(a) && b === 'to' && isBase(c)) { rep(i + 1, i + 2, ingOf(c), 'grammar', 'enjoy + -ing', 'After “enjoy” we use the -ing form: “enjoy ' + ingOf(c) + '”.'); continue; }
        // go school / went the park -> go to
        const goForm = ['go', 'goes', 'went', 'going', 'gone', 'come', 'comes', 'came', 'coming', 'travel', 'travelled', 'traveled', 'return', 'returned', 'walk', 'walked', 'drive', 'drove', 'run', 'ran', 'fly', 'flew'];
        if (goForm.includes(a) && isW(i + 1)) {
          if (b === 'school' || b === 'bed' || b === 'church' || b === 'college' || b === 'university') { ins(i + 1, 'to', 'missing', 'Missing “to”', 'We say “' + a + ' to ' + b + '”.'); continue; }
          if (['the', 'my', 'a'].includes(b) && PLACES.has(c)) { ins(i + 1, 'to', 'missing', 'Missing “to”', 'To show where you go, use “to”: “' + a + ' to ' + b + ' ' + c + '”.'); continue; }
          if (isUpper(T[i + 1].t) && !startOf(i + 1) && T[i + 1].t !== 'I' && (isName(b) || CAP_WORDS[b]) && !['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].includes(b)) { ins(i + 1, 'to', 'missing', 'Missing “to”', 'Before a place, use “to”: “' + a + ' to ' + T[i + 1].t + '”.'); continue; }
          if (b === 'to' && ['home', 'there', 'here', 'abroad', 'downtown', 'upstairs', 'downstairs', 'outside', 'inside'].includes(c)) { rep(i + 1, i + 1, '', 'grammar', 'No “to” before “' + c + '”', 'We say “' + a + ' ' + c + '” without “to”.', { del: true }); continue; }
        }
        if (['listen', 'listens', 'listened', 'listening'].includes(a) && isW(i + 1) && b !== 'to' && (DET.has(b) || ['music', 'me', 'him', 'her', 'us', 'them', 'it', 'you', 'radio', 'songs'].includes(b))) { ins(i + 1, 'to', 'missing', 'listen to', 'We always say “listen to” something: “' + a + ' to ' + b + '”.'); continue; }
        if (['wait', 'waits', 'waited', 'waiting'].includes(a) && ['me', 'him', 'her', 'us', 'them', 'you'].includes(b)) { ins(i + 1, 'for', 'missing', 'wait for', 'We say “wait for someone”: “' + a + ' for ' + b + '”.'); continue; }
        if (['explain', 'explains', 'explained'].includes(a) && ['me', 'him', 'her', 'us', 'them'].includes(b)) { ins(i + 1, 'to', 'missing', 'explain to', 'We say “explain something to someone”, e.g. “explain it to me” or “explain to me…”.'); continue; }
        if (a === 'a' && b === 'lot' && isW(i + 2) && (SING_OF.has(c) || UNCOUNT.has(c) || c === 'people' || c === 'friends') ) { ins(i + 2, 'of', 'missing', 'a lot of', 'Before a noun we say “a lot of”: “a lot of ' + c + '”.'); continue; }
        if (startOf(i) && (a === 'is' || a === 'was') && !sentenceEndsQ && isW(i + 1) && (ING.has(b) || ADJ.has(b) || ['very', 'so', 'too', 'really'].includes(b))) { rep(i, i, 'It ' + a, 'missing', 'Missing subject', 'English sentences need a subject: “It ' + a + ' ' + b + '…”.', { subj: true }); continue; }
        if (startOf(i) && a === 'am' && !sentenceEndsQ) { rep(i, i, 'I am', 'missing', 'Missing subject', 'English sentences need a subject: “I am…”.', { subj: true }); continue; }
        // questions without auxiliary: Where you live?  -> Where do you live?
        if (startOf(i) && WH.has(a) && a !== 'who' && sentenceEndsQ && SUBJ.has(b) && isW(i + 2)) {
          const vb = c; let aux = null, newV = null;
          if (isBase(vb) && vb !== 'be' && !MODALS.has(vb)) { aux = SUBJ3.has(b) ? 'does' : 'do'; newV = vb; }
          else if (THIRD.has(vb) && !BASE.has(vb) && vb !== 'is') { aux = 'does'; newV = THIRD.get(vb); }
          else if (PAST.has(vb) && !BASE.has(vb) && vb !== 'was' && vb !== 'were') { aux = 'did'; newV = PAST.get(vb); }
          if (aux) { rep(i + 1, i + 2, aux + ' ' + text.slice(T[i + 1].s, T[i + 1].e) + ' ' + newV, 'order', 'Question word order', 'Questions need an auxiliary before the subject: “' + capFirst(a) + ' ' + aux + ' ' + b + ' ' + newV + '…?”'); continue; }
          if (['is', 'are', 'am', 'was', 'were', 'can', 'will', 'could', 'should', 'would', 'have', 'has'].includes(vb)) { rep(i + 1, i + 2, vb + ' ' + T[i + 1].t, 'order', 'Question word order', 'In a question, the verb comes before the subject: “' + capFirst(a) + ' ' + vb + ' ' + b + '…?”'); continue; }
        }
        // Why you didn't come?  -> Why didn't you come?
        if (startOf(i) && WH.has(a) && sentenceEndsQ && SUBJ.has(b) && (DOAUX.has(c) || ["can't", "won't", "isn't", "aren't"].includes(c))) { rep(i + 1, i + 2, T[i + 2].t + ' ' + T[i + 1].t, 'order', 'Question word order', 'In a question, the auxiliary comes before the subject: “' + capFirst(a) + ' ' + c + ' ' + b + '…?”'); continue; }
        // Can you tell me where is the station?  -> where the station is
        if (WH.has(a) && !startOf(i) && ['me', 'know', 'wonder', 'understand', 'sure', 'remember'].includes(prevWord(i)) && ['is', 'are', 'was', 'were'].includes(b) && DET.has(c) && isW(i + 3) && (i + 4 >= T.length || T[i + 4].k === 'p')) {
          rep(i + 1, i + 3, text.slice(T[i + 2].s, T[i + 3].e) + ' ' + T[i + 1].t, 'order', 'Indirect question', 'Inside a sentence, a question uses normal word order: “where ' + c + ' ' + d + ' ' + b + '”.'); continue;
        }

        // ---- word order ----
        // I go always to school -> I always go
        if (SUBJ.has(a) && isW(i + 1) && FREQ.has(c) && isW(i + 2) && (isBase(b) || THIRD.has(b) || PAST.has(b)) && !['be', 'is', 'am', 'are', 'was', 'were', 'have', 'has', 'had', 'do', 'does', 'did'].includes(b) && !MODALS.has(b) && isW(i + 3)) {
          rep(i + 1, i + 2, T[i + 2].t + ' ' + T[i + 1].t, 'order', 'Adverb position', 'Words like always, usually, never go before the main verb: “' + (a === 'i' ? 'I' : a) + ' ' + c + ' ' + b + '”.'); continue;
        }
        // I like very much football -> I like football very much
        if (['like', 'likes', 'love', 'loves', 'enjoy', 'enjoys', 'liked', 'loved', 'enjoyed'].includes(a) && b === 'very' && c === 'much' && isW(i + 3)) {
          let j = i + 3; while (j + 1 < T.length && T[j + 1].k !== 'p') j++;
          rep(i + 1, j, text.slice(T[i + 3].s, T[j].e) + ' very much', 'order', 'Word order', '“very much” goes after the thing you like: “' + a + ' ' + text.slice(T[i + 3].s, T[j].e) + ' very much”.'); continue;
        }
        // a car red -> a red car
        if (DET.has(a) && COUNT[b] && ADJ.has(c) && !['paint', 'painted', 'make', 'made', 'keep', 'kept', 'turn', 'turned', 'find', 'found', 'leave', 'left', 'get', 'got', 'dye', 'dyed'].includes(prevWord(i)) && (i + 3 >= T.length || T[i + 3].k === 'p' || ['and', 'but', 'with', 'in', 'on', 'at', 'because'].includes(d)) && !['enough', 'old', 'late', 'early', 'free', 'ready', 'busy', 'full', 'empty', 'open', 'closed', 'fine', 'sure', 'sick', 'ill', 'afraid', 'hungry', 'thirsty', 'tired', 'happy', 'sad', 'angry'].includes(c)) {
          rep(i + 1, i + 2, T[i + 2].t + ' ' + T[i + 1].t, 'order', 'Adjective position', 'In English the adjective comes before the noun: “' + a + ' ' + c + ' ' + b + '”.'); continue;
        }
        // enough big -> big enough
        if (a === 'enough' && ADJ.has(b) && !COUNT[c] && !UNCOUNT.has(c)) { rep(i, i + 1, T[i + 1].t + ' enough', 'order', 'Word order with “enough”', '“enough” goes after an adjective: “' + b + ' enough”.'); continue; }

        // ---- comparatives ----
        if ((a === 'more' || a === 'most') && (COMPAR.has(b) && b !== 'more' && b !== 'less' && b !== 'other' && b !== 'rather' && b !== 'fewer' || /^(best|worst|biggest|smallest|easiest|oldest|tallest|nicest|fastest|cheapest)$/.test(b))) { rep(i, i + 1, T[i + 1].t, 'grammar', 'Double comparative', '“' + b + '” is already a comparative/superlative, so remove “' + a + '”.'); continue; }
        if (a === 'more' && SHORT_ADJ[b] && c === 'than') { const cmp = SHORT_ADJ[b].split('|')[0]; rep(i, i + 1, cmp, 'grammar', 'Comparative', 'Short adjectives take -er: “' + cmp + ' than”.'); continue; }
        if (a === 'more' && (b === 'good' || b === 'bad') && (c === 'than' || !isW(i + 2))) { const cmp = b === 'good' ? 'better' : 'worse'; rep(i, i + 1, cmp, 'grammar', 'Comparative', 'The comparative of “' + b + '” is “' + cmp + '”.'); continue; }
        if (a === 'the' && b === 'most' && SHORT_ADJ[c]) { const sup = SHORT_ADJ[c].split('|')[1]; rep(i + 1, i + 2, sup, 'grammar', 'Superlative', 'Short adjectives take -est: “the ' + sup + '”.'); continue; }
        if (COMPAR.has(a) && b === 'then' && isW(i + 2) && (SUBJ.has(c) || DET.has(c) || ['me', 'him', 'her', 'us', 'them', 'mine', 'yours', 'before', 'ever', 'usual'].includes(c) || /^\d/.test(c) || isName(c))) { rep(i + 1, i + 1, 'than', 'grammar', 'than / then', 'To compare we use “than” (with an a). “then” means “after that”.'); continue; }
        if (a === 'as' && ADJ.has(b) && c === 'than') { rep(i + 2, i + 2, 'as', 'grammar', 'as … as', 'We say “as ' + b + ' as”.'); continue; }

        // ---- determiners & plurals ----
        if (a === 'a' || a === 'an') {
          if (isW(i + 1)) {
            const w = b; const vowel = /^[aeiou]/.test(w) && !AN_EXC.has(w) && !AN_EXC_RE.test(w) || A_EXC.has(w) || /^(hono|hour|heir)/.test(w);
            const acr = T[i + 1].t.length > 1 && T[i + 1].t === T[i + 1].t.toUpperCase();
            if (acr || ['is', 'was', 'and', 'or'].includes(w)) { /* letters / acronyms: skip */ }
            else if (a === 'a' && vowel && T[i].t.length === 1) { rep(i, i, keepCase(i, 'an'), 'grammar', 'a / an', 'Use “an” before a vowel sound: “an ' + T[i + 1].t + '”.'); continue; }
            else if (a === 'an' && !vowel && /^[a-z]/.test(w)) { rep(i, i, keepCase(i, 'a'), 'grammar', 'a / an', 'Use “a” before a consonant sound: “a ' + T[i + 1].t + '”.'); continue; }
            else if (UNCOUNT.has(b) && ['advice', 'information', 'homework', 'furniture', 'luggage', 'knowledge', 'news', 'equipment', 'bread'].includes(b)) { rep(i, i, keepCase(i, 'some'), 'grammar', 'Uncountable noun', '“' + b + '” is uncountable: say “some ' + b + '” or “a piece of ' + b + '”.', { alts: ['a piece of'] }); continue; }
          }
        }
        if ((NUMW[a] || (/^\d+$/.test(a) && +a > 1)) && !['a', 'an'].includes(prevWord(i)) && isW(i + 1) && PLURAL_OF.has(b) && PLURAL_OF.get(b) !== b && !(a === 'few' && prevWord(i) === 'a' && false) && v(i + 2) !== "'s" && !(/^\d+$/.test(a) && (b === 'year' || b === 'day' || b === 'hour' || b === 'week' || b === 'month' || b === 'minute') && v(i + 2) === 'old')) {
          const pl = PLURAL_OF.get(b);
          if (a === 'these' || a === 'those') rep(i + 1, i + 1, pl, 'grammar', 'Plural', '“' + a + '” is plural: “' + a + ' ' + pl + '” (or “' + (a === 'these' ? 'this' : 'that') + ' ' + b + '”).', { alts: [] });
          else rep(i + 1, i + 1, pl, 'grammar', 'Plural', 'More than one → plural noun: “' + a + ' ' + pl + '”.');
          continue;
        }
        if ((a === 'this' || (a === 'that' && (startOf(i) || PREP.has(prevWord(i))))) && SING_OF.has(b) && SING_OF.get(b) !== b && isW(i + 1) && !(isW(i + 2) && (BASE.has(c) && !SUBJ.has(c) && a === 'that'))) {
          const to = a === 'this' ? 'these' : 'those'; rep(i, i, keepCase(i, to), 'grammar', 'this / these', 'With a plural noun use “' + to + '”: “' + to + ' ' + b + '”.'); continue;
        }
        if ((a === 'every' || a === 'each') && SING_OF.has(b) && SING_OF.get(b) !== b && !UNCOUNT.has(b) && b !== 'people') { rep(i + 1, i + 1, SING_OF.get(b), 'grammar', '“' + a + '” + singular', 'After “' + a + '” the noun is singular: “' + a + ' ' + SING_OF.get(b) + '”.'); continue; }
        if (['am', 'is', 'are', "i'm", "he's", "she's", 'was', 'were'].includes(a) && (/^\d+$/.test(b) || ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].includes(b)) && c === 'years' && (!isW(i + 3) || ['and', 'but', 'so'].includes(d))) {
          add({ s: T[i + 2].e, e: T[i + 2].e, from: '', to: ' old', cat: 'missing', title: 'Age', msg: 'For age we say “' + b + ' years old”.', ins: true }); continue;
        }
        if (a === 'in' && b === 'the' && (c === 'weekend' || c === 'weekends')) { rep(i, i, keepCase(i, 'at'), 'grammar', 'at / on the weekend', 'We say “at the weekend” (British) or “on the weekend” (American).', { alts: ['on'] }); continue; }
        if (startOf(i) && ['my', 'his', 'her', 'our', 'their', 'your', 'the'].includes(a) && PERSON3.has(b) && ['he', 'she'].includes(c) && isW(i + 3)) { add({ s: T[i + 1].e, e: T[i + 2].e, from: text.slice(T[i + 1].e, T[i + 2].e), to: '', cat: 'grammar', title: 'Double subject', msg: 'The subject is already “' + a + ' ' + b + '”, so remove “' + c + '”.' }); continue; }
        if (a === 'much' && SING_OF.has(b) && SING_OF.get(b) !== b && !UNCOUNT.has(b) && b !== 'more' && prevWord(i) !== 'very') { rep(i, i, keepCase(i, 'many'), 'grammar', 'much / many', 'Use “many” with countable plurals: “many ' + b + '”.'); continue; }
        if (a === 'many' && ['money', 'water', 'time', 'information', 'advice', 'homework', 'bread', 'milk', 'sugar', 'rice', 'music', 'traffic', 'work', 'furniture'].includes(b)) { rep(i, i, keepCase(i, 'much'), 'grammar', 'much / many', '“' + b + '” is uncountable: use “much” (or “a lot of”).', { alts: ['a lot of'] }); continue; }

        // ---- confusing words / collocations ----
        if (['could', 'would', 'should', 'must', 'might'].includes(a) && b === 'of' && (PP.has(c) || PAST.has(c))) { rep(i + 1, i + 1, 'have', 'grammar', '“' + a + ' have”', 'We write “' + a + ' have” (it sounds like “' + a + ' of”).'); continue; }
        if (a === 'to' && ((['much', 'many'].includes(b) && (!isW(i + 2) || ['for', 'and', 'but', 'to'].includes(c))) ||
            (['big', 'small', 'late', 'early', 'hot', 'cold', 'difficult', 'easy', 'expensive', 'tired', 'long', 'fast', 'slow', 'young', 'old', 'busy', 'heavy', 'hard', 'loud', 'far'].includes(b) && ['is', 'am', 'are', 'was', 'were', 'be', "it's", "that's", "i'm", "you're", "he's", "she's", "we're", "they're", 'feel', 'feels', 'felt', 'look', 'looks', 'looked', 'seem', 'seems', 'seemed', 'get', 'got', 'became', 'very'].includes(prevWord(i))))) { rep(i, i, 'too', 'spelling', 'to / too', '“too” (two o’s) means “more than enough”: “too ' + b + '”.'); continue; }
        if (a === 'its' && ['a', 'an', 'the', 'not', 'very', 'so', 'too', 'raining', 'time', 'cold', 'hot', 'sunny', 'late', 'ok', 'okay', 'my', 'your', 'important', 'easy', 'difficult', 'true', 'nice', 'beautiful'].includes(b) && !(b === 'own')) { rep(i, i, keepCase(i, "it's"), 'punctuation', 'its / it’s', '“it’s” = “it is”. “its” shows possession (the dog wagged its tail).'); continue; }
        if (a === 'your' && (['welcome', 'right', 'wrong', 'a', 'an', 'the', 'not', 'very', 'so', 'too', 'late', 'beautiful', 'nice', 'kind', 'amazing', 'going', 'coming'].includes(b)) && !(b === 'right' && ['hand', 'side', 'leg', 'arm', 'eye', 'foot'].includes(c))) { rep(i, i, keepCase(i, "you're"), 'punctuation', 'your / you’re', '“you’re” = “you are”. “your” shows possession (your book).'); continue; }
        if (a === 'their' && ['is', 'are', 'was', 'were'].includes(b)) { rep(i, i, keepCase(i, 'there'), 'spelling', 'their / there', '“There is / there are” is written t-h-e-r-e. “their” means “belonging to them”.'); continue; }
        if ((a === 'there' || a === "they're") && isW(i + 1) && (COUNT[b] || SING_OF.has(b) || ['parents', 'family', 'names', 'name', 'homework'].includes(b)) && !/^(day|days|week|weeks|year|years|month|months|hour|hours|minute|minutes)$/.test(b) &&
            (startOf(i) || ((anyVerbForm(prevWord(i)) || ['with', 'about', 'for', 'of'].includes(prevWord(i))) && !['go', 'goes', 'went', 'going', 'gone', 'live', 'lives', 'lived', 'living', 'stay', 'stays', 'stayed', 'be', 'is', 'are', 'was', 'were', 'been', 'get', 'got', 'come', 'came', 'over', 'out', 'up', 'in', 'from', 'sit', 'sat', 'stand', 'stood', 'work', 'worked', 'arrive', 'arrived'].includes(prevWord(i))))) {
          rep(i, i, keepCase(i, 'their'), 'spelling', 'their / there', '“their” = belonging to them (their house). “there” = a place.'); continue;
        }
        if (['make', 'makes', 'made', 'making'].includes(a) && (b === 'homework' || (['my', 'your', 'his', 'her', 'our', 'their', 'the'].includes(b) && (c === 'homework' || c === 'exercises' || c === 'shopping')) || b === 'sport' || b === 'sports' || b === 'exercise')) { const to = { make: 'do', makes: 'does', made: 'did', making: 'doing' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'do / make', 'We say “do homework”, “do sport”, “do exercise”.'); continue; }
        if (['do', 'does', 'did', 'doing'].includes(a) && !SUBJ.has(b) && (b === 'mistakes' || ((b === 'a' || b === 'many' || b === 'some' || b === 'no') && (c === 'mistake' || c === 'mistakes')))) { const to = { do: 'make', does: 'makes', did: 'made', doing: 'making' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'do / make', 'We say “make a mistake”.'); continue; }
        if (['make', 'makes', 'made', 'do', 'does', 'did'].includes(a) && b === 'a' && (c === 'photo' || c === 'picture')) { const to = { make: 'take', makes: 'takes', made: 'took', do: 'take', does: 'takes', did: 'took' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'take a photo', 'We say “take a photo”.'); continue; }
        if (['say', 'says', 'said'].includes(a) && ['me', 'him', 'her', 'us', 'them'].includes(b)) { const to = { say: 'tell', says: 'tells', said: 'told' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'say / tell', 'We “tell someone” something, but “say something (to someone)”.'); continue; }
        if (['learn', 'learns', 'learned', 'learnt'].includes(a) && ['me', 'him', 'her', 'us', 'them'].includes(b)) { const to = { learn: 'teach', learns: 'teaches', learned: 'taught', learnt: 'taught' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'learn / teach', 'The teacher “teaches” you; you “learn”.'); continue; }
        if (['borrow', 'borrows', 'borrowed'].includes(a) && ['me', 'him', 'her', 'us', 'them'].includes(b)) { const to = { borrow: 'lend', borrows: 'lends', borrowed: 'lent' }[a]; rep(i, i, keepCase(i, to), 'grammar', 'borrow / lend', 'You “lend” something to someone; you “borrow” something from someone.'); continue; }
        if (['discuss', 'discusses', 'discussed', 'discussing'].includes(a) && b === 'about') { rep(i + 1, i + 1, '', 'grammar', 'discuss (no “about”)', 'We say “discuss something” without “about”.', { del: true }); continue; }
        if (['married', 'marry'].includes(a) && b === 'with') { rep(i + 1, i + 1, 'to', 'grammar', 'married to', 'We say “married to someone”.'); continue; }
        if (['depend', 'depends', 'depended', 'depending'].includes(a) && (b === 'of' || b === 'from')) { rep(i + 1, i + 1, 'on', 'grammar', 'depend on', 'We say “depend on”.'); continue; }
        if (a === 'interested' && ['by', 'on', 'for', 'at', 'about'].includes(b)) { rep(i + 1, i + 1, 'in', 'grammar', 'interested in', 'We say “interested in”.'); continue; }
        if (['arrive', 'arrives', 'arrived', 'arriving'].includes(a) && b === 'to') { const to = isName(c) || ['london', 'paris', 'town', 'city', 'morocco', 'england', 'france'].includes(c) ? 'in' : 'at'; rep(i + 1, i + 1, to, 'grammar', 'arrive in / at', 'We say “arrive in” a city or country and “arrive at” a building.'); continue; }
        if (a === 'since' && (/^\d+$/.test(b) || ['two', 'three', 'four', 'five', 'six', 'ten', 'many', 'a', 'several'].includes(b)) && ['years', 'days', 'months', 'weeks', 'hours', 'minutes', 'year', 'day', 'month', 'week', 'hour', 'minute'].includes(c)) { rep(i, i, keepCase(i, 'for'), 'grammar', 'for / since', 'Use “for” + a period of time (for 3 years) and “since” + a starting point (since 2020).'); continue; }
        if (a === 'during' && (/^\d+$/.test(b) || ['two', 'three', 'four', 'five', 'ten', 'many', 'several'].includes(b)) && /^(years|days|months|weeks|hours|minutes)$/.test(c)) { rep(i, i, keepCase(i, 'for'), 'grammar', 'for / during', 'Use “for” + how long: “for ' + b + ' ' + c + '”.'); continue; }
        if (['on', 'at'].includes(a) && b === 'the' && ['morning', 'afternoon', 'evening'].includes(c) && !['of'].includes(d)) { rep(i, i, keepCase(i, 'in'), 'grammar', 'in the morning', 'We say “in the morning / afternoon / evening” (but “at night”).'); continue; }
        if (a === 'in' && (b === 'night')) { rep(i, i, keepCase(i, 'at'), 'grammar', 'at night', 'We say “at night”.'); continue; }
        if ((a === 'in' || a === 'at') && ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'mondays', 'tuesdays', 'wednesdays', 'thursdays', 'fridays', 'saturdays', 'sundays'].includes(b)) { rep(i, i, keepCase(i, 'on'), 'grammar', 'on + day', 'We use “on” with days: “on ' + capFirst(b) + '”.'); continue; }
        if (a === 'in' && /^\d{1,2}(:\d\d)?$/.test(b) && (c === "o'clock" || c === 'o' || c === 'am' || c === 'pm' || /:/.test(b))) { rep(i, i, keepCase(i, 'at'), 'grammar', 'at + time', 'We use “at” with clock times: “at ' + b + (c ? ' ' + T[i + 2].t : '') + '”.'); continue; }
        if (a === 'the' && b === 'most' && isW(i + 2) && v(i + 3) === 'of' && v(i + 4) === 'the' && ['world', 'class', 'school', 'family', 'city', 'country', 'team'].includes(v(i + 5))) { rep(i + 3, i + 3, 'in', 'grammar', 'superlative + in', 'After a superlative we say “in the world / in the class”.'); continue; }
        if (/est$/.test(a) && b === 'of' && c === 'the' && ['world', 'class', 'school', 'family', 'city', 'country', 'team'].includes(d) && v(i - 1) === 'the') { rep(i + 1, i + 1, 'in', 'grammar', 'superlative + in', 'After a superlative we say “in the ' + d + '”.'); continue; }
        if (SUBJ.has(a) && ['have', 'has'].includes(b) && (/^\d+$/.test(c) || ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].includes(c)) && d === 'years' && (!isW(i + 4) || v(i + 4) === 'old')) {
          const be = a === 'i' ? 'am' : SUBJ3.has(a) ? 'is' : 'are'; const hasOld = v(i + 4) === 'old';
          rep(i + 1, hasOld ? i + 4 : i + 3, be + ' ' + T[i + 2].t + ' years old', 'grammar', 'Age', 'In English we use “to be” for age: “' + (a === 'i' ? 'I' : a) + ' ' + be + ' ' + c + ' years old”.'); continue;
        }
        if (a === "it's" && b === 'depend') { rep(i, i + 1, keepCase(i, 'it depends'), 'grammar', 'it depends', 'We say “it depends (on …)”.'); continue; }
        if (a === 'everyday' && (!isW(i + 1) || ['i', 'we', 'he', 'she', 'they', 'you', 'and', 'but', 'at', 'in'].includes(b))) { rep(i, i, 'every day', 'spelling', 'every day / everyday', '“every day” (two words) means “each day”. “everyday” is an adjective (everyday life).'); continue; }
        if (a === "don't" && isW(i + 1) && ['know', 'have', 'see', 'want', 'need', 'like', 'understand'].includes(b) && ['nothing', 'nobody', 'nowhere', 'never'].includes(c)) { const to = { nothing: 'anything', nobody: 'anybody', nowhere: 'anywhere', never: 'ever' }[c]; rep(i + 2, i + 2, to, 'grammar', 'Double negative', 'Use only one negative word: “don’t ' + b + ' ' + to + '”.'); continue; }

        // ---- repeated word ----
        if (b && a === b && isW(i + 1) && !['that', 'had', 'very', 'bye', 'no', 'ha', 'so', 'is', 'do', 'well', 'really', 'more', 'many'].includes(a) && T[i + 1].s - T[i].e <= 2) { add({ s: T[i].e, e: T[i + 1].e, from: text.slice(T[i].e, T[i + 1].e), to: '', cat: 'grammar', title: 'Repeated word', msg: 'The word “' + a + '” is written twice.' }); continue; }
      }

      // ---- tense with time words (whole sentence) ----
      if (pastCtx || futCtx || sinceCtx) {
        for (let i = 0; i < T.length; i++) {
          const a = v(i), b = v(i + 1);
          if (!SUBJ.has(a) && !(PERSON3.has(a) && ['my', 'his', 'her', 'the', 'our', 'their', 'your'].includes(v(i - 1)))) continue;
          if (DOAUX.has(v(i - 1)) || MODALS.has(v(i - 1)) || v(i - 1) === 'to' || (a !== 'i' && a !== 'he' && a !== 'she' && a !== 'we' && a !== 'they' && objContext(i) && !PERSON3.has(a))) continue;
          let j = i + 1; if (MID_ADV.has(v(j)) && isW(j + 1)) j++;
          const vb = v(j); if (!isW(j)) continue;
          if (issues.some(x => x.s <= T[j].s && x.e >= T[j].e && x.s !== x.e)) continue;     // already corrected
          const base = BASE.has(vb) ? vb : (THIRD.has(vb) ? THIRD.get(vb) : null);
          if (pastCtx && base && !SAME_PAST.has(base) && vb !== 'will' && !(['am', 'is', 'are'].includes(vb))) {
            const p = pastOf(base); rep(j, j, p, 'grammar', 'Past simple', 'This sentence talks about the past (' + (raw.match(PAST_MARK) || [''])[0] + '), so use the past simple: “' + p + '”.'); continue;
          }
          if (pastCtx && ['am', 'is', 'are'].includes(vb) && !ING.has(v(j + 1)) && v(j + 1) !== 'going') { const p = (vb === 'are') ? 'were' : 'was'; rep(j, j, p, 'grammar', 'Past simple', 'This sentence talks about the past, so “' + vb + '” becomes “' + p + '”.'); continue; }
          if (futCtx && PAST.has(vb) && !BASE.has(vb) && vb !== 'was' && vb !== 'were') { const b0 = PAST.get(vb); rep(j, j, 'will ' + b0, 'grammar', 'Future', 'This sentence talks about the future, so use “will” + verb (or “am going to”): “will ' + b0 + '”.', { alts: ['am going to ' + b0] }); continue; }
          if (sinceCtx && base && !NOUNISH.has(base) && ['live', 'know', 'study', 'work', 'be', 'have', 'learn', 'play', 'teach', 'like', 'love'].includes(base) && vb !== 'have' && vb !== 'has') {
            const aux = SUBJ3.has(a) || PERSON3.has(a) ? 'has' : 'have'; const pp = ppOf(base);
            rep(j, j, aux + ' ' + pp, 'grammar', 'Present perfect + since', 'For something that started in the past and continues now, use the present perfect: “' + aux + ' ' + pp + ' … since”.'); continue;
          }
        }
      }

      // ---- sentence start capital + final punctuation ----
      const f = T[firstW];
      if (f && /^[a-z]/.test(f.t) && !(firstW > 0 && /\d/.test(T[firstW - 1].t))) {
        const cover = issues.find(x => x.s <= f.s && x.e >= f.e && !x.ins && x.s !== x.e);
        const insAt = issues.find(x => x.ins && x.s === f.s);
        if (insAt) insAt.to = capFirst(insAt.to);                          // "Is raining" -> "It is raining"
        else if (cover) { if (cover.to && cover.s === f.s) { cover.to = capFirst(cover.to); cover.msg += ' Start the sentence with a capital letter.'; } }
        else add({ s: f.s, e: f.s + 1, from: f.t[0], to: f.t[0].toUpperCase(), cat: 'punctuation', title: 'Capital letter', msg: 'A sentence starts with a capital letter.' });
      }
      const w0 = v(firstW), w1 = v(firstW + 1), w2 = v(firstW + 2);
      const auxLike = w => BE_AUX[w] || DOAUX.has(w) || MODALS.has(w) || ["'s", "isn't", "aren't", "wasn't", "weren't", "can't", "won't", "haven't", "hasn't"].includes(w);
      const isQ = !issues.some(x => x.subj && x.s === T[firstW].s) && (
        (WH.has(w0) && (auxLike(w1) || (['old', 'many', 'much', 'long', 'often', 'far', 'time', 'kind', 'colour', 'color', 'day', 'size', 'big', 'tall'].includes(w1) && auxLike(w2)) || (w0 === 'who' && (THIRD.has(w1) || PAST.has(w1))))) ||
        ((['is', 'are', 'am', 'was', 'were', "isn't", "aren't", "wasn't", "weren't"].includes(w0) && (SUBJ.has(w1) || DET.has(w1) || w1 === 'there')) ||
         ((DOAUX.has(w0) || MODALS.has(w0) || ['have', 'has', "haven't", "hasn't"].includes(w0)) && SUBJ.has(w1))));
      if (lastTok.k !== 'p' || !/[.!?…]/.test(lastTok.t)) {
        const end = (lastTok.k === 'p' && /["”')]/.test(lastTok.t)) ? lastTok.s : lastTok.e;
        if (words.length >= 2) add({ s: end, e: end, from: '', to: isQ ? '?' : '.', cat: 'punctuation', title: isQ ? 'Missing question mark' : 'Missing full stop', msg: isQ ? 'A question ends with a question mark (?).' : 'A sentence ends with a full stop (.), ! or ?.', end: true });
      } else if (lastTok.t === '.' && isQ && !/\b(wonder|know|ask)\b/i.test(raw) && !(T[T.length - 2] && T[T.length - 2].t === '.')) {
        add({ s: lastTok.s, e: lastTok.e, from: '.', to: '?', cat: 'punctuation', title: 'Question mark', msg: 'This sentence is a question, so it ends with “?”.' });
      }
      // However I think -> However, I think
      const fw = v(firstW);
      if (['however', 'therefore', 'moreover', 'furthermore', 'nevertheless', 'firstly', 'secondly', 'unfortunately', 'fortunately'].includes(fw) && T[firstW + 1] && T[firstW + 1].k === 'w') {
        add({ s: T[firstW].e, e: T[firstW].e, from: '', to: ',', cat: 'punctuation', title: 'Comma', msg: 'Put a comma after “' + T[firstW].t + '” at the start of a sentence.' });
      }
    });

    /* 3. tidy up: merge overlaps (keep the more specific grammar issue, carry the spelling note) */
    issues.sort((x, y) => x.s - y.s || (y.e - y.s) - (x.e - x.s));
    const out = [];
    for (const it of issues) {
      if (it.unsure && it.to === it.from) { it.to = it.from; }
      const clash = out.find(o => o.s === o.e ? (it.s === o.s && it.e === o.e && !it.end) : (it.s < o.e && o.s < it.e));
      if (clash) {
        if (clash.cat === 'spelling' || clash.title === 'Capital letter' || clash.title === 'Missing apostrophe') {
          if (it.cat !== 'spelling' && it.s <= clash.s && it.e >= clash.e) { it.msg += ' (Spelling: “' + clash.from + '” → “' + clash.to + '”.)'; out.splice(out.indexOf(clash), 1, it); }
        }
        continue;
      }
      out.push(it);
    }
    out.sort((x, y) => x.s - y.s || (x.ins ? -1 : 1));
    const corrected = apply(text, out);
    return {
      issues: out.map(({ tok, ...rest }) => rest),
      corrected,
      sentences: SENTS.map(S => ({ s: S.s, e: S.e, text: text.slice(S.s, S.e), issues: out.filter(x => x.s >= S.s && x.s <= S.e), corrected: applyRange(text, out, S.s, S.e) }))
    };
  }
  function apply(text, issues) {
    let res = text; const sorted = issues.filter(x => !x.unsure).slice().sort((a, b) => b.s - a.s || ((a.s === a.e) - (b.s === b.e)));
    for (const it of sorted) res = res.slice(0, it.s) + it.to + res.slice(it.e);
    return res.replace(/ {2,}/g, ' ').replace(/ ([,.!?;:])/g, '$1');
  }
  function applyRange(text, issues, s, e) {
    const inside = issues.filter(x => x.s >= s && x.s <= e).map(x => Object.assign({}, x, { s: x.s - s, e: Math.min(x.e, e) - s }));
    return apply(text.slice(s, e), inside).trim();
  }

  /* ---------- comparing a student's correction with the expected one ---------- */
  const CONTR = { "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot', "won't": 'will not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not',
    "couldn't": 'could not', "wouldn't": 'would not', "shouldn't": 'should not', "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "that's": 'that is', "there's": 'there is',
    "i've": 'i have', "you've": 'you have', "we've": 'we have', "they've": 'they have', "i'll": 'i will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "we'll": 'we will', "they'll": 'they will', "i'd": 'i would', "let's": 'let us', "what's": 'what is', "where's": 'where is' };
  function canon(s) {
    return String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”"]/g, '').replace(/\bcan not\b/g, 'cannot')
      .replace(/[a-z]+'[a-z]+/g, w => CONTR[w] || w).replace(/[.!?,;:]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function words(s) { return canon(s).split(' ').filter(Boolean); }
  /* is `answer` an acceptable correction of `expected`? accepts contractions, punctuation and case
     differences, and any other version that keeps the meaning and has no mistakes the checker can find. */
  function acceptable(answer, expected, original) {
    if (!String(answer || '').trim()) return { ok: false };
    if (canon(answer) === canon(expected)) return { ok: true, exact: true };
    const r = check(answer); const real = r.issues.filter(x => !x.unsure && x.cat !== 'punctuation');
    if (real.length) return { ok: false, issues: r.issues };
    const A = words(answer), E = words(expected);
    const setE = new Set(E); const common = A.filter(w => setE.has(w)).length;
    const sim = (2 * common) / (A.length + E.length || 1);
    if (original && canon(answer) === canon(original)) return { ok: false };
    return { ok: sim >= 0.75, similar: sim };
  }

  const api = { check, suggest, inDict, acceptable, canon, sentences, tokenize, _verbs: { third, pastOf, ppOf, ingOf, baseOf } };
  G.MFWriting = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
