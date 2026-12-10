# @keelwerk/docs-site

The documentation site of keelwerk: a static site that Rspress builds from the Markdown pages of this repository, and the checks that keep those pages true.

<!-- src: packages/docs-site/src/site/site-config.ts:27-50 -->

## What it is for

The site has no pages of its own. It takes the repository's Markdown and nothing else: the root `README.md`, the sections `concepts`, `flows`, `reference`, `guides` and `roadmap` under `docs/`, each package's `README.md` and its `docs/flows/` pages, and the `README.md` of each example app. Nothing under `docs/internal` is a page.

<!-- src: packages/docs-site/src/pages/site-pages.ts:48-52, packages/docs-site/src/pages/docs-sections.ts:6-12 -->

Its code reads the repository's files and builds, from them, the navigation, the links between pages, the Mermaid diagrams and the roadmap timeline.

<!-- src: packages/docs-site/src/pages/site-navigation.ts:47-70, packages/docs-site/src/site/remark-site-links.ts, packages/docs-site/src/site/roadmap-plugin.ts -->

## How it runs

Four scripts in the package, each reached from the root `package.json` by a `docs:` script:

| Root script         | Package script | What it does                                                                 |
| ------------------- | -------------- | ---------------------------------------------------------------------------- |
| `pnpm docs:dev`     | `dev`          | Starts the Rspress development server.                                       |
| `pnpm docs:build`   | `build`        | Builds the site into `dist/`, then runs the checks of the built site.        |
| `pnpm docs:check`   | `check`        | Runs the source checks of the repository, then `build`.                      |
| `pnpm docs:roadmap` | `roadmap`      | Rewrites the roadmap timeline in `docs/roadmap/README.md` (`write-roadmap`). |

<!-- src: package.json:23-26, packages/docs-site/package.json:13-16, packages/docs-site/src/bin/write-roadmap.ts:10-11 -->

The source checks are, in order: categories, old paths, links, content, Mermaid diagrams, the roadmap and the Gantt currency. The checks of the built site are the built pages, off-site loads and the Content-Security-Policy hash.

<!-- src: packages/docs-site/src/bin/check-docs.ts:20-40 -->

The `build` and `check` scripts run each Node process through `src/bin/bounded.ts`, which sets the heap limit of 1024 MB from `src/build-limit.ts`, so a build fails the same way on every host.

<!-- src: packages/docs-site/src/build-limit.ts:9, packages/docs-site/src/bin/bounded.ts:6-24, packages/docs-site/package.json:13-15 -->

The site is served as an image: the build stage of `Dockerfile` runs `pnpm docs:build` on a clean checkout, and the serve stage copies `dist/` into an nginx image that applies `nginx.conf`. `compose.yaml` runs that image read-only, without capabilities, with a memory limit of 64 MB and half a CPU.

<!-- src: packages/docs-site/Dockerfile:3-17, packages/docs-site/compose.yaml:4-25, packages/docs-site/nginx.conf:4-20 -->

## Which check runs it

The CI job `Verify (checks)` runs `pnpm docs:check` in its step "Documentation site (step 2)". The root `pnpm check` does not run it.

<!-- src: .github/workflows/ci.yml:61-63, package.json:22 -->
