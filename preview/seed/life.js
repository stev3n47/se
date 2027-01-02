// ---- life: springs, wind, dust and sparks, creatures
let bits = [], ripples = [], slow = 0, punch = 0, flash = 0
const kick = { x: 0, y: 0, vx: 0, vy: 0 }
const bit = (x, y, vx, vy, life, c, s = 2, g2 = 380, kind = '') => { if (bits.length < 260) bits.push({ x, y, vx, vy, t: 0, life, c, s, g: g2, kind }) }
const puff = (x, y, n, w = 60) => { for (let i = 0; i < n; i++) { const d = rnd(-1, 1); bit(x + d * 8, y - 1, d * w, rnd(-46, -8), rnd(.25, .6), cur.look.dust[i % 3], rnd(1, 4) | 0, 60, 'dust') } }
const leaves = (x, y, n) => { for (let i = 0; i < n; i++) bit(x + rnd(-10, 10), y - rnd(4, 26), rnd(-50, 50), rnd(-90, -20), rnd(.8, 1.7), cur.look.leaf[i % 3], 2, 70, 'leaf') }
const sparks = (x, y, n, up = 150) => { for (let i = 0; i < n; i++) bit(x + rnd(-7, 7), y - rnd(4, 18), rnd(-70, 70), -rnd(40, up), rnd(.4, 1.3), ['#fff2b0', '#ffc95e', '#ff8a3c'][i % 3], i % 4 ? 1 : 2, 40, 'spark') }
const shine = (x, y, n, c = ['#ffffff', '#7df0c0', '#bff6ff']) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = rnd(40, 95); bit(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, .7), c[i % c.length], 2, 0, 'spark') } }
const drops = (x, y, n) => { for (let i = 0; i < n; i++) bit(x + rnd(-6, 6), y, rnd(-80, 80), -rnd(60, 210), rnd(.4, .8), ['#f0fbee', '#b8e2d2', '#7cc2ba'][i % 3], rnd(1, 3) | 0, 520, 'drop'); ripples.push({ x, y, t: 0 }) }

const wind = (x, t) => (.55 * Math.sin(x * .006 - t * 1.0) + .35 * Math.sin(x * .017 - t * 1.9 + 1) + 2.0 * Math.max(0, Math.sin(x * .0028 - t * .55)) ** 8) * (cur.cave ? .35 : 1)
const seen = (x, y, m = 80) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m

