#!/usr/bin/env node
// Plays the rope toy in a real browser, in real time, by pressing real keys and touching real buttons.
//   node tools/play-toy.mjs [--shots folder] [part ...]     parts: tour upper touch pads page mash. All of them if you name none
// It plans each move with the test pair (levels/lib/climber.mjs) from wherever the page says the climbers are, then presses the buttons.
// A press can land a step early or late, as yours can, so a move may miss: then it plans again. Needs Playwright with Chromium.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { build } from '../levels/lib/core.mjs'
import { T, FEEL, world, copy, tick } from '../levels/lib/physics.mjs'
import { Pair, buttons } from '../levels/lib/climber.mjs'
import { alone, record } from '../levels/lib/lone.mjs'
import { dice } from '../levels/lib/seed.mjs'

const find = createRequire(import.meta.url)
let playwright; try { playwright = find('playwright') } catch { playwright = find(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2), at = args.indexOf('--shots'), SHOTS = at < 0 ? null : args.splice(at, 2)[1]
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'levels/distances.json'))), rows = fs.readFileSync(path.join(ROOT, 'levels/rope-toy/map.txt'), 'utf8').trimEnd().split('\n'), W = world(rows)
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', txt: 'text/plain' }
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r) })
await new Promise(ok => server.listen(0, '127.0.0.1', ok))
const URL0 = `http://127.0.0.1:${server.address().port}/`

