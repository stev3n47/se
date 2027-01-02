// The rules of a map: what you can stand on, which moves are possible, and whether a level can be finished.
// Plain functions with no files and no packages, so the game, the tools and the seeds all share them.
import { rails, T } from './physics.mjs'
const SOLID = new Set(['#', 'P', 'S']) // S is wet: you slide on it
// Z is a beam that ropes and rings hang from. It doesn't block anyone
const RINGS = { O: null, 1: 'one', 2: 'two' }

// rows: the map, top line first. set: what is in level.json. D: distances.json
export function build(rows, set, D) {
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
  for (const [x, y] of find('I')) nodes.push({ type: 'knot', x0: x, x1: x, h: y })
  for (const [x, y] of find('+')) { // a chalk mark: a good place to cling to the rock beside it. low and top are the ends of that rock
    const side = solid(x + 1, y) ? 1 : solid(x - 1, y) ? -1 : 0; if (!side) continue
    let foot = y, top = y; while (foot > 0 && solid(x + side, foot - 1)) foot--; while (top < H && solid(x + side, top + 1)) top++
    nodes.push({ type: 'wall', x0: x, x1: x, h: y, side, foot, top: top + 1 })
  }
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
  // a trolley is two ledges, one at each end of its rail, and you ride from one to the other
  const carts = rails(rows); carts.forEach((c, k) => {
    const [p, q] = [[c.x0, c.y0], [c.x1, c.y1]].map(([x, y], end) => ({ type: 'ledge', cart: k + 1, end, x0: x / T, x1: (x + c.w) / T - 1, h: H - y / T }))
    nodes.push(p, q); p.rides = [q]; q.rides = [p]
  })
  // what is under column x, falling from height h
  const under = (x, h) => { for (let y = h - 1; y >= 0; y--) { if (at(x, y) === '~') return { water: true, h: y + 1 }; if (solid(x, y)) return { h: y + 1 } } return { h: 0 } }
  const nodeAt = (x, h) => nodes.find(n => x >= n.x0 && x <= n.x1 && (n.type === 'net' ? h >= n.low && h <= n.h : n.h === h))
  return { D, rows, set, W, H, at, solid, clear, nodes, carts, find, under, nodeAt }
}

const between = (a, b) => b.x0 > a.x1 ? [a.x1 + 1, b.x0 - 1] : a.x0 > b.x1 ? [b.x1 + 1, a.x0 - 1] : null
const width = g => g ? g[1] - g[0] + 1 : -1

