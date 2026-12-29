import { env } from 'node:process';

import config from '../playwright.config';
import { expect, test } from './support/watch';

// The config gives the app a database only when this is set.
const hasDatabase = Boolean(env.TestSql__Server);

test('the health answer matches the database', async ({ request }) => {
  const answer = await request.get('/health');

  expect(answer.status()).toBe(hasDatabase ? 200 : 503);
  expect(await answer.json()).toEqual({ app: 'ok', database: hasDatabase ? 'ok' : 'unavailable' });
});

// The JSON report holds webServer.env, so no database setting and no preview code may be there. Names
// only, so a failure shows no value. With two apps, test.info().config.webServer is null.
test('the config hands no database setting and no code to the report', () => {
  const names = [config.webServer].flat().map((server) => Object.keys(server?.env ?? {}).toSorted());
  const own = ['ASPNETCORE_ENVIRONMENT', 'ASPNETCORE_URLS', 'Logs__Folder', 'Preview__Lock'];

  expect(names).toEqual([own, own]);
});
