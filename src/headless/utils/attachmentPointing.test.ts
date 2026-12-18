import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import {
  appPointingModesOf,
  attachmentFileNotes,
  attachmentFileOf,
  attachmentLinesTarget,
  attachmentNoteSource,
  attachmentNoteTicks,
  attachmentPlaceOf,
  attachmentPointingAdapter,
  attachmentPointingFirstMode,
  attachmentPointingModes,
  attachmentPointingPlace,
  attachmentVideoFlags,
  attachmentVideoFlagNote,
  attachmentWhere,
  attachmentWholeTarget,
  momentClock,
  momentTimeOf,
  attachmentPageNoteCount,
  attachmentPageNoteCounts,
  attachmentPageUri,
  attachmentMediaOn,
  attachmentSizeLabel,
} from './attachmentPointing'
import type { ShownMedia } from './attachmentPointingTypes'

const DIR = '.factory/attachments/c'
const fileOf = (name: string) => attachmentFileOf(`${DIR}/${name}`)!

describe('attachmentFileOf', () => {
  it('reads every kind the Files preview shows from its form', () => {
    expect(fileOf('0a1b2c-pricing-spec.pdf')).toEqual({
      file: `${DIR}/0a1b2c-pricing-spec.pdf`,
      media: 'document',
      title: 'pricing-spec.pdf',
      viewer: 'pages',
      preview: 'pdf',
    })
    expect(
      ['a.png', 'a.svg', 'a.mp4', 'a.mkv', 'a.md', 'a.ts', 'a.csv', 'a.html', 'LICENSE'].map(
        (name) => [fileOf(name).viewer, fileOf(name).media],
      ),
    ).toEqual([
      ['image', 'image'],
      ['image', 'image'],
      ['video', 'video'],
      ['video', 'video'],
      ['lines', 'document'],
      ['lines', 'document'],
      ['lines', 'document'],
      ['webPage', 'html'],
      ['lines', 'document'],
    ])
  })

  it('has nothing for a file no preview shows, and keeps a given title', () => {
    expect(attachmentFileOf(`${DIR}/plan.docx`)).toBeUndefined()
    expect(attachmentFileOf(`${DIR}/data.xlsx`)).toBeUndefined()
    expect(attachmentFileOf(`${DIR}/a.png`, ' Shot ')?.title).toBe('Shot')
    expect(attachmentNoteSource(fileOf('a.png'))).toEqual({
      kind: 'attachment',
      file: `${DIR}/a.png`,
      media: 'image',
      title: 'a.png',
    })
  })
})

describe('the modes each kind of file offers', () => {
  const modes = (name: string) => attachmentPointingModes(fileOf(name)).map((mode) => mode.value)

  it('follows the board: no Pick on pictures, videos and pages, Mark on Markdown, Pick alone on code', () => {
    expect(modes('a.png')).toEqual(['browse', 'mark', 'capture'])
    expect(modes('a.mp4')).toEqual(['browse', 'mark', 'capture'])
    expect(modes('a.pdf')).toEqual(['browse', 'mark', 'capture'])
    expect(modes('a.md')).toEqual(['browse', 'pick', 'mark', 'capture'])
    expect(modes('a.ts')).toEqual(['browse', 'pick', 'capture'])
    expect(modes('a.html')).toEqual(['browse', 'pick', 'mark', 'capture'])
  })

  it('offers a page every mode and a file its own, whatever is open beside the chat', () => {
    expect(appPointingModesOf({ kind: 'app', projectId: 'p' }).map((mode) => mode.value)).toEqual([
      'browse',
      'pick',
      'mark',
      'capture',
    ])
    expect(
      appPointingModesOf({
        kind: 'attachment',
        projectId: '',
        file: `${DIR}/a.mp4`,
        media: 'video',
        title: 'a.mp4',
      }).map((mode) => mode.value),
    ).toEqual(['browse', 'mark', 'capture'])
  })

  it('labels each mode and hints for that kind of file', () => {
    const [, mark] = attachmentPointingModes(fileOf('a.mp4'))
    expect(mark).toEqual({
      value: 'mark',
      label: 'Mark',
      hint: 'Mark: pause, then drag across the frame or press for the whole moment',
    })
    expect(attachmentPointingModes(fileOf('a.ts'))[1]?.hint).toBe(
      'Pick: click a line number, or drag across lines or words',
    )
  })

  it('starts on Mark for boxes and on Pick for blocks, lines and pages', () => {
    expect(
      ['a.png', 'a.mp4', 'a.pdf', 'a.md', 'a.ts', 'a.html'].map((name) =>
        attachmentPointingFirstMode(fileOf(name)),
      ),
    ).toEqual(['mark', 'mark', 'mark', 'pick', 'pick', 'pick'])
  })
})

