import '../index.css';

import { expect, onTestFinished, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { Ridgeline } from './Ridgeline';
import { ridgelineShapes } from './ridgelineShapes';

// The table "Ridgeline" of the UI contract, word for word, in its order.
const contract = [
  [
    'ridge-back',
    '(0, 190) (140, 120) (230, 160) (420, 90) (560, 170) (735, 20) (900, 170) (1010, 130) (1180, 200) (1330, 120) (1440, 180) (1440, 286) (0, 286)',
  ],
  ['ridge-back-facet', '(735, 20) (900, 170) (820, 210) (760, 130)'],
  ['ridge-back-facet', '(420, 90) (560, 170) (470, 190)'],
  ['ridge-back-facet', '(1330, 120) (1440, 180) (1370, 200)'],
  ['ridge-back-facet', '(140, 120) (230, 160) (170, 180)'],
  [
    'ridge-middle',
    '(0, 240) (180, 190) (330, 230) (520, 165) (690, 235) (860, 180) (1040, 240) (1220, 190) (1440, 235) (1440, 286) (0, 286)',
  ],
  ['ridge-middle-facet', '(520, 165) (690, 235) (580, 250)'],
  ['ridge-middle-facet', '(860, 180) (1040, 240) (920, 252)'],
  ['ridge-middle-facet', '(1220, 190) (1440, 235) (1290, 250)'],
  ['ridge-middle-facet', '(180, 190) (330, 230) (230, 240)'],
  ['page-public', '(0, 262) (260, 238) (480, 266) (760, 234) (1020, 268) (1240, 240) (1440, 262) (1440, 300) (0, 300)'],
] as const;

const fills = {
  'ridge-back': c.ridgeBack,
  'ridge-back-facet': c.ridgeBackFacet,
  'ridge-middle': c.ridgeMiddle,
  'ridge-middle-facet': c.ridgeMiddleFacet,
  'page-public': c.pagePublic,
};

const pairs = (points: string) => [...points.matchAll(/\((\d+), (\d+)\)/g)].map(([, x, y]) => [Number(x), Number(y)]);

async function draw(width: number) {
  await page.viewport(width, 900);
  const screen = await render(<Ridgeline />);
  const box = screen.container.firstElementChild!;
  const svg = [...box.querySelectorAll('svg')].find((drawing) => drawing.checkVisibility())!;
  return { box, svg, shapes: [...svg.querySelectorAll('polygon')] };
}

test('the list of shapes holds the numbers of the contract, in its order', () => {
  expect(ridgelineShapes).toEqual(contract.map(([color, points]) => ({ color, points: pairs(points) })));
});

test('each shape is drawn from the list, with the color of its token', async () => {
  const { svg, shapes } = await draw(1440);

  expect(svg.getAttribute('viewBox')).toBe('0 0 1440 300');
  expect(shapes.map((shape) => shape.getAttribute('points'))).toEqual(
    contract.map(([, points]) =>
      pairs(points)
        .map((pair) => pair.join(','))
        .join(' '),
    ),
  );
  expect(shapes.map((shape) => getComputedStyle(shape).fill)).toEqual(contract.map(([color]) => fills[color]));
  expect(shapes.map((shape) => getComputedStyle(shape).stroke)).toEqual(contract.map(() => 'none'));
});

test.for([
  { width: 320, from: 360, to: 1080, height: 170 },
  { width: 390, from: 360, to: 1080, height: 170 },
  { width: 767, from: 360, to: 1080, height: 170 },
  { width: 768, from: 240, to: 1200, height: 200 },
  { width: 834, from: 240, to: 1200, height: 200 },
  { width: 1279, from: 240, to: 1200, height: 200 },
  { width: 1280, from: 0, to: 1440, height: 250 },
  { width: 1440, from: 0, to: 1440, height: 250 },
  { width: 1920, from: 0, to: 1440, height: 250 },
])('at $width px it is $height px high and shows $from to $to of the drawing', async ({ width, from, to, height }) => {
  const { box, svg, shapes } = await draw(width);
  const seen = box.getBoundingClientRect();
  const whole = svg.getBoundingClientRect();
  const front = shapes.at(-1)!.getBoundingClientRect();
  const [left, , across] = svg.getAttribute('viewBox')!.split(' ').map(Number);

  expect([seen.width, seen.height, whole.width, whole.height]).toEqual([width, height, width, height]);
  expect([left, left! + across!]).toEqual([from, to]);
  // The drawing is stretched to the width: the front layer spans all of it and reaches its foot.
  expect(front.width).toBeCloseTo(whole.width, 0);
  expect(front.bottom).toBeCloseTo(whole.bottom, 0);
  expect(document.documentElement.scrollWidth).toBe(width);
});

// D-330: the height is fixed, so enlarged text does not make the hills taller.
test.for([
  { width: 320, height: 170 },
  { width: 834, height: 200 },
  { width: 1440, height: 250 },
])('at $width px with text at 200% it is still $height px high', async ({ width, height }) => {
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
  document.documentElement.style.fontSize = '200%';

  const { box } = await draw(width);

  expect(box.getBoundingClientRect().height).toBe(height);
});

// Also what is cut off counts for a sideways scroll, so no shape reaches past the screen.
test.for([320, 390, 768, 834, 1440])('at %i px no shape reaches past the sides', async (width) => {
  const { box } = await draw(width);
  const { left, right } = box.getBoundingClientRect();
  const past = [...box.querySelectorAll('svg, polygon')]
    .filter((part) => part.checkVisibility())
    .map((part) => part.getBoundingClientRect())
    .filter((part) => part.left < left - 0.5 || part.right > right + 0.5);

  expect(past).toEqual([]);
});

// The part shown on a phone is cut from the drawing, so the peak between the two cuts stays where it was.
test('a cut shape keeps its points inside the part shown', async () => {
  const { shapes } = await draw(390);
  const back = shapes[0]!.getAttribute('points')!.split(' ');

  expect(back).toContain('735,20');
  // The cut lies on the side from (230, 160) to (420, 90).
  const [across, down] = back[0]!.split(',').map(Number);
  expect(across).toBe(360);
  expect(down).toBeCloseTo(160 - (70 * 130) / 190, 6);
  expect(back.every((point) => Number(point.split(',')[0]) >= 360 && Number(point.split(',')[0]) <= 1080)).toBe(true);
});

test('screen readers skip it, and it ignores the pointer', async () => {
  const { box, svg } = await draw(1440);
  const foot = box.getBoundingClientRect().bottom - 2;

  expect(box.getAttribute('aria-hidden')).toBe('true');
  expect(getComputedStyle(box).pointerEvents).toBe('none');
  expect(svg.contains(document.elementFromPoint(720, foot))).toBe(false);
});

test('it keeps the classes it is given, for its place in a block', async () => {
  const screen = await render(<Ridgeline className="absolute inset-x-0 -bottom-0.5" />);
  const box = screen.container.firstElementChild!;

  expect(getComputedStyle(box).position).toBe('absolute');
  expect(getComputedStyle(box).bottom).toBe('-2px');
});
