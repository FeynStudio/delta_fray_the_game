import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const USAGE = 'usage: node scripts/merge-eligibility.mjs --changed <file> [--brief <file> [--record <file> --head <commit>]] [--settings <file>]';
const NEWLINE = '\n';
const OPTIONS = ['--changed', '--brief', '--settings', '--record', '--head'];
const DEFAULT_SETTINGS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'settings.json');
const SELF = ['scripts/merge-eligibility.mjs', 'tests/merge-eligibility.test.js'];
const HUMAN_ONLY_FOLDERS = ['agent-team/design/', 'agent-team/evals/', 'agent-team/plans/', 'agent-team/reviews/', 'agent-team/tasks/'];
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
const LIST_MARKERS = /^(?:(?:[-+]|[0-9]+[.)])\s+)+/;
const OUTSIDE = 'a review round heading or verdict line is outside ## Review';
const NOT_REVIEW = 'a heading reads Review but is not exactly ## Review';
const HIDDEN = 'the brief has HTML, an entity, a code fence, a heading underline or a lone CR the check cannot read safely';
const UNREAD = 'a line in ## Review is not in the fixed review-record form';
const ORDER = 'review round numbers do not increase in file order';
const ROUND = /^### (Review|Security review|Design review) round ([1-9][0-9]?)(?: \([0-9]{4}-[0-9]{2}-[0-9]{2}\))?$/;
const VERDICT = /^- (Verdict|Security verdict|Design verdict): (APPROVE|CHANGES NEEDED|REJECT)$/;
const FIELD = /^- (?:Checked|Issues|REPEATS changes|Promote to guard|Risk for the human|Notes):(?: (.*))?$/;
const HANDOFF = /^Handoff check(?: \(([^()]*)\))?: (PASS|FAIL)(?:, (.*))?$/;
const CONTINUED = /^ {2,}([^ ].*)$/;
const KIND = { Review: 'review', 'Security review': 'security', 'Design review': 'design', Verdict: 'review', 'Security verdict': 'security', 'Design verdict': 'design' };
const RECORD_WORDS = /^(?:security|design)?reviewround/;
const ENTITY = /&#|&[A-Za-z][A-Za-z0-9]*;/;
const FENCE = /```|~~~/;
const TAG = /<[A-Za-z/!?]/;
const UNDERLINE = /^ *(?:=+|-+)[ \t]*$/;
const QUESTION = 'the brief has a question for the human (human merge)';
const NO_RECORD = 'no review record given (--record); review rounds are not read from the brief';
const KINDS = ['review', 'security', 'design'];
const VERDICTS = ['APPROVE', 'CHANGES NEEDED', 'REJECT'];
const RECORD_KEYS = ['schema', 'task', 'requiredKinds', 'rounds', 'openQuestions'];
const ROUND_KEYS = ['kind', 'round', 'verdict', 'reviewedCommit', 'codeCommit', 'handoffCheck', 'date'];
const COMMIT = /^[0-9a-f]{40}$/;
const DATE = /^20[0-9]{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/;
const TASK_ID = /^T-[0-9]{3,}$/;

export function parseArgs(argv) {
  const found = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i];
    const value = argv[i + 1];
    if (!OPTIONS.includes(name) || name in found) return null;
    if (typeof value !== 'string' || value === '' || value.startsWith('--')) return null;
    found[name] = value;
  }
  if (!('--changed' in found) || '--record' in found !== '--head' in found) return null;
  if ('--record' in found && !('--brief' in found)) return null;
  if ('--head' in found && !COMMIT.test(found['--head'])) return null;
  return { changed: found['--changed'], brief: found['--brief'], settings: found['--settings'], record: found['--record'], head: found['--head'] };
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
  if (pattern === '' || /^\s|\s$/.test(pattern) || pattern.startsWith('//') || pattern.startsWith('~') || UNTRANSLATABLE.test(pattern) || core === '' || core.startsWith('/') || core.split('/').includes('.')) throw badSettings();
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

const normal = (line) => line.trim().replace(/[*_]/g, '').trim().replace(LIST_MARKERS, '').trim();
const letters = (text) => text.toLowerCase().replace(/[^a-z]/g, '');
const blank = (line) => /^[ \t]*$/.test(line);
const trailing = (line) => line.replace(/ +$/, '');
const approved = (round) => round.verdicts.length > 0 && round.verdicts.every(Boolean);
const last = (list) => list[list.length - 1];

function outsideCode(line) {
  let open = null;
  let out = '';
  for (const part of line.split(/(`+)/)) {
    if (open === null && part.startsWith('`')) open = part;
    else if (open === null) out += part;
    else if (part === open) open = null;
  }
  return open === null ? out : null;
}

function unsafe(line, index, lines) {
  const code = outsideCode(line);
  const underline = UNDERLINE.test(line) && index > 0 && !blank(lines[index - 1]);
  return ENTITY.test(line) || FENCE.test(line) || code === null || TAG.test(code) || line.includes('\\`') || underline;
}

