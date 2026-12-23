#!/usr/bin/env node
// Checks every level, starts new ones, and lists what each level uses. No packages needed.
//   node tools/levels.mjs check [level]        check one level, or all of them plus the variety rules
//   node tools/levels.mjs new <level> [shape]  make a folder with a blank map of the right size
//   node tools/levels.mjs seed "any words"    show the world a seed makes, and check it
//   node tools/levels.mjs keep "any words" 3 my-level   save level 3 of that world as files you can edit by hand
//   node tools/levels.mjs route <level>        print the route as JSON (tools/draw-level.py uses this)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, check, route } from '../levels/lib/core.mjs'
import { makeWorld, makeLevel } from '../levels/lib/seed.mjs'

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'levels')
const read = (...p) => JSON.parse(fs.readFileSync(path.join(DIR, ...p), 'utf8'))
const D = read('distances.json')
const WORLD = read('world.json')
const PARTS = read('parts.json')
const LEVELS = WORLD.worlds.flatMap(w => w.levels.map(l => ({ ...l, world: w.name })))
const LETTERS = new Set(['#', '.', 'A', 'B', 'C', 'F', 'M', '~', ...PARTS.flatMap(p => p.letters ?? p.letter ?? [])])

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
    const fresh = used.filter(p => !seen.has(p)); fresh.forEach(p => seen.add(p))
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
else if (cmd === 'route') {
  const L = load(id), pick = n => ({ type: n.type, x0: n.x0, x1: n.x1, h: n.h, owner: n.owner })
  console.log(JSON.stringify({ rows: L.rows, set: L.set, steps: route(L).steps.map(s => ({ ...s, a: pick(s.a), b: pick(s.b) })), nodes: L.nodes.map(pick) }))
} else {
  let fail = 0
  if (!id) { const v = variety(); fail += v.length; console.log(v.length ? 'Variety' : `Variety: ok. ${LEVELS.length} levels planned, ${PARTS.length} parts`); v.forEach(b => console.log('  PROBLEM ' + b)) }
  for (const l of id ? [{ id, name: id }] : LEVELS) {
    if (!fs.existsSync(path.join(DIR, l.id, 'map.txt'))) continue
    const r = check(load(l.id), LETTERS); fail += r.bad.length
    console.log(`\n${l.name}: ${r.bad.length ? r.bad.length + ' problem(s)' : 'ok'}`)
    r.tell.forEach(t => console.log('  ' + t)); r.bad.forEach(b => console.log('  PROBLEM ' + b))
  }
  if (!D.measured) console.log('\nThese use guessed distances. Fill in levels/distances.json after the rope test.')
  process.exit(fail ? 1 : 0)
}
