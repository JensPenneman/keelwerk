# PostgreSQL adapter flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/adapter-postgres](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Create the adapter"]]
  F2[["Connect the adapter"]]
  F3[["Check the server and the role"]]
  F4[["Run a unit of work"]]
  F5[["Map a driver error of a unit"]]
  F6[["Publish a broadcast"]]
  F7[["Subscribe to a broadcast"]]
  F8[["Send a wake-up after commit"]]
  F9[["Read event wake-ups"]]
  F10[["Poll the heads"]]
  F11[["Read job wake-ups"]]
  F12[["Keep a listen connection"]]
  F13[["Check the health of the adapter"]]
  F14[["Read the cluster identity"]]
  F15[["Close the adapter"]]
  F16[["Close the change feed"]]
  F17[["Close the broadcast"]]
  F1 --> F2
  F1 --> F6
  F1 --> F7
  F2 --> F3
  F3 --> F4
  F4 --> F5
  F6 --> F7
  F7 --> F6
  F2 --> F13
  F2 --> F14
  F1 --> F15
  F4 --> F8
  F8 --> F9
  F8 --> F11
  F9 --> F10
  F9 --> F12
  F11 --> F12
  F7 --> F12
  F15 --> F16
  F15 --> F17
  click F1 href "create-the-adapter.md"
  click F2 href "connect-the-adapter.md"
  click F3 href "check-the-server-and-the-role.md"
  click F4 href "run-a-unit-of-work.md"
  click F5 href "map-a-driver-error-of-a-unit.md"
  click F6 href "publish-a-broadcast.md"
  click F7 href "subscribe-to-a-broadcast.md"
  click F8 href "send-a-wake-up-after-commit.md"
  click F9 href "read-event-wake-ups.md"
  click F10 href "poll-the-heads.md"
  click F11 href "read-job-wake-ups.md"
  click F12 href "keep-a-listen-connection.md"
  click F13 href "check-the-health-of-the-adapter.md"
  click F14 href "read-the-cluster-identity.md"
  click F15 href "close-the-adapter.md"
  click F16 href "close-the-change-feed.md"
  click F17 href "close-the-broadcast.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15,F16,F17 link
```

Links in the map: [Create the adapter](create-the-adapter.md), [Connect the adapter](connect-the-adapter.md), [Check the server and the role](check-the-server-and-the-role.md), [Run a unit of work](run-a-unit-of-work.md), [Map a driver error of a unit](map-a-driver-error-of-a-unit.md), [Publish a broadcast](publish-a-broadcast.md), [Subscribe to a broadcast](subscribe-to-a-broadcast.md), [Send a wake-up after commit](send-a-wake-up-after-commit.md), [Read event wake-ups](read-event-wake-ups.md), [Poll the heads](poll-the-heads.md), [Read job wake-ups](read-job-wake-ups.md), [Keep a listen connection](keep-a-listen-connection.md), [Check the health of the adapter](check-the-health-of-the-adapter.md), [Read the cluster identity](read-the-cluster-identity.md), [Close the adapter](close-the-adapter.md), [Close the change feed](close-the-change-feed.md), [Close the broadcast](close-the-broadcast.md).

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:60-155, packages/adapter-postgres/src/create-postgres-instance.ts:110-151, packages/adapter-postgres/src/run-postgres-session.ts:28-147, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:189-222 -->

## Flows

<!-- table:flows package=adapter-postgres (written by pnpm docs:tables) -->

| Flow                                                                  | Starts when                            | Endings                     |
| --------------------------------------------------------------------- | -------------------------------------- | --------------------------- |
| [Create the adapter](create-the-adapter.md)                           | A deployment creates the adapter       | 3: 1 ok, 2 refused          |
| [Connect the adapter](connect-the-adapter.md)                         | A deployment connects the adapter      | 5: 1 ok, 3 refused, 1 other |
| [Check the server and the role](check-the-server-and-the-role.md)     | The adapter opens its first connection | 5: 1 ok, 3 refused, 1 other |
| [Run a unit of work](run-a-unit-of-work.md)                           | A caller runs a unit of work           | 5: 1 ok, 2 refused, 2 other |
| [Map a driver error of a unit](map-a-driver-error-of-a-unit.md)       | A driver error reaches the adapter     | 7: 4 refused, 3 other       |
| [Publish a broadcast](publish-a-broadcast.md)                         | A caller publishes on a channel        | 5: 1 ok, 4 refused          |
| [Subscribe to a broadcast](subscribe-to-a-broadcast.md)               | A caller subscribes to a channel       | 6: 2 ok, 4 refused          |
| [Send a wake-up after commit](send-a-wake-up-after-commit.md)         | A unit of work commits                 | 3: 3 other                  |
| [Read event wake-ups](read-event-wake-ups.md)                         | A reader asks for event wake-ups       | 3: 3 other                  |
| [Poll the heads](poll-the-heads.md)                                   | A reader needs the heads polled        | 4: 4 other                  |
| [Read job wake-ups](read-job-wake-ups.md)                             | A worker asks for job wake-ups         | 2: 2 other                  |
| [Keep a listen connection](keep-a-listen-connection.md)               | A feed or broadcast opens a session    | 4: 4 other                  |
| [Check the health of the adapter](check-the-health-of-the-adapter.md) | A caller asks for the health           | 3: 3 ok                     |
| [Read the cluster identity](read-the-cluster-identity.md)             | A caller reads the cluster identity    | 3: 1 ok, 1 refused, 1 other |
| [Close the adapter](close-the-adapter.md)                             | A deployment closes the adapter        | 4: 4 other                  |
| [Close the change feed](close-the-change-feed.md)                     | The adapter closes the change feed     | 2: 2 other                  |
| [Close the broadcast](close-the-broadcast.md)                         | The adapter closes the broadcast       | 2: 2 other                  |

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:66-90, packages/adapter-postgres/src/create-postgres-instance.ts:110-151, packages/adapter-postgres/src/check-server-version.ts:8-19, packages/adapter-postgres/src/check-role.ts:8-25, packages/adapter-postgres/src/run-postgres-session.ts:28-147, packages/adapter-postgres/src/map-postgres-error.ts:23-55, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:189-222, packages/adapter-postgres/src/postgres-change-feed.ts:153-300, packages/adapter-postgres/src/listen-connection.ts:44-151, packages/adapter-postgres/src/create-postgres-instance.ts:152-196 -->

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

None.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:1-8 -->
