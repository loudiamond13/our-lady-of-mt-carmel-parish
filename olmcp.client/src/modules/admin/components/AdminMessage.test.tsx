import '../../../index.css';

import axe from 'axe-core';
import { useRef } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { Button } from '@/ui/Button';

import * as c from '../../../../test/contract';
import { AdminLoadMessage, AdminMessage } from './AdminMessage';

const words = 'Check your connection and try again.';

function Shown({ Message, action }: { Message: typeof AdminMessage; action: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <main className="bg-page-admin">
      <Message
        heading="This page could not load."
        headingRef={heading}
        text={words}
        action={
          action && (
            <Button look="main" className="w-full md:w-auto">
              Try again
            </Button>
          )
        }
      />
    </main>
  );
}

beforeEach(() => {
  document.title = 'Before the first page';
});

async function open(width: number, { action = true, Message = AdminMessage, address = '/admin' } = {}) {
  await page.viewport(width, 900);
  const router = createMemoryRouter([{ path: '*', element: <Shown Message={Message} action={action} /> }], {
    initialEntries: [address],
  });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const heading = screen.getByRole('heading', { level: 1, name: 'This page could not load.' }).element();
  const text = screen.getByText(words).element();
  const button = () => screen.getByRole('button', { name: 'Try again' }).element();
  return { screen, heading, text, panel: text.parentElement!, button };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();

test.for([390, 834, 1440])('at %i px one heading of 34 px, and the words in a white panel', async (width) => {
  const { screen, heading, text, panel, button } = await open(width);

  expect(screen.container.querySelectorAll('h1')).toHaveLength(1);
  expect([style(heading).fontSize, style(heading).fontWeight]).toEqual(['34px', '700']);
  const s = style(panel);
  expect([s.backgroundColor, s.borderTopWidth, s.borderTopColor]).toEqual([c.white, '1px', c.borderPanel]);
  expect([s.borderRadius, s.padding]).toEqual(['18px', '24px']);
  expect([style(text).fontSize, style(text).color]).toEqual(['16px', c.textBody]);
  expect(panel.contains(button())).toBe(true);
  expect(box(button()).top - box(text).bottom).toBe(24);
});

test.for([390, 834, 1440])('at %i px the button is the main one, with a blue ring', async (width) => {
  const { heading, button } = await open(width);
  // An earlier test can leave the pointer where the button is.
  await userEvent.hover(heading);
  const s = style(button());

  expect([s.backgroundColor, s.color, s.borderRadius]).toEqual([c.primary, c.white, '10px']);
  expect([s.fontSize, s.fontWeight]).toEqual(['15px', '600']);
  expect(box(button()).height).toBeGreaterThanOrEqual(44);
  expect(s.getPropertyValue('--focus-color')).toBe('#2446e0');
});

test('on a phone the heading is white on a navy band, with a gold ring, and the button fills the panel', async () => {
  const { heading, panel, button } = await open(390);
  const band = heading.parentElement!;

  expect(style(heading).color).toBe(c.white);
  expect(style(band).backgroundColor).toBe(c.navy);
  expect(style(heading).getPropertyValue('--focus-color')).toBe('#ffc857');
  expect([box(band).left, box(band).width, style(band).padding]).toEqual([0, 390, '26px 20px 20px']);
  expect(box(panel).top - box(band).bottom).toBe(28);
  expect([box(panel).left, box(panel).right]).toEqual([20, 370]);
  // The panel less its border and padding.
  expect(box(button()).width).toBe(box(panel).width - 50);
});

test.for([834, 1440])(
  'at %i px the heading is dark at the top, and the button is as wide as its words',
  async (width) => {
    const { heading, panel, button } = await open(width);

    expect(style(heading).color).toBe(c.ink);
    expect(style(heading).getPropertyValue('--focus-color')).toBe('#2446e0');
    expect(box(heading).top).toBe(0);
    expect(box(panel).top - box(heading).bottom).toBe(26);
    expect([box(panel).left, box(panel).width]).toEqual([0, width]);
    expect(box(button()).left - box(panel).left).toBe(25);
    expect(style(button()).paddingLeft).toBe('20px');
    expect(style(button()).paddingRight).toBe('20px');
    expect(box(button()).width).toBeLessThan(130);
  },
);

test('without a button the panel is about 74 px high', async () => {
  const { panel } = await open(1440, { action: false });

  expect(box(panel).height).toBe(74);
  expect(panel.children).toHaveLength(1);
});

// The margins and the padding of the panel stay as they are, so that the words get the room.
test('on a narrow phone with text at 200% every word stays inside, with room to spare', async () => {
  document.documentElement.style.fontSize = '200%';
  const { text, panel, button } = await open(320);

  expect([...c.wordsOutside(text), ...c.wordsOutside(button())]).toEqual([]);
  expect([box(panel).left, box(panel).right, style(panel).padding]).toEqual([20, 300, '24px']);
  expect(style(button()).paddingLeft).toBe('20px');
  document.documentElement.style.fontSize = '';
});

test('the heading takes focus from code and Tab passes it by', async () => {
  const { heading } = await open(1440);

  heading.focus();

  expect(document.activeElement).toBe(heading);
  expect(heading.tabIndex).toBe(-1);
});

test('it leaves the title of the tab alone', async () => {
  await open(1440, { address: '/admin/mass-schedule' });

  expect(document.title).toBe('Before the first page');
});

// The contract: the tab keeps the name of the page that could not load.
test('for the load error, the tab takes the name of the page at this address', async () => {
  await open(1440, { Message: AdminLoadMessage, address: '/admin/mass-schedule' });

  await expect.poll(() => document.title).toBe('Mass Schedule | OLMC Admin');
});

test('axe finds nothing', async () => {
  await open(390);

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});
