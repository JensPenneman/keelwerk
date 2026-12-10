# Answer a client flag document

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks `core.flag.evaluate` for one client flag and gets a document with its value, variant and reason, and nothing of the rules behind it.

<!-- src: packages/core/src/flags/evaluate-client-flag.ts:14-65, packages/core/src/flags/client-flag-document.ts:3-10 -->

Reached from: [Build a flag snapshot](build-a-flag-snapshot.md), [Life of an action call](life-of-an-action-call.md).

A client flag is a flag declared with `client: true`. After the invoker admits the call, the runtime answers `core.flag.evaluate` from the flag providers.

## Diagram

```mermaid
flowchart TD
  START(["A caller asks core.flag.evaluate"])
  S1[["Refresh the flag targeting"]]
  S2{"Key is a client flag?"}
  S3["Resolve the flag with the providers"]
  S4{"Principal flag without a targeting key?"}
  S5["Count the evaluation and build the document"]
  E1(["E1: core.not_found 404"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 --> E3
  click S1 href "refresh-the-flag-targeting.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
  class S1 link
```

Links in the diagram: [Refresh the flag targeting](refresh-the-flag-targeting.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | The key is declared by no module, or its flag is not a client flag. | 404 with the same text for both: "No client flag is named" and the key. | [evaluate-client-flag.test.ts](../../packages/core/src/flags/evaluate-client-flag.test.ts): "an unknown key and a server-only key answer the same not_found" |
| E2 | `ok` | The flag is principal-level and the caller has no principal id and no valid client id. | 200 with the declared default, `reason` `ERROR` and `errorCode` `TARGETING_KEY_MISSING`. | [evaluate-client-flag.test.ts](../../packages/core/src/flags/evaluate-client-flag.test.ts): "an anonymous caller without a client id gets TARGETING_KEY_MISSING for a principal-level client flag" |
| E3 | `ok` | A provider answers, or the declared default is served. | 200 with `key`, `value`, `variant` and `reason`, and `errorCode` only when one is set. | [evaluate-client-flag.test.ts](../../packages/core/src/flags/evaluate-client-flag.test.ts): "a client flag answers its resolution without rule id or provider" |

<!-- src: packages/core/src/flags/evaluate-client-flag.ts:36-40, packages/core/src/flags/resolve-flag.ts:26-28, packages/core/src/flags/evaluate-client-flag.ts:41-64, packages/core/src/flags/evaluate-client-flag.test.ts:101, packages/core/src/flags/evaluate-client-flag.test.ts:111, packages/core/src/flags/evaluate-client-flag.test.ts:91 -->

## Steps

- **S1** The call waits for fresh targeting, when the runtime holds a targeting cache.
- **S2** A key that no module declares and a flag without `client: true` are refused alike, so a caller cannot learn that a server-only flag exists.
- **S3** The providers answer under the targeting context of the flag's level. An anonymous caller's targeting key may be the `Keelwerk-Client-Id` header, 1 to 200 visible ASCII characters, which the caller chooses.
- **S4** A flag of level `principal` needs a targeting key; without one the answer is the default with `TARGETING_KEY_MISSING`, and no provider is asked.
- **S5** The evaluation is counted once on the flag telemetry, and a provider failure is logged at error level. The document never holds a rule id, a rule version or a provider.

<!-- src: packages/core/src/flags/evaluate-client-flag.ts:36-64, packages/core/src/flags/flag-client-id-of.ts:3-20, packages/core/src/flags/flag-context-of.ts:7-40, packages/core/src/runtime/answer-runtime-queries.ts:128-135 -->

## Settings and limits

- The client id is 1 to 200 visible ASCII characters; any other value counts as no client id.

<!-- src: packages/core/src/flags/flag-client-id-of.ts:3, packages/core/src/flags/flag-client-id-of.ts:12-20 -->

## Where to go next

- [Refresh the flag targeting](refresh-the-flag-targeting.md): the wait for fresh targeting at the start.
- [Build a flag snapshot](build-a-flag-snapshot.md): the flags one action call reads.
- [Resolve flag targeting](resolve-flag-targeting.md): how the targeting provider answers.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
