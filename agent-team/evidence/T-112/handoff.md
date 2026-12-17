# T-112 Handoff

- Status: DONE
- What changed:
  - agent-team/FEATURE_MAP.md: the T-069 sentence added at the end of the "Fixed-clock captures (T-027)" entry, directly after "naming the capture (T-068).", with one space before it (C1); no other text changed.
  - agent-team/evidence/T-112/precheck.txt: Done-when 1 prechecks on BASE.
  - agent-team/evidence/T-112/before/: before run of verify.sh (config).
  - agent-team/evidence/T-112/text-check.txt: Done-when 2 Grep results.
  - agent-team/evidence/T-112/after/: after run of verify.sh (config).
  - agent-team/evidence/T-112/guards-after.txt: guards.sh result on the final code state.
  - agent-team/evidence/T-112/scope.txt: Done-when 3 diff --numstat and FEATURE_MAP diff.
  - agent-team/evidence/T-112/handoff.md: this file.
- BASE: 60976c92de1ea1e3bb5f357a364d4db0185bd0e3 (origin/master, merge of pull request #107, T-109).
- Latest code commit: f52000b (the commit `git log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"` prints; this branch changes only agent-team/ files, C4).
- Evidence: before (60976c9, verify.sh T-112 --feature config: dirty: no, PASS guards, PASS lint, PASS unit tests, RESULT: PASS; FEATURE_MAP held no "disable-accelerated") -> after (branch head, code commit f52000b, verify.sh T-112 --feature config --label after: dirty: no, PASS guards, PASS unit tests, RESULT: PASS; guards.sh exit 0; FEATURE_MAP line 117 holds the sentence once, at the end of the entry). Paths: agent-team/evidence/T-112/precheck.txt, before/before-config.log, text-check.txt, after/after-config.log, guards-after.txt, scope.txt.
- Not verified: the browser smoke behaviour the sentence describes (5 of 45 vs 0 of 45 blank captures) was not re-measured; the sentence is copied word for word from agent-team/evidence/T-069/feature-map-line.txt and the flag was confirmed at scripts/smoke.mjs line 62. The handoff test in the unit tests skips for T-112 because the brief's Handoff on the branch is still the placeholder, so the commit named above was checked only with the git log command, not by scripts/handoff-check.mjs.
- Follow-ups: none for BACKLOG. For the main session at close: the REPEATS "smoke capture blank" mark and closing BACKLOG line 179, as the brief's "For the main session (at close)" says (C2).
- Agent decision (2026-12-17, T-112): the Handoff is saved as agent-team/evidence/T-112/handoff.md and the brief is not edited, as the main session instructed; agent-team/tasks/T-112.md is therefore not in the branch diff, which Done-when 3 allows ("if present on the branch").
- Agent decision (2026-12-17, T-112): scope.txt is written after the after run and covers BASE..HEAD at that moment; it is committed in a last evidence-only commit, so the scope file itself is the one file its own listing cannot show.
- Commands run that are not in the brief's command list: `git -C <product folder> fetch origin` (the brief lists `git fetch origin`; the main session gave this form); `git worktree add <your worktree path> -b task/T-112-feature-map-first-capture origin/master` (absolute path instead of ../, as the main session gave it). Every other command was in the brief's list, with <your worktree path> filled in. No push was made (the main session pushes).
