// Merges one pull request into main, only after the owner says yes (D-118, D-224).
// It shows the pull request, asks, reads everything again and squashes
// exactly the commit that was checked, under the title that was shown.
// On Windows it asks in a window with two buttons. A session may start the script, but never clicks.
// Elsewhere only the owner runs it, at a terminal, and types the pull request number.
// It compares its rule files with those on main. That finds changed rules and an old checkout,
// but it cannot stop a branch that changes this script, so run it from an up to date main.
// Usage: node tools/merge/merge-pull-request.mjs <number>
// Exit codes: 0 merged, 1 refused, 2 could not run or could not read.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { askWindow, oneLine } from '../ask-window/ask-window.mjs';
import { ghClient, originRepo, readOrigin } from '../repo-settings/repo-settings.mjs';
import { commitsByOthers, isDependabot, newestChecks, refusals } from './merge-rules.mjs';

const query = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      number title body isDraft state baseRefName headRefOid headRefName isCrossRepository
      author { __typename login ... on Bot { databaseId } }
      commits(last: 1) {
        nodes {
          commit {
            oid
            statusCheckRollup {
              contexts(first: 100, after: $after) {
                pageInfo { hasNextPage endCursor }
                nodes {
                  __typename
                  ... on CheckRun {
                    databaseId name status conclusion startedAt completedAt
                    checkSuite { app { databaseId } workflowRun { databaseId event workflow { resourcePath } } }
                  }
                  ... on StatusContext { context state createdAt }
                }
              }
            }
          }
        }
      }
    }
  }
}`;

// Every file of this repo that the script loads or starts. Each has to be the one on main (D-211).
export const ruleFiles = [
  'tools/ask-window/ask-window.mjs',
  'tools/ask-window/ask-window.ps1',
  'tools/gates/comments.mjs',
  'tools/merge/merge-pull-request.mjs',
  'tools/merge/merge-rules.mjs',
  'tools/repo-settings/repo-settings.mjs',
];

// A file of the repo that holds this script, by its path from the top folder.
export const ownFile = (path) => readFileSync(new URL(`../../${path}`, import.meta.url));

// What is not fully understood stops everything, so it can never lead to a merge.
function known(fits, what) {
  if (!fits) throw new Error(`GitHub's answer has a shape that is not known: ${what}`);
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const isTextOrNull = (value) => value === null || isText(value);
const isFlag = (value) => typeof value === 'boolean';
const isId = (value) => Number.isSafeInteger(value);
const isCommit = (value) => isText(value) && /^[0-9a-f]{40}$/.test(value);
// A deleted account has no author.
const isAuthor = (value) =>
  value === null ||
  (isText(value?.__typename) && isText(value.login) && (value.__typename !== 'Bot' || isId(value.databaseId)));
// Checks of other apps have no workflow run.
const isApp = (value) => value === null || isId(value?.databaseId);
const isRun = (value) =>
  value === null || (isId(value?.databaseId) && isText(value.event) && isText(value.workflow?.resourcePath));

const pullShape = {
  number: isId,
  title: isText,
  body: isText,
  isDraft: isFlag,
  state: isText,
  baseRefName: isText,
  headRefOid: isCommit,
  headRefName: isText,
  isCrossRepository: isFlag,
  author: isAuthor,
};
const checkShapes = {
  CheckRun: {
    databaseId: isId,
    name: isText,
    status: isText,
    conclusion: isTextOrNull,
    startedAt: isTextOrNull,
    completedAt: isTextOrNull,
    checkSuite: (value) => isObject(value) && isApp(value.app) && isRun(value.workflowRun),
  },
  StatusContext: { context: isText, state: isText, createdAt: isText },
};
// A commit may belong to no account.
const isAccount = (value) => value === null || isId(value?.id);
const commitShape = {
  sha: isCommit,
  commit: (value) => isText(value?.message) && isFlag(value.verification?.verified),
  author: isAccount,
  committer: isAccount,
};

function fields(value, shape, where) {
  known(isObject(value), where);
  for (const [name, fits] of Object.entries(shape)) known(fits(value[name]), `${where}.${name}`);
}

