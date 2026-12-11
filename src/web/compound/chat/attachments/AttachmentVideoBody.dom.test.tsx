import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { APP_NOTE_FLASH_MS } from '../../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachmentVideoBody from './AttachmentVideoBody'

const VIDEO = attachmentFileOf('.factory/attachments/7f/0a1b31-signup-run.mp4')!
const SERVED = 'http://h/media?file=signup'
const MEDIA = { url: SERVED, expiresAt: '2999-01-01T00:00:00.000Z' }

const moment = (id: string, timeSec: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: id,
  kind: 'mark',
  targets: [{ kind: 'moment', timeSec }],
  source: { kind: 'attachment', file: VIDEO.file, media: 'video', title: VIDEO.title },
  ...(author ? { author } : {}),
})

function Harness({
  notes,
  agent = [],
  shown,
  onWhere = vi.fn(),
}: {
  notes: AppNote[]
  agent?: AppNote[]
  shown: (id: string) => void
  onWhere?: () => void
}) {
  const pointing = useAttachmentPointing({
    attachment: VIDEO,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: vi.fn(),
    agentReplies: [agent],
    pointing: false,
    fixedMedia: MEDIA,
  })
  return (
    <AttachmentVideoBody
      pointing={{
        ...pointing,
        showNote: (id) => {
          shown(id)
          pointing.showNote(id)
        },
      }}
      url={SERVED}
      where="Video"
      onWhere={onWhere}
    />
  )
}

class SizedResizeObserver {
  private readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe() {
    this.callback(
      [{ contentRect: { width: 640, height: 360 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  disconnect() {}
}

const loaded = (container: HTMLElement, duration = 60) => {
  const video = container.querySelector('video')!
  Object.defineProperty(video, 'duration', { value: duration, configurable: true })
  Object.defineProperty(video, 'videoWidth', { value: 1280, configurable: true })
  Object.defineProperty(video, 'videoHeight', { value: 720, configurable: true })
  fireEvent.loadedMetadata(video)
  return video
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', SizedResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('web AttachmentVideoBody', () => {
  it('serves the video and tells the host where it stands', () => {
    const onWhere = vi.fn()
    const { container } = render(<Harness notes={[]} shown={vi.fn()} onWhere={onWhere} />)
    expect(container.querySelector('video')!.getAttribute('src')).toBe(SERVED)
    expect(onWhere).toHaveBeenCalledWith({ video: { timeSec: 0, paused: true } })
  })

  it('a flag on the scrubber goes to its moment and shows its note, the agent’s in its colour', () => {
    const shown = vi.fn()
    const { container } = render(
      <Harness
        notes={[moment('mine', 12)]}
        agent={[moment('theirs', 30, 'agent')]}
        shown={shown}
      />,
    )
    loaded(container)
    const flags = [...container.querySelectorAll<HTMLButtonElement>('button[style]')]
    expect(flags).toHaveLength(2)
    expect(flags[0]!.style.left).toBe('20%')
    expect(flags[1]!.className).toContain('status-running')
    fireEvent.click(flags[1]!)
    expect(shown).toHaveBeenCalledWith('theirs')
    expect(flags[1]!.getAttribute('data-flashing')).toBe('true')
    expect(screen.getByText('0:30 / 1:00')).toBeTruthy()
  })

  it('notes at the same second share one flag, and each press shows the next', () => {
    const shown = vi.fn()
    const { container } = render(
      <Harness notes={[moment('a', 13), moment('b', 13.4), moment('c', 13.8)]} shown={shown} />,
    )
    loaded(container)
    const flag = screen.getByRole('button', { name: '3 notes at 0:13' })
    expect(flag.textContent).toBe('1 +2')
    fireEvent.click(flag)
    expect(flag.textContent).toBe('1 · 1/3')
    fireEvent.click(flag)
    expect(flag.textContent).toBe('2 · 2/3')
    expect(flag.getAttribute('aria-label')).toBe('Note 2 at 0:13 · 2 of 3')
    fireEvent.click(flag)
    fireEvent.click(flag)
    expect(shown.mock.calls.map(([id]) => id)).toEqual(['a', 'b', 'c', 'a'])
    expect(flag.getAttribute('data-flashing')).toBe('true')
  })

  it('a shared flag goes on to the next note even once the flash is over', () => {
    vi.useFakeTimers()
    const shown = vi.fn()
    const { container } = render(
      <Harness notes={[moment('a', 13)]} agent={[moment('x', 13.6, 'agent')]} shown={shown} />,
    )
    loaded(container)
    const flag = screen.getByRole('button', { name: '2 notes at 0:13' })
    fireEvent.click(flag)
    act(() => vi.advanceTimersByTime(APP_NOTE_FLASH_MS))
    fireEvent.click(flag)
    expect(shown.mock.calls.map(([id]) => id)).toEqual(['a', 'x'])
    expect(flag.textContent).toBe('1 · 2/2')
    expect(flag.className).toContain('status-running')
    vi.useRealTimers()
  })

  it('Play and Pause drive the video', () => {
    const { container } = render(<Harness notes={[]} shown={vi.fn()} />)
    const video = loaded(container)
    const play = vi.spyOn(video, 'play').mockResolvedValue()
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(play).toHaveBeenCalled()
    fireEvent.play(video)
    Object.defineProperty(video, 'paused', { value: false, configurable: true })
    const pause = vi.spyOn(video, 'pause').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(pause).toHaveBeenCalled()
  })
})
