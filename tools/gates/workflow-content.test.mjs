// What each workflow must hold, in order. Any other copy of one must fail here.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const folder = new URL('../../.github/workflows/', import.meta.url);
const read = (name) => readFileSync(new URL(name, folder), 'utf8').replaceAll('\r\n', '\n');

const lines = (...all) => all.join('\n');

// The throwaway SQL Server of a job. Each job that has one holds the same block.
const sqlService = [
  'services:',
  'sql:',
  'image: mcr.microsoft.com/mssql/server@sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901',
  'env:',
  'ACCEPT_EULA: "Y"',
  'MSSQL_PID: Developer',
  'MSSQL_MEMORY_LIMIT_MB: "2048"',
  'MSSQL_SA_PASSWORD: Ci-${{ github.run_id }}-${{ github.run_attempt }}',
  'SQLCMDPASSWORD: Ci-${{ github.run_id }}-${{ github.run_attempt }}',
  'ports:',
  '- "1433"',
  'options: >-',
  '--health-cmd "/opt/mssql-tools18/bin/sqlcmd -C -b -S localhost -U sa -Q \'SELECT 1\'"',
  '--health-interval 5s',
  '--health-timeout 5s',
  '--health-start-period 10s',
  '--health-retries 24',
];

// The job "mode" and the steps of a final job are the same in ci.yml and codeql.yml.
const modeJob = {
  settings: [
    'runs-on: ubuntu-24.04',
    'timeout-minutes: 5',
    'permissions:',
    'contents: read',
    'outputs:',
    'mode: ${{ steps.mode.outputs.mode }}',
  ],
  steps: [
    lines(
      'uses: actions/checkout',
      'with:',
      'fetch-depth: 2',
      'persist-credentials: false',
    ),
    lines(
      'uses: actions/setup-node',
      'with:',
      'node-version: 24.24.0',
    ),
    lines(
      'id: mode',
      'run: node tools/gates/ci-mode.mjs',
      'env:',
      'DRAFT: ${{ github.event.pull_request.draft }}',
    ),
  ],
};

const resultSteps = [
  lines(
    'uses: actions/checkout',
    'with:',
    'persist-credentials: false',
  ),
  lines(
    'uses: actions/setup-node',
    'with:',
    'node-version: 24.24.0',
  ),
  lines(
    'run: node tools/gates/gate-result.mjs',
    'env:',
    'MODE: ${{ needs.mode.outputs.mode }}',
    'RESULTS: ${{ toJSON(needs) }}',
  ),
];

// Checkout without a kept key, and the pinned Node.
const toolSteps = resultSteps.slice(0, 2);

// DEP-05: the stored login of the host and the address of the website.
const login = ['HOST_SERVER', 'HOST_SITE', 'HOST_USER', 'HOST_PASSWORD', 'SITE_ADDRESS'];
const loginLines = login.map((key) => `${key}: \${{ secrets.${key} }}`);

// What both jobs of deploy.yml hand to the download of the package.
const packageValues = ['env:', 'DEPLOY_COMMIT: ${{ inputs.sha }}', 'GH_TOKEN: ${{ github.token }}'];

