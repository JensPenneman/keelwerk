# Decision register

Date: 2026-10-23 (updated 2026-10-24; the M0 spike outcomes of section M, the M1 plan gaps of section N and the M1 follow-ups of section O added 2026-11-04; the M1 follow-ups of section P added 2026-11-05; the decisions of 2026-11-10 in section Q; the M2 follow-ups of section R added 2026-11-19). Status: open. This register lists every open question of the architecture in
one place, numbered, so that Jens can answer them one by one in conversation. Each answer is
recorded here with its date and the section or ADR that applies it. The questions come from
[architecture.md](architecture.md) section 26 (decision points, spike questions, questions by
area), plus the lead's own flags and the points raised by the addendum 3 designs.

How to answer: by number and letter, for example `1a 5a 20b`. The starred option (★) is the
recommendation the specification currently assumes; a question left unanswered keeps the star.
When a question needs more context, the lead briefs it from the architecture in conversation
(the relevant sections are quoted and explained); nobody has to read the whole specification.

Status values: `open`, `decided <date>` (with the answer), `applied` (with the section or ADR).

## A. Decision points (architecture.md section 26.1)

1. **Runtime module selection.** How does a backend get its modules? a) ★ from the apps compiled
   into the deployment, with per-backend variation through module configuration and feature
   flags; b) toggled per backend at runtime, with types that cannot follow the selection.
   Status: applied (sections 4.5 and 26). Decided 2026-10-25: **a**, the compiled catalogue; condition from Jens: development always
   has the full, exact types of the app being built (section 4.5 guarantees it per app).
2. **Toggling with requirements.** A module can only be switched off together with the modules
   that `require` it. a) ★ accept; keep hard dependencies for genuine needs; b) make every
   dependency optional and type every cross-module access as possibly absent. Status: applied (sections 5.2 and 26). Decided 2026-10-25: **a**, hard dependencies stay; a module switches off together with
   its dependants.
3. **DSL shape.** a) ★ builder chain whose callbacks receive typed contexts (Hono, Elysia, Better
   Auth style); b) one object literal with a hand-written context type on every handler.
   Status: applied (decided 2026-10-24: **b**, always object literals, no builder chain).
   Consequence: a module is a manifest literal (id, dependencies, config, entities) plus a module
   literal that lists its parts; action files import the manifest and their entity, so handlers
   are typed without a chain. Applied as the module base (`defineModuleBase`), parts typed against
   it and the module literal (`defineModule(base, { ... })`) in architecture.md sections 4.1, 4.3
   to 4.5, 4.7, 5.3 to 5.6, 7.2, 7.6, 7.7, 9.5, 13.9, 17 and 23.5, ADRs 0003, 0004, 0015, 0021,
   0023 and 0024, and api-sketch.ts.
4. **Data access inside handlers.** a) ★ module authority, with an explicit `forCaller()` for
   caller-scoped reads; b) caller authority by default with typed grants per action. Status:
   applied (decided 2026-10-24: **a**, module authority with explicit `forCaller()`, plus the
   shape-stage check of every entity row leaving the invoker against the caller's plan;
   development: error; production: dropped and logged). Applied in architecture.md section 8.4
   (code `core.row_outside_plan`, section 10) and ADR 0005.
5. **Deny rules.** a) ★ allow and deny, deny requiring a reason; b) allow-only with `unless`
   conditions. Status: applied (decided 2026-10-24: **a**, allow and deny rules, deny requiring a
   reason, default deny): architecture.md section 8.2 as written, ADR 0005.
6. **Job queue.** a) ★ a kernel queue over every data adapter's job store (works on MySQL,
   SQLite, PGlite and in memory); b) pg-boss on PostgreSQL only. Status: decided 2026-10-26: **a**, the kernel queue over every adapter's job store (as section 9.5
   and ADR 0025 specify); applied.
7. **Personal data in state tables.** a) ★ plaintext state tables with crypto-shredding of the
   chain; b) encrypted state columns with blind indexes. Status: applied (section 14.7.9, ADR 0027). Decided 2026-10-25: **b**, personal fields encrypted in the state tables as well (blind
   indexes and whatever else the research finds), with a research mandate from Jens: an agent
   investigates searching, filtering, ordering, uniqueness and full-text search over encrypted
   personal data (mail search included) and designs the operator support matrix. Designed 2026-10-25:
   docs/research/encrypted-queries.md, architecture section 14.7.9, ADR 0027; its
   decision points are questions 65 to 72.
8. **Operational buffer defaults** (transient change records 7 days, receipts 24 hours, inactive
   sync clients 90 days, without an adopted rule). a) ★ accept; b) the operator must adopt even
   these. Status: applied (decided 2026-10-24: **a** for the three buffers). Jens's underlying
   requirement: point-in-time recovery far back, with configurable retention of the change
   history. Already covered by the chain (every change is an event with the changed fields and
   their before-images; history is kept forever until a `compactHistory` rule per entity or module
   folds events older than a configurable horizon into a snapshot). Addition: `asOf` on the
   generated `get` and `history` reads of chain entities, so a row can be read as it was at a
   moment in time. Receipts stay idempotency bookkeeping (24 hours); the event already records the
   command id, actor and causation. Applied in architecture.md sections 6.7, 14.7.1 (an `asOf`
   before the compaction horizon is `not_found`, `core.history_compacted`) and 14.8.1.
9. **Offline multi-actor sync timing.** a) ★ M8, after the mail server; b) earlier. Status: decided 2026-10-26: **a**, M8 after the mail server (Jens delegated the pick to the lead);
   applied (roadmap). M8 is M6 since the reorder of 2026-10-28 (roadmap section 6).
10. **Before-images** in every event from M1. a) ★ yes; b) no. Status: decided 2026-10-26: **a**, before-images from M1; applied (section 15.1).
11. **Collaborative fields.** a) ★ Loro documents from the first app that declares one; b) plain
    values until M9, then migrate. Status: decided 2026-10-26: **a**, Loro documents from the first declaring app; applied
    (section 15.3). M9 is M7 since the reorder of 2026-10-28 (roadmap section 6).
12. **MySQL.** a) ★ keep it (M7) and recommend PostgreSQL for multi-tenant production; b) drop it.
    Status: decided 2026-10-26: **a**, keep MySQL, with a sharpened rule (brief addendum 5): the
    framework is datastore-agnostic; a datastore's features never influence application code or
    whether an app can run; every adapter capability has a kernel fallback with a visible cost
    (doctor reports the fallbacks in use); `connect` refuses only a declared raw-SQL dialect mismatch.
    To apply: sections 14.3.3 (capabilities become accelerations with fallbacks), 14.3.8 (the SQL
    hatch declares its dialect and non-portability), 12, 26; ADR 0006. See section K. M7 is M5 since
    the reorder of 2026-10-28 (roadmap section 6).
13. **Drizzle.** a) ★ wait for Drizzle 1.0 and import existing schemas with
    `keelwerk db introspect --drizzle`; b) build a Drizzle-based adapter now on 0.45.
    Status: decided 2026-10-26: **a**, and lowered: Drizzle was a passing thought, not a requirement;
    no Drizzle-backed adapter, and the schema import stays an optional later convenience (roadmap M7
    'Later'). The brief's mention of Drizzle is read as "any ORM-defined schema can be imported", not
    as a required integration. To apply: section 14.3.7, roadmap M7; see section K.
14. **External tables.** a) ★ introspected entity definitions with drift checks; b) declaration
    files generated from live introspection. Status: decided 2026-10-26: **a**, introspected entity definitions with drift checks; applied
    (section 14.8.4).
15. **oRPC beside tRPC.** a) ★ defer; b) include in the first release. Status: decided 2026-10-26: **b**, include oRPC in the first release (Jens is curious about its
    implementation and quality despite its age). To apply: section 16 (an oRPC transport subsection
    beside tRPC, same conformance suite), ADR 0011 (reverse 'oRPC deferred'), section 22 package
    list (`transport-orpc` already listed), roadmap M2; see section K.
16. **CLI namespace.** a) ★ action commands at the top level with 34 reserved names (`fleet` included) (29 plus
    `flags`, `new`, `rollout` and `surface` from addendum 3); b) under a verb (`keelwerk run
    <module> ...`). Status: decided 2026-10-26: **b**, action commands under a verb; no name is ever reserved because of
    an integration, plugin or module. Verb to confirm (question 81). To apply: sections 16.9.3
    (no reserved module ids), 16.9.7, 23 (scaffold docs), ADR 0013; question 62 becomes pure naming;
    see section K.
17. **Operator impersonation** (`keelwerk explain --as <principal>`). a) ★ evaluate everywhere,
    execute only in development; b) also execute in production, logged. Status: decided 2026-10-26: **a**, evaluate everywhere, execute only in development; applied
    (section 16.9).
18. **Protobuf field tags.** a) ★ allocate from day one; b) when the Connect transport arrives.
    Status: decided 2026-10-26: **a**, tags allocated from day one; applied (sections 4.2, 6.2).
19. **Instants.** a) ★ `Date` now behind `field.instant()`, `Temporal.Instant` once Node 26 is
    the baseline; b) Temporal with a polyfill from the start. Status: decided 2026-10-26: **b**, Temporal from the start; with the Node 26 baseline of 28a no
    polyfill is needed (verified 2026-10-27: Node 26.12.1 has `Temporal` natively). To apply: sections 4.2 (`field.instant()` is `Temporal.Instant`, `field.date()` a
    `Temporal.PlainDate`, `field.timeZone()`), 6.4, 7.9 (the fixed clock is a Temporal.Instant), 13.2
    (polyfill package and version, verified), Appendix A; see section K.
20. **Licence.** a) ★ Apache-2.0; b) MIT. Due before the repository becomes public. Status: decided 2026-10-27: **FSL-1.1-ALv2** (option a of the researched set; Functional Source License, Version 1.1, Apache-2.0
    Future License), Licensor Jens Penneman; LICENSE.md added to the repository; applied (section 22,
    README).
21. **Outbound mail from the home connection.** a) ★ relay through an external host first (direct
    delivery is built anyway); b) a second keelwerk process with the `smtp-out`
    capability on a host with a clean address; c) direct delivery from home. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
22. **IMAP.** a) ★ an own IMAP listener after JMAP (M6); b) JMAP only; c) an external IMAP server
    with its own storage. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
23. **Launchway compatibility.** a) ★ a compatibility transport for agent protocol v1 plus the
    generated API for the UI; b) keep the `/api/v1` paths through hints; c) a clean break.
    Status: decided 2026-10-26: **c**, a clean break at M3: new agent protocol (the agent as external
    performer, 80a) and new UI ship together; no v1 compatibility transport, no legacy paths. To apply:
    sections 17.3.4, 17.5, 18 (protocol majors start at the new protocol), roadmap M3 exit criteria
    (agents are redeployed, not kept); see section K.
24. **Edge configuration.** a) ★ through the edge node's agent; b) a shared admin socket with a
    process on the edge host. Status: decided 2026-10-26: **a**, through the edge node's agent (an effect performed by the agent);
    applied (section 17.3.7), with the provider contract of 82a.
25. **Node ownership.** a) ★ tenant-owned nodes in the first release; b) operator-run shared
    pools (needs container isolation on shared Docker hosts). Status: decided 2026-10-27: **a**, tenant-owned nodes; applied (section 17.3).
26. **A separate domain for untrusted apps and previews.** a) ★ a separate registrable domain;
    b) subdomains of jenspenneman.com with cookie hardening only. Status: decided 2026-10-27: **b** for now, subdomains of jenspenneman.com with cookie hardening (no
    extra spending); a separate domain stays the recommended future step and must remain a
    configuration change (the preview base domain is a setting). To apply: section 17.5.2 (the
    separate domain becomes 'recommended, not required'; the hardening list is mandatory); see section K.
27. **Ledger and control store at home.** a) ★ two PostgreSQL instances plus the ledger file;
    b) one instance plus the ledger file. Status: decided 2026-10-27: **a**, two PostgreSQL instances plus the ledger file; applied
    (section 17.5.2).
## B. Lead's own flags (not in section 26)

28. **Toolchain baseline.** a) ★ TypeScript 7.0 and Node 24 type stripping (no decorators, no
    enums, `.ts` import extensions, no build step for sources); b) TypeScript 5.9/6 with a build
    step and no syntax restrictions. Status: decided 2026-10-27: **a**, with the baseline raised: always the latest and greatest, so
    TypeScript 7 and **Node 26** (26.12.1 released 2026-10-21; LTS promotion due the last week of
    October 2026) with type stripping; the baseline follows each new major; older runtimes or APIs
    come back only through explicit backfills or polyfills. To apply: sections 13.2, 13.3, 22 and
    Appendix A (Node 26 baseline, engines field); Node 26 ships Temporal natively, so 19b needs no polyfill;
    see section K.
    Amendment 2026-11-18 (Jens), dependency age: below 1.0.0 every dependency is an exact pin at its
    newest release, with no minimum age; pnpm's one-day install-time hold stays as a guard and
    Dependabot's cooldown is one day. From 1.0.0 an exact release at least two weeks old is pinned.
    TypeScript 7 everywhere, in the development phase too.
29. **History default.** a) ★ `history: 'chain'` for every entity, opt-out with a reason;
    b) `history: 'state'` by default, opt-in per entity. Status: decided 2026-10-27: **a**, `chain` by default, `state` opt-out with a reason; applied
    (section 6.6).
30. **SQL family.** a) ★ Kysely underneath the SQL adapters; b) Drizzle underneath (overlaps
    with 13). Status: decided 2026-10-26: **a**, Kysely as internal plumbing of the SQL adapters, never visible to
    app code; applied (section 14.3).
## C. Spike questions (section 26.2; answers optional, the M0 spike decides the rest)

31. **Composition error form.** a) ★ the `Check` property form (missing property with a literal
    type); b) a rest-parameter form, if it reads better in the editor. Status: decided 2026-10-27: **a**, the `Check` property form; the spike may still report if the
    rest-parameter form reads better. Applied (section 4.7). Confirmed by the spike 2026-11-04: the
    rest-parameter form only says "Expected 2 arguments, but got 1." (entry 108).
32. **Optional modules in `ctx.data`.** a) ★ `| undefined`; b) a `Maybe` object with
    `.ifPresent()`. Status: decided 2026-10-27: **b** for now (Jens: not sold yet), a `Maybe`-style accessor for optional
    modules; to be revisited after the M0 spike writes the auth module against it. To apply: sections
    3.4, 7.6, 7.9.3 (the accessor must compose with `yield*`: `yield* ctx.load.accounts.ifPresent(a =>
    a.profile.byId(id))` answering `Profile | undefined`), 26.2; see section K. Confirmed by the spike
    2026-11-04: it composes with `yield*` and `ctx.all` at the cost of `| undefined`; the accessor
    gets a short named type per module so its error message stays short (entry 108).
## D. Questions by area (section 26.3)

Data:

33. **Mail partitions and search.** Which mail entities declare `partition: 'accountId'` beyond
    `email` and `mailboxEntry`; must mail search work on SQLite (fts5) or only on PostgreSQL?
    a) ★ PostgreSQL only for mail search; partitions decided per entity in M4. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
34. **Clock-skew bound for offline clients.** a) ★ 5 minutes; b) another value. Status: decided 2026-10-27: **a**, 5 minutes; applied (section 15.3).
35. **Hash-chain anchoring.** Anchor chain heads outside the database later? a) ★ not in the
    first releases; revisit with the audit module. Status: decided 2026-10-27: **b**, chain heads anchored from the start: per scope, the latest head
    (position, hash) is appended to the deployment's ledger sinks (the ledger file and later sinks) at
    a configurable cadence (default every commit batch of the notifier, at most once per second per
    scope), and `keelwerk db verify` compares heads with the anchors. To apply: sections 15.1.8,
    14.7.6, 17.5.2, 16.9 (verify), ADR 0007; see section K.
36. **GraphQL for operator work.** a) ★ operator work stays on the invocation protocol and the
    CLI; b) also an operator GraphQL schema at the operator endpoint. Status: decided 2026-10-27: **a**, operator work on the invocation protocol and the CLI; applied
    (section 16.8).
37. **GraphQL operation limits.** a) ★ own validation rules; b) depend on graphql-armor (last
    published 2025-12-29). Status: decided 2026-10-27: **a**, own validation rules, with a first rule from Jens: an entity type
    never appears twice on one selection path (no `project -> deployments -> project -> ...`); related
    data is selected at the highest level where it is needed, or in a separate query. Siblings of the
    same type at one level stay allowed. Applies to GraphQL selections and to REST `include`
    expansions alike; configurable per backend; may change once the implementation goes deeper. To
    apply: sections 16.4 (includes) and 16.5 (GraphQL rules: depth, aliases, batch, cost from the
    surface, plus the no-repeat rule); see section K.
38. **Blob uploads.** a) ★ resumable uploads plus JMAP's upload endpoint, designed with ADR 0020
    (M4); b) multipart only. Status: decided 2026-10-27: **a**, resumable uploads (JMAP's upload endpoint when mail comes);
    designed with ADR 0020.
39. **Connect transport.** When is the runtime-descriptor spike scheduled? a) ★ after M6, with
    the Connect transport; b) earlier. Status: decided 2026-10-27: **a**, with the Connect transport, after M3 (mail parked); applied
    (roadmap, later milestones).
40. **ACME client.** a) ★ a small own client on `node:crypto` and `fetch` (RFC 8555 DNS-01 only);
    b) `acme-client` 5.4.0 (no commit since 2024-07-17); c) the `@certd/acme-client` fork.
    Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
41. **Home connection probes.** Are inbound 25, 465, 587 and 993 and outbound 25 open, and does
    Docker Desktop keep client source addresses? a) ★ the lead probes from LVJ before M4;
    b) Jens knows the provider's policy. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
42. **Shared mailboxes.** a) ★ one owner per mail account in the first release; b) account
    sharing (RFC 9670) from the start. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
43. **Sieve.** a) ★ only the JMAP vacation response in the first release; b) Sieve and
    ManageSieve from the start. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
44. **Webmail before a UI exists.** a) ★ a third-party JMAP web client is acceptable; b) no
    webmail until keelwerk has its own UI. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
45. **One login for Launchway and mail.** a) ★ separate realms per tenant first, an OpenID
    Connect provider module later; b) the provider module from the start. Status: decided 2026-10-27: **a**, separate realms by default, an optional OpenID Connect provider
    module later; applied (section 17.2, roadmap 'Further').
46. **DMARC rollout.** a) ★ `p=none` with reports, then `quarantine`, then `reject` after a clean
    month; b) `reject` from the start. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
47. **Retention defaults.** 30 days for Trash, Junk and archived mail, 30 days for deployment
    logs, 7 days for closed previews, 90 days for delivery attempts. a) ★ accept; b) other
    values. Status: decided 2026-10-27: **c**, keep all data forever (deployment records, logs, preview
    records, analytics later; Jens wants to look back in five years); no purge suggestions for
    Launchway data. Only runtime artefacts are reclaimed: the containers, images, volumes and build
    caches of a closed preview or a superseded deployment go, their rows, events and logs stay. Mail
    suggestions parked. To apply: sections 14.7.1 (no suggested rules for Launchway entities),
    17.3.6 (preview teardown reclaims runtime only), roadmap M3; see section K.
48. **Where Launchway's modules live.** a) ★ `examples/launchway` in this repository until the
    framework is public, then the Launchway repository; b) the Launchway repository from the
    start. Status: decided 2026-10-27: **c**, neither: every app built on keelwerk lives in its own
    repository and depends only on the published packages (never on the keelwerk repository); the
    keelwerk repository keeps a minimal example app for its own CI. Rules from Jens: nothing is
    sequential (apps are rebuilt while the framework grows, on 0.x pre-releases pinned to exact
    versions); the framework and every app stay in beta until Jens, and only Jens, declares them
    stable; Trail is rebuilt first, Launchway second; the design documents are public from the
    start, with the licence applied from the first commit. To apply: roadmap (M3 Trail in its own
    repository, M4 Launchway in its own repository, mail parked after; a 'beta' section), sections
    17 (Launchway modules no longer under examples/), 22, 24, README; see section K.
49. **Outbound webhooks.** a) ★ part of Launchway's first keelwerk release (M3, now M4); b) later.
    Status: decided 2026-10-27: **a**, outbound webhooks ship with Launchway's rebuild (M4 after the
    reorder); applied (roadmap).
## E. Addendum 4 (2026-10-24): pure functions

50. **How strict is "pure"?** a) strict functional core: handlers never perform effects; commands
    declare or yield what to load and return events plus effect descriptions, queries return a
    query description, only the kernel, adapters, transports and listeners are imperative;
    b) pragmatic: handlers receive a context parameter and call its capabilities (data, invoke,
    egress) directly, with no globals, no module-level state, no ambient context and no
    environment reads outside the deployment file, enforced by lint; c) ★ split: a) for everything
    that decides (commands, reactions, process managers, policies, flag rules, version transforms,
    merge rules), b) for queries, services wrapping external systems, adapters, transports and
    listeners, with b)'s bans everywhere. Status: applied (section 7.9, ADR 0026, api-sketch.ts; questions 73 to 80 hold its open choices). Decided 2026-10-25: **a**, fully strict, c) kept as the fallback if a) becomes a burden in
    practice. Jens's motivation: trace every cause and effect, and rebuild the database and a full
    logbook from them. Consequences to design (next agent pass): handlers never perform effects;
    commands yield load requests and return events plus effect descriptions; queries return query
    descriptions; effects are executed by the kernel and recorded with their outcome, linked to the
    event and command that caused them; imperative code exists only in the kernel, adapters,
    transports, listeners and declared effect executors. To apply: sections 4.3, 7.3, 7.6, 8.4, 9.2,
    the layout section, api-sketch.ts, ADR 0004; new ADR 0026.
    Reopened and confirmed 2026-10-28 (Jens: keep a). Ergonomic variant to test in the M0 spike:
    no separate `prepare` member; `decide` may perform inline effects only before its first load,
    the kernel opens the unit at the first load and refuses later inline effects with a clear error.
## F. Addendum 3 (2026-10-23): versioning, rollouts, flags and project layout

The designs landed on 2026-10-24 as architecture.md sections 18 to 20 and 23 (ADRs 0021 to 0024);
section 26.1 lists the same points under the same numbers. The jobs, nodes and autoscaling design
(section 21) is still in progress.

Versioning, rollouts and flags:

51. **Where flags live.** Where do feature flags live? a) ★ framework core: `defineFlag`, typed
    `ctx.flags`, gates and provenance, with experiments as an optional module
    (`@keelwerk/module-experiments`), because flags are needed in rules, `admit`, transports,
    jobs and the kernel's own rollouts, and only the core reaches all of them; b) a flags module
    that other modules require or list as optional; c) only in the apps built on the framework.
    Status: decided 2026-10-28: **a**, flags in the framework core, experiments as a module; applied
    (section 20, ADR 0023).
52. **API version naming.** How are app API versions named and served? a) ★ dated versions pinned
    per request, credential, tenant and backend, served from one head by version-change
    transforms; integer majors only for wire protocols; b) integer majors per app (v1, v2) in a
    header, each major a separate surface; c) no versions: continuous evolution with deprecation
    only. Status: decided 2026-10-28: **a**, dated API versions with version-change transforms; applied
    (section 18, ADR 0021).
53. **Support window.** How long must an API version stay supported? a) ★ at least 12 months after
    a newer one exists, then retirement only after its sunset and 30 days of zero use (or a logged
    `--force`); for a personal deployment the usage counters matter more than the calendar; b) 24
    months, as GitHub promises; c) until usage reaches zero, however long that takes. Status: decided 2026-10-28: **12 months of deprecation, then support is dropped**, without the
    zero-use condition: a version is marked deprecated the day a newer one exists, its sunset is 12
    months later, and after the sunset it is retired regardless of use (clients get
    `core.api_version_retired`); usage counters stay as information. To apply: section 18.6, ADR 0021;
    see section K.
54. **Automatic finalization.** Is finalization of a rollout automatic? a) ★ automatic once every
    live process has run the target revision for a 600-second grace period, with a manual mode per
    deployment; contract steps stay manual because they destroy data; b) always manual
    (`keelwerk rollout finalize`). Status: decided 2026-10-28: **a**, automatic finalization after the grace period, contract steps
    manual; applied (section 19, ADR 0022).
55. **Field renames in production.** How are field renames handled in production? a) ★ keep the
    physical column recorded in the snapshot (a logical rename, no DDL); type changes and splits
    use the gated add, dual write, backfill and contract procedure; b) rename the column through
    add, dual write, backfill and drop. Status: decided 2026-10-28: **b**, a rename renames the column through expand (add the new column),
    dual write during the rollout, backfill, and contract (drop the old column), gated by
    finalization like every other contract step; physical names always equal the derived names.
    To apply: sections 14.4.2, 14.6.2, 14.6.4, 19 (the 'renamed fields keep their column' rule is
    reversed), ADR 0022; see section K.
56. **Mail listeners during upgrades.** How do the mail listeners survive upgrades on the home
    server? a) ★ their own container (a named process of gap G9), replaced by stop and start in
    seconds: SMTP senders retry and IMAP clients reconnect, and the HTTP container rolls blue-green
    behind Caddy; b) a TCP proxy in front that drains connections (no drops, one more component);
    c) keep them in the single keelwerk container and accept a restart. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
57. **Experiment statistics.** Which statistics does the first experiments module offer? a) ★
    fixed-horizon frequentist tests (two-proportion z-test, Welch's t-test, 95 % intervals) with a
    planned-size gate and a sample-ratio check; Bayesian, CUPED and sequential tests later, each
    with its own validation; b) Bayesian analysis from the start; c) sequential testing from the
    start; d) no analysis: export counts only. Status: decided 2026-10-28: **a**, fixed-horizon frequentist tests first; applied (section 20.8).
58. **File naming.** What case do file and directory names use, given that every file is named
    after its export? a) ★ kebab-case derived from the export by `kebab()` of architecture.md
    section 16.4.1 (`changePassword` -> `change-password.ts`): it matches module ids, CLI routes
    and REST paths and is safe on case-insensitive file systems; the file-to-export check runs in
    `keelwerk doctor`'s layout pass until a Biome JavaScript plugin can do it in the editor;
    b) the identifier's own case (`changePassword.ts`), which Biome 2.5.15 checks in the editor
    with `useFilenamingConvention` `filenameCases: ["export"]`; paths then mix kebab module
    directories with camelCase files, and case-only renames can slip past git on macOS and
    Windows. Status: decided 2026-10-28: **a**, kebab-case derived from the export; applied (section 23, ADR 0024).
59. **Module assembly.** How do a module's part files become the module value? a) ★ explicit:
    `base.ts` holds the module base and parts are typed against it through the part functions
    (`defineCommand(base, ...)` and the others); `module.ts` imports every part and mounts it in the
    module literal; scaffolds insert the import and the entry; no generator sits in the type path,
    and the API name is set in code; b) generated: `keelwerk generate` writes
    `module.generated.ts` from the directory conventions, and `generate --check` catches drift in
    CI; nothing needs registering by hand, but the types are stale until the generator runs and a
    file's path decides its action reference. Status: decided 2026-10-28: **b**, a generated manifest: `keelwerk generate` (and the dev server on
    every file change) writes `module.generated.ts`, a module literal assembled from the directory
    conventions (3b still holds: it is a literal, only written by a tool); `generate --check` fails CI
    on drift; an action's reference comes from its file name and its directory (entity or module
    mount), so moving a file changes the reference and `surface diff` reports it as breaking.
    `base.ts` stays hand-written. To apply: sections 23.5 to 23.9, 13.1 (generated files), 13.8,
    ADR 0024; question 61 becomes moot; see section K.
60. **Policy granularity.** How are authorization rules split into files? a) ★ one policy file per
    entity or module-level action (`policies/<target>.ts` exporting `<target>Policy`), holding all
    rules for that target so allows and denies are reviewed together; b) one rule per file
    (`policies/<entity>/<rule-id>.ts`), so the file name equals the rule id; many small files, and
    name clashes in `module.ts` need aliases. Status: decided 2026-10-28: **b**, one rule per file (`policies/<target>/<rule-id>.ts`, the file name
    is the rule id); the generated manifest merges them as a set (order-independent by 5a).
    To apply: sections 23.2, 23.5, 8.1 (rule ids derive from path), ADR 0024; see section K.
61. **Scaffold edits.** May scaffolds edit TypeScript sources? Section 16.9.8 used to say they never
    do. a) ★ narrow edits of assembly files only: scaffolds insert one import and one entry into
    the matching key of one assembly file (`base.ts`, `module.ts`, `app.ts` or `modules.ts`),
    refuse any file not in the canonical shape and print the lines instead, and offer `--dry-run`;
    b) keep the earlier rule: scaffolds only print the two lines for the author to paste.
    Status: closed 2026-10-28 by 59b: scaffolds create files only and never edit sources; the
    generated manifest does the wiring.
