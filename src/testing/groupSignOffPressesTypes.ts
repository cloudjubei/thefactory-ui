import type { GroupSignOffProps } from '../web/compound/process/signoff/GroupSignOff'

/** What the group sign-off of both platforms is given. */
export type GroupSignOffBoardProps = Pick<
  GroupSignOffProps,
  | 'screen'
  | 'outputs'
  | 'outputActions'
  | 'acting'
  | 'onDecide'
  | 'onComplete'
  | 'onRetry'
  | 'onOpenRun'
  | 'renderEvidence'
>
