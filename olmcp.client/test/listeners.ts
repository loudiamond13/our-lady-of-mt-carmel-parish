import { vi } from 'vitest';

/** Counts the listeners added to the watched targets from now on and not removed. vi.restoreAllMocks ends it. */
export function countListeners(watched: (target: EventTarget) => boolean): () => number {
  const live: { target: EventTarget; type: string; listener: unknown }[] = [];
  const { addEventListener, removeEventListener } = EventTarget.prototype;
  vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (this: EventTarget, ...call) {
    const [type, listener] = call;
    if (watched(this)) live.push({ target: this, type, listener });
    addEventListener.apply(this, call);
  });
  vi.spyOn(EventTarget.prototype, 'removeEventListener').mockImplementation(function (this: EventTarget, ...call) {
    const [type, listener] = call;
    const at = live.findIndex((one) => one.target === this && one.type === type && one.listener === listener);
    if (at >= 0) live.splice(at, 1);
    removeEventListener.apply(this, call);
  });
  return () => live.length;
}
