// Passes or fails a CI run from its mode and the result of each job it waits for.
// Reads MODE and RESULTS from the environment. RESULTS is toJSON(needs).
// Exit codes: 0 the run counts, 1 it does not, 2 the input cannot be read.
import { parseJson } from './package-age.mjs';

// Quoted, so a name or a result cannot start a line that the CI runner would obey.
const quoted = (text) => JSON.stringify(text ?? '');

export function decide(mode, results) {
  if (mode === 'draft') return ['A draft never counts as a pass'];
  if (mode !== 'full' && mode !== 'docs') return [`the mode ${quoted(mode)} is not draft, docs or full`];

  const problems = [];
  for (const [name, { result }] of Object.entries(results)) {
    // A docs run runs the mode job alone.
    const wanted = mode === 'docs' && name !== 'mode' ? 'skipped' : 'success';
    if (result !== wanted) {
      problems.push(`job ${quoted(name)} is ${quoted(result)}, and a ${mode} run needs ${quoted(wanted)}`);
    }
  }
  return problems;
}

// Throws on anything that could pass without the jobs being looked at.
function readResults(text) {
  if (text === undefined) throw new Error('set RESULTS');
  const results = parseJson(text, 'RESULTS');
  if (typeof results !== 'object' || results === null || Array.isArray(results)) {
    throw new Error('RESULTS is not an object of jobs');
  }
  if (!Object.hasOwn(results, 'mode')) throw new Error('RESULTS has no job "mode"');
  if (Object.keys(results).length < 2) throw new Error('RESULTS has no job besides "mode"');
  for (const [name, job] of Object.entries(results)) {
    if (typeof job?.result !== 'string') throw new Error(`the job ${quoted(name)} has no result`);
  }
  return results;
}

export function run({ env = process.env, log = console.log, report = console.error } = {}) {
  try {
    const { MODE: mode, RESULTS } = env;
    if (mode === undefined) throw new Error('set MODE');
    const results = readResults(RESULTS);

    for (const [name, { result }] of Object.entries(results)) log(`job ${quoted(name)}: ${quoted(result)}`);
    const problems = decide(mode, results);
    for (const problem of problems) report(problem);
    if (problems.length > 0) {
      report('the gate fails');
      return 1;
    }
    log(`the gate passes: mode ${mode}`);
    return 0;
  } catch (error) {
    report(`gate result could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run();
