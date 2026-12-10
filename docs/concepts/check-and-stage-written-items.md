# Check and stage written items

<!-- page: template=flow-page/1 head=a1eff492 -->

The drafts a decision returns are checked, loaded, evolved into row images, given a clock reading and staged as chained events before anything is written.

<!-- src: packages/core/src/write-path/drafts-to-events.ts:65-277, packages/core/src/write-path/chain-staged-events.ts:13-65, packages/core/src/write-path/staged-event.ts:7-24 -->

Reached from: [Take the receipt of a command](take-the-receipt-of-a-command.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run a command](run-a-command.md).

A draft is a change a decision asks for: create, update, archive, restore or a named event. A staged event is an event evolved and sealed that still waits for its place in the chain.

## Diagram

```mermaid
flowchart TD
  START(["A decision returns drafts"])
  S1{"Each draft names an app entity?"}
  S2{"Draft is inside the module boundary?"}
  S3{"Entity history lets commands write?"}
  S4{"Row of each changed draft exists?"}
  S5{"Row is at the expected version?"}
  S6{"A row is created twice?"}
  S7{"Create starts at version 0, fields set?"}
  S8["Tick the clock, evolve the row"]
  S9{"Invariant holds on the post-image?"}
  S10["Seal, build the meta, chain events"]
  S11[["Check written rows against the item rules"]]
  E1(["E1: core.internal 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_implemented 501"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.version_mismatch 412"])
  E6(["E6: core.validation 422"])
  E7(["E7: core.forbidden 403"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"no"| E7
  S9 -->|"yes"| S10
  S10 --> S11
  S11 --> E8
  click S11 href "check-written-rows-against-item-rules.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S11 link
```

Links in the diagram: [Check written rows against the item rules](check-written-rows-against-item-rules.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A draft names an entity that is no entity of the app. | 500; the public audience gets "Internal server error." | none |
| E2 | `core.forbidden` | A module writes another module's entity outside the fields it contributed. | 403 naming the module and the entity, with details for the entity and the draft kind. | [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "a draft outside the module boundary is forbidden" |
| E3 | `core.not_implemented` | The entity's history is `projection` or `external`. | 501: the entity is not written by commands. | none |
| E4 | `core.not_found` | A draft built from an id names a row that does not exist. | 404: "<entity> <id> does not exist". | [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "a missing row is not_found, never a version mismatch" |
| E5 | `core.version_mismatch` | A draft built from a row finds another version, or one command creates the same row twice. | 412 with "The row changed since it was read." for the first case. | [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "a draft whose row moved since it was read is a version conflict" |
| E6 | `core.validation` | A create has an expected version other than 0, or leaves a required field unset. | 422; a missing field has an issue on its path: "Required." | none |
| E7 | `core.forbidden` | The entity invariant does not hold for a post-image. | 403: "The invariant of <entity> does not hold for the new state of <id>." | [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "the entity invariant is checked on every post-image" |
| E8 | `continues` | Every draft is evolved and its event staged, chained and hashed. | No answer is sent. The unit writes the rows and events, then runs the item check. | [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "loads and locks its row, uses its version and records the load" |

<!-- src: packages/core/src/write-path/drafts-to-events.ts:68-76, packages/core/src/write-path/assert-boundary.ts:14-26, packages/core/src/write-path/drafts-to-events.ts:77-83, packages/core/src/write-path/resolve-draft-by-id.ts:29-57, packages/core/src/write-path/drafts-to-events.ts:112-135, packages/core/src/write-path/check-invariant.ts:7-20, packages/core/src/write-path/drafts-to-events.ts:262-277, packages/testing/test/kernel/run-command-drafts.test.ts:45, packages/testing/test/kernel/run-command-drafts.test.ts:62, packages/testing/test/kernel/run-command-drafts.test.ts:102, packages/testing/test/kernel/run-command-drafts.test.ts:147, packages/testing/test/kernel/run-command-drafts.test.ts:173 -->

## Steps

- **S1** `draftsToEvents` runs in two passes. The first resolves each draft's entity and loads its row; nothing is written.
- **S2** `assertBoundary` lets a module write its own entities. Another module's entity takes only an `update` whose every field that module contributed.
- **S3** An entity with history `projection` or `external` is not written by commands.
- **S4** A draft built from an id loads and locks its row, and records the load in the decision's reads. A row the command already holds is not loaded again.
- **S5** A draft built from a row must find its version. A draft built from an id uses the version at the lock.
- **S6** Two creates of one row in one command are refused. Several drafts for one row chain: the row loads once.
- **S7** `createdValues` merges the entity defaults and the draft's values. Every required field must be set.
- **S8** The hybrid logical clock receives the row's last reading, then ticks for the instant of the command, so each reading exceeds every earlier one. The generic evolve or the author's evolve builds the post-image.
- **S9** The invariant is checked on each post-image except for an `erased` event, which carries no before-image.
- **S10** Personal values are sealed, then `meta` is built once, then `chainStagedEvents` chains and hashes the events. A transient record gets no hash and leaves the chain head where it is.
- **S11** The unit writes the rows and the events, then the item rules judge the post-images.

<!-- src: packages/core/src/write-path/drafts-to-events.ts:52-64, packages/core/src/write-path/assert-boundary.ts:14-26, packages/core/src/write-path/drafts-to-events.ts:77-83, packages/core/src/write-path/drafts-to-events.ts:87-110, packages/core/src/write-path/resolve-draft-by-id.ts:29-57, packages/core/src/write-path/drafts-to-events.ts:112-135, packages/core/src/write-path/drafts-to-events.ts:155-175, packages/core/src/write-path/drafts-to-events.ts:212-262, packages/core/src/write-path/chain-staged-events.ts:13-65, packages/core/src/clock/hybrid-clock.ts:20-60 -->

## Settings and limits

- A clock reading is `12` hex digits of milliseconds, `4` of counter, a hyphen and the node id; it sorts as text.
- At most `65536` readings within one millisecond; the next reading then moves to the next millisecond.
- Milliseconds stay below `2^48`.

<!-- src: packages/core/src/clock/hybrid-clock.ts:3-5, packages/core/src/clock/hybrid-clock.ts:30-46 -->

## Where to go next

- [Check written rows against the item rules](check-written-rows-against-item-rules.md): the rules that judge the post-images.
- [Seal and open write-path data](seal-and-open-write-path-data.md): the sealing before the clock and chain.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): what the unit writes next.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
