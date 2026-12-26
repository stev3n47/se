// Shows an alert when your partner leaves a note, calls you or has a new phone, even when the game is closed. It does nothing else: it never keeps old copies of the game.
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('push', e => {
  let m = {}; try { m = e.data?.json() ?? {} } catch {}
  const who = m.from === 'Fox' || m.from === 'Otter' ? m.from : 'Your partner'
  const [title, body] = m.what === 'call' ? [`${who} wants to climb`, 'Waiting for you by the campfire.'] : m.what === 'door' ? [`Is ${who} on a new phone?`, 'Open the room to let them in.'] : [m.photo ? `${who} put a photo in a bottle` : `${who} left you a note`, 'It’s in a bottle on your next climb.'], tag = m.what === 'call' || m.what === 'door' ? m.what : 'note'
  e.waitUntil(self.registration.showNotification(title, { body, icon: 'icon-192.png', tag, renotify: tag === 'call', data: { room: /^[A-Z]{5}$/.test(m.room) ? m.room : '' } }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close(); const to = new URL(e.notification.data?.room ? `./#${e.notification.data.room}` : './', self.registration.scope).href
  e.waitUntil((async () => { const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), w = open[0]; if (!w) return self.clients.openWindow(to); await w.focus(); if (e.notification.data?.room) w.postMessage({ room: e.notification.data.room }) })())
})
