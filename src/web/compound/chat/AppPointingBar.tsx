import { useState, type ReactNode } from 'react'
import { REMOTE_BROWSER_AGENT_TEXT } from '../../../headless/utils/remoteBrowserConstants'
import { appPointingHint, appPointingModes } from '../../../headless/utils/appNotes'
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

export type AppPointingBarProps = {
  pointing: AppPointing
  /** A phone: under the full-screen page, the modes as a dock beside the chat. */
  compact?: boolean
  /** The composer's notes, on the phone's Chat button. */
  noteCount?: number
  /** A phone's Chat button: the chat with every note. */
  onShowChat?: () => void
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
  return (
    <span
      aria-live="polite"
      className={`min-h-4 truncate text-[12px] text-(--text-secondary) ${className ?? ''}`}
    >
      {text ?? ''}
    </span>
  )
}

function CloseButton({ onClose, large }: { onClose: () => void; large?: boolean }) {
  return (
    <button
      type="button"
      aria-label={APP_POINTING_TEXT.closeLabel}
      title={APP_POINTING_TEXT.closeLabel}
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

function HideButton({ onHide, large }: { onHide: () => void; large?: boolean }) {
  return (
    <button
      type="button"
      aria-label={REMOTE_BROWSER_AGENT_TEXT.hideLabel}
      title={REMOTE_BROWSER_AGENT_TEXT.hideLabel}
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
 * drives, the bar is the agent's: Agent is using this page, what it is doing now, the modes, and a
 * neutral Hide instead of Close: the page goes, the agent keeps working. It sits right above the
 * composer; on a phone, under the page with the modes as a dock and a way to the chat. The page
 * itself carries no tools.
 */
export default function AppPointingBar({
  pointing,
  compact = false,
  noteCount = 0,
  onShowChat,
}: AppPointingBarProps) {
  const agentDrives = !!pointing.agentDrives
  const [optionsOpen, setOptionsOpen] = useState(false)
  const title = agentDrives
    ? REMOTE_BROWSER_AGENT_TEXT.usingThisPage
    : APP_POINTING_TEXT.pointingAt(pointing.name)
  const titleColor = agentDrives ? 'text-(--status-running-soft-fg)' : 'text-(--accent-soft-fg)'
  const modes = appPointingModes(!!pointing.capture)
  if (compact)
    return (
      <div
        data-app-pointing
        className="flex shrink-0 flex-col gap-1.5 border-t-2 border-(--accent-primary) bg-(--accent-soft-bg) px-2.5 pt-2 pb-3"
      >
        <div className="flex items-center gap-2">
          <Live agent={agentDrives} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`truncate text-sm font-semibold ${titleColor}`}>{title}</span>
            {agentDrives ? (
              <>
                <Caption text={pointing.agentCaption} />
                <KeepsWorking className="truncate" />
              </>
            ) : null}
          </span>
          {agentDrives ? (
            <HideButton onHide={pointing.onClose} large />
          ) : (
            <CloseButton onClose={pointing.onClose} large />
          )}
        </div>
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
  const hint = appPointingHint(pointing.mode, pointing.capture?.phase)
  return (
    <div
      data-app-pointing
      role="region"
      aria-label={title}
      className="flex shrink-0 flex-col gap-1.5 border-t-2 border-(--accent-primary) bg-(--accent-soft-bg) px-3 py-2"
    >
      <div className="flex items-center gap-2">
        <Live agent={agentDrives} />
        <span className={`shrink-0 whitespace-nowrap text-[13px] font-semibold ${titleColor}`}>
          {title}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-secondary)">
          {pointing.source.url ?? ''}
        </span>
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
        {agentDrives ? (
          <HideButton onHide={pointing.onClose} />
        ) : (
          <CloseButton onClose={pointing.onClose} />
        )}
      </div>
      {agentDrives ? <Caption text={pointing.agentCaption} className="pl-4" /> : null}
      <div className="flex items-center gap-2">
        <SegmentedControl
          size="sm"
          ariaLabel={APP_POINTING_TEXT.modes}
          value={pointing.mode}
          options={modes.map((mode) => ({ value: mode.value, label: mode.label }))}
          onChange={(value) => pointing.onModeChange(value as AppPointingMode)}
          className="shrink-0 flex-nowrap"
        />
        {agentDrives ? (
          <KeepsWorking className="min-w-0 flex-1 truncate" />
        ) : (
          <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-secondary)">
            {hint}
          </span>
        )}
      </div>
      {optionsOpen ? (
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
