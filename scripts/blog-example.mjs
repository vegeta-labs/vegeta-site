// Plan 22, plan 50 §3: the blogs' worked example is the Senzu Labs round, computed with the pinned public code
// (vendor/goten, vendor/trunks) from site-src/senzu.json and the allocation request Bulma exports
// (site-src/demos-goten-handoff.json), and compared with senzu.json: the code's own results and the agreed figures must match.
// `node scripts/blog-example.mjs` prints the results as JSON; `--write` saves them to site-src/blog-example.json, which
// scripts/check-site.mjs recomputes and compares. Nothing here is written by hand except which lines and emails are followed.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'

// the receipt a person confirms, and the two lines a person marks as not part of this deal (Goten's sample review)
export const FOLLOW = { uncertain: { line: 'b03', commitment: 's01' }, notInDeal: ['b02', 'b04'], exact: 'b01', reply: 'E3002', evidence: 'E3003' }

/** Runs the pinned code on the Senzu round. goten and trunks are the source directories. */
export function computeExample(goten = 'vendor/goten', trunks = 'vendor/trunks') {
  const senzu = JSON.parse(readFileSync('site-src/senzu.json', 'utf8'))
  const handoffText = readFileSync('site-src/demos-goten-handoff.json', 'utf8')
  const scratch = mkdtempSync(join(tmpdir(), 'blog-example-'))
  try {
    const lib = (root, file) => JSON.stringify(resolve(root, 'src/lib', file))
    const entry = join(scratch, 'entry.mjs')
    writeFileSync(
      entry,
      `
      import {reconcile, decide, handoffToAllocation} from ${lib(goten, 'reconcile.ts')};
      import {allocate} from ${lib(goten, 'allocation.ts')};
      import {parseRequest} from ${lib(goten, 'handoff.ts')};
      import {distribute} from ${lib(goten, 'waterfall.ts')};
      import {selectTemplate, checkTemplate, fill, formatMoney} from ${lib(trunks, 'draft.ts')};
      import {computeRisk, hasPressure, PRESSURE_WORDS} from ${lib(trunks, 'risk.ts')};
      globalThis.engines = {reconcile, decide, handoffToAllocation, allocate, parseRequest, distribute, selectTemplate, checkTemplate, fill, formatMoney,
        computeRisk, hasPressure, PRESSURE_WORDS};
    `,
    )
    const bundle = join(scratch, 'bundle.js')
    execFileSync('npx', ['--no-install', 'rolldown', entry, '-f', 'iife', '-o', bundle], { stdio: 'pipe' })
    const box = {}
    runInNewContext(readFileSync(bundle, 'utf8'), { globalThis: box }, { timeout: 5000 })
    // the demo pack is built with Trunks' eval configuration: its deployment name signs every reply
    const deployment = /^\s+name: (.+)$/m.exec(readFileSync(join(trunks, 'eval/config/deployment.yaml'), 'utf8'))?.[1].trim()
    return run(box.engines, parseTemplates(readFileSync(join(trunks, 'config/default/templates.yaml'), 'utf8')), senzu, handoffText, deployment)
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}

/** The template file's own ids, subjects and bodies (a small reader: the site has no YAML dependency). */
function parseTemplates(text) {
  return text
    .split(/^  - id: /m)
    .slice(1)
    .map((block) => {
      const [id, ...rest] = block.split('\n')
      const subject = /^ {4}subject: "(.*)"$/m.exec(block)?.[1] ?? ''
      const bodyAt = rest.findIndex((l) => /^ {4}body: \|/.test(l))
      const body = rest
        .slice(bodyAt + 1)
        .filter((l) => /^ {6}/.test(l) || !l.trim())
        .map((l) => l.slice(6))
        .join('\n')
        .trim()
      return { id: id.trim(), subject, body }
    })
}

const shares = (micro) => (micro === null ? null : `${micro / 1000000n}.${String(micro % 1000000n).padStart(6, '0')}`)

function run(e, templateDefs, S, handoffText, deployment) {
  const problems = []
  const same = (what, a, b) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`${what}: the code gives ${JSON.stringify(a)}, senzu.json ${JSON.stringify(b)}`)
  }

  // ---- reconciliation: the bank lines, then a person's three decisions
  const commitments = S.investors.map((i) => ({ id: i.id, name: i.name, email: i.email, reference: i.reference, cashDue: i.cashDue, scheme: i.scheme }))
  const lines = S.bank.map((l) => ({ id: l.id, txnId: l.id, date: l.date, amount: l.amount, payer: l.payer, reference: l.reference }))
  const rec = (decisions) => e.reconcile({ commitments, lines, decisions, asOf: S.deal.asOf, thresholdDays: S.deal.agedThresholdDays }).result
  const before = rec({})
  const at = (id) => lines.find((l) => l.id === id)
  const decisions = {
    [FOLLOW.uncertain.line]: e.decide(
      at(FOLLOW.uncertain.line),
      commitments.find((c) => c.id === FOLLOW.uncertain.commitment),
    ),
    ...Object.fromEntries(FOLLOW.notInDeal.map((id) => [id, e.decide(at(id), null)])),
  }
  const after = rec(decisions)
  const blocked = e.handoffToAllocation(before)
  const handoff = e.handoffToAllocation(after)
  if (!handoff.ok) throw new Error(handoff.reason)
  same('booked before the review', before.totals.booked, S.reconciliation.beforeReview.booked)
  same('booked after the review', after.totals.booked, S.reconciliation.afterReview.booked)
  same('not booked before the review', before.totals.unbooked, S.reconciliation.beforeReview.notBooked)
  same('not booked after the review', after.totals.unbooked, S.reconciliation.afterReview.notBooked)
  same('cash due', after.totals.cashDue, S.reconciliation.afterReview.cashDueTotal)
  for (const i of S.investors) {
    const c = after.commitments.find((y) => y.commitment.id === i.id)
    same(`${i.name}'s receipts`, [c?.received, c?.status], [i.received, i.reconcileStatus])
  }
  for (const i of S.investors) same(`${i.name}'s amount handed off`, handoff.value.investors.find((h) => h.id === i.id)?.received, i.handedOff)
  const line = (r, id) => {
    const l = r.lines.find((y) => y.line.id === id)
    return {
      status: l.status,
      candidates: (l.candidates ?? []).map((c) => ({ name: commitments.find((y) => y.id === c.commitmentId)?.name, score: c.score, reasons: c.reasons })),
    }
  }

  // ---- the close: the allocation request Bulma exports (Yamcha's decision, the cap, the minimum, the platform fee the lead pays)
  const request = e.parseRequest(handoffText, { currency: S.deal.currency, currencyLocked: false, hash: null })
  if (!request.ok) throw new Error('the Bulma hand-off is refused: ' + request.errors.join('; '))
  const close = e.allocate(request.value.input)
  if (!close.ok) throw new Error('allocation failed: ' + JSON.stringify(close))
  const t = close.result.totals
  const totals = { ...t, platformFee: t.platformFee && { ...t.platformFee } }
  same('total received', t.received, S.allocation.received)
  same('total invested', t.invested, S.allocation.totalInvested)
  same('investor fees', t.investorFees, S.allocation.investorFees)
  same('wire to the company', t.wire, S.allocation.wire)
  same('platform fee', [t.platformFee?.amount, t.platformFee?.payer], [S.allocation.platformFee, S.allocation.platformFeePayer])
  same(
    'refunds, company fees, lead invoice',
    [t.refunds, t.companyFees, t.leadInvoice],
    [S.allocation.refunds, S.allocation.companyFees, S.allocation.leadInvoice],
  )
  const closeRows = close.result.rows.map((r) => ({
    name: r.name,
    received: r.received,
    fees: r.feesTotal,
    invested: r.invested,
    refund: r.refund,
    shares: shares(r.microShares),
  }))
  for (const i of S.investors) {
    const r = closeRows.find((y) => y.name === i.name)
    same(`${i.name}'s allocation`, [r?.received, r?.fees, r?.invested, r?.refund, r?.shares], [i.handedOff, i.leadFee, i.invested, i.refund, i.shares])
  }

  // ---- the exit: the invested amounts and the agreed exit terms
  const holdings = close.result.rows.filter((r) => r.invested > 0).map((r) => ({ id: r.id, name: r.name, capital: r.invested }))
  const x = S.exit
  const terms = {
    proceeds: x.proceeds,
    exitCosts: x.exitCosts,
    years100: Math.round(x.years * 100),
    carry: { mode: 'fixed', k: x.carryPercent * 100, h: x.hurdlePercent * 100, c: x.catchUpPercent * 100 },
  }
  const exit = e.distribute({ holdings, ...terms })
  if (!exit.ok) throw new Error('distribution failed: ' + JSON.stringify(exit))
  same('carry', exit.result.carry, x.carry)
  same('to investors', exit.result.investorsTotal, x.investorsTotal)
  same('exit costs paid', exit.result.costsPaid, x.exitCosts)
  same(
    'the exit steps',
    exit.result.steps.map((s) => [s.toInvestors, s.toLead]),
    [
      [x.returnOfCapital, 0],
      [x.hurdlePaid, 0],
      [0, x.catchUpToLead],
      [x.residualToInvestors, x.residualToLead],
    ],
  )
  same('the split', x.residualToInvestors + x.residualToLead, x.residual)
  same('distributable', x.proceeds - x.exitCosts, x.distributable)
  for (const i of S.investors) same(`${i.name}'s exit capital`, exit.result.rows.find((r) => r.name === i.name)?.capital, i.exit.capital)
  for (const i of S.investors) same(`${i.name}'s distribution`, exit.result.rows.find((r) => r.name === i.name)?.distribution, i.exit.distribution)

  // ---- Trunks: the reply to Son Goku, chosen by the rules and filled by Trunks' own fill(), against the demo's own draft
  const templates = new Map(templateDefs.map((d) => [d.id, e.checkTemplate(d).meta]))
  const defs = Object.fromEntries(templateDefs.map((d) => [d.id, d]))
  const replyCase = S.emails.find((m) => m.id === FOLLOW.reply)
  const who = S.investors.find((i) => i.reference === replyCase.reference)
  const q = {
    adopted: ['payment_query'],
    classes: [{ id: 'payment_query', risk_floor: 'medium' }],
    risk: 'medium',
    templates,
    mayDisclose: true,
    linkedCommitment: true,
    ledger: who.received >= who.cashDue ? 'received' : 'not_received',
    payment: null,
    receivedDate: replyCase.receivedAt.slice(0, 10),
    holidays: new Set(),
  }
  const chosen = e.selectTemplate(q).template
  const money = (minor) => e.formatMoney(minor, S.deal.currency)
  const values = {
    contact_name: who.name,
    investor_name: who.name,
    deal_name: S.deal.name,
    reference: who.reference,
    cash_due: money(who.cashDue),
    currency: S.deal.currency,
    received_amount: money(who.received),
    outstanding_amount: money(Math.max(0, who.cashDue - who.received)),
    deployment_name: deployment,
  }
  const reply = { template: chosen, subject: e.fill(defs[chosen].subject, values).text, text: e.fill(defs[chosen].body, values).text.trim() }
  same('the reply template', chosen, replyCase.reply.template)
  same('the reply subject', reply.subject, replyCase.reply.subject)
  same('the reply text', reply.text, replyCase.reply.text.trim())
  same('the reply recipient', replyCase.reply.to, who.email)
  const evidence = S.emails.find((m) => m.id === FOLLOW.evidence)
  const payer = S.investors.find((i) => i.reference === evidence.reference)
  if (problems.length) throw new Error('the worked example and senzu.json disagree:\n- ' + problems.join('\n- '))

  // the general conditions the article lists (one payment_query, sender authenticated and entitled, risk not raised)
  const generic = { ...q, ledger: 'received', receivedDate: '2026-10-16' } // a Friday
  const pick = (over) => e.selectTemplate({ ...generic, ...over }).template
  const risk = (over) =>
    e.computeRisk({
      classes: q.classes,
      labels: ['payment_query'],
      signals: {},
      accountPresent: false,
      uetrCandidatesInvalid: 0,
      amountsBody: [],
      amountsAttachment: [],
      attachmentBlockedOrOverLimit: false,
      pressure: false,
      plannedCloseDate: null,
      receivedDate: generic.receivedDate,
      holidays: q.holidays,
      ...over,
    }).level
  return {
    goten: {
      before: { booked: before.totals.booked, unbooked: before.totals.unbooked, pending: before.pendingSuggestions, handoffBlocked: !blocked.ok },
      exact: { line: at(FOLLOW.exact), result: line(before, FOLLOW.exact) },
      uncertain: { line: at(FOLLOW.uncertain.line), before: line(before, FOLLOW.uncertain.line), after: line(after, FOLLOW.uncertain.line) },
      notInDeal: FOLLOW.notInDeal.map((id) => ({ line: at(id), before: line(before, id).status, after: line(after, id).status })),
      // the same exact-match line twice, with no bank transaction id: a suspected duplicate waits for a person
      duplicate: (() => {
        const twin = { ...at(FOLLOW.exact), txnId: null }
        const r = e.reconcile({
          commitments,
          lines: [
            { ...twin, id: 'a' },
            { ...twin, id: 'b' },
          ],
          decisions: {},
          asOf: S.deal.asOf,
          thresholdDays: S.deal.agedThresholdDays,
        }).result
        return r.lines.map((l) => l.status)
      })(),
      after: { booked: after.totals.booked, unbooked: after.totals.unbooked, pending: after.pendingSuggestions },
      close: { rows: closeRows, totals },
      exit: {
        terms,
        steps: exit.result.steps.map((s) => ({ label: s.label, toInvestors: s.toInvestors, toLead: s.toLead })),
        capital: exit.result.capital,
        costsPaid: exit.result.costsPaid,
        carry: exit.result.carry,
        investorsTotal: exit.result.investorsTotal,
        rows: exit.result.rows.map((r) => ({ name: r.name, capital: r.capital, distribution: r.distribution })),
      },
    },
    trunks: {
      reply: { case: FOLLOW.reply, to: replyCase.reply.to, ...reply },
      evidence: {
        case: FOLLOW.evidence,
        from: evidence.fromName,
        source: evidence.evidence[0].source,
        amount: money(evidence.evidence[0].amount),
        valueDate: evidence.evidence[0].valueDate,
        uetr: evidence.uetrs[0],
        reference: evidence.reference,
        ledger: evidence.ledger,
        received: money(payer.received),
        cashDue: money(payer.cashDue),
        reply: { template: evidence.reply.template, text: evidence.reply.text.trim() },
      },
      paidInFull: pick({}),
      recentPayment: pick({ ledger: 'not_received', payment: { status: 'ok', date: '2026-10-12' } }), // four working days
      oldPayment: pick({ ledger: 'not_received', payment: { status: 'ok', date: '2026-10-09' } }), // five working days
      noPaymentDate: pick({ ledger: 'not_received' }),
      ledgerUnknown: pick({ ledger: 'unknown' }),
      noCommitment: pick({ linkedCommitment: false, ledger: null }),
      notEntitled: pick({ mayDisclose: false }),
      riskRaised: pick({ risk: 'high' }),
      unclassified: e.selectTemplate({ ...generic, adopted: [], classes: [] }).template,
      risk: {
        plain: risk({}),
        today: risk({ pressure: e.hasPressure(['I paid today']) }),
        urgent: risk({ pressure: e.hasPressure(['This is urgent']) }),
        closeIn3: risk({ plannedCloseDate: '2026-10-21' }),
        closeIn4: risk({ plannedCloseDate: '2026-10-22' }),
      },
      words: e.PRESSURE_WORDS.filter((w) => ['today', 'urgent'].includes(w)),
      bodies: Object.fromEntries(
        ['payment_received', 'payment_wait', 'payment_need_evidence', 'payment_need_reference', 'safe_ack'].map((id) => [id, defs[id].body]),
      ),
    },
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = computeExample()
  const text = JSON.stringify(result, null, 2) + '\n'
  if (process.argv.includes('--write')) writeFileSync('site-src/blog-example.json', text)
  else process.stdout.write(text)
}
