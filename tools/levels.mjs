#!/usr/bin/env node
// Checks every level, starts new ones, and lists what each level uses. No packages needed.
//   node tools/levels.mjs check [level]        check one level, or all of them plus the variety rules
//   node tools/levels.mjs new <level> [shape]  make a folder with a blank map of the right size
//   node tools/levels.mjs seed "any words"    show the world a seed makes, and check it
//   node tools/levels.mjs keep "any words" 3 my-level   save level 3 of that world as files you can edit by hand
//   node tools/levels.mjs alone <level>        can one player finish with the other's body on the rope? Also takes a seed: alone "any words" 3
//   node tools/levels.mjs measure              how far the physics lets two climbers jump and swing, next to distances.json
//   node tools/levels.mjs route <level>        print the route as JSON (tools/draw-level.py uses this)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, check, route } from '../levels/lib/core.mjs'
import { makeWorld, makeLevel, dice } from '../levels/lib/seed.mjs'
import { T, world, begin, tick, points } from '../levels/lib/physics.mjs'
import { Pair, buttons } from '../levels/lib/climber.mjs'
import { alone, danger } from '../levels/lib/lone.mjs'

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'levels')
const read = (...p) => JSON.parse(fs.readFileSync(path.join(DIR, ...p), 'utf8'))
const D = read('distances.json')
const WORLD = read('world.json')
const PARTS = read('parts.json')
const LEVELS = WORLD.worlds.flatMap(w => w.levels.map(l => ({ ...l, world: w.name })))
const LETTERS = new Set(['#', '.', 'A', 'B', 'C', 'F', 'M', '~', 'Z', ...PARTS.flatMap(p => p.letters ?? p.letter ?? [])])

export function load(id) {
  const rows = fs.readFileSync(path.join(DIR, id, 'map.txt'), 'utf8').replace(/\r/g, '').trimEnd().split('\n')
  return build(rows, read(id, 'level.json'), D)
}

function variety() {
  const bad = [], seen = new Set(), known = new Set(PARTS.map(p => p.id))
  LEVELS.forEach((l, i) => {
    const used = [l.part, ...(l.also ?? [])], prev = LEVELS[i - 1]
    for (const p of used) if (!known.has(p)) bad.push(`${l.name}: "${p}" isn't in parts.json`)
    if (!WORLD.shapes[l.shape]) bad.push(`${l.name}: unknown shape "${l.shape}"`)
    if (prev?.shape === l.shape) bad.push(`${prev.name} and ${l.name} are both "${l.shape}"`)
    if (prev?.part === l.part) bad.push(`${prev.name} and ${l.name} both lean on "${l.part}"`)
    const fresh = used.filter(p => p !== 'rope' && !seen.has(p)); used.forEach(p => seen.add(p))
    if (fresh.length > 2) bad.push(`${l.name} teaches ${fresh.length} new parts. Two is the limit`)
  })
  for (const p of known) if (!seen.has(p)) bad.push(`no level uses "${p}"`)
  return bad
}

const BLANK = { climb: [24, 128], crossing: [128, 32], open: [48, 64], dive: [48, 80], rooms: [24, 128], loop: [48, 64], ride: [128, 32] }
function create(id, shape = 'climb') {
  const dir = path.join(DIR, id)
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('use small letters, numbers and dashes')
  if (!BLANK[shape]) throw Error(`shape must be one of: ${Object.keys(BLANK).join(', ')}`)
  if (fs.existsSync(dir)) throw Error(`levels/${id} already exists`)
  const [W, H] = BLANK[shape], rows = Array.from({ length: H }, (_, r) => (r >= H - 2 ? '#' : '.').repeat(W))
  rows[H - 3] = '..A.B..C'.padEnd(W - 4, '.') + 'F...'
  fs.mkdirSync(dir)
  fs.writeFileSync(path.join(dir, 'map.txt'), rows.join('\n') + '\n')
  fs.writeFileSync(path.join(dir, 'level.json'), JSON.stringify({ look: 'day', screens: [], route: [[2, 2]], lifts: [] }, null, 2) + '\n')
  console.log(`made levels/${id} (${W} x ${H}). Add it to levels/world.json where it belongs`)
}

