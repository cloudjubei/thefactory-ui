/** One stop of a run, told apart from every other: what is open on its card ends with it. */
export type StopRef = {
  key: string
  /** When the run stopped there: sent with an answer, so the host refuses one given to an earlier stop. */
  parkedAt?: number
}

/** When each repo or story of a group stopped, by leg id, as the person saw it: sent with a decision on them. */
export type GroupStops = Readonly<Record<string, number>>
