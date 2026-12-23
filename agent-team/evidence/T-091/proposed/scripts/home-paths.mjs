import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NEWLINE = '\n';
const HEAD_BYTES = 8000;
const GIT_NAME = '.git';
const SKIP_DIRS = ['node_modules', 'secrets'];
const ENV_NAME = '.env';
const ENV_PREFIX = '.env.';
const ENV_KEPT = '.env.example';
const PATTERNS = [
  ['windows', /[A-Za-z]:[\\/]+users[\\/]+[A-Za-z0-9_]/i],
  ['drive-mount', /\/[A-Za-z]\/users\/[A-Za-z0-9_]/i],
  ['home', /(?:^|[^A-Za-z0-9_.-])\/(?:Users|home)\/[A-Za-z0-9_]/],
];
const MESSAGE = 'GUARD FAIL [no-home-paths]: Replace the home-directory path with a placeholder such as <OS temp dir> or <user>; never commit an account name';
const WORKSPACE_PATTERNS = [
  ['file-url', /file:[\\/]{2,}(?:[A-Za-z]:|[A-Za-z0-9_])/i],
  ['drive-path', /(?:^|[^A-Za-z0-9_])[A-Za-z]:[\\/]+[A-Za-z0-9_]/],
];
const WORKSPACE_KINDS = WORKSPACE_PATTERNS.map(([kind]) => kind);
const WORKSPACE_DIR = 'agent-team/evidence/';
const WORKSPACE_EXT = '.txt';
const WORKSPACE_MESSAGE = 'GUARD FAIL [no-workspace-paths]: Replace the absolute path with a placeholder such as <wt> or <workspace>; never commit a machine path in agent-team/evidence/ .txt files';
export const KNOWN_WORKSPACE_FILES = [
  'agent-team/evidence/T-016/negative-control.txt',
  'agent-team/evidence/T-018/negative-1-repeats-md.txt',
  'agent-team/evidence/T-018/negative-2-src-config.txt',
  'agent-team/evidence/T-023/negative-1-src-config.txt',
  'agent-team/evidence/T-023/negative-2-scripts-sh.txt',
  'agent-team/evidence/T-023/negative-3-index-html.txt',
  'agent-team/evidence/T-026/before-gap-scratch.txt',
  'agent-team/evidence/T-026/negative-syntax-check-test.txt',
  'agent-team/evidence/T-026/scope-check.txt',
  'agent-team/evidence/T-028/negative-1-no-startup-log.txt',
  'agent-team/evidence/T-028/negative-2-info-not-put-back.txt',
  'agent-team/evidence/T-028/scope-check.txt',
  'agent-team/evidence/T-030/before-gaps.txt',
  'agent-team/evidence/T-030/final-check.txt',
  'agent-team/evidence/T-030/negative-timeout.txt',
  'agent-team/evidence/T-030/scope-check.txt',
  'agent-team/evidence/T-038/before-gaps.txt',
  'agent-team/evidence/T-053/scratch-changes.txt',
  'agent-team/evidence/T-053/screenshot-hashes.txt',
  'agent-team/evidence/T-054/screenshot-hashes.txt',
  'agent-team/evidence/T-055/before-code.txt',
  'agent-team/evidence/T-055/code-diff.txt',
  'agent-team/evidence/T-057/before.txt',
  'agent-team/evidence/T-057/guards.txt',
  'agent-team/evidence/T-057/scope.txt',
  'agent-team/evidence/T-057/scratch-changes.txt',
  'agent-team/evidence/T-057/template-diff.txt',
  'agent-team/evidence/T-058/after-rerun.txt',
  'agent-team/evidence/T-058/before-check-ignore.txt',
  'agent-team/evidence/T-058/live-remove.txt',
  'agent-team/evidence/T-058/negative-undo.txt',
  'agent-team/evidence/T-058/scope.txt',
  'agent-team/evidence/T-060/negative-controls.txt',
  'agent-team/evidence/T-060/scope-check.txt',
  'agent-team/evidence/T-063/fix1-featuremap-diff.txt',
  'agent-team/evidence/T-065/probe-parallel-prompt.txt',
  'agent-team/evidence/T-065/probe-prompt.txt',
  'agent-team/evidence/T-067/after-attr.txt',
  'agent-team/evidence/T-067/before-attr.txt',
  'agent-team/evidence/T-067/negative-undo.txt',
  'agent-team/evidence/T-067/scope.txt',
  'agent-team/evidence/T-069/precheck.txt',
  'agent-team/evidence/T-069/scope-check.txt',
  'agent-team/evidence/T-069/scratch-changes.txt',
  'agent-team/evidence/T-069/screenshot-hashes.txt',
  'agent-team/evidence/T-069/smoke-diff.txt',
  'agent-team/evidence/T-071/featuremap-diff.txt',
  'agent-team/evidence/T-072/scope-check.txt',
  'agent-team/evidence/T-072/scratch-runs.txt',
  'agent-team/evidence/T-072/self-check.txt',
  'agent-team/evidence/T-073/negative-controls.txt',
  'agent-team/evidence/T-077/negative-fix1.txt',
  'agent-team/evidence/T-077/negative-fix2.txt',
  'agent-team/evidence/T-077/negative.txt',
  'agent-team/evidence/T-078/scope-check.txt',
  'agent-team/evidence/T-078/scratch-runs.txt',
  'agent-team/evidence/T-079/after-probe.txt',
  'agent-team/evidence/T-079/before-probe.txt',
  'agent-team/evidence/T-079/precheck.txt',
  'agent-team/evidence/T-079/scope-check.txt',
  'agent-team/evidence/T-079/scratch-logs.txt',
  'agent-team/evidence/T-079/scratch-runs.txt',
  'agent-team/evidence/T-079/test-run.txt',
  'agent-team/evidence/T-080/probes.txt',
  'agent-team/evidence/T-080/scratch-runs.txt',
  'agent-team/evidence/T-081/featuremap-diff.txt',
  'agent-team/evidence/T-081/scope.txt',
  'agent-team/evidence/T-082/featuremap-diff.txt',
  'agent-team/evidence/T-083/before.txt',
  'agent-team/evidence/T-083/feature-map-line.txt',
  'agent-team/evidence/T-083/negative.txt',
  'agent-team/evidence/T-083/test-run.txt',
  'agent-team/evidence/T-085/before.txt',
  'agent-team/evidence/T-085/feature-map-line.txt',
  'agent-team/evidence/T-085/negative-controls.txt',
  'agent-team/evidence/T-085/probes.txt',
  'agent-team/evidence/T-085/scratch-changes.txt',
  'agent-team/evidence/T-085/scratch-runs.txt',
  'agent-team/evidence/T-089/self-check.txt',
  'agent-team/evidence/T-097/feature-map-line.txt',
  'agent-team/evidence/T-097/precheck.txt',
  'agent-team/evidence/T-102/precheck.txt',
  'agent-team/evidence/T-102/self-check.txt',
  'agent-team/evidence/T-103/scope-check.txt',
  'agent-team/evidence/T-103/self-check.txt',
];

