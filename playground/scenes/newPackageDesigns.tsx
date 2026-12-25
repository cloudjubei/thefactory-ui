import { useState, type ReactNode } from 'react'
import type { StoryPlanFeatureField, StoryPlanView } from 'thefactory-tools/types'
import {
  GROUP_PLAN_COPY,
  GROUP_PLAN_PHASE_LINES,
  groupPlanDecisions,
  groupPlanLegRows,
  type DeploymentStepRowView,
  type GroupPlanLegRow,
  type GroupPlanView,
  type PlanGateFeatureView,
} from 'thefactory-ui/headless'
import { ModelChip } from 'thefactory-ui/web'
import {
  IconChevronDown,
  IconChevronRight,
  IconDelete,
  IconEdit,
  IconPlus,
} from '../../src/web/icons'
import Alert from '../../src/web/primitives/Alert'
import { Button } from '../../src/web/primitives/Button'
import Field from '../../src/web/primitives/Field'
import { Input } from '../../src/web/primitives/Input'
import SegmentedControl from '../../src/web/primitives/SegmentedControl'
import { Switch } from '../../src/web/primitives/Switch'
import { SecretInput } from '../../src/web/compound/SecretInput'
import StatusControl from '../../src/web/compound/StatusControl'
import DurationChip from '../../src/web/compound/chips/DurationChip'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import DependencyBulletBase from '../../src/web/compound/stories/DependencyBulletBase'
import DeploymentStepList from '../../src/web/compound/deployment/DeploymentStepList'
import PlanGateDecisions from '../../src/web/compound/process/PlanGateDecisions'
import PlanGateFeatureChanges from '../../src/web/compound/process/PlanGateFeatureChanges'
import PlanGateMarkChip from '../../src/web/compound/process/PlanGateMarkChip'
import PlanGatePanel from '../../src/web/compound/process/PlanGatePanel'
import { GroupStoryStoryChip } from '../../src/web/compound/groupStories/GroupStoryBits'
import type { Scene, SceneState } from '../showcase/types'
import { PLAN_READY } from './planGateFixtures'

const noop = () => {}

function Board({ children, width = 760 }: { children: ReactNode; width?: number }) {
  return (
    <div
      data-design-board
      className="p-4"
      style={{ maxWidth: width, background: 'var(--surface-base)' }}
    >
      {children}
    </div>
  )
}

/* ───────────────────────── Board 1: a new-project leg ───────────────────────── */

const NEW_PROJECT = {
  id: 'thefactory-video',
  title: 'TheFactory Video',
  folder: '~/Documents/Work/thefactory-video',
  scaffoldFrom: 'thefactory-tools',
  github: 'kchmurzynski/thefactory-video · private',
  group: 'TheFactory',
}

const plan = (over: Partial<StoryPlanView>): StoryPlanView => ({
  ...PLAN_READY.view,
  spec: [],
  questions: [],
  ...over,
})

const VIDEO_PLAN = plan({
  storyId: 'story-video-package',
  runId: 'run-plan-video',
  spec: [{ field: 'plan', before: undefined, after: '1. Move the video code from tools.' }],
  features: [
    { id: 'f-move', title: 'Video code in its own package', mark: 'new', changed: [] },
    { id: 'f-release', title: 'Release 0.1.0 to npm', mark: 'new', changed: [] },
  ],
})

const TOOLS_PLAN = plan({
  storyId: 'story-tools-video',
  runId: 'run-plan-tools-video',
  features: [
    { id: 'f-use', title: 'Use thefactory-video ^0.1.0', mark: 'new', changed: [] },
    { id: 'f-drop', title: 'Video code in tools', mark: 'dropped', changed: [] },
  ],
})

const UI_PLAN = plan({
  storyId: 'story-ui-video',
  runId: 'run-plan-ui-video',
  features: [
    {
      id: 'f-player',
      title: 'Player reads from thefactory-video',
      mark: 'changed',
      changed: ['context'],
    },
  ],
})

const AT_GATE = { reason: 'gate', stepId: 'plan-gate', message: 'Approve the plan to start.' }

const VIDEO_GROUP: GroupPlanView = {
  groupRunId: 'group-run-video',
  groupId: 'thefactory',
  title: 'Video in its own package',
  legs: [
    {
      legId: 'leg-video',
      projectId: NEW_PROJECT.id,
      storyId: VIDEO_PLAN.storyId,
      title: 'Video in its own package',
      runId: VIDEO_PLAN.runId,
      status: 'parked',
      standing: 'waiting',
      park: AT_GATE,
      plan: VIDEO_PLAN,
    },
    {
      legId: 'leg-tools',
      projectId: 'thefactory-tools',
      storyId: TOOLS_PLAN.storyId,
      title: 'Use the video package',
      runId: TOOLS_PLAN.runId,
      status: 'parked',
      standing: 'waiting',
      park: AT_GATE,
      plan: TOOLS_PLAN,
    },
    {
      legId: 'leg-ui',
      projectId: 'thefactory-ui',
      storyId: UI_PLAN.storyId,
      title: 'Player from the video package',
      runId: UI_PLAN.runId,
      status: 'parked',
      standing: 'waiting',
      park: AT_GATE,
      plan: UI_PLAN,
    },
  ],
} as GroupPlanView

