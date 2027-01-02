# The physics

The rope game's physics are written and tested: [`../levels/lib/physics.mjs`](../levels/lib/physics.mjs). It is one function, `tick(world, state, [p1, p2])`, which moves everything on by 1/60 of a second. The game, the online room, the level check and the seed page all use the same file, so a swing is the same everywhere.

To see it, open [`../preview/seed.html`](../preview/seed.html) and press **Moves**. You'll see the buttons each climber is pressing. Press **One dies** to watch a survivor drag the body to the end.

## What each button does

| Button | On the ground | In the air |
|---|---|---|
| Left, right | Run | Steer. While you hang, push the swing |
| Jump | Jump. Let go early for a small jump. While anchored, let go and jump at once | While you hold a ring, net, rope or wall, leap off it |
| Hold | Anchor. The rope can't move you | Grab a ring, net, swing rope or rock wall. Just after stepping off an edge, catch it |
| Pull | Anchor and take in the rope, hand over hand | The same, while you hold a ring, net or wall |

Pressing Jump and Hold together means: jump, then grab the first thing you touch.

The sizes and speeds were set from footage of Bread & Fred. [`bread-and-fred.md`](bread-and-fred.md) has the side-by-side numbers.

## The rope

It is 4 tiles long, about two body heights, and hardly stretches. **That's shorter than a full jump,** so the biggest jumps only work if you both jump.

It passes straight behind rock instead of catching on it, which keeps every swing the same. If you'd rather it bent around corners, set `bend` to 1 in `FEEL`. The levels haven't been checked that way.

**Stand still and no swing can move you,** on a wide cliff or a single block. You don't need Hold for that. What does move you:

- **A real drop.** Your partner falls for a moment and snaps the rope tight. Then your feet slide toward them at 90 pixels a second at most. A harder drop makes you slide for longer, up to 1.2 seconds. Press Hold to stop it.
- **Walking.** If you walk toward them, you go along with them. That's how you follow a partner who jumps too far for the rope.

Hold still does what standing can't: it never slips, it lets you pull, and it starts a launch.

**On wet kelp you slide.** You start running slowly, and glide on for about 1.7 tiles when you let go. Standing still doesn't hold a partner there: they pull you off within a second. Hold works as always. Kelp is the letter `S` in a map, and grows on one to four ledges of every random wreck level.

**A trolley carries you.** It runs along its rail and back, slows down at both ends and waits there for a bit less than a second. It takes whoever stands on it along, and whoever hangs from them. You jump up through it from below and land on it from above. Jump off while it moves, and its speed comes along. If your partner holds on to the rock while it leaves, the rope holds you back and it rolls out from under you. Where it is depends only on how many steps the climb has run since the last campfire, so both phones always agree, and after a fall it starts from the same place again. In a map, `H` is the trolley and `=` its rail.

**Once you're up, the rope runs free again.** After a pull the rope stays short, so your partner can rest. As soon as you stand on your own feet and jump or walk off, it's full length, even if they still press Hold. Only pressing Pull keeps you in.

**Nobody gets stuck under a ledge.** Whoever is pulled up into the underside of one climbs out around its nearest edge and up onto it. Pushing left or right picks the side. If the rope is too short to get around, the one who pulls shuffles toward the edge first. It works when you walk backward to haul them up, and for a body too.

## The launch

This is the main move. One of you holds near the edge. The other steps off, hangs, and pushes left and right to build up a swing. As they swing up the far side, press Jump. You let go and jump, and the swing carries you both.

- **The right moment** starts when they're about halfway up, and lasts half a second or more. At the bottom, where they're fastest, their weight pulls you straight down and the jump would go nowhere.
- **A little early is fine.** Press up to .4 seconds too soon and you crouch, then spring when the swing is right. You stay put even if you let go of Hold.
- **A tap is enough.** A launch always gets the whole jump.
- **You catch the far edge** if your feet are up to 34 pixels too low.
- **A bigger swing flies farther.** One swing is enough for 4 tiles at best. Wait for a second one.

