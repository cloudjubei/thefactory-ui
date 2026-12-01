import { useState, type ReactNode } from 'react'
import {
  BACKGROUND_JOB_LINE_LAYOUT_LABELS,
  BACKGROUND_JOB_LINE_LAYOUTS,
  BACKGROUND_JOB_TEXT,
  type BackgroundJobLineLayout,
  type BackgroundJobRowView,
} from 'thefactory-ui/headless'
import { BackgroundJobLine, SegmentedControl, ToolCallCard } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import { Acted, OnFixtures } from './onFixtures'
import { CancelledOnce } from './backgroundJobCancelledOnce'
import {
  BG_JOB_IDS,
  BG_JOB_ROUTES,
  bgCall,
  bgLineView,
  bgResult,
  bgWaitCall,
  bgWaitGuardResult,
  bgWaitRunningResult,
} from './backgroundJobFixtures'

const noop = () => {}

const page = (node: ReactNode) => <div className="w-[640px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

/** The row of the call that carries on as a job, on the fake backend's jobs. */
function BackgroundRow({ jobId, cancelled = false }: { jobId: string; cancelled?: boolean }) {
  return (
    <OnFixtures routes={BG_JOB_ROUTES}>
      {cancelled ? <CancelledOnce jobId={jobId} /> : null}
      <ToolCallCard
        toolCall={bgCall(jobId)}
        result={bgResult(jobId)}
        resultType="background"
        durationMs={120}
      />
    </OnFixtures>
  )
}

/** A `jobWait` row on the job, as the agent's call came back. */
function WaitRow({ jobId, result }: { jobId: string; result: string }) {
  return (
    <OnFixtures routes={BG_JOB_ROUTES}>
      <ToolCallCard
        toolCall={bgWaitCall(jobId)}
        result={result}
        resultType="success"
        durationMs={30_000}
      />
    </OnFixtures>
  )
}

/** The row's Cancel pressed: the reason, prefilled, and the confirm, in place. */
function Confirming() {
  return (
    <Acted steps={[{ press: BACKGROUND_JOB_TEXT.cancelLabel }]}>
      <BackgroundRow jobId={BG_JOB_IDS.running} />
    </Acted>
  )
}

const framed = (view: BackgroundJobRowView, layout: BackgroundJobLineLayout) => (
  <div className="rounded-md border border-(--border-subtle) bg-(--surface-overlay) pt-3 text-sm">
    <BackgroundJobLine view={view} onCancel={noop} layout={layout} />
  </div>
)

/** The two ways to draw a running job's line on one board, with the switch above them. */
function ChooseLayout() {
  const [layout, setLayout] = useState<BackgroundJobLineLayout>('chips')
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        ariaLabel="Layout"
        value={layout}
        onChange={(next) => setLayout(next as BackgroundJobLineLayout)}
        options={BACKGROUND_JOB_LINE_LAYOUTS.map((value) => ({
          value,
          label: BACKGROUND_JOB_LINE_LAYOUT_LABELS[value],
        }))}
      />
      {framed(bgLineView('running'), layout)}
      {framed(bgLineView('no-total'), layout)}
    </div>
  )
}

const LAYOUT_DESCRIPTIONS: Record<BackgroundJobLineLayout, string> = {
  chips:
    'The default that ships. Try, progress and the guard’s countdown as small chips beside one another, Cancel at the end of the line: the quietest, and reads the same with or without a total.',
  bar: 'A thin progress bar first, with Cancel beside it, and the facts as one line of text under it. Shows how far at a glance, but only when the job reports a total; without one it falls back to the line.',
}

const layoutStates: SceneState[] = BACKGROUND_JOB_LINE_LAYOUTS.map((layout) => ({
  id: `layout-${layout}`,
  title: BACKGROUND_JOB_LINE_LAYOUT_LABELS[layout],
  description: LAYOUT_DESCRIPTIONS[layout],
  render: () =>
    page(
      <div className="flex flex-col gap-3">
        {framed(bgLineView('running'), layout)}
        {framed(bgLineView('no-total'), layout)}
      </div>,
    ),
}))

