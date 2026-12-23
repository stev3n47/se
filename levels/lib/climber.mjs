// A test pair. They only press the same buttons a player has (left, right, jump, hold, pull) and have to get to the end with the real physics.
// Before each move they try it in their heads: copy the world, play it out, and keep the first way that works.
import { FEEL, T, copy, tick, gap, begin } from './physics.mjs'
const abs = Math.abs, sign = v => v > 0 ? 1 : v < 0 ? -1 : 0, clamp = (v, a, b) => v < a ? a : v > b ? b : v

/** places from core.mjs, in pixels */
export function places(W, L) {
  const at = n => n.type === 'ledge' ? { kind: 'ledge', l: n.x0 * T, r: (n.x1 + 1) * T, y: W.PH - n.h * T, n } : n.type === 'ring' ? { kind: 'ring', id: W.rings.findIndex(r => r.x === (n.x0 + .5) * T && r.y === W.PH - n.h * T - 12), n } : n.type === 'knot' ? { kind: 'knot', id: W.knots.findIndex(k => k.x === (n.x0 + .5) * T && k.y + k.r === W.PH - n.h * T - 12), n } : n.type === 'wall' ? { kind: 'wall', side: n.side, x: n.side > 0 ? (n.x0 + 1) * T - 8 : n.x0 * T + 8, y: W.PH - n.h * T - 12, n } : { kind: 'net', x: (n.x0 + .5) * T, top: W.PH - (n.h + 1) * T, low: W.PH - n.low * T, n }
  return L.set.route.map(([x, h]) => at(L.nodeAt(x, h))).filter((p, i, a) => !i || p.n !== a[i - 1].n)
}
const mid = p => p.kind === 'ledge' ? (p.l + p.r) / 2 : p.x
const still = { x: 0, jump: false, hold: false }, reel = { x: 0, jump: false, hold: false, pull: true }, onto = (p, b) => p.on && abs(p.y - b.y) < 1.5 && p.x > b.l - 7 && p.x < b.r + 7

// ---- how to do each move. Every function returns the buttons for one climber, this instant
// left and right are on or off, like the buttons on a phone. On the ground they let go early enough to stop on the spot
const steer = (p, x) => { if (p.on) { const d = x - p.x, v = p.vx; return abs(d) < 2 || d * v > 0 && abs(d) < v * v / 4400 + 1.5 ? 0 : sign(d) } const d = x - (p.x + p.vx * .10); return abs(d) < 4 ? 0 : sign(d) }
/** run up, jump near the edge, steer to a spot. o: off (px before the edge), hold (how long to hold jump), run (run-up), aim (where to land), grab */
function hop(S, i, m, o, a, s, spot, grab) {
  const p = S.p[i]; m.t = (m.t ?? 0) + 1
  if (!m.up) { const edge = s > 0 ? a.r : a.l, go = edge - s * o.off; if (o.run && !m.back) { const x = clamp(go - s * o.run, a.l + 6, a.r - 6); if (abs(p.x - x) > 4 && m.t < 90) return { x: steer(p, x), jump: false, hold: false }; m.back = 1 } if ((go - p.x) * s > 0) return { x: s, jump: false, hold: false }; m.up = 1; m.j = 0 }
  m.j++; if (p.on && m.j > 6) return { x: steer(p, spot(S)), jump: false, hold: false }
  return { x: steer(p, spot(S)), jump: m.j <= o.hold, hold: !!grab && m.j > 7 }
}
/** hang from your partner and pump, always pushing the way you are already going */
function sway(S, i, m, o, a, s, b, W) {
  const p = S.p[i]; m.t = (m.t ?? 0) + 1
  if (a && !m.up) { const go = (s > 0 ? a.r : a.l) - s * o.off; if ((go - p.x) * s > 0) return { x: s, jump: false, hold: false }; m.up = 1; m.j = 0 }
  m.j = (m.j ?? 0) + 1; const far = b.kind === 'ledge' ? (s > 0 ? b.l : b.r) : W.rings[b.id].x
  if (p.on && b.kind === 'ledge' && onto(p, b)) return { x: steer(p, far + s * 16), jump: false, hold: false }
  const near = (far - p.x) * s < 40, x = !S.lock ? s : near && p.vx * s > -30 ? s : abs(p.vx) > 12 ? sign(p.vx) : s
  const close = b.kind === 'ring' && abs(W.rings[b.id].x - p.x) < 26 && abs(W.rings[b.id].y + 44 - p.y) < 30
  if (o.leap && S.lock && !m.gone && (far - p.x) * s < o.leap && p.vx * s > 0 && p.vy < 20) m.gone = 1
  if (m.gone) { m.gone++; return { x: b.kind === 'ledge' ? steer(p, far + s * 14) : steer(p, far), jump: m.gone < 26, hold: close } }
  return { x, jump: a ? m.j <= o.hold : false, hold: close }
}
const HOP = []; for (const run of [0, 34, 60]) for (const off of [5, 12, 20, 2]) for (const hold of [30, 13, 8, 4]) HOP.push({ off, run, hold })
const quick = HOP.filter(o => o.run === 0)

