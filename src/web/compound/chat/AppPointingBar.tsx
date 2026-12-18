import { useState, type ReactNode } from 'react'
import {
  REMOTE_BROWSER_AGENT_TEXT,
  REMOTE_BROWSER_TEXT,
} from '../../../headless/utils/remoteBrowserConstants'
import {
  appNoteSourceAddress,
  appPointingHint,
  appPointingModes,
} from '../../../headless/utils/appNotes'
import {
  APP_NOTE_TEXT,
  APP_POINTING_OPTIONS,
  APP_POINTING_TEXT,
} from '../../../headless/utils/appNotesConstants'
import type { AppPointing, AppPointingMode } from '../../../headless/utils/appNotesTypes'
import {
  IconClose,
  IconEyeOff,
  IconListBullets,
  IconPointer,
  IconSettings,
  IconTarget,
} from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'
import RecordButton from '../reportIssue/RecordButton'
import RemoteBrowserRecordingNotice from '../remoteBrowser/RemoteBrowserRecordingNotice'

export type AppPointingBarProps = {
  pointing: AppPointing
  /** A phone: under the full-screen page, the modes as a dock beside the chat. */
  compact?: boolean
  /** The composer's notes, on the phone's Chat button. */
  noteCount?: number
  /** A phone's Chat button: the chat with every note. */
  onShowChat?: () => void
  /** What the bar is for, instead of `Pointing at …`: `Reporting an issue`. */
  heading?: string
  /** Where it points, beside the heading, instead of the page's address. */
  where?: string
  /** The modes offered, of those the page allows; all of them when left out. */
  modes?: readonly AppPointingMode[]
  /** Beside the modes (beside Close on a phone): Record, while reporting an issue; the in-app browser's comes from `pointing.recording`. */
  actions?: ReactNode
  /** At the end of the modes' row: Open in Assistant, while reporting an issue. */
  trailing?: ReactNode
  /** Instead of the mode's hint (under the title on a phone): a fix-it; why a page's recording stopped comes from `pointing.recording`. */
  notice?: ReactNode
  /** The mode's hint for what is pointed at (a file's), instead of a page's. */
  hint?: string
  /** Docked over the page it points at, pushing it down, instead of above the composer. */
  placement?: 'top' | 'bottom'
  /** What Close says it does, for its label. */
  closeLabel?: string
  /** Options and its switches; left out where they change nothing (an attached file). */
  optionsShown?: boolean
}

const MODE_ICON: Record<AppPointingMode, ReactNode> = {
  browse: <IconPointer className="size-[18px]" />,
  pick: <IconTarget className="size-[18px]" />,
  mark: (
    <span
      aria-hidden
      className="block size-4 rounded-[2px] border-2 border-dashed border-current"
    />
  ),
  capture: (
    <span
      aria-hidden
      className="flex h-3.5 w-[18px] items-center justify-center rounded-[3px] border-2 border-current"
    >
      <span className="block size-1.5 rounded-full border-2 border-current" />
    </span>
  ),
}

const HINT_LINE = 'min-w-0 flex-1 basis-[16rem] text-[12px] [overflow-wrap:anywhere]'

function Live({ agent }: { agent?: boolean }) {
  return (
    <span
      aria-hidden
      className={`size-2 shrink-0 rounded-full ${
        agent
          ? 'animate-pulse bg-(--status-running-bg) shadow-[0_0_0_3px_var(--status-running-soft-bg)]'
          : 'bg-(--accent-primary) shadow-[0_0_0_3px_var(--accent-soft-bg)]'
      }`}
    />
  )
}

