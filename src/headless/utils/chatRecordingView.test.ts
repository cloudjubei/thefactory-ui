import { describe, expect, it } from 'vitest'
import type { ChatRecordingRef, RecordingSource } from 'thefactory-tools/types'
import type { AppNote } from './appNotesTypes'
import {
  evidenceProjectOf,
  evidenceProjectOptions,
  recordingClips,
  recordingDraftLine,
  recordingAppNotesOf,
  recordingSentLine,
  recordingTickRows,
  recordingTitle,
  withEvidenceProject,
  withRecordingTick,
  withoutRecording,
  replaceRecording,
  sentNoteWhere,
  sentRecordingTitle,
  filesBesideRecordings,
  recordingRefsOf,
  recordingLengthOf,
} from './chatRecordingView'
import { CHAT_RECORDING_TEXT } from './chatRecordingViewConstants'

const overseer: RecordingSource = { kind: 'overseer', path: '/', title: 'Home', projectId: 'ui' }

const ref = (over: Partial<ChatRecordingRef> = {}): ChatRecordingRef => ({
  clip: '.factory/attachments/c/clip.webm',
  bundle: '.factory/attachments/c/clip.webm.recording',
  streams: ['video', 'console', 'network', 'errors', 'dom', 'diagnostics'],
  ticked: ['video'],
  source: overseer,
  ...over,
})

const note = (id: string, source?: AppNote['source'], projectId = 'ui'): AppNote =>
  ({
    id,
    projectId,
    comment: '',
    targets: [{ kind: 'element', selector: '#a', outerHtml: '<a/>' }],
    ...(source ? { source } : {}),
  }) as AppNote

const overseerNote = (id: string, projectId = 'ui') =>
  note(id, { kind: 'overseer', path: '/', title: 'Home' }, projectId)

describe('recordingTitle', () => {
  it('names Overseer, the project when given, and the screen', () => {
    expect(recordingTitle(overseer)).toBe('Recording · Overseer · Home')
    expect(recordingTitle(overseer, 'TheFactory UI')).toBe(
      'Recording · Overseer · TheFactory UI · Home',
    )
  })

  it('names a recording of the in-app browser by the page it began on', () => {
    expect(
      recordingTitle({ kind: 'browser', sessionId: 's', url: 'https://acme.com/pricing/' }),
    ).toBe('Recording · acme.com/pricing')
  })

  it('names a recording of the in-app browser by its first page’s title when it had one', () => {
    expect(
      recordingTitle({
        kind: 'browser',
        sessionId: 's',
        url: 'https://acme.com/pricing/',
        title: ' Acme pricing ',
      }),
    ).toBe('Recording · Acme pricing')
  })

  it('falls back to the path of an untitled screen', () => {
    expect(recordingTitle({ kind: 'overseer', path: '/stories', title: ' ' })).toBe(
      'Recording · Overseer · /stories',
    )
  })

  it('names an app, a website or an agent session by what they hold', () => {
    expect(
      recordingTitle({ kind: 'app', projectId: 'p', url: 'http://a/b', title: 'Billing' }),
    ).toBe('Recording · Billing')
    expect(recordingTitle({ kind: 'app', projectId: 'p', url: 'http://a/b' })).toBe(
      'Recording · http://a/b',
    )
    expect(recordingTitle({ kind: 'website', url: 'https://acme.dev/x' })).toBe(
      'Recording · https://acme.dev/x',
    )
    expect(recordingTitle({ kind: 'agent-session', sessionId: 'ui-1' })).toBe(
      'Recording · Agent session',
    )
  })

  it('is just Recording with no source', () => {
    expect(recordingTitle(undefined)).toBe('Recording')
  })
})

describe('recordingDraftLine', () => {
  it('names the pages visited of a recording of the in-app browser', () => {
    expect(
      recordingDraftLine(ref({ streams: ['video', 'pages'], ticked: ['video', 'pages'] })),
    ).toBe('Video and pages in the message')
    expect(recordingDraftLine(ref({ streams: ['video', 'pages'], ticked: ['video'] }))).toBe(
      'Video in the message · pages kept in the recording',
    )
  })

  it('says the video goes in the message and the rest stays in the recording', () => {
    expect(recordingDraftLine(ref())).toBe(
      'Video in the message · console, network, errors, page changes, diagnostics kept in the recording',
    )
  })

  it('lists several ticked streams with and', () => {
    expect(recordingDraftLine(ref({ ticked: ['video', 'network', 'errors'] }))).toBe(
      'Video, network and errors in the message · console, page changes, diagnostics kept in the recording',
    )
  })

  it('says all of it stays when nothing is ticked, and all goes when everything is', () => {
    expect(recordingDraftLine(ref({ clip: null, streams: ['console', 'dom'], ticked: [] }))).toBe(
      'Console and page changes kept in the recording',
    )
    expect(
      recordingDraftLine(ref({ streams: ['video', 'console'], ticked: ['video', 'console'] })),
    ).toBe('Video and console in the message')
  })

  it('always puts a clip’s video in the message, ticked or not', () => {
    expect(recordingDraftLine(ref({ streams: ['video', 'console'], ticked: [] }))).toBe(
      'Video in the message · console kept in the recording',
    )
  })
})

