import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ghClient } from '../repo-settings/repo-settings.mjs';
import * as mergeScript from './merge-pull-request.mjs';
import { ghMerge, readPull, run } from './merge-pull-request.mjs';
import { definitionOfDone, dependabotLines, refusals } from './merge-rules.mjs';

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
      // No test may open a window.
      if (/(^|[\\\\/"])(powershell|pwsh)(\\.exe)?("|\\s|$)/i.test(String(command))) {
        process.stderr.write('A TEST TRIED TO START POWERSHELL\\n');
        process.exit(96);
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
  checkSuite: { app: { databaseId: 4242 }, workflowRun: null },
  ...more,
});

const person = { id: 1001, login: 'example-author', type: 'User' };
const dependabotAccount = { id: 49699333, login: 'dependabot[bot]', type: 'Bot' };
// GitHub itself, as the committer of what it makes.
const gitHubItself = { id: 19864447, login: 'web-flow', type: 'User' };

// A commit as GitHub lists it: of a person, with no signature.
function commitOf(sha, message, account = person, committer = person, verified = false) {
  return { sha, commit: { message, verification: { verified } }, author: account, committer };
}
const ownCommit = (sha, message) => commitOf(sha, message, dependabotAccount, gitHubItself, true);

const ruleFiles = [
  'tools/ask-window/ask-window.mjs',
  'tools/ask-window/ask-window.ps1',
  'tools/gates/comments.mjs',
  'tools/merge/merge-pull-request.mjs',
  'tools/merge/merge-rules.mjs',
  'tools/repo-settings/repo-settings.mjs',
];
// Made-up content of the rule files. A mark makes another version of each.
const ruleTexts = (mark = '') => Object.fromEntries(ruleFiles.map((path) => [path, `// ${path}${mark}\n`.repeat(4)]));
const localFiles = (texts = ruleTexts()) => (path) => Buffer.from(texts[path]);

// An entry of GitHub's list of open pull requests.
const openPull = (number, sha, more) => ({ number, title: `Made-up title ${number}`, head: { sha, ref: `made-up-branch-${number}` }, ...more });

// What GitHub would say about a good pull request. All values are made up.
function sample() {
  return {
    otherPulls: [openPull(7, 'd'.repeat(40))],
    toolsOnMain: ['gates', 'merge', 'repo-settings'],
    mainFiles: ruleTexts(),
    headFiles: ruleTexts(),
    pull: {
      number: 12,
      title: 'Example change',
      body: definitionOfDone.map((item) => `- [x] ${item}`).join('\n'),
      isDraft: false,
      state: 'OPEN',
      baseRefName: 'main',
      headRefOid: head,
      headRefName: 'example-branch',
      isCrossRepository: false,
      author: { __typename: 'User', login: 'example-author' },
    },
    pages: [
      [
        actionsCheck(100, 'gate result', 'ci.yml'),
        actionsCheck(200, 'hygiene', 'hygiene.yml'),
        scanCheck(),
        actionsCheck(250, 'codeql result', 'codeql.yml'),
      ],
    ],
    behindBy: 0,
    commits: [commitOf(head, 'Example commit')],
  };
}

function changed(change) {
  const world = sample();
  change(world);
  return world;
}

const ok = (body) => ({ status: 200, body });
// GitHub breaks the encoded content into lines.
const fileAnswer = (text) =>
  ok({ type: 'file', encoding: 'base64', content: Buffer.from(text).toString('base64').replace(/.{60}/g, '$&\n') });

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
    const file = new RegExp(`^repos/${repo}/contents/(tools/[\\w./-]+)\\?ref=(\\w+)$`).exec(path);
    const open = new RegExp(`^repos/${repo}/pulls\\?state=open&per_page=100&page=(\\d+)$`).exec(path);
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
    if (method === 'GET' && path === `repos/${repo}/contents/tools?ref=main`) {
      events.push('folder');
      return world.answers?.folder ?? ok(world.toolsOnMain.map((name) => ({ name, type: 'dir' })));
    }
    if (method === 'GET' && file && [world.pull.headRefOid, 'main'].includes(file[2])) {
      events.push('file');
      const files = file[2] === 'main' ? world.mainFiles : world.headFiles;
      if (world.answers?.file) return world.answers.file;
      return Object.hasOwn(files, file[1]) ? fileAnswer(files[file[1]]) : { status: 404, body: { message: 'Not Found' } };
    }
    if (method === 'GET' && open) {
      events.push('open');
      // Like GitHub, the list holds this pull request only while it is open.
      const self = world.pull.state === 'OPEN' ? [openPull(world.pull.number, world.pull.headRefOid)] : [];
      const page = Number(open[1]);
      return world.answers?.open ?? ok([...self, ...world.otherPulls].slice((page - 1) * 100, page * 100));
    }
    throw new Error(`the fake has no answer for ${method} ${path}`);
  };
  return { gh, calls, events };
}

