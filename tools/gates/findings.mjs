// Decides for ZAP and CodeQL whether a run passes (D-121). Only a count is printed (D-122),
// and for CodeQL one yes or no (D-177).
// Usage: node tools/gates/findings.mjs zap <report> <exit code> [--sarif <file>]
//        node tools/gates/findings.mjs codeql <folder>
// Exit codes: 0 nothing blocks, 1 findings block, 2 it could not be decided.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseJson, rulingForm } from './package-age.mjs';

const acceptedList = 'tools/accepted-findings.json';
const scanners = { zap: 'ZAP', codeql: 'CodeQL' };
const fields = ['tool', 'rule', 'where', 'reason', 'ruling'];
const moreFields = { zap: ['alert'], codeql: ['line', 'column'] };
const usage = 'use: zap <report> <exit code> [--sarif <file>], or codeql <folder>';
// The published app, as tools/with-app.mjs starts it.
export const scannedSite = 'https://127.0.0.1:7218';

// Our own messages hold no detail of a finding. Other errors can, so only their kind is shown.
class Refusal extends Error {
  name = 'Refusal';
}

function refuse(why) {
  throw new Refusal(why);
}

const filled = (value) => typeof value === 'string' && value.trim() !== '';

// ZAP numbers each warning of a rule: the rule number, alone or with a dash and a number.
const warningOf = (alert, rule) =>
  alert === rule || (filled(alert) && alert.startsWith(`${rule}-`) && /^\d+$/.test(alert.slice(rule.length + 1)));

function json(text, kind) {
  try {
    return parseJson(text, kind);
  } catch (error) {
    return refuse(error.message);
  }
}

function readText(path, kind) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return refuse(`${kind} is missing or cannot be read`);
  }
}

export function parseAccepted(text) {
  const list = json(text, acceptedList);
  if (!Array.isArray(list)) refuse(`${acceptedList} must be a list`);
  const seen = new Set();
  list.forEach((entry, index) => {
    const wrong = (why) => refuse(`${acceptedList} entry ${index + 1}: ${why}`);
    for (const field of fields) {
      if (!filled(entry?.[field])) wrong(`no ${field}`);
    }
    if (!Object.hasOwn(scanners, entry.tool)) wrong('unknown tool');
    if (entry.tool === 'zap') {
      if (!/^\d+$/.test(entry.rule)) wrong('the rule must be a number');
      if (!entry.where.startsWith('/')) wrong('the where must start with /');
      if (!filled(entry.alert)) wrong('no alert');
      if (!warningOf(entry.alert, entry.rule)) {
        wrong('the alert must be the rule number, alone or with a dash and a number');
      }
    }
    const known = [...fields, ...moreFields[entry.tool]];
    if (Object.keys(entry).some((key) => !known.includes(key))) wrong('unknown key');
    if (entry.tool === 'codeql') {
      for (const field of moreFields.codeql) {
        if (!(Number.isInteger(entry[field]) && entry[field] >= 1)) wrong(`the ${field} must be a whole number from 1`);
      }
    }
    if (!rulingForm.test(entry.ruling)) wrong('the ruling must look like D-12 or D-133');
    const identity = JSON.stringify([entry.tool, entry.alert ?? entry.rule, entry.where, entry.line, entry.column]);
    if (seen.has(identity)) wrong('the same as an entry before');
    seen.add(identity);
  });
  return list;
}

// The path, without the query. Another origin stays in front, so no entry, which starts with /, can cover it.
function placeOf(uri) {
  const address = URL.parse(uri);
  if (!/^https?:$/.test(address?.protocol)) refuse('the ZAP report has an alert with an unusable address');
  return address.origin === scannedSite ? address.pathname : `${address.origin}${address.pathname}`;
}

// One finding for each warning on each path.
export function zapFindings(report) {
  if (!Array.isArray(report?.site)) refuse('the ZAP report has no list of sites');
  // ZAP lists every site it reached, so a list without one is no clean scan.
  if (report.site.length === 0) refuse('the ZAP report names no site');
  const found = new Map();
  for (const site of report.site) {
    if (!filled(site?.['@name'])) refuse('the ZAP report has a site without a name');
    if (!Array.isArray(site?.alerts)) refuse('the ZAP report has a site without a list of alerts');
    for (const alert of site.alerts) {
      const rule = String(alert?.pluginid);
      if (!/^\d+$/.test(rule)) refuse('the ZAP report has an alert without a rule number');
      if (!filled(alert.name)) refuse('the ZAP report has an alert without a name');
      const warning = alert.alertRef;
      if (!warningOf(warning, rule)) refuse('the ZAP report has an alert without a warning number of its rule');
      if (!Array.isArray(alert.instances) || alert.instances.length === 0) {
        refuse('the ZAP report has an alert without an address');
      }
      for (const instance of alert.instances) {
        const where = placeOf(instance?.uri);
        const key = `${warning} ${where}`;
        if (!found.has(key)) found.set(key, { tool: 'zap', rule, alert: warning, where, names: new Set() });
        found.get(key).names.add(alert.name);
      }
    }
  }
  if (!report.site.some((site) => URL.parse(site['@name'])?.origin === scannedSite)) {
    refuse('the ZAP report is not about our site');
  }
  return [...found.values()];
}

