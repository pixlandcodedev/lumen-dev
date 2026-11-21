import {
  MAX_PLACE_COLUMNS,
  alignMagnitude,
  exact,
  fromDigits,
  isScale,
  msbDigits,
  signedUnits,
  toDigits,
  type Exact,
  type Scale,
} from './exact.ts'
import type { CheckResult, ColumnStep, Operation, PartialProduct, WorkedSolution } from './types.ts'
import { placeColumnWidth } from './width.ts'

function fail(reasons: string[]): CheckResult {
  return { ok: false, reasons }
}

function sameExact(a: Exact, b: Exact): boolean {
  return a.sign === b.sign && a.magnitude === b.magnitude && a.scale === b.scale
}

function additionIdentity(column: ColumnStep): boolean {
  return (
    column.leftDigit + column.rightDigit + column.incoming ===
      column.written + 10 * column.outgoing &&
    column.written >= 0 &&
    column.written <= 9 &&
    column.leftDigit >= 0 &&
    column.leftDigit <= 9 &&
    column.rightDigit >= 0 &&
    column.rightDigit <= 9 &&
    column.incoming >= 0 &&
    column.outgoing >= 0 &&
    column.outgoing <= 1
  )
}

function multiplicationIdentity(column: ColumnStep): boolean {
  return (
    column.leftDigit * column.rightDigit + column.incoming ===
      column.written + 10 * column.outgoing &&
    column.written >= 0 &&
    column.written <= 9 &&
    column.leftDigit >= 0 &&
    column.leftDigit <= 9 &&
    column.rightDigit >= 0 &&
    column.rightDigit <= 9 &&
    column.incoming >= 0 &&
    column.outgoing >= 0
  )
}

function carryChain(columns: readonly ColumnStep[]): string | null {
  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index]
    if (!column) {
      return 'missing column'
    }
    const expectedIncoming = index === 0 ? 0 : (columns[index - 1]?.outgoing ?? 0)
    if (column.incoming !== expectedIncoming) {
      return `column ${column.place} incoming ${column.incoming} does not match the previous carry ${expectedIncoming}`
    }
    if (column.place !== index) {
      return `column places are not contiguous at ${column.place}`
    }
  }
  return null
}

function sameColumns(actual: readonly ColumnStep[], expected: readonly ColumnStep[]): boolean {
  if (actual.length !== expected.length) {
    return false
  }
  return actual.every((column, index) => {
    const other = expected[index]
    return (
      other !== undefined &&
      column.place === other.place &&
      column.leftDigit === other.leftDigit &&
      column.rightDigit === other.rightDigit &&
      column.incoming === other.incoming &&
      column.written === other.written &&
      column.outgoing === other.outgoing
    )
  })
}

function writtenMagnitude(columns: readonly ColumnStep[]): bigint {
  return fromDigits(columns.map((column) => column.written))
}

function digitsMatch(columns: readonly ColumnStep[], left: bigint, right: bigint, identity: (column: ColumnStep) => boolean): string | null {
  const width = Math.max(columns.length, 1)
  const leftDigits = toDigits(left, width)
  const rightDigits = toDigits(right, width)
  const chain = carryChain(columns)
  if (chain) {
    return chain
  }
  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index]
    if (!column || !identity(column)) {
      return `column ${index} breaks its arithmetic identity`
    }
    const expectedLeft = leftDigits[index] ?? 0
    const expectedRight = rightDigits[index] ?? 0
    if (column.leftDigit !== expectedLeft || column.rightDigit !== expectedRight) {
      return `column ${index} digits ${column.leftDigit},${column.rightDigit} do not match operands ${expectedLeft},${expectedRight}`
    }
  }
  return null
}

function simulateSubtraction(minuend: bigint, subtrahend: bigint): ColumnStep[] {
  const length = Math.max(toDigits(minuend).length, toDigits(subtrahend).length)
  const top = toDigits(minuend, length)
  const bottom = toDigits(subtrahend, length)
  const columns: ColumnStep[] = []
  for (let place = 0; place < length; place += 1) {
    const leftDigit = top[place] ?? 0
    const rightDigit = bottom[place] ?? 0
    let outgoing = 0
    let across = false
    if (leftDigit < rightDigit) {
      let lender = place + 1
      while (lender < length && (top[lender] ?? 0) === 0) {
        lender += 1
      }
      if (lender >= length) {
        return []
      }
      across = lender > place + 1
      top[lender] = (top[lender] ?? 0) - 1
      for (let between = lender - 1; between > place; between -= 1) {
        top[between] = 9
      }
      outgoing = 1
    }
    columns.push({
      place,
      leftDigit,
      rightDigit,
      incoming: 0,
      written: leftDigit + 10 * outgoing - rightDigit,
      outgoing,
      regrouped: outgoing === 1,
      tradedAcrossZero: across,
    })
  }
  return columns
}

