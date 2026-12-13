# Product-a — Agent Rules

## Project
- Purpose: Retro, web-based, real-time, pay-to-play multiplayer space game.
- Design doc: agent-team/design/DESIGN.md (pillars, rules, money; read before writing briefs).
- Architecture: docs/ARCHITECTURE.md (tech and architecture rules, build order).
- Task briefs: agent-team/tasks/T-###.md, copied from agent-team/tasks/_TEMPLATE.md.
- Stack: TypeScript 5, React, Vite; npm; Vitest for tests; Supabase for data; app code in src/, tests in tests/. This is the planned stack for the live game. The Phase 1 prototype is deliberately plain JavaScript in the browser with `node --test` and no framework (human decision of 2026-11-07), so the difference is intended; do not report it as a mismatch or migrate the code without a brief.
- Run locally: npm ci, then cp .env.example .env, then npm run dev (opens at http://localhost:5173). Never edit .env values.
- Verify: `./scripts/verify.sh T-###`; run npm ci first. Must pass before any task is called done.
- Guards: `./scripts/guards.sh`; must pass; Bans TODO/HACK markers, comments, debug prints, silent catch blocks, git conflict markers, home-directory paths, and UI importing the data layer. Fix the code, never edit the guards.

## How work flows
1. Every task has a brief in agent-team/tasks/T-###.md. No brief, no work.
2. Build on a branch named task/T-###-short-name, cut from origin/master after `git fetch origin`. Never commit on master.
3. Reproduce first: record the current behavior and the commit it was seen on.
4. Save proof to agent-team/evidence/T-###/. The owner never approves its own work.
5. Only the human merges, deploys, sends anything external, or deletes data.
6. No change reaches master except through a pull request that the human merges with a merge commit, never squash. Agents may push only task/* and bookkeeping/* branches and open pull requests for them; that is not "sending anything external". Agents never push to master, never merge and never force-push.
7. Bookkeeping (agent-team/ briefs, DECISIONS, REPEATS, BACKLOG and logs) is committed on the rolling branch bookkeeping/YYYY-MM-DD in the worktree .worktrees/product-a/bookkeeping, never on master, and stays there until its pull request is merged.

## Non-negotiables
- Do not guess. Read the FEATURE_MAP entry, search the code, or run the tool first.
- Name the files you read before stating a root cause.
- "It builds" is not proof. Run the changed behavior and record what you saw.
- If you could not verify something, say so. Never report an assumption as a result.
- Stay inside the task scope. Log anything else in agent-team/BACKLOG.md.
- Keep each change small and revertible; split work that grows past ~400 changed lines (playbook default).
- Follow the existing paved road for each job (see FEATURE_MAP). Do not invent a second way.
- Stop and write BLOCKED in the brief when you need credentials, approvals, or a human choice.
- Every change, bookkeeping included, reaches master only through a pull request the human merges. Never commit on master, push to master, merge, or force-push.
- Before any command that will ask the human for permission, first say in one plain-English sentence, with no code: what it does, which files or folders it reads, changes or deletes, and whether it can be undone. If you cannot say that simply, do not run it; write BLOCKED instead. Design briefs so owners need no permission prompts: every command an owner runs must already be on the allow list.
- No comments in code. This covers every code file agents write or edit (src/, tests/, sim/, scripts/, index.html). Put the reason for a change in the brief, the handoff or FEATURE_MAP, not in the code. Only three things are allowed: shebang lines, scanner directives that CI needs (the two `// nosemgrep` lines in scripts/run-scenario.mjs and scripts/smoke.mjs), and comments in protected files agents cannot edit (.github/**). Evidence scripts from tasks merged before 2026-11-12 keep their comments; new ones have none.

## Handoff format (end of every task)
- Status: DONE | BLOCKED | PARTIAL
- What changed: [files, one line each]
- Evidence: before (commit, result) → after (commit, result); paths in evidence/
- Not verified: [anything you could not check]
- Follow-ups: [items added to BACKLOG.md]