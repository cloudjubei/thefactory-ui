import { describe, expect, it } from 'vitest'
import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import type { ProcessGroupLeg, ProcessPlan, ProcessRun } from 'thefactory-tools/types'

import {
  groupSignOffAnswers,
  groupSignOffPhase,
  groupSignOffRepoRowsPlace,
  groupSignOffScreen,
  signOffAttachmentFileName,
  signOffOutputChips,
  signOffOutputProblem,
  signOffOutputSegments,
  signOffOutputUnfilled,
  signOffOutputsLeftOutUndone,
  signOffOutputsWithFileLeftOut,
  signOffSectionKey,
  settleSignOffDrafts,
} from './groupSignOff'
import {
  draftsWithRecordingLink,
  fillManagedRecordingBlock,
  groupRecordingLoomText,
  recordingSaveRewritesDrafts,
} from './groupRecording'
import {
  GROUP_HANDOFF_MERGE_TEXT,
  GROUP_SIGN_OFF_CHOICE_TEXT,
  GROUP_SIGN_OFF_COMPLETE_TEXT,
  GROUP_SIGN_OFF_TEXT,
  SIGN_OFF_OUTPUT_MAX_CHARS,
  SIGN_OFF_OUTPUT_TEXT,
} from './groupSignOffConstants'
import { isHeldForGroupSignOff } from './groupSignOffHold'
import { SIGN_OFF_APPROVE_HELD } from './signOffBaseStandingConstants'
import type {
  GroupSignOffData,
  GroupSignOffRepo,
  GroupSignOffState,
  SignOffOutputDocument,
  SignOffOutputDraft,
} from './groupSignOffTypes'

const repo = (projectId: string, over: Partial<GroupSignOffRepo> = {}): GroupSignOffRepo => ({
  legId: projectId,
  projectId,
  title: `${projectId} story`,
  status: 'at-sign-off',
  runId: `run-${projectId}`,
  branch: `work/${projectId}`,
  baseRef: 'main',
  evidence: [],
  pullRequest: { state: 'to-open', title: 'Add it', files: ['a.ts', 'b.ts'], generated: [] },
  leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
  ...over,
})

const data = (over: Partial<GroupSignOffData> = {}): GroupSignOffData => ({
  groupRunId: 'g1',
  title: 'ENG-1 Renewal date',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  tickets: [],
  repos: [repo('be'), repo('web')],
  outputs: [],
  goingLive: { steps: [], words: '' },
  recordingRequired: true,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
  canRevive: false,
  ...over,
})

const nameOf = (id: string) => (id === 'be' ? 'Backend' : id)

const state = (over: Partial<GroupSignOffState> = {}): GroupSignOffState => ({
  data: undefined,
  readError: null,
  acting: undefined,
  actionError: null,
  documents: {},
  documentErrors: {},
  drafts: {},
  saving: [],
  fetches: {},
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
  recordingBusy: undefined,
  recordingError: null,
  ...over,
})

const doc = (evidenceId: string, text: string, projectId = 'be'): SignOffOutputDocument => ({
  evidenceId,
  projectId,
  label: 'PR Text',
  text,
  editable: true,
})

describe('isHeldForGroupSignOff', () => {
  const plan = {
    steps: [{ id: 'sign', name: 'Sign off', kind: 'gate', signOff: true }],
  } as unknown as ProcessPlan
  const held = (input: Record<string, unknown> | undefined, stepId = 'sign'): ProcessRun =>
    ({ status: 'parked', park: { reason: 'gate', stepId }, plan, input }) as unknown as ProcessRun

  it('holds an on-branch leg at its sign-off gate, and nothing else', () => {
    expect(isHeldForGroupSignOff(held({ groupBuildMode: 'on-branch' }))).toBe(true)
    expect(isHeldForGroupSignOff(held({ groupBuildMode: 'merge-first' }))).toBe(false)
    expect(isHeldForGroupSignOff(held(undefined))).toBe(false)
    expect(isHeldForGroupSignOff(held({ groupBuildMode: 'on-branch' }, 'other'))).toBe(false)
    expect(
      isHeldForGroupSignOff({
        ...held({ groupBuildMode: 'on-branch' }),
        status: 'running',
      }),
    ).toBe(false)
  })
})

describe('isHeldForGroupSignOff with its group at hand', () => {
  const plan = {
    steps: [{ id: 'sign', name: 'Sign off', kind: 'gate', signOff: true }],
  } as unknown as ProcessPlan
  const heldLeg = (groupLegId: string): ProcessRun =>
    ({
      status: 'parked',
      park: { reason: 'gate', stepId: 'sign' },
      plan,
      input: { groupBuildMode: 'on-branch' },
      groupLegId,
    }) as unknown as ProcessRun
  const leg = (id: string, over: Partial<ProcessGroupLeg> = {}): ProcessGroupLeg => ({
    id,
    projectId: id,
    storyId: `${id}-story`,
    title: id,
    dependsOn: [],
    status: 'at-sign-off',
    ...over,
  })

  it('frees covision-ios, run 5bfc1a3f, to sign off on its own while covision-android works', () => {
    const group = { legs: [leg('covision-ios'), leg('covision-android', { status: 'running' })] }
    expect(isHeldForGroupSignOff(heldLeg('covision-ios'), group)).toBe(false)
  })

  it('keeps a leg others build on, a stacked leg and one on unmerged work held', () => {
    const group = {
      legs: [
        leg('be'),
        leg('web', { dependsOn: ['be'] }),
        leg('base'),
        leg('tip', { stackAfter: 'base' }),
      ],
    }
    for (const id of ['be', 'web', 'base', 'tip']) {
      expect(isHeldForGroupSignOff(heldLeg(id), group)).toBe(true)
    }
  })

  it('frees a leg whose needs are merged', () => {
    const group = { legs: [leg('be', { status: 'integrated' }), leg('web', { dependsOn: ['be'] })] }
    expect(isHeldForGroupSignOff(heldLeg('web'), group)).toBe(false)
  })

  it('reads a leg as held while its group is not at hand', () => {
    expect(isHeldForGroupSignOff(heldLeg('covision-ios'))).toBe(true)
  })
})

describe('groupSignOffPhase', () => {
  it('is deciding while the group waits for its decision', () => {
    expect(groupSignOffPhase(data())).toBe('deciding')
  })

  it('is building until every repo is finished', () => {
    expect(
      groupSignOffPhase(
        data({
          canDecide: false,
          status: 'running',
          repos: [repo('be'), repo('web', { pullRequest: { state: 'waiting' } })],
        }),
      ),
    ).toBe('building')
  })

  it.each(['opening', 'opened', 'failed', 'by-hand', 'merged'] as const)(
    'is submitted once a repo is %s',
    (prState) => {
      expect(
        groupSignOffPhase(
          data({
            canDecide: false,
            canEditOutputs: false,
            repos: [repo('be', { pullRequest: { state: prState } })],
          }),
        ),
      ).toBe('submitted')
    },
  )

  it('is submitted when an approval left every repo out', () => {
    expect(
      groupSignOffPhase(
        data({
          canDecide: false,
          canEditOutputs: false,
          status: 'succeeded',
          repos: [repo('be', { pullRequest: { state: 'left-out', leftOut: 'No changes.' } })],
        }),
      ),
    ).toBe('submitted')
  })

  it('has ended for rejected work and a stopped group, not for a submitted one that failed', () => {
    const decided = { canDecide: false, canEditOutputs: false }
    expect(
      groupSignOffPhase(
        data({
          ...decided,
          repos: [repo('be', { status: 'rejected', pullRequest: { state: 'waiting' } })],
        }),
      ),
    ).toBe('ended')
    expect(
      groupSignOffPhase(
        data({
          ...decided,
          status: 'cancelled',
          repos: [repo('be', { pullRequest: { state: 'waiting' } })],
        }),
      ),
    ).toBe('ended')
    expect(
      groupSignOffPhase(
        data({
          ...decided,
          status: 'failed',
          repos: [repo('be', { pullRequest: { state: 'failed', error: 'no' } })],
        }),
      ),
    ).toBe('submitted')
  })
})

