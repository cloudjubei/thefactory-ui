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
    expect(places.map((p) => p.target)).toEqual([
      { kind: 'group', groupRunId: 'g1', legId: 'web' },
      { kind: 'group', groupRunId: 'g1', legId: 'ios' },
    ])
  })

  it('offers nothing while no repo has a run', () => {
    expect(groupSignOffFilePlaces('g1', [{ legId: 'web', name: 'Web' }])).toEqual([])
  })
})
