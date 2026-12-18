import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export const RULE_NAMES = ['delete', 'link', 'read'];
const EVIDENCE = 'agent-team/evidence';
const SKIP_DIR = 'node_modules';
const SUFFIX = '.test.js';
const NEWLINE = '\n';
const MESSAGE = 'GUARD FAIL [evidence-deletes]: A *.test.js under agent-team/evidence/ may delete only a folder it made with mkdtempSync under the OS temp dir; list a delete command in the brief instead';
const NAME = /(?<![A-Za-z0-9_$])(?:rm(?:dir)?(?:Sync)?|unlink(?:Sync)?)(?![A-Za-z0-9_$])/g;
const OPEN = /^[ \t]*\(/;
const LISTED = /^[ \t]*[,}]/;
const DECLARED = /(?<![\w$.])(?:(?:const|let|var|class)\s+|function\s*\*?\s*)([A-Za-z_$][\w$]*)|(?<![\w$.])([A-Za-z_$][\w$]*)\s*=(?![=>])/g;
const TEMP_LINE = /^const ([A-Za-z_$][\w$]*) = mkdtempSync\(join\((tmpdir\(\)|os\.tmpdir\(\)|resolve\(tmpdir\(\)\)|resolve\(os\.tmpdir\(\)\)), '[A-Za-z0-9_-]+'\)\);?$/;
const JOIN_ARG = /^join\(\s*([A-Za-z_$][\w$]*)\s*((?:,\s*'[A-Za-z0-9_.-]+'\s*)*)\)$/;
const IMPORT = /import\s+([^;'"]*?)\s*from\s*(['"])([^'"\n]*)\2/g;
const SOURCES = {
  tmpdir: ['node:os', ['tmpdir']], os: ['node:os', ['default', '*']], mkdtempSync: ['node:fs', ['mkdtempSync']],
  join: ['node:path', ['join']], resolve: ['node:path', ['resolve']],
};
const GRANDFATHERED = new Map([
  ['agent-team/evidence/T-036/proposed/tests/handoff-check.test.js', '5bcb0ffe934e7d8d4897e71a35b45da77b384be1'],
  ['agent-team/evidence/T-060/proposed/tests/serve.test.js', '52eec9326b50cc47944c5522a73e012989ad2970'],
  ['agent-team/evidence/T-060/scratch/serve.test.js', '3865197ab0df0035179831b93697f527a0d2d1bc'],
]);

const declares = (line, name) => [...line.matchAll(DECLARED)].some((match) => (match[1] ?? match[2]) === name);
const blobId = (bytes) => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const clean = (text) => String(text).replace(/[\u0000-\u001f\u007f]/g, '');
const tempMatch = (line) => line.trim().match(TEMP_LINE);

function imports(text) {
  const found = [];
  for (const [, clause, , from] of text.matchAll(IMPORT)) {
    const braces = clause.match(/\{([^}]*)\}/);
    const named = braces ? braces[1].split(',') : [];
    const outside = (braces ? clause.replace(braces[0], '') : clause).split(',');
    for (const part of [...named.map((p) => ['{', p]), ...outside.map((p) => ['', p])]) {
      const words = part[1].trim().split(/\s+as\s+/);
      if (words[0] === '') continue;
      const imported = part[0] === '{' ? words[0] : words[0] === '*' ? '*' : 'default';
      found.push({ imported, local: words[words.length - 1], from });
    }
  }
  return found;
}

function sourceOk(lines, list, name) {
  const [from, names] = SOURCES[name];
  const mine = list.filter((entry) => entry.local === name);
  if (mine.length !== 1 || mine[0].from !== from || !names.includes(mine[0].imported)) return false;
  return !lines.some((line) => declares(line, name));
}

function tempNames(text, lines) {
  const candidates = new Map();
  for (const line of lines) {
    const match = tempMatch(line);
    if (match) candidates.set(match[1], match[2]);
  }
  const needed = new Set(['mkdtempSync', 'join']);
  for (const base of candidates.values()) {
    needed.add(base.includes('os.') ? 'os' : 'tmpdir');
    if (base.startsWith('resolve')) needed.add('resolve');
  }
  const list = imports(text);
  if (candidates.size === 0 || ![...needed].every((name) => sourceOk(lines, list, name))) return new Set();
  const names = new Set();
  for (const name of candidates.keys()) {
    if (lines.every((line) => !declares(line, name) || (tempMatch(line) ?? [])[1] === name)) names.add(name);
  }
  return names;
}

function firstArg(line, from) {
  let depth = 0;
  for (let i = from; i < line.length; i += 1) {
    const ch = line[i];
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) {
      if (depth === 0) return ch === ')' ? line.slice(from, i).trim() : null;
      depth -= 1;
    } else if (ch === ',' && depth === 0) return line.slice(from, i).trim();
  }
  return null;
}

function allowed(arg, names) {
  const match = arg?.match(JOIN_ARG);
  return arg !== null && (names.has(arg) || (match != null && names.has(match[1]) && !match[2].includes('..')));
}

export function checkText(text) {
  const lines = text.split(NEWLINE);
  const names = tempNames(text, lines);
  const findings = [];
  lines.forEach((line, index) => {
    for (const match of line.matchAll(NAME)) {
      const rest = line.slice(match.index + match[0].length);
      const open = rest.match(OPEN);
      const ok = open ? allowed(firstArg(rest, open[0].length), names) : LISTED.test(rest);
      if (!ok) findings.push({ line: index + 1, rule: 'delete' });
    }
  });
  return findings;
}

function attempt(job, findings, file) {
  try {
    return job();
  } catch {
    findings.push({ file, line: 0, rule: 'read' });
    return null;
  }
}

function walk(base, rel, findings) {
  const entries = attempt(() => readdirSync(join(base, rel), { withFileTypes: true }), findings, rel) ?? [];
  for (const entry of entries) {
    const path = rel + '/' + entry.name;
    const named = entry.name.toLowerCase().endsWith(SUFFIX);
    if (entry.isSymbolicLink()) {
      const folder = () => statSync(join(base, path), { throwIfNoEntry: false })?.isDirectory();
      if (named || attempt(folder, findings, path)) findings.push({ file: path, line: 0, rule: 'link' });
    } else if (entry.isDirectory()) {
      if (entry.name !== SKIP_DIR) walk(base, path, findings);
    } else if (named) {
      const bytes = attempt(() => readFileSync(join(base, path)), findings, path);
      if (bytes === null || GRANDFATHERED.get(path) === blobId(bytes)) continue;
      for (const finding of checkText(bytes.toString('utf8'))) findings.push({ file: path, ...finding });
    }
  }
}

export function checkTree(root) {
  const base = resolve(root);
  const findings = [];
  const stat = attempt(() => lstatSync(join(base, EVIDENCE), { throwIfNoEntry: false }), findings, EVIDENCE);
  if (stat?.isSymbolicLink()) findings.push({ file: EVIDENCE, line: 0, rule: 'link' });
  else if (stat?.isDirectory()) walk(base, EVIDENCE, findings);
  return findings.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
}

export function report(findings) {
  if (findings.length === 0) return { lines: [], code: 0 };
  return { lines: [MESSAGE, ...findings.map((f) => `${clean(f.file)}:${f.line}: ${clean(f.rule)}`)], code: 1 };
}

export function run(root) {
  return report(checkTree(root));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const { lines, code } = run(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
  for (const line of lines) process.stdout.write(line + NEWLINE);
  process.exit(code);
}
