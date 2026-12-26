// Fails when the client tests or the browser tests have a skipped test, or no test at all (D-84).
// A client test group that is still to do fails too (D-167).
// A browser test that passed only on its second try is named on the run page (D-131).
// Usage: node tools/gates/client-reports.mjs <vitest|playwright> <report file>
// Exit codes: 0 all tests ran, 1 a finding, 2 the report cannot be judged.
import { appendFileSync, readFileSync } from 'node:fs';
import { printable } from './package-age.mjs';

function count(numbers, name) {
  const value = numbers?.[name];
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`the report has no usable ${name}`);
  return value;
}

export function vitestProblems(report) {
  const total = count(report, 'numTotalTests');
  const skipped = count(report, 'numPendingTests');
  const todo = count(report, 'numTodoTests');
  // Vitest counts a group here when it is still to do.
  const groups = count(report, 'numPendingTestSuites');
  const problems = [];
  if (total === 0) problems.push('no client test ran');
  if (skipped > 0) problems.push(`skipped client tests: ${skipped}`);
  if (todo > 0) problems.push(`client tests still to do: ${todo}`);
  if (groups > 0) problems.push(`client test groups still to do: ${groups}`);
  return problems;
}

// Quoted, in a code span with a longer fence than any backticks inside, so a title cannot form a link or a table.
function codeSpan(text) {
  const quoted = printable(JSON.stringify(text));
  const longest = Math.max(0, ...Array.from(quoted.matchAll(/`+/g), ([run]) => run.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}${quoted}${fence}`;
}

const nameOf = ({ project, title }) => `project ${codeSpan(project)}, title ${codeSpan(title)}`;

const testsIn = ({ specs = [], suites = [] }) => [
  ...specs.flatMap(({ title, tests }) => tests.map((test) => ({ ...test, title }))),
  ...suites.flatMap(testsIn),
];

// Playwright also calls a test flaky when it failed and was then skipped. Such a skip is then the expected result.
const passedAtLast = ({ expectedStatus, results }) =>
  expectedStatus !== 'skipped' && results.at(-1)?.status === expectedStatus;

export function flakyTests(report) {
  if (!Array.isArray(report?.suites)) throw new Error('the report has no list of tests');
  return report.suites
    .flatMap(testsIn)
    .filter((test) => test.status === 'flaky')
    .map((test) => ({
      project: test.projectName,
      title: test.title,
      passed: passedAtLast(test),
    }));
}

export function playwrightProblems(report) {
  const [expected, unexpected, flaky, skipped] = ['expected', 'unexpected', 'flaky', 'skipped'].map((name) =>
    count(report?.stats, name),
  );
  const listed = flakyTests(report);
  if (listed.length !== flaky) throw new Error(`the report counts ${flaky} flaky tests and lists ${listed.length}`);
  const problems = [];
  if (expected + unexpected + flaky + skipped === 0) problems.push('no browser test ran');
  if (skipped > 0) problems.push(`skipped browser tests: ${skipped}`);
  if (unexpected > 0) problems.push(`failed browser tests: ${unexpected}`);
  for (const test of listed) {
    if (!test.passed) problems.push(`did not pass on its second try: ${nameOf(test)}`);
  }
  return problems;
}

function nameFlaky(tests, env, log) {
  if (tests.length === 0) return;
  const list = tests.map((test) => `- ${nameOf(test)}`).join('\n');
  log(list);
  if (!env.GITHUB_STEP_SUMMARY) return;
  const heading = 'Browser tests that passed only on the second try:';
  appendFileSync(env.GITHUB_STEP_SUMMARY, `\n${heading}\n\n${list}\n\nAdd each one to the backlog.\n`);
}

// Never put the error of the file system or of JSON in a message: it holds the full path or the content.
function readReport(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    throw new Error('the report is missing or cannot be read');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('the report is not valid JSON');
  }
}

const forms = { vitest: vitestProblems, playwright: playwrightProblems };

export function run(args, { env = process.env, log = console.log, report = console.error } = {}) {
  try {
    const [form, file] = args;
    if (!Object.hasOwn(forms, form) || !file) throw new Error('give vitest or playwright, and the report file');
    const results = readReport(file);
    const problems = forms[form](results);
    if (form === 'playwright') nameFlaky(flakyTests(results).filter((test) => test.passed), env, log);
    for (const problem of problems) report(problem);
    return problems.length > 0 ? 1 : 0;
  } catch (error) {
    // An error of the run page file holds its full path, so only its code is shown.
    report(`test report check could not run: ${error.code ?? error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));
