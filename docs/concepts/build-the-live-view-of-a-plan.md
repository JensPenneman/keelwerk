# Build the live view of a plan

<!-- page: template=flow-page/1 head=a1eff492 -->

The kernel builds one subscriber's view of an entity: the plan compiled for the caller, the filter, the plan key and the token checks the hub needs.

<!-- src: packages/core/src/invoker/create-live-kernel.ts:57-290, packages/core/src/invoker/live-plan-key-of.ts:5-30 -->

Reached from: [Set up a subscribe](set-up-a-subscribe.md), [Keep a live connection](keep-a-live-connection.md).

## Diagram

```mermaid
flowchart TD
  START(["The hub asks for a view of an entity"])
  S1{"Entity is in the app?"}
  S2{"Scope is below deployment?"}
  S3{"Session has the app and scope of the stream?"}
  S4{"Filter holds no relation quantifier?"}
  S5{"Ids, from and other members well formed?"}
  S6{"Invocation entity is named by ids?"}
  S7[["Check a live filter"]]
  S8{"Filter accepted?"}
  S9["Compile the plan and make the plan key"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.unsupported 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.validation 422"])
  E7(["E7: passed through"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S9
  S9 --> E8
  click S7 href "check-a-live-filter.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6 err
  class S7 link
```

Links in the diagram: [Check a live filter](check-a-live-filter.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The entity is not an entity of the app. | 500: ""<entity>" is not an entity of this app." | none |
| E2 | `core.unsupported` | The scope of the subscription is the deployment. | 422: "The changes of a deployment-level scope cannot be followed." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "a deployment scope stays unsupported" |
| E3 | `core.internal` | The session is not registered with this invoker, or has another app or scope than the stream's. | 500: "The session is not one this subscription may use." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "view of a session of another tenant is internal" |
| E4 | `core.unsupported` | The filter holds a relation quantifier. | 422 with an issue on `filter`: "A live filter cannot follow a relation." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "a filter with a relation quantifier is unsupported" |
| E5 | `core.validation` | `ids` names more than the entity's page size, `from` is neither `now` nor `beginning`, or a member has the wrong type. | 422 with an issue on the member, such as `from`: "It must be "now" or "beginning"." | none |
| E6 | `core.validation` | The entity is an `invocation` entity, the view has no kernel authority, and no `ids` are named. | 422 with an issue on `ids`: ""<entity>" is followed by the ids of its rows: name them." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "an invocation entity is watched by ids only, never listed" |
| E7 | `passed through` | The filter guard refuses the filter. | The error of [Check a live filter](check-a-live-filter.md). | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "a filter on a hidden field is forbidden" |
| E8 | `ok` | Every check passes. | A view with the plan key, the selection and the checks of `inFilter`, `inIds`, `present`, `token` and `judge`. | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "equal plans give equal planKeys, another subject or kind of principal another" |

<!-- src: packages/core/src/invoker/create-live-kernel.ts:68-69, packages/core/src/invoker/create-live-kernel.ts:73-75, packages/core/src/invoker/create-live-kernel.ts:89-92, packages/core/src/invoker/parse-watch-input.ts:15-27, packages/core/src/invoker/create-live-kernel.ts:95-101, packages/core/src/invoker/create-live-kernel.ts:102, packages/core/src/invoker/create-live-kernel.ts:130-177, packages/core/src/invoker/create-live-kernel.test.ts:36, packages/core/src/invoker/create-live-kernel.test.ts:61, packages/core/src/invoker/create-live-kernel.test.ts:69, packages/core/src/invoker/create-live-kernel.test.ts:86, packages/core/src/invoker/create-live-kernel.test.ts:200, packages/core/src/invoker/create-live-kernel.test.ts:216 -->

## Steps

- **S1** The kernel is made for one entity in one session. The entity's `watch` action is the registered one, or the one keelwerk builds, as [Watch an action for a result](watch-an-action-for-a-result.md) shows.
- **S2** A deployment scope has no row id that a change feed names, so it cannot be followed.
- **S3** `sameSession` holds when both sessions have the same app and the same scope; see [Find the session and scope of a call](find-the-session-and-scope-of-a-call.md).
- **S4** A watch input holds `filter`, `ids`, `fields`, `includeArchived`, `from`, `after` and `partition`. A relation in the filter is refused.
- **S5** `from` defaults to `now`. `ids` holds at most the page size of the entity.
- **S6** A rule that grants `watch` on an `invocation` entity grants the follow of rows by id, as it grants `get`, never their enumeration. A kernel's own authority lifts this.
- **S7** The filter guard runs on every view that has a filter.
- **S8** A refusal of the guard is handed on unchanged.
- **S9** The plan key is a hash of the plan's kind, `where`, maskable fields, allow and deny clauses, and, for a kernel view, its members. Subscribers with the same key share one present and one disclosure pass.

<!-- src: packages/core/src/invoker/create-live-kernel.ts:57-125, packages/core/src/invoker/watch-action-of.ts:13-21, packages/core/src/invoker/same-session.ts:4-6, packages/core/src/invoker/parse-watch-input.ts:15-39, packages/core/src/invoker/create-live-kernel.ts:95-102, packages/core/src/invoker/live-plan-key-of.ts:5-30, packages/core/src/invoker/create-live-kernel-prepare.test.ts:64 -->

## Settings and limits

- At most the entity's page size `ids` in one watch input; the size is the entity's `page.maxSize`.

<!-- src: packages/core/src/invoker/parse-watch-input.ts:21-23 -->

## Where to go next

- [Check a live filter](check-a-live-filter.md): what a filter may name.
- [Check the resume token of a live view](check-the-resume-token-of-a-live-view.md): the form and scope of `after`.
- [Watch an action for a result](watch-an-action-for-a-result.md): the `watch` action the view decides under.
- [Keep a live connection](keep-a-live-connection.md): the hub that asks for the view.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
