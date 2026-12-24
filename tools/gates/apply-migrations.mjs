// Runs the database script twice in the SQL Server container of the CI job, and nowhere else.
// Usage: node tools/gates/apply-migrations.mjs <container id> <database> <script file>
// The password is SQLCMDPASSWORD in the environment of the container, so no call holds it.
// Exit codes: 0 both runs gave the same list, 1 the lists differ or are empty, 2 it could not run.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { migrationName } from './migration-script.mjs';

const copied = '/tmp/migrations.sql';
// -b makes an error fail, and -I turns on quoted names.
const sqlcmd = ['/opt/mssql-tools18/bin/sqlcmd', '-C', '-b', '-I', '-S', 'localhost', '-U', 'sa'];

// D-144: the only two SQL statements written by hand, and only here.
const createDatabase = (name) => `CREATE DATABASE [${name}]`;
const listMigrations = 'SELECT MigrationId FROM __EFMigrationsHistory ORDER BY MigrationId';

export function runDocker(args, { command = 'docker' } = {}) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    timeout: 5 * 60 * 1000,
  });
}

export function run(args, { docker = runDocker, log = console.log, report = console.error } = {}) {
  try {
    const [container, database, file] = args;
    if (args.length !== 3 || !file) throw new Error('give the container id, the database name and the script file');
    if (!/^[0-9a-f]{12,64}$/i.test(container)) throw new Error('the container id must be 12 to 64 hex characters');
    if (!/^[A-Za-z0-9_]+$/.test(database)) {
      throw new Error('the database name may hold only letters, digits and underscores');
    }

    const call = (what, list) => {
      const { status, stdout, stderr, error } = docker(list);
      if (error || status !== 0) {
        // Quoted, so no line of it can act as a command of the run.
        const said = JSON.stringify(`${stderr ?? ''}${stdout ?? ''}`.trim());
        throw new Error(`${what} failed (${error?.code ?? error?.message ?? `exit ${status}`}) ${said}`);
      }
      return stdout;
    };
    const inside = (what, ...options) => call(what, ['exec', container, ...sqlcmd, ...options]);
    const apply = (what) => inside(what, '-d', database, '-i', copied);
    const applied = () =>
      inside('reading the list', '-d', database, '-h', '-1', '-W', '-Q', listMigrations)
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => migrationName.test(line));

    call('copying the script', ['cp', resolve(file), `${container}:${copied}`]);
    inside('creating the database', '-Q', createDatabase(database));
    apply('the first run');
    const first = applied();
    apply('the second run');
    const second = applied();

    if (first.join() !== second.join()) {
      report(`the second run changed the list of applied migrations: ${first.length} before, ${second.length} after`);
      return 1;
    }
    if (first.length === 0) {
      report('no migration is listed as applied');
      return 1;
    }
    log(`both runs passed, ${first.length} migration${first.length === 1 ? '' : 's'} applied`);
    return 0;
  } catch (error) {
    report(`the database script could not be run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));
