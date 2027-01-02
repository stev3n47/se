// The physics of two climbers on one rope. One pure function, tick(), moves the world by 1/60 of a second.
// It uses only + - * / and square roots, so every phone gets exactly the same answer. Units are pixels (24 to a tile) and seconds. y grows downward.
//
// The rules you can feel:
//   Move and Jump work as you expect. Hold anchors you on the ground. In the air it grabs a ring, a net, a swing rope or a rock wall.
//   A wall only holds for a moment: your hands tire, slip, and let go. Standing, a ring, or hanging from your partner rests them.
//   The rope is short and never stretches. Hang from a partner who is holding on, push left and right, and you can swing all the way round.
//   Jump while you are anchored lets go and jumps. Do it as your partner swings up the far side and it carries you both: a launch. Press a little early and you crouch until the swing is right.
//   Hold catches an edge you have only just stepped off, and after a launch you catch an edge you almost reach.
//   Pull plants your feet and takes in the rope, hand over hand. Let go of Pull but keep Hold, and the rope stays that short.
//   Fall too far and you die. Your body stays on the rope, limp, and your partner has to drag it, hang it, swing it and haul it to the end.
//   Stand still and no swing can move you. A real drop, when the rope snaps tight, makes you slide for a while, slowly enough to press Hold.
//   Walk toward your partner and you go along with them. Walk away from the edge to haul them up. Once you are pulled up and on your feet, the rope runs free again.
//   On wet kelp you slide. Standing still doesn't hold a partner there, only Hold does.
//   A trolley runs along its rail and never stops for long. It carries whoever stands on it, and whoever hangs from them. You can jump up through it, and when you jump off, its speed comes along.
//   Swinging forgives late hands. Push away from rock you hang against, and you kick off it.
//   Nobody gets stuck under a ledge: whoever is being pulled up climbs out around its lip.
export const T = 24
export const FEEL = {
  run: 145, accel: 1500, stop: 2200, air: 950,           // speed, and how fast you reach it
  skate: .4, glide: .12,                                 // on wet kelp: how much of that is left when you start running, and when you stop
  jump: 480, up: 1100, down: 1150, cut: .42, top: 760,   // jump strength, gravity rising and falling, letting go early, fastest fall
  coyote: .09, buffer: .12, crouch: .4, oops: .2,                              // a little forgiveness on both sides of a jump, how long an early Jump waits for your partner's swing, and how long after stepping off an edge Hold still catches it
  rope: 96, shortest: 34, haul: 60,                      // rope length from waist to waist (4 tiles, about 2 body heights), the shortest it gets, pull-up speed
  pump: 260, whirl: 850, swingDrag: .05, bounce: .95, thud: .85, kick: 150, late: .3, // how hard you push a swing, the fastest a swing gets at the bottom, how slowly it dies, how much speed is left after you kick off a wall, and after you just bump into it with no direction pressed, or as a body, how hard you push off rock you hang against, and how many seconds after a swing turns a push the old way doesn't slow you down yet
  sturdy: .35, drag: 300, slide: 90, jerk: 450, tow: 45, lip: 110,   // standing with a partner on the end of the rope: how easily you are moved (1 is as easily as in the air), your grip on the ground, the fastest you can be dragged, how hard a drop makes you slide for a whole second, how fast you walk while hauling them, and how fast someone climbs out around the lip of a ledge
  deadly: 264, cushion: 0, scrape: 420, lug: 95, light: 1.1, fling: 600,        // the longest fall you survive (11 tiles, about 5 body heights, just as you reach top speed), and an old idea that is off: seconds after a death when the partner lands softly. A body: how it grips the ground, how fast you can drag it, how light it is (1 is as heavy as you), how hard you can swing it
  bend: 0,                                               // 1: the rope bends around rock. 0: it passes behind, which keeps every swing the same
  duck: 20, reach: 18, ringReach: 25, grip: 2.4, mantle: 11, mantleRope: 34,      // how far your head can be under a ledge and still slip out around its edge on the way up, how close a hand must be to a rope, and to a ring, seconds on a net, how low your feet can be and still climb onto a ledge, by yourself and on a tight rope or after a launch
  wall: 7, strain: 3.8, slip: 1.2, wallJump: 2.6, wallLeap: .85, rest: .8, // seconds you can cling to rock, how much is left when it starts to hurt and when you start to slip, what a jump from it costs, how strong that jump is, and how fast hanging from a partner rests you
  cart: 60, dock: 50,                                     // a trolley: its usual speed, and how many 1/60 seconds it waits at each end of its rail
  hand: 44, waist: 20, half: 8, tall: 40, leap: .94      // body
}
const STEPS = 4, H = 1 / 60 / STEPS, abs = Math.abs, min = Math.min, max = Math.max, len = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => v < a ? a : v > b ? b : v

