# T-092 handoff

- Status: BLOCKED
- What changed:
  - agent-team/evidence/T-092/proposed/scripts/verify.sh: the human's byte copy of BASE scripts/verify.sh plus the one added line from Coordinator choices, inserted with one Edit directly after the `grep -qvE` DIRTY line (new line 24). Committed in 62b6b2d.
  - agent-team/evidence/T-092/proposed.diff: `git -C <wt> diff --no-index` and `--numstat` of BASE scripts/verify.sh against the proposed file. Numstat `1	0`. Committed in 62b6b2d.
  - agent-team/evidence/T-092/scratch-runs.txt: step a of Done-when 4 (label base-template, `dirty: no`, `RESULT: PASS`) and where step b stopped.
  - agent-team/evidence/T-092/handoff.md: this file, replacing the earlier BLOCKED handoff.
- BASE: 4a0d7f1.
- Latest code commit: c6f8d47 (printed by `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"`; it is the merge of origin/master 4a0d7f1 into the branch. This branch changes only agent-team/).
- Evidence: before (fc06b70, `./scripts/verify.sh T-092 --feature config --label before` printed `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/before/before-config.log) → after: not run. Scratch step a on BASE's verify.sh with the template edited: `dirty: no`, `RESULT: PASS` (reproduces the BACKLOG report). Paths: agent-team/evidence/T-092/precheck.txt, before/, proposed.diff, proposed/scripts/verify.sh, scratch-runs.txt.

### Done-when 3
- Done. The byte copy was already in place (human decision 2026-12-24, "T-092 copy done, set it ready"). Before the Edit, `git -C <wt> diff --no-index --numstat scripts/verify.sh agent-team/evidence/T-092/proposed/scripts/verify.sh` printed nothing. After the single Edit it printed `1	0	{scripts => agent-team/evidence/T-092/proposed/scripts}/verify.sh`. The committed blobs give the same numstat (`git -C <wt> diff --numstat HEAD:scripts/verify.sh HEAD:agent-team/evidence/T-092/proposed/scripts/verify.sh`). The proposed file's blob is 3b71315; BASE's is 156845d.

### Cause of the stop
- Files read: <product>/scripts/bash-guard-lib.mjs lines 238-244 (the main checkout's copy, which the PreToolUse hook runs) and .claude/settings.json lines 12-24.
- Done-when 4b: after one Edit inserted the added line into <scratch>/scripts/verify.sh, the listed check `git -C <scratch> diff --no-index scripts/verify.sh <wt>/agent-team/evidence/T-092/proposed/scripts/verify.sh` was refused before it ran, with this text (the main checkout's absolute path written as <product>, per Done-when 9):
  `PreToolUse:Bash hook error: [node <product>/scripts/bash-guard.mjs || exit 2]: bash-guard: --no-index with an absolute or .. path (G11)`
- bash-guard-lib.mjs line 241 refuses `--no-index` when any non-option argument is an absolute path or holds a `..` segment. The proposed file lives in <wt>, a different worktree from <scratch>, so any path to it from <scratch> is absolute or uses `..`. No form of this check can pass the hook.
- Per the Stop rule (a listed command refused) and the coordinator's instruction, I stopped and did not try another way. The scratch commit and steps 4c to 4h, and Done-when 5 to 9 and 11, were not run.

### State left behind
- <scratch> (detached at 4a0d7f1) is left in place, not removed, so the work can resume there. Its only change is the uncommitted one-line Edit to scripts/verify.sh, plus the untracked base-template log folder under agent-team/evidence/T-092-scratch/. agent-team/tasks/_TEMPLATE.md there was restored with `git -C <scratch> checkout -- agent-team/tasks/_TEMPLATE.md`.
- Agent decision, night shift 2026-12-24 (owner): kept the scratch worktree after the stop and did not remove it, because removing it cannot be undone and resuming needs it; it holds a changed verify.sh only at the scratch path the brief allows.

- Not verified: Done-when 4b's byte match of the scratch verify.sh against the proposed file, 4c to 4h, 5 (probes), 6 (self-check, guards on the committed evidence), 7 (feature-map-line.txt), 8 (apply-steps.txt), 9 (scope-check.txt), 11 (after run). Nothing is live until the human copies the file in, and the owner did not run the real file in place.
- Follow-ups: bash-guard G11 blocks every cross-worktree `git diff --no-index`, so the scratch check of Done-when 4b (and the same step in any later route A brief that compares <scratch> to <wt>) cannot run through the hook.
- BLOCKED: the human needs to choose one. (a) Change Done-when 4b's check to compare blob hashes instead: `git -C <scratch> hash-object scripts/verify.sh` must print the same hash as `git -C <wt> hash-object agent-team/evidence/T-092/proposed/scripts/verify.sh` (expected 3b71315...); hash-object is in the hook's WITH_C set and allowed by .claude/settings.json line 24, but it is not listed in this brief, so it needs the brief change; then set READY again and the owner resumes at that check in the existing <scratch>. (b) Change the hook's G11 rule to allow a `--no-index` path inside the workspace's .worktrees/product-a/ folder (scripts/bash-guard-lib.mjs is protected; route A). Recommended: (a).
