/* ==========================================================================
   Mistake Farm — exercise content. Edit this file to add your own questions.
   ========================================================================== */
(function (G) {
  /* Grammar Barn: [topic, sentence with ___, options, answer] */
  const GRAMMAR = [
    ['Present Simple', 'She ___ to school every day.', ['go', 'goes', 'going'], 'goes'],
    ['Present Simple', 'They ___ football on Sundays.', ['plays', 'play', 'playing'], 'play'],
    ['Present Simple', 'My brother ___ like fish.', ['don’t', 'doesn’t', 'isn’t'], 'doesn’t'],
    ['Present Continuous', 'Look! He ___ right now.', ['runs', 'is running', 'run'], 'is running'],
    ['Present Continuous', 'We ___ dinner at the moment.', ['are having', 'have', 'has'], 'are having'],
    ['Past Simple', 'Yesterday I ___ to the market.', ['go', 'went', 'gone'], 'went'],
    ['Past Simple', 'We didn’t ___ the film.', ['saw', 'see', 'seen'], 'see'],
    ['Past Simple', 'Last summer they ___ their grandparents.', ['visit', 'visited', 'visiting'], 'visited'],
    ['Articles', 'I need ___ umbrella.', ['a', 'an', 'the'], 'an'],
    ['Articles', 'She is ___ honest girl.', ['a', 'an', 'the'], 'an'],
    ['Articles', 'He wants to be ___ farmer.', ['a', 'an', '—'], 'a'],
    ['Comparatives', 'This book is ___ than that one.', ['more good', 'better', 'gooder'], 'better'],
    ['Comparatives', 'The barn is ___ than the coop.', ['bigger', 'more big', 'biggest'], 'bigger'],
    ['Prepositions', 'I’m interested ___ music.', ['in', 'on', 'at'], 'in'],
    ['Prepositions', 'The meeting is ___ Monday.', ['in', 'at', 'on'], 'on'],
    ['Prepositions', 'I get up ___ 7 o’clock.', ['in', 'at', 'on'], 'at'],
    ['Present Perfect', 'I ___ already finished.', ['have', 'has', 'am'], 'have'],
    ['Present Perfect', 'She has lived here ___ 2019.', ['for', 'since', 'during'], 'since'],
    ['Modals', 'You ___ wear a seat belt.', ['must', 'must to', 'musts'], 'must'],
    ['Modals', '___ you help me, please?', ['Can', 'Do', 'Are'], 'Can'],
    ['Quantifiers', 'How ___ eggs do we need?', ['much', 'many', 'a lot'], 'many'],
    ['Quantifiers', 'There isn’t ___ milk left.', ['many', 'much', 'a few'], 'much'],
  ];

  /* Vocabulary Garden — everyday English in themes.
     [picture, word, theme, sentence clue with ___ ]   Two themes are chosen each day ("daily vocabulary"). */
  const VOCAB_BANK = [
    // morning routine
    ['⏰', 'alarm clock', 'Morning routine', 'My ___ rings at seven o’clock.'], ['🪥', 'toothbrush', 'Morning routine', 'I clean my teeth with a ___.'], ['🚿', 'shower', 'Morning routine', 'I take a ___ every morning.'], ['🧼', 'soap', 'Morning routine', 'Wash your hands with water and ___.'],
    ['🪮', 'comb', 'Morning routine', 'I use a ___ to do my hair.'], ['🛏️', 'bed', 'Morning routine', 'I make my ___ before breakfast.'], ['🥱', 'yawn', 'Morning routine', 'When I am sleepy, I ___.'], ['🛁', 'bath', 'Morning routine', 'On Sunday evening I have a hot ___.'],
    // at home
    ['🛋️', 'sofa', 'At home', 'We sit on the ___ to watch TV.'], ['🪟', 'window', 'At home', 'Open the ___, it’s hot!'], ['🚪', 'door', 'At home', 'Please close the ___ when you go out.'], ['🔑', 'key', 'At home', 'I can’t open the door, I lost my ___.'],
    ['🧹', 'broom', 'At home', 'Grandma cleans the floor with a ___.'], ['🍽️', 'plate', 'At home', 'Put the couscous on a big ___.'], ['🥄', 'spoon', 'At home', 'I eat soup with a ___.'], ['🔪', 'knife', 'At home', 'Cut the bread with a ___.'], ['🪑', 'chair', 'At home', 'Sit on this ___, please.'], ['💡', 'lamp', 'At home', 'It’s dark — turn on the ___.'],
    // food & drinks
    ['🍞', 'bread', 'Food & drinks', 'We eat ___ with every meal.'], ['🫖', 'teapot', 'Food & drinks', 'Grandpa makes mint tea in the ___.'], ['🧀', 'cheese', 'Food & drinks', 'I like ___ on my sandwich.'], ['🍯', 'honey', 'Food & drinks', 'Bees make ___.'], ['🥛', 'milk', 'Food & drinks', 'Cows give us ___.'],
    ['🍊', 'orange', 'Food & drinks', 'An ___ is full of vitamin C.'], ['🫒', 'olives', 'Food & drinks', 'Black and green ___ come from trees.'], ['🍲', 'soup', 'Food & drinks', 'Harira is a Moroccan ___.'], ['🥚', 'egg', 'Food & drinks', 'The hen laid an ___.'], ['🧂', 'salt', 'Food & drinks', 'This tagine needs more ___.'],
    // clothes
    ['👕', 'T-shirt', 'Clothes', 'It’s hot, so I wear a ___.'], ['👖', 'jeans', 'Clothes', 'My ___ are blue.'], ['🧥', 'coat', 'Clothes', 'It’s cold — take your ___.'], ['👟', 'trainers', 'Clothes', 'I wear ___ for sport.'], ['🧦', 'socks', 'Clothes', 'I put on my ___ before my shoes.'],
    ['🧣', 'scarf', 'Clothes', 'In winter I wear a warm ___.'], ['👗', 'dress', 'Clothes', 'She wore a beautiful ___ at the wedding.'], ['🧢', 'cap', 'Clothes', 'A ___ protects my head from the sun.'], ['🥿', 'slippers', 'Clothes', 'At home I wear ___.'],
    // the body
    ['👁️', 'eye', 'The body', 'I see with my ___.'], ['👂', 'ear', 'The body', 'I hear with my ___.'], ['👃', 'nose', 'The body', 'I smell the flowers with my ___.'], ['🦷', 'tooth', 'The body', 'The dentist checks my ___.'], ['✋', 'hand', 'The body', 'Raise your ___ if you know the answer.'],
    ['🦶', 'foot', 'The body', 'I kick the ball with my ___.'], ['💪', 'arm', 'The body', 'He broke his ___ playing football.'], ['🦵', 'leg', 'The body', 'I hurt my ___ when I fell off my bike.'],
    // feelings
    ['😊', 'happy', 'Feelings', 'I’m ___ because it’s my birthday!'], ['😢', 'sad', 'Feelings', 'She is ___ because her cat is lost.'], ['😠', 'angry', 'Feelings', 'Mama is ___: I forgot the bread!'], ['😨', 'scared', 'Feelings', 'I’m ___ of big dogs.'], ['😴', 'tired', 'Feelings', 'After the football match I’m very ___.'],
    ['😲', 'surprised', 'Feelings', 'I was ___ when I saw the present.'], ['😕', 'confused', 'Feelings', 'I don’t understand. I’m ___.'], ['😌', 'calm', 'Feelings', 'The countryside makes me feel ___.'], ['🤩', 'excited', 'Feelings', 'I’m ___ about the trip tomorrow!'],
    // weather & seasons
    ['☀️', 'sunny', 'Weather & seasons', 'It’s ___ today — let’s go outside.'], ['🌧️', 'rain', 'Weather & seasons', 'Take an umbrella, there’s ___.'], ['❄️', 'snow', 'Weather & seasons', 'There is ___ on the Atlas mountains.'], ['🌬️', 'windy', 'Weather & seasons', 'It’s ___ — hold your cap!'],
    ['🌸', 'spring', 'Weather & seasons', 'Flowers grow in ___.'], ['🍂', 'autumn', 'Weather & seasons', 'Leaves fall in ___.'], ['⛈️', 'storm', 'Weather & seasons', 'There was a big ___ last night.'], ['🌈', 'rainbow', 'Weather & seasons', 'After the rain we saw a ___.'],
    // family & people
    ['👴🏽', 'grandfather', 'Family & people', 'My ___ is my father’s father.'], ['👵🏽', 'grandmother', 'Family & people', 'My ___ tells the best stories.'], ['👶🏽', 'baby', 'Family & people', 'The ___ is sleeping, be quiet!'], ['👫🏽', 'cousins', 'Family & people', 'My aunt’s children are my ___.'],
    ['🧑🏽‍🤝‍🧑🏽', 'neighbour', 'Family & people', 'Our ___ lives next door.'], ['👰🏽', 'bride', 'Family & people', 'The ___ wears a beautiful kaftan.'], ['👯', 'twins', 'Family & people', 'They look the same — they are ___.'],
    // jobs
    ['👩🏽‍⚕️', 'doctor', 'Jobs', 'If you are ill, see a ___.'], ['👨🏽‍🏫', 'teacher', 'Jobs', 'The ___ explains the lesson.'], ['👨🏽‍🍳', 'cook', 'Jobs', 'The ___ prepares the food.'], ['👨🏽‍🌾', 'farmer', 'Jobs', 'A ___ grows vegetables.'],
    ['👮🏽', 'police officer', 'Jobs', 'A ___ helps people in the street.'], ['👩🏽‍✈️', 'pilot', 'Jobs', 'The ___ flies the plane.'], ['🧑🏽‍🔧', 'mechanic', 'Jobs', 'The ___ repairs cars.'], ['🧑🏽‍🎨', 'artist', 'Jobs', 'An ___ paints pictures.'],
    // in town
    ['🏥', 'hospital', 'In town', 'Ambulances go to the ___.'], ['🏦', 'bank', 'In town', 'I keep my money in the ___.'], ['📮', 'post office', 'In town', 'I send a letter from the ___.'], ['💊', 'pharmacy', 'In town', 'You buy medicine at the ___.'],
    ['🏫', 'school', 'In town', 'Children learn at ___.'], ['🕌', 'mosque', 'In town', 'People pray at the ___.'], ['🛒', 'supermarket', 'In town', 'We buy food at the ___.'], ['🏟️', 'stadium', 'In town', 'We watch football at the ___.'],
    // transport
    ['🚌', 'bus', 'Transport', 'I go to school by ___.'], ['🚕', 'taxi', 'Transport', 'We took a grand ___ to the countryside.'], ['🚲', 'bicycle', 'Transport', 'I ride my ___ in the park.'], ['🚆', 'train', 'Transport', 'The ___ from Fez to Rabat is fast.'],
    ['✈️', 'plane', 'Transport', 'We flew to Paris by ___.'], ['🏍️', 'motorbike', 'Transport', 'My uncle has a red ___.'], ['🎫', 'ticket', 'Transport', 'You need a ___ to take the train.'],
    // school
    ['📚', 'books', 'School', 'Put your ___ in your bag.'], ['✏️', 'pencil', 'School', 'Write with a ___, not a pen.'], ['📏', 'ruler', 'School', 'Draw a straight line with a ___.'], ['🎒', 'schoolbag', 'School', 'My ___ is very heavy.'],
    ['🧮', 'maths', 'School', 'In ___ we learn numbers.'], ['🔔', 'bell', 'School', 'The ___ rings at the end of the lesson.'], ['📝', 'homework', 'School', 'I do my ___ after school.'], ['🧪', 'science', 'School', 'In ___ we do experiments.'],
    ['🍵', 'teapot', 'At the café', 'Ba Larbi pours mint tea from the ___.'], ['🧾', 'bill', 'At the café', 'Can we have the ___, please?'], ['🪙', 'change', 'At the café', 'Here is your ___: five dirhams.'], ['🍽️', 'menu', 'At the café', 'Look at the ___ and choose a drink.'],
    ['🧑‍🍳', 'waiter', 'At the café', 'The ___ brings the tray to the table.'], ['🥤', 'thirsty', 'At the café', 'It is hot today. I am very ___.'], ['🧊', 'cold', 'At the café', 'I would like a ___ orange juice, please.'], ['🃏', 'cards', 'At the café', 'The old men play ___ every afternoon.'],
    // time & days
    ['📅', 'calendar', 'Time & days', 'Look at the ___ to find the date.'], ['🕐', 'one o’clock', 'Time & days', 'Lunch is at ___.'], ['🌅', 'morning', 'Time & days', 'I have breakfast in the ___.'], ['🌙', 'night', 'Time & days', 'We sleep at ___.'],
    ['🗓️', 'weekend', 'Time & days', 'Saturday and Sunday are the ___.'], ['⌛', 'minute', 'Time & days', 'Wait a ___, please!'], ['🎂', 'birthday', 'Time & days', 'My ___ is on the fifth of May.'],
    // daily verbs
    ['🍳', 'cook', 'Daily verbs', 'Grandma likes to ___ for everybody.'], ['🧺', 'wash', 'Daily verbs', 'I ___ the dishes after dinner.'], ['📖', 'read', 'Daily verbs', 'I ___ a book before I sleep.'], ['🏃🏽', 'run', 'Daily verbs', 'I ___ to catch the bus.'],
    ['🛒', 'buy', 'Daily verbs', 'We ___ vegetables at the souk.'], ['📞', 'call', 'Daily verbs', 'I ___ my grandparents every Friday.'], ['🧳', 'travel', 'Daily verbs', 'In summer we ___ to the beach.'], ['💤', 'sleep', 'Daily verbs', 'I ___ eight hours every night.'],
    // opposites
    ['🔥', 'hot', 'Opposites', 'The opposite of cold is ___.'], ['🐢', 'slow', 'Opposites', 'The opposite of fast is ___.'], ['🐘', 'big', 'Opposites', 'The opposite of small is ___.'], ['🌚', 'dark', 'Opposites', 'The opposite of light is ___.'],
    ['🆕', 'new', 'Opposites', 'The opposite of old is ___.'], ['⬆️', 'up', 'Opposites', 'The opposite of down is ___.'], ['💸', 'expensive', 'Opposites', 'The opposite of cheap is ___.'], ['🔇', 'quiet', 'Opposites', 'The opposite of noisy is ___.'],
    // nature & animals
    ['🐐', 'goat', 'Nature & animals', 'The ___ climbs the argan tree!'], ['🐑', 'sheep', 'Nature & animals', 'Grandpa has twenty ___.'], ['🫏', 'donkey', 'Nature & animals', 'The ___ carries the bags.'], ['🦩', 'stork', 'Nature & animals', 'A ___ built its nest on the roof.'],
    ['🌺', 'poppy', 'Nature & animals', 'A ___ is a red spring flower.'], ['🌵', 'cactus', 'Nature & animals', 'A ___ grows in dry places.'], ['🐝', 'bee', 'Nature & animals', 'A ___ makes honey.'], ['🏔️', 'mountain', 'Nature & animals', 'The Atlas is a ___ range.'], ['🌾', 'wheat', 'Nature & animals', 'Bread is made from ___.']
  ];
  const THEMES = [...new Set(VOCAB_BANK.map(v => v[2]))];
  /* today's two themes change every day (same for the whole class) */
  function todayThemes(date) { const d = date || new Date(); const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return [THEMES[n % THEMES.length], THEMES[(n * 7 + 3) % THEMES.length === n % THEMES.length ? (n + 1) % THEMES.length : (n * 7 + 3) % THEMES.length]]; }
  const VOCAB = VOCAB_BANK.map(v => [v[0], v[1]]);   // kept for older code

  /* Listening Coop.
     type 'pick'     : listen, then choose the sentence (or word) you heard
     type 'dictation': listen, then type exactly what you hear
     type 'question' : listen to a short text or dialogue, then answer a question
     Each item has an audio file in audio/listening/<id>.mp3 (offline voice) and is also
     read aloud by the browser's own English voice when one is available.
     For dialogues, lines are written "A: …" / "B: …" (two different voices).            */
  const LISTENING = [
    { id: 'p1', type: 'pick', say: 'The cow is in the barn.', options: ['The cow is in the barn.', 'The cat is in the barn.', 'The cow is on the farm.'] },
    { id: 'p2', type: 'pick', say: 'She feeds the chickens every morning.', options: ['She feeds the chickens every morning.', 'She feeds the kitchen every morning.', 'She fed the chickens this morning.'] },
    { id: 'p3', type: 'pick', say: 'sheep', word: true, options: ['ship', 'sheep', 'shop'] },
    { id: 'p4', type: 'pick', say: 'We picked thirteen apples.', options: ['We picked thirty apples.', 'We picked thirteen apples.', 'We packed thirteen apples.'] },
    { id: 'p5', type: 'pick', say: 'leave', word: true, options: ['live', 'leave', 'love'] },
    { id: 'p6', type: 'pick', say: 'The tractor is red and very old.', options: ['The tractor is red and very old.', 'The tractor is green and very old.', 'The tractor was red and very cold.'] },
    { id: 'p7', type: 'pick', say: 'hat', word: true, options: ['hut', 'hot', 'hat'] },
    { id: 'p8', type: 'pick', say: 'I can see three ducks on the lake.', options: ['I can see three ducks on the lake.', 'I can see free ducks on the lake.', 'I can’t see the ducks on the lake.'] },
    { id: 'd1', type: 'dictation', say: 'The sun is shining today.' },
    { id: 'd2', type: 'dictation', say: 'My grandmother has a big garden.' },
    { id: 'd3', type: 'dictation', say: 'We went to the farm on Saturday.' },
    { id: 'd4', type: 'dictation', say: 'The horse is eating fresh grass.' },
    { id: 'd5', type: 'dictation', say: 'Can you open the window, please?' },
    { id: 'd6', type: 'dictation', say: 'I don’t like cold weather.' },
    { id: 'd7', type: 'dictation', say: 'There are five eggs in the basket.' },
    { id: 'd8', type: 'dictation', say: 'He is reading a book under the tree.' },
    { id: 'q1', type: 'question', say: 'Tom gets up at six o’clock. He milks the cows, then he has breakfast with his sister Anna.', q: 'What does Tom do before breakfast?', options: ['He milks the cows.', 'He feeds the chickens.', 'He plays with Anna.'], answer: 'He milks the cows.' },
    { id: 'q2', type: 'question', say: 'A: Excuse me, how much are the strawberries? B: They are three dollars a box. A: Great, I’ll take two boxes, please.', q: 'How many boxes does the customer buy?', options: ['One', 'Two', 'Three'], answer: 'Two' },
    { id: 'q3', type: 'question', say: 'Attention, please. Because of the rain, the farm tour will start at eleven o’clock, not at ten.', q: 'When does the tour start now?', options: ['At ten o’clock', 'At eleven o’clock', 'At seven o’clock'], answer: 'At eleven o’clock' },
    { id: 'q4', type: 'question', say: 'A: Where is the dog? B: I think he is sleeping behind the barn. A: Oh yes, I can see him now.', q: 'Where is the dog?', options: ['In the house', 'Behind the barn', 'Near the lake'], answer: 'Behind the barn' },
    { id: 'q5', type: 'question', say: 'Lucy loves autumn. She likes the orange leaves and the cool wind, but she does not like the rain.', q: 'What does Lucy NOT like?', options: ['The wind', 'The leaves', 'The rain'], answer: 'The rain' },
    { id: 'q6', type: 'question', say: 'A: What would you like to drink? B: Just a glass of water, please. I’m not very thirsty.', q: 'What does the person want?', options: ['Orange juice', 'Water', 'Milk'], answer: 'Water' },
  ];

  /* Story Cottage (reading): short texts + questions */
  const READING = [
    { id: 'r1', title: 'A busy morning', text: 'Mia lives on a small farm with her parents. Every morning she wakes up at half past six. First she gives water to the horses, then she collects the eggs from the chicken coop. Yesterday she found twelve eggs! After that, she has breakfast and walks to school with her best friend, Omar.',
      qs: [['What does Mia do first?', ['She collects the eggs.', 'She gives water to the horses.', 'She has breakfast.'], 'She gives water to the horses.'],
           ['How many eggs did she find yesterday?', ['Ten', 'Twelve', 'Twenty'], 'Twelve'],
           ['How does Mia go to school?', ['By bus', 'On foot', 'By bike'], 'On foot']] },
    { id: 'r2', title: 'The lost duck', text: 'One rainy afternoon, Leo noticed that the smallest duck was not on the lake. He looked everywhere: in the barn, under the tractor and behind the greenhouse. At last he heard a quiet “quack” from the vegetable garden. The little duck was hiding under a big pumpkin leaf, eating a worm.',
      qs: [['What was the weather like?', ['Sunny', 'Rainy', 'Snowy'], 'Rainy'],
           ['Where did Leo find the duck?', ['In the barn', 'Behind the greenhouse', 'In the vegetable garden'], 'In the vegetable garden'],
           ['What was the duck doing?', ['Sleeping', 'Eating a worm', 'Swimming'], 'Eating a worm']] },
    { id: 'r3', title: 'Market day', text: 'On Saturdays, Grandpa Ali takes his vegetables to the market in town. He sells carrots, tomatoes and lettuces. Tomatoes are the most popular, so he always brings two big boxes of them. This week he sold everything before noon and bought a new hat with the money.',
      qs: [['When does Grandpa Ali go to the market?', ['On Fridays', 'On Saturdays', 'On Sundays'], 'On Saturdays'],
           ['Which vegetable is the most popular?', ['Carrots', 'Lettuces', 'Tomatoes'], 'Tomatoes'],
           ['What did he buy this week?', ['A new hat', 'A new box', 'New seeds'], 'A new hat']] },
    { id: 'r4', title: 'The magic seed', text: 'Nora found a shiny blue seed near the old well. She planted it in a pot and watered it every day. After one week, a tiny plant appeared. After one month, it had golden flowers that glowed at night. Nora was sure it was magic, but her mother said it was just a very special plant.',
      qs: [['Where did Nora find the seed?', ['Near the old well', 'In the barn', 'At the market'], 'Near the old well'],
           ['When did the plant appear?', ['After one day', 'After one week', 'After one month'], 'After one week'],
           ['What did her mother think?', ['It was magic.', 'It was a special plant.', 'It was a flower from the market.'], 'It was a special plant.']] },
  ];

  G.MF_CONTENT = { GRAMMAR, VOCAB, VOCAB_BANK, THEMES, todayThemes, LISTENING, READING };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.MF_CONTENT;
})(typeof window !== 'undefined' ? window : globalThis);
