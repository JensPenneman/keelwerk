# Search profiles

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller searches profiles by the start of a name or, when allowed to read addresses, of an e-mail address; the answer is a page of profiles.

<!-- src: packages/module-accounts/src/actions/profile/search.ts:5-22 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes accounts.profile.search"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Text is 3 to 80 characters?"}
  S4{"A rule lets the caller read profiles?"}
  S5{"Caller may filter by address?"}
  S6["Read a page by name or address start"]
  S7["Read a page by name start"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 --> E4
  S7 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E4,E5 ok
  class E2,E3 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                         | The caller receives                                                                                                               | Proved by                                                                                                                          |
| --- | ----------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.   | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                               |
| E2  | `core.validation` | `text` is shorter than 3 or longer than 80 characters.                       | 422 with an issue on `text`.                                                                                                      | [alone.test.ts](../../test/alone.test.ts): "an operator searches by name prefix or address prefix, with three characters at least" |
| E3  | `core.forbidden`  | No rule lets the caller read profiles, such as a role named directory alone. | 403.                                                                                                                              | [alone.test.ts](../../test/alone.test.ts): "the role directory alone reads and searches no profile"                                |
| E4  | `ok`              | The caller may filter by address, such as an operator.                       | 200 with `items`: profiles whose name or address starts with the text.                                                            | [alone.test.ts](../../test/alone.test.ts): "an operator searches by name prefix or address prefix, with three characters at least" |
| E5  | `ok`              | The caller may not filter by address.                                        | 200 with `items`: profiles whose name starts with the text, without `email`; an address start finds none.                         | [alone.test.ts](../../test/alone.test.ts): "an app's added rule gives the directory: by name, never an address"                    |

<!-- src: packages/module-accounts/src/actions/profile/search.ts:6, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-accounts/src/actions/profile/search.ts:9-21, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/test/alone.test.ts:127, packages/module-accounts/test/alone.test.ts:144, packages/module-accounts/test/alone.test.ts:154 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps pass or end in a shared ending.
- **S3** The input holds `text`, 3 to 80 characters. A name matches from its start: a word inside a name finds nothing.
- **S4** An anonymous caller that no rule allows gets 401 "Sign in to do this." The rule `accounts.profile.operator` allows an operator. No shipped rule allows a role; an app adds its own rule to give a directory.
- **S5** A caller who cannot read `email` cannot filter by it either.
- **S6** The filter is `displayName` starts with the text, or `email` starts with the text. Results sort by `displayName` ascending.
- **S7** The filter is `displayName` starts with the text; results sort by `displayName` ascending. A page holds 25 rows by default and at most 100, and a tenant sees only its own profiles.

<!-- src: packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-accounts/src/actions/profile/search.ts:6-21, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/test/alone.test.ts:140-141, packages/module-accounts/test/alone.test.ts:204 -->

## Settings and limits

- At most 80 characters and at least 3 in `text`.
- A page holds 25 profiles by default and at most 100; results sort by `displayName` or `createdAt`.

<!-- src: packages/module-accounts/src/actions/profile/search.ts:6-8 -->

## Where to go next

- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