function Caption({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null
  return (
    <span
      data-agent-caption
      aria-live="polite"
      className={`truncate text-[12px] text-(--text-secondary) ${className ?? ''}`}
    >
      {text}
    </span>
  )
}

function CloseButton({
  onClose,
  large,
  label = APP_POINTING_TEXT.closeLabel,
}: {
  onClose: () => void
  large?: boolean
  label?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClose}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-(--color-red-600) bg-(--surface-raised) pl-1.5 pr-2.5 font-semibold text-(--color-red-700) hover:bg-(--color-red-50) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
        large ? 'h-10 text-sm' : 'h-[30px] text-[13px]'
      }`}
    >
      <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-(--color-red-600) text-white">
        <IconClose className="size-3" />
      </span>
      {APP_POINTING_TEXT.close}
    </button>
  )
}

function HideButton({
  onHide,
  working,
  large,
}: {
  onHide: () => void
  working: boolean
  large?: boolean
}) {
  const label = working
    ? REMOTE_BROWSER_AGENT_TEXT.hideLabel
    : REMOTE_BROWSER_AGENT_TEXT.hideIdleLabel
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onHide}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-(--border-default) bg-(--surface-raised) pl-2 pr-2.5 font-semibold text-(--text-primary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
        large ? 'h-10 text-sm' : 'h-[30px] text-[13px]'
      }`}
    >
      <IconEyeOff className="size-4 text-(--text-secondary)" />
      {REMOTE_BROWSER_AGENT_TEXT.hide}
    </button>
  )
}

function KeepsWorking({ className }: { className?: string }) {
  return (
    <span className={`text-[12px] text-(--text-secondary) ${className ?? ''}`}>
      {REMOTE_BROWSER_AGENT_TEXT.keepsWorking}
    </span>
  )
}

/**
 * The tools while a chat points at a page: a blue band saying what is pointed at and where,
 * Browse / Pick / Mark (and Capture, when the page can be captured) with what a press does, Options,
 * and a red Close that stops pointing and closes the page. While the page shown is the one the agent
 * drives, the bar is the agent's: while it works, Agent is using this page, what it is doing now,
 * the modes, and a neutral Hide instead of Close: the page goes, the agent keeps working; once it is
 * done, only The agent's page, the modes and Hide. It sits right above the
 * composer; on a phone, under the page with the modes as a dock and a way to the chat. The page
 * itself carries no tools.
 */
