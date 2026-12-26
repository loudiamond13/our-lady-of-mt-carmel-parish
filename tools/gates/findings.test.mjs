// Every report here is made up. The rules, paths and words name nothing real.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as findingsGate from './findings.mjs';

const { blocking, codeqlFindings, parseAccepted, run, zapFindings } = findingsGate;

const script = fileURLToPath(new URL('./findings.mjs', import.meta.url));
const acceptedFile = fileURLToPath(new URL('../accepted-findings.json', import.meta.url));

const site = 'https://127.0.0.1:7218';
const alert = (id = '90001', paths = ['/sample/page'], changes = {}) => ({
  pluginid: id,
  alertRef: id,
  name: `Sample rule ${id}`,
  riskcode: '2',
  instances: paths.map((path) => ({ uri: `${site}${path}`, method: 'GET' })),
  ...changes,
});
const zapReport = (...alerts) => ({ site: [{ '@name': site, alerts }] });

const result = (rule = 'cs/sample-rule', file = 'src/Sample.cs', changes = {}) => ({
  ruleId: rule,
  message: { text: 'A made-up message.' },
  locations: [{ physicalLocation: { artifactLocation: { uri: file }, region: { startLine: 3 } } }],
  ...changes,
});
const codeqlReport = (...results) => ({ version: '2.1.0', runs: [{ results }] });

const why = { reason: 'A made-up reason.', ruling: 'D-999' };
const zapEntry = (changes = {}) => ({
  tool: 'zap',
  rule: '90001',
  alert: '90001',
  where: '/sample/page',
  ...why,
  ...changes,
});
const codeqlEntry = (changes = {}) => ({
  tool: 'codeql',
  rule: 'cs/sample-rule',
  where: 'src/Sample.cs',
  line: 3,
  column: 1,
  ...why,
  ...changes,
});

