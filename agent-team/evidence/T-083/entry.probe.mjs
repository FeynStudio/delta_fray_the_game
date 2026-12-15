import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTRY = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'scripts', 'bash-guard.mjs');
const P = 'C:/Projects/my_ai_agent_company/.worktrees/product-a';
const MAIN = 'C:/Projects/my_ai_agent_company/product-a';
const bash = (command, cwd) => JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd });
const run = (input) => spawnSync(process.execPath, [ENTRY], { input, encoding: 'utf8', timeout: 10000 });

test('entry', (t) => {
  const rows = [
    ['E1', run(bash(`git -C ${P}/T-077 push -f origin task/x`, MAIN)), (r) => r.status === 2 && r.stderr.startsWith('bash-guard: ') && r.stdout === ''],
    ['E2', run(bash(`git -C ${P}/T-077 push -u origin task/T-077-pr-only-rules`, MAIN)), (r) => r.status === 0 && r.stdout === '' && r.stderr === ''],
    ['E3', run('not json'), (r) => r.status === 2],
    ['E4', run(''), (r) => r.status === 2]
  ];
  const failed = [];
  for (const [id, result, ok] of rows) {
    t.diagnostic(id + ' ' + result.status);
    if (!ok(result)) failed.push(id);
  }
  assert.deepEqual(failed, []);
});
