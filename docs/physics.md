# The physics

The rope game's physics are written and tested: [`../levels/lib/physics.mjs`](../levels/lib/physics.mjs). It is one function, `tick(world, state, [p1, p2])`, which moves everything on by 1/60 of a second. The game, the online room, the level check and the seed page all use the same file, so a swing is the same everywhere.

To see it, open [`../preview/seed.html`](../preview/seed.html) and press **Moves**. You'll see the buttons each climber is pressing.

## What each button does

| Button | On the ground | In the air |
|---|---|---|
| Left, right | Run | Steer. While you hang, push the swing |
| Jump | Jump. Let go early for a small jump. While anchored, let go and jump at once | While you hold a ring, net, rope or wall, leap off it |
| Hold | Anchor. The rope can't move you | Grab a ring, net, swing rope or rock wall |
| Pull | Anchor and take in the rope, hand over hand | Nothing. You need your feet on the ground |

Pressing Jump and Hold together means: jump, then grab the first thing you touch.

The sizes and speeds were set from footage of Bread & Fred. [`bread-and-fred.md`](bread-and-fred.md) has the side-by-side numbers.

## The rope

It is 4 tiles long, about two body heights, and never stretches. **That's shorter than a full jump,** so the biggest jumps only work if you both jump.

It passes straight behind rock instead of catching on it, which keeps every swing the same. If you'd rather it bent around corners, set `bend` to 1 in `FEEL`. The levels haven't been checked that way.

If your partner falls and you just stand there, you slide off after them in about half a second. Hold within about 0.4 seconds to save you both.

## The launch

This is the main move. One of you holds near the edge. The other steps off, hangs, and pushes left and right to build up a swing. When they're moving fastest the way you want to go, press Jump. You let go and jump, and the swing carries you both.

- **Beside a cliff** the swinger kicks off the wall each time and keeps most of their speed.
- **On a tiny foothold** there's nothing in the way, so they can swing right round. Keep pushing one way to go over the top. Stop pushing and they drop.
- You can also launch from a ring or from a wall you're clinging to.

## Clinging to a wall

Jump at any rock wall and press Hold. You can hang on for 7 seconds: calm at first, straining after about 3, slipping after about 6, and then you fall.

- **Your partner can swing from you** while you cling, so a hanging rock works like a ring with a timer.
- **Jump pushes off the wall.** Each one costs 2.6 seconds of grip.
- **Your hands rest** at once when you stand or hold a ring, and slowly when you hang from a partner who is holding on.
- **Tall walls take both of you.** The rope is too short for one to climb while the other waits below, so you both cling, one goes over the top, and then pulls the other up.

It works on any rock. Chalk handprints (`+` in a map) mark spots where the route needs it.

## Getting your partner up

- **Hold Pull.** You take in about 2.5 tiles of rope a second. Switch from Pull to Hold and the rope stays that short, so you can rest halfway.
- **Or walk away from the edge.** You dig in and haul them up as you go.

If they're holding on to something, nothing moves until they let go.

## The numbers

All of them are in `FEEL` at the top of the file, in pixels and seconds. A tile is 24 pixels.

| Setting | Now | What it changes |
|---|---|---|
| `run` | 145 | Top speed |
| `jump` | 480 | Jump strength. About 4 tiles up |
| `up`, `down` | 1100, 1150 | Gravity on the way up and down |
| `coyote`, `buffer` | .09, .12 | Seconds of forgiveness after a ledge and before a landing |
| `rope` | 96 | Rope length: 4 tiles. Longer is easier, and needs less teamwork |
| `pump` | 260 | How strongly you can push a swing |
| `whirl` | 850 | The fastest a swing can get. This sets the speed of full circles |
| `bounce` | .85 | How much speed is left after kicking off a wall |
| `drag` | 260 | How well your feet grip when a falling partner pulls you |
| `haul`, `tow` | 60, 45 | How fast you bring them up by pulling, and by walking back |
| `wall` | 7 | Seconds you can cling to rock |
| `strain`, `slip` | 3.8, 1.2 | Seconds left when it starts to hurt, and when you start to slip |
| `wallJump` | 2.6 | Seconds of grip a jump off the wall costs |
| `rest` | .8 | Seconds of grip you get back for each second you hang from a partner |
| `grip` | 2.4 | Seconds you can hold a net. Every new grab is a full one |

**After you change one,** run `node tools/levels.mjs measure` and then `node tools/levels.mjs check`. The first shows how far you can now jump and swing. The second tells you which levels no longer work.

## How far you can go

From `measure`, in tiles:

| Move | Landing level | Landing 3 higher |
|---|---|---|
| Launch from a cliff | 7 | 4 |
| Launch from a tiny foothold | 10 | 9 |
| One ring in the gap | 7 | no |
| A hanging rock in the gap | 6 | no |
| Two rings, the second one lower | 11 | 11 |
| Swing rope in the gap | 9 | 5 |

Straight up, a jump reaches 4 tiles, and a wall can be 7 high. That is the most the test pair can do with perfect timing. Levels ask for less: 5 tiles from a cliff, 6 from a foothold, and walls of 5 or 6.

How long you have to press Jump for a level launch: about 700 ms for 4 tiles from a cliff, 400 ms for 5, and 200 ms for 6. From a foothold, about 200 ms for 6.

## The test pair

[`../levels/lib/climber.mjs`](../levels/lib/climber.mjs) holds two climbers who play a level with only left, right, jump, hold and pull. Before each move they try it out in their heads and keep the first way that works. **A level counts as finishable only when they get to the end.** Their buttons are recorded, and the seed page plays that recording through the physics.

## What has been checked

- 1,500 seeded levels: the pair finished all 1,500. Between them they launched 4,496 times, jumped together 11,100 times and pulled each other up 8,825 times.
- Two players mashing random buttons for about 480,000 steps never got stuck inside rock, never anchored in mid-air and never broke anything. The rope stretched by more than 10 pixels in about 1 step in 2,400.
- An independent audit found two bugs, both now fixed: anchoring in mid-air after being lifted, and hidden speed building up while hanging. Before the fixes, a random-play test hit the first one 210 times. After them, never.
- Tide Line takes the pair about 85 seconds, and The Arch about 42. They never miss, so expect to take much longer.
- The same buttons gave the same result, to the last bit, in two different JavaScript engines (V8 and QuickJS). It uses only add, subtract, multiply, divide and square root, because browsers can disagree on sine and cosine.

**Not checked:** a real iPhone or Android, the online room, or how it feels in your hands. Good numbers can still feel wrong. Trust your thumbs over this page.
