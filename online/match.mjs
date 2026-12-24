// One step of the whole game: the physics, plus campfires, water, a double death, the end, and counting falls and rescues.
// The online room and both phones run this same function, so they agree on everything. No clocks and no drawing in here.
import { T, FEEL, world, begin, tick, copy, hangs } from '../levels/lib/physics.mjs'

/** ticks: how long a double death plays before you both restart, and how long the cheer at the end lasts */
export const OVER = 96, END = 204
/** falls on one stretch before the game offers to skip to the next campfire. LONG: steps on one stretch that count the same, for when you can't even get high enough to fall (4 minutes). AGAIN: then it offers once more every 2 minutes */
export const STUCK = 5, LONG = 4 * 3600, AGAIN = 2 * 3600
/** room codes: no vowels, so a code is never a word, and no 0, 1 or I to mix up */
export const CODE = 'BCDFGHJKLMNPQRSTVWXZ'
export const isCode = c => c.length === 5 && [...c].every(k => CODE.includes(k))
const SKY = 44 // short maps get empty sky on top, so everything that hangs has something to hang from

export const sky = rows => { const r = rows.slice(); while (r.length < SKY) r.unshift('.'.repeat(r[0].length)); return r }

/** the five buttons as one small number, to send, and back again */
export const toBits = q => (q.x < 0 ? 1 : 0) | (q.x > 0 ? 2 : 0) | (q.jump ? 4 : 0) | (q.hold ? 8 : 0) | (q.pull ? 16 : 0)
export const toPress = b => ({ x: (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), jump: (b & 4) > 0, hold: (b & 8) > 0, pull: (b & 16) > 0 })

// ---- the tale of a climb: falls, rescues, and how often you fell since the last campfire
/** learn a map's route: which way it goes, and which campfire comes after which. route: the level file's list of [x, h] in tiles, counted from the bottom */
export function survey(W, route) {
  W.path = (Array.isArray(route) ? route : []).slice(0, 400).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([x, h]) => [(x + .5) * T, (W.h - h) * T])
  const key = W.fires.map(([x, y]) => W.path.length ? along(W, x, y) : (x - W.A[0]) ** 2 + (y - W.A[1]) ** 2), last = i => W.F && W.fires[i][0] === W.F[0] && W.fires[i][1] === W.F[1] ? 1 : 0
  W.way = W.fires.map((_, i) => i).sort((a, b) => last(a) - last(b) || key[a] - key[b]); return W
}
/** how far along the route this spot is. Height counts more, so the ledge you stand on wins from the one above it */
function along(W, x, y) { let best = -1, least = Infinity; W.path.forEach(([X, Y], i) => { const d = (X - x) ** 2 + 9 * (Y - y) ** 2; if (d < least) { least = d; best = i } }); return best }
/** the campfire after the furthest one you lit, or -1. A level with one campfire and an end, like Practice, is a playground: nothing to skip */
export const ahead = ({ W, lit }) => { if (W.fires.length < 3) return -1; let k = -1; W.way.forEach((f, i) => { if (lit[f]) k = i }); return W.way[k + 1] ?? -1 }
export const newTale = () => ({ falls: 0, saves: 0, stuck: 0, since: 0, wait: 0, best: -1, hung: [0, 0] })
/** a new campfire: a new stretch begins */
export const onward = N => { N.stuck = N.since = 0 }
/** you are both back at a campfire: the next fall is a new one */
export const afresh = N => { N.best = -1; N.hung = [0, 0]; N.wait = 0 }
const fell = N => { if (!N.wait) { N.falls++; N.stuck++ } N.wait = 90 } // you are on one rope, so falling together is one fall
/** one step of the physics, while keeping the tale. A fall: you land well behind where you were, die, or end up in the water. Height alone says little, because going down is sometimes the way.
 *  A rescue: your partner pulls you up at least a tile, or the rope catches you after a long drop, and you get hold of something again */
export function follow(N, W, S, inp) {
  const was = S.p.map((p, i) => [p.top, p.on, hangs(W, S, i)]), rope = S.lock || FEEL.rope; tick(W, S, inp); if (N.wait) N.wait--
  N.since = (N.since || 0) + 1; if (N.since >= LONG && (N.since - LONG) % AGAIN === 0) N.stuck = Math.max(STUCK, N.stuck + 1)
  S.p.forEach((p, i) => {
    const [top, on, hung] = was[i], drop = p.y - top; if (p.died) fell(N); if (p.dead) { N.hung[i] = 0; return }
    if (hangs(W, S, i)) { N.hung[i] = !hung && drop > 4.5 * T ? 99 : N.hung[i] + Math.max(0, rope - (S.lock || FEEL.rope)); return }
    if (!p.on && !p.hold) { N.hung[i] = Math.max(0, N.hung[i] - 4); return } // let go: a launch is not a rescue
    if (N.hung[i] >= T) N.saves++; N.hung[i] = 0
    if (!p.on || on && S.t % 16) return; const k = along(W, p.x, p.y)
    if (!on && (W.path.length ? drop > 3 * T && N.best - k > 1 : drop > 6 * T)) { fell(N); N.best = k } else N.best = Math.max(N.best, k)
  })
  if (S.wet) fell(N); return S
}

/** N: the tale. fire: the campfire you both come back to, or -1 for the start. life: goes up by one at every restart, and why says what caused it */
export function openMatch(rows, route) {
  const W = survey(world(sky(rows)), route)
  return { W, S: begin(W), fire: -1, lit: W.fires.map(() => 0), life: 0, why: '', over: 0, done: 0, N: newTale() }
}
export const copyMatch = M => ({ ...M, S: copy(M.S), lit: M.lit.slice(), N: { ...M.N, hung: M.N.hung.slice() } })

/** both alive again, at the last campfire or at the start */
export function goBack(M, why) {
  const { W } = M, held = M.S.p.map(p => p.was), f = W.fires[M.fire], S = begin(W)
  if (f) S.p.forEach((p, i) => {
    p.x = f[0] + (i ? 14 : -14)
    if (!W.at(p.x - 8, f[1] + 5) || !W.at(p.x + 8, f[1] + 5) || W.at(p.x, f[1] - 19)) p.x = f[0]
    p.y = p.top = f[1]
  })
  S.p.forEach((p, i) => { p.was = held[i] }) // a Jump still held down doesn't jump again by itself
  M.S = S; M.over = 0; M.life++; M.why = why; afresh(M.N)
  return M
}
/** past the spot you're stuck on: both alive again at the next campfire */
export function skip(M) { const f = ahead(M); if (f >= 0) { M.fire = f; M.lit[f] = 1; onward(M.N); goBack(M, 'skip') } return M }

/** one step of 1/60 s. a and b: each climber's buttons, as bits. Changes M and returns it */
export function stepMatch(M, a, b) {
  const { W } = M, S = follow(M.N, W, M.S, M.done ? [toPress(0), toPress(0)] : [toPress(a), toPress(b)])
  W.fires.forEach(([x, y], k) => {
    if (!M.lit[k] && S.p.some(p => p.on && Math.abs(x - p.x) < 92 && Math.abs(y - p.y) < 12)) { M.lit[k] = 1; M.fire = k; onward(M.N) }
  })
  if (M.done) { M.done++; return M }
  if (S.wet) return goBack(M, 'wet')
  if (S.over && ++M.over >= OVER) return goBack(M, 'over')
  const F = W.F, up = S.p.filter(p => !p.dead)
  if (F && up.length && up.every(p => (p.on || p.hold) && Math.abs(p.x - F[0]) < 60 && Math.abs(p.y - F[1]) < 60)) M.done = 1
  return M
}
