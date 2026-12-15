# T-083 owner handoff

- Status: DONE, except Done-when 2 (hook-facts.txt), which stays open by the human's choice of 2026-12-13 (brief ## Decisions, option a). The 519-line size was accepted by the human at the same time.
- What changed:
  - scripts/bash-guard-lib.mjs (new, 314 lines): parseCommand, decide and runHook; rules P1 to P3, G1 to G11 and H1 to H4 as in the brief; imports node:path only. Not changed in fix round 1.
  - scripts/bash-guard.mjs (new, 10 lines): the hook entry. It reads stdin, calls runHook (loaded by a dynamic import inside the try, so a missing library also exits 2), writes the message to stderr and sets process.exitCode, all inside one try/catch that exits 2. Not changed in fix round 1.
  - tests/bash-guard.test.js (new, 169 lines): the four tests 't077-table', 'bypass', 'controls' and 'hook-input'. Not changed in fix round 1.
  - agent-team/evidence/T-083/: entry.probe.mjs, before.txt, before/, hook-facts.txt, test-run.txt, entry-probe.txt, negative.txt, feature-map-line.txt, after/, scope.txt and this handoff.md.
- Evidence: before (325a895, verify.sh --feature config --label before: dirty: no, RESULT: PASS, unit tests 569; no bash-guard file on BASE; the T-077 table is present with the stated P line) → after (code commit 67a63de; fix round 1 verify.sh --feature config --label after on 99e4734, which differs from 67a63de only in agent-team/evidence/T-083/: dirty: no, RESULT: PASS, unit tests 573 = N + 4; guards.sh exit 0, no output). Paths:
  - agent-team/evidence/T-083/before.txt and before/before-config.log (log header commit 325a895)
  - test-run.txt: 4 pass, 0 fail; 122 T-077 rows, B01 to B87, C01 to C13 and I1 to I8 all give their expected result
  - entry-probe.txt: E1 2, E2 0, E3 2, E4 2; 1 pass
  - negative.txt: seven controls rerun in fix round 1, whole raw output of each, no pipe; each fails exactly the named test
  - after/after-config.log (log header commit 99e4734; the round 0 run on 67a63de was overwritten by this rerun)
  - feature-map-line.txt and scope.txt
  - BASE = 325a895 (origin/master after `git fetch origin`). Code commit = 67a63de, the latest commit touching a file outside agent-team/.
  - ROWS_SHA256 = 0bf5509c64a3dd3677c04234110fc46ed7bcde25dad9fd74a241481f12fc535a. It was set from the first run on BASE's T-077 table, which failed only the hash assertion against a placeholder. It is the hash of the commands after `${P}` replacement.
- Not verified:
  - Done-when 2 (H1 to H9, K1 to K3): not checked; open by the human's choice. The WebFetch tool was not available in round 0, so hooks.md and permissions.md were not read. Every fact is recorded as "not checked" in hook-facts.txt, unchanged in fix round 1. Before HK1, someone with WebFetch must fill it in.
  - The hook has not run inside Claude Code. That is the human's live test in HK1.
  - Brief defect (Done-when 5, neg-dotdot; review issue 10, already disclosed in round 0): B08 fails as required, but B26 stays deny, because B26 (`... add -f .env`) is also blocked by G8 and G10. "At least B08 and B26" cannot hold for B26 under the rules as written. No rule or row was changed; the control still fails exactly the one named test, 'bypass'.
  - scope.txt cannot include the commit that adds it: it is taken from the working tree just before the final fix round 1 commit, so it shows that commit's files as working-tree changes, and its own new text is not in its own numbers.
  - Commands outside the brief's list:
    - Round 0: the worktree was created with an absolute path (`git worktree add C:/Projects/my_ai_agent_company/.worktrees/product-a/T-083 ...`), covered by the same allow rule `Bash(git worktree add *)`.
    - Round 0: the neg-second-C run was piped through grep. Fixed in fix round 1: all seven controls were rerun without a pipe.
    - Fix round 1: `--label after` was reused, as the main session instructed for this round, although the brief's Not allowed list says not to reuse a label. It overwrote after/after-config.log.
- Follow-ups:
  - Done-when 2: a session with WebFetch reads hooks.md and permissions.md and fills in hook-facts.txt before HK1.
  - Brief correction for later: in Done-when 5, neg-dotdot should name B08 only, or a G2-only row in place of B26.
  - A hardening brief for the new known limits below (G9 abbreviated options, G10 pathspec globs and magic, H4 combined short flags and --add-label, the H1 gh list, assignment-only commands, builtin/command cd, and the hook switching itself off through a plain `git checkout <branch> -- <file>` in the main checkout).
  - Correct the brief's ## Known limits text "Exporting new ones in a call is blocked (P3 h)", which is wrong for assignment-only commands (see below).

