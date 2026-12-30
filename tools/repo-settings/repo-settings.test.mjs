import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as settingsScript from './repo-settings.mjs';

const { ghClient, originRepo, readOrigin, run } = settingsScript;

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

const script = fileURLToPath(new URL('./repo-settings.mjs', import.meta.url));
const plannedFile = (name) => JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'));

const address = 'https://github.com/example-owner/example-repo.git';
const base = 'repos/example-owner/example-repo';
const rulesList = `${base}/rulesets?per_page=100`;
const environment = `${base}/environments/production`;
const branches = `${environment}/deployment-branch-policies`;
const branchList = `${branches}?per_page=100`;
const secretList = `${base}/actions/secrets?per_page=100`;
const environmentList = `${base}/environments?per_page=100`;
const environments = (...names) => ok({ total_count: names.length, environments: names.map((name) => ({ name })) });

const ruleset = {
  name: 'Protect main',
  target: 'branch',
  enforcement: 'active',
  bypass_actors: [],
  conditions: { ref_name: { include: ['refs/heads/main'], exclude: [] } },
  rules: [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    {
      type: 'pull_request',
      parameters: {
        allowed_merge_methods: ['squash'],
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: true,
      },
    },
    {
      type: 'required_status_checks',
      parameters: {
        strict_required_status_checks_policy: true,
        required_status_checks: [
          { context: 'gate result', integration_id: 15368 },
          { context: 'hygiene', integration_id: 15368 },
          { context: 'codeql result', integration_id: 15368 },
        ],
      },
    },
  ],
};

const sent = [
  {
    method: 'PATCH',
    path: base,
    body: { allow_squash_merge: true, allow_merge_commit: false, allow_rebase_merge: false, delete_branch_on_merge: true },
  },
  {
    method: 'PATCH',
    path: base,
    body: {
      security_and_analysis: {
        secret_scanning: { status: 'enabled' },
        secret_scanning_push_protection: { status: 'enabled' },
      },
    },
  },
  { method: 'PUT', path: `${base}/private-vulnerability-reporting`, body: undefined },
  { method: 'PUT', path: `${base}/vulnerability-alerts`, body: undefined },
  { method: 'PUT', path: `${base}/automated-security-fixes`, body: undefined },
  {
    method: 'PUT',
    path: `${base}/actions/permissions`,
    body: { enabled: true, allowed_actions: 'selected', sha_pinning_required: true },
  },
  {
    method: 'PUT',
    path: `${base}/actions/permissions/selected-actions`,
    body: { github_owned_allowed: true, verified_allowed: false, patterns_allowed: [] },
  },
  { method: 'PUT', path: `${base}/actions/permissions/workflow`, body: { default_workflow_permissions: 'read', can_approve_pull_request_reviews: false } },
  {
    method: 'PUT',
    path: `${base}/actions/permissions/fork-pr-contributor-approval`,
    body: { approval_policy: 'all_external_contributors' },
  },
  { method: 'PATCH', path: base, body: { pull_request_creation_policy: 'collaborators_only' } },
  {
    method: 'PUT',
    path: environment,
    body: {
      wait_timer: 0,
      prevent_self_review: false,
      reviewers: null,
      deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
    },
  },
  { method: 'POST', path: branches, body: { name: 'main', type: 'branch' } },
  { method: 'POST', path: `${base}/rulesets`, body: ruleset },
];

const addMain = sent.find((call) => call.path === branches);
// What --apply sends to a repo where main and the rule are there already.
const sentAgain = sent.slice(0, -1).filter((call) => call !== addMain);

const names = [
  'Squash merges only, and merged branches are deleted',
  'Secret scanning with push protection',
  'Private vulnerability reports',
  'Dependabot alerts',
  'Dependabot security updates',
  'Only chosen actions, pinned to full commits',
  "The chosen actions are GitHub's own",
  'Read-only default token, and no approving of pull requests',
  'Approval for all outside contributors',
  'Only collaborators open pull requests (D-130)',
  'The production environment, with no reviewers and no wait (D-303)',
  'Only main deploys to production (D-303)',
  'Rule "Protect main"',
];

const ok = (body) => ({ status: 200, body });

// A branch or tag entry as GitHub lists it, and the whole list.
const entry = (name, type = 'branch') => ({ id: 3, node_id: 'example', name, type });
const listed = (...entries) => ok({ total_count: entries.length, branch_policies: entries });

// The secrets of the whole repo as GitHub lists them: names and dates, never a value.
const secrets = (...names) =>
  ok({ total_count: names.length, secrets: names.map((name) => ({ name, created_at: '2026-01-01', updated_at: '2026-01-01' })) });

// What GitHub would answer when every planned setting is on. Extra fields stand for its own.
function answers() {
  return {
    [base]: ok({
      name: 'example-repo',
      visibility: 'public',
      permissions: { admin: true, push: true, pull: true },
      allow_squash_merge: true,
      allow_merge_commit: false,
      allow_rebase_merge: false,
      delete_branch_on_merge: true,
      pull_request_creation_policy: 'collaborators_only',
      security_and_analysis: {
        secret_scanning: { status: 'enabled' },
        secret_scanning_push_protection: { status: 'enabled' },
        dependabot_security_updates: { status: 'enabled' },
      },
    }),
    [`${base}/private-vulnerability-reporting`]: ok({ enabled: true }),
    [`${base}/vulnerability-alerts`]: { status: 204 },
    [`${base}/automated-security-fixes`]: ok({ enabled: true, paused: false }),
    [`${base}/actions/permissions`]: ok({
      enabled: true,
      allowed_actions: 'selected',
      selected_actions_url: 'https://api.example.test/selected',
      sha_pinning_required: true,
    }),
    [`${base}/actions/permissions/selected-actions`]: ok({
      github_owned_allowed: true,
      verified_allowed: false,
      patterns_allowed: [],
    }),
    [`${base}/actions/permissions/workflow`]: ok({
      default_workflow_permissions: 'read',
      can_approve_pull_request_reviews: false,
    }),
    [`${base}/actions/permissions/fork-pr-contributor-approval`]: ok({ approval_policy: 'all_external_contributors' }),
    [environment]: ok({
      id: 2,
      node_id: 'example',
      name: 'production',
      can_admins_bypass: true,
      protection_rules: [{ id: 4, node_id: 'example', type: 'branch_policy' }],
      deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
    }),
    [branchList]: listed(entry('main')),
    [secretList]: secrets('EXAMPLE_OTHER'),
    [environmentList]: environments('production'),
    [rulesList]: ok([{ id: 7, name: 'Protect main', target: 'branch', enforcement: 'active' }]),
    [`${base}/rulesets/7`]: ok(remoteRuleset()),
  };
}

// The planned rule with the fields GitHub adds, and in another order.
function remoteRuleset() {
  const copy = structuredClone(ruleset);
  copy.rules.reverse();
  const checks = copy.rules[0].parameters;
  checks.required_status_checks.reverse();
  checks.do_not_enforce_on_create = false;
  copy.rules[1].parameters.required_reviewers = [];
  return { id: 7, node_id: 'example', source_type: 'Repository', current_user_can_bypass: 'never', ...copy };
}

// Answers reads from a table. A write succeeds unless `refuse` names it.
// A list in the table is used in turn, and its last answer stays.
function fakeGitHub(table = answers(), refuse = {}) {
  const calls = [];
  const gh = (method, path, body) => {
    calls.push({ method, path, body });
    const next = (entry) => (Array.isArray(entry) && entry.length > 1 ? entry.shift() : [entry].flat()[0]);
    const answer = method === 'GET' ? next(table[path]) : (refuse[`${method} ${path}`] ?? { status: 204 });
    if (answer === undefined) throw new Error(`the fake has no answer for ${method} ${path}`);
    if (answer instanceof Error) throw answer;
    return answer;
  };
  return { gh, calls };
}

function tool(args, { github = fakeGitHub(), origin = () => address } = {}) {
  const out = [];
  const err = [];
  const code = run(args, { gh: github.gh, origin, log: (line) => out.push(line), error: (line) => err.push(line) });
  const text = { out: out.join('\n'), err: err.join('\n') };
  return { code, ...text, all: `${text.out}\n${text.err}`, calls: github.calls };
}

const writes = (calls) => calls.filter((call) => call.method !== 'GET');

// A repo with no settings yet: no branch is listed and no rule exists.
const fresh = (refuse) => fakeGitHub({ [branchList]: listed(), [rulesList]: ok([]) }, refuse);