async function tool(args, options = {}) {
  const { worlds = [sample()], github = fakeGitHub(...worlds), origin = () => address } = options;
  const { typed = '12', isTerminal = true, merged = { status: 0 }, at = () => now, local = ruleTexts() } = options;
  // With `click` there is a window, as on Windows, and it gives this answer.
  const { click } = options;
  const windows = [];
  let shownAtWindow = [];
  const window = (what) => {
    windows.push({ ...what, lines: [...what.lines] });
    shownAtWindow = [...out];
    github.events.push('window');
    if (click instanceof Error) throw click;
    return click;
  };
  const out = [];
  const err = [];
  const asked = [];
  const merges = [];
  let shownAtAsk = [];
  const code = await run(args, {
    gh: github.gh,
    origin,
    ask: async (question) => {
      asked.push(question);
      shownAtAsk = [...out];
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
    window: Object.hasOwn(options, 'click') ? window : undefined,
    now: at,
    localFile: localFiles(local),
    log: (line) => out.push(line),
    error: (line) => err.push(line),
  });
  const lines = [...out, ...err];
  const { calls, events } = github;
  const text = { out: out.join('\n'), err: err.join('\n') };
  return { code, ...text, lines, asked, shownAtAsk, windows, shownAtWindow, merges, calls, events };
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

test('a try to start PowerShell ends the test process, so no test opens a window', () => {
  const attempt = "require('node:child_process').spawnSync('./no-such-folder/powershell.exe'); process.exit(0)";
  const result = spawnSync(process.execPath, ['--import', guard, '-e', attempt], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 96, result.stderr);
});

test('a good pull request is read into what the merge rules take, with nothing to refuse', () => {
  const world = sample();
  const input = readPull(fakeGitHub(world).gh, repo, 12, localFiles());

  assert.equal(input.pull.headRefOid, head);
  assert.equal(input.pull.title, 'Example change');
  assert.deepEqual(input.pull.author, { __typename: 'User', login: 'example-author' });
  assert.deepEqual(input.contexts, world.pages[0]);
  assert.equal(input.behindBy, 0);
  assert.deepEqual(input.commits, world.commits);
  assert.deepEqual(input.rules, { comparedWithMain: true, different: [] });
  assert.deepEqual(input.sameCommit, []);
  assert.deepEqual(refusals({ ...input, now }), []);
  assert.deepEqual(refusals(input), refusals({ ...input, now: Date.now() }));
});

test('the reading is one query for the pull request and a comparison of its full commit id with main', () => {
  const github = fakeGitHub(sample());
  readPull(github.gh, repo, 12, localFiles());

  const [query, compare] = github.calls;
  assert.equal(query.method, 'POST');
  assert.equal(query.path, 'graphql');
  assert.deepEqual(query.body.variables, { owner: 'example-owner', name: 'example-repo', number: 12, after: null });
  for (const field of ['headRefOid', 'isCrossRepository', '__typename', 'on StatusContext', 'resourcePath']) {
    assert.ok(query.body.query.includes(field), field);
  }
  for (const unused of ['mergeStateStatus', 'isRequired']) assert.ok(!query.body.query.includes(unused), unused);
  assert.deepEqual([compare.method, compare.path], ['GET', `repos/${repo}/compare/main...${head}`]);
});

test("GitHub's own code scanning check is handed on with its app, name, result and id", () => {
  const input = readPull(fakeGitHub(sample()).gh, repo, 12, localFiles());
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

  assert.equal(readPull(github.gh, repo, 12, localFiles()).commits.length, 101);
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
      w.pages.push([actionsCheck(400, 'late job', 'ci-extra.yml')]);
      w.edit = (answer, page) => {
        if (page === 1) readOf(answer).headRefOid = readOf(answer).commits.nodes[0].commit.oid = other;
      };
    }),
  ],
  [
    'a second page that says there are no checks',
    changed((w) => {
      w.pages.push([]);
      w.edit = (answer, page) => {
        if (page === 1) readOf(answer).commits.nodes[0].commit.statusCheckRollup = null;
      };
    }),
    /not known: no checks on a later page/,
  ],
  [
    'a second page with an empty list of checks',
    changed((w) => w.pages.push([])),
    /not known: no checks on a later page/,
  ],
  ['a comparison that is not found', withAnswer('compare', { status: 404, body: { message: 'Not Found' } })],
  ['a comparison with no behind_by', withAnswer('compare', ok({ ahead_by: 1 }))],
  ['a list of commits that is no list', withAnswer('commits', ok({ message: 'example' }))],
  ['a commit with no message', changed((w) => delete w.commits[0].commit.message)],
  ['a commit with no author field', changed((w) => delete w.commits[0].author)],
  ['a commit with no committer field', changed((w) => delete w.commits[0].committer)],
  ['a committer with no id', changed((w) => (w.commits[0].committer = { login: 'example' }))],
  ['a commit with no word on its signature', changed((w) => delete w.commits[0].commit.verification)],
  ['a signature mark that is no yes or no', changed((w) => (w.commits[0].commit.verification = { verified: 'true' }))],
  ['a folder tools that is not found', withAnswer('folder', { status: 404, body: { message: 'Not Found' } })],
  ['a server error for the folder tools', withAnswer('folder', { status: 502, body: { message: 'example problem' } })],
  ['a folder tools that is no list', withAnswer('folder', ok({ type: 'file', name: 'tools' }))],
  ['an entry of the folder tools with no name', withAnswer('folder', ok([{ type: 'dir' }]))],
  ['a server error for a rule file', withAnswer('file', { status: 500, body: { message: 'example problem' } })],
  ['a rule file in another encoding', withAnswer('file', ok({ type: 'file', encoding: 'none', content: '' }))],
  ['a rule file with no content', withAnswer('file', ok({ type: 'file', encoding: 'base64' }))],
  ['a rule file that is a list', withAnswer('file', ok([]))],
  ['a server error for the open pull requests', withAnswer('open', { status: 502, body: { message: 'example problem' } })],
  ['open pull requests that are no list', withAnswer('open', ok({ message: 'example' }))],
  ['a list of open pull requests without this one', withAnswer('open', ok([openPull(7, head)]))],
  ['an open pull request with no number', changed((w) => delete w.otherPulls[0].number)],
  ['an open pull request with no head', changed((w) => delete w.otherPulls[0].head)],
  ['an open pull request with no head commit', changed((w) => (w.otherPulls[0].head = { ref: 'example' }))],
];

