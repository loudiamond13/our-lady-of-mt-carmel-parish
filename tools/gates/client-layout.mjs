// Checks where client files sit, that there is one stylesheet and that each test is beside its file.
// Usage: node tools/gates/client-layout.mjs [client folder]
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// WEB-02: the only folders under src that may hold files. A new one needs the owner's yes.
const folders = [
  'assets',
  'components',
  'hooks',
  'types',
  'utils',
  'ui',
  'lib',
  'core/api',
  'core/routes',
  'layouts',
  'modules/public/components',
  'modules/public/hooks',
  'modules/public/services',
  'modules/public/pages',
  'modules/admin/components',
  'modules/admin/hooks',
  'modules/admin/services',
  'modules/admin/pages',
];
const rootFiles = ['App.tsx', 'App.test.tsx', 'main.tsx', 'main.test.tsx', 'index.css'];
const stylesheet = 'src/index.css';

function problems(path, present) {
  const parts = path.split('/').slice(1);
  const name = parts.pop();
  const folder = parts.join('/');
  const found = [];

  if (folder === '') {
    if (!rootFiles.includes(name)) found.push(`only ${rootFiles.join(', ')} may sit directly in src`);
  } else if (!folders.includes(folder)) {
    const other = folders.find((allowed) => allowed === folder.toLowerCase());
    found.push(other ? `the folder differs only in letter case from src/${other}` : 'not one of the agreed folders');
  }
  if (/\.(css|scss|sass|less)$/i.test(name) && path !== stylesheet) {
    found.push(`${stylesheet} is the only stylesheet`);
  }
  if (/\.(js|jsx|mjs|cjs)$/i.test(name)) found.push('the client is TypeScript only');

  if (/\.spec\.tsx?$/i.test(name)) found.push('unit tests end in .test, .spec is for the browser tests');
  const tested = /^(.+)\.test\.tsx?$/.exec(name)?.[1];
  const beside = path.slice(0, -name.length);
  if (tested && !present.has(`${beside}${tested}.ts`) && !present.has(`${beside}${tested}.tsx`)) {
    found.push(`no ${tested}.ts or ${tested}.tsx beside this test`);
  }
  return found.length > 0 ? [{ path, message: found.join('; ') }] : [];
}

// Paths start at the client folder and use forward slashes.
export function checkLayout(paths) {
  const sources = paths.filter((path) => path.startsWith('src/')).sort();
  if (sources.length === 0) return [{ path: 'src', message: 'the source folder is empty or missing' }];
  const present = new Set(sources);
  return sources.flatMap((path) => problems(path, present));
}

function sourceFiles(client) {
  const source = join(client, 'src');
  if (!existsSync(source)) return [];
  return readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(client, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
}

function run(client = fileURLToPath(new URL('../../olmcp.client', import.meta.url))) {
  try {
    const findings = checkLayout(sourceFiles(client));
    for (const { path, message } of findings) console.error(`${path}: ${message}`);
    return findings.length > 0 ? 1 : 0;
  } catch (error) {
    console.error(`client layout check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2]);
