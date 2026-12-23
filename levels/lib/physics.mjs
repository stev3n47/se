// The physics of two climbers on one rope. One pure function, tick(), moves the world by 1/60 of a second.
// It uses only + - * / and square roots, so every phone gets exactly the same answer. Units are pixels (24 to a tile) and seconds. y grows downward.
//
// The rules you can feel:
//   Move and Jump work as you expect. Hold anchors you on the ground, or grabs a ring, a net or a swing rope.
//   Holding also locks the rope when your partner falls, so they swing from you. Hold + Jump on the ground pulls them up.
//   Jump while you are swinging lets out the slack and leaps, from a partner or from a swing rope.
export const T = 24
export const FEEL = {
  run: 150, accel: 1500, stop: 2200, air: 950,          // speed, and how fast you reach it
  jump: 424, up: 1100, down: 1420, cut: .42, top: 760,   // jump strength, gravity rising and falling, letting go early, fastest fall
  coyote: .09, buffer: .12,                              // a little forgiveness on both sides of a jump
  rope: 144, shortest: 34, haul: 92,                     // rope length (6 tiles), the shortest it gets, pull-up speed
  pump: 380, swingDrag: .06,                             // how hard you can push a swing, and how slowly it dies
  reach: 18, grip: 2.4, mantle: 11, mantleRope: 34,      // how close a hand must be, seconds on a net, how low your feet can be and still climb onto a ledge
  hand: 44, waist: 20, half: 8, tall: 40, leap: .94      // body
}
const STEPS = 4, H = 1 / 60 / STEPS, abs = Math.abs, min = Math.min, max = Math.max, len = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => v < a ? a : v > b ? b : v

/** What the physics needs to know about a map. Rows: top line first. */
export function world(rows) {
  const h = rows.length, w = rows[0].length, PH = h * T, solid = new Uint8Array(w * h), net = new Uint8Array(w * h), water = new Uint8Array(w * h), rings = [], knots = [], fires = []; let A, B, F
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) { const c = rows[r][x], i = r * w + x, X = (x + .5) * T, Y = (r + 1) * T
    if (c === '#' || c === 'P') solid[i] = 1; else if (c === 'N') net[i] = 1; else if (c === '~') water[i] = 1
    else if (c === 'O' || c === '1' || c === '2') rings.push({ x: X, y: Y - 12, who: c === 'O' ? -1 : c === '1' ? 0 : 1 })
    else if (c === 'I') { let q = r - 1; while (q >= 0 && rows[q][x] !== '#' && rows[q][x] !== 'Z') q--; knots.push({ x: X, y: (q + 1) * T, r: Y - 12 - (q + 1) * T }) }
    else if (c === 'A') A = [X, Y]; else if (c === 'B') B = [X, Y]; else if (c === 'C' || c === 'F') { fires.push([X, Y]); if (c === 'F') F = [X, Y] } }
  const at = (x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || c >= w ? 1 : r < 0 ? 0 : r >= h ? 1 : solid[r * w + c] }
  const is = (map, x, y) => { const c = Math.floor(x / T), r = Math.floor(y / T); return c < 0 || c >= w || r < 0 || r >= h ? 0 : map[r * w + c] }
  return { rows, w, h, PW: w * T, PH, at, net: (x, y) => is(net, x, y), water: (x, y) => is(water, x, y), rings, knots, fires, A, B, F }
}
const person = ([x, y], face = 1) => ({ x, y, vx: 0, vy: 0, on: 1, face, hold: 0, ref: -1, hx: 0, hy: 0, slot: 0, coyote: 0, want: 0, was: 0, let: 0, letRef: 0, grip: 0, cutting: 0, land: 0 })
export const begin = W => ({ t: 0, p: [person(W.A), person(W.B)], lock: 0, slack: 0, knots: W.knots.map(k => ({ x: k.x, y: k.y + k.r, vx: 0, vy: 0 })), wet: 0, tight: 0 })
export const copy = S => ({ t: S.t, p: [{ ...S.p[0] }, { ...S.p[1] }], lock: S.lock, slack: S.slack, knots: S.knots.map(k => ({ ...k })), wet: S.wet, tight: S.tight })
export const HELD = { ground: 1, ring: 2, net: 3, knot: 4 }

