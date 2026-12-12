import { describe, expect, it } from 'vitest'

import { groupSignOffFilePlaces, signOffFileUrl } from './signOffFile'
import { SIGN_OFF_FILE_TEXT } from './signOffFileConstants'

describe('signOffFileUrl', () => {
  it('sends a run’s file to its own sign-off, its id and name escaped', () => {
    expect(signOffFileUrl({ kind: 'run', runId: 'r 1' }, 'email render.png')).toBe(
      '/api/v1/process-runs/r%201/sign-off/files?name=email%20render.png',
    )
  })

  it('sends a group’s file to its sign-off, on the leg chosen', () => {
    expect(signOffFileUrl({ kind: 'group', groupRunId: 'g/1', legId: 'leg&web' }, 'a.png')).toBe(
      '/api/v1/process-group-runs/g%2F1/sign-off/files?name=a.png&legId=leg%26web',
    )
  })
})

describe('signOffFileUrl to a group with no leg named', () => {
  it('leaves the leg to the route, which finds it by what the file proves', () => {
    expect(
      signOffFileUrl({ kind: 'group', groupRunId: 'g1' }, 'a.png', { featureId: 'f-api' }),
    ).toBe('/api/v1/process-group-runs/g1/sign-off/files?name=a.png&featureId=f-api')
  })
})

describe('signOffFileUrl with proof', () => {
  it('names what the file proves, its label and its test run, each escaped', () => {
    expect(
      signOffFileUrl({ kind: 'run', runId: 'r1' }, 'run.log', {
        featureId: 'f 1',
        needsYouItemId: 'ny-0a1b2c3d',
        label: 'Passing run & more',
        testRun: { command: 'npm test -- a', commit: 'abcdef1', result: 'passed' },
      }),
    ).toBe(
      '/api/v1/process-runs/r1/sign-off/files?name=run.log&featureId=f%201&needsYouItemId=ny-0a1b2c3d&label=Passing%20run%20%26%20more&testCommand=npm%20test%20--%20a&testCommit=abcdef1&testResult=passed',
    )
  })

  it('leaves out what was not given, after a group’s leg', () => {
    expect(
      signOffFileUrl({ kind: 'group', groupRunId: 'g1', legId: 'web' }, 'a.png', {
        needsYouItemId: 'ny-0a1b2c3d',
        testRun: { command: 'npm test', result: 'failed' },
      }),
    ).toBe(
      '/api/v1/process-group-runs/g1/sign-off/files?name=a.png&legId=web&needsYouItemId=ny-0a1b2c3d&testCommand=npm%20test&testResult=failed',
    )
  })
})

describe('groupSignOffFilePlaces', () => {
  it('offers one plain button for a group of one repo', () => {
    expect(groupSignOffFilePlaces('g1', [{ legId: 'web', name: 'Web', runId: 'r1' }])).toEqual([
      {
        key: 'web',
        label: SIGN_OFF_FILE_TEXT.add,
        target: { kind: 'group', groupRunId: 'g1', legId: 'web' },
      },
    ])
  })

  it('names the repo on each button when there are several, leaving out a repo with no run', () => {
    const places = groupSignOffFilePlaces('g1', [
      { legId: 'web', name: 'Web', runId: 'r1' },
      { legId: 'api', name: 'API' },
      { legId: 'ios', name: 'iOS', runId: 'r3' },
    ])
    expect(places.map((p) => p.label)).toEqual([
      SIGN_OFF_FILE_TEXT.addTo('Web'),
      SIGN_OFF_FILE_TEXT.addTo('iOS'),
    ])
    expect(places.map((p) => p.repo)).toEqual(['Web', 'iOS'])
    expect(places.map((p) => p.target)).toEqual([
      { kind: 'group', groupRunId: 'g1', legId: 'web' },
      { kind: 'group', groupRunId: 'g1', legId: 'ios' },
    ])
  })

  it('offers nothing while no repo has a run', () => {
    expect(groupSignOffFilePlaces('g1', [{ legId: 'web', name: 'Web' }])).toEqual([])
  })
})
