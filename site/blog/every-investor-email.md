# Every investor email, ready for a person

What Trunks prepares for each kind of email an SPV or syndicate receives, and what a person still decides.

Updated 24 December 2026. https://vegeta-ops.vercel.app/blog/every-investor-email/

*Film: every investor email, ready for a person*

## One mailbox, every kind of request

Investors ask whether their payment has arrived. They send passports, bank confirmations and signed documents. They want a tax certificate or a letter for their bank. They want to withdraw, or they cannot log in. Companies and lawyers write in too, and so does anyone pretending to be them.

All of it lands in one or two shared mailboxes. Every email needs the same work before anyone can answer it: read it, work out what it is, find the investor and the deal, check the ledger, decide who should handle it and write back. None of that is hard. It is repeated for every email, and when the team is busy, questions wait.

The emails that can do the most damage look like all the others.

## What Trunks does with every email

Trunks connects to the mailbox read-only. A model classifies the request and extracts fields. Code reads the amounts, references and UETRs itself. Trunks looks for the contact, the commitment and the deal, and says when there is none. Fixed rules set the risk, and the model can never lower it. Code, not the model, chooses the reply template. The case goes into the queue for that kind of email, with a due time.

So a person opens a case with the sender, the commitment, the deal, the ledger state and a draft reply already on it. They check it, approve it, copy the text and send it from their own mail client. Trunks never sends email.

