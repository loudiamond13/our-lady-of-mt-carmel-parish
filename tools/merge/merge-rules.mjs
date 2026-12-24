// Every decision of the merge script about a pull request. It reads nothing and calls nothing.
// `pull` and `contexts` hold the fields as GitHub's GraphQL API answers them.
// Each refusal is one text. A pull request may be merged only when there is none.

// The checks that must be there, each from a GitHub Actions run of its workflow file.
export const requiredChecks = [
  { name: 'gate result', workflow: 'ci.yml' },
  { name: 'hygiene', workflow: 'hygiene.yml' },
];

const actionsApp = 15368;
const maxAge = 7 * 24 * 60 * 60 * 1000;
const passing = new Set(['SUCCESS', 'SKIPPED', 'NEUTRAL']);

// Text from GitHub is quoted, so it cannot start a line of its own.
const quoted = (value) => JSON.stringify(value ?? '');

const isStatus = (context) => context.__typename === 'StatusContext';
const nameOf = (context) => (isStatus(context) ? context.context : context.name);

// Where a check run stands: its group, and its id there. Null when that cannot be told.
function placeOf(context) {
  if (isStatus(context)) return null;
  const run = context.checkSuite?.workflowRun;
  if (run) {
    const file = run.workflow?.resourcePath;
    return file && Number.isInteger(run.databaseId) ? { group: JSON.stringify([file]), id: run.databaseId } : null;
  }
  const app = context.checkSuite?.app?.databaseId;
  return Number.isInteger(app) && Number.isInteger(context.databaseId)
    ? { group: JSON.stringify([app, context.name]), id: context.databaseId }
    : null;
}

// The newest run of each workflow, and for other apps the newest check of each name.
// What cannot be placed is kept, so it is never hidden.
export function newestChecks(contexts) {
  const unplaced = [];
  const groups = new Map();
  for (const context of contexts) {
    const place = placeOf(context);
    if (!place) {
      unplaced.push(context);
      continue;
    }
    const group = groups.get(place.group);
    if (!group || place.id > group.id) groups.set(place.group, { id: place.id, checks: [context] });
    else if (place.id === group.id) group.checks.push(context);
  }
  return [...unplaced, ...[...groups.values()].flatMap((group) => group.checks)];
}

function sourceFault(context, workflow) {
  const app = context.checkSuite?.app?.databaseId;
  if (app !== actionsApp) return `is from app ${quoted(app)}, not from GitHub Actions`;
  const run = context.checkSuite.workflowRun;
  const file = run?.workflow?.resourcePath;
  if (!String(file ?? '').endsWith(`/actions/workflows/${workflow}`)) {
    return `is not from ${workflow}: its workflow is ${quoted(file)}`;
  }
  return run.event === 'pull_request' ? null : `ran on ${quoted(run.event)}, not on "pull_request"`;
}

function ageFault(completedAt, now) {
  const finished = typeof completedAt === 'string' ? Date.parse(completedAt) : NaN;
  if (Number.isNaN(finished)) return `has no finish time that can be read: ${quoted(completedAt)}`;
  const age = Number(now) - finished;
  // Written this way, a missing time to compare with is refused too.
  if (!(age >= 0)) return `has a finish time in the future: ${quoted(completedAt)}`;
  return age > maxAge ? `finished more than 7 days ago, at ${quoted(completedAt)}` : null;
}

