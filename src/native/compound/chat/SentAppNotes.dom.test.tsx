import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import SentAppNotes from './SentAppNotes'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

vi.mock('../../icons', () => ({
  IconChevronRight: () => null,
  IconGlobe: () => null,
  IconMonitor: () => null,
}))
vi.mock('../files/FileTypeIcon', () => ({ default: () => null }))

afterEach(cleanup)

const NOTE: AppNote = {
  id: 'a',
  projectId: 'p',
  comment: 'Bigger',
  targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
  screenshotFile: '.factory/attachments/u.png',
}

describe('native SentAppNotes', () => {
  it('lists the notes with their pictures, as the host reads them', () => {
    const view = render(
      <SentAppNotes notes={[NOTE]} pictureSourceOf={(path) => ({ uri: `file:///${path}` })} />,
    )
    expect(view.getByText('“Upgrade” button')).toBeTruthy()
    expect(view.getByText('— Bigger')).toBeTruthy()
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'file:///.factory/attachments/u.png',
    )
  })

  it('marks an agent’s note', () => {
    const view = render(<SentAppNotes notes={[{ ...NOTE, author: 'agent' }]} align="start" />)
    expect(view.getByLabelText('Agent note 1')).toBeTruthy()
    expect(view.container.querySelector('img')).toBeNull()
  })

  it('groups the notes by file and page, and a tap opens the note where it was made', () => {
    const onPdf: AppNote = {
      id: 'p',
      projectId: '',
      comment: 'Annual $120 here',
      targets: [
        {
          kind: 'area',
          page: 2,
          rect: { x: 1, y: 1, width: 10, height: 10, space: 'page-pt' },
        },
      ],
      source: {
        kind: 'attachment',
        file: '.factory/attachments/a/pricing-spec.pdf',
        media: 'document',
        title: 'pricing-spec.pdf',
      },
    }
    const open = vi.fn()
    const view = render(<SentAppNotes notes={[NOTE, onPdf]} onOpenNote={open} />)
    expect(view.getByText('pricing-spec.pdf')).toBeTruthy()
    expect(view.getAllByRole('header')).toHaveLength(2)
    fireEvent.click(view.getByLabelText('Open note 2'))
    expect(open).toHaveBeenCalledWith('p')
  })

  it('puts notes on one page under its head too, and names an agent’s to open as the agent’s', () => {
    const open = vi.fn()
    const view = render(
      <SentAppNotes
        notes={[
          { ...NOTE, author: 'agent' },
          { ...NOTE, id: 'b', author: 'agent' },
        ]}
        onOpenNote={open}
      />,
    )
    expect(view.getAllByRole('header')).toHaveLength(1)
    fireEvent.click(view.getByLabelText('Open agent note 2'))
    expect(open).toHaveBeenCalledWith('b')
  })

  it('marks the row of the note last opened, as the chat shows again on return', () => {
    const view = render(
      <SentAppNotes notes={[NOTE, { ...NOTE, id: 'b' }]} onOpenNote={vi.fn()} openNoteId="b" />,
    )
    expect(view.getByLabelText('Open note 2').getAttribute('aria-pressed')).toBe('true')
    expect(view.getByLabelText('Open note 1').getAttribute('aria-pressed')).toBe('false')
  })

  it('reads only, with no open, where the chat opens no notes', () => {
    const view = render(<SentAppNotes notes={[NOTE]} />)
    expect(view.queryByRole('button')).toBeNull()
  })
})
