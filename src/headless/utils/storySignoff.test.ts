import { describe, expect, it } from 'vitest'
import {
  CODE_REVIEW_APPROACH,
  DEVELOPER_CHECKS_APPROACH,
  DOCUMENT_REPORT_APPROACH,
  EVIDENCE_RECORD_UNVOUCHED_REASON,
  FEATURE_REPORT_APPROACH,
  FINAL_REPORT_APPROACH,
} from 'thefactory-tools/constants'
import type { ProcessRun } from 'thefactory-tools/types'

import type { ReviewEvidenceRef, RunVerification, VerificationCheckResult } from '../api/generated'
import { STORY_UNFINISHED_TITLE } from './checkMethodConstants'
import { EMPTY_SIGNOFF_SECTION, SIGNOFF_LOADING } from './storySignoffConstants'
import type {
  FeatureSignoff,
  OverallSignoff,
  StorySignoff,
  StorySignoffProcessRun,
  StorySignoffRun,
} from './storySignoffTypes'
import {
  aggregateStoryVerdict,
  applyStorySignoffRunUpdate,
  buildStorySignoff,
  ledgerCodeReview,
  signoffEvidence,
  signoffFixSectionProps,
  signoffLoadStatus,
  signoffLoadingLabel,
  signoffSectionProps,
  signoffSections,
  signoffVerifyViews,
} from './storySignoff'
import { agentRoleLabel } from './agentRole'
import { toEvidenceTile } from './reviewEvidenceView'
import { featureVerifyView } from './verifyProof'
import { costDetailsView } from './costDetails'

// A FeatureSignoff reduced to just what the aggregate reads — its verdict key,
// title and where its verify attempt stands. Shapes vary by the MULTISET of
// keys, which is what the worst-wins rule turns on.
const fs = (key: FeatureSignoff['verdict']['key'], title: string = key): FeatureSignoff =>
  ({ title, verdict: { key }, standing: undefined }) as FeatureSignoff
const acceptedFs = (title: string, acceptedBy?: string): FeatureSignoff =>
  ({
    title,
    verdict: { key: 'partly' },
    standing: 'accepted',
    ...(acceptedBy ? { acceptedBy } : {}),
  }) as FeatureSignoff

describe('aggregateStoryVerdict', () => {
  it('is proven only when every feature is proven', () => {
    expect(aggregateStoryVerdict([fs('proven'), fs('proven')], undefined).key).toBe('proven')
    expect(aggregateStoryVerdict([fs('proven')], undefined).title).toBe('The feature is proven')
    expect(aggregateStoryVerdict([fs('proven'), fs('proven')], undefined).title).toBe(
      'All 2 features proven',
    )
  })

  it('lets a single failure win over any number of proven features', () => {
    const v = aggregateStoryVerdict(
      [fs('proven'), fs('failed', 'Checkout'), fs('proven')],
      undefined,
    )
    expect(v.key).toBe('failed')
    expect(v.title).toBe('1 of 3 features failed')
    expect(v.detail).toContain('Checkout')
  })

  it('is partly when proven mixes with anything not yet proven', () => {
    expect(aggregateStoryVerdict([fs('proven'), fs('partly')], undefined).key).toBe('partly')
    expect(aggregateStoryVerdict([fs('proven'), fs('not-run')], undefined).key).toBe('partly')
    expect(aggregateStoryVerdict([fs('proven'), fs('not-run')], undefined).title).toBe(
      '1 of 2 features proven',
    )
  })

  it('is partly (not not-run) when features passed what ran but nothing is fully proven', () => {
    const v = aggregateStoryVerdict([fs('partly'), fs('partly')], undefined)
    expect(v.key).toBe('partly')
    expect(v.title).toBe('Nothing is fully proven yet')
  })

  it('is not-run only when nothing has a verdict at all', () => {
    expect(aggregateStoryVerdict([fs('not-run'), fs('not-run')], undefined).key).toBe('not-run')
    expect(aggregateStoryVerdict([], undefined).key).toBe('not-run')
  })

  it('demotes an all-proven story to partly when the story itself is unfinished', () => {
    const v = aggregateStoryVerdict([fs('proven'), fs('proven')], '1 of 3 features are unfinished')
    expect(v.key).toBe('partly')
    expect(v.title).toBe(STORY_UNFINISHED_TITLE)
    expect(v.detail).toBe('1 of 3 features are unfinished')
  })

  it('lets a failure win even when the story is unfinished', () => {
    // Incompleteness must not mask a real failure — failure is the harder signal.
    const v = aggregateStoryVerdict([fs('proven'), fs('failed')], 'a feature is unfinished')
    expect(v.key).toBe('failed')
  })

  it('never calls a story proven when a person accepted a feature over the gate', () => {
    const v = aggregateStoryVerdict([fs('proven'), acceptedFs('Checkout')], undefined)
    expect(v.key).toBe('partly')
    expect(v.title).toBe('1 of 2 features proven · 1 accepted by you')
    expect(v.detail).toBe('')
  })

  it('counts every accepted feature in the title and leaves naming them to the ⚠ notice', () => {
    const v = aggregateStoryVerdict([acceptedFs('Checkout'), acceptedFs('Cart')], undefined)
    expect(v.key).toBe('partly')
    expect(v.title).toBe('0 of 2 features proven · 2 accepted by you')
    expect(v.detail).toBe('')
  })

  it('names you and the manager when each accepted a feature', () => {
    const v = aggregateStoryVerdict(
      [fs('proven'), acceptedFs('Checkout', 'you'), acceptedFs('Cart', 'the manager')],
      undefined,
    )
    expect(v.title).toBe('1 of 3 features proven · 2 accepted by you and the manager')
  })

  it('names the manager alone when it accepted every feature, each once', () => {
    const v = aggregateStoryVerdict(
      [acceptedFs('Checkout', 'the manager'), acceptedFs('Cart', 'the manager')],
      undefined,
    )
    expect(v.title).toBe('0 of 2 features proven · 2 accepted by the manager')
  })

  it('reads an acceptance recorded before it was attributed as yours, beside the manager’s', () => {
    const v = aggregateStoryVerdict(
      [acceptedFs('Checkout', 'the manager'), acceptedFs('Cart')],
      undefined,
    )
    expect(v.title).toBe('0 of 2 features proven · 2 accepted by the manager and you')
  })

  it('does not count an accepted feature as one still to prove', () => {
    const v = aggregateStoryVerdict(
      [fs('proven'), acceptedFs('Checkout'), fs('not-run')],
      undefined,
    )
    expect(v.title).toBe('1 of 3 features proven')
    expect(v.detail).toBe('1 still needs proving.')
  })

  it('does not read an accepted feature as one that passed what ran', () => {
    const v = aggregateStoryVerdict([acceptedFs('Checkout'), fs('not-run')], undefined)
    expect(v.key).toBe('partly')
    expect(v.title).toBe('Nothing is proven yet')
    expect(v.detail).toBe('')
  })

  describe('over the story’s own steps', () => {
    const turnedBack = {
      rows: [
        { id: 'tests', label: 'Tests', state: 'unchecked', detail: 'Not run.' },
        { id: 'diff', label: 'Code review', state: 'failed', detail: 'No tests.' },
      ],
      steps: [
        {
          key: 'code-review',
          name: 'Code review',
          word: 'Changes requested',
          line: 'No tests.',
          tone: 'stuck',
          check: 'failed',
        },
      ],
    } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>

    it('says what the story’s own steps found when no feature has a verdict', () => {
      expect(aggregateStoryVerdict([fs('not-run')], undefined, turnedBack)).toMatchObject({
        key: 'failed',
        title: 'Code review: changes requested',
        detail: 'No tests.',
      })
    })

    it('names a failing story-wide check by its label', () => {
      const overall = {
        rows: [{ id: 'build', label: 'Build', state: 'failed', detail: 'tsc exited 2' }],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        key: 'failed',
        title: 'Build failed',
        detail: 'tsc exited 2',
      })
    })

    it('never fails the story over a story-wide flag, naming it apart from what passed', () => {
      const overall = {
        rows: [
          { id: 'tests', label: 'Tests', state: 'passed', detail: '10 passed' },
          { id: 'lint', label: 'Lint', state: 'flagged', detail: 'Exited 1' },
        ],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        key: 'partly',
        title: 'No feature has been verified',
        detail: 'Tests passed story-wide. Lint flagged issues (advisory).',
      })
    })

    it('reads a story-wide check only advisory checks flagged as something that ran', () => {
      const overall = {
        rows: [{ id: 'lint', label: 'Lint', state: 'flagged', detail: 'Exited 1' }],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        key: 'partly',
        detail: 'Lint flagged issues (advisory).',
      })
    })

    it('counts several story-wide failures', () => {
      const overall = {
        rows: [
          { id: 'build', label: 'Build', state: 'failed', detail: 'tsc exited 2' },
          { id: 'tests', label: 'Tests', state: 'failed', detail: '3 failed' },
        ],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        title: '2 story-wide checks failed',
        detail: 'tsc exited 2 · 3 failed',
      })
    })

    it('says a story-wide check did not finish, never that it failed', () => {
      const overall = {
        rows: [
          { id: 'tests', label: 'Tests', state: 'unfinished', detail: '1 file didn’t finish' },
        ],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        key: 'failed',
        title: 'Tests didn’t finish',
        detail: '1 file didn’t finish',
      })
    })

    it('counts story-wide checks that failed and that did not finish apart', () => {
      const overall = {
        rows: [
          { id: 'build', label: 'Build', state: 'failed', detail: 'tsc exited 2' },
          { id: 'tests', label: 'Tests', state: 'unfinished', detail: '1 file didn’t finish' },
        ],
        steps: [],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([], undefined, overall)).toMatchObject({
        title: '1 check failed, 1 didn’t finish',
        detail: 'tsc exited 2 · 1 file didn’t finish',
      })
    })

    it('lets the code review turning the change back outrank proven features', () => {
      expect(aggregateStoryVerdict([fs('proven')], undefined, turnedBack)).toMatchObject({
        key: 'failed',
        word: 'Changes requested',
        title: 'Code review: changes requested',
      })
    })

    it('leaves a verdict the features reached to the features over any other story-wide failure', () => {
      const walkthroughFailed = {
        rows: [{ id: 'walkthrough', label: 'Walkthrough', state: 'failed', detail: 'Gone.' }],
        steps: [
          {
            key: 'walkthrough',
            name: 'Walkthrough',
            word: 'Failed',
            line: 'Gone.',
            tone: 'stuck',
            check: 'failed',
          },
        ],
      } as unknown as Pick<OverallSignoff, 'rows' | 'steps'>
      expect(aggregateStoryVerdict([fs('partly')], undefined, walkthroughFailed).key).toBe('partly')
      expect(aggregateStoryVerdict([fs('proven')], undefined, walkthroughFailed).key).toBe('proven')
    })
  })

  it('lets an unfinished story outrank acceptance, and a failure outrank both', () => {
    expect(aggregateStoryVerdict([acceptedFs('A')], 'a feature is unfinished').title).toBe(
      STORY_UNFINISHED_TITLE,
    )
    expect(aggregateStoryVerdict([acceptedFs('A'), fs('failed')], undefined).key).toBe('failed')
  })
})

// --- buildStorySignoff join/ordering/attribution ---

const run = (over: Partial<StorySignoffRun>): StorySignoffRun =>
  ({ id: 'r', createdAt: 1, ...over }) as StorySignoffRun

/**
 * A claude-code run on an API key as its runner stamps it: billed per token,
 * its one model's row priced at `costUsd`.
 */
const meteredRun = (costUsd: number): Partial<StorySignoffRun> => ({
  cli: { tool: 'claude-code', version: '2.1.258' },
  status: 'succeeded',
  billing: 'metered',
  reportedModel: 'claude-sonnet-5',
  modelUsage: [
    {
      provider: 'anthropic',
      model: 'claude-sonnet-5',
      billing: 'metered',
      inputTokens: 36,
      outputTokens: 6623,
      cacheReadTokens: 1_248_888,
      cacheWriteTokens: 52_624,
      costUsd,
      listCostUsd: costUsd,
    },
  ],
})

const proc = (
  id: string,
  featureId: string | undefined,
  runIds: string[] = [],
): StorySignoffProcessRun =>
  ({
    id,
    featureId,
    ledger: runIds.map((runId) => ({ runRef: { runId } })),
  }) as StorySignoffProcessRun

const ev = (over: Partial<ReviewEvidenceRef>): ReviewEvidenceRef =>
  ({
    id: 'e',
    runId: 'r',
    projectId: 'p',
    kind: 'report',
    path: 'x',
    mediaType: 'text/markdown',
    bytes: 10,
    createdAt: 1,
    ...over,
  }) as ReviewEvidenceRef

const passedVerification = (): RunVerification =>
  ({
    status: 'passed',
    checks: [
      {
        id: 'c1',
        label: 'Unit tests',
        kind: 'tests',
        status: 'passed',
        durationMs: 10,
        summary: '5 passed',
      },
    ],
    uncheckedReason: { kind: 'nothing-declared' },
    startedAt: 1,
    finishedAt: 2,
  }) as RunVerification

const features = [
  { id: 'f1', title: 'One' },
  { id: 'f2', title: 'Two' },
]

describe('buildStorySignoff', () => {
  it('keeps access records from the story run and the runs under it', () => {
    const signoff = buildStorySignoff({
      features,
      storyRunId: 'story',
      processRuns: [
        {
          id: 'story',
          ledger: [],
          accessRecords: [
            {
              who: 'person',
              what: 'sign-off',
              targetProjectId: 'thefactory-ui',
              tool: 'sign-off',
              why: 'You approved it.',
              at: 40,
            },
          ],
        } as unknown as StorySignoffProcessRun,
        {
          id: 'feature',
          featureId: 'f1',
          parentRunId: 'story',
          ledger: [],
          accessRecords: [
            {
              who: 'agent',
              what: 'cross-project read',
              targetProjectId: 'thefactory-backend',
              tool: 'readPaths',
              why: 'Reads are allowed across projects.',
              at: 10,
            },
          ],
        } as unknown as StorySignoffProcessRun,
        {
          id: 'other',
          ledger: [],
          accessRecords: [
            {
              who: 'agent',
              what: 'cross-project read',
              targetProjectId: 'elsewhere',
              tool: 'listProjects',
              why: 'Not this run.',
              at: 1,
            },
          ],
        } as unknown as StorySignoffProcessRun,
      ],
      cliRuns: [],
      evidence: [],
    })
    expect(signoff.accessRecords?.map((record) => record.tool)).toEqual(['readPaths', 'sign-off'])
  })

  it('carries the points to try and the targets left out from the story run and its features, never another run', () => {
    const plan = {
      steps: [
        { id: 'checks', kind: 'check' },
        { id: 'verify', kind: 'agent', agentType: 'verifier' },
      ],
      loops: [],
    }
    const brk = {
      source: 'checks',
      checks: ['Unit tests'],
      files: ['Tests/A.swift'],
      baseRef: 'main',
      headline: 'x',
    }
    const leftOut = {
      id: 'c1',
      stepId: 'checks',
      iteration: 1,
      status: 'done',
      outcome: 'failed',
      startedAt: 1,
      preExistingBreak: brk,
      override: { choice: 'continue', at: 2 },
    }
    const carriedOn = {
      id: 'v1',
      stepId: 'verify',
      iteration: 1,
      status: 'done',
      outcome: 'unchecked',
      startedAt: 3,
      proof: {
        pairs: [{ beforeId: 'b', afterId: 'a', subject: 'Tile', counted: true }],
        newScreenIds: [],
        recordingIds: [],
        outcome: 'unchecked',
        notShown: ['Push'],
      },
      override: { choice: 'continue', at: 4 },
    }
    const signoff = buildStorySignoff({
      features,
      storyRunId: 'story',
      processRuns: [
        { id: 'story', plan, ledger: [leftOut] } as unknown as StorySignoffProcessRun,
        {
          id: 'feature',
          featureId: 'f1',
          parentRunId: 'story',
          plan,
          ledger: [carriedOn],
        } as unknown as StorySignoffProcessRun,
        { id: 'other', plan, ledger: [leftOut, carriedOn] } as unknown as StorySignoffProcessRun,
      ],
      cliRuns: [],
      evidence: [],
    })
    expect(signoff.carried?.tryThese?.groups.map((g) => [g.key, g.points])).toEqual([
      ['feature:v1', ['Push']],
    ])
    expect(signoff.carried?.leftOut?.rows.map((r) => r.key)).toEqual(['story:c1'])
  })

  it('carries nothing when no process run scopes the story', () => {
    expect(
      buildStorySignoff({ features, processRuns: [], cliRuns: [], evidence: [] }).carried,
    ).toBeUndefined()
  })

  it('attributes a run to its feature via the child process run id', () => {
    const signoff = buildStorySignoff({
      features,
      processRuns: [proc('pr1', 'f1'), proc('pr2', 'f2')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1' }), run({ id: 'rb', processRunId: 'pr2' })],
      evidence: [],
    })
    expect(signoff.features.map((f) => f.featureId)).toEqual(['f1', 'f2'])
    expect(signoff.features.find((f) => f.featureId === 'f1')?.runId).toBe('ra')
    expect(signoff.features.find((f) => f.featureId === 'f2')?.runId).toBe('rb')
  })

  it('falls back to the ledger runRef when a run carries no processRunId', () => {
    // A different attribution SHAPE: the link is on the ledger, not the run.
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1', ['ra'])],
      cliRuns: [run({ id: 'ra' })],
      evidence: [],
    })
    expect(signoff.features).toHaveLength(1)
    expect(signoff.features[0].runId).toBe('ra')
  })

  it('orders features as the story lists them and drops features that produced no run', () => {
    const signoff = buildStorySignoff({
      features: [
        { id: 'f1', title: 'One' },
        { id: 'f2', title: 'Two' },
        { id: 'f3', title: 'Three' },
      ],
      processRuns: [proc('pr1', 'f1'), proc('pr3', 'f3')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1' }), run({ id: 'rc', processRunId: 'pr3' })],
      evidence: [],
    })
    expect(signoff.features.map((f) => f.featureId)).toEqual(['f1', 'f3'])
    expect(signoff.digest.total).toBe(2)
  })

  it('picks the latest DECIDED run when a feature has several', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [
        // A later run with no verdict must NOT beat an earlier decided one only
        // when neither is decided; here the decided remedy run is also latest.
        run({ id: 'first', processRunId: 'pr1', createdAt: 1, verification: passedVerification() }),
        run({
          id: 'remedy',
          processRunId: 'pr1',
          createdAt: 3,
          verification: passedVerification(),
        }),
        run({ id: 'stray', processRunId: 'pr1', createdAt: 2 }),
      ],
      evidence: [],
    })
    expect(signoff.features[0].runId).toBe('remedy')
    expect(signoff.features[0].verified).toBe(true)
  })

  it('sums cost and duration across features, and drops a label when nothing recorded', () => {
    const withCost = buildStorySignoff({
      features,
      processRuns: [proc('pr1', 'f1'), proc('pr2', 'f2')],
      cliRuns: [
        run({ id: 'ra', processRunId: 'pr1', ...meteredRun(0.25), durationMs: 1000 }),
        run({ id: 'rb', processRunId: 'pr2', ...meteredRun(0.75), durationMs: 2000 }),
      ],
      evidence: [],
    })
    expect(withCost.facts.costLabel).toBe('$1.00')
    expect(withCost.facts.durationLabel).toBeDefined()

    const noCost = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1' })],
      evidence: [],
    })
    expect(noCost.facts.costLabel).toBeUndefined()
    expect(noCost.facts.durationLabel).toBeUndefined()
  })

  it('feeds each feature only its OWN evidence into the chips', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1', verification: passedVerification() })],
      // A report filed for f1, and one for a different feature that must not leak in.
      evidence: [
        ev({ id: 'own', runId: 'ra', featureId: 'f1', kind: 'report' }),
        ev({ id: 'other', runId: 'ra', featureId: 'f2', kind: 'report' }),
      ],
    })
    const report = signoff.features[0].rows.find((r) => r.id === 'report')
    expect(report?.state).toBe('passed')
    expect(report?.detail).toContain('report')
  })
})

describe('buildStorySignoff — chips ignore a filing a fresh retry replaced', () => {
  const replaced = {
    supersededBy: { processRunId: 'run-2', entryId: 'entry-2', stepId: 'checks' },
  } as Partial<ReviewEvidenceRef>

  const featureSignoff = (evidence: ReviewEvidenceRef[]) =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1' })],
      evidence,
    })

  const chip = (signoff: ReturnType<typeof featureSignoff>, id: string) =>
    signoff.features[0]?.rows.find((row) => row.id === id)

  const shot = (id: string, over: Partial<ReviewEvidenceRef> = {}) =>
    ev({
      id,
      runId: 'ra',
      featureId: 'f1',
      kind: 'screenshot',
      mediaType: 'image/png',
      ...over,
    })
  const recording = (id: string, over: Partial<ReviewEvidenceRef> = {}) =>
    ev({
      id,
      runId: 'ra',
      featureId: 'f1',
      kind: 'recording',
      mediaType: 'video/mp4',
      ...over,
    })
  const report = (id: string, over: Partial<ReviewEvidenceRef> = {}) =>
    ev({ id, runId: 'ra', featureId: 'f1', kind: 'report', ...over })

  it('does not pass Screens, Walkthrough or Report on a replaced filing alone', () => {
    const signoff = featureSignoff([
      shot('old-shot', replaced),
      recording('old-rec', replaced),
      report('old-report', replaced),
    ])
    expect(chip(signoff, 'screens')?.state).not.toBe('passed')
    expect(chip(signoff, 'walkthrough')?.state).not.toBe('passed')
    expect(chip(signoff, 'report')?.state).not.toBe('passed')
  })

  it('counts a current filing and leaves the replaced one out of the chip', () => {
    const signoff = featureSignoff([
      shot('old-shot', replaced),
      shot('shot'),
      recording('old-rec', replaced),
      recording('rec'),
      report('old-report', replaced),
      report('report'),
    ])
    expect(chip(signoff, 'screens')).toMatchObject({
      state: 'passed',
      detail: '1 screenshot captured',
    })
    expect(chip(signoff, 'walkthrough')).toMatchObject({
      state: 'passed',
      detail: '1 recording captured',
    })
    expect(chip(signoff, 'report')).toMatchObject({
      state: 'passed',
      detail: 'A report was written',
    })
  })

  const wide = (evidence: ReviewEvidenceRef[]) =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [],
      cliRuns: [run({ id: 'ra', createdAt: 1 })],
      evidence,
    })

  it('counts only a current story-wide recording toward the Walkthrough chip', () => {
    const signoff = wide([
      ev({
        id: 'old',
        runId: 'ra',
        kind: 'recording',
        mediaType: 'video/mp4',
        ...replaced,
      }),
      ev({ id: 'now', runId: 'ra', kind: 'recording', mediaType: 'video/mp4' }),
    ])
    expect(signoff.overall?.rows.find((row) => row.id === 'walkthrough')).toMatchObject({
      state: 'passed',
      detail: '1 recording captured',
    })
  })

  it('does not pass the story-wide Walkthrough chip when every recording was replaced', () => {
    const signoff = wide([
      ev({
        id: 'old',
        runId: 'ra',
        kind: 'recording',
        mediaType: 'video/mp4',
        ...replaced,
      }),
    ])
    expect(signoff.overall?.rows.find((row) => row.id === 'walkthrough')?.state).not.toBe('passed')
  })
})

