// Small checks on the physics itself, each one about a fault that was once there. Takes a few seconds.
//   node tools/test-physics.mjs            (or give it another physics.mjs to try)
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { world, begin, tick, copy, gap, hangs, cartAt, roll, FEEL, T } = await import(process.argv[2] ? pathToFileURL(process.argv[2]) : '../levels/lib/physics.mjs')
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(yes ? '  ok   ' : '  FAIL ', what) }
const K = s => ({ x: s.includes('r') ? 1 : s.includes('l') ? -1 : 0, jump: s.includes('j'), hold: s.includes('h'), pull: s.includes('p') }), put = (S, i, x, y, on = 1) => Object.assign(S.p[i], { x, y, top: y, on, vx: 0, vy: 0, hold: 0, arm: FEEL.wall })
const dice = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed = seed + Math.imul(seed ^ seed >>> 7, 61 | seed) ^ seed; return ((seed ^ seed >>> 14) >>> 0) / 4294967296 }
const map = (n, row, at, who) => Array.from({ length: n }, (_, r) => r === at ? who : row(r)), open = '.'.repeat(20), full = '#'.repeat(20), shelf = '..........##########'
const inRock = (W, p) => [.1, 20, 39.9].some(h => W.at(p.x - 7.9, p.y - h) || W.at(p.x + 7.9, p.y - h))
const maps = ['tide-line', 'the-arch', 'rope-toy', 'cargo-hold'].map(id => { const rows = fs.readFileSync(new URL(`../levels/${id}/map.txt`, import.meta.url), 'utf8').replace(/\r/g, '').trimEnd().split('\n'); return [id, world([...Array.from({ length: 12 }, () => '.'.repeat(rows[0].length)), ...rows])] })

