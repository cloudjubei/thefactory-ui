import { describe, expect, it } from 'vitest'

import type { ProcessRun } from 'thefactory-tools/types'

import {
  processAlreadyLandedAsked,
  processAlreadyLandedOffer,
  processAlreadyOnBaseSignOff,
  processNamedLandingConfirm,
  processNamedLandingInput,
  processNamedLandingAsks,
  processNamedLandingShown,
  processNothingToMergeSignOff,
  processReportApproveWords,
  processSignOffWayless,
} from './processAlreadyLanded'
import { PROCESS_NAMED_LANDING_COPY } from './processAlreadyLandedConstants'

const SHA = '1d1ed0a8841681a62be9ccb503bffaee08dedbd8'
const landedBy = { commit: SHA, subject: 'notes' }
const workBranch = { name: 'factory/pdf-62f6dc78', baseRef: 'dev', baseSha: SHA }
const run = {
  storyId: 'c6df09da',
  scope: { kind: 'project' as const, projectId: 'web' },
  workBranch,
}

const preview = {
  check: { kind: 'already-landed' as const, baseRef: 'dev', tip: '7'.repeat(40), landedBy },
  offered: true,
  features: [
    { id: 'f3', title: 'Remove the smoke script', status: 'reviewable', after: 'done' },
    { id: 'f4', title: 'Still pending', status: 'pending', after: 'pending' },
  ],
}

describe('processAlreadyLandedAsked', () => {
  const stopped = {
    id: 'ed34ace8',
    projectId: 'thefactory-tools',
    scope: { kind: 'project' as const, projectId: 'thefactory-tools' },
    storyId: 'c6df09da',
    title: 'Story',
    workBranch,
    status: 'parked',
    loopCounts: {},
    startedAt: 0,
    updatedAt: 0,
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      frozenAt: 0,
      loops: [],
      steps: [
        { id: 'resolve-conflict~2', name: 'Resolve conflict', kind: 'agent' },
        { id: 'confirm-landing~2', name: 'Confirm the merge', kind: 'gate' },
      ],
    },
    ledger: [],
    park: { reason: 'step-failed', stepId: 'resolve-conflict~2', message: 'm', parkedAt: 1 },
  } as ProcessRun

  it('asks for a run at a stop of its own when the stop is what is asked about', () => {
    expect(processAlreadyLandedAsked(stopped, 'stop')).toBe(true)
  })

  it('does not ask for a run at a stop when an ended run is what is asked about', () => {
    expect(processAlreadyLandedAsked(stopped, 'ended')).toBe(false)
  })

  it('asks nothing without a run', () => {
    expect(processAlreadyLandedAsked(undefined, 'stop')).toBe(false)
  })
})

describe('processAlreadyLandedOffer', () => {
  it('offers finishing as landed, saying where the work already is and what becomes done', () => {
    expect(processAlreadyLandedOffer(run, preview)).toEqual({
      text: 'Nothing to merge — this work was already on dev (since 1d1ed0a “notes”).',
      sha: SHA,
      features: [
        { dependency: 'web/c6df09da.f3', title: 'Remove the smoke script', becomesDone: true },
        { dependency: 'web/c6df09da.f4', title: 'Still pending', becomesDone: false },
      ],
      label: 'Finish as already merged',
      detail:
        'Nothing is merged: its features are marked done, the work branch factory/pdf-62f6dc78 is removed and the run moves to History.',
    })
  })

  it('says nothing changed in the repo and names no commit when the branch committed nothing', () => {
    const nothing = {
      ...preview,
      check: { ...preview.check, committedNothing: true as const },
      features: [],
    }
    const offer = processAlreadyLandedOffer(run, nothing)
    expect(offer?.text).toBe('Done — nothing changed in the repo.')
    expect(offer).not.toHaveProperty('sha')
    expect(offer?.features).toEqual([])
    expect(offer?.label).toBe('Finish as done')
    expect(JSON.stringify(offer)).not.toMatch(/already merged|as merged/)
  })

  it("names a group leg's features in the leg's project, and bare ids for a run on no story", () => {
    const leg = { ...run, projectId: 'docs', scope: { kind: 'group' as const, groupId: 'g1' } }
    expect(processAlreadyLandedOffer(leg, preview)?.features[0]?.dependency).toBe(
      'docs/c6df09da.f3',
    )
    const storyless = { scope: run.scope, workBranch }
    expect(processAlreadyLandedOffer(storyless, preview)?.features[0]?.dependency).toBe('f3')
  })

  it('counts a feature already done as not becoming done', () => {
    const done = {
      ...preview,
      features: [{ id: 'f3', title: 'Done before', status: 'done', after: 'done' }],
    }
    expect(processAlreadyLandedOffer(run, done)?.features[0]?.becomesDone).toBe(false)
  })

  it('offers nothing when git found work the base does not hold', () => {
    expect(
      processAlreadyLandedOffer(run, { ...preview, check: { kind: 'adds-work', commits: 1 } }),
    ).toBeUndefined()
  })

  it('offers nothing for a run that cannot be finished so', () => {
    expect(processAlreadyLandedOffer(run, { ...preview, offered: false })).toBeUndefined()
  })

  it('offers nothing before the server answered', () => {
    expect(processAlreadyLandedOffer(run, undefined)).toBeUndefined()
  })

  it('offers nothing for a run with no work branch', () => {
    expect(processAlreadyLandedOffer({ storyId: 's', scope: run.scope }, preview)).toBeUndefined()
  })
})

