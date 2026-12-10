# REST transport flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/transport-rest](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Serve a request"]]
  F2[["Serve a meta page"]]
  F3[["Serve an action route"]]
  F4[["Decode a request"]]
  F5[["Read a JSON body"]]
  F6[["Encode an answer"]]
  F7[["Answer with a response hint"]]
  F8[["Answer with a row"]]
  F9[["Answer with a problem"]]
  F10[["Serve a subscription"]]
  F11[["Mount the REST transport"]]
  F12[["Check a surface for REST"]]
  F13[["Emit an OpenAPI document"]]
  X1[["Route the request"]]
  X2[["Life of an action call"]]
  X1 --> F1
  F1 --> F2
  F1 --> F3
  F1 --> F9
  F2 --> F1
  F2 --> F13
  F3 --> F4
  F3 --> F6
  F3 --> F10
  F3 --> X2
  F4 --> F3
  F4 --> F5
  F5 --> F4
  F6 --> F3
  F6 --> F7
  F6 --> F8
  F7 --> F6
  F8 --> F6
  F9 --> F1
  F10 --> F3
  F11 --> F1
  F11 --> F12
  F11 --> F13
  F12 --> F11
  F13 --> F2
  F13 --> F11
  click F1 href "serve-a-request.md"
  click F2 href "serve-a-meta-page.md"
  click F3 href "serve-an-action-route.md"
  click F4 href "decode-a-request.md"
  click F5 href "read-a-json-body.md"
  click F6 href "encode-an-answer.md"
  click F7 href "answer-with-a-response-hint.md"
  click F8 href "answer-with-a-row.md"
  click F9 href "answer-with-a-problem.md"
  click F10 href "serve-a-subscription.md"
  click F11 href "mount-the-rest-transport.md"
  click F12 href "check-a-surface-for-rest.md"
  click F13 href "emit-an-openapi-document.md"
  click X1 href "../../../../docs/concepts/route-the-request.md"
  click X2 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13 link
  class X1,X2 outside
```

Links in the map: [Serve a request](serve-a-request.md), [Serve a meta page](serve-a-meta-page.md), [Serve an action route](serve-an-action-route.md), [Decode a request](decode-a-request.md), [Read a JSON body](read-a-json-body.md), [Encode an answer](encode-an-answer.md), [Answer with a response hint](answer-with-a-response-hint.md), [Answer with a row](answer-with-a-row.md), [Answer with a problem](answer-with-a-problem.md), [Serve a subscription](serve-a-subscription.md), [Mount the REST transport](mount-the-rest-transport.md), [Check a surface for REST](check-a-surface-for-rest.md), [Emit an OpenAPI document](emit-an-openapi-document.md), [Route the request](../../../../docs/concepts/route-the-request.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

<!-- src: packages/transport-rest/src/create-rest-handler.ts:151-202, packages/transport-rest/src/create-rest-handler.ts:24-81, packages/transport-rest/src/mount-surface.ts:20-54 -->

## Flows

<!-- table:flows package=transport-rest (written by pnpm docs:tables) -->

| Flow                                                          | Starts when                            | Endings                     |
| ------------------------------------------------------------- | -------------------------------------- | --------------------------- |
| [Serve a request](serve-a-request.md)                         | The host routes a request here         | 5: 1 ok, 2 refused, 2 other |
| [Serve a meta page](serve-a-meta-page.md)                     | A GET reaches a page of the mount      | 6: 3 ok, 3 refused          |
| [Serve an action route](serve-an-action-route.md)             | A request matches an action route      | 7: 2 ok, 3 refused, 2 other |
| [Decode a request](decode-a-request.md)                       | A route needs its input                | 7: 6 refused, 1 other       |
| [Read a JSON body](read-a-json-body.md)                       | A route reads its body                 | 6: 4 refused, 2 other       |
| [Encode an answer](encode-an-answer.md)                       | An invoked action succeeded            | 5: 5 ok                     |
| [Answer with a response hint](answer-with-a-response-hint.md) | An action has a response hint          | 5: 3 ok, 2 refused          |
| [Answer with a row](answer-with-a-row.md)                     | A row action succeeded                 | 5: 3 ok, 2 refused          |
| [Answer with a problem](answer-with-a-problem.md)             | A part raises an error                 | 5: 3 refused, 2 other       |
| [Serve a subscription](serve-a-subscription.md)               | A request reaches a subscription route | 7: 1 ok, 4 refused, 2 other |
| [Mount the REST transport](mount-the-rest-transport.md)       | The runtime mounts the REST module     | 3: 1 ok, 2 other            |
| [Check a surface for REST](check-a-surface-for-rest.md)       | A caller checks a surface              | 8: 1 ok, 7 other            |
| [Emit an OpenAPI document](emit-an-openapi-document.md)       | A caller emits a document              | 3: 1 ok, 2 other            |

<!-- src: packages/transport-rest/src/create-rest-handler.ts:151-202, packages/transport-rest/src/mount-surface.ts:20-54, packages/transport-rest/src/check/check-rest-surface.ts:12-21, packages/transport-rest/src/openapi/emit-openapi.ts:55-120 -->

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Route the request](../../../../docs/concepts/route-the-request.md), Core
- [HTTP transport flows](../../../transport-http/docs/flows/README.md), HTTP transport: the host that routes requests to the REST mount

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core

<!-- src: packages/transport-rest/src/create-rest-handler.ts:52-65 -->
