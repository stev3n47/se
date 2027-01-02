#!/usr/bin/env python3
"""Puts the seed page together: the art, the rules and the page in one file (preview/seed.html)."""
import base64, glob, hashlib, json, os, re, shutil, subprocess, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); A = os.path.join(R, 'assets')
uri = lambda p: 'data:image/png;base64,' + base64.b64encode(open(os.path.join(A, p), 'rb').read()).decode()
sheet = json.load(open(A + '/sheets.json')); sheet.update(json.load(open(A + '/lands/lands.json')))
art = {'fox': 'climbers/fox.png', 'otter': 'climbers/otter.png', 'ground': 'tiles/ledges_grass.png', 'inside': 'tiles/rock_inside.png', 'net': 'tiles/net.png', 'sky': 'background/sky.png', 'clouds': 'background/clouds.png', 'far': 'background/stacks_far.png', 'near': 'background/stacks_near.png', 'sea': 'effects/sea.png', 'wave': 'effects/wave_front.png', 'glass/roof': 'lands/glass/roof.png'}
for k in ('wreck', 'town', 'glass'):
    for n in ('ground', 'inside', 'sky', 'clouds', 'far', 'near'): art[f'{k}/{n}'] = f'lands/{k}/{n}.png'
names = [n for n in sheet if n.startswith('lands/')] + ['props/' + n for n in 'crate barrel rope_coil gull_peck_R gull_peck_L buoy grass_a grass_b sea_pinks mooring_ring ring_one ring_two plank_crumble campfire_lit campfire_out gull_fly_R gull_fly_L bottle_spin lighthouse starfish'.split()]
art.update({n: n + '.png' for n in names})
fox = json.load(open(A + '/climbers/fox.json')); anim = dict(at={k: [v['frame']['x'], v['frame']['y']] for k, v in fox['frames'].items()}, rope=fox['meta']['ropePointFromFoot'], hand=fox['meta']['handPointsFromFoot'])
def wrap(n, where='levels/lib'):  # each file of the game keeps its own names
    t = open(f'{R}/{where}/{n}.mjs').read(); out = re.findall(r'^export (?:const|function|class) (\w+)', t, flags=re.M)
    t = re.sub(r"^import \{(.*?)\} from '(\./|\.\./levels/lib/)(\w+)\.mjs'.*$", lambda m: 'const {' + m[1].replace(' as ', ': ') + '} = ' + ('LIB.' if m[2] != './' else '') + m[3], t, flags=re.M)
    return f'const {n} = (() => {{\n' + re.sub(r'^export ', '', t, flags=re.M) + f'\nreturn {{ {", ".join(out)} }}\n}})()\n'
# in this order: each file uses the ones before it
code = 'function library() {\n' + ''.join(wrap(n) for n in ('physics', 'core', 'climber', 'seed', 'lone')) + 'return { core, physics, climber, seed, lone }\n}\nconst LIB = library(), { makeWorld, tidyWord, dice } = LIB.seed\n'
page = open(os.path.dirname(os.path.abspath(__file__)) + '/template.html').read(); small = lambda o: json.dumps(o, separators=(',', ':'))
here = os.path.dirname(os.path.abspath(__file__)); join = lambda ns: ''.join(open(f'{here}/{n}.js').read() + '\n' for n in ns)
def fill(page, *pairs):
    for k, v in pairs: assert k in page, k; page = page.replace(k, v, 1)
    return page
rest = (('/*SHEET*/', small({n: sheet[n] for n in names})), ('/*ANIM*/', small(anim)), ('/*DIST*/', small(json.load(open(R + '/levels/distances.json')))))
page = fill(page, ('/*CODE*/', code), ('/*PARTS*/', join(('base', 'climb', 'bake', 'sound', 'life', 'draw', 'page'))), ('/*ART*/', small({k: uri(p) for k, p in art.items()})), *rest)
open(R + '/preview/seed.html', 'w').write(page); print('preview/seed.html', round(len(page) / 1e6, 2), 'MB', len(art), 'images')

# the game: the same drawing, with your own buttons instead of a recording (game.html)
def module(path, name):  # a file from play/, as it is, with its own names kept inside
    t = open(f'{R}/{path}').read()
    return f'const {name} = (() => {{\n' + re.sub(r'^export ', '', t, flags=re.M) + f'\nreturn {name}\n}})()\n'
maps = [dict(id=i, name=n, rows=open(f'{R}/levels/{i}/map.txt').read().replace('\r', '').strip('\n').split('\n'), set=json.load(open(f'{R}/levels/{i}/level.json')), shape=k) for i, n, k in (('rope-toy', 'Practice', 'climb'), ('tide-line', 'Tide Line', 'climb'), ('the-arch', 'The Arch', 'crossing'), ('cargo-hold', 'Cargo Hold', 'switchback'))]
pads = {k: uri(f'buttons/{k}.png') for k in ('left', 'right', 'pull', 'hold', 'jump', 'pause', 'signal')}
game = fill(open(here + '/game.template.html').read(), ('/*CODE*/', code + module('play/input.mjs', 'Input') + 'const LIB2 = (() => {\n' + wrap('match', 'online') + wrap('link', 'online') + wrap('voice', 'online') + 'return { match, link, voice }\n})()\n'), ('/*PARTS*/', join(('base', 'climb', 'bake', 'sound', 'life', 'draw', 'report', 'camp', 'speak', 'game'))), ('/*ART*/', small({k: uri(p) for k, p in {**art, 'board': 'props/lift_48.png', 'robin': 'climbers/robin.png', 'kit': 'climbers/kit.png'}.items()})), ('/*MAPS*/', small(maps)), ('/*PADS*/', small(pads)), *rest)
version = hashlib.sha1(game.encode()).hexdigest()[:8]; game = fill(game, ('/*VERSION*/', version))  # the page knows its own number, and asks the site now and then whether that is still the newest one
if shutil.which('node'): # a slip of the pen would leave a page that never starts, so that one isn't written at all
    bad = subprocess.run(['node', '--check', '-'], input=max(re.findall(r'<script>(.*?)</script>', game, re.S), key=len), text=True, capture_output=True)
    if bad.returncode: sys.exit('game.html was NOT written. The code has a mistake:\n' + '\n'.join(l[:300] for l in bad.stderr.split('\n')[:6]))
open(R + '/online/site/version.txt', 'w').write(version + '\n')
open(R + '/game.html', 'w').write(game); print('game.html', round(len(game) / 1e6, 2), 'MB')
