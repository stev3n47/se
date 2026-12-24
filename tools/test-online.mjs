// Runs the online room and two pretend phones over a pretend bad connection, much faster than real time.
//   node tools/test-online.mjs
// The test pair's own climb is pressed on two phones that each see the game through their own delay.
import fs from 'node:fs'
import { Room, goodLevel } from '../online/room.mjs'
import { Link } from '../online/link.mjs'
import { toBits, openMatch, stepMatch, isCode, CODE, ahead, skip, STUCK, LONG, AGAIN, copyMatch } from '../online/match.mjs'
import { Pair, buttons } from '../levels/lib/climber.mjs'
import { build } from '../levels/lib/core.mjs'
import { dice as roll } from '../levels/lib/seed.mjs'
import { world } from '../levels/lib/physics.mjs'

const D = JSON.parse(fs.readFileSync(new URL('../levels/distances.json', import.meta.url)))
const load = id => ({ id, name: id, rows: fs.readFileSync(new URL(`../levels/${id}/map.txt`, import.meta.url), 'utf8').replace(/\r/g, '').trimEnd().split('\n'), set: JSON.parse(fs.readFileSync(new URL(`../levels/${id}/level.json`, import.meta.url))), shape: 'climb' })
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(yes ? '  ok   ' : '  FAIL ', what) }
const dice = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed = seed + Math.imul(seed ^ seed >>> 7, 61 | seed) ^ seed; return ((seed ^ seed >>> 14) >>> 0) / 4294967296 }

/** a room, two phones and the line between them. delay: one way, in ms. jitter: up to this much more. stall: how often a message is stuck for 180 ms */
class World_ {
  constructor({ delay = 40, jitter = 20, stall = 0, seed = 1, saved } = {}) {
    Object.assign(this, { now: 1000, posts: [], delay, jitter, stall, rnd: dice(seed), sent: 0, told: 0, bytes: 0, store: saved })
    this.phones = [0, 1].map(i => ({ i, up: false, hidden: false, link: null, press: () => 0, seen: [], last: 0, at: 0, V: null, tk: 0, jump: 0, rows: null, n: 0, id: 'phone' + i }))
    this.room = this.make()
  }
  make() { return new Room({ now: this.now, send: (i, m) => this.post(this.seatOf[i], m), save: d => { this.store = JSON.parse(JSON.stringify(d)) } }, this.store) }
  seatOf = []
  wire(p, dir) { const q = this.delay + this.rnd() * this.jitter + (this.rnd() < this.stall ? 180 : 0), k = dir + p.i; this.line ??= {}; return this.line[k] = Math.max(this.line[k] ?? 0, this.now + q) } // in order, like the real thing
  post(p, m) { if (!p?.up) return; const s = JSON.stringify(m); this.told++; this.bytes += s.length; this.posts.push([this.wire(p, 'd'), p, p.life, () => this.phone(p, JSON.parse(s))]) }
  say(p, m) { if (!p.up) return; const s = JSON.stringify(m); this.sent++; this.posts.push([this.wire(p, 'u'), p, p.life, () => this.room.hear(p.seat, JSON.parse(s), this.now)]) }
  join(i, make = false) {
    const p = this.phones[i]; p.up = true; p.life = (p.life ?? 0) + 1; p.link ??= new Link(m => this.say(p, m)); p.seat = this.room.seat(p.id, make, this.now)
    if (typeof p.seat === 'number') { this.seatOf[p.seat] = p; this.room.join(p.seat, p.id, this.now) } return p.seat
  }
  drop(i, quietly) { const p = this.phones[i]; p.up = false; p.life++; if (!quietly) this.room.leave(p.seat, this.now) }
  phone(p, m) {
    const L = p.link; p.seen.push(m.k); p[m.k] = m
    if (m.k === 'room') { L.me = m.me; L.ms = this.delay * 2; if (m.M && m.climbing) { L.start(m.level.rows, m.t, m.M, m.level.set.route); p.tk = m.t; p.V = L.get(m.t); this.say(p, { k: 'ready', n: m.n }) } }
    else if (m.k === 'level') { L.start(m.level.rows, m.t, m.M, m.level.set.route); p.tk = m.t; p.V = L.get(m.t); this.say(p, { k: 'ready', n: m.n }) }
    else if (m.k === 'hold') { L.hold(m, this.now); p.tk = m.t; p.V = L.get(m.t); if (m.why === 'gone' && m.who === L.me && !p.hidden) this.say(p, { k: 'back' }) }
    else if (m.k === 'go') { L.go(m, this.now); p.tk = m.t; p.V = L.get(m.t) } else if (m.k === 't') L.news(m, this.now)
  }
  /** let ms go by: the room's clock, both phones' screens, and every message when it is due */
  run(ms, each) {
    for (const end = this.now + ms; this.now < end;) {
      this.now += 4
      const due = this.posts.filter(q => q[0] <= this.now); this.posts = this.posts.filter(q => q[0] > this.now); for (const [, p, life, go] of due) if (p.life === life) go()
      if (this.now % 16 < 4 && this.room.busy()) this.room.run(this.now)
      for (const p of this.phones) if (p.up && !p.hidden && p.link.M && (this.now + p.i * 7) % 16 < 4) {
        const g = Math.floor(p.link.frame(this.now, () => p.press(p.link.n)))
        while (p.tk < g) { const V = p.link.view(p.V, p.tk); if (!V) break; const step = Math.max(...V.S.p.map((q, i) => Math.hypot(q.x - p.V.S.p[i].x, q.y - p.V.S.p[i].y))); if (V.life === p.V.life) p.jump = Math.max(p.jump, step); p.V = V; p.tk++ }
      }
      if (each?.()) return true
    }
  }
}
const recorded = lv => { const p = new Pair(world(lv.rows), build(lv.rows, lv.set, D), roll(lv.id)); p.run(); return p.keys }

