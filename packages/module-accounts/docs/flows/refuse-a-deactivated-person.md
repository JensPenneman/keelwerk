# Refuse a deactivated person

<!-- page: template=flow-page/1 head=a1eff492 -->

When keelwerk resolves who is calling, the module refuses a person whose profile is deactivated, so their credentials stop working.

<!-- src: packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:5-33 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), [Deactivate a profile](deactivate-a-profile.md).

## Diagram

```mermaid
flowchart TD
  START(["A request carries a person's credentials"])
  S1[["Resolve the principal of an app call"]]
  S2{"Caller is a person within a tenant?"}
  S3{"Person is tied to a profile?"}
  S4{"That profile is deactivated?"}
  S5{"Call redeems a stream ticket?"}
  E1(["E1: continues"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.ticket_invalid 401"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| E2
  S5 -->|"yes"| E3
  click S1 href "../../../../docs/concepts/resolve-the-principal-of-an-app-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2,E3 err
  class S1 link
```

Links in the diagram: [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md).

## Endings

| End | Result                 | When                                                                               | The caller receives                                                                       | Proved by |
| --- | ---------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------- |
| E1  | `continues`            | The caller is not a person, has no tenant or no profile, or the profile is active. | No answer is sent; the call goes on with the principal unchanged.                         | none      |
| E2  | `core.unauthenticated` | The person's profile is deactivated.                                               | 401: "The credentials were not accepted." on a fresh request; the answer names no reason. | none      |
| E3  | `core.ticket_invalid`  | The person's profile is deactivated and the call redeems a stream ticket.          | 401.                                                                                      | none      |

<!-- src: packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:20-31, packages/core/src/invoker/open-session.ts:162-167 -->

## Steps

- **S1** keelwerk runs every principal enricher after it has resolved the principal, at a request, at the re-check of an open stream, at a redeemed ticket and in a job.
- **S2** Only a person is judged, and only within a tenant: the mark is judged within a tenant.
- **S3** The person's subject must name an `accounts.profile`.
- **S4** The enricher `accounts.deactivated` asks whether that profile has `deactivatedAt` set. It reads no personal field.
- **S5** A redeemed ticket is answered as `core.ticket_invalid`; any other opening answers `core.unauthenticated`.

<!-- src: packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:5-31, packages/core/src/invoker/edge/run-principal-enrichers.ts:34-60, packages/core/src/invoker/open-session.ts:162-167 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:14-33 -->

## Where to go next

- [Deactivate a profile](deactivate-a-profile.md): the command that marks the profile.
- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
