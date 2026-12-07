## Handoff T-077 fix round 2 (owner, 2026-12-07)
- Status: DONE
- Why: the CI security job failed on the pull request. Semgrep rule javascript.lang.security.audit.detect-non-literal-regexp is blocking, and it flagged commands.probe.mjs lines 21 to 23, which built `new RegExp(...)` from rule text.
- Decision: Decided by human in session, 2026-12-06: "Fix round 2 (Recommended)"
- What changed: agent-team/evidence/T-077/commands.probe.mjs only.
  - The RegExp-based rule compiler is replaced by a hand-written glob matcher with no RegExp built from variables and no `// nosemgrep`.
  - The semantics are the same:
    - `*` matches any text, spaces included.
    - A rule is anchored at both ends.
    - A trailing ` *` that is the rule's only `*` also matches the bare command, or the command followed by a space and any text.
    - Any other trailing ` *` needs a space and at least one more character.
    - A final `:*` is read as ` *`.
  - The table, the tests and every other function are unchanged.
  - apply.probe.mjs had no RegExp constructor (regex literals only) and is unchanged. proposed/settings.json and proposed/AGENTS.md are untouched, so the trailing-space helper was not run.
- Deliverable commits:
  - 68f2072: the glob matcher. The file grew to 308 lines, over the brief's 300-line limit.
  - 121b78c: the same matcher compacted to 294 lines, with the same results. This is the latest commit that changes a deliverable.