describe('attachmentWhere', () => {
  it('says where the viewer is, as the board does', () => {
    expect(attachmentWhere(fileOf('a.png'), { size: { width: 1280, height: 800 } })).toBe(
      'Image · 1280 × 800',
    )
    expect(attachmentWhere(fileOf('a.pdf'), { page: { at: 2, of: 4 } })).toBe('PDF · page 2 of 4')
    expect(attachmentWhere(fileOf('a.md'), { heading: 'Plans' })).toBe('Markdown · Plans')
    expect(attachmentWhere(fileOf('a.ts'), { lines: { from: 1, to: 30, of: 31 } })).toBe(
      'Code · lines 1–30 of 31',
    )
    expect(
      ['notes.txt', 'run.log', 'seats.csv', 'seats.tsv', 'LICENSE'].map((name) =>
        attachmentWhere(fileOf(name), {}),
      ),
    ).toEqual(['Text', 'Text', 'Text', 'Text', 'Text'])
    expect(
      ['a.py', 'a.json', '.gitignore'].map((name) => attachmentWhere(fileOf(name), {})),
    ).toEqual(['Code', 'Code', 'Code'])
    expect(attachmentWhere(fileOf('a.html'), {})).toBe('HTML file')
    expect(attachmentWhere(fileOf('a.mp4'), { video: { timeSec: 13.4, paused: true } })).toBe(
      'Video · paused at 0:13',
    )
    expect(attachmentWhere(fileOf('a.mp4'), { video: { timeSec: 75, paused: false } })).toBe(
      'Video · at 1:15',
    )
  })
})

describe('attachmentPointingPlace', () => {
  const html = fileOf('0a1b30-welcome-v2.html')
  it('points at the file while a note is on it', () => {
    expect(attachmentPointingPlace(html, attachmentNoteSource(html))).toEqual({
      title: 'Pointing at welcome-v2.html',
      left: null,
    })
  })

  it('points at the page an HTML file went to, says so, and offers the way back', () => {
    expect(
      attachmentPointingPlace(html, { kind: 'website', url: 'https://acme.com/pricing' }),
    ).toEqual({
      title: 'Pointing at acme.com/pricing',
      left: {
        address: 'acme.com/pricing',
        caption: 'Left the file · now acme.com/pricing',
        phoneCaption: 'Left the file · acme.com/pricing',
        where: 'Website · left welcome-v2.html',
        back: 'Back to the file',
        openHere: { label: 'Open here in the in-app browser', url: 'https://acme.com/pricing' },
      },
    })
  })

  it('still says it left when the page gave no address', () => {
    expect(attachmentPointingPlace(html, { kind: 'website' })).toEqual({
      title: 'Pointing at another page',
      left: {
        address: '',
        caption: 'Left the file',
        phoneCaption: 'Left the file',
        where: 'Website · left welcome-v2.html',
        back: 'Back to the file',
        openHere: null,
      },
    })
  })
})

describe('attachmentPointingModes off the file', () => {
  it('never offers Pick once an HTML file’s page left the file, and offers it again back on it', () => {
    const html = fileOf('0a1b30-welcome-v2.html')
    const values = (onFile: boolean) =>
      attachmentPointingModes(html, onFile).map((mode) => mode.value)
    expect(values(false)).toEqual(['browse', 'mark', 'capture'])
    expect(values(true)).toEqual(['browse', 'pick', 'mark', 'capture'])
  })
})

