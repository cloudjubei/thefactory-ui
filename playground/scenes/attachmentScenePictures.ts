import { useEffect, useState } from 'react'
import type { ResolvedReviewEvidence } from '../../src/headless/api/generated'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { AppNote } from '../../src/headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../src/headless/utils/attachmentPointing'
import { loadPdfjsDocument, renderPdfjsPage } from '../../src/web/utils/pdfjsDocument'
import {
  ATTACHMENT_SCENE_APP_PICTURE_URL,
  ATTACHMENT_SCENE_EXPIRES_AT,
  ATTACHMENT_SCENE_IMAGE_URL,
  ATTACHMENT_SCENE_MADE,
  ATTACHMENT_SCENE_MANY,
  ATTACHMENT_SCENE_MEDIA,
  ATTACHMENT_SCENE_NOTES,
  ATTACHMENT_SCENE_OVERSEER_PICTURE_URL,
  ATTACHMENT_SCENE_PATHS,
  ATTACHMENT_SCENE_PDF_URL,
  ATTACHMENT_SCENE_REPLY,
  ATTACHMENT_SCENE_SAME_SECOND,
  ATTACHMENT_SCENE_SENT,
  ATTACHMENT_SCENE_SENT_WEBSITE,
  ATTACHMENT_SCENE_SIGN_OFF_EVIDENCE,
  ATTACHMENT_SCENE_SIGN_OFF_PREFIX,
  ATTACHMENT_SCENE_VIDEO_POSTER_URL,
  ATTACHMENT_SCENE_WEBSITE_PICTURE_URL,
  attachmentScenePicturePath,
} from './attachmentPointingFixtures'
import type { FixtureRoutes } from './onFixtures'
import { busyWhile } from './pageBusy'

const PAGE_SCALE = 2
const TILE_PAGE_SCALE = 1.5

type Box = { x: number; y: number; width: number; height: number }

function cropOf(source: CanvasImageSource, box: Box): string {
  const canvas = window.document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(box.width))
  canvas.height = Math.max(1, Math.round(box.height))
  canvas
    .getContext('2d')
    ?.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/png')
}

async function pagePictures(notes: readonly AppNote[]): Promise<[string, string][]> {
  if (!notes.length) return []
  const { document } = await loadPdfjsDocument(ATTACHMENT_SCENE_PDF_URL, workerSrc)
  const made: [string, string][] = []
  for (const note of notes) {
    const target = note.targets[0]
    if (target?.kind !== 'area' || target.page === undefined) continue
    const canvas = window.document.createElement('canvas')
    await renderPdfjsPage(document, target.page, canvas, PAGE_SCALE, 0, 1)
    const { x, y, width, height } = target.rect
    made.push([
      attachmentScenePicturePath(note)!,
      cropOf(canvas, {
        x: x * PAGE_SCALE,
        y: y * PAGE_SCALE,
        width: width * PAGE_SCALE,
        height: height * PAGE_SCALE,
      }),
    ])
  }
  return made
}

async function firstPagePicture(): Promise<string> {
  const { document } = await loadPdfjsDocument(ATTACHMENT_SCENE_PDF_URL, workerSrc)
  const canvas = window.document.createElement('canvas')
  await renderPdfjsPage(document, 1, canvas, TILE_PAGE_SCALE, 0, 1)
  return canvas.toDataURL('image/png')
}

function seeked(video: HTMLVideoElement, atSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    video.onseeked = () => resolve()
    video.onerror = () => reject(new Error('The scene video could not be read'))
    video.currentTime = atSec
  })
}

async function framePictures(notes: readonly AppNote[]): Promise<[string, string][]> {
  if (!notes.length) return []
  const video = window.document.createElement('video')
  video.muted = true
  video.preload = 'auto'
  video.src = ATTACHMENT_SCENE_MEDIA.video.url
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve()
    video.onerror = () => reject(new Error('The scene video could not be read'))
  })
  const made: [string, string][] = []
  for (const note of notes) {
    const target = note.targets[0]
    if (target?.kind !== 'moment') continue
    await seeked(video, target.timeSec)
    const whole = { x: 0, y: 0, width: video.videoWidth, height: video.videoHeight }
    made.push([attachmentScenePicturePath(note)!, cropOf(video, target.rect ?? whole)])
  }
  return made
}

