import { describe, expect, test } from 'vitest';
import { gateTransportOf } from './gate-transport-of.ts';
import type { JobCarrier } from './job-carrier.ts';

function jobKeeping(transport: string | null): JobCarrier {
  return { transport } as JobCarrier;
}

describe('gateTransportOf', () => {
  test('a call is judged under the transport it came in on', () => {
    expect(gateTransportOf({ transport: 'http' })).toBe('http');
  });

  test("a job is judged under the transport its carrier keeps, never 'job'", () => {
    expect(gateTransportOf({ transport: 'job', job: jobKeeping('y') })).toBe('y');
    expect(gateTransportOf({ transport: 'job', job: jobKeeping(null) })).toBeNull();
  });
});
