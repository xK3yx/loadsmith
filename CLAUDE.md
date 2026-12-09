# Loadsmith: notes for Claude Code

Read PLAN.md first. It is the source of truth for scope, decisions and milestone order.

## What this is

A static, browser-only web app that edits Terraria PC character saves (`.plr`) using a JSON loadout (schema `loadsmith/1`). No backend, no network calls with user data.

## Stack

Vite + React + TypeScript (strict), zod for validation, Vitest for tests. Deployed to GitHub Pages by GitHub Actions.

## Hard rules

- **Save format comes from TEdit.** Port `src/TEdit.Terraria/Player/` from https://github.com/TEdit/Terraria-Map-Editor into `src/format/`. Port every `version >= N` check as-is. Never patch fixed byte offsets.
- **Byte-for-byte round trip.** Parsing then serializing an unedited fixture must reproduce the original bytes exactly. This test must pass before any milestone is done.
- **Write back in the loaded version.** Never upgrade or downgrade a save's version.
- **Never trust input.** Pasted JSON is parsed with zod only and never executed. Unknown items, modifiers newer than the save version, or items newer than the save version block the download.
- **Encryption:** AES-128-CBC, key = IV = UTF-16LE bytes of `h3y_gUyZ`, PKCS7 padding, via Web Crypto.
- **Licensing:** files ported from TEdit keep a header crediting TEdit and MS-PL. Game data JSON comes from TEdit's `src/TEdit.Terraria/Data/` via `npm run sync-data`.
- **No game assets:** no sprites, textures or logos. Item names only.
- **No personal saves in git.** Only throwaway characters go in `tests/fixtures/`.

## Workflow

Work one milestone at a time. Plan each milestone, show the plan, then build. Finish with tests passing (`npm test`) and a short summary of what changed.

## Authorship and commits

- All commits are authored by **xK3yx** (`user.email = 58119332+xK3yx@users.noreply.github.com`).
- **Do not** add `Co-Authored-By:` trailers, AI attribution lines, or generated-with footers.
- Commit subjects are plain imperative sentences ("Add …", "Fix …"), this repo's existing style.

## The editor rebuild

The redesign (full character editor, "Make it max" presets, specimen-cabinet look) is in `docs/superpowers/specs/2026-12-06-loadsmith-editor-design.md`, plans in `docs/superpowers/plans/`, and the chosen visual direction in `docs/design/loadsmith-mockups/` (board `Main.dc.html`). The rebuild runs on the `rebuild` integration branch; each phase is a branch off it with a PR back. `main` (the live site) stays as it is until the editor phase is accepted. The hard rules above still apply to all of it.

## Skills to use

When these skills are installed, use them without being asked:

- Executing a plan in `docs/superpowers/plans/`: `anthropic-skills:lean-plan-execution` with `superpowers:executing-plans` (do the tasks yourself in the session; no implementer subagents).
- Any feature or bug fix: `superpowers:test-driven-development` (failing test first).
- Any unexpected failure or bug: `superpowers:systematic-debugging` before changing code.
- Before saying work is done, committing or opening a PR: `superpowers:verification-before-completion`.
- Any frontend or visual work: `impeccable` (read `PRODUCT.md`; follow its new-work and finish-review flow). For React performance: `vercel:react-best-practices`.
- New features or design changes not yet in a spec: `superpowers:brainstorming` first.

Plans with an **Owner STOP** or **Owner task** step: stop there and wait for the owner before continuing.

## Working lean

Lessons from the Echelon rebuild, which cost far more tokens than it needed to:

- **No implementer subagents.** Do plan tasks yourself in the main session, one at a time. A subagent only for the final whole-branch review, on Sonnet.
- **One phase per session.** Start a fresh session for each phase and after each merged PR. Do not run into context compaction.
- **Start from merged ground.** The spec and plan must be on the branch you build from. If they only live on an unmerged docs branch, stop and ask the owner to merge it.
- **Check spec facts against the data** (ids, codes, versions, thresholds) before relying on them, and report any that are wrong.
- **Gates test outcomes.** If a gate fails, one fix or tuning round at most, then stop with a before/after table. Never widen a pass rule without the owner's approval.
- **One realistic end-to-end run before every PR**, using the owner's fixture characters in tests/fixtures/, through the real pipeline (and the real model when a key is in `.env`). Report what a user would see.
- **AI steps are repeatable and sane.** LLM calls that extract, classify or match use temperature 0, leave enough token budget for reasoning models, and their output is sanity-checked (identical answers for different inputs is a failure).
- **Clean up before reporting:** no background tasks still running, no temporary files left in the repo.
