# T-079 handoff (owner)

- Status: BLOCKED
- What changed: agent-team/evidence/T-079/precheck.txt (Done-when 1 record); agent-team/evidence/T-079/handoff.md (this file). No code, no scripts/hidden-code.mjs, no tests/hidden-code.test.js, no proposed guards.sh, no probe, no scratch worktree.
- Evidence: BASE 03892c4 (origin/master at cut). Before: Done-when 1 precheck on 03892c4 fails, see agent-team/evidence/T-079/precheck.txt. After: not reached. No code commit on the branch; the latest commit touching a path outside agent-team/ is BASE 03892c4 itself.
- Not verified: Done-when 2 to 11 were not run (stopped at Done-when 1 per the Stop rule). verify.sh was not run.
- Follow-ups: decide how T-079 handles the raw HTML comment markers in tests/merge-eligibility.test.js (see BLOCKED below).

What was found (Done-when 1):
- guards.sh preconditions hold on BASE: T-072 block lines 21-26, T-078 smoke-shape lines 76-83, T-090 line 59, T-075 line 84 `node scripts/semgrepignore-check.mjs || FAIL=1` (the last node checker line; the new line would go after it, before `exit $FAIL` on line 85).
- No raw U+2028, U+2029 or lone CR in scripts/, tests/, src/ or sim/.
- tests/merge-eligibility.test.js holds raw `<!--` and `-->` inside string literals on lines 342, 343 and 585 (added by T-081 and T-082, after the brief was written on 2026-12-04, when the coordinator's Grep found none). The brief's html-open and html-close rules would report 6 findings on clean BASE, so the real-repo test 'scripts/, tests/, src/ and sim/ of this repo have no hidden code' and the guard would fail on master.

BLOCKED: Done-when 1 finds hits on clean BASE 03892c4 (tests/merge-eligibility.test.js lines 342, 343, 585: raw `<!--` and `-->` in strings). The Stop rule forbids changing existing files to clear them and forbids narrowing the rules or folders. Needed: a brief change (coordinator, approved by the human) choosing one of: (a) widen this task's scope to rewrite those three lines of tests/merge-eligibility.test.js with pieces ('<' + '!--', '--' + '>'), as tests/no-comments.test.js does, and count them in Allowed and Done-when 9; (b) a separate task that does (a) first, with T-079 depending on it; or (c) a narrower html rule (for example an allow list), which the brief currently forbids.
