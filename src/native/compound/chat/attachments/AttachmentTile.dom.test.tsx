import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import AttachmentTile from './AttachmentTile'

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({
  IconClose: () => null,
  IconMaximize: () => null,
  IconPlay: () => null,
  IconPointer: () => null,
}))
vi.mock('../../files/FileTypeIcon', () => ({ default: () => null }))
vi.mock('./AttachmentCalloutPlayer', () => ({
  default: ({
    plays,
    fallback,
    getUri,
  }: {
    plays: { play: string }
    fallback: ReactNode
    getUri: () => Promise<string | null>
  }) => (
    <figure aria-label={`player ${plays.play}`} data-reads={String(typeof getUri)}>
      {fallback}
    </figure>
  ),
}))
vi.mock('../../../primitives/BottomSheet', () => ({
  default: ({
    isOpen,
    title,
    children,
  }: {
    isOpen: boolean
    title: string
    children: ReactNode
  }) => (isOpen ? <section aria-label={title}>{children}</section> : null),
}))
vi.mock('../../../primitives/Button', () => ({
  Button: ({
    children,
    onPress,
    accessibilityLabel,
  }: {
    children: ReactNode
    onPress: () => void
    accessibilityLabel?: string
  }) => (
    <button aria-label={accessibilityLabel} onClick={onPress}>
      {children}
    </button>
  ),
}))

afterEach(cleanup)

const PATH = '.factory/attachments/7f/0a1b2d-pricing-spec.pdf'

describe('native AttachmentTile', () => {
  it('opens the file full screen at a tap', () => {
    const open = vi.fn()
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: true, removable: false })}
        onOpen={open}
      />,
    )
    expect(view.getByText('pricing-spec.pdf')).toBeTruthy()
    fireEvent.click(view.getByLabelText('pricing-spec.pdf full screen'))
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('holding it opens the callout: Point at it before Full screen, then Remove', () => {
    const point = vi.fn()
    const remove = vi.fn()
    const open = vi.fn()
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: true, removable: true })}
        onOpen={open}
        onPointAt={point}
        onRemove={remove}
      />,
    )
    fireEvent.contextMenu(view.getByLabelText('pricing-spec.pdf full screen'))
    const callout = view.getByLabelText('pricing-spec.pdf', { selector: 'section' })
    const labels = [...callout.querySelectorAll('button')].map((button) =>
      button.getAttribute('aria-label'),
    )
    expect(labels).toEqual([
      'Point at pricing-spec.pdf',
      'pricing-spec.pdf full screen',
      'Remove pricing-spec.pdf',
    ])
    fireEvent.click(view.getByLabelText('Point at pricing-spec.pdf'))
    expect(point).toHaveBeenCalledTimes(1)
    expect(view.queryByLabelText('pricing-spec.pdf', { selector: 'section' })).toBeNull()
  })

  it('has no Point at it anywhere when the host does not point', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        onOpen={vi.fn()}
        onPointAt={vi.fn()}
      />,
    )
    fireEvent.contextMenu(view.getByLabelText('pricing-spec.pdf full screen'))
    expect(view.queryByLabelText('Point at pricing-spec.pdf')).toBeNull()
    expect(view.queryByLabelText('Remove pricing-spec.pdf')).toBeNull()
  })

  it('shows an image’s picture as the host reads it', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf('.factory/attachments/7f/0a-shot.png', {
          pointing: false,
          removable: false,
        })}
        imageSource={{ uri: 'https://files.test/shot.png' }}
        onOpen={vi.fn()}
      />,
    )
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'https://files.test/shot.png',
    )
  })

  it('a PDF shows its first page, in the tile and in the callout, where the host reads one', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        imageSource={{ uri: 'https://files.test/raw.pdf' }}
        pageSource={{ uri: 'https://files.test/spec.pdf?page=1' }}
        onOpen={vi.fn()}
      />,
    )
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'https://files.test/spec.pdf?page=1',
    )
    fireEvent.contextMenu(view.getByLabelText('pricing-spec.pdf full screen'))
    const callout = view.getByLabelText('pricing-spec.pdf', { selector: 'section' })
    expect(callout.querySelector('img')?.getAttribute('src')).toBe(
      'https://files.test/spec.pdf?page=1',
    )
  })

  it('a page picture is never used for a file that is no PDF, nor an image source for a PDF', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        imageSource={{ uri: 'https://files.test/raw.pdf' }}
        onOpen={vi.fn()}
      />,
    )
    expect(view.container.querySelector('img')).toBeNull()
    cleanup()
    const doc = render(
      <AttachmentTile
        tile={attachmentTileOf('.factory/attachments/7f/0a-notes.md', {
          pointing: false,
          removable: false,
        })}
        pageSource={{ uri: 'https://files.test/notes.md?page=1' }}
        onOpen={vi.fn()}
      />,
    )
    expect(doc.container.querySelector('img')).toBeNull()
  })

  it('a video shows its poster, in the tile and in the callout, where the chat has one', () => {
    const video = attachmentTileOf('.factory/attachments/7f/0a1b31-signup-run.mp4', {
      pointing: false,
      removable: false,
    })
    const view = render(
      <AttachmentTile tile={video} posterUrl="https://files.test/run.jpg" onOpen={vi.fn()} />,
    )
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(
      'https://files.test/run.jpg',
    )
    fireEvent.contextMenu(view.getByLabelText('signup-run.mp4 full screen'))
    const callout = view.getByLabelText('signup-run.mp4', { selector: 'section' })
    expect(callout.querySelector('img')?.getAttribute('src')).toBe('https://files.test/run.jpg')
    cleanup()
    const bare = render(<AttachmentTile tile={video} posterUrl={null} onOpen={vi.fn()} />)
    expect(bare.container.querySelector('img')).toBeNull()
  })

  it('a poster is never drawn on a file that is no video', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: false })}
        posterUrl="https://files.test/run.jpg"
        onOpen={vi.fn()}
      />,
    )
    expect(view.container.querySelector('img')).toBeNull()
  })

  it('says what is wrong with the file under its name, where the host flags one', () => {
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf(PATH, { pointing: false, removable: true })}
        warning="Not in the words"
        onOpen={vi.fn()}
      />,
    )
    expect(view.getByText('Not in the words')).toBeTruthy()
  })
  it('plays a video or a sound in its callout, Full screen still its own button', () => {
    const getPlayUri = vi.fn(async () => 'https://media/run.mp4')
    const view = render(
      <AttachmentTile
        tile={attachmentTileOf('.factory/attachments/7f/0a1b31-signup-run.mp4', {
          pointing: false,
          removable: true,
        })}
        getPlayUri={getPlayUri}
        onOpen={vi.fn()}
        onRemove={vi.fn()}
        defaultCalloutOpen
      />,
    )
    expect(view.getByLabelText('player Play signup-run.mp4')).toBeTruthy()
    expect(view.getAllByLabelText('signup-run.mp4 full screen')).toHaveLength(2)
    expect(view.getByLabelText('Remove signup-run.mp4')).toBeTruthy()
    cleanup()
    const still = render(
      <AttachmentTile
        tile={attachmentTileOf('.factory/attachments/7f/0a1b31-signup-run.mp4', {
          pointing: false,
          removable: false,
        })}
        onOpen={vi.fn()}
        defaultCalloutOpen
      />,
    )
    expect(still.queryByLabelText(/^player /)).toBeNull()
  })
})
