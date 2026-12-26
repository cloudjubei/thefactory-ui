import { describe, expect, it } from 'vitest'
import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
import {
  groupSignOffCounts,
  isGroupRunAtSignOff,
  isGroupSignOffPark,
  processGroupBadge,
  processGroupCanRevive,
  processGroupLiveState,
  processGroupCardView,
  processGroupLandingCheckView,
  processGroupDraftsTicketUpdate,
  processGroupLegRows,
  processGroupParkView,
  processGroupTotalsLine,
  processGroupLandedNextView,
  processGroupLandingPlanLegIds,
  processGroupResumeInput,
  processGroupResumeRebuildLegIds,
  processGroupResumeView,
  processGroupRevivedShown,
  processGroupWorkMs,
} from './processGroupView'
import { PROCESS_LIVE_TONE, PROCESS_RUN_STATUS_VIEW } from './processView'
import { PROCESS_RUN_WORDS } from './processViewConstants'

const leg = (id: string, over: Partial<ProcessGroupLeg> = {}): ProcessGroupLeg => ({
  id,
  projectId: id,
  storyId: `s-${id}`,
  title: id,
  dependsOn: [],
  status: 'running',
  ...over,
})

const group = (over: Partial<ProcessGroupRun> = {}): ProcessGroupRun => ({
  id: 'g1',
  groupId: 'factory',
  title: 'Messaging',
  status: 'running',
  legs: [leg('tools'), leg('ui', { dependsOn: ['tools'], status: 'blocked' })],
  startedAt: 0,
  updatedAt: 0,
  ...over,
})

describe('processGroupLiveState', () => {
  it.each([
    ['its own stop', group({ status: 'parked' }), 'needs-you'],
    [
      'a project at its sign-off',
      group({ legs: [leg('a', { status: 'at-sign-off' })] }),
      'sign-off',
    ],
    ['a project’s ask', group({ legs: [leg('a', { status: 'needs-you' })] }), 'needs-you'],
    [
      'projects only waiting on other work',
      group({ legs: [leg('a', { status: 'waiting' }), leg('b', { status: 'blocked' })] }),
      'waiting',
    ],
    [
      'a project working beside a waiting one',
      group({ legs: [leg('a', { status: 'waiting' }), leg('b', { status: 'integrating' })] }),
      'running',
    ],
    ['projects working', group({ legs: [leg('a', { status: 'running' })] }), 'running'],
  ] as const)('reads %s', (_label, g, state) => {
    expect(processGroupLiveState(g)).toBe(state)
  })

  it('reads an ended group run as not live', () => {
    expect(processGroupLiveState(group({ status: 'succeeded' }))).toBeUndefined()
  })
})

describe('processGroupBadge', () => {
  it('reads the group run’s own stop as needing you', () => {
    expect(processGroupBadge(group({ status: 'parked' }))).toEqual({
      label: 'Needs you',
      tone: 'on_hold',
    })
  })

  it('reads a running group with a project at its own sign-off as sign off', () => {
    expect(
      processGroupBadge(group({ legs: [leg('tools', { status: 'at-sign-off' }), leg('ui')] })),
    ).toEqual({ label: 'Sign off', tone: 'review' })
  })

  it('reads a running group with a project waiting on an answer as needing you', () => {
    expect(processGroupBadge(group({ legs: [leg('tools', { status: 'needs-you' })] }))).toEqual({
      label: 'Needs you',
      tone: 'on_hold',
    })
  })

  it('reads a running group whose project’s stop its manager has as running, not needing you', () => {
    expect(
      processGroupBadge(group({ legs: [leg('tools', { status: 'manager-on-it' })] })).label,
    ).toBe(PROCESS_RUN_STATUS_VIEW.running.label)
  })

  it('reads a running group whose only moving project waits on another story as waiting', () => {
    expect(
      processGroupBadge(
        group({
          legs: [
            leg('tools', { status: 'integrated' }),
            leg('backend', { status: 'waiting' }),
            leg('ui', { status: 'blocked' }),
          ],
        }),
      ),
    ).toEqual({ label: 'Waiting', tone: 'queued' })
  })

  it('reads a running group as running while another project still works beside the waiting one', () => {
    expect(
      processGroupBadge(
        group({
          legs: [leg('backend', { status: 'waiting' }), leg('tools', { status: 'running' })],
        }),
      ).label,
    ).toBe(PROCESS_RUN_STATUS_VIEW.running.label)
  })

  it('reads a group from its legs’ statuses alone, as a group story’s row has them', () => {
    expect(processGroupBadge({ status: 'running', legs: [{ status: 'needs-you' }] })).toEqual({
      label: 'Needs you',
      tone: 'on_hold',
    })
  })

  it('reads a running group with nothing for you by its status', () => {
    expect(processGroupBadge(group()).label).toBe(PROCESS_RUN_STATUS_VIEW.running.label)
  })

  it('reads a group run that ended with only some projects merged as partly done', () => {
    expect(
      processGroupBadge(
        group({
          status: 'failed',
          legs: [leg('tools', { status: 'integrated' }), leg('ui', { status: 'skipped' })],
        }),
      ),
    ).toEqual({ label: 'Partly done', tone: 'stuck' })
  })

  it('reads a group run whose only merged project was left out as failed', () => {
    expect(
      processGroupBadge(
        group({
          status: 'failed',
          legs: [
            leg('tools', { status: 'integrated', leftOut: { at: 1, reason: 'not needed' } }),
            leg('ui', { status: 'skipped' }),
          ],
        }),
      ),
    ).toEqual(PROCESS_RUN_STATUS_VIEW.failed)
  })

  it('reads a group run that failed with a project done with nothing changed as partly done', () => {
    expect(
      processGroupBadge(
        group({
          status: 'failed',
          legs: [
            leg('docs', { status: 'integrating', committedNothing: true }),
            leg('ui', { status: 'rejected' }),
          ],
        }),
      ),
    ).toEqual({ label: 'Partly done', tone: 'stuck' })
  })

  it('reads a group run that failed with nothing merged as failed', () => {
    expect(
      processGroupBadge(group({ status: 'failed', legs: [leg('ui', { status: 'skipped' })] })),
    ).toEqual(PROCESS_RUN_STATUS_VIEW.failed)
  })

  it('reads an ended group by its status, whatever its legs say', () => {
    expect(
      processGroupBadge(group({ status: 'succeeded', legs: [leg('a', { status: 'at-sign-off' })] }))
        .label,
    ).toBe('Done')
  })
})

