// Checks the pull request title and every commit title, except merge commits, against Conventional Commits.
// Reads PR_TITLE, BASE_SHA and HEAD_SHA from the environment.
// Exit codes: 0 clean, 1 bad titles, 2 the check could not run.
import { execFileSync } from 'node:child_process';

const conventional = /^(feat|fix|docs|test|refactor|perf|build|ci|chore|style|revert)(\([^()\r\n]+\))?!?: \S.*$/;

export const isConventional = (title) => conventional.test(title);

const commitId = /^([0-9a-f]{40}|[0-9a-f]{64})$/;

function commitTitles(base, head) {
  // Anything else could reach git as an option or a branch name.
  if (!commitId.test(base ?? '') || !commitId.test(head ?? '')) {
    throw new Error('set BASE_SHA and HEAD_SHA to full commit ids');
  }
  const range = /^0+$/.test(base) ? head : `${base}..${head}`;
  const log = execFileSync('git', ['-c', 'log.showSignature=false', 'log', '--no-merges', '--format=%H%x00%s', range, '--'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
  return log
    .split('\n')
    .filter((row) => row !== '')
    .map((row) => {
      const [id, title] = row.split('\0');
      return { where: `commit ${id.slice(0, 7)}`, title };
    });
}

function run({ PR_TITLE, BASE_SHA, HEAD_SHA }) {
  try {
    const commits = commitTitles(BASE_SHA, HEAD_SHA);
    const titles = PR_TITLE === undefined ? commits : [{ where: 'pull request title', title: PR_TITLE }, ...commits];
    const bad = titles.filter(({ title }) => !isConventional(title));
    // Quoted, so a title cannot start a line that the CI runner would obey.
    for (const { where, title } of bad) console.error(`${where}: not a Conventional Commit: ${JSON.stringify(title)}`);
    if (bad.length > 0) return 1;
    const extra = PR_TITLE === undefined ? '' : ' and the pull request title';
    console.log(`checked ${commits.length} commit title${commits.length === 1 ? '' : 's'}${extra}`);
    return 0;
  } catch (error) {
    console.error(`commit title check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.env);