function isText(text) {
  const words = letters(text);
  return /^[\x20-\x7e]*$/.test(text) && !text.startsWith('#') && !words.includes('verdict') && !RECORD_WORDS.test(words) && !/APPROVE|REJECT|CHANGES +NEEDED/.test(text);
}

function headingLevel(line) {
  const run = line.replace(/^[\s>*+\-.)0-9]*/, '').match(/^#+/);
  return run === null ? 0 : run[0].length;
}

function readBefore(lines) {
  const found = { outside: false, notReview: false, question: false, foreign: false };
  let decisions = false;
  let run = '';
  for (const line of lines) {
    const level = headingLevel(line);
    const words = letters(line);
    if (level > 0 && words.startsWith('decision')) decisions = true;
    else if (/^#{1,2}(?:[ \t]|$)/.test(line)) decisions = false;
    if (words.includes('verdict') || RECORD_WORDS.test(words) || (level > 0 && words.includes('round'))) found.outside = true;
    if (level > 0 && /^reviews?$/.test(words)) found.notReview = true;
    if ((level > 0 || decisions) && /\p{L}/u.test(line.replace(/[A-Za-z]/g, ''))) found.foreign = true;
    run = blank(line) || /^[\s>]*(?:[-*+]|[0-9]+[.)]|#)/.test(line) ? words : run + words;
    if (decisions && (words.startsWith('openquestion') || run.startsWith('openquestion'))) found.question = true;
  }
  return found;
}

function readZone(lines) {
  const rounds = { review: [], security: [], design: [] };
  const found = { rounds, stray: false, failed: false, unread: false, order: false };
  let open = null;
  let follows = false;
  for (const raw of lines.slice(1)) {
    const line = trailing(raw);
    const heading = line.match(ROUND);
    const verdict = line.match(VERDICT);
    const field = line.match(FIELD) ?? line.match(CONTINUED);
    const handoff = line.match(HANDOFF);
    if ((follows && line.startsWith(' ')) || (verdict !== null && raw !== line)) found.unread = true;
    if (line !== '') follows = heading !== null || verdict !== null;
    if (heading !== null) {
      const list = rounds[KIND[heading[1]]];
      const number = Number(heading[2]);
      if (list.length > 0 && last(list).number >= number) found.order = true;
      open = { kind: KIND[heading[1]], number, verdicts: [] };
      list.push(open);
    } else if (verdict !== null) {
      if (open === null || open.kind !== KIND[verdict[1]]) found.stray = true;
      else open.verdicts.push(verdict[2] === 'APPROVE');
    } else if (handoff !== null && isText(handoff[1] ?? '') && isText(handoff[3] ?? '')) {
      if (handoff[2] === 'FAIL') found.failed = true;
    } else if (!(field !== null && isText(field[1] ?? '')) && line !== '' && line !== '(reviewer fills in)') found.unread = true;
  }
  return found;
}

export function checkBrief(text, paths) {
  const reasons = [];
  const lines = text.split(/\r\n|\r|\n/);
  const forms = lines.map(normal);
  const lowers = forms.map((form) => form.toLowerCase());
  const statusAt = lowers.findIndex((line) => line.startsWith('status:'));
  if (statusAt !== -1 && !forms[statusAt].startsWith('Status:')) reasons.push('brief Status label is not exactly "Status:"');
  else if (statusAt === -1 || forms[statusAt] !== READY_STATUS) {
    const value = statusAt === -1 ? '' : forms[statusAt].slice('status:'.length).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    reasons.push('brief Status is ' + (value === '' ? 'missing' : value) + ', not IN REVIEW');
  }
  const start = lines.findIndex((line) => trailing(line) === '## Review');
  const zone = readZone(start === -1 ? [] : lines.slice(start));
  const before = readBefore(start === -1 ? lines : lines.slice(0, start));
  const { rounds } = zone;
  const hidden = /\r(?!\n)/.test(text) || lines.some(unsafe) || before.foreign || start === 0 || (start > 0 && !blank(lines[start - 1]));
  if (rounds.review.length === 0) reasons.push('no review round recorded');
  else if (!approved(last(rounds.review))) reasons.push('last review round is not APPROVE');
  if (rounds.security.length > 0 && !approved(last(rounds.security))) reasons.push('last security review is not APPROVE');
  if (rounds.security.length === 0 && paths.some((path) => path.toLowerCase().startsWith('scripts/'))) reasons.push('security review required (the diff changes scripts/) but none recorded');
  if (rounds.design.length > 0) reasons.push('a design review is recorded, so the change is player-facing (human merge)');
  if (zone.failed) reasons.push('handoff check failed');
  if (before.question) reasons.push(QUESTION);
  if (zone.stray) reasons.push('a verdict line in ## Review is not under its own review round heading');
  if (before.outside) reasons.push(OUTSIDE);
  if (before.notReview) reasons.push(NOT_REVIEW);
  if (hidden) reasons.push(HIDDEN);
  if (zone.unread) reasons.push(UNREAD);
  if (zone.order) reasons.push(ORDER);
  return reasons;
}

export function checkBriefQuestions(text) {
  const lines = text.split(/\r\n|\r|\n/);
  const start = lines.findIndex((line) => trailing(line) === '## Review');
  const kept = start === -1 ? lines : lines.slice(0, start);
  const before = readBefore(kept);
  const reasons = before.question ? [QUESTION] : [];
  if (/\r(?!\n)/.test(text) || kept.some(unsafe) || before.foreign) reasons.push(HIDDEN);
  return reasons;
}

const is = (pattern, value) => typeof value === 'string' && pattern.test(value);
const hasKeys = (value, keys) => value !== null && typeof value === 'object' && !Array.isArray(value) && JSON.stringify(Object.keys(value)) === JSON.stringify(keys);

function validRound(round) {
  if (!hasKeys(round, ROUND_KEYS) || !KINDS.includes(round.kind) || !VERDICTS.includes(round.verdict)) return false;
  if (!Number.isInteger(round.round) || round.round < 1 || round.round > 99) return false;
  return is(COMMIT, round.reviewedCommit) && is(COMMIT, round.codeCommit) && ['PASS', 'FAIL'].includes(round.handoffCheck) && is(DATE, round.date);
}

function readRecord(text, name) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!hasKeys(data, RECORD_KEYS) || data.schema !== 1 || !is(TASK_ID, data.task) || name !== data.task + '.json') return null;
  const kinds = data.requiredKinds;
  if (!Array.isArray(kinds) || kinds[0] !== 'review' || kinds.join() !== KINDS.filter((kind) => kinds.includes(kind)).join()) return null;
  if (!Array.isArray(data.rounds) || !data.rounds.every(validRound)) return null;
  if (!Array.isArray(data.openQuestions) || !data.openQuestions.every((question) => is(/^[\x20-\x7e]+$/, question))) return null;
  return text === JSON.stringify(data, null, 2) + '\n' ? data : null;
}

