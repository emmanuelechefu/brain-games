# Brain Rush

One computer hosts a live match for one to 12 players on phones. The host has a separate screen and controls the pace. The phones only need a browser.

## Start on Windows

1. Double-click **Start Brain Rush.cmd**. Keep the console window open while you play. If the browser doesn't open, follow the local address in the console.
2. Select **Host a game**. Put the computer and phones on the same trusted Wi-Fi network.
3. Have everyone scan the lobby QR code, pick an avatar, enter a nickname and tap **Join game**. A player can also open the address shown below the QR code, choose **Join a game** and type the six-digit code.
4. Use **Settings** to select the games and choose one, three or five rounds per game (one by default). **Game order** plays them in the listed order, or in a random one. A random match still gives every game the same number of rounds and never plays one twice in a row. You can also change how long the Low to High cards are shown (1–5 seconds, 2 by default), the time to answer (5, 10, 15 or 20 seconds, 10 by default) and the lives per player (1–3, 2 by default). Word Scramble and Bible Verses set their own countdowns, so the time to answer doesn’t change them. Quick Math, Times Tables and Colour Conflict are races. Their shared setting is how long a wrong answer stuns you (0.5, 1, 2 or 3 seconds, 1 by default). The default match has ten rounds, one of each game. **Reset to default** puts every option back, and takes effect when you save. Each round starts afresh.
5. Choose **Start game**. Every round opens with a page explaining the game, and waits there until you press **Start round**. All screens then count down from three together. After each round, use **Next round**. **End game** stops the match early and still shows the final scores and podium. The round being played counts as it stands. **Play again** returns the same group to the lobby with fresh scores.

