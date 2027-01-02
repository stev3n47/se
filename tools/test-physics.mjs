// Small checks on the physics itself, each one about a fault that was once there. Takes a few seconds.
//   node tools/test-physics.mjs            (or give it another physics.mjs to try)
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const { world, begin, tick, copy, gap, FEEL, T } = await import(process.argv[2] ? pathToFileURL(process.argv[2]) : '../levels/lib/physics.mjs')
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(yes ? '  ok   ' : '  FAIL ', what) }
const K = s => ({ x: s.includes('r') ? 1 : s.includes('l') ? -1 : 0, jump: s.includes('j'), hold: s.includes('h'), pull: s.includes('p') }), put = (S, i, x, y, on = 1) => Object.assign(S.p[i], { x, y, top: y, on, vx: 0, vy: 0, hold: 0, arm: FEEL.wall })
const dice = seed => () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed = seed + Math.imul(seed ^ seed >>> 7, 61 | seed) ^ seed; return ((seed ^ seed >>> 14) >>> 0) / 4294967296 }
const map = (n, row, at, who) => Array.from({ length: n }, (_, r) => r === at ? who : row(r)), open = '.'.repeat(20), full = '#'.repeat(20), shelf = '..........##########'
const inRock = (W, p) => [.1, 20, 39.9].some(h => W.at(p.x - 7.9, p.y - h) || W.at(p.x + 7.9, p.y - h))
const maps = ['tide-line', 'the-arch', 'rope-toy'].map(id => { const rows = fs.readFileSync(new URL(`../levels/${id}/map.txt`, import.meta.url), 'utf8').replace(/\r/g, '').trimEnd().split('\n'); return [id, world([...Array.from({ length: 12 }, () => '.'.repeat(rows[0].length)), ...rows])] })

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
{ // let go of Hold in the middle of their swing: you stay on your feet, and a fall drags you slowly enough to press Hold
  const W = world(Array.from({ length: 60 }, (_, y) => Array.from({ length: 70 }, (_, x) => y > 57 || x < 30 && y > 19 ? '#' : y === 19 && x > 2 && x < 5 ? 'AB'[x - 3] : '.').join(''))), top = 20 * T, edge = 30 * T, side = (v, x) => K(Math.abs(v) < 20 ? 'r' : v > 0 ? 'r' : 'l'); let off = 0, tries = 0, fast = 0, soon = 99
  for (const back of [10, 40, 70]) for (let n0 = 60; n0 < 600; n0 += 11) { const S = begin(W); put(S, 0, edge - 7.9 - back, top); put(S, 1, edge + 14, top + Math.sqrt(94 * 94 - (22 + back) ** 2), 0); for (let n = 0; n < n0; n++) tick(W, S, [K('h'), side(S.p[1].vx)]); tries++; for (let n = 0; n < 120; n++) tick(W, S, [K(''), side(S.p[1].vx)]); if (!S.p[0].on) off++ }
  for (const back of [0, 10, 20, 40, 60, 80]) { const S = begin(W); put(S, 0, edge - 7.9 - back, top); put(S, 1, Math.min(edge + 9, edge - back + 24), top); for (let n = 1; n < 400; n++) { tick(W, S, [K(''), K(S.p[1].on ? 'r' : '')]); if (S.p[0].on) fast = Math.max(fast, Math.abs(S.p[0].vx)); else { soon = Math.min(soon, n / 60); break } } }
  ok(!off && fast < 95 && soon > .8, `a partner's swing never throws you off your feet (${off} of ${tries}), and one who falls drags you at ${fast.toFixed(0)} px a second at most, ${soon === 99 ? 'never off the edge' : 'off the edge after ' + soon.toFixed(1) + ' s at the earliest'}`)
}
{ // random hands on every map: nothing breaks, and the rope stays about as long as it is
  const R = dice(21); let steps = 0, nan = 0, rock = 0, far = 0, worst = 0
  for (const [, W] of maps) for (let k = 0; k < 14; k++) { const S = begin(W), f = W.fires[Math.floor(R() * W.fires.length)], q = ['', ''], till = [0, 0]; if (f) S.p.forEach((p, i) => put(S, i, f[0] + i * 4, f[1]))
    for (let n = 0; n < 4000 && !S.over && !S.wet; n++) { for (const i of [0, 1]) if (n >= till[i]) { till[i] = n + 3 + Math.floor(R() * R() * 90); q[i] = (R() < .75 ? R() < .5 ? 'r' : 'l' : '') + (R() < .4 ? 'j' : '') + (R() < .45 ? 'h' : '') + (R() < .15 ? 'p' : '') } tick(W, S, [K(q[0]), K(q[1])]); steps++
      const g = S.over ? 0 : gap(W, S) - (S.lock || FEEL.rope); worst = Math.max(worst, g); if (g > 10) far++; for (const p of S.p) { if (!Number.isFinite(p.x + p.y + p.vx + p.vy)) nan++; if (!p.dead && inRock(W, p)) rock++ } } }
  ok(steps > 20000 && !nan && !rock && worst < 24 && far < steps / 1000, `random buttons for ${steps} steps: always real numbers, never inside rock, rope at most ${worst.toFixed(1)} px too long`)
  const [, W] = maps[1], S = begin(W), Q = copy(S); for (let n = 0; n < 900; n++) { const k = [K(n % 90 < 50 ? 'r' : 'h'), K(n % 70 < 30 ? 'rj' : 'p')]; tick(W, S, k); tick(W, Q, k) } ok(JSON.stringify(S) === JSON.stringify(Q), 'a copy goes on exactly like the original')
}
console.log(bad ? '\nsomething failed' : '\nall ok'); process.exit(bad ? 1 : 0)
