// The scan plan of ZAP (D-205). Node has no YAML reader, so its lines are compared.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { scannedSite } from './findings.mjs';

const file = new URL('../zap-plan.yaml', import.meta.url);
const workflow = new URL('../../.github/workflows/zap.yml', import.meta.url);

// The plan without comments and empty lines. A missing file has no lines.
const planLines = () =>
  (existsSync(file) ? readFileSync(file, 'utf8') : '')
    .split(/\r?\n/)
    .filter((line) => !/^\s*(#.*)?$/.test(line));

// The values of one key, in the order of the file.
const valuesOf = (key) =>
  planLines().flatMap((line) => {
    const [name, ...value] = line.replace(/^[ -]+/, '').split(': ');
    return name === key ? [value.join(': ')] : [];
  });

const site = `${scannedSite}/`;

const expected = [
  'env:',
  '  contexts:',
  '    - name: baseline',
  '      urls:',
  `        - ${site}`,
  '  parameters:',
  '    failOnError: true',
  '    progressToStdout: false',
  'jobs:',
  '  - type: passiveScan-config',
  '    parameters:',
  '      maxAlertsPerRule: 0',
  '      enableTags: false',
  '  - type: spider',
  '    parameters:',
  `      url: ${site}`,
  '      maxDuration: 1',
  '  - type: passiveScan-wait',
  '    parameters:',
  '      maxDuration: 0',
  '  - type: report',
  '    parameters:',
  '      template: traditional-json',
  '      reportDir: /zap/wrk/',
  '      reportFile: report.json',
  '      reportTitle: ZAP Scanning Report',
  "      reportDescription: ''",
];

test('the scan plan of ZAP holds these lines and no other', () => {
  assert.deepEqual(planLines(), expected);
});

test('the context and the spider use the address of the published app', () => {
  const addresses = planLines().filter((line) => line.includes('://'));
  assert.deepEqual(
    addresses.map((line) => line.trim()),
    [`- ${site}`, `url: ${site}`],
  );
});

test('D-205: there is no limit per rule', () => {
  assert.deepEqual(valuesOf('maxAlertsPerRule'), ['0']);
});

test('the report is the file that the workflow reads', () => {
  assert.deepEqual(valuesOf('reportDir'), ['/zap/wrk/']);
  assert.deepEqual(valuesOf('reportFile'), ['report.json']);
  const text = readFileSync(workflow, 'utf8');
  assert.ok(text.includes('-v "$RUNNER_TEMP/zap:/zap/wrk:rw"'));
  assert.ok(text.includes('"$RUNNER_TEMP/zap/report.json"'));
});

test('the plan has these four jobs in this order and no other', () => {
  assert.deepEqual(valuesOf('type'), ['passiveScan-config', 'spider', 'passiveScan-wait', 'report']);
});
