import { useState, type ReactNode } from 'react'
import {
  GOAL_LOOP_COPY,
  GOAL_LOOP_REJECT_REASONS,
  goalLoopDiffView,
  type GoalSignOffPanel,
  type UseGoalLoop,
} from '../../../headless'
import { useIsNarrowViewport } from '../../hooks/useIsNarrowViewport'
import { IconCheck, IconChevron, IconCommit } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import GoalLoopDiff from './GoalLoopDiff'
import GoalLoopFact, { GoalTests } from './GoalLoopFact'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'
import GoalLookFirst from './GoalLookFirst'
import GoalRoundMark from './GoalRoundMark'
import GoalRoundProof from './GoalRoundProof'

export type GoalSignOffPanelViewProps = {
  signOff: GoalSignOffPanel
} & Pick<
  UseGoalLoop,
  'closePanel' | 'diffOf' | 'readDiff' | 'canApprove' | 'tooLarge' | 'approve' | 'reject'
>

/** What is open for reading: one kept round, or the one change an approval brings in. */
type Reading = number | 'whole'

const WORDS = GOAL_LOOP_COPY.signOff
const LINK_CLASS = 'font-medium text-(--accent-primary) hover:underline'

function Row({
  mark,
  title,
  line,
  on,
  inline,
  onPress,
  children,
}: {
  mark: ReactNode
  title: string
  line: ReactNode
  on: boolean
  /** Opens under itself; else what it opens stands beside the list. */
  inline: boolean
  onPress: () => void
  children: ReactNode
}) {
  return (
    <div>
      <button
        type="button"
        {...(inline ? { 'aria-expanded': on } : { 'aria-pressed': on })}
        onClick={onPress}
        className={`grid w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 text-left ${on ? 'bg-(--accent-soft-bg)' : 'hover:bg-(--surface-hover)'}`}
      >
        {mark}
        <span className="flex min-w-0 flex-col">
          <b className="font-semibold">{title}</b>
          <span className="text-[12px] text-(--text-secondary)">{line}</span>
        </span>
        <IconChevron
          className={`size-3.5 transition-transform ${inline && on ? 'rotate-90' : ''}`}
        />
      </button>
      {inline && on ? (
        <div className="flex flex-col gap-3 px-3 pt-2.5 pb-3.5">{children}</div>
      ) : null}
    </div>
  )
}

/** Approve and Reject, always in reach; Approve is off until everything it is decided on has been read. */
function Decision({
  signOff,
  diffOf,
  readDiff,
  canApprove,
  tooLarge,
  approve,
  reject,
}: Omit<GoalSignOffPanelViewProps, 'closePanel'>) {
  const [rejecting, setRejecting] = useState(false)
  const failed = signOff.diffs.filter((ref) => diffOf(ref).state === 'failed')
  if (rejecting) {
    return (
      <div className="flex flex-col items-start gap-2 text-[13px]">
        {signOff.paused ? <span>{signOff.paused.ifRejected}</span> : null}
        <span className="text-[12px]">{WORDS.whyReject}</span>
        {GOAL_LOOP_REJECT_REASONS.map((reason) => (
          <button
            key={reason}
            type="button"
            onClick={() => void reject(reason)}
            className="w-full rounded-lg border border-(--border-default) bg-(--surface-raised) px-2.5 py-1.5 text-left hover:bg-(--surface-hover)"
          >
            {reason}
          </button>
        ))}
        <button type="button" onClick={() => setRejecting(false)} className={LINK_CLASS}>
          {WORDS.back}
        </button>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px]">
      <Button size="sm" disabled={!canApprove} onClick={() => void approve()}>
        {WORDS.approve}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => setRejecting(true)}>
        {WORDS.reject}
      </Button>
      {canApprove ? (
        tooLarge ? (
          <span className="min-w-0 flex-[1_1_260px] text-(--text-secondary) [overflow-wrap:anywhere]">
            {tooLarge}
          </span>
        ) : null
      ) : failed.length > 0 ? (
        <span role="alert" className="flex items-center gap-2 text-(--status-stuck-soft-fg)">
          {GOAL_LOOP_COPY.diffFailed}
          <button type="button" onClick={() => failed.forEach(readDiff)} className={LINK_CLASS}>
            {GOAL_LOOP_COPY.diffAgain}
          </button>
        </span>
      ) : (
        <span role="status" className="flex items-center gap-2 text-(--text-secondary)">
          <Spinner size={14} />
          {WORDS.reading}
        </span>
      )}
    </div>
  )
}

/**
 * The sign-off of what a loop kept, over the page and wide: on the left what was
 * measured, what to look at first, the kept rounds and what else is known; on the
 * right the round being read, with its change. On a small screen each round opens
 * under itself.
 */
