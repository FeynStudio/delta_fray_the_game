import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const NEWLINE = '\n';
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);
const HTML_OPEN = '<' + '!--';
const HTML_CLOSE = '--' + '>';
const TOPS = ['scripts', 'tests', 'src', 'sim'];
const INDEX = 'index.html';
const EVIDENCE = 'agent-team/evidence';
const EVIDENCE_EXTS = ['.js', '.mjs', '.cjs', '.sh', '.html'];
const SKIP_DIR = 'node_modules';
const JS_EXTS = ['.js', '.mjs', '.cjs'];
const RULES = [
  ['lone-cr', (line) => /\r(?!\n)/.test(line), false],
  ['u2028', (line) => line.includes(LS), false],
  ['u2029', (line) => line.includes(PS), false],
  ['html-open', (line) => line.includes(HTML_OPEN), true],
  ['html-close', (line) => line.includes(HTML_CLOSE), true],
];
const ORDER = [...RULES.map(([rule]) => rule), 'link'];
const MESSAGE = 'GUARD FAIL [hidden-code]: Use LF or CRLF line ends only (no lone CR, U+2028 or U+2029) and no HTML comment markers in .js, .mjs or .cjs files';

export const FROZEN_EVIDENCE = [
  'agent-team/evidence/T-071/repro.probe.mjs:48: html-open',
  'agent-team/evidence/T-071/repro.probe.mjs:48: html-close',
];

const clean = (text) => String(text).replace(/[\x00-\x1f\x7f-\x9f]/g, '');

export function findHidden(text, name) {
  const js = JS_EXTS.includes(extname(String(name)).toLowerCase());
  const parts = text.split(NEWLINE);
  const found = [];
  parts.forEach((part, index) => {
    const line = index === parts.length - 1 ? part : part + NEWLINE;
    for (const [rule, has, jsOnly] of RULES) if ((js || !jsOnly) && has(line)) found.push({ line: index + 1, rule });
  });
  return found;
}

function scanFile(base, path, found) {
  for (const hit of findHidden(readFileSync(join(base, path), 'utf8'), path)) found.push({ file: clean(path), ...hit });
}

const wanted = (name, exts) => exts === undefined || exts.includes(extname(name).toLowerCase());

function walk(base, rel, found, exts) {
  for (const entry of readdirSync(join(base, rel), { withFileTypes: true })) {
    const path = rel + '/' + entry.name;
    if (entry.isSymbolicLink()) found.push({ file: clean(path), line: 0, rule: 'link' });
    else if (entry.isDirectory()) {
      if (entry.name !== SKIP_DIR) walk(base, path, found, exts);
    } else if (entry.isFile() && wanted(entry.name, exts)) scanFile(base, path, found);
  }
}

function checkTop(base, top, found, exts, folder = true) {
  const stat = lstatSync(join(base, top), { throwIfNoEntry: false });
  if (stat === undefined) return;
  if (stat.isSymbolicLink()) found.push({ file: top, line: 0, rule: 'link' });
  else if (stat.isDirectory()) {
    if (folder) walk(base, top, found, exts);
  } else if (stat.isFile() && wanted(top, exts)) scanFile(base, top, found);
}

const compare = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line || ORDER.indexOf(a.rule) - ORDER.indexOf(b.rule));
const entry = (hit) => `${clean(hit.file)}:${hit.line}: ${clean(hit.rule)}`;

export function checkTree(root, frozen = FROZEN_EVIDENCE) {
  const base = resolve(root);
  const found = [];
  for (const top of TOPS) checkTop(base, top, found);
  checkTop(base, INDEX, found, undefined, false);
  const evidence = [];
  checkTop(base, EVIDENCE, evidence, EVIDENCE_EXTS);
  for (const hit of evidence) if (!frozen.includes(entry(hit))) found.push(hit);
  return found.sort(compare);
}

export function report(found) {
  if (found.length === 0) return { lines: [], code: 0 };
  return { lines: [MESSAGE, ...found.map(entry)], code: 1 };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const { lines, code } = report(checkTree(resolve(dirname(fileURLToPath(import.meta.url)), '..')));
  for (const line of lines) process.stdout.write(line + NEWLINE);
  process.exit(code);
}
