import { describe, expect, it } from 'vitest'
import { gateNavigation, isParentScreen, type GateScreen } from './gate.ts'

const parents: GateScreen[] = ['family', 'skill-pick', 'check-results', 'setup-edit']
const student: GateScreen[] = ['home', 'practice', 'summary', 'paper', 'check', 'check-done']

describe('PIN gate', () => {
  it('refuses Family, skill pick, check results, and learner edit until the PIN unlocks them', () => {
    for (const screen of parents) {
      expect(isParentScreen(screen)).toBe(true)
      expect(gateNavigation(false, screen)).toEqual({ unlocked: false, redirect: 'pin-enter' })
      expect(gateNavigation(true, screen)).toEqual({ unlocked: true, redirect: null })
    }
  })

  it('locks Family when opening the student view, a check, or the Done screen', () => {
    for (const screen of student) {
      expect(gateNavigation(true, screen)).toEqual({ unlocked: false, redirect: null })
    }
  })

  it('keeps the PIN screen and first-run setup from needing an earlier unlock', () => {
    for (const screen of ['pin-enter', 'pin-create', 'setup-create', 'recovery-show', 'recover-entry'] as GateScreen[]) {
      expect(gateNavigation(false, screen)).toEqual({ unlocked: false, redirect: null })
    }
    expect(gateNavigation(true, 'pin-create').unlocked).toBe(true)
  })
})
