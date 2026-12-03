import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const USAGE = 'usage: node scripts/merge-eligibility.mjs --changed <file> [--brief <file>] [--settings <file>]';
const NEWLINE = '\n';
const OPTIONS = ['--changed', '--brief', '--settings'];
const DEFAULT_SETTINGS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'settings.json');
const SELF = ['scripts/merge-eligibility.mjs', 'tests/merge-eligibility.test.js'];
const HUMAN_ONLY_FOLDERS = ['agent-team/design/', 'agent-team/evals/', 'agent-team/plans/', 'agent-team/tasks/'];
const GAME_TESTS = ['config', 'flash-rate', 'game', 'hits', 'input', 'movement', 'render', 'rules', 'score', 'spawn', 'turns'].map((name) => 'tests/' + name + '.test.js');
const HUMAN_ONLY_FILES = ['agent-team/roadmap.md', 'agent-team/decisions.md', 'agent-team/repeats.md', 'scripts/run-scenario.mjs', 'scripts/smoke.mjs', 'tests/brief-template.test.js', 'tests/review-exclude.test.js', ...GAME_TESTS];
const PART = /^[A-Za-z0-9_-](?:[A-Za-z0-9._ -]*[A-Za-z0-9_-])?$/;
const UNSAFE = /[\\\u0000-\u001f\u007f]/;
const MONEY = /(?:^|[^a-z])(?:pay|money|currenc|price|pricing|billing|purchas|wallet|coin|stripe)/;
const FILE_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];
const ENTRY = /^([A-Za-z]+)(?:\((.*)\))?$/s;
const UNTRANSLATABLE = /[[\]{}!\\:\u0000-\u001f\u007f]|\.\.|\/\//;
const GLOB_TOKEN = /\*\*\/|\*\*|\*|\?|[^*?]+/g;
const READY_STATUS = 'Status: IN REVIEW';
const ROUND = /^#{2,6} (?:(security|design) )?review round [0-9]/;
const LIST_MARKERS = /^(?:[-*+]\s+)+/;

export function parseArgs(argv) {
  const found = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i];
    const value = argv[i + 1];
    if (!OPTIONS.includes(name) || name in found) return null;
    if (typeof value !== 'string' || value === '' || value.startsWith('--')) return null;
    found[name] = value;
  }
  if (!('--changed' in found)) return null;
  return { changed: found['--changed'], brief: found['--brief'], settings: found['--settings'] };
}

const badSettings = () => new Error('bad settings');

function step(token, from, path) {
  const to = new Array(from.length).fill(false);
  let seen = false;
  for (let q = 0; q < from.length; q += 1) {
    const before = path[q - 1];
    if (token === '**/') to[q] = from[q] || (seen && before === '/');
    else if (token === '**') to[q] = from[q] || (q > 0 && to[q - 1]);
    else if (token === '*') to[q] = from[q] || (q > 0 && to[q - 1] && before !== '/');
    else if (token === '?') to[q] = q > 0 && from[q - 1] && before !== '/';
    else to[q] = q >= token.length && from[q - token.length] && path.startsWith(token, q - token.length);
    seen = seen || from[q];
  }
  return to;
}

function matchAll(tokens, path) {
  let reach = new Array(path.length + 1).fill(false);
  reach[0] = true;
  for (const token of tokens) reach = step(token, reach, path);
  return reach[path.length];
}

