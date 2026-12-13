# Phase 1 visual, interactive and audio QA

> The [Phase 1 closure record](CURRENT_STATE.md) supersedes the packaged Playwright blocker recorded in this audit. The historical results below reflect the audit environment.

December 12, 2026. **Ready for the five-session personal usability test.** Two defects were fixed and retested. No open P0 or P1 surfaced in the tested workflows. The packaged Playwright run, direct visual comparison with the four concept graphics and physical listening remain unverified.

The audit used the local production bundles in Chromium, Playwright controls, screenshots and DevTools. Each scenario used its own synthetic storage namespace. An audit copy added frame, conveyor and Web Audio measurements. The normal build excludes those probes. All 11 observed requests used the local server.

## Bedroom and living scene

I compared the running room with the original bedroom photo. The white desk, gray chair, sliding closet doors, blue light by the standing fan, corkboard, wall clock, two hats and dark-quilted bed make the room recognizable. The isometric cutaway gives the desk and bed depth and puts the factory line in the foreground. The plank-and-rug floor, warmer pink light, shelves and plants stylize the photo. The left doorway, right-wall garlands, hamper and smaller desk details are absent. The two-variant reference describes chunky and angular styles. The running version follows the chunky direction, with a recognizable one-tap recommendation and distinct learning routes from the dashboard and walkthrough descriptions. The concept graphics could only be evaluated through extracted text after their image transfer failed.

| Character or element | Observed in the browser |
| --- | --- |
| Avatar | Head and upper-body positions changed across idle and focused study. The desk-facing camera partly hides blinking, keyboard and mouse gestures. |
| Adult orange tabby | Changed position on the bed and rug, walked with visible paw steps and tail poses, stopped and curled up. Its coat remained orange in standing and sleeping poses. Larger scale and a separate route distinguish it from the crew. Fine grooming and ear movement were hard to resolve at the default camera distance. |
| Scout | Yellow helmet and block distinguish it. Walked into Attempt on Lock In and changed head and stance independently of the other workers. |
| Inspector | Round glasses and handheld lens distinguish it. Turned and shifted along the line in diagnosis. The uncertain route stayed at Diagnose pending evidence. |
| Engineer | Blue cap and tool distinguish it. Changed position and faced the machinery during repair. Repair and inspection motions share the raised aisle. |
| Archivist | Green cap and clipboard distinguish it. Changed stance and faced the Retain end while delayed recall and reassessment were active. |
| Room and line | Fan, monitor and desk glow varied. The concept block and conveyor responded to saved learning actions. The station highlighted in the room matched the study step. Furniture and workers occasionally occluded one another. No conspicuous wall or furniture traversal appeared in sampled frames. |

Home and an unanswered study question were each left untouched for **91.5 seconds**. The browser averaged about **60 frames per second** with a 17.4 ms overall 95th-percentile frame interval in the active run. This is one local browser sample. Battery, temperatures, hardware-wide CPU and memory were not benchmarked.

- Home sequence [7 s](qa-evidence/motion/idle-07s.jpg) · [37 s](qa-evidence/motion/idle-37s.jpg) · [92 s](qa-evidence/motion/idle-92s.jpg).
- Study sequence [first question](qa-evidence/screens/first-question.jpg) · [55 s](qa-evidence/motion/study-55s.jpg) · [92 s](qa-evidence/motion/study-92s.jpg).

## Study and persistence

