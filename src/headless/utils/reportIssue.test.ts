import { describe, expect, it } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import type { AppNote } from './appNotesTypes'
import type { RecorderResult } from './recorderTypes'
import {
  markedToast,
  overseerElementSelector,
  recordingPillOf,
  recordingRefWithProject,
  regionInPicture,
  reportClock,
  reportIssueMarkRows,
  reportIssueOpenLabel,
  reportIssueReducer,
  reportIssueSeed,
  reportIssueStreamRows,
  reportIssueWhere,
  screenAccessBlocked,
  stoppedAtCap,
  withOverseerProject,
} from './reportIssue'
import { REPORT_ISSUE_IDLE } from './reportIssueConstants'
import type { ReportIssueState, SelectorElement } from './reportIssueTypes'

const context = { type: 'GENERAL' as const, timestamp: '1' }

const overseerNote = (id: string, projectId = ''): AppNote =>
  ({
    id,
    projectId,
    comment: 'Nothing happens',
    targets: [{ kind: 'element', selector: 'html > body', outerHtml: '<body></body>' }],
    source: { kind: 'overseer', path: '/projects/ui', title: 'Home' },
  }) as unknown as AppNote

const appNote = (id: string): AppNote =>
  ({
    id,
    projectId: 'acme',
    comment: '',
    targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 10, height: 10, space: 'app-viewport' } }],
    source: { kind: 'app', projectId: 'acme', url: 'http://acme.test/' },
  }) as unknown as AppNote

const recording = (overrides: Partial<RecorderResult> = {}): RecorderResult => ({
  startedAt: '2026-12-09T14:12:00.000Z',
  durationMs: 45_000,
  clip: { blob: new Blob(['x']), mimeType: 'video/webm' },
  streams: {
    console: [
      { t: 1, level: 'log', text: 'a' },
      { t: 2, level: 'error', text: 'b' },
      { t: 3, level: 'error', text: 'c' },
    ],
    network: [
      { t: 1, kind: 'http', method: 'GET', url: '/a', status: 200 },
      { t: 2, kind: 'http', method: 'GET', url: '/b', status: 500 },
      { t: 3, kind: 'http', method: 'GET', url: '/c', failure: 'net::ERR' },
      { t: 4, kind: 'ws', url: '/ws', direction: 'in', size: 4 },
    ],
    errors: [{ t: 5, message: 'boom', kind: 'error' }],
    dom: Array.from({ length: 1204 }, (_, t) => ({ t, event: { type: 3 } })),
    diagnostics: [{ t: 1, fps: 60 }],
  },
  truncated: {},
  ...overrides,
})

const ref = (overrides: Partial<ChatRecordingRef> = {}): ChatRecordingRef => ({
  clip: '.chat/assistant-1/recording.webm',
  bundle: '.chat/assistant-1/recording.webm.recording',
  streams: ['video', 'console'],
  ticked: ['video'],
  source: { kind: 'overseer', path: '/projects/ui', title: 'Home' },
  ...overrides,
})

const pointing = (overrides: Partial<ReportIssueState> = {}): ReportIssueState => ({
  ...REPORT_ISSUE_IDLE,
  phase: 'pointing',
  context,
  projectId: 'ui',
  ...overrides,
})

