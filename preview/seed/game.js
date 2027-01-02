// ---- the game: the living diorama from the seed page, but you press the buttons
let cur = null, clock = 0, playing = true, last = 0, veil = 1, act = null, load = 0, stop = null
const TONGUE = /^en\b/i.test(navigator.language) ? navigator.language : 'en' // the game speaks English, so its dates do too
const NAME = ['Fox', 'Otter'], tell = $('#say'), big = $('#count'), store = k => { try { return localStorage.getItem(k) } catch { return null } }, keep = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
const bound = () => { const b = cur; cam.x = b.W * T <= VW ? (b.W * T - VW) / 2 : clamp(cam.x, 0, b.W * T - VW); cam.y = b.H * T <= VH ? b.H * T - VH : clamp(cam.y, -20, b.H * T - VH) }
const aim = () => { let x = (lead.x + tail.x) / 2 - VW / 2, y = (lead.y + tail.y) / 2 - VH * .56; const q = two.on && ghosts[two.me]; if (q) { x += (q.x - VW / 2 - x) / 2; y += (q.y - VH / 2 - y) / 2 } return [x, y] } // on two phones your view leans towards your ghost, so you can look ahead for your partner
let sayT = 0; const say = (t, s = 2.6) => { tell.textContent = t; tell.classList.add('on'); sayT = s }

// ---- who you play as. NAME and the pictures follow the cast, so everything that names or shows a climber does too
const { CLIMBERS, casting } = LIB2.match, duetOf = t => casting(t?.cast ?? []), ourCast = () => casting((store('climb-cast') ?? '').split(','))
/** loud: somebody just changed, and you can see it */
function castAs(looks, loud) {
  looks.forEach((k, i) => { if (!IMG[k] || cast[i] === k) return; cast[i] = k; NAME[i] = CLIMBERS[k]; if (loud && cur?.scene && duo[i].f) { const m = duo[i]; puff(m.x, m.y, 10, 90); shine(m.x, m.y - 24, 12, ['#fff6dc', '#ffd870', '#7df0c0']); m.v -= 8; sfx('boop') } })
  for (const e of document.querySelectorAll('[data-n]')) e.textContent = NAME[e.dataset.n]
  document.documentElement.style.setProperty('--me', `url(${headOf(two.code ? two.me : 0).toDataURL()})`); who()
}
/** a person walks into the page: a small picture of who you could be, standing still */
function portrait(k) { const c = mk(42, 66), x = c.getContext('2d'), r = ANIM.at.idle_R_0; x.drawImage(IMG[k], r[0] + 23, r[1] + 17, 42, 66, 0, 0, 42, 66); return c }
function openCast(on) {
  $('#cast').classList.toggle('on', on); if (!on) return; const room = !!two.code, line = i => {
    const h = document.createElement('h2'), g = document.createElement('div'); g.className = 'who'; g.setAttribute('role', 'group'); h.textContent = room ? 'You are' : i ? 'The other one' : 'One of you'; g.setAttribute('aria-label', h.textContent)
    g.append(...Object.keys(CLIMBERS).map(k => { const b = document.createElement('button'), s = document.createElement('small'), mine = cast[i] === k, gone = cast[1 - i] === k; b.type = 'button'; s.textContent = room && gone ? 'Taken' : CLIMBERS[k]; b.append(portrait(k), s); b.setAttribute('aria-pressed', mine); b.disabled = room && gone; b.setAttribute('aria-label', CLIMBERS[k] + (b.disabled ? ', taken' : ''))
      b.onclick = () => { if (mine) return; buzz(10); if (room) { keep('climb-look', k); two.send({ k: 'look', look: k }); sfx('boop'); return } const c = cast.slice(); if (gone) c[1 - i] = c[i]; c[i] = k; keep('climb-cast', c.join()); castAs(c, true); if (calm || !cur?.scene) sfx('boop'); openCast(true) }; return b })); return [h, g] }
  $('#c-who').replaceChildren(...(room ? line(two.me) : [...line(0), ...line(1)])); $('#c-how').textContent = room ? 'Your partner sees it too. This phone remembers it for next time.' : 'Pick one that is taken, and you two swap.'
}

// ---- buttons. play/input.mjs turns fingers, keys and controllers into { x, jump, hold, pull } for each climber
let count = 0, quit = 0
const input = new Input($('#pad'), { count: () => countDown(), giveUp: on => { quit = on ? quit || .001 : 0 }, pads: list => { if (list.length) say(`A controller plays ${two.on ? NAME[two.me] : list.map(i => NAME[i]).join(' and ')}`) }, noPads: () => {} })
const who = () => { if (!two.on) { const y = $('#you'); y.textContent = `You: ${NAME[input.me]}`; y.removeAttribute('aria-label'); delete y.dataset.line } document.body.dataset.me = input.me }
const countDown = () => { if (two.on) two.send({ k: 'count' }); else if (!cur.scene) count ||= 3.2 }

// ---- a level. spot is the last campfire you lit, where you both come back
let level = null, campfire = null, done = 0, over = 0
const { survey, newTale, follow, ahead, afresh, onward, progress, corks, uncork, opened, tidyNote, trim, STUCK, END } = LIB2.match
/** the picture of a level, with the names of its things as the drawing knows them */
function build(lv) {
  const land = LOOK[lv.set.land] ? lv.set.land : 'sea', path = n => n.includes('/') ? n : 'props/' + n
  const list = (a, n) => (Array.isArray(a) ? a : []).filter(q => Array.isArray(q) && q.slice(n, 3).every(Number.isFinite) && (!n || typeof q[0] === 'string')), named = a => list(a, 1).map(([n, ...r]) => [path(n), ...r]) // it can come from another phone
  const set = { ...lv.set, look: LIGHT[lv.set.look] ? lv.set.look : 'day', land, props: named(lv.set.props), hang: named(lv.set.hang), hung: list(lv.set.hung, 0) }
  const rows = lv.rows.slice(); while (rows.length < 44) rows.unshift('.'.repeat(rows[0].length)) // room for the sky above a short map, so every thread hangs from the top of the box
  const b = bake({ rows, set, shape: lv.shape, keys: new Float64Array() }); b.corks = corks(rows); for (const o of b.bottles) { o.k = b.corks.findIndex(([x, y]) => Math.abs(x - o.x) < 2 && Math.abs(y - o.y) < 8); o.paint = bottle } return b
}
function open_(lv, first) {
  level = lv; cur = build(lv); const { set, land } = cur; cur.run = { n: Infinity, keys: [], end: Infinity, live: () => input.sample() }; campfire = null; done = 0; noPicture()
  const N = newTale(); cur.tale = { W: survey(cur.G, set.route), N, got: cur.corks.map(() => 0) }; tall.at = null; unread(); cur.run.tick = (W, s, q) => follow(N, W, s, q); cur.over = () => { drawTall(); drawSign(); drawHeart(); drawGhosts(); drawCalls() }; voice.fill(null); ghosts.fill(null); pings.fill(null); sign.id = ''; openCalls(false); offerT = 0 // online, the room keeps the tale
  const [deep, mid, hot, ink, wood, dark] = cur.look.css, s = document.documentElement.style; for (const [k, v] of Object.entries({ deep, mid, hot, hotink: ink, wood, wooddark: dark })) s.setProperty('--' + k, v); $('meta[name=theme-color]').content = wood
  motes = Array.from({ length: 34 }, (_, k) => ({ x: k * 97 % 900, y: k * 61 % 700, v: land === 'town' ? 6 : 10, r: land === 'wreck' ? 14 : land === 'town' ? 9 : -5, s: .5 + k % 5 * .2, p: .2 + k % 4 * .25, w: k % 5 ? 1 : 2, a: .25 + k % 4 * .15 }))
  writeTune(lv.name, land, 1); back(); [cam.x, cam.y] = aim(); bound(); $('#level span').textContent = lv.name; if (!first) say(lv.name)
}
/** both alive again, at the last campfire or at the start */
function back(why) {
  const s = PX.begin(cur.G), held = S?.p.map(p => p.was) ?? [0, 0]; if (campfire) s.p.forEach((p, i) => { p.x = campfire.x + (i ? 14 : -14); if (cur.G.at(p.x - 8, campfire.y + 4) === 0 || cur.G.at(p.x + 8, campfire.y + 4) === 0 || cur.G.at(p.x, campfire.y - 20)) p.x = campfire.x; p.y = p.top = campfire.y - 1 })
  s.p.forEach((p, i) => { p.was = held[i] }) // a Jump still held down doesn't jump again by itself
  input.free(); cur.run.start = s; cur.run.n = Infinity; rewind(); clock = WAIT; over = quit = 0; veil = .7; cam.free = 0; afresh(cur.tale.N); if (why) say(why)
}
function rules(dt) { // what the game adds to the physics: campfires, both dying, the water and the end
  for (const f of cur.fires) if (f.lit && !f.known) { f.known = 1; if (f !== campfire && clock > WAIT + .4 && campfire) say('Saved'); campfire = f; onward(cur.tale.N) }
  const { got, N } = cur.tale; if (done) { done -= dt; if (done < 1.8) pullBack(); if (done <= 0) { done = 0; goSummit(level, cur.won) } return }
  const k = uncork(got, cur.corks, S); if (k >= 0) { pop(k, got[k] - 1); read(fromJar(got[k] - 1, k)) }
  if (S.wet) { drops(...wetAt(), 24); sfx('splash'); buzz(20); return back(campfire ? 'Back to the campfire' : 'Back to the start') }
  if (S.over && !over) over = 1.6; if (over && (over -= dt) <= 0) return back('That was too far for both of you')
  if (quit && (quit += dt) > 1.2) return back('Back to the campfire')
  const F = cur.G.F, up = S.p.filter(p => !p.dead); if (F && up.length && up.every(p => (p.on || p.hold) && Math.abs(p.x - F[0]) < 60 && Math.abs(p.y - F[1]) < 60)) { cur.run.n = tk; done = 3.4; const { got, N } = cur.tale; addTop(cur.won = { id: level.id, name: level.name, falls: N.falls, saves: N.saves, got: opened(got), of: got.length, at: Date.now(), cast: cast.slice() }); if (tape.now) tape.now.top = true; /* kept at once: somebody may leave during the cheer */ say(up.length > 1 ? 'You made it' : 'You made it, both of you. Sort of', 3.4) }
}
const wetAt = () => { const p = S.p.find(p => !p.dead && (cur.G.water(p.x, p.y - 12) || p.y > cur.G.PH)) ?? S.p[0]; return [p.x, p.y - 20] }

// ---- time
function step(dt) {
  if (!cur || stop) return; S.p.forEach((p, i) => input.tapping(i, tapOn && !cur.scene && !(two.on ? S.p[two.me] : p).dead)); input.poll(); now += dt; veil = Math.max(0, veil - dt * 2.6); head.x = calm ? 0 : Math.sin(now * .45) * 5; head.y = calm ? 0 : Math.sin(now * .31 + 1) * 2; const real = dt
  if (slow > 0) { slow -= dt; dt *= .15 } if (two.on) clock = two.clock(real); else clock += dt
  climb(); const body = two.on && !two.link.live ? 0 : dt; if (two.turn) two.again(); dress(0, body); dress(1, body); wave(real); souls.length = 0; haunt(real); climbed(real); reading(real); teach(real); ropeStep(clamp(body, .001, .034)); live2(dt); air(real); if (cur.scene) cur.scene.after(real); else if (two.on) two.rules(real); else rules(real); cuddle(real)
  offer(real); padCalls(); if (callT > 0 && (callT -= real) <= 0) openCalls(false)
  if (sayT > 0 && (sayT -= real) <= 0) tell.classList.remove('on')
  if (two.on) count = two.left(); if (count > 0 || big.textContent) { count -= real; const n = Math.ceil(count - .2), t = count <= 0 ? '' : n > 0 ? String(Math.min(3, n)) : 'Go'; if (big.textContent !== t) { big.textContent = t; big.classList.toggle('go', t === 'Go'); if (t) { sfx(t === 'Go' ? 'launch' : 'boop'); buzz(t === 'Go' ? 30 : 12) } } if (count <= 0) count = 0 }
  $('#quit').style.setProperty('--u', clamp(quit / 1.2, 0, 1))
  const [tx, ty] = cur.scene ? sceneAt() : aim(), k = cur.scene ? 1 : 1 - Math.exp(-real * 5); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; bound()
}
/** saves the battery: nothing is drawn under a page that covers it all, and a scene that nobody touched for a while is drawn 30 times a second */
let touched = performance.now(), since = 0, drawn = 0
function resting(dt) { if (document.querySelector('.page.on')) return true; if (!cur.scene && !paused || two.party > 0 || performance.now() - touched < 2e4) return false; since += dt; if (since < .031) return true; since = 0; return false }
function frame(dt, live) { step(dt); if (!cur || live && resting(dt)) return; drawn++; const t0 = performance.now(); if (act) { act.t += dt; const p = act.pic, u = clamp(act.t / 1.3, 0, 1), k = u * u * (3 - 2 * u), w = VW * (p.w / VW) ** k, h = VH * (p.h / VH) ** k, e = clamp((w - VW) / (p.w - VW || 1), 0, 1); const soft = act.t < .2; if (soft) { draw(now); show(); screen2.globalAlpha = act.t / .2 } show(p.c, mix(cam.x, p.x, e) - p.x, mix(cam.y, p.y, clamp((h - VH) / (p.h - VH || 1), 0, 1)) - p.y, w, h, true); screen2.globalAlpha = 1; return } draw(now); show(); detail(performance.now() - t0, dt) }
/** on a slow stretch the finest drawing steps back. It returns once things have been easy for a while, and waits twice as long each time it has to go again soon */
let easy = 0, trial = 5, goodFor = 0
function detail(ms, dt) { load = load * .95 + ms * .05; if (good) { goodFor += dt; if (load > 13) { good = easy = 0; trial = goodFor < 20 ? Math.min(240, trial * 2) : 5; goodFor = 0 } } else if ((easy = load < 8 ? easy + dt : 0) > trial) good = 1 }
/** the camera pulls back at the end, so you see how far you came. An iPhone can't draw a picture of more than about 16 million pixels */
function pullBack() { if (!act && !calm && Math.min(VW / (cur.W * T), VH / (cur.H * T)) < 1) act = { t: 0, pic: model(13e6) } }
function noPicture() { if (act?.pic) act.pic.c.width = 0; act = null }
const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); if (last) tape.frame(t - last); last = t; if (!document.hidden) frame(dt, true); requestAnimationFrame(loop) }

// ---- the menu: practice, two hand-made levels, or a world from any word. Seeded levels are built beside the page
const work = plan => { const r = LIB.seed.makeLevel(plan, D); return { rows: r.rows, set: r.set, shape: r.shape } }
let maker = null; const waits = new Map(), built = new Map()
try { maker = new Worker(URL.createObjectURL(new Blob([`const LIB=(${library})(),D=${JSON.stringify(D)},work=${work};onmessage=e=>postMessage({k:e.data.k,lv:work(e.data.plan)})`], { type: 'text/javascript' }))); maker.onmessage = e => { waits.get(e.data.k)?.[0](e.data.lv); waits.delete(e.data.k) }; maker.onerror = () => { maker = null; for (const [, here] of waits.values()) here(); waits.clear() } } catch { maker = null }
/** builds a level once, and remembers the last few */
const make = plan => { const k = plan.seed; if (!built.has(k)) { built.set(k, new Promise(ok => { const here = () => setTimeout(() => ok(work(plan)), 30); if (!maker) return here(); waits.set(k, [ok, here]); maker.postMessage({ k, plan }) })); if (built.size > 12) built.delete(built.keys().next().value) } return built.get(k) }
function menu(on) { if (on) { document.body.toggleAttribute('data-duo', !!two.code); if (listed !== today()) world_(store('climb-word') ?? ''); stamps(); $('#m-report').hidden = !tape.has(); setTimeout(() => { if ($('#menu').classList.contains('on')) make(daily(today())) }, 500) /* so it opens at once */ } const was = $('#menu').classList.contains('on'); $('#menu').classList.toggle('on', on); stop = on && !two.on; if (on || was) input.clear(); /* the room closes it at every go: a thumb on Hold must survive that */ if (on) fitWide() }
const list = $('#list'), button = (label, sub, go, skin = 'left', id = '') => { const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'); b.type = 'button'; b.className = 'wide'; b.dataset.skin = skin; if (id) b.dataset.climb = id; t.textContent = label; s.textContent = sub; t.append(s); b.append(t); b.onclick = go; return b }
const choose = lv => { menu(false); if (two.code) return two.open(lv); open_(lv); screen('climb') }
/** the date where you are, and the one climb that goes with it. Every phone grows the same one from the same date, and there is another tomorrow. In a room you share one clock: the later one of your two, so you both see the same climb */
const today = (d = new Date()) => { if (two.code && Number.isInteger(two.tz)) d = new Date(+d + (two.tz + d.getTimezoneOffset()) * 6e4); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-') }; let listed = ''
const daily = day => { const w = makeWorld(`day ${day}`), p = w.levels[LIB.seed.dice(`pick ${day}`).int(0, 4)]; return { ...p, id: `day/${day}` } } // never the hardest of the six
/** today's climb by name, for who hasn't done it yet */
const canSay = !!navigator.mediaDevices?.getUserMedia; let todays = ['', '']; function freshToday(done) { const d = today(); if (todays[0] !== d) todays = [d, daily(d).name]; return (done ?? []).some(t => t.id === `day/${d}`) ? '' : `New today: ${todays[1]}` }
/** a button for a level that still has to grow */
const grown = (label, sub, p, id, skin) => { const b = button(label, sub, async () => { b.disabled = true; const s = b.querySelector('small'), old = s.textContent; s.textContent = 'Building it'; const lv = await make(p); b.disabled = false; s.textContent = old; if ($('#menu').classList.contains('on')) choose({ ...lv, name: p.name, id }) }, skin, id); return b }
function world_(word) { word = tidyWord(word); listed = today(); const d = daily(listed), now_ = grown('Today’s climb', `${d.name}, ${LANDNAME[d.land].toLowerCase()}`, d, d.id, 'hold'), own = MAPS.map((m, i) => button(m.name, ['Every move on one screen', 'Climb to the top', 'Cross the sea', 'Trolleys and wet kelp, out of the wreck'][i], () => choose(m), 'left', m.id)); tops.length ? own.unshift(now_) : own.push(now_) // new here? Then Practice comes first
  if (!word) { list.replaceChildren(...own); stamps(); return fitWide() } const w = makeWorld(word); keep('climb-word', word); $('#word').value = word
  if (tops.length) own.shift(); list.replaceChildren(...(tops.length ? [now_] : []), ...w.levels.map(p => grown(p.name, `${LANDNAME[p.land]}: ${SHAPE[p.shape]}`, p, `${word}/${p.n}`, 'pull')), ...own); stamps(); fitWide() }
$('#form').addEventListener('submit', e => { e.preventDefault(); $('#word').blur(); if (!tidyWord($('#word').value)) keep('climb-word', ''); world_($('#word').value) }) // no word: the world is gone, also next time
$('#level').addEventListener('click', () => { if (cur.scene?.k === 'start') goCamp(); else if (cur.scene) goStart(); else if (!paused) pause(); else if (performance.now() - pausedAt > 400) resume() }); // a second tap carries on, but a double tap doesn't
 $('#close').addEventListener('click', () => { menu(false); if (two.on && two.stopped === 'pause') sheet(true, two.title()); else if (!cur.scene && !two.on && done === 0 && cur.run.n < Infinity) back() })
$('#you').addEventListener('pointerdown', e => { e.preventDefault(); if (two.on) return; input.swap(S.p[input.me].hold > 0); who(); body[input.me].v -= 9; sfx('boop') })
for (const [q, go] of [['#you', () => { if (two.on) return; input.swap(S.p[input.me].hold > 0); who() }], ['#ready', () => countDown()], ['#signal', () => openCalls(!$('#calls').classList.contains('on'))]]) $(q).addEventListener('click', e => { if (!e.detail) go() }) // Enter on a keyboard, or a screen reader. A finger has done it already
// a button you clicked with the mouse doesn't stay chosen in a climb, or Space would press it again
addEventListener('click', e => { if (e.detail && cur && !cur.scene && !opened_() && document.activeElement?.tagName === 'BUTTON') document.activeElement.blur() })
// this phone remembers that you turned the sound on. A browser only lets sound begin at a touch, and a phone call can stop it, so every touch may bring it back
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
const soundIs = on => { soundOn = on; $('#sound').setAttribute('aria-pressed', on) }, wakeSound = () => { if (soundOn && !mic && !document.hidden && AC?.state !== 'running') try { openSound(); AC.onstatechange ??= () => setTimeout(wakeSound, 500) } catch {} }
$('#sound').addEventListener('click', () => { soundIs(!soundOn); keep('climb-sound', soundOn ? '1' : ''); tip(''); if (!soundOn) { hush(); return AC?.suspend() } wakeSound(); if (apple) tip('Hear nothing? Turn off silent mode.') }) // an iPhone on silent mutes a page and doesn't tell it
soundIs(store('climb-sound') === '1'); for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wakeSound, true)
/** back from a call or another app: some phones say the sound runs while it stands still. Then give it a push */
function checkSound() { if (!soundOn || !AC) return; wakeSound(); const t = AC.currentTime; setTimeout(() => { if (soundOn && !document.hidden && AC.state === 'running' && AC.currentTime === t) AC.suspend().then(() => AC.resume()).catch(() => {}) }, 600) }
/** a word under the Sound button */
let tipT = 0; const tip = t => { clearTimeout(tipT); $('#tip').classList.toggle('on', !!t); if (t) { $('#tip').textContent = t; tipT = setTimeout(() => tip(''), 5000) } }
for (const [n, f] of [['pointerdown', () => { quit ||= .001 }], ['pointerup', () => { quit = 0 }], ['pointerleave', () => { quit = 0 }], ['pointercancel', () => { quit = 0 }]]) $('#quit').addEventListener(n, f)
document.addEventListener('visibilitychange', () => { if (AC && soundOn) document.hidden ? AC.suspend() : checkSound() })
// a finger on the glass pokes things. When someone is a ghost, it leads the ghost, and a tap points
const onGlass = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / zoom, (e.clientY - r.top) / zoom] }
cv.addEventListener('pointerdown', e => { const i = ghostUnder(); if (i < 0 || drag.id !== null) return; const [x, y] = onGlass(e); Object.assign(drag, { id: e.pointerId, i, x, y, t: now, far: 0 }) })
addEventListener('pointermove', e => { if (e.pointerId !== drag.id) return; const [x, y] = onGlass(e); drag.far += Math.hypot(x - drag.x, y - drag.y); drag.x = x; drag.y = y })
addEventListener('pointercancel', e => { if (e.pointerId === drag.id) drag.id = null })
addEventListener('pointerup', e => { if (e.pointerId !== drag.id) return; drag.id = null; const q = ghosts[drag.i]; if (!q || drag.far > 10 || now - drag.t > .3) return; const x = drag.x + cam.x, y = drag.y + cam.y; q.to = { x: x + (q.x < x ? -56 : 56), y: y + 30 }; point(drag.i, x, y); drag.done = e.timeStamp })
cv.addEventListener('pointerup', e => { if (ghostUnder() < 0) { const [x, y] = onGlass(e).map((v, i) => v + (i ? cam.y : cam.x)); if (!hugTap(x, y)) { touch(x, y); whence(x, y) } } })
// ---- buttons with words: the same drawn buttons as under the glass, made wider. Both ends stay as they are and one plain column is stretched between them
const SKIN = {}, skins = Promise.all(['left', 'right', 'pull', 'hold', 'jump', 'pause', 'signal'].map(k => new Promise(ok => { const i = SKIN[k] = new Image(); i.onload = i.onerror = ok; i.src = PADS[k] })))
const fonts = Promise.race([document.fonts?.load('800 24px Gabarito').catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]), made = {}
function wide(skin, n) { // two frames next to each other: up, and pressed
  if (made[skin + n]) return made[skin + n]; const c = mk(n * 2, 58), x = c.getContext('2d'), i = SKIN[skin]; x.imageSmoothingEnabled = false
  for (const f of [0, 1]) { x.drawImage(i, f * 60 + 14, 0, 1, 58, f * n + 14, 0, n - 28, 58); x.drawImage(i, f * 60, 0, 14, 58, f * n, 0, 14, 58); x.drawImage(i, f * 60 + 46, 0, 14, 58, f * n + n - 14, 0, 14, 58) } return made[skin + n] = `url(${c.toDataURL()})`
}
function fitWide() { // first let them all go, or the wide ones of before keep the page wide while the others are measured
  const all = [...document.querySelectorAll('.wide')]; for (const b of all) b.style.width = ''; for (const [b, k, n] of all.map(b => { const k = parseFloat(getComputedStyle(b).getPropertyValue('--kw')) || 1; return [b, k, Math.floor(b.getBoundingClientRect().width / k + .01)] })) { if (n < 40 || !SKIN[b.dataset.skin]?.width) continue; b.style.width = n * k + 'px'; b.style.setProperty('--w', n * k + 'px'); b.style.backgroundImage = wide(b.dataset.skin, n) }
  // words that don't fit get a little smaller, and only then dots
  for (const b of all) for (const el of b.offsetWidth ? b.querySelectorAll('span,small') : []) { el.style.fontSize = ''; if (el.scrollWidth <= el.clientWidth) continue; let f = parseFloat(getComputedStyle(el).fontSize); const least = f * .7; while (el.scrollWidth > el.clientWidth && --f >= least) el.style.fontSize = f + 'px' } }
