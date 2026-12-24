// ---- the game: the living diorama from the seed page, but you press the buttons
let cur = null, clock = 0, playing = true, last = 0, veil = 1, act = null, load = 0, stop = null
const NAME = ['Fox', 'Otter'], tell = $('#say'), big = $('#count'), store = k => { try { return localStorage.getItem(k) } catch { return null } }, keep = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const bound = () => { const b = cur; cam.x = b.W * T <= VW ? (b.W * T - VW) / 2 : clamp(cam.x, 0, b.W * T - VW); cam.y = b.H * T <= VH ? b.H * T - VH : clamp(cam.y, -20, b.H * T - VH) }
const aim = () => [(lead.x + tail.x) / 2 - VW / 2, (lead.y + tail.y) / 2 - VH * .56]
let sayT = 0; const say = (t, s = 2.6) => { tell.textContent = t; tell.classList.add('on'); sayT = s }

// ---- buttons. play/input.mjs turns fingers, keys and controllers into { x, jump, hold, pull } for each climber
let count = 0, quit = 0
const input = new Input($('#pad'), { count: () => countDown(), giveUp: on => { quit = on ? quit || .001 : 0 }, pads: list => { if (list.length) say(`A controller plays ${list.map(i => NAME[i]).join(' and ')}`) }, noPads: () => {} })
const who = () => { if (!two.on) { const y = $('#you'); y.textContent = `You: ${NAME[input.me]}`; y.removeAttribute('aria-label'); delete y.dataset.line } document.body.dataset.me = input.me }
const countDown = () => { if (two.on) two.send({ k: 'count' }); else if (!cur.scene) count ||= 3.2 }

// ---- a level. spot is the last campfire you lit, where you both come back
let level = null, campfire = null, done = 0, over = 0
const { survey, newTale, follow, ahead, afresh, onward, STUCK, END } = LIB2.match
function open_(lv, first) {
  level = lv; const land = lv.set.land ?? 'sea', path = n => n.includes('/') ? n : 'props/' + n
  const set = { look: 'day', ...lv.set, land, props: (lv.set.props ?? []).map(([n, ...r]) => [path(n), ...r]), hang: (lv.set.hang ?? []).map(([n, ...r]) => [path(n), ...r]) }
  const rows = lv.rows.slice(); while (rows.length < 44) rows.unshift('.'.repeat(rows[0].length)) // room for the sky above a short map, so every thread hangs from the top of the box
  cur = bake({ rows, set, shape: lv.shape, keys: new Float64Array() }); cur.run = { n: Infinity, keys: [], end: Infinity, live: () => input.sample() }; campfire = null; done = 0; noPicture()
  const N = newTale(); cur.tale = { W: survey(cur.G, set.route), N }; cur.run.tick = (W, s, q) => follow(N, W, s, q); cur.over = drawCalls; voice.fill(null); openCalls(false); offerT = 0 // online, the room keeps the tale
  const [deep, mid, hot, ink, wood, dark] = cur.look.css, s = document.documentElement.style; for (const [k, v] of Object.entries({ deep, mid, hot, hotink: ink, wood, wooddark: dark })) s.setProperty('--' + k, v)
  motes = Array.from({ length: 34 }, (_, k) => ({ x: k * 97 % 900, y: k * 61 % 700, v: land === 'town' ? 6 : 10, r: land === 'wreck' ? 14 : land === 'town' ? 9 : -5, s: .5 + k % 5 * .2, p: .2 + k % 4 * .25, w: k % 5 ? 1 : 2, a: .25 + k % 4 * .15 }))
  writeTune(lv.name, land, 1); back(); [cam.x, cam.y] = aim(); bound(); $('#level span').textContent = lv.name; if (!first) say(lv.name)
}
/** both alive again, at the last campfire or at the start */
function back(why) {
  const s = PX.begin(cur.G), held = S?.p.map(p => p.was) ?? [0, 0]; if (campfire) s.p.forEach((p, i) => { p.x = campfire.x + (i ? 14 : -14); if (cur.G.at(p.x - 8, campfire.y + 4) === 0 || cur.G.at(p.x + 8, campfire.y + 4) === 0 || cur.G.at(p.x, campfire.y - 20)) p.x = campfire.x; p.y = p.top = campfire.y - 1 })
  s.p.forEach((p, i) => { p.was = held[i] }) // a Jump still held down doesn't jump again by itself
  cur.run.start = s; cur.run.n = Infinity; rewind(); clock = WAIT; over = quit = 0; veil = .7; cam.free = 0; afresh(cur.tale.N); if (why) say(why)
}
function rules(dt) { // what the game adds to the physics: campfires, both dying, the water and the end
  for (const f of cur.fires) if (f.lit && !f.known) { f.known = 1; if (f !== campfire && clock > WAIT + .4 && campfire) say('Saved'); campfire = f; onward(cur.tale.N) }
  if (done) { done -= dt; if (done < 1.8) pullBack(); if (done <= 0) { done = 0; goSummit(level, cur.tale.N) } return }
  if (S.wet) { drops(...wetAt(), 24); sfx('splash'); buzz(20); return back(campfire ? 'Back to the campfire' : 'Back to the start') }
  if (S.over && !over) over = 1.6; if (over && (over -= dt) <= 0) return back('That was too far for both of you')
  if (quit && (quit += dt) > 1.2) return back('Back to the campfire')
  const F = cur.G.F, up = S.p.filter(p => !p.dead); if (F && up.length && up.every(p => (p.on || p.hold) && Math.abs(p.x - F[0]) < 60 && Math.abs(p.y - F[1]) < 60)) { cur.run.n = tk; done = 3.4; say(up.length > 1 ? 'You made it' : 'You made it, both of you. Sort of', 3.4) }
}
const wetAt = () => { const p = S.p.find(p => !p.dead && (cur.G.water(p.x, p.y - 12) || p.y > cur.G.PH)) ?? S.p[0]; return [p.x, p.y - 20] }