function stepsMatch(actual: readonly ColumnStep[], expected: readonly ColumnStep[]): string | null {
  if (actual.length !== expected.length) {
    return `recorded ${actual.length} subtraction columns, independent simulation has ${expected.length}`
  }
  for (let index = 0; index < actual.length; index += 1) {
    const left = actual[index]
    const right = expected[index]
    if (!left || !right) {
      return 'missing subtraction column'
    }
    if (
      left.leftDigit !== right.leftDigit ||
      left.rightDigit !== right.rightDigit ||
      left.written !== right.written ||
      left.outgoing !== right.outgoing ||
      left.tradedAcrossZero !== right.tradedAcrossZero
    ) {
      return `subtraction column ${index} does not match an independent trade`
    }
  }
  return null
}

function checkPartial(partial: PartialProduct, multiplicand: bigint): string | null {
  const expectedUnshifted = multiplicand * BigInt(partial.digit)
  const expectedShifted = expectedUnshifted * 10n ** BigInt(partial.shift)
  if (partial.unshifted !== expectedUnshifted || partial.shifted !== expectedShifted) {
    return `partial product for digit ${partial.digit} at shift ${partial.shift} does not match the operands`
  }
  const chain = carryChain(partial.columns)
  if (chain) {
    return `partial product: ${chain}`
  }
  const digits = toDigits(multiplicand, partial.columns.length)
  for (let index = 0; index < partial.columns.length; index += 1) {
    const column = partial.columns[index]
    if (!column || !multiplicationIdentity(column)) {
      return `partial product column ${index} breaks its arithmetic identity`
    }
    if (column.rightDigit !== partial.digit) {
      return `partial product column ${index} uses multiplier digit ${column.rightDigit}`
    }
    if (column.leftDigit !== (digits[index] ?? 0)) {
      return `partial product column ${index} does not match the multiplicand`
    }
  }
  if (writtenMagnitude(partial.columns) !== partial.unshifted) {
    return 'partial product digits do not match its value'
  }
  return null
}

function expectedSigned(op: Operation, operands: readonly [Exact, Exact]): {
  result: Exact
  remainder: bigint | null
} | string {
  const [left, right] = operands
  if (op === 'add' || op === 'sub') {
    const scale = Math.max(left.scale, right.scale)
    if (!isScale(scale)) {
      return 'result scale is outside 0..3'
    }
    const delta = op === 'add' ? signedUnits(left, scale) + signedUnits(right, scale) : signedUnits(left, scale) - signedUnits(right, scale)
    const sign = delta < 0n ? -1 : 1
    return { result: exact(sign, delta < 0n ? -delta : delta, scale), remainder: null }
  }
  if (op === 'mul') {
    const scale = left.scale + right.scale
    if (!isScale(scale)) {
      return `product scale ${scale} is outside 0..3`
    }
    const negative = left.sign !== right.sign && left.magnitude !== 0n && right.magnitude !== 0n
    return {
      result: exact(negative ? -1 : 1, left.magnitude * right.magnitude, scale),
      remainder: null,
    }
  }
  if (right.magnitude === 0n) {
    return 'division by zero'
  }
  if (right.scale !== 0 || left.sign !== 1 || right.sign !== 1) {
    return 'division in this core is a non-negative dividend divided by a positive whole number'
  }
  const quotient = left.magnitude / right.magnitude
  const rem = left.magnitude % right.magnitude
  return { result: exact(1, quotient, left.scale), remainder: rem }
}

/**
 * Recompute the answer, every partial product, and any remainder from the operands.
 * Column digits are checked against those operands, not against the generator's scratch work.
 */
