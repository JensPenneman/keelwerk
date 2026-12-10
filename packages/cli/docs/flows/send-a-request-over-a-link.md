# Send a request over a link

<!-- page: template=flow-page/1 head=a1eff492 -->

The link of a remote deployment or an operator socket sends one invoke request with the profile's credential and selectors, and reads the answer.

<!-- src: packages/cli/src/context/create-http-link.ts:85-137 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open a connection](open-a-connection.md), [Retry an unreachable request](retry-an-unreachable-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A command sends an invoke request"])
  S1["Post the request with the headers"]
  S2{"The request reaches the deployment?"}
  S3{"The run is interrupted?"}
  S4{"The body is JSON?"}
  S5{"The body is an answer envelope?"}
  E1(["E1: interrupted exit 130"])
  E2(["E2: cli.unreachable exit 10"])
  E3(["E3: cli.bad_response"])
  E4(["E4: cli.bad_response"])
  E5(["E5: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S4
  S2 -->|"no"| S3
  S3 -->|"yes"| E1
  S3 -->|"no"| E2
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result             | When                                                                      | The caller receives                                                                                                                             | Proved by                                                                                                                                    |
| --- | ------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `interrupted`      | The request fails and its signal is set, or the failure is an abort.      | Exit 130 and "Interrupted."                                                                                                                     | [exit-codes.test.ts](../../test/exit-codes.test.ts): "an interrupt while a request is in flight ends with 130"                               |
| E2  | `cli.unreachable`  | The network request fails for any other reason.                           | Exit 10 and "The deployment is unreachable" with the reason.                                                                                    | [retries.test.ts](../../test/retries.test.ts): "when every attempt fails the command ends unavailable (10)"                                  |
| E3  | `cli.bad_response` | The body is not JSON.                                                     | A message with the status; the exit code follows the status: 401 gives 4, 403 gives 5, 404 gives 6, 429 gives 8, 408 and 5xx give 10, others 1. | [call-answers-without-envelope.test.ts](../../test/call-answers-without-envelope.test.ts): "%s ends by its status and prints no stack trace" |
| E4  | `cli.bad_response` | The body is JSON but holds no answer envelope and no error with a `code`. | The same message and exit codes as E3; an error with a `code` is passed on as it is.                                                            | [call-answers-without-envelope.test.ts](../../test/call-answers-without-envelope.test.ts): "%s ends by its status and prints no stack trace" |
| E5  | `ok`               | The body has `ok: true`, or `ok: false` with an error that has a `code`.  | The answer as sent, errors included; the caller reads `ok`.                                                                                     | [surface-cache.test.ts](../../test/surface-cache.test.ts): "requests carry the credential, the selectors and the client name, and no Origin" |

<!-- src: packages/cli/src/context/create-http-link.ts:19-46, packages/cli/src/context/create-http-link.ts:100-137, packages/cli/src/context/kind-of-status.ts:10-17, packages/cli/src/exit-code-for.ts:3-26, packages/cli/test/call-answers-without-envelope.test.ts:10-32, packages/cli/test/retries.test.ts:44-50, packages/cli/test/exit-codes.test.ts:76, packages/cli/test/surface-cache.test.ts:32-42, packages/cli/src/context/create-http-link.ts:105-108, packages/cli/src/context/create-http-link.ts:109-114, packages/cli/src/context/create-http-link.ts:19-30, packages/cli/src/context/create-http-link.ts:36-46, packages/cli/src/context/create-http-link.ts:132-137 -->

## Steps

- **S1** The request goes to `/_keelwerk/v1/invoke` on the URL of the profile, or on its socket. Headers: `keelwerk-client`, a bearer token when the profile has one, `x-keelwerk-backend`, `x-keelwerk-tenant`, `traceparent` and `keelwerk-version` when given. It sends no `Origin`.
- **S2** A failure of the network call is the only way to reach E1 or E2.
- **S3** A set signal or an abort error is an interrupt; any other network failure is unreachable.
- **S4** The answer is read as text and parsed.
- **S5** An answer header with a deprecation notice is handed to the caller once, before the body is read.

<!-- src: packages/cli/src/context/create-http-link.ts:17-17, packages/cli/src/context/create-http-link.ts:89-137 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/context/create-http-link.ts:89-137 -->

## Where to go next

- [Retry an unreachable request](retry-an-unreachable-request.md): the tries around E2.
- [Open a connection](open-a-connection.md): where the link comes from.
- [Call an action](call-an-action.md): the command that sends the request.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