let failed = 0
/** how often a plan still works when every press is up to two steps early or late */
function margin(S, keys, good) {
  const n = keys.length / 4, d = dice('shaky' + n); let ok = 0
  for (let r = 0; r < 12; r++) {
    const s = copy(S), off = [0, 1, 2, 3].map(() => 0); let last = [0, 0, 0, 0]
    for (let k = 0; k < n + 30; k++) { for (let c = 0; c < 4; c++) { const v = keys[clamp(k - off[c], 0, n - 1) * 4 + c]; if (v !== last[c]) { last[c] = v; off[c] = d.int(-2, 2) } } tick(W, s, k < n + 2 ? buttons(last, 0) : [{ x: 0 }, { x: 0 }]) }
    if (good(s)) ok++
  }
  return ok / 12
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const wait = ms => new Promise(ok => setTimeout(ok, ms))
const KEYS = [{ left: 'KeyA', right: 'KeyD', jump: 'KeyW', hold: 'KeyS', pull: 'KeyE' }, { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', hold: 'ArrowDown', pull: 'Period' }]
const want = q => ({ left: q.x < 0, right: q.x > 0, jump: !!q.jump, hold: !!q.hold, pull: !!q.pull })
const PLACE = { start: [1, 8], landing: [10, 7], rope: [14, 9], ropeLedge: [16, 8], wall: [17, 12], tower: [19, 14], net: [0, 13], netTop: [1, 13], ring: [6, 15], foothold: [10, 12], pit: [5, 3], step: [12, 4], fire: [13, 5], floor: [18, 1] }

class Game {
  static all = {}
  static async open(name, options = {}, before) {
    const g = new Game(); Game.all[name] = g; g.name = name; g.lines = []; g.shotsTaken = 0
    g.browser = await playwright.chromium.launch(); g.context = await g.browser.newContext({ viewport: { width: 1000, height: 640 }, ...options }); g.page = await g.context.newPage(); g.errors = []
    g.page.on('pageerror', e => g.errors.push(e.message)); g.page.on('console', m => m.type() === 'error' && g.errors.push(m.text()))
    if (before) await before(g); await g.page.goto(URL0 + (options.query ?? '')); await g.page.waitForFunction(() => self.toy && toy.G.S.t > 20)
    g.down = [{}, {}]; g.drive = [g.keys, g.keys]; return g
  }
  check(ok, what) { this.lines.push(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; return ok }
  note(what) { this.lines.push(`       ${what}`) }
  async close() { this.check(!this.errors.length, this.errors.length ? 'errors on the page: ' + this.errors.slice(0, 3).join(' | ') : 'no errors on the page'); console.log(this.name + '\n' + this.lines.join('\n')); await this.browser.close() }
  async shot(what) { if (SHOTS) await this.page.screenshot({ path: path.join(SHOTS, `${this.name}-${++this.shotsTaken}-${what}.png`) }) }
  state() { return this.page.evaluate(() => JSON.parse(JSON.stringify(toy.G.S))) }
  /** wait in the page until a step count, or until something happens */
  until(t) { return this.page.evaluate(t => new Promise(ok => { let was = toy.G.S.t; const f = () => { const s = toy.G.S.t; if (s >= t || s < was) ok(s); else { was = s; requestAnimationFrame(f) } }; f() }), t) }
  when(test, ms = 6000) { return this.page.waitForFunction(test, null, { timeout: ms, polling: 'raf' }).then(() => true, () => false) }
  async keys(i, q) { const now = want(q), was = this.down[i]; for (const a in now) if (now[a] !== !!was[a]) await this.page.keyboard[now[a] ? 'down' : 'up'](KEYS[i][a]); this.down[i] = now }
  async press(a, b) { await this.drive[0].call(this, 0, a); await this.drive[1].call(this, 1, b) }
  rest() { return this.press({ x: 0 }, { x: 0 }) }
  /** play a recording, four numbers a step. eye(state) can stop it */
  async play(keys, glance) {
    const n = keys.length / 4, t0 = await this.page.evaluate(() => toy.G.S.t) + 3; let k = 0, last = ''; await this.until(t0)
    while (k < n) {
      const q = buttons(keys, k), text = JSON.stringify(q); if (text !== last) { await this.press(...q); last = text }
      let next = k + 1; while (next < n && JSON.stringify(buttons(keys, next)) === last) next++
      const t = await this.until(t0 + next); if (t < t0) return false; k = Math.max(next, t - t0); if (glance) await glance()
    }
    await this.rest(); return true
  }
  async still() { await this.rest(); return this.when(() => toy.G.S.p.every(p => p.dead || p.on && Math.abs(p.vx) < 2) && !toy.G.beat) }
  on(S, i, [x, h]) { const L = build(rows, { route: [] }, D), n = L.nodeAt(x, h), p = S.p[i]; return !!p.on && Math.abs(p.y - (W.h - h) * T) < 2 && p.x > n.x0 * T - 8 && p.x < (n.x1 + 1) * T + 8 }
  /** climb a route together. Plans again from where they are if it misses */
  async climb(names, what, tries = 6) {
    const route = names.map(n => PLACE[n]), end = route.at(-1), missed = []
    for (let n = 1; n <= tries; n++) {
      await this.still(); const S = await this.state(); if (S.p[0].dead || S.p[1].dead) break
      if (!S.p.every((_, i) => this.on(S, i, route[0]))) { missed.push('not back at the start of it'); break }
      let p = null, best = -1; const until = Date.now() + 900 // a few plans, and the one with the most room for error wins
      for (let v = 0; v < 12 && best < .9 && (Date.now() < until || !p); v++) { const q = new Pair(W, build(rows, { route, drops: true }, D), dice(`${what}${n}.${v}`)); q.S = copy(S); q.lead = v % 2; let r; do r = q.next(); while (r); if (r === false) continue; // not run(), which strolls to the campfire at the end
        const m = margin(S, q.keys, s => s.p.every((_, i) => this.on(s, i, end))); if (m > best) { best = m; p = q } }
      if (!p) { missed.push('no plan found'); break }
      await this.play(p.keys); await this.still(); const E = await this.state(), moves = p.log.map(l => l[0]).filter(m => m !== 'walk').join(', ')
      if (E.p.every((_, i) => this.on(E, i, end))) return this.check(true, `${what}: ${moves} (${Math.round(best * 100)}% of shaky tries work)${n > 1 ? `. Got it on try ${n}` : ''}`)
      missed.push(E.p.map(p => `${Math.round(p.x / T)},${Math.round(W.h - p.y / T)}${p.dead ? ' dead' : ''}`).join(' and '))
      if (!E.p.every((_, i) => this.on(E, i, route[0]))) { const back = await this.back(names[0]); if (!back) break }
    }
    this.check(false, `${what}. Ended at ${missed.join('; ')}`); if (!this.returning) throw Object.assign(Error('stuck'), { stuck: true }); return false
  }
  /** after a miss: give up and climb back, as you would */
  async back(to) { const path = { start: [], landing: [['start', 'landing']], ropeLedge: [['start', 'landing'], ['landing', 'rope', 'ropeLedge']], netTop: [['start', 'net', 'netTop']], foothold: [['start', 'net', 'netTop'], ['netTop', 'ring', 'foothold']] }[to]; if (!path || this.returning) return false; this.returning = true; await this.giveUp(); let ok = true; for (const r of path) ok = ok && await this.climb(r, `  back up: ${r.at(-1)}`, 3); this.returning = false; return ok }
  async giveUp() { await this.rest(); await this.page.keyboard.down('KeyR'); await wait(1700); await this.page.keyboard.up('KeyR') }
}

// ---- the main way round: launch, swing rope, wall, pull up, the deadly drop, and the body back up to a ledge
async function tour() {
  const g = await Game.open('tour')
  await g.climb(['start', 'landing'], 'launch across the cliff gap'); await g.shot('landed')
  await g.climb(['landing', 'rope', 'ropeLedge'], 'across on the swing rope')
  await g.climb(['ropeLedge', 'wall', 'tower'], 'cling up the tall wall and pull the other up'); await g.shot('tower')

  // blue walks off the tower and orange just stands there
  await g.press({ x: 0 }, { x: 1 }); const died = await g.when(() => toy.G.S.p.some(p => p.dead)); await g.press({ x: 0 }, { x: 0 })
  const beat = await g.page.evaluate(() => { const t = toy.G.S.t, a = performance.now(); return new Promise(ok => { const f = () => toy.G.beat ? requestAnimationFrame(f) : ok({ steps: toy.G.S.t - t, ms: performance.now() - a }); f() }) })
  const S = await g.state(), body = S.p[0].dead ? 0 : 1, me = 1 - body; await g.shot('died')
  g.check(died && !S.over && S.p[0].dead + S.p[1].dead === 1, `a 13 tile fall kills one of them, and only one: ${['orange', 'blue'][body]}`)
  g.check(beat.ms / beat.steps > 40, `the beat after a death is slow: ${Math.round(beat.ms / beat.steps)} ms a step, usually 17`)
  await g.haul(me, ['floor', 'fire'], 'drag the body along the floor and up 4 tiles to the campfire ledge')
  g.check((await g.state()).p[body].dead === 1, 'the body doesn’t wake at the campfire while the switch is off')
  await g.haul(me, ['fire', 'landing'], 'and on, up to the next ledge')

  // now with the switch on: back to the fire
  await g.page.click('label:has(#opt-wake)'); await g.haul(me, ['landing', 'fire'], 'back down to the campfire with the switch on', () => toy.G.S.p.every(p => !p.dead))
  const R = await g.state(); g.check(!R.p[body].dead && g.on(R, body, PLACE.fire), 'the switch wakes the body at the campfire'); await g.shot('awake'); await g.close()
}
Game.prototype.haul = async function (me, names, what, done) {
  const route = names.map(n => PLACE[n]), body = 1 - me; let shot = 0
  for (let n = 1; n <= 8; n++) {
    await this.still(); const S = await this.state(); if (!S.p[body].dead) return done ? this.check(true, what) : this.check(false, what + ': the body woke up')
    const r = alone(rows, { route, drops: true }, D, me, { S, seed: n }); if (!r.ok) return this.check(false, `${what}: no way found from ${Math.round(S.p[me].x / T)},${Math.round(W.h - S.p[me].y / T)}`)
    await this.play(record(r.way, me), async () => { if (shot++ === 4) await this.shot('dragging') }); if (done && await this.when(done, 400)) return this.check(true, what)
    await this.still(); let E = await this.state(); if (!this.on(E, me, route.at(-1))) continue
    // the survivor is up. Now stand at the edge the body hangs from, and hold Pull until it's up too, swinging it out and then in so it doesn't catch under the ledge
    const mine = q => this.press(...(me ? [{ x: 0 }, q] : [q, { x: 0 }])), up = () => Math.abs(E.p[body].y - E.p[me].y) < 2, L = build(rows, { route: [] }, D).nodeAt(...route.at(-1)), side = E.p[body].x > E.p[me].x ? 1 : -1, edge = side > 0 ? (L.x1 + 1) * T - 5 : L.x0 * T + 5
    if (!up()) { await mine({ x: side }); await this.page.waitForFunction(([i, x, s]) => (toy.G.S.p[i].x - x) * s > -3, [me, edge, side], { timeout: 1500, polling: 'raf' }).catch(() => {}); await mine({ x: side, pull: true }); await wait(700); await this.shot('pulling'); await mine({ x: -side, pull: true }); await wait(1100); await this.still(); E = await this.state() }
    if (this.on(E, me, route.at(-1)) && up()) return this.check(true, `${what}, body and all${n > 1 ? `. Got it on try ${n}` : ''}`)
    this.note(`${what}: try ${n} left the body ${((E.p[body].y - E.p[me].y) / T).toFixed(1)} tiles below`)
  }
  return this.check(false, what)
}

// ---- the other way round: net, ring, tiny foothold, and the long launch
async function upper() {
  const g = await Game.open('upper')
  await g.climb(['start', 'net', 'netTop'], 'up the net side by side')
  await g.climb(['netTop', 'ring', 'foothold'], 'hold the ring while the other swings to the tiny foothold')
  await g.climb(['foothold', 'tower'], 'launch from the tiny foothold to the tower, 6 across and 2 up'); await g.shot('tower'); await g.close()
}

// ---- a phone: real multi-touch, with orange on the touch buttons and blue on the keyboard
async function touch() {
  const g = await Game.open('touch', { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), cdp = await g.context.newCDPSession(g.page), points = new Map(), S = i => g.page.evaluate(i => ({ ...toy.G.S.p[i] }), i)
  const spot = async q => { const b = await g.page.locator(q).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }, at = {}; for (const a of ['left', 'right', 'jump', 'hold', 'pull']) at[a] = await spot(`[data-act=${a}]`); for (const a of ['go', 'quit', 'swap']) at[a] = await spot('#' + a)
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, p]) => ({ ...p, id })) }), IDS = { left: 1, right: 2, jump: 3, hold: 4, pull: 5, go: 6, quit: 7, swap: 8 }
  const down = a => { points.set(IDS[a], at[a]); return send('touchStart') }, up = a => { const id = IDS[a], p = points.get(id); points.delete(id); return p && cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ ...p, id }] }) } // the points listed are the ones that lift
  g.drive[0] = async function (i, q) { const now = want(q), was = this.down[0]; for (const a in now) if (now[a] !== !!was[a]) await (now[a] ? down(a) : up(a)); this.down[0] = now }

  await down('hold'); await g.when(() => toy.G.S.p[0].hold === 1); await down('go'); await up('go')
  const seen = await g.page.evaluate(() => new Promise(ok => { const o = [], held = [], t = performance.now(), f = () => { const c = document.querySelector('#count').textContent; if (c && o.at(-1) !== c) o.push(c); held.push(toy.G.S.p[0].hold); performance.now() - t > 2900 ? ok([o.join(' '), held.every(h => h === 1)]) : requestAnimationFrame(f) }; f() }))
  g.check(seen[0] === '3 2 1 Go' && seen[1], `the countdown runs while a finger stays on Hold: ${seen[0]}`)
  points.set(IDS.hold, at.jump); await send('touchMove'); g.check(await g.when(() => toy.G.S.p[0].vy < -100 && !toy.G.S.p[0].hold, 800), 'sliding a finger from Hold to Jump lets go and jumps'); await up('hold'); await g.still()
  await g.page.evaluate(() => { self.low = 0; const f = () => { low = Math.min(low, toy.G.S.p[0].vy); requestAnimationFrame(f) }; f() }); await down('jump'); await up('jump'); g.check(await g.when(() => low < -50, 800), 'the quickest possible tap on Jump still jumps'); await g.still()
  await down('right'); await down('hold'); await g.when(() => toy.G.S.p[0].hold === 1); await up('hold'); g.check(await g.when(() => toy.G.S.p[0].vx > 100, 800), 'letting go of Hold with one thumb doesn’t stop the other thumb running'); points.clear(); await send('touchCancel'); g.check(await g.page.evaluate(() => toy.input.on[0].right.size === 0), 'a cancelled touch lets go')

  await down('hold'); await down('quit'); await wait(900); await up('quit'); const t = (await g.state()).t; await down('quit'); await wait(1300); const mid = (await g.state()).t; const reset = await g.when(() => toy.G.S.t < 60, 700); await up('quit'); await up('hold')
  g.check(t > 200 && mid > t && reset, 'give up restarts after 1.5 seconds, not after .9, even while holding')

  await g.climb(['start', 'landing'], 'launch with orange on touch and blue on the keyboard', 8); await g.shot('landing')

  // alone on one phone: hold, switch, and swing the other one
  await g.giveUp(); await g.still(); await down('right'); await g.when(() => toy.G.S.p[0].x > 76); await up('right'); await g.still(); await down('hold'); await g.when(() => toy.G.S.p[0].hold === 1); await down('swap'); await up('swap'); await up('hold')
  g.check(await g.page.evaluate(() => toy.input.me === 1 && document.querySelector('#swap b').textContent === 'Blue'), '“You” gives the touch buttons to blue'); await down('right'); await wait(1300); await up('right'); const [o, b] = [await S(0), await S(1)]
  g.check(o.hold === 1 && !b.on && b.y > o.y + 40, 'orange keeps holding, and blue hangs from the rope'); await g.shot('alone'); await g.when(() => toy.G.S.p[1].vx > 40, 3000); await down('swap'); await up('swap'); await down('right'); await down('jump'); g.check(await g.when(() => !toy.G.S.p[0].hold && toy.G.S.p[0].vy < -50, 600), 'switch back, and one press of Jump launches'); await up('jump'); await up('right')

  for (const [w, h] of [[320, 454], [375, 553], [360, 640], [390, 664], [412, 732], [430, 800]]) {
    await g.page.setViewportSize({ width: w, height: h }); await wait(120)
    const bad = await g.page.evaluate(() => { const r = q => [...document.querySelectorAll(q)].map(e => [e.id || e.dataset.act, e.getBoundingClientRect()]), view = r('#stage')[0][1], all = [...r('#bar button'), ...r('.key')], out = []; for (const [n, b] of all) { if (b.left < 0 || b.right > innerWidth || b.bottom > innerHeight || b.top < view.bottom) out.push(n + ' is off the screen or over the view'); if (b.width < 44 || b.height < 44) out.push(`${n} is only ${Math.round(b.width)} x ${Math.round(b.height)}`) } if (document.documentElement.scrollWidth > innerWidth) out.push('scrolls sideways'); return { out, view: Math.round(view.width) } })
    g.check(!bad.out.length, `${w} x ${h}: view ${bad.view}, every button at least 44 pixels ${bad.out.join(', ')}`)
  }
  await g.close()
}