export function check(op: Operation, solution: WorkedSolution): CheckResult {
  const reasons: string[] = []
  if (solution.op !== op) {
    reasons.push(`solution op ${solution.op} does not match ${op}`)
  }
  const expected = expectedSigned(op, solution.operands)
  if (typeof expected === 'string') {
    return fail([expected])
  }
  if (!sameExact(solution.result, expected.result)) {
    reasons.push('result does not match the operands')
  }
  if (solution.resultSign !== solution.result.sign) {
    reasons.push('result sign does not match the stored result')
  }
  if (solution.decimalPlaces !== solution.result.scale) {
    reasons.push('decimal placement does not match the result scale')
  }
  if (solution.remainder !== expected.remainder) {
    reasons.push('remainder does not match the operands')
  }

  if (op === 'add' || op === 'sub') {
    reasons.push(...checkAdditionOrSubtraction(op, solution))
  } else if (op === 'mul') {
    reasons.push(...checkMultiplication(solution, expected.result.magnitude))
  } else {
    reasons.push(...checkDivision(solution))
  }

  const signReason = signRuleReason(solution)
  if (signReason) {
    reasons.push(signReason)
  }
  if (solution.regrouped !== derivedRegrouped(solution)) {
    reasons.push('regroup flag does not match the recorded columns')
  }
  if (solution.tradedAcrossZero !== solution.columns.some((column) => column.tradedAcrossZero)) {
    reasons.push('across-zero flag does not match the recorded trades')
  }
  return reasons.length === 0 ? { ok: true, reasons: [] } : fail(reasons)
}

function checkAdditionOrSubtraction(op: Operation, solution: WorkedSolution): string[] {
  const reasons: string[] = []
  const pair = solution.rewrittenAddition ?? solution.operands
  if (solution.rewrittenAddition) {
    const [rewrittenLeft, rewrittenRight] = solution.rewrittenAddition
    const [originalLeft, originalRight] = solution.operands
    if (!sameExact(rewrittenLeft, originalLeft)) {
      reasons.push('rewritten addition changed the minuend')
    }
    const flippedSign = originalRight.magnitude === 0n ? 1 : originalRight.sign === 1 ? -1 : 1
    if (
      rewrittenRight.magnitude !== originalRight.magnitude ||
      rewrittenRight.scale !== originalRight.scale ||
      rewrittenRight.sign !== flippedSign
    ) {
      reasons.push('rewritten addition is not the original subtrahend with its sign flipped')
    }
    if (op !== 'sub') {
      reasons.push('only subtraction rewrites itself as addition')
    }
  } else if (op === 'sub' && solution.signRule !== 'non-negative') {
    reasons.push('signed subtraction must record the addition of the opposite')
  }

  if (!isScale(solution.decimalPlaces)) {
    reasons.push('decimal places are outside 0..3')
    return reasons
  }
  const scale: Scale = solution.decimalPlaces
  const alignedLeft = alignMagnitude(pair[0], scale)
  const alignedRight = alignMagnitude(pair[1], scale)

  if (solution.magnitudeOp === 'add') {
    const mismatch = digitsMatch(solution.columns, alignedLeft, alignedRight, additionIdentity)
    if (mismatch) {
      reasons.push(mismatch)
    }
    if (writtenMagnitude(solution.columns) !== alignedLeft + alignedRight) {
      reasons.push('addition columns do not sum to the result magnitude')
    }
  } else if (solution.magnitudeOp === 'sub') {
    const minuend = alignedLeft >= alignedRight ? alignedLeft : alignedRight
    const subtrahend = alignedLeft >= alignedRight ? alignedRight : alignedLeft
    const simulated = simulateSubtraction(minuend, subtrahend)
    const mismatch = stepsMatch(solution.columns, simulated)
    if (mismatch) {
      reasons.push(mismatch)
    }
    if (writtenMagnitude(solution.columns) !== minuend - subtrahend) {
      reasons.push('subtraction columns do not produce the result magnitude')
    }
  } else {
    reasons.push(`addition or subtraction recorded magnitude op ${solution.magnitudeOp}`)
  }
  return reasons
}

