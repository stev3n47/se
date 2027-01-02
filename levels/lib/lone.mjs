// Can one player finish with their partner's body on the rope? This looks for a way, pressing the same buttons a player has.
// It keeps thousands of saved moments and tries presses from them until the survivor stands on a ledge further on, then does the same from there.
// A way found here means it is possible. It doesn't mean it is easy: a computer may retry each move thousands of times.
import { T, FEEL, copy, tick, world, begin, roll } from './physics.mjs'
import { build } from './core.mjs'
import { places, buttons } from './climber.mjs'
const random = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const still = { x: 0, jump: false, hold: false, pull: false }

/** From S0, find presses that make done(S) true. me: who is alive. score(S): bigger is further along. No press is shorter than 1/8 s */
export function search(W, S0, me, score, done, { most = 1e6, seed = 1 } = {}) {
  const R = random(seed), seen = new Map(), all = [], q12 = v => Math.floor(v / 12), q32 = v => Math.floor(v / 32); let ticks = 0, best = -1e9
  const key = S => { const p = S.p[me], o = S.p[1 - me], v = o.vx * o.vx + o.vy * o.vy; return `${q12(p.x)},${q12(p.y)},${p.hold}${p.on}|${q32(o.x - p.x)},${q32(o.y - p.y)}|${v < 3600 ? 0 : v < 62500 ? 1 : v < 202500 ? 2 : 3}${o.vx > 0 ? '+' : '-'}${hour(S)}` }
  // near a trolley, when you are there matters as much as where
  const hour = S => { const p = S.p[me]; let h = ''; for (const c of W.carts) if (p.x > Math.min(c.x0, c.x1) - 160 && p.x < Math.max(c.x0, c.x1) + c.w + 160 && p.y > Math.min(c.y0, c.y1) - 130 && p.y < Math.max(c.y0, c.y1) + 190) h += '|' + Math.floor(S.t % (2 * (c.go + FEEL.dock)) / 24); return h }
  const save = (S, from, press) => { // keep the quickest way to reach each kind of moment
    const k = key(S), len = from ? from.len + press.n : 0, c = seen.get(k); if (c && c.len <= len) return c
    const n = { S: copy(S), from, press, len, tried: c ? Math.min(c.tried, 3) : 0, far: score(S), at: c ? c.at : all.length }; seen.set(k, n); all[n.at] = n; if (n.far > best) best = n.far; return n }
  save(S0)
  while (ticks < most) {
    let from = null, w = -1e9; const push = R() < .75
    for (let i = 0; i < 24; i++) { const c = all[R() < .5 ? Math.floor(R() * all.length) : all.length - 1 - Math.floor(R() * R() * all.length)], v = -Math.log(c.tried + 1) * 1.2 + (push ? c.far * .25 : 0); if (v > w) { w = v; from = c } }
    from.tried++; let S = copy(from.S); roll(W, S.t)
    for (let m = 1 + Math.floor(R() * 6); m > 0; m--) {
      const p = S.p[me], r = R(), x = R() < .15 ? 0 : R() < .5 ? -1 : 1
      const calm = W.carts.length && p.on && R() < .3, q = calm ? { x: 0, jump: false, hold: R() < .5, pull: false } : p.hold ? r < .5 ? { x, jump: false, hold: true, pull: false } : r < .66 ? { x: 0, jump: false, hold: true, pull: true } : r < .93 ? { x, jump: true, hold: R() < .5, pull: false } : { x, jump: false, hold: false, pull: false }
        : p.on ? r < .4 ? { x, jump: false, hold: false, pull: false } : r < .75 ? { x, jump: true, hold: R() < .3, pull: false } : r < .9 ? { x, jump: false, hold: true, pull: false } : { x: 0, jump: false, hold: true, pull: true }
          : { x, jump: R() < .15, hold: r < .55, pull: false }
      const n = 8 + Math.floor(R() * R() * (calm ? 130 : q.pull ? 80 : 40)), both = me ? [still, q] : [q, still]; let lost = false
      for (let t = 1; t <= n; t++) { tick(W, S, both); ticks++; if (S.wet || S.over) { lost = true; break }
        if (done(S)) { const way = [{ q, n: t }]; for (let c = from; c.press; c = c.from) way.push(c.press); return { S, ticks, way: way.reverse(), len: from.len + t } } }
      if (lost) break; const c = save(S, from, { q, n }); from = c; S = copy(c.S)
    }
  }
  return { ticks, best }
}