// --- agents, the Overall section, and the digest line ---

/** A process run that carries a plan (roles) AND ledger (run↔step) attribution. */
const procRoles = (
  id: string,
  featureId: string | undefined,
  entries: Array<{ stepId: string; runId: string }>,
  steps: Array<{ id: string; agentType?: string }>,
): StorySignoffProcessRun =>
  ({
    id,
    featureId,
    plan: { steps },
    ledger: entries.map((e) => ({ stepId: e.stepId, runRef: { runId: e.runId } })),
  }) as unknown as StorySignoffProcessRun

const check = (
  over: Partial<VerificationCheckResult> & Pick<VerificationCheckResult, 'id' | 'kind' | 'status'>,
): VerificationCheckResult =>
  ({ label: over.id, durationMs: 0, summary: '', ...over }) as VerificationCheckResult

const verifWith = (checks: VerificationCheckResult[]): RunVerification =>
  ({ status: 'passed', checks, startedAt: 1, finishedAt: 2 }) as RunVerification

describe('buildStorySignoff — agents', () => {
  it('names the agents that ran a feature — developer and verifier, latest run per role', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [
        procRoles(
          'pr1',
          'f1',
          // A fix loop: two developer attempts around one verify.
          [
            { stepId: 'implement', runId: 'dev1' },
            { stepId: 'verify', runId: 'ver1' },
            { stepId: 'implement', runId: 'dev2' },
          ],
          [
            { id: 'implement', agentType: 'developer' },
            { id: 'verify', agentType: 'verifier' },
          ],
        ),
      ],
      cliRuns: [
        run({ id: 'dev1', processRunId: 'pr1', createdAt: 1, modelId: 'gpt-5-codex' }),
        run({
          id: 'ver1',
          processRunId: 'pr1',
          createdAt: 2,
          modelId: 'claude-sonnet-5',
          verification: passedVerification(),
        }),
        run({ id: 'dev2', processRunId: 'pr1', createdAt: 3, modelId: 'gpt-5-codex-2' }),
      ],
      evidence: [],
    })
    const agents = signoff.features[0].agents
    // developer FIRST, then verifier — the order work happens in.
    expect(agents.map((a) => a.role)).toEqual(['developer', 'verifier'])
    // The LATEST developer run's model, not the first attempt's.
    expect(agents.find((a) => a.role === 'developer')?.model.model).toBe('gpt-5-codex-2')
    expect(agents.find((a) => a.role === 'verifier')?.model.model).toBe('claude-sonnet-5')
  })

  it('names the code reviewer that read a feature, between its developer and verifier', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [
        procRoles(
          'pr1',
          'f1',
          [
            { stepId: 'implement', runId: 'dev1' },
            { stepId: 'code-review', runId: 'cr1' },
            { stepId: 'verify', runId: 'ver1' },
          ],
          [
            { id: 'implement', agentType: 'developer' },
            { id: 'code-review', kind: 'judge' },
            { id: 'verify', agentType: 'verifier' },
          ] as Array<{ id: string; agentType?: string }>,
        ),
      ],
      cliRuns: [
        run({ id: 'dev1', processRunId: 'pr1', createdAt: 1, modelId: 'dev-model' }),
        run({ id: 'ver1', processRunId: 'pr1', createdAt: 3, modelId: 'ver-model' }),
        run({ id: 'cr1', processRunId: 'pr1', createdAt: 2, modelId: 'review-model' }),
      ],
      evidence: [],
    })
    expect(signoff.features[0].agents.map((a) => [a.role, a.model.model])).toEqual([
      ['developer', 'dev-model'],
      ['code reviewer', 'review-model'],
      ['verifier', 'ver-model'],
    ])
  })

  it('leaves agents empty when the process run carries no plan (no role to read)', () => {
    // A DIFFERENT shape: attribution present, roles absent.
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1', ['ra'])],
      cliRuns: [run({ id: 'ra', modelId: 'x' })],
      evidence: [],
    })
    expect(signoff.features[0].agents).toEqual([])
  })
})

describe('buildStorySignoff — the Overall section', () => {
  it('aggregates the story-wide checks across features, keeping the latest per check id', () => {
    const signoff = buildStorySignoff({
      features: [
        { id: 'f1', title: 'One' },
        { id: 'f2', title: 'Two' },
      ],
      processRuns: [proc('pr1', 'f1'), proc('pr2', 'f2')],
      cliRuns: [
        run({
          id: 'ra',
          processRunId: 'pr1',
          createdAt: 1,
          verification: verifWith([check({ id: 'unit', kind: 'tests', status: 'passed' })]),
        }),
        run({
          id: 'rb',
          processRunId: 'pr2',
          createdAt: 2,
          verification: verifWith([
            check({ id: 'unit', kind: 'tests', status: 'passed' }),
            check({ id: 'tsc', kind: 'compile', status: 'passed' }),
          ]),
        }),
      ],
      evidence: [],
    })
    const overall = signoff.overall
    expect(overall).toBeDefined()
    // Story-wide capabilities ONLY — a feature-scoped screens/report chip never
    // belongs to the Overall.
    const overallIds = new Set(overall?.rows.map((r) => r.id))
    expect(overallIds.has('screens')).toBe(false)
    expect(overallIds.has('report')).toBe(false)
    expect(overall?.rows.find((r) => r.id === 'tests')?.state).toBe('passed')
    expect(overall?.rows.find((r) => r.id === 'types')?.state).toBe('passed')
    expect(overall?.statusLine).toEqual({ tone: 'done', label: 'All green' })
  })

  it('heads the Overall as failed when a story-wide check failed', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [
        run({
          id: 'ra',
          processRunId: 'pr1',
          createdAt: 1,
          verification: verifWith([check({ id: 'unit', kind: 'tests', status: 'failed' })]),
        }),
      ],
      evidence: [],
    })
    expect(signoff.overall?.statusLine).toEqual({ tone: 'stuck', label: 'Checks failed' })
    expect(signoff.overall?.rows.find((r) => r.id === 'tests')?.state).toBe('failed')
  })

  const advisoryLint = (over: Partial<VerificationCheckResult> = {}) =>
    check({
      id: 'lint',
      kind: 'command',
      category: 'lint',
      status: 'failed',
      summary: 'Exited 1',
      optional: true,
      ...over,
    })
  const overallOf = (checks: VerificationCheckResult[]) =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [
        run({ id: 'ra', processRunId: 'pr1', createdAt: 1, verification: verifWith(checks) }),
      ],
      evidence: [],
    }).overall

  it('keeps the Overall green over a story-wide check only advisory checks flagged', () => {
    const overall = overallOf([
      check({ id: 'unit', kind: 'tests', status: 'passed' }),
      advisoryLint(),
    ])
    expect(overall?.statusLine).toEqual({ tone: 'done', label: 'All green' })
    expect(overall?.rows.find((r) => r.id === 'lint')).toMatchObject({
      state: 'flagged',
      tone: 'warning',
    })
    expect(overall?.verification?.status).toBe('passed')
  })

  it('heads the Overall as failed when a blocking failure sits beside the advisory one', () => {
    const overall = overallOf([
      check({ id: 'unit', kind: 'tests', status: 'passed' }),
      advisoryLint(),
      advisoryLint({ id: 'lint:strict', optional: false }),
    ])
    expect(overall?.statusLine).toEqual({ tone: 'stuck', label: 'Checks failed' })
    expect(overall?.rows.find((r) => r.id === 'lint')?.state).toBe('failed')
    expect(overall?.verification?.status).toBe('failed')
  })

  it('never heads a feature as failed over a check only advisory checks flagged', () => {
    const feature = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1', ['ra'])],
      cliRuns: [
        run({
          id: 'ra',
          verification: verifWith([
            check({ id: 'unit', kind: 'tests', status: 'passed' }),
            advisoryLint(),
          ]),
        }),
      ],
      evidence: [],
    }).features[0]
    expect(feature.verdict.key).not.toBe('failed')
    expect(feature.statusLine.label).not.toBe('Checks failed')
    expect(feature.verdict.detail).toContain('Lint flagged issues (advisory).')
  })

  it('routes a story-scoped run and walkthrough to the Overall, not to any feature', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [
        { ...proc('pr1', 'f1'), parentRunId: 'root' },
        // The root story run that launched the overall walkthrough capture.
        procRoles(
          'root',
          undefined,
          [{ stepId: 'walkthrough', runId: 'wt' }],
          [{ id: 'walkthrough', agentType: 'verifier' }],
        ),
      ],
      cliRuns: [
        run({
          id: 'ra',
          processRunId: 'pr1',
          createdAt: 1,
          ...meteredRun(0.1),
          durationMs: 1000,
          verification: passedVerification(),
        }),
        run({
          id: 'wt',
          processRunId: 'root',
          createdAt: 2,
          ...meteredRun(0.05),
          durationMs: 500,
        }),
      ],
      evidence: [ev({ id: 'rec', runId: 'wt', featureId: undefined, kind: 'recording' })],
    })
    // The story-scoped run is not a feature section.
    expect(signoff.features).toHaveLength(1)
    expect(signoff.features[0].runId).toBe('ra')
    // Overall facts = the story-scoped run only; head total spans both.
    expect(signoff.overall?.facts.costLabel).toBe('$0.05')
    expect(signoff.facts.costLabel).toBe('$0.15')
    // Its agent is read from the root run's plan role.
    expect(signoff.overall?.agents.some((a) => a.role === 'verifier')).toBe(true)
  })
})

describe("buildStorySignoff — time and cost are the pipeline's", () => {
  const MIN = 60_000
  const plan = (steps: Array<{ id: string; kind: string }>) =>
    ({
      steps: steps.map((s) => ({ ...s, name: s.id })),
      loops: [],
    }) as unknown as ProcessRun['plan']
  const totals = (over: Record<string, unknown>): NonNullable<ProcessRun['totals']> =>
    ({ workMs: 0, ticking: false, at: 0, steps: {}, ...over }) as unknown as NonNullable<
      ProcessRun['totals']
    >

  const featureStep = (id: string, featureId: string) => ({
    id,
    kind: 'process',
    subject: { kind: 'feature', id: featureId, title: featureId },
  })

  const root = {
    id: 'root',
    startedAt: 0,
    ledger: [],
    plan: plan([
      featureStep('features:f1', 'f1'),
      { id: 'walkthrough', kind: 'capture' },
      { id: 'sign-off', kind: 'gate' },
    ]),
    totals: totals({
      workMs: 53 * MIN,
      costUsd: 0.19,
      unpricedTokens: 65_400_000,
      steps: {
        'features:f1': { workMs: 47 * MIN, unpricedTokens: 65_400_000, attempts: [] },
        walkthrough: { workMs: 6 * MIN, costUsd: 0.19, attempts: [] },
        'sign-off': { workMs: 0, attempts: [] },
      },
    }),
  } as unknown as StorySignoffProcessRun
  const child = (
    id: string,
    workMs: number,
    startedAt: number,
    parentRunId = 'root',
    featureId = 'f1',
  ) =>
    ({
      id,
      featureId,
      parentRunId,
      startedAt,
      ledger: [],
      plan: plan([{ id: 'implement', kind: 'agent' }]),
      totals: totals({ workMs, unpricedTokens: 32_700_000 }),
    }) as StorySignoffProcessRun

  const signoff = () =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [root, child('old', 3 * MIN, 1), child('pr1', 44 * MIN, 2)],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1', ...meteredRun(30.25), durationMs: 9 * MIN })],
      evidence: [ev({ id: 'rec', runId: 'ra', featureId: undefined, kind: 'recording' })],
      storyRunId: 'root',
    })

  it('heads the story with its latest feature runs and its own steps — the charge on the chip, unpriced tokens in its details', () => {
    expect(signoff().facts).toEqual({
      durationLabel: '50m 00s',
      costLabel: '$0.19',
      cost: { costUsd: 0.19, unpricedTokens: 32_700_000 },
    })
  })

  it('gives a feature relaunched under one story run its newest run alone, never a CLI guess', () => {
    expect(signoff().features[0].facts).toEqual({
      durationLabel: '44m 00s',
      costLabel: '$?',
      cost: { unpricedTokens: 32_700_000 },
    })
  })

  it('breaks the same work down by step for the report, the gate and nested steps left out', () => {
    const stepped = {
      ...child('pr1', 44 * MIN, 2),
      totals: totals({
        workMs: 44 * MIN,
        steps: { implement: { workMs: 44 * MIN, attempts: [] } },
      }),
    } as StorySignoffProcessRun
    const work = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [root, child('old', 3 * MIN, 1), stepped],
      cliRuns: [],
      evidence: [],
      storyRunId: 'root',
    }).work
    expect(work?.steps.map((s) => [s.label, s.workMs / MIN])).toEqual([
      ['implement', 44],
      ['walkthrough', 6],
    ])
    expect(work?.workMs).toBe(50 * MIN)
  })

  it("gives the Overall the story's own steps, never its features", () => {
    expect(signoff().overall?.facts).toEqual({
      durationLabel: '6m 00s',
      costLabel: '$0.19',
      cost: { costUsd: 0.19 },
    })
  })

  describe('where the time went', () => {
    const split = (thinking: number, tools: number, system: number) => ({
      thinkingMs: thinking * MIN,
      toolMs: tools * MIN,
      systemMs: system * MIN,
      otherMs: 0,
      runningMs: 0,
      waitingMs: 0,
      tools: [{ name: 'mobileTestBuildApp', calls: 2, ms: tools * MIN }],
    })
    const timedRoot = {
      ...root,
      totals: totals({
        workMs: 53 * MIN,
        steps: {
          'features:f1': { workMs: 47 * MIN, time: split(20, 20, 7), attempts: [] },
          walkthrough: { workMs: 6 * MIN, time: split(1, 4, 1), attempts: [] },
          'sign-off': {
            workMs: 0,
            time: { ...split(0, 0, 0), tools: [], waitingMs: 30 * MIN },
            attempts: [],
          },
        },
      }),
    } as unknown as StorySignoffProcessRun
    const timedFeature = {
      ...child('pr1', 44 * MIN, 2),
      totals: totals({ workMs: 44 * MIN, time: split(20, 20, 4) }),
    } as StorySignoffProcessRun
    const timed = () =>
      buildStorySignoff({
        features: [{ id: 'f1', title: 'One' }],
        processRuns: [timedRoot, timedFeature],
        cliRuns: [run({ id: 'ra', processRunId: 'pr1', durationMs: 9 * MIN })],
        evidence: [],
        storyRunId: 'root',
      })

    it("splits the Overall's own steps, its gate's wait beside the total", () => {
      expect(timed().overall?.facts.timeDetails).toEqual({
        total: '6m 00s',
        rows: [
          expect.objectContaining({ key: 'thinking', value: '1m 00s', share: '17%' }),
          expect.objectContaining({ key: 'tools', value: '4m 00s', share: '67%' }),
          expect.objectContaining({ key: 'system', value: '1m 00s', share: '17%' }),
        ],
        tools: [{ label: 'mobileTestBuildApp ×2', value: '4m 00s' }],
        waiting: '30m 00s',
      })
    })

    it("splits a feature by its run's own breakdown", () => {
      expect(timed().features[0].facts.timeDetails?.rows.map((r) => r.value)).toEqual([
        '20m 00s',
        '20m 00s',
        '4m 00s',
      ])
    })

    it("adds the head's scopes together, their tools merged", () => {
      const head = timed().facts.timeDetails
      expect(head?.total).toBe('50m 00s')
      expect(head?.tools).toEqual([{ label: 'mobileTestBuildApp ×4', value: '24m 00s' }])
    })
  })

  describe('a story relaunched as a second root', () => {
    const rootRun = (
      id: string,
      startedAt: number,
      f1: number,
      walkthrough: number,
      cost: number,
    ) =>
      ({
        id,
        startedAt,
        ledger: [],
        plan: plan([
          featureStep(`${id}:f1`, 'f1'),
          featureStep(`${id}:f2`, 'f2'),
          { id: 'walkthrough', kind: 'capture' },
        ]),
        totals: totals({
          workMs: (f1 + walkthrough) * MIN,
          costUsd: cost,
          steps: {
            [`${id}:f1`]: { workMs: f1 * MIN, costUsd: cost, attempts: [] },
            walkthrough: { workMs: walkthrough * MIN, attempts: [] },
          },
        }),
      }) as unknown as StorySignoffProcessRun

    const relaunched = () =>
      buildStorySignoff({
        features: [
          { id: 'f1', title: 'One' },
          { id: 'f2', title: 'Two' },
        ],
        processRuns: [
          rootRun('r2', 200, 1, 2, 1),
          child('c2', 1 * MIN, 200, 'r2'),
          rootRun('r1', 100, 50, 10, 20),
          child('c1', 50 * MIN, 100, 'r1'),
          { ...child('c-f2', 0, 100, 'r1', 'f2'), totals: undefined },
        ],
        cliRuns: [
          run({ id: 'd1', processRunId: 'c1' }),
          run({ id: 'd2', processRunId: 'c2' }),
          run({ id: 'd3', processRunId: 'c-f2', ...meteredRun(2.5), durationMs: 4 * MIN }),
        ],
        evidence: [ev({ id: 'rec', runId: 'd2', featureId: undefined, kind: 'recording' })],
        storyRunId: 'r2',
      })

    it('heads the story with the latest root, never the one before it', () => {
      expect(relaunched().facts).toEqual({
        durationLabel: '3m 00s',
        costLabel: '$?',
        cost: { unpricedTokens: 32_700_000 },
      })
    })

    it('gives a feature the run of it under the latest root only', () => {
      const f1 = relaunched().features.find((f) => f.featureId === 'f1')
      expect(f1?.facts).toEqual({
        durationLabel: '1m 00s',
        costLabel: '$?',
        cost: { unpricedTokens: 32_700_000 },
      })
    })

    it('leaves a feature its latest run did not measure without numbers rather than a CLI guess', () => {
      const f2 = relaunched().features.find((f) => f.featureId === 'f2')
      expect(f2?.facts).toEqual({ durationLabel: undefined, costLabel: undefined })
    })

    it("gives the Overall the latest root's own steps", () => {
      expect(relaunched().overall?.facts).toEqual({
        durationLabel: '2m 00s',
        costLabel: undefined,
      })
    })
  })

  it('counts a root that is itself one feature’s run wholly to that feature, never the Overall', () => {
    const standalone = { ...child('solo', 7 * MIN, 1), parentRunId: undefined }
    const story = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [standalone],
      cliRuns: [run({ id: 'ra', processRunId: 'solo' })],
      evidence: [ev({ id: 'rec', runId: 'ra', featureId: undefined, kind: 'recording' })],
    })
    expect(story.features[0].facts).toEqual({
      durationLabel: '7m 00s',
      costLabel: '$?',
      cost: { unpricedTokens: 32_700_000 },
    })
    expect(story.facts.durationLabel).toBe('7m 00s')
    expect(story.overall?.facts).toEqual({ durationLabel: undefined, costLabel: undefined })
  })
})