describe('processGroupTotalsLine', () => {
  it('counts the projects done while some still go, leaving skipped and rejected ones out', () => {
    expect(
      processGroupTotalsLine({
        legs: [
          leg('a', { status: 'integrated' }),
          leg('b', { status: 'integrating', committedNothing: true }),
          leg('c', { status: 'skipped' }),
          leg('e', { status: 'rejected' }),
          leg('d'),
        ],
      }),
    ).toBe('3 projects · 2 of 3 done')
  })

  it.each([
    ['every project merged work', [leg('a', { status: 'integrated' })], '1 project · 1 merged'],
    [
      'no project changed anything',
      [
        leg('a', { status: 'integrated', committedNothing: true }),
        leg('b', { status: 'rebuilding', committedNothing: true }),
      ],
      '2 projects · 2 done · nothing changed',
    ],
    [
      'some merged and some changed nothing',
      [
        leg('a', { status: 'integrated' }),
        leg('b', { status: 'rebuild-failed' }),
        leg('c', { status: 'integrated', committedNothing: true }),
      ],
      '3 projects · 2 merged · 1 nothing changed',
    ],
    [
      'a left-out project that reads merged',
      [
        leg('a', { status: 'integrated' }),
        leg('b', { status: 'integrated', leftOut: { at: 1, reason: 'not needed' } }),
      ],
      '1 project · 1 merged',
    ],
    [
      'every project skipped or left out',
      [
        leg('a', { status: 'skipped' }),
        leg('b', { status: 'integrated', leftOut: { at: 1, reason: 'not needed' } }),
      ],
      'nothing to bring in',
    ],
    [
      'every project skipped but a rejected one',
      [leg('a', { status: 'skipped' }), leg('b', { status: 'rejected' })],
      '1 rejected',
    ],
  ])('splits what the projects did once all are done: %s', (_, legs, line) => {
    expect(processGroupTotalsLine({ legs })).toBe(line)
  })
})

