# Normalize and override authorization rules

<!-- page: template=flow-page/1 head=a1eff492 -->

An app's rules are collected, changed by the app's overrides, checked and turned into the normalised rule list that every decision reads.

<!-- src: packages/core/src/registry/build-rule-set.ts:109-195, packages/core/src/authorization/apply-policy-overrides.ts:15-65, packages/core/src/authorization/effective-rules.ts:13-26 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

This part ends at [Decide with authorization rules](decide-with-authorization-rules.md), where one call meets the list.

## Diagram

```mermaid
flowchart TD
  START(["An app declares its rules"])
  S1["Collect rules of modules and parts"]
  S2{"Every rule id is unique?"}
  S3["Apply disable, add and replace"]
  S4{"Disable and replace name known rules?"}
  S5{"Added rules are rules, new and clean?"}
  S6{"Every allow rule names a module?"}
  S7{"No rule id starts with core.ownModule?"}
  S8{"Every deny rule has a reason?"}
  S9{"Every rule names whom it admits, its when runs without input?"}
  S10["Normalize rules, add own-module rules"]
  S11[["Decide with authorization rules"]]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: core.internal"])
  E4(["E4: core.internal"])
  E5(["E5: core.internal"])
  E6(["E6: core.internal"])
  E7(["E7: core.internal"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"no"| E7
  S9 -->|"yes"| S10
  S10 --> S11
  S11 --> E8
  click S11 href "decide-with-authorization-rules.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S11 link
```