const stamp = skin => { const c = mk(26, 26), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(SKIN[skin], 17, 13, 26, 26, 0, 0, 26, 26); const d = x.getImageData(0, 0, 26, 26); for (let i = 0; i < d.data.length; i += 4) if (d.data[i] < 235 || d.data[i + 2] < 200) d.data[i + 3] = 0; x.putImageData(d, 0, 0); return c } // just the light part of a drawn button
const flame = () => { const c = mk(24, 24); c.getContext('2d').drawImage(IMG['props/campfire_lit'], 14, 8, 36, 48, 3, 0, 18, 24); return `url(${c.toDataURL()})` }
const icon = skin => `url(${stamp(skin).toDataURL()})`
const label = (b, text, sub = '', skin) => { const s = b.querySelector('span'), m = document.createElement('small'); s.textContent = text; if (sub) { m.textContent = sub; s.append(m) } if (skin) b.dataset.skin = skin }
for (const e of ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave']) addEventListener(e, v => { const b = v.target.closest?.('.wide'); if (b && !b.disabled) { b.classList.toggle('down', e === 'pointerdown'); if (e === 'pointerdown') { sfx('boop'); buzz(8) } } }, true)

// ---- boards that hang in the box: planks from the lift (assets/props/lift_48.png), with the words burned in
const ink = (text, px) => { // the pixels of some words
  const t = mk(300, 40), q = t.getContext('2d', { willReadFrequently: true }); q.font = `800 ${px}px Gabarito,system-ui,sans-serif`; let pen = 4; for (const c of text) { q.fillText(c, pen, 32); pen += Math.round(q.measureText(c).width) + 1 } const d = q.getImageData(0, 0, 300, 40).data, on = (x, y) => d[(y * 300 + x) * 4 + 3] > 120
  let l = 300, r = 0, top = 40, low = 0; for (let y = 0; y < 40; y++) for (let x = 0; x < 300; x++) if (on(x, y)) { l = Math.min(l, x); r = Math.max(r, x); top = Math.min(top, y); low = Math.max(low, y) } return { on, l, top, w: r - l + 1, h: low - top + 1 }
}
function burn(x, k, X, Y, under = '#f6dca4', dark = '#3a1c22') { for (const [dy, c] of [[1, under], [0, dark]]) { if (!c) continue; x.fillStyle = c; for (let y = 0; y < k.h; y++) for (let i = 0; i < k.w; i++) if (k.on(i + k.l, y + k.top)) x.fillRect(X + i, Y + y + dy, 1, 1) } }
function plank(w, more, knots) { // more: how much taller than the drawn one. knots: with the rope knots at both ends
  const a = mk(w, 24 + more), x = a.getContext('2d'), img = IMG.board, col = (sx, sw, dx) => { x.drawImage(img, 5 + sx, 8, sw, 7, dx, 0, sw, 7); for (let y = 0; y < more; y += 2) x.drawImage(img, 5 + sx, 14, sw, Math.min(2, more - y), dx, 7 + y, sw, Math.min(2, more - y)); x.drawImage(img, 5 + sx, 15, sw, 17, dx, 7 + more, sw, 17) }
  if (knots) { let at = 10; while (at < w - 11) { const n = Math.min(53, w - 11 - at); col(10, n, at); at += n } col(0, 10, 0); col(63, 11, w - 11) } else { for (let at = 1; at < w - 1; at += 53) col(10, Math.min(53, w - 1 - at), at); col(0, 1, 0); col(73, 1, w - 1) } return a
}
function board(text, px, w = 0) { let k = ink(text, px); while (w && k.w > w - 8 && px > 7) k = ink(text, --px); const more = Math.max(0, k.h + 6 - 12), a = plank(w || k.w + 30, more, !w); burn(a.getContext('2d'), k, Math.round((a.width - k.w) / 2), Math.round(3 + (12 + more - k.h) / 2)); return a }
/** hang boards in the scene. at(): where the top middle of each goes, in the glass. They come down on their threads, swing in the wind, and you can poke them */
function hang(list) {
  const all = []
  list.forEach(({ text, px, w, at }, i) => { const pic = board(text, px, w), W = pic.width * 2, H = pic.height * 2, o = { n: 'board', text, x: 0, y: 0, f: 0, a: 0, v: 0, bend: -1, soft: .3, hop: 0, hv: 0, wide: W / 2 - 20, t: calm ? 9 : -.12 - i * .06, H }
    o.paint = o => { const [X, Y, from = 0] = at(); o.t += Math.min(.05, now - (o.was ?? now)); o.was = now; const u = Math.max(0, o.t), y = Math.round(Y - (Y + H + 10) * Math.exp(-6 * u) * Math.cos(8 * u) + o.hop), x = Math.round(X - W / 2 + o.a * .8), e = w ? 14 : 12; o.x = X + cam.x; o.y = Y + cam.y - 22 + H / 2; glows.forEach((l, k) => { l[0] = o.x + (glows.length > 1 ? (k - .5) * W * .5 : 0); l[1] = y + cam.y + H / 2 })
      g.fillStyle = 'rgba(255,255,255,.5)'; for (const q of [e, W - e]) { const n = Math.max(1, y - from), top = X - W / 2 + q; for (let k = 0; k < n; k += 6) g.fillRect(Math.round(mix(top, x + q, k / n)), from + k, 1, Math.min(6, n - k)) } g.drawImage(pic, x, y, W, H) }
    const n = W > 150 ? 2 : 1, glows = Array.from({ length: n }, () => [0, -999, Math.max(58, W * .62 / (n * .8)), COOL, n > 1 ? .8 : 1, { size: 1 }]); cur.lights.push(...glows); cur.things.push(o); all.push([o, glows]) }); return all // after dark the boards stay readable
}

// ---- the two scenes behind the Start and Room screens. They are small levels, drawn and run by the same code as the real ones
const row = (n, s) => Array.from({ length: n }, () => s), P30 = '.'.repeat(30)
const SCENE = {
  start: { name: 'Sea stack climb', shape: 'crossing', set: { land: 'sea', look: 'day', props: [['crate', 9, 8], ['sea_pinks', 11, 8, 3], ['grass_a', 7, 8, 2], ['gull_peck_L', 22, 6, 2], ['grass_b', 20, 6, 4]] }, rows: [...row(6, P30), '............BA................', '##############................', '##############.......C........', '##########.###......##########', '.#######............##########', '..######............##########', '..#####..............#########', '..#####..............#########', '.#######............##########'] },
  get camp() { return this.room }, room: { name: 'Room', shape: 'camp', set: { land: 'sea', look: 'dusk', hung: [[8, 10, 12], [20, 22, 11]], props: [['crate', 21, 5], ['barrel', 9, 5], ['rope_coil', 19, 4], ['grass_a', 11, 4, 2], ['sea_pinks', 22, 5, 5], ['grass_b', 8, 5, 1]] }, rows: [...row(4, P30), '........###...................', '....................###.......', ...row(4, P30), P30, '##########...A.C.B..##########', ...row(4, '#'.repeat(30))] },
  summit: { name: 'Summit', shape: 'camp', set: { land: 'sea', look: 'dawn', props: [['lighthouse', 17, 36], ['crate', 20, 35], ['rope_coil', 14, 36], ['sea_pinks', 19, 36, 3], ['grass_b', 8, 36, 1], ['gull_peck_R', 7, 35, 2]] }, rows: [...row(21, P30), '.........C.A.B................', ...row(1, '........############..........'), '.......##############.........', ...row(5, '.......###############........'), ...row(29, '......################........')] }
}
// The sky over the Start, the Room and your camp goes by the clock of this phone
const skyAt = (h = new Date().getHours()) => skyAt.test ?? (h < 5 || h > 20 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : h < 19 ? 'gold' : 'dusk')
setInterval(() => { if (cur?.scene && cur.scene.k !== 'summit' && cur.set.look !== skyAt()) { cur.set.look = skyAt(); pale(); if (!calm) veil = .5 } if (cur?.scene?.k === 'room' && two.there()) two.show() }, 15e3)
function setScene(k, after, live, set) { open_({ ...SCENE[k], id: '', set: { ...SCENE[k].set, look: skyAt(), ...set } }, true); cur.scene = { k, after }; cur.run.live = live; [cam.x, cam.y] = sceneAt(); bound(); veil = calm ? 0 : 1; tell.classList.remove('on'); pale() }
const pale = () => $('#room').toggleAttribute('data-pale', cur.scene.k !== 'room' && /^(sea|glass)(dawn|day|gold)$|^glassdusk/.test(cur.set.land + cur.set.look)) // white words are hard to read on a pale sky. In the Room they cross the dark ledges and stay white
const short = () => VH < 400, sceneAt = () => cur.scene.k === 'summit' ? [(short() ? 12.5 : VW < 350 ? 13.2 : 14) * T - VW / 2, cur.Y(36) - VH + clamp((VH - 430) * .8, 42, 120)] : [(cur.W * T - VW) / 2, cur.H * T - VH - (cur.scene.k === 'start' ? clamp((440 - VH) / 2, 0, 54) : clamp(430 - VH, 0, 66))] // on a short screen, show less of the sea or the rock
const placeWords = () => { const at = cur?.scene?.k === 'summit' ? wordsAt : { top: cur?.scene?.k === 'camp' ? 66 : 141 }; for (const k of ['top', 'left', 'right']) $('#room').style[k] = at[k] === undefined ? '' : at[k] * zoom + 'px' }
const screen = k => { document.body.dataset.screen = k; for (const p of ['#card', '#album']) $(p).classList.remove('on'); openNotes(false); /* that also stops a recording, or a voice that plays */ awake(); openCalls(false); unread(); look(); freshen(); $('#d-room').classList.toggle('four', k === 'summit' || k === 'camp'); if (k === 'room' || k === 'camp') $('#level span').textContent = 'Leave'; if (k === 'start') $('#level span').textContent = 'Your camp'; document.body.toggleAttribute('data-camp', tops.length > 0); $('#level').style.setProperty('--icon', k === 'start' ? flame() : icon(k === 'climb' ? 'pause' : 'left')); if (k !== 'climb') { input.clear(); count = 0; big.textContent = '' } held(); placeWords(); fitWide() }
function goStart() {
  two.leave(); menu(false); const pump = () => { const p = S?.p[1], x = p ? p.x - 15.4 * T : 0; return [STAY, { ...REST, x: p && !p.on && Math.abs(p.vx) < 150 && Math.abs(x) < 40 ? Math.sign(p.vx) : 0 }] }
  setScene('start', () => {}, pump); const s = PX.begin(cur.G); for (let i = 0; i < 260; i++) { const p = s.p[1]; PX.tick(cur.G, s, [i < 4 ? REST : STAY, { ...REST, x: p.on ? 1 : Math.abs(p.vx) < 110 ? Math.sign(p.vx) : 0 }]) } cur.run.start = s; rewind(); clock = WAIT; cur.lines.length = 0
  for (const f of cur.fires) f.lit = f.size = 1; screen('start'); const y = () => clamp(VH * .12, 54, 84), far = -400; hang([{ text: 'SEA STACK', px: 23, at: () => [VW / 2, short() ? far : y()] }, { text: 'CLIMB', px: 23, at: () => [VW / 2, short() ? far : y() + 80, y() + 60] }, { text: 'SEA STACK CLIMB', px: 15, at: () => [VW / 2, short() ? 48 : far] }])
}
function goRoom() { // a camp fire, and a place on each side of it
  menu(false); hearth('room'); two.party = 0; two.seatsWere = null
  if (two.code) [...two.code].forEach((c, i) => hang([{ text: c, px: 27, w: 28, at: () => [VW / 2 + (i - 2) * Math.min(61, (VW - 60) / 4), 58 + (i % 2) * 5] }])); screen('room'); two.show(); if (two.box.tops) furnish(two.box.tops, two.code)
}
function camp(dt) { // sit down by the fire. Whoever isn't here yet isn't drawn
  campLife(dt); const here = cur.scene.k === 'room' ? two.here : [true, true]; two.party = Math.max(0, two.party - dt); duo.forEach((m, i) => { const p = S.p[i]; if (!here[i]) { m.f = ''; m.calm = 0; return } m.calm = p.on && Math.abs(p.vx) < 12 ? (m.calm ?? 0) + dt : 0; if (two.party > 0 && p.on) m.f = `cheer_${i ? 'L' : 'R'}_${(m.calm * 15 | 0) % 10}`; else if (m.calm > .7) m.f = `sit_${i ? 'L' : 'R'}_${((m.calm + i * .4) * 5 | 0) % SITS}` })
  if (!(here[0] && here[1])) for (const r of ROPE) r.x = r.px = r.y = r.py = -9999; else if (ROPE[1].x < -999) ropeReset()
}
const SITS = Object.keys(ANIM.at).filter(k => k.startsWith('sit_R_')).length
function dropIn(i) { const p = S.p[i], A = i ? cur.G.B : cur.G.A; Object.assign(p, { x: A[0], y: A[1] - 84, top: A[1] - 84, vy: 0, on: 0 }); was = mark(); Object.assign(duo[i], { x: p.x, y: p.y, calm: 0 }); two.party = 1.7; shine(p.x, p.y - 20, 12, ['#fff6dc', '#ffd870', '#ffffff']); sfx('cheer') }

/** the top: a lighthouse, both of you by the fire, and what the climb was like. No scores: just how often you fell, and how often you saved each other */
let wordsAt = { top: 141 }
const CREST = { // what stands at the top, in each land
  wreck: [['lighthouse', 17, 36], ['lands/wreck/chest', 20, 35], ['rope_coil', 14, 36], ['lands/wreck/coral', 19, 36, 1], ['lands/wreck/helm', 8, 36], ['gull_peck_R', 7, 35, 2]],
  town: [['lighthouse', 17, 36], ['lands/town/flower_pot', 20, 35], ['rope_coil', 14, 36], ['lands/town/flower_pot', 19, 36, 1], ['lands/town/chimney', 8, 36], ['gull_peck_R', 7, 35, 2]],
  glass: [['lighthouse', 17, 36], ['lands/glass/watering_can', 20, 35], ['lands/glass/mushroom', 14, 36], ['lands/glass/tall_flower', 19, 36, 1], ['lands/glass/fern', 8, 36], ['gull_peck_R', 7, 35, 2]]
}, crest = ({ land = 'sea', look = 'day' } = {}) => ({ land, look, ...(CREST[land] && { props: CREST[land] }) })
function festive(b, lamp) { for (const f of b.fires) f.lit = f.size = f.known = 1; const L = b.things.find(o => o.n.endsWith('lighthouse')); b.lights.push([L.x, L.y - 108, 150, GOLD, 1, lamp]); b.lines.push({ x0: 6 * T, y0: L.y - 128, x1: L.x - 18, y1: L.y - 104, sag: 24, a: 0, v: 0, k: 1 }) }
function goSummit(lv, t) {
  const { falls, saves, got = 0, of = 0 } = t; if (tape.now) { tape.now.top = true; tape.now.saves = saves - tape.now.had; tape.end() } addTop(t); card.of = { ...t, name: lv.name }; const body = S.p.findIndex(p => p.dead); menu(false); sheet(false); setScene('summit', dt => { camp(dt); lamp.size = calm ? 1 : .8 + .35 * Math.sin(now * 1.6) }, puppets, crest(lv.set)); level = lv; const lamp = { size: 1 }; two.party = 3
  festive(cur, lamp)
  const name = lv.name.toUpperCase(), n = (k, one, many) => k ? `${k} ${k > 1 ? many : one}` : `NO ${many}`, gift = brought(two.code ? two.box.tops ?? [] : tops)
  const first = body >= 0 ? `${NAME[1 - body]} dragged ${NAME[body]} the whole way.` : !falls ? 'And nobody fell. Not once.' : saves ? 'Nobody was left behind.' : 'All that way on one rope.', corks_ = got ? `${got === of ? `All ${of}` : `${got} of ${of}`} bottles found.` : '', gift_ = gift ? `You’re taking back ${gift}.` : ''
  let up = []
  /** the boards and the words, for the size the picture has now. again: the window changed, or the phone was turned */
  cur.crown = again => {
    for (const [o, lit] of up) { cur.things.splice(cur.things.indexOf(o), 1); cur.lights = cur.lights.filter(l => !lit.includes(l)) }
    // on a short screen the boards hang beside the lighthouse
    const small = short(), thin = VW < 350, w = thin || small ? 70 : 82, mid = () => small ? Math.max(2 * w + 12, VW / 2 - 75) : VW / 2, y = small ? thin ? 42 : 30 : VH < 480 ? 42 : 56; let px = small ? 13 : thin ? 17 : 21; while (px > 9 && board(name, px).width * 2 > Math.min(VW - 20, small ? 2 * mid() - 12 : 999)) px--; const y2 = y + board(name, px).height * 2 + (small ? 4 : 10)
    up = hang([{ text: name, px, at: () => [mid(), y] }, { text: n(falls, 'FALL', 'FALLS'), px: thin ? 9 : 11, w, at: () => [mid() - w - 4, y2, y + 30] }, { text: n(saves, 'RESCUE', 'RESCUES'), px: thin ? 9 : 11, w, at: () => [mid() + w + 4, y2 + (small ? 0 : 5), y + 30] }]); if (again) for (const [o] of up) o.t = 9
    // the words go under the boards. In a wide window they go in the sky beside the lighthouse. No room for all of them? Your postcard says it too
    const L = 17 * T + 12 - cam.x, beside = VH < 420 && (VW - L - 44) * zoom >= 250, under = small ? y2 + 58 : y2 + 64, fits = Math.floor(((cur.Y(36) - cam.y - 122 - under) * zoom - 28) / 21), only = q => q.filter(Boolean).join('\n')
    wordsAt = beside ? { top: Math.max(84 / zoom, VH * .26), left: L + 44, right: Math.max(8, VW - L - 44 - 320 / zoom) } : VH < 420 && fits < 0 ? { top: 9999 } : small ? { top: under, left: Math.max(6, mid() - 165 / zoom), right: Math.max(6, VW - mid() - 165 / zoom) } : { top: under }
    $('#room small').textContent = beside || VH >= 480 ? only([first, corks_, gift_]) : VH >= 420 ? only([first, !gift_ && corks_, gift_]) : fits < 0 ? only([first, corks_, gift_]) : only([fits > 0 && first, fits > 2 && corks_, fits > 1 && gift_])
  }
  $('#room h1').textContent = lv.name; $('#room b').textContent = 'You made it'; cur.crown()
  const does = (q, t, skin, go) => { const el = $(q); el.disabled = false; label(el, t, '', skin); el.onclick = go }, far = () => two.code && two.ws?.readyState !== 1 // the line dropped: the Room says so
  does('#r-main', 'Another climb', 'pull', () => far() ? goRoom() : menu(true)); does('#r-a', 'Climb it again', 'left', () => far() ? goRoom() : choose(lv)); does('#r-b', two.code ? 'Back to the fire' : 'To your camp', 'left', () => two.code ? goRoom() : goCamp())
  does('#r-card', 'Postcard', 'hold', () => showCard()); screen('summit'); if (!calm) for (const x of [-1, 1]) for (let i = 0; i < 26; i++) bit(11 * T + x * rnd(20, 120), cur.Y(36) - rnd(60, 190), rnd(-30, 30), rnd(-60, 20), rnd(1.4, 2.8), ['#e2525a', '#fff6dc', '#36a08e', '#ffd870'][i % 4], 3, 60, 'leaf'); sfx('cheer')
}

// ---- quick signals, for when you can't hear each other: a word on a small board over your climber
const CALLS = [['I’ll anchor', [0, 7]], ['You anchor', [7, 0]], ['Sorry', [4, 0]], ['Woohoo', []]], CALL = 2.4, voice = [null, null], reach = { id: null, by: null, t: 0 }
let callT = 0
function shout(i, s) { if (ghosts[i]) ghosts[i].wave = 1.2; voice[i] = { s, t: 0, pic: board(CALLS[s][0], 15) }; CALLS[s][1].forEach((k, n) => pluck(k + 12, n * .11, .14)); duo[i].v -= 6; if (s === 3) { sfx('cheer'); shine(duo[i].x, duo[i].y - 50, 12, ['#ffd870', '#f07ca0', '#7df0c0', '#ffffff']) } if (two.on && i !== two.me) buzz([20, 50, 20]) }
function call(s, i = input.me) { openCalls(false); if (cur.scene || stop || two.on && two.stopped) return; if (two.on) { i = two.me; two.send({ k: 'say', s }) } shout(i, s) }
function wave(dt) { voice.forEach((v, i) => { if (!v) return; if ((v.t += dt) > CALL) { voice[i] = null; return } const m = duo[i], p = S.p[i]; if (!p.on || p.hold || p.dead || m.k !== 'idle') return; m.f = v.s === 3 ? `cheer_${m.d}_${(v.t * 15 | 0) % 10}` : `signal_${m.d}_${(v.t * 12 | 0) % 8}` }) }
function drawCalls() { // the boards stay on the glass, and never cover each other. A ghost talks for itself
  const at = duo.map((body, i) => { const v = voice[i], q = ghosts[i], m = q ? { x: q.x, y: Math.min(q.y, cam.y + VH - 6), ox: 0, oy: 0 } : body; if (!v) return null; const w = v.pic.width, h = v.pic.height, e = calm ? 1 : 1 - Math.min(1, v.t / .16); return { v, w, h, x: clamp(m.x + m.ox - cam.x - w / 2, 6, VW - w - 6), y: Math.max(58, m.y + m.oy - cam.y - 62 - h) + (calm ? 0 : e * e * 8), a: clamp(v.t / .1, 0, 1) * clamp((CALL - v.t) / .14, 0, 1) } }), [a, b] = at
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
addEventListener('keydown', e => { const s = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code); if (s >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) s < 4 ? call(s) : two.code ? want(two.me) : (want(0), want(1)) })
for (const b of $('#calls').children) b.addEventListener('click', e => { if (!e.detail) call([...$('#calls').children].indexOf(b)) }) // from a keyboard or a screen reader
const padWas = {}; function padCalls() { if (!input.pads.size) return; for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { const i = input.pads.get('pad' + p.index)?.i, down = [12, 13, 10, 2, 11].map(k => !!p.buttons[k]?.pressed); if (i !== undefined) down.forEach((d, s) => { if (d && !padWas[p.index]?.[s]) s < 4 ? call(s, i) : want(two.code ? two.me : i) }); padWas[p.index] = down } } // on a controller: up, down, press the left stick, X. Press the right one for a hug

// ---- the ghost: whoever dies floats up out of their body. They can fly around the picture, point at things and say a word. Nothing in here touches the climb
const ghosts = [null, null], pings = [null, null], drag = { id: null, i: 0, x: 0, y: 0, t: 0, far: 0 }, spirits = {}, mine = i => !two.on || i === two.me
const PALE = [[34, 44, 92], [104, 138, 204], [172, 214, 246], [226, 246, 255], [255, 255, 255]], MIST = ['#ffffff', '#dcf0fc', '#b0d2ee'], OWN = ['#7df0c0', '#ffd870'] // your own colour, as on the You button
/** a climber's own picture, pale, and gone to mist where the feet were */
function spirit(n, f) {
  if (spirits[n + f]) return spirits[n + f]; const r = ANIM.at[f], c = mk(92, 96), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(IMG[n], r[0], r[1], 92, 96, 0, 0, 92, 96); const im = x.getImageData(0, 0, 92, 96), d = im.data
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const X = i / 4 % 92, y = i / 368 | 0, l = (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) / 255, p = PALE[Math.min(4, l * 6 | 0)]; for (let k = 0; k < 3; k++) d[i + k] = mix(p[k], d[i + k], l < .17 ? 0 : .2); if ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y % 4) * 4 + X % 4] / 16 < (y - 57) / 17) d[i + 3] = 0 }
  x.putImageData(im, 0, 0); return spirits[n + f] = c
}
/** one frame of both ghosts: fly with the arrows, Jump goes up, Hold goes down, Pull points. Or put a finger on the glass: the ghost follows it, and a tap points */
function haunt(dt) {
  duo.forEach((m, i) => {
    const p = S.p[i], o = duo[1 - i]; let q = ghosts[i]
    if (!p.dead || cur.scene) { if (q) { shine(q.x, q.y - 30, 10, MIST); cur.lights = cur.lights.filter(l => l !== q.lamp); ghosts[i] = null; if (drag.i === i) drag.id = null } return }
    if (!q) { if (m.ko < .56) return; q = ghosts[i] = { x: m.x, y: m.y - 6, vx: 0, vy: -150, d: m.d, t: 0, idle: 0, wave: 0, was: true, to: null, home: false, told: '', toldAt: 0, f: `apex_${m.d}_0`, lamp: [m.x, m.y, 120, MOON, .9, { size: calm ? 1 : 0 }] }; cur.lights.push(q.lamp); shine(m.x, m.y - 16, 12, MIST); pluck(24, 0, .1); pluck(28, .12, .08); say(two.on && mine(i) ? 'You’re a ghost now' : `${NAME[i]} is a ghost now`) }
    q.t += dt; q.wave = Math.max(0, q.wave - dt); const me = mine(i), on = a => me && !(two.on && two.stopped) && (two.on ? [0, 1] : [i]).some(k => [...input.on[k][a]].some(s => s !== 'stay')), x = on('right') - on('left'), y = on('hold') - on('jump'), pull = on('pull')
    if (pull && !q.was && q.t > .5) point(i, q.x, q.y - 34); q.was = pull; const held = me && drag.id !== null && drag.i === i && (drag.far > 10 || now - drag.t > .2); if (held) q.to = { x: drag.x + cam.x, y: drag.y + cam.y - 8 }
    let vx = 0, vy = 0; if (x || y) { q.to = null; q.idle = 0; const k = x && y ? 160 : 225; vx = x * k; vy = y * k }
    else if (q.to) { q.idle = 0; const dx = q.to.x - q.x, dy = q.to.y - q.y, l = Math.hypot(dx, dy), v = Math.min(l * 7, me ? 480 : 900); if (l > 1) { vx = dx / l * v; vy = dy / l * v } if (me && !held && l < 5) q.to = null }
    else if (q.t > 1.1 && ((q.idle += dt) > 4 || !me)) { q.home = true; const dx = o.x + (q.x < o.x ? -46 : 46) - q.x, dy = o.y - 34 - q.y, l = Math.hypot(dx, dy) || 1, v = Math.min(l * 2.4, 420); vx = dx / l * v; vy = dy / l * v } // nobody flies it: it keeps your partner company
    if (q.idle < 4 && me) q.home = false; const ease = 1 - Math.exp(-dt * (q.t < 1.1 ? 2.4 : 9)); q.vx += (vx - q.vx) * ease; q.vy += (vy - q.vy) * ease; q.x += q.vx * dt; q.y += q.vy * dt
    if (me) { const [mx, my] = [(lead.x + tail.x) / 2, (lead.y + tail.y) / 2], [l, r, t, b] = two.on ? [mx - 236, mx + 236, my - 330, my + 290] : [cam.x + 24, cam.x + VW - 24, cam.y + 116, cam.y + VH - 6], X = clamp(q.x, Math.max(l, 14), Math.min(r, cur.W * T - 14)), Y = clamp(q.y, t, Math.min(b, cur.H * T)); if (X !== q.x) { q.x = X; q.vx = 0 } if (Y !== q.y) { q.y = Y; q.vy = 0 } }
    const go = Math.hypot(q.vx, q.vy); if (Math.abs(q.vx) > 24) q.d = q.vx > 0 ? 'R' : 'L'; else if (q.home) q.d = o.x > q.x ? 'R' : 'L'; q.f = q.wave > 0 ? `signal_${q.d}_${(q.t * 12 | 0) % 8}` : q.vy < -90 ? `rise_${q.d}_${(q.t * 9 | 0) % 3}` : q.vy > 90 ? `fall_${q.d}_${(q.t * 9 | 0) % 4}` : `apex_${q.d}_${(q.t * 3 | 0) % 2}`
    if (go > 90 && Math.random() < dt * 26) bit(q.x + rnd(-9, 9), q.y - rnd(2, 22), rnd(-14, 14), rnd(-8, 20), rnd(.4, .9), MIST[Math.random() * 3 | 0], 2, 0, 'spark'); q.lamp[0] = q.x; q.lamp[1] = q.y - 32; q.lamp[5].size = Math.min(1, q.t * 2)
    if (me && two.on) { const t = performance.now(), k = q.home ? 'home' : `${Math.round(q.x)},${Math.round(q.y)}`; if (k !== q.told && t - q.toldAt > 110 || t - q.toldAt > 1500) { q.told = k; q.toldAt = t; two.send(q.home ? { k: 'fly' } : { k: 'fly', x: Math.round(q.x), y: Math.round(q.y) }) } }
  })
  pings.forEach((q, i) => { if (q && (q.t += dt) > 3) pings[i] = null }); ghostPad()
}
/** show a spot to the other one: rings, and an arrow that stays for a moment. Off their screen, the arrow waits at the edge */
function point(i, x, y) {
  const q = ghosts[i], me = mine(i); if (!q || pings[i]?.t < .3) return; pings[i] = { x, y, t: 0 }; q.wave = .9; if (Math.abs(x - q.x) > 6) q.d = x > q.x ? 'R' : 'L'; pluck(19, 0, .15); pluck(24, .09, .15)
  if (me && two.on) two.send({ k: 'point', x: Math.round(x), y: Math.round(y) }); if (me) learned('ghost'); else buzz([12, 40, 12])
}
const ghostUnder = () => cur.scene ? -1 : two.on ? ghosts[two.me] ? two.me : -1 : ghosts.findIndex(Boolean)
PIX.m = OWN[0]; const ARROW = ['w', 'm', 'y'].map(c => tiny(['..kkkkk..', '..kwcck..', '..kwcck..', 'kkkwcckkk', '.kwcccck.', '..kwcck..', '...kck...', '....k....'].map(r => r.replace(/c/g, c))).R) // white, Fox, Otter
const arrow = (x, y, turn = 0, pic = ARROW[0]) => { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(turn * Math.PI / 2); g.drawImage(pic, -9, -16, 18, 16); g.restore() } // its tip is at x, y
function drawGhosts() {
  ghosts.forEach((q, i) => { if (!q) return; const pic = spirit(cast[i], q.f), X = Math.round(clamp(q.x - cam.x, 20, VW - 20)) - 46, Y = Math.round(clamp(q.y - cam.y, 116, VH - 2) + (calm ? 0 : Math.sin(q.t * 2.6) * 3)) - 76, a = clamp(q.t / .5, 0, 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * (.34 + (calm ? 0 : .06 * Math.sin(q.t * 3))); g.drawImage(MOON, X + 46 - 44, Y + 42 - 44, 88, 88); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * .95
    for (let r = 14; r < 76; r += 2) { const u = clamp((r - 46) / 30, 0, 1); g.drawImage(pic, 0, r, 92, 2, X + Math.round(((calm ? 0 : Math.sin(q.t * 6 - r * .2) * 4) - clamp(q.vx * .06, -14, 14)) * u * u), Y + r, 92, 2) } })
  pings.forEach((q, i) => { if (!q) return; const x = q.x - cam.x, y = q.y - cam.y, X = clamp(x, 16, VW - 16), Y = clamp(y, 74, VH - 18), off = Math.abs(x - X) > 14 || Math.abs(y - Y) > 14, turn = !off ? 0 : Math.abs(x - X) > Math.abs(y - Y) ? x > X ? 3 : 1 : y > Y ? 0 : 2; g.globalAlpha = clamp((3 - q.t) * 3, 0, 1)
    if (!off) for (const s of calm ? [.45] : [q.t, q.t - .28, q.t - 1.2, q.t - 1.48]) { if (s < 0 || s > 1) continue; const R = 5 + (1 - (1 - s) ** 3) * 29, a = g.globalAlpha; for (const [w, c] of [[4, '#1a1424'], [2, OWN[i]]]) { g.fillStyle = c; g.globalAlpha = a * (calm ? 1 : 1 - s ** 3) * (w > 2 ? .7 : 1); for (let k = 0; k < 72; k++) g.fillRect(Math.round((X + Math.cos(k / 72 * 6.283) * R) / 2) * 2 - w / 2, Math.round((Y + Math.sin(k / 72 * 6.283) * R) / 2) * 2 - w / 2, w, w) } g.globalAlpha = a }
    const hop = calm ? 0 : Math.abs(Math.sin(q.t * 5)) * 7, [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][turn]; arrow(X + dx * (off ? hop - 8 : hop + 8), Y + dy * (off ? hop - 8 : hop + 8), turn, ARROW[i + 1]) }); g.globalAlpha = 1
}
// a ghost's buttons: Hold becomes down, and Pull becomes a pointing hand. Made from the marks and faces of the drawn ones
function mixed(skin, m, flip) { const c = mk(120, 58), x = c.getContext('2d'), low = mk(26, 26), y = low.getContext('2d'); if (flip) { y.translate(0, 26); y.scale(1, -1) } y.drawImage(m, 0, 0); const dim = mk(26, 26), z = dim.getContext('2d'); z.drawImage(low, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#14223a'; z.fillRect(0, 0, 26, 26)
  x.drawImage(SKIN[skin], 0, 0); for (const f of [0, 1]) { x.drawImage(SKIN[skin], f * 60 + 14, 0, 1, 58, f * 60 + 15, 0, 30, 58); x.globalAlpha = .45; x.drawImage(dim, f * 60 + 17, 15 + f * 5); x.globalAlpha = 1; x.drawImage(low, f * 60 + 17, 13 + f * 5) } return c }
let padIs = ''; function ghostPad() { const is = ghosts[input.me] ? 'ghost' : 'body'; if (is === padIs) return; padIs = is; for (const [act, art, name] of is === 'ghost' ? [['hold', FACE.down, 'Fly down'], ['pull', FACE.point, 'Point']] : [['hold', PADS.hold, 'Hold'], ['pull', PADS.pull, 'Pull']]) { const b = $(`.key[data-act=${act}]`); b.style.backgroundImage = `url(${art.toDataURL?.() ?? art})`; b.setAttribute('aria-label', name) } }
const FACE = {}

// ---- wooden signs that teach a move at the moment you first need it, and never again once you've done it
const LESSON = { hold: ['hold', 'HOLD', 'be the anchor'], pull: ['pull', 'PULL', 'bring them up'], swing: ['left', 'SWING', 'left, then right'], launch: ['jump', 'JUMP', 'as they swing up'], grab: ['hold', 'HOLD', 'grab it in the air'], ghost: ['point', 'POINT', 'tap to show a spot'] }
const KEYCAP = { hold: 'S↓', pull: 'E.', left: 'A←', right: 'D→', jump: 'W↑', point: 'E.' }, noPad = matchMedia('(hover:hover) and (pointer:fine)'), knows = (() => { try { return JSON.parse(store('climb-knows')) || {} } catch { return {} } })()
const sign = { id: '', i: 0, t: 0, out: 0, next: '', nextT: 0, gone: 0, miss: 0, rest: {}, times: {}, pic: null, key: '' }, feel = [0, 1].map(() => ({ hung: 0, reel: 0, peak: 0, lock: 0, held: 0, grip: 0, let: 0 }))
function learned(id) { if (knows[id]) return; knows[id] = 1; keep('climb-knows', JSON.stringify(knows)); if (sign.id !== id || sign.out) return; sign.out = .001; const y = signY() + 36; shine(VW / 2 + cam.x, y + cam.y, 18, ['#ffd870', '#fff6dc', '#7df0c0']); for (const [n, k] of [12, 16, 19, 24].entries()) pluck(k, n * .07, .12) }
/** how far it is from this climber to the edge of a deep drop, up to 58 pixels */
function brink(p) { for (let d = 10; d < 60; d += 8) for (const s of [1, -1]) if ([-10, 6, 30, 54, 78].every(y => !cur.G.at(p.x + s * d, p.y + y))) return d; return 99 }
/** what would help right now: a lesson, and the climber who needs it. Hold comes first, then Pull, Swing and Jump */
const fresh = id => !knows[id] && !(sign.rest[id] > now) && (sign.times[id] ?? 0) < 5
function need() {
  const P = S.p, G = cur.G; for (const i of [0, 1]) if (ghosts[i] && ghosts[i].t > 1.4 && mine(i) && fresh('ghost')) return ['ghost', i]
  for (const i of [0, 1]) { const p = P[i], o = P[1 - i], f = feel[i]; if (p.dead || p.hold !== 1 || f.hung < .7) continue; if (fresh('pull')) { if (f.hung > 1 && mine(i)) return ['pull', i] } else if (o.dead) continue; else if (fresh('swing') && mine(1 - i)) return ['swing', 1 - i]; else if (fresh('launch') && f.peak > 215 && mine(i)) return ['launch', i] }
  if (P.some(p => p.dead) || done) return null
  if (fresh('hold') && P.every(p => p.on && !p.hold)) { const [a, b] = P.map(brink), i = a > b ? 0 : 1; if ((Math.min(a, b) < 60 || now < sign.miss) && mine(i)) return ['hold', i] } // at a deep edge, or after one of you just dragged the other down
  if (fresh('grab')) for (const i of [0, 1]) { const p = P[i]; if (!p.hold && mine(i) && (G.rings.some(r => (r.who < 0 || r.who === i) && Math.abs(r.x - p.x) < 60 && p.y - r.y > 40 && p.y - r.y < 140) || G.knots.some(k => Math.abs(k.x - p.x) < 60 && p.y - k.y - k.r > 40 && p.y - k.y - k.r < 140) || [-24, 0, 24].some(d => G.net(p.x + d, p.y - 60)))) return ['grab', i] }
  return null
}
function teach(dt) {
  if (cur.scene || !dt) { sign.id = ''; lit(''); return }
  S.p.forEach((p, i) => { const o = S.p[1 - i], f = feel[i], hung = !!p.hold && PX.hangs(cur.G, S, 1 - i), was = f.hung > 0 // watch what your hands already know
    if (p.dead) { Object.assign(f, { hung: 0, reel: 0, peak: 0, held: 0 }); return }
    if (hung) { f.hung += dt; f.held = p.hold; f.let = 0; if (f.lock && S.lock && S.lock < f.lock) f.reel += f.lock - S.lock; f.lock = S.lock || PX.FEEL.rope; f.peak = Math.max(f.peak - dt * 90, Math.hypot(o.vx, o.vy)); if (f.hung > .5 && p.hold === 1 && mine(i)) learned('hold'); if (f.reel > T && mine(i)) learned('pull'); if (f.hung > .4 && Math.abs(o.vx) > 240 && !o.dead && mine(1 - i)) learned('swing') }
    else { if (was && f.held === 1 && !p.hold && !p.on && p.vy < -200 && mine(i)) learned('launch'); f.let += dt; if (f.let > .12 || !was) Object.assign(f, { hung: 0, reel: 0, peak: 0, lock: 0 }) }
    if (cur.carts?.length && !knows.cart && mine(i) && sayT <= 0 && p.on && cur.carts.some(c => Math.abs(c.y - p.y) < 90 && Math.abs(c.x - p.x) < 200)) { say('The trolley comes and goes. Hop on together', 4); learned('cart') }
    if (p.ice && !knows.kelp && mine(i) && sayT <= 0) { say('Wet kelp. Hold stops the slide', 4); learned('kelp') }
    if (p.on && !p.hold && !o.on && !o.hold && o.y > p.y + 40 && PX.gap(cur.G, S) > PX.FEEL.rope - 4) sign.miss = now + 12
    if (p.hold > 1) { if ((f.grip += dt) > .3 && mine(i)) learned('grab') } else f.grip = 0 })
  const w = paused ? null : need(), id = w?.[0] ?? ''; if (id && id !== sign.next) { sign.next = id; sign.nextT = 0 } sign.nextT = id ? sign.nextT + dt : Math.max(0, sign.nextT - dt / 2) // a moment's jump doesn't start the wait again
  if (sign.id) { sign.t += dt; sign.gone = id === sign.id ? 0 : sign.gone + dt; if (sign.out) { if ((sign.out += dt) > .5) sign.id = '' } else if (sayT > 0 && sign.t > .3 || note_ || offerT > 0 || callT > 0 && short()) sign.out = .001; else { const old = sign.t > 14; if (old || sign.gone > 1 && sign.t > 2) { sign.out = .001; sign.rest[sign.id] = now + (old ? 25 : 10); sign.times[sign.id] = (sign.times[sign.id] ?? 0) + (old ? 1 : .5) } } } // it leaves you in peace for a while
  if (!sign.id && id && sign.nextT > (id === 'launch' ? .25 : .7) && sayT <= 0 && offerT <= 0 && !note_) { Object.assign(sign, { id, i: w[1], t: 0, out: 0, gone: 0 }); sign.pic = signPic(id, w[1]); sfx('boop') }
  lit(sign.id && !sign.out && (two.on || input.me === sign.i) ? LESSON[sign.id][0] : '')
}
/** make the real button under your thumb glow too */
function lit(k) { if (k === sign.key) return; sign.key = k; const on = k === 'left' ? ['left', 'right'] : k === 'point' ? ['pull'] : [k]; for (const b of document.querySelectorAll('.key[data-act]')) b.classList.toggle('teach', on.includes(b.dataset.act)) }
function face(k, i) { // the button on the sign: the real one, or a key when there are no touch buttons
  if (!noPad.matches) return FACE[k]; const id = `key-${k}${two.on ? 0 : i}`, skin = { right: 'left', point: 'pull' }[k] ?? k; if (FACE[id]) return FACE[id]; const w = ink([...KEYCAP[k]][two.on ? 0 : i], 25), c = mk(26, 26); burn(c.getContext('2d'), w, Math.round(13 - w.w / 2), Math.round(12 - w.h / 2), '', '#fffbee'); return FACE[id] = mixed(skin, c)
}
/** two broad boards nailed together, in the colours of the drawn planks */
function broad(w, h) {
  const c = mk(w, h), x = c.getContext('2d'), box = (col, ...r) => { x.fillStyle = col; x.fillRect(...r) }, cut = h * .53 | 0
  for (const [y, k, l, r] of [[2, cut - 2, 0, w - 3], [cut - 1, h - cut + 1, 2, w]]) { box('#1f1527', l + 1, y, r - l - 2, k); box('#1f1527', l, y + 1, r - l, k - 2); box('#e0b078', l + 1, y + 1, r - l - 2, k - 6); box('#f0c890', l + 1, y + 1, r - l - 2, 1); box('#a16746', l + 1, y + k - 5, r - l - 2, 4)
    for (let i = 0; i < 26; i++) { const n = 4 + spot(i, y, 5) * 11 | 0, X = l + 4 + spot(i, y, 1) * (r - l - 12 - n) | 0, Y = y + 3 + spot(i, y, 2) * (k - 11) | 0; box('#c9935f', X, Y, n, 1); if (i % 3 === 0) box('#c9935f', X + 2, Y + 1, n - 4, 1) } for (const X of [r - 8, l + 5]) for (const Y of [y + 5, y + k - 11]) { box('#586076', X, Y, 2, 2); box('#a8b0c4', X, Y, 1, 1) } }
  box('#5d3736', 3, h - 3, w - 4, 2); for (const X of [13, w - 18]) { box('#1f1527', X - 1, 0, 7, 7); box('#f3dda9', X, 1, 5, 5); box('#be9c68', X, 4, 5, 2) } return c
}
const signY = () => short() ? 6 : 64
function signPic(id, i) { const [, big, small] = LESSON[id], a = ink(big, 23), b = ink(two.on || id === 'ghost' ? small : `${NAME[i]}: ${small}`, 13), w = Math.max(a.w, b.w), c = broad(w + 96, 70), x = c.getContext('2d'); burn(x, a, 79, 11); burn(x, b, 79, 46 - (b.h >> 1), ''); return c }
function drawSign() {
  if (!sign.id) return; const c = sign.pic, w = c.width, h = c.height, t = sign.t, o = sign.out, X = Math.round((VW - w) / 2), Y = signY(), y = Math.round(calm ? Y : o ? Y - (Y + h + 8) * Math.min(1, o / .32) ** 2 : Y - (Y + h + 8) * Math.exp(-7 * t) * Math.cos(9 * t)); if (calm) g.globalAlpha = o ? clamp(1 - o * 4, 0, 1) : clamp(t * 5, 0, 1)
  g.fillStyle = 'rgba(255,255,255,.5)'; for (const q of [15, w - 16]) g.fillRect(X + q, 0, 1, Math.max(0, y + 1)); g.drawImage(c, X, y)
  const k = LESSON[sign.id][0], beat = t % (k === 'jump' || k === 'point' ? .9 : k === 'left' ? 1.4 : 2), down = !calm && (k === 'jump' || k === 'point' ? beat < .25 : k === 'left' ? beat % .7 < .45 : beat < 1.45); g.drawImage(face(k === 'left' && beat >= .7 ? 'right' : k, sign.i), down ? 60 : 0, 0, 60, 58, X + 12, y + 5, 60, 58)
  if (sign.id !== 'ghost' && !o) { const m = duo[sign.i]; arrow(m.x + m.ox - cam.x, m.y + m.oy - cam.y - 64 - (calm ? 0 : Math.abs(Math.sin(t * 4)) * 6)) } g.globalAlpha = 1
}

// ---- stuck? After a few falls or a few minutes on one stretch, a quiet way past it. Online it takes both of you
let offerT = 0, offerIs = '', stuckWas = 0
const taleNow = () => two.on ? two.link.M : { ...cur.tale, lit: cur.G.fires.map(f => fireAt(f)?.lit) }, fireAt = ([x, y]) => cur.fires.find(f => Math.abs(f.x - x) < 4 && Math.abs(f.y - y) < 4)
function canSkip() { if (!cur || cur.scene || done || two.on && two.V?.done) return -1; const M = taleNow(); return M.N.stuck >= STUCK ? ahead(M) : -1 }
function skipWords(f) { const F = cur.G.F, q = cur.G.fires[f], end = F && q[0] === F[0] && q[1] === F[1], where = end ? 'to the end' : 'to the next campfire', o = NAME[1 - two.me], mine = two.on && two.asks[two.me], theirs = two.on && two.asks[1 - two.me]; return mine ? [`Asked ${o}`, 'You both have to want it', 'left'] : theirs ? [`${o} wants to skip`, `Press to go ${where}`, 'hold'] : ['Skip ahead', where, 'left'] }
function offer(dt) {
  const f = canSkip(), N = cur.scene ? null : taleNow().N; if (N) { if (N.stuck > stuckWas && f >= 0) offerT = 9; stuckWas = N.stuck } offerT = f < 0 ? 0 : Math.max(0, offerT - (note_ ? 0 : dt))
  const on = offerT > 0 && !paused && !callT && !note_ && !(two.on && two.stopped), w = f >= 0 ? skipWords(f) : null, is = w ? w.join() : ''; if (is !== offerIs) { offerIs = is; if (w) for (const b of [$('#offer'), $('#p-skip')]) label(b, ...w); $('#p-skip').hidden = !w; fitWide() }
  if ($('#offer').classList.contains('on') !== on) { $('#offer').classList.toggle('on', on); $('#offer').inert = !on }
}
function skipOn() { const f = canSkip(); if (f < 0) return; if (two.on) { if (!two.asks[two.me]) two.send({ k: 'skip' }); return } campfire = fireAt(cur.G.fires[f]); campfire.lit = campfire.known = 1; onward(cur.tale.N); if (tape.now) tape.now.skips++; stuckWas = 0; stop = false; sheet(false); back('Skipped ahead') }
$('#offer').addEventListener('pointerup', e => { if ($('#offer').contains(document.elementFromPoint(e.clientX, e.clientY))) skipOn() }); $('#offer').addEventListener('click', e => { if (!e.detail) skipOn() })

// ---- Pause: a sheet that slides up from the bottom, and leaves the same way
let paused = false, pausedAt = 0
{ const w = 2 * Math.PI / .3, o = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * .42; o.push((1 - (1 + w * t) * Math.exp(-w * t)).toFixed(3)) } o[24] = 1; document.documentElement.style.setProperty('--spring', `linear(${o})`) } // damping 1, response .3
function sheet(on, title) { if (on && !paused) pausedAt = performance.now(); paused = on; $('#sheet').classList.toggle('on', on); $('#sheet').inert = !on; openCalls(false); if (!on) return; $('#help2').hidden = $('#p-report').hidden = true; $('#sheet>div').scrollTop = 0; $('#sheet h2').textContent = title; label($('#p-fire'), (two.on ? two.V.fire >= 0 : campfire) ? 'Back to the campfire' : 'Back to the start'); fitWide(); $('#sheet').focus({ preventScroll: true }) }
function pause() { if (cur.scene || paused) return; if (two.on) { two.mine = true; two.send({ k: 'pause' }) } else stop = true; input.settle(); sheet(true, level.name); look(6e4) }
function resume() { if (!paused) return; if (two.on) { two.mine = false; return two.send({ k: 'resume' }) } stop = false; input.settle(); sheet(false) } // online, the sheet leaves when the room says go
$('#p-go').onclick = resume; $('#p-fire').onclick = () => { if (two.on) two.send({ k: 'give' }); else { stop = false; if (!done) back(campfire ? 'Back to the campfire' : 'Back to the start') } resume() } // you’ve just made it? Then the summit is where you’re going
$('#p-skip').onclick = skipOn; $('#p-other').onclick = () => { sheet(false); menu(true) }; $('#p-leave').onclick = () => { sheet(false); stop = false; goStart() }; /** the small pictures in Help: the marks from the buttons, and things from the climb */
function helpPics() {
  if (helpPics.done) return; helpPics.done = true; const box = (w, h, put_) => { const c = mk(w, h); put_(c.getContext('2d')); return c }, pics = { hold: stamp('hold'), pull: stamp('pull'), jump: stamp('jump'), ghost: headOf(0, false, true), say: stamp('signal'), keys: stamp('left'), me: headOf(0, true), hug: box(26, 22, x => { x.imageSmoothingEnabled = false; x.drawImage(HEARTS[1], 0, 0, 26, 22) }), note: box(22, 32, x => x.drawImage(IMG['props/bottle_spin'], 7, 2, 22, 36, 0, 0, 22, 32)), far: box(44, 36, x => x.drawImage(IMG['props/rope_coil'], 0, 0)), cart: box(34, 30, x => { const r = (c, ...q) => { x.fillStyle = c; x.fillRect(...q) }; r('#d8a850', 0, 23, 34, 3); r('#8a6a3c', 0, 26, 34, 2); r('#1a1424', 3, 7, 28, 10); r('#8a5a3c', 4, 8, 26, 8); r('#e0b080', 4, 8, 26, 2); for (const q of [4, 27]) r('#ffe2a0', q, 8, 3, 8); for (const q of [7, 20]) { r('#1a1424', q, 15, 8, 8); r('#c8923c', q + 1, 16, 6, 6); r('#ffe9b0', q + 3, 18, 2, 2) } }) }
  for (const li of document.querySelectorAll('#help2>li,#news li')) { const k = li.dataset.pic; li.firstElementChild.style.backgroundImage = k === 'camp' ? flame() : `url(${pics[k].toDataURL()})` }
}
$('#p-help').onclick = () => { helpPics(); const on = $('#help2').hidden; $('#help2').hidden = !on; $('#p-report').hidden = !on || !tape.has(); $('#sheet>div').scrollTop = 0 }
for (const b of [$('#p-report'), $('#m-report')]) b.onclick = () => tape.copy(b)
$('#p-notes').onclick = () => openNotes(true)
let tapOn = store('climb-tap') === '1'; const flip = (el, on) => { el.setAttribute('aria-checked', on) }; flip($('#p-tap'), tapOn); $('#p-tap').onclick = () => { tapOn = !tapOn; keep('climb-tap', tapOn ? '1' : ''); flip($('#p-tap'), tapOn); sfx('boop'); buzz(8) }
addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && cur && (!cur.scene || opened_())) stepBack() }) // the same as Back
/** what lies under an open page can't be reached with Tab, or by a screen reader. A page takes the focus when it opens, and gives it back to the button that opened it. The top one comes first */
const LAYERS = ['#door', '#news', '#card', '#notes', '#album', '#cast', '#type', '#menu', '#sheet']; let beneath = []
function cover() {
  const open = LAYERS.filter(q => $(q).classList.contains('on')), top = open[0], page = top && top !== '#sheet', from = document.activeElement
  for (const q of open) if (!beneath.some(u => u[0] === q)) beneath.push([q, from?.matches(':focus-visible') && !$(q).contains(from) ? from : null])
  for (const q of ['#stage', '#dock', '#pad', ...LAYERS.slice(1, 8)]) $(q).inert = !!page && q !== top; $('#sheet').inert = top !== '#sheet'
  const gone = beneath.filter(u => !open.includes(u[0])); beneath = beneath.filter(u => open.includes(u[0])); const to = gone.map(u => u[1]).find(el => el?.isConnected && !el.closest('[inert]') && el.offsetWidth)
  if (to) to.focus({ preventScroll: true }); else if (page && !$(top).contains(document.activeElement)) $(top).focus({ preventScroll: true })
}
$('#looks').onclick = () => openCast(true); $('#cast header button').onclick = () => openCast(false)
for (const q of LAYERS) { $(q).tabIndex = -1; new MutationObserver(cover).observe($(q), { attributeFilter: ['class'] }) }
/** a quiet notice over the glass while the game stands still. call: with a button that rings your partner */
function held(text, sub = '', call = false) { $('#held').classList.toggle('on', !!text); if (text) { $('#held b').textContent = text; $('#held small').textContent = sub } const b = $('#h-call'), was = b.hidden; b.hidden = !text || !call; if (!b.hidden) { two.callButton(b); if (was) fitWide() } }
$('#s-same').onclick = () => menu(true); $('#s-two').onclick = () => two.enter(store('climb-room') ?? '')