async function tempRepo(t) {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-settings-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const git = (...args) => {
    const result = spawnSync('git', ['-C', folder, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    assert.equal(result.status, 0, result.stderr);
  };
  git('init', '--quiet');
  return { folder, git };
}

// Runs a copy of the tool inside a repo of its own, so the real origin plays no part.
async function command(t, args, origin, ...standIns) {
  const { folder, git } = await tempRepo(t);
  if (origin) git('remote', 'add', 'origin', origin);
  const copy = join(folder, 'tools', 'repo-settings');
  await mkdir(copy, { recursive: true });
  for (const name of ['repo-settings.mjs', 'ruleset.json', 'settings.json']) {
    await copyFile(join(dirname(script), name), join(copy, name));
  }
  const window = join(folder, 'tools', 'ask-window');
  await mkdir(window, { recursive: true });
  for (const name of ['ask-window.mjs', 'ask-window.ps1']) {
    await copyFile(join(dirname(script), '..', 'ask-window', name), join(window, name));
  }
  const imports = [guard, ...standIns].flatMap((module) => ['--import', module]);
  const result = spawnSync(process.execPath, [...imports, join(copy, 'repo-settings.mjs'), ...args], {
    cwd: tmpdir(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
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

test('the planned rule needs three checks from GitHub Actions, with no bypass, no approval and squash only', () => {
  const planned = plannedFile('ruleset.json');
  const parameters = (type) => planned.rules.find((rule) => rule.type === type).parameters;

  assert.deepEqual(planned.bypass_actors, []);
  assert.equal(planned.enforcement, 'active');
  assert.deepEqual(planned.conditions.ref_name, { include: ['refs/heads/main'], exclude: [] });
  assert.deepEqual(parameters('required_status_checks').required_status_checks, [
    { context: 'gate result', integration_id: 15368 },
    { context: 'hygiene', integration_id: 15368 },
    { context: 'codeql result', integration_id: 15368 },
  ]);
  assert.equal(parameters('pull_request').required_approving_review_count, 0);
  assert.deepEqual(parameters('pull_request').allowed_merge_methods, ['squash']);
  assert.deepEqual(planned, ruleset);
});

test('running with no option makes no change', () => {
  const bare = tool([]);

  assert.equal(bare.code, 0, bare.all);
  assert.deepEqual(bare.calls, []);
  assert.equal(bare.out, tool(['--plan']).out);
  assert.match(bare.out, /nothing is changed/i);
});

test('the command with no option shows the plan and starts no gh', async (t) => {
  const result = await command(t, [], address);

  assert.equal(result.code, 0, result.err);
  assert.match(result.out, /nothing is changed/i);
  assert.match(result.out, /POST repos\/example-owner\/example-repo\/rulesets /);
});

test('--plan prints every call in order and calls nothing', () => {
  const result = tool(['--plan']);
  const printed = [...result.out.matchAll(/^ +(PATCH|PUT|POST) (\S+)(?: (\{.*\}))?$/gm)].map(([, method, path, body]) => ({
    method,
    path,
    body: body === undefined ? undefined : JSON.parse(body),
  }));

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(printed, sent);
  assert.deepEqual([...result.out.matchAll(/^ *\d+\. (.+)$/gm)].map((match) => match[1]), names);
  assert.deepEqual(result.calls, []);
});

test('an option that is not known does nothing', () => {
  for (const args of [
    ['--aply'],
    ['apply'],
    ['--apply', '--check'],
    ['--plan', '--apply'],
    ['--apply=true'],
    [''],
    ['--update-rule', '--yes'],
    ['--update-rule', 'yes'],
    ['--update-rule=yes'],
    ['--yes'],
  ]) {
    const result = tool(args);

    assert.equal(result.code, 2, args.join(' '));
    assert.match(result.err, /--plan, --apply, --check or --update-rule/);
    assert.deepEqual(result.calls, []);
  }
});

test('--apply sends every call in the fixed order', () => {
  const result = tool(['--apply'], { github: fresh() });

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(writes(result.calls), sent);
  assert.deepEqual(result.calls.filter((call) => call.method === 'GET').map((call) => call.path), [branchList, rulesList]);
  assert.equal(result.calls.at(-2).method, 'GET');
});

test('--apply stops at the first refusal and names the setting', () => {
  for (const at of [0, 1, 4, 10, 11, 12]) {
    const { method, path } = sent[at];
    const refusal = { status: 422, body: { message: 'Validation Failed', errors: ['not allowed here'] } };
    // Two settings share one address, so the refusal waits for the right turn.
    const github = fresh();
    let turn = 0;
    const result = tool(['--apply'], {
      github: {
        calls: github.calls,
        gh: (...call) => {
          const answer = github.gh(...call);
          if (call[0] === 'GET') return answer;
          return turn++ === at ? refusal : answer;
        },
      },
    });

    assert.equal(result.code, 1, `${method} ${path}`);
    assert.ok(result.err.includes(`refused: ${names[at]}: HTTP 422 "Validation Failed"`), result.err);
    assert.match(result.err, /not allowed here/);
    assert.deepEqual(writes(result.calls), sent.slice(0, at + 1));
  }
});

test('text from GitHub is printed in quotes, so it cannot start a line of its own', () => {
  const refuse = { [`PATCH ${base}`]: { status: 403, body: { message: 'no\n::warning::planted' } } };
  const result = tool(['--apply'], { github: fresh(refuse) });

  assert.equal(result.code, 1, result.all);
  assert.doesNotMatch(result.all, /^::/m);
});

test('--apply without an answer from GitHub gives exit 2 and sends nothing more', () => {
  for (const answer of [new Error('no answer from GitHub'), { status: 401, body: { message: 'Bad credentials' } }]) {
    const result = tool(['--apply'], { github: fresh({ [`PATCH ${base}`]: answer }) });

    assert.equal(result.code, 2, result.all);
    assert.ok(result.err.includes(`stopped at: ${names[0]}: `), result.err);
    assert.equal(result.calls.length, 1);
  }
});

test('--apply does not send the rule again when it is already as planned', () => {
  const result = tool(['--apply']);

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(writes(result.calls), sentAgain);
  assert.match(result.out, /already as planned: Rule "Protect main"/);
});

test('D-303: --apply does not add main when it is on the list already', () => {
  const result = tool(['--apply']);

  assert.equal(result.code, 0, result.all);
  assert.ok(!writes(result.calls).some((call) => call.path === branches), result.all);
  assert.match(result.out, /already as planned: Only main deploys to production/);
});

test('D-303: --apply reports any other branch or tag rule, and neither removes nor adds one', () => {
  for (const [label, list, expected] of [
    ['a second branch', listed(entry('made-up'), entry('main')), /not planned "made-up"/],
    ['another branch only', listed(entry('made-up')), /missing "main"/],
    ['a tag of the same name', listed(entry('main', 'tag')), /type: planned "branch", GitHub has "tag"/],
    ['more entries than are shown', ok({ total_count: 2, branch_policies: [entry('main')] }), /total_count: planned 1, GitHub has 2/],
  ]) {
    const result = tool(['--apply'], { github: fakeGitHub({ ...answers(), [branchList]: list }) });

    assert.equal(result.code, 1, `${label}\n${result.all}`);
    assert.match(result.err, expected, label);
    assert.match(result.err, /stopped: .*Nothing was removed or added/, label);
    assert.deepEqual(writes(result.calls), sent.slice(0, sent.indexOf(addMain)), label);
  }
});

test('D-303: --apply does not add main when the list of branches cannot be read', () => {
  for (const list of [
    { status: 404, body: { message: 'Not Found' } },
    ok({ total_count: 0 }),
    ok({ total_count: 1, branch_policies: ['main'] }),
    ok(undefined),
  ]) {
    const result = tool(['--apply'], { github: fakeGitHub({ ...answers(), [branchList]: list }) });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /stopped at: Only main deploys to production/);
    assert.deepEqual(writes(result.calls), sent.slice(0, sent.indexOf(addMain)));
  }
});

test('--apply does not change a rule of the same name that differs', () => {
  const table = answers();
  table[`${base}/rulesets/7`].body.enforcement = 'disabled';
  const result = tool(['--apply'], { github: fakeGitHub(table) });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /enforcement: planned "active", GitHub has "disabled"/);
  assert.match(result.err, /not changed/);
  assert.deepEqual(writes(result.calls), sentAgain);
});

test('--apply does not send the rule when the rules cannot be read', () => {
  const hidden = answers();
  delete hidden[`${base}/rulesets/7`].body.bypass_actors;
  for (const table of [{ ...answers(), [rulesList]: { status: 403, body: { message: 'Forbidden' } } }, hidden]) {
    const result = tool(['--apply'], { github: fakeGitHub(table) });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /stopped at: Rule "Protect main": /);
    assert.ok(!writes(result.calls).some((call) => call.method === 'POST'));
  }
});

test('--check passes when everything is as planned, reading only', () => {
  const result = tool(['--check']);

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(writes(result.calls), []);
  for (const name of names) assert.ok(result.out.includes(`as planned: ${name}`), name);
});

function checked(change) {
  const table = answers();
  change(table, table[`${base}/rulesets/7`].body);
  return tool(['--check'], { github: fakeGitHub(table) });
}

const rule = (remote, type) => remote.rules.find((entry) => entry.type === type);

test('--check lists each difference, not only the first', () => {
  const result = checked((table, remote) => {
    table[base].body.allow_merge_commit = true;
    table[`${base}/actions/permissions/workflow`].body.default_workflow_permissions = 'write';
    rule(remote, 'pull_request').parameters.required_approving_review_count = 1;
  });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /Squash merges only.*allow_merge_commit: planned false, GitHub has true/);
  assert.match(result.err, /Read-only default token.*planned "read", GitHub has "write"/);
  assert.match(result.err, /required_approving_review_count: planned 0, GitHub has 1/);
  assert.match(result.out, /as planned: Dependabot alerts/);
});

test('--check fails on each kind of difference', () => {
  const cases = {
    'a planned field GitHub does not show': [(table) => delete table[base].body.delete_branch_on_merge, /delete_branch_on_merge: missing/],
    'a setting block that is gone': [(table) => delete table[base].body.security_and_analysis, /security_and_analysis: missing/],
    'push protection off': [
      (table) => (table[base].body.security_and_analysis.secret_scanning_push_protection.status = 'disabled'),
      /secret_scanning_push_protection\.status: planned "enabled", GitHub has "disabled"/,
    ],
    'private reports off': [(table) => (table[`${base}/private-vulnerability-reporting`].body.enabled = false), /Private vulnerability reports/],
    'alerts off': [(table) => (table[`${base}/vulnerability-alerts`] = { status: 404 }), /Dependabot alerts: off/],
    'security updates off': [(table) => (table[`${base}/automated-security-fixes`] = { status: 404 }), /Dependabot security updates: off/],
    'security updates paused': [(table) => (table[`${base}/automated-security-fixes`].body.paused = true), /paused: planned false/],
    'another action pattern': [
      (table) => table[`${base}/actions/permissions/selected-actions`].body.patterns_allowed.push('someone/*'),
      /patterns_allowed: not planned "someone\/\*"/,
    ],
    'no pins needed': [(table) => (table[`${base}/actions/permissions`].body.sha_pinning_required = false), /sha_pinning_required/],
    'actions may approve pull requests': [
      (table) => (table[`${base}/actions/permissions/workflow`].body.can_approve_pull_request_reviews = true),
      /can_approve_pull_request_reviews: planned false, GitHub has true/,
    ],
    'anyone may open pull requests': [
      (table) => (table[base].body.pull_request_creation_policy = 'all'),
      /pull_request_creation_policy: planned "collaborators_only", GitHub has "all"/,
    ],
    'who may open pull requests is not shown': [
      (table) => delete table[base].body.pull_request_creation_policy,
      /pull_request_creation_policy: missing/,
    ],
    'a bypass entry': [(table, remote) => remote.bypass_actors.push({ actor_type: 'RepositoryRole', actor_id: 5 }), /bypass_actors: not planned/],
    'a second merge way': [(table, remote) => rule(remote, 'pull_request').parameters.allowed_merge_methods.push('merge'), /not planned "merge"/],
    'a missing rule': [(table, remote) => (remote.rules = remote.rules.filter((entry) => entry.type !== 'deletion')), /rules: missing "deletion"/],
    'a rule that was not planned': [(table, remote) => remote.rules.push({ type: 'update' }), /rules: not planned "update"/],
    'a missing check': [
      (table, remote) => rule(remote, 'required_status_checks').parameters.required_status_checks.pop(),
      /required_status_checks: missing "(gate result|hygiene)"/,
    ],
    'a check from another app': [
      (table, remote) => (rule(remote, 'required_status_checks').parameters.required_status_checks[0].integration_id = 1),
      /integration_id: planned 15368, GitHub has 1/,
    ],
    'an excluded branch': [(table, remote) => remote.conditions.ref_name.exclude.push('refs/heads/main'), /exclude: not planned/],
    'a second ruleset': [
      (table) => table[rulesList].body.push({ id: 8, name: 'Another', target: 'branch', enforcement: 'disabled' }),
      /one rule set, GitHub has 2.*"Another"/,
    ],
    'no ruleset': [(table) => (table[rulesList].body = []), /Rule "Protect main".*no rule of this name/],
    'a ruleset of another name': [(table) => (table[rulesList].body[0].name = 'Other'), /no rule of this name/],
  };

  for (const [label, [change, expected]] of Object.entries(cases)) {
    const result = checked(change);

    assert.equal(result.code, 1, `${label}\n${result.all}`);
    assert.match(result.err, expected, label);
  }
});

const environmentStep = 'The production environment, with no reviewers and no wait (D-303)';
const branchStep = 'Only main deploys to production (D-303)';
const notFound = { status: 404, body: { message: 'Not Found' } };

test('D-303: before the environment exists, --check reports one plain difference and reads the rest', () => {
  const result = checked((table) => {
    table[environment] = notFound;
    table[branchList] = notFound;
  });

  assert.equal(result.code, 1, result.all);
  assert.deepEqual(result.err.split('\n'), [
    `different: ${environmentStep}: the environment production is not there`,
    'Differences from the plan: 1',
  ]);
  assert.ok(result.out.includes(`not checked: ${branchStep}: what it belongs to is not there`), result.out);
  assert.ok(!result.out.includes(`as planned: ${branchStep}`), result.out);
  assert.match(result.out, /as planned: Rule "Protect main"/);
  assert.ok(!result.calls.some((call) => call.path === branchList), result.all);
  assert.deepEqual(writes(result.calls), []);
});

test('D-303: --check reports each way in which another run could get the login', () => {
  const found = (table) => table[environment].body;
  const reviewer = { type: 'User', reviewer: { login: 'made-up-person', id: 5 } };
  const cases = {
    'a second branch': [(table) => (table[branchList] = listed(entry('main'), entry('made-up'))), /not planned "made-up"/],
    'a tag rule beside main': [(table) => (table[branchList] = listed(entry('main'), entry('v1', 'tag'))), /not planned "v1"/],
    'a tag rule instead of main': [(table) => (table[branchList] = listed(entry('main', 'tag'))), /type: planned "branch", GitHub has "tag"/],
    'no branch': [(table) => (table[branchList] = listed()), /missing "main"/],
    'all branches': [
      (table) => {
        Object.assign(found(table), { protection_rules: [], deployment_branch_policy: null });
        table[branchList] = notFound;
      },
      /deployment_branch_policy: every branch may deploy[\s\S]*there is no list of branches/,
    ],
    'protected branches': [
      (table) => (found(table).deployment_branch_policy = { protected_branches: true, custom_branch_policies: false }),
      /protected_branches: planned false, GitHub has true/,
    ],
    'a reviewer': [
      (table) => found(table).protection_rules.push({ id: 9, type: 'required_reviewers', reviewers: [reviewer] }),
      /protection_rules: not planned "required_reviewers"/,
    ],
    'a waiting time': [
      (table) => found(table).protection_rules.push({ id: 9, type: 'wait_timer', wait_timer: 30 }),
      /protection_rules: not planned "wait_timer"/,
    ],
  };

  for (const [label, [change, expected]] of Object.entries(cases)) {
    const result = checked(change);

    assert.equal(result.code, 1, `${label}\n${result.all}`);
    assert.match(result.err, expected, label);
    assert.doesNotMatch(result.all, /made-up-person/, label);
  }
});

test('D-303, D-388: only --check asks about secrets, and only for their names', () => {
  for (const [args, github] of [
    [['--plan'], fakeGitHub()],
    [['--apply'], fresh()],
    [['--check'], fakeGitHub()],
  ]) {
    const result = tool(args, { github });

    assert.equal(result.code, 0, result.all);
    const asked = result.calls.filter((call) => /\/secrets|\/environments\?/.test(call.path)).map(({ method, path }) => [method, path]);
    assert.deepEqual(asked, args[0] === '--check' ? [['GET', secretList], ['GET', environmentList]] : [], args[0]);
  }
});

const loginStep = 'The login of the host is only in the environment production (D-388)';
const hostNames = ['HOST_SERVER', 'HOST_SITE', 'HOST_USER', 'HOST_PASSWORD', 'SITE_ADDRESS'];

test('D-388: --check reports each part of the host login that is stored for the whole repo', () => {
  assert.ok(checked(() => {}).out.includes(`as planned: ${loginStep}`));

  for (const name of hostNames) {
    const result = checked((table) => (table[secretList] = secrets('MADE_UP_OTHER', name)));

    assert.equal(result.code, 1, result.all);
    assert.deepEqual(result.err.split('\n'), [
      `different: ${loginStep}: ${name}: any branch could read it. It belongs in the environment production only.`,
      'Differences from the plan: 1',
    ]);
    assert.doesNotMatch(result.all, /MADE_UP_OTHER/);
  }
});

test('D-388: --check reports a host login in another environment than production', () => {
  const second = `${base}/environments/second%20place/secrets?per_page=100`;
  const withSecond = (...names) => (table) => {
    table[environmentList] = environments('production', 'second place');
    table[second] = secrets('MADE_UP_OTHER', ...names);
  };

  const clean = checked(withSecond());
  assert.equal(clean.code, 0, clean.all);

  const result = checked(withSecond('HOST_PASSWORD'));
  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /HOST_PASSWORD: it is also in the environment "?second place"?\. It belongs in the environment production only\./);
  assert.doesNotMatch(result.all, /MADE_UP_OTHER/);

  // An environment that has no list, or a list of environments that is not complete, proves nothing.
  for (const change of [
    (table) => {
      withSecond()(table);
      table[second] = { status: 404, body: { message: 'Not Found' } };
    },
    (table) => (table[environmentList] = ok({ ...environments('production').body, total_count: 2 })),
    (table) => (table[environmentList] = ok({ total_count: 1, environments: [{}] })),
  ]) {
    const unread = checked(change);
    assert.equal(unread.code, 2, unread.all);
    assert.ok(unread.err.includes(`cannot read: ${loginStep}: `), unread.err);
  }
});

test('D-388: the names are those that the deploy uses', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const used = [...workflow.matchAll(/secrets\.(\w+)/g)].map(([, name]) => name);

  assert.deepEqual([...new Set(used)].sort(), [...hostNames].sort());
  assert.deepEqual([...settingsScript.hostSecrets].sort(), [...hostNames].sort());
});