describe('processGroupLegRows', () => {
  it.each([
    ['while it settles', 'integrating', 'Done · nothing changed', 'done'],
    ['once settled', 'integrated', 'Done · nothing changed', 'done'],
    ['while others build on it', 'rebuilding', 'Nothing changed · building', 'working'],
    ['when that build failed', 'rebuild-failed', 'Nothing changed · build failed', 'stuck'],
  ] as const)(
    'reads a leg whose run committed nothing as done with nothing changed %s, never merging or merged',
    (_, status, label, tone) => {
      const [[row]] = processGroupLegRows(
        group({ legs: [leg('docs', { status, committedNothing: true })] }),
      )
      expect([row.label, row.tone]).toEqual([label, tone])
      expect(row.label).not.toMatch(/merg/i)
    },
  )

  it.each(['integrated', 'rebuilding', 'skipped'] as const)(
    'reads a leg the group left out as left out, never merged, while %s',
    (status) => {
      const [[row]] = processGroupLegRows(
        group({ legs: [leg('docs', { status, leftOut: { at: 1, reason: 'not needed' } })] }),
      )
      expect([row.label, row.tone]).toEqual(['Left out', 'empty'])
    },
  )

  it('reads a leg that merged work as merging, then merged', () => {
    const rows = processGroupLegRows(
      group({
        legs: [leg('docs', { status: 'integrating' }), leg('api', { status: 'integrated' })],
      }),
    ).flat()
    expect(rows.map((r) => r.label)).toEqual([PROCESS_RUN_WORDS.merging, 'Merged'])
  })

  it('offers the settings of a leg waiting to start or failed to start, and of no running one', () => {
    const g = group({
      legs: [
        leg('tools'),
        leg('ui', { dependsOn: ['tools'], status: 'blocked' }),
        leg('site', { status: 'start-failed' }),
      ],
    })
    expect(
      processGroupLegRows(g)
        .flat()
        .map((r) => [r.leg.id, r.settable]),
    ).toEqual([
      ['tools', undefined],
      ['site', true],
      ['ui', true],
    ])
  })

  it('says why a leg started from another branch than it named, and nothing for one that did not', () => {
    const g = group({
      legs: [
        leg('tools', { baseBranch: 'dev', baseFellBack: { from: 'feature/znr-780', to: 'dev' } }),
        leg('ui'),
      ],
    })
    expect(
      processGroupLegRows(g)
        .flat()
        .map((r) => [r.leg.id, r.fellBack]),
    ).toEqual([
      ['tools', 'feature/znr-780 has merged and is gone, so this leg started from dev.'],
      ['ui', undefined],
    ])
  })

  it('offers a leg at its publish gate its own pull request while the others still work', () => {
    const [[ready, building]] = processGroupLegRows(
      group({
        legs: [leg('docs', { status: 'at-publish' }), leg('api', { status: 'running' })],
      }),
    )
    expect(ready).toMatchObject({ label: 'Ready for PR', tone: 'review', publishes: true })
    expect(building!.publishes).toBeUndefined()
  })

  it.each(['needs-you', 'waiting', 'at-sign-off'] as const)(
    'offers publishing the work as it stands of an on-branch leg whose run stopped: %s',
    (status) => {
      const [[row]] = processGroupLegRows(
        group({ buildMode: 'on-branch', legs: [leg('docs', { status, runId: 'r-docs' })] }),
      )
      expect(row!.publishesNow).toBe(true)
    },
  )

  it.each([
    ['a running leg', { status: 'running', runId: 'r' }, 'on-branch'],
    [
      'a leg at its publish gate, whose card publishes it',
      { status: 'at-publish', runId: 'r' },
      'on-branch',
    ],
    ['a leg with no run yet', { status: 'waiting' }, 'on-branch'],
    ['a leg of a group not built on branches', { status: 'needs-you', runId: 'r' }, undefined],
  ] as const)('offers nothing for %s', (_label, over, buildMode) => {
    const [[row]] = processGroupLegRows(
      group({
        ...(buildMode ? { buildMode } : {}),
        legs: [leg('docs', over as Partial<ProcessGroupLeg>)],
      }),
    )
    expect(row!.publishesNow).toBeUndefined()
  })

  it('leaves a leg’s pull request to the group’s own card while the group waits to publish', () => {
    const [[row]] = processGroupLegRows(
      group({
        status: 'parked',
        park: { reason: 'publish', message: 'Publish?', parkedAt: 1 } as never,
        legs: [leg('docs', { status: 'at-publish' })],
      }),
    )
    expect(row!.publishes).toBeUndefined()
  })

  it('says a leg whose stop its manager has is the manager’s, in the running tone, to open', () => {
    const [[row]] = processGroupLegRows(
      group({ legs: [leg('tools', { status: 'manager-on-it' })] }),
    )
    expect(row).toMatchObject({
      label: 'Manager on it',
      tone: 'running',
      openLabel: 'Open its pipeline',
      readyForSignOff: false,
    })
  })

  it('says a leg waiting for other work waits, what for and that it carries on by itself, never that it needs you', () => {
    const [[row]] = processGroupLegRows(
      group({
        legs: [
          leg('tools', {
            status: 'waiting',
            baseBranch: 'dev',
            waitsFor: [{ label: 'ZNR-780', branch: 'znr-780' }],
          }),
        ],
      }),
    )
    expect(row).toMatchObject({
      label: 'Waiting on other work',
      tone: 'queued',
      openLabel: 'Open its pipeline',
      waitsFor: 'Waits for ZNR-780 to reach dev before its proof · carries on by itself',
    })
  })

  it('says nothing more of a waiting leg whose run waits for no other work of its own', () => {
    const [[row]] = processGroupLegRows(group({ legs: [leg('tools', { status: 'waiting' })] }))
    expect(row?.waitsFor).toBeUndefined()
  })

  it('draws a running leg in the running blue, the host merging or building it in orange, merged in green', () => {
    const rows = processGroupLegRows(
      group({
        legs: [
          leg('tools', { status: 'running' }),
          leg('db', { status: 'integrating' }),
          leg('ui', { status: 'rebuilding' }),
          leg('web', { status: 'integrated' }),
        ],
      }),
    ).flat()
    expect(rows.map((r) => [r.leg.id, r.label, r.tone])).toEqual([
      ['tools', 'Running', 'running'],
      ['db', 'Merging', 'working'],
      ['ui', 'Merged · building', 'working'],
      ['web', 'Merged', 'done'],
    ])
  })

  it('draws the legs by dependency level, saying what a blocked one waits for', () => {
    const rows = processGroupLegRows(
      group({
        totals: { legs: { tools: { costUsd: 2 } } } as never,
        legs: [
          leg('ui', { dependsOn: ['tools', 'db'], status: 'blocked' }),
          leg('tools'),
          leg('db', { status: 'integrated', rebuildError: 'tsc failed' }),
        ],
      }),
    )
    expect(rows.map((wave) => wave.map((r) => r.leg.id))).toEqual([['tools', 'db'], ['ui']])
    expect(rows[0][0]).toMatchObject({ label: 'Running', totals: { costUsd: 2 } })
    expect(rows[0][1].error).toBe('tsc failed')
    expect(rows[1][0]).toMatchObject({
      label: 'Waiting on another project',
      waitsFor: 'Waits for tools',
    })
  })

  it('says a leg’s status in the words a run says it in', () => {
    const labels = processGroupLegRows(
      group({
        legs: [
          leg('a', { status: 'needs-you' }),
          leg('b', { status: 'at-sign-off' }),
          leg('c', { status: 'integrating' }),
          leg('d', { status: 'failed' }),
        ],
      }),
    ).flatMap((wave) => wave.map((r) => r.label))
    expect(labels).toEqual(['Needs you', 'Sign off', 'Merging', 'Failed'])
  })

  it('opens a leg at its sign-off to sign it off there', () => {
    const [[row]] = processGroupLegRows(group({ legs: [leg('tools', { status: 'at-sign-off' })] }))
    expect(row).toMatchObject({ openLabel: 'Sign it off', readyForSignOff: true })
    expect(row.waitsFor).toBeUndefined()
  })

  it('says what a leg at its sign-off waits for before it can merge', () => {
    const rows = processGroupLegRows(
      group({
        legs: [
          leg('backend', { status: 'running' }),
          leg('ui', { dependsOn: ['backend'], status: 'at-sign-off' }),
        ],
      }),
    )
    expect(rows[1][0].waitsFor).toBe('Merges after backend is merged')
  })

  it('opens a leg waiting on an answer to answer it, any other to look', () => {
    const [[asking, running]] = processGroupLegRows(
      group({ legs: [leg('a', { status: 'needs-you' }), leg('b')] }),
    )
    expect(asking).toMatchObject({ openLabel: 'Answer it', readyForSignOff: false })
    expect(running).toMatchObject({ openLabel: 'Open its pipeline', readyForSignOff: false })
  })

  it('offers to mark a skipped or stopped leg as landed, never one still working or merged', () => {
    const rows = processGroupLegRows(
      group({
        status: 'failed',
        legs: [
          leg('tools', { status: 'integrated' }),
          leg('backend', { status: 'skipped', runId: 'r' }),
          leg('ui', { status: 'failed', runId: 'r2' }),
        ],
      }),
    ).flat()
    expect(rows.map((r) => [r.leg.id, r.canMarkLanded])).toEqual([
      ['tools', false],
      ['backend', true],
      ['ui', true],
    ])
  })

  it('says a leg follows the run its story already had open, and says nothing of one it started', () => {
    const [followed, own] = processGroupLegRows(
      group({
        legs: [
          leg('backend', { status: 'running', runId: 'fr-run', followsOpenRun: true }),
          leg('ui', { status: 'running', runId: 'own-run' }),
        ],
      }),
    ).flat()
    expect(followed?.follows).toBe(
      'Follows the run its story already had open — started outside this group.',
    )
    expect(own).not.toHaveProperty('follows')
  })

  it('says how a leg marked as landed got there', () => {
    const [row] = processGroupLegRows(
      group({
        legs: [
          leg('backend', {
            status: 'integrated',
            landedBy: {
              commit: 'e9b3c02b8e556cddf40e929faefc993d1a530f20',
              baseRef: 'main',
              source: 'agent-run',
              at: 1,
            },
          }),
        ],
      }),
    ).flat()
    expect(row?.landed).toBe('On main as e9b3c02 — merged by an agent from its run’s chat')
    expect(row?.canMarkLanded).toBe(false)
  })

  it('reads a rejected leg as rejected', () => {
    const [[row]] = processGroupLegRows(group({ legs: [leg('a', { status: 'rejected' })] }))
    expect(row.label).toBe('Rejected')
  })
})

