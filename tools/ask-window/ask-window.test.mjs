import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { win32 } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { askWindow, oneLine, systemFolder } from './ask-window.mjs';

const script = fileURLToPath(new URL('./ask-window.ps1', import.meta.url));
const system = () => 'X:\\made-up\\System32';

const asked = (more) => ({
  title: 'Merge pull request #12',
  lines: ['Pull request #12', 'Title: "Example change"'],
  button: 'Merge',
  ...more,
});
const dataOf = (options) => JSON.parse(Buffer.from(options.env.OLMCP_ASK, 'base64').toString('utf8'));

// Stands in for PowerShell. `answer` makes its result from the data it got.
function open(answer, what = asked()) {
  const starts = [];
  const execute = (file, args, options) => {
    const data = dataOf(options);
    starts.push({ file, args, options, data });
    return answer(data);
  };
  return { ...askWindow(execute, system)(what), starts };
}

const ended = (status, stdout, more) => ({ status, signal: null, stdout, stderr: '', ...more });
const yes = ({ nonce }) => ended(0, `yes:${nonce}`);
const no = ({ nonce }) => ended(1, `no:${nonce}`);

test('the answer of a click on the first button is a yes', () => {
  const { clicked, problem, starts } = open(yes);

  assert.equal(clicked, true);
  assert.equal(problem, null);
  assert.equal(starts.length, 1);
});

test('the no of the window, for Cancel, Esc, closing or 10 minutes, is a no with no problem', () => {
  const { clicked, problem } = open(no);

  assert.equal(clicked, false);
  assert.equal(problem, null);
});

const timedOut = Object.assign(new Error('spawnSync powershell.exe ETIMEDOUT'), { code: 'ETIMEDOUT' });
const notStarted = Object.assign(new Error('spawnSync powershell.exe ENOENT'), { code: 'ENOENT' });
const blockedText = 'cannot be loaded because running scripts is disabled. For more information, see about_Execution_Policies';

const unknown = [
  ['a yes with another exit code', ({ nonce }) => ended(1, `yes:${nonce}`)],
  ['a yes with a line end', ({ nonce }) => ended(0, `yes:${nonce}\r\n`)],
  ['a yes with more before it', ({ nonce }) => ended(0, `warning\r\nyes:${nonce}`)],
  ['a yes with another value', () => ended(0, `yes:${'0'.repeat(32)}`)],
  ['a bare yes', () => ended(0, 'yes')],
  ['no output', () => ended(0, '')],
  ['a no with exit code 0', ({ nonce }) => ended(0, `no:${nonce}`)],
  ['a killed program', ({ nonce }) => ({ status: null, signal: 'SIGTERM', stdout: `yes:${nonce}`, stderr: '' })],
  ['a program that ran out of time', ({ nonce }) => ({ ...yes({ nonce }), status: null, error: timedOut })],
  ['a program that could not start', () => ({ status: null, signal: null, stdout: null, stderr: null, error: notStarted })],
  ['a yes beside an error', (data) => ({ ...yes(data), error: new Error('example') })],
  ['a failed script', () => ended(2, '', { stderr: 'example problem' })],
  ['a parse error', () => ended(1, '', { stderr: 'example problem' })],
  [
    'an execute that throws',
    () => {
      throw new Error('example problem');
    },
  ],
  ['an execute that returns nothing', () => undefined],
];

for (const [name, answer] of unknown) {
  test(`${name} is a no with a reason`, () => {
    const { clicked, problem } = open(answer);

    assert.equal(clicked, false);
    assert.equal(typeof problem, 'string');
    assert.ok(problem.length > 0);
  });
}

test('a script that the policy of the PC does not let run is named as the reason', () => {
  const { clicked, problem } = open(() => ended(1, '', { stderr: blockedText }));

  assert.equal(clicked, false);
  assert.match(problem, /script policy/);
});

