import type {
  AskProcessRunManagerOnceData,
  AskProcessRunManagerOnceResponse,
  RaiseProcessGroupRunManagerLimitsData,
  RaiseProcessGroupRunManagerLimitsResponse,
  RaiseProcessRunManagerLimitsData,
  RaiseProcessRunManagerLimitsResponse,
} from './generated'
import {
  askProcessRunManagerOnce,
  raiseProcessGroupRunManagerLimits,
  raiseProcessRunManagerLimits,
} from './generated'

/** Raise a run's manager limits while it runs, as the person on their app; its manager takes back a stop it handed over for its budget. */
export async function raiseRunManagerLimits(
  runId: string,
  body: RaiseProcessRunManagerLimitsData['body'],
): Promise<RaiseProcessRunManagerLimitsResponse> {
  const { data } = await raiseProcessRunManagerLimits({
    path: { runId },
    body,
    throwOnError: true,
  })
  return data
}

/** Raise a group run's own manager limits, and its live legs' below them, as the person on their app. */
export async function raiseGroupRunManagerLimits(
  groupRunId: string,
  body: RaiseProcessGroupRunManagerLimitsData['body'],
): Promise<RaiseProcessGroupRunManagerLimitsResponse> {
  const { data } = await raiseProcessGroupRunManagerLimits({
    path: { groupRunId },
    body,
    throwOnError: true,
  })
  return data
}

/** Ask a run's manager once about the stop it handed over for its budget, as the person on their app; its limits stay as they are. */
export async function askRunManagerOnce(
  runId: string,
  body: AskProcessRunManagerOnceData['body'],
): Promise<AskProcessRunManagerOnceResponse> {
  const { data } = await askProcessRunManagerOnce({
    path: { runId },
    body,
    throwOnError: true,
  })
  return data
}
