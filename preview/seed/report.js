// ---- the play report: how a climb went on a real phone, in words you can copy and send to whoever works on the game.
// It holds numbers about the climb, the picture, the line and the phone. Never a name, a note, a photo, the room's letters, the site's address or the word a world grew from.
// It stays on this phone until you copy it.
const tape = {
  now: null, old: null, drops: 0, errors: null, saved: 0,
  all() { if (!this.old) try { this.old = JSON.parse(store('climb-log')) } catch {} return this.old = Array.isArray(this.old) ? this.old : [] },
  /** which climb, without anything personal: a world from your own word only says what kind it is */
  title(lv) { const day = lv.id?.match(/^day\/([\d-]{10})$/)?.[1], map = MAPS.find(m => m.id === lv.id); return map ? map.name : day ? `Today's climb of ${day}` : `a climb from a word (${lv.set.land ?? 'sea'}, ${lv.shape ?? 'climb'}, ${lv.rows[0].length} by ${lv.rows.length})` },
  begin() {
    this.end(); const s = two.link.stats, N = taleNow().N; this.drops = 0; s.worst = 0
    this.now = { of: cur, level: this.title(level), two: two.on, me: two.on ? two.me : -1, secs: 0, wait: 0, gaps: new Uint32Array(121), stops: 0, longest: 0, ms: [], theirs: [], base: [s.late, s.jumps, s.wrong], falls: [], trail: [], fell: N.falls, had: N.saves, skips: 0, saves: 0, tired: 0, far: 0, top: false, good: 1, was: null }
  },
  /** the climb is over, or the page may go away: write it down. Anything under 20 seconds isn't worth it */
  end() { const T = this.now; this.now = null; if (T && T.secs >= 20) this.write(T); this.saved = 0 },
  write(T) { const all = this.all(); if (this.saved) all.pop(); this.saved = 1; all.push(this.words(T)); while (all.length > 3) all.shift(); keep('climb-log', JSON.stringify(all)) },
  /** the time between two pictures, in ms */
  frame(gap) {
    if (!cur || cur.scene || !S || document.hidden || gap > 3000) return; if (this.now?.of !== cur) this.begin(); const T = this.now
    if (stop || paused || two.on && !two.link.live) { if (two.on && !paused) T.wait += gap / 1000; return } if (act || done) return
    T.secs += gap / 1000; T.gaps[Math.min(120, Math.round(gap))]++; if (gap > 100) { T.stops++; T.longest = Math.max(T.longest, gap) } if (!good) T.good = 0
    const N = taleNow().N, W = cur.tale.W, far = W.path.length > 1 ? Math.max(...S.p.map(p => progress(W, p.x, p.y))) : 0; if (N.falls > T.fell) { T.falls.push(Math.round(Math.max(far, ...T.trail) * 100)); T.trail = [] } T.fell = N.falls; T.saves = N.saves - T.had; if (T.secs - (T.last ?? -1) > .25) { T.last = T.secs; T.trail.push(far); if (T.trail.length > 20) T.trail.shift() } T.far = Math.max(T.far, far)
    const h = S.p.map(p => p.hold); if (T.was) S.p.forEach((p, i) => { if (T.was[i] === 5 && !h[i] && p.arm <= .02 && !p.dead) T.tired++ }); T.was = h
    if (T.secs > 20 && T.secs - (T.kept ?? 0) > 15) { T.kept = T.secs; this.write(T) }
  },
  pong(ms, theirs) { const T = this.now; if (T && T.ms.length < 4000) { T.ms.push(Math.round(ms)); if (theirs) T.theirs.push(theirs) } },
  /** something broke. Addresses are left out */
  faults() { if (!this.errors) try { this.errors = JSON.parse(store('climb-broke')) } catch {} return this.errors = Array.isArray(this.errors) ? this.errors : [] },
  broke(text) { const all = this.faults(); if (all.length > 3) return; all.push(String(text).replace(/\b[a-z]+:\/\/\S+/gi, '(address)').replace(/#[A-Z]{5}\b/g, '(room)').slice(0, 160)); keep('climb-broke', JSON.stringify(all)) },
  words(T) {
    const at = (a, u) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, a.length * u | 0)] : 0, total = T.gaps.reduce((a, v) => a + v, 0) || 1, gap = u => { let n = 0; for (let i = 0; i < 121; i++) if ((n += T.gaps[i]) >= total * u) return i; return 120 }, s = two.link.stats, time = v => v < 90 ? `${Math.round(v)} s` : `${Math.floor(v / 60)} min ${Math.round(v % 60)} s`
    const out = [`${T.level}, ${T.two ? `two phones, as ${NAME[T.me]}` : 'one screen'}: ${time(T.secs)} of climbing${T.top ? ', reached the top' : T.far > 0 ? `, got ${Math.round(T.far * 100)}% of the way` : ''}`]
    out.push(`  Picture: ${Math.round(total / Math.max(1, T.secs))} a second, usually ${gap(.5)} ms apart, 1 in 20 took ${gap(.95)} ms or more. ${T.stops} stops over 0.1 s${T.stops ? `, the longest ${Math.round(T.longest)} ms` : ''}. Detail: ${T.good ? 'full' : 'turned down'}`)
    if (T.two) out.push(`  Line: ${at(T.ms, .5)} ms there and back, 1 in 10 over ${at(T.ms, .9)} ms, partner ${at(T.theirs, .5)} ms. Dropped ${this.drops} times, stood still ${time(T.wait)}. ${s.late - T.base[0]} late presses, ${s.jumps - T.base[1]} jumps you could see, the biggest ${Math.round(s.worst)} px, ${s.wrong - T.base[2]} mistakes`)
    out.push(`  Falls: ${T.falls.length}${T.falls.length && T.far ? ` (from ${T.falls.slice(-12).join('%, ')}% of the way)` : ''}. Rescues: ${T.saves}. Skipped: ${T.skips}. Hands gave out on a wall: ${T.tired}`); return out.join('\n')
  },
  phone() {
    const u = navigator.userAgent, v = re => u.match(re)?.[1]?.replace(/_/g, '.') ?? '', kind = apple ? /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac' : /Android/.test(u) ? `Android ${v(/Android ([\d.]+)/)}` : 'computer', b = v(/(?:Edg|EdgA)\/([\d]+)/) ? `Edge ${v(/(?:Edg|EdgA)\/([\d]+)/)}` : v(/SamsungBrowser\/([\d.]+)/) ? `Samsung ${v(/SamsungBrowser\/([\d.]+)/)}` : v(/Firefox\/([\d]+)/) ? `Firefox ${v(/Firefox\/([\d]+)/)}` : v(/(?:Chrome|CriOS)\/([\d]+)/) ? `Chrome ${v(/(?:Chrome|CriOS)\/([\d]+)/)}` : v(/Version\/([\d.]+)/) ? `Safari ${v(/Version\/([\d.]+)/)}` : 'another browser'
    return `${kind}, ${b}${navigator.standalone || matchMedia('(display-mode: standalone)').matches ? ', from the home screen' : ''}. Screen ${innerWidth} by ${innerHeight}, ${Math.round((devicePixelRatio || 1) * 100) / 100} times as sharp. Sound ${soundOn ? `on (${AC?.state ?? 'not started'})` : 'off'}. Tap to keep holding: ${tapOn ? 'on' : 'off'}. Controllers: ${input.pads.size}`
  },
  text() { const T = this.now; if (T && T.secs >= 20) this.write(T); const all = this.all(); return [`Sea stack climb, play report. Version ${VERSION}`, this.phone(), ...all.map((t, i) => `${i + 1}. ${t}`), ...(this.faults().length ? [`Something broke: ${this.errors.join(' | ')}`] : [])].join('\n') },
  has() { return this.all().length > 0 || this.now?.secs >= 20 },
  async copy(b) { const t = this.text(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true } catch { prompt('Copy this report', t) } if (!ok) return; const old = b.textContent; b.textContent = 'Copied. Now paste it in the chat'; setTimeout(() => { b.textContent = old }, 3500) }
}
addEventListener('error', e => { if (e.message) tape.broke(`${e.message} (${e.lineno}:${e.colno})`) }); addEventListener('unhandledrejection', e => tape.broke(e.reason?.message ?? e.reason))
document.addEventListener('visibilitychange', () => { const T = tape.now; if (document.hidden && T && T.secs >= 20) tape.write(T) })
