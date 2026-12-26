import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkWorkflow } from './workflow-rules.mjs';

const script = fileURLToPath(new URL('./workflow-rules.mjs', import.meta.url));

const commit = '3d3c42e5aac5ba805825da76410c181273ba90b1';
const dotnetCommit = '0f4a354dd5547a28c70b7853dbd95d5b67886e73';
const nodeCommit = '8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce';
const reviewCommit = 'bbc44d14a204704ccc493733616cd1e93a0321ec';
const uploadCommit = 'cf430e030ddbb5b0abf93d22962f4752f3646cd9';
const codeqlCommit = '536ab0cf61cdc964bbc218ac93b5274e7c297b2c';
// D-53, D-134 and D-136.
const approvedActions = [
  ['actions/checkout', commit, 'v7.0.1'],
  ['actions/setup-dotnet', dotnetCommit, 'v6.1.0'],
  ['actions/setup-node', nodeCommit, 'v7.2.0'],
  ['actions/dependency-review-action', reviewCommit, 'v5.0.1'],
  ['actions/upload-artifact', uploadCommit, 'v7.0.2'],
  ['github/codeql-action/init', codeqlCommit, 'v4.39.7'],
  ['github/codeql-action/analyze', codeqlCommit, 'v4.39.7'],
  ['github/codeql-action/upload-sarif', codeqlCommit, 'v4.39.7'],
];
const otherCommit = '0123456789'.repeat(4);
const digest = 'f'.repeat(64);
const checkout = `actions/checkout@${commit} # v7.0.1`;
// D-135
const sqlImage = 'mcr.microsoft.com/mssql/server@sha256:8b39805405ae65bd6342cc9e848ee8fe33f7af819b85899654610c368ebfb901';
const zapImage = 'ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c';
const image = sqlImage;

const good = `# A comment at the top.
name: ci
on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, ready_for_review]
  push:
    branches:
      - main
permissions: {}
concurrency:
  group: ci-\${{ github.event_name == 'pull_request' && github.event.pull_request.number || github.sha }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}
jobs:
  server:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
    services:
      sql:
        image: ${image}
        env:
          ACCEPT_EULA: "Y"
        ports:
          - "1433"
        options: >-
          --health-interval 5s
          --health-retries 24
    steps:
      - uses: ${checkout}
        with:
          persist-credentials: false

      - uses: actions/setup-dotnet@${dotnetCommit} # v6.1.0
      - run: dotnet restore --locked-mode
      - name: Text inside a script is not read as YAML
        run: |
          # uses: someone/else@main
          echo "image: alpine:latest"

          echo "permissions: write-all"
  web:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
    steps:
      - uses: ${checkout}
      - uses: actions/setup-node@${nodeCommit} # v7.2.0
      - uses: actions/dependency-review-action@${reviewCommit} # v5.0.1
  gate-result:
    name: gate result
    if: \${{ always() }}
    needs: [server, web]
    runs-on: ubuntu-24.04
    permissions: {}
    steps:
      - name: Every job must succeed
        env:
          RESULTS: \${{ join(needs.*.result, ' ') }}
        run: |
          for result in $RESULTS; do
            [ "$result" = "success" ] || exit 1
          done
`;

function change(from, to, text = good) {
  assert.ok(text.includes(from), `the sample has no ${JSON.stringify(from)}`);
  return text.replace(from, () => to);
}

function refused(text, expected, name = 'ci.yml') {
  const findings = checkWorkflow(name, text);
  assert.ok(findings.length > 0, `passed: ${expected}`);
  assert.match(findings.join('\n'), expected);
}

test('a workflow that follows the rules passes', () => {
  assert.deepEqual(checkWorkflow('ci.yml', good), []);
});

test('Windows line endings and a byte order mark are read the same way', () => {
  assert.deepEqual(checkWorkflow('ci.yml', `\uFEFF${good.replaceAll('\n', '\r\n')}`), []);
});

test('an action that is not pinned to a full commit is refused', () => {
  for (const ref of ['v7', 'v7.0.1', 'main', commit.slice(0, 7), `${commit}0`]) {
    refused(change(`actions/checkout@${commit}`, `actions/checkout@${ref}`), /full commit/);
  }
  refused(change(checkout, 'actions/checkout'), /full commit/);
});

test('D-53: a full commit that is not the approved one is refused', () => {
  for (const [action, approved] of [
    ['checkout', commit],
    ['setup-dotnet', dotnetCommit],
    ['setup-node', nodeCommit],
    ['dependency-review-action', reviewCommit],
  ]) {
    for (const ref of [otherCommit, approved === commit ? nodeCommit : commit]) {
      refused(good.replaceAll(`actions/${action}@${approved}`, `actions/${action}@${ref}`), /not the approved commit/);
    }
  }
});

test('continue-on-error is refused on a step and on a job, in every workflow', () => {
  const step = '      - run: dotnet restore --locked-mode\n';
  for (const value of ['true', '${{ always() }}', 'false']) {
    for (const text of [
      change(step, `${step}        continue-on-error: ${value}\n`),
      change('    timeout-minutes: 15\n', `    timeout-minutes: 15\n    continue-on-error: ${value}\n`),
    ]) {
      refused(text, /continue-on-error is not allowed/);
      refused(text, /continue-on-error is not allowed/, 'hygiene.yml');
    }
  }
  refused(change(step, `${step}        Continue-On-Error: true\n`), /must be lower case/);
});

