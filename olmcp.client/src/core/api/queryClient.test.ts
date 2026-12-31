import { focusManager, MutationObserver, onlineManager, QueryObserver } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { queryClient } from './queryClient';

const queryKey = ['stand-in'];
const read = vi.fn<() => Promise<string>>();

const stops: (() => void)[] = [];

// What a page does when it shows the data.
function show() {
  const observer = new QueryObserver(queryClient, { queryKey, queryFn: read });
  stops.push(observer.subscribe(() => {}));
  return observer;
}

async function failed(observer: ReturnType<typeof show>) {
  await expect.poll(() => observer.getCurrentResult().status).toBe('error');
}

// Another page part, shown after the first and set to read again each time. Once it did, the first had its turn.
async function witness() {
  const readAgain = vi.fn<() => Promise<string>>().mockResolvedValue('there');
  const always = { refetchOnReconnect: 'always', refetchOnWindowFocus: 'always' } as const;
  const observer = new QueryObserver(queryClient, { queryKey: ['witness'], queryFn: readAgain, ...always });
  stops.push(observer.subscribe(() => {}));
  await expect.poll(() => observer.getCurrentResult().fetchStatus).toBe('idle');
  return () => expect.poll(() => readAgain.mock.calls.length).toBe(2);
}

beforeEach(() => {
  read.mockReset().mockRejectedValue(new Error('gone'));
  queryClient.mount();
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  queryClient.unmount();
  queryClient.clear();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
});

test('a failed read is not tried again', async () => {
  const observer = show();

  await failed(observer);

  expect(read).toHaveBeenCalledOnce();
});

test('offline, a read runs and fails instead of waiting', async () => {
  onlineManager.setOnline(false);
  const observer = show();

  await failed(observer);

  expect(read).toHaveBeenCalledOnce();
  expect(observer.getCurrentResult().fetchStatus).toBe('idle');
});

test('coming back online does not read again', async () => {
  const observer = show();
  await failed(observer);
  const itsTurn = await witness();

  onlineManager.setOnline(false);
  onlineManager.setOnline(true);
  await itsTurn();

  expect(read).toHaveBeenCalledOnce();
});

test('coming back to the window does not read again', async () => {
  const observer = show();
  await failed(observer);
  const itsTurn = await witness();

  focusManager.setFocused(false);
  focusManager.setFocused(true);
  await itsTurn();

  expect(read).toHaveBeenCalledOnce();
});

test('a page shown again after a failure does not read again', async () => {
  await failed(show());
  for (const stop of stops.splice(0)) stop();

  const again = show();
  await witness();

  expect(read).toHaveBeenCalledOnce();
  expect(again.getCurrentResult().status).toBe('error');
});

// A save that waited for the connection would be sent later, with no press.
test('offline, a save runs and fails instead of waiting, and is not tried again', async () => {
  onlineManager.setOnline(false);
  const save = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('gone'));
  const observer = new MutationObserver(queryClient, { mutationFn: save });

  observer.mutate().catch(() => {});

  await expect.poll(() => observer.getCurrentResult().status).toBe('error');
  expect(save).toHaveBeenCalledOnce();
});
