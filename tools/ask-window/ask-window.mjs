// Asks the owner in a window with two buttons (D-224). Windows only.
// Only a click on the first button is a yes. Anything else is a no.
// ask-window.ps1 draws the window, in Windows PowerShell, which is part of Windows.
// The answer is { clicked, problem }. A problem means that the window gave no answer of its own.
import { randomBytes } from 'node:crypto';
import { userInfo } from 'node:os';
import { win32 } from 'node:path';
import { fileURLToPath } from 'node:url';

const windowScript = fileURLToPath(new URL('./ask-window.ps1', import.meta.url));

// Control, format and invisible characters and line separators, which JSON quoting may leave as they are.
const hidden = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2028\u2029]/gu;
const escaped = (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`;
// A character above U+FFFF has two halves, and each is escaped.
export const oneLine = (line) => line.replace(hidden, (char) => char.split('').map(escaped).join(''));

// A row holds 100 columns. A character outside the Latin ranges can be twice as wide, so it counts for two.
const columns = (char) => (/[\x20-\x7e\u00a0-\u024f]/u.test(char) ? 1 : 2);

// A long line goes on in marked rows. Wrapping in the window could make a part of it look like a line of its own.
function rowsOf(line) {
  const rows = [''];
  let used = 0;
  for (const char of oneLine(line)) {
    if (used + columns(char) > 100) {
      rows.push('    | ');
      used = 0;
    }
    rows[rows.length - 1] += char;
    used += columns(char);
  }
  return rows;
}

// One variable of a Windows program holds 32,767 characters at most.
const longest = 32_000;

// The folder System32, by a file that Windows itself loaded. No variable names it.
export function systemFolder() {
  process.report.excludeNetwork = true;
  const { sharedObjects } = process.report.getReport();
  const found = sharedObjects.find((path) => win32.basename(path).toLowerCase() === 'ntdll.dll');
  if (!found) throw new Error('the Windows folder was not found');
  return win32.dirname(found);
}

const answered = (result, status, answer) =>
  !result.error && !result.signal && result.status === status && result.stdout === answer;

function whyNot({ error, status, signal, stderr }) {
  if (error?.code === 'ETIMEDOUT') return 'the window did not end in time';
  if (error) return `PowerShell did not run: ${error.message}`;
  const said = String(stderr ?? '').trim();
  // PowerShell breaks its message into lines, at any place.
  if (said.replace(/\s/g, '').includes('about_Execution_Policies')) {
    return 'the script policy of this PC does not let the window script run';
  }
  const first = said.split(/\r?\n/)[0];
  return `the window could not open or failed (${signal ?? `exit ${status}`})${first && `: ${first}`}`;
}

// `execute` is spawnSync, or a stand-in in the tests.
export function askWindow(execute, findSystem = systemFolder) {
  return ({ title, lines, button }) => {
    const no = (problem) => ({ clicked: false, problem });
    try {
      // New on each start, so no earlier answer counts.
      const nonce = randomBytes(16).toString('hex');
      const what = { title: oneLine(title), button: oneLine(button), rows: lines.flatMap(rowsOf), nonce };
      const data = Buffer.from(JSON.stringify(what)).toString('base64');
      if (data.length > longest) return no('the text is too long for the window');

      const system = findSystem();
      const root = win32.dirname(system);
      const home = win32.join(system, 'WindowsPowerShell', 'v1.0');
      // Windows names the profile folder itself. No variable does.
      const profile = userInfo().homedir;
      const temp = win32.join(profile, 'AppData', 'Local', 'Temp');
      const result = execute(win32.join(home, 'powershell.exe'), ['-NoProfile', '-STA', '-File', windowScript], {
        cwd: home,
        env: {
          SystemRoot: root,
          windir: root,
          SystemDrive: win32.parse(root).root.slice(0, 2),
          // Commands are looked up in the system folder only.
          PATH: system,
          USERPROFILE: profile,
          TEMP: temp,
          TMP: temp,
          // Node copies these from the caller when they are not named. The window needs none of them.
          HOMEDRIVE: '',
          HOMEPATH: '',
          LOGONSERVER: '',
          USERDOMAIN: '',
          USERNAME: '',
          OLMCP_ASK: data,
        },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        // The window closes itself after 10 minutes. This is the second stop.
        timeout: 11 * 60_000,
      });
      if (answered(result, 0, `yes:${nonce}`)) return { clicked: true, problem: null };
      if (answered(result, 1, `no:${nonce}`)) return { clicked: false, problem: null };
      return no(whyNot(result));
    } catch (problem) {
      return no(`the window could not open: ${problem.message}`);
    }
  };
}
