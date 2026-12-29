// Plan 51 A: every blog article also has its Markdown at /blog/<slug>.md, made only from the public page (never from the
// private drafts), and /llms.txt lists them in a Blog part (scripts/build-docs.mjs adds it). The head of each file gives the
// title, the date and the page address; a picture is its alt text and image address, a film only its title; links on the site
// become full addresses. Nothing outside the article body goes in: no nav, no "Keep reading", no feedback link.
// Use: node scripts/blog-md.mjs (writes site/blog/<slug>.md); check-site compares the files with blogMarkdown().
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const SITE_URL = 'https://vegeta-ops.vercel.app'
const BLOG = 'site/blog'

const ENTITIES = {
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
export const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
    if (!(e in ENTITIES)) throw new Error(`blog md: unknown entity ${m}`)
    return ENTITIES[e]
  })

// the page being converted, so a link to one of its own sections (#…) becomes a full address
let PAGE = ''
const absolute = (href) => (href.startsWith('#') ? PAGE + href : href.startsWith('/') ? SITE_URL + href : href)
// an address with brackets or spaces goes inside <> so the link stays one link
const target = (href) => (/[()\s<>]/.test(href) ? `<${href.replace(/[<>\s]/g, encodeURIComponent)}>` : href)
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s/>]|$)`))
  return m ? decode(m[1] ?? '') : null
}

// a small tree of the article body: only the tags the articles use; anything else stops the build
const VOID = new Set(['img', 'source', 'br'])
const KNOWN = new Set([
  'p',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'a',
  'strong',
  'em',
  'code',
  'blockquote',
  'figure',
  'img',
  'video',
  'source',
  'br',
  'div',
  'span',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
])
function parse(html) {
  const root = { tag: '#root', kids: [] }
  const stack = [root]
  const re = /<!--[\s\S]*?-->|<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/g
  let m
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue
    if (m[4] !== undefined) {
      stack.at(-1).kids.push(decode(m[4]))
      continue
    }
    const [, close, tag, rest] = m
    if (!KNOWN.has(tag)) throw new Error(`blog md: tag <${tag}> is not handled`)
    if (close) {
      if (stack.at(-1).tag !== tag) throw new Error(`blog md: </${tag}> closes <${stack.at(-1).tag}>`)
      stack.pop()
      continue
    }
    const node = { tag, open: `<${tag}${rest}>`, kids: [] }
    if (/\shidden\b/.test(rest) || (tag !== 'span' && /\saria-hidden="true"/.test(rest)))
      throw new Error(`blog md: hidden <${tag}> in an article body is not handled`)
    stack.at(-1).kids.push(node)
    if (!VOID.has(tag) && !rest.trimEnd().endsWith('/')) stack.push(node)
  }
  if (stack.length !== 1) throw new Error(`blog md: <${stack.at(-1).tag}> is not closed`)
  return root
}

const squash = (s) => s.replace(/\s+/g, ' ')
// text inside a block, with links and emphasis; aria-hidden spans (arrows) are left out
function inline(node) {
  if (typeof node === 'string') return squash(node).replace(/([\\`*_[\]])/g, '\\$1')
  const inner = () => node.kids.map(inline).join('')
  switch (node.tag) {
    case 'a':
      if (attr(node.open, 'href') == null) throw new Error('blog md: <a> without href')
      return `[${inner().trim()}](${target(absolute(attr(node.open, 'href')))})`
    case 'strong':
      return `**${inner().trim()}**`
    case 'em':
      return `*${inner().trim()}*`
    case 'code':
      return '`' + node.kids.join('') + '`'
    case 'br':
      return '\n'
    case 'span':
      return attr(node.open, 'aria-hidden') === 'true' ? '' : inner()
    default:
      throw new Error(`blog md: <${node.tag}> inside a paragraph`)
  }
}
const line = (node) =>
  node.kids
    .map(inline)
    .join('')
    .split('\n')
    .map((l) => l.trim())
    .join('  \n')
    .trim()
