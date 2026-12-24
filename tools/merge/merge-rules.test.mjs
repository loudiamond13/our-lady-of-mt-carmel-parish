import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newestChecks, requiredChecks, stateRefusals } from './merge-rules.mjs';

const now = Date.parse('2026-12-24T12:00:00Z');
const workflow = (file) => `/example-owner/example-repo/actions/workflows/${file}`;

// A check run of a GitHub Actions job, in the fields GitHub answers with.
const job = (name, file, { id, run, ...change }) => ({
  __typename: 'CheckRun',
  databaseId: id,
  name,
  status: 'COMPLETED',
  conclusion: 'SUCCESS',
  completedAt: '2026-12-24T11:00:00Z',
  checkSuite: {
    app: { databaseId: 15368 },
    workflowRun: { databaseId: run, event: 'pull_request', workflow: { resourcePath: workflow(file) } },
  },
  ...change,
});

// A check of another app, which has no workflow run.
const appCheck = (name, { id, app = 111, ...change }) => ({
  __typename: 'CheckRun',
  databaseId: id,
  name,
  status: 'COMPLETED',
  conclusion: 'SUCCESS',
  completedAt: '2026-12-24T11:00:00Z',
  checkSuite: { app: { databaseId: app }, workflowRun: null },
  ...change,
});

const oldStatus = (state) => ({ __typename: 'StatusContext', context: 'example/status', state });

// The ci.yml run has the lower id on purpose: one workflow must not hide another.
const sample = () => ({
  pull: { state: 'OPEN', isDraft: false, baseRefName: 'main' },
  contexts: [
    job('server', 'ci.yml', { id: 11, run: 200 }),
    job('gate result', 'ci.yml', { id: 12, run: 200 }),
    job('hygiene', 'hygiene.yml', { id: 13, run: 300 }),
    appCheck('CodeQL', { id: 14 }),
  ],
  behindBy: 0,
  now,
});

const find = (input, name) => input.contexts.find((context) => context.name === name);
const set = (name, change) => (input) => void Object.assign(find(input, name), change);
const suite = (name) => (input) => find(input, name).checkSuite;
const drop = (name) => (input) => void (input.contexts = input.contexts.filter((context) => context.name !== name));
const add = (...contexts) => (input) => void input.contexts.push(...contexts);

const missing = (name) => `The required check "${name}" is missing`;
const notSuccess = (name, word) => `The required check "${name}" ended with "${word}", and only "SUCCESS" counts`;
const red = (name, word) => `The check "${name}" ended with "${word}"`;
const redStatus = (word) => `The status "example/status" is "${word}", and only "SUCCESS" passes`;
const running = (name, word) =>
  `The check "${name}" has not finished (status "${word}"). ` +
  'Ticking a box starts hygiene again, and it takes about a minute';
const notActions = (name, app) => `The required check "${name}" is from app ${app}, not from GitHub Actions`;
const notFile = (name, file, path) => `The required check "${name}" is not from ${file}: its workflow is "${path}"`;
const tooOld = (name, time) => `The required check "${name}" finished more than 7 days ago, at "${time}"`;
const noTime = (name, time) => `The required check "${name}" has no finish time that can be read: "${time}"`;
const future = (name, time) => `The required check "${name}" has a finish time in the future: "${time}"`;
const behind = (value) => `The branch is not up to date with main (behind_by: ${value})`;

// Each row changes one thing in the good sample.
function refused(rows) {
  for (const [label, change, ...expected] of rows) {
    const input = sample();
    change(input);

    assert.deepEqual(stateRefusals(input), expected, label);
  }
}

function passes(rows) {
  for (const [label, change] of rows) refused([[label, change]]);
}

test('the good sample gives no refusal', () => {
  assert.deepEqual(stateRefusals(sample()), []);
});

test('the required checks are gate result from ci.yml and hygiene from hygiene.yml', () => {
  assert.deepEqual(requiredChecks, [
    { name: 'gate result', workflow: 'ci.yml' },
    { name: 'hygiene', workflow: 'hygiene.yml' },
  ]);
});

test('1: a pull request that is not open, is a draft or targets another branch is refused', () => {
  refused([
    ['closed', (input) => (input.pull.state = 'CLOSED'), 'The pull request is "CLOSED", not "OPEN"'],
    ['merged', (input) => (input.pull.state = 'MERGED'), 'The pull request is "MERGED", not "OPEN"'],
    ['draft', (input) => (input.pull.isDraft = true), 'The pull request is a draft'],
    ['draft unknown', (input) => delete input.pull.isDraft, 'The pull request is a draft'],
    ['another base', (input) => (input.pull.baseRefName = 'develop'), 'The pull request goes into "develop", not into "main"'],
  ]);
});

test('2: a missing required check is refused by name', () => {
  refused([
    ['no gate result', drop('gate result'), missing('gate result')],
    ['no hygiene', drop('hygiene'), missing('hygiene')],
    ['no checks at all', (input) => (input.contexts = []), missing('gate result'), missing('hygiene')],
    ['another name', set('hygiene', { name: 'Hygiene' }), missing('hygiene')],
  ]);
});

