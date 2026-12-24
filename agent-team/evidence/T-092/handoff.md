# T-092 handoff

- Status: BLOCKED
- What changed:
  - agent-team/evidence/T-092/precheck.txt: new, Done-when 1 results (BASE hash, verify.sh lines at their new numbers, the agent-team/ reads by unit tests, the settings deny entry).
  - agent-team/evidence/T-092/handoff.md: this file, written over the BLOCKED handoff of 2026-12-20.
  - No proposed verify.sh, no scratch worktree, no verify.sh run, no code change.
- Evidence: BASE 4a0d7f1 (origin/master, full 4a0d7f1677bf9573542f0dcc6cd0b97b509f194d; it holds T-080's applied verify.sh, 17c15bc). Merge commit: c6f8d47 (the human's merge of origin/master 4a0d7f1 into this branch). Latest code commit: `git -C <wt> log -1 --format=%h -- . ":(exclude)agent-team"` prints 70fe1f0 (a master commit, "Applying T-091-apply-2", reached through the merge c6f8d47; plain path-limited log skips the merge because it is TREESAME to a parent outside agent-team/). With `--first-parent` the same command prints c6f8d47, the merge commit. The handoff check should be read against whichever form it uses; both are master content, since this branch changes only agent-team/. Before: not run (Done-when 1 stop comes first). After: not run. Paths: agent-team/evidence/T-092/precheck.txt.
- Cause of the stop (files read: <wt>/scripts/verify.sh, <wt>/.claude/settings.json, <wt>/tests/brief-approval.test.js, tests/bash-guard.test.js, tests/evidence-deletes.test.js, tests/home-paths.test.js lines 270-284, scripts/home-paths.mjs lines 26-28, tests/no-comments.test.js lines 195-209, plus a Grep of tests/ for agent-team, readFileSync and readdirSync):
  - verify.sh part passes: the Context lines moved (19, 20, 21, 23, 47 are now 21, 22, 23, 25, 49) and their text is unchanged; Edit(./scripts/verify.sh) is denied in .claude/settings.json line 34.
  - The tests part fails. On BASE, unit tests read these agent-team/ files from the checkout besides _TEMPLATE.md:
    - tests/brief-approval.test.js:8-9, 170-172: agent-team/DECISIONS.md and every agent-team/tasks/*.md brief (T-086, c848419, 2026-12-13).
    - tests/bash-guard.test.js:13, 32: agent-team/evidence/T-077/commands.probe.mjs (T-083, 67a63de, 2026-12-12).
    - tests/evidence-deletes.test.js:22, 133: agent-team/evidence/T-060/scratch/serve.test.js (T-090, fffe570, 2026-12-17).
    - tests/home-paths.test.js:276-282: every file in KNOWN_WORKSPACE_FILES (scripts/home-paths.mjs:26, agent-team/evidence/**/*.txt).
  - _TEMPLATE.md is now read by six test files, not five; the sixth is tests/template-process-rules.test.js:8 (T-101).
  - The brief's Stop rule says: "Done-when 1 finds ... tests reading an agent-team/ file other than _TEMPLATE.md: stop BLOCKED with what you found." So the owner stopped.
- Not verified: Done-when 2 to 11. Nothing was built or run. I did not check whether a wider pattern (for example agent-team/tasks/, agent-team/DECISIONS.md and the named evidence files) would still fit in 3 added lines.
- Follow-ups: the coordinator rewrites T-092's Coordinator choices and Done-when 1 for the current set of agent-team/ files that unit tests read (listed above and in precheck.txt), or the human narrows the Goal to _TEMPLATE.md only.
- BLOCKED: need a human or coordinator decision on scope. The fixed one-path list in the brief (agent-team/tasks/_TEMPLATE.md) no longer covers "agent-team/ files that unit tests read" (DECISIONS.md 2026-12-10 item 5). Unit tests on BASE 4a0d7f1 also read agent-team/DECISIONS.md, every agent-team/tasks/*.md, agent-team/evidence/T-077/commands.probe.mjs, agent-team/evidence/T-060/scratch/serve.test.js and the KNOWN_WORKSPACE_FILES evidence files. Choose one: (a) keep the _TEMPLATE.md-only line and accept the wider gap as a known limit, and change Done-when 1 and the Stop rule to allow it; or (b) widen the list and rebrief (the 3-line cap and the probes in Done-when 4 and 5 would need to change too).
