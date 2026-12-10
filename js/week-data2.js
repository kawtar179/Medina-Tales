/* ==========================================================================
   Medina Tales: Fez — "A Week in Fez", part 2:
   Thursday: Dar Chouafa · Friday: the hammam · Saturday: the roof and the bus
   Edit freely: every line can be recorded with real voices in studio.html.
   ========================================================================== */
(function (G) {
  const F = G.FEZ && G.FEZ.CAFE ? G.FEZ : (typeof require === 'function' ? require('./week-data.js') : null);
  const C = F.CHARACTERS, copy = (id, extra) => Object.assign({}, C[id], extra || {});

  Object.assign(C, {
    fatna:    { name: 'Aunt Fatna', role: 'Mama’s sister — believes everything, loves drama', icon: '👩🏽‍🦱', color: '#2f7a5a', flite: 'slt', fliteShift: 1.06,
                voice: { female: true, rate: 1.06, pitch: 1.12, prefer: ['Jenny', 'Aria', 'Michelle', 'Neerja', 'Emma', 'Google US English', 'Samantha', 'Zira'] } },
    mimouna:  { name: 'Lalla Mimouna', role: 'the chouafa — theatrical, mysterious… and very clever', icon: '🔮', color: '#7a2ab0', flite: 'slt', fliteShift: .88,
                voice: { female: true, rate: .86, pitch: .82, prefer: ['Sonia', 'Hazel', 'Libby', 'Moira', 'Fiona', 'Aria', 'Victoria', 'Karen', 'Google UK English Female', 'Zira'] } },
    said:     { name: 'Saïd', role: 'Lalla Mimouna’s nephew', icon: '🧒🏽', color: '#3a3a5a', flite: 'kal16', fliteShift: 1.06,
                voice: { female: false, rate: 1.08, pitch: 1.1, prefer: ['Brian', 'Eric', 'Andrew', 'Google US English Male', 'Mark'] } },
    bouchaib: { name: 'Ba Bouchaib', role: 'the kessal (the man who scrubs you) — strong arms, big heart', icon: '💪🏽', color: '#1d5fa8', flite: 'rms', fliteShift: .9,
                voice: { female: false, rate: .95, pitch: .85, prefer: ['Guy', 'Davis', 'Tony', 'Christopher', 'Roger', 'David'] } },
    hadda:    { name: 'Mi Hadda', role: 'the kessala (the woman who scrubs you) — strong arms, big heart', icon: '💪🏽', color: '#c0507a', flite: 'slt', fliteShift: .95,
                voice: { female: true, rate: .95, pitch: .92, prefer: ['Sonia', 'Libby', 'Aria', 'Jenny', 'Hazel', 'Google UK English Female', 'Zira'] } },
    hbaba: copy('baba'), habdellah: copy('abdellah'), hmama: copy('mama'), hzineb: copy('zineb')
  });

  Object.assign(F.LINES, {
    /* ================= THURSDAY · DAR CHOUAFA ================= */
    f_th_arrive: ['fatna', 'Salam alaykum, my darlings! Khadija, stop crying about that bracelet. I have the solution: Lalla Mimouna! She sees everything — the past, the future, even what you ate yesterday!'],
    m_th_doubt: ['mama', 'A chouafa? Fatna, please. Last time she told you that you would marry a prince. You married a plumber.'],
    f_th_plumber: ['fatna', 'A plumber IS a prince in my house! Tonight, after dinner, I am taking the child with me. Young eyes see better.'],
    m_th_ok: ['mama', 'Fine. But you stay next to your aunt, you don’t eat anything there, and you are home before ten.'],
    f_th_door: ['fatna', 'Here we are. Dar Chouafa. Don’t touch anything, don’t laugh, and whatever happens… don’t look into the mirror for too long.'],
    mi_welcome: ['mimouna', 'Welcome… welcome. I was waiting for you, {name}. The smoke told me you would come tonight. Sit down. Breathe the bkhour. The invisible ones are listening.'],
    mi_alum: ['mimouna', 'Alum on the coals! Look how it cracks… look how it twists! The smoke has shapes… I see gold. I see a circle of gold.'],
    f_th_amazed: ['fatna', 'A circle of gold! The bracelet! Did you hear that? She knows everything!'],
    mi_r1: ['mimouna', 'First, the smoke will speak about tomorrow. But the invisible ones are very strict about grammar. Choose the right words… or the smoke will go cold.'],
    mi_good: ['mimouna', 'Yes… yes! The smoke is warm. The invisible ones like you.'],
    mi_bad: ['mimouna', 'Hmm! The smoke is cold. The invisible ones did not like that. Try again.'],
    mi_r2: ['mimouna', 'Now, the mirror. Ask it questions — but perfect questions! The mirror never answers a broken question.'],
    mi_mirror_no: ['mimouna', 'The mirror is silent. Your question is broken. Fix it!'],
    mir_a1: ['mimouna', 'The mirror says… it is high… higher than you think… where the wind dries the clothes.'],
    mir_a2: ['mimouna', 'The mirror says… someone small… someone with soft feet… someone who never says sorry.'],
    mir_a3: ['mimouna', 'The mirror says… on Monday night, under the moon, when everybody was sleeping.'],
    mir_a4: ['mimouna', 'The mirror… the mirror says… hmm. The mirror does not want to answer that one.'],
    mi_r3: ['mimouna', 'And now… the dance! Music! The invisible ones are coming to dance with us. Finish my instructions correctly, or they will step on your feet!'],
    mi_r3_done: ['mimouna', 'Ahh… the invisible ones are tired. Me too. My poor back…'],
    mi_r4: ['mimouna', 'Here is your prophecy. I wrote it with saffron ink. Read it carefully, {name}.'],
    mi_final: ['mimouna', 'Listen to the final prophecy! The thief lives in your street. The thief is orange, like a sunset. The thief once stole the glasses of an old man at the café. Now… give me fifty more dirhams, and the invisible ones will tell me the name.'],
    said_caught: ['said', 'Aaah! Khalti Mimouna! They caught me!'],
    mi_caught: ['mimouna', 'Hmm. Well. Hmm. This is Saïd, my nephew. He… helps the invisible ones. With a fan. And some fishing line.'],
    f_th_shock: ['fatna', 'Fifty dirhams! For a fan and some fishing line?!'],
    mi_how: ['mimouna', 'Tell me, {name}, little detective. How did you know?'],
    mi_respect: ['mimouna', 'Clever. Very clever. You know, I don’t see the future. I just listen. People talk at the café, at the hammam, at the souk… and I listen. So here is a real tip, for free: cats love high places. Look up, not down.'],
    mi_money: ['mimouna', 'And Fatna, here are your fifty dirhams. Don’t tell anyone, or nobody will come anymore.'],
    f_th_bye: ['fatna', 'I will never come back here again. Never! … Maybe next month.'],

    /* ================= FRIDAY · THE HAMMAM ================= */
    hb_go: ['hbaba', 'Yallah, {name}, champion! Friday is hammam day. After all that chouafa smoke, you need a good wash. Bring the black soap and the kessa glove!'],
    hm_go: ['hmama', 'Yallah, {name}, habibti! Friday is hammam day. After all that chouafa smoke, you need a good wash. Bring the black soap, the kessa glove and the ghassoul!'],
    bo_hello: ['bouchaib', 'Welcome, welcome! I am Ba Bouchaib, the best kessal in Fez. Nobody leaves my hammam with dirt… or with secrets!'],
    ha_hello: ['hadda', 'Welcome, my daughter! I am Mi Hadda, the best kessala in Fez. Nobody leaves my hammam with dirt… or with secrets!'],
    bo_steps: ['bouchaib', 'First, tell me: do you know how to do the hammam properly? Put the steps in the right order.'],
    ha_steps: ['hadda', 'First, tell me: do you know how to do the hammam properly? Put the steps in the right order.'],
    bo_ok: ['bouchaib', 'Bravo! A real hammam expert.'],
    ha_ok: ['hadda', 'Bravo! A real hammam expert.'],
    bo_rooms: ['bouchaib', 'Cold, warm, hot… do you know your rooms? Answer my questions while you relax.'],
    ha_rooms: ['hadda', 'Cold, warm, hot… do you know your rooms? Answer my questions while you relax.'],
    bo_pairs: ['bouchaib', 'Now, sit down, I scrub your back. And listen carefully — in here, with the water and the echo, words sound very similar!'],
    ha_pairs: ['hadda', 'Now, sit down, I scrub your back. And listen carefully — in here, with the water and the echo, words sound very similar!'],
    bo_later: ['bouchaib', 'Relax, relax. The steam does the work.'],
    ha_later: ['hadda', 'Relax, relax. The steam does the work.'],
    hb_req: ['hbaba', 'Now help me. Ask people politely. In the hammam we are always polite — the walls have ears!'],
    hm_req: ['hmama', 'Now help me. Ask people politely. In the hammam we are always polite — the walls have ears!'],
    hb_yes: ['hbaba', 'Of course! Here you are.'], hm_yes: ['hmama', 'Of course! Here you are.'],
    hab_yes: ['habdellah', 'With pleasure, my child.'], hz_yes: ['hzineb', 'With pleasure, habibti!'],
    bo_yes: ['bouchaib', 'Of course! Turn around.'], ha_yes: ['hadda', 'Of course! Turn around.'],
    x_rude: ['hbaba', 'Hey! Not like that. In the hammam, we ask politely.'],
    x_rude_f: ['hmama', 'Hey! Not like that. In the hammam, we ask politely.'],
    mp_soap_m: ['bouchaib', 'Where is the soap?'], mp_hot_m: ['bouchaib', 'This room is very hot!'], mp_ship_m: ['bouchaib', 'My son works on a ship.'], mp_full_m: ['bouchaib', 'The bucket is full.'], mp_cold_m: ['bouchaib', 'The water is cold.'], mp_back_m: ['bouchaib', 'I’ll scrub your back.'],
    mp_soap_f: ['hadda', 'Where is the soap?'], mp_hot_f: ['hadda', 'This room is very hot!'], mp_ship_f: ['hadda', 'My son works on a ship.'], mp_full_f: ['hadda', 'The bucket is full.'], mp_cold_f: ['hadda', 'The water is cold.'], mp_back_f: ['hadda', 'I’ll scrub your back.'],
    g1_m: ['habdellah', 'Did you hear? Last night I couldn’t sleep, so I went up to my roof at midnight.'],
    g2_m: ['hbaba', 'At midnight? Why, Si Abdellah?'],
    g3_m: ['habdellah', 'The moon was beautiful. And I saw my Bechir on YOUR roof, with something shiny in his mouth! He went behind your water tank.'],
    g4_m: ['hbaba', 'Behind our water tank? Bechir has a secret hiding place on our roof?!'],
    g1_f: ['hzineb', 'Did you hear? Last night I couldn’t sleep, so I went up to my roof at midnight to bring in the laundry.'],
    g2_f: ['hmama', 'At midnight? Why, Zineb?'],
    g3_f: ['hzineb', 'Never mind why! I saw Si Abdellah’s cat, Bechir, on YOUR roof, with something shiny in his mouth! He went behind your water tank.'],
    g4_f: ['hmama', 'Behind our water tank? My bracelet!'],
    hb_end: ['hbaba', 'Ahh… I feel like a new man. Tomorrow morning, before the bus, we go up on the roof. Together.'],
    hm_end: ['hmama', 'Ahh… I feel like a new woman. Tomorrow morning, before the bus, we go up on the roof. Together.'],

    /* ================= SATURDAY · THE ROOF AND THE BUS ================= */
    m_sa_dawn: ['mama', 'Six o’clock! The bus leaves at seven. Is your bag ready? … And my bracelet… I keep thinking about that water tank.'],
    m_sa_who: ['mama', 'So, detective {name}. You collected the clues all week. Who took my bracelet?'],
    m_sa_wrong: ['mama', 'Hmm, really? Look at your clues again.'],
    m_sa_climb: ['mama', 'Then let’s go up! Hold the ladder… slowly… slowly!'],
    m_sa_found: ['mama', 'My bracelet!! And my spoon! And Baba’s glasses! And… a sock? Bechir, you little thief!'],
    m_sa_story: ['mama', 'Tell me everything. How did you find out? From the beginning!'],
    m_sa_proud: ['mama', 'My clever {hb}. Here — ten dirhams for the detective. Now run, the bus is waiting!'],
    br_sa_bus: ['brahim', 'Six fifty-nine! {name}… you are on time?! This is a miracle! Get on the bus, everybody!'],
    y_sa_bus: ['yassine', 'Hey, {name}! Did you find your mother’s bracelet?'],
    y_sa_cat: ['yassine', 'The cat?! I told you! I saw him on Tuesday! I’m a genius too!'],
    s_sa_bus: ['salma', 'Chefchaouen, here we come! And this time, I’m sitting next to the window.'],
    an_sa_bus: ['anas', 'I’m a little scared of buses… but I’m sitting next to you, OK?']
  });

  /* ---------------- THURSDAY ---------------- */
  const CHOUAFA = {
    title: 'Dar Chouafa', level: 'A2 → B1',
    future: [
      { q: 'Look at the smoke! It is turning purple. Something strange ___ happen.', o: ['is going to', 'will', 'happens'], a: 0, why: 'We can see it now (evidence) → “be going to”.' },
      { q: 'Oh! A candle went out. Wait, I ___ light it again.', o: ['will', 'am going to', 'light'], a: 0, why: 'A decision at the moment of speaking → “will”.' },
      { q: 'Your class ___ to Chefchaouen on Saturday. The bus is booked.', o: ['is going', 'goes to going', 'will to go'], a: 0, why: 'A fixed plan with a booking → present continuous.' },
      { q: 'I promise the bracelet ___ come back to your mother.', o: ['will', 'is coming', 'comes'], a: 0, why: 'A promise → “will”.' },
      { q: 'The bus ___ at seven o’clock sharp, says the timetable.', o: ['leaves', 'is leaving to', 'will leaving'], a: 0, why: 'A timetable → present simple.' }
    ],
    mirror: [
      { task: 'Ask WHERE the bracelet is.', ok: /^\s*where(’s|'s|\s+is)\s+(the\s+|my\s+mother[’']?s\s+|my\s+mum[’']?s\s+|my\s+mom[’']?s\s+|mama[’']?s\s+|her\s+)?(gold(en)?\s+)?bracelet(\s+now)?\s*\?\s*$/i, answer: 'mir_a1' },
      { task: 'Ask WHO took it.', ok: /^\s*who\s+(took|has taken|stole|has stolen|has|did take)\s+(it|the|my|her|mama[’']?s)\b.*\?\s*$/i, answer: 'mir_a2' },
      { task: 'Ask WHEN it disappeared.', ok: /^\s*(when\s+did\s+(it|the|my|her|mama[’']?s)\b.*\b(disappear|go|vanish|go missing|get lost)\b.*\?|when\s+was\s+(it|the bracelet)\s+(taken|stolen|lost)\b.*\?)\s*$/i, answer: 'mir_a3' },
      { task: 'Ask IF the thief is a person (a yes/no question).', ok: /^\s*(is|was)\s+(the\s+thief|it|he|she)\s+a\s+(person|human|human being|man|woman)\s*\?\s*$/i, answer: 'mir_a4' }
    ],
    conditionals: [
      { q: 'If you ___ your eyes, the spirits ___ around you.', o: ['close … will dance', 'will close … dance', 'closed … will dance'], a: 0 },
      { q: 'If the candle ___ higher, it ___ a good sign.', o: ['flies … will be', 'will fly … is', 'flew … will be'], a: 0 },
      { q: 'If you ___, the invisible ones ___ angry.', o: ['laugh … will get', 'will laugh … get', 'laughed … will get'], a: 0 },
      { q: 'If your aunt ___ me fifty more dirhams, I ___ the thief’s name.', o: ['gives … will tell', 'will give … tell', 'gave … will tell'], a: 0 },
      { q: 'The spirits ___ you if you ___ them nicely.', o: ['will help … ask', 'help … will ask', 'helped … ask'], a: 0 }
    ],
    prophecy: [
      ['Your mother’s bracelet is made of gold.', 'fact'],
      ['A dark force wants your family’s treasure.', 'guess'],
      ['Last year, Hajj Thami lost his glasses, and they were found on a roof.', 'fact'],
      ['Your aunt Fatna paid fifty dirhams for this visit.', 'fact'],
      ['Great luck is waiting for you in a blue city.', 'guess'],
      ['The invisible ones never lie.', 'guess']
    ],
    trick: [
      { q: 'Where did Lalla Mimouna probably hear about Hajj Thami’s glasses?', o: ['At Café Yassine — everybody talks there', 'From the invisible ones', 'In a dream'], a: 0 },
      { q: 'What did you see under the middle curtain during the dance?', o: ['A red shoe', 'A black cat', 'Nothing at all'], a: 0 },
      { q: 'So why do the scarves “dance”?', o: ['Because spirits move them', 'Because someone behind the curtain moves them', 'Because of the wind from the door'], a: 1 },
      { q: 'What do you do now?', o: ['Pull the middle curtain!', 'Give her fifty more dirhams', 'Run home'], a: 0 }
    ],
    how: { because: /\bbecause\b/i, keys: /\b(caf[eé]|thami|glasses|curtain|shoe|strings?|fishing line|fan|sa[iï]d|nephew|gossip|heard|listen)/gi, minKeys: 2 }
  };

  /* ---------------- FRIDAY ---------------- */
  const HAMMAM = {
    title: 'The Hammam', level: 'A2 → B1',
    steps: ['First, sit in the warm room and relax.', 'Then, wash your body with black soap.', 'After that, the kessal scrubs your skin with the kessa glove.', 'Next, put ghassoul clay on your hair.', 'Finally, rinse with warm water and rest in the cold room.'],
    stepsF: ['First, sit in the warm room and relax.', 'Then, wash your body with black soap.', 'After that, the kessala scrubs your skin with the kessa glove.', 'Next, put ghassoul clay on your hair.', 'Finally, rinse with warm water and rest in the cold room.'],
    requests: [
      { m: 'The bucket of hot water is next to Si Abdellah. Ask him for it.', f: 'The bucket of hot water is next to Lalla Zineb. Ask her for it.', key: /\bbucket\b/i, who: { m: 'habdellah', f: 'hzineb' }, yes: { m: 'hab_yes', f: 'hz_yes' } },
      { m: 'You want Ba Bouchaib to scrub your back. Ask him.', f: 'You want Mi Hadda to scrub your back. Ask her.', key: /\b(scrub|back)\b/i, who: { m: 'bouchaib', f: 'hadda' }, yes: { m: 'bo_yes', f: 'ha_yes' } },
      { m: 'You need more black soap. Ask your father.', f: 'You need more black soap. Ask your mother.', key: /\bsoap\b/i, who: { m: 'hbaba', f: 'hmama' }, yes: { m: 'hb_yes', f: 'hm_yes' } },
      { m: 'The door is open and you are cold. Ask your father to close it.', f: 'The door is open and you are cold. Ask your mother to close it.', key: /\b(clos(e|ing)|shut(ting)?)\b.*\bdoor\b|\bdoor\b.*\b(clos(e|ing)|shut)/i, who: { m: 'hbaba', f: 'hmama' }, yes: { m: 'hb_yes', f: 'hm_yes' } }
    ],
    polite: /\b(could|can|would|will)\s+you\b|\bwould\s+you\s+mind\b|\bmay\s+i\s+(have|get|borrow)\b|\bcould\s+i\s+(have|get|borrow)\b/i,
    rude: /^\s*(give|pass|scrub|close|shut|bring|get)\b/i,
    rooms: [
      { q: 'The hot room is ___ than the warm room.', o: ['hotter', 'more hot', 'hottest'], a: 0 },
      { q: 'The cold room is the ___ room in the hammam.', o: ['coldest', 'colder', 'most cold'], a: 0 },
      { q: 'The warm room is ___ hot ___ the hot room.', o: ['not as … as', 'not so … than', 'less … as'], a: 0 },
      { q: 'Where do you rest at the end?', o: ['In the cold room', 'In the hot room', 'On the roof'], a: 0 },
      { q: 'The water in the hot room is ___ than the water in the cold room.', o: ['warmer', 'more warm', 'warmest'], a: 0 }
    ],
    pairs: [['soap', ['soap', 'soup']], ['hot', ['hot', 'hut']], ['ship', ['ship', 'sheep']], ['full', ['full', 'fool']], ['cold', ['cold', 'gold']], ['back', ['back', 'bag']]],
    gossipQ: [
      { q: 'When did the neighbour go up to the roof?', o: ['At midnight', 'At noon', 'Early in the morning'], a: 0 },
      { q: 'Whose roof was the cat on?', o: ['Our roof', 'The neighbour’s roof', 'The hammam roof'], a: 0 },
      { q: 'What was in the cat’s mouth?', o: ['Something shiny', 'A fish', 'A sock'], a: 0 },
      { q: 'Where did the cat go?', o: ['Behind our water tank', 'Into the laundry basket', 'Down the stairs'], a: 0 }
    ]
  };

  /* ---------------- SATURDAY ---------------- */
  const FINALE = {
    suspects: [
      { id: 'fatna', name: 'Aunt Fatna', icon: '👩🏽‍🦱', why: 'She loves gold… but she was not in the house on Monday night.' },
      { id: 'mimouna', name: 'Lalla Mimouna', icon: '🔮', why: 'She only knows what people tell her. She never came to your house.' },
      { id: 'thami', name: 'Hajj Thami', icon: '👴🏽', why: 'He was at the café — and somebody stole HIS glasses too!' },
      { id: 'bechir', name: 'Bechir the cat', icon: '🐈', why: '' },
      { id: 'you', name: 'You', icon: '🧒🏽', why: 'You promised Mama you didn’t take it!' }
    ],
    culprit: 'bechir',
    explain: { because: /\bbecause\b/i, culprit: /\b(bechir|the cat|cat)\b/i, keys: /\b(roof|shiny|glasses|water tank|tank|high places?|midnight|orange|sardines?|steals?|stole)\b/gi, minKeys: 2 },
    story: { minWords: 30, seq: /\b(first|then|after that|next|finally|on (monday|tuesday|wednesday|thursday|friday))\b/gi, minSeq: 2, bracelet: /\bbracelet\b/i }
  };

  F.WEEK.days = [
    { id: 'mon', name: 'Monday', place: 'The Souk', icon: '🧺' },
    { id: 'tue', name: 'Tuesday', place: 'School', icon: '🕌' },
    { id: 'wed', name: 'Wednesday', place: 'Café Yassine', icon: '☕' },
    { id: 'thu', name: 'Thursday', place: 'Dar Chouafa', icon: '🔮' },
    { id: 'fri', name: 'Friday', place: 'The Hammam', icon: '♨️' },
    { id: 'sat', name: 'Saturday', place: 'The Roof', icon: '🚌' }
  ];
  Object.assign(F.WEEK.clues, {
    mimouna: 'Lalla Mimouna is a clever listener, not a magician: she heard about Thami’s glasses at the café. Her real tip: “Cats love high places. Look up, not down.”',
    hammam: 'At the hammam, a neighbour said: at midnight, Bechir was on YOUR roof with something shiny in his mouth — he went behind your water tank!'
  });

  Object.assign(F, { CHOUAFA, HAMMAM, FINALE });
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
})(typeof window !== 'undefined' ? window : globalThis);
