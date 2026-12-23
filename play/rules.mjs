// What the toy adds on top of the physics: what happens after a death, in the water and at the campfire.
// Like tick(), step() is one fixed slice of 1/60 s that takes both players' buttons, so an online room can run it later.
import { begin, tick, revive } from '../levels/lib/physics.mjs'

/** the beat after a death: this many steps, played at this speed. 12 steps at a quarter speed is .8 s */
export const BEAT = 12, SLOW = .25
const NEAR = 20 // how close to the campfire counts as reaching it, in pixels

/** wake: does the body wake up when the survivor reaches a campfire? */
export const start = W => ({ W, S: begin(W), wake: false, beat: 0 })

/** back to the start, both alive */
export function restart(G) {
  const was = G.S.p.map(p => p.was)
  G.S = begin(G.W); G.beat = 0
  G.S.p.forEach((p, i) => { p.was = was[i] }) // a Jump that is still held down doesn't jump again by itself
}

const atFire = (W, p) => p.on && W.fires.some(([x, y]) => Math.abs(p.x - x) < NEAR && Math.abs(p.y - y) < 2)

/** One step. Returns what happened, as a list of [what, who] */
export function step(G, inp) {
  const S = tick(G.W, G.S, inp), news = []
  S.p.forEach((p, i) => { if (p.died) { G.beat = BEAT; news.push(['died', i]) } }) // died is 1 for a single step, so it has to be read here and not once a frame
  if (S.wet) { restart(G); news.push(['wet', -1]); return news }
  if (G.beat) { G.beat--; return news }
  if (S.over) { restart(G); news.push(['over', -1]); return news }
  const i = S.p[0].dead ? 0 : S.p[1].dead ? 1 : -1
  if (G.wake && i >= 0 && atFire(G.W, S.p[1 - i])) { revive(S, i); news.push(['woke', i]) }
  return news
}
