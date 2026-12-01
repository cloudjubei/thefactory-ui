import { describe, expect, it } from 'vitest'
import {
  DEPLOYMENT_COMMITS,
  DEPLOYMENT_EARLIER,
  DEPLOYMENT_GROUP_START,
  DEPLOYMENT_LATER,
  DEPLOYMENT_NEEDS_YOU,
  DEPLOYMENT_PROGRESS,
  DEPLOYMENT_RECIPE_COUNT,
  DEPLOYMENT_STARTED_BY,
  DEPLOYMENT_STOP_BODY,
  DEPLOYMENT_STOP_TITLE,
} from './deploymentConstants'

describe('the deployment words', () => {
  it('count one and many', () => {
    expect([DEPLOYMENT_COMMITS(1), DEPLOYMENT_COMMITS(9)]).toEqual(['1 commit', '9 commits'])
    expect([DEPLOYMENT_EARLIER(1), DEPLOYMENT_EARLIER(3)]).toEqual([
      '1 earlier step · show all',
      '3 earlier steps · show all',
    ])
    expect([DEPLOYMENT_LATER(1), DEPLOYMENT_LATER(4)]).toEqual([
      '1 more step to go · show all',
      '4 more steps to go · show all',
    ])
    expect([DEPLOYMENT_RECIPE_COUNT(1), DEPLOYMENT_RECIPE_COUNT(12)]).toEqual([
      'Recipe · 1 step',
      'Recipe · 12 steps',
    ])
    expect([DEPLOYMENT_GROUP_START(1), DEPLOYMENT_GROUP_START(3)]).toEqual([
      'Start 1 deployment',
      'Start 3 deployments',
    ])
  })

  it('name what waits, how far it got and what a stop does', () => {
    expect(DEPLOYMENT_NEEDS_YOU(2)).toBe('Needs you · 2')
    expect(DEPLOYMENT_PROGRESS(3, 12)).toBe('3 of 12 done')
    expect(DEPLOYMENT_STARTED_BY('5 minutes ago')).toBe('Started 5 minutes ago')
    expect(DEPLOYMENT_STOP_TITLE('compass-be')).toBe('Stop compass-be’s deployment?')
    expect(DEPLOYMENT_STOP_BODY('Push dev')).toBe(
      'It stops at Push dev. Steps already done stay done; pushes are not undone.',
    )
  })
})
