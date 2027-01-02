// A test pair. They only press the same buttons a player has (left, right, jump, hold, pull) and have to get to the end with the real physics.
// Before each move they try it in their heads: copy the world, play it out, and keep the first way that works.
import { FEEL, T, copy, tick, hangs, begin, roll } from './physics.mjs'
const abs = Math.abs, sign = v => v > 0 ? 1 : v < 0 ? -1 : 0, clamp = (v, a, b) => v < a ? a : v > b ? b : v

/** places from core.mjs, in pixels. A trolley is a ledge that moves: l, r and y are where it is right now */
export function places(W, L) {
  const board = n => { const c = W.carts[n.cart - 1]; return { kind: 'ledge', cart: n.cart, end: n.end, n, get l() { return c.x }, get r() { return c.x + c.w }, get y() { return c.y } } }
  const at = n => n.cart ? board(n) : n.type === 'ledge' ? { kind: 'ledge', l: n.x0 * T, r: (n.x1 + 1) * T, y: W.PH - n.h * T, n } : n.type === 'ring' ? { kind: 'ring', id: W.rings.findIndex(r => r.x === (n.x0 + .5) * T && r.y === W.PH - n.h * T - 12), n } : n.type === 'knot' ? { kind: 'knot', id: W.knots.findIndex(k => k.x === (n.x0 + .5) * T && k.y + k.r === W.PH - n.h * T - 12), n } : n.type === 'wall' ? { kind: 'wall', side: n.side, x: n.side > 0 ? (n.x0 + 1) * T - 8 : n.x0 * T + 8, y: W.PH - n.h * T - 12, n } : { kind: 'net', x: (n.x0 + .5) * T, top: W.PH - (n.h + 1) * T, low: W.PH - n.low * T, n }
  return L.set.route.map(([x, h]) => at(L.nodeAt(x, h))).filter((p, i, a) => !i || p.n !== a[i - 1].n)
}
const mid = p => p.kind === 'ledge' ? (p.l + p.r) / 2 : p.x
const still = { x: 0, jump: false, hold: false }, reel = { x: 0, jump: false, hold: false, pull: true }, onto = (p, b) => p.on && abs(p.y - b.y) < 1.5 && p.x > b.l - 7 && p.x < b.r + 7

// ---- how to do each move. Every function returns the buttons for one climber, this instant
// left and right are on or off, like the buttons on a phone. On the ground they let go early enough to stop on the spot
const steer = (p, x) => { if (p.on) { const d = x - p.x, v = p.vx; return abs(d) < (p.ice ? 5 : 2) || d * v > 0 && abs(d) < v * v / (p.ice ? 2 * FEEL.stop * FEEL.glide : 4400) + 1.5 ? 0 : sign(d) } const d = x - (p.x + p.vx * .10); return abs(d) < 4 ? 0 : sign(d) }
/** run up, jump near the edge, steer to a spot. o: off (px before the edge), hold (how long to hold jump), run (run-up), aim (where to land), grab */
function hop(S, i, m, o, a, s, spot, grab) {
  const p = S.p[i]; m.t = (m.t ?? 0) + 1
  if (!m.up) { const edge = s > 0 ? a.r : a.l, go = edge - s * o.off; if (o.run && !m.back) { const x = clamp(go - s * o.run, a.l + 6, a.r - 6); if (abs(p.x - x) > 4 && m.t < 90) return { x: steer(p, x), jump: false, hold: false }; m.back = 1 } if ((go - p.x) * s > 0) return { x: s, jump: false, hold: false }; m.up = 1; m.j = 0 }
  m.j++; if (p.on && m.j > 6) return { x: steer(p, spot(S)), jump: false, hold: false }
  return { x: steer(p, spot(S)), jump: m.j <= o.hold, hold: !!grab && m.j > 7 }
}
/** push a swing the way it is already going. s: which way to start, or to insist on once it is time to go */
const pump = (S, i, s) => { const p = S.p[i], o = S.p[1 - i], dx = p.x - o.x, dy = p.y - o.y, turn = p.vx * dy - p.vy * dx; return abs(p.vx) + abs(p.vy) < 14 ? s : sign(turn) || s }
/** step off, hang from your partner, build up the swing, and land on b or grab the next ring */
function sway(S, i, m, o, a, s, b, W) {
  const p = S.p[i]; m.t = (m.t ?? 0) + 1
  if (a && !m.up) { const go = (s > 0 ? a.r : a.l) - s * o.off; if ((go - p.x) * s > 0) return { x: s, jump: false, hold: false }; m.up = 1; m.j = 0 }
  m.j = (m.j ?? 0) + 1; const far = b.kind === 'ledge' ? (s > 0 ? b.l : b.r) : W.rings[b.id].x
  if (p.on && b.kind === 'ledge' && onto(p, b)) return { x: steer(p, far + s * 16), jump: false, hold: false }
  const near = (far - p.x) * s < 40, x = !hangs(W, S, i) ? s : near && p.vx * s > -30 ? s : pump(S, i, s)
  const close = b.kind === 'ring' && abs(W.rings[b.id].x - p.x) < 26 && abs(W.rings[b.id].y + 44 - p.y) < 30
  return { x, jump: a ? m.j <= o.hold : false, hold: close }
}
const HOP = []; for (const run of [0, 34, 60]) for (const off of [5, 12, 20, 2]) for (const hold of [30, 13, 8, 4]) HOP.push({ off, run, hold })
const quick = HOP.filter(o => o.run === 0)