const NAMES = {
  [NEW_PROJECT.id]: NEW_PROJECT.id,
  'thefactory-tools': 'thefactory-tools',
  'thefactory-ui': 'thefactory-ui',
}

const ROWS = groupPlanLegRows(VIDEO_GROUP, NAMES)
const WAVE: Record<string, number> = { 'leg-video': 0, 'leg-tools': 1, 'leg-ui': 2 }
const WAITS: Record<string, string> = {
  'leg-tools': 'Waits for thefactory-video',
  'leg-ui': 'Waits for thefactory-tools',
}
const waveLabel = (i: number) => (i === 0 ? 'Starts at once' : `Then — step ${i + 1}`)

const SETUP_LINES: { label: string; value: string; mono?: boolean }[] = [
  { label: 'Project', value: NEW_PROJECT.id, mono: true },
  { label: 'Folder', value: NEW_PROJECT.folder, mono: true },
  { label: 'Setup from', value: NEW_PROJECT.scaffoldFrom },
  { label: 'GitHub', value: NEW_PROJECT.github },
  { label: 'Group', value: NEW_PROJECT.group },
]

function GatePanel({
  rows,
  before,
  renderRow,
}: {
  rows: GroupPlanLegRow[]
  before?: ReactNode
  renderRow: (row: GroupPlanLegRow) => ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-semibold text-(--text-primary)">
          {GROUP_PLAN_COPY.title}
        </span>
      </div>
      <span className="text-[12.5px] text-(--text-primary)">{GROUP_PLAN_PHASE_LINES.ready}</span>
      {before}
      {rows.map(renderRow)}
      <PlanGateDecisions decisions={groupPlanDecisions('ready', undefined)} onDecide={noop} />
    </div>
  )
}