test('D-388: a list of secrets that cannot be read, or not in full, gives exit 2', () => {
  for (const [label, answer] of Object.entries({
    refused: { status: 403, body: { message: 'Forbidden' } },
    'no list': ok({ total_count: 0 }),
    'an entry without a name': ok({ total_count: 1, secrets: [{}] }),
    'more than one page': ok({ ...secrets('EXAMPLE_OTHER').body, total_count: 2 }),
  })) {
    const result = checked((table) => (table[secretList] = answer));

    assert.equal(result.code, 2, label);
    assert.ok(result.err.includes(`cannot read: ${loginStep}: `), result.err);
  }
});

test('--check gives exit 2 for a setting that cannot be read, and reads the others', () => {
  const paths = Object.keys(answers()).filter((path) => path !== base);
  for (const path of paths) {
    for (const status of [403, 500]) {
      const result = checked((table) => (table[path] = { status, body: { message: 'Forbidden' } }));

      assert.equal(result.code, 2, `${path} ${status}\n${result.all}`);
      assert.match(result.err, new RegExp(`cannot read: .*HTTP ${status}`));
      assert.match(result.out, /as planned: Squash merges only/);
    }
  }
});

test('--check gives exit 2 when something differs and something else cannot be read', () => {
  const result = checked((table) => {
    table[base].body.allow_merge_commit = true;
    table[`${base}/actions/permissions`] = { status: 403 };
  });

  assert.equal(result.code, 2, result.all);
  assert.match(result.err, /allow_merge_commit/);
  assert.match(result.err, /cannot read: Only chosen actions/);
});

