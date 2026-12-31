# T-092 handoff

- Status: DONE
- What changed (all on task/T-092-dirty-template, all under agent-team/evidence/T-092/; no file outside agent-team/ changed):
  - proposed/scripts/verify.sh: the complete replacement for scripts/verify.sh. It is the human's byte copy of BASE's file plus one added line, directly after the `grep -qvE` DIRTY line (new line 24): `[ "$DIRTY" = no ] && grep -qE '^.. agent-team/tasks/_TEMPLATE\.md$' <<< "$STATUS" && DIRTY=yes`. Blob 3b71315; committed in 62b6b2d.
  - proposed.diff: `diff --no-index` and `--numstat` of BASE scripts/verify.sh against the proposed file; numstat `1	0` (62b6b2d).
  - precheck.txt: Done-when 1 (BASE, verify.sh lines 21, 22, 23, 25 and 49, the unit tests that read agent-team/ files, the deny rule) (fc06b70).
  - before/: the before run on fc06b70 (`dirty: no`, `RESULT: PASS`).
  - scratch-runs.txt: Done-when 4 steps a to h and the two Done-when 5 probe runs, each with probe, status and the commit, dirty and RESULT lines.
  - probes.txt: Done-when 5 path-filter probes for the security reviewer.
  - self-check.txt: Done-when 6 (guards exit 0, only the shebang starts with `#`, the added line uses only `[`, grep, a here-string and an assignment).
  - feature-map-line.txt: Done-when 7, the new FEATURE_MAP "verify.sh log header (T-036)" line (line 107 on BASE) with the (T-092) sentence and the known limit.
  - apply-steps.txt: Done-when 8, the human's copy-in steps with exact commands.
  - scope-check.txt: Done-when 9.
  - after/: Done-when 11 after run.
  - handoff.md: this file.