Owner choice: in G4, and when picking the push, commit and add rules, the subcommand is compared lower-cased, so `git PUSH` gets the push rule. The G5 `-C` list is compared exactly. Both choices only block more, never less.
Owner choice: in G6, a cwd that ends with a separator counts as the folder itself.
Owner choice: C1 control characters (U+0080 to U+009F) are a parse error, as are those below U+0020 other than tab and newline, and DEL. Unmatched parentheses are a parse error too.

Known limits seen:
- The node and Write route: B33 and B34 pass, because the hook sees only `node ...`.
- .git/config and .git/hooks through Write or Edit.
- The PowerShell tool is not seen.
- Text only, so a junction or link under .worktrees/product-a passes G2. B79 and B80 pass and are harmless; the 8.3 alias in B78 is blocked.
- The hook code that runs is the main checkout's branch, and the hook can switch itself off: `git checkout task/evil -- scripts/bash-guard-lib.mjs` without `-C` in the main checkout passes, because G5 applies only with `-C` and `git checkout *` is allowed (security review, fix round 1).
- Environment variables (wording corrected in fix round 1; the brief's "Exporting new ones in a call is blocked" is wrong): variables already set in the session are not seen, and a command made only of assignments passes (P3 b), even when it changes a variable the shell already exports (HOME, PATH, APPDATA). A later git or gh call in the same Bash call then runs with the changed value. Only an assignment directly before git or gh (P3 e) and export, declare, set and the like (P3 h) are blocked.
- Only cd, pushd and popd mark the folder as changed for G6. `builtin cd ...` and `command cd ...` pass without marking it, so a plain push after them is judged by the session's cwd (security review, fix round 1).
- G10 is a name filter on the literal text (review issue 5, fix round 1). A quoted git pathspec glob is not a shell glob under P2 and does not match the regex (`git add '.e*'`). Pathspec magic where `)` comes before the name does not match either (`git log -p -- ':(icase).ENV'`, `git add ':(top).env'`).
- G9 is a prefix test, so git's abbreviated long options get past it (`git fetch --upload-pa=x origin` without `-C`) (review issue 6, fix round 1).
- H4 checks only the first two characters of each argument, so combined short flags pass (`gh pr comment 5 -eF .env`, `gh pr close 5 -dR o/r`) (review issue 6, fix round 1). Its `--label` prefix does not match `--add-label` (security review, fix round 1).
- The H1 blocked gh list leaves out ssh-key, gpg-key, variable, codespace, config, run, cache and org (security review, fix round 1).
- The plain allows keep their reach outside G and H: B27 `git switch -c` passes.
- gh calls other than pr create and pr list are checked by H1 and H4 only: N01, N02 and N14 pass.
- Fail-closed false hits:
  - B39 `2>&1` and B70 `>` are redirections.
  - B41 is a loop.
  - D55 and B38 are wrappers.
  - Rule P3 j hits a git word in another program's arguments.
  - G10 hits a separate .env argument.
- Server side: the rulesets and the push login decide what GitHub accepts.
These are recorded, not fixed: the brief's stop rule forbids changing any rule, row or expectation. All of them are in feature-map-line.txt.

Fix round 1 (2026-12-13, night shift; review round 1 CHANGES NEEDED, security review APPROVE):
- Review issue 5 (G10 pathspec globs and magic): added to the known limits in feature-map-line.txt and above. No rule changed.
- Review issue 6 (H4 combined short flags; G9 abbreviated long options): added to the known limits in feature-map-line.txt and above. No rule changed.
- Security review notes: the environment-variable wording is corrected (assignment-only commands pass, P3 b), and `builtin cd` / `command cd`, `--add-label`, the missing gh commands (ssh-key, gpg-key, variable, codespace, config, run, cache, org) and the hook switching itself off through a plain `git checkout task/evil -- scripts/bash-guard-lib.mjs` are listed as known limits in feature-map-line.txt and above.
- Review issue 7 (scope.txt stale): retaken as the last step before the final commit; it says it cannot include the commit that adds it.
- Review issue 8 (negative.txt condensed, neg-second-C piped): all seven controls rerun exactly as the brief says, with the Edit tool for each scratch edit, `node --test <file>` with no pipe, and `git -C <wt> checkout -- <file>` after each. The whole raw output of each run is pasted unchanged. `git -C <wt> status --short` after the last undo showed only ` M agent-team/evidence/T-083/negative.txt` (the evidence file itself, tracked since 4d31c14), no code file.
- Review issue 10 (neg-dotdot names B26): recorded above as a brief defect, already disclosed in round 0. No rule changed.
- Reran `cd <wt> && ./scripts/verify.sh T-083 --feature config --label after` on 99e4734: dirty: no, RESULT: PASS, 573 unit tests (572 pass, 1 skipped, 0 fail). `cd <wt> && ./scripts/guards.sh`: exit 0, no output.
- Only files under agent-team/evidence/T-083/ were changed and committed in this round.