describe('groupSignOffScreen', () => {
  const rowOf = (over: GroupSignOffRepo['pullRequest']) =>
    groupSignOffScreen(data({ repos: [repo('be', { pullRequest: over })] }), state(), nameOf)
      .repos[0]!

  it('names a repo, its branch and its pull request', () => {
    const row = rowOf({ state: 'to-open', title: 'Add it', files: ['a'], generated: ['g', 'h'] })
    expect(row).toMatchObject({
      name: 'Backend',
      storyTitle: 'be story',
      branchLine: 'work/be → main',
      prTitle: 'Add it',
      filesLine: '1 file, 2 generated left out',
      badge: { label: 'Gets a pull request', tone: 'review' },
    })
  })

  it('says what a repo’s run waits for before its proof, and that it carries on by itself', () => {
    const screen = groupSignOffScreen(
      data({
        repos: [
          repo('be', {
            status: 'waiting',
            baseRef: 'dev',
            wait: { waitsFor: ['ZNR-780'], waitingOn: ['ZNR-780'] },
          }),
          repo('web'),
        ],
      }),
      state(),
      nameOf,
    )
    expect(screen.repos[0]?.waitLine).toBe(
      'Waits for ZNR-780 to reach dev before its proof · carries on by itself',
    )
    expect(screen.repos[1]?.waitLine).toBeUndefined()
  })

  describe('changes waiting on a repo', () => {
    const waiting = (changes: number) => ({ needsYou: 0, followUps: 0, changes })

    it('names the repos whose changes wait, and never says every repo is finished then', () => {
      const one = groupSignOffScreen(
        data({ repos: [repo('be'), repo('web', { leftForYou: waiting(1) })] }),
        state(),
        nameOf,
      )
      expect(one.line).toBe(GROUP_SIGN_OFF_TEXT.changesLine('web', false))
      expect(one.line).not.toBe(GROUP_SIGN_OFF_TEXT.decidingLine)
      const both = groupSignOffScreen(
        data({
          repos: [repo('be', { leftForYou: waiting(2) }), repo('web', { leftForYou: waiting(1) })],
        }),
        state(),
        nameOf,
      )
      expect(both.line).toBe(GROUP_SIGN_OFF_TEXT.changesLine('Backend and web', true))
    })

    it('marks the rows whose changes the sign-off offers to start', () => {
      const screen = groupSignOffScreen(
        data({ repos: [repo('be'), repo('web', { leftForYou: waiting(1) })] }),
        state(),
        nameOf,
      )
      expect(screen.repos.map((r) => r.changesWaiting)).toEqual([undefined, true])
    })

    it('says every repo is finished once none holds a change', () => {
      expect(groupSignOffScreen(data(), state(), nameOf).line).toBe(
        GROUP_SIGN_OFF_TEXT.decidingLine,
      )
    })

    it('leaves the line alone once the sign-off is past deciding', () => {
      const screen = groupSignOffScreen(
        data({ canDecide: false, repos: [repo('be', { leftForYou: waiting(1) })] }),
        state(),
        nameOf,
      )
      expect(screen.line).not.toBe(GROUP_SIGN_OFF_TEXT.changesLine('Backend', false))
      expect(screen.repos[0]?.changesWaiting).toBeUndefined()
    })
  })

  describe('what is left for the person', () => {
    it('says nothing is left only when every repo is clean', () => {
      expect(groupSignOffScreen(data(), state(), nameOf).leftForYou).toEqual({
        clean: true,
        line: GROUP_SIGN_OFF_TEXT.nothingLeft,
      })
    })

    it('names each repo that still leaves something, and what, while one repo is clean', () => {
      const screen = groupSignOffScreen(
        data({
          repos: [
            repo('be', { leftForYou: { needsYou: 2, followUps: 1, changes: 0 } }),
            repo('web'),
            repo('ios', { leftForYou: { needsYou: 0, followUps: 1, changes: 0 } }),
          ],
          leftForYou: { needsYou: 2, followUps: 2, changes: 0, clean: false },
        }),
        state(),
        nameOf,
      )
      expect(screen.leftForYou).toEqual({
        clean: false,
        line: GROUP_SIGN_OFF_TEXT.leftLine([
          'Backend: 2 Needs-you items, 1 code-review follow-up',
          'ios: 1 code-review follow-up',
        ]),
      })
    })

    it('never reads as clean while one repo leaves something, whatever the group total says', () => {
      const screen = groupSignOffScreen(
        data({
          repos: [
            repo('be', { leftForYou: { needsYou: 1, followUps: 0, changes: 0 } }),
            repo('web'),
          ],
        }),
        state(),
        nameOf,
      )
      expect(screen.leftForYou).toEqual({
        clean: false,
        line: GROUP_SIGN_OFF_TEXT.leftLine(['Backend: 1 Needs-you item']),
      })
    })

    it('names the changes a repo holds that have not started', () => {
      const screen = groupSignOffScreen(
        data({
          repos: [
            repo('be', { leftForYou: { needsYou: 1, followUps: 0, changes: 2 } }),
            repo('web', { leftForYou: { needsYou: 0, followUps: 0, changes: 1 } }),
          ],
          leftForYou: { needsYou: 1, followUps: 0, changes: 3, clean: false },
        }),
        state(),
        nameOf,
      )
      expect(screen.leftForYou.line).toBe(
        GROUP_SIGN_OFF_TEXT.leftLine([
          'Backend: 1 Needs-you item, 2 changes waiting to start',
          'web: 1 change waiting to start',
        ]),
      )
    })

    it('never reads as clean while the group says a leg is not, even with no repo to name', () => {
      const screen = groupSignOffScreen(
        data({ leftForYou: { needsYou: 1, followUps: 0, changes: 0, clean: false } }),
        state(),
        nameOf,
      )
      expect(screen.leftForYou.clean).toBe(false)
      expect(screen.leftForYou.line).not.toBe(GROUP_SIGN_OFF_TEXT.nothingLeft)
    })
  })

  describe('what approving would post', () => {
    const post = {
      connectionBound: true,
      tickets: [{ provider: 'jira', externalId: 'ENG-7', posts: true }],
      comment: 'Signed off.',
      transition: 'Done',
    }

    it('says it on the repo while the decision is open', () => {
      const screen = groupSignOffScreen(
        data({ repos: [repo('be', { ticketPost: post })] }),
        state(),
        nameOf,
      )
      expect(screen.phase).toBe('deciding')
      expect(screen.repos[0]!.ticketPost).toEqual({
        line: 'Posts a comment on ENG-7, then moves to Done.',
        notes: [],
        comment: 'Signed off.',
      })
    })

    it('says the reason when nothing would post', () => {
      const off = {
        connectionBound: true,
        tickets: [
          {
            provider: 'jira',
            externalId: 'ENG-7',
            posts: false,
            why: 'Connector write-back is off, so nothing is posted',
          },
        ],
      }
      const screen = groupSignOffScreen(
        data({ repos: [repo('be', { ticketPost: off })] }),
        state(),
        nameOf,
      )
      expect(screen.repos[0]!.ticketPost).toEqual({
        line: 'ENG-7: Connector write-back is off, so nothing is posted.',
        notes: [],
      })
    })

    it('says what the group story’s own tickets get while the decision is open', () => {
      const screen = groupSignOffScreen(data({ ticketPost: post }), state(), nameOf)
      expect(screen.ticketPost).toEqual({
        line: 'Posts a comment on ENG-7, then moves to Done.',
        notes: [],
        comment: 'Signed off.',
      })
    })

    it('leaves the group’s out with no tickets to post to, and once it is decided', () => {
      const none = groupSignOffScreen(
        data({ ticketPost: { connectionBound: true, tickets: [] } }),
        state(),
        nameOf,
      )
      expect(none).not.toHaveProperty('ticketPost')
      const decided = groupSignOffScreen(
        data({ canDecide: false, ticketPost: post }),
        state(),
        nameOf,
      )
      expect(decided).not.toHaveProperty('ticketPost')
    })

    it('leaves it out for a repo with no tickets', () => {
      const screen = groupSignOffScreen(
        data({ repos: [repo('be', { ticketPost: { connectionBound: true, tickets: [] } })] }),
        state(),
        nameOf,
      )
      expect(screen.repos[0]!).not.toHaveProperty('ticketPost')
    })

    it('stops saying it once the decision is made', () => {
      const screen = groupSignOffScreen(
        data({
          canDecide: false,
          repos: [
            repo('be', { ticketPost: post, pullRequest: { state: 'opened', url: 'https://x/1' } }),
          ],
        }),
        state(),
        nameOf,
      )
      expect(screen.phase).not.toBe('deciding')
      expect(screen.repos[0]!).not.toHaveProperty('ticketPost')
    })
  })

  it('leaves the branch line out for a repo with no branch', () => {
    const screen = groupSignOffScreen(
      data({ repos: [repo('be', { branch: undefined, baseRef: undefined })] }),
      state(),
      nameOf,
    )
    expect(screen.repos[0]!.branchLine).toBeUndefined()
  })

  it('says why a repo is left out, with no count of files it does not open', () => {
    const row = rowOf({
      state: 'left-out',
      leftOut: 'Only generated files changed.',
      files: [],
      generated: ['g'],
    })
    expect(row).toMatchObject({
      badge: { label: 'No pull request' },
      line: 'Only generated files changed.',
    })
    expect(row.filesLine).toBeUndefined()
  })

  it('offers a by-hand repo’s compare link as the way to open it', () => {
    const row = rowOf({ state: 'by-hand', compareUrl: 'https://git.example.com/compare/a...b' })
    expect(row.link).toEqual({
      label: 'Open it on the host',
      url: 'https://git.example.com/compare/a...b',
    })
    expect(row.line).toContain('Open it from here')
  })

  it('links an opened pull request and shows a spinner only while opening', () => {
    expect(rowOf({ state: 'opened', url: 'https://github.com/o/r/pull/1' }).link?.url).toBe(
      'https://github.com/o/r/pull/1',
    )
    expect(rowOf({ state: 'opening' }).busy).toBe(true)
    expect(rowOf({ state: 'opened' }).busy).toBe(false)
  })

  it('never makes a link of anything but http or https', () => {
    expect(rowOf({ state: 'opened', url: 'javascript:alert(1)' }).link).toBeUndefined()
    expect(rowOf({ state: 'by-hand', compareUrl: 'not a url' }).link).toBeUndefined()
  })

  it('says why a repo failed or could not be read', () => {
    expect(rowOf({ state: 'failed', error: 'Token expired.' }).error).toBe('Token expired.')
    expect(rowOf({ state: 'unread', error: 'No checkout.' })).toMatchObject({
      error: 'No checkout.',
      line: expect.stringContaining('could not be read'),
    })
  })

  it('counts the pull requests the decision opens', () => {
    const screen = groupSignOffScreen(
      data({
        repos: [
          repo('be'),
          repo('web'),
          repo('docs', { pullRequest: { state: 'left-out', leftOut: 'No changes.' } }),
        ],
      }),
      state(),
      nameOf,
    )
    expect(screen.plan).toBe('Approving opens 2 pull requests.')
    expect(screen.choices.map((c) => c.choice)).toEqual(['approve', 'request-changes', 'reject'])
    expect(screen.choices[0]!.detail).toContain('Opens 2 pull requests')
  })

  it('distinguishes already-open PRs from PRs still to open', () => {
    const opened = repo('be', {
      pullRequest: { state: 'opened', url: 'https://github.com/acme/be/pull/1' },
    })
    const mixed = groupSignOffScreen(data({ repos: [opened, repo('web')] }), state(), nameOf)
    expect(mixed.plan).toBe('Approving opens 1 pull request. 1 pull request is already open.')
    expect(mixed.choices[0]).toMatchObject({
      label: 'Approve',
      detail: expect.stringContaining('1 pull request is already open.'),
    })
    const legacy = groupSignOffScreen(data({ repos: [opened] }), state(), nameOf)
    expect(legacy.plan).toBe('Approving opens no pull requests. 1 pull request is already open.')
  })

  it.each([
    { delivery: 'ready', action: 'send', problems: [] },
    { delivery: 'manual-only', action: 'confirm-manual', problems: [] },
    {
      delivery: 'blocked',
      action: undefined,
      problems: ['Web PR link missing.', 'Still to fill: {{loom}}.'],
    },
    { delivery: 'uncertain', action: undefined, problems: ['Check Slack.'] },
  ] as const)(
    'uses the server handoff in the $delivery state without providing Approve or Complete',
    ({ delivery, action, problems }) => {
      const text = '  Ready for review\n\nhttps://github.com/acme/be/pull/1\n'
      const screen = groupSignOffScreen(
        data({
          repos: [repo('be', { pullRequest: { state: 'opened' } })],
          complete: { pullRequests: 1 },
          reviewHandoff: {
            offered: true,
            delivery,
            text,
            problems: [...problems],
            channel: {
              kind: 'thread',
              name: 'eng-reviews',
              permalink: 'https://acme.slack.com/archives/C/p1',
            },
          },
        }),
        state(),
        nameOf,
      )
      expect(screen.choices.map((choice) => choice.choice)).toEqual(
        delivery === 'uncertain' ? [] : ['request-changes', 'reject'],
      )
      expect(screen.completes).toBeUndefined()
      expect(screen.reviewHandoff).toMatchObject({
        delivery,
        text,
        problems,
        destination: { label: '#eng-reviews · ticket thread' },
      })
      expect(screen.reviewHandoff?.action).toBe(action)
    },
  )

  it.each([
    { delivery: 'ready', ownPost: true },
    { delivery: 'failed', ownPost: true },
    { delivery: 'manual-only', ownPost: true },
    { delivery: 'blocked', ownPost: false },
    { delivery: 'uncertain', ownPost: false },
  ] as const)(
    'offers “I posted it myself” while delivery is $delivery: $ownPost',
    ({ delivery, ownPost }) => {
      const screen = groupSignOffScreen(
        data({
          reviewHandoff: {
            offered: true,
            delivery,
            text: 'Review this',
            problems: delivery === 'blocked' || delivery === 'uncertain' ? ['Check Slack.'] : [],
          },
        }),
        state(),
        nameOf,
      )
      expect(Boolean(screen.reviewHandoff?.ownPost)).toBe(ownPost)
    },
  )

  it('takes a file being left out of the sign-off off the preview’s files at once', () => {
    const file = (evidenceId: string) => ({
      name: `${evidenceId}.png`,
      projectId: 'be',
      evidenceId,
      downloadPath: `/projects/be/evidence/${evidenceId}/content`,
    })
    const handoff = data({
      reviewHandoff: {
        offered: true,
        delivery: 'ready',
        problems: [],
        text: 'Review this',
        attachments: [file('e1'), file('e2')],
      },
    })
    const files = (held: GroupSignOffState) =>
      groupSignOffScreen(handoff, held, nameOf).reviewHandoff?.attachments?.files.map(
        (f) => f.evidenceId,
      )
    expect(files(state())).toEqual(['e1', 'e2'])
    expect(files(state({ removingAttachments: ['e1'] }))).toEqual(['e2'])
    expect(
      groupSignOffScreen(handoff, state({ removingAttachments: ['e1', 'e2'] }), nameOf)
        .reviewHandoff?.attachments,
    ).toBeUndefined()
  })

  it('says before sending what sending does to the ticket, and nothing once it was posted', () => {
    const warning =
      'Posting won’t move ABC-1 to in review: the group names no in-review status. Set one on its Tickets tab.'
    const shown = (delivery: 'ready' | 'blocked' | 'posted', inReviewPlan?: object) =>
      groupSignOffScreen(
        data({
          reviewHandoff: {
            offered: true,
            delivery,
            problems: delivery === 'blocked' ? ['Check Slack.'] : [],
            text: 'Review this',
            ...(inReviewPlan ? { inReviewPlan } : {}),
          } as never,
        }),
        state(),
        nameOf,
      ).reviewHandoff
    expect(shown('ready', { ticketKeys: ['ABC-1'], warning })?.inReviewPlan).toMatchObject({
      line: warning,
      failed: true,
    })
    expect(shown('blocked', { ticketKeys: ['ABC-1'], status: 'In Review' })?.inReviewPlan).toEqual({
      line: TICKET_UPDATE_COPY.postingMoves('ABC-1', 'In Review'),
      failed: false,
      canRetry: false,
      retrying: false,
      button: '',
    })
    expect(shown('ready')).not.toHaveProperty('inReviewPlan')
    expect(shown('posted', { ticketKeys: ['ABC-1'], warning })).not.toHaveProperty('inReviewPlan')
  })

  it('withholds “I posted it myself” while a handoff request is pending', () => {
    const screen = groupSignOffScreen(
      data({
        reviewHandoff: { offered: true, delivery: 'ready', problems: [], text: 'Review this' },
      }),
      state({ acting: 'confirm-manual' }),
      nameOf,
    )
    expect(screen.reviewHandoff).toMatchObject({ pending: 'confirm-manual' })
    expect(screen.reviewHandoff?.ownPost).toBeUndefined()
  })

  it.each([
    { delivery: 'posted', byHand: true, recorded: 'linked' },
    { delivery: 'manual-confirmed', byHand: false, recorded: 'unlinked' },
    { delivery: 'posted', byHand: false, recorded: undefined },
  ] as const)(
    'says a $delivery update posted by hand ($byHand) is the person’s: $recorded',
    ({ delivery, byHand, recorded }) => {
      const posted = {
        channel: 'C1',
        ts: '1.2',
        permalink: 'https://acme.slack.com/archives/C1/p12',
        postedAt: '2026-12-11T10:00:00.000Z',
        ...(byHand ? { byHand: true as const } : {}),
      }
      for (const review of [undefined, { status: 'awaiting-review', legs: {}, observations: {} }]) {
        const screen = groupSignOffScreen(
          data({
            canDecide: false,
            reviewHandoff: {
              offered: true,
              delivery,
              problems: [],
              text: 'Sent',
              ...(delivery === 'posted' ? { posted } : {}),
              ...(review ? { review } : {}),
            } as NonNullable<GroupSignOffData['reviewHandoff']>,
          }),
          state(),
          nameOf,
        )
        expect(screen.reviewHandoff?.ownPostRecorded).toBe(recorded)
        expect(screen.reviewHandoff?.ownPost).toBeUndefined()
      }
    },
  )

  it('lists the files the hand-off goes out with, each a picture or a recording to open', () => {
    const shot = {
      name: 'Your week — AFTER.png',
      mediaType: 'image/png',
      projectId: 'web',
      evidenceId: 'ev-shot',
      downloadPath: '/projects/web/review-evidence/ev-shot/content?download=true',
    }
    const walk = {
      ...shot,
      name: 'Walkthrough.webm',
      mediaType: 'video/webm',
      evidenceId: 'ev-walk',
    }
    const screen = groupSignOffScreen(
      data({
        reviewHandoff: {
          offered: true,
          delivery: 'blocked',
          problems: ['Still to fill: {{loom}}.'],
          label: 'Slack Message',
          text: 'Review this',
          attachments: [shot, walk],
        },
      }),
      state(),
      nameOf,
    )
    expect(screen.reviewHandoff?.label).toBe('Slack Message')
    expect(screen.reviewHandoff?.attachments).toEqual({
      label: TICKET_UPDATE_COPY.attached,
      files: [
        {
          key: 'ev-shot',
          name: 'Your week — AFTER.png',
          projectId: 'web',
          evidenceId: 'ev-shot',
          link: { kind: 'evidence', projectId: 'web', evidenceId: 'ev-shot' },
          kind: 'image',
          mediaType: 'image/png',
          thumbnail: { mediaType: 'image/png' },
        },
        {
          key: 'ev-walk',
          name: 'Walkthrough.webm',
          projectId: 'web',
          evidenceId: 'ev-walk',
          link: { kind: 'evidence', projectId: 'web', evidenceId: 'ev-walk' },
          kind: 'video',
          mediaType: 'video/webm',
        },
      ],
    })
  })

  it('still lists the files once the hand-off was sent, and none when it has none', () => {
    const file = {
      name: 'a.png',
      mediaType: 'image/png',
      projectId: 'web',
      evidenceId: 'ev-a',
      downloadPath: '/x',
    }
    const sent = groupSignOffScreen(
      data({
        canDecide: false,
        reviewHandoff: {
          offered: true,
          delivery: 'posted',
          problems: [],
          text: 'Sent',
          attachments: [file],
        },
      }),
      state(),
      nameOf,
    )
    expect(sent.reviewHandoff?.attachments?.files.map((f) => f.key)).toEqual(['ev-a'])
    const none = groupSignOffScreen(
      data({
        reviewHandoff: { offered: true, delivery: 'ready', problems: [], text: 'Review this' },
      }),
      state(),
      nameOf,
    )
    expect(none.reviewHandoff).not.toHaveProperty('attachments')
  })

  it('shows a send request separately from repo facts and suppresses legacy completing', () => {
    const screen = groupSignOffScreen(
      data({
        complete: { completing: true, pullRequests: 2 },
        reviewHandoff: { offered: true, delivery: 'ready', problems: [], text: 'Review this' },
        repos: [repo('be', { pullRequest: { state: 'opened' } })],
      }),
      state({ acting: 'send' }),
      nameOf,
    )
    expect(screen).toMatchObject({
      phase: 'deciding',
      badge: { label: 'Sending' },
      repos: [{ badge: { label: 'Opened' }, busy: false }],
      reviewHandoff: { pending: 'send', delivery: 'ready' },
    })
  })

  it.each(['posted', 'manual-confirmed'] as const)(
    'keeps the recorded %s message visible when a background read fails',
    (delivery) => {
      const screen = groupSignOffScreen(
        data({
          canDecide: false,
          reviewHandoff: { offered: true, delivery, problems: [], text: 'Sent message' },
        }),
        state({ readError: 'Offline' }),
        nameOf,
      )
      expect(screen.reviewHandoff).toMatchObject({ delivery, text: 'Sent message' })
      expect(screen.reviewHandoff?.previewRefreshing).toBeUndefined()
      expect(screen.reviewHandoff?.action).toBeUndefined()
    },
  )

  it.each([
    { delivery: 'posted', writes: { recordingBusy: 'file' } },
    { delivery: 'manual-confirmed', writes: { recordingBusy: 'link' } },
    { delivery: 'posted', writes: { saving: ['k'] } },
    { delivery: 'manual-confirmed', writes: { rewriting: ['k'] } },
  ] as const)(
    'keeps the recorded $delivery message visible during a write ($writes)',
    ({ delivery, writes }) => {
      const screen = groupSignOffScreen(
        data({ reviewHandoff: { offered: true, delivery, problems: [], text: 'Sent message' } }),
        state({
          ...writes,
          saving: [...(writes.saving ?? [])],
          rewriting: [...(writes.rewriting ?? [])],
        }),
        nameOf,
      )
      expect(screen.reviewHandoff).toMatchObject({ delivery, text: 'Sent message' })
      expect(screen.reviewHandoff?.previewRefreshing).toBeUndefined()
      expect(screen.reviewHandoff?.action).toBeUndefined()
    },
  )

  it.each(['ready', 'manual-only'] as const)(
    'keeps the %s preview faded with no action after a lost rewrite and a failed read',
    (delivery) => {
      const screen = groupSignOffScreen(
        data({ reviewHandoff: { offered: true, delivery, problems: [], text: 'Preview' } }),
        state({ readError: 'Offline', rewriteErrors: { k: 'Rewrite response lost' } }),
        nameOf,
      )
      expect(screen.reviewHandoff).toMatchObject({
        delivery,
        text: 'Preview',
        previewRefreshing: true,
      })
      expect(screen.reviewHandoff?.action).toBeUndefined()
    },
  )

  it.each(['ready', 'manual-only'] as const)(
    'withholds the %s preview the actions use while the read has failed',
    (delivery) => {
      const screen = groupSignOffScreen(
        data({ reviewHandoff: { offered: true, delivery, problems: [], text: 'Preview' } }),
        state({ readError: 'Offline' }),
        nameOf,
      )
      expect(screen.reviewHandoff).toMatchObject({ delivery, previewRefreshing: true })
      expect(screen.reviewHandoff?.action).toBeUndefined()
      expect(screen.reviewHandoff?.text).toBeUndefined()
    },
  )

  it.each([
    {
      delivery: 'posted',
      observed: 'open',
      verified: false,
      complete: false,
      label: 'Awaiting review',
      count: 1,
    },
    {
      delivery: 'manual-confirmed',
      observed: 'approved',
      verified: false,
      complete: false,
      label: 'Approved · not merged',
      count: 1,
    },
    {
      delivery: 'posted',
      observed: 'closed',
      verified: false,
      complete: false,
      label: 'Closed without merging',
      count: 1,
    },
    {
      delivery: 'posted',
      observed: 'merged',
      verified: false,
      complete: true,
      label: 'Merge not verified',
      count: 1,
    },
    {
      delivery: 'posted',
      observed: 'merged',
      verified: true,
      complete: true,
      label: 'Merged',
      count: 2,
    },
  ] as const)(
    'projects a fresh $delivery view with a $observed PR (verified: $verified)',
    ({ delivery, observed, verified, complete, label, count }) => {
      const pullRequest = {
        url: 'https://github.com/acme/web/pull/2',
        number: 2,
        provider: 'github',
      }
      const screen = groupSignOffScreen(
        data({
          canDecide: false,
          canRetry: true,
          canBringInPushed: true,
          complete: { completing: true, pullRequests: 1 },
          repos: [repo('be'), repo('web'), repo('docs'), repo('covered')],
          reviewHandoff: {
            offered: true,
            delivery,
            problems: [],
            review: {
              id: 'review',
              at: 1,
              by: 'person',
              held: {},
              status: complete ? 'complete' : 'awaiting-review',
              legs: {
                be: { role: 'required', pullRequest: { ...pullRequest, number: 1 } },
                web: { role: 'required', pullRequest },
                docs: { role: 'excluded' },
                covered: { role: 'covered', coveredBy: 'web' },
              },
              observations: {
                be: { state: 'merged', verified: true, at: 1 },
                web: { state: observed, verified, at: 1 },
              },
            },
          },
        }),
        state(),
        nameOf,
      )
      expect(screen).toMatchObject({
        phase: 'review-handoff',
        badge: { label: count === 2 ? 'Completed' : 'Awaiting review' },
        line: expect.stringContaining(`${count} of 2 required pull requests verified merged.`),
        reviewHandoff: { tracking: true, delivery },
        choices: [],
        canRetry: false,
        canBringInPushed: false,
      })
      expect(screen.reviewHandoff?.action).toBeUndefined()
      expect(screen.repos.map((r) => r.badge.label)).toEqual([
        'Merged',
        label,
        'Excluded',
        'Covered by another PR',
      ])
      expect(screen.repos[1]?.link?.url).toBe(pullRequest.url)
    },
  )

  describe('merging a handed-off run yourself', () => {
    const noBase = ({ baseRef: _base, ...rest }: GroupSignOffRepo): GroupSignOffRepo => rest
    const awaiting = (over: Partial<GroupSignOffData> = {}) =>
      data({
        canDecide: false,
        repos: [repo('be', { baseRef: 'dev' }), repo('web', { baseRef: 'dev' }), repo('docs')],
        complete: { pullRequests: 2, ticketKeys: ['ZNR-859'], moveTo: 'In QA' },
        reviewHandoff: {
          offered: true,
          delivery: 'posted',
          problems: [],
          review: {
            id: 'review',
            at: 1,
            by: 'person',
            held: {},
            status: 'awaiting-review',
            legs: {
              be: { role: 'required' },
              web: { role: 'required' },
              docs: { role: 'excluded' },
            },
            observations: {},
          },
        },
        ...over,
      })

    it('offers it while the run awaits review and Complete is offered, saying what it does', () => {
      const screen = groupSignOffScreen(awaiting(), state(), nameOf)
      expect(screen.phase).toBe('review-handoff')
      expect(screen.mergeMyself).toEqual({
        label: GROUP_HANDOFF_MERGE_TEXT.label,
        detail:
          'Brings in dev, resolves conflicts, merges both pull requests, then moves ZNR-859 to In QA',
      })
      expect(screen.choices).toEqual([])
    })

    it('builds its words from the bases, the count and the move it is given', () => {
      const one = groupSignOffScreen(
        awaiting({
          repos: [repo('be', { baseRef: 'develop' }), repo('web', { baseRef: 'main' })],
          complete: { pullRequests: 1 },
        }),
        state(),
        nameOf,
      )
      expect(one.mergeMyself?.detail).toBe(
        'Brings in develop and main, resolves conflicts, merges the pull request',
      )
      const three = groupSignOffScreen(
        awaiting({
          repos: [
            { ...noBase(repo('be')), baseStanding: { baseRef: 'trunk' } as never },
            noBase(repo('web')),
          ],
          complete: { pullRequests: 3, ticketKeys: ['ENG-9'] },
        }),
        state(),
        nameOf,
      )
      expect(three.mergeMyself?.detail).toBe(
        'Brings in trunk, resolves conflicts, merges all 3 pull requests',
      )
    })

    it('says why it cannot be sent while a repo has work not published', () => {
      const screen = groupSignOffScreen(
        awaiting({ complete: { pullRequests: 2, unpublished: ['be'] } }),
        state(),
        nameOf,
      )
      expect(screen.mergeMyself?.blocked).toBe(GROUP_SIGN_OFF_COMPLETE_TEXT.unpublished('Backend'))
    })

    it('offers nothing without Complete, once completing, or with the handoff no longer awaiting review', () => {
      const without = awaiting()
      delete without.complete
      const complete = awaiting()
      complete.reviewHandoff!.review!.status = 'complete'
      for (const view of [
        without,
        awaiting({ complete: { pullRequests: 2, completing: true } }),
        complete,
        awaiting({ reviewHandoff: { offered: true, delivery: 'posted', problems: [] } }),
      ]) {
        expect(groupSignOffScreen(view, state(), nameOf).mergeMyself).toBeUndefined()
      }
    })
  })

  it('says so when the decision opens none', () => {
    const screen = groupSignOffScreen(
      data({ repos: [repo('be', { pullRequest: { state: 'left-out' } })] }),
      state(),
      nameOf,
    )
    expect(screen.plan).toContain('no pull request')
  })

  it('offers no answers once decided, and tells where it stands', () => {
    const screen = groupSignOffScreen(
      data({
        canDecide: false,
        canEditOutputs: false,
        repos: [
          repo('be', { pullRequest: { state: 'opened', url: 'https://github.com/o/r/pull/1' } }),
          repo('web', { pullRequest: { state: 'opening' } }),
          repo('docs', { pullRequest: { state: 'left-out' } }),
        ],
      }),
      state(),
      nameOf,
    )
    expect(screen.choices).toEqual([])
    expect(screen.plan).toBeUndefined()
    expect(screen.line).toBe('1 of 2 pull requests open.')
    expect(screen.badge.label).toBe('Opening')
  })

  it('shows a failed submission as needing a retry, and offers one only when it can run', () => {
    const failed = data({
      canDecide: false,
      canEditOutputs: false,
      repos: [repo('be', { pullRequest: { state: 'failed', error: 'no' } })],
    })
    expect(groupSignOffScreen({ ...failed, canRetry: true }, state(), nameOf)).toMatchObject({
      badge: { label: 'Needs a retry' },
      canRetry: true,
    })
    expect(groupSignOffScreen(failed, state(), nameOf).canRetry).toBe(false)
  })

  it('offers bringing their commits in only when someone else pushed to a repo’s branch', () => {
    const failed = data({
      canDecide: false,
      canEditOutputs: false,
      canRetry: true,
      repos: [repo('be', { pullRequest: { state: 'failed', error: 'no', moved: true } })],
    })
    expect(
      groupSignOffScreen({ ...failed, canBringInPushed: true }, state(), nameOf),
    ).toMatchObject({
      canRetry: true,
      canBringInPushed: true,
    })
    expect(groupSignOffScreen(failed, state(), nameOf).canBringInPushed).toBe(false)
  })

  it('shows commits pushed to a repo’s pull request on its row, on their way at once while asked', () => {
    const pushed = repo('be', {
      baseStanding: {
        state: 'clean',
        baseRef: 'main',
        pushed: { commits: 2, sha: 'p' },
        readAt: 1,
      },
      baseStandingView: {
        state: 'clean',
        badge: 'Up to date',
        text: 'Merges cleanly.',
        pushed: {
          text: '2 commits pushed since publish',
          bringIn: { label: 'Bring them in', detail: 'Merged into the work.' },
        },
      },
    })
    const shown = groupSignOffScreen(data({ repos: [pushed] }), state(), nameOf)
    expect(shown.repos[0]?.base?.pushed).toEqual({
      text: '2 commits pushed since publish',
      bringIn: { label: 'Bring them in', detail: 'Merged into the work.', busy: false },
    })
    const asked = groupSignOffScreen(
      data({ repos: [pushed] }),
      state({ acting: 'bring-in-pushed' }),
      nameOf,
    )
    expect(asked.repos[0]?.base?.pushed?.bringIn.busy).toBe(true)
    const web = { ...pushed, legId: 'web', projectId: 'web' }
    const oneRow = groupSignOffScreen(
      data({ repos: [pushed, web] }),
      state({ acting: 'bring-in-pushed', bringingInLeg: 'web' }),
      nameOf,
    )
    expect(oneRow.repos.map((row) => row.base?.pushed?.bringIn.busy)).toEqual([false, true])
  })

  describe('removing an attachment', () => {
    const shot = (evidenceId: string) => ({
      evidenceId,
      projectId: 'be',
      name: `Screen ${evidenceId}`,
      kind: 'screenshot' as const,
      downloadPath: `/projects/be/evidence/${evidenceId}/file?download=true`,
    })
    const withShots = (over: Partial<GroupSignOffData> = {}) =>
      data({ attachments: [shot('e1'), shot('e2')], ...over })

    it('offers it while the group is going, and takes one being removed off at once', () => {
      const screen = groupSignOffScreen(withShots(), state({ removingAttachments: ['e1'] }), nameOf)
      expect(screen.canRemoveAttachments).toBe(true)
      expect(screen.attachments.map((row) => row.key)).toEqual(['e2'])
    })

    it.each(['succeeded', 'failed', 'cancelled'] as const)(
      'offers nothing once the group %s',
      (status) => {
        expect(
          groupSignOffScreen(withShots({ status }), state(), nameOf).canRemoveAttachments,
        ).toBe(false)
      },
    )
  })

  it('counts a by-hand repo among the pull requests still to open', () => {
    const screen = groupSignOffScreen(
      data({
        canDecide: false,
        canEditOutputs: false,
        repos: [
          repo('be', { pullRequest: { state: 'opened', url: 'https://github.com/o/r/pull/1' } }),
          repo('web', { pullRequest: { state: 'by-hand' } }),
        ],
      }),
      state(),
      nameOf,
    )
    expect(screen.line).toBe('1 of 2 pull requests open.')
    expect(screen.badge.label).toBe('Submitted')
  })

  it('says how far a building group has come', () => {
    const screen = groupSignOffScreen(
      data({
        canDecide: false,
        status: 'running',
        repos: [
          repo('be'),
          repo('web', { status: 'running', pullRequest: { state: 'waiting' } }),
          repo('docs', { status: 'blocked', pullRequest: { state: 'waiting' } }),
        ],
      }),
      state(),
      nameOf,
    )
    expect(screen.line).toContain('1 of 3 repos finished')
  })

  it('lets changes be requested only of a repo at its sign-off', () => {
    const screen = groupSignOffScreen(
      data({ repos: [repo('be'), repo('web', { status: 'integrated' })] }),
      state(),
      nameOf,
    )
    expect(screen.sendBack.map((r) => r.legId)).toEqual(['be'])
  })

  it('gives each ticket a chip, and states the order to go live', () => {
    const screen = groupSignOffScreen(
      data({
        tickets: [
          { provider: 'jira', externalId: 'ENG-1', url: 'https://x.atlassian.net/browse/ENG-1' },
        ],
        goingLive: { steps: [], words: 'Merge be first, then web.' },
      }),
      state(),
      nameOf,
    )
    expect(screen.tickets[0]).toMatchObject({ key: 'ENG-1', provider: 'jira' })
    expect(screen.goingLive).toBe('Merge be first, then web.')
  })

  it('names an Azure DevOps ticket by its work item number', () => {
    const url = 'https://dev.azure.com/acme/Web/_workitems/edit/4241'
    const screen = groupSignOffScreen(
      data({ tickets: [{ provider: 'azure-devops', externalId: 'acme/4241', url }] }),
      state(),
      nameOf,
    )
    expect(screen.tickets[0]).toMatchObject({
      key: '4241',
      provider: 'azure-devops',
      hint: '4241 — Open in Azure DevOps',
    })
  })

  it('has no going-live line when it says nothing', () => {
    expect(groupSignOffScreen(data(), state(), nameOf).goingLive).toBeUndefined()
  })

  it('lists what to attach: a file to fetch and a link to open', () => {
    const screen = groupSignOffScreen(
      data({
        attachments: [
          {
            evidenceId: 'e1',
            projectId: 'be',
            kind: 'screenshot',
            name: 'Plan page',
            mediaType: 'image/png',
            downloadPath: '/projects/be/review-evidence/e1/content?download=true',
          },
          {
            evidenceId: 'e2',
            projectId: 'web',
            kind: 'link',
            name: 'Walkthrough',
            url: 'https://www.loom.com/share/1',
          },
          { evidenceId: 'e3', projectId: 'web', kind: 'link', name: 'Bad', url: 'file:///etc' },
        ],
      }),
      state({ fetches: { e1: { busy: true }, e3: { busy: false, error: 'nope' } } }),
      nameOf,
    )
    expect(screen.attachments[0]).toMatchObject({
      name: 'Plan page',
      projectName: 'Backend',
      kindLabel: 'Screenshot',
      busy: true,
    })
    expect(screen.attachments[0]!.link).toBeUndefined()
    expect(screen.attachments[1]!.link).toEqual({
      label: 'Open',
      url: 'https://www.loom.com/share/1',
    })
    expect(screen.attachments[2]!.link).toBeUndefined()
    expect(screen.attachments[2]!.error).toBe('nope')
  })

  it('maps the ticket recording, and asks for a Loom link while deciding', () => {
    const screen = groupSignOffScreen(
      data({
        recording: {
          script: [
            {
              projectId: 'be',
              items: [
                {
                  id: 'i',
                  projectId: 'be',
                  evidenceId: 'e',
                  title: 'Open the plan',
                  open: 'The plan page',
                  steps: ['Point at the date'],
                  mustShow: ['The date'],
                },
              ],
            },
          ],
          extras: [{ id: 'x', url: 'https://www.loom.com/share/extra', label: 'Mobile' }],
          videos: [{ id: 'v', name: 'clip.mp4', evidenceId: 'vid' }],
        },
      }),
      state(),
      nameOf,
    )
    expect(GROUP_SIGN_OFF_TEXT.addLoomForSlack).toBe('Add a Loom link to post to Slack')
    expect(GROUP_SIGN_OFF_TEXT.addAnotherRecording).toBe('Add another recording')
    expect(screen.recording?.needsLoomForSlack).toBe(true)
    expect(screen.recording?.reportOnly).toBe(false)
    expect(screen.recording?.editable).toBe(true)
    expect(screen.recording?.primary).toBeUndefined()
    expect(screen.recording?.videos).toEqual([{ id: 'v', name: 'clip.mp4' }])
    expect(screen.recording?.extras).toEqual([
      { id: 'x', url: 'https://www.loom.com/share/extra', label: 'Mobile' },
    ])
    expect(screen.recording?.script).toEqual([
      {
        projectId: 'be',
        name: 'Backend',
        items: [
          {
            id: 'i',
            title: 'Open the plan',
            steps: ['Point at the date'],
            open: 'The plan page',
            mustShow: ['The date'],
          },
        ],
      },
    ])
  })

  it('shows no recording and asks for no Loom link when the group does not record its work', () => {
    const screen = groupSignOffScreen(
      data({
        recordingRequired: false,
        recording: { script: [], extras: [], videos: [] },
      }),
      state(),
      nameOf,
    )
    expect(screen.recording).toBeUndefined()
    expect(screen.phase).toBe('deciding')
  })

  it('keeps a saved primary off the Slack hold, and a submitted edit on the report', () => {
    const primary = 'https://www.loom.com/share/8c1d2f'
    const saved = groupSignOffScreen(
      data({ recording: { script: [], extras: [], videos: [], primary } }),
      state(),
      nameOf,
    )
    expect(saved.recording?.primary).toBe(primary)
    expect(saved.recording?.needsLoomForSlack).toBe(false)
    const recording = { script: [], extras: [], videos: [], primary }
    const submitted = data({
      canDecide: false,
      canEditOutputs: false,
      status: 'succeeded',
      recording,
      repos: [
        repo('be', { pullRequest: { state: 'opened', title: 'Add it', files: [], generated: [] } }),
      ],
    })
    const readOnly = groupSignOffScreen(submitted, state(), nameOf)
    expect(readOnly.phase).toBe('submitted')
    expect(readOnly.recording?.reportOnly).toBe(true)
    expect(readOnly.recording?.editable).toBe(false)
    expect(readOnly.recording?.needsLoomForSlack).toBe(false)
    const editor = groupSignOffScreen({ ...submitted, canEditOutputs: true }, state(), nameOf)
    expect(editor.recording?.reportOnly).toBe(true)
    expect(editor.recording?.editable).toBe(true)
    const flagged = groupSignOffScreen(
      data({
        canEditOutputs: false,
        recording: { ...recording, editable: true } as GroupSignOffData['recording'],
      }),
      state(),
      nameOf,
    )
    expect(flagged.recording?.editable).toBe(true)
  })

  it('names each output with an edit not saved, once', () => {
    const outputs = [
      {
        label: 'PR Text',
        perRepo: true,
        sections: [
          { projectId: 'be', evidenceId: 'a' },
          { projectId: 'web', evidenceId: 'b' },
        ],
      },
      { label: 'Slack Message', perRepo: false, sections: [{ projectId: 'be', evidenceId: 'c' }] },
    ]
    const draft = { text: 'x', baseEvidenceId: 'a' }
    const screen = groupSignOffScreen(
      data({ outputs }),
      state({
        drafts: {
          [signOffSectionKey('PR Text', 'be')]: draft,
          [signOffSectionKey('PR Text', 'web')]: draft,
        },
      }),
      nameOf,
    )
    expect(screen.unsaved).toEqual(['PR Text'])
  })
})

