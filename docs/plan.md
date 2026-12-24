# One rope, two phones, one link

**Updated 23 December 2026.** The game has to work side by side and apart, on phones as well as with controllers. One phone is an iPhone and the other is an Android. That makes phones and online play part of the core plan.

**Build one browser game that you both open from the same link, with a small online room that runs the rope for both of you.** The same game also runs on one laptop with two controllers, without the online room. Before drawing anything, prove two things with plain boxes: that swinging is fun, and that it is fun on a touchscreen. Those are now the two biggest risks. Make it a small, original climbing game in Phaser, a free toolkit for 2D browser games, with 6 to 10 screens and checkpoints on by default. Running costs should be $0 on the free tiers checked. The physics, the art and the level tools now exist. The game doesn't, and nobody has play-tested anything.

## The fun comes from swapping roles

In Bread & Fred, each player can move, jump, anchor in place, and hold certain walls for a few seconds. The signature move uses both people: one anchors, the other swings around them, then the anchor lets go and both fly ([Punished Backlog](https://punishedbacklog.com/bread-and-fred-review/)). That launch carries the pair farther than either could jump alone ([Steam](https://store.steampowered.com/app/1607680/Bread__Fred/)).

My read is that the appeal is trading roles, sharing blame, and finally landing a swing.

It is liked, but not loved. On 22 December 2026, **77% of 2,092 English Steam reviews were positive** ([Steam](https://store.steampowered.com/app/1607680/Bread__Fred/)), and critics averaged 69 out of 100 ([OpenCritic](https://opencritic.com/game/14959/bread-&-fred)). The two scores measure different things, so don't compare them directly.

Most people drop out early. **Only 34.1% of Steam owners reach the second zone, and 13.1% finish the two-player climb** ([Steam achievements](https://steamcommunity.com/stats/1607680/achievements/)). Those figures include people who barely played, but they suggest the first few screens matter most.

| What sours the original | What to do in yours |
|---|---|
| One slip can cost about 15 minutes ([Shacknews](https://shacknews.com/article/135585/bread-and-fred-review-score)) | Checkpoints on by default, with wide catch ledges. Make "no checkpoints" the hard mode |
| The swing-and-launch is the first lesson; one reviewer's two partners soon quit ([Punished Backlog](https://punishedbacklog.com/bread-and-fred-review/)) | Teach anchoring, then a small swing, then the launch |
| Wind gusts force waiting ([Punished Backlog](https://punishedbacklog.com/bread-and-fred-review/)) | Skip hazards that only make you wait |
| The strongest assist is infinite jumps, which one critic felt defeats the point ([COGconnected](https://cogconnected.com/review/bread-fred-review/)) | Per-player help: longer grip, stronger pull |

The right-hand column is my judgment, not sourced advice. I would also add a rescue move, on by default, that reels in a dangling partner. Chained Together's chain already lets players haul each other up ([Daily Campus](https://dailycampus.com/2024/11/12/the-backlog-ascend-with-friends-in-chained-together/)). Sources disagree on whether the original's rope pull is a normal move or an assist option.

Reviewers also split on whether its physics feel consistent: [Shacknews](https://shacknews.com/article/135585/bread-and-fred-review-score) said yes, [COGconnected](https://cogconnected.com/review/bread-fred-review/) said no. Make predictable swings your top tuning goal.

## Borrow the idea, invent everything else

This is general information, not legal advice. US copyright does not protect a game's idea, title or way of playing, though its art and written text can be protected ([US Copyright Office](https://www.copyright.gov/register/tx-games.html)). A re-skin is still risky. In 2012, a judge let a claim proceed against a game that swapped bears for yetis, because the setting and structure were so close. It settled without a final ruling ([Wikipedia](https://en.wikipedia.org/wiki/Spry_Fox,_LLC_v._Lolapps,_Inc.)).

So keep the rope, swinging and falling. Make your own characters, levels, name, music and setting, and avoid penguins on a snowy mountain. A private game is unlikely to draw attention, but a public web page is still publishing. Trademark and non-US law were not researched.

Put notes and photos on rest ledges, not mid-climb. One developer's boyfriend was too busy surviving her gift game to notice any of its references ([Every Day The Game](https://hinasakazaki.com/post/everyday/)).

No open-source, two-player rope climber for the browser was confirmed. [Rope for Two](https://chickenlessbone.itch.io/rope-for-two) is a browser puzzle game with two chained characters. It was read from a stored copy, so check that it still runs. It states no license, so don't copy it.

## Phones make online play part of the core

Two phones need a connection even on the same couch, because each phone is its own copy of the game. So build online play early and use it for both situations.

| How you play | What you use | Connection |
|---|---|---|
| Same couch, big screen | One laptop, two controllers | None |
| Same couch, phones | One iPhone, one Android | Online room |
| Apart | Any mix of phone and laptop | Online room |

**The rope is why online is hard.** Each player's input moves the other player, so small delays grow into big errors. The original's developers gave this reason for launching without online play, and another online patch was still in progress in September 2025 ([Steam news feed](https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=1607680&count=200&maxlength=0)).

### Let a small online room be the referee

One player opens the link and gets a room code, and the other joins with it. The room runs both characters and the rope. Each phone sends button presses and draws what the room says. I recommend this over having one phone run the game, for three reasons:

- **iPhones pause pages.** A developer on Apple's forum reports that iPhone Safari suspends live connections when the screen locks or you switch apps ([Apple Developer Forums](https://developer.apple.com/forums/thread/774239)). If the iPhone ran the game, a phone call would freeze the other player too.
- **Mobile data often blocks direct links.** Phones on cellular commonly need a relay between them anyway ([BlogGeek.me](https://bloggeek.me/webrtcglossary/turn/)).
- **It is fair.** Both players get the same kind of small delay, instead of only one.

Cloudflare's Durable Objects should be able to do this. The free plan allows 100,000 requests a day ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)). By my estimate that is over four hours of play a day even if both phones send 60 messages a second, assuming its message discount applies to the free plan. Sending only button changes would use far less. Its documentation does not say how it treats a constantly running game loop, so test that first.

**Skip rollback.** That is the method where both devices run the whole game and rewind when a late press arrives. It needs both to calculate exactly the same result. Another game with two joined characters found that its hardest part ([coherence](https://coherence.io/blog/developer-interviews/tentacle-tango), a vendor interview), and your two phones use different browser engines.

**Changed since:** the room is still the referee, but each phone now also guesses a few steps ahead and starts again from the room's answer when it comes in. Only drawing what the room says would have made every button feel as late as the connection. The usual danger, two phones drifting apart, can't happen here: the room's answer always wins, and it sends the full picture twice a second. The constantly running loop was tested first, on Cloudflare's own server software on one computer: 60 steps a second for 24 seconds. See [`online/README.md`](../online/README.md).

**One rule keeps every mode open.** Have the assistant write the game logic as a single function that takes both players' inputs and moves the game forward by one small, fixed slice of time. The laptop and the online room can then run the same code. A fixed slice also keeps the game feeling the same on every screen ([Gaffer on Games](https://gafferongames.com/post/fix_your_timestep/)).

If either player goes silent for a second, pause for both and show "waiting for your partner". Then resume where you were.

### Design for the iPhone's limits first

The Android can do more, so if it works on the iPhone it should work on both. This comes from Mozilla's browser support data ([full screen](https://github.com/mdn/browser-compat-data/blob/main/api/Element.json), [rotation lock](https://github.com/mdn/browser-compat-data/blob/main/api/ScreenOrientation.json), [vibration](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json)):

| Feature | iPhone | Android |
|---|---|---|
| Web page can go full screen | No | Yes |
| Web page can lock rotation | No | Yes |
| Vibration on a rope tug | No | Yes |

**Hold the phone upright.** Put a square game view on top and the buttons below it. Your thumbs never cover the rope, a climbing game suits a tall screen, and you don't need full screen or rotation lock. Show the same square view on the laptop, so every level works everywhere. This layout is my judgment, so test it with boxes.

### Cut the controls to four actions

The original has separate buttons for anchoring, grabbing and pulling the rope ([Magic Game World](https://www.magicgameworld.com/controls-for-bread-fred/)). **Merge the first two into one Hold button:** on the ground it anchors you, and on a wall it grips. **Keep Pull as its own button,** so one thumb can haul your partner up without pressing two things at once.

| Action | Phone | Controller |
|---|---|---|
| Move | Left thumb: left / right | Stick or D-pad |
| Jump | Right thumb: big button | Bottom face button |
| Hold | Right thumb: big button | Trigger |
| Pull | Right thumb: smaller button above Hold. It lights up when your partner is hanging from you | Right face button |

Add one small extra button for a "3, 2, 1, go" countdown, for when you aren't talking. It has to work while you're holding on, because launches need it most. Hold it down for a few more signals: "you anchor", "I'll anchor", "sorry", and a cheer. Make touch buttons larger than they look, and make timing more forgiving than you would for a controller.

Controllers can also work with phones, since current mobile browsers support them. A page only sees one after a button is pressed ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API)). Test yours on both phones.

**If you ever share a keyboard,** don't copy the original's layout of WASD plus E and arrows plus Ctrl ([Magic Game World](https://www.magicgameworld.com/controls-for-bread-fred/)). In a browser, Ctrl+W closes the tab (general knowledge, not from a source). Use W to jump, S to hold and E to pull for one player, and Up, Down and the period key for the other. Many keyboards also miss some three-key combinations ([Microsoft](https://www.microsoft.com/applied-sciences/projects/anti-ghosting-faq)).

## Design: instant buttons, a rope with weight, quiet menus

This section applies two skills by Emil Kowalski: [emil-design-eng](https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md) and [apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md), which distills Apple's design talks for the web. Both are written for app interfaces, not games. The timings come from them. Applying them to a rope, a camera and touch controls is my judgment, so treat every number as a starting point.

### Three rules, in order

1. **Respond the instant a finger lands.** Apple's approach treats delay as the thing that breaks a good feel. The online room adds a little, so hide it: the button, a small crouch and the sound happen on your phone right away, before the room replies.
2. **Movement carries on from where it is.** Nothing restarts or freezes the controls. If you press Jump while landing, the landing stops and the jump begins.
3. **The more often you see it, the less it animates.** Jumping back to a checkpoint happens constantly, so make it instant. Reaching the summit happens once, so celebrate it.

### The touch buttons

- **Jump and Hold act on touch-down.** The Apple skill has normal buttons act on release, so you can slide off to cancel. That would make jumps late, so the game buttons are a deliberate exception. Menu buttons keep the normal rule.
- **They shrink to 97% when pressed,** so you can tell the press landed without looking.
- **Each has about 10 pixels of invisible margin,** and your thumb can slide from Jump to Hold without lifting.
- **Each finger is tracked separately,** so moving with one thumb never interrupts the other.
- **You can swap sides,** for whoever prefers it.

### The rope and camera

- **Show the state of the rope.** It sags when slack, straightens and thickens when tight, and gives a small visual stretch at full length. The real length limit never changes, so swings stay predictable.
- **Bounce only when there was speed.** A long fall or a hard rope catch earns a small bounce. A gentle step doesn't.
- **Stretch fast characters slightly** along their direction of travel, so a launch looks quick.
- **The camera glides and never bounces.** It follows the midpoint between you and settles after you land.

### Starting values for your assistant

| Moment | Value | Why |
|---|---|---|
| Button press | 100 to 160 ms, ease-out | Confirms the press |
| Small panel opens | 250 ms, ease-out; closes in 200 ms | Leaving is quicker than arriving |
| Pause sheet | Spring: damping 1.0, response 0.3; damping 0.8 only if flicked | Bounce only with momentum |
| Camera | Spring: damping 1.0, response 0.4 | Smooth, no overshoot |
| Rough landing or rope catch | Spring: damping 0.8, response 0.3 | Feels heavy |
| Back to checkpoint | Instant | You'll see it constantly |
| Summit tally | Lines appear 30 to 80 ms apart | Rare, so it can delight |

Menus never use ease-in, because a slow start feels like lag. Nothing pops in from zero size; it starts at 95% and fades in.

### The screens

| Screen | Shows | Leaves out |
|---|---|---|
| Start | Two buttons: "Same screen" and "Two phones" | Settings, one level deeper |
| Room | A large code, a share button, and whether your partner is in | Accounts, player lists |
| Climb | The game, your height, and a small partner signal | Everything else |
| Pause | A sheet sliding up from the bottom: resume, checkpoint, help options, leave | Pop-ups over the game |
| Rest ledge | One note or photo, opened by choice | Anything that interrupts a climb |
| Summit | Falls, rescues and a personal message | Scores or rankings |

The pause sheet leaves the way it came, by sliding down. Labels say exactly what happens: "Wait for partner", not "OK".

### Sound, vibration and comfort

- **Use feedback for four moments only:** the rope goes tight, Hold grips, a hard landing, and a checkpoint. Any more and you'll stop noticing it.
- **Picture, sound and vibration happen on the same frame.** The Android can vibrate. The iPhone can't from a web page, so it gets the sound plus a small thump on screen.
- **Tell the characters apart by shape as well as color.**
- **Use each phone's own system font for menus,** and save a custom font for the title. Large text gets slightly tighter spacing.
- **Respect the phone's Reduce Motion setting.** Turn off stretch, bounce and screen shake, and fade between views instead of sliding. For everyone, avoid large swaying backgrounds, which can cause motion sickness.

**Build tip:** make the menus and buttons normal web elements layered around the Phaser game, not drawn inside it. That gives you system fonts, smooth transitions and the Reduce Motion setting with much less work.

## Write the rope yourself; use free tools for the rest

**Changed since:** the game now draws on a plain canvas with the seed page's own code, because that code already draws the whole world. Phaser is only used by the tuning page. The rest of this paragraph is kept for the record.

Tell your assistant to use exactly **Phaser 4.3.0**, released 10 December 2026 ([npm](https://registry.npmjs.org/phaser)). Phaser 4 rebuilt its graphics system, so some Phaser 3 tutorials no longer apply ([Phaser releases](https://github.com/phaserjs/phaser/releases)). It ships guidance files for AI coding agents ([Phaser README](https://cdn.jsdelivr.net/npm/phaser@4.3.0/README.md)), whose quality was not tested.

**The rope is one rule plus a drawing.** The rule: if the players are farther apart than the rope allows, pull them back and keep their sideways speed. A Spider-Man 2 programmer described the same approach for web swinging ([Tuts+](https://code.tutsplus.com/swinging-physics-fur-spielerbewegungen-wie-in-spider-man-2-und-energy-hook--gamedev-8782t)). The sagging rope on screen is only decoration. An anchored player simply can't be moved by the rope.

**This part is now written:** [`physics.md`](physics.md) explains it, and the code is [`../levels/lib/physics.mjs`](../levels/lib/physics.mjs). Import it into the game rather than writing it again.

**Falling too far kills, and the other one drags the body.** A fall of more than 11 tiles kills. Each of you is judged by your own fall, so a big enough drop takes you both out and you restart at the last campfire. If only one of you dies, the body stays on the rope, limp, and the survivor has to get it to the end. The rules are in [`physics.md`](physics.md#falling-too-far), and they're already in the physics file.

**The dead player still needs something to do.** Dragging a body through a whole level can take many minutes, and one of you would only be watching. So give them the small ghost that floats up when they die. They can fly it around the screen, point at things and use the quick signals, but never touch anything. *Built:* they fly with the same buttons or a finger, and point by tapping. That's a suggestion, so try it before you keep it. The other fix is a setting that wakes the body at the next campfire. It's off unless you turn it on.

**It uses no physics library.** Their standard rope joints limit the straight-line distance between two bodies, so bending around ledges would need custom code anyway. Ours passes behind rock, which is what the footage of theirs shows. A switch in the file makes it bend instead. No source found explains how Bread & Fred's own rope works.

**The movement is by hand too**, so it can be forgiving. Celeste, for example, still allows a jump just after you leave a ledge ([Maddy Thorson](https://www.maddymakesgames.com/articles/celeste_and_forgiveness/index.html)), and so does ours. No write-up was found combining this style with a two-player rope, so your own hands are the real test.

**The art is made.** The game is now set on a sea stack, a tall tower of basalt columns rising from the ocean. A fall ends in a splash, checkpoints are campfires, notes and photos arrive as messages in bottles, and the summit is a lighthouse. There are four original climbers to choose from (otter, cat, fox and bunny) with 20 moves and four vest colors each, plus ledges, props, effects, day and evening skies, and touch buttons. This is the second version, redrawn with over twice the pixels.

It uses stacked sprites: small 3D shapes cut into flat pixel slices, which gives the world visible tops and real turns. The climbers are saved as finished frames, because those are quick on phones and stay sharp. Raw slices are included for things that spin freely, such as a crate. Everything is in [`assets`](../assets), and its README explains how to load it. Draw the game at about 390 by 390 pixels and enlarge by a whole number. The files also include light maps, so a campfire can light only the sides facing it. Phaser 4 has built-in lights that use them, but that was tested only in the preview page, not in Phaser.

**Sound is still to do.** [jsfxr](https://sfxr.me/) makes effects in the browser, and [Kenney](https://kenney.nl/support) lists its packs as CC0, meaning no credit is required. That page was read from a stored copy, so confirm the license before use. [Tiled](https://www.mapeditor.org/) is a free level editor whose JSON files Phaser can load ([Phaser source](https://cdn.jsdelivr.net/npm/phaser@4.3.0/src/tilemaps/Formats.js)).

**Keep the personal parts private.** On GitHub's free plan, Pages only publishes from public repositories ([GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)), so anyone could open your photos and private jokes. Since you will have an online room anyway, store those there and send them only after the right room password is entered.

## Seven phases, each with a stop-or-go test

**Where we are:** Phase 1 is done, and the art from Phase 4 was brought forward, so the game already looks like itself. Phase 2 is built into `game.html`: the online room and the Start, Room and Pause screens, with the real art. It has been tested with two browsers on one computer and a slow, breaking connection between them, but not yet on two real phones. That is its go test, and it comes next.

No reliable figure was found for how long this takes. Two small gift games took about six months ([Time Extension](https://www.timeextension.com/news/2024/04/random-ex-sea-of-thieves-dev-makes-adorable-playdate-proposal)) and roughly nine ([Every Day The Game](https://hinasakazaki.com/post/everyday/)). Both predate today's AI coding tools, so they are not predictions.

Spelunky's creator advises getting a game playable from start to finish before polishing any part ([Derek Yu](https://www.derekyu.com/makegames/deathloops.html)). These phases follow that; the tests are my judgment.

**Phase 0: Play first.** Try the original's free demo ([Steam](https://store.steampowered.com/app/1607680/Bread__Fred/)) or Rope for Two together.
*Go* if falling makes you both laugh. *Stop* if one of you hates losing height, and pick a gentler idea.

**Phase 1: Rope toy, on both phones.** Two boxes, one rope, one square screen with a ring, a swing rope, a net, a tall wall to cling to, a tiny foothold, a ledge to be pulled up onto and a drop of 13 tiles that kills. Import `levels/lib/physics.mjs` and draw what it says. Add touch buttons, controller support, and sliders for the numbers in `FEEL`. When you like it, copy the numbers back into the file. There is no online yet, so share one phone: one of you uses the touch buttons and the other a controller connected to it. Try this on each phone, since Phaser 4 was not checked on a real iPhone. Build in the instant button response and the camera from the design section now, because they decide how the rope feels.
*Go* if you can both launch and rescue on purpose, including by touch, and you both want another round. Then let one of you die and see if dragging the body makes you laugh. *Stop* if tuning doesn't make it fun, because art won't save it. If only touch fails, make phones controller-only.

**Phase 2: Online room.** Connect the toy between the iPhone and the Android. Test on the same Wi-Fi, then with one of you on mobile data. Lock a phone mid-swing and check that it recovers. Keep your last campfire in the room, so closing both phones doesn't lose the climb. Take this phase seriously: playing apart is what Bread & Fred's players complain about most ([`bread-and-fred.md`](bread-and-fred.md)). Make the Start, Room and Pause screens here, still plain.
*Go* if a missed swing feels like the player's fault, not the connection's. *Stop* and lengthen the timing windows if it doesn't. If that fails too, keep online for slower, puzzle-style screens.

**Phase 3: Rough climb.** Build Level 1 from [`levels.md`](levels.md) in plain blocks: eight screens, checkpoints, a simple ending, and a level skip for testing. If you changed the feel, run `node tools/levels.mjs measure` and `check` first, and adjust the map until the test pair gets to the end. Load levels from `levels/world.json` from the start, so later ones are only new files.
*Go* if you both reach the top. *Stop* and redesign any screen where you quit twice.

**Phase 4: Dress it up.** Swap the plain blocks for the sea stack art and add sounds and music. Apply the rest of the design section, then play it back in slow motion and look again the next day, which is when flaws show.
*Go* if it plays as well as the plain version. *Stop* adding detail if it hides ledges or the rope.

**Phase 5: Personal layer.** Add notes, photos, jokes, and a summit scene with a tally of falls and rescues. *The summit, its tally, postcards and notes in bottles are built. Photos are still to come. Jokes can go in the notes.*
*Go* if nothing private opens without the room password. *Stop* and move it if anything does.

**Phase 6: Polish and grow.** Add effects, then the next level from [`levels.md`](levels.md), one at a time. Seeded worlds, jobs and runs are in [`more-worlds.md`](more-worlds.md), and [`premium.md`](premium.md) is the standard every level has to meet.
*Go* only if you both want more. Otherwise, call it finished.

Leave out accounts, matchmaking, extra players, a level editor and combat. Levels grown from a word are in, see [`more-worlds.md`](more-worlds.md).

## Still to decide

1. Which two climbers and vest colors to start with.
2. Whether play apart is usually on Wi-Fi or mobile data.