for (const [name, world, why = /could not run/] of unclear) {
  test(`15: ${name} ends with 2`, async () => {
    const result = await tool(['12'], { worlds: [world] });

    assert.equal(result.code, 2, `${result.out}\n${result.err}`);
    assert.match(result.err, /could not run/);
    assert.match(result.err, why);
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

test('a good pull request is shown, asked about and merged once', async () => {
  const result = await tool(['12']);

  assert.equal(result.code, 0, result.err);
  assert.match(result.out, /^Pull request #12$/m);
  assert.match(result.out, /^Title: "Example change"$/m);
  assert.ok(result.out.includes(`Commit: ${head}`));
  assert.match(result.out, /^ {2}"gate result": "SUCCESS", finished "2030-01-10T11:05:00Z"$/m);
  assert.match(result.out, /^ {2}"hygiene": "SUCCESS", finished "2030-01-10T11:05:00Z"$/m);
  assert.match(result.out, /^ {2}"CodeQL": "SUCCESS", finished "2030-01-10T11:11:00Z"$/m);
  assert.doesNotMatch(result.out, /Example commit/);
  assert.deepEqual(result.asked, ['Type the pull request number to merge: ']);
  assert.deepEqual(result.merges, [{ repo, number: 12, commit: head, subject: 'Example change (#12)' }]);
  assert.match(result.out, /Merged pull request #12/);
  assert.equal(result.err, '');
});

const reading = ['graphql', 'compare', 'commits', 'folder', ...ruleFiles.map(() => 'file'), 'open'];

test('all is read, then asked, then read again, and only then merged', async () => {
  const result = await tool(['12']);

  assert.deepEqual(result.events, [...reading, 'ask', ...reading, 'merge']);
});

test('only the newest run of a workflow is shown, and an old-style status is shown with its time', async () => {
  const world = changed((w) => {
    w.pages[0].push(actionsCheck(50, 'gate result', 'ci.yml', { conclusion: 'FAILURE' }));
    w.pages[0].push({ __typename: 'StatusContext', context: 'example status', state: 'SUCCESS', createdAt: '2030-01-10T11:20:00Z' });
  });
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 0, result.err);
  assert.doesNotMatch(result.out, /FAILURE/);
  assert.match(result.out, /^ {2}"example status": "SUCCESS", set "2030-01-10T11:20:00Z"$/m);
});

test('the merge is a squash of exactly the full commit id, from an empty folder with no input', () => {
  const runs = [];
  const merge = ghMerge((command, args, options) => {
    runs.push({ command, args, options, found: readdirSync(options.cwd) });
    return { status: 0 };
  });

  assert.deepEqual(merge({ repo, number: 12, commit: head, subject: 'Example change (#12)' }), { status: 0 });
  const [{ command, args, options, found }] = runs;
  assert.equal(command, 'gh');
  assert.deepEqual(args, [
    ...['pr', 'merge', '12', '--squash', '--match-head-commit', head, '--repo', repo],
    ...['--subject', 'Example change (#12)', '--body', ''],
  ]);
  assert.deepEqual(options.stdio, ['ignore', 'pipe', 'pipe']);
  assert.equal(options.env.GH_HOST, 'github.com');
  assert.ok(options.timeout > 0);
  assert.deepEqual(found, []);
  assert.equal(existsSync(options.cwd), false);
});

const oddTitles = ['Say "hello" to $HOME', '--admin', '-d "x" `y` %PATH% \\'];

test('D-209: the line of the merge is shown before the question', async () => {
  const result = await tool(['12']);

  assert.ok(result.shownAtAsk.includes('Merges as: "Example change (#12)"'), result.shownAtAsk.join('\n'));
});

test('D-209: a title with quotes, a dollar sign or a leading dash is handed on unchanged', async () => {
  for (const title of oddTitles) {
    const result = await tool(['12'], { worlds: [changed((w) => (w.pull.title = title))] });

    assert.equal(result.code, 0, result.err);
    assert.equal(result.merges[0].subject, `${title} (#12)`);
  }
});

// A real program in place of gh, which prints the arguments that reach it.
test('D-209: such a title reaches the program as one argument, and the message stays empty', () => {
  const echo = 'process.stdout.write(JSON.stringify(process.argv.slice(1)))';
  const merge = ghMerge((command, args, options) => spawnSync(process.execPath, ['-e', echo, '--', ...args], options));

  for (const title of oddTitles) {
    const result = merge({ repo, number: 12, commit: head, subject: `${title} (#12)` });

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).slice(-4), ['--subject', `${title} (#12)`, '--body', '']);
  }
});

test('a session that is not at a terminal is shown the pull request, is not asked and ends with 2', async () => {
  for (const isTerminal of [false, null, 'yes']) {
    const result = await tool(['12'], { isTerminal });

    assert.equal(result.code, 2, result.out);
    assert.match(result.out, /^Title: "Example change"$/m);
    assert.match(result.err, /terminal/);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  }
});

test('12: without a terminal a pull request with refusals also ends with 2', async () => {
  const result = await tool(['12'], { worlds: [changed((w) => (w.pull.state = 'MERGED'))], isTerminal: false });

  assert.equal(result.code, 2, result.out);
  assert.match(result.err, /refused: The pull request is "MERGED"/);
  assert.deepEqual(result.asked, []);
  assertNoMerge(result);
});

test('a refusal at the first read ends with 1 before any question', async () => {
  const result = await tool(['12'], { worlds: [changed((w) => (w.pull.isDraft = true))] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /refused: The pull request is a draft/);
  assert.deepEqual(result.asked, []);
  assertNoMerge(result);
});

const wrongAnswers = [
  ['another number', '13'],
  ['an empty answer', ''],
  ['the number with a space', ' 12'],
  ['a yes', 'y'],
  ['a closed input', null],
  ['a question that is aborted', Object.assign(new Error('closed'), { name: 'AbortError' })],
];

for (const [name, typed] of wrongAnswers) {
  test(`13: ${name} ends with 1 and merges nothing`, async () => {
    const result = await tool(['12'], { typed });

    assert.equal(result.code, 1, result.err);
    assert.match(result.err, /not merged/);
    assert.equal(result.asked.length, 1);
    assert.equal(result.events.at(-1), 'ask');
    assertNoMerge(result);
  });
}

test('14: another commit at the second read ends with 1, though its checks are green', async () => {
  const second = changed((w) => (w.pull.headRefOid = other));
  const result = await tool(['12'], { worlds: [sample(), second] });

  assert.equal(result.code, 1, result.err);
  assert.ok(result.err.includes(other), result.err);
  assert.equal(result.asked.length, 1);
  assertNoMerge(result);
});

const newRefusals = [
  ['the pull request became a draft', (w) => (w.pull.isDraft = true), /a draft/],
  ['the pull request was closed', (w) => (w.pull.state = 'CLOSED'), /"CLOSED"/],
  ['the target branch changed', (w) => (w.pull.baseRefName = 'example-branch'), /not into "main"/],
  ['a box was unticked', (w) => (w.pull.body = w.pull.body.replace('[x]', '[ ]')), /A box is not ticked/],
  ['a check turned red', (w) => (w.pages[0][2] = scanCheck({ conclusion: 'FAILURE' })), /"FAILURE"/],
  ['a check started again', (w) => (w.pages[0][1].status = 'IN_PROGRESS'), /has not finished/],
  ['main moved on', (w) => (w.behindBy = 2), /behind_by: 2/],
];

for (const [name, change, message] of newRefusals) {
  test(`14: ${name} while the question was open ends with 1`, async () => {
    const result = await tool(['12'], { worlds: [sample(), changed(change)] });

    assert.equal(result.code, 1, result.err);
    assert.match(result.err, message);
    assert.equal(result.asked.length, 1);
    assertNoMerge(result);
  });
}

test('14: the age of the checks is judged again after the question', async () => {
  const times = [now, now + 8 * 24 * 60 * 60 * 1000];
  const result = await tool(['12'], { at: () => times.shift() });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /more than 7 days ago/);
  assertNoMerge(result);
});

test('15: a second read that is not understood ends with 2', async () => {
  const second = withAnswer('compare', ok({}));
  const result = await tool(['12'], { worlds: [sample(), second] });

  assert.equal(result.code, 2, result.err);
  assert.match(result.err, /could not run, and nothing was merged/);
  assertNoMerge(result);
});

const failedMerges = [
  ['gh refuses the merge', { status: 1, stderr: 'example refusal' }],
  ['gh runs out of time', { status: null, error: new Error('spawnSync gh ETIMEDOUT') }],
  ['gh cannot be started', new Error('spawnSync gh ENOENT')],
  ['gh ends with no status', { status: null }],
];

for (const [name, merged] of failedMerges) {
  test(`when ${name}, the script ends with 2 and says that nothing may have been merged`, async () => {
    const result = await tool(['12'], { merged });

    assert.equal(result.code, 2, result.out);
    assert.match(result.err, /nothing may have been merged/);
    assert.doesNotMatch(result.out, /Merged pull request/);
    assert.equal(result.merges.length, 1);
  });
}

const allSeven = definitionOfDone.map((item) => `- [x] ${item}`).join('\n');

const dependabot = (change) =>
  changed((w) => {
    w.pull.author = { __typename: 'Bot', login: 'dependabot', databaseId: 49699333 };
    w.pull.body = dependabotLines.join('\n');
    w.commits = [
      ownCommit(other, 'Bump example from 1 to 2\n\nRelease notes'),
      commitOf('c'.repeat(40), 'Example change by hand\n\nMore words'),
      commitOf(head, 'Example change by no known account', null),
    ];
    change?.(w);
  });
// With commits of others, only all seven boxes are enough (D-210).
const mixed = (change) =>
  dependabot((w) => {
    w.pull.body = allSeven;
    change?.(w);
  });
const itsOwn = (...commits) => dependabot((w) => (w.commits = commits));

test('for Dependabot each commit by someone else is shown with its title, and three lines are not enough', async () => {
  const result = await tool(['12'], { worlds: [dependabot()] });

  assert.equal(result.code, 1, result.out);
  assert.match(result.out, /^Commits by someone else than Dependabot:$/m);
  assert.ok(result.out.includes(`  ${'c'.repeat(40)} "Example change by hand"`), result.out);
  assert.ok(result.out.includes(`  ${head} "Example change by no known account"`), result.out);
  assert.match(result.out, /^All seven boxes are needed\.$/m);
  assert.doesNotMatch(result.out, /Bump example|Release notes|More words|not sure/);
  assert.match(result.err, /A checklist line is not there and ticked: "Zero warnings"/);
  assert.deepEqual(result.asked, []);
  assertNoMerge(result);
});

test('such a Dependabot pull request merges with all seven boxes ticked', async () => {
  const result = await tool(['12'], { worlds: [mixed()] });

  assert.equal(result.code, 0, result.err);
  assert.match(result.out, /^Commits by someone else than Dependabot:$/m);
  assert.equal(result.merges.length, 1);
});

test('a Dependabot pull request with its own commits only shows no such list, and three lines are enough', async () => {
  const world = itsOwn(ownCommit(other, 'Bump example'), ownCommit(head, 'Bump example again'));
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 0, result.err);
  assert.doesNotMatch(result.out, /someone else|seven boxes/);
});

const unsure = "It is not sure that all commits are Dependabot's own, so all seven boxes are needed.";

test('when the list of commits does not end with the checked one, it says that it is not sure', async () => {
  const result = await tool(['12'], { worlds: [itsOwn(ownCommit(other, 'Bump example'))] });

  assert.equal(result.code, 1, result.out);
  assert.ok(result.out.split('\n').includes(unsure), result.out);
  assert.doesNotMatch(result.out, /someone else/);
  assertNoMerge(result);
});

test('from 250 commits on, which are read on three pages, it is not sure', async () => {
  const many = Array.from({ length: 249 }, () => ownCommit(other, 'Bump example'));
  const result = await tool(['12'], { worlds: [itsOwn(...many, ownCommit(head, 'Bump example'))] });

  assert.equal(result.code, 1, result.out);
  assert.ok(result.out.split('\n').includes(unsure), result.out);
  assert.ok(result.calls.some((call) => call.path.endsWith('commits?per_page=100&page=3')));
  assertNoMerge(result);
});

// A line break, a screen clear, control characters that JSON leaves as they are, and line separators.
const rough = 'First\nSecond\r\u001b[2J\u007f\u0085\u009b31m\u2028\u2029end';
const shown = 'First\\nSecond\\r\\u001b[2J\\u007f\\u0085\\u009b31m\\u2028\\u2029end';
// The message is encoded, so a failure cannot break the report of the test runner.
const assertOneLineEach = (result) => {
  for (const line of result.lines) {
    const raw = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2028\u2029]/u;
    assert.ok(!raw.test(line), `a raw hidden character in: ${encodeURIComponent(line)}`);
  }
};