describe('processAlreadyOnBaseSignOff', () => {
  it('says up front that approving merges nothing, and approves by the first way offered', () => {
    expect(processAlreadyOnBaseSignOff(workBranch, landedBy)).toEqual({
      notice:
        'The work branch adds nothing dev does not already hold — it has been on dev since 1d1ed0a “notes”. Approving merges nothing: its features are marked done and the work branch is removed.',
      approveLabel: 'Approve — already on dev',
      decision: { mode: 'merge' },
    })
  })

  it('approves by the narrowed way of a group leg', () => {
    expect(processAlreadyOnBaseSignOff(workBranch, landedBy, ['squash'])?.decision).toEqual({
      mode: 'squash',
    })
  })

  it('is nothing when the base does not hold the work', () => {
    expect(processAlreadyOnBaseSignOff(workBranch, undefined)).toBeUndefined()
  })
})

describe('processNothingToMergeSignOff', () => {
  const branch = { name: 'work', baseRef: 'main' }

  it('accepts a report when the branch changed nothing, saying nothing changed in the repo', () => {
    expect(processNothingToMergeSignOff(branch, true)).toEqual({
      notice: 'Nothing changed in the repo, so approving only marks the run done.',
      approveLabel: 'Accept report',
      approveDoes: 'Closes the run with this report.',
      decision: { mode: 'merge' },
    })
  })

  it('sends the first way the run allows where an approval must carry one', () => {
    expect(processNothingToMergeSignOff(branch, true, ['pull-request'])?.decision).toEqual({
      mode: 'pull-request',
    })
  })

  it('sends no way at all where an approval may stand without one', () => {
    const accept = processNothingToMergeSignOff(branch, true, ['squash'], true)
    expect(accept).toBeDefined()
    expect(accept && 'decision' in accept).toBe(false)
  })

  it('stands aside while there is work to merge', () => {
    expect(processNothingToMergeSignOff(branch, undefined)).toBeUndefined()
    expect(processNothingToMergeSignOff(branch, undefined, undefined, true)).toBeUndefined()
  })
})

