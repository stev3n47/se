# Sprites

Original pixel art for the climbing game: four climbers, one basalt sea stack, and everything for a first level. Load sizes from the JSON files instead of typing them in.

## Setup

- Draw the game at about **390 x 390** pixels and enlarge by a whole number (3x fills a typical iPhone's width). Turn smoothing off (`pixelArt: true` in Phaser).
- One tile is **24 px**. A climber stands about 50 to 65 px tall, ears included.

## How the 3D effect works

Each climber and prop is a small 3D model. Cut it into flat layers one pixel thick, stack them bottom to top with each layer one pixel higher, and squash each to half height so the tops show.

- **Finished frames (`climbers/`, `props/`)**: the same models drawn from that same angle, with soft shadow, fur and outline added. Use these for almost everything.
- **Raw layers (`stacks/`)**: for things that spin freely. For layer `k`: move up `k` pixels, scale vertically by 0.5, then rotate.

## Climbers

`otter`, `cat`, `fox`, `bunny`: 417 frames each. Load PNG and JSON with `this.load.atlas`.

- Cell 92 x 96. Feet at (46, 76), which is also the frame pivot.
- Frame names: `run_R_0`, `run_L_0`. Left and right are drawn separately so the light stays put. Don't flip them.
- `meta.animations`: speed and looping for every move.
- `meta.ropePointFromFoot`: where the rope ties on, for every frame, measured from the feet. `meta.handPointsFromFoot`: both paws.
- `outfits/`: three more vest colours for each climber, using the same JSON and light map.

| Move | Use it for |
|---|---|
| idle, run, turn | Moving. `turn` goes right to left; play it backward for left to right |
| rise, apex, fall, land | Jumping |
| brace, steady | Hold on the ground: the anchor. `brace` strains under your partner's weight, eyes shut and teeth together. `steady` is ready, with nothing on the rope yet |
| grip, tire, slip | Hold on a wall: calm, then hands getting tired, then slipping |
| hang, swing, joy | On the rope. `swing` is nine poses, far left to far right: pick one from the rope's angle. `joy` is the same nine with a big grin, for a fast one |
| haul | Reeling in a partner: teeth, then puffed cheeks |
| tumble, dread | A long fall, and one that is going to kill |
| ko | The moment a fall kills. Plays once and ends lying down |
| limp, dragged | A body lying still, and sliding on the rope |
| dangle | A body hanging from the rope. Nine poses by rope angle, like `swing` |
| signal, cheer, sit | Countdown wave, summit, rest ledge |
| glad, gasp | Standing close together, and watching your partner fall |
| sad, trudge | Standing beside your partner's body, and dragging it. `trudge` has the same twelve steps as `run` |

## Light maps

Files ending in `_n.png` are normal maps. They let a campfire light only the sides that face it. In Phaser 4, load the pair together, for example `this.load.atlas({ key: 'fox', textureURL: 'fox.png', normalMap: 'fox_n.png', atlasURL: 'fox.json' })`, then use `setLighting(true)` and `this.lights`. Red is right, green is up. If light seems to come from the wrong side vertically, flip green. This was tested in the preview page, not in Phaser.

Lights are optional. Everything looks right without them.

## Ledges

`tiles/ledges_grass.png` and `ledges_bare.png`: 24 x 42 sprites on a 24 px grid, drawn **12 px above** the grid line. The extra height is the ledge top and its grass.

- Row = which neighbours are solid: up 1, right 2, down 4, left 8, added together.
- Column = `(x % 4) + (row counted up from the bottom % 4) * 4`. This stops the rock from visibly repeating.
- Use `rock_inside.png` (same columns) for tiles buried on all sides.
- Draw from the bottom row up. Collision is a plain 24 px box. Climbers stand on its top edge.
- `net.png`: three 32 x 24 pieces (middle, left edge, right edge). Draw each 4 px to the left of its tile.

## Rings

`mooring_ring` can be held by anyone. `ring_one` has one long ribbon and only player one can hold it. `ring_two` has two short ribbons and belongs to player two. Each has four frames, one per vest colour: yellow, red, teal, violet. The ribbon count means nobody has to rely on colour.

## Lands

`lands/wreck`, `lands/town` and `lands/glass` hold the ground, sky and objects for three more places.

- `ground.png` and `inside.png` work exactly like `ledges_grass.png` and `rock_inside.png`: same sizes, same rows, same columns.
- `sky.png`, `clouds.png`, `far.png` and `near.png` repeat sideways. The glasshouse also has `roof.png`, the arches overhead.
- Objects are listed in `lands/lands.json`, with frame size, speed and foot point. Hanging things (`lantern`, `paper_lantern`, `bell`, `washing`, `hanging_pot`) have that point at the top.
- `paper_lantern`, `washing`, `fern` and `tall_flower` hold several versions in one strip, eight frames each.
- Town ground has windows in it. In the 4 x 4 pattern they sit at (1,1), (3,1), (0,3) and (2,3), so you can put a light there.

## Everything else

`sheets.json` gives frame size, count, speed and foot point for each strip.

- Checkpoint: `campfire_out`, then `campfire_lit`. Notes and photos: `bottle_spin`.
- `buttons/`: frame 0 is up, frame 1 is pressed. Switch on touch-down.
- Water: `sea` goes behind the rock, `wave_front` in front of it.
- `background/`: sky, clouds, far and near stacks, each for day and evening. All repeat sideways.

## Changing things

The code that draws all of this is in [`../art-source`](../art-source). Edit it there and rebuild, so the next rebuild doesn't undo your change.

## Tools used

- [Pixel Snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper): reduced the hazy background layers to a small set of colours.
- [sprite-gen](https://github.com/aldegad/sprite-gen): measured the animation (no repeated frames, nothing cut off, in the moves checked).
- [pixelcore](https://github.com/xikhar/pixelcore): shading and motion guidance, and its image checker for a test scene.

None of their art or code is included.
