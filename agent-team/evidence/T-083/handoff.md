# T-083 owner handoff

- Status: BLOCKED
- What changed:
  - scripts/bash-guard-lib.mjs (new, 314 lines): parseCommand, decide and runHook; rules P1 to P3, G1 to G11 and H1 to H4 as in the brief; imports node:path only.
  - scripts/bash-guard.mjs (new, 10 lines): the hook entry. It reads stdin, calls runHook (loaded by a dynamic import inside the try, so a missing library also exits 2), writes the message to stderr and sets process.exitCode, all inside one try/catch that exits 2.
  - tests/bash-guard.test.js (new, 169 lines): the four tests 't077-table', 'bypass', 'controls' and 'hook-input'.
  - agent-team/evidence/T-083/: entry.probe.mjs, before.txt, before/, hook-facts.txt, test-run.txt, entry-probe.txt, negative.txt, feature-map-line.txt, after/, scope.txt and this handoff.md.
- Evidence: before (325a895, verify.sh --feature config --label before: dirty: no, RESULT: PASS, unit tests 569; no bash-guard file on BASE; the T-077 table is present with the stated P line) → after (67a63de, verify.sh --feature config --label after: dirty: no, RESULT: PASS, unit tests 573 = N + 4; guards.sh exit 0). Paths:
  - agent-team/evidence/T-083/before.txt and before/before-config.log (log header commit 325a895)
  - test-run.txt: 4 pass, 0 fail; 122 T-077 rows, B01 to B87, C01 to C13 and I1 to I8 all give their expected result
  - entry-probe.txt: E1 2, E2 0, E3 2, E4 2; 1 pass
  - negative.txt: seven controls, each failing exactly the named test; status clean after the last undo
  - after/after-config.log (log header commit 67a63de)
  - feature-map-line.txt and scope.txt
  - BASE = 325a895 (origin/master after `git fetch origin`). Code commit = 67a63de, the latest commit touching a file outside agent-team/.
  - ROWS_SHA256 = 0bf5509c64a3dd3677c04234110fc46ed7bcde25dad9fd74a241481f12fc535a. It was set from the first run on BASE's T-077 table, which failed only the hash assertion against a placeholder. It is the hash of the commands after `${P}` replacement.
- Not verified:
  - Done-when 2 (H1 to H9, K1 to K3): not checked. The WebFetch tool was not available in this session, so hooks.md and permissions.md were not read. Every fact is recorded as "not checked" in hook-facts.txt, with nothing confirmed or contradicted from memory. The stop rule (K2 or H3 contradicted) did not trigger. Before HK1, someone with WebFetch must fill in hook-facts.txt.
  - The hook has not run inside Claude Code. That is the human's live test in HK1.
  - neg-dotdot: B08 fails as required, but B26 stays deny. B26 (`... add -f .env`) is also blocked by G8 and G10, so the brief's "at least B08 and B26" cannot hold for B26 under the rules as written. The control still fails exactly the one named test, 'bypass'.
  - Two commands were outside the brief's list:
    - I created the worktree with `git worktree add C:/Projects/my_ai_agent_company/.worktrees/product-a/T-083 -b task/T-083-bash-guard origin/master` (absolute path), not with `../.worktrees/product-a/T-083`. My session started in the bookkeeping worktree, where the relative path would point to the wrong folder. It is covered by the same allow rule, `Bash(git worktree add *)`.
    - The neg-second-C test run was piped through grep to keep only the result lines. The brief forbids pipes. So negative.txt holds only the filtered output for that one control (failing ids B24 and B25 in 'bypass'; the other three tests passed).
- Follow-ups:
  - Size, the reason for BLOCKED. The four code and probe files total 519 lines (library 314, entry 10, test 169, probe 26), against the brief's "under about 400" (Done-when 8; Coordinator choices, Size). I noticed this only at Done-when 8, after Done-when 3 passed. The coordinator or the human decides between accepting the size as it stands (all rows, controls and checks pass) and the planned split (T-083 parseCommand with a parse-only test; T-084 the rest).
  - Done-when 2: a session with WebFetch reads hooks.md and permissions.md and fills in hook-facts.txt before HK1.
  - Brief correction for later: in Done-when 5, neg-dotdot should name B08 only, or name a G2-only row in place of B26.

Owner choice: in G4, and when picking the push, commit and add rules, the subcommand is compared lower-cased, so `git PUSH` gets the push rule. The G5 `-C` list is compared exactly. Both choices only block more, never less.
Owner choice: in G6, a cwd that ends with a separator counts as the folder itself.
Owner choice: C1 control characters (U+0080 to U+009F) are a parse error, as are those below U+0020 other than tab and newline, and DEL. Unmatched parentheses are a parse error too.

Known limits seen (all from the brief's ## Known limits, unchanged):
- The node and Write route: B33 and B34 pass, because the hook sees only `node ...`.
- .git/config and .git/hooks through Write or Edit.
- The PowerShell tool is not seen.
- Text only, so a junction or link under .worktrees/product-a passes G2. B79 and B80 pass and are harmless; the 8.3 alias in B78 is blocked.
- The hook code that runs is the main checkout's branch.
- Environment variables already set in the session are not seen.
- The plain allows keep their reach outside G and H: B27 `git switch -c` passes.
- gh calls other than pr create and pr list are checked by H1 and H4 only: N01, N02 and N14 pass.
- Fail-closed false hits:
  - B39 `2>&1` and B70 `>` are redirections.
  - B41 is a loop.
  - D55 and B38 are wrappers.
  - Rule P3 j hits a git word in another program's arguments.
  - G10 hits a separate .env argument.
- Server side: the rulesets and the push login decide what GitHub accepts.

BLOCKED: The four code and probe files total 519 changed lines, against the brief's "under about 400" (Size; Done-when 8). The coordinator or the human must either accept this size or have the brief split as planned (T-083 parseCommand, T-084 the rest). Done-when 2 is also open: the hook facts need a session with WebFetch.