describe('moments', () => {
  it('keeps a moment to a tenth of a second, never below 0', () => {
    expect(momentTimeOf(13.44)).toBe(13.4)
    expect(momentTimeOf(-1)).toBe(0)
    expect(momentTimeOf(Number.NaN)).toBe(0)
    expect(momentClock(3725)).toBe('1:02:05')
  })
})

const IMAGE: ShownMedia = {
  drawnWidth: 640,
  drawnHeight: 400,
  naturalWidth: 1280,
  naturalHeight: 800,
}
const PAGE: ShownMedia = {
  drawnWidth: 306,
  drawnHeight: 396,
  naturalWidth: 612,
  naturalHeight: 792,
}

describe('attachmentPointingAdapter', () => {
  it('has none for lines and HTML pages', () => {
    expect(attachmentPointingAdapter('lines')).toBeUndefined()
    expect(attachmentPointingAdapter('webPage')).toBeUndefined()
  })

  it('makes an image area in its natural pixels, clamped to the image, and draws it back', () => {
    const image = attachmentPointingAdapter('image')!
    const target = image.targetOf({ x: 10, y: 20, width: 100, height: 50 }, {}, IMAGE)
    expect(target).toEqual({
      kind: 'area',
      rect: { x: 20, y: 40, width: 200, height: 100, space: 'media-px' },
    })
    expect(image.boxOf(target, {}, IMAGE)).toEqual({ x: 10, y: 20, width: 100, height: 50 })
    expect(image.targetOf({ x: 600, y: 390, width: 100, height: 50 }, {}, IMAGE)).toEqual({
      kind: 'area',
      rect: { x: 1200, y: 780, width: 80, height: 20, space: 'media-px' },
    })
    expect(image.boxOf({ kind: 'moment', timeSec: 1 }, {}, IMAGE)).toBeUndefined()
  })

  it('makes a moment at the paused time, with an area of the frame or the whole moment', () => {
    const video = attachmentPointingAdapter('video')!
    expect(video.targetOf({ x: 0, y: 0, width: 0, height: 0 }, { timeSec: 13.04 }, IMAGE)).toEqual({
      kind: 'moment',
      timeSec: 13,
    })
    const area = video.targetOf({ x: 10, y: 10, width: 10, height: 10 }, { timeSec: 13 }, IMAGE)
    expect(area).toEqual({
      kind: 'moment',
      timeSec: 13,
      rect: { x: 20, y: 20, width: 20, height: 20, space: 'media-px' },
    })
    expect(video.boxOf(area, { timeSec: 13.02 }, IMAGE)).toEqual({
      x: 10,
      y: 10,
      width: 10,
      height: 10,
    })
    expect(video.boxOf(area, { timeSec: 14 }, IMAGE)).toBeUndefined()
  })

  it('makes a page area in points on the page shown, and turns with the page', () => {
    const pages = attachmentPointingAdapter('pages')!
    const target = pages.targetOf({ x: 50, y: 100, width: 100, height: 20 }, { page: 2 }, PAGE)
    expect(target).toEqual({
      kind: 'area',
      page: 2,
      rect: { x: 100, y: 200, width: 200, height: 40, space: 'page-pt' },
    })
    expect(pages.boxOf(target, { page: 2 }, PAGE)).toEqual({
      x: 50,
      y: 100,
      width: 100,
      height: 20,
    })
    expect(pages.boxOf(target, { page: 3 }, PAGE)).toBeUndefined()
    for (const rotation of [90, 180, 270] as const) {
      const turned: ShownMedia = {
        ...PAGE,
        rotation,
        drawnWidth: rotation === 180 ? 306 : 396,
        drawnHeight: rotation === 180 ? 396 : 306,
      }
      const box = pages.boxOf(target, { page: 2 }, turned)!
      expect(pages.targetOf(box, { page: 2 }, turned)).toEqual(target)
    }
    const quarter = { ...PAGE, rotation: 90 as const, drawnWidth: 396, drawnHeight: 306 }
    expect(pages.boxOf(target, { page: 2 }, quarter)).toEqual({
      x: 276,
      y: 50,
      width: 20,
      height: 100,
    })
  })

  it('takes the whole image, frame or page for a capture with no crop', () => {
    expect(attachmentWholeTarget('image', {}, IMAGE)).toEqual({
      kind: 'area',
      rect: { x: 0, y: 0, width: 1280, height: 800, space: 'media-px' },
    })
    expect(attachmentWholeTarget('video', { timeSec: 4.26 }, IMAGE)).toEqual({
      kind: 'moment',
      timeSec: 4.3,
    })
    expect(attachmentWholeTarget('pages', { page: 3 }, PAGE)).toEqual({
      kind: 'area',
      page: 3,
      rect: { x: 0, y: 0, width: 612, height: 792, space: 'page-pt' },
    })
    expect(attachmentWholeTarget('lines', {}, PAGE)).toBeUndefined()
  })
})