/** jump 1, hold 2, pull 4 */
const bits = q => (q.jump ? 1 : 0) + (q.hold ? 2 : 0) + (q.pull ? 4 : 0)
/** the buttons at tick k of a recording */
export const buttons = (keys, k) => [0, 2].map(o => { const f = keys[k * 4 + o + 1] | 0; return { x: keys[k * 4 + o] || 0, jump: (f & 1) > 0, hold: (f & 2) > 0, pull: (f & 4) > 0 } })

/** plays a move out from S. act(S, memory, option) gives both climbers' buttons. Returns the buttons pressed, or null */
function tryAll(W, S, options, act, done, most = 420, quickest = false) { let best = null; for (const o of options) { if (best) most = best.keys.length / 4 - 1; const s = copy(S), m = {}, keys = []; roll(W, s.t); for (let t = 0; t < most; t++) { const q = act(s, m, o); keys.push(q[0].x, bits(q[0]), q[1].x, bits(q[1])); tick(W, s, q); if ((s.wet || s.p[0].dead || s.p[1].dead) || o.stop?.(s, m)) break; if (done(s, m)) { if (!quickest) return { keys, S: s }; best = { keys, S: s }; break } } } return best }
const both = (i, a, b) => i === 0 ? [a, b] : [b, a], brace = { x: 0, jump: false, hold: true }

/** what the partner does meanwhile: step up to the edge once you have gone, then hold on (or just stand, if you are going down) */
const follow = (S, j, a, s, hold) => { const p = S.p[j], x = clamp((s > 0 ? a.r : a.l) - s * 9, a.l + 7, a.r - 7), gone = !S.p[1 - j].on; if (p.hold === 1) return brace; if (gone && p.on && abs(p.x - x) > 3) return { x: steer(p, x), jump: false, hold: false }; return hold && gone ? brace : still }