test('--check gives exit 2 when GitHub cannot be reached', () => {
  for (const change of [
    (table) => (table[base] = new Error('no answer from GitHub')),
    (table) => (table[`${base}/actions/permissions`] = new Error('no answer from GitHub')),
    (table) => (table[base] = { status: 404, body: { message: 'Not Found' } }),
    (table) => (table[`${base}/vulnerability-alerts`] = { status: 401 }),
  ]) {
    assert.equal(checked(change).code, 2);
  }
});

test('--check gives exit 2 for an account without admin rights', () => {
  for (const permissions of [{ admin: false, push: true }, undefined]) {
    const result = checked((table) => (table[base].body.permissions = permissions));

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /admin/);
    assert.equal(result.calls.length, 1);
    assert.doesNotMatch(result.out, /as planned/);
  }
});

test('--check gives exit 2 when the bypass list is not shown', () => {
  const result = checked((table, remote) => delete remote.bypass_actors);

  assert.equal(result.code, 2, result.all);
  assert.match(result.err, /bypass_actors/);
});

test('--check gives exit 2 for an answer it does not recognise', () => {
  const cases = {
    'no body': (table) => (table[`${base}/private-vulnerability-reporting`] = ok(undefined)),
    'a text body': (table) => (table[`${base}/actions/permissions`] = ok('fine')),
    'a list for a setting': (table) => (table[`${base}/automated-security-fixes`] = ok([])),
    'a text for a yes or no': (table) => (table[base].body.allow_squash_merge = 'true'),
    'an empty value': (table) => (table[base].body.security_and_analysis = null),
    'a body where none is expected': (table) => (table[`${base}/vulnerability-alerts`] = ok({ enabled: true })),
    'rules that are not a list': (table) => (table[rulesList] = ok({ total: 1 })),
    'a rule set with no name': (table) => (table[rulesList] = ok([{ id: 7 }])),
    'a rule set with a strange id': (table) => (table[rulesList].body[0].id = '7/../8'),
    'rules that are not a list inside': (table, remote) => (remote.rules = 'all'),
    'a rule that is not an object': (table, remote) => (remote.rules = ['deletion']),
  };

  for (const [label, change] of Object.entries(cases)) {
    const result = checked(change);

    assert.equal(result.code, 2, `${label}\n${result.all}`);
    assert.match(result.err, /cannot read/, label);
  }
});

test('--check prints no owner or repo name, so its output can be recorded', () => {
  for (const [code, change] of [
    [0, () => {}],
    [1, (table) => (table[base].body.allow_merge_commit = true)],
    [2, (table) => (table[`${base}/actions/permissions`] = { status: 403 })],
  ]) {
    const result = checked(change);

    assert.equal(result.code, code, result.all);
    assert.doesNotMatch(result.all, /example-owner|example-repo/);
  }
});

test('the repo name is read from each usual form of the origin address', () => {
  for (const url of [
    address,
    'https://github.com/example-owner/example-repo',
    'https://github.com/example-owner/example-repo/',
    'https://git@github.com/example-owner/example-repo.git',
    'git@github.com:example-owner/example-repo.git',
    'ssh://git@github.com/example-owner/example-repo.git',
  ]) {
    assert.equal(originRepo(url), 'example-owner/example-repo', url);
  }
  assert.equal(originRepo('https://github.com/example-owner/.github.git\n'), 'example-owner/.github');
});

test('an address that is not a GitHub repo is refused and not printed', () => {
  const marker = ['not', 'shown'].join('-');
  for (const url of [
    `https://git:${marker}@gitlab.example.test/a/b.git`,
    `https://github.com.example.test/${marker}/b`,
    `https://github.com/${marker}`,
    `https://github.com/a/b/${marker}`,
    `https://github.com/a/..`,
    `https://github.com/a/b?${marker}`,
    `C:/somewhere/${marker}.git`,
    '',
  ]) {
    const result = tool(['--plan'], { origin: () => url });

    assert.equal(result.code, 2, url);
    assert.match(result.err, /origin/);
    assert.doesNotMatch(result.all, new RegExp(marker));
  }
});

test('the origin address of the given folder is read', async (t) => {
  const { folder, git } = await tempRepo(t);

  assert.throws(() => readOrigin(folder), /no origin address/);
  git('remote', 'add', 'origin', address);
  assert.equal(readOrigin(folder).trim(), address);
});

test('without an origin address every option gives exit 2 and calls nothing', () => {
  const origin = () => {
    throw new Error('this repo has no origin address');
  };
  for (const args of [[], ['--plan'], ['--apply'], ['--check']]) {
    const result = tool(args, { origin });

    assert.equal(result.code, 2);
    assert.match(result.err, /no origin address/);
    assert.deepEqual(result.calls, []);
  }
});

test('the command without an origin address says so and gives exit 2', async (t) => {
  const result = await command(t, ['--plan']);

  assert.equal(result.code, 2, result.err);
  assert.match(result.err, /no origin address/);
  assert.equal(result.out, '');
});

const http = (status, body = '') => `HTTP/2.0 ${status} Reason\r\nContent-Type: application/json\r\n\r\n${body}`;

// Stands in for spawnSync and keeps what the tool gave it.
function fakeProgram(result) {
  const seen = [];
  const execute = (name, args, options) => {
    const at = args.indexOf('--input');
    const file = at === -1 ? undefined : args[at + 1];
    const holds = options.cwd && readdirSync(options.cwd);
    seen.push({ name, args, options, file, holds, body: file && readFileSync(file, 'utf8') });
    if (result instanceof Error) throw result;
    return result;
  };
  return { gh: ghClient(execute), seen };
}

test('gh gets an argument list and a temporary input file, which is removed', () => {
  const path = `${base}/rulesets`;
  const { gh, seen } = fakeProgram({ status: 0, stdout: http(201, '{"id":7}'), stderr: '' });

  assert.deepEqual(gh('POST', path, ruleset), { status: 201, body: { id: 7 } });
  const [{ name, args, options, file, body }] = seen;
  assert.equal(name, 'gh');
  assert.deepEqual(args, ['api', '--hostname', 'github.com', '--include', '--method', 'POST', path, '--input', file]);
  assert.equal(options.stdio[0], 'ignore');
  assert.ok(!options.shell);
  assert.deepEqual(JSON.parse(body), ruleset);
  assert.ok(!existsSync(file) && !existsSync(dirname(file)), 'the input file is still there');
});

test('a call with nothing to send has no input file', () => {
  const { gh, seen } = fakeProgram({ status: 0, stdout: http(204), stderr: '' });

  assert.deepEqual(gh('PUT', `${base}/vulnerability-alerts`), { status: 204, body: undefined });
  assert.ok(!seen[0].args.includes('--input'));
});

// Windows looks for a program in the starting folder before the search path.
test('gh starts in a new folder that holds nothing but the input file', () => {
  for (const [body, holds] of [
    [undefined, []],
    [{ a: 1 }, ['body.json']],
  ]) {
    const { gh, seen } = fakeProgram({ status: 0, stdout: http(204), stderr: '' });

    gh('PUT', base, body);
    assert.deepEqual(seen[0].holds, holds);
    assert.ok(!existsSync(seen[0].options.cwd), 'the folder is still there');
  }
});

test('a refusal from gh is read as an answer, and the input file is removed', () => {
  const { gh, seen } = fakeProgram({ status: 1, stdout: http(422, '{"message":"no"}'), stderr: 'gh: no (HTTP 422)' });

  assert.deepEqual(gh('PATCH', base, { a: 1 }), { status: 422, body: { message: 'no' } });
  assert.ok(!existsSync(dirname(seen[0].file)));
});

test('a body that is not JSON is read as no body', () => {
  const { gh } = fakeProgram({ status: 0, stdout: http(200, '<html>'), stderr: '' });

  assert.deepEqual(gh('GET', base), { status: 200, body: undefined });
});

test('without an answer from GitHub the call fails, and the input file is removed', () => {
  for (const result of [
    { error: Object.assign(new Error('spawn failed'), { code: 'ENOENT' }), status: null, stdout: null },
    { status: 1, stdout: '', stderr: 'log in first' },
    { status: 1, stdout: http(200, '{}'), stderr: 'cut off' },
    { status: null, signal: 'SIGTERM', stdout: http(200, '{}'), stderr: '' },
    new Error('the program threw'),
  ]) {
    const { gh, seen } = fakeProgram(result);

    assert.throws(() => gh('PATCH', base, { a: 1 }), /gh|the program threw/);
    assert.ok(!existsSync(dirname(seen[0].file)), 'the input file is still there');
  }
});

