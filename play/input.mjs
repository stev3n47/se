// Touch buttons, two players on one keyboard, and controllers. All of them end up as the four things the physics asks for:
// { x: -1..1, jump, hold, pull } for each climber.
const ACTIONS = ['left', 'right', 'jump', 'hold', 'pull']
// never Ctrl: Ctrl+W closes the tab
const KEYS = {
  KeyA: [0, 'left'], KeyD: [0, 'right'], KeyW: [0, 'jump'], KeyS: [0, 'hold'], KeyE: [0, 'pull'],
  ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'jump'], ArrowDown: [1, 'hold'], Period: [1, 'pull']
}
const COUNT = ['KeyQ', 'Slash'], GIVE_UP = 'KeyR'
const EDGE = 10 // invisible margin around each touch button, in CSS pixels

export class Input {
  /** pad: the element that holds the touch buttons. tell: { count(), giveUp(on), pads(list), noPads() } */
  constructor(pad, tell) {
    this.tell = tell
    this.on = [0, 1].map(() => Object.fromEntries(ACTIONS.map(a => [a, new Set()]))) // who is pressing what, by source
    this.tapped = [{}, {}] // pressed since the last step, even if already let go
    this.last = [false, false]
    this.tap = [false, false] // on: tap Hold once and you keep holding, tap it again or jump to let go. For tired thumbs
    this.me = 0 // the climber the touch buttons play
    this.fingers = new Map(); this.pads = new Map(); this.padList = ''; this.padsBlocked = false
    this.buttons = [...pad.querySelectorAll('[data-act]')].map(el => ({ el, act: el.dataset.act }))
    this.listen(pad)
  }

  press(i, act, from) {
    const set = this.on[i][act]
    if (act === 'hold' && this.tap[i] && from !== 'stay') { const had = set.size; set.clear(); if (!had) set.add('keep'); return this.show() }
    if (from !== 'stay') this.on[i].hold.delete('stay')
    if (!set.size) this.tapped[i][act] = true
    set.add(from)
  }
  release(i, act, from) { this.on[i][act].delete(from) }
  /** let go of everything from one source, or from all of them */
  drop(from) { for (const c of this.on) for (const a of ACTIONS) from ? c[a].delete(from) : c[a].clear() }
  clear() { const kept = this.on.map(c => ['keep', 'stay'].filter(k => c.hold.has(k))); this.drop(); kept.forEach((l, i) => l.forEach(k => this.on[i].hold.add(k))); this.tapped = [{}, {}]; this.fingers.clear(); this.pads.clear(); this.show(); this.tell.giveUp(false) }

  /** the game stands still for a moment. What is really held down stays held, but a tap from before doesn't count afterwards */
  settle() { this.tapped = [{}, {}]; this.tell.giveUp(false) }

  /** both let go of what a tap or the other climber keeps holding: a new level, or back at the campfire */
  free() { this.drop('keep'); this.drop('stay'); this.show() }
  tapping(i, on) { if (this.tap[i] === on) return; this.tap[i] = on; this.on[i].hold.delete('keep'); if (on) this.on[i].hold.delete('touch') /* a ghost flew down with this thumb */; this.show() }

  /** both climbers' buttons for one step. A quick tap between two steps still counts */
  sample() {
    return [0, 1].map(i => {
      const on = this.on[i], tap = this.tapped[i], is = a => on[a].size > 0 || !!tap[a]
      let jump = is('jump')
      if (tap.jump && this.last[i]) jump = false // let go and pressed again within one step: show the physics the gap first
      else tap.jump = false
      const q = { x: (is('right') ? 1 : 0) - (is('left') ? 1 : 0), jump, hold: is('hold'), pull: is('pull') }
      if (jump && !this.last[i] && on.hold.delete('keep')) this.show() // you jump off with Hold still down, as always. After that your hand is free
      this.last[i] = jump
      tap.left = tap.right = tap.hold = tap.pull = false
      return q
    })
  }

  /** give the touch buttons to the other climber. If the one you leave was holding on, they keep holding until someone presses a button for them */
  swap(holding) {
    const old = this.me, stay = holding || this.on[old].hold.size > 0
    this.drop('touch'); this.fingers.clear(); this.show()
    this.me = 1 - old; this.on[old].hold.delete('keep')
    if (stay) this.press(old, 'hold', 'stay')
    if (this.tap[this.me] && this.on[this.me].hold.delete('stay')) this.on[this.me].hold.add('keep')
    this.show()
  }

