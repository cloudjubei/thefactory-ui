import type {
  RaiseProcessRunManagerLimitsData,
  RaiseProcessRunManagerLimitsResponse,
} from './generated'
import { raiseProcessRunManagerLimits } from './generated'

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
