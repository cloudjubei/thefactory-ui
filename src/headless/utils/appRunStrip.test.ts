import { describe, expect, it } from 'vitest'
import type { ProcessParkReason, ProcessRun } from 'thefactory-tools/types'

import {
  STRIP_STEPS,
  STRIP_TRANSCRIPTS,
  stripEntry,
  stripParked,
  stripRun,
  stripRunAt,
  stripSiteAsk,
  type StripMoment,
} from '../../testing/appRunStripRuns'
import { appRunStripPressed, appRunStripRun, appRunStripView } from './appRunStrip'
import { APP_RUN_STRIP_COPY } from './appRunStripConstants'
import type { AppRunStripView } from './appRunStripTypes'
import { cliTranscriptToMessages } from './cliRunner'

const activity = [
  { entryId: 'research-1', messages: cliTranscriptToMessages(STRIP_TRANSCRIPTS['talk-research']!) },
]
const at = (moment: StripMoment) => appRunStripView({ run: stripRunAt(moment) })
const labels = (view: AppRunStripView) => view.answers.map((answer) => answer.label)

describe('appRunStripRun', () => {
  const { oneShot: _oneShot, ...plan } = stripRun().plan
  const ordinary = stripRun({ id: 'ordinary', plan })
  const nested = stripRun({ id: 'nested', parentRunId: 'x', status: 'parked' })
  const mine = stripRun({ id: 'mine' })

  it('in Dev takes the first root one-shot run, past ordinary and nested ones', () => {
    expect(appRunStripRun([ordinary, nested, mine, stripRun({ id: 'older' })], 'dev')).toBe(mine)
    expect(appRunStripRun([ordinary], 'dev')).toBeUndefined()
  })

  it('in Template takes any root run, as no other tab shows it there', () => {
    expect(appRunStripRun([nested, ordinary, mine], 'template')).toBe(ordinary)
    expect(appRunStripRun([nested], 'template')).toBeUndefined()
  })

  it.each(['dev', 'template'] as const)(
    'in %s takes one that waits before one that works, and both before a newer one that ended',
    (view) => {
      const ended = stripRun({ id: 'ended', status: 'succeeded' })
      const works = stripRun({ id: 'works', status: 'running' })
      const waits = stripRun({ id: 'waits', status: 'parked' })
      expect(appRunStripRun([ended, works, waits], view)).toBe(waits)
      expect(appRunStripRun([ended, works], view)).toBe(works)
      expect(appRunStripRun([ended, stripRun({ id: 'old', status: 'failed' })], view)).toBe(ended)
    },
  )
})