// ---- time
function step(dt) {
  if (!cur || stop) return; input.poll(); now += dt; veil = Math.max(0, veil - dt * 2.6); head.x = calm ? 0 : Math.sin(now * .45) * 5; head.y = calm ? 0 : Math.sin(now * .31 + 1) * 2; const real = dt
  if (slow > 0) { slow -= dt; dt *= .15 } if (two.on) clock = two.clock(real); else clock += dt
  climb(); const body = two.on && !two.link.live ? 0 : dt; if (two.turn) two.again(); dress(0, body); dress(1, body); wave(real); ropeStep(clamp(body, .001, .034)); live2(dt); air(real); if (cur.scene) cur.scene.after(real); else if (two.on) two.rules(real); else rules(real)
  offer(real); padCalls(); if (callT > 0 && (callT -= real) <= 0) openCalls(false)
  if (sayT > 0 && (sayT -= real) <= 0) tell.classList.remove('on')
  if (two.on) count = two.left(); if (count > 0 || big.textContent) { count -= real; const n = Math.ceil(count - .2), t = count <= 0 ? '' : n > 0 ? String(Math.min(3, n)) : 'Go'; if (big.textContent !== t) { big.textContent = t; big.classList.toggle('go', t === 'Go'); if (t) { sfx(t === 'Go' ? 'launch' : 'boop'); buzz(t === 'Go' ? 30 : 12) } } if (count <= 0) count = 0 }
  $('#quit').style.setProperty('--u', clamp(quit / 1.2, 0, 1))
  const [tx, ty] = cur.scene ? sceneAt() : aim(), k = cur.scene ? 1 : 1 - Math.exp(-real * 5); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; bound()
}
function frame(dt) { step(dt); if (!cur) return; const t0 = performance.now(); if (act) { act.t += dt; const p = act.pic, u = clamp(act.t / 1.3, 0, 1), k = u * u * (3 - 2 * u), w = VW * (p.w / VW) ** k, h = VH * (p.h / VH) ** k, e = clamp((w - VW) / (p.w - VW || 1), 0, 1); const soft = act.t < .2; if (soft) { draw(now); show(); screen2.globalAlpha = act.t / .2 } show(p.c, mix(cam.x, p.x, e) - p.x, mix(cam.y, p.y, clamp((h - VH) / (p.h - VH || 1), 0, 1)) - p.y, w, h, true); screen2.globalAlpha = 1; return } draw(now); show(); load = load * .95 + (performance.now() - t0) * .05; if (load > 13 && good) good = 0 }
/** the camera pulls back at the end, so you see how far you came. An iPhone can't draw a picture of more than about 16 million pixels */
function pullBack() { if (!act && !calm && Math.min(VW / (cur.W * T), VH / (cur.H * T)) < 1) act = { t: 0, pic: model(13e6) } }
function noPicture() { if (act?.pic) act.pic.c.width = 0; act = null }
const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); requestAnimationFrame(loop) }