describe('recordingSentLine', () => {
  it('names only what is kept when the video alone was ticked', () => {
    expect(recordingSentLine(ref())).toBe(
      'Kept in the recording: console, network, errors, page changes, diagnostics',
    )
  })

  it('adds what went in the message besides the clip', () => {
    expect(recordingSentLine(ref({ ticked: ['video', 'network'] }))).toBe(
      'Kept in the recording: console, errors, page changes, diagnostics · In the message: network',
    )
  })

  it('never names a clip’s video as kept, its card shows it; nothing when nothing is left', () => {
    expect(recordingSentLine(ref({ streams: ['video', 'console'], ticked: ['console'] }))).toBe(
      'In the message: console',
    )
    expect(recordingSentLine(ref({ streams: ['video'], ticked: ['video'] }))).toBe('')
  })

  it('names what a recording with no clip kept', () => {
    expect(recordingSentLine(ref({ clip: null, streams: ['console'], ticked: [] }))).toBe(
      'Kept in the recording: console',
    )
  })
})

describe('recordingTickRows', () => {
  it('lists the streams the recording holds, in the review’s order, with their ticks', () => {
    expect(recordingTickRows(ref({ streams: ['network', 'video'], ticked: ['video'] }))).toEqual([
      { stream: 'video', name: 'Video', ticked: true, fixed: true, label: 'Video in the message' },
      {
        stream: 'network',
        name: 'Network',
        ticked: false,
        fixed: false,
        label: 'Network in the message',
      },
    ])
  })

  it('shows a clip’s video ticked and fixed even when its tick is missing', () => {
    expect(recordingTickRows(ref({ streams: ['video'], ticked: [] }))[0]).toMatchObject({
      ticked: true,
      fixed: true,
    })
  })
})

describe('withRecordingTick', () => {
  it('ticks a stream in and out, keeping the review’s order', () => {
    const on = withRecordingTick(ref(), 'errors')
    expect(on.ticked).toEqual(['video', 'errors'])
    expect(withRecordingTick(on, 'errors').ticked).toEqual(['video'])
    expect(withRecordingTick(withRecordingTick(ref(), 'dom'), 'console').ticked).toEqual([
      'video',
      'console',
      'dom',
    ])
  })

  it('leaves the video of a recording with a clip in the message', () => {
    const clipped = ref()
    expect(withRecordingTick(clipped, 'video')).toBe(clipped)
  })

  it('leaves a stream the recording does not hold alone', () => {
    const held = ref({ streams: ['video'] })
    expect(withRecordingTick(held, 'console')).toBe(held)
  })
})

describe('recording notes', () => {
  const on = (id: string, file: string): AppNote => ({
    id,
    projectId: '',
    comment: '',
    targets: [{ kind: 'moment', timeSec: 3 }],
    source: { kind: 'attachment', file, media: 'video' },
  })
  const notes = [
    on('a', '.factory/attachments/c/clip.webm'),
    on('b', '.factory/attachments/c/other.webm'),
  ]

  it('finds the notes on a recording’s clip, and none without one', () => {
    expect(recordingAppNotesOf(notes, ref())).toEqual([notes[0]])
    expect(recordingAppNotesOf(notes, ref({ clip: null }))).toEqual([])
  })

  it('lists the clips of recordings that have one', () => {
    expect(recordingClips([ref(), ref({ clip: null, bundle: 'b.recording' })])).toEqual([
      '.factory/attachments/c/clip.webm',
    ])
    expect(recordingClips(undefined)).toEqual([])
  })
})

describe('withoutRecording', () => {
  it('drops the recording with that bundle', () => {
    const other = ref({ bundle: 'x.recording', clip: null })
    expect(withoutRecording([ref(), other], ref().bundle)).toEqual([other])
  })
})

describe('replaceRecording', () => {
  it('puts the changed recording where the one with its bundle was', () => {
    const other = ref({ bundle: 'x.recording', clip: null })
    const changed = ref({ ticked: ['video', 'console'] })
    expect(replaceRecording([ref(), other], changed)).toEqual([changed, other])
  })

  it('leaves the list as it was when no recording has that bundle', () => {
    expect(replaceRecording([ref()], ref({ bundle: 'y.recording' }))).toEqual([ref()])
  })
})

describe('evidenceProjectOf', () => {
  it('is undefined with no evidence of Overseer itself', () => {
    expect(evidenceProjectOf([note('a')], [ref({ source: undefined })])).toBeUndefined()
    expect(
      evidenceProjectOf([], [ref({ source: { kind: 'website', url: 'https://a' } })]),
    ).toBeUndefined()
  })

  it('reads the project from the first Overseer recording, else the first Overseer note', () => {
    expect(evidenceProjectOf([overseerNote('n', 'other')], [ref()])).toBe('ui')
    expect(evidenceProjectOf([note('a'), overseerNote('n', 'other')], [])).toBe('other')
  })

  it('is empty for none', () => {
    const { projectId: _p, ...none } = overseer as Extract<RecordingSource, { kind: 'overseer' }>
    expect(evidenceProjectOf([], [ref({ source: none })])).toBe('')
    expect(evidenceProjectOf([overseerNote('n', '')], [])).toBe('')
  })
})

