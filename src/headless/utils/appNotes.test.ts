import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  agentAppNoteReplies,
  agentAppNotesOf,
  appNoteLabel,
  appNoteMarkup,
  appNoteOpensPicture,
  appNotePage,
  appPageMarks,
  appNoteRect,
  appNoteRows,
  appNoteRowsUnderHead,
  appNoteShowPage,
  appNotesOf,
  appNotesSummary,
  appNotesToSend,
  appNoteTargetOfArea,
  appNoteTargetText,
  appNoteTargetOfPick,
  appNoteWhere,
  appPageTitle,
  appPointingChoices,
  appPointingHint,
  appPointingModes,
  appPointingSource,
  appViewTitle,
  nextAppNoteId,
  parseAppElementPick,
  websitePointingSource,
  withAppNote,
} from './appNotes'
import { APP_NOTE_LABEL_MAX_CHARS } from './appNotesConstants'
import type { AppNote, AppNoteElementTarget } from './appNotesTypes'

describe('App element picks', () => {
  it('preserves a selector, inert HTML and finite app viewport rectangle', () => {
    expect(
      parseAppElementPick({
        selector: '#save',
        outerHtml: '<button id="save">Save</button>',
        rect: { x: 1, y: 2, width: 3, height: 4 },
      }),
    ).toEqual({
      selector: '#save',
      outerHtml: '<button id="save">Save</button>',
      rect: { x: 1, y: 2, width: 3, height: 4 },
    })
  })
  it('rejects malformed picks and caps the snippet', () => {
    for (const value of [
      null,
      {},
      { selector: '', outerHtml: '<p />' },
      { selector: '#x', outerHtml: 3 },
    ])
      expect(parseAppElementPick(value)).toBeNull()
    expect(
      parseAppElementPick({
        selector: '#x',
        outerHtml: 'x'.repeat(21_000),
        rect: { x: NaN, y: 0, width: 1, height: 1 },
      }),
    ).toEqual({ selector: '#x', outerHtml: 'x'.repeat(20_000) })
  })
  it('drops an empty rectangle, which a note may not carry', () => {
    for (const rect of [
      { x: 0, y: 0, width: 0, height: 4 },
      { x: 0, y: 0, width: 4, height: 0 },
    ])
      expect(parseAppElementPick({ selector: '#x', outerHtml: '<p />', rect })).toEqual({
        selector: '#x',
        outerHtml: '<p />',
      })
  })
})

describe('nextAppNoteId', () => {
  afterEach(() => vi.restoreAllMocks())

  it('never gives the same id twice, even for the same notes', () => {
    const first = nextAppNoteId([])
    const second = nextAppNoteId([])
    expect(first).toMatch(/^app-note-[a-z0-9]+-[a-z0-9]+$/)
    expect(second).not.toBe(first)
  })

  it('stays clear of ids notes made earlier carry, in this message or one sent before', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    const taken = nextAppNoteId([])
    const [prefix, count] = [
      taken.slice(0, taken.lastIndexOf('-') + 1),
      taken.slice(taken.lastIndexOf('-') + 1),
    ]
    const following = `${prefix}${(parseInt(count, 36) + 1).toString(36)}`
    const next = nextAppNoteId([following])
    expect(next).not.toBe(following)
    expect(next.startsWith(prefix)).toBe(true)
  })
})

describe('appNoteTargetText', () => {
  const element = (outerHtml: string, details?: AppNoteElementTarget['details']) =>
    ({ kind: 'element', selector: 'main > *', outerHtml, ...(details ? { details } : {}) }) as const

  it('quotes the words an element shows, as its picture does', () => {
    expect(appNoteTargetText(element('<p>Renews <b>November</b> 20</p>'))).toBe(
      'Renews November 20',
    )
    expect(appNoteTargetText(element('<img alt="Logo" src="x.png">'))).toBe('Logo')
    expect(appNoteTargetText(element('<input placeholder="Email">'))).toBe('Email')
    expect(appNoteTargetText(element('<select name="plan"></select>'))).toBe('plan')
    expect(appNoteTargetText(element('<textarea aria-label="Note"></textarea>'))).toBe('Note')
    expect(
      appNoteTargetText(element('<span>x</span>', { tag: 'BUTTON', text: ' Pay  now ' })),
    ).toBe('Pay now')
    expect(appNoteTargetText(element('not markup'))).toBe('not markup')
  })

  it('has no words for an area, and cuts long text', () => {
    expect(
      appNoteTargetText({
        kind: 'area',
        rect: { x: 0, y: 0, width: 4, height: 4, space: 'app-viewport' },
      }),
    ).toBe('')
    const text = appNoteTargetText(element(`<p>${'word '.repeat(30)}</p>`))
    expect(text.length).toBe(APP_NOTE_LABEL_MAX_CHARS)
    expect(text.endsWith('…')).toBe(true)
  })
})

