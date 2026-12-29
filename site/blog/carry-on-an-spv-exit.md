# How carry is worked out when an SPV exits

Carry is a percentage of profit, but the result depends on what counts as profit, what gets paid first, and which deals are counted together.

Updated 7 November 2026. https://vegeta-ops.vercel.app/blog/carry-on-an-spv-exit/

*Film: how carry comes out of the profit on one exit*

A deal sheet usually gives carry a single line: "20% carry". That line settles the rate and leaves open almost everything that decides the amount. Three questions fill the gap. What has to come back to investors before there is any profit? Must investors earn a minimum return first? And do losses on other deals count? Running one exit through each question shows how far the answer can move.

## The basic calculation

Bulma leads an SPV into Senzu Labs. Investors pay in £45,900, including £10,200 from Goku. Of that, £900 is the 2% fee paid on top of what each investor invested, so £45,000 buys shares. Carry is 20%.

Five years later, in November 2031, Senzu Labs is sold. The buyer holds back £18,000 of the price for a year and releases it on 15 November 2032. Counting the sale and that release together, the SPV receives £180,000 and pays £1,500 in costs, leaving £178,500 to distribute. The figures below are those totals; the money reaches investors in two payments, one at the sale and one when the held-back sum is released.

| Step | Amount |
| --- | --- |
| Available to distribute | £178,500 |
| Capital returned to investors | £45,000 |
| Profit | £133,500 |
| Carry to Bulma (20%) | £26,700 |
| Profit to investors (80%) | £106,800 |
| Total to investors | £151,800 |

Each investor's share follows the money that bought shares. Goku put in £10,000 of the £45,000 and receives £33,733.33. Yamcha and Tien, with £15,000 each, receive £50,600.00 each, and Krillin, with £5,000, receives £16,866.67.

If the shares had fetched less than £45,000 after costs, there would be no profit and no carry, and each investor would get back only part of their money, in the same proportions.

## What comes back first

The example returns the £45,000 that bought shares before counting profit. Some documents instead define profit against the £45,900 investors paid in, fees included. Profit would then be £132,600 and carry £26,520. That £180 difference is 20% of the £900 in fees. Under the definition this deal uses, it goes to Bulma and comes out of the investors' share.

Neither version is built into the word "carry". Look for the definition, and check three related points: whether costs paid out of proceeds come off before the split, whether later top-ups for vehicle costs count as capital, and whether the lead's own money bears carry at all.

![Carry when profit is measured against the money that bought shares, and against everything investors paid in. Same deal, a different definition. Against money in shares: £26,700: £45,000 comes back first: Profit £133,500. Against paid-in capital: £26,520: £45,900 comes back first: Profit £132,600.](https://vegeta-ops.vercel.app/media/blog/edu/carry-on-an-spv-exit-1.webp)

## Hurdles and catch-up

A hurdle, or preferred return, means investors must reach a set return before the lead takes anything. Bulma's deal has an 8% hurdle, compounding annually for the five years. Investors must first receive £66,119.76: their £45,000 plus £21,119.76.

What happens next depends on the catch-up. With a full catch-up, every pound above the hurdle goes to the lead until she holds 20% of all profit paid so far. Here that takes £5,279.94. The remaining £107,100.30 is then split 80/20: £85,680.24 to investors and another £21,420.06 to her. Her total is £26,700, exactly the figure with no hurdle at all.

So on a good exit, a full catch-up changes the order of payment and not the amount. Hurdles bite on modest exits, or where there is no catch-up and the lead takes 20% only of what exceeds the hurdle:

| Available to distribute | No hurdle | 8% hurdle, full catch-up | 8% hurdle, no catch-up |
| --- | --- | --- | --- |
| £66,119.76 | £4,223.95 | £0 | £0 |
| £178,500 | £26,700 | £26,700 | £22,476.05 |

The first line is what the SPV would have needed just to meet the hurdle. Had the exit left only that much, the deal would have made a profit, but not enough to clear the hurdle, so the lead would receive nothing.

Practice varies by type of fund. In [one study of 238 private equity funds raised between 1992 and 2006](https://rodneywhitecenter.wharton.upenn.edu/wp-content/uploads/2014/04/0717.pdf), 93.1% of buyout funds had a hurdle against 47.6% of venture funds, and 8% was the most common rate. Those are older institutional fund terms, and they say nothing about what a given SPV will offer.

## Whether losses elsewhere count

An SPV stands alone, so a loss on another deal does not touch its carry. A fund can be different, because it can net all its investments together.

Suppose a group of investors, not Bulma's, puts £100,000 into each of three companies, with 20% carry.

| Company | Invested | Returned | Gain or loss | Carry if each deal stands alone |
| --- | --- | --- | --- | --- |
| First | £100,000 | £400,000 | £300,000 | £60,000 |
| Second | £100,000 | £150,000 | £50,000 | £10,000 |
| Third | £100,000 | £0 | −£100,000 | £0 |
| Total | £300,000 | £550,000 | £250,000 | £70,000 |

Across three separate SPVs, the lead earns £70,000. In a single fund that nets everything, carry is 20% of £250,000, which is £50,000. The £20,000 gap is 20% of the £100,000 lost on the third company.

Funds also differ on timing. Under a whole-fund model, investors get back all contributions before carry is paid. Under a [deal-by-deal model](https://vegeta-ops.vercel.app/blog/fund-or-deal-by-deal-economics/), a manager can be paid on an early winner before later losses are known, which is why such funds rely on a clawback: a promise to repay any excess at the end. A clawback is only as good as the manager's ability to pay it. [ILPA, the institutional investors' association, recommends](https://ilpa.org/wp-content/uploads/2019/06/ILPA-Principles-3.0_2019.pdf) the whole-fund model as best practice. That is a recommendation and binds nobody until it is written into a fund's agreement.

## What to pin down before closing

Whoever will run the numbers at exit needs each of these in writing before anyone invests: the rate; whether capital means paid-in or invested; how costs are treated; any hurdle rate, its compounding and start date; the catch-up percentage; and what happens to the lead's own stake. If the document is silent on one of them, the argument happens at exit, when real money depends on the answer.

Tax is a separate question from the calculation and depends on where the people involved are based. It can also turn on how long the investment was held.
