// Refuses files that the secret scans cannot read, which are those that git sees as binary.
// --staged checks what is about to be committed, --history checks every commit,
// --range checks the commits from BASE_SHA to HEAD_SHA.
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { commitsOf, git, logChanges, logSettings, withoutAttributes } from './git-changes.mjs';

const allowed = /\.(png|ico|woff2)$/i;

function command(mode, env) {
  if (mode === '--staged') return ['diff', '--cached'];
  if (mode !== '--history' && mode !== '--range') throw new Error('use --staged, --history or --range');
  return [...logChanges, ...commitsOf(mode, env)];
}

// Git prints a dash for both line counts of a binary file.
function binaryFiles(attributes, args) {
  const options = ['--numstat', '-z', '--no-renames', '--diff-filter=d', '--no-ext-diff', '--no-textconv', '--no-color'];
  const found = [];
  let commit = '';
  for (const field of git(...attributes, ...logSettings, ...args, ...options, '--').split('\0')) {
    const row = field.replace(/^\n+/, '');
    if (row.startsWith('commit:')) commit = `commit ${row.slice(7, 14)} `;
    else if (row.startsWith('-\t-\t')) found.push({ commit, name: row.slice(4) });
  }
  return found;
}

function run(mode, env) {
  try {
    const args = command(mode, env);
    // Git settings can hide a text file, or show a UTF-16 file as text. So look with them and without them.
    const found = [...binaryFiles([], args), ...binaryFiles([withoutAttributes()], args)].filter(({ name }) => !allowed.test(name));
    // Quoted, so a name cannot start a line that the CI runner would obey.
    const lines = new Set(found.map(({ commit, name }) => `the scans cannot read this file: ${commit}${JSON.stringify(name)}`));
    for (const line of lines) console.error(line);
    if (lines.size > 0) console.error('Save it as UTF-8 text, and do not mark text as binary in .gitattributes');
    return lines.size > 0 ? 1 : 0;
  } catch (error) {
    console.error(`hidden file check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2], process.env);
