import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NAME = '.semgrepignore';
const NEWLINE = '\n';
const RETURN = '\r';
const SKIP_DIRS = ['.git', 'node_modules'];
const TEST_NAMES = ['test', 'tests'];
const LEADS = ['/', '**/'];
const ENDS = ['/**', '/*', '/'];
const MESSAGE = 'GUARD FAIL [semgrepignore]: .semgrepignore must hold exactly the approved lines, with no tests/ or test/ entry, and only at the repo root';

export const APPROVED = Object.freeze([
  '.git',
  '.svn',
  '.hg',
  '_darcs',
  'CVS',
  'build/',
  'vendor/',
  'dist/',
  '*.min.js',
  '.env/',
  '.tox/',
  'node_modules/',
  '.npm/',
  '.yarn/',
  '.venv/',
  '_opam/',
  '_build/',
  '_cargo/',
  'testsuite/',
  '*_test.go',
]);

function splitLines(text) {
  const lines = text.split(NEWLINE).map((raw) => (raw.endsWith(RETURN) ? raw.slice(0, -1) : raw));
  if (text.endsWith(NEWLINE)) lines.pop();
  return lines;
}

function isTestsEntry(line) {
  let entry = line.trim().toLowerCase();
  let before;
  do {
    before = entry;
    for (const lead of LEADS) if (entry.startsWith(lead)) entry = entry.slice(lead.length);
  } while (entry !== before);
  do {
    before = entry;
    for (const end of ENDS) if (entry.endsWith(end)) entry = entry.slice(0, -end.length);
  } while (entry !== before);
  return TEST_NAMES.includes(entry);
}

export function checkLines(text) {
  const lines = splitLines(text);
  const found = [];
  for (let index = 0; index < Math.max(lines.length, APPROVED.length); index += 1) {
    if (lines[index] !== APPROVED[index]) found.push({ line: index + 1, rule: 'not approved' });
    if (index < lines.length && isTestsEntry(lines[index])) found.push({ line: index + 1, rule: 'tests entry' });
  }
  return found;
}

const relPath = (base, full) => relative(base, full).split(sep).join('/') || '.';

function walk(base, dir, found) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    found.push({ file: relPath(base, dir), line: 0, rule: 'cannot read' });
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    const atRoot = dir === base && entry.name === NAME;
    if (!atRoot && entry.name.toLowerCase() === NAME) found.push({ file: relPath(base, full), line: 0, rule: 'copy' });
    if (entry.isDirectory() && !SKIP_DIRS.includes(entry.name)) walk(base, full, found);
  }
}

export function checkTree(root) {
  const base = resolve(root);
  const found = [];
  const rootFile = join(base, NAME);
  const stat = lstatSync(rootFile, { throwIfNoEntry: false });
  if (!stat || !stat.isFile()) found.push({ file: NAME, line: 0, rule: 'missing' });
  else for (const hit of checkLines(readFileSync(rootFile, 'utf8'))) found.push({ file: NAME, ...hit });
  walk(base, base, found);
  const order = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);
  return found.sort(order);
}

export function report(found) {
  if (found.length === 0) return { lines: [], code: 0 };
  return { lines: [MESSAGE, ...found.map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`)], code: 1 };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const { lines, code } = report(checkTree(resolve(dirname(fileURLToPath(import.meta.url)), '..')));
  for (const line of lines) process.stdout.write(line + NEWLINE);
  process.exit(code);
}
