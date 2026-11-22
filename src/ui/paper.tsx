import { scratchRows, skillById, type Grade } from '../core/catalog.ts'
import type { Problem } from '../core/draw.ts'
import type { Num } from '../core/num.ts'
import { paperAnswer } from '../core/paper.ts'

const OP = { add: '+', sub: '−', mul: '×', div: '÷' } as const

function places(value: Num, whole: number, decimal: number): string[] {
  const chars = Array.from({ length: whole + decimal }, () => '')
  const digits = String(Math.abs(value.n))
  let index = whole - 1 + value.s
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    if (index >= 0 && index < chars.length) chars[index] = digits[i] ?? ''
    index -= 1
  }
  return chars
}

function template(problem: Problem): string {
  const parts = ['var(--sign-w)']
  if (problem.signed) parts.push('var(--sign-w)')
  const digits = problem.whole + problem.decimal
  for (let index = 0; index < digits; index += 1) {
    parts.push('var(--cw)')
    if (problem.decimal > 0 && index === problem.whole - 1 && index < digits - 1) parts.push('0px')
  }
  return parts.join(' ')
}

function Row(props: { chars: string[]; signed: boolean; sign: string; operator: string; pointAt: number | null; answer?: boolean; scratch?: boolean }) {
  const cells: { text: string; className: string }[] = [{ text: props.operator, className: 'c sign' }]
  if (props.signed) cells.push({ text: props.sign, className: 'c nsign' })
  props.chars.forEach((text, index) => {
    cells.push({ text: props.scratch ? '' : text, className: props.scratch ? 'c scratch' : 'c' })
    if (props.pointAt === index) cells.push({ text: props.scratch ? '' : '.', className: 'pt-slot fixed' })
  })
  return (
    <div class={`row${props.scratch ? ' scratch' : ''}${props.answer ? ' paper-ans' : ''}`}>
      {cells.map((cell, index) => (
        <span key={index} class={cell.className}>
          {cell.text}
        </span>
      ))}
    </div>
  )
}

function PaperColumns(props: { problem: Problem }) {
  const problem = props.problem
  const skill = skillById(problem.skillId)
  const rows = scratchRows(skill)
  const pointAt = problem.decimal > 0 ? problem.whole - 1 : null
  const top = places(problem.a, problem.whole, problem.decimal)
  const bottom = places(problem.b, problem.whole, problem.decimal)
  const blank = Array.from({ length: top.length }, () => '')
  const partial = problem.partials.length >= 2
  return (
    <div class="sheet paper-sheet" style={`--tpl:${template(problem)}`}>
      {Array.from({ length: rows }, (_, index) => (
        <Row key={index} chars={blank} signed={problem.signed} sign="" operator="" pointAt={pointAt} scratch />
      ))}
      <Row chars={top} signed={problem.signed} sign={problem.a.n < 0 ? '−' : ''} operator="" pointAt={pointAt} />
      <Row chars={bottom} signed={problem.signed} sign={problem.b.n < 0 ? '−' : ''} operator={OP[problem.op]} pointAt={pointAt} />
      <div class="row">
        <span class="line" />
      </div>
      {partial ? <Row chars={blank} signed={problem.signed} sign="" operator="" pointAt={null} answer /> : null}
      {partial ? <Row chars={blank} signed={problem.signed} sign="" operator="" pointAt={null} answer /> : null}
      <Row chars={blank} signed={problem.signed} sign="" operator="" pointAt={problem.op === 'mul' ? null : pointAt} answer />
    </div>
  )
}