export function stateRefusals({ pull, contexts, behindBy, now }) {
  const state = [];
  if (pull.state !== 'OPEN') state.push(`The pull request is ${quoted(pull.state)}, not "OPEN"`);
  if (pull.isDraft !== false) state.push('The pull request is a draft');
  if (pull.baseRefName !== 'main') state.push(`The pull request goes into ${quoted(pull.baseRefName)}, not into "main"`);

  const newest = newestChecks(contexts);
  const missing = requiredChecks
    .filter((required) => !newest.some((context) => !isStatus(context) && context.name === required.name))
    .map((required) => `The required check ${quoted(required.name)} is missing`);
  const foreign = [];
  const notSuccess = [];
  const red = [];
  const running = [];
  const old = [];
  for (const context of newest) {
    const name = quoted(nameOf(context));
    const required = requiredChecks.find((entry) => entry.name === nameOf(context));
    const source = required && sourceFault(context, required.workflow);
    if (source) foreign.push(`The required check ${name} ${source}`);

    if (isStatus(context)) {
      if (context.state !== 'SUCCESS') {
        red.push(`The status ${name} is ${quoted(context.state)}, and only "SUCCESS" passes`);
      }
    } else if (context.status !== 'COMPLETED') {
      running.push(
        `The check ${name} has not finished (status ${quoted(context.status)}). ` +
          'Ticking a box starts hygiene again, and it takes about a minute',
      );
    } else if (required) {
      if (context.conclusion !== 'SUCCESS') {
        notSuccess.push(`The required check ${name} ended with ${quoted(context.conclusion)}, and only "SUCCESS" counts`);
      }
      const age = ageFault(context.completedAt, now);
      if (age) old.push(`The required check ${name} ${age}`);
    } else if (!passing.has(context.conclusion)) {
      red.push(`The check ${name} ended with ${quoted(context.conclusion)}`);
    }
  }

  const behind = behindBy === 0 ? [] : [`The branch is not up to date with main (behind_by: ${quoted(behindBy)})`];
  // Sorted, so the order in which GitHub lists the checks changes nothing.
  return [...state, ...[missing, foreign, notSuccess, red, running, old].flatMap((list) => list.sort()), ...behind];
}

// The seven lines of .github/pull_request_template.md. A test keeps the two the same.
export const definitionOfDone = [
  'Tests were written first, and all pass',
  'Zero warnings',
  'UI matches the design at 320, 768 and 1280 px',
  'Every loading state has a skeleton',
  'WCAG 2.2 AA is met, with zero axe violations',
  'The security review is done, and every new endpoint declares its policy',
  'No secrets or real data',
];

export const dependabotLines = ['- [x] Versions checked', '- [x] Licenses are fine', '- [x] I approve'];

const dependabotId = 49699333;

// Names, titles and branch names prove nothing, as anyone can choose them.
export const isDependabot = (pull) =>
  pull.author?.__typename === 'Bot' && pull.author.databaseId === dependabotId && pull.isCrossRepository === false;

// A list item with a box, also when it is nested or quoted.
const box = /^[\s>]*(?:(?:[-*+]|\d+[.)])[\s>]+)+\[[\sxX]\]/;
const openBox = /^[\s>]*(?:(?:[-*+]|\d+[.)])[\s>]+)+\[\s\]/;
const noBox = 'The text has no checklist box';

const linesOf = (text) => text.split(/\r?\n/);

// Release notes of other projects follow these lines, so only the start of the text counts.
function shortListRefusals(text) {
  const lines = linesOf(text);
  const problems = lines.some((line) => box.test(line)) ? [] : [noBox];
  const first = lines.filter((line) => line.trim() !== '');
  if (!dependabotLines.every((line, index) => first[index] === line)) {
    problems.push(
      'A Dependabot pull request needs these as its first three lines that are not empty, in this order: ' +
        dependabotLines.map((line) => quoted(line)).join(', '),
    );
  }
  return problems;
}

function checklistRefusals(text) {
  // A comment that is never closed hides the rest: no line there is ticked, and no box there is lost.
  const ticked = linesOf(text.replace(/<!--[\s\S]*?(?:-->|$)/g, ''));
  const open = linesOf(text.replace(/<!--[\s\S]*?-->/g, '')).filter((line) => openBox.test(line));
  const missing = definitionOfDone.filter(
    (item) => !ticked.some((line) => line.startsWith(`- [x] ${item}`) || line.startsWith(`- [X] ${item}`)),
  );
  return [
    ...(ticked.some((line) => box.test(line)) ? [] : [noBox]),
    ...open.map((line) => `A box is not ticked: ${quoted(line)}`),
    ...missing.map((item) => `A checklist line is not there and ticked: ${quoted(item)}`),
  ];
}

export function textRefusals(pull) {
  const text = String(pull.body ?? '');
  return isDependabot(pull) ? shortListRefusals(text) : checklistRefusals(text);
}

// Takes { pull, contexts, behindBy, now }. The state refusals come first, then those of the text.
export const refusals = (input) => [...stateRefusals(input), ...textRefusals(input.pull)];