const hits = (W, x, y) => W.at(x - 7.9, y - .1) || W.at(x + 7.9, y - .1) || W.at(x - 7.9, y - 20) || W.at(x + 7.9, y - 20) || W.at(x - 7.9, y - 39.9) || W.at(x + 7.9, y - 39.9)
function slide(W, p, dx, dy, roped) { // move, stopping at rock. A foot just below an edge still finds it
  if (dx) { const x = p.x + dx; if (!hits(W, x, p.y)) p.x = x; else { const s = dx > 0 ? 1 : -1, edge = x + s * 7.9, top = Math.floor((p.y - .1) / T) * T; let ok = 0
      for (const Y of [top, top - T]) { const low = p.y - Y; if (low > 0 && low <= (roped ? FEEL.mantleRope : FEEL.mantle) && W.at(edge, Y + 2) && !hits(W, x + s * 3, Y)) { p.x = x + s * 3; p.y = Y; p.vy = 0; p.on = 1; ok = 1; break } }
      if (!ok) { p.x = s > 0 ? Math.floor(edge / T) * T - 7.95 : (Math.floor(edge / T) + 1) * T + 7.95; if (hits(W, p.x, p.y)) p.x = x - dx; if (p.vx * s > 0) p.vx = 0 } } }
  if (dy) { const y = p.y + dy; if (!hits(W, p.x, dy > 0 ? y + .12 : y)) { p.y = y; if (dy > 0) p.on = 0 } else if (dy > 0) { p.y = Math.floor((y + .02) / T) * T; if (hits(W, p.x, p.y)) p.y = y - dy; if (!p.on) p.land = p.vy; p.on = 1; if (p.vy > 0) p.vy = 0 } else { let ok = 0; for (const k of [3, -3, 6, -6]) if (!hits(W, p.x + k, y)) { p.x += k; p.y = y; ok = 1; break } if (!ok && p.vy < 0) p.vy = 0 } }
}
/** Where the rope runs: straight, or over the edge of the ledge someone stands on. Returns [corner x, corner y, length used up before the corner, who stands] */
export function path(W, S) {
  for (const i of [0, 1]) { const a = S.p[i], b = S.p[1 - i]; if (!a.on || b.y - FEEL.waist < a.y + 5 || b.on && b.y <= a.y + 5) continue
    const s = b.x >= a.x ? 1 : -1; let x = a.x; for (let k = 0; k < 8; k++) { if (!W.at(x + s * T, a.y + 4)) break; x += s * T } const c = s > 0 ? (Math.floor(x / T) + 1) * T + 1 : Math.floor(x / T) * T - 1
    if (abs(c - a.x) > 170 || W.at(c, a.y - 6)) continue; if ((b.x - c) * s < -30 && b.y - 40 < a.y + T) continue
    return [c, a.y - 1, len(c - a.x, a.y - 1 - (a.y - FEEL.waist)), i] }
  return null
}
export function gap(W, S) { const [a, b] = S.p, c = path(W, S); if (!c) return len(b.x - a.x, b.y - a.y); const q = S.p[1 - c[3]]; return c[2] + len(q.x - c[0], q.y - FEEL.waist - c[1]) }

