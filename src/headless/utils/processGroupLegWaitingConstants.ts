/** A leg that needs the person, with how long it has waited, e.g. "Waiting on you · 3h". */
export const PROCESS_GROUP_LEG_WAITING_ON_YOU = (waited: string): string =>
  `Waiting on you · ${waited}`
