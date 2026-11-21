import { useEffect } from 'preact/hooks'
import type { Grade } from '../core/catalog.ts'
import type { Problem } from '../core/draw.ts'
import { erase, hasAnswerDigit, moveScratch, toggleSign, typeDigit, typePoint, type Entry } from '../core/entry.ts'
import type { Verdict } from '../core/mark.ts'
import { Sheet } from './sheet.tsx'

function clockText(ms: number): string {
  const total = Math.floor(ms / 1000)
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function PracticeView(props: {
  grade: Grade
  timed: boolean
  title: string
  index: number
  total: number
  done: boolean[]
  problem: Problem
  entry: Entry
  verdict: Verdict | null
  setMs: number
  onEntry: (entry: Entry) => void
  onCheck: () => void
  onNext: () => void
  onHome: () => void
}) {
  const { problem, entry, verdict } = props
  const point = problem.op === 'mul' && problem.childPointPlaces > 0 && problem.partials.length < 2
  const sign = problem.signed
  const last = props.index === props.total - 1

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (verdict) {
        if (event.key === 'Enter') props.onNext()
        return
      }
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault()
        props.onEntry(typeDigit(entry, event.key))
      } else if (event.key === 'Backspace') {
        event.preventDefault()
        props.onEntry(erase(entry))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        if (hasAnswerDigit(entry)) props.onCheck()
      } else if ((event.key === '.' || event.key === 'Decimal') && point) {
        event.preventDefault()
        props.onEntry(typePoint(entry))
      } else if ((event.key === '-' || event.key === '_') && sign) {
        event.preventDefault()
        props.onEntry(toggleSign(entry))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        props.onEntry(moveScratch(entry, 'up'))
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        props.onEntry(moveScratch(entry, 'down'))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [entry, verdict, point, sign, props])

  return (
    <>
      <header class="page">
        <div class="practice-top">
          <button type="button" class="back" aria-label="Leave set and go home" onClick={props.onHome}>
            <span aria-hidden="true">←</span> Home
          </button>
          <div class="progress">
            <span class="progress-count">
              {props.index + 1} of {props.total}
            </span>
            <div class="ticks" style={`grid-template-columns:repeat(${props.total},1fr)`} aria-hidden="true">
              {props.done.map((finished, index) => (
                <i key={index} class={finished ? 'done' : index === props.index ? 'now' : ''} />
              ))}
            </div>
          </div>
          {props.timed ? (
            <span class="clock" aria-label="time on this set">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.3" />
                <path d="M8 4.5V8l2.3 1.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
              </svg>
              <span>{clockText(props.setMs)}</span>
            </span>
          ) : (
            <span class="clock-spacer" />
          )}
        </div>
      </header>
      <main class="page practice">
        <div
          class="practice-body"
          data-practice=""
          data-skill={problem.skillId}
          data-op={problem.op}
          data-an={String(problem.a.n)}
          data-as={String(problem.a.s)}
          data-bn={String(problem.b.n)}
          data-bs={String(problem.b.s)}
          data-width={String(problem.width)}
          data-rem={String(problem.remainder)}
          data-signed={problem.signed ? '1' : '0'}
          data-point={String(problem.childPointPlaces)}
        >
          <div class="main-col">
            <div class="practice-head">
              <span class="eyebrow">{props.title}</span>
            </div>
            <Sheet problem={problem} entry={entry} grade={props.grade} locked={verdict !== null} onEntry={props.onEntry} />
          </div>
          <div class="side">
            {verdict ? (
              <div class={`verdict ${verdict === 'Correct.' ? 'correct' : 'not-yet'}`} role="status">
                <h2>{verdict}</h2>
                <span class="lock-tag">Sheet locked</span>
                <div class="check-area">
                  <button type="button" class="btn btn-primary btn-block" onClick={props.onNext}>
                    {last ? 'See the summary' : 'Next problem'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div class="keypad" role="group" aria-label="Digits">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button key={digit} type="button" class="key" onClick={() => props.onEntry(typeDigit(entry, digit))}>
                      {digit}
                    </button>
                  ))}
                  {point ? (
                    <button type="button" class="key point-key" aria-label="Place the decimal point" onClick={() => props.onEntry(typePoint(entry))}>
                      .
                    </button>
                  ) : sign ? (
                    <button type="button" class="key sign-key" aria-label="Toggle the answer sign" onClick={() => props.onEntry(toggleSign(entry))}>
                      −
                    </button>
                  ) : (
                    <button type="button" class="key blank" tabIndex={-1} aria-hidden="true" />
                  )}
                  <button type="button" class="key" onClick={() => props.onEntry(typeDigit(entry, '0'))}>
                    0
                  </button>
                  <button type="button" class="key word" onClick={() => props.onEntry(erase(entry))}>
                    Erase
                  </button>
                </div>
                <div class="check-area" style="margin-top:var(--s-4)">
                  <button type="button" class="btn btn-primary btn-block" disabled={!hasAnswerDigit(entry)} onClick={props.onCheck}>
                    Check
                  </button>
                </div>
                <p class="caption kb-hint">
                  Type digits on your keyboard · Backspace erases · Enter checks
                  {point ? ' · . places the decimal point' : ''}
                  {sign ? ' · − toggles the sign' : ''}
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