describe('groupSignOffScreen — Complete', () => {
  const opened = (projectId: string) =>
    repo(projectId, {
      pullRequest: { state: 'opened', url: `https://github.com/a/${projectId}/pull/1` },
    })
  const ready = (complete: GroupSignOffData['complete'] = { pullRequests: 2 }) =>
    data({ repos: [opened('be'), opened('web')], ...(complete ? { complete } : {}) })

  it('leads with Complete, saying what it merges and where the ticket moves', () => {
    const screen = groupSignOffScreen(
      ready({ pullRequests: 2, ticketKeys: ['ZNR-821'], moveTo: 'In QA' }),
      state(),
      nameOf,
    )
    expect(screen.completes).toBe(true)
    expect(screen.choices).toEqual([
      {
        choice: 'approve',
        label: 'Complete',
        detail: 'Merges 2 pull requests, then moves ZNR-821 to In QA',
        primary: true,
      },
      {
        choice: 'request-changes',
        label: GROUP_SIGN_OFF_CHOICE_TEXT.requestChanges,
        detail: GROUP_SIGN_OFF_CHOICE_TEXT.requestChangesDoes,
      },
      {
        choice: 'reject',
        label: GROUP_SIGN_OFF_CHOICE_TEXT.reject,
        detail: GROUP_SIGN_OFF_CHOICE_TEXT.rejectDoes,
      },
    ])
    expect(screen.plan).toBe('Merges 2 pull requests, then moves ZNR-821 to In QA')
  })

  it('says only the merges when the group names no status to move to', () => {
    const screen = groupSignOffScreen(
      ready({ pullRequests: 1, ticketKeys: ['ZNR-821'] }),
      state(),
      nameOf,
    )
    expect(screen.choices[0]?.detail).toBe('Merges 1 pull request')
  })

  it('keeps Approve exactly as it was without Complete', () => {
    const without = groupSignOffScreen(ready(null as never), state(), nameOf)
    const before = groupSignOffScreen(
      data({ repos: [opened('be'), opened('web')] }),
      state(),
      nameOf,
    )
    expect(without).toEqual(before)
    expect(before.completes).toBeUndefined()
    expect(before.choices[0]).toMatchObject({ choice: 'approve', label: 'Approve' })
  })

  it('shows Completing… at once while the request is on its way', () => {
    const screen = groupSignOffScreen(
      ready({ pullRequests: 2, completing: true }),
      state({ acting: 'complete' }),
      nameOf,
    )
    expect(screen.phase).toBe('completing')
    expect(screen.badge).toEqual({ label: GROUP_SIGN_OFF_COMPLETE_TEXT.badge, tone: 'working' })
    expect(screen.line).toBe('Completing…')
    expect(screen.choices).toEqual([])
  })

  it('names the repos being resolved before the merge', () => {
    const screen = groupSignOffScreen(
      data({
        canDecide: false,
        status: 'running',
        repos: [opened('be'), opened('web')],
        complete: { pullRequests: 2, completing: true, resolving: ['be', 'web'] },
      }),
      state(),
      nameOf,
    )
    expect(screen.phase).toBe('completing')
    expect(screen.line).toBe('Resolving conflicts in Backend and web, then merging…')
  })

  it('says it is merging once nothing is left to resolve', () => {
    const screen = groupSignOffScreen(
      data({
        canDecide: false,
        status: 'running',
        repos: [opened('be'), opened('web')],
        complete: { pullRequests: 2, ticketKeys: ['ZNR-821'], moveTo: 'In QA', completing: true },
      }),
      state(),
      nameOf,
    )
    expect(screen.line).toBe('Merging 2 pull requests, then moving ZNR-821 to In QA…')
  })

  it('names every ticket the work takes, before and while completing', () => {
    const tickets = { pullRequests: 2, ticketKeys: ['4638', '4639'], moveTo: 'Ready For QA' }
    expect(groupSignOffScreen(ready(tickets), state(), nameOf).plan).toBe(
      'Merges 2 pull requests, then moves 4638 and 4639 to Ready For QA',
    )
    const completing = groupSignOffScreen(
      data({
        canDecide: false,
        status: 'running',
        repos: [opened('be'), opened('web')],
        complete: { ...tickets, completing: true },
      }),
      state(),
      nameOf,
    )
    expect(completing.line).toBe(
      'Merging 2 pull requests, then moving 4638 and 4639 to Ready For QA…',
    )
  })

  it('says only the merges when the work takes no ticket', () => {
    const screen = groupSignOffScreen(
      ready({ pullRequests: 2, ticketKeys: [], moveTo: 'In QA' }),
      state(),
      nameOf,
    )
    expect(screen.plan).toBe('Merges 2 pull requests')
  })

  describe('work not published', () => {
    const blocked = () =>
      groupSignOffScreen(
        data({
          repos: [
            { ...opened('be'), unpublished: true },
            { ...opened('web'), unpublished: true },
          ],
          complete: { pullRequests: 2, unpublished: ['be', 'web'] },
        }),
        state(),
        nameOf,
      )

    it('keeps Complete from being sent, naming every repo to publish again', () => {
      const screen = blocked()
      expect(screen.completeBlocked).toBe(
        'Unpublished work in Backend and web: Publish again first.',
      )
      expect(screen.choices.map((c) => c.choice)).toEqual(['request-changes', 'reject'])
    })

    it('marks each repo with work not published', () => {
      expect(blocked().repos.map((r) => r.unpublishedLine)).toEqual([
        GROUP_SIGN_OFF_COMPLETE_TEXT.unpublishedRepo,
        GROUP_SIGN_OFF_COMPLETE_TEXT.unpublishedRepo,
      ])
      const clean = groupSignOffScreen(ready(), state(), nameOf)
      expect(clean.completeBlocked).toBeUndefined()
      expect(clean.repos.map((r) => r.unpublishedLine)).toEqual([undefined, undefined])
    })
  })

  describe('holding the final steps', () => {
    const completing = (over: Partial<NonNullable<GroupSignOffData['complete']>> = {}) =>
      data({
        canDecide: false,
        status: 'running',
        repos: [opened('be'), opened('web')],
        complete: { pullRequests: 2, completing: true, ...over },
      })

    it('offers Hold while it completes', () => {
      const screen = groupSignOffScreen(completing(), state(), nameOf)
      expect(screen.completeHold).toEqual({ action: 'hold', label: 'Hold' })
      expect(screen.badge.label).toBe(GROUP_SIGN_OFF_COMPLETE_TEXT.badge)
    })

    it('says it is held and offers Resume once held', () => {
      const screen = groupSignOffScreen(completing({ held: true }), state(), nameOf)
      expect(screen.completeHold).toEqual({ action: 'resume', label: 'Resume' })
      expect(screen.badge).toEqual({ label: 'Held', tone: 'review' })
      expect(screen.line).toBe(GROUP_SIGN_OFF_COMPLETE_TEXT.heldLine)
    })

    it('offers neither while deciding', () => {
      expect(groupSignOffScreen(ready(), state(), nameOf).completeHold).toBeUndefined()
    })
  })

  describe('a repo in conflict with its base', () => {
    const conflicting = (projectId: string, baseRef = 'main'): GroupSignOffRepo => ({
      ...opened(projectId),
      baseRef,
      baseStanding: { state: 'conflicts', baseRef, files: ['src/a.ts'], readAt: 1 },
      baseStandingView: {
        state: 'conflicts',
        badge: `Conflicts with ${baseRef}`,
        text: `Bringing ${baseRef} in conflicts in src/a.ts.`,
        approveWarning: `Approving will stop on the conflicts with ${baseRef}. Resolve them first.`,
        resolve: { label: 'Resolve conflicts', detail: 'An agent brings the base in.' },
      },
    })

    it('says Complete brings the base in first', () => {
      const screen = groupSignOffScreen(
        data({
          repos: [conflicting('be'), opened('web')],
          complete: { pullRequests: 2, ticketKeys: ['ZNR-821'], moveTo: 'In QA' },
        }),
        state(),
        nameOf,
      )
      const does = GROUP_SIGN_OFF_COMPLETE_TEXT.does(2, 'ZNR-821', 'In QA', {
        baseRef: 'main',
        repos: 'Backend',
      })
      expect(does).toBe(
        'Brings main into Backend first, then merges 2 pull requests, then moves ZNR-821 to In QA',
      )
      expect(screen.choices[0]?.detail).toBe(does)
      expect(screen.plan).toBe(does)
    })

    it('names the base as "the base" when the conflicting repos differ in it', () => {
      const screen = groupSignOffScreen(
        data({
          repos: [conflicting('be', 'main'), conflicting('web', 'develop')],
          complete: { pullRequests: 2 },
        }),
        state(),
        nameOf,
      )
      expect(screen.choices[0]?.detail).toBe(
        'Brings the base into Backend and web first, then merges 2 pull requests',
      )
    })

    it('keeps the approve warning off the rows when Complete brings the base in', () => {
      const screen = groupSignOffScreen(
        data({ repos: [conflicting('be'), opened('web')], complete: { pullRequests: 2 } }),
        state(),
        nameOf,
      )
      expect(screen.repos[0]?.base).toMatchObject({
        badge: { label: 'Conflicts with main', tone: 'stuck' },
        files: ['src/a.ts'],
        bringIn: { label: 'Bring in main', busy: false },
      })
      expect(screen.repos[0]?.base?.approveWarning).toBeUndefined()
      expect(screen.repos[1]?.base).toBeUndefined()
    })

    it('holds Approve without Complete, its reason standing in for the row’s warning', () => {
      const screen = groupSignOffScreen(data({ repos: [conflicting('be')] }), state(), nameOf)
      expect(screen.answerHolds).toEqual({ approve: SIGN_OFF_APPROVE_HELD('main') })
      expect(screen.repos[0]?.base?.approveWarning).toBeUndefined()
      expect(screen.repos[0]?.base?.bringIn).toMatchObject({ label: 'Bring in main' })
    })

    it('holds nothing when Complete brings the base in', () => {
      const screen = groupSignOffScreen(
        data({ repos: [conflicting('be'), opened('web')], complete: { pullRequests: 2 } }),
        state(),
        nameOf,
      )
      expect(screen.answerHolds).toBeUndefined()
    })

    it('leads with the next answer while Approve is held', () => {
      const screen = groupSignOffScreen(data({ repos: [conflicting('be')] }), state(), nameOf)
      const view = groupSignOffAnswers(screen.choices, undefined, screen.answerHolds)
      expect(view.lead?.choice).toBe('request-changes')
      expect(view.others).toEqual([
        expect.objectContaining({
          choice: 'approve',
          held: true,
          heldReason: SIGN_OFF_APPROVE_HELD('main'),
        }),
      ])
    })

    it('shows the bring-in working at once on the repo asked of, not the others', () => {
      const screen = groupSignOffScreen(
        data({ repos: [conflicting('be'), conflicting('web')] }),
        state({ acting: 'resolve-base', resolvingBase: 'be' }),
        nameOf,
      )
      expect(screen.repos[0]?.base).toMatchObject({
        badge: { tone: 'working' },
        bringIn: { busy: true },
      })
      expect(screen.repos[1]?.base?.bringIn?.busy).toBe(false)
    })

    it('offers the bring-in after a failed pull request open', () => {
      const failed: GroupSignOffRepo = {
        ...conflicting('be'),
        pullRequest: { state: 'failed', error: 'Merge conflict with main.' },
      }
      const screen = groupSignOffScreen(
        data({ canDecide: false, repos: [failed] }),
        state(),
        nameOf,
      )
      expect(screen.phase).toBe('submitted')
      expect(screen.repos[0]?.error).toBe('Merge conflict with main.')
      expect(screen.repos[0]?.base?.bringIn).toMatchObject({ label: 'Bring in main' })
      expect(screen.repos[0]?.base?.approveWarning).toBeUndefined()
    })

    it('reads clean after the bring-in, and Complete says only the merges', () => {
      const clean: GroupSignOffRepo = {
        ...opened('be'),
        baseStanding: { state: 'clean', baseRef: 'main', readAt: 2 },
        baseStandingView: { state: 'clean', badge: 'Up to date', text: 'Merges cleanly.' },
      }
      const screen = groupSignOffScreen(
        data({ repos: [clean, opened('web')], complete: { pullRequests: 2 } }),
        state(),
        nameOf,
      )
      expect(screen.repos[0]?.base).toEqual({
        state: 'clean',
        badge: { label: 'Up to date', tone: 'done' },
        text: 'Merges cleanly.',
        files: [],
      })
      expect(screen.choices[0]?.detail).toBe('Merges 2 pull requests')
    })
  })

  it('never says land, landed or landing', () => {
    const words =
      JSON.stringify(GROUP_SIGN_OFF_COMPLETE_TEXT) +
      GROUP_SIGN_OFF_COMPLETE_TEXT.does(2, 'A-1', 'Done') +
      GROUP_SIGN_OFF_COMPLETE_TEXT.does(2, 'A-1', 'Done', { baseRef: 'main', repos: 'be' }) +
      GROUP_SIGN_OFF_COMPLETE_TEXT.resolving('be') +
      GROUP_SIGN_OFF_COMPLETE_TEXT.merging(2, 'A-1', 'Done') +
      GROUP_SIGN_OFF_COMPLETE_TEXT.unpublished('be')
    expect(words).not.toMatch(/\bland/i)
  })
})

