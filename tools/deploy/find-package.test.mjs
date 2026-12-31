import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ghClient } from '../repo-settings/repo-settings.mjs';
import { findPackage, Refused, run } from './find-package.mjs';

// Ends the process at any try to start gh, so no catch block can hide it.
const guard = `data:text/javascript,${encodeURIComponent(`
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync']) {
    const real = childProcess[name];
    childProcess[name] = (command, ...rest) => {
      if (/(^|[\\\\/"])gh(\\.exe|\\.cmd)?("|\\s|$)/i.test(String(command))) {
        process.stderr.write('A TEST TRIED TO START THE REAL GH\\n');
        process.exit(97);
      }
      return real(command, ...rest);
    };
  }
  syncBuiltinESMExports();
`)}`;
await import(guard);

const script = fileURLToPath(new URL('./find-package.mjs', import.meta.url));
const repo = 'example-owner/example-repo';
const commit = 'a'.repeat(40);
const other = 'b'.repeat(40);
const digest = `sha256:${'c'.repeat(64)}`;
const name = `olmcp-${commit}`;

const runPath = (file) =>
  `repos/${repo}/actions/workflows/${file}/runs?branch=main&event=push&head_sha=${commit}&per_page=100`;
const artifactPath = (id) => `repos/${repo}/actions/runs/${id}/artifacts?per_page=100`;

const aRun = (more) => ({
  id: 11,
  head_sha: commit,
  head_branch: 'main',
  event: 'push',
  status: 'completed',
  conclusion: 'success',
  run_started_at: '2030-01-10T11:00:00Z',
  ...more,
});

const anArtifact = (more) => ({ id: 31, name, expired: false, digest, workflow_run: { head_sha: commit }, ...more });

const listed = (key, entries, total = entries.length) => ({ status: 200, body: { total_count: total, [key]: entries } });

// GitHub as it answers for a commit that passed. Each value can be swapped.
function answers({ ci = [aRun()], codeql = [aRun({ id: 22 })], artifacts = [anArtifact()], more = {} } = {}) {
  const all = {
    [runPath('ci.yml')]: listed('workflow_runs', ci),
    [runPath('codeql.yml')]: listed('workflow_runs', codeql),
    [artifactPath(11)]: listed('artifacts', artifacts),
    ...more,
  };
  const calls = [];
  const gh = (method, path, body) => {
    calls.push(body === undefined ? `${method} ${path}` : `${method} ${path} with a body`);
    return all[path] ?? { status: 404, body: { message: 'Not Found' } };
  };
  return { gh, calls };
}

const find = (given, wanted = commit) => findPackage(answers(given).gh, repo, wanted);

function stops(given, sentence) {
  assert.throws(
    () => find(given),
    (problem) => problem instanceof Refused && problem.message === sentence,
    sentence,
  );
}

const unknownShape = (given) => assert.throws(() => find(given), /has a shape that is not known/);

test('a commit that passed leads to its one package, with three reads', () => {
  const { gh, calls } = answers();

  assert.deepEqual(findPackage(gh, repo, commit), { id: 31, name, digest });
  assert.deepEqual(calls, [
    `GET ${runPath('ci.yml')}`,
    `GET ${runPath('codeql.yml')}`,
    `GET ${artifactPath(11)}`,
  ]);
});

test('anything but 40 small hex letters is refused before any call', () => {
  const wrong = [
    'a'.repeat(39),
    'a'.repeat(41),
    'A'.repeat(40),
    'g'.repeat(40),
    ` ${commit}`,
    `${commit} `,
    `${commit}\n`,
    'main',
    '',
    undefined,
  ];
  for (const value of wrong) {
    const { gh, calls } = answers();

    assert.throws(
      () => findPackage(gh, repo, value),
      (problem) => problem instanceof Refused && problem.message === 'Give the full commit id: 40 small hex letters.',
      JSON.stringify(value),
    );
    assert.deepEqual(calls, []);
  }
});

test('a commit without a ci or a codeql run on main stops', () => {
  stops({ ci: [] }, 'There is no CI run for this commit on main.');
  stops({ codeql: [] }, 'There is no CodeQL run for this commit on main.');
});

test('a run that has not finished stops', () => {
  const waiting = { status: 'in_progress', conclusion: null };

  stops({ ci: [aRun(waiting)] }, 'The newest CI run of this commit has not finished.');
  stops({ codeql: [aRun({ id: 22, ...waiting })] }, 'The newest CodeQL run of this commit has not finished.');
});

test('a run that did not succeed stops', () => {
  for (const conclusion of ['failure', 'cancelled', 'skipped', 'neutral', 'timed_out', null]) {
    stops({ ci: [aRun({ conclusion })] }, 'The newest CI run of this commit did not pass.');
    stops({ codeql: [aRun({ id: 22, conclusion })] }, 'The newest CodeQL run of this commit did not pass.');
  }
});

test('the newest attempt counts, in any order of the list', () => {
  const passed = aRun();
  const failedLater = aRun({ id: 12, conclusion: 'failure', run_started_at: '2030-01-10T12:00:00Z' });
  for (const ci of [
    [passed, failedLater],
    [failedLater, passed],
  ]) {
    stops({ ci }, 'The newest CI run of this commit did not pass.');
  }

  // A re-run of the older run gives it the later start time.
  const failed = aRun({ id: 12, conclusion: 'failure' });
  const rerun = aRun({ run_started_at: '2030-01-10T13:00:00Z' });
  for (const ci of [
    [failed, rerun],
    [rerun, failed],
  ]) {
    assert.equal(find({ ci }).id, 31);
  }
});

