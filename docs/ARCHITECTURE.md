# Phase 1 architecture and scope

- React and Vite provide one local browser app. UI state uses React hooks. A single durable snapshot avoids a second client store. The lazy Three.js scene consumes stage, event ID, character mood and visual preferences. Its render loop cannot grade or write progress.
- The synthetic seed and parameterized questions in `src/content/bank.ts` are deterministic. `src/domain/planner.ts` ranks one eligible activity per concept by priority, activity, weakness, status, urgency, recent performance, time and energy. The optional exam date is unset. Fresh sets are finite. A user override chooses from eligible missions only.
- `src/domain/engine.ts` applies typed actions without I/O. Each accepted command produces an identified event containing its action, letting tests replay the synthetic seed. Attempts keep the original choice and grade separate from a correction. The evidence model distinguishes practice, verification, investigation and delayed review. Timed and integrated assessments are deferred.
- `src/storage/sandbox.ts` compares the expected revision inside one IndexedDB read-write transaction. Each accepted save replaces the full snapshot, including events and attempts, together. This is appropriate for a small demo bank. A stale tab reloads the newer snapshot on its next save. Local storage holds only cosmetic preferences. Reset replaces the sandbox after confirmation.
- The date advances only through Settings. Real wall time, an exam deadline and scores are never inferred. The prototype estimates a short activity within the chosen budget. It does not generate enough material to fill a long session.

## Prototype evidence gates

These defaults are synthetic design decisions. They have not been verified against any existing study system.

A practice result alone never changes status. Two consecutive successful, distinct, fresh unhinted retests in one set can propose provisional mastery. Approval schedules review in three synthetic days. A provisional concept requires two fresh correct due items for a retention proposal. Successful recall on an already supported concept simply reschedules it. The normal retention interval is seven days. Two independent misses on a delayed check and its follow-up, both with reported conceptual errors, can propose targeted remediation. A rejected or invalidated claim needs fresh verification. Only approval commits a status change. Ending on a completed pair still opens its checkpoint. Worked solutions that could hint the next independent item are deferred to review or summary.

The diagnosis is self-reported. A concept gap gets a worked explanation and practice, a slip goes to focused practice, uncertainty gets a new question. A suspected retention gap is investigated before repair. The demo collects evidence at a single-concept checkpoint, with a list supporting multiple pending cards.

## Future milestones

See the [canonical development roadmap](ROADMAP.md) for dependencies, authorization and acceptance.

## Phase 1 scope amendment · December 12

The living bedroom and local soundscape are part of Phase 1. The adult orange tabby has no white coat markings. Its household routine is independent of study outcomes. Four kitten workers travel along the factory aisle to real study stations and have individual idle gestures. The seated avatar, standing fan, monitor, lighting and work line have representative procedural motion. Motion must continue during a question without delaying input. Reduced motion uses demand rendering and still poses.

- The scene reads station, event identity and mood. Waypoints, gait and pose blends live in `src/scene`. The scene may signal occasional sound cues. It cannot submit commands, create learning evidence or change a grade. No navigation library is required.
- Conveyor movement uses the saved action along with its event ID. The scene opens at the saved station pose. A fresh start, answer, continuation or diagnosis in active study can move the block and run the belt. Pause, resume and settings changes keep the conveyor settled. The tabby and worker idle gestures continue independently.
- The mixer is available from Home and during study. The six music styles each have four synthesized variations. No music, pause, next, shuffle, named presets, mute and five gain controls operate independently of study. The browser unlocks audio on an interaction. Loading a saved session does not replay old rewards. Master and category mute ramp to zero over 16 ms.
- When that first interaction is Lock In, the mixer can hold the latest saved effect for up to 800 ms while Web Audio resumes. The cue plays at most once and follows the current mute settings.
- `src/audio/sound.ts` creates original music, generated noise beds and cue tones locally with Web Audio. No samples, recordings, game music or external streams are bundled. The audio has no third-party licensing or attribution requirements. The preferences in `demo-audio` are cosmetic localStorage data. IndexedDB remains the only study store.
- This amendment does not authorize migration, tutoring services, paid fallbacks, new rewards, or additional phases.

See [visual QA](VISUAL_QA.md#defects-fixes-and-remaining-limits) for current limitations and device coverage.
