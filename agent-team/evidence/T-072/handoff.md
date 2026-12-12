# T-072 handoff

- Status: BLOCKED
- What changed:
  - agent-team/evidence/T-072/precheck.txt: Done-when 1 (BASE 9cebf7d, guards.sh lines 19-20, format-string block 40-49, exit $FAIL on line 60, every `.catch(` hit on BASE).
  - agent-team/evidence/T-072/report.txt: Done-when 2 before run and unit-test counts.
  - agent-team/evidence/T-072/before/before-config.log and before/config.json: verify.sh output of the before run.
  - No proposed file is committed; nothing outside agent-team/evidence/T-072/ changed.
- Evidence: before (commit 9cebf7d, `./scripts/verify.sh T-072 --feature config --label before`: dirty: no, PASS guards, PASS lint, RESULT: PASS; tests 569, pass 568, fail 0, skipped 1; agent-team/evidence/T-072/before/before-config.log) → after: not run (blocked before the proposed file could be made byte-exact). BASE is 9cebf7d. Latest code commit on the branch (`git log -1 --format=%h task/T-072-empty-promise-catch -- . ":(exclude)agent-team"`): d5e02f1, a master commit, since the branch changes only agent-team/.
- Not verified: Done-when 3 to 10. The scratch worktree was not created, no fixture was planted, the proposed check was never run, and nothing is live. Whether the Edit tool keeps the space-only lines 14 and 25 untouched when it edits a file that already holds them (only the lines it writes are known to lose trailing spaces) was not checked.
- Follow-ups: none new; the cause is the known REPEATS row "Write and Edit strip trailing spaces" (T-077).

## Why blocked

BASE scripts/guards.sh lines 14 and 25 each hold exactly one space (Grep `^ $` on BASE: lines 14 and 25; Grep `\r`: 0 hits; the file has no final newline). Files read for this: scripts/guards.sh on BASE, agent-team/evidence/T-036/proposed/scripts/guards.sh (keeps both space lines), agent-team/REPEATS.md line 72 and agent-team/evidence/T-077/handoff.md lines 100 and 116 (Write and Edit strip trailing spaces from every line they write).

The Write and Edit tools drop the single space on a whitespace-only line. Tried, in the task worktree only:
1. Write of the full proposed file with the two space lines: `git -C <wt> diff --no-index --numstat scripts/guards.sh agent-team/evidence/T-072/proposed/scripts/guards.sh` gave `9 3` (6 new lines, plus lines 14 and 25 turned empty, plus a final newline added).
2. Edit putting the space back: refused with "No changes to make: old_string and new_string are exactly the same".
3. Edit through a placeholder line, then placeholder to a single space: the line was removed outright.
4. A three-line probe file written with Write (agent-team/evidence/T-072/ws-probe.txt): Grep `^ $` finds 0 lines.

So with the brief's command list, the proposed file cannot keep every BASE line byte for byte (Coordinator choices "Added lines only", Done-when 3 "0 deleted"), and the brief allows no other way to write those bytes. Turning the two space lines into empty lines would change existing guards.sh lines, which is out of scope, so I did not do it.

## Left in the task worktree, uncommitted (untracked)

- agent-team/evidence/T-072/proposed/scripts/guards.sh: a draft. It has the six new lines after BASE line 20 and no final newline. BASE line 14 (one space) is gone and line 25 is empty, so it is not deliverable as is.
- agent-team/evidence/T-072/ws-probe.txt: the probe file from attempt 4. I could not delete it, because no delete command is allowed.

Draft of the six added lines, for the resumed run (Owner choice, not run yet):
```
pc_fn='(async[[:space:]]*)?(\([^)]*\)|[[:alnum:]_$]+)[[:space:]]*=>|function[[:space:]]*[[:alnum:]_$]*[[:space:]]*\([^)]*\)'
pc_hits=$(grep -rnE --exclude-dir=node_modules --include='*.js' --include='*.mjs' -- "\.[[:space:]]*catch[[:space:]]*\([[:space:]]*($pc_fn)[[:space:]]*\{[[:space:]]*\}" src scripts tests sim 2>/dev/null)
if [ -n "$pc_hits" ]; then
  echo "GUARD FAIL [no-silent-catch]: A promise catch must not be empty; handle the error, log it with src/log.js in src/, or write it to stderr elsewhere"
  echo "$pc_hits"; FAIL=1
fi
```

BLOCKED: I need one byte-level step added to the brief's "Commands the owner runs". Proposed command: `git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/T-072 checkout-index --force --prefix=agent-team/evidence/T-072/proposed/ scripts/guards.sh`. It writes the BASE bytes of scripts/guards.sh to agent-team/evidence/T-072/proposed/scripts/guards.sh, overwriting the draft there. It does not touch scripts/guards.sh or the index. The allow rule `Bash(git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/* *)` already covers it. After that, Edit would insert only the six lines after line 20, and `--numstat` must show `6 0`. Alternative: the human accepts that lines 14 and 25 become empty lines in the proposed file. That changes existing lines, so it needs a human decision. Nothing failed on a permission prompt; the block comes from the brief's rule "the work needs an unlisted command".
