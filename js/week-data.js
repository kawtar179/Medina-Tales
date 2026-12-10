/* ==========================================================================
   Medina Tales: Fez — "A Week in Fez" story data (Tuesday: School · Wednesday: Café)
   Adds characters and voiced lines to FEZ, plus the data for every English challenge.
   Edit freely: every line here can be recorded with real voices in studio.html.
   ========================================================================== */
(function (G) {
  const F = G.FEZ || (typeof require === 'function' ? require('./story.js') : null);

  Object.assign(F.CHARACTERS, {
    brahim: { name: 'Ustad Brahim', role: 'your English teacher — strict, secretly kind', icon: '👨🏽‍🏫', color: '#2f5f8a', flite: 'awb', fliteShift: .96,
              voice: { female: false, rate: .9, pitch: .86, prefer: ['Ryan', 'Thomas', 'George', 'Christopher', 'Daniel', 'Google UK English Male', 'Arthur', 'David'] } },
    yassine: { name: 'Yassine', role: 'the class clown (his father owns the café)', icon: '😜', color: '#e07a2b', flite: 'kal16', fliteShift: 1.04,
              voice: { female: false, rate: 1.04, pitch: 1.06, prefer: ['Brian', 'Eric', 'Andrew', 'Prabhat', 'Google US English Male', 'Mark', 'Alex'] } },
    salma:  { name: 'Salma', role: 'top of the class — your quiz rival', icon: '👧🏽', color: '#b03a6a', flite: 'slt', fliteShift: 1.05,
              voice: { female: true, rate: 1.04, pitch: 1.08, prefer: ['Ana', 'Maisie', 'Jenny', 'Aria', 'Emma', 'Google US English', 'Zira', 'Samantha'] } },
    anas:   { name: 'Anas', role: 'shy and kind — he needs a little help', icon: '🧒🏽', color: '#5a8a4a', flite: 'rms', fliteShift: 1.06,
              voice: { female: false, rate: 0.92, pitch: 1.1, prefer: ['Brian', 'Andrew', 'Google UK English Male', 'Eric', 'Mark'] } },
    larbi:  { name: 'Ba Larbi', role: 'Yassine’s father, owner of Café Yassine', icon: '🧔🏽‍♂️', color: '#7a4325', flite: 'rms', fliteShift: .95,
              voice: { female: false, rate: .98, pitch: .9, prefer: ['Guy', 'Andrew', 'Davis', 'Tony', 'Eric', 'David'] } },
    thami:  { name: 'Hajj Thami', role: 'reads the newspaper, argues with everyone, plays ronda', icon: '👴🏽', color: '#4a4a6a', flite: 'kal16', fliteShift: .86,
              voice: { female: false, rate: .86, pitch: .78, prefer: ['George', 'Thomas', 'Daniel', 'Arthur', 'Fred', 'Google UK English Male'] } },
    allal:  { name: 'Ba Allal', role: 'gentle old man — his son lives in Montreal', icon: '🧓🏽', color: '#6a7a5a', flite: 'awb', fliteShift: .9,
              voice: { female: false, rate: .82, pitch: .86, prefer: ['Christopher', 'Roger', 'Ryan', 'Steffan', 'David'] } },
    moha:   { name: 'Si Moha', role: 'a terrace regular who loves proverbs', icon: '👳🏽', color: '#8a5a2a', flite: 'rms', fliteShift: .9,
              voice: { female: false, rate: .88, pitch: .84, prefer: ['Roger', 'Guy', 'Christopher', 'George', 'David'] } },
    jilali: { name: 'Ba Jilali', role: 'a customer — football fan, always in a hurry', icon: '👨🏽‍🦳', color: '#5a7a9a', flite: 'kal16', fliteShift: .98,
              voice: { female: false, rate: 1.05, pitch: .95, prefer: ['Davis', 'Tony', 'Mark', 'Guy', 'Eric'] } },
    kamal:  { name: 'Kamal', role: 'a young customer, always on his phone', icon: '🧑🏽', color: '#3f8f8a', flite: 'rms', fliteShift: 1.03,
              voice: { female: false, rate: 1.06, pitch: 1.03, prefer: ['Andrew', 'Brian', 'Eric', 'Steffan', 'Mark'] } },
    tv:     { name: 'TV commentator', role: 'football on the café TV', icon: '📺', color: '#1d5fa8', flite: 'rms', fliteShift: 1.05,
              voice: { female: false, rate: 1.15, pitch: 1.0, prefer: ['Eric', 'Davis', 'Guy', 'Mark', 'Tony', 'Andrew'] } }
  });

  Object.assign(F.LINES, {
    /* ================= TUESDAY · SCHOOL ================= */
    m_t_late: ['mama', 'Yallah, {name}, wake up! It is ten past eight! Ustad Brahim is going to eat you alive. You are late for school… again!'],
    m_t_bracelet: ['mama', 'And where is my gold bracelet? Your grandmother gave it to me on my wedding day. I left it on the window last night, and this morning — nothing! Did you take it?'],
    m_t_promise: ['mama', 'Hmm. I believe you… for now. Somebody took it, and I will find out who.'],
    m_t_go: ['mama', 'Go, go, go, {hb}! The school is at the end of the souk, behind the big blue door. Run! We will talk about my bracelet tonight.'],

    br_late: ['brahim', 'Good morning, {name}. Or should I say good afternoon? Class started twenty minutes ago.'],
    br_note: ['brahim', 'In this school, when you are late, you write a note. Say sorry, explain why with “because”, and use the past tense. Then you may come in.'],
    br_note_ok: ['brahim', 'Hmm. A good note, {name}. Your English is better than your timing. Come in and sit down.'],
    br_note_bad: ['brahim', 'No, no. Read it again. I can see problems — and a teacher always sees problems.'],
    br_tasks: ['brahim', 'We have a busy morning. A dictation with me. Yassine’s homework needs a red pen. Salma wants a quiz battle. And Anas needs help with his talk. Go on, help each other.'],
    br_dict_intro: ['brahim', 'Take your wooden board and your chalk. I will read, you will write. Spelling counts! Listen as many times as you need.'],
    br_d1: ['brahim', 'The school is next to the souk.'],
    br_d2: ['brahim', 'We wrote our names on the wooden board.'],
    br_d3: ['brahim', 'My neighbour’s cat is always hungry.'],
    br_d4: ['brahim', 'Could you open the window, please?'],
    br_d5: ['brahim', 'There are thirty students in our class.'],
    br_dict_good: ['brahim', 'Excellent! A clean board and a clean mind.'],
    br_dict_ok: ['brahim', 'Not bad. Look at the red words carefully. Next time, they will be perfect.'],
    br_notice: ['brahim', 'Before you sit down, read the notice next to the door. It is very important. I will ask questions.'],
    br_notice_ok: ['brahim', 'Good. You read carefully. Many students only look at the pictures.'],
    br_later: ['brahim', 'Don’t look at me — look at your work! Help your classmates.'],
    br_trip: ['brahim', 'Listen, everyone! On Saturday, we are going to Chefchaouen, the blue city. The trip costs one hundred and twenty dirhams. Pay me before Friday — no money, no bus!'],
    br_bye: ['brahim', 'That’s all for today. Good work, everyone. And you, {name}… tomorrow, be on time!'],

    y_hello: ['yassine', 'Psst! Hey, {name}! You’re good at English, right? Ustad Brahim is going to kill me. My homework has six mistakes. Can you find them? Quick, before he sees!'],
    y_wrong: ['yassine', 'Are you sure? That one looks OK to me… but I’m bad at English, so who knows!'],
    y_done: ['yassine', '{name}, you’re a genius! I owe you one.'],
    y_clue: ['yassine', 'Hey, listen. Something strange. This morning, from my roof, I saw an orange cat on YOUR roof… with something shiny in its mouth. Weird, no?'],
    y_later: ['yassine', 'Shh! I’m pretending to read.'],
    y_cafe: ['yassine', 'One hundred and twenty dirhams?! My father needs help at the café tomorrow afternoon. He pays! Come with me — you can earn money for the trip.'],

    s_hello: ['salma', 'Oh, you’re here. Ready to lose? A quiz battle: eight questions, ten seconds each. The winner gets the seat next to the window.'],
    s_win: ['salma', 'What?! You beat me? Fine. Next time I will study twice as much.'],
    s_lose: ['salma', 'Ha! The window seat is mine. But you were not bad… not bad at all.'],
    s_draw: ['salma', 'A draw? Hmm. We can share the window. Just this once.'],
    s_later: ['salma', 'I’m reading the dictionary. For fun. Don’t judge me.'],

    an_hello: ['anas', 'Um… hi. I have to talk about my family in front of the whole class. But my sentences are all mixed up. Can you help me put the words in order?'],
    an_thanks: ['anas', 'Thank you! Can I practise with you? Just listen, please.'],
    an_s1: ['anas', 'My father is a carpenter in the old medina.'],
    an_s2: ['anas', 'I have two sisters and one little brother.'],
    an_s3: ['anas', 'My grandmother lives with us in our riad.'],
    an_s4: ['anas', 'On Fridays we always eat couscous together.'],
    an_s5: ['anas', 'My big sister wants to become a doctor.'],
    an_done: ['anas', 'I did it! I didn’t freeze! Thank you, really.'],
    an_later: ['anas', 'I’m practising in my head… My father is a carpenter…'],

    b_half: ['baba', 'A trip to Chefchaouen? Good idea. I will pay half — sixty dirhams. You earn the other sixty. That’s how I did it at your age!'],

    /* ================= WEDNESDAY · CAFÉ ================= */
    m_w_intro: ['mama', 'Café Yassine? To work? Hmm… OK. But be polite with the old men, and come home before the call to the evening prayer. And keep your eyes open — I still have no bracelet!'],
    y_cafe_hi: ['yassine', 'Welcome to the best café in Fez! Baba, this is my friend {name} — the English genius!'],
    l_hello: ['larbi', 'Ahlan! Yassine says you speak good English. Many tourists come here, and my old customers need help too. I pay for good work. You need sixty dirhams? Then let’s work!'],
    l_orders: ['larbi', 'Start with the orders. Listen carefully — my customers don’t like to repeat. Put the right things on the tray.'],
    l_order_ok: ['larbi', 'Perfect! Off you go — while it’s hot!'],
    l_order_bad: ['larbi', 'No, no, no. That’s not what he asked for. Listen again.'],
    l_change: ['larbi', 'You have good ears! Now the till. Customers pay, you give the change. Every dirham counts!'],
    l_change_ok: ['larbi', 'Bravo. Correct to the dirham.'],
    l_change_bad: ['larbi', 'Careful! Count again — I am not a bank!'],
    l_more: ['larbi', 'Good work. The others need you too: Hajj Thami, Ba Allal, Ba Jilali at the TV, and Si Moha on the terrace.'],
    l_later: ['larbi', 'Work first, tea later! Look at the jobs list if you are lost.'],
    l_done: ['larbi', 'Sixty dirhams! You worked like a real café waiter. Sit down — this tea is for you.'],

    o_1: ['jilali', 'Salam! One mint tea and one black coffee, please. Quickly, the match is starting!'],
    o_2: ['moha', 'Two mint teas, please. One without sugar — my doctor is watching me. And a glass of water.'],
    o_3: ['kamal', 'Hi! Can I get a coffee with milk, two orange juices and… do you have harcha? Yes? One harcha, then. Actually, make that two.'],
    o_4: ['thami', 'The usual! … You don’t know the usual? A mint tea, very hot, very sweet. And a msemen with honey.'],
    ch_1: ['jilali', 'Here’s twenty dirhams for my tea and coffee.'],
    ch_2: ['moha', 'Here’s a fifty-dirham note. Two teas and a water.'],
    ch_3: ['kamal', 'I only have a hundred. Sorry! Coffee with milk, two juices and two harcha.'],
    ch_4: ['thami', 'Thirteen dirhams, exactly. Keep the change! Ha!'],

    ji_tv: ['jilali', 'Shh! The derby! Raja against Wydad. But today it’s on the English channel — I don’t understand a word! Listen and tell me what happens.'],
    ji_ok: ['jilali', 'You are better than the radio! Here, for your trouble.'],
    ji_bad: ['jilali', 'Eh? Are you sure? Listen again!'],
    ji_later: ['jilali', 'Shh! I’m watching the replay.'],
    tv_1: ['tv', 'Good evening and welcome to Casablanca! It’s a beautiful night for the derby. Raja are in green, Wydad are in red.'],
    tv_2: ['tv', 'Fifteen minutes gone… and GOAL! Number nine heads it into the net! Raja one, Wydad nil!'],
    tv_3: ['tv', 'It’s half-time. It’s raining now, and the Wydad coach looks very unhappy.'],
    tv_4: ['tv', 'Seventy-eight minutes… penalty for Wydad! He shoots… and he scores! One all!'],
    tv_5: ['tv', 'Four minutes of extra time… and there’s the final whistle! It ends in a draw!'],

    th_hello: ['thami', 'You! Sit. My partner went home to sleep — at five o’clock! Do you know ronda? Easy: the higher card wins. But you must say it in proper English. No English, no points!'],
    th_good: ['thami', 'Correct! Your English is better than your card playing.'],
    th_bad: ['thami', 'What? Say it properly! Higher? Lower? Than what?'],
    th_wrong: ['thami', 'Ha! Look at the cards again, my child. That’s not true!'],
    th_end: ['thami', 'Bah. You won. Here — ten dirhams. Don’t tell anybody I lost to a child.'],
    th_later: ['thami', 'The newspaper says it will rain. The newspaper is always wrong.'],
    th_clue: ['thami', 'A bracelet? Your mother’s? I’ll tell you something. That orange cat from your street — Si Abdellah’s cat — steals everything that shines. Last year he stole my glasses! I found them on a roof.'],

    al_hello: ['allal', 'My son Karim lives in Montreal, in Canada. He has a wife from Quebec and a baby boy — my first grandson! But my English is weak. Can you help me write a letter to him?'],
    al_details: ['allal', 'Tell him I am fine, but my knee hurts when it rains. Tell him the café is the same as always. And ask him: when will he bring the baby to Fez?'],
    al_thanks: ['allal', 'Mashallah! When Karim reads this, he will cry. Thank you, {name}. Take this.'],
    al_later: ['allal', 'I am imagining my grandson’s face…'],

    mo_hello: ['moha', 'Ah, a student! Let’s see if English is as wise as Darija. I tell you a Moroccan proverb, and you find the English proverb that means the same.'],
    mo_p1: ['moha', 'We say: he who wants honey must be patient with the bee’s sting.'],
    mo_p2: ['moha', 'We say: every beetle is a gazelle in its mother’s eyes.'],
    mo_p3: ['moha', 'We say: there is no smoke without fire.'],
    mo_p4: ['moha', 'We say: what is written cannot be escaped.'],
    mo_p5: ['moha', 'We say: what has passed is dead.'],
    mo_ok: ['moha', 'Wise like an old man! Here, you deserve this.'],
    mo_bad: ['moha', 'Hmm, no. Think about the meaning, not the words.'],
    mo_later: ['moha', 'Patience is the key to happiness. That one is the same in English, I think.'],
    ka_later: ['kamal', 'Sorry, I’m on a video call. My cousin is in Spain!'],

    x_thursday: ['mama', 'Your aunt Fatna is coming tomorrow. She says she knows somebody who can find my bracelet… Lalla Mimouna, the chouafa. Oh no.']
  });

  /* ---------------- SCHOOL ---------------- */
  const SCHOOL = {
    title: 'A Day at School', level: 'A2 → B1',
    // the late note: what Ustad Brahim checks
    note: { minWords: 15, sorry: /\b(sorry|apologi[sz]e|apologies|excuse me)\b/i, because: /\bbecause\b/i,
      past: /\b(was|were|had|did|woke|got|forgot|missed|slept|ran|came|went|took|left|lost|found|didn’t|didn't|couldn’t|couldn't|\w{3,}ed)\b/i },
    dictation: ['br_d1', 'br_d2', 'br_d3', 'br_d4', 'br_d5'],
    // Yassine's homework: words in [wrong|right|other,options] are mistakes
    homework: 'Last weekend I [go|went|goes,gone] to the beach with my [familly|family|famili,familys]. The weather was very hot, so we [swimmed|swam|swimming,swum] in the sea. My little brother is [more taller|taller|most tall,more tall] than me now. He [don’t|doesn’t|isn’t,aren’t] like fish, but he ate three [sandwichs|sandwiches|sandwich,sandwichies]. It was the best day of the summer!',
    quiz: [
      { q: 'Past of “buy”', o: ['buyed', 'bought', 'brought'], a: 1 },
      { q: 'Opposite of “expensive”', o: ['cheap', 'poor', 'short'], a: 0 },
      { q: 'I was born ___ 2013.', o: ['on', 'in', 'at'], a: 1 },
      { q: 'Plural of “child”', o: ['childs', 'childrens', 'children'], a: 2 },
      { q: 'My bag is ___ than yours.', o: ['heavyer', 'heavier', 'more heavy'], a: 1 },
      { q: 'Which spelling is correct?', o: ['beautifull', 'beatiful', 'beautiful'], a: 2 },
      { q: 'Past of “teach”', o: ['taught', 'teached', 'thought'], a: 0 },
      { q: 'The cat is sleeping ___ the table.', o: ['under', 'during', 'between'], a: 0 },
      { q: 'Opposite of “arrive”', o: ['reach', 'leave', 'come'], a: 1 },
      { q: 'She ___ English every day.', o: ['study', 'studys', 'studies'], a: 2 },
      { q: 'Plural of “knife”', o: ['knives', 'knifes', 'knifs'], a: 0 },
      { q: 'I have lived in Fez ___ 2019.', o: ['for', 'since', 'from'], a: 1 },
      { q: 'Past of “catch”', o: ['catched', 'cought', 'caught'], a: 2 },
      { q: 'Opposite of “noisy”', o: ['quite', 'quiet', 'loud'], a: 1 },
      { q: 'We ___ watching TV when the lights went out.', o: ['were', 'was', 'are'], a: 0 },
      { q: 'Which word is a verb?', o: ['happy', 'quickly', 'borrow'], a: 2 }
    ],
    quizCount: 8, quizSeconds: 10, salmaSkill: .72,
    sentences: ['an_s1', 'an_s2', 'an_s3', 'an_s4', 'an_s5'],
    notice: 'SCHOOL TRIP TO CHEFCHAOUEN — THE BLUE CITY\nDate: Saturday the 19th. Meet at the school gate at 6:30 a.m. The bus leaves at 7:00 sharp!\nPrice: 120 dirhams (bus, lunch and a guide).\nBring: a hat, water, comfortable shoes and a jacket — it is cold in the mountains.\nPhones: not allowed during the visit of the old town (Ustad Brahim’s rule!).\nPay Ustad Brahim before Friday. Only 30 places!',
    noticeQ: [
      { q: 'What time does the bus leave?', o: ['At 6:30', 'At 7:00', 'At 7:30'], a: 1 },
      { q: 'How much does the trip cost? (type a number)', type: 'num', a: 120 },
      { q: 'Why should you bring a jacket?', o: ['Because it may rain', 'Because it is cold in the mountains', 'Because the bus is cold'], a: 1 },
      { q: 'When must you pay?', o: ['Before Friday', 'On Saturday morning', 'At the school gate'], a: 0 },
      { q: 'What is included in the price?', o: ['Only the bus', 'The bus, lunch and a guide', 'Lunch and a hat'], a: 1 },
      { q: 'True or false: you can use your phone everywhere during the trip.', o: ['True', 'False'], a: 1 }
    ]
  };

  /* ---------------- CAFÉ ---------------- */
  const MENU = {
    tea: { n: 'mint tea', icon: '🍵', price: 7 }, teans: { n: 'mint tea without sugar', icon: '🍵🚫', price: 7 },
    black: { n: 'black coffee', icon: '☕', price: 8 }, nous: { n: 'coffee with milk (nous-nous)', icon: '🥛☕', price: 10 },
    juice: { n: 'orange juice', icon: '🍊', price: 12 }, water: { n: 'glass of water', icon: '💧', price: 5 },
    msemen: { n: 'msemen with honey', icon: '🥞', price: 6 }, harcha: { n: 'harcha', icon: '🫓', price: 5 }
  };
  const CAFE = {
    title: 'Café Yassine', level: 'A2 → B1', goal: 60, menu: MENU,
    orders: [
      { line: 'o_1', who: 'jilali', tray: { tea: 1, black: 1 } },
      { line: 'o_2', who: 'moha', tray: { tea: 1, teans: 1, water: 1 } },
      { line: 'o_3', who: 'kamal', tray: { nous: 1, juice: 2, harcha: 2 } },
      { line: 'o_4', who: 'thami', tray: { tea: 1, msemen: 1 } }
    ],
    orderPay: 4,
    change: [
      { line: 'ch_1', who: 'jilali', paid: 20, items: { tea: 1, black: 1 } },
      { line: 'ch_2', who: 'moha', paid: 50, items: { tea: 1, teans: 1, water: 1 } },
      { line: 'ch_3', who: 'kamal', paid: 100, items: { nous: 1, juice: 2, harcha: 2 } },
      { line: 'ch_4', who: 'thami', paid: 13, items: { tea: 1, msemen: 1 } }
    ],
    changePay: 10,
    football: [
      { line: 'tv_1', q: 'Which team plays in green?', o: ['Raja', 'Wydad', 'We don’t know'], a: 0 },
      { line: 'tv_2', q: 'When did Raja score?', o: ['In the 9th minute', 'In the 15th minute', 'In the 50th minute'], a: 1 },
      { line: 'tv_3', q: 'What was the weather like at half-time?', o: ['Sunny', 'Windy', 'Rainy'], a: 2 },
      { line: 'tv_4', q: 'How did Wydad score?', o: ['With a header', 'With a penalty', 'With a free kick'], a: 1 },
      { line: 'tv_5', q: 'What was the final score? (type it, e.g. “2-0”)', type: 'score', a: /\b(1\s*[-–:]\s*1|one\s*(all|-?\s*one)|1\s*all|draw)\b/i }
    ],
    footballPay: 10,
    // ronda (Spanish deck): 10 = jack, 11 = horse, 12 = king
    cards: { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 10: 'jack', 11: 'horse', 12: 'king' },
    ronda: [[7, 4], [3, 6], [12, 10], [2, 11], [5, 5]],
    rondaPay: 10,
    letter: { minWords: 30, checks: [
      [/\b(dear|hello|hi|my dear)\s+karim\b/i, 'Start with a greeting: “Dear Karim,”'],
      [/\b(fine|well|good|ok|okay|healthy)\b/i, 'Say that his father is fine.'],
      [/\bknee\b/i, 'Mention his knee (it hurts when it rains).'],
      [/\brain/i, '…when it rains.'],
      [/\bcaf(e|é)(?![a-z])/i, 'Say something about the café (it is the same as always).'],
      [/\b(when|will you|can you|could you)\b[^?]*\?/i, 'Ask a question with “?”: when will he bring the baby to Fez?'],
      [/\b(baby|grandson|son)\b/i, 'Mention the baby.'],
      [/\b(love|best wishes|kisses|hugs|your father|dad|baba|take care)\b/i, 'Finish the letter: “Love, your father”.']
    ] },
    letterPay: 15,
    proverbs: [
      { line: 'mo_p1', a: 'No pain, no gain.' },
      { line: 'mo_p2', a: 'Beauty is in the eye of the beholder.' },
      { line: 'mo_p3', a: 'There’s no smoke without fire.' },
      { line: 'mo_p4', a: 'What will be, will be.' },
      { line: 'mo_p5', a: 'Let bygones be bygones.' }
    ],
    proverbExtra: 'The early bird catches the worm.',
    proverbPay: 10
  };

  /* the week: chapters and the bracelet mystery */
  const WEEK = {
    days: [
      { id: 'mon', name: 'Monday', place: 'The Souk', icon: '🧺', blurb: 'Mama’s shopping list, bargaining, the sandal' },
      { id: 'tue', name: 'Tuesday', place: 'School', icon: '🕌', blurb: 'Late note, dictation, quiz battle, the trip notice' },
      { id: 'wed', name: 'Wednesday', place: 'Café Yassine', icon: '☕', blurb: 'Work at the café to earn 60 dh for the trip' },
      { id: 'thu', name: 'Thursday', place: 'Dar Chouafa', icon: '🔮', blurb: 'Coming next', locked: true },
      { id: 'fri', name: 'Friday', place: 'The Hammam', icon: '♨️', blurb: 'Coming next', locked: true }
    ],
    clues: {
      yassine: 'Yassine saw an orange cat on your roof with something shiny in its mouth (Tuesday morning).',
      thami: 'Hajj Thami says Si Abdellah’s orange cat steals everything that shines — once he stole Thami’s glasses and left them on a roof.'
    }
  };

  /* parse “[wrong|right|opt,opt]” homework into tokens */
  function homeworkTokens(t) {
    const out = []; const re = /\[([^|\]]+)\|([^|\]]+)\|([^\]]+)\]|([^\s[]+)/g; let m;
    while ((m = re.exec(t))) { if (m[1]) out.push({ w: m[1], fix: m[2], opts: [m[2]].concat(m[3].split(',')) }); else out.push({ w: m[4] }); }
    return out;
  }
  /* change due for an order */
  const changeDue = c => c.paid - Object.entries(c.items).reduce((a, [k, q]) => a + MENU[k].price * q, 0);

  Object.assign(F, { SCHOOL, CAFE, WEEK, homeworkTokens, changeDue });
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
