import type { ReactNode } from 'react'

import type { ProcessStatusTone } from '../../../headless'

export type StatusMarkerProps = {
  shape: 'solid' | 'ring' | 'dashed'
  tone: ProcessStatusTone
  /** The ring turns: only for work that is going on. */
  spin?: boolean
  /** A dashed outline in its tone's own colour: a step that was taken off, not one still to come. */
  tinted?: boolean
  /** `md` — a list row's 22px mark; `step` — a 20px one in a column of steps; `sm` — an 18px one beside a line of text. */
  size?: 'sm' | 'step' | 'md'
  /** What the mark says, for a hover and a screen reader. */
  title?: string
  /** Its glyph; a dashed one has none. */
  children?: ReactNode
}

const SIZE_CLASS: Record<NonNullable<StatusMarkerProps['size']>, string> = {
  sm: 'size-[18px]',
  step: 'size-5',
  md: 'size-[22px]',
}

/**
 * The round mark of a step or a round: filled for a verdict, a dashed outline
 * for what has not run or decided nothing, and — only for running work — a
 * ring that spins.
 */
export default function StatusMarker({
  shape,
  tone,
  spin = false,
  tinted = false,
  size = 'md',
  title,
  children,
}: StatusMarkerProps) {
  return (
    <span
      {...(title ? { title, role: 'img', 'aria-label': title } : {})}
      className={`relative grid shrink-0 place-items-center rounded-full text-[10px] font-bold tabular-nums ${SIZE_CLASS[size]}`}
      style={
        shape === 'dashed'
          ? {
              background: 'var(--surface-base)',
              color: 'var(--text-muted)',
              border: `1.5px dashed ${tinted ? `var(--status-${tone}-bg)` : 'var(--border-strong)'}`,
            }
          : shape === 'ring'
            ? {
                background: 'var(--surface-base)',
                color: `var(--status-${tone}-bg)`,
                border: `1.5px solid var(--status-${tone}-soft-border)`,
              }
            : {
                background: `var(--status-${tone}-bg)`,
                color: `var(--status-${tone}-fg)`,
                border: `1.5px solid var(--status-${tone}-bg)`,
              }
      }
    >
      {spin ? (
        <span
          aria-hidden
          className="absolute -inset-[1.5px] rounded-full motion-safe:animate-spin"
          style={{
            border: `1.5px solid var(--status-${tone}-bg)`,
            borderTopColor: 'transparent',
          }}
        />
      ) : null}
      {shape === 'dashed' ? null : children}
    </span>
  )
}