const cell = (node) =>
  line(node)
    .replace(/\|/g, '\\|')
    .replace(/ {2}\n/g, ' ')

function media(node) {
  const out = []
  for (const kid of node.kids) {
    if (typeof kid === 'string') {
      if (kid.trim()) throw new Error('blog md: text in a figure')
      continue
    }
    if (kid.tag === 'img') out.push(`![${attr(kid.open, 'alt')}](${target(absolute(attr(kid.open, 'src')))})`)
    else if (kid.tag === 'video') {
      const label = attr(kid.open, 'aria-label')
      // a film (with sound and captions) is named only; a silent figure is its description and its still picture
      if (attr(kid.open, 'data-film') !== null) out.push(`*${label}*`)
      else out.push(`![${label}](${target(absolute(attr(kid.open, 'poster')))})`)
    } else throw new Error(`blog md: <${kid.tag}> in a figure`)
  }
  return out
}

function blocks(node, out = []) {
  for (const kid of node.kids) {
    if (typeof kid === 'string') {
      if (kid.trim()) throw new Error(`blog md: loose text "${kid.trim().slice(0, 40)}"`)
      continue
    }
    switch (kid.tag) {
      case 'p':
        out.push(line(kid))
        break
      case 'h2':
        out.push('## ' + line(kid))
        break
      case 'h3':
        out.push('### ' + line(kid))
        break
      case 'ul':
      case 'ol': {
        const items = kid.kids.filter((k) => typeof k !== 'string')
        if (/\s(start|reversed|type)\b/.test(kid.open) || items.some((li) => /\svalue=/.test(li.open)))
          throw new Error(`blog md: <${kid.tag}> numbering is not handled`)
        out.push(items.map((li, i) => (kid.tag === 'ul' ? '- ' : `${i + 1}. `) + line(li)).join('\n'))
        break
      }
      case 'blockquote':
        out.push(
          blocks(kid)
            .map((b) =>
              b
                .split('\n')
                .map((l) => '> ' + l)
                .join('\n'),
            )
            .join('\n>\n'),
        )
        break
      case 'figure':
        out.push(...media(kid))
        break
      case 'div':
        blocks(kid, out)
        break
      case 'table': {
        const rows = []
        const walk = (n) => {
          for (const k of n.kids) {
            if (typeof k === 'string') continue
            if (k.tag === 'tr') rows.push(k.kids.filter((c) => typeof c !== 'string'))
            else walk(k)
          }
        }
        walk(kid)
        const width = Math.max(...rows.map((r) => r.length))
        if (!rows.length) throw new Error('blog md: a table with no rows')
        const head = rows[0].every((c) => c.tag === 'th') ? rows.shift() : null
        const fmt = (r) => '| ' + Array.from({ length: width }, (_, i) => (r[i] ? cell(r[i]) : '')).join(' | ') + ' |'
        const top = head ? fmt(head) : '| ' + Array(width).fill(' ').join(' | ') + ' |'
        out.push([top, '|' + Array(width).fill(' --- ').join('|') + '|', ...rows.map(fmt)].join('\n'))
        break
      }
      default:
        throw new Error(`blog md: <${kid.tag}> as a block`)
    }
  }
  return out
}

const pick = (html, re, what, slug) => {
  const m = html.match(re)
  if (!m) throw new Error(`blog md: ${slug}: no ${what}`)
  return m[1]
}

// where the article ends: the feedback line (a class of its own on education pages, a plain last paragraph on the product
// pages), "Keep reading" or the end of the article
export function bodyEnd(html, from = 0) {
  const end = Math.min(...['<p class="article__ask">', '<nav class="article__next"', '</article>'].map((e) => html.indexOf(e, from)).filter((i) => i >= 0))
  // the product pages' feedback line: a paragraph holding only the form link, with nothing after it but closing tags
  const tailForm = /<p>\s*<a href="https:\/\/docs\.google\.com\/forms\/[^"]*"\s*>[^<]*<\/a\s*>\.?\s*<\/p>(\s|<\/div>)*$/.exec(html.slice(from, end))
  return tailForm ? from + tailForm.index : end
}