describe('groupSignOffAnswers', () => {
  it('leads with Approve, and Reject asks about every repo first', () => {
    const screen = groupSignOffScreen(data(), state(), nameOf)
    const view = groupSignOffAnswers(screen.choices)
    expect(view.lead?.choice).toBe('approve')
    expect(view.others.map((a) => a.choice)).toEqual(['request-changes'])
    expect(view.minor[0]).toMatchObject({
      choice: 'reject',
      confirm: { text: expect.stringContaining('every repo') },
    })
  })

  it('puts the answer picked in front', () => {
    const screen = groupSignOffScreen(data(), state(), nameOf)
    expect(groupSignOffAnswers(screen.choices, 'request-changes').lead?.choice).toBe(
      'request-changes',
    )
  })
})

describe('signOffOutputSegments', () => {
  it('splits out each placeholder, in order', () => {
    expect(signOffOutputSegments('Ticket {{ticket}}: see {{pr:be}}.')).toEqual([
      { text: 'Ticket ', unfilled: false },
      { text: '{{ticket}}', unfilled: true },
      { text: ': see ', unfilled: false },
      { text: '{{pr:be}}', unfilled: true },
      { text: '.', unfilled: false },
    ])
  })

  it('leaves text with none whole, and an empty text empty', () => {
    expect(signOffOutputSegments('All filled.')).toEqual([{ text: 'All filled.', unfilled: false }])
    expect(signOffOutputSegments('')).toEqual([])
  })

  it('stands out a placeholder at either end, spaced or one the template made up', () => {
    expect(signOffOutputSegments('{{ loom }} then {{owner}}')).toEqual([
      { text: '{{ loom }}', unfilled: true },
      { text: ' then ', unfilled: false },
      { text: '{{owner}}', unfilled: true },
    ])
  })

  it('leaves braces that are no placeholder alone', () => {
    expect(signOffOutputSegments('{ "a": {} } and {{\n}}')).toEqual([
      { text: '{ "a": {} } and {{\n}}', unfilled: false },
    ])
  })
})

