// Makes the pictures a phone shows outside the game, from the game's own art: the one under a shared link, and the icons.
//   node tools/share-pictures.mjs         (needs Playwright. Run it again if the look of the game changes)
import fs from 'node:fs'
import { createRequire } from 'node:module'
const need = n => { for (const at of [import.meta.url, '/opt/node-tools/']) try { return createRequire(at)(n) } catch {} throw new Error(`install ${n} first`) }, { chromium } = need('playwright')
const R = new URL('..', import.meta.url), OUT = new URL('online/site/', R), data = p => 'data:image/png;base64,' + fs.readFileSync(new URL('assets/' + p, R)).toString('base64'), save = (n, url) => { fs.writeFileSync(new URL(n, OUT), Buffer.from(url.split(',')[1], 'base64')); console.log(n) }
fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch()
{ // under a link: the Start screen's own scene, 600 x 315 art pixels at twice the size, with the otter at the far end of a swing
  const p = await (await br.newContext({ viewport: { width: 616, height: 333 }, deviceScaleFactor: 2 })).newPage(); await p.goto(new URL('game.html', R).href); await p.waitForFunction(() => !document.querySelector('#wait')); await p.addStyleTag({ content: '#dock{display:none!important}body{grid-template-columns:1fr!important}' }); await p.waitForTimeout(3500)
  save('share.png', await p.evaluate(() => { for (let i = 0; i < 600; i++) { game.run(1); const [f, o] = game.S().p; if (o.x - f.x > 66 && o.vx > 0 && o.vx < 60) break } return document.querySelector('#view').toDataURL('image/png') }))
}
{ // the icons: both of them, close up. Phones round the corners themselves, and may cut a circle out of it, so the faces stay in the middle
  const p = await (await br.newContext()).newPage(), at = Object.fromEntries(['fox', 'otter'].map(n => [n, JSON.parse(fs.readFileSync(new URL(`assets/climbers/${n}.json`, R))).frames])), art = { sky: data('background/sky.png'), clouds: data('background/clouds.png'), fox: data('climbers/fox.png'), otter: data('climbers/otter.png') }
  const pics = await p.evaluate(async ([art, fox, otter]) => {
    const I = {}; for (const [k, src] of Object.entries(art)) { I[k] = new Image(); I[k].src = src; await I[k].decode() } const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    const make = (n, k, far = 0) => { const a = mk(n, n), x = a.getContext('2d'), m = n / 2; x.drawImage(I.sky, 60, 640, n * 2, n * 2, 0, 0, n, n); x.fillStyle = 'rgba(16,72,120,.46)'; x.fillRect(0, 0, n, n); x.fillStyle = '#ffd98c'; for (let j = -21; j <= 21; j++) { const w = Math.sqrt(441 - j * j) | 0; x.fillRect(m - w, m + 2 + j, w * 2, 1) }
      for (const [img, f, dx, dy] of [[I.otter, otter, 15, 0], [I.fox, fox, -13, 0]]) x.drawImage(img, f.x, f.y, 92, 96, Math.round(m + dx - 46), Math.round(m - 45 + dy + far), 92, 96); const b = mk(n * k, n * k), y = b.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(a, 0, 0, n * k, n * k); return b.toDataURL('image/png') }
    return { 'icon-180.png': make(60, 3), 'icon-192.png': make(64, 3), 'icon-512.png': make(64, 8) }
  }, [art, at.fox.idle_R_0.frame, at.otter.idle_L_0.frame]); for (const [n, url] of Object.entries(pics)) save(n, url)
}
await br.close()