test('a title, a commit title and a check name with control characters each stay on one line', async () => {
  const world = mixed((w) => {
    w.pull.title = rough;
    w.commits[1].commit.message = rough.replaceAll('\n', ' ').replaceAll('\r', ' ');
    w.pages[0][2] = scanCheck({ name: rough });
  });
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 0, result.err);
  assert.ok(result.out.includes(`Title: "${shown}"`), result.out);
  assert.ok(result.out.includes(`Merges as: "${shown} (#12)"`), result.out);
  assert.ok(result.out.includes(`  "${shown}": "SUCCESS"`), result.out);
  assertOneLineEach(result);
});

test('text from GitHub stays on one line in a refusal and in an error too', async () => {
  const refused = await tool(['12'], { worlds: [changed((w) => (w.pages[0][2] = scanCheck({ name: rough, conclusion: 'FAILURE' })))] });
  const unread = await tool(['12'], { worlds: [withEdit((a) => (a.errors = [{ message: rough }]))] });
  const failed = await tool(['12'], { merged: { status: 1, stderr: rough } });

  assert.deepEqual([refused.code, unread.code, failed.code], [1, 2, 2]);
  for (const result of [refused, unread, failed]) {
    assertOneLineEach(result);
    assert.match(result.err, /\\u009b/);
  }
});

