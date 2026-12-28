import '../index.css';

import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { Button } from './Button';
import { Panel } from './Panel';

test('it is white, with the border and radius of the contract, and no shadow', async () => {
  const screen = await render(<Panel data-testid="panel">Words</Panel>);
  const style = getComputedStyle(screen.getByTestId('panel').element());

  expect(style.backgroundColor).toBe(c.white);
  expect([style.borderTopWidth, style.borderTopStyle, style.borderTopColor]).toEqual(['1px', 'solid', c.borderPanel]);
  expect(style.borderRadius).toBe('18px');
  expect(style.boxShadow).toBe('none');
});

test.for([
  { padding: undefined, pixels: '24px' },
  { padding: 24, pixels: '24px' },
  { padding: 32, pixels: '32px' },
] as const)('padding $padding gives $pixels', async ({ padding, pixels }) => {
  const screen = await render(
    <Panel data-testid="panel" padding={padding}>
      Words
    </Panel>,
  );

  expect(getComputedStyle(screen.getByTestId('panel').element()).padding).toBe(pixels);
});

test('on a navy surface its words and focus ring are those of a light surface', async () => {
  const screen = await render(
    <div className="surface-navy text-surface bg-navy">
      <Panel data-testid="panel" className="mt-6">
        <Button look="main">Press</Button>
      </Panel>
    </div>,
  );
  const panel = screen.getByTestId('panel').element();

  await userEvent.tab();

  expect(getComputedStyle(panel).color).toBe(c.textBody);
  expect(getComputedStyle(panel).marginTop).toBe('24px');
  expect(getComputedStyle(screen.getByRole('button').element()).outlineColor).toBe(c.primary);
});
