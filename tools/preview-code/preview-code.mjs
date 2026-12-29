// Makes a new preview code and shows it on the screen only (D-287). Nothing keeps it.
// Usage: node tools/preview-code/preview-code.mjs
// Type the code only into the host's control panel, never into a file or a chat.
// Exit codes: 0 shown, 2 refused.
import { randomInt } from 'node:crypto';

// Letters and digits without 0, O, 1, I and L, as PreviewPass.cs of the server allows them.
export const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const codeLength = 20;

// randomInt picks each letter equally often. The dashes are for reading; the server ignores them.
export const makeCode = (pick = randomInt) =>
  Array.from({ length: codeLength }, () => letters[pick(letters.length)])
    .join('')
    .match(/.{5}/g)
    .join('-');

export function run({ env, stdout, stderr }, make = makeCode) {
  const refuse = (why) => {
    stderr.write(`preview-code: ${why}\n`);
    return 2;
  };
  // A CI run keeps what it prints, and so does a file or another program.
  if (env.CI || env.GITHUB_ACTIONS) return refuse('it does not run in CI, where the output is kept.');
  if (!stdout.isTTY) return refuse('the output must go to a screen. Run it by itself in a PowerShell window.');
  stdout.write(`${make()}\n`);
  return 0;
}

// Anything but a plain import runs the command, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process);
