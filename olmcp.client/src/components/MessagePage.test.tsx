import '../index.css';

import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { fontsReady, ink, textBody } from '../../test/contract';
import { MessagePage } from './MessagePage';

const sentence = 'A sentence that is long enough to reach the widest that the text below a title may be. '.repeat(3);

function parentOf(element: Element): Element {
  if (!element.parentElement) throw new Error('The element has no parent.');
  return element.parentElement;
}

async function shownAt(width: number) {
  await page.viewport(width, 900);
  const screen = await render(
    <MessagePage
      heading="A heading"
      headingRef={null}
      text={sentence}
      action={<button type="button">An action</button>}
      links={<a href="#there">A link</a>}
    />,
  );
  await fontsReady();
  const heading = screen.getByRole('heading', { level: 1, name: 'A heading' }).element();
  return {
    heading,
    column: parentOf(heading),
    text: screen.getByText('A sentence that is long enough', { exact: false }).element(),
    action: screen.getByRole('button', { name: 'An action' }).element(),
    link: screen.getByRole('link', { name: 'A link' }).element(),
  };
}

const box = (element: Element) => element.getBoundingClientRect();
const style = (element: Element) => getComputedStyle(element);
const px = (value: string) => Number.parseFloat(value);

// "Other public pages" and "Typography" of the UI contract. The column is that of the design: 1240 px with its
// side padding.
for (const size of [
  { width: 390, side: 20, top: 28, bottom: 40, title: 32, line: 36.8, spacing: -0.64, body: 16 },
  { width: 834, side: 32, top: 40, bottom: 56, title: 40, line: 44, spacing: -1.2, body: 17 },
  { width: 1440, side: 124, top: 48, bottom: 64, title: 46, line: 50.6, spacing: -1.38, body: 17 },
]) {
  test(`at ${size.width} px the places are those of the contract`, async () => {
    const parts = await shownAt(size.width);

    expect(box(parts.heading).left).toBeCloseTo(size.side, 0);
    expect(box(parts.heading).top - box(parts.column).top).toBeCloseTo(size.top, 0);
    expect(box(parts.text).top - box(parts.heading).bottom).toBeCloseTo(12, 0);
    expect(box(parts.text).width).toBeCloseTo(Math.min(640, size.width - 2 * size.side), 0);
    expect(box(parts.action).top - box(parts.text).bottom).toBeCloseTo(24, 0);
    expect(box(parts.link).top - box(parts.action).bottom).toBeCloseTo(16, 0);
    expect(box(parts.column).bottom - box(parentOf(parts.link)).bottom).toBeCloseTo(size.bottom, 0);
  });

  test(`at ${size.width} px the letters are those of the contract`, async () => {
    const { heading, text } = await shownAt(size.width);

    expect(style(heading).fontFamily).toContain('Red Hat Display');
    expect(style(heading).fontWeight).toBe('700');
    expect(style(heading).color).toBe(ink);
    expect(px(style(heading).fontSize)).toBe(size.title);
    expect(px(style(heading).lineHeight)).toBeCloseTo(size.line, 1);
    expect(px(style(heading).letterSpacing)).toBeCloseTo(size.spacing, 2);
    expect(style(text).fontFamily).toContain('Red Hat Text');
    expect(style(text).color).toBe(textBody);
    expect(px(style(text).fontSize)).toBe(size.body);
    expect(px(style(text).lineHeight)).toBeCloseTo(size.body * 1.5, 1);
  });
}

test('the column stays 1240 px wide on a narrower desktop too, with 24 px at its sides', async () => {
  const { heading } = await shownAt(1280);

  expect(box(heading).left).toBeCloseTo(44, 0);
  expect(box(heading).width).toBeCloseTo(1192, 0);
});

test('with text at 200% a long word wraps and nothing runs off a narrow screen', async () => {
  await page.viewport(320, 640);
  document.documentElement.style.fontSize = '200%';

  const screen = await render(<MessagePage heading="Supercalifragilistic" headingRef={null} text="A sentence." />);
  await fontsReady();
  const heading = screen.getByRole('heading').element();

  expect(heading.scrollWidth).toBeLessThanOrEqual(heading.clientWidth);
  document.documentElement.style.fontSize = '';
});

test('a message with a heading and a sentence has nothing else', async () => {
  const screen = await render(<MessagePage heading="A heading" headingRef={null} text="A sentence." />);
  const column = parentOf(screen.getByRole('heading').element());

  expect(column.children).toHaveLength(2);
});

test('the heading takes focus from code', async () => {
  let heading: HTMLHeadingElement | null = null;
  const screen = await render(
    <MessagePage
      heading="A heading"
      headingRef={(element) => {
        heading = element;
      }}
      text="A sentence."
    />,
  );

  (heading as HTMLHeadingElement | null)?.focus();

  await expect.element(screen.getByRole('heading')).toHaveFocus();
});
