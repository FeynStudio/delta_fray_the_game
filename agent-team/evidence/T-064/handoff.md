# T-064 handoff (owner's own words)

- Status: DONE
- What changed:
  - agent-team/tasks/_TEMPLATE.md: first "## Stop rule" line replaced by STOP_DECIDE and STOP_HARD; the "## Decisions" note line replaced by NOTE_LINE; AGENT_LINE added after the "Decided by human in session" line (2 deleted, 4 added, exactly the brief's wording).
  - tests/template-decisions.test.js: new, tests a to e of the brief; reads the template only, no child process, no writes.
  - agent-team/FEATURE_MAP.md: one line "- Judgment calls in briefs (T-064): ..." in section 8, directly after "Tests:".
  - agent-team/evidence/T-064/: before.txt, template-diff.txt, unit-test.txt, scratch-changes.txt, featuremap-diff.txt, scope.txt, the verify.sh logs (before, after, three negatives), and this handoff.
- Evidence: BASE 53b84f7 (master HEAD at start). Before (53b84f7): verify.sh --feature config RESULT: PASS, 506 tests (505 pass, 1 skipped); template held "human answers only" and no "Agent decision"; tests/template-decisions.test.js did not exist (agent-team/evidence/T-064/before.txt, before/before-config.log). After (latest code commit 19f16a7): verify.sh --feature config `dirty: no`, RESULT: PASS, 511 tests (510 pass, 1 skipped) = before + 5, brief-template tests unchanged and passing (after/after-config.log, scope.txt); guards.sh exit 0; `node --test` on the new file 5 pass 0 fail (unit-test.txt). Negative controls on 19f16a7, each FAIL unit tests and RESULT: FAIL: negative-old-stop fails c and d, negative-no-format fails a, negative-open-placeholder fails b (scratch-changes.txt and the negative-*/ logs); template clean after the last undo. Diffs: template-diff.txt (2 deleted, 4 added), featuremap-diff.txt (1 added, 0 deleted), scope.txt (only the three files, 59 lines added).
- Not verified: the behavior change itself (agents deciding instead of stopping) is not in effect and was not tested; it depends on the human's steps H1 to H7, which this build does not touch. Runs were on Windows only.
- Owner choice: the code change was committed (19f16a7) before the negative controls, because the brief's undo command `git checkout -- agent-team/tasks/_TEMPLATE.md` restores the index copy and would otherwise have dropped the uncommitted real edit; the negatives therefore ran on 19f16a7, not on a dirty tree.
- Owner choice: in the three saved negative logs, the absolute worktree path in Node's stack-trace lines was replaced by `file:///<your worktree path>/` with the Edit tool, to meet Done-when 6 (no machine path in evidence); no other log text was changed.
- Follow-ups: none.