// ---- the menu: practice, two hand-made levels, or a world from any word. Seeded levels are built beside the page
const work = plan => { const r = LIB.seed.makeLevel(plan, D); return { rows: r.rows, set: r.set, shape: r.shape } }
let maker = null; const waits = new Map()
try { maker = new Worker(URL.createObjectURL(new Blob([`const LIB=(${library})(),D=${JSON.stringify(D)},work=${work};onmessage=e=>postMessage({k:e.data.k,lv:work(e.data.plan)})`], { type: 'text/javascript' }))); maker.onmessage = e => { waits.get(e.data.k)?.(e.data.lv); waits.delete(e.data.k) }; maker.onerror = () => { maker = null } } catch { maker = null }
const make = plan => new Promise(ok => { if (!maker) return setTimeout(() => ok(work(plan)), 30); const k = plan.seed; waits.set(k, ok); maker.postMessage({ k, plan }) })
function menu(on) { $('#menu').classList.toggle('on', on); stop = on && !two.on; input.clear(); if (on) fitWide() }
const list = $('#list'), button = (label, sub, go, skin = 'left') => { const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'); b.type = 'button'; b.className = 'wide'; b.dataset.skin = skin; t.textContent = label; s.textContent = sub; t.append(s); b.append(t); b.onclick = go; return b }
const choose = lv => { menu(false); if (two.code) return two.open(lv); open_(lv); screen('climb') }
function world_(word) { word = tidyWord(word); const own = MAPS.map((m, i) => button(m.name, ['Every move on one screen', 'Climb to the top', 'Cross the sea'][i], () => choose(m)))
  if (!word) { list.replaceChildren(...own); return fitWide() } const w = makeWorld(word); keep('climb-word', word); $('#word').value = word
  list.replaceChildren(...w.levels.map(p => { const b = button(p.name, `${LANDNAME[p.land]}: ${SHAPE[p.shape]}`, async () => { b.disabled = true; const s = b.querySelector('small'), old = s.textContent; s.textContent = 'Building it'; const lv = await make(p); b.disabled = false; s.textContent = old; if ($('#menu').classList.contains('on')) choose({ ...lv, name: p.name }) }, 'pull'); return b }), ...own); fitWide() }
$('#form').addEventListener('submit', e => { e.preventDefault(); $('#word').blur(); world_($('#word').value) })
$('#level').addEventListener('click', () => { if (cur.scene) goStart(); else pause() }); $('#close').addEventListener('click', () => { menu(false); if (!cur.scene && !two.on && done === 0 && cur.run.n < Infinity) back() })
$('#you').addEventListener('pointerdown', e => { e.preventDefault(); if (two.on) return; input.swap(S.p[input.me].hold > 0); who(); body[input.me].v -= 9; sfx('boop') })
$('#sound').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn); if (soundOn) openSound(); else AC?.suspend() })
for (const [n, f] of [['pointerdown', () => { quit ||= .001 }], ['pointerup', () => { quit = 0 }], ['pointerleave', () => { quit = 0 }], ['pointercancel', () => { quit = 0 }]]) $('#quit').addEventListener(n, f)
document.addEventListener('visibilitychange', () => { if (AC && soundOn) document.hidden ? AC.suspend() : AC.resume() })
cv.addEventListener('pointerup', e => { const r = cv.getBoundingClientRect(); touch((e.clientX - r.left) / zoom + cam.x, (e.clientY - r.top) / zoom + cam.y) })
// ---- buttons with words: the same drawn buttons as under the glass, made wider. Both ends stay as they are and one plain column is stretched between them
const SKIN = {}, skins = Promise.all(['left', 'pull', 'hold', 'jump', 'pause'].map(k => new Promise(ok => { const i = SKIN[k] = new Image(); i.onload = i.onerror = ok; i.src = PADS[k] })))
const fonts = Promise.race([document.fonts?.load('800 24px Gabarito').catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]), made = {}
function wide(skin, n) { // two frames next to each other: up, and pressed
  if (made[skin + n]) return made[skin + n]; const c = mk(n * 2, 58), x = c.getContext('2d'), i = SKIN[skin]; x.imageSmoothingEnabled = false
  for (const f of [0, 1]) { x.drawImage(i, f * 60 + 14, 0, 1, 58, f * n + 14, 0, n - 28, 58); x.drawImage(i, f * 60, 0, 14, 58, f * n, 0, 14, 58); x.drawImage(i, f * 60 + 46, 0, 14, 58, f * n + n - 14, 0, 14, 58) } return made[skin + n] = `url(${c.toDataURL()})`
}
function fitWide() { for (const b of document.querySelectorAll('.wide')) { b.style.width = ''; const k = parseFloat(getComputedStyle(b).getPropertyValue('--kw')) || 1; const n = Math.floor(b.getBoundingClientRect().width / k + .01); if (n < 40 || !SKIN[b.dataset.skin]?.width) continue; b.style.width = n * k + 'px'; b.style.setProperty('--w', n * k + 'px'); b.style.backgroundImage = wide(b.dataset.skin, n) } }
const icon = skin => { const c = mk(26, 26); c.getContext('2d').drawImage(SKIN[skin], 17, 13, 26, 26, 0, 0, 26, 26); const x = c.getContext('2d'), d = x.getImageData(0, 0, 26, 26); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] < 235 || d.data[i + 2] < 200) d.data[i + 3] = 0; x.putImageData(d, 0, 0); return `url(${c.toDataURL()})` } // just the light part of a drawn button
const label = (b, text, sub = '', skin) => { const s = b.querySelector('span'), m = document.createElement('small'); s.textContent = text; if (sub) { m.textContent = sub; s.append(m) } if (skin) b.dataset.skin = skin }
for (const e of ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave']) addEventListener(e, v => { const b = v.target.closest?.('.wide'); if (b && !b.disabled) { b.classList.toggle('down', e === 'pointerdown'); if (e === 'pointerdown') { sfx('boop'); buzz(8) } } }, true)

// ---- boards that hang in the box: planks from the lift (assets/props/lift_48.png), with the words burned in
function board(text, px, w = 0) {
  const t = mk(300, 40), q = t.getContext('2d', { willReadFrequently: true }); q.font = `800 ${px}px Gabarito,system-ui,sans-serif`; let pen = 4; for (const c of text) { q.fillText(c, pen, 32); pen += Math.round(q.measureText(c).width) + 1 } const d = q.getImageData(0, 0, 300, 40).data, on = (x, y) => d[(y * 300 + x) * 4 + 3] > 120
  let l = 300, r = 0, top = 40, low = 0; for (let y = 0; y < 40; y++) for (let x = 0; x < 300; x++) if (on(x, y)) { l = Math.min(l, x); r = Math.max(r, x); top = Math.min(top, y); low = Math.max(low, y) }
  const knots = !w, more = Math.max(0, low - top + 7 - 12), h = 24 + more; w ||= r - l + 1 + 30; const a = mk(w, h), x = a.getContext('2d'), img = IMG.board, col = (sx, sw, dx) => { x.drawImage(img, 5 + sx, 8, sw, 7, dx, 0, sw, 7); for (let y = 0; y < more; y += 2) x.drawImage(img, 5 + sx, 14, sw, Math.min(2, more - y), dx, 7 + y, sw, Math.min(2, more - y)); x.drawImage(img, 5 + sx, 15, sw, 17, dx, 7 + more, sw, 17) }
  if (knots) { let at = 10; while (at < w - 11) { const n = Math.min(53, w - 11 - at); col(10, n, at); at += n } col(0, 10, 0); col(63, 11, w - 11) } else { for (let at = 1; at < w - 1; at += 53) col(10, Math.min(53, w - 1 - at), at); col(0, 1, 0); col(73, 1, w - 1) }
  const ox = Math.round((w - (r - l + 1)) / 2) - l, oy = Math.round(3 + (12 + more - (low - top + 1)) / 2) - top; for (const [dy, c] of [[1, '#f6dca4'], [0, '#3a1c22']]) { x.fillStyle = c; for (let y = top; y <= low; y++) for (let k = l; k <= r; k++) if (on(k, y)) x.fillRect(k + ox, y + oy + dy, 1, 1) }
  return a
}
/** hang boards in the scene. at(): where the top middle of each goes, in the glass. They come down on their threads, swing in the wind, and you can poke them */
function hang(list) {
  list.forEach(({ text, px, w, at }, i) => { const pic = board(text, px, w), W = pic.width * 2, H = pic.height * 2, o = { n: 'board', text, x: 0, y: 0, f: 0, a: 0, v: 0, bend: -1, soft: .3, hop: 0, hv: 0, wide: W / 2 - 20, t: calm ? 9 : -.12 - i * .06, H }
    o.paint = o => { const [X, Y, from = 0] = at(); o.t += Math.min(.05, now - (o.was ?? now)); o.was = now; const u = Math.max(0, o.t), y = Math.round(Y - (Y + H + 10) * Math.exp(-6 * u) * Math.cos(8 * u) + o.hop), x = Math.round(X - W / 2 + o.a * .8), e = w ? 14 : 12; o.x = X + cam.x; o.y = Y + cam.y - 22 + H / 2
      g.fillStyle = 'rgba(255,255,255,.5)'; for (const q of [e, W - e]) { const n = Math.max(1, y - from), top = X - W / 2 + q; for (let k = 0; k < n; k += 6) g.fillRect(Math.round(mix(top, x + q, k / n)), from + k, 1, Math.min(6, n - k)) } g.drawImage(pic, x, y, W, H) }
    cur.things.push(o) })
}

// ---- the two scenes behind the Start and Room screens. They are small levels, drawn and run by the same code as the real ones
const row = (n, s) => Array.from({ length: n }, () => s), P30 = '.'.repeat(30)
const SCENE = {
  start: { name: 'Sea stack climb', shape: 'crossing', set: { land: 'sea', look: 'day', props: [['crate', 9, 8], ['sea_pinks', 11, 8, 3], ['grass_a', 7, 8, 2], ['gull_peck_L', 22, 6, 2], ['grass_b', 20, 6, 4]] }, rows: [...row(6, P30), '............BA................', '##############................', '##############.......C........', '##########.###......##########', '.#######............##########', '..######............##########', '..#####..............#########', '..#####..............#########', '.#######............##########'] },
  room: { name: 'Room', shape: 'camp', set: { land: 'sea', look: 'dusk', hung: [[8, 10, 12], [20, 22, 11]], props: [['crate', 21, 5], ['barrel', 9, 5], ['rope_coil', 19, 4], ['grass_a', 11, 4, 2], ['sea_pinks', 22, 5, 5], ['grass_b', 8, 5, 1]] }, rows: [...row(4, P30), '........###...................', '....................###.......', ...row(4, P30), P30, '##########...A.C.B..##########', ...row(4, '#'.repeat(30))] },
  summit: { name: 'Summit', shape: 'camp', set: { land: 'sea', look: 'dawn', props: [['lighthouse', 17, 36], ['crate', 20, 35], ['rope_coil', 14, 36], ['sea_pinks', 19, 36, 3], ['grass_b', 8, 36, 1], ['gull_peck_R', 7, 35, 2]] }, rows: [...row(21, P30), '.........C.A.B................', ...row(1, '........############..........'), '.......##############.........', ...row(5, '.......###############........'), ...row(29, '......################........')] }
}
function setScene(k, after, live) { open_({ ...SCENE[k], id: '' }, true); cur.scene = { k, after }; cur.run.live = live; [cam.x, cam.y] = sceneAt(); bound(); veil = calm ? 0 : 1; tell.classList.remove('on') }
const short = () => VH < 400, sceneAt = () => cur.scene.k === 'summit' ? [(short() ? 12.5 : VW < 350 ? 13.2 : 14) * T - VW / 2, cur.Y(36) - VH + (VH < 480 ? 46 : clamp(VH * .2, 44, 120))] : [(cur.W * T - VW) / 2, cur.H * T - VH - (cur.scene.k === 'start' ? clamp((440 - VH) / 2, 0, 54) : clamp(430 - VH, 0, 66))] // on a short screen, show less of the sea or the rock
const placeWords = () => { $('#room').style.top = (cur?.scene?.k === 'summit' ? wordsAt : 141) * zoom + 'px' }
const screen = k => { document.body.dataset.screen = k; openCalls(false); if (k === 'room') $('#level span').textContent = 'Leave'; $('#level').style.setProperty('--icon', icon(k === 'room' ? 'left' : 'pause')); if (k !== 'climb') { input.clear(); count = 0; big.textContent = '' } held(); placeWords(); fitWide() }
function goStart() {
  two.leave(); menu(false); const pump = () => { const p = S?.p[1], x = p ? p.x - 15.4 * T : 0; return [STAY, { ...REST, x: p && !p.on && Math.abs(p.vx) < 150 && Math.abs(x) < 40 ? Math.sign(p.vx) : 0 }] }
  setScene('start', () => {}, pump); const s = PX.begin(cur.G); for (let i = 0; i < 260; i++) { const p = s.p[1]; PX.tick(cur.G, s, [i < 4 ? REST : STAY, { ...REST, x: p.on ? 1 : Math.abs(p.vx) < 110 ? Math.sign(p.vx) : 0 }]) } cur.run.start = s; rewind(); clock = WAIT; cur.lines.length = 0
  for (const f of cur.fires) f.lit = f.size = 1; screen('start'); const y = () => clamp(VH * .12, 54, 84), far = -400; hang([{ text: 'SEA STACK', px: 23, at: () => [VW / 2, short() ? far : y()] }, { text: 'CLIMB', px: 23, at: () => [VW / 2, short() ? far : y() + 80, y() + 60] }, { text: 'SEA STACK CLIMB', px: 15, at: () => [VW / 2, short() ? 48 : far] }])
}
function goRoom() { // a camp fire, and a place on each side of it
  menu(false); setScene('room', camp, () => [REST, REST]); for (const f of cur.fires) f.lit = f.size = 1; cur.lines.push({ x0: 10 * T + 4, y0: cur.Y(11) + 2, x1: 20 * T + 12, y1: cur.Y(10) + 2, sag: 30, a: 0, v: 0, k: 1 }); two.party = 0; two.seatsWere = null
  if (two.code) [...two.code].forEach((c, i) => hang([{ text: c, px: 27, w: 28, at: () => [VW / 2 + (i - 2) * 61, 58 + (i % 2) * 5] }])); screen('room'); two.show()
}
function camp(dt) { // sit down by the fire. Whoever isn't here yet isn't drawn
  const here = cur.scene.k === 'room' ? two.here : [true, true]; two.party = Math.max(0, two.party - dt); duo.forEach((m, i) => { const p = S.p[i]; if (!here[i]) { m.f = ''; m.calm = 0; return } m.calm = p.on ? (m.calm ?? 0) + dt : 0; if (two.party > 0 && p.on) m.f = `cheer_${i ? 'L' : 'R'}_${(m.calm * 15 | 0) % 10}`; else if (m.calm > .7) m.f = `sit_${i ? 'L' : 'R'}_${((m.calm + i * .4) * 5 | 0) % SITS}` })
  if (!(here[0] && here[1])) for (const r of ROPE) r.x = r.px = r.y = r.py = -9999; else if (ROPE[1].x < -999) ropeReset()
}
const SITS = Object.keys(ANIM.at).filter(k => k.startsWith('sit_R_')).length
function dropIn(i) { const p = S.p[i], A = i ? cur.G.B : cur.G.A; Object.assign(p, { x: A[0], y: A[1] - 84, top: A[1] - 84, vy: 0, on: 0 }); was = mark(); Object.assign(duo[i], { x: p.x, y: p.y, calm: 0 }); two.party = 1.7; shine(p.x, p.y - 20, 12, ['#fff6dc', '#ffd870', '#ffffff']); sfx('cheer') }

/** the top: a lighthouse, both of you by the fire, and what the climb was like. No scores: just how often you fell, and how often you saved each other */
let wordsAt = 141
function goSummit(lv, { falls, saves }) {
  const body = S.p.findIndex(p => p.dead); menu(false); sheet(false); setScene('summit', dt => { camp(dt); lamp.size = calm ? 1 : .8 + .35 * Math.sin(now * 1.6) }, () => [REST, REST]); level = lv; const lamp = { size: 1 }; two.party = 3
  for (const f of cur.fires) f.lit = f.size = f.known = 1; const L = cur.things.find(o => o.n.endsWith('lighthouse')); cur.lights.push([L.x, L.y - 108, 150, GOLD, 1, lamp]); cur.lines.push({ x0: 6 * T, y0: L.y - 128, x1: L.x - 18, y1: L.y - 104, sag: 24, a: 0, v: 0, k: 1 })
  // on a short screen the boards hang beside the lighthouse and say it all
  const small = short(), thin = VW < 350, name = lv.name.toUpperCase(), n = (k, one, many) => k ? `${k} ${k > 1 ? many : one}` : `NO ${many}`, w = thin || small ? 70 : 82, mid = () => small ? Math.max(2 * w + 12, VW / 2 - 75) : VW / 2, y = small ? thin ? 42 : 30 : VH < 480 ? 46 : 56; let px = small ? 13 : thin ? 17 : 21; while (px > 9 && board(name, px).width * 2 > Math.min(VW - 20, small ? 336 : 999)) px--; const y2 = y + board(name, px).height * 2 + (small ? 4 : 10)
  hang([{ text: name, px, at: () => [mid(), y] }, { text: n(falls, 'FALL', 'FALLS'), px: thin ? 9 : 11, w, at: () => [mid() - w - 4, y2, y + 30] }, { text: n(saves, 'RESCUE', 'RESCUES'), px: thin ? 9 : 11, w, at: () => [mid() + w + 4, y2 + (small ? 0 : 5), y + 30] }]); wordsAt = small ? 9999 : y2 + 64
  $('#room h1').textContent = lv.name; $('#room b').textContent = 'You made it'; $('#room small').textContent = body >= 0 ? `${NAME[1 - body]} dragged ${NAME[body]} the whole way.` : !falls ? 'And nobody fell. Not once.' : saves ? 'Nobody was left behind.' : 'All that way on one rope.'; if (VH < 420) $('#room small').textContent = ''
  const does = (q, t, skin, go) => { const el = $(q); el.disabled = false; label(el, t, '', skin); el.onclick = go }, far = () => two.code && two.ws?.readyState !== 1 // the line dropped: the Room says so
  does('#r-main', 'Another climb', 'pull', () => far() ? goRoom() : menu(true)); does('#r-a', 'Climb it again', 'left', () => far() ? goRoom() : choose(lv)); does('#r-b', two.code ? 'Back to the fire' : 'Start', 'left', () => two.code ? goRoom() : goStart())
  screen('summit'); if (!calm) for (const x of [-1, 1]) for (let i = 0; i < 26; i++) bit(11 * T + x * rnd(20, 120), cur.Y(36) - rnd(60, 190), rnd(-30, 30), rnd(-60, 20), rnd(1.4, 2.8), ['#e2525a', '#fff6dc', '#36a08e', '#ffd870'][i % 4], 3, 60, 'leaf'); sfx('cheer')
}

// ---- quick signals, for when you can't hear each other: a word on a small board over your climber
const CALLS = [['I’ll anchor', [0, 7]], ['You anchor', [7, 0]], ['Sorry', [4, 0]], ['Woohoo', []]], CALL = 2.4, voice = [null, null], reach = { id: null, by: null, t: 0 }
let callT = 0
function shout(i, s) { voice[i] = { s, t: 0, pic: board(CALLS[s][0], 15) }; CALLS[s][1].forEach((k, n) => pluck(k + 12, n * .11, .14)); duo[i].v -= 6; if (s === 3) { sfx('cheer'); shine(duo[i].x, duo[i].y - 50, 12, ['#ffd870', '#f07ca0', '#7df0c0', '#ffffff']) } if (two.on && i !== two.me) buzz([20, 50, 20]) }
function call(s, i = input.me) { openCalls(false); if (cur.scene || stop || two.on && two.stopped) return; if (two.on) { i = two.me; two.send({ k: 'say', s }) } shout(i, s) }
function wave(dt) { voice.forEach((v, i) => { if (!v) return; if ((v.t += dt) > CALL) { voice[i] = null; return } const m = duo[i], p = S.p[i]; if (!p.on || p.hold || p.dead || m.k !== 'idle') return; m.f = v.s === 3 ? `cheer_${m.d}_${(v.t * 15 | 0) % 10}` : `signal_${m.d}_${(v.t * 12 | 0) % 8}` }) }
function drawCalls() { // the boards stay on the glass, and never cover each other
  const at = duo.map((m, i) => { const v = voice[i]; if (!v) return null; const w = v.pic.width, h = v.pic.height, e = calm ? 1 : 1 - Math.min(1, v.t / .16); return { v, w, h, x: clamp(m.x + m.ox - cam.x - w / 2, 6, VW - w - 6), y: Math.max(58, m.y + m.oy - cam.y - 62 - h) + (calm ? 0 : e * e * 8), a: clamp(v.t / .1, 0, 1) * clamp((CALL - v.t) / .14, 0, 1) } }), [a, b] = at
  if (a && b && Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - b.y) < a.h + 4) { const [up, low] = a.y <= b.y ? [a, b] : [b, a]; up.y = low.y - up.h - 4; if (up.y < 58) { up.y = 58; low.y = 62 + up.h } }
  for (const q of at) if (q) { g.globalAlpha = q.a; g.drawImage(q.v.pic, Math.round(q.x), Math.round(q.y)) } g.globalAlpha = 1
}
function openCalls(on) { $('#calls').classList.toggle('on', on); $('#calls').inert = !on; $('#signal').classList.toggle('down', on); $('#signal').setAttribute('aria-expanded', on); callT = on ? 5 : 0; if (!on) for (const b of $('#calls').children) b.classList.remove('down') }
// tap the button and choose, or press it, slide to a word and let go. Holding 3, 2, 1 opens them too, so your left thumb can reach them while the right one holds on. No clicks here: phones don't send them for a second finger
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#calls .wide')
$('#signal').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if ($('#calls').classList.contains('on')) return openCalls(false); openCalls(true); sfx('boop'); buzz(8); Object.assign(reach, { id: e.pointerId, by: 'signal' }) })
$('#ready').addEventListener('pointerdown', e => { e.preventDefault(); Object.assign(reach, { id: e.pointerId, by: 'ready' }); clearTimeout(reach.t); reach.t = setTimeout(() => { if (reach.by !== 'ready') return; reach.by = 'signal'; openCalls(true); buzz(8) }, 350) })
$('#calls').addEventListener('pointerdown', e => { e.preventDefault(); Object.assign(reach, { id: e.pointerId, by: 'signal' }); callT = 5 })
addEventListener('pointermove', e => { if (e.pointerId !== reach.id || reach.by !== 'signal') return; const b = under(e); for (const q of $('#calls').children) q.classList.toggle('down', q === b) })
addEventListener('pointerup', e => { if (e.pointerId !== reach.id) return; const { by } = reach; reach.id = reach.by = null; clearTimeout(reach.t); if (by === 'ready') return countDown(); const b = under(e); if (b && $('#calls').classList.contains('on')) call([...$('#calls').children].indexOf(b)) })
addEventListener('pointercancel', e => { if (e.pointerId === reach.id) { reach.id = reach.by = null; clearTimeout(reach.t) } })
addEventListener('keydown', e => { const s = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (s >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^INPUT$/.test(document.activeElement?.tagName ?? '')) call(s) })
for (const b of $('#calls').children) b.addEventListener('click', e => { if (!e.detail) call([...$('#calls').children].indexOf(b)) }) // from a keyboard or a screen reader
const padWas = {}; function padCalls() { if (cur.scene || !input.pads.size) return; for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { const i = input.pads.get('pad' + p.index)?.i, down = [12, 13, 10, 2].map(k => !!p.buttons[k]?.pressed); if (i !== undefined) down.forEach((d, s) => { if (d && !padWas[p.index]?.[s]) call(s, i) }); padWas[p.index] = down } } // on a controller: up, down, press the left stick, X

