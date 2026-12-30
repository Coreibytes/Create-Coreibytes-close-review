# Close Review

A manager approves a request for a missing bank statement. One minute later, the client uploads a file. **Should the reminder still go out?**

[**See the workflow**](https://coreibytes.github.io/Create-Coreibytes-close-review/) · [Offline download](https://github.com/Coreibytes/Create-Coreibytes-close-review/raw/refs/heads/main/Close-Review.html) · [Rollout guide](pilot.md) · [Review exercise](skill/review.md) · [Invoice workflow](invoice/README.md)

Run the demo online or open the downloaded HTML file offline. All records are fictional. No messages are sent.

[![One shared review process, two CPA firms and five possible changes before a reminder goes out](preview/review.jpg)](https://coreibytes.github.io/Create-Coreibytes-close-review/)

## The two-firm review

[Open the overview](https://coreibytes.github.io/Create-Coreibytes-close-review/#workflow). Change the upload and watch the recommendation change. **Copy case link** shares only the selected scenario. It never shares a session or its history.

Try [a file with three pages but no page 3](https://coreibytes.github.io/Create-Coreibytes-close-review/#workflow/duplicate). The last two pages both say 2. A manager must obtain a fresh copy and verify it. A count alone cannot detect this problem. The exercise supplies page numbers as sample metadata.

## Try it in three clicks from the [review desk](https://coreibytes.github.io/Create-Coreibytes-close-review/#review)

Two fictional accounting firms have clients with accounts ending in 4821. Each firm must decide using only its own evidence.

Cedar’s checklist is stale. Aster Studio supplied all four November pages. At Harbor, Oak Market’s `November.pdf` covers October. A November transaction export cannot replace the bank statement.

1. **Approve draft** as Harbor’s manager.
2. **Upload November statement** to simulate the client’s response.
3. **Recheck before release** to stop the reminder. Reconciliation stays with a bookkeeper.

A reviewer can **Put on hold** before approval or while waiting for a file. Choose a reason, then reopen the request. A new draft needs a fresh approval. History shows the current firm’s events and the exact document versions behind each decision. Replay clears the simulation after confirmation.

To follow a longer case, choose **Missing page** instead of the complete upload. Check the change, approve the revised draft, then choose **Upload November statement** and recheck. Two approvals, zero client emails.

| Portal event | Expected result after recheck |
| --- | --- |
| November statement | Retire the draft and approval. |
| Wrong month | September arrives. Require fresh approval. |
| Missing page | Retire the old draft and request a complete statement with fresh approval. |
| Repeated page | Hold for a manager. Obtain a new copy and verify the page numbers again. |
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

Open the [pilot plan](https://coreibytes.github.io/Create-Coreibytes-close-review/#pilot) to try four fixed examples. The first shows 75% adoption overall, but only 60% at Harbor. Check the five skipped reviews and test moving the work into one queue. The change from 60 to 80 assisted reviews at Harbor is a scenario to test. The five examples cannot predict an adoption lift. A privacy incident stops both pilots even when the averages look good. Download the decision to see the counts and the proposed next step. The examples stay separate from the adjustable forecast. To reproduce the same calculation from the command line, run `node pilot.js baseline`, replacing `baseline` with `improved`, `quality` or `incident` as needed.

## Onboard reviewers in an existing AI tool

In **Pilot plan**, open **Train a backup reviewer**. The exercise tracks first attempts and repeats missed cases. Its score measures practice performance only.

Under [Test a file](https://coreibytes.github.io/Create-Coreibytes-close-review/#lab), select **Test this case with another AI tool**. Copy the instructions and fictional evidence into an approved assistant and check its answer independently. No hosted model is connected.

You can also generate a single-client exercise from the repository root with Node.js 22+.

```sh
node --test tests/*.test.cjs
node skill/packet.cjs harbor
```

Paste the second command’s output into a fresh conversation in a firm-approved tool. Repeat separately with `cedar`, `late`, `wrong`, `none`, `partial`, `duplicate` and `mismatch`. Each packet includes [review instructions](skill/SKILL.md). Use the [reviewer guide](skill/review.md) to check citations, decisions and approval status. Estimate accuracy on unseen cases from each firm.

## How it works and where it stops

A local Naive Bayes classifier learns document types from 12 fictional examples. Rules check structured text and document versions. A template supplies the draft. Try one missing page or an unverified issuer under **Test a file**.

Both firms’ samples share one browser. Roles and uploads are simulated. History lives in memory. Nothing is sent. Before using client data, enforce firm and client access on the server, authenticate reviewers and verify versions against the portal. Keep release authority outside the model.

## Try a second workflow

The [invoice replay](https://coreibytes.github.io/Create-Coreibytes-close-review/invoice/site/) applies the same question to collections. If a payment or dispute arrives after approval, should the reminder go out? The Python engine also tests recovery after a provider accepts a message but the worker crashes.

## Run locally

Open `index.html` for the two-firm overview or `invoice/site/index.html` for the invoice replay. Neither requires a server. After editing the root HTML, CSS or scripts, refresh the offline build and verify it.

```sh
node scripts/pack.cjs
node scripts/pack.cjs --check
node --test tests/*.test.cjs
```

The pack command also regenerates `guide.js` from the shared review instructions. For an optional browser test with Python Playwright and Chromium installed, run `python tests/browser_flow.py`. This checks both builds at three widths, including holds, correction, replay, scoped history, training and the pilot decision.

Built by [Habib Ferdous](https://www.linkedin.com/in/habibferdous/) with synthetic records.
