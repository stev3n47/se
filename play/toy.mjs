// The rope toy: two plain boxes, one rope, one screen. The physics is levels/lib/physics.mjs, untouched. This file runs it 60 times
// a second and draws what it says. Buttons are in input.mjs, deaths and campfires in rules.mjs, the sliders in sliders.mjs.
import Phaser from './vendor/phaser-4.3.0.esm.min.js'
import { FEEL, T, HELD, world, points, pivot, gap, hangs } from '../levels/lib/physics.mjs'
import { SLOW, start, restart, step } from './rules.mjs'
import { Input } from './input.mjs'
import { makeSliders, changed, asText } from './sliders.mjs'

const $ = q => document.querySelector(q), { abs, min, max, sqrt, PI, atan2, sin, cos, exp, floor, round } = Math
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const NAME = ['Orange', 'Blue']
const C = { sky: 0xd9e6ea, rock: 0x3f4f58, edge: 0x8aa3ab, chalk: 0xf3f0e6, rope: 0x6b4423, net: 0xa98a5c, ring: 0xc99a1e, danger: 0xd23c32, who: [0xf0701f, 0x2b6fe0], dark: [0x9c4410, 0x17448f], ink: 0x1d2a30 }
const STEP = 1 / 60
const WHOLE = 24.5, CLOSE = 16.25 // how many tiles you see: the whole screen, or about 390 pixels of it
const GIVE_UP = 1500, COUNT = 600 // milliseconds

const rows = (await (await fetch(new URL('../levels/rope-toy/map.txt', import.meta.url))).text()).replace(/\r/g, '').trimEnd().split('\n')
const W = world(rows), G = start(W)
const LEDGE = 10 * T, SHAFT = [21 * T, 24 * T] // the top of the deadly drop, and its two sides
const LABELS = [['Cliff gap', 6.5, 14.6], ['Net', 1.6, 9.4], ['Ring', 7.8, 8.4], ['Tiny foothold', 11, 13.6], ['Swing rope', 12.2, 9.3], ['Get pulled up', 17.6, 20.2], ['13 tiles', 22.5, 9.4]]
const ROCK_LABELS = [['Tall wall', 19.5, 13.5], ['Tall wall', 2, 18.5]]

