// Demos page (plan 47): extract the text of the Bulma scenes after "Ask to close" from the real app at bulma.ref. The static
// demo pack shows its closed deal only once it is over, not these steps, so this runs Bulma itself: a copy of vendor/bulma's HEAD in a temp dir, a Postgres
// container of its own, Bulma's own demo seed (the same Senzu Labs deal, lead and four investors as the pack), then the deal
// is closed through the screens, with the allocation worked out by the Goten engine Bulma pins.
// Plan 50 §3.1, §3.2: the run keeps the Senzu story's references and days. In this run's own copy of Bulma (never the Bulma
// repo) the step that issues a participation's payment reference takes the demo pack's reference for that deal and investor;
// it fails if Bulma moved that step. The database is Bulma's own faketime image (scripts/demo-export) and this process's clock
// moves with it (Bulma's exportClock): the seed runs on the pack's days (target close 2027-01-26, Tien paid 2026-10-30), then
// each later step on its own day, the closing on 2026-11-13. The browsers read the same time.
// What is set directly in the database, because no scene shows it: the company's, its controller's, the lead's and Krillin's
// checks, and the confirmation that the list of controllers is complete (a reviewer's step in the product).
// Use (after a Bulma release, with vendor/bulma at bulma.ref; needs Docker): node scripts/demos-extract-bulma-close.mjs,
// Prettier on site-src/demos-bulma-close.json, node scripts/build-demos.mjs, Prettier on site/demos, npm run site:check.
// Writes site-src/demos-bulma-close.json and site-src/demos-goten-handoff.json (the request Bulma exports, which the Goten
// extraction imports).
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import { serialise } from './demos-serialise.mjs'

const ref = readFileSync('bulma.ref', 'utf8').trim()
const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' }).trim()
if (process.env.BULMA_RUN) throw new Error('BULMA_RUN is not supported: the run changes its own copy of Bulma (plan 50 §3.1)')
const from = 'vendor/bulma'
if (git(from, 'rev-parse', 'HEAD') !== ref) throw new Error(`${from} is not at bulma.ref ${ref}`)
if (git(from, 'status', '--porcelain', '--untracked-files=no')) throw new Error(`${from} has local changes`)
const scratch = mkdtempSync(join(tmpdir(), 'demos-bulma-'))
const dir = scratch
execFileSync('sh', ['-c', `git -C vendor/bulma archive --format=tar ${ref} | tar -x -C "${scratch}"`])
// the demo pack's references, by investor, for the Senzu Labs deal (plan 50 §1.1): Goten and Trunks use the same ones
const PACK_REFS = { 'Son Goku': 'BU-HFMGTC', Yamcha: 'BU-GTBER3', Krillin: 'BU-V68WUZ', Tien: 'BU-QUEKC7' }
const packSnapshot = readFileSync('site/bulma/demo/data/snapshot.js', 'utf8')
for (const r of Object.values(PACK_REFS)) if (!packSnapshot.includes(r)) throw new Error(`${r} is not in the locked demo pack`)
{
  const f = join(dir, 'src/server/d3Invest.ts')
  const src = readFileSync(f, 'utf8')
  const issue = 'const ref = issueReference(prefix, randomInt, () => false)'
  const clash = "if ((e as { code?: string; constraint?: string }).constraint !== 'participation_reference_norm_key' || attempt >= 20) throw e"
  if (src.split(issue).length !== 2 || src.split(clash).length !== 2) throw new Error('Bulma moved the step that issues payment references (plan 50 §3.1)')
  writeFileSync(
    f,
    src
      .replace(
        issue,
        'const fixed = await (globalThis as { __siteReference?: (deal: string, user: string) => Promise<string | undefined> }).__siteReference?.(deal.id, who.id)\n        const ref = fixed ?? issueReference(prefix, randomInt, () => false)',
      )
      // a fixed reference that clashes is an error at once, not a new draw
      .replace(clash, `if (fixed) throw e\n          ${clash}`),
  )
}
execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: scratch, stdio: 'ignore' })
execFileSync('npm', ['run', 'build'], { cwd: dir, stdio: 'ignore' })
const load = (f) => import(pathToFileURL(join(dir, f)).href)
const freePort = () =>
  new Promise((done) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => done(port))
    })
  })

