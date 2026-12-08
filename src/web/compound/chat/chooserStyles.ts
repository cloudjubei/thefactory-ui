/** The list a chooser opens: a raised panel that scrolls past its height. */
export const CHOOSER_LIST =
  'fixed z-50 flex max-h-[320px] max-w-[calc(100vw-32px)] flex-col gap-0.5 overflow-y-auto rounded-lg border border-(--border-default) bg-(--surface-overlay) p-1.5 shadow-lg'

/** A heading over a part of a chooser's list. */
export const CHOOSER_HEADING =
  'px-2.5 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)'

/** A row of a chooser's list: marked while it is the one picked, or the one the keyboard is on. */
export const chooserRow = (marked: boolean): string =>
  `flex w-full min-w-0 items-center gap-2 rounded-md border px-2.5 py-1.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-(--accent-primary) ${
    marked
      ? 'border-(--accent-primary)/50 bg-(--accent-primary)/10'
      : 'border-transparent hover:bg-(--surface-raised)'
  }`

/** A tag beside a row's name, such as the branch checked out. */
export const CHOOSER_TAG =
  'shrink-0 rounded-full border border-(--border-default) px-1.5 text-[10px] text-(--text-secondary)'
