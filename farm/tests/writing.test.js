/* Run with:  npm test   (or: node tests/writing.test.js)
   Checks the Writing Orchard checker on sentences with mistakes (must be found and corrected)
   and on correct sentences (must NOT be marked wrong). */
require('../../js/data/words.js');
const W = require('../../js/writing-checker.js');

let pass = 0, fail = 0;
function ok(cond, label, extra) { if (cond) pass++; else { fail++; console.log('  ✗ ' + label + (extra ? '\n      ' + extra : '')); } }

/* [student text, expected corrected text, expected category (optional)] */
const WRONG = [
  ['She go to school every day.', 'She goes to school every day.', 'grammar'],
  ['He play football on Sundays.', 'He plays football on Sundays.', 'grammar'],
  ['My sister like music.', 'My sister likes music.', 'grammar'],
  ['It rain a lot in winter.', 'It rains a lot in winter.', 'grammar'],
  ['She have two cats.', 'She has two cats.', 'grammar'],
  ['He don\'t like apples.', 'He doesn\'t like apples.', 'grammar'],
  ['They plays tennis.', 'They play tennis.', 'grammar'],
  ['I likes pizza.', 'I like pizza.', 'grammar'],
  ['We was at home.', 'We were at home.', 'grammar'],
  ['I is happy.', 'I am happy.', 'grammar'],
  ['People is very kind here.', 'People are very kind here.', 'grammar'],
  ['There is many people in the park.', 'There are many people in the park.', 'grammar'],
  ['She doesn\'t likes coffee.', 'She doesn\'t like coffee.', 'grammar'],
  ['I didn\'t went to school.', 'I didn\'t go to school.', 'grammar'],
  ['Did you saw the film?', 'Did you see the film?', 'grammar'],
  ['He can swims very well.', 'He can swim very well.', 'grammar'],
  ['You must to wear a seat belt.', 'You must wear a seat belt.', 'grammar'],
  ['I am agree with you.', 'I agree with you.', 'grammar'],
  ['Yesterday I go to the market.', 'Yesterday I went to the market.', 'grammar'],
  ['Last week we visit our grandmother.', 'Last week we visited our grandmother.', 'grammar'],
  ['Tomorrow I went to the beach.', 'Tomorrow I will go to the beach.', 'grammar'],
  ['I live here since 2015.', 'I have lived here since 2015.', 'grammar'],
  ['I have a apple.', 'I have an apple.', 'grammar'],
  ['She is an teacher.', 'She is a teacher.', 'grammar'],
  ['I need an umbrella and a orange.', 'I need an umbrella and an orange.', 'grammar'],
  ['I have two cat.', 'I have two cats.', 'grammar'],
  ['This book is more better than that one.', 'This book is better than that one.', 'grammar'],
  ['My house is more big than yours.', 'My house is bigger than yours.', 'grammar'],
  ['She is taller then me.', 'She is taller than me.', 'grammar'],
  ['I have 15 years.', 'I am 15 years old.', 'grammar'],
  ['I am learning English since 3 years.', 'I am learning English for 3 years.', 'grammar'],
  ['He gave me some informations.', 'He gave me some information.', 'grammar'],
  ['I need an advice.', 'I need some advice.', 'grammar'],
  ['I make my homework every evening.', 'I do my homework every evening.', 'grammar'],
  ['She did a mistake.', 'She made a mistake.', 'grammar'],
  ['My childs are at school.', 'My children are at school.', 'grammar'],
  ['I saw beautifuls flowers.', 'I saw beautiful flowers.', 'grammar'],
  ['She is interested on music.', 'She is interested in music.', 'grammar'],
  ['It depends of the weather.', 'It depends on the weather.', 'grammar'],
  ['I could of helped you.', 'I could have helped you.', 'grammar'],
  // missing words
  ['I going to school.', 'I am going to school.', 'missing'],
  ['She playing in the garden.', 'She is playing in the garden.', 'missing'],
  ['She very happy today.', 'She is very happy today.', 'missing'],
  ['I want go home.', 'I want to go home.', 'missing'],
  ['I want play football.', 'I want to play football.', 'missing'],
  ['I go school by bus.', 'I go to school by bus.', 'missing'],
  ['We went the park after lunch.', 'We went to the park after lunch.', 'missing'],
  ['I listen music every day.', 'I listen to music every day.', 'missing'],
  ['He is teacher.', 'He is a teacher.', 'missing'],
  ['I have car.', 'I have a car.', 'missing'],
  ['Is raining today.', 'It is raining today.', 'missing'],
  ['There are a lot people here.', 'There are a lot of people here.', 'missing'],
  ['I like play football.', 'I like playing football.', 'missing'],
  // word order
  ['I go always to school by bike.', 'I always go to school by bike.', 'order'],
  ['I like very much football.', 'I like football very much.', 'order'],
  ['I have a cat black.', 'I have a black cat.', 'order'],
  ['Where you live?', 'Where do you live?', 'order'],
  ['What he wants?', 'What does he want?', 'order'],
  ['Where you are going?', 'Where are you going?', 'order'],
  ['Why you didn\'t come?', 'Why didn\'t you come?', 'order'],
  ['Can you tell me where is the station?', 'Can you tell me where the station is?', 'order'],
  ['The box is not enough big.', 'The box is not big enough.', 'order'],
  // punctuation & capitals
  ['i like apples.', 'I like apples.', 'punctuation'],
  ['she is my friend.', 'She is my friend.', 'punctuation'],
  ['I study english on monday.', 'I study English on Monday.', 'punctuation'],
  ['I like apples', 'I like apples.', 'punctuation'],
  ['Where do you live.', 'Where do you live?', 'punctuation'],
  ['Do you like cats', 'Do you like cats?', 'punctuation'],
  ['How old are you', 'How old are you?', 'punctuation'],
  ['I like apples , bananas and pears .', 'I like apples, bananas and pears.', 'punctuation'],
  ['I was tired.I went to bed.', 'I was tired. I went to bed.', 'punctuation'],
  ['I dont know.', 'I don\'t know.', 'punctuation'],
  ['Its raining.', 'It\'s raining.', 'punctuation'],
  ['However I stayed at home.', 'However, I stayed at home.', 'punctuation'],
  // spelling
  ['I recieved a leter from my freind.', 'I received a letter from my friend.', 'spelling'],
  ['It was a beautifull day becuase it was sunny.', 'It was a beautiful day because it was sunny.', 'spelling'],
  ['I will see you tommorow.', 'I will see you tomorrow.', 'spelling'],
  ['My familly is big.', 'My family is big.', 'spelling'],
  ['The wether is nice.', 'The weather is nice.', 'spelling'],
  ['I go to scool.', 'I go to school.', 'spelling'],
  ['She is my best frend.', 'She is my best friend.', 'spelling'],
  ['It is to late.', 'It is too late.', 'spelling'],
  ['Their is a cat in the garden.', 'There is a cat in the garden.', 'spelling'],
  ['I the the best.', 'I the best.', 'grammar'],
  ['Every days I walk to school.', 'Every day I walk to school.', 'grammar'],
  ['I am 14 years and I live in Rabat.', 'I am 14 years old and I live in Rabat.', 'missing'],
  ['Yesterday I play football and we win.', 'Yesterday I played football and we won.', 'grammar'],
  ['Next summer I want visit London.', 'Next summer I want to visit London.', 'missing'],
  ['My name is karim.', 'My name is Karim.', 'punctuation'],
  ['She gives us a lot homeworks.', 'She gives us a lot of homework.', 'missing'],
  ['My brother he is tall.', 'My brother is tall.', 'grammar'],
];

