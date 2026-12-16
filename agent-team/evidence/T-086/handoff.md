# T-086 Handoff

- Status: DONE
- What changed:
  - tests/brief-approval.test.js: new unit test; checkBrief(text, decisionsText) and isBriefName(name) plus 19 named tests (F1 to F17, N1, R1); fails when a READY brief has neither the auto or human-request Approval form nor a tagged human go-ahead dated on or after Created that is also a whole line of DECISIONS.md.
  - agent-team/evidence/T-086/: precheck.txt, scratch-runs.txt, probes.txt, feature-map-line.txt, report.txt, scope-check.txt, self-check.txt, handoff.md, and the verify.sh logs before/, before-ready/, neg-ready/, after/, after-final/ (each with the config.json that verify.sh writes).
- Evidence: BASE f6a60d5 (origin/master after git fetch origin). Code commit c848419 (tests/brief-approval.test.js, the only code commit and the latest commit touching a file outside agent-team/). Evidence commits e013e61 and the last owner commit touch only agent-team/evidence/T-086/.
  - before (f6a60d5): before/before-config.log dirty: no, RESULT: PASS, unit tests 569 (pass 568, skipped 1).
  - before-ready (f6a60d5, scratch T-050 Status READY): before-ready/before-ready-config.log dirty: no, RESULT: PASS; nothing on BASE refuses it.
  - neg-ready (c848419, scratch T-050 Status READY): neg-ready/neg-ready-config.log FAIL unit tests, RESULT: FAIL, holds "T-050.md: READY without a tagged human go-ahead" and no other brief; reverted, status clean apart from the then-untracked evidence folder (scratch-runs.txt).
  - after (c848419): after/after-config.log dirty: no, RESULT: PASS; 19 new tests on passing lines; diagnostic "checked 101 briefs, 20 with Status READY" (20 = READY count in precheck.txt); unit tests 588 = 569 + 19 (report.txt).
  - after-final (e013e61, evidence commit on top of c848419, run 2026-12-16 when the task was resumed): after-final/after-final-config.log dirty: no, RESULT: PASS, same 19 passing names, same diagnostic, unit tests 588 (report.txt).
  - guards.sh: no output, exit 0, on the final tree (self-check.txt). Scope: scope-check.txt (BASE f6a60d5 .. last owner commit lists only tests/brief-approval.test.js and agent-team/evidence/T-086/; the protected-path diff prints nothing).
- Not verified:
  - The CI run (no pull request opened; the main session opens it).
  - The expectation that a pull_request CI run checks out the merge into master and so reads the bookkeeping branch's briefs.
  - Linux and macOS (Windows only; node --version not recorded in the logs).
  - Whether the human accepts T-050 (a DONE brief) as the C8 scratch brief in place of T-079.
  - The branch was not tested against current origin/master (BASE f6a60d5 is older; not merged, as instructed). New READY briefs on master since BASE are checked only once CI runs on the pull request.
- Follow-ups:
  - The C8 negative-control brief T-079 is READY on master now; future briefs that need a "failed check, no go-ahead" real brief should name one that stays DRAFT, or use a fixture.
  - Known limit seen on BASE: T-094 to T-100 (DRAFT) carry the 2026-12-12 "not a build go-ahead" tagged line dated on their Created date and recorded in DECISIONS.md, so the test would let them pass if set READY without a further go-ahead. A rule that tells a build go-ahead from an approval to brief needs the human's choice.
  - Coordinator recommendations still open for the human (from the brief): protect tests/brief-approval.test.js (deny list, CI "Block changes to the checks", CODEOWNERS), and have night-shift.md and run-task.md run the test in the bookkeeping worktree before building a READY brief.

Owner choices (Agent decision lines for the main session to copy into ## Decisions):
- Agent decision, 2026-12-13: T-079 is READY on BASE f6a60d5 and passes C3, and no DRAFT brief on BASE matches C8 (T-094 to T-100 would pass), so T-050 (DONE, Approval: human:, Created 2026-11-23, one tag dated before Created that is in DECISIONS.md and one tag that is not a DECISIONS line) was used for the C8 scratch edit in Done-when 2 and 5. Reverted each time, never committed.
- Agent decision, 2026-12-13: the R1 test also calls the helper isReady (the same function checkBrief uses for rule (a)) to count READY briefs for the C4 diagnostic; checkBrief and isBriefName are the only functions that decide pass or fail.
- Agent decision, 2026-12-13: the worktree was created with the absolute path C:/Projects/my_ai_agent_company/.worktrees/product-a/T-086 because the session started in the bookkeeping worktree, where the relative path in the brief would point to the wrong folder.
- Agent decision, 2026-12-13: git -C <wt> status --short after each revert printed "?? agent-team/evidence/T-086/" (this task's own uncommitted evidence), not nothing; no tracked file was changed.
- Agent decision, 2026-12-16: the main session asked for the after run to be repeated on the final commit; the brief forbids reusing a label, so the repeat run used the new label after-final and the original after/ log was kept unchanged.
