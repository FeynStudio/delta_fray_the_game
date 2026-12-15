## Handoff
- Status: BLOCKED
- What changed:
  - scripts/smoke.mjs: the rmSync of the browser profile in the top-level finally is wrapped in try / catch; on a throw it sets code = 1 and writes one stderr line `smoke: browser profile folder <base name> not removed (<error code>)`, then the result file and screenshots are written as before (6 lines added, 1 removed, no import change). Fix commit fdfccc9; unchanged since.
  - agent-team/tasks/T-061.md: the Handoff section only (this text).
  - agent-team/evidence/T-061/: precheck.txt, before-gaps.txt, smoke-diff.txt, scratch-changes.txt, negative-after.txt, feature-map-line.txt, leftover-counts.txt, scope-check.txt, handoff.md, and the verify.sh folders before/, negative-after/, after/, before-2/, after-all-2/, after-3/, after-all-3/.
- Evidence: original BASE f4f568d; current master 6f39005; fix commit fdfccc9; latest code commit aa2d4a3 (the human's merge of origin/master 6f39005 into the branch; `git log -1 --format=%h -- . ":(exclude)agent-team"` prints aa2d4a3). Final runs on 9309873 (aa2d4a3 plus agent-team-only commits).
  - before (f4f568d, `--label before`): RESULT: FAIL, dirty: no; all four turns steps PASS; guards and unit tests failed only on the home-path guard from two master briefs, since fixed on master. Log: before/before-turns.log.
  - gap by reading (no negative run on BASE): before-gaps.txt.
  - negative-after (fdfccc9 plus the scratch throw, `--label negative-after`, not redone): one line `smoke: browser profile folder galaxy-smoke-OcwjF0 not removed (EPERM)`, no line starting with four spaces then "at ", no temp-dir path, result file written (PASS turns browser output). Details: negative-after.txt, scratch-changes.txt.
  - before-2 and after-all-2 (85f4e86): every guard, lint and feature step PASS; unit tests FAIL only on the handoff check, because the brief's Handoff did not yet name aa2d4a3. Logs: before-2/before-2-turns.log, after-all-2/after-all-2-all.log.
  - after-3 (9309873, `verify.sh T-061 --feature turns --label after-3`): RESULT: PASS, dirty: no; PASS guards, lint, unit tests, turns scenario runs, turns output, turns browser runs, turns browser output. Log: after-3/after-3-turns.log.
  - after-all-3 (9309873, `verify.sh T-061 --feature all --label after-all-3`): RESULT: PASS, dirty: no; PASS render, input, movement, hits, turns (browser runs and browser output included), config and balance steps. Log: after-all-3/after-all-3-all.log.
  - `node scripts/handoff-check.mjs` on 9309873: PASS handoff names the latest code commit. `./scripts/guards.sh`: exit 0 (smoke-shape guard included). `node scripts/home-paths.mjs`: no output.
  - The blank turns capture seen once in after/after-turns.log did not repeat in before-2, after-all-2, after-3 or after-all-3.
  - Leftovers: every line after a run equals its round's baseline (third round: 0 galaxy-smoke folders, 9 chrome.exe, 5 msedge.exe). leftover-counts.txt.
  - Scope: against master 6f39005 only scripts/smoke.mjs and this brief change outside agent-team/evidence/T-061/ (scope-check.txt).
  - Browser and OS: headless Chrome or Edge as chosen by findBrowser in scripts/smoke.mjs (Chrome comes first in its list and chrome.exe is installed), on Windows 11 Pro.
- Not verified:
  - Done-when 2 as written: the `--label before` run on BASE f4f568d printed RESULT: FAIL (master's home-path guard), not PASS. before-2 ran on the branch head, which already holds the fix, so it is not a run on BASE. No allowed command runs master's smoke.mjs with `dirty: no`.
  - Which of Chrome or Edge ran; a real EPERM from a browser that keeps its profile; Linux and macOS.
  - Done-when 10 is for the reviewers.
- Follow-ups:
  - FEATURE_MAP "smoke.mjs (T-024)" entry: apply the sentence in feature-map-line.txt at close.
- Decisions: see the brief's Decisions section (the human's "options b" of 2026-12-01); this handoff adds no decision of its own.

BLOCKED: Done-when 2 cannot be met as written. The only run on BASE (f4f568d, `--label before`) printed RESULT: FAIL, only because of the home-path guard on two master briefs that master has since fixed; its four turns steps passed. A new before run on master code would need the fix reverted in the worktree, which makes it `dirty: yes`. Needed: the human or the main session decides whether the before run (turns steps PASS on f4f568d) plus before-2 meets Done-when 2, or names a run that does. Every other owner Done-when item (1, 3 to 9, 11) is met; after that decision the task can go to review.