function bodyOf(answer) {
  if (answer.status === 401) throw new Error('gh is not signed in to GitHub (HTTP 401)');
  if (answer.status !== 200) {
    throw new Error(`GitHub answered HTTP ${answer.status} ${JSON.stringify(answer.body?.message ?? '')}`);
  }
  return answer.body;
}

const answerOf = (gh, method, path, body) => bodyOf(gh(method, path, body));

// One page of checks, with the pull request as it was when the page was read.
function readPage(gh, variables) {
  const body = answerOf(gh, 'POST', 'graphql', { query, variables });
  // GraphQL answers 200 even when something went wrong.
  if (body?.errors !== undefined) throw new Error(`GitHub reports errors: ${JSON.stringify(body.errors)}`);
  const found = body?.data?.repository?.pullRequest;
  fields(found, pullShape, 'the pull request');
  known(found.number === variables.number, 'another pull request number');
  const { commits, ...pull } = found;
  const last = commits?.nodes?.[0]?.commit;
  known(last?.oid === pull.headRefOid, 'the checks are not those of the head commit');
  // Null is GitHub's word for a commit with no checks. A later page without checks means some got lost.
  const first = variables.after === null;
  if (last.statusCheckRollup === null) {
    known(first, 'no checks on a later page');
    return { pull, contexts: [], next: null };
  }
  const contexts = last.statusCheckRollup?.contexts;
  const { hasNextPage, endCursor } = contexts?.pageInfo ?? {};
  known(Array.isArray(contexts?.nodes) && isFlag(hasNextPage), 'the list of checks');
  known(first || contexts.nodes.length > 0, 'no checks on a later page');
  for (const context of contexts.nodes) {
    const type = context?.__typename;
    known(Object.hasOwn(checkShapes, type), `a check of type ${JSON.stringify(type ?? '')}`);
    fields(context, checkShapes[type], `a ${type}`);
  }
  known(!hasNextPage || (isText(endCursor) && endCursor !== ''), 'more checks, but no cursor');
  return { pull, contexts: contexts.nodes, next: hasNextPage ? endCursor : null };
}

function readChecks(gh, variables) {
  let page = readPage(gh, { ...variables, after: null });
  const { pull } = page;
  const contexts = [...page.contexts];
  const cursors = new Set();
  while (page.next !== null) {
    known(!cursors.has(page.next), 'the same page of checks again');
    cursors.add(page.next);
    page = readPage(gh, { ...variables, after: page.next });
    known(page.pull.headRefOid === pull.headRefOid, 'the commit changed while the checks were read');
    contexts.push(...page.contexts);
  }
  return { pull, contexts };
}

// Every page of a REST list. `address` ends where the page is named.
function readList(gh, address, shape, one, many) {
  const all = [];
  for (let page = 1; ; page += 1) {
    const list = answerOf(gh, 'GET', `${address}per_page=100&page=${page}`);
    known(Array.isArray(list), `the list of ${many}`);
    for (const entry of list) fields(entry, shape, one);
    all.push(...list);
    if (list.length < 100) return all;
  }
}

// The REST list is used, because it names the account of a bot.
const readCommits = (gh, repo, number) =>
  readList(gh, `repos/${repo}/pulls/${number}/commits?`, commitShape, 'a commit', 'commits');

const openShape = { number: isId, head: (value) => isCommit(value?.sha) };

// The numbers of the other open pull requests with the same last commit (D-214).
function readSameCommit(gh, repo, { number, state, headRefOid }) {
  const address = `repos/${repo}/pulls?state=open&`;
  const open = readList(gh, address, openShape, 'an open pull request', 'open pull requests');
  // Without this one the list is not whole. A pull request that is not open is refused for that.
  known(state !== 'OPEN' || open.some((entry) => entry.number === number), 'open pull requests without this one');
  const same = open.filter((entry) => entry.number !== number && entry.head.sha === headRefOid);
  return [...new Set(same.map((entry) => entry.number))];
}

