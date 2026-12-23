# Verify ledger anchors

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer compares the event chain of every scope with the ledger anchors; a database rewound behind its newest anchor is found.

<!-- src: packages/cli/src/commands/db/verify.ts:1-62, packages/cli/src/db/scope-targets-of.ts:1-77 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open the deployment](open-the-deployment.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db verify"])
  S1[["Open the deployment"]]
  S2["Resolve scopes and read sinks"]
  S3{"Chains match each stream's newest anchor?"}
  E1(["E1: failed exit 1"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| E2
  click S1 href "open-the-deployment.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class S1 link
```

Links in the diagram: [Open the deployment](open-the-deployment.md).

## Endings

| End | Result   | When                                                                         | The caller receives                                                                         | Proved by                                                                                                                                                                                                                                                                                                                   |
| --- | -------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `failed` | A missing event, a changed hash or a head behind its newest anchor is found. | Exit 1; one note per finding with its kind and scope id.                                    | [db-verify.test.ts](../../test/db-verify.test.ts): "a deployment verifies against its anchors, and a control store rewound behind them is found"                                                                                                                                                                            |
| E2  | `ok`     | No finding.                                                                  | Exit 0 and "<n> anchors verified"; notes for unresolved scopes, and when no sink is listed. | [db-verify.test.ts](../../test/db-verify.test.ts): "a deployment verifies against its anchors, and a control store rewound behind them is found"; [db-verify.test.ts](../../test/db-verify.test.ts): "backend and tenant scopes resolve to the namespace of their app on their placement, and an unknown scope is left out" |

<!-- src: packages/cli/src/commands/db/verify.ts:1-62, packages/cli/src/db/scope-targets-of.ts:1-77, packages/cli/src/db/ledger-sinks-of.ts:1-16, packages/cli/test/db-verify.test.ts:1-135 -->

## Steps

- **S1** The deployment file is found and opened as for every deployment command.
- **S2** Ledger sinks are the infrastructure entries that append and read. Each scope id resolves to the deployment, a backend or a tenant; an unknown id is listed as unresolved.
- **S3** For each anchored stream, the event at its newest anchored position must exist with its hash and stream, and the scope head must reach its newest anchor.

<!-- src: packages/cli/src/commands/db/verify.ts:1-62, packages/cli/src/db/scope-targets-of.ts:1-77, packages/cli/src/db/ledger-sinks-of.ts:1-16 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/db/verify.ts:1-62, packages/cli/src/db/scope-targets-of.ts:1-77, packages/cli/src/db/ledger-sinks-of.ts:1-16 -->

## Where to go next

- [Open the deployment](open-the-deployment.md): every deployment command starts here.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
