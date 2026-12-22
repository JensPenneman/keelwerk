# @keelwerk/type-budgets

The programs behind the composition-type budgets of keelwerk: what `defineApp` costs in TypeScript type instantiations over 3 and over 25 modules, counted by the budget gate and failed when a count grows past its budget.

<!-- src: packages/type-budgets/test/compose-app-3.ts:1-6, packages/type-budgets/test/compose-app-25.ts:1-2 -->

## What it is for

The package holds the programs that four lines of `scripts/type-budgets/budgets.json` count: `compose-app-3`, `compose-app-25`, `compose-app-3-override` and `compose-app-25-override`. Each program under `test/` is one `defineApp` call over 3 or 25 modules, the override lines with an execution override. The 25 modules are literals in `test/compose-modules.ts`, each requiring the two modules before it. These files are type-checked by `tsconfig.test.json` but are not Vitest tests. The package exports only its `version`.

<!-- src: scripts/type-budgets/budgets.json:107-134, packages/type-budgets/test/compose-modules.ts:1-2, packages/type-budgets/src/index.ts:1, packages/type-budgets/src/version.ts:1 -->

The budget gate of the whole repository is not in this package. It is `scripts/type-budgets/run-budgets.ts`, which builds synthetic workspaces in a temporary directory, measures them and the recorded apps, and checks each count against `scripts/type-budgets/budgets.json`.

<!-- src: scripts/type-budgets/run-budgets.ts:1-4, scripts/type-budgets/run-budgets.ts:26-44 -->

## How it counts

A compose-app line counts what its program adds: the gate counts the program of `include`, subtracts the program of `without` (`test/compose-modules.ts`, the 25 modules alone) and compares the difference with the line's budget. Every count runs `tsc` with `--extendedDiagnostics --checkers 1`, so a count does not depend on how TypeScript 7 splits the files over its checkers.

<!-- src: scripts/type-budgets/measure-app.ts:4-8, scripts/type-budgets/run-counted-tsc.ts:3-8, scripts/type-budgets/evaluate-budgets.ts:49-60 -->

## How it runs

`pnpm budgets` runs the gate in `scripts/type-budgets/`. It prints every count and exits 1 when one breaks its budget.

The package's own tests run through the root `pnpm check` and `pnpm test`, which pick up its Vitest configuration. They cover the gate's parts in `scripts/type-budgets/`.

<!-- src: package.json:20, packages/type-budgets/vitest.config.ts:10-14, packages/type-budgets/test/run-budgets.test.ts:1-12, packages/type-budgets/test/measure-app.test.ts:1-8 -->

## Which check runs it

The CI job `Type budgets` builds the repository and then runs `pnpm budgets` as step 8. The root `pnpm check` runs the package's tests but not the gate.

<!-- src: .github/workflows/ci.yml:231-258, package.json:21 -->
