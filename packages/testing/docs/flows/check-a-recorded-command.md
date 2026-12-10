# Check a recorded command

<!-- page: template=flow-page/1 head=a1eff492 -->

A test re-decides a command that the runtime recorded, and checks that the re-decision gives the stored result.

<!-- src: packages/testing/src/replay/expect-reproduces.ts:25-57 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls expectReproduces"])
  S1{"Does the tenant exist?"}
  S2["Re-decide the recorded command"]
  E1(["E1: ok"])
  E2(["E2: passed through"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| E2
  S2 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2 err
```

## Endings

| End | Result           | When                                                                                                    | The caller receives                                                                                      | Proved by                                             |
| --- | ---------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| E1  | `ok`             | The re-decision finishes with no difference from the stored events, effects, decision record and flags. | The result of the re-decision, whose `differences` list is empty.                                        | `packages/testing/src/replay/expect-reproduces.ts:56` |
| E2  | `passed through` | The tenant named in the options is not one of the runtime's tenants.                                    | The `Error` of the tenant lookup: "The test runtime has no tenant" followed by the name and a full stop. | `packages/testing/src/replay/tenant-address.ts:24`    |

<!-- src: packages/testing/src/replay/expect-reproduces.ts:30, packages/testing/src/replay/expect-reproduces.ts:56-57, packages/testing/src/replay/tenant-address.ts:22-25, packages/testing/test/kernel/flags.test.ts:165, packages/testing/test/kernel/flags.test.ts:180 -->

## Steps

- **S1** The tenant is looked up by name, or the first tenant of the runtime is used when none is named; an unknown name throws.
- **S2** The command is re-decided with the registry rules, with the recorded input, the principal and the transport. A rule that is disabled is left out. A difference in events, effects, decision record or flags fails the test, and every difference is listed.

<!-- src: packages/testing/src/replay/expect-reproduces.ts:30-55, packages/testing/src/replay/expect-reproduces.ts:56, packages/testing/src/replay/tenant-address.ts:19-25 -->

## Settings and limits

- At most `1` computation at a time; the pool closes after the re-decision.

<!-- src: packages/testing/src/replay/expect-reproduces.ts:31, packages/testing/src/replay/expect-reproduces.ts:55 -->

## Where to go next

- [Find a tenant address](find-a-tenant-address.md): the lookup of the tenant in the first step.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