// The easiest legal way from a to b, or null
export function move(L, a, b) {
  const D = L.D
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
    // too far to jump: one anchors, the other swings below them, and they launch together
    const tiny = a.x1 - a.x0 < 3 && L.clear(a.x0, a.x1, a.h - 6, a.h - 2) // a small foothold with nothing under it: the swinger can go right round
    return g && gap <= (tiny ? D.launchTiny : D.launchAcross) && up <= D.launchUp && up >= -4 && L.clear(...g, a.h - 5, a.h + D.headroom + 1) ? { kind: 'launch', gap, up } : null
  }
  const low = h => h - 6 // how far down a partner's feet swing below someone holding on at h
  if (a.type === 'ledge') {
    const top = b.type === 'net' ? Math.min(b.h, a.h + D.ringReach) : b.h, r = top - a.h
    const dx = g ? gap + 1 : 0, p = b.x0 > a.x1 ? a.x1 : b.x0 < a.x0 ? a.x0 : b.x0
    if (dx > (b.type === 'knot' ? D.ropeReach : b.type === 'ring' ? D.ringAcross : D.jumpAcross) || r < 1 || r > D.ringReach || (b.low ?? 0) > top) return null
    if (b.type === 'knot') return L.clear(p, b.x0, top - 2 < a.h ? a.h : top - 2, top) ? { kind: 'reach', gap: Math.max(0, dx - 1), up: r } : null
    return L.clear(p, p, a.h, top) && L.clear(p, b.x0, top - 2 < a.h ? a.h : top - 2, top) ? { kind: b.type === 'net' ? 'grip' : b.type === 'wall' ? 'latch' : 'reach', gap: Math.max(0, dx - 1), up: r } : null
  }
  if (a.type === 'wall') {
    if (b.type !== 'ledge') return null
    if (b.h === a.top && (a.side > 0 ? b.x0 === a.x0 + 1 : b.x1 === a.x0 - 1)) return up <= D.wallUp && L.clear(a.x0, a.x0, a.h, b.h + D.headroom - 1) ? { kind: 'climb', gap: 0, up } : null
    // or your partner swings across below you, under the end of a hanging rock
    return a.foot === a.h && g && gap <= D.wallToLedge && up <= -2 && up >= -7 && L.clear(...g, Math.max(low(a.h), 0), a.h - 1) ? { kind: 'land', gap, up } : null
  }
  if (b.type === 'wall' && a.type !== 'ledge') return null
  if (a.type === 'knot') return b.type === 'ledge' && g && gap <= D.ropeToLedge && up <= 0 && up >= -7 && L.clear(...g, a.h - 2, a.h) ? { kind: 'swing', gap, up } : null
  if (b.type === 'knot') return null
  if (b.type === 'ledge') {
    if (up > (a.type === 'net' ? 1 : D.ringToLedgeUp) || up < -7) return null
    const lim = a.type === 'net' ? D.jumpAcross : D.ringToLedge
    if (!g && a.type === 'ring') return b.h < a.h && L.clear(a.x0, a.x0, b.h, a.h) ? { kind: 'drop', gap: 0, up } : null
    return gap <= lim && (gap < 1 || L.clear(...g, a.type === 'net' ? Math.min(a.h - 2, b.h) : Math.max(low(a.h), 0), a.h)) ? { kind: 'land', gap: Math.max(0, gap), up } : null
  }
  if (a.owner && a.owner === b.owner) return null // the same player can't hold two rings in a row
  const dx = Math.abs(a.x0 - b.x0)
  return dx <= D.ringToRing && up <= D.ringToRingUp && up >= -4 && L.clear(a.x0, b.x0, Math.max(0, low(Math.min(a.h, b.h))), Math.max(a.h, b.h)) ? { kind: 'hold', gap: dx, up } : null
}

// Everywhere you can land by missing, from node a
export function falls(L, a) {
  const D = L.D, out = new Set(), reach = a.type === 'ledge' ? 7 : 6
  for (const [s, e] of [[a.x0, -1], [a.x1, 1]]) for (let k = a.type === 'ledge' ? 1 : 0; k <= reach; k++) {
    const x = s + e * k; if (x < 0 || x >= L.W || L.solid(x, a.h)) break
    const u = L.under(x, a.h); if (!u.water) { const n = L.nodeAt(x, u.h); if (n && n !== a) out.add(n) }
  }
  if (a.cart) { const b = a.rides[0]; for (let x = Math.min(a.x0, b.x0); x <= Math.max(a.x1, b.x1); x++) { const u = L.under(x, a.h); if (!u.water) { const n = L.nodeAt(x, u.h); if (n && n !== a && n !== b) out.add(n) } } } // you can fall off anywhere along the rail
  return out
}

// Every connection between places, worked out once
export function graph(L) {
  const out = new Map(L.nodes.map(n => [n, []])), into = new Map(L.nodes.map(n => [n, []])), far = 11
  const add = (a, b, drop) => { out.get(a).push([b, drop]); into.get(b).push([a, drop]) }
  for (const a of L.nodes) {
    for (const b of L.nodes) {
      if (!a.rides && (b.x0 - a.x1 > far || a.x0 - b.x1 > far || (b.low ?? b.h) - a.h > 5 || a.h - b.h > 40)) continue
      const m = move(L, a, b); if (m) add(a, b, m.kind === 'drop' ? Math.max(1, a.h - b.h) : 0)
    }
    for (const b of falls(L, a)) add(a, b, Math.max(1, a.h - b.h))
  }
  return { out, into }
}

// drops: true for any fall, false for none, or the longest fall allowed
export function spread(edges, from, drops) {
  const seen = new Set([from]), todo = [from]
  while (todo.length) for (const [b, drop] of edges.get(todo.pop())) if ((drops === true || drop <= (drops || 0)) && !seen.has(b)) { seen.add(b); todo.push(b) }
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
    else if (b.type !== 'ledge') { const u = L.under(b.x0, a.h); u.water ? wet = true : fall = a.h - u.h }
    steps.push({ a, b, ...m, fall, redo: wet ? i - 1 - fires : 0, wet })
  }
  return { steps, bad }
}