/** One step of 1/60 s. inp: two of { x: -1..1, jump: bool, hold: bool }. Changes S and returns it. */
export function tick(W, S, inp) {
  S.t++; S.tight = 0
  for (let i = 0; i < 2; i++) { const p = S.p[i], q = inp[i]; p.land = 0; if (q.jump && !p.was) p.want = FEEL.buffer; p.was = q.jump ? 1 : 0 }
  for (let n = 0; n < STEPS; n++) sub(W, S, inp)
  for (const p of S.p) if (W.water(p.x, p.y - 12) || p.y > W.PH + 60) S.wet = 1
  return S
}
function grab(W, S, i) {
  const p = S.p[i], hx = p.x, hy = p.y - FEEL.hand, R = FEEL.reach
  if (!p.on) {
    for (let k = 0; k < W.rings.length; k++) { const r = W.rings[k]; if (r.who >= 0 && r.who !== i) continue; if (p.let > 0 && p.letRef === 100 + k) continue; if (len(r.x - hx, r.y - hy) < R) { p.hold = 2; p.ref = k; p.hx = r.x; p.hy = r.y + FEEL.hand; return 1 } }
    for (let k = 0; k < S.knots.length; k++) { const q = S.knots[k], o = W.knots[k]; if (p.let > 0 && p.letRef === 200 + k) continue; const taken = S.p[1 - i].hold === 4 && S.p[1 - i].ref === k ? S.p[1 - i].slot : -1, d = 1 / len(q.x - o.x, q.y - o.y)
      for (const slot of [1, 0]) { if (slot === taken) continue; const u = o.r - slot * 30, gx = o.x + (q.x - o.x) * d * u, gy = o.y + (q.y - o.y) * d * u; if (len(gx - hx, gy - hy) < R + 4) { const m = taken >= 0 ? .5 : 1, ux = (q.x - o.x) * d, uy = (q.y - o.y) * d, v = p.vx * uy - p.vy * ux; q.vx = q.vx * (1 - m) + v * uy * m; q.vy = q.vy * (1 - m) - v * ux * m; p.hold = 4; p.ref = k; p.slot = slot; return 1 } } }
    if ((W.net(p.x, p.y - 26) || W.net(p.x + 11, p.y - 26) || W.net(p.x - 11, p.y - 26)) && !(p.let > 0 && p.letRef === 300)) { p.hold = 3; p.hx = p.x; p.hy = p.y; p.grip = FEEL.grip; return 1 }
  } else { p.hold = 1; p.hx = p.x; p.hy = p.y; return 1 }
  return 0
}
function sub(W, S, inp) {
  const F = FEEL, P = S.p
  for (let i = 0; i < 2; i++) { const p = P[i], q = inp[i]; p.want -= H; p.let -= H; p.coyote = p.on ? F.coyote : p.coyote - H; if (q.x && !p.hold) p.face = q.x > 0 ? 1 : -1
    if (p.hold && (!q.hold || p.hold === 3 && (p.grip -= H) < 0)) { p.letRef = p.hold === 2 ? 100 + p.ref : p.hold === 4 ? 200 + p.ref : 300; p.let = p.hold === 1 ? 0 : .22; if (p.hold > 1) p.coyote = F.coyote; p.hold = 0 }
    if (!p.hold && q.hold) grab(W, S, i)
    if (p.hold > 1 && p.want > 0) { // leap off whatever you are holding
      p.want = 0; const k = p.hold; p.letRef = k === 2 ? 100 + p.ref : k === 4 ? 200 + p.ref : 300; p.let = k === 3 ? .16 : .3; p.hold = 0; if (k === 4) { p.vy = min(p.vy, 0) * .9 - F.jump * .52; p.vx += q.x * 30 } else { p.vx = q.x * F.run; p.vy = -F.jump * F.leap } p.cutting = 1; if (q.x) p.face = q.x > 0 ? 1 : -1 } }
  // who is the anchor, and is the rope locked
  const [a, b] = P, one = (a.hold ? 1 : 0) + (b.hold ? 1 : 0) === 1, k = a.hold ? 0 : 1, an = P[k], fr = P[1 - k]
  S.slack -= H; if (fr.on || a.hold && b.hold) S.slack = 0
  if (S.lock && one && !fr.on && fr.want > 0 && gap(W, S) > S.lock - 3) { fr.want = 0; S.lock = 0; S.slack = .75; fr.vy = min(fr.vy, 0) * .95 - F.jump * .5; fr.vx += inp[1 - k].x * 25; fr.cutting = 1 }
  if (one && S.slack <= 0 && !fr.on && fr.coyote <= 0 && fr.vy > 0 && (an.hold > 1 || fr.y > an.y + 8)) { if (!S.lock) S.lock = clamp(gap(W, S), F.shortest, F.rope) } else if (!one || fr.on) S.lock = 0
  const pulling = one && an.hold === 1 && inp[k].jump && gap(W, S) > F.shortest; if (pulling) S.lock = max(F.shortest, (S.lock || gap(W, S)) - F.haul * H)
  const L = S.lock || F.rope, taut = gap(W, S) > L - 1.5
  for (let i = 0; i < 2; i++) { const p = P[i], q = inp[i]; if (p.hold && p.hold < 4) { p.vx = p.vy = 0; p.x += clamp(p.hx - p.x, -2, 2); p.y += clamp(p.hy - p.y, -2.5, 2.5); if (p.hold > 1) p.on = 0; continue } if (p.hold === 4) continue
    const hanging = !p.on && S.lock && taut && P[1 - i].hold
    if (p.on) { const v = q.x * F.run, r = (q.x ? F.accel : F.stop) * H; p.vx += clamp(v - p.vx, -r, r) } else if (hanging) { const c = path(W, S), o = P[1 - i], px = c ? c[0] : o.x, py = c ? c[1] : o.y - F.waist, dx = p.x - px, dy = p.y - F.waist - py, d = len(dx, dy) || 1; if (dy > -20) { p.vx += q.x * F.pump * (dy / d) * H; p.vy -= q.x * F.pump * (dx / d) * H } p.vx *= 1 - F.swingDrag * H; p.vy *= 1 - F.swingDrag * H }
    else if (q.x && (abs(p.vx) < F.run || p.vx * q.x < 0)) p.vx = clamp(p.vx + q.x * F.air * H, -max(F.run, abs(p.vx)), max(F.run, abs(p.vx))); else if (!q.x && abs(p.vx) < F.run) p.vx -= clamp(p.vx, -F.air * .35 * H, F.air * .35 * H)
    if (p.want > 0 && p.coyote > 0) { p.want = 0; p.coyote = 0; p.vy = -F.jump; p.on = 0; p.cutting = 1 }
    if (p.cutting && p.vy < 0 && !q.jump) { p.vy *= F.cut; p.cutting = 0 } if (p.vy >= 0) p.cutting = 0
    p.vy = min(F.top, p.vy + (p.vy < 0 || hanging ? F.up : F.down) * H) }
  // swing ropes: a weight on a string, heavier when someone holds on
  for (let j = 0; j < S.knots.length; j++) { const o = W.knots[j], q = S.knots[j]; let push = 0, on = 0; for (let i = 0; i < 2; i++) if (P[i].hold === 4 && P[i].ref === j) { push += inp[i].x; on++ }
    const dx = q.x - o.x, dy = q.y - o.y, d = len(dx, dy) || 1, ux = dx / d, uy = dy / d; q.vy += F.up * H; if (on) { const f = F.pump * push / on * H; q.vx += f * uy; q.vy -= f * ux } const drag = 1 - (on ? F.swingDrag : .9) * H; q.vx *= drag; q.vy *= drag
    const v = q.vx * ux + q.vy * uy; q.vx -= v * ux; q.vy -= v * uy; q.x += q.vx * H; q.y += q.vy * H; const ex = q.x - o.x, ey = q.y - o.y, e = len(ex, ey) || 1; q.x = o.x + ex / e * o.r; q.y = o.y + ey / e * o.r }
  rope(W, S, L)
  for (let i = 0; i < 2; i++) { const p = P[i]; if (p.hold && p.hold < 4) continue; if (p.hold === 4) { ride(W, S, p); continue } slide(W, p, p.vx * H, 0, S.lock && taut); slide(W, p, 0, p.vy * H, 0) }
  stretch(W, S, L)
}
function ride(W, S, p) { const o = W.knots[p.ref], q = S.knots[p.ref], u = 1 - p.slot * 30 / o.r, x = o.x + (q.x - o.x) * u, y = o.y + (q.y - o.y) * u + FEEL.hand; if (hits(W, x, y)) { q.vx *= -.3; q.vy *= -.3 } p.x += clamp(x - p.x, -5, 5); p.y += clamp(y - p.y, -5, 5); p.vx = q.vx * u; p.vy = q.vy * u; p.on = 0 }
// how easily someone moves along the rope: not at all when anchored, only along the arc when on a swing rope
function ease(W, S, p, nx, ny) { if (p.hold === 4) { const o = W.knots[p.ref], q = S.knots[p.ref], t = ((q.y - o.y) * nx - (q.x - o.x) * ny) / o.r; return t * t * .6 } return p.hold ? 0 : 1 }
function pushAlong(W, S, p, nx, ny, v) { if (p.hold === 4) { const o = W.knots[p.ref], q = S.knots[p.ref], tx = (q.y - o.y) / o.r, ty = -(q.x - o.x) / o.r, k = (tx * nx + ty * ny) * v; q.vx += tx * k; q.vy += ty * k } else { p.vx += nx * v; p.vy += ny * v } }
function rope(W, S, L) { // stop them moving apart once the rope is tight
  const [a, b] = S.p, c = path(W, S); let ax, ay, bx, by, d
  if (c) { const s = S.p[c[3]], h = S.p[1 - c[3]], dx = h.x - c[0], dy = h.y - FEEL.waist - c[1]; d = len(dx, dy) || 1; if (c[2] + d < L) return; S.tight = 1; const nx = dx / d, ny = dy / d, sx = c[0] > s.x ? 1 : -1, ws = s.hold ? 0 : 1, wh = ease(W, S, h, nx, ny), out = h.vx * nx + h.vy * ny - s.vx * sx; if (out <= 0 || ws + wh === 0) return; pushAlong(W, S, h, nx, ny, -out * (wh ? 1 : 0) * wh / (ws + wh) / (wh || 1)); if (ws) s.vx += sx * out / (ws + wh); return }
  ax = a.x; ay = a.y; bx = b.x; by = b.y; const dx = bx - ax, dy = by - ay; d = len(dx, dy) || 1; if (d < L) return; S.tight = 1
  const nx = dx / d, ny = dy / d, wa = ease(W, S, a, nx, ny), wb = ease(W, S, b, nx, ny), out = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (out <= 0 || wa + wb === 0) return; const j = out / (wa + wb); if (wa) pushAlong(W, S, a, nx, ny, a.hold === 4 ? j * .6 : j); if (wb) pushAlong(W, S, b, nx, ny, b.hold === 4 ? -j * .6 : -j)
}
function stretch(W, S, L) { // take back any stretch, gently, without passing through rock
  const c = path(W, S), [a, b] = S.p; if (c) { const s = S.p[c[3]], h = S.p[1 - c[3]], dx = h.x - c[0], dy = h.y - FEEL.waist - c[1], d = len(dx, dy) || 1, over = min(4, c[2] + d - L); if (over <= 0) return; const ws = s.hold ? 0 : 1, wh = h.hold ? 0 : 1, w = ws + wh; if (!w) return; if (wh) { slide(W, h, -dx / d * over / w, 0, 1); slide(W, h, 0, -dy / d * over / w, 1) } if (ws) slide(W, s, (c[0] > s.x ? 1 : -1) * over / w, 0, 0); return }
  const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy) || 1, over = min(4, d - L); if (over <= 0) return; const wa = a.hold ? 0 : 1, wb = b.hold ? 0 : 1, w = wa + wb; if (!w) return
  if (wa) { slide(W, a, dx / d * over / w, 0, 1); slide(W, a, 0, dy / d * over / w, 1) } if (wb) { slide(W, b, -dx / d * over / w, 0, 1); slide(W, b, 0, -dy / d * over / w, 1) }
}
