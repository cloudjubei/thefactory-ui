import type { CSSProperties } from 'react'

/** A list row on screen beside its list — the open chat, the open ticket: tinted in the brand colour. */
export const LIST_ROW_ACTIVE_STYLE: CSSProperties = {
  background: 'color-mix(in srgb, var(--color-brand-500) 12%, transparent)',
  borderColor: 'var(--color-brand-200)',
}

export const LIST_ROW_IDLE_STYLE: CSSProperties = {
  background: 'transparent',
  borderColor: 'transparent',
}

/** A sidebar list's section heading. */
export const LIST_SECTION_HEADING_CLASS =
  'px-2 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em]'