const mainCommit = 'a'.repeat(40);
const commitPath = `${base}/commits/heads/main`;
const runsPath = `${base}/commits/${mainCommit}/check-runs?per_page=100`;
const rulePath = `${base}/rulesets/7`;

// A third check that only these tests plan.
const third = { context: 'made-up result', integration_id: 15368 };

const checksOf = (body) => rule(body, 'required_status_checks').parameters.required_status_checks;

function changedRule(source, change) {
  const copy = structuredClone(source);
  change(copy);
  return copy;
}

const withThird = changedRule(ruleset, (body) => checksOf(body).push(third));

const checkRun = (name, more) => ({ name, status: 'completed', conclusion: 'success', app: { id: 15368 }, ...more });
const runsPage = (runs, total = runs.length) => ok({ total_count: total, check_runs: runs });

// The files that --update-rule compares with main (D-235).
const updateFiles = [
  'tools/ask-window/ask-window.mjs',
  'tools/ask-window/ask-window.ps1',
  'tools/repo-settings/repo-settings.mjs',
  'tools/repo-settings/ruleset.json',
  'tools/repo-settings/settings.json',
];
const fileText = (path) => `// ${path}\n`.repeat(4);
const onDisk = (path) => Buffer.from(fileText(path));
const filePath = (path, commit = mainCommit) => `${base}/contents/${path}?ref=${commit}`;
// GitHub breaks the base64 text into lines.
const fileAnswer = (content) => ok({ type: 'file', encoding: 'base64', content: `${Buffer.from(content).toString('base64')}\n` });
const filesOnMain = (read = fileText, commit = mainCommit) =>
  Object.fromEntries(updateFiles.map((path) => [filePath(path, commit), fileAnswer(read(path))]));

// The answers above, with the newest commit of main, its files and its check runs.
function ruleAnswers() {
  return {
    ...answers(),
    ...filesOnMain(),
    [commitPath]: ok({ sha: mainCommit }),
    [runsPath]: runsPage([checkRun('gate result'), checkRun('hygiene'), checkRun(third.context)]),
  };
}

// A table with one change, made to the rule that GitHub holds or to any other answer.
function tableWith(change = () => {}) {
  const table = ruleAnswers();
  change(table, table[rulePath].body);
  return table;
}

async function update(options = {}) {
  const { planned = withThird, table = ruleAnswers(), github = fakeGitHub(table), typed = '', isTerminal = true } = options;
  const out = [];
  const err = [];
  const asked = [];
  let askedAt;
  // With `click` there is a window, as on Windows, and it gives this answer.
  const { click } = options;
  const windows = [];
  let windowAt;
  let shownAtWindow;
  const window = (what) => {
    windows.push({ ...what, lines: [...what.lines] });
    windowAt = github.calls.length;
    shownAtWindow = [...out];
    if (click instanceof Error) throw click;
    return click;
  };
  const code = await run(['--update-rule'], {
    gh: github.gh,
    origin: () => address,
    log: (line) => out.push(line),
    error: (line) => err.push(line),
    steps: [{ name: 'Rule "Protect main"', method: 'POST', path: '/rulesets', body: planned, isRule: true }],
    ask: async (question) => {
      asked.push(question);
      askedAt = github.calls.length;
      if (typed instanceof Error) throw typed;
      return typed;
    },
    isTerminal,
    window: Object.hasOwn(options, 'click') ? window : undefined,
    localFile: options.localFile ?? onDisk,
  });
  const text = { out: out.join('\n'), err: err.join('\n') };
  const seen = { asked, askedAt, windows, windowAt, shownAtWindow, calls: github.calls };
  return { code, ...text, all: `${text.out}\n${text.err}`, ...seen };
}

test('--update-rule shows the required checks of both rules and each other difference', async () => {
  const table = tableWith((answered, remote) => (rule(remote, 'pull_request').parameters.required_review_thread_resolution = false));
  const result = await update({ table });
  const lines = result.out.split('\n');

  for (const side of ['on GitHub', 'planned']) {
    for (const name of ['gate result', 'hygiene']) assert.ok(lines.includes(`${side}: required check "${name}" (app 15368)`), result.all);
  }
  assert.ok(lines.includes('planned: required check "made-up result" (app 15368)'), result.all);
  assert.ok(!lines.includes('on GitHub: required check "made-up result" (app 15368)'), result.all);
  assert.match(result.out, /^different: .*required_status_checks: missing "made-up result"$/m);
  assert.match(result.out, /^different: .*required_review_thread_resolution: planned true, GitHub has false$/m);
  assert.deepEqual(writes(result.calls), []);
});

test('--update-rule asks nothing when the rule is already as planned', async () => {
  const result = await update({ planned: ruleset });

  assert.equal(result.code, 0, result.all);
  assert.match(result.out, /already as planned/);
  assert.deepEqual(result.asked, []);
  assert.deepEqual(result.calls.map((call) => call.path), [commitPath, ...updateFiles.map((path) => filePath(path)), rulesList, rulePath]);
});

const plannedWith = (change) => ({ planned: changedRule(withThird, change) });
const without = (type) => plannedWith((body) => (body.rules = body.rules.filter((entry) => entry.type !== type)));
const otherBranch = 'refs/heads/made-up';

const refusals = [
  [
    'a planned rule that takes a required check away',
    plannedWith((body) => checksOf(body).splice(1, 1)),
    /refused: .*takes away the required check "hygiene" \(app 15368\)/,
  ],
  [
    'a planned check that moved to another app',
    plannedWith((body) => (checksOf(body)[0] = { context: 'gate result', integration_id: 1 })),
    /refused: .*takes away the required check "gate result" \(app 15368\)/,
  ],
  [
    'a planned rule with no required checks at all',
    plannedWith((body) => (body.rules = body.rules.filter((entry) => entry.type !== 'required_status_checks'))),
    /takes away the required check "hygiene"/,
  ],
  [
    'a planned rule that names someone who may bypass',
    plannedWith((body) => body.bypass_actors.push({ actor_type: 'RepositoryRole', actor_id: 5, bypass_mode: 'always' })),
    /refused: .*may bypass/,
  ],
  ['a planned rule with no bypass list', plannedWith((body) => delete body.bypass_actors), /refused: .*may bypass/],
  [
    'a planned rule that is not active',
    plannedWith((body) => (body.enforcement = 'evaluate')),
    /refused: .*enforcement of the planned rule is not "active"/,
  ],
  [
    'a rule on GitHub that is not active',
    { table: tableWith((table, remote) => (remote.enforcement = 'disabled')) },
    /refused: .*enforcement of the rule on GitHub is not "active"/,
  ],
  ['no rule of this name', { table: tableWith((table) => (table[rulesList].body = [])) }, /refused: there is no rule of this name/],
  [
    'a second rule set',
    { table: tableWith((table) => table[rulesList].body.push({ id: 8, name: 'Another' })) },
    /refused: there is more than one rule set: "Protect main", "Another"/,
  ],
  ...['deletion', 'non_fast_forward', 'pull_request'].map((type) => [
    `a planned rule that drops ${type}`,
    without(type),
    new RegExp(`refused: the planned rule drops the protection "${type}"`),
  ]),
  [
    'a planned rule that drops a protection only GitHub has',
    { table: tableWith((table, remote) => remote.rules.push({ type: 'required_signatures' })) },
    /refused: the planned rule drops the protection "required_signatures"/,
  ],
  [
    'a planned rule with another target',
    plannedWith((body) => (body.target = 'tag')),
    /refused: the planned rule changes the target: GitHub has "branch", planned "tag"/,
  ],
  [
    'a planned rule for another branch',
    plannedWith((body) => (body.conditions.ref_name.include = [otherBranch])),
    /refused: the planned rule changes the conditions: GitHub has .*refs\/heads\/main.*, planned .*refs\/heads\/made-up/,
  ],
  [
    'a planned rule for one more branch',
    plannedWith((body) => body.conditions.ref_name.include.push(otherBranch)),
    /refused: the planned rule changes the conditions/,
  ],
  [
    'a branch that only the rule on GitHub covers',
    { table: tableWith((table, remote) => remote.conditions.ref_name.include.push(otherBranch)) },
    /refused: the planned rule changes the conditions/,
  ],
  [
    'a planned rule that excludes a branch',
    plannedWith((body) => body.conditions.ref_name.exclude.push('refs/heads/main')),
    /refused: the planned rule changes the conditions/,
  ],
  ['a planned rule with no conditions', plannedWith((body) => delete body.conditions), /refused: the planned rule changes the conditions/],
  [
    'a rule on GitHub with no conditions',
    { table: tableWith((table, remote) => delete remote.conditions) },
    /refused: the planned rule changes the conditions/,
  ],
  [
    'a condition that only GitHub has',
    { table: tableWith((table, remote) => (remote.conditions.repository_name = { include: ['~ALL'], exclude: [] })) },
    /refused: the planned rule changes the conditions/,
  ],
];

for (const [label, options, expected] of refusals) {
  test(`--update-rule refuses ${label} and sends nothing`, async () => {
    // A table is used up by one run, so each run gets its own copy.
    const copy = () => (options.table ? { ...options, table: structuredClone(options.table) } : options);
    for (const way of [{}, { click: { clicked: true, problem: null } }]) {
      const result = await update({ typed: 'yes', ...copy(), ...way });

      assert.equal(result.code, 1, result.all);
      assert.match(result.err, expected);
      assert.deepEqual(result.asked, []);
      assert.deepEqual(result.windows, []);
      assert.deepEqual(writes(result.calls), []);
    }
  });
}