describe('attachmentLinesTarget', () => {
  const lines = ['a', 'b', 'c', 'd']

  it('takes lines in order inside the file with their words and the selection', () => {
    expect(attachmentLinesTarget(lines, 3, 2, ' b ')).toEqual({
      kind: 'lines',
      startLine: 2,
      endLine: 3,
      quote: 'b\nc',
      selection: ' b ',
    })
    expect(attachmentLinesTarget(lines, 0, 9)).toEqual({
      kind: 'lines',
      startLine: 1,
      endLine: 4,
      quote: 'a\nb\nc\nd',
    })
    expect(attachmentLinesTarget([], 1, 1)).toEqual({
      kind: 'lines',
      startLine: 1,
      endLine: 1,
      quote: '',
    })
  })

  it('cuts a long selection as a note keeps it, and drops one that is only spaces', () => {
    expect(attachmentLinesTarget(lines, 1, 1, 'x'.repeat(5000)).selection).toHaveLength(4000)
    expect(attachmentLinesTarget(lines, 1, 1, '  ')).not.toHaveProperty('selection')
  })
})

const note = (
  id: string,
  file: string,
  target: AppNote['targets'][number],
  author?: 'agent',
): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets: [target],
  source: { kind: 'attachment', file, media: 'document' },
  ...(author ? { author } : {}),
})
const PDF = `${DIR}/a.pdf`
const TS = `${DIR}/a.ts`
const area = (page: number, y: number): AppNote['targets'][number] => ({
  kind: 'area',
  page,
  rect: { x: 0, y, width: 10, height: 10, space: 'page-pt' },
})

describe('attachmentFileNotes', () => {
  it('splits a file’s notes, numbered as the composer and the agent number them', () => {
    const composer = [
      note('a', TS, { kind: 'lines', startLine: 1, endLine: 1 }),
      note('b', PDF, area(1, 0)),
      note('c', PDF, area(2, 0)),
    ]
    const agent = [
      note('x', TS, { kind: 'lines', startLine: 2, endLine: 2 }, 'agent'),
      note('y', PDF, area(1, 5), 'agent'),
    ]
    const notes = attachmentFileNotes(composer, [agent], PDF)
    expect(notes.mine.map((row) => [row.id, row.number])).toEqual([
      ['b', 2],
      ['c', 3],
    ])
    expect(notes.agent.map((row) => [row.id, row.number, row.agent])).toEqual([['y', 2, true]])
    expect(notes.drawn.map((one) => one.id)).toEqual(['b', 'c', 'y'])
    expect(notes.elsewhere).toBe(1)
    expect([...notes.mine, ...notes.agent].map((row) => row.where)).toEqual([
      'Mark',
      'Mark',
      'Mark',
    ])
  })

  it('numbers the agent’s notes inside their own reply, as its tool rows and the thread do', () => {
    const PNG_A = `${DIR}/a.png`
    const PNG_B = `${DIR}/b.png`
    const box = {
      kind: 'area',
      rect: { x: 0, y: 0, width: 4, height: 4, space: 'media-px' },
    } as const
    const replyA = [note('a1', PNG_A, box, 'agent'), note('a2', PNG_A, box, 'agent')]
    const replyB = [note('b1', PNG_B, box, 'agent')]
    expect(
      attachmentFileNotes([], [replyA, replyB], PNG_B).agent.map((row) => [row.id, row.number]),
    ).toEqual([['b1', 1]])
    expect(attachmentFileNotes([], [replyA, replyB], PNG_A).agent.map((row) => row.number)).toEqual(
      [1, 2],
    )
  })
})

