import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { lazyPage } from './lazyPage';

const Page = () => null;
const answersAfter = (ms: number) => () => new Promise<typeof Page>((done) => setTimeout(() => done(Page), ms));
const neverAnswers = () => new Promise<typeof Page>(() => {});

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('a page that answers after 14.9 seconds shows, and its timer is gone', async () => {
  const loading = lazyPage(answersAfter(14_900))();

  await vi.advanceTimersByTimeAsync(14_900);

  await expect(loading).resolves.toEqual({ Component: Page });
  expect(vi.getTimerCount()).toBe(0);
});

test('at 15 seconds a page counts as failed', async () => {
  const failed = vi.fn<(failure: Error) => void>();
  void lazyPage(neverAnswers)().catch(failed);

  await vi.advanceTimersByTimeAsync(14_999);
  expect(failed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);

  expect(failed).toHaveBeenCalledOnce();
});

// A browser may hand out the same error for a file that failed before. The load error must see each failure.
test('each failure is an error of its own, which keeps what went wrong', async () => {
  const gone = new Error('gone');
  const loading = lazyPage(() => Promise.reject(gone));

  const first: unknown = await loading().catch((failure: unknown) => failure);
  const second: unknown = await loading().catch((failure: unknown) => failure);

  expect(first).toBeInstanceOf(Error);
  expect(first).not.toBe(second);
  expect((first as Error).cause).toBe(gone);
  expect(vi.getTimerCount()).toBe(0);
});

test('a page file is asked for once for each ask, and never again by itself', async () => {
  const load = vi.fn(() => Promise.reject(new Error('gone')));
  const loading = lazyPage(load);
  expect(load).not.toHaveBeenCalled();

  await expect(loading()).rejects.toThrow();
  await vi.advanceTimersByTimeAsync(120_000);

  expect(load).toHaveBeenCalledOnce();
});