console.log('the rules')
ok(isCode('BCDFG') && !isCode('BCDF') && !isCode('ABCDE') && CODE.length === 20, 'room codes are five letters with no vowels')
{ const l = load('rope-toy'); ok(goodLevel(l) && !goodLevel({ ...l, rows: l.rows.slice(1).concat('x') }) && !goodLevel({ ...l, rows: ['<b>'] }) && !goodLevel(null), 'the room only takes a real map') }
const LV = Object.fromEntries(['rope-toy', 'tide-line', 'the-arch'].map(id => [id, load(id)])), KEYS = Object.fromEntries(Object.values(LV).map(l => [l.id, recorded(l)]))
for (const l of Object.values(LV)) if (l.id !== 'rope-toy') { const M = openMatch(l.rows, l.set.route), k = KEYS[l.id]; let n = 0; for (; n < k.length / 4 + 300 && !M.done; n++) { const b = n < k.length / 4 ? buttons(k, n).map(toBits) : [0, 0]; stepMatch(M, b[0], b[1]) } ok(M.done && !M.life, `${l.id}: the test pair's climb ends at the top with the shared rules, ${Math.round(n / 60)} s`); ok(!M.N.falls && M.N.saves > 0, `and counts no falls and ${M.N.saves} rescues on the way`)
  const Q = openMatch(l.rows, l.set.route); let hops = 0; for (let i = 0; i < 1500 && !Q.done; i++) { if (i % 30 === 20 && ahead(Q) >= 0) { skip(Q); hops++ } stepMatch(Q, 0, 0) } ok(Q.done && hops === Q.W.fires.length - 1 && Q.lit.every(Boolean), `skipping goes from campfire to campfire in the right order, ${hops} times, and ends at the top`) }
{ const l = LV['the-arch'], M = openMatch(l.rows, l.set.route), right = toBits({ x: 1 }); let n = 0; for (; n < 6000 && M.life < 3; n++) stepMatch(M, right, right); ok(M.life === 3 && M.N.falls === 3 && M.N.stuck === 3, 'three walks into the sea together count as three falls, not six') }
{ const l = LV['rope-toy'], M = openMatch(l.rows, l.set.route); M.N.stuck = 9; ok(ahead(M) === -1, 'Practice is a playground, so it never offers to skip') }
{ // beginners who can't get high enough to fall need the offer most
  const l = LV['tide-line'], M = openMatch(l.rows, l.set.route), d = roll('beginners'), keys = [0, 0], until = [0, 0]; let n = 0, last = 0, fires = 0; for (; n < LONG * 3 && M.N.stuck < STUCK && !M.done; n++) { for (const i of [0, 1]) if (n >= until[i]) { keys[i] = toBits({ x: d.pick([1, 0, -1]), jump: d.chance(35), hold: d.chance(35) }); until[i] = n + d.int(8, 70) } const f = M.fire; stepMatch(M, ...keys); if (M.fire !== f) { last = n + 1; fires++ } }
  ok(M.N.stuck >= STUCK && n - last <= LONG && M.N.falls < STUCK, `beginners pressing at random on Tide Line get the offer after ${((n - last) / 3600).toFixed(1)} minutes on one stretch, with ${M.N.falls} falls`); const was = M.N.stuck; for (let i = 0; i < AGAIN; i++) stepMatch(M, 0, 0); ok(M.N.stuck === was + 1, 'and once more two minutes later'); skip(M); ok(M.N.stuck === 0 && M.N.since === 0, 'a new campfire starts the clock again') }