describe('reportIssueReducer', () => {
  it('opens report mode on the chat made for it, about the project shown', () => {
    const next = reportIssueReducer(REPORT_ISSUE_IDLE, { type: 'open', context, projectId: 'ui' })
    expect(next).toEqual({ ...REPORT_ISSUE_IDLE, phase: 'pointing', context, projectId: 'ui' })
  })

  it('keeps a report already open when the shortcut is pressed again', () => {
    const open = pointing({ notes: [overseerNote('n1')] })
    expect(reportIssueReducer(open, { type: 'open', context, projectId: 'other' })).toBe(open)
  })

  it('closes to nothing', () => {
    expect(reportIssueReducer(pointing({ notes: [overseerNote('n1')] }), { type: 'close' })).toBe(
      REPORT_ISSUE_IDLE,
    )
  })

  it('keeps the notes picked', () => {
    const notes = [overseerNote('n1')]
    expect(reportIssueReducer(pointing(), { type: 'notes', notes }).notes).toBe(notes)
  })

  it('starts the clip from pointing, clearing an earlier error', () => {
    const next = reportIssueReducer(pointing({ error: 'no' }), { type: 'recording' })
    expect(next.phase).toBe('recording')
    expect(next.error).toBeNull()
  })

  it('records again from the review: the earlier clip and its marks go, the rest stays', () => {
    const review = pointing({
      phase: 'review',
      recording: recording(),
      marks: [{ atMs: 1_000, note: 'x' }],
      capped: true,
      text: 'Broken',
      ticked: ['video', 'network'],
      notes: [overseerNote('n1')],
    })
    const next = reportIssueReducer(review, { type: 'recording' })
    expect(next).toEqual({
      ...review,
      phase: 'recording',
      recording: null,
      marks: [],
      capped: false,
    })
  })

  it('says why the screen was not recorded and stays where it was', () => {
    const next = reportIssueReducer(pointing(), { type: 'recordFailed', error: 'Denied' })
    expect(next.phase).toBe('pointing')
    expect(next.error).toBe('Denied')
  })

  it('marks moments only while the clip runs', () => {
    const running = reportIssueReducer(pointing(), { type: 'recording' })
    const marked = reportIssueReducer(running, { type: 'mark', atMs: 41_000 })
    expect(marked.marks).toEqual([{ atMs: 41_000, note: '' }])
    expect(reportIssueReducer(pointing(), { type: 'mark', atMs: 1 }).marks).toEqual([])
  })

  it('opens the review once stopped, saying whether it stopped at the cap', () => {
    const running = reportIssueReducer(pointing(), { type: 'recording' })
    const result = recording()
    const next = reportIssueReducer(running, { type: 'stopped', recording: result, capped: true })
    expect(next.phase).toBe('review')
    expect(next.recording).toBe(result)
    expect(next.capped).toBe(true)
  })

  it('ignores a stop that comes when no clip runs', () => {
    const open = pointing()
    expect(
      reportIssueReducer(open, { type: 'stopped', recording: recording(), capped: false }),
    ).toBe(open)
  })

  it('writes and removes the notes of marked moments', () => {
    const review = pointing({
      phase: 'review',
      marks: [
        { atMs: 1_000, note: '' },
        { atMs: 2_000, note: '' },
      ],
    })
    const noted = reportIssueReducer(review, { type: 'markNote', index: 1, note: 'Goes blank' })
    expect(noted.marks[1]).toEqual({ atMs: 2_000, note: 'Goes blank' })
    expect(reportIssueReducer(noted, { type: 'markRemove', index: 0 }).marks).toEqual([
      { atMs: 2_000, note: 'Goes blank' },
    ])
  })

  it('ticks a stream into the message and out again', () => {
    const ticked = reportIssueReducer(pointing(), { type: 'tick', stream: 'network' })
    expect(ticked.ticked).toEqual(['video', 'network'])
    expect(reportIssueReducer(ticked, { type: 'tick', stream: 'network' }).ticked).toEqual([
      'video',
    ])
  })

  it('keeps the video in the message: the clip always goes', () => {
    const state = pointing()
    expect(reportIssueReducer(state, { type: 'tick', stream: 'video' })).toBe(state)
  })

  it('keeps the project picked and the message written', () => {
    const next = reportIssueReducer(
      reportIssueReducer(pointing(), { type: 'project', projectId: '' }),
      { type: 'text', text: 'Fails' },
    )
    expect(next.projectId).toBe('')
    expect(next.text).toBe('Fails')
  })

  it('opens the Assistant from the review or straight from the bar', () => {
    expect(reportIssueReducer(pointing({ phase: 'review' }), { type: 'openAssistant' }).phase).toBe(
      'opening',
    )
    expect(reportIssueReducer(pointing(), { type: 'openAssistant' }).phase).toBe('opening')
    const running = pointing({ phase: 'recording' })
    expect(reportIssueReducer(running, { type: 'openAssistant' })).toBe(running)
  })

  it('keeps everything when opening fails: back to the review with the reason', () => {
    const opening = pointing({ phase: 'opening', recording: recording(), text: 'Fails' })
    const next = reportIssueReducer(opening, { type: 'openFailed', error: 'Upload failed' })
    expect(next).toEqual({ ...opening, phase: 'review', error: 'Upload failed' })
  })

  it('goes back to the bar when notes alone failed to open', () => {
    const opening = pointing({ phase: 'opening' })
    expect(reportIssueReducer(opening, { type: 'openFailed', error: 'x' }).phase).toBe('pointing')
  })

  it('ends the report once the Assistant opened', () => {
    expect(reportIssueReducer(pointing({ phase: 'opening' }), { type: 'opened' })).toBe(
      REPORT_ISSUE_IDLE,
    )
  })

  it('takes nothing while closed', () => {
    expect(reportIssueReducer(REPORT_ISSUE_IDLE, { type: 'recording' })).toBe(REPORT_ISSUE_IDLE)
    expect(reportIssueReducer(REPORT_ISSUE_IDLE, { type: 'text', text: 'x' })).toBe(
      REPORT_ISSUE_IDLE,
    )
  })
})

