/* ==========================================================================
   Medina Tales: Fez — DEMO v2 story data
   Characters, every spoken line, shops, bargaining personalities, side quests.
   Each line can be:  recorded by real people in studio.html (best) ·
   read by the browser's natural voice · or played from audio/voice/<id>.mp3
   ========================================================================== */
(function (G) {
  /* voice: female/male, rate, pitch, and the browser voices this character prefers (first match wins) */
  const CHARACTERS = {
    mama:     { name: 'Mama Khadija', role: 'your mother — loving, dramatic, never forgets', icon: '👩🏽‍🍳', color: '#c0503a', flite: 'slt',
                voice: { female: true, rate: .94, pitch: 1.0, prefer: ['Sonia', 'Libby', 'Hazel', 'Ava', 'Aria', 'Jenny', 'Google UK English Female', 'Serena', 'Moira', 'Karen', 'Zira', 'Samantha'] } },
    abdellah: { name: 'Si Abdellah', role: 'the old neighbour who loves his cat Bechir', icon: '👴🏽', color: '#5b6b8c', flite: 'awb',
                voice: { female: false, rate: .82, pitch: .82, prefer: ['Thomas', 'Ryan', 'Christopher', 'George', 'Google UK English Male', 'Daniel', 'Arthur', 'David', 'Fred'] } },
    hamid:    { name: 'Ba Hamid', role: 'vegetable seller — jokes, loves to bargain', icon: '👨🏽‍🌾', color: '#3f8f4a', flite: 'rms',
                voice: { female: false, rate: 1.02, pitch: .95, prefer: ['Guy', 'Davis', 'Eric', 'Andrew', 'Tony', 'Mark', 'Alex', 'David', 'Google US English Male'] } },
    driss:    { name: 'Moulay Driss', role: 'the other vegetable seller — grumpy but cheap', icon: '🧔🏽', color: '#7a5130', flite: 'kal16', fliteShift: .9,
                voice: { female: false, rate: .88, pitch: .75, prefer: ['Christopher', 'Roger', 'Steffan', 'Brandon', 'Ryan', 'George', 'Rishi', 'David', 'Fred'] } },
    zineb:    { name: 'Lalla Zineb', role: 'grocer — kind, talks very fast', icon: '👩🏽', color: '#8a4fb0', flite: 'slt', fliteShift: 1.04,
                voice: { female: true, rate: 1.1, pitch: 1.06, prefer: ['Neerja', 'Jenny', 'Emma', 'Michelle', 'Aria', 'Google US English', 'Tessa', 'Veena', 'Zira', 'Samantha'] } },
    hamza:    { name: 'Hamza', role: 'the baker’s son, 15 years old', icon: '🧑🏽‍🍳', color: '#d98a2b', flite: 'kal16', fliteShift: 1.05,
                voice: { female: false, rate: 1.04, pitch: 1.06, prefer: ['Brian', 'William', 'Prabhat', 'Andrew', 'Eric', 'Google UK English Male', 'Mark', 'Alex'] } },
    emma:     { name: 'Emma', role: 'a tourist from Manchester', icon: '👩🏼‍🦰', color: '#2f6f9f', flite: 'slt', fliteShift: 1.04,
                voice: { female: true, rate: 1.04, pitch: 1.05, prefer: ['Libby', 'Maisie', 'Sonia', 'Hollie', 'Google UK English Female', 'Hazel', 'Kate', 'Serena', 'Zira'] } },
    aziz:     { name: 'Aziz', role: 'mule driver', icon: '🧑🏽', color: '#6b4a2b', flite: 'rms', fliteShift: 1.05,
                voice: { female: false, rate: 1.1, pitch: 1.0, prefer: ['Eric', 'Andrew', 'Guy', 'Mark', 'David'] } },
    baba:     { name: 'Baba', role: 'your father', icon: '👨🏽', color: '#1d5fa8', flite: 'rms', fliteShift: .95,
                voice: { female: false, rate: .95, pitch: .9, prefer: ['Andrew', 'Guy', 'Ryan', 'Christopher', 'George', 'David'] } },
    you:      { name: 'You', icon: '🧒🏽', color: '#1d5fa8' },
    /* the player's own voice: a boy for habibi, a girl for habibti (kid: a young, higher voice) */
    you_m:    { name: 'You', icon: '👦🏽', color: '#1d5fa8', voice: { female: false, kid: true, rate: 1.06, pitch: 1.3, prefer: ['Andrew', 'Brian', 'Eric', 'Christopher', 'Guy', 'Roger', 'Steffan', 'Google US English', 'Mark', 'David', 'Alex'] } },
    you_f:    { name: 'You', icon: '👧🏽', color: '#e0577f', voice: { female: true, kid: true, rate: 1.06, pitch: 1.25, prefer: ['Ana', 'Emma', 'Michelle', 'Jenny', 'Aria', 'Ava', 'Maisie', 'Google US English', 'Samantha', 'Zira', 'Susan'] } }
  };

  const LINES = {
    // ---------- home, morning ----------
    m_wake: ['mama', 'Sbah lkhir, {name}, sleepyhead! Good morning! The sun is already on the roof and you are still dreaming.'],
    m_cat: ['mama', 'And look at this cat on my cushions! Bechir is not even our cat. He belongs to Si Abdellah.'],
    m_list: ['mama', 'Now listen carefully, because I am not going to write it down. At the souk, buy two kilos of tomatoes, one kilo of potatoes and a bunch of parsley. Parsley, not coriander! Then, from Lalla Zineb, six eggs and a bottle of olive oil. On your way back, take four loaves of bread from Hamza at the ferran.'],
    m_money: ['mama', 'Here are eighty-five dirhams. Prices are crazy these days, so bargain like your grandmother! Eighty-five dirhams is not enough if you pay the first price.'],
    m_lose_q: ['mama', 'And if you lose the money? Hmm… then you will meet my sandal. And my sandal never misses.'],
    m_again: ['mama', 'Again? Your grandmother remembered everything the first time! Wakha, listen.'],
    m_go: ['mama', 'Yallah, go, {hb}! And don’t stop to talk with Si Abdellah for one hour.'],
    m_notyet: ['mama', 'Why are you still here? The souk is waiting! Through the door and down the street.'],
    m_back: ['mama', 'You are back, {name}! Show me the basket. Let me see…'],
    m_perfect: ['mama', 'Two kilos of tomatoes, parsley and not coriander… everything is perfect! You have the memory of your grandmother.'],
    m_change: ['mama', 'And you even brought back change? You bargained like a real Fassi! Keep it, you earned it.'],
    m_coriander: ['mama', 'Coriander?! I said parsley! Your father will think I am making harira in the middle of summer. Go back and change it!'],
    m_sunflower: ['mama', 'Sunflower oil? This is for frying, not for the salad! I need olive oil, the green-gold one. Go and change it!'],
    m_extra: ['mama', 'And what is this? I did not ask for it… but OK, I will find a use for it.'],
    m_missing: ['mama', 'Something is missing. Think! What did I ask you to buy?'],
    m_qty: ['mama', 'Hmm, the quantities are not right. I counted twice. Go back and fix it.'],
    m_fixed: ['mama', 'Now it is perfect, {hb}. You see? Mistakes are only the first draft.'],
    m_broke: ['mama', 'Wait a minute. The basket is half empty… and the pockets are empty too? You spent all my money?!'],
    m_sandal: ['mama', '{name}! Come here! My sandal wants to have a little conversation with you!'],
    m_sandal_after: ['mama', 'Next time it will not miss! Now go back to the souk and earn the money. People there always need a helping hand.'],
    m_neighbour: ['mama', 'Did you see Si Abdellah? He always has news for me.'],
    m_hammam_ok: ['mama', 'Three o’clock on Friday? Perfect, we will go after lunch. Thank you, {hb}!'],
    m_hammam_bad: ['mama', 'Really? Then I will go and find the door closed, with my towel and my soap… Next time, listen better!'],
    m_write: ['mama', 'Last thing. Your father is at his shop. Send him a message: tell him what you bought, and ask him to come home for lunch at one o’clock.'],
    m_end: ['mama', 'Bravo, {name}! Now wash your hands. Tagine at one o’clock, inshallah.'],
    b_home: ['baba', 'Salam alikoum! Something smells wonderful. Who did the shopping today?'],
    b_proud: ['baba', 'Bravo, {name}! You listened, you remembered, and you bargained. You are becoming a real Fassi.'],

    // ---------- Si Abdellah ----------
    a_hello: ['abdellah', 'Ah, good morning, {name}! Where are you running? Did I tell you about my cat, Bechir? He is eleven years old and he eats three times a day. Yesterday he ate fourteen sardines!'],
    a_message: ['abdellah', 'Listen, I have a message for your mother. Tell her that on Friday the hammam opens at three o’clock in the afternoon, not in the morning. Three o’clock, OK?'],
    a_repeat: ['abdellah', 'Of course. On Friday, the hammam opens at three in the afternoon. Not in the morning!'],
    a_polite: ['abdellah', 'What a polite child. Your mother raised you well. Go, go, the souk is waiting.'],
    a_rude: ['abdellah', 'Running, always running! In my time, we listened to old people… Go, then!'],
    a_later: ['abdellah', 'Did you tell your mother about the hammam? Three o’clock, don’t forget.'],
    a_cat_quest: ['abdellah', 'And if you see my Bechir in the souk, bring him back to me, please! He is orange, with white paws and a blue collar. I put a poster at the entrance of the souk.'],
    a_cat_thanks: ['abdellah', 'Bechir! My little lion! Thank you, {name}, thank you. May God bless you. Take these ten dirhams.'],
    a_wrongcat: ['abdellah', 'This is not my Bechir! My Bechir has white paws and a blue collar. Read the poster again!'],

    // ---------- the mule ----------
    x_balak: ['aziz', 'Balak! Balak! Watch out, the mule is coming!'],
    x_shukran: ['aziz', 'Shukran! Thank you, my friend!'],

    // ---------- Ba Hamid ----------
    h_hello: ['hamid', 'Salam! The best vegetables in Fez are here, at Ba Hamid’s. What would you like?'],
    h_more: ['hamid', 'Anything else?'],
    h_notmine: ['hamid', 'Sorry, I only sell vegetables and herbs. Try another stall.'],
    h_huh: ['hamid', 'Sorry? I didn’t understand. Tell me what you want, and how much.'],
    h_wrongpay: ['hamid', 'No, no, no! Listen again.'],
    h_thanks: ['hamid', 'Thank you! Say hello to your mother.'],
    h_exchange: ['hamid', 'Your mother sent you back? Ha! It happens every day. No problem, we can change it.'],
    h_counter: ['hamid', 'Hmm… for you, I can do'],
    h_accept: ['hamid', 'Wakha! Deal. You bargain like a real Fassi.'],
    h_insult: ['hamid', 'What?! For that price I can give you the smell of my tomatoes, not the tomatoes!'],
    h_number: ['hamid', 'Just a number? Talk to me nicely, my friend!'],
    h_callback: ['hamid', 'Wait, wait, come back! OK, OK, my last price:'],
    h_letgo: ['hamid', 'Bslama! Come back when you are serious.'],
    h_compliment: ['hamid', 'Ah, you have good eyes. These are the best tomatoes in Fez!'],
    h_competitor: ['hamid', 'Moulay Driss?! His tomatoes are small like marbles! OK, OK… I understand.'],
    h_family: ['hamid', 'You are Khadija’s child? Why didn’t you say so!'],
    h_final: ['hamid', 'Khlas! That is my last price.'],
    h_more_than: ['hamid', 'You want to pay more than my price? Ha! You need to listen better, my friend.'],
    // ---------- Moulay Driss ----------
    d_hello: ['driss', 'Hmm. Tomatoes, potatoes, onions. Read the board. What do you want?'],
    d_more: ['driss', 'And?'],
    d_notmine: ['driss', 'Do I look like a supermarket? Tomatoes, potatoes, onions. That’s all.'],
    d_huh: ['driss', 'Speak clearly. I am busy.'],
    d_wrongpay: ['driss', 'Wrong. Listen.'],
    d_thanks: ['driss', 'Hmm. Bslama.'],
    d_counter: ['driss', 'Fine.'],
    d_accept: ['driss', 'Hmm. OK. Deal.'],
    d_insult: ['driss', 'Are you joking? Go away.'],
    d_number: ['driss', 'A number is not a sentence. Ask properly.'],
    d_callback: ['driss', 'Hmm. Wait. Last price:'],
    d_letgo: ['driss', 'Good. Bslama.'],
    d_compliment: ['driss', 'Yes. They are good. I know.'],
    d_competitor: ['driss', 'Ba Hamid? Ba Hamid sells water with his tomatoes! Hmm… fine.'],
    d_family: ['driss', 'Khadija’s child? … Fine. Don’t tell anyone.'],
    d_final: ['driss', 'Khlas. Last price.'],
    d_more_than: ['driss', 'More than my price? You don’t listen. Listen.'],
    // ---------- Lalla Zineb ----------
    z_hello: ['zineb', 'Salam-salam! Eggs, oil, sugar, tea, milk, everything is fresh today, what do you need, tell me quickly, the shop is full!'],
    z_slow: ['zineb', 'Oh, sorry! I speak too fast. What… do… you… need?'],
    z_more: ['zineb', 'What else?'],
    z_whichoil: ['zineb', 'Oil? Which oil? Olive oil or sunflower oil?'],
    z_notmine: ['zineb', 'No, no, I don’t sell that here. Ask Ba Hamid or the bakery.'],
    z_huh: ['zineb', 'What? Say it again, clearly please!'],
    z_wrongpay: ['zineb', 'No! Listen to the price again.'],
    z_thanks: ['zineb', 'Thank you, my darling! Next!'],
    z_exchange: ['zineb', 'Change it? Of course. Your mother knows her oil!'],
    z_counter: ['zineb', 'Hmm, OK, OK, for you,'],
    z_accept: ['zineb', 'Wakha, my darling, it’s a deal!'],
    z_insult: ['zineb', 'Ya latif! That is not a price, that is a joke!'],
    z_number: ['zineb', 'Just a number? Say it with a sentence, my darling, I am not a calculator!'],
    z_callback: ['zineb', 'Wait! Come back, come back! My last price:'],
    z_letgo: ['zineb', 'Bslama, my darling!'],
    z_compliment: ['zineb', 'You are sweet like honey! OK, I will be nice.'],
    z_competitor: ['zineb', 'Other shops? Their oil is half water! But OK, for you…'],
    z_family: ['zineb', 'Khadija’s child! Your mother is my best customer!'],
    z_final: ['zineb', 'Khlas, my darling. Last price.'],
    z_more_than: ['zineb', 'More? No, no, that is not my price. Listen again.'],
    z_broke: ['zineb', 'My darling, you don’t have enough money. Maybe help someone in the souk and come back?'],
    z_sign_ask: ['zineb', 'You speak good English, no? Help me! I wrote a sign for the tourists, but my son says it has many mistakes. Fix it, and I will pay you fifteen dirhams.'],
    z_sign_ok: ['zineb', 'Perfect! Now the tourists will understand. Here are fifteen dirhams, my darling.'],
    z_sign_bad: ['zineb', 'Hmm, my son says there are still some mistakes. Try again!'],
    // ---------- Hamza (bakery) ----------
    k_hello: ['hamza', 'Hello! The bread is still hot from the oven. What can I get you?'],
    k_more: ['hamza', 'Something else?'],
    k_notmine: ['hamza', 'This is a bakery! We only have bread, msemen, cookies and chebakia.'],
    k_huh: ['hamza', 'Sorry, I didn’t get that. How many loaves?'],
    k_wrongpay: ['hamza', 'Hmm, that’s not the right price. Listen again.'],
    k_thanks: ['hamza', 'Thanks! Be careful, it’s hot!'],
    k_fixed: ['hamza', 'Sorry, we don’t bargain here. The price of bread is the same for everybody in the neighbourhood.'],
    k_chebakia: ['hamza', 'Today we also have fresh chebakia with honey. Only three dirhams! Very, very good…'],
    k_broke: ['hamza', 'You don’t have enough money? Sorry, my father counts every dirham.'],
    // ---------- Emma (tourist) ----------
    e_help: ['emma', 'Excuse me! Do you speak English? Oh, thank goodness! I’m looking for the bakery, the ferran. My guidebook says they bake bread for the whole neighbourhood. How do I get there from here?'],
    e_wrong: ['emma', 'Hmm, are you sure? I think that would take me the wrong way… Could you try again?'],
    e_thanks: ['emma', 'Brilliant, thank you so much! Here, take twenty dirhams for your help.'],
    e_msemen_q: ['emma', 'Oh, one more question! A lady at the café told me to try msemen. What is it?'],
    e_msemen_ok: ['emma', 'Ooh, that sounds delicious. I’ll buy some at the bakery. Thank you!'],
    e_msemen_bad: ['emma', 'Sorry, I didn’t quite understand. Can you explain it in a simple sentence?'],
    e_later: ['emma', 'Thanks again! Fez is wonderful.'],
    // dynamic price lines are built from these parts + a number clip
    p_hamid: ['hamid', 'That’s'], p_zineb: ['zineb', 'That’s'], p_hamza: ['hamza', 'That’s'], p_driss: ['driss', 'That’s'],
    d_hamid: ['hamid', 'dirhams, please.'], d_zineb: ['zineb', 'dirhams, please.'], d_hamza: ['hamza', 'dirhams, please.'], d_driss: ['driss', 'dirhams.'],
    u_hamid: ['hamid', 'dirhams.'], u_zineb: ['zineb', 'dirhams.'], u_driss: ['driss', 'dirhams.']
  };

  const SHOPS = {
    hamid: { title: 'Ba Hamid — vegetables & herbs', bargain: { floor: .78, mood: 60, step: .35 }, items: {
      tomatoes: { n: 'tomatoes', one: 'tomato', words: ['tomatoes', 'tomato', 'tomatos', 'tomatoe'], unit: 'kilo', units: 'kilos', price: 9, icon: '🍅' },
      potatoes: { n: 'potatoes', one: 'potato', words: ['potatoes', 'potato', 'potatos'], unit: 'kilo', units: 'kilos', price: 7, icon: '🥔' },
      onions: { n: 'onions', one: 'onion', words: ['onions', 'onion'], unit: 'kilo', units: 'kilos', price: 6, icon: '🧅' },
      carrots: { n: 'carrots', one: 'carrot', words: ['carrots', 'carrot'], unit: 'kilo', units: 'kilos', price: 7, icon: '🥕' },
      parsley: { n: 'parsley', words: ['parsley', 'persil', 'parsly', 'parsely'], unit: 'bunch', units: 'bunches', price: 3, icon: '🌿' },
      coriander: { n: 'coriander', words: ['coriander', 'cilantro', 'koriander', 'corriander'], unit: 'bunch', units: 'bunches', price: 3, icon: '🌱' },
      mint: { n: 'mint', words: ['mint', 'menthe', 'naanaa', 'nanaa'], unit: 'bunch', units: 'bunches', price: 4, icon: '🍃' }
    } },
    driss: { title: 'Moulay Driss — cheap vegetables', bargain: { floor: .9, mood: 35, step: .2 }, items: {
      tomatoes: { n: 'tomatoes', one: 'tomato', words: ['tomatoes', 'tomato', 'tomatos', 'tomatoe'], unit: 'kilo', units: 'kilos', price: 7, icon: '🍅' },
      potatoes: { n: 'potatoes', one: 'potato', words: ['potatoes', 'potato', 'potatos'], unit: 'kilo', units: 'kilos', price: 6, icon: '🥔' },
      onions: { n: 'onions', one: 'onion', words: ['onions', 'onion'], unit: 'kilo', units: 'kilos', price: 5, icon: '🧅' }
    } },
    zineb: { title: 'Lalla Zineb — groceries', bargain: { floor: .8, mood: 65, step: .4 }, items: {
      eggs: { n: 'eggs', one: 'egg', words: ['eggs', 'egg'], unit: 'egg', units: 'eggs', price: 2, icon: '🥚', countable: true },
      oliveoil: { n: 'olive oil', words: ['olive oil', 'olive'], unit: 'bottle', units: 'bottles', price: 50, icon: '🫒' },
      sunfloweroil: { n: 'sunflower oil', words: ['sunflower oil', 'sunflower'], unit: 'bottle', units: 'bottles', price: 22, icon: '🌻' },
      sugar: { n: 'sugar', words: ['sugar'], unit: 'kilo', units: 'kilos', price: 10, icon: '🍬' },
      tea: { n: 'green tea', words: ['green tea', 'tea'], unit: 'box', units: 'boxes', price: 15, icon: '🍵' },
      milk: { n: 'milk', words: ['milk'], unit: 'carton', units: 'cartons', price: 7, icon: '🥛' }
    } },
    hamza: { title: 'The ferran (bakery)', bargain: null, items: {
      bread: { n: 'bread', one: 'loaf', words: ['bread', 'breads', 'loaf', 'loaves', 'loafs', 'khobz'], unit: 'loaf', units: 'loaves', price: 2, icon: '🍞', countable: true },
      msemen: { n: 'msemen', words: ['msemen', 'msemmen', 'pancake', 'pancakes'], unit: 'piece', units: 'pieces', price: 3, icon: '🥞', countable: true },
      chebakia: { n: 'chebakia', words: ['chebakia', 'chabakia', 'chebakiya'], unit: 'piece', units: 'pieces', price: 3, icon: '🍯', countable: true },
      cookies: { n: 'cookies', one: 'cookie', words: ['cookies', 'cookie', 'ghriba', 'biscuits'], unit: 'cookie', units: 'cookies', price: 3, icon: '🍪', countable: true }
    } }
  };

  /* how sellers react to words in your bargaining sentence */
  const BARGAIN_WORDS = {
    polite: /\b(please|could you|would you|can you|could we|would it be possible|my friend|sir|lalla|ba hamid|moulay|thank you|thanks|kindly|if possible)\b/i,
    compliment: /\b(beautiful|fresh|best|lovely|nice|delicious|great|wonderful|amazing|good quality|perfect)\b/i,
    competitor: /\b(moulay driss|driss|ba hamid|hamid|other (seller|stall|shop)|next stall|over there|cheaper (there|at|in)|another (seller|stall|shop)|other shops?)\b/i,
    family: /\b(khadija|my mother|my mum|my mom|my mama|mama)\b/i,
    rude: /\b(thief|crazy|stupid|robbery|no way|rip ?off|ridiculous|liar|give me)\b|too expensive!|!!/i
  };

  const MISSION1 = {
    id: 'm1', title: 'Mom’s Shopping List', level: 'A2 → B1',
    list: [
      { item: 'tomatoes', qty: 2, say: '2 kilos of tomatoes' },
      { item: 'potatoes', qty: 1, say: '1 kilo of potatoes' },
      { item: 'parsley', qty: 1, say: 'a bunch of parsley (not coriander!)' },
      { item: 'eggs', qty: 6, say: '6 eggs (Lalla Zineb)' },
      { item: 'oliveoil', qty: 1, say: 'a bottle of olive oil (Lalla Zineb)' },
      { item: 'bread', qty: 4, say: '4 loaves of bread (Hamza, ferran)' }
    ],
    money: 85,
    hammam: { q: 'When does the hammam open on Friday?', options: ['At three o’clock in the afternoon', 'At three o’clock in the morning', 'It is closed all day on Friday'], a: 0 }
  };

  /* side quests: help people in the souk to earn money */
  const SIGN_TEXT = 'FRESH EGGS, 2 DIRHAM EACH.\nWE ARE OPEN EVERYDAYS FROM 8 TO 8.\nOUR OLIVE OIL IS MORE BETTER THAN THE SUPERMARKET.\nTOURIST IS WELCOME, WE SPEAKS ENGLISH!';
  const QUESTS = {
    emma: { title: 'The lost tourist', reward: 20, who: 'emma' },
    sign: { title: 'Lalla Zineb’s English sign', reward: 15, who: 'zineb', sign: SIGN_TEXT },
    cat: { title: 'Where is Bechir?', reward: 10, who: 'abdellah' }
  };
  /* directions from Emma (east side of the souk, facing west) to the ferran */
  const DIRECTIONS = [
    { q: 'First…', options: ['Go straight on, past the fountain.', 'Turn right and go through the blue gate.', 'Go back to the café.'], a: 0 },
    { q: 'Then…', options: ['Turn right at the spice stall.', 'Turn left at the sign that says “FERRAN”.', 'Go up the stairs.'], a: 1 },
    { q: 'And finally…', options: ['The bakery is at the end of the alley. You can’t miss the oven!', 'The bakery is next to the mosque.', 'Take a taxi.'], a: 0 }
  ];

  G.FEZ = { CHARACTERS, LINES, SHOPS, BARGAIN_WORDS, MISSION1, QUESTS, DIRECTIONS, SIGN_TEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.FEZ;
})(typeof window !== 'undefined' ? window : globalThis);