// Direction marks and characters that a screen may leave invisible. The last one has two halves.
const unseen =
  '\u00ad\u034f\u061c\u200b\u200c\u200d\u200e\u200f\u202a\u202b\u202c\u202d\u202e' +
  '\u2060\u2066\u2067\u2068\u2069\u3164\ufe0f\ufeff\u{e0041}';
const unseenShown =
  '\\u00ad\\u034f\\u061c\\u200b\\u200c\\u200d\\u200e\\u200f\\u202a\\u202b\\u202c\\u202d\\u202e' +
  '\\u2060\\u2066\\u2067\\u2068\\u2069\\u3164\\ufe0f\\ufeff\\udb40\\udc41';
const titled = (title) => changed((w) => (w.pull.title = title));

test('a title, a commit title and a check name show hidden characters as escapes', async () => {
  const world = mixed((w) => {
    w.pull.title = `title ${unseen} end`;
    w.commits[1].commit.message = `commit ${unseen} end`;
    w.pages[0][2] = scanCheck({ name: `check ${unseen} end` });
  });
  const result = await tool(['12'], { worlds: [world] });

  assert.equal(result.code, 0, result.err);
  assertOneLineEach(result);
  assert.ok(result.out.includes(`Title: "title ${unseenShown} end"`), result.out);
  assert.ok(result.out.includes(`Merges as: "title ${unseenShown} end (#12)"`), result.out);
  assert.ok(result.out.includes(`  ${'c'.repeat(40)} "commit ${unseenShown} end"`), result.out);
  assert.ok(result.out.includes(`  "check ${unseenShown} end": "SUCCESS"`), result.out);
});

test('a refusal and an error of gh show hidden characters as escapes too', async () => {
  const check = scanCheck({ name: unseen, conclusion: 'FAILURE' });
  const refused = await tool(['12'], { worlds: [changed((w) => (w.pages[0][2] = check))] });
  const unread = await tool(['12'], { worlds: [withEdit((a) => (a.errors = [{ message: unseen }]))] });
  const failed = await tool(['12'], { merged: { status: 1, stderr: unseen } });

  assert.deepEqual([refused.code, unread.code, failed.code], [1, 2, 2]);
  for (const result of [refused, unread, failed]) {
    assertOneLineEach(result);
    assert.ok(result.err.includes(unseenShown), result.err);
  }
});