test('--update-rule only shows a changed setting of a protection, and still asks', async () => {
  const { planned } = plannedWith((body) => (rule(body, 'pull_request').parameters.allowed_merge_methods = ['merge']));
  const result = await update({ planned, typed: 'no' });

  assert.match(result.out, /^different: .*allowed_merge_methods/m);
  assert.doesNotMatch(result.err, /refused/);
  assert.equal(result.asked.length, 1);
  assert.deepEqual(writes(result.calls), []);
});

const onlyOnGitHub = (result) => result.out.split('\n').filter((line) => line.startsWith('only on GitHub:'));
// The two settings that GitHub adds to the sample of its rule, in the order of its rule.
const added = [
  'only on GitHub: rules[required_status_checks].parameters.do_not_enforce_on_create: false',
  'only on GitHub: rules[pull_request].parameters.required_reviewers: []',
];

test('--update-rule shows each setting that only GitHub has, one line each, in the order of its rule', async () => {
  const table = tableWith((answered, remote) => (rule(remote, 'pull_request').parameters.example_setting = true));
  const result = await update({ table });

  assert.deepEqual(onlyOnGitHub(result), [
    ...added,
    'only on GitHub: rules[pull_request].parameters.example_setting: true',
  ]);
  const lines = result.out.split('\n');
  assert.ok(lines.findLastIndex((line) => line.startsWith('different:')) < lines.indexOf(added[0]), result.out);
});

test('--update-rule shows a setting of a protection that is planned with none', async () => {
  const table = tableWith((answered, remote) => (rule(remote, 'deletion').parameters = { example_name: 'made-up' }));
  const result = await update({ table });

  assert.deepEqual(onlyOnGitHub(result), [...added, 'only on GitHub: rules[deletion].parameters.example_name: "made-up"']);
});

test('--update-rule gives no such line for a setting that both have, or for a field outside the settings', async () => {
  const table = tableWith((answered, remote) => {
    rule(remote, 'pull_request').parameters.required_review_thread_resolution = false;
    rule(remote, 'pull_request').example_field = true;
    remote.example_field = true;
  });
  const result = await update({ table });

  assert.match(result.out, /^different: .*required_review_thread_resolution/m);
  assert.deepEqual(onlyOnGitHub(result), added);
});

test('--update-rule still asks nothing when only GitHub has a setting more', async () => {
  const result = await update({ planned: ruleset, typed: 'yes' });

  assert.deepEqual(onlyOnGitHub(result), added);
  assert.match(result.out, /already as planned/);
  assert.equal(result.code, 0, result.all);
  assert.deepEqual(result.asked, []);
  assert.deepEqual(writes(result.calls), []);
});

test('--update-rule shows no id and no line of its own inside such a setting', async () => {
  const table = tableWith((answered, remote) => {
    const { parameters } = rule(remote, 'pull_request');
    parameters.required_reviewers = [{ minimum_approvals: 1, reviewer: { id: 424242, type: 'Team' } }];
    parameters['example\n::error::made-up'] = { repository_id: 535353 };
  });
  const result = await update({ table });

  assert.doesNotMatch(result.all, /424242|535353|^::/m);
  assert.ok(
    onlyOnGitHub(result).includes(
      'only on GitHub: rules[pull_request].parameters.required_reviewers: ' +
        '[{"minimum_approvals":1,"reviewer":{"id":"(not shown)","type":"Team"}}]',
    ),
    result.out,
  );
});

const notRun = [
  ['no check run of that name', []],
  ['a run that is not completed', [checkRun(third.context, { status: 'in_progress', conclusion: null })]],
  ['a run of another app', [checkRun(third.context, { app: { id: 1 } })]],
  ['a run with no app', [checkRun(third.context, { app: null })]],
];

for (const [label, runs] of notRun) {
  test(`--update-rule refuses a new required check with ${label}`, async () => {
    const table = tableWith((answered) => (answered[runsPath] = runsPage([checkRun('gate result'), ...runs])));
    const result = await update({ table, typed: 'yes' });

    assert.equal(result.code, 1, result.all);
    assert.match(result.err, /refused: "made-up result" \(app 15368\) has no completed run on the newest commit of main/);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  });
}

test('--update-rule counts a run that failed, on any page of the list', async () => {
  const table = tableWith((answered) => {
    answered[runsPath] = runsPage([checkRun('gate result')], 2);
    answered[`${runsPath}&page=2`] = runsPage([checkRun(third.context, { conclusion: 'failure' })], 2);
  });
  const result = await update({ table });

  assert.ok(result.calls.some((call) => call.path === `${runsPath}&page=2`), result.all);
  assert.doesNotMatch(result.err, /no completed run/);
  assert.deepEqual(writes(result.calls), []);
});

const unreadable = [
  ['a list of rules that is refused', (table) => (table[rulesList] = { status: 403, body: { message: 'Forbidden' } }), /HTTP 403/],
  ['a rule whose bypass list is not shown', (table, remote) => delete remote.bypass_actors, /bypass_actors: not shown/],
  ['rules that are not a list', (table, remote) => (remote.rules = 'all'), /rules: a shape that is not known/],
  ['a rule with no type', (table, remote) => remote.rules.push({}), /rules: a shape that is not known/],
  ['a rule whose type is not a text', (table, remote) => remote.rules.push({ type: 5 }), /rules: a shape that is not known/],
  ['no list of rules inside', (table, remote) => delete remote.rules, /a shape that is not known/],
  [
    'a required check with no name',
    (table, remote) => checksOf(remote).push({ integration_id: 15368 }),
    /a shape that is not known/,
  ],
  ['a newest commit that is refused', (table) => (table[commitPath] = { status: 404, body: { message: 'Not Found' } }), /HTTP 404/],
  ['a newest commit with a strange id', (table) => (table[commitPath] = ok({ sha: '../../7' })), /newest commit of main/],
  ['check runs that are not a list', (table) => (table[runsPath] = ok({ total_count: 1, check_runs: 'all' })), /check runs/],
  ['check runs with no count', (table) => (table[runsPath] = ok({ check_runs: [] })), /check runs/],
  ['check runs that are refused', (table) => (table[runsPath] = { status: 500, body: undefined }), /HTTP 500/],
];

for (const [label, change, expected] of unreadable) {
  test(`--update-rule ends with 2 for ${label}`, async () => {
    const result = await update({ table: tableWith(change), typed: 'yes' });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, expected);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  });
}

test('--update-rule ends with 2 for a planned rule with no text as type', async () => {
  for (const entry of [{}, { type: 5 }]) {
    const result = await update({ ...plannedWith((body) => body.rules.push(entry)), typed: 'yes' });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /rules: a shape that is not known/);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  }
});

test('--update-rule prints no owner or repo name', async () => {
  const result = await update();

  assert.match(result.out, /required check/);
  assert.doesNotMatch(result.all, /example-owner|example-repo/);
});

// The rule of GitHub with the third check, as it reads after the change.
const remoteWithThird = () => changedRule(remoteRuleset(), (body) => checksOf(body).push(third));

const ruleInTurn = (...rules) => tableWith((table) => (table[rulePath] = rules));
const putRefused = (answer) => fakeGitHub(ruleInTurn(ok(remoteRuleset())), { [`PUT ${rulePath}`]: answer });

test('--update-rule changes the rule with one call after a typed yes, and reads it back', async () => {
  const table = ruleInTurn(ok(remoteRuleset()), ok(remoteRuleset()), ok(remoteWithThird()));
  const result = await update({ table, typed: 'yes' });
  const get = (path) => ({ method: 'GET', path, body: undefined });

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(result.asked, ['Type yes to change the rule on main: ']);
  const files = [get(commitPath), ...updateFiles.map((path) => get(filePath(path)))];
  assert.deepEqual(result.calls, [
    ...files,
    get(rulesList),
    get(rulePath),
    get(commitPath),
    get(runsPath),
    ...files,
    get(rulesList),
    get(rulePath),
    get(commitPath),
    get(runsPath),
    { method: 'PUT', path: rulePath, body: withThird },
    get(rulesList),
    get(rulePath),
  ]);
  // The question comes after the rules are shown and before anything is read again.
  assert.equal(result.askedAt, 10);
  assert.match(result.out, /changed/);
});

const notYes = [
  ['y', 'y'],
  ['Yes please', 'Yes please'],
  ['an empty answer', ''],
  ['YES', 'YES'],
  ['yes with a space', 'yes '],
  ['a closed input', null],
  ['a question that is aborted', Object.assign(new Error('closed'), { name: 'AbortError' })],
];

for (const [label, typed] of notYes) {
  test(`--update-rule takes ${label} as no, and sends nothing`, async () => {
    const result = await update({ typed });

    assert.equal(result.code, 1, result.all);
    assert.equal(result.asked.length, 1);
    assert.match(result.err, /not changed/);
    assert.deepEqual(writes(result.calls), []);
  });
}

test('--update-rule without a terminal ends with 2 before the question', async () => {
  for (const isTerminal of [false, null, 'yes']) {
    const result = await update({ typed: 'yes', isTerminal });

    assert.equal(result.code, 2, result.all);
    assert.match(result.out, /planned: required check "made-up result"/);
    assert.match(result.err, /not changed: .*terminal/);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  }
});

test('--update-rule sends nothing when the rule changed while the question was open', async () => {
  const altered = changedRule(remoteRuleset(), (body) => (rule(body, 'pull_request').parameters.required_approving_review_count = 1));
  const one = ok([{ id: 7, name: 'Protect main' }]);
  for (const table of [
    ruleInTurn(ok(remoteRuleset()), ok(altered)),
    tableWith((answered) => (answered[rulesList] = [one, ok([...one.body, { id: 8, name: 'Another' }])])),
    tableWith((answered) => (answered[rulesList] = [one, ok([])])),
  ]) {
    const result = await update({ table, typed: 'yes' });

    assert.equal(result.code, 1, result.all);
    assert.match(result.err, /not changed: .*while the question was open/);
    assert.deepEqual(writes(result.calls), []);
  }
});