const expected = {
  'ci.yml': {
    head: [
      'on:',
      '  pull_request:',
      '    branches: [main]',
      '    types: [opened, synchronize, reopened, ready_for_review]',
      '  push:',
      '    branches: [main]',
      '  workflow_call:',
      '    inputs:',
      '      browsers:',
      '        type: string',
      '        default: chromium',
      'permissions: {}',
      'concurrency:',
      '  group: ci-${{ github.event_name }}-${{ github.event_name == \'pull_request\' && github.event.pull_request.number || github.sha }}',
      '  cancel-in-progress: ${{ github.event_name == \'pull_request\' }}',
    ].join('\n'),
    jobs: {
      mode: modeJob,
      server: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' || needs.mode.outputs.mode == \'draft\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 15',
          'permissions:',
          'contents: read',
          ...sqlService,
          'env:',
          'TZ: America/New_York',
          'TESTINGPLATFORM_TELEMETRY_OPTOUT: "1"',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: node tools/gates/package-age.mjs',
          'run: dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode',
          'run: node tools/gates/runtime-packs.mjs',
          'run: dotnet tool restore',
          'run: node tools/gates/nuget-licenses.mjs',
          'run: dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-restore -c Release',
          'run: dotnet format OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --verify-no-changes --no-restore',
          'run: dotnet format OLMCP.Server/OLMCP.Server.csproj --verify-no-changes --no-restore',
          'run: bash tools/get-tools.sh mailpit',
          lines(
            'run: >-',
            'dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build -c Release',
            '--minimum-expected-tests 1 --fail-skips on',
            '--filter-not-trait "Category=Published"',
            '--filter-not-method OLMCP.Server.Tests.Data.TestDatabaseTests.WhatTheCleanUpLeftInPlaceIsNamedForTheOwner',
            '--coverlet --results-directory TestResults/coverage',
            'env:',
            'TestSql__Server: 127.0.0.1,${{ job.services.sql.ports[\'1433\'] }}',
            'TestSql__User: sa',
            'TestSql__Password: Ci-${{ github.run_id }}-${{ github.run_attempt }}',
          ),
          lines(
            'run: >-',
            'dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build -c Release',
            '--filter-method OLMCP.Server.Tests.Data.TestDatabaseTests.WhatTheCleanUpLeftInPlaceIsNamedForTheOwner',
            'env:',
            'TestSql__Server: 127.0.0.1,${{ job.services.sql.ports[\'1433\'] }}',
            'TestSql__User: sa',
            'TestSql__Password: Ci-${{ github.run_id }}-${{ github.run_attempt }}',
          ),
          'run: node tools/gates/coverage.mjs TestResults/coverage',
        ],
      },
      web: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' || needs.mode.outputs.mode == \'draft\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 20',
          'permissions:',
          'contents: read',
          'env:',
          'PLAYWRIGHT_SKIP_BROWSER_GC: "1"',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: bash tools/get-tools.sh betterleaks gitleaks',
          lines(
            'run: >-',
            'node --test --test-reporter=spec --test-reporter-destination=stdout',
            '--test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr',
            '"tools/**/*.test.mjs"',
          ),
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          'run: node tools/gates/client-layout.mjs',
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm audit',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run typecheck',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run lint',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: >-',
            'node --test --test-reporter=spec --test-reporter-destination=stdout',
            '--test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr',
            'tools/gates/lint-rules.check.mjs',
          ),
          lines(
            'run: npm run format:check',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm exec --no -- playwright install --with-deps chromium',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run test:coverage -- --reporter=default --reporter=json --outputFile.json=../TestResults/vitest.json',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/client-reports.mjs vitest TestResults/vitest.json',
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run build:report',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot',
          'run: node tools/gates/theme-tokens.mjs OLMCP.Server/wwwroot',
        ],
      },
      browser: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 40',
          'permissions:',
          'contents: read',
          // D-342: one job for each browser.
          'strategy:',
          'fail-fast: false',
          'matrix:',
          'browser: ${{ fromJSON(inputs.browsers == \'all\' && \'["chromium", "firefox", "webkit"]\' || \'["chromium"]\') }}',
          ...sqlService,
          'env:',
          'RestoreLockedMode: "true"',
          'PLAYWRIGHT_SKIP_BROWSER_GC: "1"',
          'TZ: America/New_York',
          'E2E_BROWSER: ${{ matrix.browser }}',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm exec --no -- playwright install --with-deps "$E2E_BROWSER"',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          'run: dotnet restore OLMCP.Server/OLMCP.Server.csproj --locked-mode',
          'run: dotnet build OLMCP.Server/OLMCP.Server.csproj --no-restore -c Release',
          'run: dotnet tool restore',
          'run: node tools/gates/migration-script.mjs full TestResults/migrations.sql',
          lines(
            'run: node tools/gates/apply-migrations.mjs "$SQL_CONTAINER" olmcp_ci TestResults/migrations.sql',
            'env:',
            'SQL_CONTAINER: ${{ job.services.sql.id }}',
          ),
          'run: dotnet dev-certs https',
          lines(
            'run: npm run e2e',
            'working-directory: olmcp.client',
            'env:',
            'TestSql__Server: 127.0.0.1,${{ job.services.sql.ports[\'1433\'] }}',
            'TestSql__User: sa',
            'TestSql__Password: Ci-${{ github.run_id }}-${{ github.run_attempt }}',
            'E2E_DATABASE: olmcp_ci',
          ),
          lines(
            'if: ${{ !cancelled() }}',
            'run: node tools/gates/client-reports.mjs playwright TestResults/playwright.json',
          ),
        ],
      },
      'published-app': {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'runs-on: windows-2025-vs2026',
          'timeout-minutes: 20',
          'permissions:',
          'contents: read',
          'env:',
          'LOCALDB_NAME: olmcp-ci',
          'TESTINGPLATFORM_TELEMETRY_OPTOUT: "1"',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines('run: bash tools/get-tools.sh betterleaks', 'shell: bash'),
          lines('run: tools/bin/betterleaks version', 'shell: bash'),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          lines(
            'run: >-',
            'node --test --test-reporter=spec --test-reporter-destination=stdout',
            '--test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr',
            'tools/deploy/keep-rules.check.mjs',
          ),
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          'run: dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode',
          'run: dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-restore -c Release',
          'run: sqllocaldb create $env:LOCALDB_NAME -s',
          'run: sqllocaldb info $env:LOCALDB_NAME',
          lines(
            'run: >-',
            'dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build -c Release',
            '--filter-trait "Category=Published" --fail-skips on --minimum-expected-tests 1',
            'env:',
            'TestSql__Server: (localdb)\\${{ env.LOCALDB_NAME }}',
          ),
        ],
      },
      zap: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'permissions:',
          'contents: read',
          'security-events: write',
          'uses: ./.github/workflows/zap.yml # zizmor: ignore[self-repository]',
        ],
        steps: [],
      },
      lighthouse: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 25',
          'permissions:',
          'contents: read',
          'env:',
          'PLAYWRIGHT_SKIP_BROWSER_GC: "1"',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm exec --no -- playwright install --with-deps chromium',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          'run: dotnet restore OLMCP.Server/OLMCP.Server.csproj --locked-mode',
          'run: dotnet publish OLMCP.Server/OLMCP.Server.csproj --configuration Release -p:RestoreLockedMode=true --output "$RUNNER_TEMP/app"',
          'run: dotnet dev-certs https',
          'run: node tools/with-app.mjs "$RUNNER_TEMP/app" -- node tools/run-lighthouse.mjs https://127.0.0.1:7218/ "$RUNNER_TEMP/lighthouse"',
          'run: node tools/gates/lighthouse-scores.mjs "$RUNNER_TEMP/lighthouse" https://127.0.0.1:7218/',
        ],
      },
      package: {
        settings: [
          'needs: [mode, server, web, browser, published-app, zap, lighthouse]',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 25',
          'permissions:',
          'contents: read',
          ...sqlService,
          'env:',
          'RestoreLockedMode: "true"',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'fetch-depth: 2',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: bash tools/get-tools.sh betterleaks gitleaks',
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          lines(
            'run: npm run build:report',
            'working-directory: olmcp.client',
          ),
          'run: dotnet restore OLMCP.Server/OLMCP.Server.csproj --locked-mode',
          'run: node tools/gates/runtime-packs.mjs',
          'run: dotnet tool restore',
          'run: dotnet publish OLMCP.Server/OLMCP.Server.csproj --configuration Release --runtime win-x64 --self-contained -p:RestoreLockedMode=true --output TestResults/package/app',
          'run: node tools/gates/migration-script.mjs full TestResults/package/database/migrations.sql',
          'run: node tools/gates/notices.mjs TestResults/package/app TestResults/client-report/licenses.json TestResults/package/THIRD-PARTY-NOTICES.txt',
          lines(
            'run: node tools/gates/apply-migrations.mjs "$SQL_CONTAINER" olmcp_ci TestResults/package/database/migrations.sql',
            'env:',
            'SQL_CONTAINER: ${{ job.services.sql.id }}',
          ),
          lines(
            'if: github.event_name == \'pull_request\'',
            'run: node tools/gates/migration-script.mjs new-part',
          ),
          'run: node tools/gates/package-content.mjs TestResults/package',
          lines(
            'id: upload',
            'if: github.event_name == \'push\' && github.ref == \'refs/heads/main\'',
            'uses: actions/upload-artifact',
            'with:',
            'name: olmcp-${{ github.sha }}',
            'path: TestResults/package',
            'if-no-files-found: error',
            'retention-days: 90',
          ),
          lines(
            'if: github.event_name == \'push\' && github.ref == \'refs/heads/main\'',
            'run: echo "Package $NAME, digest $DIGEST" >> "$GITHUB_STEP_SUMMARY"',
            'env:',
            'NAME: olmcp-${{ github.sha }}',
            'DIGEST: ${{ steps.upload.outputs.artifact-digest }}',
          ),
        ],
      },
      'gate-result': {
        settings: [
          'name: gate result',
          'if: ${{ always() }}',
          'needs: [mode, server, web, browser, published-app, zap, lighthouse, package]',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 5',
          'permissions:',
          'contents: read',
        ],
        steps: resultSteps,
      },
    },
  },
  // CI-09. D-153: "scan" may write security findings, and no other job may write.
  'codeql.yml': {
    head: [
      'on:',
      '  pull_request:',
      '    branches: [main]',
      '    types: [opened, synchronize, reopened, ready_for_review]',
      '  push:',
      '    branches: [main]',
      '  schedule:',
      '    - cron: "47 4 * * 1"',
      '      timezone: "America/Chicago"',
      'permissions: {}',
      'concurrency:',
      '  group: codeql-${{ github.event_name }}-${{ github.event_name == \'pull_request\' && github.event.pull_request.number || github.sha }}',
      '  cancel-in-progress: ${{ github.event_name == \'pull_request\' }}',
    ].join('\n'),
    jobs: {
      mode: modeJob,
      scan: {
        settings: [
          'needs: mode',
          'if: ${{ needs.mode.outputs.mode == \'full\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 30',
          'permissions:',
          'contents: read',
          'security-events: write',
          'strategy:',
          'fail-fast: false',
          'matrix:',
          'language: [csharp, javascript-typescript]',
          // D-200: the whole code is scanned, also on a pull request.
          'env:',
          'CODEQL_ACTION_DIFF_INFORMED_QUERIES: "false"',
        ],
        steps: [
          // D-198: no scan while debug logging is on.
          lines(
            'if: runner.debug == \'1\'',
            'run: echo "Debug logging is on, so the scan does not run." && exit 1',
          ),
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'if: matrix.language == \'csharp\'',
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          lines(
            'if: matrix.language == \'csharp\'',
            'run: dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode',
          ),
          lines(
            'uses: github/codeql-action/init',
            'with:',
            'languages: ${{ matrix.language }}',
            'build-mode: none',
          ),
          lines(
            'uses: github/codeql-action/analyze',
            'with:',
            'category: /language:${{ matrix.language }}',
            'output: ${{ runner.temp }}/codeql',
            'upload-database: false',
          ),
          'run: node tools/gates/findings.mjs codeql "$RUNNER_TEMP/codeql"',
        ],
      },
      'codeql-result': {
        settings: [
          'name: codeql result',
          'if: ${{ always() }}',
          'needs: [mode, scan]',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 5',
          'permissions:',
          'contents: read',
        ],
        steps: resultSteps,
      },
    },
  },
  // DEP-01, D-303: only the owner starts a deploy. D-325: "check" scans with both scanners, and the
  // Windows machine of "deploy" with betterleaks only.
  'deploy.yml': {
    head: [
      'on:',
      '  workflow_dispatch:',
      '    inputs:',
      '      action:',
      '        description: What to do',
      '        type: choice',
      '        options: [dry-run, deploy, offline, online]',
      '        default: dry-run',
      '      sha:',
      '        description: Full commit id of main (for deploy only)',
      '        type: string',
      '      database_script:',
      '        description: I ran the database script of this version',
      '        type: boolean',
      '        default: false',
      'permissions: {}',
      'concurrency:',
      '  group: deploy',
      '  cancel-in-progress: false',
    ].join('\n'),
    jobs: {
      check: {
        settings: [
          'if: ${{ inputs.action == \'deploy\' && github.ref == \'refs/heads/main\' }}',
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 15',
          'permissions:',
          'contents: read',
          'actions: read',
        ],
        steps: [
          ...toolSteps,
          'run: bash tools/get-tools.sh betterleaks gitleaks',
          lines('run: node tools/deploy/download-package.mjs "$RUNNER_TEMP/package"', ...packageValues),
        ],
      },
      deploy: {
        settings: [
          'needs: check',
          'if: ${{ !cancelled() && github.ref == \'refs/heads/main\' && (inputs.action != \'deploy\' || needs.check.result == \'success\') }}',
          'runs-on: windows-2025-vs2026',
          'environment: production',
          'timeout-minutes: 45',
          'permissions:',
          'contents: read',
          'actions: read',
        ],
        steps: [
          ...toolSteps,
          lines('if: inputs.action == \'deploy\'', 'run: bash tools/get-tools.sh betterleaks', 'shell: bash'),
          lines(
            'if: inputs.action == \'deploy\'',
            'run: node tools/deploy/download-package.mjs "$env:RUNNER_TEMP/package" betterleaks',
            ...packageValues,
          ),
          lines(
            'run: node tools/deploy/deploy.mjs "$env:RUNNER_TEMP/package"',
            'env:',
            'DEPLOY_ACTION: ${{ inputs.action }}',
            'DEPLOY_DATABASE_SCRIPT: ${{ inputs.database_script }}',
            ...loginLines,
          ),
        ],
      },
    },
  },
  'hygiene.yml': {
    head: [
      'on:',
      '  pull_request:',
      '    branches: [main]',
      '    types: [opened, synchronize, reopened, ready_for_review, edited]',
      '  push:',
      '    branches: [main]',
      'permissions: {}',
      'concurrency:',
      '  group: hygiene-${{ github.event_name == \'pull_request\' && github.event.pull_request.number || github.sha }}',
      '  cancel-in-progress: ${{ github.event_name == \'pull_request\' }}',
    ].join('\n'),
    jobs: {
      hygiene: {
        settings: [
          'runs-on: ubuntu-24.04',
          'timeout-minutes: 10',
          'permissions:',
          'contents: read',
          'env:',
          'BASE_SHA: ${{ github.event_name == \'pull_request\' && github.event.pull_request.base.sha || github.event.before }}',
          'HEAD_SHA: ${{ github.event_name == \'pull_request\' && github.event.pull_request.head.sha || github.event.after }}',
        ],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'fetch-depth: 0',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: bash tools/get-tools.sh gitleaks betterleaks actionlint zizmor',
          lines(
            'run: |',
            'found="$(find . -path ./.git -prune -o \\( -name .gitleaksignore -o -name .betterleaksignore -o -name .gitleaks.toml -o -name .betterleaks.toml \\) -print)"',
            'if [ -n "$found" ]; then',
            'printf \'Remove these, they can hide a secret:\\n%s\\n\' "$found"',
            'exit 1',
            'fi',
          ),
          'run: node tools/gates/hidden-files.mjs --range',
          lines(
            'run: |',
            'range=("$BASE_SHA..$HEAD_SHA")',
            'if [[ "$BASE_SHA" =~ ^0+$ ]]; then range=(--full-history --all); fi',
            'git rev-list --count "${range[@]}"',
            'for scanner in gitleaks betterleaks; do',
            '"tools/bin/$scanner" git --redact --ignore-gitleaks-allow --verbose --no-banner --no-color \\',
            '--log-opts="--diff-merges=first-parent ${range[*]}" .',
            'done',
          ),
          'run: node tools/gates/scan-text.mjs --range gitleaks betterleaks',
          lines(
            'env:',
            'PR_TITLE: ${{ github.event.pull_request.title }}',
            'run: |',
            '[ "$GITHUB_EVENT_NAME" = "pull_request" ] || unset PR_TITLE',
            'node tools/gates/commit-titles.mjs',
          ),
          'run: node --test tools/gates/project-settings.test.mjs tools/merge/merge-rules.test.mjs',
          'run: node tools/gates/workflow-rules.mjs',
          'run: tools/bin/actionlint',
          'run: tools/bin/zizmor --offline .github/workflows',
          lines(
            'if: github.event_name == \'pull_request\'',
            'uses: actions/dependency-review-action',
            'with:',
            'fail-on-severity: low',
            'fail-on-scopes: runtime, development, unknown',
            'allow-licenses: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD',
            'allow-dependencies-licenses: >-',
            'pkg:npm/axe-core,',
            'pkg:npm/%40axe-core/playwright,',
            'pkg:npm/lightningcss,',
            'pkg:npm/lightningcss-android-arm64,',
            'pkg:npm/lightningcss-darwin-arm64,',
            'pkg:npm/lightningcss-darwin-x64,',
            'pkg:npm/lightningcss-freebsd-x64,',
            'pkg:npm/lightningcss-linux-arm-gnueabihf,',
            'pkg:npm/lightningcss-linux-arm64-gnu,',
            'pkg:npm/lightningcss-linux-arm64-musl,',
            'pkg:npm/lightningcss-linux-x64-gnu,',
            'pkg:npm/lightningcss-linux-x64-musl,',
            'pkg:npm/lightningcss-win32-arm64-msvc,',
            'pkg:npm/lightningcss-win32-x64-msvc,',
            'pkg:npm/%40fontsource-variable/red-hat-display,',
            'pkg:npm/%40fontsource-variable/red-hat-text,',
            'pkg:nuget/Microsoft.Identity.Client.NativeInterop',
          ),
        ],
      },
    },
  },
  // CI-11: the same jobs once a week, with every browser. D-129: no issue is opened.
  'weekly.yml': {
    head: [
      'on:',
      '  schedule:',
      '    - cron: "17 4 * * 1"',
      '      timezone: "America/Chicago"',
      '  workflow_dispatch:',
      'permissions: {}',
      'concurrency:',
      '  group: weekly',
      '  cancel-in-progress: false',
    ].join('\n'),
    jobs: {
      'full-suite': {
        settings: ['permissions:', 'contents: read', 'security-events: write', 'uses: ./.github/workflows/ci.yml # zizmor: ignore[self-repository]', 'with:', 'browsers: all'],
        steps: [],
      },
    },
  },
  'zap.yml': {
    head: ['on:', '  workflow_call:', 'permissions: {}'].join('\n'),
    jobs: {
      scan: {
        // D-149: these two rights and no other.
        settings: ['runs-on: ubuntu-24.04', 'timeout-minutes: 20', 'permissions:', 'contents: read', 'security-events: write'],
        steps: [
          lines(
            'uses: actions/checkout',
            'with:',
            'persist-credentials: false',
          ),
          lines(
            'uses: actions/setup-dotnet',
            'with:',
            'global-json-file: global.json',
          ),
          lines(
            'uses: actions/setup-node',
            'with:',
            'node-version: 24.24.0',
          ),
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          lines(
            'run: npm ci',
            'working-directory: olmcp.client',
          ),
          'run: node tools/gates/licenses.mjs --installed',
          lines(
            'run: npm run build',
            'working-directory: olmcp.client',
          ),
          'run: dotnet restore OLMCP.Server/OLMCP.Server.csproj --locked-mode',
          'run: dotnet publish OLMCP.Server/OLMCP.Server.csproj --configuration Release -p:RestoreLockedMode=true --output "$RUNNER_TEMP/app"',
          'run: dotnet dev-certs https',
          'run: mkdir -m 777 "$RUNNER_TEMP/zap"',
          'run: cp tools/zap-plan.yaml "$RUNNER_TEMP/zap/zap-plan.yaml"',
          lines(
            'run: |',
            'code=0',
            'node tools/with-app.mjs "$RUNNER_TEMP/app" --log "$RUNNER_TEMP/zap.log" -- \\',
            'docker run --rm --network host -v "$RUNNER_TEMP/zap:/zap/wrk:rw" \\',
            'ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c \\',
            'zap.sh -cmd -silent -config alert.systemicLimit=0 -autorun /zap/wrk/zap-plan.yaml || code=$?',
            'node tools/gates/findings.mjs zap "$RUNNER_TEMP/zap/report.json" "$code" --sarif "$RUNNER_TEMP/zap.sarif"',
          ),
          // D-122: the small file of the findings, also after a red scan.
          lines(
            'if: ${{ !cancelled() }}',
            'uses: github/codeql-action/upload-sarif',
            'with:',
            'sarif_file: ${{ runner.temp }}/zap.sarif',
            'category: zap',
          ),
        ],
      },
    },
  },
};

