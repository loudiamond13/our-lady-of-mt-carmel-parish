import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ghClient } from '../repo-settings/repo-settings.mjs';
import { readPull, run } from './merge-pull-request.mjs';
import { definitionOfDone, refusals } from './merge-rules.mjs';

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

const script = fileURLToPath(new URL('./merge-pull-request.mjs', import.meta.url));
const repo = 'example-owner/example-repo';
const address = `https://github.com/${repo}.git`;
const head = 'a'.repeat(40);
const other = 'b'.repeat(40);
const now = Date.parse('2030-01-10T12:00:00Z');

const actionsCheck = (id, name, file, more) => ({
  __typename: 'CheckRun',
  databaseId: id,
  name,
  status: 'COMPLETED',
  conclusion: 'SUCCESS',
  startedAt: '2030-01-10T11:00:00Z',
  completedAt: '2030-01-10T11:05:00Z',
  isRequired: true,
  checkSuite: {
    app: { databaseId: 15368 },
    workflowRun: { databaseId: id, event: 'pull_request', workflow: { resourcePath: `/${repo}/actions/workflows/${file}` } },
  },
  ...more,
});

// GitHub's own code scanning check: it comes from another app and has no workflow run.
const scanCheck = (more) => ({
  __typename: 'CheckRun',
  databaseId: 300,
  name: 'CodeQL',
  status: 'COMPLETED',
  conclusion: 'SUCCESS',
  startedAt: '2030-01-10T11:10:00Z',
  completedAt: '2030-01-10T11:11:00Z',
  isRequired: false,
  checkSuite: { app: { databaseId: 4242 }, workflowRun: null },
  ...more,
});

// What GitHub would say about a good pull request. All values are made up.
function sample() {
  return {
    pull: {
      number: 12,
      title: 'Example change',
      body: definitionOfDone.map((item) => `- [x] ${item}`).join('\n'),
      isDraft: false,
      state: 'OPEN',
      baseRefName: 'main',
      headRefOid: head,
      headRefName: 'example-branch',
      mergeStateStatus: 'CLEAN',
      isCrossRepository: false,
      author: { __typename: 'User', login: 'example-author' },
    },
    pages: [[actionsCheck(100, 'gate result', 'ci.yml'), actionsCheck(200, 'hygiene', 'hygiene.yml'), scanCheck()]],
    behindBy: 0,
    commits: [{ sha: head, commit: { message: 'Example commit' }, author: { id: 1001, login: 'example-author', type: 'User' } }],
  };
}

function changed(change) {
  const world = sample();
  change(world);
  return world;
}

const ok = (body) => ({ status: 200, body });

function graphqlBody(world, page) {
  const contexts = {
    pageInfo: { hasNextPage: page < world.pages.length - 1, endCursor: `page-${page + 1}` },
    nodes: world.pages[page],
  };
  const last = { commit: { oid: world.pull.headRefOid, statusCheckRollup: { contexts } } };
  return structuredClone({ data: { repository: { pullRequest: { ...world.pull, commits: { nodes: [last] } } } } });
}

// One world for each read. The last one stays for any further read.
// `edit` changes a GraphQL answer, and `answers` replaces a whole answer.
function fakeGitHub(...worlds) {
  const calls = [];
  const events = [];
  let read = -1;
  const gh = (method, path, body) => {
    calls.push({ method, path, body });
    if (method === 'POST' && path === 'graphql' && body.variables.after === null) read += 1;
    const world = worlds[Math.min(Math.max(read, 0), worlds.length - 1)];
    const commits = new RegExp(`^repos/${repo}/pulls/12/commits\\?per_page=100&page=(\\d+)$`).exec(path);
    if (method === 'POST' && path === 'graphql') {
      events.push('graphql');
      const page = body.variables.after === null ? 0 : Number(body.variables.after.slice('page-'.length));
      const answer = graphqlBody(world, page);
      world.edit?.(answer, page);
      return world.answers?.graphql ?? ok(answer);
    }
    if (method === 'GET' && path === `repos/${repo}/compare/main...${world.pull.headRefOid}`) {
      events.push('compare');
      return world.answers?.compare ?? ok({ behind_by: world.behindBy, ahead_by: 1 });
    }
    if (method === 'GET' && commits) {
      events.push('commits');
      const page = Number(commits[1]);
      return world.answers?.commits ?? ok(world.commits.slice((page - 1) * 100, page * 100));
    }
    throw new Error(`the fake has no answer for ${method} ${path}`);
  };
  return { gh, calls, events };
}

