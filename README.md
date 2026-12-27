# Brain Rush

One computer hosts a live match for one to 12 players on phones. The host has a separate screen and controls the pace. The phones only need a browser.

## Start on Windows

1. Double-click **Start Brain Rush.cmd**. Keep the console window open while you play. If the browser doesn't open, follow the local address in the console.
2. Select **Host a game**. Put the computer and phones on the same trusted Wi-Fi network.
3. Have everyone scan the lobby QR code, pick an avatar, enter a nickname and tap **Join game**. A player can also open the address shown below the QR code, choose **Join a game** and type the six-digit code.
4. Use **Settings** to select the games and choose one, three or five rounds per game. You can also change how long the Low to High cards are shown (1–5 seconds, 2 by default), the time to answer (5, 10, 15 or 20 seconds, 10 by default) and the lives per player (1–3, 2 by default). The default match has nine rounds. Each round starts a new survival contest.
5. Choose **Start game**. After each reveal, use **Next round**. **Play again** returns the same group to the lobby with fresh scores.

The computer needs Node.js 20 or later. All libraries, fonts and illustrations are included. No install step or online service is required if Node.js is already on the computer. You can also run `node server.mjs` in this directory and open [the local game](http://localhost:3210). If that port is in use the console shows the next available one.

## Watch four simulated players

Start the server, then open the [four-player replay](http://localhost:3210/demo.html). If your game uses another address, add `/demo.html` to that address. The replay shows a recorded match between four automated players, with one round of each game. It was recorded with a three-second card reveal and an older rule that ended each round when one player was left. It runs independently of any live room.

Select a game to jump to its first stage. Choose **Sudden death** to skip to the end of that game. Drag the timeline to review a moment, or select **1×** to change the speed. The speaker button turns on sound.

## Play

Every round starts with **two lives per player** unless the host changes it. Everyone sees the same question. A stage ends when all remaining players lock in or the answer window expires, after ten seconds by default. A wrong answer or timeout costs one life. In Head Count and Box Count, answers are revealed together. In Low to High, a wrong tap costs its life immediately. Players who run out of lives can watch until the next round.

After three stages, survivors start the next level with all their lives back. Spending your last life on the third stage still eliminates you. A round ends when every player is out. The last player standing keeps going until they lose their last life too, and wins the round. Players eliminated together tie. Solo practice and one-phone rooms end the same way. The host can end a round early.

- **Low to High** starts at four numbers. Study the grid for two seconds, or the time the host chose, then tap the hidden numbers from lowest to highest. Each card you tap shows its number. The first wrong tap costs a life and ends your attempt at that grid. Each level adds one number, up to 12.
- **Head Count** starts with people in a field. Count them before the house drops. Add everyone who walks in and subtract everyone who leaves. Enter the total and tap **Lock in**. Each level adds a wave of people and speeds up their movement. In levels 1 and 2, groups enter or leave one at a time. From level 3 onwards, one group enters as another leaves on the opposite side. Each group has one to three people.
- **Box Count** flashes boxes on a five-by-five grid. Enter the total and tap **Lock in**. Each level increases the range by two boxes and shortens the flash, from 4–7 boxes in 1.5 seconds to 12–15 boxes in 0.7 seconds.

**Sudden death** starts after 15 stages in Head Count and Box Count, or 27 in Low to High. The game stays at its hardest level. Each survivor has one life. The answer window starts one second below the normal time and drops one second per stage to a two-second minimum.

## Scoring

First place in a round is worth 1,000 points. With up to four players, the next places earn 750, 500 and 250. In bigger rooms the points drop in smaller, even steps, so every place earns something. With 12 players, last place is worth 80. Tied players receive the same points. If nobody answered correctly, the round awards zero points. A one-phone room awards up to 1,000 points for surviving all regular stages. The highest combined score wins the match.

To practice without a room, select a mini-game on the home screen and choose **Practice solo**. Use **Settings** in the same window to change the time to answer, the lives and, for Low to High, how long the cards are shown. The options and defaults match the host's. Your choices apply to every game you practice and are remembered in that browser.

To drill one level, choose **Endless practice** instead and pick 4 to 12 numbers in Low to High, or level 1 to 5 in the other games. You get a new puzzle at that level every time, with no lives and no stages to clear. The screen counts your correct answers. Choose **Exit practice** when you want to stop.

## Connections

- Use a trusted private network that lets devices communicate. Guest Wi-Fi or a VPN can block connections. If Windows prompts about Node.js, allow access on your trusted private network. When the host has several network addresses, use the arrow button next to the address to switch the QR code.
- Keep the game in the foreground. Reload the same tab to reclaim a seat. Disconnected players have about a minute to return in the lobby. During a match their seat is kept. If the host loses connection, the room stays available for five minutes. The current round timer keeps running.
- The host can remove a player in the lobby, end a round early, or end a match and reset the scores. Closing the room disconnects all players.
- Press **Ctrl+C** in the console to stop serving. The server uses local HTTP and WebSockets and keeps rooms in memory. Restarting it clears all rooms. A game code is for joining a local room. Keep the server on your LAN and avoid exposing the port to the public internet.

## Project

`server.mjs` manages rooms, connections, timers and scoring. `low-round.mjs` manages the shared survival timer, answers, eliminations and placements. Shared puzzle logic and grid layouts are in `public/game.mjs`. The browser loads the views, animation, original SVG artwork, sound and styles directly from `public/`. Run `npm test` for the puzzle and multiplayer tests. Set the `PORT` environment variable to choose a fixed port.

Third-party components are ws 8.23.4, qrcode-generator 2.0.4, Lucide icons, Fredoka and DM Sans. See `licenses/` and `vendor/ws/LICENSE`.
