// The check before launch: prints every page of the app that is not ready yet (D-248).
// Usage: node tools/launch-check/not-ready.mjs [client folder]
// Exit codes: 0 every page is ready, 1 pages are left, 2 the check could not run.
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Both lists are plain data and types only, so Node reads them as they are.
const lists = [
  ['src/core/routes/pageList.ts', 'pageList'],
  ['src/modules/admin/pages/adminPageList.ts', 'adminPageList'],
];

const isEntry = (page) => typeof page?.address === 'string' && typeof page.ready === 'boolean';

async function read(client, [file, name]) {
  let list;
  try {
    list = (await import(pathToFileURL(join(client, file)).href))[name];
  } catch (error) {
    // An error of Node holds the full path, so only its code is shown.
    throw new Error(`${file} cannot be read (${error.code ?? error.name})`);
  }
  if (!Array.isArray(list) || list.length === 0) throw new Error(`${file} has no pages in ${name}`);
  if (!list.every(isEntry)) throw new Error(`an entry of ${name} has no address or no mark "ready"`);
  return list;
}

async function run(client = fileURLToPath(new URL('../../olmcp.client', import.meta.url))) {
  try {
    const pages = [];
    for (const list of lists) pages.push(...(await read(client, list)));
    const left = pages.filter((page) => !page.ready);
    if (left.length === 0) return 0;
    for (const { address } of left) console.log(address);
    const count = left.length === 1 ? '1 page is' : `${left.length} pages are`;
    console.error(`${count} not ready. The lock stays on until none is left.`);
    return 1;
  } catch (error) {
    console.error(`launch check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = await run(process.argv[2]);