// ---- a postcard from the summit: the scene as it is right now, on paper, with the level's name, the falls, the rescues and today's date
const PAPER = ['#fbf3df', '#e9dcbc', '#c9b48c'], PENCIL = '#3b2a3a', card = { of: null, blob: null, url: '' }
function sceneCard(w, h) { // the summit without its boards, at any size
  const b = cur, keep = [VW, VH, cam.x, cam.y, scene, g, light, good, b.things, b.over, veil]; VW = w; VH = h; cam.x = 13.4 * T - w / 2; cam.y = b.Y(36) - h + 54; scene = mk(w, h); g = scene.getContext('2d'); light = mk(w / 4 + 2, h / 4 + 2); good = 0; b.things = b.things.filter(o => o.n !== 'board'); b.over = null
  draw(now); const c = scene; [VW, VH, cam.x, cam.y, scene, g, light, good, b.things, b.over, veil] = keep; return c
}
function postcard({ name, falls, saves, got = 0, of = 0, at, cast: both }, scene, size = 3) {
  const duet = duetOf({ cast: both })
  const W = 360, H = 450, m = 14, pw = W - 2 * m, ph = 318, a = mk(W, H), x = a.getContext('2d'), n = (k, one, many) => `${k || 'No'} ${k === 1 ? one : many}`, write = (text, px, X, Y, most, c = PENCIL) => { let k = ink(text, px); while (k.w > most && px > 9) k = ink(text, --px); burn(x, k, X, Y, '', c); return k }
  x.fillStyle = PAPER[0]; x.fillRect(0, 0, W, H); x.fillStyle = PAPER[1]; for (let i = 0; i < 700; i++) x.fillRect(spot(i, 1, 3) * W | 0, spot(i, 2, 4) * H | 0, 1 + (i & 1), 1); x.fillStyle = PAPER[2]; for (const q of [[0, 0, W, 2], [0, H - 2, W, 2], [0, 0, 2, H], [W - 2, 0, 2, H]]) x.fillRect(...q)
  x.fillStyle = PENCIL; x.fillRect(m - 2, m - 2, pw + 4, ph + 4); x.drawImage(scene ?? sceneCard(pw, ph), m, m)
  let px = 23, b = board(name.toUpperCase(), px); while (b.width * 2 > pw - 24 && px > 9) b = board(name.toUpperCase(), --px); const bx = Math.round(W / 2 - b.width), by = m + 26; x.fillStyle = 'rgba(255,255,255,.6)'; for (const q of [12, b.width * 2 - 13]) x.fillRect(bx + q, m, 1, 30); x.imageSmoothingEnabled = false; x.drawImage(b, bx, by, b.width * 2, b.height * 2)
  const y = m + ph + 16; write(`${n(falls, 'fall', 'falls')}, ${n(saves, 'rescue', 'rescues')}`.replace(', N', ', n'), 21, m + 4, y, 226); write(got ? `on one rope, ${got} of ${of} bottles` : 'on one rope', 16, m + 4, y + 29, 220, '#7a5a6a'); write(new Date(at ?? Date.now()).toLocaleDateString(TONGUE, { day: 'numeric', month: 'long', year: 'numeric' }), 18, m + 4, y + 53, 236, PENCIL)
  const sx = W - m - 66, sy = m + ph + 12, sw = 62, sh = 76; x.fillStyle = PAPER[2]; x.fillRect(sx + 2, sy + 2, sw, sh); x.fillStyle = '#fffdf4'; x.fillRect(sx, sy, sw, sh); x.fillStyle = PAPER[0]; for (let i = 0; i < sw; i += 6) { x.fillRect(sx + i + 1, sy, 3, 2); x.fillRect(sx + i + 1, sy + sh - 2, 3, 2) } for (let i = 2; i < sh; i += 6) { x.fillRect(sx, sy + i + 1, 2, 3); x.fillRect(sx + sw - 2, sy + i + 1, 2, 3) } // a stamp, with its little teeth
  x.drawImage(IMG.sky, 120, 700, sw - 12, sh - 12, sx + 6, sy + 6, sw - 12, sh - 12); for (const [who, dx] of [[duet[0], -11], [duet[1], 13]]) { const r = ANIM.at[`idle_${dx < 0 ? 'R' : 'L'}_0`]; x.save(); x.beginPath(); x.rect(sx + 6, sy + 6, sw - 12, sh - 12); x.clip(); x.drawImage(IMG[who], r[0], r[1], 92, 96, sx + sw / 2 + dx - 46, sy + sh - 6 - (dx < 0 ? 62 : 60) - 12 + 0, 92, 96); x.restore() }
  x.fillStyle = 'rgba(59,42,58,.62)'; const cx = sx - 15, cy = sy + 24; for (const R of [21, 17]) for (let k = 0; k < 120; k++) x.fillRect(Math.round(cx + Math.cos(k / 120 * 6.283) * R), Math.round(cy + Math.sin(k / 120 * 6.283) * R), 1, 1); for (let l = 0; l < 4; l++) for (let k = 0; k < 46; k++) x.fillRect(cx + 21 + k, Math.round(cy - 9 + l * 6 + Math.sin(k * .32) * 1.6), 1, 1); burn(x, ink('TOP', 13), cx - 12, cy - 5, '', 'rgba(59,42,58,.62)') // and a postmark
  const big = mk(W * size, H * size), z = big.getContext('2d'); z.imageSmoothingEnabled = false; z.drawImage(a, 0, 0, W * size, H * size); return big
}
async function showCard(kept) {
  const c = kept ? postcard(kept, atTheTop(kept.id, duetOf(kept))) : postcard(card.of), from = cur; card.what = kept ?? card.of; card.kind = 'postcard.png'; $('#c-burn').hidden = true; $('#card p').className = ''; $('#card p').textContent = 'You can also press and hold the picture.'; card.blob = await new Promise(ok => c.toBlob(ok, 'image/png')); URL.revokeObjectURL(card.url); $('#card img').src = card.url = URL.createObjectURL(card.blob); $('#card img').alt = `A postcard from ${card.what.name}`; if (cur !== from) return
  label($('#c-save'), canSend() ? 'Send or save' : 'Save it', '', 'hold'); label($('#c-close'), 'Back', '', 'left'); $('#card').classList.add('on'); fitWide(); sfx('leaves'); punch = .6
}
const cardFile = () => new File([card.blob], `${card.what.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'climb'}-${card.kind}`, { type: card.blob.type }), canSend = () => { try { return matchMedia('(any-pointer:coarse)').matches && !!navigator.canShare?.({ files: [cardFile()] }) } catch { return false } }
async function sendCard() {
  if (canSend()) try { await navigator.share({ files: [cardFile()] }); return } catch (e) { if (e.name === 'AbortError') return }
  const a = document.createElement('a'); a.href = card.url; a.download = cardFile().name; document.body.append(a); a.click(); a.remove(); $('#card p').textContent = 'Saved. Not there? Press and hold the picture.'; $('#card p').className = 'done'
}
$('#c-save').onclick = sendCard; $('#c-close').onclick = () => { $('#card').classList.remove('on') }

