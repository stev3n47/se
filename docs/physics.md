# The physics

The rope game's physics are written and tested: [`../levels/lib/physics.mjs`](../levels/lib/physics.mjs). It is one function, `tick(world, state, [p1, p2])`, which moves everything on by 1/60 of a second. The game, the online room, the level check and the seed page all use the same file, so a swing is the same everywhere.

To see it, open [`../preview/seed.html`](../preview/seed.html) and press **Moves**. You'll see the buttons each climber is pressing.

## What each button does

| Button | On the ground | In the air |
|---|---|---|
| Left, right | Run | Steer. While you hang, push the swing |
| Jump | Jump. Let go early for a small jump | While you hang, leap off |
| Hold | Anchor. The rope can't move you | Grab a ring, net or swing rope |
| Hold and Jump | Pull your partner up | |

When someone holds and the other falls, the rope locks at the length it has right then. That's why a swing feels the same every time.

**Every swing needs something real to hang from.** On the ground, holding stops a fall and pulls someone up. To cross a wide gap you need a ring (one holds, the other swings underneath) or a swing rope (you both ride it).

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
| `haul` | 92 | Pull-up speed |
| `grip` | 2.4 | Seconds you can hold a net |

**After you change one,** run `node tools/levels.mjs measure` and then `node tools/levels.mjs check`. The first shows how far you can now jump and swing. The second tells you which levels no longer work.

## How far you can go

From `measure`, in tiles:

| Move | Landing level | Landing 3 higher |
|---|---|---|
| Jump across | 4 | 3 |
| One ring in the gap | 9 | 8 |
| Two rings in the gap | 13 | 12 |
| Swing rope in the gap | 9 | 9 |

That is the most the test pair can do with perfect timing. Levels ask for less: seeded gaps are 5 to 9 tiles.

## The test pair

[`../levels/lib/climber.mjs`](../levels/lib/climber.mjs) holds two climbers who play a level with only left, right, jump and hold. Before each move they try it out in their heads and keep the first way that works. **A level counts as finishable only when they get to the end.** Their buttons are recorded, and the seed page plays that recording through the physics.

## What has been checked

- 1,500 seeded levels: the pair finished all 1,500, and every one had at least three swings from a ring or swing rope.
- Tide Line takes the pair about 85 seconds, and The Arch about 37. They never miss, so expect to take much longer.
- The same buttons gave the same result, to the last bit, in two different JavaScript engines (V8 and QuickJS). It uses only add, subtract, multiply, divide and square root, because browsers can disagree on sine and cosine.
- The rope never stretched past its length in the swing tests.

**Not checked:** a real iPhone or Android, the online room, or how it feels in your hands. Good numbers can still feel wrong. Trust your thumbs over this page.
