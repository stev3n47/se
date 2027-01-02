// The online room: the referee. It runs both climbers and the rope, and each phone only sends button presses.
// Nothing in here knows about Cloudflare, so tools/test-online.mjs can run it with a fake bad connection.
import { CLIMBERS, casting, openMatch, stepMatch, goBack, skip, ahead, opened, tidyNote, trim, END, STUCK } from './match.mjs'
import { peek } from './voice.mjs'

const MS = 1000 / 60
export const SILENT = 1000                   // a phone that says nothing for this long stops the game for both
const BLINK = 2500                           // back within this long: carry on at once. Longer: count 3, 2, 1 first
const COUNT = 3200, SOON = 900               // how long that count lasts, and the short breath before a level starts
const FULL = 30, SAVE = 600                  // steps between sending the whole state, and between saving it
const MEET = 15000                           // both away this long: next time you meet in the room first, and carry on from there
const WAITING = 12, TOPS = 200                // how many of your notes can wait in a bottle, and how many finished climbs are kept
export const BOOK = 1000, PICS = 900, PAGE = 40 // opened notes that are kept, photos and voices in the whole room, and how many opened notes a phone hears at a time. PICS is less than BOOK, so there is always an old note with only words to drop: a photo or a voice only goes when somebody deletes it
const PIC = 320000                           // a photo is no bigger than this, in bytes. The phone makes it small first
const DEAF = 25000, AGAIN = 6 * 3600e3        // a phone that said nothing for this long isn't looking. After one alert, stay quiet until its player has been back, or for this long
const GONE = 60000                           // a seat that holds no memories can be taken by someone new once its player has been away this long
const PART = { pic: 'pic', vox: 'voice' }     // what a note has with it, by the name it is stored under
const HUG = 8000                             // this long your partner has to say yes to a hug
const CALL = 45000, RING = 10 * 60e3         // the shortest time between two calls, and between two alerts about a new phone

