import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const USAGE = 'usage: node scripts/merge-eligibility.mjs --changed <file> [--brief <file>] [--settings <file>]';
const NEWLINE = '\n';
const OPTIONS = ['--changed', '--brief', '--settings'];
const DEFAULT_SETTINGS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'settings.json');
const SELF = ['scripts/merge-eligibility.mjs', 'tests/merge-eligibility.test.js'];
const HUMAN_ONLY = ['agent-team/design/', 'agent-team/evals/', 'agent-team/plans/'];
const ROADMAP = 'agent-team/roadmap.md';
const PART = /^[A-Za-z0-9_-](?:[A-Za-z0-9._ -]*[A-Za-z0-9_-])?$/;
const UNSAFE = /[\\\u0000-\u001f\u007f]/;
const MONEY = /(?:^|[^a-z])(?:pay|money|currenc|price|pricing|billing|purchas|wallet|coin|stripe)/;
const EDIT = /^Edit\((.*)\)$/s;
const READY_STATUS = 'Status: IN REVIEW';
const APPROVE = 'APPROVE';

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

const escape = (text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

function toRegExp(glob) {
  const body = glob.replace(/^\.\//, '').toLowerCase().split('**').map((piece) => piece.split('*').map(escape).join('[^/]*')).join('.*');
  return new RegExp('^' + body + '$', 's');
}

export function denyPatterns(settingsText) {
  const settings = JSON.parse(settingsText);
  const deny = settings && settings.permissions && settings.permissions.deny;
  if (!Array.isArray(deny)) throw new Error('bad settings');
  return deny.filter((entry) => typeof entry === 'string' && EDIT.test(entry)).map((entry) => toRegExp(entry.match(EDIT)[1]));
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
  const last = parts[parts.length - 1];
  if (parts[0] === 'scripts') return parts.length === 2 && (last.endsWith('.mjs') || last.endsWith('.js'));
  if (parts[0] === 'tests') return parts.length >= 2 && (last.endsWith('.js') || last.endsWith('.mjs'));
  if (parts[0] !== 'agent-team' || parts.length < 2) return false;
  const lower = path.toLowerCase();
  return lower !== ROADMAP && !HUMAN_ONLY.some((prefix) => lower.startsWith(prefix));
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
    if (patterns.some((pattern) => pattern.test(lower))) reasons.push(line + ': protected (deny list in .claude/settings.json)');
    if (SELF.includes(lower)) reasons.push(line + ': the eligibility check itself (human merge)');
    if (MONEY.test(lower)) reasons.push(line + ': payment or money related (human merge)');
  });
  return listed === 0 ? ['no changed files listed'] : reasons;
}

function section(lines, name) {
  const start = lines.findIndex((line) => line.trimEnd() === '## ' + name);
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('## '));
  return next === -1 ? rest : rest.slice(0, next);
}

function lastVerdict(lines, heading, label) {
  const starts = lines.map((line, index) => (heading.test(line) ? index : -1)).filter((index) => index !== -1);
  if (starts.length === 0) return null;
  const after = lines.slice(starts[starts.length - 1] + 1);
  const end = after.findIndex((line) => line.startsWith('### '));
  const line = (end === -1 ? after : after.slice(0, end)).find((text) => text.startsWith(label));
  return line !== undefined && line.slice(label.length).trim().split(/\s+/)[0] === APPROVE;
}

const dropDash = (line) => (line.startsWith('- ') ? line.slice(2) : line);

export function checkBrief(text, paths) {
  const reasons = [];
  const lines = splitLines(text);
  const status = lines.find((line) => line.startsWith('Status:'));
  if (status === undefined || status.trimEnd() !== READY_STATUS) {
    const value = status === undefined ? '' : status.slice('Status:'.length).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    reasons.push('brief Status is ' + (value === '' ? 'missing' : value) + ', not IN REVIEW');
  }
  const review = section(lines, 'Review');
  const verdict = lastVerdict(review, /^### Review round [0-9]+/, '- Verdict:');
  if (verdict === null) reasons.push('no review round recorded');
  else if (!verdict) reasons.push('last review round is not APPROVE');
  const security = lastVerdict(review, /^### Security review round [0-9]+/, '- Security verdict:');
  if (security === false) reasons.push('last security review is not APPROVE');
  if (security === null && paths.some((path) => path.startsWith('scripts/'))) reasons.push('security review required (the diff changes scripts/) but none recorded');
  if (review.some((line) => /^### Design [Rr]eview round/.test(line))) reasons.push('a design review is recorded, so the change is player-facing (human merge)');
  if (review.some((line) => dropDash(line).startsWith('Handoff check') && line.includes('FAIL'))) reasons.push('handoff check failed');
  if (section(lines, 'Decisions').some((line) => dropDash(line).startsWith('Open question for the human'))) reasons.push('the brief has a question for the human (human merge)');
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
