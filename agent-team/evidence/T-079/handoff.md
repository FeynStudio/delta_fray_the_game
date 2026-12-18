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

# T-079 handoff (owner, after the resume, 2026-12-18)

- Status: DONE
- What changed:
  - scripts/hidden-code.mjs: new checker (findHidden, checkTree, report; lone-cr, u2028, u2029, html-open, html-close, link), 75 lines.
  - tests/hidden-code.test.js: six tests with the brief's exact names, 95 lines.
  - tests/merge-eligibility.test.js: lines 342, 343 and 585 build `<!--` and `-->` from pieces; the strings and what the tests check are unchanged.
  - agent-team/evidence/T-079/proposed/scripts/guards.sh: BASE's file byte for byte plus `node scripts/hidden-code.mjs || FAIL=1` after line 84 (`node scripts/semgrepignore-check.mjs || FAIL=1`), T-090's line kept. The human copies it in (route A).
  - agent-team/evidence/T-079/probes.probe.mjs: N1 to N8, findHidden on N1 to N5, and P1 to P5.
  - agent-team/evidence/T-079/: precheck.txt (with an add-only addendum), before/, before-probe.txt, test-run.txt, after-probe.txt, scratch-runs.txt, scratch-logs.txt, report.txt, feature-map-line.txt, no-comments-limits.txt, apply-steps.txt, scope-check.txt, after/ and this file.
- Evidence: BASE 03892c4. Latest code commit: 3fa3685 (the latest first-parent commit on the branch that touches a path outside agent-team/; every later commit touches agent-team/evidence/T-079/ only).
  - Before: on 027bce1 (BASE plus evidence), verify --feature config gave dirty: no, RESULT: PASS, tests 645, pass 640, fail 0, skipped 5 (before/before-config.log).
  - Probe before (ac3121d): no-comments misses N1 and N5 entirely and swallows the hidden line into the `//` comment for N2 to N4. Node runs N1 to N6. N6 is found. N7 and N8 fail with SyntaxError (before-probe.txt).
  - After: on 04456dc, verify --feature config gave dirty: no, RESULT: PASS, tests 651 (645 + 6), pass 646, fail 0, skipped 5 (after/after-config.log), and ./scripts/guards.sh exits 0.
  - findHidden reports N1 to N4 (after-probe.txt).
  - Scratch proof of the proposed guards.sh: clean pass. The planted files give exactly the five expected findings and exit 1. With the committed guards.sh the planted files pass. Removing the u2028 rule fails the named test (scratch-runs.txt).
- Agent decision: tests/merge-eligibility.test.js lines 342, 343 and 585 joined this task's scope, as the human decided ("Decided by human in session, 2026-12-18" in the brief's Decisions). Only the raw `<!--` and `-->` in those string literals were rewritten with pieces. No rule or folder was narrowed.
- Owner choice: N2 to N4 are not treated as "found" under the Done-when 3 stop rule. no-comments reports the `//` comment before the break, but never the hidden comment or code after it. The hiding is live after an allowed line: a line-1 shebang (N1) or an allowed nosemgrep line. The reasoning is in report.txt.
- Deviations from the brief (details in report.txt and scratch-runs.txt):
  - 6a: the Write tool drops the single space on the two whitespace-only lines of guards.sh. The scratch guards.sh was therefore made by checkout plus one Edit, and it is byte-identical to the proposed file.
  - 6c: verify printed FAIL lint, not PASS. Node v24.15.0 refuses `<!--` in a module ("HTML comments are not allowed in modules"), so the brief's fixture is not valid module code.
  - 6e: the passing rerun needed the planted files overwritten with clean content, because 6d keeps them.
  - 6f: the two scratch verify logs were copied as line-numbered excerpts, not in full.
  - The probe commit ac3121d held raw U+2028 and U+2029 in its constants: the Write tool turned ` ` escapes into raw characters. fd5569e fixed it.
- Known limits (feature-map-line.txt):
  - Files outside scripts/, tests/, src/ and sim/ are not walked: agent-team/evidence/ scripts, index.html, .github/ and docs/.
  - Other characters some tools treat as line breaks (U+0085, vertical tab, form feed) are not flagged.
  - An NTFS alternate data stream is not read (P4: not reported).
  - A file that is not valid UTF-8 is read with replacement characters.
  - Folders named node_modules are skipped.
  - The file-symlink link case was not run on this machine (EPERM); the junction case was.
  - A `/` after `of` used as a variable name still hides later lines from no-comments (N5); this needs a later brief.
- Not verified:
  - The guards.sh line is not live until the human copies agent-team/evidence/T-079/proposed/scripts/guards.sh in (apply-steps.txt).
  - Once the branch is merged, the checker runs in every verify.sh unit-test step through tests/hidden-code.test.js.
  - The full run with the real guards.sh in place (`./scripts/verify.sh T-079-applied --feature all`) was not done by the owner. Only the scratch run with --feature config was done.
  - Linux and macOS were not run.
  - The file-symlink cases were skipped (EPERM).
- Follow-ups:
  - A no-comments.mjs fix for the division misread after `of` (N5).
  - The hidden-file case in agent-team/evidence/ scripts and index.html, which this guard does not walk.
  - Optional: protect scripts/hidden-code.mjs and tests/hidden-code.test.js (apply-steps.txt H2).
  - The Write tool can turn a ` ` escape in its content into the raw character; briefs that plant or avoid such characters should say to use String.fromCharCode.
