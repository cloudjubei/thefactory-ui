/** Where a chat's agent turn stands, as far as whether the agent drives its page. */
export type AgentTurn = {
  /** The chat's agent turn runs. */
  running: boolean
  /** The agent waits on the person: an `askUser` question, an approval or a form. */
  waitingOnPerson?: boolean
  /** The CLI run taking the turn, when a CLI agent takes it: its steps are read off the run. */
  cliRunId?: string
}
