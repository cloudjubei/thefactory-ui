import type { ChatAppNoteMomentTarget } from 'thefactory-tools/types'
import type { AppNote } from '../../src/headless/utils/appNotesTypes'
import type { AttachmentFile } from '../../src/headless/utils/attachmentPointingTypes'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
import { ATTACHMENT_SCENE_FILES, ATTACHMENT_SCENE_NOTES } from './attachmentPointingFixtures'

/** A recording of the in-app browser, with the pages it visited. */
export const ATTACHMENT_SCENE_RECORDING_FILE: AttachmentFile = {
  ...ATTACHMENT_SCENE_FILES.video,
  title: 'Recording · Acme pricing',
  pagesVisited: [
    { timeSec: 0, url: 'https://acme.com/', title: 'Home' },
    { timeSec: 3, url: 'https://acme.com/pricing', title: 'Pricing' },
    { timeSec: 8, url: 'https://acme.com/checkout', title: 'Checkout' },
    { timeSec: 13, url: 'https://acme.com/pricing', title: 'Pricing' },
  ],
}

const recordingMoment = (
  id: string,
  comment: string,
  timeSec: number,
  page: { url: string; title: string },
): AppNote => {
  const moment: ChatAppNoteMomentTarget = { kind: 'moment', timeSec, page }
  return {
    id,
    projectId: '',
    comment,
    kind: 'mark',
    targets: [moment],
    source: {
      kind: 'attachment',
      file: ATTACHMENT_SCENE_RECORDING_FILE.file,
      media: 'video',
      title: ATTACHMENT_SCENE_RECORDING_FILE.title,
    },
  }
}

/** Moments marked on it, each with the page shown then. */
export const ATTACHMENT_SCENE_RECORDING_NOTES: AppNote[] = [
  recordingMoment('r1', 'Team price shows $12 here, $14 at checkout', 5, {
    url: 'https://acme.com/pricing',
    title: 'Pricing',
  }),
  recordingMoment('r2', 'Total skips the discount', 10, {
    url: 'https://acme.com/checkout',
    title: 'Checkout',
  }),
]

/** A sent message with notes on the HTML file, for pointing at it again. */
export const ATTACHMENT_SCENE_POINT_AGAIN_SENT: ChatMessageLike = {
  role: 'user',
  content: 'The trial button and the price look wrong.',
  startedAt: '2026-12-12T14:02:00',
  completedAt: '2026-12-12T14:02:00',
  appNotes: ATTACHMENT_SCENE_NOTES.html.mine,
}

/** The note made while pointing again, numbered from 1. */
export const ATTACHMENT_SCENE_POINT_AGAIN_NEW: AppNote[] = [
  {
    id: 'again-1',
    projectId: '',
    comment: 'Footer links are grey on grey',
    kind: 'mark',
    targets: [
      { kind: 'area', rect: { x: 24, y: 220, width: 300, height: 40, space: 'app-viewport' } },
    ],
    source: {
      kind: 'attachment',
      file: ATTACHMENT_SCENE_FILES.html.file,
      media: 'html',
      title: ATTACHMENT_SCENE_FILES.html.title,
    },
  },
]