// ---- how far you've come: a rope at the edge of the glass, with a knot for every campfire and both your heads beside it
ear = () => { const [a, z] = tall.ends; return [cur.scene || !tall.at ? 0 : clamp(((tall.at[0] + tall.at[1]) / 2 - a) / (z - a || 1), 0, 1), cur.scene ? 0 : S.p.some(p => p.dead) ? 2 : S.p.some((_, i) => PX.hangs(cur.G, S, i)) ? 1 : 0] }
const tall = { at: null, to: [0, 0], knots: [], ends: [0, 1], pad: 0 }, HEAD = { fox: [28, 19, 32, 38], otter: [29, 31, 32, 28], robin: [31, 28, 30, 31], kit: [32, 28, 32, 33] }, heads = {}
/** a climber's head, cut out of the drawn one, looking left. small: every second pixel, with a dark edge around it. pale: for a ghost */
function headOf(i, small, pale) {
  const n = cast[i], key = `${n}${!!small}${!!pale}`; if (heads[key]) return heads[key]; const [x, y, w, h] = HEAD[n], r = ANIM.at.idle_L_0, a = mk(w, h), q = a.getContext('2d', { willReadFrequently: true }); pale ? q.drawImage(spirit(n, 'idle_L_0'), -x, -y) : q.drawImage(IMG[n], r[0] + x, r[1] + y, w, h, 0, 0, w, h); if (!small) return heads[key] = a
  const d = q.getImageData(0, 0, w, h).data, W = w / 2, H = h / 2, c = mk(W + 2, H + 2), z = c.getContext('2d'), at = (X, Y) => (Y * 2 * w + w + X * 2) * 4, on = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && d[at(X, Y) + 3] > 99
  for (let Y = -1; Y <= H; Y++) for (let X = -1; X <= W; X++) { const k = at(X, Y); if (on(X, Y)) z.fillStyle = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`; else if (Y < H && (on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1))) z.fillStyle = '#1a1424'; else continue; z.fillRect(X + 1, Y + 1, 1, 1) } return heads[key] = c
}
function climbed(dt) {
  const W = cur.tale.W; if (cur.scene || W.path.length < 2 || W.fires.length < 3) { tall.at = null; return } // Practice is a playground, without a top
  const far = p => progress(W, p.x, p.y), sure = S.p.map((p, i) => p.on || p.hold || PX.hangs(cur.G, S, i) ? far(p) : null)
  if (!tall.at) { tall.to = S.p.map(far); tall.at = tall.to.slice(); tall.ends = [progress(W, ...W.A), progress(W, ...W.F)]; tall.knots = W.way.map(k => ({ u: progress(W, ...W.fires[k]), f: fireAt(W.fires[k]), size: 0, v: 0 })); for (const k of tall.knots) if (k.f?.lit) k.size = 1 }
  tall.at.forEach((u, i) => { tall.to[i] = sure[i] ?? tall.to[i]; tall.at[i] = u + (tall.to[i] - u) * (1 - Math.exp(-dt * 5)) }); for (const k of tall.knots) { const on = k.f?.lit ? 1 : 0; if (on && !k.size) k.v = 12; k.v += ((on - k.size) * 160 - k.v * 11) * dt; k.size = Math.max(0, k.size + k.v * dt) }
}
/** the touch buttons can lie over the bottom of the glass, on a phone held sideways. The rope ends above them */
function padTop() { const a = $('#pad').getBoundingClientRect(), b = $('#glass').getBoundingClientRect(); tall.pad = a.height ? Math.max(0, (b.bottom - a.top) / zoom) : 0 }
function drawTall() {
  if (!tall.at || act) return; const top = 62, low = Math.round(VH - Math.max(20, tall.pad + 6)), len = low - top, x = VW - 14, [a, z] = tall.ends; if (len < 70) return; const Y = u => Math.round(low - clamp((u - a) / (z - a || 1), 0, 1) * len)
  const near = duo.some(m => m.x - cam.x > VW - 52 && m.y - cam.y > top - 20 && m.y - cam.y < low + 60); tall.see = (tall.see ?? 1) + ((near ? .3 : 1) - (tall.see ?? 1)) * .1; g.globalAlpha = tall.see // it steps back when one of you climbs behind it
  g.fillStyle = '#1a1424'; g.fillRect(x - 2, 0, 5, low + 9); for (let y = 0; y < low + 8; y += 4) { g.fillStyle = '#a88458'; g.fillRect(x - 1, y, 3, 4); g.fillStyle = '#f0d9a2'; g.fillRect(x - 1, y + 1, 2, 1) } g.fillStyle = '#a88458'; g.fillRect(x - 3, low + 7, 2, 3); g.fillRect(x + 2, low + 7, 2, 3); g.fillStyle = '#f0d9a2'; g.fillRect(x, low + 8, 1, 3)
  for (const k of tall.knots) { const y = Y(k.u), s = clamp(k.size, 0, 1.6), r = 4 + (k.size > 1.05 ? 1 : 0); if (s > .05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = tall.see * Math.min(1, s) * .8; const w = 15 * s; g.drawImage(WARM, x - w, y - w, w * 2 + 1, w * 2 + 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = tall.see }
    const [c, dark, hi] = s > .5 ? ['#ff9a3c', '#d9622c', '#ffe39a'] : ['#b9a58a', '#85745f', '#dccdb2']; g.fillStyle = '#1a1424'; g.fillRect(x - r - 1, y - r + 1, r * 2 + 3, r * 2 - 1); g.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1); g.fillStyle = c; g.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); g.fillStyle = dark; g.fillRect(x - r, y + 1, r * 2 + 1, r - 1); g.fillStyle = hi; g.fillRect(x - r + 1, y - r + 2, 3, 2) }
  const ys = tall.at.map(Y), close = Math.abs(ys[0] - ys[1]) < 17; for (const i of [1, 0]) { const h = headOf(i, true, S.p[i].dead), X = x - 8 - h.width - (close && i === 0 ? 15 : 0), y = ys[i]; if (!close || i) { g.fillStyle = '#1a1424'; g.fillRect(x - 8, y, 4, 1) } g.drawImage(h, X, y - (h.height >> 1)) } g.globalAlpha = 1
}

// ---- bottles with notes in them. Reach one and it opens, for both of you. In a room the notes live there; on one screen they stay on this phone
/** an opened bottle stands still, without its cork and its letter: frame 12 of the drawn one shows the plain side */
function bottle(o, time) { if (!o.open) return sprite(o, time); if (vis(o.x - 18, o.y - 34, 36, 40)) g.drawImage(IMG[o.n], 432, 12, 36, 28, Math.round(o.x - 18 - cam.x), Math.round(o.y - 22 + o.hop - cam.y), 36, 28) }
function pop(k, i) {
  const o = cur.bottles.find(o => o.k === k); if (!o || o.open) return; o.open = true; o.size = 0; o.hv -= 110; duo[i].v -= 7; punch = Math.max(punch, .7); const y = o.y - 28
  bit(o.x, y, rnd(-50, 50), -250, 1.2, '#c98a5a', 4, 460); shine(o.x, y, 18, ['#fff6dc', '#ffd870', '#7df0c0', '#ffffff']); for (let n = 0; n < 7; n++) bit(o.x + rnd(-6, 6), y, rnd(-30, 30), rnd(-90, -40), rnd(.8, 1.5), n % 2 ? PAPER[0] : PAPER[1], 3, 60, 'leaf'); sfx('pop'); buzz([10, 40, 18])
}
/** make the bottles look like what the room says. This phone's own guess can be wrong once in a while: then the cork goes back in */
function corked(got, quiet) { for (const o of cur.bottles) { const v = got?.[o.k]; if (!v === !o.open) continue; if (v && !quiet) pop(o.k, v - 1); else { o.open = !!v; o.size = v ? 0 : 1 } } }
const MOST = 12, DUD = ['Whoever finds this: you climb better than you think.', 'The rope holds. It always has.', 'Rest here for a moment. The top isn’t going anywhere.', 'Somebody sat here once and watched the whole sunset.', 'If you fell a lot today: so did everyone who got up there.', 'I was going to draw a map. Go up.', 'One of you is braver. The other one knows the way. Swap now and then.', 'Look back down. That was you.', 'Say something nice to whoever is on the other end.', 'Dry socks are waiting at the top. Probably.', 'If this bottle got here, so can you.', 'Hold on. That’s the whole trick.']
const readJar = () => { let j = null; try { j = JSON.parse(store('climb-notes')) } catch {} return j && { notes: j.notes ?? [], book: j.book ?? [] } }, jar = readJar() ?? { notes: [], book: [] }, freshJar = () => { const raw = store('climb-notes'); if (raw !== keepJar.raw) { keepJar.raw = raw; Object.assign(jar, readJar()) } } /* another page of the game may have changed it */, keepJar = () => { keep('climb-notes', JSON.stringify(jar)); keepJar.raw = store('climb-notes') }
keepJar.raw = store('climb-notes'); addEventListener('storage', e => { if (e.key === 'climb-tops') { reread(); stamps() } else if (e.key === 'climb-notes') notes() })
function fromJar(f, k) { freshJar(); const text = jar.notes.shift(); if (!text) return { f, dud: tk + k }; jar.book = [...jar.book, { text, at: Date.now(), name: level.name }].slice(-300); keepJar(); return { f, text } }
let note_ = null, said = '', sending = ''
/** a note came out of a bottle: { f: who opened it, by: who wrote it, text }, or dud: a number, when nobody left one */
function read(n) { const q = note_ = { ...n, t: 0, stay: 99, dev: 0 }; if (n.pic) photo(n.pic).then(developed).then(i => { q.img = i }, () => { q.lost = true }); if (n.voice) voiceOf(n.voice.n).catch(() => {}) }
function reading(dt) {
  if (!calm) for (const o of cur.bottles) if (!o.open && Math.random() < dt * .6 && seen(o.x, o.y)) bit(o.x + rnd(-9, 9), o.y - rnd(4, 28), 0, -12, .7, Math.random() < .5 ? '#ffffff' : '#bff6ff', 2, 0, 'spark')
  if (!note_) return; const was = note_.t; note_.t += dt; if (note_.img && note_.dev < 1 && $('#note').classList.contains('on')) { const old = note_.dev; note_.dev = calm ? 1 : Math.min(1, old + dt / 1.6); if (old * 9 | 0 || !old) if ((old * 9 | 0) !== (note_.dev * 9 | 0) || !old) polaroid($('#note canvas'), note_.img, note_.wide, note_.dev) }
  if (was < .45 && note_.t >= .45) unroll(note_); else if (talk && talk.key === note_.key) note_.stay = Math.max(note_.stay, note_.t + 2.5); else if (note_.t > note_.stay) unread()
}
function unroll(n) { // the cork flies first, then the letter opens
  const el = $('#note'), who = i => i === two.me && two.on ? 'you' : NAME[i], F = n.f === two.me && two.on ? 'You' : NAME[n.f], text = n.text ?? DUD[n.dud % DUD.length], by = (n.text || n.pic || n.voice) && two.on && n.by >= 0 ? n.by : -1, thing_ = n.pic ? 'photo' : n.voice ? 'voice message' : 'note', c = el.querySelector('canvas')
  c.hidden = !n.pic; if (n.pic) polaroid(c, null, n.wide = clamp(VH * zoom * .3, 84, 150), 0)
  el.querySelector('small').textContent = n.text === undefined ? `${F} found a bottle` : by < 0 ? `${F} found a note` : by === n.f ? `${F} found ${F === 'You' ? 'your' : 'their'} own ${thing_}` : `${F} found a ${thing_} from ${who(by)}`; el.querySelector('span').textContent = text; el.querySelector('b').textContent = n.text === undefined && !knows.note ? 'Leave your own: Pause, then Notes' : n.voice && !live() ? 'Tap it to listen' : ''
  if (n.voice) { n.key = 'out' + n.voice.n; const load = () => voiceOf(n.voice.n); el.querySelector('em').replaceChildren(voiceBar({ key: n.key, ...n.voice }, load)); if (n.by !== two.me && live()) listen(n.key, load) } else el.querySelector('em').replaceChildren() // the one who said it doesn't have to hear it
  el.querySelector('i').style.backgroundImage = by < 0 ? 'none' : `url(${headOf(by).toDataURL()})`; el.toggleAttribute('data-long', text.length > 80); el.removeAttribute('data-tight'); el.classList.add('on')
  const v = $('#glass').getBoundingClientRect(), mid = v.left + v.width / 2, near = Math.min(...[...document.querySelectorAll('#pad button')].map(b => b.getBoundingClientRect()).filter(r => r.width && r.top < v.bottom - 9).map(r => Math.min(Math.abs(r.left - mid), Math.abs(r.right - mid)))); el.style.maxWidth = near < 1e4 ? clamp(near * 2 - 16, 150, 330) + 'px' : '' // held sideways, it fits between the buttons
  const over = () => el.offsetHeight > VH * zoom - 70; if (over() && n.voice) el.setAttribute('data-tight', ''); while (n.pic && over() && n.wide > 50) polaroid(c, null, n.wide -= 6, 0) // a photo, a voice and many words on a short screen: the photo gives way
  letter(el); $('#glass').style.setProperty('--low', el.offsetHeight + 8 + 'px'); n.stay = clamp(3.5 + text.length * .075, n.pic || n.voice ? 10 : 5.5, 13); sfx('leaves')
}
function unread() { if (note_?.key && talk?.key === note_.key) hush(); if (note_?.img) $('#note canvas').width = 0; note_ = null; $('#note').classList.remove('on'); $('#glass').style.setProperty('--low', '0px') }
$('#note').addEventListener('click', unread)
/** paper that came out of a bottle: both ends still want to roll up. Drawn to the size of what is written on it */
function letter(el) {
  const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ks')) || 1, w = Math.floor(el.offsetWidth / s), h = Math.floor(el.offsetHeight / s); if (w < 30 || h < 20) return; const c = mk(w, h), x = c.getContext('2d'), box = (col, ...r) => { x.fillStyle = col; x.fillRect(...r) }
  box('#5d4636', 4, 4, w - 8, h - 8); box(PAPER[0], 5, 4, w - 10, h - 8); for (let i = 0; i < w * h / 260; i++) box(PAPER[1], 6 + spot(i, w, 3) * (w - 14) | 0, 10 + spot(i, h, 4) * (h - 20) | 0, 1 + (i & 1), 1); box(PAPER[2], 5, 8, w - 10, 1); box(PAPER[1], 5, 9, w - 10, 2); box(PAPER[1], 5, h - 11, w - 10, 2)
  for (const y of [0, h - 9]) { box('#5d4636', 1, y, w - 2, 9); box('#5d4636', 0, y + 1, w, 7); box(PAPER[1], 1, y + 1, w - 2, 7); box('#fffdf4', 2, y + 1, w - 4, 2); box(PAPER[0], 1, y + 3, w - 2, 2); box(PAPER[2], 1, y + 6, w - 2, 2); for (const X of [1, w - 5]) { box('#a08a64', X, y + 2, 4, 5); box('#5d4636', X + 1, y + 4, 2, 1) } }
  el.style.backgroundImage = `url(${c.toDataURL()})`; el.style.backgroundSize = `${w * s}px ${h * s}px`
}
const fitPaper = () => { for (const el of document.querySelectorAll('.letter')) if (el.offsetWidth) letter(el) }
// writing them: from the Room, or from Pause
function openNotes(on) { const p = $('#notes'); if (p.classList.contains('on') === on) return; p.classList.toggle('on', on); said = ''; if (!on) { mic?.stop(); hush(); said = ''; return $('#ink').blur() } input.clear(); p.scrollTop = 0; notes(); fitWide(); if (noPad.matches) $('#ink').focus() }
function strip(text, small, act, go, q) { const d = document.createElement('div'), p = document.createElement('p'), s = document.createElement('small'); d.className = 'letter'; p.textContent = text; s.textContent = small; if (q?.pic) { const v = document.createElement('button'), c = document.createElement('canvas'); v.type = 'button'; v.className = 'pic'; v.setAttribute('aria-label', 'Look at the photo'); v.append(c); polaroid(c, null, 92, 0); v.onclick = () => showPhoto(q, small); d.append(v); d.dataset.pic = q.n; later.observe(d) } d.append(p, ...(q?.voice ? [voiceBar({ key: 'n' + q.n, ...q.voice }, () => voiceOf(q.n))] : []), s); if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act; b.onclick = go; d.append(b) } return d }
const dayOf = (at, long) => new Date(at).toLocaleDateString(TONGUE, { day: 'numeric', month: 'long', ...(long && new Date(at).getFullYear() < new Date().getFullYear() && { year: 'numeric' }) }), waiting = () => two.code ? two.box.mine.length : jar.notes.length
function notes() {
  if (!$('#notes').classList.contains('on')) return; if (!two.code) freshJar(); const o = NAME[1 - two.me], theirs = two.waits[1 - two.me], h = t => { const q = document.createElement('h2'); q.textContent = t; return q }, out = []
  $('#ink').placeholder = two.code ? `A note for ${o}` : 'A note for whoever finds it'; $('#n-how').textContent = said || (waiting() >= MOST ? 'Twelve notes are waiting. Climb to a few bottles first.' : `Reach a bottle on a climb, and a note comes out.${two.code && theirs ? ` ${o} left ${theirs === 1 ? 'one' : theirs} for you.` : ''}`)
  if (two.code) { const q = two.box.mine; if (q.length) out.push(h('Still in a bottle'), ...q.map(m => strip(m.text, `${o} hasn’t found it yet`, 'Take it back', () => takeBack(m), m))) }
  else if (jar.notes.length) { const n = jar.notes.length; out.push(h('Still in a bottle'), strip(n > 1 ? `${n} notes, corked` : 'One note, corked', 'They stay on this phone', n > 1 ? 'Take the last one back' : 'Take it back', () => { if (onPage()) return onPaper(FIRST); freshJar(); const t = jar.notes.pop(); if (!t) return notes(); keepJar(); $('#ink').value = t; onPaper('It’s back on the page.') })) }
  const book = (two.code ? two.box.book : jar.book).slice().reverse(); if (book.length) out.push(h('Found'), ...book.map(q => strip(q.text, `${two.code ? q.me ? 'You, ' : `${o}, ` : ''}${q.name}, ${dayOf(q.at)}`, two.code && q.me && q.voice ? 'Delete your voice' : '', e => { const b = e.currentTarget, sure = 'Delete it for both of you?'; if (b.textContent !== sure) return void (b.textContent = sure); hush(); voices.clear(); two.send({ k: 'burn', n: q.n, what: 'vox' }) }, two.code ? q : null))); const more = two.code ? two.box.all - two.box.book.length : 0; if (more > 0) { const b = document.createElement('button'); b.type = 'button'; b.id = 'n-more'; b.textContent = `Show older ones, ${more} more`; b.onclick = () => { b.disabled = true; two.send({ k: 'older', have: two.box.book.length }) }; out.push(b) }
  $('#n-row').classList.toggle('two', !!two.code); $('#n-photo').hidden = $('#n-voice').hidden = !two.code; $('#n-pic').hidden = !picked || !two.code; $('#ink').readOnly = mailing; for (const q of ['#n-photo', '#n-voice', '#n-pic']) $(q).disabled = mailing || fitting; voicePage(); bellRow(); fitWide()
  $('#n-list').replaceChildren(...out); inked(); fitPaper()
}
function inked() { const el = $('#ink'), old = el.offsetHeight; el.style.height = ''; el.style.height = Math.max(el.offsetHeight, el.scrollHeight) + 'px'; if (el.offsetHeight !== old) letter(el); const n = tidyNote(el.value).length; $('#n-left').textContent = n > 90 ? `${140 - n} left` : ''; $('#n-put').disabled = !n && !(two.code && (picked || spoken)) || !!mic || waiting() >= MOST || mailing || fitting }
function putIn(text) { $('#ink').value = ''; $('#ink').blur(); hush(); spoken = null; pick(null); said = text; learned('note'); sfx('pop'); buzz(14); notes() }
const onPage = () => !!tidyNote($('#ink').value) || !!picked || !!spoken || !!mic, FIRST = 'Something is on the page already. Put it in a bottle first, or take it off.', onPaper = t => { said = t; $('#notes').scrollTop = 0; notes() }
/** out of the bottle and back on the page. The room throws its own copy away then, so first all of it has to be here */
async function takeBack(m) {
  const at = two.code, down = 'Your line dropped. Try again in a moment.'; if (mailing || fitting) return; if (onPage()) return onPaper(FIRST); if (two.ws?.readyState !== 1) return onPaper(down); hush(); let blob = null, b = null
  if (m.pic || m.voice) { let ok = true; fitting = true; onPaper('Getting it back'); try { [blob, b] = await Promise.all([m.pic ? photo(m.n) : null, m.voice ? voiceOf(m.n) : null]) } catch { ok = false } fitting = false; if (at === two.code && !ok) return onPaper('It didn’t load, so it stays in the bottle. Try again in a moment.') }
  if (at !== two.code) return; if (!two.box.mine.some(q => q.n === m.n)) return onPaper(''); /* somebody found it just now */ if (two.ws?.readyState !== 1) return onPaper(down); two.send({ k: 'tear', n: m.n }); $('#ink').value = m.text; if (blob) pick(blob); if (b) spoken = { b, ...aboutVoice(b), key: 'page' + performance.now() }; onPaper('It’s back on the page.')
}
// What lies on the page was meant for one partner. In another room, or on one screen, it is put aside, and it is there again when you come back
const desk = new Map()
function deskTo(from, to) {
  if (from === to) return; mic?.stop(); hush(); const el = $('#ink'), q = desk.get(to); if (onPage()) desk.set(from, { text: el.value, picked, spoken, at: performance.now() }); else desk.delete(from); desk.delete(to); el.value = q?.text ?? ''; spoken = q?.spoken ?? null; said = ''; pick(q?.picked ?? null)
}
/** the room has it: only now does it leave the page */
function wrote(mine) { if (!sending || !mine.some(q => q.text === sending)) return; const same = tidyNote($('#ink').value) === sending; sending = ''; if (same) putIn(`In a bottle. ${NAME[1 - two.me]} can find it on your next climb.`) }
async function send() {
  const text = tidyNote($('#ink').value); if ($('#n-put').disabled) return; if ((picked || spoken) && two.code) return mail(text); if (!two.code) { freshJar(); jar.notes.push(text); keepJar(); guard(); return putIn('In a bottle. Whoever reaches it can read it.') }
  if (two.ws?.readyState !== 1) { said = 'Your line dropped. Try again in a moment.'; return notes() } sending = text; two.send({ k: 'write', text })
}
$('#ink').addEventListener('input', () => { inked(); if (said) { said = ''; notes() } }); $('#ink').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send() } }); $('#notes form').addEventListener('submit', e => { e.preventDefault(); send() }); $('#notes header button').onclick = () => openNotes(false)
// ---- photos. The phone makes them small and leaves out everything that hides in a photo, like where it was taken. They travel on their own line, live in the room, and only your two phones can open them
const pics = new Map(), mk2 = document.createElement('canvas'); let picked = null, mailing = false, fitting = false // on its way to the room, and still getting ready
const photo = n => { const at = `/room/${two.code}/pic/${n}`; if (!pics.has(at)) pics.set(at, fetch(at, { headers: { 'X-Climber': ME } }).then(r => { if (!r.ok) throw new Error('gone'); return r.blob() }).catch(e => { pics.delete(at); throw e })); return pics.get(at) }
/** a file or a blob as a picture, turned the right way up */
async function developed(blob) { const i = new Image(), url = URL.createObjectURL(blob); i.src = url; try { await i.decode(); return i } finally { setTimeout(() => URL.revokeObjectURL(url), 1000) } }
async function shrink(file) {
  const i = await developed(file); for (const [most, q] of [[1280, .82], [1280, .66], [1024, .6], [800, .55], [640, .5]]) {
    const k = Math.min(1, most / Math.max(i.naturalWidth, i.naturalHeight)), c = mk(Math.max(1, Math.round(i.naturalWidth * k)), Math.max(1, Math.round(i.naturalHeight * k))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', q)); c.width = 0; if (b && b.size < 3e5) return b }
  throw new Error('too big')
}
/** a photo on its white card. It starts dark and coarse, and comes up like a real one. u: how far, from 0 to 1 */
function polaroid(c, img, css, u = 1) {
  const d = Math.min(3, devicePixelRatio || 1), a = Math.max(1, Math.round(d)), W = Math.floor(css * d / a), n = W - 12, H = n + 25, x = c.getContext('2d'); if (c.width !== W * a || c.height !== H * a) { c.width = W * a; c.height = H * a } c.style.width = W * a / d + 'px'; c.style.height = H * a / d + 'px'
  const box = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(X * a, Y * a, w * a, h * a) }; x.clearRect(0, 0, c.width, c.height); box('#5d4636', 1, 0, W - 2, H); box('#5d4636', 0, 1, W, H - 2); box('#fffdf4', 1, 1, W - 2, H - 2); box(PAPER[1], 1, H - 3, W - 2, 2); box(PAPER[1], W - 2, 1, 1, H - 3); for (let i = 0; i < W / 3; i++) box(PAPER[0], 2 + spot(i, W, 7) * (W - 5) | 0, n + 8 + spot(i, H, 8) * 12 | 0, 1, 1)
  box(PAPER[2], 5, 5, n + 2, n + 2); box('#1b2a30', 6, 6, n, n); if (!img) return
  const [w, h] = [img.naturalWidth, img.naturalHeight], s = Math.min(w, h), sx = (w - s) / 2, sy = (h - s) * (h > w ? .35 : .5), N = n * a; x.imageSmoothingQuality = 'high'
  if (u >= 1) { x.imageSmoothingEnabled = true; x.drawImage(img, sx, sy, s, s, 6 * a, 6 * a, N, N); return } const m = [5, 8, 12, 18, 26, 38, 54, 74, 96][Math.min(8, u * 9 | 0)]; mk2.width = mk2.height = m; const y = mk2.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(img, sx, sy, s, s, 0, 0, m, m); x.imageSmoothingEnabled = false; x.drawImage(mk2, 6 * a, 6 * a, N, N); x.globalAlpha = .88 * (1 - u); box('#1b2a30', 6, 6, n, n); x.globalAlpha = 1
}
const later = new IntersectionObserver(all => { for (const { isIntersecting, target: d } of all) if (isIntersecting) { later.unobserve(d); photo(+d.dataset.pic).then(developed).then(i => { polaroid(d.querySelector('canvas'), i, 92) }, () => {}) } }) // only the ones you can see
async function pick(blob) { picked = blob; $('#n-pic').hidden = !blob; $('#ink').classList.toggle('pic', !!blob); label($('#n-photo'), blob ? 'Other photo' : 'Add a photo'); fitWide(); inked(); if (blob) polaroid($('#n-pic canvas'), await developed(blob), 104) }
$('#n-voice').onclick = hearMe; $('#n-photo').onclick = () => $('#n-file').click(); $('#n-pic').onclick = () => { pick(null); said = ''; notes() }
$('#n-file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || mailing || fitting) return; const at = two.code; fitting = true; said = 'Making it fit'; notes(); let b = null; try { b = await shrink(f); said = '' } catch { said = 'This phone can’t open that picture. Try another one.' } fitting = false; if (at !== two.code) return; if (b) await pick(b); notes() })
async function mail(text) {
  const body = new FormData(), o = NAME[1 - two.me], at = two.code; body.set('text', text); if (picked) body.set('pic', picked, 'photo.jpg'); if (spoken) body.set('vox', new Blob([spoken.b]), 'voice'); mailing = true; said = 'On its way'; notes()
  let ok = false, full = false, word = ''; try { const r = await fetch(`/room/${at}/note`, { method: 'POST', body, headers: { 'X-Climber': ME } }); ok = r.ok; full = r.status === 409; word = await r.text() } catch {} mailing = false; const deaf = ok && spoken && !/vox/.test(word) ? spoken : null // a room that is still on the old version takes the words and doesn't know what a voice is
  if (at !== two.code) { if (ok) desk.delete(at); return } if (deaf) { putIn('The rest is in a bottle, but not your voice: the room is just getting its update. Send your voice again in a minute.'); spoken = deaf; notes() } else if (ok) putIn(`In a bottle. ${o} can find it on your next climb.`); else { said = full ? 'The room is full of photos and voices. Delete an old one under Found first.' : 'That didn’t get through. Try again in a moment.'; notes() }
}
/** the whole photo, big. Your own you can take out again, for both of you */
async function showPhoto(q, where) {
  let blob; try { blob = await photo(q.n) } catch { said = 'That photo didn’t load. Try again in a moment.'; return notes() } card.what = q.name ? q : { name: 'photo' }; card.kind = 'photo.jpg'; card.blob = blob; URL.revokeObjectURL(card.url); $('#card img').src = card.url = URL.createObjectURL(blob); $('#card img').alt = q.text || 'A photo'; $('#card p').className = 'done'; $('#card p').textContent = q.text ? `${q.text}\n${where}` : where
  const burn = $('#c-burn'); burn.hidden = !(q.me && q.at); burn.textContent = 'Delete this photo'; burn.onclick = () => { if (burn.textContent !== 'Delete it for both of you?') return void (burn.textContent = 'Delete it for both of you?'); two.send({ k: 'burn', n: q.n }); pics.clear(); $('#card').classList.remove('on') }
  label($('#c-save'), canSend() ? 'Send or save' : 'Save it', '', 'hold'); label($('#c-close'), 'Back', '', 'left'); $('#card').classList.add('on'); fitWide()
}

// ---- an alert on this phone when your partner leaves a note. An iPhone only allows it from the home-screen icon, and every phone wants a tap first
const bell = { on: store('climb-bell') === '1', here: false, busy: false, why: '' }, canRing = 'serviceWorker' in navigator && 'PushManager' in self && 'Notification' in self
/** this phone's own address for alerts. A new one if the site's key has changed */
async function address() {
  const key = await (await fetch('/alerts')).text(), raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready
  let s = await reg.pushManager.getSubscription(); const old = s?.options?.applicationServerKey; if (old && new Uint8Array(old).join() !== raw.join()) { await s.unsubscribe(); s = null } return (s ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw })).toJSON()
}
/** every room you enter hears where to ring, and a phone sometimes changes its address by itself */
async function ringHere() { if (!bell.on || !canRing || Notification.permission !== 'granted') return; const at = two.code; try { const sub = await address(); if (at === two.code) two.send({ k: 'bell', sub }) } catch {} }
async function setBell(on) {
  if (bell.busy) return; bell.busy = true; bell.why = ''; bellRow()
  if (!on) { bell.on = false; keep('climb-bell', ''); two.send({ k: 'bell' }) }
  else try { if (await Notification.requestPermission() !== 'granted') bell.why = 'Your phone says no. You can allow it in its settings, under notifications.'; else { const sub = await address(); bell.on = true; keep('climb-bell', '1'); two.send({ k: 'bell', sub }) } } catch { bell.why = 'That didn’t work on this phone. Try again later.' }
  bell.busy = false; bellRow()
}
function bellRow() {
  const row = $('#n-bell'), o = NAME[1 - two.me], home = apple && navigator.standalone === false; row.hidden = !two.code || !canRing && !home; if (row.hidden) return; const on = bell.on && canRing && Notification.permission === 'granted'
  flip(row, on); row.disabled = bell.busy || !canRing; row.classList.toggle('plain', !canRing); row.querySelector('span').firstChild.textContent = canRing ? `Tell me when ${o} writes or calls` : `Want to hear when ${o} writes or calls?`
  row.querySelector('small').textContent = bell.busy ? 'One moment' : bell.why || (!canRing ? 'An iPhone only does that from the home screen. Tap Share, then Add to Home Screen, and open the game there.' : on ? 'On, even when the game is closed' : 'Even when the game is closed')
}
$('#n-bell').onclick = () => setBell($('#n-bell').getAttribute('aria-checked') !== 'true')
if (canRing) navigator.serviceWorker.addEventListener('message', e => { const c = e.data?.room; if (typeof c === 'string' && isCode(c) && c !== two.code) two.enter(c) }) // you tapped the alert while the game was still open

/** in the Room, the notes that wait stand by the fire in their bottles */
function bottlesIn() { if (cur.scene?.k !== 'room') return; const n = two.joined ? Math.min(4, two.waits[0] + two.waits[1]) : 0, old = cur.things.filter(o => o.letter); if (old.length === n) return; cur.things = cur.things.filter(o => !o.letter || old.indexOf(o) < n); for (let i = old.length; i < n; i++) { const o = thing('props/bottle_spin', [18.75, 11.35, 19.6, 10.6][i] * T, cur.Y(4) - 1, i * 5); o.letter = 1; cur.things.push(o); shine(o.x, o.y - 14, 10) } }

// ---- the climbs you finished: a stamp in the list, and every postcard kept. This phone remembers the facts and draws the cards again
const readTops = () => { try { const t = JSON.parse(store('climb-tops')); return Array.isArray(t) ? t : [] } catch { return [] } }, tops = readTops(), reread = () => { const raw = store('climb-tops'); if (raw === reread.raw) return; reread.raw = raw; for (const t of readTops()) if (!tops.some(q => q.at === t.at && q.name === t.name)) tops.push(t) }
/** true: this one is new here. Another page of the game may have added some since: they stay */
function addTop({ id = '', name, falls, saves, got, of, at, cast }) { reread(); if (!at || tops.some(q => q.at === at && q.name === name)) return false; tops.push({ id, name, falls, saves, got, of, at, cast }); tops.sort((a, b) => a.at - b.at); trim(tops, 200, t => landOf(t.id)); keep('climb-tops', JSON.stringify(tops)); reread.raw = store('climb-tops'); stamps(); guard(); return true }
/** ask the phone not to throw this away when it needs room, or when you haven't been here for a while. Not in Firefox: that one would ask you */
function guard() { if (guard.did || !tops.length && !jar.notes.length && !jar.book.length || /Firefox/.test(navigator.userAgent)) return; guard.did = true; navigator.storage?.persist?.()?.catch(() => {}) }
addEventListener('click', () => guard(), { capture: true, once: true })
let stampPic = ''
function stamps() {
  $('#b-album').hidden = !tops.length; for (const b of document.querySelectorAll('[data-climb]')) { const on = tops.some(t => t.id === b.dataset.climb); b.classList.toggle('done', on); if (on) b.setAttribute('aria-label', `${b.querySelector('span').firstChild.textContent}, finished`) } if (stampPic || !tops.length || !IMG.fox?.width) return
  const w = 48, h = 42, c = mk(w, h), x = c.getContext('2d'), box = (col, ...r) => { x.fillStyle = col; x.fillRect(...r) }; box('#14223a66', 1, 2, w - 1, h - 2); box('#fffdf4', 0, 0, w - 1, h - 1); for (let i = 1; i < w - 3; i += 5) { x.clearRect(i, 0, 2, 1); x.clearRect(i, h - 2, 2, 1) } for (let i = 2; i < h - 3; i += 5) { x.clearRect(0, i, 1, 2); x.clearRect(w - 2, i, 1, 2) }
  x.save(); x.beginPath(); x.rect(4, 4, w - 9, h - 9); x.clip(); x.drawImage(IMG.sky, 120, 760, w, h, 0, 0, w, h); x.drawImage(headOf(1), 20, h - 30); x.translate(27, 0); x.scale(-1, 1); x.drawImage(headOf(0), -3, h - 37); x.restore(); for (const R of [13, 11]) for (let k = 0; k < 90; k++) { const X = 37 + Math.cos(k / 90 * 6.283) * R, Y = 7 + Math.sin(k / 90 * 6.283) * R; if (X > 0 && X < w - 1 && Y > 0) box('rgba(59,42,58,.55)', X | 0, Y | 0, 1, 1) }
  stampPic = `url(${c.toDataURL()})`; $('#list').style.setProperty('--stamp', stampPic)
}
/** the two of them by the fire at the top, as a picture, without leaving where you are */
const peaks = new Map()
function atTheTop(id, duet = cast) {
  const mine = cast.slice(), old = [cur, S, was, clock, tk, reel, now, bits, ripples, passer, punch, flash], me = duo.map(m => ({ ...m })), line = ROPE.map(r => ({ ...r })), gone = souls.slice()
  const at = placeOf(id), key = at.land + at.look + duet; if (peaks.has(key)) return peaks.get(key)
  try { cast.splice(0, 2, ...duet)
    const peak = build({ ...SCENE.summit, set: { ...SCENE.summit.set, ...crest(at) } }); festive(peak, { size: 1 }); cur = peak; bits = []; ripples = []; passer = null; now = 2.4; punch = flash = 0; rewind(); duo.forEach((m, i) => { m.f = `sit_${i ? 'L' : 'R'}_2` }); for (let i = 0; i < 90; i++) ropeStep(1 / 60); const c = sceneCard(332, 318); peaks.set(key, c); return c
  } finally { cast.splice(0, 2, ...mine); [cur, S, was, clock, tk, reel, now, bits, ripples, passer, punch, flash] = old; duo.forEach((m, i) => Object.assign(m, me[i])); ROPE.forEach((r, i) => Object.assign(r, line[i])); souls.length = 0; souls.push(...gone) }
}
async function openAlbum(on) {
  const p = $('#album'), box = $('#a-list'); p.classList.toggle('on', on); for (const i of box.querySelectorAll('img')) URL.revokeObjectURL(i.src); box.replaceChildren(); if (!on) return; p.scrollTop = 0
  const all = tops.slice().reverse().map(t => { const b = document.createElement('button'), i = document.createElement('img'); b.type = 'button'; i.alt = `${t.name}, ${dayOf(t.at)}`; b.append(i); b.onclick = () => showCard(t); return [t, i, b] }); box.append(...all.map(q => q[2])); $('#a-how').textContent = tops.length > 199 ? 'More than 200 climbs together.' : tops.length > 1 ? `${tops.length} climbs together since ${dayOf(tops[0].at, true)}.` : ''
  let busy = false; const todo = []; album.look?.disconnect(); album.look = new IntersectionObserver(seen => { for (const { isIntersecting: near, target } of seen) { const q = all.find(q => q[2] === target); if (near) { if (!q[1].src && !todo.includes(q)) todo.push(q) } else if (todo.includes(q)) todo.splice(todo.indexOf(q), 1) } draw_() }, { root: p, rootMargin: '400px' }); for (const q of all) album.look.observe(q[2]) // only the ones near the screen: a hundred at once is too much for a phone
  async function draw_() { if (busy) return; busy = true; while (todo.length) { const [t, i] = todo.shift(); if (!i.isConnected) break; await new Promise(ok => postcard(t, atTheTop(t.id, duetOf(t)), 2).toBlob(b => { if (i.isConnected && b) i.src = URL.createObjectURL(b); ok() })); await new Promise(ok => setTimeout(ok)) } busy = false }
}
const album = {}
$('#b-album').onclick = () => openAlbum(true); $('#album header button').onclick = () => openAlbum(false)

// ---- is there a newer version? The page knows its own number and asks the site now and then. At the Start and in the Room it then starts afresh by itself, as soon as nobody is in the middle of something. At the top it only offers a button, because your postcard is there. Never during a climb
const VERSION = '/*VERSION*/'; let newer = '', newest = '', looked = -1e9
async function look(gap = 6e5) { if (newer || VERSION.length !== 8 || !location.protocol.startsWith('http') || performance.now() - looked < gap) return; looked = performance.now(); try { const r = await fetch('version.txt', { cache: 'no-store' }), v = r.ok ? (await r.text()).trim() : ''; newest = v; if (/^[0-9a-f]{8}$/.test(v) && v !== VERSION && sessionStorage.getItem('climb-tried') !== v) { newer = v; freshen() } } catch {} }
/** a page is open, or something is half written: a new start would throw it away */
const opened_ = () => !!document.querySelector('.page.on,#sheet.on,#door.on'), amid = () => opened_() || onPage() || mailing || [...desk.values()].some(q => performance.now() - q.at < 18e5)
function freshen() { const at = cur?.scene?.k; $('#fresh').hidden = !newer || !at; $('#p-new').hidden = !newer || !two.on; /* in a room the climb is kept, so there it can be done from Pause too */ if (newer && (at === 'start' || at === 'room') && !document.hidden && !amid() && performance.now() - touched > 1500) renew() }
function renew() { try { sessionStorage.setItem('climb-tried', newer) } catch { return } newer = ''; location.reload() } // it tries a version once: if the old page comes back, it stays
$('#fresh').onclick = $('#p-new').onclick = renew; setInterval(() => { if (newer) freshen() }, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden && cur?.scene) look(6e4) })
/** two phones, two versions? Then one of them can't hug, for one. The older one says how to get the new one, and the other says it for a phone that is too old to know */
async function sameGame(vs) {
  const v = vs?.[1 - two.me]; if (typeof v !== 'string' || v === VERSION) { two.older = false; return } if (two.vs === v) return; two.vs = v; await look(0); if (!two.joined || two.vs !== v) return
  if (newer) { if (two.on) tip('There’s a newer game. Press Pause, then Update the game.') } else if (newest === VERSION) { two.older = true; two.show(); if (two.on) tip(OLDER()) }
}
const OLDER = () => `${NAME[1 - two.me]}’s phone still has the older game. Close it there, and open it again.`
/** what's new, once, for who has been here before. A newcomer finds everything for the first time anyway. It is there as the game opens, and never comes up later, under your finger */
const NEWS = '3', been_ = tops.length > 0 || Object.keys(knows).length > 0 || !!store('climb-room')
function news() {
  if (store('climb-news') === NEWS) return; if (!been_) return keep('climb-news', NEWS)
  helpPics(); $('#news').classList.add('on'); $('#news').scrollTop = 0; fitWide()
}
const newsAway = heard => { if (heard && $('#news').classList.contains('on')) keep('climb-news', NEWS); $('#news').classList.remove('on') }; $('#w-ok').onclick = () => newsAway(true) // a climb that starts takes it away too, but then it comes again the next time
// and a copy of the page stays on the phone, so two on one screen can also play without internet. online/site/sw.js keeps it
function keepCopy() { if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return; navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage({ keep: performance.getEntriesByType('resource').map(e => e.name).filter(n => n.startsWith('https://fonts.')) })).catch(() => {}) }

// ---- Back: the button of an Android phone, or a swipe in from the edge, right where Jump and Left are. It closes what is open, and in a climb it opens Pause. Only from the Start does it leave the game
// The browser only tells a page about Back when there is a step to go back to, so the page keeps one. A game on an iPhone's home screen has no Back, and a step would only give it a swipe that gets in the way
const canBack = !(apple && (navigator.standalone || history.length < 2)), here = () => location.pathname + location.search + (two.code ? '#' + two.code : '')
// A browser skips a step that was made without a touch. So one touch makes a few of them, and Back can be pressed that many times in a row
const STEPS = 5, stepIs = d => ({ climb: d ? 'step' : 'root', d }); let deep = history.state?.d ?? (history.state?.climb === 'step' ? 1 : 0), leaving = false
if (!history.state?.climb) history.replaceState(stepIs(0), '')
function arm() { if (canBack && !leaving && cur && (cur.scene?.k !== 'start' || opened_())) while (deep < STEPS) history.pushState(stepIs(++deep), '', here()) }
/** says no when there is nothing left to close */
function stepBack() {
  const on = q => $(q).classList.contains('on'); if (on('#door')) return true; if (on('#news')) return newsAway(true), true; if (on('#card')) return $('#c-close').onclick(), true; if (on('#notes')) return openNotes(false), true; if (on('#album')) return openAlbum(false), true; if (on('#cast')) return openCast(false), true; if (on('#type')) return typeCode(false), true; if (on('#menu')) return $('#close').click(), true
  if (paused) { if ($('#help2').hidden) resume(); else $('#p-help').onclick(); return true } if (on('#calls')) return openCalls(false), true; if (!cur?.scene) return pause(), true; if (cur.scene.k === 'start') return false; if (cur.scene.k === 'summit') $('#r-b').onclick(); else goStart(); return true
}
addEventListener('popstate', () => {
  const s = history.state, was = deep; if (!s?.climb) return history.replaceState(stepIs(++deep), '') // a new address, typed or tapped: one step further
  deep = s.d ?? (s.climb === 'step' ? 1 : 0); history.replaceState(s, '', here()) // an old step may still have an old room in its address
  if (leaving) { leaving = false; return history.back() } if (deep >= was || stepBack()) return; if (deep) { leaving = true; history.go(-deep) } else history.back() // nothing left to close: past our own steps, and out
})
for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, () => setTimeout(arm))

// ---- keep the screen on while you climb or wait in a room. The phone takes this back whenever you look away, and may want a touch before it says yes
let lamp_ = null, asking = false
const wantsLight = () => !document.hidden && !!cur && (!!two.code || !cur.scene && !stop) && (performance.now() - touched < 15 * 6e4 || input.pads.size > 0)
async function awake() {
  if (!navigator.wakeLock || asking) return; if (!wantsLight()) { const l = lamp_; lamp_ = null; return l?.release().catch(() => {}) } if (lamp_) return
  asking = true; try { const l = await navigator.wakeLock.request('screen'); lamp_ = l; l.addEventListener('release', () => { if (lamp_ === l) lamp_ = null }) } catch {} asking = false
}
setInterval(awake, 4000); document.addEventListener('visibilitychange', awake); for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { touched = performance.now(); if (e !== 'pointerdown') awake() }, true)

// A link tapped in Instagram, Messenger and the like opens in a small browser of that app. It has a memory of its own, and no alerts, so the next time you'd be a stranger
const INSIDE = /FBA[NV]|FB_IAB|Instagram|Snapchat|musical_ly|Bytedance|\bLine\/|MicroMessenger|Twitter|Pinterest|LinkedInApp|GSA\/|Android.*; wv\)/.test(navigator.userAgent) || apple && !navigator.standalone && !/Safari\//.test(navigator.userAgent) ? `This is another app’s own browser, and it will forget you. Open the link in ${apple ? 'Safari' : 'Chrome'} instead.` : ''
// ---- two phones. online/link.mjs keeps this phone a little ahead of the room. This part connects them and shows what the room says
const { Link } = LIB2.link, { isCode, CODE, toBits } = LIB2.match
// An iPhone gives a page on the home screen a memory of its own, and copies nothing into it but cookies. So your seat and your room also stand in one: the icon then opens as you, not as a third climber
const alsoCookie = () => { if (store('climb-me')) try { document.cookie = `climb=${store('climb-me')}.${store('climb-room') ?? ''}; Path=/; Max-Age=31536000; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}` } catch {} }
if (!store('climb-me')) { const [, me, room] = document.cookie.match(/(?:^|; )climb=([0-9a-f]{32})\.(\w*)/) ?? []; if (me) { keep('climb-me', me); if (isCode(room)) keep('climb-room', room) } }
const ME = (() => { let t = store('climb-me'); if (!t) { t = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join(''); keep('climb-me', t) } return t })()
// the rooms you two have been in, so that a new one never costs you the notes and climbs of an old one
const rooms = () => { try { return JSON.parse(store('climb-rooms') ?? '[]').filter(r => isCode(r.c)) } catch { return [] } }, been = (c, gone) => { const l = rooms(), day = Math.floor(Date.now() / 864e5); if (!gone && l[0]?.c === c && Math.floor(l[0].at / 864e5) === day) return; keep('climb-rooms', JSON.stringify([...(gone ? [] : [{ c, at: Date.now() }]), ...l.filter(r => r.c !== c)].slice(0, 6))) }
const two = {
  code: '', ws: null, link: new Link(m => two.send(m)), me: 0, on: false, here: [false, false], away: '', n: -1, ms: 60, theirMs: 0, V: null, turn: null, lag: 0, fire: -1, goAt: 0, goT: 0, tries: 0, joined: false, stopped: '', saved: false, name: '', party: 0, asks: [false, false], box: { mine: [], book: [], all: 0 }, waits: [0, 0], used: [false, false], rings: [false, false], tz: null, clocks: [null, null], door: null, was: -1, lost_: [], called: 0, reached: true, sureAt: -1e9, vs: null, older: false,
  /** what time it is for your partner, when you two don't share a clock */
  there() { const z = this.clocks[1 - this.me], d = new Date(), off = z + d.getTimezoneOffset(); return z === null || !off ? '' : `It’s ${new Date(+d + off * 6e4).toLocaleTimeString(TONGUE, { hour: 'numeric', minute: '2-digit', hour12: new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 })} for ${NAME[1 - this.me]}.` },
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)) },

  // ---- getting into a room, and staying in it
  enter(code) { // no code: make a new room
    this.leave(); this.typed = !!code && code !== store('climb-room'); const make = !code; this.code = code || Array.from(crypto.getRandomValues(new Uint8Array(5)), v => CODE[v % 20]).join(''); if (code) history.replaceState(history.state, '', '#' + code); deskTo('', this.code); goRoom(); this.connect(make)
  },
  connect(make) {
    clearTimeout(this.timer); this.drop(); if (document.hidden && (this.joined || this.was >= 0)) return; this.wait = performance.now(); // a locked phone comes back when you look at it again
    let ws; try { ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/room/${this.code}`) } catch { return this.fail('far') }
    ws.onopen = () => { this.said = 0; this.send({ k: 'hi', who: ME, make, tz: -new Date().getTimezoneOffset(), v: VERSION, look: store('climb-look') ?? '', ...(this.was >= 0 ? { was: this.was } : {}) }) }; ws.onclose = () => { if (ws === this.ws) this.lost() }
    ws.onmessage = e => { if (ws !== this.ws) return; this.wait = 0; const m = JSON.parse(e.data); if (this.does[m.k]) this.does[m.k].call(this, m) }
  },
  drop() { const w = this.ws; this.ws = null; try { w?.close() } catch {} },
  lost() { this.drop(); this.wait = 0; this.link.live = false; if (!this.joined && this.was < 0) return this.fail('far'); if (this.joined) { this.stopped = 'lost'; this.show(); if (document.hidden) return } /* nobody is looking: it connects again as soon as you are back, and until then the room can sleep */ this.timer = setTimeout(() => this.connect(), [200, 600, 1500, 3000][Math.min(3, this.tries++)]) },
  /** a new room, but not by a slip of the thumb when this one holds something */
  anew() {
    const t = performance.now(), k = rooms().some(r => r.c === this.code); if (k && t - this.sureAt < 400) return; if (!k || t - this.sureAt < 6000) { this.sureAt = -1e9; return this.enter('') }
    this.sureAt = t; this.show(); tip('You can go back to this room later, under “I have a code”.'); setTimeout(() => this.show(), 6050)
  },
  /** "that was me, on my old phone": wait at the door until your partner says yes */
  knock(i) { this.was = i; this.stopped = 'door'; this.show(); this.connect(false) },
  fail(why) { this.drop(); clearTimeout(this.timer); this.stopped = why; if (this.on) { this.on = false; sheet(false); goRoom() } this.show() },
  leave() { const from = this.code; clearTimeout(this.timer); this.drop(); this.link.live = false; Object.assign(this, { code: '', on: false, here: [false, false], n: -1, joined: false, stopped: '', saved: false, turn: null, tries: 0, goAt: 0, goT: 0, asks: [false, false], box: { mine: [], book: [], all: 0 }, waits: [0, 0], used: [false, false], rings: [false, false], tz: null, clocks: [null, null], door: null, was: -1, lost_: [], called: 0, reached: true, sureAt: -1e9, vs: null, older: false }); castAs(ourCast()); who(); deskTo(from, ''); atDoor(); if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); held() },
  ping() { this.send({ k: 'ping', x: performance.now(), ms: Math.round(this.ms) }); this.wait ||= performance.now() },
  open(lv) { const { id, name, rows, set, shape } = lv; this.send({ k: 'open', level: { id, name, rows, set, shape } }); say('Getting it ready') },

  // ---- what the room says
  does: {
    room(m) {
      const first = !this.joined; Object.assign(this, { me: m.me, joined: true, tries: 0, stopped: '' }); this.link.me = input.me = m.me; who(); keep('climb-room', this.code); alsoCookie(); history.replaceState(history.state, '', '#' + this.code); this.seats(m)
      for (const t of [0, 250, 500]) setTimeout(() => this.ping(), t); if (first) this.ms = 60; else tape.drops++; ringHere(); if (this.was >= 0) { this.was = -1; setTimeout(() => say(`${NAME[1 - m.me]} said yes. Everything is back`, 4), 300) }
      if (m.climbing) this.does.level.call(this, m); else if (this.on) { this.on = false; sheet(false); this.ended = this.V?.done ? level : null; goRoom() } else this.show()
    },
    seats(m) { this.seats(m); this.show(); notes(); if ($('#cast').classList.contains('on')) openCast(true) },
    no({ why, lost, looks }) { if (looks) castAs(looks); if (why === 'taken' || why === 'none' && !this.typed) { been(this.code, true); return this.enter('') } if (why === 'none') been(this.code, true); this.lost_ = lost ?? []; this.asked = this.was; this.was = -1; this.fail(why) },
    door({ i }) { this.was = i; this.me = i; this.stopped = 'door'; keep('climb-room', this.code); this.show() },
    in() { this.stopped = ''; this.show(); this.connect(false) },
    called({ ok }) { this.reached = ok; if (!ok) this.called = 0; this.show() },
    pong(m) { const r = performance.now() - m.x; this.ms = r < this.ms ? r : this.ms + (r - this.ms) * .2; this.theirMs = m.ms; tape.pong(r, m.ms); this.line() },
    level(m) {
      const same = this.on && this.n === m.n && m.t > 0; this.n = m.n; this.link.start(same ? null : m.level.rows, m.t, m.M, m.level.set.route); stuckWas = m.M.N?.stuck ?? 0; sheet(false); menu(false); newsAway(); if ($('#type').classList.contains('on')) typeCode(false)
      if (!same) { input.free(); this.on = false; open_(m.level, true); this.on = true; screen('climb'); const F = this.link.M.W.fires; this.fires = cur.fires.map(f => F.findIndex(q => Math.abs(q[0] - f.x) < 4 && Math.abs(q[1] - f.y) < 4)) }
      const V = this.link.get(m.t); this.fire = V.fire; this.stand(V, m.t); cur.fires.forEach((f, i) => { if (V.lit[this.fires[i]]) f.lit = f.size = 1 }); corked(V.got, true); if (!same) { [cam.x, cam.y] = aim(); bound(); veil = 1; say(m.level.name) } this.line(); if (!document.hidden) this.send({ k: 'ready', n: m.n })
    },
    hold(m) {
      if (!this.on) return; this.link.hold(m); this.goAt = this.goT = 0; const V = this.link.get(m.t); if (V.life !== this.V.life || Math.abs(m.t - tk) > 90) { if (V.life !== this.V.life) { input.free(); veil = .7; say(this.why(V)) } this.stand(V, m.t) } else { this.V = V; S = V.S; tk = m.t; was = mark() } this.lag = 0; this.turn = null; if (m.why === 'load') setTimeout(() => this.show(), 2600)
      if (m.why === 'gone' && m.who === this.me && !document.hidden) this.send({ k: 'back' })
      if (this.stopped !== m.why) this.since = performance.now(); this.stopped = m.why; this.who = m.who; if (m.why === 'pause') { if (!$('#menu').classList.contains('on')) sheet(true, this.title()) } else if (m.why === 'gone' && m.who !== this.me && !this.mine) sheet(false); this.show() // a page you opened yourself stays, or you could never leave
    },
    soon(m) { if (this.on) this.link.soon(m, performance.now()) },
    go(m) { if (!this.on) return; const t = performance.now(); this.link.ms = this.ms; this.link.go(m, t); this.stopped = ''; this.goAt = m.count ? t + m.in : 0; this.mine = false; this.eager = true; sheet(false); menu(false); openNotes(false); newsAway(); $('#album').classList.remove('on'); $('#card').classList.remove('on'); this.show() },
    t(m) { if (this.on) this.link.news(m, performance.now()) },
    count(m) { this.goT = m.t },
    hug(m) { hugged(m) },
    say(m) { if (this.on && CALLS[m.s]) shout(1 - this.me, m.s) },
    fly(m) { const q = this.on && ghosts[1 - this.me]; if (q) { q.home = m.x === undefined; q.to = q.home ? null : { x: m.x, y: m.y } } },
    point(m) { if (this.on) point(1 - this.me, m.x, m.y) },
    note(m) { if (this.on) read({ f: m.f, by: m.by, text: m.text, dud: m.dud, pic: m.pic, voice: m.voice }) },
    /** the newest opened notes. The older ones this phone already asked for stay on the page */
    box({ mine, book, all = book.length, tops, bell: rings }) { const has = new Set(book.map(q => q.n)), from = book[0]?.at ?? 0; this.box = { tops, mine, book: [...this.box.book.filter(q => !has.has(q.n) && q.at <= from), ...book], all }; bell.here = !!rings; { const l = this.ended; this.ended = null; const fresh = tops.filter(t => addTop(t)).at(-1); if (l && fresh?.id === l.id) return goSummit(l, fresh) } /* your line dropped during the cheer: the summit is still yours */ wrote(mine); notes(); if (cur?.scene?.k === 'room') { this.show(); furnish(tops, this.code) } },
    older({ book, all }) { const has = new Set(this.box.book.map(q => q.n)); this.box.book.unshift(...book.filter(q => !has.has(q.n))); this.box.all = all; if (!book.length) this.box.all = this.box.book.length; notes() },
    burnt({ n, what }) { const q = this.box.book.find(q => q.n === n); if (q) { delete q[what === 'vox' ? 'voice' : 'pic']; if (!q.text && !q.pic && !q.voice) this.box.book = this.box.book.filter(o => o !== q) } },
    end(m) { if (!this.on) return; this.on = false; this.link.live = false; { const { k, ...top } = m; (this.box.tops ??= []).push(top) } goSummit(level, m) }
  },
  seats(m) { const old = this.here; this.here = m.here; if (m.looks) castAs(m.looks, this.seatsWere); if (m.used?.[1 - this.me] || m.tops?.length || m.book?.length || m.notes?.some(Boolean)) been(this.code); this.used = m.used ?? [true, true]; this.rings = m.rings ?? [false, false]; this.tz = m.tz ?? null; this.clocks = m.clocks ?? [null, null]; sameGame(m.vs); this.door = m.door ?? null; if (m.here[1 - this.me]) { this.called = 0; this.reached = true } setTimeout(atDoor); this.waits = m.notes ?? [0, 0]; this.saved = m.saved; this.name = m.name; this.climbing = m.climbing; { const a = m.asks ?? [false, false]; if (a.join() !== this.asks.join()) { this.asks = a; offerT = a[0] || a[1] ? 15 : 0; if (a[1 - this.me]) { sfx('boop'); buzz([20, 50, 20]) } } } if (cur.scene?.k === 'room' && this.joined) { if (!this.seatsWere) { if (m.here[1 - this.me]) dropIn(1 - this.me) } else m.here.forEach((h, i) => { if (h && !old[i] && i !== this.me) dropIn(i) }); this.seatsWere = 1 } },

  // ---- time and picture, while you climb
  clock(real) {
    const t = this.link.frame(performance.now(), () => { if (this.eager) { this.eager = false; input.tapped = [{}, {}] } /* a tap during 3, 2, 1 was too early */ const [a, b] = input.sample(); return toBits({ x: a.x + b.x, jump: a.jump || b.jump, hold: a.hold || b.hold, pull: a.pull || b.pull }) }) // on your own phone, every button is yours
    if (!this.link.live) return WAIT + (tk + .001) / 60; if (slow < .1) slow = 0; this.lag = slow > 0 ? Math.min(10, this.lag + real * 51) : Math.max(0, this.lag - real * 18); return WAIT + (Math.max(t - this.lag, tk) + .001) / 60 // a fall that kills still gets its slow moment: the picture falls behind a little, then catches up
  },
  next(k) {
    const V = this.link.view(this.V, k); if (!V) return null; if (V.life !== this.V.life) { this.turn = V; return null }
    V.S.p.forEach((p, i) => { const o = this.V.S.p[i]; p.died = p.dead && !o.dead ? 1 : 0; p.land = p.on && !o.on ? p.land || Math.max(0, o.vy) : 0 }); this.V = V; return V.S // a correction can skip a step, so notice landings and deaths from what you saw
  },
  stand(V, t) { this.V = V; cur.run.start = V.S; cur.run.next = k => this.next(k); cur.run.n = V.done ? t - V.done : Infinity; rewind(); tk = t; clock = WAIT + (t + .001) / 60; this.lag = 0; this.turn = null },
  why(V) { return V.why === 'over' ? 'That was too far for both of you' : V.why === 'skip' ? 'Skipped ahead' : V.fire >= 0 ? 'Back to the campfire' : 'Back to the start' },
  again() { const V = this.turn; if (V.why === 'skip' && tape.now) tape.now.skips++; input.free(); if (V.why === 'wet') { drops(...wetAt(), 24); sfx('splash'); buzz(20) } this.stand(V, tk + 1); quit = 0; veil = .7; say(this.why(V)) },
  rules(dt) {
    const V = this.V; corked(V.got); cur.fires.forEach((f, i) => { if (V.lit[this.fires[i]] && !f.lit) { f.lit = 1; f.v = 9 } }); if (V.fire !== this.fire) { if (this.fire >= 0 && V.why !== 'skip') say('Saved'); this.fire = V.fire }
    if (V.done > END - 108) pullBack()
    if (V.done && cur.run.n === Infinity) { cur.run.n = tk; const up = S.p.filter(p => !p.dead).length; say(up > 1 ? 'You made it' : 'You made it, both of you. Sort of', 3.4) }
    if (quit && this.link.live && (quit += dt) > 1.2) { quit = 0; this.send({ k: 'give' }) }
  },
  left() { const s = this.goAt ? (this.goAt - performance.now()) / 1000 : this.goT ? (this.goT - tk) / 60 : -1; if (s < -.2) this.goAt = this.goT = 0; return Math.max(0, s + .2) },

  // ---- words
  title() { return this.who === this.me ? level.name : `${NAME[this.who]} paused` },
  line() { if (!this.on) return; const o = NAME[1 - this.me], y = $('#you'), gone = !this.here[1 - this.me], slow = this.ms > 170 ? 'Your line is slow' : this.theirMs > 170 ? `${o} has a slow line` : ''; y.textContent = o; y.dataset.line = gone ? 'away' : slow ? 'slow' : 'good'; y.setAttribute('aria-label', gone ? `${o} is away` : slow || `${o} is here`) },
  show() {
    const you = NAME[this.me], o = NAME[1 - this.me], st = this.stopped; if (this.on) { this.line(); return st === 'lost' ? held('Connecting again', 'Your line dropped. The climb is safe in the room.') : st === 'gone' && this.who !== this.me ? held('Waiting for your partner', this.reached ? `The game stands still for both of you until ${o} is back.` : `The call didn’t reach ${o}’s phone. The game stands still until ${o} is back.`, this.rings[1 - this.me]) : st === 'load' && performance.now() - this.since > 2500 ? held('Waiting for your partner', `${o}’s phone isn’t ready yet. The climb starts for both of you at once.`, this.rings[1 - this.me]) : held() }
    if (cur?.scene?.k !== 'room') return; const both = this.here[0] && this.here[1], main = $('#r-main'), a = $('#r-a'), b = $('#r-b'), set = (h, p) => { $('#room b').textContent = h; $('#room small').textContent = p }, bad = { far: ['Can’t reach the room', 'Check your connection. Two phones only works from the game’s own web address.'], none: ['No room has that code', 'Check the letters with your partner.'], full: ['That room is full', this.lost_.some(Boolean) ? 'Were you in it before, on another phone or in another browser? Then say who you were.' : 'Two climbers are in it right now.'], door: [`Waiting for ${o}`, `${o} has to open this room on their own phone and say yes. Then your notes, photos and postcards come back. You can also look again later.`], shut: [`${o} said no`, 'If that was a mistake, you can ask again.'], moved: ['You’re in on another page', 'This room is open somewhere else on this phone.'] }[st]
    $('#room h1').textContent = `Room ${[...this.code].join(' ')}`; main.disabled = false; $('#d-room').classList.toggle('four', !bad && this.joined && st !== 'lost'); $('#r-card').disabled = false; bottlesIn()
    const does = (el, t, sub, skin, go) => { label(el, t, sub, skin); el.onclick = go }, type = () => typeCode(true), sure = performance.now() - this.sureAt < 6000, anew = () => does(b, sure ? 'Really leave?' : 'New room', sure ? 'Tap once more' : '', 'left', () => this.anew()), n = this.waits[1 - this.me]; does($('#r-card'), 'Notes', n ? `${n} from ${o}` : canSay ? 'Write it or say it' : `Leave ${o} one`, both ? 'hold' : 'pull', () => openNotes(true))
    const was = i => [`I was ${NAME[i]}`, '', i ? 'hold' : 'pull', () => this.knock(i)], l = this.lost_, share = navigator.share ? 'Share the link' : 'Copy the link'
    if (st === 'full' && l.some(Boolean)) { set(...bad); if (l[0] && l[1]) { $('#d-room').classList.add('four'); does(main, ...was(0)); does($('#r-card'), ...was(1)) } else does(main, ...was(l[0] ? 0 : 1)); does(a, 'I have a code', '', 'left', type); anew() }
    else if (st === 'door') { set(...bad); does(main, `Send ${o} the link`, '', 'hold', () => this.share()); does(a, 'Never mind', '', 'left', () => goStart()); anew() }
    else if (st === 'shut') { set(...bad); does(main, 'Ask again', '', 'hold', () => this.knock(this.asked)); does(a, 'I have a code', '', 'left', type); anew() }
    else if (bad) { set(...bad); does(main, st === 'moved' ? 'Play here' : 'Try again', '', 'hold', () => { this.stopped = ''; this.show(); this.connect(false) }); does(a, 'I have a code', '', 'left', type); anew() }
    else if (!this.joined || st === 'lost') { set(st ? 'Connecting again' : 'Opening the room', ''); does(main, 'Share the link', '', 'hold', () => {}); main.disabled = true; does(a, 'I have a code', '', 'left', type); anew() }
    else if (!both) { set('Waiting for your partner', `You’re ${you}. ${INSIDE || `${o} joins with your link or these letters.`}${this.saved ? ` Your climb on ${this.name} is saved.` : ''}`); if (this.used[1 - this.me] && this.rings[1 - this.me]) { set('Waiting for your partner', `You’re ${you}. ${this.reached ? this.called ? `The call is on its way to ${o}’s phone.` : `${o} isn’t here yet. ${this.there()}` : `The call didn’t reach ${o}’s phone. Send the link instead.`}${this.saved ? ` Your climb on ${this.name} is saved.` : ''}`); this.callButton(main); does(a, share, '', 'left', () => this.share()) } else { does(main, share, '', 'hold', () => this.share()); does(a, 'I have a code', '', this.used[1 - this.me] ? 'left' : 'pull', type) } anew() } // nobody has been here with you yet? Then perhaps your partner has a room already
    else { set('You’re both here', this.older ? OLDER() : `You’re ${you}. ${INSIDE || 'Either of you can start.'}${INSIDE || !this.there() ? '' : `\n${this.there()}`}${INSIDE || short() || !onThisDay(this.box.tops ?? []) ? '' : `\n${onThisDay(this.box.tops)}`}`); if (this.saved) { does(main, 'Keep climbing', this.name, 'pull', () => this.send({ k: 'go' })); does(a, 'Another climb', '', 'left', () => menu(true)) } else { does(main, 'Choose a climb', freshToday(this.box.tops), 'pull', () => menu(true)); does(a, share, '', 'left', () => this.share()) } anew() }
    fitWide()
  },
  /** rings your partner's phone, when they asked for alerts. Once in a while, not all the time */
  callButton(b) { const o = NAME[1 - this.me], busy = this.called && performance.now() - this.called < 46e3; b.disabled = !!busy; label(b, busy ? `Ringing ${o}` : this.called ? `Call ${o} again` : `Call ${o}`, busy ? 'This can take a moment' : 'Rings their phone', 'hold'); b.onclick = () => { this.called = performance.now(); this.reached = true; this.send({ k: 'call' }); setTimeout(() => this.show(), 46500); this.show() } },
  async share() {
    const url = `${location.origin}${location.pathname}#${this.code}`; try { if (navigator.share) return await navigator.share({ title: 'Sea stack climb', text: 'Climb with me', url }) } catch (e) { if (e.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(url); say('Link copied') } catch { prompt('Copy this link', url) }
  }
}
/** somebody at the door says they are your partner, with a new phone. Only you can know */
function atDoor() {
  const p = $('#door'), d = two.joined && two.door && two.door[0] !== two.me && two.door[1] !== two.said ? two.door : null, on = !!d; if (p.classList.contains('on') === on) return; p.classList.toggle('on', on); p.inert = !on; if (!on) return; const o = NAME[d[0]], say_ = yes => () => { two.send({ k: 'door', n: two.door?.[1], yes }); two.said = two.door?.[1]; two.door = null; atDoor(); if (yes) say(`${o} can come in now`) }
  p.querySelector('h2').textContent = `Is this ${o}?`; p.querySelector('p').textContent = `Someone wants to come in, and says they’re ${o} on a new phone. If you say yes, that phone gets ${o}’s notes, photos and postcards, and the old phone is out. Not sure? Ask ${o} first.`; label($('#o-yes'), `Yes, it’s ${o}`); $('#o-yes').onclick = say_(true); $('#o-no').onclick = say_(false); fitWide(); p.focus({ preventScroll: true }); sfx('boop'); buzz([20, 50, 20])
}
function typeCode(on) { $('#type').classList.toggle('on', on); stop = on; if (on) {
  const old = rooms().filter(r => r.c !== two.code); $('#t-how').hidden = !old.length; $('#t-was').replaceChildren(...old.map(r => { const b = document.createElement('button'); b.className = 'wide'; b.type = 'button'; b.append(document.createElement('span')); label(b, [...r.c].join(' '), `last there on ${dayOf(r.at, true)}`, 'left'); b.onclick = () => { typeCode(false); two.enter(r.c) }; return b }))
  $('#code').value = ''; $('#code').focus(); fitWide() } else $('#code').blur() }