/** The search tries presses at random, so what it finds is full of dithering. This drops and shortens every press that isn't needed */
function tidy(W, S0, me, way, done) {
  let ticks = 0, best = null
  const play = (w, k, S, n) => { // from press k on, starting at S with n ticks behind it. Gives up as soon as it is no quicker
    const at = []; S = copy(S); roll(W, S.t); for (; k < w.length; k++) { at.push(copy(S)); const both = me ? [still, w[k].q] : [w[k].q, still]; for (let t = 1; t <= w[k].n; t++) { tick(W, S, both); ticks++; n++; if (S.wet || S.over || best && n >= best.len) return null; if (done(S)) return { S, len: n, at, way: [...w.slice(0, k), { q: w[k].q, n: t }] } } } return null }
  const take = (k, w) => { const n = best.way.slice(0, k).reduce((a, v) => a + v.n, 0), r = play(w, k, best.at[k], n); if (!r) return false; best = { ...r, at: [...best.at.slice(0, k), ...r.at] }; return true }
  best = play(way, 0, S0, 0)
  for (let pass = 0, before = 1e9; pass < 3 && best.len < before; pass++) { before = best.len
    for (const many of [6, 3, 1]) for (let k = 0; k + many <= best.way.length;) if (!take(k, [...best.way.slice(0, k), ...best.way.slice(k + many)])) k++
    for (let k = 0; k < best.way.length; k++) for (const cut of [.5, .8]) { const v = best.way[k], n = Math.floor((v?.n ?? 0) * cut); if (n >= 5 && take(k, best.way.map((u, i) => i === k ? { q: u.q, n } : u))) break } }
  return { ...best, ticks }
}

/** Both drop out of the sky onto the start. One falls from 13 tiles and dies, the other from 10 and lives. me: who lives. Null if there is no room above */
export function drop(rows, me) {
  const W = world(rows), S = begin(W), up = 13 * T; for (const p of S.p) for (let y = 4; y < up + 44; y += 8) if (W.at(p.x - 7, p.y - y) || W.at(p.x + 7, p.y - y)) return null
  S.p.forEach((p, i) => { p.y -= i === me ? up - 3 * T : up; p.top = p.y; p.on = 0 }); const start = copy(S); let n = 0
  while (n < 300 && (n < 20 || S.p.some(p => !p.on || p.vx * p.vx > 9))) { tick(W, S, [still, still]); n++ }
  for (let i = 0; i < 50; i++) { tick(W, S, [still, still]); n++ } // a moment to take it in
  return S.p[1 - me].dead && !S.p[me].dead && !S.wet ? { start, S, n } : null
}

/** How dangerous is a level? Along the pair's climb, both let go in mid-air every third of a second. How many of those falls kill just one of them, how many kill both, and how many end in the water */
export function danger(rows, keys) {
  const W = world(rows), S = begin(W), o = { slips: 0, one: 0, both: 0, wet: 0 }
  for (let k = 0; k < keys.length / 4; k++) { if (k % 20 === 7 && S.p.some(p => !p.on)) { const s = copy(S); for (let t = 0; t < 420 && !s.wet && !s.over && (t < 60 || s.p.some(p => !p.on)); t++) tick(W, s, [still, still]); o.slips++; if (s.over) o.both++; else if (s.wet) o.wet++; else if (s.p.some(p => p.dead)) o.one++ } tick(W, S, buttons(keys, k)) }
  return o
}
const standing = (S, me, n) => { const p = S.p[me]; return n.kind === 'ledge' && p.on && (p.cart || 0) === (n.cart || 0) && Math.abs(p.y - n.y) < 1.5 && p.x > n.l - 7 && p.x < n.r + 7 }
/** The test pair climbs (keys: their buttons), and at some point both let go. Finds a slip that kills one of them and leaves the other on the route.
 *  Returns { k: when they let go, n: how long the fall takes, S, me: who lives, from: where on the route } or null */
