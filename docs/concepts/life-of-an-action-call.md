# Life of an action call

<!-- page: template=flow-page/1 head=a1eff492 -->

Every stage an action call passes, from the request to the answer, as linked pages in the order of the code.

<!-- src: packages/core/src/invoker/create-invoker.ts:56-144, packages/transport-http/src/create-dispatcher.ts:38, packages/transport-http/src/serve-request.ts:168-200 -->

Reached from: [Flows](../flows/README.md), [keelwerk](../../README.md), [Create a key](../../packages/module-api-keys/docs/flows/create-a-key.md), [Revoke a key](../../packages/module-api-keys/docs/flows/revoke-a-key.md), [Record last use and re-pin](../../packages/module-api-keys/docs/flows/record-last-use-and-re-pin.md), [Use a read-only key](../../packages/module-api-keys/docs/flows/use-a-read-only-key.md), [List and read keys](../../packages/module-api-keys/docs/flows/list-and-read-keys.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller sends an action call"])
  S1[["Open an action call"]]
  S2[["Start the session of a call"]]
  S3[["Resolve the credentials of a call"]]
  S4[["Check expiry and tenant entry"]]
  S5[["Choose the API version"]]
  S6[["Route the request"]]
  S7[["Read the invoke request"]]
  S8[["Admit and check an action call"]]
  S9[["Apply the quotas and admission rules"]]
  S10[["Check input and rights of a call"]]
  S11[["Run and answer an action call"]]
  S12{"Action is a command?"}
  S13[["Start a command"]]
  S14{"Runs async?"}
  S15[["Accept an asynchronous command"]]
  S16[["Take the receipt of a command"]]
  S17[["Write rows, events and reactions"]]
  S18[["Shape and send the answer"]]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 --> S11
  S11 --> S12
  S12 -->|"yes"| S13
  S12 -->|"no"| S18
  S13 --> S14
  S14 -->|"yes"| S15
  S14 -->|"no"| S16
  S15 --> E1
  S16 --> S17
  S17 --> S18
  S18 --> E1
  click S1 href "open-an-action-call.md"
  click S2 href "start-the-session-of-a-call.md"
  click S3 href "resolve-the-credentials-of-a-call.md"
  click S4 href "check-expiry-and-tenant-entry.md"
  click S5 href "choose-the-api-version.md"
  click S6 href "route-the-request.md"
  click S7 href "read-the-invoke-request.md"
  click S8 href "admit-and-check-an-action-call.md"
  click S9 href "apply-the-quotas-and-admission-rules.md"
  click S10 href "check-input-and-rights-of-a-call.md"
  click S11 href "run-and-answer-an-action-call.md"
  click S13 href "start-a-command.md"
  click S15 href "accept-an-asynchronous-command.md"
  click S16 href "take-the-receipt-of-a-command.md"
  click S17 href "write-rows-events-and-reactions.md"
  click S18 href "shape-and-send-the-answer.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S13,S15,S16,S17,S18 link
```

Links in the diagram: [Open an action call](open-an-action-call.md), [Start the session of a call](start-the-session-of-a-call.md), [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md), [Check expiry and tenant entry](check-expiry-and-tenant-entry.md), [Choose the API version](choose-the-api-version.md), [Route the request](route-the-request.md), [Read the invoke request](read-the-invoke-request.md), [Admit and check an action call](admit-and-check-an-action-call.md), [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Check input and rights of a call](check-input-and-rights-of-a-call.md), [Run and answer an action call](run-and-answer-an-action-call.md), [Start a command](start-a-command.md), [Accept an asynchronous command](accept-an-asynchronous-command.md), [Take the receipt of a command](take-the-receipt-of-a-command.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Shape and send the answer](shape-and-send-the-answer.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | Every stage passes. A refused stage ends the call early, on its own page. | 200 with the value. An accepted command answers 202 through [Accept an asynchronous command](accept-an-asynchronous-command.md). | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "invokes an action through host.fetch and echoes the version and request id"; [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "answers 202 with the receipt as the value for an accepted command" |

<!-- src: packages/transport-http/src/invoke-one.ts:82-117, packages/transport-http/src/invoke-endpoint.ts:18-25, packages/transport-http/test/protocol.test.ts:13, packages/transport-http/test/protocol.test.ts:148 -->

## Steps

- **S1** Open an action call: the HTTP host reads the request. Every transport reaches the invoker; the first pages describe the invoke protocol of the HTTP host only.
- **S2** Start the session of a call: the invoker opens the session and resolves the tenant or backend of the request's scope. No answer is `core.not_found`.
- **S3** Resolve the credentials of a call: the principal comes from the request's credentials; with none, the caller is an anonymous placeholder.
- **S4** Check expiry and tenant entry: a principal past its expiry is refused. An operator's tenant marker needs an entry made in the last 12 hours.
- **S5** Choose the API version: the version comes from the request, the credential, the pin, else the head. An unknown, malformed or retired version is refused.
- **S6** Route the request: the path is matched to a mount of the app. A cookie request from a foreign origin is `core.csrf`, and an unknown path is `core.not_found`.
- **S7** Read the invoke request: the JSON body, the action reference, the command id and `prefer` are checked. Then the input is decoded against the action's schema.
- **S8** Admit and check an action call: the invoker locates the action. Then kill switches, API usage and restore hold are checked.
- **S9** Apply the quotas and admission rules: the request rate is charged, a concurrency slot is taken, and the admission rules run. A refusal ends the call early.
- **S10** Check input and rights of a call: the input is checked and translated, then the rules decide the caller's rights. Invalid input to an anonymous caller answers `core.validation`.
- **S11** Run and answer an action call: the action runs under `timeoutMs`. A query on a generated read goes through Read rows with a generated action.
- **S12** A command goes on to the command pages; a query has no command and goes to the answer.
- **S13** Start a command: the ids are checked and the quotas refreshed before the command is routed.
- **S14** A command that runs async, or is asked to, goes to Accept an asynchronous command. The rest go to the receipt and the write path.
- **S15** Accept an asynchronous command: the receipt is written as `accepted` with its job in one unit. The call answers 202 with the receipt as the value.
- **S16** Take the receipt of a command: the pending receipt is written first. A repeat of the same request answers the stored outcome; a repeat during the run is `core.command_in_progress`.
- **S17** Write rows, events and reactions: the target loads, then the decision writes in one unit with inline reactions. A retryable conflict repeats it, up to 3 times.
- **S18** Shape and send the answer: the output is shaped to the rows the caller may read and translated to the caller's API version. An unreadable query row is `core.not_found`.

<!-- src: packages/transport-http/src/serve-request.ts:168-241, packages/transport-http/src/parse-invoke-request.ts:10-38, packages/transport-http/src/invoke-one.ts:39-74, packages/transport-graphql/src/resolve/invoke-action.ts:41-51, packages/core/src/invoker/open-session.ts:39-119, packages/core/src/invoker/stages/resolve-scope.ts:62-83, packages/core/src/invoker/stages/resolve-principal.ts:52-127, packages/core/src/invoker/open-session.ts:58-71, packages/core/src/invoker/edge/apply-tenant-entry.ts:23-56, packages/core/src/invoker/stages/resolve-version.ts:35-61, packages/core/src/api-versions/resolve-version.ts:43-84, packages/transport-http/src/serve-request.ts:266-306, packages/core/src/invoker/create-invoker.ts:89-121, packages/core/src/invoker/stages/locate.ts:16-35, packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/stages/admission-checks.ts:12-17, packages/core/src/quotas/request-rate-admission.ts:57-106, packages/core/src/quotas/admission-slot.ts:14-36, packages/core/src/admission/run-admission.ts:21, packages/core/src/admission/run-admission.ts:60-104, packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/stages/validate.ts:17-36, packages/core/src/invoker/stages/translate.ts:17-38, packages/core/src/invoker/stages/authorize.ts:18-44, packages/core/src/invoker/stages/execute.ts:52-130, packages/core/src/invoker/stages/with-deadline.ts:11-40, packages/core/src/write-path/create-command-runner.ts:43-129, packages/core/src/effects/accept-async-command.ts:39-52, packages/core/src/write-path/insert-pending-receipt.ts:33-50, packages/core/src/write-path/replay-receipt.ts:36-62, packages/core/src/write-path/attempt-command.ts:116-251, packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/effects/run-kernel-effects.ts:15-36, packages/core/src/invoker/stages/shape.ts:215-238, packages/transport-http/src/invoke-one.ts:81-117 -->

## Settings and limits

- `maxBodyBytes`: option of the HTTP host, integer `1` and up, default `1048576`; the largest request body the host reads, a larger one is `core.payload_too_large`.
- `timeoutMs`: action option, integer `1` and up, no default; the deadline of one call, none when absent.
- `core.requestRate`: quota of the core, a rate with a count of at least `1`, default `6000/1m`; one token per invocation for the tenant.
- `core.principalRequestRate`: quota of the core, a rate with a count of at least `1`, default `1200/1m`; one token per invocation for the principal.
- `core.commandRate` and `core.queryRate`: quotas of the core, default `3000/1m` and `6000/1m`; one token per command or query invocation.

<!-- src: packages/transport-http/src/host-bounds.ts:20-21, packages/transport-http/src/default-max-body-bytes.ts:2, packages/transport-http/src/body-limit.ts:24-28, packages/transport-http/src/body-limit.ts:41-50, packages/core/src/model/action-options.ts:18, packages/core/src/core-module/core-quotas.ts:8-11, packages/core/src/quotas/request-rate-admission.ts:18-22, packages/core/src/quotas/request-rate-admission.ts:48-49, packages/core/src/quotas/request-rate-admission.ts:68-74 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): a query on a generated read.
- [Load the target and decide](load-the-target-and-decide.md): the first step of the write unit.
- [Build the scope of a backend or tenant](build-the-scope-of-a-backend-or-tenant.md): the checks of a resolved scope.
- [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md): the app's resolvers and tickets.
- [keelwerk](../../README.md): what keelwerk is and how to start with it.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