// A text is written as it is, anything else as JSON.
async function folderOf(t, files = {}) {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-findings-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(folder, name)), { recursive: true });
    await writeFile(join(folder, name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return folder;
}

const rootWith = (t, accepted = []) => folderOf(t, { 'tools/accepted-findings.json': accepted });

function judge(args, root) {
  const lines = [];
  const errors = [];
  const status = run(args, { root, log: (line) => lines.push(line), report: (line) => errors.push(line) });
  return { status, output: lines.join('\n'), errors: errors.join('\n') };
}

async function judgeZap(t, report, code, { accepted, more = [] } = {}) {
  const folder = await folderOf(t, report === undefined ? {} : { 'report.json': report });
  return judge(['zap', join(folder, 'report.json'), code, ...more], await rootWith(t, accepted));
}

const judgeCodeql = async (t, files, { accepted } = {}) =>
  judge(['codeql', await folderOf(t, files)], await rootWith(t, accepted));

const line = (tool, count) =>
  count === 0
    ? `${tool}: 0 findings block.`
    : `${tool}: ${count} ${count === 1 ? 'finding blocks' : 'findings block'}. Details are in the Security tab.`;

const saysLine = (says) => `CodeQL: every run says whether it succeeded: ${says}`;

// The sample CodeQL reports do not say how their run ended.
function assertDecided(actual, tool, count, says = 'no') {
  const output = tool === 'CodeQL' ? `${line(tool, count)}\n${saysLine(says)}` : line(tool, count);
  assert.deepEqual(actual, { status: count === 0 ? 0 : 1, output, errors: '' });
}

function assertUndecided(actual, why = /^findings check could not run: /) {
  assert.equal(actual.status, 2, actual.output);
  assert.equal(actual.output, '');
  assert.match(actual.errors, why);
}

test('the list in the repo is empty', async () => {
  assert.deepEqual(parseAccepted(await readFile(acceptedFile, 'utf8')), []);
});

test('a filled entry for each scanner is read', () => {
  const list = [
    zapEntry(),
    zapEntry({ where: '/sample/*' }),
    zapEntry({ alert: '90001-2' }),
    codeqlEntry({ line: 12, column: 7, ruling: 'D-99' }),
  ];

  assert.deepEqual(parseAccepted(JSON.stringify(list)), list);
});

test('a list with a wrong entry is refused', () => {
  const without = (entry, field) => Object.fromEntries(Object.entries(entry).filter(([key]) => key !== field));
  const cases = [
    ...['tool', 'rule', 'where', 'reason', 'ruling'].flatMap((field) => [
      [[without(zapEntry(), field)], new RegExp(`entry 1: no ${field}`)],
      [[zapEntry({ [field]: ' ' })], new RegExp(`entry 1: no ${field}`)],
      [[zapEntry({ [field]: 7 })], new RegExp(`entry 1: no ${field}`)],
    ]),
    [[zapEntry({ tool: 'other' })], /entry 1: unknown tool/],
    [[zapEntry({ note: 'x' })], /entry 1: unknown key/],
    [[zapEntry({ count: 1 })], /entry 1: unknown key/],
    [[codeqlEntry({ alert: '90001' })], /entry 1: unknown key/],
    ...['line', 'column'].flatMap((field) => [
      [[without(codeqlEntry(), field)], new RegExp(`entry 1: the ${field} must be a whole number from 1`)],
      ...[0, -1, 1.5, '1', null].map((value) => [
        [codeqlEntry({ [field]: value })],
        new RegExp(`entry 1: the ${field} must be a whole number from 1`),
      ]),
      [[zapEntry({ [field]: 1 })], /entry 1: unknown key/],
    ]),
    [[codeqlEntry({ count: 1 })], /entry 1: unknown key/],
    [[zapEntry(), zapEntry({ reason: 'Another reason.', ruling: 'D-99' })], /entry 2: the same as an entry before/],
    [[codeqlEntry(), codeqlEntry({ reason: 'Another reason.' })], /entry 2: the same as an entry before/],
    ...['D-1', 'D-1234', 'd-99', 'D-99 ', 'owner'].map((ruling) => [[zapEntry({ ruling })], /the ruling must look like/]),
    [[null], /entry 1: no tool/],
    [{}, /must be a list/],
  ];

  for (const [list, why] of cases) assert.throws(() => parseAccepted(JSON.stringify(list)), why, JSON.stringify(list));
});

test('two CodeQL entries of one rule and file may differ in the line or the column', () => {
  const list = [codeqlEntry(), codeqlEntry({ line: 4 }), codeqlEntry({ column: 2 })];

  assert.deepEqual(parseAccepted(JSON.stringify(list)), list);
});

test('a wrong list ends with 2, and a broken one is not quoted', async (t) => {
  const folder = await folderOf(t, { 'report.json': zapReport() });
  const args = ['zap', join(folder, 'report.json'), '0'];

  assertUndecided(judge(args, await rootWith(t, [zapEntry({ ruling: 'none' })])), /entry 1: the ruling/);
  assertUndecided(judge(args, await rootWith(t, '[ planted-word')), /accepted-findings\.json is not JSON$/);
  assert.doesNotMatch(judge(args, await rootWith(t, '[ planted-word')).errors, /planted/);
  assertUndecided(judge(args, await folderOf(t)), /accepted-findings\.json is missing$/);
});

test('a ZAP entry names the warning by its rule number, alone or with a dash and a number', () => {
  // The whole message is compared, so it cannot repeat a value of the entry.
  const refused = (changes, why) => {
    const list = JSON.stringify([zapEntry({ where: '/kept' }), zapEntry(changes)]);
    const message = `tools/accepted-findings.json entry 2: ${why}`;

    assert.throws(() => parseAccepted(list), { message }, list);
  };

  for (const alert of ['90001', '90001-2', '90001-14']) {
    const list = [zapEntry({ alert })];
    assert.deepEqual(parseAccepted(JSON.stringify(list)), list);
  }
  for (const alert of [undefined, '', ' ', 90001, null]) refused({ alert }, 'no alert');
  for (const alert of ['90002-1', '90002', '90001-', '90001-x', '90001-1-2', '900012', '9000', '-1', ' 90001', 'x']) {
    refused({ alert }, 'the alert must be the rule number, alone or with a dash and a number');
  }
});

test('a ZAP finding is one warning on one path, without the site and the query', () => {
  const report = {
    site: [
      { '@name': site, alerts: [alert('90001', ['/sample/page?a=1', '/sample/page?b=2#part', '/sample/other'])] },
      { '@name': site, alerts: [alert('90001', ['/sample/page']), alert('90002', ['/sample/page'], { riskcode: '0' })] },
    ],
  };
  report.site[1].alerts[0].instances[0].uri = 'http://other.invalid:8080/sample/page?c=3';

  assert.deepEqual(
    zapFindings(report).map(({ tool, rule, alert, where }) => `${tool} ${rule} ${alert} ${where}`),
    [
      'zap 90001 90001 /sample/page',
      'zap 90001 90001 /sample/other',
      'zap 90001 90001 http://other.invalid:8080/sample/page',
      'zap 90002 90002 /sample/page',
    ],
  );
});

const twoWarnings = () =>
  zapReport(alert('90001', ['/a'], { alertRef: '90001-1' }), alert('90001', ['/a'], { alertRef: '90001-2' }));

test('two warnings of one rule on one path are two findings, and an entry covers only its own', async (t) => {
  const findings = zapFindings(twoWarnings());
  const left = (...accepted) => blocking(findings, accepted).map((finding) => finding.alert);
  const entry = (alert) => zapEntry({ alert, where: '/a' });

  assert.deepEqual(left(), ['90001-1', '90001-2']);
  assert.deepEqual(left(entry('90001-1')), ['90001-2']);
  assert.deepEqual(left(entry('90001-2')), ['90001-1']);
  assert.deepEqual(left(entry('90001')), ['90001-1', '90001-2']);
  assert.deepEqual(left(zapEntry({ alert: '90001-1', where: '/*' })), ['90001-2']);
  assert.deepEqual(left(entry('90001-1'), entry('90001-2')), []);
  assertDecided(await judgeZap(t, twoWarnings(), '0', { accepted: [entry('90001-1')] }), 'ZAP', 1);
});

test('a ZAP alert without a usable warning number ends with 2', async (t) => {
  const message = 'the ZAP report has an alert without a warning number of its rule';
  const unfit = [undefined, null, '', ' ', 90001, ['90001'], 'planted'];
  const refs = [...unfit, '90002', '90002-1', '90001-', '90001-x', '900012'];

  for (const alertRef of refs) {
    const report = zapReport(alert('90001', ['/a'], { alertRef }));

    assert.throws(() => zapFindings(report), { name: 'Refusal', message }, String(alertRef));
    assertUndecided(await judgeZap(t, report, '0'), new RegExp(`${message}$`));
  }
});

test('a ZAP report of an unknown shape is refused', () => {
  const broken = [
    null,
    [],
    {},
    { site: {} },
    { site: [null] },
    { site: [{}] },
    { site: [{ '@name': site, alerts: {} }] },
    { site: [{ '@name': site }] },
    zapReport(null),
    zapReport(alert('90001', ['/a'], { pluginid: undefined })),
    zapReport(alert('90001', ['/a'], { pluginid: 'planted' })),
    zapReport(alert('90001', ['/a'], { name: ' ' })),
    zapReport(alert('90001', [])),
    zapReport(alert('90001', ['/a'], { instances: undefined })),
    zapReport(alert('90001', ['/a'], { instances: [{}] })),
    zapReport(alert('90001', ['/a'], { instances: [{ uri: '/no/site' }] })),
    zapReport(alert('90001', ['/a'], { instances: [{ uri: 'mailto:someone' }] })),
  ];

  for (const report of broken) {
    assert.throws(() => zapFindings(report), /^Refusal: the ZAP report /, JSON.stringify(report));
  }
});

test('a CodeQL finding is one result, in its file', () => {
  const reports = [
    codeqlReport(result(), result(), result('cs/other', 'src/Other.cs')),
    codeqlReport(result(undefined, undefined, { ruleId: undefined, rule: { id: 'js/nested' } })),
  ];

  assert.deepEqual(
    codeqlFindings(reports).map(({ tool, rule, where }) => `${tool} ${rule} ${where}`),
    [
      'codeql cs/sample-rule src/Sample.cs',
      'codeql cs/sample-rule src/Sample.cs',
      'codeql cs/other src/Other.cs',
      'codeql js/nested src/Sample.cs',
    ],
  );
});

test('a CodeQL report of an unknown shape is refused', () => {
  const broken = [
    null,
    [],
    {},
    { runs: {} },
    { runs: [] },
    { runs: [null] },
    { runs: [{}] },
    { runs: [{ results: {} }] },
    { runs: [{ results: [] }, {}] },
    codeqlReport(null),
  ];

  for (const report of broken) {
    assert.throws(() => codeqlFindings([report]), /^Refusal: a CodeQL report /, JSON.stringify(report));
  }
});

test('an accepted ZAP entry covers its warning on one path or below one folder', () => {
  const findings = zapFindings(
    zapReport(
      alert('90001', ['/sample/page', '/sample/page/more', '/sample/', '/sample', '/samples/page', '/other']),
      alert('90002', ['/sample/page']),
    ),
  );
  const left = (where) => blocking(findings, [zapEntry({ where })]).map(({ rule, where: path }) => `${rule} ${path}`);
  const others = ['90001 /samples/page', '90001 /other', '90002 /sample/page'];

  assert.deepEqual(left('/sample/page'), ['90001 /sample/page/more', '90001 /sample/', '90001 /sample', ...others]);
  assert.deepEqual(left('/sample/*'), ['90001 /sample', ...others]);
  assert.deepEqual(left('/*'), ['90002 /sample/page']);
  assert.equal(blocking(findings, [codeqlEntry({ rule: '90001', where: '/sample/page' })]).length, findings.length);
});

const atRegion = (region) =>
  result(undefined, undefined, {
    locations: [{ physicalLocation: { artifactLocation: { uri: 'src/Sample.cs' }, region } }],
  });
const left = (results, ...accepted) => blocking(codeqlFindings([codeqlReport(...results)]), accepted).length;

test('an accepted CodeQL entry covers its rule at one file, line and column', () => {
  const at = [atRegion({ startLine: 3, startColumn: 5 })];
  const entry = (changes) => codeqlEntry({ column: 5, ...changes });

  assert.equal(left(at), 1);
  assert.equal(left(at, entry()), 0);
  assert.equal(left(at, entry({ line: 2 })), 1);
  assert.equal(left(at, entry({ line: 4 })), 1);
  assert.equal(left(at, entry({ column: 4 })), 1);
  assert.equal(left(at, entry({ column: 6 })), 1);
  assert.equal(left(at, entry({ rule: 'cs/other' })), 1);
  assert.equal(left(at, entry({ where: 'src/Other.cs' })), 1);
  assert.equal(left(at, entry({ where: 'src/*' })), 1);
  assert.equal(left(at, zapEntry({ rule: 'cs/sample-rule', where: 'src/Sample.cs', line: 3, column: 5 })), 1);
});

test('a CodeQL result without a column is at column 1', () => {
  const at = [atRegion({ startLine: 3 })];

  assert.equal(left(at, codeqlEntry()), 0);
  assert.equal(left(at, codeqlEntry({ column: 2 })), 1);
});

test('a CodeQL result without a usable line or column always blocks', () => {
  const odd = [
    atRegion(undefined),
    atRegion({}),
    atRegion({ startColumn: 1 }),
    atRegion({ startLine: '3' }),
    atRegion({ startLine: 3, startColumn: null }),
    atRegion({ startLine: 3, startColumn: '1' }),
  ];

  assert.equal(left(odd, codeqlEntry()), odd.length);
});

test('an accepted CodeQL entry covers one result', () => {
  const two = [result(), result()];

  assert.equal(left(two, codeqlEntry()), 1);
  assert.equal(left([...two, atRegion({ startLine: 9 })], codeqlEntry(), codeqlEntry({ line: 9 })), 1);
});

test('a CodeQL result without a rule or a file always blocks', () => {
  const odd = [
    result(undefined, undefined, { ruleId: undefined }),
    result(undefined, undefined, { ruleId: '' }),
    result(undefined, undefined, { ruleId: 'undefined' }),
    result(undefined, undefined, { locations: undefined }),
    result(undefined, undefined, { locations: [] }),
    result(undefined, undefined, { locations: [{}] }),
    result('cs/sample-rule', ''),
  ];
  const findings = codeqlFindings([codeqlReport(...odd)]);
  const accepted = [codeqlEntry(), codeqlEntry({ rule: 'undefined' }), codeqlEntry({ where: 'undefined' })];

  assert.equal(findings.length, odd.length);
  // The third one has a rule that is only named like nothing.
  assert.equal(blocking(findings, accepted).length, odd.length - 1);
  assert.equal(blocking(findings, [codeqlEntry()]).length, odd.length);
});

test('ZAP exit code 0 with no alert passes', async (t) => {
  assertDecided(await judgeZap(t, zapReport(), '0'), 'ZAP', 0);
});

test('ZAP exit code 0 with alerts gives the count', async (t) => {
  const report = zapReport(alert('90001', ['/a', '/b']), alert('90002', ['/a']));

  assertDecided(await judgeZap(t, report, '0'), 'ZAP', 3);
  assertDecided(await judgeZap(t, zapReport(alert()), '0'), 'ZAP', 1);
});

test('ZAP exit code 0 passes when every alert is accepted', async (t) => {
  assertDecided(await judgeZap(t, zapReport(alert()), '0', { accepted: [zapEntry()] }), 'ZAP', 0);
});

const badEnd = (code) => new RegExp(`^findings check could not run: the exit code of ZAP is ${code}, not 0$`);

test('every exit code of ZAP but 0 ends with 2, with and without alerts', async (t) => {
  for (const code of ['1', '2', '3', '4', '70', '137']) {
    for (const report of [zapReport(), zapReport(alert())]) {
      assertUndecided(await judgeZap(t, report, code, { accepted: [zapEntry()] }), badEnd(code));
    }
  }
});

test('a ZAP exit code that is not a number ends with 2', async (t) => {
  for (const code of ['', ' ', '-1', '1.5', '0x1', 'planted', undefined]) {
    for (const report of [zapReport(), zapReport(alert())]) {
      assertUndecided(await judgeZap(t, report, code), /the exit code of ZAP is not a number$/);
    }
  }
});

test('a missing or broken ZAP report ends with 2, and the exit code is checked first', async (t) => {
  const broken = [
    [undefined, /the ZAP report is missing or cannot be read$/],
    ['', /the ZAP report is not JSON$/],
    ['{"site":[', /the ZAP report is not JSON$/],
    [{}, /the ZAP report has no list of sites$/],
  ];

  for (const [report, why] of broken) {
    assertUndecided(await judgeZap(t, report, '0'), why);
    for (const code of ['1', '2']) assertUndecided(await judgeZap(t, report, code), badEnd(code));
  }
});

const notOurSite = /^findings check could not run: the ZAP report is not about our site$/;
const emptySite = (name) => ({ '@name': name, alerts: [] });

test('the scanned site is the local address of the app', () => {
  assert.equal(findingsGate.scannedSite, 'https://127.0.0.1:7218');
});

test('a ZAP report that is not about our site ends with 2 and writes no SARIF file', async (t) => {
  const others = [
    'https://other.invalid',
    'https://127.0.0.1:7219',
    'https://127.0.0.1',
    'http://127.0.0.1:7218',
    'https://localhost:7218',
    'https://127.0.0.1.other.invalid:7218',
    '127.0.0.1:7218',
    'planted',
  ];

  for (const name of others) {
    for (const alerts of [[], [alert()]]) {
      const sites = [{ '@name': name, alerts }];
      for (const report of [{ site: sites }, { site: [...sites, emptySite('https://second.invalid')] }]) {
        const actual = await judgeSarif(t, report, '0', { accepted: [zapEntry()] });

        assertUndecided(actual, notOurSite);
        assert.equal(actual.written, undefined);
      }
    }
  }
});

test('our site counts with a slash at the end, and beside another site', async (t) => {
  assertDecided(await judgeZap(t, { site: [emptySite(`${site}/`)] }, '0'), 'ZAP', 0);
  assertDecided(await judgeZap(t, { site: [emptySite('https://other.invalid'), emptySite(site)] }, '0'), 'ZAP', 0);
});

test('a warning on another origin blocks, and no entry covers it', async (t) => {
  const foreign = [
    'https://other.invalid/sample/page?q=1',
    'http://127.0.0.1:7218/sample/page',
    'https://127.0.0.1:7219/sample/page',
  ];
  const instances = [`${site}/sample/page?q=1`, ...foreign].map((uri) => ({ uri, method: 'GET' }));
  const report = zapReport(alert('90001', [], { instances }));
  const accepted = [zapEntry({ where: '/*' }), zapEntry()];

  assert.deepEqual(
    blocking(zapFindings(report), accepted).map(({ where }) => where),
    ['https://other.invalid/sample/page', 'http://127.0.0.1:7218/sample/page', 'https://127.0.0.1:7219/sample/page'],
  );
  assertDecided(await judgeZap(t, report, '0', { accepted }), 'ZAP', 3);
});

test('a CodeQL report with no results passes', async (t) => {
  assertDecided(await judgeCodeql(t, { 'csharp.sarif': codeqlReport() }), 'CodeQL', 0);
});

test('the CodeQL count adds up every SARIF file', async (t) => {
  const files = {
    'csharp.sarif': codeqlReport(result(), result()),
    'javascript.SARIF': codeqlReport(result('js/other', 'web/sample.ts')),
    'notes.txt': 'not a report',
  };

  assertDecided(await judgeCodeql(t, files), 'CodeQL', 3);
  assertDecided(await judgeCodeql(t, files, { accepted: [codeqlEntry()] }), 'CodeQL', 2);
  assertDecided(await judgeCodeql(t, { 'csharp.sarif': codeqlReport(result()) }, { accepted: [codeqlEntry()] }), 'CodeQL', 0);
});

test('the CodeQL form says whether every run says how it ended', async (t) => {
  const ran = (executionSuccessful) => ({ invocations: [{ executionSuccessful }], results: [] });
  const silent = [{}, { invocations: [] }, { invocations: [{}] }, { invocations: [{ executionSuccessful: 'true' }] }];
  const of = (...runs) => ({ version: '2.1.0', runs });
  const says = async (files) => judgeCodeql(t, files);

  assertDecided(await says({ 'a.sarif': of(ran(true)), 'b.sarif': of(ran(true), ran(true)) }), 'CodeQL', 0, 'yes');
  for (const run of silent) {
    const quiet = { ...run, results: [] };

    assertDecided(await says({ 'a.sarif': of(quiet) }), 'CodeQL', 0, 'no');
    assertDecided(await says({ 'a.sarif': of(ran(true), quiet) }), 'CodeQL', 0, 'no');
    assertDecided(await says({ 'a.sarif': of(ran(true)), 'b.sarif': of(quiet) }), 'CodeQL', 0, 'no');
    assertDecided(await says({ 'a.sarif': of(quiet), 'b.sarif': of(ran(true)) }), 'CodeQL', 0, 'no');
  }
});

test('a CodeQL folder without a usable report ends with 2', async (t) => {
  assertUndecided(await judgeCodeql(t, {}), /no CodeQL report in the folder$/);
  assertUndecided(await judgeCodeql(t, { 'report.json': codeqlReport() }), /no CodeQL report in the folder$/);
  assertUndecided(judge(['codeql', join(await folderOf(t), 'none')], await rootWith(t)), /folder is missing/);
  assertUndecided(await judgeCodeql(t, { 'a.sarif': '{"runs":[' }), /a CodeQL report is not JSON$/);
  assertUndecided(await judgeCodeql(t, { 'a.sarif': {} }), /a CodeQL report has no runs$/);
  assertUndecided(await judgeCodeql(t, { 'a.sarif': { runs: [{}] } }), /a CodeQL report has a run without results$/);
  assertUndecided(
    await judgeCodeql(t, { 'a.sarif': codeqlReport(result()), 'b.sarif': {} }),
    /a CodeQL report has no runs$/,
  );
});

test('the count does not depend on the order of the results', async (t) => {
  const results = [result(), result('cs/other'), result()];
  const alerts = [alert('90001', ['/a', '/b']), alert('90002', ['/a']), alert('90001', ['/a'])];

  for (const [sarif, list] of [
    [results, alerts],
    [results.toReversed(), alerts.toReversed()],
  ]) {
    const codeql = await judgeCodeql(t, { 'a.sarif': codeqlReport(...sarif) }, { accepted: [codeqlEntry()] });

    assertDecided(codeql, 'CodeQL', 2);
    assertDecided(await judgeZap(t, zapReport(...list), '0'), 'ZAP', 3);
  }
});

const planted = ['planted-rule-name', 'planted-folder', 'planted-file-name', 'planted-message'];
const [plantedRule, plantedFolder, plantedFile, plantedMessage] = planted;

function assertNoDetail({ output, errors }) {
  for (const word of planted) assert.equal(`${output}\n${errors}`.includes(word), false, word);
}

test('no detail of a ZAP finding is printed, for each exit code', async (t) => {
  const report = zapReport(
    alert('90001', [`/${plantedFolder}/${plantedFile}.txt?q=${plantedMessage}`], {
      name: plantedRule,
      desc: plantedMessage,
    }),
  );
  const unfit = zapReport(alert('90001', ['/a'], { alertRef: plantedRule, name: plantedMessage }));
  const elsewhere = { site: [{ '@name': `https://${plantedFolder}.invalid`, alerts: report.site[0].alerts }] };
  const foreign = alert('90001', [], {
    name: plantedRule,
    instances: [{ uri: `https://${plantedFolder}.invalid/${plantedFile}.txt` }],
  });
  const accepted = [zapEntry({ where: `/${plantedFolder}/*`, reason: plantedMessage })];
  const cases = [
    [await judgeZap(t, report, '0', { accepted }), 0],
    [await judgeZap(t, report, '0'), 1],
    [await judgeZap(t, zapReport(foreign), '0', { accepted }), 1],
    [await judgeZap(t, report, '1'), 2],
    [await judgeZap(t, report, '70'), 2],
    [await judgeZap(t, report, plantedMessage), 2],
    [await judgeZap(t, `${JSON.stringify(report)},`, '0'), 2],
    [await judgeZap(t, elsewhere, '0'), 2],
    [await judgeZap(t, zapReport(alert('90001', [], { name: plantedRule })), '0'), 2],
    [await judgeZap(t, unfit, '0'), 2],
  ];

  for (const [actual, status] of cases) {
    assert.equal(actual.status, status, actual.errors);
    assertNoDetail(actual);
  }
});

test('no detail of a CodeQL finding is printed, for each exit code', async (t) => {
  const file = `${plantedFolder}/${plantedFile}.cs`;
  const report = codeqlReport(result(plantedRule, file, { message: { text: plantedMessage } }));
  const files = { [`${plantedFile}.sarif`]: report };
  const accepted = [codeqlEntry({ rule: plantedRule, where: file })];
  const ended = { runs: [{ ...report.runs[0], invocations: [{ executionSuccessful: true }] }] };
  const cases = [
    [await judgeCodeql(t, files, { accepted }), 0],
    [await judgeCodeql(t, files), 1],
    [await judgeCodeql(t, { [`${plantedFile}.sarif`]: ended }), 1],
    [await judgeCodeql(t, { [`${plantedFile}.sarif`]: `${JSON.stringify(report)},` }), 2],
    [await judgeCodeql(t, { ...files, [`${plantedFile}-2.sarif`]: { runs: [{ note: plantedMessage }] } }), 2],
    [judge(['codeql', join(await folderOf(t), plantedFolder)], await rootWith(t)), 2],
  ];

  for (const [actual, status] of cases) {
    assert.equal(actual.status, status, actual.errors);
    assertNoDetail(actual);
  }
});

test('a wrong call ends with 2 and is not repeated back', async (t) => {
  const root = await rootWith(t);
  const folder = await folderOf(t, { 'report.json': zapReport(), 'a.sarif': codeqlReport() });
  const report = join(folder, 'report.json');

  for (const args of [
    [],
    [plantedRule],
    ['zap'],
    ['codeql'],
    ['codeql', folder, plantedMessage],
    ['zap', report, '0', plantedMessage],
    ['zap', report, '0', '--sarif'],
    ['zap', report, '0', '--sarif', ''],
    ['zap', report, '0', `--${plantedRule}`, join(folder, 'out.sarif')],
    ['zap', report, '0', '--sarif', join(folder, 'out.sarif'), plantedMessage],
    ['codeql', folder, '--sarif', join(folder, 'out.sarif')],
  ]) {
    const actual = judge(args, root);

    assertUndecided(actual, /use: zap <report> <exit code> \[--sarif <file>\], or codeql <folder>$/);
    assertNoDetail(actual);
  }
});

test('the command reads the list of the repo and ends with the decision', async (t) => {
  const folder = await folderOf(t, { 'report.json': zapReport(alert()), 'a.sarif': codeqlReport() });
  const command = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

  const zap = command('zap', join(folder, 'report.json'), '0');
  assert.deepEqual([zap.status, zap.stdout.trim(), zap.stderr], [1, line('ZAP', 1), '']);

  const codeql = command('codeql', folder);
  const printed = `${line('CodeQL', 0)}\n${saysLine('no')}`;
  assert.deepEqual([codeql.status, codeql.stdout.trim(), codeql.stderr], [0, printed, '']);

  assert.equal(command().status, 2);
});

const place = [{ physicalLocation: { artifactLocation: { uri: 'LICENSE' }, region: { startLine: 1 } } }];

// Runs the ZAP form with --sarif. The text of the file is undefined when no file was written.
async function judgeSarif(t, report, code, { accepted } = {}) {
  const out = await folderOf(t);
  const actual = await judgeZap(t, report, code, { accepted, more: ['--sarif', join(out, 'zap.sarif')] });
  const written = (await readdir(out)).length > 0 ? await readFile(join(out, 'zap.sarif'), 'utf8') : undefined;
  return { ...actual, written, sarif: written && JSON.parse(written) };
}

test('the SARIF file holds one result for each warning, at one fixed place', async (t) => {
  const report = zapReport(
    alert('90002', ['/b', '/a?x=1', '/a?x=2'], { alertRef: '90002-10' }),
    alert('90001', ['/a']),
    alert('90002', ['/c'], { alertRef: '90002-2', name: 'Another sample' }),
    alert('90002', ['/d'], { alertRef: '90002-2', name: 'Third sample' }),
  );

  const actual = await judgeSarif(t, report, '0');

  assert.deepEqual([actual.status, actual.output], [1, line('ZAP', 5)], actual.errors);
  assert.equal(actual.sarif.version, '2.1.0');
  assert.equal(actual.sarif.runs.length, 1);
  const [{ tool, results }] = actual.sarif.runs;
  assert.equal(tool.driver.name, 'ZAP');
  assert.deepEqual(
    tool.driver.rules.map(({ id, shortDescription }) => [id, shortDescription.text]),
    [
      ['zap-90001', 'Sample rule 90001'],
      ['zap-90002-2', 'Another sample; Third sample'],
      ['zap-90002-10', 'Sample rule 90002'],
    ],
  );
  assert.deepEqual(results, [
    { ruleId: 'zap-90001', message: { text: 'Sample rule 90001. Found on: /a' }, locations: place },
    { ruleId: 'zap-90002-2', message: { text: 'Another sample; Third sample. Found on: /c, /d' }, locations: place },
    { ruleId: 'zap-90002-10', message: { text: 'Sample rule 90002. Found on: /a, /b' }, locations: place },
  ]);
});

test('the fixed place is a file of the repo', async () => {
  const license = await readFile(new URL('../../LICENSE', import.meta.url), 'utf8');

  assert.notEqual(license.split('\n')[0].trim(), '');
});

test('the SARIF file holds no request, answer, site, cookie or evidence', async (t) => {
  const words = [
    'planted-header',
    'planted-cookie',
    'planted-answer',
    'planted-evidence',
    'planted-attack',
    'planted-param',
    'planted-info',
    'planted-text',
    'planted-query',
    'planted-fragment',
  ];
  const [header, cookie, answer, evidence, attack, param, info, description, query, fragment] = words;
  const instance = {
    uri: `${site}/sample/page?q=${query}#${fragment}`,
    method: 'GET',
    param,
    attack,
    evidence,
    otherinfo: info,
    'request-header': `GET / HTTP/1.1\r\nX-Sample: ${header}\r\nCookie: sample=${cookie}`,
    'response-header': `HTTP/1.1 200 OK\r\nSet-Cookie: sample=${cookie}`,
    'response-body': answer,
  };
  const report = zapReport(
    alert('90001', [], { instances: [instance], desc: description, solution: description, otherinfo: info }),
  );

  const actual = await judgeSarif(t, report, '0');

  assert.equal(actual.status, 1, actual.errors);
  assert.match(actual.written, /\/sample\/page/);
  for (const word of [...words, '127.0.0.1']) assert.equal(actual.written.includes(word), false, word);
});

test('an accepted finding is not in the SARIF file', async (t) => {
  const report = zapReport(alert('90001', ['/open/a', '/kept/b']), alert('90002', ['/kept/c']));
  const accepted = [zapEntry({ where: '/kept/*' }), zapEntry({ rule: '90002', alert: '90002', where: '/kept/*' })];

  const actual = await judgeSarif(t, report, '0', { accepted });

  assert.deepEqual([actual.status, actual.output], [1, line('ZAP', 1)], actual.errors);
  assert.deepEqual(
    actual.sarif.runs[0].tool.driver.rules.map(({ id }) => id),
    ['zap-90001'],
  );
  assert.deepEqual(actual.sarif.runs[0].results, [
    { ruleId: 'zap-90001', message: { text: 'Sample rule 90001. Found on: /open/a' }, locations: place },
  ]);
  assert.doesNotMatch(actual.written, /kept|90002/);
});

test('with nothing that blocks, the SARIF file has an empty list', async (t) => {
  for (const [report, code, accepted] of [
    [zapReport(), '0', []],
    [zapReport(alert()), '0', [zapEntry()]],
  ]) {
    const actual = await judgeSarif(t, report, code, { accepted });

    assert.equal(actual.status, 0, actual.errors);
    assert.equal(actual.sarif.version, '2.1.0');
    assert.equal(actual.sarif.runs[0].tool.driver.name, 'ZAP');
    assert.deepEqual(actual.sarif.runs[0].tool.driver.rules, []);
    assert.deepEqual(actual.sarif.runs[0].results, []);
  }
});

test('a run that ends with 2 writes no SARIF file', async (t) => {
  for (const [report, code, accepted] of [
    [zapReport(), '1', []],
    [zapReport(alert()), '2', []],
    [zapReport(alert()), '3', []],
    [zapReport(alert()), '70', []],
    [zapReport(alert()), 'x', []],
    [undefined, '0', []],
    ['{"site":[', '0', []],
    [{ site: [emptySite('https://other.invalid')] }, '0', []],
    [zapReport(alert()), '0', [zapEntry({ ruling: 'none' })]],
  ]) {
    const actual = await judgeSarif(t, report, code, { accepted });

    assert.deepEqual([actual.status, actual.written], [2, undefined], actual.errors);
    assert.doesNotMatch(actual.errors, /use: zap/);
  }
});

test('a SARIF file that cannot be written ends with 2, without its path', async (t) => {
  const report = zapReport(alert('90001', ['/a'], { name: plantedRule }));
  const out = join(await folderOf(t), plantedFolder, `${plantedFile}.sarif`);

  const actual = await judgeZap(t, report, '0', { more: ['--sarif', out] });

  assertUndecided(actual, /the SARIF file cannot be written$/);
  assertNoDetail(actual);
});

test('writing the SARIF file prints only the count', async (t) => {
  const report = zapReport(
    alert('90001', [`/${plantedFolder}/${plantedFile}.txt`], { name: plantedRule, desc: plantedMessage }),
  );

  const actual = await judgeSarif(t, report, '0');

  assert.deepEqual([actual.status, actual.output, actual.errors], [1, line('ZAP', 1), '']);
  assert.match(actual.written, new RegExp(plantedRule));
});

test('sarifOf gives the same file for any order, sorted by rule and then by warning, as numbers', () => {
  const findings = zapFindings(
    zapReport(
      alert('100', ['/b', '/a'], { alertRef: '100-10' }),
      alert('20', ['/c'], { alertRef: '20-1' }),
      alert('100', ['/c'], { alertRef: '100-2' }),
      alert('100', ['/c']),
      alert('20', ['/c']),
    ),
  );

  assert.equal(typeof findingsGate.sarifOf, 'function');
  const first = findingsGate.sarifOf(findings);

  assert.deepEqual(findingsGate.sarifOf(findings.toReversed()), first);
  assert.deepEqual(
    first.runs[0].results.map(({ ruleId }) => ruleId),
    ['zap-20', 'zap-20-1', 'zap-100', 'zap-100-2', 'zap-100-10'],
  );
});

test('the command writes the SARIF file before it ends with 1', async (t) => {
  const folder = await folderOf(t, { 'report.json': zapReport(alert()) });
  const out = join(folder, 'zap.sarif');

  const zap = spawnSync(process.execPath, [script, 'zap', join(folder, 'report.json'), '0', '--sarif', out], {
    encoding: 'utf8',
  });

  assert.deepEqual([zap.status, zap.stdout.trim(), zap.stderr], [1, line('ZAP', 1), '']);
  assert.equal(JSON.parse(await readFile(out, 'utf8')).runs[0].results.length, 1);
});

test('a ZAP report that names no site ends with 2, for each exit code, and writes no SARIF file', async (t) => {
  for (const code of ['0', '1', '2']) {
    const why = code === '0' ? /the ZAP report names no site$/ : badEnd(code);
    assertUndecided(await judgeZap(t, { site: [] }, code), why);

    const actual = await judgeSarif(t, { site: [] }, code);

    assertUndecided(actual, why);
    assert.equal(actual.written, undefined);
  }
});

const ran = (executionSuccessful) => ({ executionSuccessful });
const sarifRuns = (...runs) => ({ version: '2.1.0', runs });
const failedRun = (results) => ({ invocations: [ran(false)], results });
const didNotSucceed = /a CodeQL report says that its run did not succeed$/;

test('a CodeQL report that says its run did not succeed ends with 2', async (t) => {
  const cases = [
    ['no result', { 'a.sarif': sarifRuns(failedRun([])) }],
    ['with a result', { 'a.sarif': sarifRuns(failedRun([result()])) }],
    ['no list of results', { 'a.sarif': sarifRuns(failedRun()) }],
    ['behind a run that succeeded', { 'a.sarif': sarifRuns({ invocations: [ran(true), ran(false)], results: [] }) }],
    ['in the second run', { 'a.sarif': sarifRuns({ results: [] }, failedRun([])) }],
    ['in the second file', { 'a.sarif': codeqlReport(), 'b.sarif': sarifRuns(failedRun([])) }],
  ];

  for (const [label, files] of cases) {
    const actual = await judgeCodeql(t, files);

    assert.equal(actual.status, 2, label);
    assertUndecided(actual, didNotSucceed);
  }
});

test('a CodeQL run that succeeded, or does not say, is counted by its results', async (t) => {
  for (const invocations of [[ran(true)], undefined, [], [{}]]) {
    const report = (...results) => sarifRuns({ invocations, results });

    const says = invocations?.[0]?.executionSuccessful ? 'yes' : 'no';
    assertDecided(await judgeCodeql(t, { 'a.sarif': report() }), 'CodeQL', 0, says);
    assertDecided(await judgeCodeql(t, { 'a.sarif': report(result()) }), 'CodeQL', 1, says);
  }
});

test('no detail of a failed CodeQL run is printed', async (t) => {
  const note = { message: { text: plantedMessage } };
  const run = {
    invocations: [{ ...ran(false), exitCodeDescription: plantedMessage, toolExecutionNotifications: [note] }],
    results: [result(plantedRule, `${plantedFolder}/${plantedFile}.cs`, note)],
  };

  const actual = await judgeCodeql(t, { [`${plantedFile}.sarif`]: sarifRuns(run) });

  assertUndecided(actual, didNotSucceed);
  assertNoDetail(actual);
});

test('an accepted ZAP entry needs a number as its rule and a path that starts with /', () => {
  // The whole message is compared, so it cannot repeat a value of the entry.
  const refused = (changes, why) => {
    const list = JSON.stringify([zapEntry(), zapEntry(changes)]);
    const message = `tools/accepted-findings.json entry 2: ${why}`;

    assert.throws(() => parseAccepted(list), { message }, list);
  };

  for (const rule of ['abc', '10010 ', '1.5', '-1']) refused({ rule }, 'the rule must be a number');
  for (const where of ['a', ' /a', '*', `${site}/a`]) refused({ where }, 'the where must start with /');
});

test('a ZAP report with a site without a name ends with 2, for each exit code, and writes no SARIF file', async (t) => {
  const why = /^findings check could not run: the ZAP report has a site without a name$/;
  const named = { '@name': site, alerts: [] };

  for (const name of [undefined, null, '', '  ', 7, { text: plantedMessage }, [plantedRule]]) {
    for (const alerts of [[], [alert('90001', ['/a'], { name: plantedRule })]]) {
      const nameless = { '@name': name, alerts };
      for (const sites of [[nameless], [named, nameless]]) {
        for (const code of ['0', '1', '2']) {
          const actual = await judgeSarif(t, { site: sites }, code);

          assertUndecided(actual, code === '0' ? why : badEnd(code));
          assertNoDetail(actual);
          assert.equal(actual.written, undefined);
        }
      }
    }
  }
});