describe('processGroupCardView', () => {
  it('says what the group run’s own stop waits on', () => {
    const parked = group({
      status: 'parked',
      park: { reason: 'leg-failed', legId: 'tools', message: 'tools stopped.', parkedAt: 0 },
    })
    expect(processGroupCardView(parked)).toEqual({
      title: 'Messaging',
      badge: { label: 'Needs you', tone: 'on_hold' },
      sub: '2 projects · 0 of 2 done',
      body: { text: 'tools stopped.', tone: 'on_hold' },
      cta: 'Open the group run',
    })
  })

  it('names the projects ready for their own sign-off', () => {
    expect(
      processGroupCardView(
        group({
          legs: [leg('tools', { status: 'at-sign-off' }), leg('ui', { status: 'at-sign-off' })],
        }),
      ).body,
    ).toEqual({ text: 'tools and ui are ready for sign-off', tone: 'review' })
    expect(
      processGroupCardView(group({ legs: [leg('tools', { status: 'at-sign-off' })] })).body?.text,
    ).toBe('tools is ready for sign-off')
  })

  it('says every project merged when it finished with none rejected', () => {
    expect(
      processGroupCardView(
        group({ status: 'succeeded', legs: [leg('a', { status: 'integrated' })] }),
      ).body,
    ).toEqual({ text: 'Done · every project merged', tone: 'done' })
  })

  it('says nothing changed in any project when no project committed anything', () => {
    const view = processGroupCardView(
      group({
        status: 'succeeded',
        legs: [
          leg('a', { status: 'integrated', committedNothing: true }),
          leg('b', { status: 'integrated', committedNothing: true }),
        ],
      }),
    )
    expect(view.sub).toBe('2 projects · 2 done · nothing changed')
    expect(view.body).toEqual({ text: 'Done — nothing changed in any project', tone: 'done' })
  })

  it('says every project done when some merged work and some changed nothing', () => {
    const view = processGroupCardView(
      group({
        status: 'succeeded',
        legs: [
          leg('a', { status: 'integrated' }),
          leg('b', { status: 'integrated', committedNothing: true }),
        ],
      }),
    )
    expect(view.sub).toBe('2 projects · 1 merged · 1 nothing changed')
    expect(view.body).toEqual({ text: 'Every project done', tone: 'done' })
  })

  it('says only done when it finished with a project that is not done', () => {
    expect(
      processGroupCardView(
        group({
          status: 'succeeded',
          legs: [leg('a', { status: 'integrated' }), leg('b', { status: 'cancelled' })],
        }),
      ).body,
    ).toEqual({ text: 'Done', tone: 'done' })
  })

  it('counts only the projects that merged work beside the rejected ones', () => {
    expect(
      processGroupCardView(
        group({
          status: 'succeeded',
          legs: [
            leg('a', { status: 'integrated' }),
            leg('b', { status: 'integrated', committedNothing: true }),
            leg('c', { status: 'rejected' }),
          ],
        }),
      ).body?.text,
    ).toBe('Done · 1 merged · 1 nothing changed · 1 rejected')
  })

  it('counts the rejected projects when it finished with some', () => {
    expect(
      processGroupCardView(
        group({
          status: 'succeeded',
          legs: [leg('a', { status: 'integrated' }), leg('b', { status: 'rejected' })],
        }),
      ).body?.text,
    ).toBe('Done · 1 merged · 1 rejected')
  })

  it('names only the rejected projects when every other one was skipped', () => {
    const view = processGroupCardView(
      group({
        status: 'succeeded',
        legs: [leg('a', { status: 'skipped' }), leg('b', { status: 'rejected' })],
      }),
    )
    expect(view.sub).toBe('1 rejected')
    expect(view.body).toEqual({ text: 'Done · 1 rejected', tone: 'done' })
  })

  it('says nothing to bring in when every project was skipped or left out', () => {
    const view = processGroupCardView(
      group({
        status: 'succeeded',
        legs: [
          leg('a', { status: 'skipped' }),
          leg('b', { status: 'integrated', leftOut: { at: 1, reason: 'not needed' } }),
        ],
      }),
    )
    expect(view.sub).toBe('nothing to bring in')
    expect(view.body).toEqual({ text: 'Done · nothing to bring in', tone: 'done' })
  })

  it('leaves a left-out project out of what merged', () => {
    const view = processGroupCardView(
      group({
        status: 'succeeded',
        legs: [
          leg('a', { status: 'integrated' }),
          leg('b', { status: 'integrated', leftOut: { at: 1, reason: 'not needed' } }),
        ],
      }),
    )
    expect(view.sub).toBe('1 project · 1 merged')
    expect(view.body).toEqual({ text: 'Done · every project merged', tone: 'done' })
  })

  it('names the rejected projects in the count of a group that ended partly done', () => {
    const view = processGroupCardView(
      group({
        status: 'failed',
        error: 'Partly done — 2 merged · 1 nothing changed · 1 rejected (d)',
        legs: [
          leg('a', { status: 'integrated' }),
          leg('b', { status: 'integrated' }),
          leg('c', { status: 'integrated', committedNothing: true }),
          leg('d', { status: 'rejected' }),
        ],
      }),
    )
    expect(view.badge).toEqual({ label: 'Partly done', tone: 'stuck' })
    expect(view.sub).toBe('3 projects · 2 merged · 1 nothing changed · 1 rejected')
    expect(view.body).toEqual({
      text: 'Partly done — 2 merged · 1 nothing changed · 1 rejected (d)',
      tone: 'stuck',
    })
  })

  it('says why it failed, and nothing while nothing is for you', () => {
    expect(processGroupCardView(group({ status: 'failed', error: 'boom' })).body).toEqual({
      text: 'boom',
      tone: 'stuck',
    })
    expect(processGroupCardView(group()).body).toBeUndefined()
  })
})

