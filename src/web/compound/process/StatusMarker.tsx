import type { ReactNode } from 'react'

import type { ProcessStatusTone } from '../../../headless'

export type StatusMarkerProps = {
  shape: 'solid' | 'ring' | 'dashed'
  tone: ProcessStatusTone
  /** The ring turns: only for work that is going on. */
  spin?: boolean
  /** `md` — a list row's 22px mark; `sm` — an 18px one beside a line of text. */
  size?: 'sm' | 'md'
  /** What the mark says, for a hover and a screen reader. */
  title?: string
  /** Its glyph; a dashed one has none. */
  children?: ReactNode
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
  size = 'md',
  title,
  children,
}: StatusMarkerProps) {
  return (
    <span
      {...(title ? { title, role: 'img', 'aria-label': title } : {})}
      className={`relative grid shrink-0 place-items-center rounded-full text-[10px] font-bold tabular-nums ${size === 'md' ? 'size-[22px]' : 'size-[18px]'}`}
      style={
        shape === 'dashed'
          ? {
              background: 'var(--surface-base)',
              color: 'var(--text-muted)',
              border: '1.5px dashed var(--border-strong)',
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
