// Shows, sends and checks the GitHub settings in settings.json and ruleset.json.
// Usage: node tools/repo-settings/repo-settings.mjs [--plan | --apply | --check | --update-rule]
// --plan is what happens with no option, and it changes nothing. The repo is the one
// the origin address names. The other options use the installed gh program.
// --update-rule changes the rule on main, only after the owner says yes (D-224). On Windows that is a click
// in a window, so a session may start it, but never clicks. Elsewhere "yes" is typed at a terminal.
// Before the question and after the yes it compares its files, with the planned rule and settings, with
// those on main (D-235). That finds changed files and an old checkout, but it cannot stop a branch that
// changes this script, so run it from an up to date main.
// Exit codes: 0 done or as planned, 1 refused or different, 2 could not run or could not read.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { askWindow, oneLine } from '../ask-window/ask-window.mjs';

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

function bodyOf(answer) {
  if (answer.status !== 200) throw new Unreadable(said(answer));
  return answer.body;
}

const read = (gh, path) => bodyOf(ask(gh, 'GET', path));

const kindOf = (value) => (value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value);
// What tells two entries of one list apart. Account ids are left out of the output.
const nameOf = (item) => item?.name ?? item?.type ?? item?.context ?? item?.actor_type ?? item;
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

// A file of the repo that holds this script, by its path from the top folder.
export const ownFile = (path) => readFileSync(new URL(`../../${path}`, import.meta.url));

// Whether the file on disk is byte for byte the one at `ref`. `bodyOf` gives the body of an answer, or
// throws. The merge script uses this too.
export function sameFile(gh, repo, path, ref, localFile, bodyOf) {
  const answer = gh('GET', `repos/${repo}/contents/${path}?ref=${ref}`);
  // Only this answer says that the file is not there.
  if (answer.status === 404) return false;
  const file = bodyOf(answer);
  if (file?.encoding !== 'base64' || typeof file.content !== 'string') {
    throw new Unreadable(`GitHub's answer has a shape that is not known: the file ${path}`);
  }
  return Buffer.from(file.content, 'base64').equals(localFile(path));
}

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
  log('The rule is sent only when no rule of that name exists, and the branch only when no branch or tag is listed.');
  log('--apply sends the calls, --check reads them back.');
  log('--update-rule changes a rule that exists, after a yes.');
  return 0;
}

// What GitHub holds for a step that is not sent over it: the rule, or a list that the step adds to.
function held(gh, base, { body, isRule, addsTo, readPath }) {
  if (isRule) return readRules(gh, base, body.name).found;
  if (!addsTo) return undefined;
  const answer = read(gh, `${base}${readPath}`);
  const list = answer?.[addsTo];
  if (!Array.isArray(list) || !list.every((item) => kindOf(item) === 'object')) {
    throw new Unreadable(`${addsTo}: a shape that is not known`);
  }
  return list.length === 0 && answer.total_count === 0 ? undefined : answer;
}

