import { useEffect, useId, useState, type FormEvent } from 'react'

import {
  APP_RUN_STRIP_COPY as COPY,
  APP_RUN_STRIP_STOP_COPY as STOP,
} from '../../headless/utils/appRunStripConstants'
import type {
  AppRunStripAnswer,
  AppRunStripState,
  AppRunStripStep,
  AppRunStripView as View,
} from '../../headless/utils/appRunStripTypes'
import { IconCheck } from '../icons'
import { Button } from '../primitives/Button'
import { Input } from '../primitives/Input'
import { Modal } from '../primitives/Modal'
import Spinner from '../primitives/Spinner'

export type AppRunStripViewProps = {
  view: View
  /** The steps and the feed are shown. */
  open: boolean
  onOpenChange: (open: boolean) => void
  onPress: (answer: AppRunStripAnswer) => void
  /** Send the person's own words as the answer. */
  onReply: (words: string) => void
  /** End the run; the strip has asked first. */
  onStop: () => void
  onDismiss: () => void
  /** Open the full run. */
  onDetails: () => void
  error?: string
}

const TONE: Record<AppRunStripState, string> = {
  working: 'bg-(--accent-soft-bg) text-(--text-primary)',
  waiting: 'bg-(--surface-muted) text-(--text-primary)',
  'needs-you': 'bg-(--status-review-soft-bg) text-(--status-review-soft-fg)',
  stopped: 'bg-(--status-stuck-soft-bg) text-(--status-stuck-soft-fg)',
  finished: 'bg-(--status-done-soft-bg) text-(--status-done-soft-fg)',
}

const STEP_MARK: Record<AppRunStripStep['state'], string> = {
  done: 'border-(--status-done-soft-border) bg-(--status-done-soft-bg) text-(--status-done-soft-fg)',
  now: 'border-(--accent-primary) text-(--accent-primary)',
  next: 'border-(--border-strong) text-(--text-secondary)',
}

/**
 * The strip Overseer draws above a project's app for its one-shot run: how far
 * it is, where it stands and what is happening in plain words, the answers it
 * needs as buttons, and — opened — its steps and what happened so far. It only
 * draws; `AppRunStrip` connects it. Never part of the embedded app, which can
 * neither see nor press it.
 */