describe('attachmentNoteTicks', () => {
  it('places notes along the pages or the lines', () => {
    expect(
      attachmentNoteTicks([note('b', PDF, area(2, 50)), note('y', PDF, area(1, 0), 'agent')], {
        pageHeights: [100, 100],
      }),
    ).toEqual([
      { noteId: 'b', at: 0.75, agent: false },
      { noteId: 'y', at: 0, agent: true },
    ])
    expect(
      attachmentNoteTicks([note('a', TS, { kind: 'lines', startLine: 11, endLine: 12 })], {
        lineCount: 40,
      }),
    ).toEqual([{ noteId: 'a', at: 0.25, agent: false }])
    expect(
      attachmentNoteTicks([note('a', TS, { kind: 'lines', startLine: 1, endLine: 1 })], {}),
    ).toEqual([])
  })
})

describe('attachmentPlaceOf', () => {
  it('opens at a note’s moment, page or first line', () => {
    expect(attachmentPlaceOf({ kind: 'moment', timeSec: 3 })).toEqual({ timeSec: 3 })
    expect(attachmentPlaceOf(area(4, 0))).toEqual({ page: 4 })
    expect(attachmentPlaceOf({ kind: 'lines', startLine: 7, endLine: 9 })).toEqual({ line: 7 })
    expect(attachmentPlaceOf(undefined)).toEqual({})
  })
})