test('a pin without a version comment is refused', () => {
  for (const comment of ['', ' # pinned', ' # v7', ' #v7.0', ' # v7.0.2']) {
    refused(change(checkout, `actions/checkout@${commit}${comment}`), /its version in a comment/);
  }
});

test('an action outside the approved list is refused', () => {
  for (const uses of [
    `actions/cache@${otherCommit} # v4.0.0`,
    `someone/checkout@${commit} # v7.0.1`,
    `actions/checkout/sub@${commit} # v7.0.1`,
    './.github/actions/local',
    `docker://alpine@sha256:${digest}`,
  ]) {
    refused(change(checkout, uses), /approved actions/);
  }
});

test('D-136: only three parts of the CodeQL action are approved', () => {
  for (const part of ['', '/autobuild', '/resolve-environment', '/setup-codeql', '/init/sub', '/Init']) {
    const step = withStep(`      - uses: github/codeql-action${part}@${codeqlCommit} # v4.39.7\n`);
    refused(step, /approved actions/);
  }
  refused(withStep(`      - uses: github/codeql-action/init@${otherCommit} # v4.39.7\n`), /D-136/);
});

test('a job that calls another workflow is refused', () => {
  const text = `${good}  other:
    uses: someone/repo/.github/workflows/x.yml@${commit} # v1.0.0
`;

  refused(text, /approved actions/);
});

test('D-134: each approved action passes at its commit, with its version in a comment', () => {
  for (const [action, approved, version] of approvedActions) {
    const step = (ref, comment) => withStep(`      - uses: ${action}@${ref}${comment}\n`);

    assert.deepEqual(checkWorkflow('ci.yml', step(approved, ` # ${version}`)), [], action);
    refused(step(otherCommit, ` # ${version}`), /not the approved commit/);
    refused(step(version, ''), /full commit/);
    refused(step(version.split('.')[0], ''), /full commit/);
    refused(step(approved, ''), /its version in a comment/);
  }
  refused(withStep(`      - uses: actions/upload-artifact@${otherCommit} # v7.0.2\n`), /D-134/);
  refused(withStep(`      - uses: actions/upload-artifact/merge@${uploadCommit} # v7.0.2\n`), /approved actions/);
});

const callFiles = ['ci.yml', 'zap.yml'];
const localCall = './.github/workflows/zap.yml';
const readOnly = '    permissions:\n      contents: read\n';
const caller = (uses, permissions = readOnly, extra = '') =>
  `${change('needs: [server, web]', 'needs: [server, web, zap]')}  zap:\n    uses: ${uses}\n${permissions}${extra}`;

test('a job may call a workflow file of the checked folder', () => {
  for (const text of [
    caller(localCall),
    caller(localCall, '    permissions: {}\n'),
    caller(localCall, readOnly, '    needs: server\n    with:\n      browsers: all\n'),
  ]) {
    assert.deepEqual(checkWorkflow('ci.yml', text, callFiles), []);
  }
});

test('a call to a file that is not in the workflow folder is refused', () => {
  refused(caller(localCall), /not a workflow file/);
  assert.match(checkWorkflow('ci.yml', caller(localCall), ['ci.yml']).join('\n'), /not a workflow file/);
  for (const uses of [
    './.github/workflows/../zap.yml',
    './.github/workflows/../workflows/zap.yml',
    './.github/workflows/sub/zap.yml',
    './.github/actions/zap.yml',
    './zap.yml',
    `${localCall}@main`,
    `${localCall}@${commit}`,
  ]) {
    assert.match(checkWorkflow('ci.yml', caller(uses), callFiles).join('\n'), /not a workflow file/, uses);
  }
});

test('a call to another repo, or a step that uses a workflow, is refused', () => {
  for (const uses of [
    `someone/repo/.github/workflows/zap.yml@${commit} # v1.0.0`,
    '.github/workflows/zap.yml',
  ]) {
    assert.match(checkWorkflow('ci.yml', caller(uses), callFiles).join('\n'), /approved actions/, uses);
  }
  const step = withStep(`      - uses: ${localCall}\n`);
  assert.match(checkWorkflow('ci.yml', step, callFiles).join('\n'), /approved actions/);
});

test('a calling job states its permissions and hands on no stored values', () => {
  const findings = (text) => checkWorkflow('ci.yml', text, callFiles).join('\n');

  assert.match(findings(caller(localCall, '')), /job "zap".*state its permissions/);
  assert.match(findings(caller(localCall, '    permissions: read-all\n')), /job "zap".*permission/);
  for (const secrets of [
    '    secrets: inherit\n',
    '    secrets: {}\n',
    '    secrets:\n      token: ${{ secrets.TOKEN }}\n',
    '    secrets:\n',
  ]) {
    assert.match(findings(caller(localCall, readOnly, secrets)), /job "zap".*secrets/, secrets);
  }
  assert.match(findings(caller(localCall, readOnly, '    Secrets: inherit\n')), /must be lower case/);
});

