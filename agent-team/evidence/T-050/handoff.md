# T-050 Handoff (owner)

- Status: BLOCKED
- What changed:
  - agent-team/evidence/T-050/before/ (verify.sh before run on BASE, written by verify.sh)
  - agent-team/evidence/T-050/handoff.md (this file)
  - No .semgrepignore was written; no code or config file changed.
- Evidence: before (BASE f5fea57, `./scripts/verify.sh T-050 --feature config --label before` printed `RESULT: PASS`, log in agent-team/evidence/T-050/before/) → after: not run, nothing to verify because the Stop rule fired before any change. Latest code commit on the branch (outside agent-team/): 49c91ad, inherited from master; this branch adds no file outside agent-team/.
- Not verified:
  - Done-when 1: semgrep's built-in default ignore list and whether a .semgrepignore replaces it. The brief allows reading it only with WebFetch; WebFetch is not among the tools of this session, and no copy of semgrep's source exists on this machine (searched the user profile and the temp folder for semgrep/*ignore* files, none found). The orchestrator's note allows only a real page, so per the Stop rule I did not write defaults.txt or .semgrepignore from memory. The coordinator expectation in the brief's Context stays unconfirmed.
  - Done-when 2, 3 (after), 5, 7: depend on Done-when 1; not done.
  - Done-when 4: semgrep is not runnable in this session (orchestrator's note). Exact commands for whoever can run it, in the worktree C:/Projects/my_ai_agent_company/.worktrees/product-a/T-050:
    - On BASE (f5fea57, before .semgrepignore is added): `semgrep --version > agent-team/evidence/T-050/ls-before.txt && semgrep scan --x-ls-long --metrics=off >> agent-team/evidence/T-050/ls-before.txt 2>&1`
    - On the owner's last commit (with .semgrepignore): `semgrep --version > agent-team/evidence/T-050/ls-after.txt && semgrep scan --x-ls-long --metrics=off >> agent-team/evidence/T-050/ls-after.txt 2>&1`
    - Then replace every absolute path in both files with a placeholder such as `<REPO>`, and write ls-compare.txt listing each file whose selected/ignored state differs between the two; all must sit under a folder named tests/.
  - Done-when 6 note, for when the task resumes: the first semgrep rule scan of tests/ happens in CI on the pull request (answer 4 of 2026-11-22), the security job may fail there because of `--error`, and findings are not fixed in this task.
- Follow-ups:
  - Give the T-050 owner a way to read semgrep's default ignore list: either a session with WebFetch, or the session orchestrator reads it (semgrep docs page on ignoring files, or the source file that defines the default .semgrepignore, for the version CI's pipx uses) and records URL, date and version for defaults.txt. Then rerun T-050 from Done-when 1.
  - Done-when 4 still needs someone who can run `semgrep scan --x-ls-long --metrics=off` (commands above).

BLOCKED: Done-when 1 needs semgrep's built-in default ignore list read from semgrep's documentation or source (URL or version plus date). This session has no WebFetch tool and no local semgrep source, so the Stop rule forbids writing .semgrepignore from memory. Need: a run with WebFetch available, or the orchestrator's note of the list with the URL/version it was read from. Done-when 4 is separately blocked on a semgrep run (commands above).
