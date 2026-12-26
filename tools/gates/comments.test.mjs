import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withoutComments } from './comments.mjs';

// Each row is a label, the text and what is left of it.
const rows = [
  ['one comment, with nothing put in its place', 'a<!-- x -->b', 'ab'],
  ['two comments, and the text between them stays', 'a<!-- x -->b<!-- y -->c', 'abc'],
  ['a comment over several lines', 'a<!--\nx\r\ny\n-->b', 'ab'],
  ['a comment with nothing in it', 'a<!---->b', 'ab'],
  ['a start inside a comment', 'a<!-- <!-- x -->b -->', 'ab -->'],
  ['a comment that never ends', 'a<!-- x\ny', 'a<!-- x\ny'],
  ['one that never ends, behind one that does', 'a<!-- x -->b<!-- y', 'ab<!-- y'],
  ['the start mark with a closing bracket alone', 'a<!-->b', 'a<!-->b'],
  ['one dash more before the bracket', 'a<!--->b', 'a<!--->b'],
  ['an end only behind the four characters of the start', 'a<!-->b-->c', 'ac'],
  ['no comment', 'a --> b', 'a --> b'],
  ['an empty text', '', ''],
  ['pieces that form a new start mark', '<!<!-- x -->-- y -->', '<!-- y -->'],
];

test('comments are taken out of a text', () => {
  for (const [label, text, left] of rows) assert.equal(withoutComments(text), left, label);
});
