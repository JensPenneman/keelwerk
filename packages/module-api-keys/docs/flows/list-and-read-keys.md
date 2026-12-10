# List and read keys

<!-- page: template=flow-page/1 head=a1eff492 -->

A person lists or reads their own keys with `api-keys.key.query` or `api-keys.key.get`; another person's keys do not appear.

<!-- src: packages/module-api-keys/src/policies/key/own.ts:5-11, packages/core/src/generated-actions/generated-query.ts:21-58, packages/core/src/generated-actions/generated-get.ts:23-87 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls api-keys.key.query or api-keys.key.get"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Does a rule allow the read?"}
  S4{"Query or get?"}
  S5[["Read a page with a generated query"]]
  S6[["Read rows by id with a generated get"]]
  S7{"Does the selection hold a key?"}
  S8{"Is the id in the selection?"}
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"query"| S5
  S4 -->|"get"| S6
  S5 --> S7
  S6 --> S8
  S7 -->|"yes"| E3
  S7 -->|"no"| E4
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S5 href "../../../../docs/concepts/read-a-page-with-a-generated-query.md"
  click S6 href "../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3,E4,E5,E6 ok
  class E2 err
  class S1,S5,S6 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Read a page with a generated query](../../../../docs/concepts/read-a-page-with-a-generated-query.md), [Read rows by id with a generated get](../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md).

## Endings

| End | Result           | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                              |
| --- | ---------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                   |
| E2  | `core.forbidden` | An operator or a service calls; no rule allows `read` for it.              | 403 with the rule list and reason.                                                                                                | none                                                                                                                                                                                                                                                                   |
| E3  | `ok`             | The caller's selection holds a key, for a person or a key of that person.  | 200 with `items` of the caller's own keys, without `verifier`; `pageInfo` and `queryState`.                                       | [alone.test.ts](../../test/alone.test.ts): "list is the generated query: own keys only, no verifier member"; [with-auth.test.ts](../../test/with-auth.test.ts): "a person signed in with a password creates, lists only their own and revokes keys over the HTTP host" |
| E4  | `ok`             | The caller's selection is empty: no keys, or only other people's keys.     | 200 with `items` equal to `[]`.                                                                                                   | [alone.test.ts](../../test/alone.test.ts): "another person cannot see or revoke a key"; [with-auth.test.ts](../../test/with-auth.test.ts): "with a deny bound to REST the owner lists, gets and revokes their keys over invoke"                                        |
| E5  | `ok`             | A requested id is in the caller's selection.                               | 200 with `list` holding the row, `notFound` empty, and `state`.                                                                   | [with-auth.test.ts](../../test/with-auth.test.ts): "with a deny bound to REST the owner lists, gets and revokes their keys over invoke"                                                                                                                                |
| E6  | `ok`             | The id is outside the caller's selection: another person's key or no row.  | 200 with `list` equal to `[]` and the id in `notFound`; no 404.                                                                   | [with-auth.test.ts](../../test/with-auth.test.ts): "with a deny bound to REST the owner lists, gets and revokes their keys over invoke"                                                                                                                                |

<!-- src: packages/module-api-keys/src/policies/key/own.ts:5-11, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/core/src/invoker/stages/authorize.ts:40-44, packages/core/src/authorization/forbidden-error.ts:13-21, packages/core/src/generated-actions/generated-query.ts:50-58, packages/core/src/generated-actions/read-session.ts:44-60, packages/core/src/generated-actions/generated-get.ts:70-86, packages/module-api-keys/test/alone.test.ts:216, packages/module-api-keys/test/alone.test.ts:237, packages/module-api-keys/test/with-auth.test.ts:108, packages/module-api-keys/test/with-auth.test.ts:127-142 -->

## Steps

- **S1** The common steps of an action call run first, as for every action call.
- **S2** A refusal in the common steps is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The rule `own` allows `read` for a principal of kind `user` whose `subject` is the row's `subject`. A key reads as its owner. Operators and services get no read.
- **S4** `query` reads a page of the selection; `get` reads the ids it is given.
- **S5** The argument checks of the generated query run after the rules, at execute; their refusals are listed on the linked page.
- **S6** The argument checks of the generated get run after the rules too, at execute; their refusals are listed on the linked page.
- **S7** The selection holds the rows whose `subject` is the caller's subject. Revoked and expired keys stay in it. The `verifier` is never returned.
- **S8** The `get` reads each requested id once. An id outside the selection, or not a UUID, is not read and comes back in `notFound`.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/module-api-keys/src/lib/key-principal.ts:23-36, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/core/src/invoker/stages/authorize.ts:29-44, packages/core/src/generated-actions/generated-query.ts:26-35, packages/core/src/generated-actions/generated-get.ts:25-36, packages/module-api-keys/src/policies/key/already-revoked.ts:9-13, packages/core/src/repositories/caller-view.ts:40-59, packages/core/src/generated-actions/read-session.ts:52, packages/core/src/generated-actions/is-row-id.ts:1-6, packages/core/src/generated-actions/generated-get.ts:70-74 -->

## Settings and limits

- At most `500` rows per page (`first` or `last`) and `500` ids per `get`; the page maximum of an entity without its own page.
- A `query` with no `first` takes `50` rows: the default size of an entity without its own page.

<!-- src: packages/core/src/registry/entity-page.ts:19-22, packages/core/src/generated-actions/generated-query.ts:45, packages/core/src/generated-actions/generated-get.ts:31-35 -->

## Where to go next

- [Read a page with a generated query](../../../../docs/concepts/read-a-page-with-a-generated-query.md): the argument checks of `query`.
- [Read rows by id with a generated get](../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md): the argument checks of `get`.
- [Create a key](create-a-key.md): how the keys this flow lists are issued.
- [Revoke a key](revoke-a-key.md): how the owner or an operator ends a key.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
