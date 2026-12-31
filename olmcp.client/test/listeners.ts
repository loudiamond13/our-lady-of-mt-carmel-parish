import { vi } from 'vitest';

/** Counts the listeners added to the watched targets from now on and not removed. vi.restoreAllMocks ends it. */
export function countListeners(watched: (target: unknown) => boolean): () => number {
  const added = vi.spyOn(EventTarget.prototype, 'addEventListener');
  const removed = vi.spyOn(EventTarget.prototype, 'removeEventListener');
  return () => {
    const live = added.mock.calls.map(([type, listener], call) => ({
      target: added.mock.contexts[call],
      type,
      listener,
    }));
    removed.mock.calls.forEach(([type, listener], call) => {
      const target = removed.mock.contexts[call];
      const at = live.findIndex((one) => one.target === target && one.type === type && one.listener === listener);
      if (at >= 0) live.splice(at, 1);
    });
    return live.filter((one) => watched(one.target)).length;
  };
}
