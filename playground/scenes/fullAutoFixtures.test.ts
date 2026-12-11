import { describe, expect, it } from 'vitest'

import { ASK_CASES, FULL_AUTO_CASES, askWaitingView, fullAutoRecord } from './fullAutoFixtures'
import { fullAutoCards, runFullAutoScope } from 'thefactory-ui/headless'
import { fullAutoRun } from './fullAutoFixtures'

describe('full-auto scene fixtures', () => {
  it('offer Decline on the permission ask and Defer on the feature run’s blocker, from the run’s own choices', () => {
    for (const which of ASK_CASES.map((c) => c.id)) {
      const choices = askWaitingView(which).choices.map((c) => c.choice)
      expect(choices).toContain(which.startsWith('decline') ? 'decline' : 'defer')
    }
  })

  it('draw a card for every case, on a run full auto answers', () => {
    expect(runFullAutoScope(fullAutoRun())).toEqual({
      kind: 'project',
      projectId: 'thefactory-tools',
    })
    for (const which of FULL_AUTO_CASES.map((c) => c.id)) {
      expect(fullAutoCards(fullAutoRecord(which).actions).length).toBeGreaterThan(0)
    }
  })
})