// ---- the small things around the game
const opts = { wake: false, close: false, lefty: false, ...(() => { try { return JSON.parse(localStorage.getItem('rope-toy-options')) } catch {} })() }
let toastTimer
const say = text => { $('#toast').textContent = text; $('#toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 3200) }
let counting = 0, quitting = 0
const input = new Input($('#pad'), {
  count: () => { counting = performance.now() },
  giveUp: on => { quitting = on ? quitting || performance.now() : 0 },
  noPads: () => { $('#pads').textContent = 'This page isn’t allowed to see controllers. Try it in the phone’s browser instead of an app' },
  pads: list => { $('#pads').textContent = list.length ? list.map((i, n) => `Controller ${n + 1} plays ${NAME[i]}`).join('. ') : 'No controller yet. Press any button on it' ; if (list.length) say(list.map((i, n) => `Controller ${n + 1} plays ${NAME[i]}`).join('. ')) }
})
const again = () => { input.on.forEach(c => c.hold.delete('stay')); snap() }
const HAPPENED = {
  died: i => say(G.S.over ? 'Both down' : `${NAME[i]} fell too far. ${NAME[1 - i]} has to drag the body`),
  over: () => { again(); say('Both down. Back to the start') }, wet: () => { again(); say('In the water. Back to the start') }, woke: i => say(`${NAME[i]} is awake`)
}

// ---- drawing between two steps, so it's smooth on any screen
let was, now, sag = FEEL.rope
const tilt = [0, 0]
const pose = () => ({ p: G.S.p.map(p => [p.x, p.y]), k: G.S.knots.map(k => [k.x, k.y]) })
const snap = () => { was = now = pose(); tilt.fill(0); sag = FEEL.rope; cam.set = 0 }
const cam = { x: 0, y: 0, vx: 0, vy: 0, set: 0 }
snap()

class Toy extends Phaser.Scene {
  create() {
    const g = () => this.add.graphics()
    this.back = g(); this.labels = LABELS.map(l => this.label(...l, '#5d7780')); this.far = g(); this.ropeG = g(); this.rock = g(); this.near = ROCK_LABELS.map(l => this.label(...l, '#a9bcc2')); this.men = g(); this.bars = g()
    this.drawRock(); this.time0 = 0; this.left = 0
    fit(); new ResizeObserver(fit).observe($('#stage'))
    $('#loading').remove()
  }
  label(text, x, y, color) { return this.add.text(x * T, y * T, text, { fontFamily: 'system-ui, sans-serif', fontSize: 15, color }).setOrigin(.5) }

  update() {
    const t = performance.now(), dt = min(.1, (t - (this.time0 || t)) / 1000); this.time0 = t
    input.poll(); this.clocks(t)
    this.left += dt * (G.beat && !calm.matches ? SLOW : 1)
    while (this.left >= STEP) {
      this.left -= STEP; was = now
      const slow = G.beat, news = step(G, input.sample())
      now = pose()
      for (const [what, i] of news) HAPPENED[what](i)
      if (!slow && G.beat && !calm.matches) this.left *= SLOW // the beat starts on this very step
    }
    this.look(dt); this.draw(this.left / STEP, dt)
  }

  /** the countdown and the give up button run on real time, slow motion or not */
  clocks(t) {
    const n = counting ? floor((t - counting) / COUNT) : 9, el = $('#count'), text = n < 3 ? String(3 - n) : n < 5 ? 'Go' : ''
    if (el.textContent !== text) { el.textContent = text; el.classList.toggle('go', text === 'Go'); if (!text) counting = 0 }
    const k = quitting ? min(1, (t - quitting) / GIVE_UP) : 0; $('#quit').style.setProperty('--k', k)
    if (k === 1) { quitting = 0; restart(G); again(); now = was = pose(); say('Back to the start, both alive') }
    $('#pull').classList.toggle('lit', !!hangs(W, G.S, 1 - input.me))
  }

  /** the camera glides after the two of you and never bounces: a spring with damping 1 and response .4 */
  look(dt) {
    const c = this.cameras.main, tiles = opts.close ? CLOSE : WHOLE, zoom = c.width / (tiles * T), half = tiles * T / 2, [a, b] = now.p, side = WHOLE * T / 2 - W.PW / 2
    const tx = opts.close ? clamp((a[0] + b[0]) / 2, half - side, W.PW + side - half) : W.PW / 2, ty = opts.close ? clamp((a[1] + b[1]) / 2 - FEEL.waist, half - side * 2, W.PH - half) : W.PH - half
    if (!cam.set) { cam.x = tx; cam.y = ty; cam.vx = cam.vy = 0; cam.set = 1 }
    const w = 2 * PI / .4, e = exp(-w * dt)
    for (const [p, v, to] of [['x', 'vx', tx], ['y', 'vy', ty]]) { const d = cam[p] - to, k = cam[v] + w * d; cam[p] = to + (d + k * dt) * e; cam[v] = (cam[v] - w * k * dt) * e }
    c.setZoom(zoom).centerOn(cam.x, cam.y)
  }

  drawRock() {
    const g = this.rock, b = this.back
    g.fillStyle(C.rock)
    for (let r = 0; r < W.h; r++) for (let x = 0, n; x < W.w; x += n || 1) { n = 0; while (x + n < W.w && rows[r][x + n] === '#') n++; if (n) g.fillRect(x * T, r * T, n * T, T + .5) }
    g.fillRect(-2 * T, -4 * T, 2 * T, W.PH + 8 * T); g.fillRect(W.PW, -4 * T, 2 * T, W.PH + 8 * T); g.fillRect(-2 * T, W.PH, W.PW + 4 * T, 4 * T) // the edges of the screen are rock too: you can cling to them
    g.fillStyle(C.edge)
    for (let r = 0; r < W.h; r++) for (let x = 0, n; x < W.w; x += n || 1) { n = 0; while (x + n < W.w && rows[r][x + n] === '#' && rows[r - 1]?.[x + n] !== '#') n++; if (n) g.fillRect(x * T, r * T, n * T, 3) }
    rows.forEach((row, r) => [...row].forEach((c, x) => { // chalk marks: good spots to cling
      if (c !== '+') return; const s = rows[r][x + 1] === '#' ? 1 : -1, X = s > 0 ? (x + 1) * T + 5 : x * T - 5
      g.fillStyle(C.chalk); for (const dy of [2, 9, 16]) g.fillRect(X - 3, r * T + dy, 6, 4)
    }))
    for (const [x, y] of W.fires) { g.fillStyle(0x5b3b22); g.fillRect(x - 9, y - 4, 18, 4); g.fillStyle(0xf2b51d); g.fillTriangle(x - 7, y - 4, x + 7, y - 4, x, y - 20); g.fillStyle(0xfff1b8); g.fillTriangle(x - 3, y - 4, x + 3, y - 4, x, y - 12) }
    b.lineStyle(2, C.edge)
    for (const r of W.rings) b.lineBetween(r.x, -4 * T, r.x, r.y - 6)
    rows.forEach((row, r) => [...row].forEach((c, x) => { if (c === 'Z') { for (const d of [-.1, 1.1]) b.lineBetween((x + d) * T, -4 * T, (x + d) * T, (r + 1) * T - 5); b.fillStyle(0x7a5a36); b.fillRect(x * T - 6, (r + 1) * T - 7, T + 12, 7) } }))
  }

  draw(k, dt) {
    const S = G.S, at = i => [mix(was.p[i][0], now.p[i][0], k), mix(was.p[i][1], now.p[i][1], k)], xy = [at(0), at(1)]
    const V = { ...S, p: S.p.map((p, i) => ({ ...p, x: xy[i][0], y: xy[i][1] })) }, knots = now.k.map((q, i) => [mix(was.k[i][0], q[0], k), mix(was.k[i][1], q[1], k)])
    const slot = p => { const o = W.knots[p.ref], q = knots[p.ref], u = 1 - p.slot * 30 / o.r; return [mix(o.x, q[0], u), mix(o.y, q[1], u)] }

    // things to grab, and how far down the drop is deadly
    const f = this.far.clear(), line = LEDGE + FEEL.deadly
    if (line < W.PH - T) { f.fillStyle(C.danger, .16); f.fillRect(SHAFT[0], line, SHAFT[1] - SHAFT[0], W.PH - T - line); f.fillStyle(C.danger); for (let x = SHAFT[0]; x < SHAFT[1]; x += 12) f.fillRect(x, line - 1, 7, 2) }
    f.lineStyle(2, C.net); rows.forEach((row, r) => [...row].forEach((c, x) => { if (c === 'N') for (const d of [0, 1, 2]) { f.lineBetween(x * T, (r + d / 3) * T, (x + 1) * T, (r + d / 3) * T); f.lineBetween((x + d / 3) * T, r * T, (x + d / 3) * T, (r + 1) * T) } }))
    f.lineStyle(4, C.net); W.knots.forEach((o, i) => { const [x, y] = knots[i]; f.lineBetween(o.x, o.y, x, y); f.fillStyle(C.net); f.fillCircle(x, y, 6); f.fillCircle(mix(x, o.x, 30 / o.r), mix(y, o.y, 30 / o.r), 5) })
    f.lineStyle(4, C.ring); for (const r of W.rings) f.strokeCircle(r.x, r.y, 8)

    this.drawRope(V, dt)
    const m = this.men.clear(), h = this.bars.clear()
    V.p.forEach((p, i) => { if (p.dead) this.body(m, V, p, i, dt); else this.box(m, p, i, p.hold === HELD.knot ? slot(p) : p.hold === HELD.ring ? [W.rings[p.ref].x, W.rings[p.ref].y] : null) })
    V.p.forEach((p, i) => { if (!p.dead) this.grip(h, p) })
  }

  /** the rope runs through points(S), behind the rock. It hangs in a curve when it's slack and is straight when it's tight */
  drawRope(V, dt) {
    const g = this.ropeG.clear(), P = points(V), used = gap(W, V), L = V.lock || FEEL.rope
    sag += (L - sag) * (1 - exp(-18 * dt))
    const slack = max(0, max(sag, used) - used), tight = L - used < 2.5, line = [], long = P.reduce((b, p, i) => i && Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > b[1] ? [i, Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])] : b, [1, -1])[0]
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], d = Math.hypot(bx - ax, by - ay), dip = i === long && slack > 1 ? .45 * sqrt((d + slack) ** 2 - d * d) : 0, n = dip ? 18 : 1, wide = dip ? min(9, slack * .12) * max(0, 1 - d / 40) : 0 // standing close together, it hangs in a loop
      for (let q = i > 1 ? 1 : 0; q <= n; q++) {
        const u = q / n, x = mix(ax, bx, u) - (bx < ax ? -1 : 1) * wide * sin(2 * PI * u), y0 = mix(ay, by, u), low = y0 + dip * 4 * u * (1 - u); let y = low
        if (dip && !W.at(x, y0)) for (let r = floor(y0 / T) + 1; r * T <= low; r++) if (W.at(x, r * T + 1)) { y = min(low, r * T - 1); break } // slack rope lies on the ground
        line.push({ x, y })
      }
    }
    g.lineStyle(tight ? 4 : 3, C.rope).strokePoints(line, false)
  }

  box(g, p, i, grab) {
    const holding = p.hold > 0, squat = p.hold === HELD.ground, w = squat ? 20 : 16, h = squat ? 35 : 40, shake = p.hold === HELD.wall && p.arm < FEEL.slip && !calm.matches ? (G.S.t % 4 < 2 ? 1 : -1) : 0, x = p.x - w / 2 + shake, y = p.y - h
    if (grab) { g.lineStyle(5, C.dark[i]); g.lineBetween(p.x, p.y - 30, grab[0], grab[1]) }
    if (p.hold === HELD.wall) { g.lineStyle(5, C.dark[i]); g.lineBetween(p.x, p.y - 30, p.x + p.side * 11, p.y - 36) }
    if (squat) { g.fillStyle(C.dark[i]); g.fillRect(p.x - 13, p.y - 5, 26, 5) }
    g.fillStyle(C.who[i]); if (i) g.fillRoundedRect(x, y, w, h, { tl: 8, tr: 8, bl: 0, br: 0 }); else g.fillRect(x, y, w, h) // a flat top and a round top, so you can tell them apart without colour
    if (holding) { g.lineStyle(2, C.ink); if (i) g.strokeRoundedRect(x, y, w, h, { tl: 8, tr: 8, bl: 0, br: 0 }); else g.strokeRect(x, y, w, h) }
    g.fillStyle(C.ink); g.fillRect(p.x + shake + p.face * 4 - 2, y + 9, 4, 4) // which way they face
  }

  /** a body: low and flat, and it tilts with the rope */
  body(g, V, p, i, dt) {
    const [qx, qy] = pivot(V, i), dx = qx - p.x, dy = qy - p.y + 8, pulled = gap(W, V) > (V.lock || FEEL.rope) - 4
    let to = 0; if (pulled && (dx || dy)) { to = atan2(dy, dx); if (to > PI / 2) to -= PI; if (to <= -PI / 2) to += PI; if (p.on) to = clamp(to, -.35, .35) }
    let d = to - tilt[i]; if (d > PI / 2) d -= PI; if (d < -PI / 2) d += PI; tilt[i] += d * (1 - exp(-12 * dt)); if (tilt[i] > PI / 2) tilt[i] -= PI; if (tilt[i] < -PI / 2) tilt[i] += PI
    const a = tilt[i], hl = 18, hh = 6, c = cos(a), s = sin(a), y = p.on ? p.y - abs(s) * hl - abs(c) * hh : p.y - 8, at = (u, v) => ({ x: p.x + u * c - v * s, y: y + u * s + v * c })
    g.fillStyle(C.who[i]); g.fillPoints([at(-hl, -hh), at(hl, -hh), at(hl, hh), at(-hl, hh)], true)
    g.lineStyle(2, C.dark[i]); g.strokePoints([at(-hl, -hh), at(hl, -hh), at(hl, hh), at(-hl, hh)], true)
    for (const v of [-1, 1]) { const A = at(8 - 3, -3 * v), B = at(8 + 3, 3 * v); g.lineStyle(2, C.ink); g.lineBetween(A.x, A.y, B.x, B.y) } // a cross for an eye
  }

  /** the grip bar: only there when some of it is gone */
  grip(g, p) {
    const net = p.hold === HELD.net, k = clamp(net ? p.grip / FEEL.grip : p.arm / FEEL.wall, 0, 1); if (k > .995) return
    const bad = net ? k < .2 : p.arm < FEEL.slip, sore = net ? k < .5 : p.arm < FEEL.strain, x = p.x - 14, y = p.y - 52
    g.fillStyle(C.ink); g.fillRect(x - 1.5, y - 1.5, 31, 8); g.fillStyle(bad ? 0xff5a4d : sore ? 0xffb02e : 0x8fe08a); g.fillRect(x, y, 28 * k, 5)
  }
}