// one article page -> { title, description, url, markdown }
export function articleMarkdown(slug, html) {
  try {
    return convert(slug, html)
  } catch (e) {
    throw new Error(`${slug}: ${e.message}`)
  }
}
function convert(slug, html) {
  const title = decode(pick(html, /<h1 class="article__title">([\s\S]*?)<\/h1>/, 'title', slug).trim())
  const description = decode(pick(html, /<meta\s+name="description"\s+content="([^"]*)"/, 'description', slug))
  const url = pick(html, /<link\s+rel="canonical"\s+href="([^"]*)"/, 'canonical address', slug)
  PAGE = url
  const head = pick(html, /<header class="article__head">([\s\S]*?)<\/header>/, 'header', slug)
  const lede = decode(pick(head, /<p class="article__lede">([\s\S]*?)<\/p>/, 'lede', slug).replace(/<[^>]+>/g, ''))
  const date = decode(pick(head, /<p class="article__date">([\s\S]*?)<\/p>/, 'date', slug).trim())
  const film = head.match(/<figure class="article__media">[\s\S]*?<\/figure>/)
  const start = html.indexOf('</header>', html.indexOf('<header class="article__head">')) + '</header>'.length
  const body = html.slice(start, bodyEnd(html, start))
  const parts = [`# ${squash(title)}`, squash(lede).trim(), `${date}. ${url}`]
  if (film) parts.push(...media(parse(film[0]).kids[0]))
  parts.push(...blocks(parse(body)))
  return { slug, title: squash(title), description, url, markdown: parts.join('\n\n') + '\n' }
}

// every article page on the blog (category pages and the index have no article head)
export function blogArticles() {
  return readdirSync(BLOG)
    .filter((d) => existsSync(join(BLOG, d, 'index.html')))
    .map((d) => [d, readFileSync(join(BLOG, d, 'index.html'), 'utf8')])
    .filter(([, html]) => html.includes('<header class="article__head">'))
    .map(([slug, html]) => articleMarkdown(slug, html))
}

export const blogMarkdownPath = (slug) => `/blog/${slug}.md`

// the Blog part of /llms.txt: the product articles in the blog index's order, then each category in education.json's order
export function blogLlms() {
  const articles = new Map(blogArticles().map((a) => [a.slug, a]))
  const edu = JSON.parse(readFileSync('site-src/education.json', 'utf8'))
  const index = readFileSync(join(BLOG, 'index.html'), 'utf8')
  const listed = new Set()
  const entry = (slug) => {
    const a = articles.get(slug)
    if (!a) throw new Error(`blog md: ${slug} is listed but has no article page`)
    listed.add(slug)
    return `- [${a.title}](${SITE_URL}${blogMarkdownPath(slug)}): ${a.description}`
  }
  const eduSlugs = new Set(edu.articles.map((a) => a.slug))
  const products = [...new Set([...index.matchAll(/href="\/blog\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))].filter((s) => articles.has(s) && !eduSlugs.has(s))
  const parts = [`\n## Blog: Bulma, Goten and Trunks\n`, ...products.map(entry)]
  for (const c of edu.categories) parts.push(`\n## Blog: ${c.name}\n`, ...edu.articles.filter((a) => a.category === c.id).map((a) => entry(a.slug)))
  for (const slug of articles.keys()) if (!listed.has(slug)) throw new Error(`blog md: ${slug} has no place in /llms.txt`)
  return parts
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = blogArticles()
  for (const a of all) writeFileSync(join(BLOG, `${a.slug}.md`), a.markdown)
  console.log(`blog md: ${all.length} articles written`)
}