console.log('two phones, one climb')
for (const [name, net] of [['same Wi-Fi', { delay: 8, jitter: 6 }], ['two homes', { delay: 30, jitter: 20 }], ['mobile data', { delay: 55, jitter: 45 }], ['bad mobile data', { delay: 90, jitter: 80, stall: .01 }]]) for (const id of ['tide-line', 'the-arch']) {
  const w = new World_({ ...net, seed: 7 }), k = KEYS[id]; w.join(0, true); w.run(300); w.join(1); w.run(300); const from = w.now
  w.say(w.phones[0], { k: 'open', level: LV[id] }); for (const p of w.phones) p.press = t => t * 4 <= k.length && t > 0 ? toBits(buttons(k, t - 1)[p.seat]) : 0
  let top = false; w.run(k.length / 240 * 1000 + 8000, () => { top = top || w.phones.every(p => p.seen.includes('end')); return top })
  const [a, b] = w.phones.map(p => p.link.stats), secs = (w.now - from) / 1000
  console.log(`  ${name}, ${id}: ${top ? 'both at the top' : 'not at the top'}. Late presses ${a.late + b.late}, biggest correction ${Math.max(a.worst, b.worst).toFixed(0)} px, ahead by ${w.phones.map(p => p.link.led.toFixed(1)).join(' and ')} steps, each phone sends ${(w.sent / 2 / secs).toFixed(1)} and gets ${(w.told / 2 / secs).toFixed(0)} messages a second, ${(w.bytes / 2 / secs / 1024).toFixed(1)} KB/s`)
  ok(a.wrong + b.wrong === 0, 'the phones and the room always worked out exactly the same thing')
  if (net.delay < 50) ok(top, 'it goes as it would on one screen')
}

