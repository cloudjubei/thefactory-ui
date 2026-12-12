import { describe, expect, it } from 'vitest'
import type { ProcessRun, ProcessWaitingAsk } from 'thefactory-tools/types'

import {
  isResumeParkChoice,
  processWaitingDetails,
  processWaitingHeading,
  processWaitingTitleLine,
  processWaitingDelegatedView,
  processWaitingView,
} from './processWaitingView'
import { preExistingBreakView } from './processPreExistingBreakView'
import {
  WAITING_DELEGATED_DETAIL,
  WAITING_DELEGATED_HEADING,
  WAITING_DELEGATED_OPEN,
  WAITING_DELEGATING_HEADING,
  WAITING_REQUEST_DECIDED,
  WAITING_REQUESTS_HEADING,
  WAITING_REQUESTS_WORDS,
} from './processWaitingViewConstants'

const permission: ProcessWaitingAsk = {
  kind: 'permission',
  agent: 'verifier',
  title: 'The verifier needs network access to api.mckinsey.covision.com',
  detail: 'The login screen calls this backend.',
  request: {
    actionId: 'act-1',
    actionKind: 'network-unlock',
    toolName: 'requestNetworkUnlock',
    host: 'api.mckinsey.covision.com',
  },
  runRef: { runId: 'ver-1', agentRunId: 'ag', chatContextId: '/projects/p/stories/s/agents/ag' },
}

function parked(
  ask: ProcessWaitingAsk | undefined,
  over: Partial<NonNullable<ProcessRun['park']>> = {},
) {
  return {
    projectId: 'p',
    plan: {
      definitionId: 'feature-default',
      definitionScope: 'global' as const,
      definitionVersion: 1,
      name: 'Feature',
      steps: [{ id: 'verify', name: 'Verify', kind: 'agent' as const, agentType: 'verifier' }],
      loops: [],
      frozenAt: 0,
    },
    ledger: [
      {
        id: 'e1',
        stepId: 'verify',
        iteration: 1,
        status: 'done' as const,
        outcome: 'waiting' as const,
        startedAt: 0,
        runRef: { runId: 'r1', agentRunId: 'a1', runner: 'api' as const },
      },
    ],
    input: { runner: 'api' as const },
    park: {
      reason: 'step-waiting' as const,
      stepId: 'verify',
      message: 'Waiting on you',
      parkedAt: 0,
      ...(ask ? { ask } : {}),
      ...over,
    },
  }
}

describe('processWaitingTitleLine', () => {
  it('keeps a title that says more than the heading', () => {
    expect(
      processWaitingTitleLine(
        'The verifier needs network access to api.example.com',
        'The verifier needs network access',
      ),
    ).toBe('The verifier needs network access to api.example.com')
  })

  it('drops a title that only repeats the heading, whatever its case or end mark', () => {
    expect(processWaitingTitleLine('The fixer is blocked', 'The fixer is blocked')).toBeUndefined()
    expect(
      processWaitingTitleLine('  the fixer is BLOCKED.  ', 'The fixer is blocked'),
    ).toBeUndefined()
  })

  it('drops a blank title', () => {
    expect(processWaitingTitleLine('   ', 'The fixer is blocked')).toBeUndefined()
  })

  it('keeps the title when the heading shown is something else', () => {
    expect(processWaitingTitleLine('The fixer is blocked', 'The agent manager is on it')).toBe(
      'The fixer is blocked',
    )
  })
})

describe('processWaitingHeading', () => {
  it('names what a permission is for, by the kind of request', () => {
    expect(processWaitingHeading(permission)).toBe('The verifier needs network access')
    expect(
      processWaitingHeading({
        ...permission,
        request: { actionId: 'a', actionKind: 'install-package' },
      }),
    ).toBe('The verifier needs to install a package')
    expect(
      processWaitingHeading({
        ...permission,
        request: { actionId: 'a', actionKind: 'external-fetch' },
      }),
    ).toBe('The verifier needs to fetch a page')
    expect(
      processWaitingHeading({
        ...permission,
        request: { actionId: 'a', actionKind: 'workspace-limit-raise' },
      }),
    ).toBe('The verifier needs more workspace space')
    expect(
      processWaitingHeading({
        ...permission,
        request: { actionId: 'a', actionKind: 'project-check-host-consent' },
      }),
    ).toBe('The verifier needs host checks allowed')
  })

  it('asks for approval of any other request, or one with none recorded', () => {
    expect(
      processWaitingHeading({
        ...permission,
        request: { actionId: 'a', actionKind: 'project-notes' },
      }),
    ).toBe('The verifier needs your approval')
    expect(processWaitingHeading({ kind: 'permission', agent: 'judge' })).toBe(
      'The code reviewer needs your approval',
    )
  })

  it('says a question is a question and a blocker a blocker', () => {
    expect(processWaitingHeading({ kind: 'question', agent: 'developer' })).toBe(
      'The developer has a question',
    )
    expect(processWaitingHeading({ kind: 'blocker', agent: 'fixer' })).toBe('The fixer is blocked')
  })
})

