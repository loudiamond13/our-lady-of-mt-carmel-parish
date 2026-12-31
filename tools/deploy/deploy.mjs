// The four actions of a deploy (D-306).
// Usage: node tools/deploy/deploy.mjs [folder of the package], with DEPLOY_ACTION set to dry-run,
// deploy, offline or online, and the login in HOST_SERVER, HOST_SITE, HOST_USER and HOST_PASSWORD.
// A deploy also needs the folder, SITE_ADDRESS and DEPLOY_DATABASE_SCRIPT=true (D-302).
// The log is public: only our own words and counts are printed.
// Exit codes: 0 done, 1 stopped or failed, 2 wrong use.
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { AddressError, healthAddress, waitForDown, waitForHealth } from './wait-for-health.mjs';
import { judgeListing, webDeploy, WebDeployError } from './web-deploy.mjs';

const offlinePage = 'app_offline.htm';
const pageFile = fileURLToPath(new URL(`./${offlinePage}`, import.meta.url));
// The app writes this file (D-304). It shows that a deploy left the folder `keep` alone.
const marker = 'keep/marker.txt';
// The host can hold a file for a moment, so a call that changes it is tried a few times.
const tries = 3;
const betweenTries = 5_000;
// SIGBREAK is Ctrl+Break on Windows.
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'];

const notChanged = 'The website was not changed.';
const offlineNow = 'The website is offline. Deploy an earlier package.';
const notUpAgain =
  'The offline page could not be put up again. The website may be online with a version that does not ' +
  'work. Run the action offline, or put app_offline.htm into the site folder by hand.';
const pageUnsure = 'The app was not changed, but the offline page may be up. Look at the website.';

class Stopped extends Error {}

// Only our own words. Any other error can hold a path or an address.
function reason(error) {
  const ours = [Stopped, WebDeployError, AddressError].some((kind) => error instanceof kind);
  return ours ? error.message : `An unexpected error (${error?.code ?? error?.name}).`;
}

function countFiles(folder) {
  try {
    return readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).length;
  } catch {
    return 0;
  }
}

const told = ({ added, changed, removed }, [add, change, remove]) =>
  `${added} ${add}, ${changed} ${change}, ${removed} ${remove}`;

async function again(label, work, { steps, stop }) {
  for (let tried = 1; ; tried += 1) {
    try {
      return await work();
    } catch (error) {
      if (tried === tries || stop?.aborted) throw error;
      steps.say(`${label}: trying again.`);
      await steps.sleep(betweenTries);
      if (stop?.aborted) throw error;
    }
  }
}

const putPage = ({ steps, target }) => steps.put(target, pageFile, offlinePage);

// What a failed deploy leaves behind. `page` says how far the offline page had come.
async function closing(page, context) {
  const { steps, target } = context;
  if (page === 'untouched') return notChanged;
  if (page === 'up') return offlineNow;
  if (page === 'asked') {
    try {
      return (await steps.has(target, offlinePage)) ? offlineNow : notChanged;
    } catch {
      return pageUnsure;
    }
  }
  // It was being taken down, or is down, so it goes up again (D-306). A signal does not stop this.
  try {
    await again('Offline page', () => putPage(context), { steps });
    steps.say('Offline page: up again.');
    return offlineNow;
  } catch (error) {
    steps.say(`Offline page: failed. ${reason(error)}`);
    return notUpAgain;
  }
}

