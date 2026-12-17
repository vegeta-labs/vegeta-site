// Site handbook §8 (docs/en/SITE_HANDBOOK.md): screenshots of every page at desktop (light, dark), a small laptop, phone and
// reduced motion, plus console/CSP errors, page width at phone sizes and the nav at every width from 761 to 1200 px.
// Usage: node scripts/site-preview.mjs 4181 & then node scripts/site-shots.mjs <out-dir> [baseURL]
import { chromium } from '@playwright/test'
const out = process.argv[2]
const BASE = process.argv[3] ?? 'http://localhost:4181'
const b = await chromium.launch()
const errs = []
async function run(name, path, opts, steps) {
  const p = await b.newPage(opts)
  p.on('console', (m) => m.type() === 'error' && errs.push(name + ': ' + m.text()))
  p.on('pageerror', (e) => errs.push(name + ': ' + e.message))
  await p.goto(BASE + path)
  await p.waitForTimeout(2200)
  for (const [label, fn] of steps) {
    await fn(p)
    await p.waitForTimeout(900)
    await p.screenshot({ path: `${out}/${name}-${label}.png` })
  }
  const m = await p.evaluate(() => ({ docW: document.documentElement.scrollWidth, w: innerWidth, url: location.pathname + location.hash }))
  console.log(name, JSON.stringify(m))
  await p.close()
}
const deckAt = (k) => async (p) =>
  p.evaluate((k) => {
    const d = document.querySelector('[data-deck]')
    const top = d.getBoundingClientRect().top + scrollY
    scrollTo(0, top + (d.offsetHeight - innerHeight) * k)
  }, k)
const at = (sel) => async (p) => p.evaluate((s) => document.querySelector(s).scrollIntoView(), sel)
const bottom = async (p) => p.evaluate(() => scrollTo(0, document.body.scrollHeight))
const DESK = { viewport: { width: 1440, height: 900 }, colorScheme: 'light' }
const DARK = { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }
const SHORT = { viewport: { width: 1261, height: 657 }, colorScheme: 'light' }
const PHONE = { viewport: { width: 375, height: 812 }, colorScheme: 'light', deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const REDUCED = { viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' }
const hero = ['hero', async () => {}]

// / (overview)
// plan 41: the overview has no hero panels; Where it fits follows the film; the Modules menu open, on light and on dark
const menuOpen = ['menu', async (p) => p.click('.nav__mods > summary')]
const home = [
  hero,
  // plan 32: the reel at rest, filled under the pointer, and spread into the playing film
  ['reel', at('#film')],
  ['reel-hover', async (p) => p.hover('[data-reel-play]')],
  ['reel-open', async (p) => (await p.click('[data-reel-play]'), p.waitForTimeout(2200))],
  ['fits', at('#fits')],
  ['modules', at('#modules')],
  ['menu-dark', async (p) => p.click('.nav__mods > summary')],
  ['build', async (p) => (await p.click('body', { position: { x: 4, y: 400 } }), at('#build')(p))],
  ['faq', at('#faq')],
  ['footer', bottom],
]
await run('home-light', '/', DESK, home)
await run('home-dark', '/', DARK, [...home.slice(0, 2), menuOpen])
await run('home-short', '/', SHORT, [hero, menuOpen])
await run('home-reduced', '/', REDUCED, [
  ['reel', at('#film')],
  ['reel-open', async (p) => (await p.click('[data-reel-play]'), p.waitForTimeout(1200))],
])
await run('home-tablet', '/', { viewport: { width: 834, height: 1194 }, colorScheme: 'light' }, [hero, menuOpen, ['reel', at('#film')]])
await run('home-nojs', '/', { ...DESK, javaScriptEnabled: false }, [['reel', at('#film')]])
// the reel without WebGL: the still, and the film in a plain player in the same place
{
  const nogl = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] })
  const p = await nogl.newPage(DESK)
  p.on('pageerror', (e) => errs.push('home-nogl: ' + e.message))
  await p.goto(BASE + '/#film')
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `${out}/home-nogl-reel.png` })
  await p.click('[data-reel-play]')
  await p.waitForTimeout(2000)
  await p.screenshot({ path: `${out}/home-nogl-open.png` })
  console.log('home-nogl', await p.evaluate(() => document.querySelector('.reel').className))
  await nogl.close()
}
await run('home-phone', '/', PHONE, [
  hero,
  ['reel', at('#film')],
  ['fits', at('#fits')],
  ['modules', at('#modules')],
  ['menu', async (p) => p.click('.nav__menu > summary')],
])
// /goten/ (the accepted page, moved): the same frames as before the move
const deck3 = [hero, ['show', at('[data-scene]')], ['deck0', deckAt(0)], ['deck50', deckAt(0.5)], ['deck100', deckAt(1)], ['footer', bottom]]
await run('goten-light', '/goten/', DESK, deck3)
await run('goten-dark', '/goten/', DARK, deck3.slice(0, 3))
await run('goten-phone', '/goten/', PHONE, [hero, ['steps', at('#step-1')]])
// /trunks/
const trunksSteps = [
  hero,
  ['show', at('[data-scene]')],
  ['problem', at('#problem')],
  ['deck0', deckAt(0)],
  ['deck33', deckAt(0.33)],
  ['deck66', deckAt(0.66)],
  ['deck100', deckAt(1)],
  ['trust', at('#trust')],
  ['cases', at('#cases')],
  ['bank', at('#case-bank')],
  ['security', at('#security')],
  ['setup', at('#setup')],
  ['faq', at('#faq')],
  ['footer', bottom],
]
await run('trunks-light', '/trunks/', DESK, trunksSteps)
await run('trunks-dark', '/trunks/', DARK, [hero, ['show', at('[data-scene]')], ['deck33', deckAt(0.33)], ['trust', at('#trust')], ['cases', at('#cases')]])
await run('trunks-short', '/trunks/', SHORT, [hero, ['deck0', deckAt(0)], ['deck100', deckAt(1)]])
await run('trunks-phone', '/trunks/', PHONE, [
  hero,
  ['scene', at('[data-scene]')],
  ['steps', at('#step-1')],
  ['cases', at('#case-bank')],
  ['menu', async (p) => p.click('.nav__menu > summary')],
])
await run('trunks-reduced', '/trunks/', REDUCED, [['deck', at('#step-1')]])
await run('trunks-faqlink', '/trunks/#ifaq-kyc', DESK, [['open', async () => {}]])
// /trunks/demo/ (Trunks's own package, under the site's headers)
await run('demo-light', '/trunks/demo/#case=E0225', DESK, [['case', async () => {}]])
await run('demo-dark', '/trunks/demo/', DARK, [['list', async () => {}]])
await run('demo-phone', '/trunks/demo/', PHONE, [['list', async () => {}]])
// an old link to Goten's FAQ lands on /goten/
await run('oldlink', '/#faq-import', DESK, [['lands', async () => {}]])

