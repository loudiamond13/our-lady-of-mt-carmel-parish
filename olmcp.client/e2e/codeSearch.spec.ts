import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { searchForCode, type Place } from './support/codeSearch';
import { expect, test } from './support/watch';

// Made up for these tests. It opens nothing, and no app of the run has it.
const planted = 'AAAAABBBBBCCCCCSSSSS';

// A run that is clean: a report, a result folder and the log of an app.
function cleanRun() {
  const folder = mkdtempSync(join(tmpdir(), 'olmcp-search-'));
  const report = join(folder, 'report.json');
  const results = join(folder, 'results');
  const logs = join(folder, 'logs');
  mkdirSync(join(results, 'a-test'), { recursive: true });
  mkdirSync(logs);
  writeFileSync(report, '{"code":"AAAAA"}');
  writeFileSync(join(logs, 'app.log'), 'POST /preview answered 303\n');
  const places: Place[] = [
    { name: 'the report', paths: [report], needed: true },
    { name: 'the result folder', paths: [results], needed: false },
    { name: 'the log of the app', paths: [logs], needed: true },
  ];
  return { folder, report, results, logs, places };
}

let run: ReturnType<typeof cleanRun>;
test.beforeEach(() => {
  run = cleanRun();
});
test.afterEach(() => {
  rmSync(run.folder, { recursive: true, force: true });
});

test('the search finds nothing in a clean run', () => {
  expect(searchForCode(planted, 'a line of output', run.places)).toEqual([]);
});

// As a log, a form, an address and a person would write it.
const written = [
  { form: 'as it is', text: planted },
  { form: 'in small letters with dashes', text: 'aaaaa-bbbbb-ccccc-sssss' },
  { form: 'as a form sends it', text: 'code=aaaaa+bbbbb+ccccc+sssss' },
  { form: 'as an address holds it', text: '?code=AAAAA%20BBBBB%20CCCCC%20SSSSS' },
];

for (const { form, text } of written) {
  test(`the search finds a planted code in the log, ${form}`, () => {
    writeFileSync(join(run.logs, 'app.log'), `GET /news ${text} answered 200\n`);

    expect(searchForCode(planted, '', run.places)).toEqual(['the log of the app holds the code']);
  });
}

test('the search finds a planted code in the report, the result folder and the output', () => {
  writeFileSync(run.report, `{"message":"typed ${planted}"}`);
  writeFileSync(join(run.results, 'a-test', 'error-context.md'), planted.toLowerCase());

  expect(searchForCode(planted, `typed ${planted}`, run.places)).toEqual([
    'the output of the run holds the code',
    'the report holds the code',
    'the result folder holds the code',
  ]);
});

// A search of nothing proves nothing.
test('the search fails when a needed place is not there', () => {
  rmSync(run.report);
  rmSync(run.logs, { recursive: true });
  rmSync(run.results, { recursive: true });

  expect(searchForCode(planted, '', run.places)).toEqual([
    'the report is missing, so it was not searched',
    'the log of the app is missing, so it was not searched',
  ]);
});

test('the search fails without a code to search for', () => {
  expect(searchForCode('', '', run.places)).toEqual(['there is no code to search for']);
});
