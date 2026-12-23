# Art source

These scripts draw everything in [`../assets`](../assets). Each climber and prop is a small 3D model made of rounded shapes, drawn from above and in front at pixel size.

| File | What to change there |
|---|---|
| `cast2.py` | Climbers: bodies, faces, gear, colours |
| `moves2.py` | Poses and timing for the sixteen moves |
| `props2.py`, `fx2.py` | Props and the campfire flame |
| `world2.py` | Rock and grass tiles |
| `lands2.py` | Ground for the wreck, harbour town and glasshouse |
| `scenes2.py`, `props3.py` | Skies, distance and objects for those three |
| `bg2.py` | Sky, clouds, sea, effects, touch buttons |
| `paint2.py`, `core.py`, `march.c` | The renderer: light, fur, outlines |

## Rebuild

Needs Python with numpy, opencv-python and Pillow, plus gcc. It writes temporary files to `/tmp`, so use macOS, Linux or WSL.

    cd art-source
    gcc -O3 -march=native -ffast-math -shared -fPIC march.c -o march.so -lm
    python3 export2.py            # replaces the images in ../assets, about 2 minutes
    python3 preview/build.py      # updates ../preview/index.html
    python3 ../preview/seed/build.py   # updates ../preview/seed.html

`export2.py` also runs two outside tools. Install them, then point to them if they aren't on your PATH:

- `PIXEL_SNAPPER`: [Pixel Snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper), which limits the colours in the hazy background.
- `SPRITE_GEN`: [sprite-gen](https://github.com/aldegad/sprite-gen), which makes the outfit colours.

## Adding small extras with sprite-gen

`sprite-gen pixel-draw` has Claude draw new pixel art on the grid itself. It runs on your Claude subscription when Claude Code is signed in on the same computer. It is made for 8 to 48 px, so it suits icons, items and small props. The climbers are larger than that.
