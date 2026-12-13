/** Taking the picked tickets: the first picked opens the plan, any others are taken with it. */
export interface PickedTakePlan {
  /** The ticket whose chat the plan opens in. */
  ticketKey: string
  body: {
    /** The other tickets taken with it, as one group story; absent when it is taken on its own. */
    alsoTicketKeys?: string[]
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
  /** Tickets the picked ones name, sent unless removed. */
  suggested: string[]
  label: string
  placeholder: string
  /** What a reference ticket is, in a line. */
  note: string
}

/** A ticket row as the reference tickets field reads it. */
export interface TakeTogetherTicket {
  key: string
  summary: string
  /** The tickets its row names as worth reading beside it. */
  suggestedReferenceKeys?: readonly string[]
}

/** The bar over a Tickets tab while tickets are picked: Take for one, Take together for more. */
export interface TakeTogetherView {
  /** What the bar is called. */
  label: string
  /** The tickets picked, in the order picked: the first opens the plan. */
  keys: string[]
  /** How many are picked, in a line. */
  line: string
  /** That more can be picked, while one is. */
  hint?: string
  canTake: boolean
  /** The take is on its way. */
  taking: boolean
  button: string
  clear: string
  references: TakeTogetherReferencesView
}
