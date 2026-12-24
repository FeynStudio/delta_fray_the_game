# T-092 handoff

- Status: BLOCKED
- What changed:
  - agent-team/evidence/T-092/handoff.md: this file, replacing the earlier BLOCKED handoff.
  - Nothing else in this run. Done-when 1 (precheck.txt, commit fc06b70) and Done-when 2 (before/before-config.log, commit 82b92b9) are unchanged from the night shift of 2026-12-24. No proposed verify.sh committed, no scratch worktree made, no code change.
- BASE: 4a0d7f1.
- Latest code commit: c6f8d47 (printed by `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"`; it is the merge of origin/master 4a0d7f1 into the branch. This branch changes only agent-team/).
- Evidence: before (fc06b70, `./scripts/verify.sh T-092 --feature config --label before` printed `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/before/before-config.log) → after: not run. Paths: agent-team/evidence/T-092/precheck.txt, agent-team/evidence/T-092/before/.
- Cause of the stop. Files read: <wt>/scripts/bash-guard-lib.mjs lines 18 and 193-200, and product-a/scripts/bash-guard-lib.mjs line 19 in the main checkout, which the PreToolUse hook runs.
  - The first step of Done-when 3 is the listed command `git -C <wt> checkout-index --force --prefix=agent-team/evidence/T-092/proposed/ scripts/verify.sh`. It was refused before it ran, with this text (the main checkout's absolute path written as <product>, per Done-when 9):
    `PreToolUse:Bash hook error: [node <product>/scripts/bash-guard.mjs || exit 2]: bash-guard: checkout-index is not allowed with -C (G5)`
  - The bash-guard hook (T-136, live since 2026-12-23) allows `git -C` only with the subcommands in its WITH_C set: status, diff, log, show, rev-parse, merge-base, ls-files, check-attr, hash-object, branch, worktree, add, commit, checkout, fetch, push. checkout-index is not in the set. So the hook blocks the command even though .claude/settings.json allows it and the brief lists it.
  - Per the Stop rule (a listed command refused), I stopped and did not try another way.
- Not verified: Done-when 3 to 11. No proposed file, no scratch runs, no probes, no self-check, no feature-map-line.txt, apply-steps.txt or scope-check.txt, no after run. Nothing is live, and the real file was never run in place.
- Left in <wt>, untracked and not committed: agent-team/evidence/T-092/proposed/scripts/verify.sh, the failed Write copy from the earlier run (space-only lines stripped). The checkout-index step would overwrite it once it can run.
- Follow-ups: the hook and the brief disagree. bash-guard G5 blocks `git -C <wt> checkout-index`, which the 2026-12-11 human decision set as the method for route A proposed files (T-072, T-080, T-093, now T-092). Any later route A task that makes its proposed file this way hits the same block.
- BLOCKED: the human needs to choose one. (1) Add checkout-index to the bash-guard WITH_C set, limited to `--force --prefix=agent-team/evidence/` (scripts/bash-guard-lib.mjs is protected and needs its own route A or checks change), or (2) make agent-team/evidence/T-092/proposed/scripts/verify.sh themselves with `git checkout-index --force --prefix=agent-team/evidence/T-092/proposed/ scripts/verify.sh` run in <wt>, after which the owner resumes at the Edit that inserts the added line, or (3) choose another allowed way to get BASE's exact bytes, including the 11 space-only lines and no final newline.