const EXTRACTION_FILES = ['scripts/demos-extract-bulma-close.mjs', 'scripts/demos-serialise.mjs']
const steps = createHash('sha256')
  .update(EXTRACTION_FILES.map((f) => readFileSync(f, 'utf8')).join('\n'))
  .digest('hex')
const out = { bulma: ref, version: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version, steps, scenes: {} }

const container = `site-bulma-close-${randomBytes(4).toString('hex')}`
const IMAGE = 'site-bulma-close-pg'
const DAY = 86_400_000
const HOUR = 3_600_000
const AT = Date.parse('2026-11-02T10:00:00.000Z') // the pack's clock
const PAST = { start: Date.parse('2026-09-14T10:00:00.000Z'), closing: Date.parse('2026-10-19T10:00:00.000Z') }
const day = (d) => Date.parse(`${d}T09:00:00.000Z`)
const dbPassword = randomBytes(12).toString('hex')
const dbPort = await freePort()
let browser, app, db, clock
const removeContainer = () => {
  try {
    execFileSync('docker', ['rm', '-f', '-v', container], { stdio: 'ignore' })
  } catch {}
}
// Ctrl-C or a kill skips the finally below
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    removeContainer()
    process.exit(1)
  })
try {
  execFileSync('docker', ['build', '-q', '-t', IMAGE, join(dir, 'scripts/demo-export')], { stdio: 'ignore' })
  execFileSync('docker', ['run', '-d', '--rm', '--name', container, '-e', `POSTGRES_PASSWORD=${dbPassword}`, '-p', `127.0.0.1:${dbPort}:5432`, IMAGE], {
    stdio: 'ignore',
  })
  const { migrate, ROLES } = await load('src/store/migrate.ts')
  const { pool, tx } = await load('src/store/db.ts')
  const { Keyring } = await load('src/store/crypto.ts')
  const { ensureInstance } = await load('src/store/packs.ts')
  const { buildServer } = await load('src/server/app.ts')
  const { bootstrapAdmin, createUser, grantRole } = await load('src/server/auth.ts')
  const { seedDemo } = await load('src/server/demoSeed.ts')
  const { codeAt, stepOf } = await load('src/lib/totp.ts')
  const { controllerListHash } = await load('src/lib/controllers.ts')
  const { realGoten } = await load('src/demo/gotenEngine.ts')
  const { exportClock } = await load('scripts/demo-export/clock.ts')
  const { demoScenario } = await load('src/demo/scenario.ts')

  const ownerUrl = `postgres://postgres:${dbPassword}@127.0.0.1:${dbPort}/postgres`
  const passwords = Object.fromEntries(ROLES.map((r) => [r, randomBytes(12).toString('hex')]))
  const owner = pool(ownerUrl, 2)
  owner.on?.('error', () => {})
  for (let i = 0, up = 0; up < 2; i++) {
    if (i > 60) throw new Error('the database did not start')
    up = await owner.query('SELECT 1').then(
      () => up + 1,
      () => 0,
    )
    await new Promise((r) => setTimeout(r, 1000))
  }
  clock = exportClock(container)
  clock.set(PAST.start)
  await migrate(ownerUrl, passwords)
  db = pool(`postgres://bulma_app:${passwords.bulma_app}@127.0.0.1:${dbPort}/postgres`)
  const k = new Keyring([{ id: 'k', key: randomBytes(32) }], 'k', randomBytes(32))
  await ensureInstance(db, k)
  await bootstrapAdmin(db, k, 'admin@close.demo.invalid', randomBytes(16).toString('hex'))
  app = await buildServer({ db, k, webRoot: join(dir, 'dist/web'), secureCookies: false })
  globalThis.__siteReference = async (dealId, userId) => {
    const [r] = (
      await owner.query(
        'SELECT u.name AS who, c.legal_name AS company FROM user_account u, investee i JOIN investee_company c ON c.id = i.company_id WHERE u.id = $1 AND i.deal_id = $2',
        [userId, dealId],
      )
    ).rows
    if (r?.company !== 'Senzu Labs Ltd') return undefined
    if (!PACK_REFS[r.who]) throw new Error(`no pack reference for ${r.who} in the Senzu Labs deal`)
    return PACK_REFS[r.who]
  }
  const otherDeals = AT - (Math.max(...demoScenario.investors.map((x) => x.daysAtStep)) + 1) * DAY
  const seeded = await seedDemo(app, db, k, {
    by: null,
    via: 'env',
    beforeInvestor: async (x) => clock.set(AT - x.daysAtStep * DAY - HOUR),
    beforeMoment: async (m) => clock.set(m === 'closing' ? PAST.closing : otherDeals),
  })
  clock.set(AT)
  const deal = seeded.deals.live
  const port = await freePort()
  await app.listen({ host: '127.0.0.1', port })
  const base = `http://127.0.0.1:${port}`

  // two reviewers: the release sheet's second person is never the one who prepared it
  const staff = async (name) => {
    const s = {
      name,
      email: `${name.toLowerCase().replace(/\W+/g, '-')}@close.demo.invalid`,
      password: randomBytes(16).toString('hex'),
      secret: randomBytes(20),
    }
    await tx(db, async (c) => {
      const id = await createUser(c, k, { email: s.email, name, password: s.password, by: null })
      const e = k.encrypt(s.secret)
      await c.query(
        'UPDATE user_account SET must_change_password = false, mfa_secret = $2, mfa_key_id = $3, mfa_wrapped_key = $4, mfa_enabled_at = now() WHERE id = $1',
        [id, e.ciphertext, e.keyId, e.wrappedDek],
      )
      await grantRole(c, k, id, 'reviewer', null)
    })
    return s
  }
  const [first, second] = [await staff('First reviewer'), await staff('Second reviewer')]

  // the checks no scene shows
  const sql = async (text, args = []) => (await owner.query(text, args)).rows
  await sql("UPDATE investee_company SET verified_at = now(), verified_until = '2099-12-31' WHERE id IN (SELECT company_id FROM investee WHERE deal_id = $1)", [
    deal,
  ])
  await sql("UPDATE investee SET status = 'approved' WHERE deal_id = $1", [deal])
  await sql(
    "INSERT INTO kyc_case (id, entity_id, entity_version, provider, status, decided_at, expires_on) SELECT gen_random_uuid(), e.id, e.current_version, 'manual', 'approved', now(), '2099-12-31' FROM legal_entity e WHERE e.owner_user = $1",
    [seeded.accounts.lead.id],
  )
  const [inv] = await sql('SELECT id FROM investee WHERE deal_id = $1', [deal])
  await sql(
    "INSERT INTO investee_controller (id, investee_id, name, email, kind, ownership_bps, status, decided_by, decided_at, expires_on, added_by) VALUES (gen_random_uuid(), $1, 'Korin', 'korin@close.demo.invalid', 'controller', 0, 'approved', $2, now(), '2099-12-31', $2)",
    [inv.id, seeded.accounts.lead.id],
  )
  const people = await sql('SELECT id, name, email, kind, ownership_bps FROM investee_controller WHERE investee_id = $1 AND removed_at IS NULL', [inv.id])
  await sql('INSERT INTO controller_list_review (investee_id, list_sha256, confirmed_by) VALUES ($1, $2, $3)', [
    inv.id,
    controllerListHash(people.map((r) => ({ id: r.id, name: r.name, email: r.email, kind: r.kind, ownershipBps: r.ownership_bps }))),
    seeded.accounts.lead.id,
  ])

  browser = await chromium.launch()
  const open = async (who) => {
    const r = await fetch(`${base}/api/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: who.email, password: who.password, ...(who.secret ? { code: codeAt(who.secret, stepOf(Date.now())) } : {}) }),
    })
    const cookie = /bulma_session=([^;]+)/.exec(r.headers.get('set-cookie') ?? '')?.[1]
    if (!r.ok || !cookie) throw new Error(`sign-in of ${who.name} refused (${r.status})`)
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Europe/London', locale: 'en-GB' })
    context.setDefaultTimeout(45_000)
    await context.addCookies([{ name: 'bulma_session', value: cookie, url: base }])
    // the page's own "today" (a form's default date) is the run's clock
    await context.clock.install({ time: Date.now() })
    return context.newPage()
  }
  // each step on its day: a fresh sign-in, since a session does not last the days between
  const id = (page, t) => page.getByTestId(t)
  const says = async (loc, t) => loc.filter({ hasText: t }).first().waitFor()
  // a scene: one panel of the screen as it is now, read at both widths, with the heading the card carries
  const read = async (key, view, page, loc, head) => {
    const scene = { view, head }
    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 })
      await page.getByRole('heading', { name: head, exact: true }).first().waitFor()
      // Bulma sets the hint apart from what was received by layout, not a space ("of £25,500.00.If they"): the drawn text separates them
      const gap = (t) => t.replace(/(\.\d\d\.)(If they )/g, '$1 $2')
      scene[width === 1440 ? 'wide' : 'narrow'] = (await loc.evaluate(serialise)).map((l) => (Array.isArray(l) ? l.map(gap) : gap(l)))
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    out.scenes[key] = scene
  }

  const by = Object.fromEntries(seeded.accounts.investors.map((x) => [x.name, x]))

  // 3 November: Krillin's check passes; Krillin and Yamcha sign
  clock.set(day('2026-11-03'))
  await sql(
    "UPDATE kyc_case SET status = 'approved', decided_at = now(), expires_on = '2099-12-31' WHERE status <> 'approved' AND entity_id IN (SELECT id FROM legal_entity WHERE owner_user = $1)",
    [by.Krillin.id],
  )
  for (const name of ['Yamcha', 'Krillin']) {
    const p = await open(by[name])
    await p.goto(`${base}/invest/${deal}`)
    const card = id(p, 'participation')
    await card.getByRole('button', { name: 'Deal sheet' }).click()
    await card.getByLabel(/I have read this document/).check()
    await card.getByLabel('Type your full name to sign').fill(name)
    await card.getByRole('button', { name: 'Sign', exact: true }).click()
    await id(p, 'instructions').waitFor()
    await p.context().close()
  }
  // the money, each on its day (plan 50 §1.3): Goku and Krillin in full, Yamcha £15,300 of £25,500 (Tien's came in on 30 October)
  for (const [date, name, amount] of [
    ['2026-11-04', 'Son Goku', '10200.00'],
    ['2026-11-06', 'Krillin', '5100.00'],
    ['2026-11-09', 'Yamcha', '15300.00'],
  ]) {
    clock.set(day(date))
    const r = await open(first)
    await r.goto(`${base}/review/${deal}`)
    const row = id(r, 'receipts').locator(':scope > ul > li').filter({ hasText: name })
    await row.getByLabel(/^Amount/).fill(amount)
    await row.getByLabel(/^Received on/).fill(date)
    await row.getByLabel(/^Payer name/).fill(name)
    await row.getByLabel(/^Payer account/).fill('12345678')
    await row.getByRole('button', { name: 'Record money received' }).click()
    // the payment's own record, not "held £": the row says "held £0.00" before the payment is saved, and the clock must not move on
    // to the next day until it is
    await says(row, `£${Number(amount).toLocaleString('en-GB', { minimumFractionDigits: 2 })} on ${date} from ${name}`)
    await r.context().close()
  }

  // 13 November: the closing, all of it on the settlement day
  clock.set(day('2026-11-13'))
  const lead = await open(seeded.accounts.lead)
  const r1 = await open(first)

  // the lead asks to close, then decides for Yamcha
  await lead.goto(`${base}/deals/${deal}`)
  const closing = id(lead, 'deal-life').getByTestId('closing')
  await closing.getByRole('checkbox', { name: /I want to close/ }).check()
  await closing.getByRole('button', { name: 'Ask to close' }).click()
  await id(lead, 'closing-asked').waitFor()
  const decisions = id(lead, 'lead-decisions')
  await says(id(lead, 'decisions-open'), 'Decisions still needed: 1.')
  await read('M2', 'lead', lead, decisions, 'Closing decisions')
  await decisions.getByRole('button', { name: 'Go ahead with what has arrived' }).click()
  await says(id(lead, 'decisions-open'), 'Every decision is made.')

  // a reviewer starts closing, exports the allocation, and reads Goten's result back
  await r1.goto(`${base}/review/${deal}`)
  const rc = id(r1, 'review-closing')
  await rc.getByRole('button', { name: 'Start closing' }).click()
  await says(id(r1, 'review-closing-said'), 'Closing has started.')
  const handoff = id(r1, 'review-handoff')
  await handoff.getByRole('button', { name: 'Export the allocation' }).click()
  const request = await id(r1, 'handoff-text').inputValue()
  await handoff.getByLabel("Goten's result").fill(await realGoten(request))
  await handoff.getByRole('button', { name: 'Read the result back' }).click()
  await id(r1, 'handoff-taken').waitFor()

  // the lead checks and confirms
  await lead.reload()
  const final = id(lead, 'final-amounts')
  await final.getByLabel('I have checked these amounts').waitFor()
  await read('M4', 'lead', lead, final, 'Final amounts')
  await final.getByLabel('I have checked these amounts').check()
  await final.getByRole('button', { name: 'Confirm the final amounts' }).click()
  await id(lead, 'final-confirmed').waitFor()

  // the company's account, given by the lead and checked by a reviewer; the company's agreement
  const bank = id(lead, 'lead-bank')
  await bank.getByLabel(/^Account holder/).fill('Senzu Labs Ltd')
  await bank.getByLabel(/^Sort code/).fill('10-20-30')
  await bank.getByLabel(/^Account number/).fill('11112222')
  await bank.getByRole('button', { name: 'Give the account' }).click()
  await says(id(lead, 'bank-status'), "Waiting for a reviewer's check")
  await r1.reload()
  const checked = id(r1, 'review-bank')
  await checked.getByLabel(/^How you checked it/).fill('Called the company on the number in its filed accounts.')
  await checked.getByRole('button', { name: 'The account is checked' }).click()
  await says(checked.getByTestId('bank-status'), 'Checked')
  for (const s of ['company_papers', 'signing']) {
    const t = rc.locator(`[data-testid="task"][data-stage="${s}"]`)
    await t.getByRole('button', { name: /^Mark/ }).click()
    await says(t.getByTestId('task-status'), 'Done')
  }

  // one reviewer prepares the release sheet, the second approves it
  const sheet = id(r1, 'release-sheet')
  const amount = await id(r1, 'sheet-amount').innerText()
  await sheet.getByRole('button', { name: 'Prepare the release sheet' }).click()
  await says(id(r1, 'sheet-status'), 'Waiting for a second person')
  const r2 = await open(second)
  await r2.goto(`${base}/review/${deal}`)
  const toApprove = id(r2, 'release-sheet')
  await toApprove.getByRole('button', { name: 'Approve the release sheet' }).waitFor()
  await read('M5', 'reviewer', r2, toApprove, 'Release sheet')
  await toApprove.getByRole('button', { name: 'Approve the release sheet' }).click()
  await says(id(r2, 'sheet-status'), 'Approved: the company can be paid')

  // the payout is recorded, the certificates go out, the deal is closed
  await r1.reload()
  const payout = id(r1, 'record-payout')
  await payout.getByLabel(/^Paid on/).fill('2026-11-13')
  await payout.getByLabel(/^Amount/).fill(amount.replace(/[£,]/g, ''))
  await payout.getByLabel(/^How you know it went/).fill('Statement line SENZU-1')
  await payout.getByRole('button', { name: 'Record the payout' }).click()
  await says(id(r1, 'payouts-said'), 'The payout is recorded. The deal is settled.')
  const after = id(r1, 'review-after-close')
  const { renderPdf } = await load('src/server/pdf.ts')
  await id(r1, 'review-agreement')
    .getByLabel(/^Add the signed agreement/)
    .setInputFiles({
      name: 'investment-agreement.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(await renderPdf([{ text: 'Investment agreement' }], 'Agreement')),
    })
  await id(r1, 'agreement-added').waitFor()
  await after.getByRole('button', { name: 'Send the documents' }).click()
  await says(id(r1, 'documents-sent'), 'Every investor has their certificate.')
  await after.getByRole('button', { name: 'Close the deal', exact: true }).click()
  await after.getByRole('button', { name: 'Yes, close the deal' }).click()
  await says(id(r1, 'review-state'), 'Closed')

  const goku = await open(by['Son Goku'])
  await goku.goto(`${base}/invest/${deal}`)
  await id(goku, 'my-investment-documents').waitFor()
  await read('M7', 'investor', goku, id(goku, 'investment-records'), 'Your investment')

  // the story's facts held in this run (plan 50 §3.1, §3.2)
  const refs = await sql('SELECT u.name, p.reference FROM participation p JOIN user_account u ON u.id = p.user_id WHERE p.deal_id = $1', [deal])
  if (refs.length !== 4 || refs.some((r) => PACK_REFS[r.name] !== r.reference))
    throw new Error(`Senzu references are not the pack's: ${refs.map((r) => `${r.name} ${r.reference}`).join(', ')}`)
  const [{ target_close }] = await sql("SELECT to_char(target_close, 'YYYY-MM-DD') AS target_close FROM deal WHERE id = $1", [deal])
  if (target_close !== '2027-01-26') throw new Error(`target close is ${target_close}, not 2027-01-26`)
  const days = await sql(
    "SELECT u.name, to_char(r.received_on, 'YYYY-MM-DD') AS d FROM receipt r JOIN participation p ON p.id = r.participation_id JOIN user_account u ON u.id = p.user_id WHERE p.deal_id = $1 AND r.reversed_at IS NULL",
    [deal],
  )
  const want = { Tien: '2026-10-30', 'Son Goku': '2026-11-04', Krillin: '2026-11-06', Yamcha: '2026-11-09' }
  if (days.length !== 4 || days.some((r) => want[r.name] !== r.d)) throw new Error(`received days: ${days.map((r) => `${r.name} ${r.d}`).join(', ')}`)
  const text = JSON.stringify(out.scenes)
  console.log('dates on the screens:', [...new Set(text.match(/\b\d{1,2} [A-Z][a-z]+ \d{4}\b|\b\d{4}-\d\d-\d\d\b/g) ?? [])].join(', ') || 'none')
  writeFileSync('site-src/demos-bulma-close.json', JSON.stringify(out, null, 1) + '\n')
  writeFileSync('site-src/demos-goten-handoff.json', request.endsWith('\n') ? request : request + '\n')
  await owner.end()
  console.log(`demos-bulma-close.json: ${Object.keys(out.scenes).length} scenes from Bulma ${out.version} at ${ref.slice(0, 7)}`)
} finally {
  await browser?.close().catch(() => {})
  await app?.close().catch(() => {})
  await db?.end().catch(() => {})
  clock?.uninstall()
  removeContainer()
  rmSync(scratch, { recursive: true, force: true })
}
process.exit(process.exitCode ?? 0)