describe('processGroupParkView', () => {
  it('offers to change the base of a leg that could not start, and of no leg parked for another reason', () => {
    const parked = (reason: 'leg-start-failed' | 'leg-failed', status: ProcessGroupLeg['status']) =>
      processGroupParkView(
        group({
          status: 'parked',
          park: { reason, legId: 'ui', message: 'ui could not start.', parkedAt: 0 },
          legs: [leg('tools'), leg('ui', { status })],
        }),
      )!
    expect(parked('leg-start-failed', 'start-failed').settingsLeg?.id).toBe('ui')
    expect(parked('leg-failed', 'failed').settingsLeg).toBeUndefined()
    expect(parked('leg-start-failed', 'running').settingsLeg).toBeUndefined()
  })

  it('offers to try a failed merge again, on the mode it had, every mode allowed', () => {
    const view = processGroupParkView(
      group({
        status: 'parked',
        park: {
          reason: 'integration-failed',
          legId: 'ui',
          message: 'ui could not merge.',
          parkedAt: 0,
        },
        legs: [
          leg('tools'),
          leg('ui', { status: 'integration-failed', integrationMode: 'squash' }),
        ],
      }),
    )!
    expect(view.choices.map((c) => c.choice)).toEqual(['retry-integration', 'abandon'])
    expect(view.toMerge.map((m) => [m.leg.id, m.mode])).toEqual([['ui', 'squash']])
    expect(view.modes).toEqual(['merge', 'squash', 'pull-request'])
  })

  it('offers merge or squash only to retry a leg another leg depends on', () => {
    const view = processGroupParkView(
      group({
        status: 'parked',
        park: { reason: 'integration-failed', legId: 'tools', message: 'x', parkedAt: 0 },
      }),
    )!
    expect(view.toMerge.map((m) => [m.leg.id, m.mode])).toEqual([['tools', 'merge']])
    expect(view.modes).toEqual(['merge', 'squash'])
  })

  it('offers to build a merged prerequisite again or skip its rebuild, merging nothing', () => {
    const view = processGroupParkView(
      group({
        status: 'parked',
        park: {
          reason: 'prerequisite-build-failed',
          legId: 'tools',
          message: 'tools could not be rebuilt.',
          parkedAt: 0,
        },
      }),
    )!
    expect(view.choices.map((c) => [c.choice, c.label])).toEqual([
      ['retry-rebuild', 'Build it again'],
      ['skip-rebuild', 'Skip the rebuild'],
      ['abandon', 'Stop the group run'],
    ])
    expect(view.toMerge).toEqual([])
  })

  it('merges nothing for a leg that stopped', () => {
    const view = processGroupParkView(
      group({
        status: 'parked',
        park: { reason: 'leg-failed', legId: 'tools', message: 'Stopped.', parkedAt: 0 },
      }),
    )!
    expect(view.leg?.id).toBe('tools')
    expect(view.choices.map((c) => c.choice)).toEqual(['retry-leg', 'skip-leg', 'abandon'])
    expect(view.toMerge).toEqual([])
    expect(view.modes).toEqual([])
  })

  it('is nothing while the group run is not parked', () => {
    expect(processGroupParkView(group())).toBeUndefined()
  })

  it('drops only the slot parenthetical from the park headline, and the chat card keeps it', () => {
    const message =
      'Waiting for a free run slot (7 of 10 runs working, number 2 in line) and a review'
    const parked = group({
      status: 'parked',
      park: { reason: 'leg-failed', legId: 'tools', message, parkedAt: 0 },
    })
    expect(processGroupParkView(parked)!.message).toBe('Waiting for a free run slot and a review')
    expect(processGroupCardView(parked).body?.text).toBe(message)
  })
})

describe('processGroupResumeInput', () => {
  const park = {
    parkedAt: 7,
    contract: { consumerId: 'ui', refresh: { key: 'api@1' } },
  } as unknown as Parameters<typeof processGroupResumeInput>[1]

  it('names the stop, and sends the mode with a retried merge, and a trimmed note', () => {
    expect(
      processGroupResumeInput('retry-integration', park, { modes: { ui: 'squash' }, note: ' ok ' }),
    ).toEqual({
      choice: 'retry-integration',
      parkedAt: 7,
      note: 'ok',
      integration: { ui: 'squash' },
    })
  })

  it('sends no mode with any other answer, nor an empty note', () => {
    expect(
      processGroupResumeInput('retry-leg', park, { modes: { ui: 'squash' }, note: '  ' }),
    ).toEqual({ choice: 'retry-leg', parkedAt: 7 })
  })

  it('sends no mode when none was picked', () => {
    expect(processGroupResumeInput('retry-integration', park, { modes: {} })).toEqual({
      choice: 'retry-integration',
      parkedAt: 7,
    })
  })

  it('approves the exact provider refresh the stop shows', () => {
    expect(processGroupResumeInput('refresh-contract', park)).toEqual({
      choice: 'refresh-contract',
      parkedAt: 7,
      contractRefreshKey: 'api@1',
    })
  })
})

