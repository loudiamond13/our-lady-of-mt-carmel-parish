import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { decide, run } from './gate-result.mjs';

const script = fileURLToPath(new URL('./gate-result.mjs', import.meta.url));

// The shape of toJSON(needs) in a workflow.
const jobs = (results) =>
  Object.fromEntries(Object.entries(results).map(([name, result]) => [name, { result, outputs: {} }]));

const words = ['success', 'failure', 'cancelled', 'skipped'];
const draftMessage = 'A draft never counts as a pass';

test('a full run passes when every job is success', () => {
  assert.deepEqual(decide('full', jobs({ mode: 'success', server: 'success', web: 'success' })), []);
});

test('in a full run any other word fails, and the job is named', () => {
  for (const word of ['skipped', 'failure', 'cancelled', 'neutral', 'Success', 'passed', '']) {
    for (const name of ['mode', 'web']) {
      const results = { mode: 'success', server: 'success', web: 'success', [name]: word };
      const problems = decide('full', jobs(results));

      assert.equal(problems.length, 1, `${name} ${word}`);
      assert.ok(problems[0].includes(`"${name}"`), problems[0]);
    }
  }
});

test('a docs run passes when mode is success and every other job is skipped', () => {
  assert.deepEqual(decide('docs', jobs({ mode: 'success', server: 'skipped', web: 'skipped' })), []);
});

test('in a docs run another job that ran fails, and is named', () => {
  for (const word of ['success', 'failure', 'cancelled']) {
    const problems = decide('docs', jobs({ mode: 'success', server: 'skipped', web: word }));

    assert.equal(problems.length, 1, word);
    assert.ok(problems[0].includes('"web"'), problems[0]);
  }
});

test('a docs run fails when the mode job did not succeed', () => {
  for (const word of ['skipped', 'failure', 'cancelled']) {
    const problems = decide('docs', jobs({ mode: word, server: 'skipped' }));

    assert.equal(problems.length, 1, word);
    assert.ok(problems[0].includes('"mode"'), problems[0]);
  }
});

test('a draft fails with every combination of results', () => {
  for (const mode of words) {
    for (const server of words) {
      assert.deepEqual(decide('draft', jobs({ mode, server })), [draftMessage], `${mode} ${server}`);
    }
  }
});

test('an empty or unknown mode fails', () => {
  for (const mode of ['', undefined, 'Full', 'full ', 'fast']) {
    for (const other of ['success', 'skipped']) {
      const problems = decide(mode, jobs({ mode: 'success', server: other }));

      assert.equal(problems.length, 1, `${mode} ${other}`);
      assert.match(problems[0], /mode/);
    }
  }
});

function check(env) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(MODE|RESULTS)$/i.test(key)));
  const result = spawnSync(process.execPath, [script], {
    env: { ...clean, ...env },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

const results = (map) => JSON.stringify(jobs(map));

test('the command ends with 0 for a full run and a docs run that pass', () => {
  for (const [MODE, map] of [
    ['full', { mode: 'success', server: 'success' }],
    ['docs', { mode: 'success', server: 'skipped' }],
  ]) {
    const result = check({ MODE, RESULTS: results(map) });

    assert.equal(result.status, 0, result.output);
    for (const [name, word] of Object.entries(map)) {
      assert.ok(result.output.includes(`job "${name}": "${word}"`), result.output);
    }
    assert.match(result.output, new RegExp(`the gate passes: mode ${MODE}`));
  }
});

test('the command ends with 1 and says why', () => {
  for (const [MODE, map, why] of [
    ['full', { mode: 'success', server: 'skipped' }, /"server"/],
    ['docs', { mode: 'success', server: 'success' }, /"server"/],
    ['draft', { mode: 'success', server: 'success' }, /A draft never counts as a pass/],
    ['', { mode: 'failure', server: 'skipped' }, /mode/],
    ['fast', { mode: 'success', server: 'success' }, /"fast"/],
  ]) {
    const result = check({ MODE, RESULTS: results(map) });

    assert.equal(result.status, 1, `${MODE} ${result.output}`);
    assert.match(result.output, why);
    assert.match(result.output, /job "server"/);
    assert.match(result.output, /the gate fails/);
  }
});

test('input that cannot be read ends with 2', () => {
  const MODE = 'full';
  const good = results({ mode: 'success', server: 'success' });

  for (const env of [
    { MODE },
    { MODE, RESULTS: '' },
    { MODE, RESULTS: 'not json' },
    { MODE, RESULTS: 'null' },
    { MODE, RESULTS: '"success"' },
    { MODE, RESULTS: '[]' },
    { MODE, RESULTS: '[{"result":"success"}]' },
    { MODE, RESULTS: '{}' },
    { MODE, RESULTS: results({ server: 'success' }) },
    { MODE, RESULTS: results({ mode: 'success' }) },
    { MODE, RESULTS: '{"mode":{"result":"success"},"server":{}}' },
    { MODE, RESULTS: '{"mode":{"result":"success"},"server":null}' },
    { MODE, RESULTS: '{"mode":{"result":"success"},"server":{"result":true}}' },
    { MODE, RESULTS: '{"mode":{},"server":{"result":"success"}}' },
    { RESULTS: good },
  ]) {
    const result = check(env);

    assert.equal(result.status, 2, `${JSON.stringify(env)} ${result.output}`);
    assert.match(result.output, /could not run/);
    assert.doesNotMatch(result.output, /the gate passes/);
  }
});

test('a line break in a name, a result or the mode cannot start a log line', () => {
  const RESULTS = results({ mode: 'success', 'web\n::error::a': 'success\r\n::add-mask::b' });

  for (const MODE of ['full', 'x\n::stop-commands::c']) {
    const result = check({ MODE, RESULTS });

    assert.equal(result.status, 1, result.output);
    assert.doesNotMatch(result.output, /^\s*::/m);
    assert.ok(result.output.includes(String.raw`"web\n::error::a": "success\r\n::add-mask::b"`), result.output);
  }
});

test('run takes its input and its two outputs', () => {
  const logged = [];
  const reported = [];

  const code = run({
    env: { MODE: 'full', RESULTS: results({ mode: 'success', server: 'failure' }) },
    log: (line) => logged.push(line),
    report: (line) => reported.push(line),
  });

  assert.equal(code, 1);
  assert.deepEqual(logged, ['job "mode": "success"', 'job "server": "failure"']);
  assert.deepEqual(reported, ['job "server" is "failure", and a full run needs "success"', 'the gate fails']);
});