describe('reportClock', () => {
  it('reads minutes and seconds', () => {
    expect(reportClock(0)).toBe('0:00')
    expect(reportClock(45_900)).toBe('0:45')
    expect(reportClock(300_000)).toBe('5:00')
    expect(reportClock(3_725_000)).toBe('62:05')
  })

  it('never reads below zero', () => {
    expect(reportClock(-5)).toBe('0:00')
  })
})

describe('recordingPillOf', () => {
  it('reads the time run and the longest clip', () => {
    expect(recordingPillOf(45_000, 300_000)).toEqual({
      elapsed: '0:45',
      cap: 'of 5:00',
      warn: false,
      progress: 0.15,
    })
  })

  it('counts down in amber near the cap', () => {
    expect(recordingPillOf(280_000, 300_000)).toEqual({
      elapsed: '4:40',
      cap: '0:20 left',
      warn: true,
      progress: 280 / 300,
    })
  })

  it('never runs past the cap', () => {
    expect(recordingPillOf(310_000, 300_000).progress).toBe(1)
    expect(recordingPillOf(310_000, 300_000).cap).toBe('0:00 left')
  })
})

describe('markedToast', () => {
  it('says when the moment was marked', () => {
    expect(markedToast(41_200)).toBe('Marked 0:41 · add a note when you review')
  })
})

describe('reportIssueWhere', () => {
  it('names Overseer, the project and the screen', () => {
    expect(reportIssueWhere({ projectTitle: 'TheFactory UI', screen: 'Home' })).toBe(
      'Overseer · TheFactory UI · Home',
    )
  })

  it('leaves out what is not there', () => {
    expect(reportIssueWhere({ screen: 'Assistant' })).toBe('Overseer · Assistant')
    expect(reportIssueWhere({ projectTitle: ' ', screen: '' })).toBe('Overseer')
  })
})

describe('reportIssueOpenLabel', () => {
  it('counts the notes it hands over', () => {
    expect(reportIssueOpenLabel(0)).toBe('Open in Assistant')
    expect(reportIssueOpenLabel(1)).toBe('Open in Assistant · 1 note')
    expect(reportIssueOpenLabel(2)).toBe('Open in Assistant · 2 notes')
  })
})

