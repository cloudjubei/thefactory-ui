import { PROCESS_TURN_LIMIT_RAISE_LABEL } from 'thefactory-tools/constants'
import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessResumeChoice } from 'thefactory-tools/types'
import {
  FilesProvider,
  PARK_ANSWERS_COPY,
  PROCESS_HAND_FINISH_COPY,
  processHandFinishView,
  type ProcessManagerEscalationView,
  type ProcessRetryPick,
  type ProcessRunWithPause,
} from 'thefactory-ui/headless'
// Not on the package's public surface: the pipeline draws its stop itself. The showcase reaches
// into the source for it, as the playground renders the library from source.
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import { HandFinishOffer } from '../../src/web/compound/process/HandFinishOffer'
import ProcessPipeline, { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import type { Scene } from '../showcase/types'
import { ClickEach } from './clickOnce'
import {
  HAND_FINISH_LATE_RUN,
  HAND_FINISH_RUN,
  HAND_FINISH_RUN_ID,
  RAISE_MANAGER,
  RAISE_RUN,
  handFinishRoutes,
  handFinishSent,
  type HandFinishCase,
} from './handFinishFixtures'
import { OnFixtures } from './onFixtures'
import { busyInterval } from './pageBusy'

const noop = () => {}
const handedOn = async () => true
const sent = async () => true

const frame = (node: ReactNode) => (
  <MemoryRouter>
    <div className="flex max-w-[860px] flex-col gap-3 pb-4">{node}</div>
  </MemoryRouter>
)

/** What a state's host was sent, shown under the page: fixture proof only, never product UI. */
function SentReadout({ body }: { body: unknown }) {
  return (
    <pre
      data-testid="sent-readout"
      className="m-0 rounded-md border border-dashed border-(--border-subtle) bg-(--surface-raised) p-2 text-[11px] text-(--text-secondary)"
    >
      {body === undefined ? 'Sent: nothing yet' : `Sent: ${JSON.stringify(body, null, 2)}`}
    </pre>
  )
}

/** A stop's card as the run page draws it, with "Finished it myself" under its answers. */
function Stop({
  run,
  manager,
  start,
  onChoose = noop,
}: {
  run: ProcessRunWithPause
  manager?: ProcessManagerEscalationView
  start?: 'form' | 'confirm'
  onChoose?: (
    choice: ProcessResumeChoice,
    note?: string,
    integration?: unknown,
    proof?: unknown,
    retry?: ProcessRetryPick,
  ) => void
}) {
  const handFinish = processHandFinishView(run)
  const step = run.plan.steps.find((s) => s.id === run.park?.stepId)?.name ?? ''
  return (
    <RunNeedsYouCard
      tone="on_hold"
      where={<ToneBadge tone="on_hold">{step}</ToneBadge>}
      onAskManager={noop}
    >
      <ParkBlock
        run={run}
        managerLine={undefined}
        {...(manager ? { manager } : {})}
        embedded
        onChoose={onChoose}
        onChangeProof={noop}
        onAnswerRequest={noop}
        onDelegate={handedOn}
        onDrill={noop}
      />
      {handFinish ? (
        <HandFinishOffer view={handFinish} onSend={sent} {...(start ? { start } : {})} />
      ) : null}
    </RunNeedsYouCard>
  )
}

/** The manager's raise pressed: what the card hands on, the turn limit with it. */
function RaiseSent({ press }: { press: boolean }) {
  const [answer, setAnswer] = useState<unknown>(undefined)
  return frame(
    <>
      <ClickEach
        labels={press ? [PROCESS_TURN_LIMIT_RAISE_LABEL, PARK_ANSWERS_COPY.send] : undefined}
      >
        <Stop
          run={RAISE_RUN}
          manager={RAISE_MANAGER}
          onChoose={(choice, note, _integration, _proof, retry) =>
            setAnswer({ choice, note, turnLimit: retry?.turnLimit, retryMode: retry?.retryMode })
          }
        />
      </ClickEach>
      <SentReadout body={answer} />
    </>,
  )
}

/** Presses a button the page opened in a dialog, outside the page's own tree, once it is offered. */
function PressInDialog({ label }: { label: string }) {
  useEffect(() => {
    return busyInterval(() => {
      const found = [...document.querySelectorAll('[role="dialog"] button')].find(
        (el) => el.textContent === label,
      )
      if (!found) return false
      ;(found as HTMLElement).click()
      return true
    }, 150)
  }, [label])
  return null
}

/** The run's whole page on fixtures, with "Finished it myself" taken through to its confirm. */
function HandFinishFlow({ which }: { which: HandFinishCase }) {
  const [body, setBody] = useState<unknown>(undefined)
  useEffect(() => {
    handFinishSent.body = undefined
    const timer = setInterval(() => setBody(handFinishSent.body), 100)
    return () => clearInterval(timer)
  }, [])
  return (
    <OnFixtures routes={handFinishRoutes(which)}>
      <FilesProvider>
        <MemoryRouter>
          <div className="flex w-full max-w-[1180px] flex-col gap-3">
            <div className="h-[760px] overflow-auto">
              <ClickEach labels={[PROCESS_HAND_FINISH_COPY.label, PROCESS_HAND_FINISH_COPY.send]}>
                <ProcessPipeline runId={HAND_FINISH_RUN_ID} />
              </ClickEach>
            </div>
            <SentReadout body={body} />
            <PressInDialog label={PROCESS_HAND_FINISH_COPY.confirmLabel} />
          </div>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

export const HAND_FINISH_SCENES: Scene[] = [
  {
    id: 'stop-hand-finish',
    title: 'Finished it myself',
    component: 'HandFinishOffer · RunNeedsYouCard · ParkBlock',
    group: 'Process',
    description:
      'Every stop on a step offers “Finished it myself” under its answers, for when the person did the step themselves. It asks for the commit the work is at (starting on the work branch’s tip), the later step to move on to (starting on the sign-off when it is one, else the last) and an optional note. Only the later steps the run view lists are offered. It skips steps, so it asks first; once confirmed the run is shown going on at once, and a refusal brings the stop and the form back as they were, with the reason.',
    states: [
      {
        id: 'offer',
        title: 'At a stop',
        description:
          'Checks failed. Under the stop’s own answers: “Finished it myself”, with one line on what it does.',
        render: () => frame(<Stop run={HAND_FINISH_RUN} />),
      },
      {
        id: 'form',
        title: 'The form',
        description:
          'The commit starts on the work branch’s tip, “Move on to” on Sign-off; the list holds Verify, Code review, Sign-off and Report — the steps after Checks.',
        render: () => frame(<Stop run={HAND_FINISH_RUN} start="form" />),
      },
      {
        id: 'later-steps-only',
        title: 'Stopped later on',
        description:
          'Stopped at Code review, only Sign-off and Report are offered — never a step already behind the run.',
        render: () => frame(<Stop run={HAND_FINISH_LATE_RUN} start="form" />),
      },
      {
        id: 'confirm',
        title: 'Asked first',
        description:
          'It skips steps, so it asks: the step marked done at the commit, the step moved to, and how many in between are skipped.',
        overlay: true,
        render: () => frame(<Stop run={HAND_FINISH_RUN} start="confirm" />),
      },
      {
        id: 'sending',
        title: 'Confirmed, the host not answered yet',
        description:
          'The host never answers here. The run reads running at Sign-off at once and the card says “Moving on…”. Under the page: what was sent — the tip as the commit, sign-off as the step, and the stop it answers.',
        render: () => <HandFinishFlow which="sending" />,
      },
      {
        id: 'refused',
        title: 'The host refused it',
        description:
          'The stop is back as it was, the host’s reason above it, and the form open again with what was typed.',
        render: () => <HandFinishFlow which="refused" />,
      },
    ],
  },
  {
    id: 'manager-raise-answer',
    title: 'The manager’s raise sends its limit',
    component: 'ParkBlock · ParkAnswers · RetryChoiceOptions',
    group: 'Process',
    description:
      'At a turn-limit stop the manager’s ready answer that raises the limit names the turns it raises to. It is the stop’s raise, not trying again on the same limit: the turn control beside it starts on the manager’s number, and sending it sends that limit with the retry.',
    states: [
      {
        id: 'picked',
        title: 'The manager’s pick',
        description:
          '“Raise the limit and try again” is first, its note a press away, and the turn control beside it starts on the manager’s 250. The stop’s own raise stays under it, marked “Without the note”.',
        render: () => <RaiseSent press={false} />,
      },
      {
        id: 'sent',
        title: 'Sent',
        description:
          'Opened, then Send pressed: under the card, what it handed on — retry, its note, and the 250-turn limit.',
        render: () => <RaiseSent press />,
      },
    ],
  },
]
