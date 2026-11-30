import type { JSX } from 'preact'
import type { Grade } from '../core/catalog.ts'
import type { Problem } from '../core/draw.ts'
import { focusWork, placePoint, tapScratch, tapSlot, toggleSign, type Entry } from '../core/entry.ts'
import { pow10, type Num } from '../core/num.ts'

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands']
const OP = { add: '+', sub: '−', mul: '×', div: '÷' } as const

type Col =
  | { kind: 'sign' }
  | { kind: 'nsign' }
  | { kind: 'digit'; index: number }
  | { kind: 'point'; fixed: boolean }

function columnsFor(problem: Problem): Col[] {
  const cols: Col[] = [{ kind: 'sign' }]
  const digits = problem.whole + problem.decimal
  const fluid = problem.op === 'mul' && problem.childPointPlaces > 0 && problem.partials.length < 2
  if (problem.signed) cols.push({ kind: 'nsign' })
  for (let index = 0; index < digits; index += 1) {
    cols.push({ kind: 'digit', index })
    const between = index < digits - 1
    const boundary = problem.decimal > 0 && index === problem.whole - 1
    if (fluid && between) cols.push({ kind: 'point', fixed: false })
    else if (!fluid && boundary && between) cols.push({ kind: 'point', fixed: true })
  }
  return cols
}

function template(cols: Col[]): string {
  return cols
    .map((col) => (col.kind === 'sign' ? 'var(--sign-w)' : col.kind === 'point' ? '0px' : 'var(--cw)'))
    .join(' ')
}

function magnitude(value: Num, whole: number, decimal: number): string[] {
  const scaled = value.n * pow10(decimal - value.s)
  const text = String(Math.abs(scaled)).padStart(whole + decimal, ' ')
  return [...text.slice(-(whole + decimal))]
}

function pointClass(problem: Problem, entry: Entry, cols: Col[], at: number): string {
  if (problem.op !== 'mul' || problem.childPointPlaces <= 0) return 'pt-slot inert'
  const places = entry.product?.pointPlaces
  if (places === null || places === undefined) return 'pt-slot'
  let digitsRight = 0
  for (let i = cols.length - 1; i > at; i -= 1) {
    if (cols[i]?.kind === 'digit') digitsRight += 1
  }
  return digitsRight === places ? 'pt-slot placed' : 'pt-slot'
}