- Evidence commits: 0f9d135 (negative-fix2.txt), 2131c52 (fix2 verify log), then the commit with this handoff and scope-fix2.txt.
- Evidence:
  - Search: the Grep tool on agent-team/evidence/T-077/*.mjs for `RegExp\(|new RegExp`.
    - Before the change it matched commands.probe.mjs lines 21, 22 and 23 only.
    - After the change, before each commit, it found no matches (probe-fix2.txt, commands-fix2.txt, scope-fix2.txt).
  - commands.probe.mjs on the compacted matcher: exit 0, 4 pass, 0 fail. All 122 results are identical to commands.txt: A01 to A36 allow, D01 to D72 deny, N01 to N14 none, and 'suffix' with 154 checked and 0 found (commands-fix2.txt).
  - apply.probe.mjs: exit 0, 2 pass, 0 fail (probe-fix2.txt).
  - Nine negative controls, each giving exactly 1 fail in the named test (negative-fix2.txt):
    - neg-space, neg-allow, neg-deny and neg-line5 ran on 68f2072. Their files are identical in 121b78c.
    - neg-broad, neg-push, neg-overmatch, neg-suffix and neg-split ran on 121b78c.
    - `status --short` after the last undo printed nothing.
  - verify.sh `--label fix2`: log header commit 0f9d135, dirty: no, RESULT: PASS, tests 557 (pass 556, fail 0, skipped 1). Same N.
  - guards.sh exit 0 on 0f9d135's tree, run right after the fix2 verify.
  - Scope (scope-fix2.txt):
    - Only agent-team/evidence/T-077/ differs from BASE c491067. The diff of AGENTS.md, .claude/settings.json, tests/ and scripts/ is empty.
    - commands.probe.mjs is 294 lines (limit 300) and apply.probe.mjs is 110 (limit 130).
    - proposed/settings.json against the live file is still 26 added, 2 deleted.
    - The fix-round-2 change to the deliverables is 21 added and 9 deleted lines in commands.probe.mjs only.
- Not verified: I did not run semgrep locally; it is not on the brief's command list. The removal of every variable-built RegExp is shown by the Grep search only. Whether the CI security job passes will show on the next push.
- Owner choice:
  - The first fix-round-2 commit (68f2072) went over the 300-line limit. I noticed this while running the controls, compacted the matcher in 121b78c, re-ran the command test, and redid the five command-probe controls on 121b78c.
  - `git diff --numstat 7edb388 -- <deliverables>` in scope-fix2.txt is a diff form not named in the command list. I used it only to measure the fix-round size.
- Follow-ups: none new.

## Handoff T-077 fix round 1 and 1b (owner, 2026-12-06)
- Status: DONE (superseded by fix round 2 above for commands.probe.mjs; everything else below still holds)
- What changed (all under agent-team/evidence/T-077/):
  - proposed/settings.json: rebuilt to Coordinator choices (fix round 1 and 1b).
    - Removed: the broad allow `Bash(git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/* *)` and the deny `Bash(git -C * merge *)`.
    - Added: 22 allow and 69 deny entries in the brief's order. The two `:*` refspec denies are replaced by the five per-letter entries (`*:m*`, `*:H*`, `*:r*`, `*:t*`, `*:b*`) for both push forms.
    - Every other BASE line is unchanged byte for byte, both trailing spaces included. There is no final newline and no CR.
  - apply.probe.mjs: 'settings' now checks:
    - the two removals and exactly the 22 + 69 entries, in order;
    - the final newline matches BASE, and neither file holds a CR;
    - the 29 kept BASE lines appear byte for byte and in order;
    - the merge-eligibility results stay the same.
  - commands.probe.mjs (new): the brief's 122-row table (A01 to A36, D01 to D72, N01 to N14), built from one `<P>` constant.
    - Whole-command matcher: F1 to F4 and A1 to A4. It splits on operators outside quotes, checks `$(...)` and backtick parts, strips the brief's wrappers, and handles leading assignments.
    - Four tests: 'allow', 'deny', 'not-allow' and 'suffix' ('suffix' collects entries ending in `:*` and compares them with an empty list).
  - Evidence files: probe-fix1.txt, commands.txt, negative-fix1.txt, scope-fix1.txt, fix1/, and this handoff.
  - proposed/AGENTS.md: unchanged from round 1.
- Evidence:
  - Commits:
    - Deliverables (proposed files and probes): round 1 in 4db1366; fix round 1b in 6c44d10. 6c44d10 is the latest commit that changes a deliverable.
    - Work in progress (blocked state, superseded by 6c44d10): cedb5ff.
    - Evidence only: c89cb30, d6d432c and 4545756 (round 1); c11d977 (negative controls) and 7edb388 (fix1 verify log); then the commit with this handoff and scope-fix1.txt.
    - All commits touch only agent-team/evidence/T-077/ (route A).
  - verify.sh runs, by the commit in each log header:
    - before: c491067 (BASE). dirty: no, RESULT: PASS, tests 557 (pass 556, skipped 1).
    - round 1 after: c89cb30 (not d6d432c, as round 1 wrongly said). PASS, same N.
    - fix1: c11d977. dirty: no, RESULT: PASS, tests 557 (pass 556, fail 0, skipped 1). Same N, so no test was added, dropped or renamed. Log: fix1/fix1-config.log.
  - guards.sh exit 0, run right after the fix1 verify on c11d977's tree, before the fix1 log was committed in 7edb388.
  - proposed/settings.json vs .claude/settings.json, `git diff --no-index --numstat`: 26 added, 2 deleted (scope-fix1.txt).
  - apply.probe.mjs: exit 0, 2 pass, 0 fail. Output: "allow -1 +22, deny -1 +69, base lines kept 29, paths compared 26" (probe-fix1.txt).
  - commands.probe.mjs: exit 0, 4 pass, 0 fail (commands.txt).
    - A01 to A36 give allow, including A06, A15 and A16, which were blocked before.
    - D01 to D72 give deny.
    - N01 to N14 give none; N06 and N10 are now none, as the brief expected.
    - 'suffix': 154 entries checked, 0 end in `:*`.
  - Nine negative controls (negative-fix1.txt), each with exactly 1 fail in the named test:

    | Control | Failing test | Detail |
    |---|---|---|
    | neg-space | settings | |
    | neg-allow | settings | |
    | neg-deny | settings | |
    | neg-line5 | agents | |
    | neg-broad | not-allow | N03 to N08, N11 to N13 give allow |
    | neg-push | deny | D05, D06, D14, D16, D18, D20 give allow |
    | neg-overmatch | allow | A12, A13 give deny |
    | neg-suffix | suffix | 1 entry found |
    | neg-split | not-allow | N08 gives allow |

    `status --short` after the last undo printed nothing.
  - Scope: only agent-team/evidence/T-077/ differs from BASE. The diff of AGENTS.md, .claude/settings.json, tests/ and scripts/ is empty. apply.probe.mjs is 110 lines (limit 130) and commands.probe.mjs is 282 (limit 300). The fix-round change to the four deliverable files is 389 lines (scope-fix1.txt).
- Not verified:
  - Claude Code's real matcher. Every command-test result comes from the brief's model of it (F1 to F4, A1 to A4). The real check is the live test in HA1.
  - The known limits are recorded in the brief and not fixed here:
    - refspec destinations starting with letters other than m, H, r, t and b;
    - a subcommand hidden after the leading `*`;
    - `diff --no-index` reading paths other than .env and secrets/.
- Owner choices:
  - Trailing spaces in proposed/settings.json: the Write and Edit tools strip trailing spaces from every line they write. This caused round-1 review issue 1.
    - Fix round 1: after the Write, I restored the two spaces with `node <scratchpad>/t077-spaces/add-trailing-spaces.mjs <proposed/settings.json>`. It printed "changed 2, final newline false".
    - Fix round 1b: I re-ran it after the Edit, as the main session allowed. It printed "changed 0, final newline false", because the Edit had not touched those two lines. Grep showed both spaces on lines 29 and 36.
    - The apply probe's byte-for-byte check passes, and neg-space proves the check can see a missing space.
  - Fix round 1 also used a scratchpad copy of the matcher to find which entries blocked A06, A15 and A16 (`node <scratchpad>/t077-spaces/which-deny.mjs ...`).
  - Neither scratchpad script is on the brief's command list; both are disclosed here and not committed.
  - neg-space was done with the Edit tool. Its old_string kept the trailing space and its new_string did not, so the edit removed the space.
  - `git diff --numstat 4545756 -- <four files>` (scope-fix1.txt) is a diff form not named in the command list. I used it only to measure the fix-round size.
- Brief references checked against origin/master (c491067), from round 1:
  - tests/merge-eligibility.test.js test x is at line 247, and its read of the real settings is at line 267, not line 256.
  - REAL is also used by test r (lines 186 to 188).
- Human decisions passed on by the main session (in the brief's ## Decisions):
  - Decided by human in session, 2026-12-06: "Narrow allows (Recommended)"
  - Decided by human in session, 2026-12-06: "Yes, add it (Recommended)"
- Follow-ups:
  - Brief text: tests/merge-eligibility.test.js reads the real settings at line 267, and REAL is used by tests a, c, d and r.
  - Process: the Write and Edit tools strip trailing spaces from every line. Any future replacement file for a file with trailing spaces needs a byte-level step and a byte-level probe check.
