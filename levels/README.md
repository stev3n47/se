# Making a level

Each level is a folder with two files. The game should load them from here, so adding a level never means changing the game's code, unless it uses a part that isn't built yet.

| File | What it holds |
|---|---|
| [`world.json`](world.json) | Every world and level in order, with shape, main part and status |
| [`parts.json`](parts.json) | Every obstacle, its letter, and whether its art and code exist |
| [`distances.json`](distances.json) | How far you two can really jump and swing |
| `<level>/map.txt` | The map. One letter per tile, and the first line is the top |
| `<level>/level.json` | Sky, screen names, the main route, props, and lift paths |

## Add a level

1. `node tools/levels.mjs new sunken-bell crossing` makes a blank map of the right size.
2. Add it to `world.json` wherever you like. Folder names have no numbers, so nothing needs renaming.
3. Draw the map in any text editor. In `level.json`, list the main route as `[x, height]` points. Height counts up from the bottom, and you stand on top of the tile below it.
4. `node tools/levels.mjs check sunken-bell` tests it.
5. `python3 tools/draw-level.py sunken-bell` draws it with the real art.
6. Play it. A map can pass every check and still not be fun.

## What the check looks for

- Every move on the main route fits your measured distances, with no ledge to bump your head on
- Every campfire and bottle can be reached
- There is nowhere you can fall into and not get back out
- A missed move costs 20 tiles at most, and a splash 8 moves at most
- No two levels in a row share a shape or a main part, and no level teaches more than two new parts

It knows the rope, ledges, water, rings, nets, planks and lifts. When you build a new part, teach the check about it too. It doesn't know about timing or moving parts, and its distances are guesses until you fill in `distances.json`.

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
| `O` | Ring | Yes |
| `1` `2` | Your ring | Yes |
| `K` | Something to carry | Not yet |
| `W` | Linked lifts | Not yet |
| `X` | Crate | Not yet |
| `S` | Kelp | Not yet |
| `T` | Pull cord | Not yet |
| `V` | Water wheel | Not yet |
| `R` | Turning wheel | Not yet |
| `U` | Steady wind | Not yet |
| `Y` | Stretched sail | Not yet |
| `J` | Washing line | Not yet |
| `H` | Moving cart | Not yet |
| `D` | Bell | Not yet |
| `Q` | Lily pad | Not yet |
| `E` | Knot post | Not yet |
| `G` | Thirsty plant | Not yet |

The game picks the right rock and grass pieces by itself. See [`../assets/README.md`](../assets/README.md).

The tools need Node 18 or newer. Drawing also needs Python with numpy and Pillow.
