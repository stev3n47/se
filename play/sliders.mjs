// A slider for every number in FEEL. They change the numbers the physics is using, straight away.
import { FEEL, T } from '../levels/lib/physics.mjs'

const FILE = { ...FEEL } // what physics.mjs says
const SAVED = 'rope-toy-feel'
const px = v => `${+(v / T).toFixed(1)} tiles`, s = () => 's'

// group, then: key: [what it is, lowest, highest, step, how to read it]
const GROUPS = {
  'Falling and the body': {
    deadly: ['Longest fall you survive', 48, 1200, 12, px],
    cushion: ['After a death, the partner lands softly for', 0, 5, .1, s],
    lug: ['How fast you can drag the body', 20, 200, 5],
    light: ['How easily the body moves. 1 is your own weight', .2, 3, .05],
    fling: ['How hard you can swing the body', 0, 1500, 20],
    scrape: ['How quickly the body stops sliding', 0, 2000, 20]
  },
  'Rope and swing': {
    rope: ['Rope length', 48, 192, 4, px],
    pump: ['How hard you can push a swing', 0, 800, 10],
    whirl: ['Fastest a swing can get', 200, 1500, 10],
    swingDrag: ['How quickly a swing dies down', 0, 1, .01],
    bounce: ['Speed left after kicking off a wall', 0, 1, .01],
    thud: ['The same, with no direction pressed', 0, 1, .01],
    kick: ['How hard you push off a cliff you hang against', 0, 500, 10],
    late: ['How long a late push is forgiven after the swing turns', 0, .6, .05, s],
    bend: ['1: the rope bends around rock. 0: it passes behind', 0, 1, 1]
  },
  'Pulling up': {
    haul: ['How fast Pull takes in the rope', 10, 200, 5],
    tow: ['How fast you haul them by walking back', 0, 145, 5],
    jerk: ['The drop that makes you slide for a second. Higher is firmer', 100, 2000, 10],
    sturdy: ['While you slide, how easily the rope moves you', 0, 1, .05],
    drag: ['How well your feet grip while you slide', 0, 1500, 10],
    slide: ['The fastest a drop can drag you', 0, 400, 10],
    lip: ['How fast you climb out around a ledge', 20, 300, 10],
    shortest: ['Shortest the rope gets', 20, 90, 1, px]
  },
  'Running and jumping': {
    run: ['Top speed', 60, 300, 5],
    accel: ['How fast you reach it', 200, 4000, 50],
    skate: ['How much of that is left on wet kelp', 0, 1, .05],
    glide: ['How much of your stop is left on wet kelp', 0, 1, .01],
    cart: ['How fast a trolley goes', 20, 120, 5],
    dock: ['How long it waits at each end, in 1/60 s', 0, 180, 5],
    stop: ['How fast you stop', 200, 4000, 50],
    air: ['Steering in the air', 0, 3000, 50],
    jump: ['Jump strength', 240, 800, 10],
    up: ['Gravity on the way up', 400, 2400, 25],
    down: ['Gravity on the way down', 400, 2400, 25],
    cut: ['Speed kept when you let go of Jump early', 0, 1, .01],
    top: ['Fastest fall', 200, 1500, 20],
    coyote: ['Time to jump after leaving a ledge', 0, .4, .01, s],
    buffer: ['Time a jump is remembered before landing', 0, .4, .01, s]
  },
  'Holding on': {
    wall: ['How long you can cling to rock', .5, 20, .1, s],
    strain: ['Time left when it starts to hurt', 0, 10, .1, s],
    slip: ['Time left when you start to slip', 0, 5, .1, s],
    wallJump: ['Grip that a jump off the wall costs', 0, 7, .1, s],
    wallLeap: ['Strength of that jump', 0, 1.5, .01],
    leap: ['Strength of a jump off a ring or net', 0, 1.5, .01],
    rest: ['Grip you get back each second you hang', 0, 5, .1, s],
    grip: ['How long you can hold a net', .2, 10, .1, s],
    ringReach: ['The same, for a ring', 6, 36, 1, px],
    duck: ['How far under a ledge your head slips out', 0, 30, 2, px],
    reach: ['How close a hand must be to grab', 6, 36, 1, px] // farther than this, a hand grabs through rock and pulls you into it
  },
  'Getting onto ledges': {
    mantle: ['How far below an edge your feet still catch', 0, 24, 1, px],
    mantleRope: ['The same, on a tight rope', 0, 72, 1, px]
  },
  'The climber’s body': {
    hand: ['Height of the hands', 30, 52, 1, px],
    waist: ['Height of the rope on the body', 8, 30, 1, px],
    half: ['Half the width. The physics doesn’t read this one yet', 4, 12, 1],
    tall: ['Height. The physics doesn’t read this one yet', 24, 60, 1]
  }
}
// a number added to FEEL later still gets a slider
const known = new Set(Object.values(GROUPS).flatMap(g => Object.keys(g))), extra = Object.keys(FEEL).filter(k => !known.has(k))
if (extra.length) GROUPS['New'] = Object.fromEntries(extra.map(k => [k, ['Not described yet', 0, Math.max(1, FEEL[k] * 4), Math.max(.01, +(FEEL[k] / 50).toPrecision(1))]]))