Links in the diagram: [Decide with authorization rules](decide-with-authorization-rules.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | Two rules of modules or parts share an id. | No HTTP answer: `defineApp` refuses the app with the problem `duplicateRuleId`. | none |
| E2 | `core.internal` | `policies.disable` names no rule, or `policies.replace` names a module with no rule. | No HTTP answer: `defineApp` refuses the app with `unknownDisabledRule` or `unknownReplacedModule`. | [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "a disable naming no rule is a compose error"; [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "replace swaps a module rule set wholesale" |
| E3 | `core.internal` | An added rule is no rule, reuses an id, or breaks a rule check. | No HTTP answer: `defineApp` refuses the app with `invalidAddedRules`, `duplicateRuleId`, `denyWithoutReason`, `unknownRuleActions` or `nonMaskableRuleField`. | [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "add appends app rules and checks them"; [overrides.test.ts](../../packages/core/src/authorization/overrides.test.ts): "unknownRuleActions names a custom action the target does not mount" |
| E4 | `core.internal` | An enabled allow rule has a selector as its target. | No HTTP answer: `defineApp` refuses the app with `selectorRuleAllows`; only a deny rule may use a selector. | [build-rule-set-selector.test.ts](../../packages/core/src/registry/build-rule-set-selector.test.ts): "an allow over a selector is refused at compose, whatever built it" |
| E5 | `core.internal` | A rule id starts with `core.ownModule.`, the prefix of the default rules. | No HTTP answer: `defineApp` refuses the app with the problem `reservedRuleIds`. A registry that holds such a rule still makes `effectiveRules` throw an `internal` error naming the rule and the prefix. | [cardinality.test.ts](../../packages/core/test/registry/cardinality.test.ts): "a rule whose id starts with core.ownModule. is refused at compose"; [own-module-rules.test.ts](../../packages/core/src/authorization/own-module-rules.test.ts): "effectiveRules appends the default rules and refuses a registry rule that uses their id" |
| E6 | `core.internal` | An enabled deny rule has no reason, or a blank one. | An `internal` error with the message "denyWithoutReason: The deny rule "<id>" carries no reason." | [aliases.test.ts](../../packages/core/src/authorization/aliases.test.ts): "a deny rule needs a reason" |
| E7 | `core.internal` | An enabled rule leaves out whom it admits, or its `when` throws without a call input. | No HTTP answer: `defineApp` refuses the app with `allowWithoutPrincipal`, `publicRuleConflict`, `unknownPrincipalKind` or `whenFailsWithoutInput`. | [check-rule-principals.test.ts](../../packages/core/src/registry/check-rule-principals.test.ts): "an allow names its principal kinds or says public: true"; [check-rule-principals.test.ts](../../packages/core/src/registry/check-rule-principals.test.ts): "a principal list names one or more of the five kinds, on an allow and on a deny"; [check-when-without-input.test.ts](../../packages/core/src/registry/check-when-without-input.test.ts): "a rule over a selector whose when reads the input without a guard is refused" |
| E8 | `continues` | Every check passes. | No answer is sent; the normalised rules, with one default rule per module, go to [Decide with authorization rules](decide-with-authorization-rules.md). | [own-module-rules.test.ts](../../packages/core/src/authorization/own-module-rules.test.ts): "effectiveRules appends the default rules and refuses a registry rule that uses their id" |

<!-- src: packages/core/src/registry/build-rule-set.ts:118-127, packages/core/src/registry/compose-app.ts:12-19, packages/core/src/authorization/apply-policy-overrides.ts:23-44, packages/core/src/authorization/apply-policy-overrides.ts:49-63, packages/core/src/registry/build-rule-set.ts:150-159, packages/core/src/registry/build-rule-set.ts:178-190, packages/core/src/authorization/effective-rules.ts:18-22, packages/core/src/authorization/normalize-rule.ts:30-38, packages/core/src/dsl/composition-refusal.ts:10-17, packages/core/src/authorization/overrides.test.ts:66, packages/core/src/authorization/overrides.test.ts:82, packages/core/src/authorization/overrides.test.ts:73, packages/core/src/authorization/overrides.test.ts:26, packages/core/src/registry/build-rule-set-selector.test.ts:38, packages/core/src/authorization/own-module-rules.test.ts:96, packages/core/src/authorization/aliases.test.ts:67, packages/core/src/registry/check-own-module-rule-ids.ts:11-25, packages/core/src/registry/m2-compose-checks.ts:65, packages/core/test/registry/cardinality.test.ts:124, packages/core/src/registry/build-registry.ts:170-171, packages/core/src/registry/check-rule-principals.ts:26-48, packages/core/src/registry/check-when-without-input.ts:23-33, packages/core/src/registry/check-rule-principals.test.ts:33, packages/core/src/registry/check-rule-principals.test.ts:47, packages/core/src/registry/check-when-without-input.test.ts:31 -->

## Steps

- **S1** Every module's rules, then the rules of active contributions and conditional parts, are listed by id. A rule keeps the module that declared it and a target: an entity, a module or a selector.
- **S2** A second rule with a taken id is the problem `duplicateRuleId`. `defineApp` refuses the app with the first problem of kind error.
- **S3** `policies.disable` switches rules off, `policies.add` appends rules, and `policies.replace` switches off all rules of a module and appends the given ones. A switched-off rule stays in the list, marked `disabled`.
- **S4** A disable names a rule of the list and a replace names a module that owns a rule; any other name is a problem.
- **S5** Each added rule passes `ruleProblems`: a deny reason, known action names, and only maskable fields on a read rule.
- **S6** The check `selectorRuleAllows` applies to every rule after the overrides, whoever wrote it.
- **S7** The core keeps the prefix `core.ownModule.` for its default rules. A declared rule that uses it is refused at `defineApp` as `reservedRuleIds`, before any decision reads the rules.
- **S8** A deny rule needs a reason that is not blank. The message is the reason a refused caller receives.
- **S9** Every enabled rule says whom it admits, whoever wrote it. An allow names its principal kinds or says `public: true`, which admits every kind, the anonymous one included (else `allowWithoutPrincipal`); `public: true` stands only on an allow without a principal list (else `publicRuleConflict`); a principal list names one or more of `anonymous`, `user`, `service`, `operator` and `system` (else `unknownPrincipalKind`). `public: false` is the same as no `public`. An allow names `service` and `system` where reactions, timers, jobs or calls made as the system reach its actions: a call of a kind it does not name is refused when it runs. The `when` of a rule over a selector or over an entity's actions runs once on an inert context without an input; one that throws is `whenFailsWithoutInput`, so a `when` reads its input as optional.
- **S10** Each enabled rule is normalised: target, action names, principal kinds and field list are resolved. `read`, `write`, `set` and `*` expand to action names. One default allow rule per module and per entity lets the service principal of that module act on its own actions. The list is built once per registry.

<!-- src: packages/core/src/registry/build-rule-set.ts:128-149, packages/core/src/registry/build-rule-set.ts:118-127, packages/core/src/authorization/apply-policy-overrides.ts:45-48, packages/core/src/authorization/apply-policy-overrides.ts:23-44, packages/core/src/authorization/rule-problems.ts:23-60, packages/core/src/registry/build-rule-set.ts:178-190, packages/core/src/authorization/own-module-rule-prefix.ts:2, packages/core/src/registry/check-own-module-rule-ids.ts:11-25, packages/core/src/authorization/normalize-rule.ts:29-50, packages/core/src/authorization/expand-action-aliases.ts:19-35, packages/core/src/authorization/own-module-rules.ts:8-42, packages/core/src/invoker/invoker-env.ts:92-98, packages/core/src/registry/check-rule-principals.ts:15-51, packages/core/src/principals/principal-kinds.ts:3-10, packages/core/src/registry/check-when-without-input.ts:15-36, packages/core/src/registry/build-registry.ts:170-171 -->

## Settings and limits

- Rule ids that start with `core.ownModule.` belong to the core's default rules.
- `read` stands for `get`, `query`, `changes`, `queryChanges`, `watch`, `history` and every other read of the target; `write` and `set` stand for `create`, `update`, `archive`, `restore` and `set`.

<!-- src: packages/core/src/authorization/own-module-rule-prefix.ts:2, packages/core/src/authorization/expand-action-aliases.ts:3, packages/core/src/authorization/expand-action-aliases.ts:19-35, packages/core/src/authorization/read-action-names.ts:2-9 -->

## Where to go next

- [Decide with authorization rules](decide-with-authorization-rules.md): one call meets the normalised rules.
- [Check input and rights of a call](check-input-and-rights-of-a-call.md): where the invoker asks the rules.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
