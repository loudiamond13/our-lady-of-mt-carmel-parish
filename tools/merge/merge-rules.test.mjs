import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withoutComments } from '../gates/comments.mjs';
import * as merge from './merge-rules.mjs';
import {
  definitionOfDone,
  dependabotLines,
  isDependabot,
  newestChecks,
  refusals,
  requiredChecks,
  stateRefusals,
  textRefusals,
} from './merge-rules.mjs';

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
    job('codeql result', 'codeql.yml', { id: 15, run: 400 }),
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
const oldCheck = (name, time) => `The check "${name}" finished more than 7 days ago, at "${time}"`;
const noTimeCheck = (name, time) => `The check "${name}" has no finish time that can be read: "${time}"`;
const futureCheck = (name, time) => `The check "${name}" has a finish time in the future: "${time}"`;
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

test('the required checks are gate result, hygiene and codeql result, each from its workflow file', () => {
  assert.deepEqual(requiredChecks, [
    { name: 'gate result', workflow: 'ci.yml' },
    { name: 'hygiene', workflow: 'hygiene.yml' },
    { name: 'codeql result', workflow: 'codeql.yml' },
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
    ['no codeql result', drop('codeql result'), missing('codeql result')],
    [
      'no checks at all',
      (input) => (input.contexts = []),
      missing('codeql result'),
      missing('gate result'),
      missing('hygiene'),
    ],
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
    ['codeql result of another app', (input) => (suite('codeql result')(input).app.databaseId = 1), notActions('codeql result', 1)],
    [
      'codeql result on a push',
      (input) => (suite('codeql result')(input).workflowRun.event = 'push'),
      'The required check "codeql result" ran on "push", not on "pull_request"',
    ],
    [
      'codeql result from another file',
      file('codeql result', workflow('other.yml')),
      notFile('codeql result', 'codeql.yml', workflow('other.yml')),
    ],
    [
      'a job named codeql result in ci.yml',
      add(job('codeql result', 'ci.yml', { id: 97, run: 200 })),
      notFile('codeql result', 'codeql.yml', workflow('ci.yml')),
    ],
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
      ['gate result', 'hygiene', 'codeql result'].map((name) => [
        `${name} ${word}`,
        set(name, { conclusion: word }),
        notSuccess(name, word),
      ]),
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
      ['server', 'hygiene', 'codeql result', 'CodeQL'].map((name) => [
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
    ['exactly 7 days, not required', set('server', { completedAt: '2026-12-17T12:00:00Z' })],
  ]);
  refused(
    ['gate result', 'hygiene', 'codeql result'].map((name) => [
      `${name}, one second more`,
      set(name, { completedAt: '2026-12-17T11:59:59Z' }),
      tooOld(name, '2026-12-17T11:59:59Z'),
    ]),
  );
  refused([
    [
      'an old check that is not required',
      set('server', { completedAt: '2026-12-01T12:00:00Z' }),
      oldCheck('server', '2026-12-01T12:00:00Z'),
    ],
    [
      'server, one second more',
      set('server', { completedAt: '2026-12-17T11:59:59Z' }),
      oldCheck('server', '2026-12-17T11:59:59Z'),
    ],
  ]);
});

const longAgo = '2026-12-01T12:00:00Z';
const oldJob = (name, file, run) => job(name, file, { id: 40, run, completedAt: longAgo });

test('D-208: every check of the newest run of a needed workflow has to be fresh', () => {
  const file = (name, path) => (input) => (suite(name)(input).workflowRun.workflow.resourcePath = path);

  refused([
    ...['SKIPPED', 'NEUTRAL'].map((word) => [
      `server ${word}`,
      set('server', { conclusion: word, completedAt: longAgo }),
      oldCheck('server', longAgo),
    ]),
    ['in hygiene.yml', add(oldJob('example hygiene job', 'hygiene.yml', 300)), oldCheck('example hygiene job', longAgo)],
    ['in codeql.yml', add(oldJob('example scan job', 'codeql.yml', 400)), oldCheck('example scan job', longAgo)],
    [
      'red and old',
      set('server', { conclusion: 'FAILURE', completedAt: longAgo }),
      red('server', 'FAILURE'),
      oldCheck('server', longAgo),
    ],
    [
      'a required check from another file',
      (input) => {
        file('gate result', workflow('other.yml'))(input);
        set('gate result', { completedAt: longAgo })(input);
      },
      notFile('gate result', 'ci.yml', workflow('other.yml')),
      tooOld('gate result', longAgo),
    ],
  ]);
});

test('D-208: a check of a needed run without a usable finish time is refused', () => {
  refused([
    ['none', set('server', { completedAt: null }), noTimeCheck('server', '')],
    ['not a time', set('server', { completedAt: 'yesterday' }), noTimeCheck('server', 'yesterday')],
    [
      'in the future',
      set('server', { completedAt: '2026-12-24T12:00:01Z' }),
      futureCheck('server', '2026-12-24T12:00:01Z'),
    ],
  ]);
});

test('D-208: the age of any other check does not count', () => {
  passes([
    ['another workflow file', add(oldJob('example weekly job', 'weekly.yml', 500))],
    ['a file with a longer name', add(oldJob('example other job', 'not-ci.yml', 500))],
    ["GitHub's own CodeQL", set('CodeQL', { completedAt: longAgo })],
    ['an older run of ci.yml', add(oldJob('server', 'ci.yml', 199))],
    ['a job the newer run no longer has', add(oldJob('gone', 'ci.yml', 199))],
  ]);
  refused([
    [
      'not finished',
      set('server', { status: 'IN_PROGRESS', conclusion: null, completedAt: longAgo }),
      running('server', 'IN_PROGRESS'),
    ],
  ]);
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
      futureCheck('server', '2026-12-24T11:00:00Z'),
      future('codeql result', '2026-12-24T11:00:00Z'),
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

test('D-148: a green codeql result beside a red CodeQL check of GitHub is refused, until a newer green one', () => {
  const input = sample();
  drop('CodeQL')(input);
  drop('server')(input);
  assert.equal(find(input, 'codeql result').conclusion, 'SUCCESS');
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
  assert.equal(kept.length, 6);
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

const template = readFileSync(new URL('../../.github/pull_request_template.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const lineTexts = [...template.matchAll(/^- \[ \] (.+)$/gm)].map((match) => match[1]);
const ticked = template.replaceAll('- [ ] ', '- [x] ');
const shortList = ['- [x] Versions checked', '- [x] Licenses are fine', '- [x] I approve'];
const notes = 'Bumps example-package from 1.0.0 to 1.0.1.';
const botText = [...shortList, '', notes, ''].join('\n');

const person = (body = ticked) => ({ body, isCrossRepository: false, author: { __typename: 'User', login: 'example-owner' } });
const bot = (body = botText) => ({
  body,
  isCrossRepository: false,
  author: { __typename: 'Bot', login: 'dependabot', databaseId: 49699333 },
  headRefOid: head,
});

const head = 'f'.repeat(40);
const earlier = 'e'.repeat(40);
// A commit as GitHub lists it: by Dependabot, made and signed by GitHub itself.
const ownCommit = (sha = head, change = {}) => ({
  sha,
  author: { id: 49699333 },
  committer: { id: 19864447 },
  commit: { message: 'Bump example-package', verification: { verified: true } },
  ...change,
});
const ownCommits = () => [ownCommit()];
const unsigned = { commit: { message: 'Bump example-package', verification: { verified: false } } };

const noBox = 'The text has no checklist box';
const openBox = (line) => `A box is not ticked: "${line}"`;
const noLine = (text) => `A checklist line is not there and ticked: "${text}"`;
const noneOfTheSeven = lineTexts.map(noLine);
const noShortList =
  'A Dependabot pull request needs these as its first three lines that are not empty, in this order: ' +
  '"- [x] Versions checked", "- [x] Licenses are fine", "- [x] I approve"';

// Each row is a pull request and what its text is refused for.
function read(rows) {
  for (const [label, pull, ...expected] of rows) assert.deepEqual(textRefusals(pull, ownCommits()), expected, label);
}

const zero = '- [x] Zero warnings';
const instead = (line) => person(ticked.replace(zero, () => line));

test('the seven lines are those of the pull request template', () => {
  assert.equal(lineTexts.length, 7);
  assert.deepEqual(definitionOfDone, lineTexts);
});

test('the three lines of a Dependabot pull request are fixed', () => {
  assert.deepEqual(dependabotLines, shortList);
});

test('a ticked template and a ticked short list give no refusal', () => {
  read([
    ['person', person()],
    ['Dependabot', bot()],
  ]);
});

test('the template as it stands is refused', () => {
  read([['open', person(template), ...lineTexts.map((text) => openBox(`- [ ] ${text}`)), ...noneOfTheSeven]]);
});

test('9: a text without any box is refused', () => {
  read([
    ['other text', person('No checklist here.'), noBox, ...noneOfTheSeven],
    ['empty', person(''), noBox, ...noneOfTheSeven],
    ['no text', person(null), noBox, ...noneOfTheSeven],
    ['Dependabot, empty', bot(''), noBox, noShortList],
    ['Dependabot, release notes only', bot(notes), noBox, noShortList],
  ]);
});

test('9: one box that is not ticked is refused, wherever it stands', () => {
  const lines = ['- [ ] Extra', '  * [ ] Nested', '> - [ ] Quoted', '1. [ ] Numbered', '+ [ ] Plus', '- - [ ] Twice'];

  read(
    lines.flatMap((line) => [
      [`${line}, above`, person(`${line}\n${ticked}`), openBox(line)],
      [`${line}, below`, person(`${ticked}\n${line}\n`), openBox(line)],
    ]),
  );
  read([['a template line', instead('- [ ] Zero warnings'), openBox('- [ ] Zero warnings'), noLine('Zero warnings')]]);
});

test('10: each of the seven template lines must be there', () => {
  assert.equal(lineTexts.length, 7);
  read(lineTexts.map((text) => [text, person(ticked.replace(`- [x] ${text}\n`, '')), noLine(text)]));
});

test('10: a capital X counts, and text may follow the line', () => {
  read([
    ['capital', instead('- [X] Zero warnings')],
    ['a reason', instead('- [x] Zero warnings (no code changed)')],
  ]);
});

test('10: a different start is not the line', () => {
  const others = ['- [x] Almost zero warnings', '  - [x] Zero warnings', '* [x] Zero warnings', 'Done: - [x] Zero warnings'];

  read(others.map((line) => [line, instead(line), noLine('Zero warnings')]));
});

test('10: a line in a hidden comment does not count', () => {
  read([
    ['one line', instead(`<!-- ${zero} -->`), noLine('Zero warnings')],
    ['several lines', instead(`<!--\n${zero}\n-->`), noLine('Zero warnings')],
    ['never closed', person(`<!--\n${ticked.replace(/^<!--.*-->\n/, '')}`), noBox, ...noneOfTheSeven],
  ]);
});

test('a hidden comment holds no open box, and one that is never closed hides none', () => {
  read([
    ['closed', person(`${ticked}\n<!--\n- [ ] Extra\n-->\n`)],
    ['never closed', person(`${ticked}\n<!--\n- [ ] Extra\n`), openBox('- [ ] Extra')],
  ]);
});

test('a line ending with a carriage return is the same line', () => {
  const windows = (text) => text.replaceAll('\n', '\r\n');

  read([
    ['person', person(windows(ticked))],
    ['Dependabot', bot(windows(botText))],
    ['an open box', person(windows(`${ticked}\n- [ ] Extra\n`)), openBox('- [ ] Extra')],
  ]);
});

test('11: each of the three short lines must be there and ticked', () => {
  read(
    shortList.flatMap((line) => [
      [`without ${line}`, bot(botText.replace(`${line}\n`, '')), noShortList],
      [`open ${line}`, bot(botText.replace(line, line.replace('[x]', '[ ]'))), noShortList],
    ]),
  );
});

test('11: the three lines must be exact, in order, and first', () => {
  const [versions, licenses, approve] = shortList;

  read([
    ['another order', bot([licenses, versions, approve].join('\n')), noShortList],
    ['text above', bot(`Please look.\n${botText}`), noShortList],
    ['a comment above', bot(`<!-- note -->\n${botText}`), noShortList],
    ['text between', bot([versions, 'and', licenses, approve].join('\n')), noShortList],
    ['a capital X', bot(botText.replace('[x]', '[X]')), noShortList],
    ['words after a line', bot(botText.replace(approve, `${approve} later`)), noShortList],
    ['empty lines around them', bot(['', versions, '  ', licenses, '', approve].join('\n'))],
    ['open boxes in the release notes', bot(`${botText}\n- [ ] Their own task\n`)],
  ]);
});

test('11: the three lines further down, in release notes, do not count', () => {
  read([['release notes', bot([notes, '', '## Release notes', ...shortList].join('\n')), noShortList]]);
});

test('a normal pull request with only the short list is refused', () => {
  read([['person', person(botText), ...noneOfTheSeven]]);
});

test('Dependabot is a bot with its own id, from a branch of this repo', () => {
  assert.equal(isDependabot(bot()), true);

  const others = {
    'a person with that name': { author: { __typename: 'User', login: 'dependabot', databaseId: 49699333 } },
    'another bot': { author: { __typename: 'Bot', login: 'dependabot', databaseId: 1 } },
    'no author': { author: null },
    'a fork': { isCrossRepository: true },
    'fork not known': { isCrossRepository: undefined },
    'only its branch and title': {
      author: person().author,
      headRefName: 'dependabot/npm_and_yarn/example-package-1.0.1',
      title: 'build: bump example-package from 1.0.0 to 1.0.1',
    },
  };

  for (const [label, change] of Object.entries(others)) {
    const pull = { ...bot(), ...change };

    assert.equal(isDependabot(pull), false, label);
    assert.deepEqual(textRefusals(pull, ownCommits()), noneOfTheSeven, label);
  }
});

// What a Dependabot pull request with these commits is refused for, with three lines and with seven.
function judged(commits, label, ...withThreeLines) {
  assert.deepEqual(textRefusals(bot(), commits), withThreeLines, label);
  assert.deepEqual(textRefusals(bot(ticked), commits), [], `${label}, with seven boxes`);
}

const notItsOwn = [
  ['another author', { author: { id: 1001 } }],
  ['no author', { author: null }],
  ['another committer', { committer: { id: 1001 } }],
  ['Dependabot as committer', { committer: { id: 49699333 } }],
  ['no committer', { committer: null }],
  ['no valid signature', unsigned],
  ['only the author fits', { committer: { id: 1001 }, ...unsigned }],
  ['only the committer fits', { author: { id: 1001 }, ...unsigned }],
  ['only the signature fits', { author: { id: 1001 }, committer: { id: 1001 } }],
];

test('D-210: a commit that is not all three of them asks for the seven boxes', () => {
  for (const [label, change] of notItsOwn) {
    const foreign = ownCommit(earlier, change);
    const commits = [foreign, ownCommit()];

    assert.deepEqual(merge.commitsByOthers({ pull: bot(), commits }), { others: [foreign], sure: true }, label);
    judged(commits, label, ...noneOfTheSeven);
    judged([ownCommit(head, change)], `${label}, as the head commit`, ...noneOfTheSeven);
  }
});

test('D-210: up to 249 commits of its own pass with three lines, from 250 on they ask for seven boxes', () => {
  const many = (count) => [...Array.from({ length: count - 1 }, () => ownCommit(earlier)), ownCommit()];

  assert.deepEqual(merge.commitsByOthers({ pull: bot(), commits: many(249) }), { others: [], sure: true });
  assert.deepEqual(textRefusals(bot(), many(249)), []);
  assert.deepEqual(merge.commitsByOthers({ pull: bot(), commits: many(250) }), { others: [], sure: false });
  judged(many(250), '250 commits', ...noneOfTheSeven);
});

test('D-210: a list that is missing, empty or ends with another commit asks for the seven boxes', () => {
  const doubts = [
    ['no list', undefined],
    ['an empty list', []],
    ['another last commit', [ownCommit(earlier)]],
    ['the head commit not last', [ownCommit(), ownCommit(earlier)]],
  ];

  for (const [label, commits] of doubts) {
    assert.equal(merge.commitsByOthers({ pull: bot(), commits }).sure, false, label);
    judged(commits, label, ...noneOfTheSeven);
  }
  assert.equal(merge.commitsByOthers({ pull: { ...bot(), headRefOid: undefined }, commits: [{}] }).sure, false);
});

test('D-210: the commits of a pull request of a person change nothing', () => {
  for (const commits of [undefined, [], [ownCommit(earlier, { author: null })], ownCommits()]) {
    assert.deepEqual(textRefusals(person(), commits), []);
    assert.deepEqual(textRefusals(person(botText), commits), noneOfTheSeven);
  }
});

const sameRules = () => ({ comparedWithMain: true, different: [] });
const whole = (input, pull = person()) => ({
  ...input,
  pull: { ...input.pull, ...pull },
  commits: ownCommits(),
  rules: sameRules(),
  sameCommit: [],
});

test('a good pull request gives no refusal at all', () => {
  assert.deepEqual(refusals(whole(sample())), []);
  assert.deepEqual(refusals(whole(sample(), bot())), []);
});

test('D-210: all refusals are judged with the commits that were read', () => {
  const foreign = [ownCommit(head, { author: { id: 1001 } })];

  assert.deepEqual(refusals({ ...whole(sample(), bot()), commits: foreign }), noneOfTheSeven);
  assert.deepEqual(refusals({ ...whole(sample(), bot()), commits: undefined }), noneOfTheSeven);
});

test('several faults give the state texts and then the text texts, in a fixed order', () => {
  const body = `${ticked.replace(zero, '- [ ] Zero warnings').replace('- [x] No secrets or real data\n', '')}\n- [ ] Extra\n`;

  assert.deepEqual(refusals(whole(faulty(), person(body))), [
    ...faults,
    openBox('- [ ] Zero warnings'),
    openBox('- [ ] Extra'),
    noLine('Zero warnings'),
    noLine('No secrets or real data'),
  ]);
});

const ruleFile = 'tools/merge/merge-rules.mjs';
const otherRuleFile = 'tools/gates/comments.mjs';
const notMain = (path) =>
  `The rule file "${path}" differs from the one on main. ` +
  'Switch to main, get its newest state, and run this script again';
const notHead = (path) =>
  `The rule file "${path}" differs from the one at the commit of this pull request, and main has no merge script yet. ` +
  'Check out that commit, and run this script again';
const notCompared = 'The merge rules were not compared with those on main';

test('D-211: each rule file that differs is refused by name', () => {
  const rows = [
    ['all the same', sameRules()],
    ['the same as at the commit', { comparedWithMain: false, different: [] }],
    ['one differs', { comparedWithMain: true, different: [ruleFile] }, notMain(ruleFile)],
    ['two differ', { comparedWithMain: true, different: [otherRuleFile, ruleFile] }, notMain(otherRuleFile), notMain(ruleFile)],
    ['not those of the commit', { comparedWithMain: false, different: [ruleFile] }, notHead(ruleFile)],
  ];

  for (const [label, rules, ...expected] of rows) assert.deepEqual(merge.rulesRefusals(rules), expected, label);
});

test('D-211: without a result of the comparison it is refused', () => {
  const doubts = [undefined, null, {}, { different: [] }, { comparedWithMain: true }, { comparedWithMain: 'yes', different: [] }];

  for (const rules of doubts) {
    assert.deepEqual(merge.rulesRefusals(rules), [notCompared], JSON.stringify(rules));
    assert.deepEqual(refusals({ ...whole(sample()), rules }), [notCompared], JSON.stringify(rules));
  }
});

test('D-211: the texts about the rule files come before all others', () => {
  const rules = { comparedWithMain: true, different: [ruleFile] };

  assert.deepEqual(refusals({ ...whole(faulty()), rules }), [notMain(ruleFile), ...faults]);
});

const shared = (start, numbers, end) =>
  `${start} the same last commit: ${numbers}. ${end}, or add a commit to this one, and run this script again`;
const sharedByOne = shared('Another open pull request has', '#13', 'Close the other one');
const notLookedUp = 'The other open pull requests were not looked up';

test('D-214: another open pull request with the same last commit is refused by its number', () => {
  const judged = (sameCommit) => refusals({ ...whole(sample()), sameCommit });

  assert.deepEqual(judged([]), []);
  assert.deepEqual(judged([13]), [sharedByOne]);
  assert.deepEqual(judged([104, 13]), [shared('Other open pull requests have', '#13, #104', 'Close them')]);
});

test('D-214: without the result of the look for other pull requests it is refused', () => {
  for (const sameCommit of [undefined, null, 13, '', {}]) {
    assert.deepEqual(refusals({ ...whole(sample()), sameCommit }), [notLookedUp], JSON.stringify(sameCommit));
  }
});

test('D-214: its text comes after those about the state', () => {
  assert.deepEqual(refusals({ ...whole(faulty()), sameCommit: [13] }), [...faults, sharedByOne]);
});

const fenced = (inner, mark = '```', info = '') => `${mark}${info}\n${inner}\n${mark}`;
const extra = openBox('- [ ] Extra');
const below = (text) => person(`${ticked}\n${text}\n`);

test('a tick that GitHub may not show as a box does not count', () => {
  const rows = [
    ['a fence of backticks', fenced(ticked)],
    ['a fence of tildes', fenced(ticked, '~~~')],
    ['a fence with a language word', fenced(ticked, '```', 'md')],
    ['a fence with an indentation of 2', `  \`\`\`\n${ticked}\n  \`\`\``],
    ['a longer fence that holds a shorter one', fenced(fenced(ticked), '````')],
    ['a tilde fence that holds a backtick fence', fenced(fenced(ticked), '~~~')],
    ['a fence that is never closed', `\`\`\`\n${ticked}`],
    ['a fence behind a list mark', `- \`\`\`\n${ticked}`],
    ['a fence behind a quote mark', `> \`\`\`\n${ticked}`],
    ['a closing mark with another indentation', `\`\`\`\ntext\n  \`\`\`\n${ticked}`],
    ['pre', `<pre>\n${ticked}\n</pre>`],
    ['details', `<details>\n\n${ticked}\n</details>`],
    ['below a line that ends with a details tag', `More <details>\n\n${ticked}`],
    ['between two $$ lines', `$$\n${ticked}\n$$`],
    ['around a fence, with comment marks in inline code', `\`<!--\`\n\`\`\`\n\`-->\`\n${ticked}\n\`\`\``],
    ['a second fence, behind a lone carriage return', `\`\`\`\nx\r\`\`\`\n\`\`\`\n${ticked}\n\`\`\``],
    ['a comment that a browser ends early', `<!-- x --!> <pre> -->\n${ticked}`],
  ];

  read(rows.map(([label, body]) => [label, person(body), noBox, ...noneOfTheSeven]));
});

test('one line in a fence or behind a comment does not count', () => {
  read([
    ['in a fence', instead(fenced(zero)), noLine('Zero warnings')],
    ['behind a comment on one line', instead(`<!-- note -->${zero}`), noLine('Zero warnings')],
    ['behind a comment end', instead(`<!--\nnote\n-->${zero}`), noLine('Zero warnings')],
  ]);
});

test('an open box in code, in HTML or behind comment marks is refused', () => {
  read([
    ['in a fence', below(fenced('- [ ] Extra')), extra],
    ['in pre', below('<pre>\n- [ ] Extra\n</pre>'), extra],
    ['after a comment ends', below('<!--\nnote\n-->\n- [ ] Extra'), extra],
    ['between comment marks in inline code', below('`<!--`\n- [ ] Extra\n`-->`'), extra],
    ['between two fences that hold comment marks', below(`${fenced('<!--')}\n- [ ] Extra\n${fenced('-->')}`), extra],
    ['behind a comment end, after an indented start', below('  <!--\n--> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['behind a comment end, after a short comment', below('<!-->\n--> - [ ] Extra'), openBox(' - [ ] Extra')],
  ]);
});

test('an open box behind each comment end is refused', () => {
  read([
    ['behind -->', below('<!--\nnote\n--> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['--!>, then -->, then the box', below('a --!> b --> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['-->, then the box, then --!>', below('a --> - [ ] Extra --!>'), openBox(' - [ ] Extra --!>')],
    ['behind --!>', below('<!--\nnote\n--!> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['-->, then --!>, then the box', below('a --> b --!> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['a start, --!>, the box, then -->', below('<!-- a --!> - [ ] Extra -->'), openBox(' - [ ] Extra -->')],
    ['--!> twice, then the box', below('a --!> b --!> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['--!>, a comment, then the box', below('--!> <!-- n --> - [ ] Extra'), openBox('  - [ ] Extra')],
  ]);
});

const marks = ['note', '<!--', '-->', '--!>', '- [ ] Extra'];
const startsWithBox = (text) => text.trimStart().startsWith('- [ ] Extra');

// The box starts the line without its comments, or what follows its first -->.
function refusedBefore(line) {
  const rest = withoutComments(line);
  const end = rest.indexOf('-->');
  return startsWithBox(rest) || (end !== -1 && startsWithBox(rest.slice(end + 3)));
}

test('over all mixes of comment marks, nothing that was refused before passes', () => {
  let longest = [[]];
  const lines = [];
  for (let length = 1; length <= 6; length += 1) {
    longest = longest.flatMap((mix) => marks.map((mark) => [...mix, mark]));
    lines.push(...longest.map((mix) => mix.join(' ')));
  }
  assert.equal(lines.length, 19_530);

  // The line with $$ makes every mix a line that no walk reads.
  const passes = (line) => textRefusals(person(`${ticked}\n$$\n${line}\n`)).length === 0;
  const before = lines.filter(refusedBefore);
  const behind = lines.filter((line) => line.includes('--!> - [ ] Extra'));
  assert.ok(before.length > 0 && behind.length > 0);

  assert.deepEqual(before.filter(passes).slice(0, 3), [], 'refused before, passes now');
  assert.deepEqual(behind.filter(passes).slice(0, 3), [], 'a box behind --!> passes');
});

test('D-180: an open box behind a lone carriage return is refused', () => {
  read([
    ['behind text', below('note\r- [ ] Extra'), extra],
    ['at the start', below('\r- [ ] Extra'), extra],
    ['with text behind it', below('note\r- [ ] Extra\rmore'), extra],
    ['two of them', below('note\r- [ ] Extra\r- [ ] Second'), extra, openBox('- [ ] Second')],
    ['nested', below('note\r  * [ ] Nested'), openBox('  * [ ] Nested')],
    ['quoted', below('note\r> - [ ] Quoted'), openBox('> - [ ] Quoted')],
    ['behind two carriage returns', below('note\r\r- [ ] Extra'), extra],
    ['before a normal line end', below('note\r- [ ] Extra\r\nmore'), extra],
    ['behind a comment', below('<!-- note -->\r- [ ] Extra'), extra],
    ['behind a comment end', below('<!--\nnote\r--> - [ ] Extra'), openBox(' - [ ] Extra')],
    ['between comment marks', below('<!--\r- [ ] Extra\r-->'), extra],
    ['between a mark and its box', below('-\r[ ] Extra'), openBox('-\\r[ ] Extra')],
  ]);
});

test('D-180: a lone carriage return alone does not stop a merge', () => {
  read([
    ['in text', below('some\rtext')],
    ['before a ticked box', below('note\r- [x] Extra')],
    ['at the end', person(`${ticked}\nnote\r`)],
  ]);
});

// The form of a filled in pull request: proof below each line, and more text after the list.
const filled = [
  'What this change does, in one line.',
  '',
  ...lineTexts.map((text) => `- [x] ${text}\n  - \`example command\` ended with 0`),
  '',
  template.trim().split('\n').at(-1),
  '',
  '**Not in this change**',
  '',
  '- Example item',
  '- Another example item',
].join('\n');

test('a ticked checklist with proof, code or comments around it passes', () => {
  const proof = `${zero}\n\n  \`\`\`\n  example output\n\n  more output\n  \`\`\``;

  read([
    ['filled in', person(filled)],
    ['filled in, with carriage returns', person(filled.replaceAll('\n', '\r\n'))],
    ['proof in a fence', instead(proof)],
    ['a fence above', person(`${fenced('example')}\n\n${ticked}`)],
    ['a comment of several lines above', person(`<!--\n- [ ] Extra\n-->\n\n${ticked}`)],
    ['a web address above', person(`<https://example.com/page>\n\n${ticked}`)],
    ['details below', below('<details>\n\nMore\n</details>')],
    ['an open fence below', below('```\nexample')],
  ]);
});
