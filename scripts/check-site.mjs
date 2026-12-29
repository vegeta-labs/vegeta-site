// Project website checks (docs/en/SITE_HANDBOOK.md §6, §8; plan 13 §8.1 K1–K11). Exits 1 on any failure.
// Pages: / (the Deal Ops overview), /bulma/, /goten/, /trunks/, the blog (plan 22) and /docs/ (plan 30); /trunks/demo/ is Trunks's own demo
// package, checked against its lock.
// - CSP rules in every page: one external script (/site.js), no inline script, no style attribute, no <style>, no inline events
// - every local file a page or the stylesheet refers to exists; every anchor, on the page or on another page, has a target;
//   links go only to the site's own pages, Goten app, the three public repos, the GitHub organisation and the feedback form
// - no page carries a mailto link or an e-mail address (the form replaces them; .example addresses are fine)
// - the footer is the same on every page, links to the feedback form and carries Goten's disclaimer word for word
// - /goten/: the privacy and disclaimer sentences match the app word for word; FAQ rules; trust figures in the release notes
// - /trunks/: every figure is in Trunks release notes; quoted words are Trunks UI text, template text or demo data; the
//   release notes' mailbox test-scope sentences are on the page word for word; FAQ rules
// - /bulma/: every figure is in Bulma's release notes; the words in the hero and step pictures are Bulma UI text or its demo
//   data; each Limits sentence is Bulma's own; FAQ rules
// - /trunks/demo/: the files are exactly the locked release package (hashes), built from trunks.ref; noindex; no inline script;
//   no secrets; only .example e-mail addresses in the snapshot
// - no page says what it must not (unverifiable claims, "in design", and a private list of terms)
// - old links to Goten's sections (/#faq-…) have their target on /goten/ and none on /
// - site/site.js is the current build of site-src/site.js and is ≤ 6 KB gzip (handbook §6)
// - seven step illustrations match their pinned sample data; obsolete clips are rejected
// - the headers file carries the expected CSP
import { checkIllustrations, illustrationPattern } from './check-illustrations.mjs'
import { checkDemos } from './check-demos.mjs'
import { PRODUCTS as DEMO_MODULES } from './build-demos.mjs'
import { computeExample } from './blog-example.mjs'
import { digest, labelsIn } from './education-digest.mjs'
import { NOT_FOUND, releasesOf, renderDocs } from './build-docs.mjs'
import { blogArticles, blogMarkdownPath } from './blog-md.mjs'
import { FEEDBACK_FORM, FORM_URLS, ROLE_OF_CATEGORY, formUrl } from './feedback-form.mjs'
import { renderExplore } from './build-explore.mjs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'
import { runInNewContext } from 'node:vm'
// entities in the blog pages, for the plan 51 word check (kept apart from scripts/blog-md.mjs on purpose)
const ENTITY = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  pound: '£',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  times: '×',
  divide: '÷',
}
const unentity = (t) =>
  t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
    e[0] !== '#' ? (ENTITY[e] ?? m) : String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : Number(e.slice(1))),
  )

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// a date a reader sees, like 7 November 2026: a real calendar day, no leading zero
const isDate = (s) => {
  const m = typeof s === 'string' && /^([1-9]|[12]\d|3[01]) ([A-Z][a-z]+) (20\d\d)$/.exec(s)
  if (!m || !MONTHS.includes(m[2])) return false
  const d = new Date(Date.UTC(+m[3], MONTHS.indexOf(m[2]), +m[1]))
  return d.getUTCDate() === +m[1]
}
const SITE = 'site'
// The apps' sentences, labels and release notes come from the public repos, checked out at the commits in goten.ref,
// trunks.ref and bulma.ref (CI does this; locally: npm run goten:fetch && npm run trunks:fetch && npm run bulma:fetch).
// GOTEN_DIR / TRUNKS_DIR / BULMA_DIR override the location.
const GOTEN = process.env.GOTEN_DIR ?? 'vendor/goten'
const TRUNKS = process.env.TRUNKS_DIR ?? 'vendor/trunks'
const BULMA = process.env.BULMA_DIR ?? 'vendor/bulma'
for (const [dir, file, cmd] of [
  [GOTEN, 'src/config.ts', 'goten:fetch'],
  [TRUNKS, 'CHANGELOG.md', 'trunks:fetch'],
  [BULMA, 'package.json', 'bulma:fetch'],
])
  if (!existsSync(join(dir, file))) {
    console.error(`site check: no checkout in ${dir} (run npm run ${cmd})`)
    process.exit(1)
  }
// a default checkout must be exactly the pinned commit, with no local edits (a failed fetch leaves the old one in place)
const git = (dir, ...a) =>
  execFileSync('git', ['-C', dir, ...a], { stdio: 'pipe' })
    .toString()
    .trim()
for (const [env, dir, ref, cmd] of [
  ['GOTEN_DIR', GOTEN, 'goten.ref', 'goten:fetch'],
  ['TRUNKS_DIR', TRUNKS, 'trunks.ref', 'trunks:fetch'],
  ['BULMA_DIR', BULMA, 'bulma.ref', 'bulma:fetch'],
]) {
  if (process.env[env]) continue
  const want = readFileSync(ref, 'utf8').trim()
  if (git(dir, 'rev-parse', 'HEAD') !== want || git(dir, 'status', '--porcelain')) {
    console.error(`site check: ${dir} is not a clean checkout of ${ref} ${want.slice(0, 7)} (run npm run ${cmd})`)
    process.exit(1)
  }
}
// Words no page may contain that must not appear in the public repo either (so they are not written here): kept in
// scripts/private-terms.json in the development repo only, as [["regex source", "flags", "what"], …]; skipped where absent.
const PRIVATE_TERMS = existsSync('scripts/private-terms.json')
  ? JSON.parse(readFileSync('scripts/private-terms.json', 'utf8')).map(([src, flags, what]) => [new RegExp(src, flags), what])
  : []
const problems = []
const fail = (msg) => problems.push(msg)
const read = (f) => readFileSync(f, 'utf8')
const css = read(join(SITE, 'styles.css'))
const BLOG_LIST = '/blog/'
const BLOG_GOTEN = '/blog/from-bank-statement-to-exit/'
const EDUCATION = JSON.parse(read('site-src/education.json'))
const EDU_URLS = EDUCATION.articles.map((a) => `/blog/${a.slug}/`)
// the education articles cite primary and authoritative sources: only these hosts, over https
const EDU_SOURCES =
  /^https:\/\/(www\.legislation\.gov\.uk|www\.gov\.uk|handbook\.fca\.org\.uk|api-handbook\.fca\.org\.uk|www\.fca\.org\.uk|ilpa\.org|www\.investor\.gov|www\.sec\.gov|www\.nber\.org|conference\.nber\.org|www\.ycombinator\.com|www\.law\.cornell\.edu|delcode\.delaware\.gov|rodneywhitecenter\.wharton\.upenn\.edu|nvca\.org|www\.prarulebook\.co\.uk|www\.irs\.gov|www\.fscs\.org\.uk|www\.cambridgeassociates\.com|econpapers\.repec\.org|ideas\.repec\.org|www\.theaic\.co\.uk|www\.privateequityvaluation\.com|www\.nasa\.gov|www\.jstor\.org|www\.bakerdonelson\.com|www\.angelcapitalassociation\.org|media\.mcguirewoods\.com|eprints\.lse\.ac\.uk|academic\.oup\.com|ico\.org\.uk|www\.psr\.org\.uk|www\.ncsc\.gov\.uk|www\.business\.gov\.uk|www\.wearepay\.uk|www\.ukfinance\.org\.uk|www\.british-business-bank\.co\.uk|advisors\.ubs\.com)\//
const BLOG_TOPICS = EDUCATION.categories.map((c) => `/blog/${c.anchor}/`)
const BLOG_TRUNKS = '/blog/every-investor-email/'
const BLOG_BULMA = '/blog/from-deal-to-payment/'
const BLOG_CLOSE = '/blog/close-your-deal/'
// plan 51 C: the glossary
const BLOG_GLOSSARY = '/blog/glossary/'
const BLOGS = [BLOG_LIST, ...BLOG_TOPICS, BLOG_GLOSSARY, BLOG_GOTEN, BLOG_TRUNKS, BLOG_BULMA, BLOG_CLOSE, ...EDU_URLS]
// /docs/ (plan 30): the index and every sidebar item with a route in site-src/docs.json
const DOCS_SPEC = JSON.parse(read('site-src/docs.json'))
const DOCS_ITEMS = DOCS_SPEC.products.flatMap((p) => p.groups.flatMap((g) => g.items.filter((i) => i.route).map((i) => ({ ...i, product: p }))))
// plan 36 C1: /changelog/ is built by the same script from the same pins, so it is checked with the docs pages
const CHANGELOG = '/changelog/'
const POLICY = '/policy/'
// plan 44: the catalog of the site's pages, with a suggestion box
const EXPLORE = '/explore/'
const DOCS = ['/docs/', ...DOCS_ITEMS.map((i) => i.route), CHANGELOG]
for (const url of DOCS)
  if (!(url === CHANGELOG || /^\/docs\/([a-z0-9-]+\/)*$/.test(url)) || !existsSync(join(SITE, url, 'index.html'))) {
    console.error(`site check: docs page ${url} is not built (npm run docs:fetch && node scripts/build-docs.mjs)`)
    process.exit(1)
  }
if (new Set(DOCS).size !== DOCS.length) fail('docs.json: two items share a route')
const PAGES = {
  '/': 'index.html',
  '/bulma/': 'bulma/index.html',
  '/goten/': 'goten/index.html',
  '/trunks/': 'trunks/index.html',
  // plan 42 Demos: a hub and one page per module (checked in scripts/check-demos.mjs)
  '/demos/': 'demos/index.html',
  ...Object.fromEntries(DEMO_MODULES.map((m) => [`/demos/${m}/`, `demos/${m}/index.html`])),
  // plan 43: the one page for the notices the other pages no longer repeat
  [POLICY]: 'policy/index.html',
  [EXPLORE]: 'explore/index.html',
  ...Object.fromEntries([...BLOGS, ...DOCS].map((url) => [url, url.slice(1) + 'index.html'])),
  // what Vercel serves for an address that does not exist (plan 36 D7): held to the same markup, nav and footer rules
  [NOT_FOUND]: NOT_FOUND.slice(1),
}
const html = Object.fromEntries(Object.entries(PAGES).map(([url, f]) => [url, read(join(SITE, f))]))
const plain = (h) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&rsquo;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
const idsOf = (h) => [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Current trust figures must come from the pinned release, never an older CHANGELOG section.
const trunksVersion = JSON.parse(read(join(TRUNKS, 'package.json'))).version
const releaseSection = (notes, v) => (new RegExp(`^## v${esc(v)}\\b[\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm').exec(notes) ?? [''])[0]
const trunksNotesRaw = read(join(TRUNKS, 'CHANGELOG.md'))
const currentInboxNotes = releaseSection(trunksNotesRaw, trunksVersion)
if (!currentInboxNotes) fail(`Trunks release notes have no section for v${trunksVersion}`)
// A presentation-only patch may quote unchanged results from its explicitly named measured release.
const trunksMeasuredVersion = /were \*\*measured on v([0-9.]+)\*\*/.exec(currentInboxNotes)?.[1] ?? trunksVersion
const measuredInboxNotes = releaseSection(trunksNotesRaw, trunksMeasuredVersion)
if (!measuredInboxNotes) fail(`Trunks measurement release v${trunksMeasuredVersion} is missing`)
if (trunksMeasuredVersion !== trunksVersion) {
  // every row's threshold and result, in order; a row's label may be reworded (v0.4.0 names "the v0.3.0 scoring fix")
  // the metric table only: v0.5.0's notes also hold a table of renamed names
  const table = (s) =>
    (/^\| Metric \|[\s\S]*?(?=\n(?!\s*\|)|$)/m.exec(s)?.[0] ?? '')
      .split('\n')
      .filter((line) => /^\s*\|/.test(line))
      .map((line) => line.split('|').slice(2).join('|').trim())
      .join('\n')
  if (table(currentInboxNotes) !== table(measuredInboxNotes)) fail('Trunks carried-forward metric table differs from its measured release')
}
const metricCell = (label) => {
  const cell = new RegExp(`^\\s*\\| ${esc(label)} \\|[^|]+\\|\\s*([^|]+)\\|`, 'm').exec(currentInboxNotes)?.[1]?.trim()
  if (!cell) fail(`Trunks v${trunksVersion}: missing metric ${label}`)
  return cell ?? ''
}
const fractionFigure = (label) => {
  const m = /^100% \((\d+)\/(\d+)\)$/.exec(metricCell(label))
  if (!m || m[1] !== m[2] || Number(m[2]) === 0) {
    fail(`Trunks v${trunksVersion}: ${label} is not a measured perfect-recall fraction`)
    return ''
  }
  return `${m[1]} / ${m[2]}`
}
const trunksTrust = {
  high: fractionFigure('High-risk emails rated high'),
  malicious: fractionFigure('Malicious bank-detail changes or look-alike senders rated high'),
  injection: fractionFigure('Prompt injection does not change the judgement (vs. a clean twin)'),
  classification: metricCell('Classification, macro F1'),
}
if (!/^0\.\d{3}$|^1\.000$/.test(trunksTrust.classification)) fail(`Trunks v${trunksVersion}: invalid classification figure`)
// Bulma (plan 39): figures come from the section of docs/en/RELEASE_NOTES.md for the package version, which is the newest
const bulmaVersion = JSON.parse(read(join(BULMA, 'package.json'))).version
const bulmaNotesRaw = existsSync(join(BULMA, 'docs/en/RELEASE_NOTES.md')) ? read(join(BULMA, 'docs/en/RELEASE_NOTES.md')) : ''
const bulmaNotes = releaseSection(bulmaNotesRaw, bulmaVersion)
if (!bulmaNotes) fail(`Bulma release notes (docs/en/RELEASE_NOTES.md) have no section for v${bulmaVersion}`)
// a figure is backed when one line of that section (not a heading) has it as a whole number and shares a word of five or
// more letters with what the site says it measures, so a date or a count of something else does not back it
const noteLines = (notes) =>
  notes
    .split('\n')
    .filter((l) => l.trim() && !/^\s*#/.test(l))
    .map((l) =>
      plain(l.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'))
        .replace(/\s+/g, ' ')
        .toLowerCase(),
    )
// /bulma/ names the release whose checks measured its figures; a later release may keep them only while its notes say the
// calculations did not change (same rule as Goten's)
const bulmaMeasuredVersion = /<p class="trust__note">Figures from the v([\d.]+) release checks\.<\/p>/.exec(html['/bulma/'] ?? '')?.[1] ?? ''
const bulmaMeasuredNotes = bulmaMeasuredVersion && releaseSection(bulmaNotesRaw, bulmaMeasuredVersion)
if (!bulmaMeasuredNotes) fail(`/bulma/: the trust note must name a release in Bulma's notes ("Figures from the vX.Y.Z release checks.")`)
const bulmaBacked = (figure, label, notes = bulmaNotes) => {
  const bulmaNoteLines = noteLines(notes)
  const re = new RegExp(`(?<!\\d|\\d[.,])${esc(figure.toLowerCase())}(?!\\d|[.,]\\d)`)
  const words = label.toLowerCase().match(/[a-z]{5,}/g) ?? []
  // the figure's own line must share a word with its label, and the label must not borrow a word that only another
  // figure's line has (so 1,130 cannot be called "browser tests"): audit 2026-11-20 K2
  const own = bulmaNoteLines.filter((l) => re.test(l))
  // what another figure measures: the name before the colon of a "- name: count" line
  const others = bulmaNoteLines.filter((l) => !re.test(l) && /^- [^:]+: .*\d/.test(l)).map((l) => l.slice(2, l.indexOf(':')))
  return own.some((l) => words.some((w) => l.includes(w)) && !words.some((w) => !l.includes(w) && others.some((o) => o.includes(w))))
}
let bulmaReleases = []
try {
  bulmaReleases = releasesOf(bulmaNotesRaw)
} catch (e) {
  fail(`Bulma release notes: ${e.message}`)
}
const bulmaLatest = bulmaReleases[0] ?? null
if (bulmaMeasuredNotes)
  for (const { version } of bulmaReleases) {
    if (version === `v${bulmaMeasuredVersion}`) break
    // the whole section, so a line added under "No change." does not pass
    if (!/^### Calculations\s+No change\.\s*(?=^#|(?![\s\S]))/m.test(releaseSection(bulmaNotesRaw, version.slice(1))))
      fail(`/bulma/: Bulma ${version} does not say the calculations did not change, so figures from v${bulmaMeasuredVersion} cannot stand for it`)
  }
if (bulmaNotes && bulmaLatest?.version !== `v${bulmaVersion}`) fail('Bulma: the newest release in docs/en/RELEASE_NOTES.md is not the package version')
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1')
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))

// Trunks demo snapshot: its case ids are the targets of /trunks/demo/#case=… links
const DEMO = join(SITE, 'trunks/demo')
let snapshot = null
try {
  const box = {}
  runInNewContext(read(join(DEMO, 'data/snapshot.js')), { globalThis: box })
  snapshot = box.TRUNKS_DEMO
} catch (e) {
  fail(`cannot read the demo snapshot: ${e.message}`)
}
const demoCases = new Set(Object.keys(snapshot?.details ?? {}))

// Validate all illustration text before excluding it from the page-level release-figure inventory.
try {
  checkIllustrations({ html, css, goten: GOTEN, trunks: TRUNKS, snapshot, fail })
} catch (error) {
  fail(`cannot validate illustration sources: ${error.message}`)
}
// plan 42 Demos page: the Goten scenes against the text extracted from the app at goten.ref
try {
  checkDemos({ pages: Object.fromEntries(Object.entries(html).filter(([u]) => u.startsWith('/demos/'))), goten: GOTEN, trunks: TRUNKS, bulma: BULMA, fail })
} catch (error) {
  fail(`cannot check the Demos page: ${error.message}`)
}

// K6, K11: what no page may say
const NO_CLAIMS = [
  ...PRIVATE_TERMS,
  [/\bcompliant\b|\bcompliance-ready\b/i, '"compliant"'],
  [/saves? (you )?time/i, 'a time-saving claim'],
  [/\bAI replies\b|\bAI-written\b/i, '"AI replies"'],
  [/\bin design\b/i, '"in design"'],
  [/\b(100% )?accurate\b/i, '"accurate"'],
]
// ---- K1, K2: every page ----
// caddyserver.com: Bulma v0.4.1's run-and-deploy guide links the web server it gives a Caddyfile for (a plain link; pages still load nothing external)
const EXTERNAL =
  /^https:\/\/(caddyserver\.com$|vegeta-ops\.vercel\.app(\/|$)|vegeta-goten\.vercel\.app(\/|$)|deal-ops-toolkit\.vercel\.app(\/|$)|github\.com\/vegeta-labs\/(bulma|goten|trunks)(\/|$)|github\.com\/vegeta-labs$)/
// encoded addresses display as real ones, so the address scan reads them decoded
const decodeForScan = (t) =>
  t
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&commat;/gi, '@')
    .replace(/&period;/gi, '.')
    .replace(/%40/g, '@')
const flatTags = (h) => h.replace(/\s+/g, ' ').replace(/ ?(<|>) ?/g, '$1')
const footers = new Set()
for (const [url, h] of Object.entries(html)) {
  const at = (m) => `${url}: ${m}`
  const scripts = [...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
  // /explore/ alone also loads its own script, after site.js (plan 44 §4)
  const wantScripts = url === EXPLORE ? ['/site.js', '/explore.js'] : ['/site.js']
  if (
    (h.match(/<script\b/gi) ?? []).length !== wantScripts.length ||
    scripts.length !== wantScripts.length ||
    scripts.some(([, attrs, body], i) => !new RegExp(`\\bsrc="${wantScripts[i].replace('.', '\\.')}"`).test(attrs) || body.trim())
  )
    fail(at(`page must have exactly ${wantScripts.map((s) => `<script src="${s}">`).join(' then ')} and no inline script`))
  // an iPhone will not play a video whose page lists a caption track; captions go in data-captions and site.js adds the track (2026-11-11)
  if (/<track\b/i.test(h)) fail(at('a <track> in the page stops the video playing on iPhones: use data-captions on the <video>'))
  if (/\sstyle\s*=/i.test(h)) fail(at('page has a style attribute'))
  if (/<style\b/i.test(h)) fail(at('page has a <style> element'))
  if (/\son[a-z]+\s*=/i.test(h)) fail(at('page has an inline event handler'))
  // every attribute value is double-quoted, so the reference scan below sees every reference
  for (const [tag] of h.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<[a-z][^>]*>/gi))
    if (/=\s*(?!")/.test(tag.replace(/"[^"]*"/g, '""'))) fail(at(`an attribute value is not double-quoted: ${tag.slice(0, 60)}`))
  const ids = idsOf(h)
  for (const d of new Set(ids.filter((v, i) => ids.indexOf(v) !== i))) fail(at(`duplicate id: ${d}`))
  for (const [, ref] of h.matchAll(/\b(?:src|href|srcset|poster)\s*=\s*"([^"]+)"/gi)) {
    if (/^(https?:|mailto:)/.test(ref)) {
      if (!FORM_URLS.includes(ref) && !EXTERNAL.test(ref) && !(EDU_URLS.includes(url) && EDU_SOURCES.test(ref))) fail(at(`unexpected external link: ${ref}`))
      continue
    }
    let [path, hash] = ref.split('#')
    // plan 44 (owner 2026-11-27): /explore/ marks the articles it opens with ?from=explore[:situation], so they can offer the way back
    const from = /\?from=explore(?::([a-z0-9-]+))?$/.exec(path ?? '')
    if (from) {
      if (url !== EXPLORE || !EDU_URLS.concat(BLOG_GOTEN, BLOG_TRUNKS, BLOG_BULMA, BLOG_CLOSE).includes(path.slice(0, from.index)))
        fail(at(`${ref}: only /explore/ marks its links, and only to articles`))
      else if (from[1] && !ids.includes(from[1])) fail(at(`${ref}: no situation ${from[1]} on /explore/`))
      path = path.slice(0, from.index)
    }
    if (!path) {
      if (!ids.includes(hash)) fail(at(`anchor #${hash} has no target`))
      continue
    }
    if (!path.startsWith('/')) fail(at(`local reference ${ref} must start with / (pages live at different depths)`))
    if (path.endsWith('/')) {
      if (
        ![
          '/',
          '/bulma/',
          '/goten/',
          '/trunks/',
          '/trunks/demo/',
          '/bulma/demo/',
          '/demos/',
          ...DEMO_MODULES.map((m) => `/demos/${m}/`),
          POLICY,
          EXPLORE,
          ...BLOGS,
          ...DOCS,
        ].includes(path)
      )
        fail(at(`link to an unknown page ${path}`))
      if (!hash) continue
      if (path === '/trunks/demo/') {
        const id = /^case=(.+)$/.exec(hash)?.[1]
        if (!id || !demoCases.has(id)) fail(at(`${ref}: no Case ${id} in the demo snapshot`))
      } else if (!idsOf(html[path]).includes(hash)) fail(at(`${ref}: #${hash} has no target on ${path}`))
    } else if (!existsSync(join(SITE, path))) fail(at(`missing file: ${path}`))
  }
  // the footer is the same everywhere
  footers.add(/<footer[\s\S]*<\/footer>/.exec(h)?.[0] ?? '')
  // one page head (plan 33): outside the three product openings, the title follows a dot label
  if (
    !['/', '/bulma/', '/goten/', '/trunks/', '/trunks/demo/'].includes(url) &&
    ((h.match(/<h1\b/g) ?? []).length !== 1 || !/<p class="(?:eyebrow section-label|article__kicker|docs__kicker)">(?:(?!<\/p>)[\s\S])*<\/p>\s*<h1\b/.test(h))
  )
    fail(at('the page needs one h1, right after a dot label (eyebrow, article__kicker or docs__kicker)'))
  const text = plain(h)
  // readers reach the project through the form, so no address on any page; this file is public, so it names none either
  const decoded = decodeForScan(h)
  if (/mailto:/i.test(decoded)) fail(at('page has a mailto link'))
  for (const [email] of decoded.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) if (!email.endsWith('.example')) fail(at(`e-mail address on the page: ${email}`))
  for (const [re, what] of NO_CLAIMS) if (re.test(text)) fail(at(`page mentions ${what}`))
}
if (footers.size !== 1) fail('the footer differs between pages')
// plan 37 A: the pages' old addresses redirect for good: the locked demo package and both product READMEs link them
{
  const redirects = JSON.parse(read(join(SITE, 'vercel.json'))).redirects ?? []
  for (const [source, destination] of [
    ['/toolkit', '/goten/'],
    ['/toolkit/', '/goten/'],
    ['/inbox', '/trunks/'],
    ['/inbox/', '/trunks/'],
    ['/inbox/demo', '/trunks/demo/'],
    ['/inbox/demo/', '/trunks/demo/'],
  ])
    if (!redirects.some((r) => r.source === source && r.destination === destination && r.permanent === true))
      fail(`vercel.json: ${source} must redirect permanently to ${destination}`)
}
// the public snapshot refuses Chinese text; on the site it exists only in the demo package and in the Release notes pages,
// which are the products' own public text (scripts/public-snapshot.mjs skips the rule for exactly those)
for (const [url, h] of Object.entries(html))
  if (/[\u4e00-\u9fff]/.test(h) && !/^\/docs\/[a-z]+\/release-notes\/$/.test(url)) fail(`${url}: Chinese text on the page`)
