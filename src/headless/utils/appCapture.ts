import type { BridgeRequest } from './appBridge'
import type { AppNoteBox, AppPageFound } from './appNotesTypes'

/** Public ref API shared by the iframe and native WebView. */
export interface ProjectAppViewHandle {
  /** Capture the mounted document, including its live form state, without reloading it. */
  captureHtml(): Promise<string>
}

export const APP_CAPTURE_TIMEOUT_MS = 10_000
export const APP_CAPTURE_MAX_CHARS = 2_000_000
/** A locate is asked on every resize, so an app whose bridge cannot answer is given up on soon. */
export const APP_LOCATE_TIMEOUT_MS = 3_000

type PendingCall = {
  settle: (response: BridgeAnswer) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

type BridgeAnswer = { ok?: unknown; result?: unknown; error?: unknown }

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

function boxOf(value: unknown): AppNoteBox | null {
  if (!value || typeof value !== 'object') return null
  const box = value as Record<string, unknown>
  return finite(box.x) &&
    finite(box.y) &&
    finite(box.width) &&
    finite(box.height) &&
    box.width > 0 &&
    box.height > 0
    ? { x: box.x, y: box.y, width: box.width, height: box.height }
    : null
}

function foundOf(result: unknown): AppPageFound | null {
  if (!result || typeof result !== 'object') return null
  const value = result as { title?: unknown; path?: unknown; rects?: unknown }
  if (!Array.isArray(value.rects)) return null
  return {
    title: typeof value.title === 'string' ? value.title : '',
    path: typeof value.path === 'string' ? value.path : '',
    rects: value.rects.map(boxOf),
  }
}

/** Host-initiated bridge calls are separate from the app-initiated request dispatcher. */
export class AppCaptureRequests implements ProjectAppViewHandle {
  private sequence = 0
  private readonly pending = new Map<string, PendingCall>()

  private readonly send: (request: BridgeRequest) => void

  constructor(send: (request: BridgeRequest) => void) {
    this.send = send
  }

  captureHtml(): Promise<string> {
    return this.call(
      { type: 'overseer:capture-html' },
      APP_CAPTURE_TIMEOUT_MS,
      'The App did not answer capture-html. Update its bridge and try again.',
      (response) => {
        const html = (response.result as { html?: unknown } | undefined)?.html
        if (
          response.ok === true &&
          typeof html === 'string' &&
          html.length > 0 &&
          html.length <= APP_CAPTURE_MAX_CHARS
        )
          return html
        throw new Error(
          typeof response.error === 'string'
            ? response.error
            : 'The App returned invalid or oversized capture HTML.',
        )
      },
    )
  }

  /** Where each element sits in the App now, by selector, and the page it is on. */
  locate(selectors: readonly string[]): Promise<AppPageFound> {
    return this.call(
      { type: 'overseer:locate', payload: { selectors: [...selectors] } },
      APP_LOCATE_TIMEOUT_MS,
      'The App did not answer locate.',
      (response) => {
        const found = response.ok === true ? foundOf(response.result) : null
        if (found) return found
        throw new Error(
          typeof response.error === 'string' ? response.error : 'The App answered locate wrongly.',
        )
      },
    )
  }

  private call<T>(
    request: Omit<BridgeRequest, 'id'>,
    timeoutMs: number,
    silence: string,
    read: (response: BridgeAnswer) => T,
  ): Promise<T> {
    const id = `app-capture-${++this.sequence}`
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(silence))
      }, timeoutMs)
      this.pending.set(id, {
        settle: (response) => {
          try {
            resolve(read(response))
          } catch (error) {
            reject(error)
          }
        },
        reject,
        timer,
      })
      try {
        this.send({ ...request, id })
      } catch (error) {
        clearTimeout(timer)
        this.pending.delete(id)
        reject(error)
      }
    })
  }

  /** True only for a response to one of our outstanding calls. */
  receive(raw: unknown): boolean {
    let value = raw
    if (typeof value === 'string') {
      try {
        value = JSON.parse(value)
      } catch {
        return false
      }
    }
    if (!value || typeof value !== 'object') return false
    const response = value as BridgeAnswer & { overseerBridgeResponse?: unknown; id?: unknown }
    if (response.overseerBridgeResponse !== true || typeof response.id !== 'string') return false
    const call = this.pending.get(response.id)
    if (!call) return false
    clearTimeout(call.timer)
    this.pending.delete(response.id)
    call.settle(response)
    return true
  }

  cancel(): void {
    for (const call of this.pending.values()) {
      clearTimeout(call.timer)
      call.reject(new Error('The App view closed or navigated before capture completed.'))
    }
    this.pending.clear()
  }
}

export function liveAppCaptureRequest(raw: unknown, projectId: string): string | null {
  if (!raw || typeof raw !== 'object') return null
  const request = raw as { projectId?: unknown; requestId?: unknown }
  return request.projectId === projectId &&
    typeof request.requestId === 'string' &&
    request.requestId.length > 0
    ? request.requestId
    : null
}
