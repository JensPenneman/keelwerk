import { expect, test } from 'vitest';
import { trustedPublishProblems } from '../trusted-publish-problems.ts';

const attestations = {
  provenance: { predicateType: 'https://slsa.dev/provenance/v1' },
};
// The shape of a version that came through the pipeline, and of one that was published by hand.
const pipeline = {
  version: '0.3.0',
  _npmUser: {
    name: 'GitHub Actions',
    approver: { name: 'someone' },
    trustedPublisher: { id: 'github', oidcConfigId: 'oidc:00000000-0000-0000-0000-000000000000' },
  },
  dist: { attestations },
};
const byHand = {
  version: '0.2.0',
  _npmUser: { name: 'someone', approver: { name: 'someone' } },
  dist: { attestations },
};

/** A fetch that answers every request with `body` and keeps the requests. */
function answering(status: number, body: object) {
  const seen: { url: string; headers: Headers }[] = [];
  const get = ((url: string, init?: RequestInit) => {
    seen.push({ url, headers: new Headers(init?.headers) });
    return Promise.resolve(Response.json(body, { status }));
  }) as typeof fetch;
  return { get, seen };
}

test('a record of the pipeline passes and one published by hand names what is missing', async () => {
  expect(await trustedPublishProblems('@x/a', '0.3.0', answering(200, pipeline).get)).toEqual([]);
  expect(await trustedPublishProblems('@x/a', undefined, answering(200, byHand).get)).toEqual([
    'published by someone, not GitHub Actions',
    'no trusted publisher mark',
  ]);
  expect(await trustedPublishProblems('@x/a', '0.3.0', answering(200, byHand).get)).toContain(
    'the record is of 0.2.0',
  );
  const bare = { version: '0.3.0', _npmUser: pipeline._npmUser, dist: {} };
  expect(await trustedPublishProblems('@x/a', '0.3.0', answering(200, bare).get)).toEqual([
    'no provenance',
  ]);
});

test('a version that is not public is named so', async () => {
  const { get } = answering(404, { error: 'not found' });
  expect(await trustedPublishProblems('@x/a', '0.3.0', get)).toEqual([
    'not public: https://registry.npmjs.org/@x%2fa/0.3.0',
  ]);
});

test('every character of the name that the path needs is encoded, not the first one only', async () => {
  const requested = async (name: string) => {
    const { get, seen } = answering(200, pipeline);
    await trustedPublishProblems(name, '0.3.0', get);
    return seen[0]?.url;
  };
  expect(await requested('@x/a/b/c')).toBe('https://registry.npmjs.org/@x%2fa%2fb%2fc/0.3.0');
  expect(await requested('@x/a b?c#d%e')).toBe(
    'https://registry.npmjs.org/@x%2fa%20b%3Fc%23d%25e/0.3.0',
  );
  expect(await requested('plain')).toBe('https://registry.npmjs.org/plain/0.3.0');
});

test('the request is anonymous and asks for the latest version when none is named', async () => {
  const { get, seen } = answering(200, pipeline);
  await trustedPublishProblems('@x/a', undefined, get);
  expect(seen.map((request) => request.url)).toEqual(['https://registry.npmjs.org/@x%2fa/latest']);
  for (const request of seen) {
    expect(request.headers.has('authorization')).toBe(false);
    expect(request.headers.has('cookie')).toBe(false);
  }
});