describe('appNoteLabel and appNoteMarkup', () => {
  const note = (targets: AppNote['targets']): AppNote => ({
    id: 'n',
    projectId: 'p',
    comment: '',
    targets,
  })
  it('names one element by what it is and shows its markup', () => {
    const one = note([{ kind: 'element', selector: '#a', outerHtml: '<p id="a">Hi</p>' }])
    expect(appNoteLabel(one)).toBe('Text “Hi”')
    expect(appNoteMarkup(one)).toBe('<p id="a">Hi</p>')
  })
  it('names every target of a note, in order', () => {
    const many: AppNote = {
      ...note([
        { kind: 'element', selector: '#a', outerHtml: '<h2>Plans</h2>' },
        { kind: 'area', rect: { x: 0, y: 0, width: 119.6, height: 40.2, space: 'app-viewport' } },
        { kind: 'element', selector: '#b', outerHtml: '<button>Go</button>' },
      ]),
      source: { kind: 'app', title: 'Billing' },
    }
    expect(appNoteLabel(many)).toBe('Heading “Plans”, Area on Billing, “Go” button')
    expect(appNoteMarkup(many)).toBe('<h2>Plans</h2>\n<button>Go</button>')
  })
})

describe('appNoteRowsUnderHead', () => {
  it('keeps each row as appNoteRows makes it, saying only how the note was made', () => {
    const notes: AppNote[] = [
      {
        id: 'a',
        projectId: 'p',
        comment: 'Too red',
        kind: 'capture',
        targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 4, height: 4, space: 'media-px' } }],
        source: {
          kind: 'attachment',
          file: '.factory/attachments/c/0a1b2c-error.png',
          media: 'image',
        },
      },
      {
        id: 'b',
        projectId: 'p',
        comment: '',
        targets: [{ kind: 'element', selector: '#a', outerHtml: '<b>a</b>' }],
        source: { kind: 'app', title: 'Billing', url: '/b' },
      },
    ]
    const full = appNoteRows(notes)
    expect(appNoteRowsUnderHead(notes)).toEqual([
      { ...full[0], where: 'Capture' },
      { ...full[1], where: 'Pick' },
    ])
    expect(full.map((row) => row.where)).toEqual(['Capture · error.png', 'Pick · Billing'])
  })

  it('names the page a recording showed at a moment after how it was made', () => {
    const moment = (id: string, page?: { url: string; title?: string }): AppNote => ({
      id,
      projectId: '',
      comment: '',
      kind: 'mark',
      targets: [{ kind: 'moment', timeSec: 41, ...(page ? { page } : {}) }],
      source: {
        kind: 'attachment',
        file: '.factory/attachments/c/browser-recording.webm',
        media: 'video',
      },
    })
    const rows = appNoteRowsUnderHead([
      moment('a', { url: 'https://acme.com/pricing', title: 'Pricing' }),
      moment('b', { url: 'https://acme.com/checkout' }),
      moment('c'),
    ])
    expect(rows.map((row) => row.where)).toEqual([
      'Mark · Pricing',
      'Mark · acme.com/checkout',
      'Mark',
    ])
  })
})

