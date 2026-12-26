// These two put no message in the console. React's development build calls both.
const writesNothing = ['createTask', 'timeStamp'];

// Puts a silent function in place of each console function.
// The returned check puts the real ones back, then fails when something was written.
export function watchConsole(): () => void {
  const real = Object.entries(console).filter(
    ([name, value]) => typeof value === 'function' && !writesNothing.includes(name),
  );
  const calls: { name: string; values: unknown[] }[] = [];

  for (const [name] of real) {
    // Not vi.spyOn: vi.restoreAllMocks in a test would take the watch off.
    Reflect.set(console, name, (...values: unknown[]) => {
      // console.assert writes only when its first value does not hold.
      if (name === 'assert' && values.shift()) return;
      calls.push({ name, values });
    });
  }

  return () => {
    Object.assign(console, Object.fromEntries(real));
    if (calls.length === 0) return;
    const lines = calls.map(({ name, values }) => `console.${name}: ${values.map(String).join(' ')}`);
    throw new Error(`The test wrote to the console.\n${lines.join('\n')}`);
  };
}

// Watches from now on. A check starts the next watch, also when it fails. The last check does not.
export function keepWatching() {
  let check = watchConsole();
  return {
    checkAndGoOn() {
      try {
        check();
      } finally {
        check = watchConsole();
      }
    },
    checkAndStop() {
      check();
    },
  };
}
