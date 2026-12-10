# Resolve the principal of an app call

<!-- page: template=flow-page/1 head=a1eff492 -->

The app's principal resolvers and enrichers turn a bearer token, a cookie or a stream ticket into a principal, or refuse the credential.

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:83-152, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:34-62, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:14-33 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The request carries no operator token"])
  S1{"Scope has a target?"}
  S2{"Ticket presented?"}
  S3[["Present a key"]]
  S4{"Stale bearer session token?"}
  S5{"An enricher refuses the principal?"}
  S6{"Ticket presented?"}
  S7{"Ticket redeemed?"}
  S8{"Bearer accepted by no resolver?"}
  S9{"Spend-only ticket?"}
  S10{"Principal of the ticket resolves?"}
  E1(["E1: core.ticket_invalid 401"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.ticket_invalid 401"])
  E5(["E5: core.unauthenticated 401"])
  E6(["E6: core.ticket_invalid 401"])
  E7(["E7: core.ticket_invalid 401"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"yes"| S3
  S1 -->|"no"| S2
  S2 -->|"yes"| E1
  S2 -->|"no"| E8
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 -->|"no"| E4
  S7 -->|"yes"| S9
  S8 -->|"yes"| E5
  S8 -->|"no"| E8
  S9 -->|"yes"| E6
  S9 -->|"no"| S10
  S10 -->|"no"| E7
  S10 -->|"yes"| E8
  click S3 href "../../packages/module-api-keys/docs/flows/present-a-key.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S3 link
```

Links in the diagram: [Present a key](../../packages/module-api-keys/docs/flows/present-a-key.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.ticket_invalid` | A ticket is presented and the scope has no target. | 401 with the message "The stream ticket is not valid." | `packages/core/src/invoker/stages/resolve-principal.ts:86` |
| E2 | `core.unauthenticated` | A stale bearer session token: unknown, failed verification, or not live. | 401 with the message "The session token was not accepted." | `packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:50` |
| E3 | `core.unauthenticated` | An enricher refuses the principal, such as the Accounts enricher for a person whose profile is deactivated. | 401 with the message "The credentials were not accepted." | `packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:29` |
| E4 | `core.ticket_invalid` | A ticket is presented and no resolver redeems it. | 401 with the message "The stream ticket is not valid." | [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "a broken ticket is core.ticket_invalid, not anonymous" |
| E5 | `core.unauthenticated` | A bearer token is presented and no resolver accepts it. | 401 with the message "The credentials were not accepted." | [resolve-principal.ts](../../packages/core/src/invoker/stages/resolve-principal.ts):125-127 |
| E6 | `core.ticket_invalid` | A spend-only ticket is presented; it is spent first. | 401 with the message "The stream ticket is not valid." | [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "is spent and never opens a session, whatever it is bound to" |
| E7 | `core.ticket_invalid` | A redeemed ticket's principal does not resolve again. | 401 with the message "The stream ticket is not valid." | [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "a fromRef that throws %s answers like a spent ticket"; [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "a fromRef that answers nothing answers like a spent ticket" |
| E8 | `continues` | A principal is set, or the call is anonymous. | No answer is sent; the call goes on to [Check expiry and tenant entry](check-expiry-and-tenant-entry.md). | [open-session.test.ts](../../packages/core/src/invoker/open-session.test.ts): "an unknown cookie session is anonymous and the session carries the cookie to clear" |

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:84-93, packages/core/src/invoker/stages/resolve-principal.ts:122-127, packages/core/src/invoker/stages/resolve-principal.ts:131, packages/core/src/invoker/stages/resolve-principal.ts:142, packages/core/src/invoker/stages/credentials-refused.ts:9-11, packages/core/src/invoker/edge/keeps-ticket-error.ts:8, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:48-51, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:20-29, packages/core/src/invoker/stages/resolve-principal.ts:115-117, packages/core/src/invoker/open-session-redeem.test.ts:71, packages/core/src/invoker/open-session-redeem.test.ts:77, packages/core/src/invoker/open-session-redeem.test.ts:92, packages/core/src/invoker/open-session-redeem.test.ts:117, packages/core/src/invoker/open-session.test.ts:54 -->

## Steps

- **S1** A scope with no target skips the principal resolvers. That happens only for a deployment scope with no control store.
- **S2** A ticket on a scope with no target is refused with `core.ticket_invalid`. Any other request gets the anonymous placeholder principal.
- **S3** The principal resolvers run in one read-only unit. The API keys module's resolver, on the linked page, judges a presented key.
- **S4** The Auth module's session resolver refuses a stale bearer session token. A resolver that takes no credential answers `passed on`.
- **S5** The enrichers run on the resolved principal; a redeemed ticket skips them here, and they run on its principal in S10.
- **S6** A ticket request carries no cookie or bearer token, so the ticket is its only credential.
- **S7** A ticket that no resolver redeems is refused with `core.ticket_invalid`.
- **S8** A bearer token that no resolver accepts is refused with `core.unauthenticated`. A request without a bearer token continues.
- **S9** A redeemed ticket is spent first. A spend-only ticket is then refused with `core.ticket_invalid`.
- **S10** The principal of a redeemed ticket is resolved and enriched again; if that fails, the ticket is refused. An internal or unavailable error keeps its own kind.

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:83-152, packages/core/src/invoker/stages/resolve-scope.ts:38, packages/core/src/invoker/stages/resolve-scope.ts:68, packages/transport-http/src/fill-carrier.ts:37-41, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:48-64, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:5-10, packages/core/src/worker/resolve-principal-ref.ts:176 -->

## Settings and limits

- `sessionIdleMinutes`: setting, integer at least `5`, default `720`; the idle period a session gets when this flow extends it, capped by its absolute expiry.
- At most one session extension every `5` minutes, per session; a fixed value.

<!-- src: packages/module-auth/src/config.ts:10, packages/module-auth/src/lib/extension-interval-minutes.ts:2, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:74, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:98, packages/module-auth/src/lib/idle-expiry.ts:1-9, packages/module-auth/src/actions/extend-session.ts:33 -->

## Where to go next

- [Present a key](../../packages/module-api-keys/docs/flows/present-a-key.md): the API keys module's resolver for a presented key.
- [Check expiry and tenant entry](check-expiry-and-tenant-entry.md): the expiry of the principal, then the operator's tenant entry.
- [Run the principal resolvers](run-the-principal-resolvers.md): the loop over the app's resolvers.
- [Run the principal enrichers](run-the-principal-enrichers.md): the roles and memberships added after it.
- [Spend a credential](spend-a-credential.md): the use of a redeemed ticket.
- [Open the resolver kit](open-the-resolver-kit.md): the read-only unit the resolvers run in.
- [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md): the operator socket and the operator token.
- [Life of an action call](life-of-an-action-call.md): the call this part belongs to.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
