import type { ChatContext } from 'thefactory-tools/types'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useEffect, useRef, useState } from 'react'
import { ChatAttachmentUploadError } from '../../src/headless/api'
import {
  APP_NOTE_CHANGED_EVENT,
  type AppNote,
  type AppNotePage,
  type AppNoteSocket,
  type AppNoteSource,
  type AppPageCapture,
  type AppPointing,
  type AppPointingCaptureHost,
  type ScreenshotCapturedPixels,
} from 'thefactory-ui/headless'
import { BROWSER_VIEWPORT, PRICING_URL, plansArea, startTrialPoint } from './remoteBrowserFixtures'
import { busyTimeout, usePageBusy } from './pageBusy'

export const POINTING_PROJECT = 'acme-app'
export const POINTING_CONTEXT: ChatContext = { type: 'PROJECT', projectId: POINTING_PROJECT }
export const ACME_APP = 'Acme app'
export const APP_SOURCE: AppNoteSource = { kind: 'app', url: '/settings/billing', title: 'Billing' }
export const WEBSITE_SOURCE: AppNoteSource = { kind: 'website', url: PRICING_URL }

type Device = 'wide' | 'phone'
type Box = { x: number; y: number; width: number; height: number }
type Thing = { markup?: string; box: Record<Device, Box> }

/** The fake Acme billing page's pickable things, where they sit at each width. */
export const ACME_THINGS: Record<string, Thing> = {
  heading: {
    markup: '<h1 data-pick="heading">Billing</h1>',
    box: {
      wide: { x: 24, y: 76, width: 130, height: 40 },
      phone: { x: 20, y: 70, width: 120, height: 40 },
    },
  },
  renew: {
    markup: '<p data-pick="renew">Renews November 20 · Team plan</p>',
    box: {
      wide: { x: 24, y: 124, width: 300, height: 20 },
      phone: { x: 20, y: 116, width: 250, height: 22 },
    },
  },
  upgrade: {
    markup: '<button data-pick="upgrade">Upgrade</button>',
    box: {
      wide: { x: 24, y: 160, width: 112, height: 38 },
      phone: { x: 20, y: 150, width: 112, height: 44 },
    },
  },
  team: {
    markup: '<div data-pick="team">Team $24 10 projects · Shared boards</div>',
    box: {
      wide: { x: 232, y: 236, width: 196, height: 170 },
      phone: { x: 20, y: 220, width: 300, height: 130 },
    },
  },
  cards: {
    box: {
      wide: { x: 16, y: 228, width: 628, height: 186 },
      phone: { x: 12, y: 212, width: 316, height: 290 },
    },
  },
  invoices: {
    box: {
      wide: { x: 24, y: 440, width: 612, height: 170 },
      phone: { x: 20, y: 512, width: 300, height: 120 },
    },
  },
}

/** A note on the fake billing page, as the composer holds it. */
export function appNote(thing: string, comment: string, device: Device = 'wide'): AppNote {
  const { markup, box } = ACME_THINGS[thing]!
  const rect = { ...box[device], space: 'app-viewport' as const }
  return {
    id: `note-${thing}`,
    projectId: POINTING_PROJECT,
    comment,
    targets: [
      markup
        ? { kind: 'element', selector: `[data-pick="${thing}"]`, outerHtml: markup, rect }
        : { kind: 'area', rect },
    ],
    source: APP_SOURCE,
  }
}

/** A person's note on a page of the fake website: the pricing page's plans, or a box elsewhere. */
export function websiteNote(id: string, url: string, comment: string): AppNote {
  const viewport = BROWSER_VIEWPORT.desktop
  const button = startTrialPoint(viewport)
  const box =
    url === PRICING_URL
      ? plansArea(viewport)
      : { x: button.x - 60, y: button.y - 18, width: 120, height: 36 }
  return {
    id,
    projectId: POINTING_PROJECT,
    comment,
    kind: 'mark',
    targets: [{ kind: 'area', rect: { ...box, space: 'app-viewport' } }],
    source: { kind: 'website', url },
  }
}

/**
 * A socket that, once the page listens, says the chat's agent made these notes: as
 * `chats:app-note` does while the agent works, before its reply is stored.
 */