describe('buildStorySignoff — cost details', () => {
  const MIN = 60_000
  const composer = (input: number) => ({
    provider: 'cursor',
    model: 'composer-2.5',
    label: 'Composer 2.5',
    billing: 'subscription' as const,
    inputTokens: input,
    outputTokens: 860,
    cacheReadTokens: 8016,
    cacheWriteTokens: 0,
    costUsd: 0,
    listCostUsd: 0.0066657,
  })

  it('opens a subscription story with its charge unknown, its features merged per model in the details', () => {
    const signoff = buildStorySignoff({
      features: [
        { id: 'f1', title: 'One' },
        { id: 'f2', title: 'Two' },
      ],
      processRuns: [proc('pr1', 'f1'), proc('pr2', 'f2')],
      cliRuns: [
        run({
          id: 'ra',
          processRunId: 'pr1',
          createdAt: 1,
          durationMs: 2 * MIN,
          billing: 'subscription',
          modelUsage: [composer(5825)],
        }),
        run({
          id: 'rb',
          processRunId: 'pr2',
          createdAt: 2,
          durationMs: MIN,
          billing: 'subscription',
          modelUsage: [composer(1000)],
        }),
      ],
      evidence: [],
    })
    expect(signoff.facts.costLabel).toBe('$?')
    expect(signoff.facts.cost).toMatchObject({
      costUsd: 0,
      includedTokens: 14_701 + 9_876,
      listCostUsd: 0.0133314,
      byModel: [{ model: 'composer-2.5', inputTokens: 6825, billing: 'subscription' }],
    })
  })

  it('sums what every run was charged, its known charges included when another of its models has no price', () => {
    const haiku = {
      provider: 'anthropic',
      model: 'claude-haiku-9',
      billing: 'metered' as const,
      inputTokens: 1200,
      outputTokens: 300,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
    }
    const mixed = meteredRun(5)
    const codex = {
      provider: 'openai',
      model: 'gpt-5.5',
      billing: 'metered' as const,
      inputTokens: 40_120,
      outputTokens: 3_010,
      cacheReadTokens: 88_064,
      cacheWriteTokens: 0,
      costUsd: 1,
      listCostUsd: 1,
    }
    const signoff = buildStorySignoff({
      features: [
        { id: 'f1', title: 'One' },
        { id: 'f2', title: 'Two' },
      ],
      processRuns: [proc('pr1', 'f1'), proc('pr2', 'f2')],
      cliRuns: [
        run({
          id: 'ra',
          processRunId: 'pr1',
          ...mixed,
          modelUsage: [...(mixed.modelUsage ?? []), haiku],
        }),
        run({
          id: 'rb',
          processRunId: 'pr2',
          createdAt: 2,
          cli: { tool: 'codex', version: '0.130.0' },
          billing: 'metered',
          modelUsage: [codex],
        }),
      ],
      evidence: [],
    })
    const view = costDetailsView(signoff.facts.cost)
    expect(signoff.facts.costLabel).toBe('$6.00')
    expect(view?.summary[0]).toEqual({ label: 'Charged', value: '$6.00' })
    expect(view?.rows.map((r) => [r.model, r.charged])).toEqual([
      ['claude-sonnet-5', '$5.00'],
      ['claude-haiku-9', 'Unknown'],
      ['gpt-5.5', '$1.00'],
    ])
  })

  it('keeps the pipeline totals to their cost, never the step bookkeeping beside it', () => {
    const measured = {
      id: 'root',
      featureId: 'f1',
      ledger: [],
      plan: { steps: [], loops: [] },
      totals: {
        workMs: 5 * MIN,
        ticking: false,
        at: 0,
        costUsd: 0,
        includedTokens: 14_701,
        byModel: [composer(5825)],
        steps: {},
      },
    } as unknown as StorySignoffProcessRun
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [measured],
      cliRuns: [run({ id: 'ra', processRunId: 'root' })],
      evidence: [],
    })
    expect(signoff.facts.cost).toEqual({
      costUsd: 0,
      includedTokens: 14_701,
      byModel: [composer(5825)],
    })
  })
})

describe('buildStorySignoff — the head', () => {
  const featurePlan = {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
    ],
    loops: [],
  }
  const gatedRun = (id: string, featureId: string, outcome: string): StorySignoffProcessRun =>
    ({
      id,
      featureId,
      parentRunId: 'root',
      plan: featurePlan,
      ledger: [
        {
          id: `${id}-i`,
          stepId: 'implement',
          iteration: 1,
          status: 'done',
          outcome: 'passed',
          runRef: { runId: `${id}-dev` },
          startedAt: 0,
          endedAt: 5,
        },
        {
          id: `${id}-v`,
          stepId: 'verify',
          iteration: 1,
          status: 'done',
          outcome,
          summary: outcome === 'passed' ? 'The change shows.' : 'No pair shows the change.',
          startedAt: 10,
          endedAt: 15,
        },
      ],
    }) as unknown as StorySignoffProcessRun
  const story = (outcomes: Array<[string, string]>, storyIncomplete?: string) =>
    buildStorySignoff({
      features,
      processRuns: outcomes.map(([featureId, outcome]) =>
        gatedRun(`pr-${featureId}`, featureId, outcome),
      ),
      cliRuns: outcomes.map(([featureId]) =>
        run({ id: `pr-${featureId}-dev`, processRunId: `pr-${featureId}` }),
      ),
      evidence: [],
      ...(storyIncomplete ? { storyIncomplete } : {}),
    })

  it('tallies the proven features beside the verdict, and explains a story that is not proven', () => {
    const signoff = story([
      ['f1', 'passed'],
      ['f2', 'failed'],
    ])
    expect(signoff.verdict.key).toBe('failed')
    expect(signoff.digest.tally).toEqual({ label: '1/2', title: '1 of 2 features proven' })
    expect(signoff.headline).toEqual({ title: '1 of 2 features failed', detail: 'Two' })
  })

  it('says nothing beside a clean all-proven verdict that its tally does not already say', () => {
    const signoff = story([
      ['f1', 'passed'],
      ['f2', 'passed'],
    ])
    expect(signoff.verdict.key).toBe('proven')
    expect(signoff.digest.tally).toEqual({ label: '2/2', title: '2 of 2 features proven' })
    expect(signoff.headline).toBeUndefined()
  })

  it('explains an all-proven story that is still unfinished', () => {
    const signoff = story([['f1', 'passed']], '1 of 2 features are unfinished')
    expect(signoff.digest.tally).toEqual({ label: '1/1', title: '1 of 1 feature proven' })
    expect(signoff.headline).toEqual({
      title: STORY_UNFINISHED_TITLE,
      detail: '1 of 2 features are unfinished',
    })
  })

  it('leaves the follow-ups a review filed out of the verdict and its tally', () => {
    const signoff = buildStorySignoff({
      features: [...features, { id: 'f3', title: 'Three', followUp: 'code-review' }],
      processRuns: [gatedRun('pr-f1', 'f1', 'passed'), gatedRun('pr-f3', 'f3', 'failed')],
      cliRuns: [
        run({ id: 'pr-f1-dev', processRunId: 'pr-f1' }),
        run({ id: 'pr-f3-dev', processRunId: 'pr-f3' }),
      ],
      evidence: [],
    })
    expect(signoff.features.map((f) => f.featureId)).toEqual(['f1', 'f3'])
    expect(signoff.verdict.key).toBe('proven')
    expect(signoff.digest.total).toBe(1)
    expect(signoff.digest.failed).toBe(0)
    expect(signoff.digest.tally).toEqual({ label: '1/1', title: '1 of 1 feature proven' })
  })

  it('carries when each feature’s run started', () => {
    const started = (r: StorySignoffProcessRun, startedAt: number) =>
      ({ ...r, startedAt }) as StorySignoffProcessRun
    const signoff = buildStorySignoff({
      features,
      processRuns: [
        started(gatedRun('pr-f1', 'f1', 'passed'), 300),
        started(gatedRun('pr-f2', 'f2', 'passed'), 100),
      ],
      cliRuns: [
        run({ id: 'pr-f1-dev', processRunId: 'pr-f1' }),
        run({ id: 'pr-f2-dev', processRunId: 'pr-f2' }),
      ],
      evidence: [],
    })
    expect(signoff.features.map((f) => [f.featureId, f.startedAt])).toEqual([
      ['f1', 300],
      ['f2', 100],
    ])
  })

  it('has no tally before any feature ran', () => {
    const signoff = buildStorySignoff({ features, processRuns: [], cliRuns: [], evidence: [] })
    expect(signoff.digest.tally).toBeUndefined()
    expect(signoff.headline?.title).toBe(signoff.verdict.title)
  })
})

describe('buildStorySignoff — the accepted verify attempt', () => {
  const plan = {
    steps: [
      { id: 'implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', kind: 'agent', agentType: 'verifier' },
    ],
    loops: [],
  }
  const child = (
    id: string,
    featureId: string | undefined,
    ledger: Record<string, unknown>[],
  ): StorySignoffProcessRun =>
    ({
      id,
      featureId,
      plan,
      ledger: ledger.map((e) => ({ iteration: 1, status: 'done', ...e })),
    }) as unknown as StorySignoffProcessRun
  const dryProof = { mode: 'dry', pairs: [], newScreenIds: ['a-new'], recordingIds: [] }

  it('carries the attempt each feature was accepted on, read from its own child run', () => {
    const signoff = buildStorySignoff({
      features,
      processRuns: [
        child('pr1', 'f1', [
          { id: 'i1', stepId: 'implement', runRef: { runId: 'dev1' }, startedAt: 0, endedAt: 5 },
          { id: 'v1', stepId: 'verify', outcome: 'failed', startedAt: 10, endedAt: 15 },
          {
            id: 'v2',
            stepId: 'verify',
            outcome: 'passed',
            startedAt: 20,
            endedAt: 25,
            proof: dryProof,
          },
        ]),
        child('pr2', 'f2', [
          { id: 'i2', stepId: 'implement', runRef: { runId: 'dev2' }, startedAt: 0, endedAt: 5 },
          { id: 'v3', stepId: 'verify', outcome: 'failed', startedAt: 30, endedAt: 35 },
        ]),
        child('root', undefined, [
          { id: 'v-root', stepId: 'verify', outcome: 'passed', startedAt: 99 },
        ]),
      ],
      cliRuns: [run({ id: 'dev1', processRunId: 'pr1' }), run({ id: 'dev2', processRunId: 'pr2' })],
      evidence: [],
    })
    const f1 = signoff.features.find((f) => f.featureId === 'f1')
    const f2 = signoff.features.find((f) => f.featureId === 'f2')
    expect(f1?.verify?.entry.id).toBe('v2')
    expect(f1?.verify?.entry.proof?.mode).toBe('dry')
    expect(f1?.verify?.review).toEqual({
      reviewedRunId: 'dev1',
      filedSince: 20,
      filedUntil: 25,
    })
    expect([f1?.verify?.attempt, f1?.verify?.total]).toEqual([2, 2])
    expect(f2?.verify?.entry.id).toBe('v3')
    expect(f2?.verify?.entry.outcome).toBe('failed')
  })

  const gated = (
    verifyEntry: Record<string, unknown>,
    verification?: RunVerification,
  ): FeatureSignoff =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [
        child('pr1', 'f1', [
          { id: 'i1', stepId: 'implement', runRef: { runId: 'dev1' }, startedAt: 0, endedAt: 5 },
          { id: 'v1', stepId: 'verify', startedAt: 10, endedAt: 15, ...verifyEntry },
        ]),
      ],
      cliRuns: [
        run({ id: 'dev1', processRunId: 'pr1', ...(verification ? { verification } : {}) }),
      ],
      evidence: [],
    }).features[0]

  const failingChecks = verifWith([
    check({ id: 'lint', kind: 'command', status: 'failed', summary: '3 lint errors' }),
    check({ id: 'unit', kind: 'tests', status: 'passed', summary: '10 passed' }),
  ])

  it('heads a feature with the verify gate’s pass, even over a failing check it still lists', () => {
    const f = gated(
      { outcome: 'passed', proof: dryProof, summary: '1 new screen the change adds.' },
      failingChecks,
    )
    expect(f.statusLine).toEqual({ tone: 'done', label: 'Verify passed' })
    expect(f.verdict.key).toBe('proven')
    expect(f.verdict.detail).toBe('1 new screen the change adds.')
    expect(f.standing).toBe('passed')
    expect(f.rows.some((r) => r.state === 'failed')).toBe(true)
  })

  it('heads a feature with the verify gate’s failure, even over checks that all passed', () => {
    const f = gated(
      { outcome: 'failed', summary: 'No pair shows the change.' },
      passedVerification(),
    )
    expect(f.statusLine).toEqual({ tone: 'stuck', label: 'Verify failed' })
    expect(f.verdict.key).toBe('failed')
    expect(f.verdict.detail).toBe('No pair shows the change.')
  })

  it('never reads an unconfirmed proof as a failure', () => {
    const f = gated(
      { outcome: 'unchecked', summary: 'The reviewer did not say whether it ran on live data.' },
      passedVerification(),
    )
    expect(f.statusLine.tone).toBe('review')
    expect(f.verdict.key).toBe('partly')
    expect(f.verdict.detail).toBe('The reviewer did not say whether it ran on live data.')
  })

  it('heads a feature a person accepted over the gate as accepted by them, saying what the gate said', () => {
    const f = gated({
      outcome: 'failed',
      summary: 'No pair shows the change.',
      override: { choice: 'continue', at: 20 },
    })
    expect(f.statusLine).toEqual({ tone: 'review', label: 'Accepted by you' })
    expect(f.standing).toBe('accepted')
    expect(f.verdict.key).toBe('partly')
    expect(f.verdict.title).toBe('Accepted by you')
    expect(f.verdict.detail).toBe('The gate did not pass it: No pair shows the change.')
  })

  it('reads a verify still running as not yet verified', () => {
    const f = gated({ status: 'running', endedAt: undefined })
    expect(f.statusLine).toEqual({ tone: 'review', label: 'Verifying…' })
    expect(f.verdict.key).toBe('not-run')
    expect(f.standing).toBe('running')
  })

  it('heads a feature no verify gate judged by its checks, and says so', () => {
    const fromChecks = (verification: RunVerification | undefined) =>
      buildStorySignoff({
        features: [{ id: 'f1', title: 'One' }],
        processRuns: [proc('pr1', 'f1', ['ra'])],
        cliRuns: [run({ id: 'ra', ...(verification ? { verification } : {}) })],
        evidence: [],
      }).features[0]
    expect(fromChecks(failingChecks).statusLine).toEqual({ tone: 'stuck', label: 'Checks failed' })
    expect(fromChecks(passedVerification()).statusLine).toEqual({
      tone: 'review',
      label: 'Partly checked',
    })
    expect(fromChecks(undefined).statusLine).toEqual({ tone: 'review', label: 'Not verified' })
    expect(fromChecks(undefined).standing).toBeUndefined()
  })

  it('carries a feature’s gate outcome into the story verdict', () => {
    const story = (outcome: string, override?: Record<string, unknown>) =>
      buildStorySignoff({
        features: [{ id: 'f1', title: 'One' }],
        processRuns: [
          child('pr1', 'f1', [
            { id: 'i1', stepId: 'implement', runRef: { runId: 'dev1' }, startedAt: 0, endedAt: 5 },
            { id: 'v1', stepId: 'verify', outcome, startedAt: 10, endedAt: 15, ...override },
          ]),
        ],
        cliRuns: [run({ id: 'dev1', processRunId: 'pr1', verification: failingChecks })],
        evidence: [],
      })
    expect(story('passed').verdict.key).toBe('proven')
    expect(story('unchecked', { override: { choice: 'approve', at: 20 } }).verdict.title).toBe(
      '0 of 1 feature proven · 1 accepted by you',
    )
    expect(story('passed').digest.tally?.label).toBe('1/1')
    expect(story('unchecked', { override: { choice: 'approve', at: 20 } }).digest).toMatchObject({
      accepted: 1,
      proven: 0,
      tally: { label: '0/1' },
    })
    expect(story('unchecked', { override: { choice: 'approve', at: 20 } }).headline).toEqual({
      title: '0 of 1 feature proven · 1 accepted by you',
      detail: undefined,
    })
  })

  it('has no accepted attempt for a feature whose runs never verified', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1', ['ra'])],
      cliRuns: [run({ id: 'ra' })],
      evidence: [],
    })
    expect(signoff.features[0].verify).toBeUndefined()
  })
})

describe('buildStorySignoff — the latest run of each feature', () => {
  const MIN = 60_000
  const DAY = 24 * 60 * MIN
  const featurePlan = {
    steps: [
      { id: 'implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', kind: 'agent', agentType: 'verifier' },
      { id: 'report', kind: 'report' },
    ],
    loops: [],
  }
  const rootPlan = (featureIds: string[]) => ({
    steps: [
      ...featureIds.map((id) => ({
        id: `features:${id}`,
        kind: 'process',
        subject: { kind: 'feature', id, title: id },
      })),
      { id: 'walkthrough', kind: 'capture' },
      { id: 'sign-off', kind: 'gate' },
    ],
    loops: [],
  })
  const totals = (workMs: number, costUsd: number, steps: Record<string, number> = {}) => ({
    workMs,
    costUsd,
    ticking: false,
    at: 0,
    steps: Object.fromEntries(
      Object.entries(steps).map(([id, ms]) => [id, { workMs: ms, attempts: [] }]),
    ),
  })
  const entry = (over: Record<string, unknown>) => ({ iteration: 1, status: 'done', ...over })
  const dev = (id: string, runId: string, startedAt: number) =>
    entry({
      id,
      stepId: 'implement',
      outcome: 'passed',
      runRef: { runId },
      startedAt,
      endedAt: startedAt + 5 * MIN,
    })
  const verifyEntry = (id: string, runId: string, outcome: string, startedAt: number) =>
    entry({
      id,
      stepId: 'verify',
      outcome,
      runRef: { runId },
      startedAt,
      endedAt: startedAt + 5 * MIN,
      summary: outcome === 'passed' ? 'The change shows.' : 'Old tooling could not build.',
    })

  const T_OLD = 1_790_000_000_000
  const T_NEW = T_OLD + 4 * DAY

  const oldRoot = {
    id: 'root-old',
    startedAt: T_OLD,
    plan: rootPlan(['f1', 'f2']),
    ledger: [
      entry({ id: 'e-f1-old', stepId: 'features:f1', childRunId: 'f1-old', startedAt: T_OLD }),
      entry({ id: 'e-f2-old', stepId: 'features:f2', childRunId: 'f2-old', startedAt: T_OLD }),
      entry({
        id: 'e-wt-old',
        stepId: 'walkthrough',
        runRef: { runId: 'wt-old' },
        startedAt: T_OLD + 60 * MIN,
      }),
    ],
    totals: totals(170 * MIN, 9, {
      'features:f1': 150 * MIN,
      'features:f2': 10 * MIN,
      walkthrough: 10 * MIN,
    }),
  } as unknown as StorySignoffProcessRun
  const oldF1 = {
    id: 'f1-old',
    featureId: 'f1',
    parentRunId: 'root-old',
    startedAt: T_OLD,
    plan: featurePlan,
    ledger: [0, 1, 2, 3, 4].flatMap((i) => [
      dev(`i-old-${i}`, `dev-old-${i}`, T_OLD + i * 20 * MIN),
      verifyEntry(`v-old-${i}`, `ver-old-${i}`, 'failed', T_OLD + i * 20 * MIN + 10 * MIN),
    ]),
    totals: totals(150 * MIN, 8),
  } as unknown as StorySignoffProcessRun
  const oldF2 = {
    id: 'f2-old',
    featureId: 'f2',
    parentRunId: 'root-old',
    startedAt: T_OLD + 2 * DAY,
    plan: featurePlan,
    ledger: [
      dev('i-f2', 'dev-f2', T_OLD + 2 * DAY),
      verifyEntry('v-f2', 'ver-f2', 'passed', T_OLD + 2 * DAY + 10 * MIN),
    ],
    totals: totals(10 * MIN, 0.5),
  } as unknown as StorySignoffProcessRun
  const newRoot = {
    id: 'root-new',
    startedAt: T_NEW,
    plan: rootPlan(['f1']),
    ledger: [
      entry({ id: 'e-f1-new', stepId: 'features:f1', childRunId: 'f1-new', startedAt: T_NEW }),
      entry({
        id: 'e-wt-new',
        stepId: 'walkthrough',
        runRef: { runId: 'wt-new' },
        startedAt: T_NEW + 23 * MIN,
      }),
      entry({ id: 'e-gate', stepId: 'sign-off', status: 'running', startedAt: T_NEW + 27 * MIN }),
    ],
    totals: totals(27 * MIN, 1.5, { 'features:f1': 23 * MIN, walkthrough: 4 * MIN }),
  } as unknown as StorySignoffProcessRun
  const newF1 = {
    id: 'f1-new',
    featureId: 'f1',
    parentRunId: 'root-new',
    startedAt: T_NEW,
    plan: featurePlan,
    ledger: [
      dev('i-new', 'dev-new', T_NEW),
      verifyEntry('v-new', 'ver-new', 'passed', T_NEW + 10 * MIN),
    ],
    totals: totals(23 * MIN, 1.25),
  } as unknown as StorySignoffProcessRun

  const lintFailed = verifWith([check({ id: 'lint', kind: 'command', status: 'failed' })])
  const unitPassed = verifWith([check({ id: 'unit', kind: 'tests', status: 'passed' })])
  const oldCliRuns = [0, 1, 2, 3, 4].flatMap((i) => [
    run({
      id: `dev-old-${i}`,
      processRunId: 'f1-old',
      createdAt: T_OLD + i * 20 * MIN,
      modelId: 'old-dev-model',
    }),
    run({
      id: `ver-old-${i}`,
      processRunId: 'f1-old',
      createdAt: T_OLD + i * 20 * MIN + 10 * MIN,
      modelId: 'old-verifier-model',
      verification: lintFailed,
    }),
  ])
  const cliRuns = [
    ...oldCliRuns,
    run({ id: 'dev-f2', processRunId: 'f2-old', createdAt: T_OLD + 2 * DAY }),
    run({
      id: 'ver-f2',
      processRunId: 'f2-old',
      createdAt: T_OLD + 2 * DAY + 10 * MIN,
      verification: unitPassed,
    }),
    run({ id: 'dev-new', processRunId: 'f1-new', createdAt: T_NEW, modelId: 'new-dev-model' }),
    run({
      id: 'ver-new',
      processRunId: 'f1-new',
      createdAt: T_NEW + 10 * MIN,
      modelId: 'new-verifier-model',
      verification: unitPassed,
    }),
  ]
  const evidence = [
    ev({ id: 'old-report', runId: 'dev-old-4', featureId: 'f1', kind: 'report', createdAt: T_OLD }),
    ev({
      id: 'old-shot',
      runId: 'dev-old-4',
      featureId: 'f1',
      kind: 'screenshot',
      createdAt: T_OLD,
    }),
    ev({ id: 'old-walkthrough', runId: 'wt-old', kind: 'recording', createdAt: T_OLD }),
    ev({ id: 'new-report', runId: 'dev-new', featureId: 'f1', kind: 'report', createdAt: T_NEW }),
    ev({ id: 'new-walkthrough', runId: 'wt-new', kind: 'recording', createdAt: T_NEW }),
    ev({ id: 'f2-report', runId: 'dev-f2', featureId: 'f2', kind: 'report', createdAt: T_OLD }),
    ev({ id: 'hand-filed', runId: 'manual-chat', featureId: 'f1', kind: 'report' }),
  ]
  const processRuns = [oldRoot, oldF1, oldF2, newRoot, newF1]

  const signoff = (storyRunId?: string) =>
    buildStorySignoff({
      features: [
        { id: 'f1', title: 'One' },
        { id: 'f2', title: 'Two' },
      ],
      processRuns,
      cliRuns,
      evidence,
      ...(storyRunId ? { storyRunId } : {}),
    })
  const f1Of = (s: ReturnType<typeof signoff>) => s.features.find((f) => f.featureId === 'f1')

  it('shows only the verify attempts of the feature run under the story run being signed off', () => {
    const verify = f1Of(signoff('root-new'))?.verify
    expect(verify?.entry.id).toBe('v-new')
    expect([verify?.attempt, verify?.total]).toEqual([1, 1])
  })

  it('reads the feature from the story run it is handed, not merely the newest', () => {
    const verify = f1Of(signoff('root-old'))?.verify
    expect(verify?.entry.id).toBe('v-old-4')
    expect([verify?.attempt, verify?.total]).toEqual([5, 5])
  })

  it('falls back to the newest run of a feature the story run did not run', () => {
    const f2 = signoff('root-new').features.find((f) => f.featureId === 'f2')
    expect(f2?.verify?.entry.id).toBe('v-f2')
    expect(f2?.runId).toBe('ver-f2')
  })

  it('takes the newest story run and its features when none is named', () => {
    expect(f1Of(signoff())?.verify?.entry.id).toBe('v-new')
  })

  it("gives a feature its latest run's time, cost, record and agents only", () => {
    const f1 = f1Of(signoff('root-new'))
    expect(f1?.facts.durationLabel).toBe('23m 00s')
    expect(f1?.facts.costLabel).toBe('$1.25')
    expect(f1?.runId).toBe('ver-new')
    expect(f1?.agents.map((a) => a.model.model)).toEqual(['new-dev-model', 'new-verifier-model'])
  })

  it('builds the story verdict, digest and Overall from the latest runs only', () => {
    const s = signoff('root-new')
    expect(s.verdict.key).toBe('proven')
    expect(s.digest.tally).toEqual({ label: '2/2', title: '2 of 2 features proven' })
    expect(s.overall?.statusLine).toEqual({ tone: 'done', label: 'All green' })
    expect(s.overall?.rows.find((r) => r.id === 'lint')?.state).not.toBe('failed')
  })

  it("heads the story with its latest runs' totals, and the Overall with the story run's own steps", () => {
    const s = signoff('root-new')
    expect(s.overall?.facts.durationLabel).toBe('4m 00s')
    expect(s.facts.durationLabel).toBe('37m 00s')
    expect(s.facts.costLabel).toBe('$1.75')
  })

  it('keeps to the evidence the latest runs filed', () => {
    const shown = signoffEvidence(
      signoff('root-new'),
      evidence.map((ref) => ({ ref })),
    ).map((t) => t.ref.id)
    expect(shown).toEqual(['new-report', 'new-walkthrough', 'f2-report'])
  })

  it('keeps what the process runs themselves filed, with no agent run behind it', () => {
    const own = [
      ev({ id: 'new-documents', runId: 'root-new', kind: 'report', createdAt: T_NEW }),
      ev({ id: 'old-documents', runId: 'root-old', kind: 'report', createdAt: T_OLD }),
    ]
    const shown = signoffEvidence(
      signoff('root-new'),
      own.map((ref) => ({ ref })),
    ).map((t) => t.ref.id)
    expect(shown).toEqual(['new-documents'])
  })

  it('shows every filing when no process run scopes the story', () => {
    const cliOnly = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [],
      cliRuns: [run({ id: 'ra' })],
      evidence,
    })
    expect(
      signoffEvidence(
        cliOnly,
        evidence.map((ref) => ({ ref })),
      ).length,
    ).toBe(evidence.length)
  })
})

