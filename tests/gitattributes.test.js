import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = readFileSync(join(ROOT, '.gitattributes'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEXT.split('\n').map((line) => line.replace(/[ \t]+$/, ''));
const SEMGREP_RULE = '.semgrepignore text eol=lf';
const DIFF_RULE = 'agent-team/evidence/**/*.diff text eol=lf';
const EXISTING = ['*.sh text eol=lf', '*.json text eol=lf', '*.js text eol=lf', '*.mjs text eol=lf'];

test('.gitattributes keeps .semgrepignore at LF with exactly one rule line', () => {
  const count = LINES.filter((line) => line === SEMGREP_RULE).length;
  assert.equal(count, 1, `expected the line "${SEMGREP_RULE}" once in .gitattributes, found ${count}`);
});

test('.gitattributes keeps evidence .diff files at LF with exactly one rule line', () => {
  const count = LINES.filter((line) => line === DIFF_RULE).length;
  assert.equal(count, 1, `expected the line "${DIFF_RULE}" once in .gitattributes, found ${count}`);
});

test('.gitattributes still holds the four existing LF rules', () => {
  const missing = EXISTING.filter((rule) => !LINES.includes(rule));
  assert.deepEqual(missing, [], `.gitattributes is missing: ${missing.join(', ')}`);
});
