# T-072 handoff

Resumed run, night shift 2026-12-13. The 2026-12-11 and 2026-12-12 runs stopped BLOCKED (Write and Edit drop the single space on BASE guards.sh lines 14 and 25; then the checkout-index command was refused). The human answered on 2026-12-13 with option (1) and allowed the command. This run ran it first, as listed, and it worked.

- Status: DONE
- What changed:
  - agent-team/evidence/T-072/proposed/scripts/guards.sh: the replacement for scripts/guards.sh for the human to copy in. Made with the listed checkout-index command (BASE bytes, space-only lines 14 and 25 kept), then six lines inserted after BASE line 20 with one Edit: an empty promise catch check over .js and .mjs in src/, scripts/, tests/ and sim/, printing `GUARD FAIL [no-silent-catch]: A promise catch must not be empty; handle the error, log it with src/log.js in src/, or write it to stderr elsewhere`.
  - agent-team/evidence/T-072/proposed.diff: Done-when 3, diff and numstat against BASE (`6 0`).
  - agent-team/evidence/T-072/scratch-runs.txt: Done-when 4a to 4e, every command and its output.
  - agent-team/evidence/T-072/scratch-clean-config.log, scratch-planted-config.log: labelled excerpts of the scratch verify.sh logs (per-test lines left out).
  - agent-team/evidence/T-072/self-check.txt: Done-when 5.
  - agent-team/evidence/T-072/feature-map-line.txt: Done-when 6, the new FEATURE_MAP section 9 line for the coordinator.
  - agent-team/evidence/T-072/apply-steps.txt: Done-when 7, the human's copy-in steps.
  - agent-team/evidence/T-072/scope-check.txt: Done-when 8.
  - agent-team/evidence/T-072/report.txt: before and after runs. after/after-config.log and after/config.json: the after run.
  - agent-team/evidence/T-072/handoff.md: this handoff, which replaces the 2026-12-12 one.
  - Unchanged from earlier runs: precheck.txt (Done-when 1), before/before-config.log, before/config.json.
- Evidence: before (commit 9cebf7d, `./scripts/verify.sh T-072 --feature config --label before`: dirty: no, PASS guards, RESULT: PASS; tests 569, pass 568, fail 0, skipped 1; before/before-config.log) → after (commit 01c019b, `./scripts/verify.sh T-072 --feature config --label after`: dirty: no, PASS guards, PASS lint, RESULT: PASS; tests 569, pass 568, fail 0, skipped 1; after/after-config.log). Scratch (BASE plus the proposed guards.sh, scratch-runs.txt): clean run guards silent, exit 0, verify RESULT: PASS; with fixtures guards exits 1 and the new header lists exactly H1 to H9 in each of the four fixture files (36 lines) and no P line, line 19's header lists only src H5 and H6, verify prints FAIL guards, PASS lint, RESULT: FAIL; negative control with BASE guards lists only line 19's header with src H5 and H6. BASE is 9cebf7d (scripts/guards.sh is unchanged between 9cebf7d and origin/master f6a60d5, per the main session). Latest code commit on the branch (`git log -1 --format=%h task/T-072-empty-promise-catch -- . ":(exclude)agent-team"`): d5e02f1. That is a master commit, because the branch changes only agent-team/.
- Not verified: nothing is live until the human copies the proposed file over scripts/guards.sh. The owner did not do the full run with the real file in place (`./scripts/verify.sh T-072-applied --feature all` in apply-steps.txt), and no browser feature was run. The proposed check was proven only in the removed scratch worktree with `--feature config`. L1 (a two-line handler) and L2 (`.then(ok, () => {})`) were checked and are not reported. The other known limits in feature-map-line.txt follow from how the pattern reads and were not each run. The after verify.sh run was on commit 01c019b. The last commit adds only evidence under agent-team/evidence/T-072/ (this handoff, report.txt, scope-check.txt, after/), so the code it checked is the same. The stale-handoff unit test was skipped ("handoff not filled in"), because this branch carries the BASE copy of the brief.
- Follow-ups: none new. Process notes:
  - Owner choice: in the scratch worktree the proposed content was put over scripts/guards.sh with Edit (the same six-line insertion), not with Write, because Write drops the space on lines 14 and 25. Step 4a's `diff --no-index` printed nothing, which proves the result is byte-identical.
  - agent-team/evidence/T-072/ws-probe.txt from the 2026-12-11 run is still untracked and is not committed, as instructed.