describe('reportIssueStreamRows', () => {
  it('lists every stream recorded with what it holds, only Video ticked at first', () => {
    expect(reportIssueStreamRows(recording(), ['video'], 2)).toEqual([
      {
        stream: 'video',
        name: 'Video',
        detail: '0:45 · 2 marks',
        ticked: true,
        fixed: true,
        state: 'In the message',
      },
      {
        stream: 'console',
        name: 'Console',
        detail: '3 lines, 2 errors',
        ticked: false,
        fixed: false,
        state: 'Kept in the recording',
      },
      {
        stream: 'network',
        name: 'Network',
        detail: '3 requests, 2 failed',
        ticked: false,
        fixed: false,
        state: 'Kept in the recording',
      },
      {
        stream: 'errors',
        name: 'Errors',
        detail: '1',
        ticked: false,
        fixed: false,
        state: 'Kept in the recording',
      },
      {
        stream: 'dom',
        name: 'Page changes',
        detail: '1,204 events',
        ticked: false,
        fixed: false,
        state: 'Kept in the recording',
      },
      {
        stream: 'diagnostics',
        name: 'Diagnostics',
        detail: 'frame rate, memory',
        ticked: false,
        fixed: false,
        state: 'Kept in the recording',
      },
    ])
  })

  it('leaves out counts of nothing, and streams not recorded', () => {
    const rows = reportIssueStreamRows(
      recording({
        clip: null,
        streams: {
          console: [{ t: 1, level: 'log', text: 'a' }],
          network: [{ t: 1, kind: 'http', url: '/a', status: 200 }],
          dom: [{ t: 1, event: { type: 2 } }],
        },
      }),
      ['console'],
      0,
    )
    expect(rows.map((row) => [row.stream, row.detail, row.ticked])).toEqual([
      ['console', '1 line', true],
      ['network', '1 request', false],
      ['dom', '1 event', false],
    ])
  })

  it('shows the video ticked and fixed even when its tick is missing', () => {
    expect(reportIssueStreamRows(recording(), [], 0)[0]).toMatchObject({
      stream: 'video',
      ticked: true,
      fixed: true,
      state: 'In the message',
    })
  })

  it('has no rows without a recording', () => {
    expect(reportIssueStreamRows(null, ['video'], 0)).toEqual([])
  })
})

describe('reportIssueMarkRows', () => {
  it('places each mark on the scrubber by its time', () => {
    expect(
      reportIssueMarkRows(
        [
          { atMs: 18_000, note: 'Pressed Run sign-off' },
          { atMs: 45_000, note: '' },
        ],
        45_000,
      ),
    ).toEqual([
      { index: 0, time: '0:18', note: 'Pressed Run sign-off', at: 0.4 },
      { index: 1, time: '0:45', note: '', at: 1 },
    ])
  })

  it('keeps a mark past the end on the end, and a clip of nothing at the start', () => {
    expect(reportIssueMarkRows([{ atMs: 9_000, note: '' }], 5_000)[0]?.at).toBe(1)
    expect(reportIssueMarkRows([{ atMs: 0, note: '' }], 0)[0]?.at).toBe(0)
  })
})

describe('stoppedAtCap', () => {
  it('is true only for a clip as long as the cap, within a second', () => {
    expect(stoppedAtCap(300_000, 300_000)).toBe(true)
    expect(stoppedAtCap(299_200, 300_000)).toBe(true)
    expect(stoppedAtCap(298_000, 300_000)).toBe(false)
  })
})

describe('overseerElementSelector', () => {
  const element = (
    localName: string,
    parentElement: SelectorElement | null,
    previousElementSibling: SelectorElement | null = null,
  ): SelectorElement => ({ localName, parentElement, previousElementSibling })

  it('walks up to the root, each step by its place among its kind', () => {
    const html = element('html', null)
    const body = element('body', html)
    const div = element('div', body)
    const span = element('span', body, div)
    const button = element('button', body, element('button', body, span))
    expect(overseerElementSelector(button)).toBe(
      'html:nth-of-type(1) > body:nth-of-type(1) > button:nth-of-type(2)',
    )
  })
})

describe('withOverseerProject', () => {
  it('puts the project picked on notes made on Overseer, leaving app notes as they are', () => {
    const notes = [overseerNote('a'), appNote('b')]
    const next = withOverseerProject(notes, 'ui')
    expect(next[0]?.projectId).toBe('ui')
    expect(next[1]).toBe(notes[1])
  })

  it('clears it for none', () => {
    expect(withOverseerProject([overseerNote('a', 'ui')], '')[0]?.projectId).toBe('')
  })
})

describe('recordingRefWithProject', () => {
  it('names the project picked on a recording of Overseer', () => {
    expect(recordingRefWithProject(ref(), 'ui').source).toEqual({
      kind: 'overseer',
      path: '/projects/ui',
      title: 'Home',
      projectId: 'ui',
    })
  })

  it('names none for none', () => {
    const named = ref({ source: { kind: 'overseer', path: '/', title: 'Home', projectId: 'ui' } })
    expect(recordingRefWithProject(named, '').source).toEqual({
      kind: 'overseer',
      path: '/',
      title: 'Home',
    })
  })

  it('leaves another kind of recording as it is', () => {
    const app = ref({ source: { kind: 'app', projectId: 'acme', url: 'http://acme.test' } })
    expect(recordingRefWithProject(app, 'ui')).toBe(app)
    const bare = ref({ source: undefined })
    expect(recordingRefWithProject(bare, 'ui')).toBe(bare)
  })
})