describe('signoffLoadStatus', () => {
  it('waits for the runs, the story and the evidence before the sign-off says anything', () => {
    expect(signoffLoadStatus({ runs: 'loading', stories: 'loaded', evidence: 'loaded' })).toBe(
      'loading',
    )
    expect(signoffLoadStatus({ runs: 'loaded', stories: 'loading', evidence: 'loaded' })).toBe(
      'loading',
    )
    expect(signoffLoadStatus({ runs: 'loaded', stories: 'loaded', evidence: 'loading' })).toBe(
      'loading',
    )
    expect(signoffLoadStatus({ runs: 'loaded', stories: 'loaded', evidence: 'loaded' })).toBe(
      'ready',
    )
  })

  it('fails when the runs or the story could not be read, since nothing can be computed', () => {
    expect(signoffLoadStatus({ runs: 'failed', stories: 'loaded', evidence: 'loading' })).toBe(
      'failed',
    )
    expect(signoffLoadStatus({ runs: 'loading', stories: 'failed', evidence: 'loaded' })).toBe(
      'failed',
    )
  })

  it('still signs off when only the evidence failed — each capture says it could not load', () => {
    expect(signoffLoadStatus({ runs: 'loaded', stories: 'loaded', evidence: 'failed' })).toBe(
      'ready',
    )
  })
})

describe('buildStorySignoff — the Overall of a story run that filed nothing story-wide', () => {
  const MIN = 60_000
  const T_OLD = 1_789_981_925_588
  const T_NEW = 1_790_347_372_871
  const SKIPPED = 'The walkthrough filed no recording, so it was skipped.'
  const featurePlan = {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
      { id: 'report', name: 'Report', kind: 'report' },
    ],
    loops: [],
  }
  const rootPlan = {
    steps: [
      {
        id: 'features:f1',
        name: 'Bundled fonts drive the Compose UI',
        kind: 'process',
        subject: { kind: 'feature', id: 'f1', title: 'Bundled fonts drive the Compose UI' },
      },
      {
        id: 'features:f2',
        name: 'WebView HTML uses the bundled fonts',
        kind: 'process',
        subject: { kind: 'feature', id: 'f2', title: 'WebView HTML uses the bundled fonts' },
      },
      { id: 'walkthrough', name: 'Walkthrough', kind: 'capture' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [],
  }
  const walkthroughEntry = (over: Record<string, unknown>) => ({
    id: 'e-wt',
    stepId: 'walkthrough',
    iteration: 1,
    status: 'done',
    runRef: { runId: 'wt-new', runner: 'api' },
    startedAt: T_NEW + 120 * MIN,
    ...over,
  })
  const storyRun = (walkthrough: Record<string, unknown> | undefined) =>
    ({
      id: 'root-new',
      startedAt: T_NEW,
      plan: rootPlan,
      ledger: [
        {
          id: 'e-f1',
          stepId: 'features:f1',
          iteration: 1,
          status: 'done',
          childRunId: 'f1-new',
          outcome: 'passed',
          startedAt: T_NEW,
        },
        {
          id: 'e-f2',
          stepId: 'features:f2',
          iteration: 1,
          status: 'done',
          childRunId: 'f2-new',
          outcome: 'passed',
          startedAt: T_NEW + 60 * MIN,
        },
        ...(walkthrough ? [walkthroughEntry(walkthrough)] : []),
        { id: 'e-gate', stepId: 'sign-off', iteration: 1, status: 'running', startedAt: T_NEW },
      ],
    }) as unknown as StorySignoffProcessRun
  const oldRoot = {
    id: 'root-old',
    startedAt: T_OLD,
    plan: rootPlan,
    ledger: [
      {
        id: 'e-old-wt',
        stepId: 'walkthrough',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        runRef: { runId: 'wt-old' },
        startedAt: T_OLD,
      },
    ],
  } as unknown as StorySignoffProcessRun
  const child = (id: string, featureId: string, dev: string, ver: string, at: number) =>
    ({
      id,
      featureId,
      parentRunId: 'root-new',
      startedAt: at,
      plan: featurePlan,
      ledger: [
        {
          id: `${id}-i`,
          stepId: 'implement',
          iteration: 1,
          status: 'done',
          outcome: 'passed',
          runRef: { runId: dev, runner: 'cli' },
          startedAt: at,
          endedAt: at + 20 * MIN,
        },
        {
          id: `${id}-v`,
          stepId: 'verify',
          iteration: 1,
          status: 'done',
          outcome: 'passed',
          summary: '1 before/after pair shows the change, approved by the reviewer.',
          runRef: { runId: ver, runner: 'cli' },
          review: { reviewedRunId: dev, filedSince: at + 20 * MIN, filedUntil: at + 40 * MIN },
          startedAt: at + 20 * MIN,
          endedAt: at + 40 * MIN,
        },
      ],
    }) as unknown as StorySignoffProcessRun
  const nothingDeclared = {
    status: 'unchecked',
    checks: [],
    uncheckedReason: {
      kind: 'nothing-declared',
      summary: 'This project declares no verification checks.',
    },
    startedAt: T_NEW,
    finishedAt: T_NEW,
  } as unknown as RunVerification
  const cliRuns = [
    run({ id: 'dev-1', processRunId: 'f1-new', createdAt: T_NEW, verification: nothingDeclared }),
    run({ id: 'ver-1', processRunId: 'f1-new', createdAt: T_NEW + 20 * MIN }),
    run({
      id: 'dev-2',
      processRunId: 'f2-new',
      createdAt: T_NEW + 60 * MIN,
      verification: nothingDeclared,
    }),
    run({ id: 'ver-2', processRunId: 'f2-new', createdAt: T_NEW + 80 * MIN }),
    run({ id: 'old-verifier', createdAt: T_OLD }),
  ]
  const evidence = [
    ev({ id: 'f1-shot', runId: 'dev-1', featureId: 'f1', kind: 'screenshot', createdAt: T_NEW }),
    ev({ id: 'f1-report', runId: 'dev-1', featureId: 'f1', kind: 'report', createdAt: T_NEW }),
    ev({ id: 'f2-report', runId: 'dev-2', featureId: 'f2', kind: 'report', createdAt: T_NEW }),
    ev({ id: 'old-wide-shot', runId: 'wt-old', featureId: '', kind: 'screenshot' }),
    ev({ id: 'old-wide-report', runId: 'wt-old', featureId: '', kind: 'report' }),
    ev({ id: 'older-wide-report', runId: 'old-verifier', kind: 'report', createdAt: T_OLD }),
  ]
  const signoffOf = (walkthrough: Record<string, unknown> | undefined, extra = evidence) =>
    buildStorySignoff({
      features: [
        { id: 'f1', title: 'Bundled fonts drive the Compose UI' },
        { id: 'f2', title: 'WebView HTML uses the bundled fonts' },
      ],
      processRuns: [
        oldRoot,
        storyRun(walkthrough),
        child('f1-new', 'f1', 'dev-1', 'ver-1', T_NEW),
        child('f2-new', 'f2', 'dev-2', 'ver-2', T_NEW + 60 * MIN),
      ],
      storyRunId: 'root-new',
      cliRuns,
      evidence: extra,
    })

  it('keeps what a walkthrough recorded before it waited on the person, beside what its continuation recorded', () => {
    const root = storyRun({
      id: 'e-wt-2',
      continues: 'e-wt-1',
      outcome: 'passed',
      runRef: { runId: 'wt-2', runner: 'cli' },
    }) as unknown as { ledger: unknown[] }
    root.ledger.splice(2, 0, {
      id: 'e-wt-1',
      stepId: 'walkthrough',
      iteration: 1,
      status: 'done',
      outcome: 'waiting',
      runRef: { runId: 'wt-1', runner: 'cli' },
      ask: {
        kind: 'blocker',
        agent: 'capture',
        title: 'The capture agent is blocked',
        detail: 'x',
      },
      startedAt: T_NEW + 100 * MIN,
    })
    const recordings = [
      ev({
        id: 'before-ask',
        runId: 'wt-1',
        storyId: 's',
        kind: 'recording',
        mediaType: 'video/mp4',
        createdAt: T_NEW + 101 * MIN,
      }),
      ev({
        id: 'after-answer',
        runId: 'wt-2',
        storyId: 's',
        kind: 'recording',
        mediaType: 'video/mp4',
        createdAt: T_NEW + 130 * MIN,
      }),
    ]
    const signoff = buildStorySignoff({
      features: [
        { id: 'f1', title: 'Bundled fonts drive the Compose UI' },
        { id: 'f2', title: 'WebView HTML uses the bundled fonts' },
      ],
      processRuns: [
        oldRoot,
        root as unknown as StorySignoffProcessRun,
        child('f1-new', 'f1', 'dev-1', 'ver-1', T_NEW),
        child('f2-new', 'f2', 'dev-2', 'ver-2', T_NEW + 60 * MIN),
      ],
      storyRunId: 'root-new',
      cliRuns,
      evidence: [...evidence, ...recordings],
    })
    const overall = signoffSections(signoff, recordings.map(toEvidenceTile)).get('')
    expect((overall?.recordings ?? []).map((t) => t.ref.id).sort()).toEqual([
      'after-answer',
      'before-ask',
    ])
  })

  it('keeps the Overall with its story-wide checks, none of which ran', () => {
    const overall = signoffOf({ outcome: 'skipped', summary: SKIPPED }).overall
    expect(overall).toBeDefined()
    expect(overall?.rows.map((r) => r.id)).toEqual(
      expect.arrayContaining(['tests', 'types', 'build', 'walkthrough']),
    )
    expect(overall?.rows.every((r) => r.state !== 'passed' && r.state !== 'failed')).toBe(true)
    expect(overall?.statusLine).toEqual({ tone: 'review', label: 'Not checked' })
  })

  it('says why the walkthrough was skipped', () => {
    expect(signoffOf({ outcome: 'skipped', summary: SKIPPED }).overall?.steps).toEqual([
      {
        key: 'walkthrough',
        name: 'Walkthrough',
        word: 'Skipped',
        line: SKIPPED,
        tone: 'review',
        check: 'unchecked',
      },
    ])
  })

  it('names how the walkthrough ended, toned by it', () => {
    expect(
      signoffOf({ outcome: 'passed', summary: 'Recorded one walkthrough.' }).overall?.steps,
    ).toEqual([
      {
        key: 'walkthrough',
        name: 'Walkthrough',
        word: 'Recorded',
        line: undefined,
        tone: 'done',
        check: 'passed',
      },
    ])
    expect(signoffOf({ outcome: 'errored' }).overall?.steps).toEqual([
      {
        key: 'walkthrough',
        name: 'Walkthrough',
        word: 'Errored',
        line: undefined,
        tone: 'stuck',
        check: 'unchecked',
      },
    ])
    expect(
      signoffOf({ outcome: 'failed', summary: 'The device went away.' }).overall?.steps,
    ).toEqual([
      {
        key: 'walkthrough',
        name: 'Walkthrough',
        word: 'Failed',
        line: 'The device went away.',
        tone: 'stuck',
        check: 'failed',
      },
    ])
    expect(signoffOf({ status: 'running' }).overall?.steps).toEqual([
      {
        key: 'walkthrough',
        name: 'Walkthrough',
        word: 'Running',
        line: undefined,
        tone: 'review',
        check: 'unchecked',
      },
    ])
  })

  it('reads the walkthrough from its latest attempt', () => {
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [
        {
          ...storyRun(undefined),
          ledger: [
            walkthroughEntry({ id: 'wt-1', outcome: 'errored', summary: 'The device went away.' }),
            walkthroughEntry({ id: 'wt-2', iteration: 2, outcome: 'skipped', summary: SKIPPED }),
          ],
        } as unknown as StorySignoffProcessRun,
      ],
      storyRunId: 'root-new',
      cliRuns: [],
      evidence: [],
    })
    expect(s.overall?.steps.map((l) => [l.word, l.line])).toEqual([['Skipped', SKIPPED]])
  })

  it('keeps the Overall before the walkthrough has run, with nothing to say about it', () => {
    const overall = signoffOf(undefined).overall
    expect(overall).toBeDefined()
    expect(overall?.steps).toEqual([])
    expect(overall?.rows.find((r) => r.id === 'walkthrough')).toMatchObject({
      state: 'unchecked',
      detail: 'Has not run yet.',
    })
  })

  it('never shows an earlier story run’s story-wide filings as this run’s', () => {
    const s = signoffOf({ outcome: 'skipped', summary: SKIPPED })
    const shown = signoffEvidence(
      s,
      evidence.map((ref) => ({ ref })),
    ).map((t) => t.ref.id)
    expect(shown).toEqual(['f1-shot', 'f1-report', 'f2-report'])
  })

  it('shows a story-wide report the current story run filed', () => {
    const own = ev({ id: 'own-wide-report', runId: 'wt-new', kind: 'report', createdAt: T_NEW })
    const s = signoffOf({ outcome: 'passed' }, [...evidence, own])
    expect(
      signoffEvidence(
        s,
        [...evidence, own].map((ref) => ({ ref })),
      )
        .filter((t) => !t.ref.featureId)
        .map((t) => t.ref.id),
    ).toEqual(['own-wide-report'])
  })

  it('heads the story with its tally alone when every feature is proven', () => {
    const s = signoffOf({ outcome: 'skipped', summary: SKIPPED })
    expect(s.verdict.key).toBe('proven')
    expect(s.digest.tally).toEqual({ label: '2/2', title: '2 of 2 features proven' })
    expect(s.headline).toBeUndefined()
  })
})

describe('buildStorySignoff — the Overall without a story run', () => {
  it('is absent when nothing story-wide ran or was filed', () => {
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1')],
      cliRuns: [run({ id: 'ra', processRunId: 'pr1', createdAt: 1 })],
      evidence: [ev({ id: 'x', runId: 'ra', featureId: 'f1' })],
    })
    expect(s.overall).toBeUndefined()
  })

  it('heads a story-wide section nothing checked as not checked, never all green', () => {
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [],
      cliRuns: [run({ id: 'ra', createdAt: 1 })],
      evidence: [ev({ id: 'x', runId: 'ra', featureId: undefined, kind: 'report' })],
    })
    expect(s.overall?.statusLine).toEqual({ tone: 'review', label: 'Not checked' })
    expect(s.overall?.steps).toEqual([])
  })
})

