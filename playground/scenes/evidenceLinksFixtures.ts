import type { ResolvedReviewEvidence, ReviewEvidenceRef } from '../../src/headless/api/generated'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { FixtureRoutes } from './onFixtures'
import { shot } from './runThroughFixtures'

export const EVIDENCE_PROJECT = FAKE_PROJECT_ID
const RUN = 'tester-run'
const RECORDING_ID = '5be0d7aa-4c1e-4d0b-9a51-2f7c0e9d1b33'
const VIDEO = new URL('./assets/run-through-mixed.webm', import.meta.url).href
const FOREVER = '2999-01-01T00:00:00.000Z'

/** The cited items' ids — `gone` names one the backend no longer keeps. */
export const EVIDENCE_IDS = {
  shot: '73951ec4-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
  issue: 'a41c9e02-6b7c-4d8e-9f0a-1b2c3d4e5f60',
  tip: 'c07e51b9-2c3d-4e5f-8a6b-7c8d9e0f1a2b',
  recording: RECORDING_ID,
  gone: '0f13aa77-3d4e-4f5a-9b6c-8d9e0f1a2b3c',
  pdf: '9d2f61a4-5b6c-4d7e-8f90-a1b2c3d4e5f6',
  audio: 'e3b8a0c1-7d6e-4f5a-9b8c-0d1e2f3a4b5c',
  notes: '4a7c9e1b-3d5f-4a6b-8c9d-0e1f2a3b4c5d',
} as const

/** A one-page PDF, as a PDF viewer reads it. */
const PDF_URL = `data:application/pdf;base64,${btoa(
  [
    '%PDF-1.4',
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj',
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 160]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj',
    '4 0 obj<</Length 52>>stream',
    'BT /F1 18 Tf 24 90 Td (Renewal date proof) Tj ET',
    'endstream endobj',
    '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj',
    'trailer<</Root 1 0 R>>',
    '%%EOF',
  ].join('\n'),
)}`