// the blog (plan 22)
for (const [name, path] of [
  ['goten', '/blog/from-bank-statement-to-exit/'],
  ['trunks', '/blog/every-investor-email/'],
  ['bulma', '/blog/from-deal-to-payment/'],
  ['bulma-close', '/blog/close-your-deal/'],
]) {
  const steps = [hero, ['film', at('.article__media')], ['figure', at('figure:nth-of-type(2)')], ['footer', bottom]]
  await run(`blog-${name}-light`, path, DESK, steps)
  await run(`blog-${name}-dark`, path, DARK, steps.slice(0, 3))
  await run(`blog-${name}-phone`, path, PHONE, steps)
}
await run('blog-list', '/blog/', DESK, [hero])
await run('blog-list-phone', '/blog/', PHONE, [hero])

// the docs (plan 30): the index, a page with tables, the CSV reference (wide tables), a build page and two Trunks pages; on phones also the page menu open
const DOCS = [
  ['docs-index', '/docs/'],
  ['docs-reconciliation', '/docs/goten/use/reconciliation/'],
  ['docs-csv', '/docs/goten/build/csv-reference/'],
  ['docs-verification', '/docs/goten/build/verification/'],
  ['docs-trunks-risk', '/docs/trunks/use/risk-and-verification/'],
  ['docs-trunks-config', '/docs/trunks/build/configuration/'],
]
for (const [name, path] of DOCS) {
  await run(`${name}-light`, path, DESK, [hero, ['footer', bottom]])
  await run(`${name}-dark`, path, DARK, [hero])
  await run(
    `${name}-phone`,
    path,
    PHONE,
    name === 'docs-index' ? [hero] : [hero, ['menu', async (p) => p.click('.docs__menu > summary')], ['section', at('.docs__body h2')]],
  )
}