describe('signOffOutputUnfilled', () => {
  it('names each placeholder once', () => {
    expect(signOffOutputUnfilled('{{loom}} and {{pr:be}} and {{loom}}')).toEqual([
      '{{loom}}',
      '{{pr:be}}',
    ])
    expect(signOffOutputUnfilled('none')).toEqual([])
  })
})

describe('signOffOutputProblem', () => {
  it('takes one to the most characters the route takes', () => {
    expect(signOffOutputProblem('x')).toBeUndefined()
    expect(signOffOutputProblem('x'.repeat(SIGN_OFF_OUTPUT_MAX_CHARS))).toBeUndefined()
    expect(signOffOutputProblem('')).toBe('Write something first.')
    expect(signOffOutputProblem('   \n')).toBe('Write something first.')
    expect(signOffOutputProblem('x'.repeat(SIGN_OFF_OUTPUT_MAX_CHARS + 1))).toContain('200,000')
  })
})

describe('signOffAttachmentFileName', () => {
  it('keeps a name that has its extension', () => {
    expect(signOffAttachmentFileName({ name: 'plan.png', mediaType: 'image/png' })).toBe('plan.png')
  })

  it('makes a label a file name, with the extension of its type', () => {
    expect(signOffAttachmentFileName({ name: 'Plan page, after', mediaType: 'image/png' })).toBe(
      'plan-page-after.png',
    )
    expect(signOffAttachmentFileName({ name: 'Run', mediaType: 'image/svg+xml' })).toBe('run.svg')
  })

  it('still names a file with no type and nothing to slug', () => {
    expect(signOffAttachmentFileName({ name: '…' })).toBe('attachment')
  })
})