describe('buildStorySignoff — the story’s code review and final report', () => {
  const MIN = 60_000
  const T = 1_790_347_372_871
  const REASON = 'The fonts are never loaded on Android.'
  const featurePlan = {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'report', name: 'Report', kind: 'report' },
    ],
    loops: [],
  }
  const rootPlan = {
    steps: [
      {
        id: 'features:f1',
        name: 'Fonts',
        kind: 'process',
        subject: { kind: 'feature', id: 'f1', title: 'Fonts' },
      },
      { id: 'walkthrough', name: 'Walkthrough', kind: 'capture' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'report', name: 'Report', kind: 'report' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [],
  }
  type Entry = Record<string, unknown>
  const step = (stepId: string, runId: string, over: Entry = {}): Entry => ({
    id: `e-${stepId}-${runId}`,
    stepId,
    iteration: 1,
    status: 'done',
    runRef: { runId, runner: 'cli' },
    startedAt: T + 60 * MIN,
    ...over,
  })
  const root = (entries: Entry[], stepIds?: readonly string[]) =>
    ({
      id: 'root',
      startedAt: T,
      plan: stepIds
        ? { ...rootPlan, steps: rootPlan.steps.filter((st) => stepIds.includes(st.id)) }
        : rootPlan,
      ledger: [
        {
          id: 'e-f1',
          stepId: 'features:f1',
          iteration: 1,
          status: 'done',
          childRunId: 'f1-run',
          outcome: 'passed',
          startedAt: T,
        },
        ...entries,
        { id: 'e-gate', stepId: 'sign-off', iteration: 1, status: 'running', startedAt: T },
      ],
    }) as unknown as StorySignoffProcessRun
  const child = (entries: Entry[] = []) =>
    ({
      id: 'f1-run',
      featureId: 'f1',
      parentRunId: 'root',
      startedAt: T,
      plan: featurePlan,
      ledger: [
        step('implement', 'dev', { outcome: 'passed', startedAt: T }),
        step('verify', 'ver', {
          outcome: 'passed',
          review: { reviewedRunId: 'dev', filedSince: T, filedUntil: T + 20 * MIN },
          startedAt: T + 10 * MIN,
        }),
        ...entries,
      ],
    }) as unknown as StorySignoffProcessRun
  const codeReview = (over: Partial<ReviewEvidenceRef>) =>
    ev({
      id: 'cr',
      runId: 'cr-run',
      kind: 'report',
      approach: CODE_REVIEW_APPROACH,
      label: 'Code review',
      createdAt: T + 70 * MIN,
      ...over,
    })
  const signoffOf = (
    rootEntries: Entry[],
    evidence: ReviewEvidenceRef[],
    opts: { childEntries?: Entry[]; devDiffReview?: boolean; rootSteps?: readonly string[] } = {},
  ) =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'Fonts' }],
      processRuns: [root(rootEntries, opts.rootSteps), child(opts.childEntries)],
      storyRunId: 'root',
      cliRuns: [
        run({
          id: 'dev',
          processRunId: 'f1-run',
          createdAt: T,
          ...(opts.devDiffReview
            ? { diffReview: { by: 'reviewer-agent', at: T }, verification: passedVerification() }
            : {}),
        }),
        run({ id: 'ver', processRunId: 'f1-run', createdAt: T + 10 * MIN }),
        run({ id: 'cr-run', processRunId: 'root', createdAt: T + 60 * MIN }),
      ],
      evidence,
    })
  const overallDiff = (s: ReturnType<typeof signoffOf>) =>
    s.overall?.rows.find((r) => r.id === 'diff')

  const lineOf = (s: ReturnType<typeof signoffOf>, key: string) =>
    s.overall?.steps.find((l) => l.key === key)

  describe('the Overall’s summary of the story’s own steps', () => {
    it('says a code review is still running', () => {
      expect(
        lineOf(
          signoffOf([step('code-review', 'cr-run', { status: 'running' })], []),
          'code-review',
        ),
      ).toEqual({
        key: 'code-review',
        name: 'Code review',
        word: 'Running',
        line: undefined,
        tone: 'review',
        check: 'unchecked',
      })
    })

    it('says the verdict the ledger kept, never that its step passed', () => {
      const s = signoffOf(
        [
          step('code-review', 'cr-run', {
            outcome: 'passed',
            summary: `Code review: changes requested — ${REASON}`,
            review: { verdict: 'changes-requested', reason: REASON },
          }),
        ],
        [],
      )
      expect(lineOf(s, 'code-review')).toEqual({
        key: 'code-review',
        name: 'Code review',
        word: 'Changes requested',
        line: REASON,
        tone: 'stuck',
        check: 'failed',
      })
    })

    it.each([
      ['approved', 'Approved', 'done', 'passed'],
      ['changes requested', 'Changes requested', 'stuck', 'failed'],
      ['rejected', 'Rejected', 'stuck', 'failed'],
    ] as const)(
      'reads a legacy entry’s verdict from its summary: %s',
      (said, word, tone, check) => {
        const s = signoffOf(
          [
            step('code-review', 'cr-run', {
              outcome: 'passed',
              summary: `Code review: ${said} — ${REASON}`,
            }),
          ],
          [],
        )
        expect(lineOf(s, 'code-review')).toMatchObject({ word, line: REASON, tone, check })
      },
    )

    it('reads a legacy verdict that gave no reason', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed', summary: 'Code review: approved' })],
        [],
      )
      expect(lineOf(s, 'code-review')).toMatchObject({
        word: 'Approved',
        line: undefined,
        check: 'passed',
      })
    })

    it('lets the ledger’s verdict outrank a finding the backend can no longer vouch for', () => {
      const s = signoffOf(
        [
          step('code-review', 'cr-run', {
            outcome: 'passed',
            review: { verdict: 'changes-requested', reason: REASON },
          }),
        ],
        [
          codeReview({
            unvouchedReason: 'The backend restarted since this was filed.',
          } as Partial<ReviewEvidenceRef>),
        ],
      )
      expect(lineOf(s, 'code-review')?.check).toBe('failed')
      expect(overallDiff(s)).toMatchObject({
        state: 'failed',
        detail: REASON,
        action: { kind: 'open-proof', tab: 'code-review' },
      })
    })

    it('keeps the ledger’s verdict for the Code review tab’s badge when the filing lost its own', () => {
      const s = signoffOf(
        [
          step('code-review', 'cr-run', {
            outcome: 'passed',
            review: { verdict: 'approved', reason: 'All acceptance criteria are met.' },
          }),
        ],
        [
          codeReview({
            unvouchedReason: 'The backend restarted since this was filed.',
          } as Partial<ReviewEvidenceRef>),
        ],
      )
      expect(s.overall?.codeReview).toEqual({
        verdict: 'approved',
        reason: 'All acceptance criteria are met.',
      })
    })

    it('has no code review verdict before the story’s review has run', () => {
      expect(signoffOf([], []).overall?.codeReview).toBeUndefined()
    })

    it('lets the ledger’s verdict outrank a vouched finding that disagrees', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed', review: { verdict: 'rejected' } })],
        [codeReview({ verdict: 'approved' })],
      )
      expect(overallDiff(s)?.state).toBe('failed')
    })

    it('falls back to the review’s own finding when the ledger says no verdict', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed' })],
        [codeReview({ verdict: 'approved', verdictReason: 'Meets every criterion.' })],
      )
      expect(lineOf(s, 'code-review')).toMatchObject({
        word: 'Approved',
        line: 'Meets every criterion.',
        check: 'passed',
      })
    })

    it('says a finished code review filed no verdict, without passing it', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed', summary: 'Looked fine.' })],
        [],
      )
      expect(lineOf(s, 'code-review')).toMatchObject({
        word: 'No verdict',
        line: 'Looked fine.',
        tone: 'review',
        check: 'unchecked',
      })
    })

    it('says how the code review ended when it errored', () => {
      expect(
        lineOf(
          signoffOf(
            [step('code-review', 'cr-run', { outcome: 'errored', summary: 'The agent crashed.' })],
            [],
          ),
          'code-review',
        ),
      ).toMatchObject({
        word: 'Errored',
        line: 'The agent crashed.',
        tone: 'stuck',
        check: 'unchecked',
      })
    })

    it('never says an earlier attempt’s verdict for the attempt that ended', () => {
      expect(
        lineOf(
          signoffOf(
            [step('code-review', 'cr-run-2', { outcome: 'errored' })],
            [codeReview({ verdict: 'approved' })],
          ),
          'code-review',
        ),
      ).toMatchObject({ word: 'Errored', check: 'unchecked' })
    })

    it('says a running code review is running, even over a finding it filed', () => {
      expect(
        lineOf(
          signoffOf(
            [step('code-review', 'cr-run', { status: 'running' })],
            [codeReview({ verdict: 'approved' })],
          ),
          'code-review',
        )?.word,
      ).toBe('Running')
    })

    it('leads with the written report’s verdict paragraph, in a quiet tone', () => {
      const lead = 'No — not everything asked for is done right.'
      expect(
        lineOf(
          signoffOf([step('report', 'rep-run', { outcome: 'passed', summary: lead })], []),
          'report',
        ),
      ).toEqual({
        key: 'report',
        name: 'Report',
        word: 'Written',
        line: lead,
        tone: 'neutral',
        check: 'passed',
      })
    })

    it('says why no report was written', () => {
      expect(
        lineOf(
          signoffOf(
            [step('report', 'rep-run', { outcome: 'skipped', summary: 'Nothing to report on.' })],
            [],
          ),
          'report',
        ),
      ).toMatchObject({
        word: 'Not written',
        line: 'Nothing to report on.',
        tone: 'review',
        check: 'unchecked',
      })
    })

    it('reads the story’s own steps in plan order, never a feature’s', () => {
      const s = signoffOf(
        [
          step('report', 'rep-run', { outcome: 'passed' }),
          step('code-review', 'cr-run', { outcome: 'passed' }),
          step('walkthrough', 'wt', { outcome: 'skipped' }),
        ],
        [codeReview({ verdict: 'approved' })],
        { childEntries: [step('code-review', 'dev', { outcome: 'failed' })] },
      )
      expect(s.overall?.steps.map((l) => `${l.name} · ${l.word}`)).toEqual([
        'Walkthrough · Skipped',
        'Code review · Approved',
        'Report · Written',
      ])
    })
  })

  describe('the story headline over the story’s code review', () => {
    it('is proven with every feature proven and an approving review', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed', review: { verdict: 'approved' } })],
        [],
      )
      expect(s.features[0].verdict.key).toBe('proven')
      expect(s.verdict).toMatchObject({ key: 'proven', word: 'Proven' })
      expect(s.headline).toBeUndefined()
    })

    it('reads as the review’s turning back over every feature proven', () => {
      const s = signoffOf(
        [
          step('code-review', 'cr-run', {
            outcome: 'passed',
            review: { verdict: 'changes-requested', reason: REASON },
          }),
        ],
        [],
      )
      expect(s.features[0].verdict.key).toBe('proven')
      expect(s.verdict).toMatchObject({
        key: 'failed',
        tone: 'danger',
        word: 'Changes requested',
        hollow: false,
        title: 'Code review: changes requested',
        detail: REASON,
      })
      expect(s.headline).toEqual({ title: 'Code review: changes requested', detail: REASON })
      expect(s.digest.tally).toEqual({ label: '1/1', title: '1 of 1 feature proven' })
    })

    it('reads a legacy review’s rejection from its summary', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed', summary: 'Code review: rejected' })],
        [],
      )
      expect(s.verdict).toMatchObject({
        key: 'failed',
        word: 'Rejected',
        title: 'Code review: rejected',
        detail: 'The story’s code review turned the change back.',
      })
    })

    it('outranks a partly proven story too', () => {
      const unconfirmed = {
        ...child(),
        ledger: [
          step('implement', 'dev', { outcome: 'passed', startedAt: T }),
          step('verify', 'ver', { outcome: 'unchecked', startedAt: T + 10 * MIN }),
        ],
      } as unknown as StorySignoffProcessRun
      const s = buildStorySignoff({
        features: [{ id: 'f1', title: 'Fonts' }],
        processRuns: [
          root([
            step('code-review', 'cr-run', {
              outcome: 'passed',
              summary: `Code review: changes requested — ${REASON}`,
            }),
          ]),
          unconfirmed,
        ],
        storyRunId: 'root',
        cliRuns: [run({ id: 'dev', processRunId: 'f1-run', createdAt: T })],
        evidence: [],
      })
      expect(s.features[0].verdict.key).toBe('partly')
      expect(s.verdict).toMatchObject({ key: 'failed', word: 'Changes requested', detail: REASON })
    })

    it('never lets a failed walkthrough demote a proven story', () => {
      const s = signoffOf(
        [
          step('walkthrough', 'wt', { outcome: 'failed', summary: 'The device went away.' }),
          step('code-review', 'cr-run', { outcome: 'passed', review: { verdict: 'approved' } }),
        ],
        [],
      )
      expect(s.overall?.statusLine.label).toBe('Checks failed')
      expect(s.verdict.key).toBe('proven')
    })
  })

  describe('the Overall’s chips, from the story’s own steps', () => {
    const recording = (over: Partial<ReviewEvidenceRef> = {}) =>
      ev({
        id: 'rec',
        runId: 'wt',
        kind: 'recording',
        mediaType: 'video/mp4',
        createdAt: T + 65 * MIN,
        ...over,
      })
    const restarted = { unvouchedReason: 'The backend restarted since this was filed.' }
    const chip = (s: ReturnType<typeof signoffOf>, id: string) =>
      s.overall?.rows.find((r) => r.id === id)

    it('passes the Walkthrough chip on a recorded walkthrough the backend can no longer vouch for', () => {
      const s = signoffOf(
        [step('walkthrough', 'wt', { outcome: 'passed' })],
        [recording(restarted as Partial<ReviewEvidenceRef>)],
      )
      expect(chip(s, 'walkthrough')).toMatchObject({
        state: 'passed',
        action: { kind: 'open-proof', tab: 'walkthrough' },
      })
      expect(s.overall?.statusLine).toEqual({ tone: 'done', label: 'All green' })
    })

    it('never passes the Walkthrough chip on a recording its skipped step did not make', () => {
      const s = signoffOf(
        [step('walkthrough', 'wt', { outcome: 'skipped', summary: 'No device was available.' })],
        [recording()],
      )
      expect(chip(s, 'walkthrough')).toMatchObject({
        state: 'unchecked',
        detail: 'No device was available.',
      })
    })

    it('fails the Overall on a code review that requested changes, though its step passed', () => {
      const s = signoffOf(
        [
          step('walkthrough', 'wt', { outcome: 'passed' }),
          step('code-review', 'cr-run', {
            outcome: 'passed',
            summary: `Code review: changes requested — ${REASON}`,
          }),
        ],
        [],
      )
      expect(chip(s, 'walkthrough')?.state).toBe('passed')
      expect(overallDiff(s)).toMatchObject({ state: 'failed', detail: REASON })
      expect(s.overall?.statusLine).toEqual({ tone: 'stuck', label: 'Checks failed' })
    })

    it('adds a Report chip that opens the Report tab once the report is written', () => {
      const s = signoffOf([step('report', 'rep-run', { outcome: 'passed', summary: 'Yes.' })], [])
      expect(chip(s, 'report')).toMatchObject({
        label: 'Report',
        state: 'passed',
        action: { kind: 'open-proof', tab: 'report' },
      })
      expect(s.overall?.rows.map((r) => r.id).slice(-3)).toEqual(['walkthrough', 'report', 'diff'])
    })

    it('never calls the story-wide checks green on a written report alone', () => {
      const s = signoffOf([step('report', 'rep-run', { outcome: 'passed', summary: 'Yes.' })], [])
      expect(s.overall?.statusLine).toEqual({ tone: 'review', label: 'Not checked' })
    })

    it('holds a step that has not run yet unchecked, whatever was filed before it', () => {
      const s = signoffOf([], [recording(), codeReview({ verdict: 'approved' })])
      expect(chip(s, 'walkthrough')).toMatchObject({
        state: 'unchecked',
        detail: 'Has not run yet.',
      })
      expect(overallDiff(s)?.state).toBe('unchecked')
      expect(chip(s, 'report')?.state).toBe('unchecked')
    })
  })

  describe('the Code review chip', () => {
    it('passes the Overall on an approving story code review', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'passed' })],
        [codeReview({ verdict: 'approved' })],
      )
      expect(overallDiff(s)).toMatchObject({
        label: 'Code review',
        state: 'passed',
        action: { kind: 'open-proof', tab: 'code-review' },
      })
      expect(s.overall?.statusLine).toEqual({ tone: 'done', label: 'All green' })
    })

    it('fails the Overall when the code review requested changes', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'failed' })],
        [codeReview({ verdict: 'changes-requested', verdictReason: REASON })],
      )
      expect(overallDiff(s)).toMatchObject({ state: 'failed', detail: REASON })
      expect(s.overall?.statusLine).toEqual({ tone: 'stuck', label: 'Checks failed' })
    })

    it('lets the code review outrank a feature’s read diff', () => {
      const s = signoffOf(
        [step('code-review', 'cr-run', { outcome: 'failed' })],
        [codeReview({ verdict: 'changes-requested' })],
        { devDiffReview: true },
      )
      expect(overallDiff(s)?.state).toBe('failed')
    })

    it('keeps an old story’s read diff passing when its plan has no code review', () => {
      const s = signoffOf([], [], { devDiffReview: true, rootSteps: ['features:f1', 'sign-off'] })
      expect(overallDiff(s)).toMatchObject({
        state: 'passed',
        action: { kind: 'open-proof', tab: 'changes' },
      })
    })

    it('leaves the Overall unchecked when nothing reviewed the code', () => {
      const s = signoffOf([], [])
      expect(overallDiff(s)?.state).toBe('unchecked')
      expect(s.overall?.statusLine).toEqual({ tone: 'review', label: 'Not checked' })
    })

    it('reads a feature’s own code review on the feature, never on the Overall', () => {
      const s = signoffOf(
        [],
        [codeReview({ runId: 'dev', featureId: 'f1', verdict: 'changes-requested' })],
        { childEntries: [step('code-review', 'cr-f1', { outcome: 'failed' })] },
      )
      expect(s.features[0].rows.find((r) => r.id === 'diff')?.state).toBe('failed')
      expect(overallDiff(s)?.state).toBe('unchecked')
    })
  })

  describe('the verify attempt a feature’s code review is filed beside', () => {
    it('never reads the feature’s code review as the reviewer’s verdict', () => {
      const s = signoffOf(
        [],
        [
          ev({
            id: 'ver-report',
            runId: 'dev',
            featureId: 'f1',
            kind: 'report',
            verdict: 'approved',
            createdAt: T + 15 * MIN,
          }),
          codeReview({
            runId: 'dev',
            featureId: 'f1',
            verdict: 'changes-requested',
            createdAt: T + 16 * MIN,
          }),
        ],
      )
      const tiles = [
        ev({
          id: 'ver-report',
          runId: 'dev',
          featureId: 'f1',
          kind: 'report',
          verdict: 'approved',
          createdAt: T + 15 * MIN,
        }),
        codeReview({
          runId: 'dev',
          featureId: 'f1',
          verdict: 'changes-requested',
          createdAt: T + 16 * MIN,
        }),
      ].map(toEvidenceTile)
      const view = featureVerifyView(s.features[0].verify!, tiles)
      expect(view.accepted.evidence.reports.map((t) => t.ref.id)).toEqual(['ver-report'])
      expect(view.accepted.evidence.verdict).toEqual({ verdict: 'approved' })
    })
  })
})

describe('ledgerCodeReview', () => {
  const entry = (over: Record<string, unknown>) =>
    ({
      id: 'e',
      stepId: 'code-review',
      iteration: 1,
      status: 'done',
      startedAt: 1,
      ...over,
    }) as never

  it('reads the verdict the driver kept on the entry', () => {
    expect(ledgerCodeReview(entry({ review: { verdict: 'rejected', reason: 'Wrong.' } }))).toEqual({
      verdict: 'rejected',
      reason: 'Wrong.',
    })
  })

  it('prefers the kept verdict over the summary', () => {
    expect(
      ledgerCodeReview(
        entry({ review: { verdict: 'approved' }, summary: 'Code review: rejected — Old.' }),
      ),
    ).toEqual({ verdict: 'approved' })
  })

  it('reads a legacy summary, a dash inside its reason kept', () => {
    expect(
      ledgerCodeReview(entry({ summary: 'Code review: changes requested — A — and B.' })),
    ).toEqual({ verdict: 'changes-requested', reason: 'A — and B.' })
  })

  it('reads nothing from a summary in any other words', () => {
    expect(ledgerCodeReview(entry({ summary: 'Code review: maybe — who knows.' }))).toBeUndefined()
    expect(
      ledgerCodeReview(entry({ summary: 'The code review filed no finding.' })),
    ).toBeUndefined()
    expect(ledgerCodeReview(entry({}))).toBeUndefined()
  })
})

