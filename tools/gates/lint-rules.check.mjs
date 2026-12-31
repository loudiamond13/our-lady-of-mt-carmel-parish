// Plants one file at a time beside a copy of the client's lint settings, and expects each rule to
// refuse the bad ones and to leave the good ones alone.
// It needs the client's packages, so it is not a *.test.mjs file: CI runs it after "npm ci".
// Usage: node --test tools/gates/lint-rules.check.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const client = fileURLToPath(new URL('../../olmcp.client/', import.meta.url));
const oxlint = join(client, 'node_modules', 'oxlint', 'bin', 'oxlint');

// The folder names of the client, so the overrides of the settings apply as they do there.
const trial = realpathSync.native(mkdtempSync(join(tmpdir(), 'olmcp-lint-')));
const packages = join(trial, 'node_modules');
copyFileSync(join(client, '.oxlintrc.json'), join(trial, '.oxlintrc.json'));
// A link, so the type-aware linter is found. It is taken away first, so only the link goes.
symlinkSync(join(client, 'node_modules'), packages, 'junction');
after(() => {
  unlinkSync(packages);
  rmSync(trial, { recursive: true, force: true });
});

const ours = ['no-restricted-globals', 'no-restricted-properties', 'no-restricted-imports'];

// The rules of ours that refuse this file.
function refusals(path, code) {
  const file = join(trial, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${code}\n`);
  try {
    const run = spawnSync(process.execPath, [oxlint, '-c', '.oxlintrc.json', '--format=json', path], {
      cwd: trial,
      encoding: 'utf8',
    });
    const { diagnostics, number_of_files: files } = JSON.parse(run.stdout);
    assert.equal(files, 1, `${path} was not linted`);
    const names = diagnostics.map(({ code: rule }) => /\((.+)\)$/.exec(rule ?? '')?.[1]);
    return [...new Set(names.filter((name) => ours.includes(name)))];
  } finally {
    rmSync(file);
  }
}

const FETCH = 'no-restricted-globals';
const PROPERTY = 'no-restricted-properties';
const IMPORTS = 'no-restricted-imports';

const call = "export const ask = () => fetch('/api/v1/things');";
const load = (from) => `export const load = () => import('${from}');`;
const take = (from) => `import { thing } from '${from}';\nexport const used = thing;`;
const adminPage = '@/modules/admin/pages/DashboardPage';

const bad = [
  // Only core/api calls fetch.
  [FETCH, 'src/modules/public/services/news.ts', call],
  [FETCH, 'src/modules/admin/services/news.ts', call],
  [FETCH, 'src/core/routes/loader.ts', call],
  [FETCH, 'src/App.tsx', call],
  [FETCH, 'e2e/direct.ts', call],
  [PROPERTY, 'src/modules/public/hooks/useNews.ts', "export const ask = () => window.fetch('/x');"],
  [PROPERTY, 'src/hooks/useThing.ts', "export const ask = () => globalThis.fetch('/x');"],
  [PROPERTY, 'src/lib/direct.ts', "export const ask = () => self.fetch('/x');"],
  [PROPERTY, 'src/utils/direct.ts', 'export const { fetch: ask } = window;'],

  // Icons come from lucide-react only, one by one by name.
  [IMPORTS, 'src/ui/Arrow.tsx', take('react-icons/fa')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('@heroicons/react/24/solid')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('@fortawesome/free-solid-svg-icons')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('@tabler/icons-react')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('@phosphor-icons/react')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('react-feather')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('lucide')],
  [IMPORTS, 'src/ui/Arrow.tsx', take('@lucide/lab')],
  [IMPORTS, 'src/ui/Arrow.tsx', "import * as all from 'lucide-react';\nexport const icons = all;"],
  [IMPORTS, 'src/ui/Arrow.tsx', "import { icons } from 'lucide-react';\nexport const all = icons;"],
  [IMPORTS, 'src/ui/Arrow.tsx', "export * from 'lucide-react';"],
  [IMPORTS, 'src/ui/Arrow.tsx', take('lucide-react/dist/esm/icons/menu')],
  [IMPORTS, 'src/ui/Arrow.tsx', load('lucide-react/dynamic')],
  [IMPORTS, 'src/modules/admin/components/Arrow.tsx', take('react-icons/fa')],
  [IMPORTS, 'src/core/routes/icons.ts', take('react-icons/fa')],
  [IMPORTS, 'src/core/api/icons.ts', take('react-icons/fa')],
  [IMPORTS, 'src/layouts/AdminLayout.tsx', "import * as all from 'lucide-react';\nexport const icons = all;"],

  // No admin code in public or shared files.
  [IMPORTS, 'src/modules/public/pages/HomePage.tsx', take('../../admin/pages/DashboardPage')],
  [IMPORTS, 'src/modules/public/pages/HomePage.tsx', load(adminPage)],
  [IMPORTS, 'src/ui/Button.tsx', take(adminPage)],
  [IMPORTS, 'src/components/Card.tsx', take('../modules/admin/components/Table')],
  [IMPORTS, 'src/hooks/useThing.ts', `export * from '${adminPage}';`],
  [IMPORTS, 'src/core/api/client.ts', take('../../modules/admin/services/users')],
  [IMPORTS, 'src/layouts/PublicLayout.tsx', take('./AdminLayout')],
  [IMPORTS, 'src/layouts/PublicFooter.tsx', take('@/layouts/AdminLayout')],
  // The first load of the portal is a public file.
  [IMPORTS, 'src/layouts/AdminFirstLoad.tsx', take('@/modules/admin/components/AdminSidebar')],
  [IMPORTS, 'src/App.tsx', take('./modules/admin/pages/DashboardPage')],
  [IMPORTS, 'src/main.tsx', "import './layouts/AdminLayout';"],
  [IMPORTS, 'src/lib/format.ts', `export type { Row } from '${adminPage}';`],
  // The router may load admin code on demand, and in no other way.
  [IMPORTS, 'src/core/routes/router.tsx', take(adminPage)],
  [IMPORTS, 'src/core/routes/router.tsx', `import Page from '${adminPage}';\nexport const used = Page;`],
  [IMPORTS, 'src/core/routes/router.tsx', `import * as page from '${adminPage}';\nexport const used = page;`],
  [IMPORTS, 'src/core/routes/router.tsx', `import '${adminPage}';`],
  [IMPORTS, 'src/core/routes/router.tsx', `export * from '${adminPage}';`],
  [IMPORTS, 'src/core/routes/router.tsx', take('../../layouts/AdminLayout')],
];

const good = [
  ['src/core/api/client.ts', call],
  ['src/core/api/client.ts', "export const ask = () => window.fetch('/x');"],
  ['src/core/routes/router.tsx', load(adminPage)],
  ['src/core/routes/router.tsx', load('../../layouts/AdminLayout')],
  ['src/modules/admin/pages/DashboardPage.tsx', take('../components/Table')],
  ['src/modules/admin/pages/DashboardPage.tsx', take('@/modules/admin/services/users')],
  ['src/layouts/AdminLayout.tsx', take('@/modules/admin/components/Sidebar')],
  ['src/layouts/AdminLayout.test.tsx', take('@/modules/admin/pages/DashboardPage')],
  ['src/ui/Menu.tsx', "import { Menu, type LucideIcon } from 'lucide-react';\nexport const icon: LucideIcon = Menu;"],
  // The project's own drawings are not an icon package.
  ['src/ui/Logo.tsx', take('./icons/LogoMark')],
  ['src/ui/Logo.tsx', take('@/components/BrandIcon')],
  ['src/modules/public/pages/HomePage.tsx', take('@/layouts/PublicLayout')],
];

const shown = (code) => code.split('\n')[0];

for (const [rule, path, code] of bad) {
  test(`${rule} refuses in ${path}: ${shown(code)}`, () => {
    assert.ok(refusals(path, code).includes(rule), 'the bad file was accepted');
  });
}

for (const [path, code] of good) {
  test(`${path} may hold: ${shown(code)}`, () => {
    assert.deepEqual(refusals(path, code), []);
  });
}
