# The world: seven levels, 56 screens

The whole game is one sea stack, climbed from the beach to the lighthouse. It has seven levels, and each level is its own tall map.

| Level | Where | New idea | Size in tiles |
|---|---|---|---|
| 1. Tide Line | Beach and lower rocks, morning | The rope: anchor, swing, reel in | 24 x 128 |
| 2. The Nets | Old fishing post on the cliff | Gripping walls, riding lifts | 24 x 128 |
| 3. Gull Ledges | Loose planks and iron rings | Things that break, anchoring in mid-air | 24 x 128 |
| 4. The Arch | A huge open arch, midday | Big swings and double launches | 32 x 128 |
| 5. The Hollow | A dark cave inside the rock | Carrying the light | 32 x 160 |
| 6. The Windlass | Old lift machinery, evening | Linked lifts: you go down, they go up | 24 x 128 |
| 7. The Light | The last cliff and the lighthouse, night | Nothing new. Everything together | 24 x 96 |

You see about 16 x 16 tiles at once. A "screen" below means 16 tiles of height. The maps are wider than the view, so the camera also moves sideways.

**Build one level at a time.** Level 1 with an ending is already a complete game. Add the next level only when you both want more.

## Rules every level follows

These are design choices to test, not facts.

1. **One new idea per level.** Show it somewhere safe, use it, combine it, then test it.
2. **Campfires are frequent.** A campfire saves for both of you. Level 1 has six. Later levels have one every two or three screens.
3. **A miss costs about one screen at most.** Put a wide ledge under every swing.
4. **You never lose a whole level.** Lighting the last campfire closes the level below you.
5. **Nobody waits.** Lifts come when you stand beside them. No wind gusts and no timers.
6. **Hanging from an anchored partner refills your grip,** so the rope is always a way to rest.
7. **Three bottles per level,** slightly off the route: 21 in all. They hold notes and photos, and they never block progress.
8. **Swings go left as often as right.**

## Distances to measure first

The rope test decides these. Measure what you two land 8 times out of 10, not your best try.

| Distance | Guess used in the draft | Yours |
|---|---|---|
| Jump up | 3 tiles | |
| Running jump across | 3 tiles | |
| Rope length | 4 tiles | |
| Safe swing across | 9 tiles | |
| Swing up to a higher ledge | 3 tiles | |

How much of your safe swing each level asks for:

| Level | Longest gap | 9-tile example |
|---|---|---|
| 1 | 80% | 7 tiles |
| 2, 3, 5 | 90% | 8 tiles |
| 4, 6 | 100% | 9 tiles |
| 7, one swing only | 110% | 10 tiles |

---

## Level 1: Tide Line

**You learn:** the rope is a tool, not a leash. **Needs:** no new art.

This one is drawn as a real map in [`levels/level-1-draft.txt`](../levels/level-1-draft.txt). It has 46 moves on the main route, and 6 of them are swings. A script checked that every jump and swing fits the guessed distances. It can't tell you if they're fun.

| Screen | What you do together | Longest fall |
|---|---|---|
| 1. The beach | Walk, jump, climb easy steps. The first bottle is up to the left | 8 tiles |
| 2. Short rope | Ledges far enough apart that one of you has to stop and wait. Campfire at the top | 16 |
| 3. First swing | One anchors, the other swings across 6 tiles to a ledge at the same height | 15 |
| 4. The gap | Swing left and land 2 tiles higher. Campfire at the top | 13 |
| 5. Pull me up | Swing to a ledge 3 tiles higher, then reel in the partner left behind. Campfire at the top | 17 |
| 6. There and back | One swing left, a short climb, one swing right. The second bottle is off to the side | 14 |
| 7. The long one | Campfire first, then the biggest swing so far: 7 tiles | 9 |
| 8. First light | Easy jumps, the last bottle, and a wide ledge with the final campfire | 16 |

The fall column is for missed moves on the main route. Half of them cost 8 tiles or less, which is half a screen.

![Level 1 from the beach to the top. White dots are jumps and yellow dots are swings](level-1.png)

---

## Level 2: The Nets

**You learn:** Hold works on walls too, but not forever. **Needs:** nets and lifts, both already drawn.

| Screen | What you do together |
|---|---|
| 1. First net | A short net over a wide ledge. Grip, jump, grip again |
| 2. Take turns | A net longer than one grip lasts. One anchors while the other hangs and rests, then you swap |
| 3. Net to net | Two walls face each other. Cross between them without pulling your partner off |
| 4. Ride up | The first lift. Ride it together and step off at the top. Campfire |
| 5. One at a time | A lift only big enough for one. The rider goes up, anchors, and reels in the other |
| 6. Living anchor | One grips a net and becomes the anchor. The other must swing before the grip runs out |
| 7. Passing nets | Hop from a moving lift to a net, then to the next lift. Campfire |
| 8. The drying racks | Nets, a lift and one long swing in a row. Last campfire |