describe('signOffOutputChips', () => {
  const outputs = [
    {
      label: 'PR Text',
      perRepo: true,
      sections: [
        { projectId: 'be', evidenceId: 'a' },
        { projectId: 'web', evidenceId: 'b' },
      ],
    },
    { label: 'Slack Message', perRepo: false, sections: [{ projectId: 'be', evidenceId: 'c' }] },
  ]

  describe('the Tests switch', () => {
    const tested = [{ ...outputs[1]!, testDetail: 'detailed' as const }, outputs[0]!]
    const read = { a: doc('a', 'one'), b: doc('b', 'two', 'web'), c: doc('c', 'post') }
    const key = signOffSectionKey('Slack Message', 'be')

    it('sits on each written section at its output’s detail, plain when it names none', () => {
      const chips = signOffOutputChips(
        data({ outputs: tested }),
        state({ documents: read }),
        nameOf,
      )
      expect(chips[0]!.panel.sections[0]!.tests).toEqual({
        label: SIGN_OFF_OUTPUT_TEXT.tests,
        value: 'detailed',
        options: [
          { value: 'plain', label: 'Plain' },
          { value: 'detailed', label: 'Detailed' },
        ],
        rewriting: false,
      })
      expect(chips[1]!.panel.sections.map((s) => s.tests?.value)).toEqual(['plain', 'plain'])
    })

    it('shows the detail a section’s version was rewritten at over its output’s', () => {
      const rewritten = [
        {
          ...tested[0]!,
          sections: [{ ...tested[0]!.sections[0]!, testDetail: 'plain' as const }],
        },
        tested[1]!,
      ]
      const chips = signOffOutputChips(
        data({ outputs: rewritten }),
        state({ documents: read }),
        nameOf,
      )
      expect(chips[0]!.panel.sections[0]!.tests?.value).toBe('plain')
    })

    it('shows the detail picked at once, while it is rewritten', () => {
      const chips = signOffOutputChips(
        data({ outputs: tested }),
        state({ documents: read, testDetails: { [key]: 'plain' }, rewriting: [key] }),
        nameOf,
      )
      expect(chips[0]!.panel.sections[0]!.tests).toMatchObject({
        value: 'plain',
        rewriting: true,
        note: SIGN_OFF_OUTPUT_TEXT.rewriting('Plain'),
      })
    })

    it('says why a rewrite failed', () => {
      const chips = signOffOutputChips(
        data({ outputs: tested }),
        state({ documents: read, rewriteErrors: { [key]: 'No model.' } }),
        nameOf,
      )
      expect(chips[0]!.panel.sections[0]!.tests).toMatchObject({
        value: 'detailed',
        rewriting: false,
        error: 'No model.',
      })
    })

    it.each<[string, Partial<GroupSignOffData>, Partial<GroupSignOffState>]>([
      ['a section not read yet', {}, { documents: {} }],
      ['a decided sign-off', { canEditOutputs: false }, { documents: read }],
      [
        'a section being edited',
        {},
        { documents: read, drafts: { [key]: { text: 'x', baseEvidenceId: 'c' } } },
      ],
    ])('is not on %s', (_name, over, held) => {
      const chips = signOffOutputChips(data({ outputs: tested, ...over }), state(held), nameOf)
      expect(chips[0]!.panel.sections[0]!.tests).toBeUndefined()
    })
  })

  it('is one chip per output, passed once written and filled', () => {
    const chips = signOffOutputChips(
      data({ outputs }),
      state({
        documents: { a: doc('a', 'one'), b: doc('b', 'two', 'web'), c: doc('c', 'post') },
      }),
      nameOf,
    )
    expect(chips.map((c) => [c.row.label, c.row.state, c.row.id])).toEqual([
      ['PR Text', 'passed', 'report'],
      ['Slack Message', 'passed', 'report'],
    ])
  })

  it('heads a per-repo section with its repo, and an output for all with nothing', () => {
    const chips = signOffOutputChips(data({ outputs }), state(), nameOf)
    expect(chips[0]!.panel.sections.map((s) => s.heading)).toEqual(['Backend', 'web'])
    expect(chips[1]!.panel.sections[0]!.heading).toBeUndefined()
  })

  it('counts what is still to fill, across sections, on the chip', () => {
    const chips = signOffOutputChips(
      data({ outputs }),
      state({
        documents: {
          a: doc('a', '{{pr:be}} {{ticket}}'),
          b: doc('b', '{{ticket}}', 'web'),
          c: doc('c', 'done'),
        },
      }),
      nameOf,
    )
    expect(chips[0]!.row).toMatchObject({ label: 'PR Text · 3 to fill', state: 'unchecked' })
    expect(chips[0]!.panel.sections[0]!.unfilled).toEqual(['{{pr:be}}', '{{ticket}}'])
    expect(chips[1]!.row).toMatchObject({ label: 'Slack Message', state: 'passed' })
  })

  it('flags a shared post missing an open pull request’s link, naming each repo', () => {
    const flagged = [outputs[0]!, { ...outputs[1]!, missingPullRequests: ['be', 'web'] }]
    const chips = signOffOutputChips(
      data({ outputs: flagged }),
      state({
        documents: { a: doc('a', 'one'), b: doc('b', 'two', 'web'), c: doc('c', 'post') },
      }),
      nameOf,
    )
    expect(chips[1]!.row).toMatchObject({
      label: `Slack Message · ${SIGN_OFF_OUTPUT_TEXT.linksMissing(2)}`,
      state: 'unchecked',
    })
    expect(chips[1]!.panel.missingPullRequests).toEqual(['Backend', 'web'])
    expect(chips[0]!.panel.missingPullRequests).toEqual([])
    expect(chips[0]!.row.state).toBe('passed')
  })

  it('says what is left to write or fill before a missing link, the missing repos still named', () => {
    const chips = signOffOutputChips(
      data({ outputs: [{ ...outputs[1]!, missingPullRequests: ['web'] }] }),
      state({ documents: { c: doc('c', 'post {{loom}}') } }),
      nameOf,
    )
    expect(chips[0]!.row.label).toBe(`Slack Message · ${SIGN_OFF_OUTPUT_TEXT.toFill(1)}`)
    expect(chips[0]!.panel.missingPullRequests).toEqual(['web'])
  })

  it('says what is not written, and neither passes nor claims a read', () => {
    const chips = signOffOutputChips(
      data({
        outputs: [
          {
            label: 'PR Text',
            perRepo: true,
            sections: [{ projectId: 'be' }, { projectId: 'web', evidenceId: 'b' }],
          },
        ],
      }),
      state({ documents: { b: doc('b', 'two', 'web') } }),
      nameOf,
    )
    expect(chips[0]!.row).toMatchObject({ label: 'PR Text · 1 to write', state: 'unchecked' })
    expect(chips[0]!.panel.sections[0]).toMatchObject({
      written: false,
      loading: false,
      editable: false,
    })
  })

  it('is reading until the document comes, and says when it did not', () => {
    const key = signOffSectionKey('PR Text', 'be')
    const reading = signOffOutputChips(data({ outputs }), state(), nameOf)
    expect(reading[0]!.panel.sections[0]).toMatchObject({ loading: true, written: true })
    expect(reading[0]!.row.state).toBe('passed')
    const failed = signOffOutputChips(
      data({ outputs }),
      state({ documentErrors: { [key]: 'Gone.' } }),
      nameOf,
    )
    expect(failed[0]!.panel.sections[0]).toMatchObject({ loading: false, error: 'Gone.' })
  })

  it('offers an edit only while outputs can change', () => {
    const documents = { a: doc('a', 'one'), b: doc('b', 'two', 'web'), c: doc('c', 'post') }
    expect(
      signOffOutputChips(data({ outputs }), state({ documents }), nameOf)[0]!.panel.sections[0]!
        .editable,
    ).toBe(true)
    expect(
      signOffOutputChips(data({ outputs, canEditOutputs: false }), state({ documents }), nameOf)[0]!
        .panel.sections[0]!.editable,
    ).toBe(false)
  })

  it('shows an edit with what stands in its way', () => {
    const key = signOffSectionKey('PR Text', 'be')
    const view = (draft: SignOffOutputDraft, saving: string[] = []) =>
      signOffOutputChips(
        data({ outputs }),
        state({ documents: { a: doc('a', 'one') }, drafts: { [key]: draft }, saving }),
        nameOf,
      )[0]!.panel.sections[0]!.draft
    expect(view({ text: 'mine', baseEvidenceId: 'a' })).toEqual({ text: 'mine', saving: false })
    expect(view({ text: 'mine', baseEvidenceId: 'a' }, [key])?.saving).toBe(true)
    expect(view({ text: '', baseEvidenceId: 'a' })?.problem).toBe('Write something first.')
    expect(view({ text: 'mine', baseEvidenceId: 'a', notice: 'changed' })?.notice).toEqual({
      kind: 'changed',
      text: expect.stringContaining('Your text is kept'),
    })
    expect(view({ text: 'mine', baseEvidenceId: 'a', notice: 'closed' })?.notice?.kind).toBe(
      'closed',
    )
    expect(view({ text: 'mine', baseEvidenceId: 'a', error: 'Nope.' })?.error).toBe('Nope.')
  })
})