test('3: a required check from another app, event or workflow file is refused', () => {
  const file = (name, path) => (input) => (suite(name)(input).workflowRun.workflow.resourcePath = path);

  refused([
    ['another app', (input) => (suite('gate result')(input).app.databaseId = 1), notActions('gate result', 1)],
    ['no app', (input) => (suite('hygiene')(input).app = null), notActions('hygiene', '""')],
    [
      'another event',
      (input) => (suite('hygiene')(input).workflowRun.event = 'push'),
      'The required check "hygiene" ran on "push", not on "pull_request"',
    ],
    ['another file', file('gate result', workflow('other.yml')), notFile('gate result', 'ci.yml', workflow('other.yml'))],
    ['a longer name', file('gate result', workflow('not-ci.yml')), notFile('gate result', 'ci.yml', workflow('not-ci.yml'))],
    ['a job of that name in ci.yml', add(job('hygiene', 'ci.yml', { id: 98, run: 200 })), notFile('hygiene', 'hygiene.yml', workflow('ci.yml'))],
    ['no workflow run', (input) => (suite('hygiene')(input).workflowRun = null), notFile('hygiene', 'hygiene.yml', '')],
    ['beside the real one', add(appCheck('gate result', { id: 99 })), notActions('gate result', 111)],
    [
      'an old-style status with the name',
      add({ __typename: 'StatusContext', context: 'hygiene', state: 'SUCCESS' }),
      notActions('hygiene', '""'),
    ],
  ]);
});

test('4: a required check that did not end with success is refused', () => {
  refused(
    ['SKIPPED', 'NEUTRAL', 'FAILURE', 'CANCELLED', 'TIMED_OUT', 'success'].flatMap((word) =>
      ['gate result', 'hygiene'].map((name) => [`${name} ${word}`, set(name, { conclusion: word }), notSuccess(name, word)]),
    ),
  );
  refused([['no word', set('hygiene', { conclusion: null }), notSuccess('hygiene', '')]]);
});

test('5: any other check that is red is refused', () => {
  const words = ['FAILURE', 'CANCELLED', 'TIMED_OUT', 'ACTION_REQUIRED', 'STARTUP_FAILURE', 'STALE', 'SOMETHING_NEW'];

  refused([
    ...words.map((word) => [`job ${word}`, set('server', { conclusion: word }), red('server', word)]),
    ...words.map((word) => [`app ${word}`, set('CodeQL', { conclusion: word }), red('CodeQL', word)]),
    ['no word', set('server', { conclusion: null }), red('server', '')],
    ['a new red check of another app', add(appCheck('scan', { id: 20, conclusion: 'FAILURE' })), red('scan', 'FAILURE')],
  ]);
});

test('5: success, skipped and neutral pass for a check that is not required', () => {
  passes(
    ['SUCCESS', 'SKIPPED', 'NEUTRAL'].flatMap((word) =>
      ['server', 'CodeQL'].map((name) => [`${name} ${word}`, set(name, { conclusion: word })]),
    ),
  );
});

test('5: an old-style status passes only with success', () => {
  passes([['success', add(oldStatus('SUCCESS'))]]);
  refused(['FAILURE', 'ERROR', 'PENDING', 'EXPECTED'].map((word) => [word, add(oldStatus(word)), redStatus(word)]));
});

test('6: a check that has not finished is refused', () => {
  refused(
    ['QUEUED', 'IN_PROGRESS', 'WAITING', 'PENDING', 'REQUESTED'].flatMap((word) =>
      ['server', 'hygiene', 'CodeQL'].map((name) => [
        `${name} ${word}`,
        set(name, { status: word, conclusion: null, completedAt: null }),
        running(name, word),
      ]),
    ),
  );
});

test('7: a required check may have finished exactly 7 days ago, not longer', () => {
  passes([
    ['exactly 7 days', set('gate result', { completedAt: '2026-12-17T12:00:00Z' })],
    ['just now', set('hygiene', { completedAt: '2026-12-24T12:00:00Z' })],
    ['an old check that is not required', set('server', { completedAt: '2026-12-01T12:00:00Z' })],
  ]);
  refused(
    ['gate result', 'hygiene'].map((name) => [
      `${name}, one second more`,
      set(name, { completedAt: '2026-12-17T11:59:59Z' }),
      tooOld(name, '2026-12-17T11:59:59Z'),
    ]),
  );
});

test('7: a required check without a usable finish time is refused', () => {
  refused([
    ['none', set('hygiene', { completedAt: null }), noTime('hygiene', '')],
    ['not a time', set('hygiene', { completedAt: 'yesterday' }), noTime('hygiene', 'yesterday')],
    ['a number', set('hygiene', { completedAt: 2026 }), 'The required check "hygiene" has no finish time that can be read: 2026'],
    [
      'in the future',
      set('hygiene', { completedAt: '2026-12-24T12:00:01Z' }),
      future('hygiene', '2026-12-24T12:00:01Z'),
    ],
    [
      'no time to compare with',
      (input) => delete input.now,
      future('gate result', '2026-12-24T11:00:00Z'),
      future('hygiene', '2026-12-24T11:00:00Z'),
    ],
  ]);
});

