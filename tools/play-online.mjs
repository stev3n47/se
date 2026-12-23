// Plays the online game in two phone-sized browsers, with a slow and breakable line between them and the room.
//   npx wrangler dev --port 8787          (in another terminal: the room, on Cloudflare's own server software)
//   node tools/play-online.mjs            (everything, or name some parts: climb away visit alone fall)
// Needs Playwright. Set PICS to a folder to keep pictures.
import net from 'node:net'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { Pair } from '../levels/lib/climber.mjs'
import { build } from '../levels/lib/core.mjs'
import { dice } from '../levels/lib/seed.mjs'
import { world } from '../levels/lib/physics.mjs'
import { openMatch, copyMatch, stepMatch, toBits } from '../online/match.mjs'

const PARTS = ['climb', 'away', 'visit', 'alone', 'fall'], asked = process.argv.slice(2), ROOM = +(process.env.ROOM ?? 8787), PICS = process.env.PICS
if (asked.length !== 1) { // every part on its own
  const todo = asked.length ? asked : [...PARTS], all = [], one = p => new Promise(ok => { let out = ''; const c = spawn(process.execPath, [new URL(import.meta.url).pathname, p]); c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', code => { console.log(`${p}\n${out.trimEnd()}`); ok(code) }) }), worker = async () => { while (todo.length) all.push(await one(todo.shift())) }
  await Promise.all([worker(), worker()]) // two at a time: drawing for more phones than that at once would slow the game itself
  console.log(all.some(Boolean) ? '\nsomething failed' : '\nall ok'); process.exit(all.some(Boolean) ? 1 : 0)
}
const part = asked[0], need = n => { for (const at of [import.meta.url, '/opt/node-tools/']) try { return createRequire(at)(n) } catch {} throw new Error(`install ${n} first`) }, { chromium, devices } = need('playwright')
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(yes ? '  ok   ' : '  FAIL ', what) }, wait = ms => new Promise(r => setTimeout(r, ms))
setTimeout(() => { console.log('  FAIL  took too long'); process.exit(1) }, 100000).unref()

/** a line with its own delay, one way, in ms. Only the talk with the room is slowed, not loading the page. cut() drops it, mute = true lets nothing through but keeps it open */
function line(delay = 45, jitter = 25) {
  const L = { mute: false, socks: new Set(), cut() { for (const s of L.socks) s.destroy() } }
  const pipe = (a, b, way) => { // strictly in order, like a real connection
    const q = []; let at = 0, busy = false; const next = () => { busy = q.length > 0; if (busy) setTimeout(() => { while (q.length && q[0][0] <= performance.now() + .5) { const [, d] = q.shift(); if (!b.destroyed) b.write(d) } next() }, Math.max(0, q[0][0] - performance.now())) }
    a.on('data', d => { if (L.mute) return; if (d.includes('pgrade: websocket')) way.slow = true; at = way.slow ? Math.max(at, performance.now() + delay + Math.random() * jitter) : 0; q.push([at, d]); if (!busy) next() }); a.on('close', () => b.destroy()); a.on('error', () => {})
  }
  const srv = net.createServer(a => { if (L.mute) return a.destroy(); a.setNoDelay(true); const b = net.connect(ROOM, '127.0.0.1'); b.setNoDelay(true); L.socks.add(a); a.on('close', () => L.socks.delete(a)); const way = {}; pipe(a, b, way); pipe(b, a, way) })
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => { L.url = `http://localhost:${srv.address().port}/`; ok(L) }))
}
const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined }), errors = []
async function phone(name, L, device, extra = {}) {
  const { defaultBrowserType, ...d } = devices[device], c = await browser.newContext({ ...d, deviceScaleFactor: 1, ignoreHTTPSErrors: true, ...extra }), p = await c.newPage(); p.setDefaultTimeout(15000)
  p.on('pageerror', e => errors.push(`${name}: ${e.message}`)); p.L = L; p.look = async n => PICS && p.screenshot({ path: `${PICS}/${part}-${name}-${n}.png` })
  p.start = async (hash = '') => { await p.goto('about:blank'); await p.goto(L.url + hash); await p.waitForFunction(() => !document.querySelector('#wait')) }
  p.state = () => p.evaluate(() => { const G = game, t = G.two; return { screen: document.body.dataset.screen, on: t.on, live: t.link.live, n: t.link.n, C: t.link.C, pose: G.pose(), held: document.querySelector('#held.on b')?.textContent ?? '', sheet: document.querySelector('#sheet.on h2')?.textContent ?? '', words: document.querySelector('#room b').textContent, main: document.querySelector('#r-main').innerText, count: document.querySelector('#count').textContent, stats: t.link.stats, ms: t.ms, life: t.V?.life, fire: t.V?.fire, why: t.V?.why, code: t.code, me: t.me, here: t.here, p: t.V?.S.p.map(q => [q.x, q.y, q.dead, q.on]) } })
  p.until = (f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false)
  p.hide = on => p.evaluate(on => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, on)
  await p.start(); return p
}
const D = JSON.parse(fs.readFileSync(new URL('../levels/distances.json', import.meta.url))), read = (id, f) => fs.readFileSync(new URL(`../levels/${id}/${f}`, import.meta.url), 'utf8')
const recording = id => { const rows = read(id, 'map.txt').replace(/\r/g, '').trimEnd().split('\n'), p = new Pair(world(rows), build(rows, JSON.parse(read(id, 'level.json')), D), dice(id)); p.run(); return [...p.keys] }
/** press the recorded climb on this phone: only its own climber, at the step the phone has reached */
const play = (p, keys) => p.evaluate(k => { const G = game, b = (i, o) => { const f = k[i * 4 + o + 1] | 0; return { x: k[i * 4 + o] || 0, jump: (f & 1) > 0, hold: (f & 2) > 0, pull: (f & 4) > 0 } }, no = { x: 0, jump: false, hold: false, pull: false }; G.input.sample = () => { const i = G.two.link.n - 1; return i < 0 || i * 4 >= k.length ? [no, no] : G.two.me ? [no, b(i, 2)] : [b(i, 0), no] } }, keys)
/** one phone makes a room, the other comes in with the link */
async function meet(delay, jitter) {
  const A = await line(delay, jitter), B = await line(delay, jitter), [a, b] = await Promise.all([phone('iphone', A, 'iPhone 15'), phone('android', B, 'Pixel 7')])
  await a.tap('#s-two'); await a.until(() => game.two.joined); const code = (await a.state()).code; await b.start('#' + code); await a.until(() => game.two.here[0] && game.two.here[1]); await b.until(() => game.two.here[0] && game.two.here[1]); return [a, b, code]
}
const pick = async (p, name) => { await p.tap('#r-main'); await p.locator('#list .wide', { hasText: name }).tap() }, moved = (ps, by = 20) => Promise.all(ps.map(async p => { const n = (await p.state()).n; return p.until(n => game.two.link.live && game.two.link.n > n, n + by) })), going = ps => Promise.all(ps.map(p => p.until(() => game.two.on && game.two.link.live && game.two.link.n > 5)))

