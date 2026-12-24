// Reads from git what a commit, a range of commits or the whole history adds.
import { execFileSync } from 'node:child_process';

const commitId = /^([0-9a-f]{40}|[0-9a-f]{64})$/;

export const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 512 * 1024 * 1024 });

// With this option no .gitattributes file can hide a text file.
export const withoutAttributes = () => {
  const emptyTree = execFileSync('git', ['hash-object', '-t', 'tree', '--stdin'], { encoding: 'utf8', input: '' });
  return `--attr-source=${emptyTree.trim()}`;
};

// The commits of --history, or those of --range from BASE_SHA to HEAD_SHA.
export function commitsOf(mode, { BASE_SHA: base, HEAD_SHA: head }) {
  const all = ['--full-history', '--all'];
  if (mode === '--history') return all;
  // Anything else could reach git as an option or a branch name.
  if (!commitId.test(base ?? '') || !commitId.test(head ?? '')) {
    throw new Error('set BASE_SHA and HEAD_SHA to full commit ids');
  }
  return /^0+$/.test(base) ? all : [`${base}..${head}`];
}

export const logSettings = ['-c', 'core.quotePath=false', '-c', 'log.showSignature=false', '-c', 'log.showRoot=true'];
export const logChanges = ['log', '--diff-merges=first-parent', '--format=commit:%H'];

export const diffOptions = [
  '--unified=0',
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--submodule=short',
  '--src-prefix=a/',
  '--dst-prefix=b/',
];

// Binary files have no added lines in a diff.
export function addedLines(diff) {
  const added = [];
  let commit = '';
  let file = '';
  let line = 0;
  let inHunk = false;
  for (const row of diff.split('\n')) {
    if (row.startsWith('commit:')) {
      commit = `commit ${row.slice(7, 14)} `;
      inHunk = false;
    } else if (row.startsWith('diff --git ')) {
      inHunk = false;
    } else if (row.startsWith('@@')) {
      line = Number(/\+(\d+)/.exec(row)[1]);
      inHunk = true;
    } else if (!inHunk && row.startsWith('+++ ')) {
      file = row.slice(4).replace(/\t$/, '').replace(/^"?b\//, '').replace(/"$/, '');
    } else if (inHunk && row.startsWith('+')) {
      added.push({ file: `${commit}${file}`, line, text: row.slice(1).replace(/\r$/, '') });
      line += 1;
    }
  }
  return added;
}