// ---- stuck? After a few falls or a few minutes on one stretch, a quiet way past it. Online it takes both of you
let offerT = 0, offerIs = '', stuckWas = 0
const taleNow = () => two.on ? two.link.M : { ...cur.tale, lit: cur.G.fires.map(f => fireAt(f)?.lit) }, fireAt = ([x, y]) => cur.fires.find(f => Math.abs(f.x - x) < 4 && Math.abs(f.y - y) < 4)
function canSkip() { if (!cur || cur.scene || done || two.on && two.V?.done) return -1; const M = taleNow(); return M.N.stuck >= STUCK ? ahead(M) : -1 }
function skipWords(f) { const F = cur.G.F, q = cur.G.fires[f], end = F && q[0] === F[0] && q[1] === F[1], where = end ? 'to the end' : 'to the next campfire', o = NAME[1 - two.me], mine = two.on && two.asks[two.me], theirs = two.on && two.asks[1 - two.me]; return mine ? [`Asked ${o}`, 'You both have to want it', 'left'] : theirs ? [`${o} wants to skip`, `Press to go ${where}`, 'hold'] : ['Skip ahead', where, 'left'] }
function offer(dt) {
  const f = canSkip(), N = cur.scene ? null : taleNow().N; if (N) { if (N.stuck > stuckWas && f >= 0) offerT = 9; stuckWas = N.stuck } offerT = f < 0 ? 0 : Math.max(0, offerT - dt)
  const on = offerT > 0 && !paused && !callT && !(two.on && two.stopped), w = f >= 0 ? skipWords(f) : null, is = w ? w.join() : ''; if (is !== offerIs) { offerIs = is; if (w) for (const b of [$('#offer'), $('#p-skip')]) label(b, ...w); $('#p-skip').hidden = !w; fitWide() }
  if ($('#offer').classList.contains('on') !== on) { $('#offer').classList.toggle('on', on); $('#offer').inert = !on }
}
function skipOn() { const f = canSkip(); if (f < 0) return; if (two.on) { if (!two.asks[two.me]) two.send({ k: 'skip' }); return } campfire = fireAt(cur.G.fires[f]); campfire.lit = campfire.known = 1; onward(cur.tale.N); stuckWas = 0; stop = false; sheet(false); back('Skipped ahead') }
$('#offer').addEventListener('pointerup', e => { if ($('#offer').contains(document.elementFromPoint(e.clientX, e.clientY))) skipOn() }); $('#offer').addEventListener('click', e => { if (!e.detail) skipOn() })

