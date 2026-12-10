# 🏮 Medina Tales — Fez story + Grandparents' farm

An English-learning game set in Morocco, with two places you can travel between:

| | Place | What you do there |
|---|---|---|
| 🏙 | **Fez (the city)** — *story time* | Live a morning in the medina: Mama's shopping list, the souk, bargaining, side quests, cats… |
| 🌳 | **Grandparents' farm (the countryside)** — *daily learning* | Your old Mistake Farm, now a spring farm in the Moroccan countryside with Jeddi and Jedda. Daily plan, grammar, vocabulary, listening, reading, writing, fixing your mistakes. |

No account and no password: you just type the name you want to be called and choose **habibi** (boy) or **habibti** (girl). Everyone in the story calls you by your name, and your progress is shared between the two places.

---

## ▶️ How to run it (beginner steps)

> ⚠️ After unzipping, open the folder that **contains `index.html` and `server.js`**.
> Windows sometimes makes a folder inside a folder (`Medina_Tales\Medina_Tales`). If you don't see `server.js`, go one folder deeper.

### Easiest (Windows): double-click
Double-click **`Start-Game-Windows.bat`**. A black window opens (leave it open) and the game opens in your browser at `http://localhost:8080`.
To stop, close the black window.

### VS Code + terminal
1. **File → Open Folder…** → choose the `Medina_Tales` folder (the one with `server.js`).
2. **Terminal → New Terminal**.
3. Type `node server.js` and press **Enter**. You should see `Medina Tales: Fez is running!`
   - Don't use `npm start` in PowerShell — it is often blocked ("running scripts is disabled"). `node server.js` does the same thing and is never blocked. (`npm.cmd start` also works.)
4. Ctrl + click `http://localhost:8080`.
5. To stop: click in the terminal and press **Ctrl + C**.

Optional: `node tests/demo.test.js` runs the city checks; `npm.cmd test` runs all 3,600+ checks.
There is **nothing to install** — no `npm install`, no packages, no API keys.

> 💾 Progress is saved in your browser. `http://localhost:8080` and double-clicking the files (`file://…`) keep **separate** saves, so pick one way and stick with it (the .bat / `node server.js` way is best).

---

## 🗺 Switching between the city and the countryside
- **Home page** (`index.html`): type your name, choose habibi 👦🏽 or habibti 👧🏽, then choose **🏙 Fez story** or **🌳 Grandparents' farm**. A short taxi animation takes you there.
- **In the farm:** the **🏙 Go to Fez** button at the top.
- **In the city:** the **🌳 Farm** button at the top.
- **Change player** (home page or farm) lets someone else type their name on the same computer. Each name keeps its own progress.

