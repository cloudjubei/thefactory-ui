import { describe, expect, it } from 'vitest'
import { appNoteToolRow } from './appNoteToolRows'

const PDF = '.factory/attachments/c/0a1b2c-pricing-spec.pdf'
const made = {
  note: {
    id: 'n',
    projectId: '',
    comment: 'A long comment that never shows on the row',
    targets: [
      { kind: 'area', page: 3, rect: { x: 0, y: 0, width: 1, height: 1, space: 'page-pt' } },
    ],
    source: { kind: 'attachment', file: PDF, media: 'document' },
    author: 'agent',
  },
  listed: {
    noteId: 'n',
    number: 2,
    messageIndex: 4,
    author: 'agent',
    kind: 'Mark',
    label: 'Page 3, area',
    where: '',
  },
}

describe('appNoteToolRow', () => {
  it('says what the tool did in its one label, and the note it made and where, never the comment', () => {
    expect(appNoteToolRow('appNoteMark', { comment: 'x', options: { file: PDF } }, made)).toEqual({
      label: 'Mark an area',
      arg: 'note 2 · pricing-spec.pdf',
    })
    expect(appNoteToolRow('mcp__thefactory__appNoteMark', {}, JSON.stringify(made))).toEqual({
      label: 'Mark an area',
      arg: 'note 2 · pricing-spec.pdf',
    })
  })

  it('says only where while it waits or makes no note', () => {
    expect(appNoteToolRow('appNoteOpenAttachment', { file: PDF })).toEqual({
      label: 'Open a file',
      arg: 'pricing-spec.pdf',
    })
    expect(
      appNoteToolRow('appNoteCapture', { comment: 'c', attachmentPath: PDF }, 'not json'),
    ).toEqual({
      label: 'Take a picture',
      arg: 'pricing-spec.pdf',
    })
    expect(appNoteToolRow('appNoteOpenPage', { url: 'https://acme.dev/pricing/' })).toEqual({
      label: 'Open the page',
      arg: 'acme.dev/pricing',
    })
    expect(appNoteToolRow('appNoteList', undefined, { notes: [] })).toEqual({
      label: 'List the notes',
      arg: '',
    })
  })

  it('says the place of the page the agent has open for a call that names no file or address', () => {
    const PLACE = 'localhost:5173/projects/thefactory-knowledge/app'
    expect(
      appNoteToolRow('appNoteMark', { area: { ref: 'e88' }, comment: 'Cut off' }, undefined, PLACE),
    ).toEqual({ label: 'Mark an area', arg: PLACE })
    expect(appNoteToolRow('appNoteOpenPage', {}, undefined, PLACE)).toEqual({
      label: 'Open the page',
      arg: PLACE,
    })
    expect(appNoteToolRow('appNoteMark', { file: PDF }, undefined, PLACE)?.arg).toBe(
      'pricing-spec.pdf',
    )
  })

  it('says the page it opened once open: a website by its address, an attached file by its name', () => {
    const PLACE = 'localhost:5173/projects/thefactory-knowledge/app'
    const page = {
      sessionId: 's2',
      holder: 'agent',
      url: 'https://acme.dev/signup?plan=team',
      title: 'Sign up',
      kind: 'website',
      snapshot: '- button "Sign up" [ref=e3]',
    }
    expect(appNoteToolRow('appNoteOpenPage', { projectId: 'acme' }, page, PLACE)).toEqual({
      label: 'Open the page',
      arg: 'acme.dev/signup',
    })
    expect(
      appNoteToolRow(
        'appNoteOpenPage',
        { sessionId: 's3' },
        JSON.stringify({ ...page, kind: 'attachment', file: PDF.replace('.pdf', '.html') }),
        PLACE,
      ),
    ).toEqual({ label: 'Open the page', arg: 'pricing-spec.html' })
    expect(
      appNoteToolRow('appNoteOpenPage', { url: 'https://acme.dev/' }, { error: 'No page' }, PLACE),
    ).toEqual({ label: 'Open the page', arg: 'acme.dev' })
  })

  it('is no row for any other tool', () => {
    expect(appNoteToolRow('readPaths', {})).toBeNull()
  })
})