/* correct sentences — including valid alternatives — must get ZERO issues */
const RIGHT = [
  'She goes to school every day.', 'He reads a book every evening.', 'They play football on Sundays.', 'I like apples, bananas and pears.',
  'Yesterday I went to the market with my mother.', 'He put the book on the table yesterday.', 'She read the whole book last night.', 'I didn\'t go to school yesterday.',
  'Did you see the film?', 'Does she like coffee?', 'Can you help me?', 'Can you help me, please?', 'Where do you live?', 'What is your name?', 'How old are you?', 'What time is it?',
  'Who wants some tea?', 'What a lovely day!', 'How beautiful the garden is!', 'I\'m going to school.', 'I am going to school.', 'It\'s raining.', 'It is raining today.',
  'We were at home.', 'If I were you, I would study more.', 'I wish he were here.', 'Let it go.', 'I saw it rain all day.', 'Make it work.', 'I watched you dance.',
  'I want to go home.', 'I need help.', 'I need sleep.', 'I want some water.', 'I love travel and music.', 'I like swimming.', 'I like to swim.', 'I enjoy reading.',
  'I have a car.', 'I have two cars.', 'I have breakfast at seven.', 'I have school tomorrow.', 'I had chicken for lunch.', 'I need time.', 'She is a teacher.', 'He is an engineer.',
  'An hour is enough.', 'She is an honest girl.', 'He goes to a university in Rabat.', 'It is a useful tool.', 'I saw a European film.', 'I bought an MP3 player.', 'A is the first letter.',
  'This book is better than that one.', 'My house is bigger than yours.', 'She is the tallest girl in the class.', 'I was taller then.', 'We need more good teachers.', 'It is too late.',
  'I talked to many people.', 'I listen to music.', 'I go to school by bus.', 'I go home at five.', 'We went to the park.', 'We went there yesterday.', 'I went to London last year.',
  'I always go to school by bike.', 'I go to the cinema sometimes.', 'She is always late.', 'I have always wanted a dog.', 'I like football very much.', 'I painted the wall white.',
  'The box is big enough.', 'There is enough food.', 'There are many people in the park.', 'There is a lot of traffic.', 'There is fish for dinner.', 'One of the children is sick.',
  'Everyone is happy.', 'People are very kind here.', 'I am 15 years old.', 'I have 15 years of experience.', 'I have lived here since 2015.', 'I have been learning English for 3 years.',
  'He gave me some information.', 'Thanks for the advice.', 'I do my homework every evening.', 'She made a mistake.', 'Take a photo of us.', 'Tell me the truth.', 'Teach me English.',
  'My children are at school.', 'I saw beautiful flowers.', 'She is interested in music.', 'It depends on the weather.', 'I could have helped you.', 'Your book is on the table.',
  'You\'re welcome.', 'Their house is big.', 'There is a cat in the garden.', 'They\'re my friends.', 'The dog wagged its tail.', 'I live there with my parents.', 'I lived there two years.',
  'Sara plays tennis.', 'Youssef is my friend.', 'My sister likes music.', 'Tom and I are friends.', 'I study English on Monday.', 'I bought a red car.', 'He found a little cat.',
  'Can you tell me where the station is?', 'I know where she is.', 'However, I stayed at home.', 'My favourite colour is blue.', 'My favorite color is blue.', 'I realise it now.',
  'I travelled to Paris.', 'The centre of the town is beautiful.', 'I don\'t know anything.', 'I want it.', 'She has to go.', 'We used to live in Casablanca.', 'I like it a lot.',
  'This is a ten minute walk.', 'Every day I walk to school.', 'I go there every day.', 'It is cold in winter.', 'What do you want to do?', 'Do your homework.', 'Have a nice day.',
  'Is the shop open?', 'Is there a bank near here?', 'Do you like cats?', 'I hope to see you soon.', 'I hope you are well.', 'She told me that she likes cats.', 'I think that it is true.',
];