test('--update-rule sends nothing when the rule cannot be read again', async () => {
  const table = ruleInTurn(ok(remoteRuleset()), { status: 403, body: { message: 'Forbidden' } });
  const result = await update({ table, typed: 'yes' });

  assert.equal(result.code, 2, result.all);
  assert.match(result.err, /HTTP 403/);
  assert.deepEqual(writes(result.calls), []);
});

test('--update-rule ends with 1 when GitHub refuses the change, and quotes its answer', async () => {
  const github = putRefused({ status: 422, body: { message: 'Validation Failed', errors: ['no\n::warning::planted'] } });
  const result = await update({ github, typed: 'yes' });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /refused: HTTP 422 "Validation Failed"/);
  assert.doesNotMatch(result.all, /^::/m);
  assert.equal(result.calls.at(-1).method, 'PUT');
});

test('--update-rule says that the rule may have changed when no answer comes back', async () => {
  for (const answer of [new Error('gh did not finish its call'), { status: 401, body: { message: 'Bad credentials' } }]) {
    const result = await update({ github: putRefused(answer), typed: 'yes' });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /may have changed.*--check/);
    assert.equal(result.calls.at(-1).method, 'PUT');
  }
});

test('--update-rule ends with 1 when the rule it reads back is not the planned one', async () => {
  const result = await update({ table: ruleInTurn(ok(remoteRuleset())), typed: 'yes' });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /different: .*missing "made-up result"/);
  assert.equal(writes(result.calls).length, 1);
});

test('--update-rule ends with 2 when the rule cannot be read back', async () => {
  const table = ruleInTurn(ok(remoteRuleset()), ok(remoteRuleset()), { status: 500, body: undefined });
  const result = await update({ table, typed: 'yes' });

  assert.equal(result.code, 2, result.all);
  assert.match(result.err, /could not be read back.*HTTP 500/);
  assert.equal(writes(result.calls).length, 1);
});

test('--apply still leaves a rule that exists and lacks a check', () => {
  const table = answers();
  checksOf(table[rulePath].body).pop();
  const result = tool(['--apply'], { github: fakeGitHub(table) });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /a rule of this name exists and differs\. It was not changed/);
  assert.ok(!writes(result.calls).some((call) => call.path.includes('rulesets')));
});

test('D-139: while GitHub has only two checks, --check names codeql result and --apply leaves the rule', () => {
  const table = answers();
  const remote = table[rulePath].body;
  const two = checksOf(remote).filter((entry) => entry.context !== 'codeql result');
  rule(remote, 'required_status_checks').parameters.required_status_checks = two;
  const check = tool(['--check'], { github: fakeGitHub(table) });
  const apply = tool(['--apply'], { github: fakeGitHub(table) });

  assert.equal(check.code, 1, check.all);
  assert.match(check.all, /required_status_checks: missing "codeql result"/);
  assert.equal(apply.code, 1, apply.all);
  assert.match(apply.err, /a rule of this name exists and differs\. It was not changed/);
  assert.ok(!writes(apply.calls).some((call) => call.path.includes('rulesets')));
});

test('the plan names --update-rule', () => {
  assert.match(tool([]).out, /--update-rule changes a rule that exists, after a yes/);
});

// Answers gh from a table and the window with no, on top of the guard, so neither real program starts.
// Any call that writes ends the process with 98.
const standInSource = (table) => `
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
    const [method, path] = [args[5], args[6]];
    if (method !== 'GET' || !Object.hasOwn(table, path)) process.exit(98);
    return { status: 0, stdout: 'HTTP/2.0 200 OK\\r\\n\\r\\n' + JSON.stringify(table[path].body), stderr: '' };
  };
  syncBuiltinESMExports();
`;

// The table is too long for a command line, so the stand-in is a file.
async function standIn(t, table) {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-stand-in-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, 'stand-in.mjs');
  await writeFile(file, standInSource(table));
  return pathToFileURL(file).href;
}

// A rule table for the copied command: main holds the files of this checkout.
// GitHub lacks one check by name, so this holds when the planned file gets more.
const commandTable = (change = () => {}) =>
  tableWith((table, remote) => {
    const list = checksOf(remote);
    list.splice(list.findIndex((entry) => entry.context === 'hygiene'), 1);
    Object.assign(table, filesOnMain((path) => readFileSync(new URL(`../../${path}`, import.meta.url))));
    change(table);
  });

test('D-235: the command refuses a file that is not the one on main, with no window and no question', async (t) => {
  const changedPath = 'tools/repo-settings/ruleset.json';
  const table = commandTable((answered) => (answered[filePath(changedPath)] = fileAnswer('{}\n')));
  const result = await command(t, ['--update-rule'], address, await standIn(t, table));

  assert.equal(result.code, 1, `${result.out}\n${result.err}`);
  assert.match(result.err, new RegExp(`refused: the file "${changedPath}" differs from the one on main`));
  assert.doesNotMatch(result.out, /A WINDOW|required check/);
});

test('D-224: the command shows the rules and asks in a window on Windows, and at a terminal elsewhere', async (t) => {
  const table = commandTable();
  const result = await command(t, ['--update-rule'], address, await standIn(t, table));

  assert.match(result.out, /planned: required check "hygiene"/, result.err);
  assert.doesNotMatch(result.out, /Type yes/);
  if (process.platform === 'win32') {
    assert.equal(result.code, 1, `${result.out}\n${result.err}`);
    assert.match(result.out, /^A WINDOW WITH Change the rule$/m);
    assert.match(result.err, /not changed: Change the rule was not clicked/);
  } else {
    assert.equal(result.code, 2, `${result.out}\n${result.err}`);
    assert.doesNotMatch(result.out, /A WINDOW/);
    assert.match(result.err, /not changed: .*terminal/);
  }
});

const clickedChange = { clicked: true, problem: null };

test('D-224: with a window, one click changes the rule, with no terminal and nothing typed', async () => {
  const table = ruleInTurn(ok(remoteRuleset()), ok(remoteRuleset()), ok(remoteWithThird()));
  const result = await update({ table, click: clickedChange, isTerminal: false });

  assert.equal(result.code, 0, result.all);
  assert.deepEqual(result.asked, []);
  assert.equal(result.windows.length, 1);
  // The window comes after the rules are shown and before anything is read again.
  assert.equal(result.windowAt, 10);
  assert.deepEqual(writes(result.calls), [{ method: 'PUT', path: rulePath, body: withThird }]);
});

test('D-224: the window shows the old and the new rule as printed', async () => {
  const result = await update({ click: { clicked: false, problem: null } });
  const [{ title, lines, button }] = result.windows;

  assert.equal(title, 'Change the rule on main');
  assert.equal(button, 'Change the rule');
  assert.deepEqual(lines, result.shownAtWindow);
  assert.ok(lines.includes('on GitHub: required check "hygiene" (app 15368)'), result.out);
  assert.ok(lines.includes('planned: required check "made-up result" (app 15368)'), result.out);
  assert.ok(lines.some((line) => line.startsWith('different: ')), result.out);
  assert.ok(lines.includes(added[0]), result.out);
});

test('D-224: hidden characters are escaped in the lines, the window and the errors', async () => {
  const table = tableWith((answered, remote) => (rule(remote, 'pull_request').parameters.example_setting = 'a\u202eb\u009b'));
  const shown = await update({ table, click: { clicked: false, problem: null } });
  const refused = await update({ table: tableWith((answered, remote) => remote.rules.push({ type: 'x\u202ey' })) });
  const line = 'only on GitHub: rules[pull_request].parameters.example_setting: "a\\u202eb\\u009b"';

  assert.ok(shown.out.split('\n').includes(line), shown.out);
  assert.ok(shown.windows[0].lines.includes(line), shown.out);
  assert.match(refused.err, /drops the protection "x\\u202ey"/);
  assert.doesNotMatch(shown.all + refused.all, /[\u202e\u009b]/);
});

for (const [label, click] of [
  ['Cancel', { clicked: false, problem: null }],
  ['a text in place of true', { clicked: 'yes', problem: null }],
  ['an answer with nothing in it', {}],
]) {
  test(`D-224: --update-rule takes ${label} from the window as no, and sends nothing`, async () => {
    const result = await update({ click });

    assert.equal(result.code, 1, result.all);
    assert.equal(result.err, 'not changed: Change the rule was not clicked');
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  });
}

for (const [label, click] of [
  ['a window that could not open', { clicked: false, problem: 'made-up problem' }],
  ['a problem beside a click', { clicked: true, problem: 'made-up problem' }],
  ['a window that throws', new Error('made-up problem')],
]) {
  test(`D-224: --update-rule ends with 2 for ${label}, and sends nothing`, async () => {
    const result = await update({ click });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /made-up problem/);
    assert.equal(result.windows.length, 1);
    assert.deepEqual(result.asked, []);
    assert.deepEqual(writes(result.calls), []);
  });
}

test('D-224: no window opens when the rule is already as planned', async () => {
  const result = await update({ planned: ruleset, click: clickedChange });

  assert.equal(result.code, 0, result.all);
  assert.match(result.out, /already as planned/);
  assert.deepEqual(result.windows, []);
});

