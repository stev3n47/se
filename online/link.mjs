// The phone's side of the room. The room is always right, but its answer takes a moment to arrive. So the phone runs the same
// step a little ahead with your own buttons, and assumes your partner keeps pressing what they pressed last. When the room's word
// comes in, the phone starts again from there. You feel your own buttons at once, and small mistakes about your partner glide away.
import { openMatch, copyMatch, stepMatch } from './match.mjs'

const MS = 1000 / 60, KEEP = 256
const BEAT = 24        // say something at least this often, in steps, so the room knows you are there
const JUMP = 12        // a climber that moves this many pixels at once, because the guess was wrong, is something you can see
const AHEAD = 22       // never guess further ahead than this. On a slower line your buttons feel a little late instead
const SPARE = 1.5      // how many steps early your presses should reach the room

export class Link {
  /** send(message) goes to the room */
  constructor(send) {
    this.send = send; this.me = 0; this.M = null; this.live = false; this.ms = 0
    this.stats = { corrections: 0, jumps: 0, worst: 0, late: 0, wrong: 0 } // corrections: every nudge over a pixel. jumps: the ones you can see
  }
  /** a level begins, or you are back in one. rows: null keeps the map you have */
  start(rows, t, M, route) {
    const W = rows ? openMatch(rows, route).W : this.M.W
    this.M = { ...M, W }; this.at(t)
  }
  /** stand still at step t, exactly where the room says */
  at(t) {
    this.C = this.n = t; this.H = new Array(KEEP); this.H[t % KEEP] = this.M; this.mine = new Array(KEEP).fill(0)
    this.theirs = 0; this.next = []; this.sent = -1; this.sentAt = -99; this.live = false
  }
  get(t) { const m = t <= this.n && t > this.n - KEEP + 2 ? this.H[t % KEEP] : null; return m ?? null }

  // ---- what the room says
  hold(m, now) { this.M = { ...m.M, W: this.M.W }; this.at(m.t) }
  go(m, now) {
    this.at(m.t); this.live = true; this.zero = now + m.in - m.t * MS
    this.lead = this.led = this.led > 0 ? this.lead : Math.min(AHEAD, this.ms / MS + SPARE + 1); this.low = 99; this.lowAt = now
  }
  /** not started yet, and the room says once more when it will. The earliest word is the right one: any other was held up on its way */
  soon(m, now) { if (this.live && this.n === m.t) this.zero = Math.min(this.zero, now + m.in - m.t * MS) }
  /** steps that are now certain. r: how many, with which buttons. q: what your partner has pressed for steps still to come */
  news(m, now) {
    if (!this.live) return
    for (const [n, a, b] of m.r) for (let k = 0; k < n; k++) { this.M = stepMatch(copyMatch(this.M), a, b); this.C++; this.H[this.C % KEEP] = this.M; this.theirs = this.me ? a : b }
    if (m.M) { if (this.C === m.t && m.M.life === this.M.life && JSON.stringify(m.M.S) !== JSON.stringify(this.M.S)) this.stats.wrong++; this.M = { ...m.M, W: this.M.W }; this.C = m.t; this.H[this.C % KEEP] = this.M }
    this.next = m.q; if (this.C > this.n) this.n = this.C
    if (m.r.length) { const z = now - this.C * MS; this.zero = z < this.zero ? z : this.zero + (z - this.zero) * .002 } // word that comes during 3, 2, 1, like a skip, says nothing about the time
    if (m.e !== undefined) { // are my presses getting there in time?
      if (m.e < 1) { this.stats.late++; this.lead = Math.min(AHEAD, this.lead + Math.min(3, 1 - m.e)); this.low = 99; this.lowAt = now }
      this.low = Math.min(this.low, m.e); if (now - this.lowAt > 4000) { if (this.low > SPARE + 1.5 && this.low < 99) this.lead = Math.max(1, this.lead - .5); this.low = 99; this.lowAt = now }
    }
    for (let t = this.C + 1; t <= this.n; t++) this.guess(t)
  }
  guess(t) {
    let b = this.theirs; for (const [at, v] of this.next) if (at <= t) b = v
    const a = this.mine[t % KEEP]; this.H[t % KEEP] = stepMatch(copyMatch(this.H[(t - 1) % KEEP]), this.me ? b : a, this.me ? a : b)
  }
  /** call once a frame. press() gives your buttons as bits, once for every step. Returns the step you should see now, with a fraction */
  frame(now, press) {
    if (!this.live) return this.n
    const dt = Math.min(6, (now - (this.was ?? now)) / MS); this.was = now
    this.led += Math.max(-.1 * dt, Math.min(.2 * dt, this.lead - this.led)) // speed up or slow down a little, never jump
    const goal = Math.min((now - this.zero) / MS + this.led, this.C + 60); if (goal < this.n) return this.n
    for (let k = Math.floor(goal) - this.n; k > 0; k--) {
      this.n++; const b = press(); this.mine[this.n % KEEP] = b; this.guess(this.n)
      if (b !== this.sent || this.n - this.sentAt >= BEAT) { this.send([this.n, b]); this.sent = b; this.sentAt = this.n }
    }
    return goal
  }
  /** the steps as you see them. shown: the state on screen now, for step t. Returns the state for step t + 1, with any correction spread over the next steps */
  view(shown, t) {
    const old = this.get(t), next = this.get(t + 1); if (!next) return null
    const V = copyMatch(next); if (!old || old.life !== next.life || shown.life !== next.life) return V
    const ease = (v, s, o, far) => { const x = s.x - o.x, y = s.y - o.y, d = Math.hypot(x, y); if (d < .01 || d > far) return; if (d > this.stats.worst) this.stats.worst = d; if (d > 1) this.stats.corrections++; if (d > JUMP) this.stats.jumps++; v.x += x * .86; v.y += y * .86 }
    V.S.p.forEach((p, i) => ease(p, shown.S.p[i], old.S.p[i], 120)); V.S.knots.forEach((k, i) => ease(k, shown.S.knots[i], old.S.knots[i], 60))
    return V
  }
}
