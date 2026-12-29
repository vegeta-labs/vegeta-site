# The five records a syndicate lead should hold their own copy of

Whatever system or provider runs the deal, the questions about it arrive years later and are addressed to the lead, so the answers need to sit in files the lead holds.

Updated 27 November 2026. https://vegeta-ops.vercel.app/blog/keeping-your-own-records/

![At night in a storeroom the blue lead kneels at an old open trunk of tied bundles of folders, holding up a lantern, reading an opened letter and lifting one bundle out. The question arrives years later. The answer is in your files.](https://vegeta-ops.vercel.app/media/blog/edu/keeping-your-own-records.webp)

Five years after Senzu Labs closed, in 2031, the company is sold and Goku emails Bulma. His accountant wants to know what his shares cost and how many he holds. By then the software, the provider and the laptop may all have changed. What she can answer depends on what she saved at the time.

## Why the questions come late

An investor's tax questions follow the sale, and the sale may be many years after the purchase. HMRC's guidance on Capital Gains Tax records asks for documents showing [what you paid for the asset](https://www.gov.uk/capital-gains-tax/records) and any additional costs, kept for [at least a year after the Self Assessment deadline](https://www.gov.uk/capital-gains-tax/records) for the return that reports the gain, and longer if the return was late or HMRC has opened a check. So the clock on Goku's purchase records does not start until he sells. If records are lost, the same page says he [must try to recreate](https://www.gov.uk/capital-gains-tax/records) them, and he will turn to Bulma to do it.

The vehicle has duties of its own. If it is a UK company, it must keep accounting records sufficient [to show and explain the company's transactions](https://www.legislation.gov.uk/ukpga/2006/46/section/386). The Companies Act has a private company preserve them for [three years from the date on which they are made](https://www.legislation.gov.uk/ukpga/2006/46/section/388), while tax law requires [six years](https://www.legislation.gov.uk/ukpga/1998/36/schedule/18/paragraph/21), which GOV.UK counts as [6 years from the end of the last company financial year they relate to](https://www.gov.uk/running-a-limited-company/company-and-accounting-records), and names cases where it is longer. A [nominee holding on bare trust](https://vegeta-ops.vercel.app/blog/bare-trust-nominee/) is a different arrangement with different duties; ask an accountant which apply to yours.

These are minimums, and they are set for tax and company law. An investor's question or a dispute can outlast them.

## The five records

| Record | The question it answers later |
| --- | --- |
| Investor list: who committed what, and what was received from each | Who was in the deal, and did they pay in full? |
| Bank lines matched to investors | Which payment on the statement was whose, and who decided? |
| Allocation: amount invested, fees, refund and shares for each investor | What did each person's holding cost, and how many shares is it? |
| Each distribution calculation | Why did this investor receive this amount? |
| Decision log | Who changed what, when, and on what grounds? |

The first two belong together. A list that says Goku paid £10,200 is a claim; [the bank line it was matched to](https://vegeta-ops.vercel.app/blog/tracing-spv-cash/) is the evidence. Keep the bank's own statement as well, because it is the one document in the set that you did not produce.

The allocation is the record an investor's accountant will want, and the one the nominee's split depends on. A distribution record should show every step from proceeds to each person's payment, [costs and carry](https://vegeta-ops.vercel.app/blog/carry-on-an-spv-exit/) included, so that someone else can redo the sum.

The decision log holds the things no table shows: a receipt assigned by hand, an investor who withdrew, a fee moved from one payer to another, a scale-back rule chosen. In a dispute, the figure is rarely in question. What is asked is who decided it and when.

![The five records a lead keeps a copy of. The five records. Investor list. Bank lines matched. Allocation. Each distribution. Decision log.](https://vegeta-ops.vercel.app/media/blog/edu/keeping-your-own-records-1.webp)

## A format that survives

Save each record as a plain CSV file. It opens in any spreadsheet or text editor, with nothing to install or license. For an individual's tax records, the law allows the information to be preserved [in any form and by any means](https://www.legislation.gov.uk/ukpga/1970/9/section/12B), with exceptions, so the form of the file is not the obstacle.

Three habits make the files usable later:

- Put the deal and the date in the file name, and never overwrite. A corrected allocation is a new file beside the old one.
- Keep the currency in the file itself, in its own column.
- Write the rules in a short text file in the same folder: the share price, each fee with its rate and who pays it, how rounding works, the scale-back policy, the carry terms, and the name and version of whatever software produced the figures. A table of results without its rules cannot be checked.

## When to export, and where copies live

Export at events, since that is when the figures become final: when reconciliation is finished, at closing, after every distribution, and after any later correction. Export the decision log at each of those points too, and at regular intervals in between if the deal is active.

Keep two copies in two places that do not depend on each other or on the system that runs the deal, for example the firm's document storage and an encrypted drive. A second person should know where they are.

One caution applies. The investor list is personal data, and the ICO's guidance says you [must not keep personal data for longer than you need it](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/storage-limitation/) and should be able to justify the period. Write down how long you keep deal records and why, and restrict who can open the folder.

## Answering Goku, five years on

Bulma opens the Senzu Labs folder. The rules file says: share price £1.50, one 2% fee paid by investors on top of their commitment, a cap of £250,000, the platform fee paid by the lead, shares rounded down to a millionth of a share.

The ledger file has one line booked to Goku: £10,200 received on 4 November 2026 with no payment reference, matched by the payer's name and confirmed by hand. The decision log shows that confirmation, who made it and when.

The allocation file has one row for each investor.

| Investor | Committed | Booked | Fee (2%) | Invested | Shares |
| --- | --- | --- | --- | --- | --- |
| Goku | £10,000 | £10,200 | £200 | £10,000 | 6,666.666666 |
| Yamcha | £25,000 | £15,300 | £300 | £15,000 | 10,000 |
| Krillin | £5,000 | £5,100 | £100 | £5,000 | 3,333.333333 |
| Tien | £15,000 | £15,300 | £300 | £15,000 | 10,000 |
| Total | £55,000 | £45,900 | £900 | £45,000 | 29,999.999999 |

Her reply is short. Goku wired £10,200 in one payment. Of that, £10,000 bought 6,666.666666 shares at £1.50, two-ninths of the syndicate's holding, and £200 was the fee. She attaches the allocation row, the ledger line and the rules file. Whether the fee counts towards his cost for tax is for his accountant to say; Bulma's job is to supply the figures and the evidence behind them.

The same folder explains the row that looks wrong at first sight. Yamcha committed £25,000 but had only £15,000 invested. The ledger shows £15,300 received against £25,500 due. The decision log shows that before closing Bulma, as the lead, chose to go ahead with the money that had arrived. Five years on, that entry is the only place the reason is written down.

![What the money Goku wired became: shares and a fee. Goku wired £10,200. Bought 6,666.666666 shares: £10,000. The 2% fee: £200.](https://vegeta-ops.vercel.app/media/blog/edu/keeping-your-own-records-2.webp)

Goten, Vegeta's deal calculations module, keeps a deal only in the browser, so its six CSV exports (ledger, chase list, allocation, holdings, distribution and activity log) are the copies to save.