const tryCode = () => { const c = $('#code').value; if (isCode(c)) { typeCode(false); two.enter(c) } else $('#type p').textContent = 'A code is five letters, without A, E, I, O, U or Y.' }
$('#code').addEventListener('input', e => { const t = e.target; t.value = [...t.value.toUpperCase()].filter(c => CODE.includes(c)).slice(0, 5).join(''); if (isCode(t.value)) tryCode() }); $('#type form').addEventListener('submit', e => { e.preventDefault(); tryCode() }); $('#type header button').onclick = () => typeCode(false)
setInterval(() => { if (!document.hidden && cur?.scene) look() }, 6e4); setInterval(() => { if (!two.ws) return; const t = performance.now(); if (two.wait && t - two.wait > (two.joined ? 2500 : 8000)) return two.lost(); if ((two.joined || two.stopped === 'door') && !document.hidden && t - (two.pinged ?? 0) > (two.on ? 1900 : 10000)) { two.pinged = t; two.ping() } }, 500) // no answer: the line is dead, even if the phone hasn't noticed
document.addEventListener('visibilitychange', () => { if (two.code && two.was >= 0 && !two.joined && !two.ws && !document.hidden) return two.connect(false); if (!two.code || !two.joined) return; if (document.hidden) return two.send({ k: 'away' }); two.tries = 0; if (!two.ws && !['full', 'none', 'moved', 'shut'].includes(two.stopped)) return two.connect(); two.send(two.on ? { k: 'ready', n: two.n } : { k: 'back' }); two.wait = 0; two.ping() })
addEventListener('online', () => { if (two.joined && !two.ws && !['full', 'none', 'moved', 'shut'].includes(two.stopped)) two.connect() }); addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (isCode(c) && c !== two.code) two.enter(c) })

