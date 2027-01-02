// ---- the climb. The test pair pressed real buttons to get through this level. Here the same buttons go through the
// game's own physics again, so every jump, swing and landing on screen is the real thing and nothing follows a drawn line
const PX = LIB.physics, REST = { x: 0, jump: false, hold: false, pull: false }, STAY = { ...REST, hold: true }, WAIT = calm ? .2 : 1.1, OUTRO = 3.2
const soul = () => ({ x: 0, y: 0, vx: 0, vy: 0, ox: 0, oy: 0, d: 'R', f: 'idle_R_0', k: 'idle', t: 0, far: 0, down: 9, a: 0, v: 0, foot: 0, turn: 0, ko: 0, air: 0, vault: 0, next: '', wait: 0, glee: 0, near: 0, heavy: 0, mood: '' }), duo = [soul(), soul()], [lead, tail] = duo, body = duo
let S = null, was = null, tk = 0, pressed = [REST, REST], reel = 0, passed = 0, tugged = 0, calmFor = 99
const press = (run, k) => k < run.n ? run.live ? run.live() : LIB.climber.buttons(run.keys, k) : run.lone ? [STAY, STAY] : [REST, REST]
const mark = () => ({ p: S.p.map(p => [p.x, p.y]), k: S.knots.map(q => [q.x, q.y]) })
/** the step on screen right now, with its fraction. Trolleys are drawn from it */
const beat = () => Math.max(0, S.t - 1 + clamp((clock - WAIT) * 60 - tk, 0, 1))
const opening = b => b.run.start ? PX.copy(b.run.start) : PX.begin(b.G)
function rewind() { S = opening(cur); was = mark(); tk = 0; reel = 0; souls.length = 0; pressed = [REST, REST]; duo.forEach((m, i) => Object.assign(m, soul(), { x: S.p[i].x, y: S.p[i].y })); ropeReset() }
/** catch the physics up with the clock, 60 steps a second, and notice what happened on the way */
function climb(quiet) {
  const run = cur.run, want = Math.min(run.n + OUTRO * 60, Math.max(0, Math.floor((clock - WAIT) * 60)))
  while (tk < want) {
    const old = S.p.map(p => ({ on: p.on, hold: p.hold, wind: p.wind, cart: p.cart, vx: p.vx, vy: p.vy, y: p.y })), lock = S.lock, before = S.p.map((_, i) => PX.hangs(cur.G, S, i)); if (run.next) { const q = run.next(tk); if (!q) break; was = mark(); S = q } else { was = mark(); pressed = press(run, tk); (run.tick ?? PX.tick)(cur.G, S, pressed) } tk++; reel = S.lock && (S.lock < lock || !lock) ? 6 : reel - 1
    S.p.forEach((p, i) => { const up = was.p[i][1] - p.y, m = duo[i]; if (up > 11 || p.hold === 1 && !old[i].on && Math.abs(was.p[i][0] - p.x) > 7) { m.oy += up; m.ox += was.p[i][0] - p.x; was.p[i] = [p.x, p.y]; m.vault = .2 } else { const dx = p.x - was.p[i][0] - p.vx / 60, dy = p.y - was.p[i][1] - p.vy / 60; if (Math.abs(dx) + Math.abs(dy) > 7 && !p.on) { m.ox -= dx; m.oy -= dy; was.p[i] = [p.x - p.vx / 60, p.y - p.vy / 60] } } }) // over the lip of a ledge: they climb it, they don't pop up
    if (quiet) continue
    const caught = S.p.findIndex((_, i) => PX.hangs(cur.G, S, i) && !before[i] && calmFor > 20); calmFor = S.tight ? 0 : calmFor + 1
    if (caught >= 0) { const f = S.p[caught], hard = clamp(Math.abs(f?.vy ?? 0) / 500, .15, 1); flash = 1; punch = Math.max(punch, hard * .9); kick.vy += 30 + hard * 70; sfx('rope', hard); buzz(8 + hard * 14 | 0) }
    if (reel > 0 && tk - tugged > 13) { tugged = tk; const i = S.p[0].hold === 1 ? 0 : 1, p = S.p[i]; duo[i].v -= 2.2; duo[1 - i].v += 2; puff(p.x, p.y, 1, 26); sfx('rope', .15); buzz(5) } // hand over hand
    S.p.forEach((p, i) => { if (old[i].hold && !p.hold && p.vy < -300 && before[1 - i]) { sfx('launch'); punch = 1; kick.vy += 60; buzz([16, 30, 24]); for (const q of S.p) puff(q.x, q.y, 6, 90); shine(p.x, p.y - 20, 10, ['#fff6dc', '#ffd870', '#ffffff']) } }) // a launch
    S.p.forEach((p, i) => { const o = old[i], m = duo[i]
      if (before[i] && !p.on && !p.hold && !p.dead && Math.hypot(p.vx - o.vx, p.vy - o.vy) > 130) { // feet against the rock: a kick in the middle of a swing
        const s = cur.G.rock(p.x - 11, p.y - 12) || cur.G.rock(p.x - 11, p.y - 30) ? -1 : cur.G.rock(p.x + 11, p.y - 12) || cur.G.rock(p.x + 11, p.y - 30) ? 1 : 0, top = !s && cur.G.rock(p.x, p.y - 46), hard = clamp(Math.hypot(p.vx, p.vy) / 500, .2, 1)
        if (s || top) { for (let n = 0; n < 4 + hard * 7; n++) bit(p.x + s * 9, top ? p.y - 42 : p.y - rnd(2, 20), s ? -s * rnd(10, 80) : rnd(-60, 60), rnd(-40, 30), rnd(.25, .6), cur.look.dust[n % 3], rnd(1, 4) | 0, 80, 'dust'); m.v -= 2 + hard * 3; kick.vx += s * 30 * hard; sfx('land', .15 + hard * .3); buzz(6 + hard * 8 | 0) } }
      if (p.on && p.ice && !p.hold && Math.abs(p.vx) > 40 && tk % 4 === 0) { bit(p.x - Math.sign(p.vx) * 5, p.y - 2, -p.vx * .25 + rnd(-20, 20), -rnd(20, 60), .35, tk % 8 ? '#8fe0b0' : '#eafff2', 2, 260, 'drop'); if (!pressed[i]?.x && tk % 24 === 0) sfx('drag') } // wet: it sprays, and when you don't run you hear yourself slide
      if (p.on && p.slip > 0 && !p.hold && Math.abs(p.vx) > 30 && tk % 5 === 0) { puff(p.x + Math.sign(p.vx) * 6, p.y, 2, 40); if (tk % 15 === 0) { sfx('drag'); buzz(8) } } // a hard fall drags you: heels in, and dust
      if (!p.on && !p.hold && !p.dead && p.y - p.top > PX.FEEL.deadly * .7) { if (tk % 2) bit(p.x + rnd(-13, 13), p.y - rnd(-6, 44), 0, -rnd(160, 300), .2, '#ffffff', 1, 0, 'spark'); if (tk - passed > 26) { passed = tk; sfx('whoosh') } } // falling too far: the air starts to streak
      if (p.died) { if (!calm) slow = .16; punch = 1; flash = 0; kick.vy += 190; m.v -= 5; shine(p.x, p.y - 16, 14, ['#ffd870', '#fff6dc', '#ff8aa8']); puff(p.x, p.y, 14, 120); souls.push({ x: p.x, y: p.y - 26, t: 0 }); sfx('ko'); buzz([45, 40, 90]) }
      if (p.dead && p.on && Math.abs(p.vx) > 24 && tk % 9 === 0) { puff(p.x, p.y, 1, 26); if (tk % 27 === 0) sfx('drag') }
      if (p.land > 60) { const hard = clamp(p.land / 640, .2, 1); m.v -= 3.2 + hard * 4.6; m.down = 0; puff(p.x, p.y, 4 + hard * 9 | 0); kick.vy += 24 + hard * 96; sfx('land', hard); buzz(6 + hard * 12 | 0); nudge(p.x, p.y, 34, p.vx * .5, true) }
      if (p.cart && !o.cart && cur.carts) { const c = cur.carts[p.cart - 1]; if (c) c.dv += 26 + clamp(p.land / 640, 0, 1) * 70; if (p.land < 60) sfx('thud') } // the deck gives a little
      if (o.on && !p.on && p.vy < -200) { m.v += 5; puff(p.x, o.y, 4, 40); sfx('hop') }
      if (o.hold > 1 && !p.hold && p.vy < -100) { m.v += 6; if (!i || S.p[0].hold) sfx('whoosh') }
      if (p.hold > 1 && p.hold !== o.hold) {
        if (p.hold === 2) { const q = cur.G.rings[p.ref], r = cur.things.find(w => w.n.includes('ring') && Math.hypot(w.x - q.x, w.y - q.y) < 40); slow = .06; punch = Math.max(punch, .8); kick.vy += 50; if (r) r.v += clamp(p.vx || (m.d === 'R' ? 90 : -90), -110, 110); shine(q.x, q.y, 7, ['#ffffff', '#ffe9a8']); sfx('clink'); buzz(14) }
        else if (p.hold === 4) { const [x, y] = gripAt(p); slow = .05; punch = Math.max(punch, .6); shine(x, y, 6, ['#fff6dc', '#ffe0a0']); sfx('rope', .4); buzz(12) } else if (p.hold === 5) { const x = p.x + p.side * 9; for (let n = 0; n < 7; n++) bit(x, p.y - rnd(20, 38), -p.side * rnd(5, 50), rnd(-40, 10), rnd(.3, .7), '#f4f0e6', rnd(1, 3) | 0, 90, 'dust'); m.v -= 3; kick.vx += p.side * 40; sfx('land', .3); buzz(14) } else { sfx('step'); buzz(5) } }
      if (p.hold === 5 && p.arm < PX.FEEL.strain && tk % 16 === 0) bit(p.x - p.side * 6, p.y - 46, -p.side * rnd(10, 50), -rnd(20, 60), .5, '#c8ecff', 2, 300, 'drop') // it starts to hurt
      if (p.hold === 5 && p.arm < PX.FEEL.slip) { if (tk % 5 === 0) bit(p.x + p.side * 9, p.y - 34, -p.side * rnd(5, 30), rnd(0, 20), .4, cur.look.dust[1], 2, 200, 'dust'); if (tk % 12 === 0) { sfx('step'); buzz(4) } }
      if (p.wind > 0 && !(o.wind > 0)) { m.v -= 5; puff(p.x, p.y, 3, 30); sfx('rope', .3); buzz(10) } // crouched: they spring when the swing is right
      if (p.hold === 1 && !o.hold) { puff(p.x, p.y, 2, 24); sfx('step') } })
    const fast = S.p.find((p, i) => p.hold === 4 || PX.hangs(cur.G, S, i)); if (fast && Math.abs(fast.vx) > 230 && tk - passed > 34) { passed = tk; sfx('whoosh') }
  }
}
const gripAt = p => { const o = cur.G.knots[p.ref], q = S.knots[p.ref], u = 1 - p.slot * 30 / o.r; return [o.x + (q.x - o.x) * u, o.y + (q.y - o.y) * u] }
const FPS = { idle: 8, land: 20, brace: 8, grip: 7, hang: 8, haul: 11, cheer: 15, cling: 7, tumble: 24, rise: 14, apex: 10, fall: 14 }, LONG = { idle: 16, land: 5, brace: 6, grip: 6, hang: 8, haul: 8, cheer: 10, cling: 6, tumble: 12, rise: 3, apex: 2, fall: 4 }, SNAP = { rise: 1, land: 1, cheer: 1 }, ONCE = { land: 1, rise: 1, apex: 1 }
// the same move with another face, and a body to go with it: how fast each one plays, and how many pictures it has
const FACES = { steady: [8, 6], tire: [8, 6], slip: [14, 6], joy: [0, 9], dread: [16, 4], glad: [8, 8], gasp: [9, 4], sad: [6, 8], trudge: [0, 12] }
/** what goes on in their head: how heavy it is, how tired their hands are, and what is happening to the other one. k: what the body does */
function mood(i, k, dt) {
  const p = S.p[i], o = S.p[1 - i], m = duo[i], deep = q => !q.dead && !q.on && !q.hold && q.y - q.top > PX.FEEL.deadly * .7 && !PX.hangs(cur.G, S, S.p.indexOf(q)), quick = k === 'swing' && !o.dead && Math.hypot(p.vx, p.vy) > 240; if (p.dead) return ''
  m.glee = quick ? .6 : Math.max(0, m.glee - dt); m.near = k === 'idle' && !o.dead && o.on && !o.hold && Math.abs(o.x - p.x) < 50 && Math.abs(o.y - p.y) < 12 ? m.near + dt : 0
  m.heavy = k === 'haul' || k === 'brace' && (PX.hangs(cur.G, S, 1 - i) || S.tight) ? .4 : Math.max(0, m.heavy - dt); if (k === 'brace') return m.heavy > 0 ? '' : 'steady' // no weight on the rope yet: ready for it
  if (k === 'cling') return p.arm < PX.FEEL.slip ? 'slip' : p.arm < PX.FEEL.strain ? 'tire' : ''
  if (k === 'grip') return p.hold === 3 && p.grip < 1 ? 'tire' : ''
  if (k === 'swing') return m.glee > 0 ? 'joy' : ''
  if (k === 'fall' || k === 'tumble' || k === 'apex') return deep(p) ? 'dread' : ''
  if (k === 'run') return o.dead && PX.gap(cur.G, S) > (S.lock || PX.FEEL.rope) - 8 ? 'trudge' : ''
  if (k !== 'idle') return ''
  return o.dead ? 'sad' : deep(o) || o.hold === 5 && o.arm < PX.FEEL.slip ? 'gasp' : m.near > 1.6 && m.near % 9 < 4.6 ? 'glad' : ''
}
/** choose the picture for climber i from what their body is really doing */
function dress(i, dt) {
  const p = S.p[i], o = S.p[1 - i], m = duo[i], u = clamp((clock - WAIT) * 60 - tk, 0, 1), moved = playing || dt > .5, x = mix(was.p[i][0], p.x, u), y = mix(was.p[i][1], p.y, u), run = cur.run
  const hung = PX.hangs(cur.G, S, i); if (moved) { m.far += Math.abs(x - m.x); m.vx = p.vx; m.vy = p.vy } else m.vx = m.vy = 0
  m.x = x; m.y = y; m.down += dt; if (hung || p.hold > 1) ; else if (p.hold === 1) { if (Math.abs(o.x - p.x) > 8) m.d = o.x > p.x ? 'R' : 'L' } else if (p.on ? Math.abs(p.vx) > 8 : true) m.d = p.face > 0 ? 'R' : 'L'
  const load = p.on && !p.hold && !o.on && Math.abs(p.vx) < PX.FEEL.slide + 9 && PX.hangs(cur.G, S, 1 - i) // on your feet with your partner's weight on the rope: heels in
  if (load && Math.abs(o.x - p.x) > 8) m.d = o.x > p.x ? 'R' : 'L'
  m.vault -= dt; let k = m.vault > 0 || p.way ? 'grip' : tk > run.n + 8 && p.on ? 'cheer' : load ? 'brace' : p.wind > 0 ? 'land' : p.hold === 1 ? (reel > 0 ? 'haul' : 'brace') : p.hold === 2 ? 'hang' : p.hold === 3 ? 'grip' : p.hold === 5 ? 'cling' : p.hold === 4 || hung ? 'swing' : !p.on && Math.abs(p.vx) > 190 ? 'tumble' : !p.on ? (p.vy < -110 ? 'rise' : p.vy < 110 ? 'apex' : 'fall') : p.ice && !p.dead && Math.abs(p.vx) > 14 && !(run.next ? 0 : pressed[i]?.x) && Math.abs(p.vx) < 139 ? 'land' : Math.abs(p.vx) > 14 ? 'run' : m.down < .2 ? 'land' : 'idle'
  const loose = p.dead ? ragdoll(p, o, m, i, x, y, dt) : null; if (loose) k = loose.k
  if (k !== m.k && !(p.dead || k in SNAP || p.hold > 1 || m.vault > 0)) { if (k !== m.next) { m.next = k; m.wait = 0 } m.wait += dt; if (m.wait < .05) k = m.k } else m.next = ''
  if (k !== m.k) { if (k === 'cheer' && !i) { sfx('cheer'); shine(x, y - 40, 16, ['#ffd870', '#f07ca0', '#7df0c0', '#ffffff']) } m.k = k; m.t = 0 } m.t += dt; let n
  let lean = 0
  if (k === 'run') { n = (m.far / 7.4 | 0) % 12; if ((n === 1 || n === 7) && m.foot !== n) { m.foot = n; if (!i) sfx('step'); puff(x - (m.d === 'R' ? 8 : -8), y, 1, 20) } }
  else if (k === 'swing') { let r; if (p.hold === 4) { const q = cur.G.knots[p.ref]; r = (S.knots[p.ref].x - q.x) / q.r } else { const [ax, ay] = PX.pivot(S, i), an = Math.atan2(x - ax, y - 20 - ay); r = Math.sin(clamp(an, -1.2, 1.2)); lean = -(an - clamp(an, -1.05, 1.05)) } n = clamp(Math.round(4 + r * 6 * (m.d === 'R' ? 1 : -1)), 0, 8) }
  else if (loose) { n = loose.n; lean = loose.lean }
  else { n = m.t * FPS[k] | 0; n = ONCE[k] ? Math.min(n, LONG[k] - 1) : (n + i * 3) % LONG[k] }
  if (k === 'cling') m.d = p.side > 0 ? 'R' : 'L'; m.turn = lean; { const f = loose ? '' : mood(i, k, dt); if (f !== m.mood) { m.mood = f; m.felt = 0 } m.felt = (m.felt ?? 0) + dt; if (f) { const [fps, all] = FACES[f]; m.f = `${f}_${m.d}_${(fps ? (m.felt * fps | 0) + i * 3 : n) % all}` } else m.f = `${k === 'cling' ? 'grip' : k}_${m.d}_${n}` } let tx = 0, ty = 0 // hands go exactly where the hold is
  if (k === 'dangle') { const r = ANIM.rope[m.f]; tx = -r[0]; ty = -8 - r[1] } else if (p.hold === 2 || p.hold === 4) { const [hx, hy] = hand(m), [gx, gy] = p.hold === 2 ? [cur.G.rings[p.ref].x, cur.G.rings[p.ref].y + 3] : gripAt(p); tx = gx - x - hx; ty = gy - y - hy } else if (p.hold === 5) { tx = -p.side * 4; if (p.arm < PX.FEEL.strain) tx += Math.sin(now * 60) * (p.arm < PX.FEEL.slip ? 1.3 : .55) } const q = 1 - Math.exp(-dt * (m.vault > -.1 ? 13 : 26)); m.ox += (tx - m.ox) * q; m.oy += (ty - m.oy) * q
  m.v += (-m.a * 420 - m.v * 17) * dt; m.a = clamp(m.a + m.v * dt, -.26, .26)
}
/** a body: tips over where it lands, slides on its back when it is dragged, and hangs loose from its harness */
const souls = []
function ragdoll(p, o, m, i, x, y, dt) {
  m.air = p.on ? 0 : m.air + dt; if (m.ko || p.on) m.ko += dt || .001; else if (m.air > .3) m.ko = 9; const down = m.air < .1, move = Math.abs(p.vx) > 12
  if (down && move && Math.abs(o.x - x) > 12) m.d = o.x > x ? 'R' : 'L'
  if (m.ko < .56) return { k: 'ko', n: Math.min(8, m.ko * 16 | 0), lean: 0 }
  if (down) return move ? { k: 'dragged', n: (m.far / 9 | 0) % 6, lean: 0 } : { k: 'limp', n: 0, lean: 0 }
  const [ax, ay] = PX.pivot(S, i), an = PX.gap(cur.G, S) > (S.lock || PX.FEEL.rope) - 14 ? Math.atan2(x - ax, y - 8 - ay) : m.an ?? 0; m.an = an
  return { k: 'dangle', n: clamp(Math.round(4 + Math.sin(clamp(an, -1.2, 1.2)) * 6 * (m.d === 'R' ? 1 : -1)), 0, 8), lean: -(an - clamp(an, -1.05, 1.05)) }
}
const hand = m => { const h = ANIM.hand[m.f]; return !h ? [0, -30] : h[0][1] < h[1][1] ? h[0] : h[1] }, tie = m => { const r = ANIM.rope[m.f] ?? [0, -14]; return about(m, r[0], r[1]) }
const about = (m, x, y) => { if (!m.turn) return { x: m.x + m.ox + x, y: m.y + m.oy + y }; const c = Math.cos(m.turn), s = Math.sin(m.turn); y += 20; return { x: m.x + m.ox + x * c - y * s, y: m.y + m.oy - 20 + x * s + y * c } } // turned about the waist
const clutch = m => about(m, ...hand(m))