/** What the physics needs to know about a map. Rows: top line first. */
export function world(rows) {
  const h = rows.length, w = rows[0].length, PH = h * T, solid = new Uint8Array(w * h), wet = new Uint8Array(w * h), net = new Uint8Array(w * h), water = new Uint8Array(w * h), rings = [], knots = [], fires = [], carts = rails(rows); let A, B, F
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) { const c = rows[r][x], i = r * w + x, X = (x + .5) * T, Y = (r + 1) * T
    if (c === '#' || c === 'P') solid[i] = 1; else if (c === 'S') solid[i] = wet[i] = 1; else if (c === 'N') net[i] = 1; else if (c === '~') water[i] = 1
    else if (c === 'O' || c === '1' || c === '2') rings.push({ x: X, y: Y - 12, who: c === 'O' ? -1 : c === '1' ? 0 : 1 })
    else if (c === 'I') { let q = r - 1; while (q >= 0 && rows[q][x] !== '#' && rows[q][x] !== 'S' && rows[q][x] !== 'Z') q--; knots.push({ x: X, y: (q + 1) * T, r: Y - 12 - (q + 1) * T }) }
    else if (c === 'A') A = [X, Y]; else if (c === 'B') B = [X, Y]; else if (c === 'C' || c === 'F') { fires.push([X, Y]); if (c === 'F') F = [X, Y] } }
  const at = (x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || c >= w ? 1 : r < 0 ? 0 : r >= h ? 1 : solid[r * w + c] }
  const is = (map, x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || c >= w || r < 0 || r >= h ? 0 : map[r * w + c] }
  return { rows, w, h, PW: w * T, PH, at, rock: (x, y) => is(solid, x, y), slick: (x, y) => is(wet, x, y), net: (x, y) => is(net, x, y), water: (x, y) => is(water, x, y), rings, knots, fires, carts, A, B, F }
}
/** The trolleys of a map. H is the trolley, as wide as you like, standing at one end of its rail, and = is the rest of the rail: beside it, or above or below its middle. Works for the level checker too */
export function rails(rows) {
  const at = (x, r) => rows[r]?.[x] ?? '', out = []
  rows.forEach((row, r) => { for (let x = 0; x < row.length; x++) { if (row[x] !== 'H' || at(x - 1, r) === 'H') continue; let w = 1; while (at(x + w, r) === 'H') w++
    const m = x + (w >> 1), run = (dx, dr, q, k) => { let n = 0; while (at(q + dx * (n + 1), k + dr * (n + 1)) === '=') n++; return n }, ways = [[1, 0, run(1, 0, x + w - 1, r)], [-1, 0, run(-1, 0, x, r)], [0, -1, run(0, -1, m, r)], [0, 1, run(0, 1, m, r)]].filter(q => q[2]), [dx, dr, n] = ways[0] ?? [0, 0, 0]
    out.push({ x0: x * T, y0: r * T, x1: (x + dx * n) * T, y1: (r + dr * n) * T, w: w * T, go: n * T / FEEL.cart * 60 || 1, ways: ways.length, x: x * T, y: r * T, dx: 0, dy: 0 }) } })
  return out
}
/** where trolley c is at step t. It starts slowly and slows down again, and waits a moment at each end */
export function cartAt(c, t) { const leg = c.go + FEEL.dock, k = t - Math.floor(t / (2 * leg)) * 2 * leg, q = k < leg ? k : k - leg, f = q < FEEL.dock ? 0 : (q - FEEL.dock) / c.go, e = f * f * (3 - 2 * f), u = k < leg ? e : 1 - e; return [c.x0 + (c.x1 - c.x0) * u, c.y0 + (c.y1 - c.y0) * u] }
/** put every trolley where it is at step t. That is not part of S: it is worked out again at every step, from S.t alone */
export const roll = (W, t) => { for (const c of W.carts) [c.x, c.y] = cartAt(c, t) }
const person = ([x, y], face = 1) => ({ x, y, vx: 0, vy: 0, on: 1, face, hold: 0, ref: -1, hx: 0, hy: 0, slot: 0, coyote: 0, want: 0, was: 0, let: 0, letRef: 0, grip: 0, arm: FEEL.wall, side: 0, pulled: 0, dug: 0, way: 0, out: 0, give: 0, spin: 0, turn: 0, slip: 0, loose: 0, idle: 1, wind: 0, step: 0, flown: 0, hop: 0, ice: 0, cart: 0, dead: 0, top: y, died: 0, cutting: 0, land: 0 })
export const begin = W => ({ t: 0, p: [person(W.A), person(W.B)], lock: 0, over: 0, hit: -999, wrap: [], knots: W.knots.map(k => ({ x: k.x, y: k.y + k.r, vx: 0, vy: 0 })), wet: 0, tight: 0, own: 0 })
export const copy = S => ({ t: S.t, p: [{ ...S.p[0] }, { ...S.p[1] }], lock: S.lock, over: S.over, hit: S.hit, wrap: S.wrap.slice(), knots: S.knots.map(k => ({ ...k })), wet: S.wet, tight: S.tight, own: S.own })
export const HELD = { ground: 1, ring: 2, net: 3, knot: 4, wall: 5 }

