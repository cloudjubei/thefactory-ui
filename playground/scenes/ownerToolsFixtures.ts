import { useEffect, useState } from 'react'
import type { ProcessInput, ProcessRun, ProcessStep } from 'thefactory-tools/types'
import type { GroupStoryView, ProjectsContextValue, ToolsTreeRoot } from 'thefactory-ui/headless'
import type { GetProjectResponse } from '../../src/headless/api'
import { STORY_RUN } from '../../src/fakeBackend/fixtures/processRuns'
import { part, story } from './groupStoryFixtures'
import { usePageBusy } from './pageBusy'

export const OWNER_PROJECT = 'Acme web'
export const OWNER_GROUP = 'Acme'
export const PROJECT_TOOLS = 'Acme web Tools'
export const GROUP_TOOLS = 'Acme group tools'
export const TOOLS_REMOTE_URL = 'git@github.com:acme/acme-web-tools.git'
export const TOOLS_BAD_URL = 'acme-web-tools'
/** The backend's own words when it refuses a URL, as the 400 says them. */
export const TOOLS_REFUSED = `"${TOOLS_BAD_URL}" is not a git remote: give an https, ssh or scp-style URL with no credentials in it, or an absolute path.`

const AT = '2026-12-01T10:00:00.000Z'

const project = (
  id: string,
  title: string,
  over: Partial<GetProjectResponse> = {},
): GetProjectResponse => ({
  id,
  title,
  description: '',
  path: `/fake/projects/${id}`,
  repo_url: `https://example.invalid/${id}.git`,
  active: true,
  overrides: {},
  scopeGroupIds: [],
  mainGroupId: 'acme',
  createdAt: AT,
  updatedAt: AT,
  ...over,
})

export const ACME_WEB = project('acme-web', OWNER_PROJECT)
export const ACME_API = project('acme-api', 'Acme api')
export const ACME_WEB_TOOLS = project('acme-web-tools', PROJECT_TOOLS, {
  toolsOf: { projectId: 'acme-web' },
  repo_url: '',
})
export const ACME_GROUP_TOOLS = project('group-acme-tools', GROUP_TOOLS, {
  toolsOf: { groupId: 'acme' },
  repo_url: '',
})

/** Every project, the tools ones among them: what lookups read, never what a list shows. */
export const ALL_PROJECTS: GetProjectResponse[] = [
  ACME_WEB,
  ACME_WEB_TOOLS,
  ACME_API,
  ACME_GROUP_TOOLS,
]

/** The projects as the app holds them: tools projects are in `allProjects` only. */
export function projectsValue(all: GetProjectResponse[] = ALL_PROJECTS): ProjectsContextValue {
  const shown = all.filter((p) => !p.toolsOf)
  return {
    isLoaded: true,
    loadError: null,
    projects: shown,
    allProjects: all,
    activeProjectId: ACME_WEB.id,
    activeProject: ACME_WEB,
    setActiveProjectId: () => undefined,
    refresh: async () => undefined,
    projectRenames: [],
    isRenamesLoaded: true,
    subscribeProjectRenamed: () => () => undefined,
  }
}

export const PROJECT_TOOLS_FILES = [
  'README.md',
  'helpers/sign-in.ts',
  'patches/skip-captcha.patch',
  'scripts/seed-demo-data.ts',
  'scripts/trial-journey.spec.ts',
].map((relativePath) => ({ relativePath }))

export const GROUP_TOOLS_FILES = [
  'README.md',
  'helpers/api-client.ts',
  'patches/staging-endpoints.patch',
  'scripts/reset-sandbox.sh',
].map((relativePath) => ({ relativePath }))

export const PROJECT_ROOT: ToolsTreeRoot = {
  scope: 'project',
  toolsProjectId: ACME_WEB_TOOLS.id,
  label: PROJECT_TOOLS,
  files: PROJECT_TOOLS_FILES,
}

export const GROUP_ROOT: ToolsTreeRoot = {
  scope: 'group',
  toolsProjectId: ACME_GROUP_TOOLS.id,
  label: GROUP_TOOLS,
  files: GROUP_TOOLS_FILES,
}

export const OPEN_FILE = {
  project: {
    path: 'scripts/seed-demo-data.ts',
    content: [
      "import { apiClient } from '../helpers/sign-in'",
      '',
      '/** Fills a fresh sandbox with three demo shops and their orders. */',
      'export async function seedDemoData(baseUrl: string): Promise<void> {',
      '  const api = await apiClient(baseUrl)',
      "  for (const shop of ['north', 'south', 'east']) {",
      '    const { id } = await api.post(`/shops`, { name: `Demo ${shop}` })',
      '    await api.post(`/shops/${id}/orders`, { count: 12 })',
      '  }',
      '}',
    ].join('\n'),
  },
  group: {
    path: 'scripts/reset-sandbox.sh',
    content: [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      '',
      '# Drops and re-creates the shared sandbox database for every Acme repo.',
      'psql "$SANDBOX_URL" -c "drop schema public cascade; create schema public;"',
      'npm --prefix "$ACME_API_CHECKOUT" run migrate',
    ].join('\n'),
  },
} as const

