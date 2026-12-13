# Phase 1 independent acceptance audit

> The [Phase 1 closure record](CURRENT_STATE.md) supersedes the packaged Playwright blocker recorded in this audit. The historical results below reflect the audit environment.

December 12, 2026 · **Functional scenarios passed. The packaged end-to-end gate remains unverified.** No open P0 or P1 found. The five-session learner evaluation is still pending.

The subsequent [visual, interactive and audio QA](VISUAL_QA.md) records screenshots, fresh browser results, 57 automated checks, the first-click audio and scene synchronization fixes, and remaining coverage limits.

## Findings and fixes

| Severity | Finding | Disposition |
| --- | --- | --- |
| P0 | No data corruption reproduced. | A simultaneous conflicting answer, delayed retry after reset and aborted write all preserved the correct snapshot. |
| P1 | The adult cat and four kittens were fixed to their starting positions. | Fixed with an autonomous household route, raised worker aisle, articulated paws, staggered idle actions and event-driven station changes. The adult coat is orange throughout, including sleep. |
| P1 | Ending on the second passing answer could consume a complete pair without review. Feedback could also teach the next independent check. | Fixed. End opens review for complete evidence. The first retest, first provisional recall and missed retention check defer solutions when another independent check may follow. |
| P1 | Depleted repair paths could hide a usable verification pair or due recall. Storage denial or a closed connection could strand study. | Fixed planner fallback, cosmetic storage isolation, IndexedDB reconnect and retry. |
| P2 | Weak approval revalidation, date changes during a set, invalid commands advancing revisions and rapid input loss. | Fixed adjacency, freshness, due dates and clock guards. Invalid commands preserve revisions. Pending duration edits coalesce. Reset and replaced sessions clear stale selections. |
| P2 | Reload could replay a milestone. The shadow filter was obsolete. | Fixed event initialization and selected the supported shadow filter. |
| P3 | Predictable synthetic answer positions, short musical loops, occasional occlusion behind machines and a discrete switch into the curled sleep pose. | Deferred. Preserved answer indices for existing evidence. Detailed shelf sorting, full kitten sit/stretch routines, decorative motion, hover sounds and spatial audio remain outside this representative pass. No accessory-unlock event exists. |

## Acceptance evidence

| Area | Result and independent evidence |
| --- | --- |
| Scope, architecture, isolation and cost | **Pass.** Nine synthetic concepts and 144 items. Deterministic rules, content, snapshot storage, UI, read-only scene and optional audio are separate. No new packages. All nine observed page assets came from loopback. No live Learning OS access, import, remote Git, tutor calls, credentials, streaming, billing or deployment. The tutor is a type-only boundary. |
| Planning and launch | **Pass.** Normal at 20 minutes suggested Ohm’s law. Tired or 10 minutes selected due conversions. One Lock In click to visible answer controls took 281 ms in one automated sample. Rapid custom 180 persisted. A 45-minute Energized override and Fractions selection worked. |
| A · Independent verification | **Pass.** Entered 3 A, 9 A, 6 Ω. The first retest gave no worked hint. End after the second opened a two-item checkpoint, preserved through reload. Approval produced provisional mastery and a three-day review. A corrected grade left 2/3, unchanged mastery and fresh verification required. Rejection requested a new pair. |
| B · Diagnosis and repair | **Pass.** A 2 A miss survived pause and reload at diagnosis. Wrong rule led to a lesson, then 30 V guided practice and a new retest. Summary showed 1/2 correct but only 0/1 independent. A slip went directly to focused practice. Uncertainty produced a different 56 V / 7 A question, then verification. |
| C · Failed retention | **Pass.** 8 cups preserved supported status and withheld the key. A second miss of 21 yards for 21 feet plus two wrong-rule reports opened review. Only approval changed status to targeted remediation. Reselecting conversions opened guided repair. Automated cases also cover successful due recall and unconfirmed failures. |
| Persistence and duplicates | **Pass.** Double click logged once. Two real tabs chose 3 A and 2 A. The stale tab displayed the winning 3 A and emitted no duplicate effect. With localStorage blocked, a 5/14 answer survived reload via IndexedDB. |
| Layout, animation and performance | **Pass in the local browser.** Inspected 1440×900 and 390×844, plus 745 and 320 px headers. Phone scroll width was 390 px. Reduced motion stopped continuous drawing. Controls stayed usable through movement. Measurements below are browser render-loop averages, not device-wide or battery benchmarks. |
| Soundscape | **Pass at the browser output.** Music changed while the selected answer stayed pressed. Tested lo-fi, electronic, piano, ambience only, next, shuffle, pause and mute. Reload restored Rainy Night, electronic, paused, shuffle, muted ambience and 25% character volume. Sources and licenses are in [architecture](ARCHITECTURE.md). |

