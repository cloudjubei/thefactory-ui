import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import AttachedHtmlBody from './AttachedHtmlBody'
import type { AttachedHtmlFrameHost } from '../../../../headless/utils/attachedHtmlFrameTypes'

const HTML = attachmentFileOf('.factory/attachments/d/0a1b30-landing-v2.html')!
const SERVED = 'http://h/media?file=landing'
const MEDIA = { url: SERVED, expiresAt: '2999-01-01T00:00:00.000Z' }

const picked = (id: string, selector: string, x: number, agent = false): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets: [
    {
      kind: 'element',
      selector,
      outerHtml: '<button>Go</button>',
      rect: { x, y: 140, width: 120, height: 32, space: 'app-viewport' },
    },
  ],
  source: { kind: 'attachment', file: HTML.file, media: 'html', title: HTML.title },
  kind: 'pick',
  ...(agent ? { author: 'agent' as const } : {}),
})

function Harness({
  notes,
  host,
  agent = [],
}: {
  notes: AppNote[]
  host: AttachedHtmlFrameHost
  agent?: AppNote[]
}) {
  const pointing = useAttachmentPointing({
    attachment: HTML,
    context: { type: 'GROUP', groupId: 'g' },
    projectId: '',
    notes,
    onChangeNotes: vi.fn(),
    agentReplies: [agent],
    pointing: true,
    fixedMedia: MEDIA,
  })
  return <AttachedHtmlBody pointing={pointing} url={SERVED} host={host} where="HTML file" />
}

class SizedResizeObserver {
  private readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe() {
    this.callback(
      [{ contentRect: { width: 640, height: 480 } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
  disconnect() {}
}

const host = (): AttachedHtmlFrameHost => ({
  reloadKey: 0,
  onFrameEvent: vi.fn(),
  reload: vi.fn(),
})

const boxOf = (container: HTMLElement, id: string) =>
  (container.querySelector(`[data-note-mark="${id}"] > div`) as HTMLElement).style

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', SizedResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('AttachedHtmlBody', () => {
  it('serves the file in a frame with scripts only, no same origin and no referrer', () => {
    const { container } = render(<Harness notes={[]} host={host()} />)
    const frame = container.querySelector('iframe')!
    expect(frame.getAttribute('src')).toBe(SERVED)
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
    expect(frame.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(frame.getAttribute('title')).toBe('landing-v2.html')
  })

  it('tells the host of each load of the frame', () => {
    const frameHost = host()
    const { container } = render(<Harness notes={[]} host={frameHost} />)
    fireEvent.load(container.querySelector('iframe')!)
    expect(frameHost.onFrameEvent).toHaveBeenCalledWith(SERVED, { type: 'load' })
  })

  it('draws a picked element where the page says it sits now, not where it was picked', async () => {
    const notes = [picked('mine', 'main > button:nth-of-type(1)', 32)]
    const agent = [picked('theirs', 'main > button:nth-of-type(2)', 180, true)]
    const { container } = render(<Harness notes={notes} host={host()} agent={agent} />)
    const frame = container.querySelector('iframe')!
    expect(boxOf(container, 'mine').left).toBe('28px')
    const posted: { id: string; type: string; payload: { selectors: string[] } }[] = []
    frame.contentWindow!.postMessage = ((message: (typeof posted)[number]) =>
      posted.push(message)) as typeof window.postMessage
    fireEvent.load(frame)
    await act(async () => {})
    const locate = posted.find((message) => message.type === 'overseer:locate')!
    expect(locate.payload.selectors).toEqual([
      'main > button:nth-of-type(1)',
      'main > button:nth-of-type(2)',
    ])
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: frame.contentWindow,
          data: {
            overseerBridgeResponse: true,
            id: locate.id,
            ok: true,
            result: {
              title: 'Landing v2',
              path: '/',
              rects: [
                { x: 40, y: 154, width: 96, height: 21 },
                { x: 140, y: 154, width: 90, height: 21 },
              ],
            },
          },
        }),
      )
    })
    expect(boxOf(container, 'mine')).toMatchObject({ left: '36px', top: '150px', width: '104px' })
    expect(boxOf(container, 'theirs')).toMatchObject({ left: '136px', width: '98px' })
  })

  it('leaves off a note whose element the page no longer has', async () => {
    const { container } = render(<Harness notes={[picked('mine', '#gone', 32)]} host={host()} />)
    const frame = container.querySelector('iframe')!
    const posted: { id: string; type: string }[] = []
    frame.contentWindow!.postMessage = ((message: (typeof posted)[number]) =>
      posted.push(message)) as typeof window.postMessage
    fireEvent.load(frame)
    await act(async () => {})
    const locate = posted.find((message) => message.type === 'overseer:locate')!
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: frame.contentWindow,
          data: {
            overseerBridgeResponse: true,
            id: locate.id,
            ok: true,
            result: { title: '', path: '/', rects: [null] },
          },
        }),
      )
    })
    expect(container.querySelector('[data-note-mark="mine"]')).toBeNull()
  })
})
