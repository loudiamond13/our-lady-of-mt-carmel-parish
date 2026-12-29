// The page the host shows while a deploy runs. It is one file that loads nothing else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const page = readFileSync(new URL('./app_offline.htm', import.meta.url), 'utf8');
const parish = 'Our Lady of Mt. Carmel Parish';
const sentence = 'We are updating our website. Please try again in a few minutes.';

const inside = (tag) =>
  [...page.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map((match) => match[1].trim());
const style = inside('style').join('\n');
const wide = /@media \(min-width: 768px\) \{([\s\S]*)\}\s*$/.exec(style)?.[1] ?? '';
const narrow = style.replace(/@media[\s\S]*$/, '');

// The declarations of one selector, as name and value.
function rule(css, selector) {
  const body = new RegExp(`(?:^|\\})\\s*${selector}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';
  const pairs = body.split(';').map((line) => line.split(':').map((part) => part.trim()));
  return Object.fromEntries(pairs.filter(([name]) => name));
}

test('the page is English, says its letter set and fits a phone', () => {
  assert.match(page, /^<!doctype html>\n<html lang="en">/);
  assert.match(page, /<meta charset="utf-8">/);
  assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test('one main area holds one heading and one sentence', () => {
  assert.deepEqual(inside('title'), [parish]);
  assert.deepEqual(inside('h1'), [parish]);
  assert.deepEqual(inside('p'), [sentence]);
  const main = inside('main');
  assert.equal(main.length, 1);
  assert.equal(main[0].replaceAll(/\s+/g, ' '), `<h1>${parish}</h1> <p>${sentence}</p>`);
});

test('nothing else is in the file, and it loads nothing', () => {
  const tags = [...page.matchAll(/<\/?([a-z0-9!-]+)/gi)].map((match) => match[1].toLowerCase());
  const used = ['!doctype', 'html', 'head', 'meta', 'title', 'style', 'body', 'main', 'h1', 'p'];
  assert.deepEqual([...new Set(tags)].sort(), used.sort());
  // Quoted values are blanked first, so only names are left, with a value or without.
  const attributes = [...page.matchAll(/<[a-z][^>]*>/gi)].flatMap(([tag]) =>
    [...tag.replaceAll(/"[^"]*"/g, '""').matchAll(/\s([a-z-]+)/gi)].map((match) => match[1]),
  );
  assert.deepEqual(attributes.sort(), ['charset', 'content', 'lang', 'name']);
  assert.doesNotMatch(page, /url\(|@import|:\/\/|http-equiv|www\./i);
});

test('the colors are the tokens of the design', () => {
  const tokens = readFileSync(new URL('../../olmcp.client/src/index.css', import.meta.url), 'utf8');
  const token = (name) => new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(tokens)[1];

  assert.equal(rule(narrow, 'body').background, token('navy'));
  assert.equal(rule(narrow, 'body').color, token('on-navy'));
  assert.equal(rule(narrow, 'h1').color, token('surface'));
  const all = style.match(/#[0-9a-f]{3,8}\b/gi);
  assert.deepEqual([...new Set(all)].sort(), [token('navy'), token('on-navy'), token('surface')].sort());
  assert.doesNotMatch(style, /rgb|hsl|\b(white|black|navy)\b/i);
});

// The letter sizes are in rem, 16 px each, so that they grow with the text size of the reader (to 200%).
test('the sizes are those of the design, for phones and for wider screens', () => {
  const body = rule(narrow, 'body');
  assert.equal(body.margin, '0');
  assert.equal(body.padding, '0 20px');
  assert.equal(body['text-align'], 'center');
  assert.equal(body['font-family'], 'system-ui, sans-serif');
  assert.equal(rule(narrow, 'main')['max-width'], '560px');
  const heading = rule(narrow, 'h1');
  assert.deepEqual(
    [heading['font-size'], heading['font-weight'], heading['line-height'], heading.margin],
    ['2rem', '700', '1.1', '0 0 16px'],
  );
  assert.equal(rule(narrow, 'p')['font-size'], '1.0625rem');
  assert.equal(rule(narrow, 'p').margin, '0');
  assert.equal(rule(wide, 'h1')['font-size'], '2.875rem');
  assert.equal(rule(wide, 'p')['font-size'], '1.1875rem');
});
