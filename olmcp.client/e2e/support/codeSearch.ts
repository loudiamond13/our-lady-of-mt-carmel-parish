import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { env, stderr, stdout } from 'node:process';

import type { FullResult, Reporter } from '@playwright/test/reporter';

// A place of the run that may not hold the code. The name goes into the finding, never a path or a text.
export type Place = { name: string; paths: string[]; needed: boolean };

// A code in any form it could be written: any letter case, with spaces or dashes, also as a form or an
// address holds a space.
const bare = (text: string) => text.toUpperCase().replaceAll(/%20|[\s+-]/g, '');

// The file itself, or every file under a folder. None when nothing is there.
function filesAt(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

// What was found, in words that hold no part of the code. Empty when every place is clean.
export function searchForCode(code: string, output: string, places: Place[]): string[] {
  const wanted = bare(code);
  // The preview code has 20 letters and digits (D-287).
  if (wanted.length !== 20) return ['there is no code to search for'];
  const holds = (text: string) => bare(text).includes(wanted);
  const found = holds(output) ? ['the output of the run holds the code'] : [];
  for (const { name, paths, needed } of places) {
    const files = paths.map(filesAt);
    if (needed && files.some((under) => under.length === 0)) found.push(`${name} is missing, so it was not searched`);
    // The names of the files too.
    if (files.flat().some((file) => holds(file) || holds(readFileSync(file, 'utf8')))) {
      found.push(`${name} holds the code`);
    }
  }
  return found;
}

type Options = { report: string; results: string; logs: string[] };

// Searches every run for its preview code, in the reports, the logs of the apps and all output, and fails
// the run when it is there. A zipped trace cannot be read, so a spec that types the code switches traces off.
export default class CodeSearch implements Reporter {
  private readonly options: Options;
  private readonly output: string[] = [];
  private ran = false;

  constructor(options: Options) {
    this.options = options;
  }

  printsToStdio() {
    return false;
  }

  onTestBegin() {
    this.ran = true;
  }

  // The tests and the two apps.
  onStdOut(chunk: string | Buffer) {
    this.output.push(chunk.toString());
  }

  onStdErr(chunk: string | Buffer) {
    this.output.push(chunk.toString());
  }

  // Last of the reporters: the report is written, the apps are stopped and their logs are still there.
  onEnd(): Promise<{ status: FullResult['status'] } | undefined> {
    const { report, results, logs } = this.options;
    // A run that started no test, such as a listing, has no report or log to ask for.
    const found = searchForCode(env.Preview__Code ?? '', this.output.join(''), [
      { name: 'the report', paths: [report], needed: this.ran },
      { name: 'the result folder', paths: [results], needed: false },
      { name: 'the log of an app', paths: logs, needed: this.ran },
    ]);
    if (found.length === 0) {
      stdout.write('code search: the code of this run is in no report, log or output\n');
      return Promise.resolve(undefined);
    }
    for (const finding of found) stderr.write(`code search: ${finding}\n`);
    return Promise.resolve({ status: 'failed' });
  }
}
