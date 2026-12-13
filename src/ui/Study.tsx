import { useState } from 'react'
import {
  Check,
  CircleCheck,
  ArrowRight,
  CircleAlert,
  Pause,
  ClipboardCheck,
  BookOpen,
  Search,
  ThumbsUp,
  X,
  RotateCw,
  PencilLine,
  PawPrint,
} from 'lucide-react'
import { currentAttempt, effectiveCorrect } from '../domain/engine'
import { questions, lessons } from '../content/bank'
import { plan } from '../domain/planner'
import type { State, Action, Attempt, Diagnosis, Proposal, Question } from '../domain/types'
import { activities, relativeDate } from './labels'

type StudyProps = { state: State; send: (action: Action) => void }
const diagnoses: [Diagnosis, string, string][] = [
  ['misconception', 'I used the wrong rule', 'I misunderstood the relationship or units.'],
  ['execution error', 'I made a calculation slip', 'I knew the rule but missed a step or misread a value.'],
  ['uncertain', 'I’m not sure', 'I guessed or need another question to tell.'],
]
function Choices({ question, send }: { question: Question; send: StudyProps['send'] }) {
  const [choice, select] = useState<number>()
  return (
    <>
      <h1>{question.prompt}</h1>
      <div className="answers">
        {question.choices.map((option, i) => (
          <button key={i} aria-pressed={choice === i} onClick={() => select(i)}>
            <b>{'ABCD'[i]}</b>
            {option}
            {choice === i && <Check />}
          </button>
        ))}
      </div>
      <button
        className="primary"
        disabled={choice === undefined}
        onClick={() => choice !== undefined && send({ type: 'answer', questionId: question.id, choice })}
      >
        Check answer <ArrowRight />
      </button>
    </>
  )
}
function Review({ state, send, proposal: p }: StudyProps & { proposal: Proposal }) {
  const [editing, edit] = useState(false)
  const concept = state.concepts.find((c) => c.id === p.conceptId)!
  const evidence = state.attempts.filter((a) => p.evidenceIds.includes(a.id))
  const gaps = state.weaknesses.filter((w) => w.conceptId === p.conceptId && w.status !== 'resolved')
  return (
    <article>
      <h1>{concept.name}</h1>
      <div className="change">
        <span>{p.from}</span>
        <ArrowRight />
        <strong>{p.to}</strong>
      </div>
      <h3>Supporting evidence</h3>
      {evidence.map((a) => {
        const q = questions.find((q) => q.id === a.questionId)!
        return (
          <details key={a.id} open={editing || undefined}>
            <summary>
              {activities[a.activity]} · {effectiveCorrect(a) ? 'Correct' : 'Incorrect'}
            </summary>
            <p>{q.prompt}</p>
            <p>
              Selected {q.choices[a.choice]} · Key {q.choices[q.answer]}
            </p>
            <p>{q.explanation}</p>
            {editing && (
              <button
                className="secondary"
                onClick={() => send({ type: 'correct', proposalId: p.id, attemptId: a.id })}
              >
                Mark as {effectiveCorrect(a) ? 'incorrect' : 'correct'} and recheck
              </button>
            )}
          </details>
        )
      })}
      <p>
        <b>Active weaknesses</b> · {gaps.map((w) => w.diagnosis).join(', ') || 'None'}
      </p>
      <p>{p.nextAction}</p>
      {p.due && <p>Proposed review · {relativeDate(state.day, p.due)}</p>}
      <button className="primary" onClick={() => send({ type: 'approve', proposalId: p.id })}>
        <ThumbsUp />
        Approve
      </button>
      <button className="secondary" onClick={() => send({ type: 'reject', proposalId: p.id })}>
        <RotateCw />
        Request another retest
      </button>
      <button className="plain" onClick={() => edit(!editing)}>
        <PencilLine />
        {editing ? 'Cancel correction' : 'Correct a grade'}
      </button>
    </article>
  )
}
// A worked solution between two independent items can teach the rule being tested.
function deferSolution(attempt: Attempt, previous: Attempt | undefined, provisional: boolean) {
  if (attempt.activity === 'retention' && !attempt.correct) return true
  if (attempt.activity !== 'retest' && !(attempt.activity === 'retention' && provisional)) return false
  return attempt.correct && !(previous?.activity === attempt.activity && previous.correct)
}
function Summary({ state, send }: StudyProps) {
  const session = state.session!
  const attempts = state.attempts.filter((a) => a.sessionId === session.id)
  const events = state.events.filter((e) => e.sessionId === session.id)
  const independent = attempts.filter((a) => a.independent)
  const updated = events.some((e) => e.type === 'mastery.approved')
  const concept = state.concepts.find((c) => c.id === session.mission.conceptId)!
  const next = plan(state)[0]
  const exhausted = (events.at(-1)?.detail as { reason?: string })?.reason === 'fresh items exhausted'
  return (
    <>
      <PawPrint className="gold" size={38} />
      <h1>Session summary</h1>
      <p>
        {concept.name} · {concept.mastery}
      </p>
      <div className="stats">
        <p>
          Correct answers{' '}
          <b>
            {attempts.filter(effectiveCorrect).length} / {attempts.length}
          </b>
        </p>
        <p>
          Independent evidence{' '}
          <b>
            {independent.filter(effectiveCorrect).length} / {independent.length}
          </b>
        </p>
        <p>
          Retention checks passed{' '}
          <b>{attempts.filter((a) => a.activity === 'retention' && effectiveCorrect(a)).length}</b>
        </p>
      </div>
      <div className="note">
        <h3>{updated ? 'Mastery change approved' : 'Mastery unchanged'}</h3>
        {concept.due && <p>Review · {relativeDate(state.day, concept.due)}</p>}
        {attempts.some((a) => a.corrected !== undefined) && (
          <p>Grade reviewed. Original answers preserved.</p>
        )}
        {concept.needsRetest && <p>Fresh verification is still needed.</p>}
      </div>
      {exhausted && <p>No fresh items remain for this step. Your answers are saved.</p>}
      {attempts.some((a) => a.activity === 'retention' || a.activity === 'retest') && (
        <details>
          <summary>Review check answers</summary>
          {attempts.filter((a) => a.activity === 'retention' || a.activity === 'retest').map((a) => {
            const q = questions.find((item) => item.id === a.questionId)!
            return (
              <div key={a.id}>
                <p><b>{q.prompt}</b></p>
                <p>Selected {q.choices[a.choice]} · Key {q.choices[q.answer]}</p>
                <p>{q.explanation}</p>
              </div>
            )
          })}
        </details>
      )}
      {next && (
        <>
          <h3>Recommended next</h3>
          <p>
            {state.concepts.find((c) => c.id === next.conceptId)?.name} · {activities[next.activity]}
          </p>
        </>
      )}
      <button className="primary" onClick={() => send({ type: 'home' })}>
        Back home <ArrowRight />
      </button>
    </>
  )
}
export default function Study({ state, send, children }: StudyProps & { children?: React.ReactNode }) {
  const session = state.session!
  const { phase, mission } = session
  const question = questions.find((q) => q.id === session.questionId)
  const concept = state.concepts.find((c) => c.id === mission.conceptId)!
  const attempt = currentAttempt(state)
  const previous = state.attempts.at(-2)
  const deferred = attempt && deferSolution(
    attempt,
    previous?.sessionId === session.id ? previous : undefined,
    concept.mastery === 'provisional mastery',
  )
  const next = () => send({ type: 'next' })
  const inSet = phase !== 'summary' && phase !== 'checkpoint'
  return (
    <aside className="panel study" aria-live="polite">
      {inSet && (
        <div className="row between">
          <h2>{concept.name}</h2>
          <button className="text-button" onClick={() => send({ type: 'pause' })}>
            <Pause size={15} />
            Pause
          </button>
        </div>
      )}
      {phase === 'question' && question && (
        <>
          <div className="tags">
            <span>{activities[question.purpose]}</span>
            <small>
              {question.purpose === 'retest' || question.purpose === 'retention'
                ? 'No hints'
                : 'Synthetic question'}
            </small>
          </div>
          {question.purpose === 'repair' &&
            state.attempts.findLast((a) => a.conceptId === concept.id && a.diagnosis)?.diagnosis ===
              'execution error' && (
              <p>Check the units and the operation, then calculate one step at a time.</p>
            )}
          {question.purpose === 'investigate' && <p>Try this fresh question to narrow down the gap.</p>}
          <Choices key={question.id} question={question} send={send} />
        </>
      )}
      {phase === 'feedback' && question && attempt && (
        <>
          <h1 className={attempt.correct ? 'good' : 'caution'}>
            {attempt.correct ? <CircleCheck /> : <CircleAlert />}
            {attempt.correct ? 'Correct!' : 'Not quite'}
          </h1>
          <p>{question.prompt}</p>
          <div className="note">
            <h3>Your answer · {question.choices[attempt.choice]}</h3>
            {deferred ? (
              <p>Review the solution in your summary after the independent check.</p>
            ) : (
              <>
                {!attempt.correct && <p>Correct answer · {question.choices[question.answer]}</p>}
                <p>{question.explanation}</p>
              </>
            )}
          </div>
          <p className="row saved">
            <Check />
            {attempt.independent ? 'Independent evidence saved' : 'Practice evidence saved'}
          </p>
          {!attempt.correct && attempt.activity === 'retention' && (
            <p>Retention miss recorded. Your previous mastery still stands.</p>
          )}
          <button className="primary" onClick={next}>
            {attempt.correct ? 'Continue' : 'Investigate mistake'}
            <ArrowRight />
          </button>
        </>
      )}
      {phase === 'diagnosis' && (
        <>
          <h1>
            <Search />
            What happened?
          </h1>
          <p>Choose what best describes your reasoning.</p>
          <div className="diagnoses">
            {diagnoses.map(([diagnosis, title, subtitle]) => (
              <button key={diagnosis} onClick={() => send({ type: 'diagnose', diagnosis })}>
                <strong>{title}</strong>
                <small>{subtitle}</small>
              </button>
            ))}
          </div>
        </>
      )}
      {phase === 'lesson' && (
        <>
          <h1>
            <BookOpen />
            Guided repair
          </h1>
          <p>Let’s revisit the rule before trying a fresh example.</p>
          <div className="note">{lessons[concept.id]}</div>
          <button className="primary" onClick={next}>
            Try focused practice <ArrowRight />
          </button>
        </>
      )}
      {phase === 'checkpoint' && (
        <>
          <h2>
            <ClipboardCheck className="gold" />
            Mastery review · {state.proposals.length}
          </h2>
          <p>Only approval changes your current status.</p>
          {state.proposals.map((p) => (
            <Review key={p.id} state={state} send={send} proposal={p} />
          ))}
          {!state.proposals.length && (
            <button className="secondary" onClick={next}>
              View summary
            </button>
          )}
        </>
      )}
      {phase === 'summary' && <Summary state={state} send={send} />}
      {children}
      {inSet && (
        <button className="plain" onClick={() => send({ type: 'end' })}>
          <X />
          End session
        </button>
      )}
    </aside>
  )
}
