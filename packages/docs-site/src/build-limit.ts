/**
 * The one place that bounds the heap of the site build: the heap limit, in megabytes, of every Node
 * process the build starts. `src/bin/bounded.ts` applies it; the scripts of `package.json` (behind
 * `pnpm docs:build` and `pnpm docs:check`) and so the image's build stage run their steps through
 * it, and a test keeps them from going around it. The limit bounds the heap only, not the whole
 * process. The build's heap peak is about a third of it, so a build that outgrows it fails the same
 * way on every host.
 */
export const heapLimitMegabytes = 1024;