// ---- Pause: a sheet that slides up from the bottom, and leaves the same way
let paused = false
{ const w = 2 * Math.PI / .3, o = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * .42; o.push((1 - (1 + w * t) * Math.exp(-w * t)).toFixed(3)) } o[24] = 1; document.documentElement.style.setProperty('--spring', `linear(${o})`) } // damping 1, response .3
function sheet(on, title) { paused = on; $('#sheet').classList.toggle('on', on); $('#sheet').inert = !on; openCalls(false); if (!on) return; $('#help2').hidden = true; $('#sheet h2').textContent = title; label($('#p-fire'), (two.on ? two.V.fire >= 0 : campfire) ? 'Back to the campfire' : 'Back to the start'); fitWide(); $('#sheet').focus({ preventScroll: true }) }
function pause() { if (cur.scene || paused) return; if (two.on) two.send({ k: 'pause' }); else stop = true; input.clear(); sheet(true, level.name) }
function resume() { if (!paused) return; if (two.on) return two.send({ k: 'resume' }); stop = false; sheet(false) } // online, the sheet leaves when the room says go
$('#p-go').onclick = resume; $('#p-fire').onclick = () => { if (two.on) two.send({ k: 'give' }); else { stop = false; back(campfire ? 'Back to the campfire' : 'Back to the start') } resume() }
$('#p-skip').onclick = skipOn; $('#p-other').onclick = () => { sheet(false); menu(true) }; $('#p-leave').onclick = () => { sheet(false); stop = false; goStart() }; $('#p-help').onclick = () => { $('#help2').hidden = !$('#help2').hidden }
addEventListener('keydown', e => { if (e.code === 'Escape' && !cur?.scene && !$('#menu').classList.contains('on')) paused ? resume() : pause() })
/** a quiet notice over the glass while the game stands still */
function held(text, sub = '') { $('#held').classList.toggle('on', !!text); if (text) { $('#held b').textContent = text; $('#held small').textContent = sub } }
$('#s-same').onclick = () => menu(true); $('#s-two').onclick = () => two.enter(store('climb-room') ?? '')

