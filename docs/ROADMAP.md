# ASVAB Study Factory development roadmap

The Factory is a local-first ASVAB study environment. Its recognizable bedroom and living factory reflect real learning activity. The long-term goal is to preserve the owner's existing instructional methodology and continue from verified progress with one entry per answer.

[Current state](CURRENT_STATE.md) records the accepted checkpoint, evidence and open items. [Architecture and approved scope](ARCHITECTURE.md) describe Phase 1 behavior. Pending milestones below describe planned work. Each requires explicit authorization. Stop at the authorized milestone's exit and record the evidence and remaining limitations.

| Milestone | Status and entry dependency |
| --- | --- |
| Phase 1 · Playable mock prototype | Complete. See the local checkpoint and closure evidence in [current state](CURRENT_STATE.md). |
| Phase 1.5 · ChatGPT Plus integration feasibility | Authorized spike completed locally. [Suitable with documented limitations](PHASE_1_5.md). Merged into `main` with owner approval. The feature branch and milestone tag are on GitHub. |
| Phase 1.75 · Original Learning OS methodology parity | Awaiting authorization, a Phase 1.5 determination and an owner-supplied read-only methodology brief. Original rules outside supplied evidence remain unknown. |
| Phase 2 · One-time real progress migration and personalized MVP | Awaiting authorization, validated methodology parity and an owner-supplied verified progress snapshot. |
| Phase 2.5 · Real learning experience validation | Awaiting authorization and an accepted personalized MVP. Daily readiness requires evidence and owner approval. |
| Phase 3 · Expansion, polish and maintenance | Deferred until usefulness is demonstrated and further work is authorized. |

## Phase 1 · Playable mock prototype

Build an enjoyable, recognizable study environment with exclusively labeled synthetic content. The local browser app includes the photo-inspired low-poly bedroom, chunky seated avatar, autonomous grown orange tabby and four differently colored kitten workers. Representative idle, study, work, walking and resting motions coexist with environmental and machinery animations. Study actions drive the line and worker assignments. Music, ambience and effects are synthesized locally with persistent controls.

A prominent **Lock In** starts a recommendation using time, energy and synthetic learning state. The finite synthetic curriculum supports correct and incorrect answers, conceptual, execution and uncertain diagnoses, guided repair, independent retests, evidence-based proposals, review at grouped checkpoints, delayed retention and failure investigation, summaries and local persistence. Source → Attempt → Diagnose → Repair → Retest → Retain can branch, skip or revisit stations. Mastery and temporary workstation activity are separate.

Acceptance requires a documented local launch, passing technical and workflow checks, completed visual, interactive and audio QA within its recorded coverage, zero unresolved P0/P1 defects and a stable local Git checkpoint. The mock prototype uses no real study data, paid services, external AI or API key. See [technical acceptance](ACCEPTANCE.md) and [visual, interactive and audio QA](VISUAL_QA.md) for verified behavior and coverage limits. The checkpoint closes Phase 1. The personal trial and later product work remain separate.

## Phase 1.5 · ChatGPT Plus integration feasibility

Determine whether the owner's existing ChatGPT Plus plan can support integrated ASVAB tutoring without a separately purchased API key or mandatory incremental operating costs. Run an isolated spike using synthetic data. Prefer official subscription integration, with a secure local authentication bridge if appropriate. The fallback is local study with external ChatGPT tutoring as needed.

Official references checked December 12, 2026. The [dated results](PHASE_1_5.md) distinguish documented support, observed access and untested cases. Recheck preview behavior before expanding use.

