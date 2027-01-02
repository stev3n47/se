// The part that runs on Cloudflare: one Durable Object for each room, with the two phones connected to it.
// The game page itself is a plain file next to it (see wrangler.jsonc). All the rules are in room.mjs.
import { DurableObject } from 'cloudflare:workers'
import { Room as Game, PICS } from './room.mjs'
import { isCode, CLIMBERS } from './match.mjs'
import { goodSub, makeKeys, sign, seal } from './push.mjs'

const DAY = 86400e3, KEEP = 60 * DAY, LONG = 400 * DAY // a room nobody has opened for this long is deleted. A room with notes or finished climbs in it stays much longer

const MOST = 5.2e5, SILENT = 1e4, IDLE = 6e5 // the biggest note that may come in, and how long a line may stay open without a word
/** what is sent, but never more than this. A phone can leave out how much it is */
async function upTo(body, most) { const r = body?.getReader(), parts = []; let n = 0; while (r) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > most) { r.cancel().catch(() => {}); return null } parts.push(value) } return new Blob(parts) }
const no = (t, status) => new Response(t, { status })

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.home = this.code = ''; this.socks = [null, null, null] /* the third one is the door */; this.loop = 0; this.alarmAt = 0; this.stay = KEEP; this.much = 0
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('room'), more = await ctx.storage.get('kept'); if (saved) Object.assign(saved, more); this.much = (saved?.book?.length ?? 0) + (saved?.tops?.length ?? 0)
      this.game = new Game({ now: Date.now(), send: (i, m) => { const ws = this.socks[i]; try { ws?.send(JSON.stringify(m)); if (m.k === 'no') { this.socks[i] = null; ws?.close(1000, m.why) } } catch {} } /* a no ends the line */, save: (d, more) => this.save(d, more), put: (n, b, what) => ctx.storage.put(`${what}:${n}`, b), drop: (n, what) => ctx.storage.delete(`${what}:${n}`), ring: (token, sub, m, done) => ctx.waitUntil(this.ring(token, sub, m).catch(() => false).then(ok => done?.(ok))) }, saved)
    })
  }
  /** more: the opened notes and the finished climbs, only when they changed */
  save(d, more) {
    this.ctx.storage.put('room', d); if (more) { this.ctx.storage.put('kept', more); this.much = more.book.length + more.tops.length }
    const stay = d.notes.length + this.much ? LONG : KEEP
    if (Date.now() > this.alarmAt || stay !== this.stay) { this.alarmAt = Date.now() + DAY; this.stay = stay; this.ctx.storage.setAlarm(Date.now() + stay) }
  }
  async alarm() { if (this.socks.some(Boolean)) { this.alarmAt = 0; return this.ctx.storage.setAlarm(Date.now() + this.stay) } await this.ctx.storage.deleteAll() }

  // ---- alerts. One object, that no room code can ever name, keeps the site's signing key: made the first time, and it stays in there
  async keys() { let k = await this.ctx.storage.get('keys'); if (!k) { const made = await makeKeys(); k = await this.ctx.storage.get('keys'); if (!k) await this.ctx.storage.put('keys', k = made) } return k }
  async publicKey() { return (await this.keys()).pub }
  /** the signed pass for a push service. The same one is used for half a day: they don't like a new one every time */
  async pass(audience, contact) { const at = `pass:${audience}`, old = await this.ctx.storage.get(at), now = Date.now() / 1000 | 0; if (old && old.till > now + 600 && old.contact === contact) return old.pass; const till = now + 12 * 3600, pass = await sign(await this.keys(), audience, contact, till); await this.ctx.storage.put(at, { pass, till, contact }); return pass }
  async ring(token, sub, { from, what, photo, voice }) { // who, which room, and whether it is a note, a photo, a call or a new phone. Never what a note says
    const Authorization = await this.env.ROOMS.get(this.env.ROOMS.idFromName('alerts')).pass(new URL(sub.endpoint).origin, this.home), body = await seal(sub, JSON.stringify({ from: CLIMBERS[this.game.cast()[from ? 1 : 0]], what, photo, voice, room: this.code })), call = what === 'call' // a call that comes a quarter of an hour late is no use
    const r = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization, TTL: call ? '900' : '172800', Urgency: call ? 'high' : 'normal', Topic: what, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' }, body, redirect: 'manual' })
    if (r.status === 404 || r.status === 410) this.game.unbell(token, Date.now()) // that phone doesn't want them any more
    return r.ok
  }

  /** a note with a photo or a voice comes in, or one of those goes out. Not over the line you climb on: a photo would hold up your buttons */
  async mail(req, url) {
    const token = req.headers.get('X-Climber') ?? '', [, what, no_] = url.pathname.match(/\/(pic|vox)\/(\d{1,9})$/) ?? [], n = +(no_ ?? 0)
    if (n && req.method === 'GET') { const b = this.game.mayLook(token, n, what) && await this.ctx.storage.get(`${what}:${n}`); return b ? new Response(b, { headers: { 'Content-Type': what === 'pic' ? 'image/jpeg' : 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } }) : no('Not here', 404) }
    const i = this.game.whose(token); if (i < 0 || req.method !== 'POST' || !url.pathname.endsWith('/note')) return no('Nothing here', 404)
    const body = +(req.headers.get('Content-Length') ?? 0) < MOST && await upTo(req.body, MOST); if (!body) return no('Too big', 413)
    const f = await new Response(body, { headers: { 'Content-Type': req.headers.get('Content-Type') ?? '' } }).formData().catch(() => null), file = async k => { const v = f?.get(k); return v?.arrayBuffer ? new Uint8Array(await v.arrayBuffer()) : null }, pic = await file('pic'), vox = await file('vox'); if ((pic || vox) && this.game.photos() + !!pic + !!vox > PICS) return no('Full', 409); return this.game.write(i, f?.get('text') ?? '', pic, Date.now(), vox) ? no(vox ? 'ok vox' : 'ok', 200) : no('It doesn’t fit', 400)
  }

  async fetch(req) {
    const url = new URL(req.url); this.home = url.origin; this.code = url.pathname.split('/')[2]; if (req.headers.get('Upgrade') !== 'websocket') return this.mail(req, url)
    const [theirs, ws] = Object.values(new WebSocketPair()); ws.accept(); let me = -1, idle = 0
    // a page that is open says something every few seconds. One that nobody looks at doesn't, and would keep the room awake all day. It connects again when somebody looks
    const awake = () => { clearTimeout(idle); idle = setTimeout(() => { bye(); try { ws.close(1000, 'idle') } catch {} }, IDLE) }; awake()
    setTimeout(() => { if (me < 0 && this.socks[2] !== ws) try { ws.close(1000, 'silent') } catch {} }, SILENT) // a line that never says who it is
    const bye = () => { clearTimeout(idle); if (me >= 0 && this.socks[me] === ws) { this.socks[me] = null; this.game.leave(me, Date.now()); this.pace() } me = -1; if (this.socks[2] === ws) this.socks[2] = null }
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string' || e.data.length > 4e5) return; awake()
      let m; try { m = JSON.parse(e.data) } catch { return } if (!m) return
      const now = Date.now(); if (m.k === 'bell' && m.sub && !(m.sub = goodSub(m.sub, this.env.PUSH_TEST))) return
      if (me >= 0) { if (this.socks[me] === ws) this.game.hear(me, m, now) } // a line that somebody else took over has nothing to say any more
      else if (this.socks[2] === ws) { if (m.k === 'ping') ws.send(JSON.stringify({ k: 'pong', x: m.x, ms: 0 })) }
      else if (m.k === 'hi' && typeof m.who === 'string' && m.who.length > 15 && m.who.length < 80) {
        const i = this.game.seat(m.who, !!m.make, now)
        if (typeof i === 'string') {
          const door = this.game.door, was = m.was === 0 || m.was === 1 ? m.was : door?.token === m.who ? door.i : -1 // it says who it was, or it said so earlier
          if (i === 'full' && was >= 0 && this.game.knock(was, m.who, now)) { const old = this.socks[2]; this.socks[2] = ws; if (old) try { old.close(1000, 'door') } catch {} return ws.send(JSON.stringify({ k: 'door', i: was })) }
          ws.send(JSON.stringify({ k: 'no', why: i, lost: this.game.lost(now), looks: this.game.cast() })); return ws.close(1000, i)
        }
        const old = this.socks[i]; if (old) { this.socks[i] = null; try { old.send(JSON.stringify({ k: 'no', why: 'moved' })); old.close(1000, 'moved') } catch {} }
        me = i; this.socks[i] = ws; this.game.join(i, m.who, now, m.tz, m.v, m.look)
      }
      this.pace()
    })
    ws.addEventListener('close', () => { bye(); try { ws.close() } catch {} }); ws.addEventListener('error', bye)
    return new Response(null, { status: 101, webSocket: theirs })
  }
  /** the clock only runs while you are both climbing */
  pace() {
    const on = this.game.busy()
    if (on && !this.loop) this.loop = setInterval(() => { this.game.run(Date.now()); if (!this.game.busy()) this.pace() }, 1000 / 60)
    else if (!on && this.loop) { clearInterval(this.loop); this.loop = 0 }
  }
}