async function deploy(context) {
  const { steps, target, stop, env, folder } = context;
  let page = 'untouched';
  let label;
  // No step starts after a stop signal.
  const next = (name) => {
    label = name;
    if (stop.aborted) throw new Stopped('A signal stopped the run.');
  };
  const notSeen = (word, more = '') =>
    new Stopped(stop.aborted ? 'A signal stopped the run.' : `The answer was: ${word}.${more}`);

  try {
    next('Database script');
    if (env.DEPLOY_DATABASE_SCRIPT !== 'true') {
      throw new Stopped('The box "I ran the database script of this version" is not ticked.');
    }
    steps.say('Database script: ticked.');

    next('Web Deploy');
    if (!steps.installed()) throw new Stopped('Web Deploy is not on this machine.');
    steps.say('Web Deploy: found.');

    // Checked before the offline page, so that a mistake here leaves the site online.
    next('Website address');
    const address = env.SITE_ADDRESS;
    if (!address) throw new Stopped('SITE_ADDRESS is not set.');
    healthAddress(address);
    steps.say('Website address: set.');

    next('Package');
    if (!folder) throw new Stopped('The folder of the package is not named.');
    const app = join(resolve(folder), 'app');
    const files = steps.files(app);
    if (!files) throw new Stopped('The package folder holds no app files.');
    steps.say(`Package: ${files} app files.`);

    next('Marker in keep');
    const marked = await steps.has(target, marker);
    steps.say(`Marker in keep: ${marked ? 'there' : 'not there'}.`);

    // Judged while the site is still online (D-257).
    next('Dry listing');
    const planned = steps.judge(await steps.list(target, app), files);
    steps.say(`Dry listing: ${told(planned, ['to add', 'to change', 'to remove'])}.`);

    next('Offline page');
    page = 'asked';
    await again(label, () => putPage(context), context);
    page = 'up';
    steps.say('Offline page: up.');

    next('Stop of the app');
    const down = await steps.waitForDown(address, { stop });
    if (down !== 'down') throw notSeen(down, ' No app file was copied.');
    steps.say('Stop of the app: seen.');

    next('Copy');
    const copied = await again(label, () => steps.sync(target, app), context);
    steps.say(`Copy: ${told(copied, ['added', 'changed', 'removed'])}.`);

    if (marked) {
      next('Marker in keep after the copy');
      if (!(await again(label, () => steps.has(target, marker), context))) {
        throw new Stopped('The marker is gone.');
      }
      steps.say('Marker in keep after the copy: there.');
    }

    next('Offline page');
    page = 'leaving';
    await again(label, () => steps.remove(target, offlinePage), context);
    steps.say('Offline page: down.');

    next('Health check');
    const health = await steps.waitForHealth(address, { stop });
    if (health !== 'healthy') throw notSeen(health);
    steps.say('Health check: healthy.');

    steps.say('The deploy is done.');
    return 0;
  } catch (error) {
    steps.say(`${label}: failed. ${reason(error)}`);
    steps.say(await closing(page, context));
    return 1;
  }
}

// One call to the host, its line, and what to say when it fails.
const single = (label, work, done, failed) => async (context) => {
  try {
    await work(context);
    context.steps.say(done);
    return 0;
  } catch (error) {
    context.steps.say(`${label}: failed. ${reason(error)}`);
    context.steps.say(failed);
    return 1;
  }
};

const actions = new Map([
  [
    'dry-run',
    // Checks the login, the port and the certificate, and writes nothing (DEP-04).
    single(
      'Dry run',
      ({ steps, target }) => steps.list(target, pageFile, offlinePage),
      'Dry run: the login, the port and the certificate are fine. Nothing was written.',
      notChanged,
    ),
  ],
  ['deploy', deploy],
  [
    'offline',
    single(
      'Offline page',
      (context) => again('Offline page', () => putPage(context), context),
      'Offline page: up.',
      'The offline page may not be up. Look at the website.',
    ),
  ],
  [
    'online',
    single(
      'Offline page',
      (context) => again('Offline page', () => context.steps.remove(context.target, offlinePage), context),
      'Offline page: down.',
      'The offline page may still be up. Look at the website.',
    ),
  ],
]);

export const machine = {
  ...webDeploy(),
  judge: judgeListing,
  files: countFiles,
  waitForDown,
  waitForHealth,
  sleep: (ms) => pause(ms),
  say: (line) => console.log(line),
  signals: process,
};

export async function run([folder], env, replaced = {}) {
  const steps = { ...machine, ...replaced };
  const action = actions.get(env.DEPLOY_ACTION);
  if (!action) {
    steps.say('deploy: DEPLOY_ACTION must be dry-run, deploy, offline or online.');
    return 2;
  }
  const target = {
    host: { server: env.HOST_SERVER, site: env.HOST_SITE, user: env.HOST_USER, password: env.HOST_PASSWORD },
  };
  const controller = new AbortController();
  const onSignal = () => controller.abort();
  for (const signal of stopSignals) steps.signals.on(signal, onSignal);
  try {
    return await action({ steps, target, env, folder, stop: controller.signal });
  } finally {
    for (const signal of stopSignals) steps.signals.off(signal, onSignal);
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = await run(process.argv.slice(2), process.env);
}
