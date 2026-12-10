import { describe, expect, it, vi } from 'vitest'

import {
  isStartProcessRunGrant,
  processLaunchScopeOf,
  processRunAskView,
  processRunLaunchGrant,
  processRunPreviewBody,
  processRunStartBody,
  startProcessRunGrantSummary,
} from './processRunLaunchGrant'
import { isToolAskDecidedOnRow } from './approvalGrant'

describe('isStartProcessRunGrant', () => {
  it('knows the launch tool', () => {
    expect(isStartProcessRunGrant({ toolName: 'startProcessRun' })).toBe(true)
    expect(isStartProcessRunGrant({ toolName: 'startFeatureWork' })).toBe(false)
  })

  it('keeps the composer’s place, as every launch does', () => {
    expect(isToolAskDecidedOnRow('startProcessRun')).toBe(false)
  })
})

describe('startProcessRunGrantSummary', () => {
  it('reads what the agent named', () => {
    expect(
      startProcessRunGrantSummary({
        args: {
          processId: 'check-a-flow',
          inputValues: { rounds: 7 },
          title: 'Trial',
          note: 'Be gentle',
          baseBranch: 'dev',
          runner: 'cli',
          cliTool: 'claude',
          cliModel: 'sonnet',
          cliCredentialId: 'c1',
          turnLimit: { limitTurns: true, maxTurns: 5 },
        },
      }),
    ).toEqual({
      processId: 'check-a-flow',
      inputValues: { rounds: 7 },
      title: 'Trial',
      note: 'Be gentle',
      baseBranch: 'dev',
      runner: 'cli',
      cliTool: 'claude',
      cliModel: 'sonnet',
      cliCredentialId: 'c1',
      turnLimit: { limitTurns: true, maxTurns: 5 },
    })
  })

  it('takes nothing it cannot read', () => {
    expect(
      startProcessRunGrantSummary({
        args: { processId: 7, inputValues: [1], runner: 'other', title: '  ' },
      }),
    ).toEqual({ inputValues: {} })
  })

  it('reads the detail when the ask has no args of its own', () => {
    const summary = startProcessRunGrantSummary({ detail: { args: { processId: 'x' } } })
    expect(summary.processId).toBe('x')
  })
})

describe('processRunLaunchGrant', () => {
  const grantWith = () => {
    const onLaunch = vi.fn(async () => {})
    const onCancel = vi.fn()
    const grant = processRunLaunchGrant({
      processId: 'p1',
      chatRunner: 'cli',
      agent: { runner: 'cli', cliTool: 'claude' },
      onLaunch,
      onCancel,
    })
    return { grant, onLaunch, onCancel }
  }

  it('reads as the agent’s ask does', () => {
    const { grant } = grantWith()
    expect(isStartProcessRunGrant(grant)).toBe(true)
    expect(startProcessRunGrantSummary(grant)).toMatchObject({
      processId: 'p1',
      runner: 'cli',
      cliTool: 'claude',
    })
  })

  it('launches with the card’s picks over the person’s agent', async () => {
    const { grant, onLaunch } = grantWith()
    await grant.decide('once', { cliTool: 'codex', inputValues: { rounds: 7 } })
    expect(onLaunch).toHaveBeenCalledWith({
      runner: 'cli',
      cliTool: 'codex',
      inputValues: { rounds: 7 },
    })
  })

  it('closes on Not now, launching nothing', async () => {
    const { grant, onLaunch, onCancel } = grantWith()
    await grant.decide('deny')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onLaunch).not.toHaveBeenCalled()
  })

  it('launches from no agent of its own', async () => {
    const onLaunch = vi.fn(async () => {})
    const grant = processRunLaunchGrant({
      processId: 'p1',
      chatRunner: 'api',
      onLaunch,
      onCancel: () => {},
    })
    await grant.decide('once')
    expect(onLaunch).toHaveBeenCalledWith({})
  })
})

const PROJECT = { kind: 'project', projectId: 'p' } as const
const GROUP = { kind: 'group', groupId: 'g' } as const

