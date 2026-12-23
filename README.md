# Sea stack climb

A two-player browser game. Two climbers share one rope and climb a sea stack, a tall rock tower in the ocean. One anchors, the other swings, and then they launch together. Fall too far and you die. If your partner lives, they have to drag your body to the end.

**Status:** the plan, the art, the physics and the level tools are done. The game itself isn't built yet.

![Two climbers on a cliff with a rope between them](docs/climb.png)

## What's here

| Folder | Contents |
|---|---|
| [`docs/plan.md`](docs/plan.md) | The research and the plan: rope, controls, online play, design, and seven phases |
| [`docs/physics.md`](docs/physics.md) | How moving, launching, clinging and pulling up work, every number you can tune, and what has been tested |
| [`docs/bread-and-fred.md`](docs/bread-and-fred.md) | How close we are to Bread & Fred, in numbers, and what's still missing |
| [`docs/levels.md`](docs/levels.md) | World 1: seven levels, screen by screen, with two of them drawn |
| [`docs/more-worlds.md`](docs/more-worlds.md) | How the game grows: worlds made from a word, level shapes, a box of parts, and three more lands |
| [`docs/premium.md`](docs/premium.md) | What makes it feel premium, and the check every level has to pass |
| [`levels`](levels) | The level list, the parts list and the maps, with how to add a level |
| [`tools`](tools) | Checks a level by having two test climbers play it, and by looking for a way one can finish with a body, starts a new one, and draws a map with the real art |
| [`assets`](assets) | All the sprites, with notes on how to load them |
| [`art-source`](art-source) | The code that draws the sprites |
| [`preview/seed.html`](preview/seed.html) | Type a word and watch two climbers play the world it makes, with the real physics. **One dies** shows a survivor dragging the body. Download it and open it in a browser |
| [`preview/index.html`](preview/index.html) | The sprites moving, up close |

## Next step

Phase 1 of the plan is a rope test: two plain boxes, one rope, one screen, with touch buttons and controller support. The physics are ready to import from `levels/lib/physics.mjs`. No art and no online play yet. Try it on both phones, and carry on only if swinging is fun.

## Decisions so far

- **Phaser 4.3.0**, with the exact version pinned.
- **The physics are hand-written** and live in one file with no packages. No physics library.
- **Every swing hangs from something real:** a ring, a swing rope, or a partner who is anchored or clinging on.
- **The rope is short:** 4 tiles, about two body heights, measured from Bread & Fred. The biggest jumps need you both to jump.
- **One fixed-step function runs the game.** It takes both players' inputs, so the same code works on one screen and in the online room.
- **Four actions:** move, jump, hold, pull. Hold anchors on the ground, and in the air it grabs a ring, net, swing rope or, for 7 seconds, any rock wall. Pull takes in the rope to bring your partner up. Jump while holding is a launch.
- **A fall of more than 11 tiles kills.** A big enough drop takes you both, and you restart at the last campfire. If only one of you dies, the body stays on the rope for the rest of the level and the survivor has to haul it to the end.
- **Phones are held upright,** with a square view of about 390 x 390 pixels on top and the buttons below.
- **Levels are files, not code.** A level is a folder with a text map, listed in `levels/world.json`.
- **A word makes a world.** Seeded levels come from `levels/lib/seed.mjs` and pass the same check as the hand-made ones, including the test climb.

This repo is public, so keep personal photos and private jokes out of it. The plan explains where to put them.