- **Beside a cliff** the swinger kicks off the wall each time and keeps nearly all their speed. Hanging still against it, push away from the rock to start. Let go of the stick and the swing dies down.
- **Under a ledge** they kick off its underside the same way, back along the swing.
- **Late hands are fine.** For .3 seconds after a swing turns, pushing the old way doesn't slow you down.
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

## Falling too far

**A fall of more than 11 tiles kills.** That is about five body heights, and it's the moment you reach top speed, so the air streaks past you first as a warning.

- The fall is measured from your highest point since you last stood, held on to something, or hung from a partner who was holding on. So jumping off a ledge leaves you less room than stepping off it.
- **Grabbing anything saves you both:** a wall, a ring, a net or a swing rope. So does a partner who holds before the rope goes tight.
- **Each of you is judged by your own fall.** Nobody is spared because the other one died. The rope keeps you within 4 tiles of each other, so one can die while the other lands on something higher and lives. In simulated slips, falls of 11 to 13 tiles mostly killed one of the pair, and falls over 14 more often killed both.
- **If you both die,** let the moment play for about a second and a half, then restart you both at the last campfire. Water sends you back too.

## Dragging the body

The body stays on the rope for the rest of the level.

- **It's limp.** It slides, flops once when it lands, hangs from its harness and passes under low gaps. It weighs about as much as you do.
- **You can walk** at about two thirds of full speed while it slides behind you. If it slips over an edge it can drag you after it, so hold or keep walking.
- **You can jump freely** while the rope is slack. Once it's tight you're lifting the body too, so pull it close before a big jump.
- **You can still launch.** Hold near the edge with the body hanging, and your left and right now swing the body. Jump, and its weight carries you. This is how you cross gaps alone.
- **Pull works from a ring or a wall,** not only from the ground. You can also use the rings that belonged to your partner.
- It can trail through water without sending you back. You can't touch the water yourself.

Getting it wrong is easy, so the game needs a way to give up: hold a button to go back to the campfire, both alive.

`revive(state, i)` puts someone back on their feet beside their partner. Use it at the end of a level. If you'd like the body to wake at the next campfire instead, call it there.

## The numbers

All of them are in `FEEL` at the top of the file, in pixels and seconds. A tile is 24 pixels.

| Setting | Now | What it changes |
|---|---|---|
| `run` | 145 | Top speed |
| `jump` | 480 | Jump strength. About 4 tiles up |
| `up`, `down` | 1100, 1150 | Gravity on the way up and down |
| `coyote`, `buffer` | .09, .12 | Seconds of forgiveness after a ledge and before a landing |
| `crouch` | .4 | Seconds an early Jump waits for your partner's swing |
| `oops` | .2 | Seconds after stepping off an edge when Hold still catches it |
| `duck` | 20 | How far your head can be under the end of a ledge and still slip out around it when you jump and steer outward |
| `reach`, `ringReach` | 18, 25 | How close a hand must be to a swing rope, and to a ring |
| `skate`, `glide` | .4, .12 | On wet kelp: how much of your start and of your stop is left |
| `cart`, `dock` | 60, 50 | A trolley: its usual speed in pixels a second, and how many 1/60 seconds it waits at each end |
| `rope` | 96 | Rope length: 4 tiles. Longer is easier, and needs less teamwork |
| `pump` | 260 | How strongly you can push a swing |
| `whirl` | 850 | The fastest a swing can get. This sets the speed of full circles |
| `bounce`, `thud` | .95, .85 | How much speed is left after kicking off a wall, and after bumping into it with no direction pressed |
| `kick` | 150 | How hard you push off rock you hang against |
| `late` | .3 | Seconds after a swing turns when a push the old way is forgiven |
| `jerk` | 450 | The speed of a drop that makes you slide for one second. Higher is firmer |
| `sturdy` | .35 | While you slide, how easily the rope moves you. 1 is as easily as in the air |
| `drag` | 300 | How well your feet grip while you slide |
| `slide` | 90 | The fastest a drop can drag you |
| `lip` | 110 | How fast you climb out around the edge of a ledge |
| `haul`, `tow` | 60, 45 | How fast you bring them up by pulling, and by walking back |
| `wall` | 7 | Seconds you can cling to rock |
| `strain`, `slip` | 3.8, 1.2 | Seconds left when it starts to hurt, and when you start to slip |
| `wallJump` | 2.6 | Seconds of grip a jump off the wall costs |
| `rest` | .8 | Seconds of grip you get back for each second you hang from a partner |
| `grip` | 2.4 | Seconds you can hold a net. Every new grab is a full one |
| `deadly` | 264 | The longest fall you survive: 11 tiles. A huge number turns death off |
| `cushion` | 0 | Off. Above 0, it's how many seconds after a death the partner still lands softly, so a shared fall kills only one |
| `lug`, `scrape` | 95, 420 | How fast you can drag the body, and how quickly it stops sliding |
| `light` | 1.1 | How easily the body is moved. 1 is your own weight, and lower is heavier |
| `fling` | 600 | How hard you can swing the body |