test('codeql.yml needs a codeql result job that always runs and waits for every job', () => {
  const codeql = change('name: gate result', 'name: codeql result');
  assert.deepEqual(checkWorkflow('codeql.yml', codeql), []);
  assert.deepEqual(checkWorkflow('zap.yml', change('name: gate result', 'name: summary')), []);
  refused(good, /no job named "codeql result"/, 'codeql.yml');
  refused(codeql, /no job named "gate result"/);
  refused(change('  web:\n', '  web:\n    name: codeql result\n', codeql), /2 jobs named "codeql result"/, 'codeql.yml');
  refused(change('    if: ${{ always() }}\n', '', codeql), /"codeql result" needs if: always\(\)/, 'codeql.yml');
  refused(change('needs: [server, web]', 'needs: [server]', codeql), /job "web" is not in the needs list of "codeql result"/, 'codeql.yml');
});

test('workflow_call is allowed and workflow_run is refused', () => {
  const block = good.slice(good.indexOf('on:\n'), good.indexOf('permissions: {}'));
  const called = 'on:\n  workflow_call:\n    inputs:\n      browsers:\n        type: string\n        default: chromium\n';

  assert.deepEqual(checkWorkflow('zap.yml', change(block, called)), []);
  for (const trigger of [
    'on: workflow_run\n',
    'on: [push, workflow_run]\n',
    'on:\n  - workflow_run\n',
    'on:\n  workflow_run:\n    workflows: [ci]\n',
    'on:\n  Workflow_Run:\n',
  ]) {
    refused(change(block, trigger), /workflow_run is not allowed/i);
  }
});

test('a container image without a sha256 digest is refused', () => {
  for (const value of [
    'mcr.microsoft.com/mssql/server:2025-latest',
    'mcr.microsoft.com/mssql/server',
    `mcr.microsoft.com/mssql/server@sha256:${digest.slice(1)}`,
    '${{ matrix.image }}',
  ]) {
    refused(change(image, value), /sha256/);
  }
  const container = (lines) => change('    timeout-minutes: 15\n', `    timeout-minutes: 15\n${lines}`);
  refused(container('    container: node:24\n'), /sha256/);
  refused(container('    container:\n      image: node:24\n'), /sha256/);
  refused(container('    container:\n      options: --init\n'), /sha256/);
  assert.deepEqual(checkWorkflow('ci.yml', container(`    container: ${sqlImage}\n`)), []);
});

test('D-135: a service or job container runs the approved database image and no other', () => {
  const container = (value) => change('    timeout-minutes: 15\n', `    timeout-minutes: 15\n    container: ${value}\n`);
  for (const value of [
    `alpine@sha256:${digest}`,
    `mcr.microsoft.com/mssql/server@sha256:${digest}`,
    `someone/server@${sqlImage.split('@')[1]}`,
    zapImage,
  ]) {
    refused(change(image, value), /not approved.*D-135/);
    refused(container(value), /not approved.*D-135/);
  }
});

const restore = '      - run: dotnet restore --locked-mode\n';
const withStep = (lines) => change(restore, `${restore}${lines}`);
const oneLine = (script) => withStep(`      - run: ${script}\n`);
function blockStep(style, script) {
  const body = script
    .split('\n')
    .map((line) => (line === '' ? '' : `          ${line}`))
    .join('\n');
  return withStep(`      - run: ${style}\n${body}\n`);
}

const mount = '-v "$RUNNER_TEMP/zap:/zap/wrk:rw"';
const scan = 'zap.sh -cmd -silent -config alert.systemicLimit=0 -autorun /zap/wrk/zap-plan.yaml';
const scanRun = `docker run --rm --network host ${mount} ${zapImage} ${scan}`;
const withOption = (option) => `docker run --rm ${option} ${zapImage} ${scan}`;
const withImage = (name) => `docker run --rm ${name} ${scan}`;

test('D-135: docker run with the approved scan image passes in every form of run', () => {
  const continued = [
    'set +e',
    'node tools/with-app.mjs "$RUNNER_TEMP/app" --log "$RUNNER_TEMP/zap.log" -- \\',
    '  docker run --rm --network host \\',
    `  ${mount} \\`,
    `  ${zapImage} \\`,
    `  ${scan}`,
    'code=$?',
    'node tools/gates/findings.mjs zap "$RUNNER_TEMP/zap/report.json" "$code"',
  ].join('\n');
  const folded = [
    'node tools/with-app.mjs "$RUNNER_TEMP/app" --',
    'docker run --rm --network host',
    mount,
    zapImage,
    scan,
  ].join('\n');
  for (const [form, text] of Object.entries({
    'one line': oneLine(scanRun),
    'behind another program': oneLine(`node tools/with-app.mjs app -- ${scanRun}`),
    'a quoted image': oneLine(withImage(`"${zapImage}"`)),
    'a read-only mount': oneLine(scanRun.replace(':rw"', ':ro"')),
    'a block with continued lines': blockStep('|', continued),
    'a folded block': blockStep('>-', folded),
    'a folded block with deeper lines': blockStep('>', `docker run --rm \\\n  ${zapImage} \\\n  ${scan}`),
    'before other commands': oneLine(`${scanRun} && echo done`),
  })) {
    assert.deepEqual(checkWorkflow('ci.yml', text), [], form);
  }
});

