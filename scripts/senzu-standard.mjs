// Plan 50 §1.5: the standard data file of the Senzu Labs round, site-src/senzu.json. Never written by hand.
// Sources, in this order and never in a circle: Bulma's locked demo pack (site/bulma/demo, bulma-demo.lock) for the people,
// references, commitments, amounts due and terms; Goten at goten.ref (vendor/goten: its built-in sample and the results it
// froze in scripts/oracle/senzu_expected.json, Test Plan §3 and §3.1) for the bank lines, reconciliation, allocation, shares
// and exit, never recomputed here; Trunks' locked demo pack (site/trunks/demo, trunks-demo.lock) for the emails and the full
// text of each reply. The script checks that the three agree on the same person and field and stops on any difference.
// Articles, figures, films and checks read senzu.json only.
// Use: node scripts/senzu-standard.mjs (writes site-src/senzu.json); --check compares with the committed file and writes nothing.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const OUT = 'site-src/senzu.json'
const problems = []
const expect = (ok, message) => ok || problems.push(message)
const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const loadGlobal = (file, name) => {
  const box = {}
  new Function('globalThis', readFileSync(file, 'utf8'))(box)
  return box[name]
}
const minor = (v) => Number(v)

// ---- pins
const gotenRef = readFileSync('goten.ref', 'utf8').trim()
const trunksRef = readFileSync('trunks.ref', 'utf8').trim()
const bulmaLock = json('bulma-demo.lock')
const trunksLock = json('trunks-demo.lock')
// GOTEN_DIR set (the daily Product drift run, Goten at its latest main): the pin is not required, and --check compares the figures
// only, so the run fails when Goten's sample or frozen results change, not merely because its commit moved
const GOTEN = process.env.GOTEN_DIR ?? 'vendor/goten'
const DRIFT = Boolean(process.env.GOTEN_DIR)
const gotenHead = execFileSync('git', ['-C', GOTEN, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
if (!DRIFT && gotenHead !== gotenRef) throw new Error(`vendor/goten is at ${gotenHead}, goten.ref is ${gotenRef}: run npm run goten:fetch`)
expect(trunksLock.commit === trunksRef, `trunks-demo.lock is from ${trunksLock.commit}, trunks.ref is ${trunksRef}`)
for (const [lock, dir] of [
  [bulmaLock, 'site/bulma/demo'],
  [trunksLock, 'site/trunks/demo'],
])
  for (const f of ['data/snapshot.js', 'snapshot-info.json'])
    expect(lock.files[f] === sha256(`${dir}/${f}`), `${dir}/${f} is not the file ${lock.package} locks`)

// ---- Bulma: the deal, its people and what each owes (the pack is recorded at its own clock, before any money but Tien's)
const B = loadGlobal('site/bulma/demo/data/snapshot.js', 'BULMA_DEMO')
const dealKey = Object.keys(B.get).find((k) => /^lead GET \/api\/deals\/[0-9a-f-]+$/.test(k) && B.get[k].body?.draft?.basics?.name === 'Senzu Labs round')
if (!dealKey) throw new Error('no Senzu Labs round in the Bulma pack')
const dealId = dealKey.split('/').pop()
const bDeal = B.get[dealKey].body
const bTerms = bDeal.draft.terms
const bParts = B.get[`reviewer GET /api/review/deals/${dealId}/participations`].body.participations
const bPanel = B.get[`lead GET /api/deals/${dealId}/panel`].body
const bInvestorView = Object.entries(B.get).find(([k, v]) => k.startsWith('investor GET /api/my/deals/') && v.body?.name === 'Senzu Labs round')?.[1].body
const instructions = Object.entries(B.get)
  .filter(([k]) => /^investor GET \/api\/my\/participations\/[^/]+\/instructions$/.test(k))
  .map(([, v]) => v.body)
  .find((b) => bParts.some((p) => p.reference === b.reference))
expect(bInvestorView, 'the Bulma pack has no investor view of the Senzu Labs round')
expect(instructions, 'the Bulma pack has no payment instructions for a Senzu Labs round investor')

// ---- Goten: the built-in sample at goten.ref and the results it froze
const sample = await import(pathToFileURL(resolve(GOTEN, 'src/lib/sample.ts')).href)
const oracle = json(`${GOTEN}/scripts/oracle/senzu_expected.json`)
const appExpected = json(`${GOTEN}/src/lib/sample.expected.json`)
const main = oracle.main

// ---- Trunks: every email of the demo pack and the reply drafted for it
const T = loadGlobal('site/trunks/demo/data/snapshot.js', 'TRUNKS_DEMO')

// ---- the deal: Bulma's terms, checked against Goten's settings
const deal = {
  name: bDeal.draft.basics.name,
  company: bDeal.draft.company.legal_name,
  companyContact: bDeal.draft.company.contact_name,
  currency: bTerms.currency,
  structure: bDeal.draft.basics.structure,
  preMoney: minor(bTerms.pre_money_minor),
  sharePriceMicros: minor(bTerms.share_price_micros),
  cap: minor(bTerms.allocation_minor),
  minimum: minor(bInvestorView?.key_terms?.min_commitment_minor),
  targetClose: bTerms.target_close,
  asOf: sample.SAMPLE_SETTINGS.asOf,
  agedThresholdDays: sample.SAMPLE_SETTINGS.agedThresholdDays,
  leadFee: {
    bps: sample.SAMPLE_FEES[0].value,
    basis: sample.SAMPLE_SETTINGS.feeBasis,
    payer: sample.SAMPLE_FEES[0].payer,
    bulma: bInvestorView?.key_terms?.lead_fee,
  },
  platformFee: {
    bps: sample.SAMPLE_PLATFORM_FEE.rateBps,
    minimum: sample.SAMPLE_PLATFORM_FEE.minimum,
    maximum: sample.SAMPLE_PLATFORM_FEE.maximum,
    payer: sample.SAMPLE_PLATFORM_FEE.payer,
  },
  carry: bInvestorView?.key_terms?.carry,
}
expect(sample.SAMPLE_SETTINGS.name === deal.name, `Goten's sample is "${sample.SAMPLE_SETTINGS.name}", Bulma's deal "${deal.name}"`)
expect(sample.SAMPLE_SETTINGS.currency === deal.currency, 'currency differs between Bulma and Goten')
expect(sample.SAMPLE_PRICE_MICROS === deal.sharePriceMicros, 'share price differs between Bulma and Goten')
expect(sample.SAMPLE_CAP === deal.cap, 'round cap differs between Bulma and Goten')
expect(sample.SAMPLE_SETTINGS.minimum === deal.minimum, 'minimum commitment differs between Bulma and Goten')
expect(
  deal.leadFee.bps === 200 && deal.leadFee.basis === 'onTop' && /^2\.00% added on top of the commitment$/.test(deal.leadFee.bulma ?? ''),
  'the lead fee is not 2% on top in both',
)
const bPlat = bInvestorView?.key_terms?.platform_fee
expect(
  bPlat && bPlat.rate === `${(deal.platformFee.bps / 100).toFixed(2)}%` && bPlat.payer === deal.platformFee.payer,
  'the platform fee differs between Bulma and Goten',
)
expect(deal.carry === `${(sample.SAMPLE_EXIT.carry.k / 100).toFixed(2)}%`, 'carry differs between Bulma and Goten')

// ---- people: one row per investor, joined by reference; Bulma, Goten and its frozen results must agree on every shared field
const panelBy = Object.fromEntries(bPanel.rows.map((r) => [r.participation_id, r]))
const linesBy = Object.fromEntries(sample.SAMPLE_BANK.map((l) => [l.id, l]))
const investors = sample.SAMPLE_COMMITMENTS.map((g) => {
  const b = bParts.find((p) => p.reference === g.reference)
  expect(b, `${g.name} ${g.reference}: no participation with that reference in the Bulma pack`)
  const panel = panelBy[b?.id] ?? {}
  const rec = main.reconcile.investors[g.id]
  const alloc = main.allocation.investors[g.id]
  const ex = main.exit.investors[g.id]
  const lines = Object.entries(main.reconcile.lines)
    .filter(([, l]) => l.assignedTo === g.id)
    .map(([id, l]) => ({
      id,
      date: linesBy[id].date,
      amount: linesBy[id].amount,
      payer: linesBy[id].payer,
      reference: linesBy[id].reference,
      status: l.status,
    }))
  const commitment = minor(panel.commitment_minor)
  expect(b?.name === g.name, `${g.reference}: Bulma says ${b?.name}, Goten ${g.name}`)
  expect(minor(b?.cash_due_minor) === g.cashDue, `${g.name}: amount due ${b?.cash_due_minor} in Bulma, ${g.cashDue} in Goten`)
  expect(commitment + Math.round((commitment * deal.leadFee.bps) / 10000) === g.cashDue, `${g.name}: commitment plus 2% is not the amount due`)
  expect(rec.cashDue === g.cashDue, `${g.name}: Goten's frozen cash due differs from its sample`)
  expect(lines.reduce((s, l) => s + l.amount, 0) === rec.received, `${g.name}: bank lines do not add up to the frozen amount received`)
  expect(alloc.invested + alloc.fee + alloc.refund === main.reconcile.handoff[g.id], `${g.name}: invested + fee + refund is not what was handed off`)
  const app = {
    rec: appExpected.reconcile.find((r) => r.id === g.id),
    alloc: appExpected.allocation.find((r) => r.id === g.id),
    exit: appExpected.exit.find((r) => r.id === g.id),
  }
  expect(app.rec?.received === rec.received, `${g.name}: the app's and the oracle's frozen receipts differ`)
  expect(app.alloc?.invested === alloc.invested && app.alloc?.refund === alloc.refund, `${g.name}: the app's and the oracle's allocations differ`)
  expect(Object.values(app.alloc?.fees ?? {}).reduce((s, v) => s + v, 0) === alloc.fee, `${g.name}: the app's and the oracle's fees differ`)
  expect(app.exit?.capital === alloc.invested, `${g.name}: the app's exit capital is not the amount invested`)
  expect(app.alloc?.shares === (alloc.microShares / 1e6).toFixed(6), `${g.name}: the app's and the oracle's shares differ`)
  expect(app.exit?.distribution === ex.distribution, `${g.name}: the app's and the oracle's exits differ`)
  return {
    id: g.id,
    name: g.name,
    email: g.email,
    reference: g.reference,
    scheme: g.scheme,
    commitment,
    cashDue: g.cashDue,
    bulmaStatus: { at: B.clock, status: b?.status, held: minor(b?.held_minor) },
    lines,
    received: rec.received,
    reconcileStatus: rec.status,
    outstanding: rec.cashDue - rec.received,
    handedOff: main.reconcile.handoff[g.id],
    invested: alloc.invested,
    leadFee: alloc.fee,
    refund: alloc.refund,
    shares: (alloc.microShares / 1e6).toFixed(6),
    exit: { capital: ex.capital, distribution: ex.distribution, gain: ex.gain, multiple: (ex.multiple100 / 100).toFixed(2) },
  }
})
expect(bParts.length === investors.length, `Bulma has ${bParts.length} people in the deal, Goten ${investors.length}`)
expect(
  investors.every((i) => i.commitment === i.invested || i.reconcileStatus !== 'paid'),
  'someone paid in full but invests less than the commitment',
)

// the payment instructions an investor sees in Bulma (the article's payment figure)
const payer = investors.find((i) => i.reference === instructions?.reference)
const payment = instructions && {
  investor: payer?.name,
  reference: instructions.reference,
  due: minor(instructions.due_minor),
  payBy: instructions.pay_by,
  account: {
    name: instructions.account.account_name,
    sortCode: instructions.account.sort_code,
    number: instructions.account.account_number,
    holder: instructions.account.holder,
  },
  breakdown: instructions.breakdown.map((b) => ({ label: b.label, amount: minor(b.minor) })),
}
expect(payment?.due === payer?.cashDue, 'the Bulma payment instructions show another amount than the amount due')

// ---- bank lines that are nobody's, and the totals
const bank = sample.SAMPLE_BANK.map((l) => ({
  id: l.id,
  date: l.date,
  amount: l.amount,
  payer: l.payer,
  reference: l.reference,
  before: main.reconcileBeforeReview.lines[l.id].status,
  after: main.reconcile.lines[l.id].status,
  investor: investors.find((i) => i.id === main.reconcile.lines[l.id].assignedTo)?.name ?? null,
  score: main.reconcileBeforeReview.lines[l.id].candidates[0]?.score ?? null,
}))

// ---- Trunks: every email, matched to the person by reference; amounts must be something the story has for that person
const emails = Object.values(T.details)
  .sort((a, b) => a.id.localeCompare(b.id))
  .map((c) => {
    const field = (name) => c.fields.find((f) => f.field === name)?.value ?? null
    const reply = c.e3.replies[0] ?? null
    return {
      id: c.id,
      receivedAt: c.receivedAt,
      from: c.from,
      fromName: c.fromName,
      subject: c.subject,
      risk: c.risk,
      queue: c.queue,
      types: c.e3.adopted,
      reference: field('reference'),
      amount: field('amount') ?? field('new_amount'),
      payerName: field('payer_name'),
      date: field('payment_date') ?? field('value_date'),
      ledger: c.e3.links?.ledger ?? null,
      // payment messages read by code: the UETR, amount and value date, as the case shows them
      evidence: (c.extraction?.evidence ?? []).map((v) => ({ source: v.source, amount: v.minor, currency: v.currency, valueDate: v.valueDate ?? null })),
      uetrs: (c.extraction?.uetrs ?? []).map((u) => u.value),
      reply: reply && { template: reply.templateId, to: reply.recipient, subject: reply.subject, text: reply.text },
    }
  })
const pounds = (p) => `£${(p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`
for (const e of emails) {
  // an email about a payment names whose payment it is, and Trunks has looked it up in the ledger
  if (e.types.some((t) => /^payment_/.test(t)) && e.fromName !== deal.companyContact)
    expect(e.reference && e.ledger !== null, `Trunks ${e.id}: a payment email with no reference or no ledger state`)
  if (!e.reference) continue
  const who = investors.find((i) => i.reference === e.reference)
  expect(who, `Trunks ${e.id}: reference ${e.reference} is nobody's in the deal`)
  if (!who) continue
  if (e.payerName) expect(e.payerName.startsWith(who.name), `Trunks ${e.id}: payer ${e.payerName} for ${who.name}'s reference ${e.reference}`)
  const sender = investors.find((i) => i.name === e.fromName || i.email === e.from)
  if (sender) expect(sender === who && sender.email === e.from, `Trunks ${e.id}: ${e.fromName} <${e.from}> writes about ${who.name}'s reference ${e.reference}`)
  if (e.reply) expect(e.reply.to === who.email, `Trunks ${e.id}: the reply goes to ${e.reply.to}, not ${who.email}`)
  if (e.amount) {
    const known = [who.cashDue, who.received, who.outstanding, who.commitment, ...who.lines.map((l) => l.amount)].map(pounds)
    expect(known.includes(e.amount), `Trunks ${e.id}: ${e.amount} is none of ${who.name}'s amounts (${[...new Set(known)].join(', ')})`)
  }
  if (e.date && e.types.some((t) => t.startsWith('payment'))) {
    const dates = who.lines.map((l) => l.date)
    // a balance an investor says was sent after the as-of date is not in Goten's statement: Goten never booked it
    expect(
      dates.includes(e.date) || e.date > deal.asOf || (e.amount === pounds(who.outstanding) && who.outstanding > 0),
      `Trunks ${e.id}: ${who.name} paid on ${e.date}? Goten has ${dates.join(', ')}`,
    )
  }
  // Trunks' ledger state is Goten's: paid in full is "received", anything short is "not_received"
  if (e.ledger !== null)
    expect(
      e.ledger === (who.reconcileStatus === 'paid' ? 'received' : 'not_received'),
      `Trunks ${e.id}: ledger ${e.ledger}, Goten has ${who.name} ${who.reconcileStatus}`,
    )
  for (const v of e.evidence) {
    expect(v.currency === deal.currency, `Trunks ${e.id}: the ${v.source} is in ${v.currency}, the deal in ${deal.currency}`)
    expect(!v.valueDate || v.valueDate <= e.receivedAt.slice(0, 10), `Trunks ${e.id}: the ${v.source} is dated ${v.valueDate}, after the email`)
    if (e.amount) expect(e.amount === pounds(v.amount), `Trunks ${e.id}: the email says ${e.amount}, the ${v.source} ${pounds(v.amount)}`)
    expect(
      who.lines.some((l) => l.amount === v.amount && l.date === v.valueDate) || (v.amount === who.outstanding && who.outstanding > 0),
      `Trunks ${e.id}: the ${v.source} shows ${pounds(v.amount)} on ${v.valueDate}, not a line of ${who.name}'s`,
    )
  }
  if (e.reply?.text) {
    // a Senzu investor's reference: the reply is about the Senzu Labs round
    for (const m of e.reply.text.matchAll(/\bfor ([A-Z][\w ]+? round)\b/g)) expect(m[1] === deal.name, `Trunks ${e.id}: the reply names "${m[1]}"`)
    for (const m of e.reply.text.matchAll(/BU-[A-Z0-9]{6}/g))
      expect(m[0] === who.reference, `Trunks ${e.id}: the reply names ${m[0]}, the email is about ${who.reference}`)
    for (const m of e.reply.text.matchAll(/GBP ([\d,]+\.\d\d)/g)) {
      const known = [who.cashDue, who.received, who.outstanding].map((p) => (p / 100).toLocaleString('en-GB', { minimumFractionDigits: 2 }))
      expect(known.includes(m[1]), `Trunks ${e.id}: the reply says GBP ${m[1]}, not one of ${who.name}'s amounts`)
    }
    if (/paid the full amount due/.test(e.reply.text))
      expect(who.reconcileStatus === 'paid', `Trunks ${e.id}: the reply says ${who.name} paid in full; Goten says ${who.reconcileStatus}`)
  }
}

// ---- assemble
const totals = main.allocation.totals
const steps = main.exit.steps
const out = {
  about:
    'The Senzu Labs round as Bulma, Goten and Trunks have it (plan 50 §1.5). Written by scripts/senzu-standard.mjs from the pinned packs and Goten; do not edit. Money in pence, shares as Goten shows them (six decimals), dates YYYY-MM-DD. Articles, figures, films and checks read this file only.',
  sources: {
    bulma: { pack: bulmaLock.package, sha256: bulmaLock.sha256, commit: bulmaLock.commit, recordedAt: B.clock, kept: bulmaLock.kept ?? null },
    goten: {
      ref: gotenRef,
      sample: sha256(`${GOTEN}/src/lib/sample.ts`),
      oracle: sha256(`${GOTEN}/scripts/oracle/senzu_expected.json`),
      app: sha256(`${GOTEN}/src/lib/sample.expected.json`),
    },
    trunks: { pack: trunksLock.package, sha256: trunksLock.sha256, commit: trunksLock.commit, ref: trunksRef },
  },
  deal,
  investors,
  payment,
  bank,
  reconciliation: { beforeReview: main.reconcileBeforeReview.totals, afterReview: main.reconcile.totals, chase: main.reconcile.chase },
  allocation: {
    received: totals.received,
    participants: totals.participants,
    totalInvested: totals.totalInvested,
    investorFees: totals.investorFees,
    refunds: totals.refunds,
    companyFees: totals.companyFees,
    wire: totals.wire,
    platformFee: totals.platformFee,
    platformFeePayer: totals.platformFeePayer,
    leadInvoice: totals.leadInvoice,
    shares: (investors.reduce((s, i) => s + Math.round(Number(i.shares) * 1e6), 0) / 1e6).toFixed(6),
  },
  exit: {
    proceeds: sample.SAMPLE_EXIT.proceeds,
    exitCosts: sample.SAMPLE_EXIT.exitCosts,
    years: sample.SAMPLE_EXIT.years100 / 100,
    carryPercent: sample.SAMPLE_EXIT.carry.k / 100,
    hurdlePercent: sample.SAMPLE_EXIT.carry.h / 100,
    catchUpPercent: sample.SAMPLE_EXIT.carry.c / 100,
    ...steps,
  },
  whatIf: oracle.whatIf,
  emails,
  illustration: {
    about: "The first Bulma film's own example (plan 50 §1.2): a change of valuation it acts out. Illustrative, not the demo deal's data.",
    preMoneyBefore: 350000000,
    preMoneyAfter: deal.preMoney,
  },
}
expect(out.exit.proceeds === steps.distributable + steps.exitCosts, "Goten's sample exit and its frozen steps disagree")
expect(totals.received === investors.reduce((s, i) => s + i.handedOff, 0), 'the allocation did not start from what was handed off')

if (problems.length) {
  console.error(problems.map((p) => `- ${p}`).join('\n'))
  console.error(`senzu-standard: ${problems.length} problem(s); ${OUT} not written`)
  process.exit(1)
}
const text = JSON.stringify(out, null, 1) + '\n'
if (process.argv.includes('--check')) {
  const figures = (t) => JSON.stringify({ ...JSON.parse(t), sources: undefined })
  if (DRIFT ? figures(readFileSync(OUT, 'utf8')) !== figures(text) : readFileSync(OUT, 'utf8') !== text) {
    console.error(`${OUT} is not what scripts/senzu-standard.mjs makes from ${DRIFT ? `Goten at ${gotenHead.slice(0, 7)}` : 'the pinned sources: run it'}`)
    process.exit(1)
  }
  console.log(`${OUT} matches its sources`)
} else {
  writeFileSync(OUT, text)
  console.log(
    `${OUT}: ${investors.length} investors, ${bank.length} bank lines, ${emails.length} emails; Goten ${gotenRef.slice(0, 7)}, Trunks ${trunksRef.slice(0, 7)}, Bulma pack ${bulmaLock.version}`,
  )
}