describe('attachmentVideoFlags', () => {
  it('flags each moment of the file’s notes along the scrubber with its badge and label', () => {
    const VIDEO = `${DIR}/run.mp4`
    const moment = (id: string, times: number[], author?: 'agent'): AppNote => ({
      id,
      projectId: '',
      comment: id,
      targets: times.map((timeSec) => ({ kind: 'moment' as const, timeSec })),
      source: { kind: 'attachment', file: VIDEO, media: 'video' },
      ...(author ? { author } : {}),
    })
    const notes = attachmentFileNotes(
      [moment('a', [13]), moment('b', [27, 60])],
      [[moment('x', [20], 'agent')]],
      VIDEO,
    )
    expect(
      attachmentVideoFlags(notes, 42).map((flag) => [
        flag.noteId,
        flag.badge,
        flag.agent,
        flag.label,
        Math.round(flag.at * 100),
      ]),
    ).toEqual([
      ['a', '1', false, 'Note 1 at 0:13', 31],
      ['b', '2', false, 'Note 2 at 0:27', 64],
      ['b', '2', false, 'Note 2 at 1:00', 100],
      ['x', '1', true, 'Agent note 1 at 0:20', 48],
    ])
    expect(attachmentVideoFlags(notes, 0)[0]?.at).toBe(0)
    expect(attachmentVideoFlags({ ...notes, mine: [] }, 42).map((flag) => flag.noteId)).toEqual([
      'x',
    ])
    expect(attachmentVideoFlags(notes, 42).map((flag) => [flag.count, flag.noteIds])).toEqual([
      [1, ['a']],
      [1, ['b']],
      [1, ['b']],
      [1, ['x']],
    ])
  })

  it('shows notes at the same second as one flag with a count, every note kept on it', () => {
    const VIDEO = `${DIR}/run.mp4`
    const at = (id: string, timeSec: number, author?: 'agent'): AppNote => ({
      id,
      projectId: '',
      comment: id,
      targets: [
        { kind: 'moment', timeSec, rect: { x: 0, y: 0, width: 9, height: 9, space: 'media-px' } },
      ],
      source: { kind: 'attachment', file: VIDEO, media: 'video' },
      ...(author ? { author } : {}),
    })
    const twice: AppNote = {
      ...at('t', 13.2),
      targets: [...at('t', 13.2).targets, ...at('t', 13.9).targets],
    }
    const notes = attachmentFileNotes(
      [at('a', 13), at('b', 30), at('c', 13.6), twice],
      [[at('x', 13.4, 'agent')], [at('y', 30.5, 'agent'), at('z', 30.2, 'agent')]],
      VIDEO,
    )
    const flags = attachmentVideoFlags(notes, 60)
    expect(
      flags.map((flag) => [flag.noteIds, flag.count, flag.badge, flag.agent, flag.label]),
    ).toEqual([
      [['a', 'c', 't', 'x'], 4, '1 +3', false, '4 notes at 0:13'],
      [['b', 'y', 'z'], 3, '2 +2', false, '3 notes at 0:30'],
    ])
    expect(flags[0]).toMatchObject({ noteId: 'a', timeSec: 13 })
    const agentOnly = attachmentVideoFlags(
      { ...notes, mine: [], drawn: notes.drawn.filter((note) => note.author === 'agent') },
      60,
    )
    expect(agentOnly.map((flag) => [flag.noteIds, flag.agent, flag.badge])).toEqual([
      [['x'], true, '1'],
      [['y', 'z'], true, '1 +1'],
    ])
  })

  it('names the note a shared flag shows now, in its author’s colour, with where it is in turn', () => {
    const VIDEO = `${DIR}/run.mp4`
    const at = (id: string, timeSec: number, author?: 'agent'): AppNote => ({
      id,
      projectId: '',
      comment: id,
      targets: [{ kind: 'moment', timeSec }],
      source: { kind: 'attachment', file: VIDEO, media: 'video' },
      ...(author ? { author } : {}),
    })
    const notes = attachmentFileNotes(
      [at('a', 13), at('b', 13.4), at('c', 30)],
      [[at('x', 13.8, 'agent')]],
      VIDEO,
    )
    const face = (shown: string | null) =>
      attachmentVideoFlags(notes, 60, shown).map((flag) => [flag.badge, flag.agent, flag.label])
    expect(face(null)).toEqual([
      ['1 +2', false, '3 notes at 0:13'],
      ['3', false, 'Note 3 at 0:30'],
    ])
    expect(face('a')[0]).toEqual(['1 · 1/3', false, 'Note 1 at 0:13 · 1 of 3'])
    expect(face('b')[0]).toEqual(['2 · 2/3', false, 'Note 2 at 0:13 · 2 of 3'])
    expect(face('x')[0]).toEqual(['1 · 3/3', true, 'Agent note 1 at 0:13 · 3 of 3'])
    expect(face('c')).toEqual(face(null))
  })
})

describe('attachmentVideoFlagNote', () => {
  it('goes through a flag’s notes in turn, from its first, so each stays reachable', () => {
    const flag = { noteIds: ['a', 'c', 'x'] }
    expect(attachmentVideoFlagNote(flag, null)).toBe('a')
    expect(attachmentVideoFlagNote(flag, 'other')).toBe('a')
    expect(attachmentVideoFlagNote(flag, 'a')).toBe('c')
    expect(attachmentVideoFlagNote(flag, 'c')).toBe('x')
    expect(attachmentVideoFlagNote(flag, 'x')).toBe('a')
    expect(attachmentVideoFlagNote({ noteIds: ['a'] }, 'a')).toBe('a')
  })
})

describe('attachmentPageUri', () => {
  it('adds the page to a signed address, keeping its query and hash', () => {
    expect(attachmentPageUri('https://x.test/media?file=a.pdf&sig=1', 3)).toBe(
      'https://x.test/media?file=a.pdf&sig=1&page=3',
    )
    expect(attachmentPageUri('https://x.test/a.pdf', 1)).toBe('https://x.test/a.pdf?page=1')
    expect(attachmentPageUri('https://x.test/a.pdf?s=1#top', 2)).toBe(
      'https://x.test/a.pdf?s=1&page=2#top',
    )
  })
})