test('D-135: docker run with any other image is refused', () => {
  for (const name of [
    'node:24',
    `alpine@sha256:${digest}`,
    sqlImage,
    'ghcr.io/zaproxy/zaproxy',
    'ghcr.io/zaproxy/zaproxy:2.17.1',
    zapImage.slice(0, -1),
    `ghcr.io/zaproxy/zaproxy@sha256:${digest}`,
    '"$IMAGE"',
    '$IMAGE',
    '${{ env.IMAGE }}',
  ]) {
    refused(oneLine(withImage(name)), /D-135/);
    refused(blockStep('|', withImage(name)), /D-135/);
  }
  refused(oneLine('docker run'), /D-135/);
});

test('D-135: every docker command but run is refused', () => {
  for (const script of [
    `docker pull ${zapImage}`,
    `docker create ${zapImage}`,
    'docker build .',
    'docker compose up',
    'docker-compose up',
    'docker exec sql sh',
    'docker container run node:24',
    `docker --config . run ${zapImage} ${scan}`,
    'echo ok && docker pull node:24',
    'echo ok; docker pull node:24',
    'echo ok | docker pull node:24',
    `${scanRun} && docker pull node:24`,
    'echo "$(docker pull node:24)"',
    'x=$(docker pull node:24)',
  ]) {
    refused(oneLine(script), /D-135/);
  }
  refused(blockStep('|', `${scanRun}\ndocker pull node:24`), /D-135/);
  refused(blockStep('>-', 'docker\npull\nnode:24'), /D-135/);
});

test('D-135: a docker run option outside the short list is refused', () => {
  for (const option of [
    '-p 8080:8080',
    '-p8080:8080',
    '--publish 8080:8080',
    '--publish=8080:8080',
    '-P',
    '--publish-all',
    '--privileged',
    '--entrypoint sh',
    '-e TOKEN=x',
    '--env-file vars.txt',
    '--network bridge',
    '-v /var/run/docker.sock:/var/run/docker.sock',
    '--mount type=bind,source=/var/run/docker.sock,target=/var/run/docker.sock',
    '-v /var/run:/zap/wrk',
    '-v /:/zap/wrk',
    '-v "$RUNNER_TEMP/../../var/run:/zap/wrk"',
    '-v "$RUNNER_TEMP:/zap/wrk"',
    '-v "$HOME/zap:/zap/wrk"',
    "-v '$RUNNER_TEMP/zap:/zap/wrk'",
    '-v "$RUNNER_TEMP/zap:/zap"',
    '$OPTIONS',
  ]) {
    refused(oneLine(withOption(option)), /D-135/);
  }
});

const inImage = (command) => oneLine(`docker run --rm ${zapImage} ${command}`);
const onlyOurPlan = /only ZAP with our scan plan may start in the scan image \(D-135, D-205\)/;

test('D-205: quotes around a word of the scan command change nothing', () => {
  for (const command of [
    'zap.sh "-cmd" \'-silent\' -config "alert.systemicLimit=0" -autorun "/zap/wrk/zap-plan.yaml"',
    scan.split(' ').map((word) => `"${word}"`).join(' '),
  ]) {
    assert.deepEqual(checkWorkflow('ci.yml', inImage(command)), [], command);
  }
});

test('D-135: only ZAP with our scan plan may start in the image', () => {
  const words = scan.split(' ');
  for (const command of [
    '',
    'zap-baseline.py -t https://127.0.0.1:7218/ -J report.json -s -z "-silent"',
    'zap-full-scan.py -t https://127.0.0.1:7218/',
    'zap-webswing.sh',
    'bash',
    'sh -c zap.sh',
    `sh -c "${scan}"`,
    // One word more, one word less and another order.
    `${scan} -config view.mode=attack`,
    ...words.map((_, at) => words.toSpliced(at, 1).join(' ')),
    ['zap.sh', '-silent', '-cmd', ...words.slice(3)].join(' '),
    scan.replace('systemicLimit=0', 'systemicLimit=5'),
    scan.replace('zap-plan.yaml', 'other.yaml'),
    scan.replace('zap.sh', '/zap/zap-x.sh'),
  ]) {
    refused(inImage(command), onlyOurPlan);
  }
});

test('D-135: a word of the scan command that cannot be read for sure is refused', () => {
  for (const command of [
    '"$PROGRAM"',
    scan.replace('systemicLimit=0', 'systemicLimit=$LIMIT'),
    scan.replace('/zap/wrk/zap-plan.yaml', '"$PLAN"'),
    `${scan} $EXTRA`,
  ]) {
    refused(inImage(command), /cannot read this docker command for sure/);
  }
});

