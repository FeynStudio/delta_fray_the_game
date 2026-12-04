# Repeats

Recurring kinds of issue found in review. At count 3, promote to a guard or a verify.sh check.

| Kind | Count | Tasks |
|---|---|---|
| agent sandbox cannot run the browser smoke check; human run needed (handled, not promoted: smoke.mjs fix ef1704e; no recurrence in T-004, T-005) | 3 | T-001, T-002, T-003 |
| evidence log header missing commit (git did not resolve in the runner's shell) | 2 | T-001, T-002 |
| design doc left stale after a human design decision (logged to BACKLOG, not updated) | 1 | T-001 |
| smoke screenshot cannot show the feature under review (taken in the wrong phase) (handled, marked 2026-11-16: per-phase gauge screenshots by T-008, merge 8743557; checked backward-launch and explosion screenshots by T-017, merge bf8eaaa) | 3 | T-002, T-007, T-009 |
| task past ~400 changed lines with no recorded split decision | 1 | T-002 |
| handoff text left stale after a later change or decision (promoted to guard, marked 2026-11-16: stale-handoff check scripts/handoff-check.mjs and tests/handoff-check.test.js, T-016, merge 3df0266) | 3 | T-002, T-006, T-009 |
| build started without a recorded human go-ahead (latest tagged decision says don't build) | 1 | T-006 |
| evidence log header commit does not match the code that ran (uncommitted change at run time) (promoted to guard, marked 2026-11-16: verify.sh writes a `dirty:` line (yes, no or unknown) as line 2 of every log, T-036, merge 794bf0c, applied d47fac1; information only, it never changes RESULT) | 5 | T-008, T-009, T-017, T-033, T-063 |
| before evidence overwritten by the after run (verify.sh writes the same artifact file names for every label) (PROMOTED 2026-11-20: the human changed scripts/verify.sh line 17 to OUT=agent-team/evidence/$TASK/$LABEL, commit 569c7ec, pull request #11, 9bfe02e; raised by the T-031 reviewer) | 3 | T-012, T-019, T-031 |
| file edited outside the brief's Allowed sections (disclosed leftover-conflict cleanup) | 2 | T-014, T-009 |
| owner wrote a 'Decided by human' line the brief reserves for the coordinator (verbatim copy, not an approval) | 3 | T-013, T-029, T-056 |
| handoff claims more test coverage than the tests have (e.g. "states include explosions" with empty explosions arrays) | 1 | T-010 |
| smoke screenshots differ between two runs of the same commit (real-time animation during capture), so before/after pairs cannot be compared byte for byte (HANDLED 2026-11-22: T-027 merged, pull request #12, d0c076c; every smoke screenshot goes through fixedShot; raised by the T-027 reviewer 2026-11-20) | 1 | T-021 |
| brief or handoff cites a section that does not exist (dangling 'open question N' reference) | 1 | T-023 |
| check added by the owner beyond the brief has no test (disclosed extra SKIP reasons and environment filter; T-052 errorCode filter and exit 1 path) | 4 | T-016, T-017, T-052, T-063 |
| fix proven only by a one-off evidence script; no unit test pins it (paged history walk, git hardening arguments) | 2 | T-029, T-032 |
| rewrite meant to keep a rule unchanged differs from the old rule on an edge the owner's differential cases did not cover (pathspec `agent-team/` matches a gitlink named agent-team) | 1 | T-032 |
| Handoff's known-limits list misses a bypass the reviewer found (skip-worktree/assume-unchanged edit hides a code change from the dirty line) (handled, not promoted, marked 2026-11-18: both T-024 reviewers judged a code guard a poor fit and suggested a checklist step; it is coordinator working rule (9) in agent-team/BACKLOG.md, 2026-11-18 close entry for T-039, T-041, T-038, T-040 and T-024: every brief whose task adds, changes or documents a path or name filter gets a Done-when item in which the owner probes encoded separators, case variants, short names, stream names and links before writing "never" about it) | 4 | T-036, T-041, T-024, T-049 (review rounds 1 and 2) |
| evidence line written down from an earlier run instead of saved output | 2 | T-018, T-030 |
| brief Done-when names the wrong file or command for its proof (2c names tests/rules.test.js, applyMove tests are in tests/movement.test.js) | 1 | T-030 |
| brief Done-when asks for evidence a committed file cannot hold (git status after the commit that adds the file) | 2 | T-037, T-038 |
| new test fails on a platform the owner did not run because of path handling (temp dir behind a symlink or junction: macOS /var, Windows junction) | 1 | T-039 |
| guard's documented rule omits the false hits it makes on ordinary text (web routes such as /home/<page> flagged by the home-path pattern) | 2 | T-041, T-049 |
| Handoff misstates what a commit contains (names a file the commit does not touch) | 1 | T-038 |
| evidence hand-pasted from terminal output or a patch re-made without a run (disclosed, cross-checked) | 5 | T-040, T-019, T-049, T-056, T-063 |
| brief scope check lists a file that the review-record step itself changes on the branch (REPEATS.md after review round 1) | 1 | T-039 |
| one-off evidence script or test run leaves its throw-away temp fixture behind when the process ends early (cause not found, not reproduced by the reviewer) | 1 | T-042 |
| brief's fixed set-up point lands where the frame cannot show the case it is for (title-centre x is the space between words) | 1 | T-031 |
| negative control exercises only the first failure branch of a multi-branch check (later branches and the second page size never shown to fail; handled for fixedShot, marked 2026-11-23: T-048 showed clock, alpha, phaseWrong power and needle failing once each) | 2 | T-020, T-027 |
| Done-when names a command the unattended run has no permission for (sha256sum); owner substituted an equivalent (git blob id) | 3 | T-027, T-047, T-060 (no delete command; deleted through a `node --test` file) |
| FEATURE_MAP line of an earlier task left stale by a change to the helper it describes (T-017 stateShot clock line) | 1 | T-027 |
| Handoff names a second-parent commit as the latest code commit instead of the first-parent merge the handoff check uses (run-task 7a's command gives the second-parent commit) | 2 | T-046, T-060 (variant: the handoff correctly names first-parent e89488a; run-task 7a's command gives 088f6e9, so 7a, not the handoff, is wrong here) |
| Handoff says it quotes source lines but gives line numbers only (seen in the main session's shortened copy given to the reviewer, not in the owner's handoff) | 1 | T-046 |
| Handoff Follow-ups item not added to agent-team/BACKLOG.md | 2 | T-047, T-057 |
| smoke capture blank (all-black) on one run of a fixed-clock commit (before T-053: verify.sh passed silently, fixedShot checked state, not pixels; since T-053: the intermittent blank first capture of a feature fails verify.sh, and a rerun passes) | 3 | T-047, T-054, T-069 (root cause found and fixed by T-069: first page's 2D canvas context lost, `--disable-accelerated-2d-canvas`, 0 of 45 after; reviewer recommends marking handled at merge, not promoted) |
| owner ran commands outside the brief's command list (launcher's `cd <worktree> && ...` form conflicts with the brief's no-cd, no-&& rule; disclosed) | 8 | T-052, T-055, T-056, T-063 (shell redirect for featuremap-diff.txt), T-062 (`cd <product folder> && git worktree add`), T-063 fix round 1 (`node -e`), T-063 fix round 2 (pipe and `;`), T-066 (git diff --numstat, git diff --output, git log -1 --format with an exclude pathspec; disclosed) |
| round 1 fix closes the reported example but not a near variant of the same construct (computed data key fixed, computed accessor key not) | 2 | T-049, T-056 |
| hand-written tokenizer guard misses a JavaScript lexical edge case (regex read as division, division read as regex, lone CR or U+2028 line ends, getter keys, HTML-style comments) | 3 | T-025, T-049 (round 1), T-049 (round 2) |
| owner writes the Handoff only in the evidence file and leaves the brief's Status/Handoff unfilled, so verify.sh's stale-handoff check skips (night-shift note: by design, run-task step 7 writes them on master) | 17 | T-050, T-051, T-053, T-055, T-056, T-054, T-057, T-058, T-063, T-059, T-060, T-062, T-064 (variant: the branch brief Handoff went stale after the human merged master in, so the check failed instead of skipping), T-066, T-067, T-069, T-070 |
| reviewer session has no Bash permission; verify.sh, guards.sh and git checks cannot be rerun independently | 2 | T-050, T-053 (round 1) |
| reviewer cannot make a brief's scratch edit for a negative control (no Edit tool; sed needs approval), so the control is checked only from the owner's logs | 8 | T-053 (round 2), T-057, T-059 (variant: mktemp for a scratch copy outside the repo needs approval), T-060 (rounds 1 and 2, reviewer and security reviewer: no Write tool, heredoc, mkdir and inline node -e refused; round 2 reviewer ran 6a through `node --test --import data:` instead), T-062 (variant: reviewer is read-only by rule; inline node -e refused), T-064 (variant: mktemp scratch copy outside the repo refused), T-067 (variant: the `$TEMP` scratch copy was refused as an uncheckable variable, mkdir outside the working directories needed approval, and inline node -e was refused), T-070 (rounds 1 and 2: heredoc, mkdir plus git show redirect, inline node -e and node -p refused) |
| READY set on a brief whose approval check failed, with no tagged human go-ahead recorded in the brief or DECISIONS.md | 12 | T-053, T-055, T-056, T-054, T-063, T-059 (READY from the human's own commit 0230498, untagged), T-060 (READY by Agent Echo in d527f99), T-064 (READY from the human's own commit 3fe6668, untagged), T-066 (variant: READY from the human's own commit c75447a, untagged), T-067 (same commit c75447a, untagged), T-069 (same commit c75447a, untagged), T-070 (same commit c75447a, untagged) |
| brief Done-when demands a saved-output property that the program's own fixed output breaks (no `/` in saved lines vs the usage line; brief's fixed lines break its own checks c and d) | 6 | T-055, T-057, T-063 (verify.sh stack-trace paths vs "no machine path"), T-062 (negative-control stack traces vs "no machine path"), T-064 (same), T-070 (same) |
| investigation generalises a runtime mechanism from a probe whose timing differs from the real code (synchronous exit right after a pass vs async tests), and the conclusion's ranking rests on it | 1 | T-056 |
| negative-control scratch state rebuilt by hand edit instead of from a clean checkout, with no saved diff of the state | 1 | T-054 |
| brief requires a new child_process call without naming the protected pinned call list in tests/child-process.test.js, so the build blocks until the human edits it | 1 | T-058 |
| human answer written in a brief's ## Decisions not copied to agent-team/DECISIONS.md | 1 | T-058 |
| evidence file committed after the owner's own path scan holds a machine path (handoff.md added after scope.txt's Grep) | 2 | T-059, T-070 (review round 1; fixed in fix round 1) |
| verify.sh log hand-edited after the run to replace absolute paths from Node stack traces (disclosed; brief's no-machine-path rule) | 4 | T-059, T-062, T-064, T-070 |
| brief requires an action (deleting scratch/controls files) but lists no command for it; owner used an allowed runner (node --test) to do a non-test action (disclosed, contained) | 1 | T-060 |
| brief Done-when asks for a report.md file the agent's file tool refuses to create; evidence moved to another file name | 1 | T-060 |
| rule listed in the brief has no test that fails when it is removed (money terms coin and stripe; P1 quote rule masked by a backslash in the same fixture) | 3 | T-063, T-063 fix round 1 (`## decisions` in any case), T-063 review round 3 (P3 pattern lower-casing) |
| verify.sh dirty line ignores uncommitted changes under agent-team/ even when a unit test reads them (template scratch edits printed dirty: no) | 3 | T-062, T-064, T-070 |
| brief's undo command for a negative-control scratch edit would also discard the uncommitted real change (git checkout -- restores the index copy); owner committed first | 1 | T-064 |
| verdict or blocker phrase read in one literal form, so a variant fails open (case, list marker, bold, plural, later `## ` heading) | 2 | T-063 security round 1, T-063 security round 2 |
| server-side gate can be passed by a label, and the agent account can apply labels | 1 | T-063 |
| brief states a fact about the target file or a probe fixture that the file or the tool contradicts (line 96 already held "computed key"; the brief's P3 `/\{/` fixture is caught by the checker) | 1 | T-066 |
| scope stat taken before a later evidence-only commit, so it is not 'just before the last commit' | 2 | T-066, T-070 (review round 1; fixed in fix round 1) |
| evidence file names the wrong commit as the last commit (scope check written for the commit it is part of) | 1 | T-069 |