![Trunks inbox with four emails. The first, Has my Senzu Labs round payment arrived? from Son Goku, is selected.](https://vegeta-ops.vercel.app/media/blog/inbox.webp)

## What it prepares

This is the usual result. When the risk is high, the only reply available is a fixed acknowledgement.

| The email | What Trunks prepares | What a person still does |
| --- | --- | --- |
| [Has my payment arrived?](https://vegeta-ops.vercel.app/trunks/demo/#case=E3002) | Finds the commitment, checks the ledger, and drafts the reply that fits what has arrived | Checks it against the ledger and sends it |
| [A payment confirmation is attached](https://vegeta-ops.vercel.app/trunks/demo/#case=E3003) | Reads the UETR, amount and value date from an MT103 or pacs.008 file, and shows it as the sender’s confirmation, not proof of receipt | Checks the bank statement |
| [Paid without the reference](https://vegeta-ops.vercel.app/trunks/demo/#case=E3001) | Finds the investor and the commitment, and asks you to check the payment in the ledger | Checks the payment |
| [KYC documents](https://vegeta-ops.vercel.app/trunks/demo/#case=E3006) | Code spots likely ID documents, keeps them from any model and transfers them to your KYC folder or webhook | Does the KYC check; Trunks never does |
| A withdrawal, a change of commitment or [a change to the fees](https://vegeta-ops.vercel.app/trunks/demo/#case=E3008) | An acknowledgement that commits to nothing. For a withdrawal, a check for the investor’s consent | Decides, and makes the change |
| [Closing numbers](https://vegeta-ops.vercel.app/trunks/demo/#case=E3009) or [documents to sign](https://vegeta-ops.vercel.app/trunks/demo/#case=E3010) | An acknowledgement, in the deal team’s or the legal team’s queue | Reviews them and runs the closing |
| [Tax certificates](https://vegeta-ops.vercel.app/trunks/demo/#case=E3015), [bank letters](https://vegeta-ops.vercel.app/trunks/demo/#case=E3017), [exit timing](https://vegeta-ops.vercel.app/trunks/demo/#case=E3016), [portal access](https://vegeta-ops.vercel.app/trunks/demo/#case=E3019) | A reply saying what happens next | Issues the certificate or letter, or makes the change |
| [A complaint](https://vegeta-ops.vercel.app/trunks/demo/#case=E3020) | An apology saying a senior colleague will reply, in the ops lead’s queue | Replies |
| [New bank details](https://vegeta-ops.vercel.app/trunks/demo/#case=E3012) or [a new email address](https://vegeta-ops.vercel.app/trunks/demo/#case=E3014) | A fixed acknowledgement, high risk, and a verification task. Nothing from the email is applied to any record | Calls the number on file; a second person approves |

A newsletter stays unclassified, with no reply prepared. Every category is on [the Trunks page](https://vegeta-ops.vercel.app/trunks/).

Three emails show it in more detail, from routine to dangerous.

## “Did my payment arrive?”

Son Goku asks whether the payment for the Senzu Labs round has arrived. The question is short. By hand, someone works out who is asking, finds the commitment, opens the ledger and writes back, then does it again for the next investor.

Trunks does the lookup and code picks the reply from your records:

- **Paid in full:** “We have received GBP 10,200.00 for Senzu Labs round (reference BU-HFMGTC). You have paid the full amount due (GBP 10,200.00).”
- **Not in full, and a payment date under five working days old:** a reply saying bank transfers can take a few working days to arrive.
- **Not in full, with an older date or none:** a reply asking for the payment confirmation, unless a valid one is already attached.
- **No commitment found:** a reply asking for the deal name and the payment reference.

The person gets the answer and the ledger beside each other, and checks one against the other instead of looking it up.

![Trunks reply to Son Goku, from the ledger: We have received GBP 10,200.00 for Senzu Labs round (reference BU-HFMGTC). You have paid the full amount due (GBP 10,200.00). Approved, with a button to copy the text.](https://vegeta-ops.vercel.app/media/blog/reply.webp)

## An MT103 for part of the money

Yamcha owes GBP 25,500.00 and sends the bank’s MT103 for the first GBP 15,300.00. By hand, someone opens the file, finds the investor and the deal, compares the amount and works out what to say. An MT103 shows what the bank was told to send, not what arrived, so replying “received” on the strength of it would be wrong.

From a text MT103 or a pacs.008 file, Trunks reads the UETR, the amount and the value date, and links the commitment. If the email states one amount and the file shows another, the case goes to high risk. Only your imported ledger can show a payment as received, so nothing in the email can make the reply say the money has arrived. Here the ledger shows the commitment not fully received, and the payment date is recent, so the reply says bank transfers can take a few working days to arrive.

The account numbers in the file normally count as a change of bank details. Trunks sets that aside only when it can check them: a valid MT103 text file or pacs.008 file whose beneficiary account is on your list for that deal, and [the other conditions here](https://vegeta-ops.vercel.app/docs/trunks/build/payment-messages/). Anything else takes the cautious route below, including a bank’s printed PDF, so some genuine confirmations do too. A valid message whose beneficiary account is not on the list goes to high risk.

The person gets a case showing who paid, for which deal and how much, with the UETR ready if the bank needs to trace it. They check the bank statement. Once the balance is in the ledger and imported, “Relink with the latest directory” updates the case and the reply.

![Trunks payment confirmation from Yamcha: GBP 15,300.00, reference BU-GTBER3, with its value date and UETR. Not fully received in your ledger: the sender's confirmation, not proof of receipt.](https://vegeta-ops.vercel.app/media/blog/evidence.webp)

## A new bank account

An email asks you to pay a new bank account, from an address that only looks right. It reads like any other email, and by hand the only defence is someone noticing.

Once Trunks recognises a change of bank details, by code or by the model, fixed rules take over. The risk is set from the category and from signals such as “Look-alike domain”. The only reply available is a fixed acknowledgement, and Trunks creates a verification task:

1. A person calls the contact on the number already on file, notifies the old contact with a notice Trunks prepares, and completes a checklist.
2. A cooling-off period runs, 24 hours by default.
3. A different person, with the approver role, approves.

The steps are on the case, and what was done is recorded.

![Trunks verification for a change of bank account, rated high risk with a look-alike domain: call the number on file, cooling-off of 24 hours by default, then approval by a second person, still waiting.](https://vegeta-ops.vercel.app/media/blog/verification.webp)

## What your team gets

- Each email it processes becomes a case in a queue with a due time, before anyone has opened it.
- The lookup is done first: sender, deal, commitment and ledger state are on the case.
- Replies start from your own fixed text and your records. A reply that shows record data goes only to a sender who is authenticated and entitled to see that commitment.
- Likely ID documents go to your KYC folder or webhook, with a daily reminder while a transfer has failed.
- Risky emails follow a fixed path, with a record of who did what.

## What a person still does

Someone imports the deals, commitments, bank lines, ledger and contacts as CSV files. The Goten commitments file and the ledger exported by Goten import directly; bank lines and contacts are your own files. Someone checks every reply, approves it, sends it and marks it as sent.

Trunks does not replace judgement. It has no connection to your bank and cannot stop a payment. An approver or admin can still close a case with its task open, giving a reason. It does not read images or scans, so a request that appears only in one is not recognised. Authenticated means the message passed DMARC and the sender is in your directory; a taken-over mailbox would pass, which is one reason a person checks every reply.

## Where it runs

Trunks runs on your own server. Before text goes to a model, it masks recognised sensitive values; amounts, references and unrecognised personal information can remain. If you run a local model through Ollama inside your network, the model requests stay there.

## How it was tested

One run with one model, Claude Opus 5.5, on 126 test emails that development never read, measured on v0.3.0. An earlier set of the same kind failed and led to two fixes in that release. Malicious bank changes and look-alike senders were rated high in 18 of 18. The contact, commitment and deal were linked correctly in 123 of 125. The test emails that passed the payment message checks were all pacs.008; MT103 was covered only by development tests. [The release notes](https://vegeta-ops.vercel.app/docs/trunks/release-notes/#v030-2026-11-09-fewer-false-bank-detail-alarms-for-qualifying-mt103-and-pacs008-payment-attachments) have the full table, and a scoring error that was fixed and re-scored.

## Try it

Every row in the table above opens in [the Trunks demo](https://vegeta-ops.vercel.app/trunks/demo/). [An MT103 with an account number on your list](https://vegeta-ops.vercel.app/trunks/demo/#case=E3005) is there too. Trunks v0.5.2 runs on your own server with Docker.
