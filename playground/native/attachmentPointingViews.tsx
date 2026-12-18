import { OnFixtures } from '../scenes/onFixtures'
import type { AttachmentSceneKind } from '../scenes/attachmentPointingFixtures'
import {
  renderAttachmentPointingNative,
  type NativeAttachmentSceneState,
} from './attachmentPointingNativeRenderers'
import type { NativeView } from './views'

const KINDS: readonly AttachmentSceneKind[] = ['image', 'pdf', 'md', 'code', 'html', 'video']

const kindOf = (address: URLSearchParams): AttachmentSceneKind => {
  const kind = address.get('kind')
  return KINDS.find((one) => one === kind) ?? 'pdf'
}

const one = <T extends string>(value: string | null, values: readonly T[], fallback: T): T =>
  values.find((entry) => entry === value) ?? fallback

const view = (
  id: string,
  title: string,
  fixture: (address: URLSearchParams) => NativeAttachmentSceneState,
): NativeView => ({
  id,
  title,
  render: (address) => <OnFixtures>{renderAttachmentPointingNative(fixture(address))}</OnFixtures>,
})

/**
 * Pointing at attachments on the phone, on fixed data (story 80c30be6, round 3): the phone is
 * always full screen; the notes slide in from the edge tab, with no pin.
 */
export const ATTACHMENT_POINTING_VIEWS: readonly NativeView[] = [
  view(
    'attachment-open',
    'A file full screen (kind: image, pdf, md, code, html, video; state: phone, phone-notes)',
    (address) => ({
      scene: 'open',
      kind: kindOf(address),
      show: one(address.get('state'), ['phone', 'phone-notes'] as const, 'phone'),
    }),
  ),
  view(
    'attachment-point-at-it',
    'Point at it (kind: image, video, pdf, html; state: hover, full, full-pressed, off)',
    (address) => ({
      scene: 'point',
      kind: one(address.get('kind'), ['image', 'video', 'pdf', 'html'] as const, 'image'),
      step: one(address.get('state'), ['hover', 'full', 'full-pressed', 'off'] as const, 'hover'),
    }),
  ),
  view(
    'attachment-notes-grouped',
    'Notes grouped by file (state: composer, sent, agent)',
    (address) => ({
      scene: 'grouped',
      show: one(address.get('state'), ['composer', 'sent', 'agent'] as const, 'composer'),
    }),
  ),
  view(
    'attachment-documents',
    'Documents (kind: pdf, md, code, csv; state: sidebar, no-sidebar)',
    (address) => ({
      scene: 'document',
      kind: one(address.get('kind'), ['pdf', 'md', 'code', 'csv'] as const, 'pdf'),
      sidebar: address.get('state') !== 'no-sidebar',
    }),
  ),
  view(
    'attachment-sent-note',
    'Opening a sent note; back in the chat its row is marked (state: overseer, app, image, website, pdf, video, code, agent)',
    (address) => ({
      scene: 'sent-note',
      note: one(
        address.get('state'),
        ['overseer', 'app', 'image', 'website', 'pdf', 'video', 'code', 'agent'] as const,
        'pdf',
      ),
      device: 'phone',
    }),
  ),
  view(
    'attachment-agent-thread',
    'The agent’s pointing in the thread (state: done, waiting, open-page)',
    (address) => ({
      scene: 'agent-thread',
      row: one(address.get('state'), ['done', 'waiting', 'open-page'] as const, 'done'),
    }),
  ),
  view(
    'attachment-html',
    'An attached HTML file (state: on-file, left, left-unknown, scripts-off)',
    (address) => ({
      scene: 'html',
      state: one(
        address.get('state'),
        ['on-file', 'left', 'left-unknown', 'scripts-off'] as const,
        'on-file',
      ),
      device: 'phone',
    }),
  ),
  view(
    'attachment-agent-points',
    'The agent points at a file (kind: pdf, video, html)',
    (address) => ({
      scene: 'agent-points',
      kind: one(address.get('kind'), ['pdf', 'video', 'html'] as const, 'pdf'),
    }),
  ),
  view(
    'attachment-show-file',
    'After Chat · notes: the composer’s rows with Show file back to the file',
    () => ({ scene: 'away' }),
  ),
  view(
    'attachment-pdf-viewer',
    'The PDF page viewer on the phone, pages as pictures: zoom and the page box in the strip; Find (from the backend’s text) and Outline, rotate, print or share, download in PDF tools (state: find, zoom, page, outline, rotate, tools)',
    (address) =>
      address.get('state') === 'tools'
        ? { scene: 'pdf-tools' }
        : {
            scene: 'pdf-viewer',
            tool: one(
              address.get('state'),
              ['find', 'zoom', 'page', 'outline', 'rotate'] as const,
              'find',
            ),
          },
  ),
  view(
    'attachment-edge-cases',
    'Empty, long names, many notes and notes at one second (state: empty, long-name, many, same-second)',
    (address) => ({
      scene: 'edge',
      case: one(
        address.get('state'),
        ['empty', 'long-name', 'many', 'same-second'] as const,
        'empty',
      ),
      device: 'phone',
    }),
  ),
  view(
    'attachment-tile',
    'The standard attachment tile (state: sent, composer, signoff, playing)',
    (address) => {
      const shown = one(
        address.get('state'),
        ['sent', 'composer', 'signoff', 'playing'] as const,
        'sent',
      )
      return shown === 'playing'
        ? { scene: 'tile', place: 'composer', playing: true }
        : { scene: 'tile', place: shown }
    },
  ),
  view(
    'attachment-recording-pages',
    'Part 4: a recording of the in-app browser, the pages visited under the scrubber, page lines in the notes, “Mark · Pricing” rows',
    () => ({ scene: 'recording-pages' }),
  ),
  view(
    'attachment-point-again',
    'Part 4: pointing again from a sent note, earlier notes faded under Earlier, their marks dimmed, new notes from 1',
    () => ({ scene: 'point-again' }),
  ),
]