// ---- controllers, pretended: the page asks navigator.getGamepads(), and this answers
async function pads() {
  const g = await Game.open('pads', {}, g => g.page.addInitScript(() => { self.fake = []; navigator.getGamepads = () => { if (self.fake === 'no') throw new DOMException('no', 'SecurityError'); return self.fake }; self.plug = n => { self.fake = Array.from({ length: n }, (_, index) => ({ index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) })) } }))
  const pad = n => async function (i, q) { await this.page.evaluate(([n, q]) => { const f = fake[n], b = (k, v) => { f.buttons[k] = { pressed: !!v, value: +!!v } }; f.axes[0] = q.x; b(0, q.jump); b(7, q.hold); b(1, q.pull) }, [n, q]) }
  await g.page.evaluate(() => plug(1)); await wait(100); g.check(await g.page.evaluate(() => document.querySelector('#pads').textContent) === 'Controller 1 plays Blue', 'one controller plays blue, because touch plays orange')
  g.drive = [g.keys, pad(0)]; await g.climb(['start', 'landing'], 'launch with orange on the keyboard and blue on a controller', 8); await g.rest()
  await g.page.click('#swap'); await wait(100); g.check(await g.page.evaluate(() => document.querySelector('#pads').textContent) === 'Controller 1 plays Orange', 'switching who touch plays switches the controller too'); await g.page.click('#swap')
  await g.page.evaluate(() => { fake[0].buttons[3] = { pressed: true, value: 1 } }); g.check(await g.when(() => document.querySelector('#count').textContent === '3', 500), 'the top button starts the countdown')
  await g.page.evaluate(() => { fake[0].buttons[3] = { pressed: false, value: 0 }; fake[0].buttons[8] = { pressed: true, value: 1 } }); await wait(1000); const early = (await g.state()).t; g.check(await g.when(() => toy.G.S.t < 60, 900) && early > 100, 'holding Back gives up'); await g.page.evaluate(() => plug(2)); await wait(100)
  g.check(await g.page.evaluate(() => document.querySelector('#pads').textContent) === 'Controller 1 plays Orange. Controller 2 plays Blue', 'two controllers play one climber each'); g.drive = [pad(0), pad(1)]; await g.climb(['start', 'landing'], 'launch with two controllers', 8)
  await g.page.evaluate(() => { fake[1].axes[0] = 1 }); await wait(60); await g.page.evaluate(() => plug(0)); await wait(60); g.check(await g.page.evaluate(() => toy.input.on.every(c => Object.values(c).every(s => !s.size))), 'unplugging a controller lets go of its buttons')
  await g.page.evaluate(() => { fake = 'no' }); await wait(60); g.check((await g.page.textContent('#pads')).includes('isn’t allowed'), 'if the browser blocks controllers, the page says so'); await g.close()
}

