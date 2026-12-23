import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIRS = ['scripts', 'tests'];
const EVIDENCE = 'agent-team/evidence';
export const FROZEN_EVIDENCE = [
  'agent-team/evidence/T-010/capture-blink.mjs:15: import',
  'agent-team/evidence/T-010/capture-blink.mjs:240: exec',
  'agent-team/evidence/T-011/capture-title.mjs:12: import',
  'agent-team/evidence/T-011/capture-title.mjs:188: exec',
  'agent-team/evidence/T-011/capture-title.mjs:189: exec',
  'agent-team/evidence/T-012/capture-r1.mjs:29: command',
  'agent-team/evidence/T-015/capture.mjs:1: import',
  'agent-team/evidence/T-015/capture.mjs:220: exec',
  'agent-team/evidence/T-015/capture.mjs:221: exec',
  'agent-team/evidence/T-033/gaps.mjs:58: options',
  'agent-team/evidence/T-033/gaps.mjs:91: options',
  'agent-team/evidence/T-033/gaps.mjs:133: options',
  'agent-team/evidence/T-034/graph.mjs:66: options',
  'agent-team/evidence/T-035/git-test-vars.mjs:72: options',
  'agent-team/evidence/T-035/graph.mjs:64: options',
  'agent-team/evidence/T-036/proof.mjs:44: command',
  'agent-team/evidence/T-038/proof.mjs:69: command',
  'agent-team/evidence/T-039/proof.mjs:47: command',
  'agent-team/evidence/T-039/proof.mjs:47: options',
  'agent-team/evidence/T-040/count-leftovers.mjs:10: system',
  'agent-team/evidence/T-041/proof.mjs:66: command',
  'agent-team/evidence/T-049/probes.test.js:97: options',
];
const EXTS = ['.js', '.mjs', '.cjs'];
const TYPES = ['', '.', '.ts', '.mts', '.cts'];
const SKIP_DIR = 'node_modules';
const MODULE = 'child' + '_process';
const SPECIFIER = 'node:' + MODULE;
const SPECIFIERS = [MODULE, SPECIFIER];
const ALLOWED = ['spawn', 'spawnSync', 'execFile', 'execFileSync'];
const BANNED = ['exec', 'execSync'];
const EXCEPTION = { file: 'scripts/smoke.mjs', name: 'spawn', command: 'exe' };
const SYSTEM = ['attrib', 'certutil', 'chcp', 'clip', 'cmd', 'cscript', 'findstr', 'forfiles', 'hostname', 'icacls', 'ipconfig', 'mshta', 'netsh', 'netstat', 'ping', 'reg', 'regsvr32', 'robocopy', 'rundll32', 'sc', 'schtasks', 'systeminfo', 'taskkill', 'tasklist', 'timeout', 'where', 'whoami', 'wscript', 'wsl', 'xcopy'];
const SHELL = 'shell';
const OPENERS = ['(', '[', '{', '${'];
const CLOSERS = [')', ']', '}'];
const PUNCTS = ['...', '?.', '=>', '++', '--'];
const REGEX_AFTER = ['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'];
const LINE_BREAKS = [10, 13, 8232, 8233];
const REGEX = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])*(\/?)[\w$]*/;
const MESSAGE = 'GUARD FAIL [child-process]: Start child processes with execFile, execFileSync, spawn or spawnSync, a fixed command (a string literal or process.execPath) and no shell option';

const isWord = (ch) => ch !== undefined && (/[A-Za-z0-9_$#\\]/.test(ch) || ch.charCodeAt(0) > 127);
const is = (token, type, value) => token !== undefined && token.type === type && token.value === value;
const isDot = (token) => is(token, 'punct', '.') || is(token, 'punct', '?.');
const isOpener = (token) => token.type === 'punct' && OPENERS.includes(token.value);
const place = (f) => `${f.file}:${f.line}: ${f.rule}`;
const byPlace = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line || (a.rule ?? '').localeCompare(b.rule ?? ''));

const cook = (raw) => raw.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([0-3][0-7]{0,2}|[4-7][0-7]?)|\r\n|[\s\S])/g, (all, rest, braced, four, two, octal) => {
  const code = octal === undefined ? parseInt(braced ?? four ?? two, 16) : parseInt(octal, 8);
  if (!Number.isNaN(code)) return code > 0x10ffff ? '' : String.fromCodePoint(code);
  return LINE_BREAKS.includes(rest.charCodeAt(0)) ? '' : rest;
});

