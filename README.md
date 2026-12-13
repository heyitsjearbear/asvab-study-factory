# ASVAB Study Factory

A playable, local-first study sandbox. All nine concepts, 144 multiple-choice items, schedules and prior statuses are synthetic. The demo clock starts on January 10, 2099. No account or API key is needed.

![Study Factory Home with the 3D bedroom and the recommended synthetic mission](docs/qa-evidence/layout/laptop-home.jpg)

## Phase 1 features

- A low-poly 3D bedroom with a studying avatar, an autonomous orange cat and four kitten workers who respond to study activity.
- Adaptive local recommendations, guided repair, independent retests, delayed recall and mastery reviews that require approval.
- Local progress and session resumption, reduced motion and a configurable soundscape with persistent preferences.

Built with TypeScript, React, Vite, Three.js and React Three Fiber. Study progress lives in IndexedDB. Audio is synthesized with Web Audio.

Phase 1 is complete as a mock prototype. The separate [Phase 1.5 feasibility spike](docs/PHASE_1_5.md) adds optional ChatGPT plan tutoring for synthetic practice. Real progress migration remains deferred. The bank is finite, the clock is simulated and narrow study layouts can put the room below the fold. See [current state](docs/CURRENT_STATE.md) and the [development roadmap](docs/ROADMAP.md).

## Run locally

Use a recent Node.js release (tested on Node 26.5) with npm. From the repository root run

```sh
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173). Keep this origin and browser profile to see the same IndexedDB progress. Stop the terminal with Control-C. A WebGL2-capable browser is recommended. Packages download at install time. Study content, fonts and graphics run locally.

## Optional ChatGPT tutor · local feasibility branch

After `npm ci`, use `npm run tutor` on macOS with Node 26 and an unlocked Keychain. It builds the same app and opens a paired default-browser tab on 127.0.0.1:5174. Use the tab it opens. A different profile or embedded browser cannot use the connection. This origin has its own synthetic progress and audio settings. Stop with Control-C. Restart the command if pairing is lost. Use `npm run dev` on 5173 for the original local-only workflow.

1. Open **Synthetic · Connect ChatGPT**. Read the disclosure and choose **Continue with ChatGPT**. Use your own eligible personal account at OpenAI and decide whether to allow plan usage. Return to the Factory and use **Check connection** if needed.
2. Choose **Check available models**. The account must grant plan permission. The tested choice is GPT-6.1-Sol when listed.
3. Check [ChatGPT Usage](https://chatgpt.com/settings/usage). Disable app credit use or save a weekly Factory limit below 100%. Confirm only after verifying the saved setting, then choose **Enable for this run**. Recheck before use if settings change. The Factory cannot inspect those switches. The plan allowance is shared. No paid fallback is configured.
4. Close the panel, **Lock In**, and check a practice answer. **Ask ChatGPT** sends that synthetic item, key, response, relevant diagnosis or lesson, optional note and at most one previous suggestion to OpenAI. Use synthetic notes only. The stream shows progress until the validated suggestion is ready. Respond with **Ask follow-up** or use the existing local study actions. No hints are available during independent questions.
5. Use the header for model selection, reconnect, cancellation of pending sign-in or **Disconnect**. A demo reset affects study data separately. Local sign-out retains the registration for reconnection. For full access removal, disconnect in ChatGPT Settings. See [security boundaries](docs/ARCHITECTURE.md#adr-15--direct-chatgpt-plan-access-from-a-local-bridge).

## Study

Press **Lock In** for the current recommendation. Time is a planning budget, so a short synthetic set can finish early. Energy and duration affect recommendations. **Change** or **Study** picks a different available concept. Select one answer, check it, then continue. Pause preserves the last saved step. **Progress** shows concept status and review timing. Settings adjusts the avatar shirt and motion, advances the demo day and can reset the sandbox after confirmation.

## Replay from a fresh demo

Use **Settings → Reset demo → Yes, reset demo** between scenarios. This clears only this app’s demo progress and preferences.

- **A · Verify Ohm’s law.** Keep 20 minutes and Normal. Lock In and answer **3 A**, then **9 A**, then **6 Ω**, checking and continuing after each. Reload on the mastery card to test persistence. Approve to schedule a delayed check in three demo days. Alternatively request a fresh pair or correct a grade to reevaluate the evidence.
- **B · Diagnose a mistake.** Use the same opening but choose **2 A**. Investigate the mistake. A wrong rule opens a short lesson, a calculation slip goes straight to focused practice, and uncertainty leads to a discriminating question. A miss alone never changes mastery.
- **C · Investigate retention.** Set **10 minutes** and start Measurement conversions. Choose **8 cups** and report a wrong rule. On the follow-up, deliberately miss again and confirm a wrong rule. Inspect the evidence before approving a return to targeted remediation. Select conversions again for guided repair.

## Develop and verify

Use `npm run dev` for development, `npm run test` for unit tests and `npm run build` for a production build. Run the checks in order because the end-to-end runner builds its own preview.

```sh
npm run check
npx playwright install chromium
npm run e2e
```

See [architecture and scope](docs/ARCHITECTURE.md), [acceptance](docs/ACCEPTANCE.md), [current state](docs/CURRENT_STATE.md) and the [roadmap](docs/ROADMAP.md).

## Room movement and sound

With Reduce motion off, leave Home or an unanswered question open to see the orange cat move between the bed, rug and desk. The four kittens walk along the raised aisle as the activity changes. Their movements never gate the next answer. Settings lets you turn off motion.

Use **Soundscape** in the header during study to change the mix without losing your selected answer. The first click enables local playback. Cozy Study is the initial mix. Pick Living Bedroom for room sounds without music, Silent to switch everything off, or use the separate mute buttons and volume sliders. Pick a style and use play, pause, next or shuffle for instrumental variations. Settings and demo reset apply to sound preferences too. Audio uses no downloads or subscription.

The [scope and audio provenance](docs/ARCHITECTURE.md) and [independent acceptance audit](docs/ACCEPTANCE.md) describe the evidence and limits.

## Assets and licensing

The room, characters, factory artwork and icon are original project assets. The screenshots show the application with its synthetic demo data. The supplied photo and other personal reference images are excluded from the repository. Sound effects, ambience and music are synthesized in the app from project code with no external samples or recordings.

The interface uses Nunito Sans by the Nunito Sans Project Authors, supplied through Fontsource under the SIL Open Font License 1.1. The package includes the full license. Dependency packages retain their own licenses. [Nunito Sans](https://github.com/Fonthausen/NunitoSans).

A project software license has not been selected.