export const BACKGROUND_JOB_SCENES: Scene[] = [
  {
    id: 'background-job-row',
    title: 'A background job on its tool row',
    component: 'ToolCallCard, BackgroundJobLine',
    group: 'Chat',
    description:
      'A call that carries on as a background job, and the agent’s jobWait / jobStatus rows on it, show the job live on the row: its try, its progress and when the host’s guard ends it, with Cancel on the row. Cancel asks in place for a short reason (prefilled, the agent is told it) and the row reads “Cancelling…” at once; refused, it runs on with why. An ended job says who ended it and why: “Cancelled by you: …” or the guard’s “Ended: …”. Fixed sample data: the jobs come from the fake backend.',
    states: [
      {
        id: 'running',
        title: 'Running, with progress',
        description:
          'The call’s row: In background, then Try 2, 3 of 12 and when the guard ends it as chips, and Cancel.',
        render: () => page(<BackgroundRow jobId={BG_JOB_IDS.running} />),
      },
      {
        id: 'confirm',
        title: 'Cancel pressed',
        description:
          'The row asks in place: the reason, prefilled “Not needed any more” and editable, then Cancel job or Keep running.',
        render: () => page(<Confirming />),
      },
      {
        id: 'cancelling',
        title: 'Cancelling',
        description:
          'Right after Cancel job: the row’s chip reads Cancelling… and the reason shows at once, before the backend answers. Pressing again sends nothing more.',
        render: () => page(<BackgroundRow jobId={BG_JOB_IDS.cancelling} cancelled />),
      },
      {
        id: 'cancelled-by-you',
        title: 'Cancelled by you',
        description: 'The chip reads Cancelled, the icon a stop, and the line the person’s reason.',
        render: () => page(<BackgroundRow jobId={BG_JOB_IDS.cancelledByYou} />),
      },
      {
        id: 'ended-by-guard',
        title: 'Ended by the guard',
        description:
          'The guard ended the job: the chip reads Ended, the icon warns, and the line says why in the guard’s words.',
        render: () => page(<BackgroundRow jobId={BG_JOB_IDS.endedByGuard} />),
      },
      {
        id: 'already-ended',
        title: 'Already ended',
        description:
          'The cancel found the job had already finished: the row shows how it ended, and says so.',
        render: () => page(<BackgroundRow jobId={BG_JOB_IDS.alreadyEnded} cancelled />),
      },
      {
        id: 'cancel-failed',
        title: 'Cancel refused',
        description:
          'The backend refused the cancel: the job runs on, the line says why, and Cancel is offered again.',
        render: () =>
          page(
            <div className="flex flex-col gap-3">
              {framed(bgLineView('cancel-failed'), 'chips')}
            </div>,
          ),
      },
      {
        id: 'wait-running',
        title: 'jobWait row, still running',
        description:
          'The agent’s jobWait came back with the job running: its row carries the same live line, with its own chip and Cancel.',
        render: () =>
          page(
            <WaitRow jobId={BG_JOB_IDS.running} result={bgWaitRunningResult(BG_JOB_IDS.running)} />,
          ),
      },
      {
        id: 'wait-ended-by-guard',
        title: 'jobWait row, after the run let go',
        description:
          'The job is no longer listed: the row reads how it ended off what jobWait answered — the guard’s reason.',
        render: () =>
          page(<WaitRow jobId={BG_JOB_IDS.gone} result={bgWaitGuardResult(BG_JOB_IDS.gone)} />),
      },
      {
        id: 'phone',
        title: 'Phone: running',
        description: 'At phone width the chips wrap under the name. Open with theme=dark for dark.',
        render: () => phone(<BackgroundRow jobId={BG_JOB_IDS.running} />),
      },
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'Chips or a progress bar, switched on the board.',
        render: () => page(<ChooseLayout />),
      },
      ...layoutStates,
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: BACKGROUND_JOB_LINE_LAYOUTS.map((id) => ({
          id,
          label: BACKGROUND_JOB_LINE_LAYOUT_LABELS[id],
        })),
        default: 'chips',
      },
    ],
    play: (values) =>
      page(
        <div className="flex flex-col gap-3">
          {framed(bgLineView('running'), values.layout === 'bar' ? 'bar' : 'chips')}
          {framed(bgLineView('no-total'), values.layout === 'bar' ? 'bar' : 'chips')}
        </div>,
      ),
  },
]