## 🙋 Your name and your character
- People in the story use **your name** (Mama, Baba, Ustad Brahim, Yassine, Si Abdellah, the chouafa…) and Mama and Baba call you **habibi** or **habibti**. The browser voices say your name out loud.
- **habibi** = you play a **boy** (boy's clothes and short hair, a boy's voice); **habibti** = you play a **girl** (long hair with a hair band, a dress, a girl's voice).
- Your own lines are spoken too. The best girl's voice is Microsoft **Ana** in Edge.
- Lines with your name are read by the browser voice (recorded clips can't know your name). In the Voice Studio these lines show *[your name]*.

---

## ⭐ The star shop (farm → Fez)
Stars ⭐ are earned at the **grandparents' farm** (right answers, fixed mistakes, the daily plan) and by finishing days in Fez. Spend them in **Hanout Nejma, the star shop**: the **⭐ button** at the top of the Fez screen, or the **Star shop** button on the Fez start screen.

| Outfits (yours for ever, wear or take off) | Stars |
|---|---|
| ⚽ Red football shirt · 💙 Chefchaouen blue shirt | 20 · 15 |
| 🧥 Green djellaba (boys) · 👘 Purple and gold kaftan (girls) | 35 |
| 🎩 Red tarbouch · 🧢 Black cap · 🌸 Pink hair band (girls) | 25 · 15 · 10 |
| 🥿 Yellow babouches · 🎒 Orange school bag | 15 · 10 |

| Perks (one use each) | Stars | What it does |
|---|---|---|
| 💰 Pocket money | 15 | +20 dirhams on your next Monday (shopping) or Wednesday (trip jar) |
| 🍵 Memory mint tea | 10 | one free memory hint on Monday (no memory star lost) |
| 📒 Golden notebook | 20 | +50% XP for the whole next day you play |

Spending stars never lowers your farm level: the farm counts every star you earned.

## 🌳 Grandparents' farm (daily learning)
**Same features as before:** Grammar Barn, Revision Greenhouse, Writing Orchard (writing checker), Vocabulary Garden, Listening Coop, Jedda's Story House (reading), Stork Pond (team challenge), mistakes that grow seed 🌰 → sprout 🌱 → ripe. Your progress is saved under your name.

**New:**
- **Spring Moroccan countryside:** an earthen farmhouse with a green door and reed canopy, a stork nest on the roof (and a stork flying over), a clay bread oven, a stone well, hay bales, a donkey, sheep and goats, prickly-pear hedges, poppies, almond blossom, orange trees and the snowy Atlas mountains.
- **Jeddi and Jedda** wave at you; Jedda greets you with the **word of the day**.
- **📅 Today — a daily plan:** grammar, vocabulary, listening, reading, write 3 sentences, fix 2 mistakes. Finishing all of them keeps your 🔥 streak (+5 ⭐).
- **Everyday vocabulary, not just farm words:** 132 words in 16 themes (home, food, school and morning routine, feelings, weather, clothes, body and health, town and directions, transport, jobs, family, time, shopping and money, nature, hobbies, the farm). Each day brings two new themes. A round mixes picture questions, fill-the-gap sentences and odd-one-out.

## 📅 A week in Fez (the story)
On the Fez start screen, **choose a day**. Each day is a chapter; you can replay any of them.

| Day | Place | What you do |
|---|---|---|
| Monday | 🧺 The souk | Mama’s shopping list, bargaining, side quests, the sandal 🩴 |
| Tuesday | 🕌 School | Late again! Write an excuse note, a dictation on the wooden board, fix Yassine’s homework, a quiz battle against Salma, help Anas with his talk, read the trip notice |
| Wednesday | ☕ Café Yassine | Earn 60 dh for the school trip: take orders, give change, explain a football match, play ronda in English, write Ba Allal’s letter to Canada, match Si Moha’s proverbs |
| Thursday | 🔮 Dar Chouafa | Night visit with Aunt Fatna: smoke rituals, the magic mirror, the dance with “the invisible ones”… and the trick behind it |
| Friday | ♨️ The hammam | Boys go with Baba (men’s hours), girls with Mama (women’s hours): steps, polite requests, cold/warm/hot, similar sounds, gossip in the steam |
| Saturday | 🚌 The roof | Name the thief, climb to the roof, find the stash, tell the whole story — then catch the bus to Chefchaouen |

**The mystery of the week:** on Monday night, Mama’s gold bracelet disappears. Collect clues each day (🔎 button at the top). Who took it? You find out on Saturday, on the roof. At the end you get a summary of your whole week.

**Tuesday: School.** A madrasa-style school with a zellige courtyard, a fountain, carved plaster, cedar wood and a classroom with mats, low desks and wooden boards. Characters: **Ustad Brahim** (strict but kind), **Yassine** (class clown), **Salma** (your rival), **Anas** (shy). English practised: writing with the past tense, a dictation (listening and spelling), finding grammar mistakes, a timed vocabulary and grammar quiz, word order, and reading for detail.

**Wednesday: Café Yassine.** A traditional café: a terrace on the souk, mint tea poured from high above, a TV showing the Raja–Wydad derby, men playing ronda. Characters: **Ba Larbi**, **Hajj Thami**, **Ba Allal**, **Si Moha**, **Ba Jilali**, **Kamal**. English practised: listening for detail, numbers and money, comparatives and superlatives, letter writing, and proverbs and idioms.

**Thursday: Dar Chouafa.** A dark riad in purple and black: zellige, carved plaster, velvet curtains, a glowing brazier with bkhour smoke, candles, mirrors, a chameleon, and gnawa musicians (guembri and qraqeb). Lalla Mimouna throws alum on the coals. During the dance, candles float and scarves fly around her as if invisible dancers were there… until you notice a red shoe under a curtain. English practised: future forms (will / going to / present continuous), question word order, first conditional, fact or guess, deduction, and explaining with “because”. She is shown as a clever performer who listens to gossip, not as real magic, and the game treats belief respectfully.

**Friday: the hammam.** Three rooms (cold, warm, hot) with polished tadelakt walls, steam, light falling through star-shaped skylights, buckets and black soap. Everyone wears modest robes and towels. English practised: sequencing (first, then, finally), polite requests, comparatives and superlatives, similar sounds (soap/soup, ship/sheep), and listening through noise.

**Saturday: the roof.** Choose the thief, explain why, climb the ladder, find Bechir’s stash behind the water tank (bracelet, spoon, Baba’s glasses, a sock…), write the whole story for Mama, and make it to the bus at 6:59.

## 🏙 Fez story: what's new in the city
- **Better voices:** each character has a ranked list of voices (women's voices for Mama, Lalla Zineb and Emma; different men's voices for Ba Hamid, Driss, Si Abdellah, Hamza, Baba). The game slows the voices down a little and adds natural pauses.
- **🎙 Voice Studio** (`studio.html`, link on the home page): **record real people** (you, family, students) for each character. Recorded lines are always used first. You can export and import the recordings.
- **Human-looking characters** with faces, blinking eyes, robes (djellaba, hoods, scarves, fez, taqiya, aprons, babouches) and gestures: wave, point, shrug, facepalm, cheer…
- **Cats everywhere:** Bechir (Si Abdellah's cat) and other medina cats walk, sit, wash and follow you — and one is lost (side quest).
- **A fuller first souk mission:** a dawn intro, Mama's list, four shops (Ba Hamid, Driss, Lalla Zineb, Hamza), a mule running through the alley, and a lunch-table ending.
- **Real bargaining:** each seller has a mood meter, a hidden lowest price and limited patience. Being polite, giving a compliment, mentioning another shop or family helps; being rude or just shouting a number hurts. You can walk away and the seller may call you back.
- **Diverse English challenges:** typed orders, listening to prices, giving directions on a map to a tourist (Emma), reading a sign, explaining Moroccan food, writing a message to Baba.
- **Money and the sandal 🩴:** you start with 85 dirhams. If you spend it all before finishing the list, you must do side quests (help Emma, fix a sign, find the lost cat) — or Mama throws her sandal!
- **Short animated cinematics:** dawn over the medina, the mule chase, the sandal, the family lunch.
- **Results** with stars, XP and achievements, saved to your profile.

---

## 🎙 Adding professional voices
1. Generate or record each line of the voice script, and save it with the exact file name from the script (for example `m_wake.mp3`).
2. Put the files in `audio/voice-pro/`.
3. Run `node tools/scan-voice-pro.js`. It tells you how many lines are covered and which file names don't match.
4. Those recordings now play first. Only recordings made in the Voice Studio come before them.

## 🗣 Darija words
The computer voices are English, so Moroccan words and names are spelled for them in **one list**, `js/darija.js` (51 words: Sbah lkhir, Yallah, Wakha, Bslama, msemen, chouafa, kessala, Bechir…). The team checked every spelling by ear. The subtitles keep the normal spelling; only the voices use the list, in every line and in the backup recordings.

To change a word later: edit its `say` in `js/darija.js`, then run `node tools/generate-voices.js --all`. A real recording of a word (`audio/voice-pro/w_yallah.mp3`, then `node tools/scan-voice-pro.js`) is played inside the sentence instead.

## ⚠️ Honest limitations
- **Voices:** this game cannot create real human voices by itself. It uses the voices installed on your computer.
  - The most natural ones are the Microsoft **"Natural"** voices in the **Edge** browser (for example *Aria*, *Jenny*, *Guy*), so **use Microsoft Edge** for the best sound.
  - If no good voices are available, 904 built-in recorded clips are used. They sound robotic.
  - For truly human, traditional voices, record them in the **🎙 Voice Studio**.
- Characters are stylized 3D figures, not realistic film-quality humans.
- Saves stay in one browser on one computer; there's no online server and no accounts.
- Fonts come from Google Fonts; without internet, similar fonts are used.
- On old school computers, the 3D can be slow. Close other tabs.

## ❓ Decisions for the full game
1. **Speaking practice:** use browser speech recognition (Chrome/Edge only; audio is processed by Google/Microsoft), a paid service, or keep typed answers?
2. **Real voice actors:** record Moroccan voice actors with the Voice Studio and ship their recordings with the game?
3. **Languages:** English only, or optional hints in Arabic/French?

## 📁 Files
```
Medina_Tales/
├── index.html               home page: your name + habibi/habibti + choose city or farm
├── city.html                the Fez story
├── studio.html              🎙 Voice Studio (record real voices)
├── Start-Game-Windows.bat   double-click launcher (Windows)
├── server.js, package.json  small local server (no packages needed)
├── js/                      city code (story.js has every line — edit me!) + shared code
│   ├── week-data.js         Tuesday and Wednesday: characters, lines, questions (edit me!)
│   ├── week-data2.js        Thursday, Friday and Saturday (edit me!)
│   ├── week.js, week2.js    the gameplay of the week
│   ├── profile.js           shared name/progress for city and farm
│   ├── shop.js              the star shop: outfits and perks bought with farm stars
│   ├── darija.js            Darija words and names: how the voices say them
│   ├── writing-checker.js   writing correction (shared)
│   └── lib/                 three.js r128 (MIT licence)
├── farm/                    the grandparents' farm (index.html, js, css, audio, tests)
├── audio/voice/             904 recorded fallback voice clips
├── tests/, farm/tests/      automatic checks
├── tools/generate-voices.js re-records fallback clips (needs ffmpeg with flite)
└── docs/full-game-spec.md   your full game specification
```