test('a typed escape in a title does not look like the real character', async () => {
  const typed = await tool(['12'], { worlds: [titled('a \\u202e b')] });
  const real = await tool(['12'], { worlds: [titled('a \u202e b')] });

  assert.ok(typed.out.includes('Title: "a \\\\u202e b"'), typed.out);
  assert.ok(real.out.includes('Title: "a \\u202e b"'), real.out);
  assertOneLineEach(real);
});

test('a title with accents is shown as it is', async () => {
  const result = await tool(['12'], { worlds: [titled('Ni\u00f1o')] });

  assert.equal(result.code, 0, result.err);
  assert.ok(result.out.includes('Title: "Ni\u00f1o"'), result.out);
});

const newTitles = [
  ['another title', 'Another \u202etitle', 'Another \\u202etitle'],
  ['a title with one invisible character more', 'Example\u200b change', 'Example\\u200b change'],
];

for (const [name, title, shownTitle] of newTitles) {
  test(`14: ${name} at the second read ends with 1`, async () => {
    const result = await tool(['12'], { worlds: [sample(), titled(title)] });

    assert.equal(result.code, 1, result.err);
    assert.equal(result.err, `not merged: the pull request has another title now: "${shownTitle}"`);
    assert.equal(result.asked.length, 1);
    assertNoMerge(result);
  });
}

const contentsCalls = (result) => result.calls.filter((call) => call.path.includes('/contents/'));
const refusedRule = (path) => new RegExp(`^refused: The rule file "${path}" differs from`, 'm');
const noScriptOnMain = 'main has no merge script yet, so the rule files were compared with those at the commit of this pull request.';

test('D-211: with the rule files of main nothing is refused, and each is read from main with GET', async () => {
  const result = await tool(['12']);

  assert.equal(result.code, 0, result.err);
  assert.doesNotMatch(result.out, /no merge script/);
  const read = [`repos/${repo}/contents/tools?ref=main`, ...ruleFiles.map((path) => `repos/${repo}/contents/${path}?ref=main`)];
  assert.deepEqual(contentsCalls(result).map((call) => [call.method, call.path]), [...read, ...read].map((path) => ['GET', path]));
});

test('D-211: a rule file that differs from main, or is not there, is refused by name with 1', async () => {
  for (const path of ruleFiles) {
    const differs = changed((w) => (w.mainFiles[path] += '// newer\n'));
    const gone = changed((w) => delete w.mainFiles[path]);

    for (const world of [differs, gone]) {
      const result = await tool(['12'], { worlds: [world] });

      assert.equal(result.code, 1, result.err);
      assert.match(result.err, refusedRule(path));
      assert.match(result.err, /Switch to main, get its newest state, and run this script again/);
      assert.equal(result.err.split('\n').length, 1, result.err);
      assert.deepEqual(result.asked, []);
      assertNoMerge(result);
    }
  }
});

test('D-211: the files are compared byte for byte, so other line ends on disk are refused', async () => {
  const path = 'tools/merge/merge-rules.mjs';
  const local = { ...ruleTexts(), [path]: ruleTexts()[path].replaceAll('\n', '\r\n') };
  const result = await tool(['12'], { local });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, refusedRule(path));
  assertNoMerge(result);
});

// The state of main before the merge of Phase 2.
const noMergeFolder = (change) =>
  changed((w) => {
    w.toolsOnMain = ['gates', 'repo-settings'];
    w.mainFiles = ruleTexts(' of main');
    change?.(w);
  });

test('D-211: with no merge script on main, the files of the commit count, and it says so', async () => {
  const result = await tool(['12'], { worlds: [noMergeFolder()] });

  assert.equal(result.code, 0, result.err);
  assert.ok(result.out.split('\n').includes(noScriptOnMain), result.out);
  const files = contentsCalls(result).slice(1, 1 + ruleFiles.length).map((call) => call.path);
  assert.deepEqual(files, ruleFiles.map((path) => `repos/${repo}/contents/${path}?ref=${head}`));
});

test('D-211: with no merge script on main, other or missing files of the commit are refused with 1', async () => {
  const worlds = [
    noMergeFolder((w) => (w.headFiles = ruleTexts(' of the commit'))),
    noMergeFolder((w) => (w.headFiles = {})),
  ];

  for (const world of worlds) {
    const result = await tool(['12'], { worlds: [world] });

    assert.equal(result.code, 1, result.err);
    for (const path of ruleFiles) assert.match(result.err, refusedRule(path));
    assert.match(result.err, /main has no merge script yet. Check out that commit/);
    assertNoMerge(result);
  }
});

test('D-211: a difference that appears while the question is open is refused', async () => {
  const second = changed((w) => (w.mainFiles['tools/gates/comments.mjs'] += '// newer\n'));
  const result = await tool(['12'], { worlds: [sample(), second] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, refusedRule('tools/gates/comments.mjs'));
  assert.equal(result.asked.length, 1);
  assertNoMerge(result);
});

// Each file of this repo that a start of the script loads, by its static import lines.
function loadedFiles(start) {
  const top = new URL('../../', import.meta.url);
  const found = new Set([start]);
  for (const path of found) {
    const at = new URL(path, top);
    const source = readFileSync(at, 'utf8');
    for (const [, from] of source.matchAll(/^(?:import|export)\s+(?:[\w*{},\s]+?\s+from\s+)?'(\.[^']*)';/gm)) {
      found.add(new URL(from, at).href.slice(top.href.length));
    }
  }
  return [...found].sort();
}