/** Half a second of a quiet tone, as a sound player reads it. */
const AUDIO_URL = (() => {
  const rate = 8000
  const samples = rate / 2
  const bytes = new Uint8Array(44 + samples)
  const view = new DataView(bytes.buffer)
  const text = (at: number, word: string) =>
    [...word].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  text(36, 'data')
  view.setUint32(40, samples, true)
  for (let i = 0; i < samples; i++) bytes[44 + i] = 128 + Math.round(20 * Math.sin(i / 4))
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`
})()

/** A notes file's words. */
const NOTES_URL = `data:text/markdown;charset=utf-8,${encodeURIComponent(
  '# Renewal date\n\n- Shown under the plan name\n- Hidden on a plan with no renewal\n',
)}`

/** Where each file's content plays or reads from, as `media-url` answers it. */
const CONTENT_URLS: Record<string, string> = {
  [EVIDENCE_IDS.pdf]: PDF_URL,
  [EVIDENCE_IDS.audio]: AUDIO_URL,
  [EVIDENCE_IDS.notes]: NOTES_URL,
}

const image = (kind: Parameters<typeof shot>[0]) => ({
  kind: 'image' as const,
  mediaType: 'image/svg+xml',
  url: shot(kind),
  expiresAt: FOREVER,
})

const recording = {
  evidenceId: RECORDING_ID,
  reference: `&${EVIDENCE_PROJECT}/evidence/${RECORDING_ID}`,
  media: { kind: 'video' as const, mediaType: 'video/webm', url: VIDEO, expiresAt: FOREVER },
}

const item = (
  evidenceId: string,
  over: Partial<ResolvedReviewEvidence>,
): ResolvedReviewEvidence => ({
  projectId: EVIDENCE_PROJECT,
  evidenceId,
  reference: `&${EVIDENCE_PROJECT}/evidence/${evidenceId}`,
  kind: 'screenshot',
  title: 'Evidence',
  runId: RUN,
  createdAt: Date.UTC(2026, 10, 19, 9),
  owner: { processRunId: 'run-hot-seat', stepId: 'walkthrough', stepName: 'Walkthrough' },
  ...over,
})

/** What `GET /review-evidence/resolve` answers for each kept item. */
const ITEMS: Record<string, ResolvedReviewEvidence> = {
  [EVIDENCE_IDS.shot]: item(EVIDENCE_IDS.shot, { title: 'Result screen', media: image('result') }),
  [EVIDENCE_IDS.issue]: item(EVIDENCE_IDS.issue, {
    title: 'Result shows 0 to 0',
    severity: 'major',
    media: image('result'),
    at: 431,
    recording,
  }),
  [EVIDENCE_IDS.tip]: item(EVIDENCE_IDS.tip, {
    title: 'Tooltip covers End turn',
    severity: 'minor',
    media: image('tooltip'),
    at: 201,
    recording,
  }),
  [EVIDENCE_IDS.pdf]: item(EVIDENCE_IDS.pdf, { kind: 'report', title: 'Renewal date proof' }),
  [EVIDENCE_IDS.audio]: item(EVIDENCE_IDS.audio, { kind: 'report', title: 'Voice note' }),
  [EVIDENCE_IDS.notes]: item(EVIDENCE_IDS.notes, { kind: 'report', title: 'Notes' }),
  [RECORDING_ID]: item(RECORDING_ID, {
    kind: 'recording',
    title: 'Run-through',
    media: recording.media,
  }),
}

const filed = (id: string, issue: NonNullable<ReviewEvidenceRef['issue']>): ReviewEvidenceRef =>
  ({
    id,
    runId: RUN,
    projectId: EVIDENCE_PROJECT,
    kind: 'screenshot',
    path: `${id}.svg`,
    mediaType: 'image/svg+xml',
    bytes: 1,
    createdAt: Date.UTC(2026, 10, 19, 9),
    issue,
  }) as ReviewEvidenceRef

/** The tester run's filings, which say what each issue's chip preview reads as what happened. */
const FILINGS: ReviewEvidenceRef[] = [
  filed(EVIDENCE_IDS.issue, {
    severity: 'major',
    title: 'Result shows 0 to 0',
    happened: 'Player 1 won on turn 9, but the result screen showed 0 points for both sides.',
    expected: 'The points each side scored.',
    view: '/game/result',
    at: 431,
  }),
  filed(EVIDENCE_IDS.tip, {
    severity: 'minor',
    title: 'Tooltip covers End turn',
    happened: 'Hovering a unit near the bottom right opened its tooltip over the End turn button.',
    view: '/game/hotseat',
    at: 201,
  }),
]

/** The reads a cited item makes, answered in the page; an item not listed is gone (404). */
export const EVIDENCE_ROUTES: FixtureRoutes = {
  '/api/v1/review-evidence/resolve': (_, query) => {
    const found = ITEMS[query.get('evidenceId') ?? '']
    if (!found) throw new Error('No longer kept')
    const at = query.get('at')
    return at === null ? found : { ...found, at: Number(at) }
  },
  '/api/v1/projects/{projectId}/review-evidence': () => FILINGS,
  'POST /api/v1/projects/{projectId}/review-evidence/{evidenceId}/media-url': (params) => ({
    url: CONTENT_URLS[params.evidenceId ?? ''] ?? VIDEO,
    expiresAt: FOREVER,
  }),
}

const cite = (id: string, at?: number) =>
  `&${EVIDENCE_PROJECT}/evidence/${id}${at === undefined ? '' : `@${at}`}`

/** What the agent wrote, as the chat and the report show it. */
export const EVIDENCE_TEXT = {
  ask: 'Play the hot-seat game end to end and tell me what you see.',
  chat: `I played a full hot-seat game, menu to result. ${cite(EVIDENCE_IDS.shot)} names the winner but shows no points, so I filed ${cite(EVIDENCE_IDS.issue)}. The turn also passes before a move finishes, at ${cite(RECORDING_ID, 90)}.`,
  report: `Two people can now play one game on the same screen. The menu starts a hot-seat match at ${cite(RECORDING_ID, 8)}, turns pass between the players at ${cite(RECORDING_ID, 90)} and the match ends on the ${cite(EVIDENCE_IDS.shot)}.\n\nTwo run-through issues stay open: ${cite(EVIDENCE_IDS.issue)} and ${cite(EVIDENCE_IDS.tip)}.`,
  missingAsk: 'Is the menu still showing “Hotseat”?',
  missing: `The first menu screenshot, ${cite(EVIDENCE_IDS.gone)}, was cleared with that run. The menu as it is now shows at ${cite(RECORDING_ID, 8)}.`,
} as const

/** The links the opened states and the evidence page show. */
export const EVIDENCE_LINKS = {
  shot: { kind: 'evidence', projectId: EVIDENCE_PROJECT, evidenceId: EVIDENCE_IDS.shot },
  issue: { kind: 'evidence', projectId: EVIDENCE_PROJECT, evidenceId: EVIDENCE_IDS.issue },
  moment: { kind: 'evidence', projectId: EVIDENCE_PROJECT, evidenceId: RECORDING_ID, at: 90 },
  gone: { kind: 'evidence', projectId: EVIDENCE_PROJECT, evidenceId: EVIDENCE_IDS.gone },
} as const
