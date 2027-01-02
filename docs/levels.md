# World 1: The Sea Stack

Seven levels and 56 screens, from the beach to the lighthouse. Later worlds are in [`more-worlds.md`](more-worlds.md). How to make a level is in [`../levels/README.md`](../levels/README.md).

| Level | Shape | Main idea | Size in tiles |
|---|---|---|---|
| 1. Tide Line | **Climb** | The rope: anchor, swing, cling, pull in | 24 x 128 |
| 2. The Nets | **Open:** three jobs in any order | Gripping walls, riding lifts | 48 x 64 |
| 3. Gull Ledges | **Climb** | Things that break, holding on in mid-air | 24 x 128 |
| 4. The Arch | **Crossing:** sideways over open water | Rings that belong to one of you | 128 x 32 |
| 5. The Hollow | **Dive:** down first, then up another way | Carrying the light | 48 x 80 |
| 6. The Windlass | **Rooms:** eight one-screen machines | Linked lifts: you go down, they go up | 24 x 128 |
| 7. The Light | **Climb** | Everything together, then the ending | 24 x 96 |

You see about 16 x 16 tiles at once, so a "screen" is a 16-tile square.

**Build one level at a time.** Level 1 with an ending is already a complete game.

## Rules every level follows

These are design choices to test, not facts.

