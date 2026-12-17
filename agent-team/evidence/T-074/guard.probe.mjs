import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const here = import.meta.dirname;
const root = resolve(here, '..', '..', '..');
const proposed = join(here, 'proposed', 'scripts', 'guards.sh');
const real = join(root, 'scripts', 'guards.sh');
const OURS = 'GUARD FAIL [no-tracked-programs]';
const MSG = OURS + ': Remove the tracked program file; never commit .exe, .com, .bat or .cmd files';
const NOLIST = OURS + ': cannot list tracked files (git ls-files failed)';
const DROP = new Set(['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']);
const PARTS = ['src', 'scripts', 'tests', 'sim', 'index.html'];

function fixture(guards, setup) {
  const base = mkdtempSync(join(resolve(tmpdir()), 't074-'));
  try {
    const repo = join(base, 'repo');
    mkdirSync(repo);
    for (const part of PARTS) {
      cpSync(join(root, part), join(repo, part), { recursive: true });
    }
    cpSync(guards, join(repo, 'scripts', 'guards.sh'));
    const globalConfig = join(base, 'gitconfig');
    writeFileSync(globalConfig, '');
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !DROP.has(key.toUpperCase())),
    );
    env.GIT_CONFIG_NOSYSTEM = '1';
    env.GIT_CONFIG_GLOBAL = globalConfig;
    env.GIT_CEILING_DIRECTORIES = base;
    const git = (...args) => {
      const r = spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' });
      assert.ifError(r.error);
      assert.strictEqual(r.status, 0, 'git ' + args[0] + ' failed');
    };
    const put = (name) => {
      mkdirSync(dirname(join(repo, name)), { recursive: true });
      writeFileSync(join(repo, name), 'x\n');
    };
    setup({ git, put });
    const r = spawnSync('bash', ['scripts/guards.sh'], { cwd: repo, env, encoding: 'utf8' });
    assert.ifError(r.error);
    return { code: r.status, out: r.stdout + r.stderr };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

function report(t, name, res) {
  t.diagnostic(name + ': exit ' + res.code);
  const lines = res.out.split('\n');
  const at = lines.findIndex((line) => line.startsWith(OURS));
  if (at < 0) return;
  for (const line of lines.slice(at)) {
    if (line.startsWith('GUARD FAIL [') && !line.startsWith(OURS)) break;
    if (line !== '') t.diagnostic(name + ': ' + line);
  }
}

function probe(t, name, guards, setup) {
  const res = fixture(guards, setup);
  report(t, name, res);
  return res;
}

const tracked = (...names) => ({ git, put }) => {
  git('init', '-q');
  for (const name of names) put(name);
  git('add', '-A');
};

test('V: bash is Git for Windows bash on Windows', (t) => {
  const r = spawnSync('bash', ['--version'], { encoding: 'utf8' });
  assert.ifError(r.error);
  const first = r.stdout.split('\n')[0].trim();
  t.diagnostic('V: ' + first);
  if (process.platform === 'win32') {
    assert.match(first, /msys|cygwin/);
    assert.doesNotMatch(first, /linux-gnu/);
  }
});

test('P0: baseline repo passes with no output', (t) => {
  const res = probe(t, 'P0', proposed, tracked());
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.out, '');
});

test('P1: tracked planted.exe at the top fails', (t) => {
  const res = probe(t, 'P1', proposed, tracked('planted.exe'));
  assert.strictEqual(res.code, 1);
  assert.strictEqual(res.out, MSG + '\nplanted.exe\n');
});

test('P2: tracked .COM, .Bat and .cmd at depth fail, one message, three paths', (t) => {
  const res = probe(t, 'P2', proposed, tracked('tools/Planted.COM', 'a b/run.Bat', 'deep/x/y.cmd'));
  assert.strictEqual(res.code, 1);
  assert.strictEqual(res.out, [MSG, 'a b/run.Bat', 'deep/x/y.cmd', 'tools/Planted.COM', ''].join('\n'));
});

test('P3: untracked planted.exe on disk passes', (t) => {
  const res = probe(t, 'P3', proposed, ({ git, put }) => {
    git('init', '-q');
    git('add', '-A');
    put('planted.exe');
  });
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.out, '');
});

test('P4: tracked near-misses pass', (t) => {
  const near = ['exe', 'planted.exe.txt', 'planted.command', 'planted.bat.md', 'cmd/readme.txt'];
  const res = probe(t, 'P4', proposed, tracked(...near));
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.out, '');
});

test('P5: planted.exe added then removed from the index passes', (t) => {
  const res = probe(t, 'P5', proposed, ({ git, put }) => {
    git('init', '-q');
    put('planted.exe');
    git('add', '-A');
    git('rm', '--cached', '-q', 'planted.exe');
  });
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.out, '');
});

test('P6: folder that is not a git repo fails closed', (t) => {
  const res = probe(t, 'P6', proposed, () => {});
  assert.strictEqual(res.code, 1);
  assert.strictEqual(res.out, NOLIST + '\n');
});

test('C1: BASE guards.sh passes the P1 fixture, so the check is new', (t) => {
  const res = probe(t, 'C1', real, tracked('planted.exe'));
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.out, '');
});
