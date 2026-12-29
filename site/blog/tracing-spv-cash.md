# Where an SPV's money actually is

A bank balance, a ledger and a legal entitlement are three separate things. Most cash problems in a closing come from treating them as one.

Updated 7 November 2026. https://vegeta-ops.vercel.app/blog/tracing-spv-cash/

*Film: a shortfall of £3,860 that was three separate problems*

Three days before Senzu Labs closes, the bank statement for Bulma's vehicle shows £52,240 paid in. Her four investors owe £56,100, each commitment with a 2% fee on top. It would be natural to say the raise is £3,860 short and start chasing someone for that amount. But that number describes no real event.

## A shortfall made of three separate problems

Compare the bank statement with the list of who owes what.

| Investor | Expected | Received | Difference |
| --- | --- | --- | --- |
| Goku | £10,200 | £10,200, no reference | £0 |
| Yamcha | £25,500 | £15,300 | −£10,200 |
| Krillin | £5,100 | £5,100 | £0 |
| Tien | £15,300 | £15,300 | £0 |
| Not an investor | £0 | £6,340 | +£6,340 |
| Total | £56,100 | £52,240 | −£3,860 |

Goku's transfer arrived without his reference. It matches him only by his name, so someone has to confirm it is his before it counts. Two other lines are not investors' money at all: £2,340 from a payer who is not on the list, and £4,000 whose reference contains Tien's inside a longer one. Booked by eye, that £4,000 would make Tien look as if he had overpaid by £4,000. Yamcha has paid £15,300 of the £25,500 he owes, and is £10,200 short. Once Goku's payment is confirmed and the two stray lines are set aside, £45,900 is booked to the four investors, and £10,200 is outstanding. A £45 bank charge also went out of the account on 10 November; it is the bank's, not an investor's.

The total alone would have hidden every one of these. Worse, the £6,340 that belongs to no investor would have made the raise look closer to complete than it was. A reconciliation has to work line by line, against named investors, and every difference needs an explanation before anyone sends money to the company.

![What is booked to the four investors once the stray lines are set aside, and what is still outstanding. After the stray lines are set aside. Booked to the four investors: £45,900. Still outstanding from Yamcha: £10,200.](https://vegeta-ops.vercel.app/media/blog/edu/tracing-spv-cash-1.webp)

## The account and the ledger

A bank account records what the bank owes the account holder. A ledger records who, among the people behind that account, is entitled to what. The two have to agree, but neither can stand in for the other.

Several vehicles can share one bank account, and a vehicle with its own line in a ledger may have no account of its own. So when a provider says funds are "ring-fenced" or "segregated", ask what that means in practice. Whose name is on the account? Is it shared with other deals? How often is it compared with the ledger?

For firms under the FCA's client money rules, that discipline is written down. A firm must compare its own records with those of third parties holding client money [as often as necessary and at least monthly](https://api-handbook.fca.org.uk/files/sourcebook/CASS.pdf) (CASS 7.15.22R), and must find the reason for any discrepancy its internal reconciliations show (CASS 7.15.29R). These rules apply to firms within their scope, so do not assume they apply to your vehicle's account. Ask whether the money is client money under those rules at all. If it is not, ask what control takes their place.

## Four questions for each stage

The answers change as the deal moves along, so ask them of each stage: when investors pay in, when the money waits for closing, when it goes out to the company, and when proceeds come back.

- Whose name is on the account?
- For whom is the money held at this moment?
- Who can instruct a payment, and is a second person involved?
- If the deal fails, who returns the money, and are any costs deducted first?

The person who approves an investment should not be able to send the money alone. Treat any change to payment details as suspect until it has been confirmed through a channel other than the message that announced it, since an inbox can be compromised or spoofed.

Investors have a related question of their own. An unspent balance is no promise of a refund: the right to pull out ends when the commitment becomes binding under the subscription terms, which may be well before the money moves.

![The four stages at which the same questions apply. The same questions at each stage. Investors pay in. The money waits for closing. It goes out to the company. Proceeds come back.](https://vegeta-ops.vercel.app/media/blog/edu/tracing-spv-cash-2.webp)

## What deposit protection covers

UK deposit protection is often assumed to cover far more than it does. The [PRA's limit is £120,000](https://www.prarulebook.co.uk/pra-rules/depositor-protection) for each depositor's total eligible deposits at a bank. It rose from £85,000 [on 1 December 2025](https://www.fscs.org.uk/what-we-cover/banks-building-societies/). How it applies depends on how the account is held.

Where a bare trust holds the deposit, the [FSCS protects each eligible beneficiary up to £120,000](https://www.fscs.org.uk/industry-resources/deposit-protection-banks/), but that amount is shared with their other money at the same bank, including any bank that shares its licence. Say Goku's £10,200 sits in a bare-trust account at a bank that also holds his savings. The limit covers the two together, so if they add up to more than £120,000, the part above it is unprotected if that bank fails.

A company's own account is a different case. The company is a single depositor, so the whole balance in its name faces one limit, not one per shareholder. Not every depositor qualifies either: the PRA's rules [exclude deposits by collective investment undertakings](https://www.prarulebook.co.uk/pra-rules/depositor-protection) and financial institutions, among others. A vehicle could fall on the wrong side of that line, and the FSCS generally confirms eligibility only when a firm fails.

Deposit protection is about the bank failing. It does not cover errors in the ledger, a payment to a fraudster, an operator's failure, or the investment losing value after the money has gone to the company. Outside the UK, a different scheme applies, or none.

![An eligible beneficiary's bare-trust share and savings at one bank licence share one limit; anything above it is unprotected if that bank fails. One limit per person, per licence. Protected, all deposits together: £120,000. Unprotected if that bank fails: Above it.](https://vegeta-ops.vercel.app/media/blog/edu/tracing-spv-cash-3.webp)

## After closing

The cash question does not end at closing. A vehicle might keep some money back for expenses, and later it has to receive sale proceeds and pay them out. The same line-by-line discipline applies: each deduction traced to a term in the documents, and each payment traced to a named investor and a verified account. Check the total paid out plus costs and [carry](https://vegeta-ops.vercel.app/blog/carry-on-an-spv-exit/) against what came in. If they do not match, stop and find out why before anything else goes out.
