/** Which side of a row a dragged row lands on, as the list shows it. */
export type ListDropSide = 'before' | 'after'

/** Where a dragged row is over: the row under the pointer, and which side of it. */
export interface ListDropTarget {
  id: string
  side: ListDropSide
}

/** Where a list scrolls to on its own: a row by id, or a point in what follows the rows; each new `key` scrolls again. */
export type ListReveal = { key: number } & ({ row: string } | { footerY: number })