const features = (done: number, total: number) =>
  Array.from({ length: total }, (_, i) => ({ status: i < done ? 'done' : 'pending' }) as const)

export const PROJECT_TOOLS_STORIES = [
  {
    id: 't1',
    title: 'Seed demo data for trials',
    status: 'reviewable',
    features: features(2, 2),
  },
  {
    id: 't2',
    title: 'Skip the captcha in sandboxes',
    status: 'done',
    features: features(1, 1),
  },
]

export const GROUP_TOOLS_STORIES = [
  {
    id: 'g1',
    title: 'Reset the shared sandbox',
    status: 'in_progress',
    features: features(0, 2),
  },
]

const runOf = (
  id: string,
  title: string,
  status: ProcessRun['status'],
  projectId: string,
  over: Partial<ProcessRun> = {},
): ProcessRun => ({
  ...STORY_RUN,
  id,
  projectId,
  scope: { kind: 'project', projectId },
  title,
  status,
  ...over,
})

const parkedFor = (message: string): Partial<ProcessRun> => ({
  park: { reason: 'gate', stepId: 'sign-off', message, parkedAt: 0 },
})

export const PROJECT_TOOLS_RUNS: ProcessRun[] = [
  runOf('r2', 'Seed demo data for trials', 'parked', ACME_WEB_TOOLS.id, parkedFor('Sign off.')),
  runOf('r4', 'Trial journey: checkout step', 'running', ACME_WEB_TOOLS.id),
  runOf('r7', 'Skip the captcha in sandboxes', 'succeeded', ACME_WEB_TOOLS.id, {
    endedAt: 1,
  }),
]

/** A project's Processes: its own runs with its tools' among them. */
export const PROJECT_RUNS: ProcessRun[] = [
  runOf('r1', 'Checkout keeps the basket after sign-in', 'running', ACME_WEB.id),
  PROJECT_TOOLS_RUNS[0]!,
  runOf('r3', 'Order history paging', 'parked', ACME_WEB.id, {
    park: { reason: 'step-failed', stepId: 'checks', message: 'Checks failed.', parkedAt: 0 },
  }),
  PROJECT_TOOLS_RUNS[1]!,
]

export const GROUP_TOOLS_RUNS: ProcessRun[] = [
  runOf('r5', 'Reset the shared sandbox', 'running', ACME_GROUP_TOOLS.id),
  runOf('r8', 'Staging endpoints patch', 'parked', ACME_GROUP_TOOLS.id, parkedFor('Sign off.')),
]

/** A group story with a part for the group's tools, beside its two repos' parts. */
export const GROUP_STORY_WITH_TOOLS: GroupStoryView = story(
  'gs-sandbox',
  'Trials on a clean sandbox',
  [
    part(ACME_GROUP_TOOLS.id, {
      projectTitle: GROUP_TOOLS,
      storyId: 'g1',
      storyTitle: 'Reset the shared sandbox',
      status: 'in_progress',
      featuresDone: 0,
      featuresTotal: 2,
      step: 1,
    }),
    part(ACME_WEB.id, {
      projectTitle: OWNER_PROJECT,
      storyId: 's5',
      storyTitle: 'Trial journey on the sandbox',
      status: 'pending',
      featuresDone: 0,
      featuresTotal: 2,
      step: 2,
    }),
    part(ACME_API.id, {
      projectTitle: 'Acme api',
      storyId: 's6',
      storyTitle: 'Sandbox migrations',
      status: 'pending',
      featuresDone: 0,
      featuresTotal: 1,
      step: 2,
    }),
  ],
  { groupId: 'acme', groupTitle: OWNER_GROUP, createdAt: AT, updatedAt: AT },
)

/** A process whose launch picks the script of its journey from the tools. */
export const TRIAL_INPUTS: ProcessInput[] = [
  { name: 'persona', label: 'Persona', kind: 'text', required: true },
  { name: 'script', label: 'Script', kind: 'tools-file', required: true },
]

export const PICKED_SCRIPT = { tools: 'project' as const, path: 'scripts/trial-journey.spec.ts' }

export const SCRIPT_STEP: ProcessStep = {
  id: 'journey',
  name: 'Trial journey',
  kind: 'script',
  serveVariant: true,
  script: { tools: PICKED_SCRIPT, inputs: { PERSONA: 'persona' } },
} as ProcessStep

export const SCRIPT_DEFINITION_INPUTS: ProcessInput[] = [
  { name: 'persona', label: 'Persona', kind: 'text', required: true },
  { name: 'journey', label: 'Journey note', kind: 'note-reference' },
  { name: 'script', label: 'Script file', kind: 'tools-file' },
]

