## Handoff
- Status: PARTIAL (resumed 2026-12-10; this file is written before the reruns and is replaced with their results)
- What changed:
  - scripts/smoke.mjs: the rmSync of the browser profile in the top-level finally is wrapped in try / catch; on a throw it sets code = 1 and writes one stderr line `smoke: browser profile folder <base name> not removed (<error code>)`, then the result file and screenshots are written as before (fix commit fdfccc9).
- Evidence: fix commit fdfccc9; latest code commit aa2d4a3 (the human's merge of origin/master 6f39005 into the branch). Reruns of Done-when 2 and 6 on aa2d4a3 follow with the labels before-2, after-2 and after-all-2.
- Not verified: the reruns have not been made yet.
- Follow-ups: none yet.
- Decisions: see the brief's Decisions section; this handoff adds no decision of its own.