1. **At most two new parts per level.** Show each somewhere safe, use it, combine it, then test it.
2. **No two levels in a row share a shape or a main part.** The level checker enforces this.
3. **Campfires are frequent.** A campfire saves for both of you. There is one every one to three screens.
4. **A miss costs about one screen at most.** Over rock you land on a lower ledge. Over water you splash and restart from the last campfire. **A fall of more than 11 tiles kills.** If only one of you dies, the other has to drag the body on ([how](physics.md#falling-too-far)). `check` says how often a slip would kill, so keep it rare early on.
5. **You never lose a whole level.** Lighting the last campfire closes the level below you.
6. **Nobody waits.** Lifts come when you stand beside them. No gusts, and no timers on the main route.
7. **Hanging from an anchored partner rests your hands,** so the rope is always a way to get your grip back.
8. **Three bottles per level:** one near the route, one off to the side, and, from Level 4 on, one you can only find by falling. That fall has to be 11 tiles or less.
9. **One player can finish alone with the body.** `node tools/levels.mjs alone <level>` looks for a way.

## Distances

These come from the game's own [physics](physics.md), with a little room to spare. They are in [`../levels/distances.json`](../levels/distances.json), and every map is checked against them.

| Distance | In use |
|---|---|
| Jump up | 4 tiles, if you both jump |
| Running jump across | 3 tiles |
| Rope length | 4 tiles |
| Launch from a ledge | 5 tiles, or 7 from a tiny foothold |
| Jump to a ring | 4 tiles |
| From one ring to the next | 4 tiles, and the next one hangs 1 to 3 lower |
| Jump to a swing rope | 4 tiles |
| Leap from a swing rope to a ledge | 5 tiles |
| Up a wall, both clinging | 6 tiles |

**Every swing has something to hang from:** a ring, a swing rope, a net, or a partner who is standing and holding. When you've played for a while, lower these numbers if a level asks too much of you.

---

## Level 1: Tide Line

**You learn:** the rope is a tool, not a leash. **Needs:** no new art. Beams are drawn in code. **Map:** [`levels/tide-line`](../levels/tide-line)

52 moves on the main route, 10 of them on rings. The test pair climbs it in about 85 seconds without a mistake.

| Screen | What you do together | Longest fall |
|---|---|---|
| 1. The beach | Walk, jump, climb easy steps. The first bottle is up to the left | 8 tiles |
| 2. Short rope | Ledges far enough apart that one of you has to stop and wait. Campfire at the top | 16 |
| 3. First swing | Your first launch. One holds at the edge, the other hangs and builds up a swing, and you let go together | 15 |
| 4. The gap | Your first ring. One hangs from it, the other swings underneath and up to a higher ledge. Campfire at the top | 13 |
| 5. Pull me up | A wall taller than your rope. You both cling to it, one goes over the top, then pulls the other one up. Campfire at the top | 17 |
| 6. There and back | One ring left, a short climb, one ring right. The second bottle is off to the side | 14 |
| 7. The long one | Campfire first, then the longest ring swing so far | 9 |
| 8. First light | Easy jumps, the last bottle, and a wide ledge with the final campfire | 14 |

![Level 1 from the beach to the top. The dots are where the test pair really went: gold is player one, blue is player two](tide-line.png)

---

## Level 2: The Nets

**You learn:** nets give you a fresh grip every time, so you can climb them. Bare rock doesn't. **Needs:** nets and lifts, both already drawn.

An old fishing post around one big yard. The main lift is missing three weights. Find them in any order.

| Screen | What you do together |
|---|---|
| 1. First net | A short net over a wide ledge. Grip, jump, grip again |
| 2. The yard | The big lift, three empty hooks, and three ways to go. Campfire. You come back here each time |
| 3. Weight one: take turns | A net longer than one grip lasts. One anchors while the other hangs and rests, then you swap |
| 4. Weight two: net to net | Two walls face each other. Cross between them without pulling your partner off |
| 5. Weight three: one at a time | A lift only big enough for one. The rider goes up, anchors, and reels in the other |
| 6. Weight three: living anchor | One grips a net and becomes the anchor. The other must swing before the grip runs out |
| 7. The big lift | Ride it together, hopping to passing nets to clear the way. Campfire |
| 8. The drying racks | Nets, a lift and one long swing in a row. Last campfire |

## Level 3: Gull Ledges

**You learn:** to commit, and to anchor anywhere. **Needs:** crumbling planks, swing ropes and gulls. Planks and gulls are drawn, and swing ropes are drawn in code.

A **plank** breaks a moment after you step on it and returns when you both leave. A **swing rope** hangs from a beam, and you both ride it.

| Screen | What you do together |
|---|---|
| 1. Don't stop | Three planks above a wide ledge. Keep moving |
| 2. Broken behind you | The plank breaks after the first person, so the second has to be pulled up |
| 3. First swing rope | Jump on, let your partner jump on, push together, and leap |
| 4. Ring to ring | One holds, the other swings to the next ring and holds. Repeat. Campfire |
| 5. The bridge | A long plank bridge. The first one across anchors in case it goes |
| 6. Follow the gull | A gull hops along a side path to a hidden bottle. Gulls never hurt you |
| 7. Falling stairs | A staircase of planks with one ring halfway as a rest. Campfire |
| 8. The roost | Planks up, rings across, one swing rope to finish. Last campfire |

## Level 4: The Arch

**You learn:** to take turns leading. **Needs:** no new art. **Map:** [`levels/the-arch`](../levels/the-arch)

The far half of the arch fell into the sea long ago, and its stumps are your stepping stones. Some rings have a ribbon. One long ribbon means only player one can hold it. Two short ribbons mean only player two can. The ribbons take each player's vest colour.

23 moves: 13 on rings, 3 swing ropes, a wall and a launch. A splash costs 5 moves at most. The test pair crosses it in about 42 seconds.

| Screen | What you do together |
|---|---|
| 1. Look up | The rock hangs over you. One easy jump. A bottle waits behind the start |
| 2. Yours, mine | One ring each, with a wide ledge underneath to practise on. Campfire |
| 3. Pump it | A swing rope. Push it back and forth together to build speed, then leap. The bottle below is found by falling, and a net brings you back |
| 4. Let go | Two rings over open water. One holds, the other swings, then you swap. Campfire on the other side |
| 5. The long crossing | Two rings, player two first, to a foothold just big enough for both of you. Swing all the way round it, then launch. A low path leads to a bottle. Campfire |
| 6. Ring or swing | Thin stumps with a ring in each gap. Hold it, or swing past |
| 7. High side | Out from under the arch. A swing rope, a campfire, then a wall you climb together |
| 8. The far stump | The highest swing rope, with the whole sea below. Last campfire |

![Level 4 in four rows, read like a comic. The dots are where the test pair really went](the-arch.png)

## Level 5: The Hollow

**You learn:** to trust each other's eyes. **Needs:** cave wall, a lantern, glowing moss. The light maps are ready.

You start at the top of a cave and go down one side, across the bottom, and up the other. One of you carries a lantern, which lights a circle around you. The carrier can jump but can't hold. Touch to pass it over. Ledges always show a faint edge, so nothing you need is ever invisible.

| Screen | What you do together |
|---|---|
| 1. Into the dark | Daylight fades above you. Pick up the lantern |
| 2. Lower me | One anchors and lets the other down on the rope |
| 3. Carry the light | One lights the way, the other anchors. Campfire |
| 4. Pass it | Each side of a gap needs a different person to hold. Swap |
| 5. Still water | The bottom. Swings above a pool, and the old lamp glass for the lighthouse. Campfire |
| 6. The big room | A campfire lights a whole cavern and shows three ways up. All of them work |
| 7. Glow moss | Moss lights up where you step and marks a safe path back |
| 8. The chimney | A narrow shaft with nets on both walls. Climb it side by side. Campfire |
| 9. Lantern swing | The one swinging is the one with the light, so the anchor calls the timing |
| 10. Daylight | The roof opens. Last campfire |

## Level 6: The Windlass

**You learn:** your weight helps your partner. **Needs:** a pulley wheel and lift cables. The evening sky is ready.

Eight one-screen machines. Each door stays open once you solve it, so a fall never undoes a room.

| Room | What you do together |
|---|---|
| 1. Seesaw | Stand on one lift each and see what happens |
| 2. Hold it there | One anchors to a ledge to stop the lift. The other climbs off |
| 3. Down to go up | Ride down to raise your partner. They anchor and reel you in |
| 4. The crate | Push a crate onto a lift so it does the work. Campfire |
| 5. Double seesaw | Two pairs of lifts. Cross from one pair to the other |
| 6. Moving anchor | Swing from a partner who is standing on a moving lift |
| 7. All the weight | Crate, lifts and one long swing. Campfire |
| 8. The wheelhouse | The largest machine, taken slowly. Last campfire |

## Level 7: The Light

**You learn:** nothing new. This is the finish. **Needs:** a night sky and the inside of the lighthouse. The lighthouse itself is ready.

| Screen | What you do together |
|---|---|
| 1. Last nets | Level 2, faster |
| 2. Last rings | Levels 3 and 4 in one climb. Campfire |
| 3. The long swing | The hardest swing in the game, once, with a campfire right before it |
| 4. Together | One double launch onto the lighthouse rock |
| 5. The stairs | No danger. Walk up past every bottle you found |
| 6. The lamp | Put the glass back and both press Hold to light it. Falls, rescues, and your own message |

---

## What to build for each level

| Level | New code | New art |
|---|---|---|
| 1 | Map loader, campfires, bottles, pulling in, clinging, falls | None |
| 2 | Net grip with a limit, lifts that come to you, returning to the yard | None |
| 3 | Planks, rings, gull path | None |
| 4 | Sideways camera, rings with an owner, splash and restart | None |
| 5 | Carrying and passing, darkness | Cave wall, lantern, moss |
| 6 | Linked lifts, pushable crate, doors | Pulley, cables, door |
| 7 | Ending scene | Night sky, stairs, lamp room |

The rope passes behind rock, so nobody gets tangled. Leave open air where someone has to swing: about 5 tiles below and beside whoever is holding.

## Finishing a level

A level is done when:

- `node tools/levels.mjs check` says ok, and the test pair gets to the end
- you both reach the end
- there is no screen where you wanted to quit twice
- it still works with one of you on mobile data

Then play it again a day later before starting the next one.

---

## The Wreck: Cargo Hold

**You learn:** to get two people on and off something that won't wait. **Needs:** no new art. Trolleys and kelp are drawn in code. **Map:** [`levels/cargo-hold`](../levels/cargo-hold)

It belongs to the second world, but it's ready to play now. The start is deep inside the ship, and the end is out on deck in the morning light. 25 moves: 14 jumps, 6 trolley rides, a wall, a ring and a launch. The test pair climbs it in about 62 seconds. Letting go in mid-air never killed anyone when we tried it all along their way, and each climber can also finish alone with the body.

| Part | What you do together |
|---|---|
| All aboard | Walk onto the first trolley from solid ground. Below it is a floor and a step back up. Kelp on the far side, where sliding costs nothing |
| Up we go | A trolley that goes up. Campfire at the top |
| Change here | Two trolleys meet in the middle and part again. Step across while they stand side by side. A bottle on the floor below. Campfire |
| The slippery corner | Kelp on the first step: the one on top has to hold, or you both slide off. Then a wall you climb together. Campfire |
| The long haul | The longest ride. The one who hangs below can pick up the bottle |
| Fresh air | Up once more, and out. A bottle to the side, a campfire, a ring from a slippery edge, and a launch to the last campfire |

![Cargo Hold. The dots are where the test pair really went](cargo-hold.png)
