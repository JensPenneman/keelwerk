# Check a surface for REST

<!-- page: template=flow-page/1 head=a1eff492 -->

A check names what the REST transport cannot project from a surface, as a list of problems in a fixed order.

<!-- src: packages/transport-rest/src/check/check-rest-surface.ts:12-21 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Mount the REST transport](mount-the-rest-transport.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller checks a surface"])
  S1{"Entity action has its entity?"}
  S2{"Input is a shape, a foreign schema or void?"}
  S3{"Declared errors are listed by the surface?"}
  S4{"Cookie names carry the __Host- prefix?"}
  S5{"Entity action name is not reserved?"}
  S6{"Routes have no conflict?"}
  S7{"Operation ids, schemas and collections are unique?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: refused at set-up"])
  E7(["E7: refused at set-up"])
  E8(["E8: ok"])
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
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result              | When                                                                                                       | The caller receives                                                                                    | Proved by                                                                                                                                                                                                                                      |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | An action is mounted on an entity the surface does not list.                                               | The problem `unsupportedShape` for the transport `rest` that names the action and the entity.          | [check.test.ts](../../test/check.test.ts): "an entity action without its entity, and an undeclared error, are unsupported shapes"                                                                                                              |
| E2  | `refused at set-up` | The input is none of a shape, a foreign schema and void.                                                   | The problem `unsupportedShape`: "the input of <action> is a <kind> field; wrap it in a shape".         | none                                                                                                                                                                                                                                           |
| E3  | `refused at set-up` | An action declares an error code the surface does not list.                                                | The problem `unknownError`: "<action> declares the error <code>, which the surface does not list".     | [check.test.ts](../../test/check.test.ts): "an entity action without its entity, and an undeclared error, are unsupported shapes"                                                                                                              |
| E4  | `refused at set-up` | The name of a cookie to set or clear lacks the `__Host-` prefix.                                           | The problem `cookieName` that names the cookie; the route is still built.                              | [extras-mount.test.ts](../../test/extras-mount.test.ts): "a cookie hint without the __Host- prefix is a check problem"                                                                                                                         |
| E5  | `refused at set-up` | An entity action takes the name of a reserved segment.                                                     | The problem `reservedName` that names the segment and the `rest.path` hint; the action gets no route.  | [check.test.ts](../../test/check.test.ts): "an entity action named like a generated action is a reserved name"                                                                                                                                 |
| E6  | `refused at set-up` | A module action is named like a collection of its module, or two routes share method and path.             | The problem `routeConflict` that names the path and the `rest.path` hint; the second route is dropped. | [check.test.ts](../../test/check.test.ts): "a module action named like a collection is a route conflict naming rest.path"; [check.test.ts](../../test/check.test.ts): "two actions on one method and path conflict, and rest.path resolves it" |
| E7  | `refused at set-up` | Two actions share an operation id, two references share a schema name, or two entities share a collection. | The problem `nameCollision` that names the clash and the hint that resolves it.                        | [check.test.ts](../../test/check.test.ts): "two actions with one operation id collide, and the message names the hint that resolves it"; [check.test.ts](../../test/check.test.ts): "schema names that two references share collide"           |
| E8  | `ok`                | No check finds a problem.                                                                                  | An empty list: the surface is accepted.                                                                | [check.test.ts](../../test/check.test.ts): "the library surface projects cleanly"                                                                                                                                                              |

<!-- src: packages/transport-rest/src/check/unsupported-shapes.ts:5-42, packages/transport-rest/src/build-route-table.ts:147-214, packages/transport-rest/src/check/name-collisions.ts:56-111, packages/transport-rest/test/check.test.ts:287, packages/transport-rest/test/extras-mount.test.ts:33, packages/transport-rest/test/check.test.ts:227, packages/transport-rest/test/check.test.ts:98, packages/transport-rest/test/check.test.ts:113, packages/transport-rest/test/check.test.ts:19, packages/transport-rest/test/check.test.ts:265, packages/transport-rest/test/check.test.ts:15 -->

## Steps

- **S1** The check runs over every action and returns every problem, never only the first. Mount refuses the first one.
- **S4** The order is fixed: unsupported shapes and unknown errors, then the route table's own problems (cookie names, reserved names, route conflicts), then name collisions. The same surface gives the same list in the same order.
- **S5** The reserved names are `get`, `query`, `changes`, `query-changes`, `set`, `watch`, `history` and `restore`.
- **S7** Operation ids are the camel-cased action id plus a suffix for a second route of one action. Under `3.1` a clash on a `Query` operation id is not reported; under `3.2` it is. A hidden action (`rest.expose` is `false`) takes part in no clash.

<!-- src: packages/transport-rest/src/check/check-rest-surface.ts:12-21, packages/transport-rest/src/build-route-table.ts:10-19, packages/transport-rest/src/check/name-collisions.ts:63-81, packages/transport-rest/test/check.test.ts:68, packages/transport-rest/test/check.test.ts:84, packages/transport-rest/test/check.test.ts:305 -->

## Settings and limits

- Static option `openapi`: `3.1` or `3.2`, default `3.1`; it decides which operation ids exist.

<!-- src: packages/transport-rest/src/rest-static-options.ts:2-6, packages/transport-rest/test/check.test.ts:68 -->

## Where to go next

- [Mount the REST transport](mount-the-rest-transport.md): the mount refuses the first problem.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