test('8: a branch that is behind main is refused', () => {
  refused([
    ['one behind', (input) => (input.behindBy = 1), behind(1)],
    ['unknown', (input) => delete input.behindBy, behind('""')],
    ['null', (input) => (input.behindBy = null), behind('""')],
    ['not a number', (input) => (input.behindBy = '0'), behind('"0"')],
  ]);
});

test('only the newest run of a workflow counts', () => {
  const older = (name, file, run, change) => job(name, file, { id: 1, run, ...change });

  passes([
    ['an older failed hygiene', add(older('hygiene', 'hygiene.yml', 299, { conclusion: 'FAILURE' }))],
    ['an older failed job', add(older('server', 'ci.yml', 199, { conclusion: 'FAILURE' }))],
    ['an older run still going', add(older('gate result', 'ci.yml', 199, { status: 'IN_PROGRESS', conclusion: null }))],
    ['a job the newer run no longer has', add(older('gone', 'ci.yml', 199, { conclusion: 'FAILURE' }))],
  ]);
  refused([
    [
      'a newer failed hygiene',
      add(job('hygiene', 'hygiene.yml', { id: 30, run: 301, conclusion: 'FAILURE' })),
      notSuccess('hygiene', 'FAILURE'),
    ],
    [
      'a newer run without the check',
      add(job('server', 'hygiene.yml', { id: 30, run: 301 })),
      missing('hygiene'),
    ],
  ]);
});

test('only the newest check of an app and name counts, when there is no workflow run', () => {
  const failed = (id, app) => appCheck('CodeQL', { id, app, conclusion: 'FAILURE' });

  passes([['an older red one', add(failed(9))]]);
  refused([
    ['a newer red one', add(failed(20)), red('CodeQL', 'FAILURE')],
    ['a red one of another app', add(failed(9, 222)), red('CodeQL', 'FAILURE')],
  ]);
});

test('a red check of another app is refused beside green required checks, until a newer green one', () => {
  const input = sample();
  input.contexts = input.contexts.filter((context) => context.name === 'gate result' || context.name === 'hygiene');
  input.contexts.push(appCheck('CodeQL', { id: 14, conclusion: 'FAILURE' }));

  assert.deepEqual(stateRefusals(input), [red('CodeQL', 'FAILURE')]);

  input.contexts.push(appCheck('CodeQL', { id: 15 }));

  assert.deepEqual(stateRefusals(input), []);
});

test('a check that cannot be placed in a run is never hidden by a newer one', () => {
  const unplaced = (id, conclusion) => {
    const check = job('server', 'ci.yml', { id, run: id, conclusion });
    check.checkSuite.workflowRun.workflow = null;
    return check;
  };

  refused([['two without a workflow file', add(unplaced(1, 'FAILURE'), unplaced(2, 'SUCCESS')), red('server', 'FAILURE')]]);
});

test('newestChecks keeps the newest run of each workflow and every status', () => {
  const older = job('hygiene', 'hygiene.yml', { id: 1, run: 299 });
  const status = oldStatus('SUCCESS');
  const { contexts } = sample();

  const kept = newestChecks([older, ...contexts, status]);

  assert.deepEqual(new Set(kept), new Set([...contexts, status]));
  assert.equal(kept.length, 5);
});

// One fault for each of the rules 1 to 8.
function faulty() {
  const input = sample();
  input.pull.isDraft = true;
  drop('gate result')(input);
  set('hygiene', { conclusion: 'SKIPPED', completedAt: '2026-12-01T12:00:00Z' })(input);
  suite('hygiene')(input).app.databaseId = 1;
  set('server', { conclusion: 'FAILURE' })(input);
  set('CodeQL', { status: 'QUEUED', conclusion: null })(input);
  add(appCheck('audit', { id: 21, conclusion: 'FAILURE' }))(input);
  input.behindBy = 2;
  return input;
}

const faults = [
  'The pull request is a draft',
  missing('gate result'),
  notActions('hygiene', 1),
  notSuccess('hygiene', 'SKIPPED'),
  red('audit', 'FAILURE'),
  red('server', 'FAILURE'),
  running('CodeQL', 'QUEUED'),
  tooOld('hygiene', '2026-12-01T12:00:00Z'),
  behind(2),
];

test('several faults give every refusal, in the order of the rules', () => {
  assert.deepEqual(stateRefusals(faulty()), faults);
});

test('the order of the checks changes nothing', () => {
  const good = sample();
  const bad = faulty();
  good.contexts.reverse();
  bad.contexts.reverse();

  assert.deepEqual(stateRefusals(good), []);
  assert.deepEqual(stateRefusals(bad), faults);
});

test('text from GitHub is quoted, so it stays on one line', () => {
  refused([['a line break in a name', set('server', { name: 'x\ny', conclusion: 'FAILURE' }), red('x\\ny', 'FAILURE')]]);
});
