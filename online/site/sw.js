// Two jobs, both for when the game itself isn't there. It shows an alert when your partner leaves a note, calls you or has a new phone.
// And it keeps one copy of the page, so two on one screen can play without internet. The site always comes first: the copy is only for when it doesn't answer
const BOX = 'climb-page', HOME = new URL('./', self.registration.scope), FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(box => box.add(HOME)).catch(() => {})) }); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.mode === 'navigate' && u.origin === HOME.origin && u.pathname === HOME.pathname) e.respondWith(page(e)); else if (e.request.method === 'GET' && FONT.test(u.href)) e.respondWith(font(e.request)) // the rooms, the photos and the version number are none of its business
})
async function page(e) {
  const box = await caches.open(BOX).catch(() => null); if (!box) return fetch(e.request) // a phone that won't store anything still gets the game
  const copy = () => box.match(HOME, { ignoreVary: true }); let put
  const site = fetch(e.request).then(async r => { if (r.ok) put = box.put(HOME, r.clone()); return r.status < 500 ? r : await copy() ?? r }); e.waitUntil(site.then(() => put).catch(() => {}))
  try { return await Promise.race([site, new Promise(ok => setTimeout(ok, 5000)).then(copy).then(r => r ?? site)]) } catch { return await copy() ?? Response.error() } // no answer in five seconds counts as no internet
}
async function font(req) { const box = await caches.open(BOX).catch(() => null); if (!box) return fetch(req); const had = await box.match(req, { ignoreVary: true }); if (had) return had; const r = await fetch(req); if (r.ok) box.put(req, r.clone()).catch(() => {}); return r }
self.addEventListener('message', e => { const urls = Array.isArray(e.data?.keep) ? e.data.keep.filter(u => typeof u === 'string' && FONT.test(u)).slice(0, 12) : []; e.waitUntil?.(caches.open(BOX).then(box => Promise.all(urls.map(async u => { if (!await box.match(u, { ignoreVary: true })) await box.add(u) }))).catch(() => {})) }) // the letters the page already loaded

self.addEventListener('push', e => {
  let m = {}; try { m = e.data?.json() ?? {} } catch {}
  const who = m.from === 'Fox' || m.from === 'Otter' ? m.from : 'Your partner'
  const [title, body] = m.what === 'call' ? [`${who} wants to climb`, 'Waiting for you by the campfire.'] : m.what === 'door' ? [`Is ${who} on a new phone?`, 'Open the room to let them in.'] : [m.photo ? `${who} put a photo in a bottle` : m.voice ? `${who} put their voice in a bottle` : `${who} left you a note`, 'It’s in a bottle on your next climb.'], tag = m.what === 'call' || m.what === 'door' ? m.what : 'note'
  e.waitUntil(self.registration.showNotification(title, { body, icon: 'icon-192.png', tag, renotify: tag === 'call', data: { room: /^[A-Z]{5}$/.test(m.room) ? m.room : '' } }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close(); const to = new URL(e.notification.data?.room ? `./#${e.notification.data.room}` : './', self.registration.scope).href
  e.waitUntil((async () => { const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), w = open[0]; if (!w) return self.clients.openWindow(to); await w.focus(); if (e.notification.data?.room) w.postMessage({ room: e.notification.data.room }) })())
})