describe('appNotePage and appNoteWhere', () => {
  const base: AppNote = {
    id: 'n',
    projectId: 'p',
    comment: '',
    targets: [{ kind: 'element', selector: '#a', outerHtml: '<b>a</b>' }],
  }
  const areaNote: AppNote = {
    ...base,
    targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 4, height: 4, space: 'app-viewport' } }],
  }
  it('names the page as the tools do: its title, else its address, else its app view', () => {
    expect(appNotePage({ ...base, source: { kind: 'app', title: 'Billing', url: '/b' } })).toBe(
      'Billing',
    )
    expect(appNotePage({ ...base, source: { kind: 'app', url: '/settings/billing' } })).toBe(
      '/settings/billing',
    )
    expect(appNotePage({ ...base, view: 'Settings' })).toBe('Settings')
    expect(
      appNotePage({
        ...base,
        source: { kind: 'website', url: 'https://acme.dev/settings/billing', title: 'Acme' },
      }),
    ).toBe('acme.dev/settings/billing')
    expect(
      appNotePage({
        ...base,
        source: { kind: 'website', url: 'https://acme.dev/settings/billing' },
      }),
    ).toBe('acme.dev/settings/billing')
    expect(appNotePage({ ...base, params: { url: 'https://acme.dev/' } })).toBe('')
    expect(appNotePage(base)).toBe('')
  })
  it('says how and where a note was made', () => {
    expect(appNoteWhere({ ...base, source: { kind: 'app', title: 'Billing' } })).toBe(
      'Pick · Billing',
    )
    expect(appNoteWhere(areaNote)).toBe('Mark')
  })
  it('says Capture for a Capture’s note, with or without its page', () => {
    const captured: AppNote = {
      ...areaNote,
      kind: 'capture',
      screenshotFile: '.factory/attachments/a.png',
    }
    expect(appNoteWhere(captured)).toBe('Capture')
    expect(appNoteWhere({ ...captured, source: { kind: 'app', title: 'Billing' } })).toBe(
      'Capture · Billing',
    )
  })
})

describe('appNoteRows and appNotesSummary', () => {
  const notes: AppNote[] = [
    {
      id: 'a',
      projectId: 'p',
      comment: 'Bigger',
      targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
      source: { kind: 'app', title: 'Billing' },
      screenshotFile: '.factory/attachments/u.png',
    },
    {
      id: 'b',
      projectId: 'p',
      comment: '',
      author: 'agent',
      targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 4, height: 4, space: 'app-viewport' } }],
      source: { kind: 'app', title: 'Billing' },
    },
  ]
  it('numbers each note and says what its row shows', () => {
    expect(appNoteRows(notes)).toEqual([
      {
        id: 'a',
        number: 1,
        label: '“Upgrade” button',
        where: 'Pick · Billing',
        comment: 'Bigger',
        agent: false,
        pictureText: 'Upgrade',
        pictureKind: 'element',
        pictureFit: 'readable',
        showable: true,
        screenshotFile: '.factory/attachments/u.png',
      },
      {
        id: 'b',
        number: 2,
        label: 'Area on Billing',
        where: 'Mark · Billing',
        comment: '',
        agent: true,
        pictureText: '',
        pictureKind: 'area',
        pictureFit: 'readable',
        showable: true,
      },
    ])
  })
  it('draws a picture of an attached file whole, and a picture of a page readable', () => {
    const fits = appNoteRows([
      {
        id: 'f',
        projectId: '',
        comment: '',
        targets: [],
        source: { kind: 'attachment', file: 'a.mp4', media: 'video' },
      },
      {
        id: 'w',
        projectId: '',
        comment: '',
        targets: [],
        source: { kind: 'website', url: 'https://acme.dev' },
      },
      {
        id: 'o',
        projectId: '',
        comment: '',
        targets: [],
        source: { kind: 'overseer', path: '/stories', title: 'Stories' },
      },
      { id: 'n', projectId: 'p', comment: '', targets: [] },
    ]).map((row) => row.pictureFit)
    expect(fits).toEqual(['whole', 'readable', 'readable', 'readable'])
  })
  it('lists every note on one line for a collapsed list', () => {
    expect(appNotesSummary(appNoteRows(notes))).toBe('1. “Upgrade” button  ·  2. Area on Billing')
  })
})

