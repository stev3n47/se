// ---- your voice in a bottle: up to ten seconds, said into the phone, played back out of the bottle. online/voice.mjs makes the file, the same one for every phone
const { pack, peek: aboutVoice, unpack, tidy: tidyVoice, RATE: PER_S, LONG_: SAY, BARS } = LIB2.voice
let mic = null, spoken = null, talk = null // recording right now, what lies on the page, and what is playing
const voices = new Map(), shownVoice = new WeakMap()
const voiceOf = n => { const at = `/room/${two.code}/vox/${n}`; if (!voices.has(at)) voices.set(at, fetch(at, { headers: { 'X-Climber': ME } }).then(async r => { const b = r.ok && new Uint8Array(await r.arrayBuffer()); if (!b || !aboutVoice(b)) throw new Error('gone'); return b }).catch(e => { voices.delete(at); throw e })); return voices.get(at) }
const route = k => { try { navigator.audioSession.type = k } catch {} } // an iPhone has to be told what the sound is for. Only Safari knows this word
const clockOf = s => `0:${String(Math.max(0, Math.round(s))).padStart(2, '0')}`

/** play it, or stop it when it is the one that plays. tapped: a finger asked for it, so it may also sound with the game's own sound off, and on a phone set to silent */
async function listen(key, load, tapped) {
  const same = talk?.key === key; hush(); if (same || mic) return; const t = talk = { key, s: 1, src: null }; if (tapped) route('playback'); drawVoices()
  try { openSound(); const b = await load(); await AC.resume(); if (talk !== t) return; const x = unpack(b), a = AC.createBuffer(1, x.length, PER_S), src = AC.createBufferSource(); a.copyToChannel(x, 0); src.buffer = a; src.connect(AC.destination); OUT.gain.setTargetAtTime(.16, AC.currentTime, .08); src.onended = () => { if (talk === t) hush() }; src.start(); Object.assign(t, { src, at: AC.currentTime, s: x.length / PER_S }); voiceLoop() } catch { if (talk !== t) return; hush(); if ($('#notes').classList.contains('on')) { said = 'That voice didn’t load. Try again in a moment.'; notes() } }
}
function hush() { const t = talk; if (!t) return; talk = null; if (t.src) { t.src.onended = null; try { t.src.stop() } catch {} } if (OUT) { OUT.gain.cancelScheduledValues(AC.currentTime); OUT.gain.setTargetAtTime(.8, AC.currentTime, .3) } route('auto'); if (!soundOn) AC?.suspend(); drawVoices() }
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); mic?.stop() } })

/** say it. Press again to stop, and after ten seconds it stops by itself */
async function hearMe() {
  if (mic) return mic.stop(); hush(); said = ''; const m = mic = { raw: [], n: 0, rate: 48000, loud: new Array(BARS).fill(0), stop() { this.end(true) }, end(keep_) { if (mic === this) mic = null; notes() } }; notes(); const fail = t => { if (mic === m) m.end(false); said = t; notes() }
  if (!navigator.mediaDevices?.getUserMedia) return fail('This browser can’t record. Try Safari or Chrome.'); let C = null, flow = null, dead = 0, had = 0; route('play-and-record'); try { C = new (self.AudioContext || self.webkitAudioContext)() } catch {} // before the microphone opens, and right at the tap: some iPhones crackle otherwise
  // afterwards an iPhone keeps playing everything softly, out of the speaker you hold to your ear, until it is told that the talking is over
  const close = () => { clearInterval(dead); flow?.getTracks().forEach(t => { t.onended = null; t.stop() }); C?.close().catch(() => {}); if (mic === m) mic = null; if (mic) return; route('playback'); route('auto'); wakeSound() } // you're already saying it again? Then leave the phone listening
  await Promise.race([AC?.suspend()?.catch(() => {}), new Promise(ok => setTimeout(ok, 300))]) // the game's own music stays out of it. A phone in a call may never answer that
  try { flow = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }) } catch (e) { close(); return fail(e.name === 'NotAllowedError' ? 'The game may not use the microphone. You can allow it in the browser’s settings for this page.' : e.name === 'NotFoundError' ? 'No microphone found.' : 'The microphone is busy. Are you in a call? Try again after it.') }
  if (mic !== m) return close() // you were gone before the phone said yes
  m.end = keep_ => { if (m.over) return; m.over = true; close(); if (keep_) { const x = new Float32Array(m.n); let at = 0; for (const q of m.raw) { x.set(q, at); at += q.length } const v = m.n ? tidyVoice(x.subarray(0, m.rate * SAY), m.rate) : null; const b = v && pack(v), about = aboutVoice(b); if (about) { spoken = { b, ...about, key: 'page' + performance.now() }; said = '' } else said = 'Nothing to hear in that one. Try again, a bit closer to the phone.'; buzz(14) } m.raw = []; notes() }
  try {
    m.rate = C.sampleRate; const from = C.createMediaStreamSource(flow), take = x => { if (m.over) return; m.raw.push(x); let s = 0; for (const v of x) s += v * v; const i = Math.min(BARS - 1, m.n / (m.rate * SAY) * BARS | 0); m.loud[i] = Math.max(m.loud[i], Math.sqrt(s / x.length)); m.n += x.length; if (m.n >= m.rate * SAY) m.stop() }; let ear
    try { const at = URL.createObjectURL(new Blob(['registerProcessor("ear",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process([i]){const x=i[0];if(x){this.b.set(x,this.n);if((this.n+=x.length)>=2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})'], { type: 'text/javascript' })); await C.audioWorklet.addModule(at); URL.revokeObjectURL(at); ear = new AudioWorkletNode(C, 'ear'); ear.port.onmessage = e => take(e.data) } catch { ear = C.createScriptProcessor(4096, 1, 1); ear.onaudioprocess = e => take(e.inputBuffer.getChannelData(0).slice()) }
    if (m.over || mic !== m) return close(); from.connect(ear); ear.connect(C.destination); await C.resume(); flow.getTracks()[0].onended = () => m.stop(); dead = setInterval(() => { if (!m.n) { m.end(false); fail('No sound came from the microphone. Try again in a moment.') } else if (m.n === had) m.stop(); had = m.n }, 3000); buzz(20); voiceLoop()
  } catch { m.end(false); fail('The microphone didn’t start. Try again in a moment.') }
}