async function imagePictures(
  notes: readonly AppNote[],
  imagePng: string,
): Promise<[string, string][]> {
  if (!notes.length) return []
  const picture = new window.Image()
  await new Promise<void>((resolve, reject) => {
    picture.onload = () => resolve()
    picture.onerror = () => reject(new Error('The scene picture could not be read'))
    picture.src = imagePng
  })
  return notes.flatMap((note) => {
    const target = note.targets[0]
    return target?.kind === 'area'
      ? [[attachmentScenePicturePath(note)!, cropOf(picture, target.rect)]]
      : []
  })
}

/**
 * The pictures of the fixture notes as the backend would keep them: a crop of the page, of the
 * frame (the whole frame without an area) or of the image, by `attachmentScenePicturePath`.
 */
async function drawScenePictures(
  notes: readonly AppNote[],
  imagePng: string,
): Promise<Record<string, string>> {
  const unique = [
    ...new Map(
      notes.flatMap((note) => {
        const path = attachmentScenePicturePath(note)
        return path ? [[path, note] as const] : []
      }),
    ).values(),
  ]
  const media = (kind: string) =>
    unique.filter((note) => note.source?.kind === 'attachment' && note.source.media === kind)
  const made = await Promise.all([
    pagePictures(media('document')),
    framePictures(media('video')),
    imagePictures(media('image'), imagePng),
  ])
  return Object.fromEntries(made.flat())
}

/** Every fixture note a scene shows, for the pictures the backend keeps of them. */
const SCENE_NOTES: AppNote[] = [
  ...(ATTACHMENT_SCENE_SENT.appNotes ?? []),
  ...(ATTACHMENT_SCENE_REPLY.appNotes ?? []),
  ...ATTACHMENT_SCENE_MADE,
  ...ATTACHMENT_SCENE_MANY,
  ...ATTACHMENT_SCENE_SAME_SECOND,
  ...Object.values(ATTACHMENT_SCENE_NOTES).flatMap((notes) => [...notes.mine, ...notes.agent]),
]

const OVERSEER_NOTE_PICTURE = (ATTACHMENT_SCENE_SENT.appNotes ?? []).find(
  (note) => note.source?.kind === 'overseer',
)?.screenshotFile

const APP_NOTE_PICTURE = (ATTACHMENT_SCENE_SENT.appNotes ?? []).find(
  (note) => note.source?.kind === 'app',
)?.screenshotFile

const WEBSITE_NOTE_PICTURE = ATTACHMENT_SCENE_SENT_WEBSITE.appNotes?.[0]?.screenshotFile

