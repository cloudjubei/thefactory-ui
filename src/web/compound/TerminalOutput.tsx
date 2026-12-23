import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import {
  TERMINAL_BACKGROUND,
  TERMINAL_BORDER,
  TERMINAL_DIM_OPACITY,
  TERMINAL_FOLLOW_LABEL,
  TERMINAL_FOREGROUND,
  TERMINAL_MAX_HEIGHT,
  TERMINAL_OUTPUT_LABEL,
  TERMINAL_PALETTE,
  terminalOutputView,
  terminalScrolledToEnd,
  type TerminalSpan,
} from '../../headless'
import { IconArrowDownToLine, IconChevronRight } from '../icons'
import { cn } from '../utils/cn'
import { CopyButton } from './CopyButton'

export type TerminalOutputProps = {
  text: string
  /** The heading above the block — "Output" when omitted. */
  label?: string
  /** Folds the block behind its heading, starting closed. */
  collapsed?: boolean
  /** Output still coming in: the block keeps its last line in view, with a button to stop and start that. */
  follow?: boolean
}

function spanStyle(span: TerminalSpan): CSSProperties | undefined {
  if (!span.color && !span.bold && !span.dim) return undefined
  return {
    ...(span.color ? { color: TERMINAL_PALETTE[span.color] } : {}),
    ...(span.bold ? { fontWeight: 600 } : {}),
    ...(span.dim ? { opacity: TERMINAL_DIM_OPACITY } : {}),
  }
}

/**
 * Command output as a terminal shows it — dark in both themes, monospace, its
 * colour codes drawn as colour and every other escape sequence dropped — in a
 * container that scrolls on its own, with a copy of the plain text. Output
 * still coming in follows its last line until the person scrolls up or turns
 * following off, and follows again from the bottom.
 */
export function TerminalOutput({
  text,
  label,
  collapsed = false,
  follow = false,
}: TerminalOutputProps) {
  const view = useMemo(() => terminalOutputView(text), [text])
  const [open, setOpen] = useState(!collapsed)
  const [following, setFollowing] = useState(true)
  const blockRef = useRef<HTMLPreElement>(null)
  const tracking = follow && following && open
  useLayoutEffect(() => {
    const block = blockRef.current
    if (tracking && block) block.scrollTop = block.scrollHeight
  }, [tracking, view])
  if (view.lines.length === 0) return null
  const heading = label ?? TERMINAL_OUTPUT_LABEL
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        {collapsed ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted) hover:text-(--text-primary)"
          >
            <IconChevronRight
              className={`size-3 transition-transform ${open ? 'rotate-90' : ''}`}
            />
            {heading}
          </button>
        ) : (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
            {heading}
          </span>
        )}
        <span className="flex-1" />
        {open && follow ? (
          <button
            type="button"
            aria-pressed={following}
            aria-label={TERMINAL_FOLLOW_LABEL}
            title={TERMINAL_FOLLOW_LABEL}
            onClick={() => setFollowing((on) => !on)}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded border',
              'focus:outline-none focus-visible:ring-2',
              following
                ? 'border-(--accent-primary) bg-(--accent-primary)/10 text-(--accent-primary)'
                : 'border-(--border-subtle) bg-(--surface-raised) text-(--text-muted) hover:bg-(--surface-muted) hover:text-(--text-primary)',
            )}
          >
            <IconArrowDownToLine className="h-4 w-4" />
          </button>
        ) : null}
        {open ? <CopyButton text={view.plain} /> : null}
      </div>
      {open ? (
        <pre
          ref={blockRef}
          onScroll={
            follow
              ? (event) => {
                  const block = event.currentTarget
                  setFollowing(
                    terminalScrolledToEnd({
                      offset: block.scrollTop,
                      visible: block.clientHeight,
                      content: block.scrollHeight,
                    }),
                  )
                }
              : undefined
          }
          className="m-0 overflow-auto rounded-md border p-2.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap wrap-break-word"
          style={{
            maxHeight: TERMINAL_MAX_HEIGHT,
            background: TERMINAL_BACKGROUND,
            borderColor: TERMINAL_BORDER,
            color: TERMINAL_FOREGROUND,
          }}
        >
          {view.lines.map((spans, i) => (
            <Fragment key={i}>
              {i > 0 ? '\n' : null}
              {spans.map((span, j) => (
                <span key={j} style={spanStyle(span)}>
                  {span.text}
                </span>
              ))}
            </Fragment>
          ))}
        </pre>
      ) : null}
    </div>
  )
}

export default TerminalOutput
