# Register a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller registers a profile with a display name and an e-mail address; when it succeeds the answer holds the new `profileId`.

<!-- src: packages/module-accounts/src/actions/register.ts:6-14, packages/module-accounts/src/actions/register.ts:22-32 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes accounts.register"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Self-registration on or caller an operator?"}
  S5{"Address already held?"}
  S6["Create the profile"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: accounts.email_taken 409"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                              | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                    |
| --- | ---------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.        | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                         |
| E2  | `core.validation`      | `displayName` is longer than 120 characters, or `email` is not an e-mail address. | 422 with one issue per field.                                                                                                     | none                                                                                                                                                                                                                                         |
| E3  | `core.forbidden`       | `allowSelfRegistration` is off and the caller is not an operator.                 | 403: "Self-registration is disabled."                                                                                             | [register.test.ts](../../src/actions/register.test.ts): "self-registration off is forbidden before any load"; [alone.test.ts](../../test/alone.test.ts): "register is forbidden for everyone but an operator while self-registration is off" |
| E4  | `accounts.email_taken` | A profile already holds the address, in any letter case.                          | 409: "This e-mail address is already in use." with the `email`.                                                                   | [alone.test.ts](../../test/alone.test.ts): "a taken address is accounts.email_taken, whatever its case"; [alone.test.ts](../../test/alone.test.ts): "two concurrent registrations of one address: one succeeds, one is email_taken"          |
| E5  | `ok`                   | Every check passes.                                                               | 200 with `profileId`.                                                                                                             | [register.test.ts](../../src/actions/register.test.ts): "a free address creates the profile and answers its id"; [alone.test.ts](../../test/alone.test.ts): "register is public while self-registration is on"                               |

<!-- src: packages/core/src/invoker/stages/validate.ts:31-36, packages/module-accounts/src/actions/register.ts:7-21, packages/module-accounts/src/errors/email-taken.ts:3-7, packages/module-accounts/src/actions/register.ts:22-32, packages/module-accounts/src/actions/register.test.ts:15, packages/module-accounts/src/actions/register.test.ts:20, packages/module-accounts/src/actions/register.test.ts:30, packages/module-accounts/test/alone.test.ts:50, packages/module-accounts/test/alone.test.ts:66, packages/module-accounts/test/alone.test.ts:78, packages/module-accounts/test/alone.test.ts:91 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps pass or end in a shared ending.
- **S3** The input holds `displayName` (up to 120 characters) and `email` (an e-mail address).
- **S4** The rules `accounts.register.open` and `accounts.register.operator` let every caller in. The command then refuses a caller who is not an operator while `allowSelfRegistration` is off, before it reads any row.
- **S5** The command asks whether a profile holds the address. Two registrations of one address at once give one success and one `accounts.email_taken`.
- **S6** The command allocates a profile id and writes the profile with the given name and address.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-accounts/src/actions/register.ts:7-14, packages/module-accounts/src/policies/register/open.ts:5, packages/module-accounts/src/policies/register/operator.ts:6-9, packages/module-accounts/src/actions/register.ts:15-32, packages/module-accounts/test/alone.test.ts:91 -->

## Settings and limits

- `allowSelfRegistration`: setting, boolean, default `false`; whether any caller may register.
- At most 120 characters in `displayName`.

<!-- src: packages/module-accounts/src/config.ts:3, packages/module-accounts/src/actions/register.ts:8 -->

## Where to go next

- [Change a profile](change-a-profile.md): an operator changes the new profile.
- [Deactivate a profile](deactivate-a-profile.md): an operator ends the profile.
- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
