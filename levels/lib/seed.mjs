// A word goes in, a world comes out. The same word always gives the same world, on every phone,
// because it only uses whole-number maths (no Math.random, no Math.sin). Every level is checked before it is returned.
import { build, check } from './core.mjs'
import { world } from './physics.mjs'
import { Pair } from './climber.mjs'

// ---- dice
function hash(word) { let h = 1779033703 ^ word.length; for (let i = 0; i < word.length; i++) { h = Math.imul(h ^ word.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) } h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0 }
export function dice(word) {
  let a = hash(word)
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0 }
  const int = (lo, hi) => lo + next() % (hi - lo + 1)
  return { int, chance: pct => next() % 100 < pct, pick: a => a[next() % a.length], shuffle: list => { const o = [...list]; for (let i = o.length - 1; i > 0; i--) { const k = next() % (i + 1); [o[i], o[k]] = [o[k], o[i]] } return o } }
}
export const tidyWord = w => w.normalize('NFKC').toLowerCase().replace(/[\s-]+/g, ' ').trim()

// ---- what each land looks and feels like
export const LANDS = {
  sea: { name: 'Sea Stack', first: ['Salt', 'Gull', 'Slate', 'Foam', 'Tern', 'Thrift', 'Storm', 'Pebble'], likes: ['launch', 'ring'], sits: ['props/crate', 'props/barrel', 'props/rope_coil', 'props/gull_peck_R', 'props/gull_peck_L'], hangs: ['props/buoy'], grows: ['props/grass_a', 'props/grass_b', 'props/sea_pinks'] },
  wreck: { name: 'Wreck', first: ['Brass', 'Tar', 'Coral', 'Hollow', 'Bilge', 'Compass', 'Drowned', 'Kelp'], likes: ['net', 'pillar'], sits: ['lands/wreck/anchor', 'lands/wreck/chest', 'lands/wreck/helm', 'lands/wreck/coral', 'props/barrel', 'props/crate'], hangs: ['lands/wreck/lantern'], grows: ['lands/wreck/coral'] },
  town: { name: 'Harbour Town', first: ['Lantern', 'Copper', 'Bell', 'Linen', 'Cinder', 'Marigold', 'Baker\u2019s', 'Velvet'], likes: ['rope', 'wall'], sits: ['lands/town/flower_pot', 'lands/town/chimney', 'lands/town/flower_pot', 'props/crate'], hangs: ['lands/town/paper_lantern', 'lands/town/paper_lantern', 'lands/town/bell'], grows: ['lands/town/flower_pot'] },
  glass: { name: 'Glasshouse', first: ['Fern', 'Honey', 'Moss', 'Orchid', 'Dew', 'Clover', 'Lily', 'Thistle'], likes: ['ring', 'net'], sits: ['lands/glass/watering_can', 'lands/glass/mushroom', 'lands/glass/tall_flower', 'lands/glass/fern'], hangs: ['lands/glass/hanging_pot'], grows: ['lands/glass/fern', 'lands/glass/tall_flower', 'lands/glass/mushroom'] }
}
export const SHAPES = {
  climb: { size: [24, 96], last: ['Steps', 'Tower', 'Ladder', 'Rise'] },
  crossing: { size: [112, 32], last: ['Crossing', 'Reach', 'Span', 'Mile'] },
  dive: { size: [48, 72], last: ['Deep', 'Well', 'Hollow', 'Shaft'] },
  switchback: { size: [48, 66], last: ['Switchback', 'Galleries', 'Floors', 'Maze'] }
}
const LIGHTS = ['dawn', 'day', 'day', 'gold', 'dusk', 'night']
const ADJ = ['Quiet', 'Tilted', 'Golden', 'Borrowed', 'Sleeping', 'Crooked', 'Lucky', 'Windward', 'Patient', 'Hidden', 'Paper', 'Seventh'], NOUN = ['Tide', 'Lantern', 'Garden', 'Harbour', 'Kettle', 'Compass', 'Feather', 'Anchor', 'Orchard', 'Letter', 'Lighthouse', 'Thread']

