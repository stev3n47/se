// ---- turn a map into a picture, plus everything that can move
// a thing has a spring: a is how far its free end has moved, v is how fast. bend: 1 grows from the ground, -1 hangs, 0 stays put
const BEND = [[/grass|pinks|fern|flower$|tall/, 1, 1], [/coral|pot$|mushroom/, 1, .35], [/lantern|bell$|hanging|washing/, -1, 1], [/ring/, -1, .5]]
const thing = (n, x, y, f) => { const k = n.includes('hanging') ? [0, -1, 1] : BEND.find(q => q[0].test(n)); return { n, x, y, f, a: 0, v: 0, bend: k?.[1] ?? 0, soft: k?.[2] ?? 0, hop: 0, hv: 0 } }
const HAND = [[1, 3, 5, 4, .85], [1, 0, 1, 3, .85], [3, -1, 1, 4, .85], [5, 0, 1, 3, .85], [-1, 3, 2, 2, .85], [-2, -2, 10, 10, .10]]
function bake(lv) {
  const { rows, set } = lv, H = rows.length, W = rows[0].length, look = LOOK[set.land], at = (x, y) => x < 0 || x >= W || y < 0 ? '#' : y >= H ? (rows[0][x] === '#' ? '#' : '.') : rows[H - 1 - y][x], rock = (x, y) => at(x, y) === '#' || at(x, y) === 'S'
  const c = mk(W * T, H * T), x2 = c.getContext('2d'), Y = h => (H - h) * T, ground = IMG[look.dir ? look.dir + '/ground' : 'ground'], inside = IMG[look.dir ? look.dir + '/inside' : 'inside'], b = { c, W, H, Y, at, rock, wet: [], lights: [], things: [], fires: [], birds: [], vines: [], lines: [], bottles: [], set, look, land: set.land }
  const rope = mk(8, 4), rx = rope.getContext('2d'); rx.fillStyle = '#1a1424'; rx.fillRect(0, 0, 5, 4); rx.fillStyle = '#a88458'; rx.fillRect(1, 0, 3, 4); rx.fillStyle = '#f0d9a2'; rx.fillRect(1, 1, 2, 1)
  const find = k => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (k.includes(at(x, y))) o.push([x, y, at(x, y)]); return o }
  // beams: short planks hung on threads from whatever is above, like everything else in a toy theatre
  for (const [x, y] of find('Z')) if (at(x - 1, y) !== 'Z') { let e = x; while (at(e + 1, y) === 'Z') e++; const X = x * T + 2, w = (e - x + 1) * T - 4, top = Y(y) - 12
    for (const q of [X + 7, X + w - 9]) { let u = y + 1; const c = Math.floor(q / T); while (u < H && !rock(c, u)) u++; const sky = u >= H; x2.fillStyle = sky ? 'rgba(255,255,255,.42)' : '#1a1424'; x2.fillRect(q, u >= H ? 0 : Y(u) - 6, sky ? 1 : 3, top - (sky ? 0 : Y(u) - 6)); if (!sky) { x2.fillStyle = '#a88458'; x2.fillRect(q + 1, Y(u) - 6, 1, top - Y(u) + 6) } }
    x2.fillStyle = '#1a1424'; x2.fillRect(X - 1, top - 1, w + 2, 11); x2.fillStyle = '#8a5a3c'; x2.fillRect(X, top, w, 9); x2.fillStyle = '#b8845a'; x2.fillRect(X, top, w, 3); x2.fillStyle = '#d8a878'; x2.fillRect(X, top, w, 1); x2.fillStyle = '#6a4230'; for (let k = 5; k < w - 6; k += 13) x2.fillRect(X + k, top + 5, 7, 1); x2.fillStyle = '#e8c07a'; for (const q of [X + 6, X + w - 10]) x2.fillRect(q, top + 3, 3, 3) }
  for (const [x, y] of find('O12')) { let u = y + 1; while (u < H && !rock(x, u) && at(x, u) !== 'Z') u++; if (u >= H) { x2.fillStyle = 'rgba(255,255,255,.42)'; x2.fillRect(x * T + 11, 0, 1, Y(y + 1) + 6); continue } for (let p = Y(u) - 8; p < Y(y + 1) + 6; p += 4) x2.drawImage(rope, x * T + 10, p) }
  for (let h = 0; h < H; h++) for (let x = 0; x < W; x++) if (rock(x, h)) {
    const m = rock(x, h + 1) + 2 * rock(x + 1, h) + 4 * rock(x, h - 1) + 8 * rock(x - 1, h), k = x % 4 + h % 4 * 4, deep = m === 15 && rock(x - 1, h - 1) && rock(x + 1, h - 1) && rock(x - 1, h + 1) && rock(x + 1, h + 1)
    if (deep) x2.drawImage(inside, k * T, 0, T, 42, x * T, Y(h + 1) - 12, T, 42); else x2.drawImage(ground, k * T, m * 42, T, 42, x * T, Y(h + 1) - 12, T, 42)
    if (set.land === 'town' && m === 15 && ['1,1', '3,1', '0,3', '2,3'].includes(x % 4 + ',' + h % 4)) b.lights.push([x * T + 12, Y(h) - 6, 44, GOLD, .55])
  }
  for (const [x, y] of find('S')) if (!rock(x, y + 1)) wetKelp(x2, x, Y(y + 1), !rock(x - 1, y) && 'L' || '', !rock(x + 1, y) && 'R' || '', b)
  for (const [l, r, h] of set.hung ?? []) for (const q of [l * T + 7, (r + 1) * T - 8]) { let u = h; const c = Math.floor(q / T); while (u < H && !rock(c, u)) u++; const sky = u >= H, from = sky ? 0 : Y(u) - 6; x2.fillStyle = sky ? 'rgba(255,255,255,.42)' : '#1a1424'; x2.fillRect(q, from, sky ? 1 : 3, Y(h) - 6 - from); if (!sky) { x2.fillStyle = '#a88458'; x2.fillRect(q + 1, from, 1, Y(h) - 6 - from) } } // hanging rocks hang from something too
  for (const [x, y] of find('+')) { const s = rock(x + 1, y) ? 1 : -1, X = s > 0 ? (x + 1) * T : x * T - 1; for (const [dx, dy] of [[4, 5], [8, 15]]) for (const [px, py, w, h, a] of HAND) { x2.fillStyle = `rgba(255,252,240,${a})`; x2.fillRect(s > 0 ? X + dx + px - 2 : X - dx - px - w + 3, Y(y + 1) + dy + py - 4, w, h) } } // chalk hands on a good spot
  for (const [x, y] of find('N')) x2.drawImage(IMG.net, 0, 0, 32, 24, x * T - 4, Y(y + 1), 32, 24)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'P' && at(x - 1, y) !== 'P') { let e = x; while (at(e + 1, y) === 'P') e++; for (let q = x; q <= e; q += 2) b.things.push(thing('props/plank_crumble', (q + 1) * T, Y(y + 1), 0)) }
  for (const [n, x, h, f] of set.props) if (n.includes('gull')) b.birds.push({ kind: 'gull', x: x * T + 12, y: Y(h) + 2, d: n.endsWith('L') ? 'L' : 'R', f: f || 0 }); else b.things.push(thing(n, x * T + 12, Y(h), f || 0))
  for (const [n, x, h, f] of set.hang ?? []) { const o = thing(n, x * T + 12, Y(h) + 5, f || 0); b.things.push(o); if (/lantern/.test(n)) b.lights.push([x * T + 12, Y(h) + 26, 92, n.includes('paper') ? WARM : GOLD, 1, o]) }
  for (const [x, y, k] of find('O12')) b.things.push(thing(k === 'O' ? 'props/mooring_ring' : k === '1' ? 'props/ring_one' : 'props/ring_two', x * T + 12, Y(y) + 4, k === '1' ? 2 : 0))
  for (const [x, y] of find('CF')) { const o = { x: x * T + 12, y: Y(y) + 1, lit: 0, size: 0, v: 0, f: x * 3 }; b.fires.push(o); b.lights.push([x * T + 12, Y(y) - 18, 176, WARM, 1, o]) }
  for (const [x, y] of find('M')) { const o = thing('props/bottle_spin', x * T + 12, Y(y) - 3, x); o.size = 1; b.bottles.push(o); b.things.push(o); b.lights.push([x * T + 12, Y(y) - 14, 40, COOL, .5, o]) }
  b.pools = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === '~' && at(x, y + 1) !== '~' && at(x - 1, y) !== '~') { let e = x; while (at(e + 1, y) === '~') e++; let lo = y; while (at(x, lo - 1) === '~') lo--; b.pools.push([x, e, y, lo]) }
  // ---- planting: small growth on top, trailing growth underneath, and lines strung between
  const busy = new Set([...set.props, ...(set.hang ?? [])].map(([, x, h]) => x + ',' + h)); for (const [x, y] of find('ABCFMNO12IZ+H=')) for (const q of [-1, 0, 1]) busy.add(x + q + ',' + y)
  const EXTRA = { sea: [['props/grass_a', .16], ['props/grass_b', .30], ['props/sea_pinks', .36]], wreck: [['lands/wreck/coral', .05]], town: [['lands/town/flower_pot', .07]], glass: [['lands/glass/fern', .08], ['lands/glass/tall_flower', .15], ['lands/glass/mushroom', .19]] }[set.land], under = []
  for (let h = 1; h < H; h++) for (let x = 0; x < W; x++) {
    if (rock(x, h - 1) && at(x, h) === '.' && !busy.has(x + ',' + h)) { const q = spot(x, h, 3), e = EXTRA.find(([, p]) => q < p); if (e && at(x, h + 1) !== '#') b.things.push(thing(e[0], x * T + 12 + spot(x, h, 5) * 8 - 4, Y(h), spot(x, h, 4) * 24 | 0)); else if (set.land === 'town' && q > .955) b.birds.push({ kind: 'sparrow', x: x * T + 12, y: Y(h) + 1, d: q > .97 ? 'L' : 'R', f: x }); else if (set.land === 'wreck' && q > .965) b.birds.push({ kind: 'crab', x: x * T + 12, y: Y(h) + 1, d: 'R', f: x, home: x * T + 12 }) }
    if (rock(x, h) && at(x, h - 1) === '.' && !busy.has(x + ',' + h)) { under.push([x, h]); const q = spot(x, h, 7); if (q < (set.land === 'glass' ? .34 : .20)) b.vines.push({ x: x * T + 4 + spot(x, h, 8) * 16 | 0, y: Y(h) + (set.land === 'sea' ? -4 : 2), n: 4 + (spot(x, h, 9) * 13 | 0), a: 0, v: 0, tip: spot(x, h, 10) < .4 }) }
  }
  const strung = []; for (const [x, h] of under) for (const [p, q] of under) { // garlands, bunting and light strings
    const dx = p - x; if (dx < 4 || dx > 9 || Math.abs(q - h) > 2 || spot(x + p, h + q, 11) > .30 || strung.some(([a, c]) => Math.abs(a - (x + p) / 2) < 7 && Math.abs(c - h) < 7)) continue
    let ok = true; for (let i = x + 1; i < p && ok; i++) for (let k = Math.min(h, q) - 3; k < Math.max(h, q) && ok; k++) if (rock(i, k) || 'H='.includes(at(i, k)) || 'H='.includes(at(i, k - 2))) ok = false; if (!ok) continue
    strung.push([(x + p) / 2, h]); b.lines.push({ x0: x * T + 12, y0: Y(h) + 2, x1: p * T + 12, y1: Y(q) + 2, sag: 12 + dx * 2.4, a: 0, v: 0, k: strung.length })
    if (set.land === 'town') b.lights.push([(x + p + 1) / 2 * T, Y((h + q) / 2) + 24, 70, GOLD, .8])
  }
  if (set.land === 'glass') for (let i = 0; i < 7; i++) b.birds.push({ kind: 'butterfly', x: (spot(i, 1, 20) * W) * T, y: spot(i, 2, 20) * H * T, d: 'R', f: i, c: i % 5 })
  b.carts = LIB.physics.rails(rows).map(q => trolley(b, x2, q)); b.things.push(...b.carts)
  b.shadow = shade(c)
  b.sea = lv.shape === 'crossing'; b.cave = lv.shape === 'dive' || lv.shape === 'switchback'
  if (b.cave) { const w = mk(96, 96), q = w.getContext('2d'); for (let h = 0; h < 5; h++) for (let x = 0; x < 4; x++) q.drawImage(inside, (x + h % 4 * 4) * T, 0, T, 42, x * T, 96 - (h + 1) * T - 12, T, 42); q.fillStyle = hex(look.deep, set.land === 'glass' ? .70 : .56); q.fillRect(0, 0, 96, 96); b.wall = w }
  if (lv.shape === 'climb') { // one tall structure standing behind the whole climb, paled by distance
    const mid = W / 2, half = { sea: 7.2, wreck: 1.6, town: 5.2, glass: 6.4 }[set.land], on = (x, h) => { if (h < 0) return true; if (h > H - 9 || x < 0 || x >= W) return false; const q = Math.floor(h / 6), c = mid + (set.land === 'sea' ? 2.6 * Math.sin(q * .7) : set.land === 'wreck' ? 0 : 1.5 * Math.sin(q * 1.3)), spar = set.land === 'wreck' && h % 19 > 16 && h > 8; return Math.abs(x + .5 - c) < (spar ? 9 - (h / H) * 4 : half + (set.land === 'wreck' ? 0 : Math.round(1.6 * Math.sin(q * 2.1)))) }
    const k = b.back = mk(W * T, H * T), q = k.getContext('2d'); for (let h = 0; h < H; h++) for (let x = 0; x < W; x++) if (on(x, h)) { const m = on(x, h + 1) + 2 * on(x + 1, h) + 4 * on(x, h - 1) + 8 * on(x - 1, h); q.drawImage(ground, (x % 4 + h % 4 * 4) * T, m * 42, T, 42, x * T, Y(h + 1) - 12, T, 42) }
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = hex(look.haze, .66); q.fillRect(0, 0, k.width, k.height); b.backShadow = shade(k)
  }
  b.G = PX.world(rows); b.run = { keys: lv.keys, n: lv.keys.length / 4, end: WAIT + lv.keys.length / 240 + OUTRO, start: lv.start, lone: lv.lone }; return b
}
/** wet kelp over the top of a ledge: dark straps that lie flat, hang over the ends, and shine */
const KELP = ['#0b2a30', '#125046', '#1f7a5c', '#3aa878', '#8fe0b0', '#eafff2']
function wetKelp(c, x, top, l, r, b) {
  const X = x * T, box = (k, ...q) => { c.fillStyle = KELP[k]; c.fillRect(...q) }; box(0, X, top - 4, T, 12); box(1, X, top - 3, T, 9); box(2, X, top - 3, T, 5); box(3, X, top - 3, T, 2)
  for (let i = 0; i < 4; i++) { const q = spot(x, top, 20 + i), w = 7 + q * 7 | 0, px = X + i * 6 + (spot(x, top, 30 + i) * 4 | 0) - 1, n = 5 + spot(x, top, 40 + i) * 9 | 0; box(0, px - 1, top + 4, 5, n + 1); box(i % 2 ? 1 : 2, px, top + 3, 3, n); box(3, px, top + 3, 1, n - 2); box(4, px + w % 3, top - 2, 2 + w % 4, 1) } // straps over the front
  for (const [on, s] of [[l, -1], [r, 1]]) if (on) for (let i = 0; i < 3; i++) { const px = s < 0 ? X - 2 + i * 2 : X + T - 1 - i * 2, n = 14 + spot(x, top, 50 + i) * 12 | 0; box(0, px - 1, top - 1, 4, n + 1); box(1 + i % 2, px, top - 2, 2, n); box(4, px, top - 2, 1, 3) } // and the long ones at an open end
  for (let i = 0; i < 2; i++) box(5, X + 3 + spot(x, top, 60 + i) * 16 | 0, top - 3, 3, 1); b.wet.push([X, top])
}
/** a trolley: its rail goes into the picture, and the trolley itself is a thing that paints where the physics says it is */
function trolley(b, x2, q) {
  const flat = q.y0 === q.y1, l = Math.min(q.x0, q.x1), r = Math.max(q.x0, q.x1) + q.w, t = Math.min(q.y0, q.y1), e = Math.max(q.y0, q.y1), mid = q.x0 + q.w / 2, box = (c, k, ...v) => { c.fillStyle = k; c.fillRect(...v) }
  const line = (x, y) => { let u = b.H - 1 - Math.floor(y / T); const c = Math.floor(x / T); while (u < b.H && !b.rock(c, u)) u++; const sky = u >= b.H, from = sky ? 0 : b.Y(u) - 6; if (from > y) return; if (sky) return box(x2, 'rgba(255,255,255,.42)', x, 0, 1, y); box(x2, '#1a1424', x, from, 3, y - from); box(x2, '#a88458', x + 1, from, 1, y - from) } // it hangs from whatever is above
  if (flat) { const y = t + 19; line(l + 4, y); line(r - 7, y); box(x2, '#1a1424', l - 3, y - 1, r - l + 6, 7); box(x2, '#8a6a3c', l - 2, y, r - l + 4, 5); box(x2, '#d8a850', l - 2, y, r - l + 4, 2); box(x2, '#ffe2a0', l - 2, y, r - l + 4, 1)
    for (let x = l + 8; x < r - 4; x += 16) box(x2, '#5a4028', x, y + 3, 2, 2); for (const [x, s] of [[l - 5, 1], [r + 1, -1]]) { box(x2, '#1a1424', x - 1, y - 11, 6, 17); box(x2, '#b8483c', x, y - 10, 4, 15); box(x2, '#f08a6a', x + (s > 0 ? 0 : 3), y - 10, 1, 9) } } // a brass rail with a red stop at each end
  else { const a = t - 16, z = e + 26; line(mid - 1, a - 8); for (const x of [mid - 9, mid + 6]) { box(x2, '#1a1424', x - 1, a, 5, z - a); box(x2, '#8a6a3c', x, a, 3, z - a); box(x2, '#ffe2a0', x, a, 1, z - a) } for (let y = a + 5; y < z - 3; y += 10) { box(x2, '#1a1424', mid - 6, y - 1, 12, 4); box(x2, '#d8a850', mid - 6, y, 12, 2) }
    for (const y of [a - 4, z]) { box(x2, '#1a1424', mid - 13, y - 1, 26, 6); box(x2, '#b8483c', mid - 12, y, 24, 4); box(x2, '#f08a6a', mid - 12, y, 24, 1) } } // a ladder rail, straight up
  const o = { n: 'trolley', x: mid, y: q.y0, f: 0, a: 0, v: 0, bend: 0, soft: 0, hop: 0, hv: 0, dip: 0, dv: 0, q }
  o.paint = () => { const [x, y] = PX.cartAt(q, beat()); o.x = x + q.w / 2; o.y = y; if (!vis(x - 10, y - 20, q.w + 20, 60)) return
    const X = Math.round(x - cam.x), Y = Math.round(y + o.dip - cam.y), w = q.w, far = (x + y) / 4.5; g.globalAlpha = .22; box(g, '#0c0a22', X + 8, Y + 12, w, 14); g.globalAlpha = 1
    if (flat) for (const k of [11, w - 12]) { const cx = X + k, cy = Y + 13; box(g, '#1a1424', cx - 4, cy - 6, 9, 13); box(g, '#1a1424', cx - 6, cy - 4, 13, 9); box(g, '#c8923c', cx - 3, cy - 5, 7, 11); box(g, '#c8923c', cx - 5, cy - 3, 11, 7); box(g, '#6a4a24', cx - 2, cy - 2, 5, 5); for (const a of [0, 2.09, 4.19]) box(g, '#ffe9b0', Math.round(cx + Math.cos(far + a) * 3.6), Math.round(cy + Math.sin(far + a) * 3.6), 2, 2) }
    else { box(g, '#1a1424', X + w / 2 - 15, Y + 8, 30, 13); box(g, '#c8923c', X + w / 2 - 14, Y + 9, 28, 11); box(g, '#ffe2a0', X + w / 2 - 14, Y + 9, 28, 2); for (const k of [-10, 7]) box(g, '#6a4a24', X + w / 2 + k, Y + 13, 4, 4) } // wheels that turn, or a bracket round the ladder
    box(g, '#1a1424', X - 1, Y - 2, w + 2, 12); box(g, '#8a5a3c', X, Y - 1, w, 10); box(g, '#b8845a', X, Y - 1, w, 5); box(g, '#e0b080', X, Y - 1, w, 1); for (let k = 12; k < w - 4; k += 12) box(g, '#6a4230', X + k, Y, 1, 8); for (const k of [0, w - 5]) { box(g, '#c8923c', X + k, Y - 2, 5, 12); box(g, '#ffe2a0', X + k, Y - 2, 5, 2); box(g, '#6a4a24', X + k + 1, Y + 4, 2, 2) } } // the deck, with brass ends
  return o
}
const thumb = lv => { const H = lv.rows.length, W = lv.rows[0].length, c = mk(W, H), x = c.getContext('2d'); lv.rows.forEach((r, j) => { for (let i = 0; i < W; i++) { const k = r[i]; x.fillStyle = k === 'S' ? '#3aa878' : k === 'H' ? '#ffe2a0' : k === '=' ? '#8a6a3c' : k === '#' ? LOOK[lv.set.land].mini : k === 'P' || k === 'N' ? '#d8b070' : k === '~' ? '#2f7ba0' : 'CF'.includes(k) ? '#ff9a3c' : 'O12I'.includes(k) ? '#e8f4ff' : k === '+' ? '#fff' : k === 'M' ? '#7df0c0' : '#0000'; x.fillRect(i, j, 1, 1) } }); return c }
