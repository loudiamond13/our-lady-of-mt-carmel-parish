// Checks GitHub workflows: approved actions at their approved commits, approved images by digest, also
// in docker, podman and nerdctl commands, only health checks on one line, bare ports, no volume and no
// other entrypoint or command on containers, calls of local workflows only, empty top permissions, no
// pull_request_target or workflow_run, no continue-on-error, and a final job that waits for every job.
// Usage: node tools/gates/workflow-rules.mjs [workflow folder]
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
//
// Node has no YAML reader, so this reads a small part of YAML by lines: two-space
// indentation, plain keys, one-line values, one-line lists such as `needs: [a, b]`,
// block lists, `{}` and block text. Any other shape is a finding, never a pass.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// A new version needs the owner's approval first.
const approvedActions = new Map(
  [
    ['actions/checkout', '3d3c42e5aac5ba805825da76410c181273ba90b1', 'v7.0.1', 'D-53'],
    ['actions/setup-dotnet', '0f4a354dd5547a28c70b7853dbd95d5b67886e73', 'v6.1.0', 'D-53'],
    ['actions/setup-node', '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce', 'v7.2.0', 'D-53'],
    ['actions/dependency-review-action', 'bbc44d14a204704ccc493733616cd1e93a0321ec', 'v5.0.1', 'D-53'],
    ['actions/upload-artifact', 'cf430e030ddbb5b0abf93d22962f4752f3646cd9', 'v7.0.2', 'D-134'],
    ['github/codeql-action/init', '536ab0cf61cdc964bbc218ac93b5274e7c297b2c', 'v4.39.7', 'D-136'],
    ['github/codeql-action/analyze', '536ab0cf61cdc964bbc218ac93b5274e7c297b2c', 'v4.39.7', 'D-136'],
    ['github/codeql-action/upload-sarif', '536ab0cf61cdc964bbc218ac93b5274e7c297b2c', 'v4.39.7', 'D-136'],
  ].map(([action, commit, version, ruling]) => [action, { commit, version, ruling }]),
);

// D-135. An image runs only by its full digest, and only in the place named here.
const approvedImages = new Map([
  ['mcr.microsoft.com/mssql/server@sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901', 'service'],
  ['ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c', 'docker run'],
]);

// The job in each of these files that sums up all the others.
const finalJobs = new Map([
  ['ci.yml', 'gate result'],
  ['codeql.yml', 'codeql result'],
]);

const refusedTriggers = ['pull_request_target', 'workflow_run'];

const lowerCaseKeys = ['uses', 'container', 'services', 'permissions', 'continue-on-error', 'run', 'shell', 'secrets'];

class Unreadable extends Error {
  constructor(line, reason) {
    super(reason);
    this.line = line;
  }
}