function PaperDivision(props: { problem: Problem }) {
  const problem = props.problem
  const dividend = [...String(Math.abs(problem.a.n))]
  const divisor = [...String(Math.abs(problem.b.n))]
  const pairs = skillById(problem.skillId).budgetClass === 'longdiv' ? dividend.length : 0
  const showRem = problem.needsRemainder !== 'none'
  const tpl = `repeat(${divisor.length}, var(--cw)) var(--bracket-col) repeat(${dividend.length}, var(--cw))`
  const total = divisor.length + 1 + dividend.length
  const pad = (key: string) => divisor.map((_, index) => <span class="c" key={`${key}-d${index}`} />)
  return (
    <div class="sheet div paper-sheet paper-div">
      <div class="div-grid" style={`--tpl:${tpl}`}>
        {Array.from({ length: total }, (_, index) => (
          <span class="c" key={`q${index}`} />
        ))}
        {divisor.map((digit, index) => (
          <span class="c" key={`v${index}`}>
            {digit}
          </span>
        ))}
        <span class="br">
          <svg viewBox="0 0 20 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 1 H20 M3 1 Q16 30 3 59" fill="none" stroke="#1c1a16" stroke-width="2" vector-effect="non-scaling-stroke" />
          </svg>
        </span>
        {dividend.map((digit, index) => (
          <span class="c dd" key={`n${index}`}>
            {digit}
          </span>
        ))}
        {Array.from({ length: pairs }, (_, pair) => (
          <span key={pair} style="display:contents">
            {pad(`a${pair}`)}
            <span class="c" />
            {dividend.map((_, index) => (
              <span class="c scratch" key={`s1-${pair}-${index}`} />
            ))}
            {pad(`l${pair}`)}
            <span class="c" />
            {dividend.map((_, index) => (
              <span class="c work-line" key={`w-${pair}-${index}`} />
            ))}
            {pad(`b${pair}`)}
            <span class="c" />
            {dividend.map((_, index) => (
              <span class="c scratch" key={`s2-${pair}-${index}`} />
            ))}
            {Array.from({ length: total }, (_, index) => (
              <span class="c work-gap" key={`g-${pair}-${index}`} />
            ))}
          </span>
        ))}
        {showRem ? (
          <>
            <span class="c rem-label" style={`grid-column: 1 / span ${total - 1}`}>
              Remainder
            </span>
            <span class="c rem paper-ans" />
          </>
        ) : null}
      </div>
    </div>
  )
}

function opsLine(ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }): string {
  const names = [
    ops.add ? 'addition' : '',
    ops.sub ? 'subtraction' : '',
    ops.mul ? 'multiplication' : '',
    ops.div ? 'division' : '',
  ].filter((name) => name !== '')
  if (names.length === 4) return 'all four operations'
  return names.join(', ') || 'no operations'
}

export function PaperView(props: {
  grade: Grade
  ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }
  problems: Problem[]
  keyOn: boolean
  note: string
  onHome: () => void
  onKeyOn: () => void
  onKeyOff: () => void
  onNew: () => void
  onPrint: () => void
}) {
  const grade = props.grade === 'K' ? 'Kindergarten' : `Grade ${props.grade}`
  return (
    <>
      <div class="screen-only paper-controls page">
        <button type="button" class="back" onClick={props.onHome}>
          <span aria-hidden="true">←</span> Home
        </button>
        <div class="pc-actions">
          <button type="button" class="toggle-inline" role="switch" aria-checked={props.keyOn} onClick={props.keyOn ? props.onKeyOff : props.onKeyOn}>
            <span class="toggle" aria-hidden="true">
              <i />
            </span>
            <span>Answer key</span>
            {props.keyOn ? null : <span class="caption">· parent PIN</span>}
          </button>
          <button type="button" class="btn btn-secondary" onClick={props.onNew}>
            New page
          </button>
          <button type="button" class="btn btn-primary" onClick={props.onPrint}>
            Print
          </button>
        </div>
      </div>
      {props.note ? (
        <p class="caption screen-only page" role="status">
          {props.note}
        </p>
      ) : null}
      {props.keyOn ? <p class="caption key-note screen-only">The answer key is on. It prints at the bottom of the page.</p> : null}
      <main class="paper-wrap">
        <article class="paper-page" data-paper="" data-count={String(props.problems.length)}>
          <header class="pp-head">
            <h1>Lumen · Paper set</h1>
            <p class="pp-meta">
              {grade} · {opsLine(props.ops)} · {props.problems.length} problems
            </p>
            <div class="pp-fields">
              <span>
                Name <i />
              </span>
              <span>
                Date <i />
              </span>
            </div>
          </header>
          <ol class="pp-grid">
            {props.problems.map((problem, index) => (
              <li class="pp" key={`${problem.text}-${index}`}>
                <span class="pp-n num">{index + 1}</span>
                {problem.op === 'div' ? <PaperDivision problem={problem} /> : <PaperColumns problem={problem} />}
              </li>
            ))}
          </ol>
          <footer class="pp-foot">The Singapore primary syllabus decides the order. The problems are original.</footer>
          {props.keyOn ? (
            <section class="pp-key" aria-label="Answer key">
              <h2>Answer key</h2>
              <ol>
                {props.problems.map((problem, index) => (
                  <li key={`${problem.text}-key-${index}`}>
                    <span class="pk-n">{index + 1}</span>
                    <span class="num">{paperAnswer(problem)}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </article>
      </main>
    </>
  )
}
