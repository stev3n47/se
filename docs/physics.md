# The physics

The rope game's physics are written and tested: [`../levels/lib/physics.mjs`](../levels/lib/physics.mjs). It is one function, `tick(world, state, [p1, p2])`, which moves everything on by 1/60 of a second. The game, the online room, the level check and the seed page all use the same file, so a swing is the same everywhere.

To see it, open [`../preview/seed.html`](../preview/seed.html) and press **Moves**. You'll see the buttons each climber is pressing.

## What each button does

| Button | On the ground | In the air |
|---|---|---|
| Left, right | Run | Steer. While you hang, push the swing |
| Jump | Jump. Let go early for a small jump | While you hang or cling, leap off |
| Hold | Anchor. The rope can't move you | Grab a ring, net, swing rope or rock wall |
| Pull | Anchor and take in the rope, hand over hand | Nothing. You need your feet on the ground |

Pressing Jump and Hold together means: jump, then grab the first thing you touch.

When someone holds and the other falls, the rope locks at the length it has right then. That's why a swing feels the same every time.

## Clinging to a wall

Jump at any rock wall and press Hold. You stick to it for 2.5 seconds. For the last 0.6 your hands slip, and then you fall.

- **Your partner can swing from you** while you cling, so a hanging rock works like a ring with a timer.
- **Jump pushes off the wall,** which gets you over a wall up to 6 tiles high. It costs 1.2 seconds of grip, so you get two at most.
- **Your hands rest** when you stand, hold a ring, or hang from a partner who is anchored.

It works on any rock. Chalk handprints (`+` in a map) mark spots where the route needs it.

## Pulling your partner up

Stand near the edge and hold Pull. You take in about 4 tiles of rope a second. Switch from Pull to Hold and the rope stays at that length, so you can rest halfway. If your partner is on the ground and not holding, Pull drags them toward you. If they're holding on to something, nothing moves until they let go.

In Bread & Fred, [Pull Rope](https://www.theclick.gg/bread-and-fred-assist-options/) is a help option you switch on, with [a button of its own](https://www.magicgameworld.com/controls-for-bread-fred/). Here it's always on. Its [wall grip](https://store.epicgames.com/p/bread-and-fred-1db362?lang=en-US) lasts "a few seconds"; no source gives the exact time, so 2.5 is a starting point to tune.

## The rope

It bends around every corner of rock it touches and straightens when it can, so it never cuts through a ledge. A bent rope uses up length, just like a real one. `points(S)` gives every point it runs through, ready to draw.

**Every swing needs something real to hang from:** a ring, a swing rope, or a partner who is anchored or clinging to a wall.

## The numbers

All of them are in `FEEL` at the top of the file, in pixels and seconds. A tile is 24 pixels.

| Setting | Now | What it changes |
|---|---|---|
| `run` | 150 | Top speed |
| `jump` | 424 | Jump strength. About 3 tiles up |
| `up`, `down` | 1100, 1420 | Gravity. Falling is faster than rising, so jumps feel crisp |
| `coyote`, `buffer` | .09, .12 | Seconds of forgiveness after a ledge and before a landing |
| `rope` | 144 | Rope length: 6 tiles |
| `pump` | 380 | How strongly you can push a swing |
| `swingDrag` | .06 | How slowly a swing dies. It loses about 2% each time |
| `haul` | 92 | How fast Pull takes in the rope |
| `wall` | 2.5 | Seconds you can cling to rock |
| `slip` | .6 | How much of that is slipping, as a warning |
| `wallJump` | 1.2 | Seconds of grip a jump off the wall costs |
| `grip` | 2.4 | Seconds you can hold a net. Every new grab is a full one |

**After you change one,** run `node tools/levels.mjs measure` and then `node tools/levels.mjs check`. The first shows how far you can now jump and swing. The second tells you which levels no longer work.

## How far you can go

From `measure`, in tiles:

| Move | Landing level | Landing 3 higher |
|---|---|---|
| Jump across | 4 | 3 |
| One ring in the gap | 9 | 9 |
| A hanging rock in the gap | 8 | 6 |
| Two rings in the gap | 13 | 12 |
| Swing rope in the gap | 9 | 9 |

Straight up, a jump reaches 3 tiles, and a jump with one cling reaches 6. That is the most the test pair can do with perfect timing. Levels ask for less: seeded gaps are 5 to 9 tiles, and walls are 5 high.

## The test pair

[`../levels/lib/climber.mjs`](../levels/lib/climber.mjs) holds two climbers who play a level with only left, right, jump, hold and pull. Before each move they try it out in their heads and keep the first way that works. **A level counts as finishable only when they get to the end.** Their buttons are recorded, and the seed page plays that recording through the physics.

## What has been checked

- 1,500 seeded levels: the pair finished all 1,500, and every one had at least three real swings. They pulled each other up in 1,484 of them and clung to a wall in 1,374.
- In those levels the rope never cut through rock and never stretched by more than about 1 pixel.
- Two players mashing random buttons for 458,000 steps never got stuck inside rock and never broke anything. The rope stretched by more than 10 pixels in about 1 step in 800, when it caught on a corner while both players were holding on.
- Tide Line takes the pair about 90 seconds, and The Arch about 37. They never miss, so expect to take much longer.
- The same buttons gave the same result, to the last bit, in two different JavaScript engines (V8 and QuickJS). It uses only add, subtract, multiply, divide and square root, because browsers can disagree on sine and cosine.

**Not checked:** a real iPhone or Android, the online room, or how it feels in your hands. Good numbers can still feel wrong. Trust your thumbs over this page.