export function check(L, letters) {
  const D = L.D, bad = [], tell = [], say = p => JSON.stringify(p)
  if (L.rows.some(r => r.length !== L.W)) return { bad: ['every line of the map must be the same length'], tell }
  for (const r of L.rows) for (const c of r) if (letters && !letters.has(c)) bad.push(`unknown letter "${c}"`)
  const A = L.find('A'), B = L.find('B'), C = L.find('C'), F = L.find('F'), M = L.find('M')
  if (A.length !== 1 || B.length !== 1) bad.push('needs exactly one A and one B')
  if (F.length !== 1) bad.push('needs exactly one F, the last campfire')
  if (bad.length) return { bad, tell }
  const stuck = []
  const start = L.nodeAt(...A[0]), end = L.nodeAt(...F[0])
  if (!start || !L.nodeAt(...B[0])) bad.push('A and B must stand on something')
  for (const p of [...C, ...F, ...M]) if (!L.nodeAt(...p)) bad.push(`campfire or bottle at ${say(p)} is floating`)
  if (bad.length) return { bad, tell }
  L.carts.forEach((c, k) => { // a trolley needs a rail, and room above it for two heads
    const [p] = L.nodes.filter(n => n.cart === k + 1), q = p.rides[0], x = [Math.min(p.x0, q.x0), Math.max(p.x1, q.x1)], h = [Math.min(p.h, q.h), Math.max(p.h, q.h)], name = `the trolley at ${say([p.x0, p.h])}`
    if (c.ways !== 1) bad.push(`${name} must stand at one end of one rail`); if (p.x1 - p.x0 < 2) bad.push(`${name} is too small for two. Make it 3 wide`)
    if (!L.clear(x[0], x[1], h[0] - 1, h[1] + D.headroom - 1)) bad.push(`${name} runs into rock, or has too little room above it`)
  })
  if (bad.length) return { bad, tell }
  const web = graph(L), all = spread(web.out, start, true), climb = spread(web.out, start, false), home = spread(web.into, end, true), alive = spread(web.out, start, D.safeFall ?? true)
  if (!all.has(end)) bad.push('the last campfire can’t be reached')
  for (const p of C) if (!all.has(L.nodeAt(...p))) bad.push(`campfire at ${say(p)} can’t be reached`)
  let hidden = 0
  for (const p of M) { const n = L.nodeAt(...p); if (!all.has(n)) bad.push(`bottle at ${say(p)} can’t be reached`); else if (!alive.has(n)) bad.push(`the only way to the bottle at ${say(p)} is a fall that kills. Put it within ${D.safeFall} tiles of somewhere above it`); else if (!climb.has(n)) hidden++ }
  for (const n of all) if (!home.has(n)) stuck.push(n), bad.push(`you can get stuck at x ${n.x0} to ${n.x1}, height ${n.h}`)
  const r = route(L); bad.push(...r.bad)
  const s = r.steps, n = k => s.filter(m => m.kind === k).length, max = a => a.length ? Math.max(...a) : 0
  const falls = s.filter(m => m.fall).map(m => m.fall).sort((a, b) => a - b)
  tell.push(`${L.W} x ${L.H} tiles, ${s.length} moves on the main route: ${n('jump')} jumps, ${n('launch')} launches, ${n('swing')} swing ropes, ${s.filter(m => m.a.type === 'ring' || m.b.type === 'ring').length} on rings${n('grip') ? `, ${n('grip')} nets` : ''}${n('latch') ? `, ${n('latch')} walls to cling to` : ''}${n('ride') ? `, ${n('ride')} trolley rides` : ''}`)
  tell.push(`${C.length + 1} campfires, ${M.length} bottles${hidden ? `, ${hidden} found only by falling` : ''}`)
  tell.push(`longest fall ${max(falls)}${falls.length ? `, usual fall ${falls[falls.length >> 1]}` : ''}${s.some(m => m.wet) ? `, a splash costs up to ${max(s.map(m => m.redo))} moves` : ''}`)
  if (max(falls) > 20) bad.push(`a miss can cost ${max(falls)} tiles. Keep it under 20`)
  if (max(s.map(m => m.redo)) > 8) bad.push(`a splash costs ${max(s.map(m => m.redo))} moves. Add a campfire`)
  return { bad, tell, L, steps: s, stuck, end: all.has(end) }
}
