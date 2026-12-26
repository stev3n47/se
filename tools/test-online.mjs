// Runs the online room and two pretend phones over a pretend bad connection, much faster than real time.
//   node tools/test-online.mjs
// The test pair's own climb is pressed on two phones that each see the game through their own delay.
import fs from 'node:fs'
import { Room, goodLevel, BOOK, PICS, PAGE } from '../online/room.mjs'
import { Link } from '../online/link.mjs'
import { toBits, openMatch, stepMatch, isCode, CODE, ahead, skip, STUCK, LONG, AGAIN, copyMatch, progress, survey, uncork, tidyNote, NOTE } from '../online/match.mjs'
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
  make() { return new Room({ now: this.now, send: (i, m) => this.post(this.seatOf[i], m), save: (d, more) => { this.store = JSON.parse(JSON.stringify({ ...this.store, ...d, ...more })); if (more) this.fat++ }, put: (n, b) => { this.pics[n] = b }, drop: n => { delete this.pics[n] }, ring: (token, sub, m, done) => { this.rang.push([token, sub, m]); done?.(this.reach) } }, this.store) }
  fat = 0; reach = true
  pics = {}
  rang = [] // the photos, and the alerts that went out
  seatOf = []
  wire(p, dir) { const q = this.delay + this.rnd() * this.jitter + (this.rnd() < this.stall ? 180 : 0), k = dir + p.i; this.line ??= {}; return this.line[k] = Math.max(this.line[k] ?? 0, this.now + q) } // in order, like the real thing
  post(p, m) { if (!p?.up) return; const s = JSON.stringify(m); this.told++; this.bytes += s.length; this.posts.push([this.wire(p, 'd'), p, p.life, () => this.phone(p, JSON.parse(s))]) }
  say(p, m) { if (!p.up || typeof p.seat !== 'number') return; const s = JSON.stringify(m); this.sent++; this.posts.push([this.wire(p, 'u'), p, p.life, () => this.room.hear(p.seat, JSON.parse(s), this.now)]) }
  join(i, make = false) {
    const p = this.phones[i]; p.up = true; p.life = (p.life ?? 0) + 1; p.link ??= new Link(m => this.say(p, m)); p.seat = this.room.seat(p.id, make, this.now); if (p.seat === 'full' && p.was >= 0 && this.room.knock(p.was, p.id, this.now)) { this.seatOf[2] = p; return p.seat = 'door' }
    if (typeof p.seat === 'number') { this.seatOf[p.seat] = p; this.room.join(p.seat, p.id, this.now, p.tz) } return p.seat
  }
  drop(i, quietly) { const p = this.phones[i]; p.up = false; p.life++; if (!quietly && typeof p.seat === 'number') this.room.leave(p.seat, this.now) }
  /** one more phone */
  extra(id, more = {}) { const p = { i: this.phones.length, id, up: false, hidden: false, link: null, press: () => 0, seen: [], tk: 0, V: null, jump: 0, ...more }; this.phones.push(p); return p }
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
  w.drop(1); w.run(61000); ok(typeof w.room.seat('new phone', false, w.now) === 'number', 'a place that holds no memories goes to a new phone after a minute away')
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
console.log('bottles, notes and finished climbs')
{ // two bottles beside the start of Tide Line, and notes to put in them
  const L = LV['tide-line'], j = L.rows.findIndex(r => r.includes('A')), near = { ...L, rows: L.rows.map((r, i) => i === j ? r.slice(0, 11) + 'M..M' + r.slice(15) : r) }, right = toBits({ x: 1 })
  const w = new World_({ delay: 45, jitter: 30, seed: 12 }), [a, b] = w.phones, heard = p => p.seen.filter(k => k === 'note').length, M = () => w.room.M; w.join(0, true); w.run(300); w.say(a, { k: 'write', text: '  You are\n\tbrave  ' }); w.run(600)
  ok(a.box.mine.length === 1 && a.box.mine[0].text === 'You are brave' && a.seats.notes.join() === '1,0', 'you can leave a note while you wait alone'); w.join(1); w.run(400); ok(b.room.notes[0] === 1 && !JSON.stringify([b.room, b.box, b.seats]).includes('brave'), 'your partner hears that a note is waiting, but not what it says')
  w.say(b, { k: 'write', text: 'From the other one' }); w.run(600); w.say(b, { k: 'write', text: 'Oops' }); w.run(600); w.say(a, { k: 'tear', n: b.box.mine[1].n }); w.run(300); ok(b.box.mine.length === 2, 'you can’t take back somebody else’s'); w.say(b, { k: 'tear', n: b.box.mine[1].n }); w.run(300); ok(b.box.mine.length === 1 && b.seats.notes.join() === '1,1', 'you can take back your own')
  for (const text of ['', '   ', 5, null, {}, ['x']]) { w.say(a, { k: 'write', text }); w.run(450) } ok(a.box.mine.length === 1, 'nonsense is not a note'); ok([...tidyNote('😀'.repeat(300))].length === NOTE && tidyNote('a\u0000b') === 'a b', 'a note is one line of at most 140 letters')
  w.say(a, { k: 'open', level: near }); w.run(1500); b.press = () => right; const opened = w.run(6000, () => heard(a) && heard(b)); ok(opened && a.note.text === 'You are brave' && b.note.text === a.note.text && a.note.f === 1 && a.note.by === 0, 'Otter reaches a bottle: Fox’s note comes out on both phones')
  w.run(200); const near5 = M().got.filter(Boolean).length; ok(near5 === 1 && w.phones.every(p => p.link.M.got.join() === M().got.join()) && a.box.mine.length === 0 && a.box.book[0].me && !b.box.book[0].me && a.seats.notes.join() === '0,1', 'the bottle stays open on both, and both can read the note again later')
  a.press = b.press; w.run(6000, () => heard(a) > 1 && heard(b) > 1); ok(a.note.text === 'From the other one' && b.note.by === 1, 'no more notes from Fox: the next bottle gives Otter’s own, so Fox reads it too'); a.press = b.press = () => 0; w.run(500); const got = M().got.join(); w.say(a, { k: 'give' }); w.run(700); ok(M().got.join() === got && heard(a) === 2, 'back at the start, an open bottle stays open')
  // the room's computer restarts
  w.say(b, { k: 'write', text: 'For next time' }); w.run(600); w.drop(0); w.drop(1); w.run(500); w.now += 5 * 86400e3; w.room = w.make(); w.join(0); w.join(1); w.run(400); ok(M().got.join() === got && b.box.mine[0].text === 'For next time' && a.box.book.length === 2 && a.seats.notes.join() === '0,1', 'days later the open bottles, the notes and the old letters are all still there')
  // a stranger comes by
  w.drop(0); w.drop(1); w.run(500); w.now += 120e3; const x = w.extra('stranger one'), no = w.join(x.i); w.now += 30 * 86400e3; ok(no === 'full' && w.join(x.i) === 'full' && !x.room && !x.box, 'someone new can’t take a place that holds your notes, not even a month later')
  { const z = new World_({ delay: 45, jitter: 30, seed: 14 }), [p, q] = z.phones; z.join(0, true); z.join(1); z.run(300); z.say(p, { k: 'open', level: near }); z.run(1500); p.press = q.press = () => right; z.run(8000, () => heard(p) > 1 && heard(q) > 1); ok(heard(p) > 1 && p.note.text === undefined && p.note.dud >= 0 && p.note.dud === q.note.dud, 'without notes the bottles only hold a line of the game’s own, the same on both phones') }
  w.join(1); w.run(400); for (let i = 0; i < 40; i++) { w.say(b, { k: 'write', text: 'n' + i }); w.run(450) } ok(w.room.notes.length === 12 && JSON.stringify(w.store).length < 1e5, `twelve notes can wait, not more. The whole room is ${(JSON.stringify(w.store).length / 1000).toFixed(0)} kB`)
}
console.log('photos and alerts')
{
  const L = LV['tide-line'], j = L.rows.findIndex(r => r.includes('A')), near = { ...L, rows: L.rows.map((r, i) => i === j ? r.slice(0, 11) + 'M..M' + r.slice(15) : r) }, right = toBits({ x: 1 }), jpg = (n = 5000) => { const b = new Uint8Array(n); b.set([255, 216, 255, 224]); return b }
  const w = new World_({ delay: 45, jitter: 30, seed: 31 }), [a, b] = w.phones, [A, B] = [0, 1].map(i => w.phones[i]), heard = p => p.seen.filter(k => k === 'note').length, R = () => w.room; w.join(0, true); w.join(1); w.run(400); const me = R().seats[0].token, you = R().seats[1].token
  ok(R().write(0, '', jpg(), w.now), 'a photo needs no words'); const n = R().notes[0].n; w.run(500); ok(R().write(0, 'us', jpg(300000), w.now) && Object.keys(w.pics).length === 2, 'or it has some'); w.run(500)
  const gif = jpg(); gif[0] = 71; ok(!R().write(0, 'x', gif, w.now) && !R().write(0, 'x', jpg(400000), w.now) && !R().write(0, 'x', new Uint8Array(3), w.now) && Object.keys(w.pics).length === 2, 'something else, something far too big, or nothing at all is not a photo'); w.run(300)
  ok(a.box.mine.length === 2 && a.box.mine[0].pic === 1 && R().mayLook(me, n) && !R().mayLook(you, n) && !R().mayLook('', n) && !R().mayLook(undefined, n) && b.seats.notes.join() === '2,0', 'only you can see your photo while it waits. Your partner only hears that something is there')
  const n2 = R().notes[1].n; w.say(b, { k: 'tear', n: n2 }); w.run(300); ok(w.pics[n2], 'somebody else can’t take it back'); w.say(a, { k: 'tear', n: n2 }); w.run(300); ok(!w.pics[n2] && w.pics[n] && !R().mayLook(me, n2), 'you can, and then it is gone')
  w.say(a, { k: 'open', level: near }); w.run(1500); b.press = () => right; const opened = w.run(6000, () => heard(a) && heard(b)); b.press = () => 0; ok(opened && a.note.pic === n && b.note.pic === n && b.note.text === '' && R().mayLook(you, n), 'Otter opens the bottle: both phones hear which photo it was, and now both may see it'); w.run(300); ok(b.box.book[0].pic === 1 && b.box.book[0].n === n && !b.box.book[0].me, 'and it is in the list for later')
  w.say(b, { k: 'burn', n }); w.run(300); ok(w.pics[n], 'your partner can’t delete your photo'); w.say(a, { k: 'burn', n }); w.run(300); ok(!w.pics[n] && !R().mayLook(you, n) && !a.box.book.length && !b.box.book.length, 'you can, and then it is gone for both of you')
  ok(R().whose(me) === 0 && R().whose(you) === 1 && R().whose('') === -1 && R().whose(undefined) === -1 && R().whose('nobody at all') === -1, 'the room knows whose phone is asking')
  // alerts
  const sub = { endpoint: 'https://push.example/1', keys: {} }, some = () => w.rang.length; w.run(500); w.say(b, { k: 'bell', sub }); w.run(300); ok(b.box.bell === true && a.box.bell === false && !JSON.stringify([a.box, b.box, a.seats]).includes('push.example'), 'Otter wants alerts: only Otter’s phone hears that they are on'); R().write(0, 'one', null, w.now); w.run(500); ok(!some(), 'no alert while you are both there')
  w.drop(1); w.run(500); w.say(a, { k: 'write', text: 'two' }); w.run(500); ok(some() === 1 && w.rang[0][0] === you && w.rang[0][1].endpoint === sub.endpoint && !JSON.stringify(w.rang[0][2]).includes('two') && w.rang[0][2].from === 0, 'Otter is away: one alert, and it doesn’t say what you wrote'); w.say(a, { k: 'write', text: 'three' }); w.run(500); ok(some() === 1, 'a second note rings nobody: once is enough'); w.now += 7 * 3600e3; w.drop(0); w.join(0); w.run(500); w.say(a, { k: 'write', text: 'four' }); w.run(500); ok(some() === 2, 'hours later it may ring again')
  w.join(1); w.run(400); w.drop(1); w.run(400); R().write(0, '', jpg(), w.now); w.run(400); ok(some() === 3 && w.rang[2][2].photo, 'and after Otter has been back, a new photo rings at once'); w.room = w.make(); w.join(0); w.join(1); w.run(400); ok(b.box.bell === true && Object.keys(w.pics).length === 1, 'all of that is still there after the room’s computer starts again')
  w.say(b, { k: 'bell' }); w.run(300); w.drop(1); w.run(400); w.say(a, { k: 'write', text: 'five' }); w.run(500); ok(some() === 3 && b.box.bell === false, 'off is off'); R().bells[you] = { sub, told: 0 }; R().unbell(you, w.now); ok(!R().bells[you], 'a phone that doesn’t want them any more is forgotten')
  w.join(1); w.run(300); w.say(b, { k: 'bell', sub }); w.run(300); w.drop(0); w.drop(1); w.run(500); w.now += 120e3; ok(w.join(w.extra('stranger three').i) === 'full' && R().bells[you] && Object.keys(w.pics).every(k => !R().mayLook('stranger three', +k)), 'someone new gets no alerts of yours and sees no photo of yours')
}
console.log('a new phone, calling, and years of notes')
{
  const L = LV['tide-line'], j = L.rows.findIndex(r => r.includes('A')), near = { ...L, rows: L.rows.map((r, i) => i === j ? r.slice(0, 11) + 'M..M' + r.slice(15) : r) }, right = toBits({ x: 1 }), jpg = () => { const b = new Uint8Array(500); b.set([255, 216, 255, 224]); return b }, sub = { endpoint: 'https://push.example/1', keys: {} }
  const w = new World_({ delay: 45, jitter: 30, seed: 41 }), [a, b] = w.phones, R = () => w.room, seen = (p, k) => p.seen.filter(q => q === k).length; a.tz = -480; b.tz = -300; w.join(0, true); w.run(300); ok(a.room.tz === -480, 'alone, today is today where you are'); w.join(1); w.run(400); ok(a.seats.tz === -480 && b.room.tz === -480, 'two time zones: both phones go by the later clock, so they show the same climb'); a.tz = 60; w.drop(0); w.join(0); w.run(300); ok(b.seats.tz === -300, 'also when one of you travels'); w.join(1); w.run(300)
  R().write(1, 'old photo', jpg(), w.now); w.run(500); w.say(a, { k: 'open', level: near }); w.run(1500); b.press = a.press = () => right; w.run(8000, () => R().book.length); b.press = a.press = () => 0; w.run(400); const pic = R().book[0].n; R().write(1, 'still waiting', jpg(), w.now); w.run(500); R().write(0, 'for Otter', null, w.now); w.run(500); R().tops.push({ id: 'x', name: 'x', falls: 0, saves: 0, got: 0, of: 0, at: 1, who: R().seats.map(s => s.token) }); R().fat = true; w.say(b, { k: 'bell', sub }); w.run(300)
  // Otter's phone falls into the sea
  w.drop(1); w.run(400); const c = w.extra('Otter’s new phone'), d = w.extra('nobody we know'); ok(w.join(c.i) === 'full' && !c.room, 'a new phone doesn’t just get in'); c.was = 0; ok(w.join(c.i) === 'full', 'it can’t say it is the one who is there right now'); c.was = 1; const at = w.join(c.i); w.run(300)
  ok(at === 'door' && a.seats.door[0] === 1 && !c.box && !JSON.stringify(c.seen).includes('room') && !R().mayLook(c.id, pic), 'it says it is Otter: Fox is asked, and until then it sees nothing'); w.say(a, { k: 'door', n: a.seats.door[1] + 1, yes: true }); w.run(300); ok(R().door && R().whose(c.id) === -1, 'an answer to an older question doesn’t count')
  w.say(a, { k: 'door', n: a.seats.door[1], yes: false }); w.run(300); ok(c.no.why === 'shut' && a.seats.door === null && R().whose(c.id) === -1 && w.join(d.i) === 'full', 'Fox says no: it stays outside')
  // it asks again, goes away, and the room's computer restarts before Fox looks
  w.join(c.i); w.run(200); w.drop(c.i); w.drop(0); w.run(200); w.now += 3 * 3600e3; w.room = w.make(); w.join(0); w.run(300); ok(a.room.door?.[0] === 1, 'the question waits until Fox is back, even hours later'); w.say(a, { k: 'door', n: a.room.door[1], yes: true }); w.run(300); ok(R().seats[1].token === c.id && !R().bells[b.id] && a.seats.door === null, 'Fox says yes: the place belongs to the new phone')
  const seat = w.join(c.i); w.run(400); ok(seat === 1 && c.box.book.length === 1 && c.box.book[0].me && c.box.mine.length === 1 && c.box.mine[0].text === 'still waiting' && c.box.tops.length === 1 && R().mayLook(c.id, pic) && c.seats.notes.join() === '1,1', 'Otter is Otter again, with every note, photo and postcard'); ok(w.join(1) === 'full' && !R().mayLook(b.id, pic), 'and the old phone is out')
  b.was = 1; w.run(100); ok(w.join(1) === 'full', 'nobody can knock for someone who is there'); w.drop(c.i); w.run(200); w.join(1); w.run(200); ok(R().door, 'but they can when that player is away'); w.join(c.i); w.run(300); ok(!R().door && b.no.why === 'full', 'and it is off when the real one comes back')
  // calling
  w.rang.length = 0; w.say(c, { k: 'bell', sub }); w.run(300); ok(a.seats.rings.join() === 'false,true', 'Fox’s phone knows that Otter can be called'); w.say(a, { k: 'call' }); w.run(300); ok(!w.rang.length, 'no call while Otter is here'); w.drop(c.i); w.run(300); w.say(a, { k: 'call' }); w.say(a, { k: 'call' }); w.run(300); ok(w.rang.length === 1 && w.rang[0][0] === c.id && w.rang[0][2].what === 'call' && w.rang[0][2].from === 0 && a.called.ok === true, 'one call, and Fox hears that it went out'); w.reach = false; w.run(46000); w.say(a, { k: 'call' }); w.run(300); ok(w.rang.length === 2 && a.called.ok === false, 'later once more. If it doesn’t get through, Fox hears that too'); w.join(c.i); w.run(300); w.drop(c.i); w.run(300); w.say(a, { k: 'call' }); w.run(300); ok(w.rang.length === 3, 'Otter was back for a moment: then Fox can call again right away')
  w.reach = true; w.join(c.i); w.run(200); w.say(a, { k: 'bell', sub: { ...sub, endpoint: 'https://push.example/2' } }); w.run(200); w.drop(0); w.drop(c.i); w.rang.length = 0; w.now += 3600e3; for (let i = 0; i < 5; i++) { d.id = 'try ' + i; d.was = 1; w.join(d.i); w.run(100) } ok(w.rang.length === 1 && w.rang[0][0] === a.id && w.rang[0][2].what === 'door' && Object.keys(w.rang[0][2]).join() === 'from,what', 'somebody at the door rings Fox’s phone, but not again and again')
  // years of notes
  w.join(0); w.join(c.i); w.run(300); const who = R().seats.map(s => s.token), fill = (n, pic) => { for (let i = 0; i < n; i++) R().book.push({ n: ++R().count, by: who[i & 1], who, text: 'x'.repeat(120), at: w.now + i, name: 'Tide Line', ...(pic ? { pic: 1 } : {}) }) }; fill(PICS - R().photos(), true); ok(!R().write(0, 'one more', jpg(), w.now + 1000), `a room holds ${PICS} photos. Then it says so, and no old one has to go`); fill(BOOK - R().book.length); const pics = R().book.filter(q => q.pic).length; w.now += 2000
  w.say(a, { k: 'open', level: near }); w.run(1500); w.fat = 0; c.press = a.press = () => right; w.run(9000, () => R().notes.length < 1); w.run(300); ok(R().book.length === BOOK && R().book.filter(q => q.pic).length >= pics, 'when the book is full, the oldest note without a photo makes room'); const fat = w.fat; c.press = a.press = () => 0; w.run(25000); ok(w.fat === fat && fat > 0, 'the big book is only saved when something in it changed'); ok(JSON.stringify(w.store).length < 12e5, `a full room is ${(JSON.stringify(w.store).length / 1e6).toFixed(2)} MB, in two parts`)
  ok(a.box.book.length === PAGE && a.box.all === BOOK && JSON.stringify(a.box).length < 2e4, `a phone hears the newest ${PAGE}, ${(JSON.stringify(a.box).length / 1000).toFixed(0)} kB`); const got = new Set(a.box.book.map(q => q.n)); let pages = 0; while (got.size < BOOK && pages < 99) { w.say(a, { k: 'older', have: got.size }); w.run(250); for (const q of a.older.book) got.add(q.n); pages++ } ok(got.size === BOOK && pages === Math.ceil(BOOK / PAGE) - 1, 'and can leaf back to the very first'); for (const have of [-5, 'x', null, 1e9]) w.say(a, { k: 'older', have }); w.run(300); ok(a.older.book.length === 0, 'nonsense turns no pages')
  const saved = JSON.parse(JSON.stringify(w.store)); delete saved.door; delete saved.tz; const R0 = new Room({ now: w.now, send() {}, save() {} }, saved); R0.join(0, a.id, w.now); ok(R0.about().door === null && R0.about().tz === null && R0.book.length === BOOK, 'a room from before all this still opens')
}
{ // the envelope and the pass, checked with somebody else's tools: Node's own crypto, the other way round
  const c = await import('node:crypto'), { makeKeys, sign, seal, goodSub, to64, from64 } = await import('../online/push.mjs'), phone_ = c.createECDH('prime256v1'); phone_.generateKeys(); const auth = c.randomBytes(16), sub = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: phone_.getPublicKey('base64url'), auth: auth.toString('base64url') } }
  const text = JSON.stringify({ from: 'Fox', room: 'ABCDE' }), box = Buffer.from(await seal(sub, text)), salt = box.subarray(0, 16), theirs = box.subarray(21, 86), h = (key, d) => c.createHmac('sha256', key).update(d).digest(), hk = (ikm, s, info, n) => h(h(s, ikm), Buffer.concat([info, Buffer.from([1])])).subarray(0, n)
  const base = hk(phone_.computeSecret(theirs), auth, Buffer.concat([Buffer.from('WebPush: info\0'), phone_.getPublicKey(), theirs]), 32), d = c.createDecipheriv('aes-128-gcm', hk(base, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hk(base, salt, Buffer.from('Content-Encoding: nonce\0'), 12)); d.setAuthTag(box.subarray(-16)); const plain = Buffer.concat([d.update(box.subarray(86, -16)), d.final()])
  ok(box.readUInt32BE(16) === 4096 && box[20] === 65 && plain.at(-1) === 2 && plain.subarray(0, -1).toString() === text, 'only that phone can open an alert, and it says what was sent')
  const keys = await makeKeys(), pass = await sign(keys, 'https://web.push.apple.com', 'https://example.com', 2e9), [, head, body, sig, pub] = pass.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/), raw = Buffer.from(pub, 'base64url'), key = c.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } }), said = JSON.parse(Buffer.from(body, 'base64url'))
  ok(c.verify('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')) && said.aud === 'https://web.push.apple.com' && said.sub === 'https://example.com' && said.exp === 2e9 && pub === keys.pub, 'the pass is signed the way Apple, Google and Mozilla ask for'); ok(to64(from64(keys.pub)) === keys.pub, 'the key survives being written down')
  const at = e => !!goodSub({ ...sub, endpoint: e }); ok(['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x'].every(at) && !['http://web.push.apple.com/x', 'https://example.com/x', 'https://push.apple.com.example.com/x', 'https://evilpush.apple.com.co/', 'https://web.push.apple.com:8443/x', 'https://localhost/x', 'nonsense', '', null].some(at) && !goodSub({ ...sub, keys: { p256dh: 'a', auth: 'b' } }) && !goodSub(null), 'alerts only go to the services that browsers use, never to an address somebody made up')
}
{ // a finished climb, and rooms from before the bottles
  const w = new World_({ delay: 40, jitter: 20, seed: 13 }), [a, b] = w.phones, k = KEYS['the-arch']; w.join(0, true); w.join(1); w.run(300); w.say(a, { k: 'open', level: { ...LV['the-arch'], id: 'some word/3' } }); for (const p of w.phones) p.press = t => t > 0 && t * 4 <= k.length ? toBits(buttons(k, t - 1)[p.seat]) : 0; w.run(1000)
  const far = [], end = w.run(90000, () => { if (w.room.M && w.room.T % 60 === 0) far.push(Math.max(...w.room.M.S.p.map(p => progress(w.room.M.W, p.x, p.y)))); return a.end && b.end }); ok(end && a.end.id === 'some word/3' && a.end.at === b.end.at && a.end.of === 3 && a.end.got >= 0, `at the end both phones hear the same: which climb, when, and ${a.end?.got} of ${a.end?.of} bottles`); ok(far[0] < .1 && far.at(-1) > .97 && far.every(v => v >= 0 && v <= 1), 'the little rope runs from the start to the end')
  w.run(300); w.drop(1); w.run(100); b.box = null; w.join(1); w.run(300); ok(b.box.tops.length === 1 && b.box.tops[0].name === 'the-arch' && !('who' in b.box.tops[0]), 'a phone that missed the end hears about it later')
  const old = JSON.parse(JSON.stringify(w.store)); for (const n of ['notes', 'book', 'tops', 'count']) delete old[n]; const m0 = openMatch(LV['tide-line'].rows, LV['tide-line'].set.route), { W, got, ...mark } = m0; Object.assign(old, { level: LV['tide-line'], climbing: true, mark }); const R0 = new Room({ now: w.now, send() {}, save() {} }, old); stepMatch(R0.M, 0, 0); R0.join(0, 'phone0', w.now); ok(R0.M.got.length === 3 && R0.about().notes.join() === '0,0', 'a room from before the bottles still opens')
  const D1 = copyMatch({ ...m0, S: m0.S }); D1.S.p[0].x = D1.W.corks[0][0]; D1.S.p[0].y = D1.W.corks[0][1]; D1.S.p[0].dead = 1; ok(uncork(D1.got, D1.W.corks, D1.S) < 0, 'a body can’t open a bottle')
}
console.log('how steady it looks')
for (const [name, net] of [['two homes', { delay: 30, jitter: 20 }], ['mobile data', { delay: 55, jitter: 45 }]]) {
  const w = new World_({ ...net, seed: 11 }), k = KEYS['tide-line'], off = [[], []]; w.join(0, true); w.join(1); w.run(300); w.say(w.phones[0], { k: 'open', level: LV['tide-line'] }); for (const p of w.phones) p.press = t => t * 4 <= k.length && t > 0 ? toBits(buttons(k, t - 1)[p.seat]) : 0
  w.run(80000, () => { for (const p of w.phones) { const h = p.link.get(p.tk); if (h && p.V && h.life === p.V.life && p.tk % 4 === 0) for (const who of [0, 1]) off[who].push(Math.hypot(p.V.S.p[who ? 1 - p.seat : p.seat].x - h.S.p[who ? 1 - p.seat : p.seat].x, p.V.S.p[who ? 1 - p.seat : p.seat].y - h.S.p[who ? 1 - p.seat : p.seat].y)) } })
  const share = (o, px) => (o.filter(v => v > px).length / o.length * 100).toFixed(1); console.log(`  ${name}: your own climber is being corrected by more than 8 px ${share(off[0], 8)}% of the time, your partner ${share(off[1], 8)}%`)
}
console.log(bad ? `\n${bad} failed` : '\nall ok'); process.exit(bad ? 1 : 0)
