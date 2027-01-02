# Making a level

Each level is a folder with two files. The game should load them from here, so adding a level never means changing the game's code, unless it uses a part that isn't built yet.

| File | What it holds |
|---|---|
| [`world.json`](world.json) | Every world and level in order, with shape, main part and status |
| [`parts.json`](parts.json) | Every obstacle, its letter, and whether its art and code exist |
| [`distances.json`](distances.json) | How far a level may ask you to jump and swing |
| [`lib/core.mjs`](lib/core.mjs) | The rules: where you can stand, which moves are possible, whether a level can be finished |
| [`lib/physics.mjs`](lib/physics.mjs) | How two climbers and a rope move. [`docs/physics.md`](../docs/physics.md) explains it |
| [`lib/climber.mjs`](lib/climber.mjs) | The test pair: two climbers who play a level by pressing buttons |
| [`lib/lone.mjs`](lib/lone.mjs) | Looks for a way one player can finish while dragging the other's body |
| [`lib/seed.mjs`](lib/seed.mjs) | Turns a word into a world. `makeWorld(word)` gives the plan, `makeLevel(plan, distances)` gives a map |
| `<level>/map.txt` | The map. One letter per tile, and the first line is the top |
| `<level>/level.json` | Land, light, screen names, the main route, props, things that hang, and lift paths. `roof`: inside something up to this height, with a dark wall behind. A trolley counts as two places on the route, one at each end |

## Add a level

1. `node tools/levels.mjs new sunken-bell crossing` makes a blank map of the right size.
2. Add it to `world.json` wherever you like. Folder names have no numbers, so nothing needs renaming.
3. Draw the map in any text editor. In `level.json`, list the main route as `[x, height]` points. Height counts up from the bottom, and you stand on top of the tile below it.
4. `node tools/levels.mjs check sunken-bell` tests it. The pair needs a ring, swing rope, net or chalk mark wherever a jump or a launch won't do.
5. `node tools/levels.mjs alone sunken-bell` looks for a way one player can finish with the body on the rope. It can take a minute.
6. `python3 tools/draw-level.py sunken-bell` draws it with the real art.
7. Play it. A map can pass every check and still not be fun.

## Grow a level instead

`node tools/levels.mjs seed "any words"` shows the world those words make. `node tools/levels.mjs keep "any words" 3 my-level` saves its third level here as files, ready to edit.

The files in `lib` are plain JavaScript with no packages, so the game can import them as they are. Seeds use whole-number maths and the physics use only simple arithmetic, so an iPhone and an Android should get the same world. Making a level usually takes a fraction of a second and now and then several, so do it in a background worker. `preview/seed/page.js` shows how.

## What the check looks for

- Every move on the main route fits the distances, with no ledge to bump your head on
- The test pair gets from the start to the end with the real physics
- Every campfire and bottle can be reached, and no bottle needs a fall that kills
- There is nowhere you can fall into and not get back out
- How often a slip in mid-air would kill one of you, or both
- A missed move costs 20 tiles at most, and a splash 8 moves at most
- No two levels in a row share a shape or a main part, and no level teaches more than two new parts

It knows the rope, ledges, water, rings, swing ropes, walls to cling to, nets, wet kelp, trolleys, planks and lifts. When you build a new part, teach the check, the physics and the test pair about it too. **Two gaps today:** lifts don't move in the physics yet, and planks don't break. The pair never makes a mistake either, so a level they finish can still be too hard for you.

## Letters

| Letter | Meaning | Checked |
|---|---|---|
| `#` `.` | Rock, empty | Yes |
| `~` | Water. Touch it and you restart from the last campfire | Yes |
| `A` `B` | Where the players start | Yes |
| `C` `F` | Campfire, and the final campfire that ends the level | Yes |
| `M` | Message in a bottle | Yes |
| `N` | Net | Yes |
| `L` | Lift | Yes |
| `P` | Crumbling plank | Yes |
| `+` | A chalk mark: a good spot to cling to the rock beside it. Any rock works, but the check only counts marked ones | Yes |
| `O` | Ring | Yes |
| `I` | Swing rope: the letter marks its lower knot. It hangs from the first rock or beam above | Yes |
| `Z` | Beam to hang things from. It blocks nobody | Yes |
| `1` `2` | Your ring | Yes |
| `K` | Something to carry | Not yet |
| `W` | Linked lifts | Not yet |
| `X` | Crate | Not yet |
| `S` | Wet kelp: rock you slide on | Yes |
| `T` | Pull cord | Not yet |
| `V` | Water wheel | Not yet |
| `R` | Turning wheel | Not yet |
| `U` | Steady wind | Not yet |
| `Y` | Stretched sail | Not yet |
| `J` | Washing line | Not yet |
| `H` `=` | A trolley, 3 wide, and the rest of its rail: beside it, or above or below its middle. It starts at the `H` end. Leave three tiles of air above all of it | Yes |
| `D` | Bell | Not yet |
| `Q` | Lily pad | Not yet |
| `E` | Knot post | Not yet |
| `G` | Thirsty plant | Not yet |

The game picks the right rock and grass pieces by itself. See [`../assets/README.md`](../assets/README.md).

The tools need Node 18 or newer. Drawing also needs Python with numpy and Pillow.
