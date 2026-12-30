import '../index.css';

import { beforeEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { announce, Announcer } from './Announcer';

beforeEach(() => announce(''));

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

  announce('Loading.');

  await expect.poll(app.texts).toEqual(['Loading.']);
  expect(app.line.element()).toBe(line);
});

test('the same message twice is said twice', async () => {
  const app = await open();
  announce('Loading.');
  await expect.poll(app.texts).toEqual(['Loading.']);
  const first = app.line.element().firstElementChild;

  announce('Loading.');

  // A new part in the line is what a screen reader reads out.
  await expect.poll(() => app.line.element().firstElementChild === first).toBe(false);
  expect(app.texts()).toEqual(['Loading.']);
});

test('an empty message clears the line', async () => {
  const app = await open();
  announce('Loading.');
  await expect.poll(app.texts).toEqual(['Loading.']);

  announce('');

  await expect.poll(app.texts).toEqual([]);
});

test('a message can be taken back, and the others stay', async () => {
  const app = await open();
  const takeBack = announce('Loading.');
  await expect.poll(app.texts).toEqual(['Loading.']);

  takeBack();
  await expect.poll(app.texts).toEqual([]);

  announce('Saved.');
  const takeSecondBack = announce('Loading.');
  await expect.poll(app.texts).toEqual(['Saved.', 'Loading.']);
  takeSecondBack();
  await expect.poll(app.texts).toEqual(['Saved.']);
});

test('two messages close together are said in order, and the newest stays', async () => {
  const app = await open();

  announce('Saved.');
  announce('Loading.');
  await expect.poll(app.texts).toEqual(['Saved.', 'Loading.']);

  announce('Done.');
  await expect.poll(app.texts).toEqual(['Done.']);
});
