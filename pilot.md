# Would two firms adopt the same check?

**Question for a managing partner** — Can we look at the last three times a client was asked for a document they had already sent? I want to see what the reviewer saw at the time.

Start by sitting with staff during a close. Trace one clean request, one duplicate and one late upload all the way from the portal to the review note. Ask who owns the exception when the usual manager is away. If repeat requests are rare or staff spend very little time checking them, rank another use case higher.

## Agree on one control, leave room for local choices

| Shared rule | Each firm chooses |
| --- | --- |
| Check the correct firm, client, document, account, period and completeness. | How portal metadata and ledger IDs map to those fields. |
| Show the reviewer the original evidence. Missing or conflicting evidence goes to a person. | Who handles exceptions and who covers during busy season. |
| Approval belongs to a particular draft and set of document versions. Recheck before release. | Tone, timing, templates and any stricter sign-off policy. |
| Keep staff in charge of reconciliation and professional judgment. | Which existing work queue receives the task. |

If a partner wants to accept a transaction file instead of a statement, ask what evidence their engagement actually requires. A different deliverable needs its own documented rule and reviewer. Keep the shared rule intact until that decision is signed off.

## First 90 days

1. **Days 1–30.** Visit every member firm. Inventory approved tools and existing skills before adding anything. Baseline review minutes, follow-up frequency and rework for a completed close at each firm. Choose two willing teams with different systems and a named partner sponsor. Agree on success and stop criteria before seeing pilot results.
2. **Days 31–60.** Map read-only portal, checklist and ledger data inside the existing platform. Compare suggestions against independent staff decisions without sending messages. Ask one reviewer at each firm to run the eight [training packets](skill/review.md) and teach a backup. Review every disagreement weekly.
3. **Days 61–90.** Launch a draft-only workflow in both teams’ normal queues after local sign-off. Staff decide whether to use a draft and release messages through their existing channel. Track eligible cases even when the assistant is skipped. Roll back to the manual checklist if a stop condition occurs.

## The weekly decision

Review the measures by firm. Report counts and denominators. A strong average can hide a failure at the smaller practice.

| Question | Evidence |
| --- | --- |
| Are staff using it? | Eligible cases reviewed with the tool divided by all eligible cases. Record skip reasons. |
| Is it right? | Independent reviewer agreement plus separate counts of missed documents, false reminders, overrides and cross-client errors. |
| Is it faster? | Median and 90th percentile time from the first review to a correct decision. Separate client waiting time. |
| Is capacity returning? | Comparable manual minutes less assisted minutes including rework, multiplied by assisted volume. Subtract training and support time separately. |
| Did margin improve? | Compare actual delivery labor and tool cost at similar fee and client mix. Count recovered time as capacity until overtime falls or the team completes additional paid work. |

**Example decision.** If both firms clear the quality threshold but one uses the tool in only 40% of eligible cases, hold expansion there. Watch five skipped cases. If staff are copying documents between systems, fix the handoff before scheduling more training.

## Before real client data

The public demo has no authenticated users, portal connection, document parser or delivery endpoint. It uses synthetic text fixtures. These controls belong in a production design.

- **Access.** Use the existing identity provider. Enforce firm, engagement and role on the server before retrieval. Test two clients with the same account suffix. Fail closed if a source is stale or incomplete.
- **Vendor approval.** Check permitted data classes, training use, retention, deletion, subprocessors, access logs and incident terms with IT and the responsible partner. Use the firm's approved environment only.
- **Release.** Store each draft version, evidence IDs, reviewer identity and decision in a restricted audit trail. Re-read authoritative versions at release. If anything changed, retire the prior approval. Use a durable send key and reconcile uncertain receipts before retrying.
- **Stop.** Any cross-client exposure, unauthorized release, use of an expired approval or duplicate pauses the workflow. Preserve the evidence, notify the designated owner, return to manual review and replay the failing case before reinstatement.

## Add the next firm

Pair the local lead with a pilot reviewer. Map sources, run a permissions test and a blind sample, train a backup, then obtain partner sign-off. Keep a register of firm, approved platform, policy acknowledgment, skill version, owner, last review date and open exceptions.

Only then evaluate adjacent work. Tax organizers can use the same evidence check against a year-specific request list. Audit teams can flag unmatched evidence for review without concluding sufficiency. Advisory teams can trace a variance to dated sources before a partner interprets it.