test('D-211: the compared rule files are all that the script loads from this repo', () => {
  // The window script is run, not imported, so no import line names it.
  const windowScript = 'tools/ask-window/ask-window.ps1';
  const starter = readFileSync(new URL('../ask-window/ask-window.mjs', import.meta.url), 'utf8');

  assert.ok(starter.includes("new URL('./ask-window.ps1', import.meta.url)"));
  assert.deepEqual([...loadedFiles('tools/merge/merge-pull-request.mjs'), windowScript].sort(), ruleFiles);
  assert.deepEqual([...(mergeScript.ruleFiles ?? [])].sort(), ruleFiles);
});

test('D-235: the compare code is that of repo-settings, not a copy of it', () => {
  const source = readFileSync(new URL('./merge-pull-request.mjs', import.meta.url), 'utf8');

  assert.match(source, /^import \{[^}]*\bownFile\b[^}]*\bsameFile\b[^}]*\} from '\.\.\/repo-settings\/repo-settings\.mjs';$/m);
  assert.doesNotMatch(source, /function sameFile|const ownFile|'base64'/);
});

test('D-211: the script reads its own rule files from the top folder of its repo', () => {
  assert.equal(typeof mergeScript.ownFile, 'function');
  for (const path of ruleFiles) {
    assert.deepEqual(mergeScript.ownFile(path), readFileSync(new URL(`../../${path}`, import.meta.url)), path);
  }
});

const openCalls = (result) => result.calls.filter((call) => call.path.includes('/pulls?'));
const openPath = (page) => `repos/${repo}/pulls?state=open&per_page=100&page=${page}`;
const sharing = (...pulls) => changed((w) => w.otherPulls.push(...pulls));

test('D-214: the open pull requests are read with GET at both readings, and this one does not count', async () => {
  const result = await tool(['12'], { worlds: [changed((w) => (w.otherPulls = []))] });

  assert.equal(result.code, 0, result.err);
  assert.deepEqual(openCalls(result).map((call) => [call.method, call.path]), [
    ['GET', openPath(1)],
    ['GET', openPath(1)],
  ]);
});

test('D-214: another open pull request with the same last commit is refused, and only its number is shown', async () => {
  const others = [
    openPull(13, head),
    openPull(13, head, { draft: true }),
    openPull(13, head, { base: { ref: 'example-branch' } }),
  ];

  for (const one of others) {
    const result = await tool(['12'], { worlds: [sharing(one)] });

    assert.equal(result.code, 1, result.err);
    assert.equal(
      result.err,
      'refused: Another open pull request has the same last commit: #13. ' +
        'Add a commit to this one, and run this script again',
    );
    assert.doesNotMatch(result.out, /made-up/i);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  }
});

