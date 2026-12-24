# Check input and rights of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker checks a call's input against the action's schema, translates it to the head version and lets the rules judge the caller.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/stages/validate.ts:22-36, packages/core/src/invoker/stages/translate.ts:17-38, packages/core/src/invoker/stages/authorize.ts:29-44 -->

Reached from: [Flows](../flows/README.md), [Life of an action call](life-of-an-action-call.md), [Admit and check an action call](admit-and-check-an-action-call.md), [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Run the admission rules](run-the-admission-rules.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes an action"])
  S1{"Action touched by a version change?"}
  S2{"Input fits the session's version?"}
  S3{"Input fits the action's schema?"}
  S4["Translate input to the head version"]
  S5{"Translated input fits the head schema?"}
  S6{"Every gate of the action open?"}
  S7{"Rules allow the caller?"}
  S8{"Anonymous caller of a non-public action?"}
  S9[["Run and answer an action call"]]
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.version_change_failed 500"])
  E4(["E4: core.feature_disabled 403"])
  E5(["E5: core.unauthenticated 401"])
  E6(["E6: core.forbidden 403"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| E2
  S2 -->|"yes"| S4
  S3 -->|"no"| E1
  S3 -->|"yes"| S6
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| S8
  S7 -->|"yes"| S9
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  S9 --> E7
  click S9 href "run-and-answer-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S9 link
```

Links in the diagram: [Run and answer an action call](run-and-answer-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The input does not match the action's schema, and no version change touches the action. | 422 with the schema's `issues`. Message: `The input of "<ref>" does not match its schema.` | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "validate comes before authorize" |
| E2 | `core.validation` | Version change touches the action; the input does not fit the session's version. | 422 with `issues` naming the older field, such as `is not a field of this shape`. | [check-version-input.test.ts](../../packages/core/src/api-versions/check-version-input.test.ts): "names the older field in issues and refuses a member the version does not have"; [version-changes.test.ts](../../packages/testing/test/kernel/version-changes.test.ts): "a head name in a filter, a sort or a selection is refused at the older version" |
| E3 | `core.version_change_failed` | The translated input does not fit the head schema. | 500 with a message saying the input does not fit its schema after the version changes. | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "translate checks the translated input against the head schema" |
| E4 | `core.feature_disabled` | A closed gate of the action refuses the call. | 403 with the message `"<ref>" is not enabled.` | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "without the variable it answers forbidden core.feature_disabled with rule library.addFeaturedBook.gate"; [gated-invoke.test.ts](../../packages/testing/test/kernel/gated-invoke.test.ts): "(a) an external call of the gated action is refused with forbidden core.feature_disabled" |
| E5 | `core.unauthenticated` | The caller is anonymous, the action is not public and a rule denies the call. | 401 with the message `Sign in to do this.` | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "authorize comes before execute: anonymous is unauthenticated, a user without a rule forbidden" |
| E6 | `core.forbidden` | Rules refuse the caller: a deny, no allow, or a principal, scope or tenant mismatch. | 403 with the deny reason as the message, or `The caller is not allowed to do "<ref>".` | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "authorize comes before execute: anonymous is unauthenticated, a user without a rule forbidden"; [ability.test.ts](../../packages/core/src/authorization/ability.test.ts): "carries the deny reason and the rule ids; the public wire shows the reason only" |
| E7 | `continues` | Every check passes. | No answer is sent; the call goes on to [Run and answer an action call](run-and-answer-an-action-call.md). | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "an allowed call reaches execute, where a failure is redacted outside development" |

<!-- src: packages/core/src/invoker/stages/validate.ts:31-36, packages/core/src/api-versions/check-version-input.ts:81-86, packages/core/src/invoker/stages/translate.ts:33-38, packages/core/src/flags/closed-gate-refusal.ts:29-34, packages/core/src/invoker/stages/authorize.ts:41-44, packages/core/src/authorization/forbidden-error.ts:17-26, packages/core/src/http/status-of-error.ts:12-18, packages/core/src/invoker/create-invoker.test.ts:55, packages/core/src/invoker/create-invoker.test.ts:64, packages/core/src/invoker/create-invoker.test.ts:74, packages/core/src/api-versions/check-version-input.test.ts:18, packages/testing/test/kernel/version-changes.test.ts:126, packages/core/src/api-versions/translate.test.ts:245, packages/core/src/authorization/ability.test.ts:148, packages/testing/test/kernel/flags.test.ts:22, packages/testing/test/kernel/gated-invoke.test.ts:16 -->

## Steps

Input is checked before the rules, so an anonymous caller with bad input gets `422`, not the sign-in answer.

- **S1** Validate checks whether a version change the session's version lacks touches the action; that decides how the input is checked.
- **S2** The input is checked as the session's version sees it. A field the version lacks, or a head name in a selection, sort or filter, is refused.
- **S3** An untouched action's input is checked against its own schema, with defaults filled in. Without input fields, `undefined` counts as `{}`, and `null` is refused.
- **S4** The input is translated to the head version through the changes the session's version lacks; the translated value is checked next.
- **S5** The translated value is checked against the head schema, and the passing value is the input that the rules see.
- **S6** The closed gates of the action, read from the flag snapshot taken before admission, are checked first. A closed gate refuses before any rule is evaluated.
- **S7** The rules judge the caller in this order: the principal kinds the action admits, scope, the principal's own backend and tenant, deny rules, allow rules.
- **S8** A denied anonymous caller of a non-public action gets the sign-in answer. A public action is allowed with no rule, unless a deny covers every row.
- **S9** The prepare stage does nothing here. Every check has passed, and the call goes on to running the action.

<!-- src: packages/core/src/invoker/create-invoker.ts:107-128, packages/core/src/invoker/stages/validate.ts:9-36, packages/core/src/api-versions/check-version-input.ts:36-67, packages/core/src/invoker/stages/translate.ts:17-38, packages/core/src/invoker/stages/authorize.ts:29-44, packages/core/src/authorization/evaluate-gate.ts:48-68, packages/core/src/authorization/evaluate-gate.ts:104, packages/core/src/invoker/stages/prepare.ts:9 -->

## Settings and limits

- The flag of each gate: `true` opens the gate, any other value or no snapshot keeps it closed. The default is the one the module declares.
- Fixed limits: none in these checks; the schema of each action sets its own bounds.

<!-- src: packages/core/src/flags/gate-open.ts:5-7, packages/core/src/flags/closed-gate-refusal.ts:20-21, packages/core/src/flags/build-snapshot.ts:163-165, packages/core/src/invoker/create-invoker.ts:108-120, packages/core/src/invoker/stages/validate.ts:22-36 -->

## Where to go next

- [Run and answer an action call](run-and-answer-an-action-call.md): once every check passes.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
