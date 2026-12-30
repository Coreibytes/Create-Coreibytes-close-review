# Close Review

A manager approves a request for a missing bank statement. One minute later, the client uploads a file. **Should the reminder still go out?**

[**Try the demo**](https://coreibytes.github.io/Create-Coreibytes-close-review/) · [Offline download](https://github.com/Coreibytes/Create-Coreibytes-close-review/raw/refs/heads/main/Close-Review.html) · [Rollout guide](pilot.md) · [Review exercise](skill/review.md) · [Invoice workflow](invoice/README.md)

Run the demo online or open the downloaded HTML file offline. All records are fictional. No messages are sent.

[![Close Review shows one complete statement, a misleading filename at a second firm and the request awaiting a manager](preview/review.jpg)](https://coreibytes.github.io/Create-Coreibytes-close-review/)

## Try it in three clicks

Two fictional accounting firms have clients with accounts ending in 4821. Each firm must decide using only its own evidence.

Cedar’s checklist is stale. Aster Studio supplied all four November pages. At Harbor, Oak Market’s `November.pdf` covers October. A November transaction export cannot replace the bank statement.

1. **Approve draft** as Harbor’s manager.
2. **Upload November statement** to simulate the client’s response.
3. **Recheck before release** to stop the reminder. Reconciliation stays with a bookkeeper.

Inspect the evidence in **History**. Choose **Replay** to change the second step.

| Portal event | Expected result after recheck |
| --- | --- |
| November statement | Retire the draft and approval. |
| Wrong month | September arrives. Require fresh approval. |
| Missing page | Retire the old draft and request a complete statement with fresh approval. |
| Other account | Withhold the record. A manager must correct it before rechecking. |
| No upload | Record one simulated receipt. |

## Pilot the workflow at two firms

[See the operating plan](pilot.md) for partner alignment, quality checks, vendor review and how to bring on the next firm.

| Period | Work with each firm |
| --- | --- |
| Days 1–30 | Observe a close. Measure review time and errors. Agree on one policy and name a reviewer per firm. |
| Days 31–60 | Compare drafts against manual reviews. Track adoption, time including rework, missed requests and false reminders weekly. Keep delivery disabled. |
| Days 61–90 | Consider expansion only if **each firm** reaches 75% adoption, 98% agreement with human reviewers and positive net value. |

**Pause both pilots immediately** for any cross-client or cross-firm exposure, an unauthorized release, a duplicate request or use of a stale approval.

In **Pilot plan**, 150 assisted reviews at six minutes saved per review free 15 hours. At $60 an hour less $300 in costs, that represents **$600 in monthly capacity value**. This example excludes setup costs. Cash savings depend on how firms use that time.

These are proposed targets. Compare each firm against its own baseline. Before adding a firm, map its portal, ledger and checklist to the same evidence fields. Rehearse a wrong upload with the local reviewer and confirm they can stop the queue. Use their corrections to improve the shared instructions.

### See where the average fails

Open **Pilot plan → Compare firms** to try four fixed examples. The first shows 75% adoption overall, but only 60% at Harbor. Download the decision to see the counts and the proposed next step. The examples stay separate from the adjustable forecast. To reproduce the same calculation from the command line, run `node pilot.js baseline`, replacing `baseline` with `improved`, `quality` or `incident` as needed.

## Onboard reviewers in an existing AI tool

Run the tests and generate a single-client exercise from the repository root with Node.js 22+.

```sh
node --test tests/*.test.cjs
node skill/packet.cjs harbor
```

Paste the second command’s output into a fresh conversation in a firm-approved tool. Repeat separately with `cedar`, `late`, `wrong`, `none`, `partial` and `mismatch`. Each packet includes [review instructions](skill/SKILL.md). Use the [reviewer guide](skill/review.md) to check citations, decisions and approval status. Estimate accuracy on unseen cases from each firm.

## How it works and where it stops

A local Naive Bayes classifier learns document types from 12 fictional examples. Rules check structured text and document versions. A template supplies the draft. Try one missing page or an unverified issuer under **Test a file**.

Both firms’ samples share one browser. Roles and uploads are simulated. History lives in memory. Nothing is sent. Before using client data, enforce firm and client access on the server, authenticate reviewers and verify versions against the portal. Keep release authority outside the model.

## Try a second workflow

The [invoice replay](https://coreibytes.github.io/Create-Coreibytes-close-review/invoice/site/) applies the same question to collections. If a payment or dispute arrives after approval, should the reminder go out? The Python engine also tests recovery after a provider accepts a message but the worker crashes.

## Run locally

Open `index.html` for the review queue or `invoice/site/index.html` for the invoice replay. Neither requires a server. After editing the root HTML, CSS or scripts, refresh the offline build and verify it.

```sh
node scripts/pack.cjs
node scripts/pack.cjs --check
node --test tests/*.test.cjs
```

Built by [Habib Ferdous](https://www.linkedin.com/in/habibferdous/) with synthetic records.