export function agentNoteSocket(notes: readonly AppNote[]): AppNoteSocket {
  return {
    on: <T>(event: string, handler: (data: T) => void) => {
      if (event !== APP_NOTE_CHANGED_EVENT || notes.length === 0) return () => {}
      return busyTimeout(() => {
        for (const note of notes)
          handler({
            context: POINTING_CONTEXT,
            chatKey: getChatContextKey(POINTING_CONTEXT),
            action: 'added',
            note,
          } as T)
      }, 0)
    },
  }
}

/**
 * A socket that, a moment after the page listens, says the chat's agent showed a note on a page
 * of the chat: as `chats:app-note` does, naming the page's project and session.
 */
export function agentShowsSocket(
  context: ChatContext,
  note: AppNote,
  page: AppNotePage,
  afterMs: number,
): AppNoteSocket {
  return {
    on: <T>(event: string, handler: (data: T) => void) => {
      if (event !== APP_NOTE_CHANGED_EVENT) return () => {}
      return busyTimeout(
        () =>
          handler({
            context,
            chatKey: getChatContextKey(context),
            action: 'shown',
            note,
            ...page,
          } as T),
        afterMs,
      )
    },
  }
}

/** The same, made by the chat's agent. */
export function agentNote(thing: string, comment: string, device: Device = 'wide'): AppNote {
  return { ...appNote(thing, comment, device), id: `agent-${thing}`, author: 'agent' }
}

const STYLE = `
*{box-sizing:border-box}body{margin:0;font:14px system-ui,-apple-system,"Segoe UI",sans-serif;color:#111827;background:#fff}
nav{height:52px;display:flex;align-items:center;gap:20px;padding:0 24px;border-bottom:1px solid #e5e7eb}
nav b{font-weight:700}nav span{color:#4b5563}nav .on{font-weight:600;color:#111827;border-bottom:2px solid #111827;padding:16px 0}
[data-pick],.card,.table{position:absolute;margin:0}
h1[data-pick]{left:24px;top:76px;font-size:28px;line-height:40px}
p[data-pick]{left:24px;top:124px;line-height:20px;color:#374151}
button[data-pick]{left:24px;top:160px;width:112px;height:38px;border:1px solid #9ca3af;border-radius:6px;background:#f9fafb;font:inherit}
.card{top:236px;width:196px;height:170px;border:1px solid #e5e7eb;border-radius:10px;padding:14px}
.card b{display:block}.card .price{font-size:22px;font-weight:700;margin:6px 0}.card .sub{font-size:13px;color:#4b5563}
.free{left:24px}div[data-pick="team"]{left:232px;border-color:#f97316}.business{left:440px}
.table{left:24px;top:440px;width:612px;height:170px;border:1px solid #e5e7eb;border-radius:10px;font-size:13px}
.row{display:flex;padding:12px 16px;border-bottom:1px solid #f3f4f6}.row span:first-child{flex:1}.row span{width:110px}.row.head{font-weight:600}
@media (max-width:500px){
nav{padding:0 20px}nav span{display:none}
h1[data-pick]{left:20px;top:70px;font-size:26px}
p[data-pick]{left:20px;top:116px;line-height:22px}
button[data-pick]{left:20px;top:150px;height:44px}
.free{display:none}div[data-pick="team"]{left:20px;top:220px;width:300px;height:130px}.business{left:20px;top:364px;width:300px;height:130px}
.table{left:20px;top:512px;width:300px;height:120px}
}`

const SCRIPT = (autoPick: boolean) => `
let active=false,picked=false
const post=el=>{const r=el.getBoundingClientRect();parent.postMessage({type:'overseer:pick.selected',payload:{selector:'[data-pick="'+el.dataset.pick+'"]',outerHtml:el.outerHTML,rect:{x:r.x,y:r.y,width:r.width,height:r.height}}},'*')}
addEventListener('message',e=>{if(e.data&&e.data.type==='overseer:pick.set'){active=e.data.payload.active;if(active&&${autoPick}&&!picked){picked=true;post(document.querySelector('[data-pick="upgrade"]'))}}})
addEventListener('click',e=>{if(!active)return;const el=e.target.closest('[data-pick]');if(!el)return;e.preventDefault();e.stopImmediatePropagation();post(el)},true)`

