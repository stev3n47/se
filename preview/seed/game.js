// ---- the game: the living diorama from the seed page, but you press the buttons
let cur = null, clock = 0, playing = true, last = 0, veil = 1, act = null, load = 0, stop = null
const NAME = ['Fox', 'Otter'], tell = $('#say'), big = $('#count'), store = k => { try { return localStorage.getItem(k) } catch { return null } }, keep = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const bound = () => { const b = cur; cam.x = b.W * T <= VW ? (b.W * T - VW) / 2 : clamp(cam.x, 0, b.W * T - VW); cam.y = b.H * T <= VH ? b.H * T - VH : clamp(cam.y, -20, b.H * T - VH) }
const aim = () => [(lead.x + tail.x) / 2 - VW / 2, (lead.y + tail.y) / 2 - VH * .56]
let sayT = 0; const say = (t, s = 2.6) => { tell.textContent = t; tell.classList.add('on'); sayT = s }

// ---- buttons. play/input.mjs turns fingers, keys and controllers into { x, jump, hold, pull } for each climber
let count = 0, quit = 0
const input = new Input($('#pad'), { count: () => { count ||= 3.2 }, giveUp: on => { quit = on ? quit || .001 : 0 }, pads: list => { if (list.length) say(`A controller plays ${list.map(i => NAME[i]).join(' and ')}`) }, noPads: () => {} })
const who = () => { $('#you').textContent = `You: ${NAME[input.me]}`; document.body.dataset.me = input.me }

// ---- a level. spot is the last campfire you lit, where you both come back
let level = null, campfire = null, done = 0, over = 0
function open_(lv, first) {
  level = lv; const land = lv.set.land ?? 'sea', path = n => n.includes('/') ? n : 'props/' + n
  const set = { look: 'day', ...lv.set, land, props: (lv.set.props ?? []).map(([n, ...r]) => [path(n), ...r]), hang: (lv.set.hang ?? []).map(([n, ...r]) => [path(n), ...r]) }
  const rows = lv.rows.slice(); while (rows.length < 44) rows.unshift('.'.repeat(rows[0].length)) // room for the sky above a short map, so every thread hangs from the top of the box
  cur = bake({ rows, set, shape: lv.shape, keys: new Float64Array() }); cur.run = { n: Infinity, keys: [], end: Infinity, live: () => input.sample() }; campfire = null; done = 0
  const [deep, mid, hot, ink, wood, dark] = cur.look.css, s = document.documentElement.style; for (const [k, v] of Object.entries({ deep, mid, hot, hotink: ink, wood, wooddark: dark })) s.setProperty('--' + k, v)
  motes = Array.from({ length: 34 }, (_, k) => ({ x: k * 97 % 900, y: k * 61 % 700, v: land === 'town' ? 6 : 10, r: land === 'wreck' ? 14 : land === 'town' ? 9 : -5, s: .5 + k % 5 * .2, p: .2 + k % 4 * .25, w: k % 5 ? 1 : 2, a: .25 + k % 4 * .15 }))
  writeTune(lv.name, land, 1); back(); [cam.x, cam.y] = aim(); bound(); $('#level').textContent = lv.name; if (!first) say(lv.name)
}
/** both alive again, at the last campfire or at the start */
function back(why) {
  const s = PX.begin(cur.G), held = S?.p.map(p => p.was) ?? [0, 0]; if (campfire) s.p.forEach((p, i) => { p.x = campfire.x + (i ? 14 : -14); if (cur.G.at(p.x - 8, campfire.y + 4) === 0 || cur.G.at(p.x + 8, campfire.y + 4) === 0 || cur.G.at(p.x, campfire.y - 20)) p.x = campfire.x; p.y = p.top = campfire.y - 1 })
  s.p.forEach((p, i) => { p.was = held[i] }) // a Jump still held down doesn't jump again by itself
  cur.run.start = s; cur.run.n = Infinity; rewind(); clock = WAIT; over = quit = 0; veil = .7; cam.free = 0; if (why) say(why)
}
function rules(dt) { // what the game adds to the physics: campfires, both dying, the water and the end
  for (const f of cur.fires) if (f.lit && !f.known) { f.known = 1; if (f !== campfire && clock > WAIT + .4 && campfire) say('Saved'); campfire = f }
  if (done) { done -= dt; if (done <= 0) { done = 0; menu(true) } return }
  if (S.wet) { drops(...wetAt(), 24); sfx('splash'); buzz(20); return back(campfire ? 'Back to the campfire' : 'Back to the start') }
  if (S.over && !over) over = 1.6; if (over && (over -= dt) <= 0) return back('That was too far for both of you')
  if (quit && (quit += dt) > 1.2) return back('Back to the campfire')
  const F = cur.G.F, up = S.p.filter(p => !p.dead); if (F && up.length && up.every(p => (p.on || p.hold) && Math.abs(p.x - F[0]) < 60 && Math.abs(p.y - F[1]) < 60)) { cur.run.n = tk; done = 3.4; say(up.length > 1 ? 'You made it' : 'You made it, both of you. Sort of', 3.4) }
}
const wetAt = () => { const p = S.p.find(p => !p.dead && (cur.G.water(p.x, p.y - 12) || p.y > cur.G.PH)) ?? S.p[0]; return [p.x, p.y - 20] }