/** lowest and highest of every slider */
export const RANGES = Object.fromEntries(Object.values(GROUPS).flatMap(g => Object.entries(g).map(([k, [, lo, hi, step]]) => [k, { lo, hi, step }])))

const places = step => (String(step).split('.')[1] ?? '').length
export const changed = () => Object.keys(FEEL).filter(k => FEEL[k] !== FILE[k])

/** the block to paste over FEEL in levels/lib/physics.mjs */
export function asText() {
  const diff = changed(), all = Object.entries(FEEL).map(([k, v]) => `${k}: ${v}`), lines = []
  for (let i = 0; i < all.length; i += 6) lines.push('  ' + all.slice(i, i + 6).join(', '))
  return `// ${diff.length ? 'changed: ' + diff.map(k => `${k} ${FILE[k]} to ${FEEL[k]}`).join(', ') : 'nothing changed'}\nexport const FEEL = {\n${lines.join(',\n')}\n}\n`
}

export function makeSliders(box, onChange) {
  const rows = {}
  const save = () => { try { localStorage.setItem(SAVED, JSON.stringify(Object.fromEntries(changed().map(k => [k, FEEL[k]])))) } catch {} }
  const show = k => { const { input, out, undo, read } = rows[k], v = FEEL[k], off = v !== FILE[k]; input.value = v; out.textContent = read ? (read(v) === 's' ? `${v} s` : `${v} (${read(v)})`) : v; undo.hidden = !off; undo.textContent = `Back to ${FILE[k]}`; rows[k].row.classList.toggle('off', off) }
  const set = (k, v) => { FEEL[k] = v; show(k); save(); onChange() }

  for (const [name, group] of Object.entries(GROUPS)) {
    const part = document.createElement('fieldset'), title = document.createElement('legend')
    title.textContent = name; part.append(title); box.append(part)
    for (const [k, [what, min, max, step, read]] of Object.entries(group)) {
      const row = document.createElement('div'), label = document.createElement('label'), code = document.createElement('code'), out = document.createElement('output'), undo = document.createElement('button'), input = document.createElement('input')
      row.className = 'slider'; input.type = 'range'; input.id = label.htmlFor = 'feel-' + k; Object.assign(input, { min, max, step })
      code.textContent = k; label.append(code, ' ' + what); undo.type = 'button'; out.htmlFor = input.id
      row.append(label, out, input, undo); part.append(row)
      rows[k] = { row, input, out, undo, read }
      input.addEventListener('input', () => set(k, +(+input.value).toFixed(places(step))))
      input.addEventListener('pointerup', () => input.blur()) // so the arrow keys go back to playing
      undo.addEventListener('click', () => set(k, FILE[k]))
    }
  }
  try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(SAVED)) ?? {})) if (rows[k] && Number.isFinite(v) && v >= +rows[k].input.min && v <= +rows[k].input.max) FEEL[k] = v } catch {}
  for (const k in rows) show(k)
  onChange()
  return { reset() { for (const k in rows) { FEEL[k] = FILE[k]; show(k) } save(); onChange() }, count: Object.keys(rows).length }
}