// ---- two phones. online/link.mjs keeps this phone a little ahead of the room. This part connects them and shows what the room says
const { Link } = LIB2.link, { isCode, CODE, toBits } = LIB2.match
const ME = (() => { let t = store('climb-me'); if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''); keep('climb-me', t) } return t })()
const two = {
  code: '', ws: null, link: new Link(m => two.send(m)), me: 0, on: false, here: [false, false], away: '', n: -1, ms: 60, theirMs: 0, V: null, turn: null, lag: 0, fire: -1, goAt: 0, goT: 0, tries: 0, joined: false, stopped: '', saved: false, name: '', party: 0, asks: [false, false],
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)) },

  // ---- getting into a room, and staying in it
  enter(code) { // no code: make a new room
    this.leave(); this.typed = !!code && code !== store('climb-room'); const make = !code; this.code = code || Array.from(crypto.getRandomValues(new Uint8Array(5)), v => CODE[v % 20]).join(''); if (code) history.replaceState(null, '', '#' + code); goRoom(); this.connect(make)
  },
  connect(make) {
    clearTimeout(this.timer); this.drop(); if (document.hidden && this.joined) return; this.wait = performance.now(); // a locked phone comes back when you look at it again
    let ws; try { ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/room/${this.code}`) } catch { return this.fail('far') }
    ws.onopen = () => this.send({ k: 'hi', who: ME, make }); ws.onclose = () => { if (ws === this.ws) this.lost() }
    ws.onmessage = e => { if (ws !== this.ws) return; this.wait = 0; const m = JSON.parse(e.data); if (this.does[m.k]) this.does[m.k].call(this, m) }
  },
  drop() { const w = this.ws; this.ws = null; try { w?.close() } catch {} },
  lost() { this.drop(); this.wait = 0; this.link.live = false; if (!this.joined) return this.fail('far'); this.stopped = 'lost'; this.show(); this.timer = setTimeout(() => this.connect(), [200, 600, 1500, 3000][Math.min(3, this.tries++)]) },
  fail(why) { this.drop(); clearTimeout(this.timer); this.stopped = why; if (this.on) { this.on = false; sheet(false); goRoom() } this.show() },
  leave() { clearTimeout(this.timer); this.drop(); this.link.live = false; Object.assign(this, { code: '', on: false, here: [false, false], n: -1, joined: false, stopped: '', saved: false, turn: null, tries: 0, goAt: 0, goT: 0, asks: [false, false] }); if (location.hash) history.replaceState(null, '', location.pathname + location.search); held() },
  ping() { this.send({ k: 'ping', x: performance.now(), ms: Math.round(this.ms) }); this.wait ||= performance.now() },
  open(lv) { const { id, name, rows, set, shape } = lv; this.send({ k: 'open', level: { id, name, rows, set, shape } }); say('Getting it ready') },

  // ---- what the room says
  does: {
    room(m) {
      const first = !this.joined; Object.assign(this, { me: m.me, joined: true, tries: 0, stopped: '' }); this.link.me = input.me = m.me; who(); keep('climb-room', this.code); history.replaceState(null, '', '#' + this.code); this.seats(m)
      for (const t of [0, 250, 500]) setTimeout(() => this.ping(), t); if (first) this.ms = 60
      if (m.climbing) this.does.level.call(this, m); else if (this.on) { this.on = false; sheet(false); goRoom() } else this.show()
    },
    seats(m) { this.seats(m); this.show() },
    no({ why }) { if (why === 'taken' || why === 'none' && !this.typed) return this.enter(''); this.fail(why) },
    pong(m) { const r = performance.now() - m.x; this.ms = r < this.ms ? r : this.ms + (r - this.ms) * .2; this.theirMs = m.ms; this.line() },
    level(m) {
      const same = this.on && this.n === m.n && m.t > 0; this.n = m.n; this.link.start(same ? null : m.level.rows, m.t, m.M, m.level.set.route); stuckWas = m.M.N?.stuck ?? 0; sheet(false); menu(false)
      if (!same) { this.on = false; open_(m.level, true); this.on = true; screen('climb'); const F = this.link.M.W.fires; this.fires = cur.fires.map(f => F.findIndex(q => Math.abs(q[0] - f.x) < 4 && Math.abs(q[1] - f.y) < 4)) }
      const V = this.link.get(m.t); this.fire = V.fire; this.stand(V, m.t); cur.fires.forEach((f, i) => { if (V.lit[this.fires[i]]) f.lit = f.size = 1 }); if (!same) { [cam.x, cam.y] = aim(); bound(); veil = 1; say(m.level.name) } this.line(); if (!document.hidden) this.send({ k: 'ready', n: m.n })
    },
    hold(m) {
      if (!this.on) return; this.link.hold(m); this.goAt = this.goT = 0; const V = this.link.get(m.t); if (V.life !== this.V.life || Math.abs(m.t - tk) > 90) { if (V.life !== this.V.life) { veil = .7; say(this.why(V)) } this.stand(V, m.t) } else { this.V = V; S = V.S; tk = m.t; was = mark() } this.lag = 0; this.turn = null
      if (m.why === 'gone' && m.who === this.me && !document.hidden) this.send({ k: 'back' })
      this.stopped = m.why; this.who = m.who; if (m.why === 'pause') { if (!$('#menu').classList.contains('on')) sheet(true, m.who === this.me ? level.name : `${NAME[m.who]} paused`) } else if (m.why === 'gone' && m.who !== this.me) sheet(false); this.show()
    },
    go(m) { if (!this.on) return; const t = performance.now(); this.link.ms = this.ms; this.link.go(m, t); this.stopped = ''; this.goAt = m.count ? t + m.in : 0; sheet(false); menu(false); this.show() },
    t(m) { if (this.on) this.link.news(m, performance.now()) },
    count(m) { this.goT = m.t },
    say(m) { if (this.on && CALLS[m.s]) shout(1 - this.me, m.s) },
    end(m) { if (!this.on) return; this.on = false; this.link.live = false; goSummit(level, m) }
  },
  seats(m) { const old = this.here; this.here = m.here; this.saved = m.saved; this.name = m.name; this.climbing = m.climbing; { const a = m.asks ?? [false, false]; if (a.join() !== this.asks.join()) { this.asks = a; offerT = a[0] || a[1] ? 15 : 0; if (a[1 - this.me]) { sfx('boop'); buzz([20, 50, 20]) } } } if (cur.scene?.k === 'room' && this.joined) { if (!this.seatsWere) { if (m.here[1 - this.me]) dropIn(1 - this.me) } else m.here.forEach((h, i) => { if (h && !old[i] && i !== this.me) dropIn(i) }); this.seatsWere = 1 } },

  // ---- time and picture, while you climb
  clock(real) {
    const t = this.link.frame(performance.now(), () => { const [a, b] = input.sample(); return toBits({ x: a.x + b.x, jump: a.jump || b.jump, hold: a.hold || b.hold, pull: a.pull || b.pull }) }) // on your own phone, every button is yours
    if (!this.link.live) return WAIT + (tk + .001) / 60; if (slow < .1) slow = 0; this.lag = slow > 0 ? Math.min(10, this.lag + real * 51) : Math.max(0, this.lag - real * 18); return WAIT + (Math.max(t - this.lag, tk) + .001) / 60 // a fall that kills still gets its slow moment: the picture falls behind a little, then catches up
  },
  next(k) {
    const V = this.link.view(this.V, k); if (!V) return null; if (V.life !== this.V.life) { this.turn = V; return null }
    V.S.p.forEach((p, i) => { const o = this.V.S.p[i]; p.died = p.dead && !o.dead ? 1 : 0; p.land = p.on && !o.on ? p.land || Math.max(0, o.vy) : 0 }); this.V = V; return V.S // a correction can skip a step, so notice landings and deaths from what you saw
  },
  stand(V, t) { this.V = V; cur.run.start = V.S; cur.run.next = k => this.next(k); cur.run.n = V.done ? t - V.done : Infinity; rewind(); tk = t; clock = WAIT + (t + .001) / 60; this.lag = 0; this.turn = null },
  why(V) { return V.why === 'over' ? 'That was too far for both of you' : V.why === 'skip' ? 'Skipped ahead' : V.fire >= 0 ? 'Back to the campfire' : 'Back to the start' },
  again() { const V = this.turn; if (V.why === 'wet') { drops(...wetAt(), 24); sfx('splash'); buzz(20) } this.stand(V, tk + 1); quit = 0; veil = .7; say(this.why(V)) },
  rules(dt) {
    const V = this.V; cur.fires.forEach((f, i) => { if (V.lit[this.fires[i]] && !f.lit) { f.lit = 1; f.v = 9 } }); if (V.fire !== this.fire) { if (this.fire >= 0 && V.why !== 'skip') say('Saved'); this.fire = V.fire }
    if (V.done > END - 108) pullBack()
    if (V.done && cur.run.n === Infinity) { cur.run.n = tk; const up = S.p.filter(p => !p.dead).length; say(up > 1 ? 'You made it' : 'You made it, both of you. Sort of', 3.4) }
    if (quit && this.link.live && (quit += dt) > 1.2) { quit = 0; this.send({ k: 'give' }) }
  },
  left() { const s = this.goAt ? (this.goAt - performance.now()) / 1000 : this.goT ? (this.goT - tk) / 60 : -1; if (s < -.2) this.goAt = this.goT = 0; return Math.max(0, s + .2) },

  // ---- words
  line() { if (!this.on) return; const o = NAME[1 - this.me], y = $('#you'), gone = !this.here[1 - this.me], slow = this.ms > 170 ? 'Your line is slow' : this.theirMs > 170 ? `${o} has a slow line` : ''; y.textContent = o; y.dataset.line = gone ? 'away' : slow ? 'slow' : 'good'; y.setAttribute('aria-label', gone ? `${o} is away` : slow || `${o} is here`) },
  show() {
    const you = NAME[this.me], o = NAME[1 - this.me], st = this.stopped; if (this.on) { this.line(); return st === 'lost' ? held('Connecting again', 'Your line dropped. The climb is safe in the room.') : st === 'gone' && this.who !== this.me ? held('Waiting for your partner', `The game stands still for both of you until ${o} is back.`) : held() }
    if (cur?.scene?.k !== 'room') return; const both = this.here[0] && this.here[1], main = $('#r-main'), a = $('#r-a'), b = $('#r-b'), set = (h, p) => { $('#room b').textContent = h; $('#room small').textContent = p }, bad = { far: ['Can’t reach the room', 'Check your connection. Two phones only works from the game’s own web address.'], none: ['No room has that code', 'Check the letters with your partner.'], full: ['That room is full', 'Two climbers are already in it.'], moved: ['You’re in on another page', 'This room is open somewhere else on this phone.'] }[st]
    $('#room h1').textContent = `Room ${[...this.code].join(' ')}`; main.disabled = false
    const does = (el, t, sub, skin, go) => { label(el, t, sub, skin); el.onclick = go }, type = () => typeCode(true), fresh = () => this.enter('')
    if (bad) { set(...bad); does(main, st === 'moved' ? 'Play here' : 'Try again', '', 'hold', () => { this.stopped = ''; this.show(); this.connect(false) }); does(a, 'I have a code', '', 'left', type); does(b, 'New room', '', 'left', fresh) }
    else if (!this.joined || st === 'lost') { set(st ? 'Connecting again' : 'Opening the room', ''); does(main, 'Share the link', '', 'hold', () => {}); main.disabled = true; does(a, 'I have a code', '', 'left', type); does(b, 'New room', '', 'left', fresh) }
    else if (!both) { set('Waiting for your partner', `You’re ${you}. ${o} joins with your link or these letters.${this.saved ? ` Your climb on ${this.name} is saved.` : ''}`); does(main, navigator.share ? 'Share the link' : 'Copy the link', '', 'hold', () => this.share()); does(a, 'I have a code', '', 'left', type); does(b, 'New room', '', 'left', fresh) }
    else { set('You’re both here', `You’re ${you}. Either of you can start.`); if (this.saved) { does(main, 'Keep climbing', this.name, 'pull', () => this.send({ k: 'go' })); does(a, 'Another climb', '', 'left', () => menu(true)) } else { does(main, 'Choose a climb', '', 'pull', () => menu(true)); does(a, navigator.share ? 'Share the link' : 'Copy the link', '', 'left', () => this.share()) } does(b, 'New room', '', 'left', fresh) }
    fitWide()
  },
  async share() {
    const url = `${location.origin}${location.pathname}#${this.code}`; try { if (navigator.share) return await navigator.share({ title: 'Sea stack climb', text: 'Climb with me', url }) } catch (e) { if (e.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(url); say('Link copied') } catch { prompt('Copy this link', url) }
  }
}
function typeCode(on) { $('#type').classList.toggle('on', on); stop = on; if (on) { $('#code').value = ''; $('#code').focus(); fitWide() } else $('#code').blur() }
const tryCode = () => { const c = $('#code').value; if (isCode(c)) { typeCode(false); two.enter(c) } else $('#type p').textContent = 'A code is five letters, without A, E, I, O, U or Y.' }
$('#code').addEventListener('input', e => { const t = e.target; t.value = [...t.value.toUpperCase()].filter(c => CODE.includes(c)).slice(0, 5).join(''); if (isCode(t.value)) tryCode() }); $('#type form').addEventListener('submit', e => { e.preventDefault(); tryCode() }); $('#type header button').onclick = () => typeCode(false)
setInterval(() => { if (!two.ws) return; const t = performance.now(); if (two.wait && t - two.wait > (two.joined ? 2500 : 8000)) return two.lost(); if (two.joined && !document.hidden && t - (two.pinged ?? 0) > (two.on ? 1900 : 10000)) { two.pinged = t; two.ping() } }, 500) // no answer: the line is dead, even if the phone hasn't noticed
document.addEventListener('visibilitychange', () => { if (!two.code || !two.joined) return; if (document.hidden) return two.on && two.send({ k: 'away' }); two.tries = 0; if (!two.ws && !['full', 'none', 'moved'].includes(two.stopped)) return two.connect(); if (two.on) two.send({ k: 'ready', n: two.n }); two.wait = 0; two.ping() })
addEventListener('online', () => { if (two.joined && !two.ws) two.connect() }); addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (isCode(c) && c !== two.code) two.enter(c) })