test('a run of another commit, branch or event is never used', () => {
  for (const wrong of [{ head_sha: other }, { head_branch: 'example-branch' }, { event: 'pull_request' }]) {
    unknownShape({ ci: [aRun(wrong)] });
    unknownShape({ codeql: [aRun({ id: 22, ...wrong })] });
  }
});

test('no package, or only packages of other names, stops', () => {
  const sentence = 'CI made no package for this commit.';

  stops({ artifacts: [] }, sentence);
  stops({ artifacts: [anArtifact({ name: `olmcp-${other}` }), anArtifact({ name: 'olmcp' })] }, sentence);
});

test('two packages of the name stop', () => {
  stops({ artifacts: [anArtifact(), anArtifact({ id: 32 })] }, 'There is more than one package for this commit.');
});

test('an expired package stops', () => {
  stops(
    { artifacts: [anArtifact({ expired: true })] },
    'The package of this commit is gone. Packages are kept for 90 days.',
  );
});

test('a package without a full sha256 digest stops', () => {
  const sentence = 'GitHub gives no digest for this package, so it cannot be checked.';
  const wrong = [
    undefined,
    null,
    '',
    'c'.repeat(64),
    `sha1:${'c'.repeat(40)}`,
    `sha256:${'c'.repeat(63)}`,
    `sha256:${'c'.repeat(65)}`,
    `sha256:${'C'.repeat(64)}`,
  ];
  for (const value of wrong) stops({ artifacts: [anArtifact({ digest: value })] }, sentence);
});

test('a package of another commit is never used', () => {
  unknownShape({ artifacts: [anArtifact({ workflow_run: { head_sha: other } })] });
});

test('more than one page of results stops', () => {
  const sentence = 'GitHub has more than one page of results, so nothing is guessed.';
  const full = (entry) => Array.from({ length: 100 }, () => entry);

  stops({ more: { [runPath('ci.yml')]: listed('workflow_runs', full(aRun()), 101) } }, sentence);
  stops({ more: { [runPath('codeql.yml')]: listed('workflow_runs', full(aRun()), 101) } }, sentence);
  stops({ more: { [artifactPath(11)]: listed('artifacts', full(anArtifact()), 101) } }, sentence);
});

test('an answer of an unknown shape stops', () => {
  const bodies = [
    undefined,
    null,
    [],
    {},
    { total_count: 1 },
    { total_count: '1', workflow_runs: [aRun()] },
    { total_count: 0, workflow_runs: [aRun()] },
    { total_count: 1, workflow_runs: [null] },
  ];
  for (const body of bodies) unknownShape({ more: { [runPath('ci.yml')]: { status: 200, body } } });

  for (const field of Object.keys(aRun())) unknownShape({ ci: [aRun({ [field]: undefined })] });
  unknownShape({ ci: [aRun({ run_started_at: 'soon' })] });
  for (const field of ['id', 'name', 'expired', 'workflow_run']) {
    unknownShape({ artifacts: [anArtifact({ [field]: undefined })] });
  }
});

test('an error from GitHub stops, and its words are quoted', () => {
  for (const path of [runPath('ci.yml'), runPath('codeql.yml'), artifactPath(11)]) {
    assert.throws(
      () => find({ more: { [path]: { status: 500, body: { message: 'broken\n::warning::' } } } }),
      { message: 'GitHub answered HTTP 500 "broken\\n::warning::"' },
    );
    assert.throws(() => find({ more: { [path]: { status: 401 } } }), /gh is not signed in/);
  }
});

test('the lists are read through ghClient, as GET calls to github.com', () => {
  const seen = [];
  const execute = (program, args) => {
    seen.push([program, ...args]);
    const path = args.at(-1);
    const { body } = answers().gh('GET', path);
    return { status: 0, stdout: `HTTP/2.0 200 OK\n\n${JSON.stringify(body)}` };
  };

  assert.equal(findPackage(ghClient(execute), repo, commit).id, 31);
  assert.equal(seen.length, 3);
  for (const call of seen) assert.deepEqual(call.slice(0, 7), ['gh', 'api', '--hostname', 'github.com', '--include', '--method', 'GET']);
});

function runScript(given, more = {}) {
  const lines = [];
  const errors = [];
  const status = run({
    commit,
    origin: () => `https://github.com/${repo}.git`,
    gh: answers(given).gh,
    log: (line) => lines.push(line),
    error: (line) => errors.push(line),
    ...more,
  });
  return { status, lines, errors };
}

test('a found package ends with 0', () => {
  assert.deepEqual(runScript(), { status: 0, lines: [`found the package of this commit: ${name}`], errors: [] });
});

test('a refusal ends with 1 and its plain sentence', () => {
  assert.deepEqual(runScript({ artifacts: [] }), {
    status: 1,
    lines: [],
    errors: ['CI made no package for this commit.'],
  });
});

test('what cannot be read ends with 2', () => {
  const noAnswer = ghClient(() => ({ error: new Error('example'), status: null, stdout: '' }));

  for (const more of [{ gh: noAnswer }, { origin: () => 'https://example.invalid/x' }]) {
    const { status, lines, errors } = runScript({}, more);

    assert.equal(status, 2);
    assert.deepEqual(lines, []);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^the package could not be checked: /);
  }
});

test('the script runs and takes the commit from DEPLOY_COMMIT only', () => {
  const start = (env, ...args) =>
    spawnSync(process.execPath, ['--import', guard, script, ...args], {
      encoding: 'utf8',
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

  for (const result of [start({ DEPLOY_COMMIT: 'main' }), start({ DEPLOY_COMMIT: '' }, commit)]) {
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stderr.trim(), 'Give the full commit id: 40 small hex letters.');
  }
});
