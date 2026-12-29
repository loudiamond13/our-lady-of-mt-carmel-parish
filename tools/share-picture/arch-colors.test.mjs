// Checks the drawing in the arch of the welcome area (D-251, D-277).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { tokens } from '../gates/theme-tokens.mjs';

const file = new URL('../../olmcp.client/src/assets/arch.svg', import.meta.url);

// The list of the UI contract, "Arched picture".
const color = (name) => tokens[`--color-${name}`];
const six = ['placeholder-navy', 'ridge-back', 'ridge-middle', 'ridge-middle-facet', 'placeholder-light', 'gold'].map(
  color,
);

// What the file may hold: shapes and their numbers. So no script, style, text, link or name of a program.
const attributes = {
  svg: ['xmlns', 'viewBox', 'width', 'height'],
  rect: ['x', 'y', 'width', 'height', 'fill'],
  circle: ['cx', 'cy', 'r', 'fill'],
  polygon: ['points', 'fill'],
};
const values = {
  xmlns: /^http:\/\/www\.w3\.org\/2000\/svg$/,
  fill: /^#[\da-f]{6}$/,
  points: /^[\d ,]+$/,
  viewBox: /^[\d ]+$/,
};
const number = /^\d+$/;

const text = () => readFileSync(file, 'utf8');
const tags = () => text().match(/<[^>]*>/g) ?? [];

// Each opening tag as its name and attributes.
const elements = () =>
  tags()
    .filter((tag) => !tag.startsWith('</'))
    .map((tag) => ({
      name: /^<([^\s/>]*)/.exec(tag)[1],
      set: Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
    }));
const shapes = () => elements().filter(({ name }) => name !== 'svg');

// The corners of a shape. A circle counts as the box around it.
function corners({ name, set }) {
  if (name === 'polygon') return set.points.split(' ').map((pair) => pair.split(',').map(Number));
  const [x, y, width, height] =
    name === 'rect'
      ? [set.x ?? 0, set.y ?? 0, set.width, set.height].map(Number)
      : [set.cx - set.r, set.cy - set.r, 2 * set.r, 2 * set.r];
  return [
    [x, y],
    [x + width, y],
    [x, y + height],
    [x + width, y + height],
  ];
}

test('it uses only the six colors of the contract', () => {
  const used = shapes().map(({ set }) => set.fill);
  assert.ok(used.length > 0, 'nothing is drawn');
  assert.deepEqual(
    used.filter((fill) => !six.includes(fill)),
    [],
  );
  assert.deepEqual(
    (text().match(/#[\da-fA-F]{3,8}/g) ?? []).filter((found) => !six.includes(found)),
    [],
  );
});

test('it holds shapes and their numbers only', () => {
  const between = text().split(/<[^>]*>/).map((part) => part.trim());
  assert.deepEqual(between.filter(Boolean), [], 'words between the tags');
  for (const tag of tags()) {
    assert.match(tag, /^<(\/(svg)>|(svg|rect|circle|polygon)(\s+[\w:-]+="[^"<>]*")*\s*\/?>)$/);
  }
  for (const { name, set } of elements()) {
    for (const [key, value] of Object.entries(set)) {
      assert.ok(attributes[name].includes(key), `${name} may not have ${key}`);
      assert.match(value, values[key] ?? number, `${name} ${key}`);
    }
  }
});

test('it is smaller than 8 KB', () => {
  assert.ok(readFileSync(file).length < 8 * 1024);
});

test('it is 460 by 600, filled with placeholder-navy', () => {
  const [root, ground] = elements();
  assert.deepEqual(root?.set, { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 460 600', width: '460', height: '600' });
  assert.deepEqual(ground, { name: 'rect', set: { width: '460', height: '600', fill: color('placeholder-navy') } });
});

test('gold is the one star', () => {
  const gold = shapes().filter(({ set }) => set.fill === color('gold'));
  assert.equal(gold.length, 1);
  assert.equal(gold[0].name, 'polygon');
  assert.equal(corners(gold[0]).length, 10);
});

// The arch on each screen: its width, height and round top. The drawing fills it and stays centered.
const arches = [
  { screen: 'desktop', width: 460, height: 600, radius: 230 },
  { screen: 'tablet', width: 300, height: 470, radius: 150 },
  { screen: 'phone', width: 280, height: 350, radius: 140 },
];

function inArch([x, y], { width, height, radius }) {
  const scale = Math.max(width / 460, height / 600);
  const across = x * scale - (460 * scale - width) / 2;
  const down = y * scale - (600 * scale - height) / 2;
  if (across < 0 || across > width || down < 0 || down > height) return false;
  if (down >= radius) return true;
  return Math.hypot(across - radius, down - radius) <= radius;
}

// The church and the star are the shapes in the light color and in gold.
test('the church and the star are in the top half and inside the arch on every screen', () => {
  const marks = shapes().filter(({ set }) => [color('placeholder-light'), color('gold')].includes(set.fill));
  assert.ok(marks.length > 1, 'no church and star');
  for (const point of marks.flatMap(corners)) {
    assert.ok(point[1] <= 300, `${point} is below the top half`);
    for (const arch of arches) assert.ok(inArch(point, arch), `${point} is cut off on ${arch.screen}`);
  }
});