// the touch buttons are pixel art, so they are scaled by whole screen pixels
function fitPads() { const d = devicePixelRatio || 1, room = Math.min(innerWidth, 460), want = clamp((room - 44) / 4, 34, 104), k = Math.max(1, Math.floor(want * d / 60)) / d; document.documentElement.style.setProperty('--k', k); document.documentElement.style.setProperty('--kw', Math.max(1, Math.round(1.4 * d)) / d); document.documentElement.style.setProperty('--ks', Math.max(1, Math.round(d)) / d); fitWide() }
for (const el of document.querySelectorAll('.key')) el.style.backgroundImage = `url(${PADS[el.dataset.act ?? el.id]})`
addEventListener('resize', fitPads); new ResizeObserver(() => { size(); fitPaper(); padTop(); if (cur?.scene) { [cam.x, cam.y] = sceneAt(); cur.crown?.(true) } placeWords(); if (cur) { bound(); draw(now); show() } }).observe($('#glass'))
Promise.all([ready, skins, fonts]).then(() => { Object.assign(FACE, SKIN, { down: mixed('hold', stamp('jump'), true), point: mixed('pull', stamp('hold')) }); size(); who(); fitPads(); world_(store('climb-word') ?? ''); const code = location.hash.slice(1).toUpperCase(); if (isCode(code)) two.enter(code); else goStart(); news(); $('#wait').remove(); requestAnimationFrame(loop); setTimeout(keepCopy, 3000); try { if (sessionStorage.getItem('climb-tried') === VERSION) { sessionStorage.removeItem('climb-tried'); tip('Updated to the newest version') } } catch {} })
self.game = { who: () => [cast.join(), NAME.join()], board, make, maker: () => maker, drawn: () => drawn, rest: () => { touched = -1e9 }, sfx, music, tune: () => tune, hear: f => { ear = f }, ear: () => ear(),  sky: l => { skyAt.test = l; if (cur?.scene) { cur.set.look = skyAt(); pale() } }, vox: () => ({ mic, spoken, talk }), hug, onThisDay, want, cozy, haul, landOf, duo, view: () => [VW, VH], camp: goCamp, tape, detail, fine: () => good, paused: () => paused, world: world_, level: () => level, polaroid, pick, shrink, showPhoto, bell, daily, today, later, VERSION, maps: MAPS, jar, tops, tall, read, unread, note: () => note_, openNotes, showCard, album: openAlbum, sound: () => [soundOn, AC?.state ?? ''], audio: () => AC, newer: v => { newer = v; freshen() }, S: () => S, need: () => need(), feel, ghosts, pings, sign, knows, postcard, teachNow: (id, i) => { delete knows[id]; Object.assign(sign, { id, i, t: 0, out: 0, gone: -9, pic: signPic(id, i) }) }, awake: () => !!lamp_, cur: () => cur, input, open: i => { open_(MAPS[i]); screen('climb') }, back, two, call, tale: () => taleNow(), summit: goSummit, voice, run: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt) }, time: n => { const t = performance.now(); for (let i = 0; i < n; i++) frame(1 / 60); return (performance.now() - t) / n }, pose: () => duo.map(m => [m.k, m.x, m.y, m.mood]), cam } // for tests