export class Pair {
  constructor(W, L, dice) { this.W = W; this.L = L; this.nodes = places(W, L); this.S = begin(W); this.k = 0; this.lead = 0; this.keys = []; this.log = []; this.d = dice; this.failed = null }
  /** commit a planned move */
  take(r, what) { if (!r) { this.why = `${what} after ${this.log.slice(-3).map(l => l[0]).join(', ')}`; this.stuck = this.S; return false } for (const k of r.keys) this.keys.push(k); this.S = r.S; this.log.push([what, this.keys.length / 4]); return true }
  walk(i, x0, j, y0) { // both can stroll at once. x0 and y0: where to, or a function that says so, on a trolley
    const spot = v => typeof v === 'function' ? v() : v, near = s => abs(s.p[i].x - spot(x0)) < 3 && abs(s.p[i].vx) < 12 && (j === undefined || abs(s.p[j].x - spot(y0)) < 3 && abs(s.p[j].vx) < 12)
    roll(this.W, this.S.t); if (near(this.S)) return true
    return this.take(tryAll(this.W, this.S, [{}], s => both(i, { x: steer(s.p[i], spot(x0)), jump: false, hold: false }, j === undefined ? (s.p[1 - i].hold ? brace : still) : { x: steer(s.p[j], spot(y0)), jump: false, hold: false }), near, 400), 'walk')
  }
  /** both stand still for n steps */
  idle(n) { return n < 1 || this.take(tryAll(this.W, this.S, [{}], () => [still, still], (S, m) => (m.n = (m.n ?? 0) + 1) >= n, n + 1), 'wait') }
  /** how many steps until trolley c comes to rest at this end of its rail. Just now counts too */
  due(c, end) { const leg = c.go + FEEL.dock, k = this.S.t % (2 * leg), at = end ? leg : 0, d = at - k; return Math.round(d < -FEEL.dock * .4 ? d + 2 * leg : d) }
  /** a step that begins or ends on a trolley: wait for it, and go a little before it stops, or a little after */
  timed(p, go) {
    const d = this.due(this.W.carts[p.cart - 1], p.end), S0 = this.S, n = this.keys.length, l = this.log.length
    for (const early of [20, 40, 0, 60, -15, 80, -30]) { if (d < early && early > 0) continue; if (this.idle(d - early) && go()) return true; this.S = S0; this.keys.length = n; this.log.length = l }
    return false
  }
  /** ride along: get ready near the edge you will leave from, and stand still until it is nearly there */
  ride(b, next) {
    const s = !next || next.cart === b.cart ? 0 : sign((next.n.x0 + next.n.x1) - (b.n.x0 + b.n.x1)), x = q => () => s ? (s > 0 ? b.r : b.l) - s * q : (b.l + b.r) / 2 + q - 22, i = this.lead
    return this.walk(i, x(14), 1 - i, x(34)) && this.idle(this.due(this.W.carts[b.cart - 1], b.end) - 90) && (this.log.push(['ride', this.keys.length / 4]), true)
  }
  /** plans one step of the route. False if there is no way */
  next() {
    const N = this.nodes, a = N[this.k]; if (this.k >= N.length - 1) return null
    if (a.cart && N[this.k + 1].cart === a.cart) { if (this.ride(N[this.k + 1], N[this.k + 2])) { this.k++; return true } this.failed = [a.n, N[this.k + 1].n]; return false }
    const wide = p => p.kind === 'ledge' ? { l: p.n.x0 * T, r: (p.n.x1 + 1) * T } : p
    let e = this.k + 1; while (N[e].kind !== 'ledge') e++; const b0 = N[e], via = N.slice(this.k + 1, e), t = via[0]
    const s = (({ l: al, r: ar }, { l: bl, r: br }) => t && t.kind !== 'net' && t.kind !== 'wall' ? sign((t.kind === 'ring' ? this.W.rings : this.W.knots)[t.id].x - (al + ar) / 2) : t ? sign(t.x - (al + ar) / 2) : bl >= ar - 1 ? 1 : br <= al + 1 ? -1 : abs(al - bl) + abs(ar - bl) < 0 ? 1 : (ar > br ? -1 : 1) * (ar > br && al < bl ? 1 : ar > br ? -1 : 1))(wide(a), wide(b0))
    const order = t?.kind === 'ring' && this.W.rings[t.id].who >= 0 ? [this.W.rings[t.id].who] : [this.lead, 1 - this.lead]
    for (const i of order) { const save = [this.S, this.keys.length, this.log.length]; if (b0.cart ? this.timed(b0, () => this.step(a, b0, via, i, s)) : a.cart ? this.timed(a, () => this.step(a, b0, via, i, s)) : this.step(a, b0, via, i, s)) { this.k = e; this.lead = this.d && this.d.chance(30) ? i : 1 - i; return true } this.S = save[0]; this.keys.length = save[1]; this.log.length = save[2] }
    this.failed = [a.n, ...via.map(v => v.n), b0.n]; return false
  }
  step(a, b, via, i, s) {
    const j = 1 - i, W = this.W, room = Math.max(10, Math.min(30, a.r - a.l - 20)), inA = q => () => clamp((s > 0 ? a.r : a.l) - s * q, a.l + 7, a.r - 7)
    if (!this.walk(i, inA(14), j, inA(14 + room))) return false
    if (!via.length) return this.hopBoth(a, b, i, s)
    const k = via[0].kind; if (k === 'wall') return b.n.h === via[0].n.top && (via[0].side > 0 ? b.n.x0 === via[0].n.x0 + 1 : b.n.x1 === via[0].n.x0 - 1) ? this.wall(a, b, via[0], i, s) : this.rings(a, b, via, i, s); return k === 'ring' ? this.rings(a, b, via, i, s) : k === 'knot' ? this.knot(a, b, via[0], i, s) : this.net(a, b, via[0], i, s)
  }
  hopBoth(a, b, i, s) {
    roll(this.W, this.S.t); const W = this.W, j = 1 - i, up = a.y - b.y, gap = s > 0 ? b.l - a.r : a.l - b.r, inn = q => s > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8), wide = b.r - b.l, one = () => inn(Math.min(34, wide - 10)), two = () => inn(12)
    const tight = Math.hypot(Math.max(0, gap) + 20, up) > FEEL.rope - 8, S0 = this.S, n = this.keys.length, l = this.log.length, back = () => { this.S = S0; this.keys.length = n; this.log.length = l; return false }
    const together = () => { const o = []; for (const lag of [0, 4, 9, 15]) for (const h of HOP) if (h.run < 40 && h.hold > 7) o.push({ ...h, lag }); return this.take(tryAll(W, this.S, o, (S, m, q) => { m.a ??= {}; m.b ??= {}; m.n = (m.n ?? 0) + 1; return both(i, hop(S, i, m.a, q, a, s, one, 0), m.n > q.lag ? hop(S, j, m.b, q, a, s, two, 0) : still) }, S => onto(S.p[i], b) && onto(S.p[j], b) && abs(S.p[i].vx) < 80 && abs(S.p[j].vx) < 80, 240), 'jump together') }
    const apart = () => {
      const go = (who, spot, mate) => tryAll(W, this.S, HOP, (S, m, o) => both(who, hop(S, who, m, o, a, s, spot, 0), typeof mate === 'function' ? mate(S) : mate), S => onto(S.p[who], b) && abs(S.p[who].vx) < 70, 260), hold = up >= 0 ? brace : still
      if (!this.take(go(i, one, S => follow(S, j, a, s, up >= 0)), 'jump')) return back()
      if (up >= 48 && this.d?.chance(55)) { const S1 = this.S, n1 = this.keys.length, l1 = this.log.length; if (this.walk(i, () => inn(13)) && this.pull(i, b, s)) return true; this.S = S1; this.keys.length = n1; this.log.length = l1 } // sometimes the second one is pulled up instead
      return this.take(go(j, two, hold), 'jump') || back()
    }
    if (gap > T * 3.2 && this.launch(a, b, i, s)) return true; back()
    return tight || this.d?.chance(20) ? together() || back() || apart() || this.launch(a, b, i, s) : apart() || together()
  }
  /** i anchors, j hangs and builds up a swing. At the right moment i jumps, and the swing carries both. ready: i already holds a ring or a wall */
  launch(a, b, i, s, ready) {
    const W = this.W, j = 1 - i, S0 = this.S, n = this.keys.length, l = this.log.length, back = () => { this.S = S0; this.keys.length = n; this.log.length = l; return false }
    const edge = q => () => clamp((s > 0 ? a.r : a.l) - s * q, a.l + 7, a.r - 7); if (!ready && !this.walk(i, edge(9), j, edge(26))) return back()
    const S = copy(this.S), keys = [], good = b.kind === 'ledge', spot = q => s > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8), press = q => { keys.push(q[0].x, bits(q[0]), q[1].x, bits(q[1])); tick(W, S, q) }
    const fly = from => { // let go now, and see where both end up
      const R = copy(from), k = []; roll(W, R.t); for (let t = 0; t < 190; t++) { const go = (w, x) => { const p = R.p[w]; return p.on && onto(p, b) ? { x: steer(p, x), jump: false, hold: w === j || t > 20 } : { x: s, jump: w === i && t < 28, hold: false } }, q = both(i, go(i, spot(12)), go(j, spot(30))); k.push(q[0].x, bits(q[0]), q[1].x, bits(q[1])); tick(W, R, q); if ((R.wet || R.p[0].dead || R.p[1].dead)) return null
        if (onto(R.p[i], b) && onto(R.p[j], b) && abs(R.p[i].vx) < 90 && abs(R.p[j].vx) < 90) return { keys: k, S: R }
        if (onto(R.p[j], b) && abs(R.p[j].vx) < 60 && !R.p[i].on && hangs(W, R, i)) return { keys: k, S: R, low: 1 }
        if (R.p[i].on && !onto(R.p[i], b) && t > 40 || R.p[j].on && !onto(R.p[j], b)) return null } return null }
    if (!good) return back(); let last = null, streak = 0, plain = null
    const go = r => { for (const v of r.f.keys) r.keys.push(v); this.S = r.f.S; for (const v of r.keys) this.keys.push(v); this.log.push(['launch', this.keys.length / 4]); return r.f.low ? this.pull(j, b, s) || back() : true }
    for (let t = 0; t < 620; t++) { roll(W, S.t)
      const p = S.p[j]; if (p.on && t > 90 || (S.wet || S.p[0].dead || S.p[1].dead) || !S.p[i].hold && ready) break
      if (t > 30 && t % 2 === 0 && hangs(W, S, j) && p.vx * s > 40) { const f = fly(S); if (f && f.low) plain ??= { f, keys: keys.slice() }; if (f && !f.low) { if (++streak >= 3) return go(last); last = { f, keys: keys.slice() } } else { streak = 0; last = null } } // only when a slightly early or late press works too
      press(both(i, brace, { x: hangs(W, S, j) ? pump(S, j, s) : s, jump: false, hold: false }))
    }
    return plain ? go(plain) : back()
  }
  rings(a, b, via, i, s) { // one holds, the other swings underneath, turn by turn
    const W = this.W, R = v => v.kind === 'wall' ? v : W.rings[v.id], got = via[0].kind === 'wall' ? 5 : 2; let who = i
    if (!this.take(tryAll(W, this.S, HOP, (S, m, o) => both(who, hop(S, who, m, o, a, s, () => R(via[0]).x, 1), follow(S, 1 - who, a, s, false)), S => S.p[who].hold === got, 200), got === 5 ? 'cling' : 'grab ring')
      && !this.take(tryAll(W, this.S, HOP, (S, m, o) => both(who, hop(S, who, m, o, a, s, () => R(via[0]).x, 1), { x: s, jump: false, hold: false }), S => S.p[who].hold === got && hangs(W, S, 1 - who), 200), 'go along')) return false // too far for the rope? Then the partner runs off the ledge with them
    let from = [a, via[0]]; const slipped = S => got === 5 && !S.p[i].hold, sw = [], free0 = [{ off: 0, hold: 0, stop: slipped }]; for (const off of [3, 16]) for (const hold of [0, 9, 30]) sw.push({ off, hold, stop: slipped })
    for (let n = 1; n <= via.length; n++) { // the free one swings past the holder to the next ring, or to the far side
      const free = 1 - who, to = via[n] ?? b, ground = from[0].kind === 'ledge' ? from[0] : null
      const r = tryAll(W, this.S, ground ? sw : free0, (S, m, o) => both(free, sway(S, free, m, o, ground, s, to, W), brace), S => to.kind === 'ring' ? S.p[free].hold === 2 && S.p[free].ref === to.id : onto(S.p[free], b) && abs(S.p[free].vx) < 90, 900, got === 5)
      if (!r && to === b && this.launch(ground ?? a, b, who, s, true)) return true // too far to land from the swing: let go together
      if (!this.take(r, 'swing')) return false
      if (to === b) { // now the holder follows: leap, or swing from the partner
        const x = () => s > 0 ? b.l + 12 : b.r - 12; this.walk(free, () => s > 0 ? Math.min(b.r - 8, b.l + 40) : Math.max(b.l + 8, b.r - 40))
        const leap = tryAll(W, this.S, [{ x: s }, { x: s, wait: 1 }], (S, m, o) => { m.t = (m.t ?? 0) + 1; const p = S.p[who]; return both(who, { x: m.t < 3 ? s : steer(p, x()), jump: m.t >= 2 && m.t < 30, hold: m.t < 3 }, brace) }, S => onto(S.p[who], b), 260)
        if (this.take(leap, 'leap')) return true
        return this.take(tryAll(W, this.S, [{ off: 0, hold: 0 }], (S, m, o) => { const p = S.p[who]; m.n = (m.n ?? 0) + 1; return both(free, m.n > 40 && !p.on && S.p[free].hold === 1 ? reel : brace, sway(S, who, m, o, null, s, b, W)) }, S => onto(S.p[who], b), 700), 'pull up')
      }
      from = [via[n - 1], to]; who = free
    }
  }
  wall(a, b, v, i, s) { // taller than the rope: both cling, one goes over the top from there, then pulls the other up
    const W = this.W, j = 1 - i, inn = q => v.side > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8)
    const stick = (who, mate, most = 1e9) => tryAll(W, this.S, HOP, (S, m, q) => { const h = hop(S, who, m, q, a, s, () => v.x + v.side * 6, 1), p = S.p[who]; return both(who, p.hold === 5 ? brace : { ...h, hold: h.hold && p.vy > -50 }, typeof mate === 'function' ? mate(S) : mate) }, S => S.p[who].hold === 5 && S.p[who].y < most, 200)
    const over = (who, x, mate) => tryAll(W, this.S, [{ rest: 3 }, { rest: 14 }], (S, m, q) => { const p = S.p[who]; m.c = (m.c ?? 0) + 1; return both(who, p.on && p.y < b.y + 2 ? { x: steer(p, x), jump: false, hold: false } : { x: v.side, jump: m.c > q.rest && m.c < q.rest + 34, hold: m.c <= q.rest }, mate) }, S => onto(S.p[who], b) && abs(S.p[who].vx) < 80, 200)
    if (!this.take(stick(i, S => follow(S, j, a, s, false)), 'cling')) return false
    if (a.y - b.y > FEEL.rope - 14 && !this.take(stick(j, brace, b.y + FEEL.rope - 12), 'cling')) return false
    if (!this.take(over(i, inn(13), this.S.p[j].hold === 5 ? brace : still), 'climb wall')) return false
    const S0 = this.S, n = this.keys.length, l = this.log.length; if (this.pull(i, b, v.side)) return true
    this.S = S0; this.keys.length = n; this.log.length = l; return this.S.p[j].hold === 5 && this.take(over(j, inn(12), brace), 'climb wall')
  }
  knot(a, b, v, i, s) { // both take the swing rope, build it up, and leap together
    const W = this.W, j = 1 - i, spot = S => S.knots[v.id].x
    if (!this.take(tryAll(W, this.S, HOP, (S, m, o) => both(i, hop(S, i, m, o, a, s, spot, 1), follow(S, j, a, s, false)), S => S.p[i].hold === 4, 200), 'grab rope')) return false
    const w = []; for (let wait = 0; wait < 130; wait += 7) for (const o of quick) w.push({ ...o, wait })
    if (!this.take(tryAll(W, this.S, w, (S, m, o) => { m.w = (m.w ?? 0) + 1; return both(i, brace, m.w <= o.wait ? still : hop(S, j, m, o, a, s, spot, 1)) }, S => S.p[j].hold === 4 && S.p[i].hold === 4, 330), 'grab rope')) return false
    const o = []; for (const far of [.45, .55, .35, .65, .28, .75]) for (const lag of [0, 5, 12]) o.push({ far, lag })
    const wide = b.r - b.l, x1 = s > 0 ? b.l + Math.min(38, wide - 9) : b.r - Math.min(38, wide - 9), x2 = s > 0 ? b.l + 11 : b.r - 11, K = W.knots[v.id]
    const act = (S, m, q) => { const k = S.knots[v.id]; if (!m.go) { const ready = (k.x - K.x) * s > q.far * K.r && k.vx * s > 20; if (ready) m.go = 1; else return both(i, { x: sign(k.vx) || s, jump: false, hold: true }, { x: sign(k.vx) || s, jump: false, hold: true }) } m.go++; const B = (n, x, d) => m.go < 2 + d ? { x: s, jump: false, hold: true } : { x: S.p[n].hold === 4 ? s : steer(S.p[n], x), jump: true, hold: S.p[n].hold === 4 }; return both(i, B(i, x1, 0), B(j, x2, q.lag)) }
    if (this.take(tryAll(W, this.S, o, act, S => onto(S.p[i], b) && onto(S.p[j], b), 900), 'swing across')) return true
    // or one lands first and pulls the other up
    if (!this.take(tryAll(W, this.S, o, act, S => onto(S.p[i], b) && !S.p[j].on && S.p[i].vx * s < 90 || onto(S.p[j], b) && !S.p[i].on, 900), 'swing across')) return false
    const top = onto(this.S.p[i], b) ? i : j; return this.take(tryAll(W, this.S, [{}], (S, m) => { m.n = (m.n ?? 0) + 1; return both(top, S.p[top].hold === 1 && m.n > 18 ? reel : brace, { x: s, jump: false, hold: false }) }, S => onto(S.p[1 - top], b), 500), 'pull up')
  }
  net(a, b, v, i, s) { // side by side, because the rope is shorter than the net
    const W = this.W, j = 1 - i, toward = sign((b.l + b.r) / 2 - v.x) || s, inn = q => toward > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8)
    const climb = (S, who, m, q, x) => { const p = S.p[who]; if (p.on && onto(p, b)) return { x: steer(p, x), jump: false, hold: true }; if (!m.on) { if (p.hold === 3) { m.on = 1; m.c = 0 } else return hop(S, who, m, q, a, s, () => v.x, 1) }
      m.c++; if (p.y < b.y - 1 && !p.hold) return { x: steer(p, x), jump: false, hold: false }; if (p.hold === 3) { m.rest = (m.rest ?? 0) + 1; const go = m.rest > q.rest; if (go) m.rest = 0; return { x: 0, jump: go, hold: true } } if (p.on) return { x: steer(p, x), jump: false, hold: false }
      const last = p.y - 62 < b.y; return { x: last ? (p.y < b.y + 8 ? toward : 0) : 0, jump: true, hold: !last && p.vy > -120 } }
    const o = []; for (const lag of [8, 0, 18, 30]) for (const rest of [9, 16]) for (const h of quick) o.push({ ...h, lag, rest })
    return this.take(tryAll(W, this.S, o, (S, m, q) => { m.a ??= {}; m.b ??= {}; m.n = (m.n ?? 0) + 1; return both(i, climb(S, i, m.a, q, inn(32)), m.n > q.lag ? climb(S, j, m.b, q, inn(12)) : still) }, S => onto(S.p[i], b) && onto(S.p[j], b) && abs(S.p[i].vx) < 80 && abs(S.p[j].vx) < 80, 700), 'climb net')
  }
  /** i stands on b and pulls the other one up */
  pull(i, b, toward) { const j = 1 - i; return this.take(tryAll(this.W, this.S, [{}, { out: 1 }], (S, m, o) => { m.n = (m.n ?? 0) + 1; const p = S.p[j]; return both(i, S.p[i].hold === 1 && m.n > 5 ? reel : brace, { x: o.out && p.y > b.y + 50 ? 0 : toward, jump: false, hold: false }) }, S => onto(S.p[j], b), 420), 'pull up') }
  /** plan the whole level. Returns true if they reach the end */
  run() { for (;;) { const r = this.next(); if (r === null) { const [x] = this.W.F ?? []; if (x) this.walk(0, x - 15, 1, x + 15); return true } if (!r) return false } }
}
