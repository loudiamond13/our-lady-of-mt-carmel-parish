import '../index.css';

import { expect, test } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { SkeletonBlock, SkeletonLine } from './Skeleton';

const surfaces = [
  { surface: 'page', shape: c.placeholderLight },
  { surface: 'panel', shape: c.divider },
  { surface: 'navy', shape: c.placeholderNavy },
] as const;

const title = 'Our Lady of Mt. Carmel Parish';
const sentence =
  'A Catholic community gathered in faith, prayer and service. Join us for Mass, the sacraments and parish life.';

// The classes of real text on the public pages.
const parts = [
  { part: 'the home heading', words: title, classes: 'font-display text-hero-phone md:text-hero-tablet xl:text-hero' },
  { part: 'a page title', words: title, classes: 'font-display text-title-phone md:text-title-tablet xl:text-title' },
  { part: 'a sentence', words: sentence, classes: 'text-base md:text-page' },
];

const line = () => {
  const found = page.getByTestId('shape').element().firstElementChild;
  if (!found) {
    throw new Error('no shape');
  }
  return found;
};

const fade = (element: Element) => {
  const [animation, ...others] = element.getAnimations();
  if (!animation || others.length > 0) {
    throw new Error('expected one animation');
  }
  return animation;
};

const lessMotion = (value: 'reduce' | '') =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

test.for([320, 768, 1280].flatMap((width) => parts.map((part) => ({ ...part, width }))))(
  'at $width px the skeleton of $part is as high as the words, with a shape on each line',
  async ({ words, classes, width }) => {
    await page.viewport(width, 900);
    const screen = await render(
      <>
        <p data-testid="real" className={classes}>
          {words}
        </p>
        <p data-testid="shape" className={classes}>
          <SkeletonLine surface="page">{words}</SkeletonLine>
        </p>
      </>,
    );
    await c.fontsReady();
    const real = screen.getByTestId('real').element();
    const text = document.createRange();
    text.selectNodeContents(real);
    const lines = [...text.getClientRects()];
    const shapes = [...line().getClientRects()];

    expect(screen.getByTestId('shape').element().getBoundingClientRect().height).toBe(
      real.getBoundingClientRect().height,
    );
    expect(shapes).toHaveLength(lines.length);
    for (const [at, shape] of shapes.entries()) {
      expect(shape.left).toBeCloseTo(lines[at]!.left, 0);
      expect(shape.width).toBeCloseTo(lines[at]!.width, 0);
    }
    // About as tall as the letters, so that two lines never touch (D-367).
    const letters = parseFloat(getComputedStyle(real).fontSize);
    for (const [at, shape] of shapes.entries()) {
      expect(shape.height / letters).toBeGreaterThan(0.7);
      expect(shape.height / letters).toBeLessThan(0.9);
      const above = shapes[at - 1]?.bottom ?? -Infinity;
      expect(shape.top - above).toBeGreaterThanOrEqual(letters * 0.1);
    }
    // On a phone the words must wrap, or this test proves nothing about wrapping.
    expect(lines.length).toBeGreaterThan(width === 320 ? 1 : 0);
  },
);

test('the words of a line are hidden from sight and from screen readers', async () => {
  const screen = await render(
    <h1 data-testid="shape">
      <SkeletonLine surface="page">{title}</SkeletonLine>
    </h1>,
  );

  expect(line().textContent).toBe(title);
  // Hidden, not only clear: clear words are still words to a check of contrast (A11Y-01).
  const words = line().firstElementChild ?? line();
  expect(getComputedStyle(words).visibility).toBe('hidden');
  expect(words.textContent).toBe(title);
  expect(line().getAttribute('aria-hidden')).toBe('true');
  expect(screen.getByRole('heading', { name: title }).elements()).toEqual([]);
});

