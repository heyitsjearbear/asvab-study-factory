# Current state

**December 12, 2026 · Phase 1.5 merged into `main` from `feature/ai-integration`.** [Report and acceptance matrix](PHASE_1_5.md) · [Local tutor launch](../README.md#optional-chatgpt-tutor) · [Architecture](ARCHITECTURE.md). The optional local bridge at `7e57570` demonstrated Plus plan consent, discovery and seven validated synthetic completions across five subjects, including a live guided lesson and follow-up in Chrome. Suitable with documented limitations. Recheck credit controls and enable for each server run. The GitHub feature branch preserves the merged checkpoint at `6e877e3`. Both milestone tags are on GitHub. Follow the [phase branch workflow](../AGENTS.md#phase-branch-workflow) for future phases. No deployment, import or later phase.

## Accepted Phase 1 baseline

**December 12, 2026 · Phase 1 accepted and closed.** The original Phase 1 checkpoint remains tagged `v0.1.0-phase1`. Run `git rev-parse v0.1.0-phase1^{commit}` for its full identifier.

Start with [project instructions](../AGENTS.md), then the assigned phase in the [canonical roadmap](ROADMAP.md). See [local launch instructions](../README.md#run-locally), [architecture and approved scope](ARCHITECTURE.md), [technical acceptance](ACCEPTANCE.md) and [visual, interactive and audio QA](VISUAL_QA.md) as needed.

## Closure verification

| Area | Result |
| --- | --- |
| Build and automation | `npm run check` passed 57 tests, TypeScript and the production build. `npm run e2e` passed 12 Chromium workflows. Preview port 4173 bound successfully. The first closure run exposed a Soundscape test locator timeout. The full rerun passed after targeting the named comboboxes. Application code was unchanged. |
| Launch and dependencies | Confirmed the documented Vite command serving this project at 127.0.0.1:5173 on Node 26.5.0 and npm 11.17.0. Use the same origin and browser profile to resume the demo. The app uses IndexedDB and cosmetic localStorage. WebGL2 is recommended for the room and Web Audio handles local sound. Package installation requires registry access. |
| Learning and persistence | Verified synthetic recommendations, correct and incorrect grading, all three diagnosis paths, guided repair, independent retesting, summary, successful retention and failed retention investigation. Reload preserved committed progress and pending approvals. A stale tab and duplicate clicks preserved the first committed answer. |
| Room and controls | Prior QA compared the room with the supplied photo and observed avatar idle/study poses, autonomous orange tabby walking, resting and grooming, all four workers' distinct actions, environmental motion and saved-event-driven workstation and conveyor feedback. Wide and narrow QA captures were reviewed at closure. Two uninterrupted 91.5-second browser observations showed the room remained active and questions usable. Reduced motion is available. |
| Audio | Prior browser measurements verified music, ambience, character cues and interactive effects, including the first Lock In. Preferences and mute state survived reload, and mixer interaction preserved a selected answer. Closure reran the preference and in-study interaction tests. |
| Isolation and checkpoint contents | Study data remains synthetic. No live Learning OS access, real data import, AI authentication or inference, paid service or application deployment. The local checkpoint includes source, docs and synthetic app screenshots. The private bedroom photo and original concept graphics are outside the repository. |

## Remaining limitations

No unresolved P0 or P1 surfaced. P2 items remain for the narrow study layout, where the room can be below the fold, and an interrupted duration save can revert to the last committed preference. The finite synthetic bank and demo clock limit long sessions. Some poses and cues are subtle at the default camera distance. The Three.Clock deprecation and large room chunk warning remain.

Browser signals verified audio output. Physical listening, direct image comparison with all four concept graphics, broad device benchmarks and the personal five-session evaluation remain pending. The original bedroom photo was reviewed during visual QA. Phase 1 acceptance covers the mock prototype.

## Next authorization

Phase 1.75 needs separate explicit authorization and an owner-supplied read-only methodology brief. Phase 2 needs validated parity and an owner-supplied dated, verified snapshot. Phase 2.5 needs the personalized MVP and the owner's five-session evaluation and readiness decision. Phase 3 needs demonstrated usefulness and further authorization. No later phase has started.