describe('processWaitingDetails', () => {
  it('lists nothing for a reported blocker — its words are the whole ask', () => {
    expect(
      processWaitingDetails({
        request: { actionId: 'b', actionKind: 'blocker', toolName: 'reportBlocked' },
      }),
    ).toEqual([])
  })

  it('lists the host and the tool a network unlock asked with', () => {
    expect(processWaitingDetails(permission)).toEqual([
      { label: 'Host', value: 'api.mckinsey.covision.com' },
      { label: 'Tool', value: 'requestNetworkUnlock' },
    ])
  })

  it('lists a package with its ecosystem, and a URL', () => {
    expect(
      processWaitingDetails({
        request: {
          actionId: 'a',
          actionKind: 'install-package',
          packageName: 'left-pad',
          ecosystem: 'npm',
        },
      }),
    ).toEqual([{ label: 'Package', value: 'left-pad (npm)' }])
    expect(
      processWaitingDetails({
        request: { actionId: 'a', actionKind: 'install-package', packageName: 'x' },
      }),
    ).toEqual([{ label: 'Package', value: 'x' }])
    expect(
      processWaitingDetails({
        request: { actionId: 'a', actionKind: 'external-fetch', url: 'https://d' },
      }),
    ).toEqual([{ label: 'URL', value: 'https://d' }])
  })

  it('lists nothing for an ask with no request behind it', () => {
    expect(processWaitingDetails({})).toEqual([])
  })
})