/** the page, with this site's own address filled in for the picture under a shared link: messaging apps want it in full, and the repo doesn't know the address. Only the start of the page is read, the rest goes straight through */
async function page(req, env, home) {
  const got = await env.ASSETS.fetch(req), me = req.headers.get('Cookie')?.match(/(?:^|;\s*)climb=([0-9a-f]{32}\.[A-Z]{0,5})(?:;|$)/)?.[1]; let res = got
  if (me) { res = new Response(got.body, got); res.headers.append('Set-Cookie', `climb=${me}; Path=/; Max-Age=34560000; SameSite=Strict${home.startsWith('https:') ? '; Secure' : ''}`); res.headers.set('Cache-Control', 'private, max-age=0, must-revalidate') } // Safari forgets what a page wrote itself after a week without a visit, but not what the server hands back
  if (!res.body || !res.headers.get('Content-Type')?.includes('html')) return res
  const from = res.body.getReader({ mode: 'byob' }), head = await from.readAtLeast(4096, new Uint8Array(16384)); from.releaseLock()
  const { readable, writable } = new TransformStream(), to = writable.getWriter(), headers = new Headers(res.headers); headers.delete('Content-Length')
  const text = Array.from(head.value ?? [], c => String.fromCharCode(c)).join('').replace('content="share.png"', `content="${home}/share.png"`), done = head.done // bytes in, the same bytes out
  const send = async () => { await to.write(Uint8Array.from(text, c => c.charCodeAt(0))); if (done) return to.close(); to.releaseLock(); await res.body.pipeTo(writable) }
  send().catch(() => {}); return new Response(readable, { status: res.status, headers })
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname === '/') return page(req, env, url.origin).catch(() => env.ASSETS.fetch(req)) // whatever happens, you get the game
    if (url.pathname === '/alerts') return new Response(await env.ROOMS.get(env.ROOMS.idFromName('alerts')).publicKey(), { headers: { 'Cache-Control': 'no-store' } }) // the public half of the key
    const [, code = '', more] = url.pathname.match(/^\/room\/(\w+)(\/note|\/(?:pic|vox)\/\d+)?$/) ?? [], from = req.headers.get('Origin')
    if (!isCode(code) || !more && req.headers.get('Upgrade') !== 'websocket') return no('Nothing here', 404)
    if (from && URL.parse(from)?.host !== url.host) return no('Open the game from its own address', 403)
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req)
  }
}
