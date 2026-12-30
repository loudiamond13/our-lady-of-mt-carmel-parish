// Checks the built stylesheet: every token of the UI contract has its value, and no other token of its
// groups exists. No rule has a color or a screen width of its own (D-386), and no file comes from another site.
// Usage: node tools/gates/theme-tokens.mjs <web folder>
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { printable } from './package-age.mjs';

// WEB-04: the tokens of 03-UI-SPEC.md, as olmcp.client/src/index.css names them. A new token goes in
// both places. The shadows are navy at 35%.
export const tokens = {
  '--color-navy': '#0b1b45',
  '--color-ink': '#0b1736',
  '--color-primary': '#2446e0',
  '--color-primary-small': '#1f3dc4',
  '--color-gold': '#ffc857',
  '--color-page-public': '#f7f9fd',
  '--color-page-admin': '#f1f4fb',
  '--color-surface': '#ffffff',
  '--color-pale-blue': '#e4ecff',
  '--color-selected-row': '#edf2ff',
  '--color-day-column': '#eaeffa',
  '--color-placeholder-light': '#dce6ff',
  '--color-placeholder-navy': '#2b4598',
  '--color-text-secondary': '#51607f',
  '--color-text-body': '#3d4b69',
  '--color-text-nav-admin': '#33415f',
  '--color-text-tab': '#46536f',
  '--color-on-navy': '#d5def8',
  '--color-on-navy-small': '#c3d0f5',
  '--color-border-panel': '#dce3f0',
  '--color-divider': '#e6ecf8',
  '--color-divider-pale-blue': '#b3c3ee',
  '--color-divider-navy': '#263a75',
  '--color-border-input': '#7886a6',
  '--color-border-secondary': '#b9c5df',
  '--color-border-on-navy': '#6f86cc',
  '--color-tab-track-admin': '#dfe6f5',
  '--color-ridge-back': '#1c3789',
  '--color-ridge-back-facet': '#284ab0',
  '--color-ridge-middle': '#3e63ee',
  '--color-ridge-middle-facet': '#6e8cf6',
  '--color-published': '#125c38',
  '--color-published-bg': '#dbf2e5',
  '--color-draft': '#664600',
  '--color-draft-bg': '#ffe9b5',
  '--color-pinned': '#1f3dc4',
  '--color-pinned-bg': '#dce6ff',
  '--color-success': '#17784a',
  '--color-attention': '#8a3a00',
  '--color-dot-urgent': '#c2410c',
  '--color-dot-notice': '#e0a100',
  '--color-error': '#b3261e',
  '--color-confession': '#d3deff',
  '--color-focus-light': '#2446e0',
  '--color-focus-navy': '#ffc857',
  '--font-display': "'Red Hat Display Variable', sans-serif",
  '--font-text': "'Red Hat Text Variable', 'Segoe UI', sans-serif",
  '--text-tab': '0.8125rem',
  '--text-tab--line-height': 'normal',
  '--text-strip': '0.8125rem',
  '--text-strip--line-height': '1.2',
  '--text-small': '0.875rem',
  '--text-small--line-height': '1.5',
  '--text-control': '0.9375rem',
  '--text-control--line-height': '1.5',
  '--text-base': '1rem',
  '--text-base--line-height': '1.5',
  '--text-page': '1.0625rem',
  '--text-page--line-height': '1.5',
  '--text-welcome-tablet': '1.125rem',
  '--text-welcome-tablet--line-height': '1.55',
  '--text-welcome': '1.1875rem',
  '--text-welcome--line-height': '1.55',
  '--text-eyebrow': '1.125rem',
  '--text-eyebrow--line-height': '1.5',
  '--text-brand-phone': '1.0625rem',
  '--text-brand-phone--line-height': '1.15',
  '--text-brand-phone--letter-spacing': '-0.02em',
  '--text-brand': '1.125rem',
  '--text-brand--line-height': '1.2',
  '--text-brand-admin': '1.125rem',
  '--text-brand-admin--line-height': '1.25',
  '--text-brand-admin--letter-spacing': '-0.02em',
  '--text-panel-title': '1.3125rem',
  '--text-panel-title--line-height': '1.2',
  '--text-panel-title--letter-spacing': '-0.02em',
  '--text-code-title-phone': '1.75rem',
  '--text-code-title-phone--line-height': '1.15',
  '--text-code-title-phone--letter-spacing': '-0.02em',
  '--text-admin-title': '2.125rem',
  '--text-admin-title--line-height': '1.15',
  '--text-admin-title--letter-spacing': '-0.02em',
  '--text-title-phone': '2rem',
  '--text-title-phone--line-height': '1.15',
  '--text-title-phone--letter-spacing': '-0.02em',
  '--text-title-tablet': '2.5rem',
  '--text-title-tablet--line-height': '1.1',
  '--text-title-tablet--letter-spacing': '-0.03em',
  '--text-title': '2.875rem',
  '--text-title--line-height': '1.1',
  '--text-title--letter-spacing': '-0.03em',
  '--text-hero-phone': '2.75rem',
  '--text-hero-phone--line-height': '1.03',
  '--text-hero-phone--letter-spacing': '-0.035em',
  '--text-hero-tablet': '3.625rem',
  '--text-hero-tablet--line-height': '1.02',
  '--text-hero-tablet--letter-spacing': '-0.035em',
  '--text-hero': 'clamp(2.625rem, 5.4vw, 4.75rem)',
  '--text-hero--line-height': '1.02',
  '--text-hero--letter-spacing': '-0.035em',
  '--radius-line': '6px',
  '--radius-label': '7px',
  '--radius-tab': '9px',
  '--radius-control': '10px',
  '--radius-control-large': '12px',
  '--radius-panel': '18px',
  '--radius-sheet': '20px',
  '--radius-arch-phone': '140px',
  '--radius-arch-tablet': '150px',
  '--radius-arch': '230px',
  '--shadow-sheet': '0 -16px 40px -16px #0b1b4559',
  '--shadow-next-mass': '0 24px 60px -24px #0b1b4559',
  '--breakpoint-md': '48rem',
  '--breakpoint-xl': '80rem',
  '--spacing-menu-room': 'calc(5.5rem + env(safe-area-inset-bottom))',
  '--animate-skeleton': 'skeleton-fade 1.8s ease-in-out infinite',
};

