import type {
  AskProcessRunManagerOnceData,
  AskProcessRunManagerOnceResponse,
  RaiseProcessRunManagerLimitsData,
  RaiseProcessRunManagerLimitsResponse,
} from './generated'
import { askProcessRunManagerOnce, raiseProcessRunManagerLimits } from './generated'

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