// Whether the file on disk is byte for byte the one at `ref`.
function sameFile(gh, repo, path, ref, localFile) {
  const answer = gh('GET', `repos/${repo}/contents/${path}?ref=${ref}`);
  // Only this answer says that the file is not there.
  if (answer.status === 404) return false;
  const file = bodyOf(answer);
  known(file?.encoding === 'base64' && isText(file.content), `the file ${path}`);
  return Buffer.from(file.content, 'base64').equals(localFile(path));
}

// A main that has no merge script yet has no rules to compare with, so those of the commit count (D-211).
function compareRules(gh, repo, commit, localFile) {
  const tools = answerOf(gh, 'GET', `repos/${repo}/contents/tools?ref=main`);
  known(Array.isArray(tools) && tools.every((entry) => isText(entry?.name)), 'the folder tools on main');
  const comparedWithMain = tools.some((entry) => entry.name === 'merge');
  const ref = comparedWithMain ? 'main' : commit;
  return { comparedWithMain, different: ruleFiles.filter((path) => !sameFile(gh, repo, path, ref, localFile)) };
}

// Returns what `refusals` takes. It only reads. `localFile` reads a file by its path in this repo.
export function readPull(gh, repo, number, localFile) {
  const [owner, name] = repo.split('/');
  const { pull, contexts } = readChecks(gh, { owner, name, number });
  const comparison = answerOf(gh, 'GET', `repos/${repo}/compare/main...${pull.headRefOid}`);
  known(isId(comparison?.behind_by), 'the comparison with main');
  const commits = readCommits(gh, repo, number);
  const rules = compareRules(gh, repo, pull.headRefOid, localFile);
  const sameCommit = readSameCommit(gh, repo, pull);
  return { pull, contexts, behindBy: comparison.behind_by, now: Date.now(), commits, rules, sameCommit };
}

function numberFrom(args) {
  const [text, ...rest] = args;
  if (rest.length > 0 || !/^[1-9]\d*$/.test(text ?? '') || !isId(Number(text))) {
    throw new Error('give one pull request number and nothing else');
  }
  return Number(text);
}

// Text from GitHub is quoted, so it cannot fake a line of this script.
const quoted = (value) => JSON.stringify(value);

function checkLine(context) {
  if (context.__typename === 'StatusContext') {
    return `  ${quoted(context.context)}: ${quoted(context.state)}, set ${quoted(context.createdAt)}`;
  }
  const finished = context.completedAt === null ? 'not finished' : `finished ${quoted(context.completedAt)}`;
  return `  ${quoted(context.name)}: ${quoted(context.conclusion ?? context.status)}, ${finished}`;
}

// The title of the commit on main, in the form that GitHub uses (D-209).
const subjectOf = ({ number, title }) => `${title} (#${number})`;

function show({ pull, contexts, commits, rules }, say) {
  if (!rules.comparedWithMain) {
    say('main has no merge script yet, so the rule files were compared with those at the commit of this pull request.');
  }
  say(`Pull request #${pull.number}`);
  say(`Title: ${quoted(pull.title)}`);
  say(`Merges as: ${quoted(subjectOf(pull))}`);
  say(`Commit: ${pull.headRefOid}`);
  say('Checks:');
  for (const context of newestChecks(contexts)) say(checkLine(context));
  if (isDependabot(pull)) showOthers(commitsByOthers({ pull, commits }), say);
}

function showOthers({ others, sure }, say) {
  if (others.length > 0) say('Commits by someone else than Dependabot:');
  for (const { sha, commit } of others) say(`  ${sha} ${quoted(commit.message.split(/\r?\n/)[0])}`);
  if (!sure) say("It is not sure that all commits are Dependabot's own, so all seven boxes are needed.");
  else if (others.length > 0) say('All seven boxes are needed.');
}