export function slip(rows, set, D, keys, { after = 300, every = 9 } = {}) {
  const W = world(rows), N = places(W, build(rows, set, D)), S = begin(W)
  for (let k = 0; k < keys.length / 4; k++) {
    if (k > after && k % every === 0 && S.p.some(p => !p.on)) { const s = copy(S); let n = 0; while (n < 420 && !s.wet && !s.over && (n < 60 || s.p.some(p => !p.on || p.vx * p.vx > 9))) { tick(W, s, [still, still]); n++ } if (n < 420) for (let i = 0; i < 50; i++) { tick(W, s, [still, still]); n++ }
      const me = s.p[0].dead ? 1 : 0; let from = N.length - 2; while (from >= 0 && !standing(s, me, N[from])) from--; if (s.p[1 - me].dead && !s.over && !s.wet && n < 470 && from >= 0) return { k, n, S: s, me, from } }
    tick(W, S, buttons(keys, k)) }
  return null
}

/** One survivor, one body, a whole level. S: the moment they start from, if not the beginning. from: which place on the route they start at. Returns { ok, way, len, ... } or where they got stuck */
export function alone(rows, set, D, me, { most = 1e6, tries = 4, from = 0, seed = 1, S: S1 = null } = {}) {
  const W = world(rows), L = build(rows, set, D), N = places(W, L), S0 = S1 ? copy(S1) : begin(W); let S = S0, k = from, ticks = 0, len = 0; const way = [], legs = []
  const middle = n => n.kind === 'ledge' ? [(n.n.x0 + n.n.x1 + 1) / 2 * T, W.PH - n.n.h * T] : n.kind === 'ring' ? [W.rings[n.id].x, W.rings[n.id].y + 44] : n.kind === 'knot' ? [W.knots[n.id].x, W.knots[n.id].y + W.knots[n.id].r + 44] : [(n.n.x0 + .5) * T, W.PH - n.n.h * T], P = N.map(middle)
  roll(W, S.t); if (from && !S1) S.p.forEach((p, i) => { const n = N[from]; p.x = Math.min(n.r - 8, n.l + 10 + (i === me ? 14 : 0)); p.y = p.top = n.y })
  S.p[1 - me].dead = 1; const start = copy(S), on = (s, n) => standing(s, me, n), where = s => { for (let i = N.length - 1; i > k; i--) if ((!N[i].cart || N[i].cart !== N[k].cart) && on(s, N[i])) return i; return 0 }
  while (k < N.length - 1) {
    let e = k + 1; while (N[e].kind !== 'ledge' || N[e].cart && N[e].cart === N[k].cart) e++ // riding along is part of the next move
    const pts = P.slice(k, e + 1), upTo = [0]; for (let i = 1; i < pts.length; i++) upTo.push(upTo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const score = s => { const p = s.p[me]; let b = -1e9; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], dx = pts[i][0] - x0, dy = pts[i][1] - y0, u = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.y - y0) * dy) / (dx * dx + dy * dy || 1))); b = Math.max(b, (upTo[i - 1] + (upTo[i] - upTo[i - 1]) * u - Math.max(0, Math.hypot(p.x - x0 - dx * u, p.y - y0 - dy * u) - 48)) / T) } return b }
    const there = s => s.p[me].on && Math.abs(s.p[me].vx) < 80 && where(s) > 0, kinds = N.slice(k, e + 1).map(n => n.kind).join(' > '); let r; for (let n = 0; n < tries && !r?.S; n++) { r = search(W, S, me, score, there, { most: most * (n + 1), seed: seed + k + n * 1000 }); ticks += r.ticks } // stuck? Look again, longer, in a different order
    if (!r.S) return { ok: false, at: k, of: N.length - 1, kinds, places: N.slice(k, e + 1).map(n => n.n), ticks, len, way, legs, start }
    const t = tidy(W, S, me, r.way, there); ticks += t.ticks; S = t.S; len += t.len; way.push(...t.way); legs.push({ kinds, ticks: r.ticks, len: t.len }); roll(W, S.t); k = where(S)
  }
  return { ok: true, ticks, len, way, legs, start }
}
/** the survivor's presses as a recording, four numbers per tick like the test pair's. Climber 1 - me presses nothing */
export const record = (way, me) => { const o = []; for (const { q, n } of way) { const v = [q.x, (q.jump ? 1 : 0) + (q.hold ? 2 : 0) + (q.pull ? 4 : 0)], k = me ? [0, 0, ...v] : [...v, 0, 0]; for (let t = 0; t < n; t++) o.push(...k) } return o }
