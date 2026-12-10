import type { Invocation, InvocationSession, LiveFrame, Outcome, StateToken } from '@keelwerk/core';
import { pinnedLiveTimers } from '@keelwerk/testing';
import { context, metrics, type Span } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import {
  InMemorySpanExporter,
  type ReadableSpan,
  SimpleSpanProcessor,
  TracerProvider,
} from '@opentelemetry/sdk-trace';
import { afterEach, describe, expect, it } from 'vitest';
import { createFakeHost } from './support/create-fake-host.ts';
import { createFakeInvoker } from './support/fake-invoker.ts';
import { fakeSession } from './support/fake-session.ts';
import { fakeAction, fakeSurface, stringNode } from './support/fake-surface.ts';
import { postJson } from './support/post-json.ts';
import { realSseCarrier } from './support/real-sse-carrier.ts';
import { useHosts } from './support/use-hosts.ts';

const { setup } = useHosts();

describe('telemetry (16.11)', () => {
  it('opens one server span per request with the route, status and action', async () => {
    const { host, telemetry } = setup();
    await host.fetch(postJson('/_keelwerk/v1/invoke', { action: 'library.echo' }));
    await host.fetch(new Request('https://library.example/_keelwerk/health'));
    expect(telemetry.spans).toHaveLength(2);
    expect(telemetry.spans[0]).toMatchObject({
      name: 'POST /_keelwerk/v1/invoke',
      ended: true,
      attributes: {
        'http.request.method': 'POST',
        'http.route': '/_keelwerk/v1/invoke',
        'http.response.status_code': 200,
        'rpc.system': 'keelwerk',
        'rpc.method': 'library.echo',
        'keelwerk.backend': 'b1',
        'keelwerk.tenant': 't1',
      },
    });
    expect(telemetry.spans[1]?.attributes['http.route']).toBe('/_keelwerk/health');
  });

  it('records duration, active requests and errors', async () => {
    const { host, telemetry } = setup();
    await host.fetch(postJson('/_keelwerk/v1/invoke', { action: 'library.echo' }));
    await host.fetch(postJson('/_keelwerk/v1/invoke', '{'));
    const names = telemetry.measurements.map((m) => m.name);
    expect(names.filter((n) => n === 'http.server.request.duration')).toHaveLength(2);
    expect(names.filter((n) => n === 'http.server.active_requests').map((_, i) => i)).toHaveLength(
      4,
    );
    const errors = telemetry.measurements.filter((m) => m.name === 'keelwerk.transport.errors');
    expect(errors).toHaveLength(1);
    expect(errors[0]?.attributes).toMatchObject({
      kind: 'validation',
      code: 'core.malformed_request',
    });
  });
});

/** The spans a request opens below the host, recorded by a real tracer with a real context manager. */
const exporter = new InMemorySpanExporter();
const provider = new TracerProvider({ spanProcessors: [new SimpleSpanProcessor({ exporter })] });
const tracer = provider.getTracer('keelwerk-test');
const traced = { tracer, meter: metrics.getMeter('keelwerk-test') };

afterEach(() => {
  context.disable();
  exporter.reset();
});

const parentOf = (span: ReadableSpan) => span.parentSpanContext?.spanId;
const named = (name: string) => exporter.getFinishedSpans().filter((span) => span.name === name);
const hosts = () => exporter.getFinishedSpans().filter((span) => /^(GET|POST) /.test(span.name));

/** Starts a span the way the core's invoker does: in the active context. */
async function inSpan<T>(name: string, probe: unknown, work: () => Promise<T>): Promise<T> {
  const span: Span = tracer.startSpan(name, { attributes: { probe: String(probe) } });
  try {
    return await work();
  } finally {
    span.end();
  }
}

/** Resolves for every caller once `count` callers arrived: forces the requests to overlap. */
function meeting(count: number): () => Promise<void> {
  const all = Promise.withResolvers<void>();
  let arrived = 0;
  return () => {
    arrived += 1;
    if (arrived === count) all.resolve();
    return all.promise;
  };
}

