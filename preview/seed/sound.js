// ---- sound, all made in the browser. Off until someone presses Sound.
let AC = null, OUT, ECHO, NOISE, DEEP, soundOn = false, tune = null
function openSound() {
  AC ??= new (self.AudioContext || self.webkitAudioContext)(); AC.resume()?.catch?.(() => {}); if (OUT) return
  const squash = AC.createDynamicsCompressor(); OUT = AC.createGain(); OUT.gain.value = .8; OUT.connect(squash); squash.connect(AC.destination)
  DEEP = AC.createPeriodicWave(new Float32Array(9), Float32Array.of(0, 1, .6, .5, .38, .27, .18, .11, .06)) // a phone's small speaker can't play a deep note at all. With its overtones the ear hears it anyway
  NOISE = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate); const n = NOISE.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
  const room = AC.createConvolver(), ir = AC.createBuffer(2, AC.sampleRate * 2.2, AC.sampleRate); for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 } room.buffer = ir; ECHO = AC.createGain(); ECHO.gain.value = .5; ECHO.connect(room); room.connect(OUT)
}
const live = () => soundOn && AC?.state === 'running'
function tone(f, t = .3, v = .2, { type = 'sine', to = f, wet = .3, when = 0, hit = .004 } = {}) { if (!live()) return; const o = AC.createOscillator(), g2 = AC.createGain(), s = AC.currentTime + when; type === 'deep' ? o.setPeriodicWave(DEEP) : o.type = type; o.frequency.setValueAtTime(f, s); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, s + t); g2.gain.setValueAtTime(0.0001, s); g2.gain.exponentialRampToValueAtTime(v, s + hit); g2.gain.exponentialRampToValueAtTime(.0001, s + t); o.connect(g2); g2.connect(OUT); if (wet) { const w = AC.createGain(); w.gain.value = wet; g2.connect(w); w.connect(ECHO) } o.start(s); o.stop(s + t + .02) }
function hiss(f, t = .1, v = .2, { q = 1, to = f, type = 'bandpass', wet = .1, when = 0, hit = .003 } = {}) { if (!live()) return; const n = AC.createBufferSource(), b = AC.createBiquadFilter(), g2 = AC.createGain(), s = AC.currentTime + when; n.buffer = NOISE; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, s); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, s + t); g2.gain.setValueAtTime(.0001, s); g2.gain.exponentialRampToValueAtTime(v, s + hit); g2.gain.exponentialRampToValueAtTime(.0001, s + t); n.connect(b); b.connect(g2); g2.connect(OUT); if (wet) { const w = AC.createGain(); w.gain.value = wet; g2.connect(w); w.connect(ECHO) } n.start(s, Math.random() * 2); n.stop(s + t + .02) }
const GROUND = { sea: () => hiss(rnd(1500, 2100), .05, .10, { q: 2 }), wreck: () => { tone(rnd(150, 185), .07, .13, { type: 'triangle', to: 90 }); hiss(700, .03, .06) }, town: () => { hiss(rnd(2600, 3300), .035, .09, { q: 5 }); tone(rnd(620, 700), .03, .03) }, glass: () => hiss(rnd(3600, 5200), .07, .05, { q: .7 }) }
const SFX = {
  step: () => GROUND[cur.land](), hop: () => hiss(900, .09, .05, { to: 1700 }),
  land: p => { tone(130, .16, .20 + p * .24, { type: 'deep', to: 46, wet: .15 }); tone(390, .06, .07 + p * .13, { type: 'triangle', to: 170 }); GROUND[cur.land](); GROUND[cur.land]() },
  ko: () => { tone(210, .22, .48, { type: 'deep', to: 52, wet: .3 }); hiss(300, .16, .2, { q: .7 }); tone(980, .62, .06, { type: 'triangle', to: 190, when: .12, wet: .5 }); for (const [i, k] of [7, 3, 0].entries()) pluck(k, .5 + i * .16, .10) },
  rail: () => { tone(rnd(300, 340), .05, .05, { type: 'triangle', to: 210 }); hiss(2400, .025, .04, { q: 4 }) },
  drag: () => hiss(rnd(500, 800), .14, .05, { q: 1.2, hit: .04 }),
  whoosh: () => hiss(420, .55, .16, { q: 1.4, to: 1500, hit: .22, wet: .35 }),
  rope: () => { tone(92, .22, .20, { type: 'sawtooth', to: 70, wet: .2 }); tone(276, .12, .17, { type: 'triangle', to: 205 }); tone(552, .05, .06, { type: 'triangle', to: 400 }); hiss(1300, .06, .10, { q: 8, to: 800 }) },
  launch: () => { hiss(380, .7, .24, { q: 1.1, to: 2200, hit: .12, wet: .4 }); for (const [i, k] of [0, 4, 7].entries()) pluck(k + 12, i * .05, .10) },
  clink: () => { for (const [f, v] of [[2090, .05], [3140, .035], [4480, .02]]) tone(f * rnd(.98, 1.02), .35, v, { wet: .6 }) },
  bell: () => { for (const [k, v, t] of [[1, .16, 2.6], [2.01, .09, 1.9], [2.76, .06, 1.3], [5.4, .03, .6]]) tone(294 * k, t, v, { wet: .7 }) },
  leaves: () => { for (let i = 0; i < 3; i++) hiss(rnd(3000, 6500), .09, .05, { q: .8, when: i * .035 }) },
  fire: () => { hiss(240, .7, .28, { to: 1100, q: .8, hit: .09, wet: .4 }); for (const [i, k] of [0, 4, 7, 12].entries()) pluck(k, i * .07, .10) },
  pop: () => { tone(300, .09, .26, { to: 940, hit: .002, wet: .3 }); hiss(1900, .05, .16, { q: 2 }); for (const [i, k] of [7, 12, 16, 19].entries()) pluck(k, .14 + i * .08, .10) },
  splash: () => { hiss(1300, .4, .22, { to: 500, q: .7, wet: .4 }); tone(320, .12, .08, { to: 760 }) },
  chirp: () => { for (let i = 0; i < 3; i++) tone(rnd(2300, 3100), .07, .04, { to: rnd(3000, 3900), when: i * .09, wet: .5 }) },
  gull: () => { for (let i = 0; i < 2; i++) tone(1250, .22, .05, { type: 'triangle', to: 820, when: i * .24, wet: .7 }) },
  boop: () => { tone(420, .13, .12, { to: 760, wet: .4 }); tone(840, .10, .05, { when: .07, wet: .4 }) },
  hug: () => { for (const w of [0, .52, 1.04]) { tone(66, .15, .28, { type: 'deep', to: 46, when: w }); tone(60, .17, .22, { type: 'deep', to: 42, when: w + .17 }) } for (const [i, k] of [0, 7, 12, 16, 19, 24].entries()) pluck(k, .06 + i * .15, .11) },
  thud: () => { tone(170, .10, .17, { type: 'deep', to: 80 }); tone(420, .05, .09, { type: 'triangle', to: 210 }); GROUND[cur.land]() }, cheer: () => { for (const [i, k] of [0, 4, 7, 11, 14].entries()) pluck(k, i * .09, .13) }
}
const sfx = (n, p = .5) => { if (live()) try { SFX[n](p) } catch {} }
const buzz = (ms, always) => { if (soundOn || always) try { navigator.vibrate?.(ms) } catch {} } // Android only; an iPhone page can't do this
// the word also writes a tune: a thumb piano over slow bass notes
const SCALE = { sea: [0, 2, 4, 7, 9], wreck: [0, 3, 5, 7, 10], town: [0, 2, 4, 6, 9], glass: [0, 4, 5, 7, 11] }
const note = k => 196 * 2 ** (((tune?.root ?? 0) + k) / 12)
function pluck(k, when = 0, v = .11) { const f = note(k); tone(f, 1.3, v, { wet: .55, when }); tone(f * 2.76, .10, v * .25, { when }); tone(f * 2, .5, v * .22, { when, wet: .4 }) }
// It has a few parts, so a long climb never hears the same bars for minutes, and it listens to what you do
/** what the tune hears: how high you are (0 to 1), and whether someone hangs on the rope (1) or is gone (2). The game fills this in */
let ear = () => [0, 0]
function writeTune(word, land, i) {
  const d = dice(`tune:${word}/${i}`), s = SCALE[land], at = k => s[(k % 5 + 5) % 5] + 12 * Math.floor(k / 5); let k = d.int(3, 6)
  const bar = () => Array.from({ length: 8 }, (_, j) => { if (!d.chance(j % 2 ? 34 : 68)) return null; k = clamp(k + d.int(-2, 2), 0, 10); return at(k) }), a = bar(), b = bar(), c = bar()
  tune = { root: d.pick([-5, -3, 0, 2, 4]), bars: [a, b, a, c], bass: [0, d.pick([3, 4]), d.pick([1, 2]), 4], beat: .30 + d.int(0, 5) * .012, n: 0, next: 0, at }
  k = d.int(6, 8); const e = bar(), f = bar(), few = () => { const r = Array(8).fill(null), q = d.int(2, 6); r[d.pick([0, 2])] = at(q); r[d.pick([4, 5, 6])] = at(q + d.pick([-2, -1, 1, 2])); return r }, none = Array(8).fill(null)
  const sweet = v => [3, 4, 5, 7, 8, 9].includes(v % 12); tune.chord = q => { const l = [2, 3, 1, 4, 5].map(n => at(q + n) - at(q)).filter(sweet); for (const x of l) for (const y of l) if (y > x && sweet(y - x)) return [0, x, y].map(v => v + at(q)); return [at(q)] } // only notes that go together
  tune.parts = { A: [a, b, a, c], B: [e, f, e, c], C: [few(), none, few(), none] }; tune.low = [d.pick([3, 4]), 0, d.pick([1, 2, 3]), 4]; tune.form = d.pick(['AABCAB', 'ABACBA', 'AABACB']) // four bars each, then from the start, never quite the same
}
function music() {
  if (!live() || !tune) return; if (tune.next < AC.currentTime - .05) tune.next = AC.currentTime + .1 // late? Then leave notes out, not all of them at once
  while (tune.next < AC.currentTime + .25) {
    const w = tune.next - AC.currentTime, s = tune.n % 8, bar = tune.n >> 3, part = tune.form[(bar >> 2) % tune.form.length], low = (part === 'B' ? tune.low : tune.bass)[bar % 4], [high, held] = ear(), v = .07 + (tune.n % 4 ? 0 : .02), up = clamp((high - .25) / .4, 0, 1), top = clamp((high - .6) / .3, 0, 1)
    let k = tune.parts[part][bar % 4][s]; if (held === 2 && s % 4 || held === 1 && s % 2) k = null // someone hangs: it holds its breath. Someone is gone: hardly anything is left
    if (k !== null) {
      if (!held && bar > 15 && Math.random() < .12) k += k > 14 ? -12 : 12
      pluck(held === 2 ? k - 12 : k, w, held ? v * .7 : v); if (up && !held && s % 2 === 0) pluck(k + 12, w + tune.beat * .5, .032 * up) // higher up, a second one answers
    }
    if (s === 0) { tone(note(tune.at(low) - 24), 2.2, .12, { type: 'deep', when: w, hit: .05, wet: .5 }); if (top && !held) for (const q of tune.chord(low)) tone(note(q - 12), tune.beat * 7.6, .028 * top, { type: 'triangle', when: w, hit: .7, wet: .6 }) } // and near the top there are warm chords under it
    if (held === 1 && s === 4) tone(note(tune.at(low) - 24), .7, .09, { type: 'deep', when: w, hit: .03, wet: .3 })
    tune.n++; tune.next += tune.beat
  }
}
let airTime = 0
function air(dt) { if (!live() || !cur) return; music(); airTime -= dt; if (airTime > 0) return; airTime = rnd(.05, .2)
  const near = cur.fires.reduce((m, f) => f.lit ? Math.min(m, Math.hypot(f.x - lead.x, f.y - lead.y)) : m, 999); if (near < 260 && Math.random() < .7) hiss(rnd(1800, 5200), .018, .12 * (1 - near / 260), { q: 3 })
  const wet = cur.sea ? 999 : (cur.pools ?? []).reduce((m, [x0, x1, h]) => Math.min(m, Math.hypot(lead.x - clamp(lead.x, x0 * T, (x1 + 1) * T), lead.y - cur.Y(h + 1))), 999); if (wet < 190 && Math.random() < .28) hiss(rnd(320, 620), .24, .07 * (1 - wet / 190), { q: 2.2, to: rnd(520, 1000), hit: .09, wet: .35 }) // water close by laps at the stone
  if (/night|dusk/.test(cur.set.look) && !cur.cave && cur.land !== 'wreck' && Math.random() < .07) { const f = rnd(4100, 4500), n = Math.random() < .5 ? 3 : 4; for (let i = 0; i < n; i++) tone(f, .035, .011, { hit: .008, when: i * .06, wet: .4 }) } // crickets
  if (Math.random() < .10) cur.sea ? hiss(320, 2.6, .05, { hit: 1.1, q: .5, to: 520, wet: .3 }) : cur.land === 'glass' ? SFX.chirp() : cur.land === 'wreck' ? tone(rnd(60, 90), .5, .03, { type: 'sawtooth', to: 55, wet: .6 }) : hiss(500, 2.4, .025, { hit: 1, q: .6, wet: .3 }) }
