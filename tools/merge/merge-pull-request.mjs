// Reads a pull request from GitHub and judges it with the merge rules.
// Usage: node tools/merge/merge-pull-request.mjs <number>
// Exit codes: 1 refused, 2 could not run or could not read.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ghClient, originRepo, readOrigin } from '../repo-settings/repo-settings.mjs';
import { refusals } from './merge-rules.mjs';

const query = `query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      number title body isDraft state baseRefName headRefOid headRefName mergeStateStatus isCrossRepository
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
                    isRequired(pullRequestNumber: $number)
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
  mergeStateStatus: isText,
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
    isRequired: isFlag,
    checkSuite: (value) => isObject(value) && isApp(value.app) && isRun(value.workflowRun),
  },
  StatusContext: { context: isText, state: isText, createdAt: isText },
};
const commitShape = {
  sha: isCommit,
  commit: (value) => isText(value?.message),
  author: (value) => value === null || isId(value?.id),
};

function fields(value, shape, where) {
  known(isObject(value), where);
  for (const [name, fits] of Object.entries(shape)) known(fits(value[name]), `${where}.${name}`);
}

function answerOf(gh, method, path, body) {
  const answer = gh(method, path, body);
  if (answer.status === 401) throw new Error('gh is not signed in to GitHub (HTTP 401)');
  if (answer.status !== 200) {
    throw new Error(`GitHub answered HTTP ${answer.status} ${JSON.stringify(answer.body?.message ?? '')}`);
  }
  return answer.body;
}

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
  // Null is GitHub's word for a commit with no checks.
  if (last.statusCheckRollup === null) return { pull, contexts: [], next: null };
  const contexts = last.statusCheckRollup?.contexts;
  const { hasNextPage, endCursor } = contexts?.pageInfo ?? {};
  known(Array.isArray(contexts?.nodes) && isFlag(hasNextPage), 'the list of checks');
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

// The REST list is used, because it names the account of a bot.
function readCommits(gh, repo, number) {
  const commits = [];
  for (let page = 1; ; page += 1) {
    const list = answerOf(gh, 'GET', `repos/${repo}/pulls/${number}/commits?per_page=100&page=${page}`);
    known(Array.isArray(list), 'the list of commits');
    for (const entry of list) fields(entry, commitShape, 'a commit');
    commits.push(...list);
    if (list.length < 100) return commits;
  }
}

// Returns what `refusals` takes, and the commits. It only reads.
export function readPull(gh, repo, number) {
  const [owner, name] = repo.split('/');
  const { pull, contexts } = readChecks(gh, { owner, name, number });
  const comparison = answerOf(gh, 'GET', `repos/${repo}/compare/main...${pull.headRefOid}`);
  known(isId(comparison?.behind_by), 'the comparison with main');
  return { pull, contexts, behindBy: comparison.behind_by, now: Date.now(), commits: readCommits(gh, repo, number) };
}

function numberFrom(args) {
  const [text, ...rest] = args;
  if (rest.length > 0 || !/^[1-9]\d*$/.test(text ?? '') || !isId(Number(text))) {
    throw new Error('give one pull request number and nothing else');
  }
  return Number(text);
}

export async function run(args, { gh, origin, now, error }) {
  try {
    const number = numberFrom(args);
    const repo = originRepo(origin());
    const problems = refusals({ ...readPull(gh, repo, number), now: now() });
    for (const problem of problems) error(`refused: ${problem}`);
    if (problems.length > 0) return 1;
    throw new Error('the question and the merge are not built yet');
  } catch (problem) {
    error(`the merge script could not run, and nothing was merged: ${problem.message}`);
    return 2;
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = await run(process.argv.slice(2), {
    gh: ghClient(spawnSync),
    origin: () => readOrigin(folder),
    now: Date.now,
    log: console.log,
    error: console.error,
  });
}