/** jump 1, hold 2, pull 4 */
const bits = q => (q.jump ? 1 : 0) + (q.hold ? 2 : 0) + (q.pull ? 4 : 0)
/** the buttons at tick k of a recording */
export const buttons = (keys, k) => [0, 2].map(o => { const f = keys[k * 4 + o + 1] | 0; return { x: keys[k * 4 + o] || 0, jump: (f & 1) > 0, hold: (f & 2) > 0, pull: (f & 4) > 0 } })

/** plays a move out from S. act(S, memory, option) gives both climbers' buttons. Returns the buttons pressed, or null */
function tryAll(W, S, options, act, done, most = 420, quickest = false) { let best = null; for (const o of options) { if (best) most = best.keys.length / 4 - 1; const s = copy(S), m = {}, keys = []; for (let t = 0; t < most; t++) { const q = act(s, m, o); keys.push(q[0].x, bits(q[0]), q[1].x, bits(q[1])); tick(W, s, q); if (s.wet || o.stop?.(s, m)) break; if (done(s, m)) { if (!quickest) return { keys, S: s }; best = { keys, S: s }; break } } } return best }
const both = (i, a, b) => i === 0 ? [a, b] : [b, a], brace = { x: 0, jump: false, hold: true }

/** what the partner does meanwhile: step up to the edge once you have gone, then hold on (or just stand, if you are going down) */
const follow = (S, j, a, s, hold) => { const p = S.p[j], x = clamp((s > 0 ? a.r : a.l) - s * 9, a.l + 7, a.r - 7), gone = !S.p[1 - j].on; if (p.hold === 1) return brace; if (gone && p.on && abs(p.x - x) > 3) return { x: steer(p, x), jump: false, hold: false }; return hold && gone ? brace : still }