// Sends one step. False means that nothing after it may be sent.
function send(step, { base, gh, log, error }) {
  const { name, method, path, body, expect = body, isRule } = step;
  const found = held(gh, base, step);
  if (found) {
    const report = { different: [], unknown: [] };
    compare(expect, found, '', report);
    if (report.unknown.length > 0) throw new Unreadable(report.unknown.join(', '));
    if (report.different.length > 0) {
      for (const line of report.different) error(`different: ${name}: ${line}`);
      error(
        isRule
          ? 'stopped: a rule of this name exists and differs. It was not changed.'
          : 'stopped: the list differs from the plan. Nothing was removed or added.',
      );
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

// D-388: only a login in the environment production is kept from other branches.
export const hostSecrets = ['HOST_SERVER', 'HOST_SITE', 'HOST_USER', 'HOST_PASSWORD', 'SITE_ADDRESS'];
const loginStep = { name: 'The login of the host is only in the environment production (D-388)' };

// GitHub gives the names of secrets here, never a value. Other names are not printed.
function checkLogin(gh, base, report) {
  const names = (path, field) => {
    const { total_count, [field]: list } = read(gh, `${base}/${path}?per_page=100`) ?? {};
    if (!Array.isArray(list) || !list.every((entry) => typeof entry?.name === 'string') || total_count !== list.length) {
      throw new Unreadable(`the list of ${field} is not complete, or has a shape that is not known`);
    }
    return list.map((entry) => entry.name);
  };
  const look = (path, where) => {
    const stored = names(path, 'secrets').map((name) => name.toUpperCase());
    for (const name of hostSecrets.filter((entry) => stored.includes(entry))) {
      report.different.push(`${name}: ${where}. It belongs in the environment production only.`);
    }
  };
  look('actions/secrets', 'any branch could read it');
  for (const place of names('environments', 'environments')) {
    if (place.toLowerCase() === 'production') continue;
    look(`environments/${encodeURIComponent(place)}/secrets`, `it is also in the environment ${show(place)}`);
  }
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
  // The addresses of the settings that are not there.
  const gone = [];
  const setting = (step, report) => {
    const { path, readPath = path, body, expect = body, readStatus, offStatus, off = 'off', ifNull = {} } = step;
    const answer = path === '' ? { status: 200, body: top } : ask(gh, 'GET', `${base}${readPath}`);
    if (answer.status === offStatus) {
      report.different.push(off);
      gone.push(path);
    } else if (answer.status !== (readStatus ?? 200)) report.unknown.push(said(answer));
    else if (readStatus === undefined) {
      // GitHub gives null for a limit that is off. That is a difference, not an unknown shape.
      const lifted = Object.keys(ifNull).filter((field) => answer.body?.[field] === null);
      for (const field of lifted) report.different.push(`${field}: ${ifNull[field]}`);
      const rest = Object.entries(expect ?? {}).filter(([field]) => !lifted.includes(field));
      compare(lifted.length > 0 ? Object.fromEntries(rest) : expect, answer.body, '', report);
    }
  };

  let differences = 0;
  let unknown = 0;
  for (const step of [...steps, loginStep]) {
    // What belongs to a missing setting has nothing of its own to report.
    if (gone.some((path) => step.path?.startsWith(`${path}/`))) {
      log(`not checked: ${step.name}: what it belongs to is not there`);
      continue;
    }
    const report = { different: [], unknown: [] };
    try {
      if (step === loginStep) checkLogin(gh, base, report);
      else (step.isRule ? rule : setting)(step, report);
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

// The required checks of a rule, as GitHub or the planned file holds it.
function requiredChecks({ rules }) {
  const lists =
    Array.isArray(rules) &&
    rules.every((entry) => typeof entry?.type === 'string') &&
    rules.filter((entry) => entry.type === 'required_status_checks').map((entry) => entry.parameters?.required_status_checks);
  if (!lists || !lists.every((list) => Array.isArray(list) && list.every((entry) => typeof entry?.context === 'string'))) {
    throw new Unreadable('rules: a shape that is not known');
  }
  return lists.flat();
}

const sameCheck = (one, other) => one.context === other.context && one.integration_id === other.integration_id;
const checkName = ({ context, integration_id }) => `${show(context)} (app ${show(integration_id)})`;

function newestOfMain(gh, base) {
  const sha = read(gh, `${base}/commits/heads/main`)?.sha;
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Unreadable('the newest commit of main has a shape that is not known');
  return sha;
}

// Every file of this repo that --update-rule loads, reads or starts. Each has to be the one on main (D-235).
export const updateFiles = [
  'tools/ask-window/ask-window.mjs',
  'tools/ask-window/ask-window.ps1',
  'tools/repo-settings/repo-settings.mjs',
  'tools/repo-settings/ruleset.json',
  'tools/repo-settings/settings.json',
];

// Compares each of them with one commit, the newest of main. Gives the exit code of a refusal, or nothing
// when every file is the same.
function filesNotOfMain({ repo, gh, localFile, error }) {
  const commit = newestOfMain(gh, `repos/${repo}`);
  let code;
  for (const path of updateFiles) {
    try {
      if (sameFile(gh, repo, path, commit, localFile, bodyOf)) continue;
      error(`refused: the file ${show(path)} differs from the one on main, or is not there`);
      code ??= 1;
    } catch (problem) {
      // The message of a file that cannot be read holds the local path, so only its code is shown.
      const why = problem.code ? `it cannot be read here (${problem.code})` : problem.message;
      error(`refused: the file ${show(path)} could not be compared with main: ${why}`);
      code = 2;
    }
  }
  if (code !== undefined) error('nothing was changed. Switch to main, get its newest state, and run this again.');
  return code;
}

// Every check run on the newest commit of main, page by page.
function runsOnMain(gh, base) {
  const sha = newestOfMain(gh, base);
  const runs = [];
  for (let page = 1; ; page += 1) {
    const body = read(gh, `${base}/commits/${sha}/check-runs?per_page=100${page > 1 ? `&page=${page}` : ''}`);
    if (!Array.isArray(body?.check_runs) || !Number.isSafeInteger(body.total_count)) {
      throw new Unreadable('the list of check runs has a shape that is not known');
    }
    runs.push(...body.check_runs);
    if (body.check_runs.length === 0 || runs.length >= body.total_count) return runs;
  }
}

// A setting of GitHub's rule that the planned one does not name. A change would drop it, so it is shown.
function showOnlyOnGitHub(wanted, found, log) {
  const value = (setting) => JSON.stringify(setting, (key, inner) => (/(^|_)ids?$/.test(key) ? '(not shown)' : inner));
  for (const { type, parameters } of found.rules) {
    const planned = wanted.rules.find((entry) => entry.type === type);
    if (!planned) continue;
    for (const [name, setting] of Object.entries(parameters ?? {})) {
      if (Object.hasOwn(planned.parameters ?? {}, name)) continue;
      // A name that is not one plain word is quoted, so it cannot start a line of its own.
      const shown = /^\w+$/.test(name) ? name : show(name);
      log(`only on GitHub: rules[${type}].parameters.${shown}: ${value(setting)}`);
    }
  }
}

// Shows the old and the new rule. It gives an exit code, or nothing when the rule may be changed.
function judgeRule(wanted, { all, found }, { base, gh, log, error }) {
  const refused = (problems) => {
    for (const problem of problems) error(`refused: ${problem}`);
    if (problems.length > 0) error('nothing was changed.');
    return problems.length > 0;
  };
  if (all.length > 1) {
    refused([`there is more than one rule set: ${all.map((entry) => show(entry.name)).join(', ')}`]);
    return 1;
  }
  if (!found) {
    refused(['there is no rule of this name. --apply makes it.']);
    return 1;
  }

  const report = { different: [], unknown: [] };
  compare(wanted, found, '', report);
  if (report.unknown.length > 0) throw new Unreadable(report.unknown.join(', '));
  const before = requiredChecks(found);
  const after = requiredChecks(wanted);
  log(`The rule ${show(wanted.name)} on GitHub, and the planned one.`);
  for (const entry of before) log(`on GitHub: required check ${checkName(entry)}`);
  for (const entry of after) log(`planned: required check ${checkName(entry)}`);
  for (const line of report.different) log(`different: ${line}`);
  showOnlyOnGitHub(wanted, found, log);

  const problems = before
    .filter((old) => !after.some((entry) => sameCheck(old, entry)))
    .map((old) => `the planned rule takes away the required check ${checkName(old)}`);
  // D-184: no protection is dropped, and the same branches stay covered.
  const kept = new Set(wanted.rules.map(({ type }) => type));
  for (const { type } of found.rules) {
    if (!kept.has(type)) problems.push(`the planned rule drops the protection ${show(type)}`);
  }
  for (const part of ['target', 'conditions']) {
    if (!isDeepStrictEqual(wanted[part], found[part])) {
      problems.push(`the planned rule changes the ${part}: GitHub has ${show(found[part])}, planned ${show(wanted[part])}`);
    }
  }
  if (!Array.isArray(wanted.bypass_actors) || wanted.bypass_actors.length > 0) {
    problems.push('the planned rule names someone who may bypass it, or has no bypass list');
  }
  if (wanted.enforcement !== 'active') problems.push('the enforcement of the planned rule is not "active"');
  if (found.enforcement !== 'active') problems.push('the enforcement of the rule on GitHub is not "active"');
  if (refused(problems)) return 1;
  if (report.different.length === 0) {
    log('already as planned. Nothing to change.');
    return 0;
  }

  // A required check that never reports would block every merge.
  const added = after.filter((entry) => !before.some((old) => sameCheck(old, entry)));
  const runs = added.length > 0 ? runsOnMain(gh, base) : [];
  const ran = ({ context, integration_id }) =>
    runs.some((entry) => entry?.status === 'completed' && entry.name === context && entry.app?.id === integration_id);
  const missing = added.filter((entry) => !ran(entry));
  if (refused(missing.map((entry) => `${checkName(entry)} has no completed run on the newest commit of main`))) return 1;
  return undefined;
}

// What GitHub holds after the change, compared with the planned rule.
function readBack(wanted, { base, gh, log, error }) {
  const report = { different: [], unknown: [] };
  try {
    const { found } = readRules(gh, base, wanted.name);
    if (found) compare(wanted, found, '', report);
    else report.different.push('there is no rule of this name');
  } catch (problem) {
    report.unknown.push(problem.message);
  }
  if (report.unknown.length > 0) {
    error(`the change was sent, but the rule could not be read back: ${report.unknown.join(', ')}. Run --check.`);
    return 2;
  }
  if (report.different.length > 0) {
    for (const line of report.different) error(`different: ${line}`);
    error('the change was sent, but the rule on GitHub is not as planned.');
    return 1;
  }
  log('changed: the rule on GitHub is now as planned.');
  return 0;
}

// The owner's yes: a click in the window where there is one, else the typed word. Nothing else counts.
// Gives the exit code of a no, or nothing after a yes.
async function ownersNo({ lines, window, question, isTerminal, error }) {
  if (window) {
    const { clicked, problem } = window({ title: 'Change the rule on main', lines, button: 'Change the rule' });
    if (problem) {
      error(`not changed: the window gave no answer: ${problem}`);
      return 2;
    }
    if (clicked === true) return undefined;
    error('not changed: Change the rule was not clicked');
    return 1;
  }
  // Without a terminal nothing is asked, so nothing can change unattended.
  if (isTerminal !== true) {
    error('not changed: yes is typed at a terminal, and the input or the output is not one');
    return 2;
  }
  // A closed input is not a yes either.
  const typed = await question('Type yes to change the rule on main: ').catch(() => null);
  if (typed === 'yes') return undefined;
  error('not changed: yes was not typed');
  return 1;
}

async function updateRule({ repo, steps, gh, log, error, question, isTerminal, window, localFile }) {
  // What was printed is what the window shows. Hidden characters are escaped in both.
  const printed = [];
  const say = (line) => {
    printed.push(oneLine(line));
    log(printed.at(-1));
  };
  const to = { base: `repos/${repo}`, gh, log: say, error: (line) => error(oneLine(line)) };
  const files = { repo, gh, localFile, error: to.error };
  // Before anything of the rule is shown or asked.
  const other = filesNotOfMain(files);
  if (other !== undefined) return other;

  const wanted = steps.find((step) => step.isRule).body;
  const shown = readRules(gh, to.base, wanted.name);
  const code = judgeRule(wanted, shown, to);
  if (code !== undefined) return code;

  const no = await ownersNo({ lines: [...printed], window, question, isTerminal, error: to.error });
  if (no !== undefined) return no;

  // Time has passed, so the files are compared again, and the rule is read and judged again.
  const since = filesNotOfMain(files);
  if (since !== undefined) return since;
  const again = readRules(gh, to.base, wanted.name);
  if (again.all.length !== 1 || !isDeepStrictEqual(again.found, shown.found)) {
    to.error('not changed: the rule on GitHub changed while the question was open. Run this again to see it.');
    return 1;
  }
  // Everything that was judged before the yes, as in the merge script. Only a refusal is printed.
  const late = judgeRule(wanted, again, { ...to, log: () => {} });
  if (late !== undefined) return late;

  let answer;
  try {
    answer = ask(gh, 'PUT', `${to.base}/rulesets/${shown.all[0].id}`, wanted);
  } catch (problem) {
    to.error(`no answer to the change: ${problem.message}. The rule may have changed. Run --check.`);
    return 2;
  }
  if (answer.status >= 300) {
    to.error(`refused: ${said(answer)}`);
    return 1;
  }
  return readBack(wanted, to);
}

const modes = { '--plan': plan, '--apply': apply, '--check': check, '--update-rule': updateRule };

// Only --update-rule waits for an answer, so only it gives a promise.
export function run(args, { gh, origin, log, error, steps, ask: question, isTerminal, window, localFile }) {
  const failed = (problem) => {
    error(`repository settings could not run: ${problem.message}`);
    return 2;
  };
  try {
    const [mode = '--plan', ...rest] = args;
    if (rest.length > 0 || !Object.hasOwn(modes, mode)) {
      throw new Error('use one of --plan, --apply, --check or --update-rule, or no option');
    }
    const asking = { question, isTerminal, window, localFile };
    const to = { repo: originRepo(origin()), steps: steps ?? plannedSteps(), gh, log, error, ...asking };
    const result = modes[mode](to);
    return result instanceof Promise ? result.catch(failed) : result;
  } catch (problem) {
    return failed(problem);
  }
}

// Anything but a plain import runs the tool, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = await run(process.argv.slice(2), {
    gh: ghClient(spawnSync),
    origin: () => readOrigin(folder),
    // A closed input never answers the question, so the close itself ends the wait.
    ask: (question) =>
      new Promise((resolve) => {
        const lines = createInterface({ input: process.stdin, output: process.stdout });
        lines.once('close', () => resolve(null));
        lines.question(question).then(
          (answer) => {
            resolve(answer);
            lines.close();
          },
          () => resolve(null),
        );
      }),
    window: process.platform === 'win32' ? askWindow(spawnSync) : undefined,
    isTerminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    localFile: ownFile,
    log: console.log,
    error: console.error,
  });
}