/**
 * The fake Acme billing page the project app shows: fixed layout, no network or clock. It answers
 * the bridge's pick.set and reports a press as pick.selected with where it sits; `autoPick` picks
 * the Upgrade button as soon as Pick turns on.
 */
export function acmePage({ autoPick = false }: { autoPick?: boolean } = {}): string {
  const cards = [
    '<div class="card free"><b>Free</b><div class="price">$0</div><div class="sub">1 project</div></div>',
    '<div class="card" data-pick="team"><b>Team</b><div class="price">$24</div><div class="sub">10 projects · Shared boards</div></div>',
    '<div class="card business"><b>Business</b><div class="price">$79</div><div class="sub">Unlimited · SSO</div></div>',
  ].join('')
  const rows = [
    ['Invoice', 'Date', 'Amount'],
    ['INV-0142', 'Oct 20', '$24.00'],
    ['INV-0131', 'Sep 20', '$24.00'],
    ['INV-0120', 'Aug 20', '$24.00'],
  ]
    .map(
      (row, i) =>
        `<div class="row${i === 0 ? ' head' : ''}">${row.map((cell) => `<span>${cell}</span>`).join('')}</div>`,
    )
    .join('')
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>${STYLE}</style></head><body><nav><b>Acme</b><span>Projects</span><span class="on">Billing</span><span>Team</span></nav>${ACME_THINGS.heading!.markup}${ACME_THINGS.renew!.markup}${ACME_THINGS.upgrade!.markup}${cards}<div class="table">${rows}</div><script>${SCRIPT(autoPick)}</script></body></html>`
}

/** The page's size beside the chat in each scene: what Capture's picture is taken at. */
export const ACME_PAGE_SIZE: Record<Device, { width: number; height: number }> = {
  wide: { width: 740, height: 760 },
  phone: { width: 390, height: 640 },
}

/** Where Capture crops in each scene: the renewal line and its button. */
export const ACME_CAPTURE_CROP: Record<Device, Box> = {
  wide: { x: 12, y: 112, width: 340, height: 96 },
  phone: { x: 10, y: 106, width: 300, height: 98 },
}

/** The kept path a scene's Capture is uploaded to. */
export const ACME_CAPTURE_PATH = '.factory/attachments/chat-acme/capture-renewal.png'

const svgText = (
  x: number,
  y: number,
  size: number,
  text: string,
  fill = '#111827',
  weight = 400,
) =>
  `<text x="${x}" y="${y}" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${text}</text>`

/**
 * The fake Acme billing page as Capture's picture of it: the same layout as `acmePage`, drawn as an
 * SVG so every load shows the same pixels.
 */
export function acmePicture(device: Device = 'wide'): string {
  const { width, height } = ACME_PAGE_SIZE[device]
  const phone = device === 'phone'
  const left = phone ? 20 : 24
  const cards = phone
    ? [
        {
          x: 20,
          y: 220,
          w: 300,
          h: 130,
          name: 'Team',
          price: '$24',
          sub: '10 projects · Shared boards',
          on: true,
        },
        {
          x: 20,
          y: 364,
          w: 300,
          h: 130,
          name: 'Business',
          price: '$79',
          sub: 'Unlimited · SSO',
          on: false,
        },
      ]
    : [
        { x: 24, y: 236, w: 196, h: 170, name: 'Free', price: '$0', sub: '1 project', on: false },
        {
          x: 232,
          y: 236,
          w: 196,
          h: 170,
          name: 'Team',
          price: '$24',
          sub: '10 projects · Shared boards',
          on: true,
        },
        {
          x: 440,
          y: 236,
          w: 196,
          h: 170,
          name: 'Business',
          price: '$79',
          sub: 'Unlimited · SSO',
          on: false,
        },
      ]
  const table = phone ? { x: 20, y: 512, w: 300, h: 120 } : { x: 24, y: 440, w: 612, h: 170 }
  const rows = [
    ['Invoice', 'Date', 'Amount'],
    ['INV-0142', 'Oct 20', '$24.00'],
    ['INV-0131', 'Sep 20', '$24.00'],
    ['INV-0120', 'Aug 20', '$24.00'],
  ]
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<rect y="51" width="${width}" height="1" fill="#e5e7eb"/>`,
    svgText(left, 31, 14, 'Acme', '#111827', 700),
    phone
      ? svgText(80, 31, 14, 'Billing', '#111827', 600)
      : [
          svgText(84, 31, 14, 'Projects', '#4b5563'),
          svgText(160, 31, 14, 'Billing', '#111827', 600),
          `<rect x="160" y="49" width="46" height="2" fill="#111827"/>`,
          svgText(228, 31, 14, 'Team', '#4b5563'),
        ].join(''),
    svgText(left, phone ? 104 : 108, phone ? 26 : 28, 'Billing', '#111827', 700),
    svgText(left, phone ? 132 : 139, 14, 'Renews November 20 · Team plan', '#374151'),
    `<rect x="${left}" y="${phone ? 150 : 160}" width="112" height="${phone ? 44 : 38}" rx="6" fill="#f9fafb" stroke="#9ca3af"/>`,
    svgText(left + 31, phone ? 177 : 184, 14, 'Upgrade'),
    ...cards.map(
      (card) =>
        `<rect x="${card.x}" y="${card.y}" width="${card.w}" height="${card.h}" rx="10" fill="#ffffff" stroke="${card.on ? '#f97316' : '#e5e7eb'}"/>` +
        svgText(card.x + 14, card.y + 30, 14, card.name, '#111827', 700) +
        svgText(card.x + 14, card.y + 62, 22, card.price, '#111827', 700) +
        svgText(card.x + 14, card.y + 88, 13, card.sub, '#4b5563'),
    ),
    `<rect x="${table.x}" y="${table.y}" width="${table.w}" height="${table.h}" rx="10" fill="#ffffff" stroke="#e5e7eb"/>`,
    ...rows
      .slice(0, phone ? 3 : 4)
      .map((row, i) =>
        row
          .map((cell, j) =>
            svgText(
              table.x + 16 + (phone ? j * 96 : j === 0 ? 0 : 280 + (j - 1) * 110),
              table.y + 26 + i * 40,
              13,
              cell,
              '#111827',
              i === 0 ? 600 : 400,
            ),
          )
          .join(''),
      ),
    '</svg>',
  ].join('')
}

