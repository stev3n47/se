#!/usr/bin/env node
// Checks every level, starts new ones, and lists what each level uses. No packages needed.
//   node tools/levels.mjs check [level]        check one level, or all of them plus the variety rules
//   node tools/levels.mjs new <level> [shape]  make a folder with a blank map of the right size
//   node tools/levels.mjs route <level>        print the route as JSON (tools/draw-level.py uses this)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'levels')
const read = (...p) => JSON.parse(fs.readFileSync(path.join(DIR, ...p), 'utf8'))
const D = read('distances.json')
const WORLD = read('world.json')
const PARTS = read('parts.json')
const LEVELS = WORLD.worlds.flatMap(w => w.levels.map(l => ({ ...l, world: w.name })))
const LETTERS = new Set(['#', '.', 'A', 'B', 'C', 'F', 'M', '~', ...PARTS.flatMap(p => p.letters ?? p.letter ?? [])])
const SOLID = new Set(['#', 'P'])
const RINGS = { O: null, 1: 'one', 2: 'two' }

export function load(id) {
  const rows = fs.readFileSync(path.join(DIR, id, 'map.txt'), 'utf8').replace(/\r/g, '').trimEnd().split('\n')
  const set = read(id, 'level.json')
  const H = rows.length, W = rows[0].length
  // y counts up from the bottom. Standing at height h means your feet are on top of tile h - 1.
  const at = (x, y) => (x < 0 || x >= W || y < 0 ? '#' : y >= H ? '.' : rows[H - 1 - y][x])
  const solid = (x, y) => SOLID.has(at(x, y))
  const clear = (x0, x1, y0, y1) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = y0; y <= y1; y++) if (solid(x, y)) return false
    return true
  }
  const nodes = [], find = c => { const o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === c) o.push([x, y]); return o }
  for (let h = 1; h <= H; h++) for (let x = 0; x < W; x++) {
    const ok = q => q < W && !solid(q, h) && at(q, h) !== '~' && solid(q, h - 1) && clear(q, q, h, h + D.headroom - 1)
    if (!ok(x)) continue
    let e = x; while (ok(e + 1)) e++
    nodes.push({ type: 'ledge', x0: x, x1: e, h }); x = e
  }
  for (const c in RINGS) for (const [x, y] of find(c)) nodes.push({ type: 'ring', x0: x, x1: x, h: y, owner: RINGS[c] })
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (at(x, y) === 'N' && at(x, y - 1) !== 'N') {
    let t = y; while (at(x, t + 1) === 'N') t++
    nodes.push({ type: 'net', x0: x, x1: x, h: t, low: y })
  }
  for (const l of set.lifts ?? []) {
    const n = [l.from, l.to].map(([x, h]) => ({ type: 'ledge', lift: true, x0: x, x1: x + (l.width ?? 2) - 1, h }))
    // a lift that stops on a ledge counts as part of that ledge
    const [p, q] = n.map(e => nodes.find(o => o.type === 'ledge' && o.h === e.h && o.x0 <= e.x1 && o.x1 >= e.x0) ?? (nodes.push(e), e))
    ;(p.rides ??= []).push(q); (q.rides ??= []).push(p)
  }
  // what is under column x, falling from height h
  const under = (x, h) => { for (let y = h - 1; y >= 0; y--) { if (at(x, y) === '~') return { water: true, h: y + 1 }; if (solid(x, y)) return { h: y + 1 } } return { h: 0 } }
  const nodeAt = (x, h) => nodes.find(n => x >= n.x0 && x <= n.x1 && (n.type === 'net' ? h >= n.low && h <= n.h : n.h === h))
  return { id, rows, set, W, H, at, solid, clear, nodes, find, under, nodeAt }
}

const between = (a, b) => b.x0 > a.x1 ? [a.x1 + 1, b.x0 - 1] : a.x0 > b.x1 ? [b.x1 + 1, a.x0 - 1] : null
const width = g => g ? g[1] - g[0] + 1 : -1