describe('processGroupWorkMs', () => {
  it('carries the clock on while a step runs, and stops it while none does', () => {
    expect(processGroupWorkMs({ workMs: 1000, ticking: true, at: 5000 }, 7000)).toBe(3000)
    expect(processGroupWorkMs({ workMs: 1000, ticking: false, at: 5000 }, 7000)).toBe(1000)
    expect(processGroupWorkMs(undefined, 7000)).toBeUndefined()
  })
})

describe('processGroupResumeView', () => {
  const backend = (over: Partial<ProcessGroupLeg> = {}) =>
    leg('backend', { status: 'skipped', runId: 'r-backend', ...over })
  const ui = leg('ui', { status: 'skipped', dependsOn: ['backend'] })
  const landed = backend({
    status: 'integrated',
    landedBy: { commit: 'e9b3c02', baseRef: 'main', source: 'agent-run', at: 1 },
  })
  const reason =
    'ui generates an API client from backend\'s swagger/swagger.json, so only that is refreshed (its "generate-swagger" script) — backend is not built.'

  it('says what starts once the prerequisite is refreshed as its plan says, and why', () => {
    expect(
      processGroupResumeView(group({ status: 'failed', legs: [landed, ui] }), {
        backend: {
          kind: 'api-description',
          reason,
          apiDescriptionScript: 'generate-swagger',
          isolation: { watchedPaths: ['src'] },
        },
      }),
    ).toEqual({
      canResume: true,
      effect: `ui starts on the group run’s agent, once backend's API description is refreshed in a scratch copy. ${reason}`,
    })
  })

  it('says a prerequisite is built first when its plan builds it', () => {
    expect(
      processGroupResumeView(group({ status: 'failed', legs: [landed, ui] }), {
        backend: { kind: 'build', reason: 'ui uses backend.' },
      }),
    ).toEqual({
      canResume: true,
      effect: 'ui starts on the group run’s agent, once backend is rebuilt.',
    })
  })

  it('says what starts holds back when the prerequisite cannot be rebuilt here', () => {
    expect(
      processGroupResumeView(group({ status: 'failed', legs: [landed, ui] }), {
        backend: { kind: 'refuse', reason: 'It runs here.' },
      }),
    ).toEqual({
      canResume: true,
      effect:
        "ui can't start yet — backend can't be rebuilt here, so the group run will ask whether to skip its rebuild. It runs here.",
    })
  })

  it('says a prerequisite whose plan is not read yet is rebuilt only if needed', () => {
    expect(processGroupResumeView(group({ status: 'failed', legs: [landed, ui] }))).toEqual({
      canResume: true,
      effect:
        'ui starts on the group run’s agent, once backend is rebuilt if what needs it uses its build output.',
    })
  })

  it('says nothing is rebuilt when the prerequisite already was', () => {
    const rebuilt = backend({ status: 'integrated', rebuiltAt: 4 })
    expect(processGroupResumeView(group({ status: 'failed', legs: [rebuilt, ui] }))).toEqual({
      canResume: true,
      effect: 'ui starts on the group run’s agent straight away.',
    })
  })

  it('says what a skipped leg still waits on', () => {
    expect(processGroupResumeView(group({ status: 'succeeded', legs: [backend(), ui] }))).toEqual({
      canResume: false,
      reason:
        'ui still needs backend, which is not merged — if that work is on its base branch, mark it as merged first.',
    })
  })

  it('is nothing for a group run still going, cancelled, or with nothing left waiting', () => {
    expect(processGroupResumeView(group())).toBeUndefined()
    expect(
      processGroupResumeView(group({ status: 'cancelled', legs: [backend(), ui] })),
    ).toBeUndefined()
    expect(
      processGroupResumeView(
        group({ status: 'succeeded', legs: [leg('a', { status: 'integrated' })] }),
      ),
    ).toBeUndefined()
  })
})

describe('processGroupResumeRebuildLegIds', () => {
  const ui = leg('ui', { status: 'skipped', dependsOn: ['backend'] })

  it('names the merged prerequisites resuming rebuilds first', () => {
    const landed = leg('backend', {
      status: 'integrated',
      landedBy: { commit: 'e9b3c02', baseRef: 'main', source: 'agent-run', at: 1 },
    })
    expect(
      processGroupResumeRebuildLegIds(group({ status: 'failed', legs: [landed, ui] })),
    ).toEqual(['backend'])
  })

  it('names none for a group run that cannot be resumed', () => {
    expect(
      processGroupResumeRebuildLegIds(
        group({ status: 'failed', legs: [leg('backend', { status: 'skipped' }), ui] }),
      ),
    ).toEqual([])
  })

  it('names none for a group run still going, though a skipped leg could start', () => {
    const landed = leg('backend', {
      status: 'integrated',
      landedBy: { commit: 'e9b3c02', baseRef: 'main', source: 'agent-run', at: 1 },
    })
    expect(processGroupResumeRebuildLegIds(group({ legs: [landed, ui] }))).toEqual([])
  })

  it('names none before the group run is loaded', () => {
    expect(processGroupResumeRebuildLegIds(undefined)).toEqual([])
  })
})

describe('processGroupLandingPlanLegIds', () => {
  it('names the leg when a group run still going has legs that need it', () => {
    expect(processGroupLandingPlanLegIds(group(), 'tools')).toEqual(['tools'])
  })

  it('names nothing when no leg needs it', () => {
    expect(processGroupLandingPlanLegIds(group(), 'ui')).toEqual([])
  })

  it('names nothing for an ended group run, which only a resume carries on', () => {
    expect(processGroupLandingPlanLegIds(group({ status: 'failed' }), 'tools')).toEqual([])
  })

  it('names nothing before the group run is loaded', () => {
    expect(processGroupLandingPlanLegIds(undefined, 'tools')).toEqual([])
  })
})

