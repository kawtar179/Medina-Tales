<<<<<<< HEAD
# 🏮 Medina Tales — Fez story + Grandparents' farm

An English-learning game set in Morocco, with two places you can travel between:

| | Place | What you do there |
|---|---|---|
| 🏙 | **Fez (the city)** — *story time* | Live a morning in the medina: Mama's shopping list, the souk, bargaining, side quests, cats… |
| 🌳 | **Grandparents' farm (the countryside)** — *daily learning* | Your old Mistake Farm, now a spring farm in the Moroccan countryside with Jeddi and Jedda. Daily plan, grammar, vocabulary, listening, reading, writing, fixing your mistakes. |

One login works for both. What you do in the city also counts on the teacher's dashboard.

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

Optional: `node tests/demo.test.js` runs the city checks; `npm.cmd test` runs all 1,800+ checks.
There is **nothing to install** — no `npm install`, no packages, no API keys.

> 💾 Progress is saved in your browser. `http://localhost:8080` and double-clicking the files (`file://…`) keep **separate** saves, so pick one way and stick with it (the .bat / `node server.js` way is best).

---

## 🗺 Switching between the city and the countryside
- **Home page** (`index.html`): log in as a student or teacher, then choose **🏙 Fez story** or **🌳 Grandparents' farm**. A short taxi animation takes you there.
- **In the farm:** the **🏙 Go to Fez** button at the top.
- **In the city:** the **🌳 Farm** button at the top.
- Teachers log in on the home page and go straight to the dashboard.
- Demo students: **Sara** and **Youssef** (password `demo`).

---

## 🌳 Grandparents' farm (daily learning)
**Same features as before:** Grammar Barn, Revision Greenhouse, Writing Orchard (writing checker), Vocabulary Garden, Listening Coop, Jedda's Story House (reading), Stork Pond (team challenge), mistakes that grow seed 🌰 → sprout 🌱 → ripe, the teacher dashboard with donut charts.

**New:**
- **Spring Moroccan countryside:** an earthen farmhouse with a green door and reed canopy, a stork nest on the roof (and a stork flying over), a clay bread oven, a stone well, hay bales, a donkey, sheep and goats, prickly-pear hedges, poppies, almond blossom, orange trees and the snowy Atlas mountains.
- **Jeddi and Jedda** wave at you; Jedda greets you with the **word of the day**.
- **📅 Today — a daily plan:** grammar, vocabulary, listening, reading, write 3 sentences, fix 2 mistakes. Finishing all of them keeps your 🔥 streak (+5 ⭐).
- **Everyday vocabulary, not just farm words:** 132 words in 16 themes (home, food, school and morning routine, feelings, weather, clothes, body and health, town and directions, transport, jobs, family, time, shopping and money, nature, hobbies, the farm). Each day brings two new themes. A round mixes picture questions, fill-the-gap sentences and odd-one-out.
- **Teacher dashboard:** new columns 🏙 (story missions · XP) and 🔥 (streak).

## 🏙 Fez story (story time)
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

## ⚠️ Honest limitations
- **Voices:** this game cannot create real human voices by itself. It uses the voices installed on your computer.
  - The most natural ones are the Microsoft **"Natural"** voices in the **Edge** browser (for example *Aria*, *Jenny*, *Guy*), so **use Microsoft Edge** for the best sound.
  - If no good voices are available, 724 built-in recorded clips are used. They sound robotic.
  - For truly human, traditional voices, record them in the **🎙 Voice Studio**.
- Characters are stylized 3D figures, not realistic film-quality humans.
- Saves stay in one browser on one computer; there's no online server. The teacher sees students who played on the same computer.
- Fonts come from Google Fonts; without internet, similar fonts are used.
- On old school computers, the 3D can be slow. Close other tabs.

## ❓ Decisions for the full game
1. **Speaking practice:** use browser speech recognition (Chrome/Edge only; audio is processed by Google/Microsoft), a paid service, or keep typed answers?
2. **Teacher data:** keep it in the browser, or add a real server with accounts (needs hosting and a privacy plan for minors)?
3. **Real voice actors:** record Moroccan voice actors with the Voice Studio and ship their recordings with the game?
4. **Languages:** English only, or optional hints in Arabic/French?

## 📁 Files
```
Medina_Tales/
├── index.html               home page: login + choose city or farm
├── city.html                the Fez story
├── studio.html              🎙 Voice Studio (record real voices)
├── Start-Game-Windows.bat   double-click launcher (Windows)
├── server.js, package.json  small local server (no packages needed)
├── js/                      city code (story.js has every line — edit me!) + shared code
│   ├── profile.js           shared login/progress for city and farm
│   ├── writing-checker.js   writing correction (shared)
│   └── lib/                 three.js r128 (MIT licence)
├── farm/                    the grandparents' farm (index.html, js, css, audio, tests)
├── audio/voice/             724 recorded fallback voice clips
├── tests/, farm/tests/      automatic checks
├── tools/generate-voices.js re-records fallback clips (needs ffmpeg with flite)
└── docs/full-game-spec.md   your full game specification
```
=======
# english_project
>>>>>>> ab25c5360fec6e1d1dcb781548c4f2a4cb0e48f1