export class Pair {
  constructor(W, L, dice) { this.W = W; this.L = L; this.nodes = places(W, L); this.S = begin(W); this.k = 0; this.lead = 0; this.keys = []; this.log = []; this.d = dice; this.failed = null }
  /** commit a planned move */
  take(r, what) { if (!r) { this.why = `${what} after ${this.log.slice(-3).map(l => l[0]).join(', ')}`; this.stuck = this.S; return false } for (const k of r.keys) this.keys.push(k); this.S = r.S; this.log.push([what, this.keys.length / 4]); return true }
  walk(i, x, j, y) { // both can stroll at once
    const near = s => abs(s.p[i].x - x) < 3 && abs(s.p[i].vx) < 12 && (j === undefined || abs(s.p[j].x - y) < 3 && abs(s.p[j].vx) < 12)
    if (near(this.S)) return true
    return this.take(tryAll(this.W, this.S, [{}], s => both(i, { x: steer(s.p[i], x), jump: false, hold: false }, j === undefined ? (s.p[1 - i].hold ? brace : still) : { x: steer(s.p[j], y), jump: false, hold: false }), near, 400), 'walk')
  }
  /** plans one step of the route. False if there is no way */
  next() {
    const N = this.nodes, a = N[this.k]; if (this.k >= N.length - 1) return null
    let e = this.k + 1; while (N[e].kind !== 'ledge') e++; const b = N[e], via = N.slice(this.k + 1, e), t = via[0]
    const s = t && t.kind !== 'net' && t.kind !== 'wall' ? sign((t.kind === 'ring' ? this.W.rings : this.W.knots)[t.id].x - (a.l + a.r) / 2) : t ? sign(t.x - (a.l + a.r) / 2) : b.l >= a.r - 1 ? 1 : b.r <= a.l + 1 ? -1 : abs(a.l - b.l) + abs(a.r - b.l) < 0 ? 1 : (a.r > b.r ? -1 : 1) * (a.r > b.r && a.l < b.l ? 1 : a.r > b.r ? -1 : 1)
    const order = t?.kind === 'ring' && this.W.rings[t.id].who >= 0 ? [this.W.rings[t.id].who] : [this.lead, 1 - this.lead]
    for (const i of order) { const save = [this.S, this.keys.length, this.log.length]; if (this.step(a, b, via, i, s)) { this.k = e; this.lead = this.d && this.d.chance(30) ? i : 1 - i; return true } this.S = save[0]; this.keys.length = save[1]; this.log.length = save[2] }
    this.failed = [a.n, ...via.map(v => v.n), b.n]; return false
  }
  step(a, b, via, i, s) {
    const j = 1 - i, W = this.W, room = Math.max(10, Math.min(30, a.r - a.l - 20)), edge = s > 0 ? a.r : a.l, inA = x => clamp(x, a.l + 7, a.r - 7)
    if (!this.walk(i, inA(edge - s * 14), j, inA(edge - s * (14 + room)))) return false
    if (!via.length) return this.hopBoth(a, b, i, s)
    const k = via[0].kind; if (k === 'wall') return b.n.h === via[0].n.top && (via[0].side > 0 ? b.n.x0 === via[0].n.x0 + 1 : b.n.x1 === via[0].n.x0 - 1) ? this.wall(a, b, via[0], i, s) : this.rings(a, b, via, i, s); return k === 'ring' ? this.rings(a, b, via, i, s) : k === 'knot' ? this.knot(a, b, via[0], i, s) : this.net(a, b, via[0], i, s)
  }
  hopBoth(a, b, i, s) {
    const W = this.W, j = 1 - i, up = a.y - b.y, inn = q => s > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8), over = b.l < a.r - 1 && b.r > a.l + 1, land = q => over ? () => clamp(this.S.p[i].x, b.l + 8, b.r - 8) : () => inn(q)
    const go = (who, spot, mate) => tryAll(W, this.S, HOP, (S, m, o) => both(who, hop(S, who, m, o, a, s, () => spot, 0), typeof mate === 'function' ? mate(S) : mate), S => onto(S.p[who], b) && abs(S.p[who].vx) < 70, 260)
    const wide = b.r - b.l, one = inn(Math.min(40, wide - 10)), two = inn(12), hold = up >= 0 ? brace : still
    if (!this.take(go(i, one, S => follow(S, j, a, s, up >= 0)), 'jump')) return false
    // sometimes the second one is pulled up instead of jumping
    if (up >= 48 && this.d?.chance(45)) { const S0 = this.S, n = this.keys.length, l = this.log.length; if (this.walk(i, inn(13)) && this.pull(i, b, s)) return true; this.S = S0; this.keys.length = n; this.log.length = l }
    return this.take(go(j, two, hold), 'jump')
  }
  rings(a, b, via, i, s) { // one holds, the other swings underneath, turn by turn
    const W = this.W, R = v => v.kind === 'wall' ? v : W.rings[v.id], got = via[0].kind === 'wall' ? 5 : 2; let who = i
    if (!this.take(tryAll(W, this.S, HOP, (S, m, o) => both(who, hop(S, who, m, o, a, s, () => R(via[0]).x, 1), follow(S, 1 - who, a, s, false)), S => S.p[who].hold === got, 200), got === 5 ? 'cling' : 'grab ring')) return false
    let from = [a, via[0]]; const sw = [], free0 = []; for (const leap of [44, 26, 70, 0, 100]) { free0.push({ off: 0, hold: 0, leap }); for (const off of [3, 16]) for (const hold of [0, 9, 30]) sw.push({ off, hold, leap }) }
    const slipped = S => !S.p[i].hold; if (got === 5) for (const o of sw) o.stop = slipped // tired hands: the partner has to be quick
    for (let n = 1; n <= via.length; n++) { // the free one swings past the holder to the next ring, or to the far side
      const free = 1 - who, to = via[n] ?? b, ground = from[0].kind === 'ledge' ? from[0] : null
      const r = tryAll(W, this.S, ground ? sw : free0, (S, m, o) => both(free, sway(S, free, m, o, ground, s, to, W), brace), S => to.kind === 'ring' ? S.p[free].hold === 2 && S.p[free].ref === to.id : onto(S.p[free], b) && abs(S.p[free].vx) < 90, 900, got === 5)
      if (!this.take(r, 'swing')) return false
      if (to === b) { // now the holder follows: leap, or swing from the partner
        const x = s > 0 ? b.l + 12 : b.r - 12; this.walk(free, s > 0 ? Math.min(b.r - 8, b.l + 40) : Math.max(b.l + 8, b.r - 40))
        const leap = tryAll(W, this.S, [{ x: s }, { x: s, wait: 1 }], (S, m, o) => { m.t = (m.t ?? 0) + 1; const p = S.p[who]; return both(who, { x: m.t < 3 ? s : steer(p, x), jump: m.t >= 2 && m.t < 30, hold: m.t < 3 }, brace) }, S => onto(S.p[who], b), 260)
        if (this.take(leap, 'leap')) return true
        return this.take(tryAll(W, this.S, [{ off: 0, hold: 0 }], (S, m, o) => { const p = S.p[who]; m.n = (m.n ?? 0) + 1; return both(free, m.n > 40 && !p.on && S.p[free].hold === 1 ? reel : brace, sway(S, who, m, o, null, s, b, W)) }, S => onto(S.p[who], b), 700), 'pull up')
      }
      from = [via[n - 1], to]; who = free
    }
  }
  wall(a, b, v, i, s) { // jump, cling to the rock, jump again off the wall and over the top. Then pull your partner up
    const W = this.W, j = 1 - i, inn = q => v.side > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8), o = []; for (const h of HOP) for (const rest of [14, 4]) o.push({ ...h, rest })
    const up = (who, x, mate) => tryAll(W, this.S, o, (S, m, q) => { const p = S.p[who], pal = typeof mate === 'function' ? mate(S) : mate
      if (p.hold === 5) { m.on = 1; m.c = (m.c ?? 0) + 1; return both(who, { x: v.side, jump: m.c > q.rest, hold: true }, pal) } if (m.on) { m.c = 0; return both(who, p.on && p.y < b.y + 2 ? { x: steer(p, x), jump: false, hold: false } : { x: v.side, jump: p.vy < 0, hold: p.vy > 40 && p.y > b.y + 12 }, pal) }
      const h = hop(S, who, m, q, a, s, () => v.x + v.side * 6, 1); return both(who, { ...h, hold: h.hold && p.vy > -70 }, pal) }, S => onto(S.p[who], b) && abs(S.p[who].vx) < 80, 420)
    if (!this.take(up(i, inn(34), S => follow(S, j, a, s, false)), 'climb wall')) return false
    const S0 = this.S, n = this.keys.length, l = this.log.length; if (this.walk(i, inn(13)) && this.pull(i, b, v.side)) return true
    this.S = S0; this.keys.length = n; this.log.length = l; return this.take(up(j, inn(12), brace), 'climb wall')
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
  net(a, b, v, i, s) {
    const W = this.W, toward = sign((b.l + b.r) / 2 - v.x) || s
    const climb = (who, x, mate) => { const o = [], mate2 = typeof mate === 'function' ? mate : () => mate; for (const h of HOP) o.push(h); return tryAll(W, this.S, o, (S, m, q) => { const p = S.p[who]; if (!m.on) { if (p.hold === 3) { m.on = 1; m.c = 0 } else return both(who, hop(S, who, m, q, a, s, () => v.x, 1), mate2(S, m)) }
      m.c++; if (p.y < b.y - 1 && !p.hold) return both(who, { x: steer(p, x), jump: false, hold: false }, mate2(S, m)); if (p.hold === 3) { m.rest = (m.rest ?? 0) + 1; const go = m.rest > 9; if (go) m.rest = 0; return both(who, { x: 0, jump: go, hold: true }, mate2(S, m)) } if (p.on) return both(who, { x: steer(p, x), jump: false, hold: false }, mate2(S, m))
      const last = p.y - 62 < b.y; return both(who, { x: last ? (p.y < b.y + 8 ? toward : 0) : 0, jump: true, hold: !last && p.vy > -120 }, mate2(S, m)) }, S => onto(S.p[who], b) && abs(S.p[who].vx) < 80, 700) }
    const inn = q => toward > 0 ? Math.min(b.l + q, b.r - 8) : Math.max(b.r - q, b.l + 8)
    const j = 1 - i, near = clamp((s > 0 ? a.r : a.l) - s * 12, a.l + 8, a.r - 8), close = (S, m) => { const p = S.p[j]; if (!p.on || abs(p.x - near) < 4) return brace; return { x: steer(p, near), jump: false, hold: false } }
    if (!this.take(climb(i, inn(34), close), 'climb net')) return false
    const haul = () => { const S0 = this.S, n = this.keys.length, l = this.log.length; if (this.walk(i, inn(13)) && this.pull(i, b, toward)) return true; this.S = S0; this.keys.length = n; this.log.length = l; return false }
    if (this.d?.chance(40) && haul()) return true
    return this.take(climb(j, inn(12), brace), 'climb net') || haul()
  }
  /** i stands on b and pulls the other one up */
  pull(i, b, toward) { const j = 1 - i; return this.take(tryAll(this.W, this.S, [{}, { out: 1 }], (S, m, o) => { m.n = (m.n ?? 0) + 1; const p = S.p[j]; return both(i, S.p[i].hold === 1 && m.n > 5 ? reel : brace, { x: o.out && p.y > b.y + 50 ? 0 : toward, jump: false, hold: false }) }, S => onto(S.p[j], b), 420), 'pull up') }
  /** plan the whole level. Returns true if they reach the end */
  run() { for (;;) { const r = this.next(); if (r === null) { const [x] = this.W.F ?? []; if (x) this.walk(0, x - 15, 1, x + 15); return true } if (!r) return false } }
}
