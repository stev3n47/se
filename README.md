# Sea stack climb

A two-player browser game. Two climbers share one rope and climb a sea stack, a tall rock tower in the ocean. One anchors, the other swings, and then they launch together. Fall too far and you die. If your partner lives, they have to drag your body to the end.

**Status:** playable by two people on one screen, or on two phones in an online room. For one screen, open [`game.html`](game.html). For two phones, the game has to be put online once: [`online/README.md`](online/README.md) has the steps.

<img src="docs/game.png" width="300" alt="The game on a phone: a fox and an otter on a grassy cliff, with pixel art buttons below">

**This is the look.** Anything new in the game has to look like this picture, not like plain boxes.

<img src="docs/online.png" width="760" alt="The Start screen with the title on hanging boards, the Room screen with its five-letter code on wooden tiles, and both climbers by the fire">

<img src="docs/ending.png" width="760" alt="Quick words on small wooden boards over the climbers, the offer to skip to the next campfire, and the summit: a lighthouse, both climbers by the fire, and boards that say 7 falls and 12 rescues">

<img src="docs/ghost.png" width="760" alt="A wooden sign that teaches Hold, the ghost of a dead climber pointing at a ledge, the ghost cheering, and a postcard from the summit with the falls, the rescues and the date">

<img src="docs/notes.png" width="760" alt="A letter from a bottle open over the climb, the page where you write one, the list of climbs with a stamp on a finished one, and the kept postcards">

<img src="docs/faces.png" width="760" alt="Ten close-ups of the climbers: the fox looks determined before anchoring, grits its teeth under the otter's weight and while pulling, then sweats and slips on a wall. The otter grins on a fast swing">

<img src="docs/photos.png" width="760" alt="A photo coming out of a bottle over the climb, the page where you add one, the switch for tap to keep holding, and Today's climb at the top of the list">

<img src="docs/camp.png" width="760" alt="A camp full of things from finished climbs, Fox and Otter hugging in the middle of a climb with small hearts above them, a voice message coming out of a bottle, and the page where you record one">

## What's here

| Folder | Contents |
|---|---|
| [`docs/plan.md`](docs/plan.md) | The research and the plan: rope, controls, online play, design, and seven phases |
| [`docs/physics.md`](docs/physics.md) | How moving, launching, clinging and pulling up work, every number you can tune, and what has been tested |
| [`docs/bread-and-fred.md`](docs/bread-and-fred.md) | How close we are to Bread & Fred, in numbers, and what's still missing |
| [`docs/levels.md`](docs/levels.md) | World 1: seven levels, screen by screen, with two of them drawn |
| [`docs/more-worlds.md`](docs/more-worlds.md) | How the game grows: worlds made from a word, level shapes, a box of parts, and three more lands |
| [`docs/premium.md`](docs/premium.md) | What makes it feel premium, and the check every level has to pass |
| [`game.html`](game.html) | The game: practice screen, Tide Line, The Arch, Cargo Hold, and a world from any word. One file, made by `preview/seed/build.py`. Don't edit it by hand |
| [`preview/seed`](preview/seed) | The drawing, sound and life of the world, shared by the game and the seed page. `game.js` is the game itself |
| [`online`](online) | The online room: the shared rules, the referee, the phone's side of the connection, and the part that runs on Cloudflare. `wrangler.jsonc` tells Cloudflare how to run it |
| [`index.html`](index.html) and [`play`](play) | The tuning page: two plain boxes and one rope on one screen, with touch buttons, keys for two, controllers, and a slider for every number in `FEEL` |
| [`levels`](levels) | The level list, the parts list and the maps, with how to add a level |
| [`tools`](tools) | Checks a level by having two test climbers play it, and by looking for a way one can finish with a body, starts a new one, and draws a map with the real art. `play-toy.mjs` plays the rope toy in a real browser. `test-physics.mjs` checks the physics. `test-online.mjs` and `play-online.mjs` test the online room over a bad connection. `share-pictures.mjs` makes the picture under a shared link and the icons from the game's own art |
| [`assets`](assets) | All the sprites, with notes on how to load them |
| [`art-source`](art-source) | The code that draws the sprites |
| [`preview/seed.html`](preview/seed.html) | Type a word and watch two climbers play the world it makes, with the real physics. **One dies** shows a survivor dragging the body. Download it and open it in a browser |
| [`preview/index.html`](preview/index.html) | The sprites moving, up close |

## Next step

Put the game online with the steps in [`online/README.md`](online/README.md), then play it on an iPhone and an Android: first on the same Wi-Fi, then with one of you on mobile data. Go on to Phase 3 if a missed swing feels like your own fault, not the connection's. Until then, leave jump timing, grip, the rope and new levels alone.

- To change the feel, open `index.html` and press **Tune**. **Copy values** gives you a block to paste over `FEEL` in `levels/lib/physics.mjs`. Then run `python3 preview/seed/build.py`, which rebuilds the game.
- To try it alone on a phone, press Hold and then **You**. The climber you leave keeps holding. On a computer the keyboard plays both of you.
- `node tools/play-toy.mjs` plays the tuning page with real key presses and touches. It needs Playwright.

## Decisions so far