  listen(pad) {
    // ---- touch: every finger is followed on its own, and can slide from one button to the next
    const move = e => { if (this.fingers.has(e.pointerId)) this.finger(e.pointerId, this.under(e.clientX, e.clientY)) }
    const up = e => { if (this.fingers.has(e.pointerId)) { this.finger(e.pointerId, []); this.fingers.delete(e.pointerId) } }
    pad.addEventListener('pointerdown', e => { if (e.button) return; this.fingers.set(e.pointerId, []); this.finger(e.pointerId, this.under(e.clientX, e.clientY), true) })
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }) // no zoom, no text selection
    pad.addEventListener('contextmenu', e => e.preventDefault())

    // ---- keyboard
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing()) return
      const k = KEYS[e.code]
      if (k) { if (!document.querySelector('.page.on,#sheet.on')) e.preventDefault(); if (!e.repeat) this.press(...k, 'keys') } // under an open page the arrows scroll, as anywhere
      else if (COUNT.includes(e.code)) { e.preventDefault(); if (!e.repeat) this.tell.count() }
      else if (e.code === GIVE_UP && !e.repeat) this.tell.giveUp(true)
    })
    addEventListener('keyup', e => {
      const k = KEYS[e.code]
      if (k) this.release(...k, 'keys'); else if (e.code === GIVE_UP) this.tell.giveUp(false)
      if (e.key === 'Meta') this.drop('keys') // a Mac forgets to report keys let go while Command is down
    })
    addEventListener('blur', () => this.clear())
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear() })
  }

  /** which buttons are under a finger, counting their margins. On the seam between Jump and Hold that is both, on purpose */
  under(x, y) {
    const hit = this.buttons.map(({ el, act }) => { const r = el.getBoundingClientRect(); return { act, r, in: x > r.left - EDGE && x < r.right + EDGE && y > r.top - EDGE && y < r.bottom + EDGE, d: Math.abs(x - (r.left + r.right) / 2) } }).filter(h => h.in)
    const l = hit.find(h => h.act === 'left'), r = hit.find(h => h.act === 'right')
    const near = this.tap[this.me] && hit.length > 1 // then a tap on the edge of Pull or Jump must never open your hand
    return hit.filter(h => !(l && r && h === (l.d < r.d ? r : l)) && !(near && h.act === 'hold' && !(x > h.r.left && x < h.r.right && y > h.r.top && y < h.r.bottom)) && !(near && h.act !== 'hold' && hit.some(o => o.act === 'hold' && x > o.r.left && x < o.r.right && y > o.r.top && y < o.r.bottom))).map(h => h.act)
  }
  finger(id, acts, fresh) {
    const tap = this.tap[this.me]; if (tap && !fresh && !this.fingers.get(id)?.includes('hold')) acts = acts.filter(a => a !== 'hold') // sliding over Hold is not a tap
    this.fingers.set(id, acts)
    const all = new Set([...this.fingers.values()].flat()), mine = this.on[this.me]; if (tap && fresh && acts.includes('hold')) this.press(this.me, 'hold', 'touch')
    for (const a of ACTIONS) { if (tap && a === 'hold') continue; if (all.has(a) && !mine[a].has('touch')) this.press(this.me, a, 'touch'); else if (!all.has(a)) this.release(this.me, a, 'touch') }
    this.show()
  }
  show() { const all = new Set([...this.fingers.values()].flat()); const kept = this.on[this.me].hold.has('keep'); for (const { el, act } of this.buttons) { el.classList.toggle('down', act === 'hold' && this.tap[this.me] ? kept : all.has(act)); if (act === 'hold') el.classList.toggle('kept', kept) } }

  /** controllers have to be asked, once a frame. One controller plays whoever touch doesn't. Two play one climber each */
  poll() {
    let found = []
    try { found = [...(navigator.getGamepads?.() ?? [])].filter(g => g?.connected) } catch { if (!this.padsBlocked) this.tell.noPads(); this.padsBlocked = true }
    const seen = new Set()
    found.slice(0, 2).forEach((g, n) => {
      const i = found.length === 1 ? 1 - this.me : n, src = 'pad' + g.index, was = this.pads.get(src), b = k => !!g.buttons[k]?.pressed || (g.buttons[k]?.value ?? 0) > .35, x = g.axes[0] ?? 0
      const now = { left: x < -.35 || b(14), right: x > .35 || b(15), jump: b(0), hold: b(6) || b(7) || b(4) || b(5), pull: b(1), count: b(3), quit: b(8) }
      seen.add(src)
      if (was && was.i !== i) this.drop(src)
      const old = was?.i === i ? was.now : {}
      for (const a of ACTIONS) if (!!now[a] !== !!old[a]) now[a] ? this.press(i, a, src) : this.release(i, a, src)
      if (now.count && !was?.now.count) this.tell.count()
      if (now.quit !== !!was?.now.quit) this.tell.giveUp(now.quit)
      this.pads.set(src, { i, now })
    })
    for (const src of [...this.pads.keys()]) if (!seen.has(src)) { this.drop(src); this.pads.delete(src) }
    const list = [...this.pads.values()].map(p => p.i), text = list.join()
    if (text !== this.padList) { this.padList = text; this.tell.pads(list) }
  }
}