export default function AppRunStripView({
  view,
  open,
  onOpenChange,
  onPress,
  onReply,
  onStop,
  onDismiss,
  onDetails,
  error,
}: AppRunStripViewProps) {
  const drawerId = useId()
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (!view.canStop) setConfirming(false)
  }, [view.canStop])
  const busy = view.state === 'working' || view.state === 'waiting'
  const askStop = () => setConfirming(true)

  return (
    <section
      aria-label={COPY.label}
      className="@container flex shrink-0 flex-col bg-(--surface-raised) text-[14px]"
    >
      <div
        role="progressbar"
        aria-label={COPY.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(view.progress * 100)}
        className="h-1 shrink-0 bg-(--border-subtle)"
      >
        <div
          className="h-full bg-(--accent-primary) transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${view.progress * 100}%` }}
        />
      </div>
      <div className={`border-b border-(--border-subtle) px-4 py-2.5 ${TONE[view.state]}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 @2xl:flex-nowrap">
          <div className="flex min-w-0 flex-[1_1_220px] items-center gap-3">
            {busy ? (
              <span className="shrink-0 text-(--accent-primary)">
                <Spinner size={20} />
              </span>
            ) : null}
            <div role="status" className="min-w-0 flex-1">
              <div className="font-semibold leading-snug">{view.title}</div>
              <div className={busy ? 'truncate' : 'wrap-anywhere'} title={view.line}>
                {view.line}
              </div>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {view.answers.map((answer) => (
              <Button
                key={`${view.stopKey}:${answer.key}`}
                variant={answer.primary ? 'primary' : 'secondary'}
                onClick={() => onPress(answer)}
              >
                {answer.label}
              </Button>
            ))}
            {busy && view.canStop ? (
              <Button variant="secondary" onClick={askStop}>
                {COPY.stop}
              </Button>
            ) : null}
            {view.canDismiss ? (
              <Button variant="secondary" onClick={onDismiss}>
                {COPY.dismiss}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              aria-expanded={open}
              aria-controls={drawerId}
              onClick={() => onOpenChange(!open)}
            >
              {open ? COPY.hide : COPY.showAll}
            </Button>
          </div>
        </div>
        {view.reply ? <Reply key={view.stopKey} onReply={onReply} /> : null}
        {error ? (
          <p role="alert" className="m-0 pt-1.5 font-medium text-(--status-stuck-soft-fg)">
            {error}
          </p>
        ) : null}
      </div>
      <div id={drawerId} hidden={!open}>
        {open ? (
          <div className="grid max-h-[45vh] grid-cols-1 gap-x-6 gap-y-3 overflow-y-auto border-b border-(--border-subtle) px-4 py-2.5 @2xl:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col">
              <ol className="m-0 flex list-none flex-col p-0">
                {view.steps.map((step, i) => (
                  <StepRow key={step.id} step={step} at={i + 1} />
                ))}
              </ol>
              <div className="flex flex-wrap items-center gap-1">
                <Button variant="ghost" size="sm" onClick={onDetails}>
                  {COPY.details}
                </Button>
                {!busy && view.canStop ? (
                  <Button variant="ghost" size="sm" onClick={askStop}>
                    {COPY.stop}
                  </Button>
                ) : null}
              </div>
            </div>
            {view.feed.length > 0 ? (
              <ul className="m-0 flex min-w-0 list-none flex-col divide-y divide-(--border-subtle) p-0">
                {view.feed.map((line) => (
                  <li key={line.id} className="grid grid-cols-[48px_minmax(0,1fr)] gap-2.5 py-2">
                    <time
                      dateTime={new Date(line.at).toISOString()}
                      className="tabular-nums text-(--text-secondary)"
                    >
                      {line.time}
                    </time>
                    <span className="wrap-anywhere text-(--text-primary)">{line.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 py-2 text-(--text-secondary)">{COPY.nothingYet}</p>
            )}
          </div>
        ) : null}
      </div>
      <Modal isOpen={confirming} onClose={() => setConfirming(false)} title={STOP.title} size="sm">
        <div className="flex flex-col gap-3 text-[13px] text-(--text-secondary)">
          <p className="m-0">{STOP.body}</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              {STOP.cancel}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setConfirming(false)
                onStop()
              }}
            >
              {STOP.confirm}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  )
}

function StepRow({ step, at }: { step: AppRunStripStep; at: number }) {
  return (
    <li
      className="flex items-center gap-2.5 py-1.5"
      {...(step.state === 'now' ? { 'aria-current': 'step' as const } : {})}
    >
      <span
        aria-hidden
        className={`inline-flex size-5.5 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold ${STEP_MARK[step.state]}`}
      >
        {step.state === 'done' ? <IconCheck className="size-3" /> : at}
      </span>
      <span
        className={`min-w-0 font-semibold ${step.state === 'now' ? 'text-(--accent-primary)' : 'text-(--text-primary)'}`}
      >
        {step.name}
        <span className="sr-only">, {COPY.stepState[step.state]}</span>
      </span>
    </li>
  )
}

function Reply({ onReply }: { onReply: (words: string) => void }) {
  const [words, setWords] = useState('')
  const send = (e: FormEvent) => {
    e.preventDefault()
    if (words.trim()) onReply(words)
  }
  return (
    <form onSubmit={send} className="flex items-center gap-2 pt-2">
      <Input
        aria-label={COPY.replyLabel}
        placeholder={COPY.replyPlaceholder}
        value={words}
        onChange={(e) => setWords(e.target.value)}
        className="min-w-0 flex-1"
      />
      <Button type="submit" variant="secondary" disabled={!words.trim()}>
        {COPY.send}
      </Button>
    </form>
  )
}