/** Two climbers press buttons until they reach the end. null if the route is empty */
const climb = (L, name) => { if (L.set.route.length < 2) return null; const p = new Pair(world(L.rows), L, dice(name)); return { ok: p.run(), p } }
/** Play the recording again: where both went, and a few moments worth drawing */
function film(L, p) {
  const W = world(L.rows), S = begin(W), n = p.keys.length / 4, trace = [], moments = [], want = new Set()
  p.log.forEach(([name, end], i) => { if (name === 'swing' || name === 'swing across' || name === 'pull up' || name === 'launch' || name === 'cling' || name === 'climb wall') { const from = i ? p.log[i - 1][1] : 0; want.add(Math.round(from + (end - from) * (name === 'swing' ? .5 : name === 'cling' ? 1 : name === 'launch' ? .8 : name === 'climb wall' ? .72 : .55))) } })
  for (let k = 0; k < n; k++) {
    tick(W, S, buttons(p.keys, k)); if (k % 3 === 0) trace.push(S.p.map(a => [Math.round(a.x), Math.round(a.y)]))
    const [a, b] = S.p, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
    if (want.has(k) && moments.every(m => Math.hypot(m.x - mx, m.y - my) > 11 * T)) { moments.push({ x: mx, y: my, lock: S.lock, corners: S.wrap.map(c => [c[0], c[1]]), p: S.p.map((q, i) => { const h = q.hold === 2 ? W.rings[q.ref] : q.hold === 4 ? W.knots[q.ref] : S.p[1 - i]; return { x: q.x, y: q.y, side: q.side, on: q.on, hold: q.hold, face: q.face, slot: q.slot, from: [h.x, h.y], ref: q.ref } }), knots: S.knots.map(q => [q.x, q.y]) }) }
  }
  return { trace, moments, pivots: W.knots }
}
/** the widest gap a pair can cross, for each kind of move */
function measure() {
  const tryGap = (gap, up, part, tiny) => { // a start, a gap with something in it, and a ledge on the other side
    const W = 60, H = 40, h = 14, e = 20, m = Array.from({ length: H }, () => Array(W).fill('.')), put = (x0, x1, y0, y1, c = '#') => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) m[H - 1 - y][x] = c }, route = [[e - 7, h]]
    tiny ? put(e - 2, e - 1, h - 1, h - 1) : put(e - 7, e - 1, 0, h - 1); if (tiny) route[0][0] = e - 2; put(e + gap, e + gap + 5, 0, h + up - 1); put(tiny ? e - 2 : e - 7, tiny ? e - 2 : e - 7, h, h, 'A'); put(tiny ? e - 1 : e - 5, tiny ? e - 1 : e - 5, h, h, 'B'); part?.(put, route, e, h, gap); route.push([e + gap + 2, h + up])
    return !!climb(build(m.map(r => r.join('')), { route }, D), 'measure')?.ok }
  const widest = (up, part, from = 1, tiny) => { let best = 0; for (let g = from; g < 17; g++) if (tryGap(g, up, part, tiny)) best = g; return best }
  const ring = (put, route, e, h, g) => { put(e + (g >> 1), e + (g >> 1), h + 3, h + 3, 'O'); route.push([e + (g >> 1), h + 3]) }, two = (put, route, e, h, g) => { for (const x of [3, g - 4]) { put(e + x, e + x, h + 4, h + 4, 'O'); route.push([e + x, h + 4]) } }
  const rock = (put, route, e, h, g) => { const x = (g - 1) >> 1; put(e + x + 1, e + x + 1, h + 3, h + 7); put(e + x, e + x, h + 3, h + 3, '+'); route.push([e + x, h + 3]) }, wall = up => (put, route, e, h, g) => { put(e + g - 1, e + g - 1, h + 4, h + 4, '+'); route.push([e + g - 1, h + 4]) }
  const rope = long => (put, route, e, h, g) => { const x = e + (g >> 1); put(x, x, h + 3, h + 3, 'I'); put(x, x, h + 3 + long, h + 3 + long, 'Z'); route.push([x, h + 3]) }
  let high = 0, wallHigh = 4; while (high < 8 && tryGap(0, high + 1)) high++; for (let u = 5; u < 10; u++) if (tryGap(2, u, wall(u))) wallHigh = u
  console.log('What the physics allows, in tiles. A row of numbers: far side lower by 1, level, higher by 1, 2 and 3\n'); const row = (n, f) => console.log(`  ${n.padEnd(26)}${[-1, 0, 1, 2, 3].map(u => String(f(u) || '-').padStart(4)).join('')}`)
  console.log(`  ${'Jump up'.padEnd(26)}${String(high).padStart(4)}\n  ${'Up a wall, clinging once'.padEnd(26)}${String(wallHigh).padStart(4)}`); row('Launch from a cliff', u => widest(u)); row('Launch from a foothold', u => widest(u, null, 1, true)); row('One ring between', u => widest(u, ring, 4)); row('Two rings between', u => widest(u, two, 7)); row('A hanging rock between', u => widest(u, rock, 4)); for (const l of [4, 5, 6]) row(`Swing rope, ${l} long`, u => widest(u, rope(l), 4))
  const across = widest(D.jumpUp), bad = []; if (D.jumpUp > high) bad.push(`jumpUp is ${D.jumpUp}, but they can only reach ${high}`); if (D.jumpAcross > across) bad.push(`jumpAcross is ${D.jumpAcross}, but even a launch only makes ${across} when landing ${D.jumpUp} higher`)
  console.log(bad.length ? '\n' + bad.map(b => '  PROBLEM ' + b).join('\n') : '\n  distances.json asks for nothing the physics can\'t do'); return bad.length
}