export default function GoalSignOffPanelView({
  signOff,
  closePanel,
  diffOf,
  readDiff,
  ...decision
}: GoalSignOffPanelViewProps) {
  const narrow = useIsNarrowViewport()
  const { rounds, whole } = signOff
  const [reading, setReading] = useState<Reading>()
  const last = rounds[rounds.length - 1]
  const shown = reading ?? (narrow ? undefined : (last?.n ?? 'whole'))
  const press = (next: Reading) => setReading(narrow && shown === next ? undefined : next)

  const wholeState = diffOf(whole.diff)
  const wholeSize = wholeState.state === 'read' ? goalLoopDiffView(wholeState.diff) : undefined
  const wholeProof = (
    <GoalLoopDiff state={wholeState} open onReadAgain={() => readDiff(whole.diff)} />
  )
  const roundShown = rounds.find((round) => round.n === shown)

  const overview = (
    <>
      <h3 className="m-0 text-[17px] leading-[1.35] font-semibold text-(--text-primary)!">
        {signOff.headline}
      </h3>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {signOff.checks.map((check) => (
          <li key={check} className="flex items-center gap-2">
            <IconCheck className="size-[13px] shrink-0 text-(--status-done-soft-fg) [stroke-width:3]" />
            {check}
          </li>
        ))}
      </ul>
      {signOff.paused ? (
        <GoalLoopFact title={signOff.paused.title}>
          <p className="m-0 leading-normal">{signOff.paused.text}</p>
        </GoalLoopFact>
      ) : null}
      {signOff.first ? <GoalLookFirst {...signOff.first} /> : null}
      <div className="divide-y divide-(--border-subtle) border-y border-(--border-subtle)">
        {rounds.map((round) => (
          <Row
            key={round.n}
            mark={<GoalRoundMark result="kept" />}
            title={round.tried}
            line={round.rowLine}
            on={shown === round.n}
            inline={narrow}
            onPress={() => press(round.n)}
          >
            <GoalRoundProof round={round} diffOf={diffOf} readDiff={readDiff} />
          </Row>
        ))}
        <Row
          mark={<IconCommit className="size-[18px] justify-self-center text-(--text-secondary)" />}
          title={whole.title}
          line={
            wholeSize
              ? `${wholeSize.files} · ${wholeSize.added} ${wholeSize.removed}`
              : wholeState.state === 'failed'
                ? wholeState.error
                : WORDS.reading
          }
          on={shown === 'whole'}
          inline={narrow}
          onPress={() => press('whole')}
        >
          {wholeProof}
        </Row>
      </div>
      {signOff.compared ? (
        <GoalLoopFact title={signOff.compared.title}>
          <p className="m-0 leading-normal">{signOff.compared.text}</p>
        </GoalLoopFact>
      ) : null}
      {signOff.unstable ? <GoalTests {...signOff.unstable} tone="plain" /> : null}
      {signOff.notKept ? (
        <GoalLoopFact title={signOff.notKept.title}>
          {signOff.notKept.lines.map((line) => (
            <p key={line} className="m-0 leading-normal">
              {line}
            </p>
          ))}
        </GoalLoopFact>
      ) : null}
      {signOff.ignored ? <GoalTests {...signOff.ignored} tone="plain" /> : null}
      <div className="flex flex-col gap-1.5 text-[12px] text-(--text-muted)">
        {signOff.limits.map((limit) => (
          <p key={limit} className="m-0">
            {limit}
          </p>
        ))}
      </div>
    </>
  )
  const intro = (
    <>
      <span className="text-(--text-muted)">{signOff.name}</span>
      {signOff.notice ? <Alert>{signOff.notice}</Alert> : null}
    </>
  )

  return (
    <GoalLoopPanelFrame
      wide
      title={signOff.title}
      onClose={closePanel}
      footer={<Decision signOff={signOff} diffOf={diffOf} readDiff={readDiff} {...decision} />}
    >
      {narrow ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-4 *:shrink-0">
          {intro}
          {overview}
        </div>
      ) : (
        <>
          <div className="flex shrink-0 flex-col gap-2.5 px-4 pt-4 pb-3">{intro}</div>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,420px)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto pr-6 pb-4 pl-4 *:shrink-0">
              {overview}
            </div>
            <div
              key={shown}
              className="flex min-h-0 flex-col gap-3.5 overflow-y-auto border-l border-(--border-subtle) pr-4 pb-4 pl-6 *:shrink-0"
            >
              <h3 className="m-0 text-[17px] leading-[1.35] font-semibold text-(--text-primary)!">
                {roundShown ? roundShown.tried : whole.title}
              </h3>
              {roundShown ? (
                <>
                  <span className="text-(--text-muted)">{roundShown.line}</span>
                  <GoalRoundProof round={roundShown} open diffOf={diffOf} readDiff={readDiff} />
                </>
              ) : (
                wholeProof
              )}
            </div>
          </div>
        </>
      )}
    </GoalLoopPanelFrame>
  )
}
