import '../index.css';

import { act } from 'react';
import { beforeEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { announce, Announcer } from './Announcer';

const say = (...messages: string[]) => act(() => messages.forEach(announce));

beforeEach(() => say(''));

async function open() {
  const screen = await render(<Announcer />);
  const line = screen.getByRole('status');
  const texts = () => Array.from(line.element().children, (child) => child.textContent);
  return { screen, line, texts };
}

test('one polite line is on the page from the start, empty and out of sight', async () => {
  const app = await open();
  const line = app.line.element();

  expect(app.screen.getByRole('status').elements()).toHaveLength(1);
  expect(line.textContent).toBe('');
  expect(getComputedStyle(line).clipPath).toBe('inset(50%)');
});

test('a message goes into the line that was already there', async () => {
  const app = await open();
  const line = app.line.element();

  await say('Loading.');

  expect(app.line.element()).toBe(line);
  expect(app.texts()).toEqual(['Loading.']);
});

test('the same message twice is said twice', async () => {
  const app = await open();
  await say('Loading.');
  const first = app.line.element().firstElementChild;

  await say('Loading.');

  // A new part in the line is what a screen reader reads out.
  expect(app.line.element().firstElementChild).not.toBe(first);
  expect(app.texts()).toEqual(['Loading.']);
});

test('an empty message clears the line', async () => {
  const app = await open();
  await say('Loading.');

  await say('');

  expect(app.texts()).toEqual([]);
});

test('two messages close together are said in order, and the newest stays', async () => {
  const app = await open();

  await say('Saved.', 'Loading.');
  expect(app.texts()).toEqual(['Saved.', 'Loading.']);

  await say('Done.');
  expect(app.texts()).toEqual(['Done.']);
});