describe('signOffOutputsWithFileLeftOut', () => {
  const E = '00000000-0000-4000-8000-0000000000e1'
  const pr = signOffSectionKey('PR Text', 'be')
  const slack = signOffSectionKey('Slack', 'be')
  const outputs = data({
    outputs: [
      { label: 'PR Text', perRepo: true, sections: [{ projectId: 'be', evidenceId: 'a' }] },
      { label: 'Slack', perRepo: false, sections: [{ projectId: 'be', evidenceId: 'b' }] },
      { label: 'Notes', perRepo: false, sections: [{ projectId: 'be' }] },
    ],
  })
  const file = { evidenceId: E, names: ['After', 'after.png'] }

  it('flags each line that keeps words, in the document as filed, after those flagged before', () => {
    const before = { name: 'Old', lines: ['old line'] }
    expect(
      signOffOutputsWithFileLeftOut(
        outputs,
        {
          documents: {
            a: doc('a', `Done\n• \`&be/evidence/${E}\``),
            b: doc('b', 'See `After.png`, then go.'),
          },
          drafts: {},
          attachmentFlags: { [slack]: [before] },
        },
        file,
      ),
    ).toEqual({
      drafts: {},
      attachmentFlags: { [slack]: [before, { name: 'After', lines: ['See, then go.'] }] },
    })
  })

  it('takes it out of an open edit, read from the edit rather than the document', () => {
    const left = signOffOutputsWithFileLeftOut(
      outputs,
      {
        documents: { a: doc('a', 'Filed, citing nothing'), b: doc('b', 'Slack') },
        drafts: { [pr]: { text: `Mine \`&be/evidence/${E}\` here`, baseEvidenceId: 'a' } },
      },
      file,
    )
    expect(left).toEqual({
      drafts: { [pr]: { text: 'Mine here', baseEvidenceId: 'a' } },
      attachmentFlags: { [pr]: [{ name: 'After', lines: ['Mine here'] }] },
    })
  })

  it('leaves edits and flags as they were for outputs that do not speak of it', () => {
    const drafts = { [pr]: { text: 'Mine', baseEvidenceId: 'a' } }
    const left = signOffOutputsWithFileLeftOut(
      outputs,
      { documents: { b: doc('b', '`&be/evidence/other`') }, drafts },
      file,
    )
    expect(left).toEqual({ drafts, attachmentFlags: {} })
    expect(left.drafts[pr]).toBe(drafts[pr])
  })

  it('names the flag by its id when it has no name', () => {
    expect(
      signOffOutputsWithFileLeftOut(
        outputs,
        { documents: { a: doc('a', `Look \`&be/evidence/${E}\` here`) }, drafts: {} },
        { evidenceId: E, names: [] },
      ).attachmentFlags,
    ).toEqual({ [pr]: [{ name: E, lines: ['Look here'] }] })
  })
})

