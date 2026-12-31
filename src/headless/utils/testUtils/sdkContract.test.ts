import { describe, expect, it } from 'vitest'
import { sdkBodyProblems, sdkOperations } from './sdkContract'

const AGENT = { runner: 'api' }
const START = {
  projectId: 'p',
  goalId: 'g',
  spendCapUsd: 250,
  agents: [AGENT],
  decidedVia: 'web',
}

describe('the generated client, read for a test', () => {
  it('names its operations by method and path', () => {
    const operations = sdkOperations()
    expect(operations.get('POST /api/v1/goal-loops')).toBe('StartGoalLoop')
    expect(operations.get('GET /api/v1/projects/{projectId}/goal-loop')).toBe('GetGoalLoop')
    expect(operations.has('GET /api/v1/goal-loops')).toBe(false)
  })

  it.each([
    ['takes what is asked', START, []],
    ['takes an optional field', { ...START, agents: [{ ...AGENT, effort: 'high' }] }, []],
    ['misses a field', { ...START, projectId: undefined }, ['body.projectId is missing']],
    ['refuses a type', { ...START, spendCapUsd: '250' }, ['body.spendCapUsd is no number']],
    ['refuses a field nobody reads', { ...START, budget: 1 }, ['body.budget is not taken']],
    [
      'reads what a field holds',
      { ...START, agents: [{ ...AGENT, turnLimit: { limitTurns: 1 } }] },
      2,
    ],
    ['refuses a word that is no choice', { ...START, decidedVia: 'card' }, 3],
    ['refuses no body at all', undefined, ['body is no object']],
  ])('%s', (_what, body, problems) => {
    const found = sdkBodyProblems('StartGoalLoop', body)
    if (typeof problems === 'number') expect(found).toHaveLength(problems)
    else expect(found).toEqual(problems)
  })

  it('reads every entry of a list, and a type the client names', () => {
    const agent = { runner: 'api', turnLimit: { limitTurns: true, maxTurns: 5 } }
    const body = { agentAt: 0, lastRead: [agent], decidedVia: 'web' }
    expect(sdkBodyProblems('TryGoalLoopAgentAgain', body)).toEqual([])
    const lastRead = [agent, { ...agent, name: 'x' }]
    expect(sdkBodyProblems('TryGoalLoopAgentAgain', { ...body, lastRead })).toEqual([
      'body.lastRead[1].name is not taken',
    ])
    expect(sdkBodyProblems('TryGoalLoopAgentAgain', { ...body, lastRead: agent })).toEqual([
      'body.lastRead is no list',
    ])
  })

  it('takes no body where the operation has none, and never passes what it cannot read', () => {
    expect(sdkBodyProblems('NoteGoalLoopLooked', undefined)).toEqual([])
    expect(sdkBodyProblems('NoteGoalLoopLooked', {})).toEqual(['body is not taken'])
    expect(sdkBodyProblems('NoSuchThing', {})).toEqual(['the client has no operation NoSuchThing'])
    expect(sdkBodyProblems('RunTrainerTool', {})).toEqual(['body cannot be read here'])
  })
})
