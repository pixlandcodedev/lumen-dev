/** Which screens a parent may see only after the PIN, in this sitting. */

export type GateScreen =
  | 'home'
  | 'practice'
  | 'summary'
  | 'paper'
  | 'check'
  | 'check-done'
  | 'family'
  | 'skill-pick'
  | 'check-results'
  | 'setup-create'
  | 'setup-edit'
  | 'pin-enter'
  | 'pin-create'
  | 'recovery-show'
  | 'recover-entry'

const PARENT: ReadonlySet<GateScreen> = new Set(['family', 'skill-pick', 'check-results', 'setup-edit'])

/** Opening one of these locks Family. A check is handed to the child, so it locks too. */
const LOCKS: ReadonlySet<GateScreen> = new Set(['home', 'practice', 'summary', 'paper', 'check', 'check-done'])

export interface GateDecision {
  unlocked: boolean
  /** When set, the navigation is refused and the PIN screen is shown instead. */
  redirect: 'pin-enter' | null
}

export function isParentScreen(screen: GateScreen): boolean {
  return PARENT.has(screen)
}

/**
 * One guard for the unlocked sitting.
 * Parent screens open only while unlocked. Student screens, including leaving a check, lock it.
 */
export function gateNavigation(unlocked: boolean, next: GateScreen): GateDecision {
  if (LOCKS.has(next)) return { unlocked: false, redirect: null }
  if (PARENT.has(next)) {
    if (!unlocked) return { unlocked: false, redirect: 'pin-enter' }
    return { unlocked: true, redirect: null }
  }
  return { unlocked, redirect: null }
}
