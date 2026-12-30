import '../index.css';

import { afterEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { highContrast, systemColor } from '../../test/highContrast';
import { LogoMark } from './LogoMark';

// The logo mark of the UI contract, on a drawing of 44 by 44.
const mountain = '8,32 18,18 23,24 28,16 36,32';
const cross = [
  ['22', '6', '22', '14'],
  ['18', '10', '26', '10'],
];

const looks = [
  { surface: 'navy', lines: c.white, crossColor: c.gold },
  { surface: 'white', lines: c.navy, crossColor: c.primary },
] as const;

async function draw(surface: 'navy' | 'white', size = 'size-11') {
  const screen = await render(<LogoMark surface={surface} size={size} />);
  const svg = screen.container.querySelector('svg')!;
  const circle = svg.querySelector('circle')!;
  const shape = svg.querySelector('polygon')!;
  const strokes = [...svg.querySelectorAll('line')];
  return { svg, circle, shape, strokes };
}

test('it is drawn with the numbers of the contract', async () => {
  const { svg, circle, shape, strokes } = await draw('navy');

  expect(svg.getAttribute('viewBox')).toBe('0 0 44 44');
  expect(['cx', 'cy', 'r'].map((name) => circle.getAttribute(name))).toEqual(['22', '22', '20']);
  expect(shape.getAttribute('points')).toBe(mountain);
  expect(strokes.map((line) => ['x1', 'y1', 'x2', 'y2'].map((name) => line.getAttribute(name)))).toEqual(cross);
  expect(svg.querySelectorAll('*')).toHaveLength(4);
});

test('it is lines only, 2 px wide, and the mountain has round corners', async () => {
  const { circle, shape, strokes } = await draw('navy');

  for (const part of [circle, shape, ...strokes]) {
    expect(getComputedStyle(part).fill).toBe('none');
    expect(getComputedStyle(part).strokeWidth).toBe('2px');
  }
  expect(getComputedStyle(shape).strokeLinejoin).toBe('round');
});

test.for(looks)('on $surface its lines and its cross have their colors', async ({ surface, lines, crossColor }) => {
  const { circle, shape, strokes } = await draw(surface);

  expect([circle, shape].map((part) => getComputedStyle(part).stroke)).toEqual([lines, lines]);
  expect(strokes.map((part) => getComputedStyle(part).stroke)).toEqual([crossColor, crossColor]);
});

test.for([
  { size: 'size-10', px: 40 },
  { size: 'size-11', px: 44 },
  { size: 'size-14', px: 56 },
  { size: 'size-16', px: 64 },
])('it takes the size $size', async ({ size, px }) => {
  const { svg } = await draw('navy', size);
  const box = svg.getBoundingClientRect();

  expect([box.width, box.height]).toEqual([px, px]);
});

test('screen readers skip it, and it ignores the pointer', async () => {
  const { svg } = await draw('navy');

  expect(svg.getAttribute('aria-hidden')).toBe('true');
  expect(getComputedStyle(svg).pointerEvents).toBe('none');
});

afterEach(() => highContrast(false));

test.for(looks)(
  'in high contrast the mark for $surface is drawn in the color of the text (D-359)',
  async ({ surface }) => {
    await highContrast(true);
    const { circle, shape, strokes } = await draw(surface);
    const text = systemColor('CanvasText');

    expect(text).not.toBe(systemColor('Canvas'));
    expect([circle, shape, ...strokes].map((part) => getComputedStyle(part).stroke)).toEqual([text, text, text, text]);
  },
);