const SOUND = [[/bell$/, 'bell'], [/lantern|ring/, 'clink'], [/grass|pinks|fern|flower|pot|coral|mushroom/, 'leaves'], [/./, 'thud']]
/** push everything near a point. loud: a finger or a landing, not just brushing past */
function nudge(x, y, r, force, loud) {
  let hit = 0; for (const o of cur.things) { const cy = o.y + (o.bend < 0 ? 22 : -14), d = Math.hypot(Math.max(0, Math.abs(o.x - x) - (o.wide ?? 0)), cy - y); if (d > r) continue; const p = 1 - d / r * .6; if (o.bend) o.v += force * p; else if (loud) o.hv -= 60 * p; hit = hit || o }
  for (const v of cur.vines) if (Math.abs(v.x - x) < r && y > v.y - 8 && y < v.y + v.n * 3 + 14) v.v += force * .8
  for (const l of cur.lines) { const u = (x - l.x0) / (l.x1 - l.x0); if (u > 0 && u < 1 && Math.abs(mix(l.y0, l.y1, u) + l.sag * 4 * u * (1 - u) - y) < r) { l.v += force; hit = hit || { n: 'lantern', x, y } } }
  return hit
}
function touch(x, y) { // a finger on the box
  for (const [w, p] of [[0, lead], [1, tail]]) if (Math.hypot(p.x - x, p.y - 30 - y) < 34) { body[w].v -= 9; shine(p.x, p.y - 58, 8, ['#ff8aa8', '#ffd0dc']); sfx('boop'); buzz(10); return }
  for (const f of cur.fires) if (Math.hypot(f.x - x, f.y - 20 - y) < 34) { if (f.lit) { f.v += 5; sparks(f.x, f.y, 18, 230); sfx('fire') } else { puff(f.x, f.y, 8); sfx('thud') } buzz(10); return }
  for (const b of cur.birds) if (Math.hypot(b.x - x, b.y - 12 - y) < 34) return scare(b, x)
  if (cur.pools.some(([a, e, q]) => x > a * T && x < (e + 1) * T && y > cur.Y(q + 1) - 4) || cur.sea && y > cur.Y(3)) { drops(x, cur.sea ? cur.Y(3) + 8 : y, 16); sfx('splash'); buzz(8); return }
  const o = nudge(x, y, 40, (Math.random() < .5 ? -1 : 1) * 190, true); if (o) { sfx(SOUND.find(q => q[0].test(o.n))[1]); if (/grass|pinks|fern|flower|pot|coral/.test(o.n)) leaves(o.x, o.y, 9); else if (o.n.includes('bottle')) shine(o.x, o.y - 14, 14); else if (!o.bend) puff(o.x, o.y, 6); buzz(8); return }
  if (cur.rock(Math.floor(x / T), cur.H - 1 - Math.floor(y / T))) { puff(x, y, 9, 80); kick.vy += 40; sfx('thud'); buzz(6) } else { shine(x, y, 6, ['#ffffff', cur.look.mote]); hiss2() }
}
const hiss2 = () => { if (live()) hiss(1200, .15, .04, { to: 2400 }) }
function scare(b, x) { if (b.away) return; b.away = 1; b.t = 0; b.vx = (b.x < x ? -1 : 1) * rnd(70, 120); b.vy = -rnd(80, 130); b.d = b.vx > 0 ? 'R' : 'L'; b.hx = b.x; b.hy = b.y; if (b.kind === 'gull') { sfx('gull'); for (let i = 0; i < 5; i++) bit(b.x, b.y - 14, rnd(-40, 40), rnd(-40, 10), rnd(1, 2), '#ffffff', 2, 26, 'leaf') } else if (b.kind === 'sparrow') sfx('chirp'); else if (b.kind === 'crab') { b.away = 0; b.run = 1.2; b.d = b.vx > 0 ? 'R' : 'L' } }
function creatures(dt) {
  for (const b of cur.birds) {
    b.t = (b.t ?? 0) + dt; const near = Math.min(Math.hypot(b.x - lead.x, b.y - lead.y), Math.hypot(b.x - tail.x, b.y - tail.y))
    if (b.kind === 'butterfly') { if (near < 60) b.v2 = 1; b.v2 = Math.max(0, (b.v2 ?? 0) - dt * .5); const s = 1 + b.v2 * 4; b.x += (Math.cos(now * .7 + b.f * 2.1) * 26 + Math.sin(now * 1.9 + b.f) * 16) * s * dt; b.y += (Math.sin(now * .9 + b.f * 1.3) * 18 + Math.cos(now * 3.1 + b.f) * 12 - b.v2 * 60) * dt; const dx = lead.x - b.x, dy = lead.y - 60 - b.y; if (Math.hypot(dx, dy) > 340) { b.x = lead.x + rnd(-240, 240); b.y = lead.y + rnd(-260, 60) } continue }
    if (b.kind === 'crab') { if (near < 54 && !b.run) { b.run = 1; b.d = b.x < lead.x ? 'L' : 'R' } const go = b.run > 0 ? 46 : Math.sin(now * .5 + b.f) > .6 ? 10 : 0; b.run = Math.max(0, (b.run ?? 0) - dt); const nx = b.x + (b.d === 'R' ? go : -go) * dt; if (Math.abs(nx - b.home) < 40 && cur.rock(Math.floor(nx / T), cur.H - 1 - Math.floor((b.y + 6) / T)) && !cur.rock(Math.floor(nx / T), cur.H - 1 - Math.floor((b.y - 6) / T))) b.x = nx; else b.d = b.d === 'R' ? 'L' : 'R'; b.on = go; continue }
    if (!b.away) { if (near < (b.kind === 'gull' ? 74 : 60)) scare(b, lead.x) } else { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += Math.sin(b.t * 9) * 30 * dt; if (b.t > 9 && Math.hypot(b.hx - lead.x, b.hy - lead.y) > 240) { b.away = 0; b.x = b.hx; b.y = b.hy } }
  }
}
let fishT = 3, passer = null
function live2(dt) { // one step of everything that isn't a climber
  for (const o of cur.things) { if (!seen(o.x, o.y)) { o.a *= .9; o.v *= .9; continue } if (o.bend) { const w = wind(o.x, now) * 46 * o.soft; o.v += (w - o.a * (o.bend < 0 ? 34 : 70) - o.v * (o.bend < 0 ? 1.5 : 3.6)) * dt; o.a = clamp(o.a + o.v * dt, -15, 15); for (const [p, m] of [[lead, body[0]], [tail, body[1]]]) if (Math.abs(p.x - o.x) < 17 && Math.abs(p.y - o.y - (o.bend < 0 ? 30 : 0)) < 34) { o.v += clamp(m.vx ?? 0, -240, 240) * dt * 9; if (o.bend > 0 && Math.abs(m.vx) > 60 && Math.random() < .05) leaves(o.x, o.y, 1) } } if (o.hop || o.hv) { o.hv += 520 * dt; o.hop = Math.min(0, o.hop + o.hv * dt); if (o.hop === 0 && o.hv > 0) o.hv = o.hv > 60 ? -o.hv * .4 : 0 } }
  for (const v of cur.vines) if (seen(v.x, v.y)) { v.v += (wind(v.x, now) * 40 - v.a * 30 - v.v * 1.8) * dt; v.a = clamp(v.a + v.v * dt, -16, 16); for (const [p, m] of [[lead, body[0]], [tail, body[1]]]) if (Math.abs(p.x - v.x) < 16 && p.y - 50 < v.y + v.n * 3 && p.y > v.y) v.v += clamp(m.vx ?? 0, -240, 240) * dt * 8 }
  for (const l of cur.lines) if (seen((l.x0 + l.x1) / 2, l.y0, 160)) { l.v += (wind(l.x0, now) * 50 - l.a * 26 - l.v * 1.3) * dt; l.a = clamp(l.a + l.v * dt, -18, 18) }
  for (const o of cur.carts ?? []) { o.dv += (-o.dip * 420 - o.dv * 16) * dt; o.dip = clamp(o.dip + o.dv * dt, -1, 4); const [x, y] = PX.cartAt(o.q, S.t), v = Math.hypot(x - (o.px ?? x), y - (o.py ?? y)); o.px = x; o.py = y; if (seen(o.x, o.y, 0) && v > 0 && v < 20 && (o.rolled = (o.rolled ?? 0) + v) > 48) { o.rolled = 0; sfx('rail') } } // the deck springs, and its wheels tick over the joints
  for (const f of cur.fires) { if (!f.lit && duo.some((p, i) => S.p[i].on && Math.abs(f.x - p.x) < 92 && Math.abs(f.y - p.y) < 12) && clock > .3) { f.lit = 1; f.v = 9; sparks(f.x, f.y, 34, 260); punch = .7; kick.vy += 30; sfx('fire'); buzz([12, 40, 20]) } f.v += ((f.lit - f.size) * 90 - f.v * 8) * dt; f.size = Math.max(0, f.size + f.v * dt); if (f.lit && seen(f.x, f.y) && Math.random() < dt * 7) sparks(f.x, f.y - 14, 1, 80) }
  for (const p of bits) { p.t += dt; p.vy += p.g * dt; const drag = p.kind === 'leaf' ? .96 : p.kind === 'dust' ? .92 : .985; p.vx = p.vx * drag + (p.kind === 'leaf' ? Math.sin(now * 5 + p.life * 20) * 90 * dt + wind(p.x, now) * 30 * dt : 0); if (p.kind === 'leaf') p.vy = Math.min(p.vy, 34); p.x += p.vx * dt; p.y += p.vy * dt } bits = bits.filter(p => p.t < p.life)
  for (const s of souls) s.t += dt; if (souls[0]?.t > 2.6) souls.shift()
  for (const r of ripples) r.t += dt; ripples = ripples.filter(r => r.t < 1.1)
  if (cur.land === 'town' && Math.random() < dt * 5) { const c = cur.things.filter(o => o.n.endsWith('chimney') && seen(o.x, o.y)); if (c.length) { const o = c[Math.random() * c.length | 0]; bit(o.x + rnd(-4, 4), o.y - 40, rnd(2, 9), -rnd(14, 24), rnd(1.6, 2.8), '#fff0e0', 3, -4, 'smoke') } }
  if (cur.sea && (fishT -= dt) < 0) { fishT = rnd(3, 7); const x = cam.x + rnd(40, VW - 40), y = cur.Y(3) + 6; if (seen(x, y) && !cur.rock(Math.floor(x / T), 3)) { bits.push({ x, y, vx: rnd(-1, 1) > 0 ? 50 : -50, vy: -190, t: 0, life: .95, c: '', s: 0, g: 400, kind: 'fish' }); drops(x, y, 7) } }
  if (!cur.cave) { if (!passer && Math.random() < dt * .12) passer = { x: -40, y: rnd(30, VH * .4), v: rnd(26, 44) }; if (passer) { passer.x += passer.v * dt; if (passer.x > VW + 60) passer = null } }
  kick.vx += (-kick.x * 300 - kick.vx * 18) * dt; kick.vy += (-kick.y * 300 - kick.vy * 18) * dt; kick.x += kick.vx * dt; kick.y += kick.vy * dt; if (calm) punch = kick.x = kick.y = kick.vx = kick.vy = 0 /* less motion was asked for */; punch = Math.max(0, punch - dt * 5); flash = Math.max(0, flash - dt * 7); creatures(dt)
}
