# Resolve the credentials of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

The session finds who is calling: the local operator socket and the operator token are judged here, every other credential on the next page.

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:52-82, packages/core/src/principals/operator-token-resolver.ts:24-36 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Start the session of a call](start-the-session-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A call's open resolves its principal"])
  S1{"Local operator socket?"}
  S2{"Operator token presented?"}
  S3{"Operator host with a token check?"}
  S4{"Operator token accepted?"}
  S5[["Resolve the principal of an app call"]]
  E1(["E1: core.unauthenticated 401"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"yes"| E3
  S1 -->|"no"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S5
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  S5 --> E3
  click S5 href "resolve-the-principal-of-an-app-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
  class S5 link
```

Links in the diagram: [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unauthenticated` | An operator token is presented on a host that is not an operator host, or no token check is set. | 401 with the message "The credentials were not accepted." | [operator-host-and-hooks.test.ts](../../packages/testing/test/kernel/operator-host-and-hooks.test.ts): "answers unauthenticated at once, before the resolvers of the app" |
| E2 | `core.unauthenticated` | At an operator host the token is unknown, malformed, expired or revoked. | 401 with the message "The operator token was not accepted." | `packages/core/src/principals/operator-token-resolver.ts:27, packages/core/src/principals/operator-token-resolver.ts:32` |
| E3 | `continues` | A principal is set, or the request carries no operator token. | No answer is sent; the call goes on to [Check expiry and tenant entry](check-expiry-and-tenant-entry.md), or first to the principal of an app call. | `packages/core/src/invoker/stages/resolve-principal.ts:52-83` |

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:80-82, packages/core/src/invoker/stages/credentials-refused.ts:9-11, packages/core/src/principals/operator-token-resolver.ts:27-36, packages/core/src/invoker/stages/resolve-principal.ts:68-78, packages/testing/test/kernel/operator-host-and-hooks.test.ts:11, packages/core/src/invoker/open-session.test.ts:54, packages/core/src/invoker/stages/resolve-principal.ts:52-83 -->

## Steps

- **S1** A local operator socket gets an authenticated operator principal. Before this check, a redeemed credential is revalidated by its reference and a job's principal is resolved again.
- **S2** An operator token is checked before the app's principal resolvers run.
- **S3** An operator token on an operator host is answered by the operator token check. Elsewhere, or without a check, it is refused before the app's resolvers see it.
- **S4** The check finds the token's row by its public id and compares the secret in constant time. One answer covers an unknown, malformed, expired or revoked token.
- **S5** A request with no operator token goes on to the app's principal resolvers, on the linked page.

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:52-83, packages/core/src/principals/operator-token-resolver.ts:17-36, packages/core/src/invoker/edge/at-operator-host.ts:22-28 -->

## Settings and limits

- `operatorTokens`: invoker option, a function from the presented token to the operator principal, no default; without it no token is recognised.
- `operatorHosts`: invoker option, `readonly string[]`, no default; without it no host is an operator host. The runtime passes the deployment's `operator.hosts`, which defaults to `[]`.

<!-- src: packages/core/src/invoker/edge/at-operator-host.ts:22-28, packages/core/src/invoker/invoker-options.ts:56, packages/core/src/invoker/invoker-options.ts:58, packages/core/src/runtime/invoker-options-of.ts:65, packages/core/src/runtime/deployment-definition.ts:52 -->

## Where to go next

- [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md): the app's resolvers, enrichers and tickets.
- [Resolve an operator token](resolve-an-operator-token.md): the check of a token at an operator host.
- [Check expiry and tenant entry](check-expiry-and-tenant-entry.md): the expiry of the principal, then the operator's tenant entry.
- [Life of an action call](life-of-an-action-call.md): the call this part belongs to.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
