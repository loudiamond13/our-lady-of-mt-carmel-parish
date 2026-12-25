// Finds names, paths and addresses that secret scanners miss.
// --staged checks what is about to be committed, --message <file> checks a commit message,
// --history checks every commit, branch and tag.
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { readFileSync } from 'node:fs';
import { addedLines, diffOptions, git, logChanges, logSettings, withoutAttributes } from './git-changes.mjs';

const howToSet = 'Set it with: git config --local olmcp.privateWords <word list outside the repo, one word per line, saved as UTF-8>';

const allowedEmail = (address) => {
  const lower = address.toLowerCase();
  const domain = lower.slice(lower.indexOf('@') + 1);
  return (
    lower === 'noreply@anthropic.com' ||
    lower === 'git@github.com' ||
    lower === 'noreply@github.com' ||
    lower === 'support@github.com' ||
    domain === 'users.noreply.github.com' ||
    domain.endsWith('.test') ||
    /(^|\.)example\.[a-z]+$/.test(domain)
  );
};

const connectionKey =
  /\b(Database|Initial Catalog|User Id|Uid|Password|Pwd|Integrated Security|Trusted_Connection|TrustServerCertificate|Encrypt|AttachDbFilename)\s*=/i;
// This PC only, or a placeholder instead of a real name.
const allowedServer = /^((tcp:)?127\.0\.0\.1([,:]\d+)?$|(tcp:)?[$<]|\(localdb\)\\+[$<])/i;

// A server setting counts when it looks like a connection string, not like code.
const isServerSetting = (match, line) => {
  const [, key, before, after, double, single, bare] = match;
  const value = (double ?? single ?? bare).trim();
  if (value === '' || /^[=>]/.test(value) || allowedServer.test(value)) return false;
  // "address" is an ordinary word, so it needs a second connection setting on the line.
  const plain = /^addr/i.test(key) ? false : before === '' && after === '';
  return plain || connectionKey.test(line);
};