function RowFrame({
  row,
  chip,
  children,
}: {
  row: GroupPlanLegRow
  chip?: ReactNode
  children?: ReactNode
}) {
  return (
    <div
      className="flex min-w-0 flex-col gap-2 rounded-md p-2.5"
      style={{ border: '1px solid var(--border-subtle)' }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-(--surface-raised) px-2 py-px text-[11px] font-medium text-(--text-secondary)">
          {row.projectName}
        </span>
        {chip}
        <span className="text-[12.5px] font-medium text-(--text-primary)">{row.title}</span>
        <button type="button" className="ml-auto text-[11.5px] underline text-(--text-secondary)">
          {GROUP_PLAN_COPY.openRun}
        </button>
      </div>
      {children}
    </div>
  )
}

const plainRow = (row: GroupPlanLegRow, extra?: ReactNode) => (
  <RowFrame key={row.legId} row={row}>
    {extra}
    {row.view ? <PlanGatePanel view={row.view} onAnswer={noop} /> : null}
  </RowFrame>
)

/** A: the new project is its own row, first in the order, its setup as label/value lines. */
function NewLegOwnRow() {
  return (
    <GatePanel
      rows={ROWS}
      renderRow={(row) => {
        const order = (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
            {waveLabel(WAVE[row.legId] ?? 0)}
          </span>
        )
        if (row.legId !== 'leg-video') {
          return (
            <div key={row.legId} className="flex flex-col gap-1.5">
              {order}
              {plainRow(
                row,
                <span className="text-[11px] text-(--text-muted)">{WAITS[row.legId]}</span>,
              )}
            </div>
          )
        }
        return (
          <div key={row.legId} className="flex flex-col gap-1.5">
            {order}
            <RowFrame row={row} chip={<PlanGateMarkChip mark="new" />}>
              <div
                className="grid gap-x-3 gap-y-1 rounded-md p-2 text-[12px]"
                style={{
                  gridTemplateColumns: 'max-content 1fr',
                  background: 'var(--surface-raised)',
                }}
              >
                {SETUP_LINES.map((l) => (
                  <div key={l.label} className="contents">
                    <span className="text-(--text-muted)">{l.label}</span>
                    <span
                      className={`min-w-0 truncate text-(--text-primary) ${l.mono ? 'font-mono text-[11.5px]' : ''}`}
                    >
                      {l.value}
                    </span>
                  </div>
                ))}
              </div>
              <span className="text-[11px] text-(--text-muted)">
                Approve creates the folder, the first commit, the GitHub repo and the project.
              </span>
              {row.view ? <PlanGatePanel view={row.view} onAnswer={noop} /> : null}
            </RowFrame>
          </div>
        )
      }}
    />
  )
}

/** B: the order as a strip of chips on top; the new project folds to one line that opens. */
function NewLegOrderStrip({ open }: { open: boolean }) {
  const [shown, setShown] = useState(open)
  const strip = (
    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
      {ROWS.map((row, i) => (
        <span key={row.legId} className="inline-flex items-center gap-1.5">
          {i > 0 ? <span className="text-(--text-muted)">→</span> : null}
          <span className="chip chip--ok">{row.projectName}</span>
          {row.legId === 'leg-video' ? <PlanGateMarkChip mark="new" /> : null}
        </span>
      ))}
    </div>
  )
  return (
    <GatePanel
      rows={ROWS}
      before={strip}
      renderRow={(row) => {
        if (row.legId !== 'leg-video') return plainRow(row)
        return (
          <RowFrame key={row.legId} row={row} chip={<PlanGateMarkChip mark="new" />}>
            <button
              type="button"
              aria-expanded={shown}
              onClick={() => setShown(!shown)}
              className="flex min-w-0 items-center gap-2 text-left text-[12px]"
            >
              {shown ? (
                <IconChevronDown className="size-3 shrink-0 text-(--text-muted)" />
              ) : (
                <IconChevronRight className="size-3 shrink-0 text-(--text-muted)" />
              )}
              <span className="shrink-0 font-medium text-(--text-primary)">New project</span>
              <span className="min-w-0 flex-1 truncate text-(--text-secondary)">
                {NEW_PROJECT.folder} · from {NEW_PROJECT.scaffoldFrom} · GitHub
              </span>
            </button>
            {shown ? (
              <div className="ml-5 flex flex-col gap-1 text-[12px]">
                {SETUP_LINES.map((l) => (
                  <div key={l.label} className="flex min-w-0 gap-2">
                    <span className="w-20 shrink-0 text-(--text-muted)">{l.label}</span>
                    <span
                      className={`min-w-0 truncate text-(--text-primary) ${l.mono ? 'font-mono text-[11.5px]' : ''}`}
                    >
                      {l.value}
                    </span>
                  </div>
                ))}
                <div className="flex min-w-0 gap-2">
                  <span className="w-20 shrink-0 text-(--text-muted)">Order</span>
                  <span className="text-(--text-primary)">
                    First: thefactory-tools waits for it
                  </span>
                </div>
              </div>
            ) : null}
            {row.view ? <PlanGatePanel view={row.view} onAnswer={noop} /> : null}
          </RowFrame>
        )
      }}
    />
  )
}

const text = (
  field: string,
  label: string,
  after: string,
): PlanGateFeatureView['fields'][number] => ({
  kind: 'text',
  field: field as StoryPlanFeatureField,
  label,
  note: '',
  preview: after,
  after,
  long: false,
})

const NEW_PROJECT_CHANGE: PlanGateFeatureView = {
  featureId: 'new-project',
  title: `Creates ${NEW_PROJECT.id}`,
  mark: 'new',
  fields: [
    text('folder', 'Folder', NEW_PROJECT.folder),
    text(
      'scaffold',
      'Setup from',
      `${NEW_PROJECT.scaffoldFrom}: package.json, tsconfig, lint, test setup`,
    ),
    text('github', 'GitHub', NEW_PROJECT.github),
    text('group', 'Group', NEW_PROJECT.group),
    text('order', 'Order', 'First · thefactory-tools, then thefactory-ui wait for it'),
  ],
}

/** C: the new project as one more drafted item, read field by field like a feature the plan adds. */
function NewLegDrafted({ openField }: { openField?: string }) {
  return (
    <GatePanel
      rows={ROWS}
      renderRow={(row) => {
        if (row.legId !== 'leg-video') return plainRow(row)
        return (
          <RowFrame key={row.legId} row={row}>
            <PlanGateFeatureChanges
              feature={NEW_PROJECT_CHANGE}
              {...(openField ? { initialOpen: openField } : {})}
            />
            {row.view ? <PlanGatePanel view={row.view} onAnswer={noop} /> : null}
          </RowFrame>
        )
      }}
    />
  )
}

/* ───────────────────────── Board 2: a moved feature ───────────────────────── */

type Row = { id: string; title: string; description: string; status: string; moved?: boolean }

const FEATURES: Row[] = [
  {
    id: 'f1',
    title: 'Record a run’s screen',
    description: 'Recorder writes a webm per run.',
    status: 'done',
  },
  {
    id: 'f2',
    title: 'Trim and join clips',
    description: 'Cut the dead time between steps.',
    status: 'moved',
    moved: true,
  },
  {
    id: 'f3',
    title: 'Show the video on the sign-off',
    description: 'Player on the report.',
    status: 'in_progress',
  },
  {
    id: 'f4',
    title: 'Keep videos 30 days',
    description: 'Old videos are removed.',
    status: 'pending',
  },
]

const MOVED_TO = {
  kind: 'feature' as const,
  display: '4.2',
  storyId: 'story-video-package',
  featureId: 'f-trim',
  project: 'thefactory-video',
  projectId: 'thefactory-video',
  feature: { id: 'f-trim', title: 'Trim and join clips', status: 'pending' as const },
}

function MovedBadge({ tone }: { tone: 'empty' | 'accent' }) {
  return (
    <div className="status-inline max-w-[140px]">
      <span className={`badge badge--soft badge--${tone}`} title="Moved">
        Moved
      </span>
    </div>
  )
}

const movedLink = <DependencyBulletBase resolved={MOVED_TO} interactive disableHoverInfo />

type MovedLook = 'a' | 'b' | 'c'

function FeatureList({ look }: { look: MovedLook }) {
  return (
    <div
      className="story-details flex min-w-0 flex-col rounded-lg"
      style={{ background: 'var(--surface-base)' }}
    >
      <section className="panel flex flex-col">
        <div className="section-header flex items-center gap-2">
          <h2 className="section-title">Features</h2>
        </div>
        <ul className="features-list" aria-label="Features">
          {FEATURES.map((f, i) => (
            <li key={f.id} className="feature-item">
              <div className="feature-row">
                <div className="col col-id">
                  <span className="id-chip">{i + 1}</span>
                  {f.moved ? (
                    look === 'c' ? (
                      <MovedBadge tone="accent" />
                    ) : (
                      <MovedBadge tone="empty" />
                    )
                  ) : (
                    <StatusControl status={f.status} onChange={noop} />
                  )}
                </div>
                <div className="col col-title">
                  <span
                    className="title-text"
                    style={f.moved && look === 'b' ? { color: 'var(--text-muted)' } : undefined}
                  >
                    {f.title}
                  </span>
                  {f.moved && look === 'a' ? movedLink : null}
                </div>
                <div className="col col-description">
                  {f.moved && look === 'b' ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-(--text-muted)">Moved to</span>
                      {movedLink}
                      <span className="text-(--text-secondary)">Trim and join clips</span>
                    </span>
                  ) : f.moved && look === 'c' ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-(--text-muted)">Now</span>
                      {movedLink}
                    </span>
                  ) : (
                    f.description
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function PartCardMoved({ look }: { look: MovedLook }) {
  return (
    <div className="flex max-w-80 flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3">
      <div className="flex items-center gap-2">
        <span className="min-w-0 truncate text-[12.5px] font-semibold text-(--text-primary)">
          TheFactory Tools
        </span>
        <span className="shrink-0 text-[11px] text-(--text-muted)">Step 2</span>
        <span className="grow" />
        <StatusControl status="in_progress" />
      </div>
      <div className="flex min-w-0">
        <GroupStoryStoryChip title="Run recordings" onOpen={noop} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {look === 'a' ? (
          <span className="chips-sub__label">1/3 done · 1 moved</span>
        ) : look === 'b' ? (
          <>
            <span className="chips-sub__label">1/3 done</span>
            <span className="text-[11px] text-(--text-muted)">Moved</span>
            {movedLink}
          </>
        ) : (
          <span className="chips-sub__label">1/4 done</span>
        )}
      </div>
      {look === 'c' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <MovedBadge tone="accent" />
          <span className="min-w-0 truncate text-[11.5px] text-(--text-secondary)">
            Trim and join clips
          </span>
          {movedLink}
        </div>
      ) : null}
    </div>
  )
}

/* ───────────────────────── Board 3: npm publishing ───────────────────────── */

const step = (
  number: number,
  title: string,
  state: DeploymentStepRowView['state'],
  over: Partial<DeploymentStepRowView> = {},
): DeploymentStepRowView => ({
  id: `s${number}`,
  number,
  title,
  tags: [],
  state,
  stateLabel: state === 'queued' ? 'Queued' : state === 'needs' ? 'Needs you' : '',
  optional: false,
  current: state === 'needs',
  hasOutput: false,
  attempt: state === 'queued' ? 0 : 1,
  lines: [],
  outputs: [],
  ...over,
})

const RECIPE_ROWS = (
  states: DeploymentStepRowView['state'][],
  over: Record<number, Partial<DeploymentStepRowView>> = {},
) =>
  [
    ['Check out main', {}],
    ['Build', { detail: 'npm run build' }],
    ['Test', { detail: 'npm test' }],
    ['Publish to npm', { tags: ['You confirm'] }],
    ['Bump dependents', { tags: ['You confirm'] }],
  ].map(([title, base], i) =>
    step(i + 1, title as string, states[i] ?? 'queued', {
      ...(base as Partial<DeploymentStepRowView>),
      ...(states[i] === 'done' ? { duration: ['4s', '38s', '1m 12s', '9s', '21s'][i] } : {}),
      ...over[i + 1],
    }),
  )

const PACK_FILES = [
  ['dist/index.js', '48.2 kB'],
  ['dist/index.d.ts', '6.1 kB'],
  ['dist/recorder.js', '22.7 kB'],
  ['dist/player.js', '31.4 kB'],
  ['package.json', '1.3 kB'],
  ['README.md', '2.0 kB'],
] as const

const NEEDS =
  'flex flex-col gap-1.5 rounded-[10px] border p-3 border-(--status-on_hold-soft-border) bg-(--status-on_hold-soft-bg)'
const QUIET =
  'flex flex-col gap-1.5 rounded-[10px] border p-3 border-(--border-default) bg-(--surface-base)'

function Chip() {
  return (
    <ModelChip
      editable
      model="claude-opus-5-5"
      activeConfig={{
        id: 'cfg-1',
        name: 'Claude Opus',
        provider: 'anthropic',
        model: 'claude-opus-5-5',
      }}
      recents={[]}
      configs={[]}
      onPick={noop}
      onOpenSettings={noop}
      getPrice={async () => undefined}
      useCli
      onToggleUseCli={noop}
      enabledClis={['claude-code']}
      activeCli="claude-code"
      onPickCli={noop}
      cliModels={[{ id: 'claude-opus-5-5', label: 'Opus 5.5', cli: 'claude-code' }]}
      onPickCliModel={noop}
    />
  )
}

function RunHead({
  status,
  tone,
  started,
  duration,
}: {
  status: string
  tone: 'on_hold' | 'done' | 'running'
  started: string
  duration: string
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <ToneBadge tone={tone}>{status}</ToneBadge>
        <span className="text-xs text-(--text-muted)">Started {started}</span>
        <DurationChip label={duration} />
      </div>
      {tone === 'done' ? null : (
        <Button variant="ghost" size="sm">
          Stop
        </Button>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[15px] font-semibold text-(--text-primary)">{title}</h2>
      {children}
    </section>
  )
}

type Bump = 'patch' | 'minor' | 'major' | 'exact'
const BUMPS: { value: Bump; label: string }[] = [
  { value: 'patch', label: 'Patch' },
  { value: 'minor', label: 'Minor' },
  { value: 'major', label: 'Major' },
  { value: 'exact', label: 'Exact' },
]
const NEXT: Record<Bump, string> = { patch: '0.1.1', minor: '0.2.0', major: '1.0.0', exact: '' }

function VersionPick({ compact = false }: { compact?: boolean }) {
  const [bump, setBump] = useState<Bump>('minor')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedControl
        size="sm"
        ariaLabel="Version"
        value={bump}
        onChange={(v) => setBump(v as Bump)}
        options={BUMPS}
      />
      {bump === 'exact' ? (
        <div className="w-28">
          <Input size="sm" defaultValue="0.2.0-rc.1" aria-label="Exact version" />
        </div>
      ) : (
        <span className="text-xs text-(--text-secondary)">
          0.1.0 →{' '}
          <code className="font-mono text-[11.5px] text-(--text-primary)">{NEXT[bump]}</code>
        </span>
      )}
      {compact ? null : <span className="grow" />}
    </div>
  )
}

function DryRun({ checked = false }: { checked?: boolean }) {
  const [on, setOn] = useState(checked)
  return <Switch checked={on} onCheckedChange={setOn} label="Dry run" />
}

function FileList({ open = true }: { open?: boolean }) {
  return (
    <details open={open}>
      <summary className="cursor-pointer text-xs text-(--text-secondary)">
        {PACK_FILES.length} files · 111.7 kB
      </summary>
      <ul className="mt-1.5 flex flex-col gap-1 text-xs">
        {PACK_FILES.map(([path, size]) => (
          <li key={path} className="flex items-baseline gap-2">
            <code className="font-mono text-[11px] text-(--text-primary)">{path}</code>
            <span className="text-(--text-muted)">{size}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

function PublishConfirm({ filesOpen = true }: { filesOpen?: boolean }) {
  return (
    <div className={NEEDS}>
      <div className="text-[13px] font-semibold text-(--text-primary)">
        Publish thefactory-video@0.2.0 to npm?
      </div>
      <div className="text-xs text-(--text-secondary)">
        Anyone can install it once it is published. A version can never be published twice.
      </div>
      <div className="flex items-center gap-1.5 text-xs text-(--text-secondary)">
        <span>Tag</span>
        <code className="font-mono text-[11.5px] text-(--text-primary)">latest</code>
        <span>· At commit</span>
        <code className="font-mono text-[11.5px] text-(--text-primary)">a41c9e2</code>
      </div>
      <FileList open={filesOpen} />
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm">
          Publish 0.2.0
        </Button>
        <Button variant="ghost" size="sm">
          Stop deployment
        </Button>
      </div>
    </div>
  )
}

const DEPENDENTS = [
  { project: 'thefactory-tools', from: '^0.1.0', to: '^0.2.0' },
  { project: 'thefactory-ui', from: '^0.1.0', to: '^0.2.0' },
  { project: 'thefactory-backend', from: '^0.1.0', to: '^0.2.0' },
]

function BumpConfirm() {
  return (
    <div className={NEEDS}>
      <div className="text-[13px] font-semibold text-(--text-primary)">
        Move 3 projects to 0.2.0?
      </div>
      <div className="text-xs text-(--text-secondary)">
        Each gets a commit on dev that changes package.json and package-lock.json.
      </div>
      <ul className="mt-0.5 flex flex-col gap-1 text-xs">
        {DEPENDENTS.map((d) => (
          <li key={d.project} className="flex items-baseline gap-2">
            <span className="w-36 shrink-0 font-medium text-(--text-primary)">{d.project}</span>
            <code className="font-mono text-[11px] text-(--text-muted)">{d.from}</code>
            <span className="text-(--text-muted)">→</span>
            <code className="font-mono text-[11px] text-(--text-primary)">{d.to}</code>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm">
          Bump 3 projects
        </Button>
        <Button variant="ghost" size="sm">
          Skip
        </Button>
      </div>
    </div>
  )
}

function Published({ look }: { look: 'card' | 'line' }) {
  if (look === 'line') return null
  return (
    <div className={QUIET}>
      <div className="flex flex-wrap items-center gap-2">
        <code className="font-mono text-[12.5px] font-semibold text-(--text-primary)">
          thefactory-video@0.2.0
        </code>
        <span className="inline-flex h-5 items-center rounded-full border border-(--border-default) bg-(--surface-base) px-1.5 text-[10.5px] text-(--text-secondary)">
          latest
        </span>
        <a
          href="#npm"
          className="text-[11.5px] text-(--text-secondary) hover:text-(--accent-primary) hover:underline"
        >
          npmjs.com ↗
        </a>
      </div>
      <div className="text-xs text-(--text-muted)">6 files · 111.7 kB · commit a41c9e2</div>
    </div>
  )
}

const PUBLISH_LINE = {
  kind: 'deploy' as const,
  text: 'thefactory-video@0.2.0 · latest · npmjs.com',
  url: '#npm',
  quiet: false,
}

type PublishLook = 'a' | 'b' | 'c'
type PublishStage = 'start' | 'confirm' | 'published' | 'bump'

function PublishPage({ look, stage }: { look: PublishLook; stage: PublishStage }) {
  const states: Record<PublishStage, DeploymentStepRowView['state'][]> = {
    start: [],
    confirm: ['done', 'done', 'done', 'needs'],
    published: ['done', 'done', 'done', 'done', 'queued'],
    bump: ['done', 'done', 'done', 'done', 'needs'],
  }
  const published = stage === 'published' || stage === 'bump'
  const lineOver: Record<number, Partial<DeploymentStepRowView>> = look === 'c' && published
    ? { 4: { lines: [PUBLISH_LINE] } }
    : {}
  const rows = RECIPE_ROWS(states[stage], lineOver)
  const body = (row: DeploymentStepRowView) => {
    if (row.number === 4 && stage === 'confirm') return <PublishConfirm filesOpen={look !== 'c'} />
    if (row.number === 4 && published && look === 'a') return <Published look="card" />
    if (row.number === 5 && stage === 'bump') return <BumpConfirm />
    return null
  }
  if (stage === 'start') return <StartForm look={look} />
  return (
    <div className="flex flex-col gap-6">
      <Section title="Current deployment">
        <div className="flex flex-col gap-2.5">
          <RunHead
            status={stage === 'published' ? 'Running' : 'Needs you'}
            tone={stage === 'published' ? 'running' : 'on_hold'}
            started="2 minutes ago"
            duration="2m"
          />
          {look === 'b' && published ? <Published look="card" /> : null}
          <DeploymentStepList rows={rows} renderBody={body} />
        </div>
      </Section>
    </div>
  )
}

function StartForm({ look }: { look: PublishLook }) {
  const rows = RECIPE_ROWS([])
  if (look === 'a') {
    return (
      <Section title="Recipe">
        <DeploymentStepList
          rows={rows}
          renderControl={() => <span />}
          renderBody={(row) =>
            row.number === 4 ? (
              <div className={QUIET}>
                <VersionPick />
                <DryRun />
              </div>
            ) : null
          }
        />
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Chip />
          <Button variant="run">Start · 5 steps</Button>
        </div>
      </Section>
    )
  }
  if (look === 'b') {
    return (
      <Section title="Recipe">
        <DeploymentStepList rows={rows} renderControl={() => <span />} />
        <div className={QUIET}>
          <div className="text-[13px] font-semibold text-(--text-primary)">Release</div>
          <Field label="Version">
            <VersionPick />
          </Field>
          <DryRun />
          <span className="text-xs text-(--text-muted)">
            A dry run packs and checks everything, publishes nothing.
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Chip />
          <Button variant="run">Publish 0.2.0 · 5 steps</Button>
        </div>
      </Section>
    )
  }
  return (
    <Section title="Recipe">
      <DeploymentStepList rows={rows} renderControl={() => <span />} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <VersionPick compact />
        <DryRun />
        <Chip />
        <Button variant="run">Start · 5 steps</Button>
      </div>
    </Section>
  )
}

/* ───────────────────────── Board 4: npm in Settings → Connections ───────────────────────── */

function ConnectionsHead() {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-xl font-semibold">Connections</h2>
      <Button title="Add connection" aria-label="Add connection">
        <IconPlus className="h-5 w-5" />
      </Button>
    </div>
  )
}

function ExistingRows() {
  return (
    <div className="p-3 flex flex-row items-center gap-2 justify-between">
      <div className="min-w-0 flex-1">
        <div className="font-medium truncate">TheFactory Jira</div>
        <div className="text-sm text-(--text-secondary) truncate">
          Jira · https://thefactory.atlassian.net
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="icon" title="Edit" aria-label="Edit">
          <IconEdit className="w-4 h-4" />
        </Button>
        <Button variant="danger" size="icon" title="Delete" aria-label="Delete">
          <IconDelete className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

const LIST = 'border rounded-md divide-y border-(--border-subtle) divide-(--border-subtle)'

function NpmRow({ state }: { state: 'checked' | 'refused' }) {
  return (
    <div className="p-3 flex flex-row flex-wrap items-center gap-2 justify-between">
      <div className="min-w-[14rem] flex-1">
        <div className="font-medium truncate">npm</div>
        <div className="text-sm text-(--text-secondary) truncate">
          {state === 'checked'
            ? 'Signed in as kchmurzynski · registry.npmjs.org · checked 2 minutes ago'
            : 'registry.npmjs.org'}
        </div>
        {state === 'refused' ? (
          <div className="text-sm text-(--status-stuck-soft-fg)">
            npm refused the token: 401 Unauthorized.
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Button size="sm" variant="secondary">
          Check
        </Button>
        <Button variant="outline" size="icon" title="Edit" aria-label="Edit">
          <IconEdit className="w-4 h-4" />
        </Button>
        <Button variant="danger" size="icon" title="Delete" aria-label="Delete">
          <IconDelete className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

function NpmForm({ withKinds }: { withKinds: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {withKinds ? (
        <SegmentedControl
          ariaLabel="Kind"
          value="npm"
          onChange={noop}
          options={[
            { value: 'tickets', label: 'Tickets' },
            { value: 'slack', label: 'Slack' },
            { value: 'mcp-server', label: 'MCP server' },
            { value: 'recording-site', label: 'Recording site' },
            { value: 'npm', label: 'npm' },
          ]}
        />
      ) : null}
      <Field label="Access token" hint="An npm automation or granular token that can publish.">
        <SecretInput
          value=""
          onChange={noop}
          placeholder="npm_…"
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <Field label="Registry (optional)" hint="Empty uses registry.npmjs.org.">
        <Input placeholder="https://registry.npmjs.org" />
      </Field>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary">Add</Button>
      </div>
    </div>
  )
}

function ModalLook({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      className="rounded-xl border border-(--border-subtle) bg-(--surface-overlay,var(--surface-base)) p-5 shadow-lg"
      style={{ maxWidth: 520 }}
    >
      <div className="mb-4 text-[15px] font-semibold text-(--text-primary)">{title}</div>
      {children}
    </div>
  )
}

type NpmLook = 'a' | 'b' | 'c'

function NpmSettings({ look, stage }: { look: NpmLook; stage: 'add' | 'checked' }) {
  if (look === 'a') {
    return (
      <div className="flex flex-col gap-4">
        <div className="max-w-4xl">
          <ConnectionsHead />
          <section className="flex flex-col gap-1.5">
            <div className="flex items-baseline gap-2">
              <h3 className="text-sm font-semibold">TheFactory</h3>
              <span className="text-[11px] text-(--text-muted)">Group</span>
            </div>
            <div className={LIST}>
              <ExistingRows />
              {stage === 'checked' ? <NpmRow state="checked" /> : null}
            </div>
          </section>
        </div>
        {stage === 'add' ? (
          <ModalLook title="New connection">
            <NpmForm withKinds />
          </ModalLook>
        ) : null}
      </div>
    )
  }
  if (look === 'b') {
    return (
      <div className="max-w-4xl flex flex-col gap-6">
        <div>
          <ConnectionsHead />
          <div className={LIST}>
            <ExistingRows />
          </div>
        </div>
        <section className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-2">
            <h3 className="text-sm font-semibold">npm</h3>
            <span className="text-[11px] text-(--text-muted)">For publishing packages</span>
          </div>
          <div className={LIST}>
            {stage === 'checked' ? (
              <NpmRow state="checked" />
            ) : (
              <div className="p-3">
                <NpmForm withKinds={false} />
              </div>
            )}
          </div>
        </section>
      </div>
    )
  }
  return (
    <div className="max-w-4xl">
      <ConnectionsHead />
      <div className="flex flex-col gap-4">
        <div className={LIST}>
          <ExistingRows />
        </div>
        <div className={LIST}>
          <div className="p-3 flex flex-row flex-wrap items-center gap-2 justify-between">
            <div className="min-w-[14rem] flex-1">
              <div className="font-medium truncate">AWS</div>
              <div className="text-sm text-(--text-secondary) truncate">
                Signed in as kamil · ends in 7 hours
              </div>
            </div>
            <Button size="sm" variant="secondary">
              Sign out
            </Button>
          </div>
          {stage === 'checked' ? (
            <NpmRow state="checked" />
          ) : (
            <div className="p-3 flex flex-col gap-2">
              <div className="flex flex-row flex-wrap items-center gap-2 justify-between">
                <div className="min-w-[14rem] flex-1">
                  <div className="font-medium truncate">npm</div>
                  <div className="text-sm text-(--text-secondary) truncate">
                    Not connected: publishing uses this machine’s ~/.npmrc
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[16rem] flex-1">
                  <SecretInput
                    value=""
                    onChange={noop}
                    placeholder="Paste an npm token"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <Button size="sm">Save</Button>
              </div>
              <button
                type="button"
                className="self-start text-[11px] text-(--text-secondary) underline hover:text-(--text-primary)"
              >
                Another registry
              </button>
            </div>
          )}
        </div>
        <Alert variant="info">Sign-ins such as AWS and npm are used by deployments.</Alert>
      </div>
    </div>
  )
}

/* ───────────────────────── Scenes ───────────────────────── */

const s = (
  id: string,
  title: string,
  description: string,
  node: () => ReactNode,
  width?: number,
): SceneState => ({
  id,
  title,
  description,
  render: () => <Board {...(width ? { width } : {})}>{node()}</Board>,
})

export const NEW_PACKAGE_DESIGN_SCENES: Scene[] = [
  {
    id: 'design-new-project-leg',
    title: 'Design: a new-project leg at the group plan gate',
    component: 'GroupPlanGatePanel (proposal)',
    group: 'Design',
    description:
      'The group planner adds a leg that creates a project: its id, folder, the project its setup is copied from, GitHub, the group and its place in the leg order.',
    states: [
      s(
        'a-own-row',
        'A · Own row',
        'The new project is its own row, first in the order; its setup as label and value lines above its story’s plan.',
        () => <NewLegOwnRow />,
      ),
      s(
        'b-order-strip',
        'B · Order strip',
        'The leg order as a strip on top; the new project folds to one line that opens.',
        () => <NewLegOrderStrip open={false} />,
      ),
      s('b-order-strip-open', 'B · Order strip, opened', 'The new-project line opened.', () => (
        <NewLegOrderStrip open />
      )),
      s(
        'c-drafted',
        'C · Drafted fields',
        'The new project read like a feature the plan adds: one line per field, each opens in place.',
        () => <NewLegDrafted />,
      ),
      s('c-drafted-open', 'C · Drafted fields, opened', 'Setup from opened.', () => (
        <NewLegDrafted openField="scaffold" />
      )),
    ],
  },
  {
    id: 'design-moved-feature',
    title: 'Design: a moved feature',
    component: 'Story feature list · group story part (proposal)',
    group: 'Design',
    description:
      'A feature moved to another story, maybe in another project: status Moved and the link to where it went.',
    states: [
      s(
        'a-list',
        'A · Grey Moved, link by the title',
        'Moved in the Cancelled grey; the new feature’s chip beside the title.',
        () => <FeatureList look="a" />,
        980,
      ),
      s(
        'a-part',
        'A · Group story part',
        'The part counts it: 1/3 done · 1 moved.',
        () => <PartCardMoved look="a" />,
        420,
      ),
      s(
        'b-list',
        'B · Quiet row, Moved to line',
        'Title muted; the description gives way to Moved to and the new feature.',
        () => <FeatureList look="b" />,
        980,
      ),
      s(
        'b-part',
        'B · Group story part',
        'Left out of the count; Moved and the chip beside it.',
        () => <PartCardMoved look="b" />,
        420,
      ),
      s(
        'c-list',
        'C · Accent Moved, Now chip',
        'Moved in the accent tone; Now and the new feature’s chip in the description.',
        () => <FeatureList look="c" />,
        980,
      ),
      s(
        'c-part',
        'C · Group story part',
        'Counted in the total; a line per moved feature under the count.',
        () => <PartCardMoved look="c" />,
        420,
      ),
    ],
  },
  {
    id: 'design-npm-publish',
    title: 'Design: npm publishing on the deployment page',
    component: 'DeploymentProjectPage (proposal)',
    group: 'Design',
    kind: 'screen',
    wide: true,
    description:
      'Publishing a package from its Deployment page: the version and dry run at the start, the confirm with the exact version and files, the published output, and bumping the projects that use it.',
    states: (['a', 'b', 'c'] as const).flatMap((look) => {
      const name = { a: 'On the step', b: 'Release card', c: 'In the start bar' }[look]
      return [
        s(
          `${look}-start`,
          `${look.toUpperCase()} · ${name}: start`,
          '',
          () => <PublishPage look={look} stage="start" />,
          900,
        ),
        s(
          `${look}-confirm`,
          `${look.toUpperCase()} · ${name}: confirm`,
          '',
          () => <PublishPage look={look} stage="confirm" />,
          900,
        ),
        s(
          `${look}-published`,
          `${look.toUpperCase()} · ${name}: published`,
          '',
          () => <PublishPage look={look} stage="published" />,
          900,
        ),
        s(
          `${look}-bump`,
          `${look.toUpperCase()} · ${name}: bump dependents`,
          '',
          () => <PublishPage look={look} stage="bump" />,
          900,
        ),
      ]
    }),
  },
  {
    id: 'design-npm-connection',
    title: 'Design: npm in Settings → Connections',
    component: 'ProviderConnectionsSettings (proposal)',
    group: 'Design',
    description: 'The person’s npm token, an optional registry, and whether npm took it.',
    states: (['a', 'b', 'c'] as const).flatMap((look) => {
      const name = { a: 'A kind of connection', b: 'Own section', c: 'A sign-in row' }[look]
      return [
        s(
          `${look}-add`,
          `${look.toUpperCase()} · ${name}: add`,
          '',
          () => <NpmSettings look={look} stage="add" />,
          860,
        ),
        s(
          `${look}-checked`,
          `${look.toUpperCase()} · ${name}: checked`,
          '',
          () => <NpmSettings look={look} stage="checked" />,
          860,
        ),
      ]
    }),
  },
]
