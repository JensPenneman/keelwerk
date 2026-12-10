export function forms(): number {
  const a = globalThis.Date.now(); // expect: plugin/pure-parts
  const b = globalThis.fetch('https://example.com'); // expect: plugin/pure-parts
  const c = globalThis.crypto.randomUUID(); // expect: plugin/pure-parts
  const d = Date(); // expect: plugin/pure-parts
  const now = Date.now; // expect: plugin/pure-parts
  const clock = Temporal.Now; // expect: plugin/pure-parts
  const e = Temporal.Now['instant'](); // expect: plugin/pure-parts, lint/complexity/useLiteralKeys
  const f = globalThis.Temporal.Now.instant(); // expect: plugin/pure-parts
  const g = globalThis.Math.random(); // expect: plugin/pure-parts
  const h = globalThis.performance.now(); // expect: plugin/pure-parts
  globalThis.setTimeout(() => f, 1); // expect: plugin/pure-parts
  globalThis.setInterval(() => g, 1); // expect: plugin/pure-parts
  globalThis.queueMicrotask(() => h); // expect: plugin/pure-parts
  return [a, b, c, d, now(), clock.instant(), e, f, g, h].length;
}
