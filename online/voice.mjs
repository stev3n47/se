// A voice in a bottle: a few seconds of sound, small enough to send, and in a form every phone can play. Phones record in different formats and can't always play each other's, so the game has its own:
// 24 bytes about it (a mark, how many numbers a second, how many in all, and how loud each 28th of it is), and then half a byte for every number: only how much it differs from the one before (IMA ADPCM)
const HEAD = 24, MARK = [86, 79, 88, 49]     // "VOX1"
export const RATE = 24000                   // numbers a second
export const LONG_ = 10                     // the most seconds
export const BARS = 28                      // how many bars the picture of it has
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], TURN = [-1, -1, -1, -1, 2, 4, 6, 8]
const next = (s, k) => { const step = STEP[s.i]; let d = step >> 3; if (k & 4) d += step; if (k & 2) d += step >> 1; if (k & 1) d += step >> 2; s.v = Math.max(-32768, Math.min(32767, s.v + (k & 8 ? -d : d))); s.i = Math.max(0, Math.min(88, s.i + TURN[k & 7])); return s.v }

/** numbers from -1 to 1, RATE of them a second, as a small file */
export function pack(x) {
  const n = Math.min(x.length, RATE * LONG_), out = new Uint8Array(HEAD + Math.ceil(n / 2)), s = { v: 0, i: 0 }, w = bars(x.subarray(0, n)); out.set([...MARK, RATE & 255, RATE >> 8, n & 255, n >> 8 & 255, n >> 16 & 255, 0]); for (let i = 0; i < BARS; i++) out[10 + (i >> 1)] |= w[i] << (i & 1) * 4
  for (let i = 0; i < n; i++) { let d = Math.round(Math.max(-1, Math.min(1, x[i])) * 32767) - s.v, k = 0, step = STEP[s.i]; if (d < 0) { k = 8; d = -d } if (d >= step) { k |= 4; d -= step } if (d >= step >> 1) { k |= 2; d -= step >> 1 } if (d >= step >> 2) k |= 1; next(s, k); out[HEAD + (i >> 1)] |= k << (i & 1) * 4 } return out
}
/** what it says about itself: s seconds, and w, the bars as one letter each. null when it isn't one */
export function peek(b) {
  if (!b || b.length < HEAD || MARK.some((v, i) => b[i] !== v)) return null; const n = b[6] | b[7] << 8 | b[8] << 16; if ((b[4] | b[5] << 8) !== RATE || b[9] || n < RATE / 5 || n > RATE * LONG_ || b.length !== HEAD + Math.ceil(n / 2)) return null
  return { s: Math.round(n / RATE * 10) / 10, w: Array.from({ length: BARS }, (_, i) => (b[10 + (i >> 1)] >> (i & 1) * 4 & 15).toString(16)).join('') }
}
/** and back to numbers */
export function unpack(b) { const n = b[6] | b[7] << 8 | b[8] << 16, x = new Float32Array(n), s = { v: 0, i: 0 }; for (let i = 0; i < n; i++) x[i] = next(s, b[HEAD + (i >> 1)] >> (i & 1) * 4 & 15) / 32768; return x }
/** how loud each part of it is, from 0 to 15 */
export function bars(x, n = BARS) { const o = Array.from({ length: n }, (_, i) => { const a = Math.floor(i * x.length / n), b = Math.floor((i + 1) * x.length / n); let s = 0; for (let k = a; k < b; k++) s += x[k] * x[k]; return Math.sqrt(s / Math.max(1, b - a)) }), top = Math.max(.02, ...o); return o.map(v => Math.round(Math.sqrt(v / top) * 15)) }

/** what a microphone gave, made ready: at our own rate, without the quiet before and after it, and loud enough. null when there was nothing to hear */
export function tidy(raw, from) {
  let x = thin(raw, from), low = 0; { const k = Math.exp(-2 * Math.PI * 90 / RATE); let was = x[0] ?? 0; for (let i = 0; i < x.length; i++) { low = k * (low + x[i] - was); was = x[i]; x[i] = low } } // without the rumble below a voice
  const step = RATE / 50, n = Math.floor(x.length / step), loud = Array.from({ length: n }, (_, i) => { let s = 0; for (let k = i * step; k < (i + 1) * step; k++) s += x[k] * x[k]; return Math.sqrt(s / step) }), sort = [...loud].sort((a, b) => a - b), top = sort[Math.floor(n * .97)] ?? 0, hush = sort[Math.floor(n * .1)] ?? 0; if (top < .0025) return null
  const bar = Math.max(top * .06, Math.min(hush * 2.2, top * .3)), on = i => loud[i] > bar && (loud[i - 1] > bar || loud[i + 1] > bar); let a = 0, b = n - 1; while (a < b && !on(a)) a++; while (b > a && !on(b)) b--; x = x.slice(Math.max(0, (a - 6) * step), Math.min(x.length, (b + 13) * step)); if (b - a < 8 || x.length < RATE / 5) return null // a bump is not a voice
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v)); const gain = Math.min(.16 / (top * .7), 24, 2.2 / peak), soft = v => Math.tanh(v * 1.25) / Math.tanh(1.25), edge = RATE / 100; for (let i = 0; i < x.length; i++) x[i] = .94 * soft(x[i] * gain) * Math.min(1, i / edge, (x.length - 1 - i) / edge); return x
}
/** fewer numbers a second, without the hiss that comes from simply leaving some out */
export function thin(x, from, to = RATE) {
  if (from === to) return Float32Array.from(x); const r = from / to, n = Math.floor(x.length / r), y = new Float32Array(n), cut = Math.min(1, 1 / r) * .94, half = Math.ceil(12 / cut), S = 64, w = new Float32Array((half * 2 + 1) * S + 1) // a table of the filter, 64 steps between two numbers
  for (let i = 0; i < w.length; i++) { const t = i / S - half, u = t / half; w[i] = Math.abs(u) >= 1 ? 0 : cut * (t ? Math.sin(Math.PI * cut * t) / (Math.PI * cut * t) : 1) * (.42 + .5 * Math.cos(Math.PI * u) + .08 * Math.cos(2 * Math.PI * u)) }
  for (let i = 0; i < n; i++) { const at = i * r, m = Math.floor(at); let s = 0; for (let k = Math.max(0, m - half + 1); k <= Math.min(x.length - 1, m + half); k++) s += x[k] * w[Math.round((k - at + half) * S)]; y[i] = s } return y
}