// ---- the sliders, the copy button, and everything that restarts you
async function page() {
  const g = await Game.open('page', { permissions: ['clipboard-read', 'clipboard-write'] }), P = g.page, put = (k, v) => P.evaluate(([k, v]) => { const e = document.querySelector('#feel-' + k); e.value = v; e.dispatchEvent(new Event('input')) }, [k, v])
  const place = (a, b) => P.evaluate(q => q.forEach(([x, h], i) => { const p = toy.G.S.p[i]; p.x = x * 24; p.y = p.top = (24 - h) * 24; p.vx = p.vy = p.hold = 0; p.on = 1 }), [a, b]) // a shortcut, so each fall can be tried without the climb
  const all = await P.evaluate(() => { const was = { ...toy.FEEL }, bad = []; for (const k in was) { const e = document.querySelector('#feel-' + k); if (!e) { bad.push(k + ' has no slider'); continue } if (+e.value !== was[k]) bad.push(`${k} starts at ${e.value}, not ${was[k]}`); for (const v of [e.min, e.max]) { e.value = v; e.dispatchEvent(new Event('input')); if (toy.FEEL[k] !== +v) bad.push(`${k} doesn't reach ${v}`) } } document.querySelector('#reset').click(); for (const k in was) if (toy.FEEL[k] !== was[k]) bad.push(k + ' didn’t reset'); return { n: Object.keys(was).length, bad } })
  g.check(!all.bad.length && all.n === Object.keys(FEEL).length, `all ${all.n} numbers in FEEL have a slider that changes them, and reset puts them back ${all.bad.join(', ')}`)
  const e = await P.locator('#feel-run').boundingBox(); await P.locator('#feel-run').scrollIntoViewIfNeeded(); const r = await P.locator('#feel-run').boundingBox(); await P.mouse.move(r.x + r.width * .354, r.y + r.height / 2); await P.mouse.down(); await P.mouse.move(r.x + r.width * .8, r.y + r.height / 2, { steps: 5 }); await P.mouse.up(); const run = await P.evaluate(() => toy.FEEL.run); await P.keyboard.down('ArrowRight'); await wait(150); await P.keyboard.up('ArrowRight')
  g.check(run > 200 && run === await P.evaluate(() => toy.FEEL.run) && (await g.state()).p[1].x > 65, `dragging a slider works (run ${run}), and afterwards the arrow keys play blue again`)
  await put('deadly', 96); await P.click('#copy'); const text = await P.evaluate(() => navigator.clipboard.readText()), back = new Function(text.replace('export const FEEL =', 'return'))(); g.check(JSON.stringify(back) === JSON.stringify({ ...FEEL, run, deadly: 96 }) && text.includes('deadly 264 to 96'), 'Copy values gives a block that reads back as the same numbers')
  await P.reload(); await P.waitForFunction(() => self.toy && toy.G.S.t > 5); g.check(await P.evaluate(() => toy.FEEL.deadly) === 96, 'changed numbers are still there after a reload'); await g.shot('changed')
  const step = async (a, b, x) => { await P.evaluate(() => { self.saw = { died: 0, over: 0, woke: 0, t: toy.G.S.t }; const f = () => { const { S } = toy.G; saw.died = Math.max(saw.died, S.p[0].dead + S.p[1].dead); if (S.over) saw.over = 1; if (S.t < saw.t) saw.back = (saw.back ?? 0) + 1; saw.t = S.t; requestAnimationFrame(f) }; f() }); await place(a, b); await g.press(...x); await wait(1700); await g.rest(); return P.evaluate(() => saw) }, both = [{ x: 1 }, { x: 1 }]
  const low = await step([3, 8], [3.5, 8], both); g.check(low.died > 0, `with deadly at 4 tiles, falling into the pit kills (${low.died} of 2)`); await P.click('#reset'); await put('deadly', 1200); await g.giveUp(); const never = await step([20, 14], [20.5, 14], both); g.check(never.died === 0, 'with deadly at the top, 13 tiles kills nobody')
  await P.click('#reset'); await put('cushion', 0); const over = await step([20, 14], [20.4, 14], both); await wait(700); const O = await g.state(); g.check(over.died === 2 && O.p.every(p => !p.dead) && O.t < 200, 'when both die (cushion 0), both are back at the start, alive'); await P.click('#reset')
  await P.evaluate(async rows => { const { world } = await import('/levels/lib/physics.mjs'); self.dry = toy.G.W; toy.G.W = world(rows.map((l, r) => r === 20 ? l.slice(0, 4) + '~~~~~~~' + l.slice(11) : l)) }, rows); const wet = await step([3, 8], [3.5, 8], both); g.check(wet.back === 1 || (await g.state()).t < 100, 'touching water (added just for this check) restarts both'); await P.evaluate(() => { toy.G.W = dry })
  await P.keyboard.down('Control'); await P.keyboard.down('KeyS'); await wait(80); g.check(!(await g.state()).p[0].hold, 'nothing happens with Ctrl held'); await P.keyboard.up('KeyS'); await P.keyboard.up('Control')
  await P.keyboard.down('KeyD'); await P.evaluate(() => dispatchEvent(new Event('blur'))); g.check(await P.evaluate(() => toy.input.on[0].right.size === 0), 'leaving the page lets go of every button'); await P.keyboard.up('KeyD')
  await P.click('label:has(#opt-close)'); await g.giveUp(); await wait(700); await g.shot('closer'); await P.emulateMedia({ reducedMotion: 'reduce' }); await place([20, 14], [20.4, 14]); await g.press({ x: 1 }, { x: 0 }); await g.when(() => toy.G.beat); const ms = await P.evaluate(() => { const t = toy.G.S.t, a = performance.now(); return new Promise(ok => { const f = () => toy.G.beat ? requestAnimationFrame(f) : ok((performance.now() - a) / Math.max(1, toy.G.S.t - t)); f() }) }); g.check(ms < 30, `with Reduce Motion on there's no slow motion (${Math.round(ms)} ms a step)`); await g.shot('closer-low')
  await P.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(Error('no')); document.execCommand = () => false }); await P.click('#copy'); g.check(await P.evaluate(() => { const t = document.querySelector('#text'); return !t.hidden && t.selectionEnd - t.selectionStart === t.value.length && t.value.includes('deadly') }), 'if the browser refuses to copy, the values are shown and selected'); await g.close()
}