export function Sheet(props: {
  problem: Problem
  entry: Entry
  grade: Grade
  locked: boolean
  /** Locked first try during a walkthrough: smaller, muted, not an input. */
  quiet?: boolean
  onEntry: (entry: Entry) => void
  markIndex?: number | null
  onGap?: (placesToRight: number) => void
}) {
  const { problem, entry, grade } = props
  if (problem.op === 'div') return <Division {...props} />
  const cols = columnsFor(problem)
  const fluid = problem.op === 'mul' && problem.childPointPlaces > 0 && problem.partials.length < 2
  const showLabels = grade === 'K' || grade === '1' || grade === '2'
  const scratch = entry.scratch.some((cell) => cell.id.startsWith('c'))
  const sumScratch = entry.scratch.some((cell) => cell.id.startsWith('s'))
  const partial = problem.partials.length >= 2
  const top = magnitude(problem.a, problem.whole, problem.decimal)
  const bottom = magnitude(problem.b, problem.whole, problem.decimal)
  const digitCount = cols.filter((col) => col.kind === 'digit').length
  const productDigits = entry.product?.digits ?? ''
  const cursor =
    productDigits.length === 0 ? digitCount - 1 : Math.max(0, digitCount - productDigits.length - 1)

  const cell = (col: Col, at: number, body: JSX.Element | string, className: string, onClick?: () => void) => {
      if (col.kind === 'point') {
      const cls = pointClass(problem, entry, cols, at)
      let right = 0
      for (let i = at + 1; i < cols.length; i += 1) if (cols[i]?.kind === 'digit') right += 1
      return (
        <button
          type="button"
          class={cls}
          aria-label={cls.includes('fixed') || cls.includes('inert') ? undefined : 'decimal point slot'}
          disabled={props.onGap ? false : props.locked || cls.includes('inert') || cls.includes('fixed')}
          onClick={() => (props.onGap ? props.onGap(right) : onClick?.())}
        >
          {cls.includes('fixed') || cls.includes('placed') ? '.' : ''}
        </button>
      )
    }
    if (onClick) {
      return (
        <button type="button" class={className} disabled={props.locked} onClick={onClick}>
          {body}
        </button>
      )
    }
    return <span class={className}>{body}</span>
  }

  const row = (label: string, render: (col: Col, at: number) => JSX.Element, className = '') => (
    <div class={`row ${className}`} aria-label={label}>
      {cols.map((col, at) => render(col, at))}
    </div>
  )

  const scratchRow = (prefix: 'c' | 's', className: string) =>
    row(
      'scratch boxes, optional and not marked',
      (col) => {
        if (col.kind !== 'digit') return <span class={col.kind === 'point' ? 'pt-slot inert' : 'c'} />
        const box = entry.scratch.find((item) => item.id === `${prefix}${col.index}`)
        const active = !props.locked && entry.active.area === 'scratch' && entry.active.id === box?.id
        return (
          <button
            type="button"
            class={`c scratch${active ? ' active' : ''}`}
            aria-label={`scratch ${prefix === 's' ? 'sum ' : ''}${col.index + 1}`}
            disabled={props.locked}
            onClick={() => box && props.onEntry(tapScratch(entry, box.id))}
          >
            {box?.digits ?? ''}
          </button>
        )
      },
      className,
    )

  const numberRow = (value: Num, chars: string[], operator: string, which: string) =>
    row(which, (col, at) => {
      if (col.kind === 'sign') return <span class="c sign">{operator}</span>
      if (col.kind === 'nsign') return <span class="c nsign">{value.n < 0 ? '−' : ''}</span>
      if (col.kind === 'point') {
        if (!fluid) return <span class={col.fixed ? 'pt-slot fixed' : 'pt-slot inert'}>{col.fixed ? '.' : ''}</span>
        let right = 0
        for (let i = at + 1; i < cols.length; i += 1) if (cols[i]?.kind === 'digit') right += 1
        const show = value.s > 0 && right === value.s
        return <span class={show ? 'pt-slot fixed' : 'pt-slot inert'}>{show ? '.' : ''}</span>
      }
      if (fluid) {
        const own = String(Math.abs(value.n)).padStart(value.s > 0 ? value.s + 1 : 1, '0')
        const fromRight = digitCount - 1 - col.index
        const ch = fromRight < own.length ? own[own.length - 1 - fromRight] : ''
        return <span class={`c${props.markIndex === col.index ? ' marked' : ''}`}>{ch ?? ''}</span>
      }
      const traded =
        problem.op === 'sub' && which.startsWith('first') && (entry.scratch.find((item) => item.id === `c${col.index}`)?.digits ?? '') !== ''
      const marked = props.markIndex === col.index ? ' marked' : ''
      return <span class={`c${traded ? ' traded' : ''}${marked}`}>{chars[col.index] ?? ''}</span>
    })

  const slotRow = (
    area: 'answer' | 'partial1' | 'sum',
    slots: (string | null)[] | null,
    label: string,
    className: string,
  ) =>
    row(
      label,
      (col, at) => {
        if (col.kind === 'sign') return <span class="c sign" />
        if (col.kind === 'nsign') {
          const on = entry.signMinus
          return (
            <button
              type="button"
              class={`c slot sign-slot${on ? ' on' : ''}`}
              aria-label="answer sign"
              disabled={props.locked || !problem.signed}
              onClick={() => props.onEntry(toggleSign(entry))}
            >
              {on ? '−' : ''}
            </button>
          )
        }
        if (col.kind === 'point') {
          return cell(col, at, col.fixed ? '.' : '', '', undefined)
        }
        const active = !props.locked && entry.active.area === area && entry.active.index === col.index
        const held = !props.locked && entry.active.area === 'scratch' && entry.returnTo.area === area && entry.returnTo.index === col.index
        return (
          <button
            type="button"
            class={`c slot${active ? ' active' : ''}${held ? ' held' : ''}`}
            disabled={props.locked}
            onClick={() => props.onEntry(tapSlot(entry, area, col.index))}
          >
            {slots?.[col.index] ?? ''}
          </button>
        )
      },
      className,
    )

  const productRow = row(
    'answer, typed from the ones place; the child places the decimal point',
    (col, at) => {
      if (col.kind === 'sign' || col.kind === 'nsign') return <span class="c" />
      if (col.kind === 'point') {
        const cls = pointClass(problem, entry, cols, at)
        let right = 0
        for (let i = at + 1; i < cols.length; i += 1) if (cols[i]?.kind === 'digit') right += 1
        return (
          <button
            type="button"
            class={cls}
            aria-label={cls.includes('fixed') || cls.includes('inert') ? undefined : 'decimal point slot'}
            disabled={props.onGap ? false : props.locked || cls.includes('inert') || cls.includes('fixed')}
            onClick={() => (props.onGap ? props.onGap(right) : props.onEntry(placePoint(entry, right)))}
          >
            <span class="pt-mark" aria-hidden="true">
              {cls.includes('placed') ? '.' : ''}
            </span>
          </button>
        )
      }
      const fromRight = digitCount - 1 - col.index
      const char = fromRight < productDigits.length ? productDigits[productDigits.length - 1 - fromRight] : ''
      const active = !props.locked && entry.active.area === 'product' && col.index === cursor
      return (
        <button type="button" class={`c slot${active ? ' active' : ''}`} disabled={props.locked} onClick={() => props.onEntry(tapSlot(entry, 'product'))}>
          {char ?? ''}
        </button>
      )
    },
    'answer',
  )

  return (
    <div class={`sheet-wrap${props.quiet ? ' attempt-sheet' : ''}`} data-sheet={props.quiet ? 'attempt' : undefined} inert={props.quiet ? true : undefined}>
      <div class={`sheet${props.locked ? ' locked' : ''}${problem.childPointPlaces > 0 ? ' gap-points' : ''}`} style={`--tpl:${template(cols)}`}>
        {showLabels
          ? row('place labels', (col) => {
              if (col.kind !== 'digit') return <span class={col.kind === 'point' ? 'pt-slot inert' : 'c'} />
              const fromOnes = problem.whole - 1 - col.index
              return <span class="c">{fromOnes >= 0 ? (PLACES[fromOnes] ?? '') : ''}</span>
            }, 'labels')
          : null}
        {scratch ? scratchRow('c', 'scratch') : null}
        {numberRow(problem.a, top, '', `first number ${problem.text.split(' ')[0] ?? ''}`)}
        {numberRow(problem.b, bottom, OP[problem.op], `second number`)}
        <div class="row">
          <span class="line" />
        </div>
        {partial ? slotRow('partial1', entry.partial1?.slots ?? null, 'first partial product', 'partial') : null}
        {partial ? (
          row('second partial product, ones zero printed', (col) => {
            if (col.kind !== 'digit') return <span class="c" />
            if (col.index === digitCount - 1) return <span class="c ph">0</span>
            const slot = col.index
            const active = !props.locked && entry.active.area === 'partial2' && entry.active.index === slot
            return (
              <button
                type="button"
                class={`c slot${active ? ' active' : ''}`}
                disabled={props.locked}
                onClick={() => props.onEntry(tapSlot(entry, 'partial2', slot))}
              >
                {entry.partial2?.[slot] ?? ''}
              </button>
            )
          }, 'partial')
        ) : null}
        {sumScratch ? scratchRow('s', 'scratch sum-scratch') : null}
        {partial ? (
          <div class="row">
            <span class="line" />
          </div>
        ) : null}
        {partial ? slotRow('sum', entry.sum?.slots ?? null, 'sum of the partial products', 'answer') : null}
        {!partial && problem.op !== 'mul' ? slotRow('answer', entry.answer?.slots ?? null, 'answer, typed from the ones place', 'answer') : null}
        {!partial && problem.op === 'mul' ? productRow : null}
      </div>
    </div>
  )
}