/** The crop Capture keeps, drawn from the same picture. */
export function acmeCropPicture(device: Device = 'wide'): string {
  const { x, y, width, height } = ACME_CAPTURE_CROP[device]
  return acmePicture(device).replace(
    /^<svg [^>]*>/,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">`,
  )
}

/** A Capture's note on the fake billing page, as the composer holds it once added. */
export function captureNote(comment: string, device: Device = 'wide'): AppNote {
  return {
    id: 'app-note-renewal',
    projectId: POINTING_PROJECT,
    comment,
    kind: 'capture',
    targets: [{ kind: 'area', rect: { ...ACME_CAPTURE_CROP[device], space: 'app-viewport' } }],
    screenshotFile: ACME_CAPTURE_PATH,
    source: APP_SOURCE,
  }
}

/**
 * Where a scene's Capture stops: offered in the bar; the picture on its way, refused, held, cropped
 * or held with its note asked for; the crop adding, failing to add, or added as a row.
 */
export type CaptureStep =
  | 'offered'
  | 'taking'
  | 'error'
  | 'crop'
  | 'cropped'
  | 'note'
  | 'adding'
  | 'failed'
  | 'added'

export const CAPTURE_COMMENT = 'Make the renewal date bolder and the button filled.'
export const CAPTURE_REFUSED = 'The picture of the page could not be taken.'

const never = <T>() => new Promise<T>(() => {})

/** A fake host for a scene's Capture: its picture and crop, and an upload that does as the step says. */
export function sceneCaptureHost(
  step: CaptureStep | undefined,
  take: () => ScreenshotCapturedPixels,
  cropped: () => ScreenshotCapturedPixels,
): AppPointingCaptureHost | undefined {
  if (!step) return undefined
  return {
    adapter: {
      capture: () =>
        step === 'taking'
          ? never()
          : step === 'error'
            ? Promise.reject(new Error(CAPTURE_REFUSED))
            : Promise.resolve(take()),
      release: () => {},
      crop: async () => cropped(),
    },
    upload: () =>
      step === 'adding'
        ? never()
        : step === 'failed'
          ? Promise.reject(
              new ChatAttachmentUploadError(
                'The upload did not finish. Check the connection.',
                503,
              ),
            )
          : Promise.resolve(ACME_CAPTURE_PATH),
  }
}