// ---- time
function step(dt) {
  if (!cur || stop) return; input.poll(); now += dt; veil = Math.max(0, veil - dt * 2.6); head.x = calm ? 0 : Math.sin(now * .45) * 5; head.y = calm ? 0 : Math.sin(now * .31 + 1) * 2; const real = dt
  if (slow > 0) { slow -= dt; dt *= .15 } clock += dt; climb(); dress(0, dt); dress(1, dt); ropeStep(clamp(dt, .001, .034)); live2(dt); air(real); rules(real)
  if (sayT > 0 && (sayT -= real) <= 0) tell.classList.remove('on')
  if (count > 0) { const was = Math.ceil(count - .2); count -= real; const n = Math.ceil(count - .2), t = count <= 0 ? '' : n > 0 ? String(n) : 'Go'; if (big.textContent !== t) { big.textContent = t; big.classList.toggle('go', t === 'Go'); if (t) { sfx(t === 'Go' ? 'launch' : 'boop'); buzz(t === 'Go' ? 30 : 12) } } if (count <= 0) count = 0 }
  $('#quit').style.setProperty('--u', clamp(quit / 1.2, 0, 1))
  const [tx, ty] = aim(), k = 1 - Math.exp(-real * 5); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; bound()
}
function frame(dt) { step(dt); if (!cur) return; const t0 = performance.now(); draw(now); show(); load = load * .95 + (performance.now() - t0) * .05; if (load > 13 && good) good = 0 }
const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); requestAnimationFrame(loop) }

// ---- the menu: practice, two hand-made levels, or a world from any word. Seeded levels are built beside the page
const work = plan => { const r = LIB.seed.makeLevel(plan, D); return { rows: r.rows, set: r.set, shape: r.shape } }
let maker = null; const waits = new Map()
try { maker = new Worker(URL.createObjectURL(new Blob([`const LIB=(${library})(),D=${JSON.stringify(D)},work=${work};onmessage=e=>postMessage({k:e.data.k,lv:work(e.data.plan)})`], { type: 'text/javascript' }))); maker.onmessage = e => { waits.get(e.data.k)?.(e.data.lv); waits.delete(e.data.k) }; maker.onerror = () => { maker = null } } catch { maker = null }
const make = plan => new Promise(ok => { if (!maker) return setTimeout(() => ok(work(plan)), 30); const k = plan.seed; waits.set(k, ok); maker.postMessage({ k, plan }) })
function menu(on) { $('#menu').classList.toggle('on', on); stop = on; input.clear() }
const list = $('#list'), button = (label, sub, go) => { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.textContent = label; s.textContent = sub; b.append(s); b.onclick = go; return b }
const choose = lv => { menu(false); open_(lv); keep('climb-level', lv.id ?? '') }
function world_(word) { word = tidyWord(word); const own = MAPS.map((m, i) => button(m.name, ['Every move on one screen', 'Climb to the top', 'Cross the sea'][i], () => choose(m)))
  if (!word) return list.replaceChildren(...own); const w = makeWorld(word); keep('climb-word', word); $('#word').value = word
  list.replaceChildren(...w.levels.map(p => { const b = button(p.name, `${LANDNAME[p.land]}: ${SHAPE[p.shape]}`, async () => { b.disabled = true; b.lastChild.textContent = 'Building it'; const lv = await make(p); b.disabled = false; choose({ ...lv, name: p.name }) }); return b }), ...own) }
$('#form').addEventListener('submit', e => { e.preventDefault(); $('#word').blur(); world_($('#word').value) })
$('#level').addEventListener('click', () => menu(true)); $('#close').addEventListener('click', () => { menu(false); if (done === 0 && cur.run.n < Infinity) back() })
$('#you').addEventListener('pointerdown', e => { e.preventDefault(); input.swap(S.p[input.me].hold > 0); who(); body[input.me].v -= 9; sfx('boop') })
$('#ready').addEventListener('pointerdown', e => { e.preventDefault(); count ||= 3.2 })
$('#sound').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn); if (soundOn) openSound(); else AC?.suspend() })
for (const [n, f] of [['pointerdown', () => { quit ||= .001 }], ['pointerup', () => { quit = 0 }], ['pointerleave', () => { quit = 0 }], ['pointercancel', () => { quit = 0 }]]) $('#quit').addEventListener(n, f)
document.addEventListener('visibilitychange', () => { if (AC && soundOn) document.hidden ? AC.suspend() : AC.resume() })
cv.addEventListener('pointerup', e => { const r = cv.getBoundingClientRect(); touch((e.clientX - r.left) / zoom + cam.x, (e.clientY - r.top) / zoom + cam.y) })
// the touch buttons are pixel art, so they are scaled by whole screen pixels
function fitPads() { const d = Math.min(3, devicePixelRatio || 1), room = Math.min(innerWidth, 460), want = clamp((room - 44) / 4, 60, 104), k = Math.max(1, Math.floor(want * d / 60)) / d; document.documentElement.style.setProperty('--k', k) }
for (const el of document.querySelectorAll('[data-act]')) el.style.backgroundImage = `url(${PADS[el.dataset.act]})`
fitPads(); addEventListener('resize', fitPads); new ResizeObserver(() => { size(); if (cur) { bound(); draw(now); show() } }).observe($('#glass'))
ready.then(() => { size(); who(); world_(store('climb-word') ?? ''); open_(MAPS.find(m => m.id === store('climb-level')) ?? MAPS[0], true); $('#wait').remove(); requestAnimationFrame(loop) })
self.game = { S: () => S, cur: () => cur, input, open: i => open_(MAPS[i]), back, run: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt) }, time: n => { const t = performance.now(); for (let i = 0; i < n; i++) frame(1 / 60); return (performance.now() - t) / n }, pose: () => duo.map(m => [m.k, m.x, m.y]), cam } // for tests
