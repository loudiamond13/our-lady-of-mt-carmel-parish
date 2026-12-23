// Shows, sends and checks the GitHub settings in settings.json and ruleset.json.
// Usage: node tools/repo-settings/repo-settings.mjs [--plan | --apply | --check]
// --plan is what happens with no option, and it changes nothing. The repo is the one
// the origin address names. --apply and --check use the installed gh program.
// Exit codes: 0 done or as planned, 1 refused or different, 2 could not run or could not read.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

class NoAnswer extends Error {}
class Unreadable extends Error {}

const addresses = [
  /^https:\/\/(?:[^/@]+@)?github\.com\/([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/,
  /^(?:ssh:\/\/)?git@github\.com[:/]([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/,
];

// The address is never printed: it can hold a token.
export function originRepo(url) {
  const match = addresses.map((form) => form.exec(url.trim())).find(Boolean);
  if (!match || match[2] === '.' || match[2] === '..') {
    throw new Error('the origin address is not the address of a repo on github.com');
  }
  return `${match[1]}/${match[2]}`;
}

export function readOrigin(folder) {
  try {
    return execFileSync('git', ['-C', folder, 'remote', 'get-url', 'origin'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch {
    throw new Error('this repo has no origin address, so there is no repo name to use');
  }
}

// gh prints the status line, the headers, an empty line and then the body.
function readAnswer({ error, status, stdout }) {
  const head = /^HTTP\/[\d.]+ (\d{3})\b/.exec(stdout ?? '');
  if (error || !head) throw new NoAnswer('gh gave no answer from GitHub. Is it installed and signed in?');
  const code = Number(head[1]);
  if (status === null || (code < 300) !== (status === 0)) throw new NoAnswer('gh did not finish its call');
  const gap = /\r?\n\r?\n/.exec(stdout);
  const text = gap ? stdout.slice(gap.index + gap[0].length).trim() : '';
  let body;
  try {
    body = text === '' ? undefined : JSON.parse(text);
  } catch {
    body = undefined;
  }
  return { status: code, body };
}

// One call through gh. `execute` is spawnSync, or a stand-in in the tests.
export function ghClient(execute) {
  return (method, path, body) => {
    // Windows looks for gh in the starting folder first, so that folder is a new one.
    const folder = mkdtempSync(join(tmpdir(), 'olmcp-gh-'));
    try {
      const args = ['api', '--hostname', 'github.com', '--include', '--method', method, path];
      if (body !== undefined) {
        const file = join(folder, 'body.json');
        writeFileSync(file, JSON.stringify(body));
        args.push('--input', file);
      }
      return readAnswer(
        execute('gh', args, {
          cwd: folder,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
          timeout: 120_000,
          maxBuffer: 16 * 1024 * 1024,
        }),
      );
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  };
}

function ask(gh, method, path, body) {
  const answer = gh(method, path, body);
  if (answer.status === 401) throw new NoAnswer('gh is not signed in to GitHub (HTTP 401)');
  return answer;
}

// Text from GitHub is quoted, so it cannot start a line that a CI runner would obey.
const said = ({ status, body }) =>
  [`HTTP ${status}`, ...[body?.message, body?.errors].filter((part) => part !== undefined).map((part) => JSON.stringify(part))].join(' ');

function read(gh, path) {
  const answer = ask(gh, 'GET', path);
  if (answer.status !== 200) throw new Unreadable(said(answer));
  return answer.body;
}

const kindOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value);
// What tells two entries of one list apart. Account ids are left out of the output.
const nameOf = (item) => item?.type ?? item?.context ?? item?.actor_type ?? item;
const show = (value) => JSON.stringify(value);

// Notes each planned value that GitHub does not show. Fields that GitHub adds are ignored.
function compare(planned, actual, where, report) {
  if (kindOf(actual) !== kindOf(planned)) {
    report.unknown.push(`${where || 'the answer'}: a shape that is not known`);
  } else if (Array.isArray(planned)) {
    compareList(planned, actual, where, report);
  } else if (kindOf(planned) === 'object') {
    for (const [key, value] of Object.entries(planned)) {
      const at = where ? `${where}.${key}` : key;
      if (Object.hasOwn(actual, key)) compare(value, actual[key], at, report);
      else report.different.push(`${at}: missing`);
    }
  } else if (actual !== planned) {
    report.different.push(`${where}: planned ${show(planned)}, GitHub has ${show(actual)}`);
  }
}

// The order does not matter, but an entry too few or too many does.
function compareList(planned, actual, where, report) {
  if (planned.length > 0 && actual.some((item) => kindOf(item) !== kindOf(planned[0]))) {
    report.unknown.push(`${where}: a shape that is not known`);
    return;
  }
  const left = [...actual];
  for (const item of planned) {
    const at = left.findIndex((other) => nameOf(other) === nameOf(item));
    if (at === -1) report.different.push(`${where}: missing ${show(nameOf(item))}`);
    else compare(item, left.splice(at, 1)[0], `${where}[${nameOf(item)}]`, report);
  }
  for (const item of left) report.different.push(`${where}: not planned ${show(nameOf(item))}`);
}

// Every rule set of the repo, and in full the one with the planned name.
function readRules(gh, base, name) {
  const all = read(gh, `${base}/rulesets?per_page=100`);
  const known = (entry) => typeof entry?.name === 'string' && Number.isSafeInteger(entry.id);
  if (!Array.isArray(all) || !all.every(known)) throw new Unreadable('the list of rules has a shape that is not known');
  const entry = all.find((other) => other.name === name);
  if (!entry) return { all };
  const found = read(gh, `${base}/rulesets/${entry.id}`);
  // GitHub leaves the list out for an account that may not change the rule.
  if (kindOf(found) !== 'object' || !Object.hasOwn(found, 'bypass_actors')) {
    throw new Unreadable('bypass_actors: not shown, so write access to the rule is needed');
  }
  return { all, found };
}

const planned = (name) => JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url), 'utf8'));

// The rule comes last: if GitHub refuses it, everything else is already on.
function plannedSteps() {
  const ruleset = planned('ruleset.json');
  const rule = { name: `Rule "${ruleset.name}"`, method: 'POST', path: '/rulesets', body: ruleset, isRule: true };
  return [...planned('settings.json'), rule];
}

function plan({ repo, steps, log }) {
  log(`Planned calls for ${repo}, in this order. Nothing is changed by this.`);
  steps.forEach(({ name, method, path, body }, index) => {
    log(`${index + 1}. ${name}`);
    log(`   ${method} repos/${repo}${path}${body === undefined ? '' : ` ${show(body)}`}`);
  });
  log('The rule is sent only when no rule of that name exists. --apply sends the calls, --check reads them back.');
  return 0;
}

// Sends one step. False means that nothing after it may be sent.
function send({ name, method, path, body, isRule }, { base, gh, log, error }) {
  const { found } = isRule ? readRules(gh, base, body.name) : {};
  if (found) {
    const report = { different: [], unknown: [] };
    compare(body, found, '', report);
    if (report.unknown.length > 0) throw new Unreadable(report.unknown.join(', '));
    if (report.different.length > 0) {
      for (const line of report.different) error(`different: ${name}: ${line}`);
      error('stopped: a rule of this name exists and differs. It was not changed.');
      return false;
    }
    log(`already as planned: ${name}`);
    return true;
  }
  const answer = ask(gh, method, `${base}${path}`, body);
  if (answer.status >= 300) {
    error(`refused: ${name}: ${said(answer)}`);
    error('stopped here. Nothing after this was sent.');
    return false;
  }
  log(`sent: ${name}`);
  return true;
}

function apply({ repo, steps, gh, log, error }) {
  const to = { base: `repos/${repo}`, gh, log, error };
  log(`Applying to ${repo}.`);
  for (const step of steps) {
    try {
      if (!send(step, to)) return 1;
    } catch (problem) {
      error(`stopped at: ${step.name}: ${problem.message}`);
      return 2;
    }
  }
  log('Every call was accepted. --check reads the settings back.');
  return 0;
}

function check({ repo, steps, gh, log, error }) {
  const base = `repos/${repo}`;
  const top = read(gh, base);
  // Without admin rights GitHub hides settings, or answers as if they were off.
  if (top?.permissions?.admin !== true) {
    throw new Unreadable('this account needs admin rights on the repo to read its settings');
  }

  const rule = ({ body }, report) => {
    const { all, found } = readRules(gh, base, body.name);
    if (all.length > 1) {
      report.different.push(`planned one rule set, GitHub has ${all.length}: ${all.map((entry) => show(entry.name)).join(', ')}`);
    }
    if (found) compare(body, found, '', report);
    else report.different.push('there is no rule of this name');
  };
  const setting = ({ path, body, expect = body, readStatus, offStatus }, report) => {
    const answer = path === '' ? { status: 200, body: top } : ask(gh, 'GET', `${base}${path}`);
    if (answer.status === offStatus) report.different.push('off');
    else if (answer.status !== (readStatus ?? 200)) report.unknown.push(said(answer));
    else if (readStatus === undefined) compare(expect, answer.body, '', report);
  };

  let differences = 0;
  let unknown = 0;
  for (const step of steps) {
    const report = { different: [], unknown: [] };
    try {
      (step.isRule ? rule : setting)(step, report);
    } catch (problem) {
      if (!(problem instanceof Unreadable)) throw problem;
      report.unknown.push(problem.message);
    }
    for (const line of report.different) error(`different: ${step.name}: ${line}`);
    for (const line of report.unknown) error(`cannot read: ${step.name}: ${line}`);
    if (report.different.length + report.unknown.length === 0) log(`as planned: ${step.name}`);
    differences += report.different.length;
    unknown += report.unknown.length;
  }

  if (unknown > 0) {
    error('Not everything could be read, so the settings are not proven.');
    return 2;
  }
  if (differences > 0) {
    error(`Differences from the plan: ${differences}`);
    return 1;
  }
  log('All settings are as planned.');
  return 0;
}

const modes = { '--plan': plan, '--apply': apply, '--check': check };

export function run(args, { gh, origin, log, error }) {
  try {
    const [mode = '--plan', ...rest] = args;
    if (rest.length > 0 || !Object.hasOwn(modes, mode)) {
      throw new Error('use one of --plan, --apply or --check, or no option');
    }
    return modes[mode]({ repo: originRepo(origin()), steps: plannedSteps(), gh, log, error });
  } catch (problem) {
    error(`repository settings could not run: ${problem.message}`);
    return 2;
  }
}

// Anything but a plain import runs the tool, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = run(process.argv.slice(2), {
    gh: ghClient(spawnSync),
    origin: () => readOrigin(folder),
    log: console.log,
    error: console.error,
  });
}