// ---- the rope between them: points with weight that lie on ledges, bend over edges and pull straight when it goes tight
const N = 18, ROPE = Array.from({ length: N + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }))
/** where the rope starts and ends: at the hands of whoever hangs from it, otherwise at the waist */
const inHands = i => duo[i].k === 'swing' && !S.p[i].hold || (duo[i].k === 'brace' || duo[i].k === 'haul') && (S.lock > 0 || PX.hangs(cur.G, S, 1 - i)), ends = () => duo.map((m, i) => inHands(i) ? clutch(m) : tie(m))
function ropeReset() { const [a, b] = ends(); ROPE.forEach((r, i) => { const u = i / N; r.x = r.px = mix(a.x, b.x, u); r.y = r.py = mix(a.y, b.y, u) + 20 * u * (1 - u) }) }
function ropeStep(dt) {
  const G = cur.G, [a, b] = ends(), way = [a, ...S.wrap.map(([x, y]) => ({ x, y })), b], len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y))
  const d = len[len.length - 1], bent = way.length > 2, full = PX.FEEL.rope + 6, pulled = S.tight || PX.gap(G, S) > (S.lock || PX.FEEL.rope) - 4, long = pulled ? d + .5 : Math.max(d + .5, S.lock ? S.lock : Math.min(full, d + (S.p[0].on || S.p[1].on ? 24 : 9))), tight = Math.max(bent ? .4 : 0, clamp(1 - (long - d - 2) / 14, 0, 1)), seg = (d + .5 + (long - d - .5) * (1 - tight)) / N, h = dt / 2
  const along = u => { const s = u * d; let k = 1; while (k < way.length - 1 && len[k] < s) k++; const f = (s - len[k - 1]) / (len[k] - len[k - 1] || 1); return [mix(way[k - 1].x, way[k].x, f), mix(way[k - 1].y, way[k].y, f)] }
  for (let n = 0; n < 2; n++) {
    for (const r of ROPE) { const vx = clamp((r.x - r.px) * .982, -14, 14), vy = clamp((r.y - r.py) * .982, -14, 14); r.px = r.x; r.py = r.y; r.x += vx + wind(r.x, now) * 6 * h; r.y += vy + 1150 * h * h }
    for (let k = 0; k < 9; k++) { Object.assign(ROPE[0], a); Object.assign(ROPE[N], b); for (let i = 0; i < N; i++) { const p = ROPE[i], q = ROPE[i + 1], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, f = (l - seg) / l * .5; p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f } }
    if (tight > 0) for (let i = 1; i < N; i++) { const r = ROPE[i], [X, Y] = along(i / N); r.x = mix(r.x, X, tight); r.y = mix(r.y, Y, tight) }
    if (tight < .9) for (let i = 1; i < N; i++) { const r = ROPE[i]; if (!G.at(r.x, r.y)) continue; const top = Math.floor(r.y / T) * T, left = Math.floor(r.x / T) * T; if (r.y - top < 16 && !G.at(r.x, top - 3)) { r.y = top - 1; r.py = r.y; r.px = mix(r.px, r.x, .5) } else if (r.x - left < T / 2 && !G.at(left - 3, r.y)) r.x = left - 1; else if (!G.at(left + T + 3, r.y)) r.x = left + T + 1 }
  }
  Object.assign(ROPE[0], a); Object.assign(ROPE[N], b)
}
/** the whole way they take, for the Route button */
function trace(b) { if (b.run.dots) return b.run.dots; const s = opening(b), o = []; for (let k = 0; k < b.run.n; k++) { PX.tick(b.G, s, press(b.run, k)); if (k % 4 === 0) s.p.forEach((p, i) => o.push([p.x, p.y - 22, i])) } return b.run.dots = o }