export function checkRecord({ record, name, brief, head, paths }) {
  const lines = splitLines(brief);
  const reasons = lines[1] === READY_STATUS ? [] : ['brief line 2 is not exactly "Status: IN REVIEW"'];
  const data = readRecord(record, name);
  if (data === null) return [...reasons, 'review record is not in the fixed form', ...checkBriefQuestions(brief)];
  if (!lines[0].startsWith('# ' + data.task + ' ')) reasons.push("brief line 1 does not name the review record's task");
  const byKind = Object.fromEntries(KINDS.map((kind) => [kind, data.rounds.filter((round) => round.kind === kind)]));
  if (KINDS.some((kind) => byKind[kind].some((round, index) => round.round !== index + 1))) reasons.push('review record rounds of one kind are not numbered 1, 2, 3 in order');
  const scripts = paths.some((path) => path.toLowerCase().startsWith('scripts/'));
  for (const kind of KINDS) {
    const required = kind === 'review' || data.requiredKinds.includes(kind) || (kind === 'security' && scripts);
    if (required && byKind[kind].length === 0) reasons.push('review record has no ' + kind + ' round, and one is required');
  }
  const lasts = KINDS.filter((kind) => byKind[kind].length > 0).map((kind) => [kind, last(byKind[kind])]);
  for (const [kind, round] of lasts) if (round.verdict !== 'APPROVE') reasons.push('last ' + kind + ' round in the review record is not APPROVE');
  if (byKind.design.length > 0) reasons.push('a design review is recorded, so the change is player-facing (human merge)');
  for (const [kind, round] of lasts) if (round.handoffCheck === 'FAIL') reasons.push('last ' + kind + ' round in the review record has a failed handoff check');
  for (const [kind, round] of lasts) if (round.reviewedCommit !== head) reasons.push('last ' + kind + " round in the review record did not review the branch's head commit");
  if (data.openQuestions.length > 0) reasons.push('the review record lists a question for the human (human merge)');
  return [...reasons, ...checkBriefQuestions(brief)];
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
  for (const option of ['changed', 'brief', 'record', 'settings']) {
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
  const paths = listPaths(texts.changed);
  if (texts.record !== undefined) reasons.push(...checkRecord({ record: texts.record, name: args.record.split(/[\\/]/).pop(), brief: texts.brief, head: args.head, paths }));
  else if (texts.brief !== undefined) reasons.push(...checkBrief(texts.brief, paths), NO_RECORD);
  return report(reasons, texts.brief !== undefined);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const result = run(process.argv.slice(2), (file) => readFileSync(file, 'utf8'), DEFAULT_SETTINGS);
  process.stdout.write(result.lines.join(NEWLINE) + NEWLINE);
  process.exit(result.code);
}
