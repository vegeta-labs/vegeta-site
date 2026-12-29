# The money work on an SPV, ready for a person to check

What Goten prepares at each step of the money work on an SPV, from bank statement to exit, and what a person still decides.

Updated 21 December 2026. https://vegeta-ops.vercel.app/blog/from-bank-statement-to-exit/

*Film: the money work on an SPV, from the bank statement to the exit*

## The same work on every deal

The money work on an SPV or syndicate is the same on every deal. Each line of the bank statement has to be matched to an investor, and whoever is short chased. At the close, each investor’s investment, fees and refund are worked out, with the amount to wire to the company. At the exit, who gets what.

None of that is hard. It comes back on every deal, and the reconciliation grows with the number of investors.

## Where it goes wrong

A payment arrives with its reference missing or mistyped, from a company account, short, or twice. An investor withdraws before the close. A fee is charged on the wrong base or to the wrong payer. Scale-back amounts do not add up to the round cap. At the exit, carry is taken before capital comes back, or a tier rate is applied to all the profit instead of its band.

Each step feeds the next. Book a payment to the wrong investor and two balances are wrong, and the error carries through the close to the exit. Once money has moved, a mistake is hard to undo.

![By hand: a missing reference, a payment made twice, a fee on the wrong base, carry taken before capital.](https://vegeta-ops.vercel.app/media/blog/wrong.webp)

## What Goten prepares

You import the investor list and the bank statement, or type them in. Every result is worked out in exact whole pence or cents and checks itself on the screen: for every investor, cash received must equal the amount invested plus fees plus refunds. If a blocking check fails, copying, exporting and the hand-off to the next step all stop.

| The situation | What Goten prepares | What a person still does |
| --- | --- | --- |
| A payment carries one investor’s reference | Books it to that investor, unless it looks like a duplicate | Checks the ledger |
| A payment has no usable reference | Up to three suggested investors, each with a score and reasons, and a query to send them. It counts for nothing until a person decides. With no plausible candidate it stays unmatched, and is flagged after the number of days you set | Confirms it, assigns another investor or marks it as not part of this deal |
| An investor is short or has not paid | Their status and the difference, a chase email with the amount and their payment reference, and a chase list to export | Sends the email |
| An investor has paid too much | Lists the excess as a refund, outside the allocation | Makes the refund |
| An investor withdraws before the close | Stops chasing them, leaves them out of the allocation and lists everything they paid as a refund | Gets their written consent and makes the refund |
| A percentage fee moves to another payer before the close | Each investor’s new amount due, the top-ups and refunds it causes and the consent it needs. It can be reversed in one step | Gets the consent, collects the top-ups and makes the refunds |
| The close | Each investor’s investment, fees, shares and refund, with investor, company and lead fees, a round cap with scale-back and a minimum. The investors holding up the close are named | Reviews the numbers and wires the money |
| The lead needs to confirm the close | A closing confirmation to copy, and a file to export | Sends it to the lead |
| Some investors claim SEIS or EIS | An estimate of the whole shares they can claim, with any remainder flagged | Decides eligibility: the scheme is only a label you enter |
| The exit | Fixed carry with a hurdle and catch-up, or tiered carry. Each step with its reason, each investor’s distribution, profit and multiple, and a shortfall if costs exceed proceeds | Checks the terms against the deal documents and pays out |
| Something changes after a decision | Decisions on a changed line or investor are voided, and later steps are marked out of date | Decides again and hands off again |
| Someone asks who did what | An activity log of imports, decisions, hand-offs, copied messages, withdrawals and fee changes, with your initials if you set them | Exports it and keeps it |

## One deal, worked through

Bulma is leading an SPV into Senzu Labs at £1.50 a share. Four investors have committed £55,000, and the 2% lead fee is added on top, so they owe £56,100 between them. The bank statement is in. Goten has no connection to your bank: it works on the lines you give it.

### Three payments match themselves

The statement says TIEN SHINHAN. The commitment says Tien. The name does not decide anything here: the line carries BU-QUEKC7, the payment reference of exactly one investor, so Goten books it to that commitment. Krillin’s and Yamcha’s lines do the same. A suspected duplicate would still wait for a person.

![Goten reconciliation. TIEN SHINHAN is matched to Tien by the reference BU-QUEKC7. SON GOKU has no reference, is suggested as Son Goku with a score of 0.55 because the payer name and amount match, and is confirmed by a person.](https://vegeta-ops.vercel.app/media/blog/reconciliation.webp)

### One does not

A line says SON GOKU, £10,200, with no reference. Goten suggests Son Goku with a score of 0.55 and gives its reasons: the payer name matches and the amount matches.

A suggestion changes nothing. £35,700 is booked, £16,540 is unbooked, and the reconciliation cannot be carried to the close until someone decides. Two more lines match nobody: a supplier’s payment, and one from PILAF whose reference has one character more than Tien’s. A line with no plausible candidate gets no suggestion: it stays unmatched and does not hold up the close, so someone has to look at it.

Goten writes a query asking a likely sender whether an unmatched payment is theirs. You copy it and send it yourself.

A person confirms Son Goku’s line and marks the other two as not part of this deal. Now £45,900 is booked. That settles which commitment the money belongs to. Whether a payment from that account is acceptable is a separate check for your KYC and AML process, which Goten does not run.

Yamcha has paid £15,300 of the £25,500 due. Goten writes a chase for the £10,200 still owed, with Yamcha’s payment reference, to copy and send.

### The close

Bulma decides to close with what Yamcha has paid, and hands the deal to Goten as a file: the share price, the round cap, the minimum and the platform fee, which the lead pays. With the 2% lead fee on top of each commitment, Son Goku’s confirmed £10,200 becomes £200 in fees and £10,000 invested. Yamcha’s £15,300 becomes £300 and £15,000. Across the deal, that is £900 in fees and £45,000 invested, and £45,000 is the amount to wire to the company. A person makes that wire: Goten moves no money.

![Goten closing allocation for four investors: £45,900 cash received, £900 investor fees, £45,000 to wire to the company.](https://vegeta-ops.vercel.app/media/blog/closing.webp)

### The exit

A person carries the invested amounts to the exit. Say Senzu Labs is sold and this holding brings in £180,000, five years on, with £1,500 of costs, 20% carry, an 8% a year compounding hurdle and full catch-up.

Goten shows where each pound goes. Costs of £1,500.00 are paid first:

| Step | To investors | To the lead |
| --- | --- | --- |
| Return of capital | £45,000.00 |  |
| Preferred return (hurdle) | £21,119.76 |  |
| Lead catch-up |  | £5,279.94 |
| Carried interest split, 80 / 20 | £85,680.24 | £21,420.06 |
| Total | £151,800.00 | £26,700.00 |

Son Goku’s £10,000 comes back as £33,733.33, carried from the payment a person confirmed at the start.

![Goten exit distribution: return of capital, preferred return, lead catch-up and carry split, totalling £151,800.00 to investors and £26,700.00 to the lead.](https://vegeta-ops.vercel.app/media/blog/exit.webp)

## What your team gets

- A ledger from the bank statement: every payment booked, suggested or unmatched, and every investor’s status.
- Chase and query emails already written with the right amount, ready to copy.
- Closing numbers that add up, the amount to wire and a confirmation for the lead.
- An exit split that shows each step and its reason, down to each investor.
- A record of the decisions behind those numbers, and files to export at each step.

![Goten, ready to check: ledger, chase emails, closing confirmation, exit split and activity log.](https://vegeta-ops.vercel.app/media/blog/gets.webp)

## What a person still does

Someone imports the investor list and the bank statement. Someone decides every uncertain payment, sends every message, gets every consent and makes every wire and refund. Goten calculates and explains. People act.

It has no connection to your bank and sends no email. It does not run KYC or AML, draft legal documents or make tax filings. It handles a nominee SPV with one currency, one investment and one exit. Each investor can have their own carry rate; the hurdle, catch-up and years held are the same for the whole deal. Staged contributions, earlier distributions, management fees and VAT are not covered. Withdrawals and fee payer changes work only before the close, and a fee payer change only for percentage fees. The activity log is a working record in this browser, not a regulatory ledger, and it is not tamper-proof.

![A person still decides uncertain payments, sends every message, gets every consent and makes every wire and refund.](https://vegeta-ops.vercel.app/media/blog/person.webp)

## Where the data is

Your deal data is processed in your browser and never sent by this app. There is no sign-up and no shared workspace: the deal stays in the browser where you entered it, so export what you need.

## How it is checked

A separate implementation, written only from the rules, agrees with the app on hand-calculated cases and generated ones. The code and the release notes are public.

## Try it

[Take the 3-minute Goten tour](https://vegeta-goten.vercel.app). The sample deal is this one: find Son Goku’s line, with no reference, and confirm it.