describe('processWaitingView', () => {
  it('lays out a permission: heading, its words, what it asked for, its transcript, allow first', () => {
    const view = processWaitingView(parked(permission))!
    expect(view).toMatchObject({
      kind: 'permission',
      heading: 'The verifier needs network access',
      title: permission.title,
      words: 'The login screen calls this backend.',
      transcript: permission.runRef,
      transcriptLabel: 'Open the verifier’s transcript →',
    })
    expect(view.choices.map((c) => [c.choice, c.label])).toEqual([
      ['allow', 'Allow api.mckinsey.covision.com and continue'],
      ['allow-site', 'Always allow api.mckinsey.covision.com and continue'],
      ['decline', 'Decline'],
      ['resolved', 'Issue resolved — Continue'],
      ['more-info', 'Provide more info'],
      ['delegate', 'Delegate to another agent'],
      ['abandon', 'Stop here'],
    ])
    expect(view.choices.every((c) => c.detail.length > 0)).toBe(true)
    expect(view.delegated).toBeUndefined()
  })

  it('lays out an agent waiting mid-step — its run still open — exactly like any other', () => {
    expect(processWaitingView(parked(permission, { stepInFlight: true }))).toEqual(
      processWaitingView(parked(permission)),
    )
  })

  it('lists host-check consent commands and offers Allow for this project', () => {
    const ask: ProcessWaitingAsk = {
      kind: 'permission',
      agent: 'developer',
      title: 'The developer needs your approval to use project-check-host-consent',
      detail: 'It called project-check-host-consent and is waiting for your decision.',
      request: {
        actionId: 'act-host',
        actionKind: 'project-check-host-consent',
        args: {
          title: 'Allow host checks for this project',
          hostReason: 'No sandbox image has the Android SDK.',
          commands: ['npm run build', 'npm run test'],
          checkIds: ['build', 'unit'],
        },
      },
    }
    const view = processWaitingView(parked(ask))!
    expect(view.heading).toBe('The developer needs host checks allowed')
    expect(view.title).toBe('Allow host checks for this project')
    expect(view.words).toContain('No sandbox image has the Android SDK.')
    expect(view.words).toContain('These checks cannot run in the sandbox')
    expect(view.commands).toEqual(['npm run build', 'npm run test'])
    expect(view.details).toEqual([])
    expect(view.choices.find((c) => c.choice === 'allow')?.label).toBe('Allow for this project')
  })

  it('leads a question with the answer', () => {
    const view = processWaitingView(
      parked({ kind: 'question', agent: 'developer', title: 't', detail: 'Which flavor?' }),
    )!
    expect(view.heading).toBe('The developer has a question')
    expect(view.choices[0]).toMatchObject({ choice: 'more-info', label: 'Answer', primary: true })
    expect(view.transcript).toBeUndefined()
  })

  it('offers changing what proves the work at a fixer blocked on screens the run cannot produce', () => {
    const blocker: ProcessWaitingAsk = {
      kind: 'blocker',
      agent: 'fixer',
      title: 'The fixer is blocked',
      detail: 'No affected runnable screen.',
    }
    const run = parked(blocker, { stepId: 'implement' })
    const view = processWaitingView({
      ...run,
      plan: {
        ...run.plan,
        steps: [
          { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'fixer' },
          ...run.plan.steps,
        ],
      },
      input: { changeRequest: { from: 'code-review', proofKinds: ['ui-before-after'] } },
      ledger: [
        {
          id: 'v1',
          stepId: 'verify',
          iteration: 1,
          status: 'done',
          outcome: 'failed',
          startedAt: 0,
          proof: {
            pairs: [],
            newScreenIds: [],
            recordingIds: [],
            outcome: 'failed',
            reason: 'Could not produce the screenshots.',
            judged: false,
          },
        },
        {
          id: 'i2',
          stepId: 'implement',
          iteration: 2,
          status: 'done',
          outcome: 'waiting',
          startedAt: 1,
        },
      ],
      proofUnavailable: [{ kind: 'ui-before-after', reason: 'No runnable browser app.' }],
    })!
    const change = view.choices.find((c) => c.choice === 'change-proof')
    expect(change).toMatchObject({
      label: 'Change what proves it',
      proofChange: { stepId: 'verify', current: ['ui-before-after'] },
    })
    expect(change?.detail).toContain('“Verify” runs again')
    expect(view.choices.at(-1)?.choice).toBe('abandon')
  })

  it('leads a blocker with "Issue resolved — Continue"', () => {
    const view = processWaitingView(
      parked({ kind: 'blocker', agent: 'developer', title: 't', detail: 'Locked.' }),
    )!
    expect(view.heading).toBe('The developer is blocked')
    expect(view.choices[0]).toMatchObject({ choice: 'resolved', primary: true })
  })

  it('leads an agent that could not go on with Try again, saying how its agent starts', () => {
    const view = processWaitingView(
      parked({
        kind: 'blocker',
        agent: 'judge',
        title: 'openai stopped with an error',
        detail: 'The code reviewer could not go on.',
        agentFailed: true,
      }),
    )!
    expect(view.choices.map((c) => c.choice)).toEqual([
      'retry',
      'resolved',
      'more-info',
      'delegate',
      'abandon',
    ])
    expect(view.choices[0]).toMatchObject({
      label: 'Try again',
      primary: true,
      retry: { canContinue: true, defaultMode: 'fresh' },
    })
  })

  it('offers the chat an ask was handed to', () => {
    const view = processWaitingView(
      parked({
        ...permission,
        delegatedTo: { chatContextId: '/projects/p/topics/t1', topicId: 't1', at: 1 },
      }),
    )!
    expect(view.delegated).toEqual({
      chatContext: { type: 'PROJECT_TOPIC', projectId: 'p', topicId: 't1' },
      heading: WAITING_DELEGATED_HEADING,
      detail: WAITING_DELEGATED_DETAIL,
      openLabel: WAITING_DELEGATED_OPEN,
    })
  })

  it('is nothing for a story’s mirror — it is answered on the nested run', () => {
    expect(processWaitingView(parked(permission, { childRunId: 'child' }))).toBeUndefined()
  })

  it('is nothing for any other park, or a waiting park that lost its ask', () => {
    expect(processWaitingView(parked(permission, { reason: 'step-failed' }))).toBeUndefined()
    expect(processWaitingView(parked(undefined))).toBeUndefined()
    const { park: _park, ...unparked } = parked(permission)
    expect(processWaitingView(unparked)).toBeUndefined()
  })
})

