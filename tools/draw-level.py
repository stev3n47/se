#!/usr/bin/env python3
"""Draws a level with the real art, so you can look at a map without playing it.

    python3 tools/draw-level.py tide-line            writes docs/tide-line.png
    python3 tools/draw-level.py the-arch --row 2     wide levels: two screens per row, read like a comic

The dots are the real path of the test pair, played through the game's physics: gold is player one, blue is player two.
Needs Python with numpy and Pillow, plus Node for the route."""
import argparse, json, os, random, subprocess
from math import hypot, sin
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'assets')
T, TH = 24, 42
INK = (26, 20, 36)

ap = argparse.ArgumentParser()
ap.add_argument('level'); ap.add_argument('--row', type=int, default=0, help='screens per row for wide levels'); ap.add_argument('--out')
args = ap.parse_args()
data = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools', 'levels.mjs'), 'route', args.level]))
G, S, STEPS, NODES = data['rows'], data['set'], data['steps'], data['nodes']
H, W = len(G), len(G[0]); PW, PH = W * T, H * T
art = lambda p: Image.open(os.path.join(ART, p)).convert('RGBA')
SHEET = json.load(open(os.path.join(ART, 'sheets.json'))); SHEET.update(json.load(open(os.path.join(ART, 'lands/lands.json'))))
LAND = S.get('land', 'sea'); land = None if LAND == 'sea' else f'lands/{LAND}/'
night = '_evening' if S.get('look') in ('evening', 'dusk', 'night') and not land else ''
at = lambda x, h: ('#' if 0 <= x < W and G[0][x] == '#' else '.') if h >= H else '#' if x < 0 or x >= W or h < 0 else G[H - 1 - h][x]
rock = lambda x, h: at(x, h) in '#S'
Y = lambda h: PH - h * T
water = max([h for h in range(H) if '~' in G[H - 1 - h]], default=-1) + 1
im = Image.new('RGBA', (PW, PH), INK + (255,)); rnd = random.Random(8)


def stamp(img, x, y):
    x, y = int(round(x)), int(round(y))
    if x < PW and y < PH and x > -img.width and y > -img.height: im.alpha_composite(img, (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))


