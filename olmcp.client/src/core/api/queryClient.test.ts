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

// Long enough for a second read to start.
const aMoment = () => new Promise((done) => setTimeout(done, 50));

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

  onlineManager.setOnline(false);
  onlineManager.setOnline(true);
  await aMoment();

  expect(read).toHaveBeenCalledOnce();
});

test('coming back to the window does not read again', async () => {
  const observer = show();
  await failed(observer);

  focusManager.setFocused(false);
  focusManager.setFocused(true);
  await aMoment();

  expect(read).toHaveBeenCalledOnce();
});

test('a page shown again after a failure does not read again', async () => {
  await failed(show());
  for (const stop of stops.splice(0)) stop();

  const again = show();
  await aMoment();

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