describe('processRunStartBody', () => {
  it('sends what the route takes and nothing it would refuse', () => {
    expect(
      processRunStartBody(PROJECT, 'x', {
        inputValues: { rounds: 7 },
        mode: 'process',
        runner: 'cli',
        note: undefined,
        spendCapUsd: 5,
      }),
    ).toEqual({
      scope: PROJECT,
      processId: 'x',
      inputValues: { rounds: 7 },
      runner: 'cli',
      spendCapUsd: 5,
    })
  })

  it('sends the fake-data choice and base branch confirmed on a project’s card', () => {
    expect(
      processRunStartBody(PROJECT, 'x', { fakeDataInProduct: 'keep-out', baseBranch: 'dev' }),
    ).toEqual({
      scope: PROJECT,
      processId: 'x',
      fakeDataInProduct: 'keep-out',
      baseBranch: 'dev',
    })
  })

  it('starts a group’s run on the model picked, with nothing of a checkout', () => {
    expect(
      processRunStartBody(GROUP, 'survey', {
        runner: 'api',
        llmConfigId: 'cfg',
        effort: 'high',
        baseBranch: 'main',
        fakeDataInProduct: 'ship',
        turnLimit: { limitTurns: true, maxTurns: 30 },
      }),
    ).toEqual({
      scope: GROUP,
      processId: 'survey',
      runner: 'api',
      llmConfigId: 'cfg',
      effort: 'high',
      turnLimit: { limitTurns: true, maxTurns: 30 },
    })
  })

  it('sends a group story for a group’s run only', () => {
    expect(processRunStartBody(GROUP, 'across', { groupStoryId: 'gs1' })).toEqual({
      scope: GROUP,
      processId: 'across',
      groupStoryId: 'gs1',
    })
    expect(processRunStartBody(PROJECT, 'x', { groupStoryId: 'gs1' })).toEqual({
      scope: PROJECT,
      processId: 'x',
    })
  })

  it('sends the Supervisor switch, for a project’s run and a group’s', () => {
    expect(processRunStartBody(PROJECT, 'x', { supervisor: false })).toEqual({
      scope: PROJECT,
      processId: 'x',
      supervisor: false,
    })
    expect(processRunStartBody(GROUP, 'survey', { supervisor: true })).toEqual({
      scope: GROUP,
      processId: 'survey',
      supervisor: true,
    })
  })

  it('names the scope alone, never a project beside a group', () => {
    const body = processRunStartBody(GROUP, 'survey', { projectId: 'p' })
    expect(body).toEqual({ scope: GROUP, processId: 'survey' })
  })
})

describe('processLaunchScopeOf', () => {
  it('starts a chat’s run in its project, as the backend carries the tool out', () => {
    expect(processLaunchScopeOf({ projectId: 'p', groupId: 'g' })).toEqual(PROJECT)
    expect(processLaunchScopeOf({ projectId: 'p' })).toEqual(PROJECT)
  })

  it('starts a group chat’s run in its group, and nowhere for a chat of neither', () => {
    expect(processLaunchScopeOf({ groupId: 'g' })).toEqual(GROUP)
    expect(processLaunchScopeOf({ projectId: '', groupId: 'g' })).toEqual(GROUP)
    expect(processLaunchScopeOf({})).toBeUndefined()
  })
})

describe('processRunPreviewBody', () => {
  it('reads the form where the run would start', () => {
    expect(processRunPreviewBody(GROUP, 'survey', { focus: 'Logs' })).toEqual({
      scope: GROUP,
      processId: 'survey',
      inputValues: { focus: 'Logs' },
    })
    expect(processRunPreviewBody(PROJECT, 'x', {})).toEqual({
      scope: PROJECT,
      processId: 'x',
      inputValues: {},
    })
  })

  it('reads a group’s form with the group story its legs would run, never a project’s', () => {
    expect(processRunPreviewBody(GROUP, 'across', {}, 'gs1')).toEqual({
      scope: GROUP,
      processId: 'across',
      inputValues: {},
      groupStoryId: 'gs1',
    })
    expect(processRunPreviewBody(PROJECT, 'x', {}, 'gs1')).not.toHaveProperty('groupStoryId')
  })
})

describe('processRunAskView', () => {
  it('names the process, and asks the plain way when it cannot', () => {
    expect(processRunAskView('Check a flow')).toMatchObject({
      ask: 'Start a run',
      headline: 'Check a flow',
      verb: 'Start run',
      icon: 'run',
    })
    expect(processRunAskView(undefined).headline).toBe('Start a run')
  })
})
