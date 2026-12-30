import { DOWNLOAD_URL_KEPT_MS } from './fileBlobConstants'

const PRINT_FRAME = 'data-print-frame'

async function objectUrlOf(url: string): Promise<string> {
  const answer = await fetch(url)
  if (!answer.ok) throw new Error(`${answer.status}`)
  return URL.createObjectURL(await answer.blob())
}

/** The bytes base64 text holds. Pure. */
export function blobOfBase64(base64: string, type: string): Blob {
  const text = atob(base64)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Hands the browser an object URL to download under a name, and lets the URL go once it has had time to read it. */
function downloadObjectUrl(url: string, name: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_URL_KEPT_MS)
}

/** Saves bytes the app holds as a browser download under a name. */
export function downloadBlob(blob: Blob, name: string): void {
  downloadObjectUrl(URL.createObjectURL(blob), name)
}

/**
 * Saves a file under its name from wherever it is served, another origin included: it is read
 * first and saved from the app's own copy, so the app never goes to the file's address instead.
 */
export async function downloadFileFrom(url: string, name: string): Promise<void> {
  downloadObjectUrl(await objectUrlOf(url), name)
}

/**
 * Sends a file to the system's print dialog: the app's own copy in a hidden frame, printed once
 * it loads. The frame stays until the next print, which replaces it.
 */
export async function printFileFrom(url: string): Promise<void> {
  const own = await objectUrlOf(url)
  const before = document.querySelector<HTMLIFrameElement>(`iframe[${PRINT_FRAME}]`)
  if (before) {
    const was = before.getAttribute('src')
    before.remove()
    if (was) URL.revokeObjectURL(was)
  }
  const frame = document.createElement('iframe')
  frame.setAttribute(PRINT_FRAME, '')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;'
  frame.addEventListener('load', () => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
  })
  frame.setAttribute('src', own)
  document.body.appendChild(frame)
}
