// Finds the one package that CI made for a commit of main. It only reads (DEP-02, D-300).
// Usage: node tools/deploy/find-package.mjs, with the full commit id in DEPLOY_COMMIT.
// Exit codes: 0 found, 1 refused, 2 could not run or could not read.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ghClient, originRepo, readOrigin } from '../repo-settings/repo-settings.mjs';

// A reason to stop the deploy, in words for the person who started it.
export class Refused extends Error {}

function stop(sentence) {
  throw new Refused(sentence);
}

// What is not fully understood stops everything.
function known(fits, what) {
  if (!fits) throw new Error(`GitHub's answer has a shape that is not known: ${what}`);
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const isTextOrNull = (value) => value === null || isText(value);
const isFlag = (value) => typeof value === 'boolean';
const isId = (value) => Number.isSafeInteger(value);
const isCommit = (value) => isText(value) && /^[0-9a-f]{40}$/.test(value);
const isTime = (value) => isText(value) && !Number.isNaN(Date.parse(value));

const runShape = {
  id: isId,
  head_sha: isCommit,
  head_branch: isText,
  event: isText,
  status: isText,
  conclusion: isTextOrNull,
  run_started_at: isTime,
};
// The digest has its own sentence, so its shape is not checked here.
const artifactShape = {
  id: isId,
  name: isText,
  expired: isFlag,
  workflow_run: (value) => isCommit(value?.head_sha),
};

function fields(value, shape, where) {
  known(isObject(value), where);
  for (const [name, fits] of Object.entries(shape)) known(fits(value[name]), `${where}.${name}`);
}

// One list of at most 100 entries. `key` is the name of the list in the answer.
function readList(gh, path, key, shape) {
  const { status, body } = gh('GET', path);
  if (status === 401) throw new Error('gh is not signed in to GitHub (HTTP 401)');
  if (status !== 200) throw new Error(`GitHub answered HTTP ${status} ${JSON.stringify(body?.message ?? '')}`);
  const list = body?.[key];
  known(isId(body?.total_count) && Array.isArray(list) && list.length <= body.total_count, `the list ${key}`);
  if (list.length < body.total_count) stop('GitHub has more than one page of results, so nothing is guessed.');
  for (const entry of list) fields(entry, shape, `an entry of ${key}`);
  return list;
}

// The newest run of one workflow for the commit, which has to be a success.
function passedRun(gh, repo, { file, title }, commit) {
  const asked = `branch=main&event=push&head_sha=${commit}&per_page=100`;
  const runs = readList(gh, `repos/${repo}/actions/workflows/${file}/runs?${asked}`, 'workflow_runs', runShape);
  for (const run of runs) {
    const isAsked = run.head_sha === commit && run.head_branch === 'main' && run.event === 'push';
    known(isAsked, `a ${title} run that was not asked for`);
  }
  if (runs.length === 0) stop(`There is no ${title} run for this commit on main.`);
  // A re-run gets a new start time, so the newest attempt comes first.
  const [newest] = runs.toSorted(
    (a, b) => Date.parse(b.run_started_at) - Date.parse(a.run_started_at) || b.id - a.id,
  );
  if (newest.status !== 'completed') stop(`The newest ${title} run of this commit has not finished.`);
  if (newest.conclusion !== 'success') stop(`The newest ${title} run of this commit did not pass.`);
  return newest;
}

// Gives the id, name and digest of the package, or throws.
export function findPackage(gh, repo, commit) {
  if (!isCommit(commit)) stop('Give the full commit id: 40 small hex letters.');
  const build = passedRun(gh, repo, { file: 'ci.yml', title: 'CI' }, commit);
  passedRun(gh, repo, { file: 'codeql.yml', title: 'CodeQL' }, commit);

  const name = `olmcp-${commit}`;
  const path = `repos/${repo}/actions/runs/${build.id}/artifacts?per_page=100`;
  const all = readList(gh, path, 'artifacts', artifactShape);
  for (const entry of all) known(entry.workflow_run.head_sha === commit, 'a package of another commit');
  const found = all.filter((entry) => entry.name === name);
  if (found.length === 0) stop('CI made no package for this commit.');
  if (found.length > 1) stop('There is more than one package for this commit.');

  const [{ id, expired, digest }] = found;
  if (expired) stop('The package of this commit is gone. Packages are kept for 90 days.');
  if (!/^sha256:[0-9a-f]{64}$/.test(digest)) stop('GitHub gives no digest for this package, so it cannot be checked.');
  return { id, name, digest };
}

// Says why something stopped, and gives the exit code.
export function failed(problem, error) {
  if (problem instanceof Refused) {
    error(problem.message);
    return 1;
  }
  error(`the package could not be checked: ${problem.message}`);
  return 2;
}

export function run({ commit, origin, gh, log, error }) {
  try {
    const { name } = findPackage(gh, originRepo(origin()), commit);
    log(`found the package of this commit: ${name}`);
    return 0;
  } catch (problem) {
    return failed(problem, error);
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = run({
    commit: process.env.DEPLOY_COMMIT,
    origin: () => readOrigin(folder),
    gh: ghClient(spawnSync),
    log: console.log,
    error: console.error,
  });
}
