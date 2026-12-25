# Changelog

## [0.10.0](https://github.com/JensPenneman/keelwerk/compare/v0.9.0...v0.10.0) (2026-12-25)


### ⚠ BREAKING CHANGES

* **core:** a client of core.me finds more entries with serverOnly and asks the server about the actions they name. This concerns rules that compare a set or a list, rules that name a secret field, a wide integer or a path into another value, and, for a caller on an older API version, rules that name a field a later version changed. The action names of a rule over a selector carry no module or entity. The same holds for a rule that compares with a number that is NaN or infinite and for an allow whose entry would carry an empty field list. The entry of a rule over a module carries no read, so a client asks about a module's own query by its name.
* **core:** a rule over a read whose when reads the call's input selects and masks the rows of that read. A deny takes its rows out of the page and out of the total, and an allow shows the rows it admits. Look at the rules whose when reads the input and whose actions cover get, query, watch, changes, a custom query, read or every action. A client that names another input between two reads by a state token asks for a full read. A client of core.me finds serverOnly on a rule whose when reads the input through a default value or a rest parameter, or answers otherwise with an input, and asks the server about the actions the rule names.
* **core:** an app that fills core.principalResolvers with a resolver of its own declares on every entity whose rows are its principals the member principal with the resolver's id, or rows null on the resolver when its principals stand for no row. Without either the app does not compose (principalEntityMissing); a fill made with defineFill is looked at when it runs, so there the app starts and every request answers internal with a message that names both declarations. An entity left out goes unreported when another one names the resolver, and an erasure keeps what its principals recorded. An erasure purges by the ids of the owned rows of declared entities. A command that creates a row of a declared entity takes the id from ctx.newId or leaves it out, or runs as an operator; any other id ends the call with core.request_not_allowed.
* **core:** a call ends with core.internal when a rule it meets compares a decimal field of its own entity with a value that is no plain decimal, such as 1e3, a text with spaces around it, an empty text or a number. Give the rule a text of digits with an optional sign and one optional point, and convert a value that comes from a claim or from a setting before where or check returns it.
* **core:** eq, ne, in and nin on a personal decimal field answer by the decimal's value in the database. An allow whose value is 10 admits the rows that hold 10.00, and a deny with that value takes them out of a page and out of its total. Write the value of such a rule as you mean it, with any number of trailing zeros. A row takes its tag when it is written. Write a row again when a handler stored its decimal with fewer or more digits than the field's scale, or when the scale of the field was changed after the row was written. Until such a row is written again, a unique field does not see it either.

### Bug Fixes