const [cmd = 'check', id, shape] = process.argv.slice(2)
if (cmd === 'new') create(id, shape)
else if (cmd === 'seed') {
  const w = makeWorld(id ?? 'otter'); let fail = 0; console.log(`"${w.word}" makes ${w.name}`)
  for (const l of w.levels) { const r = makeLevel(l, D); fail += r.bad.length; console.log(`  ${l.n}. ${l.name} (${l.land}, ${r.shape}, ${l.light}): ${r.bad.length ? r.bad.join('; ') : 'ok'}. ${r.tell[0]}`) }
  process.exit(fail ? 1 : 0)
} else if (cmd === 'keep') {
  const plan = makeWorld(id).levels[+shape - 1], name = process.argv[5]; if (!plan || !/^[a-z0-9-]+$/.test(name ?? '')) throw Error('use: keep "any words" 3 my-level')
  const dir = path.join(DIR, name); if (fs.existsSync(dir)) throw Error(`levels/${name} already exists`)
  const r = makeLevel(plan, D); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'map.txt'), r.rows.join('\n') + '\n')
  fs.writeFileSync(path.join(dir, 'level.json'), '{\n' + Object.entries({ from: `${plan.seed}`, ...r.set }).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
  console.log(`saved levels/${name}: ${plan.name}. Edit map.txt, then run: node tools/levels.mjs check ${name}`)
}
else if (cmd === 'alone') { // slow: up to a minute for a long level
  const plan = shape && makeWorld(id).levels[+shape - 1], L = plan ? makeLevel(plan, D) : load(id); let fail = 0
  for (const me of [0, 1]) { const r = alone(L.rows, L.set, D, me); if (!r.ok) fail++; console.log(`climber ${me + 1} alone with the body: ${r.ok ? `can finish. The run it found takes ${Math.round(r.len / 60)} seconds` : `no way found past move ${r.at} of ${r.of} (${r.kinds}), at ${r.places.map(n => `${n.x0},${n.h}`).join(' > ')}`}`) }
  process.exit(fail ? 1 : 0)
}
else if (cmd === 'measure') process.exit(measure() ? 1 : 0)
else if (cmd === 'route') {
  const L = load(id), c = climb(L, id), pick = n => ({ type: n.type, x0: n.x0, x1: n.x1, h: n.h, owner: n.owner })
  console.log(JSON.stringify({ rows: L.rows, set: L.set, steps: route(L).steps.map(s => ({ ...s, a: pick(s.a), b: pick(s.b) })), nodes: L.nodes.map(pick), ...(c?.ok ? film(L, c.p) : {}) }))
} else {
  let fail = 0
  if (!id) { const v = variety(); fail += v.length; console.log(v.length ? 'Variety' : `Variety: ok. ${LEVELS.length} levels planned, ${PARTS.length} parts`); v.forEach(b => console.log('  PROBLEM ' + b)) }
  for (const l of id ? [{ id, name: id }] : LEVELS) {
    if (!fs.existsSync(path.join(DIR, l.id, 'map.txt'))) continue
    const L = load(l.id), r = check(L, LETTERS); const c = r.bad.length ? null : climb(L, l.id); if (c) { const p = c.p; if (c.ok) { const n = {}; for (const [k] of p.log) if (k !== 'walk') n[k] = (n[k] ?? 0) + 1; r.tell.push(`the test pair climbs it in ${Math.round(p.keys.length / 240)} seconds: ${Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ')}`); const d = danger(L.rows, p.keys); r.tell.push(`if they both slip in mid-air: ${Math.round(d.one / d.slips * 100)}% of falls kill one of them, ${Math.round(d.both / d.slips * 100)}% kill both, ${Math.round(d.wet / d.slips * 100)}% end in the water`) } else r.bad.push(`the test pair gets stuck at ${p.failed.map(f => `${f.type} ${f.x0},${f.h}`).join(' to ')}: ${p.why}`) } fail += r.bad.length
    console.log(`\n${l.name}: ${r.bad.length ? r.bad.length + ' problem(s)' : 'ok'}`)
    r.tell.forEach(t => console.log('  ' + t)); r.bad.forEach(b => console.log('  PROBLEM ' + b))
  }
  process.exit(fail ? 1 : 0)
}
