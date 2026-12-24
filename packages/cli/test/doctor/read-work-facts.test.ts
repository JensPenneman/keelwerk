import { describe, expect, test } from 'vitest';
import { absent } from '../../src/doctor/absent.ts';
import { known } from '../../src/doctor/known.ts';
import { readDeploymentFacts } from '../../src/doctor/read-deployment-facts.ts';
import type { WorkReader } from '../../src/doctor/work-reader.ts';
import { definitionOf } from '../support/deployment-definition-of.ts';
import { input } from '../support/deployment-input-of.ts';

const dead = { namespace: 'main/library', queue: 'mail', dead: 2 };
const parked = {
  counts: [{ namespace: 'main/library', consumer: 'search-index', streams: 3 }],
  more: true,
};
const lease = { namespace: 'main/library', consumer: 'search-index', expiredForMs: 61_000 };

const work: WorkReader = {
  deadLetters: async () => [dead],
  parkedStreams: async () => parked,
  consumerLeases: async () => [lease],
};

describe('the facts read through the work reader', () => {
  test('with a work reader the three facts are known', async () => {
    const facts = await readDeploymentFacts(input(definitionOf(), { work: known(work) }));
    expect(facts.deadLetters).toEqual(known([dead]));
    expect(facts.parkedStreams).toEqual(known(parked));
    expect(facts.consumerLeases).toEqual(known([lease]));
  });

  test('without one they are absent with its reason', async () => {
    const facts = await readDeploymentFacts(
      input(definitionOf(), { work: absent('the placements are embedded', 'nothing to do') }),
    );
    for (const name of ['deadLetters', 'parkedStreams', 'consumerLeases'] as const) {
      expect(facts[name]).toEqual({
        known: false,
        reason: 'the placements are embedded',
        fix: 'nothing to do',
      });
    }
  });

  test('a failing read is absent with the message and the fix', async () => {
    const failing: WorkReader = {
      ...work,
      parkedStreams: async () => {
        throw new Error('main/shop: connection reset');
      },
    };
    const facts = await readDeploymentFacts(input(definitionOf(), { work: known(failing) }));
    expect(facts.parkedStreams).toEqual({
      known: false,
      reason: 'a placement could not be read: main/shop: connection reset',
      fix: 'check that every placement answers at the url of the deployment file, then run doctor again',
    });
    expect(facts.deadLetters).toEqual(known([dead]));
  });
});
