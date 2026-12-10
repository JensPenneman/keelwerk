# Perform the effects of a resolver

<!-- page: template=flow-page/1 head=a1eff492 -->

After the principal is resolved, the enqueue effects and timers its resolver returned are stored as jobs of the session's scope.

<!-- src: packages/core/src/invoker/edge/perform-resolver-effects.ts:149-168 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Start the session of a call](start-the-session-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The open has a principal and effects"])
  S1{"Any effect returned?"}
  S2{"Enqueue, or timer with a time?"}
  S3{"Timer delay well formed?"}
  S4{"Module known where needed?"}
  S5{"Command reachable from the scope?"}
  S6["Write the jobs in one unit"]
  E1(["E1: continues"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: continues"])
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
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E6 neutral
  class E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The resolver returned no effect. | No answer is sent here; the open goes on and nothing is written. | `packages/core/src/invoker/edge/perform-resolver-effects.ts:169` |
| E2 | `core.request_not_allowed` | An effect is neither an enqueue nor a timer, or a timer has neither `at` nor `after`. | 500: `the effect "<kind>" is not allowed here: a principal resolver may return enqueue effects and timers only` | [perform-resolver-effects.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.ts):118-121 |
| E3 | `core.request_not_allowed` | A timer's `after` is not a whole number followed by `ms`, `s`, `m` or `h`. | 500: the message names the delay. | [perform-resolver-effects.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.ts):41-45 |
| E4 | `core.request_not_allowed` | A keyed enqueue or a timer comes from a resolver without a module. | 500: the message names the effect, never the key. | [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "a timer without a module is refused, does not name its key and writes nothing"; [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "a keyed enqueue without the module of its resolver is refused, does not name its key and writes nothing" |
| E5 | `core.request_not_allowed` | The command is not in the app, is `core.eraseSubject`, or its level cannot be reached from the session's scope. | 500: the message names the effect and the command; a timer that would cross scopes is refused too. | [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "a timer naming no command of the app is refused"; [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "a timer naming a backend command from a tenant session is refused: a timer does not cross scopes" |
| E6 | `continues` | Every effect passes its checks. | No answer is sent here; the open goes on after one unit stored every job. | [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "an enqueue in its own scope carries a kernel command id and no group"; [perform-resolver-effects.test.ts](../../packages/core/src/invoker/edge/perform-resolver-effects.test.ts): "a timer from a module resolver is stored under the module id and the digest of its key" |

<!-- src: packages/core/src/invoker/edge/perform-resolver-effects.ts:169, packages/core/src/invoker/edge/perform-resolver-effects.ts:118-121, packages/core/src/invoker/edge/perform-resolver-effects.ts:38-47, packages/core/src/invoker/edge/perform-resolver-effects.ts:72-77, packages/core/src/invoker/edge/perform-resolver-effects.ts:98-104, packages/core/src/effects/command-action-of.ts:13-23, packages/core/src/effects/check-effect-scope.ts:21-47, packages/core/src/effects/check-timer-scope.ts:16-27, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/invoker/edge/perform-resolver-effects.ts:178-207, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:90, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:206, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:100, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:117, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:155, packages/core/src/invoker/edge/perform-resolver-effects.test.ts:79 -->

## Steps

- **S1** An empty list returns at once.
- **S2** A resolver may return enqueue effects and timers only. A timer needs an exact time `at` or a delay `after`.
- **S3** A delay is written as `500ms`, `45s`, `2m` or `1h`, counted from the clock's now.
- **S4** A timer runs as the module's service principal and is stored under that module's key. A keyed enqueue is stored under that module's key too. So both need the module whose resolver returned them. The key a resolver gives is stored as a digest under the scope's job key secret.
- **S5** The command must be a command of the session's app and not `core.eraseSubject`. An enqueue is checked as the session's principal would be for its own `enqueue`; a backend command from a tenant session joins the backend's cross-scope group. A timer stays in its own scope.
- **S6** Every check runs before the unit opens, so a refused effect writes nothing. One unit then stores each job under a command id of its own, with the secret members of its input sealed. An enqueue meets the queued cap of its queue; a timer is counted and never refused for the cap.

<!-- src: packages/core/src/invoker/edge/perform-resolver-effects.ts:169, packages/core/src/invoker/edge/perform-resolver-effects.ts:94-98, packages/core/src/invoker/edge/perform-resolver-effects.ts:35-48, packages/core/src/invoker/edge/perform-resolver-effects.ts:72-92, packages/core/src/invoker/edge/perform-resolver-effects.ts:105-116, packages/core/src/invoker/edge/perform-resolver-effects.ts:129-147, packages/core/src/invoker/edge/perform-resolver-effects.ts:174-207 -->

## Settings and limits

- The lane limits and the queued cap of an enqueue come from the quotas read before the unit opens; a timer takes the lane of the timers queue and no cap.

<!-- src: packages/core/src/invoker/edge/perform-resolver-effects.ts:171-173, packages/core/src/invoker/edge/perform-resolver-effects.ts:191-199 -->

## Where to go next

- [Start the session of a call](start-the-session-of-a-call.md): the open that calls this flow.
- [Run the principal resolvers](run-the-principal-resolvers.md): where the effects come from.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