- [Sign in with ChatGPT](https://developers.openai.com/siwc)
- [Token sharing for open source](https://developers.openai.com/siwc/token-sharing-open-source)
- [Sign in with ChatGPT cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt)
- [Preview limitations](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
- [Sign in with ChatGPT terms](https://openai.com/policies/sign-in-with-chatgpt-terms/)

Test official sign-in and consent, account and plan eligibility, allowed subscription usage, model discovery, actual inference, streaming where supported and structured output. Test ASVAB correctness, conceptual and execution diagnosis, uncertainty, guided tutoring, response latency and context efficiency. Exercise usage limits, expiry, revoked access, offline behavior and graceful failure and recovery.

Allow AI to propose personalized explanations, guided lessons, assessments of open-ended reasoning, complex diagnoses, adaptive recommendations and clearly labeled generated practice. Keep known-answer grading, basic calculations, scheduling, evidence persistence and validation, mastery approval, animations, reports and duplicate prevention deterministic and local. Validate proposals locally. AI has no direct mastery or uncontrolled write authority.

Send only the concept, question, response, relevant evidence and necessary instructional rules. No repository-wide, curriculum-wide or history-wide payloads or unnecessary background inference. Prohibit unofficial authentication, cookie or session-token extraction, unsupported endpoints, limit bypasses, frontend or committed credentials, silent separately billed usage, automatic credit purchases, mandatory paid keys, unauthorized deployment and live Learning OS access.

**Exit.** Produce the synthetic feasibility implementation and a dated requirement-by-requirement report with pass, fail, blocked or not-tested results and actual test scope, authentication, inference, educational correctness, latency, output reliability, usage, billing, security and limitations. Classify the route as suitable for continued implementation, suitable with limitations or not currently suitable. Document blockers and evaluate the approved local/external tutoring fallback if needed. Preserve the local prototype and stop before real data or daily tutoring. Choose an AI implementation strategy only after the determination.

## Phase 1.75 · Original Learning OS methodology parity

Preserve the original instructional rigor before migrating records. Compare against a read-only methodology brief explicitly supplied by the owner. The brief is separate from the existing backend structure brief and the future snapshot. Treat unsupplied or unverifiable rules as unknown. Direct Learning OS access, tutoring history and reserved questions are outside scope.

Build a parity matrix with original verified behavior, current Factory behavior, differences, whether intentional, required changes and verification method. Cover these areas:

- Tutoring philosophy, diagnostic administration, baseline interpretation, subsection priorities, curriculum coverage, prerequisites and session planning.
- Adaptive difficulty, guided conceptual instruction, independent practice, active recall, timed practice and assessment grading.
- Conceptual, execution and uncertain diagnosis, weakness classification, targeted remediation and fresh independent retesting.
- Mastery evidence, delayed retention, spaced scheduling, concept and subsection progression, exam readiness, historical evidence, resumption, context efficiency and question sourcing.

Preserve the exact mastery statuses `unexplored`, `prior knowledge check`, `foundation`, `targeted remediation`, `provisional mastery` and `delayed retention supported`. Track coverage, immediate performance, independent performance, retention, integration and timed performance separately. Use evidence-based adaptive thresholds with fresh, appropriate, independent, no-hint evidence. Investigate retention failures before proposing demotion. Group mastery approvals at natural checkpoints. Routine answers and evidence accumulation need no approval. Distinguish conceptual misunderstandings from execution mistakes and uncertainty, and avoid reteaching for a slip. XP levels and unsupported percentages fall outside the mastery model.

Prioritize legitimate, license-compatible ASVAB sources, label generated questions and keep reserved diagnostics separate from ordinary practice and out of tutoring. Adapt recommendations at opening to available time and energy, exam timeline, schedule and circumstances, subsection and concept priorities, weaknesses, retention deadlines, prior evidence, readiness and available content. Minimize daily setup.

Address missing or oversimplified mechanics and document intentional changes and rationale. If Phase 1.5 supports a provider, use it where appropriate while enforcing learning invariants locally. Test equivalent instructional behavior using synthetic data.

**Exit.** Deliver the supplied-brief comparison and completed matrix, implemented significant gaps, documented deviations and unknowns, question-sourcing policy and tests for assessment, tutoring, mastery and retention. Validate parity against evidence and report limitations. Stop before progress import. Readiness for primary daily study is evaluated in Phase 2.5.

## Phase 2 · One-time real progress migration and personalized MVP

Continue from verified transferable study progress, including completed learning, weaknesses and reviews. Require completed methodology validation and a dated snapshot explicitly supplied by the owner and exported from verified committed records. Historical progress is authoritative in the original OS. The immutable imported baseline and separate Factory-owned activity jointly inform effective mastery. The original system remains untouched. The Factory accepts each new answer once. No direct inspection, live connection, sync, writeback, daily exports or duplicate manual logging.

### Import contract

Join records through `concept_id`. Observed subsection identifiers are `AI`, `AO`, `AR`, `EI`, `GS`, `MC`, `MK`, `PC`, `SI` and `WK`. Observed concept priorities are `critical`, `high`, `standard` and `lower`. Preserve the Phase 1.75 mastery statuses and evidence dimensions.

- Weakness records use `weakness_id`, `concept_id`, `classification` and `status`. Observed statuses include `investigate`, `monitor`, `repair` and `unassessed skip`. Keep multiple weaknesses per concept.
- Review records may include `concept_id`, `stage`, `last_review`, `next_due`, `linked_assessment_id` and `status`. Observed statuses include `ready` and `scheduled`. Use `next_due` for scheduling. Derive the last verified retest date from the latest known retest assessment linked to an attempt containing the concept ID. `last_review` alone does not establish an independent retest.
- Observed values may be incomplete. Keep unknowns explicit and preserve supplied prose subsection priorities without fabricating structured ranks.
- Version the contract. Include snapshot timestamp, verified source event ID, concept IDs and available names, subsection organization and available priorities, mastery, evidence dimensions, active and relevant historical weaknesses, review schedules, available verified retest dates and results, and explicitly included useful assessment summaries and verified continuation point.
- Exclude raw answer logs, chat transcripts, reserved diagnostics, hidden question banks, full Learning OS instructions, credentials and unrelated personal data.

Validate relationships, duplicate IDs, unknown statuses, staleness and conflicts before committing. Preview affected records, provenance and date. Reject invalid or corrupted files atomically and make repeated imports idempotent. Preserve the immutable baseline and separate subsequent evidence. Spot-check against the supplied export. Report the export's provenance and verification claims within that scope. Independent live source-event verification is outside scope.

### Personalized study

Confirm exam timeline, typical availability, subsection priorities and relevant preferences in quick onboarding. Use imported state, validated methodology and suitable content for meaningful recommendations without scripted demo scenarios or detailed daily setup. Enable real AI tutoring only through a route established as supported and acceptable in Phase 1.5.

**Exit.** Show successful transfer and continuation with preserved mastery, weaknesses and retention schedules, independent persistence of Factory evidence, real-state recommendations and one answer entry. Verify integrity, idempotency, exclusion of prohibited material and preservation of unknowns. No fabricated records, duplicate writes, live OS changes or additional required paid subscription. Stop at personalized MVP acceptance and leave daily-readiness judgment to Phase 2.5.

## Phase 2.5 · Real learning experience validation

Evaluate daily-use readiness after the personalized MVP. Measure tutoring and explanation correctness, adaptive recommendations, difficulty, diagnosis and weakness identification, remediation, mastery and retention rigor, question sourcing, session continuity, responsiveness, AI latency and subscription efficiency where applicable, data integrity, motivation and long-term usability.

Test a new concept, known weakness, conceptual misunderstanding, execution slip, uncertain reasoning, guided lesson, independent retest, mastery promotion, failed retention, timed assessment, short low-energy and longer high-energy sessions, an approaching deadline, pause and resume, and AI unavailability. Check that activity, evidence and scene feedback agree.

Run five sessions with lengths suited to the owner's schedule. Record whether study can begin within ten seconds under normal conditions, the next activity is clear, each answer is entered once, administration is negligible, recommendations and explanations are useful, rigor holds, the environment motivates, performance is smooth on the owner's machine, mandatory additional cost is zero and the owner prefers it for daily study. Long-term learning outcomes require subsequent observation.

**Exit.** Produce an evidence-backed readiness report recommending ready for primary daily use, ready with documented limitations or not ready with specific improvements required. Resolve significant methodology, reliability or usability issues before changing the daily workflow. Stop and obtain explicit owner approval before declaring the Factory primary.

## Phase 3 · Expansion, polish and maintenance

Prioritize authorized enhancements from actual usage, owner feedback and observed bottlenecks after usefulness is demonstrated. The following are deferred options outside initial personalized MVP acceptance.

- **Visual** · Refine models, individual personalities, gaits and pose transitions, lighting, shadows, day and night atmosphere, room customization, accessories, environmental interactions and machinery motion.
- **Audio** · Add instrumental music, ambience, character sounds, smoother transitions, presets, optional spatial audio and optional supported personal music.
- **Learning** · Expand curriculum, legitimate sources, adaptive planning, diagnostics, assessment formats, retention optimization, tutoring responsiveness and context efficiency.
- **Analytics** · Add daily and weekly reports, bottlenecks, independently verified mastery trends, weakness resolution, retention, meaningful throughput, study efficiency and evidence-supported readiness.
- **Technical** · Improve performance, local backup and recovery, Factory-owned exports, launcher, testing and maintainability. Consider desktop packaging or separately approved hosting.

Permanent exclusions unless explicitly reconsidered are manual conveyor management, pet upkeep, missed-day penalties, mandatory streaks, easy-question XP farming, unnecessary runtime agents, unsupported AI integrations, mandatory paid APIs and live synchronization or writeback to the original Learning OS.

**Exit.** Define the learning, motivation, usability or maintenance benefit and verification criteria for each authorized increment. Verify the agreed change and relevant regressions, record results and stop at that increment. Listing a possibility here confers no authorization.
