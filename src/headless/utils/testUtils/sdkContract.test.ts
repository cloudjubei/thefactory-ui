import { describe, expect, it } from 'vitest'
import { sdkBodyProblems, sdkOperations } from './sdkContract'

const START = { projectId: 'p', goalId: 'g', spendCapUsd: 250, decidedVia: 'web' }

describe('the generated client, read for a test', () => {
  it('names its operations by method and path', () => {
    const operations = sdkOperations()
    expect(operations.get('POST /api/v1/goal-loops')).toBe('StartGoalLoop')
    expect(operations.get('GET /api/v1/projects/{projectId}/goal-loop')).toBe('GetGoalLoop')
    expect(operations.has('GET /api/v1/goal-loops')).toBe(false)
  })

  it.each([
    ['takes what is asked', START, []],
    ['takes an optional field', { ...START, turnLimit: { limitTurns: true, maxTurns: 5 } }, []],
    ['misses a field', { ...START, projectId: undefined }, ['body.projectId is missing']],
    ['refuses a type', { ...START, spendCapUsd: '250' }, ['body.spendCapUsd is no number']],
    ['refuses a field nobody reads', { ...START, budget: 1 }, ['body.budget is not taken']],
    ['reads what a field holds', { ...START, turnLimit: { limitTurns: 1 } }, 2],
    ['refuses a word that is no choice', { ...START, decidedVia: 'card' }, 3],
    ['refuses no body at all', undefined, ['body is no object']],
  ])('%s', (_what, body, problems) => {
    const found = sdkBodyProblems('StartGoalLoop', body)
    if (typeof problems === 'number') expect(found).toHaveLength(problems)
    else expect(found).toEqual(problems)
  })

  it('takes no body where the operation has none, and never passes what it cannot read', () => {
    expect(sdkBodyProblems('NoteGoalLoopLooked', undefined)).toEqual([])
    expect(sdkBodyProblems('NoteGoalLoopLooked', {})).toEqual(['body is not taken'])
    expect(sdkBodyProblems('NoSuchThing', {})).toEqual(['the client has no operation NoSuchThing'])
    expect(sdkBodyProblems('ApproveGoal', { spec: {}, decidedVia: 'web' })).toEqual([
      'body.spec cannot be read here: GoalSpec',
    ])
  })
})