if (part === 'climb') { // the whole Arch, each phone pressing from what it sees through its own delay.
  // It replays a recording, which can't adjust like a person can: a single late press can make it fail. If so, run it again with nothing else going on
  const keys = recording('the-arch'), [a, b] = await meet(30, 20); await play(a, keys); await play(b, keys); await pick(b, 'The Arch'); await going([a, b]); const t = Date.now(); await wait(9000); await a.look('mid'); await b.look('mid')
  const fps = await a.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(f) : r(n / 1.5) }; f() })), end = await Promise.all([a, b].map(p => p.until(() => !game.two.on && document.body.dataset.screen === 'room', null, 60000))), [s, z] = [await a.state(), await b.state()]
  ok(end[0] && end[1], `two phones, about 80 ms there and back: both reach the far side together in ${((Date.now() - t) / 1000).toFixed(0)} s, then meet in the room`)
  ok(s.stats.wrong + z.stats.wrong === 0, 'both phones always agreed with the room'); console.log(`        ${fps.toFixed(0)} frames a second here. Late presses ${s.stats.late} and ${z.stats.late}, biggest correction ${Math.max(s.stats.worst, z.stats.worst).toFixed(0)} px, line ${s.ms.toFixed(0)} and ${z.ms.toFixed(0)} ms`)
}
if (part === 'away') {
  const keys = recording('tide-line'), [a, b] = await meet(40, 25); await pick(a, 'Tide Line'); await going([a, b]); let s = await a.state(), z = await b.state(); ok(s.live && z.live && s.me === 0 && z.me === 1, 'either phone can start, and each plays its own climber')
  // a real finger: how long until your own climber moves?
  const box = await a.locator('[data-act=jump]').boundingBox(), y0 = s.p[0][1]; const quick = a.evaluate(y => new Promise(r => { let t; document.querySelector('[data-act=jump]').addEventListener('pointerdown', () => { t = performance.now() }, { once: true }); const f = () => { if (t && game.S().p[0].y < y - 1) r(performance.now() - t); else requestAnimationFrame(f) }; f() }), y0)
  await a.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); const ms = await quick; ok(ms < 90, `a tap on Jump moves you after ${ms.toFixed(0)} ms, although the room is ${s.ms.toFixed(0)} ms away`)
  await wait(1500); await play(a, keys.slice()); await play(b, keys.slice()); await a.tap('#level'); await wait(500); s = await a.state(); z = await b.state(); ok(s.sheet === 'Tide Line' && z.sheet === 'Fox paused', 'Pause opens the sheet on both, and says who paused'); await b.look('paused')
  await b.tap('#p-go'); await a.until(() => game.two.link.live); await a.evaluate(() => { const l = game.two.link, f = game.input.sample; let at = null; game.input.sample = () => { at ??= l.n; const n = l.n; l.n = n - at + 1; const q = f(); l.n = n; return q } }); await b.evaluate(() => { const l = game.two.link, f = game.input.sample; let at = null; game.input.sample = () => { at ??= l.n; const n = l.n; l.n = n - at + 1; const q = f(); l.n = n; return q } })
  // lock a phone in the middle of a swing
  await moved([a, b]); await a.until(() => game.S().p.some(p => !p.on), null, 15000); await b.hide(true); await wait(500); const s1 = await a.state(); await wait(1500); const s2 = await a.state(); ok(s1.held === 'Waiting for your partner' && !s2.live && JSON.stringify(s1.p) === JSON.stringify(s2.p) && s1.n === s2.n, 'a phone locked in mid-air: the other one waits, and nothing moves'); await a.look('waiting')
  await b.L.cut(); await wait(700); await b.hide(false); const c1 = await a.until(() => document.querySelector('#count').textContent === '3'), c2 = await b.until(() => ['3', '2'].includes(document.querySelector('#count').textContent)); await a.look('count'); ok(c1 && c2, 'unlocked again, even with a new connection: both see 3, 2, 1'); ok((await moved([a, b])).every(Boolean), 'and the climb goes on from there')
  // the line goes quiet without a word
  b.L.mute = true; const quiet = Date.now(), froze = await a.until(() => document.querySelector('#held.on')); ok(froze && Date.now() - quiet < 2200, `a line that goes quiet stops the game after ${((Date.now() - quiet) / 1000).toFixed(1)} s`); const again = await b.until(() => document.querySelector('#held.on b')?.textContent === 'Connecting again'); ok(again, 'that phone says it is connecting again'); await b.look('lost')
  b.L.cut(); b.L.mute = false; ok((await moved([b])).every(Boolean), 'and it comes back by itself')
  // give up, and count down
  await a.evaluate(() => { const no = { x: 0, jump: false, hold: false, pull: false }; game.input.sample = () => [no, no] }); await b.evaluate(() => { const no = { x: 0, jump: false, hold: false, pull: false }; game.input.sample = () => [no, no] }); await moved([a, b]); const life = (await a.state()).life, q = await a.locator('#quit').boundingBox(); await a.mouse.move(q.x + 20, q.y + 20); await a.mouse.down(); await wait(1500); await a.mouse.up(); ok(await b.until(l => game.two.V.life > l, life), 'holding Give up puts both back'); await moved([a, b]); await a.tap('#level'); await wait(500); await a.tap('#p-fire'); ok(await b.until(l => game.two.V.life > l, life + 1), 'so does Back to the campfire on the Pause sheet'); await moved([a, b])
  await b.tap('#ready'); ok((await Promise.all([a, b].map(p => p.until(() => document.querySelector('#count').textContent === 'Go')))).every(Boolean), '3, 2, 1 counts on both phones'); await wait(300); s = await a.state(); z = await b.state(); ok(s.stats.wrong + z.stats.wrong === 0, 'both phones always agreed with the room')
}
if (part === 'visit') {
  const [a, b, code] = await meet(20, 10); await b.look('room'); const C = await line(5, 0), c = await phone('third', C, 'iPhone 15'); await c.start('#' + code); ok(await c.until(() => document.querySelector('#room b').textContent === 'That room is full'), 'a third phone hears that the room is full'); await c.look('full')
  await c.tap('#r-a'); await c.fill('#code', 'zz9zz'); ok(await c.inputValue('#code') === 'ZZZZ', 'the code box only takes letters that are in codes'); await c.fill('#code', code === 'ZZZZZ' ? 'XXXXX' : 'zzzzz'); ok(await c.until(() => document.querySelector('#room b').textContent === 'No room has that code'), 'a wrong code says so')
  await c.tap('#r-b'); ok(await c.until(() => document.querySelector('#room b').textContent === 'Waiting for your partner'), 'New room makes a fresh one')
  await pick(a, 'Tide Line'); await going([a, b]); await a.evaluate(() => { game.input.sample = () => [{ x: 1, jump: false, hold: false, pull: false }, { x: 0, jump: false, hold: false, pull: false }] }); await a.until(() => game.two.V.fire >= 0); await wait(700); const was = await b.state()
  ok(was.fire >= 0, 'a campfire is lit'); await a.context().pages()[0].goto('about:blank'); await b.goto('about:blank'); await wait(15500) // both phones closed
  await b.start(); await b.tap('#s-two'); ok(await b.until(() => /Your climb on Tide Line is saved/.test(document.querySelector('#room small').textContent)), 'both closed: the room still has the climb'); await a.start('#' + code); await a.until(() => game.two.here[0] && game.two.here[1]); const s = await a.state(), z = await b.state()
  ok(s.me === 0 && z.me === 1 && /Keep climbing/.test(s.main) && /Tide Line/.test(s.main), 'back in the room, each phone is the same climber, and it offers to keep climbing'); await a.look('keep'); await a.tap('#r-main'); await moved([a, b]); const now = await b.state(); ok(now.fire === was.fire && Math.abs(now.p[1][0] - was.p[1][0]) < 60, 'it goes on where you stopped, with the campfire lit')
  await b.tap('#level'); await wait(500); await b.tap('#p-leave'); ok(await a.until(() => document.querySelector('#held.on b')?.textContent === 'Waiting for your partner') && (await b.state()).screen === 'start', 'Leave goes to Start, and the other phone waits')
  // a world made from a word, sent to the other phone
  await b.tap('#s-two'); await moved([a, b]); await a.tap('#level'); await wait(500); await a.tap('#p-other'); await a.fill('#word', 'lantern'); await a.tap('#form button'); await a.locator('#list .wide').first().tap(); ok((await Promise.all([a, b].map(p => p.until(() => game.two.n >= 2 && game.two.on && game.two.link.live && game.two.link.n > 5 && game.two.link.n < 900, null, 25000)))).every(Boolean), 'a level grown from a word opens on both phones'); await b.look('world')
  await wait(500); ok((await a.state()).stats.wrong + (await b.state()).stats.wrong === 0, 'both phones agree about it')
}
if (part === 'fall') { // find a fall that kills one of you, and one that kills both, then play them for real
  const keys = recording('tide-line'), rows = read('tide-line', 'map.txt').replace(/\r/g, '').trimEnd().split('\n'), at = (k, i) => [0, 2].map(o => { const f = k[i * 4 + o + 1] | 0; return toBits({ x: k[i * 4 + o] || 0, jump: (f & 1) > 0, hold: (f & 2) > 0, pull: (f & 4) > 0 }) })
  const search = want => { let M = openMatch(rows); for (let n = 0; n * 4 < keys.length; n++) { if (n > 200 && n % 10 === 0) for (const x of [-1, 1]) for (const both of [0, 1]) { const T = copyMatch(M), tail = []; let dead = 0; for (let i = 0; i < 420 && !T.life; i++) { const go = both ? [x, 0, x, 0] : i < 60 ? [x, 0, 0, 0] : [x, 0, x, 0]; tail.push(...go); stepMatch(T, ...at(go, 0)); dead = T.S.p.filter(p => p.dead).length; if (want === 1 ? dead === 1 && i > 40 : T.why === 'over') { const M2 = copyMatch(T); let good = 1; if (want === 1) for (let j = 0; j < 60; j++) { stepMatch(M2, 0, 0); if (M2.life || M2.S.p.filter(p => p.dead).length !== 1) good = 0 } if (good) return [...keys.slice(0, n * 4), ...tail] } } } stepMatch(M, ...at(keys, n)) } }
  const one = search(1), two = search(2), [a, b] = await meet(35, 20); await pick(a, 'Tide Line'); await going([a, b]); await b.tap('#level'); await wait(400); await b.tap('#p-other'); await play(a, one); await play(b, one); await b.locator('#list .wide', { hasText: 'Tide Line' }).tap(); await Promise.all([a, b].map(p => p.evaluate(() => { game.saw = 0; const f = () => { if (document.querySelector('#view') && game.S().p.some(q => q.died)) game.saw++; requestAnimationFrame(f) }; f() })))
  ok((await Promise.all([a, b].map(p => p.until(() => game.S().p.filter(q => q.dead).length === 1, null, 45000)))).every(Boolean), `one of you falls too far after ${(one.length / 240).toFixed(0)} s: both phones see it`); await wait(500); await a.look('dead'); await b.look('dead')
  await wait(700); const s = await a.state(), z = await b.state(); ok(s.p.filter(p => p[2]).length === 1 && z.p.filter(p => p[2]).length === 1 && s.life === 0, 'the other one is alive, and the climb goes on with the body')
  await a.tap('#level'); await wait(400); await a.tap('#p-other'); await play(a, two); await play(b, two); await a.locator('#list .wide', { hasText: 'Tide Line' }).tap(); await wait(1500); ok((await Promise.all([a, b].map(p => p.until(() => game.two.V.life === 1 && game.two.V.why === 'over', null, 45000)))).every(Boolean), 'both fall: you both come back, on both phones')
  await a.tap('#level'); await wait(400); await a.tap('#p-other'); const off = Array.from({ length: 900 }, () => [1, 0, 1, 0]).flat(); await play(a, off); await play(b, off); await a.locator('#list .wide', { hasText: 'The Arch' }).tap(); await wait(1500); ok((await Promise.all([a, b].map(p => p.until(() => game.two.V.life > 0 && game.two.V.why === 'wet', null, 15000)))).every(Boolean), 'into the sea: you both come back, on both phones')
  await wait(300); const e = [await a.state(), await b.state()]; ok(e[0].stats.wrong + e[1].stats.wrong === 0, 'both phones always agreed with the room')
}
if (part === 'alone') { // everything that worked before still works
  const L = await line(0, 0), p = await phone('one', L, 'iPhone 15'), keys = recording('the-arch'); await p.tap('#s-same'); await p.locator('#list .wide', { hasText: 'The Arch' }).tap(); ok((await p.state()).screen === 'climb', 'same screen: choose a level and you are in it')
  await p.evaluate(k => { let i = 0; const b = o => { const f = k[i * 4 + o + 1] | 0; return { x: k[i * 4 + o] || 0, jump: (f & 1) > 0, hold: (f & 2) > 0, pull: (f & 4) > 0 } }; game.input.sample = () => { const q = i * 4 < k.length ? [b(0), b(2)] : [{ x: 0 }, { x: 0 }]; i++; return q } }, keys)
  await p.evaluate(() => game.run(300)); await p.tap('#level'); await wait(600); const s1 = await p.state(); ok(s1.sheet === 'The Arch', 'Pause opens the sheet'); await wait(400); ok(JSON.stringify((await p.state()).pose) === JSON.stringify(s1.pose), 'and nothing moves'); await p.tap('#p-help'); await p.look('help'); await p.tap('#p-go'); await p.evaluate(n => { for (let i = 0; i < n && !document.querySelector('#menu.on'); i += 60) game.run(60) }, keys.length / 4 + 900); ok(await p.evaluate(() => !!document.querySelector('#menu.on')), 'the test pair’s climb still ends at the top, and the level list opens')
  await p.tap('#close'); await p.tap('#you'); ok((await p.locator('#you').textContent()) === 'You: Otter', 'You still swaps climbers on one screen'); await p.tap('#level'); await wait(500); await p.tap('#p-leave'); await wait(300); ok((await p.state()).screen === 'start', 'Leave goes to Start')
  const far = await line(0, 0); await p.start(); far.mute = true; await p.evaluate(u => { const W = WebSocket; self.WebSocket = class extends W { constructor() { super(u) } } }, far.url.replace('http', 'ws')); await p.tap('#s-two'); ok(await p.until(() => document.querySelector('#room b').textContent === 'Can’t reach the room'), 'with no room server, Two phones says so plainly'); await p.look('far')
  for (const f of ['preview/seed.html', 'index.html']) { const q = await browser.newPage(); let e = ''; q.on('pageerror', x => { e = x.message }); await q.goto('file://' + new URL('../' + f, import.meta.url).pathname); await wait(2500); ok(!e, `${f} still opens without errors${e && ': ' + e}`); await q.close() }
}
ok(!errors.length, `no errors on the pages${errors.length ? ': ' + [...new Set(errors)].slice(0, 4).join(' | ') : ''}`); await browser.close(); process.exit(bad ? 1 : 0)
