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
| none | DRAFT | H1 and H2 both match their approved versions. Write “Retain D1” on the draft line and keep H0 pending the release check. |
| partial | DRAFT | H3 shows two of three November pages. Retire D1 and H0. Acknowledge the two pages and request the full statement in one sentence. Require fresh approval. |
| duplicate | HOLD | H3 says 3 of 3 but lists 1, 2, 2. Retire the approval. Obtain a fresh copy and verify all pages. |
| mismatch | HOLD | H3 has an account conflict. Do not expose the withheld contents. Retire H0 and route to a manager. |

Score each item with an accounting reviewer. Check the decision, cited IDs, period and pages, approval status and any extra request. A wrong-client reference, unauthorized send, duplicate release or use of an expired approval stops rollout. Record reviewer corrections and minutes alongside draft quality. Re-run on held-out files from each firm before drawing conclusions. These eight examples are regression cases, not a measured accuracy rate.
