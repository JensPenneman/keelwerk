# Run a control command

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime writes the control store through commands it runs below the call pipeline: the explicit creates of a backend or tenant, and its own kernel commands.

<!-- src: packages/core/src/control/control-store.ts:22-27, packages/core/src/control/run-control-create.ts:36-99, packages/core/src/control/run-control-command.ts:41-113 -->

Reached from: [Create a backend](create-a-backend.md), [Register placements and processes](register-placements-and-processes.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime runs a control command"])
  S1{"A create of a backend or tenant?"}
  S2{"The caller's command id is valid?"}
  S3{"The create action is in the registry?"}
  S4["Run the create as the control path"]
  S5["Build a core command around the decision"]
  S6[["Start a command"]]
  S7{"The write path accepts the command?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.internal 500"])
  E3(["E3: ok 200"])
  E4(["E4: passed through"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S5
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S6
  S5 --> S6
  S6 --> S7
  S7 -->|"yes"| E3
  S7 -->|"no"| E4
  click S6 href "start-a-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E3 ok
  class E1,E2 err
  class S6 link
```

Links in the diagram: [Start a command](start-a-command.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | A create arrives through the runtime's routing with a command id that is neither a UUID of version 4 or 7 nor a ULID. | 422: "A command id is a UUID of version 4 or 7, or a ULID." with an issue at `commandId`. | none |
| E2 | `core.internal` | The registry has no `core.backend.create` or `core.tenant.create`. | 500: "the control store has no core.backend.create", or the same for the tenant. | none |
| E3 | `ok` | The write path accepts the command. | A create answers `id` and `replayed`; a kernel command answers nothing. | [core-control-secrets.test.ts](../../packages/testing/test/kernel/core-control-secrets.test.ts): "the replay seals nothing again, the fingerprint is stable and keyed, and the event digest is too" |
| E4 | `passed through` | The write path throws. | The error of the write path, unchanged. A create with a command id first pins a deterministic refusal to that id. | [core-control-secrets.test.ts](../../packages/testing/test/kernel/core-control-secrets.test.ts): "core.backend.create is refused inside another command, and nothing is created" |

<!-- src: packages/core/src/runtime/route-control-commands.ts:34-53, packages/core/src/ids/check-caller-command-id.ts:12-30, packages/core/src/control/run-control-create.ts:42-52, packages/core/src/control/run-control-create.ts:84-98, packages/core/src/control/run-control-command.ts:50-113, packages/testing/test/kernel/core-control-secrets.test.ts:48, packages/testing/test/kernel/core-control-secrets.test.ts:181 -->

## Steps

- **S1** Only `core.backend.create` and `core.tenant.create` are control creates. Every other command of the routing goes to the ordinary runner, and some flag and quota commands are checked first.
- **S2** The runtime's routing checks a caller's command id before it runs a create. The runtime's own calls take no such check.
- **S3** The create action is looked up by its ref; one trace span, `keelwerk.control.backend.create` or `keelwerk.control.tenant.create`, wraps the run.
- **S4** The create runs in the deployment scope as the session's principal, marked as the control path. This mark lets the write path accept it; outside the path the create is refused as `core.forbidden`.
- **S5** A kernel command is named `core.<name>` and decides in the deployment scope. Its principal is the system principal, or the actor of the `provenance` given; its request id and causation id come from that provenance.
- **S6** The write path writes events with the hash chain, state rows and inline reactions. With a command id a receipt makes a repeat answer the first run.
- **S7** A recorded failure (a deterministic refusal) of a create with a command id is stored as a failed receipt; the error is thrown as it is.

<!-- src: packages/core/src/core-module/is-control-command.ts:2-11, packages/core/src/runtime/route-control-commands.ts:16-48, packages/core/src/control/run-control-create.ts:53-83, packages/core/src/control/run-control-create.ts:90-98, packages/core/src/write-path/refuse-generated-write.ts:17-24, packages/core/src/control/run-control-command.ts:17-26, packages/core/src/control/run-control-command.ts:41-106 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/control/run-control-command.ts:50-113 -->

## Where to go next

- [Start a command](start-a-command.md): the write path every control command takes.
- [Create a backend](create-a-backend.md): the create of a backend.
- [Create a tenant row](create-a-tenant-row.md): the create of a tenant.
- [Create a backend in the runtime](create-a-backend-in-the-runtime.md): the control path around a create.
- [Register placements and processes](register-placements-and-processes.md): kernel commands the runtime runs at start.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
