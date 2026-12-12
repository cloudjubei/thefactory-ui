/** Taking tickets together: the first picked opens the plan, the rest are taken with it. */
export interface TakeTogetherPlan {
  /** The ticket whose chat the plan opens in. */
  ticketKey: string
  body: {
    /** The other tickets taken with it, as one group story. */
    alsoTicketKeys: string[]
    /** The tickets read for the plan only: never linked, never moved. */
    contextTicketKeys?: string[]
  }
}

/** The reference tickets field under the picked tickets. */
export interface TakeTogetherReferencesView {
  /** What is typed in it. */
  text: string
  /** The keys read from it. */
  keys: string[]
  /** Tickets read here that match the word being typed, to pick in its place. */
  suggestions: string[]
  label: string
  placeholder: string
  /** What a reference ticket is, in a line. */
  note: string
}

/** The bar over a Tickets tab while tickets are picked to take together. */
export interface TakeTogetherView {
  /** The tickets picked, in the order picked: the first opens the plan. */
  keys: string[]
  /** How many are picked, in a line. */
  line: string
  /** Why Take together waits, while it does. */
  hint?: string
  canTake: boolean
  /** The take is on its way. */
  taking: boolean
  button: string
  clear: string
  references: TakeTogetherReferencesView
}