## G. Jobs, nodes and autoscaling (designed 2026-10-25; decision 6 above is the main choice)

62. **Fleet command name.** Launchway already has a module `nodes`, so the framework's command group
    for nodes, processes and scaling needs another name. a) ★ `keelwerk fleet` (list, show, watch,
    cordon, uncordon, drain, probe, forget, scale ...), one more reserved name (34); b) `keelwerk
    nodes` and rename Launchway's module; c) `keelwerk x nodes` until the next major. Status: decided 2026-10-28: **a**, `keelwerk fleet`; applied (sections 16.9, 21).
63. **When automatic scaling ships.** a) ★ M3: the scaler as a pure plan with the static provider
    (recommendations in `keelwerk fleet scale status`); M5: the opt-in docker provider for extra
    workers; b) the docker provider already in M3; c) recommendations only until a Kubernetes or
    cloud provider exists. Status: decided 2026-10-28: **a**, scaler with the static provider first, the docker provider one
    milestone later; Jens wants a Kubernetes (or similar) provider in the future, so the
    `nodeProviders` contract stays the only coupling and the roadmap keeps the Kubernetes provider
    as a named later milestone; applied (section 21, roadmap). Since the reorder of 2026-10-28 the
    scaler ships in M4 (Launchway's rebuild) and the docker provider in M5 (roadmap section 6).
64. **Docker provider on the home server.** The Docker engine is root on that host. a) ★ opt-in per
    deployment, held only by the scaler's named process, through a socket proxy limited to container
    create, start, stop, inspect and list; b) never: extra workers are started by hand; c) on by
    default. Status: decided 2026-10-28: **a**, opt-in, scaler-only, through a verb-limited socket proxy; applied
    (section 21.5).
## H. Encrypted personal data and queries (designed 2026-10-25, decision 7b)

65. **Equality index by default?** When does a personal field get its blind index? a) ★ only where a
    lookup is declared (`.unique()`, `.index()`, an entity index or `queries: ['eq']`); other
    personal fields support `isNull` only; b) every scalar personal field gets one, opt-out with
    `queries: []`. Status: decided 2026-10-28: **a**, blind indexes only where a lookup is declared; applied
    (section 14.7.9).
66. **Default normaliser for personal strings.** a) ★ NFC (composed and decomposed accents compare
    equal); e-mail fields declare `normalize: 'email'`, which makes uniqueness case-insensitive;
    b) exact code points; c) caseless by default. Status: decided 2026-10-28: **a**, NFC by default, `email` for e-mail fields; applied (section 14.7.9).
67. **Server-side mail search over personal text.** a) ★ a per-account keyed token index over
    subject, addresses and bodies (`search: 'full'`, switchable to `'headers'` or `'off'` per
    backend); b) headers only, bodies by bounded scans; c) no server-side search until keelwerk
    has its own client. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
68. **Mail search matching.** a) ★ word and stem matching for JMAP and IMAP (a documented deviation
    from IMAP's substring rule); b) exact substring through scans, only for mailboxes within the
    scan limit. Status: parked 2026-10-26: Jens defers the mail server until he has a stable, permanent deployment
    option; the design stays in the architecture, the decision waits.
69. **Ordering and ranges on personal fields.** a) ★ bounded scans only until M7, then
    order-revealing encryption tokens on PostgreSQL as an opt-in with a doctor warning; b) never,
    bounded scans only; c) an order-preserving encoding on every adapter now (more leakage).
    Status: decided 2026-10-28: **a**, bounded scans first, ORE tokens later as an opt-in on PostgreSQL;
    applied (section 14.7.9, roadmap). M7 is M5 since the reorder of 2026-10-28 (roadmap section 6).
70. **Key scope of search indexes.** a) ★ per data subject (the mailbox owner): tags of different
    accounts never match, erasure destroys the key; b) per tenant: operator search across accounts,
    but tags link words across accounts. Status: decided 2026-10-28: **a**, per data subject; applied (section 14.7.9).
71. **Bounded scans (unseal and evaluate in memory).** a) ★ custom queries only, with an explicit
    limit (default 2,000; adapter maximum, proposed 10,000 on PostgreSQL); b) also generated queries
    over transports, with a per-entity limit; c) nowhere. Status: decided 2026-10-28: **a**, bounded scans in custom queries only, explicit limit, never
    through transports; applied (section 14.7.9).
72. **Substring search defaults.** a) ★ trigram tags truncated to 12 bits, operands of at least 3
    characters, only fields with `maxLength` of at most 1,024; b) 16-bit tags (fewer false matches,
    sharper statistics for a thief); c) no `contains` on personal fields, word search only.
    Status: decided 2026-10-28: **a**, 12-bit trigram tags, 3-character minimum, fields up to 1,024
    characters; applied (section 14.7.9).
## I. Pure handlers and the effect interpreter (designed 2026-10-25, decision 50a)

73. **How a handler gets its data.** a) ★ generators: `decide`, `read` and `react` yield typed
    requests with `yield*`; dependent loads compose by delegation; plain functions stay allowed
    for handlers that need nothing; `ctx.all` batches parallel loads; b) declared loads: a
    `load(input, ctx)` member returns named load descriptions answered before `decide`, which
    becomes a plain function of (input, loaded, ctx), with a second stage for dependent loads;
    c) both, declared loads as the common form and generators only for dependent loads.
    Status: decided 2026-10-28: **a**, generators with `yield*`; applied (section 7.9.2, ADR 0026).
74. **Inline effects in `prepare`.** May a sync command call outside and wait for the answer?
    a) ★ yes, restricted: only in `prepare` of sync commands, only executors marked `inline` that
    need no capability, at most 30 seconds, no retries, recorded before and after (needed by OAuth
    and OpenID Connect logins, GitHub's manifest conversion, "test SMTP connection"); b) no, every
    effect is deferred and interactive flows become two steps. Status: decided 2026-10-28: **a**, with a reservation: Jens is not sold on the phase restrictions
    (`prepare`, `decide`, ...). They follow from 50a (no transaction waits on the network, every
    effect recorded); the M0 spike and the Trail rebuild test their ergonomics, and the split model
    of 50c stays the agreed fallback if they hurt. Applied (section 7.9.4, ADR 0026).
75. **Who retries outside calls.** a) ★ the rule: executor retries only for failures without
    domain meaning (lost lease, refused connection, 429 or 5xx honouring the idempotency key);
    everything with domain meaning, mail delivery included, is a state machine with timers and one
    effect per attempt; b) executor retries for everything, mail included; c) no executor retries
    at all. Status: decided 2026-10-28: **a**, executors retry mechanical failures, modules decide on answers
    with domain meaning; applied (section 7.9.5, ADR 0026).
76. **Logging inside pure handlers.** a) ★ `ctx.log` and `ctx.trace` stay write-only capabilities
    (return nothing, cannot influence a result, not part of the logbook); b) logs as returned or
    yielded values; c) no logging in handlers, the kernel logs decisions and effects itself.
    Status: decided 2026-10-28: **a**, write-only log and trace capabilities; applied (section 7.9.7).
77. **Clock, ids and randomness.** a) ★ the clock is the invocation's fixed time (equal to the
    events' `recordedAt`); ids and random values are yielded requests recorded in the decision
    record; b) all three recorded requests, each `now()` a fresh reading; c) all three derived from
    a recorded per-invocation seed (Restate's approach). Status: decided 2026-10-28: **a**, fixed clock per invocation, ids and random values as recorded
    requests; applied (section 7.9.3).
78. **Where effect records live.** a) ★ in the chain: one `core.effect` stream per effect
    (requested, settled), positioned and hashed with the scope's other events, attempts as stream
    records kept 90 days; b) a separate `kw_effects` table per namespace with its own retention,
    not hashed. Status: decided 2026-10-28: **a**, effect records in the chain (`core.effect` streams); applied
    (section 7.9.6). Note from 47c: attempt records are kept, not purged after 90 days, unless Jens
    adopts a rule; see section K.
79. **Command inputs in the logbook.** a) digest only (the receipt's fingerprint); b) ★ digest by
    default plus sealed inputs for actions that opt in (`trace: { input: 'sealed', retention }`),
    personal fields under the subject's key; c) sealed inputs for every command. Status: decided 2026-10-28: **b**, digest by default, sealed inputs by opt-in; applied
    (section 7.9.6, 7.3).
80. **Launchway's agents under the strict model.** a) ★ commands to agents are effects with an
    external performer: the agent pulls pending `agentCommand` effects over `nodes.channel` and
    settles them through `nodes.ack`, with a deadline and a continuation; b) keep the
    `nodes.command` rows and `nodes.command.ack` of section 17.3.4 as module data. Status: decided 2026-10-28: **a**, agents are external performers of `agentCommand` effects;
    applied (sections 7.9, 17.3.4).
## J. Editorial items from the merge passes (2026-10-25, for the lead and Jens)

- New names introduced by the final editor to make the strict sketches concrete, to confirm or
  rename: `ReadContext`, `SourceContext`, `KernelInvocationContext`, `TargetLoads`, `TargetRowOf`,
  `PrepareHandler`, `ExecutorSecrets`, `LiveSource`, `PendingEffect`, `EffectOptions`,
  `ctx.flagDetails`, `nodes.ack`, `settle({ effect, id, where }, outcome)`, the REST header
  `Keelwerk-Effects`, the GitHub effects `mirrorStatus`, `listReleases`, `convertManifest`, the
  relay probe shapes, the lib helper `combine`.
- Section 14.3.8 still lists scoping rules for update, delete and insert although the SQL escape
  hatch is read-only under 50a; kept as defence in depth, may be cut.
- Appendix A.7 licences are not re-checked; Kysely stays pinned at 0.29.6 (0.29.7 exists).
- Question 80 gates M2 (external performers ship in M2), not M3.

## I2. Follow-ups of decisions (2026-10-26)

81. **The verb for action commands** (from 16b). a) ★ `keelwerk call <module.entity.action>` with
    the dotted reference everyone already uses (`call deployments.deployment.run --project ...`);
    b) `keelwerk run <module> <entity> <action>` (words instead of dots; reads oddly for actions
    named run); c) `keelwerk do ...`. Status: decided 2026-10-26: **a**, `keelwerk call <module.entity.action>`; see section K (16b).
82. **The edge implementation** (asked 2026-10-26 after Jens wondered about a custom edge). a) ★ Caddy
    behind an `edgeProvider` contract owned by the `edge` module (`edge-caddy` now; a custom
    `edge-native` listener module, Traefik or Envoy later); b) a custom edge from the start (own TLS,
    ACME, proxy, routing; M3 grows by a milestone; no HTTP/3 on Node); c) Caddy hard-wired as today.
    Status: decided 2026-10-26: **a**. To apply: section 17.3.7 (edge module gains the provider
    contract and its desired-state model), section 22 (`@keelwerk/edge-caddy`), roadmap M3; see
    section K.

## I3. Licensing follow-ups (from the 2026-10-26 research; decision 20 is the main choice)

83. **When the repository goes public.** a) at M0, as the brief's constraint says; b) ★ when the M1
    slice runs, with docs/architecture.md kept private until the code exists (publication is
    irreversible under every licence; the architecture gives the idea away more than the code);
    c) only when Launchway runs on it. Status: revised 2026-10-27: the code and the design documents may be public from the start, at a
    moment Jens chooses, with the licence in every commit (history rewritten so LICENSE.md exists from
    the first commit).
84. **Trademark "keelwerk".** a) ★ confirm the name is final, run a TMview check (a German
    "Pinestack GmbH" exists), file at BOIP in classes 9 and 42 (about €271); b) EU at EUIPO (about
    €900 for two classes); c) wait. keelwerk.com and keelwerk.dev were free on 2026-10-28 (checked with the registries' RDAP); no
    @keelwerk npm organisation exists yet. Status: decided 2026-10-27: **c**, wait; Jens looks into trademarks when it comes to that.
85. **Outside contributions.** a) ★ none for now (issues and discussions only) until a
    lawyer-reviewed CLA with an explicit right to relicense exists; b) DCO sign-off (contributors keep
    copyright; later relicensing needs their consent, which blocks dual licensing); c) CLA now,
    automated. Status: decided 2026-10-27: **a**, no outside contributions until a lawyer-reviewed CLA exists;
    applied (README).
86. **Who owns the IP.** a) ★ Jens personally for now; b) a company later with a written assignment
    (WER XI.167) drafted by a lawyer; tax via the accountant. Status: decided 2026-10-27: **a**, Jens personally for now.
87. **Licence of the platforms and future paid modules.** a) ★ the same FSL-1.1-ALv2 as the
    framework (or Launchway private until it ships); b) private until they ship; c) stricter
    (BUSL-1.1 or Elastic-2.0). Never looser than the framework. Status: decided 2026-10-27: **a**, the same FSL-1.1-ALv2 for the platforms and future modules.
## K. Edits applied

All 21 items of this section were applied by the editing pass of 2026-10-28 (architecture, 18 ADRs,
roadmap, README, api-sketch.ts). Milestone numbers changed in that pass: the register's references
to M8 (offline sync), M9 (collaborative fields) and M7 (data breadth, ORE) now read M6, M7 and M5;
roadmap section 6 maps old to new.

91. **The name.** Decided 2026-10-28: **keelwerk** (keel: the first beam of a ship; werk). Checked free
    on npm (package and scope), GitHub, .com and .dev; no company or product found by web search; a
    TMview check belongs to the deferred trademark step (84c). Every document, identifier prefix
    (`kw_` tables, `$kwe` envelope marker, `kws_` tokens, `KEELWERK_*` environment, `@keelwerk/*`
    packages, the `keelwerk` CLI, `keelwerk.config.ts`, `.keelwerk`-free: the per-repo directory stays
    `.launchway/` per 90c) was renamed on 2026-10-28. Status: applied.

## K2. Edits to apply at the next editing pass

Applied by the editing pass of 2026-11-04 (90c, the tour review's stale spots, and 16.5.8 as entry
119); nothing is pending.

## L. Questions raised by applying the decisions (2026-10-28)

88. **Where the edge module lives** (consequence of 82a). `@keelwerk/edge-caddy` is a keelwerk
    package, and a keelwerk package cannot fill an extension point of a module that lives in
    Launchway's repository. a) ★ the `edge` module becomes a shared keelwerk module
    (`@keelwerk/module-edge`: sites, routes, certificates policy, the `edgeProvider` extension
    point, `edge.apply` performed by the edge node's agent); Launchway's `domains` declares the
    sites it needs; b) the edge module stays in Launchway and the Caddy provider lives there too (no
    shared package; a second platform wanting an edge copies it). Status: decided 2026-10-28: **a**, `@keelwerk/module-edge` as a shared module; applied by the
    editing pass (sections 17.3, 22).
89. **Anchor content** (consequence of 35b; a stored format, needed before M1). a) ★ an anchor
    carries the scope's latest position and hash only; b) also a digest of every stream head in the
    scope, so a rewrite of one stream's history is detectable from the anchor alone, at the cost of
    larger anchors per scope. Status: decided 2026-10-28: **a**, position and hash only; applied (section 15.1.8; the 26.3 question
    is closed).
90. **Where a deployment definition lives now that every app has its own repository.** a) ★ each app
    repository carries its own `keelwerk.config.ts` and runs as its own deployment until
    Launchway is rebuilt (M4), after which one deployment can host several apps from published
    packages; b) one separate deployment repository from the start, importing the apps as packages.
    Status: decided 2026-10-28: **c**, Jens's shape: every app repository carries a `.launchway/`
    directory with its deployment configuration, and the rebuilt Launchway deploys the app from it.
    Concretely: `.launchway/deployment.ts` is the app's keelwerk deployment file
    (`defineDeployment`: the app, data stores and placements, ports, providers, scaling limits) and
    `.launchway/launchway.ts` holds what only the platform needs (domains and routes, previews,
    environment, node). The framework stays neutral: `keelwerk start --config <file>` with the
    default lookup `keelwerk.config.ts`, then `.launchway/deployment.ts`; `keelwerk init` writes
    the `.launchway/` directory. Before Launchway's rebuild (M4), Trail (M3) is deployed by the
    current Launchway from `.launchway/compose.yaml` running `keelwerk start --config
    .launchway/deployment.ts`. To apply: sections 16.9 (config lookup), 17.3 (Launchway reads
    `.launchway/`), 23 (app repository layout), roadmap M3 and M4; see section K2.
## J2. More editorial items (2026-10-28 editing pass; names to confirm or rename)

`defineRule`; ids of contributed rules (`auth.accounts.profile.self`); multi-action rules in
`policies/<rule>.ts` with the id `<module>.<rule>`; `open` instead of `public` in rule names (a
reserved word); `ifPresent`; `offload: { afterPerKey }`; `anchors: { every }`; `edge.site`,
`edge.apply`, `edge.channel`, `edge.ack`, `edge.reconcile`, `edge.config.performer`;
`nodes.node.publishLogs`; `OrpcRouterOf`; `serializer: 'json'`; the migration file's `renames` entry
and `copyColumn` step; the manifest format `keelwerk.module/1`. Roadmap choices proposed by the
editor: Trail (M3) scope and exit criteria; passkeys, outbound webhooks, the egress service and
package publication in M3; ADR due dates; `blobs-fs` in M4 for the log offload; the docker provider
in M5. 12a fallback table additions (serializable → one unit at a time per scope, unsupported
operators evaluated by the kernel, SQLite sort-key column). 19b: instants keep millisecond
precision (finer digits rounded down at validate). Appendix B's typing listing still types instants
as `Date` with a note.

## M. M0 spike outcomes (2026-11-04)

The composition-types spike (`spikes/composition-types/REPORT.md`, findings 1 to 16, "F") and the
write-path spike (`spikes/write-path/REPORT.md`, findings 1 to 10, "W") reported on 2026-11-04. The
lead decided every finding the same day; each entry names the sections the editing pass of
2026-11-04 changed.