// ---- the canvas has as many pixels as the screen really has, so plain boxes stay sharp
const dpr = () => min(3, devicePixelRatio || 1), size = () => max(200, floor($('#stage').clientWidth))
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'stage', backgroundColor: C.sky, banner: false, scale: { mode: Phaser.Scale.NONE, width: round(size() * dpr()), height: round(size() * dpr()), zoom: 1 / dpr() }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, audio: { noAudio: true }, scene: Toy })
function fit() {
  const n = round(size() * dpr()), scene = game.scene.scenes[0]
  if (game.scale.zoom !== 1 / dpr()) game.scale.setZoom(1 / dpr())
  if (game.scale.width !== n) game.scale.resize(n, n)
  cam.set = 0
  for (const t of [...scene.labels, ...scene.near]) t.setResolution(max(1, n / (WHOLE * T)))
}

// ---- the buttons above the thumbs. They work on a finger's own press, because a phone sends no click while another finger is holding on
const press = (el, down, up) => {
  let id = null
  el.addEventListener('pointerdown', e => { if (e.button || id !== null) return; id = e.pointerId; el.classList.add('down'); down?.() })
  const end = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('down'); const r = el.getBoundingClientRect(); up?.(e.type === 'pointerup' && e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12) }
  addEventListener('pointerup', end); addEventListener('pointercancel', end)
  el.addEventListener('contextmenu', e => e.preventDefault())
  el.addEventListener('click', e => { if (e.detail === 0 && down === undefined) up?.(true); else if (e.detail === 0 && !up) down() ; el.blur() })
}
press($('#go'), () => { counting = performance.now() })
press($('#quit'), () => { quitting = performance.now() }, () => { quitting = 0 })
const whose = () => { $('#swap b').textContent = NAME[input.me]; document.body.dataset.me = input.me }
press($('#swap'), undefined, ok => { if (ok) { input.swap(G.S.p[input.me].hold > 0); whose() } })
const panel = $('#panel'), open = on => { document.body.classList.toggle('tuning', on); $('#tune').setAttribute('aria-expanded', on) }
press($('#tune'), undefined, ok => { if (ok) open(!document.body.classList.contains('tuning')) })
$('#close').addEventListener('click', () => open(false))