describe('appNoteShowPage', () => {
  const note = (source: AppNote['source'], projectId = 'p'): AppNote => ({
    id: 'a',
    projectId,
    comment: '',
    targets: [],
    ...(source ? { source } : {}),
  })
  it('opens the app of an app note, or of a note with no source', () => {
    expect(appNoteShowPage(note({ kind: 'app', title: 'Billing' }))).toEqual({
      kind: 'app',
      projectId: 'p',
    })
    expect(appNoteShowPage(note(undefined, 'q'))).toEqual({ kind: 'app', projectId: 'q' })
  })
  it('opens the website of a website note', () => {
    expect(appNoteShowPage(note({ kind: 'website', url: 'https://acme.dev' }))).toEqual({
      kind: 'website',
      projectId: 'p',
    })
  })
  it('has no page for a website note no project holds (made after an attached file left)', () => {
    expect(appNoteShowPage(note({ kind: 'website', url: 'https://acme.dev/signup' }, ''))).toBe(
      null,
    )
    const [row] = appNoteRows([note({ kind: 'website', url: 'https://acme.dev/signup' }, '')])
    expect(row?.showable).toBe(false)
  })
  it('has no page for a note on Overseer itself, whatever project it carries', () => {
    expect(appNoteShowPage(note({ kind: 'overseer', path: '/stories', title: 'Stories' }))).toBe(
      null,
    )
    expect(
      appNoteShowPage(note({ kind: 'overseer', path: '/stories', title: 'Stories' }, '')),
    ).toBe(null)
  })
  it('opens the file of a note kept under a group with no project, and no page for any other', () => {
    const { projectId: _project, ...file } = note({
      kind: 'attachment',
      file: 'a.png',
      media: 'image',
    })
    const { projectId: _site, ...site } = note({ kind: 'website', url: 'https://acme.dev' })
    const { projectId: _app, ...app } = note({ kind: 'app' })
    expect(appNoteShowPage({ ...file, groupId: 'g1' })).toMatchObject({
      kind: 'attachment',
      file: 'a.png',
    })
    expect(appNoteShowPage({ ...file, groupId: 'g1' })).not.toHaveProperty('projectId')
    expect(appNoteShowPage({ ...site, groupId: 'g1' })).toBe(null)
    expect(appNoteShowPage({ ...app, groupId: 'g1' })).toBe(null)
  })
  it('marks an Overseer note row as not showable', () => {
    const [row] = appNoteRows([note({ kind: 'overseer', path: '/stories', title: 'Stories' })])
    expect(row?.showable).toBe(false)
  })
  it('opens the picture of a note with no page to open, on Overseer or a website no project holds', () => {
    const shot = '.factory/attachments/c/shot.png'
    const overseer = {
      ...note({ kind: 'overseer', path: '/stories', title: 'Stories' }),
      screenshotFile: shot,
    }
    const stray = {
      ...note({ kind: 'website', url: 'https://acme.dev/signup' }, ''),
      screenshotFile: shot,
    }
    expect(appNoteOpensPicture(overseer)).toBe(true)
    expect(appNoteOpensPicture(stray)).toBe(true)
    expect(appNoteRows([overseer, stray]).map((row) => row.showable)).toEqual([true, true])
  })
  it('opens no picture for a note with a page, on a file or with no picture', () => {
    const shot = '.factory/attachments/c/shot.png'
    expect(
      appNoteOpensPicture({
        ...note({ kind: 'website', url: 'https://acme.dev' }),
        screenshotFile: shot,
      }),
    ).toBe(false)
    expect(appNoteOpensPicture({ ...note({ kind: 'app' }), screenshotFile: shot })).toBe(false)
    expect(
      appNoteOpensPicture({
        ...note({ kind: 'attachment', file: 'a.png', media: 'image' }),
        screenshotFile: shot,
      }),
    ).toBe(false)
    expect(
      appNoteOpensPicture(note({ kind: 'overseer', path: '/stories', title: 'Stories' })),
    ).toBe(false)
  })
})

describe('websitePointingSource', () => {
  it('is a website note’s page by the address and title it shows, leaving out what it lacks', () => {
    expect(websitePointingSource('https://acme.dev/pricing', 'Pricing')).toEqual({
      kind: 'website',
      url: 'https://acme.dev/pricing',
      title: 'Pricing',
    })
    expect(websitePointingSource(undefined, '')).toEqual({ kind: 'website' })
  })
})