// how a voice looks: a button, and 28 bars that fill up as it plays
const PLAY = ['.w.....', '.ww....', '.www...', '.wwww..', '.wwwww.', '.wwww..', '.www...', '.ww....', '.w.....'], HALT = ['.......', '.wwwww.', '.wwwww.', '.wwwww.', '.wwwww.', '.wwwww.', '.......', '.......', '.......']
function drawVoice(c, w, u, on, rec) {
  const d = Math.min(3, devicePixelRatio || 1), a = Math.max(1, Math.round(2 * d)), W = 20 + BARS * 3, H = 17, x = c.getContext('2d'); if (c.width !== W * a) { c.width = W * a; c.height = H * a; c.style.width = W * a / d + 'px'; c.style.height = H * a / d + 'px' } const box = (col, ...r) => { x.fillStyle = col; x.fillRect(...r.map(v => v * a)) }; x.clearRect(0, 0, c.width, c.height)
  box('#2a1c2a', 1, 0, 14, 17); box('#2a1c2a', 0, 1, 16, 15); box(rec ? '#d9484f' : on ? '#e0a030' : '#2f9e86', 1, 1, 14, 13); box(rec ? '#f07a78' : on ? '#ffc95e' : '#5cc7ac', 2, 1, 12, 1); box(rec ? '#9c2f3c' : on ? '#a86c1c' : '#1f6e60', 1, 14, 14, 2); (on ? HALT : PLAY).forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'w') box('#fffdf4', 4 + i + (on ? 0 : 1), 3 + j + (on ? 1 : 0), 1, 1) })
  for (let i = 0; i < BARS; i++) { const h = 1 + Math.round(w[i] * 14 / 15), y = 8 - (h >> 1); box(i < u * BARS ? rec ? '#d9484f' : '#c8553a' : '#bfa97f', 20 + i * 3, y, 2, h) }
}
/** v: { key, s, w }, and load() brings the sound itself */
function voiceBar(v, load) {
  const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('time'); b.type = 'button'; b.className = 'vox'; b.append(c, t); shownVoice.set(b, v); b.onclick = e => { e.stopPropagation(); v.rec ? mic?.stop() : listen(v.key, load, true) }; drawVoiceBar(b); return b
}
function drawVoiceBar(b) {
  const v = shownVoice.get(b), t = b.lastChild, c = b.firstChild; if (v.rec) { if (!mic) return; const s = mic.n / mic.rate, top = Math.max(.02, ...mic.loud); drawVoice(c, mic.loud.map(q => Math.round(Math.sqrt(q / top) * 15)), s / SAY, true, true); t.textContent = clockOf(Math.floor(s)); return b.setAttribute('aria-label', 'Stop') }
  const on = talk?.key === v.key, u = on && talk.src ? clamp((AC.currentTime - talk.at) / talk.s, 0, 1) : 0; drawVoice(c, Array.from(v.w, k => parseInt(k, 16)), u, on); t.textContent = clockOf(on && talk.src ? v.s * (1 - u) : v.s); b.setAttribute('aria-label', on ? 'Stop' : `Play, ${Math.round(v.s)} seconds`)
}
const drawVoices = () => { for (const b of document.querySelectorAll('.vox')) if (shownVoice.has(b)) drawVoiceBar(b) }
let looping = false; function voiceLoop() { if (looping) return; looping = true; const f = () => { drawVoices(); if (talk?.src || mic) requestAnimationFrame(f); else looping = false }; f() }
/** the strip on the page while you talk, and afterwards, until it is in a bottle */
function voicePage() {
  const el = $('#n-vox'), on = !!two.code && !!(mic || spoken); el.hidden = !on; label($('#n-voice'), mic ? 'Stop' : spoken ? 'Say it again' : 'Add your voice', '', mic ? 'jump' : 'left'); if (!on) return el.replaceChildren(); const off = document.createElement('button'); off.type = 'button'; off.textContent = 'Take it off'; off.disabled = mailing; off.onclick = () => { if (talk?.key === spoken?.key) hush(); spoken = null; said = ''; notes() }
  el.replaceChildren(voiceBar(mic ? { rec: true } : spoken, async () => spoken.b), ...(mic ? [] : [off])); letter(el); if (mic) voiceLoop()
}
