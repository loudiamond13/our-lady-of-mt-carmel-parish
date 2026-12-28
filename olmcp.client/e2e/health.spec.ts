import { env } from 'node:process';

import { expect, test } from '@playwright/test';

// The config gives the app a database only when this is set.
const hasDatabase = Boolean(env.TestSql__Server);

test('the health answer matches the database', async ({ request }) => {
  const answer = await request.get('/health');

  expect(answer.status()).toBe(hasDatabase ? 200 : 503);
  expect(await answer.json()).toEqual({ app: 'ok', database: hasDatabase ? 'ok' : 'unavailable' });
});

// The JSON report holds webServer.env, so no database setting may be there. Names only, so a failure shows no value.
test('the config hands no database setting to the report', () => {
  const names = Object.keys(test.info().config.webServer?.env ?? {}).toSorted();

  expect(names).toEqual(['ASPNETCORE_ENVIRONMENT', 'ASPNETCORE_URLS', 'Logs__Folder', 'Preview__Lock']);
});
