# Veritas · FOR07 · The impossible timeline

**Product decision** · A single reviewer can check whether several fictional accounts can all be true about the order of events, inspect the exact sentences creating a conflict and try a different interpretation without changing any original statement.

**Pitch** · “Every pair of these statements works. All three together are impossible. Veritas shows why and gives the investigator a question to ask next.”

[Open the solo build plan](../plans/2026-12-19-for07-veritas.md)

## The North Yard demonstration

A fictional depot has one van departure and one power cut. The initial interpretation treats both references to the bell as a single ring. Show that assumption explicitly.

| Source | Exact statement | Initial interpretation |
|---|---|---|
| S1 · Gate attendant | The yard bell rang before the blue van left. | Bell → Van |
| S2 · Driver | The blue van left before the lights went out. | Van → Blackout |
| S3 · Loader | The lights went out before the yard bell rang. | Blackout → Bell |

1. Start with S1 and S2. **Bell → Van → Blackout** is possible.
2. Include S3. The chain becomes **Bell → Van → Blackout → Bell**. A single ring would have to precede itself. Each pair still admits an order. Highlight the three arrows and put S1, S2 and S3 on them. Preserve every quote.
3. Open S3 and ask **“Did the loader hear the same bell ring as the attendant, or could there have been two rings?”** Choose **Test a second ring**. In a labeled scenario, point S3 at Bell 2. The possible order is now **Bell 1 → Van → Blackout → Bell 2**. Display the changed assumption next to the original. The scenario demonstrates a possibility. It cannot establish what happened.
4. Restore the original with one click. Let the judge write an amended copy of S3, “The lights went out after the yard bell rang.” Extract again. The arrow now runs Bell → Blackout. Keep the original and amended text visibly separate.
5. Mark the finding **Follow up** and copy a review note containing source IDs, the loop, its same-ring assumption and the neutral question. Decisions belong to the exact reviewed version.

Three outcomes must be visually distinct. **Order conflict** names a cycle. **One possible order** names a valid ordering of the included claims. **Needs clarification** covers uncertain event identity, missing information or extraction failure. A partial analysis always shows the exact coverage.

## Why this design

| Approach | What a judge can verify | Solo cost or limitation |
|---|---|---|
| A model compares statements in pairs | Quick quote matching | Pairwise checks miss the North Yard loop. |
| **AI proposes facts, a graph checks the whole set** | A short, reproducible explanation and reversible live edit | The reviewer must check event identity and arrow direction. |
| Broad extraction across time, place, quantity and sequence | More types of discrepancies | Each field needs comparison rules, evaluation data and extra interface states. Use spare hours for one additional field only. |

Sequence is expressly in FOR07. The participant guide prioritizes a working core and clear demonstration. The product's strongest differentiator is showing **which assumption changes the result**. The AI call can be tested separately from the reasoning.

## One review screen

- **Header** · Veritas · North Yard · Fictional data. Label the current mode “AI suggestions”, “Reviewed sample”, or “Manual”. Make the included count visible, for example “3 of 3 statements included”.
- **Inputs** · Two to five short fictional statements, one order claim per statement. Each card keeps its ID, verbatim text, proposed earlier/later events and a reviewer control. Use an explicit Analyze button. Keep draft edits separate from the reviewed version.
- **Result** · Show one compact diagram with labeled arrows and the same information in plain text. Pair it with the implicated quotes in columns. Include a short “Why?” explanation and a suggested question. Use words and icons alongside color.
- **Scenario** · An always-visible “What if” label, a temporary event split or exclusion, the before/after ordering and Restore. Recompute without a network call. Keep the source text immutable.
- **Decision** · Follow up, Dismiss or Leave open, plus a short optional reason. Save a copyable memo in session. Keep simulated conclusions explicitly labeled. Reset review and scenario on any material input change.

## Global constraints

- One solo builder. One Python process. One screen. Session-only state.
- Dummy forensic data only. Never request real case files, credentials or confidential evidence.
- Two to five English statements, at most 400 characters each, one explicit strict ordering per statement.
- AI suggests event identities and order. The reviewer can correct both. Only approved claims enter the reviewed graph.
- Every included arrow links to an original source ID and verbatim excerpt. Preserve duplicate support.
- Mark uncertainty and missing coverage. A flag prompts human review. Never infer credibility, guilt or wrongdoing.
- Separate reviewed evidence, amended drafts and temporary scenarios. Restore must recover the reviewed graph exactly.
- Adaption runs server-side only on explicit request. Keep credentials outside source control. No automatic calls on widget changes.
- Include FOR07 in the submission. Prepare the mandatory PPT, accessible GitHub repo and deployed URL if available.

## Criteria and proof

| Official focus | Evidence to put on screen or in the deck |
|---|---|
| Problem understanding | One assumption about repeated events can create a false alarm. Show the follow-up question. |
| Innovation | All three pairs work but the full account fails. Split a single event and the conflict disappears. |
| Technical implementation | Trace the model suggestion to its quote, then show the deterministic cycle and the corrected order. |
| Usability | A first-time viewer can load the sample, trace the loop and restore a scenario without typing. |
| Impact | Measure detected cycles, false alarms and reviews deferred on unseen fictional cases. Time a small review exercise if feasible. |
| Scalability | Show the distinction between extracting each claim once and checking the resulting graph. Future work covers repeated events and case-level access controls. |
| Presentation clarity | Put the three quotes, the loop and the alternate order in the PPT so the story survives without a live demo. |

**Basis** · HACKDAY 2.0 official participant guide, pages 2 and 10. The earlier strategy memo informed the live-edit idea. The narrower focus reflects the solo build and remaining time.
