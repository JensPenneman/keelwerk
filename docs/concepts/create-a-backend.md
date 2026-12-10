# Create a backend

<!-- page: template=flow-page/1 head=a1eff492 -->

`createBackend` adds a backend row to the control store, after it checks the configuration and the name and seals the secrets.

<!-- src: packages/core/src/control/create-backend.ts:178-240 -->

Reached from: [Run a control command](run-a-control-command.md), [@keelwerk/core](../../packages/core/README.md).

This flow is split into part pages. [Check the configuration of a backend](check-the-configuration-of-a-backend.md) and [Check the values of a configuration](check-the-values-of-a-configuration.md) hold the checks of the configuration. [Assemble the control store](assemble-the-control-store.md) shows what `createBackend` works on.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls createBackend"])
  S1{"Command id has a receipt?"}
  S2[["Check the configuration of a backend"]]
  S3{"Backend name already used?"}
  S4["Seal the secrets under the backend key"]
  S5[["Run a control command"]]
  S6{"The write path accepts the create?"}
  E1(["E1: core.conflict 409"])
  E2(["E2: ok 200"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"yes"| S5
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| E1
  S3 -->|"no"| S4
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| E2
  S6 -->|"no"| E3
  click S2 href "check-the-configuration-of-a-backend.md"
  click S5 href "run-a-control-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E2 ok
  class E1 err
  class S2,S5 link
```

Links in the diagram: [Check the configuration of a backend](check-the-configuration-of-a-backend.md), [Run a control command](run-a-control-command.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.conflict` | A backend with the same `name` exists. | 409: `A backend named "<name>" already exists.` The secrets are not sealed. | [secret-requests.test.ts](../../packages/testing/test/kernel/secret-requests.test.ts): "a duplicate backend name is refused as a conflict before its secrets are sealed"; [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a backend name is unique, a placement and an app must exist" |
| E2 | `ok` | The write path accepts the create, or the command id already has a receipt and it replays. | 200 with `id` and `replayed`; `replayed` is true when the receipt answered. | [core-control-secrets.test.ts](../../packages/testing/test/kernel/core-control-secrets.test.ts): "the replay seals nothing again, the fingerprint is stable and keyed, and the event digest is too" |
| E3 | `passed through` | The write path of the create throws. | The error of the write path, unchanged. | none |

<!-- src: packages/core/src/control/create-backend.ts:212-214, packages/core/src/control/create-backend.ts:192-204, packages/core/src/control/create-backend.ts:234-239, packages/testing/test/kernel/secret-requests.test.ts:192, packages/testing/test/kernel/runtime-boot.test.ts:94, packages/testing/test/kernel/core-control-secrets.test.ts:48 -->

## Steps

- **S1** A command id that already has a receipt (`options.replay`) skips every check and every sealing. The write path answers the recorded outcome and the create only replays.
- **S2** The configuration is checked as two parts: the modules it names, then each module's values. Without `config`, the backend stores none.
- **S3** The name is looked up among live `core.backend` rows, before any secret is sealed, because sealing creates the backend's scope key and that key stays after a refusal.
- **S4** The id of the row is minted first. Each `field.secret()` value is sealed under the backend key, bound to the backend id, the module id and the field.
- **S5** The create runs as `core.backend.create` with the sealed values. The receipt's fingerprint covers the client's input with every `config` value withheld (`maskConfigValues`), never the sealed values.
- **S6** The answer is the created row's `id`. Two first creates with one command id may each seal a key; the receipt lets one create win and the other key refers to no row.

<!-- src: packages/core/src/control/create-backend.ts:192-204, packages/core/src/control/create-backend.ts:205-211, packages/core/src/control/create-backend.ts:212-225, packages/core/src/control/create-backend.ts:226-239, packages/core/src/control/mask-config-values.ts:7-26 -->

## Settings and limits

- A backend name is unique among live backends.
- `checkQuotaValue`: option, function; required whenever `config.core.quotas` is given, even as an empty object (no quota checker and a given quotas value fails as core.internal).

<!-- src: packages/core/src/control/create-backend.ts:212-214, packages/core/src/control/create-backend.ts:41-43, packages/core/src/control/create-backend.ts:115-116 -->

## Where to go next

- [Check the configuration of a backend](check-the-configuration-of-a-backend.md): the modules a configuration names.
- [Check the values of a configuration](check-the-values-of-a-configuration.md): the values, quotas and secrets.
- [Assemble the control store](assemble-the-control-store.md): what the store holds.
- [Run a control command](run-a-control-command.md): the write path of the create.
- [Create a backend in the runtime](create-a-backend-in-the-runtime.md): the checks before and the hooks after the create.
- [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md): the same path for a tenant.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