/** What a tools run's story and a feature of it resolve to, and one gone: as the tools' refs show them. */
export const TOOLS_REF_STORY = {
  id: 't1',
  title: 'Seed demo data for trials',
  description: '',
  status: 'reviewable' as const,
  blockers: [],
}
export const TOOLS_REF_FEATURE = {
  id: 'f1',
  title: 'Three demo shops',
  description: '',
  status: 'done' as const,
  blockers: [],
}

export type LateSectionProps = { name: string; afterMs: number; height: number; growMs?: number }

/** Settings sections above the tools remote that finish loading late and grow, as Delivery and Agent types do. */
export const LATE_SECTIONS: LateSectionProps[] = [
  { name: 'Delivery', afterMs: 400, height: 520 },
  { name: 'Agent types', afterMs: 900, height: 640 },
  { name: 'Notes', afterMs: 1500, height: 380 },
]

/** A group's Settings opened cold on a busy machine: nothing loads for 3 s, then each section in turn, the last growing slowly until 6 s. */
export const COLD_GROUP_SECTIONS: LateSectionProps[] = [
  { name: 'Jira', afterMs: 3000, height: 420 },
  { name: 'Slack review thread', afterMs: 3800, height: 300 },
  { name: 'MCP servers', afterMs: 4500, height: 460 },
  { name: 'Delivery', afterMs: 5000, height: 520, growMs: 1000 },
]

/** How often a slowly growing section grows, in ms. */
const LATE_SECTION_STEP_MS = 100

/** How tall a section is while it still loads. */
export const LOADING_HEIGHT = 48

function lateSectionHeight(height: number, growMs: number, sinceMs: number): number {
  if (growMs <= 0 || sinceMs >= growMs) return height
  return Math.round(LOADING_HEIGHT + ((height - LOADING_HEIGHT) * sinceMs) / growMs)
}

/** How tall a late section is now: unset while it loads, then growing to its height over `growMs`. */
export function useLateSectionHeight({
  afterMs,
  height,
  growMs = 0,
}: LateSectionProps): number | undefined {
  const [sinceMs, setSinceMs] = useState<number | undefined>(undefined)
  usePageBusy(sinceMs === undefined || sinceMs < growMs)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined
    const timer = setTimeout(() => {
      const at = Date.now()
      setSinceMs(0)
      if (growMs <= 0) return
      interval = setInterval(() => {
        const since = Date.now() - at
        setSinceMs(since)
        if (since >= growMs) clearInterval(interval)
      }, LATE_SECTION_STEP_MS)
    }, afterMs)
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
    }
  }, [afterMs, growMs])
  return sinceMs === undefined ? undefined : lateSectionHeight(height, growMs, sinceMs)
}

/** A launch whose variants each take a ref, and a patch from a note or a tools file. */
export const VARIANT_PATCH_INPUTS: ProcessInput[] = [
  {
    name: 'variants',
    label: 'Variants',
    kind: 'variants',
    required: true,
    fields: [{ name: 'refs', label: 'Refs', kind: 'refs', required: true }],
  },
]

/** A patch kept in the group's tools. */
export const GROUP_PATCH = { tools: 'group' as const, path: 'patches/staging-endpoints.patch' }

/** A note a patch can be picked from. */
export const PATCH_NOTES = [{ id: 'n-log', label: 'Log each step' }]

/** A variant whose patch is not picked yet, as a launch opens it. */
export const VARIANT_PATCH_EMPTY = {
  variants: [{ label: '', values: { refs: [{ project: 'acme-web', ref: 'b71f03d' }] } }],
}

/** A variant whose patch is a file in the group's tools. */
export const VARIANT_PATCH_PICKED = {
  variants: [
    {
      label: '',
      values: { refs: [{ project: 'acme-web', ref: 'b71f03d', patchTools: GROUP_PATCH }] },
    },
  ],
}

/** Two variants folded: one patched from a note, one from a tools file. */
export const VARIANT_PATCH_FOLDED = {
  variants: [
    {
      label: 'Logged',
      values: {
        refs: [{ project: 'acme-web', ref: '4e1c9a2b7f00112233445566', patchNote: 'n-log' }],
      },
    },
    {
      label: 'Staging endpoints',
      values: { refs: [{ project: 'acme-web', ref: 'b71f03d', patchTools: GROUP_PATCH }] },
    },
  ],
}

/** Where a run read a variant's patch: the project's tools, at the commit it pinned. */
export const PATCH_READ_FROM = {
  scope: 'project' as const,
  owner: { projectId: 'acme-web' },
  toolsProjectId: 'acme-web-tools',
  commit: '5d2e8a913c4b7f60a1b2c3d4e5f60718293a4b5c',
  path: 'patches/skip-captcha.patch',
}