test('D-214: several such pull requests are all named', async () => {
  const result = await tool(['12'], { worlds: [sharing(openPull(104, head), openPull(13, head))] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /#13, #104\. Add a commit/);
  assertNoMerge(result);
});

test('D-214: every page is read, and one on the second page is found', async () => {
  const many = Array.from({ length: 100 }, (_, index) => openPull(1000 + index, other));
  const result = await tool(['12'], { worlds: [changed((w) => (w.otherPulls = [...many, openPull(13, head)]))] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /#13\./);
  assert.deepEqual(openCalls(result).map((call) => call.path), [openPath(1), openPath(2)]);
  assertNoMerge(result);
});

test('D-214: one that appears while the question is open is refused', async () => {
  const result = await tool(['12'], { worlds: [sample(), sharing(openPull(13, head))] });

  assert.equal(result.code, 1, result.err);
  assert.match(result.err, /same last commit: #13/);
  assert.equal(result.asked.length, 1);
  assertNoMerge(result);
});

test('D-214: a pull request that is not open is refused for that, as the list cannot hold it', async () => {
  const result = await tool(['12'], { worlds: [changed((w) => (w.pull.state = 'CLOSED'))] });

  assert.equal(result.code, 1, result.err);
  assert.equal(result.err, 'refused: The pull request is "CLOSED", not "OPEN"');
  assertNoMerge(result);
});

const clickedMerge = { clicked: true, problem: null };
const clickedCancel = { clicked: false, problem: null };

test('D-224: with a window, one click merges, with no terminal and nothing typed', async () => {
  const result = await tool(['12'], { click: clickedMerge, isTerminal: false });

  assert.equal(result.code, 0, result.err);
  assert.deepEqual(result.asked, []);
  assert.equal(result.windows.length, 1);
  assert.deepEqual(result.events, [...reading, 'window', ...reading, 'merge']);
  assert.deepEqual(result.merges, [{ repo, number: 12, commit: head, subject: 'Example change (#12)' }]);
});

test('D-224: the window shows the lines that were printed, with its title and button', async () => {
  const world = mixed((w) => (w.toolsOnMain = ['gates', 'repo-settings']));
  const result = await tool(['12'], { worlds: [world], click: clickedMerge });
  const [{ title, lines, button }] = result.windows;

  assert.equal(title, 'Merge pull request #12');
  assert.equal(button, 'Merge');
  assert.deepEqual(lines, result.shownAtWindow);
  for (const line of [
    noScriptOnMain,
    'Title: "Example change"',
    'Merges as: "Example change (#12)"',
    `Commit: ${head}`,
    'Checks:',
    '  "gate result": "SUCCESS", finished "2030-01-10T11:05:00Z"',
    'Commits by someone else than Dependabot:',
    'All seven boxes are needed.',
  ]) {
    assert.ok(lines.includes(line), line);
  }
});

test('D-224: hidden characters are escaped in the window too', async () => {
  const result = await tool(['12'], { worlds: [titled(rough)], click: clickedMerge });
  const [{ lines }] = result.windows;

  assert.ok(lines.includes(`Title: "${shown}"`), result.out);
  assertOneLineEach({ lines });
});

const notClicked = [
  ['Cancel', clickedCancel],
  ['a text in place of true', { clicked: 'true', problem: null }],
  ['a number in place of true', { clicked: 1, problem: null }],
  ['an answer with nothing in it', {}],
];

for (const [name, click] of notClicked) {
  test(`D-224: ${name} from the window ends with 1 and sends nothing`, async () => {
    const result = await tool(['12'], { click });

    assert.equal(result.code, 1, result.err);
    assert.equal(result.err, 'not merged: Merge was not clicked');
    assert.equal(result.events.at(-1), 'window');
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  });
}

const noWindow = [
  ['a window that could not open', { clicked: false, problem: 'made-up problem\u202e' }, /made-up problem\\u202e/],
  ['a problem beside a click', { clicked: true, problem: 'made-up problem' }, /made-up problem/],
  ['a window that throws', new Error('made-up problem'), /made-up problem/],
  ['a window that gives no answer at all', undefined, /could not run/],
];

for (const [name, click, why] of noWindow) {
  test(`D-224: ${name} ends with 2 and sends nothing`, async () => {
    const result = await tool(['12'], { click });

    assert.equal(result.code, 2, result.err);
    assert.match(result.err, /not merged|nothing was merged/);
    assert.match(result.err, why);
    assert.equal(result.windows.length, 1);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  });
}

test('D-224: a refusal ends with 1 before any window, with or without a terminal', async () => {
  for (const isTerminal of [true, false]) {
    const result = await tool(['12'], { worlds: [changed((w) => (w.pull.isDraft = true))], click: clickedMerge, isTerminal });

    assert.equal(result.code, 1, result.err);
    assert.match(result.err, /refused: The pull request is a draft/);
    assert.deepEqual(result.windows, []);
    assert.deepEqual(result.asked, []);
    assertNoMerge(result);
  }
});

const changedAfterClick = [
  ...newRefusals,
  ['the commit changed', (w) => (w.pull.headRefOid = other), /another commit/],
  ['the title changed', (w) => (w.pull.title = 'Another title'), /another title/],
];

for (const [name, change, message] of changedAfterClick) {
  test(`D-224: ${name} while the window was open ends with 1`, async () => {
    const result = await tool(['12'], { worlds: [sample(), changed(change)], click: clickedMerge });

    assert.equal(result.code, 1, result.err);
    assert.match(result.err, message);
    assert.equal(result.windows.length, 1);
    assertNoMerge(result);
  });
}

// Answers gh from a table and the window with no, on top of the guard, so neither real program starts.
// Any other gh command ends the process with 98.
const standIn = (table) => `
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  const table = ${JSON.stringify(table)};
  const guarded = childProcess.spawnSync;
  childProcess.spawnSync = (command, args, options) => {
    if (/powershell\\.exe$/i.test(command)) {
      const { button, nonce } = JSON.parse(Buffer.from(options.env.OLMCP_ASK, 'base64').toString('utf8'));
      process.stdout.write('A WINDOW WITH ' + button + '\\n');
      return { status: 1, signal: null, stdout: 'no:' + nonce, stderr: '' };
    }
    if (command !== 'gh') return guarded(command, args, options);
    if (args[0] !== 'api' || !Object.hasOwn(table, args[6])) process.exit(98);
    return { status: 0, stdout: 'HTTP/2.0 200 OK\\r\\n\\r\\n' + JSON.stringify(table[args[6]]), stderr: '' };
  };
  syncBuiltinESMExports();
`;

// Runs a copy of the script, made of its rule files only, in a repo with a made-up origin.
test('D-224: the command asks in a window on Windows, and at a terminal elsewhere', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-merge-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const top = new URL('../../', import.meta.url);
  const copied = Object.fromEntries(ruleFiles.map((path) => [path, readFileSync(new URL(path, top))]));
  for (const [path, content] of Object.entries(copied)) {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), content);
  }
  for (const args of [['init', '--quiet'], ['remote', 'add', 'origin', address]]) {
    const git = spawnSync('git', ['-C', folder, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    assert.equal(git.status, 0, git.stderr);
  }

  // The command reads the real clock, so its checks are an hour old.
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const world = changed((w) => {
    w.mainFiles = copied;
    for (const check of w.pages[0]) check.startedAt = check.completedAt = hourAgo;
  });
  const github = fakeGitHub(world);
  const table = {};
  const record = (method, path, body) => {
    const answer = github.gh(method, path, body);
    table[path] = answer.body;
    return answer;
  };
  readPull(record, repo, 12, (path) => copied[path]);
  await writeFile(join(folder, 'stand-in.mjs'), standIn(table));

  const imports = [guard, pathToFileURL(join(folder, 'stand-in.mjs')).href].flatMap((module) => ['--import', module]);
  const result = spawnSync(process.execPath, [...imports, join(folder, 'tools/merge/merge-pull-request.mjs'), '12'], {
    cwd: tmpdir(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.match(result.stdout, /^Title: "Example change"$/m, result.stderr);
  if (process.platform === 'win32') {
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^A WINDOW WITH Merge$/m);
    assert.match(result.stderr, /not merged: Merge was not clicked/);
  } else {
    assert.equal(result.status, 2, result.stderr);
    assert.doesNotMatch(result.stdout, /A WINDOW/);
    assert.match(result.stderr, /terminal/);
  }
});
