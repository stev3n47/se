// ---- your camp. Every climb you finish brings something back to the fire: a thing from that land, and once you have them all, a light for the strings along the rock.
// Nothing is stored for it. The finished climbs are already remembered, by the room and by this phone, and the camp grows from that list. So both phones see the same one
const LINE = 'line', HANG = 'hang' // on the string of flags, or under a ledge
const HAUL = { // the picture, the words, where it stands (in tiles, from the left and from the bottom), how it is fixed, and pixels up or down
  sea: [['props/starfish', 'a starfish', 13.3, 1.7], ['props/buoy', 'a buoy', 18.7, 1.35, HANG], ['props/sea_pinks', 'some sea pinks', 20.7, 11], ['gull', 'a gull', 9.6, 12]],
  wreck: [['lands/wreck/helm', 'a ship’s wheel', 18.75, 4], ['lands/wreck/lantern', 'a ship’s lantern', 9.6, 11, HANG], ['lands/wreck/chest', 'a chest', 11.4, 4], ['lands/wreck/anchor', 'an anchor', 10.9, 1, HANG], ['lands/wreck/coral', 'a piece of coral', 20.5, 5]],
  town: [['lands/town/paper_lantern', 'a paper lantern', .2, 0, LINE], ['lands/town/bell', 'a bell', .74, 0, LINE], ['lands/town/flower_pot', 'a flower pot', 21.4, 5, '', -26], ['lands/town/washing', 'some washing', .47, 0, LINE]],
  glass: [['lands/glass/hanging_pot', 'a hanging plant', 20.8, 10, HANG], ['lands/glass/watering_can', 'a watering can', 9.6, 5, '', -29], ['lands/glass/tall_flower', 'a tall flower', 19.7, 4, '', -1], ['lands/glass/mushroom', 'a mushroom', 12.4, 4], ['lands/glass/fern', 'a fern', 11.9, 4, '', -1]]
}, THINGS = Object.values(HAUL).flat(), LIGHTS = 33, BEHIND = /fern|tall|helm/, MOORED = { 'props/buoy': 40, 'lands/wreck/anchor': 54 } // these hang on the rock from a rope, this far above their foot
const landIs = new Map(), landOf = id => placeOf(id).land
/** the land a finished climb was in, and its light. Only its number was kept, and a world can always be grown again from its word */
function placeOf(id = '') {
  if (landIs.has(id)) return landIs.get(id); const map = MAPS.find(m => m.id === id), day = id.match(/^day\/([\d-]{10})$/)?.[1], k = id.lastIndexOf('/'); let l
  try { const p = map ? { land: map.set.land, light: map.set.look } : day ? daily(day) : k > 0 && makeWorld(id.slice(0, k)).levels.find(p => String(p.n) === id.slice(k + 1)); if (p) l = { land: p.land, look: p.light } } catch {} l = { land: HAUL[l?.land] ? l.land : 'sea', look: LIGHT[l?.look] ? l.look : 'day' }; landIs.set(id, l); return l
}
/** what each finished climb brought back, oldest first */
function haul(list) { const had = {}; let light = 0; return list.slice().sort((a, b) => a.at - b.at).map(top => { const land = landOf(top.id), n = had[land] = (had[land] ?? 0) + 1, what = HAUL[land][n - 1]; return what ? { what, top } : { light: ++light, top } }) }
const brought = list => { const q = haul(list).at(-1); return q ? q.what?.[1] ?? (q.light > LIGHTS ? '' : 'a light for the camp') : '' }
const flagAt = (l, u) => ({ x: mix(l.x0, l.x1, u) + l.a * Math.sin(u * 3.14), y: mix(l.y0, l.y1, u) + l.sag * 4 * u * (1 - u) - Math.abs(l.a) * .3 * Math.sin(u * 3.14) })
/** the fire, the flags between the two ledges, and whoever sits there. Used by the Room, and by your own camp on one screen */
function hearth(k) {
  setScene(k, camp, puppets); for (const f of cur.fires) f.lit = f.size = 1; cur.flags = { x0: 10 * T + 4, y0: cur.Y(11) + 2, x1: 20 * T + 12, y1: cur.Y(10) + 2, sag: 30, a: 0, v: 0, k: 1 }; cur.lines.push(cur.flags); cur.camp = []; cur.due = []; cur.bulbs = 0; cur.moving = []; hug.near = 0
  cur.things.unshift({ n: 'lights', x: 15 * T, y: cur.Y(3), f: 0, a: 0, v: 0, bend: 0, soft: 0, hop: 0, hv: 0, paint: strings })
}
const sawCamp = () => { try { return JSON.parse(store('climb-camp')) ?? {} } catch { return {} } } // how much of each camp this phone has shown you: your own, and the room's
/** put things by the fire. The ones you haven't seen yet drop in one after the other */
function furnish(list, whose) {
  if (!cur?.camp) return; const all = haul(list).filter(q => !(q.light > LIGHTS)), saw = sawCamp(), had = saw[whose] ?? 0, from = cur.camp.length; if (all.length <= from) return
  all.slice(from).forEach((q, i) => { cur.camp.push(q); if (from + i < had) put(q); else cur.due.push(q) }); if (cur.due.length) cur.dueAt = Math.max(cur.dueAt ?? 0, now + (calm ? .2 : 1.1)); keep('climb-camp', JSON.stringify({ mine: saw.mine, [whose]: all.length }))
}
function put(q, fresh) {
  if (q.light) { cur.bulbs = Math.min(LIGHTS, q.light); q.at = bulb(q.light - 1); if (!cur.glim) cur.lights.push(cur.glim = [15 * T, cur.Y(3) + 6, 60, GOLD, 1, { size: 0 }]); cur.glim[5].size = .8 + cur.bulbs / LIGHTS * 1.6; if (fresh) { shine(q.at.x, q.at.y, 12, ['#ffe89c', '#ffffff', '#ff9d7a']); pluck(12 + q.light % 5 * 2, 0, .12) } return }
  const [n, , x, h, how, dy = 0] = q.what, X = how === LINE ? 0 : Math.round(x * T), Y = how === LINE ? 0 : cur.Y(h) + dy; if (n === 'gull') { cur.birds.push(q.at = { kind: 'gull', x: X, y: Y + 2, d: 'R', f: 0, ...(fresh ? { away: 1, t: 0, hx: X, hy: Y + 2, x: X - 90, y: Y - 110, vx: 60, vy: 74, home: 1 } : {}) }); return }
  const o = q.at = thing(n, X, how === HANG && !MOORED[n] ? Y + 5 : Y, spot(x * 10 | 0, h, 4) * 24 | 0); if (how === LINE) { cur.moving.push([o, x]); follow_(o, x) } if (MOORED[n]) { o.bend = 0; o.paint = moored } if (/lantern/.test(n)) cur.lights.push(q.lamp = [o.x, o.y + 26, 92, n.includes('paper') ? WARM : GOLD, 1, o])
  if (BEHIND.test(n)) cur.things.splice(1, 0, o); else { const k = cur.things.findIndex(t => t.n === 'board' || t.letter); cur.things.splice(k < 0 ? cur.things.length : k, 0, o) } if (fresh) { if (o.bend < 0 || how) { o.v = 130; shine(o.x, o.y + 20, 12, ['#ffd870', '#fff6dc', '#ffffff']); sfx(SOUND.find(s => s[0].test(n))[1]) } else { o.hop = calm ? 0 : -96; o.hv = 0; o.falls = !calm } }
}
const follow_ = (o, u) => { const p = flagAt(cur.flags, u); o.x = p.x; o.y = p.y + 2 }
/** a buoy or an anchor on a short rope */
function moored(o, time) { const x = Math.round(o.x - cam.x), y = Math.round(cur.Y(4) + 3 - cam.y), end = Math.round(o.y - MOORED[o.n] - cam.y); g.fillStyle = '#1a1424'; g.fillRect(x - 2, y, 5, end - y); for (let k = y; k < end; k += 4) { g.fillStyle = '#a88458'; g.fillRect(x - 1, k, 3, 4); g.fillStyle = '#f0d9a2'; g.fillRect(x - 1, k + 1, 2, 1) } sprite({ ...o, f: 0 }, 0) }
/** light number n: eleven on a string, and three strings along the rock */
function bulb(n) { const s = n / 11 | 0, u = (n % 11 + .5) / 11; return { x: mix(10 * T - 2, 20 * T + 2, u), y: cur.Y(4) + 14 + s * 15 + (13 + s * 3) * 4 * u * (1 - u), s, u } }
function strings(o, time) {
  if (!cur.bulbs) return; for (let s = 0; s <= (cur.bulbs - 1) / 11 | 0; s++) for (let i = 0; i <= 60; i++) { const u = i / 60, x = Math.round(mix(10 * T - 2, 20 * T + 2, u) - cam.x), y = Math.round(cur.Y(4) + 14 + s * 15 + (13 + s * 3) * 4 * u * (1 - u) - cam.y); g.fillStyle = '#14101e'; g.fillRect(x, y, 5, 2) }
  for (let n = 0; n < cur.bulbs; n++) { const p = bulb(n), x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y), on = calm || Math.sin(time * 1.7 + n * 2.4) > -.9, c = ['#ffe89c', '#ff9d7a', '#ffc6dc', '#a8ecd8'][n % 4]; g.fillStyle = '#14101e'; g.fillRect(x - 3, y + 1, 7, 8); g.fillStyle = on ? c : '#8a5a50'; g.fillRect(x - 2, y + 3, 5, 5); g.fillStyle = on ? '#fffbe0' : '#a87868'; g.fillRect(x - 1, y + 4, 2, 2); if (on) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(GOLD, x - 13, y - 8, 27, 27); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' } }
}
/** a finger on one of them: where it came from */
function whence(x, y) {
  const q = cur?.camp?.find(({ at, what }) => at && (what ? Math.hypot(at.x - x, at.y + (at.bend < 0 ? 24 : -16) - y) < 24 && !(at.kind && at.away) : Math.hypot(at.x - x, at.y + 5 - y) < 9)); if (!q) return
  const a = q.what?.[1] ?? 'a light'; told(`${a[0].toUpperCase()}${a.slice(1)}, from ${q.top.name}, ${dayOf(q.top.at)}.`)
}
/** a word under the heading, and after a moment what was there before */
/** a year ago today, or a month: a climb from your list with today's date on it. The longest ago comes first */
const AGO = { 1: 'A month', 3: 'Three months', 6: 'Half a year', 12: 'A year' }
function onThisDay(list, d = new Date()) {
  let best = null, far = 0; for (const t of list) { const q = new Date(t.at), m = (d.getFullYear() - q.getFullYear()) * 12 + d.getMonth() - q.getMonth(); if (q.getDate() === d.getDate() && m > far && (AGO[m] || m % 12 === 0)) { best = t; far = m } }
  return best ? `${AGO[far] ?? `${far / 12} years`} ago today: ${best.name}.` : ''
}
function told(t, s = 4) { const el = $('#room small'); if (el.textContent !== told.t) told.was = el.textContent; el.textContent = told.t = t; clearTimeout(told.id); told.id = setTimeout(() => { if (el.textContent === t) el.textContent = told.was }, s * 1000) }
function campLife(dt) {
  if (!cur.camp) return; for (const [o, u] of cur.moving) follow_(o, u); for (const q of cur.camp) if (q.lamp) { q.lamp[0] = q.at.x; q.lamp[1] = q.at.y + 26 } // the lanterns swing with the flags
  if (cur.due.length && now >= cur.dueAt) { const q = cur.due.shift(); put(q, true); if (!cur.due.length) { const a = q.what?.[1] ?? 'a light'; told(`New at your camp: ${a}.`, 6) } cur.dueAt = now + clamp(4 / (cur.due.length + 1), .12, .55) }
  for (const q of cur.camp) { const o = q.at; if (o?.falls && o.hv > 60) o.landing = true; if (o?.landing && o.hop > -3) { o.falls = o.landing = false; puff(o.x, o.y, 9, 70); shine(o.x, o.y - 16, 12, ['#ffd870', '#fff6dc', '#ffffff']); sfx('land', .5); buzz(14) } if (o?.home && o.away && Math.hypot(o.x - o.hx, o.y - o.hy) < 12) { Object.assign(o, { away: 0, home: 0, x: o.hx, y: o.hy }); sfx('gull') } }
}
/** your own camp, for the climbs on one screen. It is behind the button at the top left of the Start */
function goCamp() {
  menu(false); hearth('camp'); two.party = 0; screen('camp'); furnish(tops, 'mine'); const n = cur.camp.filter(q => q.what).length, does = (q, t, sub, skin, go) => { const el = $(q); el.disabled = false; label(el, t, sub, skin); el.onclick = go }
  $('#room h1').textContent = $('#room b').textContent = 'Your camp'; $('#room small').textContent = n >= THINGS.length ? cur.camp.length < THINGS.length + LIGHTS ? 'Every climb adds a light now.' : 'Every thing and every light is here.' : `${n} of ${THINGS.length} things so far. Every land has its own.`; if (onThisDay(tops)) $('#room small').textContent += `\n${onThisDay(tops)}`
  does('#r-main', 'Another climb', '', 'pull', () => menu(true)); does('#r-card', 'Postcards', '', 'hold', () => openAlbum(true)); does('#r-a', 'Notes', '', 'left', () => openNotes(true)); does('#r-b', 'Start', '', 'left', () => goStart()); fitWide()
}

