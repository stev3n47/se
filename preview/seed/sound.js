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
function writeTune(word, land, i) { const d = dice(`tune:${word}/${i}`), s = SCALE[land], at = k => s[(k % 5 + 5) % 5] + 12 * Math.floor(k / 5); let k = d.int(3, 6); const bar = () => Array.from({ length: 8 }, (_, j) => { if (!d.chance(j % 2 ? 34 : 68)) return null; k = clamp(k + d.int(-2, 2), 0, 10); return at(k) }), a = bar(), b = bar(), c = bar(); tune = { root: d.pick([-5, -3, 0, 2, 4]), bars: [a, b, a, c], bass: [0, d.pick([3, 4]), d.pick([1, 2]), 4].map(at), beat: .30 + d.int(0, 5) * .012, n: 0, next: 0 } }
function music() { if (!live() || !tune) return; if (tune.next < AC.currentTime - 1) tune.next = AC.currentTime + .1; while (tune.next < AC.currentTime + .25) { const w = tune.next - AC.currentTime, b = tune.bars[(tune.n >> 3) % 4], k = b[tune.n % 8]; if (k !== null) pluck(k, w, .07 + (tune.n % 4 ? 0 : .02)); if (tune.n % 8 === 0) tone(note(tune.bass[(tune.n >> 3) % 4] - 24), 2.2, .12, { type: 'deep', when: w, hit: .05, wet: .5 }); tune.n++; tune.next += tune.beat } }
let airTime = 0
function air(dt) { if (!live() || !cur) return; music(); airTime -= dt; if (airTime > 0) return; airTime = rnd(.05, .2)
  const near = cur.fires.reduce((m, f) => f.lit ? Math.min(m, Math.hypot(f.x - lead.x, f.y - lead.y)) : m, 999); if (near < 260 && Math.random() < .7) hiss(rnd(1800, 5200), .018, .12 * (1 - near / 260), { q: 3 })
  if (Math.random() < .10) cur.sea ? hiss(320, 2.6, .05, { hit: 1.1, q: .5, to: 520, wet: .3 }) : cur.land === 'glass' ? SFX.chirp() : cur.land === 'wreck' ? tone(rnd(60, 90), .5, .03, { type: 'sawtooth', to: 55, wet: .6 }) : hiss(500, 2.4, .025, { hit: 1, q: .6, wet: .3 }) }