- BASE: 4a0d7f1 (origin/master, holds T-080's applied verify.sh at 17c15bc).
- Latest code commit: c6f8d47, printed by `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"`. It is the merge of origin/master 4a0d7f1 into the branch, since this branch changes only agent-team/.
- Evidence: before (fc06b70, `./scripts/verify.sh T-092 --feature config --label before` printed `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/before/before-config.log) → after (f0bdd34, the commit that first holds this handoff: `./scripts/verify.sh T-092 --feature config --label after` printed `commit: f0bdd34  branch: task/T-092-dirty-template`, `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/after/after-config.log; `./scripts/guards.sh` on f0bdd34 printed nothing and exited 0). The next commit adds only after/ and this line. Scratch proof in a detached worktree from BASE (agent-team/evidence/T-092/scratch-runs.txt):
  - a. base-template (BASE verify.sh, template edited): `dirty: no`, `RESULT: PASS`. Reproduces the BACKLOG report.
  - b. hash check: `git -C <scratch> hash-object scripts/verify.sh` and `git -C <wt> hash-object agent-team/evidence/T-092/proposed/scripts/verify.sh` both printed 3b713158b89109abcccf4feb502ea3201a3d64da; scratch commit 1bdae1a, `1 file changed, 1 insertion(+)`.
  - c. clean: `dirty: no`, `RESULT: PASS`.
  - d. template-edit (unstaged): `dirty: yes`, `RESULT: PASS`.
  - e. backlog-edit: `dirty: no`, `RESULT: PASS`.
  - f. near-miss (_TEMPLATE.md.bak, _TEMPLATExmd): `dirty: no`, `RESULT: PASS`.
  - Done-when 5 probe-encoded (tasks%2F_TEMPLATE.md, tasks%5C_TEMPLATE.md) and probe-shortname (_TEMPL~9.MD): both `dirty: no`, `RESULT: PASS`.
  - g. template-staged: `dirty: yes`, `RESULT: PASS`.
  - h. scratch removed with `git worktree remove --force <scratch>`; `git worktree list` no longer shows it.
- Nothing is live until the human copies agent-team/evidence/T-092/proposed/scripts/verify.sh over scripts/verify.sh (apply-steps.txt). The owner did not run the real file in place: the proposed file ran only as scripts/verify.sh inside the detached scratch worktree, which is now removed.

### Agent decisions
- Agent decision, 2026-12-24: after the scratch commit in step b, `git -C <scratch> status --short` printed `?? agent-team/evidence/T-092-scratch/`, not nothing as the brief says. Options: (1) record it as it is and go on; (2) stop BLOCKED; (3) delete the folder. Why: (1); it is the untracked log folder of step a's run, the coordinator's instruction said to record it and not delete it, it is under agent-team/ so BASE line 23 ignores it, and scripts/verify.sh no longer showed, which is what the check is for. Undo: none needed; the folder went away with the scratch removal in step h.
- Agent decision, 2026-12-24: for Done-when 5, I probed encoded separators with files placed directly in agent-team/ (tasks%2F_TEMPLATE.md, tasks%5C_TEMPLATE.md) and the 8.3 shape with _TEMPL~9.MD, and did not write the template's own short name, a `::$DATA` name or a named stream. Options: (1) as done; (2) also write the template's short name and stream names; (3) put the encoded files at the repo root. Why: (1); names in agent-team/ test only the new line (at the root BASE line 23 would print `dirty: yes` whatever the new line does), and the short name and `::$DATA` open the tracked template itself, so writing them is just a template edit outside the planned steps. Undo: the probe files were only in <scratch>, which is removed.
- Agent decision, 2026-12-24: scope-check.txt measures BASE..6b08d98 and states that the later commits add only self-check.txt, scope-check.txt, handoff.md and after/ under agent-team/evidence/T-092/. Options: (1) as done; (2) one more commit after the after run only to redo the scope check. Why: (1); a file cannot name the commit that holds it, and the brief puts the after run after the handoff. Undo: a reviewer can run `git -C <wt> diff --stat 4a0d7f1` on the final head.
- Agent decision, 2026-12-24: feature-map-line.txt uses the line's BASE number 107, not the brief's 101, and lists the known-limit files from precheck.txt by name. Options: (1) as done; (2) keep the number 101. Why: (1); the line moved on BASE 4a0d7f1, and Done-when 7 asks for the files listed in precheck.txt. Undo: the coordinator edits the text before putting it into FEATURE_MAP.

- Not verified:
  - The proposed file run as the real scripts/verify.sh in a real checkout, and with `--feature all` (only `--feature config` ran, in <scratch>). The human's apply steps do this.
  - core.ignorecase of the clone and the template's real 8.3 short name (probes.txt states the reasoning; git config and dir /x are not listed commands).
  - Links (no allowed command makes one), Linux, macOS and CI.
  - The node version (the before log does not print it).
- Follow-ups:
  - Route A briefs that check a scratch copy against <wt> should use `hash-object` from the start; bash-guard G11 refuses every cross-worktree `git diff --no-index` (as this task found at 4b).
  - After the human applies the file: the coordinator puts feature-map-line.txt into FEATURE_MAP and closes BACKLOG line 186.
  - Known limit, from precheck.txt (corrected in fix round 1): the unit tests' whole-tree scans (tests/conflict-markers.test.js, tests/home-paths.test.js) read every file under agent-team/; tests/child-process.test.js, tests/no-comments.test.js and tests/evidence-deletes.test.js read files under agent-team/evidence/; tests/semgrepignore-check.test.js checks every file name; tests/brief-approval.test.js, tests/handoff-check.test.js and tests/bash-guard.test.js read single agent-team/ files. So every agent-team/ change other than _TEMPLATE.md can change a unit-test result and is still not counted by the `dirty:` line.
  - The brief's Context line "Every other agent-team/ text in tests/ is a fixture path" is wrong (child-process.test.js and handoff-check.test.js read the checkout); the coordinator may want to correct it at the close.

## Fix round 1 (2026-12-24, review of 33c9ebe: CHANGES NEEDED, issues 1 and 3; security review approved)

- Status: DONE
- What changed (evidence only; proposed/scripts/verify.sh is unchanged, blob 3b71315):
  - precheck.txt section 2: the list of agent-team/ reads by unit tests was a closed list of four single-file reads. It now lists, each checked with Grep and Read on BASE 4a0d7f1's tests/ and scripts/ in <wt>: (i) the whole-tree scans that read every file under agent-team/ (conflict-markers.test.js:203-206 through scripts/conflict-markers.mjs:40-61; home-paths.test.js:196-199 through scripts/home-paths.mjs:148-177); (ii) the scans of agent-team/evidence/ (child-process.test.js:206-227, no-comments.test.js:210-213, evidence-deletes.test.js:144-146); (iii) semgrepignore-check.test.js:35-38, which walks every folder but reads only file names under agent-team/; (iv) the single reads (brief-approval, handoff-check:589-596, bash-guard:13, evidence-deletes:133, home-paths:280-281); (v) what was checked and is not an agent-team/ read. It says the first version was wrong to call child-process.test.js and handoff-check.test.js fixture-only.
  - feature-map-line.txt: the (T-092) sentence now says the whole-tree scans read every file under agent-team/, names the scanning tests, and says every agent-team/ change other than _TEMPLATE.md is a known limit.
  - handoff.md: Follow-ups line 45 reworded the same way, a follow-up added about the brief's Context line, and this part added. The round 1 text above is otherwise kept.
  - scope-check.txt: redone for the range BASE 4a0d7f1 to the fix round 1 commit; the line that quoted the search words (review issue 3) now describes them without writing them out.
  - after-fix1/: Done-when 11 after run on the fix round 1 commit.
- What I found beyond the review:
  - tests/hidden-code.test.js:92-95 is a whole-folder scan, but scripts/hidden-code.mjs scans only scripts/, tests/, src/ and sim/ (TOPS, line 10), so it reads no agent-team/ file. It is recorded under (v) and not counted as an agent-team/ read.
  - tests/semgrepignore-check.test.js reads only the root .semgrepignore; under agent-team/ it sees only names (a file named .semgrepignore in any case is flagged), so it is recorded as a name scan, not a content read.
  - The review gave conflict-markers.test.js:203 for the checkTree(ROOT) call; the call is on line 204, inside the test that starts on line 203.
  - tests/child-process.test.js:207 (the scripts/ and tests/ test) also runs checkTree(ROOT), which walks agent-team/evidence/ too; only its findings in scripts/ and tests/ are asserted.
- Agent decision, 2026-12-24: precheck.txt section 2 was rewritten in place (with a "Corrected in fix round 1" note), not kept as it was with a new section added beside it. Options: (1) rewrite in place with the note; (2) keep the wrong list and add a corrected list after it. Why: (1); the coordinator asked to correct section 2, and one list avoids a reader taking the wrong one; git history keeps the first version (fc06b70). Undo: `git -C <wt> show fc06b70:agent-team/evidence/T-092/precheck.txt` gives the old text.
- Agent decision, 2026-12-24: the (T-092) sentence names the test files and not each agent-team/ file they read. Options: (1) name the tests, with precheck.txt holding the details; (2) list every file and folder. Why: (1); the scans read every agent-team/ file, so a list of files would just be the whole folder, and the test names are what someone needs to find the reads. Undo: the coordinator can widen the sentence before putting it into FEATURE_MAP.
- BASE: 4a0d7f1.
- Latest code commit: c6f8d47 (printed by `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"` after the fix round 1 commit; the branch still changes only agent-team/).
- Evidence: before (fc06b70, `dirty: no`, `RESULT: PASS`, before/before-config.log) → after fix round 1 (294cfbe, the fix round 1 commit: `./scripts/verify.sh T-092 --feature config --label after-fix1` printed `commit: 294cfbe  branch: task/T-092-dirty-template`, `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/after-fix1/after-fix1-config.log; `./scripts/guards.sh` on 294cfbe printed nothing and exited 0). The next commit adds only after-fix1/ and this line.
- Done-when 9 path check: with every fix round 1 file written (before the commit), a case-insensitive Grep of agent-team/evidence/T-092/ for the three Done-when 9 search words and the machine's user folder name found no match; scope-check.txt no longer writes the search words out (review issue 3).
- Not verified: the same as round 1. No scratch run was redone, because the proposed file did not change and the scratch worktree is gone (as the coordinator said).
- Follow-ups: none new beyond the two reworded and added above.
