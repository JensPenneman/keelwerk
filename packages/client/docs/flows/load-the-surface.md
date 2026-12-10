# Load the surface

<!-- page: template=flow-page/1 head=a1eff492 -->

A client reads the surface of its app once, from the server or from its options, and checks that it has the API version.

<!-- src: packages/client/src/load-surface.ts:17-35, packages/client/src/create-surface-cache.ts:12-32 -->

Reached from: [Send a call and read its answer](send-a-call-and-read-its-answer.md), [Client flows](README.md), [@keelwerk/client](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls surface, or a call needs the surface"])
  S1{"Committed surface given?"}
  S2["Request the surface from the server"]
  S3{"Answer reached after the retries?"}
  S4{"Answer is an ok keelwerk surface?"}
  S5{"Answer is an error envelope?"}
  S6{"Surface API version equals the client's?"}
  E1(["E1: ok 200"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.internal 500"])
  E4(["E4: an error code"])
  E5(["E5: core.internal 500"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| S5
  S4 -->|"yes"| S6
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  S6 -->|"no"| E5
  S6 -->|"yes"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4,E5 err
```

## Endings

| End | Result             | When                                                                                    | The caller receives                                                                                                              | Proved by                                                                                                                             |
| --- | ------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`               | A committed surface is given, or the fetched surface has the API version of the client. | The surface; 200 when it is fetched from the server.                                                                             | [remote-client.test.ts](../../test/remote-client.test.ts): "fetches the surface once, or takes the committed one"                     |
| E2  | `core.unavailable` | No answer after the retries.                                                            | 503: "The server could not be reached."                                                                                          | [retry.test.ts](../../test/retry.test.ts): "gives up after three retries with unavailable core.unavailable"                           |
| E3  | `core.internal`    | The answer is no ok surface and no error envelope.                                      | 500 as a `ClientError`: "The server answered" the status "without an error envelope."; the next call requests the surface again. | `packages/client/src/load-surface.ts:25-26`, `packages/client/src/error-of-envelope.ts:16-26`                                         |
| E4  | an error code      | The answer is an error envelope.                                                        | The code, message and kind the server sent, with the status of its kind.                                                         | `packages/client/src/load-surface.ts:25-26`, `packages/client/src/error-of-envelope.ts:27-47`                                         |
| E5  | `core.internal`    | The surface has another API version than the client.                                    | 500: "The server answered the surface of" the server's version, then "the client was compiled for" the client's version.         | [remote-client.test.ts](../../test/remote-client.test.ts): "refuses a surface of another API version and an action the surface lacks" |

<!-- src: packages/client/src/load-surface.ts:25-34, packages/client/src/create-surface-cache.ts:12-32 -->

## Steps

- **S1** A surface given in the options is used as it is; no request is sent. A fetched surface is kept for every call of the client, and `as()` shares it.
- **S2** One `GET` request of the surface at the client's API version, with the retries of a call.
- **S3** A failed load is not kept; the next call requests the surface again.
- **S4** A surface is the answer with the surface format; anything else is read as an error envelope.
- **S5** An answer that is no error envelope becomes `core.internal`.
- **S6** The surface's API version must equal the one the client was created with.

<!-- src: packages/client/src/load-surface.ts:17-33, packages/client/src/create-surface-cache.ts:12-32, packages/client/src/error-of-envelope.ts:16-26, packages/client/test/protocol-edges.test.ts:77-90 -->

## Settings and limits

- `surface`: option of `createRemoteClient`; when given, no request for the surface is sent.
- `retry.retries`: setting, integer, default `3`; retries of the surface request after a network failure or a gateway answer.

<!-- src: packages/client/src/remote-client-options.ts:14-15, packages/client/src/create-retry-policy.ts:22-30 -->

## Where to go next

- [Call an action](call-an-action.md): calls that need the surface.
- [Subscribe to a stream](subscribe-to-a-stream.md): a subscription loads the surface first.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
