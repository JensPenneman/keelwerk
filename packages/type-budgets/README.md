# @keelwerk/type-budgets

The type-budget benchmark of keelwerk: it counts the TypeScript type instantiations that `defineApp` costs, and fails when the count grows past its recorded baseline.

<!-- src: packages/type-budgets/src/compose-app.bench.ts:1-5 -->

## What it is for

The package holds one benchmark file, `src/compose-app.bench.ts`, written with `@ark/attest`, with four benches: the instantiations of `defineApp` over 3 modules and over 25 modules, each also with an execution override. Each module requires the modules before it, at most two. The package exports only its `version`.

<!-- src: packages/type-budgets/src/compose-app.bench.ts:1-2, packages/type-budgets/src/compose-app.bench.ts:533-567, packages/type-budgets/src/index.ts:1, packages/type-budgets/src/version.ts:1 -->

The budget gate of the whole repository is not in this package. It is `scripts/type-budgets/run-budgets.ts`, which builds synthetic workspaces in a temporary directory, measures them and the recorded apps, and checks each count against `scripts/type-budgets/budgets.json`.

<!-- src: scripts/type-budgets/run-budgets.ts:1-4, scripts/type-budgets/run-budgets.ts:18-19, scripts/type-budgets/run-budgets.ts:51 -->

## How it runs

- `pnpm bench:types` runs the benchmark of this package. A count more than 15 % above its recorded baseline fails the run.
- `pnpm budgets` runs the gate in `scripts/type-budgets/`. It prints every count and exits 1 when one breaks its budget.

<!-- src: package.json:21, packages/type-budgets/package.json:31, packages/type-budgets/src/compose-app.bench.ts:3-5, scripts/type-budgets/run-budgets.ts:1-4, package.json:20 -->

The package's own tests run through the root `pnpm check` and `pnpm test`, which pick up its Vitest configuration. They cover the gate's parts in `scripts/type-budgets/`.

<!-- src: packages/type-budgets/vitest.config.ts:10-14, packages/type-budgets/test/run-budgets.test.ts:1-12, packages/type-budgets/test/evaluate-budgets.test.ts:1-8 -->

## Which check runs it

The CI job `Type budgets` builds the repository and then runs `pnpm budgets` and `pnpm bench:types`, each as step 8. The root `pnpm check` runs the package's tests but neither command.

<!-- src: .github/workflows/ci.yml:199-229, package.json:22 -->
