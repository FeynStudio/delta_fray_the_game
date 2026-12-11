## Handoff
- Status: PARTIAL (written into the brief's Handoff before the after-3 and after-all-3 runs; replaced with their results)
- What changed:
  - scripts/smoke.mjs: the rmSync of the browser profile in the top-level finally is wrapped in try / catch; on a throw it sets code = 1 and writes one stderr line `smoke: browser profile folder <base name> not removed (<error code>)`, then the result file and screenshots are written as before (6 lines added, 1 removed, no import change). Fix commit fdfccc9; unchanged since.
  - agent-team/tasks/T-061.md: the Handoff section only.
- Evidence: original BASE f4f568d; fix commit fdfccc9; latest code commit aa2d4a3 (the human's merge of origin/master 6f39005 into the branch). Runs after-3 and after-all-3 follow.
- Not verified: the after-3 and after-all-3 runs have not been made yet.
- Follow-ups: none yet.
- Decisions: see the brief's Decisions section; this handoff adds no decision of its own.
