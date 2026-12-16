# T-080 handoff

Night shift 2026-12-14, unattended. BASE 5b77b2f (origin/master after `git fetch origin`). Branch task/T-080-named-test-log in .worktrees/product-a/T-080. Not pushed, no pull request.

- Status: BLOCKED (the deliverable and its scratch proof are complete; Done-when 2 and 11 cannot reach RESULT: PASS on this branch, see below)
- What changed (all under agent-team/evidence/T-080/; nothing outside agent-team/ changed):
  - proposed/scripts/verify.sh: the replacement for scripts/verify.sh for the human to copy in. Made with the listed checkout-index command (BASE bytes, whitespace-only lines kept), then 16 lines inserted with Edit: `TEST=; TESTN=0`, a `--test)` case arm, and a 14-line block after the `unit tests` check. 16 added, 0 deleted.
  - proposed.diff: Done-when 3, diff and numstat against BASE (`16 0`).
  - precheck.txt: Done-when 1.
  - before/before-config.log, before/config.json: the before run.
  - scratch-runs.txt: Done-when 4a to 4h, every command and its terminal output, Grep and Glob results.
  - scratch-logs/named-pass-test-flash-rate.log, named-fail-test-named.log, case-upper-test-FLASH-RATE.log: full copies of the three named logs from the scratch worktree (line 1 added).
  - probes.txt: Done-when 5.
  - self-check.txt: Done-when 6.
  - feature-map-line.txt: Done-when 7 (the output-folders line is line 110 on BASE, not 105).
  - apply-steps.txt: Done-when 8.
  - report.txt, after/after-config.log, after/config.json: before and after runs.
  - scope-check.txt: Done-when 9.
  - handoff.md: this handoff.
- Evidence: before (commit 5b77b2f, `./scripts/verify.sh T-080 --feature config --label before`: dirty: no, PASS guards, PASS lint, FAIL unit tests, RESULT: FAIL; tests 569, pass 568, fail 1; before/before-config.log) → after (commit 07f74ff, `./scripts/verify.sh T-080 --feature config --label after`: dirty: no, PASS guards, PASS lint, FAIL unit tests, RESULT: FAIL; tests 569, pass 568, fail 1; after/after-config.log). In both the one failure is the stale-handoff test: "Handoff does not name f9c38b2; latest code commit is f9c38b2 (Updates needed for automation)", because the BASE copy of agent-team/tasks/T-080.md has the Handoff text "(not run: blocked by reading before an owner was started; night shift 2026-12-11)" (read: scripts/handoff-check.mjs lines 98-120, tests/handoff-check.test.js lines 589-596, agent-team/tasks/T-080.md lines 240-241). Scratch proof (BASE plus the proposed verify.sh, detached, so that test skips: tests 569, pass 568, fail 0, skipped 1): 4b `--test tests/flash-rate.test.js` gives PASS named test directly after PASS unit tests, RESULT: PASS, a named log whose lines 1-2 equal the run log's and line 3 is `command: node --test tests/flash-rate.test.js`, tests 8 / pass 8 / fail 0 (8 flash-rate tests in the before log, lines 139-146); 4c the evidence-folder probe gives FAIL named test, PASS unit tests, RESULT: FAIL, named log with 1 pass and 1 fail; 4d all 19 refused values give `FAIL named test (path not allowed)`, no value printed, no named log; 4e `tests/FLASH-RATE.test.js` is ACCEPTED (known limit); 4f no option gives the BASE step list and files; 4g BASE verify.sh with `--test` writes no named line or log; 4h scratch worktree removed. Latest code commit on the branch (`git -C <wt> log -1 --format=%h -- . ":(exclude)agent-team"`): f9c38b2, a master commit, because the branch changes only agent-team/.
- Not verified: nothing is live until the human copies proposed/scripts/verify.sh over scripts/verify.sh; the owner did not do the full run with the real file in place (`./scripts/verify.sh T-080-applied --feature all` in apply-steps.txt). Only `--feature config` was run, on Windows only; node --version not recorded. Links and junctions not probed (no safe command on the allow list). rej-15 (another task's folder) used a folder that does not exist, so the run alone does not show which rule refused it. The scratch run logs were not copied in full (each is ~592 lines of unit-test output); scratch-runs.txt holds their terminal output and the Grep and Glob results instead, and only the three named logs are full copies. proposed.diff and the copied failing-test log were saved with Write, which may drop trailing spaces on context lines (the proposed file itself was made with checkout-index and Edit, and the scratch diff against it printed nothing). The after run is on 07f74ff; the later commit adds only report.txt, handoff.md, scope-check.txt and after/.
- Follow-ups: none for BACKLOG. Process note for the main session: the brief's own Handoff text on master ("(not run: ...)") makes the stale-handoff unit test fail on this task branch, so Done-when 2 and 11 cannot print RESULT: PASS unless that Handoff names f9c38b2 (or is set back to "(owner fills in)") in the copy on this branch.
- Owner choices:
  - Owner choice: the part rule spells out the ASCII letters instead of A-Z ranges or [:alnum:], so no locale can widen the set.
  - Owner choice: the <TASK> part of the evidence form must pass the part rule too, and is compared as a literal prefix string.
  - Owner choice: the -f and -L tests run only on a value that passed the text rules, so a refused value is never handed to the file system (for example a UNC path).
  - Owner choice: in the scratch worktree the proposed content was put over scripts/verify.sh with the same three Edit insertions (not Write, which drops the single space on BASE whitespace-only lines), as T-072 did; the 4a diff printed nothing.
  - Owner choice: `git fetch origin` was run before cutting the branch from origin/master, as the main session instructed; it is not in the brief's command list.
- Human decisions relied on (quoted from the brief):
  - Decided by human in session, 2026-12-11: "approve T-072 to T-093"
  - Decided by human in session, 2026-12-11: "T-072/T-080: a, T-061: a, T-093 first"
  - Decided by human in session, 2026-12-14: "yes, fix the T-080 and T-092 depends on lines"

BLOCKED: Done-when 2 and 11 need `RESULT: PASS`, but the stale-handoff unit test fails on this branch because agent-team/tasks/T-080.md (BASE copy) has a filled-in Handoff that does not name f9c38b2. The owner may not edit the brief. Needed: the human or main session either (a) puts a Handoff naming f9c38b2 into agent-team/tasks/T-080.md on task/T-080-named-test-log (or lets the owner do it) and reruns the after run, or (b) accepts the before and after runs with that one failure as meeting Done-when 2 and 11, as was done for T-061.
