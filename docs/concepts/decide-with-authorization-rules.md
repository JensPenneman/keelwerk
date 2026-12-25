# Decide with authorization rules

<!-- page: template=flow-page/1 head=a1eff492 -->

One call meets the normalised rules: the gate admits or refuses it, and for an entity action a plan with masks decides which rows and fields the caller sees.

<!-- src: packages/core/src/authorization/evaluate-gate.ts:42-119, packages/core/src/authorization/compile-plan.ts:40-101, packages/core/src/authorization/mask-row.ts:11-29 -->

Reached from: [Normalize and override authorization rules](normalize-and-override-authorization-rules.md), [Check input and rights of a call](check-input-and-rights-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A call reaches the rules"])
  S1{"Kind and scope admitted?"}
  S2["Select the rules that cover the call"]
  S3{"A when callback throws?"}
  S4{"Callbacks return conditions or booleans?"}
  S5{"A deny covers every row?"}
  S6{"Public action, or an allow holds?"}
  S7{"Anonymous caller, action not public?"}
  S8["Compile the plan, negate the denies"]
  S9{"Conditions fit the entity?"}
  S10["Mask the maskable fields of each row"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: core.internal 500"])
  E6(["E6: core.personal_operator 422"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| S7
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| E1
  S3 -->|"no"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"yes"| S7
  S5 -->|"no"| S6
  S6 -->|"no"| S7
  S6 -->|"yes"| S8
  S7 -->|"yes"| E3
  S7 -->|"no"| E4
  S8 --> S9
  S9 -->|"unknown field or decimal value"| E5
  S9 -->|"personal operator"| E6
  S9 -->|"yes"| S10
  S10 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A `when` callback of a covering rule throws. | 500 with the message `Rule "<id>" failed while it evaluated its when.`; at an item of `set`, the answer lists the item under `failed` with `core.internal` and the other items go on | [rule-when-throws.test.ts](../../packages/testing/test/kernel/rule-when-throws.test.ts): "at the gate it ends a single call, and at an item of set it fails that item alone" |
| E2 | `core.internal` | A `where` or `check` callback returns neither a condition nor a boolean, or throws. | 500 with a message: a callback that returns neither a condition nor a boolean gives a message naming the rule and the member, such as `must return a condition or a boolean.`; a callback that throws gives `Rule "<id>" failed while it built its condition.`, which names the rule only. | none |
| E3 | `core.unauthenticated` | The caller is anonymous and the action is not public, and the gate refuses. | 401 with the message "Sign in to do this." | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "authorize comes before execute: anonymous is unauthenticated, a user without a rule forbidden" |
| E4 | `core.forbidden` | The gate refuses any other caller: a refused kind or scope, a deny, or no allow. | 403 with the deny rule's reason, else a default message, and the rule ids. | [evaluate-gate.test.ts](../../packages/core/src/authorization/evaluate-gate.test.ts): "default deny names the allow rules that would have had to hold"; [evaluate-gate.test.ts](../../packages/core/src/authorization/evaluate-gate.test.ts): "a deny that covers every row ends the gate with its reason; a conditional one does not" |
| E5 | `core.internal` | A rule's condition names a field or relation the entity does not offer to rules, or compares a decimal field of its own entity with a value that is no plain decimal. | 500 with the problem `unknownConditionFields` and the field names, or with a message that names the rule and the decimal field. | [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "a name the entity does not have is unknownConditionFields"; [check-rule-condition.test.ts](../../packages/core/src/authorization/check-rule-condition.test.ts): "%j is refused in every position of the condition" |
| E6 | `core.personal_operator` | A rule compares a personal field in a way its declared capabilities cannot answer exactly. | 422 with an issue on the field: the operator and why it is refused. | [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "%s on the personal field %s: %s" |
| E7 | `continues` | The plan is built and the rows are masked. | No answer is sent; the read or write goes on with the plan, and each row leaves without the masked fields and with `$masked`. | [masks.test.ts](../../packages/core/src/authorization/masks.test.ts): "an allow with a list reveals only those, and $masked names the rest" |

<!-- src: packages/core/src/authorization/select-rules.ts:22-33, packages/core/src/authorization/rule-conditions.ts:9-29, packages/core/src/authorization/rule-conditions.ts:52-59, packages/core/src/invoker/stages/authorize.ts:40-44, packages/core/src/authorization/forbidden-error.ts:17-26, packages/core/src/authorization/evaluate-gate.ts:99-118, packages/core/src/invoker/create-invoker.test.ts:64, packages/core/src/authorization/evaluate-gate.test.ts:9, packages/core/src/authorization/evaluate-gate.test.ts:30, packages/core/src/authorization/check-rule-condition.ts:19-26, packages/core/src/authorization/check-rule-condition.ts:123-131, packages/core/src/authorization/check-rule-condition.ts:56-73, packages/core/src/authorization/check-rule-condition.test.ts:41, packages/core/src/authorization/overrides.test.ts:103, packages/core/src/authorization/overrides.test.ts:120, packages/core/src/authorization/mask-row.ts:11-29, packages/core/src/authorization/masks.test.ts:24, packages/testing/test/kernel/rule-when-throws.test.ts:63 -->

## Steps

- **S1** The action's `principal` list must admit the caller's kind. A deployment-scope action is for operators only. A principal resolved in another backend or tenant does not act here. Operators and the system principal skip the last two.
- **S2** A rule covers a call when it is enabled, its target (an entity, a module's own actions or a selector) and its action names match, and its principal kinds and transports include the caller's. A deny with a transport list applies when the transport is unknown. A `when` that is absent holds. Rules go in id order.
- **S3** Only a `when` that is exactly `true` selects its rule; a rule whose `when` is false is left out. A `when` receives the call's input wherever the call is judged: the gate, the target, the rows a read selects, returns and masks, and the rows the call writes. That holds for the generated `get`, `query`, `watch` and `changes` and for a custom query on its own entity, whether the store selects the rows or the process judges them. A plan made for another action has no input, such as the one for the rows the answer of a command carries or for another entity a handler reads: there a `when` receives `undefined`. At an item of `set` a rule's `when` receives the item's own input, as the single action it stands for receives its call's; the gate of the `set` call receives the whole batch. A rule over `set` covers the four operations it batches: its `when` reads the whole batch at that gate and each item's own input at the item and its row, so a `when` that reads the batch acts at that gate alone, and an allow whose `when` reads an item's input does not open that gate. Where no call input is known, as in a caller's reads of another entity inside a handler, it receives `undefined`; defining the app refuses a `when` over a selector or an entity's actions that throws without an input (`whenFailsWithoutInput`). `ability.can(action, input)` gives its input to the gate; its plan, as `ability.plan`, has none. A `when` that reads the input is a switch the caller holds, so rows are bounded with `where`, `check` and field lists.
- **S4** For an entity action, `where` and `check` run per caller. `true` is every row, `false` no row, an object a condition; a missing `where` is every row. A create's new row passes an allow when its `where` and its `check` both match it; a rule whose `where` and `check` cannot both hold admits no create although the gate opens. On a change, a rule without `check` does not test the row after, so a rule repeats its `where` in its `check` where a row must stay inside its scope.
- **S5** A deny with fields denies no row. One without stops a create when its `check`, else its `where`, covers every row; a deny whose `where` matches no row for this caller, such as a caller test that is false, does not apply to a create. It stops other calls when its `where` covers every row and it has no `check`.
- **S6** A public action needs no allow. Otherwise a read needs an allow whose `where` is not `never`, and a change or a create one whose `where` and `check` are not `never`; a module-level action needs an allow whose `when` holds. A refusal lists the allows that would have had to hold.
- **S7** An anonymous caller of a non-public action gets `core.unauthenticated`, so a client knows to sign in. Every other refusal is `core.forbidden`.
- **S8** The plan's `where` is some allow's `where` and not any deny's `where`. For a create, each rule's clause is its test of the new row: an allow's `where` and `check`, a deny's `check`, else its `where`. `negate` turns always into never and never into always, and drops a double `not`. With no allow the plan is `never`.
- **S9** Every condition is checked against the entity before it joins the plan: unknown or hidden fields, and comparisons that a personal field cannot answer exactly. A rule compares a decimal field with plain decimals only: digits with an optional sign and one optional point, such as `10`, `+10.50` or `.5`. The value is known when `where` or `check` returns it, so any other value ends the call there, before a row is judged. The value of a related entity's field inside a relation condition is read by the store.
- **S10** A condition compares by the kind of its field, as the database compares it: a decimal by its value, an instant at the millisecond, an id or a reference in any letter case, a personal text by its normaliser. A maskable field is shown when an allow that selected the row lists it or lists no fields, and no matching deny lists it. Omitted names come back in `$masked`.

<!-- src: packages/core/src/authorization/evaluate-gate.ts:48-68, packages/core/src/authorization/scope-refusal.ts:13-25, packages/core/src/authorization/select-rules.ts:11-39, packages/core/src/authorization/rule-applies.ts:12-25, packages/core/src/authorization/rule-covers.ts:9-20, packages/core/src/authorization/rule-conditions.ts:45-62, packages/core/src/authorization/evaluate-gate.ts:69-98, packages/core/src/authorization/evaluate-gate.ts:99-118, packages/core/src/invoker/stages/authorize.ts:41-44, packages/core/src/authorization/compile-plan.ts:72-78, packages/core/src/authorization/negate.ts:8-13, packages/core/src/authorization/check-rule-condition.ts:56-73, packages/core/src/authorization/check-rule-condition.ts:83-132, packages/core/src/authorization/mask-row.ts:11-29, packages/core/src/authorization/compile-plan.ts:18-30, packages/core/src/registry/check-when-without-input.ts:15-36, packages/core/src/generated-actions/read-session.ts:29-36, packages/core/src/repositories/caller-view.ts:42-51, packages/core/src/invoker/stages/shape.ts:102-109, packages/core/src/authorization/field-comparison.ts:14-33 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/authorization/evaluate-gate.ts:42-119 -->

## Where to go next

- [Normalize and override authorization rules](normalize-and-override-authorization-rules.md): how the rule list is built.
- [Check input and rights of a call](check-input-and-rights-of-a-call.md): where the invoker asks the rules.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
