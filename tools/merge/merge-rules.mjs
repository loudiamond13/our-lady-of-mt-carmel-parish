// Every decision of the merge script about a pull request. It reads nothing and calls nothing.
// `pull` and `contexts` hold the fields as GitHub's GraphQL API answers them.
// Each refusal is one text. A pull request may be merged only when there is none.
import { withoutComments } from '../gates/comments.mjs';

// The checks that must be there, each from a GitHub Actions run of its workflow file.
export const requiredChecks = [
  { name: 'gate result', workflow: 'ci.yml' },
  { name: 'hygiene', workflow: 'hygiene.yml' },
  { name: 'codeql result', workflow: 'codeql.yml' },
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

const isFile = (resourcePath, workflow) => String(resourcePath ?? '').endsWith(`/actions/workflows/${workflow}`);

// Whether the check stands in a run of one of the workflow files of the required checks.
const inNeededRun = (context) =>
  requiredChecks.some(({ workflow }) => isFile(context.checkSuite?.workflowRun?.workflow?.resourcePath, workflow));

function sourceFault(context, workflow) {
  const app = context.checkSuite?.app?.databaseId;
  if (app !== actionsApp) return `is from app ${quoted(app)}, not from GitHub Actions`;
  const run = context.checkSuite.workflowRun;
  const file = run?.workflow?.resourcePath;
  if (!isFile(file, workflow)) {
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
    } else {
      if (required && context.conclusion !== 'SUCCESS') {
        notSuccess.push(`The required check ${name} ended with ${quoted(context.conclusion)}, and only "SUCCESS" counts`);
      } else if (!required && !passing.has(context.conclusion)) {
        red.push(`The check ${name} ended with ${quoted(context.conclusion)}`);
      }
      // A run where only one part ran again keeps the old results of the others (D-208).
      const age = required || inNeededRun(context) ? ageFault(context.completedAt, now) : null;
      if (age) old.push(`The ${required ? 'required check' : 'check'} ${name} ${age}`);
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
// GitHub itself, as the committer of what it makes.
const gitHubId = 19864447;
// GitHub lists at most this many commits of a pull request.
const commitLimit = 250;

// Names, titles and branch names prove nothing, as anyone can choose them.
export const isDependabot = (pull) =>
  pull.author?.__typename === 'Bot' && pull.author.databaseId === dependabotId && pull.isCrossRepository === false;

// The author alone proves nothing: GitHub also made and signed the commit itself (D-210).
const isItsOwn = (entry) =>
  entry.author?.id === dependabotId &&
  entry.committer?.id === gitHubId &&
  entry.commit?.verification?.verified === true;

// The commits of a Dependabot pull request that are not its own, and whether all commits are known.
export function commitsByOthers({ pull, commits }) {
  const list = Array.isArray(commits) ? commits : [];
  const whole = list.length > 0 && list.length < commitLimit;
  const sure = whole && Boolean(pull.headRefOid) && list.at(-1).sha === pull.headRefOid;
  return { others: list.filter((entry) => !isItsOwn(entry)), sure };
}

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

// Wherever it stands, one of these makes all from its line on unsure.
const unsure = /\r|\$\$|<details|--!>/i;
const fence = /^([ \t]*)(`{3,}(?=[^`]*$)|~{3,})/;
const closingFence = /^([ \t]*)(`{3,}|~{3,})[ \t]*$/;
const fenceBehindMark = /^[ \t]*(?:(?:>|(?:[-*+]|\d+[.)])[ \t])[ \t]*)+(?:`{3,}[^`]*$|~{3,})/;
const html = /^ {0,3}<(?:[/?]|!(?!--)|[a-z][a-z\d-]*(?:[\s/>]|$))/i;

const startsComment = (line) => withoutComments(line).includes('<!--');

// The index of the line that closes the fence, or -1 when that is not sure.
function fenceEnd(lines, start, indent, mark) {
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    const closing = closingFence.exec(line);
    if (closing?.[2].startsWith(mark)) return closing[1] === indent ? index : -1;
    if ((!/^[ \t]*$/.test(line) && !line.startsWith(indent)) || startsComment(line)) return -1;
  }
  return -1;
}

// What may be an open box in a line that no walk has read. A comment may end at --> or at --!>,
// so what follows each of them is read too.
function behindDoubt(text) {
  const line = withoutComments(text);
  const end = line.indexOf('-->');
  const behind = end === -1 ? line : line.slice(end + 3);
  // Split before comments are taken out, as that could take such a box away.
  const others = text.split('--!>').slice(1).map(withoutComments);
  return [line, behind, ...others].find((part) => openBox.test(part)) ?? behind;
}

// Where a tick counts and where an open box counts. When it is not sure what GitHub shows,
// no tick counts from there on and every box does, so the merge is refused.
function readLines(text) {
  const lines = linesOf(text);
  const doubt = lines.findIndex((line) => unsure.test(line));
  const sure = doubt === -1 ? lines : lines.slice(0, doubt);
  const ticked = [];
  const open = [];
  let at = 0;
  while (at < sure.length) {
    const line = sure[at];
    if (fenceBehindMark.test(line)) break;
    const [, indent, mark] = fence.exec(line) ?? [];
    if (mark) {
      const end = fenceEnd(sure, at, indent, mark);
      if (end === -1) break;
      while (at <= end) open.push(withoutComments(sure[at++]));
    } else if (line.startsWith('<!--') && !line.includes('-->')) {
      let end = at + 1;
      while (end < sure.length && !sure[end].includes('-->')) end += 1;
      if (end === sure.length) break;
      const rest = sure[end].slice(sure[end].indexOf('-->') + 3);
      open.push(withoutComments(rest));
      at = end + 1;
      if (startsComment(rest)) break;
    } else {
      if (startsComment(line) || html.test(line)) break;
      ticked.push(line);
      open.push(withoutComments(line));
      at += 1;
    }
  }
  for (; at < lines.length; at += 1) {
    // GitHub ends a line at a lone carriage return too.
    const parts = lines[at].split('\r').map(behindDoubt);
    if (parts.some((part) => openBox.test(part))) open.push(...parts);
    else open.push(behindDoubt(lines[at]));
  }
  return { ticked, open: open.filter((line) => openBox.test(line)) };
}

function checklistRefusals(text) {
  const { ticked, open } = readLines(text);
  const missing = definitionOfDone.filter(
    (item) => !ticked.some((line) => line.startsWith(`- [x] ${item}`) || line.startsWith(`- [X] ${item}`)),
  );
  return [
    ...(ticked.some((line) => box.test(line)) ? [] : [noBox]),
    ...open.map((line) => `A box is not ticked: ${quoted(line)}`),
    ...missing.map((item) => `A checklist line is not there and ticked: ${quoted(item)}`),
  ];
}

// The short list counts only when every commit is surely Dependabot's own.
function onlyDependabot(pull, commits) {
  if (!isDependabot(pull)) return false;
  const { others, sure } = commitsByOthers({ pull, commits });
  return sure && others.length === 0;
}

export function textRefusals(pull, commits) {
  const text = String(pull.body ?? '');
  return onlyDependabot(pull, commits) ? shortListRefusals(text) : checklistRefusals(text);
}

// The script judges with the rule files on disk, so they have to be those of main (D-211).
export function rulesRefusals(rules) {
  const { comparedWithMain, different } = rules ?? {};
  if (typeof comparedWithMain !== 'boolean' || !Array.isArray(different)) {
    return ['The merge rules were not compared with those on main'];
  }
  const fault = comparedWithMain
    ? 'differs from the one on main. Switch to main, get its newest state, and run this script again'
    : 'differs from the one at the commit of this pull request, and main has no merge script yet. ' +
      'Check out that commit, and run this script again';
  return different.map((path) => `The rule file ${quoted(path)} ${fault}`);
}

// Checks belong to a commit, so those of this one could be from another pull request (D-214).
// Closing the other one is not enough: its results still count (D-220).
function sameCommitRefusals(numbers) {
  if (!Array.isArray(numbers)) return ['The other open pull requests were not looked up'];
  if (numbers.length === 0) return [];
  const several = numbers.length > 1;
  const list = [...numbers].sort((one, other) => one - other).map((number) => `#${number}`);
  const who = several ? 'Other open pull requests have' : 'Another open pull request has';
  return [
    `${who} the same last commit: ${list.join(', ')}. ` +
      'Add a commit to this one, and run this script again',
  ];
}

// Takes { pull, contexts, behindBy, now, commits, rules, sameCommit }. The refusals about the rule
// files come first, then those about the state, the shared commit and the text.
export const refusals = (input) => [
  ...rulesRefusals(input.rules),
  ...stateRefusals(input),
  ...sameCommitRefusals(input.sameCommit),
  ...textRefusals(input.pull, input.commits),
];
