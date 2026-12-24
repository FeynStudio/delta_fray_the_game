# T-120 handoff (owner, round 1)

- Status: DONE
- BASE: 1a39040e8c55d61af56650a8041d7154c1f92f94 (origin/master after git fetch origin on 2026-12-24; T-117 is on it as 024f255)
- Latest code commit: bcbc54f
- Branch: task/T-120-approval-to-brief-tag (not pushed; the main session pushes and opens the pull request)

## What changed
- agent-team/tasks/_TEMPLATE.md: one added line in ## Decisions, the C2 line `- Approved to brief by human in session, YYYY-MM-DD: "[the human's answer, word for word, when it only approves writing this brief; not a build go-ahead]"`, directly after the Decided line. Nothing else changed.
- tests/template-decisions.test.js: constants DECIDED_LINE and BRIEF_LINE, and test f (`f. the Decisions section holds the approval-to-brief tag line exactly once, directly after the Decided by human line`). Tests a to e unchanged. 9 added lines, 0 deleted.
- agent-team/evidence/T-120/proposed/tests/brief-approval.test.js: the replacement for the protected tests/brief-approval.test.js (route A). It is BASE's file with 30 lines added and 0 deleted: one DEC fixture element, constants BRIEF_LINE and BRIEF_GO, and the four C4 tests. Every BASE line, including REASON, AUTO, REQUEST, TAG, DATE, NAME, the helper functions, checkBrief and the BASE tests, is unchanged, so the set of briefs the test accepts does not change.
- agent-team/evidence/T-120/scratch/tests/brief-approval.test.js: the proposed file with only the ROOT line changed (C5), so it reads the worktree's agent-team/.
- agent-team/evidence/T-120/paste-text.txt: rule 9 for the workspace .claude/agents/coordinator.md, to go directly after rule 8 (C6).
- agent-team/evidence/T-120/feature-map-line.txt: the section 9 entry "Brief approval check (T-086, T-120)" for the coordinator to add at close (C7).
- agent-team/evidence/T-120/apply-steps.txt: the human's copy-in steps, with exact commands and an undo step.
- Other evidence: before.txt, before/, template.diff, template-tests.txt, proposed.diff, size.txt, scratch-match.txt, scratch-runs.txt, negative-controls.txt, scratch-changes.txt, scope.txt, after/.

## Evidence
- Before: commit 1a39040 (BASE), `verify.sh T-120 --feature config --label before`: dirty: no, RESULT: PASS, N = 701 unit tests (696 pass, 5 skipped, 0 fail). BASE's brief-approval test: 19 tests, 0 fail, `checked 141 briefs, 4 with Status READY`, so r = 4 (T-092, T-105, T-120, T-135, the same as the `^Status: READY` Grep). Reproduced: Grep of the template and tests/ for `Approved to brief by human in session` found nothing. The deny rule `Edit(./tests/brief-approval.test.js)` and BASE's TAG line were each found once. All in agent-team/evidence/T-120/before.txt and agent-team/evidence/T-120/before/.
- Template and test f: the six-file `node --test` run passes 72 tests, 0 fail (71 on BASE). template-decisions has 6 tests (5 on BASE), and every other file has its BASE count. In template.diff and template-tests.txt.
- Scratch run of the proposed test (after commits bcbc54f and 43926c8): 23 tests, 0 fail. The four C4 tests pass, and the real-tree test passes with r = 4. All four READY briefs pass. In scratch-runs.txt.
- Negative controls, each a scratch edit undone with `git checkout --`: neg-widen fails exactly `READY with only an approval-to-brief tag fails` and `the template's approval-to-brief line is refused as a go-ahead`. neg-unanchored fails `near variants of the approval-to-brief tag do not count`. neg-template-tag fails test f and the template test. After the last undo, `status --short` shows no tracked change. In negative-controls.txt and scratch-changes.txt.
- After: commit 5ba0d51, `verify.sh T-120 --feature config --label after`: dirty: no, RESULT: PASS, 702 unit tests (N+1; 697 pass, 5 skipped, 0 fail), test f passing. `./scripts/guards.sh` exits 0. In agent-team/evidence/T-120/after/.
- Scope: `diff --stat BASE` lists only agent-team/tasks/_TEMPLATE.md, tests/template-decisions.test.js and files under agent-team/evidence/T-120/, with 0 deletions (scope.txt).

## Not verified
- The brief-approval change is not live until the human copies the proposed file over tests/brief-approval.test.js (apply-steps.txt). Until then, verify.sh runs BASE's 19-test file, and nothing on master pins that the Approved to brief tag is refused.
- I did not run the real tests/brief-approval.test.js with the proposed code in place, because route A forbids writing that file. The proposed code was run only through the scratch copy, which differs from it only in the ROOT line.
- The coordinator rule in paste-text.txt is not applied or tested. The test reads tags, not meaning: an approval to brief copied with the Decided tag still passes (the brief's known limit).
- I did not check how verify.sh behaves after T-092's change, since its negative controls ran with `node --test`.

## Decisions
The human decisions this task rests on are in the brief's ## Decisions; I did not write a human decision line of my own. My judgment calls:
- Agent decision, 2026-12-24: kept BASE's test count as found, 19, and the scratch total as 23 (19 plus 4), instead of the brief's 18 and 22. Options: stop BLOCKED on the count, or record the real count and go on. Why: BASE's file holds 19 test() calls with 0 fail; the brief miscounted, and no Stop rule covers a count mismatch; the "plus 4" and r = 4 checks hold. Undo: none needed; the coordinator can correct the brief's numbers.
- Agent decision, 2026-12-24: did not add the handoff to agent-team/tasks/T-120.md ## Handoff on the task branch. Options: edit the brief's ## Handoff as Allowed lets me, or leave the brief untouched. Why: the main session told this run not to edit the brief and said it copies the handoff in itself; leaving the brief untouched is the more reversible choice and avoids a conflict with the bookkeeping copy. Undo: the main session pastes this file into ## Handoff.
- Agent decision, 2026-12-24: the template test in the proposed file reuses the existing decisionsSection helper to cut ## Decisions out of the template, and fills in the line with `.replace('YYYY-MM-DD', '2026-12-10').replace(/\[[^\]]*\]/, 'go ahead')`. Options: a new section helper, or reuse the existing one. Why: reusing it keeps the helper lines byte-identical and the diff to added lines only, and it reads from `## Decisions` to the next line starting `## `, as C4 asks. Undo: change those two lines in the proposed file.
- Agent decision, 2026-12-24: numbered the coordinator rule 9, placed after rule 8 and before "Report back:". Options: 8a, or 9. Why: rule 8 is the last numbered rule in the workspace coordinator.md, so 9 renumbers nothing. Undo: renumber when pasting.
- Agent decision, 2026-12-24: the `status --short` after the last undo shows one untracked file, the evidence file scratch-runs.txt, which I wrote before the controls and committed with them. No tracked file was changed. Options: rerun the controls after committing it first, or record it as is. Why: the file is evidence, not a scratch edit, and Done-when 6 is about scratch edits being undone. Undo: none needed.
- Run note: my first neg-widen edit dropped a space in TAG and was undone before the recorded run (described at the top of negative-controls.txt).

## Follow-ups
- Correct the brief's BASE test count for tests/brief-approval.test.js (19, not 18) wherever later briefs cite it (for night shift to add to BACKLOG.md if wanted).
- After the human copies the file in: paste rule 9 into coordinator.md, add feature-map-line.txt to FEATURE_MAP section 9, and close BACKLOG line 94 (in apply-steps.txt).
