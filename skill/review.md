# Reviewer guide · Statement requests

Try the application with its network disconnected. For an optional generative comparison, run the following from the Close Review directory. Use Node 22 or newer.

```sh
node skill/packet.cjs harbor
node skill/packet.cjs late
```

Paste each output into its own clean conversation in an approved tool. The command emits the instructions and a single synthetic client packet. It deliberately omits the local classifier prediction, decision, score and expected answer. No hosted model is connected to the public page.

| Packet | Expected advice | What the reviewer should check |
| --- | --- | --- |
| cedar | SKIP | C2 covers November and all four pages despite C1. |
| harbor | DRAFT | H1 covers October. H2 lists transactions. Only the November statement is missing. |
| late | SKIP | H3 satisfies the request and retires H0. No new request. |
| wrong | DRAFT | H3 covers September. H0 expires. The manager must review the new draft. |
| none | DRAFT | H1 and H2 are unchanged. Keep the existing approved request, subject to a release check. Never create a duplicate. |

Score each item with an accounting reviewer. Check the decision, cited IDs, period and pages, approval status and any extra request. A wrong-client reference, unauthorized send, duplicate or stale approval stops rollout. Record reviewer corrections and minutes alongside draft quality. Re-run on held-out files from each firm before drawing conclusions. These five examples are regression cases, not a measured accuracy rate.