describe('appRunStripView', () => {
  it('working: the step it is on and the newest thing that happened', () => {
    const view = appRunStripView({ run: stripRunAt('researching'), activity })
    expect(view).toMatchObject({
      state: 'working',
      title: 'Research',
      line: 'Found: three other bakeries within ten minutes’ walk',
      canStop: true,
      canDismiss: false,
      answers: [],
    })
    expect(view.progress).toBeCloseTo(0.1)
  })

  it('tells what happened newest first, in plain words only', () => {
    const { feed } = appRunStripView({ run: stripRunAt('researching'), activity })
    expect(feed.map((line) => `${line.time} ${line.text}`)).toEqual([
      '14:06 Found: three other bakeries within ten minutes’ walk',
      '14:05 Found: small units rent for 85 to 120 a square metre',
      '14:04 Reading a page on example.com',
      '14:04 Looking up: shop rents in the area',
      '14:03 Wrote 8 questions for you.',
      '14:02 Started: Research',
    ])
  })

  it('shows the steps done, current and to come', () => {
    const view = at('writing')
    expect(view.title).toBe('Write the plan')
    expect(view.steps.map((step) => step.state)).toEqual(['done', 'done', 'done', 'now', 'next'])
    expect(view.progress).toBeCloseTo(0.7)
    expect(view.feed.map((line) => line.text)).toContain(
      'Research finished: 41 sources, 45 findings',
    )
  })

  it('draws the steps one step expanded into as one', () => {
    const [first, ...rest] = STRIP_STEPS
    const plan = {
      ...stripRun().plan,
      steps: [first!, ...['a', 'b'].map((id) => ({ ...rest[0]!, id, fanOut: 'numbers' }))],
    }
    const view = appRunStripView({
      run: stripRun({
        plan,
        cursor: { stepId: 'a', iteration: 1 },
        ledger: [stripEntry('research', 1, 2), stripEntry('a', 2, 3), stripEntry('b', 2)],
      }),
    })
    expect(view.steps).toEqual([
      { id: 'research', name: 'Research', state: 'done' },
      { id: 'a', name: 'Set up the numbers', state: 'now' },
    ])
  })

  it('needs you: names the site and answers as the run page does', () => {
    const view = at('needs-you')
    expect(view.title).toBe('Needs you')
    expect(view.line).toBe('It wants to open a page on a site it has not used before: example.org')
    expect(view.answers).toEqual([
      {
        key: 'allow',
        label: 'Allow',
        primary: true,
        action: { kind: 'resume', choice: 'allow' },
      },
      {
        key: 'decline',
        label: 'Don’t allow',
        action: {
          kind: 'resume',
          choice: 'decline',
          note: 'Not allowed. Carry on without it.',
        },
      },
    ])
  })

  it('takes several permissions one at a time', () => {
    const run = stripRunAt('several')
    const first = appRunStripView({ run })
    expect(first.line).toMatch(/example\.org \(1 of 2\)$/)
    expect(first.answers[0]!.action).toEqual({
      kind: 'request',
      actionId: 'ask-1',
      choice: 'allow',
    })
    const ask = run.park!.ask!
    const next = appRunStripView({
      run: {
        ...run,
        park: {
          ...run.park!,
          ask: {
            ...ask,
            items: ask.items!.map((item, i) =>
              i === 0 ? { ...item, answer: { choice: 'allow', at: 1 } } : item,
            ),
          },
        },
      },
    })
    expect(next.line).toMatch(/rents\.example\.com \(2 of 2\)$/)
    expect(next.stopKey).not.toBe(first.stopKey)
  })

  it.each([
    ['a tool it cannot name plainly', stripRunAt('open-only')],
    ['any site at all', stripParked({ ask: stripSiteAsk('*.example.org') })],
    ['words in place of a site', stripParked({ ask: stripSiteAsk('example.org and more') })],
  ])('never offers Allow for %s: it opens the full run', (_name, run: ProcessRun) => {
    const view = appRunStripView({ run })
    expect(view.state).toBe('needs-you')
    expect(view.answers.map((answer) => answer.action.kind)).toEqual(['open'])
    expect(JSON.stringify(view)).not.toContain('runCommand')
  })

  it('a question: its ready answers, or the person’s own words', () => {
    const view = at('question')
    expect(view.line).toBe('Will customers only take goods away, or sit down too?')
    expect(labels(view)).toEqual(['Takeaway only', 'Both'])
    expect(view.answers[1]!.action).toEqual({ kind: 'resume', choice: 'more-info', note: 'Both' })
    expect(view.reply).toEqual({ choice: 'more-info' })
  })

  it('a question too long to ask here opens the full run rather than being cut', () => {
    const ask = stripRunAt('question').park!.ask!
    const long = 'Would you rather open early? '.repeat(20)
    const view = appRunStripView({
      run: stripParked({
        ask: { ...ask, request: { ...ask.request!, args: { question: long } } },
      }),
    })
    expect(view.line).toBe('It has a question for you.')
    expect(labels(view)).toEqual(['Open to answer'])
    expect(view.reply).toBeUndefined()
  })

  it('a check for the person: approve it, or look closer', () => {
    const view = at('gate')
    expect(view.line).toBe('There is something ready for you to check.')
    expect(view.answers.map((answer) => answer.action)).toEqual([
      { kind: 'resume', choice: 'approve' },
      { kind: 'open' },
    ])
  })

  it('a check that decides how work comes in opens the full run', () => {
    const run = stripRunAt('gate')
    const { repoEffects: _none, ...plan } = run.plan
    const view = appRunStripView({
      run: {
        ...run,
        plan: {
          ...plan,
          steps: plan.steps.slice(0, 3),
        },
        workBranch: { projectId: 'corner-bakery', branch: 'work', baseRef: 'main' } as never,
      },
    })
    expect(view.answers.map((answer) => answer.action.kind)).toEqual(['open'])
  })

  it.each([
    ['time-spent', 'retry'],
    ['turn-limit', 'retry'],
    ['budget-spent', 'open'],
    ['integration-failed', 'open'],
    ['already-built', 'open'],
  ] as [ProcessParkReason, string][])('%s needs the person: %s', (reason, kind) => {
    const view = appRunStripView({ run: stripParked({ reason }) })
    expect(view.state).toBe('needs-you')
    expect(view.answers[0]!.action.kind).toBe(kind)
  })

  it.each(['step-errored', 'step-failed', 'step-unchecked', 'loop-exhausted'] as const)(
    '%s reads as stopped, with Try again',
    (reason) => {
      const view = appRunStripView({ run: stripParked({ reason }) })
      expect(view).toMatchObject({
        state: 'stopped',
        title: 'Stopped working',
        line: 'Something went wrong. What was done so far is kept.',
      })
      expect(labels(view)).toEqual(['Try again'])
      expect(view.answers[0]!.action.kind).toBe('retry')
    },
  )

  it('failed: says why in plain words, never the raw error', () => {
    const view = at('failed')
    expect(view.line).toBe('The model’s sign-in ran out. What was done so far is kept.')
    expect(labels(view)).toEqual(['Try again'])
    expect(JSON.stringify(view)).not.toContain('401')
    expect(view.feed[0]!.text).toBe('Write the plan stopped')
  })

  it('stopped by the person: can be taken up again or put away', () => {
    const view = at('stopped')
    expect(view).toMatchObject({ state: 'stopped', title: 'Stopped', canStop: false })
    expect(view.canDismiss).toBe(true)
    expect(view.answers[0]!.action).toEqual({ kind: 'revive' })
  })

  it('an ended run nothing can take up offers no Try again', () => {
    const view = appRunStripView({ run: stripRun({ status: 'failed' }) })
    expect(view.answers).toEqual([])
    expect(view.canDismiss).toBe(true)
  })

  it('a paused agent is taken up where it was when it can be', () => {
    const pause = {
      stepId: 'research',
      entryId: 'research-1',
      runner: 'cli' as const,
      cause: 'asleep' as const,
      reason: 'x',
      since: 1,
      canResume: true,
      actions: ['resume' as const, 'retry' as const, 'stop' as const],
    }
    const paused = (over: object) =>
      appRunStripView({ run: { ...stripRun(), agentPause: { ...pause, ...over } } })
    expect(paused({}).line).toBe('The computer went to sleep. What was done so far is kept.')
    expect(paused({}).answers[0]!.action).toEqual({ kind: 'pause', action: 'resume' })
    expect(paused({ canResume: false }).answers[0]!.action).toEqual({
      kind: 'pause',
      action: 'retry',
    })
  })

  it('waiting on other work asks nothing', () => {
    expect(at('waiting')).toMatchObject({ state: 'waiting', answers: [], canStop: true })
    expect(appRunStripView({ run: stripRun({ status: 'pending', ledger: [] }) })).toMatchObject({
      state: 'waiting',
      line: 'Waiting for its turn.',
    })
  })

  it('finished: the title is ready, all steps done, only Dismiss', () => {
    const view = at('finished')
    expect(view).toMatchObject({
      state: 'finished',
      title: 'Corner bakery plan is ready',
      line: 'Checked every figure and noted three risks',
      progress: 1,
      answers: [],
      canStop: false,
      canDismiss: true,
    })
    expect(view.steps.every((step) => step.state === 'done')).toBe(true)
  })

  it('answers a stop mirrored from a nested run on that run, once it is read', () => {
    const run = stripParked({ childRunId: 'child', message: 'Nested' })
    expect(labels(appRunStripView({ run }))).toEqual(['Open to answer'])
    const nested = { ...stripRunAt('needs-you'), id: 'child', parentRunId: run.id }
    const view = appRunStripView({ run, nested })
    expect(labels(view)).toEqual(['Allow', 'Don’t allow'])
    expect(view.runId).toBe(run.id)
  })

  it('uses only plain words of its own', () => {
    for (const copy of Object.values(APP_RUN_STRIP_COPY)) {
      if (typeof copy === 'string') expect(copy).not.toMatch(/\b(land|run|tool|agent|process)/i)
    }
  })
})

describe('appRunStripPressed', () => {
  it('shows a press at once, with nothing left to press', () => {
    const view = at('needs-you')
    const pressed = appRunStripPressed(view, { kind: 'answer', stopKey: view.stopKey })
    expect(pressed).toMatchObject({ state: 'working', title: 'Research', answers: [] })
    expect(pressed.canStop).toBe(false)
    const stopped = appRunStripPressed(view, { kind: 'stop', stopKey: view.stopKey })
    expect(stopped).toMatchObject({ state: 'stopped', title: 'Stopped' })
  })

  it('leaves the view alone once the run moved on', () => {
    const view = at('writing')
    expect(appRunStripPressed(view, { kind: 'answer', stopKey: 'before' })).toBe(view)
    expect(appRunStripPressed(view, undefined)).toBe(view)
  })
})