function firstKind(line, patterns = PATTERNS) {
  let first = null;
  for (const [kind, pattern] of patterns) {
    const at = line.search(pattern);
    if (at !== -1 && (first === null || at < first.at)) first = { at, kind };
  }
  return first === null ? null : first.kind;
}

export function findHomePaths(text) {
  const found = [];
  text.split(NEWLINE).forEach((line, index) => {
    const kind = firstKind(line);
    if (kind !== null) found.push({ line: index + 1, kind });
  });
  return found;
}

export function findWorkspacePaths(text) {
  const found = [];
  text.split(NEWLINE).forEach((line, index) => {
    const kind = firstKind(line, WORKSPACE_PATTERNS);
    if (kind !== null) found.push({ line: index + 1, kind });
  });
  return found;
}

export function inWorkspaceScope(file) {
  const lower = file.toLowerCase();
  return lower.startsWith(WORKSPACE_DIR) && lower.endsWith(WORKSPACE_EXT);
}

const isEnvFile = (name) => name !== ENV_KEPT && (name === ENV_NAME || name.startsWith(ENV_PREFIX));

function walk(base, dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === GIT_NAME) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.includes(entry.name)) walk(base, full, out);
    } else if (entry.isFile() && !isEnvFile(entry.name)) out.push({ full, file: relative(base, full).split(sep).join('/') });
  }
  return out;
}

function hitsInFile(file, text) {
  const hits = findHomePaths(text);
  if (!inWorkspaceScope(file) || KNOWN_WORKSPACE_FILES.includes(file)) return hits;
  const taken = new Set(hits.map((hit) => hit.line));
  for (const hit of findWorkspacePaths(text)) if (!taken.has(hit.line)) hits.push(hit);
  return hits.sort((a, b) => a.line - b.line);
}

export function checkTree(root) {
  const base = resolve(root);
  const files = walk(base, base, []).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  const found = [];
  for (const { full, file } of files) {
    const data = readFileSync(full);
    if (data.subarray(0, HEAD_BYTES).includes(0)) continue;
    for (const hit of hitsInFile(file, data.toString('utf8'))) found.push({ file, line: hit.line, kind: hit.kind });
  }
  return found;
}

const isWorkspace = (hit) => WORKSPACE_KINDS.includes(hit.kind);

export function report(found) {
  if (found.length === 0) return { lines: [], code: 0 };
  const head = [];
  if (found.some((hit) => !isWorkspace(hit))) head.push(MESSAGE);
  if (found.some(isWorkspace)) head.push(WORKSPACE_MESSAGE);
  return { lines: [...head, ...found.map((hit) => `${hit.file}:${hit.line}: ${hit.kind} ${isWorkspace(hit) ? 'workspace' : 'home-directory'} path`)], code: 1 };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const { lines, code } = report(checkTree(resolve(dirname(fileURLToPath(import.meta.url)), '..')));
  for (const line of lines) process.stdout.write(line + NEWLINE);
  process.exit(code);
}