describe('reportIssueSeed', () => {
  it('hands the message, the notes, the recording and its marked moments as notes over, all about the project', () => {
    const seed = reportIssueSeed({
      text: '  Fails after sign-off ',
      notes: [overseerNote('a')],
      ref: ref(),
      marks: [
        { atMs: 18_040, note: 'Pressed Run sign-off' },
        { atMs: 41_000, note: '' },
      ],
      projectId: 'ui',
    })
    expect(seed.text).toBe('Fails after sign-off')
    expect(seed.notes?.[0]?.projectId).toBe('ui')
    expect(seed.recordings?.[0]?.source).toMatchObject({ projectId: 'ui' })
    const clip = '.chat/assistant-1/recording.webm'
    expect(seed.notes).toHaveLength(3)
    expect(seed.notes?.slice(1)).toEqual([
      {
        id: expect.stringMatching(/^app-note-/),
        projectId: 'ui',
        comment: 'Pressed Run sign-off',
        targets: [{ kind: 'moment', timeSec: 18 }],
        source: { kind: 'attachment', file: clip, media: 'video', title: 'recording.webm' },
        kind: 'mark',
      },
      expect.objectContaining({ comment: '', targets: [{ kind: 'moment', timeSec: 41 }] }),
    ])
    expect(new Set(seed.notes?.map((note) => note.id)).size).toBe(3)
  })

  it('hands notes alone over without a recording or marks', () => {
    const seed = reportIssueSeed({
      text: '',
      notes: [overseerNote('a')],
      ref: null,
      marks: [{ atMs: 1_000, note: '' }],
      projectId: '',
    })
    expect(seed).toEqual({ notes: [overseerNote('a')] })
  })

  it('keeps no marks for a recording with no clip', () => {
    const seed = reportIssueSeed({
      text: 'x',
      notes: [],
      ref: ref({ clip: null }),
      marks: [{ atMs: 1_000, note: '' }],
      projectId: '',
    })
    expect(seed.notes).toBeUndefined()
    expect(seed.recordings).toHaveLength(1)
  })
})

describe('screenAccessBlocked', () => {
  it('is blocked only once the person said no', () => {
    expect(screenAccessBlocked('denied')).toBe(true)
    expect(screenAccessBlocked('granted')).toBe(false)
    expect(screenAccessBlocked('not-determined')).toBe(false)
    expect(screenAccessBlocked('unknown')).toBe(false)
  })
})

describe('regionInPicture', () => {
  const viewport = { width: 1440, height: 900 }
  const image = { width: 2880, height: 1800 }

  it('finds Overseer under the bar in the picture’s own pixels', () => {
    expect(regionInPicture({ x: 0, y: 48, width: 1440, height: 852 }, viewport, image)).toEqual({
      x: 0,
      y: 96,
      width: 2880,
      height: 1704,
    })
  })

  it('keeps only what lies inside the window', () => {
    expect(regionInPicture({ x: -10, y: 40, width: 1500, height: 900 }, viewport, image)).toEqual({
      x: 0,
      y: 80,
      width: 2880,
      height: 1720,
    })
  })

  it('has nothing to cut when the region is the whole picture, empty or outside it', () => {
    expect(regionInPicture({ x: 0, y: 0, width: 1440, height: 900 }, viewport, image)).toBeNull()
    expect(regionInPicture({ x: 0, y: 0, width: 0, height: 900 }, viewport, image)).toBeNull()
    expect(regionInPicture({ x: 0, y: 950, width: 100, height: 100 }, viewport, image)).toBeNull()
    expect(
      regionInPicture({ x: 0, y: 0, width: 10, height: 10 }, { width: 0, height: 0 }, image),
    ).toBeNull()
  })
})