test('each start has a new value in its answer, so an earlier yes is a no', () => {
  const first = open(yes);
  const second = open(() => yes(first.starts[0].data));

  assert.match(first.starts[0].data.nonce, /^[0-9a-f]{32}$/);
  assert.notEqual(second.starts[0].data.nonce, first.starts[0].data.nonce);
  assert.equal(second.clicked, false);
});

test('PowerShell is started by its full path in the Windows folder, with no profile, one thread and the file', () => {
  const [{ file, args, options }] = open(no).starts;

  assert.equal(file, 'X:\\made-up\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
  assert.deepEqual(args, ['-NoProfile', '-STA', '-File', script]);
  assert.equal(options.cwd, 'X:\\made-up\\System32\\WindowsPowerShell\\v1.0');
  assert.deepEqual(options.stdio, ['ignore', 'pipe', 'pipe']);
  assert.ok(!options.shell);
  // A second stop behind the 10 minutes of the window.
  assert.ok(options.timeout > 10 * 60_000 && options.timeout <= 12 * 60_000, String(options.timeout));
});

test('PowerShell gets its data in the variables of its own process, and Windows names the folders', () => {
  const [{ options }] = open(no).starts;
  const { OLMCP_ASK, ...env } = options.env;
  const profile = userInfo().homedir;
  const temp = win32.join(profile, 'AppData', 'Local', 'Temp');

  assert.ok(OLMCP_ASK);
  assert.deepEqual(env, {
    SystemRoot: 'X:\\made-up',
    windir: 'X:\\made-up',
    SystemDrive: 'X:',
    PATH: 'X:\\made-up\\System32',
    USERPROFILE: profile,
    TEMP: temp,
    TMP: temp,
    // Not needed, and empty so that none of the caller's is copied in.
    HOMEDRIVE: '',
    HOMEPATH: '',
    LOGONSERVER: '',
    USERDOMAIN: '',
    USERNAME: '',
  });
  assert.equal(process.env.OLMCP_ASK, undefined);
});

// Text that would be code in a command line.
const rough = 'Say "hi" $(Get-Date) `n %PATH% \'x\'\nCommit: faked';
const shown = 'Say "hi" $(Get-Date) `n %PATH% \'x\'\\u000aCommit: faked';

test('the title, the lines and the button go as base64 data, and no text of theirs is an argument', () => {
  const [{ args, options, data }] = open(no, asked({ title: rough, lines: [rough, ''] })).starts;

  assert.match(options.env.OLMCP_ASK, /^[A-Za-z0-9+/]+=*$/);
  assert.equal(data.title, shown);
  assert.equal(data.button, 'Merge');
  assert.deepEqual(data.rows, [shown, '']);
  assert.doesNotMatch(JSON.stringify(args), /Get-Date|faked/);
});

test('hidden characters are escaped, also when the caller did not escape them', () => {
  const unseen = 'a\u202eb\u200bc\u0085d\u2028e\u{e0041}';
  const escapes = 'a\\u202eb\\u200bc\\u0085d\\u2028e\\udb40\\udc41';
  const [{ data }] = open(no, asked({ lines: [unseen, 'Ni\u00f1o'] })).starts;

  assert.equal(oneLine(unseen), escapes);
  assert.deepEqual(data.rows, [escapes, 'Ni\u00f1o']);
  // Escaped text stays as it is, so the lines are those that were printed.
  assert.equal(oneLine(escapes), escapes);
});

test('a long line goes on in marked rows, so no part of it looks like a line of its own', () => {
  const long = `Title: "${'x'.repeat(92)}Commit: faked${'y'.repeat(100)}"`;
  const [{ data }] = open(no, asked({ lines: [long] })).starts;

  assert.equal(data.rows.length, 3);
  assert.ok(data.rows.every((row) => row.length <= 106), data.rows.join('\n'));
  assert.ok(data.rows.slice(1).every((row) => row.startsWith('    | ')), data.rows.join('\n'));
  assert.equal(data.rows.map((row, at) => (at === 0 ? row : row.slice(6))).join(''), long);
});

test('a character of two halves is not cut in two', () => {
  const line = `${'x'.repeat(98)}\u{1f600}\u{1f600}`;
  const [{ data }] = open(no, asked({ lines: [line] })).starts;

  assert.deepEqual(data.rows, [`${'x'.repeat(98)}\u{1f600}`, '    | \u{1f600}']);
});

test('a character outside the Latin ranges can be twice as wide, so a row holds half as many', () => {
  const wide = '\u6f22';
  const [{ data }] = open(no, asked({ lines: [wide.repeat(120), `${'x'.repeat(60)}${wide.repeat(30)}`] })).starts;

  assert.deepEqual(data.rows, [
    wide.repeat(50),
    `    | ${wide.repeat(50)}`,
    `    | ${wide.repeat(20)}`,
    `${'x'.repeat(60)}${wide.repeat(20)}`,
    `    | ${wide.repeat(10)}`,
  ]);
});

test('accented Latin letters count for one, so such a line is not cut early', () => {
  const line = 'Ni\u00f1o \u0142\u00e9'.repeat(12);
  const [{ data }] = open(no, asked({ lines: [line] })).starts;

  assert.ok(line.length <= 100);
  assert.deepEqual(data.rows, [line]);
});

test('D-236: too much text starts nothing and is a no with a clear reason', () => {
  const { clicked, problem, starts } = open(yes, asked({ lines: Array.from({ length: 400 }, () => 'x'.repeat(100)) }));

  assert.equal(clicked, false);
  assert.match(problem, /too long/);
  assert.deepEqual(starts, []);
});

test('without a Windows folder nothing starts', () => {
  const starts = [];
  const window = askWindow(
    (...start) => starts.push(start),
    () => {
      throw new Error('the Windows folder was not found');
    },
  );
  const { clicked, problem } = window(asked());

  assert.equal(clicked, false);
  assert.match(problem, /Windows folder/);
  assert.deepEqual(starts, []);
});

const source = readFileSync(script, 'utf8');

test('the window script is plain ASCII, as a file with no BOM is read as ANSI', () => {
  assert.match(source, /^[\t\n\r\x20-\x7e]+$/);
});

test('every command of the window script is a function of its own or is named with its module', () => {
  const code = source.replace(/^\s*#.*$/gm, '');
  const own = new Set([...code.matchAll(/^function ([\w-]+)/gm)].map(([, name]) => name));
  const names = [...code.matchAll(/(Microsoft\.PowerShell\.\w+\\)?\b([A-Z][A-Za-z]+-[A-Z]\w*)/g)];

  assert.ok(names.length > 0);
  assert.deepEqual(names.filter(([, module, name]) => !module && !own.has(name)).map(([name]) => name), []);
});

// No test can run the lines behind a shown window, so they are read.
test('after the window, only the click on the first button gives a yes', () => {
  assert.match(
    source,
    /\[void\]\$form\.ShowDialog\(\)\r?\n +if \(\$script:clicked\) \{ Send-Answer 'yes' 0 \}\r?\n +Send-Answer 'no' 1\r?\n\}/,
  );
  assert.equal(source.match(/'yes'/g).length, 1);
  assert.deepEqual(source.match(/\$(script:)?clicked[ \t]*=[ \t]*[^\s}]+/g), [
    '$script:clicked = $false',
    '$script:clicked = $true',
    '$script:clicked = $false',
  ]);
});