function checkMultiplication(solution: WorkedSolution, product: bigint): string[] {
  const reasons: string[] = []
  const multiplicand = solution.operands[0].magnitude
  const multiplierDigits = toDigits(solution.operands[1].magnitude)
  if (solution.partialProducts.length !== multiplierDigits.length) {
    reasons.push('partial product count does not match the multiplier')
  }
  let sum = 0n
  solution.partialProducts.forEach((partial, index) => {
    if (partial.digit !== (multiplierDigits[index] ?? -1) || partial.shift !== index) {
      reasons.push(`partial product ${index} is not the multiplier's place ${index}`)
    }
    const mismatch = checkPartial(partial, multiplicand)
    if (mismatch) {
      reasons.push(mismatch)
    }
    sum += partial.shifted
  })
  if (sum !== product) {
    reasons.push('partial products do not add up to the product')
  }
  const single =
    solution.partialProducts.length === 1 && solution.partialProducts[0]?.shift === 0
  if (single) {
    const only = solution.partialProducts[0]
    if (!only || !sameColumns(solution.columns, only.columns)) {
      reasons.push('single partial product columns do not match the product')
    }
  } else {
    let prior = 0n
    for (let index = 0; index < solution.partialProducts.length - 1; index += 1) {
      prior += solution.partialProducts[index]?.shifted ?? 0n
    }
    const last = solution.partialProducts[solution.partialProducts.length - 1]
    const mismatch = last
      ? digitsMatch(solution.columns, prior, last.shifted, additionIdentity)
      : 'missing partial product'
    if (mismatch) {
      reasons.push(mismatch)
    }
    if (writtenMagnitude(solution.columns) !== product) {
      reasons.push('recorded product columns do not match the product')
    }
  }
  return reasons
}

function checkDivision(solution: WorkedSolution): string[] {
  const reasons: string[] = []
  const dividend = solution.operands[0].magnitude
  const divisor = solution.operands[1].magnitude
  const digits = msbDigits(dividend)
  if (solution.divisionSteps.length !== digits.length) {
    reasons.push('long division does not bring down every dividend digit')
  }
  let remainder = 0n
  let quotient = 0n
  for (let loopIndex = 0; loopIndex < solution.divisionSteps.length; loopIndex += 1) {
    const step = solution.divisionSteps[loopIndex]
    if (!step || step.index !== loopIndex) {
      reasons.push(`division step ${loopIndex} is out of order`)
      break
    }
    const brought = digits[step.index]
    if (brought === undefined || brought !== step.broughtDown) {
      reasons.push(`division step ${step.index} brought down the wrong digit`)
      break
    }
    const working = remainder * 10n + BigInt(step.broughtDown)
    const quotientDigit = divisor === 0n ? -1n : working / divisor
    const product = quotientDigit * divisor
    const next = working - product
    if (
      step.working !== working ||
      BigInt(step.quotientDigit) !== quotientDigit ||
      step.product !== product ||
      step.remainder !== next ||
      next < 0n ||
      (divisor > 0n && next >= divisor)
    ) {
      reasons.push(`division step ${step.index} does not match the operands`)
      break
    }
    remainder = next
    quotient = quotient * 10n + quotientDigit
  }
  if (quotient !== solution.result.magnitude || remainder !== solution.remainder) {
    reasons.push('division steps do not produce the recorded quotient and remainder')
  }
  return reasons
}

function signRuleReason(solution: WorkedSolution): string | null {
  if (solution.signRule === 'non-negative') {
    const negativeOperand = solution.operands.some((operand) => operand.sign === -1)
    if (negativeOperand || solution.result.sign === -1) {
      return 'non-negative work produced a negative sign'
    }
    return null
  }
  if (solution.op === 'mul') {
    const [left, right] = solution.operands
    const differ = left.sign !== right.sign && left.magnitude !== 0n && right.magnitude !== 0n
    const expected = differ ? 'different-signs' : 'same-sign'
    return solution.signRule === expected ? null : 'multiplication sign rule does not match the factors'
  }
  const pair = solution.rewrittenAddition ?? solution.operands
  const differ = pair[0].sign !== pair[1].sign
  const expected = differ ? 'different-signs' : 'same-sign'
  return solution.signRule === expected ? null : 'addition sign rule does not match the signs being added'
}

function derivedRegrouped(solution: WorkedSolution): boolean {
  if (solution.magnitudeOp === 'div') {
    return false
  }
  const columnCarry = solution.columns.some((column) => column.outgoing > 0)
  const partialCarry = solution.partialProducts.some((partial) =>
    partial.columns.some((column) => column.outgoing > 0),
  )
  return columnCarry || partialCarry
}

export function checkWidth(solution: WorkedSolution): CheckResult {
  const width = placeColumnWidth(solution)
  if (width > MAX_PLACE_COLUMNS) {
    return fail([`problem spans ${width} place columns, and the limit is ${MAX_PLACE_COLUMNS}`])
  }
  return { ok: true, reasons: [] }
}