test('D-135: a docker command that cannot be read for sure is refused', () => {
  for (const script of [
    'do""cker pull node:24',
    '\\docker pull node:24',
    '/usr/bin/docker run node:24',
    'DOCKER_HOST=x $DOCKER pull node:24',
    'bash -c "docker pull node:24"',
    `echo "docker ${zapImage}`,
  ]) {
    refused(oneLine(script), /D-135/);
  }
  // A one-line value that starts like this is already refused as YAML.
  refused(blockStep('|', '"docker" run node:24'), /D-135/);
  refused(blockStep('|', '\`docker pull node:24\`'), /D-135/);
  refused(blockStep('|', 'dock\\\ner pull node:24'), /D-135/);
  refused(blockStep('|', 'bash <<EOF\ndocker pull node:24\nEOF'), /D-135/);
  refused(blockStep('|', '# note \\\ndocker pull node:24'), /D-135/);
  refused(blockStep('|', 'echo ok # note \\\ndocker pull node:24'), /D-135/);
  refused(blockStep('|', `docker run --rm \\\n  # why \\\n  ${zapImage} ${scan}`), /D-135/);
});

test('D-135: a hash inside a parameter expansion does not hide a docker command', () => {
  for (const script of ['echo ${x:- #}; docker pull node:24', 'echo "${x}" ${y:-a #b}; docker pull node:24']) {
    refused(blockStep('|', script), /D-135/);
  }
  assert.deepEqual(checkWorkflow('ci.yml', blockStep('|', `echo \${range[*]} # docker pull\n${scanRun}`)), []);
});

test('D-135: a custom shell is read like a run, and both keys have one spelling', () => {
  refused(withStep('      - run: echo ok\n        shell: docker run node:24 {0}\n'), /D-135/);
  refused(withStep('      - Run: docker pull node:24\n'), /must be lower case/);
  refused(withStep('      - run: echo ok\n        Shell: bash\n'), /must be lower case/);
});

test('D-135: the finding names the line of the run', () => {
  const text = blockStep('|', 'echo ok\ndocker pull node:24');
  const line = text.split('\n').findIndex((entry) => entry === '      - run: |') + 1;

  const findings = checkWorkflow('ci.yml', text);

  assert.equal(findings.length, 1, findings.join('\n'));
  assert.ok(findings[0].startsWith(`ci.yml:${line}: `), findings[0]);
});

test('a comment that names a docker command does not count', () => {
  assert.deepEqual(checkWorkflow('ci.yml', blockStep('|', `# docker run node:24\necho ok # docker pull\n${scanRun}`)), []);
  assert.deepEqual(checkWorkflow('ci.yml', oneLine('echo ok # docker run node:24')), []);
});

test('a run that does not name docker is not read as commands', () => {
  for (const script of [
    'cat <<EOF\nit\'s\nEOF',
    'echo `date` "$(echo ")")"',
    'echo "open',
  ]) {
    assert.deepEqual(checkWorkflow('ci.yml', blockStep('|', script)), [], script);
  }
});

const otherPrograms = ['podman', 'nerdctl'];

test('D-162: podman and nerdctl are held to the docker rules', () => {
  for (const name of otherPrograms) {
    for (const script of [
      `${name} pull node:24`,
      `${name} run node:24`,
      `${name} run --rm --privileged ${zapImage} ${scan}`,
      `${name}-compose up`,
      `/usr/bin/${name} run node:24`,
      `${name.slice(0, 3)}""${name.slice(3)} pull node:24`,
      `echo ok && ${name} pull node:24`,
      `node tools/with-app.mjs app -- ${name} run node:24`,
    ]) {
      refused(oneLine(script), /D-135/);
    }
    refused(oneLine(`${name} pull node:24`), new RegExp(`only "${name} run" is allowed`));
    refused(withStep(`      - run: echo ok\n        shell: ${name} run node:24 {0}\n`), /D-135/);
  }
});

test('D-162: a command that names two of docker, podman and nerdctl is refused', () => {
  for (const script of [
    `podman docker run --rm ${zapImage} ${scan}`,
    `${scanRun} podman`,
    `${scanRun} nerdctl`,
    `${scanRun.replace(/^docker/, 'podman')} docker`,
    `${scanRun.replace(/^docker/, 'nerdctl')} podman`,
  ]) {
    refused(oneLine(script), /D-135/);
  }
});

test('D-162: the approved scan passes with podman or nerdctl, and a comment does not count', () => {
  for (const name of otherPrograms) {
    const run = scanRun.replace(/^docker/, name);
    assert.deepEqual(checkWorkflow('ci.yml', oneLine(run)), [], name);
    const commented = blockStep('|', `# ${name} run node:24\necho ok # ${name} pull\n${run}`);
    assert.deepEqual(checkWorkflow('ci.yml', commented), [], name);
  }
});

const serviceSettings = `        ports:
          - "1433"
        options: >-
          --health-interval 5s
          --health-retries 24
`;
const indented = (text, by) =>
  text
    .split('\n')
    .map((line) => (line === '' ? '' : `${' '.repeat(by)}${line}`))
    .join('\n');
// One setting of a container, in the service and in a job container.
const onContainers = (setting) =>
  Object.entries({
    'a service': change(serviceSettings, `${indented(setting, 8)}\n`),
    'a job container': change(
      '    timeout-minutes: 15\n',
      `    timeout-minutes: 15\n    container:\n      image: ${sqlImage}\n${indented(setting, 6)}\n`,
    ),
  });
