import type { ProcessGroupPark } from 'thefactory-tools/types'
import { processGroupParkChoices } from 'thefactory-tools/utils'
import { describe, expect, it } from 'vitest'

import { processGroupParkAnswersView } from './processGroupParkAnswers'
import { PROCESS_GROUP_STOP_CONFIRM_COPY } from './processGroupViewConstants'

const at = (park: Pick<ProcessGroupPark, 'reason' | 'moved'>) =>
  processGroupParkAnswersView(processGroupParkChoices(park))

const AGENT = 'What should the agent know?'
const LEGS = 'What should the legs that need it know?'
const KEPT = 'A note to keep with this decision'

describe('processGroupParkAnswersView', () => {
  it.each([
    ['leg-failed', { 'retry-leg': AGENT, 'skip-leg': KEPT }],
    ['leg-start-failed', { 'retry-leg': AGENT, 'skip-leg': KEPT }],
    ['prerequisite-build-failed', { 'retry-rebuild': LEGS, 'skip-rebuild': LEGS }],
    ['package-publish-failed', { 'retry-package-publish': LEGS, 'skip-package-publish': LEGS }],
    ['integration-failed', { 'retry-integration': KEPT }],
    ['new-project-failed', { 'retry-new-project': KEPT }],
    ['plan-merge-refused', { 'retry-plan-merge': KEPT }],
  ] as const)('says who reads the note of each answer at %s', (reason, captions) => {
    expect(
      Object.fromEntries(at({ reason }).answers.map((a) => [a.choice, a.optionalNote])),
    ).toEqual(captions)
  })

  it('leads with the stop’s own first answer, and each says what it does', () => {
    const { answers, fromManager } = at({ reason: 'integration-failed', moved: true })
    expect(answers.map((a) => [a.choice, a.leads])).toEqual([
      ['bring-in-pushed', true],
      ['retry-integration', undefined],
    ])
    expect(answers.every((a) => a.does.length > 0 && a.key === a.choice)).toBe(true)
    expect(fromManager).toBe(false)
  })

  it('leaves stopping the group run a quiet link that asks first and takes no note', () => {
    const { minor } = at({ reason: 'leg-failed' })
    expect(minor).toHaveLength(1)
    expect(minor[0]).toMatchObject({
      choice: 'abandon',
      confirm: {
        text: PROCESS_GROUP_STOP_CONFIRM_COPY.body,
        label: PROCESS_GROUP_STOP_CONFIRM_COPY.confirm,
      },
    })
    expect(minor[0]).not.toHaveProperty('optionalNote')
  })
})
