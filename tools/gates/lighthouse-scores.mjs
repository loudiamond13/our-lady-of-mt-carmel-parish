// Fails when five Lighthouse reports miss a score limit (TEST-07).
// Usage: node tools/gates/lighthouse-scores.mjs <report folder> <address asked for>
// Performance is judged by the middle of the five runs (D-120), every other score in each run (D-150).
// A run that is not a mobile run cannot be judged (D-164).
// Exit codes: 0 all limits met, 1 under a limit, 2 the reports cannot be judged.
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { printable } from './package-age.mjs';

const runs = 5;
const limits = { performance: 90, accessibility: 100, 'best-practices': 95, seo: 95 };
const titles = { accessibility: 'Accessibility', 'best-practices': 'Best practices', seo: 'SEO' };

// The largest whole number whose hundredth is not above the score, so a miss never prints as the limit.
function whole(score) {
  const near = Math.round(score * 100);
  return near / 100 <= score ? near : near - 1;
}

function scoresOf(report, number, address) {
  if (report?.runtimeError !== undefined) throw new Error(`report ${number} has a runtime error`);
  if (report?.finalDisplayedUrl !== address) throw new Error(`report ${number} is not of the address asked for`);
  if (report.configSettings?.formFactor !== 'mobile') throw new Error(`report ${number} is not a mobile run`);
  return Object.keys(limits).map((name) => {
    const score = report.categories?.[name]?.score;
    if (typeof score !== 'number' || !(score >= 0 && score <= 1)) {
      throw new Error(`report ${number} has no usable ${name} score`);
    }
    return [name, whole(score)];
  });
}

export function checkScores(reports, address) {
  if (reports.length !== runs) throw new Error(`expected ${runs} reports, found ${reports.length}`);
  const each = reports.map((report, at) => Object.fromEntries(scoresOf(report, at + 1, address)));
  const scores = Object.fromEntries(Object.keys(limits).map((name) => [name, each.map((run) => run[name])]));
  const middle = scores.performance.toSorted((a, b) => a - b)[Math.floor(runs / 2)];
  const lowest = Object.fromEntries(Object.keys(titles).map((name) => [name, Math.min(...scores[name])]));

  const findings = Object.entries({ performance: middle, ...lowest })
    .filter(([name, score]) => score < limits[name])
    .map(([name]) => `${name} is under the limit`);
  return { scores, middle, lowest, findings };
}

function tableOf({ scores, middle, lowest }) {
  return [
    '| Lighthouse score | Result | Limit |',
    '| --- | --- | --- |',
    `| Performance, five runs | ${scores.performance.join(', ')} | |`,
    `| Performance, middle | ${middle} | ${limits.performance} |`,
    ...Object.entries(titles).map(([name, title]) => `| ${title}, lowest | ${lowest[name]} | ${limits[name]} |`),
  ].join('\n');
}

// Never put the error of the file system or of JSON in a message: it holds the full path or the content.
function readReports(folder) {
  let names;
  try {
    names = readdirSync(folder).filter((name) => /\.json$/i.test(name));
  } catch {
    throw new Error('the report folder is missing or cannot be read');
  }
  return names.toSorted().map((name) => {
    let text;
    try {
      text = readFileSync(join(folder, name), 'utf8');
    } catch {
      throw new Error(`${printable(name)} cannot be read`);
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`${printable(name)} is not valid JSON`);
    }
  });
}

export function run(args, { env = process.env, log = console.log, report = console.error } = {}) {
  try {
    const [folder, address] = args;
    if (!folder || !address) throw new Error('give the report folder and the address');
    const result = checkScores(readReports(folder), address);
    const table = tableOf(result);
    log(table);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `\n${table}\n`);
    for (const finding of result.findings) report(finding);
    return result.findings.length > 0 ? 1 : 0;
  } catch (error) {
    // An error of the run page file holds its full path, so only its code is shown.
    report(`score check could not run: ${error.code ?? error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));