const passes = (setting) => {
  for (const [place, text] of onContainers(setting)) {
    assert.deepEqual(checkWorkflow('ci.yml', text), [], `${place}: ${setting}`);
  }
};
const refusedSetting = (setting, ruling = 'D-162') => {
  for (const [place, text] of onContainers(setting)) {
    const findings = checkWorkflow('ci.yml', text);
    const message = `${place}: ${JSON.stringify(setting)}\n${findings.join('\n')}`;

    assert.equal(findings.length, 1, message);
    assert.match(findings[0], new RegExp(`^ci\\.yml:\\d+: job "server" .*\\(${ruling}\\)$`), message);
  }
};
const optionsBlock = (style, ...lines) => `options: ${style}\n  ${lines.join('\n  ')}`;

// The health check of ci.yml.
const healthOptions = [
  `--health-cmd "/opt/mssql-tools18/bin/sqlcmd -C -b -S localhost -U sa -Q 'SELECT 1'"`,
  '--health-interval 5s',
  '--health-timeout 5s',
  '--health-start-period 10s',
  '--health-retries 24',
];

test('D-162: the health check options of a container pass in one line and in a >- block', () => {
  passes(optionsBlock('>-', ...healthOptions));
  passes(optionsBlock('>- # the health check', ...healthOptions));
  passes(optionsBlock('>-', ...healthOptions, ''));
  passes(`options: ${healthOptions.join(' ')}`);
});

test('D-162: every other option of a container is refused', () => {
  for (const option of [
    '--privileged',
    '--cap-add SYS_ADMIN',
    '--device /dev/sda',
    '--security-opt seccomp=unconfined',
    '--pid host',
    '--network host',
    '--entrypoint sh',
    '--env-file vars.txt',
    '-v /:/host',
    '--volume /:/host',
    '--mount type=bind,source=/,target=/host',
    '-p 8080:80',
    '--publish 8080:80',
    '--health-retries 3 --privileged',
    '--health-interval=5s',
    '--no-healthcheck',
    '--health-retries',
    '--health-cmd --privileged',
    '--health-cmd "--privileged"',
    '--health-cmd $CMD',
    '--health-cmd "$CMD"',
    '--health-cmd ${{ env.CMD }}',
    '--health-cmd a\\ b',
    '--health-cmd "a\\b"',
    '--health-cmd `id`',
    '--health-cmd "`id`"',
    // GitHub's runner does not treat a single quote as a quote, so --privileged is a real option here.
    "--health-cmd 'a --privileged b'",
  ]) {
    refusedSetting(optionsBlock('>-', option));
  }
});

test('D-162: options that are not one text of health checks are refused', () => {
  for (const setting of [
    'options: ${{ matrix.options }}',
    'options:',
    'options: ""',
    'options:\n  - --health-retries 3',
  ]) {
    refusedSetting(setting);
  }
});

test('D-162: a no-break space does not split words for the runner', () => {
  refusedSetting(optionsBlock('>-', '--health-cmd x\u00a0--health-retries alpine'));
});

test('D-176: no line break may stand in the options of a container', () => {
  const blocks = ['|', '|-', '|+', '>', '>+'].flatMap((style) => [
    optionsBlock(style, '--health-retries 3'),
    optionsBlock(style, ...healthOptions),
  ]);
  for (const setting of [
    ...blocks,
    optionsBlock('|', '--health-cmd x', '--health-retries alpine'),
    optionsBlock('|', '--health-retries 24', '--health-cmd someone/image'),
    optionsBlock('|', '--health-cmd x', '--health-retries 24 --health-retries alpine'),
    optionsBlock('|-', '--health-cmd x', '--health-retries alpine', ''),
    // A blank line in the middle, a blank first line, a deeper line, a deeper blank last line.
    optionsBlock('>-', '--health-cmd x', '', '--health-retries alpine'),
    optionsBlock('>-', '', '--health-retries 3'),
    optionsBlock('>-', '--health-cmd x', '  --health-interval 5s', '--health-retries alpine'),
    optionsBlock('>-', '--health-retries 3', '  '),
    optionsBlock('>-', '--health-cmd "a', '', 'b"'),
    optionsBlock('>-', '--privileged', '', '--health-retries 3'),
  ]) {
    refusedSetting(setting, 'D-176');
  }
});

test('D-175: a container may set no entrypoint and no command', () => {
  for (const key of ['entrypoint', 'command', 'Entrypoint', 'COMMAND']) {
    for (const value of [
      ' sh',
      ' ""',
      '',
      ' ["sh", "-c"]',
      '\n  - sh',
      ' >-\n  sh -c id',
      ' |\n  sh',
      ' ${{ matrix.command }}',
    ]) {
      refusedSetting(`${key}:${value}`, 'D-175');
    }
  }
});

test('D-162: a container may list bare container ports', () => {
  passes('ports:\n  - "1433"');
  passes('ports:\n  - 1433');
  passes('ports: ["1433"]');
});

test('D-162: any other port setting of a container is refused', () => {
  for (const setting of [
    'ports:\n  - "1433:1433"',
    'ports:\n  - "127.0.0.1:1433:1433"',
    'ports:\n  - "1433/tcp"',
    'ports:\n  - "1000-2000"',
    'ports:\n  - ${{ matrix.port }}',
    'ports: 1433',
    'ports:',
  ]) {
    refusedSetting(setting);
  }
});