// The easiest legal way from a to b, or null
export function move(L, a, b) {
  if (a === b) return null
  if (a.rides?.includes(b)) return { kind: 'ride', gap: 0, up: b.h - a.h }
  const g = between(a, b), gap = width(g), up = b.h - a.h
  if (a.type === 'ledge' && b.type === 'ledge') {
    if (up <= D.jumpUp) {
      let best = null
      for (let p = a.x0; p <= a.x1; p++) for (const q of [b.x0, b.x1]) {
        const d = Math.abs(p - q) - 1, top = Math.max(a.h, b.h)
        if (d < 0 || d > D.jumpAcross || (best && best.gap <= d)) continue
        // rise where you stand, or one step out if there is a ledge just above you
        const step = Math.sign(q - p), rise = c => c !== q + step && L.clear(p, c, a.h, a.h + D.headroom - 1) && L.clear(c, c, a.h, top + D.headroom - 1) && L.clear(c, q, top, top + D.headroom - 1)
        if ((rise(p) || (d > 0 && rise(p + step))) && L.clear(q, q, b.h, top + D.headroom - 1)) best = { kind: up < -4 ? 'drop' : 'jump', gap: d, up }
      }
      if (best) return best
    }
    if (g && gap <= D.swingAcross && up <= D.swingUp && up >= -4 && L.clear(...g, a.h - D.rope, Math.max(a.h, b.h) + D.headroom - 1)) return { kind: 'swing', gap, up }
    return null
  }
  const low = h => h - D.rope - 2 // how far down a partner hangs from someone holding on at h
  if (a.type === 'ledge') {
    const top = b.type === 'net' ? Math.min(b.h, a.h + D.ringReach) : b.h, r = top - a.h
    const dx = g ? gap + 1 : 0, p = b.x0 > a.x1 ? a.x1 : b.x0 < a.x0 ? a.x0 : b.x0
    if (dx > D.jumpAcross || r < 1 || r > D.ringReach || (b.low ?? 0) > top) return null
    return L.clear(p, p, a.h, top) && L.clear(p, b.x0, top - 2 < a.h ? a.h : top - 2, top) ? { kind: b.type === 'net' ? 'grip' : 'reach', gap: Math.max(0, dx - 1), up: r } : null
  }
  if (b.type === 'ledge') {
    if (up > (a.type === 'net' ? 1 : -1) || up < -7) return null
    const lim = a.type === 'net' ? D.jumpAcross : D.ringToLedge
    if (!g && a.type === 'ring') return b.h < a.h && L.clear(a.x0, a.x0, b.h, a.h) ? { kind: 'drop', gap: 0, up } : null
    return gap <= lim && (gap < 1 || L.clear(...g, a.type === 'net' ? Math.min(a.h - 2, b.h) : Math.max(low(a.h), 0), a.h)) ? { kind: 'land', gap: Math.max(0, gap), up } : null
  }
  if (a.owner && a.owner === b.owner) return null // the same player can't hold two rings in a row
  const dx = Math.abs(a.x0 - b.x0)
  return dx <= D.ringToRing && up <= D.ringToRingUp && up >= -4 && L.clear(a.x0, b.x0, Math.max(0, low(Math.min(a.h, b.h))), Math.max(a.h, b.h)) ? { kind: 'hold', gap: dx, up } : null
}

// Everywhere you can land by missing, from node a
function falls(L, a) {
  const out = new Set(), reach = a.type === 'ledge' ? D.swingAcross : D.rope
  for (const [s, e] of [[a.x0, -1], [a.x1, 1]]) for (let k = a.type === 'ledge' ? 1 : 0; k <= reach; k++) {
    const x = s + e * k; if (x < 0 || x >= L.W || L.solid(x, a.h)) break
    const u = L.under(x, a.h); if (!u.water) { const n = L.nodeAt(x, u.h); if (n && n !== a) out.add(n) }
  }
  return out
}

function spread(L, from, drops, back = false) {
  const seen = new Set([from]), todo = [from]
  while (todo.length) {
    const a = todo.pop()
    for (const b of L.nodes) if (!seen.has(b)) {
      const m = back ? move(L, b, a) : move(L, a, b)
      if ((m && (drops || m.kind !== 'drop')) || (drops && (back ? falls(L, b).has(a) : falls(L, a).has(b)))) { seen.add(b); todo.push(b) }
    }
  }
  return seen
}

export function route(L) {
  const steps = [], bad = [], pts = L.set.route ?? []
  let fires = 0
  for (let i = 1; i < pts.length; i++) {
    const a = L.nodeAt(...pts[i - 1]), b = L.nodeAt(...pts[i])
    if (!a || !b) { bad.push(`route point ${JSON.stringify(a ? pts[i] : pts[i - 1])} isn't on anything`); continue }
    const m = move(L, a, b)
    if (!m || m.kind === 'drop' && !L.set.drops) { bad.push(`can't get from ${JSON.stringify(pts[i - 1])} to ${JSON.stringify(pts[i])}: gap ${width(between(a, b))}, up ${b.h - a.h}`); continue }
    if (L.find('C').some(([x, y]) => L.nodeAt(x, y) === a)) fires = i - 1
    const g = between(a, b); let fall = 0, wet = false
    if (g) for (let x = g[0]; x <= g[1]; x++) { const u = L.under(x, a.h); if (u.water) wet = true; else fall = Math.max(fall, a.h - u.h) }
    else if (b.type === 'ring') { const u = L.under(b.x0, a.h); u.water ? wet = true : fall = a.h - u.h }
    steps.push({ a, b, ...m, fall, redo: wet ? i - 1 - fires : 0, wet })
  }
  return { steps, bad }
}