// ---- no browser: random buttons and random sliders, looking for anything that breaks
async function mash(seed = 'mash', games = 240) {
  const { start, step } = await import('../play/rules.mjs'), { RANGES } = await import('../play/sliders.mjs'), d = dice(seed), was = { ...FEEL }, lines = [], n = { died: 0, over: 0, wet: 0, woke: 0 }; let bad = 0, steps = 0
  const pick = o => o[d.int(0, o.length - 1)]
  for (let game = 0; game < games; game++) {
    if (game >= games / 3) for (const k in RANGES) if (k !== 'half' && k !== 'tall') { const { lo, hi, step } = RANGES[k]; FEEL[k] = game % 2 ? pick([lo, hi, was[k]]) : +(lo + step * d.int(0, Math.round((hi - lo) / step))).toFixed(4) }
    const G = start(W); G.wake = game % 3 === 0; const q = [{ x: 0 }, { x: 0 }]
    for (let t = 0; t < 2400; t++, steps++) { for (const b of q) if (d.chance(8)) Object.assign(b, { x: d.int(-1, 1), jump: d.chance(40), hold: d.chance(35), pull: d.chance(15) }); for (const [what] of step(G, q)) n[what]++; if (G.S.p.some(p => ![p.x, p.y, p.vx, p.vy].every(Number.isFinite) || p.x < 0 || p.x > W.PW || W.at(p.x, p.y - 8))) { bad++; if (bad < 4) lines.push(`       game ${game}, step ${t}: ${JSON.stringify(G.S.p.map(p => [p.x, p.y, p.vx, p.vy, p.dead]))} ${JSON.stringify(Object.fromEntries(Object.entries(FEEL).filter(([k, v]) => v !== was[k])))}`); break } }
  }
  Object.assign(FEEL, was); if (bad) failed++; console.log(`${seed}\n  ${bad ? 'FAIL' : 'ok  '} ${steps} steps of random buttons, two thirds of them with random sliders: ${bad} broke. ${n.died} deaths, ${n.over} times both, ${n.woke} woken at the campfire\n${lines.join('\n')}`)
}

const PARTS = { tour, upper, touch, pads, page, mash, mash2: () => mash('mash2'), mash3: () => mash('mash3') }
await Promise.all((args.length ? args : Object.keys(PARTS)).map(n => PARTS[n]().catch(e => { failed++; console.log(`${n}: ${e.stack}\n${(Game.all[n]?.lines ?? []).join('\n')}`); return Game.all[n]?.browser.close() })))
server.close(); console.log(failed ? `\n${failed} problem(s)` : '\nall ok'); process.exit(failed ? 1 : 0)
