import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { APP_NOTE_ROW_NARROW_PX } from '../../../headless/utils/appNotesConstants'
import AppNoteRows from './AppNoteRows'

const layout = vi.hoisted(() => ({ width: 0 }))
vi.mock('react-native', async () => {
  const { useEffect } = await import('react')
  const mock = (await import('./appNoteTestMocks')).appNoteReactNativeMock
  return {
    ...mock,
    View: (
      props: Parameters<typeof mock.View>[0] & {
        onLayout?: (event: { nativeEvent: { layout: { width: number } } }) => void
      },
    ) => {
      useEffect(() => {
        props.onLayout?.({ nativeEvent: { layout: { width: layout.width } } })
      }, [])
      return mock.View(props)
    },
  }
})
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconChevronDown: () => null,
  IconClose: () => null,
  IconEye: () => null,
  IconGlobe: () => null,
  IconMonitor: () => null,
}))
vi.mock('../files/FileTypeIcon', () => ({ default: () => null }))

afterEach(() => {
  cleanup()
  layout.width = 0
})

const NOTES: AppNote[] = [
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
    targets: [{ kind: 'area', rect: { x: 0, y: 0, width: 5, height: 5, space: 'app-viewport' } }],
    source: { kind: 'app', title: 'Billing' },
  },
]

describe('native AppNoteRows', () => {
  it('shows rows with pictures, edits, removes, shows and links notes', async () => {
    const change = vi.fn()
    const show = vi.fn()
    const link = vi.fn()
    const view = render(
      <AppNoteRows
        notes={NOTES}
        onChangeNotes={change}
        onShowNote={show}
        onLinkNote={link}
        pictureSourceOf={(path) => ({ uri: `file:///${path}` })}
      />,
    )
    await act(async () => {})
    expect(view.getByText('2 notes for the agent')).toBeTruthy()
    expect(view.getByText('Billing')).toBeTruthy()
    expect(view.getAllByText('Pick').length).toBeGreaterThan(0)
    expect(view.getByLabelText('Agent note 2')).toBeTruthy()
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'file:///.factory/attachments/u.png',
    )
    fireEvent.change(view.getByLabelText('Note 1 for the agent'), { target: { value: 'Huge' } })
    expect(change).toHaveBeenLastCalledWith([{ ...NOTES[0], comment: 'Huge' }, NOTES[1]])
    fireEvent.click(view.getByLabelText('Remove note 2'))
    expect(change).toHaveBeenLastCalledWith([NOTES[0]])
    fireEvent.click(view.getAllByLabelText('Show it on the page')[1]!)
    expect(show).toHaveBeenCalledExactlyOnceWith('b')
    fireEvent.click(view.getByLabelText('“Upgrade” button'))
    expect(link).toHaveBeenLastCalledWith('a')
  })

  it('unlinks a linked row on a second press, folds to one line and hides pictures', () => {
    const link = vi.fn()
    const view = render(
      <AppNoteRows notes={NOTES} pictures={false} linkedNoteId="a" onLinkNote={link} />,
    )
    expect(view.queryByTestId('app-note-picture')).toBeNull()
    fireEvent.click(view.getByLabelText('“Upgrade” button'))
    expect(link).toHaveBeenLastCalledWith(null)
    expect(view.queryByLabelText('Remove note 1')).toBeNull()
    fireEvent.click(view.getByLabelText('Collapse notes'))
    expect(view.queryByLabelText('Note 1 for the agent')).toBeNull()
    expect(view.getByText('1. “Upgrade” button · 2. Area on Billing')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Expand notes'))
    expect(view.getByLabelText('Note 1 for the agent')).toBeTruthy()
  })

  it('offers no Show on page for a note on Overseer itself', () => {
    const overseer: AppNote = {
      id: 'o',
      projectId: '',
      comment: '',
      targets: [{ kind: 'element', selector: '#s', outerHtml: '<button>Save</button>' }],
      source: { kind: 'overseer', path: '/stories', title: 'Stories' },
    }
    const view = render(<AppNoteRows notes={[NOTES[0]!, overseer]} onShowNote={vi.fn()} />)
    expect(view.getAllByLabelText('Show it on the page')).toHaveLength(1)
  })

  it('shows nothing without notes', () => {
    expect(render(<AppNoteRows notes={[]} />).container.innerHTML).toBe('')
  })

  it('puts the note box on its own line under the rest when narrow', () => {
    layout.width = APP_NOTE_ROW_NARROW_PX - 1
    const view = render(<AppNoteRows notes={NOTES} onChangeNotes={vi.fn()} />)
    const line = view.getAllByTestId('app-note-line')[0]!
    expect(line.contains(view.getByLabelText('Note 1 for the agent'))).toBe(true)
    expect(view.queryAllByTestId('app-note-body')).toHaveLength(0)
  })

  it('keeps the note box beside the picture when wide', () => {
    layout.width = APP_NOTE_ROW_NARROW_PX
    const view = render(<AppNoteRows notes={NOTES} onChangeNotes={vi.fn()} />)
    const body = view.getAllByTestId('app-note-body')[0]!
    expect(body.contains(view.getByLabelText('Note 1 for the agent'))).toBe(true)
    expect(view.queryAllByTestId('app-note-line')).toHaveLength(0)
  })

  it('groups notes on the chat’s files under each file, each keeping the number it was made with', () => {
    const onFile = (id: string, file: string, line: number): AppNote => ({
      id,
      projectId: '',
      comment: id,
      targets: [{ kind: 'lines', startLine: line, endLine: line }],
      source: { kind: 'attachment', file, media: 'document', title: file.split('/').at(-1)! },
    })
    const view = render(
      <AppNoteRows
        notes={[
          onFile('one', '.factory/attachments/a/annual.ts', 3),
          onFile('two', '.factory/attachments/a/notes.md', 5),
          onFile('three', '.factory/attachments/a/annual.ts', 9),
        ]}
      />,
    )
    const text = view.container.textContent ?? ''
    expect(text.indexOf('annual.ts')).toBeLessThan(text.indexOf('notes.md'))
    expect(view.getAllByRole('header')).toHaveLength(2)
    expect(view.getAllByText('· 2 notes')).toHaveLength(1)
    expect(view.getAllByText('· 1 note')).toHaveLength(1)
    const badges = [...view.container.querySelectorAll('span')]
      .map((span) => span.textContent)
      .filter((value) => value === '1' || value === '2' || value === '3')
    expect(badges).toEqual(['1', '3', '2'])
  })

  it('puts even one page of the app’s notes under its head, as every client does', () => {
    const view = render(<AppNoteRows notes={[NOTE_FOR_GROUPS]} />)
    expect(view.getAllByRole('header')).toHaveLength(1)
    expect(view.getByLabelText('Billing · 1 note')).toBeTruthy()
  })
})

const NOTE_FOR_GROUPS: AppNote = {
  id: 'g',
  projectId: 'p',
  comment: '',
  targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
  source: { kind: 'app', title: 'Billing', url: '/settings/billing' },
}
