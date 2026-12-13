# ASVAB Study Factory

Build a local-first ASVAB study environment that preserves rigorous learning and makes progress visible in a living 3D bedroom. Start with [current state](docs/CURRENT_STATE.md), then read the assigned phase in the [canonical roadmap](docs/ROADMAP.md) and only the source and evidence needed for the task. Use [architecture](docs/ARCHITECTURE.md) for implementation boundaries.

Every phase needs explicit authorization and its own acceptance and stopping gates. Phase 1 work uses labeled synthetic content only, with no imports, sync, AI calls, AI credentials, billing or deployment. Never discover, access or modify the live Learning OS, answer logs, tutoring history or reserved items. In later authorized phases, use only the owner-supplied inputs allowed by the roadmap.

Keep deterministic rules in `src/domain`, fixtures in `src/content`, IndexedDB in `src/storage`, React UI in `src/ui` and the read-only Three scene in `src/scene`. Preserve original evidence and separate evidence dimensions from mastery and workstation activity. Require fresh independent verification for mastery claims. Only approved proposals change mastery.

Use actual agents for independent development when beneficial. Keep simple tasks single-agent. Prefer the strongest available reasoning model for architecture, integration and acceptance, implementation models for focused changes, and a lightweight tier for routine work. Set contracts and exclusive file ownership first, give minimal context, normally cap concurrency at three and avoid recursive or duplicate work. Require concise handoffs on files, decisions, tests and issues. Report actual allocation and unavailable controls. No runtime agents.

Use bounded commands and tests. Change approach after a failed attempt, reassess after two and escalate or report the blocker after three. Avoid unchanged polling, rereads and duplicate audits. Defer optional polish, preserve completed work and leave a concise resume point. Run `npm run check` and `npm run e2e` sequentially, inspect wide and narrow layouts after UI changes, and update [current state](docs/CURRENT_STATE.md) after meaningful work. Stop when the authorized acceptance criteria are satisfied.

## Public GitHub repository

Keep `main` stable. Use focused feature branches for substantial work and descriptive commits and tags for verified milestones. Before each authorized push, review the exact files and reachable history for secrets, private instructions, personal paths, real study data and unapproved assets. Keep snapshots, personal preferences, personal references, credentials and browser state outside version control. Verify the approved personal account and repository ownership. Publish only approved, sanitized and verified work. Never force-push.

### Phase branch workflow

1. After a phase is explicitly authorized, start a focused `feature/<name>` branch from up-to-date `main`. Push the branch to `origin` with upstream tracking at the start, subject to the publication safeguards above.
2. Develop and test on the feature branch. Commit verified changes and push reviewed checkpoints to the same branch. Report the GitHub branch link, verification results and remaining limitations for owner review.
3. Wait for the owner's explicit merge approval. Merge the approved work into `main`, tag the accepted milestone and push the updated `main` and milestone tag. Keep the GitHub feature branch unless the owner requests its removal.
4. Verify each pushed branch and tag against its remote Git ID. Report any difference. A tag preserves a checkpoint and does not replace the feature branch.

## Phase 1.5 provider boundaries

Use only the authorized personal local SIWC flow in the optional loopback bridge. Keep the default app local. Preserve OS-protected credentials outside the repository, browser pairing, origin checks, separate plan permission and explicit credit safeguards. Never log OAuth URLs, tokens, headers, profile state or private requests. Never use a coding session or payment fallback. Use simulated providers in automated tests. Live requests require owner authorization, verified credit controls and synthetic inputs only. Require a completed stream and validated proposal. Keep tutoring outside unanswered assessments and all learning writes. See [Phase 1.5 evidence](docs/PHASE_1_5.md) before changing provider behavior.