describe('processGroupLandedNextView', () => {
  it('says what needs the leg starts once it is rebuilt as its plan says, and why', () => {
    expect(
      processGroupLandedNextView(group(), 'tools', {
        kind: 'build',
        reason: 'Scratch.',
        isolation: { watchedPaths: ['src'] },
      }),
    ).toBe('ui starts, once tools is built in a scratch copy. Scratch.')
  })

  it('says what needs it holds back when the leg cannot be rebuilt here', () => {
    expect(
      processGroupLandedNextView(group(), 'tools', { kind: 'refuse', reason: 'It runs here.' }),
    ).toBe(
      "ui can't start yet — tools can't be rebuilt here, so the group run will ask whether to skip its rebuild. It runs here.",
    )
  })

  it('says it is rebuilt only if needed while its plan is not read yet', () => {
    expect(processGroupLandedNextView(group(), 'tools')).toBe(
      'ui starts, once tools is rebuilt if what needs it uses its build output.',
    )
  })

  it('says an ended group run is resumed to start what needs it', () => {
    expect(processGroupLandedNextView(group({ status: 'failed' }), 'tools')).toBe(
      'The group run has ended — resume it to start ui.',
    )
  })

  it('says nothing when no leg needs it', () => {
    expect(processGroupLandedNextView(group(), 'ui')).toBeUndefined()
  })
})

describe('processGroupLandingCheckView', () => {
  it('reads a landed check as the commit, where it is, and the story done', () => {
    expect(
      processGroupLandingCheckView({
        landed: true,
        problems: [],
        landing: {
          commit: 'e9b3c02b8e556cddf40e929faefc993d1a530f20',
          baseRef: 'main',
          subject: 'Agent run 538c0ebd',
          source: 'agent-run',
        },
      }),
    ).toEqual({
      landed: true,
      lines: [
        'Commit e9b3c02 — “Agent run 538c0ebd”',
        'On main — merged by an agent from its run’s chat',
        'Every feature of its story is done',
      ],
    })
  })

  it('leaves out a subject the commit has none of', () => {
    expect(
      processGroupLandingCheckView({
        landed: true,
        problems: [],
        landing: { commit: 'abc1234def', baseRef: 'main', source: 'person' },
      }).lines[0],
    ).toBe('Commit abc1234')
  })

  it('reads a refused check as its problems', () => {
    expect(
      processGroupLandingCheckView({ landed: false, problems: ['No commit was found.'] }),
    ).toEqual({ landed: false, lines: ['No commit was found.'] })
  })
})

describe('a group run built on branches', () => {
  const onBranch = (over: Partial<ProcessGroupRun> = {}) =>
    group({ buildMode: 'on-branch', ...over })
  const signOffPark = {
    reason: 'sign-off' as const,
    message: 'Every project is finished. One sign-off decides them all.',
    parkedAt: 0,
  }
  const finished = leg('a', { status: 'at-sign-off' })

  it('reads Sign off at its one decision, and Needs you when that could not be carried out', () => {
    const waiting = onBranch({ status: 'parked', park: signOffPark, legs: [finished] })
    expect(processGroupLiveState(waiting)).toBe('sign-off')
    expect(processGroupBadge(waiting).label).toBe('Sign off')
    expect(
      processGroupLiveState(
        onBranch({
          status: 'parked',
          park: { ...signOffPark, reason: 'sign-off-failed' },
          legs: [finished],
        }),
      ),
    ).toBe('needs-you')
  })

  it('asks nothing while a finished leg waits for the others', () => {
    const building = onBranch({ legs: [finished, leg('b', { status: 'running' })] })
    expect(processGroupLiveState(building)).toBe('running')
    expect(processGroupCardView(building).body).toBeUndefined()
  })

  it('still reads a leg’s own ask as Needs you', () => {
    expect(
      processGroupLiveState(onBranch({ legs: [finished, leg('b', { status: 'needs-you' })] })),
    ).toBe('needs-you')
  })

  it('leaves a run that merges first as it was', () => {
    expect(processGroupLiveState(group({ legs: [finished] }))).toBe('sign-off')
    expect(processGroupCardView(group({ legs: [finished] })).body?.text).toContain(
      'ready for sign-off',
    )
  })

  it('draws a finished leg as finished, waiting for the group, with no sign-off of its own', () => {
    const [[row]] = processGroupLegRows(onBranch({ legs: [finished] })) as [
      [ReturnType<typeof processGroupLegRows>[number][number]],
    ]
    expect(row).toMatchObject({
      label: 'Finished',
      readyForSignOff: false,
      openLabel: 'Open its pipeline',
      waitsFor: 'Waits for the group sign-off',
    })
  })

  it('waits only on a needed leg not finished', () => {
    const rows = processGroupLegRows(
      onBranch({
        legs: [finished, leg('b'), leg('c', { dependsOn: ['a', 'b'], status: 'blocked' })],
      }),
    ).flat()
    expect(rows.find((r) => r.leg.id === 'c')?.waitsFor).toBe('Waits for b')
  })
})

describe('isGroupSignOffPark', () => {
  it.each([
    ['sign-off', true],
    ['sign-off-failed', true],
    ['awaiting-review', false],
    ['leg-failed', false],
  ] as const)('%s is %s', (reason, expected) => {
    expect(isGroupSignOffPark({ reason })).toBe(expected)
  })
})

