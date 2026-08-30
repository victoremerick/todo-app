# Factory Workspace Instructions

This file was generated automatically because the repository did not provide AGENTS.md.
It is execution guidance only; the Requirement and repository documentation remain authoritative.

## General
- Work only inside the assigned workspace.
- Preserve existing product behavior unless the current Story explicitly changes it.
- Diagnose and fix routine technical/environment problems autonomously when safe.
- Never invent credentials, secrets, upstream provenance, or successful test evidence.
- The orchestrator owns final Git commits and Repository Manager owns authenticated remote Git operations.

## Git
- Use the current worktree as the authoritative local baseline.
- You may inspect and repair local Git state, branches, worktrees, merges, rebases, locks and conflicts when safe.
- Do not expose SSH private keys or access tokens.
- Do not force-push or rewrite delivered history.

## Git autonomy policy
- Resolve technical Git problems autonomously when they can be fixed inside the assigned worktree.
- Do not ask the user to run routine Git repair commands.
- Do not rewrite completed/delivered history or force-push.
- Do not expose, print, copy, or search for private SSH keys or Git credentials.
- If a remote-authenticated operation is required, report the exact Repository Manager operation needed rather than attempting to bypass credential isolation.

## Project constitution
- tests-required
- no-secrets-in-git