function translate(pattern) {
  const body = pattern.replace(/^\.?\//, '');
  const folder = body.endsWith('/');
  const core = folder ? body.slice(0, -1) : body;
  if (pattern === '' || pattern.startsWith('//') || pattern.startsWith('~') || UNTRANSLATABLE.test(pattern) || core === '' || core.startsWith('/') || core.split('/').includes('.')) throw badSettings();
  const tokens = [...(core.includes('/') ? [] : ['**/']), ...core.toLowerCase().match(GLOB_TOKEN), ...(folder ? ['/', '**'] : [])];
  return (path) => matchAll(tokens, path);
}

export function denyPatterns(settingsText) {
  const settings = JSON.parse(settingsText);
  const deny = settings && settings.permissions && settings.permissions.deny;
  if (!Array.isArray(deny)) throw badSettings();
  const patterns = [];
  for (const entry of deny) {
    const match = typeof entry === 'string' ? entry.match(ENTRY) : null;
    if (match === null) throw badSettings();
    if (!FILE_TOOLS.includes(match[1])) {
      if (FILE_TOOLS.some((tool) => tool.toLowerCase() === match[1].toLowerCase())) throw badSettings();
      continue;
    }
    patterns.push(match[2] === undefined ? () => true : translate(match[2]));
  }
  return patterns;
}

function splitLines(text) {
  return text.split('\n').map((line) => (line.endsWith('\r') ? line.slice(0, -1) : line));
}

function listPaths(text) {
  return splitLines(text).filter((line) => line !== '');
}

const isUnsafe = (line) => line.startsWith('"') || UNSAFE.test(line) || line.startsWith(' ') || line.endsWith(' ');

function onPathList(path) {
  const parts = path.split('/');
  if (!parts.every((part) => PART.test(part) && !part.endsWith('.'))) return false;
  const lower = path.toLowerCase();
  if (HUMAN_ONLY_FILES.includes(lower) || HUMAN_ONLY_FOLDERS.some((prefix) => lower.startsWith(prefix))) return false;
  const last = parts[parts.length - 1];
  if (parts[0] === 'scripts') return parts.length === 2 && (last.endsWith('.mjs') || last.endsWith('.js'));
  if (parts[0] === 'tests') return parts.length >= 2 && (last.endsWith('.js') || last.endsWith('.mjs'));
  return parts[0] === 'agent-team' && parts.length >= 2;
}

export function checkPaths(text, patterns) {
  const reasons = [];
  let listed = 0;
  splitLines(text).forEach((line, index) => {
    if (line === '') return;
    listed += 1;
    if (isUnsafe(line)) {
      reasons.push('path cannot be read safely: line ' + (index + 1));
      return;
    }
    const lower = line.toLowerCase();
    if (!onPathList(line)) reasons.push(line + ': not on the auto-merge path list (human merge)');
    if (patterns.some((matches) => matches(lower))) reasons.push(line + ': protected (deny list in .claude/settings.json)');
    if (SELF.includes(lower)) reasons.push(line + ': the eligibility check itself (human merge)');
    if (MONEY.test(lower)) reasons.push(line + ': payment or money related (human merge)');
  });
  return listed === 0 ? ['no changed files listed'] : reasons;
}

const normal = (line) => line.trim().replace(LIST_MARKERS, '');

function sectionOf(lines) {
  let current = null;
  return lines.map((line) => {
    const trimmed = line.trim();
    const lower = trimmed.toLowerCase();
    if (lower === '## review') current = 'review';
    else if (lower === '## decisions') current = 'decisions';
    else if (trimmed.startsWith('## ') && !(current === 'review' && ROUND.test(normal(line).toLowerCase()))) current = null;
    return current;
  });
}

function passes(form, label) {
  const value = form.slice(label.length).trim();
  return value === 'APPROVE' || value.startsWith('APPROVE (');
}

const approved = (round) => round.verdicts.length > 0 && round.verdicts.every(Boolean);
const last = (list) => list[list.length - 1];

export function checkBrief(text, paths) {
  const reasons = [];
  const lines = splitLines(text);
  const sections = sectionOf(lines);
  const forms = lines.map(normal);
  const lowers = forms.map((form) => form.toLowerCase());
  const statusAt = lowers.findIndex((line) => line.startsWith('status:'));
  if (statusAt === -1 || forms[statusAt] !== READY_STATUS) {
    const value = statusAt === -1 ? '' : forms[statusAt].slice('status:'.length).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    reasons.push('brief Status is ' + (value === '' ? 'missing' : value) + ', not IN REVIEW');
  }
  const rounds = { review: [], security: [], design: [] };
  let heading = null;
  let stray = false;
  let handoffFailed = false;
  lowers.forEach((lower, index) => {
    if (sections[index] !== 'review') return;
    const round = lower.match(ROUND);
    if (round) {
      heading = { kind: round[1] ?? 'review', verdicts: [] };
      rounds[heading.kind].push(heading);
      return;
    }
    if (lower.startsWith('#')) {
      heading = null;
      return;
    }
    const label = ['verdict:', 'security verdict:'].find((text) => lower.startsWith(text));
    if (label !== undefined) {
      const kind = label === 'verdict:' ? 'review' : 'security';
      if (heading === null || heading.kind !== kind) stray = true;
      else heading.verdicts.push(passes(forms[index], label));
    }
    if (lower.startsWith('handoff check') && /\bfail/.test(lower)) handoffFailed = true;
  });
  if (rounds.review.length === 0) reasons.push('no review round recorded');
  else if (!approved(last(rounds.review))) reasons.push('last review round is not APPROVE');
  if (rounds.security.length > 0 && !approved(last(rounds.security))) reasons.push('last security review is not APPROVE');
  if (rounds.security.length === 0 && paths.some((path) => path.toLowerCase().startsWith('scripts/'))) reasons.push('security review required (the diff changes scripts/) but none recorded');
  if (rounds.design.length > 0) reasons.push('a design review is recorded, so the change is player-facing (human merge)');
  if (handoffFailed) reasons.push('handoff check failed');
  if (lowers.some((lower, index) => sections[index] === 'decisions' && lower.startsWith('open question for the human'))) reasons.push('the brief has a question for the human (human merge)');
  if (stray) reasons.push('a verdict line in ## Review is not under its own review round heading');
  return reasons;
}

export function report(reasons, briefChecked) {
  if (reasons.length > 0) return { lines: ['NOT ELIGIBLE', ...reasons.map((reason) => '- ' + reason)], code: 1 };
  return { lines: [briefChecked ? 'ELIGIBLE' : 'ELIGIBLE (paths only, review records not checked)'], code: 0 };
}

function errorCode(error) {
  const code = error && error.code;
  return typeof code === 'string' && /^[A-Z0-9_]{1,40}$/.test(code) ? code : 'unknown';
}

const cannotRead = (option, why) => ({ lines: ['merge-eligibility: cannot read --' + option + ' file (' + why + ')'], code: 2 });

export function run(argv, readText, defaultSettings) {
  const args = parseArgs(argv);
  if (args === null) return { lines: [USAGE], code: 2 };
  const texts = {};
  for (const option of ['changed', 'brief', 'settings']) {
    const file = option === 'settings' ? args.settings ?? defaultSettings : args[option];
    if (file === undefined) continue;
    try {
      texts[option] = readText(file);
    } catch (error) {
      return cannotRead(option, errorCode(error));
    }
  }
  let patterns;
  try {
    patterns = denyPatterns(texts.settings);
  } catch {
    return cannotRead('settings', 'bad settings');
  }
  const reasons = checkPaths(texts.changed, patterns);
  if (texts.brief !== undefined) reasons.push(...checkBrief(texts.brief, listPaths(texts.changed)));
  return report(reasons, texts.brief !== undefined);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const result = run(process.argv.slice(2), (file) => readFileSync(file, 'utf8'), DEFAULT_SETTINGS);
  process.stdout.write(result.lines.join(NEWLINE) + NEWLINE);
  process.exit(result.code);
}