const apply = () => { G.wake = opts.wake; document.body.classList.toggle('lefty', opts.lefty); try { localStorage.setItem('rope-toy-options', JSON.stringify(opts)) } catch {} }
for (const el of document.querySelectorAll('[data-opt]')) { el.checked = !!opts[el.dataset.opt]; el.addEventListener('change', () => { opts[el.dataset.opt] = el.checked; apply(); el.blur() }) }
apply(); whose()

const sliders = makeSliders($('#sliders'), () => { const n = changed().length; $('#changed').textContent = n ? `${n} changed` : 'Same as the file'; $('#tune i').textContent = n || '' })
$('#reset').addEventListener('click', e => { sliders.reset(); e.currentTarget.blur() })
$('#copy').addEventListener('click', async e => {
  const text = asText(), box = $('#text'); e.currentTarget.blur(); box.value = text
  try { await navigator.clipboard.writeText(text); box.hidden = true; $('#copied').textContent = 'Copied. Paste it over FEEL in levels/lib/physics.mjs' }
  catch { box.hidden = false; box.focus(); box.select(); let ok = false; try { ok = document.execCommand('copy') } catch {} $('#copied').textContent = ok ? 'Copied. Paste it over FEEL in levels/lib/physics.mjs' : 'This browser won’t copy for me. The values are selected below: copy them by hand' }
})

self.toy = { G, W, FEEL, input, opts, cam, game, Phaser, asText, sliders: sliders.count } // for tests, and for poking at from the console