// The lines of one handler of the form.
const handler = (name) => source.match(new RegExp(`\\$form\\.add_${name}\\(\\{([\\s\\S]*?)\\r?\\n  \\}\\)`))?.[1] ?? '';
const linesOf = (name) => handler(name).split('\n').map((line) => line.trim());

test('the shown window starts its 10 minute limit, and the focus alone starts the delay', () => {
  assert.ok(linesOf('Shown').includes('$limit.Start()'), handler('Shown'));
  assert.ok(!handler('Shown').includes('$delay'), handler('Shown'));
  assert.equal(source.match(/\$delay\.Start\(\)/g).length, 1);
});

test('D-234: without the focus the first button is off and its delay stops, and with it the delay starts anew', () => {
  for (const line of ['$script:focused = $false', '$script:pressed = $false', '$delay.Stop()', '$first.Enabled = $false']) {
    assert.ok(linesOf('Deactivate').includes(line), `${line}\n${handler('Deactivate')}`);
  }
  const activated = linesOf('Activated');
  for (const line of ['$script:focused = $true', '$script:away = -not (Test-Focus)', '$first.Enabled = $false', '$delay.Stop()', '$delay.Start()']) {
    assert.ok(activated.includes(line), `${line}\n${handler('Activated')}`);
  }
  assert.ok(activated.indexOf('$delay.Stop()') < activated.indexOf('$delay.Start()'));
  // A tick without the focus does nothing, and a press from before the switch does not count.
  const [, tick = ''] = source.match(/\$delay\.add_Tick\(\{([\s\S]*?)\r?\n  \}\)/) ?? [];
  assert.match(tick, /^\s*if \(-not \$script:focused\) \{ return \}\r?$/m);
  assert.match(tick, /^\s*if \(-not \(Test-Focus\)\) \{ \$script:away = \$true \}\r?$/m);
  assert.match(source, /^\s*if \(\$script:pressed -and \$mouse\.Button -eq 'Left'\) \{\r?$/m);
  assert.match(source, /^\s*\$script:pressed = \$from\.Enabled -and \$mouse\.Button -eq 'Left'\r?$/m);
  // Only the delay switches the button on, and only for the window that Windows says has the focus.
  assert.equal(source.match(/\$first\.Enabled\s*=\s*\$true/g).length, 1);
  assert.match(source, /^function Test-Focus \{ \[System\.Windows\.Forms\.Form\]::ActiveForm -eq \$form \}\r?$/m);
  // The tests give themselves the focus only after the lines that can show a window.
  const shows = source.indexOf('[void]$form.ShowDialog()');
  assert.equal(source.match(/function Test-Focus/g).length, 2);
  assert.ok(source.lastIndexOf('function Test-Focus') > shows && source.indexOf('function Test-Focus') < shows);
});

test('D-237: the first button takes only the mouse, and the keyboard has no way to a yes', () => {
  const events = [...source.matchAll(/\$first\.add_(\w+)/g)].map(([, name]) => name);

  assert.deepEqual(events, ['MouseDown', 'MouseClick']);
  assert.match(source, /^\$first\.TabStop = \$false\r?$/m);
  assert.doesNotMatch(source, /AcceptButton = |KeyPreview|add_Key|add_PreviewKey/);
});

// A call that would show a window or a box.
const showsSomething = /(\.|::)Show\(|Application\]::Run/;

// The tests below build the real window. These lines keep them from ever showing one.
function assertNeverShownWithAnArgument() {
  assert.match(source, /^\$describe = \$args\.Count -gt 0$/m);
  assert.match(source, /if \(-not \$describe\) \{\s+\[void\]\$form\.ShowDialog\(\)/);
  assert.equal(source.match(/ShowDialog/g).length, 1);
  assert.doesNotMatch(source, showsSomething);
}

test('the window script shows a window only when it has no argument', () => {
  for (const call of ['$form.Show()', "[System.Windows.Forms.MessageBox]::Show('x')", '[System.Windows.Forms.Application]::Run($form)']) {
    assert.match(call, showsSomething);
  }
  assertNeverShownWithAnArgument();
});

if (process.platform === 'win32') {
  // Builds the real window and never shows it.
  const built = (what = asked()) => {
    assertNeverShownWithAnArgument();
    let run;
    let sent;
    const result = askWindow((file, args, options) => {
      sent = dataOf(options);
      run = spawnSync(file, [...args, '-Describe'], { ...options, timeout: 60_000 });
      return run;
    })(what);
    assert.equal(run.status, 3, run.stderr);
    const parts = JSON.parse(Buffer.from(run.stdout, 'base64').toString('utf8'));
    return { result, run, sent, parts };
  };

  test('the Windows folder is found without any variable', () => {
    const before = process.env.SystemRoot;
    try {
      process.env.SystemRoot = 'X:\\made-up';
      const found = systemFolder();

      assert.equal(win32.basename(found).toLowerCase(), 'system32');
      assert.ok(existsSync(win32.join(found, 'WindowsPowerShell', 'v1.0', 'powershell.exe')), found);
    } finally {
      process.env.SystemRoot = before;
    }
  });

  const powershell = win32.join(systemFolder(), 'WindowsPowerShell', 'v1.0', 'powershell.exe');

  test("the search path of PowerShell is the system folder only, whatever the caller's is", () => {
    const before = process.env.Path;
    let run;
    try {
      process.env.Path = `X:\\made-up;${before}`;
      // The same start, with one line of PowerShell in place of the window script.
      askWindow((file, args, options) => {
        run = spawnSync(file, ['-NoProfile', '-NonInteractive', '-Command', '$env:Path'], { ...options, timeout: 60_000 });
        return run;
      })(asked());
    } finally {
      process.env.Path = before;
    }

    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.trim().toLowerCase(), systemFolder().toLowerCase());
  });

  // The parser of PowerShell reads the script and runs nothing of it.
  test('the parser of PowerShell finds no command that is neither its own nor named with its module', () => {
    const parse = [
      '$tokens = $null; $errors = $null',
      '$tree = [System.Management.Automation.Language.Parser]::ParseFile($env:OLMCP_SCRIPT, [ref]$tokens, [ref]$errors)',
      "$tree.FindAll({ $args[0] -is [System.Management.Automation.Language.CommandAst] }, $true) | ForEach-Object { 'command ' + $_.GetCommandName() }",
      "$tree.FindAll({ $args[0] -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $true) | ForEach-Object { 'function ' + $_.Name }",
      "'errors ' + $errors.Count",
    ].join('\n');
    const run = spawnSync(powershell, ['-NoProfile', '-NonInteractive', '-Command', parse], {
      env: { ...process.env, OLMCP_SCRIPT: script },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    assert.equal(run.status, 0, run.stderr);
    const lines = run.stdout.split(/\r?\n/).filter(Boolean);
    const of = (kind) => lines.filter((line) => line.startsWith(`${kind} `)).map((line) => line.slice(kind.length + 1));
    const own = new Set(of('function'));

    assert.deepEqual(of('errors'), ['0']);
    assert.ok(of('command').length > 0);
    assert.deepEqual(of('command').filter((name) => !own.has(name) && !name.startsWith('Microsoft.PowerShell.')), []);
  });

  test('a script policy variable of the caller does not reach PowerShell', () => {
    const before = process.env.PSExecutionPolicyPreference;
    try {
      process.env.PSExecutionPolicyPreference = 'Restricted';
      built();
    } finally {
      if (before === undefined) delete process.env.PSExecutionPolicyPreference;
      else process.env.PSExecutionPolicyPreference = before;
    }
  });

  // The variable is set for this one program only. No setting of the PC changes.
  test('a real PowerShell that may not run the script is a no, with the script policy as the reason', () => {
    // A policy of the organisation would win over the variable, and the script would run.
    assertNeverShownWithAnArgument();
    const { clicked, problem } = askWindow((file, args, options) => {
      const env = { ...options.env, PSExecutionPolicyPreference: 'Restricted' };
      return spawnSync(file, [...args, '-Describe'], { ...options, env, timeout: 60_000 });
    })(asked());

    assert.equal(clicked, false);
    assert.match(problem, /script policy/);
  });

  test('the built window shows the lines in a box that scrolls and cannot be edited', () => {
    const { parts } = built();

    assert.equal(parts.title, 'Merge pull request #12');
    assert.equal(parts.text, 'Pull request #12\r\nTitle: "Example change"');
    assert.deepEqual([parts.multiline, parts.readOnly, parts.scrollBars, parts.wordWrap], [true, true, 'Both', false]);
    assert.equal(parts.topMost, true);
  });

  test('the built window starts on Cancel, has no accept button, and its first button is off', () => {
    const { parts } = built(asked({ button: 'Change the rule' }));

    assert.deepEqual(parts.buttons, ['Change the rule', 'Cancel']);
    assert.equal(parts.focus, 'Cancel');
    assert.equal(parts.cancelButton, 'Cancel');
    assert.equal(parts.hasAcceptButton, false);
    assert.equal(parts.firstTabStop, false);
    assert.equal(parts.firstEnabled, false);
    assert.equal(parts.delayMilliseconds, 1500);
    assert.equal(parts.limitMilliseconds, 600_000);
  });

  test('in the built window only a left click of the mouse on the first button counts', () => {
    const { parts } = built();

    assert.deepEqual(parts.clicked, {
      atStart: false,
      // D-237: what the keyboard does to a button.
      afterKey: false,
      afterSpace: false,
      afterEnter: false,
      afterRight: false,
      afterLeft: true,
      afterLimit: false,
    });
  });

  // The real handlers of the form are raised, and it is never shown.
  test('D-234: the first button follows the focus of the window', () => {
    const { steps } = built().parts;
    const off = { on: false, running: false };
    const waiting = { on: false, running: true };
    const on = { on: true, running: false };

    assert.deepEqual(steps, {
      // Windows says that a window which was never shown has no focus.
      realFocus: false,
      opened: off,
      tickBeforeAnyFocus: off,
      activated: waiting,
      afterDelay: on,
      deactivated: off,
      tickAfterDeactivate: off,
      back: waiting,
      clickThatBringsItBack: false,
      backAfterDelay: on,
      pressedAcrossSwitch: false,
      // Another program has the focus, though the window was told that it is the active one.
      elsewhere: waiting,
      firstTickBack: waiting,
      secondTickBack: on,
      // The focus came while the delay ran, so a whole delay is counted from then on.
      focusDuringDelay: waiting,
      fullDelayWithFocus: on,
    });
  });

  test('a built window never gives a yes', () => {
    const { result, run, sent } = built();

    assert.equal(result.clicked, false);
    assert.ok(!run.stdout.includes(`yes:${sent.nonce}`));
    assert.ok(!Buffer.from(run.stdout, 'base64').toString('utf8').includes(sent.nonce));
  });

  test('a title with quotes, a dollar sign, a backtick and a line break arrives as plain text', () => {
    const { parts } = built(asked({ title: rough, lines: [rough, 'Ni\u00f1o'] }));

    assert.equal(parts.title, shown);
    assert.equal(parts.text, `${shown}\r\nNi\u00f1o`);
  });

  const inside = (inner, outer) =>
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height;

  test('the window stays inside the working area, also a small one, so both buttons can be seen', () => {
    const { places } = built(asked({ button: 'Change the rule' })).parts;

    assert.deepEqual(places.small.area, { x: 100, y: 50, width: 911, height: 512 });
    for (const { area, window, client, buttons } of [places.screen, places.small]) {
      const seen = JSON.stringify({ area, window, client, buttons });

      assert.ok(area.width > 0 && inside(window, area), seen);
      assert.equal(buttons.length, 2, seen);
      // Side by side in the strip at the bottom.
      const strip = { x: 0, y: client.height - 44, width: client.width, height: 44 };
      for (const button of buttons) assert.ok(button.width > 0 && inside(button, strip), seen);
      assert.ok(buttons[0].x + buttons[0].width <= buttons[1].x, seen);
    }
  });

  test('a row of wide characters fits in the first view', () => {
    const lines = ['\u6f22', '\uff37', '\u{1f600}', 'W', '\u0416'].map((char) => char.repeat(120));
    const { widest, view } = built(asked({ lines })).parts;

    assert.ok(widest > 0 && widest <= view, `widest row ${widest}, view ${view}`);
  });

  test('a long text arrives whole', () => {
    const lines = Array.from({ length: 230 }, (_, at) => `${at}: ${'x'.repeat(90)}`);
    const { parts, sent } = built(asked({ lines }));

    assert.ok(sent.rows.length === 230);
    assert.equal(parts.text, lines.join('\r\n'));
  });
}
