import { describe, expect, it } from 'vitest'
import { appNoteGroups } from './appNoteGroups'
import type { AppNote } from './appNotesTypes'

const VIDEO = '.factory/attachments/c/signup-run.mp4'
const IMAGE = '.factory/attachments/c/0a1b2c-error.png'
const moment = (id: string, file: string, timeSec: number): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets: [{ kind: 'moment', timeSec }],
  source: { kind: 'attachment', file, media: 'video' },
})

describe('appNoteGroups', () => {
  it('groups notes by file in the order first pointed at, each keeping its made number', () => {
    const groups = appNoteGroups([
      moment('a', VIDEO, 13),
      {
        id: 'b',
        projectId: '',
        comment: 'b',
        targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 1, height: 1, space: 'media-px' } }],
        source: { kind: 'attachment', file: IMAGE, media: 'image' },
      },
      moment('c', '.factory/attachments/c/signup-run-fixed.mp4', 12),
      moment('d', VIDEO, 27),
    ])
    expect(
      groups.map((group) => [
        group.name,
        group.icon,
        group.count,
        group.rows.map((row) => row.number),
      ]),
    ).toEqual([
      ['signup-run.mp4', 'video', '2 notes', [1, 4]],
      ['error.png', 'image', '1 note', [2]],
      ['signup-run-fixed.mp4', 'video', '1 note', [3]],
    ])
    expect(groups[0]?.file).toBe(VIDEO)
    expect(groups[0]?.key).toBe(`file:${VIDEO}`)
  })

  it('says only how each note was made under its group: the head names the file or page', () => {
    const groups = appNoteGroups([
      moment('a', VIDEO, 13),
      {
        id: 'o',
        projectId: '',
        comment: '',
        kind: 'pick',
        targets: [{ kind: 'element', selector: '#t', outerHtml: '<h1>T</h1>' }],
        source: { kind: 'overseer', path: '/stories', title: 'Stories' },
      },
    ])
    expect(groups.map((group) => group.rows.map((row) => row.where))).toEqual([['Mark'], ['Pick']])
  })

  it('groups notes on pages and Overseer by where they were made', () => {
    const groups = appNoteGroups([
      {
        id: 'o',
        projectId: '',
        comment: '',
        targets: [{ kind: 'element', selector: '#t', outerHtml: '<h1>T</h1>' }],
        source: { kind: 'overseer', path: '/stories', title: 'Stories' },
      },
      {
        id: 'w',
        projectId: 'p',
        comment: '',
        targets: [{ kind: 'element', selector: '#t', outerHtml: '<h1>T</h1>' }],
        source: { kind: 'website', url: 'https://acme.dev/pricing' },
      },
      {
        id: 'n',
        projectId: 'p',
        comment: '',
        targets: [{ kind: 'element', selector: '#t', outerHtml: '<b/>' }],
      },
    ])
    expect(groups.map((group) => [group.key, group.icon, group.file])).toEqual([
      ['overseer:Stories', 'overseer', undefined],
      ['website:acme.dev/pricing', 'website', undefined],
      ['app:', 'app', undefined],
    ])
  })

  it('is empty for no notes', () => {
    expect(appNoteGroups([])).toEqual([])
  })
})