92. **Principal references** (F1). Principal refs are typed by the module that resolves the
    principal, through `principalRef` on its base; auth's user principal ref is `{ credentialId:
    Id<'auth.credential'>; sessionId: Id<'auth.session'> }`, and logout passes
    `ctx.principal.ref?.sessionId`. Status: decided by the lead 2026-11-04, applied (sections 4.1,
    7.4, 8.5, 17.2.4; api-sketch.ts; the spike's principal types).
93. **`asSubject` returns `SubjectId`** (F2). Status: decided by the lead 2026-11-04, applied
    (sections 4.2, 8.5; api-sketch.ts).
94. **The readable row** (F3). `Readable<App, 'module.entity'>`, because maskability is a field flag a
    row type has lost; module-local views compute it from the fields. Status: decided by the lead
    2026-11-04, applied (sections 4.7, 6.2, 8.1, 13.10, 14.7.9, 14.8.1, 15.4.2, 16.2.3, 16.4.5;
    api-sketch.ts; spike comments).
95. **Contracts without an interface type argument** (F4). `defineContract('live', 'app')`; the
    contract's shape comes from the module that provides it; no curried form. Status: decided by
    the lead 2026-11-04, applied (section 5.2, with the stale `defineModule({ id, requires })`
    snippet of K2 now `defineModuleBase`).
96. **Extension points per mode** (F5). `extensionPoint.single<T>()`, `.set<T>()` and
    `.ordered<T>()` replace `extensionPoint<T>({ mode })`; a `single` point reads as `T`. Status:
    decided by the lead 2026-11-04, applied (sections 4.1, 5.5, 16.5.8, 17.3.7, 17.3.13, 17.4.13,
    17.7 G14; api-sketch.ts; the spike's extension points and fixtures).
97. **`continueWith`** (F6). The continuation option `then` made the options object a thenable;
    it is `continueWith` everywhere. Status: decided by the lead 2026-11-04, applied (sections 2,
    7.6, 7.9.5, 7.9.8, 17.3.4, 17.3.13, 17.7, 23.5, 26.3; api-sketch.ts; overview; the spike's
    fixture, its `biome-ignore` removed).
98. **Where the named module checks run** (F7). `refsOutsideRequirements` and
    `contributedFieldsNeedDefault` move to `defineModuleBase`; new checks
    `contributionsOutsideDependencies` and `unknownConditionTargets` (base), `unknownContributionTargets`
    also at `defineContribution`, `executorsWithoutEffect` (`defineModule`) and
    `unknownConditionFields` (`defineRule`). Status: decided by the lead 2026-11-04, applied
    (section 4.7: the table of named checks and cases 9 and 10).
99. **Condition keys checked by name** (F8). Rules infer the returned condition and check its keys
    (`unknownConditionFields`; shallow plus `or`, `and`, `not`; relation sub-conditions not deep),
    because TypeScript does not excess-check object literals returned from callbacks. Status:
    decided by the lead 2026-11-04, applied (sections 4.4, 8.3, 13.10).
100. **Nested const-generic calls** (F9). No DSL function that may be nested inside another
     const-generic call infers a defaulted literal type parameter; such functions take the whole
     literal as one type parameter and defaulted parameters use `NoInfer` (measured: an inline
     `defineContribution` got `when: readonly Dependency[]` and was silently inactive). Status:
     decided by the lead 2026-11-04, applied (sections 4.7, 13.11).
101. **TS2883 and the core's exports** (F10). CI fails on TS2883 too; the core entry exports every
     type that can appear in a part or module type (about 120 names in the spike). Status: decided
     by the lead 2026-11-04, applied (sections 4.7, 13.11; roadmap M0).
102. **Part return types written out** (F11). Declared return types of part functions are
     `ActionPart<...>` with computed types, never an alias with raw arguments (21 KB to 12.3 KB per
     module). Status: decided by the lead 2026-11-04, applied (section 13.11).
103. **Named entity types and the budgets** (F12). `export interface Profile extends
     EntityType<typeof profile> {}`; 6 KB per `module.generated.d.ts`, 16 KB per module package;
     instantiations: fold 450,000 at 25 modules and 960,000 at 40, whole program 1,550,000 and
     2,600,000; the listing's old figures replaced by the measured ones. Status: decided by the lead
     2026-11-04, applied (sections 4.2, 4.7, 13.11, 23.5).
104. **The core module's hand-written type** (F13). `CoreBase` and `Core`, because the named-type
     pattern fails under `isolatedDeclarations` (TS9010). Status: decided by the lead 2026-11-04,
     applied (section 13.3).
105. **Rule actions and policy keys checked at `defineModule`** (F14). `unknownRuleActions` and
     `unknownPolicyTargets`; the spike typed both as strings, so the core adds them in M1. Status:
     decided by the lead 2026-11-04, applied (sections 4.4, 4.7, 8.1).
106. **Contributed fields in module-local rows** (F15). `ctx.write` and dependency rows carry the
     module's contributed fields that are active in the part (`when` lists honoured). Status:
     decided by the lead 2026-11-04, applied (section 7.6).
107. **Type-only files and the empty object type** (F16). A type-only file exports its main type
     plus the helper types its definition names, and the single-purpose rule counts the main type;
     `noBannedTypes` stays on, the core defines `type Empty = Record<never, never>` once and uses
     it; no preset relaxation. Status: decided by the lead 2026-11-04, applied (sections 13.9, 23.3).
108. **Decisions 31a and 32b confirmed by the spike.** The `Check` property form stays; the Maybe
     accessor stays and gets a short named type per module, so its error message no longer prints
     the whole loads type. Status: decided by the lead 2026-11-04, applied (sections 3.4, 4.7, 7.6,
     26.1; questions 31 and 32).
109. **A locked load's position** (W1). Read after the lock is held, from the first statement the
     unit sends after the lock (the adapter may fold it into the versioned state update's
     `returning`), never from a subselect in the locking statement (measured: a stale position in
     100 of 100 commits on a hot row). Status: decided by the lead 2026-11-04, applied (sections
     7.9.4, 7.9.6, 15.1.6; ADRs 0007 and 0026).
110. **Isolation of command units** (W2). Closed: `READ COMMITTED` with positioned loads; one
     `REPEATABLE READ` snapshot per decision is rejected (36 to 77 % of units fail after three
     retries, because every unit updates the scope counter). Status: decided by the lead
     2026-11-04, applied (sections 14.3.6, 26.1, 26.2, 26.3; ADR 0007).
111. **The row-level security cast** (W3). `nullif(current_setting('keelwerk.tenant_id', true),
     '')::uuid`, because a pooled connection keeps the setting as `''` after a tenant unit. Status:
     decided by the lead 2026-11-04, applied (section 14.3.7; ADR 0007).
112. **The commit tail and the per-scope ceiling** (W4). One statement (counter update, event
     insert and the lane's `enqueued` counter in one CTE); the ceiling is per round trip, about
     1,000 to 1,400 units per second per scope within 0.2 ms of the database and 110 to 150 at
     2.8 ms; the adapter keeps the database within about 1 ms of the writers or plans the
     sequencer; beyond about four writers a scope only queues. Status: decided by the lead
     2026-11-04, applied (section 15.1.4; ADR 0007 consequences, with the dated "Measured" entry).
113. **Lanes per take and skipped lanes** (W5). `$lanes` defaults to the batch size, configurable per
     queue (written `queues.<q>.takeLanes`, confirmed by the lead 2026-11-04); the take reports lanes skipped as
     locked separately from "no work", and a fetcher that saw skipped lanes retries at once with
     jitter. Status: decided by the lead 2026-11-04, applied (sections 9.5.3, 9.5.6, 14.3.9).
114. **The lane pick sorts every eligible lane** (W6). A known limit (take p95 1.6 to 4.8 ms from 1
     to 1,000 lanes); a bounded candidate set for placements with thousands of lanes follows in M5.
     Status: decided by the lead 2026-11-04, applied (section 9.5.3; roadmap M5).
115. **Job throughput** (W7). The take delivers 417 to 718 jobs per second at batch 1, 4,020 to
     5,500 at batch 10 and 16,067 to 20,899 at batch 50 (four takers); a placement's job rate is
     bounded by its unit rate (1,757 to 2,519 units per second across eight tenants measured); the
     default take batch is 10. Status: decided by the lead 2026-11-04, applied (sections 9.5.7, 26.3).
116. **DDL of the queue tables** (W8). `kw_jobs`, `kw_job_lanes`, `kw_job_lane_counts` and
     `kw_job_groups` as the spike built them; `kw_job_lane_counts` carries the lane's scope column,
     because under forced row-level security a counter row the unit cannot see is updated zero times
     without an error. Status: decided by the lead 2026-11-04, applied (sections 9.5.2, 14.3.9).
117. **`$vmin` and the retry jitter** (W9). `$vmin` is the least virtual time of lanes with
     available work, read in the take's unit; unit retries use full jitter over 2, 4 and 8 ms for
     three attempts, then the unit fails. Status: decided by the lead 2026-11-04, applied (sections
     9.5.3, 14.3.6).
118. **The take on PostgreSQL 18** (W10). It runs unmodified (the numeric `limit` is accepted).
     Status: decided by the lead 2026-11-04, applied (section 9.5.3).
119. **Receiver identity** (K2, 16.5.8). Receivers keep one fixed service principal; a receiver's
     `verify` resolver may attach typed claims, declared by the receiver (Trail's device id), to the
     principal's context, and rules may condition on those claims; never a per-request identity.
     Status: decided by the lead 2026-11-04, applied (section 16.5.8; overview chapter 13).

120. **App sources count as module sources for the purity plugins** (found by the plugin fixtures,
     section 13.9 against 23.1). `pure-parts`, `no-module-state` and `no-await-in-parts` also run
     on `**/apps/*/src/**`, since an app's `src/actions/` and `src/policies/` hold parts like a
     module's. Status: decided by the lead 2026-11-04, applied (section 13.9, the preset).

## N. M1 plan gaps (2026-11-04)

The M1 plan (the work-package plan for roadmap M1) listed 62 places where the specification was
silent or contradicted itself, S-01 to S-62, each with a decision. The lead decided all of them on
2026-11-04 and the specification pass of the same day wrote them into architecture.md, the roadmap,
api-sketch.ts and ADRs 0006, 0007, 0014 and 0015; each entry names the plan's number and the
sections it touched.

121. **No `engines` field before the first publish** (S-01). Packages carry no `engines` field in
     M1, because Dependabot's updater refuses `"node": ">=26"`; `keelwerk doctor` checks Node 26 or
     later, and the lead decides between the field and Dependabot's version updates before the first
     publish (roadmap M1, criterion 12). Status: decided by the lead 2026-11-04 (M1 plan S-01),
     applied (sections 13.2, 22; roadmap M1). Amended 2026-11-05: the committed manifests stay
     without `engines`; the release step writes `"engines": { "node": ">=26" }` into every published
     `package.json` at publish time (`with_publish_engines` in `scripts/release.sh`) until
     Dependabot's updater runs Node 26 (M1 plan S-116, WP-65). Applied in: sections 13.2 and 22.
122. **Types the code blocks named without defining** (S-02). `StoredJobSpec`, `StoredJob`,
     `JobAttempt`, `JobOutcome`, `JobId`, `Receipt`, `ReceiptOutcome`, `DataKey`, `SealedValue`,
     `TrackSnapshot`, `TableSpec`, `ColumnSpec`, `IndexSpec`, `ForeignKeySpec`, `Catalogue`,
     `AppliedMigration`, `ShapeRef`, `RelationDescriptor`, `IndexDescriptor`, `DerivedIndexField`,
     `SearchIndexDescriptor`, `ExternalMapping`, `NormalizerRef`, `PersonalParams`,
     `FieldConstraints`, `Carrier`, `ActorRef`, `Tracer`, `Telemetry`, `SecretResolver`,
     `StateToken` and `Scope` are defined at the code blocks that use them (`WorkClassStats` and
     `CommandReceipt` were defined in sections 21.4 and 4.7). `Scope` is `Exclude<StorageScope, {
     level: 'namespace' }>`, while a principal's own `scope` stays `{ backend, tenant }`. Status:
     decided by the lead 2026-11-04 (M1 plan S-02), applied (sections 7.7, 8.5, 9.2, 14.3.2, 14.3.9,
     14.6.2, 14.6.7, 14.7.4, 15.1.7, 16.3.2).
123. **The adapter contract grows by members** (S-03). Each interface carries the members its
     release implements, so no adapter ships a stub: M1's `Unit` has `rows`, `events`, `receipts`,
     `jobs`, `usage`, `buckets`, `keys`, `serials`, `nested`, `afterCommit` and, on deployment-scope
     units, `scopeKeys`; `JobStore` lacks only `schedules()`, and `EventStore` lacks `compact`,
     `purgeStream`, `purgeTransient` and `redact`. M2 adds `consumers`, `tombstones`, `streams`,
     `schedules()` and those members with their users and tables, and conformance cases 5 (stream
     records), 10 (consumers, tombstones, streams, the worker scenarios) and 11 join then. Status:
     decided by the lead 2026-11-04 (M1 plan S-03), applied (section 14.3.2; roadmap sections 1 and
     3 (M1, M2)). Amended 2026-11-10: of the maintenance members M2 adds only `purgeTransient`;
     `tombstones`, `compact`, `purgeStream` and the tombstone part of case 10 join in M4 and `redact`
     in M5, each with its first user (entry 477).
124. **Section 23 wins over the spike's layout** (S-04). Ported fixtures and the generator follow
     section 23: entity actions under `actions/<entity>/`, import aliases only on a clash, fills
     named `<point>Fill`, and the generated header of section 23.5. Status: decided by the lead
     2026-11-04 (M1 plan S-04), applied (no text change (sections 23.2 to 23.5 already state it)).
125. **`prepare` with loads only in M1** (S-05). The `prepare` types are complete in M1, the M1
     runtime runs `prepare` with loads only, and a `ctx.perform` request fails with `internal`,
     `core.request_not_allowed`; inline effects ship in M2. Status: decided by the lead 2026-11-04
     (M1 plan S-05), applied (section 7.9.3; roadmap M1).
126. **`core.request_not_allowed`** (S-06). One new core code, `core.request_not_allowed`
     (`internal`), names the request and the reason when a part makes a request it may not make once
     types are bypassed, or one the running release does not answer. Refusals at compose and at boot
     are named problems, never codes (`asyncReactionsUnavailable`, `scopeDirectoryUnavailable`).
     Status: decided by the lead 2026-11-04 (M1 plan S-06), applied (sections 7.6, 7.9.3, 7.9.6,
     10).
127. **The rest of the queue tables** (S-07). `kw_jobs` adds `kind`, `principal`, `causation`,
     `build_id`, `api_version`, `ordering`, `group_spec`, `retry`, `heartbeat_seconds`,
     `expire_in_seconds`, `dead_letter`, `created_at` and the state `dead`; priority and capability
     set are the lane's and `onConflict` is not stored. `kw_job_history` gets its DDL without input,
     `kw_job_groups` adds `scope_id`, `rate`, `tokens` and `refilled_at` under a policy that admits
     rows whose `scope_id` is null or the unit's scope, and the enqueuing unit upserts its lane and
     its two count rows; deployment-wide groups arrive in M2. Stored format final from M1. Status:
     decided by the lead 2026-11-04 (M1 plan S-07), applied (sections 9.5.2, 14.3.9; ADR 0015).
128. **Module packages compile from the package root** (S-08). Module packages and fixture modules
     with migrations compile with `rootDir: "."` and `include: ["src", "migrations"]`; `"."` exports
     `src/module.generated.ts` under the source condition and `dist/src/module.generated.js`
     otherwise; the manifest carries `migrations: new URL('../migrations/', import.meta.url)`.
     Status: decided by the lead 2026-11-04 (M1 plan S-08), applied (sections 13.3, 13.4, 23.2; ADR
     0006).
129. **The control store's root** (S-09). The control store's physical root is `kw__control`; app
     ids follow the module id pattern, so no app id maps to a name with two consecutive underscores.
     Status: decided by the lead 2026-11-04 (M1 plan S-09), applied (sections 5.1, 14.2, 14.4.2,
     14.4.4).
130. **Where the PostgreSQL SQL lives** (S-10). All PostgreSQL SQL (codecs, unit statements, DDL,
     row-level security, the commit tail, the fair take) lives in `data/src/sql/postgres/` and
     serves `adapter-postgres` and PGlite; `@keelwerk/adapter-postgres` keeps the `pg` driver,
     pools, the notifier, the cluster identity and error mapping. Status: decided by the lead
     2026-11-04 (M1 plan S-10), applied (sections 14.3.1, 14.3.7, 22).
131. **The core module's layout** (S-11). The core module's parts follow the module layout under
     `core/src/core-module/`; `core-module/module.ts` is hand-written and annotated `Core` in place
     of a generated manifest, and the layout pass treats it like a sugar module's `module.ts`.
     Status: decided by the lead 2026-11-04 (M1 plan S-11), applied (sections 13.3, 23.9).
132. **`defineDeployment` members ahead of their subsystems** (S-12). The types are complete; a
     runtime validates and keeps every member, and M1 uses `apps`, `infrastructure`, `control`,
     `placements`, `tenantResolution`, `operator`, `keys`, `anchors` and `queues.<q>.running`.
     Status: decided by the lead 2026-11-04 (M1 plan S-12), applied (section 4.6; roadmap M1).
133. **Where fixtures live** (S-13). Runtime fixtures in
     `packages/testing/src/fixtures/modules/<id>/{src,migrations}` and `.../apps/<id>/src`, exported
     through `@keelwerk/testing/fixtures`; the DSL type fixtures in
     `packages/core/test/fixtures/modules/<id>/src`; none are packages, and the layout pass treats
     `**/fixtures/modules/*` as module roots and `**/fixtures/apps/*` as app roots. Status: decided
     by the lead 2026-11-04 (M1 plan S-13), applied (sections 16.3.8, 23.8).
134. **Row-level security on PGlite** (S-14). Provisioning creates a `NOSUPERUSER NOBYPASSRLS` role
     and every PGlite unit runs `SET LOCAL ROLE` to it, because PGlite's superuser bypasses
     row-level security; migrations run as the owner. Status: decided by the lead 2026-11-04 (M1
     plan S-14), applied (section 14.3.7).
135. **Conformance kit and suites** (S-15). The kit (oracle, descriptors with every kind, fast-check
     arbitraries, the unsealing oracle) is `@keelwerk/data/conformance`; the scenario suites and
     `describeAdapterConformance({ name, factory, placement, networked })` are in
     `@keelwerk/testing`. Status: decided by the lead 2026-11-04 (M1 plan S-15), applied (sections
     14.10, 22).
136. **Budgets for the portal and the conformance app** (S-16). Apps with other module counts get
     their counts at their first green build plus 15 %, recorded in
     `scripts/type-budgets/budgets.json`. Status: decided by the lead 2026-11-04 (M1 plan S-16),
     applied (section 13.11).
137. **TS2883 fails CI with the other three** (S-17). Step 8 of CI fails on TS7056, TS2742, TS4023
     and TS2883 (decision 101). Status: decided by the lead 2026-11-04 (M1 plan S-17), applied
     (section 13.8).
138. **The type-budgets package** (S-18). attest runs in the private package
     `packages/type-budgets/` with its own exact `typescript` 6.0.3; the CLI imports the compiler
     API as `typescript-6` (`npm:typescript@6.0.3`), so the workspace's `tsc` stays 7.0.2. Status:
     decided by the lead 2026-11-04 (M1 plan S-18), applied (sections 13.2, 13.8, 13.11, 22; roadmap
     M1).
     Amendment 2026-11-18 (Jens), TypeScript: the rule in force is TypeScript 7 everywhere. The 6.0.3
     pins of this entry stay for now, for two reasons: attest 0.58 needs TypeScript 7.1 or later, and
     the newest stable release is 7.0.2 (7.1 is a beta); the CLI alias holds for the compiler API in
     JavaScript, which 7.x does not ship. The type-budget tool moves to 7 with the next planned step.
     Amendment 2026-12-22 (WP-147): attest leaves the repository; the composition-type benchmarks
     are four budget lines (`compose-app-*`) counted by the gate on TypeScript 7.0.2; every count
     of the gate runs with one checker; `packages/type-budgets` keeps the counted programs and no
     TypeScript 6. The CLI alias holds, as amended on 2026-11-18.
139. **Positioned loads in the row store** (S-19). `RowQuery.positioned?: true` makes the adapter
     read the scope counter in the same statement and return `RowPage.position`; the kernel issues
     positioned single loads as `find` with `first: 1`, and a locked load reads its position with
     `EventStore.head()` in a statement after the lock. Status: decided by the lead 2026-11-04 (M1
     plan S-19), applied (section 14.3.2).
140. **Tenant resolvers in M1** (S-20). M1 resolves `byHostname` (over `core.domain`) and
     `byHeader`; `byScopeKey` and `byPath` are typed and refused at boot with the named problem
     `scopeDirectoryUnavailable` until the scope directory of gap G2 exists. Status: decided by the
     lead 2026-11-04 (M1 plan S-20), applied (gap G2; roadmap M1).
141. **Drafts built from an id** (S-21). A draft built from an id carries no expected version: the
     kernel loads and locks the row at apply, uses its version and records that load in `reads`; a
     missing row is `not_found`, and such a draft never answers `core.version_mismatch`. No new
     syntax. Status: decided by the lead 2026-11-04 (M1 plan S-21), applied (sections 8.5, 15.1.6).
142. **Build ids and revisions before rollouts** (S-22). The build id is the SHA-256 of a minimal
     build manifest (package versions, migration checksums per track, API versions); the revision is
     1 until `core.rollout` exists; `connect` registers the pair in `core.process`. Stored format
     final from M1. Status: decided by the lead 2026-11-04 (M1 plan S-22), applied (sections 15.1.3,
     19.1; ADR 0007).
143. **Flags in M1** (S-23). M1 ships `defineFlag` as a typed declaration listed by bases; a flag
     request answers the declared default with reason `DEFAULT` (written `default` until decision
     185), recorded in `meta.flags`; providers, targeting and `core.flag` are M2. Status: decided by
     the lead 2026-11-04 (M1 plan S-23), applied (section 20.2; roadmap M1).
144. **Asynchronous work without workers in M1** (S-24). M1 writes job rows, timers, `core.effect`
     `requested` records and `accepted` receipts in final form and runs no worker: `execution:
     'async'` (and `either` preferring async) answers `{ commandId, status: 'accepted' }`, compose
     refuses async reactions with `asyncReactionsUnavailable` (auth's `recordLogin` is inline in
     M1), and a resolver's effects run in a short unit right after `open`, so sessions slide only
     once M2 runs the keyed job. Boot and `keelwerk doctor` list every queue with work and no
     worker; the minimal action-job worker in M1 is not taken. Status: decided by the lead
     2026-11-04 (M1 plan S-24), applied (sections 7.4, 7.7, 9.2, 9.5.6, 13.12, 17.2.3; roadmap M1
     and M2; ADR 0015). Confirmed by Jens 2026-11-04.
145. **`asOf` by position stays kernel-internal** (S-25). Re-decides read `asOf` a position inside
     the kernel; the generated `get` and `history` keep `asOf` by instant in M1, and the question of
     section 26.3 stays open for later. Status: decided by the lead 2026-11-04 (M1 plan S-25),
     applied (sections 7.9.6, 26.3).
146. **The control entities' fields** (S-26). `core.backend` has `name` (unique), `app`,
     `placement`, `apiVersion`, `config` and `status`; `core.tenant` has `backendId`, `name`,
     `placement` (optional), `apiVersion`, `domains` and `status`; both are created by the generated
     `create`, so the sketch's `core.tenant.create` calls stay valid. A core inline reaction keeps
     `core.domain` rows in step with `domains` (a held host name fails with `conflict`), and the
     runtime writes `core.placement` and `core.namespace` at `connect` and `migrate`. Status:
     decided by the lead 2026-11-04 (M1 plan S-26), applied (sections 3.1, 5.1, 17.5.4;
     api-sketch.ts unchanged).
147. **Tenant hooks in their own unit** (S-27). The kernel runs each `onTenantCreated` hook in its
     own tenant-scope unit right after the creating unit commits; a failure is logged and listed by
     `keelwerk doctor`; M2 moves hooks onto the queue. Status: decided by the lead 2026-11-04 (M1
     plan S-27), applied (sections 3.3, 12.3, 13.12; roadmap M2).
148. **Generated documents per version everywhere** (S-28). Every surface-derived artefact is
     written per version: `generated/<kind>/<app>/<version>.json` (`.graphql` for SDL). Status:
     decided by the lead 2026-11-04 (M1 plan S-28), applied (sections 16.5.7, 16.6.7, 16.9.9).
149. **`core.composition` in M1** (S-29). `core.composition` ships in M1, because `keelwerk
     introspect` reads it. Status: decided by the lead 2026-11-04 (M1 plan S-29), applied (roadmap
     M1).
150. **The `prepare` comparison** (S-30). M1 delivers the prototype of both forms and its report
     without changing `@keelwerk/core`; M3 repeats the comparison on Trail's code. Status: decided
     by the lead 2026-11-04 (M1 plan S-30), applied (sections 7.9.4, 26.2; roadmap M0 and M1).
151. **Generated `changes` and `queryChanges` in M1** (S-31). `changes`, `queryChanges` and the
     disclosure rule are generated on every entity in M1, with tokens final from M1; `watch` stays
     with `@keelwerk/live` in M2. Status: decided by the lead 2026-11-04 (M1 plan S-31), applied
     (roadmap M1).
152. **The token format** (S-32). `<prefix>_<public id>_<secret>` in lower-case base32, a 128-bit
     public id and a 256-bit secret, the prefix from `ctx.secrets.issue({ prefix })` (`pss` for auth
     sessions); the verifier is HMAC-SHA-256 of the secret under HKDF-SHA-256 of the scope's key
     (tenant key; backend key for backend-scope tokens), info `keelwerk/token-verifier/1/<prefix>`,
     stored as `field.verifier()`. Stored format final from M1. Status: decided by the lead
     2026-11-04 (M1 plan S-32), applied (section 17.2.2; ADR 0014).
153. **The core's own API versions** (S-33). A framework-maintained `defineApiVersions` in the core,
     whose first version is the date of the first 0.x publish, versions the operator endpoint; the
     question of section 26.3 is closed. Status: decided by the lead 2026-11-04 (M1 plan S-33),
     applied (sections 18.3, 26.1, 26.3).
154. **The ledger file's format** (S-34). JSON lines of RFC 8785 canonical JSON, each with a `type`
     (`anchor` in M1; `erasure` and `keyTombstone` from M2), synced to disk per batch, append only;
     readers skip unknown types. Stored format final from M1. Status: decided by the lead 2026-11-04
     (M1 plan S-34), applied (section 14.7.6).
155. **Rewind detection in M1** (S-35). In M1, `connect` compares each scope's head with its newest
     anchor and logs a rewound scope, `keelwerk doctor` lists it and `keelwerk db verify` fails on
     it; the epoch bump and the control store's mark tables come in M2. Status: decided by the lead
     2026-11-04 (M1 plan S-35), applied (sections 13.12, 14.7.6; roadmap M1).
156. **Rate buckets** (S-36). Table `kw_rate_buckets (scope_id, bucket, tokens, refilled_at)` under
     forced row-level security and `Unit.buckets: BucketStore` with `take(bucket, cost, { capacity,
     refillPerSecond })`; an admission rule's `BucketDemand` names buckets charged at `admit` and
     buckets charged only after a declared error (auth's failed attempts), taken in a short unit
     after the outcome. M1 takes one token at a time from the shared row (per-process allowances
     come with M2's quota model), and a bucket key is stored as an HMAC under a key derived from the
     scope's key (info `keelwerk/bucket/1`). Status: decided by the lead 2026-11-04 (M1 plan S-36),
     applied (sections 12.2, 14.2, 14.3.1, 14.3.2, 17.2.6; roadmap M1).
157. **Prefix queries without tags in M1** (S-37). M1 adapters declare `encryptedQueries: {
     equality: true, tagSets: false, order: false, maxScan }` and write equality tags only; a field
     keeps its `prefix` declaration, and `startsWith` on it takes the kernel's bounded in-memory
     scan (past `maxScan`, `core.scan_limit`), listed by `keelwerk doctor`; M4 adds the tags through
     a reindex. No M1 module declares `contains`, `order` or `search`. Status: decided by the lead
     2026-11-04 (M1 plan S-37), applied (sections 14.3.3, 14.7.9.10, 14.7.9.13; roadmap M1).
158. **Trusted proxies** (S-38). `httpHost({ trustedProxies })`, a list of CIDR ranges, empty by
     default. Status: decided by the lead 2026-11-04 (M1 plan S-38), applied (section 16.4.10).
159. **The transport fixture in M1** (S-39). M1 runs values, errors, pagination, masks, async
     acceptance (202 and the stored receipt), idempotent replay, concurrent duplicates, optimistic
     concurrency and the browser scenarios; the streaming and selection-limit scenarios are written
     and skipped under the marker `m2`. Status: decided by the lead 2026-11-04 (M1 plan S-39),
     applied (section 16.3.8; roadmap M1).
160. **Sign-up** (S-40). `auth.signUp` (public, rate-limited; `identifier`, `password`, optional
     `displayName`) creates a password credential under a fresh opaque subject and records the
     domain event `auth.credential.signedUp` with the display name (`auth.identifier_taken` when the
     identifier has an active password credential). With accounts selected, the inline reaction
     `register-profile` on `signedUp` invokes `accounts.register`, and `link-profile` on
     `accounts.profile.created` sets the credential's `profileId` and makes the profile id its
     subject, re-sealing its personal values, all in one unit. The specification pass moved
     `register-profile` from the plan's `auth.credential.created` to `signedUp`, because `created`
     carries no display name and also fires for credentials added later. Status: decided by the lead
     2026-11-04 (M1 plan S-40), applied (sections 17.2.1, 17.2.2, 17.2.6, 17.2.8, 23.2;
     api-sketch.ts; ADR 0014). Confirmed by Jens 2026-11-04.
161. **`optional` modules are regular dependencies** (S-41). A module listed in `optional` is a
     regular dependency of the package in M1 (`module-auth` depends on `module-accounts`), decided
     before the first publish; the question of section 26.3 is closed. Status: decided by the lead
     2026-11-04 (M1 plan S-41), applied (sections 23.7, 26.1, 26.3).
162. **`http://` profiles for loopback only** (S-42). Profiles accept `http://` URLs for loopback
     hosts only, which is how `keelwerk login` reaches `keelwerk dev`. Status: decided by the lead
     2026-11-04 (M1 plan S-42), applied (sections 16.9.1, 16.9.6).
163. **Reset tokens and the reset link** (S-43). `auth.resetToken` (`history: 'state'`,
     `dataSubject: 'subject'`: `subject`, `credentialId`, `publicId` unique, `tokenVerifier`,
     `expiresAt`, `usedAt`) holds the reset token, and the operator command `auth.issueResetLink`,
     inside an entered tenant, returns the one-time token and its expiry. Status: decided by the
     lead 2026-11-04 (M1 plan S-43), applied (sections 17.2.2, 17.2.5, 17.2.8).
164. **`db apply --contract` before rollouts** (S-44). In M1 `--contract` applies only while every
     live `core.process` runs the same build id, else `core.rollout_not_finalized`; no M1 migration
     has a contract step. Status: decided by the lead 2026-11-04 (M1 plan S-44), applied (section
     14.6.4; roadmap M1).
165. **The portal's layout** (S-45). `examples/portal/` is a project root in the layout of section
     23.1 (`.launchway/`, `apps/portal/` as the private package `@keelwerk-examples/app-portal`,
     `modules/` once it has own modules); the workspace lists `packages/*`, `examples/*/apps/*`,
     `examples/*/modules/*` and `spikes/*`. Status: decided by the lead 2026-11-04 (M1 plan S-45),
     applied (sections 22, 23.1, 23.9; roadmap M1).
166. **Who provides the pino logger** (S-46). `@keelwerk/cli` provides the pino logger for `keelwerk
     start` and `keelwerk dev`; the core's default is a no-op logger. Status: decided by the lead
     2026-11-04 (M1 plan S-46), applied (sections 11, 16.11.3, 22).
167. **One development database** (S-47). One PGlite directory, `.keelwerk/dev-db`, holds the
     control root and each app's root, and the ledger file is `.keelwerk/ledger.log`, so the
     doctor's shared-cluster warning stays silent. Status: decided by the lead 2026-11-04 (M1 plan
     S-47), applied (sections 13.6, 14.3.7).
168. **The cookie hint applies to browsers only** (S-48). The `http.cookie` hint applies only to
     browser requests (a `Sec-Fetch-Site` or `Origin` header present) under host-based tenant
     resolution, on every HTTP transport: then the cookie is set and `omitFromBody` applies; every
     other request gets the full output and no cookie, so bearer clients and `keelwerk login`'s
     `tokenField` receive the token. Status: decided by the lead 2026-11-04 (M1 plan S-48), applied
     (sections 16.4.10, 16.9.6, 17.2.7).
169. **`startRuntime`** (S-49). `startRuntime(deployment: DeploymentDefinition, options:
     RuntimeOptions): Promise<Runtime>` with `RuntimeOptions { role, listen, apps?, logger?, clock?
     }` and `Runtime { invoker, surface(appId, version?), registry(appId), host?, stop(deadlineMs)
     }`; `listen: false` serves the CLI's project mode and tests, and `defineDeployment` returns a
     subtype of `DeploymentDefinition`. Status: decided by the lead 2026-11-04 (M1 plan S-49),
     applied (section 3.3).
170. **Runtime values of requests, drafts and effects** (S-50). One frozen plain object per kind
     with a `kind` discriminant, built only by the DSL's context constructors: requests `load`,
     `maybe`, `ask`, `all`, `flag`, `id`, `random`, `secret`, `compute` and `perform`; drafts
     `create`, `update`, `archive`, `restore` and `event`; effects `invoke`, `enqueue`, `setTimer`,
     `cancelTimer`, `settle` and `external`. Status: decided by the lead 2026-11-04 (M1 plan S-50),
     applied (section 7.9.2).
171. **Where the fallbacks live** (S-51). Choosing the kernel path is core code (planner, write
     path, feed); what runs below the contract (the polling feed, capability masks, the fallback
     report's rows and costs) is in `data/src/fallbacks/`. Status: decided by the lead 2026-11-04
     (M1 plan S-51), applied (sections 14.3.3, 22).
172. **The transport suite takes `fetch`** (S-52). The transport conformance suite takes a `fetch`
     function and a codec from the caller, so `@keelwerk/testing` depends on no transport. Status:
     decided by the lead 2026-11-04 (M1 plan S-52), applied (sections 16.8.5, 22).
173. **Unix sockets in the client** (S-53). The subpath `@keelwerk/client/unix-socket` exports
     `unixSocketFetch` over `node:http` with `socketPath`; the main entry stays browser-safe.
     Status: decided by the lead 2026-11-04 (M1 plan S-53), applied (sections 16.8.4, 22).
174. **How adapters report retryable failures** (S-54). Adapters throw `RetryableUnitError`
     (kernel-internal, never on the wire) for serialization failures and deadlocks; version
     conflicts stay `conflict` `core.version_mismatch`. Status: decided by the lead 2026-11-04 (M1
     plan S-54), applied (section 14.3.6).
175. **Wrapped scope keys** (S-55). `kw_scope_keys (scope_id, level, version, wrapped, created_at,
     retired_at, primary key (scope_id, version))` in the control root, reached through
     `Unit.scopeKeys` on deployment-scope units. Stored format final from M1. Status: decided by the
     lead 2026-11-04 (M1 plan S-55), applied (sections 14.2, 14.3.1, 14.3.2, 14.4.4, 14.7.4).
176. **The migration file's export** (S-56). Each migration file exports `migration: MigrationFile`;
     migration files are exempt from the name-after-export rule. Status: decided by the lead
     2026-11-04 (M1 plan S-56), applied (sections 14.6.2, 23.3).
177. **No changelog per package** (S-57). One root `CHANGELOG.md` for the lockstep packages; no
     package has its own. Status: decided by the lead 2026-11-04 (M1 plan S-57), applied (sections
     22, 23.2).
178. **The binary inside the workspace** (S-58). `bin` points at `dist/bin/keelwerk.js`; the root
     script `keelwerk` runs `node --conditions=@keelwerk/source packages/cli/src/bin/keelwerk.ts`.
     Status: decided by the lead 2026-11-04 (M1 plan S-58), applied (section 16.9.1).
179. **Physical names in the core** (S-59). Because physical names equal the derived names (decision
     55b), `physicalTableName` and `physicalColumnName` are pure functions of the core, used by the
     registry and by the planner, which records them in snapshots. Status: decided by the lead
     2026-11-04 (M1 plan S-59), applied (sections 6.1, 14.3.2, 14.4.2; ADR 0006).
180. **`writer` and `flags` in the chain** (S-60). Yes: `writer` and `flags` enter the hash-chain
     content, as section 15.1.8 lists; the question of section 26.3 is closed. Stored format final
     from M1. Status: decided by the lead 2026-11-04 (M1 plan S-60), applied (sections 15.1.8, 26.1,
     26.3; ADR 0007).
181. **`displayName` stays plaintext** (S-61). `accounts.profile.displayName` is plaintext in M1, as
     the sketch has it; making it personal later is a migration of section 14.6.4. The question of
     section 26.3 is closed. Status: decided by the lead 2026-11-04 (M1 plan S-61), applied
     (sections 17.2.1, 26.1, 26.3).
182. **Endpoints without the live module** (S-62). M1 mounts `/invoke`, `/batch`, `/surface` and
     `/capabilities`; `wait` is ignored as section 16.4.7 allows, and the client's `subscribe` and
     `waitForEffects` are typed and reject with `unavailable` `core.live_unavailable`. Status:
     decided by the lead 2026-11-04 (M1 plan S-62), applied (sections 16.4.7, 16.8.2, 16.8.4;
     roadmap M1).
183. **Unicode version of Node 26** (Node 26 re-checks). `process.versions.unicode` is 17.0 on Node
     26.13.0, the same as on Node 24.21.0, and NFKC followed by lower case of U+1E9E U+0130 gives
     `ßi̇` on both. The question of section 26.3 is closed: `keelwerk doctor` warns on a mismatch and
     `keelwerk db reindex` rebuilds. Status: decided by the lead 2026-11-04, applied (sections
     14.7.9.3, 26.1, 26.3).

## O. M1 follow-ups from work packages 01–34 (2026-11-04)

The M1 work packages 01 to 34 settled rules the specification left open or stated otherwise. The
lead decided each at the package's review or merge (STATE entries marked SPEC FOLLOW-UP, the plan's
lead decisions and the change notes of its frozen interfaces), and the specification pass of
2026-11-04 wrote them into architecture.md, where section 26.1 lists them by number. Points that
only needed the architecture text brought in line with an entry of section N get no entry here. The
open points at the end are questions for the packages named; the architecture text describes what is
built until they are answered.

184. **Write shapes by level** (WP-05). The field-level write shapes are `InsertOf<F, Owner>`,
     `PatchOf<F, Owner>` and `OfflinePatchOf<F, Owner>` over a set of fields (serial fields never
     appear; the offline patch also leaves out exclusive and unique fields), and the app-level
     `Insert<App, Ref>`, `Patch<App, Ref>` and `OfflinePatch<App, Ref>` of section 4.7 apply them to
     the entity's non-hidden fields; module-local drafts use the field-level names. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-05). Applied in: sections 4.7 and 14.8.1.
185. **Upper-case flag reasons** (WP-07). Flag reasons are the upper-case OpenFeature reasons
     everywhere, in `FlagResolution`, in `meta.flags` and in `explain`: M1's answer of the declared
     default has reason `DEFAULT` (provider `default`), which amends the text of entry 143. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-07). Applied in: sections 20.2 and 26.1 (row 143);
     entry 143.
186. **What a personal field's flag leaks** (WP-05). `PersonalFlags.leaks` always lists `presence`,
     then one leak per declared capability (`LeakOf`), and never `length`, because every sealed
     value shows its padded length whatever the field declares. Status: decided by the lead
     2026-11-04 (M1 plan, WP-05). Applied in: section 14.7.9.2.
187. **Custom normalisers** (WP-05). A custom normaliser is `{ id, version, normalize: (value:
     string) => string }`; changing its id or version rebuilds the field's indexes. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-05). Applied in: section 14.7.9.2.
188. **`parseTypeId` returns `undefined`** (WP-05). `parseTypeId(text, prefix)` returns the
     canonical lower-case UUID, or `undefined` for malformed text, another prefix or an overflowing
     suffix; the caller raises the error. Status: decided by the lead 2026-11-04 (M1 plan, WP-05).
     Applied in: section 6.4.
189. **The runtime view of a deployment** (WP-06). `startRuntime` takes `DeploymentDefinition`, of
     which `defineDeployment` returns a subtype: `apps` as `{ id }[]`, open `control` and
     `placements` entries, `operator?`, `keys?`, `tenantResolution?` and the other members listed in
     section 4.6, with members an adapter or provider reads left open. Status: decided by the lead
     2026-11-04 (M1 plan, WP-06). Applied in: section 4.6.
190. **Cookies and cache of a principal resolution** (WP-06). A `PrincipalResolution` is `{
     principal, effects?, clearCookies?, cache? }`: `clearCookies` names the cookies the host clears
     for a stale session (copied to `InvocationSession.clearCookies`), and `cache` (`{ key, entity,
     id }`) is what the kernel caches the session under and whose change record drops it; the
     session also records `resolvedBy`. Status: decided by the lead 2026-11-04 (M1 plan, WP-06).
     Applied in: sections 16.3.4 and 17.2.4.
191. **Effects and command ids in the invocation envelope** (WP-06, WP-24). `InvokeResponse`'s ok
     branch carries `commandId?` (for every command, batch items included) and `effects?` (the
     deferred effect ids), so the invocation protocol reports what REST puts in
     `Keelwerk-Command-Id` and `Keelwerk-Effects`. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-06, WP-24). Applied in: sections 16.4.7, 16.4.8 and 16.8.2.
192. **Separate backend and tenant header selectors** (WP-06). The header tenant resolver is
     `byHeader(tenantHeader, { backendHeader? })`: the tenant from one header and, when the tenant
     does not imply its backend, the backend from a second; the typed client and the CLI send
     `x-keelwerk-backend` and `x-keelwerk-tenant`. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-06). Applied in: section 16.8.2.
193. **API version statuses in the capabilities document** (WP-06). `CapabilitiesDocument` is `{
     protocols, apiVersions }`, each version with `status: 'current' | 'deprecated' | 'retired'` and
     `deprecated?: { at, sunset }`. Status: decided by the lead 2026-11-04 (M1 plan, WP-06). Applied
     in: section 18.7.
194. **The resolver's clock is a parameter** (WP-06). `PrincipalResolver.resolve(carrier, { scope,
     clock })`: a resolver reads the invocation's time from the clock it is handed, never ambient
     time, for expiry checks and the idle extension. Status: decided by the lead 2026-11-04 (M1
     plan, WP-06). Applied in: sections 17.2.3 and 17.2.4.
195. **Relation paths in the condition tree** (WP-09). A nested relation path in the object form is
     one plain object per step and normalises to one quantifier node with a dotted `relation`
     (`'team.members'`), which compilers and the in-memory matcher resolve hop by hop. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-09). Applied in: section 8.3.
196. **Absent values in `in` and `nin` lists are rejected** (WP-09, WP-16). A `null` or `undefined`
     entry in an `in` or `nin` list is rejected at normalisation instead of matching nothing, so a
     deny rule never fails open: `validation`, `core.malformed_request` on the wire, `internal`,
     `core.internal` when a rule produced it. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-09, WP-16). Applied in: sections 8.3 and 14.3.4.
197. **Decimals and wide integers compare by value** (WP-09). Decimal fields compare numerically,
     not as text (the interpreter learns the kind through `EvaluateOptions.kindOf`), and a `bigint`
     and a `number` compare exactly, equal only when the number is an integer of the same value.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-09). Applied in: section 14.3.4.
198. **Kind-level error codes** (WP-08). Every error kind has a registered core code `core.<kind>`
     (`core.validation`, `core.conflict`, `core.internal` and the others), the code of the
     kind-level factories and of the adapters' unique violations. Status: decided by the lead
     2026-11-04 (M1 plan, WP-08). Applied in: section 10.
199. **`toWire` returns the body without the request id** (WP-08). `toWire(error, audience)` returns
     `Omit<WireError, 'requestId'>` and the transport host adds `requestId`; `KeelwerkError` and
     `WireError` carry the deciding deny rule's `reason?`. Status: decided by the lead 2026-11-04
     (M1 plan, WP-08). Applied in: sections 10 and 16.4.6.
200. **The operator audience** (WP-08). The `operator` audience of `toWire` sees exactly what
     `development` sees (rule ids, unredacted `internal` messages with issues and details); only the
     public audience gets the redacted form. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-08). Applied in: sections 10 and 16.4.6.
201. **Injective physical names** (WP-08, WP-12). Entity names are snake-cased into table names like
     field names into columns, and entity and field names are camelCase without consecutive capitals
     (`invalidEntityName` at `defineModuleBase`, `invalidFieldName` at `defineEntity`); injectivity
     rests on that naming rule together with compose's `tableCollisions` and `columnCollisions`.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-08, WP-12). Applied in: sections 4.7, 5.1
     and 14.4.2.
202. **UUIDv8 part encoding** (WP-08). `deriveUuidV8(...parts)` hashes each part as a 4-byte
     big-endian length followed by its UTF-8 bytes; the encoding is irreversible, because receipt
     ids and external stream ids depend on it. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-08). Applied in: section 14.5.2.
203. **Hybrid clock overflow** (WP-08). A counter overflow within one millisecond advances the
     clock's millisecond part by one and restarts the counter, without waiting for the wall clock.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-08). Applied in: section 14.5.3.
204. **Definition refusals are named problems** (WP-12). `defineEntity`, `defineModuleBase` and
     `defineModule` refuse with a `KeelwerkError` `internal`, `core.internal` whose `details` is the
     `CompositionProblem`: `invalidTypeIdPrefix`, `uniquePersonalFieldTruncatedTags`,
     `uniquePersonalFieldSubjectKeys`, `containsNeedsMaxLength`, `invalidFieldName`,
     `invalidEntityName` and `partMountedTwice`. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-12). Applied in: section 4.7.
205. **The module value's behaviour members** (WP-12). The module value and `ModuleOf` carry
     `effects`, `executors`, `policies`, `reactions`, `fills` (from the literal's
     `extensionPoints`), `schedules`, `lifecycle`, `topics` and `changes`, contributed and
     conditional entries their own `actions`, `policies`, `reactions` and `fills`, and
     `defineModule` stamps each mounted part's reference as `ref`. Status: decided by the lead
     2026-11-04 (M1 plan, WP-12). Applied in: section 4.1.
206. **Row-level security settings and policy sets** (WP-11). A deployment-scope unit sets
     `keelwerk.deployment_id`, which admits control-root rows and `kw_scope_keys`; app roots admit
     `scope_id = coalesce(<tenant>, <backend>)`; namespace-scope units reach the queue tables
     through the `take` policy set and every other scoped table through the `maintenance` set.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-11). Applied in: section 14.3.7.
207. **Composite lane links** (WP-11). `kw_job_lanes` has `unique (id, scope_id)`, and `kw_jobs` and
     `kw_job_lane_counts` link to it by `foreign key (lane_id, scope_id)`, because foreign-key
     checks bypass row-level security; this departs from the DDL of entry 116 by these constraints
     only. Status: decided by the lead 2026-11-04 (M1 plan, WP-11). Applied in: section 9.5.2.
208. **Columns of the remaining framework tables** (WP-11). `kw_serials` keys on `(scope_id, entity,
     field, partition)` with `partition` the canonical JSON of the `per` values; `kw_subject_keys`
     has `key_id text`, `purpose` `data` or `index` and the key `(scope_id, key_id)`;
     `kw_value_keys` keys on `(scope_id, key_id)`; `kw_usage(scope_id, dimension, value)`;
     `kw_migrations.checksum` is hex text; the non-key columns of `kw_rate_buckets` and
     `kw_scope_keys` are `not null`. Stored format final from M1. Status: decided by the lead
     2026-11-04 (M1 plan, WP-11). Applied in: sections 12.2, 14.6.3, 14.7.4 and 15.1.4.
209. **Grants of the application role** (WP-11). The application role gets `select, insert` only on
     the append-only `kw_events` and `kw_shapes`, `select, insert, update, delete` on the other
     framework tables and `select` on `kw_migrations`; creating the role belongs to provisioning,
     not to the DDL. Status: decided by the lead 2026-11-04 (M1 plan, WP-11). Applied in: section
     14.3.7.
     Amended 2026-11-18: kernel maintenance on `kw_events` and `kw_shapes` runs through owner-owned
     `security definer` functions that the application role may only execute (first:
     `kw_purge_transient`, framework step 0004). The role keeps `select, insert` only. Applied in:
     14.3.7, 15.1.11.
210. **A read's position** (WP-10). A read's position is `kw_positions.next - 1`, the last position
     committed in the scope, and 0 for a scope that never appended (with entry 139). Status: decided
     by the lead 2026-11-04 (M1 plan, WP-10). Applied in: section 15.1.4.
211. **How a relation's keys read** (WP-10). In a relation descriptor `by` is the field on the
     related rows and `to` the field of the owning row it matches, for to-one and to-many relations
     alike. Status: decided by the lead 2026-11-04 (M1 plan, WP-10). Applied in: sections 6.3 and
     14.3.2.
212. **Quantifiers ignore archived rows** (WP-10). Relation quantifiers (`some`, `none`, `every`,
     `is`) do not count archived related rows, in both interpreters. Status: decided by the lead
     2026-11-04 (M1 plan, WP-10). Applied in: section 14.3.4.
213. **The scoping plugin covers `insert ... select`** (WP-10). An `insert ... select` into a scoped
     table must list the scope column and select the unit's value as a bound value, else
     `forbidden`; its inner query and an upsert's update branch carry the scope predicate. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-10). Applied in: section 14.4.3.
214. **The logger's signature** (WP-20). `Logger` methods take `(message, fields?)`, the message
     first, and `child(bindings)` returns a logger that adds the bindings to every line; the CLI's
     pino logger is adapted to it. Status: decided by the lead 2026-11-04 (M1 plan, WP-20). Applied
     in: section 11.
215. **Control entity fields and the `invocation` tenancy** (WP-20). `core.placement`,
     `core.namespace`, `core.operatorToken`, `core.process`, `core.commandReceipt` and `core.effect`
     have the fields of the table in section 3.1, backend and tenant `status` is `active` or
     `suspended`, and `core.commandReceipt` and `core.effect` use the core-only tenancy
     `invocation`, riding in the scope of the unit that writes them. Status: decided by the lead
     2026-11-04 (M1 plan, WP-20). Applied in: sections 3.1, 4.2, 14.3.2 and 16.2.2. Amended
     2026-11-11: `invocation` is no longer core-only; a module may declare an invocation-tenancy
     entity (WP-94, entry 399). Applied in: sections 3.1, 4.2 and 14.3.2.
216. **Processes and scaling members** (WP-20). `processes.<name>` is a `ProcessDefinition`
     (`roles`, `capabilities?`, `slots?`, `placements?`, `provider?`, `scale?: { min?, max?,
     maxPerNode? }`, `drainSeconds?`), and `scaling` is `DeploymentScaling` (`maxProcesses?`,
     `maxCostPerHour?`, `providers?: { [name]: { max? } }`). Status: decided by the lead 2026-11-04
     (M1 plan, WP-20). Applied in: section 4.6.
217. **Contributions to the implicit core** (WP-20). Contributions to `core` are always active and
     need no dependency: `contributionsOutsideDependencies` exempts `core`;
     `defineTransportModule`'s `requires` is optional, and an `extensionPoints` mount takes a list
     of values as well as a `defineFill` part. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-20). Applied in: section 5.6.
218. **Runtime members of the app value** (WP-20, WP-27). The app value carries `kind`, `id`,
     `modules` (core first), `execution`, `appActions`, `authorization`, `policies`, `api`, `flags`
     and `registry`, the composed `Registry` built once at definition, with the derived types under
     the optional type-only key `'~types'`. Status: decided by the lead 2026-11-04 (M1 plan, WP-20,
     WP-27). Applied in: section 4.5.
219. **Typed outputs that are not shapes** (WP-20, WP-33). `output: typedOutput<T>()` types a result
     by `T` alone; the registry holds a permissive schema marked as typed output and the surface
     describes it as an open object (`core.introspect` and `core.capabilities` use it). Status:
     decided by the lead 2026-11-04 (M1 plan, WP-20, WP-33). Applied in: section 4.3.
220. **Generated files stay under Biome** (WP-21). `*.generated.ts` files stay under Biome's check
     (only `generated/` directories are excluded), so generators sort imports as Biome's organizer
     does, and drift checks ignore the producer's version. Status: decided by the lead 2026-11-04
     (M1 plan, WP-21). Applied in: section 13.7. Amended 2026-11-11: generated files name no
     generator version (entry 268), so drift checks have none to ignore (lead decision, F-13 change
     note before the first publish). Applied in: section 13.7.
221. **Generator aliases and contributed references** (WP-21). Import aliases are the camel case of
     scope, target and export (`credentialSelf`, `accountsProfileSelf`), a part with neither adding
     its kind (`postEffect`); a contributed part's reference is `<module>.<target
     module>.<entity>.<name>`; the literal gets `migrations` only when the package has the
     directory; the Node-only generator entry points are on `@keelwerk/core/manifest`. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-21). Applied in: sections 13.7, 22 and 23.5.
222. **A deny rule with fields is field-level only** (WP-16). A deny rule that lists `fields` hides
     those fields from the rows it matches, or forbids writes that change them (tested on the
     pre-image), and never denies the row or the action. Status: decided by the lead 2026-11-04 (M1
     plan, WP-16). Applied in: section 8.1.
223. **Deny rules apply to public actions** (WP-16). `auth: { public: true }` removes the need for
     an allow rule, never the deny rules: a deny whose `when` holds, or whose `where` covers every
     row, stops a public action at the gate. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-16). Applied in: sections 7.3 and 8.2.
224. **Deployment actions for operators only** (WP-16). Deployment-scope actions are reachable by
     operator principals only; the system principal is refused too, and the earlier widening to
     system principals is withdrawn. Status: decided by the lead 2026-11-04 (M1 plan, WP-16).
     Applied in: section 8.8.
225. **`relation.through`** (WP-16, WP-22). `relation.through(module, entity, { join, by, to, via
     })` (and `.own`) joins the join rows whose `by` equals the owner's `to`, then the target rows
     whose `id` equals the join rows' `via`; the descriptor keeps `keys: { by, to }` and `through: {
     module, entity, by, to, via }`. Status: decided by the lead 2026-11-04 (M1 plan, WP-16, WP-22).
     Applied in: sections 6.3 and 14.3.2.
226. **Policy overrides** (WP-16, WP-27). The engine applies `PolicyOverrides { disable?, add?,
     replace? }` (`applyPolicyOverrides`); a disabled rule stays in the set marked disabled, and the
     problems are `unknownDisabledRule`, `unknownReplacedModule`, `duplicateRuleId` and
     `invalidAddedRules`. Status: decided by the lead 2026-11-04 (M1 plan, WP-16, WP-27). Applied
     in: sections 4.7 and 8.7.
227. **Relation operators by cardinality** (WP-16). `RelationOps` follows cardinality: `some`,
     `none` and `every` over a to-many relation, `is` over a to-one relation. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-16). Applied in: section 8.3.
228. **Capability sets as text** (WP-13). A lane's capability set is stored as the job's
     capabilities, distinct, sorted and joined by a comma, and the empty string for none. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-13). Applied in: section 14.3.9.
229. **Dead letters write history** (WP-13). A job made dead also writes its `kw_job_history` row
     (outcome `dead`), beside keeping its input in `kw_jobs` until replayed or discarded. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-13). Applied in: section 14.3.9.
230. **What a job key does** (WP-13). Keys act on a pending job of the same key and lane: `keep`
     returns it, `coalesce` keeps it and moves its `runAt` to the earlier time (available at once
     when due), and `replace` finishes it as `cancelled`, with history, and enqueues the new job.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-13). Applied in: section 14.3.9. Amended
     2026-11-11: the key mode `append` looks no pending job up; the new job joins the key's FIFO as
     a follower (`ordering: 'fifo-per-key'`), so every job of the key runs, in order (WP-92).
     Applied in: sections 9.5.1, 9.5.2 and 14.3.9.
231. **`readAll`'s next position** (WP-13). `EventStore.readAll(after)` returns `next` as the
     position of the last event returned, or `after` when none was. Status: decided by the lead
     2026-11-04 (M1 plan, WP-13). Applied in: section 15.1.11.
232. **The shape of a new event and the envelope's scope** (WP-13). `NewEvent` carries `shape`, the
     shape id of its payload, and the envelope's `scope` is the appending unit's `Scope`, the
     deployment form included, never a fake id. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-13). Applied in: sections 15.1.3 and 15.1.11.
233. **`count` and `exists` leave archived rows out** (WP-13). `RowStore.count` and
     `RowStore.exists` agree with `find`: archived rows are left out. Status: decided by the lead
     2026-11-04 (M1 plan, WP-13). Applied in: section 14.3.2.
234. **Acknowledged receipts are kept** (WP-13). `ReceiptStore.acknowledge` sets `acknowledgedAt`
     and deletes nothing; an acknowledged receipt stays until it expires. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-13). Applied in: section 15.1.7.
235. **In-memory units and timeouts** (WP-13). The in-memory adapter runs one read-write unit per
     namespace at a time, and a unit that waits longer than its `timeoutMs` fails with
     `unavailable`, `core.timeout`. Status: decided by the lead 2026-11-04 (M1 plan, WP-13). Applied
     in: sections 10, 14.3.6 and 14.3.7.
236. **Runtime composition problems** (WP-27). `defineApp` names the runtime problems
     `invalidModuleIds`, `invalidAppId`, `camelCaseCollisions`, `dependencyCycles`,
     `duplicateNames`, `duplicateActions`, `duplicateReactions`, `reservedActionNames`,
     `reservedEventNames`, `reservedFieldNames`, `invalidActionName`, `invalidRelationName`,
     `invalidEventName`, `columnCollisions`, `tableCollisions`, `offlineCommands`,
     `prepareNeedsSyncExecution`, `readRuleFields`, `unknownExtensionPoints`,
     `singleExtensionPointFillers`, `unknownScheduleActions`, `unresolvedPartReferences`,
     `inlineExecutorCapabilities`, `unknownHooks` and `asyncReactionsUnavailable`;
     `emptyExtensionPoints` is a compose warning and a boot error; the app is refused with the first
     error. Status: decided by the lead 2026-11-04 (M1 plan, WP-27). Applied in: sections 3.3, 4.7,
     5.1, 5.5, 7.3, 7.9.6, 8.1, 9.5.6 and 14.4.2. Amended 2026-11-11: `asyncReactionsUnavailable` is
     a boot check that reads the event worker's `runs` (WP-92). Applied in: sections 4.7 and 7.7.
     Amended 2026-11-12: the runtime problems gain `mismatchedScheduleScopes` and
     `invalidScheduleDurations` (WP-82). Applied in: sections 4.7 and 9.5.6.
237. **Track ids in the registry** (WP-27). `TrackRef.track` is the 14.6.1 track id: the owner
     module's id for its own fields, the contributor's track for contributed ones. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-27). Applied in: section 14.6.1.
238. **Tags per track** (WP-27). An omitted `.tag(n)` is allocated per track, from 1 in declaration
     order and skipping declared tags, so switching a contribution or conditional part off never
     shifts another track's tags. Status: decided by the lead 2026-11-04 (M1 plan, WP-27). Applied
     in: section 4.2.
239. **PGlite's own driver** (WP-14). PGlite runs Kysely's PostgreSQL dialect over an own driver
     (the stock one wraps `begin` in `pglite.transaction()` and destroys the instance), which
     refuses transactions the unit does not own; one session means one unit at a time, `jobs:
     'single-writer'`, and no enforced `statement_timeout`. Status: decided by the lead 2026-11-04
     (M1 plan, WP-14). Applied in: sections 14.3.6 and 14.3.7.
240. **Cross-scope reads as nested savepoints** (WP-14, WP-22). `Unit.nested(fn, { as?, readOnly?
     })`: the only `as` allowed is a tenant unit's own backend with `readOnly: true`, anything else
     is `forbidden`, `core.forbidden`, on every adapter; a single-session adapter reads backend
     entities that way, with the scope settings swapped and restored. Status: decided by the lead
     2026-11-04 (M1 plan, WP-14, WP-22). Applied in: sections 14.3.2 and 14.3.6.
241. **The deployment's wake-up id** (WP-14). A deployment-scope unit's wake-up names the scope by
     the deployment's id. Status: decided by the lead 2026-11-04 (M1 plan, WP-14). Applied in:
     section 15.2.5.
242. **The deployment id reaches adapters** (WP-15). The runtime hands every adapter the
     deployment's id as `AdapterEnvironment.deploymentId`; it is no member of the deployment file
     and no factory option, and deployment-scope units are scoped to it. Status: decided by the lead
     2026-11-04 (M1 plan, WP-15). Applied in: sections 4.6 and 14.3.2.
243. **Pool timeouts** (WP-15). The PostgreSQL pool sets `idle_in_transaction_session_timeout` to 30
     seconds and a connect timeout of 10 seconds, the placement options `idleInTransactionTimeoutMs`
     and `connectionTimeoutMs`; unknown option keys are refused. Status: decided by the lead
     2026-11-04 (M1 plan, WP-15). Applied in: section 14.3.6.
244. **Minimum PostgreSQL 18** (WP-15). `connect` refuses a PostgreSQL server older than 18, the
     only major verified. Status: decided by the lead 2026-11-04 (M1 plan, WP-15). Applied in:
     section 14.3.7.
245. **Statement timeouts** (WP-15). A cancelled statement (SQLSTATE 57014) is `unavailable`,
     `core.timeout`, like every exceeded unit timeout. Status: decided by the lead 2026-11-04 (M1
     plan, WP-15). Applied in: sections 10 and 14.3.6.
246. **Schemas of `json` nodes** (WP-18). A `json` field node carries `input` and `output` JSON
     Schemas (`schema` repeats `output`), and `field.json` over a `shape` is projected as that
     shape's `shape` node. Status: decided by the lead 2026-11-04 (M1 plan, WP-18). Applied in:
     section 16.2.3.
247. **Decimal nodes carry precision and scale** (WP-18). The `decimal` field node carries the
     field's `precision` and `scale`. Status: decided by the lead 2026-11-04 (M1 plan, WP-18).
     Applied in: section 16.2.3.
248. **Merge types `max` and `min`** (WP-18, WP-27). The merge types of the field model include
     `max` and `min`, so `FieldDescriptor.merge` and `FieldNodeBase.merge` list them (their offline
     rule is an open point below). Status: decided by the lead 2026-11-04 (M1 plan, WP-18, WP-27).
     Applied in: sections 14.3.2 and 16.2.3.
249. **Serial fields are read-only** (WP-18). A `serial` field node has access `read`: it is never
     an input, and its JSON Schema is `readOnly`. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-18). Applied in: section 16.2.3.
250. **Maskable members in output schemas** (WP-18). In derived output schemas a `maskable` member
     is not `required`, because a rule may hide it from a row. Status: decided by the lead
     2026-11-04 (M1 plan, WP-18). Applied in: section 16.2.3.
251. **`void` has no wire form** (WP-18, WP-26). A `void` input means the request carries no body
     and is never read; a `void` output answers without one (REST: 204). Status: decided by the lead
     2026-11-04 (M1 plan, WP-18, WP-26). Applied in: sections 16.2.3 and 16.5.2.
252. **Sealed column padding** (WP-17). A sealed value is padded with `0x80` then zeros to a
     multiple of 16 bytes, so it takes its length plus one rounded up to 16, plus 45 bytes. Stored
     format final from M1. Status: decided by the lead 2026-11-04 (M1 plan, WP-17). Applied in:
     section 14.7.9.6.
253. **Length-prefixed associated data and HKDF info** (WP-17). Every `‖` list of associated data
     and HKDF info is encoded as parts each prefixed with a 4-byte big-endian length, with
     parameters as canonical JSON. Stored format final from M1. Status: decided by the lead
     2026-11-04 (M1 plan, WP-17). Applied in: sections 14.7.4 and 14.7.9.7.
254. **Wrapped scope keys** (WP-17). A wrapped scope key is a format byte, the master key version (4
     bytes), a 12-byte nonce and the ciphertext with its tag, bound by its associated data to level,
     scope id and version (refines entry 175). Status: decided by the lead 2026-11-04 (M1 plan,
     WP-17). Applied in: section 14.7.4.
255. **The `SecretRef` text** (WP-17). A sealed value's `SecretRef` text is `kwv1.<key
     id>.<nonce>.<ciphertext>`, nonce and ciphertext in base64url. Status: decided by the lead
     2026-11-04 (M1 plan, WP-17). Applied in: sections 14.7.4 and 17.7 (G4).
256. **Argon2id hashes as PHC strings** (WP-17). Password hashes are PHC strings
     `$argon2id$v=19$m=…,t=…,p=…$<salt>$<tag>` (unpadded base64), so verification reads its
     parameters from the hash. Stored format final from M1. Status: decided by the lead 2026-11-04
     (M1 plan, WP-17). Applied in: section 17.2.2.
257. **Token details** (WP-17). The token verifier is the HMAC of the secret's base32 text under
     HKDF with an empty salt, stored as 64 hex characters; a prefix matches `[a-z][a-z0-9]{0,15}`
     and a secret has 16 to 128 bytes (refines entry 152). Status: decided by the lead 2026-11-04
     (M1 plan, WP-17). Applied in: section 17.2.2.
258. **The event-loop rule, measured** (WP-17). The computation pool's 5 ms rule is asserted on the
     main thread's CPU bursts, not on wall-clock event-loop lag, which machine load distorts.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-17). Applied in: section 17.2.2.
259. **`--wait` with an optional value** (WP-19). `--wait` and `--wait-effects` take an optional
     value through Stricli's `inferEmpty`; the bare flag waits without a limit. Status: decided by
     the lead 2026-11-04 (M1 plan, WP-19). Applied in: section 16.9.4.
260. **The credentials file** (WP-19). `credentials.json` is `{ "credentials": { "<key>": { "token":
     "<token>" } } }`, keyed by the profile's `credential`, else the profile name. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-19). Applied in: section 16.9.6.
261. **Deployment file lookup** (WP-19). Project mode looks for the deployment file from the working
     directory upwards, taking the nearest directory that holds `keelwerk.config.ts` or
     `.launchway/deployment.ts`, the former first (refines entry 90). Status: decided by the lead
     2026-11-04 (M1 plan, WP-19). Applied in: section 16.9.1.
262. **CLI exit codes for an unreachable deployment and an interrupt** (WP-19). A deployment the CLI
     cannot reach is `unavailable`, `cli.unreachable`, tried three times and then exit code 10; an
     interrupt exits with 130. Status: decided by the lead 2026-11-04 (M1 plan, WP-19). Applied in:
     section 16.9.5.
263. **The receipt table** (WP-22). `core__command_receipt` stores the command's scope in `scope_id`
     (tenant, backend or deployment id), primary key `(scope_id, id)`, unique `(scope_id,
     command_id)`, with the entity's system columns and `acknowledged_at`; its policy admits the
     unit's tenant, backend or deployment id. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-22). Applied in: section 15.1.7.
264. **Key material through the adapter's key wrapper** (WP-22). The SQL adapters wrap subject and
     value key material through the key wrapper the core's key service provides (`keyWrapper`),
     bound to the key id; without it their key stores refuse. Status: decided by the lead 2026-11-04
     (M1 plan, WP-22). Applied in: section 14.7.4.
265. **Bucket key bytes** (WP-22). `kw_rate_buckets.bucket` holds the UTF-8 bytes of the HMAC text
     the kernel passes to `BucketStore.take` (refines entry 156). Status: decided by the lead
     2026-11-04 (M1 plan, WP-22). Applied in: section 12.2.
266. **Derived column names** (WP-23). A personal field's derived columns are named `<field
     column>__<query>` (`__eq`, `__prefix`, `__contains`, `__order`). Status: decided by the lead
     2026-11-04 (M1 plan, WP-23). Applied in: section 14.7.9.6.
267. **Track directories and contract files** (WP-23). A track's directory derives from its id
     (`own`, `to-<target>`, `when-<module>`, `to-<target>.when-<module>`, several `when` modules
     joined with `+` in sorted order), and a change with contract steps is split into `NNNN-<name>`
     and `NNNN-<name>-contract`. Status: decided by the lead 2026-11-04 (M1 plan, WP-23). Applied
     in: section 14.6.1.
268. **JSON artefacts carry no comment header** (WP-23, WP-26, WP-33). JSON artefacts carry no
     comment header: the API surface document is the surface itself (sorted keys, two-space
     indentation), a snapshot names its format in `format`, and the OpenAPI document carries the
     header as `x-keelwerk-generated` with `producerVersion`, which drift checks ignore. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-23, WP-26, WP-33). Applied in: section 13.7.
     Amended 2026-11-11: generated files no longer name the generator's version; the header is
     `Generated by keelwerk from <source>. Do not edit. Format <format id>.`, the OpenAPI member
     `x-keelwerk-generated` carries no `producerVersion`, and a release changes version numbers only
     (lead decision, F-13 change note before the first publish). Applied in: sections 13.7 and 23.5.
269. **A required column added later** (WP-23). A required column added to an existing table is
     added nullable and tightened by an `alterColumn` in the contract file, instead of carrying a
     database default until a contract step. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-23). Applied in: section 14.6.4.
270. **One `dropColumn` per column** (WP-23). The planner writes one `dropColumn` step per column.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-23). Applied in: section 14.6.2.
271. **The owner connection** (WP-23). Migrations and provisioning connect as the owner role through
     `PostgresAdapterOptions.ownerUrl`; without it `schema.apply` and `schema.provision` refuse with
     `unsupported`. Status: decided by the lead 2026-11-04 (M1 plan, WP-23). Applied in: sections
     14.3.7 and 14.6.6.
272. **`loadMigrations` in the data package's main entry** (WP-23). `loadMigrations` stays in
     `@keelwerk/data`'s main entry, a Node package; PGlite has the subpath `/pglite`. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-23). Applied in: section 22.
273. **A method an endpoint does not take** (WP-24). A method an endpoint does not take answers 405
     with `Allow`, kind `unsupported`, code `core.unsupported`. Status: decided by the lead
     2026-11-04 (M1 plan, WP-24). Applied in: section 16.4.6.
274. **Response compression in M2** (WP-24). The host's compression of non-streaming responses
     arrives in M2; M1 sends responses uncompressed. Status: decided by the lead 2026-11-04 (M1
     plan, WP-24). Applied in: section 16.3.3.
275. **The own-host origin match** (WP-24). An `Origin` matches the request's own host only over
     `https:`, unless the request came over plain HTTP or the host is loopback; only a bearer token
     exempts a cookie request from the origin check. Status: decided by the lead 2026-11-04 (M1
     plan, WP-24). Applied in: section 16.4.10.
276. **The deprecation link** (WP-24, WP-25). The host's `Link` with `rel="deprecation"` for a
     deprecated API version points at `</_keelwerk/v1/capabilities>`, REST's for a deprecated action
     at its `/docs` page, and both are appended to other links. Status: decided by the lead
     2026-11-04 (M1 plan, WP-24, WP-25). Applied in: section 18.5.
277. **Development comes from the mount context** (WP-25). `MountContext.development` is set by the
     runtime in development, and transports take the `development` error audience and their docs
     page from it, never from a static option. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-25). Applied in: sections 16.3.2 and 16.3.5.
278. **Idempotent replays are marked** (WP-25). The invoker sets `replayed: true` on the outcome of
     an idempotent replay, which REST reports as `Idempotent-Replayed: true`. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-25). Applied in: sections 16.4.8 and 16.8.2.
279. **Receipt ids and the receipt `Location`** (WP-25). A receipt's id is the `rcpt_` TypeID of the
     UUIDv8 of scope id and command id (`commandReceiptId`), and an accepted REST command answers
     202 with `Location: <mount path>/core/command-receipts/<receipt id>`. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-25). Applied in: sections 14.5.2 and 15.1.7.
280. **What `HttpContext.basePath` means** (WP-25). `basePath` is the tenant path prefix the host
     consumed during scope resolution; the host hands the request on with its URL unchanged, and a
     transport joins `basePath` with its own prefix and never strips a prefix itself. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-25). Applied in: section 16.3.3.
281. **Cookie names** (WP-25). A cookie hint whose name does not start with `__Host-` is the
     transport check problem `cookieName`. Status: decided by the lead 2026-11-04 (M1 plan, WP-25).
     Applied in: section 16.4.10.
282. **Strong `If-Match`** (WP-25). `If-Match` compares strongly: exactly one strong tag holding a
     version, or `*`; a weak tag or several tags are `core.malformed_request`. Status: decided by
     the lead 2026-11-04 (M1 plan, WP-25). Applied in: section 16.4.9.
283. **Type budgets at measured plus 15 %** (WP-28). The instantiation budgets are the counts the
     core's synthetic apps measured on 2026-11-04 plus 15 % (fold 590,000 and 1,265,000, whole
     program 1,840,000 and 3,180,000 at 25 and 40 modules), with the reason in `budgets.json`,
     replacing the spike-derived figures of entry 103; the core's DSL type fixtures are exempt from
     the declaration limits. Status: decided by the lead 2026-11-04 (M1 plan, WP-28). Applied in:
     section 13.11.
284. **Exclusive problem schemas** (WP-26). Each declared error's `oneOf` is discriminated by
     `code`, and its generic `Problem` member excludes the declared codes, so the `oneOf` is
     exclusive; OpenAPI 3.2 adds `discriminator.defaultMapping`. Status: decided by the lead
     2026-11-04 (M1 plan, WP-26). Applied in: section 16.5.5.
285. **The client's attempt result** (WP-29). `attempt` returns, on success, the `commandId` it sent
     and the `effects` the envelope reported, beside the value; `waitForEffects` takes those
     references. Status: decided by the lead 2026-11-04 (M1 plan, WP-29). Applied in: section
     16.8.4.
286. **No body for `GET` and `DELETE`** (WP-26). Instance commands on `GET` and `DELETE` (the
     generated archive) carry no body and take their members from the query string. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-26). Applied in: section 16.5.2.
287. **Instance queries by representability** (WP-26). An entity instance query is `GET
     /{m}/{c}/{id}/{a}` when its input is query-string representable, otherwise `POST` (and `QUERY`
     with OpenAPI 3.2). Status: decided by the lead 2026-11-04 (M1 plan, WP-26). Applied in: section
     16.5.1.
288. **A missing reference target** (WP-34). A write whose `ref` points at a missing target is
     `conflict`, `core.reference_missing`, on every adapter: the SQL adapters map foreign-key
     violation 23503 to it, the in-memory adapter checks the target in the same unit; the core
     registers the code. Status: decided by the lead 2026-11-04 (M1 plan, WP-34). Applied in:
     section 10.
289. **Concurrent units are the caller's flag** (WP-32). `AdapterCapabilities` has no member for
     concurrent units in M1; `runRead`'s `concurrentUnits?: boolean`, absent meaning `false` (the
     savepoint path), says so until the invoker supplies it. Status: decided by the lead 2026-11-04
     (M1 plan, WP-32). Applied in: section 14.3.6.
290. **The Maybe accessor's inner generator** (WP-32). When the function given to `ifPresent`
     returns a generator or a value instead of a request, it is kept beside the `MaybeRequest` and
     driven by its answerer. Status: decided by the lead 2026-11-04 (M1 plan, WP-32). Applied in:
     section 7.9.3.
291. **Plans of the caller's views** (WP-32). `ctx.target` and `forCaller()` on the entity the
     invoked action is mounted on use that action's own plan; `forCaller()` on any other entity uses
     the plan of its generated `query`. Status: decided by the lead 2026-11-04 (M1 plan, WP-32).
     Applied in: section 7.3.
292. **The `queryState` seam** (WP-32). The read path renders a `query` load's `queryState` through
     `runRead`'s `queryState?: QueryStateEncoder`, the decimal position by default, where the signed
     token of section 15.2.6 plugs in. Status: decided by the lead 2026-11-04 (M1 plan, WP-32).
     Applied in: section 15.2.6.
293. **Flag keys** (WP-32). A flag request's key is `<module id>.<flag>`. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-32). Applied in: section 7.9.3.
294. **No history loads in M1** (WP-32). `ctx.load.<m>.<e>.history` fails with `internal`,
     `core.request_not_allowed` in M1 (entry 126). Status: decided by the lead 2026-11-04 (M1 plan,
     WP-32). Applied in: section 7.9.3.
295. **What `ctx.ask` reaches** (WP-32). `ctx.ask` reaches query actions of the asking module and of
     the modules it requires or lists as optional, never generated actions. Status: decided by the
     lead 2026-11-04 (M1 plan, WP-32). Applied in: section 7.9.3.
296. **Contributed fields reach their contributor only** (WP-32). A contributed field reaches only
     its contributor's parts, whichever module loads the row, and hidden and verifier fields only
     their owner's; reads apply no `when` gating, because the registry materialises only active
     contributions. Status: decided by the lead 2026-11-04 (M1 plan, WP-32). Applied in: section
     14.8.1.
297. **Bare job group ids** (WP-31). A job group's id is the bare declared key, the scope is its
     `scope_id` column, and `kw_job_groups` has no primary key but `unique nulls not distinct
     (scope_id, id)`; the take's group check joins on `g.scope_id is not distinct from j.scope_id
     and g.id = j.group_id` (amends entries 116 and 127). Status: decided by the lead 2026-11-04 (M1
     plan, WP-31). Applied in: sections 9.5.2 and 9.5.3.
298. **Shape ids as bytes** (WP-31). `kw_events.shape_id` and `kw_shapes.shape_id` hold the 32 hash
     bytes (`bytea`), hex on the API. Status: decided by the lead 2026-11-04 (M1 plan, WP-31).
     Applied in: sections 15.1.2 and 15.1.11.
299. **Unknown stream types are refused** (WP-31). Every adapter refuses an append to a stream type
     that is not an entity the unit knows, with `internal`. Status: decided by the lead 2026-11-04
     (M1 plan, WP-31). Applied in: section 15.1.2.
300. **The end of a SQL unit** (WP-15, WP-31). A SQL unit ends with a probe statement (so a
     swallowed error never reports a commit that was rolled back), then the work registered with the
     session's `beforeCommit` in order with the commit tail last, then `commit`; work registered in
     a rolled-back savepoint is discarded. Status: decided by the lead 2026-11-04 (M1 plan, WP-15,
     WP-31). Applied in: section 14.3.6.
301. **The event's schema version is stored** (WP-31). `kw_events.schema_version integer not null`
     is a column, the envelope and `StoredEvent` carry `schemaVersion`, the hash covers it and
     upcasters select by it. Stored format final from M1. Status: decided by the lead 2026-11-04 (M1
     plan, WP-31). Applied in: sections 15.1.2 and 15.1.3.
302. **Namespace job groups** (WP-31). A job group that spans the namespace (`scope_id` null) is
     created and re-limited only by `JobStore.provisionGroup` in a namespace-scope or provisioning
     unit; tenant units only read it, so tenants never wait on each other, and enqueueing into an
     unprovisioned one fails with `internal`. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-31). Applied in: sections 9.5.2, 14.3.9 and 15.1.4.
303. **Stream-version conflicts in the commit tail** (WP-31). The commit tail inserts events with
     `on conflict on constraint ... do nothing returning position`, because forced row-level
     security hides a 23505's detail, and fails the unit with `conflict`, `core.version_mismatch`
     for the events whose positions did not come back. Status: decided by the lead 2026-11-04 (M1
     plan, WP-31). Applied in: sections 15.1.2 and 15.1.4.
304. **Rule conditions in the composition report** (WP-33). The composition report lists a rule's
     conditions only by which callbacks it has (`where`, `check`, `when`), because rendering them
     needs a principal. Status: decided by the lead 2026-11-04 (M1 plan, WP-33). Applied in: section
     16.2.6.
305. **Introspection answered by the runtime** (WP-33). `core.introspect` has no `read` of its own;
     the runtime answers it from the derived surface, open to user, service and operator principals
     by its default rule. Status: decided by the lead 2026-11-04 (M1 plan, WP-33). Applied in:
     section 16.2.5.
306. **Actions newer than a version** (WP-33). An action whose `since` is later than a surface's API
     version is absent from that version's surface; the core module's actions are in every version.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-33). Applied in: section 16.2.4.
307. **Derivation errors refuse the app** (WP-33). `defineApp` derives the surface of every API
     version before it composes and refuses on any derivation error problem (an undescribable
     schema, `undefinedErrors`, `conflictingErrors`). Status: decided by the lead 2026-11-04 (M1
     plan, WP-33). Applied in: section 16.2.4.
308. **Track activity is not a schema state** (WP-34). `SchemaOperations` has no operation that
     marks a track inactive and read-time defaults are kernel behaviour, so the adapter conformance
     toggle-then-rebuild cases cover provisioning and rebuilding only. Status: decided by the lead
     2026-11-04 (M1 plan, WP-34). Applied in: section 14.6.5.
309. **`countBefore` with a vanished anchor** (WP-34). `countBefore` counts the query's rows before
     the anchor, also when the anchor is outside the filtered result; for an anchor whose row no
     longer exists the contract defines no answer. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-34). Applied in: sections 14.3.2 and 14.3.5.
310. **In-memory instants at milliseconds** (WP-34). The in-memory adapter keeps instants at
     millisecond precision, as the columns store them. Status: decided by the lead 2026-11-04 (M1
     plan, WP-34). Applied in: sections 14.3.7 and 14.5.3.
311. **Kernel misuse of a unit** (WP-34). A write inside a read-only unit and an event append in a
     namespace-scope unit are `internal`, `core.internal`, with a message naming the cause. Status:
     decided by the lead 2026-11-04 (M1 plan, WP-34). Applied in: sections 14.3.6 and 15.1.2.
312. **The admission input** (WP-06). An admission rule receives `AdmissionInput { action, scope,
     principal, request, input }`, `input` being the wire form before `validate`, and returns an
     `AdmissionVerdict` (`charge` with a `BucketDemand`, or `refuse`). Status: decided by the lead
     2026-11-04 (M1 plan, WP-06). Applied in: section 12.2.
313. **Lifecycle hook names** (WP-27). The lifecycle hooks are `onBackendCreated`, `onTenantCreated`
     and `onTenantArchived`, the names of the `lifecycle` mount; another name is `unknownHooks`.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-27). Applied in: section 3.3.
314. **The decision record's JSON encoding** (WP-31). In `kw_events.meta` a recorded read's `at` is
     decimal text and a sealed input's bytes are base64url, pinned by a golden test of the commit
     tail. Stored format final from M1. Status: decided by the lead 2026-11-04 (M1 plan, WP-31).
     Applied in: section 7.9.6.

Open points raised by the same packages, for their owners:

315. **Completions without `@stricli/auto-complete`** (WP-19). The CLI depends on
     `@stricli/auto-complete` but no command uses it yet: a) the completion scripts of section
     16.9.9 use it; b) the CLI writes its own and drops the dependency. WP-58 decides. Status: open,
     for WP-58 (concerns sections 16.9.1 and 16.9.9). Decided 2026-11-05: b), entry 432.
316. **The scaffold's module test** (WP-30). `keelwerk new module` writes `test/alone.test.ts`
     composing with `defineApp`, because `createLocalClient` arrives with the harness; it moves to
     `createLocalClient` as section 16.9.8 specifies. Status: open, for WP-39 (concerns section
     16.9.8). Decided 2026-11-05: moved to `createLocalClient`, entry 433.
317. **Layouts for transport and adapter modules** (WP-30). Sections 16.9.8 and 23.14 give no layout
     for `keelwerk new module --kind transport|adapter`, and only domain modules are scaffolded; the
     layout of the other two kinds is to decide. Status: open, for WP-61 (concerns sections 16.9.8
     and 23.14).
318. **The licence of a scaffolded package** (WP-30). A scaffolded `package.json` has no `license`
     member (the templates are pure): a) a `--license` flag; b) inherit the root package's licence.
     To decide before the first publish. Status: open, for the lead (concerns section 16.9.8).
     Decided 2026-11-10: a), with b) as the flag's default, entry 481.
319. **Custom inputs that are not shapes** (WP-33). A custom action whose input is not a shape
     reaches the registry as a permissive schema (`action-entry-of.ts` drops the original) and
     surfaces as an open `foreign` node, which the REST check refuses; keeping the original schema
     is the registry owner's question. Status: open, for WP-27's owner (concerns section 16.2.2).
320. **The introspection setting** (WP-33). The backend setting that makes `core.introspect` public
     or operator-only, and the runtime's answer to the action, arrive with the core module's
     runtime. Status: open, for WP-43 (concerns section 16.2.5). Decided 2026-11-05: entry 354.
321. **Two forms of `SecretRef`** (WP-17, WP-32). The key service reads a sealed value's reference
     `kwv1.<key id>.<nonce>.<ciphertext>`, while a row loaded by a part carries `{ ref:
     '<entity>/<id>/<field>' }`; how a reveal resolves the row form to the sealed value is WP-48's
     to settle. Status: open, for WP-48 (concerns sections 14.7.4, 14.8.1 and 17.7 (G4)). Decided
     2026-11-05 (S-80): entry 367.
322. **The command receipt entity** (WP-22). `core.commandReceipt` declares `commandId` and `status`
     (`accepted`, `succeeded`, `failed`), while the receipt store and table use `pending`,
     `accepted`, `completed` and `failed` and the full field list of section 15.1.7; the entity's
     fields and the column of a backend command's receipt in a tenant namespace are open. Status:
     open, for WP-38, WP-43 (concerns section 15.1.7). Decided 2026-11-05: entries 337, 396 and 398.
323. **The offline rule of `max` and `min`** (WP-18). The field model and the descriptors carry the
     merge types `max` and `min`, for which section 15.3.4 states no ingest rule. Status: open, for
     the M6 sync design (concerns section 15.3.4).
324. **The server's clock node id** (WP-08). The node id of a server process's hybrid clock (`s`
     plus ten random base32 characters, section 14.5.3) is supplied by the runtime. Status: open,
     for WP-43 (concerns section 14.5.3). Decided 2026-11-05: entry 355.
325. **Issuing operator tokens** (WP-20). `core.operatorToken.issue` is left out of `Core` until the
     entity-command option for commands that create (no `InstanceInput`) exists. Status: open, for
     WP-56 (concerns section 3.1). Decided 2026-11-05: entry 406.
326. **The cost of the fold** (WP-28). WP-47 investigates the fold cost of `consume.ts`, and WP-63
     records the budgets of the portal and conformance apps (entry 136). Status: open, for WP-47,
     WP-63 (concerns section 13.11). Decided 2026-11-05: entry 429.

## P. M1 follow-ups from work packages 35–64 (2026-11-05)

The M1 work packages 35 to 64 settled more rules the specification left open or stated otherwise:
the gap entries S-63 to S-114 of the M1 plan (each decided at its package's review, several
amended in place), the change notes of the frozen interfaces dated 2026-11-05, the STATE entries
marked SPEC FOLLOW-UP from WP-35 on and the lead decisions recorded with them. Where a source was
ambiguous the merged code (main at `cae5d19`) decided, and the entry says so ("as built"). The
specification pass of 2026-11-05 wrote them into architecture.md, where section 26.1 lists them by
number; earlier text that a decision supersedes is kept and marked "(amended 2026-11-05: ...)".
Points that only brought the architecture text in line with an entry of sections N or O get no
entry. The open points at the end are questions for the owners named; until they are answered the
architecture text describes what is built.

327. **Polling the change feed** (WP-35). A notifier's first poll names every scope that has events
     (a baseline taken at the head could miss a commit between the first read and the baseline), so
     a wake-up may repeat when poll and `notify` both name a scope; a payload `<namespace>:*` means
     every scope of the namespace; a namespace id is parsed up to its last colon (scope ids never
     contain one); `pollChangeFeed` takes an injected sleep, because `@keelwerk/data` imports no
     `node:*` module. The PostgreSQL adapter declares `changeFeed: 'notify'`, and
     `PostgresAdapterOptions` extends `AccelerationOptions`. Status: decided by the lead 2026-11-04
     (M1 plan, WP-35). Applied in: sections 14.3.7 and 15.2.5.
328. **What `tagSets` means** (WP-35). `encryptedQueries.tagSets` is `'array'` for native tag
     arrays (PostgreSQL), `'table'` for index tables (MySQL, SQLite) and `false` for the kernel's
     bounded scan; the capability table of 14.3.3 named the index-table fallback under `'array'`.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-35). Applied in: section 14.3.3.
329. **Job columns and indexes** (WP-36, S-07). `kw_jobs` gains `scope jsonb not null` (the job's
     full `Scope`; `scope_id` alone cannot tell the levels apart or carry a tenant's backend id, and
     the row codec refuses a `scope` whose id differs from `scope_id`), `lost_leases integer not null
     default 0` (the three-lost-leases rule of 9.5.4) and `started_at timestamptz(3)` (stamped on
     every take, so a run time excludes back-off), and the partial indexes `kw_jobs_promote (queue,
     run_at) where state = 'scheduled'` and `kw_jobs_reclaim (queue, lease_until) where state =
     'running'`. Stored format final from M1. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-36). Applied in: section 9.5.2.
330. **The take as built** (WP-36). The take statement of 9.5.3 is the implemented one: the load
     per share divides as `double precision` (the printed integer division tied unequal lanes), the
     lane id breaks ties, a `left join lateral` answers a picked lane without a job as a row with a
     null job (so the taker tells locked lanes from skipped ones), the group check selects the group
     row by the group's scope kind (`scope_id` null for a namespace group), the unit's clock is a
     parameter instead of `now()`, a namespace-scope take may be narrowed to one scope, and the outer
     `order by p.priority, p.load, p.v, p.id, j.run_at, j.id` serves the lanes the pick ranked first.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-36). Applied in: section 9.5.3.
331. **Job keys and skipped lanes** (WP-36). A job key's `onConflict` acts at enqueue and is not
     stored, so a taken job's key always reads `keep`; a take reports `skippedLanes` as the eligible
     lanes it could have used (at most the lane budget) minus those it locked; a `$vmin` read in the
     take's unit never lifts a lane above the rule of entry 117 (observation). Status: decided by the
     lead 2026-11-04 (M1 plan, WP-36). Applied in: sections 9.5.2 and 9.5.3.
332. **Namespace groups at provisioning** (WP-36, S-07). `SchemaOperations.provision` takes a third
     argument `{ jobGroups? }`; the SQL schema operations upsert the namespace-wide groups inside the
     provisioning unit, and the runtime passes the registry's declared namespace groups when it
     provisions or migrates a namespace; `postgresSchemaOperations` takes a clock, and the job-store
     conformance cases (`jobStoreCases`, exported by `@keelwerk/testing`) take time from the
     adapter's injected clock, never from sleeps. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-36, WP-43). Applied in: sections 9.5.2, 14.3.7 and 14.10.
333. **Invoker details** (WP-37). An action entry records the entity its output returns
     (`ActionEntry.entityOutput { entity, shape: 'row' | 'page' }`), which the shape stage reads
     instead of guessing from the output's keys; a relation quantifier met at the shape stage fails
     closed with `internal`, `core.request_not_allowed`; `runRead` honours `RunReadInput.signal`;
     `createInvoker` requires the core app; carrier enrichers are accepted and not used in M1; the
     invoker's sessions registry is a `WeakMap` keyed by the session; a tenant and its backend are
     assumed co-placed in M1. Status: decided by the lead 2026-11-04 (M1 plan, WP-37). Applied in:
     sections 5.6, 8.4, 9.2, 14.3.6 and 16.3.4.
334. **A timeout waits for its runner** (WP-37). A command's timeout aborts its signal and then waits
     for the runner to finish; a commit that races the timer is reported as committed, never as
     `core.timeout`. Status: decided by the lead 2026-11-04 (M1 plan, WP-37). Applied in: section
     16.4.11.
335. **Timers of resolver effects** (WP-37, WP-41). Timers that a principal resolver's effects set
     run under the core module's service principal (`core.module`), since a resolver belongs to no
     command. Status: decided by the lead 2026-11-04 (M1 plan, WP-37, WP-41). Applied in: section
     9.5.6. Amended 2026-11-11: the timers of a resolver's effects run as the resolver module's own
     minted service principal, not as `core.module` (WP-82). Applied in: sections 9.5.6 and 12.3.
336. **Idempotency details** (WP-38). The same command id under another principal is `conflict`,
     `core.idempotency_mismatch`; a `claim` that finds a pending receipt waits up to one second for
     it, then answers `conflict`, `core.command_in_progress` (retryable). Status: decided by the lead
     2026-11-04 (M1 plan, WP-38). Applied in: section 7.5.
337. **The receipt row and its statuses** (WP-22, WP-38, closes open point 322). `core.commandReceipt`
     declares what the stores write: `commandId` (unique), `action`, `fingerprint`, `principal`
     (json), `status` (`pending`, `accepted`, `completed` or `failed`), `outcome`, `apiVersion`,
     `transport`, `remoteAddress`, `userAgent`, `clientId`, `clientSeq`, `expiresAt` and
     `acknowledgedAt` (and, since entry 396, `principalResolver` and `principalId`), with
     `history: 'state'`, tenancy `invocation` and generated set operations off; its table is
     rendered from that descriptor, and `ReceiptStore.claim(commandId, ...)` answers `'inserted'` or
     `'exists'`. Stored format final from M1. Status: decided by the lead 2026-11-04 (M1 plan, WP-22,
     WP-38). Applied in: sections 3.1 and 15.1.7.
338. **`perform` in `decide`** (WP-38). A `perform` request yielded by `decide` fails with
     `internal`, `core.effect_in_unit`. Status: decided by the lead 2026-11-04 (M1 plan, WP-38).
     Applied in: section 7.9.4.
339. **The local client and the matchers** (WP-39, WP-46). `createLocalClient(runtime: ClientRuntime)`
     takes `Pick<TestRuntime, 'app' | 'invoker' | 'tenants' | 'head'>` and a `TestPrincipal`
     carried in a header; `as({ token })` and `as({ backend })` are refused in M1; `expectAllowed`
     fails on any `core.*` code and `expectDenied` matches by rule id; `ExpectValidApp<A>` is `true`
     when the app's `AppChecks` is `unknown`, else the check properties. Status: decided by the lead
     2026-11-04 (M1 plan, WP-39, WP-46). Applied in: sections 8.6, 13.10 and 16.8.5.
340. **The chain hash's bytes** (WP-40, S-63). The hash input is the UTF-8 text of the previous
     hash's hex (empty for a stream's first event) followed by the JCS text of the chain content,
     frozen by the golden vectors of `events/chain-hash.test.ts`. Stored format final from M1.
     Status: decided by the lead 2026-11-04 (M1 plan, WP-40, S-63). Applied in: section 15.1.8.
341. **Recorded time in the chain** (WP-40, S-64). The recorded time is hashed as ISO-8601 text with
     exactly three fractional digits, because every adapter stores milliseconds. Stored format final
     from M1. Status: decided by the lead 2026-11-04 (M1 plan, WP-40, S-64). Applied in: section
     15.1.8.
342. **No stream type in the chain** (WP-40, S-65). The stream type is not part of the chain
     content; the stream id, globally unique, is. Status: decided by the lead 2026-11-04 (M1 plan,
     WP-40, S-65). Applied in: section 15.1.8.
343. **Schema version 1** (WP-40, S-66). Domain events carry `schemaVersion` 1 until a module
     declares another; the value is stored (`kw_events.schema_version`) and hashed. Status: decided
     by the lead 2026-11-04 (M1 plan, WP-40, S-66). Applied in: sections 15.1.8 and 15.1.9.
344. **Verification and the writer's build** (WP-40, WP-43). Without an anchor no first `prevHash` is
     trusted, and a transient record among a stream's chained events counts as a missing event;
     `writer.build` is the build id (the SHA-256 of the canonical build manifest, whose
     `apiVersions` are per app), written as `development` only before the runtime computed it
     (WP-43). Status: decided by the lead 2026-11-04 (M1 plan, WP-40, WP-43). Applied in: sections
     15.1.8, 15.1.9 and 19.1.
345. **Cross-scope effects in M1** (WP-41, S-67). An `enqueue`, `invoke` or timer effect for a
     command of another scope is refused with `internal`, `core.request_not_allowed` in M1; the
     post-commit enqueue in a short unit of the target scope (like S-24's resolver effects) arrives
     with the worker in M2. Status: decided by the lead 2026-11-04 (M1 plan, WP-41, S-67). Applied
     in: sections 7.9.5 and 12.3. Amended 2026-11-11: a cross-scope effect is a job in the source
     scope, committed with the decision, whose action runs in the tenant's own backend unit (no
     post-commit relay); only a tenant to its own backend is allowed, and a system principal never
     crosses scopes (WP-82). Applied in: section 12.3. Amended 2026-11-12: a timer never crosses
     scopes (WP-82). Applied in: sections 7.9.5 and 12.3.
346. **Failed receipts** (WP-41, S-68). A command that fails with a non-retryable error after its
     pending receipt was claimed records a `failed` receipt (kind, code and message in `outcome`) in
     a short unit after the rollback, so a retry with the same id answers the same error. Nothing is
     recorded for retryable failures, `unavailable`, `internal`, `core.idempotency_mismatch`,
     `core.command_in_progress`, a `core.version_mismatch` that did not come from `ifVersion`, or a
     call without a client command id; a non-retryable failure in `prepare` is recorded like one of
     the unit. Status: decided by the lead 2026-11-04 (M1 plan, WP-41, S-68). Applied in: sections
     7.5 and 15.1.7.
347. **`prepare` in M1** (WP-41, WP-44, S-05, S-68). The `prepare` stage no longer refuses commands
     that declare `prepare`; a `perform` request in `prepare` still fails with `internal`,
     `core.request_not_allowed` (S-05). `prepare` runs in one read-only unit of the scope; since no
     effect can run in M1, no effect runs with it open; M2 opens one read-only unit per load and
     none across a `perform`, as phase 2 of 7.9.4 says. The decision record lists the requested
     effect ids; `prepare`'s reads and result are not recorded in M1 (open point 470). Status:
     decided by the lead 2026-11-04 (M1 plan, WP-41, WP-44, S-05, S-68). Applied in: sections 7.9.4,
     7.9.6 and 15.1.3.
348. **Reaction events, causation and acceptance** (WP-41). The `state` a reaction receives is the
     row right after the reacted-to event; a job's `causation.actor` is the causing actor; the 202
     answer of an accepted command skips the shape stage (it carries the receipt, no row); the job
     inputs and the `core.effect` stream are pinned by golden tests. Status: decided by the lead
     2026-11-04 (M1 plan, WP-41). Applied in: sections 7.7, 9.5.1 and 16.4.7.
349. **What "never wait" measures** (WP-41). "Writers of different tenants never wait on each other"
     (15.1.4) means row and transaction-id lock waits; relation-extension and page waits on shared
     tables are storage-level and allowed, and the concurrency sampler counts only tuple and
     transaction-id waits. Status: decided by the lead 2026-11-04 (M1 plan, WP-41). Applied in:
     section 15.1.4.
350. **`drive` and re-decide** (WP-42). `drive(app, command, options)` is async; a re-decide
     compares the recorded effect ids; a create without an id records its minted id as an `id`
     answer, so a re-decide reproduces it; as-of reads refuse page cursors and relation conditions;
     `redecide` and `driveDecision` refuse commands with a generated handler or a `prepare` with
     `not_implemented`; the recorded actor's identity is the default principal; the caller supplies
     the input, which must match the recorded digest. Status: decided by the lead 2026-11-04 (M1
     plan, WP-42; the id answer as built). Applied in: sections 7.9.3 and 7.9.6.
351. **The deployment id** (WP-43, S-69). The deployment id is a UUIDv7 minted once at the first
     `connect` and recorded in the control root `kw__control` as the single record of the migration
     track `keelwerk.deployment`, read back on every boot through a short probe connection; it is
     never derived from configuration or URLs (it is the scope id of every control-store row and the
     deployment key's scope). Stored format final from M1. Status: decided by the lead 2026-11-05 (M1
     plan, WP-43, S-69). Applied in: sections 4.6 and 14.4.4.
352. **The lifecycle as built** (WP-43). The anchor comparison runs after `migrate`, not at
     `connect`; a process heartbeats every 10 seconds, is presumed gone after 30 seconds without
     one, and a failed boot marks it `stopped`; `stop` takes one absolute deadline (21.6); an
     `env()` placement URL whose variable is unset fails with `validation`; only the
     `shared-tables` strategy is built; `core.introspect` answers `unavailable` for an app the
     process does not serve. Status: decided by the lead 2026-11-05 (M1 plan, WP-43). Applied in:
     sections 3.3, 19.1 and 21.6.
353. **Runtime control and options** (WP-43, WP-45, WP-49). `Runtime.control` (`RuntimeControl`:
     `createBackend(BackendInput)`, `createTenant(TenantInput)`) creates backends and tenants
     through the control path of entry 415; `RuntimeOptions` gains `environment?` and `env?` (the
     process environment, read for `env()` URLs, the default secret provider, `KEELWERK_EXPLAIN` and
     the development switch: production unless `environment` says otherwise or `NODE_ENV` is
     `development` or `test`) and the infrastructure entries `SchemaPlanner` and `FallbackReporter`
     (exported by `@keelwerk/data`); `InvokerApp.api` carries each app's API versions, and the
     deployment-level core app serves `coreApiVersions`. Status: decided by the lead 2026-11-05 (M1
     plan, WP-43, WP-45, WP-49). Applied in: sections 3.3 and 4.6.
354. **The introspection setting** (WP-43, closes open point 320). `core.introspect` is open to any
     signed-in principal by default (entry 305); `config.core.introspection` sets `public` or
     `operator`. Status: decided by the lead 2026-11-05 (M1 plan, WP-43). Applied in: section 16.2.5.
355. **The server's node id** (WP-43, closes open point 324). `serverNodeId(bytes)` builds a server
     process's node id, `s` and ten lower-case Crockford base32 characters from the first 50 of the
     random bits the runtime supplies. Status: decided by the lead 2026-11-05 (M1 plan, WP-43).
     Applied in: section 14.5.3.
356. **Runtime-issued control commands** (WP-47, WP-56, S-75). Control commands the runtime issues
     (`Runtime.control`) run under the in-process operator principal `core.runtime`
     (`runtimeOperator`), because the core rules deny the system principal; `InvokerOptions.epochOf`
     is wired from `ControlStore.epochOf`, 0 until M2; generated `update` and `set` on `core.*`
     entities that name `backendId`, `placement` or `app` stay `not_implemented` (the tenant move of
     14.4.5, M5), and generated writes on `core.*` refuse `apiVersion` members, which change only
     through `core.tenant.setApiVersion` (S-97). Status: decided by the lead 2026-11-05 (M1 plan,
     WP-56, S-75, S-97). Applied in: sections 3.1, 15.2.6 and 18.3.
357. **Fallbacks per placement** (WP-43). The fallbacks an app will use are recorded and logged per
     placement at `connect`; the refusal of a module's raw-SQL dialect needs the module's
     `data.needs`, which no M1 module declares (open point 471). Status: decided by the lead
     2026-11-05 (M1 plan, WP-43). Applied in: section 14.3.3.
358. **The `prepare` variant, prototyped** (WP-44, entry 150). `spikes/prepare-variant/REPORT.md`
     builds both forms on the M1 kernel for Trail's position ingest and GitHub's connection flow and
     recommends keeping the separate `prepare`: the variant forbids load-then-effect, which the
     connection flow needs; the separate form lets the compiler enforce the rule; the variant's gains
     (9 fewer lines, one concept fewer, a complete replay record) are small, and the last is
     available to the separate form by recording `prepare`'s reads and result. Decision 50a stands;
     the choice is Jens's (open point 469), and M3 repeats the comparison on Trail's code. The codes
     `core.effect_after_load` and `core.effect_replay_mismatch` stay spike-local. Status: reported
     2026-11-04 (WP-44). Applied in: section 26.2.
359. **`explain` in M1** (WP-45). The request carries the backend and tenant (an operator session is
     deployment scope); a rule's file is derived from its id (the registry records no source path);
     the dry run runs admit, validate, translate, authorize and prepare inside the deadline, records
     the appends of a unit that always rolls back, redacts hidden, personal and secret fields (16.11.3)
     and is operator-only, remote operators only in development; output is text on a terminal and
     JSON when piped; the explain stream is on in development with `KEELWERK_EXPLAIN=1`. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-45). Applied in: sections 8.6, 11, 16.9.7 and
     16.11.3.
360. **The provisioned role and test containers** (WP-46, S-73). PostgreSQL provisioning grants the
     application role named by the placement URL's user (validated as an identifier and quoted in
     the grant), because the adapter is passed no role; test containers mount tmpfs at
     `/var/lib/postgresql`, which holds PGDATA on PostgreSQL 18. Status: decided by the lead
     2026-11-05 (M1 plan, WP-46, S-73). Applied in: sections 14.3.7 and 14.10.
361. **PGlite's queue honours the deadline** (WP-46, S-74). A PGlite unit queued behind another
     gives up after `timeoutMs` with `unavailable`, `core.timeout`, while it waits. Status: decided
     by the lead 2026-11-05 (M1 plan, WP-46, S-74). Applied in: section 14.3.6.
362. **Production `migrate` verifies only** (WP-46). In production `migrate` verifies and applies
     nothing; the release step that applies migrations is a boot in `test` mode on the same database,
     which the slices run once. Status: decided by the lead 2026-11-05 (M1 plan, WP-46). Applied in:
     sections 3.3 and 14.6.4.
363. **SQL error mappings and decimals** (WP-46). SQLSTATE 23502 (not null) and 22P02 (invalid text
     representation) map to `validation`; a SQL `put` refuses a receipt of another fingerprint;
     PGlite maps "column already exists" to `conflict`; the `kw_positions` policy lets backend and
     deployment units own their logs; decimals keep the core's canonical form padded to the field's
     scale on every adapter (the PostgreSQL codec reads `numeric` as text). Status: decided by the
     lead 2026-11-05 (M1 plan, WP-46). Applied in: sections 10, 14.3.7 and 14.5.1.
364. **Generated reads and tokens** (WP-47). `runCommand` dispatches generated commands to their
     handlers; the `history` node grows `fromVersion`, `limit`, `actor` and `changes`, the read nodes
     `includeArchived` and `partition`; `QueryStateEncoder` takes a third argument
     (`QueryStateSource`) and the scope epoch is 0 until M2; a token's epoch matches
     `0|[1-9a-z][0-9a-z]{0,9}`; a relation quantifier makes a stream uncertain on any related event
     after the position (coarser than step 3); a `set` with `ifInState` runs at serializable
     isolation; the wire shapes of `changes`, `queryChanges` and `set` follow the surface nodes.
     Status: decided by the lead 2026-11-05 (M1 plan, WP-47). Applied in: sections 6.7, 14.8.1 and
     15.2.6.
365. **A `set`'s new state** (WP-47, S-77). A `set`'s `newState` is assigned in `afterCommit`,
     because positions exist only at commit; a receipt replay answers `oldState`. Re-deciding
     generated commands is open point 453. Status: decided by the lead 2026-11-05 (M1 plan, WP-47,
     S-77). Applied in: section 6.7.
366. **`created` against `changed`** (S-92). In step 2 of 15.2.6 a stream the reader can read now is
     `created` only when its `created` event is after the position; a row that became readable
     through a related row (a move, a reopened parent) is `changed`. Step 3's reconstruction is open
     point 455. Status: decided by the lead 2026-11-05 (M1 plan, S-92). Applied in: section 15.2.6.
367. **Value keys and loaded secrets** (WP-48, S-80, closes open point 321). The value key of a
     `field.secret()` or `field.verifier()` is `kwv1.<key id>.<nonce>.<ciphertext>` everywhere;
     loaded rows carry `{ ref }` for secrets and the text for verifiers; a reveal derives with
     `create: false`; verifiers are opened through `keys.openValue` before `argon2idVerify`. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-48, S-80). Applied in: sections 14.7.4, 14.8.1 and
     17.7 (G4).
368. **Sealed configuration secrets** (WP-48, S-80). A sealed configuration secret is stored as
     `kwc1.<backend>.<module>.<field>.<keyVersion>.<nonce>.<ct>` (golden vector committed); a reveal
     refuses a text of another backend or module. Stored format final from M1. Status: decided by the
     lead 2026-11-05 (M1 plan, WP-48, S-80). Applied in: sections 5.7 and 14.7.4.
369. **Verifiers in decision records** (WP-48, S-81). The decision record keeps an issued token's
     verifier in its sealed `kwv1` form under the row's value key, never in plaintext: destroying the
     key makes the former verifier unreadable, while a live key lets a re-decide reproduce it.
     Status: decided by the lead 2026-11-05 (M1 plan, WP-48, S-81). Applied in: sections 7.9.6 and
     14.7.4.
370. **What M1 refuses to seal** (WP-41, WP-44, WP-48, WP-53, S-81, S-99). Lists or sets of secrets,
     event payloads that declare a credential and configuration shapes with such members are refused
     rather than sealed; effect inputs with personal or secret fields are refused until they are
     sealed under the subject's key; a non-entity command whose output has a personal field is
     refused at compose until receipts seal outputs; effect outputs that carry secrets have no
     sealing rule yet (open point 456). Status: decided by the lead 2026-11-05 (M1 plan, WP-48,
     WP-53, S-81, S-99). Applied in: sections 7.9.5, 14.7.4 and 15.1.7. Amended 2026-11-11:
     personal effect inputs are sealed under the subject's key (WP-72), and effect inputs and
     outputs that carry secrets follow the rule of open point 456 (WP-72, WP-93; ADR 0017); a
     non-entity command's personal output stays refused. Applied in: ADR 0017, sections 7.9.5,
     14.7.4 and 17.7 (G4).
371. **Secret drafts, issue and trace** (WP-48). The draft type of a `field.secret()` member is
     `string | SecretRef`; the decide context has `ctx.secrets.issue`; a command's `trace: { input:
     'sealed', retention? }` makes the decision record keep its sealed input; `createKeyService`
     gains `fork()` (`ForkableKeyService`), so the dry run holds new value keys in memory; the replay
     answerers answer `secret`. Status: decided by the lead 2026-11-05 (M1 plan, WP-48). Applied in:
     sections 6.6, 7.9.3 and 7.9.10.
372. **Value keys destroyed on change** (WP-48). A value key is destroyed when its value is replaced
     or cleared and when its row is archived; purge and the keys of effect records are not wired (no
     purge in M1); configuration is sealed under the backend key only (no tenant override in M1), and
     `createBackend` validates, then checks the name, then seals. Status: decided by the lead
     2026-11-05 (M1 plan, WP-48). Applied in: sections 5.7 and 14.7.4.
373. **What the ledger check compares** (WP-49, S-78). `checkLedger` compares `surfaceHash` and
     `modules` for the head entry only; released entries are checked for presence and order (additive
     changes reach every version, released entries are never edited). A version is retired below the
     oldest declared version or past its entry's sunset (410); any other undeclared date is unknown
     (400); pins follow the same rules, so a retired or unknown pin fails the request (the re-pin event
     of 18.5 is M2). `openSession` passes the principal to `resolveVersion`. Status: decided by the
     lead 2026-11-05 (M1 plan, WP-49, S-78). Applied in: sections 13.7, 18.2 and 18.3. Amended
     2026-11-12: a retired pin is served under its target, the oldest served version newer than it
     (the head when there is none); only a retired version the request names is 410 (WP-109).
     Applied in: section 18.3.
374. **Ledger writes and the version header** (WP-47, WP-49, S-79). A plain `generate-surfaces` run
     creates `ledger.json` when missing and otherwise brings only the head entry's `surfaceHash` and
     `modules` to what the sources imply (`refreshHeadEntry`; the head is the working entry until
     `surface version new` cuts it); released entries are never touched; `--check` reports head
     drift until the run is repeated. The version travels in the `Keelwerk-Version` header only: the
     HTTP host copies a GET's query parameter into it, and the WebSocket hello is M2. Status: decided
     by the lead 2026-11-05 (M1 plan, WP-49, S-79, amended after WP-47). Applied in: sections 13.7,
     18.3 and 18.6.
375. **Surface change classes** (WP-49, WP-58, S-109). The breaking classes gain `authChanged`,
     `scopeChanged` and `instanceChanged`; `inputFieldRemoved` is breaking; a change of a `wide`
     integer is a type change; a removed default is `inputMadeRequired`; a change to a `json` or
     `foreign` schema is breaking unless an output union grew; a removed error code is neutral and a
     removed event breaking; widening a scope to `invocation` from a scope it still accepts is not
     breaking. Status: decided by the lead 2026-11-05 (M1 plan, WP-49, WP-58, S-109). Applied in:
     sections 18.4 and 18.6.
376. **The layout pass compares with the manifests** (WP-50, S-83). In M1 the layout pass compares
     the sources with the generated manifests and the `base.ts` and `app.ts` files, enough for every
     drift kind of 23.13; comparing with a registry a probe composes is M2. The core module is a
     sugar root for the pass; fixture modules without a migrations folder are exempt from the "adds
     data" check (S-13); doctor opens each placement's adapter without migrating to list the
     fallbacks. Status: decided by the lead 2026-11-05 (M1 plan, WP-50, S-83). Applied in: sections
     13.12 and 23.13.
377. **Doctor in M1** (WP-50, WP-51, WP-56, S-84). The ledger sink counts refused appends and exposes
     the count to the control reader doctor uses; failed `onTenantCreated` hooks are reported from
     the tenant stream's `core.tenant.hookFailed` and `hookCompleted` events, which `runTenantHooks`
     writes; the flag-expiry check of 13.12 is not built; doctor judges the deployment file
     statically and runs the checks that need a connection against a running deployment; a ledger
     sink on the placement's volume, an anchor older than its cadence and a scope behind its anchor
     are reported. Status: decided by the lead 2026-11-05 (M1 plan, WP-50, WP-51, WP-56, S-84).
     Applied in: sections 3.3, 13.12 and 14.7.9.12.
378. **Anchors** (WP-51, S-87). An anchor pins the scope's newest chained event (transient records
     at the head are skipped); the writer seeds its known anchors at start, so a transient head is
     not re-anchored; `recordedAt` floors to milliseconds with three digits (S-34); readers skip a
     torn or unknown last ledger line; anchoring starts with `start` and `StopInput.anchoring` stops
     it within the deadline, and the start and stop sweeps anchor heads committed while no process
     ran; the in-memory adapter reports the real deployment id. Status: decided by the lead
     2026-11-05 (M1 plan, WP-51, S-87). Applied in: sections 14.7.6 and 15.1.8.
379. **Finding events by command** (WP-51). `EventStore.find(match: EventMatch, { after, limit })`
     answers `{ events, next }` by command id or causation id (`next` null on the last page), over
     the indexes `(scope_id, (meta->>'commandId'))` and `(scope_id, (meta->>'causationId'))` of
     `kw_events`; `connectRewindCheck` is the boot's rewind check. Status: decided by the lead
     2026-11-05 (M1 plan, WP-51). Applied in: sections 15.1.2 and 15.1.11.
380. **The interpreter's overhead, measured** (WP-52). On the in-memory adapter the interpreter
     costs about 2.5 to 6 microseconds per load request, and a decision with 20 loads adds 100 to 150
     microseconds over the same unit written imperatively; `ctx.newId` costs 2.4 to 2.7
     microseconds per request; the fixed 48 to 53 microseconds per command is the write path
     (fingerprint, context, clock, evolve, chained hash, decision record, meta), not the interpreter;
     a generator that never yields costs no more than a plain return; building the decision record
     costs 0.1 microseconds and hashing it about 0.3 per recorded read. On PostgreSQL 18 at 20 loads
     the generator form takes 8 to 26 percent longer than the imperative unit (100 to 200
     microseconds per load) with the same statements and the same server time, so the difference is
     client-side and not yet explained (open point 473; measured under load, to repeat on a quiet
     host). The overhead is acceptable for M1. Status: measured 2026-11-05
     (`spikes/interpreter-overhead/REPORT.md`, WP-52). Applied in: sections 7.9.4 and 26.2.
381. **`ctx.all` is answered member by member in M1** (WP-52). `answer-all.ts` answers the members
     of `ctx.all` one after the other on the unit's session, so 7.9.3's batching is not implemented
     in M1 and a `ctx.all` saves no round trip (batching same-entity loads into one `find` is open
     point 472). Status: measured 2026-11-05 (WP-52; as built). Applied in: section 7.9.3.
382. **Index root keys** (WP-53, S-98). The index root key is HKDF(scope key,
     `keelwerk/index-root/<v>`); there is no `kw_index_keys` table; rotation is a new version; known-
     answer vectors pin the root key, the field key and the tag. Stored format final from M1. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-53, S-98). Applied in: sections 14.7.4 and 14.7.9.7.
383. **Personal fields in M1** (WP-53, S-98). Derived index columns record the Unicode version
     (`ColumnSpec.derived { query, kind, unicode }`); custom normalisers are refused; `keys:
     'subject'` is `not_implemented`; no prefix tags are written, so `startsWith` takes the bounded
     scan (S-37); an approximate plan fills the page up to ten times the page size; a shredded or
     moved value reads as absent. Status: decided by the lead 2026-11-05 (M1 plan, WP-53, S-98).
     Applied in: sections 14.7.9.3, 14.7.9.5, 14.7.9.6 and 14.7.9.8.
384. **Re-decide compares sealed values by presence** (WP-48, WP-53, WP-63, S-82). Where the record
     holds a sealed value (a personal envelope or a `kwv1` text), the re-decided value is compared by
     presence, never by ciphertext, since every sealing draws a fresh nonce; a command whose input
     holds a plain `field.secret()` value therefore no longer reports "data differs". Status:
     recorded as built 2026-11-05 (`encryption/align-sealed-values.ts`; S-82 was open). Applied in:
     section 7.9.6.
385. **The sealing layer and the dump** (WP-53). The sealing layer wraps each placement adapter at
     `connect`; `TestRuntime.sealed` is the placement adapter wrapped with real keys; the testing
     entry exports `dumpDatabase`, `findPlaintext` and `DumpQuery`, `@keelwerk/data/conformance`
     exports `unsealingOracle`; `dropColumn` takes `columns`. Status: decided by the lead 2026-11-05
     (M1 plan, WP-53). Applied in: sections 14.7.9.10, 14.10 and 16.8.5.
386. **Scope columns by tenancy** (WP-56, S-101). Scope columns (`tenant_id`, `backend_id`,
     `deployment_id`) apply by the entity's tenancy, never by column name, so a deployment-scoped
     entity may own a field column named `backend_id` (`core.tenant`). Status: decided by the lead
     2026-11-05 (M1 plan, WP-56, S-101). Applied in: sections 14.3.6, 14.4.3 and 15.1.2.
387. **Failure buckets refuse** (WP-54, S-85). An exhausted `onDeclaredError` bucket refuses the next
     attempt at `admit` with `rate_limited` and `retryAfter`; `BucketStore.check(bucket, cost,
     limits)` reads the level without taking; charging still happens only after a declared failure
     (auth: five failed attempts per identifier per fifteen minutes); the invoker's `complete` stage
     charges them. Status: decided by the lead 2026-11-05 (M1 plan, WP-54, S-85). Applied in:
     sections 12.2 and 17.2.6.
388. **Bucket keys per module** (WP-54, S-86). Bucket keys are the keyed hash of
     `<module>\u0000<bucket>` under the scope's key (HKDF from the tenant key, the backend key in
     backend scope), so two modules naming the same bucket never share a row; a charge with `cost >
     capacity` and a malformed charge are refused as `internal` at `admit` (fail closed); charges are
     taken in keyed-hash order; the key derivation happens before the unit opens; `explain --dry-run`
     runs admission inside its rolled-back unit. Status: decided by the lead 2026-11-05 (M1 plan,
     WP-54, S-86). Applied in: section 12.2.
389. **The generated `update` input** (WP-55, WP-57, S-89, S-104). The generated `update` input is
     `{ id, patch, ifVersion? }` on the registry schema, the surface node, the handler, REST (whose
     `PATCH` carries `patch` in the body) and the typed client alike, one shared type
     (`UpdateInputAt`) so client and runtime cannot drift. Status: decided by the lead 2026-11-05 (M1
     plan, WP-55, WP-57, S-89, S-104(g)). Applied in: sections 6.7, 16.5.2 and 16.8.4.
390. **Ids decoded once** (WP-55, S-89). TypeIDs in any transport input decode once, through
     `fromWire` over the action's input node; there is no separate decoder. Status: decided by the
     lead 2026-11-05 (M1 plan, WP-55, S-89). Applied in: section 16.4.2.
391. **`$masked` on the protocol** (WP-55, S-90). The invocation protocol keeps `$masked` on masked
     rows exactly as REST does. Status: decided by the lead 2026-11-05 (M1 plan, WP-55, S-90).
     Applied in: section 16.4.5.
392. **The sort input** (WP-55, S-91). The generated query's `sort` input is a list of `{ field,
     direction }` (the surface node was a list of strings). Status: decided by the lead 2026-11-05
     (M1 plan, WP-55, S-91). Applied in: sections 6.7, 8.3 and 16.4.4.
393. **CORS and origins per transport** (WP-55, S-91, S-96). `cors` is a REST mount setting; the
     invocation protocol has no CORS configuration, and a configured origin is refused there;
     allowed origins are computed per matched transport: the tenant's domains for the protocol, the
     domains plus the mount's `cors` for REST. Status: decided by the lead 2026-11-05 (M1 plan,
     WP-55, S-91, S-96). Applied in: section 16.4.10.
394. **The operator socket and the core surface in M1** (WP-55, S-91). The operator socket serves
     only the invocation protocol (no REST mount for `core`); `runtime.surface('core')` is the sole
     app's surface, else the core module's alone; transports read backend configuration and domains
     from the control store through a cache of two seconds; the "another tenant's scope key in a
     path" scenario is skipped as `m2`, since M1 refuses the `path` and `scopeKey` resolvers at boot
     (S-20). Status: decided by the lead 2026-11-05 (M1 plan, WP-55, S-91). Applied in: sections
     16.3.3, 16.3.8 and 16.8.3.
395. **The path rule** (WP-55, S-96). `HttpContext.path` (required) is relative to the mount: the
     host strips the tenant prefix and the mount's base path; `basePath` is the tenant prefix plus
     the mount prefix, for links; transports never strip. This amends entry 280. Status: decided by
     the lead 2026-11-05 (M1 plan, WP-55, S-96). Applied in: section 16.3.3.
396. **The receipt `Location` is the submitter's** (WP-55, S-95). The 202 `Location` is followable
     by the submitter: `core.commandReceipt` has the flat optional columns `principalResolver` and
     `principalId` (copies of the principal reference, written by the kernel), a core rule `allow get
     where principalResolver = caller.ref.resolver and principalId = caller.ref.principalId` lets the
     receipt's own principal read it, a caller without `ref` matches no row, and the json `principal`
     document is hidden from reads. The receipt fields grow by these additive columns. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-55, S-95, amended twice the same day). Applied in:
     sections 3.1, 15.1.7 and 16.4.7.
397. **Receipt versions move** (WP-55, S-95). Taking over an expired receipt and `acknowledge` take
     `version + 1` and set `updated_at` on both adapters, so the ETag never answers a stale 304.
     Status: decided by the lead 2026-11-05 (M1 plan, WP-55, S-95). Applied in: sections 15.1.7 and
     16.4.9.
398. **The `invocation` table layout** (WP-55, WP-58, S-102). An `invocation` entity has its own
     table layout: system columns `id`, `created_at`, `updated_at` and `version`, the scope column
     `scope_id`, no `archived_at` and no `kw_*` columns, carried by the storage layer
     (`EntityTable.systemFields`, `archivable`, `scopeColumn`, layout-aware row queries) with the
     scope predicate `scope_id = <tenant, backend or deployment id>`; `core.commandReceipt` and
     `core.effect` share it (as built); the memory adapter stores receipts as rows of the entity store.
     Stored format final from M1. Status: decided by the lead 2026-11-05 (M1 plan, WP-55, S-102; the
     effect layout as built). Applied in: sections 14.3.7, 14.4.2, 14.4.3 and 15.1.7. Amended
     2026-11-11: an `invocation` entity without `kw_*` columns reads its chain state from the last
     record of its stream, in one bounded read (the lead's binding for WP-93). Applied in: section
     14.4.2.
399. **Claims and reads of receipts** (WP-55, WP-58, S-102). Neither adapter's `put` takes over an
     expired receipt; `claim` does, on both. Reads of an `invocation` entity accept tenant, backend
     and deployment sessions, each in its own scope: `ActionEntry.scope` and `SurfaceAction.scope`
     gain `'invocation'`, from the tenancy only (the DSL cannot declare it). The 202 `Location` is
     written only when the receipt's scope is the session's, so a backend-scope async action called
     from a tenant session answers 202 without `Location`; `watch` and `changes` on receipts need the
     transient change records of 15.1.10 (M2). Status: decided by the lead 2026-11-05 (M1 plan,
     WP-55, WP-58, S-102). Applied in: sections 8.8, 15.1.7 and 16.4.7. Amended 2026-11-11:
     `invocation` is no longer the core's own: a module may declare an invocation-scope action and
     an invocation-tenancy entity (S-161: the ticket, with `publicId`, `verifier`, `endpoint`,
     `principalResolver` and `principalId`); this replaces "from the tenancy only (the DSL cannot
     declare it)" (WP-94). Applied in: sections 3.1, 4.2, 14.3.2 and 15.4.6.
400. **Transport runtime interfaces** (WP-55). `MountContext.deploymentId`; `@keelwerk/core/http`
     exports the host's shared helpers and `clearedCookie`; `@keelwerk/testing` exports
     `describeTransportConformance`, `TransportCodec`, `TransportTarget`, `transportTargetOf` and
     `startTransportRuntime`, with the REST codec in transport-rest's tests and the protocol codec in
     transport-http's (testing imports no transport); the streaming and selection-limit scenarios are
     written and skipped as `m2`. Status: decided by the lead 2026-11-05 (M1 plan, WP-55). Applied
     in: sections 16.3.2 and 16.3.8.
401. **The key service bound to the unit** (WP-43, WP-56, S-93, S-97). A key derivation requested
     inside a deployment-scope command uses the command's open unit (single-unit adapters cannot open
     a second deployment unit); the key service reaches the command's unit through an explicit
     unit-bound view (`ForkableKeyService.within(store)`, `ScopeKeyWrapper.within?(store)` bound by
     the SQL unit, the write path handing `run.keys.within(unit.scopeKeys)` to decide, sealing and
     effects), never an ambient channel; adapters receive the wrapper as
     `AdapterEnvironment.keyWrapper` (the memory adapter ignores it). Status: decided by the lead
     2026-11-05 (M1 plan, WP-43, WP-56, S-93, S-97). Applied in: sections 7.9.10 and 14.7.4.
402. **Operator tokens** (WP-56, S-93, S-97). Operator tokens carry the prefix `kwo`; they are issued
     only over the socket or by an operator who did not sign in with a token (a token never mints
     another), live 12 hours by default and at most 30 days; `core.operatorToken` gains `publicId`
     (unique; keeps the tags); a `kwo_` bearer is deployment scope only on the deployment's
     `operator.hosts` (`InvokerOptions.operatorHosts`) and `unauthenticated` elsewhere; the CLI has
     `operator token issue|revoke|list`. Status: decided by the lead 2026-11-05 (M1 plan, WP-56, S-93,
     S-97). Applied in: sections 3.1, 3.5, 16.8.3 and 16.9.7.
403. **Output members shown once** (WP-56, S-97). A command lists the output members shown once
     (`shownOnce`, an issued token): they never reach the stored receipt, and a replay of the command
     answers `conflict`; compose refuses `shownOnce` on a command that answers a row
     (`shownOnceOnRowOutput`) or names a member its output lacks (`unknownShownOnce`). Status: decided
     by the lead 2026-11-05 (M1 plan, WP-56, S-97). Applied in: sections 4.3, 15.1.7 and 17.2.2.
404. **Pins, `core.me`, capabilities and tenant hooks as built** (WP-56, S-94, S-97).
     `core.tenant.setApiVersion` runs at deployment scope, checks the pin against the app's versions,
     refuses retired versions and answers `unavailable` for an app the process does not serve;
     `core.me` and `core.capabilities` are answered by the runtime at every scope level, `core.me`
     resolving relation quantifiers through `relationReach` (at most 1,000 rows, else `serverOnly`);
     the tenant events `entered`, `hookFailed` and `hookCompleted` exist and `core.tenant` has
     `history` (the `entered` reason is stored and not shown in `history`); `hookCompleted` is written
     on a rerun only, and `rerunTenantHooks` reruns only failed hooks. Status: recorded as built
     2026-11-05 (M1 plan, WP-56, S-94, S-97; S-94 was marked open). Applied in: sections 3.3, 18.3
     and 18.7.
405. **The CASL export** (WP-56, S-94, S-97). `exportCaslRules` emits allow rules before inverted
     ones (deny overrides), uses action names, reads `contains` as membership, marks selector rules
     `serverOnly` and resolves quantifiers only in positive positions of allow rules. Status: decided
     by the lead 2026-11-05 (M1 plan, WP-56, S-94, S-97). Applied in: section 8.7.
406. **Entity commands that create** (WP-56, closes open point 325). `defineCommand` takes `creates:
     true` for an entity command that creates its row and takes no `InstanceInput`
     (`CreatingCommandSpec`); `Core` gains `operatorToken.issue` (its first user) and `revoke`, and
     `me` is typed as `MeDocument`. Status: decided by the lead 2026-11-05 (M1 plan, WP-56). Applied
     in: sections 3.1 and 4.3.
407. **Backend configuration is complete and validated** (WP-43, WP-48, WP-57, S-70, S-104, S-106,
     S-107). `createBackend` validates, per module (core included), the stored values merged over the
     module's defaults against the module's config shape, and seals `field.secret()` values under
     the backend key; a missing required field or an invalid value is `validation` naming module and
     field. The runtime passes every command, read, principal resolver and tenant hook the backend's
     validated `config[module]` merged over the defaults, so `ctx.config` is never undefined;
     `moduleConfigOf` answers the defaults when nothing is stored and `internal` for stored values
     that fail validation (a configuration migration is missing); the generated `core.backend.update`
     refuses `config` in M1; `createBackend` returns `{ id, config }`. Status: decided by the lead
     2026-11-05 (M1 plan, WP-48, WP-57, S-70, S-104(a), S-106, S-107). Applied in: sections 3.1 and
     5.7.
408. **The rows a command returns** (WP-57, S-104, S-106). Every row leaving the invoker, a command's
     own output included, passes the caller's read plan of the entity (`get` for `rowOf`, `query` for
     `pageOf`) and is masked by its fields; a command's own rules never grant a read, so a successful
     `deactivate` returns the row and a deny condition on the command never produces
     `core.row_outside_plan`; `forCaller()` inside a command uses the read plan. Status: decided by the
     lead 2026-11-05 (M1 plan, WP-57, S-104(b), S-106). Applied in: sections 7.3 and 8.4.
409. **A single-row output the caller may not read** (WP-57, S-106). A single-row output outside the
     caller's read plan answers the 15.1.7 reference `{ entity, id, version }` in development and
     production alike (`explain` notes the substitution); page rows outside the plan are dropped; a
     replay for a caller outside the read plan answers the stored reference, never the live version or
     `not_found`. This replaces the WP-37 reading that answered `not_found` in production. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-57, S-106). Applied in: sections 8.4 and 15.1.7.
410. **Cursors are shaped too** (WP-57, S-106). A cursor's payload is base64url(JSON `[sortFieldNames,
     sortValues, id, signature]`); the shape stage refuses (development) or strips (production) the
     cursors of a page whose sort fields the caller's read plan hides, and a dropped edge row nulls the
     cursors. Status: decided by the lead 2026-11-05 (M1 plan, WP-57, S-106). Applied in: sections
     14.3.5 and 16.4.3.
411. **Sortable narrowing** (WP-57, S-104, S-106). The query planner honours the action's
     `page.sortable` intersected with the entity's indexed fields, not only the entity's own sortable
     fields; the narrowing applies to target and `forCaller` loads only and always admits `id` and the
     default sort. Status: decided by the lead 2026-11-05 (M1 plan, WP-57, S-104(c), S-106). Applied
     in: sections 6.7 and 14.3.5.
412. **Accounts in M1** (WP-57, S-104, S-105, S-106). `register` is public only while
     `allowSelfRegistration` is on, and operators may always register (`policies/register/operator.ts`,
     17.2.1 wins); a principal that may not read `email` cannot filter by it, so `search` matches the
     `displayName` prefix for the directory and `email` or `displayName` for principals that read
     `email`; api-sketch.ts is binding for the module's shapes (`identities` as the sketch has it),
     `register` keeps `maxLength: 120` (on `displayName`, as built) and the profile's `displayName`
     uses `.index()`; 17.2.1's administrators
     arrive with roles, so M1's are operators only. Status: decided by the lead 2026-11-05 (M1 plan,
     WP-57, S-104(d, e), S-105, S-106). Applied in: section 17.2.1.
413. **`Ability.canFilterBy`** (WP-57, S-107). `Ability.canFilterBy(action, field)` answers whether
     the principal may filter or sort the entity query `action` by `field`, true when the field is
     revealed for every row its read plan selects; accounts' `search` uses it for `email`. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-57, S-107). Applied in: section 8.6.
414. **Harness options for module tests** (WP-57, WP-60, WP-63, S-104, S-110, S-114).
     `startTestRuntime` takes `adapter: 'memory' | 'pglite'`, per-module `config`, operator
     principals and a capturing `logger`, and the PGlite factory takes the clock; `TestRuntime` has
     `keys`, `clock` and `config(module)`; `@keelwerk/testing` exports what a module's alone test needs,
     so a module package depends on `@keelwerk/core` and `@keelwerk/testing` only. Status: decided by
     the lead 2026-11-05 (M1 plan, WP-57, WP-60, WP-63, S-104(f), S-110, S-114). Applied in: sections
     16.8.5 and 22.
415. **Core commands that create backends and tenants** (WP-58, S-109). The core module defines the
     deployment-scope operator commands `core.backend.create` and `core.tenant.create` (`creates:
     true`, principal `operator`), served by the kernel through the runtime's control path
     (catalogue, placement and version checks, configuration check and sealing under a pinned id, the
     write, the directory refresh and, unless replayed, the tenant hooks), so the CLI creates backends
     and tenants over the operator socket; `Runtime.control` delegates to the same path; an existing
     receipt skips the checks and replays. Status: decided by the lead 2026-11-05 (M1 plan, WP-58,
     S-109). Applied in: sections 3.1, 5.1 and 16.9.7.
416. **The generated `create` switch** (WP-58, S-109). `generated: { create: false }` leaves an
     entity's generated `create` off, and the batch `set` fails its create items with `unsupported`,
     `core.unsupported`; `core.backend` and `core.tenant` set it. Status: decided by the lead
     2026-11-05 (M1 plan, WP-58, S-109). Applied in: sections 4.2 and 6.7.
417. **Tenant entry over the socket** (WP-58, S-109, S-111). Tenant work over the operator socket
     names the tenant in the `x-keelwerk-tenant` header on each request; between `resolvePrincipal` and
     `resolveVersion`, for operator carriers only, the invoker requires an entry: the latest
     `core.tenant.entered` by the same actor (via and id) within 12 hours, read from a bounded tail and
     only for `actor.kind === 'operator'`. A malformed or unknown tenant or a wrong backend is
     `not_found`, a suspended one `unavailable`, no entry `forbidden`, `core.tenant_not_entered`. The
     CLI has `tenant enter <name|id> --reason [--backend]` and `--tenant` on action calls
     (deployment-level groups refuse it, exit 2). Status: decided by the lead 2026-11-05 (M1 plan,
     WP-58, S-109, S-111). Applied in: sections 8.8, 10 and 16.8.3.
418. **`receiptId` and `--wait`** (WP-58, S-109). An accepted answer carries `receiptId`
     (`Outcome.receiptId`, `InvokeResponse.receiptId`) only when the receipt's scope is the session's;
     `--wait` polls `core.commandReceipt.get` on the same link every 250 ms, doubling to 2 s, and on
     `completed` or `failed` re-sends with the same command id so the replay prints the value or the
     error; a missing receipt is `cli.receipt_not_found` (exit 6), a timeout prints the receipt and
     `cli.wait_timeout` (10), an answer without `receiptId` `cli.wait_unavailable` (11), and a bare
     `--wait` waits until interrupted (130); with no worker in M1 an accepted command's `--wait` ends
     at its timeout; `--wait-effects` stays `core.live_unavailable`; operators may read `core.effect`.
     Status: decided by the lead 2026-11-05 (M1 plan, WP-58, S-109). Applied in: sections 16.8.2,
     16.9.4 and 16.9.5. Amended 2026-11-17: the submitter reads the status views
     `core.effectStatus` (one id) and `core.effectStatusWatch` (ids), and `--wait-effects` and
     `waitForEffects` follow the watch and answer statuses, not outcomes; "operators may read
     `core.effect`" no longer holds, since no core rule lets anyone read it through the API (WP-141,
     WP-105). Applied in: sections 7.9.5, 16.4.7, 16.8.4 and 16.9.5.
419. **Empty inputs** (WP-58, S-109). The validate stage turns `undefined` into `{}` when the action's
     input is an empty shape and accepts `undefined` for a `void` input; `null` stays refused. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-58, S-109). Applied in: section 9.2.
420. **`backend create` flags** (WP-58, S-109). `--settings` replaces `--config` on `backend create`
     (`--config` is the global flag); project mode picks the app by looking the backend up by name or
     id. Status: decided by the lead 2026-11-05 (M1 plan, WP-58, S-109). Applied in: sections 16.9.2
     and 16.9.4.
421. **Fingerprints of sealed inputs** (WP-58, S-109, S-111). A control create's fingerprint covers
     the client's input (`RunCommandInput.fingerprintInput`), so sealed values never reach it; the
     fingerprint of a command whose input carries secret members is a keyed digest (HMAC-SHA-256 under
     HKDF(control scope key, `keelwerk/fingerprint/v1`)), so receipts and `inputDigest`s never let a
     reader check guesses of a plaintext secret, while inputs without secret members keep the plain
     SHA-256; a control create in replay mode never runs the write path (`RunCommandInput.replayOnly`
     answers the retryable `core.command_in_progress` when the receipt turns out inserted), so an
     expired-receipt takeover cannot store unsealed configuration. Stored format final from M1.
     Status: decided by the lead 2026-11-05 (M1 plan, WP-58, S-109, S-111). Applied in: sections 7.5
     and 15.1.7. Amended 2026-11-18: "Stored format final from M1" is superseded by the two digests,
     `kwf1.` for the receipt fingerprint and `kwb1.` or `kwd1.` for the event meta's `inputDigest`;
     the 0.1.0 form is kept only for comparison (WP-158).
422. **Headers carry ids** (WP-58, S-111). The backend and tenant headers carry ids; the CLI resolves
     a backend name to its id once per run before tenant-scoped requests. Status: decided by the lead
     2026-11-05 (M1 plan, WP-58, S-111). Applied in: section 16.8.2.
423. **`db` commands in M1** (WP-59, S-103). `db apply`, `db status` and `db verify` run against the
     deployment file only (a profile or the socket is refused with a message: no core action applies
     migrations or reads chains); namespaces are built as shared tables (`schema-per-tenant` is not
     handled); `db verify` resolves its scope targets from the `core.backend` and `core.tenant` rows
     and checks them with `verifyAnchors`. Status: decided by the lead 2026-11-05 (M1 plan, WP-59,
     S-103). Applied in: sections 14.6.4 and 16.9.7.
424. **`surface diff` in M1** (WP-59, S-103). `surface diff` reports dangerous changes without failing
     (there is no changelog acknowledgement yet); the per-module check that a package bump fits the
     surface waits for a module-alone surface at the base; a removed version fails unless it is below
     the oldest declared one. Status: decided by the lead 2026-11-05 (M1 plan, WP-59, S-103). Applied
     in: section 18.6.
425. **`generate` in M1** (WP-59, S-103). `generate` writes a module's first migration only when its
     package has a `migrations/` directory (later changes go through `db generate`), and the
     migrations producer is check-only; transport type fragments are not wired; the workspace walk
     also finds `apps/*` and `modules/*`; the producers run in a child `node --conditions=@keelwerk/
     source` unless the condition is already in `execArgv`; the build id, the namespace root, the
     control namespace and the recorded deployment id are core functions shared by runtime and CLI;
     the CLI manifest `keelwerk.cli/1` is a generated artefact; the root scripts `manifests`,
     `surfaces` and `fixtures:migrations` are aliases of `keelwerk generate --only ...`. A committed
     migration file is never edited: a later change of a committed track is a new file
     (`0002-related-to` in the library fixture, `0002` of module-accounts; S-96, S-110), while tracks
     not yet committed are regenerated rather than extended (S-112). Status: decided by the lead
     2026-11-05 (M1 plan, WP-55, WP-59, WP-60, WP-62, S-96, S-103, S-110, S-112). Applied in: sections
     13.7, 14.6.3, 16.9.7 and 23.1.
426. **Indexes on personal fields** (WP-60, S-110). A declared index on a personal (sealed) field maps
     to its blind-index `__eq` column, because the ciphertext carries a fresh nonce per row and an
     index on it never sees a duplicate; a personal field without an `eq` index cannot be indexed (a
     plan-time problem). Status: decided by the lead 2026-11-05 (M1 plan, WP-60, S-110). Applied in:
     sections 14.6.2 and 14.7.9.6.
427. **A unique violation repeats the unit once** (WP-60, S-110). A unique-index violation raised in
     a command's unit repeats the unit once, so `decide` sees the committed row and answers the
     module's declared error (`auth.identifier_taken`, `accounts.email_taken`); a second violation is
     `conflict`; outside a command a unique violation stays `conflict`. Status: decided by the lead
     2026-11-05 (M1 plan, WP-60, S-110). Applied in: sections 7.9.4 and 14.3.6.
428. **Auth details** (WP-60, S-110). The session cache is keyed by a digest of the whole token and
     dropped by the session's and the credential's change records (a resolver cache entry names a
     list of rows); IPv6 addresses are bucketed by their /64 prefix; one rule per action (decision
     60b) with ids `auth.<action>.<name>`, no rule arrays; the session cookie expires at the idle
     expiry in M1 (sliding is M2). Status: decided by the lead 2026-11-05 (M1 plan, WP-60, S-110).
     Applied in: sections 16.4.10, 17.2.4, 17.2.6 and 17.2.8. Amended 2026-11-12: no resolution
     cache is built yet (`cache` only feeds `dependsOn`); when one is built it must drop on any
     change record, the erased record included (WP-100). Applied in: section 17.2.4.
429. **Type budgets after the fold fix** (WP-47, WP-60, WP-63, S-110, S-113, closes open point 326).
     `ContributionsTo<Ms, I>` filters a module's contributions once per module (fold at 25 modules
     510,100 to 213,162), and the synthetic budgets are the measured figures plus 15 %: fold 246,000
     and 412,000, whole program 1,500,000 and 2,327,000 at 25 and 40 modules; `module-auth` has a
     per-package override of 11,776 manifest and 56,064 package bytes; the portal app's budget is
     65,355 and the conformance app's 342,968 instantiations; the budget file lives in
     `scripts/type-budgets` with per-package overrides, and its test fixture carries the app entries.
     This replaces the figures of entry 283. Status: decided by the lead 2026-11-05 (M1 plan, WP-47,
     WP-60, WP-63, S-110, S-113). Applied in: section 13.11.
430. **Module roots in the workspace** (WP-60, S-110). A root under `test/fixtures` never shadows a
     workspace module with the same id; two workspace roots sharing an id are a failure; the
     migrations producer checks every module package that has a `migrations/` directory. Status:
     decided by the lead 2026-11-05 (M1 plan, WP-60, S-110). Applied in: section 23.5.
431. **Package graph additions** (WP-55, WP-58, WP-60, WP-61, WP-63, S-104, S-108, S-109, S-110,
     S-113). `@keelwerk/testing` imports no transport, and `@keelwerk/transport-rest` has a one-way
     dev dependency on `@keelwerk/transport-http`; module packages may carry
     `@keelwerk/adapter-postgres` as a dev-only dependency for their PostgreSQL tests;
     `@keelwerk/cli` depends on `@opentelemetry/api` (the core's version) and has the dev-only
     dependencies `@keelwerk/testing` and `@keelwerk/transport-http`; the portal may carry `pg` and
     `@types/pg` as dev dependencies; the graph stays acyclic. Status: decided by the lead 2026-11-05
     (M1 plan, WP-55, WP-58, WP-60, WP-61, WP-63). Applied in: section 22.
432. **Completions written by the CLI** (WP-58, WP-61, closes open point 315). The CLI writes its own
     completion scripts: `keelwerk completion bash|zsh|fish` prints a script that calls back
     `keelwerk __complete`, which answers from the cached surface without a network call;
     `@stricli/auto-complete` is unused (still declared, ignored by knip). Status: recorded as built
     2026-11-05 (`packages/cli/test/completion.test.ts`). Applied in: section 16.9.9.
433. **The scaffolded module test** (WP-39, WP-61, closes open point 316). `keelwerk new module` writes
     `test/alone.test.ts` against `startTestRuntime` and `createLocalClient`, beside the type test that
     composes with `defineApp`. Status: recorded as built 2026-11-05
     (`packages/cli/src/scaffold/module-template.ts`). Applied in: section 16.9.8.
434. **Deployment entries and the HTTP host in M1** (WP-61, S-108). `defineDeployment` throws on
     infrastructure entries without `provides` (adapter factories, ledger sinks), so the `init`
     template default-exports a `DeploymentDefinition` literal; `startRuntime` neither builds the
     `httpHost(...)` entry nor calls `listen()`: the CLI's `bootApp` builds the host over the runtime's
     invoker and opens it after startup. Both are interim (open point 458). Status: decided by the
     lead 2026-11-05 (M1 plan, WP-61, S-108). Applied in: sections 3.3 and 4.6. Amended 2026-11-10:
     the runtime owns the HTTP host; its `listen` phase builds the `httpHost(...)` entry and calls
     `listen()`, `Runtime` gains `port?` and `operatorSocket?`, and `bootApp` builds no host of its
     own (WP-74). Applied in: sections 3.3 and 16.3.3.
435. **`dev` and `init`** (WP-61, S-108). The dev PGlite directory holds one database per entry
     (`control`, `<placement>`); the probe names a hanging import through a child hook, with a default
     limit of 10 seconds; right after `init`, `generate --check` exits 1 until `pnpm install` has run,
     and `init`'s next line says `pnpm install && pnpm exec keelwerk generate && pnpm exec keelwerk
     dev`; `init` writes `.launchway/tsconfig.json`; the served host gets the deployment's
     `telemetry.otlp` through `@opentelemetry/api`; the 1-second restart target was not met on a
     loaded machine (1.4 to 14 s, open point 459). Status: decided by the lead 2026-11-05 (M1 plan,
     WP-61, S-108). Applied in: sections 13.6 and 16.9.7. Amended 2026-11-10: the probe's single
     default limit of 10 seconds is replaced by the two stall limits of entry 488. Applied in:
     section 13.6.
436. **CLI host and signals** (WP-59, WP-61). `CliHost` gains `promptLine(label)` (echoing;
     `promptSecret` stays for secrets) and `spawn`, `schedule` and `watchTree`; `keelwerk` exits on
     SIGTERM with the command's code after a completed stop and on SIGINT with 130. Status: decided by
     the lead 2026-11-05 (M1 plan, WP-59, WP-61). Applied in: sections 16.9.5 and 16.9.10.
437. **Track activity per app** (WP-62, S-112). Whether a migration track is active is decided per app
     from its selected modules by one predicate of `@keelwerk/data` (exposed on `SchemaPlanner`),
     applied by the runtime's namespace preparation and the CLI's track list alike, so `db apply` and
     the build id agree; a process serving two apps filters per namespace. Status: decided by the lead
     2026-11-05 (M1 plan, WP-62, S-112). Applied in: section 14.6.1.
438. **`within()` and optional modules** (WP-62, S-112). Under `within()`, the optional module's loads
     and services sit beside `ifPresent` when the module is selected. Status: decided by the lead
     2026-11-05 (M1 plan, WP-62, S-112). Applied in: section 5.4.
439. **Password change and reset** (WP-62, S-112). `accounts.profile.changePassword` shares
     `reauthenticate`'s per-subject failure bucket (charged only when a current password was given);
     a reset request issues the id and the secret in both branches (the insert's timing difference is
     a known gap until M2's keyed job); a reset or a password change marks every other unused reset
     token of the credential as used; a password change rotates the current session (17.2.3), its new
     token shown once. Status: decided by the lead 2026-11-05 (M1 plan, WP-62, S-112). Applied in:
     sections 17.2.3 and 17.2.5.
440. **Sign-up with accounts** (WP-62, S-40, S-112). `register-profile` never pre-checks profiles: it
     invokes `accounts.register` after the registration gate, so registration off answers `forbidden`
     for every address; in M1 a taken address answers `accounts.email_taken` (declared on
     `auth.signUp`) because a failed `invoke` effect cannot be remapped yet (open point 463);
     `link-profile` links only a profile the sign-up reaction created (`actor.kind === 'system'`),
     never a stranger's unlinked credential; the credential-to-profile relation joins on the explicit,
     indexed `profileId` column, not `subject`; the reset delivery contract's token member is secret,
     and fillers arrive with sealed effect inputs in M2 (S-43). Status: decided by the lead 2026-11-05
     (M1 plan, WP-62, S-112). Applied in: sections 5.3, 17.2.2 and 17.2.5. Amended 2026-11-11: a
     failed `invoke` can be remapped (open point 463, WP-92). Amended 2026-11-17: `link-profile`
     tests the event's causation id (`event.causationId`) instead of `actor.kind`; the identifier
     and the `linkPending` marker stay the guard (open point 463, WP-103). Amended 2026-11-18: the
     sign-up of an address that has a profile answers `auth.identifier_taken` (WP-103). Applied in:
     section 17.2.2.
441. **Too many records to change** (WP-62). Revoking a subject's other sessions and retiring a
     credential's reset tokens load at most 1,000 rows; a full page is refused with `conflict`,
     `auth.too_many_records`, rather than leaving live rows behind. Status: recorded as built
     2026-11-05 (`packages/module-auth/src/errors/too-many-records.ts`). Applied in: sections 10 and
     17.2.3.
442. **One cookie per name on REST** (WP-63, S-113). On a REST response the transport layer
     deduplicates every `Set-Cookie` by name across the route's own cookies and the session's clears
     (a login's set wins over the stale-session clear), and a void (204) answer still carries the
     action's cookie hints, so logout clears the cookie. Status: decided by the lead 2026-11-05 (M1
     plan, WP-63, S-113). Applied in: sections 16.3.4 and 16.4.10.
443. **Every REST error is a problem document** (WP-63, S-113). Every error on a REST path, CSRF
     refusals and errors before the session opens included, is `application/problem+json` with its
     code; the protocol path keeps its envelope. Status: decided by the lead 2026-11-05 (M1 plan,
     WP-63, S-113). Applied in: sections 16.5.3 and 16.5.4.
444. **Resolver fills describe themselves statically** (WP-63, S-113). A principal-resolver fill
     declares its `describe()` output statically, so surfaces and OpenAPI `securitySchemes` need no
     bound runtime. Status: decided by the lead 2026-11-05 (M1 plan, WP-63, S-113). Applied in:
     sections 16.2.2 and 16.5.5.
445. **State loads in a re-decide** (WP-63, S-113, S-114). A re-decide answers `history: 'state'`
     loads from the transient `kw_events` records (`replay/read-state-as-of-position.ts`): a stream
     with records after the position folds back from `readStream(ref, { toVersion: first.version - 1
     })` (unbroken from version 1, else refused), a stream whose first later record is `created` did
     not exist, any other is the current table row (archived included); projections and externals
     stay refused. `AsOfContext` carries a `FeedHorizon { decidedAt, retainedSince }` (default `P7D`,
     the `transientRecords` rule), and a state read in a decision older than the horizon is refused
     with `unsupported`, `core.replay_outside_horizon`. The folded row hands back sealed values (`kwv1`
     text) as live reads do. Transient records carry only the new values; before-images (M2) would let
     rows older than the horizon re-decide. Status: decided by the lead 2026-11-05 (M1 plan, WP-63,
     S-113, S-114). Applied in: sections 7.9.6, 14.7.1 and 15.1.10. Amended 2026-11-10: the
     before-images of transient records are deferred to M5 (M2 plan S-129, entry 496). Applied in:
     section 15.1.10.
446. **`argon2idNeedsRehash`** (WP-63, S-114). `ctx.compute.argon2idNeedsRehash(verifier)` is a
     compute request: the kernel opens the sealed verifier and compares its parameters with the
     current ones; it is reproducible and not recorded. A login rehashes only when the parameters
     differ (passing the sealed text to a plain check made every login rehash and destroy the previous
     key). Status: decided by the lead 2026-11-05 (M1 plan, WP-63, S-114). Applied in: sections 7.9.3
     and 17.2.2.
447. **Keys in a re-decide** (WP-63, S-114). A re-decide takes the runtime's `KeyService` in the
     recorded scope (`RedecideInput.keys`): `issue` is answered from the record, `verify` and `reveal`
     live; a destroyed key refuses with `unsupported`, `core.replay_key_destroyed`, reported as
     `RedecideResult.refused`. Status: decided by the lead 2026-11-05 (M1 plan, WP-63, S-114). Applied
     in: sections 7.9.6 and 10.
448. **Re-decide inputs and the test runtime** (WP-63, S-113, S-114). `RedecideInput` gains `clock`,
     `feedHorizon?`, `keys` and `request` (the unrecorded request information, user agent and address,
     supplied like `--input` in M1); a re-decide also re-runs the inline reactions with their recorded
     reads and compares their writes; instants compare at millisecond precision because stores keep
     `timestamptz(3)`; `expectReproduces` uses the test runtime's keys, clock and configuration, its
     own compute pool and accepts a core `Principal`, so exit criterion 8 covers login, logout and
     reset. Status: decided by the lead 2026-11-05 (M1 plan, WP-63, S-113, S-114). Applied in:
     sections 7.9.6 and 16.8.5.
449. **The registered core codes, listed** (WP-58, WP-63). Section 10 lists every code of
     `packages/core/src/errors/core-error-codes.ts` with its kind in one table, among them the codes
     of this section (`core.tenant_not_entered`, `core.replay_outside_horizon`,
     `core.replay_key_destroyed`) and of sections N and O, and names the codes of the M1 modules
     (`auth.too_many_records` among them). Status: decided by the specification pass 2026-11-05 (the
     code decides). Applied in: section 10.

Open points raised by the same packages, for their owners:

450. **The explain stream line** (WP-45, S-71). The stream line is `<transport> -> <action> <ok|code>
     <n> ms`, without stages, plan or matched rule ids, and `subscribe` writes none; showing the
     matched rules needs an invoker decision hook or an `Outcome` member. Status: open, for M2
     (concerns sections 11 and 16.11.4). Decided by the lead 2026-11-11 (WP-73): the stream line
     carries the matched rule ids and the failed stage, and the invoker has a decision hook
     (`InvokerOptions.onDecision`). Applied in: sections 11 and 16.11.4.
451. **`--as` and roles** (WP-45, S-72). `--as user:<id>` builds a principal without roles from the
     deployment's resolver or enrichers (`--roles` is an unlisted flag); resolving `--as` through the
     `PrincipalEnricher` chain and printing the roles the decision used is open. Status: open, for M2
     (concerns section 16.9.7). Decided by the lead 2026-11-11 (WP-73): `--as` is resolved on the
     server through the enricher chain and prints the roles the decision used. Applied in: section
     16.9.7.
452. **The third reset case** (WP-47, S-76). A position older than the retention horizon (14.7.2)
     needs a horizon hook beside `epochOf`. Status: open, for M2 with compaction (concerns section
     15.2.6).
453. **Re-deciding generated commands and `prepare`** (WP-42, WP-47, S-77). `redecide` and
     `driveDecision` call `action.handler` and refuse commands with a generated handler or a `prepare`
     (`not_implemented`); replaying the generated handlers is M2. Status: open, for M2 (concerns
     section 7.9.6).
454. **Ledger rotation and anchor verification** (WP-51, S-88; WP-81). Past an opt-in `maxBytes`
     the ledger file continues in numbered generations `<file>.<n>`, each written once and starting
     with a link line to the one before; a generation is published by linking a finished temporary
     file to its name, which fails when another process published it first, so several processes may
     share one file on a local file system with no lock, and no name is ever replaced. Every write
     starts with a write mark, a write holds at most 524,288 bytes, and a reader refuses a broken
     line that is not the torn end of a write. `verifyAnchors` compares the newest anchor of each
     anchored stream (one read each, bounded by the number of streams, not by uptime) and the
     scope's head with its newest anchor. Given up against comparing every anchor: an anchor older
     than its stream's newest is not compared, so an older event changed while the links after it
     were left broken is found only by a chain recompute (entry 497). Status: decided by the lead
     2026-12-10 (WP-81). Applied in: sections 14.7.6, 15.1.8.
455. **Step 3 of the disclosure rule** (S-92). Step 3 lets the rule evaluate quantifiers with the
     reconstructed keys instead of answering `cannotCalculateChanges` on a changed own key; that needs
     an in-kernel quantifier evaluator. Status: open, for M2 (concerns section 15.2.6).
456. **Sealing effect inputs and outputs** (WP-44, WP-53, S-99). Personal effect inputs stay refused
     until they are sealed under the subject's key, a non-entity command's personal output until
     receipts seal outputs, and effect outputs that carry secrets have no sealing rule. Status: open,
     for M2 (concerns sections 7.9.5, 15.1.7 and 17.7 (G4)). Decided 2026-11-11 for secrets (WP-72,
     WP-93): effect inputs and outputs carry secrets only as references the effect's module loaded,
     which carry that module's own stamp (a foreign or client-sent reference is refused with
     validation), or as fresh plain values sealed under a value key bound to `core.effect`, the
     effect id and the member path; outputs open against that binding, and executors and external
     performers get references through the same check. ADR 0017 records the rule. Applied in: ADR
     0017, sections 14.7.4 and 17.7 (G4). Personal effect inputs are sealed under the subject's key
     since WP-72; a non-entity command's personal output stays refused (`personalCommandOutput`)
     and stays open.
457. **A data subject through a row the same decision creates** (WP-53, S-100). A dotted
     `dataSubject` path through a row that the same decision creates fails ("needs its data subject");
     hops should resolve against the decision's written and loaded rows first. Status: open, for the
     write-path owner (concerns section 14.7.4).
458. **Deployment entries without `provides`, and who owns the host** (WP-61, S-108). Core should
     tolerate infrastructure entries without `provides`, so `init` can use `defineDeployment`, and the
     runtime should build the `httpHost` entry and call `listen()` itself instead of the CLI's
     `bootApp`. Status: open, for the core owner (concerns sections 3.3 and 4.6). Decided 2026-11-10
     for the host (WP-74): the runtime builds the `httpHost` entry and calls `listen()` (entry 434).
     Applied in: sections 3.3 and 16.3.3. Entries without `provides` stay open.
459. **The restart target** (WP-61, S-108). The 1-second restart target of 13.6 was not met on a
     loaded machine (1.4 to 14 s); it is to be re-measured on a quiet machine. Status: open, for M2 or
     WP-65 (concerns section 13.6).
460. **Who registers the OTLP exporter** (WP-61, S-108). Nothing in core reads `telemetry.otlp` to
     register an exporter or a global provider; the served host uses the API's global tracer and
     meter. Who registers the provider (the runtime at startup, from the deployment's telemetry) and
     when is open. Status: open, for the core owner (concerns sections 4.6 and 11).
461. **The bring-up's tenant entry** (WP-58). Section 17.5.4 uses `operator.enter`, which `AppClient`
     (16.8.4) does not have; the CLI's `tenant enter` and the tenant marker of entry 417 exist.
     Status: open, for M4 (concerns sections 16.8.4 and 17.5.4).
462. **A minimum password length** (WP-60). Section 17.2 sets no minimum password length. Status:
     open, for the auth owner (concerns section 17.2.2). Decided 2026-11-10: entry 479.
463. **Error mapping on `invoke` and causation on reaction events** (WP-62, S-112). A failed `invoke`
     effect cannot be remapped to the caller's declared error (so `auth.signUp` answers
     `accounts.email_taken` rather than `auth.identifier_taken`), and reaction events carry no causation
     id, which `link-profile` would use instead of `actor.kind`. Status: open, for M2 (concerns
     sections 7.4 and 7.7). Decided 2026-11-11 for the error mapping (WP-92): a failed `invoke` can
     be remapped. Only an error the caller's map names becomes the caller's declared error; an error
     named as itself (a declared error of a module the caller depends on) passes through with its
     details and is listed on the caller's surface; every other failure reaches the caller as the
     closed projection, which keeps only the retry markers `{ unique: true }` and
     `{ ifVersion: true }`; an adapter's `RetryableUnitError` passes through unchanged so the
     caller's unit repeats; anything else becomes `core.internal` with a cause that is never
     serialised. An inline reaction's action declares the errors of the command it runs in, so it
     can fail that command with one of the command's declared errors. Applied in: sections 7.4, 7.7
     and 17.2.2. Decided by the lead 2026-11-17 for causation (WP-103, answer Q3): a reaction's
     events carry the causing event's id in `meta.causationId` (inline reactions directly, reaction
     jobs through `JobCarrier.causationId`, WP-93), and `link-profile` tests `event.causationId`
     instead of `actor.kind`; the identifier and the `linkPending` marker stay the guard. Applied
     in: sections 7.7 and 17.2.2.
464. **Transports in the harness** (WP-63, S-113). `startTestRuntime` cannot host a transport module,
     so replay, store isolation and the dump run on a local `portal` app of accounts and auth; the
     in-process host gives every request one address, so the portal test configuration raises
     `auth.addressAttemptsPerMinute` to 1,000. Composing transports in the harness and varying the
     address per request in `startTransportRuntime` are open. Status: open, for the testing owner
     (concerns section 16.8.5). Decided 2026-11-12 for the address (WP-107): the client address is
     an argument of `TransportHost.fetch` (`HostFetchOptions`), never a header, and the test runtime
     gives each request its own address from 198.18.0.0/15 unless a test names one. Applied in:
     section 16.8.5. Composing transports in the harness stays open.
465. **Recording request information** (WP-63, S-114). The user agent and address a decision read are
     not recorded, so a re-decide is handed them; recording them is a follow-up of 15.1.3. Status:
     open, for M2 (concerns sections 7.9.6 and 15.1.3). Decided 2026-11-10: the user agent and the
     transport are recorded, the address is not, entry 482.
466. **Millisecond-exact records** (WP-63, S-114). Re-decide compares instants at millisecond
     precision because stores keep `timestamptz(3)`; whether the decision record itself should be
     millisecond-exact is open. Status: open, for M2 (concerns sections 7.9.6 and 15.1.3).
467. **A destroyed key or a wrong secret** (WP-63, S-114). A bare verifier cannot tell "the scope key
     is gone" from "the secret is wrong"; a key-service call is needed to tell them apart. Status:
     open, for the key-service owner (concerns sections 7.9.6 and 14.7.4). Decided 2026-11-11
     (WP-100): `verifyOutcome` is on the kernel's `KeyService` only; `ctx.secrets.verify` stays
     boolean; the kernel's operator-token path logs `core.key_destroyed` once and answers
     unauthenticated exactly as for a wrong token. Applied in: section 14.7.4.
468. **The horizon boundary and purged rows** (WP-63, S-114). A folded row that was later hard-deleted
     is still answered, and the refusal should keep a margin at the horizon boundary; both wait for
     M2's purge. Status: open, for M2 (concerns sections 7.9.6 and 15.1.10).
469. **The `prepare` variant** (WP-44, entry 358). The WP-44 report recommends keeping the separate
     `prepare` (decision 50a); Jens decides, and M3 repeats the comparison on Trail's code (entry
     150). Status: open, for Jens (concerns sections 7.9.4 and 26.2). Decided 2026-11-10: the
     separate `prepare` stays, entry 478.
470. **`prepare`'s reads in the record** (WP-44). `prepare`'s reads and result are not recorded, so
     replay of a command with `prepare` is incomplete in either form. Status: open, for M2 (concerns
     sections 7.9.6 and 15.1.3).
471. **The raw-SQL dialect check** (WP-43). Refusing a module's raw-SQL dialect at `connect` needs the
     module's `data.needs`, which no M1 module declares. Status: open, for M5 with the SQL escape hatch
     (concerns sections 14.3.3 and 14.3.8).
472. **Batching `ctx.all`** (WP-52). Members of one entity that use unlocked `byId` or `one` could be
     answered by one positioned `find` with an `in` condition, the position recorded once per member;
     members of different entities need a `findMany`. Status: open, for the interpreter owner
     (concerns section 7.9.3).
473. **The PostgreSQL residual** (WP-52). The 8 to 26 percent the generator form adds on PostgreSQL 18
     at 20 loads is client-side time between statements, 100 to 200 microseconds per load, not yet
     isolated; it should be explained, on a quiet host, before the text calls the overhead negligible
     there. Status: open, for the interpreter owner (concerns sections 7.9.4 and 26.2).
474. **Re-decide ergonomics and cost** (WP-42). A typed `loadOf(app)` matcher form keyed by the app's
     entities and an `AsOfContext` row cache per (entity, position) are proposed. Status: open, for the
     testing owner (concerns section 7.9.6).

## Q. Decisions of 2026-11-10 (after M1, before M2)

M1 was complete on 2026-11-05. On 2026-11-10 Jens gave the go on M2 and its plan, decided who
conducts M3 and M4 and how the first release is published, and saw the defaults the M2 plan proposed
for the gaps that were his to decide; he raised no objection, so they are built as stated. The same
day the lead took the decisions that the fixes merged on main needed, and the six carry-over notes
for M3 and M4 were recorded at Jens's request. The other gap decisions of the M2 plan (S-117 to
S-177) stand as the plan writes them; the next editing pass writes them, and the specification text
of the entries below, into architecture.md and this register.

475. **The go on M2 and its plan.** Jens gave the go on M2 with its plan: 57 work packages (WP-66 to
     WP-122) in nine waves (G19 to G27) and a publish lane (G18) that nothing waits for, the frozen
     interfaces F-17 to F-32 and the gap decisions S-117 to S-177. Before a package is built, an
     architect writes its contract sheet, which names what the package reuses from the code and gives
     every new file, name and signature, so that no package defines a type the code already has.
     Status: decided by Jens 2026-11-10. Applied in: roadmap section 2 (the gate "Decisions for
     M2").
476. **Deployment-wide job groups in M5** (M2 plan S-123). Section 9.5.2 said deployment-wide groups
     arrive in M2, section 9.5.5 that `scope: 'deployment'` groups come in M5 through control-store
     permits, and the roadmap listed them under M2. They are M5's, as 9.5.5 states; until then
     compose refuses a `scope: 'deployment'` group with `deploymentGroupsUnavailable` (WP-78).
     Status: decided by the lead 2026-11-10 (M2 plan S-123), agreed by Jens with his go (entry 475).
     Applied in: roadmap sections 3 (M2) and 4 (M5); section 9.5.2 follows in the next editing pass.
477. **History maintenance joins with its users** (M2 plan S-157). Entry 123 put `tombstones`,
     `compact`, `purgeStream` and `redact` in M2 "with their users", but purge tombstones are written
     by `purgeArchived`, compaction and purges are operator-adopted history rules that ship in M4
     (section 14.7.2), and redaction is M5's. A contract member joins with its first user, so no
     adapter ships a stub: M2 adds `EventStore.purgeTransient`, whose user is the retention worker for
     operational buffers; `Unit.tombstones`, the table `kw_tombstones`, `compact`, `purgeStream` and
     the tombstone part of adapter conformance case 10 join in M4 with `purgeArchived` and
     `compactHistory`; `redact` joins in M5 with operator redaction. Until M4, `core.retention.set`
     refuses history rules with `not_implemented` (WP-71, WP-96). Status: decided by the lead
     2026-11-10 (M2 plan S-157), agreed by Jens with his go (entry 475); entry 123 amended. Applied
     in: roadmap sections 3 (M1, M2, M4) and 4 (M5); sections 14.3.2 and 14.7 follow in the next
     editing pass.
478. **The separate `prepare` stays** (open point 469, M2 plan S-133). The WP-44 report recommends
     keeping the separate `prepare` member (decisions 50 and 74), and the lead proposed it; WP-104
     builds inline effects in it. M3 repeats the comparison on Trail's code (entry 150; roadmap M3,
     exit criterion 3). Status: decided 2026-11-10 (Jens saw the default and raised no objection).
     Applied in: WP-104; section 7.9.4 follows in the next editing pass.
479. **A minimum password length** (open point 462, M2 plan S-134). The configuration key
     `auth.minPasswordLength` sets it: by default 15 characters when the password is the only factor
     and 8 once a second factor is enrolled (NIST SP 800-63B revision 4), with a maximum of at least
     64 and no composition rules. Status: decided 2026-11-10 (Jens saw the default and raised no
     objection). Applied in: WP-103; section 17.2.2.
480. **Member invitations without a mail module** (M2 plan S-139). Invitations ship in M2 with
     `module-members`, although M2 ships no mail module: the optional extension point
     `invitationDelivery` has no M2 filler, and without one `invite` answers the accept token once,
     in its result to the inviter, and never stores it in the receipt; an invitation expires after 7
     days through a keyed timer. Status: decided 2026-11-10 (Jens saw the default and raised no
     objection). Applied in: WP-118; section 17.3.2 follows in the next editing pass.
481. **The licence of a scaffolded package** (open point 318, M2 plan S-152). A scaffolded
     `package.json` takes its `license` member from a `--license` flag, which defaults to the root
     package's licence when one exists. Status: decided 2026-11-10 (Jens saw the default and raised
     no objection). Applied in: WP-66; section 16.9.8 follows in the next editing pass.
482. **No remote address in the decision record** (open point 465, M2 plan S-126). The decision
     record's optional `request`, sealed under the scope's value key and written only when the
     decision read the request information, holds the user agent and the transport, not the remote
     address; a re-decide keeps taking the address as input. The rest of S-126 (`prepare`'s reads in
     the record) is the lead's. Status: decided 2026-11-10 (Jens saw the default and raised no
     objection). Applied in: WP-112; sections 7.9.6 and 15.1.3 follow in the next editing pass.
483. **Who conducts M3 and M4.** The lead of keelwerk conducts M3 and M4 and takes over the
     application repositories, Trail's and Launchway's, once the current Trail work is handed over;
     the rework of both apps on keelwerk is planned from there. Status: decided by Jens 2026-11-10.
     Applied in: this entry.
484. **The first publish** (M1 exit criterion 12, WP-66). Version 0.1.0 is published as soon as the
     release work package is through. Packages are published through npm trusted publishing, with
     provenance. A trusted publisher can only be configured for a package that already exists on the
     registry, so the first release is published from the release workflow with a short-lived token,
     which is deleted afterwards, and the trusted publishers are configured after it. Every release
     publishes all packages of the lockstep version or none, every published manifest carries
     `"engines": { "node": ">=26" }`, and a release is accepted only when `npm audit signatures`
     passes in a fresh project that pins the published packages. Status: decided 2026-11-10 (Jens:
     0.1.0 once WP-66 is through; the lead: the publishing path). Applied in: roadmap section 3 (M1
     status, M3); WP-66. Amended 2026-11-10: every release is staged and approved by Jens with his
     second factor; the first release is staged with a short-lived stage-only token, later ones
     through trusted publishing with `--allow-stage-publish`, and a release that adds a package
     stages that package with a stage-only token again (entry 494). Applied in: section 22.
485. **The runtime's clock reaches the data adapters.** `startRuntime` handed its injected clock to
     no data adapter, so the memory, PGlite and PostgreSQL adapters read the system clock, and
     receipts written at a fixed test clock read as expired once the wall clock passed their expiry.
     `AdapterEnvironment` gains the optional `clock`, set in the connect phase; an adapter takes its
     own `clock` option first, then the environment's clock, then the system clock, and every new
     adapter path of M2 follows that order (a change note of the frozen interface F-02). Status:
     decided by the lead 2026-11-10. Applied in: the code; section 14.3.2.
486. **`kw_migrations.applied_at` from the adapter clock.** The migration ledger's `applied_at` is
     written from the adapter's clock, resolved as entry 485 states, so a pinned clock pins it too; no
     reader depends on the order of these instants. Status: decided by the lead 2026-11-10. Applied
     in: the code; section 14.6.3.
487. **The session cookie's `Max-Age` from the invocation clock.** The session cookie's `Max-Age`
     was computed from the system clock. `applyCookieHint` takes an optional `now` from the invocation
     clock, and the mount context and the hosts gain an optional clock that carries it
     (`MountContext.clock`, `HttpHostDeps.clock`, `HostDeps.clock`; a change note of the frozen
     interface F-09, all additive). Status: decided by the lead 2026-11-10. Applied in: the code;
     sections 16.3.2 and 16.3.3.
488. **Two stall limits for the dev probe** (section 13.6). One time limit for the whole start
     failed on loaded machines. The probe now chooses a stall limit at every progress event by what
     the child is doing: 10 seconds while a project module import is in flight (the message names
     the module and gives the advice on slow input and output), 60 seconds while the probe does its
     own work (producers, migration checks, the dev database boot). Every event restarts the timer,
     and no flag, environment variable or configuration key changes the limits; the portal's
     dev-session test bounds a silent hang at 120 seconds. Status: decided by the lead 2026-11-10.
     Applied in: the code; section 13.6.
489. **Biome 2.6.3.** Every pin moves from 2.5.15 to 2.6.3. A repeated plugin entry adds its scope
     instead of replacing the preset's, so a file in both scopes is reported twice and the root
     configuration repeats no plugin entry; plugin paths resolve from the preset; benchmark files
     (`*.bench.ts`) are exempt from the import-effects rule. Status: decided by the lead 2026-11-10.
     Applied in: the code; section 13.9.
490. **No TypeScript majors from Dependabot.** Dependabot ignores semver-major updates of
     `typescript`: entry 138 keeps the 6.x line for the compiler API, and the workspace compiler
     changes its major with the baseline. Minor and patch updates keep coming for both lines. Status:
     decided by the lead 2026-11-10. Applied in: the code; the specification follows in the next
     editing pass.
     Amendment 2026-11-18 (Jens), TypeScript: unchanged, with the rule in force of entry 138: the 6.x
     line is kept only where that entry names it.
491. **The checks run daily on main.** The CI workflow also runs every day on `main`, so a failure
     that depends on the calendar shows on main before a dependency update meets it; one stayed
     hidden from 2026-11-06 until the dependency updates of 2026-11-10, because CI on main had last
     run on 2026-11-05. Status: decided by the lead 2026-11-10. Applied in: the code; section 13.8.
492. **The code frozen in M1 wins over the specification.** Where the specification and the code
     frozen in M1 disagree, the code wins and the specification is edited. The M2 plan's verification
     against the code found planned types that M1 already exports (S-128, S-154, S-159, S-162,
     S-171, S-175 to S-177); each M2 work package builds on the type that exists. Status: decided by
     the lead 2026-11-10. Applied in: the code; the specification follows in the next editing pass.
493. **Carry-over notes for M3 and M4** (Trail's plan for its checks on its own hardware). Six
     notes, recorded at Jens's request: (1) M4's module list gains `checks` and `automation`, on
     which Trail's merge gate depends; until M4 has both, the old Launchway installation keeps
     serving them. (2) `automation` is ported as decide handlers that yield effects (decision 50a),
     with its seven action types (enabling, disabling and performing automatic merges, creating
     release pull requests and releases, creating deployments, notifying) as effect executors with
     mechanical retries only, an idempotency key and the outcome back to `decide` through a
     continuation, and its runs as the module's entity; M2's effect work packages are reviewed
     against that. (3) M4's deployments keep a build from the checked-out ref for services that
     declare a build, a manual deployment of any ref that is never deduplicated, and the failure
     classes build, pull and up. (4) Apps built on keelwerk ship their checks as package scripts and
     never a workflow file; `keelwerk init` writes none, a test keeps it so, and the reviewer
     checklist names the rule. (5) Trail pins `@keelwerk/*` exactly, takes every update within a day
     and verifies the signatures in every check, so every release is published with provenance, all
     packages of a version or none (entry 484). (6) Trail's health contract is data in its own
     repository, updated in the pull request that changes its health or configuration endpoints;
     the image check runs the image's own `CMD` and `HEALTHCHECK`, so `keelwerk start` needs no
     change for it. Calendar schedule expressions (M2 plan S-165) arrive with M4's modules, their
     first users. Status: recorded 2026-11-10 at Jens's request. Applied in: roadmap section 3 (M3,
     M4).

## R. M2 follow-ups (2026-11-19)

On 2026-11-19 documentation pass 1 (WP-173) applied the specification follow-ups that the work
packages had recorded and that raised no question; an entry of an earlier section that a follow-up
changes carries a dated amendment. The follow-ups below needed an entry of their own; entries 495 and
497 are open points for their owners.

494. **Every release is staged** (WP-66). Every release is staged (`npm stage publish`, with
     provenance) and approved by Jens with his second factor. The first release is staged with a
     short-lived stage-only token, later ones through trusted publishing with
     `--allow-stage-publish`. A trusted publisher can only be configured for a package that already
     exists on the registry, so a release that adds a package stages that package with a stage-only
     token again (the lead's release note of 2026-11-11). Scaffolded packages stay private until
     they are filled, and every published manifest carries `repository`. This amends entry 484.
     Status: decided by the lead 2026-11-10 (WP-66), on Jens's rule that nothing bypasses the second
     factor. Applied in: section 22.
495. **The exact Biome peer of the preset** (WP-145, decision D4). The peer `@biomejs/biome` of
     `@keelwerk/biome-config` is exact, so every Biome upgrade is a breaking change for the
     applications that extend the preset (pnpm refuses an unmet peer with `strictPeerDependencies`).
     Before 1.0.0 that peer needs a range or an explicit exemption recorded in this register,
     together with the `keelwerk doctor` comparison of the preset's Biome with the installed one,
     which compares strings today. Status: open, for the lead before 1.0.0 (concerns section 13.9).
496. **Unbounded change records of state entities** (M2 plan S-129). The change records of state
     entities grow without bound until before-images (M5) exist. Jens accepts the unbounded growth
     ("Accept unboundedness"); nothing is brought forward. Status: decided by Jens 2026-11-19.
     Applied in: section 15.1.10 (S-129).
497. **`db verify` recomputes no chain** (WP-81). `keelwerk db verify` compares the chain with the
     anchors only; it does not recompute each stream's chain, so a stream whose stored content no
     longer hashes to its stored hash, or whose links are broken, is found when its scope is rebuilt
     (`control.rebuild` refuses such a stream), not by `db verify`. Recomputing every stream of every
     scope in pages, with `--scope` and `--anchors-only`, is a work package of its own. Status: open,
     for the lead after WP-81 (concerns section 15.1.8).
498. **Tenant configuration** (WP-89, G10). A module whose base declares `configAccess` and a config
     shape gains the tenant-level entity `config` and the generated kinds `configGet` and
     `configSet` (`<module>.config.get` and `<module>.config.set`), decided by the rules as for any
     row: a get reads the tenant's notice row and a set updates it (the stored row or, before a
     first set, its start row: `fields` empty, `revision` 0), judged at the gate, before the store
     and again in the notice unit; an own entity `config` beside `configAccess` is refused as
     `configEntityTaken`. A tenant's override
     lives in the core entity `core.tenantConfig`, one row per module, backend and tenant, and a
     tenant's secret is the 8-part text
     `kwc1.<backend>.<tenant>.<module>.<field>.<keyVersion>.<nonce>.<ct>`, sealed under the tenant's
     key (golden vector committed). A set writes in two units: the control row first, then the
     tenant's notice row and `config.changed`; a failure between them leaves the values stored;
     after an internal, unavailable or retryable error a repeat with the same command id and values
     finishes the call, and after a refusal only a new command id does. This amends entries 368 and
     372 for tenants; a backend's configuration is still set at creation only. Status: decided by
     the lead 2026-12-23 (WP-89). Applied in: sections 4.7 (problems table), 5.7, G4 and gap G10.
499. **Rows, creates and principals in the rules** (section 8). Each row a command writes of its
     own entity is judged by what happened to it, whatever the command: a created row passes an
     allow's `where` and `check` and meets a deny's `check`, else its `where`, unless that deny's
     `where` matches no row for the caller; a changed row passes as an update does; one refused row
     refuses the call. The fields a create sets are those that differ from the entity's start row
     (each declared default, else null) and lie within the field lists. A row an instance command
     creates passes an allow of its own. An allow names the principal kinds it admits or says
     `public: true`; `defineApp` refuses `allowWithoutPrincipal`, `publicRuleConflict` and
     `unknownPrincipalKind` for every enabled rule of every source, and a frozen principal is of one
     of the five kinds. A rule's `when` receives the call's input at the gate, the target, the rows
     the invoked read selects, returns and masks, and the rows a call writes, and `undefined` in a
     plan made for another action, as for the rows a command's answer carries; `whenFailsWithoutInput`
     refuses a `when` over a selector or an entity's actions that throws without one.
     `core.commandReceipt.submitter` names `user`, `service`, `operator` and `system`. The client
     export carries a rule's `where`, never its `check`, and marks a rule `serverOnly` where the
     `check` is the server's to judge, where the `when` takes the call's input, where the rule
     reads `ctx.flags`, where the `where` orders a field against anything but a number, where it
     compares a field whose wire text is not the value the rule holds, where it compares a set or a
     list other than by `contains`, where it names a field the caller's row does not carry under that
     name, an older API version's renamed field included, and where it compares a
     personal field. Section 8.7 lists these cases and the shapes the export does not express, for
     which a client asks the server. Explain says how a create's row and a custom command's rows are
     judged. A condition judged in process compares by the kind of its field, as the
     database compares it, and a rule compares a decimal field of its own entity with plain decimals
     only. This amends ADR 0005 item 3. Status:
     decided by the lead 2026-12-24. Applied in: sections 4.4, 4.7 (problems table), 7.3, 8.1, 8.2,
     8.4, 8.5, 8.6, 8.7, 14.3.4 and 15.1.7.
500. **Rows that are principals** (sections 8.5 and 14.7.5). An entity whose rows are principals
     names the resolver (`principal: '<resolver id>'`), and a resolver whose principals stand for no
     row says `rows: null`; one of the two is required (`principalEntityMissing`). An erasure purges
     by the ids of the owned rows of such entities only, and the id of a new row of one is minted in
     the decision that creates it or named by an operator. The ids of all other rows stay the
     caller's to choose. Status: decided by the lead 2026-12-23. Applied in: sections 4.2, 4.7
     (problems table), 8.5, 14.3.2 and 14.7.5.
