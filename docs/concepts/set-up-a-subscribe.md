# Set up a subscribe

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker opens the session of a subscription, checks it may stream, plans its source and builds the view, before the hub runs anything.

<!-- src: packages/core/src/invoker/set-up-subscription.ts:54-267 -->

Reached from: [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md).

Every subscribe first passes the common steps: [Admit and check an action call](admit-and-check-an-action-call.md) and [Check input and rights of a call](check-input-and-rights-of-a-call.md). Their endings are listed there; this page shows the endings that a subscription adds.

## Diagram

```mermaid
flowchart TD
  START(["A subscribe starts its setup"])
  S1[["Admit and check an action call"]]
  S2{"Common steps pass?"}
  S3{"Action is a subscription?"}
  S4{"Scope is below deployment?"}
  S5{"App has a live hub?"}
  S6{"Action is a live source?"}
  S7["Plan the source for the caller"]
  S8[["Build the live view of a plan"]]
  S9[["Check the resume token of a live view"]]
  S10{"View and token accepted?"}
  E1(["E1: shared"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: core.live_unavailable 503"])
  E5(["E5: core.unsupported 422"])
  E6(["E6: passed through"])
  E7(["E7: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 -->|"no"| E6
  S10 -->|"yes"| E7
  click S1 href "admit-and-check-an-action-call.md"
  click S8 href "build-the-live-view-of-a-plan.md"
  click S9 href "check-the-resume-token-of-a-live-view.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E6,E7 neutral
  class E2,E3,E4,E5 err
  class S1,S8,S9 link
```

Links in the diagram: [Admit and check an action call](admit-and-check-an-action-call.md), [Build the live view of a plan](build-the-live-view-of-a-plan.md), [Check the resume token of a live view](check-the-resume-token-of-a-live-view.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `shared` | Shared endings of every action call: a common step refuses the subscribe first. | The status and message of that step, as [Check input and rights of a call](check-input-and-rights-of-a-call.md) and [Admit and check an action call](admit-and-check-an-action-call.md) list them. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a gate refusal throws forbidden and the hub is never called" |
| E2 | `core.unsupported` | The located action is not a subscription. | 422: "<action>" is not a subscription." Reported at stage `locate`. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a query action is unsupported at locate" |
| E3 | `core.unsupported` | The session's scope is the deployment. | 422: a subscription at the deployment level is not available. Reported at stage `locate`. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a deployment-scope subscription is unsupported at locate" |
| E4 | `core.live_unavailable` | The app has no live hub. | 503: "Live updates are not available in this release." Reported at stage `execute`. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "without a hub subscribe answers core.live_unavailable at execute, and a refused caller gets forbidden at authorize first" |
| E5 | `core.unsupported` | A generated action other than `watch` is the subscription. | 422: "<action>" is not a live source." | `packages/core/src/invoker/choose-live-plan.ts:47` |
| E6 | `passed through` | The view or the resume token is refused. | The error of the view or token check, reported at stage `execute`; the hub is never called. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a hidden-field filter is forbidden at stage execute, no complete, the hub is never called" |
| E7 | `continues` | The view is built and the token fits. | No frame is sent here; the setup returns and the decision is reported as `complete`, then [Keep a live connection](keep-a-live-connection.md) runs the plan. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "the decision is complete after the view was built and before the first frame" |

<!-- src: packages/core/src/invoker/set-up-subscription.ts:96-114, packages/core/src/invoker/set-up-subscription.ts:46-51, packages/core/src/invoker/set-up-subscription.ts:167-169, packages/core/src/invoker/choose-live-plan.ts:46-47, packages/core/src/invoker/set-up-subscription.ts:235-267, packages/core/src/invoker/route-subscribe.test.ts:51, packages/core/src/invoker/route-subscribe.test.ts:72, packages/core/src/invoker/route-subscribe.test.ts:99, packages/core/src/invoker/route-subscribe.test.ts:130, packages/core/src/invoker/route-subscribe.test.ts:178, packages/core/src/invoker/route-subscribe.test.ts:241 -->

## Steps

- **S1** The session opens, the action is located and the call is admitted, as for every action call. The two scope and kind checks of S3 and S4 run right after the action is located.
- **S2** The input is checked and translated and the rules decide, as for every action call. A refusal ends the setup.
- **S3** Only an action of kind `subscription` streams. A `query` or a `command` is refused.
- **S4** A tenant or backend session streams; a deployment session does not.
- **S5** The hub is the one the runtime opened for the app of the session. Without it, nothing streams.
- **S6** A generated `watch` plans from its input; a custom subscription plans from its handler. Any other generated action is refused.
- **S7** A custom handler gets a source context of its module and returns a description, which `planLiveSource` turns into a plan. `completeLivePlan` makes the plan ready for the caller.
- **S8** The kernel builds the subscriber's view of the plan. A pokes plan checks the token scope first and registers its view.
- **S9** For a pokes plan the token of `after` is checked for form and scope here; any other plan hands it to the `prepare` of the live kernel.
- **S10** The setup reports its decision once, kind `subscribe`, with the stage it stopped at.

<!-- src: packages/core/src/invoker/set-up-subscription.ts:76-143, packages/core/src/invoker/set-up-subscription.ts:167-169, packages/core/src/invoker/set-up-subscription.ts:215-234, packages/core/src/invoker/choose-live-plan.ts:21-50, packages/core/src/invoker/set-up-subscription.ts:235-241, packages/core/src/invoker/set-up-subscription.ts:253-267, packages/core/src/invoker/complete-live-plan.ts:18-35, packages/core/src/invoker/set-up-subscription.ts:235-240 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/set-up-subscription.ts:54-267 -->

## Where to go next

- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the view of one subscriber.
- [Build the pokes view of a session](build-the-pokes-view-of-a-session.md): the view of a pokes subscription.
- [Check the resume token of a live view](check-the-resume-token-of-a-live-view.md): the form and scope of an `after` token.
- [Keep a live connection](keep-a-live-connection.md): the hub runs the plan.
- [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md): the iteration that calls this setup.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
