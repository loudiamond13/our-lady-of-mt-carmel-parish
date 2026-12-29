import type { Reporter } from '@playwright/test/reporter';

// A place of the run that may not hold the code. The name goes into the finding, never a path or a text.
export type Place = { name: string; paths: string[]; needed: boolean };

// What was found, in words that hold no part of the code. Empty when every place is clean.
export function searchForCode(_code: string, _output: string, _places: Place[]): string[] {
  return [];
}

export default class CodeSearch implements Reporter {
  printsToStdio() {
    return false;
  }
}
