import { skillById } from '../core/catalog.ts'
import { compareChecks, earliestFlagged, scoreCheck, type SkillResult } from '../core/check-plan.ts'
import type { CheckRecord } from '../core/storage.ts'

export function CheckResults(props: {
  beginning: CheckRecord | null
  ending: CheckRecord | null
  onPractice: (skillId: string) => void
  onBack: () => void
}) {
  const rows = compareChecks(props.beginning, props.ending)
  const flagged = earliestFlagged(scoreCheck(props.beginning?.items ?? []))
  const suggestion = flagged ? skillById(flagged).name : null
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="back" onClick={props.onBack}>
            <span aria-hidden="true">←</span> Family
          </button>
          <span class="topbar-title">Check</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page check-results">
        <h1 class="setup-title">Check</h1>
        <p>One problem can be a slip.</p>
        {suggestion ? <p class="caption">Start with {suggestion}.</p> : null}
        <ol class="check-list">
          {rows.map((row) => {
            const name = skillName(row.skillId)
            return (
              <li key={row.skillId}>
                <span class="skill-name sm">{name}</span>
                <div class="check-pair">
                  <ResultColumn title="Beginning" cell={row.beginning} />
                  <ResultColumn title="Ending" cell={row.ending} />
                </div>
                {row.beginning.label === 'Check this one' || row.ending.label === 'Check this one' ? (
                  <button type="button" class="btn btn-secondary" onClick={() => props.onPractice(row.skillId)}>
                    Practice this skill
                  </button>
                ) : null}
              </li>
            )
          })}
        </ol>
      </main>
    </>
  )
}

function ResultColumn(props: { title: string; cell: { label: SkillResult['label'] | 'Not done yet.' | '—'; wrong: { problem: string; answer: string }[] } }) {
  return (
    <div>
      <span class="caption">{props.title}</span>
      <p class={props.cell.label === 'Check this one' ? 'check-flag' : 'check-solid'}>{props.cell.label}</p>
      {props.cell.wrong.map((item) => (
        <p key={`${item.problem}-${item.answer}`} class="check-detail">
          <span class="num">{item.problem}</span>
          <span class="caption"> Answer: {item.answer || '—'}</span>
        </p>
      ))}
    </div>
  )
}

function skillName(skillId: string): string {
  try {
    return skillById(skillId).name
  } catch {
    return skillId
  }
}
