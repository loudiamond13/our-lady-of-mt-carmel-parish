// A second reporter for the script tests. The run fails when a test is skipped or still to do, or when no test ran.
// Usage: node --test --test-reporter=spec --test-reporter-destination=stdout
//   --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr "tools/**/*.test.mjs"
import { resolve } from 'node:path';

// Node reports a file with no test in it as one test of its own.
const isWholeFile = ({ nesting, name, file }) => nesting === 0 && resolve(name) === file;

export default async function* noSkips(source) {
  let ran = 0;
  for await (const { type, data } of source) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    if (data.skip !== undefined || data.todo !== undefined) {
      process.exitCode = 1;
      yield `not run: ${JSON.stringify(data.name)}\n`;
    } else if (data.details.type !== 'suite' && !isWholeFile(data)) {
      ran += 1;
    }
  }
  if (ran === 0) {
    process.exitCode = 1;
    yield 'no test ran\n';
  }
}
