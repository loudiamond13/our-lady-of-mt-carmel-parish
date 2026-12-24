// Fails when server coverage in a Cobertura report is under 90% of lines or 85% of branches.
// Usage: node tools/gates/coverage.mjs <results folder>
// Exit codes: 0 both limits met, 1 under a limit, 2 the report cannot be judged.
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const server = 'OLMCP.Server';
const limits = { lines: 90, branches: 85 };

const attribute = (attributes, name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes)?.[1];

function findReport(folder) {
  const reports = readdirSync(folder, { recursive: true }).filter((path) => /cobertura.*\.xml$/i.test(basename(path)));
  if (reports.length === 0) throw new Error('no Cobertura report in the folder');
  if (reports.length > 1) throw new Error(`${reports.length} Cobertura reports in the folder, expected one`);
  return join(folder, reports[0]);
}

function serverCounts(xml) {
  if (!/<coverage[\s>]/.test(xml) || !xml.includes('</coverage>')) throw new Error('the report is not complete');
  const packages = [...xml.matchAll(/<package\s([^>]*?)(?:\/>|>([\s\S]*?)<\/package>)/g)].filter(
    ([, attributes]) => attribute(attributes, 'name') === server,
  );
  if (packages.length === 0) throw new Error(`no ${server} package in the report`);

  const lines = { covered: 0, valid: 0 };
  const branches = { covered: 0, valid: 0 };
  for (const [, , body = ''] of packages) {
    // Each line is listed under its method and again under its class. Count the class list only.
    const classLines = body.replace(/<methods\s*\/>|<methods>[\s\S]*?<\/methods>/g, '');
    for (const [, attributes] of classLines.matchAll(/<line\s([^>]*?)\/?>/g)) {
      const hits = attribute(attributes, 'hits');
      if (!/^\d+$/.test(hits ?? '')) throw new Error('a line in the report has no hit count');
      lines.valid += 1;
      if (Number(hits) > 0) lines.covered += 1;
      if (attribute(attributes, 'branch')?.toLowerCase() !== 'true') continue;
      const counts = /\((\d+)\/(\d+)\)/.exec(attribute(attributes, 'condition-coverage') ?? '');
      if (!counts) throw new Error('a branch in the report has no counts');
      branches.covered += Number(counts[1]);
      branches.valid += Number(counts[2]);
    }
  }
  if (lines.valid === 0) throw new Error(`no lines for ${server} in the report`);
  return { lines, branches };
}

function judge(counts) {
  let status = 0;
  for (const [kind, limit] of Object.entries(limits)) {
    const { covered, valid } = counts[kind];
    // Rounded down, so a number under the limit never prints as the limit.
    const percent = valid === 0 ? 100 : Math.floor((covered * 10_000) / valid) / 100;
    console.log(`${kind}: ${covered} of ${valid} (${percent}%), limit ${limit}%`);
    // Whole counts, so no rounding can decide the result.
    if (covered * 100 < valid * limit) {
      console.error(`${server} ${kind} are under the limit`);
      status = 1;
    }
  }
  return status;
}

function run(folder) {
  try {
    if (!folder) throw new Error('give the results folder');
    return judge(serverCounts(readFileSync(findReport(folder), 'utf8')));
  } catch (error) {
    console.error(`coverage check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2]);
