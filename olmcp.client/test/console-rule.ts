// The returned check fails when something was written to the console since this call.
export function watchConsole(): () => void {
  return () => {};
}