describe('buildStorySignoff — a feature’s own code review, from its run’s ledger', () => {
  const T = 1_790_347_372_871
  const MIN = 60_000
  const PASS = 30 * MIN
  const plan = {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
      { id: 'report', name: 'Report', kind: 'report' },
    ],
    loops: [
      {
        id: 'review-fix',
        from: 'code-review',
        to: 'implement',
        when: ['failed'],
        maxIterations: 3,
      },
      { id: 'fix', from: 'verify', to: 'implement', when: ['failed'], maxIterations: 3 },
    ],
  }
  type Entry = Record<string, unknown>
  const start = (pass: number, offset: number): number => T + (pass - 1) * PASS + offset * MIN
  const implement = (pass: number): Entry => ({
    id: `i${pass}`,
    stepId: 'implement',
    iteration: pass,
    status: 'done',
    outcome: 'passed',
    runRef: { runId: 'dev' },
    startedAt: start(pass, 0),
    endedAt: start(pass, 5),
  })
  const review = (pass: number, over: Entry = {}): Entry => ({
    id: `cr${pass}`,
    stepId: 'code-review',
    iteration: pass,
    status: 'done',
    runRef: { runId: `cr-run${pass}` },
    startedAt: start(pass, 10),
    endedAt: start(pass, 15),
    ...over,
  })
  const verify = (pass: number, over: Entry = {}): Entry => ({
    id: `v${pass}`,
    stepId: 'verify',
    iteration: pass,
    status: 'done',
    outcome: 'passed',
    summary: 'The change shows on every screen.',
    runRef: { runId: 'ver' },
    review: { reviewedRunId: 'dev', filedSince: start(pass, 20), filedUntil: start(pass, 25) },
    startedAt: start(pass, 20),
    endedAt: start(pass, 25),
    ...over,
  })
  const filedReview = (over: Partial<ReviewEvidenceRef>): ReviewEvidenceRef =>
    ev({
      id: 'cr',
      runId: 'dev',
      featureId: 'f1',
      kind: 'report',
      approach: CODE_REVIEW_APPROACH,
      label: 'Code review',
      createdAt: start(1, 12),
      ...over,
    })
  const featureRun = (ledger: Entry[], steps = plan.steps) =>
    ({
      id: 'f1-run',
      featureId: 'f1',
      startedAt: T,
      plan: { ...plan, steps },
      ledger,
    }) as unknown as StorySignoffProcessRun
  const signoffOf = (
    ledger: Entry[],
    evidence: ReviewEvidenceRef[] = [],
    steps = plan.steps,
  ): StorySignoff =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'Fonts' }],
      processRuns: [featureRun(ledger, steps)],
      cliRuns: [
        ...new Map(
          ledger.map((e) => {
            const runId = (e.runRef as { runId: string }).runId
            return [
              runId,
              run({ id: runId, processRunId: 'f1-run', createdAt: e.startedAt as number }),
            ]
          }),
        ).values(),
      ],
      evidence,
    })
  const featureOf = (ledger: Entry[], evidence: ReviewEvidenceRef[] = [], steps = plan.steps) =>
    signoffOf(ledger, evidence, steps).features[0]
  const diffOf = (f: FeatureSignoff) => f.rows.find((r) => r.id === 'diff')
  const notesOf = (s: StorySignoff, evidence: ReviewEvidenceRef[] = []) => {
    const tiles = evidence.map(toEvidenceTile)
    const f = s.features[0]
    const view = f.verify ? featureVerifyView(f.verify, tiles) : undefined
    return signoffSectionProps(
      signoffSections(s, tiles).get('f1') ?? EMPTY_SIGNOFF_SECTION,
      view,
      f.codeReview,
    )
      .notes.filter((n) => n.label.startsWith('Code review'))
      .map((n) => [n.label, n.reason])
  }

  describe('the verdict the driver kept on the entry', () => {
    it('passes the chip, opens the Code review tab, and says the verdict as a note', () => {
      const ledger = [
        implement(1),
        review(1, { outcome: 'passed', review: { verdict: 'approved' } }),
      ]
      const s = signoffOf([...ledger, verify(1)])
      const f = s.features[0]
      expect(diffOf(f)).toMatchObject({
        state: 'passed',
        action: { kind: 'open-proof', tab: 'code-review' },
      })
      expect(f.codeReview?.verdict).toEqual({ verdict: 'approved' })
      expect(f.verdict.key).toBe('proven')
      expect(notesOf(s)).toEqual([['Code review · Approved', undefined]])
    })

    it('fails the chip on changes requested, with the reason it gave', () => {
      const f = featureOf([
        implement(1),
        review(1, {
          outcome: 'failed',
          review: { verdict: 'changes-requested', reason: 'The fonts never load.' },
        }),
      ])
      expect(diffOf(f)).toMatchObject({ state: 'failed', detail: 'The fonts never load.' })
      expect(f.verdict.key).toBe('failed')
    })
  })

  describe('a legacy entry, read from its summary', () => {
    it.each([
      ['Code review: approved', 'approved', undefined, 'passed'],
      ['Code review: changes requested — No test.', 'changes-requested', 'No test.', 'failed'],
      ['Code review: rejected — Wrong feature.', 'rejected', 'Wrong feature.', 'failed'],
    ])('reads “%s”', (summary, verdict, reason, state) => {
      const f = featureOf([implement(1), review(1, { outcome: 'passed', summary })])
      expect(f.codeReview?.verdict).toEqual({ verdict, ...(reason ? { reason } : {}) })
      expect(diffOf(f)?.state).toBe(state)
    })
  })

  describe('the latest attempt wins', () => {
    const turnedBackThenApproved = [
      implement(1),
      review(1, {
        outcome: 'failed',
        review: { verdict: 'changes-requested', reason: 'No test.' },
      }),
      implement(2),
      review(2, { outcome: 'passed', summary: 'Code review: approved — Tested now.' }),
      verify(2),
    ]

    it('reads a change fixed and re-reviewed as approved', () => {
      const s = signoffOf(turnedBackThenApproved)
      const f = s.features[0]
      expect(diffOf(f)).toMatchObject({ state: 'passed', detail: 'Tested now.' })
      expect(f.verdict.key).toBe('proven')
      expect(f.statusLine).toEqual({ tone: 'done', label: 'Verify passed' })
      expect(notesOf(s)).toEqual([['Code review · Approved', 'Tested now.']])
    })

    it('never lets the first attempt’s filing speak for the second', () => {
      const evidence = [
        filedReview({ id: 'cr-1', verdict: 'changes-requested', createdAt: start(1, 12) }),
      ]
      const s = signoffOf(turnedBackThenApproved, evidence)
      expect(diffOf(s.features[0])?.state).toBe('passed')
      expect(notesOf(s, evidence)).toEqual([['Code review · Approved', 'Tested now.']])
    })

    it('reads a re-review still running as unconcluded, not as the changes it last asked for', () => {
      const evidence = [filedReview({ id: 'cr-2', verdict: 'approved', createdAt: start(2, 12) })]
      const s = signoffOf(
        [
          implement(1),
          review(1, { outcome: 'failed', review: { verdict: 'changes-requested' } }),
          implement(2),
          review(2, { status: 'running', endedAt: undefined }),
        ],
        evidence,
      )
      const f = s.features[0]
      expect(diffOf(f)).toMatchObject({ state: 'unchecked', detail: 'Running' })
      expect(f.codeReview?.verdict).toBeUndefined()
      expect(f.verdict.key).not.toBe('failed')
      expect(notesOf(s, evidence)).toEqual([])
    })
  })

  describe('a review that turned the change back', () => {
    it('never reads as passed, even beside a verify that passed', () => {
      const s = signoffOf([
        implement(1),
        verify(1),
        review(1, {
          outcome: 'failed',
          review: { verdict: 'changes-requested', reason: 'The fonts never load.' },
        }),
      ])
      const f = s.features[0]
      expect(f.verdict).toMatchObject({
        key: 'failed',
        title: 'Code review: changes requested',
        detail: 'The fonts never load.',
      })
      expect(f.statusLine).toEqual({ tone: 'stuck', label: 'Changes requested' })
      expect(s.verdict.key).toBe('failed')
      expect(s.digest.proven).toBe(0)
    })

    it('is accepted by you, never proven, when you carried the feature on past it', () => {
      const s = signoffOf([
        implement(1),
        review(1, {
          outcome: 'failed',
          review: { verdict: 'rejected', reason: 'Out of scope.' },
          override: { choice: 'continue', at: start(1, 16) },
        }),
        verify(1),
      ])
      const f = s.features[0]
      expect(diffOf(f)?.state).toBe('failed')
      expect(f.verdict).toMatchObject({
        key: 'partly',
        title: 'Code review: rejected — accepted by you',
        detail: 'Out of scope.',
      })
      expect(f.statusLine).toEqual({ tone: 'review', label: 'Accepted by you' })
      expect(f.standing).toBe('accepted')
      expect(f.acceptedBy).toBe('you')
      expect(s.verdict.key).toBe('partly')
    })

    it('names the manager when it carried the feature on past the review', () => {
      const s = signoffOf([
        implement(1),
        review(1, {
          outcome: 'failed',
          review: { verdict: 'rejected', reason: 'Out of scope.' },
          override: {
            choice: 'continue',
            at: start(1, 16),
            decidedBy: 'manager',
            decidedVia: 'manager',
          },
        }),
        verify(1),
      ])
      const f = s.features[0]
      expect(f.verdict.title).toBe('Code review: rejected — accepted by the manager')
      expect(f.statusLine).toEqual({ tone: 'review', label: 'Accepted by the manager' })
      expect(f.codeReview).toMatchObject({ accepted: true, acceptedBy: 'the manager' })
      expect(f.acceptedBy).toBe('the manager')
      expect(s.verdict.title).toBe('0 of 1 feature proven · 1 accepted by the manager')
    })

    it('names the manager when it carried an unchecked verify on, with no review to pass', () => {
      const s = signoffOf([
        implement(1),
        review(1, { outcome: 'passed', review: { verdict: 'approved' } }),
        verify(1, {
          outcome: 'unchecked',
          override: { choice: 'continue', at: start(1, 26), decidedBy: 'manager' },
        }),
      ])
      const f = s.features[0]
      expect(f.standing).toBe('accepted')
      expect(f.statusLine).toEqual({ tone: 'review', label: 'Accepted unchecked' })
      expect(f.acceptedBy).toBe('the manager')
      expect(s.verdict.title).toBe('0 of 1 feature proven · 1 accepted by the manager')
    })

    it('names no one on a feature that proved itself', () => {
      const f = featureOf([
        implement(1),
        review(1, { outcome: 'passed', review: { verdict: 'approved' } }),
        verify(1),
      ])
      expect(f.acceptedBy).toBeUndefined()
      expect(f.codeReview?.acceptedBy).toBeUndefined()
    })

    it('leaves a verify that failed after it to fail the feature', () => {
      const f = featureOf([
        implement(1),
        review(1, {
          outcome: 'failed',
          review: { verdict: 'changes-requested' },
          override: { choice: 'continue', at: start(1, 16) },
        }),
        verify(1, { outcome: 'failed', summary: 'No pair shows the change.' }),
      ])
      expect(f.verdict).toMatchObject({ key: 'failed', detail: 'No pair shows the change.' })
      expect(f.statusLine).toEqual({ tone: 'stuck', label: 'Verify failed' })
      expect(f.standing).toBe('failed')
    })

    it('is never called accepted when the review a person carried on past approved', () => {
      const f = featureOf([
        implement(1),
        review(1, {
          outcome: 'passed',
          review: { verdict: 'approved' },
          override: { choice: 'continue', at: start(1, 16) },
        }),
        verify(1),
      ])
      expect(f.codeReview?.accepted).toBe(false)
      expect(f.verdict.key).toBe('proven')
    })
  })

  describe('unvouched filings alongside', () => {
    const unvouched = (verdict?: ReviewEvidenceRef['verdict']) =>
      filedReview({
        unvouchedReason: EVIDENCE_RECORD_UNVOUCHED_REASON,
        createdAt: start(1, 12),
        ...(verdict ? { verdict } : {}),
      })

    it('lets the ledger’s approval stand over a finding a restart unvouched', () => {
      const evidence = [unvouched()]
      const s = signoffOf(
        [
          implement(1),
          review(1, { outcome: 'passed', review: { verdict: 'approved' } }),
          verify(1),
        ],
        evidence,
      )
      expect(diffOf(s.features[0])).toMatchObject({ state: 'passed' })
      expect(s.features[0].verdict.key).toBe('proven')
      expect(notesOf(s, evidence)).toEqual([['Code review · Approved', undefined]])
    })

    it('lets the ledger’s changes requested stand over an approval the filing still shows', () => {
      const evidence = [filedReview({ verdict: 'approved', createdAt: start(1, 12) })]
      const s = signoffOf(
        [
          implement(1),
          review(1, { outcome: 'failed', summary: 'Code review: changes requested — No test.' }),
        ],
        evidence,
      )
      expect(diffOf(s.features[0])).toMatchObject({ state: 'failed', detail: 'No test.' })
      expect(notesOf(s, evidence)).toEqual([['Code review · Changes requested', 'No test.']])
    })
  })

  describe('an attempt whose entry kept no verdict', () => {
    it('reads the finding filed within that attempt', () => {
      const f = featureOf(
        [implement(1), review(1, { outcome: 'failed' })],
        [filedReview({ verdict: 'changes-requested', createdAt: start(1, 12) })],
      )
      expect(diffOf(f)?.state).toBe('failed')
    })

    it('says it has no verdict when that filing was unvouched or filed before it', () => {
      const f = featureOf(
        [
          implement(1),
          review(1, { outcome: 'unchecked', summary: 'The code review filed no finding.' }),
        ],
        [filedReview({ verdict: 'approved', createdAt: start(1, 2) })],
      )
      expect(diffOf(f)).toMatchObject({
        state: 'unchecked',
        detail: 'The code review filed no finding.',
      })
      expect(f.codeReview?.verdict).toBeUndefined()
    })
  })

  it('says a review its run has not reached has not run yet', () => {
    const f = featureOf([implement(1)])
    expect(diffOf(f)).toMatchObject({ state: 'unchecked', detail: 'Has not run yet.' })
    expect(f.codeReview).toEqual({ line: undefined, verdict: undefined, accepted: false })
  })

  describe('with no code review step on the feature’s run', () => {
    const withoutReview = plan.steps.filter((st) => st.kind !== 'judge')

    it('falls back to what was filed', () => {
      const evidence = [
        filedReview({ verdict: 'changes-requested', verdictReason: 'No test.', createdAt: T }),
      ]
      const s = signoffOf([implement(1)], evidence, withoutReview)
      expect(s.features[0].codeReview).toBeUndefined()
      expect(diffOf(s.features[0])?.state).toBe('failed')
      expect(notesOf(s, evidence)).toEqual([['Code review · Changes requested', 'No test.']])
    })
  })

  it('reads the feature as its developer’s run, not the code review’s, before anything is decided', () => {
    const f = featureOf([
      implement(1),
      review(1, { outcome: 'passed', review: { verdict: 'approved' } }),
    ])
    expect(f.runId).toBe('dev')
  })
})

describe('buildStorySignoff — a story run with no features of its own', () => {
  const T = 1_790_347_372_871
  const plan = {
    steps: [
      { id: 'walkthrough', name: 'Walkthrough', kind: 'capture' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'report', name: 'Report', kind: 'report' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [],
  }
  const entry = (stepId: string, over: Record<string, unknown>) => ({
    id: `e-${stepId}`,
    stepId,
    iteration: 1,
    status: 'done',
    runRef: { runId: `${stepId}-run`, runner: 'cli' },
    startedAt: T,
    ...over,
  })
  const signoffOf = (entries: Record<string, unknown>[]) =>
    buildStorySignoff({
      features: [],
      processRuns: [
        { id: 'root', startedAt: T, plan, ledger: entries } as unknown as StorySignoffProcessRun,
      ],
      storyRunId: 'root',
      cliRuns: [],
      evidence: [],
    })

  it('heads the story with its code review turning the change back, never “nothing checked”', () => {
    const s = signoffOf([
      entry('walkthrough', { outcome: 'passed' }),
      entry('code-review', {
        outcome: 'passed',
        summary: 'Code review: changes requested — No tests.',
      }),
    ])
    expect(s.verdict).toMatchObject({
      key: 'failed',
      word: 'Changes requested',
      title: 'Code review: changes requested',
      detail: 'No tests.',
    })
  })

  it('heads a story whose own steps passed as partly proven, naming what passed', () => {
    const s = signoffOf([
      entry('walkthrough', { outcome: 'passed' }),
      entry('code-review', { outcome: 'passed', review: { verdict: 'approved' } }),
    ])
    expect(s.verdict).toMatchObject({
      key: 'partly',
      title: 'No feature has been verified',
      detail: 'Walkthrough and Code review passed story-wide.',
    })
  })

  it('still says nothing has been checked when none of its steps concluded', () => {
    const s = signoffOf([entry('report', { outcome: 'passed', summary: 'Yes.' })])
    expect(s.verdict).toMatchObject({ key: 'not-run', title: 'Nothing has been checked' })
  })
})

describe('buildStorySignoff — the Overall of a story with no process run', () => {
  it('reads its chips from what was filed, with no summary and no Report chip', () => {
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [],
      cliRuns: [run({ id: 'ra', createdAt: 1 })],
      evidence: [
        ev({ id: 'rec', runId: 'ra', kind: 'recording', mediaType: 'video/mp4' }),
        ev({
          id: 'cr',
          runId: 'ra',
          kind: 'report',
          approach: CODE_REVIEW_APPROACH,
          verdict: 'changes-requested',
        }),
      ],
    })
    expect(s.overall?.steps).toEqual([])
    expect(s.overall?.rows.find((r) => r.id === 'walkthrough')?.state).toBe('passed')
    expect(s.overall?.rows.find((r) => r.id === 'diff')?.state).toBe('failed')
    expect(s.overall?.rows.some((r) => r.id === 'report')).toBe(false)
  })
})

describe('signoffSections', () => {
  const T = 1_000
  const tileOf = (over: Partial<ReviewEvidenceRef>) => toEvidenceTile(ev(over))
  const story = { evidenceRunIds: undefined, fixes: [] }

  it('checks grouped screens against the reviewed run’s base before displaying a pair', () => {
    const captures = (['before', 'after'] as const).map((phase) =>
      tileOf({
        id: phase,
        runId: 'dev',
        featureId: 'f1',
        kind: 'screenshot',
        mediaType: 'image/png',
        subject: 'Settings',
        phase,
        build: {
          platform: 'web',
          variant: 'desktop',
          sha: phase === 'before' ? 'wrong' : 'head',
          dirty: false,
        },
      }),
    )
    const section = signoffSections(
      { ...story, evidenceBaseShas: new Map([['dev', 'base']]) },
      captures,
    ).get('f1')!
    expect(section.pairs).toHaveLength(2)
    expect(section.pairs.every((p) => p.class === 'single' && p.note?.includes('wrong'))).toBe(true)
  })

  it('keeps a run-through’s record and issues on their own tab, out of the report and the screens', () => {
    const record = tileOf({
      id: 'rt',
      runId: 'tester',
      kind: 'report',
      createdAt: T + 9,
      runThroughSections: { scenario: 'Play', reachedEnd: true, summary: 'Fine' },
    })
    const shot = tileOf({
      id: 'issue',
      runId: 'tester',
      kind: 'screenshot',
      mediaType: 'image/png',
      subject: 'Board',
      issue: { severity: 'minor', title: 'Tooltip', happened: 'Covers the button' },
    })
    const note = tileOf({ id: 'plain', runId: 'tester', kind: 'report', createdAt: T })
    const section = signoffSections(story, [record, shot, note]).get('')!
    expect(section.runThrough.map((t) => t.ref.id)).toEqual(['rt', 'issue'])
    expect(section.reports.map((t) => t.ref.id)).toEqual(['plain'])
    expect(section.pairs).toEqual([])
  })
  it('keeps pages to try apart from the reports and recordings, a replaced one folded', () => {
    const page = (id: string, over: Partial<ReviewEvidenceRef> = {}) =>
      tileOf({
        id,
        runId: 'dev',
        kind: 'try-it',
        mediaType: 'text/html',
        createdAt: T,
        ...over,
      })
    const replaced = page('old', {
      supersededBy: { processRunId: 'retry', entryId: 'e', stepId: 'verify' },
    })
    const section = signoffSections(story, [page('now'), replaced]).get('')!
    expect(section.tryIt.map((t) => t.ref.id)).toEqual(['now'])
    expect(section.superseded.map((t) => t.ref.id)).toEqual(['old'])
    expect(section.reports).toEqual([])
    expect(section.recordings).toEqual([])
  })
  const verifierReport = (over: Partial<ReviewEvidenceRef> = {}) =>
    tileOf({ id: 'ver', runId: 'dev', kind: 'report', createdAt: T, ...over })
  const final = (over: Partial<ReviewEvidenceRef> = {}) =>
    tileOf({
      id: 'final',
      runId: 'rep-run',
      kind: 'report',
      approach: FINAL_REPORT_APPROACH,
      createdAt: T + 5,
      ...over,
    })
  const featureReport = (over: Partial<ReviewEvidenceRef> = {}) =>
    tileOf({
      id: 'feat',
      runId: 'feat-rep',
      featureId: 'f1',
      kind: 'report',
      approach: FEATURE_REPORT_APPROACH,
      createdAt: T - 5,
      ...over,
    })
  const documents = (over: Partial<ReviewEvidenceRef> = {}) =>
    tileOf({
      id: 'docs',
      runId: 'docs-run',
      kind: 'report',
      approach: DOCUMENT_REPORT_APPROACH,
      createdAt: T - 2,
      ...over,
    })
  const review = (over: Partial<ReviewEvidenceRef> = {}) =>
    tileOf({
      id: 'cr',
      runId: 'cr-run',
      kind: 'report',
      approach: CODE_REVIEW_APPROACH,
      createdAt: T + 3,
      ...over,
    })
  const ids = (tiles: readonly { ref: { id: string } }[]) => tiles.map((t) => t.ref.id)

  describe('the Overall', () => {
    it('leads with the final report, the story-wide verifier report reachable after it', () => {
      const overall = signoffSections(story, [verifierReport({ createdAt: T + 9 }), final()]).get(
        '',
      )
      expect(ids(overall?.reports ?? [])).toEqual(['final', 'ver'])
      expect(overall?.leadTab).toBe('report')
    })

    it('leads with the documents its report step shows, as it would a final report', () => {
      const overall = signoffSections(story, [
        verifierReport({ createdAt: T + 9 }),
        documents(),
      ]).get('')
      expect(ids(overall?.reports ?? [])).toEqual(['docs', 'ver'])
      expect(overall?.leadTab).toBe('report')
    })

    it('opens on its first tab as before when the story has no final report', () => {
      const overall = signoffSections(story, [verifierReport()]).get('')
      expect(ids(overall?.reports ?? [])).toEqual(['ver'])
      expect(overall?.leadTab).toBeUndefined()
    })

    it('shows the newest code review in its own tab, never in the Report tab', () => {
      const overall = signoffSections(story, [
        review({ id: 'cr-old', createdAt: T }),
        review({ id: 'cr-new', createdAt: T + 8, verdict: 'approved' }),
        final(),
      ]).get('')
      expect(ids(overall?.codeReviews ?? [])).toEqual(['cr-new'])
      expect(ids(overall?.reports ?? [])).toEqual(['final'])
    })

    it('leaves the code review’s verdict to the Overall’s step notes', () => {
      expect(signoffSections(story, [review({ verdict: 'approved' })]).get('')?.notes).toEqual([])
    })
  })

  describe('a feature', () => {
    it('leads with its feature report, the verifier’s newest reachable after it', () => {
      const f1 = signoffSections(story, [
        verifierReport({ id: 'ver-old', featureId: 'f1', createdAt: T }),
        verifierReport({ id: 'ver-new', featureId: 'f1', createdAt: T + 1 }),
        featureReport(),
      ]).get('f1')
      expect(ids(f1?.reports ?? [])).toEqual(['feat', 'ver-new'])
      expect(f1?.leadTab).toBeUndefined()
    })

    it('leads with the documents its report step shows, the verifier’s newest after them', () => {
      const f1 = signoffSections(story, [
        verifierReport({ featureId: 'f1' }),
        documents({ featureId: 'f1' }),
      ]).get('f1')
      expect(ids(f1?.reports ?? [])).toEqual(['docs', 'ver'])
    })

    it('shows its own code review in its Code review tab, with its verdict as a note', () => {
      const f1 = signoffSections(story, [
        verifierReport({ featureId: 'f1' }),
        review({
          featureId: 'f1',
          runId: 'dev',
          verdict: 'changes-requested',
          verdictReason: 'No test.',
        }),
      ]).get('f1')
      expect(ids(f1?.codeReviews ?? [])).toEqual(['cr'])
      expect(ids(f1?.reports ?? [])).toEqual(['ver'])
      expect(f1?.notes).toEqual([
        { label: 'Code review · Changes requested', reason: 'No test.', tone: 'stuck' },
      ])
    })

    it('shows a fresh retry’s current filings and keeps the replaced ones apart', () => {
      const shot = tileOf({
        id: 'shot',
        featureId: 'f1',
        runId: 'dev',
        kind: 'screenshot',
        subject: 'settings',
        phase: 'after',
        createdAt: T + 1,
        supersededBy: { processRunId: 'run-2', entryId: 'entry-2', stepId: 'checks' },
      } as Partial<ReviewEvidenceRef>)
      const replaced = featureReport({
        id: 'old',
        createdAt: T + 8,
        supersededBy: { processRunId: 'run-2', entryId: 'entry-2', stepId: 'checks' },
      } as Partial<ReviewEvidenceRef>)
      const kept = featureReport({ id: 'now', createdAt: T })
      const section = signoffSections(story, [shot, replaced, kept]).get('f1')
      expect(ids(section?.reports ?? [])).toEqual(['now'])
      expect(section?.pairs ?? []).toEqual([])
      expect(ids(section?.superseded ?? [])).toEqual(['old', 'shot'])
    })

    it('does not let a replaced code review speak over the current one', () => {
      const section = signoffSections(story, [
        review({
          id: 'current',
          featureId: 'f1',
          runId: 'dev',
          createdAt: T,
          verdict: 'approved',
        }),
        review({
          id: 'replaced',
          featureId: 'f1',
          runId: 'dev',
          createdAt: T + 9,
          verdict: 'changes-requested',
          verdictReason: 'The first try.',
          supersededBy: { processRunId: 'run-2', entryId: 'entry-2', stepId: 'checks' },
        } as Partial<ReviewEvidenceRef>),
      ]).get('f1')
      expect(ids(section?.codeReviews ?? [])).toEqual(['current'])
      expect(section?.notes.map((note) => note.label)).toEqual(['Code review · Approved'])
      expect(ids(section?.superseded ?? [])).toEqual(['replaced'])
    })

    it('leaves a carry-on retry’s earlier report current, not superseded', () => {
      const section = signoffSections(story, [
        verifierReport({ id: 'earlier', featureId: 'f1', createdAt: T }),
        verifierReport({ id: 'later', featureId: 'f1', createdAt: T + 1 }),
      ]).get('f1')
      expect(ids(section?.reports ?? [])).toEqual(['later'])
      expect(section?.superseded).toEqual([])
    })

    it('has no Code review tab or note without a code review of its own', () => {
      const sections = signoffSections(story, [verifierReport({ featureId: 'f1' }), review()])
      expect(sections.get('f1')?.codeReviews).toEqual([])
      expect(sections.get('f1')?.notes).toEqual([])
    })
  })

  it('never shows the story’s final report on a feature, nor a feature report on the Overall', () => {
    const sections = signoffSections(story, [
      final({ featureId: 'f1' }),
      featureReport({ featureId: undefined }),
      verifierReport({ id: 'ver-f1', featureId: 'f1' }),
    ])
    expect(ids(sections.get('f1')?.reports ?? [])).toEqual(['ver-f1'])
    expect(sections.get('')?.reports).toEqual([])
    expect(sections.get('')?.leadTab).toBeUndefined()
  })

  it('shows only what the sign-off’s runs filed', () => {
    const sections = signoffSections({ evidenceRunIds: new Set(['cr-run']), fixes: [] }, [
      review(),
      final(),
    ])
    expect(ids(sections.get('')?.codeReviews ?? [])).toEqual(['cr'])
    expect(sections.get('')?.reports).toEqual([])
  })

  describe('signoffSectionProps', () => {
    it('hands a section without a verify attempt what it filed', () => {
      const section = signoffSections(story, [featureReport(), review({ featureId: 'f1' })]).get(
        'f1',
      )!
      expect(signoffSectionProps(section, undefined)).toEqual({
        pairs: [],
        recordings: [],
        reports: section.reports,
        codeReviews: section.codeReviews,
        notes: [],
        superseded: [],
      })
    })

    it('hands the Overall the tab it leads with', () => {
      const section = signoffSections(story, [final()]).get('')!
      expect(signoffSectionProps(section, undefined).leadTab).toBe('report')
    })

    it('hands a feature the pages it filed to try, verified or not', () => {
      const page = tileOf({
        id: 'page',
        runId: 'dev',
        featureId: 'f1',
        kind: 'try-it',
        mediaType: 'text/html',
        createdAt: T,
      })
      const section = signoffSections(story, [page]).get('f1')!
      expect(signoffSectionProps(section, undefined).tryIt?.pages.map((p) => p.id)).toEqual([
        'page',
      ])
      const none = signoffSections(story, [featureReport()]).get('f1')!
      expect(signoffSectionProps(none, undefined)).not.toHaveProperty('tryIt')
    })
  })
})

