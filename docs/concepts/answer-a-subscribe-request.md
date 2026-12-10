# Answer a subscribe request

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks for a subscription over HTTP; a request that names no subscription of the version is refused, otherwise a server-sent event stream starts.

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:25-60 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Choose the protocol endpoint](choose-the-protocol-endpoint.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller asks to subscribe"])
  S1{"App has a live carrier for streams?"}
  S2{"Action is in the served surface?"}
  S3{"Action is a subscription?"}
  S4["Start the server-sent event stream"]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | The app has no live carrier for server-sent events. | 404 with the message "There is no such endpoint." | none |
| E2 | `core.not_found` | The action is not in the surface served at the session's API version. | 404 with the message "There is no such subscription." | none |
| E3 | `core.unsupported` | The action exists but is not a subscription. | 422 with the message "This action is not a subscription." | none |
| E4 | `continues` | The request names a subscription and a stream slot is free. | No answer is sent here; the host answers a server-sent event stream. | none |

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:27-34, packages/transport-http/src/subscribe-endpoint.ts:35-44, packages/transport-http/src/subscribe-endpoint.ts:46-52, packages/transport-http/src/subscribe-endpoint.ts:53-79 -->

## Steps

- **S1** The host's live carrier for the app serves streams; without one the endpoint does not exist.
- **S2** The request's action is looked up in the surface at the session's API version.
- **S3** Only an action of kind `subscription` is streamed.
- **S4** The input is decoded, a stream slot is taken and the subscription's frames are sent as server-sent events. Another setup refusal keeps its own code.

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:25-79 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:25-79 -->

## Where to go next

- [Choose the protocol endpoint](choose-the-protocol-endpoint.md): the page that sends a request here.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
