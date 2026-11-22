/** One keypad: 1–9, then a corner key, 0, and Erase. Practice, walkthrough, and the PIN use it. */

export function DigitKeypad(props: {
  label: string
  disabled?: boolean
  /** Number keys stay in place but do not type, as on a sign step. */
  numbers?: boolean
  onDigit: (digit: string) => void
  onErase: () => void
  corner?: 'blank' | 'point' | 'sign'
  onCorner?: () => void
}) {
  const corner = props.corner ?? 'blank'
  const numbersOff = props.numbers === false || props.disabled === true
  return (
    <div class="keypad" role="group" aria-label={props.label}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
        <button key={digit} type="button" class="key" disabled={numbersOff} onClick={() => props.onDigit(digit)}>
          {digit}
        </button>
      ))}
      {corner === 'point' ? (
        <button type="button" class="key point-key" aria-label="Place the decimal point" disabled={props.disabled} onClick={props.onCorner}>
          .
        </button>
      ) : corner === 'sign' ? (
        <button type="button" class="key sign-key" aria-label="Toggle the answer sign" disabled={props.disabled} onClick={props.onCorner}>
          −
        </button>
      ) : (
        <button type="button" class="key blank" tabIndex={-1} aria-hidden="true" />
      )}
      <button type="button" class="key" disabled={numbersOff} onClick={() => props.onDigit('0')}>
        0
      </button>
      <button type="button" class="key word" disabled={props.disabled} onClick={props.onErase}>
        Erase
      </button>
    </div>
  )
}