describe('the span tree of a request (16.11)', () => {
  const echo = fakeAction('library.echo', { output: stringNode });
  const token = (n: number): StateToken =>
    `v2.0.${n}.00000000.00000000000000000000000000000000` as StateToken;

  function tracedHost(overlap = 1) {
    context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
    const opening = meeting(overlap);
    const invoking = meeting(overlap);
    const base = createFakeInvoker({
      open: () => ({ ok: true as const, value: fakeSession() }),
    });
    const invoker = {
      ...base,
      open: (carrier: { headers?: Readonly<Record<string, string>> }) =>
        inSpan('keelwerk.open', carrier.headers?.['x-probe'], async () => {
          await opening();
          return { ok: true, value: fakeSession() } as Outcome<InvocationSession>;
        }),
      invoke: (invocation: Invocation<{ probe: string; fail?: true }>) =>
        inSpan('keelwerk.invoke', invocation.input.probe, async () => {
          await invoking();
          if (invocation.input.fail === true) throw new Error('boom');
          return { ok: true, value: 'done' };
        }),
    } as unknown as typeof base;
    const made = createFakeHost(
      {},
      { invoker, surface: fakeSurface([echo]), deps: { telemetry: traced } },
    );
    const call = (probe: string, headers: Record<string, string> = {}, fail?: true) =>
      made.host.fetch(
        postJson(
          '/_keelwerk/v1/invoke',
          { action: 'library.echo', input: { probe, ...(fail && { fail }) } },
          { 'x-probe': probe, ...headers },
        ),
      );
    return { ...made, call };
  }

  it('hangs the spans of each of two overlapping requests under that request own host span', async () => {
    const { call } = tracedHost(2);
    await Promise.all([call('a'), call('b')]);
    await provider.forceFlush();
    expect(hosts()).toHaveLength(2);
    for (const host of hosts()) {
      const below = exporter
        .getFinishedSpans()
        .filter((span) => parentOf(span) === host.spanContext().spanId);
      expect(below.map((span) => span.name).sort()).toEqual(['keelwerk.invoke', 'keelwerk.open']);
      expect(new Set(below.map((span) => span.attributes.probe)).size).toBe(1);
      expect(below.every((span) => span.spanContext().traceId === host.spanContext().traceId)).toBe(
        true,
      );
    }
    expect(new Set(hosts().map((host) => host.spanContext().traceId)).size).toBe(2);
    expect(new Set(named('keelwerk.invoke').map((span) => span.attributes.probe))).toEqual(
      new Set(['a', 'b']),
    );
  });

  it('continues the trace of an incoming traceparent', async () => {
    const { call } = tracedHost();
    const traceId = '0af7651916cd43dd8448eb211c80319c';
    const remote = 'b7ad6b7169203331';
    await call('a', { traceparent: `00-${traceId}-${remote}-01` });
    await provider.forceFlush();
    const [host] = hosts();
    expect(host?.spanContext().traceId).toBe(traceId);
    expect(parentOf(host as ReadableSpan)).toBe(remote);
    expect(named('keelwerk.open')[0]?.spanContext().traceId).toBe(traceId);
    expect(parentOf(named('keelwerk.open')[0] as ReadableSpan)).toBe(host?.spanContext().spanId);
    expect(host?.parentSpanContext?.isRemote).toBe(true);
  });

  it('keeps the host span as the parent when the request fails', async () => {
    const { call } = tracedHost();
    const response = await call('a', {}, true);
    expect(response.status).toBe(500);
    await provider.forceFlush();
    const [host] = hosts();
    expect(host?.attributes['http.response.status_code']).toBe(500);
    expect(parentOf(named('keelwerk.invoke')[0] as ReadableSpan)).toBe(host?.spanContext().spanId);
  });

  it('keeps the host span as the parent of a span a stream opens after the response left', async () => {
    context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
    const frames = (): AsyncIterable<LiveFrame<unknown>> =>
      (async function* () {
        yield { control: 'head', state: token(1) } as const;
        const unit = tracer.startSpan('keelwerk.unit');
        unit.end();
        yield { event: 'item', state: token(2) };
        await new Promise(() => undefined);
      })();
    const base = createFakeInvoker({
      open: () => ({ ok: true as const, value: fakeSession() }),
    });
    const clock = { now: () => Temporal.Instant.from('2026-11-11T12:00:00Z') };
    const { host } = createFakeHost(
      {},
      {
        invoker: { ...base, subscribe: frames } as unknown as typeof base,
        surface: fakeSurface([
          fakeAction('loans.loanEvents', { kind: 'subscription', output: stringNode }),
        ]),
        deps: {
          telemetry: traced,
          liveCarrier: () => realSseCarrier(),
          clock,
          timers: pinnedLiveTimers(clock),
        },
      },
    );
    const response = await host.fetch(
      new Request('https://library.example/_keelwerk/v1/subscribe?action=loans.loanEvents'),
    );
    const reader = response.body?.getReader();
    let text = '';
    while (!text.includes('item') && reader !== undefined) {
      const chunk = await reader.read();
      if (chunk.done) break;
      text += new TextDecoder().decode(chunk.value);
    }
    await reader?.cancel();
    await provider.forceFlush();
    expect(text).toContain('item');
    const unit = named('keelwerk.unit')[0] as ReadableSpan;
    expect(hosts()).toHaveLength(1);
    expect(parentOf(unit)).toBe(hosts()[0]?.spanContext().spanId);
  });
});