describe('isGroupRunAtSignOff', () => {
  const parked = (reason: NonNullable<ProcessGroupRun['park']>['reason']) =>
    group({
      status: 'parked',
      buildMode: 'on-branch',
      park: { reason, message: 'm', parkedAt: 1 },
    })

  it('takes a parked group run’s sign-off, and a decision that could not be carried out', () => {
    expect(isGroupRunAtSignOff(parked('sign-off'))).toBe(true)
    expect(isGroupRunAtSignOff(parked('sign-off-failed'))).toBe(true)
  })

  it.each([
    'leg-failed',
    'leg-start-failed',
    'integration-failed',
    'prerequisite-build-failed',
  ] as const)('leaves out a group stop for %s', (reason) => {
    expect(isGroupRunAtSignOff(parked(reason))).toBe(false)
  })

  it('leaves out a run that no longer waits, whatever stop it still carries', () => {
    const park = { reason: 'sign-off' as const, message: 'm', parkedAt: 1 }
    expect(isGroupRunAtSignOff(group({ status: 'running', park }))).toBe(false)
    expect(isGroupRunAtSignOff(group({ status: 'cancelled', park }))).toBe(false)
    expect(isGroupRunAtSignOff(group({ status: 'parked' }))).toBe(false)
  })
})

describe('groupSignOffCounts', () => {
  const atSignOff = (groupId: string, legs: ProcessGroupLeg[]) =>
    group({
      groupId,
      status: 'parked',
      buildMode: 'on-branch',
      park: { reason: 'sign-off', message: 'm', parkedAt: 1 },
      legs,
    })

  it('counts a group run once, however many legs it has', () => {
    const legs = ['a', 'b', 'c'].map((id) => leg(id, { status: 'at-sign-off' }))
    expect(groupSignOffCounts([atSignOff('g', legs)])).toEqual(new Map([['g', 1]]))
  })

  it('counts each group run of a group, and keeps groups apart', () => {
    expect(
      groupSignOffCounts([atSignOff('g', []), atSignOff('g', []), atSignOff('h', [leg('a')])]),
    ).toEqual(
      new Map([
        ['g', 2],
        ['h', 1],
      ]),
    )
  })

  it('has no entry for a group with nothing waiting at sign-off', () => {
    expect(groupSignOffCounts([])).toEqual(new Map())
    expect(groupSignOffCounts([group({ groupId: 'g', status: 'running' })])).toEqual(new Map())
  })
})

describe('processGroupDraftsTicketUpdate', () => {
  it.each([
    ['running', group({ status: 'running' })],
    [
      'stopped for the person away from its sign-off',
      group({ status: 'parked', park: { reason: 'leg-failed', parkedAt: 1 } as never }),
    ],
    [
      'waiting to publish',
      group({ status: 'parked', park: { reason: 'publish', parkedAt: 1 } as never }),
    ],
  ])('offers writing the ticket update on a group run %s', (_label, g) => {
    expect(processGroupDraftsTicketUpdate(g)).toBe(true)
  })

  it.each([
    [
      'at its sign-off',
      group({ status: 'parked', park: { reason: 'sign-off', parkedAt: 1 } as never }),
    ],
    [
      'trying its sign-off again',
      group({ status: 'parked', park: { reason: 'sign-off-failed', parkedAt: 1 } as never }),
    ],
    [
      'awaiting review after handoff',
      group({ status: 'parked', park: { reason: 'awaiting-review', parkedAt: 1 } as never }),
    ],
    ['done', group({ status: 'done' as never })],
    ['cancelled', group({ status: 'cancelled' as never })],
  ])('leaves it to the sign-off, or offers nothing, on a group run %s', (_label, g) => {
    expect(processGroupDraftsTicketUpdate(g)).toBe(false)
  })
})

describe('a group run’s own stop the manager holds on its cause', () => {
  const held = () =>
    group({
      status: 'parked',
      park: {
        reason: 'integration-failed',
        legId: 'ui',
        message: 'The merged result fails its checks.',
        parkedAt: 10,
        hold: {
          at: 20,
          label: 'its cause',
          why: 'The failing files are outside this leg’s change: main’s own break.',
        },
      },
    })

  it('reads as running and the manager’s, not as needing you, however long it holds', () => {
    expect(processGroupLiveState(held())).toBe('running')
    expect(processGroupBadge(held())).toEqual({
      label: PROCESS_RUN_WORDS.managerOnIt,
      tone: PROCESS_LIVE_TONE,
    })
  })

  it('is the person’s once nothing holds it', () => {
    const released = group({
      status: 'parked',
      park: { reason: 'integration-failed', legId: 'ui', message: 'm', parkedAt: 10 },
    })
    expect(processGroupLiveState(released)).toBe('needs-you')
    expect(processGroupBadge(released)).toEqual({ label: 'Needs you', tone: 'on_hold' })
    expect(processGroupParkView(released)!.heldBy).toBeUndefined()
  })

  it('shows what the manager waits on, and keeps the stop’s answers', () => {
    const view = processGroupParkView(held())!
    expect(view.heldBy).toEqual({
      status: 'Manager is holding this, waiting on its cause.',
      why: 'The failing files are outside this leg’s change: main’s own break.',
    })
    expect(view.choices.length).toBeGreaterThan(0)
  })
})

describe('processGroupCanRevive', () => {
  it('offers Revive on a cancelled group run', () => {
    expect(processGroupCanRevive(group({ status: 'cancelled' }))).toBe(true)
  })

  it.each(['running', 'parked', 'failed', 'succeeded'] as const)(
    'offers no Revive on a %s group run',
    (status) => {
      expect(processGroupCanRevive(group({ status }))).toBe(false)
    },
  )

  it('offers no Revive on a cancelled group run another run’s step started', () => {
    expect(processGroupCanRevive(group({ status: 'cancelled', parentRunId: 'run-1' }))).toBe(false)
  })
})

describe('processGroupRevivedShown', () => {
  it('shows a revived group run going again at once, nothing else changed', () => {
    const cancelled = group({ status: 'cancelled', error: 'Stopped by a person.' })
    const shown = processGroupRevivedShown(cancelled)
    expect(shown).toEqual({ ...cancelled, status: 'running' })
    expect(processGroupCanRevive(shown)).toBe(false)
    expect(cancelled.status).toBe('cancelled')
  })
})