/**
 * Walks a scene's Capture to its step through the real presses: Capture in the bar, then once the
 * picture is held a crop, Whole picture for the note, or a crop added with its note.
 */
export function useCaptureStep(
  step: CaptureStep | undefined,
  bar: AppPointing,
  capture: AppPageCapture | undefined,
  crop: Box,
  root: { current: HTMLElement | null },
  ready = true,
) {
  const started = useRef(false)
  const acted = useRef(false)
  const [shown, setShown] = useState(false)
  usePageBusy(!!step && step !== 'offered' && !shown)
  useEffect(() => {
    if (!step || step === 'offered' || !ready || started.current) return
    started.current = true
    bar.onModeChange('capture')
  })
  useEffect(() => {
    if (!step || acted.current || capture?.phase !== 'preview' || !capture.image) return
    acted.current = true
    setShown(true)
    if (step === 'crop') return
    if (step === 'note') {
      busyTimeout(() => {
        const buttons = root.current?.querySelectorAll<HTMLElement>('button,[role="button"]') ?? []
        ;[...buttons].find((button) => button.textContent === 'Whole picture')?.click()
      }, 50)
      return
    }
    capture.onCrop(crop, capture.image)
    if (step !== 'cropped') capture.onAdd(CAPTURE_COMMENT)
  })
}

export const TALL_PICTURE_PATH = '.factory/attachments/chat-acme/pick-dashboard.png'

/**
 * A tall, dark dashboard as a whole-page picture: a note on it shows its heading and first panel in
 * the row, not the whole page squashed.
 */
export function tallPicture(): string {
  const width = 1200
  const height = 3200
  const rows = Array.from({ length: 14 }, (_, i) => {
    const y = 560 + i * 180
    return `<rect x="380" y="${y}" width="780" height="150" rx="10" fill="#111827" stroke="#334155"/><text x="410" y="${y + 52}" font-size="30" fill="#e2e8f0" font-family="sans-serif">Panel ${i + 1}</text><rect x="410" y="${y + 80}" width="${200 + ((i * 97) % 480)}" height="18" rx="9" fill="#38bdf8"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#0b1220"/><rect x="0" y="0" width="340" height="${height}" fill="#0f172a"/><text x="28" y="70" font-size="30" font-weight="700" letter-spacing="2" fill="#38bdf8" font-family="sans-serif">KNOWLEDGE VIEWER</text><rect x="20" y="110" width="300" height="90" rx="10" fill="#1e293b" stroke="#475569"/><text x="40" y="165" font-size="30" font-weight="700" fill="#f8fafc" font-family="sans-serif">North Star</text><text x="380" y="80" font-size="54" font-weight="700" fill="#f8fafc" font-family="sans-serif">North Star</text><text x="380" y="140" font-size="26" fill="#94a3b8" font-family="sans-serif">The programme dashboard, from its stored analysis.</text><rect x="380" y="190" width="780" height="330" rx="12" fill="#111827" stroke="#2563eb"/><text x="410" y="250" font-size="34" font-weight="700" fill="#f8fafc" font-family="sans-serif">Progress</text><text x="410" y="340" font-size="64" font-weight="700" fill="#f8fafc" font-family="sans-serif">23%</text><text x="640" y="340" font-size="64" font-weight="700" fill="#4ade80" font-family="sans-serif">+23pp</text>${rows}</svg>`
}

/** A pick whose picture is the whole tall dashboard. */
export function tallNote(comment: string): AppNote {
  return {
    id: 'note-dashboard',
    projectId: POINTING_PROJECT,
    comment,
    targets: [
      {
        kind: 'element',
        selector: 'main.dashboard',
        outerHtml: '<main class="dashboard"><h1>North Star</h1></main>',
        rect: { x: 0, y: 0, width: 1200, height: 3200, space: 'app-viewport' },
      },
    ],
    screenshotFile: TALL_PICTURE_PATH,
    source: APP_SOURCE,
  }
}
