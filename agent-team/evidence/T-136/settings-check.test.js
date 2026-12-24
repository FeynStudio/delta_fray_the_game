import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE_FILE = join(HERE, '..', '..', '..', '.claude', 'settings.json');
const PROPOSED_FILE = join(HERE, 'proposed-.claude', 'settings.json');
const HOOK_MARK = 'block-backslash-parent.mjs';
const ALLOW_MARK = 'push -u origin bookkeeping/*)"';
const HOOK_LINE = '{ "matcher": "Bash", "hooks": [ { "type": "command", "command": "node C:/Projects/my_ai_agent_company/product-a/scripts/bash-guard.mjs || exit 2" } ] }';
const ALLOW_LINE = '"Bash(git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/* apply agent-team/evidence/*)", "Bash(git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/T-* merge refs/remotes/origin/master)"';
const INDENT = '      ';

function build(base) {
  const lines = base.split('\n');
  const only = (mark) => {
    const hits = lines.flatMap((text, k) => (text.includes(mark) ? [k] : []));
    assert.equal(hits.length, 1);
    return hits[0];
  };
  const hook = only(HOOK_MARK);
  const allow = only(ALLOW_MARK);
  const out = [];
  lines.forEach((text, k) => {
    if (k === hook) out.push(text + ',', INDENT + HOOK_LINE);
    else if (k === allow) out.push(text + ',', INDENT + ALLOW_LINE);
    else out.push(text);
  });
  return out.join('\n');
}

test('proposed-settings', (t) => {
  const baseText = readFileSync(BASE_FILE, 'utf8');
  const proposedText = readFileSync(PROPOSED_FILE, 'utf8');
  assert.equal(proposedText, build(baseText));
  assert.equal(proposedText.includes('\r'), false);
  const base = JSON.parse(baseText);
  const proposed = JSON.parse(proposedText);
  assert.deepEqual(Object.keys(proposed), Object.keys(base));
  for (const key of Object.keys(base)) if (key !== 'hooks' && key !== 'permissions') assert.deepEqual(proposed[key], base[key]);
  assert.deepEqual(Object.keys(proposed.permissions), Object.keys(base.permissions));
  assert.deepEqual(proposed.permissions.deny, base.permissions.deny);
  assert.deepEqual(proposed.permissions.additionalDirectories, base.permissions.additionalDirectories);
  assert.deepEqual(proposed.permissions.allow, [...base.permissions.allow, ...JSON.parse('[' + ALLOW_LINE + ']')]);
  assert.deepEqual(Object.keys(proposed.hooks), Object.keys(base.hooks));
  assert.deepEqual(proposed.hooks.PreToolUse, [...base.hooks.PreToolUse, JSON.parse(HOOK_LINE)]);
  t.diagnostic('allow ' + base.permissions.allow.length + ' to ' + proposed.permissions.allow.length);
  t.diagnostic('deny ' + base.permissions.deny.length + ' to ' + proposed.permissions.deny.length);
  t.diagnostic('PreToolUse ' + base.hooks.PreToolUse.length + ' to ' + proposed.hooks.PreToolUse.length);
});
