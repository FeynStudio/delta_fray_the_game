# T-050 Handoff (owner)

- Status: BLOCKED (Done-when 4 only; every other Done-when item is done)
- What changed:
  - .semgrepignore (new, repo root): 20 lines, the pattern lines of semgrep's default list as the docs page reproduces it, minus tests/ and test/; LF; no comments or blank lines.
  - agent-team/evidence/T-050/defaults.txt: the default list, its source (orchestrator's note of 2026-11-25, docs page URL), the replace-vs-add reading, and the entry-by-entry comparison with the coordinator's expected list.
  - agent-team/evidence/T-050/file-check.txt: .semgrepignore content, line count, line endings.
  - agent-team/evidence/T-050/scope-check.txt: `git diff --stat BASE..8e941ef`.
  - agent-team/evidence/T-050/before/ and after/: verify.sh logs.
  - agent-team/evidence/T-050/handoff.md: this file.
- Evidence: before (BASE f5fea57, `./scripts/verify.sh T-050 --feature config --label before` printed `RESULT: PASS`, agent-team/evidence/T-050/before/) → after (8e941ef, `./scripts/verify.sh T-050 --feature config --label after` printed `RESULT: PASS`, agent-team/evidence/T-050/after/; `./scripts/guards.sh` exited 0 with no output). Latest code commit (outside agent-team/): 8e941ef.
- Done-when 1 source: the session orchestrator's note of 2026-11-25, passed on by the coordinator. The orchestrator read the list from https://docs.semgrep.dev/ignoring-files-folders-code. The owner had no WebFetch tool and did not read the page itself. The coordinator's expected list does not match exactly. The docs list adds .git, .svn, .hg, _darcs, CVS, _opam/, _build/, _cargo/ and testsuite/, and it lacks .semgrep and .semgrep_logs/. The expectation that a .semgrepignore replaces the defaults matches the docs. Owner choice: a docs page is a source the brief's Done-when 1 accepts ("the URL of semgrep's documentation page ... or the session orchestrator's note"), so the Stop rule did not fire.
- First rule scan: the first semgrep rule scan of tests/ happens in CI on the pull request (answer 4 of 2026-11-22). Because the job uses `--error`, the security job may fail there on findings in test files. Those findings are not fixed in this task; they go to the coordinator as new briefs, with no `nosemgrep` lines.
- Not verified:
  - The default list comes from the docs page's reproduction of the template, not from semgrep's source file. Both source URLs returned HTTP 404 to the orchestrator. It is not checked against the semgrep version that CI installs (latest via pipx), which may differ. The docs page also contradicts itself: the Override section names `/vendors`, while the template has `vendor/`.
  - Replace vs add: the docs have no single explicit sentence. "A local .semgrepignore replaces the defaults" is a reading of three quotes; see defaults.txt.
  - Done-when 4 (BLOCKED, this item only): semgrep cannot run in this session. Run these exact commands in the worktree C:/Projects/my_ai_agent_company/.worktrees/product-a/T-050:
    - On BASE f5fea57 (no .semgrepignore): `semgrep --version > agent-team/evidence/T-050/ls-before.txt && semgrep scan --x-ls-long --metrics=off >> agent-team/evidence/T-050/ls-before.txt 2>&1`
    - On 8e941ef (with .semgrepignore): `semgrep --version > agent-team/evidence/T-050/ls-after.txt && semgrep scan --x-ls-long --metrics=off >> agent-team/evidence/T-050/ls-after.txt 2>&1`
    - Then replace every absolute path in both files with a placeholder such as `<REPO>`. Write ls-compare.txt listing every file whose selected/ignored state changed; all must sit under a folder named tests/. Every tracked file under tests/ and agent-team/evidence/*/proposed/tests/ must be selected after.
  - Line endings: .gitattributes has no rule for .semgrepignore and core.autocrlf is true. A Windows checkout may write CRLF to the working file. The committed blob is LF (`git ls-files --eol`: i/lf w/lf). Whether semgrep tolerates CRLF in a local Windows run was not checked.
  - The CI run itself (no agent can read it).
- Follow-ups:
  - Done-when 4: the session orchestrator (or the human) runs the two `--x-ls-long` commands above and saves ls-before.txt, ls-after.txt and ls-compare.txt.
  - Optional: compare .semgrepignore with semgrep's real template source once it is reachable (both source URLs gave 404 on 2026-11-25).
  - Optional (needs a brief, .gitattributes is out of scope here): add `.semgrepignore text eol=lf` to .gitattributes.
  - Already in the brief's "Left for the human": add .semgrepignore to the deny list and the CI checks pattern.

BLOCKED: Done-when 4 only. It needs someone who can run `semgrep scan --x-ls-long --metrics=off` on BASE f5fea57 and on 8e941ef in the T-050 worktree (exact commands above), saving ls-before.txt, ls-after.txt and ls-compare.txt to agent-team/evidence/T-050/.