const LANDS = ['sea', 'wreck', 'town', 'glass'], LOOKS = ['dawn', 'day', 'gold', 'dusk', 'night']
/** is this a level the physics can run? It comes from a phone, so check it */
export function goodLevel(l) {
  if (!l || typeof l !== 'object' || typeof l.name !== 'string' || l.name.length > 60 || !Array.isArray(l.rows) || !l.set || typeof l.set !== 'object') return false
  const w = l.rows[0]?.length ?? 0, all = l.rows.join(''), { land, look, props, hang, hung } = l.set
  if (land !== undefined && !LANDS.includes(land) || look !== undefined && !LOOKS.includes(look) || [props, hang, hung].some(q => q !== undefined && !(Array.isArray(q) && q.length < 2000 && q.every(Array.isArray)))) return false // the other phone has to be able to draw it, too
  return l.rows.length > 7 && l.rows.length <= 400 && w > 7 && w <= 400 && l.rows.every(r => typeof r === 'string' && r.length === w)
    && /^[.#PSN~O12IZCFABM+H=]+$/.test(all) && all.split('A').length === 2 && all.split('B').length === 2
}

export class Room {
  /** send(seat, message), save(data) and saved: what save() stored last time. put(n, bytes) and drop(n) keep and forget the photo of note n. ring(token, address, message, done) sends an alert, and says whether it was taken. Seat 2 is the door: a phone that waits there says it is one of you, with a new phone */
  constructor({ send, save, put = () => {}, drop = () => {}, ring = () => {}, now = 0 }, saved) {
    Object.assign(this, { send, save, put, drop, ring }); this.bells = saved?.bells ?? {} // who wants alerts, and where they go
    this.seats = [0, 1].map(i => ({ token: saved?.tokens?.[i] ?? '', here: false, away: false, ready: 0, heard: 0, left: saved?.at ?? 0, ms: 0, early: 99, q: [], b: 0, log: [], skip: false, said: 0, wrote: 0, fly: 0, point: 0, called: -1e9, hug: -1e9, tz: saved?.tz?.[i] ?? null, look: saved?.looks?.[i] ?? '' }))
    // Notes belong to the two phones that were here, not to the seats: whoever takes a seat later never gets to see them
    this.notes = saved?.notes ?? []; this.book = saved?.book ?? []; this.tops = saved?.tops ?? []; this.count = saved?.count ?? 0; this.fat = true // the opened notes and the finished climbs are saved on their own, and only when they change
    this.door = saved?.door ?? null // { i, token, n, rang }: a new phone that says it is the climber of seat i
    this.level = saved?.level ?? null; this.n = saved?.n ?? 0 // n goes up with every level, so a phone knows whether it already has this one
    this.T = 0; this.M = null; this.climbing = false; this.paused = -1; this.held = 0; this.goAt = 0; this.t0 = 0; this.ran = 0; this.last = saved?.at ?? now; this.stopped = true; this.fresh = false
    if (this.level && saved.mark) { this.M = { ...openMatch(this.level.rows, this.level.set.route), ...saved.mark }; this.climbing = !!saved.climbing; this.held = this.last }
  }

  // ---- coming and going
  /** which seat a phone gets, or why it can't have one. make: it wants a new room, not somebody else's */
  seat(token, make, now) {
    const { seats } = this, empty = !seats[0].token && !seats[1].token
    if (empty && !make) return 'none'
    let i = seats.findIndex(s => s.token === token)
    if (i < 0 && make && !empty) return 'taken'
    if (i < 0) i = seats.findIndex(s => !s.token)
    if (i < 0) i = seats.findIndex(s => !s.here && now - s.left > GONE && this.bare(s.token))
    return i < 0 ? 'full' : i
  }
  /** nothing in here belongs to this phone: no notes from it or for it, no climbs, no alerts. Then nobody loses anything if its seat goes to someone else */
  bare(token) { return !this.bells[token] && !this.notes.some(q => q.by === token || q.to === token) && !this.book.some(q => q.who.includes(token)) && !this.tops.some(t => t.who.includes(token)) }
  /** this player isn't looking at the game right now */
  absent(s, now) { return !s.here || s.away || now - s.heard > DEAF }
  /** which climbers could be the one who lost their phone */
  lost(now) { return this.seats.map(s => !!s.token && this.absent(s, now)) }
  /** a phone at the door: "that was me, on my old phone". Only the other one of you can say yes. It keeps until then, even if the phone goes away again */
  knock(i, token, now) {
    if (!this.lost(now)[i]) return false; const o = this.seats[1 - i], b = this.bells[o.token]
    if (this.door?.token !== token || this.door.i !== i) this.door = { i, token, n: ++this.count, rang: this.door?.rang ?? 0 }
    if (b && this.absent(o, now) && now - this.door.rang > RING) { this.door.rang = now; this.ring(o.token, b.sub, { from: i, what: 'door' }) }
    this.tellSeats(); this.keep(now); return true
  }
  /** everything that belonged to one phone now belongs to another */
  move(from, to) { for (const q of this.notes) { if (q.by === from) q.by = to; if (q.to === from) q.to = to } for (const q of this.book) { if (q.by === from) q.by = to; q.who = q.who.map(t => t === from ? to : t) } for (const t of this.tops) t.who = t.who.map(v => v === from ? to : v); delete this.bells[from]; this.fat = true }
  answer(i, m, now) {
    const d = this.door; if (!d || d.i === i || d.n !== m.n) return; this.door = null; const s = this.seats[d.i]
    if (m.yes === true) { if (s.here) this.send(d.i, { k: 'no', why: 'moved' }); this.move(s.token, d.token); Object.assign(s, { token: d.token, here: false, away: false, left: now }); this.send(2, { k: 'in' }) } else this.send(2, { k: 'no', why: 'shut', lost: this.lost(now) })
    this.tellBox(i); this.tellSeats(); this.keep(now)
  }
  /** ring your partner's phone: you are here, and they aren't */
  call(i, now) {
    const s = this.seats[i], o = this.seats[1 - i], b = this.bells[o.token]; if (!b || !this.absent(o, now) || now - s.called < CALL) return
    s.called = now; this.ring(o.token, b.sub, { from: i, what: 'call' }, ok => this.send(i, { k: 'called', ok: !!ok }))
  }
  /** who sits where looks like whom */
  cast() { return casting(this.seats.map(s => s.look)) }
  /** climber i wants to be somebody else. Not who the other one is already */
  become(i, look) { if (!Object.hasOwn(CLIMBERS, String(look)) || this.cast()[1 - i] === look) return false; const c = this.cast(); this.seats[1 - i].look ||= c[1 - i]; this.seats[i].look = look; return true }
  join(i, token, now, tz, v, look) {
    const s = this.seats[i], o = this.seats[1 - i]; if (look) this.become(i, look)
    if (this.climbing && !o.here && now - this.last > MEET) this.climbing = false // both were away for a while: meet in the room first
    if (s.token && s.token !== token) this.move(s.token, token); if (this.bells[token]) this.bells[token].told = 0
    if (!s.token) for (const q of this.notes) if (!q.to) q.to = token // written while you were still alone in here
    Object.assign(s, { token, here: true, away: false, ready: 0, heard: now, q: [], b: 0, log: [], early: 99 }); this.seats[1 - i].called = -1e9; s.v = /^[0-9a-f]{8}$/.test(v) ? v : ''; if (Number.isInteger(tz) && Math.abs(tz) < 900) s.tz = tz
    this.last = now; if (this.door?.i === i) { this.door = null; this.send(2, { k: 'no', why: 'full', lost: this.lost(now) }) } // the old phone is still in use after all
    this.send(i, { k: 'room', me: i, ...this.about(), level: this.level, n: this.n, t: this.T, M: this.plain() })
    this.tellBox(i); this.tellSeats(); this.keep(now)
    if (this.climbing) this.hold(now)
  }
  leave(i, now) {
    const s = this.seats[i]; if (!s.here) return
    s.here = s.skip = false; s.left = this.last = now; s.ready = 0
    this.hold(now); this.tellSeats(); this.keep(now)
  }
  about() { return { looks: this.cast(), here: this.seats.map(s => s.here), used: this.seats.map(s => !!s.token), vs: this.seats.map(s => s.here ? s.v ?? '' : null), climbing: this.climbing, saved: !!this.M && !this.M.done, name: this.level?.name ?? '', asks: this.seats.map(s => s.skip), clocks: this.seats.map(s => s.token ? s.tz : null), notes: this.seats.map(s => s.token ? this.notes.filter(q => q.by === s.token).length : 0), rings: this.seats.map(s => !!this.bells[s.token]), door: this.door && [this.door.i, this.door.n], tz: this.zone() } }
  /** one clock for both of you, in minutes from UTC: the later one. So a new day only begins once it is midnight for both */
  zone() { const z = this.seats.filter(s => s.token && s.tz !== null).map(s => s.tz); return z.length ? Math.min(...z) : null }
  tellSeats() { this.all({ k: 'seats', ...this.about(), ms: this.seats.map(s => s.ms) }) }
  all(m) { this.seats.forEach((s, i) => { if (s.here) this.send(i, m) }) }
  plain() { if (!this.M) return null; const { W, ...m } = this.M; return m }
  keep(now) { this.kept = this.T; const more = this.fat ? { book: this.book, tops: this.tops } : null; this.fat = false; this.save({ tokens: this.seats.map(s => s.token), level: this.level, n: this.n, climbing: this.climbing, mark: this.plain(), at: now, notes: this.notes, count: this.count, bells: this.bells, door: this.door, tz: this.seats.map(s => s.tz), looks: this.seats.map(s => s.look) }, more) }

  // ---- notes in bottles, and the climbs you finished
  /** what this phone may know: its own notes that still wait, and what was opened or finished while it was here. Never a waiting note of the other one, only how many there are */
  tellBox(i) {
    const me = this.seats[i].token; if (!this.seats[i].here) return; const book = this.read(me)
    this.send(i, { k: 'box', mine: this.notes.filter(q => q.by === me).map(({ n, text, pic, voice }) => ({ n, text, pic, voice })), book: book.slice(-PAGE), all: book.length, bell: !!this.bells[me], tops: this.tops.filter(t => t.who.includes(me)).map(({ who, ...t }) => t) })
  }
  /** the opened notes this phone may read again, oldest first */
  read(me) { return this.book.filter(q => q.who.includes(me)).map(({ n, by, text, at, name, pic, voice }) => ({ n, me: by === me, text, at, name, pic, voice })) }
  photos() { return [...this.notes, ...this.book].reduce((n, q) => n + !!q.pic + !!q.voice, 0) }
  /** a bottle opened. The finder gets a note from the other one if there is any, or else one of their own. Both of you read it. One of the two it was meant for has to be here */
  uncorked(k, now) {
    const who = this.seats.map(s => s.token), f = this.M.got[k] - 1, near = this.notes.filter(q => who.includes(q.by) || who.includes(q.to)), q = near.find(q => q.by === who[1 - f]) ?? near.find(q => q.to === who[f]) ?? near[0]
    if (q) { this.notes = this.notes.filter(o => o !== q); this.book.push({ n: q.n, by: q.by, who, text: q.text, at: now, name: this.level.name, pic: q.pic, voice: q.voice }); this.fat = true; while (this.book.length > BOOK) this.book.splice(Math.max(0, this.book.findIndex(q => !q.pic && !q.voice)), 1) }
    this.all({ k: 'note', b: k, f, ...(q ? { text: q.text, by: who.indexOf(q.by), ...(q.pic ? { pic: q.n } : {}), ...(q.voice ? { voice: { n: q.n, ...q.voice } } : {}) } : { dud: this.T + k }) }); if (q) { this.tellBox(0); this.tellBox(1); this.tellSeats() } this.keep(now)
  }
  /** put a note in a bottle, with a photo or a voice or without. Says no when there is nothing in it, or when it can't be one */
  write(i, raw, pic, now, vox) {
    const s = this.seats[i], o = this.seats[1 - i], text = tidyNote(raw), jpeg = pic && pic.length > 99 && pic.length <= PIC && pic[0] === 255 && pic[1] === 216 && pic[2] === 255, voice = peek(vox)
    if (!text && !pic && !vox || pic && !jpeg || vox && !voice || (pic || vox) && this.photos() + !!pic + !!vox > PICS || now - s.wrote < 400 || this.notes.filter(q => q.by === s.token).length >= WAITING) return false
    s.wrote = now; const n = ++this.count; if (pic) this.put(n, pic, 'pic'); if (vox) this.put(n, vox, 'vox'); this.notes.push({ n, by: s.token, to: o.token, text, ...(pic ? { pic: 1 } : {}), ...(voice ? { voice } : {}) })
    const b = this.bells[o.token]; if (b && o.token && this.absent(o, now) && (!b.told || now - b.told > AGAIN)) { b.told = now; this.ring(o.token, b.sub, { from: i, what: 'note', photo: !!pic, voice: !!vox }) }
    this.tellBox(i); this.tellSeats(); this.keep(now); return true
  }
  unbell(token, now) { delete this.bells[token]; this.tellBox(0); this.tellBox(1); this.tellSeats(); this.keep(now) }
  /** whose phone is this? -1: nobody's here */
  whose(token) { return token ? this.seats.findIndex(s => s.token === token) : -1 }
  /** may this phone have the photo of note n, or the voice? Your own, always. Your partner's, once a bottle with it was opened while you were here */
  mayLook(token, n, what = 'pic') { const k = PART[what]; return !!token && (this.notes.some(q => q.n === n && q[k] && q.by === token) || this.book.some(q => q.n === n && q[k] && q.who.includes(token))) }

  // ---- what a phone can say
  hear(i, m, now) {
    const s = this.seats[i]; s.heard = this.last = now
    if (Array.isArray(m)) return this.press(i, m[0], m[1])
    if (m.k === 'ping') { s.ms = Math.min(9999, m.ms | 0); return this.send(i, { k: 'pong', x: m.x, ms: this.seats[1 - i].ms }) }
    if (m.k === 'say') { if (Number.isInteger(m.s) && m.s >= 0 && m.s < 4 && now - s.said > 250 && this.seats[1 - i].here) { s.said = now; this.send(1 - i, { k: 'say', s: m.s }) } return } // a quick signal for your partner
    if (m.k === 'hug') return this.hug(i, now)
    if (m.k === 'look') { if (this.become(i, m.look)) this.keep(now); return this.tellSeats() }
    if (m.k === 'fly' || m.k === 'point') { // where a dead climber's ghost is, or what it points at. Only your partner's phone draws it, the climb never hears of it
      const at = [m.x, m.y].every(v => Number.isFinite(v) && Math.abs(v) < 2e4), home = m.k === 'fly' && m.x === undefined
      if ((at || home) && this.on(now) && this.M.S.p[i].dead && now - s[m.k] > (m.k === 'fly' ? 60 : 250)) { s[m.k] = now; this.send(1 - i, home ? { k: 'fly' } : { k: m.k, x: Math.round(m.x), y: Math.round(m.y) }) } return
    }
    if (m.k === 'write') return void this.write(i, m.text, null, now)
    if (m.k === 'tear') { const q = this.notes.find(q => q.n === m.n && q.by === s.token); if (q?.pic) this.drop(q.n, 'pic'); if (q?.voice) this.drop(q.n, 'vox'); this.notes = this.notes.filter(q => q.n !== m.n || q.by !== s.token); this.tellBox(i); this.tellSeats(); return this.keep(now) }
    if (m.k === 'burn') { const what = m.what === 'vox' ? 'vox' : 'pic', k = PART[what], q = this.book.find(q => q.n === m.n && q[k] && q.by === s.token); if (!q) return; this.drop(q.n, what); delete q[k]; if (!q.text && !q.pic && !q.voice) this.book = this.book.filter(o => o !== q); this.fat = true; this.all({ k: 'burnt', n: q.n, what }); this.tellBox(0); this.tellBox(1); return this.keep(now) } // you want your photo or your voice back: it goes, for both of you
    if (m.k === 'older') { const all = this.read(s.token), end = Math.max(0, all.length - Math.max(0, m.have | 0)); return this.send(i, { k: 'older', book: all.slice(Math.max(0, end - PAGE), end), all: all.length }) }
    if (m.k === 'call') return this.call(i, now)
    if (m.k === 'door') return this.answer(i, m, now)
    if (m.k === 'bell') { if (m.sub) this.bells[s.token] = { sub: m.sub, told: 0 }; else delete this.bells[s.token]; this.tellBox(i); this.tellSeats(); return this.keep(now) } // worker.mjs has checked the address
    if (m.k === 'open' && goodLevel(m.level)) return this.open(m.level, now)
    if (m.k === 'go' && !this.climbing) { if (this.M && !this.M.done) { this.climbing = true; this.paused = -1; this.seats.forEach(q => { q.ready = 0 }); this.held = -1e9; this.all({ k: 'level', level: this.level, n: this.n, t: this.T, M: this.plain() }); this.hold(now); this.tellSeats() } return }
    if (m.k === 'ready' || m.k === 'back') { if (s.away && this.bells[s.token]) this.bells[s.token].told = 0; if (m.k === 'ready') s.ready = m.n; s.away = false; return this.tryGo(now) }
    if (m.k === 'away') { s.away = true; return this.hold(now) } // also in the room: a climb that starts now waits for them
    if (!this.climbing) return
    if (m.k === 'count' && this.on(now)) { const t = this.T + 204; return this.all({ k: 'count', t }) }
    if (m.k === 'give' && !this.M.done) { goBack(this.M, 'quit'); return this.stopped ? this.hold(now) : this.flush(true) } // works from the Pause sheet too
    if (m.k === 'skip' && !this.M.done && this.M.N.stuck >= STUCK && ahead(this.M) >= 0) { // past the hard spot, but only if you both want to
      s.skip = true; if (!this.seats.every(q => q.skip)) return this.tellSeats()
      skip(this.M); this.unask(); this.keep(now); if (!this.stopped) return this.flush(true); this.hold(now); this.paused = -1; return this.tryGo(now)
    }
    if (m.k === 'pause') { this.paused = i; return this.hold(now) }
    if (m.k === 'resume') { this.paused = -1; return this.tryGo(now) }
  }
  /** one of you wants a hug. When the other one does too, both phones hear it. By the fire that always works, in a climb only when you stand close together */
  hug(i, now) {
    const s = this.seats[i], o = this.seats[1 - i]; if (!o.here || now - s.hug < 300) return
    if (this.climbing) { if (!this.on(now)) return; const [a, b] = this.M.S.p; if (![a, b].every(p => p.on && !p.hold && !p.dead) || Math.abs(a.x - b.x) > 70 || Math.abs(a.y - b.y) > 4) return }
    const both = now - o.hug < HUG; s.hug = both ? -1e9 : now; if (both) o.hug = -1e9; this.all({ k: 'hug', who: i, both })
  }
  unask() { if (this.seats.some(s => s.skip)) { this.seats.forEach(s => { s.skip = false }); this.tellSeats() } }
  press(i, t, b) {
    const s = this.seats[i]; if (!Number.isInteger(t) || !Number.isInteger(b) || !this.climbing || this.stopped || t > this.T + 90 || s.q.length > 60) return
    s.early = Math.min(s.early, t - this.T); s.q.push([t, b & 31])
    if (this.ran > 0) this.flush() // pass it on at once: the other phone can use it before it counts
  }
  open(level, now) {
    if (this.climbing && this.M?.done) this.finish(now)
    this.level = { id: String(level.id ?? '').slice(0, 60), name: level.name, rows: level.rows, set: level.set, shape: String(level.shape ?? 'climb') }
    this.n++; this.M = openMatch(level.rows, level.set.route); this.T = 0; this.climbing = true; this.paused = -1; this.held = now; this.goAt = 0; this.stopped = this.fresh = true
    this.seats.forEach(s => { s.ready = 0; s.q = []; s.b = 0; s.log = []; s.skip = false })
    this.all({ k: 'level', level: this.level, n: this.n, t: 0, M: this.plain() }); this.hold(now); this.tellSeats(); this.keep(now)
  }

  // ---- stopping for both, and carrying on
  /** what is in the way: someone is away, someone pressed Pause, or someone's phone is still drawing the level */
  block() {
    const { seats } = this, gone = seats.findIndex(s => !s.here || s.away)
    return gone >= 0 ? ['gone', gone] : this.paused >= 0 ? ['pause', this.paused] : seats.some(s => s.ready !== this.n) ? ['load', -1] : null
  }
  hold(now) {
    const why = this.block(); if (!this.climbing || !why) return
    if (this.M.done) return this.finish(now) // you both made it already: don't lose the climb because somebody left during the cheer
    if (!this.stopped) { this.flush(); this.held = now < this.goAt ? -1e9 : now /* a count that was cut short starts again at 3 */; this.stopped = true; this.keep(now) }
    this.goAt = 0; this.ran = 0; this.seats.forEach(s => { s.q = []; s.b = 0; s.log = [] })
    this.all({ k: 'hold', why: why[0], who: why[1], t: this.T, M: this.plain() })
  }
  tryGo(now) {
    if (!this.climbing || !this.stopped && this.goAt) return
    if (this.block()) return this.hold(now)
    const wait = this.fresh ? SOON : now - this.held < BLINK ? 0 : COUNT; this.fresh = false
    this.stopped = false; this.goAt = this.t0 = now + wait; this.said = now; this.ran = 0; this.seats.forEach(s => { s.heard = now + wait; s.early = 99; s.q = []; s.b = 0; s.log = [] })
    this.all({ k: 'go', t: this.T, in: wait, count: wait === COUNT })
  }
  on(now) { return this.climbing && !this.stopped && now >= this.goAt }
  /** does the clock have to run? */
  busy() { return this.climbing && !this.stopped }

  // ---- time. Call this about 60 times a second while busy()
  run(now) {
    if (!this.on(now)) { if (this.busy() && now - this.said >= 150) { this.said = now; this.all({ k: 'soon', t: this.T, in: this.goAt - now }) } return } // say it again: a phone that was busy drawing heard the first one late
    const quiet = this.seats.find(s => now - s.heard > SILENT)
    if (quiet) { quiet.away = true; return this.hold(now) }
    let due = Math.floor((now - this.t0) / MS) - this.ran
    if (due > 30) { this.t0 = now; this.ran = 0; this.flush(); this.all({ k: 'go', t: this.T, in: 0 }); return } // the computer slept: don't rush to catch up
    for (; due > 0; due--) {
      this.ran++; this.T++
      for (const s of this.seats) if (s.q.length && s.q[0][0] <= this.T) s.b = s.q.shift()[1] // one change a step, so a quick tap that arrives late is still a tap
      const [a, b] = this.seats, fire = this.M.fire, had = this.M.got.slice(); stepMatch(this.M, a.b, b.b)
      for (const s of this.seats) { const r = s.log.at(-1); if (r && r[1] === a.b && r[2] === b.b) r[0]++; else s.log.push([1, a.b, b.b]) }
      this.M.got.forEach((v, k) => { if (v && !had[k]) this.uncorked(k, now) })
      if (this.M.fire !== fire) this.unask(); if (this.M.fire !== fire || this.T - this.kept >= SAVE) this.keep(now)
      if (this.M.done >= END) return this.finish(now)
    }
    if (this.T % 2 === 0) this.flush(this.T % FULL === 0)
  }
  /** the climb is done: it goes on the list, and both phones to the summit */
  finish(now) {
    this.flush(true); const { falls, saves } = this.M.N, top = { id: this.level.id, name: this.level.name, falls, saves, got: opened(this.M.got), of: this.M.got.length, at: now, cast: this.cast() }; this.tops = trim([...this.tops, { ...top, land: String(this.level.set?.land ?? '').slice(0, 12), who: this.seats.map(s => s.token) }], TOPS, t => t.land); this.fat = true; this.climbing = false; this.M = null; this.all({ k: 'end', ...top }); this.tellSeats(); this.keep(now)
  }
  /** tell each phone what happened since last time, what its partner has already pressed for the next steps, and how early its own presses arrive */
  flush(full) {
    this.seats.forEach((s, i) => {
      if (!s.here) return
      const e = s.early; s.early = 99
      this.send(i, { k: 't', t: this.T, r: s.log, q: this.seats[1 - i].q, ...(e < 99 ? { e } : {}), ...(full ? { M: this.plain() } : {}) }); s.log = []
    })
  }
}