function tokenize(text) {
  const tokens = [];
  const stack = [];
  let line = 1;
  let i = 0;
  const move = (to) => {
    for (let j = i; j < to && j < text.length; j += 1) if (text[j] === '\n') line += 1;
    i = to;
  };
  const push = (type, value) => tokens.push({ type, value, line });
  const regexNext = (last = tokens[tokens.length - 1]) => last === undefined || (last.type === 'name'
    ? REGEX_AFTER.includes(last.value) && !isDot(tokens[tokens.length - 2]) : last.type === 'punct' && ![')', ']', '}', '++', '--'].includes(last.value));
  const template = (token) => {
    let j = i;
    while (j < text.length && text[j] !== '`' && !(text[j] === '$' && text[j + 1] === '{')) j += text[j] === '\\' ? 2 : 1;
    const chunk = cook(text.slice(i, j));
    if (text[j] === '$') {
      token.value = null;
      move(j);
      push('punct', '${');
      stack.push('template');
      move(j + 2);
    } else {
      if (token.value !== null) token.value += chunk;
      move(j + 1);
    }
  };
  if (text.startsWith('#!')) move(text.includes('\n') ? text.indexOf('\n') : text.length);
  while (i < text.length) {
    const ch = text[i];
    const two = text.slice(i, i + 2);
    if (/\s/.test(ch)) move(i + 1);
    else if (two === '/' + '/') move(text.includes('\n', i) ? text.indexOf('\n', i) : text.length);
    else if (two === '/' + '*') move(text.includes('*' + '/', i + 2) ? text.indexOf('*' + '/', i + 2) + 2 : text.length);
    else if (ch === '/' && regexNext()) {
      const j = i + text.slice(i).match(REGEX)[0].length;
      push('regex', text.slice(i, j));
      move(j);
    } else if (ch === '\'' || ch === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== ch && text[j] !== '\n') j += text[j] === '\\' ? (text.startsWith('\r\n', j + 1) ? 3 : 2) : 1;
      push('str', cook(text.slice(i + 1, j)));
      move(j + 1);
    } else if (ch === '`') {
      push('tpl', '');
      move(i + 1);
      template(tokens[tokens.length - 1]);
    } else if (isWord(ch)) {
      let j = i;
      while (isWord(text[j])) j += 1;
      push('name', cook(text.slice(i, j)));
      move(j);
    } else if (ch === '}' && stack[stack.length - 1] === 'template') {
      stack.pop();
      push('punct', '}');
      move(i + 1);
      template({ value: null });
    } else {
      const value = PUNCTS.find((p) => p === text.slice(i, i + 3) || (p === two && !(p === '?.' && /[0-9]/.test(text[i + 2] ?? '')))) ?? ch;
      if (value === '{') stack.push('brace');
      else if (value === '}') stack.pop();
      else if (value === '/' && ((m) => m[1] === '/' && /`|\/\*/.test(m[0]))(text.slice(i).match(REGEX))) push('unclear', '/');
      push('punct', value);
      move(i + value.length);
    }
  }
  return tokens;
}

function closing(tokens, open) {
  let depth = 0;
  for (let j = open; j < tokens.length; j += 1) {
    if (tokens[j].type === 'punct') depth += isOpener(tokens[j]) ? 1 : CLOSERS.includes(tokens[j].value) ? -1 : 0;
    if (depth === 0) return j;
  }
  return tokens.length;
}

function splitArgs(tokens, open) {
  const end = closing(tokens, open);
  const list = [];
  let start = open + 1;
  for (let j = open + 1; j < end; j += 1) {
    if (isOpener(tokens[j])) j = closing(tokens, j);
    else if (is(tokens[j], 'punct', ',')) {
      list.push(tokens.slice(start, j));
      start = j + 1;
    }
  }
  if (start < end) list.push(tokens.slice(start, end));
  return { list, end };
}

function staticImport(tokens, at) {
  if (tokens[at].type !== 'str' || tokens[at].value !== SPECIFIER) return null;
  if (!is(tokens[at - 1], 'name', 'from') || !is(tokens[at - 2], 'punct', '}')) return null;
  let open = at - 3;
  while (open >= 0 && !is(tokens[open], 'punct', '{')) open -= 1;
  if (!is(tokens[open - 1], 'name', 'import') || isDot(tokens[open - 2])) return null;
  const names = [];
  for (let j = open + 1; j < at - 2; j += 2) {
    if (tokens[j].type !== 'name' || !ALLOWED.includes(tokens[j].value)) return null;
    if (j + 1 < at - 2 && !is(tokens[j + 1], 'punct', ',')) return null;
    names.push(j);
  }
  return names;
}

const isObject = (arg) => is(arg[0], 'punct', '{') && closing(arg, 0) === arg.length - 1;
const isFunction = (arg, body = is(arg[0], 'name', 'async') ? arg.slice(1) : arg) => {
  const params = body.findIndex((t) => is(t, 'punct', '('));
  if (is(body[0], 'name', 'function')) return params > 0 && is(body[closing(body, params) + 1], 'punct', '{') && closing(body, closing(body, params) + 1) === body.length - 1;
  return (body[0]?.type === 'name' && is(body[1], 'punct', '=>')) || (params === 0 && is(body[closing(body, 0) + 1], 'punct', '=>'));
};

function checkText(file, text) {
  const tokens = tokenize(text);
  const calls = [];
  const found = new Map();
  const add = (line, rule) => found.set(`${line} ${rule}`, { file, line, rule });
  const names = new Set();
  const inImport = new Set();
  tokens.forEach((token, at) => {
    if (token.type === 'unclear') add(token.line, 'parse');
    if ((token.type !== 'str' && token.type !== 'tpl') || !SPECIFIERS.includes(token.value)) return;
    const named = staticImport(tokens, at);
    if (named === null) add(token.line, 'import');
    else for (const j of named) {
      names.add(tokens[j].value);
      inImport.add(j);
    }
  });
  let excepted = false;
  tokens.forEach((token, at) => {
    if (token.type !== 'name' || isDot(tokens[at - 1])) return;
    const called = is(tokens[at + 1], 'punct', '(');
    if (called && BANNED.includes(token.value)) add(token.line, 'exec');
    const key = is(tokens[at + 1], 'punct', ':') && (is(tokens[at - 1], 'punct', '{') || is(tokens[at - 1], 'punct', ','));
    if (!names.has(token.value) || inImport.has(at) || key) return;
    if (!called) return add(token.line, 'use');
    calls.push({ file, line: token.line, name: token.value });
    const { list, end } = splitArgs(tokens, at + 1);
    const first = list[0] ?? [];
    const literal = first.length === 1 && first[0].type === 'str';
    const execPath = first.length === 3 && is(first[0], 'name', 'process') && is(first[1], 'punct', '.') && is(first[2], 'name', 'execPath');
    const exception = !excepted && file === EXCEPTION.file && token.value === EXCEPTION.name && first.length === 1 && is(first[0], 'name', EXCEPTION.command);
    if (exception) excepted = true;
    else if (!literal && !execPath) add(token.line, 'command');
    if (literal) {
      const value = first[0].value;
      const tool = value.split(/[/\\:]/).pop().toLowerCase().replace(/\.(exe|com)$/, '');
      if (SYSTEM.includes(tool) && value.toLowerCase() !== 'c:\\windows\\system32\\' + tool + '.exe') add(token.line, 'system');
    }
    const inside = tokens.slice(at + 2, end);
    const keyed = (value) => inside.some((t) => (t.type === 'name' || t.type === 'str' || t.type === 'tpl') && t.value === value);
    if (keyed(SHELL)) add(token.line, 'shell');
    if (keyed('__proto__')) add(token.line, 'options');
    const open = [];
    inside.forEach((t, k) => {
      const computed = is(t, 'punct', '[') && (is(inside[k - 1], 'punct', '{') || is(inside[k - 1], 'punct', ',') || is(inside[k - 1], 'punct', '*') || (['get', 'set', 'async'].some((n) => is(inside[k - 1], 'name', n)) && !isDot(inside[k - 2])));
      if ((is(t, 'punct', '...') || computed) && open[open.length - 1] === '{') add(token.line, 'options');
      if (isOpener(t)) open.push(t.value);
      else if (t.type === 'punct' && CLOSERS.includes(t.value)) open.pop();
    });
    if (list.length > 2 && !isObject(list[2]) && !isFunction(list[2])) add(token.line, 'options');
  });
  return { calls, findings: [...found.values()] };
}

function walk(base, rel, files, links, typed) {
  for (const entry of readdirSync(join(base, rel), { withFileTypes: true })) {
    const path = rel + '/' + entry.name;
    if (entry.isSymbolicLink()) links.push(path);
    else if (entry.isDirectory()) {
      if (entry.name !== SKIP_DIR) walk(base, path, files, links, typed);
    } else if (entry.isFile()) {
      const ext = extname(entry.name).toLowerCase();
      if (TYPES.includes(ext)) typed.push(path);
      else if (EXTS.includes(ext)) files.push(path);
    }
  }
}

export function checkTree(root, frozen = FROZEN_EVIDENCE) {
  const base = resolve(root);
  const files = [];
  const links = [];
  const typed = [];
  for (const dir of [...DIRS, EVIDENCE]) {
    const stat = lstatSync(join(base, dir), { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) links.push(dir);
    else if (stat?.isDirectory()) walk(base, dir, files, links, dir === EVIDENCE ? [] : typed);
  }
  const calls = [];
  const findings = [...links.map((file) => ({ file, line: 0, rule: 'link' })), ...typed.map((file) => ({ file, line: 0, rule: 'type' }))];
  for (const file of files) {
    const result = checkText(file, readFileSync(join(base, file), 'utf8'));
    calls.push(...result.calls);
    findings.push(...result.findings);
  }
  const kept = findings.filter((f) => !f.file.startsWith(EVIDENCE + '/') || !frozen.includes(place(f)));
  return { calls: calls.sort(byPlace), findings: kept.sort(byPlace) };
}

export function report(findings) {
  if (findings.length === 0) return { lines: [], code: 0 };
  return { lines: [MESSAGE, ...findings.map(place)], code: 1 };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const { lines, code } = report(checkTree(resolve(dirname(fileURLToPath(import.meta.url)), '..')).findings);
  for (const line of lines) console.log('%s', line);
  process.exit(code);
}