* **core:** compare a decimal field of a rule with plain decimals ([a9f9029](https://github.com/JensPenneman/keelwerk/commit/a9f902907ce82e96980a5ff1b67fd3f02131c2bb))
* **core:** find a personal decimal by its value ([efaa179](https://github.com/JensPenneman/keelwerk/commit/efaa1799321c5501536b5cea648aa43074af05a4))
* **core:** mark more client rules as the server's to judge ([366faf2](https://github.com/JensPenneman/keelwerk/commit/366faf25b02d337f8830cdaf7044d94265538ae8))
* **core:** plan the rows of a read with the input of its call ([5132221](https://github.com/JensPenneman/keelwerk/commit/5132221ccf56be3a16d021bf0579bc9d3717e00f))
* **core:** purge the principals of a subject by the rows that declare them ([89996d4](https://github.com/JensPenneman/keelwerk/commit/89996d4593aee761475e3ed48f0f6fbd8eb9fe9f))


### Performance Improvements

* **core:** prepare the operands of a rule once per matcher ([c03c98c](https://github.com/JensPenneman/keelwerk/commit/c03c98c998527468c1f2653bf5713a043d3ef104))

## [0.9.0](https://github.com/JensPenneman/keelwerk/compare/v0.8.0...v0.9.0) (2026-12-24)


### ⚠ BREAKING CHANGES

* **core:** consumers of core.me receive serverOnly for a rule whose where compares a personal field with anything but isNull, where they received a condition with the value as written. Ask the server about the actions a serverOnly rule names. A caller of exportCaslRules answers personal from fieldKind for a personal field. A rule over a serial carries its number as a condition. A rule of config.get that names the id matches it in any letter case of the UUID.
* **core:** consumers of the ability export (core.me and exportCaslRules) receive serverOnly for a rule whose where uses eq, ne, in, nin, or contains on a set or a list, against an id, a reference, a decimal, an instant, a date, bytes or a wide integer, where they received a condition with the stored value. For a wide integer core.me gives its answer where it gave core.internal. Ask the server about the actions a serverOnly rule names.
* **core:** a rule over a personal text field answers by the normalised text where it answered by the text as written. With the normaliser email a rule that names an address matches it in any letter case, and with the default normaliser nfc two spellings of one text are equal. Declare the normaliser exact to compare the text as written.
* **core:** a rule over a decimal field answers by the decimal's value where it answered by its text: with a check of lte '200.00', 99.00 is stored and 1000.00 is refused. A rule over an instant ignores what is finer than a millisecond, and a rule over an id or a reference ignores the letter case of the UUID. RowMatcherOptions.entity takes the entity descriptor where it took the entity's reference, and RowMatcherOptions.evaluate is gone: pass the descriptor alone.
* **core:** consumers of the ability export (core.me and exportCaslRules) receive serverOnly for a deny whose check is every row over an action that can create a row unless its where is every row too, for an allow whose check is no row over any action but reads, for a rule whose when declares the input parameter, for a rule whose where, check or when reads ctx.flags, and for a rule whose where uses lt, lte, gt or gte against anything but a number. A deny with a check that is not every row stays serverOnly, and a deny whose check is every row over reads, updates, archives and restores carries its where. Ask the server about the actions a serverOnly rule names.
* **core:** an allow opens its reads by its where alone, so an allow whose check holds for no row of a caller opens that caller's reads, bounded by its where. A rule that is to close reads says so in its where.
* **testing:** an anonymous caller that follows the Location of a receipt is answered 401 core.unauthenticated, in place of the answer 404 core.not_found. A client that reads a receipt signs in first.
* **core:** consumers of the ability export receive serverOnly rules for every deny with a check and for every allow with a check over an action that can create a row; the server decides such a rule.
* **core:** a principal resolver or enricher that answers a kind other than anonymous, user, service, operator and system fails the call with core.internal.
* **core:** every allow names the principal kinds it admits or says public: true. The kinds include service and system where reactions, timers, jobs or calls made as the system reach the action; a missing kind shows when such a call runs, not when the app is defined. Remove public from denies and from rules that list kinds, and list only the five kinds.
* **core:** an allow with a where and a check over an action that creates rows admits a new row only when both match it, and a where that tests the caller closes the gate of a create for every other caller.
* **core:** a create's fields lie within the field lists of its rules. An allow with a field list over create admits only rows whose other fields keep their defaults, and a field deny over create or write refuses a create that sets its fields. In the shipped modules this binds accounts.profile.mark: a profile is created with deactivatedAt unset.
* **core:** the rules over a custom command of an entity bind every row of that entity the command writes. Over the shipped commands this binds members invitation.accept (the accepted invitation), invitation.invite (a stale pending invitation it expires), invitation.createOwner (the pending invitations it withdraws), and core flag.set and quota.set (the stored row they update): a rule with a row condition over these commands must admit those rows.
* **core:** defineApp refuses a rule over a selector or over an entity's actions whose when throws when it runs without an input (whenFailsWithoutInput). Read the input as optional, as in input?.values?.apiKey. A rule whose when reads the input applies where the target is selected and where the rows the call writes are judged as it does at the gate: a deny whose when holds for the input refuses each row its where and check match. Over a set, it reads each item's own input.
* **core:** ConsumerStore gains the required members leases and parkedStreams (14.3.2), and QueuePauses the required member listAll (9.5.2); a custom adapter implements them.

### Features

* **cli:** add the consumers list and unpark commands ([7c834f2](https://github.com/JensPenneman/keelwerk/commit/7c834f27e2b47b32c04e69b24ea92366ad2da7d2))
* **cli:** doctor checks dead letters, parked streams, consumer leases and paused queues ([7bc687c](https://github.com/JensPenneman/keelwerk/commit/7bc687c0423d3432f80350c558098d81f7de4186))
* **cli:** read the work of every placement for doctor ([1d4d68c](https://github.com/JensPenneman/keelwerk/commit/1d4d68cce02d006f0bf117b44b09133ad248c40e))
* **core:** add the consumer list query and the unpark stream command ([ebf42ef](https://github.com/JensPenneman/keelwerk/commit/ebf42ef3f019ddab8a161f0948c1d329cb3ffbfc))
* **core:** answer the consumer list query and the unpark stream command ([15bd8bb](https://github.com/JensPenneman/keelwerk/commit/15bd8bb0150a4f0cf3b2af40a00ed2b18a4c9e95))
* **core:** carry a rule's public flag into its entry and the report ([035eb55](https://github.com/JensPenneman/keelwerk/commit/035eb559b1bf1814de6a6fd046c49dec583d98b1))
* **core:** explain how a create's row and a custom command's rows are judged ([6c739a7](https://github.com/JensPenneman/keelwerk/commit/6c739a76200f9e6cc955640fd7851b21064cf1c6))
* **core:** list consumer leases, parked streams and every queue pause in the stores ([4485ceb](https://github.com/JensPenneman/keelwerk/commit/4485ceb394186112cd638be448f3007c032a1b00))
* **core:** refuse a rule that does not say whom it admits ([17cea68](https://github.com/JensPenneman/keelwerk/commit/17cea68007e155dc28fd2a0a104e5346e4ee1066))
* **core:** wire the consumer list query and the unpark stream command into the runtime ([368d6a4](https://github.com/JensPenneman/keelwerk/commit/368d6a43b125ce3dc8c31ef991d8e0c92caeb0f5))


### Bug Fixes

* **cli:** close an adapter whose connect settles after doctor's deadline ([dcd6fc2](https://github.com/JensPenneman/keelwerk/commit/dcd6fc2a2a0076a9f31e48eaa130b88003cb0d30))
* **cli:** contain a failing close of an adapter that connected after doctor's deadline ([c37fa3e](https://github.com/JensPenneman/keelwerk/commit/c37fa3e8590dfb56e519331985cb098cafbc98ba))
* **core:** compare a personal text of a rule by its normaliser ([584eaf7](https://github.com/JensPenneman/keelwerk/commit/584eaf771d87030f815cc27ab6fd7a8ee393eb9e))
* **core:** compare the fields a create sets with its field lists ([6e09a0a](https://github.com/JensPenneman/keelwerk/commit/6e09a0a481407cf254a495e5fc11c924a59bd474))
* **core:** compare the values of a rule by the kind of their field ([18fd799](https://github.com/JensPenneman/keelwerk/commit/18fd799c4d25d52321ba220c118b41a358bd1bd0))
* **core:** export a comparison only where a client's row reads the same ([ed753a8](https://github.com/JensPenneman/keelwerk/commit/ed753a83f9df9063152511d54fd4faf0184073bc))
* **core:** give a rule's when the call input in every check ([0ba6fa3](https://github.com/JensPenneman/keelwerk/commit/0ba6fa3357f82495cffbefd0eaca25bc07c7b49b))
* **core:** judge each written row by what happened to it ([4caf740](https://github.com/JensPenneman/keelwerk/commit/4caf74082fc30d41cd95162e3235c6603d78eb81))
* **core:** keep a rule's check out of the client export ([150ce5d](https://github.com/JensPenneman/keelwerk/commit/150ce5ddcc04880a0b87e7b84876aa9d2a12d1e1))
* **core:** keep the client export within what a rule admits ([3cf7747](https://github.com/JensPenneman/keelwerk/commit/3cf77476660f94e02bbf9d03a13bcca35bd9d92f))
* **core:** leave a comparison on a personal field to the server ([54788f1](https://github.com/JensPenneman/keelwerk/commit/54788f10f09568d5dbc26c17b89d3661f5288c76))
* **core:** refuse a principal whose kind is none of the five ([96ab9d9](https://github.com/JensPenneman/keelwerk/commit/96ab9d9f9d67fd093e0bc5df79c303ffb2837f07))
* **core:** test a create's new row by an allow's where and check ([74c4290](https://github.com/JensPenneman/keelwerk/commit/74c42902fb92af10d91e518c5034020d8b5b78cd))
* **events:** look up the scope of an unpark without recording it ([cb0f1e7](https://github.com/JensPenneman/keelwerk/commit/cb0f1e7d4965ede161ba58503ad57e4e40369519))
* **testing:** ask an anonymous caller at a receipt Location to sign in ([c04d216](https://github.com/JensPenneman/keelwerk/commit/c04d216086cba2ef6219e03e90b8dee5b25461ff))


### Documentation

* **core:** say what an allow needs to open the gate of each operation ([805e2ac](https://github.com/JensPenneman/keelwerk/commit/805e2ac0db377acca66ced7ac9ed61401895e6af))

## [0.8.0](https://github.com/JensPenneman/keelwerk/compare/v0.7.0...v0.8.0) (2026-12-24)


### ⚠ BREAKING CHANGES

* **core:** defineModuleBase refuses a base that declares configAccess and an own entity named config (configEntityTaken); a module whose base has configAccess and a config shape gains the tenant entity config, which needs a migration, and the actions <module>.config.get and <module>.config.set.

### Features

* **core:** add the config entity a module base gets when it has a configuration ([88625e8](https://github.com/JensPenneman/keelwerk/commit/88625e82d0ed92635934f1e31d8079903cd8989a))
* **core:** add the control store port that checks, seals and stores a tenant's configuration ([cc7d7c2](https://github.com/JensPenneman/keelwerk/commit/cc7d7c2f18a18b2fada43222411b2934ea5405d0))
* **core:** add the core.tenantConfig entity and the slot of a tenant's configuration ([0e7996f](https://github.com/JensPenneman/keelwerk/commit/0e7996f540c6f8312dca0d2d2a8edd309e1fe70a))
* **core:** add the kernel actions config.get and config.set of a module's configuration ([cc54874](https://github.com/JensPenneman/keelwerk/commit/cc548749e6a41363b4ef28238b0cced097492bf9))
* **core:** build the tenant configuration port in the runtime and regenerate the surfaces ([5957d2d](https://github.com/JensPenneman/keelwerk/commit/5957d2d0de53239592a8019c155ecb8b36594d9e))
* **core:** merge a tenant's configuration over the backend's when a tenant scope is read ([de11f5f](https://github.com/JensPenneman/keelwerk/commit/de11f5f1fa3d56f59950dbfb90ab4572d803f679))
* **core:** seal a tenant's configuration secret under the tenant's key ([5541c97](https://github.com/JensPenneman/keelwerk/commit/5541c9764ec679ffd543276c5cba03d8b6dcd0d6))
* **core:** store a tenant's configuration before the config.set notice is written ([c8d4e82](https://github.com/JensPenneman/keelwerk/commit/c8d4e82bcc35c61ea4c584f5052a9033efe9fd39))


### Bug Fixes

* **core:** decide config.get and config.set at the gate on rules that cover every row ([64a1191](https://github.com/JensPenneman/keelwerk/commit/64a119131e1aaa874e1dda633d602e345823bdf1))
* **core:** judge every config.set as a change of the tenant's notice row ([a6c5966](https://github.com/JensPenneman/keelwerk/commit/a6c59660f5aff8ebd73c90b4174528f5585eaa08))
* **core:** refuse the withheld marker as the value of a tenant's secret ([7a74ef8](https://github.com/JensPenneman/keelwerk/commit/7a74ef82e41dc6b80544caf9f7bd235b39d4bada))
* **core:** run a module's config.set at once, never as a job ([08e55ee](https://github.com/JensPenneman/keelwerk/commit/08e55eed17c4449c1f5ba369f7c3cf093271ef4a))
* **transport-graphql:** build an entity's object type only where a field returns its rows ([417d39b](https://github.com/JensPenneman/keelwerk/commit/417d39b00e34bfe4d3a4322308970f6c2bc86c6f))


### Performance Improvements

* **core:** index the rows of core.tenantConfig by their tenant ([cd080ba](https://github.com/JensPenneman/keelwerk/commit/cd080ba6d2ff7ce56d002c6752094f70e00308be))

## [0.7.0](https://github.com/JensPenneman/keelwerk/compare/v0.6.1...v0.7.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* **core:** JobStore gains the required member keptForPrincipals (14.7.5); a custom job store implements it.

### Bug Fixes

* **core:** destroy the secret keys of the jobs the erasure's purge keeps ([0e0c615](https://github.com/JensPenneman/keelwerk/commit/0e0c615b70b7db805ed4351b58ff9be79b12888c))
* **data:** release a FIFO key only after every purged job is gone in the memory job store ([57e8fd2](https://github.com/JensPenneman/keelwerk/commit/57e8fd21290cf7326df32d5b17a662420cdf006b))
* **deps:** bump hono from 4.13.26 to 4.13.28 ([a356fc8](https://github.com/JensPenneman/keelwerk/commit/a356fc8507a562d5e7bb071324ad8d558260e52d))

## [0.6.1](https://github.com/JensPenneman/keelwerk/compare/v0.6.0...v0.6.1) (2026-12-23)


### Features

* **cli:** add the jobs replay and jobs discard commands ([28c2d88](https://github.com/JensPenneman/keelwerk/commit/28c2d883ac2c672620f72ed46ec55b88bcf3a544))
* **core:** add the replay and discard commands for dead jobs ([dcfe4c3](https://github.com/JensPenneman/keelwerk/commit/dcfe4c344381205927cb92b05e2b0c8c694a1e01))
* **core:** answer the replay and discard commands in the runtime ([9ad1709](https://github.com/JensPenneman/keelwerk/commit/9ad17090cfe519a3760dc7a119035ab45f356d54))
* **core:** publish the next ledger generation when the file sink passes its size limit ([1b63644](https://github.com/JensPenneman/keelwerk/commit/1b636441c4e56aae2fbd18e819a5ffa5ce381b3a))
* **core:** read a ledger file together with its numbered generations ([7cee73f](https://github.com/JensPenneman/keelwerk/commit/7cee73f06fc9853443daf5afc655aff0ec0d2869))


### Bug Fixes

* **core:** end a job at once on the recorded failure of its own receipt ([122f0c7](https://github.com/JensPenneman/keelwerk/commit/122f0c74b5aab572fb36f71bcad81496eac07093))
* **core:** keep the receipt accepted when its job ends dead ([ff6704e](https://github.com/JensPenneman/keelwerk/commit/ff6704e12a636fff519b6ae5a2101ce957efc30b))
* **core:** refuse a broken ledger line that is not the torn end of a write ([ab240d6](https://github.com/JensPenneman/keelwerk/commit/ab240d6d8b97b6d1be23ac93111bffef396c91e1))
* **core:** verify the newest anchor of every anchored stream ([dfee507](https://github.com/JensPenneman/keelwerk/commit/dfee5070dcd50f92d871a8d68ed7136983793779))
* **data:** release no key when the purge of a dead FIFO job runs ([15990f7](https://github.com/JensPenneman/keelwerk/commit/15990f72324e0d6157ff1caac212652b2b430c8a))
* **transport-http:** refuse a HEAD on a counted stream before its slot ([1eedde2](https://github.com/JensPenneman/keelwerk/commit/1eedde2761591b8632efbde2ef1a5176bab93a84))

## [0.6.0](https://github.com/JensPenneman/keelwerk/compare/v0.5.1...v0.6.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* **core:** JobStore gains the required members replay, discard and bury (14.3.9); a custom job store implements them.

### Features

* **core:** add dead-letter members to the job store and the stored job spec helper ([92d5589](https://github.com/JensPenneman/keelwerk/commit/92d5589735ea06adf45f3ca720e14ca88cb55db6))
* **data:** add replay, discard and bury to the SQL job store ([8172174](https://github.com/JensPenneman/keelwerk/commit/81721749a33a346460c0b9f173a62901d1a761f7))
* **events:** bury reaction jobs at the depth bound as dead letters ([a930d3d](https://github.com/JensPenneman/keelwerk/commit/a930d3db3787ad22e03cc7e5b73c71479f5fa040))


### Bug Fixes

* **data:** check the id of a SQL replay and discard with isJobId ([83afd87](https://github.com/JensPenneman/keelwerk/commit/83afd87f2ce13bea92fbde210a41da806f664e09))
* **data:** map a failed statement of a SQL replay and discard ([ee97b41](https://github.com/JensPenneman/keelwerk/commit/ee97b414a176c0b32b756a8affe88a82b9d59963))
* **testing:** let the drive's own failures through and name the handler's code ([eb83239](https://github.com/JensPenneman/keelwerk/commit/eb8323994e1dead1e0e4801040f0b74a1dc62cf5))
* **testing:** name the refusal of the drive before the requests never made ([7a5c431](https://github.com/JensPenneman/keelwerk/commit/7a5c431de215d38e6d54652d4e88cad24ea58520))
* **testing:** report unmade requests when a driven handler fails and tighten the fixtures ([cfbfe77](https://github.com/JensPenneman/keelwerk/commit/cfbfe7717a8a60858c7a5fec9d8a2abe375c0db3))

## [0.5.1](https://github.com/JensPenneman/keelwerk/compare/v0.5.0...v0.5.1) (2026-12-22)


### Features

* **cli:** add jobs stats, lanes, list and explain ([83cd238](https://github.com/JensPenneman/keelwerk/commit/83cd238282dea96596d7ec374ecc826324ae3eac))
* **core:** add the operator-only job actions to the core module ([8173e7a](https://github.com/JensPenneman/keelwerk/commit/8173e7aaa97285f145136ee1fbf8b2947bd096f4))
* **core:** answer the job queries from the runtime ([4129db7](https://github.com/JensPenneman/keelwerk/commit/4129db734ec3c57307bd606f7280e430691097fe))


### Bug Fixes

* **core:** judge the revision of a job by the live work processes only ([f762ef2](https://github.com/JensPenneman/keelwerk/commit/f762ef2db1d990b1bc62ece540c507ac972f9555))
* **data:** give the memory job stats one mean run time per queue ([710e8fa](https://github.com/JensPenneman/keelwerk/commit/710e8fabfb5b8f30bf58aa5cb949d1cccf137f39))

## [0.5.0](https://github.com/JensPenneman/keelwerk/compare/v0.4.1...v0.5.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* **core:** KernelQueueOptions gains the required member backendScopes; a caller of createKernelQueue passes it.
* **core:** JobStore gains the required members inspect and lanes, stats takes an optional scopeIds, and WorkClassStats gains the required member dead (14.3.9, 21.4); a custom job store implements them.

### Features

* **core:** add the job explanation, reference and scope helpers ([30341f7](https://github.com/JensPenneman/keelwerk/commit/30341f76326bc830bb8eb4c4b75a7b665320bffb))
* **core:** add the job record, lane and reference contracts to storage ([8a86730](https://github.com/JensPenneman/keelwerk/commit/8a867303de403bb1be1fd6f227153e8b2d881656))
* **core:** explain and count jobs through the kernel queue ([2f39f06](https://github.com/JensPenneman/keelwerk/commit/2f39f06c1aadfca452b1c14be18125f75bea1f54))
* **data:** answer inspect, lanes and stats in the memory job store ([b2d1c9d](https://github.com/JensPenneman/keelwerk/commit/b2d1c9d863c3a8f44e97fb70f0756e4fdeab7ebb))
* **data:** answer inspect, lanes and stats in the SQL job store ([72312b2](https://github.com/JensPenneman/keelwerk/commit/72312b26747e644436e138e98a20dec30f19ec5d))


### Bug Fixes

* **cli:** fail the surface check on a missing base file and on a git error ([50ee8c1](https://github.com/JensPenneman/keelwerk/commit/50ee8c1af150d8357a51eb05852e04f9d4f53582))

## [0.4.1](https://github.com/JensPenneman/keelwerk/compare/v0.4.0...v0.4.1) (2026-12-22)


### Bug Fixes

* **cli:** let doctor open the control store when the probe adapter refuses to close ([146758c](https://github.com/JensPenneman/keelwerk/commit/146758c34a79908a60dabfa06eeea10f5fdc7fd5))
* **cli:** refuse what the text parsers and the dev key read used to swallow ([03723da](https://github.com/JensPenneman/keelwerk/commit/03723dabf331a13ca840ba793c105b0aca1883f3))
* **data:** key large integers as bigint digits, surface directory errors, settle timing tests ([4dc0ce1](https://github.com/JensPenneman/keelwerk/commit/4dc0ce1755fd67118dcb043ba7fd29a2d9faf2d7))
* **live:** stop a pokes stream that ended before its join from being set live ([47b98c7](https://github.com/JensPenneman/keelwerk/commit/47b98c7b7a3330673d40ec7560a9b1e983c92e3e))
* **module-auth:** stream revoked only for a session that carries revokedAt ([9fec921](https://github.com/JensPenneman/keelwerk/commit/9fec921186c69bb733b3ca0011d35ea62e58f30b))

## [0.4.0](https://github.com/JensPenneman/keelwerk/compare/v0.3.5...v0.4.0) (2026-12-10)


### ⚠ BREAKING CHANGES

* **core:** an app with an extension point that has fewer fillers than it needs (its min, or one for a single point without a default) now fails to boot instead of booting with the slot empty: fill the point, or declare min: 0 on it.
* **core:** a custom job store must honour the new optional pausedScopes member of the take request and leave the lanes of those scopes out of the take.

### Features

* **core:** queue pauses, pauseQueue and resumeQueue (WP-83) ([7020ed1](https://github.com/JensPenneman/keelwerk/commit/7020ed1d17d8e2344ad550bf21a58be68d57de2d))
* **core:** refuse empty slots, duplicate contract providers and reserved rule ids ([2668b85](https://github.com/JensPenneman/keelwerk/commit/2668b859d1abb5f6f5a29fdceb0d8aa462d8fd0e))


### Bug Fixes

* **core:** keep the newest attempt in the worker's held map (WP-296) ([d570162](https://github.com/JensPenneman/keelwerk/commit/d570162fe16e26feca086ee7586e5c8cd6ee6ec6))
* **transport-http:** make the host's span the parent of a request's spans ([4dc2307](https://github.com/JensPenneman/keelwerk/commit/4dc23070eb68560c636bbeb07f083901a95ad148))

## [0.3.5](https://github.com/JensPenneman/keelwerk/compare/v0.3.4...v0.3.5) (2026-12-09)


### Features

* **module-auth:** stateless passkey sign-in start and a guarded rpId ([5375688](https://github.com/JensPenneman/keelwerk/commit/537568895d54ac861457a2306c4c85a2a3cd7f30))

### Upgrade notes

* **Migration:** module-auth's migration 0005 only adds the nullable sealed column `challenge_key` on `auth.relyingParty`. Boot applies it; there is no contract step and no operator step: a relying party without a key gets one at its first passkey sign-in start.
* **Sign-in refusals:** `auth.signInWithPasskey` now answers `auth.ceremony_invalid` (it was `auth.passkey_refused`) for another ceremony's or another tenant's challenge (check `challenge`) and for unreadable or malformed client data (check `clientData`). A client that maps the old code for those cases to its own message sees the new one.
* **Relying party:** `auth.setRelyingParty` takes the new input `abandonPasskeys`. Moving the rpId under a live passkey is refused with `auth.relying_party_in_use` (409, nothing written) unless `abandonPasskeys` is true, which lets those passkeys stop working. Its surface class is now `dangerous`; a caller that gates on the surface class sees a new one.
* **Challenge key:** every `auth.setRelyingParty` call draws a new challenge key and ends every open passkey sign-in of the tenant, also when nothing else changes. Run it only when the relying party changes, not on each deploy.
* **Sign-ins across the upgrade:** passkey sign-ins started on 0.3.4 answer `auth.ceremony_invalid` after the upgrade, and while 0.3.4 and 0.3.5 serve side by side each refuses the other's open sign-ins for up to five minutes. The person starts the sign-in again; no session is opened wrongly and no data changes.

## [0.3.4](https://github.com/JensPenneman/keelwerk/compare/v0.3.3...v0.3.4) (2026-12-08)


### Features

* **module-auth:** add passkey links, rename and guarded revoke ([fba4b02](https://github.com/JensPenneman/keelwerk/commit/fba4b026794592924fb834e035b8b06931b8af51))

### Upgrade notes

* **Serializable invokes:** core now honours a command's declared `isolation`. An inline invoke of a command that declares serializable isolation now fails with core.internal, writes nothing and is not recorded, unless the command that opened the unit declares serializable; declare it there, or invoke with prefer async where the invoked command's execution is either. `isolation` is declarable in defineCommand since 0.1.0 and such a call committed up to 0.3.3, so a request repeated, or a job queued under 0.3.3, fails again until it gives up.
* **Credential revoke:** `auth.credential.revoke` can now answer `auth.last_credential` (the last way to sign in is never removed) and `auth.reauthentication_required` (revoking a passkey needs a recent sign-in); both write nothing.
* **Migration:** module-auth's migration 0004 (passkey links) only adds: the table of `auth.passkeyLink`, the nullable column `linkId` on `auth.ceremony` with its foreign key, and the nullable sealed column `name` on `auth.credential`. Boot applies it; there is no contract step.

## [0.3.3](https://github.com/JensPenneman/keelwerk/compare/v0.3.2...v0.3.3) (2026-12-08)


### Features

* **module-auth:** register passkeys ([4ee029a](https://github.com/JensPenneman/keelwerk/commit/4ee029a4e24a2011cbe724e1d3ff3d1ae39fd723))
* **module-auth:** sign in with a passkey ([36c70f2](https://github.com/JensPenneman/keelwerk/commit/36c70f25affa74050dc08bf26450b61fc5d74e03))


### Bug Fixes

* **core:** select authorization rules by the call's transport ([08eeeb9](https://github.com/JensPenneman/keelwerk/commit/08eeeb9c063c693241132d1779bd4e0edd5359db))

### Upgrade notes

* **Repair:** in 0.3.2 an app with a deny rule bound to one transport lost row-level access on the other transports (lists came back empty, single items answered not found); 0.3.3 repairs it. Nobody saw more than allowed; owners saw less.
* **State tokens:** the `check` of a state token now follows the transport of the call. The token's format is unchanged, but in an app with read rules bound to transports a token issued by 0.3.2 is stale once after the upgrade (an `ifInState` call or a resumed `after` fails once as stale), and a token from one transport is refused on another whenever their read rules differ. Both fail closed.
* **API:** the repair is a fix, but five exported types gained an optional `transport` member (nothing renamed or removed): `RedecideInput` (`@keelwerk/core/replay`), `RunCommandInput`, `RunGeneratedReadInput` and `RunReadInput` (`@keelwerk/core`), and `ExpectReproducesOptions` (`@keelwerk/testing`). `redecide` and `expectReproduces` now read the receipt's transport by default.

## [0.3.2](https://github.com/JensPenneman/keelwerk/compare/v0.3.1...v0.3.2) (2026-12-05)


### Features

* **module-api-keys:** publish the package with a maximum key lifetime ([b9a2544](https://github.com/JensPenneman/keelwerk/commit/b9a2544c016404f15cb077495105b11a9b711cf9))

## [0.3.1](https://github.com/JensPenneman/keelwerk/compare/v0.3.0...v0.3.1) (2026-12-04)


### Features

* **transport-http:** bound connections, time, headers and body bytes ([8e040cd](https://github.com/JensPenneman/keelwerk/commit/8e040cd6d6c1e9bf2711e5695ddbc8cab23b8998))

## [0.3.0](https://github.com/JensPenneman/keelwerk/compare/v0.2.0...v0.3.0) (2026-11-27)


### ⚠ BREAKING CHANGES

#### Before the new version serves

* Apply framework step 0004 with `keelwerk db apply` before the new version serves. The step adds the index kw_events_transient, the function kw_purge_transient with execute for the application role only, and the columns namespace_id, outcome and error to kw_retention_runs. Building the index takes a share lock on kw_events: every event append waits until the step commits, and the build reads the whole table; plan for minutes on tens of millions of rows. ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df))
* The same upgrade brings framework step 0005, which builds a new partial index inside the provision's transaction. The build asks for a share lock on the jobs table of a root: it waits for whatever holds a lock that conflicts with it, such as an open unit that has run a write on the table or a vacuum under way, and every writer that comes later, a take and an enqueue among them, waits behind it until the provision commits. It happens once per root; a small table and no open unit make it short. ([33cb41c](https://github.com/JensPenneman/keelwerk/commit/33cb41c83cffa8f48467c085a2556f044fbf2ef5))
* The same upgrade brings framework step 0006, which replaces the maintenance policy of the receipt table with one policy for select and one for delete. It waits for an exclusive lock on the receipt table, with no bound on the wait. Receipt rows are not touched. ([c7ce6ae](https://github.com/JensPenneman/keelwerk/commit/c7ce6aef49a072d3999e885e90ad6686c08a7c64))
* Where an application adds the retention worker, its first pass purges expired receipts and old job history, at most 100 batches of 1,000 rows per buffer and scope, so a large backlog takes several hourly passes. ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df))

#### Data adapters and stores of your own

Only for code that implements a store, an event store, a change feed or a data adapter itself.

* **JobStore.** Implement:
  * `readied()`: after the commit, the queues the unit made takeable; `undefined` when it cannot name them; `[]` when none; empty after a refused commit (after a `release`, readied answers undefined for a job in a group). ([ca7f669](https://github.com/JensPenneman/keelwerk/commit/ca7f6698aefe82348b2aa849274b0c4c0557a5c8), [503a528](https://github.com/JensPenneman/keelwerk/commit/503a5280048a6d9a58988082115d0e61e907145e), [8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8))
  * `release`: give each running attempt of the worker back to available, conditional on the worker and the attempt, without counting the attempt and without changing its lost-lease count; return the lane and group slots; keep it the head of its FIFO key; record the job's queue as readied; answer the attempts it gave back. ([503a528](https://github.com/JensPenneman/keelwerk/commit/503a5280048a6d9a58988082115d0e61e907145e))
  * `purgeTransient(before, limit, streamTypes)` and `purgeHistory(before, limit)` (on a custom event store or job store): answer the rows removed and whether a candidate is left; purgeTransient refuses a type outside transientPurgeTypes. ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df))
* **JobStore, changed rules.**
  * `take` must never wait behind an open unit. What it cannot lock at once stays as it is for a later take, and the take may answer no job and no skipped lane while such work is left. `skippedLanes` counts only the lanes whose takeable jobs it could not look at (a lane another taker holds, a group row another unit holds). It does not count a reclaim, a promotion or a release left behind a busy lock, nor a lane it looked at in which another unit holds the row of an available job. A promotion may leave the due jobs of a lane whose counter row another unit holds scheduled for a later promotion. A store that counts promoted jobs only when its unit commits may keep doing so. ([e4c3235](https://github.com/JensPenneman/keelwerk/commit/e4c323510c1202892cfa5dd490463452a85ffd73))
  * `take` must not make an action job whose run carries a command id a dead letter for lost leases, at any count: from its third lost lease it keeps the job takeable and hands it out with the new `StoredJob.leasesExhausted` set. Change your reclaim accordingly. ([503a528](https://github.com/JensPenneman/keelwerk/commit/503a5280048a6d9a58988082115d0e61e907145e))
  * An enqueue first calls `checkLaneMembers` (exported by core). It refuses a lane cap that is not a whole number from 0, or a weight that is not one from 1 (both up to 2147483647), with core.malformed_request. The enqueue then writes `StoredJobSpec.laneWeight` and reports the queue of a lane whose weight it changed. ([9c924ea](https://github.com/JensPenneman/keelwerk/commit/9c924eabfe442903b5b57625ffca9d992e40f5f4))
  * Honour `StoredJobSpec.queuedCap` at the commit tail. A unit that inserts a capped job into a queue that then holds more jobs waiting to run than its cap (scheduled for later, available now, or waiting behind a key) is refused with core.queue_full and retryAfter 1 and rolled back, whatever state the new job enters. An enqueue that inserts no job (a keep that finds its job, a coalesce into a job that is there) is never refused. Never store queuedCap on a job. ([8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8), [33cb41c](https://github.com/JensPenneman/keelwerk/commit/33cb41c83cffa8f48467c085a2556f044fbf2ef5))
  * `purgeForPrincipals` must leave every job of the erasure action alone, in every state (compare a job's action with `erasureAction`, exported by @keelwerk/core), and pass the purge cases of the adapter conformance. ([5cbdb68](https://github.com/JensPenneman/keelwerk/commit/5cbdb68a55a17782b7439451f3d522baf4387063))
* **ChangeFeedSource.** Implement `jobs(namespaces, signal)`, yielding `JobWake { namespace, queues? }`: a wake-up after each commit that made a job takeable, without queues in the first wake-up of each namespace and in any that cannot name them. The kernel's workers read jobs() instead of wake(). An adapter outside this repository fails to compile until its JobStore answers readied() and its feed has jobs(). A jobs() that yields nothing leaves the workers to their one-second poll, and so does a feed without jobs() in untyped code, after the workers log that their change feed failed. describeAdapterConformance checks both members. ([ca7f669](https://github.com/JensPenneman/keelwerk/commit/ca7f6698aefe82348b2aa849274b0c4c0557a5c8))
* **UsageStore** now has get, charge and giveBack, and no add. A caller of add calls charge instead, or giveBack to lower a counter of its own dimension. An adapter must:
  * charge core.eventBytes for every event and stream record a unit appends in a tenant or backend scope (measured with storedEventBytes and storedStreamRecordBytes of @keelwerk/core), and charge receipt change records like every other event;
  * sum the charges per dimension and refuse the unit with core.quota_exceeded when a dimension's net charge is above zero and leaves its counter above the smallest limit declared for it;
  * take charges back with a failed savepoint;
  * refuse a charge with a negative delta, refuse giveBack with an amount below 0 or a dimension of the framework (core.), and refuse both in a namespace unit (charge with an internal error);
  * in the unit that removes records, give the bytes that purgeTransient, StreamRecordStore.expire and StreamRecordStore.purgeKeys remove back to core.eventBytes at the commit tail, measured with storedEventBytes and storedStreamRecordBytes of the stored record. ([8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8), [3453792](https://github.com/JensPenneman/keelwerk/commit/3453792f318e9674b224e6fab7baa50890c9a874))
* **BucketStore.** Implement `forget(buckets)`, which deletes the named buckets of the unit's scope and answers how many rows it deleted ([1fbcfeb](https://github.com/JensPenneman/keelwerk/commit/1fbcfeb9ca9a6aeafdf68d34cfa3061beaa1d790)). An author who runs the conformance kit must also change the store and its subject: a bucket take and check credit no time to a row that is ahead of the taking clock (a row up to five seconds ahead keeps its time and a refusal adds those seconds to its retryAfter; a row further ahead is a clock jump), and the subject's clock must move back for a negative advance. ([9c924ea](https://github.com/JensPenneman/keelwerk/commit/9c924eabfe442903b5b57625ffca9d992e40f5f4))
* **Leases.** Offer the lease store (hold, renew, release, total, expire) on your units; without it every counted request is refused with core.unsupported. Code that implements ControlLeaseStore adds `total` and `expire`. A fake or wrapper of ControlStore must provide its new required member `leases`. ([da6eec9](https://github.com/JensPenneman/keelwerk/commit/da6eec9bb36a5cc0ee5abb5ea24de0937743aa15), [c995579](https://github.com/JensPenneman/keelwerk/commit/c995579a3e8234d176a5128304e7ddb1e4c941f3))
* **SubjectKeyStore.** Implement `liveValueKeys` and the new required member `valueKeyBinding` (the type was exported in published 0.2.0); `sealValue` takes an optional keyId. Without liveValueKeys and the keyId the kernel cannot seal or erase a request record. A key tombstone record can carry the new optional member `commandId`; a tombstone sink of your own receives it and must accept it. ([57d3dc7](https://github.com/JensPenneman/keelwerk/commit/57d3dc7f9d0e84a4ed75ce9fd69d79cff7d7dc5a), [3d6aa28](https://github.com/JensPenneman/keelwerk/commit/3d6aa2805dec9ec0faedcac539f253a18844b17b))
* **StreamRecordStore.** Implement `readLast(stream, key, limit)`, which answers the newest limit records of a key in ascending order, and pass the adapter conformance case for it. ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* **ReceiptStore.** `complete` must honour its third argument, the expiry, by keeping the later of the receipt's expiry and the one given. A store that ignores it keeps the old expiry, so retention can remove the receipt of a late job soon after it finished; the conformance suite checks it. `claim` must answer exists for an accepted receipt whatever its expiry. ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df), [503a528](https://github.com/JensPenneman/keelwerk/commit/503a5280048a6d9a58988082115d0e61e907145e))
* **EventStore outside this repository.** Decision records gain the members `prepare` and `request`. Store `request`; decode `prepare.reads[].at` from decimal text to a bigint, and `request.nonce` and `request.ciphertext` from base64url text to bytes, unless the request is a $kwe envelope. A store that holds such an event cannot go back to 0.2.0. 0.2.0's chain content leaves both members out (encodeDecisionRecord in chain-content.ts); for a record with prepare, 0.2.0 decodes the record and keeps the member as stored, but its verifyChain reports a hash mismatch at the first event that carries one. ([e8dda32](https://github.com/JensPenneman/keelwerk/commit/e8dda32e6398758aa4123adf775ea6ea9dbf40c4), [57d3dc7](https://github.com/JensPenneman/keelwerk/commit/57d3dc7f9d0e84a4ed75ce9fd69d79cff7d7dc5a))
* **Networked adapter.** Provide `endConnections` on the conformance target, and answer core.unavailable for a connection that ended under a unit. A target that was valid on v0.2.0 fails the kit without it. ([cb5fc40](https://github.com/JensPenneman/keelwerk/commit/cb5fc400c508a63b1a5c90a01804ce6bf68b0a5c))

#### Effects

* **`AppClient.waitForEffects`.** Match the results by id, not by position. It now resolves to `EffectStatus[]` (id, type, status, requestedAt, runAt, deadline, settledAt, error) in the order of the ids given, each id once, instead of `EffectOutcome<unknown>[]`. An id whose status has not arrived when the timeout comes is left out. Where you read `ok`, read `status === 'succeeded'`; where you read `!ok`, read status 'failed' or 'abandoned'. After a timeout a status may also be 'requested'. The value is gone, because the output of an effect is not readable through the API. error.message is gone, error.kind is new, and error.code stays. Code that implements or fakes AppClient must return EffectStatus[] from waitForEffects. ([fc99a5e](https://github.com/JensPenneman/keelwerk/commit/fc99a5e4187763570b2fcf35b8044fa99a553189))
* **`invoke` and `attempt` with the `waitEffects` option.** After an error that carries the command id, send the command again only under that command id, or wait for its effects with waitForEffects. A caller that may abort passes its own commandId: an abort is thrown as it is, also after the command committed. These calls used to refuse with core.live_unavailable before they sent anything. They now send the command and wait for the effects it listed; a surface without the live module is still refused before anything is sent. A wait that fails after the command committed (the subscribe endpoint is missing or unavailable) rejects with the same kind and code, but with retryable false. So does a wait that ends before every effect settled (timeoutMs reached or the watch closed), as unavailable client.effects_unsettled. A core.timeout of the watch is reported that way too, with the original as its cause, because core.timeout means rolled back and safe to send again. Such an error is never retryable and carries the command id and the effects; attempt returns it together with the commandId and the effects of the committed command. ([fc99a5e](https://github.com/JensPenneman/keelwerk/commit/fc99a5e4187763570b2fcf35b8044fa99a553189))
* **Executor effects.** Where a continuation or a status watch matched core.timeout, match core.effect_outcome_unknown. An executor effect whose last allowed attempt times out, once an executor of the effect was called, now settles abandoned with core.effect_outcome_unknown where it settled failed with core.timeout. ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* The attempts of a settled effect is the last attempt that started, so an attempt number that a begin unit spent without writing a start record is counted, whatever the reason (its lease was lost, or a store failed). ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* The input secrets of an effect no longer open once it settles. ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* An effect whose continuation names a command of the build, and cannot be enqueued for another reason than that the command is gone, is no longer settled without its continuation. It stays requested, its job ends failed, and its input secrets stay open. For an outside effect the job that ends failed is its deadline job, and the performer's later settle is refused. The exception: the erasure of its subject settles it without the continuation. ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* An errors map of an invoke effect that names core.conflict or core.version_mismatch no longer maps a unique conflict or a version conflict the invoked command did not ask for; these now repeat the caller's unit. ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* Code that switches exhaustively over effect kinds, or keys a record on them, must handle `eraseOwnSubject`: `AnyEffect` and `EffectDraft` of @keelwerk/core gain that kind. ([44cb636](https://github.com/JensPenneman/keelwerk/commit/44cb636e9b84c09f28d95772b1e6252a7426a18b))

#### Erasure

For your own stores see the data-adapter group above (purgeForPrincipals, BucketStore.forget, SubjectKeyStore, tombstone sink).

* A request for an effect whose data subject was erased, and that carries no personal member, is now refused as forbidden where it was accepted. ([3d6aa28](https://github.com/JensPenneman/keelwerk/commit/3d6aa2805dec9ec0faedcac539f253a18844b17b)) An effect that declares a dataSubject is reached through that subject whether or not it has a personal member. Effects of subjects that were erased under 0.2.0 stay requested with their secrets open. ([3d6aa28](https://github.com/JensPenneman/keelwerk/commit/3d6aa2805dec9ec0faedcac539f253a18844b17b))
* A reaction of your own that counts erased events counts two where 0.2.0 gave one: a stream can now hold two erased events of one erasure (first not owned, then owned), and an app's own reaction to that event runs for each. ([3d6aa28](https://github.com/JensPenneman/keelwerk/commit/3d6aa2805dec9ec0faedcac539f253a18844b17b))
* Code that handles the erasure step names one by one no longer type-checks without the new step `reach`. The erasure worker calls its afterStep and insideStep seams with it, between ledger and shred, and ErasureStep has that member. ([0b57a98](https://github.com/JensPenneman/keelwerk/commit/0b57a98b263fc98098425649e768e0b77aab43d8))

#### Modules: accounts, auth, members

* **module-accounts, deactivation.** Deactivate a profile through accounts.profile.deactivate only: the generic create, update and set no longer write deactivatedAt.
  * A profile that was marked through update on 0.2.0 is refused from now on (one that was archived as well, as soon as an operator restores it), but its sessions and keys are not revoked.
  * A deactivated profile can no longer be archived.
  * The credentials and the API keys of a deactivated profile are now revoked by jobs that the deactivation enqueues, not in its own unit, so no login or key write of the person can make the deactivation fail. Until a worker runs those jobs, their revokedAt reads unset: an application or a test that reads revokedAt right after accounts.profile.deactivate runs the jobs first. A login made before the jobs have run opens a session that never resolves.
  * The two commands that revoke a subject now run under the module's own principal, where they ran under the system principal with a reason.
  * From the deactivation's commit, a principal whose `subjectAs('accounts.profile')` names the profile is refused as unauthenticated: at a request (on a bearer token or a session cookie), at the revalidation of an open stream and in a job. A principal enricher that module-accounts now adds does this, also for a principal of an app's own resolver. The refusal is judged within the tenant that holds the profile, for a profile that is neither archived nor erased. A principal that names the profile in another tenant is not judged there. An app's own resolver that still answers for an erased subject is served. A profile deactivated and then archived on 0.2.0 is not judged while it is archived, until it is restored. ([83e9c13](https://github.com/JensPenneman/keelwerk/commit/83e9c131bb3602b341e70ef5bfc08d5afb126694))
* **module-accounts, directory.** If `policies.disable` lists `accounts.profile.directory`, drop that name: the rule is gone, and such an app no longer composes (unknownDisabledRule). A principal that holds the role directory no longer reads or searches profiles. An app that wants a directory adds its own rule through the policies.add of defineApp, with the subject accounts.profile, the actions read and search, fields [] so that no e-mail address shows, and a condition it trusts, for example a membership of its own module's kind. An app that grants by a role reads ctx.principal.roles in its own rule, and then trusts every fill it composes, because any module's enricher or resolver can add any role. ([3e498e5](https://github.com/JensPenneman/keelwerk/commit/3e498e5dcc590add8c5176e19a32a04e291afa0a))
* **module-auth, internal commands.** Remove any app rule that grants a service principal auth.deliverPasswordReset, auth.revokeSessions or auth.revokeSubject; such a rule no longer reaches them. Then regenerate the committed artefacts: the three commands are declared `internal: true` and leave the API surface (their REST routes, OpenAPI operations and `keelwerk call` commands are gone), so the surface hash changes.
  * A REST route to them answers not found. A call through the invoke and batch endpoints, the in-process link or the operator's local socket answers core.not_implemented, as for an unknown action, before the input is validated (a malformed input answered core.validation). The typed client refuses before it sends. Jobs and effects of any module run them as before, under the gate.
  * `keelwerk surface diff` against a surface that lists them reports each as removed and breaking in the version that lists it. An app passes by declaring a newer API version (`keelwerk surface version new`) and no longer declaring the version that listed them. An app that declares several API versions retires every version whose committed surface lists them, not one, and a request that names a retired version answers core.api_version_retired.
  * An action whose `auth` is neither 'policy' nor { public: true } (possible only by a cast or in plain JavaScript) was read as public; such an app no longer composes (`unknownAuth`). ([56622c0](https://github.com/JensPenneman/keelwerk/commit/56622c03038a8ae61c8353ad361e32e1c82d210d))
* **module-auth, erasure.** The erasure of a person deletes the auth failure counters that name the person's subject or one of the person's addresses. They stayed until now, so an address that the failed attempts of the erased person had locked is open again for attempts once the person is erased, unless a living person holds the address. ([a1efc21](https://github.com/JensPenneman/keelwerk/commit/a1efc21342c0fc126eab801d7cec9b0328b3f4dc))

#### Transports and sockets

* **Mounted routes of your own transport.** A route that answers a streamed body declares `streams` on its RouteSpec, or answers another content-type. When the route did not count the request, the HTTP host now refuses an answer whose media type (case-insensitive, parameters ignored) is text/event-stream, multipart/mixed, multipart/x-mixed-replace, application/jsonl, application/x-ndjson or application/json-seq, or that has a transfer-encoding header naming chunked: it cancels the body and answers 500 core.internal. 0.2.0 refused only a text/event-stream body to a request that did not ask for one. The shape decides, not the length, so a short body of these types is refused too.
  * A route that relays a fetch() response, which carries transfer-encoding: chunked whenever the upstream sent it chunked, answers a new Response whose headers leave out transfer-encoding, or declares `streams` when it relays a stream.
  * A request a route counts as a stream, by its predicate or by the default, is no longer compressed.
  * Nothing else changes for routes whose answers carry none of these markers, for server-sent-events routes whose requests ask for text/event-stream, and for the routes of transport-rest and transport-graphql. Coming from 0.1.0, which had no stream gate on mounted routes, the 0.2.0 note on event streams applies as well. ([fbb94f0](https://github.com/JensPenneman/keelwerk/commit/fbb94f0fbc445a561aa17e4a4768e661c39f632d))
* **A TransportHost of your own** (other than @keelwerk/transport-http) must apply the RouteSpec that `TransportHost.route` now takes, which adds the optional `streams` predicate. An accepted request meets the stream origin check, holds a stream slot until its body ends and is not compressed. Without a predicate, a request counts as a stream only when its Accept asks for text/event-stream. ([fbb94f0](https://github.com/JensPenneman/keelwerk/commit/fbb94f0fbc445a561aa17e4a4768e661c39f632d))
* **Event streams end with their session.** A stream that relied on running without end is cut. An event stream that a route of your own transport answers to a request for an event stream now ends at live.maxDurationMs, at its session's expiry and when the session check fails. A check runs every liveSocket.revalidateMs: a renewal that holds other credentials ends the stream core.unauthenticated, and a check that does not answer within one interval ends it core.unavailable. The signal a route is given now also aborts when the host ends the stream. At the host's stop only an event stream (content-type text/event-stream) ends at once; any other counted body drains until the deadline and is cut one revalidation interval after its session ended. On /_keelwerk/v1/subscribe, a failed check, an expiry, other credentials and an unanswered check send one error event with the cause, and a retired version sends end version_retired. ([7858b86](https://github.com/JensPenneman/keelwerk/commit/7858b86e369483d44ca7054c3ffaea4e3558d0f3))
* **Sockets follow their session.**
  * A socket whose session reopens under other credentials (a logged-out cookie is the example) no longer lives on as an anonymous socket: it closes 4401.
  * A session store that fails during a subscribe now closes the socket.
  * A subscribe now waits for the session check before anything of it is served, so a store that does not answer holds new subscribes. ([7ab73d5](https://github.com/JensPenneman/keelwerk/commit/7ab73d5bf5d0e665c922a929c2a104fb60632572))
  * On keelwerk.live.v1, an anonymous socket that the tenant's anonymous bound refuses is accepted at the upgrade, and ends at its first message with an error message and a close with the reason core.quota_exceeded, not with 429 at the upgrade. ([7858b86](https://github.com/JensPenneman/keelwerk/commit/7858b86e369483d44ca7054c3ffaea4e3558d0f3))
  * Until its first message, a socket counts against its client address and a count of such sockets in the process, not against its tenant. When that count is full, the oldest socket that has not sent its first message is ended and the new socket is admitted: on keelwerk.live.v1 with an error frame with core.quota_exceeded and the close of a refused socket, on a transport's socket with the close 1013 and no frame. An address over its own bound is still refused at the upgrade. ([7858b86](https://github.com/JensPenneman/keelwerk/commit/7858b86e369483d44ca7054c3ffaea4e3558d0f3), [2bc6587](https://github.com/JensPenneman/keelwerk/commit/2bc658721081a4dbcd738d472f67f6c791f60c72))
* **API version pin.** The keelwerk-version query parameter now pins a request of every method, and a request that names two different versions is refused with core.validation. In v0.2.0, a request other than GET that carried the parameter was served at the version it would have had without it; it is now served at the version it names. Also in v0.2.0, a GET whose header and parameter differed was served at the header's version, a GET whose parameter was given twice at its first value, and a WebSocket hello that named another version than its upgrade at the hello's. ([0be6c08](https://github.com/JensPenneman/keelwerk/commit/0be6c08251ab5789f030c6a7ca4cf79031524a15))
* **Paths below /t/.** An application that serves its own routes below /t/ must move them elsewhere to keep their earlier failure responses. Before a session opens, the HTTP host reads a path that starts with /t/<segment> as tenant-prefixed, also in a deployment without byPath. A failure under a REST mount there names /t/<segment> in its problem type, a path below /t/<segment>/_keelwerk answers the wire envelope and refuses a ticket in its query, and the security headers follow the path below the prefix. ([2daa4b0](https://github.com/JensPenneman/keelwerk/commit/2daa4b08a4d14a7a61692b32df2f5588ff6d733d))
* **A TransportCodec of your own** must put caller.pathPrefix before every request path it builds. startTransportRuntime now deploys byPath() after the host name and header resolvers, and describeTransportConformance runs the tenant path cases it skipped before, so those cases fail otherwise. ([2daa4b0](https://github.com/JensPenneman/keelwerk/commit/2daa4b08a4d14a7a61692b32df2f5588ff6d733d))
* **SocketSession**, which a host hands to a transport's WebSocketHandler, has two new required members, invocation() and maxMessageBytes. A host other than @keelwerk/transport-http, and a test fake of SocketSession, must implement both, since the tRPC transport takes a call slot for every query over its socket and bounds what a socket holds before tRPC reads it by the host's message bound. ([ec362d8](https://github.com/JensPenneman/keelwerk/commit/ec362d833a8fb3e7eee5656f1dae8baf0b3bad1e))
* **TRACE.** A mounted handler no longer receives TRACE. The host refuses every TRACE request itself, with 405 core.unsupported where no earlier refusal applies. ([90115b5](https://github.com/JensPenneman/keelwerk/commit/90115b57c675ebce64d46da3aaccc5114c746870))

#### Kernel and composition

* **Default limits.** Every runtime now enforces default limits. Raise them per backend in `config.core.quotas`, or per tenant with `core.quota.set`.
  * Request rates per tenant: 1200 a minute for one principal; 3000 commands, 6000 queries and 600 subscriptions a minute; 6000 requests a minute in all. ([9c924ea](https://github.com/JensPenneman/keelwerk/commit/9c924eabfe442903b5b57625ffca9d992e40f5f4))
  * Work in flight: a tenant's invocations in flight are limited to core.concurrentInvocations (default 100), and its subscriptions and connections across all processes to core.liveSubscriptions and core.liveConnections (default 1,000 each). One more is refused with rate_limited core.concurrency_limited. ([c995579](https://github.com/JensPenneman/keelwerk/commit/c995579a3e8234d176a5128304e7ddb1e4c941f3))
  * Usage: core.rows 10,000,000 and core.eventBytes 10 GiB; commands and enqueues past them are refused. ([8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8))
* **Queues: lane caps and queued caps.** To set a limit, give `queue:<q>.queued` or `queue:<q>.running` per backend in `config.core.quotas`, or per tenant with `core.quota.set`. A running of 4 keeps the lane cap of 0.2.0.
  * On 0.2.0 every lane of a tenant or a backend had running cap 4 and weight 1, and `queues.<q>.running` set only the group of the namespace. Now a lane takes its running cap from `queue:<q>.running` and its weight from `queue:<q>.weight`, by default the deployment's `queues.<q>.running` (else 4) and 1. So a deployment that sets `queues.<q>.running` gives each lane of that queue in a tenant's or a backend's scope that cap as well.
  * On 0.2.0 no enqueue was refused for the jobs that wait in its queue. Now every queue of a tenant or a backend has a queued cap, `queue:<q>.queued`, by default the deployment's `queues.<q>.queued` (else 10,000), which 0.2.0 only read in `keelwerk doctor`. The cap counts the jobs of the queue in the scope that wait to run: scheduled for later, available now, or waiting behind a key; a running or a dead job is not counted.
  * An enqueue that would leave more jobs of its scope waiting in its queue is refused with `core.queue_full`. This applies to what a request, a decision or a resolver's command job asks for anew: an accepted command, an `enqueue` effect, a deferred `invoke`, a decision's timer, and the job of an effect with its guard job and its deadline timer. It never applies to what the framework accepted already, a schedule's tick, a tenant's hook, a resolver's timer or a reaction job, which are counted and can stand above the cap. A job of the core module and a job in the deployment scope are never refused. Nor are a promotion, a key's next job, a retry, a release and a reclaim. ([59138f3](https://github.com/JensPenneman/keelwerk/commit/59138f31c9373d792fa9ee63e71df01b68821c31), [8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8), [33cb41c](https://github.com/JensPenneman/keelwerk/commit/33cb41c83cffa8f48467c085a2556f044fbf2ef5))
* **Principal resolvers.**
  * Rename each resolver id to start with the id of the module that fills it, followed by a dot. On v0.2.0 any id was taken. Now defineApp refuses an app with another id, and an id that only a factory builds fails the request with core.internal.
  * To keep what was stored under an old id, rewrite the stored id from the old to the new before the first start on the new version. Jobs, tickets, receipts and effect rows store the resolver's id, so after a rename a job that names the old id fails unauthenticated and is given up, a ticket that names it answers as not valid, and a command accepted before no longer matches its submitter, so its receipt and its effects are not found for the caller.
  * Drop subjectAs and idAs from a resolver's answer; the kernel builds them from the subject and its subjectRef and from the id and its idRef. Answer subjectRef as before, and answer idRef beside the id of a service.
  * Build a new value instead of writing into a principal. A principal is frozen, so code that wrote into one on v0.2.0 (a rule's callback, an enricher, or a resolver's factory) fails with a TypeError.
  * An answer of a resolver or of an enricher that carries anything but plain data (an instance of a class, a function, or a Temporal value other than the expiry), or that has a field saying who the caller is of the wrong type, is refused with core.internal.
  * The principal's via is now the id of the resolver that answered, whatever the answer says. ([3596952](https://github.com/JensPenneman/keelwerk/commit/3596952bf112b82ebfd8588cabca85f7730ea1c7))
* **Membership kinds.** A membership must have a kind that starts with the id of the module that returns it, followed by a dot; on v0.2.0 any kind was taken. Rename each such kind to start with the module's id, or have the module that owns the kind return it from its enricher. A membership that a principal enricher returns with another module's kind is now refused with core.internal ([44cb636](https://github.com/JensPenneman/keelwerk/commit/44cb636e9b84c09f28d95772b1e6252a7426a18b)). So is one that a principal resolver returns with any other kind, from its answer on a request or when a stored reference is resolved again, so the request or the job fails. ([312f91b](https://github.com/JensPenneman/keelwerk/commit/312f91bef904faea7a9faadcd0777a4f2fd87f51))
* **Expiry.** A principal resolver must report the expiry it enforces, or none. A resolver whose resolve or fromRef answers an expiresAt at or before now (for example one that accepts a credential within a leeway past its expiry and reports the raw expiry), and an invoker's operatorTokens that answers such an operator, now have their callers refused with core.unauthenticated (core.ticket_invalid through a ticket) on requests, streams, revalidations and jobs; such a job is not retried. They were served before. The resolvers of keelwerk already refuse such credentials, so their callers see no change. ([50f4cd5](https://github.com/JensPenneman/keelwerk/commit/50f4cd52d5b9e89b81d2a3e424d37697bd1842d4))
* **Credential entities.** A resolver's credential entity must declare `history: 'state'`. spendCredential answers core.internal for a redemption whose entity keeps its history in the chain, which is the default. ([57d3dc7](https://github.com/JensPenneman/keelwerk/commit/57d3dc7f9d0e84a4ed75ce9fd69d79cff7d7dc5a))
* **Repeated credential commands.** A caller who lost the answer sends the command again with a new command id. A caller without a principal reference who repeats a finished command of an action that declares a credential member now gets core.idempotency_mismatch instead of the recorded outcome; the typed client returns this error rather than retrying it. A job under a chosen command id that meets such a receipt, written directly by a caller, ends failed with the same code. No stored format changes. ([254b12d](https://github.com/JensPenneman/keelwerk/commit/254b12d19317ae2eafaa37d43ac654303872e145))
* **Kill switches.** Declare each kill switch boolean and at level deployment, backend or tenant, or give it another purpose. Compared with 0.2.0, a kill switch declared at the level of the principal, or with a kind other than boolean, no longer composes (killSwitchInvalid). A split on a kill switch is refused when a row is written. A split already stored on a kill switch reads closed after the upgrade, until the row is rewritten without the split; the log line of the row gives the reason in its reason field, that a kill switch serves no split. ([15b578b](https://github.com/JensPenneman/keelwerk/commit/15b578bd6dc7bd89e2143c3b5b1cee0f1c65f6c7)) An action behind a kill switch whose stored row cannot be read as declared is now refused with core.feature_suspended instead of running. ([4e4112c](https://github.com/JensPenneman/keelwerk/commit/4e4112c572badd3d2a828d5f5e2313163c106c35))
* **Start-up waits instead of failing or serving.**
  * Pass startRuntime a signal that aborts at your own limit if you relied on it rejecting at once while the database is unreachable; without one, the start waits until the database answers. ([cb5fc40](https://github.com/JensPenneman/keelwerk/commit/cb5fc400c508a63b1a5c90a01804ce6bf68b0a5c))
  * A start whose flag store is away now waits for it instead of serving, and a first read of the flag rows that fails with an error other than core.unavailable now ends the start. ([4e4112c](https://github.com/JensPenneman/keelwerk/commit/4e4112c572badd3d2a828d5f5e2313163c106c35))
  * A caller of the PostgreSQL adapter's connect that matched the driver's error of a refused connection (its code, for example ECONNREFUSED) now gets core.unavailable, with the driver's error as its cause. ([cb5fc40](https://github.com/JensPenneman/keelwerk/commit/cb5fc400c508a63b1a5c90a01804ce6bf68b0a5c))
* **Marks the kernel cannot protect no longer compose.** For each refused mark, the composition error says at which positions the kernel protects it. These no longer compose:
  * personalNotSealed: a personal mark inside a json member at an entity field, a domain event, an event of a process, a stream record, or a command or effect input or output; a personal mark on the element of a list or set at an entity field; a personal mark inside a member that is marked personal as a whole; a personal member in the extra input of a continuation; and any personal member in a module configuration.
  * credentialNotSealed: a secret in the extra input of a continuation; a secret or verifier in a domain event, or a list or set of secrets at an entity field or in a module configuration.
  * credentialInJson: a secret or verifier inside a json member of a domain event, an event of a process or a stream record.
  * A personal member inside a json member was found stored in clear in the row, the domain event, the event of a process, the stream record and the job row of an asynchronous command. An event stored with a list of personal elements in clear is read as stored, and the erasure of its subject does not reach it. ([68bbbb1](https://github.com/JensPenneman/keelwerk/commit/68bbbb157a7745aad648281ceeb0a22a2baa1586))
* **Quota declarations.** An application author whose app is refused must correct the quota's default. Composition refuses a declared quota whose default does not parse for its kind (quotaDefaultInvalid): a count that is not a whole number at or above zero; a byte size that is neither such a number nor <decimal><B|KiB|MiB|GiB|TiB>; or a rate that is not <count>/<duration> with a count of at least 1 and a period of at least one whole millisecond. ([182fa35](https://github.com/JensPenneman/keelwerk/commit/182fa3532ae6421bc20c22b5b1483b7c41a14f1f))
* **`on: 'all'` reactions.** Code that builds an event for react, for example from asyncReactionEventOf, adds the required members action, request and subject. The event of an on: 'all' reaction (ReactionEventOf<..., 'all', ...>, the parameter of react) is ObservedEvent of @keelwerk/core. ([defc5b3](https://github.com/JensPenneman/keelwerk/commit/defc5b3daabf85e36f981f3265d0d4c2c8ff7ccb))
* **RuntimeServiceContext.** Code that builds a runtime service context by hand, an app's own tests for example, adds three required members: `timers`, `archivedDirectory` (a ScopeLookup that also finds archived backends and tenants) and `compute`. ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df), [3545280](https://github.com/JensPenneman/keelwerk/commit/35452807618231bf84de134ee63ea2929c1dff4b), [0b57a98](https://github.com/JensPenneman/keelwerk/commit/0b57a98b263fc98098425649e768e0b77aab43d8))

#### CLI, lint preset and test kit

* **CLI exit codes.** A script that tests for 10 on a 401, 403 or 404 must test for 4, 5 or 6. The exit codes change for every command that talks to a deployment over HTTP or a Unix socket, when the deployment answers without an error code, as a gate, a proxy or a server that is starting does. The code now follows the status: 401 is 4, 403 is 5, 404 is 6, 429 is 8, 408 and every 5xx are 10, and any other status is 1, with the CLI's own code cli.bad_response. In v0.2.0, a command that reads the surface or the capabilities exited with 10 on every answer with a JSON body and no error code. Every command that sends an action, call among them, did not look at such a body: it ended with exit 1, a TypeError and a stack trace on standard error. A body that was not JSON was 1 below 500 and 10 from 500 for every command. ([fc99a5e](https://github.com/JensPenneman/keelwerk/commit/fc99a5e4187763570b2fcf35b8044fa99a553189))
* **keelwerk doctor.** A script that reads doctor's output needs to know four things:
  * There is a new severity, not-checked, for a check that did not run, with a fourth count for it at the end of the text summary. A placement that cannot be opened carries it where v0.2.0 printed a warning and a note; so does a placement on pglite, where v0.2.0 opened it, and a missing deployment file, where it printed a note. A script that acted on one of those looks for not-checked. One that must know that doctor ran every check it has treats not-checked as a failure, or passes --strict to get exit code 1 for it. ([f5ac29d](https://github.com/JensPenneman/keelwerk/commit/f5ac29d828939d556bb916afeee1c589c82fea27))
  * Doctor now connects to the control store of the deployment file (with the owner's url for the recorded deployment id, and the application's for its reads, both read-only) and reads its rows, where v0.2.0 passed no reader and never read them. It now prints a warning for a tenant hook that failed, for a process that is not ready or has stopped beating, and for a deployment with no running process. It prints a note for each namespace with an epoch bump and each tenant held for an erasure. v0.2.0 printed none of these. ([ab0adf9](https://github.com/JensPenneman/keelwerk/commit/ab0adf94c10d091d69f58857f7be6126e76b948e))
  * Doctor can exit 1 where v0.2.0 exited 0: a control store that does not answer within doctor's bound is an error ([ab0adf9](https://github.com/JensPenneman/keelwerk/commit/ab0adf94c10d091d69f58857f7be6126e76b948e)), and so is a module whose raw-SQL dialect a placement that hosts its app lacks ([f5ac29d](https://github.com/JensPenneman/keelwerk/commit/f5ac29d828939d556bb916afeee1c589c82fea27)).
  * The warning on the age of the newest anchor is gone, because it was false for a scope at rest. ([f5ac29d](https://github.com/JensPenneman/keelwerk/commit/f5ac29d828939d556bb916afeee1c589c82fea27))
* **Biome preset.** To keep a file over the limit, add an ignore comment for the rule lint/style/noExcessiveLinesPerFile, with a reason. Under the preset of 0.2.0 a file over the limit was a warning; it is now an error, and Biome's ci, check and lint commands end with a non-zero code on such a file. The limit is more than 300 lines of code, counted as that rule counts them. The preset exempts generated migrations (migrations/*/{0,1,2,3,4,5,6,7,8,9}*-*.ts), src/module.generated.ts and src/keelwerk.generated.ts, and the entry files it already exempted (src/index.ts and src/*/index.ts). The exemption for migrations moved from the root biome.json into the preset. ([64c2328](https://github.com/JensPenneman/keelwerk/commit/64c23285fd4fab7e5ec9b0297d6c06f46953a063))
* **startPostgres.** End every pool and client in afterAll, and stop runtimes before the container is stopped.
  * In @keelwerk/testing/postgres, the stop() of startPostgres fails when a listing started two seconds after the stop began still shows a connection, so a test file whose connections go later than that now fails.
  * Unless it was started with checkDeadlocks: false, its stop also fails when the container's deadlock counter moved by other than the file declared with declareDeadlocks(count), and when a file that declared deadlocks started more than one checked container. A test that provokes deadlocks on purpose must declare them. A file that declares deadlocks and starts more than one container must start all but one with checkDeadlocks: false, or be split. A caller whose files another guard already checks passes checkDeadlocks: false.
  * startTestRuntime of @keelwerk/testing with an external PostgreSQL turns idle removal off for its control and placement pools, so a runtime that a test never stops keeps its connections open. ([94abb1f](https://github.com/JensPenneman/keelwerk/commit/94abb1fa3090bf4eade3720934bdfd0d2db05c4a), [bc45ab3](https://github.com/JensPenneman/keelwerk/commit/bc45ab30858ce426584f68b3424f1a78f9350e16), [e4c3235](https://github.com/JensPenneman/keelwerk/commit/e4c323510c1202892cfa5dd490463452a85ffd73))
  * New in this release (not a break): guardClientConnections, keepIdleClients and waitForEmptyListing. guardClientConnections fails like the stop above, and also fails a PostgreSQL test file whose run moves the cluster's deadlock counter by other than its cases declare. A case that provokes deadlocks on purpose calls declareDeadlocks(count); any other deadlock in the file is a defect to remove. ([bc45ab3](https://github.com/JensPenneman/keelwerk/commit/bc45ab30858ce426584f68b3424f1a78f9350e16), [e4c3235](https://github.com/JensPenneman/keelwerk/commit/e4c323510c1202892cfa5dd490463452a85ffd73))
* **Test drains on memory and PGlite.** In test code, probe.wake() and the drains no longer sweep queues that came to rest at the clock's reading. A job that no wake-up named, such as one freed by provisioning a namespace's job groups, runs only once the test moves the clock. A store double that holds a take back must answer it with no jobs and skippedLanes above 0, not with skippedLanes 0, or the test must move the clock; such a test keeps real timers, since the fetcher retakes after a pause on setTimeout. ([8b0f033](https://github.com/JensPenneman/keelwerk/commit/8b0f033e9c85b327d41e2b5b8748895ac883d02c))
* **TransportBounds.** A transport runtime or target built by hand must set the two new required fields of TransportBounds of @keelwerk/testing, heartbeatMs and revalidateMs. ([ec362d8](https://github.com/JensPenneman/keelwerk/commit/ec362d833a8fb3e7eee5656f1dae8baf0b3bad1e))

#### Known limits of 0.2.0 that this release fixes

* A connection that the PostgreSQL server ends while a unit or a schema operation holds it no longer crashes the process. Each client logs a single warning, a unit of work that loses its connection fails with core.unavailable, and a schema operation still rejects with the driver's error. ([94abb1f](https://github.com/JensPenneman/keelwerk/commit/94abb1fa3090bf4eade3720934bdfd0d2db05c4a))
* A caller without an identity who repeats a finished command of an action that declares a credential member is no longer answered from the recorded outcome (see Repeated credential commands above). ([254b12d](https://github.com/JensPenneman/keelwerk/commit/254b12d19317ae2eafaa37d43ac654303872e145))

### Features

* **biome-config:** fail the check on a file over the line limit ([64c2328](https://github.com/JensPenneman/keelwerk/commit/64c23285fd4fab7e5ec9b0297d6c06f46953a063))
* **client:** stream live subscriptions and wait for effects ([fc99a5e](https://github.com/JensPenneman/keelwerk/commit/fc99a5e4187763570b2fcf35b8044fa99a553189))
* **cli:** read the recorded deployment in doctor ([ab0adf9](https://github.com/JensPenneman/keelwerk/commit/ab0adf94c10d091d69f58857f7be6126e76b948e))
* **cli:** say which deployment checks doctor could not run ([f5ac29d](https://github.com/JensPenneman/keelwerk/commit/f5ac29d828939d556bb916afeee1c589c82fea27))
* **cli:** warn in doctor for an erasure that has not finished for an hour ([ac33188](https://github.com/JensPenneman/keelwerk/commit/ac331884077d238626f6421a4b160d2942dc710f))
* **core:** add control leases and broadcast notifications ([da6eec9](https://github.com/JensPenneman/keelwerk/commit/da6eec9bb36a5cc0ee5abb5ea24de0937743aa15))
* **core:** add the quota model and core.quota.set ([182fa35](https://github.com/JensPenneman/keelwerk/commit/182fa3532ae6421bc20c22b5b1483b7c41a14f1f))
* **core:** admit commands with prepare and give stored bytes back ([3453792](https://github.com/JensPenneman/keelwerk/commit/3453792f318e9674b224e6fab7baa50890c9a874))
* **core:** count a tenant's concurrent work across processes ([c995579](https://github.com/JensPenneman/keelwerk/commit/c995579a3e8234d176a5128304e7ddb1e4c941f3))
* **core:** enforce usage quotas in the commit tail ([8463f3a](https://github.com/JensPenneman/keelwerk/commit/8463f3a573cbc8cb57e3a629f62dc9b22af7d0a8))
* **core:** erase the pending invitations of an erased person ([0b57a98](https://github.com/JensPenneman/keelwerk/commit/0b57a98b263fc98098425649e768e0b77aab43d8))
* **core:** limit request rates by tenant, principal and action class ([9c924ea](https://github.com/JensPenneman/keelwerk/commit/9c924eabfe442903b5b57625ffca9d992e40f5f4))
* **core:** rebuild state rows from the chain and replay decisions ([57d3dc7](https://github.com/JensPenneman/keelwerk/commit/57d3dc7f9d0e84a4ed75ce9fd69d79cff7d7dc5a))
* **core:** release unfinished attempts when a worker drains ([503a528](https://github.com/JensPenneman/keelwerk/commit/503a5280048a6d9a58988082115d0e61e907145e))
* **core:** resolve the tenant from a /t/&lt;tenant TypeID&gt; path prefix ([2daa4b0](https://github.com/JensPenneman/keelwerk/commit/2daa4b08a4d14a7a61692b32df2f5588ff6d733d))
* **core:** run effects inline while a request is prepared ([e8dda32](https://github.com/JensPenneman/keelwerk/commit/e8dda32e6398758aa4123adf775ea6ea9dbf40c4))
* **core:** take each lane's cap and weight from its tenant's limits ([59138f3](https://github.com/JensPenneman/keelwerk/commit/59138f31c9373d792fa9ee63e71df01b68821c31))
* **events:** purge operational buffers with a retention worker ([99a88ee](https://github.com/JensPenneman/keelwerk/commit/99a88eeda5aac3a28a5ef2271471bc32190e01df))
* **module-audit:** record every tenant event in an audit trail ([defc5b3](https://github.com/JensPenneman/keelwerk/commit/defc5b3daabf85e36f981f3265d0d4c2c8ff7ccb))
* **module-members:** add membership and invitation module ([44cb636](https://github.com/JensPenneman/keelwerk/commit/44cb636e9b84c09f28d95772b1e6252a7426a18b))
* **transport-http:** let a route declare which requests stream ([fbb94f0](https://github.com/JensPenneman/keelwerk/commit/fbb94f0fbc445a561aa17e4a4768e661c39f632d))
* **transport-http:** pin the API version by URL on every request ([0be6c08](https://github.com/JensPenneman/keelwerk/commit/0be6c08251ab5789f030c6a7ca4cf79031524a15))
* **transport-orpc:** bound the request body per backend ([2c73758](https://github.com/JensPenneman/keelwerk/commit/2c7375824cbfca6e0ca930fde7bc4280df596c70))
* **transport-orpc:** serve the action tree over oRPC and OpenAPI ([0c44236](https://github.com/JensPenneman/keelwerk/commit/0c442368a04d6c37cae996147246731b1ea5b5a0))
* **transport-trpc:** add a websocket transport for tRPC ([ec362d8](https://github.com/JensPenneman/keelwerk/commit/ec362d833a8fb3e7eee5656f1dae8baf0b3bad1e))
* **transport-trpc:** serve the action tree over tRPC with superjson ([06c9cae](https://github.com/JensPenneman/keelwerk/commit/06c9cae62419370ff5b8116b042bab8c77635cdf))


### Bug Fixes

* **adapter-postgres:** begin a unit again after a lost idle connection ([01f9952](https://github.com/JensPenneman/keelwerk/commit/01f995268ea6ced3aeff50659b4dc7dc6111d9d3))
* **adapter-postgres:** end the pool on close when no unit ran ([bc45ab3](https://github.com/JensPenneman/keelwerk/commit/bc45ab30858ce426584f68b3424f1a78f9350e16))
* **adapter-postgres:** survive a connection the server ends ([94abb1f](https://github.com/JensPenneman/keelwerk/commit/94abb1fa3090bf4eade3720934bdfd0d2db05c4a))
* **cli:** make the installed keelwerk command run through its bin link ([aaef29b](https://github.com/JensPenneman/keelwerk/commit/aaef29bfae68f99aa670fe5bd44a84f3edbc1906))
* **cli:** refuse db apply --contract when the live processes cannot be established ([1957885](https://github.com/JensPenneman/keelwerk/commit/19578853e7c21002365b9b34f915e1bbef2360a1))
* **core:** accept a mark only where the kernel protects it ([68bbbb1](https://github.com/JensPenneman/keelwerk/commit/68bbbb157a7745aad648281ceeb0a22a2baa1586))
* **core:** bind a resolver's id to its module ([3596952](https://github.com/JensPenneman/keelwerk/commit/3596952bf112b82ebfd8588cabca85f7730ea1c7))
* **core:** bound the read of an effect's attempts and shred its input secrets at settle ([350ab44](https://github.com/JensPenneman/keelwerk/commit/350ab4498387da8a42fa9e044fa46446b6bd42fb))
* **core:** check an operator's erasure against the hold when its job starts ([14c6feb](https://github.com/JensPenneman/keelwerk/commit/14c6feb3a3831ba7ad4cc0cdd731412e6a3e1e9b))
* **core:** delete the request-rate buckets of an erased principal ([1fbcfeb](https://github.com/JensPenneman/keelwerk/commit/1fbcfeb9ca9a6aeafdf68d34cfa3061beaa1d790))
* **core:** do not open a boolean kill switch because its rows are stale, invalid or not loaded ([4e4112c](https://github.com/JensPenneman/keelwerk/commit/4e4112c572badd3d2a828d5f5e2313163c106c35))
* **core:** drop a flag rule whose principals an erasure empties ([e951c37](https://github.com/JensPenneman/keelwerk/commit/e951c377a2866db2ec6f3383a1c5d933e53eaed4))
* **core:** end an open stream when its kill switch is closed ([763a1f0](https://github.com/JensPenneman/keelwerk/commit/763a1f03fff8d35e994b9ceb6c799b733c2305ca))
* **core:** keep a kill switch to flags no caller can steer ([15b578b](https://github.com/JensPenneman/keelwerk/commit/15b578bd6dc7bd89e2143c3b5b1cee0f1c65f6c7))
* **core:** keep an app running through a restart of its database ([cb5fc40](https://github.com/JensPenneman/keelwerk/commit/cb5fc400c508a63b1a5c90a01804ce6bf68b0a5c))
* **core:** keep the commands only a module runs off every transport ([56622c0](https://github.com/JensPenneman/keelwerk/commit/56622c03038a8ae61c8353ad361e32e1c82d210d))
* **core:** keep the erasure that an erased requester asked for ([5cbdb68](https://github.com/JensPenneman/keelwerk/commit/5cbdb68a55a17782b7439451f3d522baf4387063))
* **core:** log a slow quota read or schedule unit as core.unavailable ([c8d42e5](https://github.com/JensPenneman/keelwerk/commit/c8d42e5176186024662192d7b8def83c928f35dc))
* **core:** make a lowered concurrency limit bind ([0793e2e](https://github.com/JensPenneman/keelwerk/commit/0793e2e1c1bfa20178b8da8aae65cb924a405672))
* **core:** refuse a repeated credential command without identity ([254b12d](https://github.com/JensPenneman/keelwerk/commit/254b12d19317ae2eafaa37d43ac654303872e145))
* **core:** refuse to open a session for an expired principal ([50f4cd5](https://github.com/JensPenneman/keelwerk/commit/50f4cd52d5b9e89b81d2a3e424d37697bd1842d4))
* **core:** settle the effects of an erased subject and destroy their secrets ([3d6aa28](https://github.com/JensPenneman/keelwerk/commit/3d6aa2805dec9ec0faedcac539f253a18844b17b))
* **core:** sweep only the queues a test drain can find work in ([8b0f033](https://github.com/JensPenneman/keelwerk/commit/8b0f033e9c85b327d41e2b5b8748895ac883d02c))
* **core:** take a resolver's membership only of its own module's kind ([312f91b](https://github.com/JensPenneman/keelwerk/commit/312f91bef904faea7a9faadcd0777a4f2fd87f51))
* **core:** wake only the queues a commit made takeable ([ca7f669](https://github.com/JensPenneman/keelwerk/commit/ca7f6698aefe82348b2aa849274b0c4c0557a5c8))
* **data:** count every job that waits to run against the queued cap ([33cb41c](https://github.com/JensPenneman/keelwerk/commit/33cb41c83cffa8f48467c085a2556f044fbf2ef5))
* **data:** let a maintenance unit select and delete receipts, not write them ([c7ce6ae](https://github.com/JensPenneman/keelwerk/commit/c7ce6aef49a072d3999e885e90ad6686c08a7c64))
* **data:** let a take never wait for a lock another unit holds ([e4c3235](https://github.com/JensPenneman/keelwerk/commit/e4c323510c1202892cfa5dd490463452a85ffd73))
* **data:** let takes and settles lock a lane beside an open enqueue ([b08ac62](https://github.com/JensPenneman/keelwerk/commit/b08ac626b419d6f9930745389c8997da81f1df8c))
* **data:** serialise the end of a FIFO key head with appends ([49489c1](https://github.com/JensPenneman/keelwerk/commit/49489c1f4a6647c1f27acaca128e759f0f7840b0))
* **events:** finish an erasure in an archived tenant and keep retention in an archived backend ([3545280](https://github.com/JensPenneman/keelwerk/commit/35452807618231bf84de134ee63ea2929c1dff4b))
* **events:** purge an erased row's principal in the backend scope ([f8aecdb](https://github.com/JensPenneman/keelwerk/commit/f8aecdb09d9732a2c8fded0348b92739f53d98ef))
* **module-accounts:** grant no read by a role that any module can add ([3e498e5](https://github.com/JensPenneman/keelwerk/commit/3e498e5dcc590add8c5176e19a32a04e291afa0a))
* **module-accounts:** refuse a deactivated profile at every resolution ([83e9c13](https://github.com/JensPenneman/keelwerk/commit/83e9c131bb3602b341e70ef5bfc08d5afb126694))
* **module-auth:** forget the failure buckets of an erased person ([a1efc21](https://github.com/JensPenneman/keelwerk/commit/a1efc21342c0fc126eab801d7cec9b0328b3f4dc))
* **testing:** publish a test database on a host port that is free ([0bdb379](https://github.com/JensPenneman/keelwerk/commit/0bdb37992f1bad95267202064658d837b482258f))
* **testing:** read an SSE block with data and no event line as a message ([06c9cae](https://github.com/JensPenneman/keelwerk/commit/06c9cae62419370ff5b8116b042bab8c77635cdf))
* **transport-http:** check a socket's session before it starts a subscription ([7ab73d5](https://github.com/JensPenneman/keelwerk/commit/7ab73d5bf5d0e665c922a929c2a104fb60632572))
* **transport-http:** close the oldest socket without a first message when the count is full ([2bc6587](https://github.com/JensPenneman/keelwerk/commit/2bc658721081a4dbcd738d472f67f6c791f60c72))
* **transport-http:** end http streams with their session ([7858b86](https://github.com/JensPenneman/keelwerk/commit/7858b86e369483d44ca7054c3ffaea4e3558d0f3))
* **transport-http:** hand a mounted handler a readable empty body ([90115b5](https://github.com/JensPenneman/keelwerk/commit/90115b57c675ebce64d46da3aaccc5114c746870))


### Documentation

* apply the follow-ups of the M2 work packages to the specification ([a37105f](https://github.com/JensPenneman/keelwerk/commit/a37105fd6985df088fb8b554f2fb169e38ab0b50))
* **transport-orpc:** record the OpenAPI comparison in section 16.7.7 ([3c9babc](https://github.com/JensPenneman/keelwerk/commit/3c9babcba8a9d183bf21b3801689022b1948c709))

## [0.2.0](https://github.com/JensPenneman/keelwerk/compare/v0.1.0...v0.2.0) (2026-11-19)


### Security

In these notes a command receipt is a row of the table `core__command_receipt`, event meta is the `meta` column of `kw_events`, a job row is a row of `kw_jobs` and a dead letter is a job row in state `dead`; secret, verifier and personal members are the members declared with `field.secret()`, `field.verifier()` and `.personal()`, and an erasure is the removal of a data subject's personal data (`core.eraseSubject`).

0.1.0 stored the plain SHA-256 of the input of every command whose input carried no sealed value, every module-auth command among them, in the command receipt and in the meta of every event the command wrote; a command whose input did carry one (a backend or tenant create, or an entity command that names a secret or verifier field of its entity) got an HMAC-SHA-256 under a key of its scope instead. The input of `auth.login` and `auth.signUp` holds the e-mail address and the password, that of `auth.reauthenticate` the password, that of `accounts.profile.changePassword` the new password and, when it was sent, the current one, that of `auth.resetPassword` the reset token and the new password, and that of `auth.requestPasswordReset` and `auth.issueResetLink` the e-mail address. Anyone who can read a 0.1.0 database, or a dump, backup or copy of one, can test guesses against these digests offline at SHA-256 speed: a password against a reauthentication, a new password (paired with the current one when that was sent) against a password change, a password together with the rest of the input, the e-mail address above all, against a login or a sign-up, and an e-mail address against a reset request. 0.1.0 also stored the input of job rows (async commands, deferred invokes, enqueue effects, timers) as given, secret members included.

From 0.2.0 no digest of a command input is stored plain, and none holds a secret or verifier value; the event meta holds no personal value either. One limit stays, as in 0.1.0: a personal member declared inside a `field.json()` value is neither sealed nor reliably withheld from the digest of the decision record, so keep personal members out of json values. What was written that way stays as it is; move such members out of the json value into personal members of their own. A receipt's fingerprint still covers the personal values of its input, keyed under a key of its scope, so a guessed value can be tested against it only with the master key and the control store, and for as long as the receipt is kept. An erasure deletes the receipts it reaches or replaces their fingerprint with the text `erased`; every other receipt stays until it is deleted (for example by the receipt delete below) or, once expired, replaced by a new command under the same id. 0.2.0 cannot rewrite the records that 0.1.0 wrote.

After the upgrade, run the following once per namespace schema `<ns>`: each data namespace and the control namespace (the schema `kw__control`); every namespace schema holds a `kw_jobs` table. Run it as the owner role, the database role that owns the tables and runs the migrations (the role of the PostgreSQL adapter's `ownerUrl`). Replace `<instant of the upgrade>` by an instant with its offset, after the last 0.1.0 process stopped and before the first 0.2.0 process started, such as `2026-11-19T09:00:00Z`. The tables force row-level security, so the transaction first sets `keelwerk.scope` to `namespace`, which their row-level security policies admit:

```sql
begin;
set local keelwerk.scope = 'namespace';
-- receipts still in the 0.1.0 form
select status, count(*) from "<ns>".core__command_receipt
 where fingerprint ~ '^[0-9a-f]{64}$' group by status;
-- delete every finished receipt whose idempotency window is over
delete from "<ns>".core__command_receipt
 where expires_at < now() and status in ('completed', 'failed');
-- job rows written before the upgrade
select id, queue, state, input->>'action' as action, created_at
  from "<ns>".kw_jobs where created_at < timestamptz '<instant of the upgrade>';
-- dead letters written before the upgrade (deleting them leaves the job counters in kw_job_lane_counts unchanged)
delete from "<ns>".kw_jobs where state = 'dead' and created_at < timestamptz '<instant of the upgrade>';
commit;
```

1. Let the 0.2.0 workers run first: a 0.1.0 job runs once and leaves `kw_jobs` (its history row holds no input). The first select counts the receipts still in the 0.1.0 form by status; the receipt delete removes the finished ones whose window is over and leaves accepted receipts to the workers. Run the whole block a second time, with the same header, once the longest idempotency window of the app (the `idempotency.window` of a command, 24 hours by default) has passed since the upgrade and the 0.1.0 jobs have run. Nothing in 0.2.0 deletes finished receipts on its own, so this stays a manual step.
2. A 0.1.0 job row still listed afterwards has not run yet (state `scheduled`, `available`, `waiting` or `running`) or is a dead letter. A dead letter written before the upgrade keeps its input as given until the dead-letter delete above removes it.
3. Event meta cannot be rewritten, so the digests in it stay for as long as the events are kept. A decision record of 0.1.0 holds the bare SHA-256 of the input as `inputDigest`; from 0.2.0 no input digest is stored as a bare 64-character text: a command's decision holds `kwb1.` or `kwd1.` and an inline reaction's holds `kwr1.` (a hash of the causing event id, no input). Find the records of 0.1.0 with `select count(*) from "<ns>".kw_events where meta->'decision'->>'inputDigest' ~ '^[0-9a-f]{64}$'` (inside the same `set local keelwerk.scope = 'namespace'` transaction). Treat every password used on 0.1.0 as at risk if any copy of that database left your control or anyone you do not trust could read it, and act in this order: force a reset of those passwords; warn their users not to keep using them elsewhere; restrict who can read the database and take dumps; then shorten the retention of the backups of that period or destroy them, knowing that a destroyed backup is no longer a restore point. A backend created on 0.1.0 (`core.backend.create` with a `config`, or `keelwerk backend create --settings`) keeps, in the meta of the events its create wrote and in its receipt until that is deleted, an HMAC-SHA-256 of its configuration, secrets included, under a key of the deployment: whoever holds both the master key and the control store can test guesses of a low-entropy secret in it (an SMTP password) against that digest, so change such a secret if both may have left your control.


### Known limits

* A project created with `keelwerk init` does not start on an empty database with the compose file it ships with, in 0.1.0 as in 0.2.0. Before the first start, apply the database migrations with `keelwerk db apply`; it needs the `ownerUrl` option of the PostgreSQL adapter, set to a connection of the database owner role. Then start the application.
* When the PostgreSQL server ends a connection that a unit of work or a schema operation holds (a failover, an administrator ending the backend, a timeout on the server), the connection emits an `error` event that nothing handles, in 0.1.0 as in 0.2.0. Node.js treats that as an uncaught exception, so the process ends unless the application handles uncaught exceptions itself. The fix ships in the next release.
* A caller without an identity who repeats a finished command is answered from the recorded outcome when the command id and every member that is not a secret are the same, whatever secret members the repeat carries. Whoever holds the command id of such a call and its other input within the receipt window (24 hours by default) learns its outcome. In the modules of this release that is whether a login, a sign-up or a password reset succeeded; no session, token or password is exposed. Until the fix ships in the next release: do not return a value that a secret member guards from an action that anonymous callers may run.


### ⚠ BREAKING CHANGES

* **core:** 0.1.0 stored the plain SHA-256 of the input of every command whose input carried no sealed value, every module-auth command among them, so passwords and e-mail addresses included, in the command receipt and in the meta of every event the command wrote, and stored the input of job rows (async commands, deferred invokes, enqueue effects, timers) as given, secret members in clear. 0.2.0 cannot rewrite those records; the event meta is chain-hashed. Follow the Security section above: delete the expired receipts, review the job rows 0.1.0 wrote, and treat every password used on 0.1.0 as at risk if any copy of that database left your control or anyone you do not trust could read it.
* **core:** stored digests have a new form: none is a bare 64-character SHA-256 any more, and every digest of a command input is an HMAC-SHA-256. Each command has two, both HMAC-SHA-256 under the scope's fingerprint key (HKDF of the scope key, info `keelwerk/fingerprint/v1`) over the canonical action, API version and input. The receipt's fingerprint is `kwf1.` and 64 hex characters; in its input the value of every secret and verifier member is replaced by the marker `kw:withheld`. The decision base is `kwb1.` and 64 hex characters; in its input personal members are replaced as well. The `inputDigest` of a command's decision record is the decision base, or `kwd1.` and 64 hex characters when the decision sealed personal values; it is never the receipt's fingerprint. The `inputDigest` of an inline reaction's decision record is `kwr1.` and the SHA-256 of the causing event id; 0.1.0 stored that SHA-256 bare. Records written by 0.1.0 keep their 64 bare hex characters, and 0.2.0 writes no bare fingerprint or `inputDigest`. A personal member declared inside a `field.json()` value is not reliably withheld and is not sealed, as in 0.1.0: keep personal members out of json values. Code that compared or recomputed a receipt's fingerprint or an `inputDigest` must stop doing so.
* **core:** a retry with the same command id and principal whose input differs only in a secret or verifier member answers the recorded outcome, the recorded failure or `core.command_in_progress` instead of `core.idempotency_mismatch`; for a backend create this holds for every configuration value, while a retry that names other modules or members in `config` still answers `core.idempotency_mismatch`. A retry whose input differs in a personal member still answers `core.idempotency_mismatch`. A client that corrects a password after a refusal sends a new command id. A receipt written by 0.1.0 is compared in its own form, so a retry across the upgrade whose command id and input 0.2.0 accepts answers as it did on 0.1.0. A retry on 0.1.0 of a command first run on 0.2.0 may answer `core.idempotency_mismatch`.
* **core:** compose refuses a `field.secret()` or `field.verifier()` inside a `field.json()` member of an entity field, of a command's input, output or `outcomeWith`, of an effect's input or output, or of a module configuration, with the composition error `credentialInJson`. The kernel seals a credential only as a top-level member or as an element of a list or set, so the value would have been stored in plaintext in a row, a job, an effect record or a receipt. An application moves the credential out of the json value into a member of its own (`field.secret()` at the top level of the shape, or a list or set of them) and reads it from there.
* **core:** compose refuses a `field.verifier()` in a command's input, output or `outcomeWith`, in an effect's input or output and in a module configuration, with the composition error `verifierOutsideEntity`: a verifier belongs in an entity's fields, and in those places it would have been stored unsealed in a job row, an effect record or a receipt. An application issues the verifier inside the decision that writes it (`ctx.secrets.issue`) and writes it into the entity field there, instead of passing it through an input or returning it.
* **core:** a job whose command is a generated write is refused with internal `core.request_not_allowed` when its row would hold a credential or personal value unsealed: a verifier field in any generated write, or a secret or personal field in the patch of a generated update or in an item of a generated set. The unit that asked for the job fails: the decision for an enqueue, a timer or a deferred invoke, and the settle of the effect for a continuation; the same refusal applies to the job of a schedule tick, of a timer a principal resolver sets and of an async command. Write such a value in the decision that has it.
* **core:** explain shows no digest in the 0.1.0 form: trace and re-decide show `withheld` in place of a recorded `inputDigest` that is not in a 0.2.0 form (`kwb1.`, `kwd1.` or `kwr1.`). A dry run shows a digest in the 0.2.0 form and never stores a key: where the scope already has its fingerprint key, a `kwb1.` text is the one a real run of the same input stores, while a `kwd1.` text also depends on the data keys of the run and can differ from what a real run stores; where the scope has no fingerprint key, the text belongs to that dry run alone. A re-decide checks a 0.1.0 decision against its 0.1.0 digest, secrets included, as before; against a 0.2.0 decision it checks the decision base, so it no longer checks the secret, verifier and personal members of the supplied input.
* **module-auth:** an app that composes auth with accounts needs an event worker that runs asyncReactions, `consumers({ consumers: [reactionDispatcher()], runs: ['asyncReactions'] })` of `@keelwerk/events`; without it the boot is refused with `asyncReactionsUnavailable` for `auth.recordLogin`. Workers must also serve the reactions, timers and hooks queues, and the commands queue for the extension rows 0.1.0 left pending.
* **module-auth:** lastLoginAt is written by a job after the login commits, so it is absent until that job ran, and a password change no longer sets it.
* **module-auth:** auth.login appends auth.credential.loggedIn ({ at }) and no credential changed event, except for a rehash of the verifier.
* **module-auth:** a new password must be 15 to 256 code points (minPasswordLength 8 to 64, default 15) at signUp, resetPassword and changePassword, or the call fails with `core.validation` and an issue path. Login and reauthenticate are unchanged, so a stored shorter password still signs in.
* **module-auth:** a login or a password change is refused with `core.rate_limited` and writes nothing once the credential holds successfulLoginsPerMinute (default 6) sessions authenticated in the last minute; a reauthentication of a session counts like a login, and a wrong password never counts. A reset request is no longer refused per identifier: within the address limit it answers accepted, and at most resetRequestsPerHour (default 3) links are delivered per credential per hour.
* **module-auth:** a reset link stops working when a newer one is issued for the same credential, by a request or by auth.issueResetLink. Two deliveries that run at the same moment can each leave a live link, both for the same credential and address, and pass the hourly cap by the number of overlapping deliveries.
* **module-auth:** the identifier input of auth.login, auth.signUp, auth.requestPasswordReset and auth.issueResetLink is now personal, so the digest of the decision record withholds it, and a receipt written by 0.2.0 holds no plain SHA-256 of it; a receipt written by 0.1.0 keeps its own until it is deleted or replaced (see the Security section). A retry of one of these commands across the upgrade under the same command id, in a form 0.2.0 accepts, answers as it did on 0.1.0.
* **module-auth:** the sign-up of an address that already has a profile answers `auth.identifier_taken` without details, no longer `accounts.email_taken`.
* **core:** onTenantCreated hooks run as jobs on the hooks queue after the tenant commits, so the tenant is usable before they ran, and a deployment with no worker on that queue never runs them. The worker records hookFailed and hookCompleted; a hook that fails with a retryable error is retried, and any other failure ends the job at once as a dead letter named after the hook. rerunTenantHooks runs a failed hook again and first cancels its pending or running job.
* **core:** an effect executor on the queue hooks is refused at compose (`executorQueueReserved`).
* **module-auth:** sessions now slide. A browser cookie request under host-based tenant resolution whose extension is due gets the cookie set again with the new expiry, with Cache-Control private, no-store; a bearer token never becomes a cookie, and a logout clears it.
* **module-auth:** the extension rows that 0.1.0 left pending (`auth.extend:<session id>`) run once after the upgrade and extend nothing, since they carry no instant of their request. For a session that is revoked or expired, or whose credential is revoked, the job ends as a failed job with `core.unauthenticated` and no dead letter.
* **module-auth:** the reset token is delivered by the job auth.deliverPasswordReset on the timers queue, not in the request. That action and auth.revokeSessions join the API surface, OpenAPI and the CLI, and admit only the module's service principal.
* **module-auth:** auth.revokeSubject revokes the credentials in the deactivating unit and the sessions in the job auth.revokeSessions, one page at a time; a subject with 1,000 or more sessions no longer fails the deactivation.
* **core:** `kernelCommandId` accepts the kind `'hook'`, and `JobStore.cancel` also cancels the running attempt of a job in the hooks queue, as it does in the timers queue; the `JobStore` of a custom adapter must do the same (`cancelsRunningAttempt` names those queues).
* **core:** a command id a caller chooses must be a UUID of version 4 or 7 (either case), or a ULID. This covers the REST Idempotency-Key header, the commandId of an HTTP, GraphQL or programmatic invocation, `--command-id` of `keelwerk tenant create` and `keelwerk backend create`, and a module's `enqueue({ commandId })`. Any other text is refused before the receipt is read. HTTP answers `core.malformed_request` with the issue 'Expected a UUID of version 4 or 7, or a ULID.' at path commandId; GraphQL answers `core.malformed_request` with the same text at path input.commandId; REST answers `core.malformed_request` with 'Idempotency-Key: Expected a UUID of version 4 or 7, or a ULID.'; an invocation and an enqueue answer validation 'A command id is a UUID of version 4 or 7, or a ULID.' at path commandId (an enqueue fails the decision). The sync client id follows the same rule: validation 'A client id is a UUID of version 4 or 7, or a ULID.' at path clientId. 0.1.0 accepted 1 to 255 visible ASCII characters over REST and any non-empty string elsewhere. Receipts and jobs stored under an older id stay and their jobs run. A retry that repeats such an id never runs the command, so a client retrying across the upgrade sends a new id. A module that built deterministic command ids omits commandId (the kernel derives one per decision) or deduplicates with `key`. There is no supported way yet to turn a natural key from outside into a command id; until then use a random id and deduplicate in the module, or `key` on an enqueue.
* **core:** a row id a module names in `create({ id })` must be a UUID of version 4 or 7, else the decision fails with internal `core.request_not_allowed`. Every other form is refused: a ULID, a UUID of any version other than 4 and 7 (1, 2, 3, 5, 6 or 8, an id from deriveUuidV8 included, and the nil and max UUIDs) and any text that is no UUID. Take the id from ctx.newId. A re-decide of a 0.1.0 decision that named such an id reports a difference.
* **core:** a timer or enqueue key is stored as `<module id>:<digest>` and the key of an external effect as the digest. A timer or enqueue row of 0.1.0 keeps its bare key text, so cancelTimer or a new enqueue of that key no longer reaches it, and a re-decide of a 0.1.0 decision that requested an effect with a key reports the key as a difference. 0.1.0 ran no worker, so each such row runs once at its run_at and then leaves `kw_jobs`, or stays as a dead letter until an operator acts. An operator lists the rows that keep a bare key, per namespace schema `<ns>` and as the owner role (row-level security is forced on `kw_jobs`, so without the setting the query answers no rows), with:

  ```sql
  begin;
  set local keelwerk.scope = 'namespace';
  select id, scope_id, queue, kind, state, run_at, key from "<ns>".kw_jobs
   where kind = 'action' and queue in ('commands', 'timers', 'hooks') and key is not null
     and key !~ ':[0-9a-f]{64}$' and key !~ '^core\.(deadline|continuation|hook):';
  commit;
  ```

  The query leaves out the rows that 0.2.0 keys itself: effect jobs (the deadline timers of external effects among them), schedule ticks, reaction jobs, and the continuation and hook jobs. A row it lists keeps its key text until it runs; an operator who must not keep the text deletes the row, and the job does not run.
* **core:** an erasure leaves in the events a 0.1.0 deployment wrote the plain input digests and command ids in their meta, the lengths of `$kwe` version 1 values and the text keys of requested effects; these are chain-hashed and are not rewritten, by an erasure or by the upgrade, so the digests of an erased person's 0.1.0 commands stay as the Security section describes.
* **core:** `sealKwe` seals version 2 unless its fifth argument is 1, and the `$kwe` of `KweEnvelope` is `1 | 2`; a caller that rebuilds a version 1 envelope passes 1 as that argument.
* **core:** a re-decide needs a key service that derives, also for a command without secrets; a scope that has no key is not_found there and is given none. `KeyService.derive` takes an optional `{ create: false }`: an implementation outside core must honour it by creating nothing and answering not_found. How a retry across the upgrade is answered, and what a receipt's fingerprint and an `inputDigest` hold, is described in the bullets "stored digests have a new form" and "a retry with the same command id and principal" above.
* **core:** a new framework migration (framework step 0003) adds ledger indexes to the control schema `kw__control` at the first boot of a 0.1.0 deployment, with the control ledger locked while they build. That boot records cluster identities and marks, and bumps no scope unless the scope's head lies below its newest anchor (a store restored under 0.1.0). Every boot reads each ledger sink once, so start-up time grows with the sink's history.
* **core:** a process that starts while an erasure is pending refuses that tenant with `core.unavailable` until the erasure completes, which takes an event worker that runs erasure (`erasure()` of `@keelwerk/events`).
* **core:** the signal of a RuntimeServiceContext aborted only when the process stopped. It now also aborts when the process leaves service, and a custom runtime service or event worker must stop its work then.
* **core:** a custom adapter must provide JobStore.keyed, ControlLedger.find and ControlLedger.unfinished, and its JobStore must honour the retry outcome uncounted (give the attempt back), or the jobs of a held tenant use up their retries. A fake of Runtime must provide outOfService, a promise that settles once the process found a restore under itself and recorded its evidence.
* **core:** keelwerk start exits with a failure when it finds a restore under the running process, so its supervisor must restart it. A promotion of a standby, planned or not, counts as a restore: client tokens are reset, completed erasures run again and their tenants are held meanwhile.
* **deps:** @keelwerk/biome-config peers on Biome 2.6.8 exactly (2.6.3 in v0.1.0). An application that extends the preset installs exactly that version, and moves it with every upgrade of the preset.
* **core:** the stored key of a keyed enqueue now begins with the id of the module that enqueued it (`<module id>:<digest>`, see the note on timer and enqueue keys above), so two modules of one scope no longer keep each other's job. A pending commands job written by 0.1.0 keeps its bare key. 0.1.0 ran no worker, so such rows are still pending, and each runs once when a 0.2.0 worker takes it. The idle extension rows that auth left pending run once and extend nothing, as the module-auth note on them says. A row of an app module runs, and the module's enqueue of the same key is now stored apart and runs as well: a mail enqueued under "welcome:u1" before the upgrade and again after it is sent twice. A 0.1.0 row no longer absorbs an enqueue of 0.2.0, whatever its key text: a 0.1.0 row of module billing with the bare key "invoice:42" does not hold back the enqueue of key "42" by module invoice, and a 0.1.0 row whose key began with the enqueuing module's id and a colon does not hold back that module's enqueue of the rest of the key.
* **core:** a timer row written by 0.1.0 keeps its bare key: no setTimer or cancelTimer of 0.2.0 replaces or cancels it, whatever its key text, also when that key began with the module's id and a colon. Before the upgrade, while every row is still a 0.1.0 row, find such rows per namespace schema `<ns>` and as the owner role with:

  ```sql
  begin;
  set local keelwerk.scope = 'namespace';
  select id, scope_id, key from "<ns>".kw_jobs
   where queue = 'timers' and kind = 'action'
     and (key !~ ':[0-9a-f]{64}$' or principal->>'principalId' is distinct from split_part(key, ':', 1) || '.system');
  commit;
  ```

  Then delete them, and their jobs never run, or let them fire once.
* **events:** a SQL store whose rows have a data subject needs a key wrapper; field.subject() refuses a 128-bit value in upper case.
* **transport-http:** a route mounted on the HTTP host answers an event stream only to a request that asks for one. Such a request passes the host's stream origin check and holds a stream slot; an event stream answered to any other request is refused with `core.internal`.
* **core:** `settle()` takes the effect id typed as `Id<'core.effect'>`, not a string, so a decision that settles an effect passes a typed id.
* **core:** an effect of an external performer takes no runAt.
* **core:** a module's principal resolver may not answer an operator, and the reference of its answer names the resolver itself; an answer that breaks either rule fails the request with `core.internal`.
* **module-auth:** module-auth refuses the commands that change how a person signs in (credential and session revoke, logout, reauthenticate, extendSession, changePassword) to a user no auth session resolved.
* **core:** an action's deprecated.at and sunset must be a calendar date or an instant with an offset; other texts are refused when the action is defined.
* **core:** DeprecationNotice.at is optional, because a deprecation without a date is announced too.

### Features

* **cli:** render transport type fragments into app generated files ([c7371b4](https://github.com/JensPenneman/keelwerk/commit/c7371b4767fbfe03642126eb9a7664a9aad509bf))
* **core:** add effect status query and watch actions ([f98537d](https://github.com/JensPenneman/keelwerk/commit/f98537dab75cc737589318d2b44cc0fa91dcedd7))
* **core:** add streams, topics, processes, version changes and quotas ([14bb27c](https://github.com/JensPenneman/keelwerk/commit/14bb27cd1d3b25607d110f59ed0359dcf0b486ae))
* **core:** append-only streams with a record store on every adapter ([ec4e6af](https://github.com/JensPenneman/keelwerk/commit/ec4e6af81dc73d89fd50d336e163e2d65560ba18))
* **core:** bound reaction chains and cache process state folds ([8be023c](https://github.com/JensPenneman/keelwerk/commit/8be023ceaee5988d116f0e720016e277f9b481e7))
* **core:** count API usage and retire sunset API versions ([301fdd8](https://github.com/JensPenneman/keelwerk/commit/301fdd82860e20a40391a0cb2dc6fc862282dac4))
* **core:** detect restored stores and re-run erasures before serving ([a503c37](https://github.com/JensPenneman/keelwerk/commit/a503c3743b4fa9cc24ec1bde2e8398daeb4359a4))
* **core:** evaluate feature flags once per invocation ([21429a9](https://github.com/JensPenneman/keelwerk/commit/21429a9348c45f483778156a7ce3723048a1d158))
* **core:** key job ids and fingerprints, require opaque ids ([18d3aa9](https://github.com/JensPenneman/keelwerk/commit/18d3aa9e102f51e847a52e78bc31290898ee45bf))
* **core:** key job ids and fingerprints, require opaque ids ([c520004](https://github.com/JensPenneman/keelwerk/commit/c52000465209a9e32e52358363e3b0529de4f736))
* **core:** let outside performers settle effects, with deadlines ([f1c3554](https://github.com/JensPenneman/keelwerk/commit/f1c3554a5ad1d0d7f0d7396c5cc870b25693900b))
* **core:** namespace timer job keys by module ([0c18a22](https://github.com/JensPenneman/keelwerk/commit/0c18a22c9b4c1aa57cbd77697227114a07dd30f7))
* **core:** run effect executors from the worker with recorded attempts ([8b635fe](https://github.com/JensPenneman/keelwerk/commit/8b635fe899456ef8e67f02f6caafdec8e5d7e7d1))
* **core:** run queued jobs and async commands with real workers ([c984cd1](https://github.com/JensPenneman/keelwerk/commit/c984cd19690bd07680e72efcb574ffd312bea66f))
* **core:** scope enqueue keys per module and name kernel job keys ([33a0100](https://github.com/JensPenneman/keelwerk/commit/33a010052166efb850f2dc0ac15c6c58b6f8f781))
* **core:** seal personal and secret values in effects and receipts ([8b993d7](https://github.com/JensPenneman/keelwerk/commit/8b993d7f4f42f1787a6458998518b49505c012ac))
* **core:** share one list of error kinds across packages ([a6791f6](https://github.com/JensPenneman/keelwerk/commit/a6791f65c15786720ca3f7dfdd050bf94cf7ed6d))
* **core:** show matched rule ids and failed stage in explain stream ([e8cf04d](https://github.com/JensPenneman/keelwerk/commit/e8cf04db8663fdd8ed3c47e92b1119ccc64b00d5))
* **core:** target feature flags with rules and percentage splits ([1b16575](https://github.com/JensPenneman/keelwerk/commit/1b16575431faadb30202804b3ecd2cccb2eac4d9))
* **core:** tick schedules and fire timers with sealed job inputs ([f1457c3](https://github.com/JensPenneman/keelwerk/commit/f1457c308cb618f08156bedb1db16d6b5fa4941b))
* **core:** tie a settle to its performer and guard live leaves ([209889c](https://github.com/JensPenneman/keelwerk/commit/209889c6e3a3b91343386eecf21673bed4ef4824))
* **core:** translate requests and answers between API versions ([ba20987](https://github.com/JensPenneman/keelwerk/commit/ba209870967045d9cdac0655d5663f7c4386f6f8))
* **events:** erase a data subject across streams, keys, jobs and ledger ([50e37f4](https://github.com/JensPenneman/keelwerk/commit/50e37f4ca574ec0ceaaa2adfff1d13321a0762e8))
* **events:** run async reactions and process managers from events ([779038c](https://github.com/JensPenneman/keelwerk/commit/779038cbe4e586a09f6255ecf728ea5a69a4669c))
* **events:** run consumers with leases, parking and replay ([651cdd7](https://github.com/JensPenneman/keelwerk/commit/651cdd7f6fa809f6345fc69e4c8c8ae3b54eb204))
* **live:** generate watch actions and a pokes stream for entities ([267407b](https://github.com/JensPenneman/keelwerk/commit/267407b4ebe0d0f43dbd936da2bd39c2d4bb7b26))
* **live:** serve subscriptions through a live hub for each runtime ([a5506e0](https://github.com/JensPenneman/keelwerk/commit/a5506e0a36c523415bfe8189d6de1940e6d829b1))
* **live:** stream tickets and an SSE carrier for live subscriptions ([6772679](https://github.com/JensPenneman/keelwerk/commit/67726790e07009e57e46d4f8fa45deed0428235a))
* **module-api-keys:** add personal API keys that sign in as their owner ([772c4b7](https://github.com/JensPenneman/keelwerk/commit/772c4b7d89a994b232c52b1a226385da823343af))
* **module-auth:** record logins in jobs and renew sliding sessions ([776d8e8](https://github.com/JensPenneman/keelwerk/commit/776d8e800f846525ec8539e981e370a86b33e704))
* **testing:** drive live socket cases through a connect hook ([72e85ac](https://github.com/JensPenneman/keelwerk/commit/72e85ac75804c6ed3f9cb09a8793338f69485541))
* **testing:** host transports in the test runtime, one address per call ([9ac1125](https://github.com/JensPenneman/keelwerk/commit/9ac11254bdb05b625234b587e273c0e0bebc4894))
* **transport-graphql:** add subscriptions over SSE and graphql-ws ([baaf1b3](https://github.com/JensPenneman/keelwerk/commit/baaf1b32285977705168d40694fd0962d6606f00))
* **transport-graphql:** serve the surface over GraphQL ([2e9e5f5](https://github.com/JensPenneman/keelwerk/commit/2e9e5f5e4b02220d38544406414271bdeab8b793))
* **transport-http:** serve live subscriptions over a websocket ([d910289](https://github.com/JensPenneman/keelwerk/commit/d910289d9e14abe0ca862aaf1de6291c4dd41208))


### Bug Fixes

* **core:** decode public ids inside filters ([8a9d484](https://github.com/JensPenneman/keelwerk/commit/8a9d4848c215cfcc6d58cc0e06a65cf1673be1a1))
* **core:** keep secrets and verifiers out of every stored digest ([f8ed7b4](https://github.com/JensPenneman/keelwerk/commit/f8ed7b465236150289fd9ce46c123409870917c9))
* **core:** leave an omitted field untouched in a generated update ([f4e8c10](https://github.com/JensPenneman/keelwerk/commit/f4e8c10cb3c8be3eddd7f7e285ba3de53fea2495))
* **core:** trim the OTLP endpoint without a regular expression ([ed90776](https://github.com/JensPenneman/keelwerk/commit/ed90776484a7c3aa9c481548c50c8b6af8d1d33d))
* **data:** refuse statements on a unit that has ended ([16a5846](https://github.com/JensPenneman/keelwerk/commit/16a5846867a3e0fad7813d7b72f1d5dc52a2d384))
* **deps:** update hono and its node server for seven advisories ([cf8b28f](https://github.com/JensPenneman/keelwerk/commit/cf8b28fbee63a62e99fa8041f75a78df4a71d618))
* **events:** stop reaction jobs of deployment events dying ([a00342f](https://github.com/JensPenneman/keelwerk/commit/a00342f3065b97a4df8eae318c65048d5a43d554))


### Miscellaneous Chores

* **deps:** move every dependency to its newest release ([92625fb](https://github.com/JensPenneman/keelwerk/commit/92625fbe6e3b233f502803b61dd67177065c3082))

The scopes module-api-keys and transport-graphql in these notes name packages that are in the repository but are not published to npm yet: @keelwerk/module-api-keys and @keelwerk/transport-graphql.

## 0.1.0 (2026-11-11)


### Features

* **accounts:** the accounts module alone ([b0a97f0](https://github.com/JensPenneman/keelwerk/commit/b0a97f0f23d5876df555a363415692089e995247))
* **adapter-postgres:** add the driver, pool, units and identity ([1dac206](https://github.com/JensPenneman/keelwerk/commit/1dac206620885a45eafb10748ae7254ccc10c3f6))
* **adapter-postgres:** add the notifier, the change feed and the fallback report ([af10272](https://github.com/JensPenneman/keelwerk/commit/af10272712c84ca959fa7f20eb9b3d6f0dfabf84))
* **auth:** auth with accounts ([a42b04b](https://github.com/JensPenneman/keelwerk/commit/a42b04bc067ea2ae1f40a0b1499acf7d02de17f3))
* **auth:** the auth module alone ([c94bd09](https://github.com/JensPenneman/keelwerk/commit/c94bd09cc0b815bd3f3af315fe48ea7732a3018e))
* **biome-config:** ship the gritql plugins and their fixtures ([60b6b29](https://github.com/JensPenneman/keelwerk/commit/60b6b29fc93de6340048bb9d3a2418c41d9966fd))
* **cli:** add keelwerk doctor and the layout pass ([420f8ac](https://github.com/JensPenneman/keelwerk/commit/420f8ac51d5e62346006c3135aac6c77dac37981))
* **cli:** add the command skeleton, profiles and call ([8f90683](https://github.com/JensPenneman/keelwerk/commit/8f90683503b9f4f4cb86e777ed049a5fe93c704d))
* **cli:** dev, start, build and init ([f476c29](https://github.com/JensPenneman/keelwerk/commit/f476c292229e5215584a393997697584caa3a88c))
* **client:** add the typed client ([0570825](https://github.com/JensPenneman/keelwerk/commit/0570825f5a6ae26f50a19a325184057bb228298c))
* **cli:** generate, db and surface commands ([956a517](https://github.com/JensPenneman/keelwerk/commit/956a517c1393cac86aab7c967314a97f0743cbae))
* **cli:** report ledger sinks that refused appends in doctor ([b06db37](https://github.com/JensPenneman/keelwerk/commit/b06db37d2407283aa4c04779671e4bca113d5022))
* **cli:** scaffold parts and modules with keelwerk new ([67c9142](https://github.com/JensPenneman/keelwerk/commit/67c91427bf3d0d0d376593a78c935364c7095149))
* **cli:** the CLI against a running deployment ([0b39370](https://github.com/JensPenneman/keelwerk/commit/0b393707ddfcda3d1f011a3407a8b64b04a53fc6))
* **core:** add dated api versions, pins, the ledger and the surface diff ([bdce44d](https://github.com/JensPenneman/keelwerk/commit/bdce44d6046eabc95cbfb13df1aba3a88b0b32f1))
* **core:** add explain with dry runs and traces ([b82c634](https://github.com/JensPenneman/keelwerk/commit/b82c6341f55c685020354780d738267a33cd411d))
* **core:** add live, flag, effect and selection-limit contract types ([0444758](https://github.com/JensPenneman/keelwerk/commit/04447585f16bf7509182b68c31c21108f3e6e5c3))
* **core:** add storage, job, edge, runtime and event contract types ([609699a](https://github.com/JensPenneman/keelwerk/commit/609699aea98af483d40aae4fb5321346ed7d5cdb))
* **core:** add the app, deployment, api version and core-module types ([f32afba](https://github.com/JensPenneman/keelwerk/commit/f32afba07aeda55febf2e26a8f1d47d58e51c42f))
* **core:** add the authorization engine ([c8dd183](https://github.com/JensPenneman/keelwerk/commit/c8dd18399b75528e60cbb1454044faa16db37e1c))
* **core:** add the command write path and receipts ([cfc1c00](https://github.com/JensPenneman/keelwerk/commit/cfc1c00f3304ac09e2d0fe517a2bc820dff556e1))
* **core:** add the control store, the lifecycle phases and startRuntime ([9497f7d](https://github.com/JensPenneman/keelwerk/commit/9497f7d8e4b2714e40304ab6bb063a3b03412aa5))
* **core:** add the field model, shapes, ids and entities ([2e3e1dd](https://github.com/JensPenneman/keelwerk/commit/2e3e1dda217922bc64d88f2199399c38bcb3abe2))
* **core:** add the interpreter and the read path ([a62a91d](https://github.com/JensPenneman/keelwerk/commit/a62a91d1f841378a7cb5f0ceb40c3e530a80033f))
* **core:** add the invoker, sessions and the request pipeline ([d363a48](https://github.com/JensPenneman/keelwerk/commit/d363a488a7670bf0971116757b8dd87eb62b4c2d))
* **core:** add the kernel primitives ([f1fa8c5](https://github.com/JensPenneman/keelwerk/commit/f1fa8c5bc1c58af9da16b16ce3781a1a6832350f))
* **core:** add the key service, sealing and the computation pool ([4cf2080](https://github.com/JensPenneman/keelwerk/commit/4cf2080aab44ca2fc735c41436c343fda455ad4d))
* **core:** add the module dsl, the part contexts and the effect constructors ([10f77f0](https://github.com/JensPenneman/keelwerk/commit/10f77f041ecb95724d72777fd47a96c793fe1566))
* **core:** add the wire codecs, field nodes and json schema ([7e1f8d3](https://github.com/JensPenneman/keelwerk/commit/7e1f8d325197b275c3f9032ce738c299b705c1ce))
* **core:** anchor chain heads to ledger sinks and verify against them ([d54fe91](https://github.com/JensPenneman/keelwerk/commit/d54fe9165da987e3633e2a91bc5e32468400325c))
* **core:** compose apps into the registry ([c1397f9](https://github.com/JensPenneman/keelwerk/commit/c1397f9af0153d26bf841f6f2b92d1971ca52a24))
* **core:** derive the api surface and render the app's generated file ([d2c21b1](https://github.com/JensPenneman/keelwerk/commit/d2c21b1497ec84e232f810f9564170b849fd9e8f))
* **core:** freeze the edge contract types ([bcb76ca](https://github.com/JensPenneman/keelwerk/commit/bcb76ca561654e8752e521be1d0ab05ba65058ae))
* **core:** freeze the kernel contract types ([74f4bb9](https://github.com/JensPenneman/keelwerk/commit/74f4bb941eebd8af70ba903cd4a4519da1b628e2))
* **core:** freeze the registry entries and kernel service types ([caeae54](https://github.com/JensPenneman/keelwerk/commit/caeae54610fc9b877771798b4183498c55327577))
* **core:** generate the module manifest and add the library fixture ([ce9104c](https://github.com/JensPenneman/keelwerk/commit/ce9104ca08cf67fc1011cda834700cf5cea64f90))
* **core:** let the runtime own the host and export traces over OTLP ([2591da5](https://github.com/JensPenneman/keelwerk/commit/2591da5e2eb5d42e4409b2271d2d35d8673f061a))
* **core:** mark entity outputs on action entries and abort reads on signal ([bf97ab3](https://github.com/JensPenneman/keelwerk/commit/bf97ab3726c34ea0f54cee7cd7138f77fc96586e))
* **core:** normalise and evaluate conditions in memory ([329939f](https://github.com/JensPenneman/keelwerk/commit/329939f696d483c65d8d79f7a278bcdd54ca6bb5))
* **core:** operator tokens, me, capabilities and tenant entry ([e2c79a4](https://github.com/JensPenneman/keelwerk/commit/e2c79a4bfaebea2e75122f3268810f083b4507ef))
* **core:** perform kernel effects, run inline reactions and accept asynchronous commands ([ae4102c](https://github.com/JensPenneman/keelwerk/commit/ae4102cc7a6a682dcc7bd95ae95c9ddfd0cc5fe1))
* **core:** record decisions and chain events with hashes and hybrid clocks ([ff88186](https://github.com/JensPenneman/keelwerk/commit/ff8818683364ed48eb6bf121ba07a8d5bc12fc50))
* **core:** refresh the ledger's head entry from the sources ([30ce13f](https://github.com/JensPenneman/keelwerk/commit/30ce13fb62679aa3e0e407ae9b145451b1419a03))
* **core:** run admission rules and rate buckets at admit ([2c41092](https://github.com/JensPenneman/keelwerk/commit/2c41092367d02ade97e2ccadd9a6ec8ed19c2b1a))
* **core:** scaffold the second-milestone packages and registration points ([4d1ad45](https://github.com/JensPenneman/keelwerk/commit/4d1ad453f585c0740ec589bb7d2bf5261baa7b94))
* **core:** seal credentials and answer secret requests in the kernel ([4284e27](https://github.com/JensPenneman/keelwerk/commit/4284e27dc7464ddf07bf9d7bb8bbca04f097af05))
* **core:** seal personal fields under the data subject's key ([6072cbf](https://github.com/JensPenneman/keelwerk/commit/6072cbf94f99086843930be270bef97c106882ee))
* **core:** serve the generated entity actions with state tokens and the disclosure rule ([64167e3](https://github.com/JensPenneman/keelwerk/commit/64167e3b27f9dc485ba59defaeca867b9f5c199e))
* **data:** add the framework tables and their row-level security ([619f2ee](https://github.com/JensPenneman/keelwerk/commit/619f2ee7a935d648c73dbda2a71ee630f11a4b45))
* **data:** add the in-memory adapter ([dcf47e4](https://github.com/JensPenneman/keelwerk/commit/dcf47e470d4029fe61a105153996779a0d20966f))
* **data:** add the migration planner and schema operations ([ae52709](https://github.com/JensPenneman/keelwerk/commit/ae52709df3510940d8460f7f37ec47caf58cc546))
* **data:** add the sql event store, the commit tail and job enqueue ([64ca7d2](https://github.com/JensPenneman/keelwerk/commit/64ca7d2b179b14aad517c073613d2d5518aab94a))
* **data:** add the sql family compilers, codecs and the scoping plugin ([4475110](https://github.com/JensPenneman/keelwerk/commit/447511030a08969e90d8d9a31edf0e12c9e5b558))
* **data:** add the sql unit and the first postgresql stores ([28eb664](https://github.com/JensPenneman/keelwerk/commit/28eb6640d5f9c93a5af28e1235764fdb93a2cee2))
* **data:** add the twelve framework tables as a migration track ([ad2f959](https://github.com/JensPenneman/keelwerk/commit/ad2f95957766d7f70d39356004ef50904184db63))
* **data:** complete the job store with promote, fair take, heartbeat, completion and stats ([2445f26](https://github.com/JensPenneman/keelwerk/commit/2445f26c84aa408708bdf1dde86de8eecb14fcc2))
* **data:** wire pglite as an in-process adapter ([bd2eae2](https://github.com/JensPenneman/keelwerk/commit/bd2eae27ecc4d7a5f2782b2eb68ada82125c5f42))
* **portal:** slice 4, the portal over REST ([cae5d19](https://github.com/JensPenneman/keelwerk/commit/cae5d190fc32e49052005e40d7d81e2d2839131c))
* **portal:** slice 5, the portal from a fresh clone ([f335979](https://github.com/JensPenneman/keelwerk/commit/f335979539a97f772ef88446b616b86e3d0aa57d))
* scaffold every m1 package and the seed types ([f9cbca4](https://github.com/JensPenneman/keelwerk/commit/f9cbca4561d5faab63a5994920f4409f8423ec6b))
* **testing:** add drive, in-memory runs and re-decide ([7d55874](https://github.com/JensPenneman/keelwerk/commit/7d55874922dbc2dae30efcc66016f83faafa29c6))
* **testing:** add the adapter conformance kit and run it on the in-memory adapter ([e5c6b49](https://github.com/JensPenneman/keelwerk/commit/e5c6b49a1e0fca51df803adc084b976957b4542d))
* **testing:** add the harness, the local client and slice 1 ([0db6637](https://github.com/JensPenneman/keelwerk/commit/0db663797aeb54529439ddd8e88689dca8482358))
* **testing:** run slice 2 on PostgreSQL, PGlite and in-memory ([646aed1](https://github.com/JensPenneman/keelwerk/commit/646aed121a622ccf018f4ef0a151c5680f2cd1c7))
* **testing:** start postgresql 18 for integration tests ([f2b3289](https://github.com/JensPenneman/keelwerk/commit/f2b328985280021d9222b8a472859dd86038e1f2))
* **transport-http:** add the http host and the invocation protocol ([d898cb7](https://github.com/JensPenneman/keelwerk/commit/d898cb7c74134353b09375d25cfd29b6fd7c382f))
* **transport-rest:** add the rest transport runtime ([55d8ef0](https://github.com/JensPenneman/keelwerk/commit/55d8ef0003c4c56e34493d1ee7d70841fce51926))
* **transport-rest:** emit the openapi document and check the rest surface ([9041f55](https://github.com/JensPenneman/keelwerk/commit/9041f557f2ad555e19de3b47e7d08ce177a1675d))
* **transport:** slice 3, the transports against the kernel ([17c6474](https://github.com/JensPenneman/keelwerk/commit/17c647465eaa13267592ea162093f63ad2430d0c))
* **type-budgets:** gate the type budgets in ci ([dcc5057](https://github.com/JensPenneman/keelwerk/commit/dcc5057efab8619cf95f05bfb3360b89850922a6))


### Bug Fixes

* **cli:** create the dev and test socket directories with mode 0700 ([65e5ebe](https://github.com/JensPenneman/keelwerk/commit/65e5ebee738c51c5709b049bdb0d3bffeb0d49c6))
* **cli:** fail the dev probe on a stall, not on a slow machine ([556f18a](https://github.com/JensPenneman/keelwerk/commit/556f18a6af2fdc2a19590f49cfb46d6ddd08a671))
* close the code scanning findings ([2ff8bba](https://github.com/JensPenneman/keelwerk/commit/2ff8bba1941e92bda9b01774b941fd6b2ea6fefd))
* **core:** align flag reasons, queue lanes and app policies with the register ([30e21ed](https://github.com/JensPenneman/keelwerk/commit/30e21ed3c82687f0431b1a0871831adf2a54a5aa))
* **core:** give AnyEntity a structural definition ([e98a88a](https://github.com/JensPenneman/keelwerk/commit/e98a88a412dd1cbfd4aefb7275c26e91addc17bd))
* **core:** hand the runtime clock to the data adapters ([da5ab96](https://github.com/JensPenneman/keelwerk/commit/da5ab96124f3d2b4586c606bf3d6ca21285e702a))
* **core:** open the ledger file once ([81e6109](https://github.com/JensPenneman/keelwerk/commit/81e6109ee8790a588e28850ba5aca5e42787f730))
* **core:** refuse any string target on a conditional source ([7588e61](https://github.com/JensPenneman/keelwerk/commit/7588e613998ba1fe4086057e01797b99e6c75f56))
* **core:** shape command output under the caller's read plan ([b738fd5](https://github.com/JensPenneman/keelwerk/commit/b738fd5fba7a3f4443165a0a0b9139b56a4b6c54))
* **core:** take the session cookie's Max-Age from the runtime clock ([66fce70](https://github.com/JensPenneman/keelwerk/commit/66fce7001fc3002b1c1a459781e5e7dff381d4bb))
* **testing:** regenerate the fixture surfaces after the new core error code ([90ad5f3](https://github.com/JensPenneman/keelwerk/commit/90ad5f3a264f1294208883598a1230204ea5b402))


### Performance Improvements

* **core:** load ctx.all members in one query per entity ([704e397](https://github.com/JensPenneman/keelwerk/commit/704e397fe6c19fb45f8ac1813c76a7d661b73468))
* **core:** skip own fields in the app field checks ([634271d](https://github.com/JensPenneman/keelwerk/commit/634271d82d4f34c84c597aff56aa211005904158))


### Documentation

* add the brief for pennestack ([a6bf885](https://github.com/JensPenneman/keelwerk/commit/a6bf8853cd1d432440534e8cfba47f0616b7c08e))
* adopt FSL-1.1-ALv2 and record decisions 20, 25 and 83 to 87 ([b748655](https://github.com/JensPenneman/keelwerk/commit/b74865595142343d73a569cc50bd41facc20d87a))
* apply every decision of the register ([3f1bc8e](https://github.com/JensPenneman/keelwerk/commit/3f1bc8e8024c3540da7a478b1d10f1b1a950f695))
* apply the follow-ups of work packages 01 to 34 to the specification ([b794f67](https://github.com/JensPenneman/keelwerk/commit/b794f67e6c2246ed29727aca9765ee487e2fb362))
* architecture approved, ADRs accepted ([0bc3de2](https://github.com/JensPenneman/keelwerk/commit/0bc3de2ddb9f95c56cb940bd2e57ffa16e24daac))
* brief addendum 3 and the decision register ([1e64556](https://github.com/JensPenneman/keelwerk/commit/1e64556caabd6fd18bb29323d85ba1a2b5af54cf))
* close the m0 deliverables in the roadmap ([b9ab01f](https://github.com/JensPenneman/keelwerk/commit/b9ab01fbd8c1a9bbd055e1ccdb8fa7646ba36665))
* decisions 26 to 48 of 2026-10-27; beta policy; Trail first ([b46ff06](https://github.com/JensPenneman/keelwerk/commit/b46ff0600b7d6ca444d28604b3aa43253214e2d2))
* decisions 49 to 80 recorded; 50a confirmed ([b3be739](https://github.com/JensPenneman/keelwerk/commit/b3be73953d6dfdefaa3abd6e318a270eef1fba91))
* full architecture draft after critique and synthesis ([df59919](https://github.com/JensPenneman/keelwerk/commit/df5991945672a2d684370041c324ab3742b22bab))
* jobs, nodes and autoscaling design; encrypted personal data and queries ([07f0401](https://github.com/JensPenneman/keelwerk/commit/07f04010639707e3946986868841ee357836158f))
* kw_ prefix everywhere, the name is settled, decision 20 status wording ([865f9bb](https://github.com/JensPenneman/keelwerk/commit/865f9bb2d353d453e25fd2bbf3f2481f6b0b8195))
* licensing research and the decisions taken on 2026-10-26 ([9de8574](https://github.com/JensPenneman/keelwerk/commit/9de8574319167f22b1fa433a8964563c7ddac64c))
* mark decisions 144 and 160 as confirmed ([3338f08](https://github.com/JensPenneman/keelwerk/commit/3338f08edfb2b7935eaca59851636bab7b704707))
* merge jobs, nodes, autoscaling and encrypted queries; pure-handlers design ([60ed4d6](https://github.com/JensPenneman/keelwerk/commit/60ed4d66cf34f645424d27a939b552199b9efd01))
* merge the addendum 3 designs and apply the first decisions ([4821460](https://github.com/JensPenneman/keelwerk/commit/482146001b2242a2dc6d75b1eb6f0961935c19a3))
* merge the pure-handlers model as section 7.9 ([45035fb](https://github.com/JensPenneman/keelwerk/commit/45035fb8dc776bd33998dde9919dc7879fef0ef8))
* neutral wording for the review notes ([85470ca](https://github.com/JensPenneman/keelwerk/commit/85470ca804fe9ff8461cb3a514ffccb9eeb75f53))
* pass the logger its message before its fields in the sketch ([61bb731](https://github.com/JensPenneman/keelwerk/commit/61bb7318b50a601340c7b6389511ef412424fe23))
* record the decisions of 2026-11-10 and align the m2 scope ([c8ad21a](https://github.com/JensPenneman/keelwerk/commit/c8ad21a3e6571988c8640f17bab6fd6d3ab38425))
* record the m0 spike results and apply register k2 ([fd4af85](https://github.com/JensPenneman/keelwerk/commit/fd4af85b866c1cf2c08fddb3990683f7b2cc5740))
* record the node 26 re-checks ([e53af21](https://github.com/JensPenneman/keelwerk/commit/e53af21090fd004fdf824b9e7fd4b854f63ab108))
* register marks applied decisions and the editorial items ([e21e13c](https://github.com/JensPenneman/keelwerk/commit/e21e13cc31cca04a2593866c39d7703bc750742b))
* register section P and the M1 follow-ups of work packages 35 to 64 ([527948d](https://github.com/JensPenneman/keelwerk/commit/527948d8a68ca3f3a2fc7175b38b0f1d53358e19))
* research surveys and the core architecture draft ([339b95e](https://github.com/JensPenneman/keelwerk/commit/339b95e467fa9a5c1a57b07f19d051050090a53e))
* the guided tour (overview) and the quick fixes from its review ([69e4c0d](https://github.com/JensPenneman/keelwerk/commit/69e4c0d1b8c07261cb80c726e749afe1cd40405a))
* the project is named keelwerk ([bbdd41d](https://github.com/JensPenneman/keelwerk/commit/bbdd41d5e8908103adcb6cca634c5cbae8355940))
* write the m1 plan's gap decisions into the specification ([109f7a3](https://github.com/JensPenneman/keelwerk/commit/109f7a33290165e3b809f49df9d6e67d469ba647))
