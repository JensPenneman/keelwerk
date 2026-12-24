import { describe, expect, it, vi } from 'vitest';
import { errors } from '../errors/errors.ts';
import type { EventWorker } from '../events/event-worker.ts';
import type { CommandRun, CommandRunner } from '../invoker/command-runner.ts';
import { answerConsumerCommands } from './answer-consumer-commands.ts';

const input = {
  consumer: 'mail',
  namespace: 'ns-1',
  scopeId: 'scope-1',
  streamType: 'accounts.profile',
  streamId: 's1',
};

function run(ref: string): CommandRun {
  return { action: { ref }, input, invocation: {} } as unknown as CommandRun;
}

function worker(unpark?: EventWorker['unpark']): EventWorker {
  return {
    kind: 'eventWorker',
    provides: [],
    runs: [],
    ...(unpark ? { unpark } : {}),
  } as unknown as EventWorker;
}

const runner: CommandRunner = () => Promise.reject(new Error('the runner must not run'));
const noMessage = 'This process runs no consumers';

describe('answerConsumerCommands', () => {
  it('core.unparkStream answers replayedFrom from the worker that runs the consumer', async () => {
    const unpark = vi.fn(() => Promise.resolve(42n as never));
    const answer = await answerConsumerCommands(runner, [worker(), worker(unpark)])(
      run('core.unparkStream'),
    );
    expect(answer).toEqual({ output: { replayedFrom: '42' } });
    expect(unpark).toHaveBeenCalledWith('mail', 'ns-1', 'scope-1', {
      type: 'accounts.profile',
      id: 's1',
    });
  });

  it('a worker that answers not_found passes to the next; when every one does, not_found is thrown', async () => {
    const missing = vi.fn(() => Promise.reject(errors.not_found('none here')));
    const found = vi.fn(() => Promise.resolve(5n as never));
    const answer = await answerConsumerCommands(runner, [worker(missing), worker(found)])(
      run('core.unparkStream'),
    );
    expect(answer).toEqual({ output: { replayedFrom: '5' } });
    expect(missing).toHaveBeenCalledTimes(1);
    await expect(
      answerConsumerCommands(runner, [worker(missing), worker(missing)])(run('core.unparkStream')),
    ).rejects.toMatchObject({ code: 'core.not_found' });
    expect(missing).toHaveBeenCalledTimes(3);
  });

  it('another error of a worker is thrown at once and the next worker is not asked', async () => {
    const broken = vi.fn(() => Promise.reject(errors.unavailable('store down')));
    const next = vi.fn(() => Promise.resolve(1n as never));
    await expect(
      answerConsumerCommands(runner, [worker(broken), worker(next)])(run('core.unparkStream')),
    ).rejects.toMatchObject({ code: 'core.unavailable', message: 'store down' });
    expect(next).not.toHaveBeenCalled();
  });

  it('no worker offers unpark: unavailable', async () => {
    await expect(
      answerConsumerCommands(runner, [worker(), worker()])(run('core.unparkStream')),
    ).rejects.toMatchObject({
      code: 'core.unavailable',
      message: expect.stringContaining(noMessage),
    });
  });

  it('a null position answers replayedFrom null', async () => {
    const answer = await answerConsumerCommands(runner, [worker(() => Promise.resolve(null))])(
      run('core.unparkStream'),
    );
    expect(answer).toEqual({ output: { replayedFrom: null } });
  });

  it('another command goes to the runner untouched', async () => {
    const other = run('core.pauseQueue');
    const seen = vi.fn((r: CommandRun) => Promise.resolve({ output: r }));
    const answer = await answerConsumerCommands(seen, [])(other);
    expect(seen).toHaveBeenCalledWith(other);
    expect(answer.output).toBe(other);
  });
});