// In a folded text (">-") a line that starts with "#" is no comment: it cuts the command short.
function withoutComments(text) {
  let folded = Infinity;
  return text.split('\n').filter((line) => {
    if (line.trim() === '') return false;
    const indent = line.search(/\S/);
    if (indent <= folded) folded = Infinity;
    if (/: >[-+]?$/.test(line)) folded = indent;
    return indent > folded || !/^\s*#/.test(line);
  });
}

// Versions are left out: every action must be fixed to a commit, and another check reads that.
const withoutVersion = (line) => line.replace(/(uses: [\w./-]+)@[0-9a-f]{40}( #.*)?$/, '$1');

// The lines below each key at this column.
function blocks(lines, column) {
  const found = new Map();
  let current;
  for (const line of lines) {
    const key = new RegExp(`^ {${column}}([\\w-]+):`).exec(line)?.[1];
    if (key) found.set(key, (current = []));
    current?.push(line);
  }
  return found;
}

// The lines of each step, without its name.
function stepsOf(lines) {
  const steps = [];
  for (const line of lines) {
    if (line.startsWith('      - ')) steps.push([]);
    steps.at(-1)?.push(withoutVersion(line.replace(/^ {6}- /, '        ')));
  }
  return steps.map((step) =>
    step.filter((line) => !/^ {8}name:/.test(line)).map((line) => line.trim()).join('\n'),
  );
}

function contentOf(text) {
  const top = blocks(withoutComments(text), 0);
  const head = [...top].filter(([key]) => key !== 'name' && key !== 'jobs').flatMap(([, block]) => block);
  const jobs = {};
  for (const [id, block] of blocks((top.get('jobs') ?? []).slice(1), 2)) {
    const parts = blocks(block.slice(1), 4);
    jobs[id] = {
      settings: [...parts].filter(([key]) => key !== 'steps').flatMap(([, lines]) => lines.map((line) => line.trim())),
      steps: stepsOf(parts.get('steps')?.slice(1) ?? []),
    };
  }
  return { head: head.join('\n'), jobs };
}

test('every workflow holds exactly the settings and steps on its list', () => {
  const names = readdirSync(folder).sort();
  assert.deepEqual(names, Object.keys(expected).sort(), 'each workflow needs an entry on the list');
  for (const name of names) assert.deepEqual(contentOf(read(name)), expected[name], name);
});

// D-191: zizmor skips one rule for the two calls of our own workflows, and nothing else.
test('only the two calls of our own workflows are skipped by zizmor', () => {
  const found = readdirSync(folder)
    .sort()
    .flatMap((name) =>
      read(name)
        .split('\n')
        .filter((line) => /zizmor:/i.test(line))
        .map((line) => `${name}: ${line.trim()}`),
    );
  assert.deepEqual(found, [
    'ci.yml: uses: ./.github/workflows/zap.yml # zizmor: ignore[self-repository]',
    'weekly.yml: uses: ./.github/workflows/ci.yml # zizmor: ignore[self-repository]',
  ]);
});

test('D-197: every part of the CodeQL action is at the approved commit', () => {
  const found = readdirSync(folder)
    .sort()
    .flatMap((name) =>
      withoutComments(read(name))
        .filter((line) => line.includes('github/codeql-action'))
        .map((line) => `${name}: ${line.trim().replace(/^- /, '')}`),
    );
  const use = (name, part) => `${name}: uses: github/codeql-action/${part}@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4.39.7`;
  assert.deepEqual(found, [use('codeql.yml', 'init'), use('codeql.yml', 'analyze'), use('zap.yml', 'upload-sarif')]);
});

// Each line that names a stored secret, but for the login in the one step of deploy.yml that needs it.
function secretProblems(name, text) {
  const naming = (all) => all.map((line) => line.trim()).filter((line) => /\bsecrets\b/i.test(line));
  const found = naming(withoutComments(text));
  if (name !== 'deploy.yml') return found;
  const steps = contentOf(text).jobs.deploy?.steps ?? [];
  const given = steps.find((step) => step.startsWith('run: node tools/deploy/deploy.mjs '))?.split('\n') ?? [];
  for (const line of loginLines) {
    const at = found.indexOf(line);
    if (at >= 0 && given.includes(line)) found.splice(at, 1);
  }
  return found;
}

// D-303: each job that names an environment, but for "deploy" with "production".
function environmentProblems(name, text) {
  return Object.entries(contentOf(text).jobs).flatMap(([id, { settings }]) =>
    settings
      .filter((line) => line.startsWith('environment'))
      .map((line) => `${name} ${id}: ${line}`)
      .filter((found) => found !== 'deploy.yml deploy: environment: production'),
  );
}

// T-03-35: a command of a deploy is one line, and GitHub fills nothing into its text.
function commandProblems(name, text) {
  if (name !== 'deploy.yml') return [];
  return withoutComments(text).filter((line) => /^\s*(- )?(run|shell):.*(\$\{\{|[|>][+-]?$)/.test(line));
}

// The only other installs that may name less than both scanners, each as one exact text.
const allowedInstalls = [
  // D-332: the Windows job of CI tries the install of the deploy machine. It scans nothing.
  'ci.yml published-app: run: bash tools/get-tools.sh betterleaks',
  // D-416: Mailpit is the test inbox. It scans nothing.
  'ci.yml server: run: bash tools/get-tools.sh mailpit',
];

// D-325: each command that works with one scanner only, outside the job "deploy" of deploy.yml.
function scannerProblems(name, text) {
  const oneOnly = (line) =>
    (line.includes('get-tools.sh') && !(line.includes('betterleaks') && line.includes('gitleaks'))) ||
    /(package-content|download-package)\.mjs +("[^"]*"|[^ "]+) +\S/.test(line);
  return Object.entries(contentOf(text).jobs)
    .filter(([id]) => !(name === 'deploy.yml' && id === 'deploy'))
    .flatMap(([id, { steps }]) =>
      steps
        .flatMap((step) => step.split('\n'))
        .filter(oneOnly)
        .map((line) => `${name} ${id}: ${line}`)
        .filter((found) => !allowedInstalls.includes(found)),
    );
}

test('DEP-01: the deploy workflow is there, and only a press of Run starts it', () => {
  const names = readdirSync(folder);
  assert.ok(names.includes('deploy.yml'), 'the deploy workflow is missing');
  const on = blocks(withoutComments(read('deploy.yml')), 0).get('on');
  assert.deepEqual(
    on.filter((line) => /^ {2}\S/.test(line)),
    ['  workflow_dispatch:'],
  );
  for (const name of names.filter((name) => name !== 'deploy.yml')) {
    assert.doesNotMatch(withoutComments(read(name)).join('\n'), /deploy\.yml|gh workflow/i, name);
  }
});

for (const [rule, problems] of [
  ['DEP-05: a stored secret is only the login, in the step of deploy.mjs', secretProblems],
  ['D-303: only the job "deploy" names an environment', environmentProblems],
  ['T-03-35: no command of a deploy holds a value from GitHub', commandProblems],
  ['D-325, D-332: only the job "deploy" scans with one scanner', scannerProblems],
]) {
  test(rule, () => {
    const names = readdirSync(folder);
    assert.ok(names.length >= 3);
    for (const name of names) assert.deepEqual(problems(name, read(name)), [], name);
  });
}

test('D-332: the Windows job of CI installs betterleaks with the lines of the deploy', () => {
  const install = (name, job) =>
    contentOf(read(name))
      .jobs[job].steps.filter((step) => step.includes('get-tools.sh'))
      .map((step) => step.split('\n').filter((line) => !line.startsWith('if:')));
  assert.deepEqual(install('ci.yml', 'published-app'), install('deploy.yml', 'deploy'));
});

test('D-333: each field of the Run window has plain words', () => {
  const words = withoutComments(read('deploy.yml'))
    .filter((line) => /^ {8}description:/.test(line))
    .map((line) => line.trim());
  assert.deepEqual(words, [
    'description: What to do',
    'description: Full commit id of main (for deploy only)',
    'description: I ran the database script of this version',
  ]);
});

const inCheck = '          DEPLOY_COMMIT: ${{ inputs.sha }}\n';
const password = '          HOST_PASSWORD: ${{ secrets.HOST_PASSWORD }}\n';

for (const [what, problems, name, from, to] of [
  ['a stored secret in the check job', secretProblems, 'deploy.yml', inCheck, inCheck + password],
  ['a secret that is not on the list', secretProblems, 'deploy.yml', 'secrets.HOST_PASSWORD', 'secrets.OTHER_PASSWORD'],
  ['a listed name with another secret', secretProblems, 'deploy.yml', 'secrets.HOST_USER', 'secrets.HOST_PASSWORD'],
  ['one secret given twice', secretProblems, 'deploy.yml', password, password + password],
  ['the login given to the whole job', secretProblems, 'deploy.yml', '    environment: production\n', `    environment: production\n    env:\n      HOST_PASSWORD: \${{ secrets.HOST_PASSWORD }}\n`],
  ['all secrets at once', secretProblems, 'deploy.yml', '${{ secrets.HOST_SITE }}', '${{ toJSON(secrets) }}'],
  ['a stored secret', secretProblems, 'ci.yml', '      TZ: America/New_York\n', '      TZ: America/New_York\n      HOST_PASSWORD: ${{ secrets.HOST_PASSWORD }}\n'],
  ['secrets handed to a called workflow', secretProblems, 'weekly.yml', '      browsers: all\n', '      browsers: all\n    secrets: inherit\n'],
  ['the environment on the check', environmentProblems, 'deploy.yml', '    runs-on: ubuntu-24.04\n', '    runs-on: ubuntu-24.04\n    environment: production\n'],
  ['the environment on another job', environmentProblems, 'ci.yml', '  web:\n', '  web:\n    environment: production\n'],
  ['another environment', environmentProblems, 'deploy.yml', 'environment: production', 'environment: other'],
  ['an input inside a command', commandProblems, 'deploy.yml', '"$RUNNER_TEMP/package"\n', '"$RUNNER_TEMP/package" ${{ inputs.sha }}\n'],
  ['a command in a block', commandProblems, 'deploy.yml', 'run: bash tools/get-tools.sh betterleaks gitleaks', 'run: |\n          echo ok'],
  ['a check with one scanner', scannerProblems, 'deploy.yml', '"$RUNNER_TEMP/package"\n', '"$RUNNER_TEMP/package" betterleaks\n'],
  ['a check that installs one scanner', scannerProblems, 'deploy.yml', 'get-tools.sh betterleaks gitleaks', 'get-tools.sh betterleaks'],
  ['a package check with one scanner', scannerProblems, 'ci.yml', 'package-content.mjs TestResults/package\n', 'package-content.mjs TestResults/package betterleaks\n'],
  ['a package job that installs one scanner', scannerProblems, 'ci.yml', /(\n  package:\n[\s\S]*?get-tools\.sh betterleaks) gitleaks/, (all, start) => start],
  ['a web job that installs one scanner', scannerProblems, 'ci.yml', 'get-tools.sh betterleaks gitleaks', 'get-tools.sh betterleaks'],
  ['the install of the Windows job in another job', scannerProblems, 'ci.yml', /\n  lighthouse:\n[\s\S]*?\n    steps:\n/, (start) => `${start}      - run: bash tools/get-tools.sh betterleaks\n        shell: bash\n`],
  ['another single scanner in the Windows job', scannerProblems, 'ci.yml', 'get-tools.sh betterleaks\n', 'get-tools.sh gitleaks\n'],
  ['the install of the test inbox in another job', scannerProblems, 'ci.yml', /\n  lighthouse:\n[\s\S]*?\n    steps:\n/, (start) => `${start}      - run: bash tools/get-tools.sh mailpit\n`],
  ['the install of the test inbox in another workflow', scannerProblems, 'hygiene.yml', /      - run: bash tools\/get-tools\.sh .*\n/, (step) => `${step}      - run: bash tools/get-tools.sh mailpit\n`],
  ['a scanner added to the install of the test inbox', scannerProblems, 'ci.yml', 'get-tools.sh mailpit\n', 'get-tools.sh mailpit betterleaks\n'],
]) {
  test(`its own rule catches ${name} with ${what}`, () => {
    const original = read(name);
    const changed = original.replace(from, typeof to === 'function' ? to : () => to);
    assert.notEqual(changed, original, 'the sample no longer matches the workflow');
    assert.notDeepEqual(problems(name, changed), []);
  });
}

test('its own rule catches the login in a workflow of another name', () => {
  assert.deepEqual(secretProblems('other.yml', read('deploy.yml')), loginLines);
});

for (const [what, name, from, to] of [
  ['a path filter', 'ci.yml', '    branches: [main]\n    types', '    branches: [main]\n    paths: [src]\n    types'],
  ['no push trigger', 'ci.yml', '  push:\n    branches: [main]\n', ''],
  ['no push trigger', 'hygiene.yml', '  push:\n    branches: [main]\n', ''],
  ['runs on main that stop each other', 'ci.yml', /cancel-in-progress: .*/, 'cancel-in-progress: true'],
  ['a job that may write', 'ci.yml', 'contents: read', 'contents: write'],
  ['one more permission', 'hygiene.yml', 'contents: read', 'contents: read\n      issues: write'],
  ['a gate result that always passes', 'ci.yml', 'run: node tools/gates/gate-result.mjs', 'run: "true"'],
  ['a gate result step with a condition', 'ci.yml', '      - run: node tools/gates/gate-result.mjs\n', '      - run: node tools/gates/gate-result.mjs\n        if: false\n'],
  ['a gate result that skips a job', 'ci.yml', 'needs: [mode, server, web, browser, published-app, zap, lighthouse, package]', 'needs: [mode, server, web, published-app, zap, lighthouse, package]'],
  ['a job that runs in every mode', 'ci.yml', /    if: \$\{\{ needs\.mode\.outputs\.mode == .*/, '    if: ${{ always() }}'],
  ['a change list that cannot be read', 'ci.yml', '          fetch-depth: 2\n', ''],
  ['no time zone', 'ci.yml', '      TZ: America/New_York\n', ''],
  ['tests that may skip', 'ci.yml', '--minimum-expected-tests 1 --fail-skips on', '--minimum-expected-tests 1'],
  ['script tests that may skip', 'ci.yml', '          --test-reporter=./tools/gates/no-skips.mjs --test-reporter-destination=stderr\n', ''],
  ['client tests that may skip', 'ci.yml', '      - run: node tools/gates/client-reports.mjs vitest TestResults/vitest.json\n', ''],
  ['browser tests that may skip', 'ci.yml', '      - if: ${{ !cancelled() }}\n        run: node tools/gates/client-reports.mjs playwright TestResults/playwright.json\n', ''],
  ['a browser report read only after passed tests', 'ci.yml', '      - if: ${{ !cancelled() }}\n        run: node tools/gates/client-reports.mjs', '      - run: node tools/gates/client-reports.mjs'],
  ['a browser report that is never read', 'ci.yml', 'if: ${{ !cancelled() }}\n        run: node tools/gates/client-reports.mjs', 'if: false\n        run: node tools/gates/client-reports.mjs'],
  ['no size check', 'ci.yml', '      - run: node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot\n', ''],
  ['no stylesheet check', 'ci.yml', '      - run: node tools/gates/theme-tokens.mjs OLMCP.Server/wwwroot\n', ''],
  ['no runtime check', 'ci.yml', '      - run: node tools/gates/runtime-packs.mjs\n', ''],
  ['a database script that is not run', 'ci.yml', /      - run: node tools\/gates\/apply-migrations\.mjs .*\n        env:\n          SQL_CONTAINER: .*\n/, ''],
  ['browser tests without the database settings', 'ci.yml', /(      - run: npm run e2e\n        working-directory: olmcp\.client\n)        env:\n(?:          .*\n){4}/, (all, step) => step],
  ['a check that cannot fail', 'ci.yml', 'run: npm audit', 'run: npm audit || true'],
  ['no lint rule check', 'ci.yml', /      - run: >-\n(?: {10}.*\n)*? {10}tools\/gates\/lint-rules\.check\.mjs\n/, ''],
  ['a step in a comment', 'ci.yml', '      - run: npm run lint\n        working-directory: olmcp.client\n', '      # - run: npm run lint\n'],
  ['a step with a condition', 'ci.yml', '- run: npm run e2e\n', '- run: npm run e2e\n        if: false\n'],
  ['a job with a condition', 'hygiene.yml', '  hygiene:\n', '  hygiene:\n    if: false\n'],
  ['another shell', 'hygiene.yml', '  hygiene:\n', '  hygiene:\n    defaults:\n      run:\n        shell: "true {0}"\n'],
  ['no zizmor step', 'hygiene.yml', /      - run: tools\/bin\/zizmor.*\n/, ''],
  ['only one scanner', 'hygiene.yml', 'for scanner in gitleaks betterleaks', 'for scanner in betterleaks'],
  ['no scan of every file', 'hygiene.yml', /      - run: node tools\/gates\/scan-text.*\n/, ''],
  ['one more license', 'hygiene.yml', 'ISC, 0BSD', 'ISC, 0BSD, GPL-3.0'],
  ['no merge rules test', 'hygiene.yml', ' tools/merge/merge-rules.test.mjs', ''],
  ['no dependency review', 'hygiene.yml', /        uses: actions\/dependency-review.*\n/, ''],
  ['old code checked out', 'ci.yml', 'persist-credentials: false\n', 'persist-credentials: false\n          ref: main\n'],
  ['old code checked out', 'hygiene.yml', 'fetch-depth: 0\n', 'fetch-depth: 0\n          ref: main\n'],
  ['a dependency review that only warns', 'hygiene.yml', 'fail-on-severity: low\n', 'fail-on-severity: low\n          warn-only: true\n'],
  ['one more step', 'ci.yml', '      - run: node tools/gates/licenses.mjs\n', '      - run: echo > tools/gates/licenses.mjs\n      - run: node tools/gates/licenses.mjs\n'],
  ['one more job setting', 'ci.yml', '      TZ: America/New_York\n', '      TZ: America/New_York\n      BASH_ENV: other.sh\n'],
  ['a job that can be stopped', 'ci.yml', '  web:\n', '  web:\n    concurrency: one\n'],
  ['packages installed before their check', 'ci.yml', /( {6}- run: node tools\/gates\/client-layout\.mjs\n)( {6}- run: npm ci\n.*\n)/, (all, layout, install) => install + layout],
  ['a command cut short by a hash', 'ci.yml', '          --minimum-expected-tests 1 --fail-skips on\n', '          #\n          --minimum-expected-tests 1 --fail-skips on\n'],
  ['a line split in two', 'hygiene.yml', '          for scanner in gitleaks betterleaks; do\n', '          for scanner in\n          gitleaks betterleaks; do\n'],
  ['one more license exception by name', 'hygiene.yml', '            pkg:npm/axe-core,\n', '            other: pkg:npm/axe-core,\n'],
  ['a package upload without its condition', 'ci.yml', /        if: .*\n(        uses: actions\/upload-artifact)/, (all, uses) => uses],
  ['a package upload from any branch', 'ci.yml', " && github.ref == 'refs/heads/main'\n        uses:", '\n        uses:'],
  ['a package upload on any event', 'ci.yml', "if: github.event_name == 'push' && github.ref == 'refs/heads/main'\n        uses:", "if: github.ref == 'refs/heads/main'\n        uses:"],
  ['a package upload from main or by a push', 'ci.yml', "&& github.ref == 'refs/heads/main'\n        uses:", "|| github.ref == 'refs/heads/main'\n        uses:"],
  ['a package kept for another time', 'ci.yml', 'retention-days: 90', 'retention-days: 30'],
  ['a package without its content check', 'ci.yml', '      - run: node tools/gates/package-content.mjs TestResults/package\n', ''],
  ['a content check after the upload', 'ci.yml', /( {6}- run: node tools\/gates\/package-content\.mjs .*\n)( {6}- id: upload\n(?: {8}.*\n)+)/, (all, check, upload) => upload + check],
  ['a package that does not wait for a job', 'ci.yml', 'needs: [mode, server, web, browser, published-app, zap, lighthouse]\n', 'needs: [mode, server, web, published-app, zap, lighthouse]\n'],
  ['a package job that may write', 'ci.yml', /(\n  package:\n(?: {4}.*\n)*? {6}contents: )read/, (all, start) => `${start}write`],
  ['a gate result without the scan', 'ci.yml', 'browser, published-app, zap, lighthouse, package]', 'browser, published-app, lighthouse, package]'],
  ['a package that does not wait for the scan', 'ci.yml', 'browser, published-app, zap, lighthouse]\n', 'browser, published-app, lighthouse]\n'],
  ['a scan that may write', 'ci.yml', /(\n  zap:\n(?: {4}.*\n)*? {6}contents: )read/, (all, start) => `${start}write`],
  ['secrets handed to the scan', 'ci.yml', '    uses: ./.github/workflows/zap.yml # zizmor: ignore[self-repository]\n', '    uses: ./.github/workflows/zap.yml # zizmor: ignore[self-repository]\n    secrets: inherit\n'],
  ['a scan that may write', 'zap.yml', 'contents: read', 'contents: write'],
  ['another image', 'zap.yml', 'c8f9437c ', 'c8f9437d '],
  ['an exit code of ZAP that is not handed over', 'zap.yml', ' "$code" --sarif', ' 0 --sarif'],
  ['an exit code of ZAP that is lost', 'zap.yml', ' || code=$?', ' || true'],
  ['no copy of the scan plan', 'zap.yml', '      - run: cp tools/zap-plan.yaml "$RUNNER_TEMP/zap/zap-plan.yaml"\n', ''],
  ['another file as the scan plan', 'zap.yml', 'cp tools/zap-plan.yaml ', 'cp other.yaml '],
  ['a limit that is back', 'zap.yml', 'alert.systemicLimit=0', 'alert.systemicLimit=5'],
  ['a published port', 'zap.yml', '--network host', '--network host --publish 8080:8080'],
  ['add-ons that update at start', 'zap.yml', '-cmd -silent', '-cmd'],
  ['a script of its own in the scan', 'zap.yml', ' -autorun ', ' -script hook.js -autorun '],
  ['output in the public log', 'zap.yml', ' --log "$RUNNER_TEMP/zap.log"', ''],
  ['a findings step with a condition', 'zap.yml', '      - run: |\n          code=0\n', '      - if: false\n        run: |\n          code=0\n'],
  ['a findings check that cannot fail', 'zap.yml', '"$code"', '"$code" || true'],
  ['an upload of the report', 'zap.yml', /$/, '      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2\n        with:\n          path: $RUNNER_TEMP/zap\n'],
  ['a key kept on disk', 'zap.yml', '          persist-credentials: false\n', ''],
  ['a variable given to ZAP', 'zap.yml', 'docker run --rm', 'docker run --rm -e HOME'],
  ['a file of variables given to ZAP', 'zap.yml', 'docker run --rm', 'docker run --rm --env-file vars'],
  ['one more mounted folder', 'zap.yml', '-v "$RUNNER_TEMP/zap:/zap/wrk:rw"', '-v "$RUNNER_TEMP/zap:/zap/wrk:rw" -v "$RUNNER_TEMP/app:/zap/app"'],
  ['the folder of the repo mounted', 'zap.yml', '"$RUNNER_TEMP/zap:/zap/wrk:rw"', '"$GITHUB_WORKSPACE:/zap/wrk:rw"'],
  ['a token named in a step', 'zap.yml', '      - run: |\n          code=0\n', '      - env:\n          GH_TOKEN: ${{ github.token }}\n        run: |\n          code=0\n'],
  ['no start button', 'weekly.yml', '  workflow_dispatch:\n', ''],
  ['another time zone', 'weekly.yml', 'America/Chicago', 'America/New_York'],
  ['another browser choice', 'weekly.yml', 'browsers: all', 'browsers: chromium'],
  ['a weekly run without WebKit', 'ci.yml', '"firefox", "webkit"]', '"firefox"]'],
  ['the same browser in each job', 'ci.yml', 'E2E_BROWSER: ${{ matrix.browser }}', 'E2E_BROWSER: chromium'],
  ['a browser job that stops the others', 'ci.yml', '      fail-fast: false\n', ''],
  ['a group without the event name', 'ci.yml', 'ci-${{ github.event_name }}-', 'ci-'],
  ['no score check', 'ci.yml', /      - run: node tools\/gates\/lighthouse-scores\.mjs .*\n/, ''],
  ['an upload of the Lighthouse reports', 'ci.yml', /      - run: node tools\/gates\/lighthouse-scores\.mjs .*\n/, (step) => step + '      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2\n        with:\n          path: ${{ runner.temp }}/lighthouse\n'],
  ['a stored secret', 'ci.yml', '      TZ: America/New_York\n', '      TZ: America/New_York\n      KEY: ${{ secrets.KEY }}\n'],
  ['no file for the Security tab', 'zap.yml', ' --sarif "$RUNNER_TEMP/zap.sarif"', ''],
  ['an upload only after a passed scan', 'zap.yml', '      - if: ${{ !cancelled() }}\n        uses:', '      - uses:'],
  ['the report sent to the Security tab', 'zap.yml', 'sarif_file: ${{ runner.temp }}/zap.sarif', 'sarif_file: ${{ runner.temp }}/zap/report.json'],
  ['another category', 'zap.yml', 'category: zap', 'category: codeql'],
  ['one more permission for the scan', 'zap.yml', '      security-events: write\n', '      security-events: write\n      actions: read\n'],
  ['another job that may write findings', 'ci.yml', /(\n  lighthouse:\n(?: {4}.*\n)*? {6}contents: read\n)/, (all) => `${all}      security-events: write\n`],
  ['a final job that can be skipped', 'codeql.yml', '    if: ${{ always() }}\n', ''],
  ['a final job without the scan', 'codeql.yml', 'needs: [mode, scan]', 'needs: [mode]'],
  ['one language less', 'codeql.yml', '[csharp, javascript-typescript]', '[javascript-typescript]'],
  ['no findings step', 'codeql.yml', /      - run: node tools\/gates\/findings\.mjs codeql .*\n/, ''],
  ['the database uploaded', 'codeql.yml', 'upload-database: false', 'upload-database: true'],
  ['an upload of the results', 'codeql.yml', /      - run: node tools\/gates\/findings\.mjs codeql .*\n/, (step) => step + '      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2\n        with:\n          path: ${{ runner.temp }}/codeql\n'],
  ['no keep rules check', 'ci.yml', /      - run: >-\n(?: {10}.*\n)*? {10}tools\/deploy\/keep-rules\.check\.mjs\n/, ''],
  ['a keep rules check with a condition', 'ci.yml', /      - run: (>-\n(?: {10}.*\n)*? {10}tools\/deploy\/keep-rules\.check\.mjs\n)/, (all, command) => `      - if: false\n        run: ${command}`],
  ['a keep rules check that may skip', 'ci.yml', / {10}--test-reporter=.*\n(?= {10}tools\/deploy\/keep-rules\.check\.mjs\n)/, ''],
  // D-153 and the limits of D-149.
  ['a key kept on disk', 'codeql.yml', /(\n  scan:\n(?:.*\n)*?) {8}with:\n {10}persist-credentials: false\n/, (all, start) => start],
  ['one more permission for the scan', 'codeql.yml', '      security-events: write\n', '      security-events: write\n      actions: read\n'],
  ['a mode job that may write', 'codeql.yml', /(\n  mode:\n(?: {4}.*\n)*? {6}contents: read\n)/, (all) => `${all}      security-events: write\n`],
  ['a final job that may write', 'codeql.yml', /(\n  codeql-result:\n(?: {4}.*\n)*? {6}contents: read\n)/, (all) => `${all}      security-events: write\n`],
  ['a token given to the restore', 'codeql.yml', /(\n {8}run: dotnet restore .*)/, (all) => `${all}\n        env:\n          GH_TOKEN: \${{ github.token }}`],
  ['a token given to the findings step', 'codeql.yml', /(      - run: node tools\/gates\/findings\.mjs codeql .*\n)/, (all) => `${all}        env:\n          GH_TOKEN: \${{ github.token }}\n`],
  // D-198.
  ['no stop in debug mode', 'codeql.yml', /      - if: runner\.debug == .*\n        run: .*\n/, ''],
  ['a debug stop after the scan has started', 'codeql.yml', /(      - if: runner\.debug == .*\n        run: .*\n)((?:.*\n)*?      - uses: github\/codeql-action\/init@.*\n(?:        .*\n)+)/, (all, stop, rest) => rest + stop],
  ['a debug stop that never runs', 'codeql.yml', "if: runner.debug == '1'", "if: runner.debug == '0'"],
  ['a debug stop that does not fail', 'codeql.yml', 'does not run." && exit 1', 'does not run."'],
  ['a CodeQL action in debug mode', 'codeql.yml', '          build-mode: none\n', '          build-mode: none\n          debug: true\n'],
  // D-200.
  ['no whole-code switch', 'codeql.yml', /    env:\n(?: {6}#.*\n)? {6}CODEQL_ACTION_DIFF_INFORMED_QUERIES: .*\n/, ''],
  ['the whole-code switch at another value', 'codeql.yml', 'CODEQL_ACTION_DIFF_INFORMED_QUERIES: "false"', 'CODEQL_ACTION_DIFF_INFORMED_QUERIES: "true"'],
  ['an init step that limits the scan again', 'codeql.yml', '          build-mode: none\n', '          build-mode: none\n        env:\n          CODEQL_ACTION_DIFF_INFORMED_QUERIES: "true"\n'],
  ['an analyze step that limits the scan again', 'codeql.yml', '          upload-database: false\n', '          upload-database: false\n        env:\n          CODEQL_ACTION_DIFF_INFORMED_QUERIES: "true"\n'],
  ['the overlay mode forced on', 'codeql.yml', 'QUERIES: "false"\n', 'QUERIES: "false"\n      CODEQL_OVERLAY_DATABASE_MODE: overlay\n'],
  // DEP-01, DEP-08.
  ['a push trigger', 'deploy.yml', '  workflow_dispatch:\n', '  push:\n    branches: [main]\n  workflow_dispatch:\n'],
  ['a schedule', 'deploy.yml', '  workflow_dispatch:\n', '  schedule:\n    - cron: "17 4 * * 1"\n  workflow_dispatch:\n'],
  ['a start from another workflow', 'deploy.yml', '  workflow_dispatch:\n', '  workflow_call:\n  workflow_dispatch:\n'],
  ['a running deploy that is cancelled', 'deploy.yml', 'cancel-in-progress: false', 'cancel-in-progress: true'],
  ['a group for each branch', 'deploy.yml', 'group: deploy', 'group: deploy-${{ github.ref }}'],
  ['no time limit', 'deploy.yml', '    timeout-minutes: 45\n', ''],
  ['deploy first in the choices', 'deploy.yml', '[dry-run, deploy, offline, online]\n        default: dry-run', '[deploy, dry-run, offline, online]\n        default: deploy'],
  ['a box that is ticked at the start', 'deploy.yml', 'default: false', 'default: true'],
  ['a tick that is not handed over', 'deploy.yml', '${{ inputs.database_script }}', '"true"'],
  // DEP-02: nothing is built or handed over, and the package is the one of the typed commit.
  ['a build step', 'deploy.yml', '      - run: node tools/deploy/deploy.mjs', '      - run: dotnet publish OLMCP.Server/OLMCP.Server.csproj\n      - run: node tools/deploy/deploy.mjs'],
  ['an upload step', 'deploy.yml', /$/, '      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2\n        with:\n          path: package\n'],
  ['the tools of the typed commit', 'deploy.yml', 'persist-credentials: false\n', 'persist-credentials: false\n          ref: ${{ inputs.sha }}\n'],
  ['the package of another commit', 'deploy.yml', 'DEPLOY_COMMIT: ${{ inputs.sha }}', 'DEPLOY_COMMIT: ${{ github.sha }}'],
  ['an input inside a command', 'deploy.yml', '"$RUNNER_TEMP/package"\n', '"$RUNNER_TEMP/package" ${{ inputs.sha }}\n'],
  // DEP-05, D-303: who gets the login.
  ['a stored secret in the check job', 'deploy.yml', inCheck, inCheck + password],
  ['a secret with a name that is not on the list', 'deploy.yml', 'secrets.HOST_PASSWORD', 'secrets.OTHER_PASSWORD'],
  ['a wider permission', 'deploy.yml', 'contents: read', 'contents: write'],
  ['one more permission', 'deploy.yml', '      actions: read\n', '      actions: read\n      id-token: write\n'],
  ['a check from any branch', 'deploy.yml', " && github.ref == 'refs/heads/main' }}", ' }}'],
  ['a deploy from any branch', 'deploy.yml', " && github.ref == 'refs/heads/main' && (", ' && ('],
  ['a deploy without a passed check', 'deploy.yml', "needs.check.result == 'success'", "needs.check.result != 'cancelled'"],
  ['no environment', 'deploy.yml', '    environment: production\n', ''],
  // D-325: only the Windows machine of "deploy" scans with betterleaks alone.
  ['a check with one scanner', 'deploy.yml', '"$RUNNER_TEMP/package"\n', '"$RUNNER_TEMP/package" betterleaks\n'],
  ['a package check with one scanner', 'ci.yml', 'package-content.mjs TestResults/package\n', 'package-content.mjs TestResults/package betterleaks\n'],
]) {
  test(`${name} with ${what} is refused`, () => {
    const original = read(name);
    const changed = original.replace(from, typeof to === 'function' ? to : () => to);
    assert.notEqual(changed, original, 'the sample no longer matches the workflow');
    assert.notDeepEqual(contentOf(changed), expected[name]);
  });
}