const rules = [
  {
    kind: 'local user path',
    pattern: /(?:\b[a-z]:|(?<![\w.])\/(?:mnt\/)?[a-z])[\\/]+Users[\\/]+(?!<)[^\\/\s"'`<>|*?]+/gi,
  },
  // "runner" is the user on every GitHub machine. The rule above reports a path that starts with a drive letter.
  { kind: 'home folder path', pattern: /(?<![\w.])\/(?:home|(?<!\b[A-Za-z]:\/)Users)\/(?!runner\b)[^\/\s"'`<>|*?$]+/g },
  { kind: 'LocalDB instance', pattern: /\(localdb\)[\\/]+(?![$<])[^\\/\s"'`;,)<>]+/gi },
  {
    kind: 'email address',
    // The look-behind keeps a long line quick: a name is only tried from its start.
    pattern: /(?<![\w.%+-])[\w.%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi,
    counts: (match) => !allowedEmail(match[0]),
  },
  {
    kind: 'connection string',
    pattern: /\b(Data Source|Server|Address|Addr)(\s*)=(\s*)(?:"([^"]*)"|'([^']*)'|([^;"'`]*))/gi,
    counts: isServerSetting,
  },
];

const wordRule = (word) => ({
  kind: 'private word',
  pattern: new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}])${word.normalize('NFC').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}\\p{N}])`,
    'giu',
  ),
});

// Never the whole match, however short it is.
const mask = (text) => `${text.slice(0, Math.min(2, text.length - 1))}***`;

function matches(text, words) {
  const line = text.normalize('NFC');
  return [...rules, ...words.map(wordRule)].flatMap(({ kind, pattern, counts }) =>
    [...line.matchAll(pattern)]
      .filter((match) => !counts || counts(match, line))
      .map((match) => ({ kind, text: match[0], column: match.index })),
  );
}

const maskAll = (text, words) =>
  matches(text, words).reduce((out, found) => out.replaceAll(found.text, mask(found.text)), text.normalize('NFC'));

export function findPrivateDetails(addedLines, words) {
  return addedLines
    .flatMap(({ file, line, text }) =>
      matches(text, words).map((found) => ({
        file: maskAll(file, words),
        line,
        column: found.column,
        kind: found.kind,
        masked: mask(found.text),
      })),
    )
    .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column);
}

function loadWords() {
  let path;
  try {
    path = git('config', '--type=path', '--get', 'olmcp.privateWords').trim();
  } catch {
    throw new Error(`the private word list is not set. ${howToSet}`);
  }
  let content;
  try {
    content = readFileSync(path, 'utf8');
  } catch {
    throw new Error(`the private word list cannot be read. ${howToSet}`);
  }
  if (content.includes('\0') || content.includes('\uFFFD')) {
    throw new Error(`the private word list is not UTF-8. ${howToSet}`);
  }
  const words = content
    .replace(/^\uFEFF/, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
  if (words.length === 0) throw new Error(`the private word list has no words. ${howToSet}`);
  return words;
}

// New files only. With renames off, a new name counts as a new file.
const nameOptions = ['--name-only', '--no-renames', '--diff-filter=A', '--no-color', '--no-ext-diff'];

function newNames(list) {
  const names = [];
  let commit = '';
  for (const row of list.split('\n')) {
    if (row.startsWith('commit:')) commit = `commit ${row.slice(7, 14)} `;
    else if (row !== '') names.push({ file: `${commit}${row} name`, line: 1, text: row });
  }
  return names;
}

const messageLines = (file, message) => message.split('\n').map((text, index) => ({ file, line: index + 1, text }));

function stagedLines() {
  const diff = (...options) => git(withoutAttributes(), '-c', 'core.quotePath=false', 'diff', '--cached', ...options);
  return [...newNames(diff(...nameOptions)), ...addedLines(diff(...diffOptions))];
}

function messageFile(path) {
  if (!path) throw new Error('name the message file');
  let message;
  try {
    message = readFileSync(path, 'utf8');
  } catch {
    throw new Error('the message file cannot be read');
  }
  return messageLines('commit message', message);
}

// Branch and tag names, and who wrote an annotated tag and what it says.
function refLines() {
  const format = '--format=%(refname)%00%(objecttype)%00%(taggername)%00%(taggeremail)%00%(contents)%00';
  const fields = git('for-each-ref', format, 'refs/heads', 'refs/remotes', 'refs/tags').split('\0');
  const details = [];
  for (let at = 0; at + 4 < fields.length; at += 5) {
    const [ref, type, tagger, address, message] = fields.slice(at, at + 5);
    const name = ref.trim();
    details.push({ file: `${name} name`, line: 1, text: name });
    if (type !== 'tag') continue;
    details.push({ file: `${name} tagger name`, line: 1, text: tagger });
    details.push({ file: `${name} tagger address`, line: 1, text: address });
    details.push(...messageLines(`${name} message`, message));
  }
  return details;
}

function historyLines() {
  const log = (...options) => git(withoutAttributes(), ...logSettings, ...logChanges, '--all', ...options);
  const changes = [...newNames(log(...nameOptions)), ...addedLines(log('-p', ...diffOptions))];
  const fields = git(...logSettings, 'log', '--all', '--format=%H%x00%an%x00%ae%x00%cn%x00%ce%x00%B%x00').split('\0');
  const details = [];
  for (let at = 0; at + 5 < fields.length; at += 6) {
    const [hash, authorName, author, committerName, committer, message] = fields.slice(at, at + 6);
    const commit = `commit ${hash.trim().slice(0, 7)}`;
    details.push({ file: `${commit} author name`, line: 1, text: authorName });
    details.push({ file: `${commit} author address`, line: 1, text: author });
    details.push({ file: `${commit} committer name`, line: 1, text: committerName });
    details.push({ file: `${commit} committer address`, line: 1, text: committer });
    details.push(...messageLines(`${commit} message`, message));
  }
  return [...changes, ...details, ...refLines()];
}

function run(mode, path) {
  const sources = { '--staged': stagedLines, '--message': messageFile, '--history': historyLines };
  let words = [];
  try {
    if (!Object.hasOwn(sources, mode)) throw new Error('use --staged, --message or --history');
    words = loadWords();
    const findings = findPrivateDetails(sources[mode](path), words);
    for (const { file, line, kind, masked } of findings) console.error(`${file}:${line}: ${kind}: ${masked}`);
    if (findings.length > 0) console.error(`private details found: ${findings.length}`);
    return findings.length > 0 ? 1 : 0;
  } catch (error) {
    console.error(`private details check could not run: ${maskAll(error.message, words)}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2], process.argv[3]);