async function tool(args, options = {}) {
  const { worlds = [sample()], github = fakeGitHub(...worlds), origin = () => address } = options;
  const { typed = '12', isTerminal = true, merged = { status: 0 }, at = () => now } = options;
  const out = [];
  const err = [];
  const asked = [];
  const merges = [];
  const code = await run(args, {
    gh: github.gh,
    origin,
    ask: async (question) => {
      asked.push(question);
      github.events.push('ask');
      if (typed instanceof Error) throw typed;
      return typed;
    },
    merge: (what) => {
      merges.push(what);
      github.events.push('merge');
      if (merged instanceof Error) throw merged;
      return merged;
    },
    isTerminal,
    now: at,
    log: (line) => out.push(line),
    error: (line) => err.push(line),
  });
  const lines = [...out, ...err];
  return { code, out: out.join('\n'), err: err.join('\n'), lines, asked, merges, calls: github.calls, events: github.events };
}

// No merge function was called, and every call to GitHub only reads.
function assertNoMerge(result) {
  assert.deepEqual(result.merges, []);
  for (const { method, path, body } of result.calls) {
    if (path === 'graphql') assert.match(body.query, /^query\b/);
    else assert.equal(method, 'GET', path);
  }
}

test('a try to start the real gh ends the test process', () => {
  // A path with no program behind it, so nothing can start even without the guard.
  const attempt = "require('node:child_process').spawnSync('./no-such-folder/gh.exe'); process.exit(0)";
  const result = spawnSync(process.execPath, ['--import', guard, '-e', attempt], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 97, result.stderr);
});

test('a good pull request is read into what the merge rules take, with nothing to refuse', () => {
  const world = sample();
  const input = readPull(fakeGitHub(world).gh, repo, 12);

  assert.equal(input.pull.headRefOid, head);
  assert.equal(input.pull.title, 'Example change');
  assert.deepEqual(input.pull.author, { __typename: 'User', login: 'example-author' });
  assert.deepEqual(input.contexts, world.pages[0]);
  assert.equal(input.behindBy, 0);
  assert.deepEqual(input.commits, world.commits);
  assert.deepEqual(refusals({ ...input, now }), []);
  assert.deepEqual(refusals(input), refusals({ ...input, now: Date.now() }));
});

test('the reading is one query for the pull request and a comparison of its full commit id with main', () => {
  const github = fakeGitHub(sample());
  readPull(github.gh, repo, 12);

  const [query, compare] = github.calls;
  assert.equal(query.method, 'POST');
  assert.equal(query.path, 'graphql');
  assert.deepEqual(query.body.variables, { owner: 'example-owner', name: 'example-repo', number: 12, after: null });
  for (const field of ['headRefOid', 'mergeStateStatus', 'isCrossRepository', '__typename', 'on StatusContext', 'resourcePath']) {
    assert.ok(query.body.query.includes(field), field);
  }
  assert.deepEqual([compare.method, compare.path], ['GET', `repos/${repo}/compare/main...${head}`]);
});

test("GitHub's own code scanning check is handed on with its app, name, result and id", () => {
  const input = readPull(fakeGitHub(sample()).gh, repo, 12);
  const scan = input.contexts.find((context) => context.name === 'CodeQL');

  assert.deepEqual(
    [scan.checkSuite.app.databaseId, scan.name, scan.conclusion, scan.databaseId, scan.checkSuite.workflowRun],
    [4242, 'CodeQL', 'SUCCESS', 300, null],
  );
});