describe('signoffSectionProps, over a feature’s accepted verify attempt', () => {
  const T = 1_790_347_372_871
  const MIN = 60_000
  const featureRun = {
    id: 'f1-run',
    featureId: 'f1',
    startedAt: T,
    plan: {
      steps: [
        { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
        { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
        { id: 'report', name: 'Report', kind: 'report' },
      ],
      loops: [],
    },
    ledger: [
      {
        id: 'e-i',
        stepId: 'implement',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        runRef: { runId: 'dev' },
        startedAt: T,
      },
      {
        id: 'e-v',
        stepId: 'verify',
        iteration: 1,
        status: 'done',
        outcome: 'failed',
        summary: 'The reviewer requested changes.',
        runRef: { runId: 'ver' },
        review: { reviewedRunId: 'dev', filedSince: T },
        startedAt: T + MIN,
      },
      {
        id: 'e-r',
        stepId: 'report',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        runRef: { runId: 'rep', runner: 'api' },
        startedAt: T + 4 * MIN,
      },
    ],
  } as unknown as StorySignoffProcessRun
  const evidence = [
    ev({
      id: 'ver-report',
      runId: 'dev',
      featureId: 'f1',
      kind: 'report',
      verdict: 'changes-requested',
      verdictReason: 'Wrong font.',
      createdAt: T + 2 * MIN,
    }),
    ev({
      id: 'cr',
      runId: 'dev',
      featureId: 'f1',
      kind: 'report',
      approach: CODE_REVIEW_APPROACH,
      verdict: 'approved',
      createdAt: T + 3 * MIN,
    }),
    ev({
      id: 'feat',
      runId: 'rep',
      featureId: 'f1',
      kind: 'report',
      approach: FEATURE_REPORT_APPROACH,
      createdAt: T + MIN,
    }),
  ]

  it('leads the Report tab with the feature report and keeps the reviewer’s notes before the code review’s', () => {
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'Fonts' }],
      processRuns: [featureRun],
      cliRuns: [
        run({ id: 'dev', processRunId: 'f1-run', createdAt: T }),
        run({ id: 'ver', processRunId: 'f1-run', createdAt: T + MIN }),
      ],
      evidence,
    })
    const tiles = evidence.map(toEvidenceTile)
    const view = featureVerifyView(s.features[0].verify!, tiles)
    const props = signoffSectionProps(signoffSections(s, tiles).get('f1')!, view)
    expect(props.reports.map((t) => t.ref.id)).toEqual(['feat', 'ver-report'])
    expect(props.codeReviews.map((t) => t.ref.id)).toEqual(['cr'])
    expect(props.notes.map((n) => n.label)).toEqual([
      'The gate did not pass it',
      'Reviewer · Changes requested',
      'Code review · Approved',
    ])
    expect(props.attemptLabel).toBeDefined()
  })
})

describe('buildStorySignoff — the story’s fix passes', () => {
  const T = 1_790_347_372_871
  const MIN = 60_000
  const NOTE = 'Make the button blue.'
  type Entry = Record<string, unknown>
  const rootPlan = {
    steps: [
      {
        id: 'features:f1',
        name: 'Fonts',
        kind: 'process',
        subject: { kind: 'feature', id: 'f1', title: 'Fonts' },
      },
      { id: 'fix', name: 'Fix', kind: 'process', onlyWhenSentBack: true },
      { id: 'walkthrough', name: 'Walkthrough', kind: 'capture' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'report', name: 'Report', kind: 'report' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [
      { id: 'auto-fix', from: 'code-review', to: 'fix', when: ['failed'], maxIterations: 3 },
      { id: 'fix-findings', from: 'sign-off', to: 'fix', when: ['failed'], maxIterations: 3 },
    ],
  }
  const fixPlan = {
    steps: [
      { id: 'implement', name: 'Fix', kind: 'agent', agentType: 'fixer' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
      { id: 'report', name: 'Report', kind: 'report' },
    ],
    loops: [],
  }
  const featurePlan = {
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
    ],
    loops: [],
  }
  const entry = (id: string, stepId: string, at: number, over: Entry = {}): Entry => ({
    id,
    stepId,
    iteration: 1,
    status: 'done',
    outcome: 'passed',
    startedAt: T + at * MIN,
    endedAt: T + (at + 1) * MIN,
    ...over,
  })
  const verified = { outcome: 'passed', summary: 'The fix shows on every screen.' }
  const fixRun = (
    pass: number,
    at: number,
    opts: {
      verify?: Entry
      review?: Entry
      report?: Entry
      totals?: unknown
      input?: Record<string, unknown>
    } = {},
  ) =>
    ({
      id: `fix-${pass}`,
      parentRunId: 'root',
      parentStepId: 'fix',
      startedAt: T + at * MIN,
      plan: fixPlan,
      ...(opts.totals ? { totals: opts.totals } : {}),
      ...(opts.input ? { input: opts.input } : {}),
      ledger: [
        entry(`fi${pass}`, 'implement', at, { runRef: { runId: `fixer-${pass}` } }),
        entry(`fc${pass}`, 'code-review', at + 2, {
          runRef: { runId: `fix-cr-${pass}` },
          review: { verdict: 'approved' },
          ...opts.review,
        }),
        entry(`fv${pass}`, 'verify', at + 4, {
          runRef: { runId: `fix-ver-${pass}` },
          ...verified,
          ...opts.verify,
        }),
        entry(`fr${pass}`, 'report', at + 6, {
          runRef: { runId: `fix-rep-${pass}` },
          ...opts.report,
        }),
      ],
    }) as unknown as StorySignoffProcessRun
  const rootRun = (ledger: Entry[], totals?: unknown, plan = rootPlan) =>
    ({
      id: 'root',
      startedAt: T,
      plan,
      ...(totals ? { totals } : {}),
      ledger,
    }) as unknown as StorySignoffProcessRun
  const featureRun = {
    id: 'f1-run',
    featureId: 'f1',
    parentRunId: 'root',
    startedAt: T,
    plan: featurePlan,
    ledger: [
      entry('i1', 'implement', 0, { runRef: { runId: 'dev' } }),
      entry('v1', 'verify', 2, { runRef: { runId: 'ver' }, ...verified }),
    ],
  } as unknown as StorySignoffProcessRun
  const twoPasses = (fix2: Entry = {}): Entry[] => [
    entry('e-f1', 'features:f1', 0, { childRunId: 'f1-run' }),
    entry('e-fix0', 'fix', 5, {
      outcome: 'skipped',
      summary: 'Runs only when work is sent back to it.',
    }),
    entry('e-wt1', 'walkthrough', 6, { runRef: { runId: 'wt-1' } }),
    entry('e-cr1', 'code-review', 8, {
      runRef: { runId: 'cr-1' },
      outcome: 'failed',
      review: { verdict: 'changes-requested', reason: 'The label overflows.' },
    }),
    entry('e-fix1', 'fix', 10, { childRunId: 'fix-1', viaLoopId: 'auto-fix' }),
    entry('e-cr2', 'code-review', 20, {
      runRef: { runId: 'cr-2' },
      review: { verdict: 'approved' },
    }),
    entry('e-rep', 'report', 22, { runRef: { runId: 'rep' } }),
    entry('e-gate', 'sign-off', 24, {
      outcome: 'failed',
      override: { choice: 'request-changes', at: T + 25 * MIN, note: NOTE },
    }),
    entry('e-fix2', 'fix', 30, { childRunId: 'fix-2', viaLoopId: 'fix-findings', ...fix2 }),
  ]
  const cliRunsFor = (processRuns: StorySignoffProcessRun[]): StorySignoffRun[] =>
    processRuns.flatMap((p) =>
      p.ledger.flatMap((e) =>
        e.runRef
          ? [
              run({
                id: e.runRef.runId,
                processRunId: p.id,
                createdAt: e.startedAt,
                modelId: `${e.runRef.runId}-model`,
              }),
            ]
          : [],
      ),
    )
  const signoffOf = (
    opts: {
      fixes?: StorySignoffProcessRun[]
      ledger?: Entry[]
      evidence?: ReviewEvidenceRef[]
      rootTotals?: unknown
      rootPlan?: typeof rootPlan
    } = {},
  ) => {
    const fixes = opts.fixes ?? [fixRun(1, 11), fixRun(2, 31)]
    const processRuns = [
      rootRun(opts.ledger ?? twoPasses(), opts.rootTotals, opts.rootPlan),
      featureRun,
      ...fixes,
    ]
    return buildStorySignoff({
      features: [{ id: 'f1', title: 'Fonts' }],
      processRuns,
      storyRunId: 'root',
      cliRuns: cliRunsFor(processRuns),
      evidence: opts.evidence ?? [],
    })
  }

  it('gives each fix pass its own entry, oldest first, saying what sent it back', () => {
    const s = signoffOf()
    expect(
      s.fixes.map((f) => [f.label, f.title, f.sentBy, f.note, f.processRunId, f.sectionId]),
    ).toEqual([
      [
        'Fix · pass 1',
        'Sent back by the code review',
        'code-review',
        undefined,
        'fix-1',
        'fix:fix-1',
      ],
      ['Fix · pass 2', 'Requested by you at sign-off', 'sign-off', NOTE, 'fix-2', 'fix:fix-2'],
    ])
  })

  it('gives each fix pass the time it started', () => {
    expect(signoffOf().fixes.map((f) => f.startedAt)).toEqual([T + 10 * MIN, T + 30 * MIN])
  })

  it('names what a passing review sent back to be fixed, as the pass’s title', () => {
    const ledger: Entry[] = [
      entry('e-f1', 'features:f1', 0, { childRunId: 'f1-run' }),
      entry('e-cr1', 'code-review', 8, {
        runRef: { runId: 'cr-1' },
        outcome: 'passed',
        sendsBack: true,
        review: {
          verdict: 'approved',
          followUps: ['Pins the next bump', 'Live tier only', 'Old spawns'],
          followUpsToFix: ['Pins the next bump', 'Live tier only'],
        },
      }),
      entry('e-fix1', 'fix', 10, { childRunId: 'fix-1', viaLoopId: 'auto-fix' }),
    ]
    const s = signoffOf({ ledger, fixes: [fixRun(1, 11)] })
    expect(s.fixes.map((f) => [f.title, f.sentBy, f.findings])).toEqual([
      [
        'Fixed: Pins the next bump; Live tier only',
        'code-review',
        ['Pins the next bump', 'Live tier only'],
      ],
    ])
  })

  it('has no findings for a pass nothing named findings for', () => {
    expect(signoffOf().fixes.map((f) => f.findings)).toEqual([[], []])
  })

  it('says only that the work was sent back when the ledger does not say who sent it', () => {
    const ledger = twoPasses().map((e) =>
      e.id === 'e-cr1'
        ? { ...e, outcome: 'passed' }
        : e.id === 'e-gate'
          ? { ...e, stepId: 'walkthrough' }
          : e,
    )
    expect(signoffOf({ ledger }).fixes.map((f) => [f.title, f.sentBy, f.note])).toEqual([
      ['Sent back to be fixed', undefined, undefined],
      ['Sent back to be fixed', undefined, undefined],
    ])
  })

  it('says a fix pass the final report sent back was sent back by it', () => {
    const ledger: Entry[] = [
      entry('e-f1', 'features:f1', 0, { childRunId: 'f1-run' }),
      entry('e-cr1', 'code-review', 8, {
        runRef: { runId: 'cr-1' },
        review: { verdict: 'approved' },
      }),
      entry('e-rep', 'report', 9, { runRef: { runId: 'rep' }, outcome: 'failed' }),
      entry('e-fix1', 'fix', 10, { childRunId: 'fix-1', viaLoopId: 'report-fix' }),
    ]
    const s = signoffOf({ ledger, fixes: [fixRun(1, 11)] })
    expect(s.fixes.map((f) => [f.title, f.sentBy])).toEqual([
      ['Sent back by the final report', 'report'],
    ])
  })

  it('never lets what a fix pass filed count for the story-wide checks', () => {
    const evidence = [
      ev({
        id: 'fix-walk',
        runId: 'fixer-2',
        kind: 'recording',
        mediaType: 'video/mp4',
        createdAt: T + 35 * MIN,
      }),
    ]
    const withoutWalkthrough = {
      ...rootPlan,
      steps: rootPlan.steps.filter((st) => st.id !== 'walkthrough'),
    }
    const s = signoffOf({ evidence, rootPlan: withoutWalkthrough })
    expect(s.overall?.rows.find((r) => r.id === 'walkthrough')?.state).not.toBe('passed')
    expect(s.fixes.at(-1)!.rows.find((r) => r.id === 'walkthrough')?.state).toBe('passed')
  })

  it('leaves a filing made for a feature to that feature, whichever run filed it', () => {
    const evidence = [
      ev({
        id: 'f1-report',
        runId: 'fix-rep-2',
        featureId: 'f1',
        kind: 'report',
        createdAt: T + 37 * MIN,
      }),
    ]
    const s = signoffOf({ evidence })
    expect(s.fixes.at(-1)!.rows.find((r) => r.id === 'report')?.state).not.toBe('passed')
    const sections = signoffSections(s, evidence.map(toEvidenceTile))
    expect(sections.get('f1')?.reports.map((t) => t.ref.id)).toEqual(['f1-report'])
    expect(sections.has('fix:fix-2')).toBe(false)
  })

  it('has no fix pass while the fix was only passed through', () => {
    const s = signoffOf({ fixes: [], ledger: twoPasses().slice(0, 3) })
    expect(s.fixes).toEqual([])
  })

  it('checks a fix pass like a feature: its verify attempt, its code review, its agents', () => {
    const newest = signoffOf().fixes.at(-1)!
    expect(newest.verify?.entry.id).toBe('fv2')
    expect(newest.verify?.review?.reviewedRunId).toBe('fixer-2')
    expect(newest.codeReview?.verdict).toEqual({ verdict: 'approved' })
    expect(newest.rows.find((r) => r.id === 'diff')?.state).toBe('passed')
    expect(newest.verdict.key).toBe('proven')
    expect(newest.statusLine).toEqual({ tone: 'done', label: 'Verify passed' })
    expect(newest.agents.map((a) => [a.role, a.model.model])).toEqual([
      ['fixer', 'fixer-2-model'],
      ['code reviewer', 'fix-cr-2-model'],
      ['verifier', 'fix-ver-2-model'],
    ])
  })

  it('reads a fix pass’s code review from its ledger, the latest attempt winning', () => {
    const newest = signoffOf({
      fixes: [
        fixRun(1, 11),
        fixRun(2, 31, {
          review: {
            review: { verdict: 'changes-requested', reason: 'Still grey.' },
            outcome: 'failed',
          },
        }),
      ],
    }).fixes.at(-1)!
    expect(newest.rows.find((r) => r.id === 'diff')).toMatchObject({
      state: 'failed',
      detail: 'Still grey.',
    })
    expect(newest.verdict.key).toBe('failed')
  })

  it('never shows the fixer among the Overall’s agents', () => {
    const s = signoffOf()
    expect(s.overall?.agents.map((a) => a.role)).not.toContain('fixer')
    expect(s.overall?.agents.map((a) => a.role)).toContain('code reviewer')
  })

  it('never shows a fixer the story run ran as its own step among the Overall’s agents', () => {
    const legacy = {
      ...rootPlan,
      steps: rootPlan.steps.map((st) =>
        st.id === 'fix' ? { id: 'fix', name: 'Fix', kind: 'agent', agentType: 'fixer' } : st,
      ),
    }
    const root = {
      id: 'root',
      startedAt: T,
      plan: legacy,
      ledger: [
        entry('e-f1', 'features:f1', 0, { childRunId: 'f1-run' }),
        entry('e-fix', 'fix', 5, { runRef: { runId: 'old-fixer' } }),
        entry('e-cr', 'code-review', 8, {
          runRef: { runId: 'cr-1' },
          review: { verdict: 'approved' },
        }),
      ],
    } as unknown as StorySignoffProcessRun
    const processRuns = [root, featureRun]
    const s = buildStorySignoff({
      features: [{ id: 'f1', title: 'Fonts' }],
      processRuns,
      storyRunId: 'root',
      cliRuns: cliRunsFor(processRuns),
      evidence: [],
    })
    expect(s.fixes).toEqual([])
    expect(s.overall?.agents.map((a) => a.role)).toEqual(['code reviewer', 'verifier'])
  })

  it('routes what a fix pass filed to its own section, never the Overall', () => {
    const evidence = [
      ev({
        id: 'shot',
        runId: 'fixer-2',
        kind: 'screenshot',
        mediaType: 'image/png',
        createdAt: T + 35 * MIN,
      }),
      ev({
        id: 'fix-report',
        runId: 'fix-rep-2',
        kind: 'report',
        approach: FEATURE_REPORT_APPROACH,
        label: 'Fix report',
        createdAt: T + 37 * MIN,
      }),
      ev({
        id: 'final',
        runId: 'rep',
        kind: 'report',
        approach: FINAL_REPORT_APPROACH,
        createdAt: T + 23 * MIN,
      }),
    ]
    const s = signoffOf({ evidence })
    const sections = signoffSections(s, evidence.map(toEvidenceTile))
    expect(sections.get('fix:fix-2')?.reports.map((t) => t.ref.id)).toEqual(['fix-report'])
    expect(sections.get('')?.reports.map((t) => t.ref.id)).toEqual(['final'])
    expect(sections.get('fix:fix-2')?.pairs).toHaveLength(1)
    expect(sections.get('')?.pairs ?? []).toHaveLength(0)
    expect(s.fixes.at(-1)!.rows.find((r) => r.id === 'report')?.state).toBe('passed')
  })

  it('counts each fix pass’s time and cost apart from the story’s own steps', () => {
    const measured = (workMs: number) => ({ workMs, steps: {} })
    const s = signoffOf({
      fixes: [
        fixRun(1, 11, { totals: measured(2 * MIN) }),
        fixRun(2, 31, { totals: measured(3 * MIN) }),
      ],
      rootTotals: {
        workMs: 99 * MIN,
        steps: { fix: { workMs: 5 * MIN }, walkthrough: { workMs: MIN } },
      },
    })
    expect(s.fixes.map((f) => f.facts.durationLabel)).toEqual(['2m 00s', '3m 00s'])
    expect(s.overall?.facts.durationLabel).toBe('1m 00s')
    expect(s.facts.durationLabel).toBe('6m 00s')
  })

  describe('the story headline over its fix passes', () => {
    it('fails the story on a newest fix pass that failed its verify', () => {
      const s = signoffOf({
        fixes: [
          fixRun(1, 11),
          fixRun(2, 31, { verify: { outcome: 'failed', summary: 'Still grey.' } }),
        ],
      })
      expect(s.verdict).toMatchObject({
        key: 'failed',
        title: 'Fix · pass 2 failed',
        detail: 'Still grey.',
      })
    })

    it('never calls the story proven over a newest fix pass nobody proved', () => {
      const s = signoffOf({
        fixes: [
          fixRun(1, 11),
          fixRun(2, 31, { verify: { outcome: 'unchecked', summary: 'No screens.' } }),
        ],
      })
      expect(s.verdict).toMatchObject({ key: 'partly', title: 'Fix · pass 2 is not proven' })
    })

    it('names the person’s unmet request over a newest fix pass whose steps all passed', () => {
      const unmet = 'Your request “show me UI proof” is not met: Partly. No screenshots were filed.'
      const s = signoffOf({
        fixes: [fixRun(1, 11), fixRun(2, 31, { report: { unmetRequest: unmet } })],
      })
      expect(s.verdict).toMatchObject({
        key: 'partly',
        title: 'Fix · pass 2: your request is not met',
        detail: unmet,
      })
      expect(s.headline).toEqual({ title: 'Fix · pass 2: your request is not met', detail: unmet })
      expect(s.fixes.at(-1)!.unmetRequest).toBe(unmet)
    })

    it('marks the proof a fix pass’s request required', () => {
      const s = signoffOf({
        fixes: [
          fixRun(1, 11),
          fixRun(2, 31, {
            input: {
              changeRequest: {
                from: 'sign-off',
                note: 'show me UI proof',
                proofKinds: ['ui-before-after'],
              },
            },
          }),
        ],
      })
      expect(s.fixes[1].proofPlan?.map((r) => r.kind)).toEqual(['ui-before-after'])
      expect(s.fixes[0].proofPlan).toBeUndefined()
    })

    it('leaves an earlier pass the newest one superseded out of it', () => {
      const s = signoffOf({
        fixes: [fixRun(1, 11, { verify: { outcome: 'failed', summary: 'Grey.' } }), fixRun(2, 31)],
      })
      expect(s.verdict.key).toBe('proven')
    })
  })

  describe('a fix pass section’s props', () => {
    it('says the note you sent it back with', () => {
      const s = signoffOf()
      const [first, newest] = s.fixes
      const props = (f: (typeof s.fixes)[number]) =>
        signoffFixSectionProps(EMPTY_SIGNOFF_SECTION, undefined, f).notes.map((n) => [
          n.label,
          n.reason,
        ])
      expect(props(newest)).toEqual([
        ['Your note', NOTE],
        ['Code review · Approved', undefined],
      ])
      expect(props(first)).toEqual([['Code review · Approved', undefined]])
    })

    it('says why your request is not met, after your note', () => {
      const unmet = 'Your request “x” is not met: Before/after screens: none.'
      const newest = signoffOf({
        fixes: [fixRun(1, 11), fixRun(2, 31, { report: { unmetRequest: unmet } })],
      }).fixes.at(-1)!
      expect(
        signoffFixSectionProps(EMPTY_SIGNOFF_SECTION, undefined, newest)
          .notes.slice(0, 2)
          .map((n) => [n.label, n.reason, n.tone]),
      ).toEqual([
        ['Your note', NOTE, 'review'],
        ['Your request is not met', unmet, 'stuck'],
      ])
    })

    it('says a fix, not a feature, filed nothing', () => {
      const newest = signoffOf().fixes.at(-1)!
      expect(signoffFixSectionProps(EMPTY_SIGNOFF_SECTION, undefined, newest).emptyLabel).toBe(
        'No screens, walkthroughs or reports were filed for this fix.',
      )
    })
  })

  it('opens each feature’s and each fix pass’s verify attempt under its own section id', () => {
    const s = signoffOf()
    const views = signoffVerifyViews(s, [], 'loaded')
    expect([...views.keys()]).toEqual(['fix:fix-1', 'fix:fix-2', 'f1'])
    expect(views.get('fix:fix-2')?.accepted.entry.id).toBe('fv2')
  })
})

// --- the non-agentic checks step, the project's scan, and the developer's own checks ---

describe('buildStorySignoff — the checks step and the project scan', () => {
  const kotlinScan = {
    ecosystem: 'kotlin',
    checks: [
      {
        id: 'build',
        kind: 'build',
        label: 'Build',
        argv: ['./gradlew'],
        command: './gradlew :app:assembleCovisionTestDebug',
        source: 'app/build.gradle',
      },
      {
        id: 'test',
        kind: 'test',
        label: 'Unit tests',
        argv: ['./gradlew'],
        command: './gradlew :app:testCovisionTestDebugUnitTest',
        source: 'app/build.gradle',
      },
      {
        id: 'lint:android',
        kind: 'lint',
        label: 'Lint',
        argv: ['./gradlew'],
        command: './gradlew :app:lintCovisionTestDebug',
        source: 'app/build.gradle',
        optional: true,
      },
    ],
    hidden: [{ kind: 'typecheck', reason: 'Kotlin is type-checked by the build.' }],
    variants: ['covisionTestDebug'],
    notes: [],
    scannedAt: 1,
    head: 'abc123',
    fingerprint: 'f1',
    lastRuns: [],
    freshness: 'stored',
  } as unknown as NonNullable<Parameters<typeof buildStorySignoff>[0]['projectChecks']>

  const checksProc = (
    checks: VerificationCheckResult[] | undefined,
    endedAt = 50,
  ): StorySignoffProcessRun =>
    ({
      id: 'pr1',
      featureId: 'f1',
      startedAt: 1,
      plan: {
        steps: [
          { id: 'implement', kind: 'agent', agentType: 'developer' },
          { id: 'checks', kind: 'check' },
        ],
      },
      ledger: [
        { id: 'l1', stepId: 'implement', status: 'done', startedAt: 1, runRef: { runId: 'dev' } },
        { id: 'l2', stepId: 'checks', status: 'done', startedAt: 40, endedAt, checks },
      ],
    }) as unknown as StorySignoffProcessRun

  const buildPassed = check({
    id: 'build',
    label: 'Build',
    kind: 'command',
    status: 'passed',
    category: 'build',
    summary: 'Build passed',
  })
  const testsPassed = check({
    id: 'test',
    label: 'Unit tests',
    kind: 'tests',
    status: 'passed',
    category: 'test',
    summary: '12 passed',
  })

  it('reads a feature’s chips from its checks step when its run stamped no record', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc([buildPassed, testsPassed])],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [],
      projectChecks: kotlinScan,
    })
    const f = signoff.features[0]
    const state = (id: string) => f.rows.find((r) => r.id === id)?.state
    expect(state('build')).toBe('passed')
    expect(state('tests')).toBe('passed')
    expect(f.rows.map((r) => r.id)).not.toContain('types')
    expect(f.rows.find((r) => r.id === 'lint')).toMatchObject({
      state: 'unchecked',
      available: { commands: ['./gradlew :app:lintCovisionTestDebug'] },
    })
    expect(state('format')).toBe('unconfigured')
    expect(f.verified).toBe(true)
    expect(f.verification?.checks.map((c) => c.id)).toEqual(['build', 'test'])
  })

  it('tells an available chip, in a feature and story-wide, how it last went against the clock it is given', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc([buildPassed, testsPassed])],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [],
      projectChecks: {
        ...kotlinScan,
        lastRuns: [
          {
            check: 'lint',
            status: 'failed',
            summary: 'Lint failed',
            durationMs: 45_000,
            ranAt: 1_000,
          },
        ],
      },
      now: 1_000 + 2 * 3_600_000,
    })
    const lint = (rows: readonly { id: string; detail: string }[] | undefined) =>
      rows?.find((r) => r.id === 'lint')?.detail
    expect(lint(signoff.features[0].rows)).toMatch(/Last failed 2 hours ago in 45s\.$/)
    expect(lint(signoff.overall?.rows)).toMatch(/Last failed 2 hours ago in 45s\.$/)
  })

  it('prefers a newer checks step over the run’s own record of the same check', () => {
    const staleFailure = check({
      id: 'compile',
      label: 'Build',
      kind: 'command',
      status: 'failed',
      category: 'build',
      summary: 'Build failed',
    })
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc([buildPassed], 50)],
      cliRuns: [
        run({
          id: 'dev',
          processRunId: 'pr1',
          verification: { ...verifWith([staleFailure]), finishedAt: 10 },
        }),
      ],
      evidence: [],
    })
    expect(signoff.features[0].rows.find((r) => r.id === 'build')?.state).toBe('passed')
  })

  it('carries the checks step’s results into the story-wide chips', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc([buildPassed, testsPassed])],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [],
      projectChecks: kotlinScan,
    })
    const rows = signoff.overall?.rows ?? []
    expect(rows.find((r) => r.id === 'build')?.state).toBe('passed')
    expect(rows.map((r) => r.id)).not.toContain('types')
  })

  it('leaves the chips as the record says without a scan or a checks step', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc(undefined)],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [],
    })
    const f = signoff.features[0]
    expect(f.verified).toBe(false)
    expect(f.rows.find((r) => r.id === 'build')?.state).toBe('unchecked')
    expect(f.rows.find((r) => r.id === 'build')?.available).toBeUndefined()
    expect(f.rows.map((r) => r.id)).toContain('types')
  })

  it('says what the developer ran before handing over', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc(undefined)],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [
        ev({
          id: 'log',
          kind: 'log',
          runId: 'dev',
          featureId: 'f1',
          approach: DEVELOPER_CHECKS_APPROACH,
          checkRun: {
            check: 'build',
            status: 'passed',
            summary: 'Build passed',
            commands: [],
            variant: 'covisionTestDebug',
          },
        }),
      ],
    })
    expect(signoff.features[0].developerChecks).toEqual({
      text: 'Developer verified: Build ✓ (covisionTestDebug)',
      ran: true,
    })
  })

  it('says the developer ran no checks when it filed none', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [checksProc(undefined)],
      cliRuns: [run({ id: 'dev', processRunId: 'pr1' })],
      evidence: [],
    })
    expect(signoff.features[0].developerChecks).toEqual({
      text: 'Developer ran no checks',
      ran: false,
    })
  })

  it('reads the checks step and the developer note on a fix pass too', () => {
    const story = {
      id: 'story',
      startedAt: 1,
      plan: { steps: [{ id: 'fix', name: 'Fix', kind: 'process' }] },
      ledger: [{ id: 's1', stepId: 'fix', status: 'done', startedAt: 1, childRunId: 'fixrun' }],
    } as unknown as StorySignoffProcessRun
    const fixRun = {
      id: 'fixrun',
      parentRunId: 'story',
      startedAt: 2,
      plan: {
        steps: [
          { id: 'implement', kind: 'agent', agentType: 'fixer' },
          { id: 'checks', kind: 'check' },
        ],
      },
      ledger: [
        { id: 'f1', stepId: 'implement', status: 'done', startedAt: 2, runRef: { runId: 'fx' } },
        {
          id: 'f2',
          stepId: 'checks',
          status: 'done',
          startedAt: 3,
          endedAt: 4,
          checks: [buildPassed],
        },
      ],
    } as unknown as StorySignoffProcessRun
    const signoff = buildStorySignoff({
      features: [],
      processRuns: [story, fixRun],
      storyRunId: 'story',
      cliRuns: [run({ id: 'fx', processRunId: 'fixrun' })],
      evidence: [],
    })
    expect(signoff.fixes[0].rows.find((r) => r.id === 'build')?.state).toBe('passed')
    expect(signoff.fixes[0].developerChecks?.text).toBe('Developer ran no checks')
  })
})

