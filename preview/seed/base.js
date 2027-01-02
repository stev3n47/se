// ---- pictures, sizes and small helpers shared by everything below
const T = 24, $ = q => document.querySelector(q), cv = $('#view'), screen2 = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, u) => a + (b - a) * u, rnd = (a, b) => a + Math.random() * (b - a)
const spot = (x, y, s) => { let h = Math.imul(x + 7919 * s, 374761393) ^ Math.imul(y + 101, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 } // the same "random" number for the same place
const hex = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const LOOK = {
  sea: { css: ['#143350', '#1f4d70', '#ffc95e', '#2a1a10', '#6d7ea6', '#3d4a72'], dir: null, mote: '#ffffff', deep: [26, 32, 62], mini: '#7d86ad', haze: [150, 182, 200], dust: ['#e8e0d0', '#b8b0c4', '#8f88ae'], vine: ['#1c463e', '#2f6a46', '#4c924c', '#78b850'], leaf: ['#78b850', '#4c924c', '#f4aaa0'] },
  wreck: { css: ['#0d3440', '#17525c', '#f0b64a', '#241a10', '#7a5a3c', '#46321f'], dir: 'wreck', mote: '#c8fff0', deep: [12, 34, 48], mini: '#b48a58', haze: [104, 158, 158], dust: ['#ccae78', '#a0825c', '#74604f'], vine: ['#06282c', '#0c443e', '#16664c', '#2c8c54'], leaf: ['#2c8c54', '#62b45c', '#16664c'] },
  town: { css: ['#3a1f4c', '#5b3168', '#ffb35c', '#33130f', '#c05a34', '#7c2f22'], dir: 'town', mote: '#ffd98c', deep: [70, 34, 66], mini: '#ee7f45', haze: [226, 138, 132], dust: ['#ffe2b8', '#ecc49a', '#d4a07e'], vine: ['#104c36', '#1c7042', '#3c964a', '#78be58'], leaf: ['#78be58', '#f07ca0', '#ffb4b8'] },
  glass: { css: ['#0f4438', '#1b6450', '#ffd76a', '#1d2a10', '#dfeee8', '#9dbfb4'], dir: 'glass', mote: '#fffbd0', deep: [14, 62, 52], mini: '#5fc08a', haze: [204, 234, 214], dust: ['#e6f4a8', '#b8e078', '#78be58'], vine: ['#104c36', '#1c7042', '#3c964a', '#b8e078'], leaf: ['#b8e078', '#78be58', '#ffb4b8'] } }
const LIGHT = { dawn: [255, 222, 214], day: [255, 255, 255], gold: [255, 214, 166], dusk: [196, 162, 212], night: [104, 116, 178] }
const SHAPE = { climb: 'climb to the top', crossing: 'cross to the far side', dive: 'go down, then back up', switchback: 'floor by floor' }, LANDNAME = { sea: 'The sea stack', wreck: 'The wreck', town: 'Harbour town', glass: 'The glasshouse' }
/** whose picture each climber wears: the first one, and the second */
const cast = ['fox', 'otter']
const IMG = {}, ready = Promise.all(Object.entries(ART).map(([k, src]) => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = src; IMG[k] = i })))
const glow = (rgb, r = 64) => { const c = mk(r * 2, r * 2), x = c.getContext('2d'), q = x.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, hex(rgb, 1)); q.addColorStop(.35, hex(rgb, .5)); q.addColorStop(1, hex(rgb, 0)); x.fillStyle = q; x.fillRect(0, 0, r * 2, r * 2); return c }
const WARM = glow([255, 176, 92]), GOLD = glow([255, 214, 128]), COOL = glow([150, 190, 255]), MOON = glow([190, 214, 255])
// a soft dark copy of a picture, a quarter of the size: the shadow one paper layer throws on the next
const shade = (img, col = '#0c0a22') => { const c = mk(img.width / 4 + 2, img.height / 4 + 2), x = c.getContext('2d'); x.drawImage(img, 0, 0, img.width / 4, img.height / 4); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c }
// small creatures, drawn as letters
const PIX = { k: '#1a1424', w: '#ffffff', b: '#8a5a3c', t: '#d8a878', r: '#e2525a', o: '#ff9a4a', y: '#ffd870', p: '#f07ca0', v: '#8e78cc', s: '#bcd8e8', g: '#6a8aa6' }
const tiny = rows => { const c = mk(rows[0].length, rows.length), x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((k, i) => { if (PIX[k]) { x.fillStyle = PIX[k]; x.fillRect(i, j, 1, 1) } })); const f = mk(c.width, c.height), y = f.getContext('2d'); y.translate(c.width, 0); y.scale(-1, 1); y.drawImage(c, 0, 0); return { R: c, L: f } }
const BIRD = [tiny(['...kkk.', '..kbbkk', 'kkbbwko', '.kttbk.', '..kkk..', '..k.k..']), tiny(['...kkk.', '..kbbkk', 'kkbbwko', '.kttbk.', '..kkk..', '...k...'])], WING = [tiny(['kk...kk.', '.kbk.bkk', '..kbbwko', '..kttk..', '...kk...']), tiny(['.....kk.', '..kkkbkk', 'kkbbbwko', '.kbttk..', 'kk.kk...'])]
const CRAB = [tiny(['k.......k', 'rk.k.k.kr', '.rkrrrkr.', '.krrrrrk.', 'k.kkkkk.k', '.k.....k.']), tiny(['k.......k', 'rk.k.k.kr', '.rkrrrkr.', '.krrrrrk.', '.kkkkkkk.', 'k..k.k..k'])], FISH = tiny(['...ggg...', 'g.gssssg.', 'gggsswskg', 'g.gssssg.', '...ggg...'])
const HEART = tiny(['.rr.rr.', 'rprrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...']).R, HEARTS = [['w', 's'], ['r', 'p'], ['p', 'w']].map(([c, d]) => tiny(['.kkkk...kkkk.', 'kcccck.kcccck', 'kccccckccccck', 'kccccccccccck', 'kccccccccccck', '.kccccccccck.', '..kccccccck..', '...kccccck...', '....kccck....', '.....kck.....', '......k......'].map((r, y) => y === 2 ? r.replace('kc', 'k' + d) : y === 1 ? r.replace('kcc', 'kc' + d) : r).map(r => r.replace(/c/g, c))).R) // an empty one, and a full one
const FLY = ['p', 'y', 'v', 'w', 'o'].map(c => [tiny([`${c}${c}.${c}${c}`, `${c}${c}k${c}${c}`, `.${c}k${c}.`]), tiny(['.....', `.${c}k${c}.`, `.${c}k${c}.`])])