- **The game draws on a plain canvas,** with the same code as the seed page. No Phaser: that code already draws everything, and a second version would look different. Only the tuning page uses Phaser.
- **The physics are hand-written** and live in one file with no packages. No physics library.
- **Every swing hangs from something real:** a ring, a swing rope, or a partner who is anchored or clinging on.
- **The rope is short:** 4 tiles, about two body heights, measured from Bread & Fred. The biggest jumps need you both to jump.
- **One fixed-step function runs the game.** It takes both players' inputs, so the same code works on one screen and in the online room.
- **The online room is the referee.** It runs both climbers and the rope. Each phone guesses a few steps ahead, so your own buttons work at once, and the room's answer always wins. If one of you is gone, the game stops for both.
- **Stuck is not the end.** After five falls or four minutes on one stretch, the game offers to skip to the next campfire. On two phones, you both have to press it.
- **The end counts falls and rescues, for the two of you together.** No scores, no times, and no count per person.
- **Quick signals:** the speech button says "I'll anchor", "You anchor", "Sorry" or a cheer over your climber's head. Holding down **3, 2, 1** opens the same choices, for when your other thumb is on Hold.
- **Their faces show what the rope does to them.** They strain when they anchor your weight, puff their cheeks when they pull, sweat when their grip runs out, and grin on a fast swing.
- **Tap to keep holding** is a switch under Pause, for tired thumbs. One tap on Hold keeps holding, the next tap or a jump lets go. The climb itself doesn't change.
- **Today's climb** is one made-up level for each date, the same on every phone. In a room you share one clock, so it is also the same when you live in different time zones.
- **A dead climber goes on as a ghost.** It flies, points at a spot and uses the quick signals, but it can't touch or change anything. Tap or drag on the picture, or use the same buttons. Try it before you keep it.
- **Wooden signs teach the moves** the first time you need one: Hold, Pull, swing, jump together, grab, and how a ghost points. Once you've done it, that sign never comes back on that phone.
- **Every world has its own summit**, in the light you climbed in: the wreck has a helm and a treasure chest, the glasshouse has a sunflower. **It makes a postcard** with the level's name, the falls, the rescues and the date, to send or save. It's made on the phone and never sent to the room. The phone keeps a list of finished climbs: each gets a stamp in the menu, and its postcard can be opened again. The page counts how many climbs you did together, and a month or a year later the camp and the Room remember the day.
- **Your camp grows.** Every finished climb brings something back to the fire: a starfish, a bell, a ship's wheel. There are 18 things from four lands, and after those every climb adds a light. Tap one to see which climb it came from. In a room you share the camp, and on one screen it is behind **Your camp** on the Start screen. Nothing extra is stored: it's worked out from the list of finished climbs.
- **The sky goes by your clock.** Over the Start screen, the Room and your camp it is dawn, day, evening or night, just like where you are. If the two of you live in different time zones, the Room also says what time it is for the other one. A climb keeps its own light.
- **A hug.** Stand close for a moment and a heart comes up. You each tap your half, and Fox and Otter hug. It works by the fire, at the summit and in the middle of a climb, and it never touches the climb itself. Android phones also buzz like a heartbeat. Until your first one, the game says what the heart is for, and the half that is yours to tap beats.
- **A new version.** Whoever has played before gets one page with what is new, once. At the Start and by the fire the game updates itself. In a climb together, *Pause* offers it, and you come back in the same climb. If one phone still has an older game, the other one says so.
- **Bottles hold notes for each other, and photos and voices if you play on two phones.** Write one on the Room screen or under Pause, Notes. There you can also ask for an alert on your phone when the other one leaves something or calls you. The next bottle either of you reaches opens it on both phones. If nobody left one, the bottle has a line of the game's own. A voice is up to ten seconds, and plays when the bottle opens if your sound is on. What you leave half finished on the page waits there for that room, and never shows up in another one. Notes live in your room, or on the phone if you play on one screen. They are never in this repo.
- **Waiting alone?** "Call Otter" on the Room screen rings the other phone, if its player asked for alerts.
- **A new phone keeps your memories.** Open the room on it and say who you were. Once your partner says yes on their phone, your notes, photos, voices and postcards are back.
- **A play report** under Pause, Help: one tap copies how the last climbs went (pictures a second, the line, falls). No names, no notes. Paste it to whoever works on the game.
- **A small rope at the side** shows how far you've climbed, with a knot for every campfire and both your heads.
- **Every climb has its own tune,** and it listens. It takes about a minute before its parts come back, a second voice joins as you get higher, it holds its breath while one of you hangs on the rope, and hardly anything is left when one of you is a ghost. By night there are crickets, and water laps when you stand near it.
- **The phone remembers the sound setting** and starts the sound again after a call. An iPhone on silent plays nothing, so the game says so when you turn the sound on.
- **The game updates itself** on the Start and Room screens, and never in the middle of a climb.
- **A link opened inside another app,** like Instagram, runs in that app's own small browser, which forgets who you are. The Room then says to open it in Safari or Chrome.
- **It opens without internet** after the first visit, for two on one screen. A room needs a line.
- **Back stays in the game.** On Android the Back button or swipe opens Pause, or closes the page that is open. Only from the Start screen does it leave. A browser forgets this after five times Back without a touch in between.
- **Four actions:** move, jump, hold, pull. Hold anchors on the ground, and in the air it grabs a ring, net, swing rope or, for 7 seconds, any rock wall. Pull takes in the rope to bring your partner up. Jump while holding is a launch.
- **A fall of more than 11 tiles kills.** A big enough drop takes you both, and you restart at the last campfire. If only one of you dies, the body stays on the rope for the rest of the level and the survivor has to haul it to the end.
- **Phones are held upright,** with a square view of about 390 x 390 pixels on top and the buttons below.
- **Levels are files, not code.** A level is a folder with a text map, listed in `levels/world.json`.
- **A word makes a world.** Seeded levels come from `levels/lib/seed.mjs` and pass the same check as the hand-made ones, including the test climb.

This repo is public, so keep personal photos and private jokes out of it. The plan explains where to put them.
