#!/usr/bin/env python3
"""Puts the seed page together: the art, the rules and the page in one file (preview/seed.html)."""
import base64, glob, json, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); A = os.path.join(R, 'assets')
uri = lambda p: 'data:image/png;base64,' + base64.b64encode(open(os.path.join(A, p), 'rb').read()).decode()
sheet = json.load(open(A + '/sheets.json')); sheet.update(json.load(open(A + '/lands/lands.json')))
art = {'fox': 'climbers/fox.png', 'otter': 'climbers/otter.png', 'ground': 'tiles/ledges_grass.png', 'inside': 'tiles/rock_inside.png', 'net': 'tiles/net.png', 'sky': 'background/sky.png', 'clouds': 'background/clouds.png', 'far': 'background/stacks_far.png', 'near': 'background/stacks_near.png', 'sea': 'effects/sea.png', 'wave': 'effects/wave_front.png', 'glass/roof': 'lands/glass/roof.png'}
for k in ('wreck', 'town', 'glass'):
    for n in ('ground', 'inside', 'sky', 'clouds', 'far', 'near'): art[f'{k}/{n}'] = f'lands/{k}/{n}.png'
names = [n for n in sheet if n.startswith('lands/')] + ['props/' + n for n in 'crate barrel rope_coil gull_peck_R gull_peck_L buoy grass_a grass_b sea_pinks mooring_ring ring_one ring_two plank_crumble campfire_lit bottle_spin'.split()]
art.update({n: n + '.png' for n in names})
fox = json.load(open(A + '/climbers/fox.json')); anim = dict(at={k: [v['frame']['x'], v['frame']['y']] for k, v in fox['frames'].items()}, rope=fox['meta']['ropePointFromFoot'])
code = ''.join(re.sub(r'^export ', '', re.sub(r"^import .*\n", '', open(f'{R}/levels/lib/{n}.mjs').read(), flags=re.M), flags=re.M) + '\n' for n in ('core', 'seed'))
page = open(os.path.dirname(os.path.abspath(__file__)) + '/template.html').read(); small = lambda o: json.dumps(o, separators=(',', ':'))
for k, v in (('/*CODE*/', code), ('/*ART*/', small({k: uri(p) for k, p in art.items()})), ('/*SHEET*/', small({n: sheet[n] for n in names})), ('/*ANIM*/', small(anim)), ('/*DIST*/', small(json.load(open(R + '/levels/distances.json'))))): page = page.replace(k, v, 1)
open(R + '/preview/seed.html', 'w').write(page); print('preview/seed.html', round(len(page) / 1e6, 2), 'MB', len(art), 'images')