## Level 3: Gull Ledges

**You learn:** to commit, and to anchor anywhere. **Needs:** crumbling planks, iron rings and gulls, all already drawn.

A **plank** breaks a moment after you step on it and returns when you both leave. A **ring** can be held in mid-air for as long as you like.

| Screen | What you do together |
|---|---|
| 1. Don't stop | Three planks above a wide ledge. Keep moving |
| 2. Broken behind you | The plank breaks after the first person, so the second has to swing |
| 3. First ring | Jump to a ring and hold it. Your partner swings from you |
| 4. Ring to ring | One holds, the other swings to the next ring and holds. Repeat. Campfire |
| 5. The bridge | A long plank bridge. The first one across anchors in case it goes |
| 6. Follow the gull | A gull hops along a side path to a hidden bottle. Gulls never hurt you |
| 7. Falling stairs | A staircase of planks with one ring halfway as a rest. Campfire |
| 8. The roost | Planks up, rings across, one swing to finish. Last campfire |

## Level 4: The Arch

**You learn:** to fly. This is the showpiece level: wide, open and fast. **Needs:** no new art.

Nothing new to hold or avoid. The rope moves just get bigger, with the arch itself as a huge ledge underneath.

| Screen | What you do together |
|---|---|
| 1. Under the arch | Rings along the underside. An easy crossing to warm up |
| 2. Pump it | One swing isn't enough. Go back and forth to build speed |
| 3. Let go | The anchor lets go at the right moment, and you both fly |
| 4. The long crossing | Three rings and two launches across the full width. Campfire |
| 5. Leapfrog | Swap who anchors in mid-air, twice, without touching a ledge |
| 6. Catch me | Step off together. One grabs a ring on the way down, and the fall becomes the swing |
| 7. High side | Launch upward instead of across, three times. Campfire |
| 8. Top of the arch | One long run using all of it. The biggest view in the game. Last campfire |

## Level 5: The Hollow

**You learn:** to trust each other's eyes. **Needs:** cave wall, a lantern, glowing moss. The light maps are ready.

One of you carries a lantern. It lights a circle around you. The carrier can jump and move but can't hold. Touch to pass it over. Ledges always show a faint edge, so nothing you need is ever invisible.

| Screen | What you do together |
|---|---|
| 1. Into the dark | Daylight fades behind you. Pick up the lantern |
| 2. Carry the light | One lights the way, the other anchors |
| 3. Pass it | Each side of a gap needs a different person to hold. Swap |
| 4. The big room | A campfire lights a whole cavern and shows three ways up. All of them work |
| 5. Glow moss | Moss lights up where you step and marks a safe path back |
| 6. Down first | The only way up starts by lowering your partner down |
| 7. Still water | Swings above a pool. A miss is a splash, not a fall. Campfire |
| 8. The chimney | A narrow shaft with grips on both walls. Climb it side by side |
| 9. Lantern swing | The one swinging is the one with the light, so the anchor calls the timing |
| 10. Daylight | The roof opens. Last campfire |

## Level 6: The Windlass

**You learn:** your weight helps your partner. **Needs:** a pulley wheel and lift cables. The evening sky is ready.

Two lifts hang from one pulley. When one goes down, the other goes up.

| Screen | What you do together |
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
| 6. The lamp | Both press Hold to light it. Falls, rescues, and your own message |

---

## What to build for each level

| Level | New code | New art |
|---|---|---|
| 1 | Map loader, campfires, bottles, reel in, falls | None |
| 2 | Net grip with a limit, lifts that come to you | None |
| 3 | Planks, rings, gull path | None |
| 4 | Sideways camera on wide maps | None |
| 5 | Lantern, darkness, passing an item | Cave wall, lantern, moss |
| 6 | Linked lifts, pushable crate | Pulley, cables |
| 7 | Ending scene | Night sky, stairs, lamp room |

None of these need the rope to bend around corners. If a screen seems to need it, change the screen.

## Map format

A level is a text file. Each character is one tile, and the first line is the top. If Phase 1 already uses different letters, keep those and change the draft to match.

| Letter | Meaning |
|---|---|
| `#` `.` | Rock, empty |
| `A` `B` | Where the players start |
| `C` `M` | Campfire, message in a bottle |
| `N` | Net on the wall |
| `O` `P` | Ring, crumbling plank |
| `L` | Lift. Its path goes in a small settings file beside the map |

The game picks the right rock and grass pieces by itself. See [`assets/README.md`](../assets/README.md).

## Finishing a level

A level is done when:

- an automatic check says every jump and swing is within your measured distances
- you both reach the top
- there is no screen where you wanted to quit twice
- it still works with one of you on mobile data

Then play it again a day later before starting the next one.