// One finding for each result. A missing rule or file stays empty, so no entry can cover it.
export function codeqlFindings(reports) {
  return reports.flatMap((report) => {
    if (!Array.isArray(report?.runs) || report.runs.length === 0) refuse('a CodeQL report has no runs');
    return report.runs.flatMap((run) => {
      // Before the results, as a failed run may have none.
      if (run?.invocations?.some?.((invocation) => invocation?.executionSuccessful === false)) {
        refuse('a CodeQL report says that its run did not succeed');
      }
      if (!Array.isArray(run?.results)) refuse('a CodeQL report has a run without results');
      return run.results.map((result) => {
        if (typeof result !== 'object' || result === null) refuse('a CodeQL report has an empty result');
        const rule = result.ruleId ?? result.rule?.id;
        const found = result.locations?.[0]?.physicalLocation;
        const where = found?.artifactLocation?.uri;
        // SARIF takes a missing column as 1.
        const { startLine: line, startColumn: column = 1 } = found?.region ?? {};
        return {
          tool: 'codeql',
          rule: filled(rule) ? rule : undefined,
          where: filled(where) ? where : undefined,
          line,
          column,
        };
      });
    });
  });
}

const covers = (where, path) => where === path || (where.endsWith('/*') && path.startsWith(where.slice(0, -1)));

// The findings that no entry covers. A CodeQL entry covers one result, at its line and column.
export function blocking(findings, accepted) {
  const used = new Set();
  return findings.filter(({ tool, rule, alert, where, line, column }) => {
    const entries = accepted.filter((entry) => entry.tool === tool && entry.rule === rule && entry.alert === alert);
    if (tool === 'zap') return !entries.some((entry) => covers(entry.where, where));
    const entry = entries.find((one) => one.where === where && one.line === line && one.column === column);
    if (!entry || used.has(entry)) return true;
    used.add(entry);
    return false;
  });
}

// GitHub shows public notes on changed lines, so each result points at a file on main that does not change.
const place = { physicalLocation: { artifactLocation: { uri: 'LICENSE' }, region: { startLine: 1 } } };

const distinct = (values) => [...new Set(values)].sort();

// One result for each warning, for GitHub's Security tab. It takes only the number, the name and the paths.
export function sarifOf(findings) {
  const rules = distinct(findings.map(({ alert }) => alert))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((warning) => {
      const own = findings.filter((finding) => finding.alert === warning);
      return {
        id: `zap-${warning}`,
        name: distinct(own.flatMap(({ names }) => [...names])).join('; '),
        paths: distinct(own.map(({ where }) => where)).join(', '),
      };
    });
  const described = rules.map(({ id, name }) => {
    const words = { text: name };
    return { id, shortDescription: words, fullDescription: words, help: words };
  });
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: { driver: { name: 'ZAP', rules: described } },
        results: rules.map(({ id, name, paths }) => ({
          ruleId: id,
          message: { text: `${name}. Found on: ${paths}` },
          locations: [place],
        })),
      },
    ],
  };
}

function writeSarif(path, findings) {
  try {
    writeFileSync(path, `${JSON.stringify(sarifOf(findings), null, 2)}\n`);
  } catch {
    refuse('the SARIF file cannot be written');
  }
}

function readAccepted(root) {
  const path = join(root, acceptedList);
  if (!existsSync(path)) refuse(`${acceptedList} is missing`);
  return parseAccepted(readText(path, acceptedList));
}

function readZap(path, code) {
  if (!/^\d+$/.test(code)) refuse('the exit code of ZAP is not a number');
  // Any other code means that the run did not end well.
  if (Number(code) !== 0) refuse(`the exit code of ZAP is ${code}, not 0`);
  return zapFindings(json(readText(path, 'the ZAP report'), 'the ZAP report'));
}

// D-177: whether a run says how it ended, for one look at the first real answer.
const saysHowItEnded = (run) =>
  Boolean(run.invocations?.some?.((invocation) => typeof invocation?.executionSuccessful === 'boolean'));

function readCodeql(folder) {
  let names;
  try {
    names = readdirSync(folder).filter((name) => /\.sarif$/i.test(name));
  } catch {
    refuse('the CodeQL folder is missing or cannot be read');
  }
  if (names.length === 0) refuse('no CodeQL report in the folder');
  const kind = 'a CodeQL report';
  const reports = names.map((name) => json(readText(join(folder, name), kind), kind));
  const findings = codeqlFindings(reports);
  return { findings, everyRunSays: reports.every((report) => report.runs.every(saysHowItEnded)) };
}

// The findings of the run, and where to write them as SARIF.
function findingsOf(args) {
  const [form, path, code, option, sarif] = args;
  if (form === 'zap' && args.length === 3) return { findings: readZap(path, code) };
  if (form === 'zap' && args.length === 5 && option === '--sarif' && sarif) {
    return { findings: readZap(path, code), sarif };
  }
  if (form === 'codeql' && args.length === 2) return readCodeql(path);
  return refuse(usage);
}

function countLine(scanner, count) {
  if (count === 0) return `${scanner}: 0 findings block.`;
  const findings = count === 1 ? 'finding blocks' : 'findings block';
  return `${scanner}: ${count} ${findings}. Details are in the Security tab.`;
}

const repo = () => fileURLToPath(new URL('../../', import.meta.url));

export function run(args, { root = repo(), log = console.log, report = console.error } = {}) {
  try {
    const accepted = readAccepted(root);
    const { findings, sarif, everyRunSays } = findingsOf(args);
    const blocked = blocking(findings, accepted);
    if (sarif) writeSarif(sarif, blocked);
    log(countLine(scanners[args[0]], blocked.length));
    if (everyRunSays !== undefined) {
      log(`CodeQL: every run says whether it succeeded: ${everyRunSays ? 'yes' : 'no'}`);
    }
    return blocked.length > 0 ? 1 : 0;
  } catch (error) {
    const why = error instanceof Refusal ? error.message : (error.code ?? error.name);
    report(`findings check could not run: ${why}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));
