import '../index.css';

import { useState, type SubmitEvent } from 'react';
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { Button } from './Button';

const fills = [
  { look: 'main', fill: c.primary },
  { look: 'gold', fill: c.gold },
  { look: 'white', fill: c.white },
  { look: 'outlined', fill: c.clear },
  { look: 'secondary', fill: c.white },
] as const;

function buttonOf(element: Element) {
  if (!(element instanceof HTMLButtonElement)) {
    throw new Error('not a button');
  }
  return element;
}

const sent = () => {
  const spy = vi.fn<() => void>();
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    spy();
  };
  return { spy, onSubmit };
};

test.for(fills)('$look: the button wears its look', async ({ look, fill }) => {
  const screen = await render(<Button look={look}>Press</Button>);
  const button = screen.getByRole('button').element();

  await userEvent.unhover(button);

  expect(c.paint(button).fill).toBe(fill);
});

test('it does not send a form unless asked to', async () => {
  const { spy, onSubmit } = sent();
  const screen = await render(
    <form onSubmit={onSubmit}>
      <Button look="main">Plain</Button>
      <Button look="main" type="submit">
        Send
      </Button>
    </form>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Plain' }));
  expect(spy).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(spy).toHaveBeenCalledOnce();
});

test('a button that is not busy says nothing about it, and keeps the classes it is given', async () => {
  const screen = await render(
    <Button look="main" className="w-full">
      Press
    </Button>,
  );
  const button = screen.getByRole('button').element();

  expect(button.hasAttribute('aria-busy')).toBe(false);
  expect(button.hasAttribute('aria-disabled')).toBe(false);
  expect(button.classList.contains('w-full')).toBe(true);
});

function Worker({ onPress }: { onPress: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      look="main"
      busy={busy}
      onClick={() => {
        setBusy(true);
        onPress();
      }}
    >
      Try again
    </Button>
  );
}

test('a busy button keeps its size and focus, says it is busy, and a second press does nothing', async () => {
  const onPress = vi.fn<() => void>();
  const screen = await render(<Worker onPress={onPress} />);
  const button = buttonOf(screen.getByRole('button').element());
  await c.fontsReady();
  const before = button.getBoundingClientRect();

  button.focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  button.click();

  expect(onPress).toHaveBeenCalledOnce();
  expect(button.getAttribute('aria-disabled')).toBe('true');
  expect(button.disabled).toBe(false);
  expect(document.activeElement).toBe(button);
  const after = button.getBoundingClientRect();
  expect([after.width, after.height]).toEqual([before.width, before.height]);
});

const colors = (element: Element) => {
  const { backgroundColor, color, cursor } = getComputedStyle(element);
  return [backgroundColor, color, cursor];
};

// D-365: the look of a disabled button, also under the pointer.
test.for(['main', 'secondary'] as const)('$0: a busy button is pale with grey words', async (look) => {
  const screen = await render(
    <>
      <Button look={look} busy>
        Working
      </Button>
      <Button look={look} disabled>
        Off
      </Button>
    </>,
  );
  const busy = screen.getByRole('button', { name: 'Working' });
  const off = screen.getByRole('button', { name: 'Off' }).element();

  expect(colors(busy.element())).toEqual(colors(off));
  await userEvent.hover(busy, { force: true });
  expect(busy.element().matches(':hover')).toBe(true);
  expect(colors(busy.element())).toEqual(colors(off));
});

test('a busy submit button does not send its form again, also on Enter in a field', async () => {
  const { spy, onSubmit } = sent();
  const screen = await render(
    <form onSubmit={onSubmit}>
      <input aria-label="Word" />
      <Button look="main" type="submit" busy>
        Send
      </Button>
    </form>,
  );

  buttonOf(screen.getByRole('button').element()).click();
  await userEvent.click(screen.getByRole('textbox'));
  await userEvent.keyboard('{Enter}');

  expect(spy).not.toHaveBeenCalled();
});

test.for(fills)('$look: at least 44 by 44 px, with the text at 200% too', async ({ look }, { onTestFinished }) => {
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
  const screen = await render(<Button look={look}>I</Button>);
  const button = screen.getByRole('button').element();
  await c.fontsReady();

  for (const size of ['100%', '200%']) {
    document.documentElement.style.fontSize = size;
    const box = button.getBoundingClientRect();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('long words wrap on a narrow screen with large text, and nothing is cut off', async ({ onTestFinished }) => {
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
  document.documentElement.style.fontSize = '200%';
  await page.viewport(320, 800);
  const screen = await render(<Button look="gold">See the Mass Times of this week</Button>);
  const button = screen.getByRole('button').element();
  await c.fontsReady();

  expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(320);
  expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
  expect(button.scrollHeight).toBeLessThanOrEqual(button.clientHeight);
});

test.for([
  { surface: 'surface-light', ring: c.primary },
  { surface: 'surface-navy bg-navy', ring: c.gold },
])('keyboard focus shows a ring in the color of $surface', async ({ surface, ring }) => {
  const screen = await render(
    <div className={surface}>
      <Button look="main">Press</Button>
    </div>,
  );
  const button = screen.getByRole('button').element();

  await userEvent.tab();

  expect(document.activeElement).toBe(button);
  const style = getComputedStyle(button);
  expect([style.outlineStyle, style.outlineWidth, style.outlineColor]).toEqual(['solid', '3px', ring]);

  // A press with the pointer shows no ring.
  button.blur();
  await userEvent.click(button);
  expect(getComputedStyle(button).outlineStyle).toBe('none');
});