// a body lies low, so it slides under things you can't walk under, and its rope pulls from near the ground
const mid = p => p.dead ? 8 : FEEL.waist
const hits = (W, x, y, p) => p.dead ? W.at(x - 7.9, y - .1) || W.at(x + 7.9, y - .1) || W.at(x - 7.9, y - 15.9) || W.at(x + 7.9, y - 15.9) : W.at(x - 7.9, y - .1) || W.at(x + 7.9, y - .1) || W.at(x - 7.9, y - 20) || W.at(x + 7.9, y - 20) || W.at(x - 7.9, y - 39.9) || W.at(x + 7.9, y - 39.9)
// climbing over a lip can't stretch the rope
const allowed = (S, p, x, y, L) => { if (!S) return 1; const o = S.p[S.p[0] === p ? 1 : 0], oy = o.y - mid(o) + mid(p), d = len(o.x - x, oy - y); return S.wrap.length || d <= L + 1 || d <= len(o.x - p.x, oy - p.y) }
function slide(W, p, dx, dy, roped, S, L) { // move, stopping at rock. A foot just below an edge still finds it. roped: on a tight rope, and how much speed a bump into rock leaves you
  if (dx) { const x = p.x + dx; if (!hits(W, x, p.y, p)) p.x = x; else { const s = dx > 0 ? 1 : -1, edge = x + s * 7.9, top = Math.floor((p.y - .1) / T) * T; let ok = 0
      for (const Y of [top, top - T]) { const low = p.y - Y; if (low > 0 && low <= (roped || p.flown ? FEEL.mantleRope : FEEL.mantle) && W.at(edge, Y + 2) && !hits(W, x + s * 3, Y, p) && allowed(S, p, x + s * 3, Y, L)) { if (!p.on && p.y - p.top > FEEL.deadly) p.land = p.vy; p.x = x + s * 3; p.y = Y; p.vy = 0; p.on = 1; ok = 1; break } }
      if (!ok) { p.x = s > 0 ? Math.floor(edge / T) * T - 7.95 : (Math.floor(edge / T) + 1) * T + 7.95; if (hits(W, p.x, p.y, p)) p.x = x - dx; if (p.vx * s > 0) p.vx = roped && abs(p.vx) > 50 ? -p.vx * roped : 0 } } }
  if (dy) { const y = p.y + dy; if (!hits(W, p.x, dy > 0 ? y + .12 : y, p)) { p.y = y; if (dy > 0) p.on = 0 } else if (dy > 0) { p.y = Math.floor((y + .02) / T) * T; if (hits(W, p.x, p.y, p)) p.y = y - dy; if (!p.on) p.land = p.vy; p.on = 1; if (p.vy > 0) p.vy = 0 } else { let ok = 0; for (const k of [3, -3, 6, -6]) if (!hits(W, p.x + k, y, p)) { p.x += k; p.y = y; ok = 1; break } 
      if (!ok && p.vy < -40 && !p.dead) for (let k = 8; k <= FEEL.duck && !ok; k += 2) for (const s of p.idle ? [1, -1] : [p.face]) if (!hits(W, p.x + s * k, y, p) && !hits(W, p.x + s * 2, p.y, p)) { p.x += s * 2; ok = 1; break } // your head is under the edge of a ledge: slip out around it and keep going up
      if (!ok && p.vy < 0) p.vy = 0 } }
}
// ---- the rope's way around rock. S.wrap lists the corners it is bent over, from climber 0 to climber 1. A corner is added when the
// rope sweeps across it, and dropped when the rope straightens again, so it never cuts through a ledge
const waist = p => [p.x, p.y - mid(p)]
/** every point the rope runs through: one waist, the corners, the other waist */
export const points = S => [waist(S.p[0]), ...S.wrap, waist(S.p[1])]
/** what climber i hangs from: the nearest corner, or the partner */
export const pivot = (S, i) => S.wrap.length ? S.wrap[i ? S.wrap.length - 1 : 0] : waist(S.p[1 - i])
/** how much rope is in use */
export function gap(W, S) { const w = S.wrap, [a, b] = S.p; let x = a.x, y = a.y - mid(a), d = 0; for (let i = 0; i < w.length; i++) { d += len(w[i][0] - x, w[i][1] - y); x = w[i][0]; y = w[i][1] } return d + len(b.x - x, b.y - mid(b) - y) }
const cross = (ax, ay, bx, by) => ax * by - ay * bx
function blocked(W, x0, y0, x1, y1) { const d = len(x1 - x0, y1 - y0), n = Math.floor(d / 4); for (let i = 1; i < n; i++) if (W.at(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return 1; return 0 }
/** the corner of rock that a rope from q to e cuts through. If it could go round either side, take the side it is only just past */
function met(W, qx, qy, ex, ey) {
  const ux = ex - qx, uy = ey - qy, l = len(ux, uy) || 1, x0 = Math.floor((min(qx, ex) - 4) / T), x1 = Math.ceil((max(qx, ex) + 4) / T), y0 = Math.floor((min(qy, ey) - 4) / T), y1 = Math.ceil((max(qy, ey) + 4) / T), deep = [0, 0], best = [null, null], cut = [], n = Math.floor(l / 4)
  for (let i = 1; i < n; i++) { const x = qx + ux * i / n, y = qy + uy * i / n; if (W.at(x, y)) cut.push([x, y]) } // where the rope is inside rock
  const same = (x, y) => { for (const [a, b] of cut) { const d = len(a - x, b - y), m = Math.ceil(d / 6); let ok = 1; for (let i = 0; i < m && ok; i++) if (!W.at(x + (a - x) * i / m, y + (b - y) * i / m)) ok = 0; if (ok) return 1 } return 0 } // is it the same piece of rock
  for (let r = y0; r <= y1; r++) for (let c = x0; c <= x1; c++) {
    const X = c * T, Y = r * T, a = W.at(X - 1, Y - 1), b = W.at(X + 1, Y - 1), d = W.at(X - 1, Y + 1), e = W.at(X + 1, Y + 1); if (a + b + d + e !== 1) continue
    const ox = a || d ? 1 : -1, oy = a || b ? 1 : -1, vx = X + ox, vy = Y + oy, off = cross(ux, uy, vx - qx, vy - qy) / l, rock = cross(ux, uy, -ox, -oy) // off: how far the corner is from the rope. rock: which side the rock is
    if (off * rock >= 0 || abs(off) < .01) continue
    const on = (ux * (vx - qx) + uy * (vy - qy)) / l; if (on < 2 || on > l - 2 || blocked(W, qx, qy, vx, vy) || !same(X - ox * 1.5, Y - oy * 1.5)) continue
    const k = off > 0 ? 1 : 0; if (abs(off) > deep[k]) { deep[k] = abs(off); best[k] = [vx, vy, off > 0 ? -1 : 1] }
  }
  return !best[0] ? best[1] : !best[1] ? best[0] : deep[0] < deep[1] ? best[0] : best[1]
}
function wrap(W, S, was) { // was: where the waists were a tick ago
  const w = S.wrap, ends = [waist(S.p[0]), waist(S.p[1])]
  for (const i of [0, 1]) {
    const E = ends[i], put = v => i ? w.push(v) : w.unshift(v), last = () => w[i ? w.length - 1 : 0], other = i ? ends[0] : was[1]
    while (w.length) { const v = last(), q = w.length > 1 ? w[i ? w.length - 2 : 1] : other; if (cross(v[0] - q[0], v[1] - q[1], E[0] - v[0], E[1] - v[1]) * v[2] * (i ? 1 : -1) > 0) break; if (i) w.pop(); else w.shift() }
    for (let n = 0; n < 4 && w.length < 8; n++) { const q = last() ?? other; if (!blocked(W, q[0], q[1], E[0], E[1])) break; const v = met(W, q[0], q[1], E[0], E[1]); if (!v) break; put([v[0], v[1], i ? v[2] : -v[2]]) }
  }
}

/** is climber i hanging on a tight rope from someone who is holding on */
export const hangs = (W, S, i) => { const o = S.p[1 - i]; return !S.p[i].on && !S.p[i].hold && (o.hold > 0 || steady(o)) && gap(W, S) > (S.lock || FEEL.rope) - 3 }
// stand still with your partner hanging from you, and you are like a post, however hard they swing. Only when they drop and jerk the rope tight do you slide for a while.
// Someone who jumps off beside you tugs you along instead, so you never hold their jump back
const planted = (p, o) => p.on && p.idle && !p.ice && !p.hold && !p.dead && p.slip <= 0 && !o.on && !o.hold && !o.hop
// standing firm enough to hang from: on your feet, alive, and not being dragged along
const steady = o => o.on && !o.dead && abs(o.vx) < FEEL.run + 1

const q0 = x => x || 0
/** back on your feet beside your partner, who has to be standing: at the end, or at a campfire if the game allows it */
export const revive = (S, i) => { const p = S.p[i], o = S.p[1 - i]; p.dead = p.hold = p.vx = p.vy = 0; p.x = o.x; p.y = p.top = o.y; p.on = 1; p.arm = FEEL.wall; S.over = 0 }

/** One step of 1/60 s. inp: two of { x: -1..1, jump: bool, hold: bool, pull: bool }. Changes S and returns it. */
export function tick(W, S, inp) {
  S.t++; S.tight = 0
  if (S.p[0].dead || S.p[1].dead) inp = inp.map((q, i) => S.p[i].dead ? { x: S.p[1 - i].hold && S.p[1 - i].hold !== 4 ? q0(inp[1 - i].x) : 0, jump: false, hold: false, pull: false } : q) // a body presses nothing, but whoever is holding on can swing it
  for (let i = 0; i < 2; i++) { const p = S.p[i], q = inp[i]; p.land = 0; p.died = 0; if (q.jump && !p.was) p.want = FEEL.buffer; p.was = q.jump ? 1 : 0 }
  const was = [waist(S.p[0]), waist(S.p[1])]; for (let n = 0; n < STEPS; n++) { if (W.carts.length) carry(W, S, S.t - 1 + n / STEPS, S.t - 1 + (n + 1) / STEPS); sub(W, S, inp) } if (FEEL.bend) wrap(W, S, was)
  // how far has each one fallen since they last had hold of anything? Too far kills, and each is judged by their own fall, so a big drop takes both. (With cushion above 0, whoever fell furthest dies and the other lands softly)
  const fell = S.p.map(p => p.land && !p.dead && p.y - p.top > FEEL.deadly ? p.y - p.top : 0)
  for (const i of fell[1] > fell[0] ? [1, 0] : [0, 1]) if (fell[i] && !(S.p[1 - i].dead && S.t - S.hit < FEEL.cushion * 60)) { const p = S.p[i]; p.dead = p.died = 1; p.hold = p.pulled = p.dug = 0; S.hit = S.t }
  S.p.forEach((p, i) => { if (p.dead && p.land > 260) { p.vy = -p.land * .2; p.on = 0 } // a body flops once
    p.top = p.on || p.hold || hangs(W, S, i) ? p.y : min(p.top, p.y) }); if (S.p[0].dead && S.p[1].dead) S.over = 1
  for (const p of S.p) if (!p.dead && W.water(p.x, p.y - 12) || p.y > W.PH + 60) S.wet = 1 // a body can trail through the water
  return S
}
/** the trolleys roll on, and whoever stands on one goes along */
function carry(W, S, t0, t1) {
  for (const c of W.carts) { const [x, y] = cartAt(c, t0); [c.x, c.y] = cartAt(c, t1); c.dx = c.x - x; c.dy = c.y - y }
  for (const p of S.p) { if (!p.cart || !p.on) continue; const c = W.carts[p.cart - 1], X = p.x + c.dx, o = S.p[S.p[0] === p ? 1 : 0]
    if (p.hold === 1 && o.hold && o.hold !== 4 && o.cart !== p.cart) { const g = len(o.x - X, o.y - mid(o) - c.y + mid(p)); if (g > FEEL.rope + .5 && g > len(o.x - p.x, o.y - mid(o) - p.y + mid(p))) { if (abs(c.y - p.y) > 1.5 || p.x < c.x - 7 || p.x > c.x + c.w + 7) p.hold = p.on = p.cart = 0; continue } } // your partner holds on to something that stays put: the rope holds you back, and your feet slide
    if (!hits(W, X, c.y, p)) { p.x = X; p.y = c.y } else if (!hits(W, p.x, c.y, p)) p.y = c.y; else { p.cart = p.hold = p.on = 0; continue } // rock in the way holds you back, and the trolley rolls out from under you
    if (p.hold === 1) { if (p.x < c.x - 7 || p.x > c.x + c.w + 7) p.hold = p.on = p.cart = 0; else { p.hx += c.dx; p.hy = p.y } } }
}
/** what a trolley adds to the speed of whoever stands on it */
const along = (W, p) => p.cart && p.on ? [W.carts[p.cart - 1].dx / H, W.carts[p.cart - 1].dy / H] : [0, 0]
/** who stands on which trolley? You land on it from above, and feet that are a little low still find it. From below you pass through, and a partner who is pulled up climbs onto it */
function aboard(W, S, i, taut, L) {
  const p = S.p[i], o = S.p[1 - i]; if (p.hold > 1 || p.way) { p.cart = 0; return } if (p.hold) return
  const rock = p.on && hits(W, p.x, p.y + 1.5, p), was = p.cart, lifted = taut && !p.on && (o.hold === 1 && o.pulled > 0 || o.dug); let now = 0
  for (let k = 0; k < W.carts.length && !now; k++) { const c = W.carts[k], low = p.y - c.y; if (p.x < c.x - 7 || p.x > c.x + c.w + 7 || low < -1.5) continue
    const over = p.x > c.x && p.x < c.x + c.w
    if (rock ? over && low < 1.5 && low > -1.5 : was === k + 1 ? p.vy >= 0 && low < 6 : p.vy >= 0 && low >= 0 && low <= (p.dead ? 4 : p.flown ? FEEL.mantleRope : FEEL.mantle) || lifted && low >= 0 && low <= FEEL.mantleRope + 2) if (!hits(W, p.x, c.y, p) && (low < 4 || allowed(S, p, p.x, c.y, L))) now = k + 1 }
  if (now) { const c = W.carts[now - 1]; if (was !== now) { if (!p.on) p.land = max(0, p.vy); p.vx -= c.dx / H } p.y = c.y; p.on = 1; p.cart = now; p.vy = 0; return }
  p.cart = 0; if (p.on && !rock) p.on = 0
  if (was && !p.on) { const c = W.carts[was - 1]; p.vx += c.dx / H; p.vy += min(0, c.dy / H) } // off you go, and its speed comes along
}
const rocky = (W, p, s) => W.rock(p.x + s * 13, p.y - 34) && W.rock(p.x + s * 13, p.y - 26) // enough rock beside your hands and chest
const beside = (p, s) => s > 0 ? Math.floor((p.x + 13) / T) * T - 8.05 : (Math.floor((p.x - 13) / T) + 1) * T + 8.05
function grab(W, S, i) {
  const p = S.p[i], hx = p.x, hy = p.y - FEEL.hand, R = FEEL.reach
  if (!p.on) {
    if (p.step > 0) for (let d = 4; d < 34; d += 2) for (const s of [-p.face, p.face]) { const x = p.x + s * d, y = Math.floor(p.y / T) * T; if (p.y - y < 20 && W.at(x + s * 2, y + 2) && !W.at(x + s * 2, y - 2) && !hits(W, x, y, p) && allowed(S, p, x, y, FEEL.rope)) { p.x = x; p.y = y; p.vx = p.vy = p.step = 0; p.on = p.hold = 1; p.cart = 0; p.hx = x; p.hy = y; return 1 } } // you just stepped off an edge and press Hold a moment too late: you catch it
    if (p.step > 0) for (let k = 0; k < W.carts.length; k++) { const c = W.carts[k], x = clamp(p.x, c.x + 2, c.x + c.w - 2); if (p.y >= c.y && p.y - c.y < 20 && abs(x - p.x) < 34 && !hits(W, x, c.y, p) && allowed(S, p, x, c.y, FEEL.rope)) { p.x = p.hx = x; p.y = p.hy = c.y; p.vx = p.vy = p.step = 0; p.on = p.hold = 1; p.cart = k + 1; return 1 } } // the same for the edge of a trolley
    for (let k = 0; k < W.rings.length; k++) { const r = W.rings[k]; if (r.who >= 0 && r.who !== i && !S.p[1 - i].dead) continue; /* alone, you may use your partner's rings */ if (p.let > 0 && p.letRef === 100 + k) continue; if (len(r.x - hx, r.y - hy) < FEEL.ringReach) { p.hold = 2; p.ref = k; p.hx = r.x; p.hy = r.y + FEEL.hand; return 1 } }
    for (let k = 0; k < S.knots.length; k++) { const q = S.knots[k], o = W.knots[k]; if (p.let > 0 && p.letRef === 200 + k) continue; const taken = S.p[1 - i].hold === 4 && S.p[1 - i].ref === k ? S.p[1 - i].slot : -1, d = 1 / len(q.x - o.x, q.y - o.y)
      for (const slot of [1, 0]) { if (slot === taken) continue; const u = o.r - slot * 30, gx = o.x + (q.x - o.x) * d * u, gy = o.y + (q.y - o.y) * d * u; if (len(gx - hx, gy - hy) < R + 4) { const m = taken >= 0 ? .5 : 1, ux = (q.x - o.x) * d, uy = (q.y - o.y) * d, v = p.vx * uy - p.vy * ux; q.vx = q.vx * (1 - m) + v * uy * m; q.vy = q.vy * (1 - m) - v * ux * m; p.hold = 4; p.ref = k; p.slot = slot; return 1 } } }
    if ((W.net(p.x, p.y - 26) || W.net(p.x + 11, p.y - 26) || W.net(p.x - 11, p.y - 26)) && !(p.let > 0 && p.letRef === 300)) { p.hold = 3; p.hx = p.x; p.hy = p.y; p.grip = FEEL.grip; return 1 }
    if (p.arm > .12 && !(p.let > 0 && p.letRef === 400)) for (const s of [p.face, -p.face]) if (rocky(W, p, s)) { p.hold = 5; p.side = p.face = s; p.hx = beside(p, s); p.hy = p.y; for (let k = 0; k < 14 && !W.at(p.hx + s * 12, p.hy - FEEL.waist - 3); k++) p.hy--; return 1 }
  } else { p.hold = 1; p.hx = p.x; p.hy = p.y; return 1 }
  return 0
}
/** you press Jump while your partner swings from you. 1: go, the swing will carry you both. 2: not yet. At the bottom of a swing their weight pulls you straight down and the jump goes nowhere,
 *  so a press that is a little early waits in a crouch until they are on their way up the far side. 0: nobody is swinging */
function launching(W, S, i, x) {
  const p = S.p[i], o = S.p[1 - i], F = FEEL, v = len(o.vx, o.vy), s = o.vx > 0 ? 1 : -1, dx = (o.x - p.x) * s, dy = o.y - mid(o) - p.y + mid(p)
  if (o.on || o.hold || gap(W, S) < (S.lock || F.rope) - 3 || v * v + 2 * F.up * (len(dx, dy) - dy) < 40000) return 0 // 200 pixels a second at the bottom, or as much height
  return p.hold === 1 && v > 120 && x !== -s && (p.wind || 0) < F.crouch && dy > 0 && dx < dy * 1.2 && dx > -dy * 1.2 ? 2 : 1
}
const REF = p => p.hold === 2 ? 100 + p.ref : p.hold === 4 ? 200 + p.ref : p.hold === 5 ? 400 : 300
/** someone who is pulled up into the underside of a ledge: where is the nearest lip they can climb out around? Sets way (-1 left, 1 right) and out (the x to get to) */
function findLip(W, S, i, x) {
  const p = S.p[i], a = S.p[1 - i], ay = a.y - mid(a) - p.y + mid(p); let best = 1e9, short = 0; p.way = 0
  for (const s of x < 0 ? [-1, 1] : [1, -1]) for (let n = 0, c = Math.floor((p.x - s * 7.9) / T); n < 5; n++, c += s) {
    const X = s > 0 ? (c + 1) * T + 7.95 : c * T - 7.95, far = abs(X - p.x); if ((X - p.x) * s < -.1) continue
    let free = !hits(W, X, p.y, p); for (let d = 6; free && d < far; d += 6) if (hits(W, p.x + s * d, p.y, p)) free = 0
    if (!free) break; if (hits(W, X, p.y - 5, p)) continue // still rock overhead
    const long = len(X - a.x, ay) > FEEL.rope + 1 ? 200 : 0, cost = far + long - (x === s ? 30 : 0); if (cost < best) { best = cost; p.way = s; p.out = X; short = long } break } // the side they push toward wins if it is about as near
  if (short && p.way) { const X = a.hx + p.way * FEEL.tow * H; if (a.hold === 1 && W.at(X + p.way * 7.9, a.y + 2) && !hits(W, X, a.y, a)) a.hx = X; p.way = 0 } // the rope is too short to get around: whoever pulls shuffles toward the edge
  return p.way
}
/** and the climb itself: out from under the ledge, up past its edge, and onto it. lifted: is the partner still pulling? */
function climbOut(W, S, i, lifted, x) {
  const p = S.p[i], a = S.p[1 - i], F = FEEL; if (!lifted || p.on || p.hold || a.y > p.y - 8) { p.way = 0; return }
  if (!p.way && !(hits(W, p.x, p.y - 1.5, p) && findLip(W, S, i, x))) return
  const s = p.way, x0 = p.x, y0 = p.y, go = F.lip * H; p.vx = p.vy = 0; p.top = p.y
  if (abs(p.out - p.x) > .01) { const X = p.x + clamp(p.out - p.x, -go, go); if (hits(W, X, p.y, p)) { p.way = 0; return } p.x = X }
  else { const Y = p.y - go, top = Math.floor((p.y - .1) / T) * T; if (hits(W, p.x, Y, p)) { p.way = 0; return } p.y = Y // up, until the feet are level with the top
    if (Y <= top && W.at(p.x - s * 11, top + 2) && !hits(W, p.x - s * 4, top, p)) { p.x -= s * 4; p.y = top; p.on = 1; p.way = 0 } }
  const g = gap(W, S); if (S.lock && g > S.lock) S.lock = min(F.rope, g); if (g > F.rope + 2) { p.x = x0; p.y = y0; p.on = 0; p.way = 0 }
}
function sub(W, S, inp) {
  const F = FEEL, P = S.p, spring = [0, 0]
  for (let i = 0; i < 2; i++) { const p = P[i], q = inp[i]; p.dug = 0; p.give = p.on && (P[1 - i].x - p.x) * q.x > 0 ? 1 : 0; p.want -= H; p.let -= H; p.coyote = p.on ? F.coyote : p.coyote - H; p.pulled -= H; p.slip = max(0, (p.slip || 0) - H); p.step = p.on ? F.oops : p.vy < 0 ? 0 : max(0, (p.step || 0) - H); p.idle = q.x ? 0 : 1; p.ice = p.on && W.slick(p.x, p.y + 2) ? 1 : 0; if (p.on || p.hold > 1) p.flown = p.hop = 0; else if (p.hop && p.vy > 0 && p.y > P[1 - i].y + 20) p.hop = 0; if (p.on || p.hold === 2) p.arm = F.wall; if (p.want > 0 && p.hold && p.hold !== 4) { const go = launching(W, S, i, q.x); if (go === 2) { p.wind = (p.wind || 0) + H; p.want = F.buffer } else { p.wind = 0; spring[i] = go; if (go) p.flown = P[1 - i].flown = 1 } } else p.wind = 0
    const want = !p.dead && (q.hold || p.wind > 0 || q.pull && (p.on || p.hold > 0) || p.hold > 0 && p.pulled > 0); if (q.x && !p.hold) p.face = q.x > 0 ? 1 : -1
    if (p.hold === 5) { p.arm -= H; if (p.arm < F.slip) { p.hy += 14 * H; if (!W.at(p.hx + p.side * 12, p.hy - 26) || hits(W, p.hx, p.hy, p)) p.arm = 0 } } // tired hands slide, then let go
    if (p.hold && (!want && !(p.hold === 5 && p.want > 0) || p.hold === 3 && (p.grip -= H) < 0 || p.hold === 5 && p.arm <= 0)) { p.letRef = REF(p); p.let = p.hold === 1 ? 0 : .22; if (p.hold > 1) p.coyote = p.hold === 5 && p.arm <= 0 ? 0 : F.coyote; p.hold = 0 }
    if (p.hold === 1 && p.want > 0 && !p.wind) { p.hold = 0; p.pulled = 0; p.coyote = F.coyote; p.on = 1 } // jump while anchored: let go and jump
    if (!p.hold && want && !(p.on && p.want > 0)) grab(W, S, i) // Jump and Hold together means: jump, then grab
    if (p.hold > 1 && p.want > 0 && !p.wind) { // leap off whatever you are holding
      p.want = 0; const k = p.hold; p.letRef = REF(p); p.let = k === 3 ? .16 : .3; p.hold = 0; if (k === 5) { p.arm -= F.wallJump; p.vx = q.x * p.side < 0 ? q.x * F.run : 0; p.vy = -F.jump * F.wallLeap } else if (k === 4) { p.vy = min(p.vy, 0) * .9 - F.jump * .52; p.vx += q.x * 30 } else { p.vx = q.x * F.run; p.vy = -F.jump * F.leap } p.cutting = spring[i] ? 0 : 1; if (q.x) p.face = q.x > 0 ? 1 : -1 } }
  // the rope is full length unless an anchor has taken some in
  const [a, b] = P, one = (a.hold ? 1 : 0) + (b.hold ? 1 : 0) === 1, k = a.hold ? 0 : 1, an = P[k]
  if (!one && !(a.hold && b.hold && a.hold !== 4 && b.hold !== 4) || one && S.own !== k) S.lock = 0; else if (!one && S.lock) S.lock = min(F.rope, max(S.lock, gap(W, S))) // both holding: the rope stays as short as it was pulled, unless tired hands slide apart
  if (one && an.hold !== 4 && inp[k].pull) { an.pulled = .14; const g = gap(W, S); if (g > F.shortest) { S.own = k; S.lock = min(S.lock || F.rope, max(F.shortest, g - 6, min(S.lock || F.rope, g) - F.haul * H)) } }
  if (S.lock && one && !inp[k].pull) { const p = P[1 - k], x = inp[1 - k].x; if (p.on && !p.dead && (p.want > 0 || x && (p.x - an.x) * x > 0 && gap(W, S) > S.lock - 1.5)) S.lock = 0 } // pulled up and back on your feet: jump or walk off, and the rope runs out again
  const L0 = S.lock || F.rope, tight = gap(W, S) > L0 - 1.5
  for (let i = 0; i < 2; i++) { const p = P[i], o = P[1 - i], x = inp[1 - i].x; climbOut(W, S, i, (tight || p.way) && (o.hold && o.hold !== 4 && inp[1 - i].pull || o.on && !o.hold && !o.dead && x && (o.x - p.x) * x > 0), inp[i].x) }
  const L = S.lock || F.rope, taut = gap(W, S) > L - 1.5
  for (let i = 0; i < 2; i++) { const p = P[i], q = inp[i]; if (p.way) continue; if (p.hold && p.hold !== 4) { p.vx = p.vy = 0; p.x += clamp(p.hx - p.x, -2, 2); p.y += clamp(p.hy - p.y, -2.5, 2.5); if (p.hold > 1) p.on = 0; continue } if (p.hold === 4) continue
    const o = P[1 - i], hanging = !p.on && taut && (o.hold || steady(o)); if (hanging) p.arm = min(F.wall, p.arm + F.rest * H)
    if (p.on) { const load = taut && !o.on && !o.hold && o.y > p.y + 8, pulled = taut && !o.on && !p.dead, away = (p.x - o.x) * q.x > 0, v = o.way || load && away && gap(W, S) > L + 4 ? 0 : q.x * (load && away ? F.tow : F.run), r = (q.x ? F.accel * H : pulled ? 0 : F.stop * H) * (p.ice ? q.x ? F.skate : F.glide : 1); p.dug = load && away ? 1 : 0; if (p.dead) p.vx -= clamp(p.vx, -F.scrape * H, F.scrape * H); else p.vx += clamp((taut && o.dead && o.on && away ? clamp(v, -F.lug, F.lug) : v) - p.vx, -r, r) }
    else if (hanging) { const [px, py] = pivot(S, i), dx = p.x - px, dy = p.y - mid(p) - py, d = len(dx, dy) || 1, along = (p.vx * dy - p.vy * dx) / d * q.x // pushing always works along the circle, so holding one way takes you right round
      if (q.x && !p.dead && !o.dug && o.pulled <= 0 && along < F.kick && dy > d * .3 && hits(W, p.x - q.x, p.y, p)) { const f = F.kick - along; p.vx += q.x * f * (dy / d); p.vy -= q.x * f * (dx / d) } // your feet are against the rock: push off it, unless you are being hauled in
      const w = p.vx * dy - p.vy * dx, spin = w > 0 ? 1 : -1; if (spin !== p.spin) { p.spin = spin; p.turn = F.late } else p.turn -= H // nobody changes direction at the very moment the swing does
      if (along < 0 ? p.dead || p.turn <= 0 : p.vx * p.vx + p.vy * p.vy + 2 * F.up * (d - dy) < F.whirl * F.whirl) { const f = (p.dead ? F.fling : F.pump) * H; p.vx += q.x * f * (dy / d); p.vy -= q.x * f * (dx / d) } p.vx *= 1 - F.swingDrag * H; p.vy *= 1 - F.swingDrag * H }
    else if (!p.dead && q.x && (abs(p.vx) < F.run || p.vx * q.x < 0)) p.vx = clamp(p.vx + q.x * F.air * H, -max(F.run, abs(p.vx)), max(F.run, abs(p.vx))); else if (!p.dead && !q.x && abs(p.vx) < F.run) p.vx -= clamp(p.vx, -F.air * .35 * H, F.air * .35 * H)
    if (p.want > 0 && p.coyote > 0) { if (!p.on && p.let > 0 && p.letRef === 400) p.arm -= F.wallJump; p.want = 0; p.coyote = 0; p.vy = -F.jump; p.on = 0; p.cutting = spring[i] ? 0 : 1; p.hop = 1 } // a launch always gets the whole jump, however short the tap
    if (p.cutting && p.vy < 0 && !q.jump) { p.vy *= F.cut; p.cutting = 0 } if (p.vy >= 0) p.cutting = 0
    p.vy = min(hanging ? F.whirl : F.top, p.vy + (p.vy < 0 || hanging ? F.up : F.down) * H) }
  // swing ropes: a weight on a string, heavier when someone holds on
  for (let j = 0; j < S.knots.length; j++) { const o = W.knots[j], q = S.knots[j]; let push = 0, on = 0; for (let i = 0; i < 2; i++) if (P[i].hold === 4 && P[i].ref === j) { push += inp[i].x; on++ }
    const dx = q.x - o.x, dy = q.y - o.y, d = len(dx, dy) || 1, ux = dx / d, uy = dy / d; q.vy += F.up * H; if (on) { const f = F.pump * push / on * H; q.vx += f * uy; q.vy -= f * ux } const drag = 1 - (on ? F.swingDrag : .9) * H; q.vx *= drag; q.vy *= drag
    const v = q.vx * ux + q.vy * uy; q.vx -= v * ux; q.vy -= v * uy; q.x += q.vx * H; q.y += q.vy * H; const ex = q.x - o.x, ey = q.y - o.y, e = len(ex, ey) || 1; const qx = q.x - q.vx * H, qy = q.y - q.vy * H; q.x = o.x + ex / e * o.r; q.y = o.y + ey / e * o.r
    for (const p of P) if (p.hold === 4 && p.ref === j && hits(W, ...seat(W, S, p), p)) { q.x = qx; q.y = qy; q.vx *= -.3; q.vy *= -.3; break } }
  for (let i = 0; i < 2; i++) { const p = P[i], o = P[1 - i]; if (p.on || p.hold) p.loose = 0; else if (!taut) p.loose = (p.loose || 0) + H // a drop: loose for a moment, and then the rope snaps tight. Your partner's feet slide, longer after a harder one
    else { if (p.loose > .15 && o.on && !o.hold) { const [x, y] = pivot(S, i), dx = p.x - x, dy = p.y - mid(p) - y, v = (p.vx * dx + p.vy * dy) / (len(dx, dy) || 1); if (v > 220) o.slip = max(o.slip, min(1.2, v / F.jerk)) } p.loose = 0 } }
  rope(W, S, L)
  for (let i = 0; i < 2; i++) { const p = P[i], o = P[1 - i]; if (!taut || !p.on || p.hold || p.dead || o.on) continue // on your feet, your grip on the ground works against the rope
    const s = o.x > p.x ? 1 : -1, v = p.vx * s; const g = p.ice ? F.drag * F.glide : F.drag; if (!inp[i].x) p.vx -= clamp(p.vx, -g * H, g * H); if (v > F.slide && inp[i].x * s <= 0) p.vx = s * F.slide }
  if (taut) for (let i = 0; i < 2; i++) if (one ? i !== k : planted(P[1 - i], P[i])) stiff(W, S, i, inp[i].x, L)
  for (let i = 0; i < 2; i++) { const p = P[i]; if (p.way || p.hold && p.hold !== 4) continue; if (p.hold === 4) { ride(W, S, p); continue } slide(W, p, p.vx * H, 0, taut && (P[1 - i].hold || p.dead) ? p.dead || !inp[i].x ? F.thud : F.bounce : 0, S, L); if (p.cart && p.on && p.vy >= 0) { p.vy = 0; continue } // a trolley is under your feet
    const up = p.vy, vx = p.vx; slide(W, p, 0, up * H, 0)
    if (up < -80 && !p.vy && !p.on && taut && (P[1 - i].hold || steady(P[1 - i]))) { const f = p.dead || !inp[i].x ? F.thud : F.bounce; p.vy = -up * f; p.vx = -vx * f } } // swung up against the underside of a ledge: kick off it, back the way you came
  stretch(W, S, L)
  if (W.carts.length) { aboard(W, S, 0, taut, L); aboard(W, S, 1, taut, L) } else for (const p of P) if (p.on && !p.hold && !hits(W, p.x, p.y + 1.5, p)) p.on = 0 // the rope can lift you off your feet
}
const seat = (W, S, p) => { const o = W.knots[p.ref], q = S.knots[p.ref], u = 1 - p.slot * 30 / o.r; return [o.x + (q.x - o.x) * u, o.y + (q.y - o.y) * u + FEEL.hand] } // where the feet of someone on a swing rope are
function ride(W, S, p) { const o = W.knots[p.ref], q = S.knots[p.ref], u = 1 - p.slot * 30 / o.r, [x, y] = seat(W, S, p), nx = p.x + clamp(x - p.x, -5, 5), ny = p.y + clamp(y - p.y, -5, 5), in_ = hits(W, p.x, p.y, p); if (in_ || !hits(W, nx, p.y, p)) p.x = nx; if (in_ || !hits(W, p.x, ny, p)) p.y = ny; p.vx = q.vx * u; p.vy = q.vy * u; p.on = 0 }
// how easily someone moves along the rope: not at all when anchored, only along the arc when on a swing rope
function ease(W, S, p, nx, ny) { if (p.hold === 4) { const o = W.knots[p.ref], q = S.knots[p.ref], t = ((q.y - o.y) * nx - (q.x - o.x) * ny) / o.r; return t * t * .6 } return p.hold || p.dug || p.way ? 0 : p.dead ? FEEL.light : planted(p, S.p[S.p[0] === p ? 1 : 0]) ? 0 : p.on && !p.give ? FEEL.sturdy : 1 }
function pushAlong(W, S, p, nx, ny, v) { if (p.hold === 4) { const o = W.knots[p.ref], q = S.knots[p.ref], tx = (q.y - o.y) / o.r, ty = -(q.x - o.x) / o.r, k = (tx * nx + ty * ny) * v; q.vx += tx * k; q.vy += ty * k } else { p.vx += nx * v; p.vy += ny * v } }
function rope(W, S, L) { // stop them moving apart once the rope is tight. Each one is pulled toward the next point on the rope
  const room = max(0, L - gap(W, S)) / H // the speed that would use up the last of the slack in this step
  const [a, b] = S.p, p = pivot(S, 0), q = pivot(S, 1), ax = p[0] - a.x, ay = p[1] - a.y + mid(a), bx = q[0] - b.x, by = q[1] - b.y + mid(b), da = len(ax, ay) || 1, db = len(bx, by) || 1, nax = ax / da, nay = ay / da, nbx = bx / db, nby = by / db
  const wa = ease(W, S, a, nax, nay), wb = ease(W, S, b, nbx, nby), [acx, acy] = along(W, a), [bcx, bcy] = along(W, b), out = -((a.vx + acx) * nax + (a.vy + acy) * nay) - ((b.vx + bcx) * nbx + (b.vy + bcy) * nby); if (room < 90) S.tight = 1; if (out <= room || wa + wb === 0) return; S.tight = 1; const j = (out - room) / (wa + wb)
  if (wa) pushAlong(W, S, a, nax, nay, a.hold === 4 ? j * .6 : j * wa); if (wb) pushAlong(W, S, b, nbx, nby, b.hold === 4 ? j * .6 : j * wb)
}
function stiff(W, S, i, x, L) { // above someone who is holding on, the rope stays straight as long as you keep pushing the way you are going. Stop pushing and you drop
  const p = S.p[i], [px, py] = pivot(S, i), dx = p.x - px, dy = p.y - mid(p) - py, d = len(dx, dy) || 1; if (p.on || dy > 0 || !x || (p.vx * dy - p.vy * dx) * x <= 0) return
  const v = (p.vx * dx + p.vy * dy) / d - (L - d) * 8; if (v < 0) { p.vx -= v * dx / d; p.vy -= v * dy / d }
}
function stretch(W, S, L) { // take back any stretch, gently, without passing through rock
  const over = min(4, gap(W, S) - L); if (over <= 0) return; const firm = i => S.p[i].hold || S.p[i].dug || S.p[i].way || S.p[i].on && !S.p[i].give && !S.p[i].dead && !S.p[1 - i].on && !S.p[1 - i].hold, w = (firm(0) ? 0 : 1) + (firm(1) ? 0 : 1); if (!w) return
  for (const i of [0, 1]) { const p = S.p[i]; if (firm(i)) continue; const q = pivot(S, i), dx = q[0] - p.x, dy = q[1] - p.y + mid(p), d = len(dx, dy); if (d < 1) continue; slide(W, p, dx / d * over / w, 0, FEEL.thud, S, L); slide(W, p, 0, dy / d * over / w, 1) }
}