const ignorable = (line) => /^ *(#.*)?$/.test(line);
// Spaces only: YAML does not treat other blank characters as indentation.
const indentOf = (line) => /^ */.exec(line)[0].length;
const keyValue = /^([A-Za-z0-9_.-]+):(?: +(.*))?$/;

// A one-line value and the comment after it.
function inline(text, number) {
  const fail = (reason) => {
    throw new Unreadable(number, reason);
  };
  const value = text.trimEnd();
  const whole = (pattern) => pattern.exec(value) ?? fail(`value ${JSON.stringify(value)}`);

  if (value.startsWith('"')) {
    const [, quoted, comment] = whole(/^"([^"\\]*)"(?: +(#.*))?$/);
    return { type: 'string', text: quoted, comment };
  }
  if (value.startsWith("'")) {
    const [, quoted, comment] = whole(/^'((?:[^']|'')*)'(?: +(#.*))?$/);
    return { type: 'string', text: quoted.replaceAll("''", "'"), comment };
  }
  if (value.startsWith('{')) {
    whole(/^\{ *\}(?: +#.*)?$/);
    return { type: 'map', entries: new Map() };
  }
  if (value.startsWith('[')) {
    const [, inner] = whole(/^\[([^[\]{}]*)\](?: +#.*)?$/);
    if (inner.trim() === '') return { type: 'list', items: [] };
    const items = inner.split(',').map((part) => {
      const item = /^(?:([A-Za-z0-9_.*/-]+)|'([^']*)'|"([^"\\]*)")$/.exec(part.trim()) ?? fail(`list item in ${value}`);
      return { type: 'string', text: item[1] ?? item[2] ?? item[3], line: number };
    });
    return { type: 'list', items };
  }
  if (/^([&*!%@`>|,\]}]|[?:-]( |$))/.test(value)) fail(`value ${JSON.stringify(value)}`);
  const [, plain, comment] = /^(.*?)(?: +(#.*))?$/.exec(value);
  if (/: |:$/.test(plain)) fail(`value ${JSON.stringify(plain)}`);
  return { type: 'string', text: plain, comment };
}

// A ">" block joins its lines with a space. Empty and deeper lines keep their breaks.
function fold(body) {
  let text = '';
  let empty = 0;
  let previous;
  for (const line of body) {
    if (line === '') {
      empty += 1;
      continue;
    }
    if (previous === undefined) text += '\n'.repeat(empty);
    else {
      const deeper = /^[ \t]/.test(previous) || /^[ \t]/.test(line);
      if (deeper) text += '\n'.repeat(empty + 1);
      else text += empty > 0 ? '\n'.repeat(empty) : ' ';
    }
    text += line;
    previous = line;
    empty = 0;
  }
  return text;
}

function parse(text) {
  const source = text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const lines = source.split('\n');
  // Some of these end a line in YAML but not here, so the two readings would differ.
  const strange = lines.findIndex((line) => /[\x00-\x08\x0b-\x1f\x7f\x85\u2028\u2029]/.test(line));
  if (strange !== -1) throw new Unreadable(strange + 1, 'control character or line break');
  let at = 0;

  // The next line that holds YAML, without moving past block text.
  const peek = () => {
    while (at < lines.length && ignorable(lines[at])) at += 1;
    if (at >= lines.length) return undefined;
    if (lines[at].includes('\t')) throw new Unreadable(at + 1, 'tab');
    const indent = indentOf(lines[at]);
    return { indent, content: lines[at].slice(indent), number: at + 1 };
  };

  function blockText(keyColumn, folded) {
    const body = [];
    let contentColumn;
    for (; at < lines.length; at += 1) {
      const line = lines[at];
      if (/^\s*$/.test(line)) {
        // Spaces past the start of the text are text, and YAML then keeps the break before them.
        body.push(line.slice(contentColumn ?? line.length));
        continue;
      }
      const indent = indentOf(line);
      if (indent <= keyColumn) break;
      contentColumn ??= indent;
      if (indent < contentColumn) {
        if (line.trimStart().startsWith('#')) break;
        throw new Unreadable(at + 1, 'uneven block text');
      }
      body.push(line.slice(contentColumn));
    }
    return folded ? fold(body) : body.join('\n');
  }

  // Reads one `key: value` whose key starts at keyColumn.
  function entry(map, content, keyColumn, number) {
    const match = keyValue.exec(content);
    if (!match) throw new Unreadable(number, `line ${JSON.stringify(content)}`);
    const [, key, rest = ''] = match;
    // GitHub may read these in any letter case, so only one spelling is read here.
    const lower = key.toLowerCase();
    if (key !== lower && lowerCaseKeys.includes(lower)) throw new Unreadable(number, `key "${key}" must be lower case`);
    if (map.entries.has(key)) throw new Unreadable(number, `key "${key}" given twice`);
    at += 1;

    let node;
    if (rest === '' || rest.startsWith('#')) {
      const next = peek();
      if (next && next.indent > keyColumn) {
        if (next.indent !== keyColumn + 2) throw new Unreadable(next.number, 'indentation that is not two spaces');
        node = collection(next.indent);
      } else {
        node = { type: 'empty' };
      }
    } else if (/^[|>][+-]?( +#.*)?$/.test(rest)) {
      node = { type: 'block', style: rest.slice(0, 2), text: blockText(keyColumn, rest.startsWith('>')) };
    } else {
      node = inline(rest, number);
    }
    map.entries.set(key, { ...node, line: number });
  }

  // Reads the map or list whose entries start at this column.
  function collection(column) {
    const first = peek();
    const isList = /^-( |$)/.test(first.content);
    const node = isList
      ? { type: 'list', items: [], line: first.number }
      : { type: 'map', entries: new Map(), line: first.number };

    for (let next = first; next && next.indent >= column; next = peek()) {
      // A deeper line here would continue the value above, which is not supported.
      if (next.indent > column) throw new Unreadable(next.number, 'unexpected indentation');
      if (!isList) {
        entry(node, next.content, column, next.number);
        continue;
      }
      const item = /^- (\S.*)$/.exec(next.content)?.[1];
      if (item === undefined || item.startsWith('#')) throw new Unreadable(next.number, 'list shape');
      if (!keyValue.test(item)) {
        node.items.push({ ...inline(item, next.number), line: next.number });
        at += 1;
        continue;
      }
      const map = { type: 'map', entries: new Map(), line: next.number };
      entry(map, item, column + 2, next.number);
      for (let more = peek(); more && more.indent >= column + 2; more = peek()) {
        if (more.indent > column + 2) throw new Unreadable(more.number, 'unexpected indentation');
        entry(map, more.content, column + 2, more.number);
      }
      node.items.push(map);
    }
    return node;
  }

  const first = peek();
  if (!first) return undefined;
  if (first.indent !== 0 || /^-( |$)/.test(first.content)) throw new Unreadable(first.number, 'top level');
  return collection(0);
}

const get = (node, key) => (node?.type === 'map' ? node.entries.get(key) : undefined);
const textOf = (node) => (node?.type === 'string' ? node.text : undefined);

// Every node stored under this key, at any depth.
function* under(node, key) {
  const children = node.type === 'map' ? [...node.entries] : (node.items ?? []).map((item) => [undefined, item]);
  for (const [name, child] of children) {
    if (name === key) yield child;
    yield* under(child, key);
  }
}

function actionProblem(node) {
  const uses = textOf(node);
  if (uses === undefined) return 'cannot read this "uses" value';
  const [action, ref] = uses.split('@');
  const approved = approvedActions.get(action);
  if (!approved) return `${JSON.stringify(uses)} is not one of the approved actions (D-53, D-134, D-136)`;
  if (!/^[0-9a-f]{40}$/.test(ref ?? '') || uses !== `${action}@${ref}`) {
    return `${JSON.stringify(uses)} is not pinned to a full commit`;
  }
  if (ref !== approved.commit) return `${JSON.stringify(uses)} is not the approved commit (${approved.ruling})`;
  if ((node.comment ?? '').replace(/^# */, '') !== approved.version) {
    return `${action} needs its version in a comment: # ${approved.version}`;
  }
  return undefined;
}

// CI-11: a job may call a workflow only when that file is in this repo's workflow folder.
function callProblem(node, files) {
  const uses = textOf(node);
  const file = /^\.\/\.github\/workflows\/([A-Za-z0-9_.-]+\.ya?ml)$/.exec(uses)?.[1];
  return files.includes(file) ? undefined : `${JSON.stringify(uses)} is not a workflow file of this folder`;
}

// Splits shell text into commands, each a list of words as written, without comments. Undefined where
// it could lose track: a here-document, backticks, $'...', "$(...)", a hash in ${...} or an open quote.
function commandsOf(text) {
  const commands = [];
  let words = [];
  let word = '';
  let quote = '';
  let braces = 0;
  const endWord = () => {
    if (word !== '') words.push(word);
    word = '';
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) commands.push(words);
    words = [];
  };
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quote === "'") {
      word += char;
      if (char === "'") quote = '';
    } else if (char === '\\') {
      at += 1;
      // A backslash at the end of a line joins it with the next one.
      if (text[at] !== '\n') word += char + (text[at] ?? '');
    } else if (char === '`' || (quote ? text.startsWith('$(', at) : text.startsWith('<<', at) || text.startsWith("$'", at))) {
      return undefined;
    } else if (quote || char === '"' || char === "'") {
      word += char;
      if (!quote) quote = char;
      else if (char === quote) quote = '';
    } else if (char === '#' && word === '') {
      // Inside ${...} it does not start a comment.
      if (braces > 0) return undefined;
      while (at + 1 < text.length && text[at + 1] !== '\n') at += 1;
    } else if (char === ' ' || char === '\t') {
      endWord();
    } else if ('\n;&|()'.includes(char)) {
      endCommand();
    } else {
      if (text.startsWith('${', at)) braces += 1;
      else if (char === '}' && braces > 0) braces -= 1;
      word += char;
    }
  }
  if (quote) return undefined;
  endCommand();
  return commands;
}

// D-162: podman and nerdctl are held to the docker rules.
const programs = ['docker', 'podman', 'nerdctl'];

// Quotes and backslashes can hide the word from a plain search.
const namesDocker = (text) => {
  const plain = text.replace(/\\\n|["'\\]/g, '').toLowerCase();
  return programs.some((program) => plain.includes(program));
};

// The value of a word that holds no variable, pattern or escape.
function readWord(word) {
  const match = /^(?:([A-Za-z0-9_./:@=,+-]+)|"([^"$`\\]*)"|'([^']*)')$/.exec(word ?? '');
  return match?.[1] ?? match?.[2] ?? match?.[3];
}

// The one mount the scan needs: a folder below the runner's temporary folder.
const scanMount = /^("?)\$RUNNER_TEMP(?:\/[A-Za-z0-9_-]+)+:\/zap\/wrk(?::r[ow])?\1$/;

// D-135, D-205: the one command that may start in the scan image, word for word.
const scanCommand = ['zap.sh', '-cmd', '-silent', '-config', 'alert.systemicLimit=0', '-autorun', '/zap/wrk/zap-plan.yaml'];

// What is wrong with one command that names one of these programs. Anything not known here is refused.
function dockerProblem(words) {
  const unread = `cannot read this docker command for sure (D-135): ${JSON.stringify(words.join(' '))}`;
  const at = words.findIndex((word) => programs.includes(word));
  if (at === -1) return unread;
  if (words[at + 1] !== 'run') return `only "${words[at]} run" is allowed (D-135): ${JSON.stringify(words.join(' '))}`;

  let next = at + 2;
  for (;;) {
    if (words[next] === '--rm') next += 1;
    else if (words[next] === '--network' && words[next + 1] === 'host') next += 2;
    else if (words[next] === '-v' && scanMount.test(words[next + 1] ?? '')) next += 2;
    else break;
  }
  const [image, ...command] = words.slice(next);
  if (image?.startsWith('-')) return `docker run does not allow ${JSON.stringify(`${image} ${command[0] ?? ''}`)} (D-135)`;
  if (approvedImages.get(readWord(image)) !== 'docker run') {
    return `docker run may start only the approved scan image, by its digest (D-135), not ${JSON.stringify(image ?? '')}`;
  }
  const values = command.map(readWord);
  if (values.includes(undefined)) return unread;
  if (values.length !== scanCommand.length || values.some((value, index) => value !== scanCommand[index])) {
    return 'only ZAP with our scan plan may start in the scan image (D-135, D-205)';
  }
  if (words.some((word, index) => index !== at && namesDocker(word))) return unread;
  return undefined;
}

function shellProblems(text) {
  if (!namesDocker(text)) return [];
  const commands = commandsOf(text);
  if (!commands) return ['cannot read this shell text for sure, and it names docker (D-135)'];
  return commands.filter((words) => words.some(namesDocker)).map(dockerProblem).filter(Boolean);
}

// The nodes that name a container image in one job. A wrong shape gives an empty node.
function imagesOf(job) {
  const images = [];
  const container = get(job, 'container');
  if (container) images.push(container.type === 'map' ? (get(container, 'image') ?? container) : container);
  const services = get(job, 'services');
  if (services?.type === 'map') {
    for (const service of services.entries.values()) images.push(get(service, 'image') ?? service);
  } else if (services) {
    images.push(services);
  }
  return images;
}

// D-162. The only options of a container: the five health checks, each with one value. GitHub's runner
// does not treat a single quote as a quote, so a value holds one only inside double quotes.
const optionValue = String.raw`(?:[^- \t"'$\\\x60][^ \t"'$\\\x60]*|"(?!-)[^"$\\\x60]*")`;
const healthOption = String.raw`--health-(?:cmd|interval|timeout|start-period|retries)[ \t]+${optionValue}`;
const healthOptions = new RegExp(String.raw`^[ \t]*${healthOption}(?:[ \t]+${healthOption})*[ \t]*$`);

// D-176. The runner does not split words at a line break, so none may stand in the options.
// A ">-" block is the only block that does not end in one.
const oneLine = (node) => (node.type !== 'block' || node.style === '>-') && !(node.text ?? '').includes('\n');

const barePorts = (node) => node.type === 'list' && node.items.every((item) => /^[0-9]+$/.test(textOf(item) ?? ''));

// What a container may set beside its image, as key, test and rule. The first broken rule of a key is
// reported. GitHub may read these keys in any letter case.
const containerSettings = [
  ['options', oneLine, 'may not put a line break in the options of a container (D-176)'],
  ['options', (node) => healthOptions.test(node.text ?? ''), 'may give a container only the five health check options (D-162)'],
  ['ports', barePorts, 'may list only bare container ports (D-162)'],
  ['volumes', () => false, 'may not give a container volumes (D-162)'],
  ['entrypoint', () => false, 'may not give a container an entrypoint (D-175)'],
  ['command', () => false, 'may not give a container a command (D-175)'],
];

// The job container and each service that is a map. Any other shape is a finding of the image rule.
function containersOf(job) {
  const services = get(job, 'services');
  const all = [get(job, 'container'), ...(services?.type === 'map' ? services.entries.values() : [])];
  return all.filter((node) => node?.type === 'map');
}

function triggers(node) {
  if (node?.type === 'map') return [...node.entries.keys()];
  if (node?.type === 'list') return node.items.map(textOf);
  return [textOf(node)];
}

function gateProblems(jobs, wanted, report) {
  const gates = [...jobs].filter(([, job]) => textOf(get(job, 'name')) === wanted);
  if (gates.length !== 1) {
    report(undefined, gates.length === 0 ? `no job named "${wanted}"` : `${gates.length} jobs named "${wanted}"`);
    return;
  }
  const [gateId, gate] = gates[0];
  if (!/^(always\(\)|\$\{\{ *always\(\) *\}\})$/.test(textOf(get(gate, 'if')) ?? '')) {
    report(gate.line, `"${wanted}" needs if: always(), or a failed job can leave it skipped`);
  }
  const needs = get(gate, 'needs');
  const waitsFor = needs?.type === 'list' ? needs.items.map(textOf) : [textOf(needs)];
  for (const id of jobs.keys()) {
    if (id !== gateId && !waitsFor.includes(id)) report(undefined, `job "${id}" is not in the needs list of "${wanted}"`);
  }
}

export function checkWorkflow(name, text, files = []) {
  const findings = [];
  const report = (line, message) => findings.push(`${name}${line ? `:${line}` : ''}: ${message}`);

  let top;
  try {
    top = parse(text);
  } catch (error) {
    if (!(error instanceof Unreadable)) throw error;
    report(error.line, `cannot read this shape: ${error.message}`);
    return findings;
  }
  if (!top) {
    report(undefined, 'the file is empty');
    return findings;
  }

  const permissions = get(top, 'permissions');
  if (permissions?.type !== 'map' || permissions.entries.size > 0) {
    report(permissions?.line, 'the top level needs permissions: {}');
  }

  const on = get(top, 'on');
  if (!on || on.type === 'empty' || on.type === 'block') report(on?.line, 'no trigger under "on"');
  else {
    for (const trigger of triggers(on).map((text) => text?.toLowerCase())) {
      if (refusedTriggers.includes(trigger)) report(on.line, `${trigger} is not allowed`);
    }
  }

  // Only a job can call a local workflow. A step cannot.
  const jobs = get(top, 'jobs');
  const called = jobs?.type === 'map' ? [...jobs.entries.values()].map((job) => get(job, 'uses')) : [];
  const localCalls = new Set(called.filter((node) => textOf(node)?.startsWith('./')));
  for (const node of under(top, 'uses')) {
    const problem = localCalls.has(node) ? callProblem(node, files) : actionProblem(node);
    if (problem) report(node.line, problem);
  }

  // A custom shell is a command too.
  for (const key of ['run', 'shell']) {
    for (const node of under(top, key)) {
      for (const problem of shellProblems(node.text ?? '')) report(node.line, problem);
    }
  }

  // It lets a failed step or job count as passed.
  for (const node of under(top, 'continue-on-error')) report(node.line, 'continue-on-error is not allowed');

  if (jobs?.type !== 'map' || jobs.entries.size === 0) {
    report(jobs?.line, 'no jobs');
    return findings;
  }
  for (const [id, job] of jobs.entries) {
    if (job.type !== 'map') report(job.line, `cannot read job "${id}"`);
    const asked = get(job, 'permissions');
    if (asked && asked.type !== 'map') report(asked.line, `job "${id}" must list each permission it needs`);
    if (get(job, 'uses')) {
      if (!asked) report(job.line, `job "${id}" calls a workflow and must state its permissions`);
      const secrets = get(job, 'secrets');
      if (secrets) report(secrets.line, `job "${id}" may not hand on secrets to the workflow it calls`);
    }
    for (const container of containersOf(job)) {
      for (const [key, node] of container.entries) {
        const lower = key.toLowerCase();
        const broken = containerSettings.find(([setting, allowed]) => setting === lower && !allowed(node));
        if (broken) report(node.line, `job "${id}" ${broken[2]}`);
      }
    }
    for (const image of imagesOf(job)) {
      const named = textOf(image) ?? '';
      if (!/^[^\s@$]+@sha256:[0-9a-f]{64}$/.test(named)) {
        report(image.line, `job "${id}" has a container image without a sha256 digest`);
      } else if (approvedImages.get(named) !== 'service') {
        report(image.line, `job "${id}" has a container image that is not approved for a job or service (D-135)`);
      }
    }
  }
  if (finalJobs.has(name)) gateProblems(jobs.entries, finalJobs.get(name), report);
  return findings;
}

function checkFolder(folder) {
  const files = existsSync(folder)
    ? readdirSync(folder, { withFileTypes: true })
        .filter((entry) => !entry.isDirectory())
        .map((entry) => entry.name)
        .sort()
    : [];
  if (files.length === 0) return ['no workflow files to check'];
  const findings = files.flatMap((name) => checkWorkflow(name, readFileSync(join(folder, name), 'utf8'), files));
  if (!files.includes('ci.yml')) findings.push('there is no ci.yml to hold the "gate result" job');
  return findings;
}

function run(folder = fileURLToPath(new URL('../../.github/workflows', import.meta.url))) {
  try {
    const findings = checkFolder(folder);
    for (const finding of findings) console.error(finding);
    return findings.length > 0 ? 1 : 0;
  } catch (error) {
    console.error(`workflow check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2]);