describe('processSignOffWayless', () => {
  const plan = (after: string[] = []) =>
    ({
      steps: [
        { id: 'review', name: 'Review', kind: 'agent' },
        { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
        ...after.map((kind) => ({ id: kind, name: kind, kind })),
      ],
    }) as unknown as ProcessRun['plan']
  const at = (stepId: string | undefined) =>
    stepId ? { reason: 'gate' as const, stepId, message: 'm', parkedAt: 1 } : undefined

  it('holds at a gate of a root run that only a cleanup follows', () => {
    expect(processSignOffWayless({ plan: plan(), park: at('sign-off') })).toBe(true)
    expect(processSignOffWayless({ plan: plan(['cleanup']), park: at('sign-off') })).toBe(true)
  })

  it('does not hold where more work follows, for a group’s leg, or with no stop', () => {
    expect(processSignOffWayless({ plan: plan(['gate']), park: at('sign-off') })).toBe(false)
    expect(processSignOffWayless({ plan: plan(), park: at('review') })).toBe(false)
    expect(processSignOffWayless({ plan: plan(), park: at('sign-off'), groupRunId: 'g' })).toBe(
      false,
    )
    expect(processSignOffWayless({ plan: plan(), park: at(undefined) })).toBe(false)
  })
})

describe('processReportApproveWords', () => {
  const ending = {
    plan: {
      steps: [
        { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
        { id: 'cleanup', name: 'Cleanup', kind: 'cleanup' },
      ],
    } as unknown as ProcessRun['plan'],
    park: { reason: 'gate' as const, stepId: 'sign-off', message: 'm', parkedAt: 1 },
  }
  const going = {
    ...ending,
    plan: {
      steps: [
        { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
        { id: 'post', name: 'Post', kind: 'agent' },
      ],
    } as unknown as ProcessRun['plan'],
  }

  it('says what a settled sign-off says', () => {
    expect(
      processReportApproveWords(ending, true, {
        approveLabel: 'Accept report',
        approveDoes: 'Closes.',
      }),
    ).toEqual({ label: 'Accept report', detail: 'Closes.' })
    expect(
      processReportApproveWords(ending, true, { approveLabel: 'Approve — already on main' }),
    ).toEqual({
      label: 'Approve — already on main',
      detail: 'Signs the run off and brings its work in.',
    })
  })

  it('brings the work in where the approval does', () => {
    expect(processReportApproveWords(ending, true)).toEqual({
      label: 'Approve',
      detail: 'Signs the run off and brings its work in.',
    })
  })

  it('closes the run with its report where the approval brings nothing in and ends it', () => {
    expect(processReportApproveWords(ending, false)).toEqual({
      label: 'Accept report',
      detail: 'Closes the run with this report.',
    })
  })

  it('only approves, with no words of its own, where more of the run follows', () => {
    expect(processReportApproveWords(going, false)).toEqual({ label: 'Approve' })
  })
})

describe('processNamedLandingInput', () => {
  it('reads a link as the pull request that brought the work in', () => {
    expect(processNamedLandingInput('  https://github.com/acme/api/pull/394 ')).toEqual({
      pullRequestUrl: 'https://github.com/acme/api/pull/394',
    })
    expect(processNamedLandingInput('http://git.local/acme/web/pull/3')).toEqual({
      pullRequestUrl: 'http://git.local/acme/web/pull/3',
    })
  })

  it('reads anything else of one word as the commit on the base', () => {
    expect(processNamedLandingInput('3e4fcebd')).toEqual({ commit: '3e4fcebd' })
    expect(processNamedLandingInput(` ${SHA}\n`)).toEqual({ commit: SHA })
    expect(processNamedLandingInput('origin/dev~2')).toEqual({ commit: 'origin/dev~2' })
  })

  it('reads nothing from an empty field, and refuses more than one thing', () => {
    expect(processNamedLandingInput('   ')).toBeUndefined()
    for (const text of ['3e4f 2fbb', 'https://github.com/a/b/pull/1 3e4fcebd']) {
      expect(processNamedLandingInput(text)).toEqual({ error: PROCESS_NAMED_LANDING_COPY.notOne })
    }
  })
})

describe('processNamedLandingConfirm', () => {
  it('says what finishing by a link or a commit records, and that nothing is merged', () => {
    const url = 'https://github.com/acme/api/pull/394'
    expect(processNamedLandingConfirm({ pullRequestUrl: url })).toBe(
      PROCESS_NAMED_LANDING_COPY.confirmByLink(url),
    )
    expect(processNamedLandingConfirm({ commit: SHA })).toBe(
      PROCESS_NAMED_LANDING_COPY.confirmByCommit(SHA.slice(0, 8)),
    )
    expect(processNamedLandingConfirm({ commit: 'origin/dev~2' })).toBe(
      PROCESS_NAMED_LANDING_COPY.confirmByCommit('origin/dev~2'),
    )
    expect(PROCESS_NAMED_LANDING_COPY.confirmByCommit('x')).toMatch(/Nothing is merged or pushed/)
  })
})

describe('processNamedLandingShown', () => {
  const branch = { name: 'factory/x', baseRef: 'main', baseSha: 'a'.repeat(40) }
  const atSignOff = {
    id: 'r',
    status: 'parked',
    workBranch: branch,
    ledger: [],
    plan: { steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }] },
    park: { reason: 'gate', stepId: 'sign-off', message: 'm', parkedAt: 1 },
  } as unknown as ProcessRun
  const stopped = { ...atSignOff, status: 'failed', park: undefined } as unknown as ProcessRun

  it('waits at a sign-off until it is known whether the branch committed anything', () => {
    expect(processNamedLandingShown(atSignOff, undefined)).toBe(false)
    expect(processNamedLandingShown(atSignOff, { nothingToMerge: true })).toBe(false)
    expect(processNamedLandingShown(atSignOff, {})).toBe(true)
  })

  it('is offered where the run takes it without asking, once it stopped', () => {
    expect(processNamedLandingShown(stopped, undefined)).toBe(true)
  })

  it('is never offered where the run does not take it', () => {
    const repoFree = { ...atSignOff, plan: { ...atSignOff.plan, repoEffects: 'none' as const } }
    expect(processNamedLandingShown(repoFree, {})).toBe(false)
    expect(processNamedLandingShown({ ...atSignOff, workBranch: undefined }, {})).toBe(false)
  })

  it('asks a project with no git of its own nothing first', () => {
    const shadow = { ...atSignOff, workBranch: { ...branch, shadow: true as const } }
    expect(processNamedLandingAsks(shadow)).toBe(false)
    expect(processNamedLandingAsks(atSignOff)).toBe(true)
    expect(processNamedLandingAsks(stopped)).toBe(false)
  })
})
