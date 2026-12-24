// The part that runs on Cloudflare: one Durable Object for each room, with the two phones connected to it.
// The game page itself is a plain file next to it (see wrangler.jsonc). All the rules are in room.mjs.
import { DurableObject } from 'cloudflare:workers'
import { Room as Game } from './room.mjs'
import { isCode } from './match.mjs'

const DAY = 86400e3, KEEP = 60 * DAY, LONG = 400 * DAY // a room nobody has opened for this long is deleted. A room with notes in it stays much longer

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.socks = [null, null]; this.loop = 0; this.alarmAt = 0; this.stay = KEEP
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get('room')
      this.game = new Game({ now: Date.now(), send: (i, m) => { try { this.socks[i]?.send(JSON.stringify(m)) } catch {} }, save: d => this.save(d) }, saved)
    })
  }
  save(d) {
    this.ctx.storage.put('room', d)
    const stay = d.notes.length + d.book.length ? LONG : KEEP
    if (Date.now() > this.alarmAt || stay !== this.stay) { this.alarmAt = Date.now() + DAY; this.stay = stay; this.ctx.storage.setAlarm(Date.now() + stay) }
  }
  async alarm() { if (this.socks.some(Boolean)) { this.alarmAt = 0; return this.ctx.storage.setAlarm(Date.now() + this.stay) } await this.ctx.storage.deleteAll() }

  async fetch() {
    const [theirs, ws] = Object.values(new WebSocketPair()); ws.accept(); let me = -1
    const bye = () => { if (me >= 0 && this.socks[me] === ws) { this.socks[me] = null; this.game.leave(me, Date.now()); this.pace() } me = -1 }
    ws.addEventListener('message', e => {
      if (typeof e.data !== 'string' || e.data.length > 4e5) return
      let m; try { m = JSON.parse(e.data) } catch { return } if (!m) return
      const now = Date.now()
      if (me >= 0) this.game.hear(me, m, now)
      else if (m.k === 'hi' && typeof m.who === 'string' && m.who.length > 15 && m.who.length < 80) {
        const i = this.game.seat(m.who, !!m.make, now)
        if (typeof i === 'string') { ws.send(JSON.stringify({ k: 'no', why: i })); return ws.close(1000, i) }
        const old = this.socks[i]; if (old) { this.socks[i] = null; try { old.send(JSON.stringify({ k: 'no', why: 'moved' })); old.close(1000, 'moved') } catch {} }
        me = i; this.socks[i] = ws; this.game.join(i, m.who, now)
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
    const code = url.pathname.match(/^\/room\/(\w+)$/)?.[1] ?? '', from = req.headers.get('Origin')
    if (!isCode(code) || req.headers.get('Upgrade') !== 'websocket') return new Response('Nothing here', { status: 404 })
    if (from && URL.parse(from)?.host !== url.host) return new Response('Open the game from its own address', { status: 403 })
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req)
  }
}
