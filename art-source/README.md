# Art source

These scripts draw everything in [`../assets`](../assets). Each climber and prop is a small 3D model made of rounded shapes, drawn from above and in front at pixel size.

| File | What to change there |
|---|---|
| `cast2.py` | Climbers: bodies, gear, colours, and where a face goes |
| `people.py` | People who climb, on the same skeleton: skin, hair, clothes, glasses, beard. Two made-up ones are in the list, `robin` and `kit`. One line makes a new person |
| `moves2.py` | Poses, faces and timing for every move. The hug is drawn with both climbers at once, and then cut in two, so the arms really go around the other |
| `props2.py`, `fx2.py` | Props and the campfire flame |
| `world2.py` | Rock and grass tiles |
| `lands2.py` | Ground for the wreck, harbour town and glasshouse |
| `scenes2.py`, `props3.py` | Skies, distance and objects for those three |
| `bg2.py` | Sky, clouds, sea, effects, touch buttons |
| `paint2.py`, `core.py`, `march.c` | The renderer: light, fur, outlines. `paint2.py` also has the eyes, brows, mouths, sweat and tears, drawn pixel by pixel |

## Rebuild

Needs Python with numpy, opencv-python and Pillow, plus gcc. It writes temporary files to `/tmp`, so use macOS, Linux or WSL.

    cd art-source
    gcc -O3 -march=native -ffast-math -shared -fPIC march.c -o march.so -lm
    python3 export2.py            # replaces the images in ../assets, a few minutes
    python3 export2.py climbers   # or only the climbers and their outfits
    python3 export2.py people     # or only the people, a minute and a half. Add a name for just one
    python3 people.py             # a quick look at the people, in /tmp/people.png
    python3 preview/build.py      # updates ../preview/index.html
    python3 ../preview/seed/build.py   # updates ../preview/seed.html

`export2.py` also runs one outside tool, but not for the climbers. Install it, then point to it if it isn't on your PATH:

- `PIXEL_SNAPPER`: [Pixel Snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper), which limits the colours in the hazy background.

## Put a new person in the game

1. Add a line to `PEOPLE` in `people.py`. `python3 people.py` shows it in a few seconds.
2. `python3 export2.py people <name>` draws every move.
3. Add the name to `CLIMBERS` in [`../online/match.mjs`](../online/match.mjs), the picture to the game's list in [`../preview/seed/build.py`](../preview/seed/build.py), and the box around the head to `HEAD` in [`../preview/seed/game.js`](../preview/seed/game.js).
4. `python3 ../preview/seed/build.py`.

Everything in this repo is public, and so is every picture in the game.

## Adding small extras with sprite-gen

[`sprite-gen pixel-draw`](https://github.com/aldegad/sprite-gen) has Claude draw new pixel art on the grid itself. It runs on your Claude subscription when Claude Code is signed in on the same computer. It is made for 8 to 48 px, so it suits icons, items and small props. The climbers are larger than that.