### Living bedroom observations

Sequential screenshots and frame counters came from the running Three scene. No study input occurred during either interval. The Home run preceded the final orange recolor and quilt-height adjustment. The active run verified those changes with sound enabled.

| View | Uninterrupted observation | Selected frames |
| --- | --- | --- |
| Home | 91.1 s · 5,449 frames · 59.8 fps | 4.0 s stretching on bed, 7.7 s sitting on rug, 11.9 s grooming, 16.9 s looking at line, 22.6 s crossing aisle, 28.7 s returning from desk, 91.1 s asleep |
| Unanswered Ohm’s law question | 91.1 s · 5,468 frames · 60.0 fps | 4.4 s Scout at Attempt and tabby stretching, 13.1 s grooming, 40.3 s sleeping, 69.2 s crossing aisle, 73.2 s sitting by desk, 91.1 s asleep. Same question throughout. |

Observed staggered steps, stops, head and tool movement. No conspicuous wall, furniture or character intersections in sampled frames. The Scout adjusts its helmet, Inspector raises a lens, Engineer moves a wrench and Archivist reads a clipboard. Real transitions assigned Attempt, Diagnose, Repair and Retain to different workers. Tests check foot lift, spacing and all station destinations. Avatar poses include typing, mouse reach, blinking and break stretches. The camera limits direct visibility of the eyes and hands. Fan blades, monitor indicator, desk glow, conveyor markings and active station light animate. Reduced motion uses still poses.

### Sound and test method

A temporary Web Audio analyser sampled five gain outputs. During study, peak absolute samples were 0.01670 master, 0.03520 music, 0.01098 ambience and 0.01055 characters. Effect peaks included 0.01890 on a miss, 0.02326 on a correct answer, 0.02390 on approval and 0.02686 on session completion. Music mute left ambience at 0.03500. Ambience mute left music at 0.00955. Master mute and Silent measured zero at the output. Tests verify a 16 ms mute ramp. Physical speaker output and perceived quality were not assessed.

- **Passed** · `npm run check` ran 54 tests across seven files, strict TypeScript and Vite production build. Baseline was 25 tests. The lazy room bundle is 960.94 kB minified, 260.40 kB gzip. The main JS is 96.53 kB gzip. The Vite chunk warning and Fiber’s Three.Clock deprecation remain. No network dependency audit or cross-browser benchmark was run.
- **Blocked** · `npm run e2e` could not bind 127.0.0.1:4173 (EPERM). Standalone Chromium also failed macOS startup permissions. Playwright listed 12 workflows. No runner pass is claimed. Browser checks instead used Playwright controls on local production bundles served through the existing Vite server on 5173 with test-only storage names, frame counters and audio meters. These probes are absent from the app.
- **Review allocation** · The primary session handled integration, browser review and acceptance. Three GPT-6.2 Sol agents handled evidence and tabby, storage and kittens, and planner and avatar. Audio work reused two of those agents. Two ran at high effort and one at medium. The primary model and effort were inherited, without an independent selection control.

## Five-session evaluation

For each session record time to first question, recommendation clarity, duplicate entry, interruptions, motivation, feedback, rigor and smoothness. Compare with an ordinary study interface after five sessions. This audit authorizes no further phase.