**After you change one,** run `node tools/levels.mjs measure` and then `node tools/levels.mjs check`. The first shows how far you can now jump and swing. The second tells you which levels no longer work.

## How far you can go

From `measure`, in tiles:

| Move | Landing level | Landing 3 higher |
|---|---|---|
| Launch from a cliff | 9 | 7 |
| Launch from a tiny foothold | 10 | 9 |
| One ring in the gap | 9 | 9 |
| A hanging rock in the gap | 7 | no |
| Two rings, the second one lower | 11 | 11 |
| Swing rope in the gap | 9 | 5 |

Straight up, a jump reaches 4 tiles, and a wall can be 7 high. That is the most the test pair can do with perfect timing. Levels ask for less: 5 tiles from a cliff, 6 from a foothold, and walls of 5 or 6.

How long you have to press Jump for a level launch from a cliff, with a good swing (380 pixels a second at the bottom): about 800 ms for 4 tiles, 750 ms for 5 and 400 ms for 6.

With a body instead of a partner, the timing is tighter. For a level launch you have about 800 ms for 4 tiles, 270 ms for 5, 180 ms for 6 and 120 ms for 7. A plain running jump clears 3 tiles easily and 4 if you take off at the very edge.

## The test pair

[`../levels/lib/climber.mjs`](../levels/lib/climber.mjs) holds two climbers who play a level with only left, right, jump, hold and pull. Before each move they try it out in their heads and keep the first way that works. **A level counts as finishable only when they get to the end.** Their buttons are recorded, and the seed page plays that recording through the physics.

## The lone survivor

[`../levels/lib/lone.mjs`](../levels/lib/lone.mjs) looks for a way that one climber can finish with the body on the rope. `node tools/levels.mjs alone the-arch` runs it on a level, once for each climber. It tries presses from thousands of saved moments and keeps what gets further, then drops every press that wasn't needed.

**A way found there means it's possible, not that it's easy.** The computer may try one jump thousands of times.

## What has been checked

- 1,500 seeded levels: the pair finished all 1,500. Between them they launched 4,496 times, jumped together 11,100 times and pulled each other up 8,825 times.
- **One survivor with a body:** a way to the end was found in all 300 seeded levels tried, and in Tide Line and The Arch with either climber alive. Each recording was then played back and reached the end.
- Two players mashing random buttons for about 730,000 steps never got stuck inside rock and never broke anything. 406 climbers fell to their deaths along the way. The rope stretched by more than 10 pixels in about 1 step in 3,000.
- An independent audit found two bugs, both now fixed: anchoring in mid-air after being lifted, and hidden speed building up while hanging. Before the fixes, a random-play test hit the first one 210 times. After them, never.
- A second audit found four more, all fixed. `node tools/test-physics.mjs` checks each of them:
  - You could cling to empty sky at the left and right edge of a map.
  - A swing rope beside rock could carry you into the rock, and sometimes trap you there.
  - Pull your partner up, let them grab the wall for a moment, and the rope jumped back to full length: they dropped more than two tiles.
  - A deadly fall didn't kill if it ended by sliding onto the edge of a ledge.
