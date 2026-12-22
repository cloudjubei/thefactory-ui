import {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'

import type { GetProcessRunSlotsResponse } from '../../../headless/api/generated/types.gen'
import { useRunSlots } from '../../../headless/hooks/useRunSlots'
import { RUN_SLOTS_COPY } from '../../../headless/utils/runSlotsConstants'
import {
  runSlotsChipText,
  runSlotsChipView,
  runSlotsPanelView,
} from '../../../headless/utils/runSlots'
import type { RunSlotsPanelView, RunSlotsRowView } from '../../../headless/utils/runSlotsTypes'

type Disclosure = {
  runId: string
  snapshot?: GetProcessRunSlotsResponse
  loading?: boolean
  error?: string
  defaultOpen?: boolean
  /** Read again as the panel opens. Omitted when the slots are a fixture. */
  onOpen?: () => void
}

function Row({ row }: { row: RunSlotsRowView }) {
  return (
    <li
      className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-md px-2 py-1.5 text-[12px] ${
        row.highlighted ? 'bg-(--status-queued-soft-bg)' : ''
      }`}
      aria-current={row.highlighted ? 'true' : undefined}
    >
      <span className="tabular-nums text-(--text-secondary)">{row.place}</span>
      <span className="font-medium text-(--text-primary)">{row.title}</span>
      <span className="text-(--text-muted)">{row.where}</span>
      {row.highlighted ? (
        <span className="text-(--text-secondary)">{RUN_SLOTS_COPY.thisRun}</span>
      ) : null}
    </li>
  )
}

function Section({ heading, rows }: { heading: string; rows: readonly RunSlotsRowView[] }) {
  if (rows.length === 0) return null
  return (
    <section aria-label={heading} className="mt-2">
      <h3 className="m-0 mb-1 text-[12px] font-semibold text-(--text-secondary)">{heading}</h3>
      <ol className="m-0 list-none p-0">
        {rows.map((row) => (
          <Row key={row.runId} row={row} />
        ))}
      </ol>
    </section>
  )
}

export function RunSlotsPanelBody({
  loading,
  error,
  hasSnapshot,
  panel,
}: {
  loading: boolean
  error?: string
  hasSnapshot: boolean
  panel: RunSlotsPanelView
}) {
  return (
    <>
      {error ? (
        <p className="m-0 text-[12px] text-(--status-stuck-soft-fg)" role="alert">
          {error}
        </p>
      ) : null}
      {!hasSnapshot && loading ? (
        <p className="m-0 text-[12px] text-(--text-secondary)">{RUN_SLOTS_COPY.loading}</p>
      ) : null}
      {hasSnapshot && panel.empty ? (
        <p className="m-0 text-[12px] text-(--text-secondary)">{RUN_SLOTS_COPY.empty}</p>
      ) : null}
      {hasSnapshot ? (
        <Section heading={RUN_SLOTS_COPY.waitingHeading} rows={panel.waiting} />
      ) : null}
      {hasSnapshot ? (
        <Section heading={RUN_SLOTS_COPY.planningHeading} rows={panel.planning} />
      ) : null}
    </>
  )
}

const RunSlotsChipButton = forwardRef<
  HTMLButtonElement,
  {
    text: string
    name: string
    open: boolean
    panelId: string
    onToggle: () => void
  }
>(function RunSlotsChipButton({ text, name, open, panelId, onToggle }, ref) {
  const fromKey = useRef(false)
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ' && event.code !== 'Space') return
    event.preventDefault()
    fromKey.current = true
    onToggle()
    queueMicrotask(() => {
      fromKey.current = false
    })
  }
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={name}
      title={name}
      onKeyDown={onKeyDown}
      onClick={() => {
        if (fromKey.current) return
        onToggle()
      }}
      className="inline-flex h-6 shrink-0 items-center rounded-full border border-(--border-default) bg-(--surface-base) px-2 text-[11px] tabular-nums text-(--text-secondary) hover:bg-(--surface-hover)"
    >
      {text}
    </button>
  )
})

function RunSlotsPanel({
  open,
  panelId,
  onClose,
  returnFocusRef,
  loading,
  error,
  hasSnapshot,
  panel,
}: {
  open: boolean
  panelId: string
  onClose: () => void
  returnFocusRef: RefObject<HTMLButtonElement | null>
  loading: boolean
  error?: string
  hasSnapshot: boolean
  panel: RunSlotsPanelView
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useLayoutEffect(() => {
    if (!open) return
    const active = document.activeElement
    previouslyFocusedRef.current = active instanceof HTMLElement ? active : null
    panelRef.current?.querySelector<HTMLElement>('button')?.focus()
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      const back = previouslyFocusedRef.current
      if (back && document.contains(back)) back.focus()
      else returnFocusRef.current?.focus()
    }
  }, [open, returnFocusRef])

  if (!open) return null
  return (
    <div
      ref={panelRef}
      id={panelId}
      role="region"
      aria-label={RUN_SLOTS_COPY.chip}
      className="w-full basis-full border-t border-(--border-subtle) px-3.5 py-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="m-0 text-[13px] font-semibold text-(--text-primary)">
          {RUN_SLOTS_COPY.chip}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-7 items-center rounded-md border border-(--border-default) px-2 text-[12px] text-(--text-secondary) hover:bg-(--surface-hover)"
        >
          {RUN_SLOTS_COPY.close}
        </button>
      </div>
      <RunSlotsPanelBody loading={loading} error={error} hasSnapshot={hasSnapshot} panel={panel} />
    </div>
  )
}

function useRunSlotsDisclosure({
  runId,
  snapshot,
  loading = false,
  error,
  defaultOpen = false,
  onOpen,
}: Disclosure): { chip: ReactNode; panel: ReactNode } {
  const [open, setOpen] = useState(defaultOpen)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const chipView = snapshot ? runSlotsChipView(snapshot, runId) : undefined
  const text = runSlotsChipText(chipView, { loading: loading && !snapshot })
  const panel = runSlotsPanelView(snapshot, runId)
  const toggle = () => {
    if (!open) onOpen?.()
    setOpen((current) => !current)
  }
  return {
    chip: (
      <RunSlotsChipButton
        ref={buttonRef}
        text={text.text}
        name={text.name}
        open={open}
        panelId={panelId}
        onToggle={toggle}
      />
    ),
    panel: (
      <RunSlotsPanel
        open={open}
        panelId={panelId}
        onClose={() => setOpen(false)}
        returnFocusRef={buttonRef}
        loading={loading && !snapshot}
        error={error}
        hasSnapshot={snapshot !== undefined}
        panel={panel}
      />
    ),
  }
}

/** The live chip beside a run header's status. Polls while the header is mounted. */
export function useRunSlotsChrome(runId: string): { chip: ReactNode; panel: ReactNode } {
  const slots = useRunSlots(runId)
  return useRunSlotsDisclosure({
    runId,
    ...(slots.snapshot ? { snapshot: slots.snapshot } : {}),
    loading: slots.loading,
    ...(slots.error ? { error: slots.error } : {}),
    onOpen: slots.refresh,
  })
}

/**
 * The chip and its panel from fixture slots. Nothing is read. The playground
 * and the DOM tests use this; run headers use {@link useRunSlotsChrome}.
 */
export function RunSlotsCluster({
  children,
  ...disclosure
}: Disclosure & { children: (parts: { chip: ReactNode; panel: ReactNode }) => ReactNode }) {
  const parts = useRunSlotsDisclosure(disclosure)
  return children(parts)
}