describe('the shared pick-to-note helper', () => {
  it('makes element and area targets from what the page reports', () => {
    expect(appNoteTargetOfPick({ selector: '#a', outerHtml: '<b />' })).toEqual({
      kind: 'element',
      selector: '#a',
      outerHtml: '<b />',
    })
    expect(appNoteTargetOfArea({ x: 1, y: 2, width: 3, height: 4 })).toEqual({
      kind: 'area',
      rect: { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' },
    })
  })
  it('adds a note with the next free id, its page, view and author', () => {
    const first: AppNote = {
      id: 'app-note-1',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<b />' }],
    }
    const target = appNoteTargetOfArea({ x: 1, y: 2, width: 3, height: 4 })
    const next = withAppNote([first], {
      projectId: 'p',
      target,
      comment: 'Too tight',
      source: { kind: 'app', title: 'Billing' },
      deepLink: { view: 'Billing', params: { tab: 'plan' } },
      author: 'agent',
    })
    expect(next[1]!.id).not.toBe(first.id)
    expect(next).toEqual([
      first,
      {
        id: next[1]!.id,
        projectId: 'p',
        view: 'Billing',
        params: { tab: 'plan' },
        comment: 'Too tight',
        kind: 'mark',
        targets: [target],
        source: { kind: 'app', title: 'Billing' },
        author: 'agent',
      },
    ])
    const plain = withAppNote([], {
      projectId: 'p',
      target,
      comment: '',
      source: { kind: 'website', url: 'https://acme.dev/pricing', title: '  ' },
      author: 'person',
    })[0]
    expect(plain).toEqual({
      id: plain!.id,
      projectId: 'p',
      comment: '',
      kind: 'mark',
      targets: [target],
      source: { kind: 'website', url: 'https://acme.dev/pricing' },
    })
  })
  it('adds a Capture with its picture under a Capture’s id', () => {
    const target = appNoteTargetOfArea({ x: 1, y: 2, width: 3, height: 4 })
    const [captured] = withAppNote([], {
      projectId: 'p',
      target,
      comment: 'Bolder',
      source: { kind: 'app', title: 'Billing' },
      screenshotFile: '.factory/attachments/chat/app-shot.png',
      kind: 'capture',
    })
    expect(captured!.id).toMatch(/^app-note-/)
    expect(captured).toEqual({
      id: captured!.id,
      projectId: 'p',
      comment: 'Bolder',
      kind: 'capture',
      targets: [target],
      source: { kind: 'app', title: 'Billing' },
      screenshotFile: '.factory/attachments/chat/app-shot.png',
    })
    expect(appNoteWhere(captured!)).toBe('Capture · Billing')
  })
})

describe('appPointingModes', () => {
  it('offers Capture beside Browse, Pick and Mark only when the host can take a picture', () => {
    expect(appPointingModes(false).map((mode) => mode.value)).toEqual(['browse', 'pick', 'mark'])
    expect(appPointingModes(true).map((mode) => mode.value)).toEqual([
      'browse',
      'pick',
      'mark',
      'capture',
    ])
    expect(appPointingModes(true)[3]).toEqual({
      value: 'capture',
      label: 'Capture',
      hint: 'Capture: take a picture of the page and crop it',
    })
  })
})

describe('agentAppNotesOf', () => {
  it('collects the notes agents made, from every message in order', () => {
    const agent = (id: string): AppNote => ({
      id,
      projectId: 'p',
      comment: '',
      author: 'agent',
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<b />' }],
    })
    const person: AppNote = { ...agent('mine'), author: 'person' }
    expect(
      agentAppNotesOf([
        { role: 'user', content: '', appNotes: [person] },
        { role: 'assistant', content: '', appNotes: [agent('x'), person] },
        { role: 'assistant', content: '' },
        { role: 'assistant', content: '', appNotes: [agent('y')] },
      ]).map((note) => note.id),
    ).toEqual(['x', 'y'])
  })
})

describe('agentAppNoteReplies', () => {
  it('keeps each reply’s notes apart and whole, so each keeps its number in its message', () => {
    const note = (id: string, author: AppNote['author']): AppNote => ({
      id,
      projectId: 'p',
      comment: '',
      author,
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<b />' }],
    })
    expect(
      agentAppNoteReplies([
        { role: 'user', content: '', appNotes: [note('mine', 'person')] },
        { role: 'assistant', content: '', appNotes: [note('x', 'agent'), note('z', 'agent')] },
        { role: 'assistant', content: '' },
        { role: 'assistant', content: '', appNotes: [note('y', 'agent')] },
      ]).map((reply) => reply.map((one) => one.id)),
    ).toEqual([['x', 'z'], ['y']])
  })
})

describe('appNoteRect', () => {
  it('reads the first target with a place on the page', () => {
    const rect = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' } as const
    const note = (targets: AppNote['targets']): AppNote => ({
      id: 'n',
      projectId: 'p',
      comment: '',
      targets,
    })
    expect(
      appNoteRect(
        note([
          { kind: 'element', selector: '#a', outerHtml: '' },
          { kind: 'area', rect },
        ]),
      ),
    ).toEqual({ x: 1, y: 2, width: 3, height: 4 })
    expect(appNoteRect(note([{ kind: 'element', selector: '#a', outerHtml: '' }]))).toBeNull()
  })
})

describe('appNotesOf', () => {
  it('keeps a stored note’s page and author, and drops ones that are not', () => {
    const stored = {
      id: 'n',
      projectId: 'p',
      comment: '',
      targets: [{ kind: 'element', selector: '#a', outerHtml: '<b />' }],
    }
    expect(
      appNotesOf([
        { ...stored, source: { kind: 'website', url: 'https://a.dev/', title: 'A' } },
        { ...stored, id: 'm', author: 'agent', source: { kind: 'app' } },
        { ...stored, id: 'bad-source', source: { kind: 'tv' } },
        { ...stored, id: 'bad-author', author: 'robot' },
      ]),
    ).toEqual([
      { ...stored, source: { kind: 'website', url: 'https://a.dev/', title: 'A' } },
      { ...stored, id: 'm', author: 'agent', source: { kind: 'app' } },
    ])
  })
})

describe('appNotesToSend', () => {
  const note = (screenshotFile?: string): AppNote => ({
    id: 'app-note-1',
    projectId: 'p1',
    comment: 'Make the renewal date easier to find.',
    targets: [{ kind: 'element', selector: '#renewal', outerHtml: '<p id="renewal"></p>' }],
    ...(screenshotFile ? { screenshotFile } : {}),
  })

  it('leaves a kept attachment path on the note and drops a data URL', () => {
    const kept = note('.factory/attachments/shot.png')
    const [sentKept, sentData] = appNotesToSend([kept, note('data:image/png;base64,abc')])
    expect(sentKept).toBe(kept)
    expect(sentData).not.toHaveProperty('screenshotFile')
    expect(sentData?.comment).toBe(kept.comment)
  })
})

describe('appPageMarks', () => {
  const at = (id: string, author?: 'agent', kind: 'element' | 'area' = 'element'): AppNote => ({
    id,
    projectId: 'p',
    comment: '',
    ...(author ? { author } : {}),
    targets: [
      kind === 'area'
        ? { kind: 'area', rect: { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' } }
        : { kind: 'element', selector: '#a', outerHtml: '<b />' },
    ],
  })
  it('numbers the person’s notes as their rows do and the agent’s apart, where they sit', () => {
    const box = { x: 1, y: 2, width: 3, height: 4 }
    const marks = appPageMarks([at('a'), at('b'), at('c', 'agent', 'area'), at('d')], (note) =>
      note.id === 'b' ? null : box,
    )
    expect(marks).toEqual([
      { id: 'a', badge: '1', agent: false, kind: 'element', box },
      { id: 'c', badge: 'A1', agent: true, kind: 'area', box },
      { id: 'd', badge: '3', agent: false, kind: 'element', box },
    ])
  })
})

describe('naming the app page a note is made on', () => {
  it('reads a view or route name as people say it', () => {
    expect(appViewTitle('billing')).toBe('Billing')
    expect(appViewTitle('accountSettings')).toBe('Account settings')
    expect(appViewTitle('account-settings')).toBe('Account settings')
    expect(appViewTitle('  team_members ')).toBe('Team members')
    expect(appViewTitle('')).toBe('')
  })

  it('names the app as a note page from where it says it is', () => {
    expect(appPointingSource(null)).toEqual({ kind: 'app' })
    expect(appPointingSource(undefined)).toEqual({ kind: 'app' })
    expect(appPointingSource({ view: 'billing', params: {} })).toEqual({
      kind: 'app',
      url: '/billing',
      title: 'Billing',
    })
    expect(
      appPointingSource({ view: 'accountSettings', params: { tab: 'plan', q: 'a b' } }),
    ).toEqual({
      kind: 'app',
      url: '/accountSettings?tab=plan&q=a+b',
      title: 'Account settings',
    })
  })

  it('names a page by its route inside the app, past where the app is served', () => {
    const served = 'https://host.test/api/v1/projects/acme/view/index.html?viewToken=t'
    expect(
      appPageTitle(
        { title: 'Acme', path: '/api/v1/projects/acme/view/settings/billing', rects: [] },
        served,
      ),
    ).toBe('Billing')
    expect(
      appPageTitle(
        { title: 'Acme', path: '/api/v1/projects/acme/view/index.html#/team-members', rects: [] },
        served,
      ),
    ).toBe('Team members')
    expect(
      appPageTitle(
        {
          title: 'Acme',
          path: '/api/v1/projects/acme/view/invoices/3f2a9c1e-77aa-4b1c-9d2e-0a1b2c3d4e5f',
          rects: [],
        },
        served,
      ),
    ).toBe('Invoices')
    expect(appPageTitle({ title: 'Acme', path: '/billing/42', rects: [] })).toBe('Billing')
  })

  it('falls back to the page title where the route names nothing', () => {
    const served = 'https://host.test/api/v1/projects/acme/view/index.html'
    expect(
      appPageTitle(
        { title: '  Acme plans ', path: '/api/v1/projects/acme/view/index.html', rects: [] },
        served,
      ),
    ).toBe('Acme plans')
    expect(
      appPageTitle({ title: 'Acme', path: '/api/v1/projects/acme/view/', rects: [] }, served),
    ).toBe('Acme')
    expect(appPageTitle({ title: 'Acme', path: '#/', rects: [] }, 'not a url')).toBe('Acme')
    expect(appPageTitle({ title: '', path: '', rects: [] })).toBe('')
  })

  it('fills a new note page name from its view when the host gives none', () => {
    const target = appNoteTargetOfArea({ x: 1, y: 2, width: 3, height: 4 })
    const [fromView] = withAppNote([], {
      projectId: 'p',
      target,
      comment: '',
      source: { kind: 'app' },
      deepLink: { view: 'billing', params: {} },
    })
    expect(fromView!.source).toEqual({ kind: 'app', title: 'Billing' })
    const [fromPage] = withAppNote([], {
      projectId: 'p',
      target,
      comment: '',
      source: { kind: 'app' },
      page: { title: 'Invoices' },
    })
    expect(fromPage!.source).toEqual({ kind: 'app', title: 'Invoices' })
    const [hosts] = withAppNote([], {
      projectId: 'p',
      target,
      comment: '',
      source: { kind: 'app', title: 'Plan' },
      deepLink: { view: 'billing', params: {} },
      page: { title: 'Invoices' },
    })
    expect(hosts!.source).toEqual({ kind: 'app', title: 'Plan' })
    const [site] = withAppNote([], {
      projectId: 'p',
      target,
      comment: '',
      source: { kind: 'website', url: 'https://acme.dev' },
      page: { title: 'Invoices' },
    })
    expect(site!.source).toEqual({ kind: 'website', url: 'https://acme.dev' })
  })
})

describe('appPointingChoices', () => {
  const PROJECTS = [
    { id: 'ui', title: 'TheFactory UI', hasApp: true },
    { id: 'tools', title: 'TheFactory Tools', hasApp: false },
  ]

  it('offers a project chat its own app by the name it is given', () => {
    expect(appPointingChoices(undefined, 'acme app')).toEqual({ appName: 'Acme app' })
    expect(appPointingChoices(undefined, undefined)).toEqual({ appName: 'The app' })
  })

  it('offers a group chat the projects with an app, and every project for a website', () => {
    expect(appPointingChoices(PROJECTS, 'ignored')).toEqual({
      app: [PROJECTS[0]],
      website: PROJECTS,
      appName: 'TheFactory UI app',
    })
    const both = [...PROJECTS, { id: 'web', title: 'Overseer Web', hasApp: true }]
    expect(appPointingChoices(both, undefined).appName).toBe('A project’s app')
  })

  it('opens a website among the chat’s own pages when it has no project to choose', () => {
    expect(appPointingChoices([], undefined)).toEqual({
      app: [],
      appName: 'A project’s app',
    })
  })
})

describe('appPointingHint', () => {
  it('says what a press does, and where Capture is at', () => {
    expect(appPointingHint('pick')).toBe('Pick: click anything to add a note')
    expect(appPointingHint('capture')).toBe('Capture: take a picture of the page and crop it')
    expect(appPointingHint('capture', 'idle')).toBe(
      'Capture: take a picture of the page and crop it',
    )
    expect(appPointingHint('capture', 'capturing')).toBe('Taking a picture of the page…')
    expect(appPointingHint('capture', 'preview')).toBe('Drag across the picture to crop it')
    expect(appPointingHint('capture', 'failed')).toBe('Drag across the picture to crop it')
    expect(appPointingHint('capture', 'uploading')).toBe('Adding…')
    expect(appPointingHint('mark', 'uploading')).toBe('Mark: drag across an area')
  })
})