describe('processWaitingView — several requests left waiting', () => {
  const item = (actionId: string, host: string) => ({
    title: `The developer needs network access to ${host}`,
    detail: `Needs ${host}.`,
    request: {
      actionId,
      actionKind: 'network-unlock',
      toolName: 'requestNetworkUnlock',
      host,
    },
  })
  const several: ProcessWaitingAsk = {
    kind: 'permission',
    agent: 'developer',
    title: 'The developer needs 3 approvals',
    detail: '- a\n- b\n- c',
    items: [
      { ...item('a', 'a.com'), answer: { choice: 'allow-site', at: 1 } },
      { ...item('b', 'b.com'), answer: { choice: 'decline', at: 2 } },
      item('c', 'c.com'),
    ],
  }

  it('heads the card with how many it asks, and says how they are decided', () => {
    const view = processWaitingView(parked(several))!
    expect(view.heading).toBe(`The developer ${WAITING_REQUESTS_HEADING}`)
    expect(view.words).toBe(WAITING_REQUESTS_WORDS(1, 3))
    expect(view.details).toEqual([])
  })

  it('lays out each request with its own answers, or what it was decided as', () => {
    const view = processWaitingView(parked(several))!
    expect(view.requests).toEqual([
      {
        actionId: 'a',
        title: 'The developer needs network access to a.com',
        words: 'Needs a.com.',
        details: [
          { label: 'Host', value: 'a.com' },
          { label: 'Tool', value: 'requestNetworkUnlock' },
        ],
        choices: [],
        decided: WAITING_REQUEST_DECIDED['allow-site'],
      },
      expect.objectContaining({
        actionId: 'b',
        choices: [],
        decided: WAITING_REQUEST_DECIDED.decline,
      }),
      expect.objectContaining({
        actionId: 'c',
        choices: [
          { choice: 'allow', label: 'Allow' },
          { choice: 'allow-site', label: 'Always allow c.com' },
          { choice: 'decline', label: 'Decline' },
        ],
      }),
    ])
    expect(view.requests?.[2]?.decided).toBeUndefined()
  })

  it('says a request answered with the whole card was withdrawn', () => {
    const withdrawn: ProcessWaitingAsk = {
      ...several,
      items: [{ ...item('a', 'a.com'), answer: { choice: 'resolved', at: 1 } }],
    }
    expect(processWaitingView(parked(withdrawn))?.requests?.[0]?.decided).toBe(
      WAITING_REQUEST_DECIDED.withdrawn,
    )
  })

  it('answers the rest at once on the card, never trusting one site for all', () => {
    const choices = processWaitingView(parked(several))!.choices.map((c) => c.choice)
    expect(choices[0]).toBe('allow')
    expect(choices).not.toContain('allow-site')
  })

  it('has no rows for an ask of one request', () => {
    expect(processWaitingView(parked(permission))?.requests).toBeUndefined()
  })
})

describe('isResumeParkChoice', () => {
  it('is every choice that answers through resume, and not handing the ask on', () => {
    expect(isResumeParkChoice({ choice: 'allow', label: 'a', detail: 'd' })).toBe(true)
    expect(isResumeParkChoice({ choice: 'approve', label: 'a', detail: 'd' })).toBe(true)
    expect(isResumeParkChoice({ choice: 'delegate', label: 'a', detail: 'd' })).toBe(false)
  })
})

describe('processWaitingDelegatedView', () => {
  it('says the ask is on its way to another agent before its chat exists', () => {
    expect(processWaitingDelegatedView(undefined)).toEqual({
      heading: WAITING_DELEGATING_HEADING,
      detail: WAITING_DELEGATED_DETAIL,
      openLabel: WAITING_DELEGATED_OPEN,
    })
  })

  it('offers the chat once the ask is handed on', () => {
    const chat = { type: 'PROJECT_TOPIC', projectId: 'p', topicId: 't1' } as const
    expect(processWaitingDelegatedView(chat)).toMatchObject({
      chatContext: chat,
      heading: WAITING_DELEGATED_HEADING,
    })
  })
})

describe('processWaitingView on a break already at the base', () => {
  const brk = {
    source: 'developer' as const,
    checks: ['Unit tests'],
    files: ['Tests/RoomTests.swift'],
    baseRef: 'main',
    baseSha: '9f3c2a17be04d6',
    headline: 'Tests/RoomTests.swift:12:5: error',
  }
  const blocker: ProcessWaitingAsk = {
    kind: 'blocker',
    agent: 'developer',
    title: 'Already broken before this change: Tests/RoomTests.swift',
    detail: 'Unit tests already fails the same way on main@9f3c2a1.',
    preExistingBreak: brk,
  }

  it('lays the break out for the card, and offers repair, leave out and stop', () => {
    const view = processWaitingView(parked(blocker))!
    expect(view.preExistingBreak).toEqual(preExistingBreakView(brk))
    expect(view.choices.map((c) => c.choice)).toEqual(['more-info', 'resolved', 'abandon'])
    expect(view.choices[0]?.primary).toBe(true)
    expect(view.choices.every((c) => c.preExistingBreak === brk)).toBe(true)
  })

  it('has no break at any other ask', () => {
    expect(processWaitingView(parked(permission))?.preExistingBreak).toBeUndefined()
  })
})