// ---- a hug. Stand close, and a heart comes up. Each of you fills half of it with a tap, and then you hug. It never touches the climb: press anything and you are off again
const HUGS = 3.6, WISH = 8, APART = 26, hug = { t: -1, by: 0, late: 0, wish: [0, 0], near: 0, show: 0, rest: 0, x: 0, y: 0 }
/** are you close enough? By the fire always, when you are both there */
function cozy() {
  if (cur.scene) return cur.scene.k !== 'start' && (cur.scene.k !== 'room' || two.here[0] && two.here[1]); if (done || stop || act || two.on && (two.stopped || !two.link.live)) return false
  const [a, b] = S.p; return [a, b].every(p => p.on && !p.hold && !p.dead) && Math.abs(a.x - b.x) < 58 && Math.abs(a.y - b.y) < 3
}
/** climber i wants one. Online the room hears it, and says when you both do */
function want(i) { if (hug.t >= 0 || hug.wish[i] > 0 || !cozy()) return; if (!(hug.wish[1 - i] > 0)) hug.by = i; hug.wish[i] = WISH; sfx('boop'); buzz(12); if (two.code) two.send({ k: 'hug' }); else if (hug.wish[1 - i] > 0) embrace() }
function embrace() { hug.wish = [0, 0]; hug.t = hug.late = 0; hug.show = 0; if (!knows.hug) { knows.hug = 1; keep('climb-knows', JSON.stringify(knows)) } }
/** the room says somebody wants a hug, or that you both do. The first to ask is the one who walks over */
function hugged({ who, both }) { if (both) { hug.by = 1 - who; if (cozy()) { embrace(); if (/wants a hug$/.test(tell.textContent)) sayT = Math.min(sayT, .01) } else hug.wish = [0, 0]; return } if (who === two.me) return; hug.by = who; hug.wish[who] = WISH; pluck(12, 0, .12); pluck(16, .1, .12); buzz([14, 60, 14], true); if (cozy()) say(`${NAME[who]} wants a hug`, 3) }
/** a finger on the heart, or on one of the two */
function hugTap(x, y) {
  if (hug.t >= 0 || !cozy()) return false; const heart = hug.show > .2 && Math.hypot(x - hug.x, y - hug.y) < 32, who = duo.findIndex(m => m.f && Math.hypot(m.x - x, m.y - 30 - y) < 34); if (!heart && who < 0) return false
  want(two.code ? two.me : heart ? (x < hug.x) === (duo[0].x < duo[1].x) ? 0 : 1 : who); return heart
}
/** by the fire, whoever asked first walks over to the other, and back again afterwards */
function puppets() {
  const go = [REST, REST], walk = (i, x) => { const d = x - S.p[i].x; if (Math.abs(d) > 5) go[i] = { ...REST, x: Math.sign(d) } }; if (!cur.scene || !S.p[0].on || !S.p[1].on) return go
  if (hug.t >= 0) walk(hug.by, S.p[1 - hug.by].x + (hug.by ? APART : -APART)); else { walk(0, cur.G.A[0]); walk(1, cur.G.B[0]) } return go
}
function cuddle(dt) {
  const ok = cozy(), both = duo.every(m => m.k === 'idle'); hug.wish = hug.wish.map(w => ok ? Math.max(0, w - dt) : 0); hug.rest = Math.max(0, hug.rest - dt); hug.near = ok && (cur.scene || both) ? hug.near + dt : 0; const [a, b] = duo, left = a.x <= b.x ? 0 : 1
  const asks = hug.wish.some(w => w > 0), from = cur.scene ? 2.4 : knows.hug ? 3.2 : 1.6, stay = knows.hug ? 6 : cur.scene ? 20 : 12, on = hug.t < 0 && ok && !paused && !sign.id && (asks || !hug.rest && hug.near > from && hug.near < from + stay); if (!cur.scene && !asks && hug.near > from + stay) hug.rest = Math.max(hug.rest, knows.hug ? 40 : 15) // no answer is an answer: it doesn't come up again for a while
  if (on && !asks && !hug.show && !knows.hug && (cur.scene || (hug.told = (hug.told ?? 0) + 1) < 3)) say(two.code ? 'Tap the heart, both of you' : 'Tap both halves of the heart', 3.4) // until your first hug it says what it is for, but in a climb only twice
  hug.show = clamp(hug.show + (on ? dt * 6 : -dt * 6), 0, 1); hug.x = (a.x + b.x) / 2; hug.y = Math.min(a.y, b.y) - (cur.scene ? 92 : 86)
  if (hug.t < 0) return; if (!ok) { hug.t = -1; return } if (cur.scene) { const p = S.p[hug.by], d = S.p[1 - hug.by].x + (hug.by ? APART : -APART) - p.x; if (!hug.t && (hug.late += dt) < 3 && (Math.abs(d) > 7 || Math.abs(p.vx) > 40)) return } else if (!both) { hug.t = -1; hug.rest = 5; return } // somebody has to go
  const was = hug.t; hug.t += dt; const t = hug.t, end = HUGS - .5, n = calm ? 5 : t < .5 ? t * 8 | 0 : t < end ? 4 + ((t - .5) * 8 | 0) % 8 : Math.max(0, 3 - ((t - end) * 8 | 0)), k = clamp(t / .3, 0, 1) * clamp((HUGS - t) / .3, 0, 1)
  duo.forEach((m, i) => { const l = i === left; m.d = l ? 'R' : 'L'; m.f = `hug_${m.d}_${n}`; m.ox = (hug.x + (l ? -APART / 2 : APART / 2) - m.x) * k; m.oy = 0; m.a = m.v = 0; m.calm = 0 })
  if (was < .42 && t >= .42) { sfx('hug'); buzz([30, 90, 45, 430, 30, 90, 45, 430, 30, 90, 45], true); // a hug you can feel, also with the sound off
    punch = Math.max(punch, .5); for (let i = 0; i < 6; i++) love(hug.x + rnd(-22, 22), hug.y + rnd(20, 44)); for (const f of cur.fires) if (f.lit && Math.abs(f.x - hug.x) < 150 && Math.abs(f.y - a.y) < 40) { f.v += 6; sparks(f.x, f.y, 20, 240) } }
  if (t > .5 && t < end && Math.random() < dt * 3.4) love(hug.x + rnd(-24, 24), hug.y + rnd(14, 34)); if (t >= HUGS) { hug.t = -1; hug.rest = 14 }
}
const love = (x, y) => bit(x, y, rnd(-9, 9), rnd(-46, -26), rnd(1.1, 1.9), '', Math.random() < .5 ? 1 : 2, -6, 'heart')
function drawHeart() {
  if (hug.show <= 0 || paused) return; const bob = calm ? 0 : Math.round(Math.sin(now * 3.4) * 2), X = Math.round(hug.x - cam.x) - 13, Y = Math.round(Math.max(66, hug.y - cam.y) - 12 + bob + (1 - hug.show) * 8), left = duo[0].x <= duo[1].x ? 0 : 1, beat = (!knows.hug || hug.wish.some(w => w > 0)) && (calm || now * 2.2 % 1 < .5), yours = i => beat && (!two.code || i === two.me); g.globalAlpha = hug.show // the half that is yours to tap beats
  for (const [side, i] of [[0, left], [1, 1 - left]]) g.drawImage(HEARTS[hug.wish[i] > 0 ? 1 : yours(i) ? 2 : 0], side ? 6 : 0, 0, side ? 7 : 6, 11, X + (side ? 12 : 0), Y, side ? 14 : 12, 22); g.globalAlpha = 1
}