describe('withEvidenceProject', () => {
  it('stamps the project on Overseer notes and recordings, leaving the rest', () => {
    const page = note('page', undefined, 'p')
    const website = ref({
      bundle: 'w.recording',
      clip: null,
      source: { kind: 'website', url: 'u' },
    })
    const next = withEvidenceProject([page, overseerNote('n')], [ref(), website], 'backend')
    expect(next.notes.map((one) => one.projectId)).toEqual(['p', 'backend'])
    expect(next.recordings[0]?.source).toEqual({ ...overseer, projectId: 'backend' })
    expect(next.recordings[1]).toBe(website)
  })

  it('drops the project for none', () => {
    const next = withEvidenceProject([overseerNote('n')], [ref()], '')
    expect(next.notes[0]?.projectId).toBe('')
    expect(next.recordings[0]?.source).toEqual({ kind: 'overseer', path: '/', title: 'Home' })
  })
})

describe('evidenceProjectOptions', () => {
  const projects = [
    { id: 'ui', title: 'TheFactory UI' },
    { id: 'be', title: 'Backend' },
  ]

  it('offers none first, then each project', () => {
    expect(evidenceProjectOptions(projects, 'ui')).toEqual([
      { id: '', title: CHAT_RECORDING_TEXT.noProject },
      ...projects,
    ])
  })

  it('keeps a chosen project the list hides, by its title among all projects', () => {
    const all = [...projects, { id: 'hidden', title: 'Hidden project' }]
    expect(evidenceProjectOptions(projects, 'hidden', all).at(-1)).toEqual({
      id: 'hidden',
      title: 'Hidden project',
    })
  })

  it('keeps a chosen project no list holds, by its id', () => {
    expect(evidenceProjectOptions(projects, 'gone', projects).at(-1)).toEqual({
      id: 'gone',
      title: 'gone',
    })
    expect(evidenceProjectOptions(projects, 'gone').at(-1)).toEqual({ id: 'gone', title: 'gone' })
  })
})

describe('sentNoteWhere', () => {
  it('names how and on which screen of Overseer a note was made', () => {
    expect(sentNoteWhere({ ...overseerNote('n'), kind: 'pick' } as AppNote)).toBe('Pick · Home')
  })

  it('says nothing for a note on an app or website page', () => {
    expect(sentNoteWhere(note('a', { kind: 'app', title: 'Billing' } as AppNote['source']))).toBe(
      '',
    )
    expect(sentNoteWhere(note('b'))).toBe('')
  })
})

describe('sentRecordingTitle', () => {
  const projects = [{ id: 'ui', title: 'TheFactory UI' }]

  it('names the project chosen for a recording of Overseer, by its title', () => {
    expect(sentRecordingTitle(ref(), projects)).toBe('Recording · Overseer · TheFactory UI · Home')
  })

  it('falls back to the id of a project it does not know, and leaves none out', () => {
    expect(sentRecordingTitle(ref(), undefined)).toBe('Recording · Overseer · ui · Home')
    const { projectId: _p, ...none } = overseer as Extract<RecordingSource, { kind: 'overseer' }>
    expect(sentRecordingTitle(ref({ source: none }), projects)).toBe('Recording · Overseer · Home')
  })

  it('names other sources as the composer does', () => {
    expect(
      sentRecordingTitle(ref({ source: { kind: 'website', url: 'https://a' } }), projects),
    ).toBe('Recording · https://a')
  })
})

describe('filesBesideRecordings', () => {
  it('leaves out the recordings’ clips, which their own cards show', () => {
    expect(filesBesideRecordings(['a.png', ref().clip!], [ref()])).toEqual(['a.png'])
    expect(filesBesideRecordings(undefined, [ref()])).toEqual([])
    expect(filesBesideRecordings(['a.png'], undefined)).toEqual(['a.png'])
  })
})

describe('recordingRefsOf', () => {
  it('reads a message’s recordings back as refs, a clip that is not a path as none', () => {
    expect(recordingRefsOf([ref(), { ...ref({ bundle: 'b.recording' }), clip: 7 }])).toEqual([
      ref(),
      ref({ bundle: 'b.recording', clip: null }),
    ])
    expect(recordingRefsOf(undefined)).toEqual([])
  })
})

describe('recordingLengthOf', () => {
  it('reads the clip’s length as a clock, and nothing when the recording did not say', () => {
    expect(recordingLengthOf(ref({ durationSec: 600 }))).toBe('10:00')
    expect(recordingLengthOf(ref({ durationSec: 4.5 }))).toBe('0:04')
    expect(recordingLengthOf(ref())).toBeUndefined()
  })
})
