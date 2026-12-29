# A second close: letting investors in after the shares have been issued

In a UK nominee SPV a later close is a new share issue with its own date, price and paperwork, and the work is in keeping the investor schedule equal to the company's register.

Updated 27 November 2026. https://vegeta-ops.vercel.app/blog/second-close/

![In a lakeside office the boulder pulls an extension leaf out of the end of a long bench while the blue lead, a clipboard in one hand, keeps a row of parcels in place on it. A second close adds shares. It does not re-cut the first.](https://vegeta-ops.vercel.app/media/blog/edu/second-close.webp)

Bulma's syndicate closed its investment in Senzu Labs on 13 November 2026, in one close. Suppose instead it had closed in two stages, at the same £1.50 a share and for the same amounts: Tien and Yamcha at a first close with £15,000 each, then Goku and Krillin with £10,000 and £5,000 a few weeks later, while the company's round was still open. The company is willing.

## What a second close is here

In a deal-by-deal SPV held through a nominee, each investor owns particular shares, held for them [on bare trust](https://vegeta-ops.vercel.app/blog/bare-trust-nominee/). A second close does not re-cut a pool. Senzu Labs issues more shares to the same nominee, and those new shares belong to Goku and Krillin.

A fund works differently. Its later investors usually [buy into what has already happened](https://vegeta-ops.vercel.app/blog/first-fund-first-close/), often paying interest so that everyone ends up level. A nominee SPV has nothing to level, because Tien's shares never become partly Goku's.

## The register and the schedule

Senzu Labs' register of members must state [the shares held by each member](https://www.legislation.gov.uk/ukpga/2006/46/section/113), and for a company registered in England and Wales or Northern Ireland [no notice of any trust](https://www.legislation.gov.uk/ukpga/2006/46/section/126) may be entered on it. So the register still has one line for the nominee. Only the number on it changes.

| Investor | Paid for shares | Shares | Of the nominee's line before | After |
| --- | --- | --- | --- | --- |
| Tien | £15,000 | 10,000 | 50.00% | 33.33% |
| Yamcha | £15,000 | 10,000 | 50.00% | 33.33% |
| Goku | £10,000 | 6,666.666666 |  | 22.22% |
| Krillin | £5,000 | 3,333.333333 |  | 11.11% |
| Nominee's line | £45,000 | 30,000 | 20,000 shares | 30,000 shares |

Tien still has 10,000 shares. His slice of the nominee's holding has fallen from 50% to 33.33% only because the holding grew. Record each investor as a share count with an issue date and a price paid. Treat the percentage as a figure worked out from those counts, and never store it as the entitlement itself.

The fall that does matter to Tien is at the company. Every share Senzu Labs issues at the second close, to the nominee or to anyone else in the round, makes each existing share a smaller part of the whole, so his 10,000 shares are a smaller stake afterwards than before. That would have happened whoever bought the new shares.

![One line on the register for the nominee, made up of four investors' share counts. The nominee's line: 30,000 shares. Tien: 10,000. Yamcha: 10,000. Goku: 6,666.666666. Krillin: 3,333.333333.](https://vegeta-ops.vercel.app/media/blog/edu/second-close-1.webp)

## Do late investors pay the same price?

The company and the terms of its round decide that. If the round is still open on its original terms, Goku and Krillin pay £1.50 like everyone else. If the company has moved the price up, Krillin's £5,000 buys fewer shares than Tien's money did, pound for pound. Nothing in the nominee structure prevents two prices, because the schedule holds a count and a price for each person. It does mean a sale at one price per share gives different gains to investors who paid different prices.

Costs are a separate question. Senzu's lead fee is 2% added on top of each commitment, so a second close changes nobody's fee: Goku pays £200 and Krillin £100 whenever they come in. Fixed costs are different. A fixed sum spread over the first close alone is a larger percentage of each investment than the same sum spread over everyone. If the documents say costs are shared across everyone in the vehicle, the first investors are owed part of what they paid, funded by what the late investors contribute. If they say each close bears its own costs, nobody is owed anything. Either rule can be fair. Write it down before the first close.

## What must be settled before the shares are issued

**The company's authority.** Directors of a private company with only one class of shares may generally allot further shares of that class [under the Act itself](https://www.legislation.gov.uk/ukpga/2006/46/section/550), unless its articles prohibit it. Otherwise directors may allot shares if they are [authorised by the articles or by a resolution](https://www.legislation.gov.uk/ukpga/2006/46/section/551), and an authorisation under that section must state a maximum number of shares. Existing shareholders also have a statutory [right to be offered new shares first](https://www.legislation.gov.uk/ukpga/2006/46/section/561), which a private company's articles [may exclude](https://www.legislation.gov.uk/ukpga/2006/46/section/567). Ask the company's lawyers to confirm that the approvals given for the first close cover another 10,000 shares.

**The money.** Where the round is under EIS, the shares must be [fully paid up at the time they are issued](https://www.legislation.gov.uk/ukpga/2007/3/section/173). HMRC's guidance is that the cash must be paid [in full by the time the shares are issued](https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm12020). So Goku's and Krillin's payments are [matched to the bank statement](https://vegeta-ops.vercel.app/blog/tracing-spv-cash/) and sent to the company first.

**How the shares are held.** The rule that treats beneficiaries of a single bare trust as having subscribed equal slices, covered in the [bare trust article](https://vegeta-ops.vercel.app/blog/bare-trust-nominee/), applies to the second issue just as it did to the first. Settle with the nominee and a tax adviser how Goku's and Krillin's shares are held before the company issues them.

**The scheme.** A second close is a second share issue. The company [completes a new compliance statement for each share issue](https://www.gov.uk/guidance/venture-capital-schemes-apply-for-the-enterprise-investment-scheme), and each issue has its own dates. Where the company was already carrying on its qualifying trade, the [three-year period](https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm10540) runs from each issue, so it ends later for Goku's and Krillin's shares than for Tien's; where the trade started after the shares were issued, it is counted from the start of the trade instead. One trap is specific to a later close. As the rules stand in November 2026, once a company has issued EIS shares it [cannot issue shares under SEIS](https://www.gov.uk/guidance/venture-capital-schemes-apply-for-the-enterprise-investment-scheme), so if the first close was EIS, a late investor cannot be offered SEIS shares. A proposed change to the ordering rule is covered in [SEIS and EIS through a syndicate](https://vegeta-ops.vercel.app/blog/seis-eis-through-a-syndicate/).

## The dates to write down

Company law treats shares as allotted when a person acquires [the unconditional right to be included in the register](https://www.legislation.gov.uk/ukpga/2006/46/section/558). HMRC's view is that shares are issued when the holder's title is complete, which [normally means the entry in the register of members](https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm12020), and that a share certificate is only evidence. Those can be different days, and the EIS periods are [set by reference to the issue](https://www.legislation.gov.uk/ukpga/2007/3/section/159), one of them starting before it. Record each issue date and the end date that follows from it.

After the allotment the company must register it [as soon as practicable and within two months](https://www.legislation.gov.uk/ukpga/2006/46/section/554), deliver a [return of allotment within one month](https://www.legislation.gov.uk/ukpga/2006/46/section/555) on [form SH01](https://www.gov.uk/government/publications/return-of-allotment-of-shares-sh01), and have the [share certificate ready within two months](https://www.legislation.gov.uk/ukpga/2006/46/section/769) unless the conditions of issue provide otherwise. These are the company's duties, but the lead should ask for the evidence. If the trust is on HMRC's register, new beneficiaries are a change to report, and for a non-taxable trust [changes must be reported within 90 days](https://www.gov.uk/guidance/manage-your-trusts-registration-service).

![Three deadlines for the company, each counted from the allotment. Three deadlines from the allotment. Register the allotment: Within two months. Return of allotment, SH01: Within one month. Share certificate ready: Within two months.](https://vegeta-ops.vercel.app/media/blog/edu/second-close-2.webp)

## What to tell the first investors

Tell them before the second close. Their share count and price have not changed. The nominee's holding has grown from 20,000 shares to 30,000, so their percentage of it is smaller. Their stake in Senzu Labs is smaller too, because the company issued more shares. If costs are being rebalanced, say what each person is owed and when it will be paid. If the trust terms count votes by holding, say that the arithmetic of any majority has changed as well.

Then send each of the four an updated statement, and check the counts on those statements against 30,000, the number on Senzu Labs' register. Here they add up to 29,999.999999, because each investor's count is cut to a millionth of a share; write the difference down rather than leave someone to find it. Goten, Vegeta's deal calculations module, works out what each investor invests and pays in fees, and shows the shares that buys at the round's share price, for one deal and one share price at a time.