// `gh api` cannot do this one, so it has its own function, as careful as ghClient.
export function ghMerge(execute) {
  return ({ repo, number, commit, subject }) => {
    // Windows looks for gh in the starting folder first, so that folder is a new one.
    const folder = mkdtempSync(join(tmpdir(), 'olmcp-gh-'));
    try {
      const args = ['pr', 'merge', String(number), '--squash', '--match-head-commit', commit, '--repo', repo];
      // An empty body leaves out the messages of the single commits.
      args.push('--subject', subject, '--body', '');
      return execute('gh', args, {
        cwd: folder,
        // The same host that was read.
        env: { ...process.env, GH_HOST: 'github.com' },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 120_000,
      });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  };
}

function mergeCommit(merge, what, say, warn) {
  let result;
  try {
    result = merge(what);
  } catch (problem) {
    result = { error: problem };
  }
  if (result.error || result.status !== 0) {
    const why = quoted(result.error?.message ?? result.stderr ?? '');
    warn(`gh pr merge failed, so nothing may have been merged. Look at the pull request on GitHub: ${why}`);
    return 2;
  }
  say(`Merged pull request #${what.number} at commit ${what.commit}`);
  return 0;
}

// The owner's yes: a click in the window where there is one, else the typed number. Nothing else counts.
// Gives the exit code of a no, or nothing after a yes.
async function ownersNo({ number, shown, window, ask, warn }) {
  if (window) {
    const { clicked, problem } = window({ title: `Merge pull request #${number}`, lines: shown, button: 'Merge' });
    if (problem) {
      warn(`not merged: the window gave no answer: ${problem}`);
      return 2;
    }
    if (clicked === true) return undefined;
    warn('not merged: Merge was not clicked');
    return 1;
  }
  // A closed input is not the number either.
  const typed = await ask('Type the pull request number to merge: ').catch(() => null);
  if (typed === String(number)) return undefined;
  warn(`not merged: the number ${number} was not typed`);
  return 1;
}

// Everything from outside is passed in, so that a test never waits for anyone.
export async function run(args, { gh, merge, origin, ask, window, isTerminal, now, localFile, log, error }) {
  // What was printed is what the window shows.
  const shown = [];
  const say = (line) => {
    shown.push(oneLine(line));
    log(shown.at(-1));
  };
  const warn = (line) => error(oneLine(line));
  const refused = (problems) => {
    for (const problem of problems) warn(`refused: ${problem}`);
    return problems.length > 0;
  };
  try {
    const number = numberFrom(args);
    const repo = originRepo(origin());
    const seen = readPull(gh, repo, number, localFile);
    show(seen, say);
    const blocked = refused(refusals({ ...seen, now: now() }));
    // Without a window and without a terminal nothing is asked, so nothing can merge unattended.
    if (!window && isTerminal !== true) {
      warn('not merged: the number is typed at a terminal, and the input or the output is not one');
      return 2;
    }
    if (blocked) return 1;

    const no = await ownersNo({ number, shown: [...shown], window, ask, warn });
    if (no !== undefined) return no;

    // Time has passed, so everything is read and judged again.
    const again = readPull(gh, repo, number, localFile);
    const commit = seen.pull.headRefOid;
    if (again.pull.headRefOid !== commit) {
      warn(`not merged: the pull request has another commit now: ${again.pull.headRefOid}`);
      return 1;
    }
    if (again.pull.title !== seen.pull.title) {
      warn(`not merged: the pull request has another title now: ${quoted(again.pull.title)}`);
      return 1;
    }
    if (refused(refusals({ ...again, now: now() }))) return 1;

    return mergeCommit(merge, { repo, number, commit, subject: subjectOf(seen.pull) }, say, warn);
  } catch (problem) {
    warn(`the merge script could not run, and nothing was merged: ${problem.message}`);
    return 2;
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = await run(process.argv.slice(2), {
    gh: ghClient(spawnSync),
    merge: ghMerge(spawnSync),
    origin: () => readOrigin(folder),
    // A closed input never answers the question, so the close itself ends the wait.
    ask: (question) =>
      new Promise((resolve) => {
        const lines = createInterface({ input: process.stdin, output: process.stdout });
        lines.once('close', () => resolve(null));
        lines.question(question).then(
          (answer) => {
            resolve(answer);
            lines.close();
          },
          () => resolve(null),
        );
      }),
    window: process.platform === 'win32' ? askWindow(spawnSync) : undefined,
    isTerminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    now: Date.now,
    localFile: ownFile,
    log: console.log,
    error: console.error,
  });
}