test('D-224: a rule that changed while the window was open is not changed', async () => {
  const altered = changedRule(remoteRuleset(), (body) => (rule(body, 'pull_request').parameters.required_approving_review_count = 1));
  const result = await update({ table: ruleInTurn(ok(remoteRuleset()), ok(altered)), click: clickedChange });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, /not changed: .*while the question was open/);
  assert.deepEqual(writes(result.calls), []);
});

// The two ways to say yes.
const ways = [
  ['a typed yes', { typed: 'yes' }],
  ['a click', { click: clickedChange }],
];
// The questions and windows of one run.
const timesAsked = ({ asked, windows }) => asked.length + windows.length;
// What main shows while the question is open, after a first answer that was fine.
const laterOnMain = [
  [
    'the added check has no run on the newest commit',
    (table) => (table[runsPath] = [table[runsPath], runsPage([checkRun('gate result')])]),
    1,
    /refused: "made-up result" \(app 15368\) has no completed run on the newest commit of main/,
  ],
  // main is read for the files and for the check runs, before the question and after it.
  ...[
    ['the newest commit cannot be read for the files', 2],
    ['the newest commit cannot be read for the check runs', 3],
  ].map(([label, fine]) => [
    label,
    (table) => (table[commitPath] = [...Array(fine).fill(table[commitPath]), { status: 404, body: { message: 'Not Found' } }]),
    2,
    /could not run: HTTP 404/,
  ]),
];

for (const [how, way] of ways) {
  for (const [label, change, code, message] of laterOnMain) {
    test(`--update-rule judges again after ${how}, and sends nothing when ${label}`, async () => {
      const result = await update({ table: tableWith(change), ...way });

      assert.equal(result.code, code, result.all);
      assert.match(result.err, message);
      assert.equal(timesAsked(result), 1);
      assert.deepEqual(writes(result.calls), []);
    });
  }

  test(`--update-rule judges again after ${how} without printing the rules twice`, async () => {
    const table = ruleInTurn(ok(remoteRuleset()), ok(remoteRuleset()), ok(remoteWithThird()));
    const result = await update({ table, ...way });

    assert.equal(result.code, 0, result.all);
    assert.equal(result.calls.filter((call) => call.path === runsPath).length, 2);
    const lines = result.out.split('\n');
    assert.equal(lines.filter((line) => line.startsWith('The rule "Protect main"')).length, 1, result.out);
    assert.equal(lines.filter((line) => line.startsWith('on GitHub: required check "hygiene"')).length, 1, result.out);
  });
}

const refusedFile = (path, why) => new RegExp(`^refused: the file "${path}" ${why}`, 'm');
const differs = 'differs from the one on main, or is not there';
const notCompared = 'could not be compared with main';
const nothingChanged = /^nothing was changed\. Switch to main, get its newest state, and run this again\.$/m;

// Refused before anything was shown, asked or read of the rule.
function assertNothingAsked(result) {
  assert.equal(timesAsked(result), 0, result.all);
  assert.equal(result.out, '');
  assert.match(result.err, nothingChanged);
  assert.ok(!result.calls.some((call) => call.path.includes('rulesets')), result.all);
  assert.deepEqual(writes(result.calls), []);
}

test('D-235: a file that differs from main, or is not there, is refused by name before any question', async () => {
  for (const path of updateFiles) {
    for (const answer of [fileAnswer(`${fileText(path)}// newer\n`), { status: 404, body: { message: 'Not Found' } }]) {
      // With a window, at a terminal, and with neither.
      for (const way of [{ click: clickedChange }, { typed: 'yes' }, { isTerminal: false }]) {
        const result = await update({ table: tableWith((table) => (table[filePath(path)] = answer)), ...way });

        assert.equal(result.code, 1, result.all);
        assert.match(result.err, refusedFile(path, differs));
        assert.equal(result.err.split('\n').length, 2, result.err);
        assertNothingAsked(result);
      }
    }
  }
});

test('D-235: the files are compared byte for byte, and each one that differs is named', async () => {
  const otherLineEnds = (path) => Buffer.from(fileText(path).replaceAll('\n', '\r\n'));
  const result = await update({ localFile: otherLineEnds, click: clickedChange });

  assert.equal(result.code, 1, result.all);
  for (const path of updateFiles) assert.match(result.err, refusedFile(path, differs));
  assertNothingAsked(result);
});

test('D-235: a file that cannot be compared is refused by name with 2, before any question', async () => {
  const path = 'tools/ask-window/ask-window.ps1';
  const answered = [
    { status: 500, body: undefined },
    { status: 403, body: { message: 'Forbidden' } },
    { status: 401, body: { message: 'Bad credentials' } },
    new Error('gh did not finish its call'),
    ok({ type: 'file', encoding: 'none', content: '' }),
    ok({ type: 'file', encoding: 'base64' }),
    ok([]),
    ok(undefined),
  ];
  const gone = (name) => {
    if (name === path) throw Object.assign(new Error('a made-up local path'), { code: 'ENOENT' });
    return onDisk(name);
  };
  const cases = [...answered.map((answer) => ({ table: tableWith((table) => (table[filePath(path)] = answer)) })), { localFile: gone }];

  for (const options of cases) {
    const result = await update({ ...options, click: clickedChange });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, refusedFile(path, notCompared));
    assert.doesNotMatch(result.all, /made-up local path/);
    assertNothingAsked(result);
  }
});

test('D-235: a newest commit of main that cannot be read stops the run before any question', async () => {
  for (const answer of [{ status: 404, body: { message: 'Not Found' } }, ok({ sha: 'main' }), ok({}), ok(undefined)]) {
    const result = await update({ table: tableWith((table) => (table[commitPath] = answer)), click: clickedChange });

    assert.equal(result.code, 2, result.all);
    assert.match(result.err, /could not run: /);
    assert.equal(timesAsked(result), 0, result.all);
    assert.deepEqual(result.calls.map((call) => call.path), [commitPath]);
  }
});

for (const [how, way] of ways) {
  test(`D-235: the files are compared again after ${how}, on disk and on main`, async () => {
    const path = 'tools/repo-settings/settings.json';
    const onMain = tableWith((table) => (table[filePath(path)] = [table[filePath(path)], fileAnswer('[]\n')]));
    let reads = 0;
    const onDiskLater = (name) => (name === path && ++reads > 1 ? Buffer.from('[]\n') : onDisk(name));

    for (const options of [{ table: onMain }, { localFile: onDiskLater }]) {
      const result = await update({ ...options, ...way });

      assert.equal(result.code, 1, result.all);
      assert.match(result.err, refusedFile(path, differs));
      assert.match(result.err, nothingChanged);
      assert.equal(timesAsked(result), 1);
      assert.deepEqual(writes(result.calls), []);
    }
  });
}

test('D-235: each comparison reads every file at the newest commit of main', async () => {
  const next = 'b'.repeat(40);
  // main gets a new commit, with other settings, while the window is open.
  const table = tableWith((answered) => {
    answered[commitPath] = [answered[commitPath], answered[commitPath], ok({ sha: next })];
    Object.assign(answered, filesOnMain((path) => (path.endsWith('settings.json') ? '[]\n' : fileText(path)), next));
  });
  const result = await update({ table, click: clickedChange });

  assert.equal(result.code, 1, result.all);
  assert.match(result.err, refusedFile('tools/repo-settings/settings.json', differs));
  assert.deepEqual(
    result.calls.filter((call) => call.path.includes('/contents/')).map((call) => [call.method, call.path]),
    [mainCommit, next].flatMap((commit) => updateFiles.map((path) => ['GET', filePath(path, commit)])),
  );
  assert.deepEqual(writes(result.calls), []);
});

test('D-235: --plan, --apply and --check read no file of main', () => {
  for (const args of [[], ['--plan'], ['--apply'], ['--check']]) {
    const result = tool(args);

    assert.equal(result.code, 0, result.all);
    assert.ok(!result.calls.some((call) => call.path.includes('/contents/')), result.all);
  }
});

// Each file of this repo that a start of the script loads, reads or starts, by the lines that name it.
function usedFiles(start) {
  const top = new URL('../../', import.meta.url);
  const found = new Set([start]);
  for (const path of found) {
    if (!path.endsWith('.mjs')) continue;
    const at = new URL(path, top);
    const source = readFileSync(at, 'utf8');
    const named = [
      ...source.matchAll(/^(?:import|export)\s+(?:[\w*{},\s]+?\s+from\s+)?'(\.[^']*)';/gm),
      ...source.matchAll(/new URL\('(\.[^']*)', import\.meta\.url\)/g),
      ...source.matchAll(/\bplanned\('([^']+)'\)/g),
    ];
    for (const [, from] of named) if (from !== '.') found.add(new URL(from, at).href.slice(top.href.length));
    assert.doesNotMatch(source, /\bimport\(|\brequire\(/, path);
  }
  return [...found].sort();
}

test('D-235: the compared files are all that the script loads, reads or starts from this repo', () => {
  const source = readFileSync(script, 'utf8');

  assert.deepEqual(usedFiles('tools/repo-settings/repo-settings.mjs'), updateFiles);
  assert.deepEqual([...(settingsScript.updateFiles ?? [])].sort(), updateFiles);
  // A new way to read a file has to be named in the lines above too.
  assert.equal(source.match(/readFileSync\(/g).length, 2, 'planned and ownFile');
  assert.equal(typeof settingsScript.ownFile, 'function');
  for (const path of updateFiles) {
    assert.deepEqual(settingsScript.ownFile(path), readFileSync(new URL(`../../${path}`, import.meta.url)), path);
  }
});