export default function AppPointingBar({
  pointing,
  compact = false,
  noteCount = 0,
  onShowChat,
  heading,
  where,
  modes: offered,
  actions: givenActions,
  trailing,
  notice: givenNotice,
  hint: givenHint,
  placement = 'bottom',
  closeLabel,
  optionsShown = true,
}: AppPointingBarProps) {
  const agentDrives = !!pointing.agentDrives
  const working = agentDrives && !!pointing.agentWorking
  const [optionsOpen, setOptionsOpen] = useState(false)
  const recording = pointing.recording
  const actions =
    givenActions ??
    (recording?.onRecord ? (
      <RecordButton
        label={REMOTE_BROWSER_TEXT.record}
        title={REMOTE_BROWSER_TEXT.recordLabel}
        onClick={recording.onRecord}
      />
    ) : null)
  const recordingNotice =
    !givenNotice && recording?.notice ? (
      <RemoteBrowserRecordingNotice text={recording.notice} />
    ) : null
  const notice = givenNotice ?? recordingNotice
  const title = heading
    ? heading
    : !agentDrives
      ? APP_POINTING_TEXT.pointingAt(pointing.name)
      : working
        ? REMOTE_BROWSER_AGENT_TEXT.usingThisPage
        : REMOTE_BROWSER_AGENT_TEXT.agentsPage
  const titleColor = !agentDrives
    ? 'text-(--accent-soft-fg)'
    : working
      ? 'text-(--status-running-soft-fg)'
      : 'text-(--text-primary)'
  const live = agentDrives && !working ? null : <Live agent={working} />
  const modes = appPointingModes(!!pointing.capture || !!offered?.includes('capture')).filter(
    (mode) => !offered || offered.includes(mode.value),
  )
  if (compact)
    return (
      <div
        data-app-pointing
        className="flex shrink-0 flex-col gap-1.5 border-t-2 border-(--accent-primary) bg-(--accent-soft-bg) px-2.5 pt-2 pb-3"
      >
        <div className="flex items-center gap-2">
          {live}
          <span className="flex min-w-0 flex-1 flex-col">
            <span title={title} className={`truncate text-sm font-semibold ${titleColor}`}>
              {title}
            </span>
            {working ? (
              <>
                <Caption text={pointing.agentCaption} />
                <KeepsWorking className="truncate" />
              </>
            ) : null}
          </span>
          {actions}
          {agentDrives ? (
            <HideButton onHide={pointing.onClose} working={working} large />
          ) : (
            <CloseButton onClose={pointing.onClose} large />
          )}
        </div>
        {notice ? (
          <div className="flex min-w-0 items-center gap-2 text-[12px]">{notice}</div>
        ) : null}
        <div className="flex items-center gap-1.5">
          {modes.map((mode) => {
            const on = pointing.mode === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                aria-pressed={on}
                onClick={() => pointing.onModeChange(mode.value)}
                className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-[10px] text-xs focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
                  on ? 'bg-(--accent-primary) text-(--text-on-accent)' : 'text-(--text-secondary)'
                }`}
              >
                {MODE_ICON[mode.value]}
                <span>{mode.label}</span>
              </button>
            )
          })}
          {onShowChat ? (
            <button
              type="button"
              onClick={onShowChat}
              className="flex min-h-12 flex-[1.4] flex-col items-center justify-center gap-0.5 rounded-[10px] text-xs text-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
            >
              <IconListBullets className="size-[18px]" />
              <span>
                {noteCount
                  ? APP_POINTING_TEXT.chatWithNotes(APP_NOTE_TEXT.count(noteCount))
                  : APP_POINTING_TEXT.chat}
              </span>
            </button>
          ) : null}
        </div>
      </div>
    )
  const hint = givenHint ?? appPointingHint(pointing.mode, pointing.capture?.phase)
  return (
    <div
      data-app-pointing
      role="region"
      aria-label={title}
      className={`flex shrink-0 flex-col gap-1.5 border-(--accent-primary) bg-(--accent-soft-bg) px-3 py-2 ${
        placement === 'top' ? 'relative z-20 border-b-2 shadow-(--shadow-2)' : 'border-t-2'
      }`}
    >
      <div className="flex items-center gap-2">
        {live}
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
          <span
            title={title}
            className={`min-w-0 max-w-full truncate whitespace-nowrap text-[13px] font-semibold ${titleColor}`}
          >
            {title}
          </span>
          <span className="min-w-0 text-[12px] text-(--text-secondary) [overflow-wrap:anywhere]">
            {where ?? appNoteSourceAddress(pointing.source)}
          </span>
        </span>
        {optionsShown ? (
          <button
            type="button"
            aria-label={APP_POINTING_TEXT.options}
            title={APP_POINTING_TEXT.options}
            aria-expanded={optionsOpen}
            onClick={() => setOptionsOpen(!optionsOpen)}
            className={`inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg border focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
              optionsOpen
                ? 'border-(--accent-primary) bg-(--surface-raised) text-(--accent-primary)'
                : 'border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover)'
            }`}
          >
            <IconSettings className="size-4" />
          </button>
        ) : null}
        {agentDrives ? (
          <HideButton onHide={pointing.onClose} working={working} />
        ) : (
          <CloseButton onClose={pointing.onClose} {...(closeLabel ? { label: closeLabel } : {})} />
        )}
      </div>
      {working ? <Caption text={pointing.agentCaption} className="pl-4" /> : null}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <SegmentedControl
          size="sm"
          ariaLabel={APP_POINTING_TEXT.modes}
          value={pointing.mode}
          options={modes.map((mode) => ({ value: mode.value, label: mode.label }))}
          onChange={(value) => pointing.onModeChange(value as AppPointingMode)}
          className="shrink-0 flex-nowrap"
        />
        {actions}
        {working ? (
          <KeepsWorking className="min-w-0 flex-1 truncate" />
        ) : givenNotice ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">{givenNotice}</span>
        ) : (
          <span className={`${HINT_LINE} text-(--text-secondary)`}>{hint}</span>
        )}
        {trailing ? <span className="ml-auto flex shrink-0">{trailing}</span> : null}
      </div>
      {recordingNotice ? (
        <div className="flex min-w-0 items-center gap-2 text-[12px]">{recordingNotice}</div>
      ) : null}
      {optionsShown && optionsOpen ? (
        <div className="flex flex-col border-t border-(--accent-soft-border) pt-1">
          {APP_POINTING_OPTIONS.map((option) => (
            <div
              key={option.key}
              className="flex items-center justify-between gap-2 py-1 text-[12px] text-(--text-secondary)"
            >
              <span>{option.label}</span>
              <Switch
                checked={pointing.options[option.key]}
                ariaLabel={option.label}
                onCheckedChange={(checked) =>
                  pointing.onOptionsChange({ ...pointing.options, [option.key]: checked })
                }
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