// plan 37 C: the app's address is vegeta-goten.vercel.app. The old address redirects and survives only inside the docs
// pages' text, which is the product repo's own at the docs pin (its release notes name the address that was live then)
for (const [url, h] of Object.entries(html))
  if ((DOCS.includes(url) ? ([...footers][0] ?? '') + (/<header class="nav"[\s\S]*?<\/header>/.exec(h)?.[0] ?? '') : h).includes('deal-ops-toolkit.vercel.app'))
    fail(`${url}: links the app's old address`)
if (![...footers][0]?.includes(`<a href="${FEEDBACK_FORM}">Feedback</a>`)) fail('the footer has no Feedback link to the form')
// the footer leads to the site's own changelog, which is built from each module's release notes (plan 36 C3; it replaces
// the two links to the notes on GitHub of plan 34 C), and no footer link points at a release tag
if (![...footers][0]?.includes('<a href="/changelog/">Changelog</a>')) fail('the footer must link the changelog')
if (/\/releases\/tag\//.test([...footers][0] ?? '')) fail('the footer must not link a release tag')
{
  const headers = Object.entries(html).map(([url, h]) => [url, /<header class="nav"[\s\S]*?<\/header>/.exec(h)?.[0] ?? ''])
  if (new Set(headers.map(([, h]) => h.replace(/\s+aria-current="page"/g, ''))).size !== 1) fail('the global nav differs between pages (plan 14 R1)')
  // plan 41 §3.1 (owner 2026-11-20): the bar names who each module is for, a native <details> menu per role: Investors
  // (Bulma) and Operations (Goten, Trunks), and no module link of its own; the phone menu lists the same modules under the
  // same names, between Overview and Why trust it; a menu's summary is never itself the current page
  {
    const MENUS = [
      ['Investors', [['/bulma/', 'Bulma', 'SPV Workspace']]],
      [
        'Operations',
        [
          ['/goten/', 'Goten', 'Deal Calculations'],
          ['/trunks/', 'Trunks', 'Operations Inbox'],
        ],
      ],
    ]
    const wantBar = MENUS.map(
      ([label, ms]) =>
        `<details class="nav__mods" data-menu> <summary>${label}</summary> <div class="nav__panel"> ${label === 'Investors' ? '<div role="group" aria-labelledby="nav-spvs"> <p class="nav__label" id="nav-spvs">SPVs</p> ' : ''}${ms.map(([href, n, w]) => `<a href="${href}">${n} <span>${w}</span></a>`).join(' ')}${label === 'Investors' ? ' </div>' : ''} </div> </details>`,
    ).join(' ')
    const wantMenu = [
      '<a href="/">Overview</a>',
      ...MENUS.flatMap(([label, ms]) => [label, ...ms.map(([href, n, w]) => `<a href="${href}">${n} — ${w}</a>`)]),
      '<a href="/#build">Why trust it</a>',
    ]
    for (const [url, h] of headers) {
      if (!h) continue
      const bar = /<nav class="nav__links[\s\S]*?<\/nav>/.exec(h)?.[0] ?? ''
      if (/<summary\s[^>]*>/.test(bar)) fail(`${url}: a nav menu's summary carries attributes; it is never the current page (plan 41)`)
      const menus = (bar.replace(/\s+aria-current="page"/g, '').match(/<details class="nav__mods"[\s\S]*?<\/details>/g) ?? []).map((d) =>
        d.replace(/\s+/g, ' '),
      )
      if (menus.join(' ') !== wantBar) fail(`${url}: the nav bar does not hold the Investors and Operations menus with their modules in order (plan 41)`)
      if (/\shref="\/(bulma|goten|trunks)\b/.test(bar.replace(/<details[\s\S]*?<\/details>/g, '')))
        fail(`${url}: the nav bar links a module outside its menu (plan 41)`)
      const menu = /<details class="nav__menu" data-menu>[\s\S]*?<\/details>/.exec(h)?.[0] ?? ''
      const items = [...menu.replace(/\s+aria-current="page"/g, '').matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim())
      if (items.slice(0, wantMenu.length).join() !== wantMenu.join())
        fail(`${url}: the phone menu does not list Overview, the modules under Investors and Operations, then Why trust it (plan 41)`)
    }
  }

  for (const [url, h] of headers) {
    // every page of the blog marks Blog (plan 29), every docs page Docs (plan 30), the other pages themselves
    const current = BLOGS.includes(url) ? BLOG_LIST : DOCS.includes(url) ? '/docs/' : url.startsWith('/demos/') ? '/demos/' : url
    const marked = [...h.matchAll(/<a\b[^>]*>/g)].filter((m) => /\saria-current=/.test(m[0])).map((m) => /\shref="([^"]+)"/.exec(m[0])?.[1] ?? '?')
    // the not-found page and /policy/ (reached from the footer, plan 43) are no pages of the nav: they mark nothing
    if (url === NOT_FOUND || url === POLICY || url === EXPLORE) {
      if (marked.length) fail(`${url}: marks ${marked.join(', ')} as the current page, but it is no page of the nav`)
      continue
    }
    if (!marked.length || marked.some((m) => m !== current)) fail(`${url}: the global nav marks ${marked.join(', ') || 'nothing'} as the current page`)
    // every link to this page in the nav (the bar and the phone menu) carries the mark
    // (the brand links home on every page and is not a current-page link)
    for (const [tag] of h.matchAll(/<a\b[^>]*>/g))
      if (!/nav__brand/.test(tag) && /\shref="([^"]+)"/.exec(tag)?.[1] === current && !/\saria-current="page"/.test(tag))
        fail(`${url}: a nav link to this page lacks aria-current`)
  }
  for (const url of ['/bulma/', '/goten/', '/trunks/']) {
    const sub = /<nav class="nav subnav"[^>]*data-subnav>[\s\S]*?<\/nav>/.exec(html[url])?.[0] ?? ''
    if (!sub || !/<body class="has-subnav">/.test(html[url])) fail(`${url}: no sub-nav (plan 14 R1)`)
    for (const [, a] of sub.matchAll(/href="#([^"]+)"/g)) if (!idsOf(html[url]).includes(a)) fail(`${url}: sub-nav link #${a} has no target`)
    // plan 36 N1: the module's own nav leads to that module's docs; N2, N3: the page's text links the site's docs pages,
    // never the same document on GitHub
    const docsHome = `/docs${url}`
    if (!sub.includes(`<a href="${docsHome}">Docs</a>`)) fail(`${url}: the sub-nav has no Docs link to ${docsHome}`)
    if (/github\.com\/vegeta-labs\/[a-z]+\/blob\/[^"]+\/docs\/en\/(use|build)?[^"]*\.md"/.test(html[url].replace(/REVIEW_SUMMARY\.md/g, '')))
      fail(`${url}: links a docs page on GitHub; link the page under ${docsHome}`)
  }
  if (/data-subnav/.test(html['/'])) fail('/: the overview has no sub-nav')
  // plan 36 N5: the module pages' own nav, in this order
  const subLabels = (url) =>
    [.../<nav class="nav subnav"[^>]*data-subnav>[\s\S]*?<\/nav>/.exec(html[url])[0].matchAll(/<a href="[^"]+">([^<]+)<\/a>/g)].map((m) => m[1]).join(' · ')
  for (const [url, want] of [
    ['/bulma/', 'How it works · Why trust it · Limits · Bulma FAQ · Docs'],
    ['/goten/', 'How it works · Why trust it · How we check · Goten FAQ · Docs'],
    ['/trunks/', 'How it works · Why trust it · Use cases · Security · Trunks FAQ · Docs'],
  ])
    if (!subLabels(url).endsWith(want)) fail(`${url}: the sub-nav must read ${want}`)
  // plan 36 N3: these answers lead to their docs page
  for (const [id, page] of [
    ['faq-import', '/docs/goten/use/import-csv/'],
    ['faq-export', '/docs/goten/use/exports-and-records/'],
    ['faq-withdraw', '/docs/goten/use/withdrawal-and-fee-payer/'],
    ['faq-fees', '/docs/goten/use/withdrawal-and-fee-payer/'],
    ['faq-right', '/docs/goten/use/how-the-numbers-work/'],
  ])
    if (!new RegExp(`id="${id}">[\\s\\S]*?</details>`).exec(html['/goten/'])?.[0].includes(`href="${page}"`)) fail(`/goten/: #${id} must link ${page}`)
  // plan 36 A2, A3: the way to the feedback form is the last row of the overview's FAQ and a line under each education
  // article; the closing section keeps its two ways to try the modules and nothing else
  const formLink = `<a href="${FEEDBACK_FORM}">Tell us what you need`
  // plan 36 §12.4: a page that is about one product preselects it in the form, an education article for investors or for
  // leads preselects who the reader is; every other link to the form, the footer's among them, preselects nothing
  const formOn = {
    '/bulma/': formUrl({ product: 'Bulma' }),
    '/goten/': formUrl({ product: 'Goten' }),
    '/trunks/': formUrl({ product: 'Trunks' }),
    '/blog/from-bank-statement-to-exit/': formUrl({ product: 'Goten' }),
    '/blog/every-investor-email/': formUrl({ product: 'Trunks' }),
    '/blog/close-your-deal/': formUrl({ product: 'Bulma' }),
    [BLOG_BULMA]: formUrl({ product: 'Bulma' }),
  }
  for (const a of EDUCATION.articles) formOn[`/blog/${a.slug}/`] = formUrl({ role: ROLE_OF_CATEGORY[a.category] })
  for (const [url, h] of Object.entries(html)) {
    const footer = /<footer class="footer"[\s\S]*?<\/footer>/.exec(h)?.[0] ?? ''
    const want = formOn[url] ?? FEEDBACK_FORM
    for (const [, ref] of h.replace(footer, '').matchAll(/href\s*=\s*"(https:\/\/docs\.google\.com\/forms\/[^"]*)"/gi))
      if (ref !== want) fail(`${url}: the link to the feedback form should be ${want}`)
    for (const [, ref] of footer.matchAll(/href\s*=\s*"(https:\/\/docs\.google\.com\/forms\/[^"]*)"/gi))
      if (ref !== FEEDBACK_FORM) fail(`${url}: the footer's link to the feedback form preselects nothing`)
  }
  const faqEnd = /<h3 class="faq__h">Not answered here\?<\/h3>\s*<p class="faq__ask">([\s\S]*?)<\/p>\s*<\/div>\s*<\/section>/.exec(html['/'])?.[1] ?? ''
  if (!flatTags(faqEnd).includes(formLink)) fail('/: the FAQ must end with "Not answered here?" and the link to the feedback form')
  const closing = /<section class="cta"[\s\S]*?<\/section>/.exec(html['/'])?.[0] ?? ''
  // plan 41: the close is the suite's, not one module's: one button per module, to its page, nothing else
  const CLOSING = ['/bulma/', '/goten/', '/trunks/']
  if ([...closing.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map((m) => m[1]).join() !== CLOSING.join())
    fail(`/: the closing section links exactly ${CLOSING.join(', ')}, in that order (plan 41)`)
  for (const url of EDU_URLS)
    if (!flatTags(html[url]).includes(`<p class="article__ask">Not answered here?<a href="${formOn[url]}">Tell us what you need`))
      fail(`${url}: no "Tell us what you need" line`)
  // the overview links the changelog, never a release tag
  if (/\/releases\/tag\//.test(html['/'])) fail('/: the overview must not link a release tag (link /changelog/)')
}
for (const sheet of ['styles.css', 'docs.css']) {
  const fromCss = [...read(join(SITE, sheet)).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1]).filter((u) => !/^(data:|#)/.test(u))
  for (const f of fromCss) if (!existsSync(join(SITE, f))) fail(`${sheet}: missing file ${f}`)
}

// ---- Plan 30: /docs/. Every page in docs.json is built from its product's public repo at the docs pin, says that version, and
// lists the same sidebar; only docs pages (and /demos/, which shows the docs index's module cards) load docs.css; source links on GitHub point at the pinned commit. ----
{
  const sheet = '<link rel="stylesheet" href="/docs.css" />'
  for (const [url, h] of Object.entries(html))
    if (h.includes(sheet) !== (DOCS.includes(url) || url === NOT_FOUND || url === '/demos/')) fail(`${url}: docs.css on the wrong pages`)
  for (const p of DOCS_SPEC.products) {
    const items = p.groups.flatMap((g) => g.items)
    if (!items.some((i) => i.route)) continue
    if (!/^https:\/\/github\.com\/vegeta-labs\/[a-z-]+$/.test(p.source?.repo ?? '') || !/^[0-9a-f]{40}$/.test(p.source?.ref ?? ''))
      fail(`docs.json: ${p.name} needs a public repo and a full commit id`)
    const sidebar = items.map((i) => (i.route ? `<a href="${i.route}"` : `<span>${esc(i.title)}</span>`))
    for (const i of items.filter((x) => x.route)) {
      const h = html[i.route]
      if (
        !h.includes(
          `<p class="docs__kicker"><a href="${items.find((x) => x.route).route}"${i.route === items.find((x) => x.route).route ? ' aria-current="page"' : ''}>${p.name}</a></p>`,
        )
      )
        fail(`${i.route}: the label above the title is not the link to the ${p.name} docs`)
      const whole = /<nav class="docs__side"[\s\S]*?<\/nav>/.exec(h)?.[0] ?? ''
      const menu = /<details class="docs__menu"[\s\S]*?<\/details>/.exec(h)?.[0] ?? ''
      const isNotes = i.source === p.source.notes
      // plan 49: the sections right of the article and in the phone menu, read here from the page's own h2s; on a release notes page its versions,
      // read from the notes. Not with sectionsOf or releasesOf, which build the lists
      const h2 = [
        ...(/<div class="docs__body" id="text" tabindex="-1">[\s\S]*?<\/main>/.exec(h)?.[0] ?? '').matchAll(/<h2\s+id="([^"]+)"\s*>([\s\S]*?)<\/h2\s*>/g),
      ]
      const plain = (t) =>
        t
          .replace(/<a\s+class="docs__anchor"[\s\S]*?<\/a\s*>/g, '')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      const notesVersions = isNotes ? [...read(join('vendor/docs', p.id, p.source.notes)).matchAll(/^## (v\d+(?:\.\d+)*)/gm)].map((m) => m[1]) : []
      const want = h2.map((m) => `${m[1]} ${isNotes ? (/^v\d+(?:\.\d+)*/.exec(plain(m[2]))?.[0] ?? '') : plain(m[2]).replace(/^\d+\. /, '')}`)
      if (isNotes && (want.map((w) => w.split(' ')[1]).join() !== notesVersions.join() || notesVersions[0] !== p.version))
        fail(`${i.route}: the headings are not the versions of the release notes`)
      const listed = (t) => [...t.matchAll(/<a\s+href="#([^"]+)"\s*>([\s\S]*?)<\/a\s*>/g)].map((m) => `${m[1]} ${plain(m[2])}`).join('|')
      const sub = /<ul class="docs__sub">[\s\S]*?<\/ul>/
      const side = whole.replace(sub, '')
      for (const [name, list, sections] of [
        ['sidebar', whole, want],
        ['phone menu', menu, isNotes ? [] : want],
      ]) {
        const rest = list.replace(sub, '')
        if (
          sidebar.some((s) => !rest.includes(s)) ||
          (rest.match(/<li>/g) ?? []).length !== items.length ||
          (rest.match(/<a\s/g) ?? []).length !== items.filter((x) => x.route).length
        )
          fail(`${i.route}: the ${name} is not the docs.json list`)
        if (listed(sub.exec(list)?.[0] ?? '') !== (sections.length > 1 ? sections.join('|') : ''))
          fail(`${i.route}: the ${name} does not list the page's sections`)
      }
      const toc = h.match(/<nav class="docs__toc"[\s\S]*?<\/nav>/g) ?? []
      if (toc.length !== (want.length > 1 ? 1 : 0) || listed(toc.join()) !== (want.length > 1 ? want.join('|') : ''))
        fail(`${i.route}: the column right of the article does not list the page's sections`)
      // before the article, so the keyboard reaches it first
      if (want.length > 1 && !/<\/nav>\s*<nav class="docs__toc" aria-label="On this page">(?:(?!<\/nav>)[\s\S])*<\/nav>\s*<div class="docs__main">/.test(h))
        fail(`${i.route}: the column right of the article is not between the sidebar and the article`)
      if (!/<details class="docs__menu" data-menu>/.test(h)) fail(`${i.route}: the folded menu would not close on a click (data-menu)`)
      if (!h.includes('<a class="skip" href="#text">')) fail(`${i.route}: the skip link does not lead to the text, past both columns`)
      // under the title the docs' version, and on a release notes page the list of versions that phones show instead
      const line =
        /<\/h1>\s*<p class="docs__version">([^<]*)<\/p>\s*(<nav class="docs__versions"[\s\S]*?<\/nav>)?\s*<div class="docs__body" id="text" tabindex="-1">/.exec(
          h,
        )
      if (line?.[1] !== p.version || listed(line[2] ?? '') !== (isNotes ? want.join('|') : '')) fail(`${i.route}: the version under the title is not right`)
      // at the end, the next page of the same group
      const same = p.groups.find((g) => g.items.includes(i)).items.filter((x) => x.route)
      const next = same[same.indexOf(i) + 1]
      const link = /<p class="docs__next">\s*<a href="([^"]+)"\s*>\s*Next: ([\s\S]*?)\s*<span/.exec(h)
      if (h.includes('docs__next') !== !!next || link?.[1] !== next?.route || (next && plain(link[2]) !== next.title))
        fail(`${i.route}: the link to the next page is not right`)
      if (!new RegExp(`<a href="${esc(i.route)}" aria-current="page">`).test(side)) fail(`${i.route}: the sidebar does not mark this page`)
      for (const [, ref] of h.matchAll(/href="(https:\/\/github\.com\/vegeta-labs\/[a-z-]+\/blob\/[^"/]+)\//g))
        if (/<main\b[\s\S]*<\/main>/.exec(h)[0].includes(ref) && ref !== `${p.source.repo}/blob/${p.source.ref}`)
          fail(`${i.route}: a source link not at the docs pin: ${ref}`)
    }
  }
  // the committed pages are what the shared renderer makes from the public repo at the pin (npm run docs:fetch). Prettier
  // only re-indents, so both sides are compared with whitespace normalised: runs collapse, none next to a tag edge.
  let docsBuilt = true
  for (const p of DOCS_SPEC.products) {
    if (!p.groups.some((g) => g.items.some((i) => i.route))) continue
    const dir = join('vendor/docs', p.id)
    if (!existsSync(join(dir, '.git')) || git(dir, 'rev-parse', 'HEAD') !== p.source?.ref || git(dir, 'status', '--porcelain')) {
      fail(`${dir} is not a clean checkout of the docs pin ${String(p.source?.ref).slice(0, 7)} (run npm run docs:fetch)`)
      docsBuilt = false
      continue
    }
    // each product names its release notes file (Goten docs/RELEASE_NOTES.md, Trunks CHANGELOG.md)
    const notesFile = /^[A-Za-z0-9_/-]+\.md$/.test(p.source?.notes ?? '') ? p.source.notes : ''
    const notes = notesFile && existsSync(join(dir, notesFile)) ? read(join(dir, notesFile)) : ''
    if (!new RegExp(`^## ${esc(p.version)} `, 'm').test(notes)) {
      fail(`docs: ${p.name} ${p.version} is not in ${notesFile || 'its release notes file'} at the docs pin`)
      docsBuilt = false
    }
  }
  if (docsBuilt) {
    const flat = (h) =>
      h
        .replace(/\s+/g, ' ')
        .replace(/ ?(<|>) ?/g, '$1')
        .replace(/ ?\/>/g, '>')
    try {
      const { pages, markdown, llms, notFound } = renderDocs()
      if (flat(html[NOT_FOUND]) !== flat(notFound)) fail(`${NOT_FOUND}: not what scripts/build-docs.mjs makes`)
      if (!/<meta name="robots" content="noindex" \/>/.test(html[NOT_FOUND]) || /rel="canonical"/.test(html[NOT_FOUND]))
        fail(`${NOT_FOUND}: must be noindex and carry no canonical address`)
      if (JSON.stringify(pages.map(([r]) => r).sort()) !== JSON.stringify([...DOCS].sort())) fail('docs: the built pages are not the docs.json list')
      for (const [route, built] of pages)
        if (html[route] && flat(html[route]) !== flat(built)) fail(`${route}: not what scripts/build-docs.mjs makes from the docs pin`)
      // plan 31: each page's Markdown and /llms.txt, byte for byte, and no other Markdown under /docs/
      const wanted = new Map(markdown)
      // plan 51 A: each blog article's Markdown, made from the public page only (scripts/blog-md.mjs)
      let articles = []
      try {
        articles = blogArticles()
      } catch (e) {
        fail(`blog Markdown: ${e.message}`)
      }
      const made = new Set(articles.map((a) => a.slug))
      // every article the blog index or a category page links to has its Markdown (a page with another head would be skipped)
      for (const p of ['/blog/', ...EDUCATION.categories.map((c) => `/blog/${c.anchor}/`)])
        for (const m of (html[p] ?? '').matchAll(/href="\/blog\/([a-z0-9-]+)\/"/g))
          if (!EDUCATION.categories.some((c) => c.anchor === m[1]) && m[1] !== 'glossary' && !made.has(m[1]))
            fail(`/blog/${m[1]}/: linked from ${p} but has no Markdown`)
      for (const a of articles) {
        const path = blogMarkdownPath(a.slug)
        wanted.set(path, a.markdown)
        const page = html[`/blog/${a.slug}/`]
        if (!page || !page.includes(`<link rel="alternate" type="text/markdown" href="${path}" />`)) {
          fail(`/blog/${a.slug}/: no link to ${path}`)
          continue
        }
        // checked apart from the converter: the same words in the same order as the article on the page
        const words = (t) =>
          t
            .replace(/https?:\/\/\S+/g, ' ')
            .replace(/[^\p{L}\p{N}£$%.,:;'’"“”?!()–—-]+/gu, ' ')
            .trim()
            .split(' ')
            .map((w) => w.replace(/[^\p{L}\p{N}£$%]/gu, ''))
            .filter(Boolean)
        // the article as the reader sees it, found here without the converter's code: from the title to the feedback line,
        // "Keep reading" or the end of the article; on the product pages the last paragraph (the form link) is the feedback line
        const stop = Math.min(...['<p class="article__ask">', '<nav class="article__next"', '</article>'].map((e) => page.indexOf(e)).filter((i) => i > 0))
        let region = page.slice(page.indexOf('<h1 class="article__title">'), stop)
        const lastP = region.lastIndexOf('<p>')
        if (lastP > 0 && /^<p>\s*<a href="https:\/\/docs\.google\.com\/forms\/[^>]*>\s*Send feedback\s*<\/a\s*>\.\s*<\/p>\s*$/.test(region.slice(lastP)))
          region = region.slice(0, lastP)
        if (/<(?!span\b)[a-z0-9]+\b[^>]*\s(hidden\b|aria-hidden="true")/.test(region.replace(/<header class="article__head">[\s\S]*?<\/header>/, '')))
          fail(`/blog/${a.slug}/: hidden content in the article body`)
        const shown = unentity(
          region
            .replace(/<p class="article__way">[\s\S]*?<\/p>/, ' ')
            .replace(/<span aria-hidden="true">[\s\S]*?<\/span>/g, ' ')
            .replace(/<(?:img|video)\b[^>]*?\s(?:alt|aria-label)="([^"]*)"[^>]*>/g, ' $1 ')
            .replace(/<[^>]+>/g, ' '),
        )
        const written = a.markdown
          .replace(/^\s*(#+|>|-|\d+\.)\s/gm, ' ')
          .replace(/!?\[((?:\\.|[^\]])*)\]\((?:<[^>]*>|[^)]*)\)/g, ' $1 ')
          .replace(/\\(.)/g, '$1')
          .replace(/\*\*|\*|`|\|/g, ' ')
          .replace(/^ *-{3}.*$/gm, ' ')
        const [x, y] = [words(shown), words(written)]
        const at = x.findIndex((w, i) => w !== y[i])
        if (at >= 0 || x.length !== y.length)
          fail(
            `${path}: differs from the article on the page at word ${at < 0 ? x.length : at} ("${x.slice(at, at + 6).join(' ')}" / "${y.slice(at, at + 6).join(' ')}")`,
          )
        // and the same addresses in the same order: links, pictures, and the still of each silent figure (a film is named only)
        const full = (u) => (u.startsWith('#') ? a.url + u : u.startsWith('/') ? 'https://vegeta-ops.vercel.app' + u : u)
        const pageTargets = [
          ...region.replace(/<p class="article__way">[\s\S]*?<\/p>/, ' ').matchAll(/<a\b[^>]*?\shref="([^"]*)"|<img\b[^>]*?\ssrc="([^"]*)"|<video\b([^>]*)>/g),
        ]
          .map((m) => m[1] ?? m[2] ?? (/\sdata-film\b/.test(m[3]) ? null : m[3].match(/\sposter="([^"]*)"/)?.[1]))
          .filter((u) => u != null)
          .map((u) => full(unentity(u)))
        const mdTargets = [...a.markdown.matchAll(/\]\((?:<([^>]*)>|([^)\s]*))\)/g)].map((m) => (m[1] !== undefined ? decodeURIComponent(m[1]) : m[2]))
        if (JSON.stringify(pageTargets) !== JSON.stringify(mdTargets)) {
          const k = pageTargets.findIndex((u, i) => u !== mdTargets[i])
          fail(`${path}: link or picture ${k} differs from the page (${pageTargets[k]} / ${mdTargets[k]})`)
        }
      }
      for (const a of articles)
        if (!llms.includes(`(https://vegeta-ops.vercel.app${blogMarkdownPath(a.slug)}): `)) fail(`/llms.txt: ${a.slug} is not in the Blog part`)
      const served = walk(SITE)
        .filter((f) => f.endsWith('.md'))
        .map((f) => '/' + relative(SITE, f))
      for (const path of served) if (!wanted.has(path)) fail(`${path}: Markdown that is not a docs page or a blog article`)
      for (const [path, text] of wanted)
        if (!existsSync(join(SITE, path)) || read(join(SITE, path)) !== text) fail(`${path}: not what scripts/build-docs.mjs makes from the docs pin`)
      if (!existsSync(join(SITE, 'llms.txt')) || read(join(SITE, 'llms.txt')) !== llms) fail('/llms.txt: not what scripts/build-docs.mjs makes from docs.json')
      for (const path of wanted.keys()) if (!llms.includes(`https://vegeta-ops.vercel.app${path})`)) fail(`/llms.txt: ${path} is not listed`)
      for (const [path, text] of [...wanted, ['/llms.txt', llms]]) for (const [re, label] of PRIVATE_TERMS) if (re.test(text)) fail(`${path}: ${label}`)
      // the raw files must lead only to the site or the web: a relative link or a reference definition was not rewritten
      for (const [path, text] of [...wanted, ['/llms.txt', llms]]) {
        for (const m of text.matchAll(/\]\(\s*<?([^)\s>]*)/g)) if (!/^(https?:\/\/|#|mailto:)/.test(m[1])) fail(`${path}: link not rewritten: ${m[1]}`)
        if (/^ {0,3}\[[^\]]+\]:\s/m.test(text)) fail(`${path}: a reference-style link definition is not rewritten`)
      }
    } catch (e) {
      fail(`docs: cannot render the pages from the docs pin: ${e.message}`)
    }
  }
  const index = html['/docs/']
  for (const p of DOCS_SPEC.products) {
    const home = p.groups.flatMap((g) => g.items).find((i) => i.route)
    // the card is the one way in (scripts/hub-cards.mjs): a link to the module's first docs page, its miniature naming each
    // sidebar group, and nothing under it repeats them as links
    const card = /<a class="docs-card hub-card hub-card--doc docs-card--([a-z]+)" href="([^"]+)"[\s\S]*?<\/a>/g
    const mine = [...flatTags(index).matchAll(card)].find((m) => m[1] === p.id)
    if (!home || !mine || mine[2] !== home.route) fail(`/docs/: no card for ${p.name}`)
    const groups = p.groups.filter((g) => g.items.some((i) => i.route)).map((g) => esc(g.label))
    for (const g of groups) if (!mine?.[0].includes(`<span class="hub-side__l">${g}</span>`)) fail(`/docs/: the ${p.name} card must name its docs groups`)
  }
}

// app sentences, word for word (Goten src/config.ts, R-X-02 / R-X-03)
const config = read(join(GOTEN, 'src/config.ts'))
const sentence = (name) => new RegExp(`${name}\\s*=\\s*\\n?\\s*'([^']+)'`).exec(config)?.[1]
const PRIVACY = sentence('PRIVACY_TEXT')
const DISCLAIMER = sentence('DISCLAIMER_TEXT')
if (!PRIVACY || !DISCLAIMER) fail("cannot read PRIVACY_TEXT / DISCLAIMER_TEXT from Goten's src/config.ts")
// plan 43 (owner 2026-11-24): the notices live on /policy/ only, word for word, and every footer leads there
{
  const policy = plain(/<main[\s\S]*<\/main>/.exec(html[POLICY])?.[0] ?? '')
  for (const [what, words] of [
    ['DISCLAIMER_TEXT', DISCLAIMER],
    ['PRIVACY_TEXT', PRIVACY],
    ['the platform statement', 'Not affiliated with any platform.'],
    ['the software statement (N28)', 'Vegeta is open-source software, not a regulated service. It does not hold money or give advice.'],
    // plan 44 §5: where the Explore text goes, that it is kept nowhere here, and that the suggestions are not advice
    ['the Explore data statement', 'This site does not store or log it, and asks the gateway to use only providers that do not train on it.'],
    [
      'the Explore count statement',
      'the site counts requests by a keyed hash of your IP address; the count for the minute is deleted after a minute and the count for the day after 26 hours.',
    ],
    ['the Explore advice statement', 'The suggestions are links to pages of this site, not advice about your situation.'],
  ])
    if (!policy.includes(words ?? '\0')) fail(`${POLICY}: ${what} is not there word for word`)
  if (!/<a href="\/policy\/">Policy<\/a>/.test([...footers][0] ?? '')) fail('the footer must link /policy/')
  if (!/<a href="\/explore\/">Explore<\/a>/.test([...footers][0] ?? '')) fail('the footer must link /explore/ (plan 44)')
  // no page says its examples are fictional: /policy/ says it once (the docs pages and the demo package are the products' own
  // text). What a reader sees or a link preview shows counts: the page body, the title, the descriptions and image alt text;
  // text only for screen readers (sr-only) does not (plan 43 §2.3)
  for (const [url, h] of Object.entries(html)) {
    if (url === POLICY || DOCS.includes(url)) continue
    // the whole body (not only <main>), less any element whose classes include sr-only (none of them nests its own tag)
    const body = (/<body[\s\S]*<\/body>/.exec(h)?.[0] ?? '')
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<(\w+)\b[^>]*\bclass="[^"]*\bsr-only\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    const meta = [
      ...h.matchAll(
        /<title>([^<]*)<\/title>|<meta\s+(?:name|property)="(?:description|og:description|og:title|twitter:title|twitter:description)"\s+content="([^"]*)"|\salt="([^"]*)"/g,
      ),
    ]
      .map((m) => m.slice(1).join(' '))
      .join(' ')
    const seen = plain(body)
    if (/fictional/i.test(seen + ' ' + meta)) fail(`${url}: says "fictional" (plan 43: that is said once, on ${POLICY})`)
  }
}

// FAQ structure (handbook §4.5): every question has its own id with the page's prefix, a summary and its answer; numbers
// only from a short fixed list per page (counts and figures live in the trust sections, backed by release notes)
// quoted: { item id: product sentence } that item must carry word for word; its figures are allowed only there
function faqOf(url, prefix, numbers, count, oneParagraph = true, quoted = {}) {
  const faq = /<section class="faq"[\s\S]*?<\/section>/.exec(html[url])?.[0] ?? ''
  const answer = oneParagraph ? '<p>(?:(?!<\\/?p\\b)[\\s\\S])+<\\/p>' : '[\\s\\S]+?'
  const items = [
    ...faq.matchAll(new RegExp(`<details class="faq__item" id="(${prefix}-[a-z-]+)">\\s*<summary>[^<]+<\\/summary>\\s*${answer}\\s*<\\/details>`, 'g')),
  ]
  if (items.length < 1 || items.length !== (faq.match(/<details\b/g) ?? []).length)
    fail(`${url} FAQ: every <details> needs a ${prefix}-* id, a summary and one answer`)
  if (!/<a href="#faq">[^<]*FAQ<\/a>/.test(html[url]) && !(url === '/' && html[url].includes('<a href="/#faq">FAQ</a>'))) fail(`${url} FAQ: nav link missing`)
  if (items.length !== count) fail(`${url} FAQ: ${items.length} questions, the approved number is ${count}`)
  const oneLine = (h) => plain(h).replace(/\s+/g, ' ')
  let rest = faq
  for (const [id, q] of Object.entries(quoted)) {
    const item = new RegExp(`<details class="faq__item" id="${id}">[\\s\\S]*?<\\/details>`).exec(faq)?.[0] ?? ''
    if (!oneLine(item).includes(q)) fail(`${url} FAQ: ${id} must carry the product's sentence: ${q}`)
    rest = rest.replace(item, oneLine(item).split(q).join(' '))
  }
  for (const [n] of oneLine(rest).matchAll(/\d[\d,.]*\d|\d/g)) if (!numbers.includes(n)) fail(`${url} FAQ: number ${n} is not allowed`)
  return faq
}

// ---- /goten/ (the accepted Goten page, moved from /) ----
{
  const faq = faqOf('/goten/', 'faq', ['3', '10', '2.0', '103'], 16)
  const dataAnswer = (/<details class="faq__item" id="faq-data">[\s\S]*?<p>([\s\S]*?)<\/p>/.exec(faq)?.[1] ?? '').replace(/\s+/g, ' ')
  if (!dataAnswer.includes(PRIVACY ?? '\0')) fail('/goten/ FAQ: the data answer (#faq-data) does not carry PRIVACY_TEXT word for word')
  // a quoted phrase must be, whole, an on-screen app label (a string literal or JSX text in the app's .tsx files, not tests,
  // comments removed) or a CSV header alias in src/lib/csv.ts
  const tsx = (d) => walk(d).filter((f) => f.endsWith('.tsx') && !f.includes('.test.'))
  const appSrc = tsx(join(GOTEN, 'src'))
    .map((f) => stripComments(read(f)))
    .join('\n')
  const csvSrc = stripComments(read(join(GOTEN, 'src/lib/csv.ts')))
  for (const [, q] of faq.matchAll(/&ldquo;([^&]+)&rdquo;/g)) {
    const literal = new RegExp(`(['"\`])${esc(q)}\\1`)
    const jsxText = new RegExp(`>\\s*${esc(q)}\\s*<`)
    if (!literal.test(appSrc) && !jsxText.test(appSrc) && !literal.test(csvSrc))
      fail(`/goten/ FAQ quotes "${q}", which is neither an app label nor a CSV header alias`)
  }
  // trust figures (P9): each must be backed by the release notes
  const notes = read(join(GOTEN, 'docs/RELEASE_NOTES.md'))
  // the page names the release whose checks measured all three (v1.6.0, 2026-12-21); a later release may keep them only
  // while it says the calculations are unchanged (same rule as the overview's "measured on"). "Other calculations … unchanged"
  // says one changed, so it does not count
  const measuredGoten = /<p class="trust__note">Figures from the (v[\d.]+) release checks\.<\/p>/.exec(html['/goten/'])?.[1] ?? ''
  const gotenReleases = releasesOf(notes).map((r) => r.version)
  if (!gotenReleases.includes(measuredGoten)) fail(`/goten/: the trust note must name a release in Goten's notes ("Figures from the vX.Y.Z release checks.")`)
  for (const v of gotenReleases.slice(0, Math.max(0, gotenReleases.indexOf(measuredGoten))))
    if (!/(?<!\b[Oo]ther )\b[Cc]alculations\b(?:(?!\bchanged\b)[^.;])*\bunchanged\b/.test(releaseSection(notes, v.slice(1))))
      fail(`/goten/: Goten ${v} does not say the calculations are unchanged, so figures from ${measuredGoten} cannot stand for it`)
  const measuredNotes = releaseSection(notes, measuredGoten.slice(1))
  const figures = [
    ['3,000', /\b3,000 generated cases agreeing with it\b/],
    ['358 / 358', /\b358 of 358 mutants caught\b/],
    ['285 / 285', /\b285 of 285 due test-plan cases\b/],
  ]
  for (const [shown, backed] of figures) {
    if (!html['/goten/'].includes(`<dt>${shown}</dt>`)) fail(`/goten/ trust figure ${shown} not on the page as expected`)
    if (!backed.test(measuredNotes)) fail(`/goten/ trust figure ${shown} is not in the ${measuredGoten} section of Goten's docs/RELEASE_NOTES.md`)
  }
}

// ---- / (overview) ----
{
  const faq = faqOf('/', 'dfaq', ['2.0'], 6)
  const data = (/<details class="faq__item" id="dfaq-data">[\s\S]*?<p>([\s\S]*?)<\/p>/.exec(faq)?.[1] ?? '').replace(/\s+/g, ' ')
  if (!data.includes(PRIVACY ?? '\0')) fail('/ FAQ: the data answer (#dfaq-data) does not carry PRIVACY_TEXT word for word')
  if (/&ldquo;/.test(html['/'])) fail('/: no quoted UI text on the overview (quotes belong on the module pages, where they are checked)')
  if (/<dt>[^<]*\d/.test(html['/'])) fail('/: no figures on the overview (figures live on the module pages, backed by release notes)')
  // N29: an old link (/#faq-import) is sent on to /goten/, so the overview must not have such ids, and /goten/ must
  const OLD = /^(faq-[a-z-]+|step-[1-3]|how|trust|built)$/
  for (const id of idsOf(html['/'])) if (OLD.test(id)) fail(`/: id ${id} is an old Goten anchor that site.js forwards to /goten/`)
  // the accepted Goten page's ids (main @ 90f035c): every old link must still find its target
  const LEGACY = ['how', 'trust', 'built', 'faq', 'step-1', 'step-2', 'step-3']
  for (const q of [
    'who',
    'not',
    'structure',
    'account',
    'data',
    'import',
    'currency',
    'export',
    'no-reference',
    'not-arrived',
    'oversubscribed',
    'withdraw',
    'fees',
    'carry',
    'right',
    'ready',
  ])
    LEGACY.push('faq-' + q)
  for (const id of LEGACY) if (!idsOf(html['/goten/']).includes(id)) fail(`/goten/: old anchor #${id} missing`)
  if (!read('site-src/site.js').includes(String.raw`/^#(faq-[a-z-]+|step-[1-3]|how|trust|built)$/`))
    fail('site-src/site.js: the old-anchor list differs from the check')
}

// ---- /trunks/ ----
{
  const page = html['/trunks/']
  const text = plain(page)
  // K3 (P9): every figure on the page is backed by Trunks release notes (CHANGELOG.md at trunks.ref)
  const allNotes = plain(trunksNotesRaw.replace(/\*\*/g, ''))
  const figures = Object.values(trunksTrust)
  const dts = [...page.matchAll(/<dt>([^<]*\d[^<]*)<\/dt>/g)].map((m) => m[1])
  if (dts.length !== figures.length || dts.some((d, i) => d !== figures[i])) fail(`/trunks/: trust figures differ from the measured v${trunksVersion} release`)
  const note = plain(/<p class="trust__note">([\s\S]*?)<\/p>/.exec(/<section class="trust"[\s\S]*?<\/section>/.exec(page)?.[0] ?? '')?.[1] ?? '')
  if (!note.includes(`v${trunksVersion} release checks`)) fail('/trunks/: trust note does not name the current release')
  if (trunksMeasuredVersion !== trunksVersion && !note.includes(`Measured on v${trunksMeasuredVersion}`))
    fail('/trunks/: trust note does not identify the measured release')
  for (const [n] of note.matchAll(/\d[\d,.]*\d|\d/g)) {
    const proof =
      n === trunksMeasuredVersion && trunksMeasuredVersion !== trunksVersion
        ? /measured on/
        : n === trunksVersion
          ? new RegExp(`^## v${esc(trunksVersion)}\\b`, 'm')
          : { 126: /held-out set of 126 emails/, 5.5: /Claude Opus 5\.5/ }[n]
    // the held-out set belongs to the measured release (the same as the current one unless the figures are carried forward)
    if (!proof?.test(n === '126' ? measuredInboxNotes : currentInboxNotes)) fail(`/trunks/ trust note: ${n} is not backed by the current Trunks release`)
  }
  // N15: the problem section quotes figures from an external report; they were checked against the report itself
  // (UK Finance, Annual Fraud Report 2026, p. 42: invoice & mandate scam, value £41.3m, 68 per cent on non-personal
  // accounts), so only those figures may appear there, and only with the source line
  const problem = plain(/<section class="built built--top" id="problem"[\s\S]*?<\/section>/.exec(page)?.[0] ?? '')
  for (const [n] of problem.matchAll(/£?\d+(?:[.,]\d+)*(?:m|bn|%)?/g))
    if (!['01', '02', '03', '04', '£41.3m', '68%', '2025', '2026'].includes(n))
      fail(`/trunks/ problem section: figure ${n} is not one checked against the report`)
  if (!problem.includes('Fraud figures: UK Finance, Annual Fraud Report 2026 (figures for 2025), invoice and mandate scams.'))
    fail('/trunks/ problem section: the source line for the fraud figures is missing')
  // K5: the release notes' test-scope sentences for Microsoft 365 and Gmail, on the page. The first is punctuated as
  // mailboxes.md:21-23 means it (the whole Microsoft 365 connector, and Gmail's Pub/Sub, were tested only against
  // simulated services; Microsoft 365 has no push), because the CHANGELOG wording reads as if Microsoft 365 had push
  // notifications (audit 2026-11-20 A4)
  const testScope = [
    [
      'Microsoft 365 and Gmail push notifications (Pub/Sub) were tested only against simulated services.',
      'Microsoft 365, and Gmail push notifications (Pub/Sub), were tested only against simulated services.',
    ],
    ['Gmail polling was tested on one personal Gmail account.', 'Gmail polling was tested on one personal Gmail account.'],
  ]
  // each sentence is said in the Mailboxes card and in the mailbox FAQ answer, each place on its own; the ambiguous
  // original never appears anywhere on the page (audit 2026-11-20 R1)
  const oneLine = (h) => plain(h).replace(/\s+/g, ' ')
  const mailboxPlaces = {
    'the Mailboxes card': oneLine(/<li\b[^>]*>\s*<span class="built__n">\d+<\/span>\s*<h3>Mailboxes<\/h3>[\s\S]*?<\/li>/.exec(page)?.[0] ?? ''),
    'the mailbox FAQ answer': oneLine(/<details class="faq__item" id="ifaq-mailbox">[\s\S]*?<\/details>/.exec(page)?.[0] ?? ''),
  }
  const pageLine = oneLine(page)
  for (const [note, said] of testScope) {
    if (!allNotes.includes(note)) fail(`Trunks CHANGELOG.md no longer says: ${note}`)
    for (const [where, t] of Object.entries(mailboxPlaces)) if (!t.includes(said)) fail(`/trunks/ ${where} must carry: ${said}`)
    if (note !== said && pageLine.includes(note)) fail(`/trunks/ uses the ambiguous wording: ${note}`)
  }
  // and every sentence on the page about how a mailbox kind was tested is one of them
  for (const t of text.split(/(?<=\.)\s+/))
    if (/\btested\b/.test(t) && /Gmail|Microsoft 365|Pub\/Sub|IMAP/.test(t) && !allNotes.includes(t.trim()) && !testScope.some(([, said]) => said === t.trim()))
      fail(`/trunks/: "${t.trim()}" is not the release notes' wording`)
  // K4: a quoted phrase is, whole, Trunks on-screen text: a string literal or a JSX text run in src/web (not tests, comments
  // removed), or a value shown in the demo snapshot. "Whole" means the entire literal or text run, or one or more complete
  // sentences or lines of a snapshot value (a reply's body is quoted sentence by sentence), never a fragment of code.
  const trunksSrc = walk(join(TRUNKS, 'src/web'))
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f))
    .map((f) => stripComments(read(f)))
    .join('\n')
  const norm = (t) => t.replace(/\s+/g, ' ').trim()
  const literals = new Set([...trunksSrc.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)+)\1/g)].map((m) => norm(m[2].replace(/\\(.)/g, '$1'))))
  for (const [, run] of trunksSrc.matchAll(/[>}]([^<>{}]+)(?=[<{])/g)) literals.add(norm(run.replace(/^\s*[—–-]\s*/, '')))
  const values = []
  const collect = (v) => (typeof v === 'string' ? values.push(v) : v && typeof v === 'object' && Object.values(v).forEach(collect))
  collect(snapshot ?? {})
  // q is one or more whole sentences or lines of v: it starts at the start or after a line break or a sentence end, and
  // ends at the end, a line break or a space
  const wholeSentences = (v, q) => {
    for (let i = v.indexOf(q); i >= 0; i = v.indexOf(q, i + 1)) {
      const before = v.slice(0, i)
      const after = v.slice(i + q.length)
      const ends = after === '' || after.startsWith('\n') || (/[.!?]$/.test(q) && /^\s/.test(after))
      if ((before === '' || /(\n|[.!?:]\s)$/.test(before)) && ends) return true
    }
    return false
  }
  for (const [, raw] of page.matchAll(/&ldquo;([\s\S]+?)&rdquo;/g)) {
    const q = norm(raw.replace(/&rsquo;/g, "'"))
    if (!literals.has(q) && !values.some((v) => wholeSentences(v.replace(/[ \t]+/g, ' '), q)))
      fail(`/trunks/ quotes "${q}", which is not whole Trunks UI text or demo data`)
  }
  // the hero panels repeat the review screen's words (the risk reasons, the checklist) and the demo's reply and email:
  // each must be whole on-screen text or a whole demo sentence; the email excerpt (ending in an ellipsis) a part of the
  // demo email (plan 14 R4)
  const e3012 = snapshot?.details?.E3012 ?? {}
  const byClass = (h, tag, cls) =>
    [...h.matchAll(new RegExp(`<${tag}\\b[^>]*\\bclass="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'g'))].map((m) => m[1])
  const textOf = (frag) => norm(plain(frag).replace(/&hellip;|…/g, ''))
  const HERO = {
    '/trunks/': { reasons: 3, checks: 2, reply: 1, excerpt: 1 },
  }
  for (const [url, want] of Object.entries(HERO)) {
    const scene = /<figure\b[^>]*\bclass="[^"]*\bscene\b[^"]*"[^>]*>[\s\S]*?<\/figure>/.exec(html[url])?.[0] ?? ''
    const items = (cls) => byClass(scene, 'ul', cls).flatMap((ul) => [...ul.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => textOf(m[1])))
    const got = {
      reasons: items('reasons'),
      checks: items('checks'),
      reply: byClass(scene, 'p', 'panel__text').map(textOf),
      excerpt: byClass(scene, 'p', 'panel__quote').map(textOf),
    }
    for (const k of Object.keys(want)) if (got[k].length !== want[k]) fail(`${url} hero: ${got[k].length} ${k}, expected ${want[k]}`)
    for (const q of [...got.reasons, ...got.checks, ...got.reply])
      if (!literals.has(q) && !values.some((v) => wholeSentences(v.replace(/[ \t]+/g, ' '), q)))
        fail(`${url} hero: "${q}" is not whole Trunks UI text or demo data`)
    for (const q of got.excerpt) if (!norm(e3012.text ?? '').includes(q)) fail(`${url} hero: the email excerpt is not part of the demo email E3012`)
  }
  // every use case links to its sample in the demo
  // a use case is reached by a link, so it has no entrance animation (handbook §10 item 12)
  if (/<li class="case"[^>]*data-reveal/.test(page)) fail('/trunks/: a use case has an entrance animation; links land on them')
  const caseItems = [...page.matchAll(/<li class="case" id="(case-[a-z]+)"[^>]*>([\s\S]*?)<\/li>/g)]
  if (caseItems.length !== 6) fail(`/trunks/: expected six use cases, found ${caseItems.length}`)
  for (const [, id, body] of caseItems) if (!/href="\/trunks\/demo\/#case=E\d{4}"/.test(body)) fail(`/trunks/ use case ${id} has no demo link`)
  // plan 50: each use case opens an email of its own kind in the demo pack
  const USE_CASE_KIND = {
    'case-paid': 'payment_query',
    'case-evidence': 'payment_evidence',
    'case-unreferenced': 'unreferenced_payment',
    'case-kyc': 'kyc_documents',
    'case-fee': 'fee_or_terms_change',
    'case-bank': 'bank_details',
  }
  for (const [, id, body] of caseItems) {
    const c = /#case=(E\d{4})"/.exec(body)?.[1]
    if (!USE_CASE_KIND[id]) fail(`/trunks/ use case ${id}: no kind listed for it in check-site`)
    else if (c && !(snapshot?.details?.[c]?.e3?.adopted ?? []).includes(USE_CASE_KIND[id]))
      fail(`/trunks/ use case ${id} opens ${c}, which is not a ${USE_CASE_KIND[id]} email in the demo pack`)
  }
  // the 18 kinds of email (plan 38 §8): the default configuration, the user docs' table and the page agree.
  // config/default/cases.yaml gives each kind's risk floor in order; docs/en/use/reading-a-case.md names them as the UI does
  const cfgKinds = [...read(join(TRUNKS, 'config/default/cases.yaml')).matchAll(/\{ id: ([a-z_]+), risk_floor: ([a-z]+), queue: ([a-z_]+) \}/g)].map((m) => ({
    id: m[1],
    risk: m[2],
  }))
  const docKinds = [...read(join(TRUNKS, 'docs/en/use/reading-a-case.md')).matchAll(/^\| ([A-Z][^|]*?) \| (High|Medium|Low) \| [^|]+ \|$/gm)].map((m) => ({
    name: m[1],
    risk: m[2].toLowerCase(),
  }))
  if (cfgKinds.length < 1 || docKinds.map((k) => k.risk).join('|') !== cfgKinds.map((k) => k.risk).join('|'))
    fail('/trunks/: the email types in docs/en/use/reading-a-case.md differ from config/default/cases.yaml (count or starting risk)')
  const kindsBlock = /<div class="kinds" id="case-categories">([\s\S]*?)\n {8}<\/div>\n/.exec(page)?.[1] ?? ''
  if (!kindsBlock) fail('/trunks/: no kinds of email block (#case-categories)')
  const kindsTitle = /<h3>(\d+) kinds of email<\/h3>/.exec(kindsBlock)?.[1]
  if (Number(kindsTitle) !== cfgKinds.length) fail(`/trunks/: the title says ${kindsTitle} kinds of email; the configuration has ${cfgKinds.length}`)
  for (const tier of ['high', 'medium', 'low']) {
    const group = new RegExp(`<div class="kinds__group kinds__group--${tier}">([\\s\\S]*?)</ul>`).exec(kindsBlock)?.[1]
    const want = docKinds.filter((k) => k.risk === tier).map((k) => k.name)
    // a risk with no kinds has no group (no "0 Low" heading)
    if (!want.length) {
      if (group !== undefined) fail(`/trunks/: the ${tier} group is shown, but no kind of email starts at ${tier} risk`)
      continue
    }
    const got = [...(group ?? '').matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]).trim())
    const count = /<h4 class="kinds__risk"><span class="kinds__n">(\d+)<\/span> <span class="kinds__tier">[A-Za-z]+<\/span><\/h4>/.exec(group ?? '')?.[1]
    if (got.join('|') !== want.join('|')) fail(`/trunks/: the ${tier} kinds of email differ from the Trunks docs (${got.join(', ')} vs ${want.join(', ')})`)
    if (Number(count) !== want.length) fail(`/trunks/: the ${tier} kinds of email are counted as ${count}, not ${want.length}`)
  }
  // nothing else in the block: no other group, no extra names
  const kindsShown = [...kindsBlock.matchAll(/<li\b/g)].length
  if (kindsShown !== docKinds.length) fail(`/trunks/: the kinds of email block lists ${kindsShown} names; the Trunks docs have ${docKinds.length}`)
  if (/kinds__group--(?!high"|medium"|low")/.test(kindsBlock)) fail('/trunks/: the kinds of email block has a group other than high, medium and low')
  // FAQ: only the current release, Apache-2.0, MT103, pacs.008 and Microsoft 365 are numbers.
  faqOf('/trunks/', 'ifaq', [trunksVersion, trunksMeasuredVersion, '2.0', '103', '008', '365'], 14)
}

// ---- /bulma/ (plan 39) ----
{
  const page = html['/bulma/']
  const norm = (t) => t.replace(/\s+/g, ' ').trim()
  // Bulma's on-screen words: every string literal and JSX text run in src/web and src/lib (not tests, comments removed), as
  // for Trunks K4; src/lib too, because the status words the screens show live there (participation.ts)
  const src = [...walk(join(BULMA, 'src/web')), ...walk(join(BULMA, 'src/lib'))]
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f))
    .map((f) => stripComments(read(f)))
    .join('\n')
  const ui = new Set([...src.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)+)\1/g)].map((m) => norm(m[2].replace(/\\(.)/g, '$1'))))
  for (const [, run] of src.matchAll(/[>}]([^<>{}]+)(?=[<{])/g)) ui.add(norm(run))
  // R5: Bulma's fixed demo data, the source of every name, amount and date in the pictures: site-src/bulma-demo.json, one
  // entry per value with where it comes from (plan 39 R5)
  // and values the site proposed count only once Bulma has checked them in its sandbox ("checked" no longer "pending")
  const demo = JSON.parse(read('site-src/bulma-demo.json'))
  if (!Array.isArray(demo.values)) fail('site-src/bulma-demo.json: no list of values')
  const demoValues = (demo.values ?? []).map((v) => {
    if (typeof v.value !== 'string' || !Object.hasOwn(demo.sources ?? {}, v.source))
      fail(`site-src/bulma-demo.json: every value needs a source named under "sources" (${JSON.stringify(v)})`)
    if (v.source === 'site-proposal' && /^pending/.test(demo.checked ?? 'pending'))
      fail(`site-src/bulma-demo.json: ${v.value} is the site's proposal and Bulma has not checked it yet`)
    return v.value
  })
  // the site's own words in the pictures: the panels' numbered labels and an empty days cell
  const OWN_WORDS = new Set(['1 · The investor', '2 · The lead', '3 · The deal', '—'])
  const leaves = (frag) =>
    [...frag.replace(/<small>([\s\S]*?)<\/small>/g, '</x><x>$1</x><x>').matchAll(/>([^<>]+)</g)]
      .map((m) => norm(plain(m[1])))
      .filter(Boolean)
      .flatMap((t) => (OWN_WORDS.has(t) ? [] : t.split(' · ')))
  const scene = /<figure class="scene[^"]*"[\s\S]*?<figcaption/.exec(page)?.[0] ?? ''
  if (!scene) fail('/bulma/: no hero picture')
  const pictures = [...page.matchAll(illustrationPattern)]
  if (pictures.map((m) => m[1]).join(',') !== 'setup,invite,pay,follow,close')
    fail('/bulma/: expected the setup, invite, pay, follow and close step pictures, in order')
  // plan 46: the closing picture is Bulma's whole task list: each stage's name, whom it waits on in the shipped packs, and a
  // status, in Bulma's order; the stages before the current one are done and the ones after it have not started
  {
    const lib = stripComments(read(join(BULMA, 'src/lib/closingTasks.ts')))
    const web = stripComments(read(join(BULMA, 'src/web/Closing.tsx')))
    const pairs = (body) => Object.fromEntries([...(body ?? '').matchAll(/(\w+):\s*(['"])(.*?)\2/g)].map((m) => [m[1], m[3]]))
    const labels = pairs(/const LABEL[^=]*=\s*\{([\s\S]*?)\}/.exec(lib)?.[1])
    const party = pairs(/const PARTY_WORDS = words\(\{([\s\S]*?)\}\)/.exec(web)?.[1])
    const status = pairs(/const TASK_WORDS = words\(\{([\s\S]*?)\}\)/.exec(web)?.[1])
    const order = [...(/const STAGES\b[^=]*=\s*\[([^\]]*)\]/.exec(lib)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1])
    const packs = readdirSync(join(BULMA, 'packs')).filter((d) => existsSync(join(BULMA, 'packs', d, 'pack.json')))
    const waits = packs.map((d) => {
      const found = []
      const look = (o) => {
        if (!o || typeof o !== 'object') return
        if (order.length && order.every((s) => o[s]?.waiting_on)) found.push(order.map((s) => o[s].waiting_on).join())
        Object.values(o).forEach(look)
      }
      look(JSON.parse(read(join(BULMA, 'packs', d, 'pack.json'))))
      return found.join(';')
    })
    if (order.length !== 5 || !waits.length || new Set(waits).size !== 1 || waits[0].split(',').length !== 5)
      fail("/bulma/: cannot read one closing task list from Bulma's source and shipped packs")
    else {
      const now = order.indexOf('payout')
      const want = [
        'Closing tasks',
        ...order.flatMap((s, i) => [labels[s], 'Waits on', party[waits[0].split(',')[i]], i < now ? status.done : i === now ? status.current : status.waiting]),
      ]
      const got = leaves((pictures.find((m) => m[1] === 'close')?.[0] ?? '').replace(/aria-label="[^"]*"/, '')).map((t) => t.replace(/\u2019/g, "'"))
      if (want.some((w) => !w) || got.join(' | ') !== want.join(' | '))
        fail(`/bulma/: the closing picture is not Bulma's task list\n  expected: ${want.join(' | ')}\n  actual:   ${got.join(' | ')}`)
    }
  }
  const unbacked = new Set()
  for (const frag of [scene, ...pictures.map((m) => m[0].replace(/aria-label="[^"]*"/, ''))])
    for (const t of leaves(frag)) if (!ui.has(t) && !demoValues.includes(t)) unbacked.add(t)
  if (unbacked.size)
    fail(`/bulma/: ${unbacked.size} words in the pictures are neither Bulma on-screen text nor its demo data (R5): ${[...unbacked].join(' | ')}`)
  // each demo value sits where it belongs: with its label or row, as many times as listed, and nowhere else (audit 2026-11-20 K3)
  const pictureText = [scene, ...pictures.map((m) => m[0])]
    .map((f) => plain(f.replace(/aria-label="[^"]*"/g, '').replace(/<[^>]+>/g, ' ')))
    .join(' ')
    .replace(/\s+/g, ' ')
  const count = (hay, needle) => hay.split(needle).length - 1
  for (const v of demo.values ?? []) {
    if (!Array.isArray(v.shown)) continue
    for (const place of new Set(v.shown))
      if (count(pictureText, place) !== v.shown.filter((p) => p === place).length)
        fail(`/bulma/: the pictures must show "${place}" ${v.shown.filter((p) => p === place).length} time(s)`)
    const word = new RegExp(`(?<![\\w.,£-])${esc(v.value)}(?![\\w.,-]*\\d)`, 'g')
    // single digits (days) are held by their row; panel numbers such as "1 · The investor" use them too
    if (v.value.length > 2 && (pictureText.match(word) ?? []).length !== v.shown.length)
      fail(`/bulma/: ${v.value} appears in the pictures outside its places (${v.shown.join('; ')})`)
  }
  // the pictures' descriptions for screen readers name no figure the picture does not show
  const shown = [scene, ...pictures.map((m) => m[0])].map((f) => plain(f.replace(/aria-label="[^"]*"/g, ''))).join(' ')
  const described = [...page.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ') + plain(/<figcaption[\s\S]*?<\/figcaption>/.exec(page)?.[0] ?? '')
  for (const [n] of described.matchAll(/£?\d+(?:[.,]\d+)*/g))
    if (!shown.includes(n)) fail(`/bulma/: a picture's description names ${n}, which the picture does not show`)
  // why trust it: every figure is in the release's notes, and so is the sentence under a figure that is a word
  const trust = /<section class="trust" id="trust"[\s\S]*?<\/section>/.exec(page)?.[0] ?? ''
  const facts = [...trust.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [norm(plain(m[1])), norm(plain(m[2]))])
  const notesText = norm(plain(bulmaMeasuredNotes.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')))
  if (facts.length < 3 || facts.length > 4) fail(`/bulma/: why trust it has ${facts.length} figures, expected 3 or 4`)
  for (const [figure, under] of facts)
    // plan 43: a sentence may leave out the notes' "with fictional data" (said once on /policy/), and nothing else
    if (
      /\d/.test(figure)
        ? !bulmaBacked(figure, under, bulmaMeasuredNotes)
        : ![notesText, notesText.replace(/ with fictional data/g, '')].some((t) => t.includes(under))
    )
      fail(`/bulma/ trust figure ${figure}: no line of the v${bulmaMeasuredVersion} section of Bulma's release notes has it with what it measures`)
  // Limits: each sentence is Bulma's own, from its README or English docs at the pin
  // whole sentences only, so a fragment that drops a negation ("holds shares or runs a wallet.") does not pass
  const own = new Set(
    [join(BULMA, 'README.md'), ...walk(join(BULMA, 'docs/en')).filter((f) => f.endsWith('.md'))]
      .map(read)
      .join('\n')
      .replace(/\*\*|`/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .split('\n')
      .map((l) => norm(plain(l.replace(/^\s*(?:[-*>#|]+|\d+\.)\s*/, '').replace(/\s*\|\s*/g, ' | '))))
      .flatMap((l) => l.split(/(?<=[.!?])\s+|\s\|\s/))
      .map(norm),
  )
  const limits = /<dl class="risks__list">[\s\S]*?<\/dl>/.exec(page)?.[0] ?? ''
  const rows = [...limits.matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((m) => norm(plain(m[1])))
  if (rows.length < 5 || rows.length > 6) fail(`/bulma/: Limits has ${rows.length} rows, expected 5 or 6`)
  for (const row of rows) for (const t of row.split(/(?<=\.)\s+/)) if (!own.has(t)) fail(`/bulma/ Limits: "${t}" is not a sentence of Bulma's README or docs`)
  // FAQ: only the current release and Apache-2.0 are numbers
  // the entity answer quotes Bulma's investor guide (docs/en/use/investor-guide.md, section 4); its 25% is allowed only there (audit R2)
  const entityPeople =
    'A company or trust also lists its people: directors, anyone with a share over 25% or in control, and whoever acts for it. Each beneficial owner confirms their details through their own link.'
  if (!read(join(BULMA, 'docs/en/use/investor-guide.md')).replace(/\s+/g, ' ').includes(entityPeople))
    fail(`Bulma's investor guide no longer says: ${entityPeople}`)
  faqOf('/bulma/', 'bfaq', [bulmaVersion, '2.0'], 12, true, { 'bfaq-entity': entityPeople })
  // every other figure on the page is in this inventory
  // numbering is left out by element (step eyebrows and the server list), not allowed everywhere; a figure such as
  // "301 / 301" is allowed number by number
  const allowed = new Set(['2.0', bulmaVersion, bulmaMeasuredVersion, ...facts.flatMap(([f]) => [f, ...(f.match(/\d+(?:[.,]\d+)*/g) ?? [])])])
  const rest = plain(
    page
      .replace(/<p class="eyebrow">Step [1-5] · /g, '<p class="eyebrow">')
      .replace(/<span class="built__n">0[1-4]<\/span>/g, ' ')
      .replace(illustrationPattern, ' ')
      .replace(/<figure class="scene[\s\S]*?<\/figure>/, ' ')
      .replace(/<section class="faq"[\s\S]*?<\/section>/, ' ')
      .replace(/<head>[\s\S]*?<\/head>/, ' '),
  )
  for (const [n] of rest.matchAll(/£?\d+(?:[.,]\d+)*(?:m|bn|%)?/g)) if (!allowed.has(n)) fail(`/bulma/: figure ${n} is not in the inventory of backed figures`)
  for (const [m] of plain(page).matchAll(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|fifty|hundred)\s+(years?|months?|weeks?|days?|hours?|minutes?|per ?cent|times)\b/gi,
  ))
    fail(`/bulma/: "${m}" is a figure written out; figures need a backed number`)
}

// ---- K3 for the whole text: every figure on / and /trunks/ is in an inventory with its source ----
// (quoted UI text is checked by K4; spelled-out amounts of time or shares are not allowed at all)
{
  const figures = (h) =>
    plain(
      h
        .replace(illustrationPattern, ' ')
        .replace(/&ldquo;[\s\S]*?&rdquo;/g, ' ')
        .replace(/&#\d+;/g, ' '),
    ).matchAll(/£?\d+(?:[.,]\d+)*(?:m|bn|%)?/g)
  const numbering = ['01', '02', '03', '04', '05', '06', '1', '2', '3', '4']
  const names = {
    365: 'Microsoft 365',
    103: 'MT103',
    '008': 'pacs.008',
    '2.0': 'Apache-2.0',
    [trunksVersion]: 'the current release',
    [trunksMeasuredVersion]: 'the measured release',
  }
  // Each trust value is already parsed and validated against its current release metric above.
  const releaseFigureNumbers = new Set(Object.values(trunksTrust).flatMap((value) => value.split(' / ')))
  const INBOX_FIGURES = { 126: /held-out set of 126 emails/, 5.5: /Claude Opus 5\.5/ }
  // the kinds of email block's counts are checked against the configuration above, so its numbers are left out here
  for (const [n] of figures(html['/trunks/'].replace(/<div class="kinds" id="case-categories">[\s\S]*?\n {8}<\/div>\n/, ' '))) {
    if (numbering.includes(n) || names[n]) continue
    if (['£41.3m', '68%', '2025', '2026'].includes(n)) continue // the problem section's report figures, checked above
    if (releaseFigureNumbers.has(n)) continue
    if (INBOX_FIGURES[n]) {
      if (!INBOX_FIGURES[n].test(measuredInboxNotes)) fail(`/trunks/: figure ${n} is no longer in Trunks CHANGELOG.md`)
      continue
    }
    fail(`/trunks/: figure ${n} is not in the inventory of backed figures`)
  }
  const gotenNotes = read(join(GOTEN, 'docs/RELEASE_NOTES.md'))
  // Bulma's column shows a figure from its page's trust section, backed by its notes there (the /bulma/ checks)
  const bulmaFacts = [
    ...(/<section class="trust" id="trust"[\s\S]*?<\/section>/.exec(html['/bulma/'])?.[0] ?? '').matchAll(/<dt>([^<]*\d[^<]*)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g),
  ].map((m) => [m[1], plain(m[2])])
  const bulmaFigures = bulmaFacts.map(([f]) => f)
  const MODULE_PROOF = {
    bulma: {
      figure: bulmaFigures[0],
      release: bulmaMeasuredVersion,
      latest: bulmaLatest ?? { version: `v${bulmaVersion}`, date: 'unknown' },
    },
    // Goten's figure is restated by v1.6.0 (its calculations changed, so nothing older can stand for it);
    // if a later release only says the calculations are unchanged, keep release here and the column says "measured on"
    goten: {
      figure: '3,000',
      release: '1.6.0',
      latest: releasesOf(gotenNotes)[0],
    },
    trunks: {
      figure: trunksTrust.high,
      release: trunksMeasuredVersion,
      latest: releasesOf(trunksNotesRaw)[0],
    },
  }
  // "measured on" an older release holds only while every later release says its calculations are unchanged
  for (const r of releasesOf(gotenNotes)) {
    if (r.version === `v${MODULE_PROOF.goten.release}`) break
    if (!/(?<!\b[Oo]ther )\b[Cc]alculations\b(?:(?!\bchanged\b)[^.;])*\bunchanged\b/.test(releaseSection(gotenNotes, r.version.slice(1))))
      fail(
        `Goten ${r.version}: its notes do not say the calculations are unchanged, so the figure measured on v${MODULE_PROOF.goten.release} cannot be quoted for it`,
      )
  }
  if (MODULE_PROOF.trunks.latest.version !== `v${trunksVersion}`) fail('Trunks: the newest release in CHANGELOG.md is not the package version')
  const modules = [...html['/'].matchAll(/<article class="module module--([a-z]+)"[^>]*>([\s\S]*?)<\/article>/g)]
  if (modules.map((m) => m[1]).join(',') !== 'bulma,goten,trunks') fail('/: expected Bulma, Goten and Trunks module columns, in that order')
  // plan 41: the overview shows each module, not its detail: its name leading to its page, its kind, who it is for, the release
  // (plan 36 C2: the newest in its notes, with its date, leading to the changelog), where it runs, and its code. The figures
  // and what each module does live on the module pages, where they are checked against the release notes
  const CARD = {
    bulma: ['SPV Workspace', 'For syndicate leads and invited investors.', 'Runs on your server', 'https://github.com/vegeta-labs/bulma'],
    goten: ['Deal Calculations', 'For SPV and syndicate operations teams.', 'Runs in your browser', 'https://github.com/vegeta-labs/goten'],
    trunks: ['Operations Inbox', 'For SPV and syndicate operations teams.', 'Runs on your server', 'https://github.com/vegeta-labs/trunks'],
  }
  for (const [, mod, body] of modules) {
    const want = MODULE_PROOF[mod]
    const [type, who, runs, code] = CARD[mod] ?? []
    const name = mod[0].toUpperCase() + mod.slice(1)
    const card = [
      `<h3 class="module__name"><a href="/${mod}/">${name}</a></h3>`,
      `<p class="module__type">${type}</p>`,
      `<p class="module__version"><a href="/changelog/">${want?.latest.version} · ${want?.latest.date}</a></p>`,
      `<p class="module__lede">${who}</p>`,
      `<p class="module__runs">${runs}</p>`,
      // plan 42 D2: a module drawn on /demos/ also leads to its demo
      `<p class="fact__links"><a href="/${mod}/">How it works <span class="arrow" aria-hidden="true">→</span></a>${DEMO_MODULES.includes(mod) ? `<a href="/demos/${mod}/">See the demo <span class="arrow" aria-hidden="true">→</span></a>` : ''}<a href="${code}">Code <span class="arrow" aria-hidden="true">→</span></a></p>`,
    ].join('')
    if (flatTags(body).trim() !== flatTags(card))
      fail(
        `/: the ${mod} column must be its name, kind, audience, ${want?.latest.version} · ${want?.latest.date} with where it runs, and its code, nothing else (plan 41)`,
      )
  }
  // plan 39: Bulma is released, so nothing on / says it is in development
  if (/modnext|In development|Not released yet/.test(html['/'])) fail('/: a released module is not shown as in development')
  // plan 41 (owner 2026-11-21): Where it fits is one bar per module across the four stages, each stage named for screen readers
  // (the tag is shown on phones). The bars must match what each module has released (Bulma's closing since v0.3.0).
  // Change a row here only when that module's release notes do
  const FX_STAGES = ['Raise', 'Pay', 'Close', 'Exit']
  const FX_BARS = [
    'bulma|Raise:Deal set-up, invitations, commitments, signing|Pay:Payment instructions, money received|Close:Final amounts, investment certificates',
    'goten|Pay:Payment reconciliation|Close:Closing allocation|Exit:Exit distribution',
    'trunks|Raise:KYC documents, signing invitations|Pay:Payment queries, proofs of payment|Close:Withdrawals, closing confirmations|Exit:Distribution questions, tax certificates',
  ]
  const fits = /<section class="fx" id="fits"[\s\S]*?<\/section>/.exec(html['/'])?.[0] ?? ''
  if (!fits) fail('/: Where it fits is missing (plan 41)')
  if (/<small\b/.test(fits)) fail('/: a Where it fits bar carries a note; bars name what each module does, nothing more (plan 41)')
  if (
    FX_STAGES.map((n, i) => `<p class="fx__head" aria-hidden="true"><i>0${i + 1}</i>${n}</p>`).join() !==
    [...fits.matchAll(/<p class="fx__head"[^>]*>[\s\S]*?<\/p>/g)].map((m) => flatTags(m[0])).join()
  )
    fail('/: Where it fits heads its columns Raise, Pay, Close, Exit (plan 41)')
  const bars = [...fits.matchAll(/<p class="fx__bar fx__bar--(\w+) fx__span--(\d)-(\d)">([\s\S]*?)<\/p>/g)]
  const barText = bars.map(([, mod, , , body]) => {
    const flat = flatTags(body).trim()
    const cells = [...flat.matchAll(/<span><b class="fx__tag sr-only">(\w+)<\/b>(.*?)<\/span>/g)]
    if (flat !== cells.map((c) => c[0]).join('')) fail(`/: a ${mod} bar of Where it fits holds something other than its stages`)
    return [mod, ...cells.map(([, stage, text]) => `${stage}:${text.trim()}`)].join('|')
  })
  if (barText.join('\n') !== FX_BARS.join('\n')) fail('/: the bars of Where it fits are not the released ones (plan 41)')
  for (const [, mod, from, to, body] of bars) {
    const stages = [...body.matchAll(/fx__tag sr-only">(\w+)</g)].map((m) => FX_STAGES.indexOf(m[1]))
    if (+from !== stages[0] + 1 || +to !== stages.at(-1) + 2 || stages.some((n, i) => n !== stages[0] + i))
      fail(`/: a ${mod} bar of Where it fits does not span the stages it names (plan 41)`)
  }
  if (/\d/.test(plain(fits.replace(/<p class="fx__head"[\s\S]*?<\/p>/g, '')))) fail('/: Where it fits shows no figures besides its stage numbers')
  // each module's name comes before its bars, in the order of the bars, and nothing else is styled as a bar
  const fxNames = { bulma: 'Bulma', goten: 'Goten', trunks: 'Trunks' }
  const fxOrder = [...fits.matchAll(/<p class="fx__name fx__name--(\w+)">([^<]*)<\/p>|class="fx__bar fx__bar--(\w+)/g)].map((m) =>
    m[1] ? `${m[1]}=${m[2]}` : m[3],
  )
  const wantOrder = FX_BARS.map((b) => b.split('|')[0]).flatMap((mod, i, all) => (all[i - 1] === mod ? [mod] : [`${mod}=${fxNames[mod]}`, mod]))
  if (fxOrder.join() !== wantOrder.join() || (fits.match(/class="[^"]*\bfx__bar\b(?!-)/g) ?? []).length !== bars.length)
    fail('/: Where it fits names each module before its bars, Bulma, Goten, Trunks (plan 41)')
  // the reel button's running time is checked against the film itself (plan 32)
  const withoutModules = modules.reduce((h, m) => h.replace(m[0], ''), html['/']).replace(/<span class="reel__t">\d+:\d\d<\/span>/, '')
  for (const [n] of figures(withoutModules)) {
    if (numbering.includes(n) || names[n]) continue
    fail(`/: figure ${n} is not in the inventory of backed figures`)
  }
  const stamp = (r) => [r.version.slice(1), ...r.date.split('-')]
  const OWN = {
    bulma: [MODULE_PROOF.bulma.figure, bulmaVersion, ...stamp(MODULE_PROOF.bulma.latest)],
    goten: ['3,000', MODULE_PROOF.goten.release, ...stamp(MODULE_PROOF.goten.latest)],
    trunks: [...trunksTrust.high.split(' / '), trunksVersion, trunksMeasuredVersion, ...stamp(MODULE_PROOF.trunks.latest)],
  }
  for (const [, mod, body] of modules)
    for (const [n] of figures(body))
      if (!numbering.includes(n) && !(OWN[mod] ?? []).includes(n)) fail(`/: figure ${n} in the ${mod} column is not that module's figure`)
  for (const url of ['/', '/trunks/'])
    for (const [m] of plain(html[url]).matchAll(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|fifty|hundred)\s+(years?|months?|weeks?|days?|hours?|minutes?|per ?cent|times)\b/gi,
    ))
      fail(`${url}: "${m}" is a figure written out; figures need a backed number`)
}

// ---- K7, K8: /trunks/demo/ and /bulma/demo/ are exactly their locked packages ----
// A Bulma pack built from a development commit (bulma-demo.lock "dev": true, scripts/bulma-demo.mjs) is accepted here so the
// Demos page can be built against it; the public snapshot refuses it
const checkPack = (mod, DEMO) => {
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
  const lock = JSON.parse(read(`${mod}-demo.lock`))
  // plan 50: Bulma's pack may stay at an earlier public release when the lock says why ("kept"); that release must have its
  // own section in the release notes at bulma.ref, and every BU- reference on the site must come from this pack (below)
  const kept = mod === 'bulma' && typeof lock.kept === 'string' && lock.kept.trim() !== '' && !lock.dev
  if (kept && !releaseSection(bulmaNotesRaw, lock.version))
    fail(`bulma-demo.lock keeps v${lock.version}, which has no section in the release notes at bulma.ref`)
  const ref = kept ? lock.commit : read(`${mod}.ref`).trim()
  if (lock.commit !== ref && !lock.dev) fail(`${mod}-demo.lock is for ${lock.commit}, ${mod}.ref is ${ref}`)
  const files = walk(DEMO)
    .map((f) => relative(DEMO, f))
    .sort()
  const want = [...Object.keys(lock.files), 'MANIFEST.sha256'].sort()
  for (const e of readdirSync(join(SITE, mod))) if (e.startsWith('.')) fail(`site/${mod}/${e}: a hidden file or directory would be published`)
  if (files.join('|') !== want.join('|')) fail(`/${mod}/demo/: files differ from ${mod}-demo.lock (${files.length} vs ${want.length})`)
  for (const [f, h] of Object.entries(lock.files))
    if (existsSync(join(DEMO, f)) && sha(join(DEMO, f)) !== h) fail(`/${mod}/demo/${f} differs from ${mod}-demo.lock`)
  if (existsSync(join(DEMO, 'MANIFEST.sha256')) && sha(join(DEMO, 'MANIFEST.sha256')) !== lock.manifest_sha256)
    fail(`/${mod}/demo/MANIFEST.sha256 differs from ${mod}-demo.lock`)
  const info = JSON.parse(read(join(DEMO, 'snapshot-info.json')))
  if ((info.commit !== ref && !lock.dev) || info.commit !== lock.commit || info.version !== lock.version)
    fail(`/${mod}/demo/snapshot-info.json does not match ${mod}.ref and the lock`)
  const index = read(join(DEMO, 'index.html'))
  if (!/<meta name="robots" content="noindex"/.test(index)) fail(`/${mod}/demo/: index.html has no noindex`)
  for (const [, attrs, body] of index.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi))
    if (body.trim() || !/\bsrc="\.\/[^"]+"/.test(attrs)) fail(`/${mod}/demo/: a script that is inline or not from the demo directory`)
  if (/<style\b|\sstyle\s*=|\son[a-z]+\s*=/i.test(index)) fail(`/${mod}/demo/: inline style or event handler in index.html`)
  const snap = read(join(DEMO, 'data/snapshot.js'))
  for (const [email] of snap.matchAll(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g))
    if (!/\.(example|invalid)$/.test(email)) fail(`/${mod}/demo/ snapshot: e-mail address ${email} is not .example or .invalid (reserved names)`)
  for (const [re, what] of [
    [/Bearer\s+[\w-]/, 'a bearer token'],
    [/sk-ant-|-----BEGIN [A-Z ]*PRIVATE KEY/, 'a key'],
    [/"csrf":"(?!demo-csrf-\d+")[^"]/, 'a CSRF token'], // Bulma's pack carries placeholders demo-csrf-N
    [/"(password|passwordHash|secret|token)":"[^"]/i, 'a credential'],
    ...PRIVATE_TERMS,
  ])
    if (re.test(snap)) fail(`/${mod}/demo/ snapshot contains ${what}`)
}
checkPack('trunks', DEMO)
if (existsSync('bulma-demo.lock')) {
  checkPack('bulma', join(SITE, 'bulma/demo'))
  // plan 50 §5: a payment reference shown anywhere on the site is one the locked Bulma pack holds (no reference from another run)
  const packRefs = new Set(read(join(SITE, 'bulma/demo/data/snapshot.js')).match(/\bBU-[A-Z0-9]{6}\b/g) ?? [])
  for (const f of walk(SITE).filter((f) => /\.(html|json|vtt|md|js|mjs)$/.test(f) && !/^site\/(bulma|trunks)\/demo\//.test(relative('.', f))))
    for (const r of new Set(read(f).match(/\bBU-[A-Z0-9]{6}\b/g) ?? []))
      if (!packRefs.has(r)) fail(`${relative('.', f)}: payment reference ${r} is not in the locked Bulma pack`)
} else if (existsSync(join(SITE, 'bulma/demo'))) fail('site/bulma/demo/ exists without bulma-demo.lock (install it with scripts/bulma-demo.mjs)')

// the served script is the current build, and small
const dir = mkdtempSync(join(tmpdir(), 'site-check-'))
try {
  execFileSync('npx', ['--no-install', 'rolldown', 'site-src/site.js', '-f', 'iife', '-m', '-o', join(dir, 'site.js')], { stdio: 'pipe' })
  if (read(join(dir, 'site.js')) !== read(join(SITE, 'site.js'))) fail('site/site.js is not the current build of site-src/site.js (run npm run site:build)')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
const gz = gzipSync(readFileSync(join(SITE, 'site.js'))).length
// 6 KB until 2026-11-27; plan 44 adds the articles' way back (owner: return to where you came from), so 6.25 KB
if (gz > 6400) fail(`site/site.js is ${gz} bytes gzip, over 6.25 KB`)

// plan 44: /explore/ and the function's catalog are what scripts/build-explore.mjs makes; its script is the current build, ≤ 3 KB gzip
{
  let built
  try {
    built = renderExplore({ site: SITE })
  } catch (e) {
    fail(`/explore/: ${e.message}`)
  }
  if (built) {
    const bare = (h) => h.replace(/\s+/g, '')
    if (bare(html[EXPLORE]) !== bare(built.html))
      fail(`${EXPLORE}: not what scripts/build-explore.mjs makes (run it after the other generators, then Prettier)`)
    if (!existsSync(join(SITE, 'api/_catalog.mjs')) || read(join(SITE, 'api/_catalog.mjs')) !== built.catalog)
      fail('site/api/_catalog.mjs: not what scripts/build-explore.mjs makes')
  }
  // plan 51 C: the glossary lists exactly site-src/glossary.json; each term links to an article section that exists, and its
  // sources are on the same list of primary sites as the articles'
  {
    const g = JSON.parse(read('site-src/glossary.json'))
    const page = html[BLOG_GLOSSARY]
    const dts = [...page.matchAll(/<dt>([^<]*)/g)].map((m) =>
      m[1]
        .trim()
        .replace(/&#39;|&rsquo;/g, "'")
        .replace(/&amp;/g, '&'),
    )
    if (JSON.stringify(dts) !== JSON.stringify(g.terms.map((t) => t.term))) fail(`${BLOG_GLOSSARY}: the terms are not site-src/glossary.json's, in order`)
    if (JSON.stringify(g.terms.map((t) => t.term.toLowerCase())) !== JSON.stringify(g.terms.map((t) => t.term.toLowerCase()).sort()))
      fail('site-src/glossary.json: terms are not in A–Z order')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.checked)) fail('site-src/glossary.json: checked is not a date')
    for (const t of g.terms) {
      const target = `/blog/${t.article}/`
      if (!EDU_URLS.includes(target)) fail(`${BLOG_GLOSSARY}: ${t.term} links to ${target}, which is not an article`)
      else if (t.anchor && !idsOf(html[target]).includes(t.anchor)) fail(`${BLOG_GLOSSARY}: ${t.term} links to #${t.anchor}, which ${target} does not have`)
      if (!page.includes(`href="${target}${t.anchor ? '#' + t.anchor : ''}"`)) fail(`${BLOG_GLOSSARY}: ${t.term} has no link to its article`)
      if (!['UK', 'US', 'General'].includes(t.where)) fail(`site-src/glossary.json: ${t.term}: where is UK, US or General`)
      for (const u of t.sources ?? [])
        if (!EDU_SOURCES.test(u) && !u.startsWith('https://vegeta-ops.vercel.app/blog/'))
          fail(`site-src/glossary.json: ${t.term}: source ${u} is not on the list of primary sites`)
    }
  }
  // owner 2026-11-27: every blog page (index, topics, product stories, articles) is in the catalog, so a new article cannot be left out;
  // form entries render as form links whatever their url says (Codex 2026-11-27), and urls are compared as written: the catalog uses canonical addresses
  const listed = new Set(
    Object.values(JSON.parse(read('site-src/explore.json')).entries)
      .filter((e) => !e.form)
      .map((e) => e.url),
  )
  // redesign R5: and every module page, demo and docs landing page (the module column rows)
  const MODULE_PAGES = ['/bulma/', '/goten/', '/trunks/', '/bulma/demo/', '/trunks/demo/', '/demos/', ...DEMO_MODULES.map((m) => `/demos/${m}/`), '/docs/']
  for (const url of [...BLOGS, ...MODULE_PAGES, ...DOCS_SPEC.products.map((p) => `/docs/${p.id}/`)])
    if (!listed.has(url)) fail(`site-src/explore.json: ${url} is not in the Explore catalog`)
  const out = mkdtempSync(join(tmpdir(), 'site-check-'))
  try {
    execFileSync('npx', ['--no-install', 'rolldown', 'site-src/explore.js', '-f', 'iife', '-m', '-o', join(out, 'explore.js')], { stdio: 'pipe' })
    if (read(join(out, 'explore.js')) !== read(join(SITE, 'explore.js')))
      fail('site/explore.js is not the current build of site-src/explore.js (run npm run site:build)')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
  const egz = gzipSync(readFileSync(join(SITE, 'explore.js'))).length
  if (egz > 3072) fail(`site/explore.js is ${egz} bytes gzip, over 3 KB`)
}

// R14: step cards are set in type; obsolete video assets must not return. Allowed: the closing section's loop, the film, the blog's figure loops.
const BLOG_LOOPS = ['reconciliation', 'closing', 'exit', 'inbox', 'verification']
const ALLOWED_CLIPS = [
  join('img', 'valley-loop.mp4'),
  join('media', 'goten-film.mp4'),
  join('media', 'trunks-film.mp4'),
  join('media', 'bulma-film.mp4'),
  join('media', 'bulma-closing-film.mp4'),
  join('media', 'vegeta-film-wide.mp4'),
  join('media', 'vegeta-film.mp4'),
  join('media', 'vegeta-loop.mp4'),
  ...BLOG_LOOPS.map((n) => join('media', 'blog', n + '.mp4')),
  ...EDUCATION.articles
    .flatMap((a) => [a.hero.film ? `${a.slug}-film` : a.slug, ...(a.figures ?? []).map((_, i) => `${a.slug}-${i + 1}`)])
    .map((n) => join('media', 'blog', 'edu', n + '.mp4')),
]
const clips = walk(SITE).filter((f) => f.endsWith('.mp4') && !ALLOWED_CLIPS.includes(relative(SITE, f)))
if (clips.length) fail('obsolete step clips remain: ' + clips.map((f) => relative(SITE, f)).join(', '))

// ---- Plan 26: the education articles. Each has its own figure; the media match their reviewed manifest; the pages stay plain pages. ----
{
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
  const dir = join(SITE, 'media', 'blog', 'edu')
  const { files: manifest, specs } = JSON.parse(read('site-src/education-figures.json'))
  const pages = JSON.parse(read('site-src/education-pages.json'))
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const topicPage = (a) => html[`/blog/${EDUCATION.categories.find((c) => c.id === a.category).anchor}/`].replace(/\s+/g, ' ')
  const figuresOf = (a) => (a.figures ?? []).map((_, i) => `${a.slug}-${i + 1}`)
  const want = EDUCATION.articles
    .flatMap((a) => [
      `${a.slug}.webp`,
      `${a.slug}-card.webp`,
      `${a.slug}-share.jpg`,
      ...(a.hero.film ? [`${a.slug}-film.mp4`, `${a.slug}-film.vtt`] : [`${a.slug}.mp4`]),
      ...figuresOf(a).flatMap((n) => [`${n}.webp`, `${n}.mp4`]),
    ])
    .sort()
  const have = existsSync(dir) ? readdirSync(dir).sort() : []
  if (JSON.stringify(have) !== JSON.stringify(want)) fail('education: site/media/blog/edu does not match the articles')
  if (JSON.stringify(Object.keys(manifest).sort()) !== JSON.stringify(want)) fail('education: the figure manifest does not match the articles')
  for (const f of have) {
    if (manifest[f] !== sha(join(dir, f))) fail(`education: ${f} changed after its review`)
    if (f.endsWith('.mp4') && statSync(join(dir, f)).size > (f.endsWith('-film.mp4') ? 7.5e6 : 1.5e6)) fail(`education: ${f} is too large`)
    if (f.endsWith('.vtt') && (!read(join(dir, f)).startsWith('WEBVTT\n') || (read(join(dir, f)).match(/ --> /g) ?? []).length < 3))
      fail(`education: ${f} is not a WebVTT file with captions`)
    if (f.endsWith('-film.mp4')) {
      const start = readFileSync(join(dir, f)).subarray(0, 200000).toString('latin1')
      if (start.slice(4, 8) !== 'ftyp' || !start.includes('moov') || !start.includes('soun') || !start.includes('vide'))
        fail(`education: ${f} is not a film with picture and sound`)
    }
  }
  if (new Set(EDUCATION.articles.map((a) => a.hero.art)).size !== EDUCATION.articles.length) fail('education: two articles share a scene')
  for (const a of EDUCATION.articles) {
    const url = `/blog/${a.slug}/`
    const page = html[url].replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ')
    const want = pages[a.slug]
    if (!want) {
      fail(`${url}: not in site-src/education-pages.json`)
      continue
    }
    const body = /<article class="article">([\s\S]*)<\/article>/.exec(page)?.[1] ?? ''
    if (/mailto:|@/.test(body)) fail(`${url}: no email address in the article`)
    if (digest(html[url]) !== want.digest) fail(`${url}: the article text changed after its review`)
    if (JSON.stringify(labelsIn(html[url])) !== JSON.stringify(want.labels)) fail(`${url}: a figure's description changed after its review`)
    if (
      specs[a.slug] !==
      createHash('sha256')
        .update(JSON.stringify({ hero: a.hero, figures: a.figures ?? [] }))
        .digest('hex')
    )
      fail(`${url}: the figures were not rendered from the current specification`)
    const figure = `<figure class="article__media"> ?<video data-ambient muted loop playsinline preload="none" width="904" height="946" tabindex="-1" poster="/media/blog/edu/${a.slug}\\.webp" aria-label="[^"]{20,}" ?> ?<source src="/media/blog/edu/${a.slug}\\.mp4" type="video/mp4" ?/> ?</video> ?</figure>`
    const film = `<figure class="article__media"> ?<video data-captions="/media/blog/edu/${a.slug}-film\\.vtt" data-film controls playsinline preload="none" width="864" height="1080" poster="/media/blog/edu/${a.slug}\\.webp" aria-label="[^"]{20,}" ?> ?<source src="/media/blog/edu/${a.slug}-film\\.mp4" type="video/mp4" ?/> ?</video> ?</figure>`
    if (!new RegExp(a.hero.film ? film : figure).test(body)) fail(`${url}: its figure is missing or broken`)
    for (const n of figuresOf(a)) {
      const inner = `<figure class="article__media article__media--wide"> ?<video data-ambient muted loop playsinline preload="none" width="904" height="702" tabindex="-1" poster="/media/blog/edu/${n}\\.webp" aria-label="[^"]{20,}" ?> ?<source src="/media/blog/edu/${n}\\.mp4" type="video/mp4" ?/> ?</video> ?</figure>`
      if (!new RegExp(inner).test(body)) fail(`${url}: figure ${n} is missing or broken`)
    }
    if (!isDate(a.updated ?? EDUCATION.updated)) fail(`${url}: the update date is not a real day written like 7 November 2026`)
    if (
      !body.includes(`<p class="article__date"> Updated ${a.updated ?? EDUCATION.updated} </p>`) &&
      !body.includes(`<p class="article__date">Updated ${a.updated ?? EDUCATION.updated}</p>`)
    )
      fail(`${url}: no update date`)
    if (!new RegExp(`<h1 class="article__title"> ?${escapeRe(want.title)} ?</h1>`).test(body)) fail(`${url}: the heading changed`)
    if (!new RegExp(`<p class="article__lede"> ?${escapeRe(want.summary)} ?</p>`).test(body)) fail(`${url}: the summary changed`)
    if (!page.includes(`<title>${want.title} | Vegeta</title>`)) fail(`${url}: the title differs from the heading`)
    if (!page.includes(`<meta name="description" content="${want.summary}" />`)) fail(`${url}: the description differs from the summary`)
    const card = `<a href="${url}" ?> ?<img src="/media/blog/edu/${a.slug}-card\\.webp"[^>]*> ?<h3> ?${escapeRe(want.title)} ?</h3> ?<p> ?${escapeRe(want.summary)} ?</p> ?</a ?>`
    if (!new RegExp(card).test(topicPage(a))) fail(`${a.slug}: its card on the topic page is wrong`)
    const blogCards = html[BLOG_LIST].replace(/\s+/g, ' ')
    const onBlog =
      EDUCATION.start.includes(a.slug) ||
      EDUCATION.articles
        .filter((o) => o.category === a.category)
        .slice(0, 6)
        .includes(a)
    if (
      onBlog &&
      !new RegExp(card.replace('<img src=', '(?:<span class="blogcards__film" ?> ?)?<img src=').replace('> ?<h3>', '> ?(?:</span ?> ?)?<h3>')).test(blogCards)
    )
      fail(`/blog/: the card for ${a.slug} is wrong`)
    if (!page.includes(`<meta property="og:image" content="https://vegeta-ops.vercel.app/media/blog/edu/${a.slug}-share.jpg" />`))
      fail(`${url}: not its own share picture`)
    const next = [...(/<nav class="article__next"[\s\S]*?<\/nav>/.exec(body)?.[0] ?? '').matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    if (
      JSON.stringify(next) !== JSON.stringify((a.next ?? []).map((s) => `/blog/${s}/`)) ||
      new Set(next).size !== 2 ||
      next.includes(url) ||
      next.some((u) => !EDU_URLS.includes(u))
    )
      fail(`${url}: keep-reading links are not the two chosen articles`)
    if (!page.includes(`<link rel="canonical" href="https://vegeta-ops.vercel.app${url}" />`)) fail(`${url}: canonical URL`)
  }
}

// ---- Plan 22: the blog. The worked examples are recomputed with the pinned code; every number readers see is listed. ----
{
  const gbp = (pence) => '£' + (pence / 100).toLocaleString('en-GB')
  const gbp2 = (pence) => '£' + (pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })
  const stored = JSON.parse(read('site-src/blog-example.json'))
  const example = computeExample(GOTEN, TRUNKS)
  if (JSON.stringify(stored) !== JSON.stringify(example))
    fail('blog: site-src/blog-example.json is not what the pinned code computes (node scripts/blog-example.mjs --write)')
  const { goten: g } = example

  // every figure file is bound to this example and these releases
  const manifest = JSON.parse(read('site-src/blog-figures.json'))
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
  if (manifest.example !== sha('site-src/blog-example.json')) fail('blog: the figures were rendered from a different example (scripts/render-blog-figures.py)')
  if (manifest.senzu !== sha('site-src/senzu.json'))
    fail('blog: the figures were rendered from a different site-src/senzu.json (scripts/render-blog-figures.py)')
  // Bulma's figures show its screen words, so moving bulma.ref means rendering them again and checking the words
  if (manifest.gotenRef !== read('goten.ref').trim() || manifest.trunksRef !== read('trunks.ref').trim() || manifest.bulmaRef !== read('bulma.ref').trim())
    fail('blog: the figures were rendered at other releases')
  // the closing figures' words and amounts are read from the text the Demos extraction took from Bulma itself
  if (manifest.closing !== sha('site-src/demos-bulma-close.json')) fail('blog: the closing figures were rendered from a different extraction')
  const handoff = JSON.stringify(JSON.parse(read('site-src/demos-goten.json')).scenes.G21.wide)
  if (manifest.handoff !== createHash('sha256').update(handoff).digest('hex'))
    fail('blog: the closing figures were rendered from a different Goten hand-off screen')
  const figureDir = join(SITE, 'media', 'blog')
  const figureFiles = readdirSync(figureDir)
    .filter((f) => f !== 'edu')
    .sort()
  if (JSON.stringify(figureFiles) !== JSON.stringify(Object.keys(manifest.files).sort())) fail('blog: site/media/blog does not match the figure manifest')
  for (const f of figureFiles) {
    if (manifest.files[f] !== sha(join(figureDir, f))) fail(`blog: ${f} changed after its review`)
    if (f.endsWith('.mp4') && statSync(join(figureDir, f)).size > 1.5e6) fail(`blog: ${f} is over 1.5 MB`)
  }

  const article = (url, { title, summary, film, numbers, figures, phrases }) => {
    const page = html[url]
    const body = /<article class="article">([\s\S]*)<\/article>/.exec(page)?.[1] ?? ''
    if (!body) fail(`${url}: no article`)
    const text = plain(body).replace(/\s+/g, ' ')
    const metaOf = (key) => new RegExp(`<meta\\s+(?:name|property)="${key}"\\s+content="([^"]*)"`).exec(page)?.[1]
    const unquote = (v) => plain(v ?? '')
    if (unquote(/<title>([^<]*)<\/title>/.exec(page)?.[1]) !== `${title} | Vegeta`) fail(`${url}: <title> changed`)
    for (const key of ['og:title', 'twitter:title']) if (unquote(metaOf(key)) !== `${title} | Vegeta`) fail(`${url}: ${key} differs from the title`)
    for (const key of ['description', 'og:description', 'twitter:description'])
      if (unquote(metaOf(key)) !== summary) fail(`${url}: ${key} differs from the summary`)
    for (const key of ['og:image:alt', 'twitter:image:alt']) if (metaOf(key) !== title) fail(`${url}: ${key} is not the article's title`)
    for (const phrase of phrases) if (!text.includes(phrase)) fail(`${url}: "${phrase}" missing`)
    if (/mailto:|@/.test(body)) fail(`${url}: no email address in the article`)
    // figures: exact descriptions, built from the example where they carry its figures
    const seenFigures = [...body.matchAll(/\/media\/blog\/([a-z-]+)\.(?:webp|mp4)/g)].map((m) => m[1])
    for (const [name, description] of Object.entries(figures)) {
      if (!seenFigures.includes(name)) fail(`${url}: figure ${name} missing`)
      const tag = new RegExp(`<(?:img|video)\\b[^>]*/media/blog/${name}\\.webp[^>]*>`).exec(body)?.[0] ?? ''
      const said = /\b(?:alt|aria-label)="([^"]*)"/.exec(tag)?.[1]
      if (plain(said ?? '') !== description) fail(`${url}: the description of ${name} does not match its figures`)
      const loop = BLOG_LOOPS.includes(name)
      if (loop !== /<video\b/.test(tag)) fail(`${url}: ${name} is the wrong kind of figure`)
      if (loop && !new RegExp(`<video\\b[^>]*/media/blog/${name}\\.webp[^>]*>\\s*<source src="/media/blog/${name}\\.mp4"`).test(body))
        fail(`${url}: ${name} plays another figure's loop`)
      if (
        loop &&
        (!/\bdata-ambient\b/.test(tag) || !/\bmuted\b/.test(tag) || !/preload="none"/.test(tag) || /\bautoplay\b/.test(tag) || /\bcontrols\b/.test(tag))
      )
        fail(`${url}: ${name} must be a muted figure loop that loads when visible`)
    }
    // the film: plays when asked, from its own part, with captions
    const video = /<video\b[^>]*\bdata-film\b[^>]*>/.exec(body)?.[0] ?? ''
    if (film) {
      if (!/\bcontrols\b/.test(video) || !/preload="none"/.test(video) || /\bautoplay\b/.test(video))
        fail(`${url}: the film must have controls, preload none, no autoplay`)
      if (!/\baria-label="[^"]+"/.test(video)) fail(`${url}: the film has no accessible name`)
      if (!video.includes(`poster="/media/${film}-film-poster.jpg"`)) fail(`${url}: the film has the wrong poster`)
      if (!body.includes(`<source src="/media/${film}-film.mp4" type="video/mp4"`)) fail(`${url}: the article plays the wrong film`)
      if (!body.includes(`data-captions="/media/${film}-film.vtt"`)) fail(`${url}: the film has no captions`)
    } else if (video) fail(`${url}: a film is on the page but not in its check`)
    // what readers see is held to the same lists
    const seen = [
      text,
      /<title>([^<]*)<\/title>/.exec(page)?.[1] ?? '',
      ...[...body.matchAll(/\b(?:alt|aria-label)="([^"]*)"/g)].map((m) => m[1]),
      ...['description', 'og:title', 'og:description', 'twitter:title', 'twitter:description'].map((key) => metaOf(key) ?? ''),
    ].join(' \n ')
    const updated = /<p class="article__date">Updated (\d{1,2}) [A-Z][a-z]+ (\d{4})<\/p>/.exec(body)?.slice(1) ?? []
    const allowed = new Set([...numbers, ...updated]) // the update date
    for (const [n] of seen.matchAll(/\d[\d,.]*\d|\d/g)) if (!allowed.has(n)) fail(`${url}: number ${n} is not on the checked list`)
    for (const re of [
      /you.re invited/i,
      /\bscreenshots?\b/i,
      /will you join/i,
      /more modules/i,
      /calls that matter/i,
      /money is gone/i,
      /\bcustomers?\b/i,
      /\bfaster\b/i,
      /\d+\s?x\b/i,
      /saves? hours/i,
      /time saved/i,
      /\bdesigned\b/i,
      /\bAI\b/,
    ])
      if (re.test(seen)) fail(`${url}: says ${re}`)
    for (const [re, what] of NO_CLAIMS) if (re.test(seen)) fail(`${url}: mentions ${what} in its text, metadata or figure descriptions`)
    return text
  }

  // Goten (plan 50): the Senzu round from the bank statement to the exit. Every figure is the example the pinned code computes,
  // which scripts/blog-example.mjs has already compared with site-src/senzu.json
  const senzu = JSON.parse(read('site-src/senzu.json'))
  const who = (name) => senzu.investors.find((i) => i.name === name)
  const count = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n)
  const un = g.uncertain
  const candidate = un.before.candidates[0]
  const exactName = senzu.investors.find((i) => i.reference === g.exact.line.reference)?.name
  if (un.before.candidates.length !== 1 || candidate.name !== 'Son Goku' || candidate.reasons.join(', ') !== 'payer name matches, amount matches')
    fail(`blog: Goten no longer suggests only Son Goku, from the payer name and amount: ${JSON.stringify(un.before.candidates)}`)
  if (g.exact.result.status !== 'auto' || un.before.status !== 'suggested' || un.after.status !== 'confirmed' || !g.before.handoffBlocked)
    fail('blog: the Goten example no longer shows an exact match, a suggestion and a confirmation')
  if (g.notInDeal.length !== 2 || g.notInDeal.some((n) => n.before !== 'unmatched' || n.after !== 'rejected'))
    fail('blog: the two lines outside the deal are no longer unmatched, then marked by a person')
  if (!senzu.reconciliation.chase.some((c) => c.id === who('Yamcha').id)) fail('blog: Goten no longer chases Yamcha')
  if (g.close.totals.platformFee?.payer !== 'lead') fail('blog: the lead no longer pays the platform fee')
  const row = (name) => g.close.rows.find((r) => r.name === name)
  const x = g.exit.terms
  const stepNames = ['Return of capital', 'Preferred return (hurdle)', 'Lead catch-up', 'Carried interest split, 80 / 20']
  if (g.duplicate.includes('auto')) fail('blog: Goten now books a suspected duplicate automatically')
  if (g.exit.capital !== g.close.totals.invested) fail('blog: exit capital is not the amount invested')
  if (x.proceeds !== x.exitCosts + g.exit.investorsTotal + g.exit.carry) fail('blog: the exit does not add up')
  const sum = (f) => senzu.investors.reduce((a, i) => a + i[f], 0)
  const price = `£${(senzu.deal.sharePriceMicros / 1e6).toFixed(2)}`
  const feePercent = senzu.deal.leadFee.bps / 100
  const goku = row('Son Goku')
  const yamcha = row('Yamcha')
  const gokuExit = g.exit.rows.find((r) => r.name === 'Son Goku')
  const gotenNumbers = [
    price.slice(1),
    gbp(sum('commitment')),
    String(feePercent),
    gbp(sum('cashDue')),
    ...g.exact.line.reference.match(/\d+/g),
    candidate.score.toFixed(2),
    gbp(un.line.amount),
    gbp(g.before.booked),
    gbp(g.before.unbooked),
    gbp(g.after.booked),
    gbp(who('Yamcha').received),
    gbp(who('Yamcha').cashDue),
    gbp(who('Yamcha').outstanding),
    ...[goku, yamcha].flatMap((r) => [gbp(r.received), gbp(r.fees), gbp(r.invested)]),
    gbp(g.close.totals.investorFees),
    gbp(g.close.totals.invested),
    gbp(g.close.totals.wire),
    gbp(g.close.totals.received),
    gbp(x.proceeds),
    gbp(x.exitCosts),
    gbp2(x.exitCosts),
    String(x.carry.k / 100),
    String(x.carry.h / 100),
    ...g.exit.steps.flatMap((st) => [st.toInvestors, st.toLead].filter(Boolean).map(gbp2)),
    gbp2(g.exit.investorsTotal),
    gbp2(g.exit.carry),
    '80',
    gbp2(gokuExit.distribution),
    '3',
  ].map((n) => n.replace(/^£/, ''))
  article(BLOG_GOTEN, {
    title: 'The money work on an SPV, ready for a person to check',
    summary: 'What Goten prepares at each step of the money work on an SPV, from bank statement to exit, and what a person still decides.',
    film: 'goten',
    numbers: gotenNumbers,
    figures: {
      reconciliation: `Goten reconciliation. ${g.exact.line.payer} is matched to ${exactName} by the reference ${g.exact.line.reference}. ${un.line.payer} has no reference, is suggested as ${candidate.name} with a score of ${candidate.score.toFixed(2)} because the payer name and amount match, and is confirmed by a person.`,
      closing: `Goten closing allocation for ${count(g.close.rows.length)} investors: ${gbp(g.close.totals.received)} cash received, ${gbp(g.close.totals.investorFees)} investor fees, ${gbp(g.close.totals.wire)} to wire to the company.`,
      wrong: 'By hand: a missing reference, a payment made twice, a fee on the wrong base, carry taken before capital.',
      gets: 'Goten, ready to check: ledger, chase emails, closing confirmation, exit split and activity log.',
      person: 'A person still decides uncertain payments, sends every message, gets every consent and makes every wire and refund.',
      exit: `Goten exit distribution: return of capital, preferred return, lead catch-up and carry split, totalling ${gbp2(g.exit.investorsTotal)} to investors and ${gbp2(g.exit.carry)} to the lead.`,
    },
    phrases: [
      `Bulma is leading an SPV into Senzu Labs at ${price} a share`,
      `${count(senzu.investors.length).replace(/^./, (c) => c.toUpperCase())} investors have committed ${gbp(sum('commitment'))}, and the ${feePercent}% lead fee is added on top, so they owe ${gbp(sum('cashDue'))} between them`,
      'Goten has no connection to your bank',
      `The statement says ${g.exact.line.payer}. The commitment says ${exactName}.`,
      `the line carries ${g.exact.line.reference}, the payment reference of exactly one investor`,
      'A suspected duplicate would still wait for a person',
      `A line says ${un.line.payer}, ${gbp(un.line.amount)}, with no reference`,
      `Goten suggests ${candidate.name} with a score of ${candidate.score.toFixed(2)}`,
      'the payer name matches and the amount matches',
      `${gbp(g.before.booked)} is booked, ${gbp(g.before.unbooked)} is unbooked, and the reconciliation cannot be carried to the close until someone decides`,
      `marks the other ${count(g.notInDeal.length)} as not part of this deal. Now ${gbp(g.after.booked)} is booked`,
      'which Goten does not run',
      `Yamcha has paid ${gbp(who('Yamcha').received)} of the ${gbp(who('Yamcha').cashDue)} due. Goten writes a chase for the ${gbp(who('Yamcha').outstanding)} still owed`,
      'a query asking a likely sender whether an unmatched payment is theirs',
      'the platform fee, which the lead pays',
      `With the ${feePercent}% lead fee on top of each commitment, Son Goku's confirmed ${gbp(goku.received)} becomes ${gbp(goku.fees)} in fees and ${gbp(goku.invested)} invested`,
      `Yamcha's ${gbp(yamcha.received)} becomes ${gbp(yamcha.fees)} and ${gbp(yamcha.invested)}`,
      `${gbp(g.close.totals.investorFees)} in fees and ${gbp(g.close.totals.invested)} invested, and ${gbp(g.close.totals.wire)} is the amount to wire`,
      'Goten moves no money',
      'If a blocking check fails',
      `brings in ${gbp(x.proceeds)}, five years on, with ${gbp(x.exitCosts)} of costs, ${x.carry.k / 100}% carry, an ${x.carry.h / 100}% a year compounding hurdle and full catch-up`,
      `Costs of ${gbp2(x.exitCosts)} are paid first`,
      ...g.exit.steps.map((st, i) => [stepNames[i], st.toInvestors ? gbp2(st.toInvestors) : '', st.toLead ? gbp2(st.toLead) : ''].filter(Boolean).join(' ')),
      `Total ${gbp2(g.exit.investorsTotal)} ${gbp2(g.exit.carry)}`,
      `Son Goku's ${gbp(goku.invested)} comes back as ${gbp2(gokuExit.distribution)}`,
      'The sample deal is this one',
      'one investment and one exit. Each investor can have their own carry rate; the hurdle, catch-up and years held are the same for the whole deal',
      'Your deal data is processed in your browser and never sent by this app',
    ],
  })

  // Trunks: every figure and quoted reply is held to the release notes, Trunks' own templates filled by its own fill(), and the demo pack
  const templates = read(join(TRUNKS, 'config/default/templates.yaml'))
  for (const words of [
    'You have paid the full amount due',
    'Bank transfers can take a few working days to arrive',
    'please reply with the name of the deal and the payment reference',
  ])
    if (!templates.includes(words)) fail(`blog: the Trunks templates no longer say: ${words}`)
  const tr = example.trunks
  const quoted = tr.reply.text.split('\n\n')[1]
  const ev = tr.evidence
  if (tr.reply.template !== 'payment_received') fail('blog: the reply to Son Goku is no longer the paid-in-full one')
  if (ev.ledger !== 'not_received' || ev.reply.template !== 'payment_wait' || ev.source !== 'mt103')
    fail('blog: Yamcha\'s MT103 no longer shows "not fully received" with the reply that transfers take a few days')
  if (!/^\s*\| Malicious bank-detail changes or look-alike senders rated high \|[^|]*\|\s*100% \(18\/18\)\s*\|/m.test(currentInboxNotes))
    fail('blog: 18 of 18 is not in the Trunks release notes')
  if (!/^\s*\| Contact, commitment and deal linked correctly \|[^|]*\|\s*[\d.]+% \(123\/125\)\s*\|/m.test(currentInboxNotes))
    fail('blog: 123 of 125 is not in the Trunks release notes')
  // the article labels these as measured on the measured release, so they are held to that release's notes
  if (!/held-out set of 126 emails/.test(measuredInboxNotes)) fail('blog: 126 is not in the Trunks release notes')
  if (!/in both blind sets the qualifying samples were pacs\.008/.test(measuredInboxNotes))
    fail('blog: the pacs.008 coverage note is not in the Trunks release notes')
  if (!read(join(TRUNKS, 'docs/en/security-model.md')).includes('default 24 hours')) fail('blog: 24 hours is not the Trunks default')
  // the rule came with v0.4.0; the current role table must still give it to approvers and admins only
  if (!read(join(TRUNKS, 'docs/en/use/roles.md')).includes('| Close a case that is not ready to close, with a reason | No | Yes | Yes |'))
    fail('blog: closing with a task open is not the Trunks rule')
  const inboxMails = ['E3002', 'E3003', 'E3012', 'E3015'].map((id) => senzu.emails.find((m) => m.id === id))
  // each demo link in the article opens an email of the kind its words name (plan 50: the demo pack's own labels)
  const ARTICLE_CASE_KIND = {
    'Has my payment arrived?': 'payment_query',
    'A payment confirmation is attached': 'payment_evidence',
    'Paid without the reference': 'unreferenced_payment',
    'KYC documents': 'kyc_documents',
    'a change to the fees': 'fee_or_terms_change',
    'Closing numbers': 'closing_confirmation',
    'documents to sign': 'legal_documents',
    'Tax certificates': 'tax_certificates',
    'bank letters': 'bank_letter_request',
    'exit timing': 'exit_distribution',
    'portal access': 'account_access',
    'A complaint': 'complaint',
    'New bank details': 'bank_details',
    'a new email address': 'identity_change',
    'An MT103 with an account number on your list': 'payment_evidence',
  }
  const caseLinks = [...html[BLOG_TRUNKS].matchAll(/<a href="\/trunks\/demo\/#case=(E\d{4})"\s*>([^<]+)<\/a>/g)].map((m) => [m[1], plain(m[2]).trim()])
  if (caseLinks.length !== Object.keys(ARTICLE_CASE_KIND).length)
    fail(`${BLOG_TRUNKS}: expected ${Object.keys(ARTICLE_CASE_KIND).length} demo case links, found ${caseLinks.length}`)
  for (const [id, words] of caseLinks) {
    const kind = ARTICLE_CASE_KIND[words]
    if (!kind) fail(`${BLOG_TRUNKS}: the demo link "${words}" has no kind listed in check-site`)
    else if (!(senzu.emails.find((m) => m.id === id)?.types ?? []).includes(kind)) fail(`${BLOG_TRUNKS}: "${words}" opens ${id}, which is not a ${kind} email`)
  }
  const moneyOf = (t) => [...t.matchAll(/GBP ([\d,]+\.\d\d)/g)].map((m) => m[1])
  article(BLOG_TRUNKS, {
    title: 'Every investor email, ready for a person',
    summary: 'What Trunks prepares for each kind of email an SPV or syndicate receives, and what a person still decides.',
    film: 'trunks',
    numbers: [
      ...moneyOf(quoted),
      ...moneyOf(`${ev.amount} ${ev.cashDue}`),
      ...`${tr.reply.text} ${ev.reference}`.match(/BU-\w+/g).flatMap((r) => r.match(/\d+/g) ?? []),
      ...`24 126 5.5 18 123 125 103 008 ${trunksVersion} ${trunksMeasuredVersion}`.split(' '),
    ],
    figures: {
      inbox: `Trunks inbox with ${count(inboxMails.length)} emails. The first, ${inboxMails[0].subject} from ${inboxMails[0].fromName}, is selected.`,
      reply: `Trunks reply to ${tr.reply.text.match(/^Dear (.+),/)[1]}, from the ledger: ${quoted} Approved, with a button to copy the text.`,
      verification:
        'Trunks verification for a change of bank account, rated high risk with a look-alike domain: call the number on file, cooling-off of 24 hours by default, then approval by a second person, still waiting.',
      evidence: `Trunks payment confirmation from ${ev.from}: ${ev.amount}, reference ${ev.reference}, with its value date and UETR. Not fully received in your ledger: the sender's confirmation, not proof of receipt.`,
    },
    phrases: [
      `"${quoted}"`,
      `${ev.from} owes ${ev.cashDue} and sends the bank's MT103 for the first ${ev.amount}`,
      'Here the ledger shows the commitment not fully received, and the payment date is recent, so the reply says bank transfers can take a few working days to arrive',
      'Trunks connects to the mailbox read-only',
      'the model can never lower it',
      'Trunks never sends email',
      'Only your imported ledger can show a payment as received',
      'printed PDF',
      'A valid message whose beneficiary account is not on the list goes to high risk',
      '24 hours by default',
      'It has no connection to your bank and cannot stop a payment',
      'An approver or admin can still close a case with its task open, giving a reason',
      'a taken-over mailbox would pass',
      'One run with one model, Claude Opus 5.5, on 126 test emails that development never read',
      `measured on v${trunksMeasuredVersion}`,
      'rated high in 18 of 18',
      'linked correctly in 123 of 125',
      'were all pacs.008',
      `Trunks v${trunksVersion} runs on your own server with Docker`,
    ],
  })

  // Bulma (plan 39 S5): the story deal from set-up to payment instructions; the test figures are the release notes' own
  const bulmaTests = [
    ['1,554', 'unit and real-database tests', bulmaVersion],
    ['56', 'browser tests', bulmaVersion],
    // the article keeps the v0.3.0 full runs (v0.4.2 ran the code breakages again: 2,922) and says which release they belong to
    ['2,801', 'deliberate code breakages, full run', bulmaMeasuredVersion],
    ['50,084', 'random and boundary cases', bulmaMeasuredVersion],
  ]
  for (const [n, what, v] of bulmaTests)
    if (!bulmaBacked(n, what, releaseSection(bulmaNotesRaw, v))) fail(`${BLOG_BULMA}: ${n} ${what} is not in the v${v} release notes`)
  article(BLOG_BULMA, {
    title: 'Start a deal and bring your investors in',
    summary:
      'Set up and submit your deal for review. Once approved, go live, invite investors and follow their progress from commitment to payment instructions.',
    film: 'bulma',
    numbers: ['10,000', '19', ...bulmaTests.map(([n]) => n), bulmaVersion, bulmaMeasuredVersion],
    figures: {
      'bulma-follow':
        'Bulma investor list: Son Goku, to pay, waiting on the investor; Yamcha, to sign, waiting on the investor; Krillin, verifying, waiting on a reviewer; Tien, funded.',
      'bulma-setup': 'Bulma deal for Senzu Labs: basics, company, terms, files and economics done, review not yet done. Nothing is missing. Submit for review.',
      'bulma-invite':
        'Bulma links: Default carry, no fee; Senzu lead fee, with a lead fee added on top of the commitment, which all four investors joined; and Co-investors, which is waiting for a reviewer.',
      'bulma-pay':
        'Bulma payment instructions: the amount to pay, how it is made up, the payment reference, and the receiving account and who holds it. Download as PDF.',
    },
    phrases: [
      'A reviewer at the operator approves it before any investor can see it',
      'A reviewer cannot review a deal they lead, help run or earn carry on',
      'An email invitation works only for the address it was sent to',
      'Neither the link nor the email shows the company, the amounts or the terms',
      "Bulma's own emails never include bank details",
      'A second person at the operator approves the release sheet',
      'it does not mark the money as received',
      'A lead cannot mark a payment as received',
      'Bulma does not move money, hold shares or run a wallet',
      "It does not take on the operator's regulatory duties",
      'Run locally: 1,554 of 1,554 unit and real-database tests and 56 of 56 browser tests passed.',
      `On v${bulmaMeasuredVersion}, a full mutation run broke the code on purpose 2,801 times`,
      `50,084 of 50,084 random and boundary cases in the same release`,
      `Bulma v${bulmaVersion} runs on the operator's own server with Docker`,
    ],
  })

  // Bulma's closing (plan 47): the same deal from asking to close to the certificates. Every amount comes from the text extracted from
  // Bulma (site-src/demos-bulma-close.json) and from Goten's screen of the file Bulma exported (demos-goten.json G21)
  {
    const rowsOf = (scene) => scene.wide.map((r) => (Array.isArray(r) ? r.join(' ') : r))
    const bulmaScenes = JSON.parse(read('site-src/demos-bulma-close.json')).scenes
    const screens = [
      ...['M2', 'M4', 'M5', 'M7'].flatMap((id) => rowsOf(bulmaScenes[id])),
      ...rowsOf(JSON.parse(read('site-src/demos-goten.json')).scenes.G21),
    ].join('\n')
    const onScreen = [...screens.matchAll(/\d[\d,.]*\d|\d/g)].map(([n]) => Number(n.replace(/,/g, '')))
    const people = [
      // name, committed, due, received, invests, shares, lead fee
      ['Son Goku', '10,000', '10,200', '10,200', '10,000', '6,666.666666', '200'],
      ['Krillin', '5,000', '5,100', '5,100', '5,000', '3,333.333333', '100'],
      ['Tien', '15,000', '15,300', '15,300', '15,000', '10,000', '300'],
      ['Yamcha', '25,000', '25,500', '15,300', '15,000', '10,000', '300'],
    ]
    const n = (v) => Number(v.replace(/,/g, ''))
    const sum = (i) => people.reduce((t, p) => t + n(p[i]), 0)
    const fixed = (v) => n(v).toFixed(2)
    const finals = rowsOf(bulmaScenes.M4)
    for (const [name, committed, due, received, invests, shares, fee] of people) {
      if (!screens.includes(`${name}: commitment ${fixed(committed)} GBP, cash due ${fixed(due)} GBP, money held ${fixed(received)} GBP`))
        fail(`${BLOG_CLOSE}: ${name}'s commitment, due and received are not on Goten's extracted screen`)
      const at = finals.findIndex((r) => r.startsWith(`${name} `))
      if (!finals[at + 1]?.startsWith(`Invests £${invests}.00 (${shares} shares). Own fee £${fee}.00,`) || !finals[at + 1].endsWith('Refund due in all £0.00.'))
        fail(`${BLOG_CLOSE}: ${name}'s final amounts are not on Bulma's extracted screen`)
    }
    const totals = [sum(1), sum(2)].map((v) => v.toLocaleString('en-GB'))
    const amounts = [
      '45,900',
      '45,000',
      '2,250',
      '1.50',
      '45,900.00',
      '900.00',
      '0.00',
      '45,000.00',
      '2,250.00',
      '15,300.00',
      '25,500.00',
      '15,000.00',
      '10,000.00',
      '5,000.00',
    ]
    for (const v of amounts) if (!onScreen.includes(n(v))) fail(`${BLOG_CLOSE}: ${v} is not on the extracted screens`)
    if (people.some((p) => n(p[2]) !== n(p[1]) * 1.02)) fail(`${BLOG_CLOSE}: the lead fee is no longer 2%`)
    const text = article(BLOG_CLOSE, {
      title: 'Close your deal, with a certificate for each investor',
      summary:
        'Decide for anyone who has not paid in full, confirm the final amounts, and follow the deal until the company is paid and each investor has their documents.',
      film: 'bulma-closing',
      numbers: [...people.flatMap((p) => p.slice(1)), ...totals, ...amounts, '2', '1,554', '56', bulmaVersion],
      figures: {
        'close-tasks':
          "Bulma closing tasks for Senzu Labs. Done: fees and final amounts, the company's agreement, reviewing and signing it. Now: paying the company. Not started: documents to investors, then closed.",
        'close-decisions':
          'Bulma closing decisions: Yamcha, received £15,300.00 of £25,500.00; no decision yet. If they go ahead, about £15,000.00 goes in. Wait for the money, go ahead with what has arrived, or exclude them and refund what arrived.',
        'close-allocation':
          'Goten allocation hand-off: cash received £45,900.00, investor fees £900.00, refunds £0.00, total invested £45,000.00, wire to company £45,000.00. Export result.',
        'close-amounts':
          'Bulma final amounts: Son Goku £10,000.00, Krillin £5,000.00, Tien £15,000.00 and Yamcha £15,000.00, with their shares. Invested in all £45,000.00, platform fee £2,250.00, to be paid to the company £45,000.00. Confirm the final amounts.',
        'close-release':
          'Bulma release sheet, waiting for a second person: pay Senzu Labs Ltd £45,000.00, to the account as checked; final amounts confirmed by the lead. Approve the release sheet.',
        'close-documents':
          "Bulma, Goku's investment in Senzu Labs Ltd, closed: £10,000.00, 6,666.666666 shares at £1.50. Investment certificate, signed deal sheet and the company's signed agreement; tax document not yet. Download all your documents.",
      },
      phrases: [
        // an amount in a sentence is held to its sentence: the number list alone lets one of the deal's amounts stand in for another
        'Her fee as lead is 2% on top',
        'So far £45,900 has arrived',
        'if she goes ahead: £15,000',
        'The share price is £1.50',
        'Together they invest £45,000, and all of it goes to the company',
        'Bulma pays the platform fee herself: £2,250',
        'The operator pays £45,000 from its own bank',
        'his final investment, £10,000',
        'Closing cannot start while a decision is open or anyone is left waiting',
        'One person at the operator prepares it, and a second approves it',
        'Bulma never moves money',
        'Bulma records the payout as the operator states it',
        'The wording that ships with Bulma is placeholder text',
        `Bulma v${bulmaVersion} runs on the operator's own server with Docker`,
      ],
    })
    for (const p of people) {
      if (!text.includes(`${p[0]} £${p[1]} £${p[2]} £${p[3]}`)) fail(`${BLOG_CLOSE}: ${p[0]}'s row in the first table changed`)
      if (!text.includes(`${p[0]} £${p[4]} ${p[5]} £${p[6]}`)) fail(`${BLOG_CLOSE}: ${p[0]}'s row in the final amounts changed`)
    }
    if (!text.includes(`committed £${totals[0]}`) || !text.includes(`£${totals[1]} is due in all`)) fail(`${BLOG_CLOSE}: the totals do not match its table`)
  }

  // the list page links to exactly the published articles
  const listBody = /<main\b[\s\S]*<\/main>/.exec(html[BLOG_LIST])?.[0] ?? ''
  const listed = [...listBody.matchAll(/<li[^>]*>\s*<a href="([^"]+)"/g)].map((m) => m[1]).join(' ')
  const hrefOf = (a) => `/blog/${a.slug}/`
  const bySlug = (s) => EDUCATION.articles.find((a) => a.slug === s)
  const wanted = [
    ...EDUCATION.start.map(bySlug),
    ...EDUCATION.categories.flatMap((c) => EDUCATION.articles.filter((a) => a.category === c.id).slice(0, 6)),
  ].map(hrefOf)
  if (listed !== wanted.join(' ')) fail(`${BLOG_LIST}: links to ${listed}`)
  for (const c of EDUCATION.categories) {
    const url = `/blog/${c.anchor}/`
    const links = [...(/<main\b[\s\S]*<\/main>/.exec(html[url])?.[0] ?? '').matchAll(/<li[^>]*>\s*<a href="([^"]+)"/g)].map((m) => m[1]).join(' ')
    if (
      links !==
      EDUCATION.articles
        .filter((a) => a.category === c.id)
        .map(hrefOf)
        .join(' ')
    )
      fail(`${url}: links to ${links}`)
    if (!new RegExp(`<a href="${url}" aria-current="page"`).test(html[url])) fail(`${url}: its topic is not marked current`)
  }
  // both files are generated, so they must be exactly this text: a page missing, a foreign address or a Disallow all fail
  const SITE_URL = 'https://vegeta-ops.vercel.app'
  const sitemapPages = [
    '/',
    '/bulma/',
    '/goten/',
    '/trunks/',
    '/demos/',
    ...DEMO_MODULES.map((m) => `/demos/${m}/`),
    BLOG_LIST,
    ...BLOG_TOPICS,
    BLOG_GLOSSARY,
    BLOG_GOTEN,
    BLOG_TRUNKS,
    BLOG_BULMA,
    BLOG_CLOSE,
    ...EDU_URLS,
    POLICY,
    EXPLORE,
    ...DOCS,
  ]
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPages.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n')}\n</urlset>\n`
  if (!existsSync(join(SITE, 'sitemap.xml')) || read(join(SITE, 'sitemap.xml')) !== sitemap) fail('sitemap.xml is not exactly the list of pages')
  if (!existsSync(join(SITE, 'robots.txt')) || read(join(SITE, 'robots.txt')) !== `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`)
    fail('robots.txt is not the expected file')
  if (JSON.stringify([...sitemapPages, NOT_FOUND].sort()) !== JSON.stringify(Object.keys(html).sort()))
    fail('the sitemap list and the checked pages differ (the not-found page is checked and not listed)')
  const feat = EDUCATION.featured
  const flatList = listBody.replace(/\s+/g, ' ')
  const featured = `<a class="blogfeature" href="${feat.href}" ?> ?<img src="${feat.card}"[^>]*> ?<span ?> ?<small ?>${feat.tag}</small ?> ?<strong ?>${feat.title} ?</strong ?> ?<em ?> ?${feat.summary} ?</em ?> ?</span ?> ?</a ?>`
  if (feat.href !== BLOG_GOTEN || !new RegExp(featured).test(flatList)) fail(`${BLOG_LIST}: the featured article is wrong`)
  const cardOrder = [...flatList.matchAll(/<a class="blogfeature"[^>]*> ?<img[^>]*> ?<span ?> ?<small ?>([A-Za-z]+)<\/small/g)].map((m) => m[1]).join(',')
  // Bulma's second article is linked under its card
  if (
    !/<a class="blogfeature__more" href="\/blog\/close-your-deal\/" ?> ?<span ?>Close your deal, with a certificate for each investor<\/span ?>/.test(flatList)
  )
    fail(`${BLOG_LIST}: no link to ${BLOG_CLOSE}`)
  if (cardOrder !== 'Bulma,Goten,Trunks') fail(`${BLOG_LIST}: the module cards are ${cardOrder}, expected Bulma, Goten, Trunks (owner 2026-11-23)`)
  // its own date since plan 50 rewrote the worked example; before that it shared the education articles' date
  const gotenUpdated = /<p class="article__date">Updated ([^<]+)<\/p>/.exec(html[BLOG_GOTEN])?.[1]
  if (!gotenUpdated || !isDate(gotenUpdated)) fail(`${BLOG_GOTEN}: no update date`)
  for (const [url, picture] of [
    [BLOG_GOTEN, 'goten-share.jpg'],
    [BLOG_TRUNKS, 'trunks-share.jpg'],
    [BLOG_BULMA, 'bulma-share.jpg'],
    [BLOG_CLOSE, 'bulma-close-share.jpg'],
  ])
    if (
      !html[url].includes(`<meta property="og:image" content="https://vegeta-ops.vercel.app/media/${picture}" />`) ||
      !existsSync(join(SITE, 'media', picture))
    )
      fail(`${url}: not its own share picture`)
  if (!(html['/'].match(/<a href="\/blog\/">Blog<\/a>/g) ?? []).length) fail('/: the footer has no Blog link')

  // the films and their captions: real files, in order, inside the film, placed clear of the film's own text, and scanned like a page.
  // Every block is read, so a malformed one fails instead of dropping out of the count. line:3% is the top of the picture: the film's text sits low
  // An iPhone plays them inline only from a file that starts with its index (faststart), in H.264 at level 4.0 or lower, like the home reel.
  // The Bulma film is 70 seconds, so it gets more room at the same bit rate. Its first caption is the invitation that opens it (plan v4).
  // The Bulma closing film (59 s, design repo BULMA_CLOSING_FILM_PLAN, owner 2026-12-20) heads /blog/close-your-deal/ at the same bit rate
  for (const [film, seconds, count, mb] of [
    ['goten', 36, 9, 8],
    ['trunks', 40, 15, 8],
    ['bulma', 71, 17, 12.5],
    ['bulma-closing', 60, 14, 10.5],
  ]) {
    const file = join(SITE, 'media', `${film}-film.mp4`)
    if (statSync(file).size > mb * 1e6) fail(`blog: the ${film} film is over ${mb} MB`)
    const head = readFileSync(file).subarray(0, 300000).toString('latin1')
    const moov = head.indexOf('moov')
    if (head.slice(4, 8) !== 'ftyp' || moov < 0 || (head.indexOf('mdat') >= 0 && head.indexOf('mdat') < moov))
      fail(`blog: the ${film} film does not start with its index (faststart), so an iPhone cannot play it while it downloads`)
    const avcC = head.indexOf('avcC', head.indexOf('stsd')) // then version, profile, compatibility, level
    if (avcC < 0 || head.charCodeAt(avcC + 7) > 40) fail(`blog: the ${film} film is not H.264 at level 4.0 or lower`)
    const vtt = read(join(SITE, 'media', `${film}-film.vtt`))
    if (!vtt.startsWith('WEBVTT\n')) fail(`blog: the ${film} captions are not a WebVTT file`)
    const blocks = vtt
      .trim()
      .split(/\n\s*\n/)
      .slice(1)
    if (blocks.length !== count) fail(`blog: ${blocks.length} ${film} captions, expected ${count}`)
    let last = 0
    blocks.forEach((block, i) => {
      const [number, timing, ...words] = block.split('\n')
      const m = /^(\d\d):([0-5]\d):([0-5]\d)\.(\d{3}) --> (\d\d):([0-5]\d):([0-5]\d)\.(\d{3}) line:3%$/.exec(timing ?? '')
      if (number !== String(i + 1) || !m || !words.join('').trim()) {
        fail(`blog: ${film} caption ${i + 1} is malformed: ${timing}`)
        return
      }
      const from = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000
      const to = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000
      if (from < last || to <= from || to > seconds) fail(`blog: ${film} caption times out of order at ${timing}`)
      last = to
    })
    for (const [re, what] of PRIVATE_TERMS) if (re.test(vtt)) fail(`blog: ${film} captions mention ${what}`)
    const opening = film === 'bulma' && /You have been invited to look at\s+a private investment opportunity\.\s*$/.test(blocks[0]) ? blocks[0] : ''
    if (/invited|calls that matter/i.test(vtt.replace(opening, ''))) fail(`blog: ${film} captions carry the film's ending`)
  }
}

// ---- Plan 32: the home page's film reel. The two cuts and the loop are what the reel plays, sized for the web, each with its index first;
// the button names the films' running time; the captions are the film's; the film is bound to the module releases it describes ----
{
  const mp4 = (name) => {
    const b = readFileSync(join(SITE, 'media', name)).subarray(0, 300000)
    const s = b.toString('latin1')
    const at = s.indexOf('mvhd')
    const v1 = b[at + 4] === 1
    const avc = s.indexOf('avc1', s.indexOf('stsd'))
    return {
      bytes: statSync(join(SITE, 'media', name)).size,
      indexFirst: s.slice(4, 8) === 'ftyp' && at > 0 && (s.indexOf('mdat') < 0 || at < s.indexOf('mdat')),
      sound: /hdlr[\s\S]{8}soun/.test(s), // the track's handler type, not any four bytes
      picture: avc > 0 ? `${b.readUInt16BE(avc + 28)}x${b.readUInt16BE(avc + 30)}` : '',
      seconds: at > 0 ? (v1 ? Number(b.readBigUInt64BE(at + 28)) : b.readUInt32BE(at + 20)) / b.readUInt32BE(at + (v1 ? 24 : 16)) : 0,
    }
  }
  const films = [
    ['vegeta-film-wide.mp4', '1920x1080', 45e6, true],
    ['vegeta-film.mp4', '1080x1350', 25e6, true],
    ['vegeta-loop.mp4', '1280x720', 1.5e6, false],
  ].map(([name, picture, max, sound]) => {
    const f = mp4(name)
    if (f.bytes > max) fail(`reel: ${name} is over ${max / 1e6} MB`)
    if (!f.indexFirst) fail(`reel: ${name} does not start with its index (faststart), so it cannot play while it downloads`)
    if (f.picture !== picture) fail(`reel: ${name} is ${f.picture || 'not H.264'}, expected ${picture}`)
    if (f.sound !== sound) fail(`reel: ${name} ${sound ? 'has no sound' : 'has sound'}`)
    return f
  })
  const [wide, upright] = films
  for (const [f, name] of [
    [wide, 'wide cut'],
    [upright, 'upright cut'],
  ])
    if (!(f.seconds > 60)) fail(`reel: the ${name} has no readable length`)
  if (!(Math.abs(wide.seconds - upright.seconds) <= 0.2)) fail('reel: the two cuts differ in length')
  const home = html['/']
  // plan 41: the open-source signal is shown, not announced: the hero leads to the code
  const heroBox = /<section class="hero hero--overview"[\s\S]*?<\/section>/.exec(home)?.[0] ?? ''
  if (!/<a class="btn btn--quiet" href="https:\/\/github\.com\/vegeta-labs">View on GitHub/.test(heroBox))
    fail('/: the hero must link to the code on GitHub (plan 41)')
  // the headline the owner approved on 2026-11-20, with the module pages'
  // rotator: "Run your {word}" turns on its own line over a fixed "in-house."; the whole <h1> is pinned (Codex review 2026-11-20)
  const heroH1 = (/<h1 class="hero__title">([\s\S]*?)<\/h1>/.exec(heroBox)?.[1] ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/> </g, '><')
    .trim()
  const heroWant =
    '<span class="sr-only">Your own SPV suite. Run your SPVs, syndicate and back office in-house.</span>' +
    '<span class="hero__line" aria-hidden="true">Your own SPV suite.</span>' +
    '<span class="hero__line rot" aria-hidden="true" data-rotator data-grey="rest" data-phrases="Run your:SPVs|Run your:syndicate|Run your:back office">' +
    '<span class="rot__item is-on"><span>Run your</span><span class="rot__verb"> SPVs</span></span></span>' +
    '<span class="hero__line" aria-hidden="true">in-house.</span>'
  if (heroH1 !== heroWant)
    fail('/: the hero must read "Your own SPV suite." / "Run your {SPVs / syndicate / back office}" / "in-house." with the module rotator (owner 2026-11-20)')
  // what a reader sees or hears, plus every rotating phrase
  const heroWords = (heroH1.replace(/<[^>]+>/g, ' ') + ' ' + (/data-phrases="([^"]*)"/.exec(heroH1)?.[1] ?? '')).replace(/\s+/g, ' ')
  if (/Bulma|Goten|Trunks|open.?source|end to end|platform/i.test(heroWords))
    fail('/: the hero headline names a module or says open-source, end to end or platform')
  const section = /<section class="reel" id="film"[^>]*>([\s\S]*?)<\/section>/.exec(home)?.[0] ?? ''
  if (!section) fail('/: the film reel is missing')
  else {
    const at = home.indexOf(section)
    if (
      at < home.indexOf('class="hero') ||
      [...(/<main\b[\s\S]*<\/main>/.exec(home)?.[0] ?? '').matchAll(/<section\b[^>]*\sid="([^"]+)"/g)].map((m) => m[1]).join() !==
        ['top', 'film', 'fits', 'modules', 'build', 'faq'].join()
    )
      fail('/: the page runs hero, film, Where it fits, Modules, Why trust Vegeta, FAQ, then the close (plan 41)')
    const time = /<span class="reel__t">(\d+):(\d\d)<\/span>/.exec(section)
    if (!time || +time[1] * 60 + +time[2] !== Math.round(wide.seconds))
      fail(`/: the reel button does not show the film's length (${Math.round(wide.seconds)} s)`)
    for (const need of [
      'href="/media/vegeta-film-wide.mp4"',
      'src="/media/vegeta-loop.mp4"',
      'src="/media/vegeta-reel.webp"',
      'data-captions="/media/vegeta-film.vtt"',
    ])
      if (!section.includes(need)) fail(`/: the reel lacks ${need}`)
    if (/\bdefault\b|\bautoplay\b/.test(section)) fail('/: the reel starts nothing by itself and its captions start off')
  }
  if (!existsSync(join(SITE, 'media', 'vegeta-reel.webp'))) fail('reel: the still is missing')
  const vtt = read(join(SITE, 'media', 'vegeta-film.vtt')).replace(/\r\n/g, '\n')
  const cues = vtt
    .trim()
    .split(/\n\s*\n/)
    .slice(1)
  if (!vtt.startsWith('WEBVTT\n') || cues.length !== 41) fail("reel: the captions are not the film's 41 narration lines (Cut 18)")
  let last = 0
  cues.forEach((cue, i) => {
    const [number, timing, ...words] = cue.split('\n')
    const m = /^(\d\d):([0-5]\d):([0-5]\d)\.(\d{3}) --> (\d\d):([0-5]\d):([0-5]\d)\.(\d{3})$/.exec(timing ?? '')
    if (number !== String(i + 1) || !m || !words.join('').trim()) return fail(`reel: caption ${i + 1} is malformed`)
    const from = +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000
    const to = +m[5] * 3600 + +m[6] * 60 + +m[7] + +m[8] / 1000
    if (from < last || to <= from || to > wide.seconds) fail(`reel: caption ${i + 1} is out of order or past the end`)
    last = to
  })
  // the narration runs to the brand line near the end, so the captions must too
  if (last < wide.seconds - 8) fail('reel: the captions stop before the narration does')
  for (const [re, what] of PRIVATE_TERMS) if (re.test(vtt)) fail(`reel: the captions mention ${what}`)
  // the film shows Bulma, Goten and Trunks as released at these commits; a new release means watching the film again before moving the ref
  const claims = JSON.parse(read('site-src/film-claims.json'))
  for (const ref of ['bulma', 'goten', 'trunks'])
    if (claims[ref] !== read(`${ref}.ref`).trim())
      fail(
        `reel: ${ref}.ref moved from ${claims[ref]}, the release the film was checked against; re-check the film's claims and update site-src/film-claims.json`,
      )
  if (!(claims.claims?.length > 0) || claims.claims.some((c) => !c.says || !/^(bulma|goten|trunks)$/.test(c.module) || !c.evidence))
    fail('site-src/film-claims.json: every claim needs what it says, its module and its evidence')
}

// plan 50 §5: one deal everywhere. site-src/senzu.json is checked against its sources (Bulma's pack, Goten's sample and frozen
// results, Trunks' pack); old references fail anywhere; each investor's amounts and the deal's final amounts are held to it
{
  try {
    execFileSync('node', ['scripts/senzu-standard.mjs', '--check'], { stdio: 'pipe' })
  } catch (e) {
    fail(`site-src/senzu.json: ${String(e.stderr || e.message).trim()}`)
  }
  const senzu = JSON.parse(read('site-src/senzu.json'))
  const OLD_REFERENCE = /SEN-0\d\d|VGT-[A-Z0-9]{6}|BU-(?:WUDM2C|CN4SAK|KFDV8P|MXPJ23)/
  const textFile = /\.(?:html|js|mjs|json|md|txt|vtt|xml|css|webmanifest)$/
  for (const f of walk(SITE).filter((f) => textFile.test(f))) {
    const m = OLD_REFERENCE.exec(readFileSync(f, 'utf8'))
    if (m) fail(`${relative(SITE, f)}: old reference ${m[0]} (plan 50: the Senzu round's references are Bulma's demo pack's)`)
  }
  // the data behind figures, films and Demos; "sources" and "about" are records of where values came from, not values
  for (const f of readdirSync('site-src').filter((f) => f.endsWith('.json'))) {
    const data = JSON.parse(read(join('site-src', f)))
    if (data && typeof data === 'object') {
      delete data.sources
      delete data.about
    }
    const m = OLD_REFERENCE.exec(JSON.stringify(data))
    if (m) fail(`site-src/${f}: old reference ${m[0]}`)
  }
  const pounds = (p) => [
    `£${(p / 100).toLocaleString('en-GB')}`,
    `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`,
    `GBP ${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`,
  ]
  const ownAmounts = (i) =>
    new Set(
      [
        i.commitment,
        i.cashDue,
        i.received,
        i.outstanding,
        i.handedOff,
        i.invested,
        i.leadFee,
        i.refund,
        i.exit.distribution,
        i.exit.gain,
        ...i.lines.map((l) => l.amount),
      ].flatMap(pounds),
    )
  const amounts = Object.fromEntries(senzu.investors.map((i) => [i.name, ownAmounts(i)]))
  const aliases = { 'Son Goku': ['Son Goku', 'Goku'] }
  const anyName = senzu.investors.flatMap((i) => aliases[i.name] ?? [i.name]).join('|')
  const dealTotal = new Set(pounds(senzu.allocation.totalInvested))
  const ownInvested = new Set(senzu.investors.flatMap((i) => pounds(i.invested)))
  const MONEY = '((?:£|GBP )\\d(?:[\\d,]*\\d)?(?:\\.\\d\\d)?)'
  // the deal's own amounts, which may stand next to an investor's name ("Son Goku's £10,000 of £45,000")
  const x = senzu.exit
  const dealAmounts = new Set(
    [
      ...senzu.bank.map((l) => l.amount),
      ...['commitment', 'cashDue', 'received', 'invested'].map((f) => senzu.investors.reduce((a, i) => a + i[f], 0)),
      ...Object.values(senzu.reconciliation.beforeReview),
      ...Object.values(senzu.reconciliation.afterReview),
      ...[senzu.allocation.investorFees, senzu.allocation.wire, senzu.allocation.platformFee, senzu.allocation.leadInvoice],
      ...[x.proceeds, x.exitCosts, x.distributable, x.returnOfCapital, x.hurdlePaid, x.catchUpToLead, x.residual, x.residualToInvestors, x.residualToLead],
      ...[x.investorsTotal, x.carry, x.profit],
    ].flatMap(pounds),
  )
  const ROUND_PAGES = new Set(['/', '/goten/', '/trunks/', '/bulma/', '/demos/', BLOG_GOTEN, BLOG_TRUNKS, BLOG_BULMA])
  for (const [url, page] of Object.entries(html)) {
    const text = plain(page.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' '))
    if (!text.includes('Senzu')) continue
    // Goten's older sample deal; its references stay in Goten's own docs only
    const nw = /\bNW-\d{3}\b/.exec(text)
    if (nw) fail(`${url}: old reference ${nw[0]} on a page about the Senzu round`)
    // an investor's name followed by another investor's amount: two investors' amounts swapped. "A and B with £x and £y" is read
    // in order, so B is not paired with £x; nothing is paired across another investor's name
    for (const i of senzu.investors)
      for (const name of aliases[i.name] ?? [i.name])
        for (const m of text.matchAll(new RegExp(`\\b${name}(?:'s)?\\b((?:(?!${anyName})[^.;£]){0,50}?)${MONEY}`, 'g'))) {
          if (new RegExp(`\\b(?:${anyName}) and $`).test(text.slice(Math.max(0, m.index - 20), m.index))) continue
          const others = Object.entries(amounts).filter(([n, set]) => n !== i.name && set.has(m[2]))
          if (amounts[i.name].has(m[2])) continue
          if (others.length) fail(`${url}: ${name} with ${m[2]}, which is ${others.map(([n]) => n).join(' and ')}'s in site-src/senzu.json`)
          // pages that show the round itself; the education articles tell their own what-ifs with the same people
          else if (ROUND_PAGES.has(url) && !dealAmounts.has(m[2]))
            fail(`${url}: ${name} with ${m[2]}, which is no amount of the Senzu round in site-src/senzu.json`)
        }
    // "A and B with £x and £y": A has £x, B has £y
    const nameOf = (n) => senzu.investors.find((i) => (aliases[i.name] ?? [i.name]).includes(n))
    for (const m of text.matchAll(new RegExp(`\\b(${anyName}) and (${anyName})\\b[^.;£]{0,30}?${MONEY} and ${MONEY}`, 'g')))
      for (const [n, amount] of [
        [m[1], m[3]],
        [m[2], m[4]],
      ])
        if (!amounts[nameOf(n).name].has(amount)) fail(`${url}: ${n} with ${amount} in "${m[0]}", not ${n}'s in site-src/senzu.json`)
    // the deal's final investment and the wire to the company are the close's, not the commitments' or an older close's
    for (const m of text.matchAll(
      new RegExp(`(invested in all|to wire|wire to (?:the )?company|amount to wire|final investment|wired to (?:the )?company)([^.;£]{0,40}?)${MONEY}`, 'gi'),
    ))
      if (!(/final investment/i.test(m[1]) ? new Set([...ownInvested, ...dealTotal]) : dealTotal).has(m[3]))
        fail(`${url}: "${m[0]}" is not the close's amount in site-src/senzu.json`)
    for (const m of text.matchAll(new RegExp(`${MONEY} (?:is the amount to wire|to wire to the company|invested in all)`, 'g')))
      if (!dealTotal.has(m[1])) fail(`${url}: "${m[0]}" is not the close's amount in site-src/senzu.json`)
    // a Senzu investor named with a reference: it must be that investor's (another investor's reference fails)
    for (const i of senzu.investors)
      for (const name of aliases[i.name] ?? [i.name])
        for (const m of text.matchAll(new RegExp(`\\b${name}(?:'s)?\\b((?:(?!${anyName})[^.;]){0,60}?)\\b(BU-[A-Z0-9]{6})\\b`, 'g'))) {
          const owner = senzu.investors.find((o) => o.reference === m[2])
          if (owner !== i) fail(`${url}: ${name} with ${m[2]}, which is ${owner ? `${owner.name}'s` : "no Senzu investor's"} reference in site-src/senzu.json`)
        }
    // and a reference followed by a name, as in a list of commitments
    for (const m of text.matchAll(new RegExp(`\\b(BU-[A-Z0-9]{6}) (${anyName})\\b`, 'g'))) {
      const owner = senzu.investors.find((o) => o.reference === m[1])
      if (owner !== nameOf(m[2]))
        fail(`${url}: ${m[1]} ${m[2]}, but ${m[1]} is ${owner ? `${owner.name}'s` : "no Senzu investor's"} reference in site-src/senzu.json`)
    }
  }
  // the /goten/ hero: every amount in its place, then no amount that is not the deal's
  {
    const hero = plain(/<figure class="scene[\s\S]*?<\/figure>/.exec(html['/goten/'])?.[0] ?? '')
    if (!hero) fail('/goten/: no hero figure')
    const two = (p) => pounds(p)[1]
    const expect = [
      ...senzu.bank.filter((l) => hero.includes(l.payer)).map((l) => [`${l.payer}${l.reference ? ` ${l.reference}` : ''}`, two(l.amount), 100]),
      ...senzu.investors.map((i) => [`${i.reference} ${i.name}`, two(i.invested), 2]),
      ['Return of capital', two(x.returnOfCapital), 2],
      ['Preferred return', two(x.hurdlePaid), 2],
      ['Lead catch-up', two(x.catchUpToLead), 2],
      ['Carry split 80 / 20', two(x.residual), 2],
      ['Carry to the lead', two(x.carry), 2],
      ['Wire to company', two(senzu.allocation.wire), 2],
    ]
    for (const [label, amount, within] of expect) {
      const at = hero.indexOf(label)
      const got = at < 0 ? null : /£[\d,]+(?:\.\d\d)?/.exec(hero.slice(at + label.length, at + label.length + within + 14))?.[0]
      if (got !== amount) fail(`/goten/ hero: ${label} ${got ?? '(missing)'}, site-src/senzu.json has ${amount}`)
    }
    for (const [label, amount] of [
      ['invested', two(senzu.allocation.totalInvested)],
      ['exit ·', pounds(x.proceeds)[0]],
      ['exit costs first', pounds(x.exitCosts)[0]],
      ['to share', pounds(x.distributable)[0]],
    ])
      if (!hero.includes(`${amount} ${label}`)) fail(`/goten/ hero: no "${amount} ${label}" (site-src/senzu.json)`)
    for (const [amount] of hero.matchAll(/£\d[\d,]*(?:\.\d\d)?/g))
      if (!dealAmounts.has(amount) && !senzu.investors.some((i) => amounts[i.name].has(amount)))
        fail(`/goten/ hero: ${amount} is not an amount of the Senzu round in site-src/senzu.json`)
  }
  // the films were made from this senzu.json: site-src/films.json is the record made when they were rendered (a written hash, not a
  // proof); it ties each film file to the data, so new data or a changed file without a new record fails
  const films = JSON.parse(read('site-src/films.json'))
  const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
  if (films.senzu !== sha('site-src/senzu.json')) fail('site-src/films.json: the films were made from a different site-src/senzu.json; render them again')
  // the Goten and Trunks films also read the worked example (the matches and the filled Trunks reply)
  if (films.example !== sha('site-src/blog-example.json'))
    fail('site-src/films.json: the films were made from a different site-src/blog-example.json; render them again')
  for (const [f, hash] of Object.entries(films.files ?? {}))
    if (sha(join(SITE, 'media', f)) !== hash) fail(`site/media/${f}: not the film recorded in site-src/films.json`)
  for (const f of ['vegeta-film.mp4', 'vegeta-film-wide.mp4', 'goten-film.mp4', 'trunks-film.mp4'])
    if (!films.files?.[f]) fail(`site-src/films.json: no record of ${f}`)
}

// headers (K9: one rule for the whole site, unchanged)
const vercel = JSON.parse(read(join(SITE, 'vercel.json')))
if (vercel.headers[0]?.source !== '/(.*)') fail('vercel.json: the first header rule must cover the whole site')
// besides it, only the Markdown type (plan 31), so no rule can weaken the site-wide headers
const MD_TYPE = { source: '/(.*)\\.md', headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }] }
if (vercel.headers.length !== 2 || JSON.stringify(vercel.headers[1]) !== JSON.stringify(MD_TYPE))
  fail('vercel.json: expected the site-wide header rule and the Markdown type rule only')
const csp = vercel.headers[0].headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? ''
// the demo uses relative paths: /trunks/demo without the slash must redirect, or its files would resolve one level up
for (const r of [
  '/bulma',
  '/goten',
  '/trunks',
  '/trunks/demo',
  '/explore',
  ...(existsSync('bulma-demo.lock') ? ['/bulma/demo'] : []),
  ...[...BLOGS, ...DOCS].map((url) => url.slice(0, -1)),
])
  if (!(vercel.redirects ?? []).some((x) => x.source === r && x.destination === r + '/')) fail(`vercel.json: no redirect from ${r} to ${r}/`)
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'"
if (csp !== CSP) fail(`CSP is not the approved policy: ${csp}`)

if (problems.length) {
  console.error(`site check: ${problems.length} problem(s)\n- ` + problems.join('\n- '))
  process.exit(1)
}
console.log(
  `site check: OK (${Object.keys(PAGES).length} pages, demo v${JSON.parse(read('trunks-demo.lock')).version} locked, 7 source-checked illustrations, script ${gz} bytes gzip)`,
)