| Acceptance area | Result |
| --- | --- |
| Recommendation and launch | **Pass.** Home showed Ohm’s law and the reason for it. One Lock In click took 282 ms to visible answers. A fresh synthetic state with an already-running server and browser took 897 ms from opening through budget and energy changes to the first question. Ten minutes and Tired selected due conversions. These are scripted interaction timings. |
| Correct, incorrect and diagnosis | **Pass.** Correct and incorrect feedback showed the selected answer. Wrong rule opened the lesson, then guided practice and an independent retest. A slip went straight to focused practice. Uncertainty opened a distinct diagnostic question. [Correct](qa-evidence/screens/correct-answer.jpg) · [Incorrect](qa-evidence/screens/incorrect-answer.jpg) · [Repair](qa-evidence/screens/guided-repair.jpg) · [Uncertain](qa-evidence/screens/uncertain-diagnosis.jpg). |
| Retest, review and summary | **Pass.** The first independent solution was withheld while the second question remained. The review survived reload. Approval scheduled a three-day check. Another run requested fresh evidence, and grade correction preserved the original response, changed the summary to 2/3 and required fresh verification. [Retest](qa-evidence/screens/independent-retest.jpg) · [Review](qa-evidence/screens/mastery-review.jpg) · [Summary](qa-evidence/screens/session-summary.jpg). |
| Retention | **Pass.** Two correct due checks supported approval and a new seven-day interval. One missed conversion preserved the previous status. A second independent miss with matching diagnoses supported a return to guided repair, which took effect after approval. [Passed recall](qa-evidence/screens/passed-retention.jpg) · [Miss](qa-evidence/screens/failed-retention.jpg) · [Reassessment](qa-evidence/screens/retention-reassessment.jpg). |
| Save and recover | **Pass for committed actions.** Pause, refresh, reopen and a pending proposal restored the correct step. A double click logged once. In a two-tab conflict the losing tab showed the saved 3 A answer. Blank, zero and 181 disabled launch. Rapid entry of 180 persisted after the save gate reopened. Immediate reload before completion once restored the last committed value of 18. |
| Layout and accessibility | **Pass for primary controls.** Reviewed 1440×900, 1280×720 and 390×844, plus the 320-pixel header. Phone and mixer widths fit without horizontal overflow. Headings and bright text led the eye to the question and next action. Small physical station labels were easier to read in the interface’s station row. At 390 px, all four choices and the submit control fit in the initial study view. Keyboard launch worked in the browser. Adjustment controls and the room can require scrolling on small screens. [Laptop](qa-evidence/layout/laptop-home.jpg) · [Phone Home](qa-evidence/layout/phone-home.jpg) · [Phone Study](qa-evidence/layout/phone-study.jpg) · [Phone mixer](qa-evidence/layout/phone-soundscape.jpg). |
| Reduced motion and offline | **Pass within the running app.** The browser motion preference loaded still mode. With the tab offline and the Silent mix selected, grading worked and persisted through a later reload. The first load and a fresh navigation require the local server. Full-bank exhaustion and the unavailable-WebGL screen were not reproduced in this browser pass. Exhaustion branches are covered by the automated checks. |

## Soundscape

**Pass at the browser signal. Physical output and listening quality not tested.** The fresh app created no audio context before interaction. The first Lock In produced a nonzero effect peak of 0.007642. Music, bedroom ambience and intermittent character output remained present during the unanswered study interval. Three styles gave distinct nonzero music signals, and playback passed multiple loop lengths. Tested style changes, next, shuffle, pause, the named presets and Custom. Muting music left ambience active. Muting ambience left music active. Master mute and Silent measured zero. A volume change, effect mute, track style, pause and shuffle survived reload. The selected answer stayed selected when the mixer closed.

The mixer synthesizes audio locally. It has no third-party audio assets or attribution obligations. Automated checks cover delayed audio unlock, duplicate suppression, unavailable Web Audio and stored preference validation. Short transition tones currently represent machinery activity. Dedicated machinery and conveyor beds are absent. Audible smoothness between tracks and per-cue listening quality were not assessed. [Soundscape](qa-evidence/screens/soundscape.jpg).

## Defects, fixes and remaining limits

| Severity | Disposition |
| --- | --- |
| P2 · First Lock In cue could be dropped during audio unlock | **Fixed.** The mixer holds the latest cue up to 800 ms while the context resumes, with mute and duplicate guards and delayed-resume regression coverage. The browser measured a cue on the very first click. |
| P2 · Conveyor could briefly process on reload, pause or resume | **Fixed.** The scene initializes in the saved station pose and runs the conveyor on fresh applicable learning actions. A browser probe counted 75 processing frames after starting, no additions on pause or resume, zero after reload, and fresh frames after grading. |
| P2 · Phone study room visibility and interrupted settings edits | **Open.** The study panel takes priority on a narrow screen. The room starts at about 807 px at 390×844. An interrupted duration save can restore the last stored value. Committed answers and proposals were preserved in reload and stale-tab tests. |
| P3 · Visual, audio and demo limits | **Deferred.** The avatar’s hands and face deserve a closer view. Some worker props and quiet ambient details are subtle. Approval of a retention downgrade shares the positive approval cue. The Three.Clock deprecation and the 260.50 kB gzip room chunk warning remain. |

- **Passed** · `npm run check` ran 57 tests across seven files, strict TypeScript and the production build.
- **Blocked** · The packaged `npm run e2e` preview server could not bind loopback port 4173. The workflow manifest lists 12 cases. The manual and scripted browser results above came from the existing 5173 server.
- **Allocation** · The primary session ran browser QA and integrated acceptance. Two independent agents handled scene and audio fixes and focused checks, with inherited model and reasoning settings.

Use the [local app](http://127.0.0.1:5173/) for the five-session evaluation. Record launch time, recommendation clarity, feedback and rigor, interruptions, motivation and smoothness. Include a speaker or headphone listen for the mix and its cues.
