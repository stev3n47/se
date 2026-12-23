// ---- time, camera, words, worlds and levels
let cur = null, clock = 0, playing = !calm, last = 0, veil = 1, act = null, world, at = 0, made = [], alone = [], solo = false, cardTimer, load = 0
const bound = () => { const b = cur; cam.x = b.W * T <= VW ? (b.W * T - VW) / 2 : clamp(cam.x, 0, b.W * T - VW); cam.y = b.H * T <= VH ? b.H * T - VH : clamp(cam.y, -20, b.H * T - VH) }
const aim = () => [(lead.x + tail.x) / 2 - VW / 2, (lead.y + tail.y) / 2 - VH * .56]
function step(dt) {
  if (!cur) return; now += dt; veil = Math.max(0, veil - dt * 2.6); const h = act && !act.go ? 1.6 : 1; head.x = calm ? 0 : Math.sin(now * .45) * 7 * h; head.y = calm ? 0 : Math.sin(now * .31 + 1) * 3 * h
  if (slow > 0) { slow -= dt; dt *= .15 } if (playing && !act) clock += dt
  climb(); dress(0, dt); dress(1, dt); ropeStep(clamp(dt, .001, .034)); live2(dt); air(dt)
  if (!cam.free) { const [tx, ty] = aim(), k = 1 - Math.exp(-dt * 4.2); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k } else { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const f = Math.exp(-dt * 4); cam.vx *= f; cam.vy *= f }
  bound(); if (playing && !act && clock >= cur.run.end - .9) act = calm ? { t: 0, end: 1, out: 1, go: 1 } : { t: 0, end: 3.4, out: 1, pic: model() }
}
function frame(dt) {
  step(dt)
  if (act) { act.t += dt; const u = act.out ? clamp(act.t / 1.3, 0, 1) : 1 - clamp((act.t - .9) / 1.25, 0, 1), k = u * u * (3 - 2 * u); if (act.pic) { const p = act.pic, w = VW * (p.w / VW) ** k, h = VH * (p.h / VH) ** k, e = (w - VW) / (p.w - VW || 1), x = mix(cam.x, p.x, e), y = mix(cam.y, p.y, (h - VH) / (p.h - VH || 1)); if (k > .002) show(p.c, x - p.x, y - p.y, w, h, true) ; else { draw(now); show() } if (++act.n % 9 === 0 && load < 5) { const o = model(); act.pic = o } act.n ||= 1 } if (act.t > act.end) { const out = act.out; act = null; if (out) pick((at + 1) % world.levels.length) } if (act) return }
  const t0 = performance.now(); draw(now); show(); load = load * .95 + (performance.now() - t0) * .05; if (load > 13 && good) good = 0
}
const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!document.hidden) frame(dt); requestAnimationFrame(loop) }
const NICE = ['otter', 'first snow', 'midnight ramen', 'lighthouse', 'peach', 'thunder', 'paper boat', 'sunday', 'marmalade', 'tangerine', 'lullaby', 'campfire', 'blue door', 'honeybee', 'long way home', 'saltwater', 'lanterns', 'pebble', 'july', 'umbrella']
// ---- making levels happens beside the page, so nothing stutters. A level counts only once the test pair has climbed it
const work = plan => { const r = LIB.seed.makeLevel(plan, D); return { shape: r.shape, rows: r.rows, set: r.set, keys: Float64Array.from(r.pair?.keys ?? []), log: r.pair?.log ?? [] } }
// one of them falls too far, and the other has to get to the end with the body on the rope. This finds a way, move by move
const rescue = ({ rows, set, me, keys: pair }) => { const L = LIB.lone, d = L.drop(rows, me), s = d ? null : L.slip(rows, set, D, pair); me = s?.me ?? me; const r = L.alone(rows, set, D, me, { most: 1.5e6, tries: 2, S: (d ?? s)?.S, from: s?.from ?? 0 }), keys = s ? Array.from(pair.slice(0, s.k * 4)) : []; for (let i = ((d ?? s)?.n ?? 0) * 4; i > 0; i--) keys.push(0); for (const k of L.record(r.way, me)) keys.push(k); return { start: s ? null : d?.start ?? r.start, keys: Float64Array.from(keys), ok: r.ok, me, lone: true, fell: !!(d ?? s) } }
let maker = null, want = 0, asked = ''
try { maker = new Worker(URL.createObjectURL(new Blob([`const LIB=(${library})(),D=${JSON.stringify(D)},work=${work},rescue=${rescue};onmessage=e=>postMessage({tag:e.data.tag,i:e.data.i,solo:e.data.solo,lv:e.data.solo?rescue(e.data.solo):work(e.data.plan)})`], { type: 'text/javascript' }))); maker.onmessage = e => arrived(e.data); maker.onerror = () => { maker = null; asked = ''; ask() } } catch { maker = null }
function ask() { if (asked) return; if (solo && made[want] && !alone[want]) { const i = want, tag = asked = world.word, m = made[i], job = { rows: m.rows, set: m.set, keys: m.keys, me: i % 2 }; if (maker) maker.postMessage({ tag, i, solo: job }); else setTimeout(() => arrived({ tag, i, solo: job, lv: rescue(job) }), 30); return }
  const i = made[want] ? world.levels.findIndex((_, k) => !made[k]) : want; if (i < 0) return; const plan = world.levels[i], tag = asked = world.word; if (maker) maker.postMessage({ tag, i, plan }); else setTimeout(() => arrived({ tag, i, lv: work(plan) }), 30) }