// plan 49: the release notes pages with three columns (1278), two (1024) and one (phone)
for (const m of ['bulma', 'goten', 'trunks']) {
  const path = `/docs/${m}/release-notes/`
  const mid = ['mid', async (p) => p.evaluate(() => scrollTo({ top: 5000, behavior: 'instant' }))]
  await run(`docs-${m}-notes-1278`, path, { viewport: { width: 1278, height: 728 }, colorScheme: 'dark' }, [hero, mid])
  await run(`docs-${m}-notes-1024`, path, { viewport: { width: 1024, height: 768 }, colorScheme: 'light' }, [hero, mid])
  await run(`docs-${m}-notes-phone`, path, PHONE, [hero])
}

// module pages: once the global nav has scrolled away the page nav shows, and each of its links lands the section's
// heading below it (plan 14 R10)
for (const [path, vp] of [
  ['/trunks/', DESK],
  ['/goten/', DESK],
  ['/bulma/', DESK],
  ['/trunks/', PHONE],
  ['/bulma/', PHONE],
]) {
  const p = await b.newPage(vp)
  await p.goto(BASE + path)
  await p.waitForTimeout(800)
  await p.evaluate(() => scrollTo(0, 400))
  await p.waitForTimeout(500)
  if (!(await p.$eval('[data-subnav]', (n) => n.classList.contains('is-on')))) errs.push(`${path}: the page nav did not show after scrolling`)
  for (const id of await p.$$eval('[data-subnav] [data-nav-links] a[href^="#"]', (as) => as.map((a) => a.getAttribute('href').slice(1)))) {
    await p.click(`[data-subnav] [data-nav-links] a[href="#${id}"]`)
    await p.waitForTimeout(1500)
    const m = await p.evaluate((id) => {
      const s = document.getElementById(id)
      const h = s.querySelector('h2:not(.sr-only), .card, h3') ?? s
      const bar = document.querySelector('[data-subnav]').getBoundingClientRect().bottom
      return { top: Math.round(h.getBoundingClientRect().top), bar: Math.round(bar) }
    }, id)
    console.log('lands', path, vp.viewport.width, id, JSON.stringify(m))
    if (m.top < m.bar + 8 || m.top > m.bar + 120) errs.push(`${path} at ${vp.viewport.width}px: #${id} lands at ${m.top}px, sub-nav ends at ${m.bar}px`)
  }
  await p.close()
}

// page width at phone sizes, and the nav never wraps from 761 to 1200 px
const p = await b.newPage()
for (const path of [
  '/',
  '/goten/',
  '/trunks/',
  '/bulma/',
  '/trunks/demo/',
  '/bulma/demo/',
  '/demos/',
  '/demos/bulma/',
  '/policy/',
  '/docs/',
  '/docs/goten/build/csv-reference/',
]) {
  for (const w of [320, 375, 390, 768]) {
    await p.setViewportSize({ width: w, height: 800 })
    await p.goto(BASE + path)
    await p.waitForTimeout(300)
    const docW = await p.evaluate(() => document.documentElement.scrollWidth)
    if (docW > w) errs.push(`${path} at ${w}px: page is ${docW}px wide`)
  }
  if (path.endsWith('/demo/')) continue
  const wrapped = []
  for (let w = 761; w <= 1200; w++) {
    await p.setViewportSize({ width: w, height: 800 })
    const bad = await p.evaluate(() => {
      const nav = document.querySelector('[data-nav]')
      const parts = [...nav.children].filter((e) => getComputedStyle(e).display !== 'none')
      const tall = parts.some((e) => e.getBoundingClientRect().height > 48)
      const r = parts.map((e) => e.getBoundingClientRect())
      const overlap = r.some((a, i) => i && a.left < r[i - 1].right - 0.5)
      return tall || overlap || nav.scrollWidth > nav.clientWidth + 1
    })
    if (bad) wrapped.push(w)
  }
  if (wrapped.length) errs.push(`${path}: nav wraps or overlaps at ${wrapped[0]}–${wrapped.at(-1)}px (${wrapped.length} widths)`)
}
console.log('errors', JSON.stringify(errs))
await b.close()
