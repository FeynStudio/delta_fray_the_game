import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { FROZEN_EVIDENCE, checkTree, report } from '../scripts/child-process.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = 'scripts/child-process.mjs';
const MESSAGE = 'GUARD FAIL [child-process]: Start child processes with execFile, execFileSync, spawn or spawnSync, a fixed command (a string literal or process.execPath) and no shell option';
const CP = 'child' + '_process';
const EX = 'ex' + 'ec';
const SH = 'sh' + 'ell';
const imp = (names, spec = 'node:' + CP) => 'import { ' + names + " } from '" + spec + "';\n";
const one = (body, names = 'execFile', file = 'tests/a.js') => ({ [file]: imp(names) + body });
const BAD = one("execFile('git', [], { " + SH + ': true });\n');

function withTree(files, run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'child-process-'));
  try {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const lines = (root, frozen) => checkTree(root, frozen).findings.map((f) => `${f.file}:${f.line}: ${f.rule}`);
const found = (files) => withTree(files, lines);

const CLEAN = [
  ["a 'git' command", one("execFile('git', ['status']);\n")],
  ['a "git" command', one('execFile("git", []);\n')],
  ['process.execPath as the command', one("execFileSync(process.execPath, ['--check', f]);\n", 'execFileSync')],
  ['an options literal without the option', one("spawnSync('git', ['x'], { stdio: 'ignore', windowsHide: true });\n", 'spawnSync')],
  ['a call spread over several lines', one("execFile(\n  'git',\n  ['a'],\n  { cwd: '.' },\n);\n")],
  ['an arguments array with spreads', one("execFileSync('git', [...SAFE, ...args], { encoding: 'utf8' });\n", 'execFileSync')],
  ['a callback as fourth argument', one("execFile('git', args, { cwd: '.' }, (error, out) => done(out));\n")],
  ['/re/.' + EX + '(x) and obj.' + EX + '(x)', { 'tests/a.js': 'const m = /a(b)/.' + EX + '(x);\nconst n = obj.' + EX + '(x);\n' }],
  ['the smoke exception once in scripts/smoke.mjs', one("const proc = spawn(exe, [\n  '--headless',\n], { stdio: ['ignore', 'ignore', 'pipe'] });\nconst o = { spawn: 1 };\n", 'spawn', 'scripts/smoke.mjs')],
  ['the full System32 path of tasklist', one("execFileSync('C:\\\\Windows\\\\System32\\\\tasklist.exe', []);\n", 'execFileSync')],
  ['the full System32 path in upper case', one("execFileSync('C:\\\\WINDOWS\\\\SYSTEM32\\\\TASKLIST.EXE', []);\n", 'execFileSync')],
  ['options keys named get, set and async', one("execFile('git', [], { get: 1, set: 2, async: 3 });\n")],
];

const FLAGGED = [
  [SH + ': true', BAD, ['tests/a.js:2: ' + SH]],
  [SH + ': false', one("execFile('git', [], { " + SH + ': false });\n'), ['tests/a.js:2: ' + SH]],
  ["'" + SH + "': true", one("execFile('git', [], { '" + SH + "': true });\n"), ['tests/a.js:2: ' + SH]],
  ['{ ' + SH + ' }', one("execFile('git', [], { " + SH + ' });\n'), ['tests/a.js:2: ' + SH]],
  ['{ ...opts }', one("execFile('git', [], { ...opts });\n"), ['tests/a.js:2: options']],
  ['options passed as a variable', one("execFile('git', [], opts);\n"), ['tests/a.js:2: options']],
  ['a variable as the command', one('execFile(cmd, []);\n'), ['tests/a.js:2: command']],
  ['a member as the command', one('execFile(cfg.git, []);\n'), ['tests/a.js:2: command']],
  ['a call as the command', one("execFile(which('git'), []);\n"), ['tests/a.js:2: command']],
  ['a template literal as the command', one('execFile(`git`, []);\n'), ['tests/a.js:2: command']],
  ['bare ' + EX + '( without an import', { 'tests/a.js': 'const r = ' + EX + " ('ls');\n" }, ['tests/a.js:1: ' + EX]],
  ['bare ' + EX + 'Sync( with an import', one(EX + "Sync('ls');\n"), ['tests/a.js:2: ' + EX]],
  ['bare ' + EX + '( with an import', one(EX + "('ls');\n"), ['tests/a.js:2: ' + EX]],
  ['bare ' + EX + 'Sync( without an import', { 'tests/a.js': EX + "Sync('ls');\n" }, ['tests/a.js:1: ' + EX]],
  ['a computed options key', one("execFile('git', [], { ['sh' + 'ell']: true });\n"), ['tests/a.js:2: options']],
  ['a getter with a computed options key', one("execFile('git', [], { get ['sh' + 'ell']() { return true; } });\n"), ['tests/a.js:2: options']],
  ['a setter with a computed options key', one("execFile('git', [], { set ['sh' + 'ell'](v) {} });\n"), ['tests/a.js:2: options']],
  ['an async method with a computed options key', one("execFile('git', [], { async ['sh' + 'ell']() {} });\n"), ['tests/a.js:2: options']],
  ['a generator method with a computed options key', one("execFile('git', [], { *['sh' + 'ell']() {} });\n"), ['tests/a.js:2: options']],
  ['an async generator method with a computed options key', one("execFile('git', [], { async *['sh' + 'ell']() {} });\n"), ['tests/a.js:2: options']],
  ['a __proto__ options key', one("spawn('git', [], { __proto__: opts });\n", 'spawn'), ['tests/a.js:2: options']],
  ['a third argument that only starts like a function', one("execFile('git', [], function () {} && opts);\n"), ['tests/a.js:2: options']],
  ['a variable named async as third argument', one("execFile('git', [], async);\n"), ['tests/a.js:2: options']],
  ['an octal escape in the specifier', { 'tests/a.cjs': "const cp = require('child\\137process');\n" }, ['tests/a.cjs:1: import']],
  ['a regular expression after ) holding a backtick', one('if (x) /`/.test(y);\nexecFile(cmd, []);\n'), ['tests/a.js:2: parse']],
  ['an octal escape in the options key', one("execFile('git', [], { '\\163hell': true });\n"), ['tests/a.js:2: ' + SH]],
  ['importing ' + EX, { 'tests/a.js': imp(EX) + EX + "('ls');\n" }, ['tests/a.js:1: import', 'tests/a.js:2: ' + EX]],
  ['importing ' + EX + 'Sync', { 'tests/a.js': imp(EX + 'Sync') }, ['tests/a.js:1: import']],
  ['importing fork', { 'tests/a.js': imp('fork') + "fork('x.js');\n" }, ['tests/a.js:1: import']],
  ['a namespace import', { 'tests/a.js': "import * as cp from 'node:" + CP + "';\n" }, ['tests/a.js:1: import']],
  ['a default import', { 'tests/a.js': "import cp from 'node:" + CP + "';\n" }, ['tests/a.js:1: import']],
  ['an as rename', { 'tests/a.js': imp('execFile as run') }, ['tests/a.js:1: import']],
  ["the specifier '" + CP + "'", { 'tests/a.js': imp('execFile', CP) }, ['tests/a.js:1: import']],
  ["require('node:" + CP + "')", { 'tests/a.cjs': "const cp = require('node:" + CP + "');\n" }, ['tests/a.cjs:1: import']],
  ["import('node:" + CP + "')", { 'tests/a.mjs': "const cp = await import('node:" + CP + "');\n" }, ['tests/a.mjs:1: import']],
  ['promisify(execFile)', one('const run = promisify(execFile);\n'), ['tests/a.js:2: use']],
  ['const run = spawn', one('const run = spawn;\n', 'spawn'), ['tests/a.js:2: use']],
  ['a second spawn(exe, in scripts/smoke.mjs', one('spawn(exe, []);\nspawn(exe, []);\n', 'spawn', 'scripts/smoke.mjs'), ['scripts/smoke.mjs:3: command']],
  ['spawn(exe, in another file', one('spawn(exe, []);\n', 'spawn', 'scripts/other.mjs'), ['scripts/other.mjs:2: command']],
  ['spawn(exe, [], { ' + SH + ': true }) in scripts/smoke.mjs', one('spawn(exe, [], { ' + SH + ': true });\n', 'spawn', 'scripts/smoke.mjs'), ['scripts/smoke.mjs:2: ' + SH]],
  ['a bare tasklist', one("execFile('tasklist', []);\n"), ['tests/a.js:2: system']],
  ['a bare TaskKill.EXE', one("execFile('TaskKill.EXE', []);\n"), ['tests/a.js:2: system']],
  ['a forward-slash System32 path', one("execFile('C:/Windows/System32/tasklist.exe', []);\n"), ['tests/a.js:2: system']],
  ['a SysWOW64 path', one("execFile('C:\\\\Windows\\\\SysWOW64\\\\tasklist.exe', []);\n"), ['tests/a.js:2: system']],
  ['a relative .\\where.exe', one("execFile('.\\\\where.exe', []);\n"), ['tests/a.js:2: system']],
  ['an escaped task\\x6cist', one("execFile('task\\x6cist', []);\n"), ['tests/a.js:2: system']],
  ['a %SystemRoot% path', one("execFile('%SystemRoot%\\\\System32\\\\tasklist.exe', []);\n"), ['tests/a.js:2: system']],
];

for (const [name, files] of CLEAN) {
  test(`checkTree passes ${name}`, () => assert.deepEqual(found(files), []));
}

for (const [name, files, want] of FLAGGED) {
  test(`checkTree flags ${name}`, () => assert.deepEqual(found(files), want));
}

test('checkTree flags every name in the system tool list given by bare name', () => {
  const tools = ['attrib', 'certutil', 'chcp', 'clip', 'cmd', 'cscript', 'findstr', 'forfiles', 'hostname', 'icacls', 'ipconfig', 'mshta', 'netsh', 'netstat', 'ping', 'reg', 'regsvr32', 'robocopy', 'rundll32', 'sc', 'schtasks', 'systeminfo', 'taskkill', 'tasklist', 'timeout', 'where', 'whoami', 'wscript', 'wsl', 'xcopy'];
  const files = Object.fromEntries(tools.map((tool) => [`tests/${tool}.js`, imp('execFile') + `execFile('${tool}', []);\n`]));
  assert.deepEqual(found(files), tools.map((tool) => `tests/${tool}.js:2: system`).sort());
});

test('checkTree walks scripts/, tests/ and agent-team/evidence/ at any depth for .js, .mjs and .cjs in any case, and nothing else', () => {
  const body = BAD['tests/a.js'];
  assert.deepEqual(found({
    'scripts/a/b/c.mjs': body, 'tests/x.cjs': body, 'tests/Y.MJS': body,
    'tests/node_modules/p/x.js': body, 'src/x.js': body, 'sim/x.js': body, 'agent-team/evidence/x.js': body,
    'agent-team/evidence/T-900/a.mjs': body, 'agent-team/x.mjs': body, 'agent-team/evidence/T-900/a.txt': body,
    'agent-team/evidence/node_modules/p/x.js': body,
  }), [
    'agent-team/evidence/T-900/a.mjs:2: ' + SH, 'agent-team/evidence/x.js:2: ' + SH,
    'scripts/a/b/c.mjs:2: ' + SH, 'tests/Y.MJS:2: ' + SH, 'tests/x.cjs:2: ' + SH,
  ]);
});

test('checkTree flags .ts, .mts and .cts in any case and files with no extension under scripts/ and tests/ as type', () => {
  const body = BAD['tests/a.js'];
  assert.deepEqual(found({
    'scripts/a.ts': body, 'scripts/run': body, 'tests/b.MTS': body, 'tests/deep/c.Cts': body, 'tests/.hidden': body,
  }), ['scripts/a.ts:0: type', 'scripts/run:0: type', 'tests/.hidden:0: type', 'tests/b.MTS:0: type', 'tests/deep/c.Cts:0: type']);
});

test('checkTree does not ban .sh, .json, .tsx, folders with no extension or files outside scripts/ and tests/', () => {
  const body = BAD['tests/a.js'];
  assert.deepEqual(found({
    'scripts/verify.sh': body, 'tests/x.json': body, 'tests/x.tsx': body, 'tests/fixtures/ok.js': 'const a = 1;\n',
    'tests/node_modules/p/x.ts': body, 'src/x.ts': body, 'sim/run': body, 'agent-team/evidence/x.ts': body,
  }), []);
});

test('checkTree reports a junction under tests/ as a link and does not follow it', () => {
  withTree(BAD, (outside) => {
    withTree({ 'tests/ok.js': 'const a = 1;\n' }, (root) => {
      symlinkSync(join(outside, 'tests'), join(root, 'tests', 'linked'), 'junction');
      assert.deepEqual(lines(root), ['tests/linked:0: link']);
    });
  });
});

test('checkTree reports a link under agent-team/evidence/ and does not follow it', () => {
  withTree(BAD, (outside) => {
    withTree({ 'agent-team/evidence/T-900/ok.js': 'const a = 1;\n' }, (root) => {
      symlinkSync(join(outside, 'tests'), join(root, 'agent-team', 'evidence', 'linked'), 'junction');
      assert.deepEqual(lines(root), ['agent-team/evidence/linked:0: link']);
    });
  });
});

test('checkTree drops only the exact frozen evidence findings', () => {
  const file = 'agent-team/evidence/T-900/a.mjs';
  const frozen = [file + ':2: ' + SH, 'tests/a.js:2: ' + SH];
  assert.deepEqual(withTree({ [file]: BAD['tests/a.js'] }, (root) => lines(root, frozen)), []);
  assert.deepEqual(withTree({ [file]: '\n' + BAD['tests/a.js'] }, (root) => lines(root, frozen)), [file + ':3: ' + SH]);
  assert.deepEqual(withTree(BAD, (root) => lines(root, frozen)), ['tests/a.js:2: ' + SH]);
});

test('checkTree reports a file symlink under tests/ as a link and does not follow it', (t) => {
  withTree(BAD, (outside) => {
    withTree({ 'tests/ok.js': 'const a = 1;\n' }, (root) => {
      try {
        symlinkSync(join(outside, 'tests', 'a.js'), join(root, 'tests', 'l.js'), 'file');
      } catch (error) {
        t.skip(`this OS user may not make a file symlink: ${error.code}`);
        return;
      }
      assert.deepEqual(lines(root), ['tests/l.js:0: link']);
    });
  });
});

test('report gives no lines and code 0 for no finding', () => {
  assert.deepEqual(report([]), { lines: [], code: 0 });
});

test('report gives the message, then one path:line: rule line per finding in order, and code 1', () => {
  assert.deepEqual(report([{ file: 'tests/a.js', line: 2, rule: SH }, { file: 'tests/b.js', line: 5, rule: 'use' }]), {
    lines: [MESSAGE, 'tests/a.js:2: ' + SH, 'tests/b.js:5: use'],
    code: 1,
  });
});

function runCopy(root) {
  try {
    return { code: 0, out: execFileSync(process.execPath, [resolve(root, SCRIPT)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }) };
  } catch (error) {
    return { code: error.status, out: error.stdout };
  }
}

test('run directly, the checker is silent with exit 0 on a clean tree and prints the report with exit 1 on a bad call', () => {
  withTree({ [SCRIPT]: readFileSync(join(ROOT, SCRIPT)), 'tests/ok.js': 'const a = 1;\n' }, (root) => {
    assert.deepEqual(runCopy(root), { code: 0, out: '' });
    writeFileSync(join(root, 'tests', 'a.js'), BAD['tests/a.js']);
    assert.deepEqual(runCopy(root), { code: 1, out: MESSAGE + '\ntests/a.js:2: ' + SH + '\n' });
  });
});

const inCode = (f) => f.file.startsWith('scripts/') || f.file.startsWith('tests/');

test('every child_process call in scripts/ and tests/ of this repo follows the rules', () => {
  const { calls, findings } = checkTree(ROOT);
  const listed = findings.filter(inCode).map((f) => `${f.file}:${f.line}: ${f.rule}`);
  assert.equal(listed.length, 0, [MESSAGE, ...listed].join('\n'));
  assert.notEqual(calls.filter(inCode).length, 0, 'the checker found no child_process call at all');
  assert.deepEqual(calls.filter(inCode).map((c) => `${c.file} ${c.name}`), [
    'scripts/count-leftovers.mjs execFileSync', 'scripts/handoff-check.mjs execFileSync', 'scripts/smoke.mjs spawn', 'tests/child-process.test.js execFileSync',
    'tests/conflict-markers.test.js execFileSync', 'tests/count-leftovers.test.js execFileSync','tests/handoff-check.test.js execFile',
    'tests/home-paths.test.js execFileSync', 'tests/review-exclude.test.js spawnSync', 'tests/syntax-check.test.js execFileSync',
  ]);
});

test('agent-team/evidence/ of this repo has no child-process finding outside the frozen list', () => {
  const listed = lines(ROOT).filter((entry) => entry.startsWith('agent-team/evidence/'));
  assert.deepEqual(listed, [], [MESSAGE, ...listed].join('\n'));
});

test('every frozen evidence finding is still found', () => {
  const all = lines(ROOT, []);
  assert.notEqual(FROZEN_EVIDENCE.length, 0);
  assert.deepEqual(FROZEN_EVIDENCE.filter((entry) => !all.includes(entry)), []);
});