/** The scenes' drawn pictures as PNG, once each: the backend serves pictures as attached (PNG, JPEG). */
const rasters = new Map<string, Promise<string>>()
function rasterOf(svgUrl: string): Promise<string> {
  let made = rasters.get(svgUrl)
  if (!made) {
    made = new Promise((resolve, reject) => {
      const picture = new window.Image()
      picture.onload = () => {
        const canvas = window.document.createElement('canvas')
        canvas.width = picture.naturalWidth
        canvas.height = picture.naturalHeight
        canvas.getContext('2d')?.drawImage(picture, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      }
      picture.onerror = reject
      picture.src = svgUrl
    })
    rasters.set(svgUrl, made)
  }
  return made
}

/**
 * The scene's image, the Overseer, app and website notes' pictures, the video's poster, the PDF's first page as the backend
 * draws it for a phone's tile, and every fixture note's kept picture, as PNG.
 */
export type AttachmentScenePictures = {
  image: string
  overseer: string
  app: string
  website: string
  videoPoster: string
  firstPage: string
  notes: Record<string, string>
}

let drawn: Promise<AttachmentScenePictures> | undefined

/** Draws the scenes' pictures once for every scene: web and phone show the same ones. */
export function loadAttachmentScenePictures(): Promise<AttachmentScenePictures> {
  drawn ??= Promise.all([
    rasterOf(ATTACHMENT_SCENE_IMAGE_URL),
    rasterOf(ATTACHMENT_SCENE_OVERSEER_PICTURE_URL),
    rasterOf(ATTACHMENT_SCENE_APP_PICTURE_URL),
    rasterOf(ATTACHMENT_SCENE_WEBSITE_PICTURE_URL),
    rasterOf(ATTACHMENT_SCENE_VIDEO_POSTER_URL),
  ]).then(async ([image, overseer, app, website, videoPoster]) => ({
    image,
    overseer,
    app,
    website,
    videoPoster,
    firstPage: await firstPagePicture().catch(() => ''),
    notes: await drawScenePictures(SCENE_NOTES, image).catch(() => ({})),
  }))
  return drawn
}

/** The scenes' pictures once drawn; null until then. */
export function useAttachmentScenePictures(): AttachmentScenePictures | null {
  const [pictures, setPictures] = useState<AttachmentScenePictures | null>(null)
  useEffect(() => {
    let live = true
    busyWhile(loadAttachmentScenePictures()).then(
      (made) => live && setPictures(made),
      () => {},
    )
    return () => {
      live = false
    }
  }, [])
  return pictures
}

/**
 * The address a kept picture is served from in the scenes, as the backend would answer it: the
 * attached image, the Overseer, app or website note's picture, or a fixture note's crop. Pure.
 */
export function attachmentScenePictureOf(
  pictures: AttachmentScenePictures | null,
  path: string,
): string | undefined {
  if (!pictures) return undefined
  if (path === ATTACHMENT_SCENE_PATHS.image) return pictures.image
  if (path === OVERSEER_NOTE_PICTURE) return pictures.overseer
  if (path === APP_NOTE_PICTURE) return pictures.app
  if (path === WEBSITE_NOTE_PICTURE) return pictures.website
  return pictures.notes[path]
}

/** A kept picture's address as the scenes' hosts fetch one (`getPictureUrl`), once drawn. */
export async function attachmentScenePictureUrl(path: string): Promise<string | null> {
  return attachmentScenePictureOf(await loadAttachmentScenePictures(), path) ?? null
}

function signOffEvidenceOf(evidenceId: string | undefined) {
  const name = (evidenceId ?? '').slice(ATTACHMENT_SCENE_SIGN_OFF_PREFIX.length)
  const evidence = ATTACHMENT_SCENE_SIGN_OFF_EVIDENCE[name]
  if (!evidence) throw new Error(`No filed item ${evidenceId}`)
  return { name, evidence }
}

/** A sign-off file's preview as the backend serves it: a picture as PNG, anything else as filed. */
async function signOffPreviewUrl(url: string, media: 'image' | 'video' | undefined) {
  return media === 'image' ? rasterOf(url) : url
}

/**
 * The backend's answers for the sign-off files, in the page: each filed item resolved with its
 * preview (a picture or a recording), and each file's short-lived link. Nothing on the network.
 */
export const ATTACHMENT_SCENE_SIGN_OFF_ROUTES: FixtureRoutes = {
  '/api/v1/review-evidence/resolve': async (_, query): Promise<ResolvedReviewEvidence> => {
    const evidenceId = query.get('evidenceId') ?? ''
    const { name, evidence } = signOffEvidenceOf(evidenceId)
    return {
      projectId: query.get('projectId') ?? '',
      evidenceId,
      reference: `scene:${evidenceId}`,
      runId: 'scene-run',
      createdAt: Date.parse('2026-12-11T10:40:00.000Z'),
      kind: evidence.kind,
      title: name,
      ...(evidence.media
        ? {
            media: {
              kind: evidence.media,
              mediaType: evidence.mediaType,
              url: await signOffPreviewUrl(evidence.url, evidence.media),
              expiresAt: ATTACHMENT_SCENE_EXPIRES_AT,
            },
          }
        : {}),
    }
  },
  'POST /api/v1/projects/{projectId}/review-evidence/{evidenceId}/media-url': ({ evidenceId }) => ({
    url: signOffEvidenceOf(evidenceId).evidence.url,
    expiresAt: ATTACHMENT_SCENE_EXPIRES_AT,
  }),
}

/**
 * The phone's sign-off answers: as {@link ATTACHMENT_SCENE_SIGN_OFF_ROUTES}, but a paged document's
 * link is its first page as the backend draws it. A phone's tile adds `page=1` to that link, the
 * only page it asks for, and a scene's static file answers whatever query is added.
 */
export const ATTACHMENT_SCENE_SIGN_OFF_PHONE_ROUTES: FixtureRoutes = {
  ...ATTACHMENT_SCENE_SIGN_OFF_ROUTES,
  'POST /api/v1/projects/{projectId}/review-evidence/{evidenceId}/media-url': ({ evidenceId }) => {
    const { evidence } = signOffEvidenceOf(evidenceId)
    return { url: evidence.pageUrl ?? evidence.url, expiresAt: ATTACHMENT_SCENE_EXPIRES_AT }
  },
}

/**
 * A page of a scene PDF as the backend draws it for a phone's tile (`page=1`): every scene PDF is
 * the fixture one; only its first page is kept. Pure.
 */
export function attachmentScenePageOf(
  pictures: AttachmentScenePictures | null,
  path: string,
  page: number,
): string | undefined {
  if (!pictures?.firstPage || page !== 1) return undefined
  return attachmentFileOf(path)?.viewer === 'pages' ? pictures.firstPage : undefined
}