test.for(surfaces)('on the $surface surface the shapes are $shape', async ({ surface, shape }) => {
  const screen = await render(
    <>
      <p data-testid="shape">
        <SkeletonLine surface={surface}>{title}</SkeletonLine>
      </p>
      <div data-testid="block">
        <SkeletonBlock surface={surface} size="h-11 w-11" radius="rounded-control" />
      </div>
    </>,
  );
  const block = screen.getByTestId('block').element().firstElementChild!;

  expect(getComputedStyle(line()).backgroundColor).toBe(shape);
  expect(getComputedStyle(line()).borderRadius).toBe('6px');
  expect(getComputedStyle(block).backgroundColor).toBe(shape);
  expect(block.getAttribute('aria-hidden')).toBe('true');
});

test.for([
  { size: 'h-11 w-12', radius: 'rounded-control-large', box: [48, 44], corners: '12px' },
  { size: 'h-24 w-24', radius: 'rounded-t-arch', box: [96, 96], corners: '230px 230px 0px 0px' },
])('a block takes the size $size and the radius $radius', async ({ size, radius, box, corners }) => {
  const screen = await render(
    <div data-testid="block">
      <SkeletonBlock surface="page" size={size} radius={radius} />
    </div>,
  );
  const block = screen.getByTestId('block').element().firstElementChild!;
  const found = block.getBoundingClientRect();

  expect([found.width, found.height]).toEqual(box);
  expect(getComputedStyle(block).borderRadius).toBe(corners);
});

test('a shape fades to 55% and back in 1.8 seconds, softly and without end', async () => {
  await render(
    <p data-testid="shape">
      <SkeletonLine surface="page">{title}</SkeletonLine>
    </p>,
  );
  const animation = fade(line());
  const opacityAt = (time: number) => {
    animation.currentTime = time;
    return getComputedStyle(line()).opacity;
  };

  expect(animation.effect!.getTiming()).toMatchObject({ duration: 1800, iterations: Infinity });
  const { effect } = animation;
  const frames = effect instanceof KeyframeEffect ? effect.getKeyframes() : [];
  expect(frames.map((frame) => frame.easing)).toContain('ease-in-out');
  animation.pause();
  expect([opacityAt(0), opacityAt(900), opacityAt(1800)]).toEqual(['1', '0.55', '1']);
});

test('shapes that show at different times fade together', async () => {
  const first = await render(
    <p data-testid="shape">
      <SkeletonLine surface="page">{title}</SkeletonLine>
    </p>,
  );
  // D-385: a fixed wait. The second shape has to start later, or the test shows nothing.
  const shown = Number(document.timeline.currentTime);
  await expect.poll(() => Number(document.timeline.currentTime)).toBeGreaterThan(shown + 100);
  const second = await render(<SkeletonBlock surface="navy" size="h-11 w-11" radius="rounded-control" />);
  const block = second.container.firstElementChild!;
  const inStep = () => [fade(first.container.querySelector('span')!), fade(block)].map((one) => one.startTime);

  await expect.poll(inStep).toEqual([0, 0]);
});

test('with less motion a shape stands still at 100%, and fades in step again after', async ({ onTestFinished }) => {
  onTestFinished(async () => {
    await lessMotion('');
  });
  await lessMotion('reduce');
  await render(
    <p data-testid="shape">
      <SkeletonLine surface="page">{title}</SkeletonLine>
    </p>,
  );

  expect(line().getAnimations()).toEqual([]);
  expect(getComputedStyle(line()).opacity).toBe('1');

  await lessMotion('');
  await expect.poll(() => fade(line()).startTime).toBe(0);
});

// A line takes words only, so a link or button cannot be hidden in one.
// @ts-expect-error words only
const linked = () => <SkeletonLine surface="page">{<a href="/">News</a>}</SkeletonLine>;

test('nothing in a skeleton takes focus', async () => {
  expect(linked).toBeTypeOf('function');
  const screen = await render(
    <>
      <p>
        <SkeletonLine surface="page">{title}</SkeletonLine>
      </p>
      <SkeletonBlock surface="page" size="h-11 w-11" radius="rounded-control" />
      <button type="button">After</button>
    </>,
  );

  await userEvent.tab();

  expect(document.activeElement).toBe(screen.getByRole('button').element());
});