export function check(id) {
  const L = load(id), bad = [], tell = [], say = p => JSON.stringify(p)
  if (L.rows.some(r => r.length !== L.W)) return { bad: ['every line of the map must be the same length'], tell }
  for (const r of L.rows) for (const c of r) if (!LETTERS.has(c)) bad.push(`unknown letter "${c}"`)
  const A = L.find('A'), B = L.find('B'), C = L.find('C'), F = L.find('F'), M = L.find('M')
  if (A.length !== 1 || B.length !== 1) bad.push('needs exactly one A and one B')
  if (F.length !== 1) bad.push('needs exactly one F, the last campfire')
  if (bad.length) return { bad, tell }
  const start = L.nodeAt(...A[0]), end = L.nodeAt(...F[0])
  if (!start || !L.nodeAt(...B[0])) bad.push('A and B must stand on something')
  for (const p of [...C, ...F, ...M]) if (!L.nodeAt(...p)) bad.push(`campfire or bottle at ${say(p)} is floating`)
  if (bad.length) return { bad, tell }
  const all = spread(L, start, true), climb = spread(L, start, false), home = spread(L, end, true, true)
  if (!all.has(end)) bad.push('the last campfire can’t be reached')
  for (const p of C) if (!all.has(L.nodeAt(...p))) bad.push(`campfire at ${say(p)} can’t be reached`)
  let hidden = 0
  for (const p of M) { const n = L.nodeAt(...p); if (!all.has(n)) bad.push(`bottle at ${say(p)} can’t be reached`); else if (!climb.has(n)) hidden++ }
  for (const n of all) if (!home.has(n)) bad.push(`you can get stuck at x ${n.x0} to ${n.x1}, height ${n.h}`)
  const r = route(L); bad.push(...r.bad)
  const s = r.steps, n = k => s.filter(m => m.kind === k).length, max = a => a.length ? Math.max(...a) : 0
  const falls = s.filter(m => m.fall).map(m => m.fall).sort((a, b) => a - b)
  tell.push(`${L.W} x ${L.H} tiles, ${s.length} moves on the main route: ${n('jump')} jumps, ${n('swing')} swings, ${n('reach') + n('hold') + n('land')} on rings${n('grip') ? `, ${n('grip')} nets` : ''}`)
  tell.push(`${C.length + 1} campfires, ${M.length} bottles${hidden ? `, ${hidden} found only by falling` : ''}`)
  tell.push(`longest swing ${max(s.filter(m => m.kind === 'swing').map(m => m.gap))} of ${D.swingAcross} tiles, longest fall ${max(falls)}${falls.length ? `, usual fall ${falls[falls.length >> 1]}` : ''}${s.some(m => m.wet) ? `, a splash costs up to ${max(s.map(m => m.redo))} moves` : ''}`)
  if (max(falls) > 20) bad.push(`a miss can cost ${max(falls)} tiles. Keep it under 20`)
  if (max(s.map(m => m.redo)) > 8) bad.push(`a splash costs ${max(s.map(m => m.redo))} moves. Add a campfire`)
  return { bad, tell, L, steps: s }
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
else if (cmd === 'route') {
  const L = load(id), pick = n => ({ type: n.type, x0: n.x0, x1: n.x1, h: n.h, owner: n.owner })
  console.log(JSON.stringify({ rows: L.rows, set: L.set, steps: route(L).steps.map(s => ({ ...s, a: pick(s.a), b: pick(s.b) })), nodes: L.nodes.map(pick) }))
} else {
  let fail = 0
  if (!id) { const v = variety(); fail += v.length; console.log(v.length ? 'Variety' : `Variety: ok. ${LEVELS.length} levels planned, ${PARTS.length} parts`); v.forEach(b => console.log('  PROBLEM ' + b)) }
  for (const l of id ? [{ id, name: id }] : LEVELS) {
    if (!fs.existsSync(path.join(DIR, l.id, 'map.txt'))) continue
    const r = check(l.id); fail += r.bad.length
    console.log(`\n${l.name}: ${r.bad.length ? r.bad.length + ' problem(s)' : 'ok'}`)
    r.tell.forEach(t => console.log('  ' + t)); r.bad.forEach(b => console.log('  PROBLEM ' + b))
  }
  if (!D.measured) console.log('\nThese use guessed distances. Fill in levels/distances.json after the rope test.')
  process.exit(fail ? 1 : 0)
}