test('D-162: a container may have no volume', () => {
  for (const setting of [
    'volumes:\n  - /var/run/docker.sock:/var/run/docker.sock',
    'volumes:\n  - /:/host',
    'volumes:\n  - data:/data',
    'volumes: data:/data',
    'volumes: []',
  ]) {
    refusedSetting(setting);
  }
});

test('D-162: the settings of a container are read in any letter case', () => {
  refusedSetting('Options: --privileged');
  refusedSetting('PORTS:\n  - "8080:80"');
  refusedSetting('Volumes:\n  - /:/host');
  refusedSetting('EntryPoint: sh', 'D-175');
  refusedSetting('Command: ls', 'D-175');
});

test('D-162: a variable with the name of a container setting passes', () => {
  const variables = [
    'OPTIONS: --privileged',
    'PORTS: "8080:80"',
    'Volumes: /:/host',
    'ENTRYPOINT: sh',
    'command: ls',
  ]
    .map((line) => `          ${line}\n`)
    .join('');
  const text = change('          ACCEPT_EULA: "Y"\n', `          ACCEPT_EULA: "Y"\n${variables}`);
  assert.deepEqual(checkWorkflow('ci.yml', text), []);
});

test('D-162: the finding names the job and the line of the setting', () => {
  for (const [setting, ruling] of [
    ['options: --privileged', 'D-162'],
    ['ports: 1433', 'D-162'],
    ['volumes: data', 'D-162'],
    ['entrypoint: sh', 'D-175'],
    ['command: ls', 'D-175'],
  ]) {
    const text = change(serviceSettings, `        ${setting}\n`);
    const line = text.split('\n').indexOf(`        ${setting}`) + 1;

    const findings = checkWorkflow('ci.yml', text);

    assert.equal(findings.length, 1, findings.join('\n'));
    assert.ok(findings[0].startsWith(`ci.yml:${line}: job "server" `), findings[0]);
    assert.ok(findings[0].endsWith(`(${ruling})`), findings[0]);
  }
});

test('a workflow without empty top permissions is refused', () => {
  for (const value of [
    '',
    'permissions: read-all\n',
    'permissions: write-all\n',
    'permissions:\n',
    'permissions:\n  contents: read\n',
  ]) {
    refused(change('permissions: {}\n', value), /permissions: \{\}/);
  }
});

test('a job that asks for every permission is refused', () => {
  for (const value of ['write-all', 'read-all']) {
    const text = change('    permissions:\n      contents: read\n    services:', `    permissions: ${value}\n    services:`);
    refused(text, /job "server".*permission/);
  }
});

test('a job left out of needs is refused and named', () => {
  const text = change('needs: [server, web]', 'needs: [server]');

  assert.deepEqual(checkWorkflow('ci.yml', text), ['ci.yml: job "web" is not in the needs list of "gate result"']);
});

test('every form of needs is read', () => {
  assert.deepEqual(checkWorkflow('ci.yml', change('needs: [server, web]', 'needs:\n      - server\n      - web')), []);
  assert.deepEqual(checkWorkflow('ci.yml', change('needs: [server, web]', "needs: ['server', \"web\"]")), []);
  refused(change('needs: [server, web]', 'needs: server'), /job "web"/);
  refused(change('    needs: [server, web]\n', ''), /job "server"[\s\S]*job "web"/);
});

test('a gate result job that can be skipped is refused', () => {
  for (const value of ['', '    if: success()\n', '    if: ${{ always() && false }}\n', '    if: false\n']) {
    refused(change('    if: ${{ always() }}\n', value), /if: always\(\)/);
  }
  assert.deepEqual(checkWorkflow('ci.yml', change('if: ${{ always() }}', 'if: always()')), []);
});

test('ci.yml needs exactly one gate result job, and no other file needs one', () => {
  const without = change('name: gate result', 'name: summary');
  refused(without, /no job named "gate result"/);
  refused(change('  web:\n', '  web:\n    name: gate result\n'), /2 jobs named "gate result"/);
  assert.deepEqual(checkWorkflow('hygiene.yml', without), []);
});

test('a pull_request_target trigger is refused in every form', () => {
  const block = good.slice(good.indexOf('on:\n'), good.indexOf('permissions: {}'));
  for (const trigger of [
    'on: pull_request_target\n',
    'on: [push, pull_request_target]\n',
    'on:\n  - push\n  - pull_request_target\n',
    'on:\n  pull_request_target:\n    branches: [main]\n',
    "on: ['pull_request_target']\n",
  ]) {
    refused(change(block, trigger), /pull_request_target/);
  }
});

test('an empty workflow file is refused', () => {
  for (const text of ['', '\n\n', '# nothing here\n']) refused(text, /empty/);
});

test('a workflow without a trigger or a job is refused', () => {
  const jobs = good.slice(good.indexOf('jobs:\n'));
  refused(change(jobs, ''), /no jobs/);
  refused(change(jobs, 'jobs: {}\n'), /no jobs/);
  const block = good.slice(good.indexOf('on:\n'), good.indexOf('permissions: {}'));
  refused(change(block, ''), /no trigger/);
});

