# Compile a flag and its gate

<!-- page: template=flow-page/1 head=a1eff492 -->

A stored flag row is checked and compiled once for the targeting cache, and an action's gates are resolved to the flags that open them.

<!-- src: packages/core/src/flags/compile-flag-row.ts:8-35, packages/core/src/flags/compile-gate.ts:7-26 -->

Reached from: [Resolve flag targeting](resolve-flag-targeting.md), [Refuse at a closed gate](refuse-at-a-closed-gate.md), [Build a flag snapshot](build-a-flag-snapshot.md).

A flag is a switch or value read at run time. A targeting row is the stored document that says who gets which value. A gate is a flag that must be `true` before an action runs.

## Diagram

```mermaid
flowchart TD
  START(["A flag row or a gated action"])
  S1{"Compiling a stored row?"}
  S2{"Schema answered late?"}
  S3{"Targeting has issues?"}
  S4{"Row is deployment-wide?"}
  S5{"A rule lists principals?"}
  S6["Build id sets and normalise when"]
  S7["Take the action gate then the module gate"]
  S8{"Each gate names a declared flag?"}
  S9["Set the stage from the flag purpose"]
  E1(["E1: core.internal"])
  E2(["E2: core.validation"])
  E3(["E3: core.validation"])
  E4(["E4: ok"])
  E5(["E5: core.internal"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S7
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> E4
  S7 --> S8
  S8 -->|"no"| E5
  S8 -->|"yes"| S9
  S9 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E6 ok
  class E1,E2,E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The targeting schema answers with a promise instead of a result. | No HTTP answer: the function throws an `internal` error, "The targeting schema answered asynchronously." | none |
| E2 | `core.validation` | The stored targeting breaks the targeting schema. | No HTTP answer: the function throws a `validation` error that names the flag key and lists every issue. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "a row that fails its check is left out and logged" |
| E3 | `core.validation` | The row has no backend and a rule lists `principals`. | No HTTP answer: the function throws a `validation` error that names `rules[<index>].principals`. | [targeting-cache-failures.test.ts](../../packages/core/src/flags/targeting-cache-failures.test.ts): "a deployment-wide row that lists principals is an error of its key; a backend row may list them" |
| E4 | `ok` | The row passes every check. | No HTTP answer: the compiled row, with tenants and principals as sets and each `when` as a condition. | [evaluate-targeting.test.ts](../../packages/core/src/flags/evaluate-targeting.test.ts): "the first matching rule wins and reports its id" |
| E5 | `core.internal` | A gate of the action names a flag that its module does not declare. | No HTTP answer: the function throws an `internal` error: the gate "names ... which is not a flag". | [compile-gate.test.ts](../../packages/core/src/flags/compile-gate.test.ts): "a gate that names no flag is an internal error" |
| E6 | `ok` | Every gate names a declared flag, or the action has no gate. | No HTTP answer: the list of gates, each with its deny rule id, flag key and stage. | [compile-gate.test.ts](../../packages/core/src/flags/compile-gate.test.ts): "an action gate is the deny rule <ref>.gate at authorize"; "a kill-switch gate is checked at admit" |

<!-- src: packages/core/src/flags/compile-flag-row.ts:10-19, packages/core/src/flags/compile-flag-row.ts:20-34, packages/core/src/flags/check-deployment-rules.ts:9-19, packages/core/src/flags/compile-gate.ts:12-26, packages/core/src/flags/targeting-cache.test.ts:214, packages/core/src/flags/targeting-cache-failures.test.ts:86, packages/core/src/flags/evaluate-targeting.test.ts:53, packages/core/src/flags/compile-gate.test.ts:26, packages/core/src/flags/compile-gate.test.ts:33, packages/core/src/flags/compile-gate.test.ts:53 -->

## Steps

- **S1** A stored row compiles for the targeting cache. A gate compiles for an action that declares `gate`, or whose module does.
- **S2** The schema `flagTargetingSchema` runs synchronously. A promise from it is refused.
- **S3** The schema checks the shape of the document: `enabled`, at most 100 rules, unique rule ids, split weights that sum to 10000, and more.
- **S4** A row with `backendId` empty holds the deployment-wide targeting. The same check runs when a deployment-wide row is written.
- **S5** A principal id belongs to one backend's identity source, so a deployment-wide rule cannot list principals. Write a row for the backend.
- **S6** The compiled row keeps `id`, `key`, `backendId`, `version`, `enabled`, `fallthrough` and the rules. Lists of tenants and principals become sets; an absent criterion becomes `null`.
- **S7** The gates are read from the action's own `gate` first, then its module's. The module is the one that contributed the action, else the one that declares it.
- **S8** The gate name joins the module id as `<module>.<name>` and is looked up among the declared flags.
- **S9** A gate on a flag whose purpose is `kill-switch` has the stage `admit`; any other gate has the stage `authorize`. The rule id is `<action>.gate` or `<module>.gate`.

<!-- src: packages/core/src/flags/compile-flag-row.ts:9-35, packages/core/src/flags/compile-gate.ts:12-26, packages/core/src/flags/check-deployment-rules.ts:1-19, packages/core/src/flags/flag-targeting-schema.ts:265-285, packages/core/src/runtime/create-control-path.ts:117 -->

## Settings and limits

- At most 100 rules in one targeting row.
- At most 1000 tenant ids and 1000 principal ids in one rule.
- A `when` condition is at most 65536 characters; a whole targeting document at most 1048576 characters.

<!-- src: packages/core/src/flags/flag-targeting-schema.ts:163-171, packages/core/src/flags/flag-targeting-schema.ts:209-211, packages/core/src/flags/flag-targeting-schema.ts:272-273, packages/core/src/flags/flag-targeting-schema.ts:281-283 -->

## Where to go next

- [Resolve flag targeting](resolve-flag-targeting.md): the cache that holds the compiled rows.
- [Refuse at a closed gate](refuse-at-a-closed-gate.md): what a compiled gate does when its flag is not `true`.
- [Build a flag snapshot](build-a-flag-snapshot.md): the flags one call sees.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