function Division(props: { problem: Problem; entry: Entry; locked: boolean; quiet?: boolean; onEntry: (entry: Entry) => void }) {
  const { problem, entry } = props
  const dividend = [...String(Math.abs(problem.a.n))]
  const divisor = [...String(Math.abs(problem.b.n))]
  const q = entry.quotient ?? []
  const tpl = `repeat(${divisor.length}, var(--cw)) var(--bracket-col) repeat(${dividend.length}, var(--cw))`
  const workCell = (pair: number, row: 0 | 1, index: number) => {
    const value = entry.divWork[pair * 2 + row]?.[index] ?? ''
    const active = !props.locked && entry.active.area === 'divwork' && entry.active.pair === pair && entry.active.row === row && entry.active.index === index
    return (
      <button
        type="button"
        class={`c scratch${active ? ' active' : ''}`}
        disabled={props.locked}
        aria-label={`working pair ${pair + 1} ${row === 0 ? 'multiply' : 'subtract'} column ${index + 1}`}
        onClick={() => props.onEntry(focusWork(entry, pair, row, index))}
      >
        {value}
      </button>
    )
  }
  return (
    <div class={`sheet-wrap${props.quiet ? ' attempt-sheet' : ''}`} data-sheet={props.quiet ? 'attempt' : undefined} inert={props.quiet ? true : undefined}>
      <div class={`sheet div${props.locked ? ' locked' : ''}`}>
        <div class="div-grid" style={`--tpl:${tpl}`}>
          {divisor.map((_, index) => (
            <span class="c" key={`qpad-${index}`} />
          ))}
          <span class="c" />
          {q.map((digit, index) => {
            const active = !props.locked && entry.active.area === 'quotient' && entry.active.index === index
            const held = !props.locked && entry.active.area === 'divwork' && entry.returnTo.area === 'quotient' && entry.returnTo.index === index
            return (
              <button
                type="button"
                key={`q-${index}`}
                class={`c slot${active ? ' active' : ''}${held ? ' held' : ''}`}
                disabled={props.locked}
                onClick={() => props.onEntry(tapSlot(entry, 'quotient', index))}
              >
                {digit ?? ''}
              </button>
            )
          })}
          {divisor.map((digit, index) => (
            <span class="c" key={`d-${index}`}>
              {digit}
            </span>
          ))}
          <span class="br">
            <svg viewBox="0 0 20 60" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 1 H20 M3 1 Q16 30 3 59" fill="none" stroke="#1c1a16" stroke-width="2" vector-effect="non-scaling-stroke" />
            </svg>
          </span>
          {dividend.map((digit, index) => (
            <span class="c dd" key={`n-${index}`}>
              {digit}
            </span>
          ))}
          {Array.from({ length: entry.divPairs }, (_, pair) => (
            <span key={`pair-${pair}`} style="display:contents">
              {divisor.map((_, index) => (
                <span class="c" key={`wp-${pair}-${index}`} />
              ))}
              <span class="c" />
              {dividend.map((_, index) => workCell(pair, 0, index))}
              {divisor.map((_, index) => (
                <span class="c" key={`wl-${pair}-${index}`} />
              ))}
              <span class="c" />
              {dividend.map((_, index) => (
                <span class="c work-line" key={`line-${pair}-${index}`} />
              ))}
              {divisor.map((_, index) => (
                <span class="c" key={`wd-${pair}-${index}`} />
              ))}
              <span class="c" />
              {dividend.map((_, index) => workCell(pair, 1, index))}
            </span>
          ))}
          {entry.remainder ? (
            <>
              <span class="c rem-label" style={`grid-column: 1 / span ${divisor.length + dividend.length}`}>
                Remainder
              </span>
              {(entry.remainder ?? []).map((digit, index) => {
                const active = !props.locked && entry.active.area === 'remainder' && entry.active.index === index
                return (
                  <button
                    type="button"
                    key={`r-${index}`}
                    class={`c slot rem${active ? ' active' : ''}`}
                    disabled={props.locked}
                    onClick={() => props.onEntry(tapSlot(entry, 'remainder', index))}
                  >
                    {digit ?? ''}
                  </button>
                )
              })}
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