- After those repairs, 11 million steps of random buttons: never inside rock, and more than 10 pixels of stretch in about 1 step in 7,000.
- One more, fixed after that: if one of you walked away while the other hung stuck under a ledge, the rope kept getting longer, in the worst corner of our maps by 6 tiles. Now you can't walk on once the rope is 4 pixels too long. In 9,912 tries all over the maps, it was never more than 12 pixels too long.
- Two more, found by playing on real phones:
  - Pulled up under a ledge, a climber's head jammed against it. In 364 tries with six kinds of ledge, 239 got stuck. Now none do.
  - Letting go of Hold during a swing threw you off your feet, 150 times out of 150. Now it never does.
- Four more, found by playing messily on purpose and by imitating late hands:
  - **The swing beside a cliff only worked with near-perfect timing.** Someone who pushed 50 to 200 ms late never got going at all. Now they have enough speed for a 5-tile launch after about 2 seconds, and someone 100 to 350 ms late after about 4.5. Just holding one direction still doesn't get you there.
  - Under a thin ledge, every swing died against its underside. Now you kick off it.
  - On a single block, standing without Hold, a swinging partner threw you off in 132 of 156 tries. Now no swing moves you, in 1,120 tries on five kinds of ledge.
  - After being pulled up, your jump did nothing while your partner still held. Now the rope runs free.
- Then launches, rings, walls and nets, tried by pretend people who see everything 50 to 170 ms late, press late on top of that, and aim a little off:
  - **Launches.** They managed 41% (good players), 36% (normal) and 12 to 30% (beginners). Jumping at the bottom of the swing never worked, and neither did a quick tap. Now they manage about 86%, 83% and 50%. The crouch, the full jump on a tap and catching the far edge did most of that.
  - The one who should hold often walked off the edge, pressing Hold a moment too late. Now Hold catches it.
  - **Ledges overhead.** At the third jump of Tide Line you could only take off from a strip 4 pixels wide: a ledge hung over the rest, and a bumped head stopped the jump. Now your head slips out around the end of a ledge, and that ground has one more tile under open sky. The narrowest strip in the level is now 17 pixels, and most are 20 to 50. Among 1,060 jumps in seeded levels, 90 have a strip under 20 pixels. It was 245.
  - Jumping at a ring worked 75% of the time with a slightly wrong aim. With the longer reach it's 95%. Walls, swing ropes and nets were already near 100%.
  - After all of these, the pair still finished all 1,500 seeded levels, and a lone survivor finished all 60 tried and both hand-made levels. Two phones in the online room agreed on every step.
- **Trolleys** have tests of their own: they carry two to the pixel, nobody ends up inside rock after 600,000 steps of random buttons, and the two phones in the room agreed on every step of Cargo Hold. People who see everything 0.2 seconds late, and who jump up to a second after each other, have between 1.1 and 5 seconds of each round trip to get on or off.
- Tide Line takes the pair about 85 seconds, The Arch about 42 and Cargo Hold about 62. They never miss, so expect to take much longer. In Tide Line about 1 mid-air slip in 16 kills if nobody reacts, and in the seeded levels about 1 in 40. With `deadly` at 9 tiles it would be about 1 in 6 and 1 in 22, and the test pair would still be safe. In The Arch none do, because the sea is below.
- The same buttons gave the same result, to the last bit, in two different JavaScript engines (V8 and QuickJS), including four runs with a death and a body. It uses only add, subtract, multiply, divide and square root, because browsers can disagree on sine and cosine.

**Not checked:** a real iPhone or Android, the online room, or how it feels in your hands. Good numbers can still feel wrong. Trust your thumbs over this page.