console.log('stopping and carrying on')
{ // both start Tide Line, then things go wrong
  const w = new World_({ delay: 40, jitter: 20, seed: 3 }), [a, b] = w.phones, k = KEYS['tide-line'], M = () => w.room.M, pos = () => M().S.p.map(p => [p.x, p.y]).flat().join(), climb = () => { for (const p of w.phones) p.press = t => t > 0 && t * 4 <= k.length ? toBits(buttons(k, t - 1)[p.seat]) : 0 }
  ok(w.join(1) === 'none', 'a code nobody made is not a room'); b.up = false; w.join(0, true); w.run(300)
  ok(a.seats.here.join() === 'true,false', 'the first phone waits alone'); w.join(1); w.run(300)
  ok(a.seats.here.join() === 'true,true' && b.room.me === 1, 'the second gets the other climber, and both know')
  ok(w.room.seat('stranger', false, w.now) === 'full' && w.room.seat('stranger', true, w.now) === 'taken', 'a third phone can’t get in')
  w.say(b, { k: 'open', level: LV['tide-line'] }); w.run(3000); ok(w.phones.every(p => p.link.live && p.link.n > 60), 'either of you can start a level')
  climb(); while (!M().S.p.some((p, i) => !p.on && !p.hold && M().S.p[1 - i].hold)) w.run(20)
  const climbAgain = () => { const z = w.room.T; for (const p of w.phones) p.press = t => t > z + 30 && (t - z - 30) * 4 <= k.length ? toBits(buttons(k, t - z - 31)[p.seat]) : 0 }
  // a phone locks mid-swing: the page says so if it can
  b.hidden = true; w.say(b, { k: 'away' }); w.run(400); const still = pos(), t = w.room.T; w.run(20000)
  ok(pos() === still && w.room.T === t && a.hold.why === 'gone' && a.hold.who === 1, 'a phone locked mid-swing stops the game for both')
  b.hidden = false; w.say(b, { k: 'back' }); w.run(1500); ok(pos() === still && a.go.count && b.go.count, 'when it comes back you both get a 3, 2, 1'); w.run(3000); ok(w.room.T > t + 30 && !w.room.stopped, 'then it goes on from the same spot')
  // the line dies without a word
  const t2 = w.room.T; w.drop(1, true); w.run(1300); ok(w.room.stopped && w.room.T - t2 < 75 && a.hold.who === 1, 'a line that dies is noticed within about a second'); const spot = pos(); w.room.leave(1, w.now); w.join(1); w.run(700); ok(b.room.climbing && !w.room.stopped, 'back within a moment, the game carries on at once')
  w.run(1200); const n = b.link.n; w.run(1000); ok(b.link.n - n > 55 && b.link.stats.wrong + a.link.stats.wrong === 0, 'and both phones agree again')
  // pause
  w.say(a, { k: 'pause' }); w.run(3000); const p3 = pos(); w.run(3000); ok(pos() === p3 && b.hold.why === 'pause' && b.hold.who === 0, 'Pause stops both, and the other phone knows who pressed it'); w.say(b, { k: 'give' }); w.run(300); const g = M().why; w.say(b, { k: 'resume' }); w.run(4200); ok(g === 'quit' && w.phones.every(p => p.V.life === 1), 'Back to the start works from the Pause sheet'); climbAgain(); ok(!w.room.stopped, 'either of you can carry on')
  // campfire, both leave, the room's computer restarts
  w.run(60000, () => M().fire >= 0 && M().S.p.every(p => p.on)); const fire = M().fire; ok(fire >= 0, 'a campfire is lit'); w.run(500); w.drop(0); w.drop(1); w.run(1000); const S = pos(); w.now += 3 * 86400e3; w.room = w.make(); w.seatOf = []
  w.join(1); w.run(400); ok(b.room.me === 1 && !b.room.climbing && b.room.saved && b.room.name === 'tide-line', 'three days later the climb is still in the room, and you are still the same climber')
  w.join(0); w.run(400); w.say(a, { k: 'go' }); w.run(1500); ok(pos() === S && M().fire === fire && M().lit[fire] === 1, 'you both start where you stopped, with the campfire still lit'); w.run(4000); ok(!w.room.stopped, 'after a 3, 2, 1')
  for (const p of w.phones) p.press = () => 0; w.run(1200); w.say(b, { k: 'give' }); w.run(400); const F = M().W.fires[fire]; ok(M().why === 'quit' && M().S.p.every(p => Math.abs(p.x - F[0]) < 20 && Math.abs(p.y - F[1]) < 2) && w.phones.every(p => p.V.life === M().life), 'giving up puts both back at the campfire, on both phones')
  w.say(a, { k: 'count' }); w.run(200); ok(a.count.t === b.count.t, 'the countdown says Go on the same step for both')
  w.drop(1); w.run(61000); ok(typeof w.room.seat('new phone', false, w.now) === 'number', 'after a minute away, a new phone can take the empty place')
}
{ // a fall that kills, seen from both phones
  const w = new World_({ delay: 45, jitter: 30, seed: 5 }); w.join(0, true); w.join(1); w.run(300); w.say(w.phones[0], { k: 'open', level: LV['rope-toy'] }); w.run(1500); const S = w.room.M.S
  S.p[0].x = 21.5 * 24; S.p[0].y = S.p[0].top = 10 * 24; S.p[0].on = 0; S.p[1].x = 19 * 24; S.p[1].y = S.p[1].top = w.room.M.W.PH - 14 * 24; S.p[1].on = 0; w.room.flush(true); w.run(200); for (const p of w.phones) p.link.stats.wrong = 0; let died = [0, 0]
  w.run(4000, () => { w.phones.forEach((p, i) => { if (p.V.S.p.some(q => q.dead)) died[i] = 1 }) }); ok(died[0] && died[1] || w.room.M.life > 0, 'both phones see the fall')
  ok(w.phones.every(p => p.link.stats.wrong === 0), 'and agree about it')
}
{ // the ghost: only for a dead climber, only drawn, and it can't change the climb
  const w = new World_({ delay: 45, jitter: 30, seed: 6 }), [a, b] = w.phones; w.join(0, true); w.join(1); w.run(300); w.say(a, { k: 'open', level: LV['rope-toy'] }); w.run(1500); const S = w.room.M.S, got = (p, k) => p.seen.filter(q => q === k).length, all = () => JSON.stringify(w.room.plain())
  for (const p of w.phones) for (const k of ['fly', 'point']) w.say(p, { k, x: 100, y: 200 }); w.run(400); ok(!got(a, 'fly') && !got(b, 'fly') && !got(a, 'point') && !got(b, 'point'), 'while you live, you are nobody’s ghost')
  Object.assign(S.p[1], { dead: 1, hold: 0 }); w.room.flush(true); w.run(600); for (const p of w.phones) p.link.stats.wrong = 0; w.say(b, { k: 'fly', x: 120.6, y: 210.2 }); w.say(b, { k: 'point', x: 300, y: 90 }); w.say(a, { k: 'fly', x: 1, y: 1 }); w.run(400)
  ok(a.fly?.x === 121 && a.fly.y === 210 && a.point?.x === 300 && !got(b, 'fly') && !got(b, 'point'), 'a dead climber’s ghost flies and points on the other phone, and only there'); w.say(b, { k: 'fly' }); w.run(300); ok(got(a, 'fly') === 2 && a.fly.x === undefined, 'and can go back to its partner')
  const n = got(a, 'fly'), z = got(a, 'point'); for (const m of [{ x: 'a', y: 1 }, { x: 1 }, { x: 1e9, y: 1 }, { x: null, y: null }, { x: [1], y: {} }]) for (const k of ['fly', 'point']) w.say(b, { k, ...m }); w.say(b, { k: 'point' }); w.run(400); ok(got(a, 'fly') === n && got(a, 'point') === z, 'nonsense goes nowhere')
  for (let i = 0; i < 100; i++) { w.say(b, { k: 'fly', x: i, y: i }); w.say(b, { k: 'point', x: i, y: i }) } w.run(500); ok(got(a, 'fly') - n <= 5 && got(a, 'point') - z <= 2, 'a flood of them is cut short')
  w.say(b, { k: 'pause' }); w.run(400); const still = all(), m = got(a, 'fly'); w.say(b, { k: 'fly', x: 5, y: 5 }); w.run(300); ok(got(a, 'fly') === m && all() === still, 'it stands still while the game does'); w.say(a, { k: 'resume' }); w.run(4000)
  const M1 = copyMatch({ ...w.room.M, W: w.room.M.W }); w.say(b, { k: 'point', x: 50, y: 50 }); const t0 = w.room.T; w.run(500); for (let i = t0; i < w.room.T; i++) stepMatch(M1, 0, 0); ok(w.room.T > t0 && JSON.stringify(M1) === JSON.stringify(copyMatch(w.room.M)), 'nothing it does changes the climb'); ok(w.phones.every(p => p.link.stats.wrong === 0), 'and both phones still agree')
}
{ // quick signals, and the way past a hard spot
  const w = new World_({ delay: 45, jitter: 30, seed: 9 }), [a, b] = w.phones; w.join(0, true); w.join(1); w.run(300); w.say(a, { k: 'open', level: LV['the-arch'] }); w.run(1500); const M = () => w.room.M, heard = p => p.seen.filter(k => k === 'say').length
  w.say(a, { k: 'say', s: 0 }); w.run(300); ok(heard(b) === 1 && b.say.s === 0 && !heard(a), 'a quick signal reaches your partner, and only them'); for (let i = 0; i < 20; i++) w.say(a, { k: 'say', s: 2 }); for (const s of [9, -1, 1.5, 'x', null]) w.say(b, { k: 'say', s }); w.run(400); ok(heard(b) <= 3 && !heard(a), 'a flood of them, or nonsense, is left out')
  const first = M().fire; w.say(a, { k: 'skip' }); w.say(b, { k: 'skip' }); w.run(400); ok(M().fire === first && M().life === 0 && !w.room.seats[0].skip, 'no skipping before you are stuck')
  const right = toBits({ x: 1 }); for (const p of w.phones) p.press = () => right; w.run(60000, () => M().N.stuck >= STUCK); for (const p of w.phones) p.press = () => 0; w.run(1500); ok(M().N.stuck >= STUCK && w.phones.every(p => p.link.M.N.stuck === M().N.stuck), `after ${STUCK} falls on one stretch, both phones know`)
  const life = M().life, fire = M().fire, next = ahead(M()); w.say(a, { k: 'skip' }); w.run(400); ok(M().life === life && b.seats.asks[0] && !b.seats.asks[1], 'one of you asks: the other phone hears it, and nothing moves yet'); w.drop(0); w.run(600); ok(!w.room.seats[0].skip, 'leaving takes the question back'); w.join(0); w.run(5000)
  w.say(a, { k: 'skip' }); w.run(300); w.say(b, { k: 'pause' }); w.run(500); w.say(b, { k: 'skip' }); w.run(5000); const F = M().W.fires[next]
  ok(next !== fire && M().fire === next && M().N.stuck === 0 && !w.room.stopped && M().S.p.every(p => !p.dead && Math.abs(p.x - F[0]) < 20) && w.phones.every(p => p.V.why === 'skip' && p.link.M.fire === next) && w.room.seats.every(s => !s.skip), 'both want it: you both stand at the next campfire, also from the Pause sheet'); const falls = M().N.falls
  const old = JSON.parse(JSON.stringify(w.store)); delete old.mark.N.since; const R0 = new Room({ now: w.now, send() {}, save() {} }, JSON.parse(JSON.stringify(old))); stepMatch(R0.M, 0, 0); ok(R0.M.N.since === 1, 'a climb saved before the clock existed gets one'); delete old.mark.N; const R = new Room({ now: w.now, send() {}, save() {} }, old); ok(R.M.N.falls === 0 && R.M.fire === next, 'a climb saved by the older version still opens')
  while (ahead(M()) >= 0) { M().N.stuck = STUCK; w.say(a, { k: 'skip' }); w.say(b, { k: 'skip' }); const l = M().life; w.run(4000, () => !M() || M().life > l) } w.run(6000); ok(a.end && b.end && a.end.falls === falls && b.end.falls === falls && a.end.saves === b.end.saves && w.phones.every(p => p.link.stats.wrong === 0), 'at the end both phones get the same count of falls and rescues')
}
console.log('how steady it looks')
for (const [name, net] of [['two homes', { delay: 30, jitter: 20 }], ['mobile data', { delay: 55, jitter: 45 }]]) {
  const w = new World_({ ...net, seed: 11 }), k = KEYS['tide-line'], off = [[], []]; w.join(0, true); w.join(1); w.run(300); w.say(w.phones[0], { k: 'open', level: LV['tide-line'] }); for (const p of w.phones) p.press = t => t * 4 <= k.length && t > 0 ? toBits(buttons(k, t - 1)[p.seat]) : 0
  w.run(80000, () => { for (const p of w.phones) { const h = p.link.get(p.tk); if (h && p.V && h.life === p.V.life && p.tk % 4 === 0) for (const who of [0, 1]) off[who].push(Math.hypot(p.V.S.p[who ? 1 - p.seat : p.seat].x - h.S.p[who ? 1 - p.seat : p.seat].x, p.V.S.p[who ? 1 - p.seat : p.seat].y - h.S.p[who ? 1 - p.seat : p.seat].y)) } })
  const share = (o, px) => (o.filter(v => v > px).length / o.length * 100).toFixed(1); console.log(`  ${name}: your own climber is being corrected by more than 8 px ${share(off[0], 8)}% of the time, your partner ${share(off[1], 8)}%`)
}
console.log(bad ? `\n${bad} failed` : '\nall ok'); process.exit(bad ? 1 : 0)