describe('attachmentSizeLabel', () => {
  it('says a file’s size after its name, short, once the backend gave it', () => {
    expect(
      attachmentSizeLabel({ status: 'ready', media: { url: 'u', expiresAt: 'x', size: 421_888 } }),
    ).toBe('· 412 KB')
    expect(
      attachmentSizeLabel({
        status: 'ready',
        media: { url: 'u', expiresAt: 'x', size: 2_202_010 },
      }),
    ).toBe('· 2.1 MB')
    expect(
      attachmentSizeLabel({ status: 'ready', media: { url: 'u', expiresAt: 'x', size: 0 } }),
    ).toBe('· 0 B')
  })

  it('says nothing while the file is asked for, when it failed, or with no size', () => {
    expect(attachmentSizeLabel({ status: 'loading' })).toBeNull()
    expect(attachmentSizeLabel({ status: 'failed', error: 'gone' })).toBeNull()
    expect(attachmentSizeLabel({ status: 'ready', media: { url: 'u', expiresAt: 'x' } })).toBeNull()
  })
})

describe('attachmentMediaOn', () => {
  const media = { url: '/api/v1/chat-attachments/media?sig=1', expiresAt: 'x', size: 3 }

  it('puts the backend’s address before a file’s address relative to it', () => {
    expect(attachmentMediaOn(media, 'https://backend.test/')).toEqual({
      ...media,
      url: 'https://backend.test/api/v1/chat-attachments/media?sig=1',
    })
    expect(
      attachmentMediaOn({ ...media, stillUrl: '/still?sig=2' }, 'https://backend.test').stillUrl,
    ).toBe('https://backend.test/still?sig=2')
  })

  it('leaves a full address, a fixed one and one with no backend known as they are', () => {
    const full = { ...media, url: 'https://cdn.test/a.pdf' }
    expect(attachmentMediaOn(full, 'https://backend.test')).toEqual(full)
    const data = { ...media, url: 'data:text/plain,hi' }
    expect(attachmentMediaOn(data, 'https://backend.test')).toEqual(data)
    expect(attachmentMediaOn(media, null)).toBe(media)
    expect(attachmentMediaOn(media, '')).toBe(media)
  })
})

const pageArea = (id: string, page: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: '',
  targets: [{ kind: 'area', page, rect: { x: 0, y: 0, width: 1, height: 1, space: 'page-pt' } }],
  source: { kind: 'attachment', file: 'a.pdf', media: 'document', title: 'a.pdf' },
  ...(author ? { author } : {}),
})

describe('attachmentPageNoteCounts', () => {
  it('counts the person’s and the agent’s notes on each page', () => {
    const notes = [pageArea('a', 2), pageArea('b', 2), pageArea('c', 3, 'agent')]
    expect(attachmentPageNoteCounts(notes, 4)).toEqual([
      { page: 1, mine: 0, agent: 0 },
      { page: 2, mine: 2, agent: 0 },
      { page: 3, mine: 0, agent: 1 },
      { page: 4, mine: 0, agent: 0 },
    ])
  })

  it('counts a note on two pages on both, and none past the last page', () => {
    const twice: AppNote = {
      ...pageArea('t', 1),
      targets: [...pageArea('t', 1).targets, ...pageArea('t', 2).targets],
    }
    expect(attachmentPageNoteCounts([twice, pageArea('far', 9)], 2)).toEqual([
      { page: 1, mine: 1, agent: 0 },
      { page: 2, mine: 1, agent: 0 },
    ])
  })

  it('counts one page alone, as a page viewer asks of each thumbnail', () => {
    const notes = [pageArea('a', 2), pageArea('c', 2, 'agent'), pageArea('d', 3, 'agent')]
    expect(attachmentPageNoteCount(notes, 2)).toEqual({ page: 2, mine: 1, agent: 1 })
    expect(attachmentPageNoteCount(notes, 3)).toEqual({ page: 3, mine: 0, agent: 1 })
  })
})
