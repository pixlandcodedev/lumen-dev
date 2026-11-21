import { alignMagnitude, columnsFor, isScale } from './exact.ts'
import type { WorkedSolution } from './types.ts'

/** Place columns spanned by the worked problem. Signs and decimal points are not columns. */
export function placeColumnWidth(solution: WorkedSolution): number {
  const spans: number[] = []
  for (const operand of solution.operands) {
    spans.push(columnsFor(operand.magnitude, operand.scale))
  }
  spans.push(columnsFor(solution.result.magnitude, solution.result.scale))
  if (solution.rewrittenAddition) {
    for (const operand of solution.rewrittenAddition) {
      spans.push(columnsFor(operand.magnitude, operand.scale))
    }
  }
  if (
    (solution.magnitudeOp === 'add' || solution.magnitudeOp === 'sub') &&
    isScale(solution.decimalPlaces)
  ) {
    const pair = solution.rewrittenAddition ?? solution.operands
    for (const operand of pair) {
      const aligned = alignMagnitude(operand, solution.decimalPlaces)
      spans.push(columnsFor(aligned, solution.decimalPlaces))
    }
  }
  for (const partial of solution.partialProducts) {
    spans.push(columnsFor(partial.shifted, 0))
  }
  for (const step of solution.divisionSteps) {
    spans.push(columnsFor(step.working, 0))
    spans.push(columnsFor(step.product, 0))
  }
  if (solution.remainder !== null) {
    spans.push(columnsFor(solution.remainder, 0))
  }
  return spans.reduce((max, span) => (span > max ? span : max), 1)
}
