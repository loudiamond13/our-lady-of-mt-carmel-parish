// A second reporter for the script tests. The run fails when a test is skipped or still to do, when no test ran,
// or when a test file has no test that ran or did not come to its end. Such a file is named.
// Usage: node --test --test-reporter=spec --test-reporter-destination=stdout
//   --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr "tools/**/*.test.mjs"
import { relative, resolve } from 'node:path';

// Node reports a file with no test in it as one test of its own.
const isWholeFile = ({ nesting, name, file }) => nesting === 0 && resolve(name) === file;

const fromHere = (file) => JSON.stringify(relative(process.cwd(), file).replaceAll('\\', '/'));

export default async function* noSkips(source) {
  let ran = 0;
  const empty = new Set();
  const started = new Set();
  const ended = new Set();
  for await (const { type, data } of source) {
    if (type === 'test:enqueue' && isWholeFile(data)) started.add(data.file);
    // Only a file that came to its end has a summary. The one of the whole run has no file.
    if (type === 'test:summary' && data.file) {
      ended.add(data.file);
      if (data.counts.tests === 0) empty.add(data.file);
    }
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    if (data.skip !== undefined || data.todo !== undefined) {
      process.exitCode = 1;
      yield `not run: ${JSON.stringify(data.name)}\n`;
    } else if (data.details.type !== 'suite') {
      if (!isWholeFile(data)) ran += 1;
      else if (type === 'test:pass') empty.add(data.file);
    }
  }
  for (const file of [...empty].sort()) {
    process.exitCode = 1;
    yield `no test ran in ${fromHere(file)}\n`;
  }
  for (const file of [...started].sort()) {
    if (ended.has(file) || empty.has(file)) continue;
    process.exitCode = 1;
    yield `did not come to its end: ${fromHere(file)}\n`;
  }
  if (ran === 0) {
    process.exitCode = 1;
    yield 'no test ran\n';
  }
}
