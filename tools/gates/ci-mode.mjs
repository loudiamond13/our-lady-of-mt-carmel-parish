// Decides how a CI run goes: draft, docs or full. Any doubt about the change gives full.
// Reads GITHUB_EVENT_NAME, DRAFT and GITHUB_OUTPUT from the environment.
// Exit codes: 0 the mode is written, 2 it could not be decided.
import { appendFileSync } from 'node:fs';
import { git } from './git-changes.mjs';

export function modeOf({ event, draft, files }) {
  if (event !== 'pull_request') return 'full';
  if (draft) return 'draft';
  return files?.length > 0 && files.every((file) => file.endsWith('.md')) ? 'docs' : 'full';
}

// The checkout of a pull request is a merge commit, so HEAD^2 is the pull request.
function isMerge(root, runGit) {
  try {
    runGit('-C', root, 'rev-parse', '--verify', '--quiet', 'HEAD^2');
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}

// Null when the files cannot be listed for sure.
export function changedFiles(root, runGit = git) {
  if (!isMerge(root, runGit)) return null;
  // A rename shows both names, and no setting hides a submodule.
  const options = ['--name-only', '-z', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color', '--ignore-submodules=none'];
  const list = runGit('-C', root, 'diff', ...options, 'HEAD^1', 'HEAD', '--');
  if (list !== '' && !list.endsWith('\0')) return null;
  return list.split('\0').slice(0, -1);
}

const counted = (files) => {
  if (files === null) return 'the changed files could not be listed';
  return `${files.length} changed file${files.length === 1 ? '' : 's'}`;
};

export function run({ env = process.env, root = process.cwd(), log = console.log, report = console.error } = {}) {
  try {
    const { GITHUB_EVENT_NAME: event, DRAFT: draft, GITHUB_OUTPUT: output } = env;
    if (!event) throw new Error('set GITHUB_EVENT_NAME');
    if (!output) throw new Error('set GITHUB_OUTPUT');
    const isPull = event === 'pull_request';
    if (isPull && draft !== 'true' && draft !== 'false') throw new Error('set DRAFT to true or false');

    const files = isPull ? changedFiles(root) : null;
    const mode = modeOf({ event, draft: draft === 'true', files });
    appendFileSync(output, `mode=${mode}\n`);
    // Never the names: they come from the pull request.
    log(isPull ? `mode ${mode}, ${counted(files)}` : `mode ${mode}`);
    return 0;
  } catch (error) {
    report(`the CI mode could not be decided: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run();
