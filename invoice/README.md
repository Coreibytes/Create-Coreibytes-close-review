# Invoice follow-up agent

Halcyon disputes **$42,750** and asks for reminders to stop. Another **$6,100** is overdue on the same account. Should the second reminder go out?

[Try the invoice replay](https://coreibytes.github.io/Create-Coreibytes-close-review/invoice/site/) · [Close review project](https://github.com/Coreibytes/Create-Coreibytes-close-review) · [Design notes](docs/DESIGN.md) · [Evaluation results](evals/report.md)

The baseline queues both reminders. The revised rules escalate the dispute to an accounts receivable manager and hold the other invoice. The account-wide pause is an explicit policy choice. A manager can release it after checking the latest correspondence.

This independent portfolio project by Habib Ferdous uses synthetic records, scripted classifiers and a simulated mail provider. The browser replays decisions recorded by the Python engine. No customer records, live accounting connection or outbound email are involved. Open `site/index.html` directly for offline use.

## Try the three failure cases

1. **An unrelated customer disputes an invoice.** Open **Run it**, select **v2 · Revised**, run the overnight pass and switch to **Manager**. Approve all three drafts. In **Simulate a crash or a new dispute**, select INV-2043 and register the dispute. Send the approved drafts. Brightline escalates. Northwind and Atlas each get a distinct simulated receipt. Open **Trace** to see the manager’s approval and the reply that cancelled it on INV-2043.
2. **The balance changes.** On **Start**, apply the $650 payment. The prior $2,150 approval expires. A clerk approves $1,500. After a crash, a replacement worker finds the same receipt. This example runs separately from the review queue.
3. **The provider accepts a reminder, then the worker crashes.** In **Run it**, select **Reset**. Reset keeps the previous rules and role. Select **v2 · Revised** and **Clerk**, then run the overnight pass. Approve only INV-2043. In **Simulate a crash or a new dispute**, check **Stop the worker after provider acceptance** and send the approved draft. Start a new worker. The expected result is one provider acceptance and zero duplicates. The optional unsafe comparison shows the cost of retrying blindly.

## Run the invoice example

Run these commands from the `invoice/` directory. Use Python 3.11+, Node.js 22+, npm, Git and Make. The Python engine uses the standard library. The checks install jsdom locally.

```sh
python -m pip install -r requirements-dev.txt
make check
python -m http.server 8000 --bind 127.0.0.1 --directory ..
```

Open [the local replay](http://127.0.0.1:8000/invoice/site/). The server uses the repository root so **Back to Close Review** also works. To exercise the engine itself, run these commands in another terminal.

```sh
python -m arfollowup demo
python -m arfollowup.worker --db followup.db --once
```

The first worker pass pauses for human approval. Keep the workflow database and its adjacent `followup.db.mail.db` receipt store together. The simulator starts at the sample business date and preserves elapsed time across restarts. Use a fresh pair of files for an independent run.

## Read the evidence

- [Generated report](evals/report.md) gives the classifier scores, release gates, and separate counts for prohibited sends, wrong messages and unnecessary holds. The same author wrote the replies and rules. Earlier results used different labels for c13 and c15.
- [Replay comparison](tests/replay/batch_matrix.cjs) compares the browser against Python for every nonempty approval subset of both sample queues, with zero or one late dispute. It runs both normally and with crash recovery enabled. It compares all invoice states and the receipt count. [Trace tests](tests/replay/test_multi_replay.cjs) check who approved each message and what evidence the reviewer sees.
- [Recovery tests](tests/test_retry_reconciliation.py) cover delayed receipt visibility and contradictory evidence. A [subprocess test](tests/test_worker_recovery.py) stops a worker after the provider commits its receipt.
- Blind approval accepts every draft, including mistakes injected by the tests. The ideal simulator gets the answer key. Neither measures human performance. The HTTP model adapter has only been tested with mocked responses.

A customer pilot would need an authoritative ledger, a provider contract for receipts and deduplication, tenant isolation, managed identity, and a separate evaluation on unseen replies. Start with draft-only review and measure how often finance staff override the proposed action.