// The groups that index.css clears, so that Tailwind's own values cannot come back.
const cleared = /^--(color|font(?!-weight-)|text|radius|shadow|inset-shadow|drop-shadow|breakpoint|animate)-/;
// The second value of a token: the fade stands still with reduced motion (A11Y-04).
const alsoAllowed = { '--animate-skeleton': 'none' };

// The build shortens values, so both sides are brought to one form.
const plain = (value) =>
  value
    .trim()
    .toLowerCase()
    .replaceAll('"', "'")
    .replace(/\s+/g, ' ')
    .replace(/ ?, ?/g, ', ')
    .replace(/(^|[^\d.])0+(?=\.\d)/g, '$1')
    .replace(/#([\da-f])([\da-f])([\da-f])(?![\da-f])/g, '#$1$1$2$2$3$3');

// The colors beside the tokens: none, the navy of the shadows, the dark area behind the admin side panel
// in its two forms (D-354), and what Tailwind gives a placeholder text.
const otherColors = [
  '#0000',
  '#0b1b4559',
  '#0b17368c',
  'color-mix(in oklab, var(--color-ink) 55%, transparent)',
  'color-mix(in oklab, currentcolor 50%, transparent)',
];
const colorFunctions = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk)\(/g;
// The names of CSS. Those of the system, as in high contrast mode, are the reader's own and are not here.
const colorNames = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
  lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
  mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
  slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
  whitesmoke yellow yellowgreen`.split(/\s+/),
);

const noComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

export function tokenProblems(css) {
  const found = new Set();
  const seen = new Set();
  for (const [, name, value] of noComments(css).matchAll(/(?<=[{;]\s*)(--[\w-]+)\s*:([^;{}]*)/g)) {
    if (!Object.hasOwn(tokens, name)) {
      if (cleared.test(name)) found.add(`${printable(name)} is not a token of the UI contract`);
      continue;
    }
    seen.add(name);
    if (plain(value) === plain(tokens[name]) || plain(value) === alsoAllowed[name]) continue;
    found.add(`${name} is ${printable(value.trim())}, not ${tokens[name]}`);
  }
  for (const name of Object.keys(tokens)) {
    if (!seen.has(name)) found.add(`${name} is missing`);
  }
  return [...found];
}

const inDesign = new Set([...Object.values(tokens), ...otherColors].map(plain));

// An address, words in quotes, a comment, or one escaped character.
const noRule = /url\(\s*(?:"(?:\\.|[^"\\])*"\s*|'(?:\\.|[^'\\])*'\s*|[^"'\s)][^)]*)?\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\\./gi;
const withoutWords = (found) => (found.startsWith('\\') ? '_' : found.startsWith('/*') ? ' ' : "''");

// Hands each color function to the judge, up to its own closing bracket, and gives back what is left.
function judgeFunctions(value, judge) {
  let left = '';
  let at = 0;
  for (const { index, 0: name } of value.matchAll(colorFunctions)) {
    if (index < at) continue;
    let end = index + name.length;
    for (let open = 1; open > 0 && end < value.length; end += 1) {
      if (value[end] === '(') open += 1;
      if (value[end] === ')') open -= 1;
    }
    left += value.slice(at, index) + judge(value.slice(index, end));
    at = end;
  }
  return left + value.slice(at);
}

// Every color written in a rule that is not one of the design. Addresses, words in quotes and font names hold none.
export function otherColorsIn(css) {
  const rules = css.replace(noRule, withoutWords);
  const found = new Set();
  const judge = (color) => {
    if (!inDesign.has(plain(color))) found.add(plain(color));
    return ' ';
  };
  for (const [, value] of rules.matchAll(/(?<=[{};]\s*)(?!font(?:-family)?\s*:)[\w-]+\s*:([^;{}]*)(?=[;}])/gi)) {
    judgeFunctions(value.toLowerCase(), judge)
      .replace(/#[\da-f]{3,8}(?![\w-])/g, judge)
      .replace(/(?<![\w-])[a-z]+(?![\w(-])/g, (word) => (colorNames.has(word) ? judge(word) : word));
  }
  return [...found];
}

const width = `(?:${plain(tokens['--breakpoint-md'])}|${plain(tokens['--breakpoint-xl'])})`;
const knownWidth = new RegExp(`\\(\\s*(?:(?:min-|max-)width\\s*:\\s*${width}|(?:${width}\\s*[<>]=?\\s*)?width\\s*[<>]=?\\s*${width})\\s*\\)`, 'g');

// Every condition on the screen width that names another width than the two of the design.
export function otherWidthsIn(css) {
  const conditions = [...noComments(css).matchAll(/@media([^{;]*)/gi)].map(([, condition]) => condition.trim());
  return [...new Set(conditions)].filter((condition) => /width/i.test(condition.toLowerCase().replace(knownWidth, '')));
}

// What url() and @import name.
const address = /(?:url\(\s*|@import\s+(?!url\())["']?([^"')\s;]*)/gi;
// An address with a scheme, or one that starts with two slashes, leaves our site. data: holds its bytes.
const elsewhere = /^(?!data:)([a-z][a-z\d+.-]*:|[/\\]{2})/i;

export function otherSites(css) {
  return [...noComments(css).matchAll(address)].map(([, target]) => target).filter((target) => elsewhere.test(target));
}

// Every stylesheet of the web folder, by its path with forward slashes.
function stylesheets(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && entry.name.toLowerCase().endsWith('.css'))
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort();
}

export function run(args, { log = console.log, report = console.error } = {}) {
  try {
    const [folder] = args;
    if (!folder) throw new Error('give the web folder');
    if (!existsSync(folder)) throw new Error('the web folder is missing, build the client first');
    const files = stylesheets(folder);
    // The client has one stylesheet, and the build puts it in assets.
    const app = files.filter((file) => file.startsWith('assets/'));
    if (app.length !== 1) throw new Error(`the web folder must have one app stylesheet, found ${app.length}`);

    const findings = files.flatMap((file) => {
      const css = readFileSync(join(folder, file), 'utf8');
      const sites = otherSites(css).map((target) => `names another site: ${printable(target)}`);
      const own = [
        ...otherColorsIn(css).map((color) => `has a color that is not in the design: ${printable(color)}`),
        ...otherWidthsIn(css).map((condition) => `has a screen width that is not in the design: ${printable(condition)}`),
      ];
      const problems = [...(file === app[0] ? tokenProblems(css) : []), ...own, ...sites];
      return problems.map((problem) => `${printable(file)} ${problem}`);
    });
    for (const finding of findings) report(finding);
    log(`theme tokens: ${Object.keys(tokens).length} tokens, ${findings.length} findings`);
    return findings.length > 0 ? 1 : 0;
  } catch (error) {
    // A file system error carries a full path in its message.
    report(`theme token check could not run: ${error.code ? `a file could not be read (${error.code})` : error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));
