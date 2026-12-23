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
    this.me = 0 // the climber the touch buttons play
    this.fingers = new Map(); this.pads = new Map(); this.padList = ''; this.padsBlocked = false
    this.buttons = [...pad.querySelectorAll('[data-act]')].map(el => ({ el, act: el.dataset.act }))
    this.listen(pad)
  }

  press(i, act, from) {
    const set = this.on[i][act]
    if (from !== 'stay') this.on[i].hold.delete('stay')
    if (!set.size) this.tapped[i][act] = true
    set.add(from)
  }
  release(i, act, from) { this.on[i][act].delete(from) }
  /** let go of everything from one source, or from all of them */
  drop(from) { for (const c of this.on) for (const a of ACTIONS) from ? c[a].delete(from) : c[a].clear() }
  clear() { this.drop(); this.tapped = [{}, {}]; this.fingers.clear(); this.pads.clear(); this.show(); this.tell.giveUp(false) }

  /** both climbers' buttons for one step. A quick tap between two steps still counts */
  sample() {
    return [0, 1].map(i => {
      const on = this.on[i], tap = this.tapped[i], is = a => on[a].size > 0 || !!tap[a]
      let jump = is('jump')
      if (tap.jump && this.last[i]) jump = false // let go and pressed again within one step: show the physics the gap first
      else tap.jump = false
      const q = { x: (is('right') ? 1 : 0) - (is('left') ? 1 : 0), jump, hold: is('hold'), pull: is('pull') }
      this.last[i] = jump
      tap.left = tap.right = tap.hold = tap.pull = false
      return q
    })
  }

  /** give the touch buttons to the other climber. If the one you leave was holding on, they keep holding until someone presses a button for them */
  swap(holding) {
    const old = this.me, stay = holding || this.on[old].hold.size > 0
    this.drop('touch'); this.fingers.clear(); this.show()
    this.me = 1 - old
    if (stay) this.press(old, 'hold', 'stay')
  }

  listen(pad) {
    // ---- touch: every finger is followed on its own, and can slide from one button to the next
    const move = e => { if (this.fingers.has(e.pointerId)) this.finger(e.pointerId, this.under(e.clientX, e.clientY)) }
    const up = e => { if (this.fingers.has(e.pointerId)) { this.finger(e.pointerId, []); this.fingers.delete(e.pointerId) } }
    pad.addEventListener('pointerdown', e => { if (e.button) return; this.fingers.set(e.pointerId, []); this.finger(e.pointerId, this.under(e.clientX, e.clientY)) })
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }) // no zoom, no text selection
    pad.addEventListener('contextmenu', e => e.preventDefault())

    // ---- keyboard
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing()) return
      const k = KEYS[e.code]
      if (k) { e.preventDefault(); if (!e.repeat) this.press(...k, 'keys') }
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
    const hit = this.buttons.map(({ el, act }) => { const r = el.getBoundingClientRect(); return { act, in: x > r.left - EDGE && x < r.right + EDGE && y > r.top - EDGE && y < r.bottom + EDGE, d: Math.abs(x - (r.left + r.right) / 2) } }).filter(h => h.in)
    const l = hit.find(h => h.act === 'left'), r = hit.find(h => h.act === 'right')
    return hit.filter(h => !(l && r && h === (l.d < r.d ? r : l))).map(h => h.act)
  }
  finger(id, acts) {
    this.fingers.set(id, acts)
    const all = new Set([...this.fingers.values()].flat()), mine = this.on[this.me]
    for (const a of ACTIONS) { if (all.has(a) && !mine[a].has('touch')) this.press(this.me, a, 'touch'); else if (!all.has(a)) this.release(this.me, a, 'touch') }
    this.show()
  }
  show() { const all = new Set([...this.fingers.values()].flat()); for (const { el, act } of this.buttons) el.classList.toggle('down', all.has(act)) }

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