test('a red check without a workflow run is refused with 1 (D-148)', async () => {
  const world = changed((w) => (w.pages[0][2] = scanCheck({ conclusion: 'FAILURE' })));
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /The check "CodeQL" ended with "FAILURE"/);
  assertNoMerge(result);
});

test('both pages of checks are read, and a failed check on page two alone is refused', async () => {
  const world = changed((w) => w.pages.push([actionsCheck(400, 'late job', 'ci-extra.yml', { conclusion: 'FAILURE' })]));
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /The check "late job" ended with "FAILURE"/);
  const afters = result.calls.filter((call) => call.path === 'graphql').map((call) => call.body.variables.after);
  assert.deepEqual(afters.slice(0, 2), [null, 'page-1']);
  assertNoMerge(result);
});

test('every page of the commits is read', () => {
  const world = changed((w) => (w.commits = Array.from({ length: 101 }, () => w.commits[0])));
  const github = fakeGitHub(world);

  assert.equal(readPull(github.gh, repo, 12).commits.length, 101);
  assert.ok(github.calls.some((call) => call.path.endsWith('page=2')));
});

test('a branch that the comparison shows behind main is refused', async () => {
  const result = await tool(['12'], { worlds: [changed((w) => (w.behindBy = 1))] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /not up to date with main \(behind_by: 1\)/);
  assertNoMerge(result);
});

test('a commit with no checks at all is refused', async () => {
  const world = changed((w) => {
    w.edit = (answer) => (answer.data.repository.pullRequest.commits.nodes[0].commit.statusCheckRollup = null);
  });
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /The required check "gate result" is missing/);
  assertNoMerge(result);
});

const readOf = (answer) => answer.data.repository.pullRequest;
const contextsOf = (answer) => readOf(answer).commits.nodes[0].commit.statusCheckRollup.contexts;
const withEdit = (edit) => changed((w) => (w.edit = edit));
const withAnswer = (name, answer) => changed((w) => (w.answers = { [name]: answer }));

// Each entry is an answer that is not fully understood.
const unclear = [
  ['errors beside the data, with status 200', withEdit((a) => (a.errors = [{ message: 'example problem' }]))],
  ['a status other than 200', withAnswer('graphql', { status: 502, body: { message: 'example problem' } })],
  ['gh not signed in, as HTTP 401', withAnswer('graphql', { status: 401, body: { message: 'Bad credentials' } })],
  ['an answer with no body', withAnswer('graphql', { status: 200, body: undefined })],
  ['no repository', withEdit((a) => (a.data.repository = null))],
  ['no pull request', withEdit((a) => (a.data.repository.pullRequest = null))],
  ['another pull request number', withEdit((a) => (readOf(a).number = 13))],
  ['no title', withEdit((a) => delete readOf(a).title)],
  ['no body', withEdit((a) => (readOf(a).body = null))],
  ['no draft mark', withEdit((a) => delete readOf(a).isDraft)],
  ['no merge state', withEdit((a) => delete readOf(a).mergeStateStatus)],
  ['no word on a fork', withEdit((a) => delete readOf(a).isCrossRepository)],
  ['no author field', withEdit((a) => delete readOf(a).author)],
  ['an author with no type', withEdit((a) => delete readOf(a).author.__typename)],
  ['a bot author with no id', withEdit((a) => (readOf(a).author = { __typename: 'Bot', login: 'example-bot' }))],
  ['a commit id that is not 40 hex characters', changed((w) => (w.pull.headRefOid = 'abc1234'))],
  ['a commit id in another form', changed((w) => (w.pull.headRefOid = 'A'.repeat(40)))],
  ['no last commit', withEdit((a) => (readOf(a).commits.nodes = []))],
  ['checks of another commit', withEdit((a) => (readOf(a).commits.nodes[0].commit.oid = other))],
  ['no list of checks field', withEdit((a) => delete readOf(a).commits.nodes[0].commit.statusCheckRollup)],
  ['no page information', withEdit((a) => delete contextsOf(a).pageInfo)],
  ['a page that says more with no cursor', withEdit((a) => (contextsOf(a).pageInfo = { hasNextPage: true, endCursor: null }))],
  ['a page that gives the same cursor again', withEdit((a) => (contextsOf(a).pageInfo = { hasNextPage: true, endCursor: 'page-0' }))],
  ['a check of an unknown type', withEdit((a) => contextsOf(a).nodes.push({ __typename: 'Deployment' }))],
  ['a check with no type', withEdit((a) => delete contextsOf(a).nodes[0].__typename)],
  ['a check with no status', withEdit((a) => delete contextsOf(a).nodes[0].status)],
  ['a check with no result field', withEdit((a) => delete contextsOf(a).nodes[0].conclusion)],
  ['a check with no finish time field', withEdit((a) => delete contextsOf(a).nodes[0].completedAt)],
  ['a check with no id', withEdit((a) => delete contextsOf(a).nodes[0].databaseId)],
  ['a check with no suite', withEdit((a) => delete contextsOf(a).nodes[0].checkSuite)],
  ['a check with no app field', withEdit((a) => delete contextsOf(a).nodes[2].checkSuite.app)],
  ['a check with no workflow run field', withEdit((a) => delete contextsOf(a).nodes[2].checkSuite.workflowRun)],
  ['a workflow run with no file', withEdit((a) => delete contextsOf(a).nodes[0].checkSuite.workflowRun.workflow)],
  ['an old-style status with no state', withEdit((a) => contextsOf(a).nodes.push({ __typename: 'StatusContext', context: 'x' }))],
  [
    'another commit between two pages',
    changed((w) => {
      w.pages.push([]);
      w.edit = (answer, page) => {
        if (page === 1) readOf(answer).headRefOid = readOf(answer).commits.nodes[0].commit.oid = other;
      };
    }),
  ],
  ['a comparison that is not found', withAnswer('compare', { status: 404, body: { message: 'Not Found' } })],
  ['a comparison with no behind_by', withAnswer('compare', ok({ ahead_by: 1 }))],
  ['a list of commits that is no list', withAnswer('commits', ok({ message: 'example' }))],
  ['a commit with no message', changed((w) => delete w.commits[0].commit.message)],
  ['a commit with no author field', changed((w) => delete w.commits[0].author)],
];