// the touch buttons are pixel art, so they are scaled by whole screen pixels
function fitPads() { const d = Math.min(3, devicePixelRatio || 1), room = Math.min(innerWidth, 460), want = clamp((room - 44) / 4, 60, 104), k = Math.max(1, Math.floor(want * d / 60)) / d; document.documentElement.style.setProperty('--k', k); document.documentElement.style.setProperty('--kw', Math.max(1, Math.round(1.4 * d)) / d); document.documentElement.style.setProperty('--ks', Math.max(1, Math.round(d)) / d); fitWide() }
for (const el of document.querySelectorAll('.key')) el.style.backgroundImage = `url(${PADS[el.dataset.act ?? el.id]})`
addEventListener('resize', fitPads); new ResizeObserver(() => { size(); placeWords(); if (cur) { if (cur.scene) [cam.x, cam.y] = sceneAt(); bound(); draw(now); show() } }).observe($('#glass'))
Promise.all([ready, skins, fonts]).then(() => { size(); who(); fitPads(); world_(store('climb-word') ?? ''); const code = location.hash.slice(1).toUpperCase(); if (isCode(code)) two.enter(code); else goStart(); $('#wait').remove(); requestAnimationFrame(loop) })
self.game = { S: () => S, cur: () => cur, input, open: i => { open_(MAPS[i]); screen('climb') }, back, two, call, tale: () => taleNow(), summit: goSummit, voice, run: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt) }, time: n => { const t = performance.now(); for (let i = 0; i < n; i++) frame(1 / 60); return (performance.now() - t) / n }, pose: () => duo.map(m => [m.k, m.x, m.y]), cam } // for tests