The computer needs Node.js 20 or later. All libraries, fonts and illustrations are included. No install step or online service is required if Node.js is already on the computer. You can also run `node server.mjs` in this directory and open [the local game](http://localhost:3210). If that port is in use the console shows the next available one.

## Put solo play on a website

Solo play doesn't need the game server, so it can also run as a free website on GitHub Pages. The website is built from the same files. It leaves out hosting and joining, and everything else about solo play, including the daily training, is the same. Matches still need this computer.

1. On GitHub, open the repository's **Settings**, then **Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
2. Push to the `main` branch. GitHub runs the tests, builds the website and publishes it. The **Actions** tab shows progress.
3. Open `https://<your GitHub name>.github.io/brain-games/`.

Every later push to `main` updates the website, as long as the tests pass. Anyone with the address can play. To look at it on this computer first, run `npm run site`, which builds it in `site/`. That folder has to be served by a web server, because browsers won't run it from a double-clicked file.

### Count how many people play

The website can count its visitors with [GoatCounter](https://www.goatcounter.com/), which is free for a small site and uses no cookies.

1. Sign up and choose a code, such as `brainrush`. Your numbers will be at `https://brainrush.goatcounter.com`.
2. Put the code between the quotes after `counter=` in `build-site.mjs`, then push to `main`.

It counts visits, each game started (such as "Practice solo: Quick Math") and finished daily trainings, with the scores in ranges such as "Brain strength: 60-69%". Extra trainings add to the games but not the scores. **How to play** on the website tells players about it. To leave out your own visits, add your address under **Ignore IPs** in GoatCounter's settings. The local game and copies of the website on your computer are never counted, and with no code nothing is. The counting is in `public/count.mjs`.

## Watch four simulated players

Start the server, then open the [four-player replay](http://localhost:3210/demo.html). If your game uses another address, add `/demo.html` to that address. The replay shows a recorded match between four automated players, with one round each of Low to High, Head Count and Box Count. It was recorded with a three-second card reveal and an older rule that ended each round when one player was left. It runs independently of any live room.

Select a game to jump to its first stage. Choose **Sudden death** to skip to the end of that game. Drag the timeline to review a moment, or select **1×** to change the speed. The speaker button turns on sound.

## Play

**Quick Math**, **Times Tables** and **Colour Conflict** are races, described below. Every round of the other games starts with **two lives per player** unless the host changes it. Everyone sees the same question. A stage ends when all remaining players lock in or the answer window expires, after ten seconds by default. A wrong answer or timeout costs one life. In Head Count and Box Count, answers are revealed together. In Low to High and Pattern Memory, a wrong tap costs its life immediately. Players who run out of lives can watch until the next round.

Clearing a level makes the game harder, and it often gives everyone still in their lives back. Losing your last life on a level's final stage still eliminates you.

| Game | Levels | Stages per level | Lives refill |
| --- | --- | --- | --- |
| Low to High | 9 | 3 | Every level |
| Head Count | 5 | 3 | Every level |
| Box Count | 5 | 3 | Every level |
| Word Scramble | 5 | 3 | Every level |
| Speed Read | 10 | 2 | Every 2 levels |
| Pattern Memory | 10 | 2 | Every 3 levels |
| Bible Verses | 4 | 3 | Every level |

These are set in the `pacing` table in `public/game.mjs`. A round ends when every player is out. The last player standing keeps going until they lose their last life too, and wins the round. Players eliminated together tie. Solo practice and one-phone rooms end the same way. The host can end a round early.

- **Low to High** starts at four numbers. Study the grid for two seconds, or the time the host chose, then tap the hidden numbers from lowest to highest. Each card you tap shows its number. The first wrong tap costs a life and ends your attempt at that grid. Each level adds one number, up to 12.
- **Head Count** starts with people in a field. Count them before the house drops. Add everyone who walks in and subtract everyone who leaves. Enter the total and tap **Lock in**. Each level adds a wave of people and speeds up their movement. In levels 1 and 2, groups enter or leave one at a time. From level 3 onwards, one group enters as another leaves on the opposite side. Each group has one to three people.
- **Box Count** flashes boxes on a five-by-five grid. Enter the total and tap **Lock in**. Each level increases the range by two boxes and shortens the flash, from 4–7 boxes in 1.5 seconds to 12–15 boxes in 0.7 seconds.
- **Word Scramble** shows a word with its letters mixed up. Tap the letters in order, or type them on a keyboard. Tap a letter again to take it back, or tap the answer bar to remove the last one. The word is checked when every letter is used. A wrong guess clears without costing a life, so keep trying until time runs out. Any everyday word that uses all the letters counts.
- **Quick Math** is a race through 40 additions and subtractions. Everyone gets the same questions, using whole numbers from 1 to 20. Type each answer and it is checked for you. A wrong one stuns you for a second, or the time the host chose, and then you try again. The next two questions show below the current one so you can think ahead. Your place, such as 1st, 2nd or 3rd, updates as you go, and a track shows where everyone is. The first to finish wins. The race continues until everyone still connected has finished, for up to five minutes. The host can end it sooner.
- **Times Tables** works like Quick Math, with 40 multiplications instead. The questions come from the times tables, from 2 × 2 to 12 × 12, and none comes up twice in a race, even the other way round.
- **Speed Read** plays a short story one word at a time, in the RSVP style: every word appears in the same spot with one red letter to look at. Then it asks two questions about the story, each with six options. Tap one to lock it in. Each level has a new story and plays faster: 100 words a minute at level 1 and 100 more at each level, up to 1,000 at level 10. It pauses on the last word before a comma for one word's time (up to 0.3 seconds) and at the end of a sentence for two (up to 0.6), so a story takes about 14% longer than its speed suggests. The story is shown once, so remember it for both questions.
- **Pattern Memory** lights four gray cubes one after another, each in its own color and with its own note. Tap them back in the same order. The first wrong tap costs a life and ends your attempt at that pattern. Level 1 has four steps and each of the 10 levels adds two, up to 22. Each step past eight also adds a second to the time to answer. The same cube can light twice in a row, but never three times.
- **Colour Conflict** is a race to identify 30 ink colours. Ignore the word and swipe towards its ink colour. Red is up, Blue is right, Yellow is down and Green is left. You can also tap the arrows or use your keyboard’s arrow keys. To switch from **Swipe** to **Multiple choice**, open **Settings** in the Colour Conflict practice window or in the host lobby and select **Answer method**. Save the change, then tap a colour name or press A–D or 1–4. The host’s choice applies to everyone in the match. A wrong move stuns you, then you retry the same word. Everyone gets the same sequence. As in Quick Math, the first to finish wins and everyone still connected has up to five minutes to finish a hosted race.
- **Bible Verses** shows a verse from the New International Version (NIV). Work out which book it is from. Level 1 gives three books to pick from and level 2 gives four. From level 3 you type the book, then tap **Lock in** or press Enter. You have 25 seconds, or 15 at level 4. Capital letters, small spelling slips and short forms such as "1 cor" are all fine. If a name could be more than one book, the game asks again and no life is lost. The levels draw from 200 famous verses and sudden death draws from a separate set of 100 lesser-known verses. The text comes from the supplied NIV-Bible.pdf. Scripture text © Biblica, Inc. Check [Biblica’s permissions](https://www.biblica.com/permissions/) before distributing the app.

| Word Scramble level | Letters | Countdown |
| --- | --- | --- |
| 1 | 3 | 8 seconds |
| 2 | 4 | 6 seconds |
| 3 (speed round in matches) | 5 | 5 seconds |
| 4 | 6 | 5 seconds |
| 5 | 6 | 4 seconds |
| Sudden death | 6 | 3 seconds |

In a match, each stage of level 3 is a **speed round**. The fastest player wins back a lost life and the slowest loses one. Nobody can go above the number of lives they started with. With five or more players still in, the two slowest each lose one. Running out of time counts as slowest and costs one life in total. The rule stops once only one player is left.

**Sudden death** starts after a game's last level. The game stays at its hardest level. Each survivor has one life. The answer window starts one second below the normal time and drops one second per stage to a two-second minimum. In Word Scramble it stays at three seconds. In Bible Verses it drops from 14 seconds to an eight-second minimum.

## Scoring

First place in a round is worth 1,000 points. With up to four players, the next places earn 750, 500 and 250. In bigger rooms the points drop in smaller, even steps, so every place earns something. With 12 players, last place is worth 80. Tied players receive the same points. If nobody answered correctly, the round awards zero points. In the races, unfinished players are ranked by how many questions they answered, then by who got there first. A one-phone room awards up to 1,000 points for surviving all regular stages, or for completing a race. The highest combined score wins the match, and the final screen puts the top three on a podium. Tied players share a step.

To practice without a room, select a mini-game on the home screen and choose **Practice solo**. Use **Settings** in the same window to change the time to answer, the lives and, for Low to High, how long the cards are shown. The options, defaults and **Reset to default** button match the host's. Your choices apply to every game with lives and are remembered in that browser. The races share the stun setting. Colour Conflict also has its own answer method. Practice to beat your time for 40 questions or 30 colours.

To drill one level, choose **Endless practice** instead and pick 4 to 12 numbers in Low to High, level 1 to 5 in Head Count, Box Count and Word Scramble, or level 1 to 4 in Bible Verses. In Speed Read, pick a speed, and in Pattern Memory, 4 to 22 steps in twos. The races skip level selection and keep going indefinitely. You get a new puzzle at that level every time, with no lives and no stages to clear. The screen counts your correct answers. Choose **Exit practice** when you want to stop. If you answered anything, a results page shows how many you got right, with your accuracy, best streak and time per right answer, or your pace in the races. From there you can play the same level again or change level. A puzzle you leave unanswered doesn’t count.

## Daily training and high scores

**Daily training** is on the main menu, above the list of games. It is for one player and takes about five minutes. Each day has five short games, one for each brain skill. A page before each game explains it and waits until you press **Start**. You can stop between games and carry on later the same day.

| Skill | Games |
| --- | --- |
| Memory | Low to High or Pattern Memory |
| Focus | Head Count or Box Count |
| Maths | Quick Math or Times Tables |
| Self-control | Colour Conflict |
| Literacy | Word Scramble or Speed Read |

The games change from day to day. Bible Verses isn't included because it tests what you know. Puzzles get harder after a right answer and easier after a wrong one, and the races have 20 questions. Training always uses the default settings, whatever you chose for practice.

Every game gives a score from 10% to 100%, and **brain strength** is the average of the day's five scores. It is just for fun, not a medical test, and the scale is an estimate. The first training you finish each day is the one that counts. **Train again** is for extra practice and doesn't change it.

Apart from the races, each game looks for your limit: the hardest level you can manage. It starts in the easier half the first time and just below your limit after that. Only one thing makes a game harder, and you stay on its last level once you reach it, so 100% means getting that right nearly every time.

| Game | Each day | Gets harder with | Near miss |
| --- | --- | --- | --- |
| Low to High | 8 grids, or up to 10 the first time | 4 to 12 numbers (11 is 100%) | Only the last two mixed up |
| Pattern Memory | 6 patterns | 4 to 10 steps | A slip on the last step or two |
| Head Count | 6 puzzles | About 5 to 27 people coming and going | One off |
| Box Count | 8 puzzles | 4 to 14 boxes, shown for 1 second (2 on level 1) | One off |
| Word Scramble | 9 words, 8 seconds each | 3 to 6 letters | Solved after the first letter is shown, at 5 seconds |
| Speed Read | 4 stories, two questions each | 100 to 600 words a minute | |

- A near miss counts as about half right and doesn't move you down a level. Except in Low to High, one is forgiven. After that, each one or each clear miss lowers the most you can score by about 5%.
- In Pattern Memory, any slip still counts for the share of the steps you got right first.
- Speed Read scores the fastest story you got fully right, and goes halfway to a faster one if you got one of its two questions. That speed is worth 70% of the score. Your right answers are worth the other 30%, about 4% each, with one wrong answer forgiven. A story with neither question right takes off 3%.
- The puzzles on a level are kept about equally hard. Bigger grids in Low to High give you more time and always skip some numbers, patterns of 6 or more steps use all four colours, and no letter in Word Scramble starts in its right place, except in words like "egg" where that can't be avoided.
- Answering faster never scores more in these games. In the races, the score depends on your time per question. A wrong answer stuns you for 1 second, which adds to that time. In Colour Conflict, each mistake after the first stuns you for a second longer, up to 5, so holding back pays off.

To adjust the scale, change the `drills` table in `public/training.mjs`. The levels are next to it, apart from Head Count's in `public/crowd.mjs`, Pattern Memory's in `public/pattern.mjs` and Speed Read's in `public/reading.mjs`. The maths behind a limit is in `public/limit.mjs`.

When you finish, the results page counts up to your score and gives badges for a first training, a new personal best, perfect skills, and 3 days in a row or any full week.

The button on the left opens **Your progress**. It shows your latest brain strength with your average, best and day streak, a radar chart of your skills, what to work on, and your training history as a line chart and a calendar. Select a score or a date to see that day's games and compare them on the radar chart with your average over your last seven trainings.

The button on the right opens **High scores**, with your best **Practice solo** run of each game. The races keep your fastest time and the other games keep the most stages survived. A run only counts if the settings that affect that game are on their defaults. If you leave a run early, the stages you survived still count. Endless practice, daily training and matches don't.

All of this is saved in the browser you play in, on that device only. Each address keeps its own scores, so the website and the game on this computer don't share them. Clearing the browser's data deletes them, and so does closing a private window. Safari may also delete them after about a week without a visit. Both pages have a button to clear their own scores.

## Connections

- Use a trusted private network that lets devices communicate. Guest Wi-Fi or a VPN can block connections. If Windows prompts about Node.js, allow access on your trusted private network. When the host has several network addresses, use the arrow button next to the address to switch the QR code.
- The version is at the bottom of the main menu. The number comes from `version` in `package.json`. The four-character code after it changes with every update, so two screens showing the same code are running the same game.
- After updating the game, restart it. Pages that are still open refresh themselves when they next join or reconnect, or ask to be refreshed if they are too old to do that.
- Keep the game in the foreground. Reload the same tab to reclaim a seat. Disconnected players have about a minute to return in the lobby. During a match their seat is kept. If the host loses connection, the room stays available for five minutes. The current round timer keeps running.
- If a phone drops out during a round, the game waits five seconds for it to reconnect, then carries on without it. Each stage ends once everyone still connected has answered, and the player who dropped loses a life for missing it. They can rejoin while they have lives left. In the races, they keep the place they reached. If every phone drops out, the normal timer runs. A phone that loses its signal without closing the page can take up to 20 seconds to be noticed.
- The host can remove a player in the lobby, end a round early, or end a match and go straight to the final scores. Closing the room disconnects all players.
- Press **Ctrl+C** in the console to stop serving. The server uses local HTTP and WebSockets and keeps rooms in memory. Restarting it clears all rooms. A game code is for joining a local room. Keep the server on your LAN and avoid exposing the port to the public internet.

## Project

`server.mjs` manages rooms, connections, timers and scoring. `drops.mjs` decides when a round stops waiting for a dropped phone. `page.mjs` works out the version, and `build-site.mjs` builds the solo website that `.github/workflows/website.yml` publishes. `public/illustrations.mjs` plays the short animations on the menu cards, and stays still if the device asks for reduced motion. `low-round.mjs` manages the shared survival timer, answers, eliminations and placements, and `race-round.mjs` does the same for the races. Colour Conflict uses `public/colour.mjs` and `public/colour-pad.mjs`. Shared puzzle logic and grid layouts are in `public/game.mjs`, the Word Scramble word list is in `public/words.mjs`, and the Quick Math and Times Tables questions and the race places are in `public/race.mjs`. The 100 Speed Read stories are in `public/passages.mjs`, with the speeds and timing in `public/reading.mjs`. The Pattern Memory lengths and timing are in `public/pattern.mjs`. The daily training's games and scoring are in `public/training.mjs`, the high scores are in `public/records.mjs`, and `public/training-views.mjs` draws the pages for both. `public/store.mjs` saves them in the browser. The Bible verses are in `public/verses.mjs`, with the levels and book names in `public/bible.mjs`. To add a story, give it three questions with six options each and put the right option first. Each play asks two of the three. The browser loads the views, animation, original SVG artwork, sound and styles directly from `public/`. Run `npm test` for the puzzle and multiplayer tests. Set the `PORT` environment variable to choose a fixed port.

Bible verses: THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984 by Biblica, Inc.® Used by permission. All rights reserved worldwide.

Third-party components are ws 8.23.4, qrcode-generator 2.0.4, Lucide icons, Fredoka and DM Sans. See `licenses/` and `vendor/ws/LICENSE`.
