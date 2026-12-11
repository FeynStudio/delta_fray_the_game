# T-069 Handoff

- Status: DONE
- Branch: task/T-069-first-capture (worktree C:/Projects/my_ai_agent_company/.worktrees/product-a/T-069), BASE cd8ef1a (master HEAD at build time; T-068 not in BASE). Not pushed.
- Conclusion: (A) cause found and fixed inside the Fix rules.
- Cause: on the first page of a freshly started headless browser, the game canvas's 2D context is sometimes lost (a `contextlost` event about 215 ms after navigation) before freezeLoopProbe/drawnStateProbe redraw. Drawing on a lost context does nothing, the frozen loop never redraws, the game has no `contextrestored` handler, so the canvas (and the capture) is all black and the T-053 check correctly fails it. Files read to prove it: scripts/smoke.mjs, src/game.js, src/render.js (fitCanvas, drawMap, drawFrame), scripts/verify.sh, scripts/guards.sh, and the scratch logs scratch1-render-03 and scratch3-render-15 (line 553 of each). Why the context is lost on the first page was not shown (see Not verified).
- Fix: `--disable-accelerated-2d-canvas` added to launchBrowser's launch arguments (scripts/smoke.mjs line 62), so the canvas sits in normal memory and keeps the frame drawn before the screenshot. 1 added + 1 deleted line, nothing from the screenshot line down, blankCaptureProbe untouched, no retry, no import, no comment.

## What changed
- scripts/smoke.mjs: one launch argument added (commit d1e1e31).
- agent-team/evidence/T-069/precheck.txt: BASE, Grep line numbers, T-068 status, first leftover count.
- agent-team/evidence/T-069/investigation.txt: before, baseline (N = 45) and after (M = 45) tables, scratch findings, Hypotheses H1 to H7, Conclusion (A).
- agent-team/evidence/T-069/scratch-changes.txt: the 3 scratch batches as diff hunks, each undone with `git -C <wt> checkout -- scripts/smoke.mjs`, and the final `status --short`.
- agent-team/evidence/T-069/smoke-diff.txt: `diff` and `diff --numstat` of scripts/smoke.mjs against BASE.
- agent-team/evidence/T-069/screenshot-hashes.txt: blob ids of the 12 PNGs in before/, before-2/ and after/ (all match) and of the 2 saved blank captures.
- agent-team/evidence/T-069/feature-map-line.txt: the "Fixed-clock captures (T-027)" line (line 111 on BASE) with one (T-069) sentence added; FEATURE_MAP.md itself not edited.
- agent-team/evidence/T-069/scope-check.txt: scope and path checks.
- agent-team/evidence/T-069/<label>/: logs, result JSONs and PNGs of every verify.sh run (before, before-2, rep-*, scratch1-*, scratch2-*, scratch3-*, fixtry1-all, after, rep-after-*).

## Evidence
- Before: cd8ef1a, `--feature all --label before` FAIL with the signature (input-smoke.png: capture is blank ...); rerun `before-2` PASS with 12 PNGs. Baseline: 5 signature failures in 45 runs (render 3/20, input 1/20, all 1/5), every one on the first capture; plus one non-signature failure (rep-render-07, tests/serve.test.js in the unit-test step).
- Instrumented: 2 real blank first captures caught (scratch1-render-03, scratch3-render-15), both saved, blob f0f81041dac755beff1ea5d93b55c813a8e552e7, all black; the live canvas held 0 non-black pixels; scratch3-render-15 logged `contextlost` at 215 ms and isContextLost() true at the redraw and after the capture. No contextlost in any passing run or later page.
- After: d1e1e31 (latest code commit), `--feature all --label after` dirty: no, RESULT: PASS, 12 PNGs byte-identical to before-2/ (and to the 8 in before/). rep-after-render-01..20, rep-after-input-01..20, rep-after-all-01..05: 45 PASS, 0 signature failures. (1 - 5/45)^45 = 0.0050 < 0.05, so the first capture is reliable on this machine (0.0021 if the before run is counted too).
- `./scripts/guards.sh` passes on the branch after the evidence commit.
- Paths: agent-team/evidence/T-069/ (investigation.txt holds the tables).

## Not verified
- Why Chrome loses the first page's canvas context (GPU process start or restart is the likely candidate, but the browser's GPU state was not logged), and whether machine load makes it more likely.
- That the flag works by moving the canvas off the GPU: the evidence is the after runs (0 of 45) and the flag's stated purpose (turn off GPU acceleration of 2D canvas), not a reading of the canvas's backing inside the browser.
- Other machines, browsers (which of Chrome or Edge findBrowser picked was not logged), Linux, macOS and CI.
- No forced-fault run was needed (both instrumented failures were real), so there is no negative-fault-after run.

## Follow-ups
- tests/serve.test.js failed once at file level in the unit-test step (rep-render-07, log lines 506 and 540-545, no detail printed), on a clean tree at cd8ef1a; 1 of about 120 verify.sh runs in this task. Possibly the subject of T-060; log it if not already covered.
- Owner choice: FEATURE_MAP section 9 "Fixed-clock captures (T-027)" line should get the sentence in agent-team/evidence/T-069/feature-map-line.txt at merge (not edited on the branch, per the brief).
- Optional diagnostic for later: a `contextlost` listener on the game canvas (or a check of isContextLost() in fixedShot) would name this cause directly if the blank ever returns.
