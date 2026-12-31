import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { lazyPage } from './lazyPage';

// What the router calls when the page is opened.
const opening = (file: () => Promise<typeof Page>) => () => lazyPage(file).loader();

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
  const loading = opening(answersAfter(14_900))();

  await vi.advanceTimersByTimeAsync(14_900);

  await expect(loading).resolves.toEqual({ Page });
  expect(vi.getTimerCount()).toBe(0);
});

test('at 15 seconds a page counts as failed', async () => {
  const failed = vi.fn<(failure: Error) => void>();
  void opening(neverAnswers)().catch(failed);

  await vi.advanceTimersByTimeAsync(14_999);
  expect(failed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);

  expect(failed).toHaveBeenCalledOnce();
});

// A browser may hand out the same error for a file that failed before. The load error must see each failure.
test('each failure is an error of its own, which keeps what went wrong', async () => {
  const gone = new Error('gone');
  const loading = opening(() => Promise.reject(gone));

  const first: unknown = await loading().catch((failure: unknown) => failure);
  const second: unknown = await loading().catch((failure: unknown) => failure);

  expect(first).toBeInstanceOf(Error);
  expect(first).not.toBe(second);
  expect(first).toHaveProperty('cause', gone);
  expect(vi.getTimerCount()).toBe(0);
});

test('a page file is asked for once for each ask, and never again by itself', async () => {
  const load = vi.fn<() => Promise<typeof Page>>(() => Promise.reject(new Error('gone')));
  const loading = opening(load);
  expect(load).not.toHaveBeenCalled();

  await expect(loading()).rejects.toThrow('The page could not load.');
  await vi.advanceTimersByTimeAsync(120_000);

  expect(load).toHaveBeenCalledOnce();
});