for (const [name, world] of unclear) {
  test(`15: ${name} ends with 2`, async () => {
    const result = await tool(['12'], { worlds: [world] });

    assert.equal(result.code, 2, `${result.out}\n${result.err}`);
    assert.match(result.err, /could not run/);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  });
}

// The real client, with a stand-in for the gh program itself.
const throughClient = (answer) => {
  const events = [];
  return { gh: ghClient(() => answer), calls: [], events };
};

const realClientCases = [
  ['gh not signed in', { status: 4, stdout: '', stderr: 'To get started with GitHub CLI, please run: gh auth login' }],
  ['gh not installed', { error: new Error('spawn ENOENT'), status: null, stdout: null }],
  [
    'errors in a GraphQL answer with status 200',
    { status: 1, stdout: 'HTTP/2.0 200 OK\r\n\r\n{"data":null,"errors":[{"message":"example problem"}]}' },
  ],
];

for (const [name, answer] of realClientCases) {
  test(`15: ${name} ends with 2 through the real gh client`, async () => {
    const result = await tool(['12'], { github: throughClient(answer) });

    assert.equal(result.code, 2, result.err);
    assert.match(result.err, /could not run/);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(result.merges, []);
  });
}

const badArguments = [
  [],
  [''],
  ['0'],
  ['012'],
  ['12abc'],
  ['-1'],
  ['1.5'],
  ['12 '],
  ['9007199254740993'],
  ['12', '13'],
  ['--squash'],
  ['12', '--admin'],
  ['--yes', '12'],
];

for (const args of badArguments) {
  test(`the arguments ${JSON.stringify(args)} end with 2 before any call`, async () => {
    const result = await tool(args);

    assert.equal(result.code, 2, result.err);
    assert.deepEqual(result.calls, []);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  });
}

test('the command ends with 2 on a bad number, so it does not pass by doing nothing', () => {
  const result = spawnSync(process.execPath, ['--import', guard, script, '0'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /could not run/);
});
