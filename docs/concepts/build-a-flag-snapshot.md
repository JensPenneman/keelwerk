# Build a flag snapshot

<!-- page: template=flow-page/1 head=a1eff492 -->

Each invocation takes one snapshot of the flags it reads; a flag keeps the answer of its first read, and the first read of each key is recorded.

<!-- src: packages/core/src/flags/build-snapshot.ts:94-102, packages/core/src/flags/build-snapshot.ts:103-187 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Refuse at a closed gate](refuse-at-a-closed-gate.md).

A flag is a switch or value read at run time. A provider is a part of the flag chain that answers for a flag, or passes it on. The snapshot is what an action, a rule or a gate reads its flags from.

## Diagram

```mermaid
flowchart TD
  START(["A call builds its flag snapshot"])
  S1[["Refresh the flag targeting"]]
  S2{"Any provider asynchronous?"}
  S3["Resolve module, rule and gate flags"]
  S4{"A module declares the key?"}
  S5{"Key already resolved?"}
  S6{"Asynchronous path was used?"}
  S7["Resolve the flag with the providers"]
  S8{"First read of the key?"}
  S9["Record the read, count it, tag the span"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"yes"| S8
  S5 -->|"no"| S6
  S6 -->|"yes"| E2
  S6 -->|"no"| S7
  S7 --> S8
  S8 -->|"yes"| S9
  S8 -->|"no"| E3
  S9 --> E4
  click S1 href "refresh-the-flag-targeting.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
  class S1 link
```

Links in the diagram: [Refresh the flag targeting](refresh-the-flag-targeting.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | A read names a key that no module declares. | The reader gets the resolution with `reason` `ERROR`, `errorCode` `FLAG_NOT_FOUND`, `provider` `default` and no value. The read is not listed. | [build-snapshot.test.ts](../../packages/core/src/flags/build-snapshot.test.ts): "an unknown key answers FLAG_NOT_FOUND and is not listed" |
| E2 | `ok` | A provider is asynchronous and the key was not resolved before the snapshot was answered. | The reader gets the declared default with `reason` `ERROR` and `errorCode` `GENERAL`. | [build-snapshot.test.ts](../../packages/core/src/flags/build-snapshot.test.ts): "with an asynchronous provider a rule that does not cover the action, a disabled rule and the core default rules add no flag" |
| E3 | `ok` | The key was read before in this snapshot. | The reader gets the kept answer. No new entry is recorded. | [build-snapshot.test.ts](../../packages/core/src/flags/build-snapshot.test.ts): "evaluations list each key once, in read order"; "a flag flipped in its provider after the first read is not seen by the same snapshot" |
| E4 | `ok` | The key is read for the first time. | The reader gets the resolution: `value`, `variant`, `reason`, and `provider` or `errorCode` when the chain set one. The read is recorded. | [build-snapshot-reports.test.ts](../../packages/core/src/flags/build-snapshot-reports.test.ts): "each read is counted on keelwerk.flags.evaluations with flag, variant and reason"; "the span carries keelwerk.flags" |

<!-- src: packages/core/src/flags/build-snapshot.ts:150-187, packages/core/src/flags/build-snapshot.test.ts:232, packages/core/src/flags/build-snapshot.test.ts:169, packages/core/src/flags/build-snapshot.test.ts:220, packages/core/src/flags/build-snapshot.test.ts:89, packages/core/src/flags/build-snapshot-reports.test.ts:9, packages/core/src/flags/build-snapshot-reports.test.ts:36 -->

## Steps

- **S1** When the invoker holds a targeting cache, the snapshot first waits for it to be fresh. Without one it goes on at once.
- **S2** A provider that declares `sync: false` makes the snapshot asynchronous. The chain is the targeting provider, the deployment's providers, and the environment provider outside production.
- **S3** Before the snapshot is answered, these flags resolve in parallel: those of the invoked module and the modules it requires, those of each module whose enabled rule covers the action, and the gate flags.
- **S4** The key is looked up among the flags the modules declare. A lookup never adds to them.
- **S5** An answer already resolved is used as it is, so a flag that flips afterwards is not seen by this snapshot.
- **S6** With an asynchronous provider, a key that no early step resolved takes its declared default.
- **S7** With only synchronous providers, the first provider that answers wins, else the declared default. A provider that declares `sync` and returns a promise gives `ERROR` with `GENERAL`.
- **S8** Each key is listed once, in read order, with its `variant`, `reason` and `ruleVersion`.
- **S9** The read is counted on `keelwerk.flags.evaluations` and added to the span attribute `keelwerk.flags` as `<key>=<variant>`. A string, number or scalar JSON value shows where the answer came from, never the value; a boolean, variant, object or array flag shows its variant.

A provider that throws, or serves a value of the wrong kind, gives the declared default with `ERROR` and `GENERAL` or `TYPE_MISMATCH`. A principal-level flag without a targeting key gives `TARGETING_KEY_MISSING`. The failure is logged once per key.

<!-- src: packages/core/src/flags/build-snapshot.ts:104, packages/core/src/flags/build-snapshot.ts:111-112, packages/core/src/flags/build-snapshot.ts:137-147, packages/core/src/flags/build-snapshot.ts:49-71, packages/core/src/flags/build-snapshot.ts:151-166, packages/core/src/flags/build-snapshot.ts:168-181, packages/core/src/flags/build-snapshot.ts:26-40, packages/core/src/flags/create-flag-chain.ts:7-19, packages/core/src/flags/resolve-flag.ts:20-76, packages/core/src/flags/telemetry-variant-of.ts:12-24 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/flags/build-snapshot.ts:103-187 -->

## Where to go next

- [Refresh the flag targeting](refresh-the-flag-targeting.md): the wait for fresh targeting at the start.
- [Resolve flag targeting](resolve-flag-targeting.md): how the targeting provider answers a flag.
- [Refuse at a closed gate](refuse-at-a-closed-gate.md): how a gate reads the snapshot.
- [Answer a client flag document](answer-a-client-flag-document.md): one flag answered to a client.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
