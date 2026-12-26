// Alerts on a phone, the way browsers want them: sealed so that only that phone can read them (RFC 8291), and signed by this site (RFC 8292).
// Only the web's own crypto is used, so tools/test-online.mjs can check it in Node. The signing key is made on the server the first time and never leaves it.
const enc = new TextEncoder(), web = crypto.subtle
export const to64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const join = (...a) => { const o = new Uint8Array(a.reduce((n, v) => n + v.length, 0)); let at = 0; for (const v of a) { o.set(v, at); at += v.length } return o }

/** an address for alerts comes from a phone, so check it: only the services that browsers really use. extra: one more host, for tests */
const SERVICES = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/
export function goodSub(s, extra) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || typeof s.keys?.p256dh !== 'string' || typeof s.keys.auth !== 'string') return null
  const u = URL.parse(s.endpoint); if (!u || !(extra && u.host === extra || u.protocol === 'https:' && !u.port && SERVICES.test(u.hostname))) return null
  try { if (from64(s.keys.p256dh).length !== 65 || from64(s.keys.auth).length !== 16) return null } catch { return null }
  return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }
}

export async function makeKeys() { const k = await web.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); return { pub: to64(await web.exportKey('raw', k.publicKey)), key: await web.exportKey('jwk', k.privateKey) } }
/** the signed pass for one push service. contact: this site's own address, which the services ask for. till: in seconds */
export async function sign({ pub, key }, audience, contact, till) {
  const k = await web.importKey('jwk', key, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), part = o => to64(enc.encode(JSON.stringify(o))), text = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: audience, exp: till, sub: contact })}`
  return `vapid t=${text}.${to64(await web.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(text)))}, k=${pub}`
}
/** close the envelope */
export async function seal({ keys }, text) {
  const theirs = from64(keys.p256dh), mine = await web.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await web.exportKey('raw', mine.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16))
  const mix = async (from, salt, info, n) => new Uint8Array(await web.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await web.importKey('raw', from, 'HKDF', false, ['deriveBits']), n * 8))
  const shared = new Uint8Array(await web.deriveBits({ name: 'ECDH', public: await web.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, mine.privateKey, 256))
  const base = await mix(shared, from64(keys.auth), join(enc.encode('WebPush: info\0'), theirs, pub), 32), key = await mix(base, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await mix(base, salt, enc.encode('Content-Encoding: nonce\0'), 12)
  const body = new Uint8Array(await web.encrypt({ name: 'AES-GCM', iv }, await web.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(enc.encode(text), new Uint8Array([2]))))
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, body)
}
