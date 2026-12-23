// One step of the whole game: the physics, plus campfires, water, a double death and the end.
// The online room and both phones run this same function, so they agree on everything. No clocks and no drawing in here.
import { world, begin, tick, copy } from '../levels/lib/physics.mjs'

/** ticks: how long a double death plays before you both restart, and how long the cheer at the end lasts */
export const OVER = 96, END = 204
/** room codes: no vowels, so a code is never a word, and no 0, 1 or I to mix up */
export const CODE = 'BCDFGHJKLMNPQRSTVWXZ'
export const isCode = c => c.length === 5 && [...c].every(k => CODE.includes(k))
const SKY = 44 // short maps get empty sky on top, so everything that hangs has something to hang from

export const sky = rows => { const r = rows.slice(); while (r.length < SKY) r.unshift('.'.repeat(r[0].length)); return r }

/** the five buttons as one small number, to send, and back again */
export const toBits = q => (q.x < 0 ? 1 : 0) | (q.x > 0 ? 2 : 0) | (q.jump ? 4 : 0) | (q.hold ? 8 : 0) | (q.pull ? 16 : 0)
export const toPress = b => ({ x: (b & 2 ? 1 : 0) - (b & 1 ? 1 : 0), jump: (b & 4) > 0, hold: (b & 8) > 0, pull: (b & 16) > 0 })

/** fire: the campfire you both come back to, or -1 for the start. life: goes up by one at every restart, and why says what caused it */
export function openMatch(rows) {
  const W = world(sky(rows))
  return { W, S: begin(W), fire: -1, lit: W.fires.map(() => 0), life: 0, why: '', over: 0, done: 0 }
}
export const copyMatch = M => ({ ...M, S: copy(M.S), lit: M.lit.slice() })

/** both alive again, at the last campfire or at the start */
export function goBack(M, why) {
  const { W } = M, held = M.S.p.map(p => p.was), f = W.fires[M.fire], S = begin(W)
  if (f) S.p.forEach((p, i) => {
    p.x = f[0] + (i ? 14 : -14)
    if (!W.at(p.x - 8, f[1] + 5) || !W.at(p.x + 8, f[1] + 5) || W.at(p.x, f[1] - 19)) p.x = f[0]
    p.y = p.top = f[1]
  })
  S.p.forEach((p, i) => { p.was = held[i] }) // a Jump still held down doesn't jump again by itself
  M.S = S; M.over = 0; M.life++; M.why = why
  return M
}

/** one step of 1/60 s. a and b: each climber's buttons, as bits. Changes M and returns it */
export function stepMatch(M, a, b) {
  const { W } = M, S = tick(W, M.S, M.done ? [toPress(0), toPress(0)] : [toPress(a), toPress(b)])
  W.fires.forEach(([x, y], k) => {
    if (!M.lit[k] && S.p.some(p => p.on && Math.abs(x - p.x) < 92 && Math.abs(y - p.y) < 12)) { M.lit[k] = 1; M.fire = k }
  })
  if (M.done) { M.done++; return M }
  if (S.wet) return goBack(M, 'wet')
  if (S.over && ++M.over >= OVER) return goBack(M, 'over')
  const F = W.F, up = S.p.filter(p => !p.dead)
  if (F && up.length && up.every(p => (p.on || p.hold) && Math.abs(p.x - F[0]) < 60 && Math.abs(p.y - F[1]) < 60)) M.done = 1
  return M
}