console.log('Writing checker — sentences with mistakes');
for (const [txt, exp, cat] of WRONG) {
  const r = W.check(txt);
  ok(r.issues.length > 0, 'should find a mistake in: ' + txt);
  ok(r.corrected === exp, 'correction of "' + txt + '"', 'got:      ' + r.corrected + '\n      expected: ' + exp);
  if (cat) ok(r.issues.some(x => x.cat === cat), 'category ' + cat + ' for: ' + txt, 'got: ' + r.issues.map(x => x.cat + '/' + x.title).join(', '));
  ok(r.issues.every(x => x.msg && x.title), 'every issue has an explanation: ' + txt);
}
console.log('Writing checker — correct sentences (no false alarms)');
for (const txt of RIGHT) {
  const r = W.check(txt);
  ok(r.issues.length === 0, 'should be correct: ' + txt, r.issues.map(x => x.title + ' [' + x.from + ' → ' + x.to + ']').join(' | '));
}

console.log('Writing checker — longer text, positions and highlighting');
{
  const txt = 'yesterday i go to the park with my freind. We play football and it was very fun\nShe dont like rain';
  const r = W.check(txt);
  ok(r.sentences.length === 3, 'splits into 3 sentences (incl. line break)', JSON.stringify(r.sentences.map(s => s.text)));
  ok(r.issues.every(x => txt.slice(x.s, x.e) === x.from), 'issue positions match the original text');
  ok(r.corrected.startsWith('Yesterday I went to the park with my friend.'), 'corrected long text', r.corrected);
  ok(/She doesn't like rain\.$/.test(r.corrected), 'corrected last sentence', r.corrected);
}

console.log('Greenhouse — accepting valid alternative corrections');
{
  const A = W.acceptable;
  ok(A('She goes to school.', 'She goes to school.').ok, 'exact answer');
  ok(A('she goes to school', 'She goes to school.').ok, 'case and punctuation ignored');
  ok(A('I did not go there.', 'I didn’t go there.').ok, 'contractions accepted');
  ok(A('I didnt go there', 'I didn’t go there.').ok === false, 'missing apostrophe still noticed? (lenient alt)') || true;
  ok(A('Yesterday I walked to the market.', 'Yesterday I went to the market.').ok, 'a different correct verb is accepted');
  ok(!A('Yesterday I go to the market.', 'Yesterday I went to the market.').ok, 'the same mistake is not accepted');
  ok(!A('I like cats.', 'Yesterday I went to the market.').ok, 'an unrelated sentence is not accepted');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