describe('signoffSections — the developer’s account of its checks', () => {
  it('shows the developer’s newest checks report in its section’s Report tab, after the verifier’s', () => {
    const evidence = [
      ev({ id: 'ver', runId: 'r', featureId: 'f1', kind: 'report', createdAt: 1 }),
      ev({
        id: 'dev-old',
        runId: 'r',
        featureId: 'f1',
        kind: 'report',
        approach: DEVELOPER_CHECKS_APPROACH,
        createdAt: 2,
      }),
      ev({
        id: 'dev',
        runId: 'r',
        featureId: 'f1',
        kind: 'report',
        approach: DEVELOPER_CHECKS_APPROACH,
        createdAt: 3,
      }),
    ]
    const section = signoffSections(
      { evidenceRunIds: undefined, fixes: [] },
      evidence.map(toEvidenceTile),
    ).get('f1')
    expect(section?.reports.map((t) => t.ref.id)).toEqual(['ver', 'dev'])
    expect(signoffSectionProps(section ?? EMPTY_SIGNOFF_SECTION, undefined).reports).toHaveLength(2)
  })
})

describe('signoffLoadStatus — the project scan', () => {
  it('waits for the scan, but signs off without one when it cannot be read', () => {
    const loaded = { runs: 'loaded', stories: 'loaded', evidence: 'loaded' } as const
    expect(signoffLoadStatus({ ...loaded, checks: 'loading' })).toBe('loading')
    expect(signoffLoadStatus({ ...loaded, checks: 'failed' })).toBe('ready')
    expect(signoffLoadStatus({ ...loaded, checks: 'loaded' })).toBe('ready')
  })
})

describe('buildStorySignoff — a feature its developer-verifier implemented and proved', () => {
  const T = 1_790_347_372_871
  const BASE = 'a'.repeat(40)
  const HEAD = 'b'.repeat(40)
  const storyRun = {
    id: 'story-run',
    startedAt: T,
    plan: {
      steps: [
        {
          id: 'features:f1',
          name: 'Fonts',
          kind: 'process',
          processId: 'feature-self-verified',
          subject: { kind: 'feature', id: 'f1', title: 'Fonts' },
        },
        { id: 'fix', name: 'Fix', kind: 'process', processId: 'fix-default' },
        { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
      ],
      loops: [],
    },
    ledger: [
      {
        id: 's-f1',
        stepId: 'features:f1',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        childRunId: 'f1-run',
        startedAt: T,
      },
    ],
  } as unknown as StorySignoffProcessRun
  const proof = {
    baseSha: BASE,
    headSha: HEAD,
    mode: 'live',
    outcome: 'passed',
    judged: true,
    pairs: [{ subject: 'event-home', beforeId: 'before', afterId: 'after', counted: true }],
    newScreenIds: [],
    recordingIds: [],
  }
  const featureRun = {
    id: 'f1-run',
    featureId: 'f1',
    parentRunId: 'story-run',
    parentStepId: 'features:f1',
    startedAt: T,
    plan: {
      steps: [
        {
          id: 'implement',
          name: 'Implement and prove',
          kind: 'agent',
          agentType: 'developer-verifier',
        },
        { id: 'checks', name: 'Checks', kind: 'check' },
        { id: 'code-review', name: 'Code review', kind: 'judge' },
        { id: 'report', name: 'Report', kind: 'report' },
      ],
      loops: [],
    },
    ledger: [
      {
        id: 'e-i',
        stepId: 'implement',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        summary: '1 before/after pair shows the change (event-home), approved by the reviewer.',
        runRef: { runId: 'dv' },
        proof,
        startedAt: T,
        endedAt: T + 10,
      },
      {
        id: 'e-c',
        stepId: 'checks',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        startedAt: T + 11,
      },
      {
        id: 'e-r',
        stepId: 'code-review',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        review: { verdict: 'approved', reason: 'In scope, proven.' },
        runRef: { runId: 'cr', runner: 'api' },
        startedAt: T + 12,
      },
    ],
  } as unknown as StorySignoffProcessRun
  const shot = (id: string, phase: 'before' | 'after') =>
    ev({
      id,
      runId: 'dv',
      featureId: 'f1',
      kind: 'screenshot',
      phase,
      subject: 'event-home',
      mediaType: 'image/png',
      createdAt: T + 2,
      build: { platform: 'android', sha: BASE, dirty: true, variant: 'android:app:debug' },
    })
  const evidence = [
    shot('before', 'before'),
    shot('after', 'after'),
    ev({
      id: 'dev-report',
      runId: 'dv',
      featureId: 'f1',
      approach: DEVELOPER_CHECKS_APPROACH,
      label: 'Developer verification',
      verdict: 'approved',
      verdictScreens: ['event-home'],
      verificationMode: 'live',
      createdAt: T + 3,
    }),
    ev({
      id: 'review',
      runId: 'dv',
      featureId: 'f1',
      approach: CODE_REVIEW_APPROACH,
      verdict: 'approved',
      createdAt: T + 12,
    }),
  ]
  const signoff = buildStorySignoff({
    features: [{ id: 'f1', title: 'Fonts' }],
    processRuns: [storyRun, featureRun],
    storyRunId: 'story-run',
    cliRuns: [run({ id: 'dv', processRunId: 'f1-run', createdAt: T })],
    evidence,
  })
  const feature = signoff.features[0]!

  it('reads the feature’s proof from its developer-verifier’s own attempt', () => {
    expect(feature.verify?.entry.id).toBe('e-i')
    expect(feature.verify?.review).toMatchObject({ reviewedRunId: 'dv' })
    expect(feature.verdict.key).toBe('proven')
    expect(feature.standing).toBe('passed')
  })

  it('names the one agent that ran it as the developer + verifier', () => {
    expect(feature.agents.map((a) => agentRoleLabel(a.role))).toEqual(['developer + verifier'])
  })

  it('shows the pair the proof counted, its report and its code review', () => {
    const tiles = evidence.map(toEvidenceTile)
    const view = featureVerifyView(feature.verify!, tiles)
    expect(view.accepted.evidence.proof?.countedCount).toBe(1)
    const props = signoffSectionProps(signoffSections(signoff, tiles).get('f1')!, view)
    expect(props.pairs).toHaveLength(1)
    expect(props.reports.map((t) => t.ref.id)).toContain('dev-report')
    expect(props.codeReviews.map((t) => t.ref.id)).toEqual(['review'])
  })
})

describe('buildStorySignoff — a feature’s proof plan', () => {
  const featureRun = (input: Record<string, unknown> | undefined): StorySignoffProcessRun =>
    ({
      id: 'f1-run',
      featureId: 'f1',
      startedAt: 1,
      status: 'succeeded',
      ...(input ? { input } : {}),
      plan: {
        definitionId: 'feature-default',
        definitionScope: 'global',
        definitionVersion: 4,
        name: 'Feature',
        steps: [
          { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
          { id: 'code-review', name: 'Code review', kind: 'judge' },
        ],
        loops: [],
        frozenAt: 0,
      },
      ledger: [
        {
          id: 'i1',
          stepId: 'implement',
          iteration: 1,
          status: 'done',
          outcome: 'passed',
          runRef: { runId: 'dev' },
          startedAt: 2,
        },
        {
          id: 'cr1',
          stepId: 'code-review',
          iteration: 1,
          status: 'done',
          outcome: 'passed',
          review: { verdict: 'approved' },
          startedAt: 3,
        },
      ],
    }) as unknown as StorySignoffProcessRun
  const signoff = (input?: Record<string, unknown>) =>
    buildStorySignoff({
      features: [{ id: 'f1', title: 'ISO dates' }],
      processRuns: [featureRun(input)],
      cliRuns: [run({ id: 'dev', processRunId: 'f1-run', createdAt: 2 })],
      evidence: [],
    })

  it('marks each kind of the plan its run was launched with', () => {
    expect(
      signoff({ proofPlans: { f1: { kinds: ['code-review', 'manual'] } } }).features[0]?.proofPlan,
    ).toEqual([
      { kind: 'code-review', label: 'Code review', word: 'Met', detail: 'Approved.', tone: 'done' },
      {
        kind: 'manual',
        label: 'Manual check',
        word: 'Yours to check',
        detail: 'Left for you to check at sign-off.',
        tone: 'neutral',
      },
    ])
  })

  it('shows no plan for a run launched without one', () => {
    expect(signoff().features[0]).not.toHaveProperty('proofPlan')
  })
})

describe('applyStorySignoffRunUpdate', () => {
  const scope = { projectId: 'p', storyId: 's' }
  const storyRun = (id: string, over: Partial<ProcessRun> = {}) =>
    ({ id, projectId: 'p', storyId: 's', status: 'running', ...over }) as ProcessRun

  it('puts a pushed run of the story in place of the one held, keeping the rest', () => {
    const root = storyRun('root')
    const child = storyRun('child', { parentRunId: 'root' })
    const next = applyStorySignoffRunUpdate(
      [root, child],
      { runId: 'child', run: storyRun('child', { parentRunId: 'root', status: 'succeeded' }) },
      scope,
    )
    expect(next.map((r) => [r.id, r.status])).toEqual([
      ['root', 'running'],
      ['child', 'succeeded'],
    ])
  })

  it('adds a run of the story it did not hold yet — a feature’s run just started', () => {
    const next = applyStorySignoffRunUpdate(
      [storyRun('root')],
      { runId: 'new', run: storyRun('new', { parentRunId: 'root' }) },
      scope,
    )
    expect(next.map((r) => r.id)).toEqual(['root', 'new'])
  })

  it('drops a deleted run', () => {
    const next = applyStorySignoffRunUpdate(
      [storyRun('root'), storyRun('gone')],
      { runId: 'gone', deleted: true },
      scope,
    )
    expect(next.map((r) => r.id)).toEqual(['root'])
  })

  it('hands back the same list for a run of another story or project, or a deletion it never held', () => {
    const held = [storyRun('root')]
    for (const update of [
      { runId: 'x', run: storyRun('x', { storyId: 'other' }) },
      { runId: 'y', run: storyRun('y', { projectId: 'q' }) },
      { runId: 'z', run: storyRun('z', { storyId: undefined }) },
      { runId: 'w', deleted: true },
      { runId: 'v' },
    ]) {
      expect(applyStorySignoffRunUpdate(held, update, scope)).toBe(held)
    }
  })
})

describe('signoffLoadingLabel', () => {
  it('names what the sign-off is still reading, in the order a person reads it', () => {
    expect(
      signoffLoadingLabel({
        runs: 'loading',
        stories: 'loaded',
        evidence: 'loading',
        checks: 'loading',
      }),
    ).toBe('Reading the runs, proof and checks…')
    expect(signoffLoadingLabel({ runs: 'loaded', stories: 'loaded', evidence: 'loading' })).toBe(
      'Reading the proof…',
    )
    expect(signoffLoadingLabel({ runs: 'loading', stories: 'loading', evidence: 'loaded' })).toBe(
      'Reading the story and runs…',
    )
  })

  it('falls back to the plain loading line when nothing is pending or a source failed', () => {
    expect(signoffLoadingLabel({ runs: 'loaded', stories: 'loaded', evidence: 'loaded' })).toBe(
      SIGNOFF_LOADING,
    )
    expect(signoffLoadingLabel({ runs: 'failed', stories: 'loaded', evidence: 'failed' })).toBe(
      SIGNOFF_LOADING,
    )
  })
})

describe('buildStorySignoff — files outside the features’ scope (run 424a4671)', () => {
  it('says which changed files a code review was told lie outside the scope', () => {
    const reviewed = {
      ...proc('pr1', 'f1', ['ra']),
      plan: { steps: [{ id: 'code-review', name: 'Code review', kind: 'judge' }] },
      ledger: [
        { runRef: { runId: 'ra' } },
        {
          id: 'cr',
          stepId: 'code-review',
          status: 'done',
          outsideScope: ['src/agentRunner/agentRunnerOrchestrator.ts'],
        },
      ],
    } as unknown as StorySignoffProcessRun
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [reviewed],
      cliRuns: [run({ id: 'ra' })],
      evidence: [],
    })
    expect(signoff.outsideScope).toEqual(['src/agentRunner/agentRunnerOrchestrator.ts'])
  })

  it('says nothing when every file was in scope', () => {
    const signoff = buildStorySignoff({
      features: [{ id: 'f1', title: 'One' }],
      processRuns: [proc('pr1', 'f1', ['ra'])],
      cliRuns: [run({ id: 'ra' })],
      evidence: [],
    })
    expect(signoff).not.toHaveProperty('outsideScope')
  })
})