{ // the edge of the map is not a wall
  const W = maps[0][1], S = begin(W); let held = 0; put(S, 0, 9, W.PH - 48); put(S, 1, 30, W.PH - 48)
  for (let n = 0; n < 1200; n++) { const p = S.p[0]; tick(W, S, [K(p.hold === 5 && n % 20 === 0 ? 'jl' : n % 3 ? 'lh' + (p.on ? 'j' : '') : 'l'), K('l')]); if (p.hold === 5 && W.rows[Math.floor((p.y - 30) / T)][0] !== '#') held++ }
  ok(!held, 'nobody can hold on to empty sky at the edge of the map')
}
{ // swing ropes stop at rock
  let tries = 0, traps = 0, inside = 0
  for (const [, W] of maps) W.knots.forEach((k, j) => { for (const slot of [1, 0]) for (let drop = 60; drop < 480; drop += 30) {
    tries++; const S = begin(W), q = S.knots[j]; put(S, 0, q.x, q.y + FEEL.hand - slot * 30, 0); put(S, 1, q.x, q.y + FEEL.hand - (1 - slot) * 30, 0)
    for (let n = 0; n < drop; n++) { const d = S.knots[j].vx > 0 || n < 5 ? 'r' : 'l'; tick(W, S, [K(d + 'h'), K(d + 'h')]); if (S.p[0].hold === 4 && inRock(W, S.p[0])) inside++ }
    let n = 0; for (; n < 60 && (n < 3 || inRock(W, S.p[0])); n++) tick(W, S, [K(''), K('h')]); if (n === 60) traps++ } })
  ok(tries > 50 && !traps && !inside, `a swing rope never takes you into rock (${tries} long swings, ${inside} steps inside, ${traps} times stuck)`)
}
{ // what you pulled in stays in
  const W = world(map(20, r => r >= 6 ? shelf : open, 5, '...........A.B......')), S = begin(W); put(S, 0, 252, 6 * T); put(S, 1, 230, 6 * T + 90, 0)
  const go = (n, a, b) => { for (let i = 0; i < n; i++) tick(W, S, [K(a), K(b)]) }; go(60, 'h', ''); const low = S.p[1].y; go(55, 'p', ''); const up = S.p[1].y; go(10, 'h', 'h'); const held = S.p[1].hold; go(60, 'h', '')
  ok(low - up > 10 && held === 5 && S.p[1].y - up < 3, `pulled up ${(low - up).toFixed(0)} px, your partner grabs the wall and lets go again: still up there (${(S.p[1].y - up).toFixed(1)} px lower)`)
  go(12, '', ''); go(2, '', 'h'); ok(S.lock === 0 || S.lock >= gap(W, S) - 3, 'let go of it all, and the rope is long again')
}
{ // a deadly fall is deadly, also when it ends by sliding onto the edge of a ledge
  let live = 0, die = 0, soft = 0; for (const h of [24, 12]) for (let x = 0; x < 60; x += .5) {
    const W = world(map(h + 8, r => r === h + 7 ? full : r >= h ? shelf : open, h + 6, 'A.B' + shelf.slice(3))), S = begin(W); put(S, 0, 230 - x, 2 * T, 0); put(S, 1, 226 - x, 2 * T, 0)
    for (let n = 0; n < 400 && !S.p[0].dead && !S.p[0].on; n++) tick(W, S, [K(n > (h > 12 ? 40 : 22) ? 'r' : ''), K(n > (h > 12 ? 40 : 22) ? 'r' : '')]); const p = S.p[0]; if (p.y <= h * T + 1 && (p.on || p.dead)) { if (h === 12) soft += p.dead ? -999 : 1; else if (p.dead) die++; else live++ } }
  ok(die > 20 && !live && soft > 0, `falling 22 tiles onto the edge of a ledge kills (${die} of ${die + live}), falling 10 does not (${soft} landings)`)
}
{ // walk away while your partner hangs stuck under a ledge: the rope holds you back
  let tries = 0, worst = 0; for (const [, W] of maps) { const clear = (x, y) => [.1, 20, 39.9].every(h => !W.at(x - 7.9, y - h) && !W.at(x + 7.9, y - h))
    for (let y = 13 * T; y < W.PH - 24; y += T) for (let x = 10; x < W.PW - 10; x += 12) if (clear(x, y) && W.at(x, y + 2)) for (const dx of [-70, -50, -30, -12, 0, 12, 30, 50, 70]) for (const dy of [50, 70, 88]) { if (Math.hypot(dx, dy) > 96 || !clear(x + dx, y + dy)) continue
      for (const d of ['l', 'r']) { const S = begin(W); put(S, 0, x, y); put(S, 1, x + dx, y + dy, 0); if (gap(W, S) > 97) continue; tries++; for (let n = 0; n < 240 && !S.wet; n++) { tick(W, S, [K(d), K('')]); worst = Math.max(worst, gap(W, S) - FEEL.rope) } } } }
  ok(tries > 5000 && worst < 15, `walk away while your partner is stuck under a ledge: the rope is at most ${worst.toFixed(1)} px too long (${tries} tries all over the maps)`)
}
{ // pulled up from under a ledge: you climb out around its edge, whatever the ledge looks like and wherever your partner stands
  const deg = [-60, -40, -20, 0, 20, 40, 60], box = (l, r, t, b) => (x, y) => x >= l && x <= r && y >= t && y <= b, top = 20 * T, edge = 20 * T; let tries = 0, up = 0; const left = []
  for (const [name, ...parts] of [['cliff', box(5, 19, 20, 41)], ['thin ledge', box(10, 19, 20, 20)], ['small ledge', box(17, 19, 20, 20)], ['slab', box(8, 19, 20, 21)], ['overhang', box(5, 19, 20, 20), box(5, 17, 21, 41)], ['deep overhang', box(5, 19, 20, 21), box(5, 16, 22, 41)]]) {
    const W = world(Array.from({ length: 44 }, (_, y) => Array.from({ length: 40 }, (_, x) => y > 41 || parts.some(f => f(x, y)) ? '#' : y === 41 && x < 3 && x ? 'AB'[x - 1] : '.').join('')))
    for (const back of [0, 16, 36, 64]) for (const a of deg) for (const [push, dead] of [['', 0], ['r', 0], ['l', 0], ['', 1]]) { const S = begin(W), x = edge - 7.9 - back, t = a * Math.PI / 180; if (!W.at(x - 7, top + 4) && !W.at(x + 7, top + 4)) continue
      put(S, 0, x, top); put(S, 1, x + Math.sin(t) * 92, top + Math.cos(t) * 92, 0); if (inRock(W, S.p[1])) continue; S.p[1].dead = dead; for (let n = 0; n < 60; n++) tick(W, S, [K('h'), K(push)])
      tries++; let n = 0; while (n < 420 && !(S.p[1].on && S.p[1].y < top + 2)) { tick(W, S, [K('p'), K(push)]); n++ } if (n < 420) up++; else left.push(name) } }
  ok(tries > 300 && up === tries, `pulling someone up always gets them onto the ledge (${up} of ${tries})${left.length ? ', stuck at: ' + [...new Set(left)].join(', ') : ''}`)
}
{ // pulled up and standing again while your partner still holds: you can jump and walk off, the rope runs out again
  const W = world(Array.from({ length: 30 }, (_, y) => Array.from({ length: 40 }, (_, x) => y > 15 ? '#' : y === 15 && x > 14 && x < 17 ? 'AB'[x - 15] : '.').join(''))); let high = 0, far = 0, tries = 0
  for (const d of [-40, -14, 14, 40]) { const S = begin(W), x = 20 * T; put(S, 0, x, 16 * T); put(S, 1, x + d, 16 * T); S.p[0].hold = 1; S.p[0].hx = x; S.p[0].hy = 16 * T; S.own = 0; S.lock = Math.max(34, Math.abs(d)); tries++; const S2 = copy(S); let up = 0
    for (let n = 0; n < 50; n++) { tick(W, S, [K('h'), K(n < 30 ? 'j' : '')]); up = Math.max(up, 16 * T - S.p[1].y) } if (up > 80) high++; for (let n = 0; n < 60; n++) tick(W, S2, [K('h'), K(d > 0 ? 'r' : 'l')]); if (Math.abs(S2.p[1].x - x) > 90) far++ }
  ok(high === tries && far === tries, `after a pull you can jump (${high} of ${tries}) and walk off (${far} of ${tries}) while your partner still holds`)
}
{ // real people push a swing a little late. Beside a cliff they still get enough speed for a launch, and letting go of the stick calms it down
  const W = world(Array.from({ length: 30 }, (_, y) => Array.from({ length: 40 }, (_, x) => y > 11 && x < 16 && y < 29 ? '#' : y === 11 && x > 7 && x < 10 ? 'AB'[x - 8] : '.').join(''))), hang = back => { const S = begin(W); put(S, 0, 16 * T - back, 12 * T); put(S, 1, 16 * T + 9, 12 * T + 105, 0); return S }
  const time = (from, to, speed) => { const all = []; for (let k = 0; k < 40; k++) { let s = k * 7919 + 17, dir = 1, x = 1, at = -1, t = 0; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, S = hang([5, 10, 20][k % 3])
    for (; t < 1200; t++) { const v = S.p[1].vx, d = v > 12 ? 1 : v < -12 ? -1 : dir; if (d !== dir) { dir = d; at = t + Math.round(from + r() * (to - from)) } if (t === at) x = dir; tick(W, S, [K('h'), K(x > 0 ? 'r' : 'l')]); if (S.p[1].vx > 0 && Math.hypot(S.p[1].vx, S.p[1].vy) > speed) break } all.push(t / 60) } return all.sort((a, b) => a - b)[20] }
  const some = time(3, 12, 260), most = time(3, 12, 340), novice = time(6, 21, 260), S = hang(5); for (let n = 0; n < 30; n++) tick(W, S, [K('h'), K('')]); S.p[1].vx = 400; for (let n = 0; n < 480; n++) tick(W, S, [K('h'), K('')])
  ok(some < 3 && most < 6 && novice < 8 && Math.abs(S.p[1].vx) < 60, `a swing beside a cliff forgives late hands: 50 to 200 ms late it takes ${some.toFixed(1)} s to a 5-tile launch and ${most.toFixed(1)} s to a 6-tile one, 100 to 350 ms late ${novice.toFixed(1)} s. Let go and it settles`)
}
{ // a launch: how long is the moment to press Jump, and do a tap and letting go of Hold spoil it? The gap is 5 tiles, the swing a good one
  const far = (v, len, g = 5) => { const W = world(Array.from({ length: 44 }, (_, y) => Array.from({ length: 60 }, (_, x) => y > 41 || y > 11 && (x > 10 && x < 16 || x >= 16 + g) ? '#' : y === 41 && x > 1 && x < 4 ? 'AB'[x - 2] : '.').join(''))), S = begin(W); put(S, 0, 16 * T - 6, 12 * T); put(S, 1, 16 * T + 9, 12 * T + 94, 0)
    for (let n = 0; n < 5; n++) tick(W, S, [K('h'), K('')]); S.p[1].vx = v; S.p[1].vy = 0; let ok = 0, first = -1
    for (let n = 0; n < 50; n++) { const C = copy(S); for (let k = 0; k < 220; k++) tick(W, C, [K(k < len ? 'jr' : 'r'), K('r')]); if (C.p.every(p => p.on && !p.dead && p.x > (16 + g) * T - 9 && p.y < 12 * T + 3)) { ok++; if (first < 0) first = n } tick(W, S, [K('h'), K('r')]) } return [ok / 60, first] }
  const [hold, from] = far(380, 26), [tap] = far(380, 5); ok(hold > .6 && tap > .6 && from === 0, `a launch over 5 tiles works for ${hold.toFixed(2)} s of the swing, from the very bottom on, and for ${tap.toFixed(2)} s with a quick tap`)
}
{ // Hold a moment after you stepped off an edge: you catch it. Much later you don't
  const W = world(Array.from({ length: 40 }, (_, y) => Array.from({ length: 50 }, (_, x) => y > 37 || y > 11 && x < 20 ? '#' : y === 11 && x > 7 && x < 10 ? 'AB'[x - 8] : '.').join(''))), caught = [0, 4, 7, 9, 30].map(late => { const S = begin(W); put(S, 0, 20 * T - 30, 12 * T); put(S, 1, 20 * T - 60, 12 * T); let off = -1; for (let n = 0; n < 90; n++) { if (off < 0 && !S.p[0].on) off = n; tick(W, S, [K(off >= 0 && n >= off + late ? 'h' : 'r'), K('')]); if (S.p[0].hold === 1) return 1 } return 0 })
  ok(caught.join('') === '11110', `Hold up to 150 ms after stepping off an edge still catches it, half a second later it doesn't (${caught.join(' ')})`)
}
{ // a ledge right over your head: jump from near its end, steer outward, and you slip out around it. Further in you bump your head, as you should
  const W = world(Array.from({ length: 24 }, (_, y) => Array.from({ length: 40 }, (_, x) => y > 20 || y === 16 && x < 15 || y === 18 && x > 20 && x < 24 ? '#' : y === 20 && x > 3 && x < 6 ? 'AB'[x - 4] : '.').join(''))), up = at => { const S = begin(W); put(S, 0, at, 21 * T); put(S, 1, at - 30, 21 * T); let top = 1e9; for (let n = 0; n < 60; n++) { tick(W, S, [K(n > 1 && n < 28 ? 'jr' : 'r'), K('')]); top = Math.min(top, S.p[0].y) } return 21 * T - top > 70 ? 1 : 0 }
  const out = [-20, -14, -8, -2, 4].map(d => up(15 * T + d)), far = up(15 * T - 60); ok(out.slice(1).every(Boolean) && !far, `a jump slips out around a ledge over your head from up to 14 px under its end (${out.join(' ')}), and not from deep below it`)
}
{ // wet kelp: you slide on when you let go, a hanging partner pulls you along, and Hold stops all of it
  const on = c => world(Array.from({ length: 40 }, (_, y) => Array.from({ length: 60 }, (_, x) => y > 37 ? '#' : y > 11 && x < 30 ? (y === 12 ? c : '#') : y === 11 && x > 7 && x < 10 ? 'AB'[x - 8] : '.').join(''))), glide = c => { const W = on(c), S = begin(W); put(S, 0, 300, 12 * T); put(S, 1, 280, 12 * T); for (let n = 0; n < 60; n++) tick(W, S, [K('r'), K('r')]); const x = S.p[0].x; for (let n = 0; n < 90; n++) tick(W, S, [K(''), K('')]); return S.p[0].x - x }
  const pulled = (c, k) => { const W = on(c), S = begin(W); put(S, 0, 30 * T - 40, 12 * T); put(S, 1, 30 * T + 10, 12 * T + 78, 0); let n = 0; for (; n < 600 && S.p[0].on; n++) tick(W, S, [K(k), K('')]); return S.p[0].on ? 99 : n / 60 }
  const a = glide('#'), b = glide('S'), t = pulled('S', ''); ok(a < 8 && b > 25 && b < 60 && pulled('#', '') === 99 && t < 6 && t > .8 && pulled('S', 'h') === 99, `on wet kelp you slide on for ${b.toFixed(0)} px (${a.toFixed(0)} on rock), and a hanging partner pulls you off in ${t.toFixed(1)} s unless you hold`)
}
{ // trolleys: they carry you, and whoever hangs from you. Nobody is stretched, squeezed or left behind in the rock
  const on = (...put) => world(Array.from({ length: 40 }, (_, y) => { let r = y > 37 ? '#'.repeat(60) : y === 37 ? '...A.B'.padEnd(60, '.') : '.'.repeat(60); for (const [x, j, s] of put) if (j === y) r = r.slice(0, x) + s + r.slice(x + s.length); return r })), ride = (W, S, k, xs) => { roll(W, S.t); const c = W.carts[k]; S.p.forEach((p, i) => { put(S, i, c.x + xs[i], c.y); p.cart = k + 1 }) }, flat = [20, 20, 'HHH============'], tall = [[10, 30, 'HHH'], ...Array.from({ length: 12 }, (_, i) => [11, 29 - i, '='])]
  { const W = on(flat, ...tall), c = W.carts; ok(c.length === 2 && c[0].x1 - c[0].x0 === 12 * T && c[0].y1 === c[0].y0 && c[1].y0 - c[1].y1 === 12 * T && c[1].x1 === c[1].x0 && cartAt(c[0], 0)[0] === c[0].x0 && cartAt(c[0], c[0].go + 1.5 * FEEL.dock)[0] === c[0].x1, 'a map says where trolleys stand and which way their rails go')
    let off = 0; for (const k of [0, 1]) { const S = begin(W); ride(W, S, k, [20, 50]); for (let n = 0; n < 1400; n++) { tick(W, S, [K(''), K('h')]); S.p.forEach((p, i) => { if (!p.on || Math.abs(p.x - c[k].x - [20, 50][i]) > .01 || Math.abs(p.y - c[k].y) > .01) off++ }) } } ok(!off, 'two stand on a trolley, sideways or up and down: it takes them along, to the pixel') }
  { const W = on(flat), S = begin(W); roll(W, 0); put(S, 0, W.carts[0].x + 36, W.carts[0].y + 70, 0); put(S, 1, W.carts[0].x + 60, W.carts[0].y + 74, 0); for (const p of S.p) p.vy = -430; let through = 0; for (let n = 0; n < 60; n++) { tick(W, S, [K(''), K('')]); if (S.p.every(p => p.cart)) through = 1 } ok(through, 'you jump up through a trolley, and land on it') }
  { const W = on(flat), S = begin(W); ride(W, S, 0, [60, 30]); const go = (n, a, b) => { for (let i = 0; i < n; i++) tick(W, S, [K(a), K(b)]) }; put(S, 1, S.p[0].x + 30, S.p[0].y + 80, 0); S.p[0].hold = 1; S.p[0].hx = S.p[0].x; S.p[0].hy = S.p[0].y; go(200, 'h', ''); const far = S.p[1].x, hung = hangs(W, S, 1); go(150, 'p', ''); ok(hung && far > S.p[0].x - 200 && S.p[1].cart === 1 && S.p[0].cart === 1, 'one holds on, and the other hangs below and rides along. Pull, and they climb up onto it') }
  { const W = on(flat, [8, 20, '#'.repeat(11)]), S = begin(W); let worst = 0; ride(W, S, 0, [20, 20]); put(S, 1, 19 * T - 12, 20 * T); for (let n = 0; n < 500; n++) { tick(W, S, [K('h'), K('h')]); worst = Math.max(worst, gap(W, S) - FEEL.rope) } ok(worst < 2 && !S.p[0].cart && S.p[1].hold === 1, `your partner holds on to the rock while the trolley leaves: the rope holds you back, and never stretches (${worst.toFixed(1)} px)`) }
  { const jump = k => { const W = on(flat), S = begin(W), c = W.carts[0]; S.t = Math.round(k ? FEEL.dock + c.go / 2 : 0); ride(W, S, 0, [8, 14]); for (let n = 0; n < 12; n++) tick(W, S, [K('r'), K('r')]); const x = S.p[0].x; for (let n = 0; n < 40; n++) tick(W, S, [K('jr'), K('jr')]); return S.p[0].x - x }; const still = jump(0), moving = jump(1); ok(moving - still > 30 && moving - still < 80, `a running jump from a moving trolley takes its speed along: ${moving.toFixed(0)} px in two thirds of a second, and ${still.toFixed(0)} from one that stands`) }
}
{ // stand still, without Hold, on all kinds of ledge while your partner swings as hard as they can. Only a real drop that snaps the rope tight may move you
  let swept = 0, off = 0, tries = 0; const top = 20 * T, edge = 30 * T
  for (const [x0, thick] of [[10, 38], [25, 1], [25, 3], [27, 1], [29, 1]]) { const W = world(Array.from({ length: 60 }, (_, y) => Array.from({ length: 70 }, (_, x) => y > 57 || x >= x0 && x < 30 && y > 19 && y < 20 + thick ? '#' : y === 57 && x > 2 && x < 5 ? 'AB'[x - 3] : '.').join('')))
    for (const late of [0, 9]) for (const back of [5, 10, 40]) { if (edge - 7.9 - back < x0 * T - 4) continue; for (let n0 = 60; n0 < 600; n0 += 13) { const S = begin(W), seen = []; put(S, 0, edge - 7.9 - back, top); put(S, 1, edge + 12, top + 82, 0)
      const push = () => { seen.push(S.p[1].vx * (S.p[1].y > S.p[0].y ? 1 : -1)); const v = seen[Math.max(0, seen.length - 1 - late)]; return K(Math.abs(v) < 12 || v > 0 ? 'r' : 'l') }
      for (let n = 0; n < n0; n++) tick(W, S, [K('h'), push()]); if (!S.p[0].on || S.p[1].on) continue; tries++; let drop = 0; for (let n = 0; n < 120 && S.p[0].on; n++) { tick(W, S, [K(''), push()]); if (S.p[0].slip > 0 || S.p[1].on) drop = 1 } if (!S.p[0].on) { off++; if (!drop) swept++ } } } }
  ok(tries > 400 && !swept && off < tries * .05, `standing still, no swing moves you: ${swept} of ${tries} on cliffs, thin ledges and single blocks. A real drop took ${off}`)
}
{ // let go of Hold in the middle of their swing: you stay on your feet, and a fall drags you slowly enough to press Hold
  const W = world(Array.from({ length: 60 }, (_, y) => Array.from({ length: 70 }, (_, x) => y > 57 || x < 30 && y > 19 ? '#' : y === 19 && x > 2 && x < 5 ? 'AB'[x - 3] : '.').join(''))), top = 20 * T, edge = 30 * T, side = (v, x) => K(Math.abs(v) < 20 ? 'r' : v > 0 ? 'r' : 'l'); let off = 0, tries = 0, fast = 0, soon = 99
  for (const back of [10, 40, 70]) for (let n0 = 60; n0 < 600; n0 += 11) { const S = begin(W); put(S, 0, edge - 7.9 - back, top); put(S, 1, edge + 14, top + Math.sqrt(94 * 94 - (22 + back) ** 2), 0); for (let n = 0; n < n0; n++) tick(W, S, [K('h'), side(S.p[1].vx)]); tries++; for (let n = 0; n < 120; n++) tick(W, S, [K(''), side(S.p[1].vx)]); if (!S.p[0].on) off++ }
  for (const back of [0, 10, 20, 40, 60, 80]) { const S = begin(W); put(S, 0, edge - 7.9 - back, top); put(S, 1, Math.min(edge + 9, edge - back + 24), top); for (let n = 1; n < 400; n++) { tick(W, S, [K(''), K(S.p[1].on ? 'r' : '')]); if (S.p[0].on) fast = Math.max(fast, Math.abs(S.p[0].vx)); else { soon = Math.min(soon, n / 60); break } } }
  ok(!off && fast < 95 && soon > .8, `a partner's swing never throws you off your feet (${off} of ${tries}), and one who falls drags you at ${fast.toFixed(0)} px a second at most, ${soon === 99 ? 'never off the edge' : 'off the edge after ' + soon.toFixed(1) + ' s at the earliest'}`)
}
{ // random hands on every map: nothing breaks, and the rope stays about as long as it is
  const R = dice(21); let steps = 0, nan = 0, rock = 0, far = 0, worst = 0
  const wet = world(maps[1][1].rows.map((r, j, all) => [...r].map((c, x) => c === '#' && all[j - 1]?.[x] !== '#' ? 'S' : c).join(''))) // the same map, with wet kelp on everything
  for (const [, W] of [...maps, ['wet', wet]]) for (let k = 0; k < 14; k++) { const S = begin(W), f = W.fires[Math.floor(R() * W.fires.length)], q = ['', ''], till = [0, 0]; if (f) S.p.forEach((p, i) => put(S, i, f[0] + i * 4, f[1]))
    for (let n = 0; n < 4000 && !S.over && !S.wet; n++) { for (const i of [0, 1]) if (n >= till[i]) { till[i] = n + 3 + Math.floor(R() * R() * 90); q[i] = (R() < .75 ? R() < .5 ? 'r' : 'l' : '') + (R() < .4 ? 'j' : '') + (R() < .45 ? 'h' : '') + (R() < .15 ? 'p' : '') } tick(W, S, [K(q[0]), K(q[1])]); steps++
      const g = S.over ? 0 : gap(W, S) - (S.lock || FEEL.rope); worst = Math.max(worst, g); if (g > 10) far++; for (const p of S.p) { if (!Number.isFinite(p.x + p.y + p.vx + p.vy)) nan++; if (!p.dead && inRock(W, p)) rock++ } } }
  ok(steps > 20000 && !nan && !rock && worst < 24 && far < steps / 1000, `random buttons for ${steps} steps: always real numbers, never inside rock, rope at most ${worst.toFixed(1)} px too long`)
  const [, W] = maps[1], S = begin(W), Q = copy(S); for (let n = 0; n < 900; n++) { const k = [K(n % 90 < 50 ? 'r' : 'h'), K(n % 70 < 30 ? 'rj' : 'p')]; tick(W, S, k); tick(W, Q, k) } ok(JSON.stringify(S) === JSON.stringify(Q), 'a copy goes on exactly like the original')
}
console.log(bad ? '\nsomething failed' : '\nall ok'); process.exit(bad ? 1 : 0)