function arrived({ tag, i, lv, solo: one }) { asked = ''; if (one && tag === world.word) { alone[i] = { ...made[i], ...lv }; if (i === want && waiting && solo) pick(i) } else if (tag === world.word) { made[i] = lv; const c = thumb(lv), q = $(`#levels button[data-i="${i}"] canvas`); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); if (i === want && waiting) pick(i) } ask() }
let waiting = false
const NOTE = [$('#note').textContent, 'Falling too far kills. The survivor presses the same buttons you will, and the body slides, hangs and swings on the rope.']
function pick(i, first) {
  want = i; document.querySelectorAll('#levels button').forEach((q, k) => q.setAttribute('aria-current', k === i)); waiting = !(solo ? alone : made)[i]; $('#load').textContent = solo ? 'One of them is about to fall too far. Working out how the other can finish' : 'The climbers are testing this one'; $('#load').classList.toggle('on', waiting); if (waiting) return ask()
  at = i; const p = world.levels[i], lv = (solo ? alone : made)[i]; cur = bake(lv); clock = 0; cam.free = 0; veil = 1; bits = []; ripples = []; passer = null; rewind();[cam.x, cam.y] = aim(); bound()
  const [deep, mid, hot, ink, wood, dark] = cur.look.css, s = document.documentElement.style; for (const [k, v] of Object.entries({ deep, mid, hot, hotink: ink, wood, wooddark: dark })) s.setProperty('--' + k, v)
  const c = $('#card'), [a, n, z] = c.children; a.textContent = `${world.name}, level ${i + 1}`; n.textContent = p.name; z.textContent = !solo ? `${LANDNAME[p.land]}: ${SHAPE[lv.shape]}` : lv.ok ? lv.fell ? 'One falls too far. The other drags the body to the end' : 'No drop here is deadly, so one starts out dead' : 'One dies. This time the other gets stuck, and it is back to the campfire'; $('#plaque').textContent = p.name; c.classList.add('on'); clearTimeout(cardTimer); cardTimer = setTimeout(() => c.classList.remove('on'), calm ? 6000 : 3000)
  document.querySelectorAll('#levels button').forEach((q, k) => { if (k === i && !first) q.parentNode.scrollTo({ left: q.offsetLeft - 120, behavior: calm ? 'auto' : 'smooth' }) })
  motes = Array.from({ length: 34 }, (_, k) => ({ x: k * 97 % 900, y: k * 61 % 700, v: p.land === 'town' ? 6 : 10, r: p.land === 'wreck' ? 14 : p.land === 'town' ? 9 : -5, s: .5 + k % 5 * .2, p: .2 + k % 4 * .25, w: k % 5 ? 1 : 2, a: .25 + k % 4 * .15 }))
  writeTune(world.word, p.land, i); setPlay(!calm); act = calm ? null : { t: 0, end: 2.15, pic: model(), n: 1 }
}
function build6(word) {
  word = tidyWord(word) || NICE[0]; world = makeWorld(word); made = []; alone = []; $('#word').value = word
  $('#levels').innerHTML = world.levels.map((l, i) => `<button type="button" data-i="${i}"><canvas></canvas><span></span></button>`).join(''); world.levels.forEach((l, i) => { $(`#levels button[data-i="${i}"] span`).textContent = l.name })
  $('#levels').scrollLeft = 0; pick(0, true)
  try { localStorage.setItem('seed-word', word); history.replaceState(null, '', '#' + (/^[a-z0-9 ]+$/.test(word) ? word.replace(/ /g, '-') : '')) } catch {}
}
function setPlay(v) { playing = v; $('#play').textContent = v ? 'Pause' : 'Play'; if (v) cam.free = 0 }
$('#form').addEventListener('submit', e => { e.preventDefault(); $('#word').blur(); build6($('#word').value) })
$('#dice').addEventListener('click', () => { let w; do w = NICE[Math.random() * NICE.length | 0]; while (w === world.word); build6(w) })
$('#levels').addEventListener('click', e => { const q = e.target.closest('button'); if (q) pick(+q.dataset.i) })
$('#play').addEventListener('click', () => setPlay(!playing || !!cam.free)); $('#route').addEventListener('click', e => { showRoute = !showRoute; e.currentTarget.setAttribute('aria-pressed', showRoute) })
$('#solo').addEventListener('click', e => { solo = !solo; e.currentTarget.setAttribute('aria-pressed', solo); $('#note').textContent = solo ? NOTE[1] : NOTE[0]; pick(want) })
$('#sound').addEventListener('click', e => { soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn); if (soundOn) openSound(); else AC?.suspend() })
document.addEventListener('visibilitychange', () => { if (AC && soundOn) document.hidden ? AC.suspend() : AC.resume() })
let grab = null
cv.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: performance.now(), px: e.clientX, py: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); cam.vx = cam.vy = 0 })
cv.addEventListener('pointermove', e => { if (!grab || act) return; const dx = (e.clientX - grab.x) / zoom, dy = (e.clientY - grab.y) / zoom; if (!grab.moved && Math.hypot(dx, dy) < 7) return; grab.moved = 1; if (!cam.free) { cam.free = 1; playing = false; $('#play').textContent = 'Follow' } const n = performance.now(), dt = Math.max(8, n - grab.t) / 1000; cam.vx = -(e.clientX - grab.px) / zoom / dt; cam.vy = -(e.clientY - grab.py) / zoom / dt; grab.t = n; grab.px = e.clientX; grab.py = e.clientY; cam.x = grab.cx - dx; cam.y = grab.cy - dy; bound() })
cv.addEventListener('pointerup', e => { if (grab && !grab.moved) { if (act) act.t = act.out ? act.end : Math.max(act.t, .9); else { const r = cv.getBoundingClientRect(); touch((e.clientX - r.left) / zoom + cam.x, (e.clientY - r.top) / zoom + cam.y) } } else if (grab && performance.now() - grab.t > 80) cam.vx = cam.vy = 0; grab = null })
cv.addEventListener('pointercancel', () => { grab = null })
const fit = new ResizeObserver(() => { size(); if (cur) { bound(); draw(now); show() } }); fit.observe($('#glass'))
const start = data => ready.then(() => { size(); let w = data?.word || decodeURIComponent(location.hash.slice(1)); try { w ||= localStorage.getItem('seed-word') } catch {} build6(w || 'lanterns'); requestAnimationFrame(loop) })
addEventListener('hashchange', () => { const w = tidyWord(decodeURIComponent(location.hash.slice(1))); if (w && w !== world?.word) build6(w) })
self.claude?.hot?.snapshot?.(() => ({ word: $('#word').value })); self.claude?.hot?.ready ? self.claude.hot.ready(start) : start(self.claude?.hot?.data)
self.__peek = { // for tests
  ready: i => !!(solo ? alone : made)[i], solo: v => { solo = v; pick(want) }, lone: i => alone[i], set: (i, t) => { if (i !== at || !cur) pick(i); act = null; playing = true; veil = 0; if (t < clock) { clock = 0; rewind(); for (const f of cur.fires) f.lit = f.size = 0 } while (clock < t) { clock = Math.min(t, clock + 1 / 30); climb(true); dress(0, 1 / 30); dress(1, 1 / 30); ropeStep(1 / 30); live2(1 / 30) } playing = false; [cam.x, cam.y] = aim(); bound(); draw(now); show() },
  end: () => cur.run.end, stop: () => setPlay(false), touch: (x, y) => touch(x + cam.x, y + cam.y), run: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) frame(dt) }, time: n => { const t = performance.now(); for (let i = 0; i < n; i++) { step(.016); act = null; draw(now); show() } return (performance.now() - t) / n },
  model: () => { act = { t: 0, end: 9, pic: model(), n: 1 }; frame(.001) }, bits: () => bits.length, act: () => act && [act.t, !!act.out], at: () => at, stepq: t => { playing = true; clock = t; climb(true); dress(0, 1 / 60); dress(1, 1 / 60) }, pose: () => duo.map(m => [m.x, m.y, m.k, m.f, m.x + m.ox, m.y + m.oy]), info: () => [world.name, world.levels.map((l, i) => [l.name, l.land, l.shape, l.light, made[i]?.keys.length / 240])], cur: () => cur, log: i => made[i].log, state: () => S, held: () => S.p.map(p => p.hold) }