/** The plan for a world: names, lands, shapes and light. Quick, so a menu can show it at once. */
export function makeWorld(word, count = 6) {
  word = tidyWord(word); const d = dice('world:' + word), lands = d.shuffle(Object.keys(LANDS)), shapes = d.shuffle(Object.keys(SHAPES)), used = new Set(), levels = []
  if (shapes[0] === 'dive') shapes.push(shapes.shift()) // never start by going down
  for (let i = 0; i < count; i++) {
    const land = lands[i % lands.length], shape = shapes[(i + (i >= shapes.length ? 1 : 0)) % shapes.length]; let name
    do name = `${d.pick(LANDS[land].first)} ${d.pick(SHAPES[shape].last)}`; while (used.has(name)); used.add(name)
    levels.push({ n: i + 1, name, land, shape: levels[i - 1]?.shape === shape ? shapes[(i + 2) % shapes.length] : shape, light: LIGHTS[Math.min(LIGHTS.length - 1, Math.round(i * (LIGHTS.length - 1) / Math.max(1, count - 1)))], hard: Math.round(100 * i / Math.max(1, count - 1)), seed: `${word}/${i + 1}` })
  }
  return { word, name: `The ${d.pick(ADJ)} ${d.pick(NOUN)}`, levels }
}

/** One level. Tries again with the next dice until the check has nothing to complain about. */
export function makeLevel(plan, D, climb = true) {
  let last
  for (const shape of [plan.shape, 'crossing', 'switchback']) for (let t = 0; t < 240; t++) { // a shape that won't work with your distances gives way to an easier one
    const made = attempt({ ...plan, shape }, D, dice(`${plan.seed}/${shape}#${t}`)); if (!made) continue
    if (made.swings < 3) continue // every level needs real swings
    let r
    for (let fix = 0; fix < 5; fix++) { // a pit you can't climb out of becomes a pool: fall in and you splash
      const L = build(made.rows(), made.set, D); r = check(L); if (!r.stuck?.length || !made.flood(r.stuck)) break
    }
    last = { shape, rows: made.rows(), set: made.set, tries: t + 1, tell: r.tell, bad: r.bad }
    if (!r.bad.length && climb) { const L = build(last.rows, last.set, D), pair = new Pair(world(last.rows), L, dice(`${plan.seed}/pair`)); if (pair.run()) last.pair = pair; else last.bad = [`the test pair got stuck: ${pair.why}`] }
    if (!last.bad.length) return plan.land === 'wreck' && climb ? kelp(last, plan, D) : last
  }
  return last
}
/** wet kelp on a few ledges of the wreck: you slide, and only Hold stops you. Never where you start, rest or finish, and only where the test pair still gets through */
function kelp(made, plan, D) {
  const d = dice(`${plan.seed}/kelp`), L = build(made.rows, made.set, D), H = made.rows.length, want = 1 + Math.round(plan.hard / 34); let n = 0
  const all = made.set.route.map(([x, h]) => L.nodeAt(x, h)).filter((q, i, a) => q?.type === 'ledge' && a.indexOf(q) === i), free = q => { const w = q.x1 - q.x0 + 1; if (w < 3 || w > 14) return false; for (let x = q.x0; x <= q.x1; x++) if ('ABCFM'.includes(made.rows[H - 1 - q.h][x])) return false; return true }
  for (const q of d.shuffle(all.slice(2, -2).filter(free))) { if (n >= want) break
    const rows = made.rows.map((r, j) => j === H - q.h ? r.slice(0, q.x0) + r.slice(q.x0, q.x1 + 1).replace(/#/g, 'S') + r.slice(q.x1 + 1) : r), pair = new Pair(world(rows), build(rows, made.set, D), dice(`${plan.seed}/pair`))
    if (pair.run()) { made = { ...made, rows, pair, kelp: ++n } } }
  return made
}

function attempt(plan, D, d) {
  const [W, H] = SHAPES[plan.shape].size, G = new Uint8Array(W * H), AIR = new Uint8Array(W * H), at = (x, y) => y * W + x // 1 rock, 2 plank
  const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H, letters = new Map(), route = [], rings = [], hangers = [], spots = [], gaps = [], drops = []
  const every = (x0, x1, y0, y1, f) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) if (inside(x, y) && f(x, y) === false) return false; return true }
  const open = (x0, x1, y0, y1) => every(x0, x1, y0, y1, (x, y) => !G[at(x, y)]), free = (x0, x1, y0, y1) => every(x0, x1, y0, y1, (x, y) => !AIR[at(x, y)] && !G[at(x, y)])
  const keep = (x0, x1, y0, y1) => every(x0, x1, y0, y1, (x, y) => { AIR[at(x, y)] = 1 })
  const HEAD = D.headroom - 1, hard = plan.hard / 100, likes = LANDS[plan.land].likes
  let area, cur, since = 0
  const fits = (x0, x1, h) => x0 >= area.x0 && x1 <= area.x1 && h >= area.lo && h <= area.hi && every(x0, x1, h - 1, h - 1, (x, y) => !AIR[at(x, y)] && !G[at(x, y)]) && open(x0, x1, h, h + HEAD)
  const lay = (x0, x1, h, kind = 1) => { every(x0, x1, h - 1, h - 1, (x, y) => { G[at(x, y)] = kind }); keep(x0, x1, h, h + HEAD); return { x0, x1, h, kind } }
  const go = (n, x = (n.x0 + n.x1) >> 1) => { route.push([x, n.h]); cur = n; since++; spots.push(n); if (n.kind === 1 && n.x1 - n.x0 >= 3 && since >= 5) { letters.set(`${n.x0 + 1},${n.h}`, 'C'); since = 0 } }

  // ---- moves. Each one looks for room, reserves the air it needs, and lays the next place to stand
  // what ropes and rings hang from: a small wooden beam. It never blocks anyone
  const beam = (x, y) => { for (const q of [x - 1, x, x + 1]) if (inside(q, y) && !letters.has(`${q},${y}`) && !G[at(q, y)]) { letters.set(`${q},${y}`, 'Z'); AIR[at(q, y)] = 1 } }
  const edge = dir => dir > 0 ? cur.x1 : cur.x0
  const MOVES = {
    hop(dir, up) {
      up = Math.min(up, D.jumpUp); const g = up < -1 ? d.int(1, D.jumpAcross) : d.int(up ? 0 : 1, Math.min(D.jumpAcross, 1 + Math.round(2 * hard))), wide = since >= 4 ? d.int(4, 6) : d.int(3, 5), a = edge(dir), x = a + dir * (1 + g), x0 = dir > 0 ? x : x - wide + 1, h = cur.h + up, top = Math.max(h, cur.h)
      if (up === D.jumpUp && g >= D.jumpAcross || !fits(x0, x0 + wide - 1, h) || !open(a, a, cur.h, top + HEAD + 1) || !open(a + dir, x, Math.min(h, cur.h), top + HEAD + 1)) return false
      keep(a, a, cur.h, top + HEAD + 1); if (g) { keep(a + dir, x - dir, Math.min(h, cur.h), top + HEAD + 1); drops.push([Math.min(a + dir, x - dir), Math.max(a + dir, x - dir), cur.h]) } go(lay(x0, x0 + wide - 1, h)); return true
    },
    launch(dir, up) { // nothing to hold on to: one anchors, the other hangs below and builds up a swing, and they let go together
      const g = d.int(4, hard > .35 ? D.launchAcross : 4), wide = d.int(5, 7), a = edge(dir), x = a + dir * (1 + g), x0 = dir > 0 ? x : x - wide + 1, h = cur.h + Math.max(-2, Math.min(D.launchUp, up)), lo = cur.h - 5
      if (lo < 1 || !fits(x0, x0 + wide - 1, h) || !open(a + dir, x - dir, lo, cur.h + HEAD + 2) || !open(a, a, cur.h, cur.h + HEAD + 2) || !open(x0, x0 + wide - 1, h, cur.h + HEAD + 2)) return false
      keep(a + dir, x - dir, lo, cur.h + HEAD + 2); keep(a, a, cur.h, cur.h + HEAD + 2); gaps.push({ n: cur, dir, x0: a + dir, x1: x - dir, low: lo }); drops.push([Math.min(a + dir, x - dir), Math.max(a + dir, x - dir), cur.h]); go(lay(x0, x0 + wide - 1, h)); keep(x0, x0 + wide - 1, h, cur.h + HEAD + 2); return true
    },
    foothold(dir, up) { // a ring, then a foothold barely big enough for two. With nothing around it the swinger can go right round before you launch
      const g = d.int(5, D.launchTiny - 1), wide = d.int(5, 7), a = edge(dir), q = a + dir * 4, t = q + dir * 3, x = t + dir * (2 + g), x0 = dir > 0 ? x : x - wide + 1, l = Math.min(t, t + dir), h = cur.h + Math.max(-1, Math.min(1, up)), h2 = h - d.int(0, 1), y = cur.h + 4, top = y + d.int(3, 4), lo = h - 6
      if (hard < .3 || lo < 1 || !fits(l, l + 1, h) || !fits(x0, x0 + wide - 1, h2) || top + 1 >= H || !open(a + dir, x - dir, lo, h + 6) || !open(a, a, cur.h, y + 2) || !open(q - 1, q + 1, y + 1, top)) return false
      keep(a + dir, x - dir, lo, h - 2); keep(a + dir, x - dir, h, h + 6); keep(a, a, cur.h, y + 2); keep(q, q, h - 1, h - 1); rings.push([q, y]); letters.set(`${q},${y}`, 'O'); route.push([q, y]); since++; beam(q, top)
      gaps.push({ n: cur, dir, x0: a + dir, x1: t - dir, low: lo }); drops.push([Math.min(a + dir, t - dir), Math.max(a + dir, t - dir), cur.h]); const tiny = lay(l, l + 1, h); tiny.kind = 3; hangers.push([l, l + 1, h]); go(tiny)
      gaps.push({ n: tiny, dir, x0: t + dir * 2, x1: x - dir, low: lo }); drops.push([Math.min(t + dir * 2, x - dir), Math.max(t + dir * 2, x - dir), h]); go(lay(x0, x0 + wide - 1, h2)); return true
    },
    rope(dir, up) { // a swing rope hung from a beam, for a gap nobody can jump. You both grab it
      const g = d.int(5, 6 + Math.round(hard)), wide = d.int(4, 6), long = d.int(4, 6), a = edge(dir), x = a + dir * (1 + g), x0 = dir > 0 ? x : x - wide + 1, h = cur.h + Math.max(-2, Math.min(0, up)), k = a + dir * Math.min(D.ropeReach, (g + 1) >> 1), y = cur.h + 3, top = y + long
      if (!fits(x0, x0 + wide - 1, h) || top + 1 >= H || !open(a + dir, x - dir, Math.min(h, cur.h) - 1, y + 2) || !open(k - 2, k + 2, y, top + 1)) return false
      keep(a + dir, x - dir, Math.min(h, cur.h) - 1, y + 2); keep(a, a, cur.h, y + 1); keep(k - 1, k + 1, y, top - 1); beam(k, top); letters.set(`${k},${y}`, 'I'); route.push([k, y]); since++
      gaps.push({ n: cur, dir, x0: a + dir, x1: x - dir, low: cur.h - 2 }); drops.push([Math.min(a + dir, x - dir), Math.max(a + dir, x - dir), cur.h]); go(lay(x0, x0 + wide - 1, h)); return true
    },
    ring(dir, up) { // one holds the ring, the other swings underneath. Two rings: take turns
      const two = hard > .25 && d.chance(35 + Math.round(30 * hard)), g = two ? 9 : d.int(5, 7), wide = d.int(4, 6), a = edge(dir), x = a + dir * (1 + g), x0 = dir > 0 ? x : x - wide + 1, h = cur.h + (two ? -1 : Math.max(-2, Math.min(0, up))), y = cur.h + 4, list = two ? [[a + dir * 4, y], [a + dir * 8, y - d.int(1, 2)]] : [[a + dir * 3, y]], lo = cur.h - (two ? 5 : 3), who = d.chance(50) ? 1 : 2
      if (lo < 1 || !fits(x0, x0 + wide - 1, h) || !open(a + dir, x - dir, lo, y + 2) || !open(a, a, cur.h, y + 2)) return false
      const t = y + d.int(3, 5); if (t + 1 >= H || list.some(([q]) => !open(q - 1, q + 1, y + 1, t))) return false
      keep(a + dir, x - dir, lo, y + 2); keep(a, a, cur.h, y + 2); list.forEach(([q, r], i) => { rings.push([q, r]); letters.set(`${q},${r}`, two && hard > .3 ? String((who + i - 1) % 2 + 1) : 'O'); route.push([q, r]); since++; beam(q, t) })
      gaps.push({ n: cur, dir, x0: a + dir, x1: x - dir, low: lo }); drops.push([Math.min(a + dir, x - dir), Math.max(a + dir, x - dir), cur.h]); go(lay(x0, x0 + wide - 1, h)); return true
    },
    wall(dir, up) { // too high to jump: cling to the rock, jump again, then pull your partner up
      if (up < 1) return false
      const g = d.int(1, 2), tall = d.int(5, 4 + D.wallUp), wide = d.int(4, 6), a = edge(dir), w = a + dir * (1 + g), n = w - dir, x0 = dir > 0 ? w : w - wide + 1, h = cur.h + tall, y = cur.h + D.wallReach
      if (h - y > D.wallUp || !fits(x0, x0 + wide - 1, h) || !free(w, w, cur.h - 2, h - 2) || !open(a, n, cur.h, h + HEAD)) return false
      keep(a, n, cur.h - 1, h + HEAD); const top = lay(x0, x0 + wide - 1, h); every(w, w, cur.h - 2, h - 2, (x, y) => { G[at(x, y)] = 1 }); letters.set(`${n},${y}`, '+')
      route.push([n, y]); since++; drops.push([Math.min(a + dir, n), Math.max(a + dir, n), cur.h]); go(top, w + dir); return true
    },
    pillar(dir, up) { // a hanging rock. One clings to its side while the other swings underneath, then pulls them across
      const w = d.int(1, 2), g = d.int(4 + w, 6 + (hard > .5 ? 1 : 0)), k = Math.max(1, (g - w) >> 1), a = edge(dir), x = a + dir * (1 + g), wide = d.int(4, 6), x0 = dir > 0 ? x : x - wide + 1, h = cur.h + Math.max(-2, Math.min(0, up)), y = cur.h + 3, t = y + d.int(2, 4), n = a + dir * (1 + k), p = n + dir, q = p + dir * (w - 1), l = Math.min(p, q), r = Math.max(p, q), lo = cur.h - 3
      if (lo < 1 || t + 2 >= H || !fits(x0, x0 + wide - 1, h) || !free(l, r, y, t) || !open(l - 1, r + 1, t + 1, t + 2) || !open(a + dir, x - dir, lo, y - 1) || !open(a, a, cur.h, y + 2) || !open(a + dir, n, y, y + 2)) return false
      keep(a + dir, x - dir, lo, y - 1); keep(a, a, cur.h, y + 2); keep(a + dir, n, y, y + 2); every(l, r, y, t, (x, y) => { G[at(x, y)] = 1 }); letters.set(`${n},${y}`, '+'); hangers.push([l, r, t + 1])
      route.push([n, y]); since++; gaps.push({ n: cur, dir, x0: a + dir, x1: x - dir, low: lo }); drops.push([Math.min(a + dir, x - dir), Math.max(a + dir, x - dir), cur.h]); go(lay(x0, x0 + wide - 1, h)); return true
    },
    net(dir, up) {
      if (up < 1) return false
      const g = d.int(1, 2), tall = d.int(4, 5), wide = d.int(4, 5), a = edge(dir), w = a + dir * (1 + g), n = w - dir, x0 = dir > 0 ? w : w - wide + 1, h = cur.h + tall
      if (!fits(x0, x0 + wide - 1, h) || !free(w, w, cur.h - 2, h - 2) || !open(a, n, cur.h, h + HEAD)) return false
      keep(a, n, cur.h - 1, h + HEAD); const top = lay(x0, x0 + wide - 1, h); every(w, w, cur.h - 2, h - 2, (x, y) => { G[at(x, y)] = 1 }); for (let y = cur.h + 1; y < h; y++) letters.set(`${n},${y}`, 'N')
      route.push([n, h - 1]); since++; go(top, w); return true
    },
    plank(dir, up) {
      const n = d.int(2, 3), list = []; let x = edge(dir), h = cur.h; const a = x
      for (let i = 0; i < n; i++) { const g = d.int(1, 2), s = x + dir * (1 + g), e = s + dir; h += i ? Math.max(-1, Math.min(1, up)) : 0; const x0 = Math.min(s, e); if (!fits(x0, x0 + 1, h) || !open(x + dir, e, h - 1, h + HEAD + 1)) return false; list.push([x0, h, x, e]); x = e }
      const g = d.int(1, 2), wide = d.int(3, 5), s = x + dir * (1 + g), x0 = dir > 0 ? s : s - wide + 1; if (!fits(x0, x0 + wide - 1, h) || !open(x + dir, s, h, h + HEAD)) return false
      keep(a, a, cur.h, cur.h + HEAD + 1); for (const [q, y, from, to] of list) { keep(from + dir, to, y, y + HEAD + 1); go(lay(q, q + 1, y, 2)) } keep(x + dir, s - dir, h, h + HEAD); go(lay(x0, x0 + wide - 1, h)); return true
    }
  }
  const BAG = ['hop', 'hop', 'launch', 'launch', 'rope', 'ring', 'ring', 'foothold', 'wall', 'pillar', ...likes, ...likes, d.pick(['net', 'plank'])]
  let before = ''
  const save = dir => ({ G: G.slice(), AIR: AIR.slice(), letters: new Map(letters), n: [route, rings, hangers, spots, gaps, drops].map(l => l.length), cur, since, dir })
  const load = o => { G.set(o.G); AIR.set(o.AIR); letters.clear(); for (const [k, v] of o.letters) letters.set(k, v); [route, rings, hangers, spots, gaps, drops].forEach((l, i) => { l.length = o.n[i] }); cur = o.cur; since = o.since; return o.dir }
  /** Keep moving inside an area until done(). In a dead end, step back and try another way. */
  const travel = (where, dirs, ups, done, bag = BAG) => {
    let dir = dirs[0], fails = 0; const past = [save(dir)]
    for (let i = 0; i < 9000; i++) {
      if (done()) return true
      area = where; let kind = d.pick(bag); if (kind !== 'hop' && kind === before) kind = 'hop'
      const u = typeof ups === 'function' ? ups() : ups
      if (MOVES[kind](dir, d.int(...u))) { before = kind; fails = 0; if (dirs.length > 1 && d.chance(22)) dir = -dir; past.push(save(dir)) }
      else if (++fails % 9 === 0) { if (dirs.length > 1) dir = -dir; if (fails > 60) { const back = Math.min(past.length - 1, d.int(1, 4)); past.length -= back; dir = load(past[past.length - 1]); fails = 0 } }
    }
    return done()
  }
  const start = (x0, x1, h) => { cur = lay(x0, x1, h); spots.push(cur); letters.set(`${x0 + 1},${h}`, 'A'); letters.set(`${x0 + 3},${h}`, 'B'); letters.set(`${x0 + 5},${h}`, 'C'); route.push([x0 + 3, h]) }
  const finish = () => letters.set(`${(cur.x0 + cur.x1) >> 1},${cur.h}`, 'F')
  const wide = (dir, w) => { for (let k = 0; k < w; k++) { const x = dir > 0 ? cur.x1 + 1 : cur.x0 - 1; if (x < 0 || x >= W || G[at(x, cur.h - 1)] || AIR[at(x, cur.h - 1)] || !open(x, x, cur.h, cur.h + HEAD)) break; G[at(x, cur.h - 1)] = 1; keep(x, x, cur.h, cur.h + HEAD); if (dir > 0) cur.x1++; else cur.x0-- } }

  let fill = 0, water = 0
  if (plan.shape === 'climb') {
    start(2, 9, 2); every(0, W - 1, 0, 1, (x, y) => { G[at(x, y)] = 1 }); cur = { x0: 3, x1: d.int(9, 13), h: 2, kind: 1 }
    if (!travel({ x0: 0, x1: W - 1, lo: 3, hi: H - 8 }, d.chance(50) ? [1, -1] : [1, -1], [1, 3], () => cur.h >= H - 13)) return null
    wide(1, 3); wide(-1, 3)
  } else if (plan.shape === 'crossing') {
    water = 3; start(1, 8, d.int(6, 9)); let aim = d.int(9, 20)
    const drift = () => { if (Math.abs(cur.h - aim) < 3) aim = d.int(8, 21) }
    if (!travel({ x0: 1, x1: W - 2, lo: 6, hi: H - 7 }, [1], () => { if (Math.abs(cur.h - aim) < 3) aim = d.int(8, 21); return cur.h < aim ? [0, 3] : [-3, 0] }, () => cur.x1 >= W - 11)) return null
    wide(1, 5)
  } else if (plan.shape === 'dive') {
    fill = 2; water = 2; const mid = W >> 1; start(1, 8, H - 9)
    if (!travel({ x0: 1, x1: mid - 4, lo: 7, hi: H - 8 }, [1, -1], [-4, -1], () => cur.h <= 13, ['hop', 'hop', 'hop', 'launch', 'launch', 'rope', 'ring', 'pillar', 'foothold', 'plank'])) return null
    if (!travel({ x0: 1, x1: W - 2, lo: 8, hi: 18 }, [1], [-1, 2], () => cur.x0 >= mid + 1)) return null
    if (!travel({ x0: mid + 2, x1: W - 2, lo: 8, hi: H - 7 }, [1, -1], [1, 3], () => cur.h >= H - 13)) return null
    wide(1, 3); wide(-1, 2)
  } else {
    fill = 3; const floors = 4, tall = 16; let dir = 1; start(1, 8, 2)
    for (let f = 0; f < floors; f++) {
      const b = f * tall, end = f === floors - 1
      every(0, W - 1, b, b + 1, (x, y) => { if (!AIR[at(x, y)]) G[at(x, y)] = 1 })
      if (!travel({ x0: 1, x1: W - 2, lo: b + 4, hi: b + 11 }, [dir], [-1, 3], () => dir > 0 ? cur.x1 >= W - 13 : cur.x0 <= 12)) return null
      if (end) break
      // up through the gap at the end of the floor, then on to the next one
      const g0 = dir > 0 ? W - 11 : 1, g1 = dir > 0 ? W - 2 : 10
      if (!travel({ x0: g0, x1: g1, lo: b + 5, hi: b + 17 }, [dir, -dir], [1, 3], () => cur.h >= b + 18 - D.jumpUp && (dir > 0 ? cur.x0 >= W - 9 && cur.x0 <= W - 4 : cur.x1 <= 8 && cur.x1 >= 3), ['hop'])) return null
      dir = -dir; const h = b + tall + 2, a = dir > 0 ? cur.x1 : cur.x0; area = { x0: 0, x1: W - 1, lo: 0, hi: H - 5 }
      const step = [1, 2, 3].slice(0, D.jumpAcross).find(k => { const q = a + dir * k, l = dir > 0 ? q : q - 5; return fits(l, l + 5, h) && open(a, q, cur.h, h + HEAD) }), x = a + dir * (step ?? 9), x0 = dir > 0 ? x : x - 5
      if (h - cur.h > D.jumpUp || !step) return null
      keep(a, a, cur.h, h + HEAD); if (Math.abs(x - a) > 1) keep(a, x - dir, cur.h, h + HEAD); go(lay(x0, x0 + 5, h))
    }
    wide(dir, 3)
  }
  letters.delete(`${cur.x0 + 1},${cur.h}`); finish(); area = { x0: 0, x1: W - 1, lo: 4, hi: H - 6 }

  const caught = []
  // ---- a long drop gets a ledge to catch you, close enough to climb back from
  if (plan.shape === 'climb' || plan.shape === 'dive') for (const [x0, x1, h] of drops) for (let c = x0; c <= x1; c++) {
    const deep = () => { let y = h - 1; while (y > 0 && !G[at(c, y)]) y--; return h - y - 1 }
    if (deep() <= 17) continue
    seek: for (let k = 0; k < 90; k++) {
      const w = d.int(2, 5), a = c - d.int(0, w - 1), t = h - d.int(5, 16); if (!fits(a, a + w - 1, t)) continue
      for (const m of [...spots, ...caught]) { const g = m.x0 > a + w - 1 ? m.x0 - a - w : a - m.x1 - 1, up = m.h - t; if (m.kind === 1 && g >= 0 && g < D.jumpAcross && up <= D.jumpUp && up >= -4 && (g || up)) { caught.push(lay(a, a + w - 1, t)); break seek } }
    }
  }

  // ---- three bottles on small ledges beside the route
  let bottles = 0
  if (plan.shape === 'crossing') for (const q of d.shuffle(gaps)) { // a low stump under a big gap: fall to find it, and a net brings you back
    if (bottles > 1 || q.dir < 0) continue
    const x0 = q.x0 + d.int(1, Math.max(1, D.jumpAcross - 1)), h = d.int(water + 2, Math.max(water + 2, q.low - 1)), net = q.x0
    if (x0 + 1 >= q.x1 || h > q.low || q.n.h - h > 14 || q.n.kind !== 1 || !free(x0, x0 + 1, 0, h - 1)) continue
    every(x0, x0 + 1, 0, h - 1, (x, y) => { G[at(x, y)] = 1 }); keep(x0, x0 + 1, h, h + HEAD); letters.set(`${x0 + 1},${h}`, 'M'); for (let y = h; y < q.n.h; y++) letters.set(`${net},${y}`, 'N'); keep(net, net, h, q.n.h); bottles++
  }
  const places = spots.filter(n => n.kind === 1).slice(1, -1)
  for (const part of [0, 1, 2, 1, 0, 2]) {
    if (bottles >= 3) break
    const pool = d.shuffle(places.slice(Math.floor(places.length * part / 3), Math.floor(places.length * (part + 1) / 3)))
    out: for (const n of pool) for (let k = 0; k < 8; k++) {
      const dir = d.chance(50) ? 1 : -1, g = d.int(1, D.jumpAcross), up = d.int(-D.jumpUp, D.jumpUp), a = dir > 0 ? n.x1 : n.x0, x = a + dir * (1 + g), x0 = dir > 0 ? x : x - 1, h = n.h + up, top = Math.max(h, n.h)
      if (Math.abs(up) === D.jumpUp && g >= D.jumpAcross || !fits(x0, x0 + 1, h) || !open(a, a, n.h, top + HEAD) || !open(a + dir, x, Math.min(h, n.h), top + HEAD)) continue
      keep(a, a, n.h, top + HEAD); keep(a + dir, x - dir, Math.min(h, n.h), top + HEAD); lay(x0, x0 + 1, h); letters.set(`${dir > 0 ? x0 + 1 : x0},${h}`, 'M'); bottles++; break out
    }
  }
  if (bottles < 3) return null

  // ---- turn thin ledges into solid ground
  if (fill) { // carve: rock everywhere except near the route
    const near = (x, y) => { for (let a = -fill; a <= fill; a++) for (let b = -1; b <= 1; b++) if (inside(x + a, y + b) && AIR[at(x + a, y + b)]) return true; return false }, add = []
    every(0, W - 1, 0, H - 1, (x, y) => { if (!AIR[at(x, y)] && !G[at(x, y)] && (x === 0 || x === W - 1 || y < 1 || (!near(x, y) && y < H - 3))) add.push(at(x, y)) }); for (const i of add) G[i] = 1
  }
  const deep = plan.shape === 'crossing' ? H : plan.land === 'town' || plan.land === 'glass' ? 7 : 4
  for (const n of [...spots]) if (n.kind === 1 && !fill) for (let x = n.x0; x <= n.x1; x++) {
    const side = Math.min(x - n.x0, n.x1 - x), end = plan.shape === 'crossing' ? H : plan.land === 'sea' || plan.land === 'wreck' ? Math.min(deep, 1 + side + d.int(0, 1)) : deep
    for (let y = n.h - 2; y >= Math.max(0, n.h - 1 - end); y--) { if (AIR[at(x, y)] || G[at(x, y)]) break; if (plan.shape !== 'crossing' && every(x, x, Math.max(0, y - HEAD - 1), y - 1, (q, r) => !G[at(q, r)]) === false) break; G[at(x, y)] = 1 }
  }

  // ---- dressing
  const props = [], hang = [], land = LANDS[plan.land], taken = new Set([...letters.keys()])
  for (const n of spots) if (n.kind === 1 && n.x1 - n.x0 >= 2) for (const x of [n.x0, n.x1]) {
    if ([x - 1, x, x + 1].some(q => taken.has(`${q},${n.h}`)) || !d.chance(46)) continue
    props.push([d.pick(d.chance(45) ? land.sits : land.grows), x, n.h, d.int(0, 23)]); taken.add(`${x},${n.h}`)
  }
  if (land.hangs[0] !== 'props/buoy') for (let i = 0, tries = 0; i < 9 && tries < 400; tries++) {
    const x = d.int(1, W - 2), y = d.int(8, H - 4); if (G[at(x, y)] !== 1 || !open(x - 1, x + 1, y - 3, y - 1) || !every(x - 1, x + 1, y - 4, y - 1, (q, r) => !letters.has(`${q},${r}`)) || hang.some(h => Math.abs(h[1] - x) + Math.abs(h[2] - y) < 9)) continue
    hang.push([d.pick(land.hangs), x, y, d.int(0, 23)]); i++
  }
  else if (water) for (let i = 0; i < 3; i++) { const x = d.int(8, W - 8); if (open(x - 1, x + 1, water, water + 2) && !G[at(x, water - 1)] && !props.some(p => p[0] === 'props/buoy' && Math.abs(p[1] - x) < 2)) props.push(['props/buoy', x, water - .25, i * 4]) }

  const pools = new Uint8Array(W * H)
  // rock laid later can come between a beam and its ring, which then hangs from that rock. A beam with nothing on it is left out
  const Z = (x, y) => letters.get(`${x},${y}`) === 'Z', holds = (x, y) => { for (let q = y - 1; q >= 0 && !G[at(x, q)]; q--) if ('IO12'.includes(letters.get(`${x},${q}`) ?? '-')) return true; return false }
  const bare = (x, y) => { let l = x, r = x; while (Z(l - 1, y)) l--; while (Z(r + 1, y)) r++; for (let q = l; q <= r; q++) if (holds(q, y)) return false; return true }
  const rows = () => Array.from({ length: H }, (_, r) => { let s = ''; for (let x = 0, y = H - 1 - r; x < W; x++) { const g = G[at(x, y)]; s += (Z(x, y) && bare(x, y) ? 0 : letters.get(`${x},${y}`)) || (g === 1 ? '#' : g === 2 ? 'P' : y < water || pools[at(x, y)] ? '~' : '.') } return s })
  const flood = nodes => { let any = false; for (const n of nodes) { if (n.type !== 'ledge') continue; const shut = x => x < 0 || x >= W || G[at(x, n.h)] || pools[at(x, n.h)]; if (shut(n.x0 - 1) && shut(n.x1 + 1)) { for (let x = n.x0; x <= n.x1; x++) pools[at(x, n.h)] = 1; any = true } else if (fill) { for (let x = n.x0; x <= n.x1; x++) if (!AIR[at(x, n.h)]) { G[at(x, n.h)] = 1; any = true } } } return any }
  return { rows, flood, swings: gaps.length, set: { land: plan.land, look: plan.light, screens: [], route, props, hang, hung: hangers, lifts: [] } }
}
