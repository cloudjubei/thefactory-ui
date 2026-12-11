import { act, cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote, AppNoteRow } from '../../../../headless/utils/appNotesTypes'
import type { AttachmentFileNotes } from '../../../../headless/utils/attachmentPointingTypes'
import { MediaHostProvider } from '../signoff/MediaHostContext'
import type { InlineVideo, InlineVideoHandle } from '../signoff/signoffTypes'
import AttachmentVideoBody from './AttachmentVideoBody'
import { fakeAttachmentPointing } from './attachmentTestMocks'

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
  IconPause: () => null,
  IconPlay: () => null,
}))

afterEach(cleanup)

const FILE = '.factory/attachments/7f/0a1b31-signup-run.mp4'

function player() {
  const handle: Required<Pick<InlineVideoHandle, 'seek' | 'pause' | 'play'>> & InlineVideoHandle = {
    enterFullscreen: vi.fn(),
    seek: vi.fn(),
    pause: vi.fn(),
    play: vi.fn(),
    time: () => 0,
  }
  const asked: InlineVideo[] = []
  const host = {
    renderInlineVideo: (video: InlineVideo) => {
      asked.push(video)
      video.handleRef.current = handle
      return <div>player</div>
    },
  }
  const wrap = ({ children }: { children: ReactNode }) => (
    <MediaHostProvider value={host}>{children}</MediaHostProvider>
  )
  return { handle, asked, wrap }
}

const moment = (id: string, timeSec: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: '',
  kind: 'mark',
  targets: [{ kind: 'moment', timeSec }],
  ...(author ? { author } : {}),
})

const row = (id: string, number: number, agent = false): AppNoteRow => ({
  id,
  number,
  label: '',
  where: '',
  comment: '',
  agent,
  pictureText: '',
  pictureKind: 'moment',
  pictureFit: 'whole',
  file: FILE,
  showable: true,
})

const fileNotes = (
  drawn: AppNote[],
  mine: AppNoteRow[],
  agent: AppNoteRow[] = [],
): AttachmentFileNotes => ({ mine, agent, drawn, elsewhere: 0 })

const NO_NOTES = fileNotes([], [])

describe('native AttachmentVideoBody', () => {
  it('asks the host’s player for no controls of its own: the viewer’s bar is the one', () => {
    const { asked, wrap } = player()
    render(
      <AttachmentVideoBody
        pointing={fakeAttachmentPointing(FILE)}
        uri="v.mp4"
        drawn={[]}
        notes={NO_NOTES}
      />,
      {
        wrapper: wrap,
      },
    )
    expect(asked[0]).toEqual(expect.objectContaining({ uri: 'v.mp4', controls: false }))
  })

  it('its own Play and Pause drive the player, and the clock tells the time', () => {
    const { asked, handle, wrap } = player()
    const view = render(
      <AttachmentVideoBody
        pointing={fakeAttachmentPointing(FILE)}
        uri="v.mp4"
        drawn={[]}
        notes={NO_NOTES}
        durationSec={42}
      />,
      { wrapper: wrap },
    )
    expect(view.getByText('0:00 / 0:42')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Play'))
    expect(handle.play).toHaveBeenCalledTimes(1)
    act(() => {
      asked[0]!.onPlayingChange(true)
      asked[0]!.onTimeChange?.(13)
    })
    expect(view.getByText('0:13 / 0:42')).toBeTruthy()
    fireEvent.click(view.getByLabelText('Pause'))
    expect(handle.pause).toHaveBeenCalled()
  })

  it('a flag on the scrubber seeks to its moment and shows its note, the agent’s named so', () => {
    const { handle, wrap } = player()
    const pointing = fakeAttachmentPointing(FILE)
    const view = render(
      <AttachmentVideoBody
        pointing={pointing}
        uri="v.mp4"
        drawn={[
          { note: moment('m', 13), badge: '1', agent: false },
          { note: moment('a', 27, 'agent'), badge: '1', agent: true },
        ]}
        notes={fileNotes(
          [moment('m', 13), moment('a', 27, 'agent')],
          [row('m', 1)],
          [row('a', 1, true)],
        )}
        durationSec={42}
      />,
      { wrapper: wrap },
    )
    fireEvent.click(view.getByLabelText('Agent note 1 at 0:27'))
    expect(handle.seek).toHaveBeenCalledWith(27)
    expect(pointing.showNote).toHaveBeenCalledWith('a')
    expect(pointing.setPlace).toHaveBeenCalledWith({ timeSec: 27 })
    expect(view.getByLabelText('Note 1 at 0:13')).toBeTruthy()
  })

  it('Mark: a press on the frame takes the whole moment where it stands', () => {
    const { wrap } = player()
    const pointing = fakeAttachmentPointing(FILE, { mode: 'mark', place: { timeSec: 5 } })
    const view = render(
      <AttachmentVideoBody
        pointing={pointing}
        uri="v.mp4"
        drawn={[]}
        notes={NO_NOTES}
        durationSec={42}
      />,
      { wrapper: wrap },
    )
    const surface = view.getByLabelText('Drag across an area')
    fireEvent.mouseDown(surface, { clientX: 20, clientY: 20 })
    fireEvent.mouseUp(surface, { clientX: 20, clientY: 20 })
    expect(pointing.startDraft).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'moment', timeSec: 5 }),
      undefined,
    )
  })

  it('without a player from the host, keeps the scrubber and its flags', () => {
    const view = render(
      <AttachmentVideoBody
        pointing={fakeAttachmentPointing(FILE)}
        uri="v.mp4"
        drawn={[{ note: moment('m', 13), badge: '1', agent: false }]}
        notes={fileNotes([moment('m', 13)], [row('m', 1)])}
        durationSec={42}
      />,
    )
    expect(view.queryByText('player')).toBeNull()
    expect(view.getByLabelText('Note 1 at 0:13')).toBeTruthy()
  })

  it('notes at the same second share one flag with their count, and each press shows the next', () => {
    const { handle, wrap } = player()
    const notes = [moment('m', 13.2), moment('n', 13.8), moment('a', 13.5, 'agent')]
    const drawn = [
      { note: notes[0]!, badge: '1', agent: false },
      { note: notes[1]!, badge: '2', agent: false },
      { note: notes[2]!, badge: '1', agent: true },
    ]
    const first = fakeAttachmentPointing(FILE)
    const view = render(
      <AttachmentVideoBody
        pointing={first}
        uri="v.mp4"
        drawn={drawn}
        notes={fileNotes(notes, [row('m', 1), row('n', 2)], [row('a', 1, true)])}
        durationSec={42}
      />,
      { wrapper: wrap },
    )
    const flag = view.getByLabelText('3 notes at 0:13')
    expect(view.getByText('1 +2')).toBeTruthy()
    fireEvent.click(flag)
    expect(handle.seek).toHaveBeenCalledWith(13.2)
    expect(first.showNote).toHaveBeenCalledWith('m')
    cleanup()
    const shown = fakeAttachmentPointing(FILE, { shownNoteId: 'm' })
    const again = render(
      <AttachmentVideoBody
        pointing={shown}
        uri="v.mp4"
        drawn={drawn}
        notes={fileNotes(notes, [row('m', 1), row('n', 2)], [row('a', 1, true)])}
        durationSec={42}
      />,
      { wrapper: wrap },
    )
    expect(again.getByText('1 · 1/3')).toBeTruthy()
    fireEvent.click(again.getByLabelText('Note 1 at 0:13 · 1 of 3'))
    expect(shown.showNote).toHaveBeenCalledWith('n')
  })
})
