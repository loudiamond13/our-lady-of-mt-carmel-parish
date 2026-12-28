// Checks the finished picture of the share card (D-247, D-289). Reads the file only, so it needs no packages.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { tokens } from '../gates/theme-tokens.mjs';

const file = new URL('../../olmcp.client/public/share-card.png', import.meta.url);
const [width, height, margin] = [1200, 630, 100];
const navy = tokens['--color-navy'].match(/[\da-f]{2}/g).map((part) => parseInt(part, 16));

const picture = () => readFileSync(file);

// The parts of a PNG, each with its name and bytes, and what lies behind the last one.
function parts() {
  const bytes = picture();
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'not a PNG');
  const found = [];
  let at = 8;
  while (at < bytes.length) {
    const length = bytes.readUInt32BE(at);
    const name = bytes.toString('latin1', at + 4, at + 8);
    found.push({ name, data: bytes.subarray(at + 8, at + 8 + length) });
    at += 12 + length;
    if (name === 'IEND') break;
  }
  return { found, rest: bytes.length - at };
}

// Every pixel as [red, green, blue], row by row. Undoes the filter that PNG puts on each row.
function rows() {
  const { found } = parts();
  const head = found[0].data;
  const [depth, type, interlace] = [head[8], head[9], head[12]];
  assert.ok(depth === 8 && (type === 2 || type === 6) && interlace === 0, 'not a plain colour picture');
  const size = type === 2 ? 3 : 4;
  const data = inflateSync(Buffer.concat(found.filter(({ name }) => name === 'IDAT').map(({ data }) => data)));
  const line = head.readUInt32BE(0) * size;
  let above = Buffer.alloc(line);
  return Array.from({ length: head.readUInt32BE(4) }, (_, y) => {
    const start = y * (line + 1);
    const filter = data[start];
    const row = Buffer.from(data.subarray(start + 1, start + 1 + line));
    for (let at = 0; at < line; at++) {
      const left = at < size ? 0 : row[at - size];
      const up = above[at];
      const corner = at < size ? 0 : above[at - size];
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((value) => Math.abs(guess - value));
      const nearest = a <= b && a <= c ? left : b <= c ? up : corner;
      row[at] += [0, left, up, (left + up) >> 1, nearest][filter];
    }
    above = row;
    return Array.from({ length: line / size }, (_, x) => [...row.subarray(x * size, x * size + 3)]);
  });
}

// Where the picture is not plain navy.
function ink() {
  return rows().flatMap((row, y) =>
    row.flatMap((pixel, x) => (pixel.every((value, at) => value === navy[at]) ? [] : [{ x, y, pixel }])),
  );
}

test('it is a PNG of 1200 by 630', () => {
  const [head] = parts().found;
  assert.equal(head?.name, 'IHDR');
  assert.deepEqual([head.data.readUInt32BE(0), head.data.readUInt32BE(4)], [width, height]);
});

test('it is smaller than 100 KB', () => {
  assert.ok(picture().length < 100 * 1024);
});

// A text part could hold the name of a program, a path, a time or an author.
test('it holds the picture only: no text, time or other part', () => {
  const { found, rest } = parts();
  assert.deepEqual([...new Set(found.map(({ name }) => name))], ['IHDR', 'IDAT', 'IEND']);
  assert.equal(rest, 0, 'bytes behind the end');
});

test('it is white writing on navy, and nothing else', () => {
  const marks = ink();
  assert.ok(marks.some(({ pixel }) => pixel.every((value) => value === 255)), 'no white writing');
  // A soft edge lies between navy and white, the same share of the way in each colour.
  for (const { x, y, pixel } of marks) {
    const share = (pixel[0] - navy[0]) / (255 - navy[0]);
    for (const [at, value] of pixel.entries()) {
      assert.ok(Math.abs(value - navy[at] - share * (255 - navy[at])) <= 2, `another colour at ${x}, ${y}: ${pixel}`);
    }
  }
});

test('the name is centered, at least 100 px from each edge', () => {
  const marks = ink();
  assert.ok(marks.length > 0, 'nothing is written');
  const xs = marks.map(({ x }) => x);
  const ys = marks.map(({ y }) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  assert.ok(left >= margin && right < width - margin, `from ${left} to ${right} across`);
  assert.ok(top >= margin && bottom < height - margin, `from ${top} to ${bottom} down`);
  assert.ok(Math.abs((left + right) / 2 - width / 2) <= 6, `off center across: ${left} to ${right}`);
  assert.ok(Math.abs((top + bottom) / 2 - height / 2) <= 15, `off center down: ${top} to ${bottom}`);
});

test('the name stands in two lines', () => {
  const written = [...new Set(ink().map(({ y }) => y))];
  const starts = written.filter((y) => !written.includes(y - 1));
  assert.equal(starts.length, 2, `lines start at ${starts}`);
});