def frame(name, f=0):
    s = SHEET[name]; w, h = s['frame']; return art(name + '.png').crop((f % s['frames'] * w, 0, f % s['frames'] * w + w, h)), s.get('foot', [w // 2, h])


def prop(name, x, h, f=0, dy=0):
    i, foot = frame(name if '/' in name else 'props/' + name, f); stamp(i, (x + .5) * T - foot[0], Y(h) + dy - foot[1])


# sky, far stacks, sea
sky = art(land + 'sky.png' if land else f'background/sky{night}.png').crop((0, 420, 480, 1080)).resize((480, PH), Image.NEAREST)
for x in range(0, PW, 480): im.paste(sky, (x, 0))
plain = np.array(im).astype(float)
clouds, far, near = (art(land + k + '.png') for k in ('clouds', 'far', 'near')) if land else (art(f'background/clouds{night}.png'), art(f'background/stacks_far{night}.png'), art(f'background/stacks_near{night}.png'))
line = PH - water * T if water else PH - 46
for i, y in enumerate(range(100, max(101, line - 420), 430)):
    for x in range(-(i * 233 % clouds.width), PW, clouds.width): stamp(clouds, x, y)
for k, (img, up) in enumerate(((far, 306), (near, 326))):
    for x in range(-40 + 30 * k, PW, img.width): stamp(img, x, line - up)
sea = frame('effects/sea')[0]
for x in range(0, PW, sea.width): stamp(sea, x, line)


def rocks(target, solid):
    grass, inside = (art(land + 'ground.png'), art(land + 'inside.png')) if land else (art('tiles/ledges_grass.png'), art('tiles/rock_inside.png'))
    for h in range(H):
        for x in range(W):
            if not solid(x, h): continue
            m = solid(x, h + 1) + 2 * solid(x + 1, h) + 4 * (h == 0 or solid(x, h - 1)) + 8 * solid(x - 1, h); k = x % 4 + h % 4 * 4
            deep = m == 15 and all(solid(x + a, h + b) for a in (-1, 1) for b in (-1, 1) if h + b >= 0)
            t = inside.crop((k * T, 0, k * T + T, TH)) if deep else grass.crop((k * T, m * TH, k * T + T, m * TH + TH)); y = Y(h + 1) - 12
            if y < 0: t = t.crop((0, -y, T, TH)); y = 0
            target.alpha_composite(t.crop((0, 0, T, min(TH, PH - y))), (x * T, y))


if S.get('backdrop') == 'tower':  # the sea stack itself, further back and paler
    def tower(x, h):
        q = h // 5; c = 11.5 + 4.2 * sin(q * .42 + .6) + 1.6 * sin(q * 1.3); w = 6.6 + 1.5 * sin(q * .8 + 2) + (3 if h < 14 else 0)
        return c - w <= x <= c + w and h < H - 22 + 6 * sin(x * .7)
    b = Image.new('RGBA', (PW, PH)); rocks(b, tower); a = np.array(b).astype(float)
    a[..., :3] = a[..., :3] * .3 + (plain[..., :3] * .86 + np.array([70, 96, 140]) * .14) * .7; im.alpha_composite(Image.fromarray(a.astype(np.uint8)))

if S.get('roof'):  # inside something: a dark wall behind everything, up to that height
    b = Image.new('RGBA', (PW, PH)); rocks(b, lambda x, h: h < S['roof']); a = np.array(b).astype(float); a[..., :3] = a[..., :3] * .44 + np.array([12, 34, 48]) * .56; im.alpha_composite(Image.fromarray(a.astype(np.uint8)))

# ropes that hold the rings up, then rock, then everything on it
D = ImageDraw.Draw(im)
rings = [n for n in NODES if n['type'] == 'ring']
for n in rings:
    up = next((h for h in range(n['h'] + 1, H) if rock(n['x0'], h) or at(n['x0'], h) == 'Z'), None)
    if up:
        x = n['x0'] * T + 12
        D.rectangle((x - 2, Y(up) - 8, x + 2, Y(n['h'] + 1) + 4), fill=INK); D.rectangle((x - 1, Y(up) - 8, x + 1, Y(n['h'] + 1) + 4), fill=(168, 132, 88))
        for y in range(Y(up) - 8, Y(n['h'] + 1), 5): D.line((x - 1, y + 2, x + 1, y), fill=(240, 217, 162))
rocks(im, rock)
D = ImageDraw.Draw(im)
for h in range(H):  # wet kelp
    for x in range(W):
        if at(x, h) != 'S' or rock(x, h + 1): continue
        X, y = x * T, Y(h + 1)
        for k, c in ((0, (11, 42, 48)), (1, (18, 80, 70)), (2, (31, 122, 92)), (3, (58, 168, 120))): D.rectangle((X, y - 4 + k // 2, X + T - 1, y + 7 - k * 2), fill=c)
        for i in range(4): n = 6 + rnd.randrange(8); D.rectangle((X + i * 6 + 1, y + 4, X + i * 6 + 4, y + 4 + n), fill=(18, 80, 70) if i % 2 else (31, 122, 92)); D.line((X + i * 6 + 2, y - 3, X + i * 6 + 4, y - 3), fill=(143, 224, 176))
for h in range(H):  # wooden beams, hung from the rock above or from the sky
    for x in range(W):
        if at(x, h) != 'Z' or at(x - 1, h) == 'Z': continue
        e = x
        while at(e + 1, h) == 'Z': e += 1
        X, X2, y = x * T + 2, (e + 1) * T - 3, Y(h) - 12
        for q in (X + 7, X2 - 8):
            up = next((k for k in range(h + 1, H) if rock(q // T, k)), None); D.line((q, Y(up) - 6 if up else 0, q, y), fill=(168, 132, 88) if up else (235, 240, 245), width=2 if up else 1)
        D.rectangle((X - 1, y - 1, X2 + 1, y + 10), fill=INK); D.rectangle((X, y, X2, y + 8), fill=(138, 90, 60)); D.rectangle((X, y, X2, y + 2), fill=(184, 132, 90))
for l, r, h in S.get('hung', []):  # hanging rocks
    for q in (l * T + 7, (r + 1) * T - 8): up = next((k for k in range(h, H) if rock(q // T, k)), None); D.line((q, Y(up) - 6 if up else 0, q, Y(h) - 6), fill=(168, 132, 88) if up else (235, 240, 245), width=2 if up else 1)
for h in range(H):  # chalk hands on the good spots to cling to
    for x in range(W):
        if at(x, h) != '+': continue
        s = 1 if rock(x + 1, h) else -1; X = (x + 1) * T if s > 0 else x * T - 1
        for dx, dy in ((4, 5), (8, 15)):
            for px, py, w, k in ((1, 3, 5, 4), (1, 0, 1, 3), (3, -1, 1, 4), (5, 0, 1, 3), (-1, 3, 2, 2)): u = X + dx + px - 2 if s > 0 else X - dx - px - w + 3; v = Y(h + 1) + dy + py - 4; D.rectangle((u, v, u + w - 1, v + k - 1), fill=(244, 240, 228))
def rails():  # trolleys and their rails, as in levels/lib/physics.mjs
    for h in range(H):
        for x in range(W):
            if at(x, h) != 'H' or at(x - 1, h) == 'H': continue
            w = 1
            while at(x + w, h) == 'H': w += 1
            m = x + w // 2
            for dx, dh, q, k in ((1, 0, x + w - 1, h), (-1, 0, x, h), (0, 1, m, h), (0, -1, m, h)):
                n = 0
                while at(q + dx * (n + 1), k + dh * (n + 1)) == '=': n += 1
                if n: yield x, h, w, dx * n, dh * n; break


for x, h, w, dx, dh in rails():
    X, y = x * T, Y(h + 1)
    if dx:
        l, r = min(x, x + dx) * T, (max(x, x + dx) + w) * T
        for q in (l + 5, r - 6): up = next((k for k in range(h, H) if rock(q // T, k)), None); D.line((q, Y(up) - 6 if up else 0, q, y + 19), fill=(168, 132, 88) if up else (235, 240, 245), width=2 if up else 1)
        D.rectangle((l - 3, y + 18, r + 2, y + 24), fill=INK); D.rectangle((l - 2, y + 19, r + 1, y + 23), fill=(138, 106, 60)); D.rectangle((l - 2, y + 19, r + 1, y + 20), fill=(216, 168, 80))
        for q in (l - 5, r + 1): D.rectangle((q - 1, y + 8, q + 4, y + 24), fill=INK); D.rectangle((q, y + 9, q + 3, y + 23), fill=(184, 72, 60))
        for q in (X + 11, X + w * T - 12): D.ellipse((q - 6, y + 7, q + 6, y + 19), fill=INK); D.ellipse((q - 5, y + 8, q + 5, y + 18), fill=(200, 146, 60)); D.rectangle((q - 1, y + 12, q + 1, y + 14), fill=(106, 74, 36))
    else:
        mid, a, z = X + w * T // 2, min(y, y - dh * T) - 16, max(y, y - dh * T) + 26
        for q in (mid - 9, mid + 6): D.rectangle((q - 1, a, q + 3, z), fill=INK); D.rectangle((q, a, q + 2, z), fill=(138, 106, 60)); D.line((q, a, q, z), fill=(255, 226, 160))
        for q in range(a + 5, z - 3, 10): D.rectangle((mid - 6, q - 1, mid + 5, q + 2), fill=INK); D.rectangle((mid - 6, q, mid + 5, q + 1), fill=(216, 168, 80))
        for q in (a - 4, z): D.rectangle((mid - 13, q - 1, mid + 12, q + 4), fill=INK); D.rectangle((mid - 12, q, mid + 11, q + 3), fill=(184, 72, 60))
    D.rectangle((X - 1, y - 2, X + w * T, y + 9), fill=INK); D.rectangle((X, y - 1, X + w * T - 1, y + 8), fill=(138, 90, 60)); D.rectangle((X, y - 1, X + w * T - 1, y + 3), fill=(184, 132, 90)); D.line((X, y - 1, X + w * T - 1, y - 1), fill=(224, 176, 128))
    for q in (X, X + w * T - 5): D.rectangle((q, y - 2, q + 4, y + 9), fill=(200, 146, 60))
net, plank = art('tiles/net.png'), 'plank_crumble'
for h in range(H):
    for x in range(W):
        if at(x, h) == 'N': stamp(net.crop((0, 0, 32, 24)), x * T - 4, Y(h + 1))
busy = {(x, H - 1 - r) for r, row in enumerate(G) for x, c in enumerate(row) if c in 'ABCFM+'}
for n in NODES:
    if n['type'] != 'ledge' or n['x1'] - n['x0'] < 2: continue
    for x in (n['x0'], n['x1']):
        if rnd.random() < .55 and not any((q, n['h']) in busy for q in (x - 1, x, x + 1)): not land and 'hang' not in S and prop(rnd.choice(('grass_a', 'grass_b', 'sea_pinks')), x, n['h'], rnd.randrange(8))
for name, x, h, *f in S.get('props', []): prop(name, x, h, f[0] if f else 0)
for name, x, h, *f in S.get('hang', []): prop(name, x, h, f[0] if f else 0, 5)
for n in rings: prop({'one': 'ring_one', 'two': 'ring_two'}.get(n.get('owner'), 'mooring_ring'), n['x0'], n['h'], {'one': 2, 'two': 0}.get(n.get('owner'), 0), 4)


def dots(s):
    a, b, kind = s['a'], s['b'], s['kind']; ring = lambda n: n['type'] != 'ledge'
    right = b['x0'] + b['x1'] > a['x0'] + a['x1']
    px = a['x0'] + .5 if ring(a) else (min(a['x1'], b['x0']) if right else max(a['x0'], b['x1'])) + .5 if s['gap'] < 1 else (a['x1'] if right else a['x0']) + .5
    qx = b['x0'] + .5 if ring(b) else (b['x0'] if right else b['x1']) + .5
    p, q = (px * T, Y(a['h']) - (20 if not ring(a) else -6)), (qx * T, Y(b['h']) - (20 if not ring(b) else -6))
    sag = 7 * T if kind == 'swing' else 3.4 * T if kind in ('hold', 'land') else None; c = (255, 214, 74) if kind == 'swing' else (150, 232, 255) if kind in ('hold', 'land', 'reach', 'grip') else (255, 255, 255); r = 2 if kind == 'swing' else 1
    mid = p[1] + sag if sag else min(p[1], q[1]) - 40; n = int(hypot(q[0] - p[0], q[1] - p[1]) / 8.5) + 4
    for i in range(1, n):
        u = i / n; x = p[0] + (q[0] - p[0]) * u; y = (1 - u) ** 2 * p[1] + 2 * u * (1 - u) * mid + u * u * q[1]
        D.rectangle((x - r - 1, y - r - 1, x + r + 1, y + r + 1), fill=INK); D.rectangle((x - r, y - r, x + r, y + r), fill=c)


D = ImageDraw.Draw(im)
MOMENTS = data.get('moments', [])
if data.get('trace'):
    last = [(-99, -99)] * 2
    for step in data['trace']:
        for i, (x, y) in enumerate(step):
            if hypot(x - last[i][0], y - last[i][1]) < 11: continue
            last[i] = (x, y); x, y = x, y - 20; D.rectangle((x - 2, y - 2, x + 2, y + 2), fill=INK); D.rectangle((x - 1, y - 1, x + 1, y + 1), fill=(255, 214, 74) if i == 0 else (150, 226, 255))
else:
    for s in STEPS: dots(s)
for j, v in enumerate(data.get('pivots', [])):  # swing ropes, where they are in the nearest moment
    near = min(MOMENTS, key=lambda m: hypot(m['x'] - v['x'], m['y'] - v['y']), default=None); used = near and any(p['hold'] == 4 and p['ref'] == j for p in near['p']); q = near['knots'][j] if used else (v['x'], v['y'] + v['r'])
    ux, uy = (q[0] - v['x']) / v['r'], (q[1] - v['y']) / v['r']
    for w, c in ((5, INK), (3, (212, 180, 120))): D.line((v['x'], v['y'] - 5, q[0] + ux * 11, q[1] + uy * 11), fill=c, width=w)
    for k in (v['r'] - 30, v['r']): x, y = v['x'] + ux * k, v['y'] + uy * k; D.rectangle((x - 5, y - 4, x + 4, y + 4), fill=INK); D.rectangle((x - 4, y - 3, x + 3, y + 3), fill=(232, 204, 146))
for r, row in enumerate(G):
    for x, c in enumerate(row):
        if c in 'CF': prop('campfire_lit', x, H - 1 - r, x * 3, 1)
        if c == 'M': prop('bottle_spin', x, H - 1 - r, 1, -3)

# a few moments with the climbers
JS = {n: json.load(open(os.path.join(ART, f'climbers/{n}.json'))) for n in ('fox', 'otter')}; SH = {n: art(f'climbers/{n}.png') for n in JS}
tie = lambda n, f: JS[n]['meta']['ropePointFromFoot'][f]
paw = lambda n, f: JS[n]['meta']['handPointsFromFoot'][f][0]


def climber(n, f, x, y): r = JS[n]['frames'][f]['frame']; stamp(SH[n].crop((r['x'], r['y'], r['x'] + 92, r['y'] + 96)), x - 46, y - 76)


def rope(p, q, length):
    d = hypot(q[0] - p[0], q[1] - p[1]); sag = 0 if d >= length else (length ** 2 - d ** 2) ** .5 * .46; n = int(max(length, d) * 2); pts = []
    for i in range(n + 1):
        u = i / n; a = (round(p[0] + (q[0] - p[0]) * u), round(p[1] + (q[1] - p[1]) * u + sag * 4 * u * (1 - u)))
        if not pts or pts[-1] != a: pts.append(a)
    for x, y in pts: D.rectangle((x - 1, y, x + 3, y + 2), fill=INK); D.rectangle((x, y - 1, x + 2, y + 3), fill=INK)
    for k, (x, y) in enumerate(pts): D.rectangle((x, y, x + 2, y + 2), fill=(212, 180, 120) if k % 6 < 4 else (168, 132, 88)); D.point((x, y), fill=(240, 217, 162))


def pair(f1, x1, y1, f2, x2, y2, length):
    global D
    D = ImageDraw.Draw(im); p, q = tie('fox', f1), tie('otter', f2)
    rope((x1 + p[0], y1 + p[1]), (x2 + q[0], y2 + q[1]), length); climber('otter', f2, x2, y2); climber('fox', f1, x1, y1)


where = lambda c: next(((x, H - 1 - r) for r, row in enumerate(G) for x, k in enumerate(row) if k == c))
(ax, ah), (bx, bh), (fx, fh) = where('A'), where('B'), where('F')
pair('idle_R_2', (max(ax, bx) + .6) * T, Y(ah), 'idle_R_6', (min(ax, bx) + .2) * T, Y(bh), 66)
TOP = lambda n, f: min(JS[n]['meta']['handPointsFromFoot'][f], key=lambda h: h[1])
for m in MOMENTS:  # what the two of them were really doing, frozen
    spots = []
    for i, (n, q) in enumerate(zip(('fox', 'otter'), m['p'])):
        o = m['p'][1 - i]; d = 'R' if q['face'] > 0 else 'L'; x, y = q['x'], q['y']; hung = not q['on'] and not q['hold'] and o['hold']
        if q['hold'] == 1: f = f"brace_{'R' if o['x'] > x else 'L'}_1"
        elif q['hold'] == 2: f = f'hang_{d}_0'; h = TOP(n, f); x, y = q['from'][0] - h[0], q['from'][1] + 3 - h[1]
        elif q['hold'] == 4:
            v, k = data['pivots'][q['ref']], m['knots'][q['ref']]; r = (k[0] - v['x']) / v['r']; f = f"swing_{d}_{max(0, min(8, round(4 + r * 6 * (1 if d == 'R' else -1))))}"; h = TOP(n, f); u = 1 - q['slot'] * 30 / v['r']; x, y = v['x'] + (k[0] - v['x']) * u - h[0], v['y'] + (k[1] - v['y']) * u - h[1]
        elif q['hold'] == 5: f = f"grip_{'R' if q['side'] > 0 else 'L'}_0"; x -= q['side'] * 4
        elif hung: c = (m['corners'][-1 if i else 0] if m['corners'] else (o['x'], o['y'] - 20)); r = (x - c[0]) / (hypot(x - c[0], y - 20 - c[1]) or 1); f = f"swing_{d}_{max(0, min(8, round(4 + r * 6 * (1 if d == 'R' else -1))))}"
        else: f = f'idle_{d}_2' if q['on'] else f'apex_{d}_0'
        r = TOP(n, f) if hung else tie(n, f); spots.append((n, f, x, y, (x + r[0], y + r[1])))
    D = ImageDraw.Draw(im); (_, _, _, _, p), (_, _, _, _, q) = spots
    if m['corners']:
        way = [p, *m['corners'], q]
        for a, b in zip(way, way[1:]): rope(a, b, 1)
    else: rope(p, q, m['lock'] or min(150, hypot(q[0] - p[0], q[1] - p[1]) + 16))
    for n, f, x, y, _ in reversed(spots): climber(n, f, round(x), round(y))
D = ImageDraw.Draw(im)
pair('cheer_R_2', max(fx - 1.6, 1.5) * T if fx > W / 2 else (fx + 3.4) * T, Y(fh), 'cheer_L_4', (fx + 1.9 if fx > W / 2 else fx + 6.4) * T, Y(fh), 76)

wave = frame('effects/wave_front', 2)[0]
if water:
    a = np.array(im).astype(float); y0 = int(line + 30); a[y0:, :, :3] = a[y0:, :, :3] * .45 + np.array([26, 88, 122]) * .55; im = Image.fromarray(a.astype(np.uint8)); D = ImageDraw.Draw(im)
for x in range(0, PW, wave.width): stamp(wave, x, line + (8 if water else 26))
if water: im.paste(wave.getpixel((10, wave.height - 1))[:3] + (255,), (0, line + 8 + wave.height - 1, PW, PH))


def font(size):
    for f in ('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)


NAVY, GOLD, CREAM = (22, 50, 76), (252, 200, 74), (243, 246, 230)
names = [s['name'] for s in S.get('screens', [])]
if W > H:  # wide: rows of screens
    n = args.row or 2; w = n * 16 * T; rows = -(-W // (n * 16)); bar = 44; out = Image.new('RGB', (w, rows * (PH + bar)), NAVY); D = ImageDraw.Draw(out)
    for r in range(rows):
        y = r * (PH + bar); out.paste(im.crop((r * w, 0, r * w + w, PH)).convert('RGB'), (0, y + bar))
        for k in range(n):
            i = r * n + k
            if i < len(names): D.text((k * 16 * T + 14, y + 8), str(i + 1), font=font(22), fill=GOLD); D.text((k * 16 * T + 40, y + 8), names[i], font=font(22), fill=CREAM)
else:  # tall: names down the side, if it has any
    m = 132 if names else 0; out = Image.new('RGB', (PW + m, PH), NAVY); out.paste(im.convert('RGB'), (m, 0)); D = ImageDraw.Draw(out)
    for i, name in enumerate(names):
        y1, y0 = Y(i * 16), Y(i * 16 + 16); mid = (y0 + y1) / 2
        if i: D.line((0, y1, m, y1), fill=(74, 138, 168), width=2)
        D.text((14, mid - 34), str(i + 1), font=font(34), fill=GOLD); lines = ['']
        for word in name.split():
            if D.textlength((lines[-1] + ' ' + word).strip(), font=font(17)) < m - 20: lines[-1] = (lines[-1] + ' ' + word).strip()
            else: lines.append(word)
        for k, l in enumerate(lines): D.text((14, mid + 10 + k * 21), l, font=font(17), fill=CREAM)
path = args.out or os.path.join(ROOT, 'docs', args.level + '.png'); out.save(path); print(os.path.relpath(path), out.size)