describe('signOffOutputsLeftOutUndone', () => {
  const pr = signOffSectionKey('PR Text', 'be')
  const slack = signOffSectionKey('Slack', 'be')
  const old = { name: 'Old', lines: ['old'] }
  const mine = { name: 'After', lines: ['See'] }
  const other = { name: 'Walk', lines: ['Walk'] }
  const draft = { text: 'Mine `&be/evidence/e1`', baseEvidenceId: 'a' }
  const dropped = { text: 'Mine', baseEvidenceId: 'a' }
  const before = { drafts: { [pr]: draft }, attachmentFlags: { [slack]: [old] } }
  const left = { drafts: { [pr]: dropped }, attachmentFlags: { [slack]: [old, mine] } }

  it('puts back the edit it changed and takes away only the flags it added', () => {
    const now = { drafts: { [pr]: dropped }, attachmentFlags: { [slack]: [old, mine, other] } }
    expect(signOffOutputsLeftOutUndone(now, left, before)).toEqual({
      drafts: { [pr]: draft },
      attachmentFlags: { [slack]: [old, other] },
    })
  })

  it('keeps an edit the person changed since, and one closed since stays closed', () => {
    const changed = { text: 'Mine, reworded', baseEvidenceId: 'a' }
    expect(signOffOutputsLeftOutUndone({ drafts: { [pr]: changed } }, left, before).drafts).toEqual(
      { [pr]: changed },
    )
    expect(signOffOutputsLeftOutUndone({ drafts: {} }, left, before).drafts).toEqual({})
  })

  it('drops a section whose flags all go', () => {
    const now = { drafts: {}, attachmentFlags: { [pr]: [mine] } }
    expect(
      signOffOutputsLeftOutUndone(
        now,
        { drafts: {}, attachmentFlags: { [pr]: [mine] } },
        {
          drafts: {},
        },
      ).attachmentFlags,
    ).toEqual({})
  })

  it('leaves an edit it did not change as it is now', () => {
    const untouched = { drafts: { [pr]: draft } }
    const now = { drafts: { [pr]: dropped } }
    expect(signOffOutputsLeftOutUndone(now, untouched, untouched).drafts).toEqual({ [pr]: dropped })
  })
})

describe('signOffOutputChips flags', () => {
  it('shows a section’s flags while it has some, and none otherwise', () => {
    const key = signOffSectionKey('Slack', 'be')
    const outputs = data({
      outputs: [
        { label: 'Slack', perRepo: false, sections: [{ projectId: 'be', evidenceId: 'b' }] },
      ],
    })
    const flags = [{ name: 'After', lines: ['See, then go.'] }]
    const held = state({ documents: { b: doc('b', 'See, then go.') } })
    const section = (h: GroupSignOffState) =>
      signOffOutputChips(outputs, h, nameOf)[0]!.panel.sections[0]!
    expect(section({ ...held, attachmentFlags: { [key]: flags } }).flags).toEqual(flags)
    expect(section({ ...held, attachmentFlags: { [key]: [] } })).not.toHaveProperty('flags')
    expect(section(held)).not.toHaveProperty('flags')
  })
})

describe('settleSignOffDrafts', () => {
  const key = signOffSectionKey('PR Text', 'be')
  const at = (evidenceId: string | undefined, over: Partial<GroupSignOffData> = {}) =>
    data({
      outputs: [
        {
          label: 'PR Text',
          perRepo: true,
          sections: [{ projectId: 'be', ...(evidenceId ? { evidenceId } : {}) }],
        },
      ],
      ...over,
    })
  const documents = { a: doc('a', 'original') }

  it('leaves an edit on the version that still stands', () => {
    const draft = { text: 'mine', baseEvidenceId: 'a' }
    expect(settleSignOffDrafts({ [key]: draft }, at('a'), documents)).toEqual({ [key]: draft })
  })

  it('keeps the text and tells the person when the version moved on', () => {
    expect(
      settleSignOffDrafts({ [key]: { text: 'mine', baseEvidenceId: 'a' } }, at('b'), documents),
    ).toEqual({ [key]: { text: 'mine', baseEvidenceId: 'a', notice: 'changed' } })
  })

  it('keeps the text and tells the person when the sign-off was decided', () => {
    expect(
      settleSignOffDrafts(
        { [key]: { text: 'mine', baseEvidenceId: 'a' } },
        at('a', { canEditOutputs: false }),
        documents,
      ),
    ).toEqual({ [key]: { text: 'mine', baseEvidenceId: 'a', notice: 'closed' } })
  })

  it('says decided over changed when both happened', () => {
    expect(
      settleSignOffDrafts(
        { [key]: { text: 'mine', baseEvidenceId: 'a' } },
        at('b', { canEditOutputs: false }),
        documents,
      )[key]?.notice,
    ).toBe('closed')
  })

  it('keeps an edit whose section went away', () => {
    expect(
      settleSignOffDrafts(
        { [key]: { text: 'mine', baseEvidenceId: 'a' } },
        data({ outputs: [] }),
        documents,
      )[key],
    ).toMatchObject({ text: 'mine', notice: 'changed' })
  })

  it('drops an edit that changed nothing, as there is nothing to lose', () => {
    expect(
      settleSignOffDrafts({ [key]: { text: 'original', baseEvidenceId: 'a' } }, at('b'), documents),
    ).toEqual({})
  })

  it('keeps an edit whose first version was never read', () => {
    expect(
      settleSignOffDrafts({ [key]: { text: 'original', baseEvidenceId: 'x' } }, at('b'), {}),
    ).toMatchObject({ [key]: { notice: 'changed' } })
  })

  it('clears the notice once the edit stands on the current version again', () => {
    expect(
      settleSignOffDrafts(
        { [key]: { text: 'mine', baseEvidenceId: 'a', notice: 'closed' } },
        at('a'),
        documents,
      ),
    ).toEqual({ [key]: { text: 'mine', baseEvidenceId: 'a' } })
  })

  it('keeps a save’s error through a read that changed nothing', () => {
    const draft = { text: 'mine', baseEvidenceId: 'a', error: 'Nope.' }
    expect(settleSignOffDrafts({ [key]: draft }, at('a'), documents)).toEqual({ [key]: draft })
  })
})

describe('the ticket recording loom block', () => {
  const primary = 'https://www.loom.com/share/8c1d2f'
  const pasted = 'https://pasted.example/keep'

  it('writes the primary and extras, and nothing when the primary is missing', () => {
    expect(
      groupRecordingLoomText({ extras: [{ id: 'e', url: 'https://www.loom.com/share/e' }] }),
    ).toBeUndefined()
    expect(
      groupRecordingLoomText({
        primary,
        extras: [
          { id: 'e', url: 'https://www.loom.com/share/extra', label: 'Mobile' },
          { id: 'f', url: 'https://www.loom.com/share/bare' },
        ],
      }),
    ).toBe(`${primary}\nMobile https://www.loom.com/share/extra\nhttps://www.loom.com/share/bare`)
  })

  it('replaces the managed block and a placeholder, and keeps a link pasted outside it', () => {
    const text = `Intro\n{{loom}}\nSee also ${pasted}`
    const filled = fillManagedRecordingBlock(text, primary)
    expect(filled).toBe(`Intro\n<!-- loom -->\n${primary}\n<!-- /loom -->\nSee also ${pasted}`)
    const again = fillManagedRecordingBlock(filled, 'https://www.loom.com/share/next')
    expect(again).toContain('<!-- loom -->\nhttps://www.loom.com/share/next\n<!-- /loom -->')
    expect(again).toContain(pasted)
    expect(again).not.toContain(primary)
  })

  it('leaves text with neither a block nor a placeholder, and an unfilled placeholder when there is no link', () => {
    expect(fillManagedRecordingBlock('Just a note', primary)).toBe('Just a note')
    expect(fillManagedRecordingBlock('Intro\n{{loom}}', undefined)).toBe('Intro\n{{loom}}')
  })

  it('keeps an opener that never closes, and still fills a placeholder after it', () => {
    expect(fillManagedRecordingBlock('<!-- loom --> still open\n{{loom}}', primary)).toBe(
      `<!-- loom --> still open\n<!-- loom -->\n${primary}\n<!-- /loom -->`,
    )
  })

  it('fills the block with the primary first and extras in saved order, and keeps a pasted link', () => {
    const loom = groupRecordingLoomText({
      primary,
      extras: [
        { id: 'e', url: 'https://www.loom.com/share/extra', label: 'Mobile' },
        { id: 'f', url: 'https://www.loom.com/share/bare' },
      ],
    })
    expect(fillManagedRecordingBlock(`Intro\n{{loom}}\nSee also ${pasted}`, loom)).toBe(
      `Intro\n<!-- loom -->\n${primary}\nMobile https://www.loom.com/share/extra\nhttps://www.loom.com/share/bare\n<!-- /loom -->\nSee also ${pasted}`,
    )
  })

  it('patches only the loom block of an unsaved draft', () => {
    const drafts = { slack: { text: `Note\n{{loom}}\n${pasted}`, baseEvidenceId: 'slack' } }
    const next = draftsWithRecordingLink(drafts, { primary, extras: [] })
    expect(next.slack?.text).toBe(`Note\n<!-- loom -->\n${primary}\n<!-- /loom -->\n${pasted}`)
    expect(next.slack?.baseEvidenceId).toBe('slack')
    expect(draftsWithRecordingLink(drafts, { extras: [] })).toBe(drafts)
  })

  it('rewrites drafts only while the sign-off is still open', () => {
    expect(recordingSaveRewritesDrafts(data())).toBe(true)
    expect(recordingSaveRewritesDrafts(data({ canDecide: false }))).toBe(false)
    expect(recordingSaveRewritesDrafts(data({ canEditOutputs: false }))).toBe(false)
  })
})

describe('groupSignOffRepoRowsPlace', () => {
  const handoff = { reviewHandoff: {} as never }
  it.each([
    ['deciding', {}, 'decision-first', 'decision'],
    ['deciding', {}, 'repo-folds', undefined],
    ['deciding', {}, 'side-by-side', undefined],
    ['review-handoff', handoff, 'decision-first', 'pull-requests'],
    ['review-handoff', handoff, 'side-by-side', 'pull-requests'],
    ['review-handoff', handoff, 'repo-folds', undefined],
    ['submitted', {}, 'decision-first', 'pull-requests'],
    ['submitted', {}, 'repo-folds', 'pull-requests'],
    ['submitted', handoff, 'side-by-side', 'pull-requests'],
  ] as const)(
    'puts the repo rows of a %s board %o laid out %s in %s',
    (phase, extra, layout, place) => {
      expect(groupSignOffRepoRowsPlace({ phase, ...extra }, layout)).toBe(place)
    },
  )
})