test('an unreadable shape fails, it does not pass', () => {
  const step = `      - uses: ${checkout}\n        with:`;
  const stepAs = (value) => change(step, `${value}\n        with:`);
  const shapes = {
    'a step in braces': change('      - run: dotnet restore --locked-mode', '      - {uses: someone/else@main}'),
    'steps on one line': change('jobs:\n', 'jobs:\n  a:\n    steps: [uses: someone/else@main]\n'),
    'a filled brace value': change('permissions: {}\nconcurrency', 'permissions: {contents: write}\nconcurrency'),
    'an anchor': change('    runs-on: ubuntu-24.04\n', '    runs-on: &os ubuntu-24.04\n'),
    'an alias': change('    runs-on: ubuntu-24.04\n', '    runs-on: *os\n'),
    'a merge key': change('    runs-on: ubuntu-24.04\n', '    <<: *base\n'),
    'a tag': change('    runs-on: ubuntu-24.04\n', '    runs-on: !!str ubuntu-24.04\n'),
    'a quoted key': stepAs(`      - "uses": someone/else@main`),
    'a space before the colon': stepAs('      - uses : someone/else@main'),
    'a key with no space after the colon': change('    timeout-minutes: 15', '    timeout-minutes:15'),
    'a value on the next line': stepAs('      - uses:\n          someone/else@main'),
    'a value folded over two lines': stepAs(`      - uses: ${checkout.split(' ')[0]}\n          more`),
    'a block value for an action': stepAs('      - uses: >-\n          someone/else@main'),
    'a block with a given indent': change('run: |\n          for', 'run: |2\n          for'),
    'a list on the next lines in brackets': change('needs: [server, web]', 'needs: [server,\n      web]'),
    'four space indentation': 'on:\n    push:\npermissions: {}\n',
    'a list level with its key': change('    branches:\n      - main', '    branches:\n    - main'),
    'a tab': change('    timeout-minutes: 15', '\ttimeout-minutes: 15'),
    'a lone carriage return': change('    timeout-minutes: 15', '    timeout-minutes: 15\r    container: node:24'),
    'a Unicode line break': change('    timeout-minutes: 15', '    timeout-minutes: 15\u2028    container: node:24'),
    'two documents': `${good}---\n${good}`,
    'a key given twice': change('permissions: {}\n', 'permissions: {}\npermissions: write-all\n'),
    'an escape in quotes': change('ACCEPT_EULA: "Y"', 'ACCEPT_EULA: "\\x59"'),
    'an open quote': change('ACCEPT_EULA: "Y"', 'ACCEPT_EULA: "Y'),
    'a list at the top': '- on: push\n',
  };
  for (const [shape, text] of Object.entries(shapes)) {
    const findings = checkWorkflow('ci.yml', text);

    assert.match(findings.join('\n'), /cannot read/, shape);
  }
});

test('a key or an indent that GitHub could read in another way fails', () => {
  const inServer = (line) => change('    timeout-minutes: 15\n', `    timeout-minutes: 15\n${line}\n`);
  for (const [shape, text] of Object.entries({
    'a capital in uses': change('      - run: dotnet restore --locked-mode', '      - Uses: someone/else@main'),
    'a capital in container': inServer('    Container: node:24'),
    'a capital in services': change('    services:\n', '    Services:\n'),
    'a capital in permissions': inServer('    PERMISSIONS: write-all'),
    'a no-break space as indent': change('    timeout-minutes: 15', '\u00a0\u00a0\u00a0\u00a0timeout-minutes: 15'),
  })) {
    assert.match(checkWorkflow('ci.yml', text).join('\n'), /cannot read/, shape);
  }
  refused(change('  push:\n', '  Pull_Request_Target:\n'), /pull_request_target/);
});

async function check(t, files) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-workflows-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const folder = join(base, 'workflows');
  if (files !== null) {
    await mkdir(folder);
    for (const [name, text] of Object.entries(files)) await writeFile(join(folder, name), text);
  }
  const result = spawnSync(process.execPath, [script, folder], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

test('the command passes a folder of good workflows', async (t) => {
  const run = await check(t, { 'ci.yml': good, 'hygiene.yml': good });

  assert.equal(run.status, 0, run.output);
});

test('the command finds a called workflow in its folder', async (t) => {
  const passed = await check(t, { 'ci.yml': caller(localCall), 'zap.yml': good });
  assert.equal(passed.status, 0, passed.output);

  const failed = await check(t, { 'ci.yml': caller(localCall) });
  assert.equal(failed.status, 1, failed.output);
  assert.match(failed.output, /^ci\.yml:\d+: .*not a workflow file/m);
});

test('the command reads every file and names the one that fails', async (t) => {
  const run = await check(t, { 'ci.yml': good, 'hygiene.yml': change('permissions: {}\n', '') });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /^hygiene\.yml: /m);
  assert.doesNotMatch(run.output, /^ci\.yml/m);
});

test('the command fails on an empty or missing workflow folder', async (t) => {
  for (const files of [{}, null]) {
    const run = await check(t, files);

    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /no workflow files/);
  }
});

test('the command fails on an empty workflow file', async (t) => {
  const run = await check(t, { 'ci.yml': good, 'hygiene.yml': '' });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /hygiene\.yml: .*empty/);
});

test('the command fails when there is no ci.yml to hold the gate result rules', async (t) => {
  const run = await check(t, { 'build.yml': good });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /no ci\.yml/);
});
