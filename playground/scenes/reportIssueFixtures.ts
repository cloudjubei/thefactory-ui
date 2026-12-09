import type { AppNote, AppPageMark, RecorderResult, ReportIssueMark } from 'thefactory-ui/headless'

export const REPORT_PROJECTS = [
  { id: 'thefactory-ui', title: 'TheFactory UI' },
  { id: 'thefactory-backend', title: 'TheFactory Backend' },
  { id: 'thefactory-tools', title: 'TheFactory Tools' },
]

export const REPORT_WHERE = 'Overseer · TheFactory UI · Home'

export const REPORT_SOURCE = {
  kind: 'overseer' as const,
  path: '/projects/thefactory-ui',
  title: 'Home',
}

export const REPORT_NOTES: AppNote[] = [
  {
    id: 'app-note-run',
    projectId: 'thefactory-ui',
    comment: 'Nothing happens for 5 seconds',
    targets: [
      {
        kind: 'element',
        selector: 'html:nth-of-type(1) > body:nth-of-type(1) > button:nth-of-type(2)',
        outerHtml: '<button class="btn btn-primary">Run sign-off</button>',
      },
    ],
    source: REPORT_SOURCE,
    kind: 'pick',
  },
  {
    id: 'app-note-done',
    projectId: 'thefactory-ui',
    comment: '',
    targets: [
      { kind: 'area', rect: { x: 16, y: 300, width: 640, height: 180, space: 'app-viewport' } },
    ],
    source: REPORT_SOURCE,
    kind: 'mark',
  },
]

export const REPORT_MARKS_ON_PAGE: AppPageMark[] = [
  {
    id: 'app-note-run',
    badge: '1',
    agent: false,
    kind: 'element',
    box: { x: 858, y: 15, width: 105, height: 31 },
  },
  {
    id: 'app-note-done',
    badge: '2',
    agent: false,
    kind: 'area',
    box: { x: 16, y: 300, width: 640, height: 180 },
  },
]

export const REPORT_MARKS: ReportIssueMark[] = [
  { atMs: 18_000, note: 'Pressed Run sign-off' },
  { atMs: 44_000, note: '' },
]

export const REPORT_RECORDING: RecorderResult = {
  startedAt: '2026-12-09T14:12:00.000Z',
  durationMs: 45_000,
  clip: null,
  streams: {
    console: [
      ...Array.from({ length: 35 }, (_, i) => ({ t: i * 1000, level: 'log', text: `line ${i}` })),
      { t: 41_100, level: 'error', text: 'Couldn’t load features (500)' },
      { t: 41_200, level: 'error', text: 'Couldn’t load features (500)' },
      { t: 41_300, level: 'error', text: 'features.json is locked' },
    ],
    network: [
      ...Array.from({ length: 84 }, (_, i) => ({
        t: i * 500,
        kind: 'http' as const,
        method: 'GET',
        url: `/api/v1/r${i}`,
        status: 200,
      })),
      {
        t: 41_000,
        kind: 'http',
        method: 'GET',
        url: '/api/v1/projects/thefactory-ui/stories/43814947/features',
        status: 500,
      },
      {
        t: 41_050,
        kind: 'http',
        method: 'GET',
        url: '/api/v1/projects/thefactory-ui/stories/43814947/features',
        status: 500,
      },
    ],
    errors: [
      { t: 41_100, message: 'Couldn’t load features (500)', kind: 'unhandledrejection' },
      { t: 41_400, message: 'Cannot read properties of undefined', kind: 'render' },
    ],
    dom: Array.from({ length: 1204 }, (_, t) => ({ t, event: { type: 3 } })),
    diagnostics: [{ t: 1_000, fps: 60, heapMb: 120, ws: 'open' }],
  },
  truncated: {},
}

export const REPORT_CAPPED_RECORDING: RecorderResult = { ...REPORT_RECORDING, durationMs: 300_000 }
