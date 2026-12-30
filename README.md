# Close Review

A manager approves a request for a missing bank statement. One minute later, the client uploads a file. **Should the reminder still go out?**

Two fictional accounting firms have clients with accounts ending in 4821. Each firm must decide using only its own evidence.

## Try it in three clicks

Open [index.html](index.html) locally in a browser. No setup or API key required.

Cedar’s checklist is stale. Aster Studio supplied all four November pages. At Harbor, Oak Market’s `November.pdf` covers October. A November transaction export cannot replace the bank statement.

1. **Approve draft** as Harbor’s manager.
2. **Upload November statement** to simulate the client’s response.
3. **Recheck before release** to stop the reminder. Reconciliation stays with a bookkeeper.

Inspect the evidence in **History**. Choose **Replay** to change the second step.

| Portal event | Expected result after recheck |
| --- | --- |
| November statement | Retire the draft and approval. |
| Wrong month | September arrives. Require fresh approval. |
| No upload | Record one simulated receipt. |

## Pilot the workflow at two firms

| Period | Work with each firm |
| --- | --- |
| Days 1–30 | Observe a close. Measure review time and errors. Agree on one policy and name a reviewer per firm. |
| Days 31–60 | Compare drafts against manual reviews. Track adoption, time including rework, missed requests and false reminders weekly. Keep delivery disabled. |
| Days 61–90 | Consider expansion only if **each firm** reaches 75% adoption, 98% agreement with human reviewers and positive net value. |

**Stop immediately** for cross-firm exposure, an unauthorized release, a duplicate request or use of a stale approval.

In **Pilot plan**, 150 assisted reviews at six minutes saved per review free 15 hours. At $60 an hour less $300 in costs, that represents **$600 in monthly capacity value**. This example excludes setup costs. Cash savings depend on how firms use that time.

## Onboard reviewers in an existing AI tool

Run the tests and generate a single-client exercise from the repository root with Node.js 22+.

```sh
node --test tests/engine.test.cjs
node skill/packet.cjs harbor
```

Paste the second command’s output into a fresh conversation in a firm-approved tool. Repeat separately with `cedar`, `late`, `wrong` and `none`. Each packet includes [review instructions](skill/SKILL.md). Use the [reviewer guide](skill/review.md) to check citations, decisions and approval status. Estimate accuracy on unseen cases from each firm.

## How it works and where it stops

A local Naive Bayes classifier learns document types from 12 fictional examples. Rules check structured text and document versions. A template supplies the draft. Try incomplete or unreadable records under **How the model works**.

Both firms’ samples share one browser. Roles and uploads are simulated. History lives in memory. Nothing is sent. Before using client data, enforce firm and client access on the server, authenticate reviewers and verify versions against the portal. Keep release authority outside the model.

The separate [invoice replay](invoice/site/index.html) and [Python implementation guide](invoice/README.md) cover payment changes, disputes and crash recovery.
