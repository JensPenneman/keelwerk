# Keep a live connection

<!-- page: template=flow-page/1 head=a1eff492 -->

The hub of an app serves a subscription's source plan; the kernel authority bounds what it reads, maps run per item, and a carrier ends the connection.

<!-- src: packages/core/src/live/run-live-source.ts:20-109, packages/core/src/invoker/complete-live-plan.ts:9-35, packages/core/src/invoker/live-map-driver-of.ts:8-37, packages/core/src/live/carrier-connection.ts:3-30 -->

Reached from: [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md), [Set up a subscribe](set-up-a-subscribe.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscribe has its source plan"])
  S1{"Plan reads core.effect through the kernel?"}
  S2["Give the kernel its own authority"]
  S3["Serve the plan from the hub"]
  S4{"Hub ended the stream?"}
  S5{"Frame is a control frame?"}
  S6["Apply the maps to the item"]
  S7{"A map answers a generator?"}
  S8{"A map driver is given?"}
  S9["Drive it in one read-only unit"]
  S10{"Client left during the unit?"}
  S11{"Unit yielded a non-request?"}
  S12{"Item is undefined after the maps?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: core.not_implemented 501"])
  E4(["E4: ok"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| E1
  S4 -->|"no"| S5
  S5 -->|"yes"| E2
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"no"| S12
  S7 -->|"yes"| S8
  S8 -->|"no"| E3
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"yes"| E4
  S10 -->|"no"| S11
  S11 -->|"yes"| E5
  S11 -->|"no"| S12
  S12 -->|"yes"| S4
  S12 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E4,E6 ok
  class E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The hub ends the stream, because the client left, the stream is over or the hub is closed. | `done`: no frame and no error. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "an aborted inv.signal returns the hub iterator" |
| E2 | `ok` | The hub yields a control frame. | The frame `head`, `reset` or `gap`, unchanged. | [route-subscribe-items.test.ts](../../packages/core/src/invoker/route-subscribe-items.test.ts): "each item is translated once for the session version, control frames are not" |
| E3 | `core.not_implemented` | A map answers a generator and no map driver is given. | 501: "A generator map of a live source is not available in this release." The stream ends. | none |
| E4 | `ok` | The client leaves, or the stream is returned, while a map unit is open. | `done`; the open unit is aborted and no error shows. | [route-subscribe-renewal.test.ts](../../packages/core/src/invoker/route-subscribe-renewal.test.ts): "a map unit that is open ends quietly when the client goes"; [route-subscribe-renewal.test.ts](../../packages/core/src/invoker/route-subscribe-renewal.test.ts): "a map unit that is open ends when the stream is returned, the invocation still running" |
| E5 | `core.request_not_allowed` | The generator yields something that is not a request. | 500 with code `core.request_not_allowed`; the stream ends. | [route-subscribe-maps.test.ts](../../packages/core/src/invoker/route-subscribe-maps.test.ts): "a generator map that yields a non-request ends the stream with core.request_not_allowed" |
| E6 | `ok` | The maps leave an item. | One frame `{ event }`, with the `state` of the hub's frame when it had one; an `undefined` item is dropped with its state. | [route-subscribe-maps.test.ts](../../packages/core/src/invoker/route-subscribe-maps.test.ts): "a generator map yields a load answered in one read-only unit per item" |

<!-- src: packages/core/src/live/run-live-source.ts:45-109, packages/core/src/live/define-live-hub.ts:19-32, packages/core/src/invoker/live-map-driver-of.ts:21-37, packages/core/src/invoker/route-subscribe.test.ts:255, packages/core/src/invoker/route-subscribe-items.test.ts:93, packages/core/src/invoker/route-subscribe-renewal.test.ts:254, packages/core/src/invoker/route-subscribe-renewal.test.ts:266, packages/core/src/invoker/route-subscribe-maps.test.ts:98, packages/core/src/invoker/route-subscribe-maps.test.ts:14 -->

## Steps

- **S1** A pending-effects plan and an effect-status plan read `core.effect` through the kernel's own view. The other plans read under the app's rules.
- **S2** `completeLivePlan` builds the authority: rules, members and a `where`. Pending effects use the rule `core.pendingEffects.<effect>`, members `id`, `type`, `status`, `deadline`, `input`. Status watches use `core.effectStatus` and the submitter's `where`.
- **S3** The hub has one member for each kind of source: `entity`, `pokes`, `stream` and `topic`. A module fills the core's `liveHub` point with `defineLiveHub`; the runtime opens it once for each app, with its clock and a logger.
- **S4** `close(deadline)` of the runtime hub ends every subscription without a frame or an error. Used as a hub itself, the filler answers `core.internal`.
- **S5** Control frames pass unchanged. A pending-effects plan holds the effects that arrive before `head`, at most the hub's `limits.maxBufferedItems`; more are released early.
- **S6** The maps run in array order, innermost first. A map that answers `undefined` drops the item together with its state.
- **S7** A map may answer a generator: a read-only unit of loads and flag requests.
- **S8** The map driver is `liveMapDriverOf`. Without it, a generator is not available.
- **S9** The driver runs the unit against the subscription's target, once per item, with the principal and flags of the last renewal. It ends when the stream does.
- **S10** The unit's signal joins the invocation's signal and the stream's own, so a client that leaves ends it.
- **S11** Only a request may be yielded; another value ends the stream with the error.
- **S12** An item left `undefined` reads the next frame; any other item is handed on with its state.

<!-- src: packages/core/src/live/run-live-source.ts:20-109, packages/core/src/invoker/complete-live-plan.ts:9-35, packages/core/src/invoker/pending-effects-authority.ts:5-18, packages/core/src/invoker/effect-status-authority.ts:5-27, packages/core/src/live/pending-effects-rule.ts:10-20, packages/core/src/live/effect-status-rule.ts:9-18, packages/core/src/live/define-live-hub.ts:19-32, packages/core/src/live/live-hub.ts:11-31, packages/core/src/live/runtime-live-hub.ts:4-11, packages/core/src/live/live-hub-filler.ts:5-13, packages/core/src/invoker/live-map-driver-of.ts:8-37 -->

## Settings and limits

- `limits.maxBufferedItems`: hub member; what a subscriber's queue holds at most. A hub that states none holds at most `1000` pending effects until `head`.
- A connection ends with one reason: `complete`, `going_away`, `max_duration` or `version_retired`; `endReasonOfError` gives `version_retired` for `core.api_version_retired`, and nothing for any other error.
- A carrier bounds a stream by `heartbeatMs`, `maxBufferedItems`, `maxBufferedBytes` and `maxDurationMs`.

<!-- src: packages/core/src/live/live-hub.ts:13-14, packages/core/src/live/run-live-source.ts:15-16, packages/core/src/live/carrier-connection.ts:4, packages/core/src/live/end-reason-of-error.ts:5-9, packages/core/src/live/carrier-options.ts:8-14, packages/core/src/live/end-reason-of-error.test.ts:7 -->

## Where to go next

- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the view of one subscriber.
- [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md): the iteration that carries the frames.
- [Call through the edge](call-through-the-edge.md): the status authority and the gate transport.
- [Find the session and scope of a call](find-the-session-and-scope-of-a-call.md): the sessions a hub renews.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
